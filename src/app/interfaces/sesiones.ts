import { PersonajeCompraConjuroLibroDto, PersonajeCompraPiezaDto, PersonajeCreateCompaneroDto, PersonajeCreateFamiliarDto, PersonajeCreateMonturaDto, PersonajeCreateRequestDto } from './personajes-api';
import type { PedidoEncargo, QuienHace } from './comercio';
import type { ReglaIgnorada } from '../services/utils/reglas-ignoradas';
import type { ComoEsta, ComoEstaDto, DescansoDto, LoRecuperado, NoGastado } from './como-esta';
import type { AvanceDgDisponiblePersonaje, NivelDeDragonPersonaje } from './personaje';

/*
 * Las sesiones de un personaje y su historial (`docs/publica/endpoints/personajes.md`, «Sesiones e historial»; guía
 * `docs/publica/SESIONES_FRONT.md`). Cada sesión es una versión de la ficha, con sus eventos (cada uno con su frase, que
 * genera la API y la web enseña tal cual) y su relato. La 0 es la creación.
 */

/** Los PX del personaje (`ExperienciaPersonaje`): en la ficha (`experiencia` de `GET /personajes/{id}`) y en cada respuesta. */
export interface ExperienciaPersonaje {
    px: number;
    /** El que cuenta para los PX (el NEP; sin él, su nivel de personaje). */
    nivel: number;
    /** Los PX de su nivel y del siguiente (Manual del jugador, tabla 3-2). */
    pxNivelActual: number;
    pxSiguienteNivel: number;
    puedeSubir: boolean;
    /** Cuántos niveles le dan sus PX (con PX para varios se proponen todos, uno detrás de otro). */
    nivelesPorSubir: number;
    sesionAbierta: { numero: number; titulo: string; } | null;
    /**
     * Si quien mira apunta en sus sesiones (y corrige la ficha): solo en `GET /personajes/{id}` (tanda 8p); las respuestas
     * de las sesiones no lo traen (`undefined`) y lo dicen en su `puedeApuntar`.
     */
    puedeApuntar?: boolean;
}

export type TipoEventoSesion =
    | 'alta'
    | 'experiencia'
    | 'experiencia_gastada'
    | 'dinero'
    | 'objeto_obtenido'
    | 'objeto_perdido'
    /** Una poción, las cargas de una varita o un tomo que usa (API 1.94.0). */
    | 'objeto_consumido'
    | 'venta'
    | 'compra'
    /** Una pieza que le hacen en una población o hace él, su recogida y un conjuro que paga allí (API 1.104.0). */
    | 'encargo'
    | 'encargo_recogido'
    | 'conjuro_lanzado'
    | 'conjuro_copiado'
    /** Un conjuro épico que desarrolla con su oro y sus PX (API 1.107.0). */
    | 'conjuro_epico_desarrollado'
    | 'subida_nivel'
    /** La corrección de la ficha del jugador o del máster (fase 6, `PUT /personajes/{id}/ficha`). */
    | 'modificacion'
    | 'correccion_master'
    /** Una plantilla adquirida con el personaje ya creado (fase 7, `POST /personajes/{id}/plantillas`). */
    | 'plantilla_adquirida'
    /** Una plantilla adquirida que se le quita (API 1.112.0, `POST /personajes/{id}/plantillas/perdida`). */
    | 'plantilla_perdida'
    /** Una característica que sube para siempre con deseos (API 1.115.0, `POST /personajes/{id}/cambios-pendientes/{idCambio}/aceptar`). */
    | 'bonificador_inherente'
    /** Una raza mutada adquirida con el personaje ya creado (fase 7, `POST /personajes/{id}/raza-mutada`). */
    | 'raza_mutada_adquirida'
    /** Convertirse en muerto viviente (*Libris Mortis*, pág. 34): la raza mutada con su clase de monstruo, en la misma ruta. */
    | 'conversion_muerto_viviente'
    /** Un nivel perdido con el personaje ya creado (fase 7, segunda tanda, `POST /personajes/{id}/niveles/perdida`). */
    | 'nivel_perdido'
    /** Niveles de una ex clase cambiados por niveles de otra (tanda 8f, `POST /personajes/{id}/niveles/intercambio`). */
    | 'niveles_intercambiados'
    /** Devolver la vida a un muerto viviente de clase de monstruo (*Libris Mortis*, pág. 35; `POST /personajes/{id}/vuelta-a-la-vida`). */
    | 'vuelta_a_la_vida'
    /** Un cuerpo que no es el de su raza, o recuperar el suyo (API 1.123.0, `POST /personajes/{id}/resurreccion` y `…/cuerpo-de-origen`). */
    | 'cuerpo_nuevo'
    /** Un nivel consumido que devuelve un restablecimiento (`POST /personajes/{id}/niveles/restablecimiento`). */
    | 'nivel_restablecido'
    /** El alineamiento o la deidad cambian en juego, una clase cae por su conducta o la recupera con una expiación (solo el máster). */
    | 'cambio_alineamiento'
    | 'caida'
    | 'expiacion'
    /** El compañero aprende un truco o un fin con Trato con animales (contrato: `personajes.md`, «Los trucos del compañero»). */
    | 'truco_ensenado'
    /**
     * La mascota fuera del reciclaje (contrato: `personajes.md`, «La mascota fuera del reciclaje»): se pierde (el compañero se
     * libera o muere; el familiar muere o se abandona), se obtiene otra o se le devuelve la vida. `mascota_plazo_cumplido`
     * apunta que ya pasó la espera para tener otra (el paladín, 30 días) sin llamar todavía a otra.
     */
    | 'mascota_perdida'
    | 'mascota_obtenida'
    | 'mascota_revivida'
    | 'mascota_plazo_cumplido'
    /**
     * El avance de edad de una raza por edades (desde el 2026-12-04; contrato: `personajes.md`, «El avance de edad»): el
     * cumpleaños que apunta el máster y el nivel de dragón (`POST /personajes/{id}/niveles/dragon`).
     */
    | 'cumpleanos'
    | 'nivel_dragon'
    /** Los DG raciales que añade un PNJ cuya raza avanza (API 1.36.0; `POST /personajes/{id}/niveles/dg-racial`). */
    | 'dgs_raciales_anadidos'
    /** Cómo está entre escenas (API 1.106.0): los puntos de golpe, los estados, lo gastado y la muerte; y lo que recupera al descansar. */
    | 'estado'
    | 'descanso'
    | 'nota';

