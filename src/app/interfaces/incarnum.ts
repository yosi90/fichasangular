import { ManualReferencia } from './manual';

/*
 * Magic of Incarnum (roadmap `PAUSADO_incarnum`, fase 3). Contrato: `docs/publica/INCARNUM.md`, con el glosario aprobado
 * (fusión, esencia, moldeado, vínculo). Los catálogos nuevos (`/incarnum/fusiones`, `/incarnum/chakras`,
 * `/incarnum/capacidad-esencia`) y lo que ganan clases, dotes, raciales, especiales y la ficha.
 */

/** Un elemento del libro con su nombre en español, el original en inglés y si el español es nuestra traducción. */
export interface NombreTraducible {
    Id: number;
    Nombre: string;
    Nombre_original: string | null;
    Traducido: boolean;
}

/** Categoría de un chakra: `Orden` 1 mínimo, 2 menor, 3 mayor, 4 corazón, 5 alma, 6 tótem. */
export interface ChakraCategoria extends NombreTraducible {
    Orden: number;
}

/** `GET /incarnum/chakras`: los diez chakras y el del tótem, en su orden. */
export interface Chakra extends NombreTraducible {
    Categoria: ChakraCategoria | null;
    /** La ranura de objeto que cierra su vínculo; el tótem no tiene. */
    Ranura: { Id: number; Nombre: string; } | null;
    Orden: number;
    Descripcion: string | null;
    /** Del libro u homebrew (desde el hito 8 del roadmap de inserciones, que deja dar de alta chakras). */
    Oficial: boolean;
    /**
     * Una criatura sin Constitución no lo tiene (el del alma, *Magic of Incarnum*, pág. 51): no se ocupa ni se vincula
     * (caché `chakras` 3, API 1.30.0).
     */
    Requiere_constitucion: boolean;
}

/** Una fusión que se moldea o se vincula en un chakra (`ChakraDetalle.Fusiones`). */
export interface ChakraFusion extends NombreTraducible {
    Ocupa: boolean;
    Vinculo: boolean;
}

/** Una clase que abre el chakra y desde qué nivel. */
export interface ChakraClase {
    Id: number;
    Nombre: string;
    Nivel: number;
}

/** `GET /incarnum/chakras/{id}`: el chakra con sus fusiones y las clases que lo abren. */
export interface ChakraDetalle extends Chakra {
    Fusiones: ChakraFusion[];
    Clases: ChakraClase[];
}

/** Dónde se moldea una fusión y qué hace al vincularla a cada chakra (`Fusion.Chakras`). */
export interface FusionChakra extends NombreTraducible {
    /** Se puede moldear en ese chakra. */
    Ocupa: boolean;
    /** Tiene efecto al vincularla a él (el del tótem solo tiene vínculo). */
    Vinculo: boolean;
    Efecto_vinculo: string | null;
}

/** Un descriptor de la fusión; `Actitud`, el componente de alineamiento de un descriptor de alineamiento. */
export interface FusionDescriptor {
    Id: number;
    Nombre: string;
    Actitud: { Id: number; Nombre: string; } | null;
}

/** `GET /incarnum/fusiones` y `/incarnum/fusiones/{id}`. Los `Datos_*` son internos y no se enseñan. */
export interface Fusion extends NombreTraducible {
    Descripcion: string | null;
    Efecto_basico: string | null;
    Efecto_esencia: string | null;
    Origen_descripcion: string | null;
    Salvacion: { Tipo: string | null; Efecto: string | null; } | null;
    /** Toma el alineamiento de quien la moldea: el alineamiento no la limita. */
    Alineado_portador: boolean;
    Manual: ManualReferencia;
    Oficial: boolean;
    Clases: { Id: number; Nombre: string; }[];
    Descriptores: FusionDescriptor[];
    Chakras: FusionChakra[];
    /**
     * La resistencia a la energía que da (caché `fusiones` 2, tanda 8y): `Valor_base + Por_esencia × esencia invertida`;
     * con `Id_actitud`, solo para quien la tiene en su alineamiento (la casulla planar), y con `Id_chakra`, solo vinculada a
     * ese chakra (las garras de kruthik, a los hombros). `[]` si ninguna.
     */
    Resistencias_energia?: FusionResistenciaEnergia[];
}

