import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { ArmaComoTipo } from 'src/app/interfaces/raza';
import { leerComodin } from './comodin';
import { ClaveEntidadPrerrequisito, clavesDeEntidades } from './identidad-prerrequisitos';
import { idNombre, normalizarTexto, toArray, toInt, toNumber } from './normalizacion';

// Una competencia (con un arma o con un grupo de armas) se compara como cualquier entidad de los prerrequisitos: por su
// clave `{ id, nombre }` (`ClaveEntidadPrerrequisito`).

/** Un arma del catálogo con su tipo (sencilla, marcial, exótica), o un grupo con el tipo de arma que cubre. */
export interface ElementoConTipoArma {
    Id: number;
    Nombre: string;
    Id_tipo_arma?: number | null;
    /**
     * Su tipo alternativo, con el que también se puede usar (`Tipo_arma_alternativo` del arma: la espada bastarda, marcial a dos
     * manos; el arpón, marcial sin sus cualidades especiales; tanda 8s).
     */
    Id_tipo_arma_alternativo?: number | null;
    /** El manejo del arma (ligera, a una mano…) o el de las armas que cubre el grupo («Todas las armas marciales ligeras»). */
    Id_manejo?: number | null;
    /** Los ids de las armas que cuentan como esta (`Equivalentes` del arma; tanda 8g). */
    Equivalentes?: number[];
    /**
     * Los tipos con los que cuenta para quien es de una raza que la trata como de otro tipo, en lugar del suyo
     * (`Armas_como_tipo` de la raza: el urgrosh enano, marcial y no exótico para el enano; tanda 8u). Los pone `conLasDeSuRaza`.
     */
    Tipos_de_su_raza?: number[];
    /** Su grupo con una sola competencia para todas (`Grupo_competencia` del arma: las armas de fuego). */
    Id_grupo_competencia?: number | null;
    /** Si es un arma a distancia (`A_distancia`; el arma cuerpo a cuerpo del aasimar encarnado, tanda 8u). */
    A_distancia?: boolean;
    /** Si se puede lanzar (`Arrojadiza`: la daga, la jabalina; *Desarmar a distancia*, tanda 8v). */
    Arrojadiza?: boolean;
    /** Si no hace tirada de ataque (`Sin_tirada_de_ataque`: el explosionador de arena; tanda 8w, E3 de la revisión del máster). */
    Sin_tirada_de_ataque?: boolean;
}

/**
 * Si con el arma se ataca a distancia: un arma a distancia o una arrojadiza (las armas a distancia incluyen las
 * arrojadizas, MJ, pág. 112; su lista, en la pág. 113) con la que se hace una tirada de ataque (no el explosionador de
 * arena, `Sin_tirada_de_ataque`: un cono con salvación; tanda 8w). El extra de *Desarmar a distancia*
 * (`Extra_arma_a_distancia`; tanda 8v), la misma regla que la API (`tipos_de_arma.ataca_a_distancia`).
 */
export function atacaADistancia(arma: Pick<ElementoConTipoArma, 'A_distancia' | 'Arrojadiza' | 'Sin_tirada_de_ataque'> | null | undefined): boolean {
    return (arma?.A_distancia === true || arma?.Arrojadiza === true) && arma?.Sin_tirada_de_ataque !== true;
}

/**
 * `Armas_como_tipo` de una raza (la API y la caché, con la misma forma: `toArray`), sin las filas sin arma o sin tipo (cada
 * referencia con `idNombre`).
 */
export function leerArmasComoTipo(raw: unknown): ArmaComoTipo[] {
    return toArray(raw)
        .map((item) => ({ Arma: idNombre(item?.Arma), Tipo: idNombre(item?.Tipo) }))
        .filter((item): item is ArmaComoTipo => item.Arma !== null && item.Tipo !== null);
}

