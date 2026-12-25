import { Conjuro } from 'src/app/interfaces/conjuro';
import { GenericoConjuro } from 'src/app/interfaces/equipo';

/*
 * El conjuro de un objeto genérico (poción, pergamino, varita, tatuaje psiónico, piedra de poder, dorje), con las reglas de
 * la API (`utils/conjuro_de_objeto.py`; Guía del DM, págs. 285-288): se crea, como poco, con el nivel de lanzador que hace
 * falta para lanzarlo a su nivel; más alto que su nivel es el de una dote metamágica; lo psiónico lleva poderes; y una
 * poción o un tatuaje, solo los conjuros que valen (`Generico_conjuro.Exige` y `Vale_para`).
 */

/** El conjuro de un objeto, con lo que miran su precio, sus niveles y las mejoras del objeto. */
export type ConjuroDeObjeto = Pick<Conjuro, 'Id' | 'Nombre' | 'Psionico' | 'Oficial' | 'Niveles_lanzador_minimos' | 'Vale_para' | 'Coste_material' | 'Coste_px'> & {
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

type LoQuePide = Pick<GenericoConjuro, 'Nivel_maximo' | 'Exige'>;

const LO_QUE_EXIGE: Record<string, string> = {
    pocion: 'Con un objetivo, de menos de 1 minuto y no personales',
    tatuaje: 'Con un objetivo',
};

/** Qué conjuros admite un genérico que no los admite todos («Con un objetivo…»); `null`, sin condición. */
export function conjurosQueAdmite(generico: LoQuePide): string | null {
    return generico.Exige ? LO_QUE_EXIGE[generico.Exige] ?? null : null;
}

/** Si el conjuro cumple lo que pide el objeto a su conjuro (una poción, un tatuaje). */
export function cumpleLoQueExige(conjuro: Pick<Conjuro, 'Vale_para'>, generico: LoQuePide): boolean {
    return !generico.Exige || (conjuro.Vale_para ?? []).includes(generico.Exige);
}

/** Si el conjuro va en ese objeto: un poder en uno psiónico, un conjuro en uno mágico, sin pasar de su nivel máximo y con lo que pide. */
export function vaEnElObjeto(conjuro: ConjuroDeObjeto, psionico: boolean, generico: LoQuePide | null): boolean {
    return conjuro.Psionico === psionico && (generico === null || (cumpleLoQueExige(conjuro, generico)
        && (generico.Nivel_maximo === null || nivelMasBajoDelConjuro(conjuro) <= generico.Nivel_maximo)));
}
