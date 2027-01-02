import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { ConjuroEpico, ParteConjuroEpico, RitualConjuroEpico } from 'src/app/interfaces/conjuro';
import { ConjuroEpicoDesarrollado, ConjurosEpicosPersonaje, TipoMagiaEpica } from 'src/app/interfaces/personaje';
import { textoDias } from 'src/app/services/utils/comercio-texto';
import { formatoNumero, textoConSigno, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { nombreConEspecialidad } from 'src/app/services/utils/habilidad-extra-visible';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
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

/** `conjurosEpicos` de la ficha de la API, o `null`. */
export function leerConjurosEpicosDeLaFicha(raw: any): ConjurosEpicosPersonaje | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        espacios: { arcano: toInt(raw.espacios?.arcano), divino: toInt(raw.espacios?.divino) },
        porSaber: toArray<any>(raw.porSaber).map((fila) => ({
            saber: { id: toInt(fila?.saber?.id), nombre: toText(fila?.saber?.nombre).trim() },
            tipo: fila?.tipo === 'divino' ? 'divino' as const : 'arcano' as const,
            rangos: toInt(fila?.rangos),
            espacios: toInt(fila?.espacios),
            falta: fila?.falta === 'rangos' || fila?.falta === 'conjuros' ? fila.falta : null,
        })),
        conjuros: toArray<any>(raw.conjuros).map((conjuro) => ({
            id: toInt(conjuro?.id),
            nombre: toText(conjuro?.nombre).trim(),
            divino: toBoolean(conjuro?.divino),
            cd: toInt(conjuro?.cd),
            costePx: toPositiveInt(conjuro?.costePx),
            retrocesoD6: toInt(conjuro?.retrocesoD6),
            ritual: toInt(conjuro?.ritual?.lanzadores) > 0
                ? { lanzadores: toInt(conjuro.ritual.lanzadores), nivel: toNumberOrNull(conjuro.ritual.nivel) }
                : null,
        })).filter((conjuro) => conjuro.id > 0),
    };
}

/** Los tipos de magia con los que puede desarrollar conjuros épicos: los de un Saber que llega a los rangos que pide la dote. */
export function tiposParaDesarrollar(epicos: ConjurosEpicosPersonaje | null | undefined): TipoMagiaEpica[] {
    return (['arcano', 'divino'] as const).filter((tipo) => (epicos?.porSaber ?? []).some((fila) => fila.tipo === tipo && fila.falta !== 'rangos'));
}

/** De dónde salen sus espacios épicos («Saber (arcano)», «3 al día») o, si ningún Saber le da, qué le falta en cada uno. */
export function filasDeEspaciosEpicos(epicos: ConjurosEpicosPersonaje): { nombre: string; valor: string; nota: string; }[] {
    const conEspacios = epicos.porSaber.filter((fila) => fila.espacios > 0);
    return (conEspacios.length > 0 ? conEspacios : epicos.porSaber).map((fila) => ({
        nombre: nombreConEspecialidad('Saber', fila.saber.nombre),
        valor: fila.espacios > 0 ? `${fila.espacios} al día` : '—',
        nota: fila.falta === 'rangos' ? 'Le faltan rangos'
            : fila.falta === 'conjuros' ? `No lanza conjuros ${fila.tipo}s del nivel que hace falta`
                : fila.tipo === 'divino' ? 'Conjuros divinos' : 'Conjuros arcanos',
    }));
}

/** «CD 90, divino, 5.000 PX y 10d6 de daño al lanzarlo», con su ritual. */
export function notaDelConjuroEpico(conjuro: ConjuroEpicoDesarrollado): string {
    const alLanzarlo = unirLista([
        ...(conjuro.costePx ? [`${formatoPx(conjuro.costePx)} PX`] : []),
        ...(conjuro.retrocesoD6 > 0 ? [`${conjuro.retrocesoD6}d6 de daño`] : []),
    ], 'y');
    const ritual = conjuro.ritual ? textoRitual({ Espacios: [{ Lanzadores: conjuro.ritual.lanzadores, Nivel: conjuro.ritual.nivel }] }) : null;
    return [`CD ${conjuro.cd}`, conjuro.divino ? 'divino' : 'arcano', ...(alLanzarlo ? [`${alLanzarlo} al lanzarlo`] : []), ...(ritual ? [ritual] : [])].join(', ');
}

/** Lo que cuesta desarrollarlo: «243.000 po, 9.720 PX y 5 días». */
export function textoDelDesarrollo({ Po, Px, Dias }: ConjuroEpico['Desarrollo']): string {
    return unirLista([textoPrecio(Po), `${formatoPx(Px)} PX`, textoDias(Dias)], 'y');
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