/** Una fila de `Fusion.Resistencias_energia` (tanda 8y). */
export interface FusionResistenciaEnergia {
    Id_tipo: number;
    Tipo: string;
    Valor_base: number;
    Por_esencia: number;
    Id_actitud: number | null;
    Actitud: string | null;
    /** El chakra al que tiene que estar vinculada (E2 de la revisión del máster de la 8y); `null`, cualquiera o ninguno. */
    Id_chakra?: number | null;
    Chakra?: string | null;
}

/** Un chakra de la fusión en su alta y su edición: dónde se moldea, dónde se vincula y qué hace vinculada ahí. */
export interface FusionChakraCuerpo {
    id_chakra: number;
    ocupa: boolean;
    vinculo: boolean;
    efecto_vinculo: string;
}

/**
 * Cuerpo de `POST /incarnum/fusiones/add` y `PUT /incarnum/fusiones/<id>` (hito 8 del roadmap de inserciones). Sin los
 * datos de juego (`Datos_*`): la edición conserva los que hay.
 */
export interface FusionCuerpo {
    fusion: {
        nombre: string;
        nombre_original: string | null;
        traducido: boolean;
        descripcion: string;
        efecto_basico: string;
        efecto_esencia: string;
        origen_descripcion: string;
        salvacion: { tipo: string | null; efecto: string | null; } | null;
        alineado_portador: boolean;
        id_manual: number;
        pagina: number;
        oficial: boolean;
    };
    clases: number[];
    descriptores: number[];
    chakras: FusionChakraCuerpo[];
}

/** Cuerpo de `POST /incarnum/chakras/add` y `PUT /incarnum/chakras/<id>`: solo su fila. */
export interface ChakraCuerpo {
    chakra: {
        nombre: string;
        nombre_original: string | null;
        traducido: boolean;
        id_categoria: number;
        id_ranura: number | null;
        orden: number;
        descripcion: string;
        oficial: boolean;
    };
}

/** `GET /incarnum/capacidad-esencia`: un tramo de la tabla 2-1; el último no tiene tope y sube cada `Incremento_cada`. */
export interface CapacidadEsencia {
    Nivel_minimo: number;
    Nivel_maximo: number | null;
    Capacidad: number;
    Incremento_cada: number | null;
}

/** Una fila de la tabla de moldeado de la clase. */
export interface ClaseMoldeadoNivel {
    Nivel: number;
    Fusiones: number;
    Esencia: number;
    Vinculos: number;
}

/** Un chakra que la clase abre para vincular, desde su nivel. */
export interface ClaseMoldeadoChakra extends NombreTraducible {
    Nivel: number;
}

/**
 * La capacidad de esencia de más que da una clase desde un nivel (`Clase.Capacidad_extra`, desde la caché `clases` 37) a los
 * crisoles de todas las clases del personaje vinculados a `Chakra` o con `Descriptor`, o al receptáculo de `Dote`: uno solo
 * de los tres (los otros, `null`). De cada objetivo cuenta la fila de nivel más alto que alcanza la clase (es total).
 */
export interface ClaseCapacidadExtra {
    Nivel: number;
    Bono: number;
    Chakra: NombreTraducible | null;
    Descriptor: { Id: number; Nombre: string; } | null;
    Dote: { Id: number; Nombre: string; } | null;
}

/** Bonificador de capacidad desde un nivel (total, sustituye al anterior); con `Chakra`, solo para la fusión vinculada a él. */
export interface ClaseMoldeadoCapacidad {
    Nivel: number;
    Bonificador: number;
    Chakra: NombreTraducible | null;
}