export type ActorRolSesion = 'jugador' | 'master' | 'sistema';

/** Un evento de una sesión (`SesionEvento`). `px` y `po` llevan su signo. */
export interface SesionEvento {
    id: number;
    orden: number;
    tipo: TipoEventoSesion;
    /** La frase para el jugador: la genera la API al guardarlo y no cambia. */
    texto: string;
    actorRol: ActorRolSesion;
    creadoUtc: string | null;
    pxBrutos: number | null;
    pxPenalizacion: number | null;
    px: number | null;
    po: number | null;
    idPersonajeEquipo: number | null;
    idConjuro: number | null;
    idClase: number | null;
    nivelClase: number | null;
    /** Solo el último de una sesión abierta (nunca el `alta`). */
    deshacible: boolean;
}

/** PX, saldo en po y NEP al abrirla y ahora (o al cerrarla); `poInicio` puede faltar en la sesión 0. */
export interface ResumenSesion {
    pxInicio: number | null;
    pxFin: number | null;
    poInicio: number | null;
    poFin: number | null;
    nepInicio: number | null;
    nepFin: number | null;
}

export type EstadoSesion = 'abierta' | 'cerrada';

/** Una sesión (`SesionPersonaje`), como la devuelven las lecturas y las escrituras. */
export interface SesionPersonaje {
    id: number;
    numero: number;
    titulo: string;
    /** `AAAA-MM-DD`. */
    fechaJuego: string | null;
    estado: EstadoSesion;
    /** La sesión 0 sintética de una ficha de antes del historial. */
    sinHistorial: boolean;
    abiertaUtc: string | null;
    cerradaUtc: string | null;
    resumen: ResumenSesion;
    relato: string;
    eventos: SesionEvento[];
    /** Solo para el dueño y el máster (`veNotas`); a los demás, `null`. */
    notas: string | null;
    /** La `RowVersion` de la sesión: va en el cuerpo de la siguiente escritura. */
    version: string;
}

/** `GET /personajes/{id}/sesiones`. */
export interface HistorialSesiones {
    idPersonaje: number;
    puedeApuntar: boolean;
    veNotas: boolean;
    /** Con qué rol apunta (`jugador` o `master`; `null` si no apunta): lo que solo corrige el máster (fase 6). */
    rolActor: 'jugador' | 'master' | null;
    /** Si decide lo que le cambia la ficha para siempre: el máster o, sin él, su dueño (API 1.112.0). */
    decideLaFicha?: boolean;
    experiencia: ExperienciaPersonaje | null;
    /** Cuántos niveles perdidos por consunción de energía le devolvería un restablecimiento (0 si no apunta). */
    nivelesRestablecibles?: number;
    sesiones: SesionPersonaje[];
}

/**
 * `GET /personajes/{id}/sesiones/{numero}`: la sesión con la ficha de esa versión (la de `GET /personajes/{id}`, cruda:
 * la normaliza `PersonajeService.fichaDeApi`) y, para quien apunta, su `entrada` (el cuerpo del alta de esa versión, con
 * sus `niveles`: el punto de partida de la subida de nivel; `null` para quien no apunta).
 */
export interface SesionConFicha {
    sesion: SesionPersonaje;
    ficha: unknown;
    entrada?: PersonajeCreateRequestDto | null;
    /** Para quien apunta: los niveles que ha perdido y siguen perdidos (los de ahora). La subida los mira (el paladín). */
    nivelesPerdidos?: NivelPerdido[];
    /** Para quien apunta: las mascotas que siguen perdidas (una por mascota; contrato, «La mascota fuera del reciclaje»). */
    mascotasPerdidas?: MascotaPerdida[];
    /** Para quien apunta: lo que le costaría perder u obtener cada mascota, ya calculado por la API (`mascotas`, tanda (j)). */
    mascotas?: CosteDeLaMascota[];
    /** Para quien apunta: los niveles de sustitución que no cumplía al tomar cada nivel que tiene (R8, MJ II pág. 197). */
    sustitucionesQueNoCumplia?: SustitucionQueNoCumplia[];
}

/**
 * Un nivel de sustitución que no cumplía cuando tomó ese nivel de su clase (`sustitucionesQueNoCumplia` de `GET
 * …/sesiones/{numero}`): con la ficha de entonces, lo que comprueba la API («Enano»). El reciclaje de un nivel lo bloquea.
 */
export interface SustitucionQueNoCumplia {
    idClase: number;
    nivelClase: number;
    idNivelSustitucion: number;
    faltan: string[];
}

/**
 * Lo que le costaría perder u obtener una mascota (`mascotas` de `GET …/sesiones/{numero}`, contrato «La mascota fuera del
 * reciclaje»), ya calculado por la API: los PX de ahora y los que le quedarían si falla o supera la salvación de Fortaleza,
 * si con ellos baja de nivel, la CD (`null` en el compañero, que no cuesta PX) y lo que cuesta obtenerla.
 */
