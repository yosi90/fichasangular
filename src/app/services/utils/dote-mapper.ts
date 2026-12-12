import { Dote, DoteCompetenciasOtorgadas, DoteGradoEspecial, DoteModificadores, DoteExtraItem, DoteExtrasDeTodoElCatalogo, DoteHabilidadOtorgada, DoteMascotaNivelEfectivo, DoteSalvacionCondicional, DoteTipo } from "src/app/interfaces/dote";
import { DoteContexto, DoteContextoPersonaje, DoteContextual, DoteLegacy } from "src/app/interfaces/dote-contextual";
import { idNombre, idNombres, toBoolean, toInt, toNumber, toText } from 'src/app/services/utils/normalizacion';
import { leerComodin } from './comodin';
import { porNombre } from './orden-texto';
import { normalizeManualApi, normalizeManualLegacy } from './manual-mapper';
import { normalizarDoteIncarnum, normalizarNombreTraducible } from './incarnum-mapper';

/** `Repetible_maximo` (caché `dotes` 26, tanda 8d): 2 o más, o `null` (sin tope; en la RTDB, no está). */
function repetibleMaximo(raw: any): number | null {
    const valor = toNumber(raw, 0);
    return valor >= 2 ? valor : null;
}

function asArray(raw: any): any[] {
    if (Array.isArray(raw))
        return raw;
    if (raw && typeof raw === "object")
        return Object.values(raw);
    return [];
}

function asStrictArray(raw: any): any[] {
    return Array.isArray(raw) ? raw : [];
}

function normalizeExtraItem(item: any): DoteExtraItem {
    return {
        Id: toNumber(item?.Id, 0),
        Nombre: toText(item?.Nombre, ""),
        Es_escudo: toBoolean(item?.Es_escudo),
    };
}

function normalizeExtraItemsApi(raw: any): DoteExtraItem[] {
    return asStrictArray(raw)
        .map(normalizeExtraItem)
        .filter(item => item.Id > 0 || item.Nombre.trim().length > 0);
}

function normalizeExtraItemsLegacy(raw: any): DoteExtraItem[] {
    return asArray(raw)
        .map(normalizeExtraItem)
        .filter(item => item.Id > 0 || item.Nombre.trim().length > 0);
}

/** Los chakras y las fusiones elegibles (Magic of Incarnum), con su nombre del libro. */
function normalizeExtraItemsTraducibles(raw: any): DoteExtraItem[] {
    return asArray(raw).map(normalizarNombreTraducible).filter(item => item.Id > 0);
}

/** Los bonificadores a una salvación que solo cuentan en un caso (`Salvaciones_condicionales`). */
function normalizeSalvacionesCondicionales(raw: any): DoteSalvacionCondicional[] {
    return asArray(raw)
        .map((item: any) => ({
            Id_salvacion: toNumber(item?.Id_salvacion, 0),
            Salvacion: toText(item?.Salvacion, ""),
            Cantidad: toNumber(item?.Cantidad, 0),
            Condicion: toText(item?.Condicion, "").trim(),
        }))
        .filter(item => item.Id_salvacion > 0 && item.Cantidad !== 0);
}

function normalizeTiposApi(raw: any): DoteTipo[] {
    return asStrictArray(raw)
        .map(item => ({
            Id: toNumber(item?.Id, 0),
            Nombre: toText(item?.Nombre, ""),
            Usado: toNumber(item?.Usado, 0),
            Solo_epica: toBoolean(item?.Solo_epica),
        }))
        .filter(item => item.Id > 0 || item.Nombre.trim().length > 0);
}

function normalizeTiposLegacy(raw: any): DoteTipo[] {
    return asArray(raw)
        .map(item => ({
            Id: toNumber(item?.Id, 0),
            Nombre: toText(item?.Nombre, ""),
            Usado: toNumber(item?.Usado, 0),
            Solo_epica: toBoolean(item?.Solo_epica),
        }))
        .filter(item => item.Id > 0 || item.Nombre.trim().length > 0);
}