/** Cómo moldea: igual en el `Moldeado` de una clase y en el de un nivel de sustitución. */
export interface MoldeadoCabecera {
    Divisor_nivel_moldeador: number;
    Caracteristica_cd: { Id: number; Nombre: string; } | null;
    Caracteristica_fusiones: { Id: number; Nombre: string; } | null;
    Limitado_por_alineamiento: boolean;
}

/** `Moldeado` de la clase: lo que dice que una clase es de moldeador (`null` si no moldea). */
export interface ClaseMoldeado extends MoldeadoCabecera {
    /**
     * La clase de cuya lista de crisoles moldea, con su propio divisor, sus características y su límite por alineamiento
     * (el guerrero de las púas, la del nacido del alma); `null`, la suya. Con ella, `Fusiones` es la de esa clase.
     */
    Lista?: { Id: number; Nombre: string; } | null;
    Niveles: ClaseMoldeadoNivel[];
    Chakras: ClaseMoldeadoChakra[];
    Capacidad: ClaseMoldeadoCapacidad[];
    /** Desde un nivel, la fusión vinculada a ese chakra suma al nivel de moldeador (total; el tótem del totemista, +1 a nivel 6). */
    Nivel_moldeador_chakras: { Nivel: number; Bonificador: number; Chakra: NombreTraducible; }[];
    /**
     * Desde un nivel, una fusión se vincula a la vez a ese chakra y al que ocupa, con los dos beneficios y gastando dos
     * vínculos (el tótem del totemista de nivel 11).
     */
    Doble_vinculo: { Nivel: number; Chakra: NombreTraducible; }[];
    Fusiones: NombreTraducible[];
}

/**
 * El moldeado que da un nivel de sustitución a una clase que no moldea (`SustitucionNivel.Moldeado`; el monje skarn de
 * 10.º): la lista de otra clase, sus características y lo que da desde ese nivel.
 */
export interface SustitucionMoldeado extends MoldeadoCabecera {
    Lista: { Id: number; Nombre: string; };
    Fusiones: number;
    Esencia: number;
    Vinculos: number;
    Chakras: NombreTraducible[];
}

/** Un chakra de una fila del moldeado racial, con la capacidad de más que da a la fusión vinculada a él (el tótem, +1). */
export interface RacialMoldeadoChakra extends NombreTraducible {
    Capacidad_bono: number;
}

/** Una fila del moldeado racial: la de una categoría de edad (el dragón de incarnum) o la de todas (`Categoria_edad` `null`). */
export interface RacialMoldeadoFila {
    Categoria_edad: { Id: number; Nombre: string; } | null;
    Fusiones: number;
    Vinculos: number;
    Esencia: number;
    /** `null`: sus DG raciales. */
    Nivel_moldeador: number | null;
    /** `null`: la básica por nivel de personaje. */
    Capacidad: number | null;
    Chakras: RacialMoldeadoChakra[];
}

/**
 * `Moldeado` de un racial que moldea crisoles como una clase (el dragón de incarnum, el gigante totémico; API 1.30.0):
 * de la lista de una clase, con una fila por categoría de edad o una para todas.
 */
export interface RacialMoldeado extends Omit<MoldeadoCabecera, 'Divisor_nivel_moldeador'> {
    Lista: { Id: number; Nombre: string; };
    Filas: RacialMoldeadoFila[];
}

/** Una habilidad que es de clase solo con un alineamiento básico (`Habilidades.Por_alineamiento`). */
export interface ClaseHabilidadPorAlineamiento {
    Id_habilidad: number;
    Habilidad: string;
    Id_extra: number | null;
    Extra: string | null;
    Alineamiento: { Id: number; Nombre: string; };
}

