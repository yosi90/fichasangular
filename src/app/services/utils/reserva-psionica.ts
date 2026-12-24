import { PersonajePuntosPoderDto, PersonajeReservaPsionicaDto, PersonajeReservaPsionicaParteDto } from 'src/app/interfaces/personajes-api';
import { Dote } from 'src/app/interfaces/dote';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { unaVezPorRasgo } from 'src/app/services/utils/habilidades-raciales';
import { toArray, toInt, toText } from 'src/app/services/utils/normalizacion';

/*
 * La reserva de puntos de poder del personaje (`reservaPsionica` de la ficha): la de sus clases psiónicas más los puntos
 * adicionales de sus rasgos raciales y de sus dotes, que valen también sin ninguna clase psiónica (*Manual de psiónica
 * expandido*, págs. 12-16: «Psiónico nato», *Talento innato* y *Talento psiónico*). La misma regla que la API
 * (`utils/reserva_psionica.py`), para la creación y la subida:
 *
 * - un rasgo da `Puntos_poder` y, por cada nivel de personaje, `Puntos_poder_por_nivel` (el kalashtar, 1); cuenta una vez;
 * - una dote da `Modificadores.Puntos_poder` cada vez que se tiene, y `Puntos_poder_crece` más por cada vez anterior (*Talento
 *   psiónico*: 2, 3, 4…);
 * - y `Puntos_poder_por_dote` por cada dote que tiene del tipo `Puntos_poder_id_tipo_dote`, ella incluida (*Mente
 *   deformada*, 1 por cada aberrante; *Señores de la locura*, pág. 182).
 */

/** Las claves de `Modificadores` de una dote de los puntos de poder: van en sus campos y, en el detalle, en frases. */
export const MODIFICADORES_DE_PUNTOS_PODER: ReadonlySet<string> = new Set([
    'Puntos_poder', 'Puntos_poder_crece', 'Puntos_poder_por_dote', 'Puntos_poder_id_tipo_dote',
]);

function deLosRasgos(raciales: RacialDetalle[] | null | undefined, nivel: number): PersonajeReservaPsionicaParteDto[] {
    return unaVezPorRasgo(raciales).map((racial) => ({
        tipo: 'rasgo' as const,
        origen: toText(racial.Nombre).trim(),
        valor: toInt(racial.Puntos_poder) + toInt(racial.Puntos_poder_por_nivel) * Math.max(0, toInt(nivel)),
    }));
}

function deLasDotes(dotes: readonly Dote[]): PersonajeReservaPsionicaParteDto[] {
    const veces = new Map<number, number>();
    return dotes.map((dote) => {
        const mods = dote.Modificadores ?? {};
        const id = toInt(dote.Id);
        const anteriores = veces.get(id) ?? 0;
        veces.set(id, anteriores + 1);
        const porDote = toInt(mods['Puntos_poder_por_dote']);
        const delTipo = porDote > 0
            ? dotes.filter((otra) => (otra.Tipos ?? []).some((tipo) => toInt(tipo?.Id) === toInt(mods['Puntos_poder_id_tipo_dote']))).length
            : 0;
        return {
            tipo: 'dote' as const,
            origen: toText(dote.Nombre).trim(),
            valor: toInt(mods['Puntos_poder']) + toInt(mods['Puntos_poder_crece']) * anteriores + porDote * delTipo,
        };
    });
}

/**
 * La reserva de puntos de poder: `clases`, cada clase psiónica con sus puntos; `dotes`, las que cuentan, una por cada vez que
 * se tiene; `nivel`, el de personaje. `null` sin ninguna clase psiónica ni nada que dé puntos.
 */