function normalizeExtrasDeTodoElCatalogo(raw: any): DoteExtrasDeTodoElCatalogo {
    return {
        Armas: toBoolean(raw?.Armas),
        Armaduras: toBoolean(raw?.Armaduras),
        Escuelas: toBoolean(raw?.Escuelas),
        Habilidades: toBoolean(raw?.Habilidades),
        Chakras: toBoolean(raw?.Chakras),
        Fusiones: toBoolean(raw?.Fusiones),
        Materiales: toBoolean(raw?.Materiales),
        Energias: toBoolean(raw?.Energias),
    };
}

/**
 * Lo que suma la dote, por clave: un número, salvo `Reduccion_dano` (texto «3/-» o `null`) y `Rd_se_apila` (booleano;
 * tanda 8a de las reglas épicas).
 */
function normalizeModificadores(raw: any): DoteModificadores {
    const source = raw && typeof raw === "object" ? raw : {};
    const output: DoteModificadores = {};

    Object.keys(source).forEach(key => {
        if (key === 'Reduccion_dano') {
            const texto = toText(source[key], '').trim();
            output[key] = texto.length > 0 ? texto : null;
        } else if (key === 'Rd_se_apila') {
            output[key] = toBoolean(source[key]);
        } else {
            output[key] = toNumber(source[key], 0);
        }
    });

    return output;
}

/** `Grados_especial`: solo las filas con especial y con grados (como la API). */
function normalizeGradosEspecial(raw: any): DoteGradoEspecial[] {
    return asArray(raw)
        .map((item: any) => ({
            Id_especial: toInt(item?.Id_especial),
            Especial: toText(item?.Especial, ''),
            Cantidad: toInt(item?.Cantidad),
        }))
        .filter(item => item.Id_especial > 0 && item.Cantidad > 0);
}

function normalizePrerrequisitosApi(raw: any): { [key: string]: any[] } {
    const source = raw && typeof raw === "object" ? raw : {};
    const output: { [key: string]: any[] } = {};

    Object.keys(source).forEach(key => {
        output[key] = Array.isArray(source[key]) ? source[key] : [];
    });

    return output;
}

function normalizePrerrequisitosLegacy(raw: any): { [key: string]: any[] } {
    const source = raw && typeof raw === "object" ? raw : {};
    const output: { [key: string]: any[] } = {};

    Object.keys(source).forEach(key => {
        output[key] = Array.isArray(source[key]) ? source[key] : [];
    });

    return output;
}

/** Las armas y grupos de armas con los que da competencia la dote (`Competencias_otorgadas`). */
function normalizeCompetenciasOtorgadas(raw: any): DoteCompetenciasOtorgadas {
    const item = (valor: any) => ({ Id: toNumber(valor?.Id, 0), Nombre: toText(valor?.Nombre, "") });
    return {
        Armas: asArray(raw?.Armas).map((arma: any) => ({ ...item(arma), Arma_comodin: leerComodin(arma?.Arma_comodin) })),
        Grupos_arma: idNombres(raw?.Grupos_arma, { filtro: 'conIdONombre' }),
    };
}

/** Las habilidades en las que da rangos la dote (`Habilidades_otorgadas`). */
function normalizeHabilidadesOtorgadas(items: any[]): DoteHabilidadOtorgada[] {
    return items.map((item: any) => ({
        Id_habilidad: toNumber(item?.Id_habilidad, 0),
        Habilidad: toText(item?.Habilidad, ""),
        Id_extra: item?.Id_extra === null || item?.Id_extra === undefined ? null : toNumber(item.Id_extra, 0),
        Extra: item?.Extra === null || item?.Extra === undefined ? null : toText(item.Extra, ""),
        Extra_comodin: leerComodin(item?.Extra_comodin),
        Rangos: toNumber(item?.Rangos, 0),
        Custom: toBoolean(item?.Custom),
    }));
}

