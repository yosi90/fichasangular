import { Type } from '@angular/core';
import { FranjaComoEstaComponent } from './franja-como-esta.component';

/** Lo que la ficha enseña de cómo está el personaje, en un solo trozo que se carga aparte. */
export interface PiezasDeComoEsta {
    franja: Type<unknown>;
}

export const PIEZAS_DE_COMO_ESTA: PiezasDeComoEsta = {
    franja: FranjaComoEstaComponent,
};
