import { Personaje } from 'src/app/interfaces/personaje';
import { esDoteDerivada } from './dotes-derivadas';
import { EdadFueraDelManual } from './edad-personaje';
import { nombreDeManual } from 'src/app/components/detalles/ficha/ficha';
import { ConManual, ManualesDeLaCampana } from './manuales-campana';
import { normalizarTexto, toNullableText, toPositiveInt } from './normalizacion';
import { sortilegasPropias } from './racial-sortilegas';

/** Lo mínimo de un elemento de catálogo para saber si es oficial y de qué fuente es (su id y su manual). */
export interface ConOficial {
    Id?: number | null;
    Nombre?: string;
    Oficial?: boolean | null;
    /** El manual: su nombre (la raza, el conjuro) o su referencia (`{ Id, Nombre, Pagina }`). */
    Manual?: string | { Nombre?: string | null; } | null;
}

/** Una clase con su escuela fija de especialista (la del magiingeniero), si la tiene. */
interface ClaseConOficial extends ConOficial {
    Conjuros?: { Escuela_especialista?: { Id?: number | null; } | null; } | null;
}

/** Lo que usa el personaje en creación y no va dentro de `Personaje` (o no lleva allí su `Oficial`). */
export interface ContextoOficialidad {
    raza?: ConOficial | null;
    /** La deidad elegida, del catálogo de deidades (`Personaje.Deidad` es solo su nombre). */
    deidad?: ConOficial | null;
    razaBase?: ConOficial | null;
    /** Las clases del catálogo de los niveles que tiene (`desgloseClases`). */
    clases?: ClaseConOficial[];
    /** Las plantillas elegidas, con su `Oficial` (las de `Personaje.Plantillas` no lo llevan). */
    plantillas?: ConOficial[];
    /** Los subtipos del personaje en el catálogo de subtipos (los de `Personaje.Subtipos` no llevan su `Oficial`). */
    subtipos?: ConOficial[];
    /** Si eligió ventajas o desventajas (siempre homebrew, decisión del propietario del 2026-10-25). */
    tieneVentajas?: boolean;
    /**
     * La escuela de especialista (del catálogo de escuelas, con su `Oficial`): una homebrew (la Ingeniería mágica) vuelve
     * homebrew la ficha; prohibirla, no (propietario, 2026-10-31).
     */
    escuelaEspecialista?: ConOficial | null;
    /** Los conjuros elegidos en la sesión de conjuros abierta, que aún no están en `Personaje.Conjuros`. */
    conjurosEnSesion?: ConOficial[];
    /** Las fusiones de la formación de Incarnum, del catálogo de fusiones. */
    fusiones?: ConOficial[];
    /**
     * Los chakras de la formación de Incarnum (donde se moldea cada fusión y al que se vincula), del catálogo de chakras:
     * tienen `Oficial` desde el hito 8 del roadmap de inserciones, que deja dar de alta chakras homebrew.
     */
    chakras?: ConOficial[];
}

/** El motivo de homebrew de las ventajas y desventajas (un sistema propio, decisión del propietario del 2026-10-25). */
export const MOTIVO_VENTAJAS_HOMEBREW = 'Ventajas y desventajas (homebrew)';

/** Las familias de elementos que pueden volver homebrew al personaje. */
export type FamiliaHomebrew =
    | 'raza' | 'raza_base' | 'deidad' | 'clase' | 'plantilla' | 'subtipo' | 'dote' | 'racial' | 'idioma' | 'conjuro'
    | 'escuela_especialista' | 'fusion' | 'chakra' | 'familiar' | 'companero';

