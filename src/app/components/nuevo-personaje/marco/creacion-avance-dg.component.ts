import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { AvanceDgRaza, AvanceRaza } from 'src/app/interfaces/raza';
import { avisosDelAvanceDg, opcionesAvanceDg, OpcionAvanceDgPintada } from 'src/app/services/utils/avance-dg';

let siguienteId = 0;

/**
 * El selector de los DG de una raza que puede avanzar (fase 5, tanda 5b; *Manual de monstruos*, págs. 290-294): una
 * rejilla con sus DG sin avanzar y cada opción de `Avance_dg` («12 DG», con «Grande · VD 7» debajo). Al elegir, emite los
 * DG; quien lo usa pide la raza a esos DG. Lo usan la vista previa de la raza de un PNJ («DG raciales», en su tarjeta) y el
 * bloque «Avance» del detalle del monstruo (lienzo «Rol: elegir los DG de un monstruo», A1, sin tarjeta: va en la suya).
 *
 * Es un grupo de radios nativos (Modern Web Guidance, «forms»): `<fieldset>` con su `<legend>`, las flechas del teclado
 * del navegador y cada opción, una `<label>` que se pinta como elegida con `:has(:checked)`. Con la raza ya avanzada
 * (`avance`), los avisos de lo que no se calcula, en una línea cada uno. Es independiente (`standalone`): lo importan
 * `AppModule` (la creación) y el bloque «Avance», que se carga aparte.
 */
@Component({
    selector: 'app-creacion-avance-dg',
    template: `
        <fieldset class="avance-dg" [class.avance-dg--tarjeta]="tarjeta">
            <legend class="avance-dg__titulo" [id]="idTitulo">{{titulo}}</legend>
            <div class="avance-dg__opciones">
                @for (opcion of opciones; track opcion.dgs) {
                    <label class="avance-dg__opcion">
                        <input type="radio" class="avance-dg__radio" [name]="idTitulo" [value]="opcion.dgs"
                            [checked]="opcion.dgs === dgsElegidos" [attr.aria-label]="opcion.etiqueta" (change)="elegir.emit(opcion.dgs)">
                        <span class="avance-dg__nombre" aria-hidden="true">{{opcion.nombre}}</span>
                        <span class="avance-dg__pie" aria-hidden="true">{{opcion.pie}}</span>
                    </label>
                }
            </div>
            @for (aviso of avisos; track aviso) {
                <p class="creacion-aviso">{{aviso}}</p>
            }
        </fieldset>`,
    styleUrls: ['./creacion-avance-dg.component.sass'],
})
export class CreacionAvanceDgComponent implements OnChanges {
    @Input() avanceDg: AvanceDgRaza | null = null;
    /** Los DG que se miran; `null`, los de la raza. */
    @Input() dgs: number | null = null;
    /** El `Avance` de la raza ya avanzada a esos DG, si ya llegó. */
    @Input() avance: AvanceRaza | null = null;
    /** El nombre del grupo: «DG raciales» en la creación, «Avance» en el detalle del monstruo. */
    @Input() titulo = 'DG raciales';
    /** En su propia tarjeta (la creación); sin ella, dentro de la de quien lo usa (el detalle del monstruo). */
    @Input() tarjeta = true;
    @Output() elegir = new EventEmitter<number>();

    /** El id de la `<legend>` (y el nombre del grupo de radios): quien lo usa puede nombrar con él su tarjeta. */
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
