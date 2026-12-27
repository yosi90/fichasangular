import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { ConjuroEpico, ParteConjuroEpico, RitualConjuroEpico } from 'src/app/interfaces/conjuro';
import { formatoNumero, textoConSigno } from 'src/app/services/utils/equipo-texto';
import { toArray, toBoolean, toInt, toNullableText, toNumberOrNull, toPositiveInt, toText } from 'src/app/services/utils/normalizacion';

/** El `Epico` de un conjuro (`ep` en el listado de la API), o `null`; en la caché no se escribe lo que sería `null`. */
export function leerEpico(raw: any): ConjuroEpico | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        Cd: toInt(raw.Cd),
        Desarrollo: { Po: toInt(raw.Desarrollo?.Po), Dias: toInt(raw.Desarrollo?.Dias), Px: toInt(raw.Desarrollo?.Px) },
        Retroceso_d6: toInt(raw.Retroceso_d6),
        Ritual: leerRitual(raw.Ritual),
        Solo_divino: toBoolean(raw.Solo_divino),
        Partes: toArray<any>(raw.Partes).map((parte) => ({
            Simiente: leerNombre(parte?.Simiente),
            Factor: leerNombre(parte?.Factor),
            Texto: toNullableText(parte?.Texto),
            Veces: toPositiveInt(parte?.Veces) ?? 1,
            Cambio: toNumberOrNull(parte?.Cambio),
            Multiplica: toNumberOrNull(parte?.Multiplica),
        })),
    };
}

function leerRitual(raw: any): RitualConjuroEpico | null {
    const lanzadores = toInt(raw?.Lanzadores);
    if (lanzadores <= 0)
        return null;
    const espacios = toArray<any>(raw.Espacios)
        .map((espacio) => ({ Lanzadores: toInt(espacio?.Lanzadores), Nivel: toNumberOrNull(espacio?.Nivel) }))
        .filter((espacio) => espacio.Lanzadores > 0);
    return { Espacios: espacios.length > 0 ? espacios : [{ Lanzadores: lanzadores, Nivel: toNumberOrNull(raw.Nivel) }] };
}

function leerNombre(raw: any): string | null {
    return toText(raw?.Nombre).trim() || null;
}

/** «6 lanzadores más con un espacio épico y 6 con uno de nivel 9». */
export function textoRitual(ritual: RitualConjuroEpico | null | undefined): string | null {
    const partes = (ritual?.Espacios ?? []).map(({ Lanzadores, Nivel }, i) => {
        const quienes = i > 0 ? formatoNumero(Lanzadores) : `${formatoNumero(Lanzadores)} ${Lanzadores === 1 ? 'lanzador' : 'lanzadores'} más`;
        return `${quienes} con ${i > 0 ? 'uno' : 'un espacio'} ${Nivel === null ? 'épico' : `de nivel ${Nivel}`}`;
    });
    return partes.length > 0 ? unirLista(partes, 'y') : null;
}

/** Una línea de la cuenta de la CD: «Tarda un minuto más», 10 veces, «−20». */
export interface LineaCdEpica {
    texto: string;
    veces: number;
    valor: string;
}

/** De qué sale la CD, en el orden en que se cuenta, cada parte ya con sus veces. */
export function lineasDeLaCd(partes: readonly ParteConjuroEpico[]): LineaCdEpica[] {
    return partes.map((parte) => {
        const nombre = parte.Simiente ?? parte.Factor;
        const texto = nombre && parte.Texto ? `${nombre} (${parte.Texto})` : nombre ?? parte.Texto ?? '';
        return { texto: parte.Simiente ? `Simiente: ${texto}` : texto, veces: parte.Veces, valor: valorDeLaParte(parte) };
    }).filter((linea) => linea.texto.length > 0);
}

function valorDeLaParte({ Cambio, Multiplica, Veces }: ParteConjuroEpico): string {
    // Los multiplicadores se suman entre sí: dos ×2 son un ×3.
    if (Multiplica !== null)
        return `×${formatoNumero(1 + Veces * (Multiplica - 1))}`;
    return textoConSigno((Cambio ?? 0) * Veces, '−');
}
