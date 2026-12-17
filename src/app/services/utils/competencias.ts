import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Competencias } from 'src/app/interfaces/genericas';
import { ArmaComoTipo } from 'src/app/interfaces/raza';
import { ClaveEntidadPrerrequisito, clavesDeEntidades } from './identidad-prerrequisitos';
import { FiltroIdNombres, idNombres, toInt } from './normalizacion';
import { tieneTextoVisible } from './texto-visible';

/**
 * Las competencias de una raza o una aptitud (`Competencias`: `{ Armas, Armaduras, Grupos_arma, Grupos_armadura }`) de la
 * API o de la caché, donde una lista vacía no está: la única lectura de ese objeto. `filtro`, el de `idNombres` (la raza,
 * `conIdONombre`).
 */
export function leerCompetencias(raw: any, filtro: FiltroIdNombres = 'conId'): Competencias {
    return {
        Armas: idNombres(raw?.Armas, { filtro }),
        Armaduras: idNombres(raw?.Armaduras, { filtro }),
        Grupos_arma: idNombres(raw?.Grupos_arma, { filtro }),
        Grupos_armadura: idNombres(raw?.Grupos_armadura, { filtro }),
    };
}

/** Las competencias de las aptitudes que tiene, por tipo, como las de una clase o una raza (`Competencias`). */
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

/**
 * Las competencias de una raza o una aptitud (`Competencias`) por tipo, para la tabla de su detalle: «Armas», «Grupos de
 * armas», «Armaduras y escudos» y «Grupos de armaduras», cada uno con sus nombres; los tipos sin ninguno, fuera.
 */
export function filasDeCompetencias(competencias: Partial<Competencias> | null | undefined): Array<{ tipo: string; nombres: string; }> {
    return ([['Armas', competencias?.Armas], ['Grupos de armas', competencias?.Grupos_arma],
        ['Armaduras y escudos', competencias?.Armaduras], ['Grupos de armaduras', competencias?.Grupos_armadura]] as const)
        .map(([tipo, lista]) => ({ tipo, nombres: (lista ?? []).map((item) => item.Nombre).filter((nombre) => tieneTextoVisible(nombre)).join(', ') }))
        .filter((fila) => fila.nombres.length > 0);
}

/** «marciales», «sencillas», «exóticas»: el tipo de arma en plural y en minúscula. */
function tipoEnPlural(tipo: string): string {
    const texto = tipo.trim().toLocaleLowerCase('es');
    return /[aeiouáéó]$/.test(texto) ? `${texto}s` : `${texto}es`;
}

/**
 * La familiaridad con armas de una raza (`Armas_como_tipo`; tanda 8v), por tipo: «urgrosh enano y hacha de guerra enana,
 * como marciales». Con varios tipos, una parte por tipo separada con «;». Sin ninguna, vacío.
 */
export function textoDeArmasComoTipo(armas: readonly ArmaComoTipo[] | null | undefined): string {
    const porTipo = new Map<string, string[]>();
    (armas ?? []).forEach((item) => {
        const arma = `${item?.Arma?.Nombre ?? ''}`.trim();
        const tipo = `${item?.Tipo?.Nombre ?? ''}`.trim();
        if (arma.length > 0 && tipo.length > 0)
            porTipo.set(tipo, [...(porTipo.get(tipo) ?? []), arma.toLocaleLowerCase('es')]);
    });
    return Array.from(porTipo, ([tipo, nombres]) => `${unirLista(nombres, 'y')}, como ${tipoEnPlural(tipo)}`).join('; ');
}
