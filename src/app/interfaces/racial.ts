import { ModificadorDeCaracteristica } from './modificador-de-caracteristica';
import { RcFormulaDato } from "./resistencia-conjuros";
import { PrerrequisitoItem } from "./prerrequisito";
import { Conjuro } from "./conjuro";
import { EsenciaRasgo, RacialMoldeado } from "./incarnum";
import { CifraFichaObjetivo, EquipoTipoBonificador } from "./equipo";
import { EfectoEnergia, ResistenciaEnergiaDato } from "./resistencia-energia";
import { LineaDeSangreRasgo } from "./linea-de-sangre";

export interface RacialReferencia {
    id?: number | null;
    nombre: string;
    origen?: string;
}

export interface RacialDoteRef {
    Id_dote: number;
    Dote: string;
    Id_extra: number;
    Extra: string;
    /** Si quien ya la tiene elige otra cuyos prerrequisitos cumpla (las líneas de sangre). */
    Otra_si_la_tiene?: boolean;
}

export interface RacialHabilidades {
    Base: Record<string, any>[];
    Custom: Record<string, any>[];
}

export interface RacialSortilega {
    Conjuro: Conjuro;
    Nivel_lanzador: string;
    Usos_diarios: string;
}

export interface RacialAtaque {
    Descripcion: string;
}

export interface RacialPrerrequisitosFlags {
    raza: boolean;
    caracteristica_minima: boolean;
}

export interface RacialPrerrequisitos {
    raza: PrerrequisitoItem[];
    caracteristica: PrerrequisitoItem[];
}

/** Una velocidad que da la progresión de un rasgo: al menos esos pies o, con `Se_suma`, tantos más de los que tiene. */
export interface RacialProgresionVelocidad {
    Tipo: 'Correr' | 'Nadar' | 'Volar' | 'Trepar' | 'Excavar';
    Pies: number;
    Maniobrabilidad: { Id: number; Nombre: string; } | null;
    Se_suma?: boolean;
    /** Los pies son los de su velocidad terrestre (las alas del discípulo del dragón); `Pies`, 0. */
    Como_terrestre?: boolean;
    /** Los que suma a quien ya tiene esa velocidad, en vez de darle la suya. */
    Pies_si_la_tiene?: number;
}

/**
 * Lo que un rasgo racial da o cambia al llegar a N DG (Medida dg) o a nivel N de personaje (
ivel), desde ahí y
 * para siempre (RacialProgresion del contrato, docs/publica/endpoints/catalogos.md). La aplica
 * services/utils/racial-progresion.ts, con la misma regla que la ficha de la API.
 */
export interface RacialProgresion {
    /** `linea`: el nivel de su línea de sangre (`utils/lineas-de-sangre.ts`). */
    Medida: 'dg' | 'nivel' | 'linea';
    Desde: number;
    /** El rasgo que gana, completo (sin progresión propia). */
    Gana: RacialDetalle | null;
    /** El rasgo que deja de tener. */
    Sustituye: { Id: number; Nombre: string; } | null;
    /** Una dote adicional de ese tipo, a elegir. */
    Tipo_dote: { Id: number; Nombre: string; } | null;
    Velocidad: RacialProgresionVelocidad | null;
    /** La cifra del propio rasgo desde ahí (el daño del aliento). */
    Valor: string | null;
    /**
     * Una elección más del grupo opcional de rasgos de su raza con ese número (`Opcional`), distinta de los que ya tiene:
     * el segundo sigilo de poder del iluminiano a 2.º nivel. `null` si no.
     */
    Elige_opcional: number | null;
    /**
     * Las filas de un mismo momento con el mismo número son una elección: gana solo el rasgo que elige. `null` (o sin él),
     * lo gana siempre.
     */
    Alternativa?: number | null;
    /** Cuándo puede elegir esa opción, en texto (la decide la mesa). */
    Condicion?: string | null;
    /** La frase para el jugador: «A los 6 DG: gana Visión en la oscuridad 60' en lugar de Visión en la oscuridad 30'.» */
    Frase: string;
}

/** Contra qué criaturas cuenta un bonificador condicional: un tipo de criatura, un subtipo o una raza. */
export interface RacialBonificadorContra {
    Catalogo: 'tipo_criatura' | 'subtipo' | 'raza';
    Id: number;
    Nombre: string;
}

/**
 * Lo que un rasgo racial suma solo en un caso (`Bonificadores_condicionales` del contrato,
 * `docs/publica/endpoints/catalogos.md`): el +1 al ataque del enano contra orcos y trasgoides, la esquiva +4 a la CA
 * contra gigantes. La creación y la ficha lo enseñan aparte y no lo suman. Uno sin condición (`Condicion` `null`, solo a
 * la CA: la esquiva +4 del svirfneblin contra todas las criaturas) cuenta siempre y se suma a la CA con su tipo; uno de
 * siempre con `Caracteristica` (a las pruebas de una característica: el sigilo de poder del iluminiano), a las
 * habilidades de esa característica; uno de siempre al nivel de lanzador (krau, con `Tope_dg`), al de cada clase que lanza.
 */
