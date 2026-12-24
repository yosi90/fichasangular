import { EfectoEnergia, EfectosEnergia, ResistenciaEnergiaTotal, VulnerabilidadEnergiaTotal } from 'src/app/interfaces/resistencia-energia';
import { toArray, toInt, toText } from 'src/app/services/utils/normalizacion';

/**
 * Las vulnerabilidades a la energía (reglas épicas, tanda 8z; E10 del dictamen del máster), como `utils/vulnerabilidades_energia.py`
 * de la API: la criatura vulnerable recibe la mitad más (+50 %) del daño de esa energía (*Manual de monstruos*, pág. 317).
 * Salen de un subtipo (el fuego, vulnerable al frío; pág. 312) o del rasgo que la dé, no de cualquier inmunidad; la
 * inmunidad a esa misma energía la anula, y dos fuentes no se apilan (una vez, con sus orígenes).
 */

/** `Vulnerabilidades_energia` o `Inmunidades_energia` de un catálogo: una por energía. */
export function normalizarEfectosEnergia(raw: any): EfectoEnergia[] {
    const vistos = new Set<number>();
    return toArray(raw)
        .map((item: any) => ({ Id_tipo: toInt(item?.Id_tipo), Tipo: toText(item?.Tipo) }))
        .filter((item) => item.Id_tipo > 0 && !vistos.has(item.Id_tipo) && !!vistos.add(item.Id_tipo));
}

/** Los dos campos de un rasgo racial, un subtipo o un rasgo de subtipo (cachés de la tanda 8z); sin ellos, `[]`. */
export function camposDeEfectosEnergia(raw: any): Required<EfectosEnergia> {
    return {
        Vulnerabilidades_energia: normalizarEfectosEnergia(raw?.Vulnerabilidades_energia),
        Inmunidades_energia: normalizarEfectosEnergia(raw?.Inmunidades_energia),
    };
}

/** `vulnerabilidadesEnergia` de la ficha (`GET /personajes/{id}`; tanda 8z). */
export function normalizarVulnerabilidadesEnergiaTotales(raw: any): VulnerabilidadEnergiaTotal[] {
    return toArray(raw)
        .map((item: any) => ({
            idTipo: toInt(item?.idTipo),
            energia: toText(item?.energia),
            origenes: toArray(item?.origenes).map((o: any) => ({ origen: toText(o?.origen) })).filter((o) => o.origen.length > 0),
        }))
        .filter((item) => item.idTipo > 0);
}

/** Lo que da una fuente (un subtipo, un rasgo racial, una aptitud): su nombre como origen y sus efectos. */
export interface FuenteDeEfectosEnergia extends EfectosEnergia {
    origen: string;
}

/**
 * `vulnerabilidadesEnergia` como la ficha de la API: una fila por energía (no se apilan) con sus orígenes sin repetir, por
 * `idTipo`, sin las energías a las que es inmune (las `Inmunidades_energia` de las fuentes y `inmunidades`, las de sus
 * aptitudes de clase: `inmunidadesDeResistencias`).
 */
export function totalesDeVulnerabilidades(
    fuentes: ReadonlyArray<FuenteDeEfectosEnergia>,
    inmunidades: Iterable<number> = [],
): VulnerabilidadEnergiaTotal[] {
    const inmunes = new Set<number>([...inmunidades].map((id) => toInt(id)).filter((id) => id > 0));
    const porTipo = new Map<number, VulnerabilidadEnergiaTotal>();
    fuentes.forEach((fuente) => {
        (fuente.Inmunidades_energia ?? []).forEach((efecto) => inmunes.add(toInt(efecto?.Id_tipo)));
        const origen = `${fuente.origen ?? ''}`.trim();
        (fuente.Vulnerabilidades_energia ?? []).filter((efecto) => toInt(efecto?.Id_tipo) > 0).forEach((efecto) => {
            const idTipo = toInt(efecto.Id_tipo);
            if (!porTipo.has(idTipo))
                porTipo.set(idTipo, { idTipo, energia: `${efecto.Tipo ?? ''}`.trim(), origenes: [] });
            const item = porTipo.get(idTipo)!;
            if (origen.length > 0 && !item.origenes.some((o) => o.origen === origen))
                item.origenes.push({ origen });
        });
    });
    return [...porTipo.values()].filter((item) => !inmunes.has(item.idTipo)).sort((a, b) => a.idTipo - b.idTipo);
}

