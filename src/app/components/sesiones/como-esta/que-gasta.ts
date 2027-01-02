import { Directive, Input } from '@angular/core';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';

/** Lo común de lo que se gasta donde se lee: sus conjuros, sus usos y su equipo. */
@Directive()
export abstract class QueGasta {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    /** Si quien mira puede apuntar en su ficha. */
    @Input() puede = false;

    /** Si se le puede gastar algo: muerto, solo se ve. */
    get gasta(): boolean {
        return this.puede && this.cuaderno.puedeGastar;
    }
}
