import type { SinIdentificarDeFicha } from "./botin";
import { BonificadorInherente, EquipoPuesto } from './equipo-puesto';
import { MovimientoFicha } from './movimiento-ficha';
import { ResistenciaConjurosTotal } from "./resistencia-conjuros";
import { ResistenciaEnergiaTotal, VulnerabilidadEnergiaTotal } from './resistencia-energia';
import type { MetodoCaracteristicas } from 'src/app/services/utils/metodos-caracteristicas';
import { ComoEsta } from './como-esta';
import { ExperienciaPersonaje } from './sesiones';
import type { CampaignPurchasePolicy } from './campaign-management';
import { AptitudSortilega } from "./aptitud-sortilega";
import { ArmaNaturalPersonaje } from "./arma-natural";
import type { PenalizacionExperiencia } from "src/app/services/utils/penalizacion-experiencia";
import type { HomebrewGuardado } from "src/app/services/utils/personaje-oficialidad";
import type { NivelTomado } from "src/app/services/utils/niveles-creacion";
import type { EpicoDeLaFicha } from "src/app/services/utils/niveles-epicos";
import type { ClaseAsociadaPersonaje } from "src/app/services/utils/clases-asociadas";
import { Conjuro } from "./conjuro";
import { DoteContextual, DoteLegacy } from "./dote-contextual";
import { EnemigoPredilectoSeleccion } from "./enemigo-predilecto-seleccion";
import { PersonajeIncarnum } from "./incarnum";
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from "./monstruo";
import type { PersonajeCreateMonturaDto } from "./personajes-api";
import type { MonturaDelPersonaje } from "src/app/services/utils/montura-reglas";
import { RacialBonificadorContra, RacialDetalle } from "./racial";
import { EleccionDeRasgoPendiente, LineaDeSangreFicha } from "./linea-de-sangre";
import { ListaLanzamientoRaza } from "./raza";
import { PersonajeSimple } from "./simplificaciones/personaje-simple";
import { SubtipoRef } from "./subtipo";
import { TipoCriatura } from "./tipo_criatura";
import {
    HabilidadesElegidasDto,
    PersonajeConjurosDiariosNivelDto,
    PersonajeDefensaTotalesDto,
    PersonajeDineroDto,
    PersonajeEquipoPiezaDto,
    PersonajeExtraComodinDto,
    PersonajeModificadorEquipoDto,
    PersonajeParteDto,
    PersonajeProgresionLanzadorDto,
    PersonajeConjurosAdicionalesDto,
    PersonajeProgresionMoldeadorDto,
    PersonajePuntosPoderDto,
    PersonajeReservaPsionicaDto,
    PersonajeSalvacionesDto,
    PersonajeTamanoDto,
    PersonajeTotalDto
} from "./personajes-api";

export type CaracteristicaPerdidaKey = 'Fuerza' | 'Destreza' | 'Constitucion' | 'Inteligencia' | 'Sabiduria' | 'Carisma';
export type PersonajeTipoLanzamiento = 'arcano' | 'divino' | 'psionico' | 'mixto';

export interface PersonajeNivelLanzadorResumen {
    idClase: number;
    nombreClase: string;
    tipoLanzamiento: PersonajeTipoLanzamiento;
    nivelClase: number;
    nivelLanzadorBase: number;
    bonusNivelLanzador: number;
    nivelLanzador: number;
    nivelDesgloseLanzador: number;
}

export type CaracteristicasPerdidas = Partial<Record<CaracteristicaPerdidaKey, boolean>>;
export type AutoRepartoRespuestaQ1 =
    | 'acero_musculo'
    | 'rapidez_precision'
    | 'magia_arcana'
    | 'fe_naturaleza_espiritu'
    | 'voluntad_psionica'
    | 'labia_presencia';
export type AutoRepartoRespuestaQ2 =
    | 'delante'
    | 'primera_segunda_linea'
    | 'atras_control_apoyo'
    | 'evitar_contacto';
export type AutoRepartoRespuestaQ3 =
    | 'social'
    | 'investigar'
    | 'explorar'
    | 'manitas';
export type AutoRepartoRespuestaQ4 =
    | 'aguante'
    | 'acierto'
    | 'potencia_conjuros'
    | 'percepcion'
    | 'social';
export interface AutoRepartoCuestionario {
    q1?: AutoRepartoRespuestaQ1;
    q2?: AutoRepartoRespuestaQ2;
    q3?: AutoRepartoRespuestaQ3;
    q4?: AutoRepartoRespuestaQ4;
}
export interface AutoRepartoScore {
    Fuerza: number;
    Destreza: number;
    Constitucion: number;
    Inteligencia: number;
    Sabiduria: number;
    Carisma: number;
}
export interface AutoRepartoRecomendacion {
    clases: string[];
    explicacion: string;
    top1: CaracteristicaPerdidaKey;
    top2: CaracteristicaPerdidaKey;
    top3: CaracteristicaPerdidaKey;
    afinadaPorTop3: boolean;
}

/** Los totales que da hechos la API en la ficha (`iniciativa`, `presa` y `salvaciones` de `PersonajeDetalle`). */
export interface PersonajeTotales {
    iniciativa: PersonajeTotalDto;
    presa: PersonajeTotalDto | null;
    salvaciones: PersonajeSalvacionesDto;
}

export interface PersonajeCompetenciaDirecta {
    Id: number;
    Nombre: string;
}

