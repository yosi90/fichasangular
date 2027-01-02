import { ComoEsta, ConjurosDelDia, ConjurosQuePrepara } from 'src/app/interfaces/como-esta';
import { clasesQueLanzan } from './como-esta';
import { toArray, toInt, toText } from './normalizacion';

const nombres = (valor: unknown): string[] => toArray<any>(valor).map((c) => toText(c?.nombre)).filter((nombre) => nombre !== '');

/** `GET /personajes/{id}/conjuros-que-prepara`: ya viene en orden y con los que lleva, aunque no sean de su lista. */
export function leerConjurosQuePrepara(valor: any): ConjurosQuePrepara[] {
    return toArray<any>(valor?.clases).map((c) => ({
        clase: toText(c?.clase),
        niveles: toArray<any>(c?.niveles).map((n) => ({ nivel: toInt(n?.nivel), conjuros: nombres(n?.conjuros), dominio: nombres(n?.dominio) })),
    }));
}

/** Las clases que preparan y tienen sitio para algún conjuro. */
export const clasesQuePreparan = (como: ComoEsta): ConjurosDelDia[] => clasesQueLanzan(como).filter((c) => c.prepara);

const ULTIMO_NIVEL = 9;

/** «Trucos», «Nivel 3»: a partir del 10 son los espacios épicos (*Manual de niveles épicos*). */
export const nombreDelNivelDeConjuro = (nivel: number): string => nivel === 0 ? 'Trucos' : nivel > ULTIMO_NIVEL ? 'Épicos' : `Nivel ${nivel}`;
