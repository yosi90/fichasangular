import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom, take } from 'rxjs';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { LoQueHaCambiadoComponent } from 'src/app/components/sesiones/lo-que-ha-cambiado/lo-que-ha-cambiado.component';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { Caracteristica } from 'src/app/interfaces/caracteristica';
import { Personaje } from 'src/app/interfaces/personaje';
import { CausaDePerdida, Plantilla } from 'src/app/interfaces/plantilla';
import { CAUSA_OTRA, ExperienciaPersonaje, MAXIMO_CONCEPTO_EVENTO, PlantillaPerdida } from 'src/app/interfaces/sesiones';
import { MotorDesdeFichaService, SesionCargada } from 'src/app/services/motor-desde-ficha.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { CambioPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import { NOMBRES_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { textoDelManual } from 'src/app/services/utils/manual-mapper';
import { dgsDePlantilla } from 'src/app/services/utils/nivel-personaje';
import { toInt } from 'src/app/services/utils/normalizacion';
import { calcularSinLaPlantilla, SinLaPlantilla } from 'src/app/services/utils/perder-plantilla';

/** Una de las plantillas que tiene. */
export interface PlantillaQuitable {
    id: number;
    nombre: string;
}

/** La que pide quitar un cambio pendiente, y qué lo causó. */
export interface PlantillaPedida {
    plantilla: PlantillaQuitable | null;
    causa: string | null;
}

/** Por qué la puede perder: una de sus causas, «Se cura» (sin `clave`: la API la entiende sin causa) u «Otra». */
interface Causa {
    clave: string | null;
    nombre: string;
    detalle: string;
}

/** La licantropía contagiada, la adquirida que añade los DG de un animal, se cura sin que lo diga su dato. */
const SE_CURA: Causa = { clave: null, nombre: 'Se cura', detalle: textoDelManual({ Nombre: 'Manual de monstruos', Pagina: 179 }) };

/** La API no sabe cómo era sin ella: hay que mandarle la ficha. */
const SIN_SU_FICHA: readonly string[] = ['plantilla_de_la_creacion', 'plantilla_perdida_no_cuadra'];

/** Por qué se puede perder la plantilla: una heredada, solo por su regla; las demás, también por lo que diga quien la quita. */
export function causasDe(plantilla: Pick<Plantilla, 'Se_pierde' | 'Nacimiento' | 'Actualiza_dg' | 'Licantronia_dg'>): Causa[] {
    const suyas = (plantilla.Se_pierde?.Causas ?? []).map((c: CausaDePerdida) =>
        ({ clave: c.Clave, nombre: c.Nombre, detalle: [c.Texto, textoDelManual(c.Manual)].filter(Boolean).join(' ') }));
    return plantilla.Nacimiento ? suyas
        : [...(dgsDePlantilla(plantilla as Plantilla) > 0 ? [SE_CURA] : []), ...suyas, { clave: CAUSA_OTRA, nombre: 'Otra', detalle: '' }];
}

/** Una línea de lo que cambia: «NEP: 9 → 1», «Pierde las dotes: Alerta». */
function lineaDelCambio({ que, antes, ahora, porque }: CambioPlantilla): string {
    return `${que}: ${ahora ? `${antes} → ${ahora}` : antes}${porque ? ` (${porque.charAt(0).toLowerCase()}${porque.slice(1)})` : ''}`;
}

/**
 * «Quitar plantilla» (contrato: `personajes.md`, «Perder una plantilla»), dentro del historial, con una sesión de juego
 * abierta y para quien decide la ficha. La ficha sin ella la hace la API; si no sabe cómo era (la tiene desde la creación, o
 * ha cambiado en lo mismo), la calcula aquí el motor de la creación, se enseña cómo queda y se manda al confirmar.
 */
