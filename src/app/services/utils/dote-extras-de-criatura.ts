import { Dote } from 'src/app/interfaces/dote';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { extraComparable, idNombres, primerEntero, sinRepetidos, toArray, toBoolean, toInt } from './normalizacion';

/*
 * Los extras de las dotes de monstruo (contrato: `docs/publica/endpoints/catalogos.md`, «Los extras de las dotes de
 * monstruo»): lo que se elige al adquirir Ataque natural mejorado (una de sus armas naturales), Soltura con una aptitud (uno
 * de sus ataques especiales) y Apresurar o Potenciar aptitud sortílega (una de sus sortílegas, con el nivel de lanzador que
 * pide la dote) es algo que ya tiene la criatura que la adquiere, el personaje o su mascota. Cada extra es un `Id_nombre`:
 * el id que va en `idExtra` (el tipo de arma natural, el racial o el conjuro) y su nombre.
 */

/** Lo que tiene la criatura que adquiere la dote, para ofrecer sus extras. */
export interface CriaturaParaExtras {
    /** Sus tipos de armas naturales (`tiposDeArmasNaturales`), con el `Id_arma_natural`. */
    armasNaturales: readonly Id_nombre[];
    /** Sus ataques especiales, con el `Id` de su racial. */
    ataquesEspeciales: readonly Id_nombre[];
    /** Sus aptitudes sortílegas, con su conjuro y su nivel de lanzador (un número o un texto, el de un rasgo). */
    sortilegas: readonly { Conjuro?: { Id?: number; Nombre?: string; } | null; Nivel_lanzador?: number | string | null; }[];
}

type Familia = 'arma_natural' | 'ataque_especial' | 'sortilega';

/**
 * La familia de extra de criatura de la dote, o `null` si no tiene ninguna (no se juntan con las demás). Una dote de arma
 * que admite también un arma natural (Soltura con un arma; F24) no es de criatura: sus armas naturales se ofrecen junto a
 * las del catálogo (`armasNaturalesDeLaDoteDeArma`).
 */
export function familiaDeExtraDeCriatura(dote: Dote | null | undefined): Familia | null {
    const soportados = dote?.Extras_soportados;
    if (toBoolean(soportados?.Extra_arma_natural))
        return toBoolean(soportados?.Extra_arma) ? null : 'arma_natural';
    if (toBoolean(soportados?.Extra_ataque_especial))
        return 'ataque_especial';
    if (toBoolean(soportados?.Extra_sortilega))
        return 'sortilega';
    return null;
}

/** El nivel de lanzador que pide la dote a su sortílega (su prerrequisito `sortilega`; con varios en grupo, el menor). */
export function nivelLanzadorQuePide(dote: Dote | null | undefined): number {
    const filas = toArray((dote?.Prerrequisitos as Record<string, unknown> | undefined)?.['sortilega'])
        .map((fila: any) => ({ nivel: toInt(fila?.Nivel_lanzador), opcional: toInt(fila?.Opcional) }))
        .filter((fila) => fila.nivel > 0);
    const obligatorios = filas.filter((fila) => fila.opcional === 0).map((fila) => fila.nivel);
    if (obligatorios.length > 0)
        return Math.max(...obligatorios);
    return filas.length > 0 ? Math.min(...filas.map((fila) => fila.nivel)) : 0;
}

/** Las referencias con id y nombre, sin repetir el id (`idNombres` y `sinRepetidos`). */
function extrasConNombre(referencias: readonly unknown[]): Id_nombre[] {
    return sinRepetidos(idNombres(referencias).filter((extra) => extra.Nombre.length > 0), (extra) => `${extra.Id}`);
}

/**
 * Las armas naturales que ofrece una dote de arma que también las admite (Soltura, Especialización o Crítico mejorado con
 * un arma, con el mordisco o las garras: «un arma natural cuenta como un arma», MM, pág. 304; F24), marcadas con
 * `Arma_natural`: su `idExtra` es de `armas_naturales` y se guarda con `extraArmaNatural`. Vacío si no las admite.
 */
export function armasNaturalesDeLaDoteDeArma(dote: Dote | null | undefined, criatura: CriaturaParaExtras):
    Array<Id_nombre & { Arma_natural: true; }> {
    const soportados = dote?.Extras_soportados;
    if (!toBoolean(soportados?.Extra_arma) || !toBoolean(soportados?.Extra_arma_natural))
        return [];
    return extrasConNombre(criatura.armasNaturales).map((arma) => ({ ...arma, Arma_natural: true as const }));
}

/**
 * La clave de un extra por su id y su familia (F24): «n:3», el arma natural 3 (el mordisco); «a:3», el arma 3. Un arma
 * natural y un arma con el mismo id son dos extras distintos: la usan el desplegable del selector de dotes y las
 * repeticiones de una dote con distinto extra.
 */
export function claveDeExtra(id: number, armaNatural: boolean): string {
    return `${armaNatural ? 'n' : 'a'}:${id}`;
}

/**
 * `extraArmaNatural: true` para el cuerpo de una dote guardada si su extra es un arma natural (`Contexto.Extra_arma_natural`
 * con un `Id_extra` mayor que 0; F24: Soltura con un arma con su mordisco); si no, nada.
 */
export function marcaDeArmaNatural(item: { Contexto?: { Id_extra?: unknown; Extra_arma_natural?: boolean; } | null; } | null | undefined): { extraArmaNatural?: true; } {
    return item?.Contexto?.Extra_arma_natural === true && extraComparable(item?.Contexto?.Id_extra) > 0 ? { extraArmaNatural: true } : {};
}

/** Los extras de la dote que tiene la criatura (vacío si la dote no tiene extra de criatura). */
export function extrasDeCriaturaDeLaDote(dote: Dote | null | undefined, criatura: CriaturaParaExtras): Id_nombre[] {
    switch (familiaDeExtraDeCriatura(dote)) {
        case 'arma_natural':
            return extrasConNombre(criatura.armasNaturales);
        case 'ataque_especial':
            return extrasConNombre(criatura.ataquesEspeciales);
        case 'sortilega': {
            const pide = nivelLanzadorQuePide(dote);
            return extrasConNombre(criatura.sortilegas
                .filter((s) => (primerEntero(s?.Nivel_lanzador) ?? 0) >= pide)
                .map((s) => s?.Conjuro));
        }
        default:
            return [];
    }
}

/** Por qué no se puede elegir una dote de extra de criatura sin ninguno que elegir. */
export function motivoSinExtrasDeCriatura(dote: Dote | null | undefined): string {
    switch (familiaDeExtraDeCriatura(dote)) {
        case 'arma_natural':
            return 'No tiene ninguna arma natural a la que aplicarla.';
        case 'ataque_especial':
            return 'No tiene ningún ataque especial al que aplicarla.';
        case 'sortilega': {
            const pide = nivelLanzadorQuePide(dote);
            return pide > 0
                ? `No tiene ninguna aptitud sortílega a nivel de lanzador ${pide} o más.`
                : 'No tiene ninguna aptitud sortílega a la que aplicarla.';
        }
        default:
            return 'No hay extras válidos disponibles para esta dote';
    }
}
