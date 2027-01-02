import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom, take } from 'rxjs';
import { CuerpoCambiadoComponent } from 'src/app/components/sesiones/cuerpo-cambiado/cuerpo-cambiado.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import { CambioDeCuerpo, ConjuroVueltaALaVida, CuerpoDeLaPartida, MAXIMO_CONCEPTO_EVENTO, VolverALaVidaDto } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { AppToastService } from 'src/app/services/app-toast.service';
import { RazaService } from 'src/app/services/raza.service';
import { conceptoDeLaVuelta, SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { cifra } from 'src/app/services/utils/como-esta';
import { tirarDado } from 'src/app/services/utils/dados';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import { conLaRaza, razasDeCuerpo } from 'src/app/services/utils/razas-de-cuerpo';
import { vuelveEnUnCuerpo } from 'src/app/services/utils/sesiones-texto';

const CARAS = 100;

/**
 * «Volver a la vida» con un conjuro (contrato: `personajes.md`, «Volver a la vida en otro cuerpo»), dentro del historial, con una
 * sesión de juego abierta. Los conjuros y la tabla del cuerpo son de la API. Con uno que cambia el cuerpo, la tirada la hace o la
 * escribe quien juega, salvo que ya haya vuelto en la partida: entonces es el que le tocó; quien decide la ficha puede además elegir el cuerpo, dejarle plantillas y no cobrarle el ajuste de nivel.
 */
@Component({
    selector: 'app-volver-a-la-vida',
    templateUrl: './volver-a-la-vida.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './volver-a-la-vida.component.sass'],
    imports: [FormsModule, MatButtonModule, CuerpoCambiadoComponent],
})
export class VolverALaVidaComponent implements OnChanges {
    @Input({ required: true }) pj!: Personaje;
    /** La versión de la sesión de juego abierta. */
    @Input() version = '';
    /** Con qué sesión se apunta, si no es la de `version`: la abierta o una nueva. */
    @Input() enSuSesion: (<T>(hacer: (version: string) => Promise<T>) => Promise<T>) | null = null;
    @Input() decideLaFicha = false;
    /** El conjuro con el que ya ha vuelto jugando; 0, por elegir. */
    @Input() idConjuro = 0;
    @Input() causa: string | null = null;
    /** El cuerpo con el que ya ha vuelto jugando: sale puesto, y solo lo cambia quien decide la ficha. */
    @Input() cuerpo: CuerpoDeLaPartida | null = null;
    @Input() alTerminar: () => void = () => undefined;

    conjuros: ConjuroVueltaALaVida[] = [];
    razas: Raza[] = [];
    tirada: number | null = null;
    /** El cuerpo que elige quien decide la ficha; 0, el de la tirada. */
    idRaza = 0;
    /** Con qué puntos de golpe vuelve: los del conjuro u otros. */
    otrosPg = false;
    pg = '';
    /** Cómo ha vuelto, para el historial. */
    como = '';
    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;
    readonly conserva = new Set<number>();
    sinAjusteDeNivel = false;

    cargando = true;
    guardando = false;
    error = '';
    faltan: readonly string[] = [];
    hecho: CambioDeCuerpo | null = null;
    /** Si el conjuro ya venía puesto: no se cambia. */
    conjuroFijo = false;

    constructor(private sesionesSvc: SesionesService, private razaSvc: RazaService, private puerta: SubidaNivelPuertaService,
        private toasts: AppToastService) { }

    private empezada = false;

    /** Al abrirlo, y al pedirlo desde un cambio pendiente con el formulario ya abierto. */
    ngOnChanges(changes: SimpleChanges): void {
        if (this.empezada && !changes['idConjuro'] && !changes['cuerpo'])
            return;
        this.empezada = true;
        this.conjuroFijo = this.idConjuro > 0;
        this.hecho = null;
        this.conserva.clear();
        this.sinAjusteDeNivel = false;
        this.otrosPg = false;
        this.pg = this.como = '';
        void this.cargar();
    }

    /** Si el cuerpo lo pone quien tiene el formulario: no, si ya salió en la partida y no decide la ficha. */
    get eligeCuerpo(): boolean {
        return this.cuerpo === null || this.decideLaFicha;
    }

    /** Lo que salió en la partida, como queda puesto: por su tirada o, si la tabla no da esa raza, por la raza. */
    private puesto: { tirada: number | null; idRaza: number; } = { tirada: null, idRaza: 0 };

    /** Si vuelve con el que le tocó en la partida, que la API ya sabe. */
    private get comoSalio(): boolean {
        return !!this.cuerpo?.raza && this.idRaza === this.puesto.idRaza && this.tirada === this.puesto.tirada;
    }

    get conjuro(): ConjuroVueltaALaVida | null {
        return this.conjuros.find((c) => c.id === this.idConjuro) ?? null;
    }

    get plantillas(): { id: number; nombre: string; }[] {
        return (this.pj?.Plantillas ?? []).map((p) => ({ id: toInt(p?.Id), nombre: `${p?.Nombre ?? ''}` })).filter((p) => p.id > 0);
    }

    get tiradaValida(): boolean {
        return Number.isInteger(this.tirada) && this.tirada! >= 1 && this.tirada! <= CARAS;
    }

    /** La raza que sale en la tabla con esa tirada; `null` si no hay tirada o la elige quien dirige. */
    get razaDeLaTirada(): { id: number; nombre: string; } | null {
        return this.tiradaValida && this.tablaEsParaEl
            ? this.conjuro?.cuerpo?.tabla.find((t) => t.desde <= this.tirada! && this.tirada! <= t.hasta)?.raza ?? null : null;
    }

    /** La tabla es de un tipo de criatura: con otro, el cuerpo lo elige quien dirige. */
    get tablaEsParaEl(): boolean {
        const deLaTabla = this.conjuro?.cuerpo?.idTipoDeLaTabla ?? null;
        const suyo = toInt((this.pj?.Identidad_propia ?? this.pj)?.Tipo_criatura?.Id);
        return deLaTabla === null || suyo < 1 || suyo === deLaTabla;
    }

    /** Lo que dice la tirada, o por qué no vale. */
    get queSale(): string {
        if (!this.eligeCuerpo)
            return this.cuerpo?.raza ? `${vuelveEnUnCuerpo(this.cuerpo.raza.nombre, this.cuerpo.tirada)}.` : 'El cuerpo lo elige el máster.';
        if (this.idRaza > 0)
            return '';
        const elige = this.decideLaFicha ? 'elige tú el cuerpo.' : 'el cuerpo lo elige el máster.';
        if (!this.tablaEsParaEl)
            return `La tabla es para otro tipo de criatura: ${elige}`;
        if (!this.tiradaValida)
            return '';
        return this.razaDeLaTirada ? `${vuelveEnUnCuerpo(this.razaDeLaTirada.nombre)}.` : `Con un ${this.tirada}, ${elige}`;
    }

    /** Si se puede decir con cuántos vuelve: no, si ya volvió en la partida, ni con una API que no dice los del conjuro. */
    get eligePg(): boolean {
        return !this.conjuroFijo && !!this.conjuro?.vuelveCon;
    }

    /** Los que da el conjuro: «Todos», «1 por dado de golpe», «−1, estable». */
    get losDelConjuro(): string {
        const con = this.conjuro?.vuelveCon;
        return !con ? '' : con.entero ? 'Todos' : con.porDadoDeGolpe ? '1 por dado de golpe' : `${cifra(con.pg ?? 0)}${con.estable ? ', estable' : ''}`;
    }

    private get pgPedidos(): number | null {
        const escrito = this.pg.trim().replace('−', '-');
        return /^-?\d{1,5}$/.test(escrito) ? Number(escrito) : null;
    }

    get puedeGuardar(): boolean {
        if (this.guardando || !this.version && !this.enSuSesion || !this.conjuro || this.eligePg && this.otrosPg && this.pgPedidos === null)
            return false;
        return !this.conjuro.cuerpo || this.comoSalio || this.eligeCuerpo && (this.idRaza > 0 || this.razaDeLaTirada !== null);
    }

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        try {
            const [conjuros, razas] = await Promise.all([
                this.sesionesSvc.conjurosQueDevuelvenLaVida(),
                this.decideLaFicha ? firstValueFrom(this.razaSvc.getRazas().pipe(take(1))) : Promise.resolve([] as Raza[]),
            ]);
            this.conjuros = conjuros;
            this.razas = razasDeCuerpo(razas, this.pj);
            this.ponerElDeLaPartida();
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se han podido cargar los conjuros que devuelven la vida.');
        } finally {
            this.cargando = false;
        }
    }

    private ponerElDeLaPartida(): void {
        const raza = this.cuerpo?.raza ?? null;
        this.tirada = this.cuerpo?.tirada ?? null;
        this.idRaza = 0;
        if (raza && this.razaDeLaTirada?.id !== raza.id) {
            this.idRaza = raza.id;
            this.razas = conLaRaza(this.razas, raza);
        }
        this.puesto = { tirada: this.tirada, idRaza: this.idRaza };
    }

    tirar(): void {
        this.tirada = tirarDado(CARAS);
        this.idRaza = 0;
    }

    conservar(id: number, si: boolean): void {
        if (si)
            this.conserva.add(id);
        else
            this.conserva.delete(id);
    }

    async guardar(): Promise<void> {
        const conjuro = this.conjuro;
        if (!conjuro || !this.puedeGuardar)
            return;
        this.guardando = true;
        this.error = '';
        this.faltan = [];
        try {
            const id = toInt(this.pj?.Id);
            const pedido = conjuro.cuerpo ? this.cuerpoPedido() : {};
            const volver = (version: string) => this.sesionesSvc.volverALaVida(id, {
                conjuro: conjuro.nombre, version,
                ...conceptoDeLaVuelta(conjuro.nombre, this.causa ?? (this.como.trim() || null)),
                ...(Object.keys(pedido).length > 0 ? { cuerpo: pedido } : {}),
                ...(this.eligePg && this.otrosPg && this.pgPedidos !== null ? { comoEsta: { pg: this.pgPedidos } } : {}),
            });
            const { cuerpo, texto } = await (this.enSuSesion ? this.enSuSesion(volver) : volver(this.version));
            this.hecho = cuerpo;
            this.puerta.subidaHecha(id);
            if (!cuerpo) {
                // La frase del historial (la de la API), con su nombre delante.
                this.toasts.showSuccess(`${this.pj?.Nombre ?? ''} ${texto || 'ha vuelto a la vida.'}`.trim());
                this.alTerminar();
            }
        } catch (error: any) {
            this.faltan = error instanceof ProfileApiError ? error.faltan : [];
            const deQue = error?.code === 'nivel_sin_apuntar' ? 'La ficha no guarda todo lo que ganó en el nivel que pierde. Falta:' : 'No se puede calcular su ficha con ese cuerpo:';
            this.error = this.faltan.length > 0 ? deQue : mensajeDeError(error, 'No se ha podido devolver a la vida.');
        } finally {
            this.guardando = false;
        }
    }

    private cuerpoPedido(): NonNullable<VolverALaVidaDto['cuerpo']> {
        return {
            ...(this.comoSalio ? {} : this.idRaza > 0 ? { raza: this.idRaza } : { tirada: this.tirada! }),
            ...(this.decideLaFicha && this.conserva.size > 0 ? { conserva: [...this.conserva] } : {}),
            ...(this.decideLaFicha && this.sinAjusteDeNivel ? { sinAjusteDeNivel: true } : {}),
        };
    }
}
