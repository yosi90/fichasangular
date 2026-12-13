import { Dote, DoteExtraItem } from 'src/app/interfaces/dote';
import { ElementoConTipoArma, idsEquivalentes } from './competencias-armas';
import { familiaDeExtraDeCriatura } from './dote-extras-de-criatura';
import { FAMILIAS_DE_EXTRA, tieneLaFamilia } from './familias-de-extra';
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
    return doteSoportaArmaduras(dote)
        || doteSoportaEscudos(dote)
        || FAMILIAS_DE_EXTRA.some((familia) => !familia.deCriatura && (incarnum || !familia.incarnum) && tieneLaFamilia(soportados, familia))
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

/**
 * Si el arma `idArma` es de alguno de los tipos `tipos` (ids de `tipos_armas`; sin ninguno, sí): cuenta como su tipo,
 * como su `Tipo_arma_a_dos_manos` (la espada bastarda y el hacha de guerra enana, marciales a dos manos; MJ, págs.
 * 118-119) y como los de sus armas equivalentes (la katana, como la espada bastarda). La regla del extra de las dotes con
 * `Tipos_arma_del_extra` (*Competencia con arma marcial*, *Competencia con arma exótica*; tanda 8s), la misma que la API
 * (`utils/tipos_de_arma.py`). Un arma que no está en el catálogo, no.
 */
export function armaDeLosTipos(idArma: number, tipos: readonly number[], catalogo: readonly ElementoConTipoArma[]): boolean {
    const buscados = new Set((tipos ?? []).map((tipo) => toInt(tipo)).filter((tipo) => tipo > 0));
    if (buscados.size < 1)
        return true;
    const porId = new Map((catalogo ?? []).map((arma) => [toInt(arma?.Id), arma]));
    return [idArma, ...idsEquivalentes(idArma, catalogo as ElementoConTipoArma[])].some((id) => {
        const arma = porId.get(toInt(id));
        return !!arma && [arma.Id_tipo_arma, arma.Id_tipo_arma_a_dos_manos].some((tipo) => buscados.has(toInt(tipo)));
    });
}

/** Los catálogos de los que se elige el extra de una dote que se elige de todo un catálogo (`opcionesDeExtraDeDote`). */
export interface CatalogosDeExtrasDeDote {
    /**
     * Con su tipo, su tipo a dos manos y sus equivalentes (`extraConTipoArma`) para las dotes con `Tipos_arma_del_extra`;
     * sin ellos, esas dotes no ofrecen ninguna del catálogo.
     */
    armas: readonly (OpcionDeExtra & Partial<ElementoConTipoArma>)[];
    armaduras: readonly (OpcionDeExtra & { Es_escudo?: boolean; })[];
    escuelas: readonly OpcionDeExtra[];
    habilidades: readonly OpcionDeExtra[];
    /** Sin ellos (el editor de clases no los carga), solo los chakras o las fusiones que lista la dote. */
    chakras?: readonly OpcionDeExtra[];
    fusiones?: readonly OpcionDeExtra[];
    /** Sin ellos, solo los materiales o las energías que lista la dote (tanda 8g). */
    materiales?: readonly OpcionDeExtra[];
    energias?: readonly OpcionDeExtra[];
}

/**
 * Los extras de una dote que no son de criatura, para fijárselos (la dote que da una clase en un nivel) o para elegirlos
 * al tomarla (la creación del personaje, `resolverExtrasDisponiblesDote`): por cada familia que admite, los que lista
 * (`Extras_disponibles`, sin el comodín «Elegir») o, si se elige de todo su catálogo (`Extras_de_todo_el_catalogo`, o no
 * lista ninguno), los de ese catálogo; las armaduras o los escudos, según su bandera. El id es el que guarda la API
 * (`clases_dotes.id_extra`, `personaje_dotes.id_extra`) y comprueba al guardar una clase (`400 extra_de_dote_no_valido`).
 * Las armas del catálogo, solo las de sus `Tipos_arma_del_extra` si los tiene (`armaDeLosTipos`: Competencia con arma
 * marcial, las marciales y las que cuentan como marciales; tanda 8s), como las comprueba la API al guardar la ficha.
 * Los de criatura, ninguno (los elige la criatura que los tiene). Sin repetir ids, en el orden de las familias.
 */
