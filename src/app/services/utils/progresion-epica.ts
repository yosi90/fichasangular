import { toInt } from 'src/app/services/utils/normalizacion';
import { NIVEL_EPICO, NIVEL_MAXIMO_SIN_EPICOS } from 'src/app/services/utils/niveles-epicos';

/**
 * La progresión épica de las clases: la misma regla que la API (`utils/progresion_epica.py`; reglas épicas, tanda 3,
 * decisiones R6, R9 y R14 del estudio del máster del 2026-12-11).
 *
 * - Una clase con `Dote_epica_cada` (no nulo) sigue por encima de `Nivel_max_claseo` hasta `Nivel_max_epico` (Guía del DM,
 *   págs. 206-209), y solo con niveles épicos (el NEP queda en 21 o más al ganarlos). Sin él, no pasa de su máximo (R6).
 *   Las clases de prestigio de 10 niveles con progresión (tanda 5a) igual: pasan del 10 con NEP 20 o más antes de subir
 *   (R7); las de menos de 10 niveles y las de otros libros sin progresión publicada no la tienen en sus datos (P5).
 * - Gana una **dote adicional épica** en `Dote_epica_primera` y cada `Dote_epica_cada` niveles de clase desde ahí (con 0,
 *   ninguna: el indómito). Va en su propio hueco (`hueco: 'epica'`) y sale de su lista (`Dotes_adicionales_epicas`: unas
 *   dotes o unos tipos; el tipo «Épica», cualquier dote épica: R14). Sin lista, ninguna dote de su lista está aún en Rol:
 *   su hueco no ofrece nada y se omite (el arquero arcano; revisión del máster de la tanda 5a, C1).
 * - Las filas de la tabla por encima de `Nivel_max_claseo` no dan ataque base ni salvaciones (vacías en el catálogo).
 * - Las clases de prestigio épicas (`Solo_epica`, tanda 5b; Manual de niveles épicos, págs. 24-36): solo las toma un
 *   personaje que ya es épico (NEP 21 o más antes de subir; si no, `400 clase_solo_epica`), todos sus niveles son épicos
 *   (sin ataque base ni salvaciones) y llegan a su `Nivel_max_claseo` (19), que es también su `Nivel_max_epico`; su dote
 *   adicional épica cae dentro de su tabla.
 */

/** Lo que mira la regla de una clase del catálogo. */
export interface ClaseConProgresionEpica {
    Nombre?: string;
    Nivel_max_claseo?: number | null;
    Dote_epica_cada?: number | null;
    Dote_epica_primera?: number | null;
    Nivel_max_epico?: number | null;
    Solo_epica?: boolean | null;
    Dotes_adicionales_epicas?: { Dotes?: { Id: number; }[]; Tipos?: { Id: number; }[]; } | null;
}

/** Los huecos de una dote elegida (`niveles[].elecciones[].hueco` del alta y de la subida). */
export type HuecoDote = 'nivel' | 'adicional' | 'epica' | 'raza';
/** El `code` de la API de una dote en un hueco que no es el suyo. */
export const CODIGO_DOTE_HUECO_NO_VALIDO = 'dote_hueco_no_valido';
/** La razón de la creación y la subida cuando la clase ya no sube más. */
export const MOTIVO_NIVEL_MAXIMO = 'Nivel máximo alcanzado para esta clase';
/** La razón de la creación y la subida cuando el personaje aún no es épico para una clase de prestigio épica. */
export const MOTIVO_SOLO_EPICA = `Clase de prestigio épica: solo la toma un personaje que ya es épico (NEP ${NIVEL_EPICO} o más antes de subir; Manual de niveles épicos, pág. 24)`;

/** Si es una clase de prestigio épica (`Solo_epica`): todos sus niveles son épicos. */
export function esClaseSoloEpica(clase: ClaseConProgresionEpica | null | undefined): boolean {
    return clase?.Solo_epica === true;
}

/** Si la clase tiene progresión épica (una clase de prestigio épica la tiene en toda su tabla). */
export function tieneProgresionEpica(clase: ClaseConProgresionEpica | null | undefined): boolean {
    return clase?.Dote_epica_cada !== null && clase?.Dote_epica_cada !== undefined
        && (esClaseSoloEpica(clase) || toInt(clase?.Nivel_max_epico) > toInt(clase?.Nivel_max_claseo));
}

/** El primer nivel épico de la clase: el 1 en una clase de prestigio épica; si no, el siguiente a su tabla. */
export function primerNivelEpicoDeClase(clase: ClaseConProgresionEpica | null | undefined): number {
    return esClaseSoloEpica(clase) ? 1 : toInt(clase?.Nivel_max_claseo) + 1;
}

/** El nivel de clase más alto al que se llega: `Nivel_max_epico` con progresión épica; si no, `Nivel_max_claseo`. */
export function nivelMaximoDeClase(clase: ClaseConProgresionEpica | null | undefined): number {
    return tieneProgresionEpica(clase) ? toInt(clase?.Nivel_max_epico) : toInt(clase?.Nivel_max_claseo);
}

