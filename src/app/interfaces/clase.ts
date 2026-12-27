import { PrerrequisitoAptitudEspecial, PrerrequisitoItem } from "./prerrequisito";
import { Alineamiento } from "./alineamiento";
import { Comodin } from "./comodin";
import { Dote } from "./dote";
import { Id_nombre } from "./genericas";
import { CumpleComo } from "./especial";
import { ManualReferencia } from "./manual";
import { RacialDetalle } from "./racial";
import { ResistenciaEnergiaDeAptitud, ResistenciaEnergiaDeAptitudCreate } from "./resistencia-energia";
import { ClaseCapacidadExtra, ClaseHabilidadPorAlineamiento, ClaseMoldeado, ClaseMoldeadoChakra, SustitucionMoldeado } from "./incarnum";

export interface ClaseTipoDado {
    Id: number;
    Nombre: string;
}

export interface ClasePuntosHabilidad {
    Id: number;
    Valor: number;
}

export interface ClaseConjuroRef {
    Id: number;
    Nombre: string;
    Nivel: number;
    Espontaneo: boolean;
}

/** Un conjuro de la lista de la clase que solo tiene quien tiene una de sus aptitudes (y ese extra; `null`, con cualquiera). */
export interface ClaseConjuroEspecialRef extends ClaseConjuroRef {
    Especial: { Id: number; Nombre: string; };
    Extra: { Id: number; Nombre: string; } | null;
}

/** Un nivel de conjuro cuyos espacios solo tiene quien tiene la aptitud o la dote (una de las dos; varias filas son alternativas). */
export interface ClaseNivelConjuroRequisito {
    Nivel: number;
    Especial: { Id: number; Nombre: string; } | null;
    Dote: { Id: number; Nombre: string; } | null;
}

/** La escuela de la que la clase es siempre especialista (`{ Id, Nombre, Nombre_esp }`). */
export interface ClaseEscuelaEspecialista {
    Id: number;
    Nombre: string;
    Nombre_esp: string;
}

/** El libro de conjuros de la clase (MJ cap. 3, Mago): con cuántos empieza y cuántos gana por nivel de lanzador. */
export interface ClaseLibroConjuros {
    Nivel_cero_completo: boolean;
    Iniciales: number;
    Iniciales_suman_caracteristica: boolean;
    Por_nivel: number;
}

/**
 * El intercambio de conjuros conocidos (MJ: el bardo en su nivel 5 y cada 3; el hechicero en el 4 y cada nivel par): en su
 * nivel `Desde` y cada `Cada` niveles después puede olvidar un conocido y aprender otro del mismo nivel, al menos `Margen`
 * niveles por debajo del más alto que lanza. `null` si la clase no intercambia (desde el 2026-11-12).
 */
export interface ClaseIntercambioConjuros {
    Desde: number;
    Cada: number;
    Margen: number;
}

/** Un aumento de lanzador de una clase de prestigio, con los tipos de magia de la clase que puede subir (GDM cap. 6). */
export interface ClaseAumentoLanzador {
    Id: number;
    Nombre: string;
    Arcanos?: boolean;
    Divinos?: boolean;
    Psionicos?: boolean;
    /**
     * Si sube también la fila de la tabla de la clase que aumenta (sus conjuros al día y sus conocidos) o solo su nivel de
     * lanzador (`false`: el maestro del saber épico). Desde la caché `clases` 44; sin él, sube la tabla.
     */
    Sube_tabla?: boolean;
    /**
     * El `Id_interno` de la aptitud del nivel que hay que elegir para ganarlo (caché `clases` 64, tanda 10 de las reglas
     * épicas: los siervos de Orcus y de Demogorgon, dote adicional o +1 nivel de lanzador); sin él, siempre.
     */
    Id_especial_requerido?: number;
}

/**
 * El aumento de clase moldeadora de un nivel (*Magic of Incarnum*): sube la fila de la tabla de moldeado de la clase
 * moldeadora que elige el jugador (`Sube_tabla`) o solo su nivel de moldeador, y puede dar fusiones o vínculos de más.
 */
export interface ClaseAumentoClaseMoldeadora {
    Id: number;
    Nombre: string;
    Sube_tabla: boolean;
    Fusiones_extra: number;
    Vinculos_extra: number;
}

export interface ClaseConjurosConfig {
    Dependientes_alineamiento: boolean;
    Divinos: boolean;
    Arcanos: boolean;
    Psionicos: boolean;
    Conocidos_total: boolean;
    Conocidos_nivel_a_nivel: boolean;
    Dominio: boolean;
    /** Cuántos dominios elige en su primer nivel (el clérigo, 2). */
    Dominio_cantidad?: number;
    puede_elegir_especialidad: boolean;
    Lanzamiento_espontaneo: boolean;
    /** `null` si la clase no tiene libro de conjuros. */
    Libro?: ClaseLibroConjuros | null;
    /** El intercambio de conjuros conocidos al subir de nivel; `null` si no intercambia. */
    Intercambio?: ClaseIntercambioConjuros | null;
    /** 1: su nivel de lanzador son sus niveles con conjuros; 2: la mitad de su nivel (paladín, explorador). */
    Nivel_lanzador_divisor?: number;
    /**
     * Sus niveles se apilan con los de las demás clases del personaje de su mismo tipo de magia (arcana o divina) para su
     * nivel de lanzador, sin subir sus conjuros al día: el hierofante (*Guía del DM*, pág. 191). Desde el 2026-12-04
     * (caché `clases` 30); `false` en casi todas.
     */
    Suma_nivel_lanzador?: boolean;
    Clase_origen: {
        Id: number;
        Nombre: string;
    };
    Listado: ClaseConjuroRef[];
    /** La escuela de la que la clase es siempre especialista (no la elige); `null` si no tiene. */
    Escuela_especialista?: ClaseEscuelaEspecialista | null;
    /** Los conjuros de su lista que solo da una de sus aptitudes: se suman a `Listado` si el personaje la tiene. */
    Listado_por_especial?: ClaseConjuroEspecialRef[];
    /** Los niveles de conjuro que piden una aptitud o una dote. */
    Niveles_con_requisito?: ClaseNivelConjuroRequisito[];
}

