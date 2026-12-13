import { primerEntero, toInt } from 'src/app/services/utils/normalizacion';
import { dgsRacialesQueCuentan } from 'src/app/services/utils/nivel-personaje';

/**
 * Los puntos de golpe de la creación (Manual del jugador, cap. 3, «Dado de golpe», y cap. 1, Constitución).
 *
 * - Cada DG da lo que sale en su dado (de 1 a sus caras) + el modificador de Constitución, con un mínimo de 1 por DG.
 * - Solo el primer DG del personaje da el máximo: el primer DG racial si la raza tiene 2 o más (Guía del DM, pág. 172:
 *   el ogro, 8 + 3d8 + Con × 4), y si no, el primer nivel de clase. Con DG raciales, ningún nivel de clase se maximiza.
 *   Los DG de una plantilla (los del animal de un licántropo) nunca son el primero.
 * - Una raza con 1 DG racial o menos cambia ese DG por el primer nivel de clase (Guía del DM, pág. 172: «las criaturas
 *   con 1 DG o menos tienen DG y rasgos de clase normales según su clase»): con algún nivel de clase, el DG racial no
 *   suma y el primer nivel de clase va al máximo.
 * - Los DG de plantilla suman a los PG como los demás, con la Constitución de su forma si es otra (Manual de monstruos,
 *   «Licántropo»: los DG del animal usan la Con de la forma animal; un humano de Con 11 hombre-lobo, «1d4 más 2d8+4»).
 * - Las dotes: `bonoPorDg` (+N por DG: todos los DG, también los raciales y los de plantilla), `bonoPlano` (Dureza) y
 *   `divisoresPorDg` (⌊DG ÷ divisor⌋ PG, una vez por dote: Chakra del corazón abierto, 2; reglas épicas, tanda 2).
 * - Sin ningún DG (un PNJ sin clases de una raza sin DG raciales, como un humano), no hay PG de DG: 0, no el mínimo de 1
 *   que da cada DG (contrato, «Sin clases» en `docs/publica/DRAGONES_FRONT.md`).
 * - Las caras de cada dado salen de su nombre en los datos («d8» → 8) y la escalera de dados para los cambios de las
 *   plantillas (+1 paso…), del catálogo de tipos de dado ordenado por caras.
 */

/**
 * Las tiradas de PG al crear (`politicaCreacion.maxTiradasPuntosGolpe`): 1 es el Manual del jugador y 3, el máximo, que
 * es también lo que se deja sin campaña o con una campaña que no las limita (propietario, 2026-10-26).
 */
export const MIN_TIRADAS_PUNTOS_GOLPE = 1;
export const MAX_TIRADAS_PUNTOS_GOLPE = 3;

/** Las tiradas de PG de una política, entre el mínimo y el máximo; sin dato (`null` o no numérico), el máximo. */
export function tiradasPuntosGolpe(valor: unknown): number {
    const parsed = Math.trunc(Number(valor));
    if (valor === null || valor === undefined || !Number.isFinite(parsed))
        return MAX_TIRADAS_PUNTOS_GOLPE;
    return Math.min(MAX_TIRADAS_PUNTOS_GOLPE, Math.max(MIN_TIRADAS_PUNTOS_GOLPE, parsed));
}

export interface GrupoDadosGolpe {
    cantidad: number;
    caras: number;
    /** La clase de estos DG (los de clase), para apuntar la tirada de cada nivel (`niveles` del alta). */
    idClase?: number;
    /** El modificador de Constitución de estos DG si no es el del personaje (los del animal: el de su forma animal). */
    modConstitucion?: number;
}

export interface EntradaPuntosGolpe {
    dgsRaciales: GrupoDadosGolpe;
    /** Los niveles de cada clase, en el orden en que se cogieron (el primero es la primera clase del personaje). */
    nivelesClase: GrupoDadosGolpe[];
    dgsPlantillas: GrupoDadosGolpe[];
    modConstitucion: number;
    bonoPorDg: number;
    bonoPlano: number;
    /** Los `Modificadores.Pg_por_dg_divisor` de sus dotes: cada una da ⌊DG que cuentan ÷ divisor⌋ PG. */
    divisoresPorDg?: readonly number[];
    /** Una tirada de 1 a `caras`. */
    tirar: (caras: number) => number;
}

