import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom, take } from 'rxjs';
import { Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import { CambioDeCuerpo, ConjuroVueltaALaVida, VolverALaVidaDto } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { AppToastService } from 'src/app/services/app-toast.service';
import { RazaService } from 'src/app/services/raza.service';
import { conceptoDeLaVuelta, SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { tirarDado } from 'src/app/services/utils/dados';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import { esRazaMutada } from 'src/app/services/utils/raza-mutacion';
import { categoriasEdadOrdenadas, razaPorEdades } from 'src/app/services/utils/razas-por-edades';
import { motivoRazaSoloPnj } from 'src/app/services/utils/tipo-personaje';

const CARAS = 100;

/**
 * «Volver a la vida» con un conjuro (contrato: `personajes.md`, «Volver a la vida en otro cuerpo»), dentro del historial, con una
 * sesión de juego abierta. Los conjuros y la tabla del cuerpo son de la API. Con uno que cambia el cuerpo, la tirada la hace o la
 * escribe quien juega; quien decide la ficha puede además elegir el cuerpo, dejarle plantillas y no cobrarle el ajuste de nivel.
 */
@Component({
    selector: 'app-volver-a-la-vida',
    templateUrl: './volver-a-la-vida.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './volver-a-la-vida.component.sass'],
    imports: [FormsModule, MatButtonModule],
})
export class VolverALaVidaComponent implements OnInit {
    @Input({ required: true }) pj!: Personaje;
    /** La versión de la sesión de juego abierta. */
    @Input() version = '';
    @Input() decideLaFicha = false;
    /** El conjuro con el que ya ha vuelto jugando; 0, por elegir. */
    @Input() idConjuro = 0;
    @Input() causa: string | null = null;
    @Input() alTerminar: () => void = () => undefined;

    conjuros: ConjuroVueltaALaVida[] = [];
    razas: Raza[] = [];
    tirada: number | null = null;
    /** El cuerpo que elige quien decide la ficha; 0, el de la tirada. */
    idRaza = 0;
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

    ngOnInit(): void {
        this.conjuroFijo = this.idConjuro > 0;
        void this.cargar();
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
        if (this.idRaza > 0)
            return '';
        const elige = this.decideLaFicha ? 'elige tú el cuerpo.' : 'el cuerpo lo elige el máster.';
        if (!this.tablaEsParaEl)
            return `La tabla es para otro tipo de criatura: ${elige}`;
        if (!this.tiradaValida)
            return '';
        return this.razaDeLaTirada ? `Vuelve en un cuerpo de ${this.razaDeLaTirada.nombre.toLocaleLowerCase('es')}.` : `Con un ${this.tirada}, ${elige}`;
    }

    get puedeGuardar(): boolean {
        return !this.guardando && !!this.version && !!this.conjuro && (!this.conjuro.cuerpo || this.idRaza > 0 || this.razaDeLaTirada !== null);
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
            // Un cuerpo no es de una raza mutada ni de una que cambia con la edad; lo demás lo comprueba la API.
            this.razas = razas.filter((raza) => !esRazaMutada(raza) && !razaPorEdades(raza) && categoriasEdadOrdenadas(raza).length < 1
                && motivoRazaSoloPnj(raza, this.pj?.tipo) === null).sort((a, b) => a.Nombre.localeCompare(b.Nombre, 'es'));
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se han podido cargar los conjuros que devuelven la vida.');
        } finally {
            this.cargando = false;
        }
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
            const { cuerpo, texto } = await this.sesionesSvc.volverALaVida(id, {
                conjuro: conjuro.nombre, version: this.version,
                ...conceptoDeLaVuelta(conjuro.nombre, this.causa),
                ...(conjuro.cuerpo ? { cuerpo: this.cuerpoPedido() } : {}),
            });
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
            ...(this.idRaza > 0 ? { raza: this.idRaza } : { tirada: this.tirada! }),
            ...(this.decideLaFicha && this.conserva.size > 0 ? { conserva: [...this.conserva] } : {}),
            ...(this.decideLaFicha && this.sinAjusteDeNivel ? { sinAjusteDeNivel: true } : {}),
        };
    }
}