export interface FamiliaHomebrewInfo {
    /** Cómo se nombra en los motivos («Clase homebrew: …») y en las fuentes de la campaña («Clase: …»). */
    etiqueta: string;
    /** La tabla de la API con la que la cuenta (`_COLUMNA_ID`, `utils/character_creation.py`). */
    tablaApi: string;
    /**
     * Su oficialidad va con los datos de Básicos («Deidad no oficial», que se confirma al salir del paso), no en los
     * motivos de `motivosHomebrewPersonaje`; sí es fuente de la campaña.
     */
    oficialidadEnBasicos?: true;
    /** Sin manual en la API (`_TABLAS_SIN_MANUAL`): cada elemento es su propia fuente. */
    sinManual?: true;
}

/**
 * La única lista de lo que vuelve homebrew al personaje, la misma que la de la API (`_detect_general_homebrew_sources`,
 * `utils/character_creation.py`): de ella salen los motivos de la oficialidad y las fuentes de la política de campaña
 * (todas sus familias son fuentes; la deidad y los idiomas, desde el 2026-10-31). Una prueba del backend
 * (`tests/test_fuentes_homebrew_web.py`) compara estas tablas con las de la API.
 */
export const FAMILIAS_HOMEBREW: Readonly<Record<FamiliaHomebrew, FamiliaHomebrewInfo>> = {
    raza: { etiqueta: 'Raza', tablaApi: 'razas' },
    raza_base: { etiqueta: 'Raza base', tablaApi: 'razas' },
    deidad: { etiqueta: 'Deidad', tablaApi: 'deidades', oficialidadEnBasicos: true },
    clase: { etiqueta: 'Clase', tablaApi: 'clases' },
    plantilla: { etiqueta: 'Plantilla', tablaApi: 'plantillas' },
    subtipo: { etiqueta: 'Subtipo', tablaApi: 'subtipos' },
    dote: { etiqueta: 'Dote', tablaApi: 'dotes' },
    racial: { etiqueta: 'Racial', tablaApi: 'raciales', sinManual: true },
    idioma: { etiqueta: 'Idioma', tablaApi: 'idiomas', sinManual: true },
    conjuro: { etiqueta: 'Conjuro', tablaApi: 'conjuros' },
    escuela_especialista: { etiqueta: 'Escuela de especialista', tablaApi: 'escuelas_conjuros', sinManual: true },
    fusion: { etiqueta: 'Crisol de almas', tablaApi: 'soulmelds' },
    chakra: { etiqueta: 'Chakra', tablaApi: 'chakras', sinManual: true },
    familiar: { etiqueta: 'Familiar', tablaApi: 'monstruos' },
    companero: { etiqueta: 'Compañero', tablaApi: 'monstruos' },
};

/** Un elemento no oficial que usa el personaje. */
export interface ElementoHomebrew {
    familia: FamiliaHomebrew;
    id: number;
    nombre: string;
    /** El nombre de su manual; vacío si no tiene o si su familia no lleva manual en la API. */
    manual: string;
    /** No cuenta como fuente de la campaña aunque su familia sí: la escuela fija de una clase homebrew suya. */
    yaContado?: boolean;
}

/**
 * Una fuente homebrew para el límite de la campaña, como la cuenta la API (`clave_fuente_homebrew`): el manual de sus
 * elementos o, sin manual, el propio elemento. `nombre` es lo que se enseña («Manual de la casa (Clase: X, Dote: Y)» o
 * «Racial: Z»).
 */
export interface FuenteHomebrew {
    key: string;
    nombre: string;
    elementos: ElementoHomebrew[];
}

/** Un elemento de catálogo de esa familia como elemento homebrew (sin mirar su `Oficial`). */
function elementoHomebrew(familia: FamiliaHomebrew, elemento: ConOficial): ElementoHomebrew {
    return {
        familia,
        id: Math.trunc(Number(elemento?.Id ?? 0)) || 0,
        nombre: `${elemento?.Nombre ?? ''}`.trim(),
        manual: FAMILIAS_HOMEBREW[familia].sinManual ? '' : nombreDeManual(elemento?.Manual),
    };
}

