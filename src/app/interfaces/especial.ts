import { ArmaNatural, ArmaNaturalCreate } from "./arma-natural";
import { Comodin } from "./comodin";
import { Competencias } from "./genericas";
import { EsenciaRasgo } from "./incarnum";
import { ManualCitado } from "./manual";
import { PrerrequisitoItem } from "./prerrequisito";

export interface EspecialRefSimple {
    Id: number;
    Nombre: string;
}

export interface EspecialBonificadores {
    /** Lo que suma a una característica que elige quien la tiene («Característica +2»: 2); 0 si nada. API 1.32.0. */
    Caracteristica: number;
    Fuerza: number;
    Destreza: number;
    Constitucion: number;
    Inteligencia: number;
    Sabiduria: number;
    Carisma: number;
    CA: number;
    Armadura_natural: number;
    /** Las categorías de tamaño que suma para siempre (+1, una más grande, como *agrandar persona*); 0 sin cambio. */
    Tamano_pasos: number;
}

/**
 * Con qué actitud se puede elegir la aptitud (la senda esandy pide bueno): `[{ Id_actitud, Actitud, Opcional, Frase }]`;
 * las alternativas llevan el mismo `Opcional` (> 0).
 */
export interface EspecialPrerrequisitos {
    actitud_requerido: PrerrequisitoItem[];
    actitud_prohibido: PrerrequisitoItem[];
}

/** Una actitud de los prerrequisitos de un especial al guardarlo. */
export interface EspecialPrerrequisitoActitudMutation {
    id_actitud: number;
    opcional: number;
}

export interface EspecialFlagsExtra {
    No_aplica: boolean;
    Da_CA: boolean;
    Da_armadura_natural: boolean;
    Da_RD: boolean;
    Da_velocidad: boolean;
    /** La cifra del extra son PG de más (Ignorar castigo, «+12 PG»; tanda 8a de las reglas épicas). Sin dato, no. */
    Da_PG?: boolean;
}

/**
 * Cómo se suma el número del extra entre clases (tanda 8a de las reglas épicas): `Sumable`, de cada clase su grado (Ataque
 * furtivo del pícaro y del asesino); `Id_especial`, cuenta en el total de ese otro especial. Los dos a la vez, nunca.
 */
export interface EspecialGrado {
    Sumable: boolean;
    Id_especial: number | null;
    /**
     * Los grados de más que suma a la cifra de cada fila de la tabla que sustituye su nivel de sustitución (la Forma
     * salvaje menguada del druida mediano, 1: 3/día a 6.º sobre los 2/día del druida; caché `especiales` 15, tanda 8d).
     */
    Adicional: number;
}

/**
 * Con qué pierde lo que la aptitud suma a la CA (la cifra del extra con «Da CA», su CA y su característica) y a la
 * velocidad en tierra (la del extra con «Da velocidad»): la armadura y la carga más ligeras con las que lo pierde
 * (`pesos_armaduras`: 1 ligera, 2 intermedia, 3 pesada; `null`, nunca) y si lo pierde con escudo (las dos cifras desde
 * la API 1.32.0; MJ pág. 50). API 1.31.0, caché `especiales` 12; el monje, cualquier armadura, escudo y carga intermedia.
 */
export interface EspecialSePierde {
    Armadura: EspecialRefSimple | null;
    Escudo: boolean;
    Carga: EspecialRefSimple | null;
}

/**
 * Una aptitud de otra clase a la que quien tiene esta suma los niveles de las clases que se la dan (el discípulo del ojo,
 * al movimiento rápido del monje): la cifra sale de la tabla de `Clase` al nivel conjunto y, si no la tiene, la gana sin
 * su característica. Sin `Aun_sin_niveles`, solo si ya tiene niveles de `Clase`. API 1.32.0, cachés `especiales` 13 y
 * `clases` 40.
 */
export interface EspecialNivelesComoClase {
    Especial: EspecialRefSimple;
    Clase: EspecialRefSimple;
    Aun_sin_niveles: boolean;
}

/** `niveles_como_clase` al guardar un especial. */
export interface EspecialNivelesComoClaseMutation {
    id_especial: number;
    id_clase: number;
    aun_sin_niveles?: boolean;
}

