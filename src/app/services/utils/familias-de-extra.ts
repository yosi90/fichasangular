import { DoteExtrasSoportados } from 'src/app/interfaces/dote';
import { toBoolean, toNumber } from './normalizacion';

/**
 * Las banderas de extra de una dote con una sola columna (`Extras_soportados`); las de armaduras y escudos van aparte
 * (`doteSoportaArmaduras`, `doteSoportaEscudos`), con su regla de las dos columnas.
 */
export type BanderaDeExtra = 'Extra_arma' | 'Extra_escuela' | 'Extra_habilidad' | 'Extra_chakra' | 'Extra_fusion'
    | 'Extra_arma_natural' | 'Extra_ataque_especial' | 'Extra_sortilega' | 'Extra_clase_lanzadora' | 'Extra_conjuro'
    | 'Extra_dominio' | 'Extra_material' | 'Extra_energia' | 'Extra_dragon' | 'Extra_opcion';

/** Una familia de extra de las dotes: su bandera y cómo se ve. */
export interface FamiliaDeExtra {
    bandera: BanderaDeExtra;
    /** En el detalle de la dote, entre los tipos de extra que admite. */
    enElDetalle: string;
    /** La etiqueta del campo del extra en el selector de dotes; `null`, «Extra». */
    etiqueta: string | null;
    /** Si se elige algo que ya tiene la criatura (catalogos.md, «Los extras de las dotes de monstruo»). */
    deCriatura: boolean;
    /** Si es de *Magic of Incarnum* (el formulario de dotes no carga esos catálogos). */
    incarnum?: boolean;
}

/**
 * Las familias de extra de las dotes, en el orden en que se muestran: la misma tabla que `utils/extras_de_dote.py` en la API
 * (revisión de duplicados de la 8g, tanda 8h). La recorren los dos mapeadores de dotes, el detalle de la dote, el selector
 * de dotes y `doteAdmiteExtra`.
 */
export const FAMILIAS_DE_EXTRA: readonly FamiliaDeExtra[] = [
    { bandera: 'Extra_arma', enElDetalle: 'Armas', etiqueta: null, deCriatura: false },
    { bandera: 'Extra_escuela', enElDetalle: 'Escuelas', etiqueta: null, deCriatura: false },
    { bandera: 'Extra_habilidad', enElDetalle: 'Habilidades', etiqueta: null, deCriatura: false },
    { bandera: 'Extra_chakra', enElDetalle: 'Chakras', etiqueta: 'Chakra', deCriatura: false, incarnum: true },
    { bandera: 'Extra_fusion', enElDetalle: 'Crisoles de almas', etiqueta: 'Crisol de almas', deCriatura: false, incarnum: true },
    { bandera: 'Extra_arma_natural', enElDetalle: 'Sus armas naturales', etiqueta: null, deCriatura: true },
    { bandera: 'Extra_ataque_especial', enElDetalle: 'Sus ataques especiales', etiqueta: null, deCriatura: true },
    { bandera: 'Extra_sortilega', enElDetalle: 'Sus aptitudes sortílegas', etiqueta: null, deCriatura: true },
    { bandera: 'Extra_clase_lanzadora', enElDetalle: 'Sus clases lanzadoras', etiqueta: 'Clase', deCriatura: true },
    { bandera: 'Extra_conjuro', enElDetalle: 'Sus conjuros', etiqueta: 'Conjuro', deCriatura: true },
    { bandera: 'Extra_dominio', enElDetalle: 'Sus dominios', etiqueta: 'Dominio', deCriatura: true },
    { bandera: 'Extra_material', enElDetalle: 'Materiales', etiqueta: 'Material', deCriatura: false },
    { bandera: 'Extra_energia', enElDetalle: 'Energías', etiqueta: 'Energía', deCriatura: false },
    { bandera: 'Extra_dragon', enElDetalle: 'Tipos de dragón', etiqueta: 'Tipo de dragón', deCriatura: false },
    { bandera: 'Extra_opcion', enElDetalle: 'Opciones', etiqueta: 'Opción', deCriatura: false },
];

/** Las banderas de la tabla como números (0 si no vienen): lo que leen los dos mapeadores de dotes. */
export function banderasDeExtra(raw: unknown): Record<BanderaDeExtra, number> {
    const soportados = (raw ?? {}) as Record<string, unknown>;
    return Object.fromEntries(FAMILIAS_DE_EXTRA.map(({ bandera }) => [bandera, toNumber(soportados[bandera], 0)])) as Record<BanderaDeExtra, number>;
}

/** Si la dote tiene la bandera de la familia. */
export function tieneLaFamilia(soportados: Partial<DoteExtrasSoportados> | null | undefined, familia: FamiliaDeExtra): boolean {
    return toBoolean(soportados?.[familia.bandera]);
}

/** La etiqueta del campo del extra en el selector de dotes: la de la primera familia que tiene con etiqueta, o «Extra». */
export function etiquetaDelExtra(soportados: Partial<DoteExtrasSoportados> | null | undefined): string {
    return FAMILIAS_DE_EXTRA.find((familia) => familia.etiqueta !== null && tieneLaFamilia(soportados, familia))?.etiqueta ?? 'Extra';
}
