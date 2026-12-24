import { Personaje } from 'src/app/interfaces/personaje';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { Raza } from 'src/app/interfaces/raza';
import { MedidaRc, RcFormulaDato, ResistenciaConjurosTotal, TipoRc } from 'src/app/interfaces/resistencia-conjuros';
import { unaVezPorRasgo } from 'src/app/services/utils/habilidades-raciales';
import { idNombre, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toText } from 'src/app/services/utils/normalizacion';

/*
 * La resistencia a conjuros (y a poderes) como dato: `Rc_formulas` de las razas, las plantillas y los rasgos raciales. La
 * misma regla que la API (`utils/resistencia_conjuros.py`), para la creación y las sesiones; el texto de siempre («11 + nivel
 * de clase») se queda como su descripción.
 *
 * Las resistencias a conjuros no se apilan: cuenta la mejor (*Guía del DM*, pág. 298), y a ella se suman las filas con `Suma`
 * (el dracoliche) y lo que dan las dotes.
 */

export const TIPOS_RC: readonly { id: number; clave: TipoRc; nombre: string; }[] = [
    { id: 1, clave: 'conjuros', nombre: 'Resistencia a conjuros' },
    { id: 2, clave: 'poderes', nombre: 'Resistencia a poderes' },
];

/** Lo que la hace crecer: su nombre en el formulario y, en una frase, en singular y en plural. */
export const MEDIDAS_RC: readonly { clave: MedidaRc; nombre: string; una: string; varias: string; }[] = [
    { clave: 'dg', nombre: 'DG', una: 'DG', varias: 'DG' },
    { clave: 'nivel_de_clase', nombre: 'Nivel de clase', una: 'nivel de clase', varias: 'niveles de clase' },
    { clave: 'nivel_de_personaje', nombre: 'Nivel de personaje', una: 'nivel de personaje', varias: 'niveles de personaje' },
    { clave: 'vd', nombre: 'VD de la criatura base', una: 'VD de la criatura base', varias: 'puntos de VD de la criatura base' },
    { clave: 'clase_racial', nombre: 'Nivel de la clase de su raza', una: 'nivel de la clase de su raza', varias: 'niveles de la clase de su raza' },
    { clave: 'dg_clase_racial', nombre: 'DG de la clase de su raza', una: 'DG de la clase de su raza', varias: 'DG de la clase de su raza' },
];

const nombreDelTipo = (tipo: TipoRc): string => (TIPOS_RC.find((t) => t.clave === tipo) ?? TIPOS_RC[0]).nombre;

/** `Rc_formulas` de la API o de la RTDB, donde faltan las claves que la fila no lleva. */
export function normalizarRcFormulas(raw: unknown): RcFormulaDato[] {
    return toArray<any>(raw)
        .filter((fila) => TIPOS_RC.some((tipo) => tipo.clave === fila?.Tipo))
        .map((fila) => ({
            Tipo: fila.Tipo as TipoRc,
            Base: toInt(fila.Base),
            Por: MEDIDAS_RC.find((medida) => medida.clave === fila.Por)?.clave ?? null,
            Veces: toInt(fila.Veces, 1),
            Cada: Math.max(1, toInt(fila.Cada, 1)),
            Por_encima_de: toInt(fila.Por_encima_de),
            Caracteristica: idNombre(fila.Caracteristica),
            Minimo: toIntOrNull(fila.Minimo),
            Maximo: toIntOrNull(fila.Maximo),
            Dg_desde: toIntOrNull(fila.Dg_desde),
            Dg_hasta: toIntOrNull(fila.Dg_hasta),
            Suma: toBoolean(fila.Suma),
            Condicion: toNullableText(fila.Condicion),
        }));
}

/** La fila de una resistencia que solo está en su texto y es una cifra («18», la de cada edad de un dragón). */
export function rcFija(texto: string | null | undefined): RcFormulaDato[] {
    const cifra = toText(texto).trim();
    return /^\d+$/.test(cifra) && Number(cifra) > 0 ? normalizarRcFormulas([{ Tipo: 'conjuros', Base: Number(cifra) }]) : [];
}

// --- La que tiene el personaje --------------------------------------------------------------------------------------

/** Lo que hace crecer la resistencia de un personaje; `vd` `null` si no se sabe. */
export type MedidasDelPersonaje = Record<Exclude<MedidaRc, 'vd'>, number> & { vd: number | null; };

