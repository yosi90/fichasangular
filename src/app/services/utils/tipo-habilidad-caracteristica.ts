import { Caracteristica } from 'src/app/interfaces/caracteristica';
import { TipoCriatura, TipoHabilidadCaracteristica } from 'src/app/interfaces/tipo_criatura';
import { caracteristicaPorId } from 'src/app/services/utils/caracteristicas';
import { toArray, toInt, toText } from 'src/app/services/utils/normalizacion';

// La característica que un tipo de criatura cambia a una habilidad (`Habilidades_caracteristica` del tipo, contrato
// `TipoHabilidadCaracteristica`): los muertos vivientes usan el Carisma en Concentración (Manual de monstruos, pág. 317;
// N1 del dictamen de la fase 1). Sale de los datos del tipo, nunca del nombre del tipo ni de la habilidad. La API aplica
// la misma regla en la ficha guardada (`personaje_ficha.SQL_CARACTERISTICA_DE_LA_HABILIDAD`).

/** La lista del contrato (`hc` de la API o `Habilidades_caracteristica` de la caché), sin las filas que no sirven. */
export function normalizarHabilidadesCaracteristica(raw: unknown): TipoHabilidadCaracteristica[] {
    return toArray(raw)
        .map((fila: any) => ({
            Id_habilidad: toInt(fila?.Id_habilidad),
            Habilidad: toText(fila?.Habilidad),
            Id_caracteristica: toInt(fila?.Id_caracteristica),
            Caracteristica: toText(fila?.Caracteristica),
        }))
        .filter((fila) => fila.Id_habilidad > 0 && caracteristicaPorId(fila.Id_caracteristica) !== null);
}

/**
 * La característica que el tipo `tipo` da a la habilidad del catálogo `idHabilidad`, o `null` si no se la cambia (y vale
 * la de la habilidad). Solo para las habilidades del catálogo: las personalizadas tienen otros ids.
 */
export function caracteristicaDeHabilidadPorTipo(
    tipo: Pick<TipoCriatura, 'Habilidades_caracteristica'> | null | undefined,
    idHabilidad: number,
): Caracteristica | null {
    const fila = (tipo?.Habilidades_caracteristica ?? []).find((h) => toInt(h?.Id_habilidad) === toInt(idHabilidad));
    return fila ? caracteristicaPorId(toInt(fila.Id_caracteristica)) : null;
}
