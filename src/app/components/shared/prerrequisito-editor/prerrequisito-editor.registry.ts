import { TipoPrerrequisitoMutacion } from 'src/app/interfaces/razas-api';
import {
    PrerequisiteCatalogContext,
    PrerequisiteCatalogItem,
    PrerequisiteCatalogKey,
    PrerequisiteEditorDefinition,
    PrerequisiteEditorKind,
    PrerequisiteField,
    PrerequisiteFieldValue,
    PrerequisiteRowModel,
    PrerequisiteType,
    TipoEditorMutacion,
} from './prerrequisito-editor.models';
import { idsUnicosOrdenados, toArray, toBoolean, toInt, toIntOrNull } from 'src/app/services/utils/normalizacion';
import { nombreTipoPrerrequisito } from 'src/app/services/utils/prerrequisito-frase';

function withOpcional(base: Record<string, any>, payload: Record<string, any>): Record<string, any> {
    const out = { ...base };
    Object.keys(payload).forEach((key) => {
        const value = payload[key];
        if (value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)))
            return;
        out[key] = value;
    });
    return out;
}

function createDefaultRow(type: PrerequisiteType): PrerequisiteRowModel {
    return {
        uid: `pre_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        tipo: type,
        id: 0,
        valor: 1,
        opcional: 0,
        id_extra: null,
        repetido: 1,
        requiere_extra: false,
        salvacion_tipo: 'fortaleza',
        id_destino: 0,
    };
}

function buildBase(row: PrerequisiteRowModel): Record<string, any> {
    const opcional = Math.max(0, toInt(row.opcional, 0));
    return opcional > 0 ? { Opcional: opcional } : {};
}

function isValueOnlyComplete(row: PrerequisiteRowModel): boolean {
    return toInt(row.valor, 0) > 0;
}

function isCatalogOnlyComplete(row: PrerequisiteRowModel): boolean {
    return toInt(row.id, 0) > 0;
}

function isCatalogValueComplete(row: PrerequisiteRowModel): boolean {
    return toInt(row.id, 0) > 0 && toInt(row.valor, 0) > 0;
}

/** Los campos propios de una fila nueva. */
function camposIniciales(fields: readonly PrerequisiteField[]): Record<string, PrerequisiteFieldValue> {
    return Object.fromEntries(fields.map((campo) => [campo.clave,
        campo.inicial ?? (campo.tipo === 'marca' ? false : campo.tipo === 'lista' ? [] : null)]));
}

/** Lo que vale un campo propio de una fila; `null`, vacío. */
function valorDeCampo(campo: PrerequisiteField, row: PrerequisiteRowModel): PrerequisiteFieldValue {
    const valor = row.campos?.[campo.clave] ?? null;
    return valor === '' ? null : valor;
}

function campoCompleto(campo: PrerequisiteField, row: PrerequisiteRowModel): boolean {
    const valor = valorDeCampo(campo, row);
    if (campo.tipo === 'marca' || campo.tipo === 'lista')
        return true;
    if (valor === null)
        return campo.vacio !== undefined;
    if (campo.tipo === 'catalogo')
        return toInt(valor, 0) > 0;
    return campo.tipo !== 'numero' || toInt(valor, -1) >= (campo.minimo ?? 0) && toInt(valor, -1) <= (campo.maximo ?? Infinity);
}

/** Los campos propios de la fila con las claves de la API. */
function payloadDeCampos(fields: readonly PrerequisiteField[], row: PrerequisiteRowModel, context: PrerequisiteCatalogContext): Record<string, any> {
    return Object.fromEntries(camposDelEditor(fields, context).map((campo) => {
        const valor = valorDeCampo(campo, row);
        if (campo.tipo === 'marca')
            return [campo.clave, valor === true];
        if (campo.tipo === 'lista')
            return [campo.clave, idsUnicosOrdenados(valor as number[] | null, 0).map((Id) => ({ Id }))];
        return [campo.clave, valor !== null && campo.referencia ? { Id: valor } : valor];
    }));
}

/** Los campos propios que admite quien edita: sin los de las clases en los demás. */
export function camposDelEditor(fields: readonly PrerequisiteField[] | undefined, context: PrerequisiteCatalogContext | null | undefined): PrerequisiteField[] {
    return (fields ?? []).filter((campo) => !campo.soloClase || context?.admiteCamposDeClase?.() === true);
}

/** Los campos propios leídos de un prerrequisito de la API. */
export function camposDeLectura(fields: readonly PrerequisiteField[], item: Record<string, any> | null | undefined): Record<string, PrerequisiteFieldValue> {
    return Object.fromEntries(fields.map((campo): [string, PrerequisiteFieldValue] => {
        const crudo = item?.[campo.clave] ?? null;
        if (campo.tipo === 'marca')
            return [campo.clave, toBoolean(crudo)];
        if (campo.tipo === 'lista')
            return [campo.clave, toArray<any>(crudo).map((x) => toInt(x?.Id ?? x, -1)).filter((id) => id >= 0)];
        if (campo.tipo === 'opciones')
            return [campo.clave, `${crudo ?? ''}`.trim().toLowerCase() || null];
        const numero = toIntOrNull(campo.referencia ? crudo?.Id : crudo);
        return [campo.clave, campo.tipo === 'catalogo' && !numero ? null : numero];
    }));
}

function buildCatalogPayload(
    row: PrerequisiteRowModel,
    context: PrerequisiteCatalogContext
): Record<string, any> | null {
    const tipo = row.tipo;
    const id = toInt(row.id, 0);
    const valor = toInt(row.valor, 0);
    const base = buildBase(row);

    if (tipo === 'actitud_prohibido' || tipo === 'actitud_requerido')
        return { ...base, Id_actitud: id, Actitud: context.getCatalogName(tipo, id) };
    if (tipo === 'alineamiento_prohibido' || tipo === 'alineamiento_requerido')
        return { ...base, Id_alineamiento: id, Alineamiento: context.getCatalogName(tipo, id) };
    if (tipo === 'aptitud_especial')
        return { ...base, Id_aptitud_especial: id, Aptitud_especial: context.getCatalogName(tipo, id) };
    if (tipo === 'caracteristica') {
        const maximo = toInt(row.maximo, 0);
        return { ...base, Id_caracteristica: id, Caracteristica: context.getCatalogName(tipo, id), Cantidad: valor, ...(maximo > 0 ? { Maximo: maximo } : {}) };
    }
    if (tipo === 'clase_especial')
        return withOpcional(base, { Id_especial: id, Clase_especial: context.getCatalogName(tipo, id), Id_extra: row.id_extra });
    if (tipo === 'competencia_arma')
        return { ...base, Id_arma: id, Arma: context.getCatalogName(tipo, id) };
    if (tipo === 'competencia_armadura')
        return { ...base, Id_armadura: id, Armadura: context.getCatalogName(tipo, id) };
    if (tipo === 'competencia_grupo_arma')
        return { ...base, Id_grupo: id, Grupo: context.getCatalogName(tipo, id) };
    if (tipo === 'competencia_grupo_armadura')
        return { ...base, Id_grupo: id, Grupo: context.getCatalogName(tipo, id) };
    if (tipo === 'conjuros_escuela')
        return { ...base, Id_escuela: id, Escuela: context.getCatalogName(tipo, id), Cantidad: valor };
    if (tipo === 'conjuro_conocido')
        return { ...base, Id_conjuro: id, Conjuro: context.getCatalogName(tipo, id), Tipo_lanzamiento: row.tipo_lanzamiento ?? null };
    if (tipo === 'conocer_poder_psionico')
        return { ...base, Id_conjuro: id, Conjuro: context.getCatalogName(tipo, id) };
    if (tipo === 'enemigo_predilecto')
        return { ...base, Id_enemigo: id, Enemigo: context.getCatalogName(tipo, id) };
    if (tipo === 'dominio')
        return { ...base, Id_dominio: id, Dominio: context.getCatalogName(tipo, id) };
    if (tipo === 'dote')
        return withOpcional(base, {
            Id_dote_prerrequisito: id,
            Dote_prerrequisito: context.getCatalogName(tipo, id),
            // 0 y 1 son «una vez»; el 0 de los datos cargados por script se devuelve tal cual (una fila nueva lleva 1).
            Repetido: Math.max(0, toInt(row.repetido, 1)),
            Id_extra: row.id_extra,
            ...(row.arma_deidad === true ? { Extra_arma_deidad: true } : {}),
        });
    if (tipo === 'escuela_nivel')
        return { ...base, Id_escuela: id, Escuela: context.getCatalogName(tipo, id), Nivel: valor };
    if (tipo === 'habilidad') {
        // Los extras pedidos van solo con «requiere extra» (la API rechaza extras sin él y «requiere extra» sin extras).
        const extras = row.requiere_extra ? idsUnicosOrdenados(row.extras, 0) : [];
        return {
            ...base,
            Id_habilidad: id,
            Habilidad: context.getCatalogName(tipo, id),
            Cantidad: valor,
            Requiere_extra: row.requiere_extra,
            ...(row.custom === true ? { Custom: true } : {}),
            ...(extras.length > 0 ? { Extras: extras } : {}),
        };
    }
    if (tipo === 'idioma')
        return { ...base, Id_idioma: id, Idioma: context.getCatalogName(tipo, id) };
    if (tipo === 'lanz_espontaneo' || tipo === 'poder_lanzar_conjuro' || tipo === 'sortilega_conjuro')
        return { ...base, Id_conjuro: id, Conjuro: context.getCatalogName(tipo, id) };
    if (tipo === 'limite_tipo_dote')
        return { ...base, Id_tipo: id, Tipo_dote: context.getCatalogName(tipo, id) };
    if (tipo === 'nivel_de_clase')
        return { ...base, Id_clase: id, Clase: context.getCatalogName(tipo, id), Nivel: valor };
    // Con esos niveles de la clase, sin los demás prerrequisitos (Precisión asombrosa, explorador 11; tanda 8e): sin grupo.
    if (tipo === 'alternativa_clase')
        return { Id_clase: id, Clase: context.getCatalogName(tipo, id), Nivel: valor };
    // Ser ex de esa clase y, si lo pide, que le diera conjuros de ese nivel (el asolador; tanda 8d).
    if (tipo === 'ex_clase') {
        return { ...base, Id_clase: id, Clase: context.getCatalogName(tipo, id), Nivel_conjuro: toIntOrNull(row.nivel_conjuro) };
    }
    if (tipo === 'raza')
        return { ...base, Id_raza: id, Raza: context.getCatalogName(tipo, id) };
    if (tipo === 'no_raza')
        return { ...base, Id_raza: id, Raza: context.getCatalogName(tipo, id) };
    if (tipo === 'racial')
        return { ...base, Id_racial: id, Racial: context.getCatalogName(tipo, id) };
    if (tipo === 'deidad')
        return { ...base, Id_deidad: id, Deidad: context.getCatalogName(tipo, id) };
    if (tipo === 'plantilla') {
        // Con el subtipo de la criatura a la que se aplica (Herencia humana: el humano semidragón); sin él, cualquiera.
        const subtipo = toInt(row.id_destino, 0);
        return {
            ...base,
            Id_plantilla: id,
            Plantilla: context.getCatalogName(tipo, id),
            Id_subtipo: subtipo > 0 ? subtipo : null,
            Subtipo: subtipo > 0 ? context.getCatalogName('subtipo', subtipo) : null,
        };
    }
    if (tipo === 'region') {
        // Con la raza que la acompaña (las regionales de Faerûn: «elfo de Aglarond»; API 1.79.0); sin ella, cualquiera.
        const raza = toInt(row.id_destino, 0);
        return {
            ...base,
            Id_region: id,
            Region: context.getCatalogName(tipo, id),
            Id_raza: raza > 0 ? raza : null,
            Raza: raza > 0 ? context.getCatalogName('raza', raza) : null,
        };
    }
    if (tipo === 'salvacion_minimo') {
        const payload = { ...base, Fortaleza: 0, Reflejos: 0, Voluntad: 0 };
        if (row.salvacion_tipo === 'fortaleza')
            payload.Fortaleza = valor;
        else if (row.salvacion_tipo === 'reflejos')
            payload.Reflejos = valor;
        else
            payload.Voluntad = valor;
        return payload;
    }
    if (tipo === 'tamano_maximo' || tipo === 'tamano_minimo')
        return { ...base, Id_tamano: id, Tamano: context.getCatalogName(tipo, id) };
    if (tipo === 'subtipo' || tipo === 'subtipo_prohibido')
        return { ...base, Id_subtipo: id, Subtipo: context.getCatalogName(tipo, id) };
    if (tipo === 'criaturas_compatibles') {
        const destino = toInt(row.id_destino, 0);
        return {
            ...base,
            Id_tipo_compatible: id,
            Tipo_compatible: context.getCatalogName(tipo, id),
            Id_tipo_nuevo: destino,
            Tipo_nuevo: context.getCatalogName(tipo, destino),
        };
    }
    if (tipo === 'tipo_criatura' || tipo === 'tipo_criatura_prohibido')
        return { ...base, Id_tipo: id, Tipo: context.getCatalogName(tipo, id) };
    // Cuántas dotes de ese tipo (Metamagia mejorada: cuatro metamágicas; tanda 8a de las reglas épicas), 1 o más.
    if (tipo === 'tipo_dote')
        return { ...base, Id_tipo: id, Tipo_dote: context.getCatalogName(tipo, id), Cantidad: Math.max(1, valor) };
    return null;
}

function buildValuePayload(row: PrerequisiteRowModel): Record<string, any> {
    const tipo = row.tipo;
    const valor = toInt(row.valor, 0);
    const base = buildBase(row);

    // Con `Cantidad`, también las dotes de monstruo (catalogos.md, «Los prerrequisitos de las dotes de monstruo»).
    if (tipo === 'ataque_base' || tipo === 'dg' || tipo === 'nivel' || tipo === 'nivel_max' || tipo === 'reserva_psionica'
        || tipo === 'armas_naturales' || tipo === 'volar' || tipo === 'armadura_natural' || tipo === 'ataque_especial'
        || tipo === 'trucos' || tipo === 'manos_minimas' || tipo === 'nadar' || tipo === 'dominios_minimos')
        return { ...base, Cantidad: valor };
    if (tipo === 'sortilega')
        return { ...base, Nivel_lanzador: valor };

    return { ...base, Nivel: valor };
}

function buildFlagPayload(row: PrerequisiteRowModel): Record<string, any> {
    const base = buildBase(row);
    return Object.keys(base).length > 0 ? base : { Activo: true };
}

function definition(
    type: PrerequisiteType,
    editorKind: PrerequisiteEditorKind,
    config: Partial<Omit<PrerequisiteEditorDefinition, 'type' | 'label' | 'editorKind' | 'isComplete' | 'toPayload' | 'createDefaultRow'>> & {
        isComplete?: PrerequisiteEditorDefinition['isComplete'];
        toPayload?: PrerequisiteEditorDefinition['toPayload'];
    } = {}
): PrerequisiteEditorDefinition {
    const fields = config.fields ?? [];
    const completo = config.isComplete ?? (() => true);
    const cuerpo = config.toPayload ?? ((row) => editorKind === 'fields-only' ? buildBase(row) : null);
    return {
        type,
        // El nombre del tipo es el de `GET /prerrequisitos/tipos` (la clave del editor es la de la API); se lee cada vez
        // porque la ruta responde después de construir el registro.
        get label(): string {
            return nombreTipoPrerrequisito(type);
        },
        editorKind,
        requiredCatalogs: config.requiredCatalogs ?? [],
        catalogLabel: config.catalogLabel,
        valueLabel: config.valueLabel,
        usesSaveSelector: config.usesSaveSelector,
        supportsCastingType: config.supportsCastingType,
        supportsSpellLevel: config.supportsSpellLevel,
        supportsRepeated: config.supportsRepeated,
        supportsExtraSelector: config.supportsExtraSelector,
        supportsCatalogExtraOptions: config.supportsCatalogExtraOptions,
        supportsRequiresExtra: config.supportsRequiresExtra,
        supportsMaximum: config.supportsMaximum,
        textMaxLength: config.textMaxLength,
        withoutOptionalGroup: config.withoutOptionalGroup,
        comodinLabel: config.comodinLabel,
        fields: config.fields,
        isComplete: (row) => (completo(row) || config.comodinLabel !== undefined && row.comodin === true && (!config.valueLabel || toInt(row.valor, 0) > 0))
            && fields.every((campo) => campoCompleto(campo, row)),
        toPayload: (row, context) => {
            const entrada = cuerpo(row, context);
            return entrada && fields.length > 0 ? { ...entrada, ...payloadDeCampos(fields, row, context) } : entrada;
        },
        createDefaultRow: () => ({ ...createDefaultRow(type), ...(fields.length > 0 ? { campos: camposIniciales(fields) } : {}) }),
    };
}

const TIPOS_DE_MAGIA: NonNullable<PrerequisiteField['opciones']> = [{ valor: 'arcano', nombre: 'Arcanos' }, { valor: 'divino', nombre: 'Divinos' }];

/** Solo de quien toma esa variante de la clase (el señor de los animales: «Trepar 4 rangos», el de los primates). */
const CAMPO_VARIANTE: PrerequisiteField = {
    clave: 'Variante', etiqueta: 'Solo con la variante', tipo: 'catalogo', catalogo: 'variantes', vacio: 'Cualquiera', referencia: true, soloClase: true,
};

/** «De ellos, tantos de tal nivel»: las dos cifras o ninguna; y el mismo descriptor, de los de la lista (`_comprobar_conjuros` de la API). */
function conjurosCompletos(row: PrerequisiteRowModel): boolean {
    const { Cantidad, Cantidad_superior, Nivel_superior, Mismo_descriptor, Descriptores } = row.campos ?? {};
    return (Cantidad_superior === null) === (Nivel_superior === null)
        && toInt(Cantidad_superior, 0) <= toInt(Cantidad, 0)
        && (Mismo_descriptor !== true || toArray(Descriptores).length > 0);
}

export const PREREQUISITE_EDITOR_DEFINITIONS: PrerequisiteEditorDefinition[] = [
    definition('actitud_prohibido', 'catalog-only', {
        catalogLabel: 'Actitud',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('actitud_requerido', 'catalog-only', {
        catalogLabel: 'Actitud',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('alineamiento_prohibido', 'catalog-only', {
        requiredCatalogs: ['alineamientos'],
        catalogLabel: 'Alineamiento',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('alineamiento_requerido', 'catalog-only', {
        requiredCatalogs: ['alineamientos'],
        catalogLabel: 'Alineamiento',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('aptitud_especial', 'catalog-only', {
        requiredCatalogs: ['aptitudes_especiales'],
        catalogLabel: 'Aptitud especial',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('ataque_base', 'value-only', {
        valueLabel: 'Ataque base minimo',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('caracteristica', 'catalog-plus-value', {
        catalogLabel: 'Característica',
        valueLabel: 'Puntuacion minima',
        supportsMaximum: true,
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('clase_especial', 'catalog-plus-special', {
        requiredCatalogs: ['especiales', 'extras'],
        catalogLabel: 'Especial',
        supportsExtraSelector: true,
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('competencia_arma', 'catalog-only', {
        requiredCatalogs: ['armas'],
        catalogLabel: 'Arma',
        comodinLabel: 'El arma elegida',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('competencia_armadura', 'catalog-only', {
        requiredCatalogs: ['armaduras'],
        catalogLabel: 'Armadura',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('competencia_grupo_arma', 'catalog-only', {
        requiredCatalogs: ['grupos_arma'],
        catalogLabel: 'Grupo arma',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('competencia_grupo_armadura', 'catalog-only', {
        requiredCatalogs: ['grupos_armadura'],
        catalogLabel: 'Grupo armadura',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Ser competente con tantas armas de un grupo o del otro (el arcanamach suelio, El arcano completo, pág. 29).
    definition('competencia_armas', 'fields-only', {
        requiredCatalogs: ['grupos_arma'],
        fields: [
            { clave: 'Cantidad', etiqueta: 'Cuántas armas', tipo: 'numero', minimo: 1, inicial: 1 },
            { clave: 'Id_grupo_arma', etiqueta: 'Del grupo', tipo: 'catalogo', catalogo: 'grupos_arma' },
            { clave: 'Id_grupo_arma2', etiqueta: 'O del grupo', tipo: 'catalogo', catalogo: 'grupos_arma', vacio: 'Solo del primero' },
        ],
    }),
    // Poder lanzar tantos conjuros (el archimago, Guía del Dungeon Master, pág. 176).
    definition('conjuros', 'fields-only', {
        requiredCatalogs: ['escuelas', 'descriptores', 'dominios'],
        isComplete: conjurosCompletos,
        fields: [
            { clave: 'Cantidad', etiqueta: 'Cuántos conjuros', tipo: 'numero', minimo: 1, inicial: 1 },
            { clave: 'Tipo_lanzamiento', etiqueta: 'Arcanos o divinos', tipo: 'opciones', opciones: TIPOS_DE_MAGIA, vacio: 'Cualquiera' },
            { clave: 'Nivel_minimo', etiqueta: 'De nivel, como mínimo', tipo: 'numero', minimo: 0, maximo: 9, inicial: 0 },
            { clave: 'Cantidad_superior', etiqueta: 'De ellos, cuántos', tipo: 'numero', minimo: 1, vacio: 'Opcional' },
            { clave: 'Nivel_superior', etiqueta: 'De nivel, como mínimo', tipo: 'numero', minimo: 1, maximo: 9, vacio: 'Opcional' },
            { clave: 'Escuelas', etiqueta: 'Escuelas', tipo: 'lista', catalogo: 'escuelas', vacio: 'Cualquiera' },
            { clave: 'Descriptores', etiqueta: 'Descriptores', tipo: 'lista', catalogo: 'descriptores', vacio: 'Cualquiera' },
            { clave: 'Dominios', etiqueta: 'Dominios', tipo: 'lista', catalogo: 'dominios', vacio: 'Cualquiera' },
            { clave: 'Escuelas_distintas', etiqueta: 'Cada uno de una escuela', tipo: 'marca' },
            { clave: 'Mismo_descriptor', etiqueta: 'Todos con el mismo descriptor', tipo: 'marca' },
        ],
    }),
    // Tener ese enemigo predilecto (el cazador de leviatanes).
    definition('enemigo_predilecto', 'catalog-only', {
        requiredCatalogs: ['enemigos_predilectos'],
        catalogLabel: 'Enemigo predilecto',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Preparar los conjuros (el geómetra) o lanzarlos sin prepararlos (el discípulo del dragón).
    definition('forma_de_lanzar', 'fields-only', {
        fields: [
            {
                clave: 'Forma', etiqueta: 'Cómo lanza', tipo: 'opciones',
                opciones: [{ valor: 'preparada', nombre: 'Prepara sus conjuros' }, { valor: 'espontanea', nombre: 'Espontáneamente' }],
            },
            {
                clave: 'Tipo', etiqueta: 'Arcanos o divinos', tipo: 'opciones', inicial: 'cualquiera',
                opciones: [{ valor: 'cualquiera', nombre: 'Cualquiera' }, ...TIPOS_DE_MAGIA],
            },
        ],
    }),
    // Lanzar ya el nivel más alto de la tabla de una clase (Capacidad de conjuros mejorada); solo lo piden las dotes.
    definition('lanzar_nivel_maximo', 'fields-only', {
        fields: [
            {
                clave: 'Tipo', etiqueta: 'De una clase de conjuros', tipo: 'opciones', inicial: 'cualquiera',
                opciones: [{ valor: 'cualquiera', nombre: 'Arcanos o divinos' }, ...TIPOS_DE_MAGIA, { valor: 'psionico', nombre: 'Poderes psiónicos' }],
            },
        ],
    }),
    definition('conjuros_escuela', 'catalog-plus-value', {
        requiredCatalogs: ['escuelas'],
        catalogLabel: 'Escuela',
        valueLabel: 'Cantidad minima',
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('conjuro_conocido', 'catalog-only', {
        requiredCatalogs: ['conjuros'],
        catalogLabel: 'Conjuro',
        supportsCastingType: true,
        fields: [{ clave: 'En_su_lista', etiqueta: 'Basta con que esté en su lista', tipo: 'marca', soloClase: true }],
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('conocer_poder_psionico', 'catalog-only', {
        requiredCatalogs: ['conjuros'],
        catalogLabel: 'Poder',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('criaturas_compatibles', 'catalog-pair', {
        requiredCatalogs: ['tipos_criatura'],
        catalogLabel: 'Tipo de criatura',
        valueLabel: 'Pasa a ser',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Las dotes de monstruo (*Manual de monstruos*, cap. 6; Truco adicional): un mínimo de lo de la criatura.
    definition('volar', 'value-only', {
        valueLabel: 'Velocidad de vuelo minima (pies)',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('nadar', 'value-only', {
        valueLabel: 'Velocidad de nado minima (pies)',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // Dominios a los que accede, sean cuales sean (Dominios espontáneos, El campeón completo, pág. 62; API 1.85.0).
    definition('dominios_minimos', 'value-only', {
        valueLabel: 'Dominios minimos',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // Un conjuro concreto como aptitud sortílega (Intensificar la oscuridad; API 1.85.0).
    definition('sortilega_conjuro', 'catalog-only', {
        requiredCatalogs: ['conjuros'],
        catalogLabel: 'Conjuro',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('armadura_natural', 'value-only', {
        valueLabel: 'Armadura natural minima',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('sortilega', 'value-only', {
        valueLabel: 'Nivel de lanzador minimo',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('ataque_especial', 'value-only', {
        valueLabel: 'Ataques especiales minimos',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('trucos', 'value-only', {
        valueLabel: 'Trucos conocidos minimos',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // Manos mínimas de la raza (Combate con múltiples armas, tres o más; N3).
    definition('manos_minimas', 'value-only', {
        valueLabel: 'Manos minimas',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // Armas naturales mínimas (Ataque múltiple, tres o más): las cuenta la creación en la raza y sus plantillas.
    definition('armas_naturales', 'value-only', {
        valueLabel: 'Armas naturales minimas',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('dg', 'value-only', {
        valueLabel: 'DG minimos',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // El género sale del catálogo `genero` (`GET /generos`); la clase lo lee con `Id_genero` (o `Genero`, su id).
    definition('genero', 'catalog-only', {
        requiredCatalogs: ['generos'],
        catalogLabel: 'Genero',
        isComplete: isCatalogOnlyComplete,
        toPayload: (row) => ({ ...buildBase(row), Id_genero: toInt(row.id, 0) }),
    }),
    definition('dominio', 'catalog-only', {
        requiredCatalogs: ['dominios'],
        catalogLabel: 'Dominio',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('dote', 'catalog-plus-special', {
        requiredCatalogs: ['dotes'],
        catalogLabel: 'Dote',
        supportsRepeated: true,
        supportsExtraSelector: true,
        supportsCatalogExtraOptions: true,
        fields: [CAMPO_VARIANTE],
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('escuela_nivel', 'catalog-plus-value', {
        requiredCatalogs: ['escuelas'],
        catalogLabel: 'Escuela',
        comodinLabel: 'Cualquier escuela',
        valueLabel: 'Nivel minimo',
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('habilidad', 'catalog-plus-value', {
        requiredCatalogs: ['habilidades'],
        catalogLabel: 'Habilidad',
        valueLabel: 'Rangos minimos',
        supportsRequiresExtra: true,
        fields: [CAMPO_VARIANTE],
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('idioma', 'catalog-only', {
        requiredCatalogs: ['idiomas'],
        catalogLabel: 'Idioma',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('lanz_espontaneo', 'catalog-only', {
        requiredCatalogs: ['conjuros'],
        catalogLabel: 'Conjuro',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Poder lanzar un conjuro, de la forma que sea (las dotes de los manuales; API 1.79.0).
    definition('poder_lanzar_conjuro', 'catalog-only', {
        requiredCatalogs: ['conjuros'],
        catalogLabel: 'Conjuro',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('lanzador_arcano', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('lanzador_divino', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('lanzador_psionico', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('lanzar_conjuros_arcanos_nivel', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('lanzar_conjuros_divinos_nivel', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('lanzar_poder_psionico_nivel', 'value-only', {
        valueLabel: 'Nivel',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    // No tener otra dote de ese tipo (una sola dote regional); la API no guarda cantidad.
    definition('limite_tipo_dote', 'catalog-only', {
        requiredCatalogs: ['tipos_dote'],
        catalogLabel: 'Tipo dote',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('nivel', 'value-only', {
        valueLabel: 'Nivel minimo personaje',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('nivel_de_clase', 'catalog-plus-value', {
        requiredCatalogs: ['clases'],
        catalogLabel: 'Clase',
        valueLabel: 'Nivel minimo clase',
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    // Los niveles de una clase con los que la dote se toma sin los demás prerrequisitos (Precisión asombrosa; tanda 8e).
    definition('alternativa_clase', 'catalog-plus-value', {
        requiredCatalogs: ['clases'],
        catalogLabel: 'Clase',
        valueLabel: 'Nivel de la clase',
        isComplete: isCatalogValueComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('nivel_lanzador', 'value-only', {
        valueLabel: 'Nivel de lanzador minimo',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('nivel_max', 'value-only', {
        valueLabel: 'Nivel maximo personaje',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('poder_seleccionar_companero', 'flag-only', {
        // Con condición, el que tiene ha de cumplirla (el jinete escolta, el guardián de las olas).
        fields: [{
            clave: 'Condicion', etiqueta: 'Cómo ha de ser', tipo: 'opciones', vacio: 'Cualquiera',
            opciones: [{ valor: 'montable', nombre: 'Más grande que el personaje' }, { valor: 'acuatico', nombre: 'Acuático o que nade' }],
        }],
        isComplete: () => true,
        toPayload: (row) => buildFlagPayload(row),
    }),
    definition('poder_seleccionar_familiar', 'flag-only', {
        isComplete: () => true,
        toPayload: (row) => buildFlagPayload(row),
    }),
    definition('raza', 'catalog-only', {
        requiredCatalogs: ['razas'],
        catalogLabel: 'Raza',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('no_raza', 'catalog-only', {
        requiredCatalogs: ['razas'],
        catalogLabel: 'Raza',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // La deidad tutelar que pide una clase (la Hoja brillante de Heironeous, El divino completo, pág. 46).
    definition('deidad', 'catalog-only', {
        requiredCatalogs: ['deidades'],
        catalogLabel: 'Deidad',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Tener una deidad tutelar, cualquiera (el emisario divino y el sumo conversor; tanda 8a de las reglas épicas).
    definition('deidad_patrona', 'flag-only', {
        isComplete: () => true,
        toPayload: (row) => buildFlagPayload(row),
    }),
    // Un rasgo racial concreto (el sigilo de poder que mejora cada sigilo mejorado; API 1.86.0).
    definition('racial', 'catalog-only', {
        requiredCatalogs: ['raciales'],
        catalogLabel: 'Rasgo racial',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    // Ser licántropo, de la clase que sea (Conjurar en forma de licántropo; API 1.86.0).
    definition('licantropo', 'flag-only', {
        isComplete: () => true,
        toPayload: (row) => buildFlagPayload(row),
    }),
    // Un requisito que confirma el jugador o el máster (la misión del emisario divino; tanda 8c de las reglas épicas).
    definition('narrativo', 'text-only', {
        catalogLabel: 'Requisito',
        isComplete: (row) => `${row.texto ?? ''}`.trim().length > 0,
        toPayload: (row) => ({ ...buildBase(row), Texto: `${row.texto ?? ''}`.trim() }),
    }),
    // Un grupo de dotes excluyentes en que está la dote, por su nombre (las dotes de herencia del Manual planario, pág. 37;
    // contenido de los manuales, lote 1): `prerrequisitos.exclusiva[]: { grupo }`, sin grupo de alternativas. Un grupo
    // que no existe lo crea la API.
    definition('exclusiva', 'text-only', {
        catalogLabel: 'Grupo de dotes excluyentes',
        textMaxLength: 100,
        withoutOptionalGroup: true,
        isComplete: (row) => `${row.texto ?? ''}`.trim().length > 0,
        toPayload: (row) => ({ Grupo: `${row.texto ?? ''}`.trim().replace(/\s+/g, ' ') }),
    }),
    // Ser ex de otra clase (el asolador, «ex druida que podía lanzar conjuros de druida de 3.er nivel»; tanda 8d).
    definition('ex_clase', 'catalog-only', {
        requiredCatalogs: ['clases'],
        catalogLabel: 'Clase',
        supportsSpellLevel: true,
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('plantilla', 'catalog-pair', {
        requiredCatalogs: ['plantillas', 'subtipos'],
        catalogLabel: 'Plantilla',
        valueLabel: 'Subtipo',
        pairCatalog: 'subtipo',
        pairEmptyLabel: 'Cualquiera',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('region', 'catalog-pair', {
        requiredCatalogs: ['regiones', 'razas'],
        catalogLabel: 'Region',
        valueLabel: 'Raza',
        pairCatalog: 'raza',
        pairEmptyLabel: 'Cualquiera',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('reserva_psionica', 'value-only', {
        valueLabel: 'Puntos de poder como mínimo',
        isComplete: isValueOnlyComplete,
        toPayload: (row) => buildValuePayload(row),
    }),
    definition('salvacion_minimo', 'catalog-plus-value', {
        valueLabel: 'Puntuacion minima',
        usesSaveSelector: true,
        isComplete: isValueOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('tamano_maximo', 'catalog-only', {
        requiredCatalogs: ['tamanos'],
        catalogLabel: 'Tamaño',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('tamano_minimo', 'catalog-only', {
        requiredCatalogs: ['tamanos'],
        catalogLabel: 'Tamaño',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('subtipo', 'catalog-only', {
        requiredCatalogs: ['subtipos'],
        catalogLabel: 'Subtipo',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('subtipo_prohibido', 'catalog-only', {
        requiredCatalogs: ['subtipos'],
        catalogLabel: 'Subtipo',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('tipo_criatura', 'catalog-only', {
        requiredCatalogs: ['tipos_criatura'],
        catalogLabel: 'Tipo criatura',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('tipo_criatura_prohibido', 'catalog-only', {
        requiredCatalogs: ['tipos_criatura'],
        catalogLabel: 'Tipo criatura',
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
    definition('tipo_dote', 'catalog-plus-value', {
        requiredCatalogs: ['tipos_dote'],
        catalogLabel: 'Tipo dote',
        valueLabel: 'Cantidad',
        fields: [{ clave: 'Id_tipo_dote2', etiqueta: 'O del tipo', tipo: 'catalogo', catalogo: 'tipos_dote', vacio: 'Solo del primero' }],
        // Sin cantidad (las filas de antes), una.
        isComplete: isCatalogOnlyComplete,
        toPayload: buildCatalogPayload,
    }),
];

/**
 * Los tipos que solo tienen las plantillas (`Prerrequisitos` de `PlantillaDetalle`): las demás inserciones no los ofrecen,
 * porque sus contratos no los admiten. `subtipo_prohibido` lo tienen también las clases (los requisitos de criatura).
 */
export const TIPOS_PRERREQUISITO_SOLO_PLANTILLA: ReadonlySet<PrerequisiteType> = new Set<PrerequisiteType>([
    'criaturas_compatibles',
    'nivel_lanzador',
]);

const PREREQUISITE_DEFINITION_MAP = new Map<PrerequisiteType, PrerequisiteEditorDefinition>(
    PREREQUISITE_EDITOR_DEFINITIONS.map((item) => [item.type, item])
);

// --- Los tipos de las razas mutadas: datos de la API -------------------------------------------------------------------

const PREFIJO_MUTACION = 'mutacion.';
const TIPOS_DE_MUTACION = new Map<TipoEditorMutacion, TipoPrerrequisitoMutacion>();
const DEFINICIONES_DE_MUTACION = new Map<TipoEditorMutacion, PrerequisiteEditorDefinition>();

/** La clave del editor (`mutacion.<clave>`) de un tipo de prerrequisito de mutación. */
export function claveEditorMutacion(clave: string): TipoEditorMutacion {
    return `${PREFIJO_MUTACION}${clave}`;
}

export function esTipoDeMutacion(type: PrerequisiteType | string | null | undefined): type is TipoEditorMutacion {
    return typeof type === 'string' && type.startsWith(PREFIJO_MUTACION);
}

/** La clave de la API (`tipo` del cuerpo) de un tipo del editor de mutación. */
export function claveDeMutacion(type: TipoEditorMutacion): string {
    return type.slice(PREFIJO_MUTACION.length);
}

/** El tipo de la API de una clave del editor, si está registrado. */
export function tipoDeMutacion(type: PrerequisiteType): TipoPrerrequisitoMutacion | null {
    return esTipoDeMutacion(type) ? TIPOS_DE_MUTACION.get(type) ?? null : null;
}

function definicionDeMutacion(tipo: TipoPrerrequisitoMutacion): PrerequisiteEditorDefinition {
    const type = claveEditorMutacion(tipo.Clave);
    const editorKind: PrerequisiteEditorKind = tipo.Pide_referencia
        ? (tipo.Pide_cantidad ? 'catalog-plus-value' : 'catalog-only')
        : tipo.Pide_cantidad ? 'value-only' : tipo.Pide_texto ? 'text-only' : 'flag-only';
    return {
        type,
        label: tipo.Nombre,
        editorKind,
        requiredCatalogs: [],
        catalogLabel: tipo.Nombre,
        valueLabel: 'Cantidad',
        isComplete: (row) => (!tipo.Pide_referencia || toInt(row.id, 0) > 0)
            && (!tipo.Pide_cantidad || toIntOrNull(row.valor) !== null)
            && (!tipo.Pide_texto || `${row.texto ?? ''}`.trim().length > 0),
        // El elemento de `prerrequisitos_mutacion[]` del alta de razas: la clave del tipo y lo que pide.
        toPayload: (row) => {
            const salida: Record<string, any> = { tipo: tipo.Clave };
            if (tipo.Pide_referencia)
                salida['id_referencia'] = toInt(row.id, 0);
            if (tipo.Pide_cantidad)
                salida['cantidad'] = toIntOrNull(row.valor) ?? 0;
            if (tipo.Pide_texto)
                salida['texto'] = `${row.texto ?? ''}`.trim();
            const opcional = Math.max(0, toInt(row.opcional, 0));
            if (opcional > 0)
                salida['opcional'] = opcional;
            return salida;
        },
        createDefaultRow: () => ({ ...createDefaultRow(type), texto: '' }),
    };
}

/**
 * Registra los tipos de prerrequisito de las razas mutadas que da la API (`GET /razas/mutaciones/modelo`): cada uno con
 * su editor según lo que pide (la referencia de su catálogo, la cantidad, el texto). Así un tipo nuevo de la base sale en
 * el formulario sin tocar la web. Devuelve sus claves del editor, en su orden.
 */
export function registrarTiposDeMutacion(tipos: TipoPrerrequisitoMutacion[]): TipoEditorMutacion[] {
    return (tipos ?? []).map((tipo) => {
        const type = claveEditorMutacion(tipo.Clave);
        TIPOS_DE_MUTACION.set(type, tipo);
        DEFINICIONES_DE_MUTACION.set(type, definicionDeMutacion(tipo));
        return type;
    });
}

/** Si el editor sabe editar ese tipo. */
export function tienePrerequisiteDefinition(type: PrerequisiteType): boolean {
    return PREREQUISITE_DEFINITION_MAP.has(type) || esTipoDeMutacion(type) && DEFINICIONES_DE_MUTACION.has(type);
}

export function getPrerequisiteDefinition(type: PrerequisiteType): PrerequisiteEditorDefinition {
    const definition = (esTipoDeMutacion(type) ? DEFINICIONES_DE_MUTACION.get(type) : null) ?? PREREQUISITE_DEFINITION_MAP.get(type);
    if (!definition)
        throw new Error(`Prerequisite definition not found for type "${type}"`);
    return definition;
}

/**
 * Las opciones de un selector de tipos de prerrequisito: su clave y su nombre, que se lee cada vez porque llega de
 * `GET /prerrequisitos/tipos` después de construir el selector.
 */
export function getPrerequisiteTypeOptions<T extends PrerequisiteType = PrerequisiteType>(
    incluir: (type: PrerequisiteType) => boolean,
): Array<{ key: T; readonly label: string; }> {
    return PREREQUISITE_EDITOR_DEFINITIONS
        .filter((definition) => incluir(definition.type))
        .map((definition) => ({
            key: definition.type as T,
            get label(): string {
                return definition.label;
            },
        }));
}

export function getPrerequisiteCatalogsForTypes(types: PrerequisiteType[]): PrerequisiteCatalogKey[] {
    const keys = new Set<PrerequisiteCatalogKey>();
    types.forEach((type) => {
        getPrerequisiteDefinition(type).requiredCatalogs.forEach((key) => keys.add(key));
    });
    return Array.from(keys);
}

export function buildPrerequisitePayload(
    rows: PrerequisiteRowModel[],
    context: PrerequisiteCatalogContext
): Record<string, Array<Record<string, any>>> {
    const payload: Record<string, Array<Record<string, any>>> = {};

    rows.forEach((row) => {
        const definition = getPrerequisiteDefinition(row.tipo);
        const entry = definition.toPayload(row, context);
        if (!entry)
            return;
        if (!Array.isArray(payload[row.tipo]))
            payload[row.tipo] = [];
        payload[row.tipo].push(entry);
    });

    return payload;
}

export function arePrerequisitesIncomplete(rows: PrerequisiteRowModel[], selectedTypes: PrerequisiteType[]): boolean {
    if (selectedTypes.length < 1)
        return false;

    return selectedTypes.some((type) => {
        const definition = getPrerequisiteDefinition(type);
        const typedRows = rows.filter((row) => row.tipo === type);
        if (typedRows.length < 1)
            return true;
        return typedRows.some((row) => !definition.isComplete(row));
    });
}

export function syncPrerequisiteRows(
    rows: PrerequisiteRowModel[],
    selectedTypes: PrerequisiteType[]
): PrerequisiteRowModel[] {
    const selected = new Set(selectedTypes);
    let next = rows.filter((row) => selected.has(row.tipo));

    selectedTypes.forEach((type) => {
        if (!next.some((row) => row.tipo === type))
            next = [...next, getPrerequisiteDefinition(type).createDefaultRow()];
    });

    return next;
}

export function updatePrerequisiteRow(
    rows: PrerequisiteRowModel[],
    uid: string,
    patch: Partial<PrerequisiteRowModel>,
    context: PrerequisiteCatalogContext
): PrerequisiteRowModel[] {
    return rows.map((row) => {
        if (row.uid !== uid)
            return row;

        const next = { ...row, ...patch };
        const definition = getPrerequisiteDefinition(next.tipo);

        if (definition.supportsRequiresExtra && !context.habilidadPermiteExtra(next.id))
            next.requiere_extra = false;
        if (next.tipo === 'habilidad' && !next.requiere_extra)
            next.id_extra = null;
        // Los extras pedidos son de su habilidad: sin «requiere extra» o con otra habilidad, ninguno.
        if (next.tipo === 'habilidad' && next.extras !== undefined
            && (!next.requiere_extra || toInt(next.id, 0) !== toInt(row.id, 0)))
            next.extras = [];
        // Elegir un elemento del catálogo quita el comodín.
        if (next.comodin === true && toInt(next.id, 0) > 0)
            next.comodin = false;
        if (next.tipo === 'dote' && !context.dotePermiteExtra(next.id))
            next.id_extra = null;
        if (next.tipo === 'clase_especial' && !context.especialPermiteExtra(next.id))
            next.id_extra = null;
        if (!definition.supportsExtraSelector)
            next.id_extra = null;

        return next;
    });
}

export function findCatalogName(
    type: PrerequisiteType,
    id: number,
    catalog: PrerequisiteCatalogItem[]
): string {
    return `${catalog.find((item) => toInt(item.id, 0) === toInt(id, 0))?.nombre ?? ''}`.trim();
}