/** De dónde sale una resistencia y sus filas. */
export interface FuenteRc {
    origen: string;
    filas: readonly RcFormulaDato[];
}

/**
 * Las medidas del personaje: `clases`, las suyas con sus DG y si las lleva alguna raza (`deRaza`: de monstruo o por pasos, que
 * no cuentan como nivel de clase); `vd`, el de la criatura base de un PNJ.
 */
export function medidasDelPersonaje(clases: ReadonlyArray<{ nivel: number; dgs: number; deRaza: boolean; }>,
    datos: { dg: number; nivel: number; vd: number | null; }): MedidasDelPersonaje {
    const raciales = clases.filter((clase) => clase.deRaza);
    const suma = (lista: typeof clases, campo: 'nivel' | 'dgs') => lista.reduce((total, clase) => total + toInt(clase[campo]), 0);
    return {
        dg: datos.dg,
        nivel_de_clase: suma(clases, 'nivel') - suma(raciales, 'nivel'),
        nivel_de_personaje: datos.nivel,
        vd: datos.vd,
        clase_racial: suma(raciales, 'nivel'),
        dg_clase_racial: suma(raciales, 'dgs'),
    };
}

/** Lo que da una fila, sin su `Minimo` si suma a la que ya tiene (ahí es el mínimo del total). */
export function cifraDeRc(fila: RcFormulaDato, medidas: MedidasDelPersonaje, modificador: (caracteristica: string) => number): number {
    let valor = fila.Base;
    if (fila.Por)
        valor += fila.Veces * Math.floor(Math.max(0, toInt(medidas[fila.Por]) - fila.Por_encima_de) / fila.Cada);
    if (fila.Caracteristica)
        valor += modificador(fila.Caracteristica.Nombre);
    if (fila.Maximo !== null)
        valor = Math.min(valor, fila.Maximo);
    return fila.Minimo !== null && !fila.Suma ? Math.max(valor, fila.Minimo) : valor;
}

/** La mejor de las que no suman, más las que suman. */
function laQueTiene(filas: ReadonlyArray<{ origen: string; fila: RcFormulaDato; }>, cifra: (fila: RcFormulaDato) => number): ResistenciaConjurosTotal['partes'] {
    const mejor = filas.filter(({ fila }) => !fila.Suma).map(({ origen, fila }) => ({ origen, valor: cifra(fila) }))
        .reduce<{ origen: string; valor: number; } | null>((mayor, parte) => !mayor || parte.valor > mayor.valor ? parte : mayor, null);
    const partes = mejor && mejor.valor > 0 ? [mejor] : [];
    let total = partes.length > 0 ? partes[0].valor : 0;
    filas.filter(({ fila }) => fila.Suma).forEach(({ origen, fila }) => {
        const minimo = fila.Minimo ?? 0;
        const nuevo = total > 0 ? Math.max(total + cifra(fila), minimo) : minimo;
        if (nuevo !== total)
            partes.push({ origen, valor: nuevo - total });
        total = nuevo;
    });
    return partes;
}

/**
 * La resistencia que tiene, por tipo, como `resistenciaConjurosTotal` de la API: primero la de siempre y después las que solo
 * valen con una condición, si la mejoran. `dotes`, lo que suman las suyas: no dan una a quien no la tiene. `null` si alguna
 * que vale con sus DG va por el VD y no se sabe.
 */
export function calcularResistenciaConjuros(fuentes: readonly FuenteRc[], medidas: MedidasDelPersonaje,
    modificador: (caracteristica: string) => number, dotes: ReadonlyArray<{ origen: string; valor: number; }> = []): ResistenciaConjurosTotal[] | null {
    const todas = fuentes.flatMap(({ origen, filas }) => filas.map((fila) => ({ origen, fila })))
        .filter(({ fila }) => (fila.Dg_desde === null || medidas.dg >= fila.Dg_desde) && (fila.Dg_hasta === null || medidas.dg <= fila.Dg_hasta));
    if (medidas.vd === null && todas.some(({ fila }) => fila.Por === 'vd'))
        return null;
    const cifra = (fila: RcFormulaDato) => cifraDeRc(fila, medidas, modificador);
    const deLasDotes = dotes.filter((dote) => toInt(dote.valor) !== 0).map(({ origen, valor }) => ({ origen, valor: toInt(valor) }));
    const suma = (partes: ResistenciaConjurosTotal['partes']) => partes.reduce((total, parte) => total + parte.valor, 0);
    return TIPOS_RC.flatMap(({ clave: tipo }) => {
        const suyas = todas.filter(({ fila }) => fila.Tipo === tipo);
        const condiciones = [null, ...new Set(suyas.map(({ fila }) => fila.Condicion).filter((condicion) => condicion !== null))];
        let deSiempre = 0;
        return condiciones.flatMap((condicion): ResistenciaConjurosTotal[] => {
            const propias = laQueTiene(suyas.filter(({ fila }) => fila.Condicion === null || fila.Condicion === condicion), cifra);
            if (suma(propias) <= 0)
                return [];
            const partes = tipo === 'conjuros' ? [...propias, ...deLasDotes] : propias;
            const total = suma(partes);
            if (condicion === null)
                deSiempre = total;
            else if (total <= deSiempre)
                return [];
            return [{ tipo, total, condicion, partes }];
        });
    });
}

