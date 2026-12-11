import { toInt } from 'src/app/services/utils/normalizacion';

/**
 * El personaje épico y sus niveles épicos: la misma regla que la API (`utils/niveles_epicos.py`; reglas épicas, tanda 1,
 * decisiones R1, R2 y R8 del estudio del máster del 2026-12-11).
 *
 * - **Épico** es el personaje con NEP 21 o más (Guía del DM, págs. 206 y 209). Sin NEP, su nivel de personaje.
 * - Un **nivel de clase es épico** si, al ganarlo, el NEP queda en 21 o más. Los que ya tenía guardados conservan su
 *   marca (`niveles[].epico` de la entrada) y los nuevos la toman con el NEP de ahora, en su orden (los de orden
 *   desconocido, los últimos): `marcarNivelesEpicos`. Los DG raciales, los de plantilla y el nivel de dragón no lo son.
 * - Los niveles épicos de clase **no dan ataque base ni salvaciones base**: con `n`, el **bonificador épico de ataque**
 *   ⌈n/2⌉ (a las tiradas de ataque) y el **de salvación** ⌊n/2⌋ (a las tres), Guía del DM, págs. 206-207, tabla 6-18.
 *   Para un prerrequisito de salvación base mínima, cuenta la base más la épica (R8).
 * - La campaña sin niveles épicos (`permitirNivelesEpicos: false`): nada deja a un PJ por encima de NEP 20.
 */

/** El primer nivel épico (Guía del DM, pág. 206). */
export const NIVEL_EPICO = 21;
/** El último nivel que deja una campaña sin niveles épicos. */
export const NIVEL_MAXIMO_SIN_EPICOS = NIVEL_EPICO - 1;
/** El `code` de la API cuando la campaña no deja pasar de NEP 20. */
export const CODIGO_NIVELES_EPICOS_NO_PERMITIDOS = 'niveles_epicos_no_permitidos';
/** El origen de la parte épica de las salvaciones. */
export const ORIGEN_EPICO = 'Épico';

export interface EpicoDeLaFicha {
    nivelesEpicos: number;
    bonificadorAtaque: number;
    bonificadorSalvacion: number;
}

/** `epico` de la ficha de la API (`{ nivelesEpicos, bonificadorAtaque, bonificadorSalvacion }`), o `null` si no lo es. */
export function leerEpico(raw: any): EpicoDeLaFicha | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        nivelesEpicos: Math.max(0, toInt(raw.nivelesEpicos)),
        bonificadorAtaque: Math.max(0, toInt(raw.bonificadorAtaque)),
        bonificadorSalvacion: Math.max(0, toInt(raw.bonificadorSalvacion)),
    };
}

/** Un nivel de clase en su orden, con lo que pide la regla: su orden conocido y, si ya estaba guardado, su marca. */
export interface NivelParaMarcar {
    idClase: number;
    nivelClase: number;
    /** Falso en las fichas de antes del historial: va con los últimos. */
    ordenConocido?: boolean;
    /** La marca guardada (`niveles[].epico` de la entrada); sin ella, un nivel nuevo. */
    epico?: boolean;
}

/** Si un personaje con ese nivel (su NEP o, sin él, su nivel de personaje) es épico. */
export function esEpico(nivel: number | null | undefined): boolean {
    return nivel !== null && nivel !== undefined && toInt(nivel) >= NIVEL_EPICO;
}

/** El bonificador épico de ataque de `n` niveles épicos de clase: +1 en cada nivel impar por encima del 20. */
export function bonificadorAtaqueEpico(nivelesEpicos: number | null | undefined): number {
    return Math.floor((Math.max(0, toInt(nivelesEpicos)) + 1) / 2);
}

/** El bonificador épico de salvación de `n` niveles épicos de clase: +1 en cada nivel par por encima del 20. */
export function bonificadorSalvacionEpico(nivelesEpicos: number | null | undefined): number {
    return Math.floor(Math.max(0, toInt(nivelesEpicos)) / 2);
}

/** `epico` de la ficha: sus niveles épicos y sus bonificadores si es épico, o `null`. */
export function epicoDeLaFicha(nivel: number | null | undefined, nivelesEpicos: number | null | undefined): EpicoDeLaFicha | null {
    if (!esEpico(nivel))
        return null;
    const n = Math.max(0, toInt(nivelesEpicos));
    return { nivelesEpicos: n, bonificadorAtaque: bonificadorAtaqueEpico(n), bonificadorSalvacion: bonificadorSalvacionEpico(n) };
}

