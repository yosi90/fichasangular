import { Component, Input, OnChanges } from '@angular/core';
import { firstValueFrom, take } from 'rxjs';
import { ComparacionAvanceDgComponent } from 'src/app/components/detalles/comparacion-avance-dg/comparacion-avance-dg.component';
import { CreacionAvanceDgComponent } from 'src/app/components/nuevo-personaje/marco/creacion-avance-dg.component';
import { AvanceDgRaza, Raza } from 'src/app/interfaces/raza';
import { RazaService } from 'src/app/services/raza.service';
import { avisosDelAvanceDg, razaConAvanceDg } from 'src/app/services/utils/avance-dg';
import {
    FilaAvanceDg,
    caracteristicasDelAvanceDg,
    filasDelAvanceDg,
    textoMejorasDelAvanceDg,
} from 'src/app/services/utils/avance-dg-comparacion';
import { codigoDeError, mensajeDeError } from 'src/app/services/utils/error-api';

/**
 * El bloque «Avance» del detalle del monstruo (fase 5, tanda 5b; lienzo «Rol: elegir los DG de un monstruo», A1): sale
 * solo si su raza (la de la caché, como en la creación) trae `Avance_dg`. Con el selector de los DG y, al elegir unos que
 * no son los del manual, lo que cambia (de `GET /razas/{id}/avance-dg/{dgs}`; `app-comparacion-avance-dg`): las filas a
 * la izquierda y lo del tamaño, las mejoras y los avisos a la derecha. La ficha sigue siendo la del manual, y no se calcula nada que no dé la API (ni PG,
 * ni CA, ni habilidades, ni ataques con sus bonificadores).
 *
 * El detalle lo carga aparte (`ngComponentOutlet`, con el bundle inicial en el tope) y le pasa una función, porque el
 * outlet no escucha salidas: `alCambiarDgs` le dice los DG añadidos para «Crear PNJ con clases (12 DG)».
 */
@Component({
    selector: 'app-avance-monstruo',
    templateUrl: './avance-monstruo.component.html',
    styleUrls: ['./avance-monstruo.component.sass'],
    imports: [ComparacionAvanceDgComponent, CreacionAvanceDgComponent],
})
export class AvanceMonstruoComponent implements OnChanges {
    /** Cambia con cada monstruo que recibe el detalle: se empieza de nuevo aunque sea el mismo o comparta raza. */
    @Input() vez = 0;
    @Input() idRaza = 0;
    /** Los DG elegidos si no son los del manual (`null`, los del manual). Solo al elegir. */
    @Input() alCambiarDgs: ((dgs: number | null) => void) | null = null;

    /** Los DG que puede tener; `null`, sin bloque. */
    avanceDg: AvanceDgRaza | null = null;
    /** Los DG elegidos; `null`, los del manual. */
    dgsAvance: number | null = null;
    cargandoAvance = false;
    errorAvance: string | null = null;
    /** La raza a los DG elegidos, cuando llega (la de la petición más reciente). */
    razaAvanzada: Raza | null = null;
    filasAvance: FilaAvanceDg[] = [];
    caracteristicasAvance: { nombre: string; valor: string; }[] = [];
    mejorasAvance: string | null = null;
    avisosAvance: string[] = [];
    private razaDelMonstruo: Raza | null = null;
    private peticionRaza = 0;
    private peticionAvance = 0;
    /** La carga de su raza: las pruebas la esperan. */
    carga: Promise<void> = Promise.resolve();

    constructor(private razaSvc: RazaService) { }

    ngOnChanges(): void {
        this.carga = this.cargarRaza();
    }

    /** Lo que dice el estado del bloque mientras se pide el avance. */
    get textoCargandoAvance(): string {
        return this.cargandoAvance ? `Calculando el avance a ${this.dgsAvance} DG` : '';
    }

    /** Su raza, de la caché (o de la API, si no está): solo con ella se sabe si puede avanzar. */
    private async cargarRaza(): Promise<void> {
        const peticion = ++this.peticionRaza;
        this.razaDelMonstruo = null;
        this.avanceDg = null;
        this.olvidarAvance();
        if (this.idRaza <= 0)
            return;
        const raza = await this.razaSvc.getRaza(this.idRaza)
            .then((raza$) => firstValueFrom(raza$.pipe(take(1))))
            .catch(() => null);
        if (peticion !== this.peticionRaza || !raza)
            return;
        this.razaDelMonstruo = raza;
        this.avanceDg = razaConAvanceDg(raza, true) ? raza.Avance_dg ?? null : null;
    }

    /** Mira el monstruo a esos DG: pide la raza avanzada y descarta lo que llegue de una petición anterior. */
    async mirarAvance(dgs: number): Promise<void> {
        const raza = this.razaDelMonstruo;
        if (!raza || !this.avanceDg)
            return;
        const peticion = ++this.peticionAvance;
        const base = dgs === this.avanceDg.Dgs_base;
        this.dgsAvance = dgs;
        this.errorAvance = null;
        this.razaAvanzada = null;
        this.alCambiarDgs?.(base ? null : dgs);
        this.pintarAvance();
        if (base) {
            this.cargandoAvance = false;
            return;
        }
        this.cargandoAvance = true;
        try {
            const avanzada = await this.razaSvc.getRazaAvanzada(raza.Id, dgs);
            if (peticion === this.peticionAvance)
                this.razaAvanzada = avanzada;
        } catch (error) {
            if (peticion === this.peticionAvance) {
                const porDefecto = `No se ha podido calcular el avance a ${dgs} DG.`;
                // La frase de la API si la trae (un error suyo lleva su código); si no (sin red, sin respuesta), la nuestra.
                this.errorAvance = codigoDeError(error) ? mensajeDeError(error, porDefecto) : porDefecto;
            }
        } finally {
            if (peticion === this.peticionAvance) {
                this.cargandoAvance = false;
                this.pintarAvance();
            }
        }
    }

    reintentarAvance(): void {
        if (this.dgsAvance !== null)
            void this.mirarAvance(this.dgsAvance);
    }

    /** De vuelta a los del manual, sin avisar al detalle: al cambiar de monstruo, él ya ha vuelto a los suyos. */
    private olvidarAvance(): void {
        this.peticionAvance++;
        this.dgsAvance = null;
        this.cargandoAvance = false;
        this.errorAvance = null;
        this.razaAvanzada = null;
        this.pintarAvance();
    }

    /** Las filas que cambian, las características por el tamaño, las mejoras y los avisos, con la raza avanzada que se mira. */
    private pintarAvance(): void {
        const base = this.razaDelMonstruo;
        const avanzada = this.razaAvanzada?.Avance?.Dgs === this.dgsAvance ? this.razaAvanzada : null;
        this.filasAvance = base && avanzada ? filasDelAvanceDg(base, avanzada) : [];
        this.caracteristicasAvance = caracteristicasDelAvanceDg(avanzada?.Avance);
        this.mejorasAvance = textoMejorasDelAvanceDg(avanzada?.Avance);
        this.avisosAvance = avisosDelAvanceDg(avanzada?.Avance);
    }
}