export interface ClaseRoles {
    Dps: boolean;
    Tanque: boolean;
    Support: boolean;
    Utilidad: boolean;
}

export interface ClaseCompetencias {
    Armas: Record<string, any>[];
    Armaduras: Record<string, any>[];
    Grupos_arma: Record<string, any>[];
    Grupos_armadura: Record<string, any>[];
}

export interface ClaseHabilidades {
    Base: Record<string, any>[];
    Custom: Record<string, any>[];
    /** Las que son de clase solo con ese alineamiento básico (el nacido del alma; Magic of Incarnum). */
    Por_alineamiento?: ClaseHabilidadPorAlineamiento[];
    /** Las que son de clase solo para quien se especializa en esa disciplina (el psiónico; Manual de psiónica expandido, pág. 30). */
    Por_disciplina?: ClaseHabilidadPorDisciplina[];
}

/** Una habilidad de clase de una disciplina psiónica: del catálogo (`Id_habilidad`) o personalizada (`Id_habilidad_custom`). */
export interface ClaseHabilidadPorDisciplina {
    Id_habilidad: number | null;
    Id_habilidad_custom: number | null;
    Habilidad: string;
    Id_extra: number;
    Extra: string | null;
    Disciplina: { Id: number; Nombre: string; };
}

export interface ClaseHabilidadMutationRef {
    Id_habilidad?: number;
    id_habilidad?: number;
    Id_extra?: number;
    id_extra?: number;
    Extra?: string;
    Habilidad?: string;
    Varios?: string;
    varios?: string;
}

export interface ClaseIdioma {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Secreto: boolean;
    Oficial: boolean;
}

export interface ClaseDoteNivel {
    Dote: Dote;
    Nivel: number;
    /** `null` sin extra (la API ya no manda el extra de relleno «No aplica»). */
    Id_extra: number | null;
    Extra: string;
    Extra_comodin?: Comodin | null;
    Opcional: number;
    Id_interno: number;
    Id_especial_requerido: number;
    Id_dote_requerida: number;
    /**
     * Con el arma predilecta de la deidad del personaje, no con `Id_extra` (el cruzado divino, Especialización con un arma;
     * El divino completo; B18 (3)). Sin dato, no.
     */
    Extra_arma_deidad?: boolean;
    /**
     * Solo en las dotes de los niveles de sustitución (caché `clases` 58, tanda 8u): la dote «Elegir» del mismo nivel de la
     * que toma su extra (el aasimar encarnado: *Soltura con un arma*, con el arma de su *Competencia con arma marcial*;
     * *Magia del incarnum*, pág. 42). No se pide aparte. Sin dato, ninguna.
     */
    Mismo_extra_que?: { Id: number; Nombre: string; };
    /** Solo en las dotes de los niveles de sustitución: su arma es de cuerpo a cuerpo (tanda 8u). Sin dato, cualquiera. */
    Extra_cuerpo_a_cuerpo?: boolean;
    /**
     * Si el personaje ya la tiene (con ese extra), elige otra dote en su lugar, con sus prerrequisitos (el mágico de guerra,
     * *Potenciación espontánea*; caché `clases` 63, tanda 9). Sin dato, no.
     */
    Otra_si_la_tiene?: boolean;
    /** Con `Otra_si_la_tiene`: la que elige en su lugar ha de tener esta entre sus prerrequisitos (el guerrero de las púas). */
    Otra_que_la_pida?: boolean;
    /**
     * Su extra se elige entre los que el personaje tiene con esta otra dote (el iniciado de Kord… con *Soltura con un arma*;
     * tanda 9). Sin dato, cualquiera.
     */
    Dote_extra_de?: { Id: number; Nombre: string; };
    /** Su extra es un arma a distancia (tanda 9). Sin dato, cualquiera. */
    Extra_a_distancia?: boolean;
    /**
     * La clase ex la pierde, como las aptitudes de su `Ex` (la clase de prestigio que deja de cumplir sus prerrequisitos;
     * *El arcano completo*, pág. 17): la ficha la da con `Contexto.Perdida_por`. También en las dotes de los niveles de
     * sustitución. C1 de la revisión del máster de la tanda 9 (caché `clases` 63). Sin dato, no.
     */
    Se_pierde_ex?: boolean;
}

/**
 * Cómo cuenta una clase para el nivel efectivo de la mascota que da su aptitud (`Mascota` de la tabla de la clase): máx(0,
 * ⌊nivel de la clase / `Divisor`⌋ + `Ajuste`), y de qué lista elige (`Lista`, la clase de las filas de `Niveles_clase`).
 */
export interface ClaseEspecialMascota {
    Divisor: number;
    Ajuste: number;
    Lista: { Id: number; Nombre: string; };
    /**
     * Solo elige entre las filas de su `Lista` que llevan esta aptitud en `Niveles_clase[].Especial` (desde el 2026-11-26,
     * caché `clases` 27; R8, tanda 1b: la comadreja terrible del explorador kóbold, el elemental del hechicero raptorán).
     * `false` en las demás, también en las de la tabla de la clase.
     */
    Solo_lista_propia: boolean;
    /**
     * Lo que cuesta perderla u obtener otra (desde la tanda (i); contrato: catalogos.md, la `Mascota` del nivel de la clase):
     * los PX que pierde el amo por cada nivel de esta clase si muere o la abandona (el familiar, 200), su salvación de
     * Fortaleza, las po de obtener otra, las horas y la espera para reemplazarla («un año y un día»). `null` sin dato.
     */
    Px_perdida_por_nivel?: number | null;
    Cd_perdida?: number | null;
    Po_obtener?: number | null;
    Horas_obtener?: number | null;
    Espera_reemplazo?: string | null;
    /**
     * Lo de la montura (tanda 8i, API 1.54.0; contrato: catalogos.md, «La montura especial, de los datos»): la tabla que
     * sigue (`null`, la de por defecto), si la clase solo mejora la que da otra (el emisario divino), sus incrementos
     * épicos (uno cada `Incremento_cada` niveles por encima de `Incremento_desde`) y si aporta su nivel de personaje
     * hasta ese tope (el siervo infernal). `null` o `false` en las demás mascotas.
     */
    Id_tabla_montura?: number | null;
    Solo_mejora?: boolean;
    Incremento_desde?: number | null;
    Incremento_cada?: number | null;
    Nivel_personaje_hasta?: number | null;
    /**
     * Tanda 8j: los niveles que cuenta de más o de menos para los DG adicionales, la armadura natural y la Fuerza de la tabla
     * de la montura (el unicornio del paladín elfo, −6), si no la da por sí sola y solo suma (`Solo_suma`), si la espera de
     * `Espera_reemplazo` acaba también al subir un nivel de la clase y lo que pierde el amo en el ataque y el daño mientras.
     */
    Ajuste_bonos?: number;
    Solo_suma?: boolean;
    Espera_hasta_nivel?: boolean;
    Penalizacion_perdida?: number | null;
}

