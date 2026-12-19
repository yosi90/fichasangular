import { Dote } from "./dote";

export interface DoteLegacy {
    Nombre: string;
    Descripcion: string;
    Beneficio: string;
    Pagina: number;
    Extra: string;
    Origen: string;
    /** La conserva sin poder usarla hasta que vuelva a cumplir sus prerrequisitos (MJ pág. 87; desde el 2026-11-13). */
    Sin_prerrequisitos?: boolean;
    /** La ex clase por la que la pierde («Ex bersérker frenético»; C1 de la revisión de la tanda 9). Sin dato, no la pierde. */
    Perdida_por?: string[];
}

interface DoteContextoBase {
    Entidad: "personaje" | "raza" | "plantilla";
    Extra: string;
    Id_extra: number;
    /**
     * Adicional: no llena un hueco de dote de sus DG (la «(B)» del bloque de un monstruo; en una plantilla, abajo). Solo lo
     * traen los monstruos y las plantillas.
     */
    Adicional?: boolean;
    /**
     * Las veces que la tiene un monstruo («Dureza (2)» del elasmosaurio; solo si son más de una): suma a sus PG y llena
     * sus huecos de dote una vez por cada una (contrato: `docs/publica/EPICOS_FRONT.md`, «Tanda 8o»).
     */
    Veces?: number;
    /** El monstruo del que es (la de un monstruo, `Entidad` «Monstruo»; solo con él). */
    Id_monstruo?: number;
    /**
     * Su `Id_extra` es un arma natural (`armas_naturales`), no un arma del catálogo: Soltura con un arma con su mordisco
     * (contrato: catalogos.md, «Los extras de las dotes de monstruo»). Solo viene si es verdad.
     */
    Extra_arma_natural?: boolean;
}

export interface DoteContextoPersonaje extends DoteContextoBase {
    Entidad: "personaje";
    Id_personaje: number;
    Origen?: string;
    /**
     * La da una aptitud suya con el extra de otra dote suya (tanda 10: *Lanzamiento crítico*, *Crítico mejorado* con cada
     * arma arrojadiza de su *Soltura con un arma*); no se guarda (`services/utils/dotes-derivadas.ts`). Solo si lo es.
     */
    Derivada_de?: { Aptitud: { Id: number; Nombre: string; }; Dote: { Id: number; Nombre: string; }; };
    /**
     * La conserva sin poder usarla hasta que vuelva a cumplir sus prerrequisitos (al perder un nivel: MJ pág. 87); no es
     * homebrew. Desde el 2026-11-13.
     */
    Sin_prerrequisitos?: boolean;
    /**
     * Suspendida: una dote elevada tras una caída con `dotesElevadas` sin su expiación (contrato: personajes.md, «La mascota
     * inactiva…»; *Libro de obras elevadas*, pág. 39). Se conserva sin poder usarla: no abre la mascota de su fila ni cuenta
     * como prerrequisito.
     */
    Suspendida?: boolean;
    /**
     * La dote de la tabla de una clase ex que la pierde (`Se_pierde_ex` de su fila), con el nombre de la ex clase («Ex
     * bersérker frenético»; contrato: personajes.md; C1 de la revisión del máster de la tanda 9). Se conserva sin poder usarla:
     * no suma ni cuenta como prerrequisito. Solo si la pierde.
     */
    Perdida_por?: string[];
    /**
     * En una dote del compañero animal, el DG total en que la eligió (contrato: «Las dotes y las mejoras que elige el
     * compañero»); sin él, la de su monstruo o su tabla.
     */
    Dg?: number;
    /**
     * El nivel del espacio de conjuro que da la dote en la clase de su `Id_extra` (Capacidad de conjuros mejorada; reglas épicas, tanda 4).
     * Solo en las que dan un espacio (`Dote.Espacio_conjuro_adicional`).
     */
    Nivel_espacio_conjuro?: number;
}

export interface DoteContextoRaza extends DoteContextoBase {
    Entidad: "raza";
    Id_raza: number;
}

export interface DoteContextoPlantilla extends DoteContextoBase {
    Entidad: "plantilla";
    Id_plantilla: number;
    Dg?: number;
    /** La plantilla la da solo si cumple sus prerrequisitos y no la tiene ya (el vampiro, MM1, pág. 258). */
    Solo_si_cumple?: boolean;
    /**
     * Adicional: no llena un hueco de dote de los DG que añade la plantilla (la «(B)» del animal de un licántropo y su
     * Voluntad de hierro, MM1, pág. 178). Solo cuenta en una plantilla que añade DG.
     */
    Adicional?: boolean;
}

export type DoteContexto = DoteContextoPersonaje | DoteContextoRaza | DoteContextoPlantilla;

export interface DoteContextual {
    Dote: Dote;
    Contexto: DoteContexto;
}