export interface CosteDeLaMascota {
    mascota: TipoDeMascota;
    tiene: boolean;
    cd: number | null;
    pxAntes: number;
    pxSiFalla: number;
    pxSiSupera: number;
    bajaSiFalla: boolean;
    bajaSiSupera: boolean;
    poObtener: number;
    horasObtener: number | null;
    /**
     * Desde la API 1.58.0 (tanda 8m, E4 de la revisión del máster): lo que cobraría «Corregir la ficha» al añadirla. El
     * familiar, las po de su aptitud si la clase que lo da lo ganó en una subida; si venía del alta, 0. Sin el campo, 0.
     */
    poAlCorregir?: number;
    esperaReemplazo: string | null;
    tarifaPorClase: Array<{ idClase: number; clase: string; nivel: number; px: number; }>;
    /** Desde la API 1.55.0: las clases cuyo siguiente nivel también acaba la espera (`["paladín"]`). */
    esperaHastaNivel?: string[];
    /** Desde la API 1.55.0: la penalización a las tiradas de ataque y de daño mientras no tiene otra (−1), o `null`. */
    penalizacionPerdida?: number | null;
}

/**
 * Las mascotas, como en el contrato: la de los eventos de la mascota y la del hueco del reciclaje (`hueco.mascota`); la
 * montura, desde la API 1.54.0 (tanda 8i).
 */
export type TipoDeMascota = 'companero' | 'familiar' | 'montura';
/** Todas, en su orden (el compañero animal, el familiar y la montura). */
export const TIPOS_DE_MASCOTA: readonly TipoDeMascota[] = ['companero', 'familiar', 'montura'];
export type CausaMascotaPerdida = 'muerte' | 'liberacion' | 'abandono';
export type SalvacionMascota = 'superada' | 'fallada';

/**
 * Una mascota que sigue perdida (`mascotasPerdidas` de `GET …/sesiones/{numero}`): sin las deshechas, las revividas ni las
 * que ya tienen otra, salvo si aún deja su penalización (desde la API 1.56.0: el −1 de la montura dura el plazo). `revivible`,
 * la que murió con el hueco libre; `esperaReemplazo`, el plazo mientras siga la espera («un año y un día»), o `null`.
 */
export interface MascotaPerdida {
    idEvento: number;
    mascota: TipoDeMascota;
    nombre: string;
    idMonstruo: number;
    idPlantilla: number;
    causa: CausaMascotaPerdida | null;
    revivible: boolean;
    esperaReemplazo: string | null;
    /** Desde la API 1.55.0: las clases cuyo siguiente nivel también acaba la espera (`["paladín"]`); `[]` sin ninguna. */
    esperaHastaNivel?: string[];
    /** Desde la API 1.55.0: la penalización del amo durante el plazo (−1 a las tiradas de ataque y de daño con armas), o `null`. */
    penalizacion?: number | null;
}

/** Un nivel de clase perdido (`nivelesPerdidos` de `GET …/sesiones/{numero}`), con las clases que tenía al perderlo. */
export interface NivelPerdido {
    idClase: number;
    nivelClase: number;
    ordenConocido: boolean;
    clasesAnteriores: number[];
    /**
     * La causa de la pérdida y si un restablecimiento lo devuelve ahora (desde el 2026-11-13). El perdido al convertirse en
     * muerto viviente (`conversion`) no se restablece nunca.
     */
    causa?: CausaNivelPerdido | null;
    restablecible?: boolean;
}

/**
 * El reciclaje de la subida (*Manual del jugador II*, págs. 194-196; `docs/publica/endpoints/personajes.md`, «Subida de
 * nivel», «El reciclaje»): una sola cosa elegida antes, cambiada por otra antes de añadir nada del nivel nuevo. En la dote,
 * `quita.orden` es el nivel de su registro en que la eligió (1, 2…, el orden de `ficha.niveles`), o `null` si no se sabe.
 */
export type ReciclajeSubidaDto =
    | { tipo: 'dote'; quita: { idDote: number; idExtra: number; orden: number | null; }; pone: { idDote: number; idExtra: number; }; }
    | { tipo: 'idioma'; quita: { idIdioma: number; }; pone: { idIdioma: number; }; }
    | { tipo: 'rangos'; quita: { idHabilidad: number; idExtra: number; }; pone: { idHabilidad: number; idExtra: number; }; rangos: number; }
    | { tipo: 'conjuros'; cambios: Array<{ idClase: number; olvida: number; aprende: number; }>; }
    | {
        tipo: 'rasgo';
        /** Un grupo opcional de la tabla de la clase (`grupo`) o una aptitud suya con «Elegir» (`idEspecial`). */
        hueco: { idClase: number; nivelClase: number; grupo: number; } | { idClase: number; nivelClase: number; idEspecial: number; };
        quita: OpcionRasgoDto;
        pone: OpcionRasgoDto;
    }
    /** Un dominio de una clase que los da (R3, segunda tanda): uno que tiene por otro que puede elegir. */
    | { tipo: 'rasgo'; hueco: { idClase: number; dominio: true; }; quita: { dominio: number; }; pone: { dominio: number; }; }
    /** La escuela del mago (R3, segunda tanda): la especialización y las prohibidas juntas; `especialista: null`, generalista. */
    | { tipo: 'rasgo'; hueco: { idClase: number; escuela: true; }; quita: { escuela: EscuelaRasgoDto; }; pone: { escuela: EscuelaRasgoDto; }; }
    /** La mascota (R3, tercera tanda): el compañero animal o el familiar, otra criatura de la misma elección. */
    | { tipo: 'rasgo'; hueco: { idClase: number; mascota: TipoDeMascota; }; quita: { mascota: MascotaRasgoDto; }; pone: { mascota: MascotaRasgoDto; }; }
    /**
     * Un nivel de clase por un nivel de sustitución de ese nivel, al revés o por el de otro juego (R8, segunda tanda; MJ II,
     * pág. 197): `null`, el estándar. `traspaso`, hasta 4 rangos a una habilidad de clase que añade el nivel nuevo.
     */
    | {
        tipo: 'nivel_sustitucion';
        hueco: { idClase: number; nivelClase: number; };
        quita: { idNivelSustitucion: number | null; };
        pone: { idNivelSustitucion: number | null; };
        traspaso?: { quita: { idHabilidad: number; idExtra: number; }; pone: { idHabilidad: number; idExtra: number; }; rangos: number; };
    };