/** Las energías a las que es inmune según sus resistencias (`inmune`, la de una aptitud de clase; tanda 8y). */
export function inmunidadesDeResistencias(resistencias: ReadonlyArray<ResistenciaEnergiaTotal> | null | undefined): number[] {
    return (resistencias ?? []).filter((r) => r?.inmune === true).map((r) => toInt(r.idTipo));
}

/** «Subtipo frío»: el origen de lo que da un subtipo del personaje, como la API. */
export function origenDeSubtipo(nombre: string | null | undefined): string {
    return `Subtipo ${`${nombre ?? ''}`.trim().toLowerCase()}`.trim();
}

/** «al frío», «a la electricidad»: la energía en minúscula con su artículo (femenina, la acabada en «a» o «dad»). */
function conArticulo(energia: string): string {
    const nombre = `${energia ?? ''}`.trim().toLowerCase();
    return /(a|dad)$/.test(nombre) ? `a la ${nombre}` : `al ${nombre}`;
}

/**
 * «Vulnerable al frío»: una vulnerabilidad de la ficha; con `conElDano`, «Vulnerable al frío (+50 % del daño)» (el PDF y
 * los detalles de los catálogos).
 */
export function textoDeVulnerabilidad(vulnerabilidad: { energia: string; }, conElDano = false): string {
    return `Vulnerable ${conArticulo(vulnerabilidad.energia)}${conElDano ? ' (+50 % del daño)' : ''}`;
}

/** «Subtipo frío · Vulnerabilidad al fuego»: de dónde sale. */
export function origenesDeVulnerabilidad(vulnerabilidad: VulnerabilidadEnergiaTotal): string {
    return vulnerabilidad.origenes.map((o) => o.origen).join(' · ');
}

/**
 * «Vulnerable al fuego (+50 % del daño)», «Inmune al frío»: lo de un rasgo racial, un subtipo o un rasgo como dato, para su
 * detalle.
 */
export function textosDeEfectosEnergia(entidad: EfectosEnergia | null | undefined): string[] {
    return [
        ...(entidad?.Vulnerabilidades_energia ?? []).map((e) => textoDeVulnerabilidad({ energia: e.Tipo }, true)),
        ...(entidad?.Inmunidades_energia ?? []).map((e) => `Inmune ${conArticulo(e.Tipo)}`),
    ];
}

/** Lo mínimo de una aptitud del catálogo para el subtipo que da (`Subtipo`, `Extras[].Subtipo`, `Subtipo_del_extra_de`). */
export interface AptitudConSubtipo {
    Id?: number;
    Nombre?: string;
    Subtipo?: { Id?: number; Nombre?: string; } | null;
    Subtipo_del_extra_de?: { Id?: number; Nombre?: string; } | null;
    Extras?: ReadonlyArray<{ Id_extra?: number; Subtipo?: { Id?: number; Nombre?: string; } | null; }> | null;
}

/**
 * Los subtipos que da una aptitud de clase de las que `tiene`: el suyo (`Subtipo`: el frío de *Uno con el frío*) y el del extra
 * que eligió en otra (`Subtipo_del_extra_de`: el elemento de la especialidad elemental, en la perfección elemental). Lo usan
 * las vulnerabilidades y lo que el personaje es por sus clases (`identidad-ganada.ts`).
 */