function noOficiales(familia: FamiliaHomebrew, elementos: (ConOficial | null | undefined)[] | null | undefined): ElementoHomebrew[] {
    return (elementos ?? [])
        .filter((elemento): elemento is ConOficial => !!elemento && elemento.Oficial === false)
        .map((elemento) => elementoHomebrew(familia, elemento));
}

/** «Clase homebrew: Magiingeniero». */
function textoMotivo(elemento: ElementoHomebrew): string {
    return `${FAMILIAS_HOMEBREW[elemento.familia].etiqueta} homebrew: ${elemento.nombre || 'sin nombre'}`;
}

/** Si la escuela es la fija de una clase homebrew del personaje: ya la trae esa clase (`_escuela_especialista_homebrew`). */
function escuelaDeClaseHomebrew(escuela: ElementoHomebrew, clases: ClaseConOficial[] | undefined): boolean {
    return escuela.id > 0 && (clases ?? []).some((clase) => clase?.Oficial === false
        && Math.trunc(Number(clase?.Conjuros?.Escuela_especialista?.Id ?? 0)) === escuela.id);
}

/**
 * Los elementos no oficiales que usa el personaje (decisión del propietario del 2026-10-17: con uno solo, el personaje es
 * homebrew entero), por familia de `FAMILIAS_HOMEBREW`: la raza y la raza base, la deidad, las clases, las plantillas, los
 * subtipos, las dotes, los raciales, los idiomas, los conjuros (los conocidos, los de la sesión abierta y las aptitudes
 * sortílegas), la escuela de especialista, las fusiones y sus chakras, el familiar y el compañero. Las ventajas y las restricciones
 * saltadas (alineamiento, edad…) van aparte.
 */
export function elementosHomebrewPersonaje(personaje: Personaje | null | undefined, contexto: ContextoOficialidad): ElementoHomebrew[] {
    return elementosPersonaje(personaje, contexto)
        .flatMap(([familia, elementos]) => noOficiales(familia, elementos))
        .map((elemento) => elemento.familia === 'escuela_especialista' && escuelaDeClaseHomebrew(elemento, contexto.clases)
            ? { ...elemento, yaContado: true }
            : elemento);
}

/** Todo lo de catálogo que usa el personaje, oficial o no, por familia. */
function elementosPersonaje(personaje: Personaje | null | undefined, contexto: ContextoOficialidad)
    : [FamiliaHomebrew, (ConOficial | null | undefined)[] | undefined][] {
    return [
        ['raza', [contexto.raza]],
        ['raza_base', [contexto.razaBase]],
        ['deidad', [contexto.deidad]],
        ['clase', contexto.clases],
        ['plantilla', contexto.plantillas],
        ['subtipo', contexto.subtipos],
        ['dote', (personaje?.DotesContextuales ?? []).map((item) => item?.Dote)],
        ['racial', personaje?.Raciales as ConOficial[]],
        ['idioma', personaje?.Idiomas as ConOficial[]],
        ['conjuro', [
            ...(personaje?.Conjuros ?? []),
            ...(contexto.conjurosEnSesion ?? []),
            ...(personaje?.Sortilegas ?? []).map((sortilega) => sortilega?.Conjuro),
        ] as ConOficial[]],
        ['escuela_especialista', [contexto.escuelaEspecialista]],
        ['fusion', contexto.fusiones],
        ['chakra', contexto.chakras],
        ['familiar', personaje?.Familiares as ConOficial[]],
        ['companero', personaje?.Companeros as ConOficial[]],
    ];
}

/** Un elemento del personaje que cuenta para los manuales de su campaña, y cómo se nombra («Clase: Caminante»). */
export interface ElementoConManual extends ConManual {
    texto: string;
}

/**
 * Lo del personaje que cuenta para los manuales de su campaña, como en la API (`manuales_de_campana.del_cuerpo`): las
 * familias de las fuentes homebrew que tienen manual, oficiales o no, y `lasDemas`, que solo cuentan para esta regla (las
 * ventajas y la línea de sangre).
 */
