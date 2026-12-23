import { SubtipoRef, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { toNumber } from 'src/app/services/utils/normalizacion';

/**
 * El estado incorporal como dato de sus subtipos (C23, dictamen del máster de Rol del 2026-12-02; *Manual de monstruos*,
 * págs. 306 y 312): `Pierde_fuerza` (no tiene Fuerza; aplica la Destreza al ataque y a la presa), `Pierde_armadura_natural`
 * (su armadura natural, la de su raza, sus plantillas y sus mutaciones, es 0) y `Desvio_carisma_minimo` (gana un desvío
 * igual a su modificador de Carisma, como mínimo ese). Sale de los datos del catálogo de subtipos, no del nombre: vale
 * igual para una raza, una plantilla o una mutación que dé el subtipo, también homebrew.
 */

/** Los del catálogo que son subtipos del personaje (por su id). */
function suyos(catalogo: readonly SubtipoResumen[] | null | undefined, subtipos: readonly SubtipoRef[] | null | undefined): SubtipoResumen[] {
    const ids = new Set((subtipos ?? []).map((subtipo) => toNumber(subtipo?.Id)).filter((id) => id > 0));
    return (catalogo ?? []).filter((subtipo) => ids.has(toNumber(subtipo?.Id)));
}

/** Si uno de sus subtipos le quita la Fuerza (el incorporal). */
export function pierdeFuerzaPorSubtipos(catalogo: readonly SubtipoResumen[] | null | undefined,
    subtipos: readonly SubtipoRef[] | null | undefined): boolean {
    return suyos(catalogo, subtipos).some((subtipo) => subtipo.Pierde_fuerza === true);
}

/** Si uno de sus subtipos le deja la armadura natural a 0 (el incorporal). */
export function pierdeArmaduraNaturalPorSubtipos(catalogo: readonly SubtipoResumen[] | null | undefined,
    subtipos: readonly SubtipoRef[] | null | undefined): boolean {
    return suyos(catalogo, subtipos).some((subtipo) => subtipo.Pierde_armadura_natural === true);
}

/**
 * El desvío que le dan sus subtipos: su modificador de Carisma, como mínimo el de cada subtipo; 0 si ninguno lo da. El de
 * sus plantillas es un dato suyo (`ca-de-plantillas.ts`); los desvíos no se apilan: cuenta el mayor.
 */
export function desvioPorSubtipos(catalogo: readonly SubtipoResumen[] | null | undefined,
    subtipos: readonly SubtipoRef[] | null | undefined, modCarisma: number): number {
    return Math.max(0, ...suyos(catalogo, subtipos)
        .map((subtipo) => subtipo.Desvio_carisma_minimo)
        .filter((minimo): minimo is number => minimo !== null && minimo !== undefined)
        .map((minimo) => Math.max(toNumber(modCarisma), toNumber(minimo))));
}
