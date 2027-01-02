import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom, take } from 'rxjs';
import { CosteAlAdquirirComponent, CosteDelResumen, faltanPo, saldoEnPo, textoLeFaltanPo } from 'src/app/components/sesiones/coste-al-adquirir/coste-al-adquirir.component';
import { CuerpoCambiadoComponent } from 'src/app/components/sesiones/cuerpo-cambiado/cuerpo-cambiado.component';
import { politicaDeCreacionDe, tiradasDeLaPolitica } from 'src/app/components/sesiones/pasos-con-selectores';
import { faltasDelCuerpo, PreguntasDelCuerpo } from 'src/app/components/sesiones/preguntas-del-cuerpo/preguntas-del-cuerpo';
import { PreguntasDelCuerpoComponent } from 'src/app/components/sesiones/preguntas-del-cuerpo/preguntas-del-cuerpo.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import { CambioDeEspecie, MAXIMO_CONCEPTO_EVENTO, ViaDeEspecie, ViaDelCambio } from 'src/app/interfaces/sesiones';
import { CampanaService } from 'src/app/services/campana.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { confirmarEleccionHomebrew } from 'src/app/services/utils/confirmar-homebrew';
import { razaDelCuerpo } from 'src/app/services/utils/cuerpo';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { toInt } from 'src/app/services/utils/normalizacion';
import { motivoHomebrew, motivosQueConfirmar } from 'src/app/services/utils/personaje-oficialidad';
import { conLaRaza, razasDeCuerpo } from 'src/app/services/utils/razas-de-cuerpo';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';

/** Cómo y a qué raza, si lo pide un cambio pendiente; sin `raza`, por elegir. */
export interface EspeciePedida {
    via: ViaDelCambio | null;
    raza: { id: number; nombre: string } | null;
    causa: string | null;
}

/** Lo que cuesta una forma de cambiar y no se sabe en números: depende del NEP de la raza, que lo cuenta la API. */
export function costeSinCuenta({ cuesta }: Pick<ViaDeEspecie, 'cuesta'>): string[] {
    const paga: Record<string, string> = {
        px: `Los PX de llegar al NEP de la raza${cuesta.pxMinimos > 0 ? `, ${formatoPx(cuesta.pxMinimos)} como mínimo` : ''}`,
        niveles: 'Tantos niveles como el NEP de la raza',
        igualar: 'Los niveles que le sobren para quedarse con el NEP que tenía',
    };
    return [
        ...(paga[cuesta.paga] ? [paga[cuesta.paga]] : []),
        ...(cuesta.poPorNep > 0 ? [`${textoPrecio(cuesta.poPorNep)} por nivel de lanzador${cuesta.nivelDeLanzadorMinimo > 0 ? ` (${cuesta.nivelDeLanzadorMinimo} como mínimo)` : ''} y por NEP de la raza`] : []),
    ];
}

/** Lo que le pasa con esa forma de cambiar. */
export function loQueLePasa(via: ViaDeEspecie): string {
    return [
        ...(via.caracteristicasMedias ? ['Conserva su mente; Fuerza, Destreza y Constitución pasan a ser las medias de la especie.'] : []),
        ...(via.traeDoteYPuntosDeLaRaza ? ['Cambia todo lo de la raza, también lo mental, la dote y los puntos de habilidad.'] : []),
        ...(via.conservaPredilectas ? ['Conserva sus clases predilectas.'] : []),
    ].join(' ');
}

/**
 * «Cambiar de especie» (contrato: `personajes.md`), dentro del historial, con una sesión de juego abierta y para quien decide
 * la ficha. Las formas de hacerlo y lo que cuestan son de la API, que calcula la ficha y pide lo que le falte
 * (`PreguntasDelCuerpo`). Los niveles que cuesta se pierden en su pestaña, con este formulario abierto.
 */
@Component({
    selector: 'app-cambiar-de-especie',
    templateUrl: './cambiar-de-especie.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', '../volver-a-la-vida/volver-a-la-vida.component.sass', './cambiar-de-especie.component.sass'],
    imports: [FormsModule, MatButtonModule, CosteAlAdquirirComponent, CuerpoCambiadoComponent, PreguntasDelCuerpoComponent],
})
export class CambiarDeEspecieComponent implements OnChanges {
    @Input({ required: true }) pj!: Personaje;
    /** La versión de la sesión de juego abierta. */
    @Input() version = '';
    @Input() pedida: EspeciePedida | null = null;
    @Input() alTerminar: () => void = () => undefined;

    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;

    vias: ViaDeEspecie[] = [];
    razas: Raza[] = [];
    clave = '';
    idRaza = 0;
    sinAjusteDeNivel = false;
    poPagadasPorOtro = false;
    concepto = '';
    readonly preguntas = new PreguntasDelCuerpo();
    tiradasPermitidas = 1;

    cargando = true;
    guardando = false;
    error = '';
    hecho: CambioDeEspecie | null = null;

    private empezado = false;
    private homebrewConfirmada = 0;

