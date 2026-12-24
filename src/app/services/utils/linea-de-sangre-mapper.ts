import {
    EleccionDeRasgoPendiente, FuerzaDeLinea, LineaDeSangreCatalogo, LineaDeSangreFicha, LineaDeSangreRasgo,
} from 'src/app/interfaces/linea-de-sangre';
import { idNombre, toArray, toBoolean, toInt, toNullableText, toText } from 'src/app/services/utils/normalizacion';

/** Las respuestas de la API sobre las líneas de sangre (`docs/publica/LINEAS_DE_SANGRE_FRONT.md`), en sus interfaces. */

const FUERZAS: FuerzaDeLinea[] = ['menor', 'intermedia', 'mayor'];

function fuerza(raw: unknown): FuerzaDeLinea {
    return FUERZAS.find((f) => f === raw) ?? 'menor';
}

/** `Linea_de_sangre` de un rasgo; `null` si no es una línea (o en datos de antes). */
export function normalizarLineaDeSangre(raw: any): LineaDeSangreRasgo | null {
    const clase = idNombre(raw?.Clase);
    if (!raw || typeof raw !== 'object' || !clase)
        return null;
    return {
        Origen: toText(raw.Origen).trim(),
        Fuerza: fuerza(raw.Fuerza),
        Clase: clase,
        Plazos: toArray(raw.Plazos).map((plazo) => toInt(plazo)).filter((plazo) => plazo > 0),
        Manual: idNombre(raw.Manual),
        Pagina: toInt(raw.Pagina),
    };
}

/** `GET /lineas-de-sangre`. */
export function normalizarCatalogoDeLineas(raw: unknown): LineaDeSangreCatalogo[] {
    return toArray<any>(raw).flatMap((item) => {
        const linea = normalizarLineaDeSangre(item);
        return !linea || toInt(item?.Id) <= 0 ? [] : [{
            ...linea,
            Id: toInt(item.Id),
            Nombre: toText(item.Nombre).trim(),
            Descripcion: toText(item.Descripcion).trim(),
            Oficial: toBoolean(item.Oficial, true),
            Rasgos: toArray<any>(item.Rasgos).map((fila) => ({
                Nivel: toInt(fila?.Nivel),
                Rasgos: toArray<any>(fila?.Rasgos).map((rasgo) => ({
                    Id: toInt(rasgo?.Id),
                    Nombre: toText(rasgo?.Nombre).trim(),
                    Sustituye: idNombre(rasgo?.Sustituye),
                    Alternativa: toInt(rasgo?.Alternativa) || null,
                    Condicion: toNullableText(rasgo?.Condicion),
                })),
            })),
        }];
    });
}

/** `lineaDeSangre` de la ficha. */
export function normalizarLineaDeLaFicha(raw: any): LineaDeSangreFicha | null {
    if (!raw || typeof raw !== 'object' || toInt(raw.id) <= 0)
        return null;
    return {
        id: toInt(raw.id),
        nombre: toText(raw.nombre).trim(),
        origen: toText(raw.origen).trim(),
        fuerza: fuerza(raw.fuerza),
        clase: { id: toInt(raw.clase?.id), nombre: toText(raw.clase?.nombre).trim() },
        niveles: toInt(raw.niveles),
        nivelesMaximos: toInt(raw.nivelesMaximos),
        nivel: toInt(raw.nivel),
        alcance: toInt(raw.alcance),
        proximoPlazo: toInt(raw.proximoPlazo) || null,
        fueraDePlazo: toBoolean(raw.fueraDePlazo),
        penalizacionPx: toInt(raw.penalizacionPx),
    };
}

/** `eleccionesDeRasgosPendientes` de la ficha. */
export function normalizarEleccionesDeRasgos(raw: unknown): EleccionDeRasgoPendiente[] {
    return toArray<any>(raw).flatMap((item) => {
        const racial = idNombre(item?.Racial);
        const opciones = toArray<any>(item?.Opciones)
            .map((o) => ({ Id: toInt(o?.Id), Nombre: toText(o?.Nombre).trim(), Condicion: toNullableText(o?.Condicion) }))
            .filter((o) => o.Id > 0);
        return !racial || opciones.length < 1 ? [] : [{
            Alternativa: toInt(item.Alternativa),
            Racial: racial,
            Desde: toInt(item.Desde),
            Medida: item.Medida === 'linea' ? 'linea' as const : item.Medida === 'nivel' ? 'nivel' as const : 'dg' as const,
            Opciones: opciones,
        }];
    });
}
