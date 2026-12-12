/**
 * Una resistencia a la energía como dato (tanda 8h, E2): la de una raza (`Resistencias_energia` de la raza) o la de una
 * plantilla, que lleva también los DG desde los que vale (`Dgs_minimos`: la criatura celestial, frío 5 hasta 7 DG y 10
 * desde 8).
 */
export interface ResistenciaEnergiaDato {
    Id_tipo: number;
    Tipo: string;
    Valor: number;
    Dgs_minimos?: number;
}

/**
 * El total de una resistencia a la energía de la ficha (`resistenciasEnergia` de `GET /personajes/{id}`): la más alta de su
 * raza y sus plantillas más lo que suman sus dotes. `cuenta: false`, la de una fuente que no es la más alta.
 */
export interface ResistenciaEnergiaTotal {
    idTipo: number;
    energia: string;
    total: number;
    origenes: { origen: string; valor: number; cuenta: boolean; }[];
}