export function calcularReservaPsionica(d: {
    clases: ReadonlyArray<{ nombre: string; puntos: Pick<PersonajePuntosPoderDto, 'total'>; }>;
    raciales: RacialDetalle[] | null | undefined;
    dotes: readonly Dote[];
    nivel: number;
}): PersonajeReservaPsionicaDto | null {
    const partes = [
        ...d.clases.map(({ nombre, puntos }) => ({ tipo: 'clase' as const, origen: nombre, valor: toInt(puntos.total) })),
        ...deLosRasgos(d.raciales, d.nivel),
        ...deLasDotes(d.dotes),
    ].filter((parte) => parte.valor > 0);
    if (partes.length < 1 && d.clases.length < 1)
        return null;
    return { total: partes.reduce((total, parte) => total + parte.valor, 0), partes };
}

/** `reservaPsionica` de la ficha de la API, o `null` si no la tiene. */
export function normalizarReservaPsionica(raw: any): PersonajeReservaPsionicaDto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        total: toInt(raw.total),
        partes: toArray<any>(raw.partes).map((parte) => ({
            tipo: parte?.tipo,
            origen: toText(parte?.origen).trim(),
            valor: toInt(parte?.valor),
        })),
    };
}

/**
 * De dónde sale la reserva, para una nota: «Psiónico 5, Talento psiónico 5» (una dote repetida, una vez). `null` si no hay
 * nada que decir aparte: sin puntos, o con los de una sola clase, que ya se ven en ella.
 */
export function origenesDeLaReservaPsionica(reserva: PersonajeReservaPsionicaDto | null | undefined): string | null {
    const partes = reserva?.partes ?? [];
    if (toInt(reserva?.total) < 1 || (partes.length === 1 && partes[0].tipo === 'clase'))
        return null;
    const porOrigen = new Map<string, { origen: string; valor: number; }>();
    partes.forEach(({ tipo, origen, valor }) => {
        const clave = `${tipo}|${origen}`;
        porOrigen.set(clave, { origen, valor: (porOrigen.get(clave)?.valor ?? 0) + valor });
    });
    return Array.from(porOrigen.values(), ({ origen, valor }) => `${origen} ${valor}`).join(', ');
}

/**
 * Lo que da a la reserva un rasgo racial, para su detalle: «+2 puntos de poder», «+1 punto de poder por nivel de personaje».
 */
export function frasesPuntosPoderDeRasgo(racial: Pick<RacialDetalle, 'Puntos_poder' | 'Puntos_poder_por_nivel'> | null | undefined): string[] {
    const fijos = toInt(racial?.Puntos_poder);
    const porNivel = toInt(racial?.Puntos_poder_por_nivel);
    return [
        ...(fijos > 0 ? [`+${puntosDePoder(fijos)}`] : []),
        ...(porNivel > 0 ? [`+${puntosDePoder(porNivel)} por nivel de personaje`] : []),
    ];
}

/**
 * Lo que da a la reserva una dote, para su detalle: «+2 puntos de poder; cada vez más que se tome, 1 más que la anterior» y
 * «+1 punto de poder por cada dote de tipo Aberrante que tenga, esta incluida» (`tipoDote`, el nombre del tipo que se
 * cuenta, si la dote es de él).
 */
export function frasesPuntosPoderDeDote(modificadores: Dote['Modificadores'] | null | undefined, tipoDote: string | null): string[] {
    const fijos = toInt(modificadores?.['Puntos_poder']);
    const crece = toInt(modificadores?.['Puntos_poder_crece']);
    const porDote = toInt(modificadores?.['Puntos_poder_por_dote']);
    return [
        ...(fijos > 0 ? [`+${puntosDePoder(fijos)}${crece > 0 ? `; cada vez más que se tome, ${crece} más que la anterior` : ''}`] : []),
        ...(porDote > 0 ? [`+${puntosDePoder(porDote)} por cada dote ${tipoDote ? `de tipo ${tipoDote} que tenga, esta incluida` : 'del tipo que cuenta'}`] : []),
    ];
}

function puntosDePoder(cuantos: number): string {
    return `${cuantos} ${cuantos === 1 ? 'punto' : 'puntos'} de poder`;
}
