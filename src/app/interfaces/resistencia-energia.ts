/**
 * Una resistencia a la energía como dato (tanda 8h, E2): la de una raza (`Resistencias_energia` de la raza) o la de una
 * plantilla, que lleva también los DG desde los que vale (`Dgs_minimos`: la criatura celestial, frío 5 hasta 7 DG y 10
 * desde 8). Desde la tanda 8w, también la de un rasgo racial (cachés `razas` 52, `monstruos` 38 y `plantillas` 33), que
 * lleva si se suma a las demás (`Se_suma`: la quitina de la dromita) en lugar de contar solo la más alta.
 */
export interface ResistenciaEnergiaDato {
    Id_tipo: number;
    Tipo: string;
    Valor: number;
    Dgs_minimos?: number;
    Se_suma?: boolean;
}

/**
 * La resistencia a la energía que da una aptitud en la tabla de una clase, en ese nivel (`Resistencias_energia` de cada
 * aptitud de `Desglose_niveles`, caché `clases` 59, tanda 8w). Sin energía (`Id_tipo` `null`), vale a la que el personaje
 * eligió como extra de la aptitud (la «Resistencia a la energía» del alma predilecta). `Se_suma`: se suma a las demás en
 * lugar de contar solo la más alta; con `Solo_a_la_natural`, solo a la natural (la de la raza, las plantillas y los rasgos
 * raciales: el acechador invernal de Iborighu, *Escarcha ardiente*, pág. 73; E2 de la revisión del máster de la 8w).
 */
export interface ResistenciaEnergiaDeAptitud {
    Id_tipo: number | null;
    Tipo: string;
    /** 0 con `Inmune`. */
    Valor: number;
    Se_suma: boolean;
    Solo_a_la_natural: boolean;
    /**
     * Inmunidad a esa energía en vez de una cifra (caché `clases` 61, tanda 8y): la «Inmunidad a la energía» del erudito
     * elemental a 10.º (*El arcano completo*, pág. 41). Sin el campo, no.
     */
    Inmune?: boolean;
    /**
     * Sin `Id_tipo`: la aptitud de la clase cuyo extra elegido da la energía (la «Especialidad elemental» del erudito; caché
     * `clases` 61, tanda 8y). Sin el campo, la propia aptitud.
     */
    Id_especial_energia?: number | null;
}

/**
 * Una resistencia a la energía en el alta y la edición de una raza o una plantilla (`resistencias_energia` del cuerpo, en su
 * raíz): la energía, su cifra (de 1 a 100) y, solo en la plantilla, los DG desde los que vale (1 por defecto).
 */
export interface ResistenciaEnergiaCreate {
    id_tipo: number;
    valor: number;
    dgs_minimos?: number;
    /** Solo en un rasgo racial (tanda 8x): se suma a las demás (la quitina de la dromita). */
    se_suma?: boolean;
}

/**
 * Una resistencia de una aptitud de la tabla de una clase en el alta y la edición de la clase (`Resistencias_energia` de cada
 * aptitud de `Desglose_niveles`, tanda 8x): `Id_tipo` `null`, la energía que se elige como extra de la aptitud.
 */
export interface ResistenciaEnergiaDeAptitudCreate {
    Id_tipo: number | null;
    /** `null` con `Inmune`. */
    Valor: number | null;
    Se_suma: boolean;
    Solo_a_la_natural: boolean;
    /** Tanda 8y: inmunidad, sin cifra ni `Se_suma`. Se conserva al editar la clase. */
    Inmune?: boolean;
    /** Tanda 8y: solo sin `Id_tipo`; la aptitud de la tabla de la clase cuyo extra da la energía. Se conserva al editar. */
    Id_especial_energia?: number | null;
}

/**
 * El total de una resistencia a la energía de la ficha (`resistenciasEnergia` de `GET /personajes/{id}`): la más alta de su
 * raza, sus plantillas, sus rasgos raciales y sus aptitudes de clase (no se apilan, *Guía del Dungeon Master*, pág. 298)
 * más lo que suman sus dotes y las que se suman (tanda 8w). `cuenta: false`, la de una fuente que no cuenta.
 */
export interface ResistenciaEnergiaTotal {
    idTipo: number;
    energia: string;
    total: number;
    /** Inmune a esa energía (la de una aptitud de clase, el erudito elemental a 10.º; tanda 8y): la ficha dice «inmune». */
    inmune?: boolean;
    origenes: { origen: string; valor: number; cuenta: boolean; inmune?: boolean; /** De lo que lleva puesto: no cuenta para los prerrequisitos. */ equipo?: boolean; }[];
}

/**
 * Una energía a la que algo es vulnerable o inmune como dato (tanda 8z, E10): `Id_tipo` de los tipos de daño (ácido,
 * electricidad, frío, fuego o sónico).
 */
export interface EfectoEnergia {
    Id_tipo: number;
    Tipo: string;
}

/**
 * Las vulnerabilidades y las inmunidades a la energía como dato de un rasgo racial (cachés `razas` 54, `monstruos` 40,
 * `plantillas` 34), de un subtipo y de los rasgos de un subtipo (caché `subtipos` 9; tanda 8z). La vulnerable recibe la
 * mitad más (+50 %) del daño de esa energía (*Manual de monstruos*, pág. 317); la inmunidad a esa misma energía la anula.
 * Sin los campos (cachés de antes), ninguna.
 */
export interface EfectosEnergia {
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
}

/**
 * Una vulnerabilidad a la energía de la ficha (`vulnerabilidadesEnergia` de `GET /personajes/{id}`, tanda 8z): una por
 * energía aunque la den varias fuentes (no se apilan), con todas en `origenes`; sin las energías a las que es inmune.
 */
export interface VulnerabilidadEnergiaTotal {
    idTipo: number;
    energia: string;
    origenes: { origen: string; }[];
}
