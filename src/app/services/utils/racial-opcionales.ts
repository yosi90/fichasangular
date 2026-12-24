import { RacialDetalle } from 'src/app/interfaces/racial';
import { GrupoRacialesRaza } from 'src/app/interfaces/raza';
import { normalizarTexto, toArray, toInt, toNumber } from 'src/app/services/utils/normalizacion';

/**
 * Lo elegido en cada grupo opcional: la clave de su racial o, en un grupo de varias elecciones (las cuatro aptitudes
 * demoníacas del fey'ri, tanda 8y), la lista de sus claves.
 */
export type SeleccionRacialesOpcionales = Record<number, string | string[]>;

export interface GrupoRacialesOpcionales {
    grupo: number;
    opciones: RacialDetalle[];
    /** Cuántos se eligen del grupo (`Raza.Grupos_raciales`, tanda 8y); uno si la raza no lo dice. */
    elecciones?: number;
    /** Cuántos de los que suben el ajuste de nivel (`Ajuste_nivel`) se pueden elegir como mucho; `null`, sin tope. */
    maximoConAjuste?: number | null;
}

/** Los `Grupos_raciales` de una raza o de una plantilla, de la API o de su caché; sin `Maximo_con_ajuste`, sin tope. */
export function normalizarGruposRaciales(raw: unknown): GrupoRacialesRaza[] {
    return toArray<any>(raw)
        .map((g) => ({
            Grupo: toInt(g?.Grupo),
            Elecciones: Math.max(1, toInt(g?.Elecciones, 1)),
            Maximo_con_ajuste: g?.Maximo_con_ajuste === null || g?.Maximo_con_ajuste === undefined ? null : Math.max(0, toInt(g.Maximo_con_ajuste)),
        }))
        .filter((g) => g.Grupo > 0);
}

/** Las claves elegidas en un grupo, sea una o una lista; sin repetidas ni vacías. */
export function clavesDeLaSeleccion(valor: string | string[] | null | undefined): string[] {
    const lista = Array.isArray(valor) ? valor : [valor];
    return lista
        .map((clave) => `${clave ?? ''}`.trim())
        .filter((clave, i, todas) => clave.length > 0 && todas.indexOf(clave) === i);
}

/**
 * La energía de un rasgo de `Energia_elegida` (el rayo psiónico de la dromita, tanda 8y): la única de las resistencias a
 * la energía de los demás rasgos (su quitina); con ninguna o con varias, `null`. La misma regla que la API
 * (`api/controllers/racial_controller.energia_elegida`), que la trae resuelta en la ficha (`Energia`).
 */
export function energiaElegidaDeLosRaciales(
    raciales: ReadonlyArray<RacialDetalle> | null | undefined,
): { Id: number; Nombre: string; } | null {
    const energias = new Map<number, string>();
    (raciales ?? []).forEach((racial) => {
        // Solo los rasgos a elegir de su raza (la quitina de la dromita; E5 de la revisión del máster de la 8y): no la de
        // otro rasgo cualquiera, como el de una plantilla.
        if ((racial as any)?.Energia_elegida || toNumber((racial as any)?.Opcional) <= 0)
            return;
        ((racial as any)?.Resistencias_energia ?? []).forEach((resistencia: any) => {
            const id = toNumber(resistencia?.Id_tipo);
            if (id > 0)
                energias.set(id, `${resistencia?.Tipo ?? ''}`.trim());
        });
    });
    if (energias.size !== 1)
        return null;
    const [[Id, Nombre]] = Array.from(energias.entries());
    return { Id, Nombre };
}

/** La energía de un rasgo: la que trae la ficha (`Energia`) o, con `Energia_elegida`, la de los demás rasgos. */
export function energiaDelRacial(
    racial: RacialDetalle | Record<string, any> | null | undefined,
    raciales: ReadonlyArray<RacialDetalle> | null | undefined,
): string {
    const traida = `${(racial as any)?.Energia?.Nombre ?? ''}`.trim();
    if (traida.length > 0 || !(racial as any)?.Energia_elegida)
        return traida;
    return `${energiaElegidaDeLosRaciales(raciales)?.Nombre ?? ''}`.trim();
}

