import type { QuienHace } from 'src/app/interfaces/comercio';
import type { MetodoCaracteristicas } from 'src/app/services/utils/metodos-caracteristicas';
import { Comodin } from './comodin';
import { FormacionIncarnumDto } from './incarnum';
import type { OrigenTruco } from './monstruo';
import type { DecisionHomebrew } from '../services/utils/personaje-oficialidad';
import type { HuecoDote } from '../services/utils/progresion-epica';
import type { ReglaIgnorada } from '../services/utils/reglas-ignoradas';

export interface PersonajeContextoIdsDto {
    idCampana?: number | null;
    idTrama?: number | null;
    idSubtrama?: number | null;
    idRegion?: number | null;
    idAlineamiento?: number | null;
    idDeidad?: number | null;
    idGenero?: number | null;
    idManiobrabilidad?: number | null;
    idEspArcana?: number | null;
    idEspPsionica?: number | null;
    idDisProhibida?: number | null;
    catalogos?: {
        clases?: CatalogoNombreIdDto[];
        dominios?: CatalogoNombreIdDto[];
        idiomas?: CatalogoNombreIdDto[];
        ventajas?: CatalogoNombreIdDto[];
        escuelas?: CatalogoNombreIdDto[];
        disciplinas?: CatalogoNombreIdDto[];
        regiones?: CatalogoNombreIdDto[];
    };
}

export interface PersonajeCaracteristicaCreateDto {
    valor: number;
    minimo: number;
    perdido: boolean;
}

export interface CatalogoNombreIdDto {
    id: number;
    nombre: string;
}

export interface PersonajeCreateModificadorValorDto {
    valor: number;
    origen?: string;
}

/** Un modificador `{ valor, origen }`; en los varios de las salvaciones, con `condicion` si es condicional. */
export interface PersonajeCreateModificadorSalvacionDto extends PersonajeCreateModificadorValorDto {
    condicion?: string;
}

export interface PersonajeCreateModificadoresDto {
    ca?: PersonajeCreateModificadorValorDto[];
    iniciativa?: PersonajeCreateModificadorValorDto[];
    presa?: PersonajeCreateModificadorValorDto[];
    salvaciones?: {
        fortaleza?: {
            claseos?: PersonajeCreateModificadorValorDto[];
            varios?: PersonajeCreateModificadorSalvacionDto[];
        };
        reflejos?: {
            claseos?: PersonajeCreateModificadorValorDto[];
            varios?: PersonajeCreateModificadorSalvacionDto[];
        };
        voluntad?: {
            claseos?: PersonajeCreateModificadorValorDto[];
            varios?: PersonajeCreateModificadorSalvacionDto[];
        };
    };
}

export interface PersonajeCreateColeccionesDto {
    clases?: Array<{ idClase: number; nivel: number; }>;
    /** Solo al leer la entrada de una sesión: en cuál la adquirió (sin él, al crearlo) y lo que salió en los DG que le dio. */
    plantillas?: Array<{ idPlantilla: number; idSesion?: number; tiradas?: number[]; }>;
    subtipos?: Array<{ idSubtipo: number; }>;
    competencia_arma?: Array<{ idArma: number; origen?: string; }>;
    competencia_armadura?: Array<{ idArmadura: number; origen?: string; }>;
    competencia_grupo_arma?: Array<{ idGrupoArma: number; origen?: string; }>;
    competencia_grupo_armadura?: Array<{ idGrupoArmadura: number; origen?: string; }>;
    dgsExtra?: Array<{ valor: number; origen?: string; teriantropia?: boolean; }>;
    escuelasProhibidas?: Array<{ idEscuela: number; }>;
    rd?: Array<{ rd: string; origen?: string; }>;
    rc?: Array<{ rc: string; origen?: string; }>;
    re?: Array<{ re: string; origen?: string; }>;
    enemigosPredilectos?: Array<{ idEnemigo: number; cantidad?: number; }>;
    habilidades?: {
        base?: Array<{
            idHabilidad: number;
            idExtra?: number;
            clasea?: boolean;
            rangos?: number;
            rangosVarios?: number;
            modVarios?: string;
        }>;
        custom?: Array<{
            idHabilidad: number;
            idExtra?: number;
            clasea?: boolean;
            rangos?: number;
            rangosVarios?: number;
            modVarios?: string;
        }>;
    };
    ventajas?: Array<{ idVentaja: number; }>;
    /** `idClase`: la clase de cuya tabla sale la elección del extra («Elegir»; API 1.68.0, tanda 8x). */
    especiales?: Array<{ idEspecial: number; idExtra?: number; idClase?: number; }>;
    idiomas?: Array<{ idIdioma: number; origen?: string; }>;
    /**
     * `nivelEspacioConjuro`: el nivel del espacio de conjuro de una dote con `Espacio_conjuro_adicional` (Capacidad de
     * conjuros mejorada; reglas épicas, tanda 4). Obligatorio en ellas y prohibido en las demás.
     */
    dotes?: Array<{ idDote: number; idExtra?: number; origen?: string; extraArmaNatural?: boolean; nivelEspacioConjuro?: number; }>;
    dominios?: Array<{ idDominio: number; origen?: string; }>;
    /**
     * Los dominios de su lanzamiento racial (tanda 8o), de las candidatas de su raza: en el alta, todos los que elige; sin
     * la clave, un cambio de la ficha conserva los que tenía.
     */
    dominiosRaciales?: Array<{ idDominio: number; }>;
    /**
     * `idClase`: la clase que lo da (un mismo conjuro, una vez por clase; desde el 2026-11-07); `origen`: de dónde sale;
     * `copiado`: se copió al libro (comprado), no se eligió al subir de nivel; `idDote`: la dote que lo da (uno de los de más
     * de Conocimiento de conjuros; reglas épicas, tanda 4b), con su `idClase` y sin `copiado`.
     */
    conjurosConocidos?: Array<{ idConjuro: number; idClase?: number; origen?: string; copiado?: boolean; idDote?: number; }>;
    sortilegas?: Array<{ idConjuro: number; nivelLanz?: string; usos?: string; dgs?: number; origen?: string; }>;
    raciales?: Array<{ idRacial: number; origen?: string; }>;
}