/** `se_pierde` al guardar un especial: 0, nunca. */
export interface EspecialSePierdeMutation {
    id_armadura: number;
    escudo: boolean;
    id_carga: number;
}

/**
 * La aptitud cuyos prerrequisitos cumple otra sin sumarse (`Cumple_como`) y, si lo fija, el extra con el que la cumple
 * (`Extra`, tanda 11: *Reprender muertos vivientes*, como *Expulsar o reprender muertos vivientes* con *Energía negativa*).
 */
export interface CumpleComo {
    Id: number;
    Nombre: string;
    Extra?: { Id: number; Nombre: string; } | null;
}

/**
 * Lo que pide elegir un extra de una aptitud o de una dote (cachés `especiales` 27 y `dotes` 37, tanda 11: la energía
 * del clérigo, las aptitudes del hierofante), como los prerrequisitos de una dote: los del mismo `Opcional` mayor que 0
 * son alternativas. Cada uno con su `Frase`, que se enseña tal cual.
 */
export interface RequisitosDeExtra {
    nivel_de_clase: { Id_clase: number; Clase: string; Nivel: number; Opcional: number; Frase: string; }[];
    clase_especial: { Id_especial: number; Especial: string; Id_extra: number; Extra: string | null; Opcional: number; Frase: string; }[];
    /** Sin esa actitud y, con `Tambien_la_deidad`, que no la tenga tampoco su deidad. */
    actitud_prohibido: { Id_actitud: number; Actitud: string; Tambien_la_deidad: boolean; Opcional: number; Frase: string; }[];
}

export interface EspecialExtraRef {
    Id_extra: number;
    Extra: string;
    /** «cualquiera» (el extra 13) o «elegir» (el 110). */
    Extra_comodin?: Comodin | null;
    Orden: number;
    /** Se puede elegir otra vez aunque ya lo tenga (caché `especiales` 18; tanda 8h, E10): las categorías de Entrenamiento de especialista. */
    Repetible?: boolean;
    /** Las veces como mucho de un extra repetible (`null` o sin el campo, sin tope): Gran arcano, Alcance arcano dos veces (Q1 del máster). */
    Veces_maximas?: number | null;
    /**
     * La energía que es o da el extra (caché `especiales` 23, tanda 8y): el aire de la especialidad elemental, electricidad;
     * el terreno llameante, fuego. `null` o sin el campo, ninguna.
     */
    Energia?: { Id: number; Nombre: string; } | null;
    /**
     * El subtipo que da el extra a quien lo elige en la aptitud que lo nombra en `Subtipo_del_extra_de` (caché `especiales`
     * 24, tanda 8z): el fuego de la especialidad elemental, para la perfección elemental. `null` o sin el campo, ninguno.
     */
    Subtipo?: { Id: number; Nombre: string; } | null;
    /** Lo que pide elegirlo (caché `especiales` 27, tanda 11); sin el campo, nada. */
    Prerrequisitos?: RequisitosDeExtra | null;
}

export interface EspecialHabilidadRef {
    Id_habilidad: number;
    Habilidad: string;
    Id_extra: number;
    Extra: string;
    Extra_comodin?: Comodin | null;
    Rangos: number;
}

