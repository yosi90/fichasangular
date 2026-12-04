import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ConjurosDelNivelComponent } from 'src/app/components/sesiones/conjuros-del-nivel/conjuros-del-nivel.component';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { confirmarEmpezarDeNuevo, resolverDotesPendientes, resolverIncrementoPendiente, tiradasPermitidasDe } from 'src/app/components/sesiones/pasos-con-selectores';
import { PasosSesionComponent } from 'src/app/components/sesiones/pasos-sesion/pasos-sesion.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { NivelDeDragonPersonaje, Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { Raza } from 'src/app/interfaces/raza';
import { ExperienciaPersonaje, SesionPersonaje } from 'src/app/interfaces/sesiones';
import { CampanaService } from 'src/app/services/campana.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NivelDeDragonTomado, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { CambioPlantilla, PgPlantilla, puntosGolpeTrasPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import { modConstitucionQueCuenta } from 'src/app/services/utils/caracteristicas';
import { otraTiradaDeDgs } from 'src/app/services/utils/dados';
import { cambiosDelNivelDeDragon, nepTrasElNivelDeDragon } from 'src/app/services/utils/nivel-de-dragon';
import { toInt } from 'src/app/services/utils/normalizacion';
import { textoDelNivelDeDragon } from 'src/app/services/utils/razas-por-edades';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
import { fichaConLoDelMotor } from 'src/app/services/utils/subida-nivel';

export type PasoNivelDeDragon = 'incremento' | 'pg' | 'habilidades' | 'dotes' | 'conjuros' | 'resumen';

/**
 * El nivel de dragón (dragones, tanda 6; *Draconomicón*, págs. 142-144; contrato: `personajes.md`, «El avance de edad», y
 * `SESIONES_FRONT.md`, «El avance de edad de los dragones»): cuando una raza por edades ha cumplido la edad de su paso
 * siguiente (`categoriaEdad.nivelDeDragon.pendiente`), su siguiente nivel pasa a ese paso en lugar de subir una clase. Usa el
 * motor de la creación en su propia instancia (`MotorDesdeFichaService`), con su raza a su edad y a la siguiente
 * (`NuevoPersonajeService.tomarNivelDeDragon`), y los pasos que dispara con los selectores de la creación: el incremento y
 * las dotes por sus DG totales, sus PG (una tirada por DG nuevo, nunca al máximo), sus rangos (los de sus DG nuevos y los
 * retroactivos de su Inteligencia nueva), los conjuros de su lanzamiento racial si sube, y el resumen antes de guardar
 * (`POST /personajes/{id}/niveles/dragon`). Las piezas y el aspecto son los de la plantilla adquirida y la subida
 * (`subir-nivel.component.sass`). Se abre desde «Nivel de dragón» de la ficha o del panel de la sesión
 * (`SubidaNivelPuertaService.solicitar(id, 'dragon')`) en su pestaña.
 */