@Component({
    selector: 'app-quitar-plantilla',
    templateUrl: './quitar-plantilla.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', '../volver-a-la-vida/volver-a-la-vida.component.sass', '../cambiar-de-especie/cambiar-de-especie.component.sass'],
    imports: [FormsModule, MatButtonModule, LoQueHaCambiadoComponent],
    providers: [NuevoPersonajeService],
})
export class QuitarPlantillaComponent implements OnChanges, OnDestroy {
    @Input({ required: true }) pj!: Personaje;
    /** La versión de la sesión de juego abierta. */
    @Input() version = '';
    /** Las que puede perder. */
    @Input() plantillas: PlantillaQuitable[] = [];
    @Input() pedida: PlantillaPedida | null = null;
    @Input() alTerminar: () => void = () => undefined;

    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;
    readonly nombreDe = NOMBRES_CARACTERISTICAS;

    idPlantilla = 0;
    plantilla: Plantilla | null = null;
    causas: Causa[] = [];
    causa: Causa | null = null;
    concepto = '';

    /** Su ficha sin ella, si la ha tenido que calcular la web, y lo que cambia. */
    sinElla: SinLaPlantilla | null = null;
    cambios: string[] = [];
    /** La puntuación de las características que recupera y no estaba guardada. */
    puntuaciones: Partial<Record<Caracteristica, number>> = {};

    cargando = false;
    guardando = false;
    error = '';
    hecho: PlantillaPerdida | null = null;
    resultado: string[] = [];

    private cargada: (SesionCargada & { experiencia: ExperienciaPersonaje | null; }) | null = null;
    private empezado = false;
    private readonly cuenta: MismaCuenta;