export interface ClaseEspecialNivel {
    Especial: Record<string, any>;
    Nivel: number;
    /** `null` sin extra (la API ya no manda el extra de relleno «No aplica»). */
    Id_extra: number | null;
    Extra: string;
    Extra_comodin?: Comodin | null;
    Opcional: number;
    Id_interno: number;
    Id_especial_requerido: number;
    Id_dote_requerida: number;
    /**
     * La dote que da a elegir (`Otorga_dote`), si se elige con un arma, con la predilecta de su deidad (la dote adicional del
     * templario pío; B18 (3)). Solo viene si es verdad.
     */
    Extra_arma_deidad?: boolean;
    /** Si la aptitud da una mascota (el compañero o el familiar), cómo cuenta la clase para ella; `null` si no. */
    Mascota?: ClaseEspecialMascota | null;
    /**
     * Los `Id` de las filas de la tabla de su mascota (`Aptitudes[].Id` de las progresiones) que no gana quien tiene esta
     * aptitud, ni el amo ni la mascota (desde el 2026-12-02): el «Compañero animal excavador» del explorador gnomo quita
     * «Compartir conjuros (Compañero animal)». Vacía, ninguna (la caché no la escribe).
     */
    Sin_aptitudes_de_mascota?: number[];
    /**
     * Una aptitud de enemigo predilecto (`Otorga_enemigo_predilecto`) que no deja elegir: +2 contra ese enemigo (el
     * matagigantes gnomo y los gigantes; caché `clases` 36). Solo viene si lo tiene.
     */
    Id_enemigo_predilecto_fijo?: number;
    /**
     * La clase como la que cuentan los niveles de esta para el especial de la fila (la furia del ojo de Gruumsh, como
     * bárbaro; caché `clases` 47, tanda 8b de las reglas épicas): su grado sale de la tabla de esa clase con los niveles de
     * las dos (`totales-ficha.ts`). Solo viene si lo tiene. No es el `Niveles_como_clase` del `Especial` (API 1.32.0).
     */
    Cuenta_como_clase?: { Id: number; Nombre: string; };
    /**
     * Las resistencias a la energía que da la aptitud en esta clase y este nivel (caché `clases` 59, tanda 8w): por
     * aptitud y energía cuenta la fila del nivel más alto que tiene en la clase (`resistenciasDeLasAptitudesDeClase`). Solo
     * en las aptitudes de `Desglose_niveles` y solo si tiene alguna.
     */
    Resistencias_energia?: ResistenciaEnergiaDeAptitud[];
    /**
     * Con «Elegir», cuántos extras distintos se eligen en la fila (caché `clases` 60, tanda 8x): el brujo arcano elige dos
     * energías a nivel 10 (*El arcano completo*, pág. 8). Solo viene si son más de uno.
     */
    Elecciones?: number;
    /**
     * Los rasgos raciales que da la aptitud desde ese nivel (caché `clases` 68), completos: con `Id_extra`, si eligió ese
     * extra; `Sustituye`, el que deja de tener; `Nivel`, el de la clase desde el que lo da, si no es el de la fila. No se guardan con el personaje (`identidad-ganada.ts`). Sin el campo, ninguno.
     */
    Raciales?: { Racial: RacialDetalle; Id_extra: number | null; Extra: string | null; Sustituye: { Id: number; Nombre: string; } | null; Nivel?: number;
        /** Los pies que añade a ese sentido a quien ya lo tenía, en vez de dar el suyo (`sentidos.ts`). */ Pies_si_lo_tiene?: number;
        /** El rasgo que le da en ese caso en lugar del suyo (el caminante del horizonte, 120' en total). */ Si_lo_tiene?: RacialDetalle; }[];
    /** El tipo de criatura, y el subtipo, que gana con ella (el discípulo del dragón, dragón; caché `clases` 68). */
    Tipo_criatura?: { Tipo: { Id: number; Nombre: string; }; Subtipo: { Id: number; Nombre: string; } | null; Nivel?: number; };
    /**
     * Solo en la tabla con los niveles de sustitución (`detalleConSustituciones`): la fila de la clase que pasó a ser la
     * aptitud sustituta (los usos de la forma salvaje del druida, como Forma salvaje menguada). Con `Grado.Adicional` en su
     * `Especial`, sus totales suman esos grados de más a su cifra (tanda 8d; `totales-ficha.ts`). No viene de la API.
     */
    Sustituida?: boolean;
}

