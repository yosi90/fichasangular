import { ComoEsta, ConjurosDelDia } from 'src/app/interfaces/como-esta';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Personaje } from 'src/app/interfaces/personaje';
import { clasesQueLanzan } from './como-esta';
import { normalizarTexto, toInt } from './normalizacion';

/*
 * Lo que puede preparar cada día quien prepara: de los conjuros de su ficha (los de su libro o, de quien conoce toda su
 * lista, la lista), los de cada nivel; y de sus dominios, uno por nivel.
 */

/** Los que están en su ficha y los de sus dominios, que salen del catálogo. */
export interface DeDondePrepara {
    suyos: readonly Conjuro[];
    dominios: Personaje['Dominios'];
    catalogo: readonly Conjuro[];
}

const ordenados = (nombres: Iterable<string>): string[] => [...new Set(nombres)].sort((a, b) => a.localeCompare(b, 'es'));

/** Los que puede preparar de un nivel, por su nombre, con los que ya lleva aunque no estén en su ficha. */
export function candidatosDelNivel(deDonde: DeDondePrepara, clase: string, nivel: number, yaLleva: readonly string[]): string[] {
    const suya = normalizarTexto(clase);
    const deLaClase = deDonde.suyos.filter((c) => !c.Epico && (c.Nivel_clase ?? []).some((n) => normalizarTexto(n.Clase) === suya && toInt(n.Nivel) === nivel));
    return ordenados([...deLaClase.map((c) => c.Nombre), ...yaLleva]);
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