/** La criatura de la mascota en el reciclaje: su monstruo y su plantilla (sin plantilla, 0). */
export interface MascotaRasgoDto {
    idMonstruo: number;
    idPlantilla: number;
}

/** La especialización del mago en el reciclaje: la escuela especialista (`null`, generalista) y sus prohibidas. */
export interface EscuelaRasgoDto {
    especialista: number | null;
    prohibidas: number[];
}

/** Una opción de un hueco de rasgo de clase: su aptitud, su dote o las dos (la aptitud que da a elegir una dote). */
export interface OpcionRasgoDto {
    especial: { id: number; idExtra: number; } | null;
    dote: { id: number; idExtra: number; } | null;
}

/** El cuerpo de `POST /personajes/{id}/niveles`: la ficha completa con un nivel más, la clase y la tirada de PG. */
export interface SubidaNivelDto {
    idClase: number;
    /** La tirada del DG nuevo y todas las que se hicieron (sin DG, sin `pg`). */
    pg?: { tirada: number; tiradas?: number[]; };
    ficha: PersonajeCreateRequestDto;
    version: string;
    /** Lo que recicla (opcional); la `ficha` ya trae el cambio. */
    reciclaje?: ReciclajeSubidaDto;
}

/** Lo que responde la subida: la sesión, los PX y la subida (cuántos niveles le quedan por subir). */
export interface RespuestaSubidaNivel {
    sesion: SesionPersonaje;
    experiencia: ExperienciaPersonaje | null;
    subida: { idEvento: number; numeroSesion: number; nivel: number; nivelesPorSubir: number; };
}

/** Lo que responde cada escritura: la sesión con su `version` nueva y los PX de ahora. */
export interface RespuestaSesion {
    sesion: SesionPersonaje;
    experiencia: ExperienciaPersonaje | null;
    /** En los eventos y las compras. */
    idEvento?: number | null;
    /** Lo que un PNJ se ha saltado de la política de su campaña (eventos, compras y subida; desde el 2026-11-12). */
    reglasIgnoradas?: ReglaIgnorada[];
    /** En deshacer. */
    deshecho?: { id: number; tipo: TipoEventoSesion; texto: string; } | null;
    /** Cómo está ahora, en `estado` y `descanso`; `null`, si la respuesta no lo trae. */
    comoEsta?: ComoEsta | null;
    /** Las piezas que no se han podido gastar. */
    noGastados?: NoGastado[];
    /** Lo que le ha devuelto un descanso (API 1.134.0). */
    recupera?: LoRecuperado | null;
}

/** El cuerpo de `PUT /personajes/{id}/ficha`: la ficha completa con lo corregido (fase 6). */
export interface CorreccionFichaDto {
    ficha: PersonajeCreateRequestDto;
    version: string;
    /** Por qué se corrige (como mucho `MAXIMO_MOTIVO_CORRECCION`). */
    motivo?: string;
    /** Desde la API 1.58.0: las po del familiar que se añade (`poAlCorregir`) las paga otro. */
    poPagadasPorOtro?: boolean;
}

/** Lo que responde la corrección: la sesión donde queda, los PX y su evento. */
export interface RespuestaCorreccion extends RespuestaSesion {
    correccion: { idEvento: number; numeroSesion: number; };
}

/** El cuerpo de `POST /personajes/{id}/plantillas`: la ficha completa con la plantilla aplicada (fase 7). */
export interface AdquirirPlantillaDto {
    idPlantilla: number;
    ficha: PersonajeCreateRequestDto;
    version: string;
    /** Lo que salió en cada DG que añade la plantilla (los del animal de un licántropo); sin DG nuevos, nada. */
    pg?: { tiradas: number[]; };
    /** Las po que cuesta adquirirla las paga otro (un mecenas, o ya se apuntaron): no salen de su saldo. */
    poPagadasPorOtro?: boolean;
}

/**
 * Lo que costó adquirir una raza mutada (`razaMutada.coste` de la respuesta): `px`, los que pagó; `po`, lo que salió de su
 * saldo; `poCoste`, lo que costaba.
 */
export interface CosteCobrado {
    px: number;
    po: number;
    poCoste: number;
    poPagadasPorOtro: boolean;
}

/** Lo que puede pedir un cambio pendiente, lo que esta web conoce; uno de otro tipo llega igual y solo se puede descartar. */
export type QueCambiaLaFicha = 'adquiere_plantilla' | 'pierde_plantilla' | 'adquiere_raza' | 'deja_de_jugarse' | 'sube_caracteristica' | 'vuelve_a_la_vida' | 'recupera_nivel' | 'recibe_objeto'
    | 'recupera_cuerpo' | 'cambia_de_especie';

/** El cuerpo con el que ha vuelto a la vida en la partida: `raza` nula, falta que la elija quien decide la ficha; `tirada`, el d100, si se tiró. */
export interface CuerpoDeLaPartida {
    raza: { id: number; nombre: string } | null;
    tirada: number | null;
}

