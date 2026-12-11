import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatosIdeaIa, TipoIdeaIa } from 'src/app/services/ideas-ia.service';
// Solo en `imports` y en el `@defer`; fuera, como tipo: así va en su propio trozo.
import { IdeasIaComponent } from './ideas-ia.component';
import type { UsoIdeaIa } from './ideas-ia.component';

/**
 * Las ideas con IA de la creación (`IdeasIaComponent`), cargadas aparte (`@defer`): su código no va en el bundle inicial.
 * Recibe y devuelve lo mismo que ellas.
 */
@Component({
    selector: 'app-ideas-ia-diferida',
    standalone: true,
    imports: [IdeasIaComponent],
    template: `
        @defer (on immediate) {
            <app-ideas-ia [obtenerDatos]="obtenerDatos" [textoActual]="textoActual" (usar)="usar.emit($event)"></app-ideas-ia>
        }`,
    // Sin caja propia: lo de dentro sigue en su sitio, como antes.
    host: { style: 'display: contents' },
})
export class IdeasIaDiferidaComponent {
    @Input() obtenerDatos: () => DatosIdeaIa = () => ({});
    @Input() textoActual: (tipo: TipoIdeaIa) => string = () => '';
    @Output() usar = new EventEmitter<UsoIdeaIa>();
}
