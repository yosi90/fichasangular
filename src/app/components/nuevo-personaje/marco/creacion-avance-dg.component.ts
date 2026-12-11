import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { AvanceDgRaza, AvanceRaza } from 'src/app/interfaces/raza';
import {
    avisosDelAvanceDg, GrupoAvanceDgPintado, gruposPorTamano, motivosNoAdmitidas, opcionesAvanceDg, OpcionAvanceDgPintada,
} from 'src/app/services/utils/avance-dg';

let siguienteId = 0;

/**
 * El selector de los DG de una raza que puede avanzar (fase 5, tanda 5b; *Manual de monstruos*, págs. 290-294): una
 * rejilla con sus DG sin avanzar y cada opción de `Avance_dg` («12 DG», con «Grande · VD 7» debajo). Al elegir, emite los
 * DG; quien lo usa pide la raza a esos DG. Lo usan la vista previa de la raza de un PNJ («DG raciales», en su tarjeta; con
 * una raza mutada, «DG de la raza base», lienzo «Rol: añadir DG raciales en una sesión», C1), el bloque «Avance» del
 * detalle del monstruo (lienzo «Rol: elegir los DG de un monstruo», A1, sin tarjeta: va en la suya) y el paso «DG» de los
 * DG raciales de una sesión (lienzo de la sesión, A1: sin los de ahora, `conLosDeAhora`, y en una fila por tamaño,
 * `porTamano`, con la nota de cómo está).
 *
 * Es un grupo de radios nativos (Modern Web Guidance, «forms»): `<fieldset>` con su `<legend>`, las flechas del teclado
 * del navegador y cada opción, una `<label>` que se pinta como elegida con `:has(:checked)`. Las que una raza mutada no
 * admite (`Admitida` a `false`), desactivadas, con su motivo debajo. Con la raza ya avanzada (`avance`), los avisos de lo
 * que no se calcula, en una línea cada uno. Es independiente (`standalone`): lo importan `AppModule` (la creación), el
 * bloque «Avance» y la pestaña de los DG raciales, que se cargan aparte.
 */
@Component({
    selector: 'app-creacion-avance-dg',
    template: `
        <fieldset class="avance-dg" [class.avance-dg--tarjeta]="tarjeta">
            <legend class="avance-dg__titulo" [id]="idTitulo">{{titulo}}</legend>
            @if (nota) {
                <p class="avance-dg__nota">{{nota}}</p>
            }
            @if (porTamano) {
                @for (grupo of grupos; track grupo.tamano; let i = $index) {
                    <div class="avance-dg__grupo" role="group" [attr.aria-labelledby]="idTitulo + '-t' + i">
                        <span class="avance-dg__tamano" [id]="idTitulo + '-t' + i">{{grupo.tamano}}</span>
                        <div class="avance-dg__opciones">
                            @for (opcion of grupo.opciones; track opcion.dgs) {
                                <ng-container *ngTemplateOutlet="unaOpcion; context: { $implicit: opcion, pie: opcion.pieSinTamano }"></ng-container>
                            }
                        </div>
                    </div>
                }
            } @else {
                <div class="avance-dg__opciones">
                    @for (opcion of opciones; track opcion.dgs) {
                        <ng-container *ngTemplateOutlet="unaOpcion; context: { $implicit: opcion, pie: opcion.pie }"></ng-container>
                    }
                </div>
            }
            @for (motivo of motivos; track motivo) {
                <p class="avance-dg__motivo">{{motivo}}</p>
            }
            @for (aviso of avisos; track aviso) {
                <p class="creacion-aviso">{{aviso}}</p>
            }
        </fieldset>
        <ng-template #unaOpcion let-opcion let-pie="pie">
            <label class="avance-dg__opcion">
                <input type="radio" class="avance-dg__radio" [name]="idTitulo" [value]="opcion.dgs" [disabled]="!opcion.admitida"
                    [checked]="opcion.dgs === dgsElegidos" [attr.aria-label]="opcion.etiqueta" (change)="elegir.emit(opcion.dgs)">
                <span class="avance-dg__nombre" aria-hidden="true">{{opcion.nombre}}</span>
                @if (pie) {
                    <span class="avance-dg__pie" aria-hidden="true">{{pie}}</span>
                }
            </label>
        </ng-template>`,
    styleUrls: ['./creacion-avance-dg.component.sass'],
    imports: [NgTemplateOutlet],
})
export class CreacionAvanceDgComponent implements OnChanges {
    @Input() avanceDg: AvanceDgRaza | null = null;
    /** Los DG que se miran; `null`, los de la raza (o, sin `conLosDeAhora`, ninguno). */
    @Input() dgs: number | null = null;
    /** El `Avance` de la raza ya avanzada a esos DG, si ya llegó. */
    @Input() avance: AvanceRaza | null = null;
    /** El nombre del grupo: «DG raciales» en la creación, «Avance» en el detalle del monstruo. */
    @Input() titulo = 'DG raciales';
    /** En su propia tarjeta (la creación); sin ella, dentro de la de quien lo usa (el detalle del monstruo, la sesión). */
    @Input() tarjeta = true;
    /** Con la opción de los DG sin avanzar (la creación y el monstruo); en una sesión, solo las de encima. */
    @Input() conLosDeAhora = true;
    /** En una fila por tamaño, con el tamaño delante (la sesión). */
    @Input() porTamano = false;
    /** Una línea bajo el título («Ahora: 4 DG · Mediana · VD 4»). */
    @Input() nota: string | null = null;
    @Output() elegir = new EventEmitter<number>();

    /** El id de la `<legend>` (y el nombre del grupo de radios): quien lo usa puede nombrar con él su tarjeta. */
    readonly idTitulo = `creacion-avance-dg-${++siguienteId}`;
    opciones: OpcionAvanceDgPintada[] = [];
    grupos: GrupoAvanceDgPintado[] = [];
    motivos: string[] = [];
    avisos: string[] = [];
    dgsElegidos = 0;

    ngOnChanges(): void {
        this.opciones = opcionesAvanceDg(this.avanceDg, this.conLosDeAhora);
        this.grupos = this.porTamano ? gruposPorTamano(this.opciones) : [];
        this.motivos = motivosNoAdmitidas(this.opciones);
        this.dgsElegidos = this.dgs ?? (this.conLosDeAhora ? this.avanceDg?.Dgs_base ?? 0 : 0);
        this.avisos = this.avance && this.avance.Dgs === this.dgsElegidos ? avisosDelAvanceDg(this.avance) : [];
    }
}
