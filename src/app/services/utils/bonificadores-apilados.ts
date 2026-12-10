/** Un bonificador que compite con otros por la misma cifra: el id de su tipo, si ese tipo se apila y su valor. */
export interface BonificadorConTipo {
    idTipo: number;
    apila: boolean;
    valor: number;
}

/**
 * Los que cuentan de unos bonificadores que van a la misma cifra (Manual del jugador, «Bonificadores»): los de un tipo
 * que apila (esquiva, sin tipo), todos; de los demás, el mayor de cada tipo y todos los penalizadores. La regla de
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
        return [...(mayor ? [mayor] : []), ...grupo.filter((f) => f.valor < 0)];
    });
}
