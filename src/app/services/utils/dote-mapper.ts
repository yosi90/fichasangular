import { modificadoresDeCaracteristicaDe } from 'src/app/services/utils/modificadores-de-caracteristica';
import { Dote, DoteCompetenciasOtorgadas, DoteConjuroElegido, DoteConjurosDeLista, DoteGradoEspecial, DoteHabilidadesDeClase, DoteModificadores, DoteExtraItem, DoteExtrasDeTodoElCatalogo, DoteHabilidadOtorgada, DoteMascotaNivelEfectivo, DoteSalvacionCondicional, DoteTipo } from "src/app/interfaces/dote";
import { DoteContexto, DoteContextoPersonaje, DoteContextual, DoteLegacy } from "src/app/interfaces/dote-contextual";
import { PrerrequisitoExclusiva } from "src/app/interfaces/prerrequisito";
import { idNombre, idNombres, textosNoVacios, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';
import { leerArmasNaturales } from './armas-naturales';
import { leerComodin } from './comodin';
import { banderasDeExtra } from './familias-de-extra';
import { porNombre } from './orden-texto';
import { normalizeManualApi, normalizeManualLegacy } from './manual-mapper';
import { normalizarDoteIncarnum, normalizarNombreTraducible } from './incarnum-mapper';
import { leerRequisitosDeExtra } from './requisitos-de-extras';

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
        ...(toText(item?.Detalle, "").trim() ? { Detalle: toText(item?.Detalle, "").trim() } : {}),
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
            ...(toBoolean(item?.Requiere_psionico) ? { Requiere_psionico: true } : {}),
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
            ...(toBoolean(item?.Requiere_psionico) ? { Requiere_psionico: true } : {}),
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
        Dragones: toBoolean(raw?.Dragones),
        Opciones: toBoolean(raw?.Opciones),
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

/** `Habilidades_de_clase` (de la API o de la caché, que no guarda los `null`); sin habilidades, `null`. */
function normalizeHabilidadesDeClase(raw: any): DoteHabilidadesDeClase | null {
    const habilidades = asArray(raw?.Habilidades).map((item: any) => ({
        Id_extra_de_la_dote: toIntOrNull(item?.Id_extra_de_la_dote),
        Id_habilidad: toIntOrNull(item?.Id_habilidad),
        Id_habilidad_custom: toIntOrNull(item?.Id_habilidad_custom),
        Habilidad: toNullableText(item?.Habilidad),
        Id_extra: toInt(item?.Id_extra, -1),
        Extra: toNullableText(item?.Extra),
        Solo_coste: toBoolean(item?.Solo_coste),
    }));
    return habilidades.length > 0 ? { Clases: idNombres(raw?.Clases), Habilidades: habilidades } : null;
}

/** `Conjuros_de_lista` (de la API o de la caché, que no guarda los `null`); sin conjuros, `null`. */
function normalizeConjurosDeLista(raw: any): DoteConjurosDeLista | null {
    const conjuros = asArray(raw?.Conjuros).map((item: any) => ({
        Id: toInt(item?.Id),
        Nombre: toText(item?.Nombre, ''),
        Nivel: toInt(item?.Nivel),
        Nota: toNullableText(item?.Nota),
        Clases: idNombres(item?.Clases),
    })).filter((item) => item.Id > 0);
    const tipo = toText(raw?.Tipo, '');
    return conjuros.length > 0 ? {
        Tipo: tipo === 'arcano' || tipo === 'divino' ? tipo : null,
        Nivel_minimo: toIntOrNull(raw?.Nivel_minimo),
        Clases: idNombres(raw?.Clases),
        Conjuros: conjuros,
    } : null;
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

/**
 * Un grupo de `exclusiva` (las dotes excluyentes; contenido de los manuales, lote 1): su id, su nombre y las otras dotes del
 * grupo con su id (las que no lo traen no cuentan), con lo demás (la `Frase`) tal cual. `lista` lee `Dotes`: estricta en
 * HTTP, permisiva en la caché.
 */
function normalizeExclusiva(item: any, lista: (raw: any) => any[]): PrerrequisitoExclusiva {
    return {
        ...(item && typeof item === "object" ? item : {}),
        Id_grupo: toNumber(item?.Id_grupo, 0),
        Grupo: toText(item?.Grupo, "").trim(),
        Dotes: lista(item?.Dotes)
            .map((dote: any) => ({ Id_dote: toNumber(dote?.Id_dote, 0), Nombre: toText(dote?.Nombre, "") }))
            .filter((dote) => dote.Id_dote > 0),
    };
}

function normalizePrerrequisitosApi(raw: any): { [key: string]: any[] } {
    const source = raw && typeof raw === "object" ? raw : {};
    const output: { [key: string]: any[] } = {};

    Object.keys(source).forEach(key => {
        const items = Array.isArray(source[key]) ? source[key] : [];
        output[key] = key === "exclusiva" ? items.map((item: any) => normalizeExclusiva(item, asStrictArray)) : items;
    });

    return output;
}

function normalizePrerrequisitosLegacy(raw: any): { [key: string]: any[] } {
    const source = raw && typeof raw === "object" ? raw : {};
    const output: { [key: string]: any[] } = {};

    Object.keys(source).forEach(key => {
        const items = Array.isArray(source[key]) ? source[key] : [];
        // En la RTDB, la lista de las otras dotes del grupo puede llegar como objeto.
        output[key] = key === "exclusiva" ? items.map((item: any) => normalizeExclusiva(item, asArray)) : items;
    });

    return output;
}

/** Las armas, las armaduras y sus grupos con los que da competencia la dote (`Competencias_otorgadas`). */
function normalizeCompetenciasOtorgadas(raw: any): DoteCompetenciasOtorgadas {
    const item = (valor: any) => ({ Id: toNumber(valor?.Id, 0), Nombre: toText(valor?.Nombre, "") });
    return {
        Armas: asArray(raw?.Armas).map((arma: any) => ({ ...item(arma), Arma_comodin: leerComodin(arma?.Arma_comodin) })),
        Grupos_arma: idNombres(raw?.Grupos_arma, { filtro: 'conIdONombre' }),
        Armaduras: asArray(raw?.Armaduras).map((armadura: any) => ({ ...item(armadura), Armadura_comodin: leerComodin(armadura?.Armadura_comodin) })),
        Grupos_armadura: idNombres(raw?.Grupos_armadura, { filtro: 'conIdONombre' }),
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

/** `Conjuro_elegido` (tanda 8h, E3): sin él, sin restricciones. */
export function normalizeConjuroElegido(raw: any): DoteConjuroElegido {
    const tipo = `${raw?.Tipo ?? ''}`.trim().toLowerCase();
    return {
        Tipo: tipo === 'arcano' || tipo === 'divino' ? tipo : null,
        Nivel_maximo: toNumberOrNull(raw?.Nivel_maximo),
        Coste_material_maximo: toNumberOrNull(raw?.Coste_material_maximo),
        Sin_coste_px: toBoolean(raw?.Sin_coste_px),
        Conocido: toBoolean(raw?.Conocido),
        ...(toBoolean(raw?.Sin_lanzarlo) ? { Sin_lanzarlo: true } : {}),
        Conjuros: asArray(raw?.Conjuros).map((c) => ({ Id: toNumber(c?.Id, 0), Nombre: `${c?.Nombre ?? ''}` }))
            .filter((c) => c.Id > 0),
    };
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
        Conjuro_elegido: normalizeConjuroElegido(raw?.Conjuro_elegido),
        Extras_soportados: {
            // Las banderas de una columna, de la tabla de las familias (`familias-de-extra.ts`); armaduras y escudos, aparte.
            ...banderasDeExtra(raw?.Extras_soportados),
            Extra_armadura_armaduras: extraArmaduraArmaduras,
            Extra_armadura_escudos: extraArmaduraEscudos,
            Extra_armadura: extraArmadura,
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
            Dragones: normalizeExtraItemsApi(raw?.Extras_disponibles?.Dragones),
            Opciones: normalizeExtraItemsApi(raw?.Extras_disponibles?.Opciones),
        },
        Extras_de_todo_el_catalogo: normalizeExtrasDeTodoElCatalogo(raw?.Extras_de_todo_el_catalogo),
        Tipos_arma_del_extra: idNombres(raw?.Tipos_arma_del_extra),
        Extra_arma_a_distancia: toBoolean(raw?.Extra_arma_a_distancia),
        Modificadores: normalizeModificadores(raw?.Modificadores),
        Grados_especial: normalizeGradosEspecial(raw?.Grados_especial),
        Habilidades_otorgadas: normalizeHabilidadesOtorgadas(asStrictArray(raw?.Habilidades_otorgadas)),
        Habilidades_de_clase: normalizeHabilidadesDeClase(raw?.Habilidades_de_clase),
        Conjuros_de_lista: normalizeConjurosDeLista(raw?.Conjuros_de_lista),
        Competencias_otorgadas: normalizeCompetenciasOtorgadas(raw?.Competencias_otorgadas),
        Armas_naturales: leerArmasNaturales(raw?.Armas_naturales),
        Incarnum: normalizarDoteIncarnum(raw?.Incarnum),
        // Las dotes a las que sustituye en los prerrequisitos.
        Cuenta_como: idNombres(raw?.Cuenta_como),
        Salvaciones_condicionales: normalizeSalvacionesCondicionales(raw?.Salvaciones_condicionales),
        // Los trucos de más de su criatura (Truco adicional, 3; sin el dato, 0).
        Trucos_extra: Math.max(0, toNumber(raw?.Trucos_extra, 0)),
        Inteligencia_para_trucos: inteligenciaParaTrucos(raw?.Inteligencia_para_trucos),
        Mascota_nivel_efectivo: mascotaNivelEfectivo(raw?.Mascota_nivel_efectivo),
        Prerrequisitos: normalizePrerrequisitosApi(raw?.Prerrequisitos),
        // Lo que pide elegir cada extra (caché `dotes` 37, tanda 11); solo si alguno pide algo.
        ...prerrequisitosPorExtra(raw?.Prerrequisitos_por_extra),
        ...sortilegasDeLaDote(raw?.Sortilegas),
        ...identidadQueDaLaDote(raw),
        ...modificadoresDeCaracteristicaDe(raw),
    };
}

/** El tipo de criatura y los subtipos que da la dote (o que quita), solo si hay alguno. */
function identidadQueDaLaDote(raw: any): Pick<Dote, 'Tipo_criatura' | 'Subtipos'> {
    const tipo = idNombre(raw?.Tipo_criatura);
    const subtipos = asArray(raw?.Subtipos)
        .map((s: any) => ({ Id: toNumber(s?.Id, 0), Nombre: toText(s?.Nombre, ''), Quita: toBoolean(s?.Quita), Condicion: toText(s?.Condicion, '').trim() || null }))
        .filter((s) => s.Id > 0);
    return { ...(tipo ? { Tipo_criatura: tipo } : {}), ...(subtipos.length > 0 ? { Subtipos: subtipos } : {}) };
}

/** Las aptitudes sortílegas que da la dote; en la RTDB faltan los `null`. */
function sortilegasDeLaDote(raw: unknown): Pick<Dote, 'Sortilegas'> {
    const filas = asArray(raw).filter((fila) => fila && typeof fila === 'object').map((fila: any) => {
        const dote = idNombre(fila.Mejora?.Dote);
        return {
            Conjuro: idNombre(fila.Conjuro),
            Nivel_lanzador: typeof fila.Nivel_lanzador === 'number' ? fila.Nivel_lanzador : toText(fila.Nivel_lanzador, '').trim(),
            Usos_diarios: toText(fila.Usos_diarios, '').trim(),
            Mejora: dote ? { Dote: dote, Usos_diarios: toText(fila.Mejora.Usos_diarios, '').trim() } : null,
        };
    });
    return filas.length > 0 ? { Sortilegas: filas } : {};
}

function prerrequisitosPorExtra(raw: unknown): Pick<Dote, 'Prerrequisitos_por_extra'> {
    const filas = (Array.isArray(raw) ? raw : []).flatMap((fila: any) => {
        const requisitos = leerRequisitosDeExtra(fila?.Prerrequisitos);
        return requisitos && toInt(fila?.Id_extra) > 0 ? [{ Id_extra: toInt(fila.Id_extra), Prerrequisitos: requisitos }] : [];
    });
    return filas.length > 0 ? { Prerrequisitos_por_extra: filas } : {};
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
        Conjuro_elegido: normalizeConjuroElegido(raw?.Conjuro_elegido),
        Extras_soportados: {
            ...banderasDeExtra(raw?.Extras_soportados),
            Extra_armadura_armaduras: extraArmaduraArmaduras,
            Extra_armadura_escudos: extraArmaduraEscudos,
            Extra_armadura: Math.max(extraArmaduraArmaduras, extraArmaduraEscudos),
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
            Dragones: normalizeExtraItemsApi(raw?.Extras_disponibles?.Dragones),
            Opciones: normalizeExtraItemsApi(raw?.Extras_disponibles?.Opciones),
        },
        Extras_de_todo_el_catalogo: normalizeExtrasDeTodoElCatalogo(raw?.Extras_de_todo_el_catalogo),
        Tipos_arma_del_extra: idNombres(raw?.Tipos_arma_del_extra),
        Extra_arma_a_distancia: toBoolean(raw?.Extra_arma_a_distancia),
        Modificadores: normalizeModificadores(raw?.Modificadores),
        Grados_especial: normalizeGradosEspecial(raw?.Grados_especial),
        Habilidades_otorgadas: normalizeHabilidadesOtorgadas(asArray(raw?.Habilidades_otorgadas)),
        Habilidades_de_clase: normalizeHabilidadesDeClase(raw?.Habilidades_de_clase),
        Conjuros_de_lista: normalizeConjurosDeLista(raw?.Conjuros_de_lista),
        Competencias_otorgadas: normalizeCompetenciasOtorgadas(raw?.Competencias_otorgadas),
        Armas_naturales: leerArmasNaturales(raw?.Armas_naturales),
        Incarnum: normalizarDoteIncarnum(raw?.Incarnum),
        // Las dotes a las que sustituye en los prerrequisitos.
        Cuenta_como: idNombres(raw?.Cuenta_como),
        Salvaciones_condicionales: normalizeSalvacionesCondicionales(raw?.Salvaciones_condicionales),
        Trucos_extra: Math.max(0, toNumber(raw?.Trucos_extra, 0)),
        Inteligencia_para_trucos: inteligenciaParaTrucos(raw?.Inteligencia_para_trucos),
        Mascota_nivel_efectivo: mascotaNivelEfectivo(raw?.Mascota_nivel_efectivo),
        Prerrequisitos: normalizePrerrequisitosLegacy(raw?.Prerrequisitos),
        ...sortilegasDeLaDote(raw?.Sortilegas),
        ...identidadQueDaLaDote(raw),
        ...modificadoresDeCaracteristicaDe(raw),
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
        // La de la tabla que pierde una ex clase (`Contexto.Perdida_por`; C1 de la revisión de la tanda 9).
        ...(textosNoVacios(raw?.Perdida_por).length > 0 ? { Perdida_por: textosNoVacios(raw?.Perdida_por) } : {}),
        // La que eligió el compañero animal con sus DG.
        ...(toNumber(raw?.Dg, 0) > 0 ? { Dg: toNumber(raw?.Dg, 0) } : {}),
        // La que da una aptitud con el extra de otra dote (tanda 10: Lanzamiento crítico); no se guarda.
        ...(toNumber(raw?.Derivada_de?.Aptitud?.Id, 0) > 0 ? { Derivada_de: {
            Aptitud: { Id: toNumber(raw.Derivada_de.Aptitud.Id, 0), Nombre: `${raw.Derivada_de.Aptitud?.Nombre ?? ''}` },
            Dote: { Id: toNumber(raw.Derivada_de?.Dote?.Id, 0), Nombre: `${raw.Derivada_de?.Dote?.Nombre ?? ''}` },
        } } : {}),
        // El nivel del espacio de conjuro de Capacidad de conjuros mejorada (reglas épicas, tanda 4).
        ...(raw?.Nivel_espacio_conjuro !== null && raw?.Nivel_espacio_conjuro !== undefined
            && Number.isFinite(Number(raw.Nivel_espacio_conjuro))
            ? { Nivel_espacio_conjuro: Math.max(0, Math.trunc(Number(raw.Nivel_espacio_conjuro))) } : {}),
        // La de un monstruo (`Entidad` «Monstruo»), la «(B)» de su bloque.
        ...(typeof raw?.Adicional === "boolean" ? { Adicional: raw.Adicional } : {}),
        // Las veces que su monstruo la tiene («Dureza (2)»; solo si son más de una; reglas épicas, tanda 8o).
        ...(toNumber(raw?.Veces, 1) > 1 ? { Veces: Math.trunc(toNumber(raw?.Veces, 1)) } : {}),
        // De qué monstruo es (`Entidad` «Monstruo»): la criatura del familiar la distingue de las suyas (tanda 8o).
        ...(toNumber(raw?.Id_monstruo, 0) > 0 ? { Id_monstruo: Math.trunc(toNumber(raw?.Id_monstruo, 0)) } : {}),
        ...armaNatural,
    };
}

/** Las veces que un monstruo tiene la dote (`Contexto.Veces`: «Dureza (2)», dos; sin él, una; tanda 8o). */
export function vecesDeLaDote(item: Pick<DoteContextual, 'Contexto'> | null | undefined): number {
    return Math.max(1, Math.trunc(toNumber(item?.Contexto?.Veces, 1)));
}

/**
 * Si la dote de la ficha está suspendida (`Contexto.Suspendida`: la elevada tras una caída con `dotesElevadas` sin su
 * expiación, *Libro de obras elevadas*, pág. 39): no se puede usar ni cuenta como prerrequisito.
 */
export function esDoteSuspendida(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return (item?.Contexto as DoteContextoPersonaje | undefined)?.Suspendida === true;
}

/**
 * Si la dote de la ficha la pierde por una ex clase (`Contexto.Perdida_por`: la de la tabla de una clase ex con
 * `Se_pierde_ex`; C1 de la revisión de la tanda 9): no se puede usar ni cuenta como prerrequisito.
 */
export function esDotePerdidaPorExClase(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return textosNoVacios((item?.Contexto as DoteContextoPersonaje | undefined)?.Perdida_por).length > 0;
}

/**
 * Si la dote de la ficha está fuera de uso por su estado, sin mirar sus prerrequisitos: suspendida (`esDoteSuspendida`) o
 * perdida por una ex clase (`esDotePerdidaPorExClase`). No cuenta como prerrequisito.
 */
export function esDoteSinUso(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return esDoteSuspendida(item) || esDotePerdidaPorExClase(item);
}

/**
 * Si la dote de la ficha se puede usar y suma: ni la conserva sin sus prerrequisitos (`Contexto.Sin_prerrequisitos`), ni
 * está suspendida, ni la ha perdido por una ex clase (`esDoteSinUso`). Como `dote_cuenta` de
 * `utils/totales_de_la_ficha.py` en la API.
 */
export function doteQueSeUsa(item: Pick<DoteContextual, 'Contexto'> | null | undefined): boolean {
    return !esDoteSinUso(item) && (item?.Contexto as DoteContextoPersonaje | undefined)?.Sin_prerrequisitos !== true;
}

/** `Mascota_nivel_efectivo` de la dote: las filas con su mascota y una suma de 1 o más. */
function mascotaNivelEfectivo(raw: any): DoteMascotaNivelEfectivo[] {
    return asArray(raw)
        .map((item: any) => ({
            Mascota: `${item?.Mascota ?? ''}`.trim() as DoteMascotaNivelEfectivo['Mascota'],
            Suma: toNumber(item?.Suma, 0),
            Hasta_nivel_personaje: toBoolean(item?.Hasta_nivel_personaje),
        }))
        .filter((fila) => (fila.Mascota === 'companero' || fila.Mascota === 'familiar' || fila.Mascota === 'montura') && fila.Suma > 0);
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
        ...(esDotePerdidaPorExClase(item) ? { Perdida_por: textosNoVacios((item.Contexto as any)?.Perdida_por) } : {}),
    }));
}

