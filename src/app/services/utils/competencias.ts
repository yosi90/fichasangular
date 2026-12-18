import { conjuncionAnte } from 'src/app/components/detalles/ficha/ficha';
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
 * Una competencia en el lateral «Competencias» de un detalle (lienzo «Rol: competencias comunes», D1): su nombre, su id si
 * lleva a su detalle (un arma o una armadura; un grupo, no) y, en la clase, sus extras y su detalle.
 */
export interface CompetenciaDeFicha {
    nombre: string;
    id: number | null;
    extras: string[];
    detalle: string;
}

/** El lateral «Competencias» de una clase, una raza o una aptitud: los grupos primero, como texto, y luego las piezas. */
export interface CompetenciasDeFicha {
    armas: CompetenciaDeFicha[];
    armaduras: CompetenciaDeFicha[];
}

/** Un trozo de una frase con enlaces: el texto y, si lleva a un arma, su id. */
export interface FragmentoDeTexto {
    texto: string;
    idArma?: number;
}

function competenciaDeFicha(item: { Id?: unknown; Nombre?: unknown; } | null | undefined, conEnlace: boolean): CompetenciaDeFicha {
    const id = toInt(item?.Id);
    return { nombre: `${item?.Nombre ?? ''}`.trim(), id: conEnlace && id > 0 ? id : null, extras: [], detalle: '' };
}

/** Las de una lista de la lectura, por su nombre (sin nombre, fuera); `conEnlace`, las piezas (un grupo no lleva a nada). */
function listaDeCompetencias(items: readonly any[], conEnlace: boolean): CompetenciaDeFicha[] {
    return items.map((item) => competenciaDeFicha(item, conEnlace)).filter((item) => tieneTextoVisible(item.nombre));
}

/**
 * Las competencias de una clase, una raza o una aptitud (`Competencias`) para el lateral de su detalle (D1): en «Armas», los
 * grupos de armas y después las armas, con su enlace; en «Armaduras y escudos», igual. `leer`, cómo se lee cada lista (la
 * clase, con sus extras y su detalle); por defecto, por su nombre.
 */
export function competenciasDeFicha(
    competencias: { [K in keyof Competencias]?: readonly any[] | null } | null | undefined,
    leer: (items: readonly any[], conEnlace: boolean) => CompetenciaDeFicha[] = listaDeCompetencias,
): CompetenciasDeFicha {
    const lista = (items: readonly any[] | null | undefined, conEnlace: boolean) => leer(items ?? [], conEnlace);
    return {
        armas: [...lista(competencias?.Grupos_arma, false), ...lista(competencias?.Armas, true)],
        armaduras: [...lista(competencias?.Grupos_armadura, false), ...lista(competencias?.Armaduras, true)],
    };
}

/** Si el lateral tiene algo que enseñar (también la familiaridad de la raza). */
export function hayCompetenciasDeFicha(competencias: CompetenciasDeFicha, familiaridad: readonly FragmentoDeTexto[][] = []): boolean {
    return competencias.armas.length > 0 || competencias.armaduras.length > 0 || familiaridad.length > 0;
}

/** «marciales», «sencillas», «exóticas»: el tipo de arma en plural y en minúscula. */
function tipoEnPlural(tipo: string): string {
    const texto = tipo.trim().toLocaleLowerCase('es');
    return /[aeiouáéó]$/.test(texto) ? `${texto}s` : `${texto}es`;
}

/**
 * La familiaridad con armas de una raza (`Armas_como_tipo`; tanda 8v), una frase por tipo y cada arma con su enlace
 * (lienzo de 2026-12, D1): «Urgrosh enano y hacha de guerra enana, como marciales.». Sin ninguna, ninguna frase.
 */
export function textoDeArmasComoTipo(armas: readonly ArmaComoTipo[] | null | undefined): FragmentoDeTexto[][] {
    const porTipo = new Map<string, Array<{ nombre: string; id: number; }>>();
    (armas ?? []).forEach((item) => {
        const nombre = `${item?.Arma?.Nombre ?? ''}`.trim();
        const tipo = `${item?.Tipo?.Nombre ?? ''}`.trim();
        if (nombre.length > 0 && tipo.length > 0)
            porTipo.set(tipo, [...(porTipo.get(tipo) ?? []), { nombre, id: toInt(item?.Arma?.Id) }]);
    });
    return Array.from(porTipo, ([tipo, armasDelTipo]) => {
        const frase: FragmentoDeTexto[] = [];
        armasDelTipo.forEach((arma, i) => {
            const minuscula = arma.nombre.toLocaleLowerCase('es');
            const texto = i === 0 ? minuscula.charAt(0).toLocaleUpperCase('es') + minuscula.slice(1) : minuscula;
            if (i > 0)
                frase.push({ texto: i === armasDelTipo.length - 1 ? ` ${conjuncionAnte(minuscula, 'y')} ` : ', ' });
            frase.push(arma.id > 0 ? { texto, idArma: arma.id } : { texto });
        });
        frase.push({ texto: `, como ${tipoEnPlural(tipo)}.` });
        return frase;
    });
}