export interface PersonajeContextoCreacionCampanaDto {
    tiradaMinimaDeclarada?: number | null;
    tablasDadosUsadas?: number | null;
    overrideReglasCampana?: boolean;
    /** Tiradas o una serie fija (élite, corrientes o estándar; fase 5). Sin él, tiradas. */
    metodoCaracteristicas?: MetodoCaracteristicas;
}

export interface PersonajeProgresionLanzadorSeleccionDto {
    idClaseAplicada: number;
    nivelClaseAplicado: number;
    indiceAumento: number;
    idClaseObjetivo: number;
}

export interface PersonajeProgresionLanzadorDto {
    selecciones: PersonajeProgresionLanzadorSeleccionDto[];
}

/**
 * El aumento de clase moldeadora de un nivel (*Magic of Incarnum*; `docs/publica/INCARNUM.md`): la clase y el nivel que lo
 * dan y la clase moldeadora del personaje a la que va (nunca la propia clase).
 */
export interface PersonajeProgresionMoldeadorSeleccionDto {
    idClaseAplicada: number;
    nivelClaseAplicado: number;
    idClaseObjetivo: number;
}

export interface PersonajeProgresionMoldeadorDto {
    selecciones: PersonajeProgresionMoldeadorSeleccionDto[];
}

/**
 * A qué clase lanzadora y a qué nivel de conjuro va un conjuro diario adicional de un nivel de otra clase suya (desde la API
 * 1.107.0; `Conjuros_diarios_adicionales` de la tabla de la clase).
 */
export interface PersonajeConjuroAdicionalDto {
    idClaseAplicada: number;
    nivelClaseAplicado: number;
    idClaseObjetivo: number;
    nivelConjuro: number;
}

export interface PersonajeConjurosAdicionalesDto {
    selecciones: PersonajeConjuroAdicionalDto[];
}

export interface PersonajeCreateRequestDto {
    /** Su dueño deja que la web que dirige la campaña apunte en su ficha: obligatorio en una de tipo `aventura` (`409 falta_aceptar_la_aventura`). */
    aceptaAventura?: boolean;
    personaje: {
        nombre: string;
        ataqueBase: string;
        idRaza: number;
        idRazaBase?: number | null;
        idTipoCriatura: number;
        idRegion: number;
        campana?: { id: number; } | null;
        trama?: { id: number; } | null;
        subtrama?: { id: number; } | null;
        descripcionPersonalidad?: string;
        descripcionHistoria?: string;
        armaduraNatural?: number;
        caDesvio?: number;
        altura?: number;
        edad?: number;
        peso?: number;
        ajuste?: number;
        deidad?: number;
        idAlineamiento?: number;
        idGenero?: number;
        puntosGolpe?: number;
        pgsLic?: number;
        correr?: number;
        nadar?: number;
        volar?: number;
        idManiobrabilidad?: number;
        trepar?: number;
        excavar?: number;
        espacio?: number;
        alcance?: number;
        idEspArcana?: number;
        idEspPsionica?: number;
        idDisProhibida?: number;
        visible_otros_usuarios: boolean;
        /** `pj` (por defecto) o `pnj` (desde el 2026-10-31). Un PNJ sin campaña se guarda privado aunque llegue `visible_otros_usuarios`; el de una campaña, con lo que llega (sus jugadores lo ven si es `true`). */
        tipo?: 'pj' | 'pnj';
        /** La edad elegida en una raza por edades: un `Pasos_edad[].Id` de la raza (obligatorio en ellas). */
        idPasoEdad?: number;
        /** Un PNJ avanzado por DG: sus DG raciales totales, uno de `Raza.Avance_dg.Opciones` (API 1.33.0). */
        dgsRacialesAvance?: number;
        /** Cómo se generaron sus características (API 1.35.0); sin él, el de `contextoCreacionCampana` o las tiradas. */
        metodoCaracteristicas?: MetodoCaracteristicas;
    };
    caracteristicas: {
        fuerza: PersonajeCaracteristicaCreateDto;
        destreza: PersonajeCaracteristicaCreateDto;
        constitucion: PersonajeCaracteristicaCreateDto;
        inteligencia: PersonajeCaracteristicaCreateDto;
        sabiduria: PersonajeCaracteristicaCreateDto;
        carisma: PersonajeCaracteristicaCreateDto;
    };
    tamano: {
        idTamano: number;
        origen: string;
    };
    modificadores?: PersonajeCreateModificadoresDto;
    colecciones?: PersonajeCreateColeccionesDto;
    progresionLanzador?: PersonajeProgresionLanzadorDto;
    /** Los aumentos de clase moldeadora elegidos (desde la API 1.27.0). */
    progresionMoldeador?: PersonajeProgresionMoldeadorDto;
    conjurosAdicionales?: PersonajeConjurosAdicionalesDto;
    contextoCreacionCampana?: PersonajeContextoCreacionCampanaDto;
    familiar?: PersonajeCreateFamiliarDto;
    companero?: PersonajeCreateCompaneroDto;
    /** La montura especial (desde la API 1.54.0; contrato: `personajes.md`, bloque `montura`). */
    montura?: PersonajeCreateMonturaDto;
    /** Magic of Incarnum: la formación de partida de un moldeador (opcional; `docs/publica/INCARNUM.md`). */
    incarnum?: FormacionIncarnumDto;
    /**
     * Las decisiones de la creación que contradicen las reglas (desde el 2026-11-06; `decisionesHomebrewPersonaje`). La
     * oficialidad no se manda: la calcula la API con ellas y con lo que usa el personaje.
     */
    decisionesHomebrew?: DecisionHomebrew[];
    /**
     * El orden real de sus niveles de clase, con la tirada de PG y lo que eligió en cada uno (desde el 2026-11-07,
     * sesiones fase 1; `docs/publica/SESIONES_FRONT.md`). Opcional: sin él, la API los guarda con el orden por conocer.
     */
    niveles?: PersonajeCreateNivelDto[];
}