/**
 * Las listas de `Extras_disponibles` que se eligen con la dote, en este orden: armas, armaduras, escuelas, habilidades,
 * materiales, energías (tanda 8g), tipos de dragón y opciones con nombre. Los chakras y las fusiones (Magic of Incarnum) no entran. La recorren
 * `extrasDisponiblesDeDote` y los ids por clave del formulario de dotes (`idsDeExtrasDisponiblesPorClave`).
 */
export const LISTAS_DE_EXTRAS_DISPONIBLES = ['Armas', 'Armaduras', 'Escuelas', 'Habilidades', 'Materiales', 'Energias', 'Dragones', 'Opciones'] as const;
export type ListaDeExtrasDisponibles = typeof LISTAS_DE_EXTRAS_DISPONIBLES[number];

/**
 * Los extras que lista una dote (`Extras_disponibles`), todos seguidos en el orden de `LISTAS_DE_EXTRAS_DISPONIBLES`:
 * los que se pueden elegir con ella.
 */
export function extrasDisponiblesDeDote(dote: Pick<Dote, 'Extras_disponibles'> | null | undefined): DoteExtraItem[] {
    const disponibles = dote?.Extras_disponibles;
    return LISTAS_DE_EXTRAS_DISPONIBLES.flatMap((lista) => disponibles?.[lista] ?? []);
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