export interface ClaseNivelDetalle {
    Nivel: number;
    Ataque_base: string;
    Salvaciones: {
        Fortaleza: string;
        Reflejos: string;
        Voluntad: string;
    };
    Nivel_max_poder_accesible_nivel_lanzadorPsionico: number;
    Reserva_psionica: number;
    /** La reserva de esencia propia de la clase a ese nivel de clase (total; Magic of Incarnum): 0 si no da. */
    Reserva_esencia: number;
    Aumentos_clase_lanzadora: ClaseAumentoLanzador[];
    /** El aumento de clase moldeadora de ese nivel: ninguno o uno (desde la caché `clases` 36; el mapper siempre lo pone). */
    Aumentos_clase_moldeadora?: ClaseAumentoClaseMoldeadora[];
    Conjuros_diarios: Record<string, number>;
    /** Los conjuros diarios que da ese nivel a otra clase suya, a elegir la clase y el nivel (el discípulo del dragón). */
    Conjuros_diarios_adicionales?: number;
    Conjuros_conocidos_nivel_a_nivel: Record<string, number>;
    Conjuros_conocidos_total: number;
    Dotes: ClaseDoteNivel[];
    Especiales: ClaseEspecialNivel[];
    /**
     * La tabla por nivel de una clase de monstruo (*Libris Mortis*, págs. 35-40: no dan un DG ni una dote en cada nivel;
     * `services/utils/clase-niveles.ts`). Si ese nivel da un DG (y con él sus puntos de habilidad). El mapper lo pone
     * siempre; sin él o en una clase sin tabla, `true`.
     */
    Dg?: boolean;
    /** Si ese nivel da una dote; `null` (o sin él) en una clase sin tabla: las dotes van por nivel de personaje. */
    Dote?: boolean | null;
    /** La armadura natural **total** que da la clase a ese nivel (no se suma nivel a nivel; se apila con la de la raza). */
    Armadura_natural?: number;
    /**
     * La progresión racial por pasos (*Complete Psionic*, págs. 144 y 146; *Underdark*, págs. 220-221): el nivel de personaje
     * en que se toma ese nivel de la clase, y solo en él. En una clase de línea de sangre, el nivel antes del que hay que
     * tenerlo. `null` (o sin él) en las demás clases.
     */
    Nivel_personaje?: number | null;
}

/** `{ Id, Nombre }` de un catálogo (la clase, el dado, el elemento de un prerrequisito o de una quita). */
export interface SustitucionRef {
    Id: number;
    Nombre: string;
}

/**
 * Un prerrequisito de un juego de niveles de sustitución (`SustitucionPrerrequisito`, catalogos.md, «Los niveles de
 * sustitución»). `Nivel` `null`, de todo el juego; un número, solo de ese nivel de clase. `Comprueba_la_api`: lo comprueba
 * también la API (la web no ofrece el nivel si no lo cumple); `no_verificable` no lo comprueba nadie (D6).
 */
export interface SustitucionPrerrequisito {
    Tipo: string;
    Nivel: number | null;
    Opcional: number;
    Elemento: SustitucionRef | null;
    Extra: SustitucionRef | null;
    Cantidad: number | null;
    Texto: string | null;
    Frase: string;
    Comprueba_la_api: boolean;
}

/** Una habilidad de clase que el juego añade (`Quita` false) o quita (`Quita` true) en sus niveles. */
export interface SustitucionHabilidad {
    Habilidad: SustitucionRef;
    /** `null`, sin especialidad; el extra 0 («Elegir»), la que elige el jugador. */
    Extra: SustitucionRef | null;
    Quita: boolean;
}

export type AlcanceSustitucionQuita = 'nivel' | 'desde' | 'retrasa' | 'aplaza';

/** Lo de la tabla de la clase que un nivel de sustitución **no** gana (`SustitucionQuita`). */
export interface SustitucionQuita {
    Tipo: string;
    Elemento: SustitucionRef | null;
    /** El extra que se quita; `null`, con cualquier extra. */
    Id_extra: number | null;
    Extra: string | null;
    Nivel_conjuro: number | null;
    Cantidad: number | null;
    Alcance: AlcanceSustitucionQuita;
    Aplaza_a_nivel: number | null;
    /**
     * Con `desde` en una aptitud: cada fila quitada de la tabla de la clase pasa a ser esta aptitud con el mismo extra (los
     * usos de más de la furia, como Furia de la montaña). `null`: se quitan sin más.
     */
    Sustituto: SustitucionRef | null;
}

/** Una aptitud que da un nivel de sustitución: la de la tabla de la clase, con las dos marcas del juego. */
export interface SustitucionEspecialNivel extends ClaseEspecialNivel {
    /** Su valor se multiplica por los niveles de este juego que tenga el personaje. */
    Por_nivel_del_juego: boolean;
    /** Su extra se elige en el primer nivel del juego y es el mismo en todos. */
    Extra_del_juego: boolean;
}

/** Un conjuro que entra (`Quita` false) o sale (`Quita` true) de la lista de la clase desde ese nivel. */
export interface SustitucionConjuro {
    Conjuro: SustitucionRef;
    Nivel: number;
    Quita: boolean;
    /** Lo conoce sin elegirlo. */
    Conocido: boolean;
}

/** Un nivel de un juego (`SustitucionNivel`): su `Id` es el que va en `niveles[].idNivelSustitucion`. */
export interface SustitucionNivel {
    Id: number;
    /** El nivel de la clase en que se toma. */
    Nivel: number;
    Ajustes: { Ataque_base: number; Fortaleza: number; Reflejos: number; Voluntad: number; };
    Descripcion: string;
    Especiales: SustitucionEspecialNivel[];
    Dotes: ClaseDoteNivel[];
    Quita: SustitucionQuita[];
    Conjuros: SustitucionConjuro[];
    /**
     * Los dominios entre los que elige quien lo toma, en lugar de los que le quita su `Quita` de tipo `dominios` (el clérigo
     * planario de 7.º: el dominio planario de su alineamiento; caché `clases` 52). Vacía (o ausente, en una caché anterior)
     * si no da ninguno.
     */
    Dominios?: SustitucionRef[];
    /** El moldeado que da a una clase que no moldea (el monje skarn de 10.º); `null` si no da. */
    Moldeado: SustitucionMoldeado | null;
}

