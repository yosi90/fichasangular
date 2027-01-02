import { NgComponentOutlet } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, Type, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom, Subscription, take } from 'rxjs';
import Swal from 'sweetalert2';
import { Clase } from 'src/app/interfaces/clase';
import { AvanceDgDisponiblePersonaje, Personaje } from 'src/app/interfaces/personaje';
import { ExperienciaPersonaje, HistorialSesiones, MAXIMO_TITULO_SESION, PLAZO_DEL_RESTABLECIMIENTO, RespuestaSesion, SesionEvento, SesionPersonaje } from 'src/app/interfaces/sesiones';
import { SesionesService } from 'src/app/services/sesiones.service';
import { CambiarDeEspecieComponent, EspeciePedida } from '../cambiar-de-especie/cambiar-de-especie.component';
import { CambiosPendientesComponent, VueltaPedida } from '../cambios-pendientes/cambios-pendientes.component';
import { preguntarConcepto } from '../preguntar-concepto';
import { PlantillaPedida, PlantillaQuitable, QuitarPlantillaComponent } from '../quitar-plantilla/quitar-plantilla.component';
import { VolverALaVidaComponent } from '../volver-a-la-vida/volver-a-la-vida.component';
import { DatosLibresComponent } from '../datos-libres/datos-libres.component';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { cambiosSesion, eventosPrincipales, fechaSesion, tituloSesion, ultimaSesion } from 'src/app/services/utils/sesiones-texto';
import { claseDeMonstruoDeLaRaza } from 'src/app/services/utils/clases-de-monstruo';
import { intercambiosPosibles } from 'src/app/services/utils/intercambio-ex-clase';
import { toNumber } from 'src/app/services/utils/normalizacion';
import { TEMAS_WEB_ACTIVOS } from 'src/app/services/tema-web/tema-web.service';
import { iconoSegunTemas } from 'src/app/services/tema-web/temas-web';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/** Lo que recibe el panel de la sesión abierta (con carga diferida): ver `SesionPanelComponent`. */
type EntradasPanel = {
    pj: Personaje;
    clases: Clase[];
    sesion: SesionPersonaje;
    puedeApuntar: boolean;
    veNotas: boolean;
    controlaAlineamiento: boolean;
    experiencia: ExperienciaPersonaje | null;
    alCambiar: (respuesta: RespuestaSesion) => void;
    alSalir: () => void;
};

/** Una sesión como se pinta en la lista. */
interface FilaSesion {
    sesion: SesionPersonaje;
    titulo: string;
    fecha: string;
    /** «+3.000 PX · +45 po», de su resumen (lo que se ve plegada en el móvil). */
    cambios: string;
    abierta: boolean;
    /** La sesión de juego abierta (no la 0): la de «Seguir la sesión». */
    deJuego: boolean;
    /** Las frases de sus eventos (las de la API, tal cual); si no tiene, su relato. */
    todas: string[];
    /** Las que se enseñan sin pedirlas todas (`eventosPrincipales`). */
    lineas: string[];
    puedeReabrir: boolean;
}

/**
 * La pestaña «Historial» de la ficha (lienzo de sesiones, pantallas 1 y 5): la sesión de juego abierta arriba con
 * «Seguir la sesión», después las cerradas de la más nueva a la más vieja con su relato (una línea por evento) y, al
 * final, la sesión 0. «Nueva sesión» (título y fecha opcionales) si no hay ninguna de juego abierta y se puede apuntar.
 * Cada sesión lleva «Ver la ficha en esta sesión». Las notas, solo si las ve (`veNotas`). En el móvil, las cerradas van
 * plegadas. Se carga con carga diferida al abrir la pestaña, y el panel de la sesión abierta, al seguirla.
 */