/** Lo que le ha pasado jugando y falta aceptar en su ficha (`GET /personajes/{id}/cambios-pendientes`). */
export interface CambioPendiente {
    idCambio: number;
    que: QueCambiaLaFicha;
    /** La plantilla, la raza mutada o la característica que pide, o el conjuro con el que ha vuelto a la vida o recupera un nivel; `null` si deja de ser un personaje (`criatura`) o recibe un objeto. */
    en: { id: number; nombre: string } | null;
    /** Como qué se levanta quien deja de ser un personaje. */
    criatura: string | null;
    /** El bonificador inherente con el que se queda la característica que sube, o lo más que puede valer, en po, el objeto que recibe. */
    valor: number | null;
    /** Con un conjuro que da otro cuerpo, el que le tocó (API 1.125.0); `null` en lo demás y si la API no lo dice. */
    cuerpo: CuerpoDeLaPartida | null;
    /** Cómo cambia de especie (API 1.127.0): solo en `cambia_de_especie`. */
    via?: ViaDelCambio;
    /** El objeto que recibe puede ser mágico: lo ha dicho quien dirige (API 1.121.0). */
    conMagia: boolean;
    /** `incuba`: aún puede evitarse, y el personaje no lo sabe. */
    estado: 'incuba' | 'listo';
    /** Ya se puede aceptar: está `listo`, o está muerto y se levantará si nadie lo devuelve a la vida. */
    sePuedeAceptar: boolean;
    texto: string;
    causa: string | null;
    /** Cómo se evita, cada forma con su frase. */
    seEvita: string[];
}

export interface ViaDelCambio {
    clave: string;
    nombre: string;
}

/** Una forma de cambiar de especie (`cambiosDeEspecie` de `GET /conjuros/vuelta-a-la-vida`, API 1.127.0). */
export interface ViaDeEspecie extends ViaDelCambio {
    /** La única raza a la que lleva; `null`, la que se elija. */
    raza: { id: number; nombre: string } | null;
    traeDoteYPuntosDeLaRaza: boolean;
    conservaPredilectas: boolean;
    /** Fuerza, Destreza y Constitución pasan a ser las medias de la especie. */
    caracteristicasMedias: boolean;
    cuesta: {
        po: number;
        /** Las po por cada nivel de lanzador y cada punto de NEP de la raza. */
        poPorNep: number;
        nivelDeLanzadorMinimo: number;
        /** `px`, `niveles`, `igualar` (los niveles de más) o, si no cuesta nada de eso, vacío. */
        paga: string;
        pxMinimos: number;
    };
    manual: string;
    pagina: string;
}

/** Lo que dice quien cambia el cuerpo de un personaje cuando la API lo pide (`409 cuerpo_sin_calcular`). */
export interface RespuestasDelCuerpo {
    rasgos?: number[];
    pg?: { tiradas?: number[]; /** La suma de lo que salió en los que pierde, sin la Constitución. */ deSusDados?: number; };
    deja?: { dotes?: { idDote: number; idExtra?: number; }[]; rangos?: { idHabilidad: number; idExtra?: number; rangos: number; }[]; };
}

/** El cuerpo de `POST /personajes/{id}/cuerpo`. */
export interface CambiarDeEspecieDto extends Omit<RespuestasDelCuerpo, 'rasgos'> {
    version: string;
    cuerpo: { via: string; raza?: number; rasgos?: number[]; sinAjusteDeNivel?: boolean; };
    poPagadasPorOtro?: boolean;
    concepto?: string;
}

/** Un conjuro que devuelve la vida (`GET /conjuros/vuelta-a-la-vida`). */
export interface ConjuroVueltaALaVida {
    id: number;
    nombre: string;
    pierdeNivel: boolean;
    /** Con cuántos puntos de golpe vuelve (API 1.134.0): todos, uno por dado de golpe o los de `pg`. */
    vuelveCon?: { pg: number | null; porDadoDeGolpe: boolean; entero: boolean; estable: boolean; } | null;
    /** La tabla del cuerpo en el que vuelve (d100), si es otro. */
    cuerpo: {
        /** El tipo de criatura al que vale la tabla; `null`, a cualquiera. */
        idTipoDeLaTabla: number | null;
        /** `raza` nula: la elige quien dirige. */
        tabla: { desde: number; hasta: number; raza: { id: number; nombre: string } | null; }[];
    } | null;
}

/** El cuerpo de `POST /personajes/{id}/resurreccion`. */
export interface VolverALaVidaDto {
    conjuro: string;
    version: string;
    concepto?: string;
    /** Con un conjuro que cambia el cuerpo: `tirada` o `raza`, una de las dos, o ninguna si es el que le tocó en la partida; todo menos la tirada, solo quien decide la ficha. */
    cuerpo?: { tirada?: number; raza?: number; conserva?: number[]; sinAjusteDeNivel?: boolean; };
    /** Cómo vuelve, si no es como dice el conjuro. */
    comoEsta?: { pg: number; };
}

/** Lo que cambió con el cuerpo (`vuelta.cuerpo`). */
export interface CambioDeCuerpo {
    raza: { id: number; nombre: string };
    era: { id: number; nombre: string };
    tirada: number | null;
    nepAntes: number | null;
    nepDespues: number | null;
    plantillasPerdidas: string[];
    dotesSinPrerrequisitos: string[];
    avisos: string[];
}

/** Lo que cambió al cambiar de especie (`cambio`). */
export interface CambioDeEspecie extends Omit<CambioDeCuerpo, 'tirada' | 'plantillasPerdidas'> {
    coste: CosteDePlantillaCobrado | null;
    pxAntes: number;
    pxDespues: number;
    /** Lo que gana y aún tiene que elegir en su ficha. */
    porElegir: { dotes: number; puntosDeHabilidad: number; };
}

/** El cuerpo de `POST /personajes/{id}/plantillas/perdida`. */
export interface PerderPlantillaDto {
    idPlantilla: number;
    /** La de la sesión de juego abierta. */
    version: string;
    /** La clave de una de las suyas (`Plantilla.Se_pierde`) u `CAUSA_OTRA`; sin ella, la licantropía que se cura o la que pide un cambio pendiente. */
    causa?: string;
    /** Obligatorio con `CAUSA_OTRA`. */
    concepto?: string;
    /** Su ficha sin la plantilla, si la API no sabe cómo era (`409`). */
    ficha?: PersonajeCreateRequestDto;
}

/** La `causa` de perder una plantilla por algo que no dice su regla. */
export const CAUSA_OTRA = 'otra';

