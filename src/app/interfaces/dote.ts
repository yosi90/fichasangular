import type { ArmaNatural } from './arma-natural';
import { PrerrequisitoItem } from './prerrequisito';
import { RequisitosDeExtra } from './especial';
import { Comodin } from './comodin';
import { ManualReferencia } from './manual';
import { DoteIncarnum } from './incarnum';

export interface DoteTipo {
    Id: number;
    Nombre: string;
    Usado: number;
    /**
     * Sus dotes solo van en un hueco de dote ganado con un nivel épico (la «Épica»; Guía del DM, pág. 209), salvo en una
     * raza que se lo salta (reglas épicas, tanda 2; `services/utils/dotes-epicas.ts`).
     */
    Solo_epica?: boolean;
    /** Sus dotes piden ser psiónico (*Manual de psiónica expandido*, págs. 39-40; caché `dotes` 41). */
    Requiere_psionico?: boolean;
}

/** Un subtipo de criatura que da la dote o que quita (`Quita`). Con `Condicion` («Durante la furia»), solo entonces: no cuenta. */
export interface DoteSubtipo {
    Id: number;
    Nombre: string;
    Quita: boolean;
    Condicion: string | null;
}

export interface DoteExtraItem {
    Id: number;
    Nombre: string;
    Es_escudo?: boolean;
    /** Los chakras y las fusiones (Magic of Incarnum) traen el nombre del libro. */
    Nombre_original?: string | null;
    Traducido?: boolean;
    /** Lo que da ese extra, en una línea para quien lo elige (los tipos de dragón: su afinidad, su habilidad y sus conjuros). */
    Detalle?: string;
}

export interface DoteExtrasSoportados {
    Extra_arma: number;
    Extra_armadura_armaduras?: number;
    Extra_armadura_escudos?: number;
    Extra_armadura: number;
    Extra_escuela: number;
    Extra_habilidad: number;
    /** Se elige un chakra (Magic of Incarnum). */
    Extra_chakra?: number;
    /** Se elige una fusión (Magic of Incarnum). */
    Extra_fusion?: number;
    /** Se elige una de sus armas naturales (Ataque natural mejorado; catalogos.md, «Los extras de las dotes de monstruo»). */
    Extra_arma_natural?: number;
    /** Se elige uno de sus ataques especiales (Soltura con una aptitud). */
    Extra_ataque_especial?: number;
    /** Se elige una de sus aptitudes sortílegas (Apresurar y Potenciar aptitud sortílega). */
    Extra_sortilega?: number;
    /**
     * Se elige una de las clases con las que lanza conjuros (Capacidad de conjuros mejorada y Conocimiento de conjuros;
     * reglas épicas, tanda 4): su `Id_extra` es el `Id` de la clase.
     */
    Extra_clase_lanzadora?: number;
    /** Se elige uno de los conjuros que lanza (Conjuro espontáneo, Magia persistente…; tanda 8g): su `Id_extra` es el del conjuro. */
    Extra_conjuro?: number;
    /** Se elige uno de sus dominios (Acceso espontáneo a un dominio; tanda 8g): su `Id_extra` es el del dominio. */
    Extra_dominio?: number;
    /** Se elige un material de `Extras_disponibles.Materiales` (Penetrar reducción al daño; tanda 8g). */
    Extra_material?: number;
    /** Se elige una energía de `Extras_disponibles.Energias` (Resistencia a la energía; tanda 8g). */
    Extra_energia?: number;
    /** Se elige un tipo de dragón de `Extras_disponibles.Dragones` (Herencia dracónica). */
    Extra_dragon?: number;
    /** Se elige una de las opciones con nombre de `Extras_disponibles.Opciones` (el mentor de Aprendiz). */
    Extra_opcion?: number;
}

