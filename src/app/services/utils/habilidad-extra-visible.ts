import { Comodin } from 'src/app/interfaces/comodin';
import { mismoExtra, normalizarTexto, toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { HabilidadBasicaDetalle } from 'src/app/interfaces/habilidad';
import { PrerequisiteCatalogItem } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.models';

/** Ids de `extras_habilidades` al guardar una habilidad: -1 («-») si no lleva extra; 0 («Elegir») si lo admite y falta. */
export const ID_EXTRA_HABILIDAD_SIN_EXTRA = -1;
export const ID_EXTRA_HABILIDAD_ELEGIR = 0;

/**
 * El `idExtra` con el que se guarda una habilidad de la creación (`POST /personajes/add`): el id del extra elegido (por
 * su id o por su nombre entre los `Extras`), y si no hay, 0 («Elegir») si la habilidad admite extra o -1 si no.
 */
export function idExtraHabilidadParaGuardar(entrada: any): number {
    const idDirecto = toInt(entrada?.Id_extra ?? entrada?.id_extra ?? entrada?.idExtra);
    if (idDirecto > 0)
        return idDirecto;
    const extra = normalizarTexto(`${entrada?.Extra ?? entrada?.extra ?? ''}`, true);
    if (extra.length > 0) {
        const opcion = toArray<any>(entrada?.Extras)
            .find((item) => normalizarTexto(`${item?.Extra ?? item?.extra ?? item?.Nombre ?? item?.nombre ?? ''}`, true) === extra);
        const idOpcion = toInt(opcion?.Id_extra ?? opcion?.id_extra ?? opcion?.idExtra ?? opcion?.Id);
        if (idOpcion > 0)
            return idOpcion;
    }
    return toBoolean(entrada?.Soporta_extra) ? ID_EXTRA_HABILIDAD_ELEGIR : ID_EXTRA_HABILIDAD_SIN_EXTRA;
}

/**
 * Si `h` (una habilidad del personaje del motor) es la del catálogo `idHabilidad` con `idExtra`: no personalizada, y con
 * un extra 0 o -1 (sin especialidad), cualquiera de esa habilidad. Lo usan el reciclaje (los rangos y el nivel de
 * sustitución) y las de clase que deja de dar un dominio.
 */
export function esLaHabilidad(h: any, idHabilidad: unknown, idExtra: unknown): boolean {
    return !h?.Custom && toInt(h?.Id) === toInt(idHabilidad) && (toInt(idExtra) <= 0 || mismoExtra(idExtraHabilidadParaGuardar(h), idExtra));
}

/**
 * Una habilidad (del catálogo o personalizada) como opción de un buscador o del editor de prerrequisitos: su
 * `Id_habilidad` y su nombre.
 */
export function opcionDeHabilidad(habilidad: { Id_habilidad?: unknown; Nombre?: unknown; } | null | undefined): { id: number; nombre: string; } {
    return { id: toInt(habilidad?.Id_habilidad), nombre: toText(habilidad?.Nombre) };
}

/** Las opciones de cada lista de extras del catálogo, para dar siempre las mismas. */
const opcionesPorExtras = new WeakMap<object, PrerequisiteCatalogItem[]>();
const SIN_OPCIONES: PrerequisiteCatalogItem[] = [];

/**
 * Los extras de una habilidad del catálogo como opciones del editor de prerrequisitos («Extras pedidos»,
 * `getHabilidadExtraOptions` de su contexto), por nombre. Los usan la dote y la clase. Da la misma lista mientras no
 * cambian los extras: las plantillas la piden en cada pasada, y con opciones nuevas cada vez la lista de Material las
 * rehace, pide otra pasada y la página se queda colgada.
 */
export function opcionesDeExtrasDeHabilidad(habilidades: readonly HabilidadBasicaDetalle[], idHabilidad: number): PrerequisiteCatalogItem[] {
    const habilidad = habilidades.find((item) => toInt(item?.Id_habilidad, 0) === toInt(idHabilidad, 0));
    const extras = habilidad?.Extras;
    if (!extras)
        return SIN_OPCIONES;
    const guardadas = opcionesPorExtras.get(extras);
    if (guardadas)
        return guardadas;
    const opciones = extras
        .map((extra) => ({ id: toInt(extra?.Id_extra, -1), nombre: `${extra?.Extra ?? ''}`.trim() }))
        .filter((extra) => extra.id >= 0 && extra.nombre.length > 0)
        .sort((a, b) => compararTexto(a.nombre, b.nombre));
    opcionesPorExtras.set(extras, opciones);
    return opciones;
}

export interface ResolverExtraHabilidadOptions {
    extra?: any;
    idExtra?: any;
    /**
     * La marca de la API (`Extra_comodin`): «elegir» es un extra por escoger y «cualquiera», que vale cualquiera. Sin
     * marca (`null`, o el borrador de la creación, que no la tiene), el extra se lee por su id y su texto.
     */
    extraComodin?: Comodin | null;
    soportaExtra?: any;
    allowIdZeroAsChoose?: boolean;
}

/** Si un texto de extra dice que está por elegir. Solo para los datos propios de la web (el borrador de la creación). */
export function esTextoExtraPorElegir(extra: unknown): boolean {
    const normalizado = normalizarTexto(extra);
    return normalizado === 'elegir' || normalizado === 'a elegir' || normalizado === 'elige';
}

/**
 * Si el texto del extra de una habilidad de la web dice uno ya elegido (Saber (los planos)): ni vacío ni «Elegir». Los
 * textos de relleno («-», «No aplica»…) ya no llegan de la API.
 */
export function extraHabilidadElegido(extra: unknown): boolean {
    return normalizarTexto(extra).length > 0 && !esTextoExtraPorElegir(extra);
}

/** El nombre de una habilidad sin el número de su casilla del catálogo: «Saber 1» → «Saber». */
export function sinNumeroDeHueco(nombre: string | null | undefined): string {
    return `${nombre ?? ''}`.trim().replace(/\s+\d+$/, '');
}

/**
 * El nombre de una habilidad del motor con su extra si ya está elegido («Saber (los planos)», sin el número del hueco). Lo usan el reciclaje y la raza
 * mutada adquirida (los rangos que se quitan).
 */
export function nombreDeHabilidadConExtra(h: { Nombre?: string | null; Extra?: string | null; } | null | undefined): string {
    return extraHabilidadElegido(h?.Extra) ? `${sinNumeroDeHueco(h?.Nombre)} (${h?.Extra})` : `${h?.Nombre ?? ''}`;
}

/**
 * El nombre de una habilidad de un catálogo con su especialidad, en una línea: «Saber (geografía)», «Trepar». Sin el número
 * del hueco de una familia («Saber 1»). Lo usan los modificadores del equipo y las habilidades de clase de las dotes.
 */
export function nombreConEspecialidad(nombre: string | null | undefined, especialidad: string | null | undefined): string {
    const suyo = sinNumeroDeHueco(nombre);
    return especialidad ? `${suyo} (${especialidad.toLowerCase()})` : suyo;
}

export function resolverExtraHabilidadVisible(options: ResolverExtraHabilidadOptions): string {
    const extraRaw = `${options?.extra ?? ''}`.trim();

    // Sin id de extra (`null`, que la API manda cuando el extra era de relleno, o que no venga) no hay extra: no se lee
    // como el 0 de «Elegir». -1 (u otros negativos) también es "sin extra".
    const idExtraRaw = options?.idExtra;
    const idExtra = idExtraRaw === null || idExtraRaw === undefined || `${idExtraRaw}`.trim() === ''
        ? Number.NaN
        : Number(idExtraRaw);
    if (Number.isFinite(idExtra) && idExtra < 0)
        return '';

    if (options?.extraComodin === 'elegir')
        return 'Elegir';
    if (options?.extraComodin === 'cualquiera')
        return extraRaw;

    // Sin marca: el borrador de la creación dice «Elegir» con el texto.
    if (esTextoExtraPorElegir(extraRaw))
        return 'Elegir';

    if (extraRaw.length > 0 && extraRaw !== '-1')
        return extraRaw;

    const idExtraEsCero = Number.isFinite(idExtra) && idExtra === ID_EXTRA_HABILIDAD_ELEGIR;
    const soportaExtra = toBoolean(options?.soportaExtra);
    const soportaDeclarado = options != null
        && Object.prototype.hasOwnProperty.call(options, 'soportaExtra')
        && options.soportaExtra !== undefined
        && options.soportaExtra !== null
        && `${options.soportaExtra}`.trim() !== '';
    const allowById = options?.allowIdZeroAsChoose === true;

    // Si el dato declara explícitamente que NO soporta extra, no forzamos "Elegir".
    if (idExtraEsCero && soportaDeclarado && !soportaExtra)
        return '';

    if (idExtraEsCero && (soportaExtra || allowById))
        return 'Elegir';

    return '';
}

/**
 * Si el extra de una habilidad de la ficha está por elegir (un Saber o una Artesanía sin escoger). La ficha de la API lo
 * marca en `extraComodin`; el borrador de la creación aún lo dice con el texto «Elegir».
 */
export function habilidadConExtraPorElegir(habilidad: { Extra?: string | null; Extra_comodin?: string | null; } | null | undefined): boolean {
    if (habilidad?.Extra_comodin !== undefined)
        return habilidad.Extra_comodin === 'elegir';
    return esTextoExtraPorElegir(habilidad?.Extra);
}
