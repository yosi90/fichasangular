/*
 * Cómo está un personaje entre escenas (contrato: `docs/publica/endpoints/personajes.md`, «Cómo está entre escenas»). Lo
 * calcula la API; aquí se enseña y se manda lo que cambia.
 */

/** De dónde sale un uso: la aptitud, el rasgo, la dote… o la pieza, con su id. */
export interface OrigenDeUso {
    tipo: string;
    id: number;
}

export interface EstadoApuntado {
    estado: string;
    nombre: string;
    /** `null`, hasta que se lo quiten. */
    quedanSegundos: number | null;
    de: string | null;
}

export interface EncimaApuntado {
    id: string;
    conjuro: string;
    nivelLanzador: number | null;
    quedanSegundos: number | null;
}

/** El veneno o la enfermedad que ya sabe que tiene, y cuánto falta para su próxima salvación. */
export interface PendienteApuntado {
    id: string;
    nombre: string;
    quedanSegundos: number | null;
}

export interface OtroApuntado {
    nombre: string;
    quedanSegundos: number | null;
}

/** Los preparados (o gastados) de un nivel: sus nombres o, de quien no prepara, cuántos espacios. */
export type ConjurosPorNivel = Record<string, string[]>;

/** Lo que lleva preparado de una clase; `dominio`, uno por nivel. */
export interface ConjurosPreparados {
    niveles: ConjurosPorNivel;
    dominio: Record<string, string>;
}

export interface ConjurosGastados {
    clase: string;
    prepara: boolean;
    niveles: Record<string, string[] | number>;
    dominio?: Record<string, string>;
}

export interface UsoGastado {
    nombre: string;
    de: OrigenDeUso | null;
    gastados: number;
    alDia: number | null;
    porSemana?: boolean;
}

/** Algo que gasta cada día o cada semana, lo haya gastado o no (API 1.134.0). Sin `de`, los puntos de poder. */
export interface UsoDelDia {
    nombre: string;
    de: OrigenDeUso | null;
    alDia: number | null;
    porSemana: boolean;
    gastados: number;
    quedan: number;
}

export interface NivelDelDia {
    nivel: number;
    alDia: number;
    gastados: number;
    dominio: { alDia: number; gastados: number; } | null;
}

/** Los conjuros que le caben cada día en una clase (API 1.134.0). */
export interface ConjurosDelDia {
    clase: string;
    prepara: boolean;
    arcanos: boolean;
    niveles: NivelDelDia[];
}

/** Los que puede preparar de una clase, por nivel, por su nombre (API 1.135.0). Los épicos, en su entrada, a nivel 10. */
export interface ConjurosQuePrepara {
    clase: string;
    niveles: { nivel: number; conjuros: string[]; dominio: string[]; }[];
}

export interface ComoEsta {
    situacion: string;
    pg: number;
    pgMaximos: number;
    noLetal: number;
    temporales: number;
    nivelesNegativos: number;
    estados: EstadoApuntado[];
    encima: EncimaApuntado[];
    pendiente: PendienteApuntado[];
    caracteristicasDanadas: Record<string, number>;
    caracteristicasConsumidas: Record<string, number>;
    /** Los preparados, tal cual llegan: por nivel o, si lanza con más de una clase, por clase. `null`, si no se sabe. */
    conjuros: Record<string, unknown> | null;
    conjurosGastados: ConjurosGastados[];
    usosGastados: UsoGastado[];
    otros: OtroApuntado[];
    /** `null` con una API anterior a la 1.134.0 o en la lectura del grupo: no se sabe qué tiene para gastar. */
    usos: UsoDelDia[] | null;
    conjurosAlDia: ConjurosDelDia[] | null;
}

/** Lo que le pasa, y no en qué queda (API 1.134.0): la cuenta la hace la API. */
export interface CambioDePuntos {
    dano?: number;
    noLetal?: number;
    cura?: number;
    temporales?: number;
}

/** Lo que se manda en un evento `estado`: lo que va sustituye a lo que había, y lo que no va se queda. */
export interface ComoEstaDto {
    pg?: number;
    estable?: boolean;
    muerto?: boolean;
    nivelesNegativos?: number;
    estados?: { estado: string; quedanSegundos: number | null; de?: string | null; }[];
    encima?: { id: string; quedanSegundos?: number | null; }[];
    pendiente?: { id: string; quedanSegundos?: number | null; }[];
    caracteristicasDanadas?: Record<string, number>;
    caracteristicasConsumidas?: Record<string, number>;
    conjuros?: Record<string, unknown> | null;
    conjurosGastados?: ConjurosGastados[];
    usosGastados?: UsoGastado[];
    otros?: OtroApuntado[];
    /** Las piezas que gasta: se restan de su equipo. */
    objetos?: { idPersonajeEquipo: number; nombre: string; cantidad: number; }[];
    cambio?: CambioDePuntos;
}

/** El cuerpo de un descanso: noches u horas. */
export interface DescansoDto {
    noches?: number;
    horas?: number;
    diaEntero?: boolean;
    cuidados?: boolean;
    recuperaConjuros?: boolean;
    conjuros?: Record<string, unknown>;
}

/** Lo que le devuelve un descanso (API 1.134.0). */
export interface LoRecuperado {
    pg: number;
    noLetal: number;
    caracteristicas: Record<string, number>;
    conjuros: ConjurosGastados[];
    usos: UsoGastado[];
    /** Los estados que se le pasan; `queda`, en el que se quedan si es otro más leve. */
    estados: { nombre: string; queda: string | null; }[];
    seAcaba: string[];
    leToca: string[];
}

export interface ConsultaDeDescanso {
    comoEsta: ComoEsta;
    recupera: LoRecuperado;
}

/** Una pieza que no se ha podido gastar: ya no la tiene, no le quedan tantas o no se gasta. */
export interface NoGastado {
    idPersonajeEquipo: number;
    nombre: string;
    cantidad: number;
    motivo: string;
}

/** Un estado del catálogo (`GET /estados`). */
export interface EstadoDelCatalogo {
    clave: string;
    nombre: string;
    descripcion: string;
    manual: string;
    pagina: string;
    seApunta: boolean;
}

/** Cómo está cada uno de una campaña (`GET /campanas/{id}/fichas/como-estan`). */
export interface ComoEstaDelGrupo {
    idPersonaje: number;
    nombre: string;
    pnj: boolean;
    sesion: { numero: number; version: string; } | null;
    comoEsta: ComoEsta;
    /** Desde la API 1.134.0; vacías antes. */
    clases: { nombre: string; nivel: number; }[];
    /** Si se puede apuntar lo que le pasa (`cambio`): desde la API 1.134.0. */
    admiteCambios: boolean;
}