export interface DoteExtrasDisponibles {
    Armas: DoteExtraItem[];
    Armaduras: DoteExtraItem[];
    Escuelas: DoteExtraItem[];
    Habilidades: DoteExtraItem[];
    Chakras?: DoteExtraItem[];
    Fusiones?: DoteExtraItem[];
    /** Los materiales entre los que se elige (tanda 8g); vacía, de todo el catálogo. */
    Materiales?: DoteExtraItem[];
    /** Las energías entre las que se elige (el `Id` de su tipo de daño; tanda 8g). */
    Energias?: DoteExtraItem[];
    /** Los tipos de dragón, con lo que da cada uno en `Detalle`. */
    Dragones?: DoteExtraItem[];
    /** Las opciones con nombre de la dote, con lo que da cada una en `Detalle`. */
    Opciones?: DoteExtraItem[];
}

/**
 * Por tipo de extra, si la dote lo admite y se elige de todo el catálogo (no lista sus extras de ese tipo, o lista el
 * comodín «Elegir» o «Cualquiera»). La API lo da en `Extras_de_todo_el_catalogo` desde el 2026-10-24.
 */
export interface DoteExtrasDeTodoElCatalogo {
    Armas: boolean;
    Armaduras: boolean;
    Escuelas: boolean;
    Habilidades: boolean;
    Chakras?: boolean;
    Fusiones?: boolean;
    Materiales?: boolean;
    Energias?: boolean;
    Dragones?: boolean;
    Opciones?: boolean;
}

/** Una habilidad que hace de clase la dote (`Habilidades_de_clase`). */
export interface DoteHabilidadDeClase {
    /** Solo con ese extra de la dote elegido; `null`, siempre. */
    Id_extra_de_la_dote: number | null;
    /** `null`: la personalizada de `Id_habilidad_custom` o, sin ella, la que se elige como extra de la dote (con `Solo_coste`, todas). */
    Id_habilidad: number | null;
    /** Una habilidad personalizada (Conocimiento de psiónica). */
    Id_habilidad_custom: number | null;
    Habilidad: string | null;
    /** La especialidad; 0 o -1, todas las de la habilidad. */
    Id_extra: number;
    Extra: string | null;
    /** Sus rangos cuestan 1 punto, sin ser de clase (Aprendiz hábil). */
    Solo_coste: boolean;
}

/** Las habilidades que hace de clase una dote y para qué clases (sin ninguna, todas las del personaje). */
export interface DoteHabilidadesDeClase {
    Clases: { Id: number; Nombre: string; }[];
    Habilidades: DoteHabilidadDeClase[];
}

/** Un conjuro que la dote añade a la lista de la clase elegida (`Conjuros_de_lista`). */
export interface DoteConjuroDeLista {
    Id: number;
    Nombre: string;
    /** Su nivel en esa lista, que manda sobre el que ya tuviera en ella. */
    Nivel: number;
    /** Si solo vale para algo: «Solo para convocar un león». */
    Nota: string | null;
    /** Las clases elegidas con las que entra; vacía, todas. */
    Clases: { Id: number; Nombre: string; }[];
}

/** Los conjuros que la dote añade a la lista de una clase, elegida como extra (`Extra_clase_lanzadora`), y qué clase vale. */
export interface DoteConjurosDeLista {
    Tipo: 'arcano' | 'divino' | null;
    /** El nivel de conjuro que ya tiene que lanzar con ella; `null`, ninguno. */
    Nivel_minimo: number | null;
    /** Las que valen; vacía, cualquiera que cumpla lo demás. */
    Clases: { Id: number; Nombre: string; }[];
    Conjuros: DoteConjuroDeLista[];
}

/** Una habilidad en la que da rangos la dote («Avistar +2»). `Custom`: de `habilidades_custom`. */
export interface DoteHabilidadOtorgada {
    Id_habilidad: number;
    Habilidad: string;
    Id_extra: number | null;
    Extra: string | null;
    Extra_comodin?: Comodin | null;
    Rangos: number;
    Custom: boolean;
}