export interface EspecialClaseMutationCore {
    nombre: string;
    descripcion: string;
    extra: boolean;
    repetible: boolean;
    rep_mismo_extra: boolean;
    rep_comb: boolean;
    act_extra: boolean;
    caracteristica: number;
    id_caracteristica_ca: number;
    bonificadores: {
        fuerza: number;
        destreza: number;
        constitucion: number;
        inteligencia: number;
        sabiduria: number;
        carisma: number;
        ca: number;
        arm_nat: number;
        /** Opcional: sin él, el alta guarda 0 y la edición conserva el que tenía. */
        tamano_pasos?: number;
    };
    flags_extra: {
        no_aplica: boolean;
        da_ca: boolean;
        da_armadura_natural: boolean;
        da_rd: boolean;
        da_velocidad: boolean;
        /** Opcional (tanda 8a): sin él, el alta guarda `false` y la edición conserva el que tenía. */
        da_pg?: boolean;
    };
    /** Opcional (tanda 8a): `sumable` e `id_especial` a la vez dan 400. */
    grado?: { sumable: boolean; id_especial: number | null; adicional?: number; };
    /** Opcional (tanda 8e, desde el formulario en la 8f): la aptitud cuyos prerrequisitos cumple, sin sumarse; `null`,
     * ninguna; sin la clave, la edición conserva la que hay. */
    cumple_como?: number | null;
    /** Opcional (tanda 8l; formulario desde la 8m): el manual y la página que la describen (la página, desde 1 y solo con
     * manual); `null`, sin el dato; sin la clave, la edición conserva el que hay. */
    manual?: { id_manual: number; pagina?: number; } | null;
    /** Opcional (tanda 8a): su RD «/-» se suma a la de los rasgos de clase. */
    rd_se_apila?: boolean;
    /** Opcional (tanda 8y; formulario desde la 8z): la dote (de `Extra_energia`) con la que se eligen las energías que admiten
     * sus extras (la Especialidad elemental, con *Sustitución de energía*); `null`, ninguna; sin la clave, la edición
     * conserva la que hay. */
    energia_de_la_dote?: number | null;
    /** Opcional (tanda 8y; formulario desde la 8z): la aptitud cuyos extras ya elegidos no repite (la familiaridad con el
     * terreno planaria); `null`, ninguna; sin la clave, la edición conserva la que hay. */
    extras_compartidos_con?: number | null;
    /** Opcional (tanda 8z; formulario desde la 9): la aptitud cuyo extra elegido da el subtipo (la perfección elemental, el
     * de su especialidad elemental); `null`, ninguna; sin la clave, la edición conserva la que hay. */
    subtipo_del_extra_de?: number | null;
    /** Opcional (tanda 8z; formulario desde la 9): las aptitudes entre cuyos extras ya elegidos elige (la familiaridad con
     * el terreno mejorada); `[]`, ninguna; sin la clave, la edición conserva las que hay. */
    extras_de?: number[];
    /** Opcional (tanda 8z; formulario desde la 9): cada cuántos niveles de su clase puede elegir el mismo extra una vez más
     * (1-40; pide `rep_mismo_extra`); `null`, sin tope; sin la clave, la edición conserva el que hay. */
    repite_mismo_extra_cada_niveles?: number | null;
    /** Opcional (tanda 9): el bonificador que da con cada extra elegido (1-20; la familiaridad con el terreno, +1); con
     * `extras_de`, lo que suma cada vez al de ese extra. `null`, ninguno; sin la clave, la edición conserva el que hay. */
    bonificador_por_extra?: number | null;
    /** Con qué pierde lo que suma a la CA y a la velocidad (API 1.31.0). */
    se_pierde?: EspecialSePierdeMutation;
    /** El tipo de bonificador de lo que suma a la CA y a la velocidad (API 1.32.0); `null`, sin tipo; sin la clave, la
     * edición conserva el que tenía. */
    id_tipo_bonificador?: number | null;
    id_subtipo: number;
    oficial: boolean;
    /** Lo que da en la creación del personaje: una dote adicional, un familiar, un compañero animal o una elección de
     * enemigo predilecto. */
    otorga_dote: boolean;
    otorga_familiar: boolean;
    otorga_companero: boolean;
    /** Da una montura (tanda 8j, API 1.55.0). */
    otorga_montura: boolean;
    otorga_enemigo_predilecto: boolean;
}

export interface EspecialClaseMutationExtra {
    id_extra: number;
    orden: number;
    /** Tanda 8h (E10): se puede elegir otra vez. Sin la clave, la edición conserva lo que tenía. */
    repetible?: boolean;
    /** Las veces como mucho de un repetible (`null`, sin tope; Q1 del máster). Sin la clave, la edición conserva el que tenía. */
    veces_maximas?: number | null;
    /** La energía que da el extra (tanda 8y; formulario desde la 8z): el id de su tipo de daño; `null`, ninguna. Sin la clave,
     * la edición conserva la que tenía. */
    id_energia?: number | null;
    /** El subtipo que da el extra (tanda 8z; formulario desde la 9): su id; `null`, ninguno. Sin la clave, la edición
     * conserva el que tenía. */
    id_subtipo?: number | null;
}