export function opcionesDeExtraDeDote(
    dote: Pick<Dote, 'Extras_soportados' | 'Extras_disponibles' | 'Extras_de_todo_el_catalogo' | 'Tipos_arma_del_extra'> | null | undefined,
    catalogos: CatalogosDeExtrasDeDote,
): OpcionDeExtra[] {
    if (!dote)
        return [];
    const soportados = dote.Extras_soportados;
    const disponibles = dote.Extras_disponibles;
    const deTodo = dote.Extras_de_todo_el_catalogo;
    const propios = (items: DoteExtraItem[] | undefined) => (items ?? [])
        .map((item) => ({ Id: toInt(item?.Id), Nombre: `${item?.Nombre ?? ''}`.trim(), Es_escudo: toBoolean(item?.Es_escudo) }))
        .filter((item) => item.Id > 0 && item.Nombre.length > 0);
    const opciones: OpcionDeExtra[] = [];
    const anadir = (soporta: boolean, lista: readonly OpcionDeExtra[], todoElCatalogo: boolean | undefined, catalogo: () => readonly OpcionDeExtra[]) => {
        if (soporta)
            opciones.push(...(todoElCatalogo === true || lista.length < 1 ? catalogo() : lista));
    };
    const armadurasDeLaDote = <T extends { Es_escudo?: boolean; }>(items: readonly T[]) =>
        armadurasQueAdmiteLaDote(dote, items, (armadura) => armadura.Es_escudo === true);
    const tiposDeArma = (dote.Tipos_arma_del_extra ?? []).map((tipo) => toInt(tipo?.Id)).filter((id) => id > 0);
    const armasDelCatalogo = () => tiposDeArma.length < 1 ? catalogos.armas
        : catalogos.armas.filter((arma) => armaDeLosTipos(toInt(arma.Id), tiposDeArma, catalogos.armas as ElementoConTipoArma[]));
    anadir(toBoolean(soportados?.Extra_arma), propios(disponibles?.Armas), deTodo?.Armas, armasDelCatalogo);
    anadir(doteSoportaArmaduras(dote) || doteSoportaEscudos(dote), armadurasDeLaDote(propios(disponibles?.Armaduras)),
        deTodo?.Armaduras, () => armadurasDeLaDote(catalogos.armaduras));
    anadir(toBoolean(soportados?.Extra_escuela), propios(disponibles?.Escuelas), deTodo?.Escuelas, () => catalogos.escuelas);
    anadir(toBoolean(soportados?.Extra_habilidad), propios(disponibles?.Habilidades), deTodo?.Habilidades, () => catalogos.habilidades);
    // Magic of Incarnum: «elige un chakra» (Abrir chakra) o «elige una fusión» (Moldear fusión).
    const chakras = propios(disponibles?.Chakras);
    anadir(toBoolean(soportados?.Extra_chakra), chakras, deTodo?.Chakras, () => catalogos.chakras ?? chakras);
    const fusiones = propios(disponibles?.Fusiones);
    anadir(toBoolean(soportados?.Extra_fusion), fusiones, deTodo?.Fusiones, () => catalogos.fusiones ?? fusiones);
    // Tanda 8g: el material (Penetrar reducción al daño) y la energía (Resistencia a la energía) de su lista.
    const materiales = propios(disponibles?.Materiales);
    anadir(toBoolean(soportados?.Extra_material), materiales, deTodo?.Materiales, () => catalogos.materiales ?? materiales);
    const energias = propios(disponibles?.Energias);
    anadir(toBoolean(soportados?.Extra_energia), energias, deTodo?.Energias, () => catalogos.energias ?? energias);
    const vistos = new Set<number>();
    return opciones
        .filter((opcion) => opcion.Id > 0 && !vistos.has(opcion.Id) && (vistos.add(opcion.Id), true))
        .map((opcion) => ({ Id: opcion.Id, Nombre: opcion.Nombre }));
}