export interface RacialBonificadorCondicional {
    /** A qué se aplica, con qué cifra de la ficha es (`Cifra_ficha`: `ca`, `nivel_lanzador`…; `null` los demás). */
    Objetivo: { Id: number; Nombre: string; Cifra_ficha: CifraFichaObjetivo | null; };
    /**
     * El tipo, en la única forma del contrato (`EquipoTipoBonificador`): `Apila`, para sumar los de siempre;
     * `Cuenta_toque` y `Cuenta_desprevenido` (Manual del jugador, pág. 136); `Campo_ficha`, la cifra de la ficha que es
     * (la armadura natural, el desvío…), para apilarlo con la de la raza.
     */
    Tipo_bonificador: EquipoTipoBonificador;
    /** Distinta de 0; negativa, un penalizador. */
    Cantidad: number;
    /** El caso en que cuenta, en texto: «Contra orcos y trasgoides»; `null`, cuenta siempre. */
    Condicion: string | null;
    /** Si es contra unas criaturas, cuáles (el texto puede acotarlo más). */
    Contra: RacialBonificadorContra[];
    /** La de las pruebas de característica y habilidades (el sigilo de poder: Fuerza); `null` con los demás objetivos. */
    Caracteristica: { Id: number; Nombre: string; } | null;
    /** Si la cantidad sigue la cifra del rasgo (`Valor` que le da su progresión: el sigilo, +2 desde nivel 2). */
    Cantidad_del_valor: boolean;
    /** Si no pasa de los DG del personaje (krau, al nivel de lanzador: *Races of Destiny*, pág. 54). */
    Tope_dg: boolean;
    /** «Ataque +1 (racial) contra orcos y trasgoides». */
    Frase: string;
}

