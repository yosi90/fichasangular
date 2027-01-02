export type PrerequisiteCatalogKey =
    | 'alineamientos'
    | 'aptitudes_especiales'
    | 'armaduras'
    | 'armas'
    | 'clases'
    | 'conjuros'
    | 'deidades'
    | 'descriptores'
    | 'dominios'
    | 'dotes'
    | 'enemigos_predilectos'
    | 'escuelas'
    | 'especiales'
    | 'extras'
    | 'generos'
    | 'grupos_arma'
    | 'grupos_armadura'
    | 'habilidades'
    | 'idiomas'
    | 'plantillas'
    | 'raciales'
    | 'razas'
    | 'regiones'
    | 'subtipos'
    | 'tamanos'
    | 'tipos_criatura'
    | 'tipos_dote'
    /** Las aptitudes de la propia clase cuya elección hace una variante (`Variante`): las da quien edita, no se piden. */
    | 'variantes';

export type PrerequisiteType =
    | 'actitud_prohibido'
    | 'actitud_requerido'
    | 'alineamiento_prohibido'
    | 'alineamiento_requerido'
    | 'aptitud_especial'
    | 'armas_naturales'
    | 'armadura_natural'
    | 'ataque_base'
    | 'ataque_especial'
    | 'caracteristica'
    | 'clase_especial'
    | 'competencia_arma'
    | 'competencia_armadura'
    | 'competencia_grupo_arma'
    | 'competencia_grupo_armadura'
    | 'competencia_armas'
    | 'conjuros'
    | 'conjuros_escuela'
    | 'criaturas_compatibles'
    | 'deidad'
    | 'deidad_patrona'
    | 'racial'
    | 'licantropo'
    | 'dg'
    | 'dominio'
    | 'dote'
    | 'enemigo_predilecto'
    | 'escuela_nivel'
    | 'forma_de_lanzar'
    | 'habilidad'
    | 'idioma'
    | 'lanz_espontaneo'
    | 'lanzador_arcano'
    | 'lanzador_divino'
    | 'lanzador_psionico'
    | 'lanzar_conjuros_arcanos_nivel'
    | 'lanzar_conjuros_divinos_nivel'
    | 'lanzar_nivel_maximo'
    | 'limite_tipo_dote'
    | 'nivel'
    | 'nivel_de_clase'
    | 'nivel_lanzador'
    | 'nivel_max'
    | 'poder_lanzar_conjuro'
    | 'poder_seleccionar_companero'
    | 'poder_seleccionar_familiar'
    | 'plantilla'
    | 'raza'
    | 'region'
    | 'reserva_psionica'
    | 'salvacion_minimo'
    | 'narrativo'
    | 'ex_clase'
    | 'alternativa_clase'
    | 'exclusiva'
    | 'sortilega'
    | 'conjuro_conocido'
    | 'conocer_poder_psionico'
    | 'genero'
    | 'lanzar_poder_psionico_nivel'
    | 'no_raza'
    | 'subtipo'
    | 'subtipo_prohibido'
    | 'tamano_maximo'
    | 'tamano_minimo'
    | 'tipo_criatura'
    | 'tipo_criatura_prohibido'
    | 'tipo_dote'
    | 'trucos'
    | 'manos_minimas'
    | 'volar'
    | 'nadar'
    | 'dominios_minimos'
    | 'sortilega_conjuro'
    | TipoEditorMutacion;

/**
 * Un tipo de prerrequisito de una raza mutada en el editor: `mutacion.<clave>`. Sus claves son datos de la API
 * (`GET /razas/mutaciones/modelo`, fase 3 de las razas mutadas) y sus definiciones se registran al leerlo
 * (`registrarTiposDeMutacion`); el prefijo las separa de las de dotes, clases y plantillas aunque compartan la clave.
 */
export type TipoEditorMutacion = `mutacion.${string}`;

export type PrerequisiteEditorKind =
    | 'flag-only'
    | 'value-only'
    | 'catalog-only'
    | 'catalog-plus-value'
    | 'catalog-plus-special'
    /** Dos elementos de catálogo: `criaturas_compatibles` de las plantillas la `region` de las dotes, con su raza, y la `plantilla`, con su subtipo. */
    | 'catalog-pair'
    /** Un texto (la condición que confirma el máster de una raza mutada, el requisito `narrativo` de una clase). */
    | 'text-only'
    /** Solo sus campos propios (`fields`): los de `conjuros`, `forma_de_lanzar`… */
    | 'fields-only';