export interface PersonajeCompetenciaArmaduraDirecta extends PersonajeCompetenciaDirecta {
    Es_escudo?: boolean;
}

/** El avance por DG de un PNJ (`avanceDg` de la ficha; *Manual de monstruos*, págs. 290-294). */
export interface AvanceDgPersonaje {
    dgsBase: number;
    dgs: number;
    tamanoBase: { id: number; nombre: string; } | null;
    vdBase: number | null;
}

/**
 * Una opción de `avanceDgDisponible`: un total de DG por encima de los de ahora, con su tamaño, el VD del PNJ con ellos y
 * lo que elige con los DG nuevos (las dotes, los niveles de personaje con +1 a una característica y los puntos de
 * habilidad). Con una raza mutada, si la mutación admite la base a esos DG y, si no, la frase de la API.
 */
export interface OpcionAvanceDgDisponible {
    dgs: number;
    tamano: { id: number; nombre: string; } | null;
    vd: number | null;
    dgsAnadidos: number;
    dotes: number;
    mejoras: number[];
    puntosHabilidad: number;
    admitida: boolean;
    motivo: string | null;
}

/**
 * Hasta dónde puede avanzar por DG en una sesión un PNJ cuya raza (o su base) avanza (`avanceDgDisponible` de la ficha,
 * API 1.36.0): sus DG de ahora, los máximos, las caras de los DG nuevos y cada total por encima. Sin opciones, ya está al
 * máximo.
 */
export interface AvanceDgDisponiblePersonaje {
    dgs: number;
    dgsMaximos: number;
    dado: number;
    opciones: OpcionAvanceDgDisponible[];
}

/** Los PG adicionales de su tipo a su tamaño (`pgAdicionales` de la ficha: el constructo, *Manual de monstruos*, pág. 315). */
export interface PgAdicionalesPersonaje {
    pg: number;
    tamano: { id: number; nombre: string; } | null;
}

/**
 * El total de un especial que se suma entre clases (`gradosSumados` de la ficha; tanda 8a de las reglas épicas): de cada
 * clase su grado y lo que suman sus dotes, con el extra escrito con el total («5d6»).
 */
export interface GradoSumadoPersonaje {
    idEspecial: number;
    especial: string;
    total: number;
    extra: string;
    origenes: { origen: string; grado: number; }[];
}

/** Lo que suma una dote cada vez que se tiene (`bonificadoresDotes` de la ficha): su nombre, su extra (o `null`) y el valor. */
export interface BonificadorDotePersonaje {
    origen: string;
    extra: string | null;
    valor: number;
    /** Solo si la dote no suma con una armadura: la categoría más ligera con la que deja de sumar (tanda 8b; Velocidad épica, 3). */
    pierdeArmadura?: number;
}

/** `bonificadoresDotes` de la ficha (tanda 8a): a todos los ataques, al ataque y al daño con el arma elegida, a la RC, a la velocidad y, desde la API 1.106.2, a la armadura natural y a la CA. */
export interface BonificadoresDotesPersonaje {
    ataque: BonificadorDotePersonaje[];
    ataqueArma: BonificadorDotePersonaje[];
    danoArma: BonificadorDotePersonaje[];
    resistenciaConjuros: BonificadorDotePersonaje[];
    correr: BonificadorDotePersonaje[];
    armaduraNatural: BonificadorDotePersonaje[];
    ca: BonificadorDotePersonaje[];
}

/** Su edad en una raza por edades (`categoriaEdad` de la ficha; en la creación, la del paso elegido). */
export interface CategoriaEdadPersonaje {
    idPasoEdad: number;
    edad: number;
    categoria: { Id: number; Nombre: string; };
    orden: number;
    dgs: number;
    ajusteNivel: number | null;
    jugable: boolean;
    vd: number | null;
    /** Su próximo nivel de dragón (desde el 2026-12-04; `null` si no le queda ninguno o fuera de la ficha de la API). */
    nivelDeDragon?: NivelDeDragonPersonaje | null;
}

/**
 * El paso que tomaría con su próximo nivel de dragón (`categoriaEdad.nivelDeDragon` de la ficha; *Draconomicón*, págs.
 * 142-144; contrato: `personajes.md`, «El avance de edad»). `pendiente`: ya tiene su edad (el máster apuntó su
 * cumpleaños) y su siguiente nivel tiene que ser este (`POST /personajes/{id}/niveles/dragon`).
 */
export interface NivelDeDragonPersonaje {
    pendiente: boolean;
    idPasoEdad: number;
    edad: number;
    categoria: { Id: number; Nombre: string; };
    orden: number;
    dgs: number;
    /** Los DG que gana (0 en la fila del asterisco, que solo sube el ajuste). */
    dgsNuevos: number;
    /** Las caras del dado de esos DG. */
    dado: number;
    ajusteNivel: number | null;
    jugable: boolean;
    vd: number | null;
    cambiaDeCategoria: boolean;
}

/**
 * Lanza como la clase de su raza con el nivel de su raza (o de su edad) más sus niveles reales de esa clase
 * (`lanzamientoRacial` de la ficha, *Draconomicón*, pág. 24).
 */