/** Lo que cambió al perder una plantilla (`plantillaPerdida`). */
export interface PlantillaPerdida {
    plantilla: { id: number; nombre: string; };
    nepAntes: number | null;
    nepDespues: number | null;
    /** Los nombres de los rasgos suyos que se quedan para siempre. */
    conserva: string[];
    /** Lo que no le cuadra, si subió de nivel con ella. */
    porRevisar: string[];
}

/** Lo que costó adquirir una plantilla (`plantilla.coste` de la respuesta): el de la raza mutada y los niveles que perdió. */
export interface CosteDePlantillaCobrado extends CosteCobrado {
    niveles: number;
}

/**
 * El cuerpo de `POST /personajes/{id}/niveles/dragon` (desde el 2026-12-04): el paso al que pasa, una tirada por cada DG
 * nuevo y la ficha completa en su paso nuevo, con las mismas clases y niveles de clase.
 */
export interface NivelDeDragonDto {
    idPasoEdad: number;
    pg: { tiradas: number[]; };
    ficha: PersonajeCreateRequestDto;
    version: string;
}

/** Lo que responde el nivel de dragón: la sesión, los PX y el siguiente (con varios pendientes, aún `pendiente`). */
export interface RespuestaNivelDeDragon extends RespuestaSesion {
    nivelDragon: {
        idEvento: number; numeroSesion: number; nivel: number; nivelesPorSubir: number;
        nivelDeDragon: NivelDeDragonPersonaje | null;
    };
}

/**
 * El cuerpo de `POST /personajes/{id}/niveles/dg-racial` (API 1.36.0): los DG raciales totales que tendrá (uno de
 * `avanceDgDisponible.opciones`), una tirada por cada DG nuevo y la ficha completa con ellos, con las mismas clases.
 */
export interface DgRacialDto {
    dgs: number;
    pg: { tiradas: number[]; };
    ficha: PersonajeCreateRequestDto;
    version: string;
    concepto?: string;
}

/** Lo que responde: la sesión, los PX (que no cambian), los DG de antes y de ahora, su nivel y lo que le queda por avanzar. */
export interface RespuestaDgRacial extends RespuestaSesion {
    dgRacial: {
        idEvento: number; numeroSesion: number; dgsAntes: number; dgs: number; nivel: number;
        avanceDgDisponible: AvanceDgDisponiblePersonaje | null;
    };
}

/** Lo que responde la adquisición: la sesión donde queda, los PX (que no cambian) y el NEP de antes y de ahora. */
export interface RespuestaPlantilla extends RespuestaSesion {
    plantilla: {
        idEvento: number; numeroSesion: number; id: number; nombre: string; nepAntes: number | null; nepDespues: number | null;
        coste: CosteDePlantillaCobrado | null;
    };
}

/** Como mucho, los caracteres del concepto de una raza mutada adquirida («El Rito del Renacimiento…»). */
export const MAXIMO_CONCEPTO_RAZA_MUTADA = 150;

/**
 * El cuerpo de `POST /personajes/{id}/raza-mutada` (fase 7): la ficha completa con la mutación aplicada (la raza mutada en
 * `personaje.idRaza` y la de antes en `personaje.idRazaBase`). Con un cuerpo que no es el suyo la calcula la API (1.127.0): en
 * lugar de `ficha`, `cuerpo` y `deja`.
 */
export interface AdquirirRazaMutadaDto {
    idRaza: number;
    ficha?: PersonajeCreateRequestDto;
    cuerpo?: { rasgos?: number[]; };
    deja?: RespuestasDelCuerpo['deja'];
    version: string;
    /** Las po que cuesta las paga otro (o ya se apuntaron): no salen de su saldo. */
    poPagadasPorOtro?: boolean;
    /** Texto libre al final de la frase (como mucho `MAXIMO_CONCEPTO_RAZA_MUTADA`). */
    concepto?: string;
    /**
     * Convertirse en muerto viviente (una raza con `Clase_de_monstruo`): la tirada del DG de la clase de monstruo, como en la
     * subida; sin ella si el nivel nuevo es su primer DG (va al máximo).
     */
    pg?: { tirada: number; tiradas?: number[]; } | RespuestasDelCuerpo['pg'];
    /** En la conversión, con el orden de sus niveles por conocer: la clase que pierde el nivel. */
    idClase?: number;
}

/** Lo que dice la respuesta de la conversión en muerto viviente (`razaMutada.conversion`). */
export interface ConversionMuertoViviente {
    /** El nivel que perdió (su clase y el nivel de clase que tenía), o `null` si no tenía niveles de clase. */
    perdida: { clase: { id: number; nombre: string; }; nivelClase: number; } | null;
    claseDeMonstruo: { id: number; nombre: string; };
    pxAntes: number;
    pxDespues: number;
}

/** Lo que responde la adquisición de una raza mutada: la sesión, los PX (que no cambian) y el NEP de antes y de ahora. */
export interface RespuestaRazaMutada extends RespuestaSesion {
    razaMutada: {
        idEvento: number;
        numeroSesion: number;
        raza: { id: number; nombre: string; };
        razaBase: { id: number; nombre: string; };
        nepAntes: number | null;
        nepDespues: number | null;
        coste: CosteCobrado | null;
        /** Si la raza lleva una clase de monstruo (la conversión en muerto viviente); si no, `null`. */
        conversion: ConversionMuertoViviente | null;
        /** Las que ya no puede usar, sobre un cuerpo que no es el suyo. */
        dotesSinPrerrequisitos: string[];
    };
}

/** Las causas de `POST /personajes/{id}/niveles/perdida` (fase 7, segunda tanda), las que valida la API. */
export const CAUSAS_DE_PERDIDA = ['revivir', 'nivel_negativo', 'plantilla', 'experiencia', 'especie', 'otro'] as const;

/** El cuerpo de `POST /personajes/{id}/niveles/perdida`: la ficha sin lo del nivel que pierde (fase 7, segunda tanda). */
export type CausaPerdidaDto = typeof CAUSAS_DE_PERDIDA[number];

