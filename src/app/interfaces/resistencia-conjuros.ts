import { Id_nombre } from './genericas';

/** A qué resiste: a los conjuros o a los poderes psiónicos. */
export type TipoRc = 'conjuros' | 'poderes';

/**
 * Lo que hace crecer la cifra: sus DG, sus niveles de clase (sin los de la clase que lleva su raza), su nivel de personaje,
 * el VD de la criatura base (en un PJ, su nivel de personaje), los niveles de la clase de su raza o los DG que da esa clase.
 */
export type MedidaRc = 'dg' | 'nivel_de_clase' | 'nivel_de_personaje' | 'vd' | 'clase_racial' | 'dg_clase_racial';

/**
 * La resistencia a conjuros (o a poderes) como dato (`Rc_formulas` de una raza, una plantilla o un rasgo racial; API 1.81.0):
 * `Base` + `Veces` × ⌊(`Por` − `Por_encima_de`) ÷ `Cada`⌋ + el modificador de `Caracteristica`, entre `Minimo` y `Maximo`.
 */
export interface RcFormulaDato {
    Tipo: TipoRc;
    Base: number;
    /** `null`: una cifra fija. */
    Por: MedidaRc | null;
    Veces: number;
    Cada: number;
    Por_encima_de: number;
    Caracteristica: Id_nombre | null;
    Minimo: number | null;
    Maximo: number | null;
    /** La fila solo vale con esos DG (la criatura arquetípica, por tramos); `null`, sin ese límite. */
    Dg_desde: number | null;
    Dg_hasta: number | null;
    /** Se suma a la que ya tenga, y el total no baja de `Minimo` (el dracoliche, +3 y 16). */
    Suma: boolean;
    /** Solo entonces («en la oscuridad»); `null`, siempre. */
    Condicion: string | null;
}

export interface RcFormulaCreate {
    tipo: TipoRc;
    base: number;
    por: MedidaRc | null;
    veces: number;
    cada: number;
    por_encima_de: number;
    id_caracteristica: number | null;
    minimo: number | null;
    maximo: number | null;
    dg_desde: number | null;
    dg_hasta: number | null;
    suma: boolean;
    condicion: string | null;
}

/** La que tiene el personaje con sus DG y niveles de ahora (`resistenciaConjurosTotal` de la ficha), con de dónde sale. */
export interface ResistenciaConjurosTotal {
    tipo: TipoRc;
    total: number;
    condicion: string | null;
    partes: Array<{ origen: string; valor: number; }>;
}