export function elementosConManual(personaje: Personaje | null | undefined, contexto: ContextoOficialidad, lasDemas: ConManual[] = []): ElementoConManual[] {
    // Lo que deriva la API al leer la ficha no se guarda, y no cuenta.
    const guardado = personaje && {
        ...personaje,
        DotesContextuales: (personaje.DotesContextuales ?? []).filter((dote) => !esDoteDerivada(dote)),
        Sortilegas: sortilegasPropias(personaje.Sortilegas),
    };
    const conTexto = (etiqueta: string, uno: ConManual | null | undefined): ElementoConManual[] =>
        uno ? [{ Manual: uno.Manual, texto: `${etiqueta}${`${uno.Nombre ?? ''}`.trim()}` }] : [];
    return [
        ...elementosPersonaje(guardado, contexto)
            .filter(([familia]) => !FAMILIAS_HOMEBREW[familia].sinManual)
            .flatMap(([familia, elementos]) => (elementos ?? []).flatMap((uno) => conTexto(`${FAMILIAS_HOMEBREW[familia].etiqueta}: `, uno))),
        ...lasDemas.flatMap((uno) => conTexto('', uno)),
    ];
}

/** Los manuales que la campaña no admite y qué usa el personaje de cada uno: «Libris Mortis (Clase: Caminante)». */
export function deManualesNoAdmitidos(elementos: readonly ElementoConManual[], manuales: ManualesDeLaCampana): string[] {
    const porManual = new Map<string, Set<string>>();
    elementos.filter((uno) => !manuales.admite(uno)).forEach((uno) => {
        const manual = nombreDeManual(uno.Manual);
        porManual.set(manual, (porManual.get(manual) ?? new Set()).add(uno.texto));
    });
    return [...porManual].map(([manual, usos]) => `${manual} (${[...usos].join(', ')})`);
}

/**
 * Los motivos por los que el personaje es homebrew: sus elementos no oficiales (`elementosHomebrewPersonaje`) y las
 * ventajas y desventajas. Vacío si todo es oficial. Sin repetidos (una aptitud sortílega que también conoce). La deidad
 * no está: su oficialidad va con los datos de Básicos (`oficialidadEnBasicos`).
 */
export function motivosHomebrewPersonaje(personaje: Personaje | null | undefined, contexto: ContextoOficialidad): string[] {
    const motivos = elementosHomebrewPersonaje(personaje, contexto)
        .filter((elemento) => !FAMILIAS_HOMEBREW[elemento.familia].oficialidadEnBasicos)
        .map(textoMotivo);
    return Array.from(new Set([...motivos, ...(contexto.tieneVentajas ? [MOTIVO_VENTAJAS_HOMEBREW] : [])]));
}

/**
 * La clave de la fuente de un elemento, como `clave_fuente_homebrew` de la API: su manual (`manual:<nombre>`) o, sin
 * manual, el elemento (`<tabla de la API>:<id>`; la raza y la raza base son la misma tabla). `null` sin id ni nombre.
 */
function claveFuenteHomebrew(elemento: ElementoHomebrew): string | null {
    if (elemento.manual.length > 0)
        return `manual:${normalizarTexto(elemento.manual, true)}`;
    if (!Number.isFinite(elemento.id) || elemento.id <= 0 || elemento.nombre.length < 1)
        return null;
    return `${FAMILIAS_HOMEBREW[elemento.familia].tablaApi}:${elemento.id}`;
}

/**
 * La fuente homebrew (`claveFuenteHomebrew`) de un elemento de catálogo de esa familia, para saber si la campaña deja
 * elegirlo; `null` si es oficial (o no se sabe) o no tiene id ni nombre.
 */
export function claveFuenteHomebrewDe(familia: FamiliaHomebrew, elemento: ConOficial | null | undefined): string | null {
    const [homebrew] = noOficiales(familia, [elemento]);
    return homebrew ? claveFuenteHomebrew(homebrew) : null;
}

