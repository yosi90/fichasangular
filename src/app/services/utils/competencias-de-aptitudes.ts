import { ClaveEntidadPrerrequisito, clavesDeEntidades } from './identidad-prerrequisitos';
import { toInt } from './normalizacion';

/** Las competencias de las aptitudes que tiene, por tipo, como las de una clase o una raza (`ClaseCompetencias`). */
export interface CompetenciasDeAptitudes {
    Armas: ClaveEntidadPrerrequisito[];
    Armaduras: ClaveEntidadPrerrequisito[];
    Grupos_arma: ClaveEntidadPrerrequisito[];
    Grupos_armadura: ClaveEntidadPrerrequisito[];
}

/**
 * Las competencias que dan las aptitudes que tiene el personaje (`Competencias` del especial: la *Senda de la hoja* del
 * pirata, «Todas las armas marciales»; cachés `especiales` 21 y `clases` 57, tanda 8s, E5 de la revisión del máster de
 * la 8r). `especiales`, los objetos `Especial` de donde salen (los de los niveles de sus clases y de sus sustituciones);
 * `idsQueTiene`, los ids de las que tiene. Cada una cuenta una vez; en la RTDB, una lista vacía no está. La misma lectura
 * que la API (`utils/competencias_con_armas.py`).
 */
export function competenciasDeAptitudes(
    especiales: Iterable<Record<string, any> | null | undefined>,
    idsQueTiene: ReadonlySet<number>,
): CompetenciasDeAptitudes {
    const salida: CompetenciasDeAptitudes = { Armas: [], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] };
    const vistas = new Set<number>();
    for (const especial of especiales) {
        const id = toInt(especial?.['Id']);
        if (id <= 0 || !idsQueTiene.has(id) || vistas.has(id))
            continue;
        vistas.add(id);
        const competencias = especial?.['Competencias'];
        (Object.keys(salida) as (keyof CompetenciasDeAptitudes)[])
            .forEach((tipo) => salida[tipo].push(...clavesDeEntidades(competencias?.[tipo])));
    }
    return salida;
}