/** Lo que sube el ajuste de nivel un rasgo de la raza si se elige (`Ajuste_nivel`; tanda 8y); sin él, 0. */
export function ajusteDelRacial(racial: RacialDetalle | null | undefined): number {
    return Math.max(0, toNumber((racial as any)?.Ajuste_nivel));
}

/** El ajuste de nivel que suman los raciales elegidos (los del fey'ri con asterisco, +1; tanda 8y). */
export function ajusteDeLosRaciales(raciales: ReadonlyArray<RacialDetalle> | null | undefined): number {
    return (raciales ?? []).reduce((suma, racial) => suma + ajusteDelRacial(racial), 0);
}

/** Cuántos se eligen de un grupo (`elecciones`; tanda 8y): uno si no lo dice. */
export function eleccionesDelGrupo(grupo: { elecciones?: number | null; } | null | undefined): number {
    return Math.max(1, Math.trunc(toNumber(grupo?.elecciones) || 1));
}

/** Si lo elegido en un grupo cumple su número de elecciones y el tope de los que suben el ajuste de nivel. */
export function eleccionDelGrupoValida(
    grupo: { elecciones?: number; maximoConAjuste?: number | null; },
    elegidas: ReadonlyArray<RacialDetalle>,
): boolean {
    if (elegidas.length !== eleccionesDelGrupo(grupo))
        return false;
    const tope = grupo.maximoConAjuste;
    if (tope === null || tope === undefined)
        return true;
    return elegidas.filter((racial) => ajusteDelRacial(racial) > 0).length <= tope;
}

/**
 * Si lo elegido (`valor`) en un grupo del selector de rasgos (sus opciones con su clave y su estado, las de
 * `evaluarGruposParaSelectorRacial`) vale: cada clave es una opción que no está bloqueada y el conjunto cumple
 * `eleccionDelGrupoValida`. Lo comprueban el selector antes de dejar confirmar y la creación al recibirlo.
 */
export function seleccionDelGrupoEvaluadoValida(
    grupo: {
        elecciones?: number; maximoConAjuste?: number | null;
        opciones: ReadonlyArray<{ clave: string; racial: RacialDetalle; estado?: string; }>;
    },
    valor: string | string[] | null | undefined,
): boolean {
    const claves = clavesDeLaSeleccion(valor);
    const elegidas = grupo.opciones.filter((opcion) => claves.includes(opcion.clave) && opcion.estado !== 'blocked');
    return elegidas.length === claves.length && eleccionDelGrupoValida(grupo, elegidas.map((opcion) => opcion.racial));
}

function opcionDeLaClave(opciones: RacialDetalle[], clave: string): RacialDetalle | null {
    const claveNorm = normalizarTexto(clave);
    return opciones.find((opcion) => getClaveSeleccionRacial(opcion) === clave
        || normalizarTexto(opcion.Nombre) === claveNorm) ?? null;
}

function elegidasDelGrupo(grupo: GrupoRacialesOpcionales, valor: string | string[] | null | undefined): RacialDetalle[] | null {
    const elegidas = clavesDeLaSeleccion(valor).map((clave) => opcionDeLaClave(grupo.opciones, clave));
    if (elegidas.some((racial) => !racial))
        return null;
    const unicas = dedupeRaciales(elegidas as RacialDetalle[]);
    return eleccionDelGrupoValida(grupo, unicas) ? unicas : null;
}

export interface AgrupacionRacialesOpcionales {
    obligatorias: RacialDetalle[];
    grupos: GrupoRacialesOpcionales[];
}