/** Lo que se eligió en un nivel (`niveles[].elecciones[]`): `idElemento` es del catálogo de su `tipo`. */
export interface PersonajeCreateNivelEleccionDto {
    tipo: 'dote' | 'incremento' | 'especial' | 'dominio' | 'conjuro' | 'idioma' | 'rangos' | 'aumento_lanzador' | 'conjuro_olvidado'
        | 'aumento_moldeador';
    idElemento?: number | null;
    /** El extra de la dote, la aptitud o la habilidad; en un conjuro (también el olvidado), la clase que lo da. */
    idExtra?: number | null;
    /**
     * Los rangos, el +1 del incremento, el índice del aumento de lanzador o, en `conjuro_olvidado` (el intercambio del
     * bardo y el hechicero, desde el 2026-11-12), el conjuro que aprende en su lugar.
     */
    valor?: number | null;
    origen?: string | null;
    /**
     * Solo en una dote: el hueco en que va (reglas épicas, tanda 3; API 1.40.0): `nivel` (la de cada tres niveles),
     * `adicional` (de una aptitud o de un rasgo), `epica` (la dote adicional épica de la clase de ese nivel) o `raza`. Sin
     * él, no se sabe (las fichas de antes) o se otorga sin elegirla.
     */
    hueco?: HuecoDote | null;
}

/** Un nivel de clase en el orden en que se tomó (`niveles[]` de `POST /personajes/add`). */
export interface PersonajeCreateNivelDto {
    idClase: number;
    nivelClase: number;
    /**
     * El nivel de sustitución que toma en lugar del estándar (`SustitucionNivel.Id` de su clase y de ese nivel de clase;
     * desde el 2026-11-22, R8). Sin él o `null`, el estándar.
     */
    idNivelSustitucion?: number | null;
    /** Su DG: lo que salió en el dado y si se tomó al máximo sin tirar (el primer DG del personaje). */
    pg?: { tirada: number | null; maximo: boolean; };
    elecciones?: PersonajeCreateNivelEleccionDto[];
    /**
     * Solo al leer la entrada de una sesión (reglas épicas, tanda 1): si es un nivel épico (el NEP quedó en 21 o más al
     * ganarlo). Lo pone la API; el alta y los cambios no lo leen (`services/utils/niveles-epicos.ts`).
     */
    epico?: boolean;
    /** Solo al leer la entrada de una sesión: en cuál lo ganó. */
    idSesion?: number | null;
}

/** Una habilidad de un familiar o un compañero (`familiar.habilidades[]`, `companero.habilidades[]`). */
export interface PersonajeCreateHabilidadMascotaDto {
    idHabilidad: number;
    /** -1 sin extra; 0 «Elegir»; si no, el id en `extras_habilidades`. */
    idExtra: number;
    rangos: number;
}

/** El familiar del personaje (`POST /personajes/add`, bloque `familiar`): se guarda como un familiar propio. */
export interface PersonajeCreateFamiliarDto {
    nombre: string;
    idMonstruo: number;
    idPlantilla: number;
    vida: number;
    ataqueBase: number;
    fortaleza: number;
    reflejos: number;
    voluntad: number;
    armaduraNatural: number;
    inteligencia: number;
    rc?: string;
    habilidades: PersonajeCreateHabilidadMascotaDto[];
    especiales: Array<{ idEspecial: number; }>;
    dotes: Array<{ idDote: number; idExtra: number; }>;
    /**
     * Inactivo hasta que vuelva a cumplir lo que pide su fila de la lista (contrato: `personajes.md`, «La mascota inactiva,
     * y la mascota en los cambios de la ficha»); sin él, activo. La web lo manda solo cuando lo está.
     */
    inactiva?: boolean;
}