@Component({
    selector: 'app-nivel-de-dragon',
    standalone: true,
    imports: [CommonModule, ConjurosDelNivelComponent, MatButtonModule, MatIconModule, PasosSesionComponent, RepartoRangosComponent],
    templateUrl: './nivel-de-dragon.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class NivelDeDragonComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;

    cargando = true;
    guardando = false;
    error = '';
    paso: PasoNivelDeDragon = 'pg';
    pasos: PasoNivelDeDragon[] = ['pg', 'resumen'];

    pj: Personaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    sesion: SesionPersonaje | null = null;
    experiencia: ExperienciaPersonaje | null = null;
    /** El paso que toma (`categoriaEdad.nivelDeDragon` de la ficha de la sesión). */
    nivel: NivelDeDragonPersonaje | null = null;

    tiradasPermitidas = 1;
    /** Cada tirada, todos los DG nuevos a la vez; se queda con la que elija. */
    tiradas: number[][] = [];
    tiradaElegida: number | null = null;
    pg: PgPlantilla | null = null;
    cambios: CambioPlantilla[] = [];

    private antes: PersonajeCreateRequestDto | null = null;
    private pjAntes: Personaje | null = null;
    private carasRacialAntes = 0;
    private modConAntes = 0;
    private tomado: NivelDeDragonTomado | null = null;
    /** Su raza a su edad y a la del paso nuevo, como las da la API. */
    private razas: { actual: Raza; nueva: Raza; } | null = null;
    /** La cuenta con la que se abrió: lo que llega después de cerrarla o de cambiar de cuenta se descarta. */
    private readonly cuenta: MismaCuenta;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private campanaSvc: CampanaService,
        private motor: MotorDesdeFichaService,
        private razaSvc: RazaService,
    ) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnInit(): void {
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
        this.selectores.cerrar();
    }

    get dgsNuevos(): number {
        return Math.max(0, toInt(this.nivel?.dgsNuevos));
    }

    get carasNuevos(): number {
        return Math.max(0, toInt(this.nivel?.dado));
    }

    get nepDespues(): number {
        return this.nivel ? nepTrasElNivelDeDragon(toInt(this.experiencia?.nivel), this.pj?.CategoriaEdad, this.nivel) : toInt(this.experiencia?.nivel);
    }

    /** «muy joven, 11 DG, ajuste +5». */
    get textoDelPaso(): string {
        return this.nivel ? textoDelNivelDeDragon(this.nivel) : '';
    }

    get puedeSeguirPg(): boolean {
        return this.dgsNuevos < 1 || this.tiradaElegida !== null;
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    sumaTirada(tirada: number[]): number {
        return tirada.reduce((a, b) => a + b, 0);
    }

    /** El texto de cada paso en la fila de pasos (`app-pasos-sesion`), con su número. */
    readonly etiquetaPaso = (paso: PasoNivelDeDragon): string => {
        const nombres: Record<PasoNivelDeDragon, string> = {
            incremento: 'Incremento', pg: 'Puntos de golpe', habilidades: 'Habilidades', dotes: 'Dotes', conjuros: 'Conjuros',
            resumen: 'Resumen',
        };
        return `${this.pasos.indexOf(paso) + 1} · ${nombres[paso]}`;
    };

    // --- Carga -------------------------------------------------------------------------------------------------------

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden subirle de nivel.',
                sinSesion: 'Para subir de nivel hace falta una sesión de juego abierta: ábrela desde el historial.',
            }, {
                alLeer: (historial) => this.experiencia = historial.experiencia,
                exigir: (historial) => historial.experiencia?.puedeSubir ? null : 'Aún no le llegan los PX para el siguiente nivel.',
            });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            const nivel = cargada.pj?.CategoriaEdad?.nivelDeDragon ?? null;
            if (!nivel?.pendiente)
                throw new Error(nivel
                    ? `Aún no le toca un nivel de dragón: llega a los ${toInt(nivel.edad)} años. El máster apunta su cumpleaños en la sesión.`
                    : 'No le queda ningún nivel de dragón: sus niveles siguientes son de clase.');
            this.nivel = nivel;
            this.tiradasPermitidas = await tiradasPermitidasDe(this.entrada, this.campanaSvc);
            this.razas = await this.razasDeLosPasos(this.entrada, nivel.idPasoEdad);
            if (!this.cuenta.sigue())
                return;
            await this.preparar();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido preparar el nivel de dragón.';
        } finally {
            this.cargando = false;
        }
    }

    /**
     * Su raza a su edad y a la del paso nuevo, como las da la API: la raza a esa edad (`GET /razas/{id}/pasos-edad/{idPaso}`)
     * o, con una raza mutada sobre una base por edades, la combinada a esa edad (`GET /razas/{id}/sobre/{idBase}`).
     */
    private async razasDeLosPasos(entrada: PersonajeCreateRequestDto, idPasoNuevo: number): Promise<{ actual: Raza; nueva: Raza; }> {
        const idRaza = toInt(entrada.personaje?.idRaza);
        const idBase = toInt(entrada.personaje?.idRazaBase);
        const aSuEdad = (idPaso: number) => idBase > 0 && idBase !== idRaza
            ? this.razaSvc.getRazaSobreBase(idRaza, idBase, idPaso)
            : this.razaSvc.getRazaEnPasoEdad(idRaza, idPaso);
        const [actual, nueva] = await Promise.all([aSuEdad(toInt(entrada.personaje?.idPasoEdad)), aSuEdad(idPasoNuevo)]);
        return { actual, nueva };
    }

    /** El motor con su ficha, pasado al paso nuevo, y los pasos que le tocan. */
    private async preparar(): Promise<void> {
        await this.motor.hidratar(this.svc, this.pj!, this.entrada!);
        this.antes = this.motor.cuerpoDelMotor(this.svc, this.entrada!);
        this.pjAntes = JSON.parse(JSON.stringify(this.svc.PersonajeCreacion));
        this.carasRacialAntes = this.svc.carasDadoGolpeRacial();
        this.modConAntes = modConstitucionQueCuenta(this.svc.PersonajeCreacion);
        this.tomado = this.svc.tomarNivelDeDragon(this.razas!.actual, this.razas!.nueva);
        if (!this.tomado)
            throw new Error('No se ha podido pasar su raza a la edad nueva.');
        const conRangos = this.dgsNuevos > 0 || this.tomado.modInteligenciaTrasLaCategoria > this.tomado.modInteligenciaAntes;
        this.pasos = [
            ...(this.svc.getAumentosCaracteristicaPendientes().length > 0 ? ['incremento' as const] : []),
            'pg',
            ...(conRangos ? ['habilidades' as const] : []),
            ...(this.svc.getDotesPendientes().some((d) => d.estado === 'pendiente') ? ['dotes' as const] : []),
            ...(this.svc.hayLanzamientoRacialPendiente() ? ['conjuros' as const] : []),
            'resumen',
        ];
        await this.entrar(this.pasos[0]);
    }

    // --- Los pasos -----------------------------------------------------------------------------------------------------

    async siguiente(): Promise<void> {
        await this.entrar(this.pasos[this.pasos.indexOf(this.paso) + 1] ?? 'resumen');
    }

    private async entrar(paso: PasoNivelDeDragon): Promise<void> {
        this.paso = paso;
        if (paso === 'incremento') {
            await resolverIncrementoPendiente(this.svc, this.selectores, 'Incremento de característica por sus DG nuevos');
            await this.siguiente();
        } else if (paso === 'pg')
            this.calcularPg();
        else if (paso === 'habilidades') {
            // Con la Inteligencia ya elegida (el incremento va antes): los de sus DG nuevos y los retroactivos.
            if (!this.svc.iniciarDistribucionHabilidadesDelNivelDeDragon(this.tomado!))
                await this.saltar(paso);
        } else if (paso === 'dotes') {
            if (await resolverDotesPendientes(this.svc, this.selectores))
                await this.siguiente();
        } else if (paso === 'conjuros') {
            this.svc.iniciarSesionLanzamientoRacial('clases');
            if (!this.svc.getConjurosSesionActual().activa)
                await this.saltar(paso);
        } else
            this.prepararResumen();
    }

    /** Un paso que al final no tiene nada que elegir: se quita y se sigue con el de después. */
    private async saltar(paso: PasoNivelDeDragon): Promise<void> {
        const i = this.pasos.indexOf(paso);
        this.pasos = this.pasos.filter((p) => p !== paso);
        await this.entrar(this.pasos[i] ?? 'resumen');
    }

    // PG
    tirar(): void {
        if (this.tiradas.length >= this.tiradasPermitidas || this.dgsNuevos < 1 || this.carasNuevos < 1)
            return;
        const { tiradas, elegida } = otraTiradaDeDgs(this.tiradas, this.dgsNuevos, this.carasNuevos);
        this.tiradas = tiradas;
        this.tiradaElegida = elegida;
        this.calcularPg();
    }

    elegirTirada(indice: number): void {
        this.tiradaElegida = indice;
        this.calcularPg();
    }

    private get tiradasElegidas(): number[] {
        return this.tiradaElegida !== null ? this.tiradas[this.tiradaElegida] ?? [] : [];
    }

    /**
     * Sus PG: los de antes (con la Constitución de su categoría nueva en todos sus DG, que es retroactiva) y los de sus DG
     * nuevos (cada uno con su tirada y su Constitución, al menos 1), como la plantilla adquirida.
     */
    private calcularPg(): void {
        if (!this.entrada)
            return;
        const clase = (id: number) => this.svc.carasDadoGolpeDeClase(this.svc.claseDelCatalogo(id));
        const modCon = modConstitucionQueCuenta(this.svc.PersonajeCreacion);
        this.pg = puntosGolpeTrasPlantilla({
            entrada: this.entrada,
            dgsAntes: toInt(this.pj?.Nivel_personaje),
            modConAntes: this.modConAntes,
            modConDespues: modCon,
            carasClaseAntes: clase,
            carasClaseDespues: clase,
            carasRacialAntes: this.carasRacialAntes,
            carasRacialDespues: this.svc.carasDadoGolpeRacial(),
            tiradasNuevas: this.tiradasElegidas,
            modConNuevos: modCon,
        });
    }

    // Habilidades (la tabla es `app-reparto-rangos`, la de la subida)
    cerrarHabilidades(): void {
        if (!this.svc.puedeCerrarDistribucionHabilidades())
            return;
        this.svc.cerrarDistribucionHabilidades();
        void this.siguiente();
    }

    // Conjuros (la lista es `app-conjuros-del-nivel`)
    cerrarConjuros(): void {
        if (!this.svc.puedeCerrarSesionConjuros())
            return;
        this.svc.cerrarSesionConjuros();
        void this.siguiente();
    }

    // --- El resumen y el guardado --------------------------------------------------------------------------------------

    private prepararResumen(): void {
        this.calcularPg();
        this.cambios = cambiosDelNivelDeDragon({
            antes: this.pjAntes!,
            despues: this.svc.PersonajeCreacion,
            nivel: this.nivel!,
            pg: this.pg,
            tiradas: this.tiradasElegidas,
            experiencia: this.experiencia,
            nepDespues: this.nepDespues,
        });
    }

    /** La `entrada` con lo que cambia el motor y el paso nuevo (lo único de `personaje` que cambia, con los PG). */
    private fichaParaGuardar(): PersonajeCreateRequestDto {
        const ficha = fichaConLoDelMotor({
            entrada: this.entrada!,
            antes: this.antes!,
            despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!),
            puntosGolpe: this.pg?.total ?? toInt(this.entrada?.personaje.puntosGolpe),
        });
        ficha.personaje.idPasoEdad = toInt(this.nivel?.idPasoEdad);
        return ficha;
    }

    async guardar(): Promise<void> {
        if (this.guardando || !this.nivel || !this.sesion || !this.puedeSeguirPg)
            return;
        this.guardando = true;
        this.error = '';
        try {
            await this.sesionesSvc.subirNivelDeDragon(this.idPersonaje, {
                idPasoEdad: this.nivel.idPasoEdad,
                pg: { tiradas: this.tiradasElegidas },
                ficha: this.fichaParaGuardar(),
                version: this.sesion.version,
            });
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (!this.cuenta.sigue())
                return;
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido subir el nivel de dragón.';
            if (`${error?.field ?? ''}`.startsWith('pg'))
                this.paso = 'pg';
        } finally {
            this.guardando = false;
        }
    }

    async descartar(): Promise<void> {
        if (!await confirmarEmpezarDeNuevo('Empezar de nuevo', 'Se pierde lo que has elegido con este nivel.'))
            return;
        this.tiradas = [];
        this.tiradaElegida = null;
        this.pg = null;
        this.cambios = [];
        this.error = '';
        try {
            await this.preparar();
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido preparar el nivel de dragón.';
        }
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}