/** Lo que vale un campo propio de un tipo: un número o el id de un catálogo, un texto de una lista, una marca o varios ids. */
export type PrerequisiteFieldValue = number | string | boolean | number[] | null;

/**
 * Un campo propio de un tipo de prerrequisito, con su clave de la API (la misma al leer y al escribir). El editor los pinta con
 * `prerrequisito-fields-editor` detrás de lo común del tipo; un tipo nuevo solo tiene que decir los suyos en el registro.
 */
export interface PrerequisiteField {
    clave: string;
    etiqueta: string;
    tipo: 'numero' | 'opciones' | 'marca' | 'catalogo' | 'lista';
    /** Cómo se nombra dejarlo vacío (`null`); sin él, hay que elegir. */
    vacio?: string;
    /** Los valores de un campo de `opciones`. */
    opciones?: ReadonlyArray<{ valor: string; nombre: string; }>;
    /** El catálogo de un campo `catalogo` (uno) o `lista` (varios). */
    catalogo?: PrerequisiteCatalogKey;
    minimo?: number;
    maximo?: number;
    /** Lo que lleva una fila nueva. */
    inicial?: PrerequisiteFieldValue;
    /** Va y viene como `{ Id }` (`Variante`). */
    referencia?: boolean;
    /** Solo lo tienen las clases (`admiteCamposDeClase`): en los demás editores ni se ve ni se manda. */
    soloClase?: boolean;
}

export interface PrerequisiteCatalogItem {
    id: number;
    nombre: string;
}

export interface PrerequisiteRowModel {
    uid: string;
    tipo: PrerequisiteType;
    id: number;
    valor: number;
    opcional: number;
    id_extra: number | null;
    repetido: number;
    requiere_extra: boolean;
    salvacion_tipo: 'fortaleza' | 'reflejos' | 'voluntad';
    /** El segundo elemento de un tipo `catalog-pair`: el tipo de criatura nuevo de `criaturas_compatibles` (0, conserva su tipo) la raza de `region` o el subtipo de `plantilla` (0, cualquiera). */
    id_destino?: number;
    /** Los extras que pide una `habilidad` con «requiere extra» (Saber (arcano)…): `Extras` del cuerpo. */
    extras?: number[];
    /** El comodín 0 de su catálogo elegido (`comodinLabel` de su tipo: «El arma elegida»): la fila apunta al id 0 y está completa. */
    comodin?: boolean;
    /** El texto de un tipo `text-only` (la condición que confirma el máster). */
    texto?: string;
    /**
     * Una `dote` de una clase con el arma predilecta de su deidad (`Extra_arma_deidad`: «Soltura con un arma (el arma
     * predilecta de su deidad)», el cruzado divino, *El divino completo*, pág. 30).
     */
    arma_deidad?: boolean;
    /** Una `habilidad` de las personalizadas (`Custom`: Conocimiento de psiónica); el editor no las elige y la conserva. */
    custom?: boolean;
    /** El tope de una `caracteristica` («Int 1 a 2», Truco adicional): `Maximo` del cuerpo; 0 o sin él, sin tope. */
    maximo?: number;
    /**
     * El tipo de lanzamiento de un `conjuro_conocido` («arcano» o «divino»: «poder lanzarlo como conjuro arcano», la bruja
     * del mar; tanda 8b): `Tipo_lanzamiento` del cuerpo; `null` o sin él, de cualquier clase.
     */
    tipo_lanzamiento?: 'arcano' | 'divino' | null;
    /**
     * El nivel de conjuro que le daba la clase de la que es ex (`ex_clase`: «… que podía lanzar conjuros de druida de 3.er
     * nivel», el asolador; tanda 8d): `Nivel_conjuro` del cuerpo, de 0 a 9; `null` o sin él, no lo pide.
     */
    nivel_conjuro?: number | null;
    /** Lo que valen los campos propios de su tipo (`fields`), por su clave de la API. */
    campos?: Record<string, PrerequisiteFieldValue>;
}