/** El compañero animal del personaje (`POST /personajes/add`, bloque `companero`). */
export interface PersonajeCreateCompaneroDto {
    nombre: string;
    idMonstruo: number;
    idPlantilla: number;
    vida: number;
    dgAdi: number;
    armaduraNatural: number;
    fuerza: number;
    destreza: number;
    inteligencia: number;
    trucosAdi: number;
    habilidades: PersonajeCreateHabilidadMascotaDto[];
    especiales: Array<{ idEspecial: number; idExtra: number; }>;
    /**
     * Las de su tabla (sin `dg`) y las que elige con sus DG (con `dg`, el DG total en que la ganó; contrato: «Las dotes y
     * las mejoras que elige el compañero»). Las de su monstruo no se mandan.
     */
    dotes: Array<{ idDote: number; idExtra: number; dg?: number; }>;
    /** Sus mejoras de característica (+1 al llegar a cada múltiplo de 4 DG por sus DG adicionales). */
    mejoras?: Array<{ dg: number; idCaracteristica: number; }>;
    /**
     * Los trucos que sabe (contrato: «Los trucos del compañero»): los de su monstruo (`monstruo`), los adicionales de su tabla
     * (`adicional`, con el `orden` en que los eligió) y los enseñados (`ensenado`). Sin ellos, la API guarda los de su monstruo.
     */
    trucos?: Array<{ idTruco: number; origen: OrigenTruco; orden?: number; }>;
    /** Inactivo hasta que vuelva a cumplir lo que pide su fila de la lista (como el del familiar); sin él, activo. */
    inactiva?: boolean;
}

/**
 * La montura especial del alta (bloque `montura`, desde la API 1.54.0; contrato: `personajes.md`): como el compañero, sin
 * trucos y con su resistencia a conjuros (`rc`: un número, o `null` o «No» sin ella). La ficha (`GET /personajes/{id}`) y la
 * entrada de la sesión la devuelven con esta misma forma.
 */
export interface PersonajeCreateMonturaDto {
    nombre: string;
    idMonstruo: number;
    idPlantilla: number;
    vida: number;
    dgAdi: number;
    armaduraNatural: number;
    fuerza: number;
    destreza: number;
    inteligencia: number;
    rc: number | string | null;
    habilidades: PersonajeCreateHabilidadMascotaDto[];
    especiales: Array<{ idEspecial: number; idExtra: number; }>;
    dotes: Array<{ idDote: number; idExtra: number; dg?: number; extraArmaNatural?: number; }>;
    mejoras?: Array<{ dg: number; idCaracteristica: number; }>;
    inactiva?: boolean;
}

export interface PersonajeCreateMascotasDto {
    familiar?: PersonajeCreateFamiliarDto;
    companero?: PersonajeCreateCompaneroDto;
    montura?: PersonajeCreateMonturaDto;
}

export interface PersonajeCreateApiResponseDto {
    message: string;
    idPersonaje: number;
    ownerUserId: string;
    /** Su sesión 0 «Creación», abierta (desde el 2026-11-07). */
    idSesion?: number;
    /** `[{ code, mensaje, field }]` (desde el 2026-11-12); se lee con `leerReglasIgnoradas`. */
    reglasIgnoradas?: unknown;
}

export interface PersonajeCreateResponseDto {
    message: string;
    idPersonaje: number;
    ownerUserId: string;
    idSesion?: number;
    /** Lo que el alta se ha saltado de la política de su campaña (el máster con `overrideReglasCampana` o un PNJ). */
    reglasIgnoradas: ReglaIgnorada[];
}

/*
 * Las partes nuevas de `PersonajeDetalle` (`GET /personajes/{id}`, desde el 2026-10-24). Contrato:
 * `docs/publica/endpoints/personajes.md` y la guía `docs/publica/FICHA_NUEVA_FRONT.md`.
 */

/** «Elegir» (falta escoger el extra) o «Cualquiera» (vale cualquiera), marcados por la API en los extras de la ficha. */
export type PersonajeExtraComodinDto = Comodin;

export interface PersonajeNombreIdDto {
    id: number;
    nombre: string;
}