/** `Incarnum` de una dote. */
export interface DoteIncarnum {
    Esencia_reserva: number;
    /** Lo que suma si el personaje ya moldea fusiones (Esencia adicional); `null` si es lo mismo. */
    Esencia_reserva_moldeador: number | null;
    Receptaculo: boolean;
    Capacidad: { Bono: number; Ambito: 'fusiones' | 'dotes'; Tope_constitucion: boolean; } | null;
    /** El chakra elegido como extra queda abierto: se le vincula con los vínculos de sus clases (sin ninguno, uno de la dote). */
    Abre_chakra: boolean;
    /** Cuántas fusiones admite a la vez el chakra elegido como extra, moldeadas y vinculadas (Chakra doble: 2); `null`, una. */
    Fusiones_en_chakra: number | null;
    /** Si la dote da una fusión, su nivel de moldeador es el nivel de personaje entre esto. */
    Divisor_nivel_moldeador: number | null;
    /** Si la dote da una fusión, la característica de su CD (Moldear fusión: Constitución). */
    Caracteristica_cd_fusion: { Id: number; Nombre: string; } | null;
    /** La característica del moldeado que cambia por otra (Moldeador muerto viviente: Constitución por Sabiduría). */
    Sustituye_caracteristica: { De: { Id: number; Nombre: string; }; Por: { Id: number; Nombre: string; }; } | null;
    /** PG por cada punto de la reserva de esencia (Corazón de incarnum). */
    Pg_por_esencia: number;
    /** PG por cada dote de `Tipo` (Cuerpo fortalecido por el incarnum: 2 por dote de incarnum). */
    Pg_por_dote: { Valor: number; Tipo: { Id: number; Nombre: string; }; } | null;
    /** Deja moldear las fusiones con estos descriptores aunque el alineamiento no lo permita. */
    Descriptores_sin_alineamiento: { Id: number; Nombre: string; }[];
}

/** Un bono a todas las pruebas de una habilidad y 1 más por cada `Fusiones_por_punto` fusiones moldeadas. */
export interface HabilidadPorFusiones {
    Habilidad: string;
    Ids_habilidad: number[];
    Bono: number;
    Fusiones_por_punto: number;
}

/** `Esencia` de un racial o un especial de clase. */
export interface EsenciaRasgo {
    Reserva: number;
    Receptaculo: boolean;
    /**
     * Solo en los especiales: si es receptáculo, su capacidad es el nivel de las clases que lo dan entre esto (la Mejora
     * de las púas: 2), en vez de la de la tabla; `null`, la de la tabla.
     */
    Capacidad_divisor_nivel_clase?: number | null;
    /** El Saber racial del rilkan (vacío en los especiales). */
    Habilidades_por_fusiones: HabilidadPorFusiones[];
}

// --- El bloque `incarnum` de la ficha (calculado por la API) ---------------------------------------------------------

/** Un elemento de la ficha con su nombre traducible, en las claves de la ficha. */
export interface PersonajeIncarnumRef {
    id: number;
    nombre: string;
    nombreOriginal: string | null;
    traducido: boolean;
}

export interface PersonajeIncarnumParte {
    tipo: string;
    origen: string;
    valor: number;
}

/** Una CD de fusión de la ficha: `base` (10 + `modificador` de `caracteristica`) + la esencia invertida. */
export interface PersonajeIncarnumCd {
    base: number;
    caracteristica: string;
    modificador: number;
}

/**
 * Un aumento de clase moldeadora que eligió esta clase: la clase y el nivel que lo dan, su tipo, si sube la fila de su
 * tabla (`subeTabla`; si no, solo el nivel de moldeador) y las fusiones y los vínculos de más.
 */
export interface PersonajeIncarnumAumento {
    clase: { id: number; nombre: string; };
    nivel: number;
    tipo: { id: number; nombre: string; };
    subeTabla: boolean;
    fusionesExtra: number;
    vinculosExtra: number;
}