/** Un juego de niveles de sustitución de una clase (`SustitucionDetalle`, `ClaseDetalle.Sustituciones`). */
export interface SustitucionDetalle {
    Id: number;
    Nombre: string;
    Nombre_original: string | null;
    Traducido: boolean;
    Familia: string;
    /** El título para la pantalla («Niveles de sustitución racial del guerrero enano»). */
    Titulo: string;
    Clase: SustitucionRef;
    /** El DG de sus niveles; `null`, el de la clase. */
    Tipo_dado: SustitucionRef | null;
    /** Sus puntos de habilidad por nivel; `null`, los de la clase. */
    Puntos_habilidad: { Id: number; Valor: number; } | null;
    Retroactivo: boolean;
    Descripcion: string;
    Manual: { Id: number; Nombre: string; Pagina: number; };
    Oficial: boolean;
    Prerrequisitos: SustitucionPrerrequisito[];
    Habilidades: SustitucionHabilidad[];
    Niveles: SustitucionNivel[];
}

export interface ClasePrerrequisitosFlags {
    actitud_requerido?: boolean;
    actitud_prohibido?: boolean;
    alineamiento_requerido?: boolean;
    alineamiento_prohibido?: boolean;
    ataque_base?: boolean;
    caracteristica?: boolean;
    habilidad_clase?: boolean;
    competencia_arma?: boolean;
    competencia_armadura?: boolean;
    competencia_grupo_arma?: boolean;
    competencia_grupo_armadura?: boolean;
    conjuro_conocido?: boolean;
    dg?: boolean;
    dominio?: boolean;
    dote_elegida?: boolean;
    nivel_escuela?: boolean;
    rangos_habilidad?: boolean;
    idioma?: boolean;
    aptitud_especial?: boolean;
    lanzador_arcano?: boolean;
    lanzador_divino?: boolean;
    lanzar_conjuros_arcanos_nivel?: boolean;
    lanzar_conjuros_divinos_nivel?: boolean;
    lanzar_poder_psionico_nivel?: boolean;
    no_raza?: boolean;
    conocer_poder_psionico?: boolean;
    raza?: boolean;
    reserva_psionica?: boolean;
    genero?: boolean;
    subtipo?: boolean;
    tamano_maximo?: boolean;
    tamano_minimo?: boolean;
    /** La deidad tutelar (`Prerrequisitos.deidad`): la bandera sale de sus filas. */
    deidad?: boolean;
    /** Los requisitos de criatura (tipo pedido, tipo prohibido y subtipo prohibido): la bandera sale de sus filas. */
    tipo_criatura?: boolean;
    tipo_criatura_prohibido?: boolean;
    subtipo_prohibido?: boolean;
    /** Tener una deidad tutelar (`Prerrequisitos.deidad_patrona`; caché `clases` 46, tanda 8a de las reglas épicas). */
    deidad_patrona?: boolean;
    /** Unas salvaciones base mínimas (`Prerrequisitos.salvacion_minimo`; caché `clases` 47, tanda 8b). */
    salvacion_minimo?: boolean;
    /** Unos requisitos que confirma el jugador o el máster (`Prerrequisitos.narrativo`; caché `clases` 48, tanda 8c). */
    narrativo?: boolean;
    /** Ser ex de otra clase (`Prerrequisitos.ex_clase`; caché `clases` 49, tanda 8d). */
    ex_clase?: boolean;
    tipo_dote?: boolean;
    forma_de_lanzar?: boolean;
    region?: boolean;
    sortilega_conjuro?: boolean;
    plantilla?: boolean;
    ficha?: boolean;
    lanzador_psionico?: boolean;
    poder_seleccionar_companero?: boolean;
    conjuros?: boolean;
    enemigo_predilecto?: boolean;
    competencia_armas?: boolean;
    esencia_minima?: boolean;
    sin_esencia?: boolean;
    nivel_moldeador?: boolean;
    fusiones_minimas?: boolean;
    vinculo_chakra?: boolean;
    vinculos_minimos?: boolean;
    sin_lanzador_arcano?: boolean;
}