export interface PersonajeClaseDto extends PersonajeNombreIdDto {
    nivel: number;
    /** Si es de prestigio: no cuenta para la penalización de PX por multiclase (desde el 2026-11-06). */
    prestigio?: boolean;
    /**
     * Si no cuenta para esa penalización sin ser de prestigio (`Sin_penalizacion_multiclase` de la clase: las clases de
     * monstruo de *Libris Mortis*); desde el 2026-11-07.
     */
    sinPenalizacionMulticlase?: boolean;
    /** Los DG que da la clase a su nivel (uno por nivel, o los de su tabla); desde el 2026-11-07. */
    dgs?: number;
    lanzaConjuros: boolean;
    caracteristicaLanzamiento: string | null;
    modificadorLanzamiento: number | null;
    /** La de la CD de sus conjuros (la de lanzarlos, salvo `Mod_cd_conjuros`) y su modificador; desde la API 1.107.0. */
    caracteristicaCd?: string | null;
    modificadorCd?: number | null;
    /** Su nivel de lanzador o de manifestador; `null` si no lanza (desde 2026-10-26). */
    nivelLanzador?: number | null;
    /** Lo que le suman sus rasgos a ese nivel de lanzador (krau, sin pasar de sus DG); desde el 2026-11-12. */
    bonificadoresNivelLanzador?: PersonajeParteDto[];
    /** Los conjuros al día de cada nivel con acceso; `null` si no usa conjuros diarios. */
    conjurosDiarios?: PersonajeConjurosDiariosNivelDto[] | null;
    /** Su reserva de puntos de poder; `null` si no es psiónica. */
    puntosPoder?: PersonajePuntosPoderDto | null;
    /** Con la clase de su lanzamiento racial: el nivel de la raza que se suma para los conjuros (desde el 2026-10-31). */
    nivelLanzamientoRacial?: number | null;
    /**
     * Si es una ex clase (desde el 2026-11-13; MJ págs. 26-55): ya no admite su alineamiento y no se mantuvo como homebrew.
     * Conserva sus niveles, pierde lo que dice la clase y no sube. `null` si no lo es.
     */
    ex?: PersonajeExClaseDto | null;
    /**
     * Los niveles de esta clase que tomó como niveles de sustitución, por nivel de clase (desde el 2026-11-22, R8): `id`, el
     * del `SustitucionNivel`; `sustitucion`, su juego. Vacía si no tiene ninguno.
     */
    nivelesSustitucion?: PersonajeNivelSustitucionDto[];
}

export interface PersonajeNivelSustitucionDto {
    nivelClase: number;
    id: number;
    sustitucion: { id: number; nombre: string; };
}

export interface PersonajeExClaseDto {
    /** «Ex paladín». */
    nombre: string;
    /** Por qué («Requiere legal bueno»). */
    motivos: string[];
    /** Si pierde su magia: sus conjuros al día y su nivel de lanzador llegan a `null`. */
    pierdeMagia: boolean;
    /** Si solo lo recupera con una expiación (MJ pág. 242). */
    requiereExpiacion: boolean;
    /** Siempre: una ex clase no sube de nivel. */
    sinSubir: boolean;
}

/**
 * El tamaño que cuenta en la ficha (`PersonajeDetalle.tamano`, desde el 2026-10-30): el de la raza movido por las
 * aptitudes que lo cambian. La creación calcula el mismo con `tamanoEfectivo` (`services/utils/tamano-efectivo.ts`).
 */
export interface PersonajeTamanoDto {
    id: number;
    nombre: string | null;
    /** El de la CA y las tiradas de ataque (Grande −1). */
    modificador: number;
    modificadorPresa: number;
    modificadorEsconderse: number;
    /** En pies. */
    espacio: number | null;
    alcance: number | null;
    /** El tamaño de la raza. */
    base: { Id: number; Nombre: string | null; };
    /** Las categorías que cambia de verdad (0 sin cambio). */
    pasos: number;
    /**
     * Las plantillas (primero; sus pasos se suman) y las aptitudes (no se apilan) del personaje que cambian el tamaño,
     * con su `tipo` (desde el 2026-11-05).
     */
    origenes: { origen: string; pasos: number; tipo?: 'plantilla' | 'aptitud'; }[];
}

/** Los conjuros al día de un nivel de conjuro (MJ tabla 1-1 y cap. 3): los de la tabla y los adicionales. */
export interface PersonajeConjurosDiariosNivelDto {
    nivel: number;
    base: number;
    adicionales: number;
    especialista: number;
    dominio: number;
    /**
     * Los espacios de más de sus dotes de Capacidad de conjuros mejorada en este nivel (reglas épicas, tanda 4; API 1.41.0).
     * Un nivel por encima de la tabla de la clase (el 10.º de un mago 20) sale solo con ellos. Suma en `total`.
     */
    espaciosAdicionales?: number;
    total: number;
    puedeLanzar: boolean;
}

/** Los puntos de poder (Manual de psiónica expandido, tabla 2-1). */
export interface PersonajePuntosPoderDto {
    base: number;
    adicionales: number;
    total: number;
    puedeManifestar: boolean;
}

/** Una parte de la reserva de puntos de poder: de qué clase, rasgo o dote y cuántos. */
export interface PersonajeReservaPsionicaParteDto {
    tipo: 'clase' | 'rasgo' | 'dote';
    origen: string;
    valor: number;
}

/** La reserva de puntos de poder del personaje (`reservaPsionica`, API 1.81.0): la de sus clases, sus rasgos y sus dotes. */
export interface PersonajeReservaPsionicaDto {
    total: number;
    partes: PersonajeReservaPsionicaParteDto[];
}

export interface PersonajeEspecialDto extends PersonajeNombreIdDto {
    idExtra: number | null;
    extra: string | null;
    extraComodin: PersonajeExtraComodinDto | null;
    /** Las ex clases por las que la ha perdido («Ex paladín»); vacío si la conserva (desde el 2026-11-13). */
    perdidaPor?: string[];
    /** La clase de la elección de su extra (API 1.68.0, tanda 8x); `null` sin ella. */
    idClase?: number | null;
    /** La energía que da su extra (API 1.69.0, tanda 8y: el aire de la especialidad elemental, electricidad); `null` sin ella. */
    energia?: { id: number; nombre: string; } | null;
    /**
     * Tanda 8z: cuántas veces la mejoran las aptitudes que eligen entre sus extras ya elegidos (`Especial.Extras_de`: la
     * familiaridad con el terreno mejorada con este mismo terreno; +1 cada una). 0 sin ninguna.
     */
    mejoras?: number;
    /**
     * API 1.71.0 (tanda 9): lo que da con su extra (`Bonificador_por_extra` de la aptitud, +1 más por cada mejora); `null`
     * sin cifra o en la aptitud que mejora el extra de otra.
     */
    bonificador?: number | null;
}

