import { RacialDetalle } from 'src/app/interfaces/racial';
import { Plantilla, PlantillaRacialContextual } from 'src/app/interfaces/plantilla';
import { toInt, toNumber } from 'src/app/services/utils/normalizacion';
import {
    GrupoRacialesOpcionales, SeleccionRacialesOpcionales, agruparRacialesPorOpcional, getClaveSeleccionRacial, resolverRacialesFinales,
} from 'src/app/services/utils/racial-opcionales';

/*
 * Los rasgos a elegir de una plantilla (`Raciales[].Opcional` y `Grupos_raciales`; API 1.80.0), con las reglas de los de una
 * raza (`racial-opcionales.ts`): la variedad de dragón del semidragón, de la que salen su aliento y su inmunidad. Se eligen
 * al tomar la plantilla: el motor se queda con una copia que solo da los elegidos, y la ficha los guarda como los demás.
 */

const seElige = (item: PlantillaRacialContextual): boolean => toInt(item?.Opcional) > 0;

/** Los rasgos a elegir de la plantilla con su grupo, como los lleva una raza. */
function rasgosAElegir(plantilla: Plantilla): RacialDetalle[] {
    return (plantilla?.Raciales ?? []).filter(seElige).map((item) => ({ ...item.Racial, Opcional: toInt(item.Opcional) }) as RacialDetalle);
}

export function gruposDeLaPlantilla(plantilla: Plantilla): GrupoRacialesOpcionales[] {
    return agruparRacialesPorOpcional(rasgosAElegir(plantilla), plantilla?.Grupos_raciales).grupos;
}

function conSoloEstos(plantilla: Plantilla, vale: (racial: RacialDetalle) => boolean): Plantilla {
    if (!(plantilla?.Raciales ?? []).some(seElige))
        return plantilla;
    return { ...plantilla, Raciales: plantilla.Raciales.filter((item) => !seElige(item) || vale(item.Racial)), Grupos_raciales: [] };
}

/** La plantilla solo con los rasgos elegidos (y los que da siempre); `null` si falta algo por elegir. */
export function plantillaConSusElecciones(plantilla: Plantilla, seleccion: SeleccionRacialesOpcionales | null): Plantilla | null {
    const finales = resolverRacialesFinales(rasgosAElegir(plantilla), seleccion, plantilla?.Grupos_raciales);
    if (!finales)
        return null;
    const elegidos = new Set(finales.map(getClaveSeleccionRacial));
    return conSoloEstos(plantilla, (racial) => elegidos.has(getClaveSeleccionRacial(racial)));
}

/** La plantilla de una ficha guardada: de los rasgos a elegir, los que el personaje tiene. */
export function plantillaConLoQueTiene(plantilla: Plantilla, raciales: readonly { Id?: unknown; }[] | null | undefined): Plantilla {
    const tiene = new Set((raciales ?? []).map((racial) => toNumber(racial?.Id)).filter((id) => id > 0));
    return conSoloEstos(plantilla, (racial) => tiene.has(toNumber(racial?.Id)));
}
