import { textoPies } from 'src/app/components/detalles/ficha/criatura';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { AvanceRaza, Raza } from 'src/app/interfaces/raza';
import type { Tamano } from 'src/app/interfaces/tamaño';
import { textoDeArmasNaturales } from 'src/app/services/utils/armas-naturales';
import { textoDadosRaciales } from 'src/app/services/utils/avance-dg';
import { NOMBRES_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { toInt } from 'src/app/services/utils/normalizacion';
import { textoVd } from 'src/app/services/utils/tipo-personaje';

// Lo que pinta el bloque «Avance» del detalle del monstruo (fase 5, tanda 5b): aparte de `avance-dg.ts` para que vaya en
// su carga diferida y no en el bundle inicial, que está en el tope.

/**
 * Una fila de «Avance» del detalle del monstruo (lienzo «Rol: elegir los DG de un monstruo», A1): el dato con la raza del
 * manual y con la avanzada, y lo que va detrás en pequeño (el tamaño: «mod. −1, presa +4, Esconderse −4»).
 */
export interface FilaAvanceDg {
    etiqueta: string;
    manual: string;
    avanzado: string;
    detalleManual: string | null;
    detalleAvanzado: string | null;
}

const SIN_DATO = '—';
const conSigno = (valor: unknown): string => textoConSigno(toInt(valor), '−');

/** «mod. −1, presa +4, Esconderse −4», solo si el tamaño cambia alguno de los tres; si no (Mediano), nada. */
function detalleTamano(tamano: Tamano | null | undefined): string | null {
    const esconderse = tamano?.Modificador_esconderse;
    const valores = [tamano?.Modificador, tamano?.Modificador_presa, esconderse];
    if (valores.every((v) => toInt(v) === 0))
        return null;
    return [
        `mod. ${conSigno(tamano?.Modificador)}`,
        `presa ${conSigno(tamano?.Modificador_presa)}`,
        ...(esconderse === null || esconderse === undefined ? [] : [`Esconderse ${conSigno(esconderse)}`]),
    ].join(', ');
}

/**
 * Lo que cambia al avanzar, fila a fila: la raza del manual (la de la caché) frente a la avanzada (`GET /razas/{id}/avance-dg/
 * {dgs}`), solo las filas que cambian. Sin los puntos de habilidad: `dg.Puntos_habilidad` es el multiplicador (DG + 3), no
 * un total. Nada que la API no dé: ni los PG, ni la CA, ni las habilidades, ni los ataques con sus bonificadores.
 */
export function filasDelAvanceDg(base: Raza, avanzada: Raza): FilaAvanceDg[] {
    const fila = (etiqueta: string, leer: (raza: Raza) => string, detalle?: (raza: Raza) => string | null): FilaAvanceDg => ({
        etiqueta,
        manual: leer(base) || SIN_DATO,
        avanzado: leer(avanzada) || SIN_DATO,
        detalleManual: detalle?.(base) ?? null,
        detalleAvanzado: detalle?.(avanzada) ?? null,
    });
    const dg = (raza: Raza) => raza.Dgs_adicionales;
    return [
        fila('Dados de golpe', (raza) => textoDadosRaciales(raza.Dgs_adicionales)),
        fila('Tamaño', (raza) => `${raza.Tamano?.Nombre ?? ''}`.trim(), (raza) => detalleTamano(raza.Tamano)),
        fila('Valor de desafío', (raza) => (raza.Vd === null || raza.Vd === undefined ? '' : textoVd(raza.Vd))),
        fila('Ataque base', (raza) => conSigno(dg(raza)?.Ataque_base)),
        fila('Salvaciones base', (raza) => `Fortaleza ${conSigno(dg(raza)?.Fortaleza)}, Reflejos ${conSigno(dg(raza)?.Reflejos)}, `
            + `Voluntad ${conSigno(dg(raza)?.Voluntad)}`),
        fila('Armadura natural', (raza) => conSigno(raza.Armadura_natural)),
        fila('Espacio / alcance', (raza) => `${textoPies(raza.Espacio) ?? SIN_DATO} / ${textoPies(raza.Alcance) ?? SIN_DATO}`),
        fila('Armas naturales', (raza) => textoDeArmasNaturales(raza.Armas_naturales)),
        fila('Dotes', (raza) => `${toInt(dg(raza)?.Dotes_extra)}`),
    ].filter((f) => f.manual !== f.avanzado || f.detalleManual !== f.detalleAvanzado);
}

/**
 * «Fuerza +8», «Destreza −2»…: lo que suma la tabla 4-2 por el tamaño (`Avance.Caracteristicas`), sin las que son 0. Con
 * `desde` (la raza ya avanzada de la que se parte, en una sesión), solo lo que suma de más.
 */
export function caracteristicasDelAvanceDg(avance: AvanceRaza | null | undefined,
    desde: AvanceRaza | null = null): { nombre: string; valor: string; }[] {
    const suma = (clave: 'Fuerza' | 'Destreza' | 'Constitucion') => toInt(avance?.Caracteristicas?.[clave])
        - (avance ? toInt(desde?.Caracteristicas?.[clave]) : 0);
    return (['Fuerza', 'Destreza', 'Constitucion'] as const)
        .filter((clave) => suma(clave) !== 0)
        .map((clave) => ({ nombre: NOMBRES_CARACTERISTICAS[clave], valor: conSigno(suma(clave)) }));
}

/** «Gana +1 a una característica a los 8 y a los 12 DG.» (`Avance.Mejoras`); `null` si no gana ninguno. */
export function textoMejorasDelAvanceDg(avance: AvanceRaza | null | undefined): string | null {
    const dgs = avance?.Mejoras ?? [];
    return dgs.length > 0 ? `Gana +1 a una característica ${unirLista(dgs.map((d) => `a los ${d}`), 'y')} DG.` : null;
}