/** «Clase: Magiingeniero». */
export function textoElementoHomebrew(elemento: ElementoHomebrew): string {
    return `${FAMILIAS_HOMEBREW[elemento.familia].etiqueta}: ${elemento.nombre || 'sin nombre'}`;
}

/**
 * Las fuentes homebrew del personaje para el límite de la campaña: sus elementos homebrew, agrupados por fuente como en
 * la API (los de un mismo manual homebrew son una sola fuente).
 */
export function fuentesHomebrewDeCampana(elementos: readonly ElementoHomebrew[]): FuenteHomebrew[] {
    const fuentes = new Map<string, FuenteHomebrew>();
    elementos
        .filter((elemento) => !elemento.yaContado)
        .forEach((elemento) => {
            const key = claveFuenteHomebrew(elemento);
            if (!key)
                return;
            const fuente = fuentes.get(key);
            if (!fuente)
                fuentes.set(key, { key, nombre: '', elementos: [elemento] });
            else if (!fuente.elementos.some((otro) => textoElementoHomebrew(otro) === textoElementoHomebrew(elemento)))
                fuente.elementos.push(elemento);
        });
    return Array.from(fuentes.values()).map((fuente) => ({
        ...fuente,
        nombre: fuente.elementos[0].manual.length > 0
            ? `${fuente.elementos[0].manual} (${fuente.elementos.map(textoElementoHomebrew).join(', ')})`
            : textoElementoHomebrew(fuente.elementos[0]),
    }));
}

/**
 * Antes de aplicar una elección de la creación que vuelve homebrew la ficha (guía de nuevo personaje, «Homebrew»): los
 * motivos que hay que confirmar, o ninguno si la ficha ya es homebrew por otra cosa (no se vuelve a preguntar) o si la
 * elección no la vuelve homebrew. Sin repetidos ni vacíos.
 */
export function motivosQueConfirmar(motivos: (string | null | undefined)[], yaEsHomebrew: boolean): string[] {
    if (yaEsHomebrew)
        return [];
    return Array.from(new Set(motivos.map((motivo) => `${motivo ?? ''}`.trim()).filter((motivo) => motivo.length > 0)));
}

/**
 * «Clase homebrew: Magiingeniero» de un elemento no oficial de esa familia, con el mismo texto que los motivos de
 * `motivosHomebrewPersonaje`; `null` si es oficial (o no se sabe).
 */
export function motivoHomebrew(familia: FamiliaHomebrew, elemento: ConOficial | null | undefined): string | null {
    const [homebrew] = noOficiales(familia, [elemento]);
    return homebrew ? textoMotivo(homebrew) : null;
}

/**
 * Las decisiones de la creación que contradicen las reglas y vuelven homebrew al personaje (propietario, 2026-11-06): lo
 * único de su oficialidad que no se deduce de lo que tiene, y por eso se guarda (`decisionesHomebrew` de
 * `POST /personajes/add`; `docs/publica/endpoints/personajes.md`). `edad_sin_ajuste` la pone la API (el PJ a una edad sin
 * ajuste, con el permiso del máster), `desconocida`, la migración de las fichas de antes, y `extra_de_dote_fuera_de_lista`,
 * el script que marca para revisar las dotes guardadas con un extra que ya no es de su lista (tanda 8s).
 */
export type TipoDecisionHomebrew =
    | 'alineamiento_raza' | 'alineamiento_deidad' | 'alineamiento_clase' | 'requisitos_plantilla' | 'requisitos_dote'
    | 'edad_menor_que_la_mayoria' | 'edad_menor_que_la_inicial' | 'edad_mayor_que_la_maxima'
    | 'altura_fuera_de_rango' | 'peso_fuera_de_rango' | 'edad_sin_ajuste' | 'desconocida' | 'extra_de_dote_fuera_de_lista';