export interface ClasePrerrequisitos {
    subtipo: PrerrequisitoItem[];
    caracteristica: PrerrequisitoItem[];
    dg: PrerrequisitoItem[];
    dominio: PrerrequisitoItem[];
    nivel_escuela: PrerrequisitoItem[];
    ataque_base: PrerrequisitoItem[];
    reserva_psionica: PrerrequisitoItem[];
    lanzar_poder_psionico_nivel: PrerrequisitoItem[];
    conocer_poder_psionico: PrerrequisitoItem[];
    genero: PrerrequisitoItem[];
    competencia_arma: PrerrequisitoItem[];
    competencia_armadura: PrerrequisitoItem[];
    competencia_grupo_arma: PrerrequisitoItem[];
    competencia_grupo_armadura: PrerrequisitoItem[];
    dote_elegida: PrerrequisitoItem[];
    rangos_habilidad: PrerrequisitoItem[];
    idioma: PrerrequisitoItem[];
    alineamiento_requerido: PrerrequisitoItem[];
    alineamiento_prohibido: PrerrequisitoItem[];
    actitud_requerido: PrerrequisitoItem[];
    actitud_prohibido: PrerrequisitoItem[];
    lanzador_arcano: PrerrequisitoItem[];
    lanzador_divino: PrerrequisitoItem[];
    lanzar_conjuros_arcanos_nivel: PrerrequisitoItem[];
    lanzar_conjuros_divinos_nivel: PrerrequisitoItem[];
    conjuro_conocido: PrerrequisitoItem[];
    aptitud_especial: PrerrequisitoAptitudEspecial[];
    clase_especial: PrerrequisitoItem[];
    tamano_maximo: PrerrequisitoItem[];
    tamano_minimo: PrerrequisitoItem[];
    raza: PrerrequisitoItem[];
    no_raza: PrerrequisitoItem[];
    /**
     * La deidad tutelar que pide la clase (`{ Id_deidad, Deidad, Opcional, Frase }`: la Hoja brillante de Heironeous, El
     * divino completo, pág. 46). Opcional en los borradores de antes.
     */
    deidad?: PrerrequisitoItem[];
    /**
     * Los requisitos de criatura: el tipo de criatura que pide o prohíbe (`{ Id_tipo_criatura, Tipo_criatura, Opcional,
     * Frase }`) y el subtipo que prohíbe (`{ Id_subtipo, Subtipo, Opcional, Frase }`), con el tipo y los subtipos de la
     * criatura con su raza y sus plantillas. Opcionales en los borradores de antes.
     */
    tipo_criatura?: PrerrequisitoItem[];
    tipo_criatura_prohibido?: PrerrequisitoItem[];
    subtipo_prohibido?: PrerrequisitoItem[];
    /**
     * Tener una deidad tutelar, cualquiera (`[{ Opcional, Frase }]`, «Tener una deidad tutelar»: el emisario divino y el sumo
     * conversor; caché `clases` 46, tanda 8a de las reglas épicas). Opcional en los borradores de antes.
     */
    deidad_patrona?: PrerrequisitoItem[];
    /**
     * Unas salvaciones base mínimas (`[{ Fortaleza, Reflejos, Voluntad, Opcional, Frase }]`, «Salvación base de Voluntad
     * +5»: el diabolista; caché `clases` 47, tanda 8b de las reglas épicas). Opcional en los borradores de antes.
     */
    salvacion_minimo?: PrerrequisitoItem[];
    /** `{ Texto, Opcional, Frase }`: un requisito que Rol no comprueba y confirma el jugador o el máster (tanda 8c). */
    narrativo?: PrerrequisitoItem[];
    /**
     * Ser ex de otra clase (`{ Id_clase, Clase, Nivel_conjuro, Nivel_minimo, Opcional, Frase }`: «Ser un ex druida que podía
     * lanzar conjuros de druida de 3.er nivel», el asolador; `Nivel_minimo`, el nivel de esa clase con el que su tabla le
     * daba conjuros de ese nivel, `null` si nunca o sin `Nivel_conjuro`; caché `clases` 49, tanda 8d).
     */
    ex_clase?: PrerrequisitoItem[];
    /** Las que comparten las clases y las dotes (`utils/prerrequisitos-compartidos.ts`; caché `clases` 76). */
    tipo_dote?: PrerrequisitoItem[];
    forma_de_lanzar?: PrerrequisitoItem[];
    region?: PrerrequisitoItem[];
    sortilega_conjuro?: PrerrequisitoItem[];
    plantilla?: PrerrequisitoItem[];
    ficha?: PrerrequisitoItem[];
    lanzador_psionico?: PrerrequisitoItem[];
    poder_seleccionar_companero?: PrerrequisitoItem[];
    /** Poder lanzar tantos conjuros de un nivel, unas escuelas, unos descriptores o unos dominios (el archimago). */
    conjuros?: PrerrequisitoItem[];
    enemigo_predilecto?: PrerrequisitoItem[];
    /** Ser competente con tantas armas de un grupo o de otro (el arcanamach suelio). */
    competencia_armas?: PrerrequisitoItem[];
    /** Magic of Incarnum (el mapper de la clase siempre los pone; los borradores de la web pueden no traerlos). */
    esencia_minima?: PrerrequisitoItem[];
    sin_esencia?: PrerrequisitoItem[];
    nivel_moldeador?: PrerrequisitoItem[];
    fusiones_minimas?: PrerrequisitoItem[];
    vinculo_chakra?: PrerrequisitoItem[];
    vinculos_minimos?: PrerrequisitoItem[];
    sin_lanzador_arcano?: PrerrequisitoItem[];
}

export interface ClaseEx {
    Pierde_magia: boolean;
    Requiere_expiacion: boolean;
    Especiales: { Id: number; Nombre: string; }[];
    /**
     * La caída por su conducta no se expía y la clase no vuelve a subir (el caballero protector, El combatiente completo,
     * pág. 26). Desde el 2026-11-13 (caché `clases` 23); la API lo conserva si el cuerpo no lo trae.
     */
    Caida_sin_vuelta?: boolean;
    /** Lo que pierde al caer por su conducta, si no es todo lo de `Especiales` (sus aptitudes sobrenaturales). */
    Especiales_caida?: { Id: number; Nombre: string; }[];
}

/**
 * Lo que da la clase según los niveles de otra clase que es ex (`Segun_ex_clase`; caché `clases` 50, tanda 8e): el paladín
 * caído que se hace guardia negro (*Guía del DM*, pág. 190). Cuenta si la otra es ex, con `Nivel_ex` niveles en ella y
 * `Nivel` en esta. Sin extra, `Extra` es `{ Id: 0, Nombre: '' }`.
 */
export interface ClaseSegunExClase {
    Clase_ex: Id_nombre;
    Nivel_ex: number;
    Nivel: number;
    /** Con la aptitud cuyos prerrequisitos cumple, sin sumarse (`Cumple_como`; H3 de la revisión del máster de la 8e). */
    Especial: Id_nombre & { Cumple_como?: CumpleComo | null; };
    Extra: Id_nombre;
}

/** Los niveles de una clase ex que se cambian por niveles de esta desde `Nivel_ex` (`Intercambio_ex_clase`; tanda 8e). */
export interface ClaseIntercambioExClase {
    Clase_ex: Id_nombre;
    Nivel_ex: number;
}

/**
 * Lo que devuelve de lo que perdió otra clase ex, según sus niveles en ella (`Recupera_ex_clase`; caché `clases` 51, tanda
 * 8f): el ronin que fue samurái (*El combatiente completo*, págs. 86-87). Cuenta con `Nivel` niveles o más de esta clase,
 * si no es ex; la aptitud vuelve con los usos de la tabla de la ex clase (`ex.especiales` de la ficha ya no la trae).
 */
export interface ClaseRecuperaExClase {
    Clase_ex: Id_nombre;
    Nivel_ex: number;
    Nivel: number;
    Especial: Id_nombre;
}