export interface PersonajeIncarnumClase {
    id: number;
    nombre: string;
    /**
     * De dónde salen sus crisoles: una clase o el moldeado de un racial (el dragón de incarnum; API 1.30.0). Sin el campo,
     * una clase. La clave de la entrada es la pareja (`claveFuenteIncarnum`): una clase y un racial pueden tener el mismo id.
     */
    origen?: 'clase' | 'racial';
    /** En un racial, la categoría de edad de la fila que cuenta (`null`: la de todas). */
    categoriaEdad?: { id: number; nombre: string; } | null;
    nivel: number;
    /** La fila de su tabla de moldeado: su nivel más los aumentos que la suben (los chakras siguen con `nivel`). */
    nivelTabla: number;
    nivelMoldeador: number;
    /** El nivel de moldeador de la fusión vinculada a un chakra que lo sube (el tótem). */
    nivelMoldeadorChakras: { chakra: PersonajeIncarnumRef; nivelMoldeador: number; }[];
    fusionesTabla: number;
    fusionesMaximas: number;
    caracteristicaFusiones: string | null;
    esencia: number;
    vinculos: number;
    chakrasAbiertos: (PersonajeIncarnumRef & { nivel: number; })[];
    capacidadFusiones: number;
    capacidadChakras: { chakra: PersonajeIncarnumRef; capacidad: number; }[];
    cd: PersonajeIncarnumCd | null;
    limitadoPorAlineamiento: boolean;
    /** La clase de cuya lista moldea: ella misma o, con el moldeado de un nivel de sustitución, otra (el nacido del alma). */
    lista: { id: number; nombre: string; };
    /** Los chakras a los que una fusión suya se vincula a la vez que al que ocupa (gasta dos vínculos; el tótem desde el 11). */
    chakrasDobleVinculo: PersonajeIncarnumRef[];
    /** Los aumentos de clase moldeadora que la eligieron (vacía si ninguno). */
    aumentos: PersonajeIncarnumAumento[];
}

export interface PersonajeIncarnumReceptaculo {
    tipo: 'dote' | 'racial' | 'especial';
    id: number;
    nombre: string;
    capacidad: number;
    esencia: number;
}

export interface PersonajeIncarnumFusionFormada {
    fusion: PersonajeIncarnumRef;
    clase: { id: number; nombre: string; } | null;
    /** El racial de cuyo moldeado sale (el dragón de incarnum), o `null`. */
    racial?: { id: number; nombre: string; } | null;
    chakra: PersonajeIncarnumRef;
    vinculo: PersonajeIncarnumRef | null;
    /** El otro chakra al que se vincula a la vez (el doble vínculo del tótem), o `null`. */
    segundoVinculo: PersonajeIncarnumRef | null;
    /**
     * El componente del alineamiento con el que la moldea (la casulla planar; tanda 8z), o `null` sin elegir. Su resistencia
     * cuenta solo la energía de ese componente si sigue en su alineamiento (`actitudesDelMoldeado`).
     */
    actitud?: { id: number; nombre: string; } | null;
    esencia: number;
    capacidad: number;
    nivelMoldeador: number | null;
    cd: number | null;
}

export interface PersonajeIncarnumFormacion {
    fusiones: PersonajeIncarnumFusionFormada[];
    esenciaInvertida: number;
}

/** El ámbito de una capacidad de más de una clase (`ClaseCapacidadExtra`) en `capacidad.modificadores`. */
export type AmbitoCapacidadDeClase = 'chakra' | 'descriptor' | 'dote';

/**
 * Lo que sube la capacidad de esencia. Las dotes (`fusiones`: una sola fusión; `dotes`: los receptáculos de dotes): `bono`,
 * el de la dote (+1); `tope`, el modificador de Constitución si la dote lo tiene, la capacidad que no pasa con ella (nunca
 * baja la que ya tenía), o `null`. Las clases a su nivel (`chakra`, `descriptor`, `dote`; desde la API 1.28.0): `clase`, la
 * que la da, y el objetivo con la clave de su ámbito; sin tope, para los crisoles de todas las clases vinculados a ese
 * chakra o con ese descriptor, o para el receptáculo de esa dote.
 */
