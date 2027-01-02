import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { enSuUnidad, UNIDADES_DE_TIEMPO } from 'src/app/services/utils/como-esta';
import { enteroEscrito } from 'src/app/services/utils/normalizacion';

/** Cuánto dura algo que se apunta: hasta que se lo quiten (`null`) o unos asaltos, minutos, horas o días. */
@Component({
    selector: 'app-cuanto-dura',
    template: `
        <label class="comercio-campo dura__unidad">
            <span>{{etiqueta}}</span>
            <select name="unidad" [(ngModel)]="unidad" [ngModelOptions]="{ standalone: true }" (ngModelChange)="avisar()">
                <option value="">Hasta que se lo quiten</option>
                @for (u of unidades; track u.clave) { <option [value]="u.clave">{{u.nombre}}</option> }
            </select>
        </label>
        @if (unidad) {
            <label class="comercio-campo dura__cuantas">
                <span>Cuántos</span>
                <input type="text" inputmode="numeric" autocomplete="off" maxlength="5" [(ngModel)]="cuantas" [ngModelOptions]="{ standalone: true }" (ngModelChange)="avisar()">
            </label>
        }`,
    styleUrls: ['./cuanto-dura.component.sass'],
    imports: [FormsModule],
})
export class CuantoDuraComponent implements OnInit {
    @Input() etiqueta = 'Cuánto dura';
    @Input() segundos: number | null | undefined = null;
    /** `undefined`, si lo escrito no vale. */
    @Output() readonly segundosChange = new EventEmitter<number | null | undefined>();

    readonly unidades = UNIDADES_DE_TIEMPO;
    unidad = '';
    cuantas = '1';

    ngOnInit(): void {
        if (typeof this.segundos === 'number') {
            const { unidad, cuantas } = enSuUnidad(this.segundos);
            this.unidad = unidad;
            this.cuantas = `${cuantas}`;
        }
    }

    avisar(): void {
        const unidad = this.unidades.find((u) => u.clave === this.unidad);
        const cuantas = enteroEscrito(this.cuantas);
        this.segundosChange.emit(!unidad ? null : cuantas > 0 ? cuantas * unidad.segundos : undefined);
    }
}
