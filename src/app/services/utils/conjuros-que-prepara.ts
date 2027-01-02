import { ComoEsta, ConjurosDelDia } from 'src/app/interfaces/como-esta';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Personaje } from 'src/app/interfaces/personaje';
import { clasesQueLanzan } from './como-esta';
import { normalizarTexto, toInt } from './normalizacion';

/*
 * Lo que puede preparar cada día quien prepara, por nivel: los conjuros de su ficha (los de su libro) y, de quien prepara de
 * toda su lista, la lista; y de sus dominios, uno por nivel.
 */

/** Los que están en su ficha, la lista de las clases que preparan de toda ella y los de sus dominios, del catálogo. */
export interface DeDondePrepara {
    suyos: readonly Conjuro[];
    deSuLista: ReadonlyMap<string, readonly { Nombre: string; Nivel: number; }[]>;
    dominios: Personaje['Dominios'];
    catalogo: readonly Conjuro[];
}

const ordenados = (nombres: Iterable<string>): string[] => [...new Set(nombres)].sort((a, b) => a.localeCompare(b, 'es'));

/** Los que puede preparar de un nivel, por su nombre, con los que ya lleva aunque no estén en su ficha. */
export function candidatosDelNivel(deDonde: DeDondePrepara, clase: string, nivel: number, yaLleva: readonly string[]): string[] {
    const suya = normalizarTexto(clase);
    const deLaClase = deDonde.suyos.filter((c) => !c.Epico && (c.Nivel_clase ?? []).some((n) => normalizarTexto(n.Clase) === suya && toInt(n.Nivel) === nivel));
    const deSuLista = (deDonde.deSuLista.get(clase) ?? []).filter((c) => c.Nivel === nivel);
    return ordenados([...deLaClase.map((c) => c.Nombre), ...deSuLista.map((c) => c.Nombre), ...yaLleva]);
}

/** El de dominio de un nivel: uno de los de sus dominios. */
export function candidatosDeDominio(deDonde: DeDondePrepara, nivel: number, yaLleva: string | undefined): string[] {
    const suyos = new Set((deDonde.dominios ?? []).map((d) => normalizarTexto(d.Nombre)));
    return ordenados([
        ...deDonde.catalogo.filter((c) => (c.Nivel_dominio ?? []).some((n) => suyos.has(normalizarTexto(n.Dominio)) && toInt(n.Nivel) === nivel)).map((c) => c.Nombre),
        ...(yaLleva ? [yaLleva] : []),
    ]);
}

/** Las clases que preparan y tienen sitio para algún conjuro. */
export const clasesQuePreparan = (como: ComoEsta): ConjurosDelDia[] => clasesQueLanzan(como).filter((c) => c.prepara);

const ULTIMO_NIVEL = 9;

/** «Trucos», «Nivel 3»: a partir del 10 son los espacios épicos (*Manual de niveles épicos*). */
export const nombreDelNivelDeConjuro = (nivel: number): string => nivel === 0 ? 'Trucos' : nivel > ULTIMO_NIVEL ? 'Épicos' : `Nivel ${nivel}`;
