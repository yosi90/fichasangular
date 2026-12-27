import { RcFormulaDato } from "./resistencia-conjuros";
import { ResistenciaEnergiaDato } from './resistencia-energia';
import { PrerrequisitoItem } from "./prerrequisito";
import { Alineamiento } from "./alineamiento";
import { Comodin } from "./comodin";
import { AptitudSortilega } from "./aptitud-sortilega";
import { DoteContextual } from "./dote-contextual";
import { Competencias, Id_nombre } from "./genericas";
import { ArmaNatural } from "./arma-natural";
import { IdiomaDetalle } from "./idioma";
import { ManualReferencia } from "./manual";
import type { RangoAvanceDg } from "./monstruo";
import { Maniobrabilidad } from "./maniobrabilidad";
import type { CosteAlAdquirir } from "./plantilla";
import { RacialDetalle } from "./racial";
import { SubtipoRef } from "./subtipo";
import { Tamano } from "./tamaño";
import { TipoCriatura } from "./tipo_criatura";

/** Un arma que la raza trata como de otro tipo (`Armas_como_tipo`; tanda 8u). */
export interface ArmaComoTipo {
    Arma: Id_nombre;
    Tipo: Id_nombre;
}

/** A quién mira un prerrequisito de una raza mutada: la raza base, el personaje o el momento de adquirirla. */
export type SujetoPrerrequisitoMutacion = 'raza_base' | 'personaje' | 'creacion';

/**
 * Un prerrequisito de una raza mutada (`pr` de `RazaCompleta`, fase 3 de las razas mutadas): sus tipos son datos de la
 * API (`GET /razas/mutaciones/modelo`), así que `Tipo` es cualquier clave. `Frase` la escribe la API.
 */
export interface PrerrequisitoMutacion {
    Id: number;
    Tipo: string;
    Sujeto: SujetoPrerrequisitoMutacion;
    Id_referencia: number | null;
    Referencia: string | null;
    /**
     * La clave estable de la referencia si su catálogo la tiene (desde el 2026-11-19): hoy, la del momento (`al_crear` o
     * `despues`); `null` en los demás.
     */
    Clave_referencia: string | null;
    Cantidad: number | null;
    Texto: string | null;
    Opcional: number;
    Frase: string;
}

/** Lo que pide una raza mutada, por la clave de su tipo. */
export type RazaPrerrequisitos = Record<string, PrerrequisitoMutacion[]>;

/** Un cambio de una raza mutada sobre su raza base donde se aparta de la regla de hoy (`Cambios_mutacion`). */
export interface CambioMutacion {
    Campo: string;
    Nombre: string;
    Operacion: string;
    Valor: number | null;
    Elementos: { Id: number; Nombre: string | null; }[];
    Frase: string;
}

export interface RazaPlantillaReferencia {
    Id: number;
    Nombre: string;
    Descripcion?: string;
}

export interface RazaPlantillasPorSubtipo {
    Subtipo: SubtipoRef;
    Plantillas: RazaPlantillaReferencia[];
}

export interface RazaHabilidadBase {
    Id_habilidad: number;
    Habilidad: string;
    Id_caracteristica: number;
    Caracteristica: string;
    Descripcion?: string;
    Entrenada?: boolean;
    Id_extra?: number;
    Extra?: string;
    /** «elegir»: un extra por escoger (un Saber, una Artesanía). */
    Extra_comodin?: Comodin | null;
    Cantidad: number;
    /**
     * Lo que suma además solo en un caso (`Condicion`, «bajo tierra»): se enseña aparte y no se suma; puede ser negativo
     * (lo que pierde en ese caso). 0 y `null` si cuenta siempre (desde el 2026-11-06).
     */
    Cantidad_condicional?: number;
    Condicion?: string | null;
    Varios: string;
    Soporta_extra?: boolean;
    Custom?: boolean;
    Clasea?: boolean;
    Clase?: boolean;
    classSkill?: boolean;
}