/** Una decisión al crear: su tipo y el elemento del personaje al que se refiere (su raza, su clase, su plantilla…). */
export interface DecisionHomebrew {
    tipo: TipoDecisionHomebrew;
    idElemento?: number;
}

/** Lo que ya sabe la creación de las reglas que se saltó (`decisionesHomebrewPersonaje`). */
export interface EstadoDecisionesHomebrew {
    idRaza?: number | null;
    idDeidad?: number | null;
    /** Un alineamiento que su raza no admite, confirmado en Básicos. */
    alineamientoRaza?: boolean;
    /** Un alineamiento que su deidad no admite, confirmado en Básicos. */
    alineamientoDeidad?: boolean;
    /** Las clases cogidas contra su alineamiento. */
    clasesConAlineamientoSaltado?: Iterable<number>;
    /** Las plantillas elegidas sin sus requisitos (y que sigue teniendo). */
    plantillasSinRequisitos?: Iterable<number>;
    /** Por dónde sale la edad del manual (`comoSaleLaEdadDelManual`). */
    edad?: EdadFueraDelManual | null;
    /** La clase del primer nivel: con ella se compara la edad inicial. */
    idClasePrimerNivel?: number | null;
    alturaFueraDeRango?: boolean;
    pesoFueraDeRango?: boolean;
}

/**
 * Las decisiones contra las reglas que se mandan al guardar el personaje, sin repetidas. La oficialidad del personaje
 * guardado la calcula la API con ellas y con sus componentes; la web ya no manda `oficial`.
 */
export function decisionesHomebrewPersonaje(estado: EstadoDecisionesHomebrew): DecisionHomebrew[] {
    const salida: DecisionHomebrew[] = [];
    const vistas = new Set<string>();
    const anadir = (tipo: TipoDecisionHomebrew, id: unknown) => {
        const idElemento = toPositiveInt(id);
        const clave = `${tipo}:${idElemento}`;
        if (idElemento === null || vistas.has(clave))
            return;
        vistas.add(clave);
        salida.push({ tipo, idElemento });
    };
    if (estado.alineamientoRaza)
        anadir('alineamiento_raza', estado.idRaza);
    if (estado.alineamientoDeidad)
        anadir('alineamiento_deidad', estado.idDeidad);
    for (const idClase of estado.clasesConAlineamientoSaltado ?? [])
        anadir('alineamiento_clase', idClase);
    for (const idPlantilla of estado.plantillasSinRequisitos ?? [])
        anadir('requisitos_plantilla', idPlantilla);
    if (estado.edad === 'menor_que_la_inicial')
        anadir('edad_menor_que_la_inicial', estado.idClasePrimerNivel);
    else if (estado.edad)
        anadir(`edad_${estado.edad}`, estado.idRaza);
    if (estado.alturaFueraDeRango)
        anadir('altura_fuera_de_rango', estado.idRaza);
    if (estado.pesoFueraDeRango)
        anadir('peso_fuera_de_rango', estado.idRaza);
    return salida;
}

/** Un componente homebrew del personaje guardado (`homebrew.componentes` de `GET /personajes/{id}`). */
export interface ComponenteHomebrewGuardado {
    tabla: string;
    id: number;
    nombre: string | null;
}

/** Una decisión contra las reglas del personaje guardado (`homebrew.decisiones`). */
export interface DecisionHomebrewGuardada {
    tipo: TipoDecisionHomebrew | string;
    tabla: string | null;
    id: number | null;
    nombre: string | null;
}

/** Por qué es homebrew un personaje guardado, como lo da la API. */
export interface HomebrewGuardado {
    componentes: ComponenteHomebrewGuardado[];
    decisiones: DecisionHomebrewGuardada[];
}

/**
 * `homebrew` de `GET /personajes/{id}` (estricto: lo que no tiene la forma del contrato no entra). Sin él, sin motivos.
 */
