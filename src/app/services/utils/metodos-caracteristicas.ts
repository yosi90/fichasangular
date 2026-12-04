/*
 * Cómo se generan las características en «Nuevo personaje» (fase 5 del roadmap de personajes, tanda 4): las tiradas de
 * siempre o una de las dos series fijas de la Guía del DM (pág. 169) y el Manual de monstruos (pág. 290). La API guarda el
 * método en `contextoCreacionCampana.metodoCaracteristicas` y la campaña puede no permitir las fijas
 * (`permitirPuntuacionesFijas`; `docs/publica/endpoints/personajes.md`).
 */

export type MetodoCaracteristicas = 'tiradas' | 'elite' | 'corrientes';

export interface MetodoCaracteristicasInfo {
    clave: MetodoCaracteristicas;
    nombre: string;
    /** Las seis puntuaciones que se reparten; `null` en las tiradas (salen de sus tablas). */
    puntuaciones: readonly number[] | null;
    fuente: string;
}

/** La tabla de los métodos, en el orden del selector. Las cifras solo están aquí. */
export const METODOS_CARACTERISTICAS: readonly MetodoCaracteristicasInfo[] = [
    { clave: 'tiradas', nombre: 'Tiradas', puntuaciones: null, fuente: 'Manual del jugador, pág. 7' },
    { clave: 'elite', nombre: 'Puntuaciones de élite', puntuaciones: [15, 14, 13, 12, 10, 8], fuente: 'Guía del DM, pág. 169' },
    { clave: 'corrientes', nombre: 'Puntuaciones corrientes', puntuaciones: [13, 12, 11, 10, 9, 8], fuente: 'Guía del DM, pág. 169' },
];

/** El método tal como llega (un borrador antiguo no lo tiene): sin dato o desconocido, las tiradas. */
export function leerMetodoCaracteristicas(valor: unknown): MetodoCaracteristicas {
    return METODOS_CARACTERISTICAS.find((m) => m.clave === valor)?.clave ?? 'tiradas';
}

/** Las puntuaciones fijas del método; `null` si son tiradas. */
export function puntuacionesDelMetodo(metodo: MetodoCaracteristicas | null | undefined): number[] | null {
    const puntuaciones = METODOS_CARACTERISTICAS.find((m) => m.clave === metodo)?.puntuaciones;
    return puntuaciones ? puntuaciones.slice() : null;
}

export function esMetodoFijo(metodo: MetodoCaracteristicas | null | undefined): boolean {
    return puntuacionesDelMetodo(metodo) !== null;
}
