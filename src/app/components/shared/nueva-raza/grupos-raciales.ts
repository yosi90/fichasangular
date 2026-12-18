import { GrupoRacialesRaza } from 'src/app/interfaces/raza';
import { RazaCreateGrupoRacial } from 'src/app/interfaces/razas-api';

/**
 * Los grupos de rasgos opcionales de una raza (`raza_raciales.opcional`): cuántos rasgos de cada grupo se eligen y cuántos
 * de ellos, como mucho, se toman con ajuste de nivel (`raza_grupos_raciales`; reglas épicas, tanda 8z). Sin fila para un
 * grupo, se elige uno de ese grupo. Aquí viven la fila del formulario, su cuerpo para la API y la comprobación previa al
 * envío, que repite la de la API (400 `dato_no_valido`).
 */
export interface GrupoRacialesRow {
    uid: string;
    grupo: number;
    elecciones: number;
    /** `null`: sin tope. */
    maximo_con_ajuste: number | null;
}

/** El rasgo de la raza, tal como lo lleva el formulario. */
export interface RasgoDeGrupo {
    id_racial: number;
    opcional: number;
    ajuste_nivel?: number;
}

export const ELECCIONES_MAXIMAS = 20;
export const AJUSTE_NIVEL_MAXIMO = 10;

const numero = (valor: unknown): number => {
    const n = Number(valor);
    return Number.isFinite(n) ? n : 0;
};

const enteroEntre = (valor: unknown, minimo: number, maximo: number): boolean =>
    Number.isInteger(Number(valor)) && Number(valor) >= minimo && Number(valor) <= maximo;

/** Cuántos rasgos distintos tiene cada grupo opcional, por orden de grupo. */
export function rasgosPorGrupo(rasgos: RasgoDeGrupo[]): Map<number, number> {
    const porGrupo = new Map<number, Set<number>>();
    rasgos
        .filter((rasgo) => numero(rasgo.id_racial) > 0 && numero(rasgo.opcional) > 0)
        .forEach((rasgo) => {
            const grupo = numero(rasgo.opcional);
            porGrupo.set(grupo, (porGrupo.get(grupo) ?? new Set<number>()).add(numero(rasgo.id_racial)));
        });
    return new Map([...porGrupo.entries()].sort(([a], [b]) => a - b).map(([grupo, ids]) => [grupo, ids.size]));
}

export function crearGrupoRacialesRow(uid: string): GrupoRacialesRow {
    return { uid, grupo: 0, elecciones: 1, maximo_con_ajuste: null };
}

export function filasDeGruposRaciales(grupos: GrupoRacialesRaza[] | null | undefined, uid: () => string): GrupoRacialesRow[] {
    return (grupos ?? []).map((grupo) => ({
        uid: uid(),
        grupo: numero(grupo.Grupo),
        elecciones: numero(grupo.Elecciones),
        maximo_con_ajuste: grupo.Maximo_con_ajuste === null || grupo.Maximo_con_ajuste === undefined ? null : numero(grupo.Maximo_con_ajuste),
    }));
}

/** El cuerpo `grupos_raciales` de la API: las filas con grupo elegido. */
export function gruposRacialesDelCuerpo(filas: GrupoRacialesRow[]): RazaCreateGrupoRacial[] {
    return filas
        .filter((fila) => numero(fila.grupo) > 0)
        .map((fila) => ({
            grupo: numero(fila.grupo),
            elecciones: numero(fila.elecciones),
            maximo_con_ajuste: fila.maximo_con_ajuste === null || `${fila.maximo_con_ajuste}`.trim() === ''
                ? null
                : numero(fila.maximo_con_ajuste),
        }));
}

/** El primer problema de los grupos (o del ajuste de nivel de los rasgos), o `null`. */
export function problemaDeGruposRaciales(filas: GrupoRacialesRow[], rasgos: RasgoDeGrupo[]): string | null {
    const ajusteFuera = rasgos.find((rasgo) => numero(rasgo.id_racial) > 0 && numero(rasgo.opcional) > 0
        && !enteroEntre(rasgo.ajuste_nivel ?? 0, 0, AJUSTE_NIVEL_MAXIMO));
    if (ajusteFuera)
        return `El ajuste de nivel de un rasgo va de 0 a ${AJUSTE_NIVEL_MAXIMO}.`;
    const disponibles = rasgosPorGrupo(rasgos);
    const vistos = new Set<number>();
    for (const fila of gruposRacialesDelCuerpo(filas)) {
        if (vistos.has(fila.grupo))
            return `El grupo ${fila.grupo} está repetido.`;
        vistos.add(fila.grupo);
        const rasgosDelGrupo = disponibles.get(fila.grupo);
        if (rasgosDelGrupo === undefined)
            return `El grupo ${fila.grupo} no tiene rasgos opcionales en esta raza.`;
        if (!enteroEntre(fila.elecciones, 1, ELECCIONES_MAXIMAS))
            return `Los rasgos que se eligen del grupo ${fila.grupo} van de 1 a ${ELECCIONES_MAXIMAS}.`;
        if (fila.elecciones > rasgosDelGrupo)
            return `El grupo ${fila.grupo} tiene ${rasgosDelGrupo} ${rasgosDelGrupo === 1 ? 'rasgo' : 'rasgos'}: no se pueden elegir ${fila.elecciones}.`;
        const maximo = fila.maximo_con_ajuste ?? null;
        if (maximo !== null && (!Number.isInteger(maximo) || maximo < 0 || maximo > fila.elecciones))
            return `En el grupo ${fila.grupo}, los rasgos con ajuste van de 0 a los que se eligen (${fila.elecciones}).`;
    }
    return null;
}