export interface PersonajeIncarnumModificadorCapacidad {
    origen: string;
    ambito: 'fusiones' | 'dotes' | AmbitoCapacidadDeClase;
    bono: number;
    tope: number | null;
    clase?: { id: number; nombre: string; };
    chakra?: PersonajeIncarnumRef;
    descriptor?: { id: number; nombre: string; };
    dote?: { id: number; nombre: string; };
}

/** `incarnum` de la ficha: `null` si el personaje no tiene nada de incarnum. */
export interface PersonajeIncarnum {
    nivelPersonaje: number;
    reserva: { total: number; desglose: PersonajeIncarnumParte[]; };
    capacidad: { basica: number; modificadores: PersonajeIncarnumModificadorCapacidad[]; };
    puedeMoldear: boolean;
    clases: PersonajeIncarnumClase[];
    chakrasDeDotes: { chakra: PersonajeIncarnumRef; dote: { id: number; nombre: string; }; }[];
    /**
     * Los chakras que abren sus clases para los crisoles de todas sus clases moldeadoras, con los vínculos de cada una (el
     * maestro forjador del alma de hierro); sin la excepción de quien no tiene vínculos de clase.
     */
    chakrasDeClases: { chakra: PersonajeIncarnumRef; clase: { id: number; nombre: string; }; }[];
    /**
     * Los chakras que no tiene por no tener Constitución (`Chakra.Requiere_constitucion`: el del alma): no salen en los
     * demás y la formación no los usa. Sin el campo, ninguno.
     */
    chakrasNoDisponibles?: PersonajeIncarnumRef[];
    /** Los chakras que admiten más de una fusión a la vez, moldeadas y vinculadas, por una dote (Chakra doble: 2). */
    chakrasDobles: { chakra: PersonajeIncarnumRef; dote: { id: number; nombre: string; }; fusiones: number; }[];
    fusionesDeDotes: {
        fusion: PersonajeIncarnumRef;
        dote: { id: number; nombre: string; };
        nivelMoldeador: number | null;
        /** La CD de su fusión: `base` + la esencia invertida (`null` si la dote no la da). */
        cd: PersonajeIncarnumCd | null;
    }[];
    receptaculos: PersonajeIncarnumReceptaculo[];
    /** Los PG que dan sus dotes por la reserva o por cada dote de un tipo (ya van en sus PG: es su desglose). */
    puntosGolpe: PersonajeIncarnumParte[];
    /** Lo que suman sus raciales a una habilidad según las fusiones de la formación (el Saber racial del rilkan). */
    bonosHabilidad: { origen: string; habilidad: string; idsHabilidad: number[]; bono: number; fusiones: number; }[];
    formacion: PersonajeIncarnumFormacion | null;
}

// --- La formación de partida de `POST /personajes/add` (opcional) -----------------------------------------------------

export interface FormacionIncarnumFusionDto {
    idFusion: number;
    /** La clase de cuya lista sale; sin él ni `idRacial`, la fusión elegida con una dote (Moldear fusión). */
    idClase?: number | null;
    /** El racial de cuyo moldeado sale (el dragón de incarnum); nunca con `idClase`. */
    idRacial?: number | null;
    idChakra: number;
    idChakraVinculo?: number | null;
    /** El otro chakra al que se vincula a la vez (doble vínculo): con `idChakraVinculo`, el que ocupa y el del tótem. */
    idChakraSegundoVinculo?: number | null;
    /**
     * El componente de su alineamiento con el que se moldea (tanda 8z: la casulla planar, *Magia del incarnum*, págs. 82-83),
     * en las fusiones con `Resistencias_energia` por actitud: una de esas actitudes y de su alineamiento; con dos que valgan,
     * obligatorio (`componentesDelMoldeado`).
     */
    idActitud?: number | null;
    esencia: number;
}

export interface FormacionIncarnumReceptaculoDto {
    tipo: 'dote' | 'racial' | 'especial';
    id: number;
    esencia: number;
}

export interface FormacionIncarnumDto {
    fusiones: FormacionIncarnumFusionDto[];
    receptaculos: FormacionIncarnumReceptaculoDto[];
}