export interface LanzamientoRacialPersonaje {
    /** `conDominios`: si la clase tiene dominios (la androesfinge, clérigo; tanda 8m). */
    clase: { id: number; nombre: string; conDominios: boolean; };
    nivelRacial: number;
    nivelesClase: number;
    nivel: number;
    nivelLanzador: number | null;
    caracteristicaLanzamiento: string | null;
    modificadorLanzamiento: number | null;
    /** La de la CD de sus conjuros y su modificador (desde la API 1.107.0). */
    caracteristicaCd?: string | null;
    modificadorCd?: number | null;
    conjurosDiarios: PersonajeConjurosDiariosNivelDto[];
    listas: ListaLanzamientoRaza[];
    /** Los dominios que elige entre las candidatas de su raza (tanda 8o), o `null` si su raza no elige ninguno. */
    listasAElegir: ListasAElegirPersonaje | null;
}

/** `conjurosEpicos` de la ficha (*Manual de niveles épicos*, págs. 63 y 74; API 1.107.0). */
export interface ConjurosEpicosPersonaje {
    /** Los que tiene al día de cada tipo de magia. */
    espacios: Record<TipoMagiaEpica, number>;
    /** De dónde salen, uno por cada Saber que cuenta; `falta`, por qué no le da ninguno. */
    porSaber: { saber: { id: number; nombre: string; }; tipo: TipoMagiaEpica; rangos: number; espacios: number; falta: 'rangos' | 'conjuros' | null; }[];
    conjuros: ConjuroEpicoDesarrollado[];
}

export type TipoMagiaEpica = 'arcano' | 'divino';

/** Un conjuro épico que ha desarrollado: con qué magia y lo que cuesta lanzarlo. */
export interface ConjuroEpicoDesarrollado {
    id: number;
    nombre: string;
    divino: boolean;
    cd: number;
    costePx: number | null;
    retrocesoD6: number;
    ritual: { lanzadores: number; nivel: number | null; } | null;
}

/**
 * `lanzamientoRacial.listasAElegir` de la ficha: cuántos elige, sus candidatas, los que eligió y los que le faltan. Desde la
 * tanda 8p, las candidatas son las de su raza y, si `deLaDeidad`, los dominios de su deidad (`deLaDeidad` en cada una), solo
 * las que admite su alineamiento.
 */
export interface ListasAElegirPersonaje {
    cantidad: number;
    candidatas: { id: number; nombre: string; deLaDeidad: boolean; }[];
    deLaDeidad: boolean;
    elegidas: number[];
    faltan: number;
}

/**
 * Un bonificador de un rasgo del personaje que solo cuenta en un caso (`bonificadoresCondicionales` de la ficha; en la
 * creación, de los rasgos del borrador con `services/utils/habilidades-raciales.ts`): se enseña aparte y no se suma.
 */
export interface PersonajeBonificadorCondicional {
    objetivo: { Id: number; Nombre: string; };
    tipoBonificador: { Id: number; Nombre: string; };
    valor: number;
    condicion: string;
    contra: RacialBonificadorContra[];
    /** El rasgo de donde sale. */
    origen: string;
    /** «Ataque +1 (racial) contra orcos y trasgoides». */
    frase: string;
}