/**
 * El tipo de una parte: `equipo` en las salvaciones (lo que suma el equipo); `base` y `bonificador` en la defensa (la CA de
 * base 10 y los bonificadores de armadura, escudo, armadura natural, desvío, esquiva…).
 */
export type PersonajeTipoParteDto = 'caracteristica' | 'ataqueBase' | 'tamano' | 'clase' | 'epico' | 'varios' | 'rangos' | 'rangosGratuitos'
    | 'rangosVarios' | 'sinergia' | 'armadura' | 'equipo' | 'base' | 'bonificador';

/** Una parte de un total: de dónde sale y cuánto suma. `origen` es `null` si la base no lo dice. */
export interface PersonajeParteDto {
    tipo: PersonajeTipoParteDto;
    origen: string | null;
    valor: number;
    /** En las partes `equipo` y `bonificador`: el tipo de bonificador («Resistencia», «Armadura», «Desvío»…). */
    bonificador?: string | null;
    /** En las condicionales: cuándo cuenta («Contra veneno»); esas no se suman al total. */
    condicion?: string | null;
}

/** Un total hecho por la API, con su desglose (el total es la suma del desglose). */
export interface PersonajeTotalDto {
    total: number;
    desglose: PersonajeParteDto[];
    /**
     * Lo que solo cuenta en unas tiradas y no se suma (`condicionales` de las salvaciones y de las habilidades), con su
     * `condicion`.
     */
    condicionales?: PersonajeParteDto[];
}

export interface PersonajeSalvacionesDto {
    fortaleza: PersonajeTotalDto;
    reflejos: PersonajeTotalDto;
    voluntad: PersonajeTotalDto;
}

export interface PersonajeHabilidadDto extends PersonajeNombreIdDto, PersonajeTotalDto {
    custom: boolean;
    deClase: boolean;
    /**
     * `false` si la ficha no la guarda y la API la completa al leer: 0 rangos, sin especialidad y su total con la misma
     * regla que las guardadas (desde el 2026-11-06; `docs/publica/endpoints/personajes.md`, «Las habilidades que la
     * ficha no guarda»).
     */
    guardada?: boolean;
    /** «Solo entrenada» del catálogo (desde el 2026-11-06). La ficha de la web no la usa. */
    soloEntrenada?: boolean;
    idExtra: number | null;
    extra: string | null;
    extraComodin: PersonajeExtraComodinDto | null;
    caracteristica: string | null;
    modificadorCaracteristica: number;
    /** Los rangos comprados (los que guarda la ficha), sin los gratuitos. */
    rangos: number;
    /**
     * Los rangos gratuitos por DG de sus rasgos (el dragón zafiro, 1 de Trepar por DG), ya en el total y en una parte
     * `rangosGratuitos` del desglose; no se guardan ni cuentan para el máximo por nivel (desde el 2026-12-04).
     */
    rangosGratuitos?: number;
    rangosVarios: number;
    varios: string | null;
    /**
     * Lo que solo cuenta en unas pruebas: las sinergias con condición (MJ tabla 4-5) y los bonificadores raciales que
     * solo valen en un caso (el svirfneblin, +2 bajo tierra; desde el 2026-11-06). Se enseñan y no se suman.
     */
    condicionales?: PersonajeParteDto[];
    /** Con qué aptitudes, dotes o rasgos puede elegir 10 aunque lo amenacen o lo distraigan (API 1.97.0). */
    elegir10?: { origen: string; condicion: string | null; }[];
}

/** Una habilidad elegida o que se puede elegir (`idExtra`, su especialidad). */
export interface HabilidadElegidaDto {
    id: number;
    idExtra: number | null;
    custom: boolean;
    nombre: string;
}

/**
 * Las habilidades que elige una aptitud, una dote o un rasgo (`habilidadesElegidas` de la ficha, API 1.97.0): *Maestría en
 * habilidades*, *Educación*… `cupo` `null`, las de siempre, sin elegir.
 */
export interface HabilidadesElegidasDto {
    idRegla: number;
    origen: string;
    clases: string[];
    cupo: number | null;
    faltan: number;
    elegidas: HabilidadElegidaDto[];
    opciones: HabilidadElegidaDto[];
    elegir10: boolean;
    bonificador: number | null;
    tipoBonificador: { id: number; nombre: string; } | null;
    condicion: string | null;
    rangosMinimos: number | null;
}

export interface PersonajeDefensaDto {
    valor: string;
    origen: string | null;
}

/*
 * El equipo de la ficha (familia 1 de objetos, `docs/publica/endpoints/personajes.md`, «El equipo de la ficha»): las
 * piezas que lleva, los modificadores de lo equipado, la defensa calculada, el peso y el dinero. La web enseña los
 * totales sin volver a sumar.
 */

export type PersonajeTipoPiezaDto = 'arma' | 'armadura' | 'objeto' | 'municion';

