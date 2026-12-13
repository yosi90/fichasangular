import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { leerComodin } from './comodin';
import { ClaveEntidadPrerrequisito, clavesDeEntidades } from './identidad-prerrequisitos';
import { normalizarTexto, toNumber } from './normalizacion';

// Una competencia (con un arma o con un grupo de armas) se compara como cualquier entidad de los prerrequisitos: por su
// clave `{ id, nombre }` (`ClaveEntidadPrerrequisito`).

/** Un arma del catálogo con su tipo (sencilla, marcial, exótica), o un grupo con el tipo de arma que cubre. */
export interface ElementoConTipoArma {
    Id: number;
    Nombre: string;
    Id_tipo_arma?: number | null;
    /** El tipo con el que cuenta también a dos manos (`Tipo_arma_a_dos_manos` del arma: la espada bastarda, marcial; tanda 8s). */
    Id_tipo_arma_a_dos_manos?: number | null;
    /** Los ids de las armas que cuentan como esta (`Equivalentes` del arma; tanda 8g). */
    Equivalentes?: number[];
}

/**
 * Las competencias (o las armas de las dotes) con las de sus armas equivalentes (`Equivalentes`: la katana cuenta como
 * espada bastarda y al revés; tanda 8g): ser competente con una lo es con la otra. Sin repetir las que ya están.
 */
export function conArmasEquivalentes(armas: ClaveEntidadPrerrequisito[], catalogo: ElementoConTipoArma[]): ClaveEntidadPrerrequisito[] {
    const ids = new Set(armas.map((arma) => toNumber(arma?.id)).filter((id) => id > 0));
    const extra: ClaveEntidadPrerrequisito[] = [];
    armas.forEach((arma) => idsEquivalentes(toNumber(arma?.id), catalogo).forEach((id) => {
        if (ids.has(id))
            return;
        ids.add(id);
        const nombre = `${(catalogo ?? []).find((item) => toNumber(item?.Id) === id)?.Nombre ?? ''}`.trim();
        extra.push({ id, nombre });
    }));
    return [...armas, ...extra];
}

/** Los ids de las armas equivalentes a `idArma` en el catálogo (en los dos sentidos). */
export function idsEquivalentes(idArma: number, catalogo: ElementoConTipoArma[]): number[] {
    if (idArma <= 0)
        return [];
    const ids = new Set<number>();
    (catalogo ?? []).forEach((item) => {
        const id = toNumber(item?.Id);
        if (id === idArma)
            (item.Equivalentes ?? []).forEach((eq) => ids.add(toNumber(eq)));
        else if ((item.Equivalentes ?? []).some((eq) => toNumber(eq) === idArma))
            ids.add(id);
    });
    ids.delete(idArma);
    ids.delete(0);
    return [...ids];
}

/**
 * Las competencias que dan las dotes del personaje (`Competencias_otorgadas`, MJ cap. 5): con Competencia con arma
 * marcial o exótica, el arma elegida como extra (el arma «Elegir» de la dote); con Competencia con arma sencilla, el grupo.
 */
export function competenciasDeDotes(dotes: DoteContextual[] | null | undefined): { armas: ClaveEntidadPrerrequisito[]; grupos: ClaveEntidadPrerrequisito[]; } {
    const armas: ClaveEntidadPrerrequisito[] = [];
    const grupos: ClaveEntidadPrerrequisito[] = [];
    (dotes ?? []).forEach((item) => {
        const otorgadas = item?.Dote?.Competencias_otorgadas;
        (otorgadas?.Armas ?? []).forEach((arma) => {
            if (leerComodin(arma?.Arma_comodin) === 'elegir') {
                const idExtra = toNumber(item?.Contexto?.Id_extra);
                const extra = `${item?.Contexto?.Extra ?? ''}`.trim();
                if (idExtra > 0 || extra.length > 0)
                    armas.push({ id: idExtra > 0 ? idExtra : null, nombre: extra });
                return;
            }
            armas.push(...clavesDeEntidades([arma]));
        });
        grupos.push(...clavesDeEntidades(otorgadas?.Grupos_arma));
    });
    return { armas, grupos };
}

/**
 * Las armas con las que se es competente por los grupos («Todas las armas marciales»): cada grupo cubre un tipo de arma
 * (`Tipo_arma` del grupo, en los datos) y da competencia con todas las armas de ese tipo. Un grupo sin tipo (las armas
 * naturales propias) no da ninguna arma del catálogo.
 */
export function armasDeGrupos(
    grupos: ClaveEntidadPrerrequisito[],
    catalogoGrupos: ElementoConTipoArma[],
    catalogoArmas: ElementoConTipoArma[]
): ClaveEntidadPrerrequisito[] {
    const tipos = new Set<number>();
    grupos.forEach((grupo) => {
        const id = toNumber(grupo?.id);
        const nombre = normalizarTexto(grupo?.nombre ?? '');
        const encontrado = (catalogoGrupos ?? []).find((item) =>
            (id > 0 && toNumber(item?.Id) === id) || (id <= 0 && nombre.length > 0 && normalizarTexto(item?.Nombre ?? '') === nombre));
        const tipo = toNumber(encontrado?.Id_tipo_arma);
        if (tipo > 0)
            tipos.add(tipo);
    });
    if (tipos.size < 1)
        return [];
    return (catalogoArmas ?? [])
        .filter((arma) => toNumber(arma?.Id) > 0 && tipos.has(toNumber(arma?.Id_tipo_arma)))
        .map((arma) => ({ id: toNumber(arma.Id), nombre: `${arma?.Nombre ?? ''}`.trim() }));
}
