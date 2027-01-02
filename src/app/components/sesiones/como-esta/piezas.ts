import { Type } from '@angular/core';
import { FranjaComoEstaComponent } from './franja-como-esta.component';
import { GastarConjurosComponent } from './gastar-conjuros.component';
import { GastarEquipoComponent } from './gastar-equipo.component';
import { GastarUsosComponent } from './gastar-usos.component';

/** Lo que la ficha enseña de cómo está el personaje, en un solo trozo que se carga aparte. */
export interface PiezasDeComoEsta {
    franja: Type<unknown>;
    conjuros: Type<unknown>;
    usos: Type<unknown>;
    equipo: Type<unknown>;
}

export const PIEZAS_DE_COMO_ESTA: PiezasDeComoEsta = {
    franja: FranjaComoEstaComponent,
    conjuros: GastarConjurosComponent,
    usos: GastarUsosComponent,
    equipo: GastarEquipoComponent,
};