export interface Clase {
    Id: number;
    Nombre: string;
    /** «cualquiera» en la clase 0: un listado de consulta la esconde. */
    Comodin?: Comodin | null;
    Descripcion: string;
    Manual: ManualReferencia;
    Tipo_dado: ClaseTipoDado;
    Puntos_habilidad: ClasePuntosHabilidad;
    Ataque_base?: ClaseProgresionBaseMutationRef;
    Salvaciones?: {
        Fortaleza?: ClaseProgresionBaseMutationRef;
        Reflejos?: ClaseProgresionBaseMutationRef;
        Voluntad?: ClaseProgresionBaseMutationRef;
    };
    Nivel_max_claseo: number;
    /**
     * La progresión épica (reglas épicas, tanda 3; caché `clases` 42; `services/utils/progresion-epica.ts`): con él, la
     * clase sigue por encima de `Nivel_max_claseo` hasta `Nivel_max_epico` con niveles épicos y gana una dote adicional
     * épica cada tantos niveles de clase (0, ninguna: el indómito). `null`: sin progresión épica.
     */
    Dote_epica_cada?: number | null;
    /** El nivel de clase de su primera dote adicional épica (`null` si no da ninguna). */
    Dote_epica_primera?: number | null;
    /** El último nivel de clase con la progresión épica (40); `null` sin ella. */
    Nivel_max_epico?: number | null;
    /**
     * Clase de prestigio épica (reglas épicas, tanda 5b; caché `clases` 45): solo la toma un personaje que ya es épico (NEP
     * 21 o más antes de subir) y todos sus niveles son épicos (sin ataque base ni salvaciones de su tabla).
     */
    Solo_epica?: boolean;
    /** La lista de su dote adicional épica, por dote o por tipo de dote; las dos vacías, ninguna dote de su lista en Rol. */
    Dotes_adicionales_epicas?: { Dotes: { Id: number; Nombre: string; }[]; Tipos: { Id: number; Nombre: string; }[]; };
    Mod_salv_conjuros: string;
    /** La característica de la CD de sus conjuros si no es la de lanzarlos (el chamán espiritual: Carisma); `null`, la misma. */
    Mod_cd_conjuros?: string | null;
    /** Da competencia con el arma predilecta de la deidad del personaje (el alma predilecta). */
    Competencia_arma_deidad?: boolean;
    Conjuros: ClaseConjurosConfig;
    Roles: ClaseRoles;
    Aumenta_clase_lanzadora: boolean;
    Es_predilecta: boolean;
    Prestigio: boolean;
    Tiene_prerrequisitos: boolean;
    /** MJ cap. 3, monje y paladín: tras ganar un nivel de otra clase no puede volver a subir esta. */
    Multiclase_restringida?: boolean;
    /** MJ cap. 3, clérigo: su alineamiento, a un paso del de su deidad, y neutral solo si ella lo es. */
    Alineamiento_deidad?: boolean;
    /**
     * Con `Alineamiento_deidad`: el mismo alineamiento que su deidad, no a un paso, y con deidad (el cruzado divino; El
     * divino completo, págs. 30-31), sin los devotos de la deidad ni la regla del neutral del clérigo.
     */
    Alineamiento_deidad_igual?: boolean;
    /**
     * Con `Multiclase_restringida`: las clases que puede tomar sin cerrarla (el paladín que se hace hospitalario, El divino
     * completo, pág. 48). Un nivel de cualquier otra la cierra. Con `Condicion`, solo si tiene niveles de esa clase (el
     * pícaro del paladín con niveles de inquisidor azote de sombras, El aventurero completo, pág. 47). Al escribir basta
     * `{ Id, Condicion? }`; sin la lista, la edición conserva la guardada.
     */
    Clases_multiclase_compatibles?: { Id: number; Nombre: string; Condicion?: { Id: number; Nombre: string; } | null; }[];
    /**
     * Con `Multiclase_restringida`: las familias de lanzadores que no la cierran, con su condición (las clases que lanzan
     * conjuros arcanos, para el monje con niveles de puño iluminado; El arcano completo, pág. 67). Sin la lista, la edición
     * conserva la guardada.
     */
    Clases_multiclase_lanzadoras?: { Arcanos: boolean; Divinos: boolean; Condicion?: { Id: number; Nombre: string; } | null; }[];
    /** MJ tabla 6-4: la columna de la edad inicial de la clase (1, como el bárbaro; 2, el guerrero; 3, el mago); 0, sin dato. */
    Grupo_edad_inicial?: number;
    /** Guía del DM, cap. 4: una clase de PNJ (adepto, combatiente…); cuenta distinto en el VD de un PNJ. */
    Clase_pnj?: boolean;
    /** Guía del DM, pág. 107: un PJ no la toma (el adepto, el combatiente y el plebeyo; la API, `400 clase_solo_pnj`). */
    Solo_pnj?: boolean;
    /** *Libris Mortis*, págs. 34-35: quien la empieza la termina antes de tomar cualquier otra clase. */
    Progresion_obligatoria?: boolean;
    /** *Libris Mortis*, pág. 35: no cuenta para la penalización de PX por multiclase, como las de prestigio. */
    Sin_penalizacion_multiclase?: boolean;
    /** Si es la clase de los niveles de una línea de sangre: su `Nivel_personaje` es un plazo (`utils/lineas-de-sangre.ts`). */
    Linea_de_sangre?: boolean;
    /**
     * La raza mutada que lleva la clase (su bloque de rasgos raciales: las clases de monstruo muerto viviente de *Libris
     * Mortis*): solo la toma un personaje de esa raza, y un personaje de esa raza la tiene desde el 1.er nivel; en una
     * clase por pasos (`Nivel_personaje` en su tabla), la raza cuya progresión da, y se toma en sus pasos. `null` (o sin él)
     * en las demás. Al escribir basta `{ Id }`; si no viene, la edición conserva la guardada.
     */
    Mutacion?: { Id: number; Nombre: string; } | null;
    Alineamiento: Alineamiento;
    /**
     * La ex clase (MJ págs. 26-55): lo que pierde quien deja de cumplir su alineamiento (sin la decisión homebrew de
     * mantenerla). `Pierde_magia`, sus conjuros, dominios y moldeado; `Requiere_expiacion`, que solo lo recupera con una
     * expiación; `Especiales`, las aptitudes que pierde. Ninguna sube mientras sea ex.
     */
    Ex?: ClaseEx;
    /** Lo que da según los niveles de otra clase ex (el paladín caído del guardia negro; caché `clases` 50, tanda 8e). */
    Segun_ex_clase?: ClaseSegunExClase[];
    /** Los niveles de una clase ex que se cambian por los suyos (el guardia negro, desde 11 de paladín; tanda 8e). */
    Intercambio_ex_clase?: ClaseIntercambioExClase[];
    /** Lo que devuelve de lo que perdió otra clase ex (el ronin que fue samurái; caché `clases` 51, tanda 8f). */
    Recupera_ex_clase?: ClaseRecuperaExClase[];
    Oficial: boolean;
    Competencias: ClaseCompetencias;
    Habilidades: ClaseHabilidades;
    Idiomas: ClaseIdioma[];
    /** Los que la clase añade a la lista de idiomas adicionales de la raza (MJ cap. 2: clérigo, druida y mago). */
    Idiomas_adicionales?: Omit<ClaseIdioma, 'Descripcion'>[];
    Desglose_niveles: ClaseNivelDetalle[];
    /** Magic of Incarnum: lo que dice que la clase moldea fusiones; `null` si no (la API siempre lo da). */
    Moldeado?: ClaseMoldeado | null;
    /**
     * Los chakras que la clase abre desde un nivel para los crisoles de todas las clases moldeadoras del personaje, con
     * los vínculos de cada una (el maestro forjador del alma de hierro; desde la caché `clases` 36). Vacía si no abre.
     */
    Chakras_abiertos?: ClaseMoldeadoChakra[];
    /**
     * La capacidad de esencia de más que da desde un nivel a los crisoles de todas las clases por chakra o descriptor, o a
     * una dote (el furioso totémico, el necrocarnado; desde la caché `clases` 37). Vacía si no da. Si no viene en el cuerpo
     * del alta o de la edición, la API conserva la guardada.
     */
    Capacidad_extra?: ClaseCapacidadExtra[];
    /**
     * Los juegos de niveles de sustitución de la clase, por nombre (desde la caché `clases` 26; catalogos.md, «Los niveles
     * de sustitución»). Vacía si no tiene. Solo de lectura: no va en el alta ni en la edición de la clase.
     */
    Sustituciones?: SustitucionDetalle[];
    Prerrequisitos_flags: ClasePrerrequisitosFlags;
    Prerrequisitos: ClasePrerrequisitos;
}