/**
 * Cómo se consume una pieza: da algo para siempre y se gasta (`efecto`: un tomo; con `condicion`, solo a quien la cumple), por
 * `cargas` (una varita, las que le quedan) o por unidades (una poción, la munición).
 */
export interface ConsumoDePieza {
    como: 'efecto' | 'cargas' | 'unidad';
    cargas: number | null;
    condicion: string | null;
}

/** Un ataque con un arma del equipo, con todo sumado por la API (`arma.ataques`, API 1.102.0): uno por uso y por cabeza. */
export interface PersonajeAtaqueConArmaDto {
    uso: 'unaMano' | 'dosManos' | 'manoTorpe' | 'arrojada' | 'distancia' | 'sinTirada' | 'natural';
    /** La cabeza de un arma doble; `null` en las demás. */
    cabeza: number | null;
    /** «+6/+1»; `null` sin tirada de ataque. */
    texto: string | null;
    ataque: PersonajeTotalDto | null;
    /**
     * `texto`, «1d8+4»; `total`, lo que se suma a los dados; `minimo`, 1 si podría hacer menos (un golpe hace al menos 1 punto).
     * `null` si no hace daño con un dado.
     */
    dano: (PersonajeTotalDto & { texto: string; minimo: number | null; }) | null;
    /** «19-20/x2» y qué se lo ha cambiado; `null` si no hace críticos. */
    critico: { texto: string; origenes: string[]; condicionales: CriticoEnUnCasoDto[]; } | null;
    /** Los dados que añaden sus aptitudes (API 1.104.0): no están en `dano`. Sin `condicion`, en todos los golpes. */
    danosExtra: DanoExtraDto[];
    /** Lo que solo cuenta en un caso, sin sumar: el −4 de atacar solo con la mano torpe (API 1.134.0). */
    condicionales?: { ataque: PersonajeParteDto[]; dano: PersonajeParteDto[]; };
}

/** El crítico que tiene un arma solo en un caso («contra dragones», «19-20/x3»). */
export interface CriticoEnUnCasoDto {
    condicion: string;
    texto: string;
}

/**
 * Los dados que añade una aptitud a un arma o a su munición (el fuego de *flamígera*), API 1.104.0. `cabeza`, en una tienda, la
 * del arma doble que los da (API 1.105.0).
 */
export interface DanoExtraDto {
    cabeza?: number | null;
    dados: string;
    tipoDano: string | null;
    condicion: string | null;
}

/** El incremento de distancia de un arma, ya con lo que lo cambia, y hasta dónde llega (API 1.104.0). */
export interface IncrementoDistanciaDto {
    pies: number;
    maximo: number;
    origenes: string[];
    condicionales: { origen: string; condicion: string; pies: number; maximo: number; }[];
}

/** La mejora de un arma que depende de los puntos de poder que queden (*psíquica*), API 1.104.0. */
export interface MejoraPorPoderDto {
    origen: string;
    puntos: number;
    mejora: number;
    tramos: { desde: number; mejora: number; }[];
}

export interface ProteccionDeCriticosDto {
    origen: string;
    porcentaje: number;
    /** Si solo protege de eso. */
    solo: 'criticos' | 'furtivos' | null;
}

/**
 * El tanto por ciento de que un golpe crítico o un ataque furtivo se quede en el daño normal, ya con todo; 100, es inmune
 * (API 1.104.0). De los `origenes`, solo valen los que tienen `cuenta`; los `condicionales` no están contados.
 */
export interface FortificacionDto {
    criticos: number;
    furtivos: number;
    origenes: (ProteccionDeCriticosDto & { cuenta: boolean; })[];
    condicionales: (ProteccionDeCriticosDto & { condicion: string; })[];
}

export interface PersonajeEquipoPiezaDto {
    id: number;
    /** Si lo lleva encima (API 1.92.0): lo que deja no cuenta en su carga. */
    llevado: boolean;
    orden: number;
    tipo: PersonajeTipoPiezaDto;
    elemento: PersonajeNombreIdDto | null;
    nombre: string;
    cantidad: number;
    equipado: boolean;
    ranura: PersonajeNombreIdDto | null;
    empunadura: PersonajeNombreIdDto | null;
    tamano: PersonajeNombreIdDto | null;
    material: PersonajeNombreIdDto | null;
    granCalidad: boolean;
    bonificadorMejora: number;
    bonificadorMejora2: number | null;
    indiceFuerza: number | null;
    encantamientos: (PersonajeNombreIdDto & { cabeza: number; })[];
    conjuro: PersonajeNombreIdDto | null;
    nivelConjuro: number | null;
    nivelLanzador: number | null;
    /** Lo que sus mejoras suman a su conjuro (la gema de una varita); con `segunSalvacion`, la CD o, si no la hay, el nivel. */
    sumaAlConjuro: { cd: number; nivelLanzador: number; segunSalvacion: boolean; } | null;
    cargasRestantes: number | null;
    /** Cómo se consume en una sesión (API 1.94.0); `null`, no se consume. */
    consumo: ConsumoDePieza | null;
    notas: string | null;
    /** Mientras se mejora no se puede usar, vender ni perder: quién la tiene, desde qué día se recoge (API 1.104.0) y si ya está `listo` (API 1.105.0). */
    encargo: { id: number; nombre: string; quien: QuienHace; lugar: string | null; diaEntrega: number; listo?: boolean; } | null;
    /** Los otros objetos cuyo poder se le ha añadido. */
    poderes: PersonajeNombreIdDto[];
    /** Peso de todas las unidades, con el tamaño y el material; `null` si el catálogo no lo dice. */
    peso: number | null;
    /** En un arma o armadura mágica específica (`tipo: objeto`): su arma o armadura base; `null` en las demás. */
    elementoBase: (PersonajeNombreIdDto & { tipo: 'arma' | 'armadura'; }) | null;
    /** En las armas (y las armas específicas): el daño para su tamaño y el crítico compuesto. */
    arma: {
        dano: string | null; critico: string | null; ataques: PersonajeAtaqueConArmaDto[];
        /** `null` en un arma que no se lanza ni dispara. */
        incrementoDistancia: IncrementoDistanciaDto | null;
        mejoraPorPoder: MejoraPorPoderDto | null;
    } | null;
    /** En la munición: los dados que añaden sus aptitudes. */
    municion: { danosExtra: DanoExtraDto[]; } | null;
    /** Lo que protege esta pieza, esté puesta o no; `null`, nada. */
    fortificacion: FortificacionDto | null;
    /** En armaduras y escudos: sus cifras con la mejora, la gran calidad y el material. */
    armadura: { esEscudo: boolean; ca: number; bonDes: number | null; penalizador: number; falloArcano: number; } | null;
}

