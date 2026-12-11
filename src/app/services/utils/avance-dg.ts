import type { RangoAvanceDg } from 'src/app/interfaces/monstruo';
import { AvanceDgRaza, AvanceRaza, Raza } from 'src/app/interfaces/raza';
import { textoVd } from 'src/app/services/utils/tipo-personaje';
import { idNombre, toArray, toInt, toNumber } from 'src/app/services/utils/normalizacion';

/**
 * El avance por DG de un PNJ en la creación (fase 5, tanda 5b; *Manual de monstruos*, págs. 290-294). La regla la aplica
 * la API (`GET /razas/{id}/avance-dg/{dgs}`, `utils/avance_dg.py`): aquí solo lo que se pinta y cuándo se ofrece.
 */

/** Los rangos de DG de un avance (`Rangos_dg` del monstruo y de `Raza.Avance_dg`), con su tamaño (sin él, `{ Id: 0, Nombre: '' }`). */
export function leerRangosDg(raw: unknown): RangoAvanceDg[] {
    return toArray(raw).map((rango: any) => ({
        Desde: toNumber(rango?.Desde),
        Hasta: toNumber(rango?.Hasta),
        Tamano: idNombre(rango?.Tamano, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
    }));
}

/** Una opción del selector «DG raciales»: «12 DG» y, debajo, «Grande · VD 7». */
export interface OpcionAvanceDgPintada {
    dgs: number;
    nombre: string;
    pie: string;
    /** «12 DG · Grande · VD 7», para el lector de pantalla. */
    etiqueta: string;
}

export const AVISO_AVANCE_ATAQUES_ESPECIALES = 'Revisa los ataques especiales que dependen del tamaño o de los DG (MM, pág. 291).';
export const AVISO_AVANCE_VD_DOBLADO = 'Ha doblado su VD: revisa su ataque, sus salvaciones y sus CD (MM, pág. 294).';

/** Si la raza de un PNJ puede avanzar por DG: trae `Avance_dg` y no crece por edades ni es una mutada sobre una base. */
export function razaConAvanceDg(raza: Raza | null | undefined, esPnj: boolean, conBase = false): boolean {
    return esPnj && !conBase && (raza?.Avance_dg?.Opciones?.length ?? 0) > 0 && (raza?.Pasos_edad?.length ?? 0) === 0;
}

function opcion(dgs: number, tamano: string | null | undefined, vd: number | null | undefined): OpcionAvanceDgPintada {
    const nombre = `${dgs} DG`;
    const pie = [tamano, vd !== null && vd !== undefined ? `VD ${textoVd(vd)}` : null].filter((t) => !!t).join(' · ');
    return { dgs, nombre, pie, etiqueta: pie ? `${nombre} · ${pie}` : nombre };
}

/** Las opciones del selector: sus DG sin avanzar y después cada una de `Avance_dg.Opciones`, en orden. */
export function opcionesAvanceDg(avance: AvanceDgRaza | null | undefined): OpcionAvanceDgPintada[] {
    if (!avance || avance.Opciones.length < 1)
        return [];
    const base = toInt(avance.Dgs_base);
    return [
        ...(base > 0 ? [opcion(base, avance.Tamano_base?.Nombre, avance.Vd_base)] : []),
        ...avance.Opciones.filter((o) => o.Dgs > base).map((o) => opcion(o.Dgs, o.Tamano?.Nombre, o.Vd)),
    ];
}

/** Los avisos de lo que la API no calcula (MM, págs. 291 y 294), con la raza ya avanzada: ninguno sin DG añadidos. */
export function avisosDelAvanceDg(avance: AvanceRaza | null | undefined): string[] {
    if (!avance || toInt(avance.Dgs_anadidos) < 1)
        return [];
    return [AVISO_AVANCE_ATAQUES_ESPECIALES, ...(avance.Vd_doblado ? [AVISO_AVANCE_VD_DOBLADO] : [])];
}

/**
 * «4d8»: los DG raciales con su dado (`Dgs_adicionales`), con o sin avance; `''` sin DG. La usan el detalle de la raza,
 * el del personaje y el bloque «Avance» del detalle del monstruo.
 */
export function textoDadosRaciales(dgs: { Cantidad?: unknown; Dado?: unknown; } | null | undefined): string {
    const cantidad = toInt(dgs?.Cantidad);
    return cantidad > 0 ? `${cantidad}${`${dgs?.Dado ?? ''}`.trim().toLowerCase()}` : '';
}

/** «Gárgola (12 DG)»: la raza con sus DG si ha avanzado; si no, su nombre. */
export function razaConDgs(nombre: string | null | undefined, avance: AvanceRaza | null | undefined): string {
    const texto = `${nombre ?? ''}`.trim();
    return avance && toInt(avance.Dgs_anadidos) > 0 ? `${texto} (${avance.Dgs} DG)` : texto;
}