export interface RazaHabilidadCustom {
    Id_habilidad: number;
    Habilidad: string;
    Id_caracteristica: number;
    Caracteristica: string;
    Id_extra?: number;
    Extra?: string;
    Extra_comodin?: Comodin | null;
    Cantidad: number;
    Soporta_extra?: boolean;
    Custom?: boolean;
    Clasea?: boolean;
    Clase?: boolean;
    classSkill?: boolean;
}

export interface RazaHabilidades {
    Base: RazaHabilidadBase[];
    Custom: RazaHabilidadCustom[];
}

export type ClaveCaracteristicaRaza = 'Fuerza' | 'Destreza' | 'Constitucion' | 'Inteligencia' | 'Sabiduria' | 'Carisma';

/** Un racial que la raza gana en una categoría de edad (o cuya cifra cambia en ella: el daño del aliento). */
export interface RacialDeEdad {
    Id: number;
    Nombre: string;
    /** La cifra del racial a esa edad («2d10»); `null` si no cambia. */
    Valor: string | null;
    /** La característica de su CD (10 + ½ DG raciales + su modificador); `null` si no tiene. */
    Caracteristica_cd: Id_nombre | null;
    /** Lo que se suma además a esa CD (el bonificador racial de su texto); 0 si no lleva. */
    Cd_bonificador?: number;
}

/**
 * Una categoría de edad de una raza que crece por edades (`RazaCompleta.Categorias_edad[]`: los dragones auténticos,
 * cría … gran sierpe). `docs/publica/endpoints/catalogos.md`, `CategoriaEdadRaza`.
 */
export interface CategoriaEdadRaza {
    Orden: number;
    Categoria: Id_nombre;
    Edad_desde: number;
    /** `null`: sin tope (la gran sierpe). */
    Edad_hasta: number | null;
    Tamano: Tamano | null;
    Espacio: number;
    Alcance: number;
    Dgs: number;
    /** `null`: el manual no da ajuste de nivel a esta edad; solo como PNJ. */
    Ajuste_nivel: number | null;
    Vd: number | null;
    /** Las puntuaciones del libro. */
    Caracteristicas: Record<ClaveCaracteristicaRaza, number | null>;
    /** Los modificadores raciales que salen de ellas; `null` en las de menos de 10 (aún sin la tabla de la GDM). */
    Modificadores: Record<ClaveCaracteristicaRaza, number | null>;
    Armadura_natural: number;
    Velocidades: { Correr: number; Nadar: number; Volar: number; Trepar: number; Excavar: number; };
    Maniobrabilidad: Id_nombre | null;
    Ataques_naturales: string | null;
    /** Las de esta edad como dato (a esa edad sustituyen a las de la raza). */
    Armas_naturales?: ArmaNatural[];
    Rd: string | null;
    Rc: string | null;
    Re: string | null;
    /** El nivel con el que lanza como la clase de `Lanzamiento` a esta edad (0 si aún no lanza). */
    Nivel_lanzamiento: number;
    Nivel_lanzador_sortilegas: number;
    /** Lo que gana en esta edad y conserva después. */
    Raciales: RacialDeEdad[];
    Sortilegas: { Conjuro: Id_nombre; Usos_diarios: string; Descripcion: string; }[];
}

/** Una opción del selector «DG raciales» de la creación de un PNJ: «12 DG · Grande · VD 7». */
export interface OpcionAvanceDg {
    Dgs: number;
    Tamano: Id_nombre | null;
    Vd: number | null;
    /**
     * En una raza mutada sobre su base (`GET /razas/{id}/sobre/{idBase}`, API 1.36.0): si la mutación admite la base a
     * esos DG y, si no, por qué (la frase de la API). Fuera de ahí, `true` y `null`.
     */
    Admitida: boolean;
    Motivo: string | null;
}

/** `Raza.Avance_dg`: los DG de la raza, sus rangos de avance y las opciones que se pueden elegir. */
export interface AvanceDgRaza {
    Dgs_base: number;
    Tamano_base: Id_nombre | null;
    Vd_base: number | null;
    Rangos_dg: RangoAvanceDg[];
    Opciones: OpcionAvanceDg[];
}

