import { ClaseConjuroRef } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { DoteConSuExtra } from './habilidades-de-clase-de-dotes';
import { toInt } from './normalizacion';

/**
 * Los conjuros que añade una dote a la lista de una clase del personaje (`Conjuros_de_lista` de `GET /dotes`: los iniciados,
 * *Oniromancia mejorada*), con las reglas de `utils/conjuros_de_lista_de_dotes.py` en la API: van a la lista de la clase que
 * se eligió como extra, al nivel que dice la dote, que manda sobre el que ya tuvieran en ella.
 */

/** Los que añaden sus dotes a la lista de esa clase. Si dos dotes dan el mismo, el nivel más bajo. */
export function conjurosDeListaDeSusDotes(dotes: readonly DoteConSuExtra[], idClase: number): ClaseConjuroRef[] {
    const clase = toInt(idClase);
    const porId = new Map<number, ClaseConjuroRef>();
    if (clase <= 0)
        return [];
    dotes.filter((item) => toInt(item.idExtra) === clase)
        .flatMap((item) => item.dote?.Conjuros_de_lista?.Conjuros ?? [])
        .filter((conjuro) => conjuro.Clases.length < 1 || conjuro.Clases.some((c) => toInt(c.Id) === clase))
        .forEach((conjuro) => {
            const ya = porId.get(conjuro.Id);
            if (!ya || conjuro.Nivel < ya.Nivel)
                porId.set(conjuro.Id, { Id: conjuro.Id, Nombre: conjuro.Nombre, Nivel: conjuro.Nivel, Espontaneo: false });
        });
    return [...porId.values()];
}

/** Si la clase puede recibir los conjuros de la dote: una de las suyas, de su tipo y que ya lance su nivel mínimo. */
export function claseValeParaLaLista(
    lista: NonNullable<Dote['Conjuros_de_lista']>,
    clase: { Id: number; arcana: boolean; divina: boolean; nivelQueLanza: number; },
): boolean {
    return (lista.Clases.length < 1 || lista.Clases.some((c) => toInt(c.Id) === toInt(clase.Id)))
        && (lista.Tipo === null || (lista.Tipo === 'arcano' ? clase.arcana : clase.divina))
        && (lista.Nivel_minimo === null || clase.nivelQueLanza >= lista.Nivel_minimo);
}

/** Lo que dice el detalle de la dote: por nivel, sus conjuros con su nota o las clases con las que entran. */
export function conjurosDeListaPorNivel(lista: Dote['Conjuros_de_lista']): { nivel: number; conjuros: { id: number; nombre: string; apunte: string; }[]; }[] {
    const niveles = new Map<number, { id: number; nombre: string; apunte: string; }[]>();
    (lista?.Conjuros ?? []).forEach((conjuro) => {
        const apunte = [conjuro.Nota ?? '', conjuro.Clases.map((c) => c.Nombre).join(', ')].filter((t) => t.length > 0).join('; ');
        niveles.set(conjuro.Nivel, [...(niveles.get(conjuro.Nivel) ?? []), { id: conjuro.Id, nombre: conjuro.Nombre, apunte }]);
    });
    return [...niveles.entries()].sort((a, b) => a[0] - b[0]).map(([nivel, conjuros]) => ({ nivel, conjuros }));
}