/**
 * Si es épico cada nivel de `niveles` (en su orden), con `nivel` el NEP de ahora (o, sin él, el nivel de personaje). Un
 * nivel con su marca guardada (`epico`) la conserva; los nuevos, en su orden y con los de orden desconocido al final,
 * son épicos si el NEP de ahora menos los nuevos que van detrás de ellos llega a 21. Es `marcar` de la API.
 */
export function marcarNivelesEpicos(niveles: readonly NivelParaMarcar[] | null | undefined, nivel: number | null | undefined): boolean[] {
    const lista = niveles ?? [];
    const total = nivel === null || nivel === undefined ? 0 : toInt(nivel);
    const indices = lista.map((_, i) => i);
    const orden = [...indices.filter((i) => lista[i]?.ordenConocido !== false), ...indices.filter((i) => lista[i]?.ordenConocido === false)];
    const nuevos = orden.filter((i) => typeof lista[i]?.epico !== 'boolean');
    const marcas = lista.map(() => false);
    orden.forEach((i) => {
        const guardada = lista[i]?.epico;
        if (typeof guardada === 'boolean') {
            marcas[i] = guardada;
            return;
        }
        const detras = nuevos.length - 1 - nuevos.indexOf(i);
        marcas[i] = total - detras >= NIVEL_EPICO;
    });
    return marcas;
}

/** `{ idClase: niveles épicos de esa clase }` de unos niveles con sus marcas (`marcarNivelesEpicos`). */
export function nivelesEpicosPorClase(niveles: readonly NivelParaMarcar[] | null | undefined, marcas: readonly boolean[]): Map<number, number> {
    const salida = new Map<number, number>();
    (niveles ?? []).forEach((n, i) => {
        if (marcas[i])
            salida.set(toInt(n?.idClase), (salida.get(toInt(n?.idClase)) ?? 0) + 1);
    });
    return salida;
}

/** «1 nivel épico», «3 niveles épicos». */
export function textoNivelesEpicos(nivelesEpicos: number | null | undefined): string {
    const n = Math.max(0, toInt(nivelesEpicos));
    return n === 1 ? '1 nivel épico' : `${n} niveles épicos`;
}

/**
 * La ayuda de la marca «Épico» de la ficha: «NEP 21 o más (Guía del DM, pág. 206). 2 niveles épicos: +1 de ataque épico a
 * todas sus tiradas de ataque y +1 de salvación épica en las tres».
 */
export function ayudaEpico(epico: EpicoDeLaFicha): string {
    return `NEP ${NIVEL_EPICO} o más (Guía del DM, pág. 206). ${textoNivelesEpicos(epico?.nivelesEpicos)}: +${toInt(epico?.bonificadorAtaque)} de ataque épico a `
        + `todas sus tiradas de ataque y +${toInt(epico?.bonificadorSalvacion)} de salvación épica en las tres.`;
}

/** Si la política de la campaña deja los niveles épicos (sin decirlo, o sin campaña, sí). */
export function permiteNivelesEpicos(politica: { permitirNivelesEpicos?: boolean | null; } | null | undefined): boolean {
    return politica?.permitirNivelesEpicos !== false;
}

/**
 * Si la campaña rechazaría ese cambio: sin niveles épicos, el nivel sube y pasa de NEP 20 (`nivelAntes` `null` en la
 * creación). A quien ya lo pasaba no se le quita nada. Es `incumplimientos_politica` de la API.
 */
export function superaNivelesEpicos(
    politica: { permitirNivelesEpicos?: boolean | null; } | null | undefined,
    nivelAntes: number | null | undefined,
    nivelDespues: number | null | undefined,
): boolean {
    if (permiteNivelesEpicos(politica) || !esEpico(nivelDespues))
        return false;
    return nivelAntes === null || nivelAntes === undefined || toInt(nivelDespues) > toInt(nivelAntes);
}

/** La frase del rechazo, como la de la API. */
export function mensajeNivelesEpicosNoPermitidos(nivelDespues: number): string {
    return `La campaña no permite los niveles épicos: el personaje no puede pasar de NEP ${NIVEL_MAXIMO_SIN_EPICOS} `
        + `(llegaría a ${toInt(nivelDespues)}).`;
}
