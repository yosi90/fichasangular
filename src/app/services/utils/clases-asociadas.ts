import { toArray, toInt, toNumberOrNull, toText } from './normalizacion';

/*
 * Las clases asociadas de un PNJ (fase 5 del roadmap de personajes, tanda 4; `personajes.md`, «Las clases asociadas de un
 * PNJ»). Su VD, con DG raciales, suma +1 por cada nivel de una clase asociada y +½ por los de las demás hasta sus DG
 * (Manual de monstruos, pág. 294). Los datos de la raza dan las de partida; el máster de su campaña (o, sin campaña, su
 * dueño) las cambia con `PUT /personajes/{id}/clases-asociadas`.
 */

/** Una clase del PNJ (`clasesAsociadas` de la ficha). */
export interface ClaseAsociadaPersonaje {
    idClase: number;
    nombre: string;
    /** Si cuenta como asociada para su VD (lo que decidió el máster o, sin decidir, lo de los datos). */
    asociada: boolean;
    /** Lo que dicen los datos de su raza. */
    deLosDatos: boolean;
    /** Una clase de PNJ nunca es asociada. */
    clasePnj: boolean;
}

/** La respuesta de `PUT /personajes/{id}/clases-asociadas`. */
export interface CambioClasesAsociadas {
    idPersonaje: number;
    vd: number | null;
    clasesAsociadas: ClaseAsociadaPersonaje[] | null;
}

/** `clasesAsociadas` tal como llega; `null` si no la da (un PJ, con plantillas o sin DG raciales que cuenten). */
export function leerClasesAsociadas(raw: unknown): ClaseAsociadaPersonaje[] | null {
    if (!Array.isArray(raw))
        return null;
    return toArray<any>(raw)
        .map((c) => ({
            idClase: toInt(c?.idClase),
            nombre: toText(c?.nombre).trim(),
            asociada: c?.asociada === true,
            deLosDatos: c?.deLosDatos === true,
            clasePnj: c?.clasePnj === true,
        }))
        .filter((c) => c.idClase > 0);
}

/** La respuesta del cambio, con los mismos lectores que la ficha. */
export function leerCambioClasesAsociadas(raw: any): CambioClasesAsociadas {
    return {
        idPersonaje: toInt(raw?.idPersonaje),
        vd: toNumberOrNull(raw?.vd),
        clasesAsociadas: leerClasesAsociadas(raw?.clasesAsociadas),
    };
}

/** Las asociadas tras marcar o desmarcar una clase (las de PNJ, nunca): el cuerpo `asociadas` del cambio. */
export function asociadasTrasCambiar(clases: ClaseAsociadaPersonaje[], idClase: number, asociada: boolean): number[] {
    return clases
        .filter((c) => !c.clasePnj && (c.idClase === idClase ? asociada : c.asociada))
        .map((c) => c.idClase);
}

/** Si lo que cuenta ahora es distinto de lo que dicen los datos de su raza (el máster lo cambió). */
export function difiereDeLosDatos(clases: ClaseAsociadaPersonaje[] | null | undefined): boolean {
    return (clases ?? []).some((c) => c.asociada !== c.deLosDatos);
}
