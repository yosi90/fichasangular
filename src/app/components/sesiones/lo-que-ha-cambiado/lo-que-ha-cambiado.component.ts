import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

/** La tarjeta con lo que ha cambiado en su ficha, una línea por cosa: con otro cuerpo o sin una plantilla. */
@Component({
    selector: 'app-lo-que-ha-cambiado',
    imports: [MatButtonModule],
    template: `
        <section class="historial__formulario" aria-label="Lo que ha cambiado">
            <div role="status" class="hecho">
                <span class="historial__titulo">{{titulo}}</span>
                <ul class="historial__eventos">
                    @for (linea of lineas; track $index) {
                        <li>{{linea}}</li>
                    }
                </ul>
            </div>
            <div class="historial__acciones">
                <button type="button" mat-raised-button color="primary" (click)="entendido.emit()">Entendido</button>
            </div>
        </section>`,
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './lo-que-ha-cambiado.component.sass'],
})
export class LoQueHaCambiadoComponent {
    @Input({ required: true }) titulo = '';
    @Input() lineas: string[] = [];
    @Output() readonly entendido = new EventEmitter<void>();
}