/** Un DG del cálculo, en su orden: de dónde es, sus caras, lo que salió y si se tomó al máximo sin tirar. */
export interface DadoDeGolpe {
    origen: 'racial' | 'clase' | 'plantilla';
    /** La clase de un DG de clase (`GrupoDadosGolpe.idClase`). */
    idClase?: number;
    caras: number;
    resultado: number;
    maximizado: boolean;
}

export interface ResultadoPuntosGolpe {
    total: number;
    maximo: number;
    tiradas: number;
    /** Los DG raciales que han contado (`dgsRacialesQueCuentan`). */
    dgsRaciales: number;
    /** Cada DG, en el orden en que se cuentan (raciales, los de cada clase y los de las plantillas). */
    dados: DadoDeGolpe[];
}

/** Las caras de un dado por su nombre en los datos («d8», «D10») o 0 si no lo dice. */
export function carasDado(nombre: unknown): number {
    const encontrado = `${nombre ?? ''}`.match(/d\s*(\d+)/i);
    return encontrado ? Math.max(0, toInt(encontrado[1])) : 0;
}

/**
 * Los DG de un monstruo (`Dados_golpe.Cantidad`: «4», «1/2», «1/4») como fracción `[numerador, denominador]`; sin
 * número, 0. Los PG de las mascotas (`mascota-pg.ts`).
 */
export function dadosComoFraccion(cantidad: unknown): [number, number] {
    const texto = `${cantidad ?? ''}`;
    const fraccion = /(\d+)\s*\/\s*(\d+)/.exec(texto);
    if (fraccion)
        return [toInt(fraccion[1]), Math.max(1, toInt(fraccion[2]))];
    return [Math.max(0, primerEntero(texto) ?? 0), 1];
}

/**
 * Los DG de una mascota contados enteros (una fracción, como uno): los de su monstruo (`dados`, un número o su
 * `Dados_golpe.Cantidad`) y los `adicionales`. La única cuenta de los DG del compañero, de la montura y de la criatura
 * del familiar (propuesta 1 de la revisión de duplicados de la 8n; aquí para no cerrar un ciclo de imports).
 */
export function dgEnterosDeLaMascota(dados: unknown, adicionales: unknown = 0): number {
    const [n, d] = dadosComoFraccion(dados);
    return Math.ceil(n / d) + Math.max(0, toInt(adicionales));
}

/** Los DG del monstruo de una mascota (su `Dados_golpe.Cantidad`), sin los adicionales: el compañero, la montura y la criatura del familiar. */
export function dgDelMonstruoDeLaMascota(monstruo: { Dados_golpe?: { Cantidad?: unknown; } | null; } | null | undefined): number {
    return dgEnterosDeLaMascota(monstruo?.Dados_golpe?.Cantidad);
}

/** Sube o baja `pasos` por la escalera de dados (las caras de los tipos de dado del catálogo, de menos a más). */
export function dadoTrasPasos(caras: number, pasos: number, escalera: readonly number[]): number {
    const ordenada = [...new Set(escalera.filter((c) => c > 0))].sort((a, b) => a - b);
    const indice = ordenada.indexOf(toInt(caras));
    if (indice < 0 || toInt(pasos) === 0)
        return caras;
    return ordenada[Math.max(0, Math.min(ordenada.length - 1, indice + toInt(pasos)))];
}

/**
 * Los PG que dan las dotes con `Modificadores.Pg_por_dg_divisor` con `dgs` DG: ⌊DG ÷ divisor⌋ cada una (Chakra del
 * corazón abierto, ⌊DG ÷ 2⌋; Magic of Incarnum, pág. 213). Los divisores de menos de 1 no cuentan.
 */
export function pgPorDivisoresDeDg(divisores: readonly number[] | null | undefined, dgs: number): number {
    const total = Math.max(0, toInt(dgs));
    return (divisores ?? []).reduce((suma, divisor) => toInt(divisor) >= 1 ? suma + Math.floor(total / toInt(divisor)) : suma, 0);
}