export interface ClaseProgresionBaseMutationRef {
    Id: number;
    Nombre?: string;
    Valores?: string[];
}

/** Una aptitud de un nivel en el cuerpo de escritura: sus resistencias, con `Id_tipo` `null` para la energía elegida. */
export interface ClaseEspecialNivelMutation extends Omit<ClaseEspecialNivel, 'Resistencias_energia'> {
    Resistencias_energia?: ResistenciaEnergiaDeAptitudCreate[];
}

/** Un nivel en el cuerpo de escritura: el poder máximo va con la clave con la que lo lee la API (en minúscula). */
export interface ClaseNivelMutation extends Omit<ClaseNivelDetalle, 'Nivel_max_poder_accesible_nivel_lanzadorPsionico' | 'Aumentos_clase_moldeadora' | 'Especiales'> {
    nivel_max_poder_accesible_nivel_lanzadorPsionico: number;
    /** Cada aptitud con sus resistencias a la energía como las escribe la API (tanda 8x: siempre, también vacías). */
    Especiales: ClaseEspecialNivelMutation[];
    /** El aumento de clase moldeadora (`{ Id }`, uno como mucho). Si ningún nivel lo trae, la edición conserva los guardados. */
    Aumentos_clase_moldeadora?: Pick<ClaseAumentoClaseMoldeadora, 'Id'>[];
}

export interface ClaseMutationRequest extends Omit<Clase, 'Id' | 'Desglose_niveles' | 'Conjuros' | 'Sustituciones'> {
    Id?: number;
    /** Si no viene, la edición conserva la guardada (la API solo lee los `Id` de `Especiales`, de las que da la clase). */
    Ex?: ClaseEx;
    /** `Clase_origen` `null`: sin clase de origen. */
    Conjuros: Omit<ClaseConjurosConfig, 'Clase_origen'> & { Clase_origen: { Id: number; Nombre: string; } | null; };
    Desglose_niveles: ClaseNivelMutation[];
    Ataque_base: ClaseProgresionBaseMutationRef;
    Salvaciones: {
        Fortaleza: ClaseProgresionBaseMutationRef;
        Reflejos: ClaseProgresionBaseMutationRef;
        Voluntad: ClaseProgresionBaseMutationRef;
    };
}

export interface ClaseMutationApiResponse {
    message?: string;
    idClase?: number;
    id_clase?: number;
    clase?: Clase;
}

export interface ClaseMutationResponse {
    message: string;
    idClase: number;
    clase: Clase;
}

export interface ClasePrerequisitosUpdateRequest {
    Prerrequisitos: ClasePrerrequisitos | Record<string, Record<string, any>[]>;
}

export interface ClaseProgressionCatalogItem {
    Id: number;
    Nombre: string;
    Valores: string[];
}

export interface ClasePuntosHabilidadCatalogItem {
    Id: number;
    Valor: number;
}

export interface ClaseAumentoClaseLanzadoraCatalogItem {
    Id: number;
    Nombre: string;
}

export interface ClaseProgressionCatalogs {
    ataques_base: ClaseProgressionCatalogItem[];
    salvaciones: ClaseProgressionCatalogItem[];
    puntos_habilidad: ClasePuntosHabilidadCatalogItem[];
    aumentos_clase_lanzadora: ClaseAumentoClaseLanzadoraCatalogItem[];
}