export function normalizarHomebrewGuardado(raw: any): HomebrewGuardado {
    const entero = (valor: unknown): number | null => (Number.isInteger(valor) ? Number(valor) : null);
    const componentes = (Array.isArray(raw?.componentes) ? raw.componentes : [])
        .filter((c: any) => typeof c?.tabla === 'string' && Number.isInteger(c?.id))
        .map((c: any): ComponenteHomebrewGuardado => ({ tabla: c.tabla, id: c.id, nombre: toNullableText(c.nombre) }));
    const decisiones = (Array.isArray(raw?.decisiones) ? raw.decisiones : [])
        .filter((d: any) => typeof d?.tipo === 'string')
        .map((d: any): DecisionHomebrewGuardada => ({ tipo: d.tipo, tabla: toNullableText(d.tabla), id: entero(d.id), nombre: toNullableText(d.nombre) }));
    return { componentes, decisiones };
}

/**
 * Cómo se nombra cada tabla de la API en los motivos de una ficha guardada: las de `FAMILIAS_HOMEBREW` y lo que solo usa
 * la ficha guardada (la compra del final de la creación y las ventajas).
 */
const ETIQUETA_POR_TABLA: Readonly<Record<string, string>> = {
    ...Object.fromEntries(Object.values(FAMILIAS_HOMEBREW).map((familia) => [familia.tablaApi, familia.etiqueta])),
    razas: 'Raza',
    monstruos: 'Familiar o compañero',
    armas: 'Arma',
    armaduras: 'Armadura',
    objetos: 'Objeto',
    municiones: 'Munición',
    materiales: 'Material',
    encantamientos: 'Aptitud especial',
    ventajas: 'Ventaja o desventaja',
};

/** Lo que se lee de cada decisión: «Alineamiento que no admite su clase» (y, si lo tiene, «: Druida»). */
const TEXTO_POR_DECISION: Readonly<Record<TipoDecisionHomebrew, string>> = {
    alineamiento_raza: 'Alineamiento que no admite su raza',
    alineamiento_deidad: 'Alineamiento que no admite su deidad',
    alineamiento_clase: 'Alineamiento que no admite su clase',
    requisitos_plantilla: 'Plantilla sin sus requisitos',
    requisitos_dote: 'Dote sin sus prerrequisitos (mantenida al corregir la ficha)',
    edad_menor_que_la_mayoria: 'Edad por debajo de la mayoría de edad de su raza',
    edad_menor_que_la_inicial: 'Edad por debajo de la inicial de su clase',
    edad_mayor_que_la_maxima: 'Edad por encima de la máxima de su raza',
    altura_fuera_de_rango: 'Altura fuera del rango de su raza',
    peso_fuera_de_rango: 'Peso fuera del rango de su raza',
    edad_sin_ajuste: 'PJ a una edad sin ajuste de nivel',
    desconocida: 'Una regla saltada al crearlo (de antes de guardarse el motivo)',
    extra_de_dote_fuera_de_lista: 'Dote con un extra que no es de su lista (a revisar)',
};

/**
 * Los motivos por los que un personaje guardado es homebrew, para enseñarlos en su ficha: «Raza: Elfo (rol mapa mundi)»,
 * «Alineamiento que no admite su clase: Druida». Vacío si es oficial.
 */
export function motivosHomebrewGuardado(homebrew: HomebrewGuardado | null | undefined): string[] {
    const componentes = (homebrew?.componentes ?? [])
        .map((c) => `${ETIQUETA_POR_TABLA[c.tabla] ?? 'Elemento'}: ${`${c.nombre ?? ''}`.trim() || `#${c.id}`}`);
    const decisiones = (homebrew?.decisiones ?? []).map((d) => {
        const texto = TEXTO_POR_DECISION[d.tipo as TipoDecisionHomebrew] ?? 'Una regla saltada al crearlo';
        const nombre = `${d.nombre ?? ''}`.trim();
        return nombre ? `${texto}: ${nombre}` : texto;
    });
    return Array.from(new Set([...componentes, ...decisiones]));
}