export interface Personaje extends PersonajeSimple {
    /** En la creación: el paso de edad elegido de una raza por edades (`personaje.idPasoEdad`); `null` en las demás. */
    IdPasoEdad?: number | null;
    /**
     * Un PNJ avanzado por DG (fase 5, tanda 5b): sus DG raciales totales (`personaje.dgsRacialesAvance` del alta y de la
     * ficha); `null` si no avanzó.
     */
    DgsRacialesAvance?: number | null;
    /** Cómo se generaron sus características (`metodoCaracteristicas` de la ficha, API 1.35.0); `null` en las de antes. */
    MetodoCaracteristicas?: MetodoCaracteristicas | null;
    /** Solo en la ficha de la API: su avance por DG (`avanceDg`); `null` si no avanzó. */
    AvanceDg?: AvanceDgPersonaje | null;
    /** Solo en la ficha de la API: hasta dónde puede avanzar por DG en una sesión (`avanceDgDisponible`); `null` si no puede. */
    AvanceDgDisponible?: AvanceDgDisponiblePersonaje | null;
    /** Solo en la ficha de la API: los PG adicionales de su tipo a su tamaño, ya en sus PG (`pgAdicionales`); `null` si no tiene. */
    PgAdicionales?: PgAdicionalesPersonaje | null;
    /** Solo en la ficha de la API: los totales de los especiales que se suman entre clases (`gradosSumados`). */
    GradosSumados?: GradoSumadoPersonaje[];
    /** Solo en la ficha de la API: lo que suman sus dotes (`bonificadoresDotes`); `null` fuera de ella. */
    BonificadoresDotes?: BonificadoresDotesPersonaje | null;
    /** Su reserva de puntos de poder (`reservaPsionica`); `null` si no tiene ninguna. En la creación, la del motor. */
    Reserva_psionica?: PersonajeReservaPsionicaDto | null;
    /**
     * La resistencia a conjuros y a poderes que tiene con sus DG y niveles (`resistenciaConjurosTotal`); en la creación, la
     * del motor. `null` si no se sabe: se enseña el texto guardado (`Rcs`).
     */
    ResistenciaConjurosTotal?: ResistenciaConjurosTotal[] | null;
    /**
     * Solo en la ficha de la API: el total de cada resistencia a la energía (`resistenciasEnergia`, tanda 8h): la más alta de
     * su raza y sus plantillas más lo que suman sus dotes. Lo que no es una cifra sigue en `Res`.
     */
    ResistenciasEnergia?: ResistenciaEnergiaTotal[];
    /**
     * Sus vulnerabilidades a la energía (`vulnerabilidadesEnergia`, tanda 8z): +50 % del daño de esa energía, de sus
     * subtipos, sus rasgos raciales y el subtipo de sus aptitudes, una por energía y sin las que anula una inmunidad. En la
     * creación, las calcula el motor (`services/utils/vulnerabilidades-energia.ts`).
     */
    VulnerabilidadesEnergia?: VulnerabilidadEnergiaTotal[];
    /** Su edad en una raza por edades; `null` en las demás. */
    CategoriaEdad?: CategoriaEdadPersonaje | null;
    /** Solo en la ficha de la API: si su raza lanza conjuros como una clase; `null` si no. */
    LanzamientoRacial?: LanzamientoRacialPersonaje | null;
    /** Solo en la ficha de la API, y solo de lectura: sus espacios épicos y los conjuros épicos que ha desarrollado. */
    ConjurosEpicos?: ConjurosEpicosPersonaje | null;
    Id_region?: number;
    Region?: { Id: number; Nombre: string; } | null;
    ProgresionLanzador?: PersonajeProgresionLanzadorDto;
    /** Los aumentos de clase moldeadora elegidos (`progresionMoldeador` de la ficha y del alta). */
    ProgresionMoldeador?: PersonajeProgresionMoldeadorDto;
    /** A dónde fue cada conjuro diario adicional de sus clases (`conjurosAdicionales`). */
    ConjurosAdicionales?: PersonajeConjurosAdicionalesDto;
    Niveles_lanzador?: PersonajeNivelLanzadorResumen[];
    /**
     * Solo en la creación: el orden en que se tomaron sus niveles de clase (`aplicarSiguienteNivelClase`), para mandarlo
     * en `niveles` del alta (desde el 2026-11-07; `docs/publica/SESIONES_FRONT.md`). Va en el borrador con el personaje.
     */
    Orden_niveles?: NivelTomado[];
    desgloseClases: {
        Id?: number;
        Nombre: string;
        Nivel: number;
        /**
         * Solo en la ficha de la API (`dgs`, desde el 2026-11-07): los DG que da a su nivel; distinto del nivel en una clase
         * con tabla (el engendro vampírico 5.º, 3).
         */
        Dgs?: number;
        /** La característica con la que lanza sus conjuros; `null` o sin dato si no lanza. */
        Caracteristica_lanzamiento?: string | null;
        /** La de la CD de sus conjuros (la misma, salvo `Mod_cd_conjuros` de la clase) y su modificador; sin ella, la de lanzarlos. */
        Caracteristica_cd?: string | null;
        Modificador_cd?: number | null;
        /** Solo en la ficha de la API (desde 2026-10-26): su nivel de lanzador, sus conjuros al día y sus puntos de poder. */
        Nivel_lanzador?: number | null;
        /** Lo que le suman sus rasgos a ese nivel de lanzador (krau, el sigilo de poder del iluminiano), con su rasgo. */
        Bonificadores_nivel_lanzador?: { origen: string; valor: number; }[];
        Conjuros_diarios?: PersonajeConjurosDiariosNivelDto[] | null;
        Puntos_poder?: PersonajePuntosPoderDto | null;
        /** Solo en la ficha: el nivel de su raza que se suma a esta clase para los conjuros (lanzamiento racial). */
        Nivel_lanzamiento_racial?: number | null;
        /** Solo en la ficha: si es una ex clase (el paladín que se volvió vampiro), con lo que pierde. */
        Ex?: PersonajeExClase | null;
        /**
         * Los niveles de la clase que tomó como niveles de sustitución (`PersonajeClase.nivelesSustitucion`, R8; en la
         * creación, los de su orden de niveles): «Guerrero 4 (sustitución: guerrero enano 1.º y 2.º)».
         */
        Niveles_sustitucion?: Array<{ nivelClase: number; id: number; sustitucion: { id: number; nombre: string; }; }>;
    }[],
    Ataque_base: string;
    /** Solo en la ficha que llega de la API; el borrador de la creación los calcula (`totalesPersonaje`). */
    Totales?: PersonajeTotales;
    Ca: number;
    /** Solo en la ficha de la API (`equipo`…`dinero`); el borrador de la creación aún no tiene equipo. */
    Equipo?: PersonajeEquipoPiezaDto[];
    ModificadoresEquipo?: PersonajeModificadorEquipoDto[];
    /** Lo que da lo que lleva puesto a lo que la ficha guarda como suyo (`Fuerza`, `Vida`, `Correr`, `Rds`…). */
    EquipoPuesto?: EquipoPuesto | null;
    /** Lo que han subido para siempre sus características los objetos que ha consumido; su puntuación ya lo trae. */
    Inherentes?: BonificadorInherente[];
    /** Lo que se mueve con la armadura puesta y su carga (API 1.92.0); `Correr`, `Nadar`… son las suyas, sin reducir. */
    Movimiento?: MovimientoFicha | null;
    Defensa?: PersonajeDefensaTotalesDto | null;
    /** Lo que lleva sin saber qué es: no está en su equipo ni cuenta en ninguna cifra (API 1.105.0); `null` si no lleva nada. */
    SinIdentificar?: SinIdentificarDeFicha | null;
    PesoEquipo?: number;
    Dinero?: PersonajeDineroDto | null;
    Armadura_natural: number;
    /** Solo en la creación: un subtipo suyo le quita la armadura natural, también la de sus rasgos (el incorporal). La ficha guardada la trae ya en `Defensa`. */
    Sin_armadura_natural?: boolean;
    Ca_desvio: number;
    Ca_varios: number;
    Presa: number;
    Presa_varios: {
        Valor: number;
        Origen: string;
    }[]
    Iniciativa_varios: {
        Valor: number;
        Origen: string;
    }[]
    Tipo_criatura: TipoCriatura;
    Subtipos: SubtipoRef[]
    /**
     * Solo en el borrador de la creación: los subtipos que da su reserva de esencia (`Por_reserva_esencia`, el subtipo
     * incarnum). No se mandan al guardar: la API los deriva al leer la ficha (y entonces ya van en `Subtipos`).
     */
    Subtipos_por_reserva?: SubtipoRef[];
    /** Como `Subtipos_por_reserva`: los de quien es psiónico (`Por_ser_psionico`). */
    Subtipos_por_ser_psionico?: SubtipoRef[];
    /**
     * Solo en el motor de la creación: su tipo y sus subtipos sin los que ganan sus aptitudes de clase y sus dotes
     * (`identidad-ganada.ts`), los que se guardan; `Tipo_criatura` y `Subtipos` son los de ahora.
     */
    Identidad_propia?: { Tipo_criatura: TipoCriatura; Subtipos: SubtipoRef[]; };
    /** Solo en el motor: sus velocidades sin las que dan los rasgos de sus aptitudes, si dan alguna: las que se guardan. */
    Velocidades_propias?: { Correr: number; Nadar: number; Volar: number; Trepar: number; Excavar: number; };
    Fuerza: number;
    ModFuerza: number;
    Destreza: number;
    ModDestreza: number;
    Constitucion: number;
    ModConstitucion: number;
    Caracteristicas_perdidas?: CaracteristicasPerdidas;
    Constitucion_perdida?: boolean;
    Inteligencia: number;
    ModInteligencia: number;
    Sabiduria: number;
    ModSabiduria: number;
    Carisma: number;
    ModCarisma: number;
    CaracteristicasVarios: {
        Fuerza: {
            valor: number;
            origen: string;
        }[];
        Destreza: {
            valor: number;
            origen: string;
        }[];
        Constitucion: {
            valor: number;
            origen: string;
        }[];
        Inteligencia: {
            valor: number;
            origen: string;
        }[];
        Sabiduria: {
            valor: number;
            origen: string;
        }[];
        Carisma: {
            valor: number;
            origen: string;
        }[];
    }
    NEP: number;
    /**
     * Si es épico (NEP 21 o más): sus niveles épicos de clase y sus bonificadores épicos de ataque y de salvación (`epico`
     * de la ficha de la API; en la creación y la subida, el motor con la misma regla, `services/utils/niveles-epicos.ts`).
     * `null` o sin dato si no lo es.
     */
    Epico?: EpicoDeLaFicha | null;
    /** Sus DG sin ajustes de nivel (`nivelPersonaje` de la ficha): el nivel con el que compra un PNJ sin NEP. */
    Nivel_personaje?: number | null;
    /** Su línea de sangre (`lineaDeSangre` de la ficha; en la creación y la subida, `estadoDeLaLinea`); `null` sin ella. */
    Linea_de_sangre?: LineaDeSangreFicha | null;
    /** Los rasgos que gana por su progresión y le faltan por elegir (`eleccionesDeRasgosPendientes` de la ficha). */
    Elecciones_de_rasgos_pendientes?: EleccionDeRasgoPendiente[];
    /**
     * El de los rangos máximos (`nivelDeRangosDeLaFicha`): lo anota el detalle con el catálogo
     * de clases, para la hoja en PDF.
     */
    Nivel_de_progresion?: number | null;
    Experiencia: number;
    /**
     * Solo en la ficha de la API (desde las sesiones, `experiencia` de `GET /personajes/{id}`): sus PX vigentes, los de su
     * nivel y del siguiente, si puede subir y cuántos niveles, y su sesión abierta. Sin ella (una ficha de la creación o de
     * una API anterior), `null`: la ficha no enseña la barra de experiencia ni el historial.
     */
    ExperienciaSesiones?: ExperienciaPersonaje | null;
    /** Si ahora está muerto (`comoEsta.situacion` de `GET /personajes/{id}`): solo le llega a quien puede apuntar en su ficha. */
    Muerto?: boolean;
    /** Cómo está entre escenas (`comoEsta` de `GET /personajes/{id}`): `null`, a quien no puede apuntar en su ficha. */
    ComoEsta?: ComoEsta | null;
    /**
     * Solo en la ficha de la API (`idCampana` y `politicaCompra` de `GET /personajes/{id}`, desde el 2026-11-12): el id de su
     * campaña y lo que deja comprar u obtener en la tienda de sus sesiones. `null` sin campaña (se puede todo) o si la API
     * no la da. El nombre de la campaña sigue en `Campana`.
     */
    IdCampana?: number | null;
    PoliticaCompra?: CampaignPurchasePolicy | null;
    /**
     * Solo en la ficha de la API de un PNJ cuyo VD cuenta sus clases asociadas (`clasesAsociadas`, fase 5, tanda 4): cada
     * clase con si cuenta como asociada. `null` en un PJ, con plantillas o sin DG raciales que cuenten.
     */
    ClasesAsociadas?: ClaseAsociadaPersonaje[] | null;
    /** Si quien la ve las decide (`puedeCambiarClasesAsociadas`): el máster de su campaña o, sin campaña, su dueño. */
    PuedeCambiarClasesAsociadas?: boolean;
    /** Las habilidades que elige con sus aptitudes, dotes y rasgos (`habilidadesElegidas`, API 1.97.0). */
    HabilidadesElegidas?: HabilidadesElegidasDto[];
    /** Si quien la ve cambia las ya elegidas: el máster de su campaña o, sin campaña, su dueño. */
    PuedeCambiarHabilidadesElegidas?: boolean;
    /**
     * Solo en la creación: lo que deja de ganar de experiencia por multiclase (Manual del jugador, cap. 3; no cambia la
     * experiencia con la que se crea). No se guarda: sale de sus clases y de la clase predilecta de su raza.
     */
    Penalizacion_experiencia?: PenalizacionExperiencia | null;
    Deidad: string;
    Alineamiento: string;
    Genero: string;
    Vida: number;
    Correr: number;
    /** Solo en la creación, para enseñarla: lo que suman a `Correr` sus aptitudes con «Da velocidad» (el monje 3, 10').
     * No se guarda: la API lo suma al leer la ficha. */
    Correr_aptitudes?: number;
    Nadar: number;
    Volar: number;
    /** La maniobrabilidad del vuelo que da la progresión de un rasgo (las alas de la prole de Bahamut a 6 DG); sin él, la de la raza. */
    Maniobrabilidad?: { Id: number; Nombre: string; } | null;
    Trepar: number;
    Excavar: number;
    /** Oficial u homebrew: en una ficha guardada lo calcula la API (`o`; desde el 2026-11-06 no se guarda). */
    Oficial: boolean;
    /** Por qué es homebrew una ficha guardada (`homebrew` de `GET /personajes/{id}`): sus componentes y decisiones. */
    Homebrew?: HomebrewGuardado;
    Dados_golpe: number;
    Pgs_lic: number;
    Jugador: string;
    Edad: number;
    Altura: number;
    Peso: number;
    Rds: {
        Modificador: string;
        Origen: string;
    }[]
    Rcs: {
        Modificador: string;
        Origen: string;
    }[]
    Res: {
        Modificador: string;
        Origen: string;
    }[]
    Escuela_especialista: {
        Nombre: string;
        Calificativo: string;
        /** Solo en la ficha de la API (`espaComodin`): «cualquiera» es que no tiene escuela especialista. */
        Comodin?: PersonajeExtraComodinDto | null;
    }
    Disciplina_especialista: {
        Nombre: string;
        Calificativo: string;
    }
    Disciplina_prohibida: string;
    Capacidad_carga: {
        Ligera: number;
        Media: number;
        Pesada: number;
    }
    /**
     * El tamaño que cuenta (el de la raza movido por las aptitudes que lo cambian): en la ficha, el `tamano` de la API; en
     * la creación, el de `tamanoEfectivo`. Sin raza, `null`.
     */
    Tamano_efectivo?: PersonajeTamanoDto | null;
    /** En la creación: el espacio y el alcance que se guardan, en pies (los de la raza movidos por su tamaño). */
    Espacio?: number | null;
    Alcance?: number | null;
    Salvaciones: {
        fortaleza: {
            modsClaseos:{
                valor: number,
                origen: string
            }[],
            /** Con `condicion` («Contra veneno»), solo cuenta en esas tiradas: se guarda y se enseña, no se suma. */
            modsVarios:{
                valor: number,
                origen: string,
                condicion?: string | null
            }[],
        }
        reflejos: {
            modsClaseos:{
                valor: number,
                origen: string
            }[],
            /** Con `condicion` («Contra veneno»), solo cuenta en esas tiradas: se guarda y se enseña, no se suma. */
            modsVarios:{
                valor: number,
                origen: string,
                condicion?: string | null
            }[],
        }
        voluntad: {
            modsClaseos:{
                valor: number,
                origen: string
            }[],
            /** Con `condicion` («Contra veneno»), solo cuenta en esas tiradas: se guarda y se enseña, no se suma. */
            modsVarios:{
                valor: number,
                origen: string,
                condicion?: string | null
            }[],
        }
    }
    Dominios: {
        Id?: number;
        Nombre: string;
    }[]
    /** Solo en la ficha de la API: las ex clases por las que ha perdido sus dominios («Ex clérigo»). */
    Dominios_perdidos_por?: string[];
    /**
     * Los dominios que eligió para su lanzamiento racial entre las candidatas de su raza (`Lanzamiento.Listas_a_elegir`;
     * tanda 8o): en la creación, los del selector; en la ficha, los de `lanzamientoRacial.listasAElegir`. Sin la clave, el
     * cuerpo no manda `colecciones.dominiosRaciales` y la API conserva los que tenía.
     */
    Dominios_raciales?: { Id: number; Nombre: string; }[];
    competencia_arma: PersonajeCompetenciaDirecta[];
    competencia_armadura: PersonajeCompetenciaArmaduraDirecta[];
    competencia_grupo_arma: PersonajeCompetenciaDirecta[];
    competencia_grupo_armadura: PersonajeCompetenciaDirecta[];
    Plantillas: {
        Id: number;
        Nombre: string;
        Ataques: string;
        Ataque_completo: string;
        Id_tamano: number;
        Tamano: string;
        Id_tamano_pasos: number;
        Tamano_pasos: string;
        Id_dados_golpe: number;
        Dados_golpe: string;
        Id_dados_golpe_pasos: number;
        Dados_golpe_pasos: string;
        Actualiza_dgs: boolean;
        Multiplicador_dgs_lic: number;
        Tipo_dgs_lic: string;
        Suma_dgs_lic: number;
        Correr: number;
        Nadar: number;
        Volar: number;
        Maniobrabilidad: string;
        Trepar: number;
        Excavar: number;
        Ataque_base: number;
        Ca: string;
        Reduccion_dano: string;
        Resistencia_conjuros: string;
        Resistencia_elemental: string;
        Velocidades: string;
        Iniciativa: number;
        Presa: number;
        Ajuste_nivel: number;
        Heredada: boolean;
        /** El número de la sesión en que la adquirió; sin él, la tiene desde la creación. */
        Sesion_adquirida?: number | null;
    }[]
    Familiares: FamiliarMonstruoDetalle[];
    Companeros: CompaneroMonstruoDetalle[];
    /**
     * La montura del motor (la creación y las sesiones; tanda 8k): la criatura del catálogo con su nombre propio y lo que
     * trae guardado (`MonturaDelPersonaje`). Una como mucho.
     */
    Monturas?: MonturaDelPersonaje[];
    /**
     * Solo en la ficha de la API (`montura`, desde la API 1.55.0): la montura especial, con la forma del alta (ids y
     * valores) y, desde la API 1.57.0, lo que solo se lee (su criatura, su plantilla y sus aptitudes), o `null`.
     */
    Montura?: MonturaDeLaFicha | null;
    /**
     * Solo en la ficha de la API (`penalizacionesPorMascota`, desde la API 1.55.0): lo que pierde a las tiradas de ataque y
     * de daño con armas por una mascota perdida que aún no ha reemplazado (el paladín cuya montura murió). Se enseña aparte:
     * no se suma a los totales.
     */
    Penalizaciones_mascota?: PenalizacionPorMascota[];
    Conjuros: Conjuro[];
    /**
     * Solo en la ficha de la API (`armasNaturales`, desde el 2026-11-07): sus armas naturales ya resueltas (raza, aptitudes
     * y plantillas), con la frase hecha.
     */
    Armas_naturales?: ArmaNaturalPersonaje[];
    /**
     * Lo que sus rasgos suman solo en un caso (el +1 al ataque contra orcos y trasgoides, la esquiva contra gigantes),
     * aparte: no está en la CA ni en el ataque. En la ficha, de la API (`bonificadoresCondicionales`); en la creación, de
     * sus rasgos (desde el 2026-11-12).
     */
    Bonificadores_condicionales?: PersonajeBonificadorCondicional[];
    /** Solo en la creación: lo que suman sus aptitudes, sus rasgos y sus dotes con el modificador de una característica. */
    Modificadores_de_caracteristica?: import('./modificador-de-caracteristica').ModificadorDeCaracteristicaDelPersonaje[];
    /** Solo en la ficha de la API (`bonificadoresRasgos.ataque`): lo que dan siempre a todas sus tiradas de ataque. */
    Bonificadores_ataque_rasgos?: PersonajeParteDto[];
    Claseas: {
        Id?: number;
        Id_extra?: number;
        Nombre: string;
        Extra: string;
        /** Solo en la ficha de la API: qué comodín es el extra («Elegir», «Cualquiera») o `null`. */
        Extra_comodin?: PersonajeExtraComodinDto | null;
        /** Solo en la ficha de la API: las ex clases por las que la ha perdido («Ex paladín»). */
        Perdida_por?: string[];
        /**
         * La clase de cuya tabla sale la elección de su extra («Elegir»; tanda 8x, E1 de la revisión del máster de la 8w):
         * la energía que eligió el alma predilecta no vale al brujo arcano. Sin ella, la aptitud no se eligió con una clase.
         */
        Id_clase?: number;
        /**
         * La energía que da su extra (tanda 8y: el aire de la especialidad elemental, electricidad; `null`, ninguna). Sin el
         * campo (fichas de antes), la del extra con el nombre de una energía.
         */
        Energia?: { Id: number; Nombre: string; } | null;
        /**
         * Solo en la ficha de la API (tanda 8z): cuántas veces la mejoran las aptitudes que eligen entre sus extras (la
         * familiaridad con el terreno mejorada con ese mismo terreno); cada una, +1. Sin el campo o 0, ninguna.
         */
        Mejoras?: number;
        /**
         * Solo en la ficha de la API (tanda 9): lo que da con su extra (`Bonificador_por_extra` de la aptitud, +1 más por
         * cada mejora: la familiaridad con el terreno, +2 con el terreno mejorado una vez). Sin el campo, sin cifra.
         */
        Bonificador?: number;
    }[]
    Raciales: RacialDetalle[];
    Habilidades: {
        Id: number;
        Nombre: string;
        Clasea: boolean;
        Entrenada?: boolean;
        Car: string;
        Mod_car: number;
        /** Los rangos comprados: los que se guardan y cuentan para el máximo por nivel. */
        Rangos: number;
        /**
         * Los rangos gratuitos por DG de sus rasgos (`Rangos_por_dg` del racial × sus DG raciales que cuentan; el dragón
         * zafiro, 1 de Trepar por DG). Suman como rangos (total, sinergias, prerrequisitos), pero no se guardan ni cuentan
         * para el máximo por nivel: en la creación los pone `recalcularSinergiasHabilidades` y en la ficha, la API.
         */
        Rangos_gratuitos?: number;
        Rangos_varios: number;
        Extra: string;
        /** Solo en la ficha de la API: el id de la especialidad guardada. El motor no lo cambia: lo suyo es `Extra`. */
        Id_extra_guardado?: number | null;
        Extra_bloqueado?: boolean;
        /**
         * Su especialidad se la puso un bonificador (el +2 de Autónomo a Saber (psiónica)) en un hueco libre: el recálculo lo
         * libera si ya no lo tiene (`liberarHuecosDeBonificadores`). Solo en la creación y las sesiones.
         */
        Extra_por_bonificador?: boolean;
        Varios: string;
        Custom: boolean;
        /** Solo en la ficha de la API: el total hecho y si el extra está por elegir. */
        Total?: number;
        /**
         * Solo en la ficha de la API: `false` si la ficha no la guarda y la API la completa al leer (con 0 rangos; las
         * fichas antiguas no guardan todas las del catálogo). Sin el campo (la creación), está guardada.
         */
        Guardada?: boolean;
        Extra_comodin?: PersonajeExtraComodinDto | null;
        Soporta_extra?: boolean;
        Extras?: {
            Id_extra: number;
            Extra: string;
            Descripcion: string;
        }[];
        Bonos_varios?: {
            valor: number;
            origen: string;
            sin_hueco?: string;
        }[];
        /**
         * El tamaño (Esconderse), las sinergias y el penalizador de armadura que suman (en la ficha, las partes de la API; en
         * la creación, el tamaño y las sinergias).
         */
        Bonos?: PersonajeParteDto[];
        /** Sinergias que solo cuentan en unas pruebas: se enseñan y no se suman. */
        Bonos_condicionales?: PersonajeParteDto[];
        /** Con qué puede elegir 10 aunque lo amenacen o lo distraigan (`elegir10`, API 1.97.0). */
        Elegir_10?: { origen: string; condicion: string | null; }[];
    }[]
    Dotes: DoteLegacy[];
    DotesContextuales: DoteContextual[];
    enemigosPredilectos?: EnemigoPredilectoSeleccion[];
    Auto_reparto?: {
        version: 'quiz_v1';
        respuestas: AutoRepartoCuestionario;
        score: AutoRepartoScore;
        ranking: CaracteristicaPerdidaKey[];
        top2: CaracteristicaPerdidaKey[];
        recomendacion: AutoRepartoRecomendacion | null;
        pregunta4Aplicada: boolean;
        aplicadoAutomaticamente: boolean;
        updatedAt: number;
    } | null;
    Ventajas: (string | {
        Id?: number;
        Nombre: string;
        Origen?: string;
    })[];
    Idiomas: {
        Nombre: string;
        Descripcion: string;
        Secreto: boolean;
        Oficial: boolean;
        Origen?: string;
    }[];
    Sortilegas: AptitudSortilega[];
    /**
     * Magic of Incarnum: el bloque que calcula la API (`incarnum` de la ficha; `null` si no tiene nada de incarnum). En la
     * creación, el borrador que calcula la web con los mismos datos (`calcularIncarnumBorrador`).
     */
    Incarnum?: PersonajeIncarnum | null;
    Escuelas_prohibidas: Array<string | {
        Id?: number;
        Nombre: string;
    }>;
}

