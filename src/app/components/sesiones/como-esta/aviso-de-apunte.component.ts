import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';

/** Lo que se dice al apuntar: lo que ha fallado, con su «Reintentar», lo que ha cambiado mientras tanto y la sesión que se abre. */
@Component({
    selector: 'app-aviso-de-apunte',
    template: `
        @if (cuaderno.error) {
            <div class="bloque-error como-error" role="alert">
                <span>{{cuaderno.error}}</span>
                @if (cuaderno.reintentable) { <button type="button" class="como-boton" [disabled]="cuaderno.guardando" (click)="repetir.emit()">Reintentar</button> }
            </div>
        } @else if (cuaderno.aviso) {
            <p class="como-aviso" role="alert">{{cuaderno.aviso}}</p>
        } @else if (cuaderno.avisoDeSesion) {
            <p class="como-nota">{{cuaderno.avisoDeSesion}}</p>
        }`,
    styleUrls: ['./aviso-de-apunte.component.sass'],
})
export class AvisoDeApunteComponent {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Output() readonly repetir = new EventEmitter<void>();
}