function dedupeRaciales(raciales: RacialDetalle[]): RacialDetalle[] {
    const seen = new Set<string>();
    return (raciales ?? []).filter((racial) => {
        const key = getClaveSeleccionRacial(racial);
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
}

export function getClaveSeleccionRacial(racial: RacialDetalle): string {
    const id = toNumber((racial as any)?.Id);
    if (id > 0)
        return `id:${id}`;
    return `n:${normalizarTexto(`${(racial as any)?.Nombre ?? ''}`)}`;
}

export function getGrupoOpcionalRacial(racial: RacialDetalle): number {
    const opcionalDirecto = toNumber((racial as any)?.Opcional);
    if (opcionalDirecto > 0)
        return Math.trunc(opcionalDirecto);

    const opcionalAlias = toNumber((racial as any)?.opcional);
    if (opcionalAlias > 0)
        return Math.trunc(opcionalAlias);

    const aliasLegacy = (racial as any)?.o;
    const opcionalLegacy = toNumber(aliasLegacy);
    if (Number.isFinite(opcionalLegacy) && opcionalLegacy > 0)
        return Math.trunc(opcionalLegacy);

    return 0;
}

export function agruparRacialesPorOpcional(
    raciales: RacialDetalle[],
    gruposDeLaRaza: ReadonlyArray<GrupoRacialesRaza> | null | undefined = null,
): AgrupacionRacialesOpcionales {
    const obligatorias: RacialDetalle[] = [];
    const gruposMap = new Map<number, RacialDetalle[]>();

    (raciales ?? []).forEach((racial) => {
        const grupo = getGrupoOpcionalRacial(racial);
        if (grupo <= 0) {
            obligatorias.push(racial);
            return;
        }

        if (!gruposMap.has(grupo))
            gruposMap.set(grupo, []);
        gruposMap.get(grupo)?.push(racial);
    });

    const grupos = Array.from(gruposMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([grupo, opciones]) => {
            const regla = (gruposDeLaRaza ?? []).find((g) => toNumber(g?.Grupo) === grupo);
            return {
                grupo,
                opciones: dedupeRaciales(opciones),
                elecciones: eleccionesDelGrupo({ elecciones: regla?.Elecciones }),
                maximoConAjuste: regla?.Maximo_con_ajuste ?? null,
            };
        });

    return {
        obligatorias: dedupeRaciales(obligatorias),
        grupos,
    };
}

export function tieneRacialesOpcionales(raciales: RacialDetalle[]): boolean {
    return agruparRacialesPorOpcional(raciales).grupos.length > 0;
}

export function seleccionOpcionalesCompleta(
    raciales: RacialDetalle[],
    seleccion: SeleccionRacialesOpcionales | null | undefined,
    gruposDeLaRaza: ReadonlyArray<GrupoRacialesRaza> | null | undefined = null,
): boolean {
    const agrupacion = agruparRacialesPorOpcional(raciales, gruposDeLaRaza);
    if (agrupacion.grupos.length < 1)
        return true;
    if (!seleccion)
        return false;

    return agrupacion.grupos.every((grupo) => elegidasDelGrupo(grupo, seleccion[grupo.grupo]) !== null);
}

export function resolverRacialesFinales(
    raciales: RacialDetalle[],
    seleccion: SeleccionRacialesOpcionales | null | undefined,
    gruposDeLaRaza: ReadonlyArray<GrupoRacialesRaza> | null | undefined = null,
): RacialDetalle[] | null {
    const agrupacion = agruparRacialesPorOpcional(raciales, gruposDeLaRaza);
    if (agrupacion.grupos.length < 1)
        return dedupeRaciales(raciales ?? []);

    const seleccionSegura = seleccion ?? {};
    const elegidas = agrupacion.grupos.map((grupo) => elegidasDelGrupo(grupo, seleccionSegura[grupo.grupo]));
    if (elegidas.some((grupo) => !grupo))
        return null;

    return dedupeRaciales([
        ...agrupacion.obligatorias,
        ...elegidas.flatMap((grupo) => grupo ?? []),
    ]);
}