/**
 * El catálogo de armas con los tipos que les da la raza del personaje (`Armas_como_tipo`, `Tipos_de_su_raza`; tanda 8u, E3
 * de la revisión del máster de la 8s, como la API en `utils/tipos_de_arma.py`): el enano cuenta el urgrosh enano como
 * marcial en *Competencia con arma marcial* y en «Todas las armas marciales», y no como exótico (en lugar de su tipo; E4 de
 * la revisión del máster de la 8u). Sin ninguna, el mismo catálogo.
 */
export function conLasDeSuRaza(catalogo: readonly ElementoConTipoArma[], armasComoTipo: readonly ArmaComoTipo[] | null | undefined): ElementoConTipoArma[] {
    const porArma = new Map<number, number[]>();
    (armasComoTipo ?? []).forEach((item) => {
        const arma = toInt(item?.Arma?.Id);
        const tipo = toInt(item?.Tipo?.Id);
        if (arma > 0 && tipo > 0)
            porArma.set(arma, [...(porArma.get(arma) ?? []), tipo]);
    });
    if (porArma.size < 1)
        return [...(catalogo ?? [])];
    return (catalogo ?? []).map((arma) => {
        const tipos = porArma.get(toInt(arma?.Id));
        return tipos ? { ...arma, Tipos_de_su_raza: [...(arma.Tipos_de_su_raza ?? []), ...tipos] } : arma;
    });
}

/**
 * Las competencias (o las armas de las dotes) con las de sus armas equivalentes (`Equivalentes`: la katana cuenta como
 * espada bastarda y al revés; tanda 8g): ser competente con una lo es con la otra. Sin repetir las que ya están.
 */
export function conArmasEquivalentes(armas: ClaveEntidadPrerrequisito[], catalogo: ElementoConTipoArma[]): ClaveEntidadPrerrequisito[] {
    return conSusOtrasArmas(armas, catalogo, idsEquivalentes);
}

/**
 * Las competencias con las de su grupo (`Grupo_competencia`: con la pistola, todas las armas de fuego; Guía del Dungeon Master,
 * págs. 145-146), como la API (`tipos_de_arma.de_su_grupo_de_competencia`). Sin repetir las que ya están.
 */
export function conLasDeSuGrupo(armas: ClaveEntidadPrerrequisito[], catalogo: ElementoConTipoArma[]): ClaveEntidadPrerrequisito[] {
    return conSusOtrasArmas(armas, catalogo, idsDeSuGrupo);
}

/** Las `armas` y, detrás y sin repetir, las que `otras` da por cada una, con su nombre del catálogo. */
function conSusOtrasArmas(armas: ClaveEntidadPrerrequisito[], catalogo: ElementoConTipoArma[],
    otras: (idArma: number, catalogo: ElementoConTipoArma[]) => number[]): ClaveEntidadPrerrequisito[] {
    const ids = new Set(armas.map((arma) => toNumber(arma?.id)).filter((id) => id > 0));
    const extra: ClaveEntidadPrerrequisito[] = [];
    armas.forEach((arma) => otras(toNumber(arma?.id), catalogo).forEach((id) => {
        if (ids.has(id))
            return;
        ids.add(id);
        const nombre = `${(catalogo ?? []).find((item) => toNumber(item?.Id) === id)?.Nombre ?? ''}`.trim();
        extra.push({ id, nombre });
    }));
    return [...armas, ...extra];
}

/** Los ids de las otras armas de su grupo con una sola competencia. */
export function idsDeSuGrupo(idArma: number, catalogo: readonly ElementoConTipoArma[]): number[] {
    const grupo = idArma > 0 ? toInt(catalogo.find((arma) => toInt(arma?.Id) === idArma)?.Id_grupo_competencia) : 0;
    return grupo > 0
        ? catalogo.filter((arma) => toInt(arma?.Id_grupo_competencia) === grupo && toInt(arma?.Id) !== idArma).map((arma) => toInt(arma.Id))
        : [];
}