/**
 * La de la raza: en una resuelta a una edad, la cifra de esa edad; si no, sus filas o su texto, si es una cifra. Con una raza
 * mutada que se queda con la de su `base`, el origen es la base.
 */
export function rcDeLaRaza(raza: Pick<Raza, 'Nombre' | 'Rc_formulas' | 'Resistencia_magica' | 'Paso_edad'> | null | undefined,
    base: Pick<Raza, 'Nombre' | 'Resistencia_magica'> | null = null): FuenteRc {
    const fija = rcFija(raza?.Resistencia_magica);
    const suyas = raza?.Rc_formulas ?? [];
    const deLaBase = !!base && toText(base.Resistencia_magica) === toText(raza?.Resistencia_magica);
    return {
        origen: toText((deLaBase ? base : raza)?.Nombre).trim(),
        filas: (raza?.Paso_edad && fija.length > 0) || suyas.length < 1 ? fija : suyas,
    };
}

export function rcDeLaPlantilla(plantilla: Pick<Plantilla, 'Nombre' | 'Rc_formulas' | 'Resistencia_conjuros'> | null | undefined): FuenteRc {
    return {
        origen: toText(plantilla?.Nombre).trim(),
        filas: plantilla?.Rc_formulas?.length ? plantilla.Rc_formulas : rcFija(plantilla?.Resistencia_conjuros),
    };
}

export function rcDeLosRasgos(raciales: RacialDetalle[] | null | undefined): FuenteRc[] {
    return unaVezPorRasgo(raciales).map((racial) => ({
        origen: toText(racial.Nombre).trim(),
        filas: racial.Rc_formulas?.length ? racial.Rc_formulas : rcFija(racial.Resistencia_conjuros),
    }));
}

/** `resistenciaConjurosTotal` de la ficha de la API; `null` si no la trae. */
export function normalizarResistenciaConjurosTotal(raw: unknown): ResistenciaConjurosTotal[] | null {
    if (!Array.isArray(raw))
        return null;
    return raw.filter((fila) => TIPOS_RC.some((tipo) => tipo.clave === fila?.tipo)).map((fila) => ({
        tipo: fila.tipo as TipoRc,
        total: toInt(fila.total),
        condicion: toNullableText(fila.condicion),
        partes: toArray<any>(fila.partes).map((parte) => ({ origen: toText(parte?.origen).trim(), valor: toInt(parte?.valor) })),
    }));
}

// --- Cómo se enseña -------------------------------------------------------------------------------------------------

/** Una resistencia a conjuros o a poderes para enseñarla: la cifra, cuándo vale y de dónde sale. */
export interface FilaRcVisible {
    tipo: TipoRc;
    nombre: string;
    valor: string;
    condicion: string;
    origen: string;
}

/**
 * Las del personaje, para la ficha y el PDF: la cifra que tiene, con de dónde sale («Drow 17, Resistencia a conjuros mejorada
 * 2»); si no hay ninguna calculada, el texto que se guardó al crearlo.
 */
export function filasDeResistenciaConjuros(pj: Pick<Personaje, 'ResistenciaConjurosTotal' | 'Rcs'> | null | undefined): FilaRcVisible[] {
    const totales = pj?.ResistenciaConjurosTotal ?? [];
    if (totales.length > 0)
        return totales.map(({ tipo, total, condicion, partes }) => ({
            tipo,
            nombre: nombreDelTipo(tipo),
            valor: `${total}`,
            condicion: condicion ?? '',
            origen: partes.length === 1 ? partes[0].origen : partes.map((parte) => `${parte.origen} ${parte.valor}`.trim()).join(', '),
        }));
    return (pj?.Rcs ?? []).map((rc) => ({
        tipo: 'conjuros', nombre: nombreDelTipo('conjuros'), valor: toText(rc?.Modificador).trim(), condicion: '', origen: toText(rc?.Origen).trim(),
    }));
}