export function normalizeDoteApi(raw: any): Dote {
    const extraArmaduraArmaduras = toNumber(raw?.Extras_soportados?.Extra_armadura_armaduras, 0);
    const extraArmaduraEscudos = toNumber(raw?.Extras_soportados?.Extra_armadura_escudos, 0);
    const extraArmadura = toNumber(
        raw?.Extras_soportados?.Extra_armadura,
        Math.max(extraArmaduraArmaduras, extraArmaduraEscudos)
    );

    return {
        Id: toNumber(raw?.Id, 0),
        Nombre: toText(raw?.Nombre, ""),
        Descripcion: toText(raw?.Descripcion, ""),
        Beneficio: toText(raw?.Beneficio, ""),
        Normal: toText(raw?.Normal, ""),
        Especial: toText(raw?.Especial, ""),
        Manual: normalizeManualApi(raw?.Manual),
        Tipos: normalizeTiposApi(raw?.Tipos),
        Repetible: toNumber(raw?.Repetible, 0),
        Repetible_distinto_extra: toNumber(raw?.Repetible_distinto_extra, 0),
        Repetible_comb: toNumber(raw?.Repetible_comb, 0),
        Repetible_maximo: repetibleMaximo(raw?.Repetible_maximo),
        Comp_arma: toNumber(raw?.Comp_arma, 0),
        Oficial: toBoolean(raw?.Oficial),
        Espacio_conjuro_adicional: toBoolean(raw?.Espacio_conjuro_adicional),
        Conjuros_conocidos_adicionales: Math.max(0, toNumber(raw?.Conjuros_conocidos_adicionales, 0)),
        Resistencia_energia: Math.max(0, toNumber(raw?.Resistencia_energia, 0)),
        Extras_soportados: {
            Extra_arma: toNumber(raw?.Extras_soportados?.Extra_arma, 0),
            Extra_armadura_armaduras: extraArmaduraArmaduras,
            Extra_armadura_escudos: extraArmaduraEscudos,
            Extra_armadura: extraArmadura,
            Extra_escuela: toNumber(raw?.Extras_soportados?.Extra_escuela, 0),
            Extra_habilidad: toNumber(raw?.Extras_soportados?.Extra_habilidad, 0),
            Extra_chakra: toNumber(raw?.Extras_soportados?.Extra_chakra, 0),
            Extra_fusion: toNumber(raw?.Extras_soportados?.Extra_fusion, 0),
            Extra_arma_natural: toNumber(raw?.Extras_soportados?.Extra_arma_natural, 0),
            Extra_ataque_especial: toNumber(raw?.Extras_soportados?.Extra_ataque_especial, 0),
            Extra_sortilega: toNumber(raw?.Extras_soportados?.Extra_sortilega, 0),
            Extra_clase_lanzadora: toNumber(raw?.Extras_soportados?.Extra_clase_lanzadora, 0),
            Extra_conjuro: toNumber(raw?.Extras_soportados?.Extra_conjuro, 0),
            Extra_dominio: toNumber(raw?.Extras_soportados?.Extra_dominio, 0),
            Extra_material: toNumber(raw?.Extras_soportados?.Extra_material, 0),
            Extra_energia: toNumber(raw?.Extras_soportados?.Extra_energia, 0),
        },
        Extras_disponibles: {
            Armas: normalizeExtraItemsApi(raw?.Extras_disponibles?.Armas),
            Armaduras: normalizeExtraItemsApi(raw?.Extras_disponibles?.Armaduras),
            Escuelas: normalizeExtraItemsApi(raw?.Extras_disponibles?.Escuelas),
            Habilidades: normalizeExtraItemsApi(raw?.Extras_disponibles?.Habilidades),
            Chakras: normalizeExtraItemsTraducibles(raw?.Extras_disponibles?.Chakras),
            Fusiones: normalizeExtraItemsTraducibles(raw?.Extras_disponibles?.Fusiones),
            Materiales: normalizeExtraItemsApi(raw?.Extras_disponibles?.Materiales),
            Energias: normalizeExtraItemsApi(raw?.Extras_disponibles?.Energias),
        },
        Extras_de_todo_el_catalogo: normalizeExtrasDeTodoElCatalogo(raw?.Extras_de_todo_el_catalogo),
        Modificadores: normalizeModificadores(raw?.Modificadores),
        Grados_especial: normalizeGradosEspecial(raw?.Grados_especial),
        Habilidades_otorgadas: normalizeHabilidadesOtorgadas(asStrictArray(raw?.Habilidades_otorgadas)),
        Competencias_otorgadas: normalizeCompetenciasOtorgadas(raw?.Competencias_otorgadas),
        Incarnum: normalizarDoteIncarnum(raw?.Incarnum),
        // Las dotes a las que sustituye en los prerrequisitos.
        Cuenta_como: idNombres(raw?.Cuenta_como),
        Salvaciones_condicionales: normalizeSalvacionesCondicionales(raw?.Salvaciones_condicionales),
        // Los trucos de más de su criatura (Truco adicional, 3; sin el dato, 0).
        Trucos_extra: Math.max(0, toNumber(raw?.Trucos_extra, 0)),
        Inteligencia_para_trucos: inteligenciaParaTrucos(raw?.Inteligencia_para_trucos),
        Mascota_nivel_efectivo: mascotaNivelEfectivo(raw?.Mascota_nivel_efectivo),
        Prerrequisitos: normalizePrerrequisitosApi(raw?.Prerrequisitos),
    };
}