/**
 * Las armas y grupos de armas con los que la dote da competencia (MJ cap. 5). El arma «Elegir» (`Arma_comodin`
 * «elegir») es la que se elige como extra de la dote (Competencia con arma marcial o exótica).
 */
export interface DoteCompetenciasOtorgadas {
    Armas: { Id: number; Nombre: string; Arma_comodin?: Comodin | null; }[];
    Grupos_arma: { Id: number; Nombre: string; }[];
    /** Las armaduras y los escudos (API 1.103.0): la «Elegir» (`Armadura_comodin`) es la que se elige como extra. */
    Armaduras?: { Id: number; Nombre: string; Armadura_comodin?: Comodin | null; }[];
    Grupos_armadura?: { Id: number; Nombre: string; }[];
}

/**
 * Lo que suma la dote, por clave (`Pg_a_n`, `Pg_a`, `Fuerza`…). `Pg_por_dg_divisor` (reglas épicas, tanda 2): da
 * ⌊DG ÷ esto⌋ PG (Chakra del corazón abierto, 2); 0 si no.
 */
export interface DoteModificadores {
    [key: string]: number | string | boolean | null | undefined;
    /**
     * La reducción del daño que da cada vez que se tiene («3/-»; Piel gruesa) o `null` (tanda 8a de las reglas épicas).
     * Es texto, no un número.
     */
    Reduccion_dano?: string | null;
    /** Su RD se suma a la de los rasgos de clase en vez de quedarse con la mejor (Piel gruesa). */
    Rd_se_apila?: boolean;
    /**
     * La categoría de armadura más ligera con la que deja de sumar lo que da a la velocidad (tanda 8b de las reglas
     * épicas): 0, siempre suma; 1, ligera; 2, intermedia; 3, pesada (Velocidad épica).
     */
    Pierde_armadura?: number;
    /** Los puntos de poder adicionales que da a la reserva (*Talento innato*, 2). */
    Puntos_poder?: number;
    /** Cuántos más da cada vez que se toma que la anterior (*Talento psiónico*, 1: 2, 3, 4…). */
    Puntos_poder_crece?: number;
    /** Los que da por cada dote del tipo `Puntos_poder_id_tipo_dote` que tenga, ella incluida (*Mente deformada*, 1). */
    Puntos_poder_por_dote?: number;
    Puntos_poder_id_tipo_dote?: number;
}

/**
 * Los grados que suma la dote, por cada vez que se tiene, al total de un especial que se suma entre clases (Ataque furtivo
 * mejorado: +1 al Ataque furtivo; tanda 8a de las reglas épicas). Sola no da el especial.
 */
export interface DoteGradoEspecial {
    Id_especial: number;
    Especial: string;
    Cantidad: number;
}

export interface DotePrerrequisitos {
    [key: string]: PrerrequisitoItem[];
}

/** `Conjuro_elegido` de la dote (tanda 8h, E3). */
export interface DoteConjuroElegido {
    Tipo: 'arcano' | 'divino' | null;
    Nivel_maximo: number | null;
    /** El componente material más caro que admite, en po (Conjuro de familiar, 1); `null`, sin tope (E3 del máster). */
    Coste_material_maximo: number | null;
    /** Si no admite un conjuro que cueste PX (Conjuro de familiar). */
    Sin_coste_px: boolean;
    /**
     * Si es uno que conoce el personaje (*Conjuro de familiar*) o, sin ella, uno que puede lanzar: también los de la lista de
     * una clase suya que prepara de toda su lista y de sus dominios, al nivel que lanza (E6 de las correcciones del máster
     * a la 8i; caché `dotes` 30).
     */
    Conocido: boolean;
    /** Vale cualquiera de `Conjuros`, aunque no lo pueda lanzar (*Marca del dragón aberrante*; API 1.79.0). */
    Sin_lanzarlo?: boolean;
    Conjuros: { Id: number; Nombre: string; }[];
}