/**
 * Si un nivel ya ganado puede ser el nivel `nivelClase` de la clase con su marca de nivel épico (`epico`), como la API con
 * los niveles guardados (`utils/progresion_epica.py`, `fallo_nivel_maximo` y `fallo_solo_epica`): por encima de su tabla,
 * solo con progresión épica, sin pasar de su máximo y en un nivel épico; el de una clase de prestigio épica, solo épico.
 * Lo usa el intercambio de niveles de una ex clase (`intercambio-ex-clase.ts`), cuyos niveles conservan su marca.
 */
export function cabeEnNivelGuardado(clase: ClaseConProgresionEpica | null | undefined, nivelClase: number, epico: boolean): boolean {
    const nivel = toInt(nivelClase);
    if (esClaseSoloEpica(clase) && !epico)
        return false;
    const maximo = toInt(clase?.Nivel_max_claseo);
    if (maximo <= 0 || nivel <= maximo)
        return true;
    return tieneProgresionEpica(clase) && nivel <= nivelMaximoDeClase(clase) && epico;
}

/** El nivel de clase de la primera dote adicional épica, o `null` si la clase no las da. */
export function primeraDoteEpica(clase: ClaseConProgresionEpica | null | undefined): number | null {
    const cada = toInt(clase?.Dote_epica_cada);
    if (!tieneProgresionEpica(clase) || cada <= 0)
        return null;
    const primera = toInt(clase?.Dote_epica_primera);
    return primera > 0 ? primera : toInt(clase?.Nivel_max_claseo) + cada;
}

/** Si la clase da una dote adicional épica en ese nivel de clase. */
export function esNivelDeDoteEpica(clase: ClaseConProgresionEpica | null | undefined, nivelClase: number): boolean {
    const primera = primeraDoteEpica(clase);
    const nivel = toInt(nivelClase);
    if (primera === null || nivel < primera || nivel > nivelMaximoDeClase(clase))
        return false;
    return (nivel - primera) % toInt(clase?.Dote_epica_cada) === 0;
}

/** Si la clase tiene alguna dote en la lista de su dote adicional épica (sin ninguna, ninguna de su lista está aún en Rol). */
export function tieneListaDeDoteEpica(clase: ClaseConProgresionEpica | null | undefined): boolean {
    const lista = clase?.Dotes_adicionales_epicas;
    return (lista?.Dotes ?? []).length > 0 || (lista?.Tipos ?? []).length > 0;
}

/**
 * Si el nivel `nivel` de la clase ofrece su dote adicional épica: es nivel de dote épica y su lista tiene alguna dote en
 * Rol (si no, el hueco se omite; revisión del máster de la tanda 5a, C1).
 */
export function ofreceDoteEpica(clase: ClaseConProgresionEpica | null | undefined, nivel: number): boolean {
    return esNivelDeDoteEpica(clase, nivel) && tieneListaDeDoteEpica(clase);
}

/** Si la dote está en la lista de la dote adicional épica de la clase: por ella misma o por uno de sus tipos. */
export function doteEnListaEpica(clase: ClaseConProgresionEpica | null | undefined,
    dote: { Id: number; Tipos?: { Id: number; }[] | null; } | null | undefined): boolean {
    const lista = clase?.Dotes_adicionales_epicas;
    const idDote = toInt(dote?.Id);
    if ((lista?.Dotes ?? []).some((d) => toInt(d?.Id) === idDote))
        return true;
    const tipos = new Set((dote?.Tipos ?? []).map((t) => toInt(t?.Id)));
    return (lista?.Tipos ?? []).some((t) => tipos.has(toInt(t?.Id)));
}

/**
 * Por qué no se puede ganar el nivel `siguienteNivel` de la clase, o `null`: por encima de su máximo (con la progresión
 * épica, `Nivel_max_epico`), por encima de `Nivel_max_claseo` sin que sea épico (`nepTrasGanarlo` < 21), o el de una clase
 * de prestigio épica sin ser ya épico (NEP antes de subir, `nepTrasGanarlo` − 1, < 21).
 */
export function motivoNivelDeClase(clase: ClaseConProgresionEpica | null | undefined, siguienteNivel: number,
    nepTrasGanarlo: number): string | null {
    const maximo = toInt(clase?.Nivel_max_claseo);
    const nivel = toInt(siguienteNivel);
    if (esClaseSoloEpica(clase) && toInt(nepTrasGanarlo) - 1 < NIVEL_EPICO)
        return MOTIVO_SOLO_EPICA;
    if (maximo <= 0 || nivel <= maximo)
        return null;
    if (nivel > nivelMaximoDeClase(clase))
        return MOTIVO_NIVEL_MAXIMO;
    if (toInt(nepTrasGanarlo) < NIVEL_EPICO)
        return `Solo pasa de su nivel ${maximo} con niveles épicos (NEP ${NIVEL_MAXIMO_SIN_EPICOS} o más antes de subir; Guía del DM, pág. 206)`;
    return null;
}

/** «Cada 3 niveles de clase (21, 24, 27…)», o `null` sin dotes adicionales épicas. */
export function textoCadenciaDoteEpica(clase: ClaseConProgresionEpica | null | undefined): string | null {
    const primera = primeraDoteEpica(clase);
    if (primera === null)
        return null;
    const cada = toInt(clase?.Dote_epica_cada);
    const niveles = [primera, primera + cada, primera + 2 * cada].filter((n) => n <= nivelMaximoDeClase(clase));
    return `Cada ${cada} ${cada === 1 ? 'nivel' : 'niveles'} de clase (${niveles.join(', ')}…)`;
}
