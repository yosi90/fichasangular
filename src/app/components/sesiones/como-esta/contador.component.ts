import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Un número con su − y su +, entre un mínimo y un máximo. */
@Component({
    selector: 'app-contador',
    template: `
        <span class="como-contador" role="group" [attr.aria-label]="de">
            <button type="button" [attr.aria-label]="'Menos: ' + de" [disabled]="bloqueado || valor <= minimo" (click)="valorChange.emit(valor - 1)"><mat-icon data-icono="accion">remove</mat-icon></button>
            <b aria-live="polite">{{valor}}</b>
            <button type="button" [attr.aria-label]="'Más: ' + de" [disabled]="bloqueado || valor >= maximo" (click)="valorChange.emit(valor + 1)"><mat-icon data-icono="accion">add</mat-icon></button>
        </span>`,
    styleUrls: ['./contador.component.sass'],
    imports: [MatIconModule],
})
export class ContadorComponent {
    /** De qué es, para quien no lo ve. */
    @Input({ required: true }) de = '';
    @Input({ required: true }) valor = 0;
    @Input() minimo = 0;
    @Input() maximo = Number.MAX_SAFE_INTEGER;
    @Input() bloqueado = false;
    @Output() readonly valorChange = new EventEmitter<number>();
}