/** `Raza.Avance`: la raza avanzada a unos DG (`GET /razas/{id}/avance-dg/{dgs}`). */
export interface AvanceRaza {
    Dgs_base: number;
    Dgs: number;
    Dgs_anadidos: number;
    Pasos_tamano: number;
    Tamano_base: Id_nombre | null;
    Vd_base: number | null;
    /** El VD llega al doble del de la raza: hay que revisar a mano el ataque, las salvaciones y las CD (MM, pág. 294). */
    Vd_doblado: boolean;
    /** Los DG en que gana +1 a una característica. */
    Mejoras: number[];
    /** Lo que suma la tabla 4-2 por el tamaño (MM, pág. 291), ya incluido en sus modificadores (API 1.34.0). */
    Caracteristicas: { Fuerza: number; Destreza: number; Constitucion: number; };
    /** Lo que suma la tabla 4-2 a su armadura natural, ya incluido en ella (API 1.34.0). */
    Armadura_natural: number;
    /** Las dotes de más de sus DG: una cada 3 DG totales, sin contar sus niveles de clase (API 1.36.0). */
    Dotes_anadidas: number;
    /** Los puntos de habilidad de su tipo por DG añadido, sin el modificador de Inteligencia (API 1.36.0). */
    Puntos_habilidad_por_dg: number;
}

/** Un paso de edad que puede elegir el personaje (`RazaCompleta.Pasos_edad[]`, *Draconomicón*, tabla 3-21). */
export interface PasoEdadRaza {
    /** El que manda la creación en `personaje.idPasoEdad`. */
    Id: number;
    /** Años desde los que vale. */
    Edad: number;
    Categoria: Id_nombre;
    Orden: number;
    Dgs: number;
    /** `null` si el manual no da ajuste a esa edad. */
    Ajuste_nivel: number | null;
    Armadura_natural: number;
    /** DG + ajuste; `null` si no es jugable. */
    Nep_base: number | null;
    /** Un PJ puede elegirlo (tiene ajuste). */
    Jugable: boolean;
    /** El VD de su categoría. */
    Vd: number | null;
}

/** Una lista que la raza lanza además con la clase de su lanzamiento racial, con su tipo (el dragón azul, como hechicero: clérigo y los dominios de Aire, Ley y Mal). */
export interface ListaLanzamientoRaza {
    Tipo: 'clase' | 'dominio';
    Id: number;
    Nombre: string;
    /** De los que se eligen en un monstruo, los del ejemplar del manual. */
    Habitual?: boolean;
}

/** Un grupo de rasgos a elegir de `Raza.Grupos_raciales` (tanda 8y) o de `Plantilla.Grupos_raciales`: sin `Maximo_con_ajuste` o `null`, sin tope. */
export interface GrupoRacialesRaza {
    Grupo: number;
    Elecciones: number;
    Maximo_con_ajuste?: number | null;
}

/** Una fila de `Raza.Dotes_por_nivel_lanzador`. */
export interface DotePorNivelLanzadorRaza {
    Dote: Id_nombre;
    Desde: number;
    Cada: number;
}

/**
 * Lanza conjuros como esa clase sin tener niveles de ella (`Lanzamiento` de la raza y del monstruo): el rakshasa,
 * hechicero 7; los dragones, hechicero del nivel de su edad. En una raza por edades `Nivel` es 0 y el de cada edad va en su
 * categoría (y en la raza resuelta a un paso, el de esa edad).
 */
