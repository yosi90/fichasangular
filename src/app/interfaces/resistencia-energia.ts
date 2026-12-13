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
 * Una resistencia a la energía en el alta y la edición de una raza o una plantilla (`resistencias_energia` del cuerpo, en su
 * raíz): la energía, su cifra (de 1 a 100) y, solo en la plantilla, los DG desde los que vale (1 por defecto).
 */
export interface ResistenciaEnergiaCreate {
    id_tipo: number;
    valor: number;
    dgs_minimos?: number;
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
