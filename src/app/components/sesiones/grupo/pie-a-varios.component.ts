import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AVarios } from './a-varios';

/** Los botones de apuntar a varios: cancelar y el que lo envía (dentro); a medias, cerrar y repetirlo con quien falta. */
@Component({
    selector: 'app-pie-a-varios',
    template: `
        <button type="button" class="como-boton" [disabled]="varios.enviando" (click)="cerrar.emit()">{{varios.aMedias ? 'Cerrar' : 'Cancelar'}}</button>
        @if (varios.aMedias) {
            <button type="button" class="como-boton como-boton--principal" (click)="reintentar.emit()">Reintentar con {{varios.faltan.length === 1 ? varios.faltan[0].quien.nombre : 'los que faltan'}}</button>
        } @else {
            <ng-content></ng-content>
        }`,
    styleUrls: ['./pie-a-varios.component.sass'],
})
export class PieAVariosComponent {
    @Input({ required: true }) varios!: AVarios;
    @Output() readonly cerrar = new EventEmitter<void>();
    @Output() readonly reintentar = new EventEmitter<void>();
}