export function subtiposDeLaAptitud(
    idAptitud: unknown,
    tiene: ReadonlyArray<{ Id?: number; Id_extra?: number | null; }>,
    aptitudesPorId: ReadonlyMap<number, AptitudConSubtipo>,
): Array<{ Id?: number; Nombre?: string; }> {
    const especial = aptitudesPorId.get(toInt(idAptitud));
    const idOtra = toInt(especial?.Subtipo_del_extra_de?.Id);
    const extras = idOtra > 0 ? aptitudesPorId.get(idOtra)?.Extras ?? [] : [];
    return [
        especial?.Subtipo,
        ...tiene.filter((elegida) => idOtra > 0 && toInt(elegida?.Id) === idOtra)
            .flatMap((elegida) => extras.filter((extra) => toInt(extra?.Id_extra) === toInt(elegida?.Id_extra)).map((extra) => extra?.Subtipo)),
    ].filter((subtipo): subtipo is { Id?: number; Nombre?: string; } => toInt(subtipo?.Id) > 0);
}

/** Lo que da un subtipo del catálogo: su nombre y sus efectos. */
type SubtipoConEfectos = EfectosEnergia & { Id?: number; Nombre?: string; };

/**
 * Las fuentes de un personaje que aún se está creando, como las de la API: sus subtipos («Subtipo frío»), los rasgos de su
 * tipo (`rasgosDelTipo`, los que le quedan, por su nombre; E8 de la revisión del máster de la 8z), sus rasgos
 * raciales (los de su raza, sus plantillas y los que eligió, por su nombre) y los subtipos que dan sus aptitudes de clase
 * (`subtiposDeLaAptitud`), con el nombre de la aptitud.
 */
export function fuentesDeEfectosEnergia(
    subtipos: ReadonlyArray<{ Id?: number; Nombre?: string; }> | null | undefined,
    raciales: ReadonlyArray<EfectosEnergia & { Nombre?: string; }> | null | undefined,
    aptitudes: ReadonlyArray<{ Id?: number; Id_extra?: number; }> | null | undefined,
    catalogoSubtipos: ReadonlyArray<SubtipoConEfectos>,
    aptitudesPorId: ReadonlyMap<number, AptitudConSubtipo>,
    rasgosDelTipo: ReadonlyArray<EfectosEnergia & { Nombre?: string; }> | null | undefined = [],
): FuenteDeEfectosEnergia[] {
    const subtipoPorId = new Map(catalogoSubtipos.map((s) => [toInt(s?.Id), s]));
    const delSubtipo = (origen: string, idSubtipo: number): FuenteDeEfectosEnergia[] => {
        const subtipo = subtipoPorId.get(idSubtipo);
        return subtipo ? [{ origen, Vulnerabilidades_energia: subtipo.Vulnerabilidades_energia, Inmunidades_energia: subtipo.Inmunidades_energia }] : [];
    };
    const tiene = aptitudes ?? [];
    return [
        ...(subtipos ?? []).flatMap((s) => {
            const idSubtipo = toInt(s?.Id);
            return delSubtipo(origenDeSubtipo(s?.Nombre ?? subtipoPorId.get(idSubtipo)?.Nombre), idSubtipo);
        }),
        // Los rasgos de su tipo y sus rasgos raciales, cada uno con su nombre.
        ...[...(rasgosDelTipo ?? []), ...(raciales ?? [])].map((r) => ({
            origen: `${r?.Nombre ?? ''}`.trim(), Vulnerabilidades_energia: r?.Vulnerabilidades_energia, Inmunidades_energia: r?.Inmunidades_energia,
        })),
        ...tiene.flatMap((aptitud) => {
            const nombre = `${aptitudesPorId.get(toInt(aptitud?.Id))?.Nombre ?? ''}`.trim();
            return subtiposDeLaAptitud(aptitud?.Id, tiene, aptitudesPorId).flatMap((subtipo) => delSubtipo(nombre, toInt(subtipo.Id)));
        }),
    ];
}
