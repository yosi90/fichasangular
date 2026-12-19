// Las dotes que da una aptitud con cada extra de otra dote del personaje, también los que elija después (tanda 10 de las
// reglas épicas; `Dotes_derivadas` de la aptitud, caché `especiales` 26 y `clases` 64): *Lanzamiento crítico* del
// lanzador maestro, *Crítico mejorado* con cada arma arrojadiza con la que tenga *Soltura con un arma* (*El combatiente
// completo*, pág. 66). No se guardan: la ficha de la API las da con `Contexto.Derivada_de` y la creación las rehace
// (`NuevoPersonajeService.sincronizarDotesDerivadas`) para contarlas en los prerrequisitos. La misma regla que la API
// (`dote_controller._filas_de_dotes_derivadas`).

import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { EspecialDoteDerivada } from 'src/app/interfaces/especial';
import { toInt } from 'src/app/services/utils/normalizacion';

/** Una aptitud que tiene, con las dotes que da (`Dotes_derivadas`). */
export interface AptitudConDotesDerivadas {
    id: number;
    nombre: string;
    derivadas: readonly EspecialDoteDerivada[];
}

/** Una dote derivada que le toca: la dote y el extra (el de la dote de origen), y de dónde sale. */
export interface DoteDerivada {
    idDote: number;
    idExtra: number;
    extra: string;
    aptitud: { Id: number; Nombre: string; };
    origen: { Id: number; Nombre: string; };
}

/** Si la dote de la ficha es una derivada (`Contexto.Derivada_de`): no se guarda ni se recicla. */
export function esDoteDerivada(dote: DoteContextual | null | undefined): boolean {
    return !!(dote?.Contexto as any)?.Derivada_de;
}

/**
 * Las dotes derivadas de sus aptitudes con sus dotes propias (`propias`, sin las derivadas): por cada extra de la dote de
 * origen (sin las de arma natural), la dote con ese extra, si no la tiene ya con él; con `Solo_arrojadizas`, solo si el
 * arma se puede lanzar (`esArrojadiza`). Sin repetir.
 */
export function dotesDerivadas(
    aptitudes: readonly AptitudConDotesDerivadas[],
    propias: readonly DoteContextual[],
    esArrojadiza: (idArma: number) => boolean,
): DoteDerivada[] {
    const salida: DoteDerivada[] = [];
    const yaEsta = (idDote: number, idExtra: number) => propias.some((d) => toInt(d?.Dote?.Id) === idDote && toInt(d?.Contexto?.Id_extra) === idExtra)
        || salida.some((d) => d.idDote === idDote && d.idExtra === idExtra);
    aptitudes.forEach((aptitud) => (aptitud.derivadas ?? []).forEach((regla) => {
        const idDote = toInt(regla?.Dote?.Id);
        const idOrigen = toInt(regla?.Dote_origen?.Id);
        if (idDote <= 0 || idOrigen <= 0)
            return;
        propias
            .filter((d) => toInt(d?.Dote?.Id) === idOrigen && toInt(d?.Contexto?.Id_extra) > 0 && d?.Contexto?.Extra_arma_natural !== true)
            .forEach((d) => {
                const idExtra = toInt(d.Contexto.Id_extra);
                if ((regla.Solo_arrojadizas && !esArrojadiza(idExtra)) || yaEsta(idDote, idExtra))
                    return;
                salida.push({
                    idDote,
                    idExtra,
                    extra: `${d.Contexto.Extra ?? ''}`,
                    aptitud: { Id: aptitud.id, Nombre: aptitud.nombre },
                    origen: { Id: idOrigen, Nombre: `${regla.Dote_origen?.Nombre ?? d.Dote?.Nombre ?? ''}` },
                });
            });
    }));
    return salida;
}

/**
 * «Crítico mejorado con cada arma arrojadiza con la que tenga Soltura con un arma»: lo que da la aptitud (`Dotes_derivadas`),
 * para su detalle. `null` si no da ninguna.
 */
export function textoDotesDerivadas(derivadas: readonly EspecialDoteDerivada[] | null | undefined): string | null {
    const textos = (derivadas ?? []).filter((d) => toInt(d?.Dote?.Id) > 0 && toInt(d?.Dote_origen?.Id) > 0)
        .map((d) => `${d.Dote.Nombre} con cada arma${d.Solo_arrojadizas ? ' arrojadiza' : ''} con la que tenga ${d.Dote_origen.Nombre}`);
    return textos.length > 0 ? textos.join('; ') : null;
}