export function normalizeDoteLegacy(raw: any): Dote {
    const extraArmaduraArmaduras = toNumber(
        raw?.Extras_soportados?.Extra_armadura_armaduras,
        toNumber(raw?.Extras_soportados?.Extra_armadura, 0)
    );
    const extraArmaduraEscudos = toNumber(
        raw?.Extras_soportados?.Extra_armadura_escudos,
        toNumber(raw?.Extras_soportados?.Extra_armadura, 0)
    );

    return {
        Id: toNumber(raw?.Id, 0),
        Nombre: toText(raw?.Nombre, ""),
        Descripcion: toText(raw?.Descripcion, ""),
        Beneficio: toText(raw?.Beneficio, ""),
        Normal: toText(raw?.Normal, ""),
        Especial: toText(raw?.Especial, ""),
        Manual: normalizeManualLegacy(raw?.Manual),
        Tipos: normalizeTiposLegacy(raw?.Tipos),
        Repetible: toNumber(raw?.Repetible, 0),
        Repetible_distinto_extra: toNumber(raw?.Repetible_distinto_extra, 0),
        Repetible_comb: toNumber(raw?.Repetible_comb, 0),
        Repetible_maximo: repetibleMaximo(raw?.Repetible_maximo),
        Comp_arma: toNumber(raw?.Comp_arma, 0),
        Oficial: toBoolean(raw?.Oficial),
        Espacio_conjuro_adicional: toBoolean(raw?.Espacio_conjuro_adicional),
        Conjuros_conocidos_adicionales: Math.max(0, toNumber(raw?.Conjuros_conocidos_adicionales, 0)),
        Resistencia_energia: Math.max(0, toNumber(raw?.Resistencia_energia, 0)),
        Extras_soportados: {
            Extra_arma: toNumber(raw?.Extras_soportados?.Extra_arma, 0),
            Extra_armadura_armaduras: extraArmaduraArmaduras,
            Extra_armadura_escudos: extraArmaduraEscudos,
            Extra_armadura: Math.max(extraArmaduraArmaduras, extraArmaduraEscudos),
            Extra_escuela: toNumber(raw?.Extras_soportados?.Extra_escuela, 0),
            Extra_habilidad: toNumber(raw?.Extras_soportados?.Extra_habilidad, 0),
            Extra_chakra: toNumber(raw?.Extras_soportados?.Extra_chakra, 0),
            Extra_fusion: toNumber(raw?.Extras_soportados?.Extra_fusion, 0),
            Extra_arma_natural: toNumber(raw?.Extras_soportados?.Extra_arma_natural, 0),
            Extra_ataque_especial: toNumber(raw?.Extras_soportados?.Extra_ataque_especial, 0),
            Extra_sortilega: toNumber(raw?.Extras_soportados?.Extra_sortilega, 0),
            Extra_clase_lanzadora: toNumber(raw?.Extras_soportados?.Extra_clase_lanzadora, 0),
            Extra_conjuro: toNumber(raw?.Extras_soportados?.Extra_conjuro, 0),
            Extra_dominio: toNumber(raw?.Extras_soportados?.Extra_dominio, 0),
            Extra_material: toNumber(raw?.Extras_soportados?.Extra_material, 0),
            Extra_energia: toNumber(raw?.Extras_soportados?.Extra_energia, 0),
        },
        Extras_disponibles: {
            Armas: normalizeExtraItemsLegacy(raw?.Extras_disponibles?.Armas),
            Armaduras: normalizeExtraItemsLegacy(raw?.Extras_disponibles?.Armaduras),
            Escuelas: normalizeExtraItemsLegacy(raw?.Extras_disponibles?.Escuelas),
            Habilidades: normalizeExtraItemsLegacy(raw?.Extras_disponibles?.Habilidades),
            Chakras: normalizeExtraItemsTraducibles(raw?.Extras_disponibles?.Chakras),
            Fusiones: normalizeExtraItemsTraducibles(raw?.Extras_disponibles?.Fusiones),
            Materiales: normalizeExtraItemsApi(raw?.Extras_disponibles?.Materiales),
            Energias: normalizeExtraItemsApi(raw?.Extras_disponibles?.Energias),
        },
        Extras_de_todo_el_catalogo: normalizeExtrasDeTodoElCatalogo(raw?.Extras_de_todo_el_catalogo),
        Modificadores: normalizeModificadores(raw?.Modificadores),
        Grados_especial: normalizeGradosEspecial(raw?.Grados_especial),
        Habilidades_otorgadas: normalizeHabilidadesOtorgadas(asArray(raw?.Habilidades_otorgadas)),
        Competencias_otorgadas: normalizeCompetenciasOtorgadas(raw?.Competencias_otorgadas),
        Incarnum: normalizarDoteIncarnum(raw?.Incarnum),
        // Las dotes a las que sustituye en los prerrequisitos.
        Cuenta_como: idNombres(raw?.Cuenta_como),
        Salvaciones_condicionales: normalizeSalvacionesCondicionales(raw?.Salvaciones_condicionales),
        Trucos_extra: Math.max(0, toNumber(raw?.Trucos_extra, 0)),
        Inteligencia_para_trucos: inteligenciaParaTrucos(raw?.Inteligencia_para_trucos),
        Mascota_nivel_efectivo: mascotaNivelEfectivo(raw?.Mascota_nivel_efectivo),
        Prerrequisitos: normalizePrerrequisitosLegacy(raw?.Prerrequisitos),
    };
}