@Component({
    selector: 'app-historial-sesiones',
    templateUrl: './historial-sesiones.component.html',
    styleUrls: ['./historial-sesiones.component.sass'],
    imports: [FormsModule, MatButtonModule, MatIconModule, MatTooltipModule, NgComponentOutlet, CambiarDeEspecieComponent, CambiosPendientesComponent, DatosLibresComponent, QuitarPlantillaComponent, VolverALaVidaComponent],
})
export class HistorialSesionesComponent implements OnInit, OnChanges, OnDestroy {
    /** La ficha de ahora (la vuelve a leer la ficha tras cada cambio). */
    @Input() pj!: Personaje;
    /** El catálogo de clases (para los libros de conjuros del panel). */
    @Input() clases: Clase[] = [];
    /** Tras cada escritura: los PX de ahora, para la barra de la ficha (que además vuelve a leer la ficha). */
    @Input() alCambiar: (experiencia: ExperienciaPersonaje | null) => void = () => undefined;
    /** «Ver la ficha en esta sesión»: el número y la última, para las flechas. */
    @Input() alVerVersion: (numero: number, ultima: number) => void = () => undefined;

    readonly maximoTitulo = MAXIMO_TITULO_SESION;

    cargando = true;
    error = '';
    datos: HistorialSesiones | null = null;
    filas: FilaSesion[] = [];
    /** Las plegables (móvil) que se han desplegado. */
    desplegadas = new Set<number>();
    /** Las que enseñan también lo de cada escena. */
    completas = new Set<number>();

    nuevaAbierta = false;
    nuevaTitulo = '';
    nuevaFecha = '';
    abriendo = false;
    errorNueva = '';
    reabriendo = false;

    panelComponente: Type<unknown> | null = null;
    panelEntradas: EntradasPanel | null = null;

    private subidasSub?: Subscription;
    /** El icono de «Adquirir una raza mutada» (`auto_awesome` es solo de la IA: con los temas apagados, el de antes). */
    readonly iconoRazaMutada = iconoSegunTemas('change_circle', inject(TEMAS_WEB_ACTIVOS));

    constructor(
        private sesionesSvc: SesionesService,
        private puertaSubida: SubidaNivelPuertaService,
        private plantillaSvc: PlantillaService,
    ) { }

    ngOnInit(): void {
        this.subidasSub = this.puertaSubida.subidasHechas$.subscribe((id) => {
            if (id === this.idPersonaje)
                void this.cargar();
        });
        void this.cargar();
    }

    /** Las plantillas que puede perder: las que adquirió y, de las heredadas, las que tienen su propia regla. */
    plantillasQuitables: PlantillaQuitable[] = [];

    private async ponerPlantillasQuitables(): Promise<void> {
        const pj = this.pj;
        const suyas = pj?.Plantillas ?? [];
        const quitables = (conRegla: ReadonlySet<number>) => suyas.filter((p) => !p.Heredada || conRegla.has(toNumber(p.Id)))
            .map((p) => ({ id: toNumber(p.Id), nombre: `${p.Nombre ?? ''}` }));
        this.plantillasQuitables = quitables(new Set());
        const heredadas = suyas.filter((p) => p.Heredada).map((p) => toNumber(p.Id));
        if (heredadas.length < 1)
            return;
        const conRegla = await Promise.all(heredadas.map((id) => firstValueFrom(this.plantillaSvc.getPlantilla(id).pipe(take(1)))
            .then((p) => p.Se_pierde?.Causas.length ? id : 0, () => 0)));
        if (pj === this.pj)
            this.plantillasQuitables = quitables(new Set(conRegla));
    }

