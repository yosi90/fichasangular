import { Conjuro } from "./conjuro";

export interface AptitudSortilega {
    Conjuro: Conjuro,
    /** Un número o, la de un rasgo, un texto («igual a sus niveles de clase»). */
    Nivel_lanzador: number | string;
    /** El calculado con el personaje (la ficha); `null` si no se sabe: entonces vale el texto. */
    Nivel_lanzador_total?: number | null;
    /** Su CD para el personaje (la ficha); `null` si no tiene o no se sabe. */
    Cd?: number | null;
    Usos_diarios:  string;
    Descripcion: string;
    Dgs_necesarios: number;
    Origen: string;
    /** La de un rasgo que da una aptitud de clase: se deriva y no se guarda. */
    De_aptitud?: boolean;
}