import { AmbitoDetalle } from "./ambito";
import { DominioDetalle } from "./dominio";
import { PabellonDetalle } from "./pabellon";
import { ManualReferencia } from "./manual";

export interface DeidadAlineamientoRef {
    Id: number;
    Id_basico: number;
    Nombre: string;
}

export interface DeidadArmaRef {
    Id: number;
    Nombre: string;
}

export interface DeidadGeneroRef {
    Id: number;
    Nombre: string;
}

export interface DeidadDetalle {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Manual: ManualReferencia;
    Alineamiento: DeidadAlineamientoRef;
    Arma: DeidadArmaRef;
    Pabellon: PabellonDetalle;
    Genero: DeidadGeneroRef;
    Ambitos: AmbitoDetalle[];
    Dominios: DominioDetalle[];
    /**
     * Si los tiene, los únicos alineamientos básicos de sus devotos de una clase con `Alineamiento_deidad` (MJ cap. 3:
     * los clérigos de San Cuthbert, LB o LN). Vacío: la regla general (a un paso, neutral solo si la deidad lo es).
     */
    Alineamientos_devotos?: { Id: number; Nombre: string; }[];
    /**
     * Sus clérigos pueden ser de cualquier alineamiento y lanzar conjuros de cualquier descriptor de alineamiento (las de
     * Eberron; *Escenario de campaña de Eberron*, pág. 36; caché `deidades` 5, API 1.88.0).
     */
    Alineamiento_libre?: boolean;
    /**
     * El extra de una aptitud que fija a sus devotos (caché `deidades` 4, tanda 11): los clérigos legales neutrales de Wee
     * Jas canalizan energía negativa; los de San Cuthbert, positiva. `Alineamiento` `null`, a todos. Manda sobre lo que
     * pide el extra por la actitud.
     */
    Extras_devotos?: ExtraDeLosDevotos[];
    Oficial: boolean;
}

/** Un extra que fija una deidad a sus devotos (`Extras_devotos`), con su `Frase` («Legal neutral: … (Energía negativa)»). */
export interface ExtraDeLosDevotos {
    Especial: { Id: number; Nombre: string; };
    Extra: { Id: number; Nombre: string; };
    Alineamiento: { Id: number; Nombre: string; } | null;
    Frase: string;
}


/** Cuerpo de `POST /deidades/add` y `PUT /deidades/<id>` (el mismo; hito 9 del roadmap de inserciones). */
export interface DeidadCuerpo {
    deidad: {
        nombre: string;
        descripcion: string;
        id_manual: number;
        pagina: number;
        /** `null`: «No aplica». */
        id_alineamiento: number | null;
        /** 0 es «Elegir» (la elige quien la venera); `null`, sin arma. */
        id_arma: number | null;
        /** `null`: sin panteón. */
        id_pabellon: number | null;
        id_genero: number;
        oficial: boolean;
    };
    ambitos: number[];
    dominios: number[];
    alineamientos_devotos: number[];
}