    /** La ficha vuelta a leer llega también al panel (su equipo, su dinero, sus clases). */
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['pj'])
            void this.ponerPlantillasQuitables();
        if (changes['pj'] && this.pj?.Cuerpo?.Via)
            void this.cargarViasDeEspecie();
        if ((changes['pj'] || changes['clases']) && this.panelEntradas)
            this.panelEntradas = { ...this.panelEntradas, pj: this.pj, clases: this.clases };
    }

    ngOnDestroy(): void {
        this.subidasSub?.unsubscribe();
    }

    get idPersonaje(): number {
        return toNumber(this.pj?.Id);
    }

    get puedeApuntar(): boolean {
        return !!this.datos?.puedeApuntar;
    }

    /** La sesión de juego abierta (la 0 abierta no cuenta: no admite eventos). */
    get abiertaDeJuego(): SesionPersonaje | null {
        return this.datos?.sesiones.find((sesion) => sesion.estado === 'abierta' && sesion.numero > 0) ?? null;
    }

    /** «Corregir la ficha» (fase 6): quien apunta, con una sesión abierta (la de juego o la 0, donde queda la corrección). */
    get puedeCorregir(): boolean {
        return this.puedeApuntar && !!this.datos?.sesiones.some((sesion) => sesion.estado === 'abierta');
    }

    corregir(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'correccion');
    }

    /** «Adquirir una plantilla» (fase 7): quien apunta, con una sesión de juego abierta (en la 0 se eligen al crear). */
    get puedeAdquirirPlantilla(): boolean {
        return this.puedeApuntar && !!this.abiertaDeJuego;
    }

    adquirirPlantilla(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'plantilla');
    }

    /**
     * «Adquirir una raza mutada» (fase 7): como la plantilla, y solo si aún no tiene una (`RazaBase`, la de antes de una
     * raza mutada): no se pone una mutación sobre otra.
     */
    get puedeAdquirirRazaMutada(): boolean {
        return this.puedeAdquirirPlantilla && !this.pj?.RazaBase;
    }

    adquirirRazaMutada(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'mutacion');
    }

    /**
     * «Añadir DG raciales» (tanda 5c; contrato: `personajes.md`, «Añadir DG raciales en una sesión»): como la plantilla, en
     * un PNJ cuya raza (o, con una raza mutada, su base) avanza por DG (`avanceDgDisponible` de la ficha). Con sus DG
     * máximos, desactivado y con el motivo al pasar el ratón o al enfocarlo (lienzo «Rol: añadir DG raciales en una
     * sesión», B1).
     */
    get avanceDgDisponible(): AvanceDgDisponiblePersonaje | null {
        // Con otro cuerpo no se sabe qué parte de esos DG es de él.
        return this.puedeAdquirirPlantilla && !this.pj?.Cuerpo ? this.pj?.AvanceDgDisponible ?? null : null;
    }

    get avanceDgAlMaximo(): boolean {
        return (this.avanceDgDisponible?.opciones.length ?? 0) < 1;
    }

    anadirDgRaciales(): void {
        if (!this.avanceDgAlMaximo)
            this.puertaSubida.solicitar(this.idPersonaje, 'dgRacial');
    }

    /**
     * «Devolver la vida» a un muerto viviente de clase de monstruo (*Libris Mortis*, pág. 35): como la plantilla, y solo si
     * su raza es una mutada que lleva una clase de monstruo (la clase del catálogo que la tiene como `Mutacion`, la misma
     * unión que `RazaDetalle.Clase_de_monstruo`). Si no se puede (niveles de otra clase después, ningún DG sin ella), lo
     * dice su pantalla, con la frase de la API.
     */
    get puedeDevolverLaVida(): boolean {
        return this.puedeAdquirirPlantilla && !!this.pj?.RazaBase && !!claseDeMonstruoDeLaRaza(this.clases, toNumber(this.pj?.Raza?.Id));
    }

    devolverLaVida(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'vuelta');
    }

    /** «Volver a la vida», abierta aquí mismo: el conjuro con el que vuelve, si ya se sabe. */
    vuelta: VueltaPedida | null = null;

    volverALaVida(pedida: VueltaPedida = { idConjuro: 0, causa: null }): void {
        this.cerrarFormularios();
        this.vuelta = pedida;
    }

    readonly alTerminarVuelta = (): void => { this.vuelta = null; };

    /** «Cambiar de especie», abierta aquí mismo: cómo y a qué raza, si lo pide un cambio pendiente. */
    especie: EspeciePedida | null = null;

    /** Quien decide la ficha, con una sesión de juego abierta y si su campaña lo permite (el máster se la salta; sin campaña o en un PNJ no hay regla). */
    get puedeCambiarDeEspecie(): boolean {
        const politica = this.pj?.PoliticaCompra;
        return this.puedeAdquirirPlantilla && !!this.datos?.decideLaFicha
            && (!politica || politica.permitirCambioDeEspecie === true || this.datos.rolActor === 'master');
    }

    cambiarDeEspecie(pedida: EspeciePedida = { via: null, raza: null, causa: null }): void {
        this.cerrarFormularios();
        this.especie = pedida;
    }

    readonly alTerminarEspecie = (): void => { this.especie = null; };

    /** «Quitar plantilla», abierta aquí mismo: cuál y qué lo causó, si lo pide un cambio pendiente. */
    sinPlantilla: PlantillaPedida | null = null;

    /** Quien decide la ficha, con una sesión de juego abierta y una que pueda perder. */
    get puedeQuitarPlantilla(): boolean {
        return this.puedeAdquirirPlantilla && !!this.datos?.decideLaFicha && this.plantillasQuitables.length > 0;
    }

    quitarPlantilla(pedida: PlantillaPedida = { plantilla: null, causa: null }): void {
        this.cerrarFormularios();
        this.sinPlantilla = pedida;
    }

    readonly alTerminarSinPlantilla = (): void => { this.sinPlantilla = null; };

    /** Los formularios se abren de uno en uno. */
    private cerrarFormularios(): void {
        this.datosAbiertos = false;
        this.vuelta = null;
        this.especie = null;
        this.sinPlantilla = null;
    }

    /** Las claves de las formas de cambiar de especie; vacío, sin saberlas. */
    private viasDeEspecie: string[] = [];

    private async cargarViasDeEspecie(): Promise<void> {
        if (this.viasDeEspecie.length < 1)
            this.viasDeEspecie = await this.sesionesSvc.viasDeEspecie().then((vias) => vias.map((v) => v.clave), () => []);
    }

    muriendo = false;

    /** «Ha muerto»: solo eso; sus puntos de golpe se quedan como estaban, que también se muere sin perderlos. */
    async haMuerto(): Promise<void> {
        const sesion = this.abiertaDeJuego;
        if (!sesion || this.muriendo)
            return;
        const concepto = await preguntarConcepto({ titulo: `¿Ha muerto ${this.pj.Nombre}?`, que: 'De qué', aceptar: 'Ha muerto' });
        if (!concepto)
            return;
        this.muriendo = true;
        this.error = '';
        try {
            await this.sesionesSvc.apuntar(this.idPersonaje, sesion, { tipo: 'estado', comoEsta: { muerto: true }, ...concepto });
            this.puertaSubida.subidaHecha(this.idPersonaje);
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido apuntar su muerte.');
        } finally {
            this.muriendo = false;
        }
    }

    /** «Recuperar su cuerpo»: quien apunta, con una sesión de juego abierta, si tiene otro. El de quien cambió de especie ya es el suyo. */
    get puedeRecuperarSuCuerpo(): boolean {
        return this.puedeAdquirirPlantilla && !!this.pj?.Cuerpo && !this.viasDeEspecie.includes(this.pj.Cuerpo.Via?.Clave ?? '');
    }

    recuperando = false;

    async recuperarSuCuerpo(causa: string | null = null): Promise<void> {
        const version = this.abiertaDeJuego?.version;
        if (!version || this.recuperando)
            return;
        const concepto = await preguntarConcepto({
            titulo: 'Recuperar su cuerpo', texto: 'Vuelve a tener el cuerpo que era suyo. No recupera el nivel ni las plantillas que perdió.',
            que: 'Cómo lo recupera', aceptar: 'Recuperarlo', causa,
        });
        if (!concepto)
            return;
        this.recuperando = true;
        this.error = '';
        try {
            await this.sesionesSvc.recuperarSuCuerpo(this.idPersonaje, { version, ...concepto });
            this.puertaSubida.subidaHecha(this.idPersonaje);
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido recuperar su cuerpo.');
        } finally {
            this.recuperando = false;
        }
    }

    /** «Perder un nivel» (fase 7, segunda tanda): quien apunta, con una sesión de juego abierta, como la plantilla. */
    perderNivel(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'perdida');
    }

    /**
     * «Intercambiar niveles» (reglas épicas, tanda 8f): como la plantilla, si alguna clase del catálogo deja intercambiar niveles de
     * una ex clase suya por los de ella (`Intercambio_ex_clase`: el paladín caído de 11.º nivel o más, por guardia negro).
     */
    get puedeIntercambiarNiveles(): boolean {
        return this.puedeAdquirirPlantilla && intercambiosPosibles(this.clases, this.pj?.desgloseClases,
            { nivelesEpicos: this.pj?.Epico?.nivelesEpicos ?? 0 }).length > 0;
    }

    intercambiarNiveles(): void {
        this.puertaSubida.solicitar(this.idPersonaje, 'intercambio');
    }

    /** Cuántos niveles consumidos por un nivel negativo le devolvería un restablecimiento (lo dice la API). */
    get nivelesRestablecibles(): number {
        return this.puedeAdquirirPlantilla ? toNumber(this.datos?.nivelesRestablecibles) : 0;
    }

    restableciendo = false;

    /**
     * «Restablecer un nivel» (*Manual del jugador*, pág. 284): el conjuro (el mayor los devuelve todos, uno a uno) y, si se
     * quiere, el nivel del lanzador; el plazo lo confirma quien lo apunta. La API devuelve el nivel tal como era.
     */
    async restablecerNivel(): Promise<void> {
        const sesion = this.abiertaDeJuego;
        if (!sesion || this.restableciendo)
            return;
        const cuantos = this.nivelesRestablecibles;
        const conMascota = (this.pj?.Companeros ?? []).length > 0 || (this.pj?.Familiares ?? []).length > 0;
        const r = await Swal.fire({
            icon: 'question',
            title: 'Restablecer un nivel',
            html: `<p>Devuelve el último nivel consumido por un nivel negativo, tal como era (su clase, lo que eligió y su tirada).
                ${PLAZO_DEL_RESTABLECIMIENTO}</p>
                ${conMascota ? `<p>Su compañero animal o su familiar vuelve también como era, activo si quedó inactivo por ese nivel,
                con los PG y el ataque base de su amo restablecido.</p>` : ''}
                <label style="display:block;margin-top:.75rem;text-align:left">Conjuro
                    <select id="restablecer-conjuro" class="swal2-select">
                        <option value="restablecimiento">Restablecimiento (un nivel)</option>
                        <option value="restablecimiento_mayor">Restablecimiento mayor (${cuantos > 1 ? `los ${cuantos}` : 'el que puede'})</option>
                    </select>
                </label>
                <label style="display:block;margin-top:.75rem;text-align:left">Nivel del lanzador (opcional)
                    <input id="restablecer-lanzador" type="number" min="1" max="60" class="swal2-input">
                </label>`,
            showCancelButton: true, confirmButtonText: 'Restablecer', cancelButtonText: 'Volver',
            preConfirm: () => ({
                conjuro: (document.getElementById('restablecer-conjuro') as HTMLSelectElement | null)?.value === 'restablecimiento_mayor'
                    ? 'restablecimiento_mayor' as const : 'restablecimiento' as const,
                nivelLanzador: toNumber((document.getElementById('restablecer-lanzador') as HTMLInputElement | null)?.value),
            }),
        });
        if (!r.isConfirmed || !r.value)
            return;
        this.restableciendo = true;
        try {
            let version = sesion.version;
            let quedan = 1;
            const nivelLanzador = r.value.nivelLanzador >= 1 && r.value.nivelLanzador <= 60 ? Math.trunc(r.value.nivelLanzador) : undefined;
            while (quedan > 0) {
                const respuesta = await this.sesionesSvc.restablecerNivel(this.idPersonaje, {
                    conjuro: r.value.conjuro, ...(nivelLanzador ? { nivelLanzador } : {}), version,
                });
                version = respuesta.sesion.version;
                quedan = r.value.conjuro === 'restablecimiento_mayor' ? respuesta.restablecimiento.quedan : 0;
            }
            this.puertaSubida.subidaHecha(this.idPersonaje);
        } catch (error: any) {
            await Swal.fire({
                icon: 'error', title: 'Restablecer un nivel', text: mensajeDeError(error, 'No se ha podido restablecer el nivel.'),
            });
        } finally {
            this.restableciendo = false;
        }
    }

    /** Los datos libres (fase 6): el formulario se abre aquí mismo. */
    datosAbiertos = false;

    readonly alTerminarDatos = (guardado: boolean): void => {
        this.datosAbiertos = false;
        if (guardado)
            this.puertaSubida.subidaHecha(this.idPersonaje);
    };

    get puedeAbrirNueva(): boolean {
        return this.puedeApuntar && this.abiertaDeJuego === null;
    }

    /** Si abrir la siguiente cierra la compra inicial (la sesión 0 sigue abierta). */
    get cierraCompraInicial(): boolean {
        return !!this.datos?.sesiones.some((sesion) => sesion.numero === 0 && sesion.estado === 'abierta');
    }

    get enElPanel(): boolean {
        return this.panelEntradas !== null;
    }

    async cargar(): Promise<void> {
        this.cargando = this.datos === null;
        this.error = '';
        try {
            this.ponerDatos(await this.sesionesSvc.historial(this.idPersonaje));
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido cargar el historial.');
        } finally {
            this.cargando = false;
        }
        if (this.panelEntradas) {
            const sesion = this.datos?.sesiones.find((s) => s.numero === this.panelEntradas!.sesion.numero && s.estado === 'abierta');
            if (sesion)
                this.panelEntradas = { ...this.panelEntradas, sesion, pj: this.pj, experiencia: this.datos?.experiencia ?? null };
            else
                this.salirDelPanel(false);
        }
    }

    alternar(numero: number): void {
        if (this.desplegadas.has(numero))
            this.desplegadas.delete(numero);
        else
            this.desplegadas.add(numero);
    }

    alternarCompleta(numero: number): void {
        if (!this.completas.delete(numero))
            this.completas.add(numero);
    }

    verVersion(fila: FilaSesion): void {
        this.alVerVersion(fila.sesion.numero, ultimaSesion(this.datos?.sesiones ?? []));
    }

    mostrarNueva(): void {
        this.nuevaAbierta = true;
        this.errorNueva = '';
    }

    cancelarNueva(): void {
        this.nuevaAbierta = false;
        this.nuevaTitulo = '';
        this.nuevaFecha = '';
        this.errorNueva = '';
    }

    /** «Nueva sesión»: abre la siguiente (con el título y la fecha, si se ponen) y entra en su panel. */
    async abrirNueva(): Promise<void> {
        if (!this.puedeAbrirNueva || this.abriendo)
            return;
        const titulo = this.nuevaTitulo.trim();
        if (titulo.length > MAXIMO_TITULO_SESION) {
            this.errorNueva = `El título puede tener como mucho ${MAXIMO_TITULO_SESION} caracteres.`;
            return;
        }
        this.abriendo = true;
        this.errorNueva = '';
        try {
            const respuesta = await this.sesionesSvc.abrir(this.idPersonaje, {
                ...(titulo ? { titulo } : {}),
                ...(this.nuevaFecha ? { fechaJuego: this.nuevaFecha } : {}),
            });
            this.cancelarNueva();
            this.alCambiar(respuesta.experiencia);
            await this.cargar();
            const abierta = this.datos?.sesiones.find((sesion) => sesion.numero === respuesta.sesion.numero) ?? respuesta.sesion;
            await this.seguir(abierta);
        } catch (error: any) {
            this.errorNueva = mensajeDeError(error, 'No se ha podido abrir la sesión.');
        } finally {
            this.abriendo = false;
        }
    }

    /** «Reabrir»: la última sesión, si está cerrada y no hay otra abierta. */
    async reabrir(fila: FilaSesion): Promise<void> {
        if (!fila.puedeReabrir || this.reabriendo)
            return;
        const confirmacion = await Swal.fire({
            icon: 'question',
            title: `¿Reabrir la sesión ${fila.sesion.numero}?`,
            text: fila.sesion.numero === 0
                ? 'Se vuelve a abrir la compra inicial.'
                : 'Podrás apuntar y deshacer en ella otra vez; su versión se guarda de nuevo al cerrarla.',
            showCancelButton: true,
            confirmButtonText: 'Reabrir',
        });
        if (!confirmacion.isConfirmed)
            return;
        this.reabriendo = true;
        try {
            const respuesta = await this.sesionesSvc.reabrir(this.idPersonaje, fila.sesion);
            this.alCambiar(respuesta.experiencia);
            await this.cargar();
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido reabrir la sesión.');
        } finally {
            this.reabriendo = false;
        }
    }

    /** «Seguir la sesión»: el panel de la sesión abierta (se carga la primera vez). */
    async seguir(sesion: SesionPersonaje): Promise<void> {
        if (!this.panelComponente) {
            const { SesionPanelComponent } = await import('src/app/components/sesiones/sesion-panel/sesion-panel.component');
            this.panelComponente = SesionPanelComponent;
        }
        this.panelEntradas = {
            pj: this.pj,
            clases: this.clases,
            sesion,
            puedeApuntar: this.puedeApuntar,
            veNotas: !!this.datos?.veNotas,
            // Los cambios de alineamiento, las caídas y las expiaciones los apunta el máster; sin campaña, el dueño.
            controlaAlineamiento: this.puedeApuntar && (this.datos?.rolActor === 'master' || toNumber(this.pj?.IdCampana) <= 0),
            experiencia: this.datos?.experiencia ?? this.pj?.ExperienciaSesiones ?? null,
            alCambiar: this.alCambiarPanel,
            alSalir: this.alSalirPanel,
        };
    }

    salirDelPanel(recargar: boolean = true): void {
        this.panelEntradas = null;
        if (recargar)
            void this.cargar();
    }

    trackFila(_indice: number, fila: FilaSesion): number {
        return fila.sesion.numero;
    }

    /** Lo que apunta el panel: la sesión al día en la lista y los PX en la ficha. */
    private readonly alCambiarPanel = (respuesta: RespuestaSesion): void => {
        if (this.datos) {
            const sesiones = this.datos.sesiones.map((sesion) => sesion.numero === respuesta.sesion.numero ? respuesta.sesion : sesion);
            this.ponerDatos({ ...this.datos, sesiones, experiencia: respuesta.experiencia ?? this.datos.experiencia });
        }
        if (this.panelEntradas)
            this.panelEntradas = { ...this.panelEntradas, sesion: respuesta.sesion, experiencia: respuesta.experiencia ?? this.panelEntradas.experiencia };
        this.alCambiar(respuesta.experiencia);
    };

    private readonly alSalirPanel = (): void => this.salirDelPanel();

    private ponerDatos(datos: HistorialSesiones): void {
        this.datos = datos;
        const ultima = ultimaSesion(datos.sesiones);
        const hayAbierta = datos.sesiones.some((sesion) => sesion.estado === 'abierta');
        const frases = (sesion: SesionPersonaje, eventos: SesionEvento[]): string[] =>
            (sesion.eventos.length > 0 ? eventos.map((evento) => evento.texto) : [sesion.relato]).filter(Boolean);
        // La de juego abierta arriba; las demás, de la más nueva a la más vieja (la 0, al final).
        this.filas = [...datos.sesiones]
            .sort((a, b) => Number(b.estado === 'abierta' && b.numero > 0) - Number(a.estado === 'abierta' && a.numero > 0) || b.numero - a.numero)
            .map((sesion) => ({
                sesion,
                titulo: tituloSesion(sesion),
                fecha: fechaSesion(sesion),
                cambios: cambiosSesion(sesion.resumen),
                abierta: sesion.estado === 'abierta',
                deJuego: sesion.estado === 'abierta' && sesion.numero > 0,
                todas: frases(sesion, sesion.eventos),
                lineas: frases(sesion, eventosPrincipales(sesion)),
                puedeReabrir: datos.puedeApuntar && !hayAbierta && sesion.estado === 'cerrada' && sesion.numero === ultima,
            }));
    }
}