export interface EspecialClaseMutationHabilidad {
    id_habilidad: number;
    id_extra: number;
    rangos: number;
}

export interface EspecialClaseMutationRequest {
    especial: EspecialClaseMutationCore;
    extras?: EspecialClaseMutationExtra[];
    habilidades?: EspecialClaseMutationHabilidad[];
    /**
     * Las armas naturales que da (`especial_armas_naturales`: el golpetazo de las clases de monstruo); sin el campo, la
     * edición conserva las que tenía. Sin `dano`, el de su extra en cada nivel.
     */
    armas_naturales?: ArmaNaturalCreate[];
    /** Las aptitudes de otra clase a las que suma sus niveles (API 1.32.0); sin el campo, la edición conserva las que
     * tenía. */
    niveles_como_clase?: EspecialNivelesComoClaseMutation[];
    /**
     * La lista cerrada de la dote que da (`otorga_dote`; tanda 8g, en el formulario desde la 8h): `id_extra` 0, cualquiera de
     * sus extras. Sin el campo, la edición conserva la que tenía.
     */
    dotes_lista?: { id_dote: number; id_extra: number; excluida?: boolean; }[];
    /** Lo que suma a sus habilidades cada extra elegido (tanda 8g; bonificador de 1 a 20). Sin el campo, se conserva. */
    habilidades_por_extra?: { id_extra: number; id_habilidad: number; bonificador: number; }[];
    /**
     * Las competencias que da (ids; `armaduras`, también escudos; tanda 8s, E5). Si viene, reemplaza las que tenía (una
     * lista que no viene, vacía); sin el campo, la edición las conserva.
     */
    competencias?: { armas: number[]; armaduras: number[]; gruposArma: number[]; gruposArmadura: number[]; };
    /** Opcional: si viene, reemplaza los dos tipos (el que no viene, vacío); sin él, la edición conserva los que tenía. */
    prerrequisitos?: {
        actitud_requerido: EspecialPrerrequisitoActitudMutation[];
        actitud_prohibido: EspecialPrerrequisitoActitudMutation[];
    };
}

export interface EspecialClaseMutationApiResponse {
    message?: string;
    idEspecial?: number;
    id_especial?: number;
    especial?: EspecialClaseDetalle;
}

export interface EspecialClaseMutationResponse {
    message: string;
    idEspecial: number;
    especial: EspecialClaseDetalle;
}