/**
 * Las causas de un nivel perdido (`nivelesPerdidos[].causa`): las de la pérdida y la conversión en muerto viviente (que no
 * se pide en esa ruta). Lo que se pierde al devolver la vida a un muerto viviente va con `revivir`.
 */
export const CAUSAS_NIVEL_PERDIDO = [...CAUSAS_DE_PERDIDA, 'conversion'] as const;

export type CausaNivelPerdido = typeof CAUSAS_NIVEL_PERDIDO[number];

export interface PerderNivelDto {
    causa: CausaPerdidaDto;
    /** Con la causa `experiencia`: los PX que pierde (0, el siguiente de una pérdida que baja varios niveles). */
    px?: number;
    /** Texto libre al final de la frase (como mucho 150 caracteres). */
    concepto?: string;
    /** Solo con el orden de sus niveles por conocer: la clase que pierde el nivel. */
    idClase?: number;
    ficha: PersonajeCreateRequestDto;
    version: string;
}

/** Lo que responde perder un nivel: la sesión, los PX de ahora y lo que ha perdido. */
export interface RespuestaPerdida extends RespuestaSesion {
    perdida: {
        idEvento: number;
        numeroSesion: number;
        clase: { id: number; nombre: string; } | null;
        nivelClase: number | null;
        nepAntes: number | null;
        nepDespues: number | null;
        pxAntes: number;
        pxDespues: number;
        constitucion: { antes: number; despues: number; } | null;
    };
}

/**
 * El cuerpo de `POST /personajes/{id}/niveles/intercambio` (reglas épicas, tanda 8f): cambiar `niveles` niveles de la ex
 * clase `idClaseEx` por niveles de `idClase` (el paladín caído que se hace guardia negro), con la ficha completa ya con el
 * cambio y `ficha.niveles` en el orden de después (`services/utils/intercambio-ex-clase.ts`).
 */
export interface IntercambiarNivelesDto {
    idClase: number;
    idClaseEx: number;
    niveles: number;
    /** Texto libre al final de la frase (como mucho 150 caracteres). */
    concepto?: string;
    ficha: PersonajeCreateRequestDto;
    version: string;
}

/** Lo que responde cambiar niveles de una ex clase: la sesión y los niveles de después. */
export interface RespuestaIntercambio extends RespuestaSesion {
    intercambio: {
        idEvento: number;
        numeroSesion: number;
        clase: { id: number; nombre: string; } | null;
        claseEx: { id: number; nombre: string; } | null;
        niveles: number;
        nivelDespues: number;
        nivelExDespues: number;
    };
}

/**
 * El cuerpo de `POST /personajes/{id}/vuelta-a-la-vida` (devolver la vida a un muerto viviente de clase de monstruo,
 * *Libris Mortis*, pág. 35): la ficha completa con la raza de antes y sin los niveles de la clase de monstruo (sin ningún
 * DG, con el 1.er nivel de una clase básica al final de `ficha.niveles`, sin `pg`: va al máximo).
 */
export interface VueltaALaVidaDto {
    /** `true` con *resurrección*, *deseo* o *milagro* (pierde además un nivel); `false` con *resurrección verdadera*. */
    pierdeNivel: boolean;
    /** El conjuro y lo demás, al final de la frase (como mucho `MAXIMO_CONCEPTO_EVENTO`). */
    concepto?: string;
    /** Solo con el orden de sus niveles por conocer y `pierdeNivel`: la clase que pierde el nivel de más. */
    idClase?: number;
    ficha: PersonajeCreateRequestDto;
    version: string;
}

/** Lo que responde devolver la vida: la sesión, los PX de ahora y lo que ha cambiado. */
export interface RespuestaVuelta extends RespuestaSesion {
    vuelta: {
        idEvento: number;
        numeroSesion: number;
        pierdeNivel: boolean;
        razaAntes: { id: number; nombre: string; };
        raza: { id: number; nombre: string; };
        claseDeMonstruo: { id: number; nombre: string; };
        nivelesQuitados: number;
        /** El nivel de más (*resurrección*), o `null` (sin él o con un solo DG, que pierde Constitución). */
        perdida: { clase: { id: number; nombre: string; }; nivelClase: number; } | null;
        constitucion: { antes: number; despues: number; } | null;
        /** Sin ningún DG, el 1.er nivel que gana (su clase); `null` si no. */
        nivelNuevo: { clase: { id: number; nombre: string; }; } | null;
        /**
         * Con niveles de otra clase después, los puestos que bajan y el nivel que pasa a ser su primer DG (o `null`); `null`
         * sin niveles después.
         */
        renumerado: { puestos: number; primerDg: { clase: { id: number; nombre: string; }; nivelClase: number; } | null; } | null;
        nepAntes: number | null;
        nepDespues: number | null;
        pxAntes: number;
        pxDespues: number;
    };
}

export type ConjuroRestablecimiento = 'restablecimiento' | 'restablecimiento_mayor';

/** Hasta cuándo se puede restablecer un nivel (*Manual del jugador*, pág. 284), como se le dice a quien lo confirma. */
export const PLAZO_DEL_RESTABLECIMIENTO = 'Solo si no ha pasado más de 1 día por nivel del lanzador (una semana con el mayor).';

/** El cuerpo de `POST /personajes/{id}/niveles/restablecimiento`: el conjuro y, opcional, el nivel del lanzador. */
export interface RestablecerNivelDto {
    conjuro: ConjuroRestablecimiento;
    nivelLanzador?: number;
    concepto?: string;
    version: string;
}

/** Lo que responde restablecer un nivel: la sesión, los PX de ahora, el nivel que vuelve y cuántos quedan. */
export interface RespuestaRestablecimiento extends RespuestaSesion {
    restablecimiento: {
        idEvento: number;
        numeroSesion: number;
        clase: { id: number; nombre: string; } | null;
        nivelClase: number | null;
        pxAntes: number;
        pxDespues: number;
        quedan: number;
    };
}