/** Los ids de las armas equivalentes a `idArma` en el catálogo (en los dos sentidos). */
export function idsEquivalentes(idArma: number, catalogo: ElementoConTipoArma[]): number[] {
    if (idArma <= 0)
        return [];
    return [...(equivalentesDelCatalogo(catalogo).get(idArma) ?? [])];
}

/**
 * Las armas equivalentes de cada arma del catálogo, en los dos sentidos y en el orden del catálogo (`Equivalentes`;
 * tanda 8g): la única lectura de las equivalencias en la web (`idsEquivalentes`, `cuentaComoLosTipos`).
 */
function equivalentesDelCatalogo(catalogo: readonly ElementoConTipoArma[]): Map<number, Set<number>> {
    const equivalentes = new Map<number, Set<number>>();
    const enlazar = (a: number, b: number) => {
        if (a <= 0 || b <= 0 || a === b)
            return;
        equivalentes.set(a, (equivalentes.get(a) ?? new Set<number>()).add(b));
        equivalentes.set(b, (equivalentes.get(b) ?? new Set<number>()).add(a));
    };
    (catalogo ?? []).forEach((arma) => (arma?.Equivalentes ?? []).forEach((eq) => enlazar(toInt(arma?.Id), toInt(eq))));
    return equivalentes;
}

/**
 * Las competencias que dan las dotes del personaje (`Competencias_otorgadas`, MJ cap. 5): con Competencia con arma
 * marcial o exótica, el arma elegida como extra (el arma «Elegir» de la dote); con Competencia con arma sencilla, el grupo. Las
 * armaduras y los escudos, igual (Competencia con escudo exótico, el elegido).
 */
export function competenciasDeDotes(dotes: DoteContextual[] | null | undefined): Record<'armas' | 'grupos' | 'armaduras' | 'gruposArmadura', ClaveEntidadPrerrequisito[]> {
    const suyas = { armas: [], grupos: [], armaduras: [], gruposArmadura: [] } as ReturnType<typeof competenciasDeDotes>;
    (dotes ?? []).forEach((item) => {
        const otorgadas = item?.Dote?.Competencias_otorgadas;
        const idExtra = toNumber(item?.Contexto?.Id_extra);
        const extra = `${item?.Contexto?.Extra ?? ''}`.trim();
        const elegido = idExtra > 0 || extra.length > 0 ? [{ id: idExtra > 0 ? idExtra : null, nombre: extra }] : [];
        (otorgadas?.Armas ?? []).forEach((arma) =>
            suyas.armas.push(...(leerComodin(arma?.Arma_comodin) === 'elegir' ? elegido : clavesDeEntidades([arma]))));
        (otorgadas?.Armaduras ?? []).forEach((armadura) =>
            suyas.armaduras.push(...(leerComodin(armadura?.Armadura_comodin) === 'elegir' ? elegido : clavesDeEntidades([armadura]))));
        suyas.grupos.push(...clavesDeEntidades(otorgadas?.Grupos_arma));
        suyas.gruposArmadura.push(...clavesDeEntidades(otorgadas?.Grupos_armadura));
    });
    return suyas;
}

/**
 * Si el arma `idArma` es de alguno de los tipos `tipos` (ids de `tipos_armas`; sin ninguno, sí): cuenta como su tipo,
 * como su `Tipo_arma_alternativo` (la espada bastarda y el hacha de guerra enana, marciales a dos manos, MJ, págs.
 * 118-119; las exóticas primitivas de *Escarcha ardiente*, pág. 76) y como los de sus armas equivalentes (la katana, como la
 * espada bastarda) y, con `conLasDeSuRaza`, los que le da la raza del personaje (el urgrosh enano del enano; tanda 8u). La
 * regla del extra de las dotes con `Tipos_arma_del_extra` (*Competencia con arma marcial*,
 * *Competencia con arma exótica*) y de los grupos de un tipo (`armasDeGrupos`; tanda 8s), la misma que la API
 * (`utils/tipos_de_arma.py`). Un arma que no está en el catálogo, no.
 */