/** Una ex clase del personaje (`ex` de cada clase de la ficha de la API; MJ págs. 26-55). */
export interface PersonajeExClase {
    /** «Ex paladín». */
    Nombre: string;
    Motivos: string[];
    Pierde_magia: boolean;
    Requiere_expiacion: boolean;
    /** Cayó en juego y no ha expiado: volver a su alineamiento no se la devuelve, solo una expiación (`necesitaExpiacion`). */
    Necesita_expiacion?: boolean;
    /** Cayó y no vuelve nunca (`sinVuelta`: el caballero protector, El combatiente completo, pág. 26). */
    Sin_vuelta?: boolean;
    /**
     * Los ids de las aptitudes que pierde esta ex clase (`especiales`, `clases_especial_ex`), aunque otra clase siga dándolas:
     * con ellos sus niveles dejan de sumar al nivel efectivo de la mascota (el ex druida, MJ pág. 37). Sin él (una ficha de
     * antes), no se sabe.
     */
    Especiales?: number[];
}

/** Una aptitud de la tabla de la montura a su nivel, de la ficha (`montura.aptitudes`, desde la API 1.57.0). */
export interface AptitudDeLaMontura {
    tipo: 'especial' | 'dote';
    id: number;
    nombre: string;
}

/**
 * La montura de la ficha (`montura` de `GET /personajes/{id}`): la forma del alta y, solo de lectura (desde la API 1.57.0),
 * `criatura` (el nombre de su monstruo), `plantilla` (o `null`) y `aptitudes` (las de su tabla a su nivel que tiene
 * guardadas; vacía si está inactiva). Las fichas de antes no los traen: `criatura` `null` y sin aptitudes. No va al alta.
 */
export interface MonturaDeLaFicha extends PersonajeCreateMonturaDto {
    criatura: string | null;
    plantilla: string | null;
    aptitudes: AptitudDeLaMontura[];
}

/** Una penalización del amo por una mascota perdida (`penalizacionesPorMascota` de la ficha): `valor`, −1. */
export interface PenalizacionPorMascota {
    mascota: 'companero' | 'familiar' | 'montura';
    nombre: string;
    valor: number;
    /** El plazo que dura (`espera`, «30 días»; desde la API 1.56.0), o `null`. */
    espera?: string | null;
}