/**
 * Los PG que dan unas dotes (sus `Modificadores`) con `dgs` DG: `Pg_a` (Dureza, +3), `Pg_a_n` por cada DG y
 * ⌊DG ÷ `Pg_por_dg_divisor`⌋, cada una. Es lo que suma la creación (`calcularPuntosGolpe`); los cambios de la ficha que
 * ganan o pierden DG o dotes suman la diferencia (`NuevoPersonajeService.cambioDePgPorLasDotes`).
 */
export function pgDeLasDotes(modificadores: ReadonlyArray<Record<string, unknown> | null | undefined>, dgs: number): number {
    const total = Math.max(0, toInt(dgs));
    return modificadores.reduce<number>((suma, mods) => suma + toInt(mods?.['Pg_a']) + toInt(mods?.['Pg_a_n']) * total
        + pgPorDivisoresDeDg([toInt(mods?.['Pg_por_dg_divisor'])], total), 0);
}

/**
 * Los PG de un cambio de la ficha con `suma` más en su total, al menos 1 (lo que dan las dotes, el nivel reciclado, los
 * `pgAdicionales`); sin nada que sumar, tal cual. Lo usan la subida, la plantilla, la raza mutada y los DG nuevos en sesión.
 */
export function sumarAlTotalDePg<T extends { total: number; }>(pg: T, suma: number): T {
    return suma ? { ...pg, total: Math.max(1, pg.total + suma) } : pg;
}

export function calcularPuntosGolpe(entrada: EntradaPuntosGolpe): ResultadoPuntosGolpe {
    const conPersonaje = toInt(entrada.modConstitucion);
    const bonoPorDg = toInt(entrada.bonoPorDg);
    const nivelesClase = entrada.nivelesClase.reduce((acc, grupo) => acc + Math.max(0, toInt(grupo.cantidad)), 0);
    const dgsRaciales = dgsRacialesQueCuentan(entrada.dgsRaciales.cantidad, nivelesClase);
    let total = 0;
    let maximo = 0;
    let tiradas = 0;
    let primerDgPendiente = true;
    const dados: DadoDeGolpe[] = [];

    const sumarDg = (caras: number, maximizar: boolean, con = conPersonaje, origen: DadoDeGolpe['origen'] = 'racial', idClase?: number) => {
        const dado = Math.max(1, toInt(caras));
        const resultado = maximizar ? dado : entrada.tirar(dado);
        dados.push({ origen, ...(idClase ? { idClase } : {}), caras: dado, resultado, maximizado: maximizar });
        if (!maximizar)
            tiradas++;
        total += Math.max(1, resultado + con) + bonoPorDg;
        maximo += Math.max(1, dado + con) + bonoPorDg;
    };

    for (let i = 0; i < dgsRaciales; i++) {
        sumarDg(entrada.dgsRaciales.caras, primerDgPendiente);
        primerDgPendiente = false;
    }
    entrada.nivelesClase.forEach((grupo) => {
        for (let i = 0; i < toInt(grupo.cantidad); i++) {
            sumarDg(grupo.caras, primerDgPendiente, conPersonaje, 'clase', toInt(grupo.idClase) || undefined);
            primerDgPendiente = false;
        }
    });
    entrada.dgsPlantillas.forEach((grupo) => {
        const con = grupo.modConstitucion === undefined ? conPersonaje : toInt(grupo.modConstitucion);
        for (let i = 0; i < toInt(grupo.cantidad); i++)
            sumarDg(grupo.caras, false, con, 'plantilla');
    });

    total += toInt(entrada.bonoPlano);
    maximo += toInt(entrada.bonoPlano);
    const porDivisor = pgPorDivisoresDeDg(entrada.divisoresPorDg, dados.length);
    total += porDivisor;
    maximo += porDivisor;
    const minimo = primerDgPendiente && !entrada.dgsPlantillas.some((grupo) => toInt(grupo.cantidad) > 0) ? 0 : 1;
    return { total: Math.max(minimo, total), maximo: Math.max(minimo, maximo), tiradas, dgsRaciales, dados };
}