function getEntidad(raw: any): "personaje" | "raza" | "plantilla" {
    if (raw?.Entidad === "raza")
        return "raza";
    if (raw?.Entidad === "plantilla")
        return "plantilla";
    return "personaje";
}

/**
 * El contexto de una dote de una raza, una plantilla o un personaje. Sin extra, la API (y la caché) dan `Extra` a
 * `null`: queda vacío, sin volver a poner el «No aplica» de antes (el borrador de la creación sí lo usa como suyo).
 */
export function normalizeContexto(raw: any): DoteContexto {
    const entidad = getEntidad(raw);
    // Su extra es un arma natural (F24): solo si es verdad, como lo da la API.
    const armaNatural = raw?.Extra_arma_natural === true ? { Extra_arma_natural: true as const } : {};

    if (entidad === "raza") {
        return {
            Entidad: "raza",
            Extra: raw?.Extra ?? "",
            Id_extra: toNumber(raw?.Id_extra, 0),
            Id_raza: toNumber(raw?.Id_raza, 0),
            ...armaNatural,
        };
    }

    if (entidad === "plantilla") {
        return {
            Entidad: "plantilla",
            Extra: raw?.Extra ?? "",
            Id_extra: toNumber(raw?.Id_extra, 0),
            Id_plantilla: toNumber(raw?.Id_plantilla, 0),
            Dg: toNumber(raw?.Dg, 0),
            Solo_si_cumple: raw?.Solo_si_cumple === true,
            Adicional: raw?.Adicional === true,
            ...armaNatural,
        };
    }

    return {
        Entidad: "personaje",
        Extra: raw?.Extra ?? "",
        Id_extra: toNumber(raw?.Id_extra, 0),
        Id_personaje: toNumber(raw?.Id_personaje, 0),
        Origen: raw?.Origen ?? "Desconocido",
        ...(raw?.Sin_prerrequisitos === true ? { Sin_prerrequisitos: true } : {}),
        // La dote elevada suspendida por una caída (`Contexto.Suspendida` de la ficha).
        ...(raw?.Suspendida === true ? { Suspendida: true } : {}),
        // La que eligió el compañero animal con sus DG.
        ...(toNumber(raw?.Dg, 0) > 0 ? { Dg: toNumber(raw?.Dg, 0) } : {}),
        // El nivel del espacio de conjuro de Capacidad de conjuros mejorada (reglas épicas, tanda 4).
        ...(raw?.Nivel_espacio_conjuro !== null && raw?.Nivel_espacio_conjuro !== undefined
            && Number.isFinite(Number(raw.Nivel_espacio_conjuro))
            ? { Nivel_espacio_conjuro: Math.max(0, Math.trunc(Number(raw.Nivel_espacio_conjuro))) } : {}),
        // La de un monstruo (`Entidad` «Monstruo»), la «(B)» de su bloque.
        ...(typeof raw?.Adicional === "boolean" ? { Adicional: raw.Adicional } : {}),
        ...armaNatural,
    };
}

