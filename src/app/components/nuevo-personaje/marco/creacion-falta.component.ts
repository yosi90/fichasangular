import { Component, Input, ViewEncapsulation } from '@angular/core';

/** Lo que falta para poder seguir y, si está en la pantalla, el `id` del elemento al que lleva. */
export interface FaltaPaso {
    texto: string;
    destino?: string | null;
}

/** Lo primero que se puede usar dentro de un elemento: un botón, un campo o una casilla. */
const ENFOCABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [role="combobox"], [tabindex="0"]';

/**
 * Por qué el botón de seguir está apagado, junto a él: en el pie de un paso (`app-creacion-pie [falta]`) y en el de una
 * ventana (`app-creacion-ventana [falta]`). Si lo que falta está a la vista (`destino`), es un botón que lleva allí.
 */
@Component({
    selector: 'app-creacion-falta',
    template: `
        <p class="creacion-falta" role="status">
            <mat-icon aria-hidden="true">error_outline</mat-icon>
            <button type="button" class="creacion-enlace creacion-falta__ir" *ngIf="falta.destino; else soloTexto" (click)="ir()">{{falta.texto}}</button>
            <ng-template #soloTexto><span>{{falta.texto}}</span></ng-template>
        </p>`,
    styleUrls: ['./creacion-falta.sass'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class CreacionFaltaComponent {
    @Input({ required: true }) falta!: FaltaPaso;

    ir(): void {
        const destino = this.falta.destino ? document.getElementById(this.falta.destino) : null;
        if (!destino)
            return;
        destino.scrollIntoView({ block: 'center' });
        (destino.matches(ENFOCABLE) ? destino : destino.querySelector<HTMLElement>(ENFOCABLE))?.focus({ preventScroll: true });
    }
}