export interface RacialDetalle {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Oficial: boolean;
    Origen?: string;
    Opcional?: number;
    /**
     * En los rasgos de una raza: lo que sube su ajuste de nivel si se elige (caché `razas` 53, tanda 8y: las aptitudes con
     * asterisco del fey'ri, +1). Sin el campo, 0.
     */
    Ajuste_nivel?: number;
    /**
     * Su energía es la de la resistencia a la energía de otro de sus rasgos (caché `razas` 53, tanda 8y: el rayo de la
     * aptitud psíquica de la dromita, la de su quitina; `energiaElegidaDeLosRaciales`).
     */
    Energia_elegida?: boolean;
    /** En la ficha de la API, con `Energia_elegida`: la energía ya resuelta (`null`, ninguna o varias). */
    Energia?: { Id: number; Nombre: string; } | null;
    /** La reducción del daño que da («10/mágica», la aptitud demoníaca del fey'ri; E4 de la revisión del máster de la 8y). */
    Reduccion_dano?: string | null;
    /** La resistencia a conjuros que da («15 + niveles de otras clases», la pixi de su clase de monstruo; caché `razas` 55). */
    Resistencia_conjuros?: string | null;
    /** La resistencia a conjuros como dato (API 1.81.0); el texto es su descripción. */
    Rc_formulas?: RcFormulaDato[];
    /** Si el rasgo es una línea de sangre, cuál (`docs/publica/LINEAS_DE_SANGRE_FRONT.md`). */
    Linea_de_sangre?: LineaDeSangreRasgo | null;
    /** La armadura natural que se suma a la que ya tiene. Sin el campo, 0. */
    Armadura_natural?: number;
    Dotes: RacialDoteRef[];
    Habilidades: RacialHabilidades;
    /**
     * Las habilidades de «solo entrenada» que deja usar sin rangos (el Saber racial del rilkan, *Magic of Incarnum*,
     * pág. 12); `[]` si ninguna (o en datos de antes).
     */
    Habilidades_sin_entrenar?: { Id: number; Nombre: string; }[];
    Caracteristicas: Record<string, any>[];
    Salvaciones: Record<string, any>[];
    Sortilegas: RacialSortilega[];
    Ataques: RacialAtaque[];
    /** Magic of Incarnum: la esencia que da a la reserva y si es receptáculo (`null` si nada). */
    Esencia?: EsenciaRasgo | null;
    /** Magic of Incarnum: si moldea crisoles como una clase (el dragón de incarnum, el gigante totémico), cómo; `null` si no. */
    Moldeado?: RacialMoldeado | null;
    /** La característica de la CD de la aptitud (10 + ½ DG raciales + su modificador); `null` si no tiene. */
    Caracteristica_cd?: { Id: number; Nombre: string; } | null;
    /** Si esa CD cuenta todos los DG del personaje y no solo los raciales (el aliento del aspecto dracónico del corazón). */
    Cd_dg_totales?: boolean;
    /** Lo que se suma además a esa CD: el bonificador racial de su texto (el veneno del diablillo, +2); 0 si no lleva. */
    Cd_bonificador?: number;
    /** Los puntos de poder adicionales que da a la reserva (*naturalmente psiónico*); 0, ninguno. */
    Puntos_poder?: number;
    /** Los que da por cada nivel de personaje (el kalashtar, 1); 0, ninguno. */
    Puntos_poder_por_nivel?: number;
    /** En una raza por edades: su cifra a esa edad («4d10»), si la edad la cambia. */
    Valor?: string | null;
    /** En una raza resuelta a una edad: la categoría en la que se ganó. */
    Categoria_edad?: { Id: number; Nombre: string; } | null;
    /** En la ficha: la CD ya calculada por la API, si tiene `Caracteristica_cd`. */
    Cd?: number | null;
    /** En la ficha: lo que suman sus dotes a esa `Cd`, ya contado (Soltura con una aptitud, +2; API 1.88.0). Sin ninguna, no viene. */
    Cd_dotes?: { Dote: string; Bonificador: number; }[];
    Prerrequisitos_flags: RacialPrerrequisitosFlags;
    Prerrequisitos: RacialPrerrequisitos;
    /** Lo que da o cambia al llegar a N DG o a nivel N; `[]` si nada (o en datos de antes). */
    Progresion?: RacialProgresion[];
    /** Lo que suma solo en un caso, aparte; `[]` si nada (o en datos de antes). */
    Bonificadores_condicionales?: RacialBonificadorCondicional[];
    /**
     * Las razas y los tipos como los que cuenta quien tiene el rasgo para lo que depende de la raza (la sangre élfica del
     * semielfo: elfo); `[]` si nada (o en datos de antes). Los cuenta la identidad de los prerrequisitos.
     */
    Cuenta_como?: RacialCuentaComo[];
    /**
     * Es un ataque especial de la raza (el aliento, la explosión mental del azotamentes): lo que elige Soltura con una
     * aptitud y lo que cuenta `ataque_especial` (B8 (5)). Sin dato (cachés de antes), no.
     */
    Ataque_especial?: boolean;
    /**
     * Las resistencias a la energía que da el rasgo (cachés `razas` 52, `monstruos` 38 y `plantillas` 33, tanda 8w): las de
     * `Se_suma` se suman a las demás (la quitina de la dromita); las otras cuentan como las de la raza, la más alta. `[]` si
     * ninguna (o en datos de antes).
     */
    Resistencias_energia?: ResistenciaEnergiaDato[];
    /**
     * Las energías a las que hace vulnerable (+50 % del daño) e inmune el rasgo (cachés `razas` 54, `monstruos` 40 y
     * `plantillas` 34; tanda 8z, `EfectosEnergia`). Sin el campo, ninguna.
     */
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
    /** Lo da una aptitud de clase del personaje (`identidad-ganada.ts`; ficha de la API 1.83.0): no se guarda con él. */
    De_aptitud?: boolean;
    /** Con `De_aptitud`, el nivel que tiene en la clase que lo da: el de lanzador de sus sortílegas. */
    Nivel_de_su_clase?: number;
    /** Lo que suma con el modificador de una característica (caché `raciales` 5). Sin el campo, nada. */
    Modificadores_de_caracteristica?: ModificadorDeCaracteristica[];
    /** De qué sentido es (visión en la oscuridad, sentido ciego…) y hasta dónde llega, en pies. */
    Sentido?: { Id: number; Nombre: string; };
    Alcance_pies?: number;
    /** Su alcance antes de que lo mejoraran las aptitudes de sus clases (`sentidos.ts`). */
    Alcance_sin_mejorar?: number;
    /** Marcas de `identidad-ganada.ts` para `sentidos.ts`: los pies que añade si ya se tenía y los que le añade otra aptitud. */
    Pies_si_lo_tiene?: number;
    Pies_de_mas?: number;
    /** El rasgo que da la aptitud en lugar de este a quien ya tenía ese sentido. */
    Si_lo_tiene?: RacialDetalle;
    /** La CD de sus sortílegas, si no es la general: la característica y la fórmula en lugar de 10 + el nivel del conjuro. */
    Caracteristica_sortilegas?: { Id: number; Nombre: string; };
    Cd_sortilegas?: string;
}

/** Una raza o un tipo de criatura como el que cuenta quien tiene un rasgo («cuenta como»). */
export interface RacialCuentaComo {
    Catalogo: 'raza' | 'tipo_criatura';
    Id: number;
    Nombre: string;
    /** Los subtipos de esa raza, si tiene: también cuentan (API 1.85.0). */
    Subtipos?: { Id: number; Nombre: string; }[];
}