/**
 * Si la dote de la ficha está suspendida (`Contexto.Suspendida`: la elevada tras una caída con `dotesElevadas` sin su
 * expiación, *Libro de obras elevadas*, pág. 39): no se puede usar ni cuenta como prerrequisito.
 */
export function esDoteSuspendida(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return (item?.Contexto as DoteContextoPersonaje | undefined)?.Suspendida === true;
}

/**
 * Si la dote de la ficha se puede usar y suma: ni la conserva sin sus prerrequisitos (`Contexto.Sin_prerrequisitos`) ni
 * está suspendida (`esDoteSuspendida`). Como `_cuenta` de `utils/totales_de_la_ficha.py` en la API.
 */
export function doteQueSeUsa(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return !esDoteSuspendida(item) && (item?.Contexto as DoteContextoPersonaje | undefined)?.Sin_prerrequisitos !== true;
}

/** `Mascota_nivel_efectivo` de la dote: las filas con su mascota y una suma de 1 o más. */
function mascotaNivelEfectivo(raw: any): DoteMascotaNivelEfectivo[] {
    return asArray(raw)
        .map((item: any) => ({
            Mascota: `${item?.Mascota ?? ''}`.trim() as DoteMascotaNivelEfectivo['Mascota'],
            Suma: toNumber(item?.Suma, 0),
            Hasta_nivel_personaje: toBoolean(item?.Hasta_nivel_personaje),
        }))
        .filter((fila) => (fila.Mascota === 'companero' || fila.Mascota === 'familiar') && fila.Suma > 0);
}