/** La fila de «Lo que cambia» de una sesión, si la resistencia cambia y se sabe la de los dos lados. */
export function filasDeCambioDeRc(antes: Pick<Personaje, 'ResistenciaConjurosTotal'> | null | undefined,
    despues: Pick<Personaje, 'ResistenciaConjurosTotal'> | null | undefined): Array<{ que: string; antes: string; ahora: string; }> {
    if (!antes?.ResistenciaConjurosTotal || !despues?.ResistenciaConjurosTotal)
        return [];
    const a = textoDeResistenciaConjuros(antes.ResistenciaConjurosTotal);
    const d = textoDeResistenciaConjuros(despues.ResistenciaConjurosTotal);
    return a === d ? [] : [{ que: nombreDelTipo('conjuros'), antes: a || '—', ahora: d || '—' }];
}

/** «17; 22 contra energía positiva; 13 a poderes»: las del personaje en una línea. */
function textoDeResistenciaConjuros(totales: readonly ResistenciaConjurosTotal[]): string {
    return totales.map(({ tipo, total, condicion }) => [`${total}`, tipo === 'poderes' ? 'a poderes' : '', condicion ?? ''].filter(Boolean).join(' ')).join('; ');
}

/**
 * «11 + nivel de clase», «10 + DG, 25 como mucho», «+3 a la que tenga, 16 como mínimo», «27 (contra energía positiva)»,
 * «18 + VD de la criatura base (de 7 a 15 DG)».
 */
export function fraseDeRc(fila: RcFormulaDato): string {
    const sumandos = [fila.Por ? fraseDeLaMedida(fila) : '', fila.Caracteristica ? `modificador de ${fila.Caracteristica.Nombre}` : ''].filter(Boolean);
    const formula = fila.Base > 0 || sumandos.length < 1 ? [`${fila.Base}`, ...sumandos].join(' + ')
        : `${sumandos.join(' + ')}${fila.Base < 0 ? ` − ${-fila.Base}` : ''}`;
    const frase = [
        fila.Suma ? `${formula.startsWith('-') ? '' : '+'}${formula} a la que tenga` : formula,
        fila.Minimo !== null ? `${fila.Minimo} como mínimo` : '',
        fila.Maximo !== null ? `${fila.Maximo} como mucho` : '',
    ].filter(Boolean).join(', ');
    const cuando = [fraseDeSusDg(fila), fila.Condicion ?? ''].filter(Boolean).join(', ');
    return cuando ? `${frase} (${cuando})` : frase;
}

function fraseDeLaMedida(fila: RcFormulaDato): string {
    const medida = MEDIDAS_RC.find((item) => item.clave === fila.Por) ?? MEDIDAS_RC[0];
    if (fila.Cada === 1 && fila.Por_encima_de === 0)
        return fila.Veces === 1 ? medida.una : `${fila.Veces} × ${medida.una}`;
    return `${fila.Veces} por cada ${fila.Cada === 1 ? medida.una : `${fila.Cada} ${medida.varias}`}`
        + (fila.Por_encima_de > 0 ? ` por encima de ${fila.Por_encima_de}` : '');
}

function fraseDeSusDg({ Dg_desde: desde, Dg_hasta: hasta }: RcFormulaDato): string {
    if (desde !== null && hasta !== null)
        return desde === hasta ? `con ${desde} DG` : `de ${desde} a ${hasta} DG`;
    return desde !== null ? `desde ${desde} DG` : hasta !== null ? `hasta ${hasta} DG` : '';
}

/** La resistencia de una raza, una plantilla o un rasgo para su detalle, por tipo: sus filas en frases o, sin ellas, su texto. */
export function datosDeRc(filas: readonly RcFormulaDato[], texto: string | null | undefined): Array<{ etiqueta: string; valor: string; }> {
    if (filas.length < 1)
        return [{ etiqueta: nombreDelTipo('conjuros'), valor: toText(texto).trim() }];
    return TIPOS_RC.map(({ clave, nombre }) => ({
        etiqueta: nombre, valor: filas.filter((fila) => fila.Tipo === clave).map(fraseDeRc).join('; '),
    })).filter((dato) => dato.valor.length > 0);
}