export interface PersonajeModificadorEquipoDto {
    origen: string;
    objetivo: PersonajeNombreIdDto | null;
    tipoBonificador: PersonajeNombreIdDto & { apila: boolean; } | null;
    valor: number;
    caracteristica: PersonajeNombreIdDto | null;
    habilidad: PersonajeNombreIdDto | null;
    extra?: PersonajeNombreIdDto | null;
    habilidadCustom?: PersonajeNombreIdDto | null;
    tipoDano: PersonajeNombreIdDto | null;
    /** Lo que supera una reducción del daño; `null`, nada. */
    supera?: string | null;
    /** Lo condicional: se enseña y no se suma. */
    condicion: string | null;
    /** Lo que un arma suma al ataque o al daño: solo a los suyos. */
    soloSuArma?: boolean;
    /** Los ataques a los que se limita y en los que ya está sumado (`sin_armas_y_naturales`); `null`, los demás. */
    ambito?: string | null;
    /** Si cuenta en la ficha. */
    sumado: boolean;
}

export interface PersonajeDefensaTotalesDto {
    ca: PersonajeTotalDto;
    toque: PersonajeTotalDto;
    desprevenido: PersonajeTotalDto;
    /** La menor de la armadura y el escudo puestos; `null` sin límite. */
    destrezaMaxima: number | null;
    penalizadorArmadura: number;
    falloConjuroArcano: number;
    /** `null` si nada lo protege. */
    fortificacion: FortificacionDto | null;
}

/** Lo que le queda tras las compras del final de la creación y con lo que compró. */
export interface PersonajeDineroDto {
    po: number;
    dineroInicial: number;
}

/** Una pieza de `PUT /personajes/{id}/equipo`, las compras del final de la creación. La API calcula su precio. */
export interface PersonajeCompraPiezaDto {
    tipo: PersonajeTipoPiezaDto;
    id: number;
    cantidad?: number;
    equipado?: boolean;
    idRanura?: number;
    idEmpunadura?: number;
    idTamano?: number;
    idMaterial?: number;
    granCalidad?: boolean;
    bonificadorMejora?: number;
    bonificadorMejora2?: number;
    indiceFuerza?: number;
    encantamientos?: { id: number; cabeza: number; }[];
    /** Los tres, obligatorios en los genéricos de un conjuro (poción, pergamino, varita…). */
    idConjuro?: number;
    nivelConjuro?: number;
    nivelLanzador?: number;
    cargasRestantes?: number;
    nombrePersonalizado?: string;
    notas?: string;
}

/** Un conjuro que se copia al libro de una clase con libro en la misma compra (`conjurosLibro`, 2026-10-27). */
export interface PersonajeCompraConjuroLibroDto {
    idConjuro: number;
    idClase: number;
}

export interface PersonajeCompraRequestDto {
    /** En po: el oro inicial de su clase (nivel 1) o la riqueza de su nivel. */
    dineroInicial: number;
    piezas: PersonajeCompraPiezaDto[];
    /** Los conjuros que copia al libro, pagados con el mismo dinero; la API comprueba y pone el precio. */
    conjurosLibro?: PersonajeCompraConjuroLibroDto[];
}

export interface PersonajeCompraResponseDto {
    idPersonaje: number;
    /** Lo que cuesta todo, en po. */
    coste: number;
    dineroInicial: number;
    /** Lo que le queda. */
    dinero: number;
    /** El precio de cada pieza, en su orden. */
    costes: number[];
    /** El precio de cada conjuro copiado al libro, en su orden (`coste` los incluye). */
    costesConjuros: number[];
    /** Si es oficial después de la compra, calculado por la API (comprar algo homebrew lo vuelve homebrew). */
    oficial: boolean;
    /** Lo que un PNJ ha comprado aunque su campaña no lo deje (desde el 2026-11-12). */
    reglasIgnoradas: ReglaIgnorada[];
}