export interface PrerequisiteCatalogContext {
    getCatalog(type: PrerequisiteType): PrerequisiteCatalogItem[];
    getCatalogName(type: PrerequisiteType, id: number): string;
    getDoteExtraOptions(idDote: number): PrerequisiteCatalogItem[];
    dotePermiteExtra(idDote: number): boolean;
    /** Si quien edita admite «con el arma predilecta de su deidad» en sus dotes (las clases; las dotes no). */
    admiteArmaDeidad?(): boolean;
    /** Si quien edita admite el tope de una característica (`Maximo`: las dotes y las clases; las plantillas, no). */
    admiteMaximoDeCaracteristica?(): boolean;
    /** Si quien edita admite los campos que solo tienen las clases (`soloClase`: la variante, «en su lista»). */
    admiteCamposDeClase?(): boolean;
    /** El catálogo de un campo propio, por su clave. */
    getCatalogByKey?(key: PrerequisiteCatalogKey): PrerequisiteCatalogItem[];
    getGlobalExtraOptions(): PrerequisiteCatalogItem[];
    habilidadPermiteExtra(idHabilidad: number): boolean;
    /** Los extras de esa habilidad, para elegir los que pide una fila con «requiere extra». Sin él, `getGlobalExtraOptions`. */
    getHabilidadExtraOptions?(idHabilidad: number): PrerequisiteCatalogItem[];
    especialPermiteExtra(idEspecial: number): boolean;
    /**
     * Lo que se sugiere al escribir el texto de un tipo `text-only` (`exclusiva`: los grupos de dotes excluyentes que ya
     * existen, de las dotes del catálogo). Sin él, nada.
     */
    getTextSuggestions?(type: PrerequisiteType): string[];
}

export interface PrerequisiteEditorDefinition {
    type: PrerequisiteType;
    label: string;
    requiredCatalogs: PrerequisiteCatalogKey[];
    editorKind: PrerequisiteEditorKind;
    catalogLabel?: string;
    valueLabel?: string;
    /** De qué tipo es el catálogo del segundo elemento de un `catalog-pair` (sin él, el suyo). */
    pairCatalog?: PrerequisiteType;
    /** El 0 del segundo elemento de un `catalog-pair`. */
    pairEmptyLabel?: string;
    usesSaveSelector?: boolean;
    /** Admite el tipo de lanzamiento («como conjuro arcano»; `conjuro_conocido` de las clases, tanda 8b). */
    supportsCastingType?: boolean;
    /** Admite el nivel de conjuro que le daba la clase (`ex_clase`, opcional; tanda 8d). */
    supportsSpellLevel?: boolean;
    supportsRepeated?: boolean;
    supportsExtraSelector?: boolean;
    supportsCatalogExtraOptions?: boolean;
    supportsRequiresExtra?: boolean;
    /** Admite un tope además del mínimo (el `Maximo` de una característica), si el catálogo lo admite. */
    supportsMaximum?: boolean;
    /** El largo máximo del texto de un tipo `text-only` (sin él, 300: el del requisito `narrativo`). */
    textMaxLength?: number;
    /** Un tipo `text-only` sin grupo de alternativas (`exclusiva`: el grupo de dotes excluyentes no es una «combinación»). */
    withoutOptionalGroup?: boolean;
    /**
     * El comodín 0 de su catálogo como opción del selector (la «Competencia con el arma elegida» de Soltura con un arma):
     * su etiqueta. Elegirlo deja la fila en el id 0 con `comodin` y la da por completa.
     */
    comodinLabel?: string;
    /** Sus campos propios. */
    fields?: readonly PrerequisiteField[];
    isComplete(row: PrerequisiteRowModel): boolean;
    toPayload(
        row: PrerequisiteRowModel,
        catalogs: PrerequisiteCatalogContext
    ): Record<string, any> | null;
    createDefaultRow(): PrerequisiteRowModel;
}

export interface PrerequisiteGroupModel {
    type: PrerequisiteType;
    label: string;
    definition: PrerequisiteEditorDefinition;
    /** Los campos propios del tipo que admite quien edita. */
    campos: PrerequisiteField[];
    rows: PrerequisiteRowModel[];
}
