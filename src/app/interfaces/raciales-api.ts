import { RacialDetalle } from "./racial";
import { RcFormulaCreate } from "./resistencia-conjuros";
import { ResistenciaEnergiaCreate } from "./resistencia-energia";

export interface RacialCreateCore {
    nombre: string;
    descripcion?: string;
    oficial: boolean;
    /** La característica de su CD (10 + ½ DG raciales + su modificador); sin ella, no se manda. */
    id_caracteristica_cd?: number;
    /** Si esa CD cuenta todos los DG y no solo los raciales; al modificar, sin él se conserva (el formulario lo manda siempre). */
    cd_dg_totales?: boolean;
    /** Lo que se suma además a esa CD (el bonificador racial de su texto); al modificar, sin él se conserva (el formulario lo manda siempre). */
    cd_bonificador?: number;
    /** Los puntos de poder adicionales que da a la reserva; al modificar, sin ellos se conservan (el formulario los manda siempre). */
    puntos_poder?: number;
    /** Los que da por cada nivel de personaje; igual. */
    puntos_poder_por_nivel?: number;
    /**
     * Su energía es la de la resistencia a la energía que da otro de sus rasgos (el rayo de la dromita); al modificar, sin
     * él se conserva (el formulario lo manda siempre). Tanda 8z.
     */
    energia_elegida?: boolean;
    /** La reducción del daño que da («10/mágica»; hasta 100 caracteres; vacía o `null`, ninguna); al modificar, sin ella se conserva. Tanda 8z. */
    reduccion_dano?: string | null;
    resistencia_conjuros?: string | null;
    /** Lo que suma a la armadura natural que ya tenga; el formulario la manda si da alguna o si la tenía. */
    armadura_natural?: number;
}

export interface RacialCreateDote {
    id_dote: number;
    id_extra?: number;
    /** Quien ya la tiene elige otra cuyos prerrequisitos cumpla (el formulario lo manda siempre). */
    otra_si_la_tiene?: boolean;
}

export interface RacialCreateHabilidadBase {
    id_habilidad: number;
    rangos: number;
    id_extra?: number;
    se_considera_clasea: boolean;
    /** El caso en que cuenta; sin ella, cuenta siempre. */
    condicion?: string;
    /** Rangos gratuitos por cada DG racial del personaje (sin él, 0; desde el 2026-12-04). */
    rangos_por_dg?: number;
    /** No es un bonificador racial: se suma al de la raza. */
    se_suma?: boolean;
    /** Los rangos, por cada tantos niveles de la clase que da el rasgo (API 1.89.0; sin él, los rangos tal cual). */
    cada_niveles_de_clase?: number;
}

export interface RacialCreateHabilidadCustom {
    id_habilidad: number;
    rangos: number;
    id_extra?: number;
    se_considera_clasea: boolean;
}

export interface RacialCreateHabilidades {
    base?: RacialCreateHabilidadBase[];
    custom?: RacialCreateHabilidadCustom[];
}

export interface RacialCreateCaracteristica {
    id_caracteristica: number;
    cantidad: number;
}

export interface RacialCreateSalvacion {
    id_salvacion: number;
    cantidad: number;
    /** El caso en que cuenta; sin ella, cuenta siempre. */
    condicion?: string;
}

export interface RacialCreateSortilega {
    id_conjuro: number;
    nivel_lanzador: string;
    usos_diarios: string;
}

export interface RacialCreateAtaque {
    descripcion: string;
}

export interface RacialCreatePrerequisitoRaza {
    id_raza: number;
}

export interface RacialCreatePrerequisitoCaracteristica {
    id_caracteristica: number;
    cantidad: number;
    opcional?: number;
}

export interface RacialCreatePrerequisitos {
    raza?: RacialCreatePrerequisitoRaza[];
    caracteristica?: RacialCreatePrerequisitoCaracteristica[];
}

