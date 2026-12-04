import { Dote, DoteExtraItem } from 'src/app/interfaces/dote';
import { familiaDeExtraDeCriatura } from './dote-extras-de-criatura';
import { toBoolean, toInt } from './normalizacion';

/*
 * Si una dote admite extra y de qué familia, por sus banderas `Extras_soportados` (contrato: `docs/publica/endpoints/
 * catalogos.md`): arma, armadura (armaduras, escudos o las dos; sin las dos banderas nuevas, `Extra_armadura`), escuela,
 * habilidad, chakra y fusión (Magic of Incarnum) y las de criatura (`familiaDeExtraDeCriatura`). Un solo sitio para la
 * creación, el formulario de dotes y los detalles.
 */

type DoteConExtras = Pick<Dote, 'Extras_soportados'> | null | undefined;

/** Si la dote se elige con una armadura (no un escudo). */
export function doteSoportaArmaduras(dote: DoteConExtras): boolean {
    return toBoolean(dote?.Extras_soportados?.Extra_armadura_armaduras ?? dote?.Extras_soportados?.Extra_armadura);
}

/** Si la dote se elige con un escudo. */
export function doteSoportaEscudos(dote: DoteConExtras): boolean {
    return toBoolean(dote?.Extras_soportados?.Extra_armadura_escudos ?? dote?.Extras_soportados?.Extra_armadura);
}

/**
 * Si la dote admite algún extra. `incarnum: false` deja fuera el chakra y la fusión: el formulario de dotes no los ofrece
 * en el extra de una dote pedida como prerrequisito (no carga esos catálogos), así que esa dote se pide sin extra.
 */
export function doteAdmiteExtra(dote: DoteConExtras, { incarnum = true }: { incarnum?: boolean; } = {}): boolean {
    const soportados = dote?.Extras_soportados;
    return toBoolean(soportados?.Extra_arma)
        || doteSoportaArmaduras(dote)
        || doteSoportaEscudos(dote)
        || toBoolean(soportados?.Extra_escuela)
        || toBoolean(soportados?.Extra_habilidad)
        || (incarnum && (toBoolean(soportados?.Extra_chakra) || toBoolean(soportados?.Extra_fusion)))
        || familiaDeExtraDeCriatura(dote as Dote) !== null;
}

/** Las armaduras o los escudos de la lista que admite la dote (las dos cosas, solo escudos, solo armaduras o nada). */
export function armadurasQueAdmiteLaDote<T>(dote: DoteConExtras, extras: readonly T[], esEscudo: (extra: T) => boolean): T[] {
    const armaduras = doteSoportaArmaduras(dote);
    const escudos = doteSoportaEscudos(dote);
    if (armaduras && escudos)
        return [...extras];
    if (escudos)
        return extras.filter((extra) => esEscudo(extra));
    if (armaduras)
        return extras.filter((extra) => !esEscudo(extra));
    return [];
}

type OpcionDeExtra = { Id: number; Nombre: string; };

/** Los catálogos de los que se elige el extra de una dote que se elige de todo un catálogo (`opcionesDeExtraDeDote`). */
export interface CatalogosDeExtrasDeDote {
    armas: readonly OpcionDeExtra[];
    armaduras: readonly (OpcionDeExtra & { Es_escudo: boolean; })[];
    escuelas: readonly OpcionDeExtra[];
    habilidades: readonly OpcionDeExtra[];
}

/**
 * Los extras que se le pueden fijar a una dote fuera de una criatura (la dote que da una clase en un nivel): por cada
 * familia que admite, los que lista (`Extras_disponibles`, sin el comodín «Elegir») o, si se elige de todo su catálogo
 * (`Extras_de_todo_el_catalogo`, o no lista ninguno), los de ese catálogo; las armaduras o los escudos, según su bandera.
 * El id es el que guarda la API (`clases_dotes.id_extra`; `ClaseDoteNivel` en `catalogos.md`) y comprueba al guardar
 * (`400 extra_de_dote_no_valido`). Los chakras y las fusiones, solo los que lista; los de criatura, ninguno (los elige la
 * criatura que los tiene).
 */
export function opcionesDeExtraDeDote(
    dote: Pick<Dote, 'Extras_soportados' | 'Extras_disponibles' | 'Extras_de_todo_el_catalogo'> | null | undefined,
    catalogos: CatalogosDeExtrasDeDote,
): OpcionDeExtra[] {
    if (!dote)
        return [];
    const soportados = dote.Extras_soportados;
    const disponibles = dote.Extras_disponibles;
    const deTodo = dote.Extras_de_todo_el_catalogo;
    const propios = (items: DoteExtraItem[] | undefined): OpcionDeExtra[] => (items ?? [])
        .map((item) => ({ Id: toInt(item?.Id), Nombre: `${item?.Nombre ?? ''}`.trim() }))
        .filter((item) => item.Id > 0 && item.Nombre.length > 0);
    const opciones: OpcionDeExtra[] = [];
    const anadir = (soporta: boolean, lista: OpcionDeExtra[], todoElCatalogo: boolean | undefined, catalogo: () => readonly OpcionDeExtra[]) => {
        if (soporta)
            opciones.push(...(todoElCatalogo === true || lista.length < 1 ? catalogo() : lista));
    };
    anadir(toBoolean(soportados?.Extra_arma), propios(disponibles?.Armas), deTodo?.Armas, () => catalogos.armas);
    anadir(doteSoportaArmaduras(dote) || doteSoportaEscudos(dote), propios(disponibles?.Armaduras), deTodo?.Armaduras,
        () => armadurasQueAdmiteLaDote(dote, catalogos.armaduras, (armadura) => armadura.Es_escudo));
    anadir(toBoolean(soportados?.Extra_escuela), propios(disponibles?.Escuelas), deTodo?.Escuelas, () => catalogos.escuelas);
    anadir(toBoolean(soportados?.Extra_habilidad), propios(disponibles?.Habilidades), deTodo?.Habilidades, () => catalogos.habilidades);
    if (toBoolean(soportados?.Extra_chakra))
        opciones.push(...propios(disponibles?.Chakras));
    if (toBoolean(soportados?.Extra_fusion))
        opciones.push(...propios(disponibles?.Fusiones));
    const vistos = new Set<number>();
    return opciones
        .filter((opcion) => opcion.Id > 0 && !vistos.has(opcion.Id) && (vistos.add(opcion.Id), true))
        .map((opcion) => ({ Id: opcion.Id, Nombre: opcion.Nombre }));
}