/** `Inteligencia_para_trucos` de la dote: `{ Inteligencia, Tipo }` con su tipo y una Inteligencia de 1 o más, o `null`. */
function inteligenciaParaTrucos(raw: any): Dote['Inteligencia_para_trucos'] {
    const inteligencia = toNumber(raw?.Inteligencia, 0);
    const tipo = idNombre(raw?.Tipo);
    return inteligencia > 0 && tipo ? { Inteligencia: inteligencia, Tipo: tipo } : null;
}

export function toDoteContextualArray(raw: any): DoteContextual[] {
    return asArray(raw).map(item => {
        const doteRaw = item?.Dote ?? item;
        const contextoRaw = item?.Contexto ?? item;
        return {
            Dote: normalizeDoteLegacy(doteRaw),
            Contexto: normalizeContexto(contextoRaw),
        };
    });
}

export function getOrigenFromContexto(ctx: DoteContexto): string {
    if (ctx.Entidad === "personaje" && ctx.Origen && ctx.Origen !== "")
        return ctx.Origen;
    return ctx.Entidad;
}

export function toDoteLegacyArray(ctx: DoteContextual[]): DoteLegacy[] {
    if (!Array.isArray(ctx))
        return [];

    return ctx.map(item => ({
        Nombre: item.Dote.Nombre,
        Descripcion: item.Dote.Descripcion,
        Beneficio: item.Dote.Beneficio,
        Pagina: item.Dote.Manual?.Pagina ?? 0,
        Extra: item.Contexto?.Extra ?? "",
        Origen: getOrigenFromContexto(item.Contexto),
        ...((item.Contexto as any)?.Sin_prerrequisitos === true ? { Sin_prerrequisitos: true } : {}),
    }));
}

/**
 * Los extras que lista una dote (`Extras_disponibles`) de armas, armaduras, escuelas y habilidades, en ese orden: los que
 * se pueden elegir con ella. Los chakras y las fusiones (Magic of Incarnum) no entran.
 */
export function extrasDisponiblesDeDote(dote: Pick<Dote, 'Extras_disponibles'> | null | undefined): DoteExtraItem[] {
    const disponibles = dote?.Extras_disponibles;
    return [
        ...(disponibles?.Armas ?? []),
        ...(disponibles?.Armaduras ?? []),
        ...(disponibles?.Escuelas ?? []),
        ...(disponibles?.Habilidades ?? []),
    ];
}

/**
 * Los extras de la dote `idDote` de `dotes` como opciones de un desplegable (`{ id, nombre }`, en el orden de
 * `extrasDisponiblesDeDote`): el «Extra» de las filas de dotes de la plantilla y el monstruo. Sin la dote, ninguno.
 */
export function opcionesDeExtrasDeDote(dotes: readonly Pick<Dote, 'Id' | 'Extras_disponibles'>[], idDote: number): { id: number; nombre: string; }[] {
    return extrasDisponiblesDeDote(dotes.find((dote) => dote.Id === idDote))
        .map((extra) => ({ id: toInt(extra.Id), nombre: toText(extra.Nombre) }))
        .filter((extra) => extra.id > 0);
}

/**
 * Los tipos de dote que tienen las dotes del catálogo (`Tipos` de cada una), sin repetir y por nombre: los tipos de
 * «Insertar/Modificar dote» y la «dote adicional de tipo» de la progresión de un racial. El 0 («Cualquiera», que en una
 * dote quería decir «sin segundo tipo») ya no sale en sus `Tipos`.
 */
export function tiposDeDoteDelCatalogo(dotes: readonly Pick<Dote, 'Tipos'>[] | null | undefined): { Id: number; Nombre: string; }[] {
    const porId = new Map<number, string>();
    (dotes ?? []).forEach((dote) => (dote?.Tipos ?? []).forEach((tipo) => {
        const id = toInt(tipo?.Id, -1);
        const nombre = toText(tipo?.Nombre).trim();
        if (id >= 0 && nombre.length > 0 && !porId.has(id))
            porId.set(id, nombre);
    }));
    return Array.from(porId, ([Id, Nombre]) => ({ Id, Nombre })).sort(porNombre);
}
