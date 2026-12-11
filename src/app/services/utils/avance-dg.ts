import type { RangoAvanceDg } from 'src/app/interfaces/monstruo';
import type { AvanceDgDisponiblePersonaje } from 'src/app/interfaces/personaje';
import { AvanceDgRaza, AvanceRaza, Raza } from 'src/app/interfaces/raza';
import { textoVd } from 'src/app/services/utils/tipo-personaje';
import { idNombre, idNombreFicha, toArray, toInt, toNumber, toNumberOrNull } from 'src/app/services/utils/normalizacion';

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
    /** Su tamaño («Grande»), para agruparlas por tamaño; `''` sin él. */
    tamano: string;
    /** «VD 7», el pie sin el tamaño (con las opciones agrupadas por tamaño); `''` sin VD. */
    pieSinTamano: string;
    /** Con una raza mutada sobre su base: si la mutación la admite a esos DG y, si no, la frase de la API. */
    admitida: boolean;
    motivo: string | null;
}

/** Las opciones de un mismo tamaño, en orden: una fila del selector agrupado por tamaño (lienzo de la sesión, A1). */
export interface GrupoAvanceDgPintado {
    tamano: string;
    opciones: OpcionAvanceDgPintada[];
}

export const AVISO_AVANCE_ATAQUES_ESPECIALES = 'Revisa los ataques especiales que dependen del tamaño o de los DG (MM, pág. 291).';
export const AVISO_AVANCE_VD_DOBLADO = 'Ha doblado su VD: revisa su ataque, sus salvaciones y sus CD (MM, pág. 294).';

/**
 * Si la raza de un PNJ puede avanzar por DG: trae `Avance_dg` y no crece por edades. Una raza mutada avanza su base (API
 * 1.36.0): la combinada (`GET /razas/{id}/sobre/{idBase}`) trae el `Avance_dg` de la base, y la mutada sola, ninguno.
 */
export function razaConAvanceDg(raza: Raza | null | undefined, esPnj: boolean): boolean {
    return esPnj && (raza?.Avance_dg?.Opciones?.length ?? 0) > 0 && (raza?.Pasos_edad?.length ?? 0) === 0;
}

function opcion(dgs: number, tamano: string | null | undefined, vd: number | null | undefined, admitida = true,
    motivo: string | null = null): OpcionAvanceDgPintada {
    const nombre = `${dgs} DG`;
    const textoTamano = `${tamano ?? ''}`.trim();
    // Una que no se admite no lleva VD: no se puede tener.
    const textoVdOpcion = admitida && vd !== null && vd !== undefined ? `VD ${textoVd(vd)}` : '';
    const pie = [textoTamano, textoVdOpcion].filter((t) => !!t).join(' · ');
    return {
        dgs, nombre, pie, etiqueta: [nombre, textoTamano, admitida ? textoVdOpcion : 'no se admite'].filter((t) => !!t).join(' · '),
        tamano: textoTamano, pieSinTamano: textoVdOpcion, admitida, motivo: admitida ? null : motivo,
    };
}

/**
 * Las opciones del selector: sus DG sin avanzar (salvo `conLosDeAhora` a `false`: en una sesión solo se elige por encima
 * de los de ahora) y después cada una de `Avance_dg.Opciones`, en orden, con si la mutación la admite.
 */
export function opcionesAvanceDg(avance: AvanceDgRaza | null | undefined, conLosDeAhora = true): OpcionAvanceDgPintada[] {
    if (!avance || avance.Opciones.length < 1)
        return [];
    const base = toInt(avance.Dgs_base);
    return [
        ...(base > 0 && conLosDeAhora ? [opcion(base, avance.Tamano_base?.Nombre, avance.Vd_base)] : []),
        ...avance.Opciones.filter((o) => o.Dgs > base)
            .map((o) => opcion(o.Dgs, o.Tamano?.Nombre, o.Vd, o.Admitida !== false, o.Motivo ?? null)),
    ];
}

/** Las opciones en filas por tamaño, en el orden en que salen (de menos a más DG). */
export function gruposPorTamano(opciones: ReadonlyArray<OpcionAvanceDgPintada>): GrupoAvanceDgPintado[] {
    const grupos: GrupoAvanceDgPintado[] = [];
    opciones.forEach((o) => {
        const ultimo = grupos[grupos.length - 1];
        if (ultimo && ultimo.tamano === o.tamano)
            ultimo.opciones.push(o);
        else
            grupos.push({ tamano: o.tamano, opciones: [o] });
    });
    return grupos;
}

/** Los motivos de las opciones que la mutación no admite, sin repetir, para debajo del selector. */
export function motivosNoAdmitidas(opciones: ReadonlyArray<OpcionAvanceDgPintada>): string[] {
    return [...new Set(opciones.filter((o) => !o.admitida && o.motivo).map((o) => o.motivo as string))];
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

/** Los DG raciales totales de una raza avanzada por DG (su `Avance`), o 0 si no ha avanzado. */
export function dgsAvanzados(avance: AvanceRaza | null | undefined): number {
    return avance && toInt(avance.Dgs_anadidos) > 0 ? toInt(avance.Dgs) : 0;
}

/** «Gárgola (12 DG)»: la raza con sus DG si ha avanzado; si no, su nombre. */
export function razaConDgs(nombre: string | null | undefined, avance: AvanceRaza | null | undefined): string {
    const texto = `${nombre ?? ''}`.trim();
    const dgs = dgsAvanzados(avance);
    return dgs > 0 ? `${texto} (${dgs} DG)` : texto;
}

/**
 * `avanceDgDisponible` de la ficha y de la respuesta de `POST /personajes/{id}/niveles/dg-racial` (API 1.36.0): hasta
 * dónde puede avanzar por DG en una sesión, o `null` (un PJ, una raza por edades o que no avanza).
 */
export function leerAvanceDgDisponible(raw: any): AvanceDgDisponiblePersonaje | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        dgs: toInt(raw.dgs),
        dgsMaximos: toInt(raw.dgsMaximos),
        dado: toInt(raw.dado),
        opciones: toArray<any>(raw.opciones)
            .map((o) => ({
                dgs: toInt(o?.dgs),
                tamano: toInt(o?.tamano?.id) > 0 ? idNombreFicha(o.tamano) : null,
                vd: toNumberOrNull(o?.vd),
                dgsAnadidos: toInt(o?.dgsAnadidos),
                dotes: toInt(o?.dotes),
                mejoras: toArray(o?.mejoras).map(toInt).filter((n) => n > 0),
                puntosHabilidad: toInt(o?.puntosHabilidad),
                admitida: o?.admitida !== false,
                motivo: `${o?.motivo ?? ''}`.trim() || null,
            }))
            .filter((o) => o.dgs > 0)
            .sort((a, b) => a.dgs - b.dgs),
    };
}