    constructor(private sesionesSvc: SesionesService, private razaSvc: RazaService, private campanaSvc: CampanaService, private puerta: SubidaNivelPuertaService) { }

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.empezado || changes['pedida']) {
            this.empezado = true;
            this.hecho = null;
            this.sinAjusteDeNivel = false;
            this.poPagadasPorOtro = false;
            this.concepto = (this.pedida?.causa ?? '').slice(0, MAXIMO_CONCEPTO_EVENTO);
            this.clave = this.pedida?.via?.clave ?? '';
            this.idRaza = this.pedida?.raza?.id ?? 0;
            this.preguntas.olvidar();
            void this.cargar();
        } else if (changes['pj'])
            this.preguntas.alCambiarLaFicha(this.pj);
    }

    get via(): ViaDeEspecie | null {
        return this.vias.find((v) => v.clave === this.clave) ?? null;
    }

    /** Si lo pide un cambio pendiente: qué po cobra entonces lo sabe la API. */
    get pendiente(): boolean {
        return !!this.pedida?.via;
    }

    /** La raza a la que lleva: la única de esa forma o la elegida. */
    get idRazaElegida(): number {
        return this.via?.raza?.id ?? this.idRaza;
    }

    get detalle(): string {
        const via = this.via;
        return via ? [loQueLePasa(via), [via.manual, via.pagina ? `pág. ${via.pagina}` : ''].filter(Boolean).join(', ')].filter(Boolean).join(' ') : '';
    }

    /** Lo que sale de su saldo, si se sabe cuánto es. */
    get coste(): CosteDelResumen | null {
        const po = this.via?.cuesta.po ?? 0;
        return po > 0 && !this.pendiente ? { px: 0, po } : null;
    }

    get costeSinCuenta(): string[] {
        const via = this.via;
        if (!via)
            return [];
        return [...(this.pendiente && via.cuesta.po > 0 ? [`${textoPrecio(via.cuesta.po)}; si fue un deseo de la partida, no se cobran`] : []), ...costeSinCuenta(via)];
    }

    /** Si hay po que puede pagar otro y no las cuenta «Lo que cuesta». */
    get pagaPoSinCuenta(): boolean {
        const cuesta = this.via?.cuesta;
        return !!cuesta && !this.coste && (cuesta.po > 0 || cuesta.poPorNep > 0);
    }

    get leFaltanPo(): string {
        return textoLeFaltanPo(this.coste, this.pj, this.poPagadasPorOtro);
    }

    get puedeGuardar(): boolean {
        return !this.guardando && !!this.version && !!this.via && this.idRazaElegida > 0 && this.preguntas.contestadas
            && !faltanPo(this.coste, saldoEnPo(this.pj), this.poPagadasPorOtro);
    }

    /** Con otra forma u otra raza, lo que pidió la API ya no vale. */
    alElegir(): void {
        this.preguntas.olvidar();
        this.error = '';
    }

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        try {
            const [vias, razas] = await Promise.all([this.sesionesSvc.viasDeEspecie(), firstValueFrom(this.razaSvc.getRazas().pipe(take(1)))]);
            this.vias = vias;
            const deAhora = toInt(razaDelCuerpo(this.pj)?.Id);
            const otras = razasDeCuerpo(razas, this.pj).filter((raza) => toInt(raza.Id) !== deAhora);
            this.razas = this.pedida?.raza ? conLaRaza(otras, this.pedida.raza) : otras;
            if (vias.length < 1)
                this.error = 'Ahora no hay ninguna forma de cambiar de especie.';
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se han podido cargar las formas de cambiar de especie.');
        } finally {
            this.cargando = false;
        }
    }

    async guardar(): Promise<void> {
        const via = this.via;
        const idRaza = this.idRazaElegida;
        if (!via || !this.puedeGuardar)
            return;
        const raza = this.razas.find((r) => toInt(r.Id) === idRaza);
        this.guardando = true;
        this.error = '';
        try {
            if (!await this.confirmaHomebrew(raza))
                return;
            const id = toInt(this.pj?.Id);
            const concepto = this.concepto.trim();
            const { rasgos, ...demas } = this.preguntas.respuestas;
            this.hecho = await this.sesionesSvc.cambiarDeEspecie(id, {
                version: this.version,
                cuerpo: { via: via.clave, ...(via.raza ? {} : { raza: idRaza }), ...(rasgos ? { rasgos } : {}), ...(this.sinAjusteDeNivel ? { sinAjusteDeNivel: true } : {}) },
                ...demas,
                ...(this.poPagadasPorOtro && (this.coste || this.pagaPoSinCuenta) ? { poPagadasPorOtro: true } : {}),
                ...(concepto ? { concepto } : {}),
            });
            this.puerta.subidaHecha(id);
        } catch (error: any) {
            const faltan = faltasDelCuerpo(error);
            if (faltan.length < 1) {
                this.error = mensajeDeError(error, 'No se ha podido cambiar de especie.');
                return;
            }
            if (faltan.some((f) => f.que === 'tiradas'))
                this.tiradasPermitidas = await this.cuantasTiradas();
            this.preguntas.preguntar(faltan, this.pj, raza?.Grupos_raciales);
        } finally {
            this.guardando = false;
        }
    }

    private async confirmaHomebrew(raza: Raza | undefined): Promise<boolean> {
        const motivos = raza && this.homebrewConfirmada !== raza.Id ? motivosQueConfirmar([motivoHomebrew('raza', raza)], this.pj?.Oficial === false) : [];
        if (motivos.length > 0 && !await confirmarEleccionHomebrew('Cambiar de especie', motivos))
            return false;
        this.homebrewConfirmada = toInt(raza?.Id);
        return true;
    }

    /** Las que deja su campaña, como en cualquier otro dado de golpe. */
    private async cuantasTiradas(): Promise<number> {
        const suyo = { personaje: { tipo: this.pj?.tipo ?? undefined, campana: { id: toInt(this.pj?.IdCampana) } } };
        return tiradasDeLaPolitica(suyo, await politicaDeCreacionDe(suyo, this.campanaSvc));
    }
}
