// Los conjuros que piden una dote por su descriptor (`Dotes_requeridas` de `GET /descriptores` y de la caché
// `descriptores_conjuros`, versión 2): un conjuro [Incarnum] solo lo aprende, prepara o lanza quien tiene «Moldear conjuros
// de incarnum» (Magic of Incarnum, pág. 44). Sale de los datos, nunca del nombre del descriptor ni de la dote; basta con
// una de las dotes de cada descriptor. La API lo comprueba igual (`400 conjuro_sin_dote`, docs/publica/ERRORES.md).

import { ConjuroCatalogItem } from 'src/app/interfaces/conjuro-catalogos';
import { toNumber } from 'src/app/services/utils/normalizacion';

/** Por descriptor, los ids de las dotes que pide (solo los descriptores que piden alguna). */
export type DotesPorDescriptor = ReadonlyMap<number, readonly number[]>;

export function dotesRequeridasPorDescriptor(descriptores: readonly ConjuroCatalogItem[] | null | undefined): DotesPorDescriptor {
    const mapa = new Map<number, number[]>();
    (descriptores ?? []).forEach((descriptor) => {
        const dotes = (descriptor?.Dotes_requeridas ?? []).map((dote) => toNumber(dote?.Id)).filter((id) => id > 0);
        if (toNumber(descriptor?.Id) > 0 && dotes.length > 0)
            mapa.set(toNumber(descriptor.Id), dotes);
    });
    return mapa;
}

/** Si al conjuro le falta la dote de alguno de sus descriptores (`Descriptores: [{ Id }]`) con las dotes `dotes`. */
export function conjuroSinSuDote(
    conjuro: { Descriptores?: readonly { Id?: unknown; }[] | null; } | null | undefined,
    porDescriptor: DotesPorDescriptor,
    dotes: ReadonlySet<number>,
): boolean {
    if (porDescriptor.size < 1)
        return false;
    return (conjuro?.Descriptores ?? []).some((descriptor) => {
        const pide = porDescriptor.get(toNumber(descriptor?.Id));
        return !!pide && !pide.some((id) => dotes.has(id));
    });
}