/** Una fila de `progresion[]`: lo que el rasgo da o cambia desde N DG o nivel N (`RacialProgresion` al leer). */
export interface RacialCreateProgresion {
    medida: 'dg' | 'nivel' | 'linea';
    desde: number;
    id_racial_gana?: number;
    id_racial_sustituye?: number;
    id_tipo_dote?: number;
    velocidad?: { tipo: 'correr' | 'nadar' | 'volar' | 'trepar' | 'excavar'; pies?: number; id_maniobrabilidad?: number; se_suma?: boolean; pies_si_la_tiene?: number; como_terrestre?: boolean; };
    valor?: string;
    /** Una elección más del grupo opcional de su raza con ese número (1-99): el segundo sigilo de poder del iluminiano. */
    elige_opcional?: number;
    /** Las filas con el mismo número y `desde` son una elección: se gana uno de sus rasgos (1-99). */
    alternativa?: number;
    /** Cuándo toca esa opción, para quien elige (hasta 200 letras). */
    condicion?: string;
}

/** Una raza o un tipo de criatura como el que cuenta quien tiene el rasgo (`Cuenta_como` al leer): una sola de las dos claves. */
export type RacialCreateCuentaComo = { id_raza: number; } | { id_tipo: number; };

/** Contra qué criatura cuenta un bonificador condicional: una sola de las tres claves. */
export type RacialCreateBonificadorContra = { id_tipo: number; } | { id_subtipo: number; } | { id_raza: number; };

/** Una fila de `bonificadores_condicionales[]` (`RacialBonificadorCondicional` al leer). */
export interface RacialCreateBonificadorCondicional {
    id_objetivo: number;
    id_tipo_bonificador: number;
    cantidad: number;
    condicion: string;
    contra: RacialCreateBonificadorContra[];
    /** La piden las pruebas de característica y habilidades (`Caracteristica_en_el_rasgo` del objetivo), y solo ellas. */
    id_caracteristica: number | null;
    /** Si la cantidad sigue la cifra del rasgo (`Valor` de su progresión). */
    cantidad_del_valor: boolean;
    /** Si no pasa de los DG del personaje (krau, al nivel de lanzador). */
    tope_dg: boolean;
}

export interface RacialCreateRequest {
    racial: RacialCreateCore;
    dotes?: RacialCreateDote[];
    habilidades?: RacialCreateHabilidades;
    caracteristicas?: RacialCreateCaracteristica[];
    salvaciones?: RacialCreateSalvacion[];
    sortilegas?: RacialCreateSortilega[];
    ataques?: RacialCreateAtaque[];
    prerrequisitos?: RacialCreatePrerequisitos;
    /** Al modificar, sin ella se conserva la que había; el formulario la manda siempre (`[]`, ninguna). */
    progresion?: RacialCreateProgresion[];
    /** Al modificar, sin ellos se conservan; el formulario los manda siempre (`[]`, ninguno). */
    bonificadores_condicionales?: RacialCreateBonificadorCondicional[];
    /** Al modificar, sin él se conserva; el formulario lo manda siempre (`[]`, ninguno). */
    cuenta_como?: RacialCreateCuentaComo[];
    /** Las resistencias a la energía que da el rasgo, con `se_suma` (tanda 8x); el formulario las manda siempre. */
    resistencias_energia?: ResistenciaEnergiaCreate[];
    /** La resistencia a conjuros como dato; al modificar, sin ella se conserva (el formulario la manda siempre). */
    rc_formulas?: RcFormulaCreate[];
    /**
     * Las energías a las que hace vulnerable e inmune (los ids de los tipos de daño; tanda 9 de las reglas épicas, API
     * 1.71.0). Al modificar, sin ellas se conservan; el formulario las manda siempre (`[]`, ninguna).
     */
    vulnerabilidades_energia?: number[];
    inmunidades_energia?: number[];
}

export interface RacialCreateApiResponse {
    message: string;
    idRacial: number;
    racial?: RacialDetalle;
}

export interface RacialCreateResponse {
    message: string;
    idRacial: number;
    racial: RacialDetalle;
}

export interface RacialUpdateRequest extends RacialCreateRequest {}

export interface RacialUpdateApiResponse extends RacialCreateApiResponse {}

export interface RacialUpdateResponse extends RacialCreateResponse {}

export interface RacialPrerequisitosPatchRequest {
    prerrequisitos: RacialCreatePrerequisitos;
}

export interface RacialPrerequisitosPatchApiResponse extends RacialCreateApiResponse {}

export interface RacialPrerequisitosPatchResponse extends RacialCreateResponse {}