export interface LanzamientoCriatura {
    /** `Con_dominios`: si la clase tiene dominios (la androesfinge, clérigo): sus listas de dominio son de sus conjuros de dominio (tanda 8m). */
    Clase: Id_nombre & { Con_dominios: boolean; };
    Nivel: number;
    Listas: ListaLanzamientoRaza[];
    /**
     * Los dominios que elige el personaje para su lanzamiento racial (tanda 8o; el lamasu, dos de cuatro): `Cantidad` y las
     * candidatas (`Listas`, de tipo `dominio`). `null` si su raza no elige ninguno. Los que elige son listas de su
     * lanzamiento racial, como las de `Listas`.
     */
    Listas_a_elegir?: ListasAElegirRaza | null;
    // Lo demás es del monstruo; la raza que sale de él lo toma al leer el catálogo (API 1.107.0). La ficha no lo usa.
    /** La característica de la CD de sus conjuros, si no es la de la clase. */
    Caracteristica_cd?: Id_nombre | null;
    /** Los componentes que no necesita (el foco divino de la naga espiritual). */
    Componentes_innecesarios?: Id_nombre[];
    /** Los descriptores que no lanza nunca (el fuego de la naga acuática). */
    Descriptores_vetados?: Id_nombre[];
    /** Si recibe también los poderes concedidos de sus dominios. */
    Poderes_de_dominio?: boolean;
    /** Los conjuros del ejemplar del manual, o `null` si no los da. */
    Conjuros_habituales?: ConjurosHabituales | null;
}

/** El lanzamiento entero de una raza o de un monstruo: el de su clase principal y las demás con las que lanza. */
export interface LanzamientoRaza extends LanzamientoCriatura {
    Otras_clases?: OtraClaseLanzamiento[];
}

/** Otra clase con la que lanza: en vez de la principal (`Alternativa`: la draña clériga o maga) o además de ella (el sharno). */
export interface OtraClaseLanzamiento extends LanzamientoCriatura {
    Alternativa: boolean;
}

/** `Lanzamiento.Conjuros_habituales`: conocidos (hechicero, bardo) o preparados. */
export interface ConjurosHabituales {
    Tipo: 'conocidos' | 'preparados';
    Conjuros: ConjuroHabitual[];
}

export interface ConjuroHabitual extends Id_nombre {
    /** El del espacio en que lo pone el manual, que alguna vez no es el de la lista. */
    Nivel: number;
    /** Las que lo tiene preparado; 0, en su libro de conjuros sin preparar. */
    Veces: number;
    De_dominio: boolean;
}

/** `LanzamientoRaza.Listas_a_elegir`. */
export interface ListasAElegirRaza {
    Cantidad: number;
    Listas: ListaLanzamientoRaza[];
    /**
     * Si los elige también de los dominios de su deidad (tanda 8p: «dos en total, de la lista o de los dominios de su
     * deidad»; los ángeles, el clangarconte y el ghaele). Sin deidad, solo de `Listas`.
     */
    De_la_deidad?: boolean;
}

/**
 * Los DG raciales tal como los guarda la raza (`RazaCompleta.Dgs_raciales`), también sin DG (el dado, el tipo, las dotes
 * y los puntos que se conservan al modificarla). El ataque base y las salvaciones son los de los DG: sin DG, 0 (la API lo
 * exige, `400 dg_raciales_sin_dg`); un bonificador racial a las salvaciones, como la suerte del mediano, es un racial.
 */
export interface DgsRacialesGuardados {
    Cantidad: number;
    Id_dado: number;
    Id_tipo_criatura: number;
    Ataque_base: number;
    Fortaleza: number;
    Reflejos: number;
    Voluntad: number;
    Dotes_extra: number;
    Puntos_habilidad: number;
    Multiplicador_puntos_habilidad: number;
}

/**
 * Lo que la raza guarda con su id y el resto de la raza solo da con su nombre o deja a cero (`RazaCompleta.Manual`,
 * `Clase_predilecta` y `Dgs_raciales`): con ello se rellena «Modificar raza». Solo lo trae la API; la caché no.
 */
export interface ReferenciasEdicionRaza {
    Manual: ManualReferencia;
    /** `null`: sin clase predilecta («Ninguna»). */
    Clase_predilecta: Id_nombre | null;
    Dgs_raciales: DgsRacialesGuardados;
}

/** Una aptitud de clase que sustituye una raza mutada (`Especiales_sustituidos`): la de antes y la que la reemplaza. */
export interface EspecialSustituido {
    Especial: { Id: number; Nombre: string; };
    Especial_nuevo: { Id: number; Nombre: string; };
}

