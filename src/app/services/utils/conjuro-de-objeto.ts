import { Conjuro } from 'src/app/interfaces/conjuro';

/*
 * El conjuro de un objeto genérico (poción, pergamino, varita, tatuaje psiónico, piedra de poder, dorje), con las reglas de
 * la API (`utils/conjuro_de_objeto.py`; Guía del DM, págs. 285-288): se crea, como poco, con el nivel de lanzador que hace
 * falta para lanzarlo a su nivel; más alto que su nivel es el de una dote metamágica; y lo psiónico lleva poderes.
 */

/** El conjuro de un objeto, con lo que miran su precio, sus niveles y las mejoras del objeto. */
export type ConjuroDeObjeto = Pick<Conjuro, 'Id' | 'Nombre' | 'Psionico' | 'Oficial' | 'Niveles_lanzador_minimos' | 'Coste_material' | 'Coste_px'> & {
    Escuela: { Id: number; };
    Descriptores: readonly { Id: number; }[];
};

type ConNiveles = Pick<Conjuro, 'Niveles_lanzador_minimos'>;

/** El nivel más bajo al que está en una lista (0 si no está en ninguna o aún no hay conjuro). */
export function nivelMasBajoDelConjuro(conjuro: ConNiveles | null): number {
    const niveles = (conjuro?.Niveles_lanzador_minimos ?? []).map((minimo) => minimo.Nivel);
    return niveles.length > 0 ? Math.min(...niveles) : 0;
}

/** El nivel de lanzador mínimo del objeto con el conjuro a ese nivel: el de sus listas o, sin él, 2n − 1. Aún sin conjuro, 1. */
export function lanzadorMinimoDelObjeto(conjuro: ConNiveles | null, nivel: number): number {
    if (!conjuro)
        return 1;
    return (conjuro.Niveles_lanzador_minimos ?? []).find((minimo) => minimo.Nivel === nivel)?.Nivel_lanzador ?? Math.max(1, 2 * nivel - 1);
}

/** Si el conjuro va en ese objeto: un poder en uno psiónico, un conjuro en uno mágico, sin pasar de su nivel máximo. */
export function vaEnElObjeto(conjuro: ConjuroDeObjeto, psionico: boolean, nivelMaximo: number | null): boolean {
    return conjuro.Psionico === psionico && (nivelMaximo === null || nivelMasBajoDelConjuro(conjuro) <= nivelMaximo);
}