export interface Dote {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Beneficio: string;
    Normal: string;
    Especial: string;
    Manual: ManualReferencia;
    Tipos: DoteTipo[];
    Repetible: number;
    Repetible_distinto_extra: number;
    Repetible_comb: number;
    /** Las veces que se puede tomar como mucho (Ocultarse, cinco; caché `dotes` 26, tanda 8d); `null` o sin él, sin tope. */
    Repetible_maximo?: number | null;
    Comp_arma: number;
    Oficial: boolean;
    /**
     * Da un espacio de conjuro más en la clase elegida, del nivel más bajo de la clase hasta uno más que el más alto que lanza en ella (`nivelMasAltoQueLanza`)
     * (Capacidad de conjuros mejorada, Guía del DM, pág. 209; reglas épicas, tanda 4). Su nivel, en `Contexto.Nivel_espacio_conjuro`.
     */
    Espacio_conjuro_adicional?: boolean;
    /** Los conjuros conocidos de más en la clase elegida (Conocimiento de conjuros: 2; reglas épicas, tanda 4). 0 en casi todas. */
    Conjuros_conocidos_adicionales?: number;
    /**
     * La resistencia contra la energía elegida como extra, cada vez que se tiene (Resistencia a la energía: 10; caché `dotes`
     * 28, tanda 8g). 0 en casi todas.
     */
    Resistencia_energia?: number;
    /**
     * Lo que restringe el conjuro que se elige como extra (`Extra_conjuro`; caché `dotes` 29, tanda 8h, E3): su tipo
     * (`arcano`/`divino`), su nivel más alto en la lista de una clase de ese tipo y la lista cerrada (vacía, cualquiera).
     * *Conjuro de familiar*, arcano de nivel 8 o menos; *Emanación permanente*, su lista.
     */
    Conjuro_elegido?: DoteConjuroElegido;
    Extras_soportados: DoteExtrasSoportados;
    Extras_disponibles: DoteExtrasDisponibles;
    Extras_de_todo_el_catalogo: DoteExtrasDeTodoElCatalogo;
    /**
     * Los tipos de arma que admite su extra de arma cuando se elige de todo el catálogo (caché `dotes` 33, tanda 8s):
     * *Competencia con arma marcial*, «Marcial»; *Competencia con arma exótica*, «Exótica». Sin ninguno, cualquier arma.
     * Un arma cuenta como su tipo, su `Tipo_arma_alternativo` y los de sus equivalentes (`armaDeLosTipos`).
     */
    Tipos_arma_del_extra?: { Id: number; Nombre: string; }[];
    /**
     * Si su arma, elegida de todo el catálogo, ha de ser una con la que se ataca a distancia (`atacaADistancia`: las armas a
     * distancia y las arrojadizas; *Desarmar a distancia*; caché `dotes` 35, tanda 8v).
     */
    Extra_arma_a_distancia?: boolean;
    Modificadores: DoteModificadores;
    /** La API siempre la da (tanda 8a de las reglas épicas); los borradores de la web, no. */
    Grados_especial?: DoteGradoEspecial[];
    /** La API siempre la da; los borradores de dotes que monta la propia web (creación, ficha) no la llevan. */
    Habilidades_otorgadas?: DoteHabilidadOtorgada[];
    /** Las que hace de clase (Educación, los iniciados…), o `null`; los borradores de la web no la llevan. */
    Habilidades_de_clase?: DoteHabilidadesDeClase | null;
    /** Los conjuros que añade a la lista de una clase (los iniciados), o `null`; los borradores de la web no la llevan. */
    Conjuros_de_lista?: DoteConjurosDeLista | null;
    /** La API siempre la da (desde la auditoría de las reglas del 2026-10-26); los borradores de la web, no. */
    Competencias_otorgadas?: DoteCompetenciasOtorgadas;
    /** Las armas naturales que da (*Cola de dragón*; API 1.103.0): las tiene si no tenía tantas de ese tipo. */
    Armas_naturales?: ArmaNatural[];
    /** Magic of Incarnum: la esencia, el receptáculo, la capacidad, el chakra que abre… (`null` si no tiene). */
    Incarnum?: DoteIncarnum | null;
    /** Las dotes a las que sustituye en los prerrequisitos (Dureza azur cuenta como Dureza). */
    Cuenta_como?: { Id: number; Nombre: string; }[];
    /** Bonificadores a una salvación que solo cuentan en un caso (no se suman al total; la API siempre los da). */
    Salvaciones_condicionales?: DoteSalvacionCondicional[];
    /**
     * Los trucos de más que puede aprender la criatura que la tiene, cada vez que la tenga (Truco adicional, 3; *El aventurero
     * completo*, pág. 102): el límite de los enseñados es 3 × Int más la suma de las de sus dotes. 0 si no da trucos.
     */
    Trucos_extra?: number;
    /**
     * La Inteligencia con la que cuenta para los trucos una mascota sin Inteligencia de ese `Tipo` si su amo tiene la dote
     * (Entrenador de sabandijas: una sabandija, como Int 1; *Drow of the Underdark*, pág. 53; contrato: catalogos.md,
     * `Inteligencia_para_trucos`). `null` en las demás.
     */
    Inteligencia_para_trucos?: { Inteligencia: number; Tipo: { Id: number; Nombre: string; }; } | null;
    /**
     * Lo que suma al nivel efectivo de la mascota de su amo, sin pasar de su nivel de personaje si `Hasta_nivel_personaje`
     * (*Vínculo natural*: +3 al del compañero, *El aventurero completo*, pág. 112; contrato: catalogos.md,
     * `Mascota_nivel_efectivo`). `[]` en las demás.
     */
    Mascota_nivel_efectivo?: DoteMascotaNivelEfectivo[];
    Prerrequisitos: DotePrerrequisitos;
    /** Lo que pide elegir cada extra (caché `dotes` 37, tanda 11); sin el campo, nada. */
    Prerrequisitos_por_extra?: { Id_extra: number; Prerrequisitos: RequisitosDeExtra; }[];
    /** Las aptitudes sortílegas que da (caché `dotes` 40); sin el campo, ninguna. */
    Sortilegas?: DoteSortilega[];
    /** El tipo de criatura que tiene quien la toma (Forjado por dragones; caché `dotes` 41); sin el campo, el suyo. */
    Tipo_criatura?: { Id: number; Nombre: string; };
    /** Los subtipos que da o quita (caché `dotes` 41); sin el campo, ninguno. */
    Subtipos?: DoteSubtipo[];
    /** Lo que suma con el modificador de una característica (caché `dotes` 42); sin el campo, nada. */
    Modificadores_de_caracteristica?: import('./modificador-de-caracteristica').ModificadorDeCaracteristica[];
}

/** Una aptitud sortílega que da una dote (Intuitivo, Linaje celestial). */
export interface DoteSortilega {
    /** `null`: el conjuro que se elige con la dote. */
    Conjuro: { Id: number; Nombre: string; } | null;
    Nivel_lanzador: number | string;
    Usos_diarios: string;
    /** Los usos que tiene quien además tiene esa dote. */
    Mejora: { Dote: { Id: number; Nombre: string; }; Usos_diarios: string; } | null;
}

/** Una fila de `Mascota_nivel_efectivo` de una dote. */
export interface DoteMascotaNivelEfectivo {
    Mascota: 'companero' | 'familiar' | 'montura';
    Suma: number;
    Hasta_nivel_personaje: boolean;
}

/** Un bonificador a una salvación con su condición (Cuerpo fortalecido por el incarnum: +4 a Fortaleza contra el daño masivo). */
export interface DoteSalvacionCondicional {
    /** 1 Fortaleza, 2 Reflejos, 3 Voluntad. */
    Id_salvacion: number;
    Salvacion: string;
    Cantidad: number;
    Condicion: string;
}
