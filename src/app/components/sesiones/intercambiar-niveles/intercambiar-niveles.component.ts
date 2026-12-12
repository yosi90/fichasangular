import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import Swal from 'sweetalert2';
import { SelectorDotesModalComponent } from 'src/app/components/nuevo-personaje/selector-dotes-modal/selector-dotes-modal.component';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { doteElegidaEnElHueco } from 'src/app/components/sesiones/pasos-con-selectores';
import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { ExperienciaPersonaje, SesionPersonaje } from 'src/app/interfaces/sesiones';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { DoteSeleccionConfirmada, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import {
    DoteDelIntercambio, DoteElegidaEnElIntercambio, fichaConElCambio, IntercambioPosible, intercambiosPosibles, ResultadoIntercambio,
} from 'src/app/services/utils/intercambio-ex-clase';
import { SALVACIONES_DEL_ALTA } from 'src/app/services/utils/correccion-ficha';
import { toInt } from 'src/app/services/utils/normalizacion';
import { FilaPerdida } from 'src/app/services/utils/perder-nivel';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';

/**
 * Intercambiar niveles de una ex clase por niveles de otra (reglas épicas, tanda 8f): el paladín caído de 11.º nivel o más que
 * intercambia niveles de paladín por niveles de guardia negro (*Guía del DM*, pág. 190), el samurái que se hace ronin. Elige el
 * cambio (de `Intercambio_ex_clase`, `intercambiosPosibles`) y cuántos niveles, ve lo que cambia (`fichaConElCambio`) y lo
 * confirma (`POST /personajes/{id}/niveles/intercambio`). Si entra en la clase con el cambio, tiene que cumplir sus
 * prerrequisitos (H2 de la revisión del máster de la tanda 8e). Se abre desde el historial
 * (`SubidaNivelPuertaService.solicitar(id, 'intercambio')`) en su pestaña.
 */
@Component({
    selector: 'app-intercambiar-niveles',
    standalone: true,
    imports: [CommonModule, MatButtonModule, MatIconModule],
    templateUrl: './intercambiar-niveles.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class IntercambiarNivelesComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;

    cargando = true;
    guardando = false;
    error = '';

    pj: Personaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    sesion: SesionPersonaje | null = null;
    experiencia: ExperienciaPersonaje | null = null;

    posibles: IntercambioPosible[] = [];
    elegido = 0;
    cuantos = 1;
    concepto = '';

    resultado: ResultadoIntercambio | null = null;
    filas: FilaPerdida[] = [];
    /** Por qué no se puede (no cumple los prerrequisitos de la clase, un nivel de sustitución…): bloquea el botón. */
    impedimento = '';
    /** Lo que no se sabe comprobar (un prerrequisito sin datos): no bloquea. */
    advertencias: string[] = [];
    /** Las dotes elegidas para lo que dan a elegir los niveles que entran, por su clave, con su nombre para la vista. */
    dotesElegidas: Record<string, DoteElegidaEnElIntercambio & { nombre: string; }> = {};

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    private readonly cuenta: MismaCuenta;

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private motor: MotorDesdeFichaService,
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

    get posible(): IntercambioPosible | null {
        return this.posibles[this.elegido] ?? null;
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden intercambiar sus niveles.',
                sinSesion: 'Para intercambiar niveles hace falta una sesión de juego abierta: ábrela desde el historial.',
            }, { alLeer: (historial) => this.experiencia = historial.experiencia });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            await this.motor.hidratar(this.svc, this.pj, this.entrada, cargada.nivelesPerdidos);
            if (!this.cuenta.sigue())
                return;
            this.posibles = intercambiosPosibles(this.svc.CatalogoClases, this.pj.desgloseClases, { niveles: this.entrada.niveles ?? [] });
            if (this.posibles.length < 1)
                throw new Error('No tiene niveles de una ex clase que pueda intercambiar por los de otra clase.');
            this.elegirCambio('0');
        } catch (error: any) {
            this.error = `${error?.message ?? ''}`.trim() || 'No se ha podido preparar el intercambio de niveles.';
        } finally {
            this.cargando = false;
        }
    }

    elegirCambio(indice: string): void {
        this.elegido = Math.max(0, Math.min(this.posibles.length - 1, toInt(indice)));
        // Por defecto, todos los que puede sin que la otra clase pase de su tabla fuera de un nivel épico (`maximo`: el paladín
        // 12 que pasa a guardia negro 10, como el ejemplo de la Guía del DM).
        this.cuantos = this.posible?.maximo ?? 1;
        this.olvidarDotesElegidas();
        this.recalcular();
    }

    elegirCuantos(valor: string): void {
        this.cuantos = Math.max(1, Math.min(this.posible?.maximo ?? 1, toInt(valor) || 1));
        this.olvidarDotesElegidas();
        this.recalcular();
    }

    /** Otro cambio u otros niveles: las dotes elegidas eran de esos niveles (y salen del motor, que las evaluaba con ellas). */
    private olvidarDotesElegidas(): void {
        Object.values(this.dotesElegidas).forEach((d) => this.svc.quitarDoteDeLaFicha(d.idDote, d.idExtra, d.origen));
        this.dotesElegidas = {};
    }

    /**
     * Elige la dote que da a elegir un nivel que entra (la de una aptitud que da una dote o la adicional épica), con el
     * selector de dotes de la creación: su tipo o la lista épica de la clase y los prerrequisitos del personaje en ese nivel.
     */
    async elegirDote(p: DoteDelIntercambio): Promise<void> {
        if (this.dotesElegidas[p.clave])
            return;
        const origenFijo = this.svc.origenDeLaDoteDeAptitud(p.origen, p.fuente);
        const pendiente = this.svc.registrarDotePendienteDeAptitud({
            origen: p.origen, tipoPermitido: p.tipoPermitido, nivel: p.nivel, alNivel: p.indiceNivel, origenFijo, fuente: p.fuente,
        });
        const candidatos = this.svc.obtenerCandidatosDotePendiente(pendiente.id);
        const seleccion = await this.selectores.abrir<DoteSeleccionConfirmada>(SelectorDotesModalComponent, {
            titulo: p.fuente === 'epica' ? `Dote adicional épica (${p.origen})` : `Dote adicional (${p.origen})`, pendiente, candidatos,
            pendientesRestantes: 1,
        }, ['confirmar'], ['omitir']);
        if (!seleccion || !this.svc.aplicarDotePendiente(pendiente.id, seleccion)) {
            this.svc.omitirDotePendiente(pendiente.id);
            return;
        }
        const elegida = doteElegidaEnElHueco(this.svc, pendiente, seleccion);
        this.dotesElegidas = { ...this.dotesElegidas, [p.clave]: { idDote: elegida.idDote, idExtra: elegida.idExtra, origen: origenFijo, nombre: elegida.nombre } };
        this.recalcular();
    }

    recalcular(): void {
        this.resultado = null;
        this.filas = [];
        this.impedimento = '';
        this.advertencias = [];
        const posible = this.posible;
        const entrada = this.entrada;
        if (!posible || !entrada)
            return;
        const clase = this.svc.claseDelCatalogo(posible.idClase);
        const claseEx = this.svc.claseDelCatalogo(posible.idClaseEx);
        if (!clase || !claseEx) {
            this.impedimento = 'No se encuentra la clase en el catálogo.';
            return;
        }
        // Si entra en la clase con el cambio, sus prerrequisitos (como la subida; la API mira los de criatura).
        if (posible.nivelClase < 1) {
            const evaluacion = this.svc.evaluarClaseParaSeleccion(clase, { soloPrerrequisitos: true });
            if (evaluacion.estado === 'blocked_failed') {
                this.impedimento = `No cumple los prerrequisitos de ${clase.Nombre}: ${evaluacion.razones.join('; ')}.`;
                return;
            }
            this.advertencias = [...evaluacion.advertencias, ...(evaluacion.estado === 'blocked_unknown' ? evaluacion.razones : [])];
        }
        try {
            this.resultado = fichaConElCambio({
                entrada, clase, claseEx, cuantos: this.cuantos,
                exClases: (this.pj?.desgloseClases ?? []).filter((c) => !!c?.Ex && toInt(c?.Id) > 0).map((c) => ({ id: toInt(c.Id), nivel: toInt(c.Nivel) })),
                dotesElegidas: this.dotesElegidas,
            });
        } catch (error: any) {
            this.impedimento = `${error?.message ?? ''}`.trim() || 'No se pueden intercambiar esos niveles.';
            return;
        }
        this.filas = this.filasDelCambio(posible, clase, claseEx, this.resultado);
    }

    private filasDelCambio(posible: IntercambioPosible, clase: Clase, claseEx: Clase, r: ResultadoIntercambio): FilaPerdida[] {
        const nombres = nombresDeLasTablas([clase, claseEx]);
        const lista = (ids: number[], de: Map<number, string>) => [...new Set(ids)].map((id) => de.get(id) ?? `#${id}`).join(', ');
        const filas: FilaPerdida[] = [
            { que: claseEx.Nombre, antes: `${posible.nivelEx}`, ahora: r.nivelExDespues > 0 ? `${r.nivelExDespues}` : 'Deja la clase' },
            { que: clase.Nombre, antes: posible.nivelClase > 0 ? `${posible.nivelClase}` : '—', ahora: `${r.nivelDespues}` },
        ];
        if (r.ataqueBase.antes !== r.ataqueBase.despues)
            filas.push({ que: 'Ataque base', antes: r.ataqueBase.antes, ahora: r.ataqueBase.despues });
        SALVACIONES_DEL_ALTA.forEach(([s, nombre]) => {
            const v = r.salvaciones[s];
            if (v)
                filas.push({ que: `${nombre} de clase`, antes: `+${v.antes}`, ahora: `+${v.despues}` });
        });
        const pierde = r.quitado.especiales.filter((id) => !r.anadido.especiales.includes(id));
        const gana = r.anadido.especiales.filter((id) => !r.quitado.especiales.includes(id));
        if (pierde.length > 0)
            filas.push({ que: 'Aptitudes que pierde', antes: lista(pierde, nombres.especiales), ahora: '—' });
        if (gana.length > 0)
            filas.push({ que: 'Aptitudes que gana', antes: '—', ahora: lista(gana, nombres.especiales) });
        const dotesFuera = r.quitado.dotes.filter((id) => !r.anadido.dotes.includes(id));
        const dotesDentro = r.anadido.dotes.filter((id) => !r.quitado.dotes.includes(id));
        if (dotesFuera.length > 0)
            filas.push({ que: 'Dotes que pierde', antes: lista(dotesFuera, nombres.dotes), ahora: '—' });
        if (dotesDentro.length > 0)
            filas.push({ que: 'Dotes que gana', antes: '—', ahora: lista(dotesDentro, nombres.dotes) });
        filas.push({ que: 'PG, NEP y PX', antes: 'Los de ahora', ahora: 'No cambian' });
        return filas;
    }

    /** Las dotes adicionales (no las épicas, que pueden quedar libres) que aún faltan por elegir: no se guarda sin ellas. */
    get faltanDotes(): boolean {
        return (this.resultado?.dotesPorElegir ?? []).some((p) => p.fuente === 'adicional' && !this.dotesElegidas[p.clave]);
    }

    get puedeGuardar(): boolean {
        return !!this.resultado && !this.impedimento && !this.guardando && !this.faltanDotes;
    }

    async guardar(): Promise<void> {
        const posible = this.posible;
        if (!this.puedeGuardar || !this.sesion || !this.resultado || !posible)
            return;
        const r = await Swal.fire({
            icon: 'warning', title: 'Intercambiar niveles',
            text: `Intercambia ${this.cuantos === 1 ? 'un nivel' : `${this.cuantos} niveles`} de ${posible.nombreClaseEx.toLowerCase()} por niveles de ${posible.nombreClase.toLowerCase()} con lo que se ve en la lista. Se puede deshacer mientras la sesión siga abierta.`,
            showCancelButton: true, confirmButtonText: 'Intercambiar los niveles', cancelButtonText: 'Volver', focusCancel: true,
        });
        if (!r.isConfirmed)
            return;
        this.guardando = true;
        this.error = '';
        try {
            const concepto = this.concepto.trim();
            await this.sesionesSvc.intercambiarNiveles(this.idPersonaje, {
                idClase: posible.idClase,
                idClaseEx: posible.idClaseEx,
                niveles: this.cuantos,
                ...(concepto ? { concepto } : {}),
                ficha: this.resultado.ficha,
                version: this.sesion.version,
            });
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (!this.cuenta.sigue())
                return;
            this.error = `${error?.message ?? ''}`.trim() || 'No se han podido intercambiar los niveles.';
        } finally {
            this.guardando = false;
        }
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}

/** Los nombres de las aptitudes y las dotes de las tablas de las clases (y lo que dan según una ex clase), por id. */
export function nombresDeLasTablas(clases: ReadonlyArray<Clase>): { especiales: Map<number, string>; dotes: Map<number, string>; } {
    const especiales = new Map<number, string>();
    const dotes = new Map<number, string>();
    clases.forEach((clase) => {
        (clase.Desglose_niveles ?? []).forEach((detalle) => {
            (detalle?.Especiales ?? []).forEach((e) => {
                const id = toInt((e?.Especial as any)?.Id);
                if (id > 0)
                    especiales.set(id, `${(e?.Especial as any)?.Nombre ?? ''}`.trim());
            });
            (detalle?.Dotes ?? []).forEach((d) => {
                const id = toInt(d?.Dote?.Id);
                if (id > 0)
                    dotes.set(id, `${d?.Dote?.Nombre ?? ''}`.trim());
            });
        });
        (clase.Segun_ex_clase ?? []).forEach((fila) => {
            const id = toInt(fila?.Especial?.Id);
            if (id > 0)
                especiales.set(id, `${fila.Especial?.Nombre ?? ''}`.trim());
        });
    });
    return { especiales, dotes };
}