/** El cuerpo de abrir una sesión (todo opcional). */
export interface AbrirSesionDto {
    titulo?: string;
    fechaJuego?: string;
    notas?: string;
}

/** El cuerpo de `PATCH …/sesiones/{numero}`: solo lo que llega; `null` borra la fecha o las notas. */
export interface CambiarSesionDto {
    titulo?: string;
    fechaJuego?: string | null;
    notas?: string | null;
}

export type OrigenObjetoObtenido = 'botin' | 'regalo';

/** Los eventos que se apuntan con `POST …/{numero}/eventos` (sin la `version`, que la pone el servicio). */
export type EventoSesionDto =
    | { tipo: 'experiencia'; px: number; concepto?: string; }
    | { tipo: 'experiencia_gastada'; px: number; concepto?: string; }
    | { tipo: 'dinero'; po: number; concepto?: string; }
    | { tipo: 'objeto_obtenido'; origen: OrigenObjetoObtenido; pieza: PersonajeCompraPiezaDto; }
    | { tipo: 'objeto_perdido'; idPersonajeEquipo: number; cantidad?: number; concepto?: string; }
    | { tipo: 'objeto_consumido'; idPersonajeEquipo: number; cantidad?: number; cumpleCondicion?: boolean; concepto?: string; }
    | { tipo: 'venta'; idPersonajeEquipo: number; cantidad?: number; idPoblacion?: number; }
    /** `permitir`: el máster deja lo que no se podría; `cumpleCondicion`: lo que pide el catálogo y no se puede comprobar. */
    | ({ tipo: 'encargo'; quien: QuienHace; permitir?: boolean; cumpleCondicion?: boolean; } & PedidoEncargo)
    | { tipo: 'encargo_recogido'; idEncargo: number; permitir?: boolean; }
    | { tipo: 'conjuro_lanzado'; idPoblacion: number; idConjuro: number; nivelLanzador?: number; concepto?: string; permitir?: boolean; }
    | { tipo: 'conjuro_copiado'; idConjuro: number; idClase: number; }
    /** `divino`, con su magia divina; `sinCoste`, sin cobrarlo: solo el máster (sin campaña, el dueño). */
    | { tipo: 'conjuro_epico_desarrollado'; idConjuro: number; divino?: boolean; sinCoste?: boolean; }
    /** Al menos uno de los dos; `idAlineamiento` es el básico y `deidad` el id (0, sin deidad). */
    | { tipo: 'cambio_alineamiento'; idAlineamiento?: number; deidad?: number; concepto?: string; }
    | { tipo: 'caida'; clases: number[]; motivo: string; dotesElevadas?: boolean; }
    | { tipo: 'expiacion'; clases: number[]; idAlineamiento?: number; voluntaria?: boolean; lanzador?: string; concepto?: string; dotesElevadas?: boolean; }
    | { tipo: 'truco_ensenado'; idTruco: number; concepto?: string; }
    /** `ficha`, sin el último nivel que ganó y sin el familiar, si los PX que pierde le bajan del nivel que le dan. */
    | { tipo: 'mascota_perdida'; mascota: TipoDeMascota; causa: CausaMascotaPerdida; salvacion?: SalvacionMascota; concepto?: string; ficha?: PersonajeCreateRequestDto; idClase?: number; }
    /** El bloque de la mascota con la forma del alta (`companero` o `familiar` de `POST /personajes/add`). */
    | { tipo: 'mascota_obtenida'; mascota: TipoDeMascota; companero?: PersonajeCreateCompaneroDto; familiar?: PersonajeCreateFamiliarDto; montura?: PersonajeCreateMonturaDto; plazoCumplido?: boolean; poPagadasPorOtro?: boolean; concepto?: string; }
    /** `plazoCumplido`, la espera ya pasada, solo si la pérdida la acaba también un nivel (la montura del paladín). */
    | { tipo: 'mascota_revivida'; mascota: TipoDeMascota; plazoCumplido?: boolean; concepto?: string; }
    | { tipo: 'mascota_plazo_cumplido'; mascota: TipoDeMascota; concepto?: string; }
    /** Su edad nueva en años, mayor que la de ahora; solo el máster (sin campaña, el dueño) y en una raza por edades. */
    | { tipo: 'cumpleanos'; edad: number; concepto?: string; }
    /** Cómo queda (contrato, «Cómo está entre escenas»): lo que no va se queda como estaba. */
    | { tipo: 'estado'; comoEsta: ComoEstaDto; concepto?: string; escena?: string; }
    /** Una noche o más, o unas horas. `escena`, única, deja repetir el envío sin apuntarlo dos veces. */
    | ({ tipo: 'descanso'; concepto?: string; escena?: string; } & DescansoDto)
    | { tipo: 'nota'; texto: string; };

/** El cuerpo de `POST …/{numero}/compras` (sin la `version`): añade y cobra del saldo, sin `dineroInicial`. */
export interface CompraSesionDto {
    piezas?: PersonajeCompraPiezaDto[];
    conjurosLibro?: PersonajeCompraConjuroLibroDto[];
    /** La población donde compra; sin ella, el catálogo entero. */
    idPoblacion?: number;
    /** Las piezas mágicas que se lleva del mostrador, por su id (cada una es única). */
    mercancia?: string[];
    /** Lo corriente que no tiene ficha (un poni): se paga y no va a su equipo. */
    sinFicha?: { nombre: string; cantidad: number; }[];
}

/** Lo que dicen los límites del contrato. */
export const MAXIMO_TITULO_SESION = 150;
export const MAXIMO_NOTAS_SESION = 4000;
export const MAXIMO_CONCEPTO_EVENTO = 150;
export const MAXIMO_TEXTO_NOTA = 990;
export const MAXIMO_MOTIVO_CORRECCION = 150;
