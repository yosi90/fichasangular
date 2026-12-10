import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { AvanceDgRaza, AvanceRaza } from 'src/app/interfaces/raza';
import { avisosDelAvanceDg, opcionesAvanceDg, OpcionAvanceDgPintada } from 'src/app/services/utils/avance-dg';

let siguienteId = 0;

/**
 * El bloque «DG raciales» de la vista previa de la raza de un PNJ que puede avanzar (fase 5, tanda 5b; *Manual de
 * monstruos*, págs. 290-294), como el de la edad: una rejilla con sus DG sin avanzar y cada opción de `Avance_dg`
 * («12 DG», con «Grande · VD 7» debajo). Al pulsar, emite los DG; quien lo usa pide la raza a esos DG y cambia las cifras
 * de debajo. Con la raza ya avanzada (`avance`), los avisos de lo que no se calcula, en una línea cada uno.
 */
@Component({
    selector: 'app-creacion-avance-dg',
    template: `
        <section class="creacion-edad" [attr.aria-labelledby]="idTitulo">
            <div class="creacion-edad__cabecera">
                <h3 class="creacion-titulo" [id]="idTitulo">DG raciales</h3>
            </div>
            <div class="creacion-edad__categorias" role="radiogroup" [attr.aria-labelledby]="idTitulo">
                <button type="button" role="radio" class="creacion-edad__categoria" *ngFor="let opcion of opciones"
                    [class.creacion-edad__categoria--elegida]="opcion.dgs === dgsElegidos"
                    [attr.aria-checked]="opcion.dgs === dgsElegidos" [attr.aria-label]="opcion.etiqueta"
                    (click)="elegir.emit(opcion.dgs)">
                    <span class="creacion-edad__nombre">{{opcion.nombre}}</span>
                    <span class="creacion-edad__pie">{{opcion.pie}}</span>
                </button>
            </div>
            <p class="creacion-aviso" *ngFor="let aviso of avisos">{{aviso}}</p>
        </section>`,
    standalone: false
})
export class CreacionAvanceDgComponent implements OnChanges {
    @Input() avanceDg: AvanceDgRaza | null = null;
    /** Los DG que se miran; `null`, los de la raza. */
    @Input() dgs: number | null = null;
    /** El `Avance` de la raza ya avanzada a esos DG, si ya llegó. */
    @Input() avance: AvanceRaza | null = null;
    @Output() elegir = new EventEmitter<number>();

    readonly idTitulo = `creacion-avance-dg-${++siguienteId}`;
    opciones: OpcionAvanceDgPintada[] = [];
    avisos: string[] = [];
    dgsElegidos = 0;

    ngOnChanges(): void {
        this.opciones = opcionesAvanceDg(this.avanceDg);
        this.dgsElegidos = this.dgs ?? this.avanceDg?.Dgs_base ?? 0;
        this.avisos = this.avance && this.avance.Dgs === this.dgsElegidos ? avisosDelAvanceDg(this.avance) : [];
    }
}