export interface Raza {
    Id: number;
    Nombre: string;
    /** Cómo es, cómo se comporta y cómo vive (el lore propio de las importadas de los manuales). Vacía si no tiene. */
    Descripcion?: string;
    /** El nombre en inglés de una raza de un libro en inglés que hemos traducido; `null` si no lo tiene. */
    Nombre_original?: string | null;
    /** El nombre es nuestra traducción de un libro en inglés. */
    Traducido?: boolean;
    Ajuste_nivel: number;
    Manual: string;
    Clase_predilecta: string;
    /**
     * La clase predilecta por su id (Manual del jugador, cap. 3, «Experiencia en multiclase»: no cuenta para la
     * penalización de PX). Sin dato (borradores antiguos), 0.
     */
    Id_clase_predilecta?: number;
    /** `'cualquiera'` si la clase predilecta es la comodín «Cualquiera» (humano y semielfo: la de más nivel). */
    Clase_predilecta_comodin?: Comodin | null;
    /**
     * Las clases predilectas además de la principal, que tampoco cuentan para la penalización de PX (la prole de Bahamut
     * sobre un elfo: guerrero, y mago la principal). Vacía si no tiene.
     */
    Clases_predilectas_extra?: Id_nombre[];
    /**
     * Las clases con `Multiclase_restringida` (el monje, el paladín) que un personaje de esta raza puede dejar y retomar:
     * la creación no las cierra al tomar otra clase (`cerrarClasesPorMulticlase`). Vacía si no tiene.
     */
    Clases_multiclase_libre?: Id_nombre[];
    Modificadores: {
        Fuerza: number;
        Destreza: number;
        Constitucion: number;
        Inteligencia: number;
        Sabiduria: number;
        Carisma: number;
    }
    Alineamiento: Alineamiento;
    Oficial: boolean;
    Ataques_naturales: string;
    Tamano: Tamano;
    Dgs_adicionales: {
        Cantidad: number;
        Dado: string;
        Tipo_criatura: string;
        Ataque_base: number;
        Dotes_extra: number;
        Puntos_habilidad: number;
        Multiplicador_puntos_habilidad: number;
        Fortaleza: number;
        Reflejos: number;
        Voluntad: number;
    }
    /** Dotes adicionales de la raza en el primer nivel del personaje (el humano: 1). No son las de sus DG raciales. */
    Dotes_adicionales?: number;
    /** Puntos de habilidad extra de la raza en el primer nivel del personaje (el humano: 4). */
    Puntos_habilidad_extra_primer_nivel?: number;
    /** Puntos de habilidad extra de la raza en cada nivel siguiente (el humano: 1). */
    Puntos_habilidad_extra_por_nivel?: number;
    /**
     * Lo que cuesta adquirir la raza mutada con el personaje ya creado (`RazaDetalle.Coste_al_adquirir`, `{ Px, Po }`: el
     * de las plantillas sin los niveles; la prole de Bahamut, 100 po por el huevo del Rito del Renacimiento). Al crear el
     * personaje no se cobra.
     */
    Coste_al_adquirir?: CosteAlAdquirir;
    /** Carga como un cuadrúpedo (Manual del jugador, tabla 9-1; el centauro). */
    Cuadrupedo?: boolean;
    /** Sus manos (2; el thri-kreen, 4): las cuenta el prerrequisito `manos_minimas` (Combate con múltiples armas; N3). */
    Manos?: number;
    /**
     * Si los idiomas adicionales por Inteligencia pueden ser cualquiera no secreto (MJ cap. 2: humano y semielfo). Con
     * `false`, solo los de `Idiomas_adicionales` más los de la clase. Sin dato (borradores antiguos), cualquiera.
     */
    Idiomas_adicionales_cualquiera?: boolean;
    /** La lista de idiomas adicionales de la raza (el enano: gigante, gnomo, infracomún, orco, térraro y trasgo). */
    Idiomas_adicionales?: IdiomaDetalle[];
    /** Las armas, armaduras y grupos con los que la raza da competencia (como `Clase.Competencias`). */
    Competencias?: Competencias;
    /**
     * Las armas que la raza trata como de otro tipo (caché `razas` 50, tanda 8u): la familiaridad con armas del enano, el
     * hacha de guerra enana y el urgrosh enano como marciales (MJ, pág. 15). No da competencia: cuentan como de ese tipo
     * para *Competencia con arma marcial* y para los grupos de un tipo (`conLasDeSuRaza`). Sin dato, ninguna.
     */
    Armas_como_tipo?: ArmaComoTipo[];
    Reduccion_dano: string;
    Resistencia_magica: string;
    /** La resistencia a conjuros como dato (API 1.81.0); el texto es su descripción. */
    Rc_formulas?: RcFormulaDato[];
    Resistencia_energia: string;
    /** Sus resistencias a la energía como dato (caché `razas` 45, tanda 8h); `Resistencia_energia` es su descripción. */
    Resistencias_energia?: ResistenciaEnergiaDato[];
    Heredada: boolean;
    Mutada: boolean;
    /** Lo que pide una raza mutada (de la raza base, del personaje o el momento), por la clave de su tipo. */
    Prerrequisitos: RazaPrerrequisitos;
    /** Lo que cambia una raza mutada de su raza base donde se aparta de la regla de hoy. */
    Cambios_mutacion: CambioMutacion[];
    /**
     * La clase de monstruo que lleva una raza mutada (`Clase_de_monstruo` de la API y de la caché `Razas` 25, desde el
     * 2026-11-07: las de *Libris Mortis*); `null` si no la lleva ninguna.
     */
    Clase_de_monstruo?: { Id: number; Nombre: string; } | null;
    /**
     * Las aptitudes de clase que la raza mutada sustituye (`Especiales_sustituidos`, desde el 2026-11-20; caché `Razas` 36):
     * mientras el personaje tenga la raza, la aptitud `Especial` de cualquiera de sus clases es `Especial_nuevo` (*Libris
     * Mortis*, pág. 35: expulsar muertos vivientes pasa a reprenderlos). Vacía si ninguna.
     */
    Especiales_sustituidos?: EspecialSustituido[];
    Armadura_natural: number;
    Varios_armadura: number;
    Correr: number;
    Nadar: number;
    Volar: number;
    Maniobrabilidad: Maniobrabilidad;
    Trepar: number;
    Excavar: number;
    Altura_rango_inf: number; 
    Altura_rango_sup: number; 
    Peso_rango_inf: number; 
    Peso_rango_sup: number; 
    Edad_adulto: number; 
    Edad_mediana: number; 
    Edad_viejo: number; 
    Edad_venerable: number;
    /**
     * Los dados de la edad máxima, que se suman a la venerable (Manual del jugador, tabla 6-5: el humano, +2d20, 2 y 20;
     * el elfo, +4d%, 4 y 100). 0 y 0 (o sin dato): la raza no la trae y no hay tope.
     */
    Edad_maxima_dados?: number;
    Edad_maxima_caras?: number;
    /**
     * Los dados de la edad inicial de cada grupo de clases (Manual del jugador, tabla 6-4: la mayoría de edad más esos
     * dados, según el `Grupo_edad_inicial` de la clase del primer nivel; el humano en el grupo 1, +1d4). 0 y 0, sin dato.
     */
    Edad_inicial_dados_1?: number;
    Edad_inicial_caras_1?: number;
    Edad_inicial_dados_2?: number;
    Edad_inicial_caras_2?: number;
    Edad_inicial_dados_3?: number;
    Edad_inicial_caras_3?: number;
    /**
     * El VD de un PNJ de la raza (Guía del DM, págs. 37-38; MM, págs. 293-294): el de la raza con sus DG raciales, lo que
     * su entrada suma a los niveles con clases de PJ o de PNJ y sus clases asociadas. `null`, sin dato. Lo calcula la API.
     */
    Vd?: number | null;
    Vd_mod_clases_pj?: number | null;
    Vd_mod_clases_pnj?: number | null;
    Clases_asociadas?: Id_nombre[];
    /**
     * La raza de un monstruo sin ajuste de nivel («—», «(allegado)», los libros de 3.0): un PJ no la toma (la API responde
     * `400 raza_solo_pnj`); un PNJ, sí (fase 5, tanda 3a; catalogos.md, «La raza de PNJ de un monstruo»).
     */
    Solo_pnj?: boolean;
    /** El monstruo del que sale la raza; `null` si no sale de ninguno. */
    Monstruo?: Id_nombre | null;
    /**
     * Las dotes épicas sin nivel épico (reglas épicas, tanda 2): desde esta categoría de edad (de `Categorias_edad`, por su
     * `Orden`; los dragones desde «Viejo», Draconomicón, pág. 66) o siempre (los dragones épicos, MNE, pág. 184), la raza
     * toma las dotes de un tipo `Solo_epica` en cualquier hueco de dote. `null` y `false`: no.
     */
    Dotes_epicas_desde_categoria?: Id_nombre | null;
    Dotes_epicas_sin_nivel_epico?: boolean;
    /**
     * La dote adicional que gana la raza una vez cada `Cada` niveles de lanzador por encima de `Desde`: ⌊(NL − Desde) ÷
     * Cada⌋ veces, con el nivel de lanzador de su lanzamiento racial (su nivel por edad más sus niveles de esa clase). Los
     * dragones de fuerza y prismático: Capacidad de conjuros mejorada cada 3 por encima del 20 (Manual de niveles épicos,
     * pág. 184; reglas épicas, tanda 4). `[]` en casi todas.
     */
    Dotes_por_nivel_lanzador?: DotePorNivelLanzadorRaza[];
    /**
     * Los grupos de rasgos a elegir (`Opcional` de sus `Raciales`) de los que se elige más de uno o con tope de los que suben
     * el ajuste de nivel (tanda 8y, caché `razas` 53): el fey'ri elige cuatro de sus diez aptitudes demoníacas, como mucho
     * una con asterisco (*Razas de Faerûn*, pág. 116). Los grupos que no salen, uno.
     */
    Grupos_raciales?: GrupoRacialesRaza[];
    /**
     * Los DG raciales a los que puede avanzar un PNJ de esta raza (MM, págs. 290-294; fase 5, tanda 5b, API 1.33.0);
     * `null` si no avanza.
     */
    Avance_dg?: AvanceDgRaza | null;
    /** Los PG adicionales de su tipo por su tamaño (el constructo Grande, 30), que la creación suma a los de sus dados. */
    Pg_adicionales?: number;
    /** Solo en la raza avanzada (`GET /razas/{id}/avance-dg/{dgs}`): lo que ha avanzado. */
    Avance?: AvanceRaza | null;
    /**
     * Las armas naturales como dato (`Ataques_naturales` es su descripción). Resuelta a una edad, las de esa edad. Las
     * cuenta la creación para el prerrequisito `armas_naturales` de las dotes (`contarArmasNaturales`).
     */
    Armas_naturales?: ArmaNatural[];
    Espacio: number;
    Alcance: number;
    Tipo_criatura: TipoCriatura;
    Subtipos: SubtipoRef[];
    Sortilegas: AptitudSortilega[];
    Raciales: RacialDetalle[];
    Habilidades: RazaHabilidades;
    DotesContextuales: DoteContextual[];
    Idiomas?: IdiomaDetalle[];
    Plantillas_por_subtipo?: RazaPlantillasPorSubtipo[];
    /** Las categorías de edad de una raza que crece por edades, en su orden; vacía (o sin dato) en las demás. */
    Categorias_edad?: CategoriaEdadRaza[];
    /** Los pasos de edad que puede elegir el personaje, por edad; vacía (o sin dato) en las razas sin edades. */
    Pasos_edad?: PasoEdadRaza[];
    /** Si la raza lanza conjuros como una clase; `null` si no. */
    Lanzamiento?: LanzamientoRaza | null;
    /** Solo en la raza resuelta a una edad (`GET /razas/{id}/pasos-edad/{idPaso}`): su paso y su categoría. */
    Paso_edad?: PasoEdadRaza | null;
    Categoria_edad?: CategoriaEdadRaza | null;
    /** Solo en la API (`GET /razas/{id}`): lo que necesita «Modificar raza»; `null` si no llega. */
    Edicion?: ReferenciasEdicionRaza | null;
}