export interface EspecialClaseDetalle {
    Id: number;
    Nombre: string;
    Descripcion: string;
    /**
     * El manual en el que viene y su página (cachés `especiales` 20 y `clases` 56, tanda 8l, API 1.57.0): con él se cita la
     * aptitud que da la mascota. `null`, sin manual; sin dato (cachés de antes), tampoco.
     */
    Manual?: ManualCitado | null;
    Oficial?: boolean;
    Extra: boolean;
    Repetible: boolean;
    Repite_mismo_extra: boolean;
    Repite_combinacion: boolean;
    Activa_extra: boolean;
    /** Da una dote adicional en la creación (la «Dote adicional» del guerrero); el tipo de dote es el extra del nivel. */
    Otorga_dote: boolean;
    /** Da un familiar en la creación («Convocar a un familiar» del hechicero y del mago). */
    Otorga_familiar: boolean;
    /** Da un compañero animal en la creación (el del druida y el del explorador). */
    Otorga_companero: boolean;
    /** Da una montura (la montura especial del paladín, el siervo infernal del guardia negro; tanda 8i, API 1.54.0). */
    Otorga_montura?: boolean;
    /** Deja elegir un enemigo predilecto (el del explorador y los de sus niveles de sustitución; no los de enemigo fijo).
     * API 1.26.0; antes, la web lo deducía del nombre. */
    Otorga_enemigo_predilecto: boolean;
    /**
     * Con `Otorga_enemigo_predilecto`, los enemigos de su lista propia (los exploradores elfo, gnomo y kóbold; cachés
     * `especiales` 11 y `clases` 38): quien la tiene elige también los de `Solo_con_aptitud`, y cada incremento contra uno
     * de ellos sube `Paso` en vez de +2 (`utils/enemigos-predilectos.ts`). Sin dato, ninguno.
     */
    Enemigos_predilectos?: Array<{ Id: number; Nombre: string; Paso: number; Solo_con_aptitud: boolean; }>;
    /** La característica que suma a la CA (`id_c_ca`: la Sabiduría del bonificador a la CA del monje). */
    Caracteristica: EspecialRefSimple;
    Bonificadores: EspecialBonificadores;
    Flags_extra: EspecialFlagsExtra;
    /** Sin dato (cachés de antes), ni se suma ni cuenta en otro. */
    Grado?: EspecialGrado;
    /**
     * La aptitud cuyos prerrequisitos cumple, sin sumarse con ella (caché `especiales` 16, tanda 8e, H3 de la revisión del
     * máster): la *Imposición de manos (paladín caído)* cumple los que piden *Imposición de manos*. `null` o sin dato, ninguna.
     */
    Cumple_como?: CumpleComo | null;
    /** Su RD «/-» se suma a la de los rasgos de clase en vez de quedarse con la mejor (tanda 8a). Sin dato, no. */
    Rd_se_apila?: boolean;
    /**
     * La dote con la que se elige la energía de su extra (caché `especiales` 23, tanda 8y): la especialidad elemental del
     * erudito solo ofrece los elementos de las energías que eligió con *Sustitución de energía*. `null`, ninguna.
     */
    Energia_de_la_dote?: { Id: number; Nombre: string; } | null;
    /**
     * La aptitud cuyos extras ya elegidos no se ofrecen (caché `especiales` 23, tanda 8y): la familiaridad con el terreno
     * planario no repite un terreno de la familiaridad con el terreno. `null`, ninguna.
     */
    Extras_compartidos_con?: { Id: number; Nombre: string; } | null;
    /**
     * Las aptitudes de cuyos extras ya elegidos sale el suyo (caché `especiales` 24, tanda 8z): la familiaridad con el
     * terreno mejorada solo elige un terreno que ya tenga con la familiaridad con el terreno o la planaria. Vacío, ninguna.
     */
    Extras_de?: { Id: number; Nombre: string; }[];
    /**
     * Cada cuántos niveles de su clase puede elegir el mismo extra una vez más (tanda 8z): con 10, una elección entre el
     * 11.º y el 20.º lo lleva como mucho a una vez, entre el 21.º y el 30.º a dos (`topeDelMismoExtraAlNivel`). `null`, sin tope.
     */
    Repite_mismo_extra_cada_niveles?: number | null;
    /**
     * Su extra es una sola elección por personaje (caché `especiales` 27, tanda 11, C2 de la revisión del máster): la de
     * otra clase, o una que cumple como ella con su extra (`Cumple_como`), lleva el mismo. La energía de la conversión
     * espontánea y de la expulsión del clérigo. Sin dato, no.
     */
    Una_eleccion?: boolean;
    /**
     * Lo que la web no puede comprobar al reciclar su extra (caché `especiales` 27, tanda 11, E5): se enseña al
     * reciclarlo y no bloquea («Solo si su dios lo permite…»). `null` o sin dato, nada.
     */
    Aviso_al_reciclar?: string | null;
    /**
     * La aptitud cuyo extra elegido da el subtipo (`Extras[].Subtipo`; caché `especiales` 24, tanda 8z): la perfección
     * elemental del erudito toma el de su especialidad elemental (*El arcano completo*, pág. 40). `null`, ninguna.
     */
    Subtipo_del_extra_de?: { Id: number; Nombre: string; } | null;
    /**
     * El bonificador que da con cada extra elegido (caché `especiales` 25, tanda 9): la familiaridad con el terreno, +1 con
     * cada terreno; con `Extras_de`, lo que suma cada vez al de ese extra (la mejorada, +1). `null`, ninguno.
     */
    Bonificador_por_extra?: number | null;
    /** Con qué pierde lo que suma a la CA y a la velocidad; sin dato (cachés de antes), nunca. */
    Se_pierde?: EspecialSePierde;
    /**
     * El tipo de bonificador de lo que suma a la CA y a la velocidad (API 1.32.0); `null`, sin tipo. De dos del mismo
     * tipo que no se apila, cuenta el mayor (el movimiento rápido del monje y el del puño sagrado, de mejora).
     */
    Tipo_bonificador?: EspecialRefSimple | null;
    /** Las aptitudes de otra clase a las que suma sus niveles (API 1.32.0); sin dato, ninguna. */
    Niveles_como_clase?: EspecialNivelesComoClase[];
    Subtipo: EspecialRefSimple;
    Extras: EspecialExtraRef[];
    Habilidades: EspecialHabilidadRef[];
    /**
     * Las armas naturales que da a quien la tiene (`Armas_naturales` de `GET /clases/habilidades/{id}` y de la caché
     * `Especiales` 8): las tiene si no tenía tantas de ese tipo; sin `Dano`, el del extra de cada nivel.
     */
    Armas_naturales?: ArmaNatural[];
    Prerrequisitos: EspecialPrerrequisitos;
    /** Magic of Incarnum: la esencia que da a la reserva y si es receptáculo (`null` si nada). */
    Esencia?: EsenciaRasgo | null;
    /**
     * Con `Otorga_dote`, la lista cerrada de dotes que deja elegir (caché `especiales` 17, tanda 8g, dictamen B): la dote
     * adicional del ronin y la del mago elfo. Se elige una de ellas cuyos prerrequisitos cumpla; `Id_extra` 0, con el extra
     * que se elija. Sin dato o vacía, la del tipo del extra del nivel (como hasta ahora).
     */
    Dotes_lista?: EspecialDoteDeLista[];
    /**
     * Las dotes que da con cada extra de otra dote del personaje, también los que elija después (caché `especiales` 26 y
     * `clases` 64, tanda 10): *Lanzamiento crítico*, *Crítico mejorado* con cada arma arrojadiza con la que tenga *Soltura
     * con un arma*. No se guardan (`services/utils/dotes-derivadas.ts`). Sin dato, ninguna.
     */
    Dotes_derivadas?: EspecialDoteDerivada[];
    /** Lo que suma con el modificador de una característica (caché `especiales` 28); sin el campo, nada. */
    Modificadores_de_caracteristica?: import('./modificador-de-caracteristica').ModificadorDeCaracteristica[];
    /**
     * Lo que suma a sus habilidades según el extra elegido (caché `especiales` 17, tanda 8g): *Entrenamiento de
     * especialista*, +3 a las de la categoría; la misma categoría elegida otra vez se apila. Sin dato, nada.
     */
    Habilidades_por_extra?: EspecialHabilidadPorExtra[];
    /**
     * Las competencias que da a quien la tiene, como las de una clase (cachés `especiales` 21 y `clases` 57, tanda 8s, E5
     * de la revisión del máster de la 8r): la *Senda de la hoja* del pirata, «Todas las armas marciales». Las cuenta la
     * creación y la ficha (`competenciasDeAptitudes`). Sin dato, ninguna.
     */
    Competencias?: Competencias;
}

export interface EspecialDoteDerivada {
    Dote: { Id: number; Nombre: string; };
    Dote_origen: { Id: number; Nombre: string; };
    /** Solo con las armas que se pueden lanzar (`Arrojadiza`). */
    Solo_arrojadizas: boolean;
    /** La frase de la API, tal cual: «Crítico mejorado con cada arma arrojadiza con la que tenga Soltura con un arma». */
    Frase: string;
}

export interface EspecialDoteDeLista {
    Id_dote: number;
    Dote: string;
    Id_extra: number;
    Extra: string | null;
    /**
     * Con todas las filas así, la lista es la de las dotes de su tipo que no se pueden elegir (cachés `especiales` 25 y
     * `clases` 63, tanda 9): el caballero zhayino, una de guerrero salvo *Especialización con un arma*. Sin dato, no.
     */
    Excluida?: boolean;
}

export interface EspecialHabilidadPorExtra {
    Id_extra: number;
    Extra: string;
    Id_habilidad: number;
    Habilidad: string;
    Bonificador: number;
}