    constructor(auth: Auth, private svc: NuevoPersonajeService, private motor: MotorDesdeFichaService, private plantillaSvc: PlantillaService,
        private sesionesSvc: SesionesService, private puerta: SubidaNivelPuertaService) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.empezado || changes['pedida']) {
            this.empezado = true;
            this.hecho = null;
            this.concepto = (this.pedida?.causa ?? '').slice(0, MAXIMO_CONCEPTO_EVENTO);
            this.idPlantilla = this.pedida?.plantilla?.id ?? (this.plantillas.length === 1 ? this.plantillas[0].id : 0);
            void this.alElegir();
        } else if (changes['pj'])
            this.olvidarLaFicha();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
    }

    /** El nombre de la única que se puede quitar; vacío si hay que elegirla. */
    get unica(): string {
        return this.pedida?.plantilla?.nombre ?? (this.plantillas.length === 1 ? this.plantillas[0].nombre : '');
    }

    /** Lo pide un cambio pendiente: ya la ha perdido y no hace falta decir por qué, salvo en una heredada. */
    get sinCausa(): boolean {
        return !!this.pedida?.plantilla && !this.plantilla?.Nacimiento;
    }

    get esOtra(): boolean {
        return !this.sinCausa && this.causa?.clave === CAUSA_OTRA;
    }

    /** Los rasgos que se quedan para siempre. */
    get conserva(): string {
        return unirLista((this.plantilla?.Se_pierde?.Conserva ?? []).map((rasgo) => rasgo.Nombre), 'y');
    }

    get conCoste(): boolean {
        const coste = this.plantilla?.Coste_al_adquirir;
        return !!coste && (coste.Px > 0 || coste.Po > 0 || coste.Niveles_perdidos > 0);
    }

    get puedeGuardar(): boolean {
        return !this.guardando && !this.cargando && !!this.version && !!this.plantilla && (this.sinCausa || !!this.causa)
            && (!this.esOtra || this.concepto.trim().length > 0) && (this.sinElla?.sinPuntuacion ?? []).every((key) => toInt(this.puntuaciones[key]) > 0);
    }

    async alElegir(): Promise<void> {
        const id = this.idPlantilla;
        this.olvidarLaFicha();
        this.plantilla = null;
        this.causas = [];
        this.causa = null;
        this.error = '';
        if (id < 1)
            return;
        this.cargando = true;
        try {
            const plantilla = await firstValueFrom(this.plantillaSvc.getPlantilla(id).pipe(take(1)));
            if (id !== this.idPlantilla)
                return;
            this.plantilla = plantilla;
            this.causas = causasDe(plantilla);
            this.causa = this.causas.length === 1 ? this.causas[0] : null;
            if (this.causas.length < 1)
                this.error = 'Nació con ella: no la puede perder.';
        } catch (error: any) {
            if (id === this.idPlantilla)
                this.error = mensajeDeError(error, 'No se ha podido cargar la plantilla.');
        } finally {
            if (id === this.idPlantilla)
                this.cargando = false;
        }
    }

    async guardar(): Promise<void> {
        const plantilla = this.plantilla;
        if (!plantilla || !this.puedeGuardar)
            return;
        this.guardando = true;
        this.error = '';
        const calculada = this.sinElla;
        try {
            const concepto = this.concepto.trim();
            const causa = this.sinCausa ? null : this.causa?.clave;
            const id = toInt(this.pj.Id);
            const hecho = await this.sesionesSvc.perderPlantilla(id, {
                idPlantilla: plantilla.Id, version: calculada ? this.cargada!.sesion.version : this.version,
                ...(causa ? { causa } : {}), ...(concepto ? { concepto } : {}), ...(calculada ? { ficha: calculada.ficha } : {}),
            });
            this.resultado = this.loQueHaCambiado(hecho, calculada?.sobra ?? []);
            this.hecho = hecho;
            this.puerta.subidaHecha(id);
        } catch (error: any) {
            this.olvidarLaFicha();
            if (!calculada && SIN_SU_FICHA.includes(error?.code))
                await this.calcular();
            else
                this.error = mensajeDeError(error, 'No se ha podido quitar la plantilla.');
        } finally {
            this.guardando = false;
        }
    }

    /** Su ficha sin la plantilla, con el motor de la creación; otra vez, al decir una puntuación. */
    async calcular(): Promise<void> {
        const plantilla = this.plantilla;
        if (!plantilla)
            return;
        this.cargando = true;
        try {
            this.cuenta.fijar();
            if (!this.cargada) {
                const leida = await this.motor.cargarSesionDeJuego(this.svc, toInt(this.pj.Id), () => this.cuenta.sigue(), {
                    sinPermiso: 'Solo quien decide su ficha puede quitarle una plantilla.', sinSesion: 'Para quitarle una plantilla hace falta una sesión de juego abierta.',
                });
                if (!leida)
                    return;
                this.cargada = { ...leida.cargada, experiencia: leida.historial.experiencia };
            }
            const { pj, entrada, experiencia, nivelesPerdidos } = this.cargada;
            await this.motor.hidratar(this.svc, pj, entrada, nivelesPerdidos);
            if (!this.cuenta.sigue() || plantilla !== this.plantilla)
                return;
            const sinElla = calcularSinLaPlantilla(this.svc, this.motor, { pj, entrada, experiencia }, plantilla, this.puntuaciones);
            if (!sinElla)
                throw new Error('No se ha encontrado la plantilla en su ficha.');
            this.sinElla = sinElla;
            this.cambios = sinElla.cambios.map(lineaDelCambio);
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido calcular su ficha sin la plantilla.');
        } finally {
            this.cargando = false;
        }
    }

    private loQueHaCambiado({ nepAntes, nepDespues, conserva, porRevisar }: PlantillaPerdida, sobra: string[]): string[] {
        const revisar = [...(sobra.length > 0 ? [`Le sobra${sobra.length > 1 || !sobra[0].startsWith('1 ') ? 'n' : ''} ${unirLista(sobra, 'y')}.`] : []), ...porRevisar];
        return [
            ...(nepAntes !== nepDespues ? [`NEP ${nepAntes} → ${nepDespues}`] : []),
            ...(conserva.length > 0 ? [`Conserva para siempre: ${unirLista(conserva, 'y')}`] : []),
            ...(revisar.length > 0 ? [`${revisar.join(' ')} Se arregla en «Corregir la ficha».`] : []),
        ];
    }

    private olvidarLaFicha(): void {
        this.cargada = null;
        this.sinElla = null;
        this.cambios = [];
        this.puntuaciones = {};
    }
}
