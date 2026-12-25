import { PersonajeParteDto } from 'src/app/interfaces/personajes-api';

/** Un bonificador que compite con otros por la misma cifra: el id de su tipo, si ese tipo se apila y su valor. */
export interface BonificadorConTipo {
    idTipo: number;
    apila: boolean;
    valor: number;
}

/** Con de dónde sale, el nombre de su tipo y si ese tipo cuenta en la CA de toque y en la desprevenida. */
export interface BonificadorConOrigen extends BonificadorConTipo {
    origen: string;
    tipo: string;
    cuentaToque: boolean;
    cuentaDesprevenido: boolean;
}

/**
 * Los que cuentan de unos bonificadores que van a la misma cifra (Manual del jugador, «Bonificadores»): los de un tipo
 * que apila (esquiva, sin tipo), todos; de los demás, el mayor bonificador y el peor penalizador de cada tipo (págs. 171 y 312). La regla de
 * `utils/bonificadores_apilados.py` de la API, en un solo sitio de la web: la usan los rasgos (`habilidades-raciales.ts`)
 * y lo que suman las aptitudes a la CA y a la velocidad en la creación (`sumarPorTipoDeBonificador`).
 */
export function apilarPorTipo<T extends BonificadorConTipo>(filas: readonly T[]): T[] {
    const porTipo = new Map<number, T[]>();
    filas.forEach((f) => porTipo.set(f.idTipo, [...(porTipo.get(f.idTipo) ?? []), f]));
    return [...porTipo.values()].flatMap((grupo) => {
        if (grupo[0].apila)
            return grupo;
        const mayor = grupo.filter((f) => f.valor > 0).reduce<T | null>((m, f) => (!m || f.valor > m.valor ? f : m), null);
        const peor = grupo.filter((f) => f.valor < 0).reduce<T | null>((m, f) => (!m || f.valor < m.valor ? f : m), null);
        return [mayor, peor].filter((f): f is T => f !== null);
    });
}

/** Los que cuentan (`apilarPorTipo`), como partes `bonificador` de un desglose. */
export function partesApiladas(filas: readonly BonificadorConOrigen[]): PersonajeParteDto[] {
    return apilarPorTipo(filas).map((f) => ({ tipo: 'bonificador', origen: f.origen, valor: f.valor, bonificador: f.tipo }));
}
