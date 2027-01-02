import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { UsoDelDia } from 'src/app/interfaces/como-esta';
import { enteroEscrito } from 'src/app/services/utils/normalizacion';

/** Hasta cuántos se pintan con sus casillas; con más, se dice cuántos se gastan. */
const CON_CASILLAS = 10;

/** Algo que se gasta cada día: lo que le queda, con sus casillas, y gastar o recuperar uno. Si son muchos, cuántos se gastan. */
@Component({
    selector: 'app-fila-de-uso',
    template: `
        <div class="uso">
            <span class="uso__nombre">{{uso.nombre}} @if (uso.porSemana) { <small>Cada semana</small> }</span>
            @if (casillas.length > 0) {
                <span class="uso__casillas" aria-hidden="true">@for (llena of casillas; track $index) { <i [class.uso__vacia]="!llena"></i> }</span>
            }
            <span class="uso__quedan">{{uso.quedan}} @if (uso.alDia !== null) { de {{uso.alDia}} }</span>
            @if (puede) {
                <span class="uso__botones">
                    @if (!deUnoEnUno && esDeMuchos) {
                        <label class="comercio-campo uso__cuantos"><span class="solo-lectores">Cuántos: {{uso.nombre}}</span>
                            <input type="text" inputmode="numeric" autocomplete="off" maxlength="4" [(ngModel)]="cuantos"></label>
                    }
                    <button type="button" class="como-boton como-boton--icono" [attr.aria-label]="'Recuperar ' + (cantidad === 1 ? 'uno' : cantidad) + ': ' + uso.nombre" title="Recuperar"
                        [disabled]="cantidad < 1 || uso.gastados < 1" (click)="gastar.emit(-recupera)"><mat-icon data-icono="accion">undo</mat-icon></button>
                    <button type="button" class="como-boton" [attr.aria-label]="'Gastar: ' + uso.nombre" [disabled]="cantidad < 1 || uso.quedan < cantidad" (click)="gastar.emit(cantidad)">Gastar</button>
                </span>
            }
        </div>`,
    styleUrls: ['./fila-de-uso.component.sass'],
    imports: [FormsModule, MatIconModule],
})
export class FilaDeUsoComponent {
    @Input({ required: true }) uso!: UsoDelDia;
    @Input() puede = false;
    /** Los espacios de conjuro, que se gastan de uno en uno. */
    @Input() deUnoEnUno = false;
    /** Cuántos gasta; con menos, los que recupera. */
    @Output() readonly gastar = new EventEmitter<number>();

    cuantos = '1';

    get esDeMuchos(): boolean {
        return (this.uso.alDia ?? 0) > CON_CASILLAS;
    }

    /** Los que se gastan de una vez; 0, si lo escrito no vale. */
    get cantidad(): number {
        if (this.deUnoEnUno || !this.esDeMuchos)
            return 1;
        return enteroEscrito(this.cuantos);
    }

    get recupera(): number {
        return Math.min(this.cantidad, this.uso.gastados);
    }

    get casillas(): boolean[] {
        return this.esDeMuchos ? [] : Array.from({ length: this.uso.alDia ?? 0 }, (_, i) => i < this.uso.quedan);
    }
}