export function armaDeLosTipos(idArma: number, tipos: readonly number[], catalogo: readonly ElementoConTipoArma[]): boolean {
    return cuentaComoLosTipos(catalogo)(idArma, tipos);
}

/** `armaDeLosTipos` con el catálogo leído una vez, para mirar muchas armas del mismo catálogo. */
export function cuentaComoLosTipos(catalogo: readonly ElementoConTipoArma[]): (idArma: number, tipos: readonly number[]) => boolean {
    const porId = new Map<number, ElementoConTipoArma>();
    (catalogo ?? []).forEach((arma) => {
        const id = toInt(arma?.Id);
        if (id > 0)
            porId.set(id, arma);
    });
    const equivalentes = equivalentesDelCatalogo(catalogo);
    return (idArma, tipos) => {
        const buscados = new Set((tipos ?? []).map((tipo) => toInt(tipo)).filter((tipo) => tipo > 0));
        if (buscados.size < 1)
            return true;
        const id = toInt(idArma);
        return [id, ...(equivalentes.get(id) ?? [])].some((otro) => {
            const arma = porId.get(otro);
            // La raza la trata como de otro tipo en lugar del suyo (E4 de la revisión del máster de la 8u, como la API).
            const deSuRaza = arma?.Tipos_de_su_raza ?? [];
            return !!arma && [...(deSuRaza.length > 0 ? [] : [arma.Id_tipo_arma]), arma.Id_tipo_arma_alternativo, ...deSuRaza]
                .some((tipo) => buscados.has(toInt(tipo)));
        });
    };
}

/**
 * Las armas con las que se es competente por los grupos («Todas las armas marciales»): cada grupo cubre un tipo de arma
 * (`Tipo_arma` del grupo, en los datos) y da competencia con todas las armas que cuentan como de ese tipo
 * (`armaDeLosTipos`: las de su tipo, las de su tipo alternativo, como la espada bastarda, y las equivalentes de esas,
 * como la katana; E1 de la revisión del máster de la 8s, como la API); el que tiene manejo, solo las
 * de ese manejo. Un grupo sin tipo (las armas naturales propias) no
 * da ninguna arma del catálogo.
 */
export function armasDeGrupos(
    grupos: ClaveEntidadPrerrequisito[],
    catalogoGrupos: ElementoConTipoArma[],
    catalogoArmas: ElementoConTipoArma[]
): ClaveEntidadPrerrequisito[] {
    // De cada tipo, los manejos que cubren sus grupos; `0`, todos.
    const manejosPorTipo = new Map<number, Set<number>>();
    grupos.forEach((grupo) => {
        const id = toNumber(grupo?.id);
        const nombre = normalizarTexto(grupo?.nombre ?? '');
        const encontrado = (catalogoGrupos ?? []).find((item) =>
            (id > 0 && toNumber(item?.Id) === id) || (id <= 0 && nombre.length > 0 && normalizarTexto(item?.Nombre ?? '') === nombre));
        const tipo = toNumber(encontrado?.Id_tipo_arma);
        if (tipo > 0)
            manejosPorTipo.set(tipo, (manejosPorTipo.get(tipo) ?? new Set<number>()).add(toInt(encontrado?.Id_manejo)));
    });
    if (manejosPorTipo.size < 1)
        return [];
    const cuenta = cuentaComoLosTipos(catalogoArmas);
    return (catalogoArmas ?? [])
        .filter((arma) => toNumber(arma?.Id) > 0 && [...manejosPorTipo].some(([tipo, manejos]) =>
            (manejos.has(0) || manejos.has(toInt(arma.Id_manejo))) && cuenta(toNumber(arma.Id), [tipo])))
        .map((arma) => ({ id: toNumber(arma.Id), nombre: `${arma?.Nombre ?? ''}`.trim() }));
}
