import { SubtipoRef, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { normalizarTexto, primerEntero, toNumber } from 'src/app/services/utils/normalizacion';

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
 * Su desvío: el que le dan sus subtipos, su modificador de Carisma más lo que le suman sus plantillas a ese desvío
 * (`extra`: el +5 del Erudito espectral, «5 + su modificador de Carisma»), como mínimo el de cada subtipo. Sin un subtipo
 * que lo dé, el `extra` de sus plantillas, solo. Los desvíos no se apilan: cuenta el mayor.
 */
export function desvioPorSubtipos(catalogo: readonly SubtipoResumen[] | null | undefined,
    subtipos: readonly SubtipoRef[] | null | undefined, modCarisma: number, extra = 0): number {
    const minimos = suyos(catalogo, subtipos)
        .map((subtipo) => subtipo.Desvio_carisma_minimo)
        .filter((minimo): minimo is number => minimo !== null && minimo !== undefined);
    if (minimos.length < 1)
        return Math.max(0, toNumber(extra));
    return Math.max(...minimos.map((minimo) => Math.max(toNumber(modCarisma) + toNumber(extra), toNumber(minimo))));
}

/** A qué cuenta el número del texto de la CA de una plantilla. */
export type CaDeLaPlantilla = { tipo: 'armadura_natural' | 'desvio' | 'varios'; valor: number; };

/**
 * El número del texto de la CA de una plantilla (el primero) y a qué cuenta: si el texto habla de la armadura natural, a
 * ella; si no, y habla de desvío, al desvío (el Erudito espectral: «desvío a la CA igual a 5 + su modificador de
 * Carisma», +5 al del subtipo); si no, sin tipo. `null` si no da ningún número distinto de 0.
 */
export function caDelTextoDePlantilla(texto: string | null | undefined): CaDeLaPlantilla | null {
    const limpio = `${texto ?? ''}`.trim();
    const valor = primerEntero(limpio) ?? 0;
    if (valor === 0)
        return null;
    const normalizado = normalizarTexto(limpio);
    if (normalizado.includes('natural'))
        return { tipo: 'armadura_natural', valor };
    if (normalizado.includes('desvio'))
        return { tipo: 'desvio', valor };
    return { tipo: 'varios', valor };
}
