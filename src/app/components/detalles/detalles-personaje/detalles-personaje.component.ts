import { razaDelCuerpo } from 'src/app/services/utils/cuerpo';
import { ayudaDelMovimiento, velocidadesDeLaFicha } from 'src/app/services/utils/movimiento-ficha';
import { CambioDePieza } from 'src/app/interfaces/movimiento-ficha';
import { desgloseDeLaVida, filasDeAtaqueDelEquipo, reduccionesConEquipo, vidaConEquipo } from 'src/app/services/utils/equipo-puesto';
import { filasDeResistenciaConjuros } from 'src/app/services/utils/resistencia-conjuros';
import { origenesDeResistenciaTotal, valorDeResistenciaTotal } from 'src/app/services/utils/resistencias-energia';
import { origenesDeVulnerabilidad, textoDeVulnerabilidad } from 'src/app/services/utils/vulnerabilidades-energia';
import { mientrasDureLaEspera, nombreConLaCriaturaDeLaMontura, notaDeLaMonturaDeLaFicha } from 'src/app/services/utils/montura-ficha';
import { fuentesDeLaMascota, textosDeLaMascota } from 'src/app/services/utils/mascota-sesion';
import { Component, DoCheck, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, Type } from '@angular/core';
import { Subscription, firstValueFrom, take } from 'rxjs';
import {
    CasillaFicha,
    DatoFicha,
    DatoFranja,
    EtiquetaFicha,
    caracteristicaPerdida,
    casillasCaracteristicasPersonaje,
    datoFranjaVelocidad,
    dotesVisiblesPersonaje,
    esVisibleEnPersonaje,
    tieneCaracteristicasGeneradas,
    datosVisibles,
    modeloIncarnumFicha,
    ModeloIncarnumFicha,
    sortilegasVisibles,
    textoClasePersonaje, textoExClasePersonaje,
    unirLista,
    unirTipo,
} from 'src/app/components/detalles/ficha';
import { AptitudSortilega } from 'src/app/interfaces/aptitud-sortilega';
import { ArmaNaturalPersonaje } from 'src/app/interfaces/arma-natural';
import { ObjetoSinIdentificar } from 'src/app/interfaces/botin';
import { Clase } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Dote } from 'src/app/interfaces/dote';
import { DoteContextual, DoteLegacy } from 'src/app/interfaces/dote-contextual';
import { EnemigoPredilectoSeleccion } from 'src/app/interfaces/enemigo-predilecto-seleccion';
import { MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { BonificadorDotePersonaje, BonificadoresDotesPersonaje, CaracteristicaPerdidaKey, Personaje, PersonajeNivelLanzadorResumen } from 'src/app/interfaces/personaje';
import { PersonajeEquipoPiezaDto, PersonajeModificadorEquipoDto } from 'src/app/interfaces/personajes-api';
import { RacialDetalle, RacialReferencia } from 'src/app/interfaces/racial';
import { energiaDelRacial } from 'src/app/services/utils/racial-opcionales';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { RegionDetalle } from 'src/app/interfaces/region';
import { SubtipoRef } from 'src/app/interfaces/subtipo';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { ExperienciaPersonaje, RespuestaSesion } from 'src/app/interfaces/sesiones';
import { BotinService } from 'src/app/services/botin.service';
import { ClaseService } from 'src/app/services/clase.service';
import { FichasDescargaBackgroundService } from 'src/app/services/fichas-descarga-background.service';
import { ListaPersonajesService } from 'src/app/services/listas/lista-personajes.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { PlatformSessionService } from 'src/app/services/platform-session.service';
import { RegionService } from 'src/app/services/region.service';
import { UserService } from 'src/app/services/user.service';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { clasesQueLanzan, estaMuerto, reservas, usosDeLoSuyo } from 'src/app/services/utils/como-esta';
import type { PiezasDeComoEsta } from 'src/app/components/sesiones/como-esta/piezas';
import { SesionesService } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { BarraExperiencia, barraExperiencia, fechaSesion, tituloPropioSesion } from 'src/app/services/utils/sesiones-texto';
import { nombreDelBotin } from 'src/app/services/utils/botin-texto';
import { recordarFoco } from 'src/app/services/utils/dialogo';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { nivelDeDragonPendiente } from 'src/app/services/utils/razas-por-edades';
import { textoDadosRaciales } from 'src/app/services/utils/avance-dg';
import { esNombreComodin } from 'src/app/services/utils/comodin';
import { AYUDA_MASCOTA_INACTIVA, NOTA_MASCOTA_INACTIVA } from 'src/app/services/utils/mascota-cupos';
import {
    ayudaDelAlcance,
    casosDeLaPieza,
    desgloseDelArma,
    detallesPiezaEquipo,
    lineasDeFortificacion,
    formatoNumero,
    nombreConCantidad,
    partesEnLinea,
    textoConSigno,
    textoDestrezaMaxima,
    textoEncargoPieza,
    textoEquipadoPieza,
    ayudaDeModificadorEquipo, textoModificadorEquipo,
    textoPeso,
    textoPrecio,
} from 'src/app/services/utils/equipo-texto';
import { aptitudesSinDescripcion } from 'src/app/services/utils/aptitudes-clase';
import { resolverExtraHabilidadVisible } from 'src/app/services/utils/habilidad-extra-visible';
import { origenesDeLaReservaPsionica } from 'src/app/services/utils/reserva-psionica';
import { deCaracteristicaACifras, deCaracteristicaALaCa } from 'src/app/services/utils/modificadores-de-caracteristica';
import { caDeSiempreDeRaciales, camposCaDeLaRaza, partesDeSiempreDeRaciales } from 'src/app/services/utils/habilidades-raciales';
import { caDeDotes } from 'src/app/services/utils/totales-ficha';
import { buildManiobrabilidadInfoSecciones, ManiobrabilidadLike, tieneManiobrabilidadVisible } from 'src/app/services/utils/maniobrabilidad-info';
import { calcularNivelesLanzadorPersonaje } from 'src/app/services/utils/nivel-lanzador-personaje';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { normalizarTexto, toArray, toBoolean, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { LineaDeSangreFicha } from 'src/app/interfaces/linea-de-sangre';
import { textoNivelDeLinea, textoProximoPlazo } from 'src/app/services/utils/lineas-de-sangre';
import { sortilegasDeLasDotes } from 'src/app/services/utils/racial-sortilegas';
import { textoEleccionDeRasgo } from 'src/app/services/utils/racial-progresion';
import { ajusteDePlantillas, dgsRacialesQueCuentan, nivelDeRangosDeLaFicha } from 'src/app/services/utils/nivel-personaje';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import {
    origenesDePartes,
    rangosConGratuitos,
    textoRangosGratuitos,
    sumarPartes,
    textoBonosHabilidad,
    textoElegir10,
    textoDesglose,
    TipoSalvacion,
    totalesPersonaje,
    totalHabilidad,
} from 'src/app/services/utils/personaje-totales';
import { EleccionDeHabilidades } from 'src/app/components/detalles/habilidades-elegidas/habilidades-elegidas.component';
import { clavePorCuenta, guardarPreferenciaLocal, leerPreferenciaLocal } from 'src/app/services/utils/preferencia-local';
import { tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import Swal from 'sweetalert2';
import { destinoEnTablist } from 'src/app/services/utils/teclado';
import { edadesDeLaRaza, etapaEdad, EtapaEdad, textoEnvejecimiento } from 'src/app/services/utils/edad-personaje';
import { esPnj, textoNivelPersonaje, textoVd } from 'src/app/services/utils/tipo-personaje';
import { ayudaEpico } from 'src/app/services/utils/niveles-epicos';
import { infoDelMetodo } from 'src/app/services/utils/metodos-caracteristicas';
import { asociadasTrasCambiar, difiereDeLosDatos } from 'src/app/services/utils/clases-asociadas';
import { etiquetaPenalizacionExperiencia, textoPenalizacionExperiencia } from 'src/app/services/utils/penalizacion-experiencia';
import { filasDeEspaciosEpicos, notaDelConjuroEpico } from 'src/app/services/utils/conjuro-epico';
import { textoCdDeConjuros } from 'src/app/services/utils/reglas-magia';
import { motivosHomebrewGuardado } from 'src/app/services/utils/personaje-oficialidad';
import {
    aptitudesDeEdadPersonaje, AptitudesDeEdadFicha, dominiosRacialesConPoderes, dominiosRacialesPendientes, etiquetasTipoPersonaje,
    lanzamientoRacialPersonaje, LanzamientoRacialFicha, razaConEdadPersonaje, tieneDominiosRaciales
} from '../ficha/personaje-edad';

/** Cómo se enseña la ficha: toda en una página o con pestañas internas (las dos propuestas aprobadas del lienzo). */
export type VistaFicha = 'pagina' | 'pestanas';
export type PestanaFicha = 'combate' | 'habilidades' | 'capacidades' | 'magia' | 'incarnum' | 'equipo' | 'historia' | 'historial';

/** La vista que se recuerda en este navegador, por cuenta (`clavePorCuenta`); sin cuenta, con este sufijo. */
export const PREFIJO_PREFERENCIA_VISTA = 'rol.ficha.vista';
const SUFIJO_SIN_CUENTA = 'sin-cuenta';
export const VISTA_POR_DEFECTO: VistaFicha = 'pestanas';

const NOMBRES_PESTANAS: Record<PestanaFicha, string> = {
    combate: 'Combate',
    habilidades: 'Habilidades',
    capacidades: 'Capacidades',
    magia: 'Magia',
    incarnum: 'Incarnum',
    equipo: 'Equipo',
    historia: 'Historia',
    historial: 'Historial',
};

/**
 * La ficha de una sesión pasada (lienzo de sesiones, pantalla 3): la `ficha` de `GET /personajes/{id}/sesiones/{numero}`,
 * con lo que dice la franja de arriba y hasta dónde llegan las flechas.
 */
interface VersionFicha {
    numero: number;
    /** «Así era tras la sesión 2 · El puente de piedra · 7 nov» (o «Así está en la sesión 3, abierta…»). */
    titulo: string;
    nota: string;
    /** La última sesión (para la flecha de la siguiente). */
    ultima: number;
}

/** Lo que recibe el historial (con carga diferida, por `ngComponentOutlet`): ver `HistorialSesionesComponent`. */
type EntradasHistorial = {
    pj: Personaje;
    clases: Clase[];
    alCambiar: (experiencia: ExperienciaPersonaje | null) => void;
    alVerVersion: (numero: number, ultima: number) => void;
};

/** Una salvación como se enseña: el total y, por separado, la parte de clase, la de varios y la del equipo con sus orígenes. */
interface SalvacionVisible {
    nombre: string;
    total: number;
    desglose: string;
    clase: number;
    claseOrigenes: string;
    varios: number;
    variosOrigenes: string;
    equipo: number;
    equipoOrigenes: string;
    /** El bonificador épico de salvación (la parte «Épico»; reglas épicas, tanda 1). */
    epico: number;
}

const SALVACIONES: { tipo: TipoSalvacion; nombre: string; }[] = [
    { tipo: 'fortaleza', nombre: 'Fortaleza' },
    { tipo: 'reflejos', nombre: 'Reflejos' },
    { tipo: 'voluntad', nombre: 'Voluntad' },
];

interface VentajaVisible {
    nombre: string;
    origen?: string;
}

/** Una fila de una tabla de pares (`ficha-pares`): el nombre con su nota debajo y el valor a la derecha. */
interface FilaPares {
    nombre: string;
    valor: string;
    nota?: string;
    ayuda?: string;
}

/**
 * Una entrada de una lista: el texto, una nota pequeña detrás y un tooltip. `ref` es lo que se abre al pulsarla y
 * `clave`, su id (no se ve; cuenta al comparar dos cálculos).
 */
interface EntradaLista<T = unknown> {
    texto: string;
    nota?: string;
    /** Lo que hay que saber antes que lo demás, en el tono de aviso: una pieza que se está mejorando. */
    aviso?: string;
    /** Lo que solo vale en un caso, una línea cada cosa debajo: «En un crítico, más 1d10 de fuego». */
    casos?: string[];
    ayuda?: string;
    clave?: string;
    ref?: T;
    /** No se pulsa aunque la lista abra sus entradas: su detalle no diría nada (una aptitud sin descripción; tanda 8z). */
    sinDetalle?: boolean;
}

/** Una pieza de su equipo (`ref`) o algo que lleva sin saber qué es. */
interface EntradaPieza extends EntradaLista<PersonajeEquipoPiezaDto> {
    sinIdentificar?: ObjetoSinIdentificar;
}

interface HabilidadFila {
    nombre: string;
    car: string;
    rangos: number;
    total: string;
    nota: string;
    /** La ficha no la guarda: la completa la API al leer, con 0 rangos (`guardada: false`). */
    sinGuardar: boolean;
}

interface LanzadorFila {
    clase: string;
    texto: string;
    detalle: string;
}

/**
 * Todo lo que pinta la ficha, calculado una vez al recibir el personaje. Las dos vistas leen lo mismo; solo cambia la
 * colocación. Las referencias que se abren al pulsar van en `ref`, que no cuenta al comparar dos cálculos.
 */
interface ClaseAsociadaFila {
    idClase: number;
    nombre: string;
    asociada: boolean;
    /** Una clase de PNJ, que nunca es asociada: su casilla no se puede marcar. */
    fija: boolean;
    nota: string;
}

interface ModeloFicha {
    tipoPagina: string;
    tipoPestanas: string;
    etiquetas: EtiquetaFicha[];
    /** Por qué es homebrew la ficha guardada (sus componentes y las reglas que se saltó al crearla); vacío si es oficial. */
    motivosHomebrew: string[];
    creador: { nombre: string; enlace: boolean; } | null;
    datos: DatoFicha[];
    franja: DatoFranja[];
    caracteristicas: CasillaFicha[];
    casillasPagina: CasillaFicha[];
    salvaciones: FilaPares[];
    defensa: FilaPares[];
    /** Lo que sus rasgos suman solo en un caso (el +1 al ataque contra orcos), aparte de la CA y el ataque. */
    bonificadoresCondicionales: FilaPares[];
    presaIniciativa: FilaPares[];
    defensasEspeciales: FilaPares[];
    /** Lo que suman sus dotes cada vez que las tiene (`bonificadoresDotes`): al ataque, al daño, a la RC, a la velocidad y a la CA. */
    bonificadoresDotes: FilaPares[];
    /** Lo que sus rasgos dan siempre a todas las tiradas de ataque (`bonificadoresRasgos`), que el ataque base no lleva. */
    bonificadoresRasgos: FilaPares[];
    /** Lo que suma siempre a sus ataques y a su daño lo que lleva puesto. */
    bonificadoresEquipo: FilaPares[];
    /** Su reserva de puntos de poder (`reservaPsionica`), si no es solo la de una clase, que ya se ve en ella. */
    reservaPsionica: FilaPares[];
    enemigos: FilaPares[];
    habilidades: HabilidadFila[];
    habilidadesConRangos: HabilidadFila[];
    verHabilidades: boolean;
    dotes: EntradaLista<DoteLegacy>[];
    aptitudes: EntradaLista<string>[];
    /** Los totales de los especiales que se suman entre clases (`gradosSumados`): «Ataque furtivo 5d6 (Pícaro 3, Asesino 2)». */
    gradosSumados: FilaPares[];
    /** Sus armas naturales, ya resueltas por la API (`armasNaturales`: raza, aptitudes y plantillas, por forma). */
    armasNaturales: ArmaNaturalPersonaje[];
    raciales: EntradaLista<RacialReferencia>[];
    rasgosTipo: EntradaLista<Rasgo>[];
    plantillas: EntradaLista<any>[];
    /** Las clases de un PNJ y si cuentan como asociadas para su VD (fase 5, tanda 4); vacío si no cuentan. */
    clasesAsociadas: ClaseAsociadaFila[];
    ventajas: EntradaLista<VentajaVisible>[];
    idiomas: EntradaLista[];
    magia: DatoFicha[];
    lanzadores: LanzadorFila[];
    /** Dragones jugables: el lanzamiento racial y las aptitudes con su cifra y su CD a su edad; `null` si no tiene. */
    lanzamientoRacial: LanzamientoRacialFicha | null;
    /** De dónde salen sus espacios épicos y los conjuros épicos que ha desarrollado. */
    epicos: { espacios: FilaPares[]; conjuros: EntradaLista<number>[]; } | null;
    aptitudesEdad: AptitudesDeEdadFicha | null;
    conjuros: EntradaLista<Conjuro>[];
    sortilegas: EntradaLista<AptitudSortilega>[];
    /** Magic of Incarnum: lo que calcula la API (`incarnum`) y la formación de partida; `null` si no tiene nada. */
    incarnum: ModeloIncarnumFicha | null;
    piezas: EntradaPieza[];
    equipo: DatoFicha[];
    carga: DatoFicha[];
    modificadoresEquipo: EntradaLista[];
    sinEquipo: boolean;
    familiares: EntradaLista<MonstruoDetalle>[];
    companeros: EntradaLista<MonstruoDetalle>[];
    /** La montura especial (`montura` de la ficha, desde la API 1.55.0), con sus valores. */
    monturas: EntradaLista[];
    /** «Montura», «Siervo infernal»: el nombre de la aptitud que la da (E3 de la revisión de la 8k). */
    tituloMontura: string;
    /** Lo que pierde por una mascota perdida que aún no ha reemplazado (`penalizacionesPorMascota`): aparte, no se suma. */
    penalizacionesMascota: FilaPares[];
    personalidad: string;
    contexto: string;
    multimedia: boolean;
    pestanas: { id: PestanaFicha; nombre: string; }[];
}

/**
 * La nota de lo que ha perdido por una ex clase (`Perdida_por`): «perdida (ex paladín)»; sin ninguna, vacía. La usan las
 * aptitudes y, desde la tanda 9 (C1 de su revisión), las dotes de la tabla que pierde la clase ex.
 */
function notaDePerdida(perdidaPor: readonly string[] | null | undefined): string {
    const nombres = (perdidaPor ?? []).map((nombre) => nombre.toLowerCase()).join(', ');
    return nombres ? `perdida (${nombres})` : '';
}

/**
 * Las filas de lo que suman sus dotes (`bonificadoresDotes` de la ficha): una por cosa a la que suman (con el arma elegida,
 * una por arma), con el total y las dotes en la nota. «Ataque (Espada larga) +3 · Soltura épica con un arma».
 */
function filasDeBonificadoresDotes(bonificadores: BonificadoresDotesPersonaje | null | undefined): FilaPares[] {
    if (!bonificadores)
        return [];
    const filas = (nombre: string, lista: BonificadorDotePersonaje[], conExtra: boolean, valor: (total: number) => string): FilaPares[] => {
        const grupos = new Map<string, BonificadorDotePersonaje[]>();
        lista.forEach((item) => {
            const clave = conExtra ? `${item.extra ?? ''}` : '';
            grupos.set(clave, [...(grupos.get(clave) ?? []), item]);
        });
        return [...grupos.entries()].map(([extra, items]) => ({
            nombre: extra.length > 0 ? `${nombre} (${extra})` : nombre,
            valor: valor(items.reduce((total, item) => total + item.valor, 0)),
            nota: [...new Set(items.map((item) => item.origen))].join(', '),
        }));
    };
    return [
        ...filas('Ataque', bonificadores.ataque, false, textoConSigno),
        ...filas('Ataque', bonificadores.ataqueArma, true, textoConSigno),
        ...filas('Daño', bonificadores.danoArma, true, textoConSigno),
        ...filas('Resistencia a conjuros', bonificadores.resistenciaConjuros, false, textoConSigno),
        ...filas('Velocidad', bonificadores.correr, false, (total) => `${textoConSigno(total)}'`),
        ...filas('Armadura natural', bonificadores.armaduraNatural, false, textoConSigno),
        ...filas('CA', bonificadores.ca, false, textoConSigno),
    ].filter((fila) => fila.valor !== '+0');
}

/** Lo que sus rasgos dan siempre al ataque: una fila con el total y los rasgos en la nota (la criatura arquetípica, +25). */
function filasDeBonificadoresRasgos(pj: Personaje): FilaPares[] {
    const partes = pj.Bonificadores_ataque_rasgos ?? [...partesDeSiempreDeRaciales(pj.Raciales, 'ataque'), ...deCaracteristicaACifras(pj, 'ataque')];
    return partes.length === 0 ? [] : [{
        nombre: 'Ataque',
        valor: textoConSigno(partes.reduce((total, parte) => total + parte.valor, 0)),
        nota: partes.map((parte) => parte.origen).join(', '),
    }];
}

/** La reserva de puntos de poder: su total y de dónde sale en la nota; sin fila si es solo la de una clase. */
function filasDeLaReservaPsionica(reserva: Personaje['Reserva_psionica']): FilaPares[] {
    const nota = origenesDeLaReservaPsionica(reserva);
    return reserva && nota !== null ? [{ nombre: 'Total', valor: `${reserva.total}`, nota }] : [];
}

/** Un desglose de varias líneas (los tooltips) en una sola, para la nota de una fila: «Destreza +2 · Varios +1». */
function enLinea(texto: string): string {
    return texto.replace(/\n/g, ' · ');
}

/** Al comparar dos cálculos (en la vista previa de la creación) no cuentan las referencias, solo lo que se ve. */
function sinReferencias(clave: string, valor: unknown): unknown {
    return clave === 'ref' ? undefined : valor;
}

let siguienteId = 0;

/** La franja de los dominios de su raza que faltan (`avisoDominiosRaciales`). */
export interface AvisoDominiosRaciales {
    titulo: string;
    detalle: string;
    boton: string;
    /** Con una sesión abierta, el botón abre «Corregir la ficha»; sin ella, lleva al historial. */
    conSesion: boolean;
}

@Component({
    selector: 'app-detalles-personaje',
    templateUrl: './detalles-personaje.component.html',
    styleUrls: ['./detalles-personaje.component.sass'],
    standalone: false
})
export class DetallesPersonajeComponent implements OnInit, OnChanges, DoCheck, OnDestroy {
    private pjData!: Personaje;

    @Input()
    set pj(value: Personaje) {
        // Una ficha nueva desde fuera deja la versión que se estuviera viendo.
        this.version = null;
        this.pjActual = null;
        this.pjData = value;
        this.actualizarSesiones();
        if (this.iniciado)
            this.calcular();
    }

    get pj(): Personaje {
        return this.pjData;
    }

    @Input() clasesCatalogo: Clase[] = [];
    @Input() mostrarBotonGenerarPdf = true;
    @Input() esPreviewNuevoPersonaje = false;
    @Input() caracteristicasConfirmadas = false;

    /** Lo que pinta la ficha (ver `ModeloFicha`). */
    m: ModeloFicha = this.modeloVacio();
    vista: VistaFicha = VISTA_POR_DEFECTO;
    pestana: PestanaFicha = 'combate';
    verTodasHabilidades = false;
    readonly idFicha = `ficha-personaje-${++siguienteId}`;

    nivelPersonaje = 0;
    readonly nivelDisclaimer = 'Nivel de personaje: suma de niveles de clase y ajustes de nivel (raza y plantillas). No incluye los DG raciales adicionales.';
    readonly nepDisclaimer = 'Nivel efectivo de personaje: suma del nivel de sus clases, los DG extra y los ajustes de nivel. Es el que fija el oro inicial o el nivel de encuentro.';
    readonly velDisclaimer = 'Medido en pies: 5 pies equivalen a una casilla.';
    caDisclaimer = '';
    iniciativa = '+0';
    iniciativaDesglose = '';
    presa = '+0';
    presaDesglose = '';
    presaDisponible = false;
    salvacionesVisibles: SalvacionVisible[] = [];
    actualizandoVisibilidad = false;
    actualizandoArchivado = false;
    cambiandoClasesAsociadas = false;
    cambiandoPieza = false;
    eligiendoHabilidades = false;
    mostrarInfoManiobrabilidad = false;
    etiquetaCreador = 'Desconocido';
    perfilPublicoDisponible = false;
    nivelesLanzador: PersonajeNivelLanzadorResumen[] = [];

    // Sesiones (lienzo de sesiones, pantallas 1 y 3): la barra de experiencia, el historial y la ficha de una versión.
    /** La barra de PX, de `experiencia` de la ficha (y de cada respuesta de las sesiones); `null` sin ella. */
    barra: BarraExperiencia | null = null;
    /** La sesión pasada que se está viendo; `null`, la ficha de ahora. */
    version: VersionFicha | null = null;
    cargandoVersion = false;
    /** El historial, que se carga al abrir su pestaña (o al pedirlo en la vista de página). */
    historialComponente: Type<unknown> | null = null;
    historialEntradas: EntradasHistorial | null = null;
    private experiencia: ExperienciaPersonaje | null = null;

    // El botín de su campaña y lo que lleva sin identificar, con carga diferida.
    botinComponente: Type<unknown> | null = null;
    sinIdentificarComponente: Type<unknown> | null = null;
    /** Lo que se está mirando de lo que lleva sin identificar. */
    sinIdentificarEntradas: Record<string, unknown> | null = null;
    /** La ficha de ahora mientras se ve una versión. */
    private pjActual: Personaje | null = null;
    private subidasSub?: Subscription;

    private iniciado = false;
    private firma = '';
    private cuentaPreferencia: string | null | undefined = undefined;
    private regionesSub?: Subscription;
    private clasesSub?: Subscription;
    private sesionSub?: Subscription;
    private catalogoRegiones: RegionDetalle[] = [];
    private clasesCatalogoInterno: Clase[] = [];

    constructor(
        private fichasDescargaBgSvc: FichasDescargaBackgroundService,
        private claseSvc: ClaseService,
        private pSvc: PersonajeService,
        private listaPersonajesSvc: ListaPersonajesService,
        private regionSvc: RegionService,
        private userSvc: UserService,
        private platformSessionSvc: PlatformSessionService,
        private hostElement: ElementRef<HTMLElement>,
        private sesionesSvc: SesionesService,
        private puertaSubida: SubidaNivelPuertaService,
        private botinSvc: BotinService,
    ) { }

    ngOnInit(): void {
        this.iniciado = true;
        this.leerVistaGuardada();
        // La cuenta puede confirmarse después de abrir la ficha: entonces se lee su preferencia.
        this.sesionSub = this.platformSessionSvc.estado$?.subscribe(() => this.leerVistaGuardada());
        this.cargarCatalogoRegiones();
        this.cargarCatalogoClasesSiNecesario();
        // Cuando la subida de nivel (fase 4) guarda un nivel de este personaje, su ficha se vuelve a leer.
        this.subidasSub = this.puertaSubida.subidasHechas$.subscribe((id) => {
            if (id === toNumber(this.fichaActual?.Id))
                void this.recargarFicha();
        });
        this.calcular();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.iniciado)
            return;
        if (changes['clasesCatalogo'])
            this.cargarCatalogoClasesSiNecesario();
        if (changes['clasesCatalogo'] || changes['esPreviewNuevoPersonaje'] || changes['caracteristicasConfirmadas'])
            this.calcular();
    }

    /**
     * La vista previa de la creación cambia el personaje sin sustituirlo: allí se recalcula en cada revisión y la ficha
     * solo se vuelve a pintar si cambia algo de lo que se ve. La ficha de la API no cambia por dentro.
     */
    ngDoCheck(): void {
        if (this.iniciado && this.esPreviewNuevoPersonaje)
            this.calcular();
    }

    ngOnDestroy(): void {
        this.regionesSub?.unsubscribe();
        this.clasesSub?.unsubscribe();
        this.sesionSub?.unsubscribe();
        this.subidasSub?.unsubscribe();
    }

    // Sesiones: la barra de experiencia, el historial y la ficha de una versión

    /** La ficha de ahora: la que llegó o, mientras se ve una versión, la que se guardó al entrar en ella. */
    private get fichaActual(): Personaje | null {
        return this.pjActual ?? this.pjData ?? null;
    }

    /**
     * Si la ficha enseña la barra de PX y el historial: la de la API de un personaje guardado (con `experiencia`), con
     * sesión (las rutas de sesiones piden el token) y fuera de la vista previa de la creación y de una versión.
     */
    get muestraSesiones(): boolean {
        return !this.esPreviewNuevoPersonaje
            && this.version === null
            && toNumber(this.pj?.Id) > 0
            && this.experiencia !== null
            && !!this.userSvc.IsLoggedIn;
    }

    /**
     * «Subir a nivel N»: lo abre la pantalla de la subida (fase 4), que escucha la puerta; con un nivel de dragón pendiente,
     * la del nivel de dragón (contrato: `personajes.md`, «El avance de edad»).
     */
    pedirSubida(): void {
        const id = toNumber(this.fichaActual?.Id);
        if (id > 0)
            this.puertaSubida.solicitar(id, this.conNivelDeDragon ? 'dragon' : 'subida');
    }

    /**
     * La franja de los dominios de su raza que faltan por elegir (tanda 8p, A1 del lienzo «dominios raciales y coste en
     * po»), bajo la experiencia y en las dos vistas: qué falta, qué dan y el botón. Solo para quien corrige la ficha
     * (`experiencia.puedeApuntar`), en la ficha de ahora y si le falta alguno; sin sesión abierta, lleva al historial.
     */
    get avisoDominiosRaciales(): AvisoDominiosRaciales | null {
        if (!this.muestraSesiones || this.experiencia?.puedeApuntar !== true)
            return null;
        const faltan = dominiosRacialesPendientes(this.fichaActual);
        if (faltan < 1)
            return null;
        const uno = faltan === 1;
        const conSesion = !!this.experiencia.sesionAbierta;
        // Lo que dan los que faltan (C1 de la revisión del máster de la 8p): el espacio de dominio, solo si aún no tiene
        // ninguno (basta uno, MJ, pág. 32); sus poderes concedidos, con niveles de la clase de su lanzamiento (E2).
        const dan = [
            'sus conjuros de dominio',
            ...(tieneDominiosRaciales(this.fichaActual) ? [] : ['su espacio de dominio']),
            ...(dominiosRacialesConPoderes(this.fichaActual) ? [uno ? 'su poder concedido' : 'sus poderes concedidos'] : []),
        ];
        return {
            titulo: uno ? 'Falta 1 dominio de su raza' : `Faltan ${faltan} dominios de su raza`,
            detalle: !conSesion ? 'Se eligen en «Corregir la ficha», con una sesión abierta.' : `${uno ? 'Da' : 'Dan'} ${unirLista(dan, 'y')}.`,
            boton: !conSesion ? 'Ir al historial' : uno ? 'Elegir dominio' : 'Elegir dominios',
            conSesion,
        };
    }

    /**
     * «Elegir dominios»: abre «Corregir la ficha» en «Dominios de su raza», con el selector abierto (B1); sin sesión
     * abierta, «Ir al historial», donde se abre una.
     */
    elegirDominiosRaciales(): void {
        const aviso = this.avisoDominiosRaciales;
        const id = toNumber(this.fichaActual?.Id);
        if (!aviso || id <= 0)
            return;
        if (aviso.conSesion) {
            this.puertaSubida.solicitar(id, 'correccion', 'dominiosRaciales');
            return;
        }
        if (this.vista === 'pestanas') {
            this.elegirPestana('historial');
            return;
        }
        void this.cargarHistorial().then(() => setTimeout(() =>
            document.getElementById(`${this.idFicha}-historial`)?.scrollIntoView({ block: 'start' })));
    }

    /** Si ya le toca un nivel de dragón (`categoriaEdad.nivelDeDragon.pendiente`). */
    private get conNivelDeDragon(): boolean {
        return nivelDeDragonPendiente(this.fichaActual as Personaje | null) !== null;
    }

    /** Carga el historial (un componente aparte, con carga diferida) la primera vez que hace falta. */
    async cargarHistorial(): Promise<void> {
        if (this.historialComponente || !this.muestraSesiones)
            return;
        const { HistorialSesionesComponent } = await import('src/app/components/sesiones/historial-sesiones/historial-sesiones.component');
        this.historialEntradas = this.crearEntradasHistorial();
        this.historialComponente = HistorialSesionesComponent;
    }

    /** «Ver la ficha en esta sesión» (y las flechas): la ficha de esa versión, sin botones de editar. */
    async verVersion(numero: number, ultima: number): Promise<void> {
        const actual = this.fichaActual;
        const id = toNumber(actual?.Id);
        if (id <= 0 || this.cargandoVersion)
            return;
        this.cargandoVersion = true;
        try {
            const { sesion, ficha } = await this.sesionesSvc.sesion(id, numero);
            const pjVersion = this.pSvc.fichaDeApi(ficha);
            const fecha = fechaSesion(sesion);
            const cabecera = sesion.numero === 0 ? 'Así era al crearlo' : `Así era tras la sesión ${sesion.numero}`;
            const propio = tituloPropioSesion(sesion);
            const titulo = propio ? ` · ${propio}` : '';
            this.pjActual = actual;
            this.pjData = pjVersion;
            this.version = {
                numero: sesion.numero,
                ultima: Math.max(ultima, sesion.numero),
                titulo: sesion.estado === 'abierta'
                    ? `Así está en la sesión ${sesion.numero}${titulo}, todavía abierta`
                    : `${cabecera}${titulo}${fecha ? ` · ${fecha}` : ''}`,
                nota: sesion.estado === 'abierta'
                    ? 'La sesión sigue abierta: su versión se guarda al cerrarla.'
                    : 'Versión guardada al cerrar la sesión. Si las reglas o los catálogos han cambiado desde entonces, la ficha actual puede no coincidir.',
            };
            this.firma = '';
            this.calcular();
        } catch (error: any) {
            await this.avisar('No se pudo cargar esa versión', error);
        } finally {
            this.cargandoVersion = false;
        }
    }

    /** «Volver a la ficha actual»: la de ahora, en su historial. */
    volverAFichaActual(): void {
        if (!this.pjActual)
            return;
        this.pjData = this.pjActual;
        this.pjActual = null;
        this.version = null;
        this.pestana = 'historial';
        this.firma = '';
        this.calcular();
    }

    private actualizarSesiones(): void {
        this.experiencia = this.fichaActual?.ExperienciaSesiones ?? null;
        this.barra = this.experiencia ? barraExperiencia(this.experiencia, this.conNivelDeDragon) : null;
        this.ponerCuaderno();
        if (this.historialEntradas && this.fichaActual)
            this.historialEntradas = this.crearEntradasHistorial();
        void this.cargarBotin();
    }

    // Cómo está: la franja y lo que se gasta

    /** Lo que se apunta de él entre escenas; `null`, a quien no le llega (`comoEsta`). */
    cuaderno: CuadernoComoEsta | null = null;
    /** La franja y lo que gasta, con carga diferida. */
    piezasComoEsta: PiezasDeComoEsta | null = null;
    entradasDeLaFranja: Record<string, unknown> = {};
    entradasDeGastar: Record<string, unknown> = {};
    entradasDeLaMagia: Record<string, unknown> = {};
    entradasDelEquipo: Record<string, unknown> = {};

    /** Solo en la ficha de ahora, a quien le llega cómo está: sin la franja, los puntos de golpe siguen con el combate. */
    get conFranja(): boolean {
        return this.muestraSesiones && this.cuaderno !== null;
    }

    /** Si hay algo que gastar cada día, y dónde se enseña. */
    get gastaUsos(): boolean {
        return !!this.cuaderno && usosDeLoSuyo(this.cuaderno.como).length > 0;
    }

    get gastaMagia(): boolean {
        return !!this.cuaderno && (clasesQueLanzan(this.cuaderno.como).length > 0 || reservas(this.cuaderno.como).length > 0);
    }

    private ponerCuaderno(): void {
        const pj = this.fichaActual;
        const id = toNumber(pj?.Id);
        const como = pj?.ComoEsta ?? null;
        if (this.esPreviewNuevoPersonaje || id <= 0 || !como) {
            this.cuaderno = null;
            return;
        }
        const abierta = this.experiencia?.sesionAbierta ?? null;
        const puede = this.experiencia?.puedeApuntar === true;
        if (this.cuaderno?.idPersonaje === id) {
            this.cuaderno.poner(como, abierta?.numero ?? null);
        } else {
            this.cuaderno = new CuadernoComoEsta(this.sesionesSvc, id, como, abierta, (respuesta, ficha) => this.alApuntarComoEsta(respuesta, ficha));
            if (puede)
                void this.cuaderno.prepararSesion();
        }
        this.entradasDeLaFranja = { cuaderno: this.cuaderno, puede, pj, desglose: desgloseDeLaVida(pj as Personaje), alIr: this.irALoGastado };
        this.entradasDeGastar = { cuaderno: this.cuaderno, puede };
        this.entradasDeLaMagia = { ...this.entradasDeGastar, pj };
        this.entradasDelEquipo = { ...this.entradasDeGastar, equipo: pj?.Equipo ?? [] };
        if (!this.piezasComoEsta)
            void import('src/app/components/sesiones/como-esta/piezas').then(({ PIEZAS_DE_COMO_ESTA }) => this.piezasComoEsta = PIEZAS_DE_COMO_ESTA);
    }

    /** Lo apuntado, en la ficha; con piezas gastadas, una sesión nueva o el historial a la vista, se vuelve a leer. */
    private alApuntarComoEsta(respuesta: RespuestaSesion | null, ficha: boolean): void {
        const pj = this.fichaActual;
        if (!pj || !this.cuaderno)
            return;
        pj.ComoEsta = this.cuaderno.como;
        pj.Muerto = estaMuerto(this.cuaderno.como);
        this.calcular();
        if (respuesta && (ficha || this.historialComponente))
            this.puertaSubida.subidaHecha(toNumber(pj.Id));
    }

    private readonly irALoGastado = (donde: 'magia' | 'capacidades'): void => {
        if (this.vista === 'pestanas' && this.m.pestanas.some((p) => p.id === donde))
            this.elegirPestana(donde);
        setTimeout(() => this.hostElement.nativeElement.querySelector(`[data-gastado="${donde}"]`)?.scrollIntoView({ block: 'nearest' }));
    };

    private crearEntradasHistorial(): EntradasHistorial {
        return {
            pj: this.fichaActual as Personaje,
            clases: this.getCatalogoClasesEfectivo(),
            alCambiar: this.alCambiarSesion,
            alVerVersion: this.alVerVersion,
        };
    }

    /** Lo que se apunta en una sesión cambia los PX (al momento) y la ficha (se vuelve a leer). */
    private readonly alCambiarSesion = (experiencia: ExperienciaPersonaje | null): void => {
        if (experiencia) {
            // Las respuestas de las sesiones no dicen si apunta (`puedeApuntar`): se queda el de la ficha.
            this.experiencia = { ...experiencia, puedeApuntar: experiencia.puedeApuntar ?? this.experiencia?.puedeApuntar };
            this.barra = barraExperiencia(experiencia, this.conNivelDeDragon);
        }
        void this.recargarFicha();
    };

    private readonly alVerVersion = (numero: number, ultima: number): void => {
        void this.verVersion(numero, ultima);
    };

    /** Vuelve a leer la ficha de ahora (tras apuntar algo o subir de nivel) sin salir de la pestaña. */
    private async recargarFicha(): Promise<void> {
        const id = toNumber(this.fichaActual?.Id);
        if (id <= 0)
            return;
        try {
            const nueva = await firstValueFrom((await this.pSvc.getDetallesPersonaje(id)).pipe(take(1)));
            if (this.pjActual)
                this.pjActual = nueva;
            else
                this.pjData = nueva;
            this.actualizarSesiones();
            this.calcular();
        } catch {
            // Si no llega, se queda la que había: la barra ya tiene los PX de la respuesta.
        }
    }

    // Vista y pestañas

    cambiarVista(vista: VistaFicha): void {
        if (this.vista === vista)
            return;
        this.vista = vista;
        guardarPreferenciaLocal(this.claveVista(), vista);
    }

    get pestanaActiva(): PestanaFicha {
        return this.m.pestanas.some((p) => p.id === this.pestana) ? this.pestana : (this.m.pestanas[0]?.id ?? 'combate');
    }

    elegirPestana(pestana: PestanaFicha): void {
        this.pestana = pestana;
        if (pestana === 'historial')
            void this.cargarHistorial();
    }

    idPestana(pestana: PestanaFicha): string {
        return `${this.idFicha}-pestana-${pestana}`;
    }

    get idPanel(): string {
        return `${this.idFicha}-panel`;
    }

    /** Las flechas, Inicio y Fin mueven la pestaña elegida, como en un tablist del navegador. */
    moverPestana(evento: KeyboardEvent): void {
        const ids = this.m.pestanas.map((p) => p.id);
        const actual = ids.indexOf(this.pestanaActiva);
        const destino = destinoEnTablist(evento.key, actual, ids.length);
        if (destino === null)
            return;
        evento.preventDefault();
        this.elegirPestana(ids[destino]);
        Promise.resolve().then(() => this.hostElement.nativeElement.querySelector<HTMLElement>(`#${this.idPestana(this.pestana)}`)?.focus());
    }

    get habilidadesVistas(): HabilidadFila[] {
        return this.verTodasHabilidades ? this.m.habilidades : this.m.habilidadesConRangos;
    }

    /** Si `<app-ficha-datos>` pintaría alguno de los datos (`datosVisibles`), para no pintar una tarjeta vacía. */
    tieneDatos(datos: DatoFicha[]): boolean {
        return datosVisibles(datos).length > 0;
    }

    // Lo que abre cada lista al pulsar una entrada (su `ref`).
    readonly abrirDote = (dote: DoteLegacy) => this.verDetallesDote(dote);
    readonly abrirEspecial = (nombre: string) => this.verDetallesEspecialPorNombre(nombre);
    readonly abrirVentaja = (ventaja: VentajaVisible) => this.verDetallesVentajaPorNombre(ventaja);
    readonly abrirConjuro = (conjuro: Conjuro) => this.verDetallesConjuro(conjuro);
    readonly abrirConjuroPorId = (id: number) => this.verDetallesConjuroPorId(id);
    readonly abrirSortilega = (sortilega: AptitudSortilega) => this.verDetallesSortilega(sortilega);
    readonly abrirMonstruo = (monstruo: MonstruoDetalle) => this.verDetallesMonstruo(monstruo);
    readonly abrirRacial = (racial: RacialReferencia) => this.verDetallesRacialPorNombre(racial);
    readonly abrirRasgo = (rasgo: Rasgo) => this.verDetallesRasgo(rasgo);
    readonly abrirPlantilla = (plantilla: unknown) => this.verDetallesPlantilla(plantilla);

    private claveVista(): string {
        return clavePorCuenta(PREFIJO_PREFERENCIA_VISTA, this.platformSessionSvc.cuenta?.id)
            ?? `${PREFIJO_PREFERENCIA_VISTA}.${SUFIJO_SIN_CUENTA}`;
    }

    private leerVistaGuardada(): void {
        const cuenta = this.platformSessionSvc.cuenta?.id ?? null;
        if (cuenta === this.cuentaPreferencia)
            return;
        this.cuentaPreferencia = cuenta;
        const guardada = leerPreferenciaLocal(this.claveVista());
        this.vista = guardada === 'pagina' || guardada === 'pestanas' ? guardada : VISTA_POR_DEFECTO;
    }

    // PDF, visibilidad y archivado

    generarFicha() {
        const pjFicha: Personaje = {
            ...this.pj,
            Jugador: this.resolverNombreJugadorFicha(),
            Niveles_lanzador: this.getNivelesLanzadorVisibles(),
        };
        this.fichasDescargaBgSvc.descargarFichas(pjFicha, {
            incluirConjuros: true,
            incluirFamiliares: false,
            incluirCompaneros: false,
        });
    }

    get mostrarControlVisibilidad(): boolean {
        return !this.esPreviewNuevoPersonaje
            && toNumber(this.pj?.Id) > 0
            && this.version === null
            && this.actorPuedeGestionarEstadoPersonaje();
    }

    get personajeVisiblePublicamente(): boolean {
        return toBoolean(this.pj?.visible_otros_usuarios);
    }

    /**
     * El interruptor de la visibilidad: en una campaña, «visible» es para sus jugadores (así el máster les enseña o les
     * esconde un PNJ; fase 5, tanda 3b); sin campaña, para todos.
     */
    get textoVisibilidad(): string {
        if (!this.personajeVisiblePublicamente)
            return 'Visible solo para el creador';
        return toNumber(this.pj?.IdCampana) > 0 ? 'Visible para la campaña' : 'Visible para todos';
    }

    get personajeArchivado(): boolean {
        return toBoolean(this.pj?.Archivado);
    }

    get actualizandoEstadoPersonaje(): boolean {
        return this.actualizandoVisibilidad || this.actualizandoArchivado;
    }

    get chipCreadorClickable(): boolean {
        // La ficha de comunidad necesita sesión; si la persona no la enseña, la pestaña lo dice.
        return this.perfilPublicoDisponible && this.userSvc.IsLoggedIn;
    }

    async actualizarVisibilidad(visible: boolean): Promise<void> {
        if (!this.mostrarControlVisibilidad || this.actualizandoEstadoPersonaje)
            return;
        if (!await this.haySesion('Inicia sesión para poder cambiar la visibilidad del personaje.'))
            return;

        this.actualizandoVisibilidad = true;
        try {
            await this.pSvc.actualizarVisibilidadPersonaje(this.pj.Id, visible);
            this.pj.visible_otros_usuarios = visible;
            this.listaPersonajesSvc.actualizarVisibilidadEnCache(this.pj.Id, visible);
            this.calcular();
        } catch (error: any) {
            await this.avisar('No se pudo actualizar la visibilidad', error);
        } finally {
            this.actualizandoVisibilidad = false;
        }
    }

    async actualizarArchivado(archivado: boolean): Promise<void> {
        if (!this.mostrarControlVisibilidad || this.actualizandoEstadoPersonaje)
            return;
        if (!await this.haySesion('Inicia sesión para poder cambiar el archivado del personaje.'))
            return;

        this.actualizandoArchivado = true;
        try {
            await this.pSvc.actualizarArchivadoPersonaje(this.pj.Id, archivado);
            this.pj.Archivado = archivado;
            this.listaPersonajesSvc.actualizarArchivadoEnCache(this.pj.Id, archivado);
            this.calcular();
        } catch (error: any) {
            await this.avisar('No se pudo actualizar el archivado', error);
        } finally {
            this.actualizandoArchivado = false;
        }
    }

    /** Si quien ve la ficha decide las clases asociadas de este PNJ (el máster de su campaña o, sin campaña, su dueño). */
    get puedeCambiarClasesAsociadas(): boolean {
        return !this.esPreviewNuevoPersonaje && this.version === null && toNumber(this.pj?.Id) > 0
            && this.pj?.PuedeCambiarClasesAsociadas === true;
    }

    /** Si lo que cuenta es distinto de lo que dicen los datos de su raza: se puede volver a ellos. */
    get clasesAsociadasCambiadas(): boolean {
        return difiereDeLosDatos(this.pj?.ClasesAsociadas);
    }

    async cambiarClaseAsociada(idClase: number, asociada: boolean): Promise<void> {
        await this.guardarClasesAsociadas(asociadasTrasCambiar(this.pj?.ClasesAsociadas ?? [], idClase, asociada));
    }

    async volverClasesAsociadasDeLaRaza(): Promise<void> {
        await this.guardarClasesAsociadas(null);
    }

    /** `PUT /personajes/{id}/clases-asociadas`: se aplica en el momento y la ficha enseña el VD que devuelve la API. */
    private async guardarClasesAsociadas(asociadas: number[] | null): Promise<void> {
        if (!this.puedeCambiarClasesAsociadas || this.cambiandoClasesAsociadas)
            return;
        this.cambiandoClasesAsociadas = true;
        try {
            const cambio = await this.pSvc.cambiarClasesAsociadas(this.pj.Id, asociadas);
            this.pj.vd = cambio.vd;
            this.pj.ClasesAsociadas = cambio.clasesAsociadas;
        } catch (error: any) {
            await this.avisar('No se pudieron cambiar las clases asociadas', error);
        } finally {
            this.cambiandoClasesAsociadas = false;
            this.calcular();
        }
    }

    private calcularClasesAsociadas(): ClaseAsociadaFila[] {
        return (this.pj?.ClasesAsociadas ?? []).map((c) => ({
            idClase: c.idClase,
            nombre: c.nombre,
            asociada: c.asociada,
            fija: c.clasePnj,
            nota: c.clasePnj
                ? 'Clase de PNJ: nunca es asociada'
                : c.asociada !== c.deLosDatos ? (c.deLosDatos ? 'Su raza la tiene asociada' : 'Su raza no la tiene asociada') : '',
        }));
    }

    /** Si cambia lo que lleva puesto: en la ficha de ahora y quien apunta en sus sesiones. */
    get cambiaElEquipo(): boolean {
        return this.muestraSesiones && this.experiencia?.puedeApuntar === true;
    }

    /** La campaña cuyo botín puede coger y devolver; `null` si no puede. */
    private get campanaDelBotin(): number | null {
        const id = toInt(this.pj?.IdCampana);
        return id > 0 && this.cambiaElEquipo && !this.personajeArchivado ? id : null;
    }

    get puedeDevolver(): boolean {
        return this.campanaDelBotin !== null;
    }

    /** Lo que recibe la tarjeta del botín; `null` si no la lleva. La misma referencia mientras no cambie el personaje. */
    get botinEntradas(): Record<string, unknown> | null {
        const idCampana = this.campanaDelBotin;
        const idPersonaje = toNumber(this.pj?.Id);
        if (idCampana === null)
            return null;
        if (this.botinMemo?.['idCampana'] !== idCampana || this.botinMemo?.['idPersonaje'] !== idPersonaje)
            this.botinMemo = { idCampana, idPersonaje, alCambiar: () => void this.recargarFicha() };
        return this.botinMemo;
    }
    private botinMemo: Record<string, unknown> | null = null;

    private async cargarBotin(): Promise<void> {
        if (!this.botinComponente && this.campanaDelBotin !== null)
            this.botinComponente = (await import('src/app/components/botin/botin-grupo/botin-grupo.component')).BotinGrupoComponent;
    }

    async verSinIdentificar(objeto: ObjetoSinIdentificar): Promise<void> {
        const devolverFoco = recordarFoco();
        this.sinIdentificarComponente ??= (await import('src/app/components/botin/sin-identificar/sin-identificar.component')).SinIdentificarComponent;
        this.sinIdentificarEntradas = {
            objeto, conjuros: this.pj?.SinIdentificar?.comoSeIdentifica ?? [],
            alDevolver: this.puedeDevolver ? (devuelto: ObjetoSinIdentificar) => void this.devolverAlBotin(devuelto) : null,
            alCerrar: () => {
                this.sinIdentificarEntradas = null;
                setTimeout(devolverFoco);
            },
        };
    }

    async devolverAlBotin({ id }: ObjetoSinIdentificar): Promise<void> {
        const idCampana = this.campanaDelBotin;
        if (idCampana === null || this.cambiandoPieza || !await normasDeCreacionAceptadas(this.userSvc))
            return;
        this.cambiandoPieza = true;
        try {
            await this.botinSvc.devolver(idCampana, toNumber(this.fichaActual?.Id), { objetos: [{ idSinIdentificar: id }] });
        } catch (error) {
            await this.avisar('No se ha devuelto', error);
        } finally {
            this.cambiandoPieza = false;
        }
        await this.recargarFicha();
    }

    /** Se pone, se quita o deja una pieza, y vuelve a leer la ficha. */
    async cambiarPieza(pieza: PersonajeEquipoPiezaDto, cambio: CambioDePieza): Promise<void> {
        if (this.cambiandoPieza)
            return;
        this.cambiandoPieza = true;
        try {
            await this.pSvc.cambiarPiezaDeEquipo(toNumber(this.fichaActual?.Id), pieza.id, cambio);
            await this.recargarFicha();
        } catch (error) {
            await this.avisar('No se ha cambiado su equipo', error);
        } finally {
            this.cambiandoPieza = false;
        }
    }

    /** Guarda las habilidades que elige con una aptitud o una dote, y vuelve a leer la ficha. */
    async elegirHabilidades(eleccion: EleccionDeHabilidades): Promise<void> {
        if (this.eligiendoHabilidades)
            return;
        this.eligiendoHabilidades = true;
        try {
            await this.pSvc.elegirHabilidades(toNumber(this.fichaActual?.Id), eleccion.idRegla, eleccion.habilidades);
            await this.recargarFicha();
        } catch (error) {
            await this.avisar('No se han guardado las habilidades', error);
        } finally {
            this.eligiendoHabilidades = false;
        }
    }

    private async haySesion(texto: string): Promise<boolean> {
        if (`${this.userSvc.CurrentUserUid ?? ''}`.trim().length > 0)
            return true;
        await Swal.fire({
            icon: 'warning',
            title: 'No hay sesión activa',
            text: texto,
            showConfirmButton: true,
        });
        return false;
    }

    private async avisar(titulo: string, error: unknown): Promise<void> {
        await Swal.fire({
            icon: 'warning',
            title: titulo,
            text: mensajeDeError(error, 'Error no identificado'),
            showConfirmButton: true,
        });
    }

    // Catálogos

    private cargarCatalogoRegiones(): void {
        this.regionesSub?.unsubscribe();
        this.regionesSub = this.regionSvc.getRegiones().subscribe({
            next: (regiones) => {
                this.catalogoRegiones = regiones ?? [];
                this.calcular();
            },
            error: () => {
                this.catalogoRegiones = [];
            },
        });
    }

    private cargarCatalogoClasesSiNecesario(): void {
        if ((this.clasesCatalogo ?? []).length > 0 || this.clasesSub)
            return;

        this.clasesSub = this.claseSvc.getClases().subscribe({
            next: (clases) => {
                this.clasesCatalogoInterno = clases ?? [];
                this.calcular();
            },
            error: () => {
                this.clasesCatalogoInterno = [];
            },
        });
    }

    private getCatalogoClasesEfectivo(): Clase[] {
        return (this.clasesCatalogo ?? []).length > 0 ? this.clasesCatalogo : this.clasesCatalogoInterno;
    }

    /**
     * Los niveles de lanzador del personaje, con lo que le suman sus rasgos (krau, sin pasar de sus DG), como la ficha de
     * la API: el chip «Nivel de lanzador» sin la ficha de la API y las notas de la hoja en PDF; y el nivel de sus rangos
     * máximos (`Nivel_de_progresion`), para la misma hoja.
     */
    private actualizarNivelesLanzadorDerivados(): void {
        const catalogo = this.getCatalogoClasesEfectivo();
        this.nivelesLanzador = catalogo.length > 0
            ? calcularNivelesLanzadorPersonaje(this.pj, catalogo, this.dgsTotalesPersonaje())
            : (this.pj?.Niveles_lanzador ?? []);
        if (this.pj) {
            this.pj.Niveles_lanzador = this.nivelesLanzador;
            this.pj.Nivel_de_progresion = nivelDeRangosDeLaFicha(this.pj, (entrada) => this.obtenerClaseCatalogoPorNombre(entrada?.Nombre));
        }
    }

    getNivelesLanzadorVisibles(): PersonajeNivelLanzadorResumen[] {
        return (this.nivelesLanzador ?? []).filter((nivel) => toNumber(nivel?.nivelLanzador) > 0);
    }

    // Creador

    private ownerUidNormalizado(): string {
        return `${this.pj?.ownerUid ?? ''}`.trim();
    }

    private actorPuedeGestionarEstadoPersonaje(): boolean {
        const actorUid = `${this.userSvc.CurrentUserUid ?? ''}`.trim();
        const ownerUid = this.ownerUidNormalizado();
        return actorUid.length > 0 && ownerUid.length > 0 && actorUid === ownerUid;
    }

    private resolverNombreJugadorFicha(): string {
        const jugadorActual = `${this.pj?.Jugador ?? ''}`.trim();
        if (jugadorActual.length > 0)
            return jugadorActual;

        const etiqueta = `${this.etiquetaCreador ?? ''}`.trim();
        if (etiqueta.length > 0 && etiqueta !== 'Desconocido' && etiqueta !== 'Tú')
            return etiqueta;

        const nombreSesion = `${this.userSvc?.Usuario?.nombre ?? ''}`.trim();
        if (nombreSesion.length > 0 && nombreSesion !== 'Invitado')
            return nombreSesion;

        return '';
    }

    private actualizarEtiquetaCreador(): void {
        const ownerUid = this.ownerUidNormalizado();
        const ownerDisplayName = `${this.pj?.ownerDisplayName ?? ''}`.trim();
        const uidActual = `${this.userSvc.CurrentUserUid ?? ''}`.trim();
        if (ownerUid.length > 0 && uidActual.length > 0 && ownerUid === uidActual) {
            this.etiquetaCreador = 'Tú';
            this.perfilPublicoDisponible = false;
            return;
        }
        this.etiquetaCreador = ownerDisplayName.length > 0 ? ownerDisplayName : 'Desconocido';
        this.perfilPublicoDisponible = ownerUid.length > 0;
    }

    // Reglas de lo que se ve

    /** En la ficha de un personaje, «Cualquiera» tampoco es una elección real y se oculta. */
    private esVisible(texto: string | null | undefined): boolean {
        return esVisibleEnPersonaje(texto);
    }

    private texto(texto: string | null | undefined): string {
        return this.esVisible(texto) ? `${texto}`.trim() : '';
    }

    private positivo(valor: unknown): boolean {
        const numero = Number(valor);
        return Number.isFinite(numero) && numero > 0;
    }

    /**
     * Las partes del NEP: los DG raciales (los de la raza y los que dan las plantillas), los niveles de clase y los
     * ajustes de nivel (raza y plantillas). El NEP lo da la API; esto solo explica de dónde sale.
     */
    private partesNep(): { dg: number; clase: number; ajuste: number; } {
        const plantillas = this.pj?.Plantillas ?? [];
        const clase = (this.pj?.desgloseClases ?? []).reduce((c, d) => c + toNumber(d?.Nivel), 0);
        // Con 1 DG racial y algún nivel de clase, ese DG no cuenta (Guía del DM, pág. 172), como en el NEP de la API.
        const dg = dgsRacialesQueCuentan(toNumber(this.pj?.Raza?.Dgs_adicionales?.Cantidad), clase)
            + plantillas.reduce((c, p) => c + toNumber(p?.Multiplicador_dgs_lic), 0);
        const ajusteRazaYPlantillas = toNumber(razaDelCuerpo(this.pj)?.Ajuste_nivel) + ajusteDePlantillas(plantillas);
        // El de los subtipos (el NEP de la API lo cuenta y la ficha no trae el de cada uno): lo que le falta para cuadrar.
        const ajusteSubtipos = this.positivo(this.pj?.NEP)
            ? Math.max(0, toNumber(this.pj?.NEP) - dg - clase - ajusteRazaYPlantillas) : 0;
        return { dg, clase, ajuste: ajusteRazaYPlantillas + ajusteSubtipos };
    }

    /** Sus DG: los raciales que cuentan y los de plantilla (`partesNep`) más los de sus clases, con su tabla (`Dgs`). */
    private dgsTotalesPersonaje(): number {
        const deClases = (this.pj?.desgloseClases ?? []).reduce((c, d) => c + toNumber(d?.Dgs ?? d?.Nivel), 0);
        return this.partesNep().dg + deClases;
    }

    private getNivelPersonaje(): number {
        const { clase, ajuste } = this.partesNep();
        return clase + ajuste;
    }

    /** «4 DG raciales + 8 de clase + 2 de ajuste»: de dónde sale el NEP. */
    private textoDesgloseNep(): string {
        const { dg, clase, ajuste } = this.partesNep();
        return [
            dg > 0 ? `${dg} DG raciales` : '',
            clase > 0 ? `${clase} de clase` : '',
            ajuste > 0 ? `${ajuste} de ajuste` : '',
        ].filter(Boolean).join(' + ');
    }

    private tieneExpVisible(): boolean {
        if (this.esPreviewNuevoPersonaje && this.tieneContextoNepParaPreview())
            return true;
        return this.positivo(this.pj?.Experiencia);
    }

    private tieneContextoNepParaPreview(): boolean {
        const { dg, clase, ajuste } = this.partesNep();
        return dg > 0 || clase > 0 || ajuste > 0;
    }

    /** En la vista previa, las características ya generadas: entonces se enseñan la iniciativa y la carga aunque valgan 0. */
    private tieneCaracteristicasParaPreview(): boolean {
        return this.esPreviewNuevoPersonaje && (this.caracteristicasConfirmadas || this.tieneCaracteristicasVisibles());
    }

    /** Sin generar (todas a 10 y sus modificadores a 0), las características no se enseñan. */
    private tieneCaracteristicasVisibles(): boolean {
        return tieneCaracteristicasGeneradas(this.pj);
    }

    tieneCaracteristicaPerdida(key: CaracteristicaPerdidaKey): boolean {
        return caracteristicaPerdida(this.pj, key);
    }

    tienePresaVisible(): boolean {
        return this.presaDisponible;
    }

    /** Si lleva puesta armadura o escudo: entonces se enseñan la Destreza máxima, el penalizador y el fallo arcano. */
    get llevaArmaduraPuesta(): boolean {
        return this.piezasEquipo.some((pieza) => pieza.equipado && !!pieza.armadura);
    }

    /** Las piezas del equipo que compró al final de la creación (vacío en las fichas sin compra y en la creación). */
    get piezasEquipo(): PersonajeEquipoPiezaDto[] {
        return this.pj?.Equipo ?? [];
    }

    private get modificadoresEquipo(): PersonajeModificadorEquipoDto[] {
        return this.pj?.ModificadoresEquipo ?? [];
    }

    private nombreRegionPrincipal(): string {
        const directo = this.texto(this.pj?.Region?.Nombre);
        if (directo)
            return directo;
        const idRegion = this.obtenerIdRegionPersonaje();
        if (idRegion <= 0)
            return '';
        const catalogo = this.catalogoRegiones.find((item) => toNumber(item?.Id) === idRegion);
        return `${catalogo?.Nombre ?? ''}`.trim() || `#${idRegion}`;
    }

    private obtenerIdRegionPersonaje(): number {
        const parsed = Math.trunc(Number(this.pj?.Id_region ?? this.pj?.Region?.Id));
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }

    private textoAltura(): string | null {
        const altura = Number(this.pj?.Altura);
        if (!this.positivo(altura))
            return null;
        // Las fichas antiguas la guardan en centímetros.
        const metros = altura >= 10 ? altura / 100 : altura;
        return `${metros.toFixed(2).replace('.', ',')} m`;
    }

    mostrarManiobrabilidad(): boolean {
        return this.positivo(this.pj?.Volar) && tieneManiobrabilidadVisible(this.getManiobrabilidadPersonaje());
    }

    getManiobrabilidadPersonaje(): ManiobrabilidadLike | null {
        const directa = (this.pj as any)?.Maniobrabilidad;
        if (tieneManiobrabilidadVisible(directa))
            return directa;
        const raza = (razaDelCuerpo(this.pj) as any)?.Maniobrabilidad;
        if (tieneManiobrabilidadVisible(raza))
            return raza;
        const plantilla = (this.pj?.Plantillas ?? [])
            .map((item: any) => item?.Maniobrabilidad)
            .find((item: any) => tieneManiobrabilidadVisible(typeof item === 'string' ? { Nombre: item } : item));
        if (plantilla && typeof plantilla === 'string')
            return { Nombre: plantilla };
        return plantilla ?? null;
    }

    getManiobrabilidadNombre(): string {
        return `${this.getManiobrabilidadPersonaje()?.Nombre ?? ''}`.trim();
    }

    abrirInfoManiobrabilidad(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        this.mostrarInfoManiobrabilidad = true;
    }

    cerrarInfoManiobrabilidad(): void {
        this.mostrarInfoManiobrabilidad = false;
    }

    getManiobrabilidadInfoSecciones() {
        return buildManiobrabilidadInfoSecciones(this.getManiobrabilidadPersonaje());
    }

    /**
     * La etapa de la vida por la edad y las edades de la raza, con su envejecimiento (`services/utils/edad-personaje.ts`),
     * o `null` si no hay edad o la raza no trae sus edades.
     */
    /** La etapa de la vida (Manual del jugador); una raza por edades no la tiene: su edad es su categoría. */
    get madurezEdad(): EtapaEdad | null {
        if (this.pj?.CategoriaEdad)
            return null;
        return etapaEdad(this.pj?.Edad, razaDelCuerpo(this.pj));
    }

    private getTooltipMadurezEdad(madurez: EtapaEdad): string {
        const edades = edadesDeLaRaza(razaDelCuerpo(this.pj)).map(({ nombre, valor }) => `${nombre}: ${valor}`).join(' | ');
        const envejecimiento = textoEnvejecimiento(madurez);
        return envejecimiento ? `${edades}
${envejecimiento}` : edades;
    }

    getSubtiposVisibles(): SubtipoRef[] {
        // En el borrador de la creación, con los que da su reserva de esencia (el subtipo incarnum) y ser psiónico.
        const tiene = this.pj?.Subtipos ?? [];
        const ids = new Set(tiene.map((s) => Number(s?.Id)));
        return [...tiene, ...[...(this.pj?.Subtipos_por_reserva ?? []), ...(this.pj?.Subtipos_por_ser_psionico ?? [])].filter((s) => !ids.has(Number(s?.Id)))]
            .filter((s) => this.esVisible(s?.Nombre));
    }

    getPlantillasVisibles() {
        return (this.pj?.Plantillas ?? []).filter((p: any) => this.esVisible(p?.Nombre));
    }

    getSubchipsLanzadorClase(claseDesglose: Personaje['desgloseClases'][number]): string[] {
        const nombreClase = `${claseDesglose?.Nombre ?? ''}`.trim();
        if (!this.esVisible(nombreClase))
            return [];

        const claseCatalogo = this.obtenerClaseCatalogoPorNombre(nombreClase);
        if (!claseCatalogo?.Conjuros)
            return [];

        const conjuros = claseCatalogo.Conjuros;
        const esLanzador = !!conjuros.Arcanos || !!conjuros.Divinos || !!conjuros.Psionicos;
        if (!esLanzador)
            return [];

        const chips: string[] = [];
        if (conjuros.Arcanos)
            chips.push('Lanzador arcano');
        if (conjuros.Divinos)
            chips.push('Lanzador divino');
        if (conjuros.Psionicos)
            chips.push('Lanzador psiónico');
        const resumenLanzador = this.getNivelLanzadorResumenClase(nombreClase);
        // El nivel de lanzador lo da la API en la ficha (con el divisor del paladín y el explorador); si no, el calculado.
        const nivelLanzadorApi = claseDesglose?.Nivel_lanzador;
        if (typeof nivelLanzadorApi === 'number' && nivelLanzadorApi > 0) {
            // Con lo que le suman sus rasgos (krau): «Nivel de lanzador 7 (Sigilo de poder: krau (magia) +2)».
            const deRasgos = partesEnLinea(claseDesglose?.Bonificadores_nivel_lanzador ?? []);
            chips.push(`Nivel de lanzador ${nivelLanzadorApi}${deRasgos ? ` (${deRasgos})` : ''}`);
        }
        else if (resumenLanzador)
            chips.push(`Nivel de lanzador ${resumenLanzador.nivelLanzador}`);
        // Con la clase de su lanzamiento racial, el nivel de su raza se suma para los conjuros (*Draconomicón*, pág. 24).
        const nivelRacial = toNumber(claseDesglose?.Nivel_lanzamiento_racial);
        if (nivelRacial > 0)
            chips.push(`${nivelRacial} de su raza`);
        if (conjuros.Lanzamiento_espontaneo)
            chips.push('Lanzamiento espontáneo');
        if (conjuros.Dependientes_alineamiento)
            chips.push('Dependiente de alineamiento');
        const caracteristicaCd = `${claseDesglose?.Caracteristica_cd ?? claseDesglose?.Caracteristica_lanzamiento ?? ''}`.trim();
        if (caracteristicaCd.length > 0)
            chips.push(typeof claseDesglose?.Modificador_cd === 'number'
                ? `CD ${textoCdDeConjuros(caracteristicaCd, claseDesglose.Modificador_cd)}` : `Salvación (${caracteristicaCd})`);

        const nivelClase = Math.max(0, toNumber(claseDesglose?.Nivel));
        const nivelDetalleObjetivo = resumenLanzador?.nivelDesgloseLanzador ?? nivelClase;
        const detalleNivel = this.obtenerDetalleNivelClase(claseCatalogo, nivelDetalleObjetivo);
        const puntosPoder = claseDesglose?.Puntos_poder;
        if (puntosPoder)
            chips.push(puntosPoder.puedeManifestar ? `Puntos de poder ${puntosPoder.total}` : 'Sin poderes: característica de 9 o menos');
        const diarios = this.formatearConjurosDiarios(claseDesglose?.Conjuros_diarios);
        if (diarios.length > 0)
            chips.push(`Conjuros al día ${diarios}`);
        if (detalleNivel) {
            if (conjuros.Psionicos) {
                const reserva = toNumber(detalleNivel?.Reserva_psionica);
                if (reserva > 0 && !puntosPoder)
                    chips.push(`Puntos de poder ${reserva}`);
                const poderMax = toNumber(detalleNivel?.Nivel_max_poder_accesible_nivel_lanzadorPsionico);
                if (poderMax >= 0)
                    chips.push(`Poder máximo ${poderMax}`);
            }

            if ((conjuros.Arcanos || conjuros.Divinos) && diarios.length < 1) {
                const nivelesDiarios = this.formatearNivelesDiariosAccesibles(detalleNivel?.Conjuros_diarios);
                if (nivelesDiarios.length > 0)
                    chips.push(`Niveles diarios ${nivelesDiarios}`);
            }

            if (conjuros.Conocidos_total) {
                const totalConocidos = toNumber(detalleNivel?.Conjuros_conocidos_total);
                if (totalConocidos > 0)
                    chips.push(`Conocidos ${totalConocidos}`);
            }

            if (conjuros.Conocidos_nivel_a_nivel) {
                const conocidosPorNivel = this.formatearConocidosPorNivel(detalleNivel?.Conjuros_conocidos_nivel_a_nivel);
                if (conocidosPorNivel.length > 0)
                    chips.push(`Conocidos por nivel ${conocidosPorNivel}`);
            }
        }

        return Array.from(new Set(chips));
    }

    /** La pestaña Incarnum: el bloque de la API y, del catálogo, desde qué nivel abre cada chakra cada clase. */
    private calcularIncarnum(clases: Personaje['desgloseClases']): ModeloIncarnumFicha | null {
        return modeloIncarnumFicha(this.pj?.Incarnum, clases.map((clase) => ({
            nombre: clase.Nombre.trim(),
            nivel: toNumber(clase.Nivel),
            moldeado: this.obtenerClaseCatalogoPorNombre(clase.Nombre)?.Moldeado ?? null,
        })));
    }

    private obtenerClaseCatalogoPorNombre(nombreClase: string): Clase | null {
        const nombreNormalizado = normalizarTexto(nombreClase);
        if (nombreNormalizado.length < 1)
            return null;
        return this.getCatalogoClasesEfectivo().find((clase) => normalizarTexto(clase?.Nombre ?? '') === nombreNormalizado) ?? null;
    }

    private getNivelLanzadorResumenClase(nombreClase: string): PersonajeNivelLanzadorResumen | null {
        const nombreNormalizado = normalizarTexto(nombreClase);
        if (nombreNormalizado.length < 1)
            return null;
        return (this.nivelesLanzador ?? []).find((resumen) => normalizarTexto(resumen?.nombreClase ?? '') === nombreNormalizado) ?? null;
    }

    private obtenerDetalleNivelClase(clase: Clase, nivelClase: number): any | null {
        const nivelObjetivo = Math.max(1, toInt(nivelClase));
        const desglose = Array.isArray(clase?.Desglose_niveles) ? clase.Desglose_niveles : [];
        return desglose.find((nivel) => toInt(nivel?.Nivel) === nivelObjetivo) ?? null;
    }

    /**
     * Los conjuros al día que da la API, por nivel («0: 4 · 1: 2+1»): el total y, si los hay, cuántos son adicionales
     * (por característica, del especialista, de dominio o los espacios de Capacidad de conjuros mejorada, también los de un
     * nivel por encima de la tabla: «10: 0+2»). Un nivel que la característica no deja lanzar no sale.
     */
    private formatearConjurosDiarios(niveles: Personaje['desgloseClases'][number]['Conjuros_diarios']): string {
        return (niveles ?? [])
            .filter((nivel) => nivel?.puedeLanzar && toNumber(nivel?.total) > 0)
            .map((nivel) => {
                const extra = toNumber(nivel.adicionales) + toNumber(nivel.especialista) + toNumber(nivel.dominio)
                    + toNumber(nivel.espaciosAdicionales);
                return `${nivel.nivel}: ${extra > 0 ? `${toNumber(nivel.base)}+${extra}` : toNumber(nivel.total)}`;
            })
            .join(' · ');
    }

    private formatearNivelesDiariosAccesibles(mapa: Record<string, number> | null | undefined): string {
        if (!mapa)
            return '';
        return Object.keys(mapa)
            .map((key) => ({ nivel: this.parseNivelConjuroKey(key), valor: toNumber((mapa as Record<string, any>)[key]) }))
            .filter((item) => Number.isFinite(item.nivel) && item.nivel >= 0 && item.valor >= 0)
            .map((item) => item.nivel)
            .filter((nivel, indice, lista) => lista.indexOf(nivel) === indice)
            .sort((a, b) => a - b)
            .join(', ');
    }

    private formatearConocidosPorNivel(mapa: Record<string, number> | null | undefined): string {
        if (!mapa)
            return '';
        return Object.keys(mapa)
            .map((key) => ({ nivel: this.parseNivelConjuroKey(key), valor: toNumber((mapa as Record<string, any>)[key]) }))
            .filter((item) => Number.isFinite(item.nivel) && item.nivel >= 0 && item.valor > 0)
            .sort((a, b) => a.nivel - b.nivel)
            .map((item) => `${item.nivel}:${item.valor}`)
            .join(' ');
    }

    private parseNivelConjuroKey(key: string): number {
        const raw = `${key ?? ''}`.trim();
        if (raw.length < 1)
            return -1;
        const directo = Number(raw);
        if (Number.isFinite(directo))
            return Math.trunc(directo);
        const match = raw.match(/nivel[_\s-]*(\d+)/i);
        return match && match[1] ? Math.trunc(Number(match[1])) : -1;
    }

    private tienePersonalidadVisible(): boolean {
        const value = normalizarTexto(this.pj?.Personalidad ?? '');
        return this.esVisible(value) && value !== normalizarTexto('Rellena un fisco puto vago.');
    }

    private tieneContextoVisible(): boolean {
        const value = normalizarTexto(this.pj?.Contexto ?? '');
        return this.esVisible(value) && value !== normalizarTexto('Eres totalmente antirol hijo mio.');
    }

    getExtraVisibleEspecial(especial: Personaje['Claseas'][number]): string {
        // La ficha de la API marca el comodín; «Cualquiera» no es una elección y no se enseña. El borrador de la
        // creación aún trae el texto de relleno.
        if (especial?.Extra_comodin !== undefined)
            return especial.Extra_comodin === 'cualquiera' ? '' : `${especial?.Extra ?? ''}`.trim();
        return this.texto(especial?.Extra);
    }

    getExtraVisibleHabilidad(habilidad: Record<string, any> | null | undefined): string {
        const item = habilidad ?? {};
        // La ficha de la API ya da el extra visible («Elegir» si está por escoger) y `null` sin extra.
        if (item['Extra_comodin'] !== undefined)
            return `${item['Extra'] ?? ''}`.trim();
        const hasIdExtra = ['Id_extra', 'id_extra', 'i_ex', 'ie'].some((clave) => Object.prototype.hasOwnProperty.call(item, clave));

        return resolverExtraHabilidadVisible({
            extra: item['Extra'] ?? item['extra'] ?? '',
            idExtra: item['Id_extra'] ?? item['id_extra'] ?? item['i_ex'] ?? item['ie'],
            soportaExtra: item['Soporta_extra'] ?? item['soporta_extra'] ?? ((item['Extras'] ?? item['extras'] ?? []).length > 0),
            allowIdZeroAsChoose: hasIdExtra,
        });
    }

    private toPositiveNumberOrNull(...values: any[]): number | null {
        for (const value of values) {
            const parsed = Number(value);
            if (Number.isFinite(parsed) && parsed > 0)
                return parsed;
        }
        return null;
    }

    getRacialesVisibles(): (RacialReferencia & { energia?: string; })[] {
        const racialesDesdePersonaje = toArray((this.pj as any)?.Raciales);
        const racialesFuente = racialesDesdePersonaje.length > 0
            ? racialesDesdePersonaje
            : toArray((razaDelCuerpo(this.pj) as any)?.Raciales);

        return racialesFuente
            .map((racial: RacialDetalle | string | Record<string, any>) => {
                if (typeof racial === 'string')
                    return { id: null, nombre: racial.trim() };

                const raw = racial as Record<string, any>;
                const origen = `${raw?.['Origen'] ?? raw?.['origen'] ?? raw?.['o'] ?? ''}`.trim();
                // La energía que eligió con su rasgo (el rayo de la dromita, la de su quitina; tanda 8y).
                const energia = energiaDelRacial(raw, racialesFuente as RacialDetalle[]);
                return {
                    id: this.toPositiveNumberOrNull(raw?.['Id'], raw?.['id'], raw?.['i']),
                    nombre: `${raw?.['Nombre'] ?? raw?.['nombre'] ?? raw?.['n'] ?? ''}`.trim(),
                    origen: origen.length > 0 ? origen : undefined,
                    ...(energia.length > 0 ? { energia } : {}),
                };
            })
            .filter((racial) => this.esVisible(racial.nombre));
    }

    getDominiosVisibles(): string[] {
        return toArray((this.pj as any)?.Dominios)
            .map((dominio: string | Record<string, any>) => typeof dominio === 'string'
                ? dominio.trim()
                : `${dominio?.['Nombre'] ?? dominio?.['nombre'] ?? dominio?.['N'] ?? dominio?.['n'] ?? ''}`.trim())
            .filter((nombre) => this.esVisible(nombre));
    }

    getEnemigosPredilectosVisibles(): EnemigoPredilectoSeleccion[] {
        return toArray((this.pj as any)?.enemigosPredilectos)
            .map((item: Record<string, any>) => ({
                id: toNumber(item?.['id'] ?? item?.['Id']),
                nombre: `${item?.['nombre'] ?? item?.['Nombre'] ?? ''}`.trim(),
                bono: Math.max(0, toNumber(item?.['bono'] ?? item?.['Bono'])),
                veces: Math.max(0, toNumber(item?.['veces'] ?? item?.['Veces'])),
            }))
            .filter((item) => item.id > 0 && this.esVisible(item.nombre) && item.bono > 0)
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    getEscuelasProhibidasVisibles(): string[] {
        const crudas = Array.isArray(this.pj?.Escuelas_prohibidas) ? this.pj.Escuelas_prohibidas : [];
        return crudas
            .map((item: string | { Nombre?: string; }) => typeof item === 'string' ? item.trim() : `${item?.Nombre ?? ''}`.trim())
            .filter((nombre) => this.esVisible(nombre));
    }

    tieneEscuelasProhibidasVisibles(): boolean {
        return this.getEscuelasProhibidasVisibles().length > 0;
    }

    /** La escuela especialista, si la hay: «Cualquiera» (`espaComodin` en la ficha) es que no se especializa. */
    private tieneEscuelaEspecialista(): boolean {
        const escuela = this.pj?.Escuela_especialista;
        return `${escuela?.Nombre ?? ''}`.trim().length > 0 && !esNombreComodin(escuela, 'cualquiera');
    }

    getVentajasVisibles(): VentajaVisible[] {
        return (this.pj?.Ventajas ?? [])
            .map((ventaja) => typeof ventaja === 'string'
                ? this.normalizarVentajaReferencia({ nombre: ventaja.trim() })
                : this.normalizarVentajaReferencia({ nombre: `${ventaja?.Nombre ?? ''}`.trim(), origen: `${ventaja?.Origen ?? ''}`.trim() || undefined }))
            .filter((v) => this.esVisible(v.nombre));
    }

    private getOrigenRasgoTipo(rasgo: Rasgo): string {
        return this.texto(rasgo?.Origen) || this.texto(this.pj?.Tipo_criatura?.Nombre);
    }

    /** «Ventaja: Voluntad de hierro» o el origen «ventaja» pasan a nombre y origen («Ventaja» o «Desventaja»). */
    private normalizarVentajaReferencia(ventaja: VentajaVisible): VentajaVisible {
        const origenRaw = `${ventaja?.origen ?? ''}`.trim();
        const nombreRaw = `${ventaja?.nombre ?? ''}`.trim();
        const origenVisible = this.esVisible(origenRaw) ? origenRaw : undefined;
        if (nombreRaw.length < 1)
            return { nombre: '', origen: origenVisible };

        const origenExplicito = normalizarTexto(origenRaw);
        if (origenExplicito === 'ventaja' || origenExplicito === 'desventaja')
            return { nombre: nombreRaw, origen: origenExplicito === 'ventaja' ? 'Ventaja' : 'Desventaja' };

        const prefijo = nombreRaw.match(/^\s*(ventaja|desventaja)\s*[:\-]\s*(.+)$/i);
        if (prefijo)
            return { nombre: `${prefijo[2] ?? ''}`.trim(), origen: normalizarTexto(prefijo[1]) === 'ventaja' ? 'Ventaja' : 'Desventaja' };

        return { nombre: nombreRaw, origen: origenVisible };
    }

    // El cálculo

    /**
     * Calcula todo lo que pinta la ficha. Si no cambia nada de lo que se ve (la vista previa recalcula en cada
     * revisión), conserva el cálculo anterior para no volver a pintar la ficha entera.
     */
    private calcular(): void {
        if (!this.pj)
            return;
        this.actualizarEtiquetaCreador();
        this.actualizarNivelesLanzadorDerivados();
        this.nivelPersonaje = this.getNivelPersonaje();
        this.actualizarTotales();
        const modelo = this.construirModelo();
        const firma = JSON.stringify(modelo, sinReferencias);
        if (firma === this.firma)
            return;
        this.firma = firma;
        this.m = modelo;
    }

    private actualizarTotales(): void {
        const totales = totalesPersonaje(this.pj);
        this.iniciativa = textoConSigno(toNumber(totales.iniciativa.total));
        this.iniciativaDesglose = textoDesglose(totales.iniciativa);
        this.presaDisponible = !!totales.presa;
        this.presa = textoConSigno(toNumber(totales.presa?.total));
        this.presaDesglose = textoDesglose(totales.presa);
        this.caDisclaimer = this.pj.Defensa
            ? textoDesglose(this.pj.Defensa.ca)
            : [
                ['Armadura natural', this.pj.Armadura_natural],
                ['Desvío', this.pj.Ca_desvio],
                ['Varios', this.pj.Ca_varios],
                // En la creación, los bonificadores de siempre de sus rasgos (la esquiva del svirfneblin) y lo de sus dotes.
                ...[...caDeSiempreDeRaciales(this.pj.Raciales, camposCaDeLaRaza(this.pj), this.pj.Sin_armadura_natural).partes,
                    ...deCaracteristicaALaCa(this.pj).partes,
                    ...caDeDotes(this.pj.BonificadoresDotes, this.pj.Sin_armadura_natural).partes].map((p) => [`${p.origen} (${p.tipo.toLowerCase()})`, p.valor]),
            ].filter(([, valor]) => toNumber(valor) !== 0).map(([nombre, valor]) => `${nombre} ${textoConSigno(toNumber(valor))}`).join('\n');
        this.salvacionesVisibles = SALVACIONES.map(({ tipo, nombre }) => {
            const salvacion = totales.salvaciones[tipo];
            return {
                nombre,
                total: toNumber(salvacion?.total),
                desglose: textoDesglose(salvacion),
                clase: sumarPartes(salvacion, 'clase'),
                claseOrigenes: origenesDePartes(salvacion, 'clase').join(', '),
                varios: sumarPartes(salvacion, 'varios', 'bonificador'),
                variosOrigenes: [...origenesDePartes(salvacion, 'varios'), ...origenesDePartes(salvacion, 'bonificador')].join(', '),
                equipo: sumarPartes(salvacion, 'equipo'),
                equipoOrigenes: origenesDePartes(salvacion, 'equipo').join(', '),
                epico: sumarPartes(salvacion, 'epico'),
            };
        });
    }

    private construirModelo(): ModeloFicha {
        const pj = this.pj;
        const preview = this.esPreviewNuevoPersonaje;
        const raza = this.texto(razaConEdadPersonaje(pj));
        const clases = (pj.desgloseClases ?? []).filter((c) => this.esVisible(c?.Nombre));
        const textoClases = clases.map((c) => textoClasePersonaje(c)).join(' / ');
        const alineamiento = this.texto(pj.Alineamiento);
        // Las aptitudes que, según las tablas de las clases, no tienen descripción: no se pulsan (tanda 8z).
        const aptitudesSinTexto = aptitudesSinDescripcion(this.getCatalogoClasesEfectivo());

        const modelo: ModeloFicha = {
            ...this.modeloVacio(),
            tipoPagina: unirTipo([esPnj(pj.tipo) ? 'Personaje no jugador' : 'Personaje', raza, textoClases]),
            tipoPestanas: unirTipo([raza, textoClases, textoNivelPersonaje({ tipo: pj.tipo, nep: pj.NEP, vd: pj.vd }), alineamiento]),
            etiquetas: this.calcularEtiquetas(),
            motivosHomebrew: pj.Oficial === false ? motivosHomebrewGuardado(pj.Homebrew) : [],
            creador: preview ? null : {
                nombre: this.etiquetaCreador === 'Tú' ? 'ti' : this.etiquetaCreador,
                enlace: this.chipCreadorClickable,
            },
            datos: this.calcularDatos(clases),
            franja: this.calcularFranja(),
            caracteristicas: this.calcularCaracteristicas(),
            salvaciones: this.salvacionesVisibles.map((s) => ({ nombre: s.nombre, valor: textoConSigno(s.total), nota: enLinea(s.desglose) })),
            defensa: this.calcularDefensa(),
            bonificadoresCondicionales: (pj.Bonificadores_condicionales ?? []).map((b) => ({
                nombre: `${b.objetivo?.Nombre ?? ''}`.trim() + (tieneTextoVisible(b.tipoBonificador?.Nombre) ? ` (${`${b.tipoBonificador.Nombre}`.trim().toLowerCase()})` : ''),
                valor: textoConSigno(b.valor),
                nota: [b.condicion, b.origen].filter((texto) => tieneTextoVisible(texto)).join(' · '),
                ayuda: b.frase,
            })),
            presaIniciativa: this.calcularPresaIniciativa(),
            defensasEspeciales: [
                ...reduccionesConEquipo(pj).map((r) => ({ nombre: 'Reducción del daño', valor: `${r?.Modificador ?? ''}`.trim(), nota: this.texto(r?.Origen) })),
                ...filasDeResistenciaConjuros(pj).map((r) => ({ nombre: r.nombre, valor: r.valor, nota: [r.condicion, this.texto(r.origen)].filter(Boolean).join(' · ') })),
                // El total de cada energía, de los datos (tanda 8h), y lo que no es una cifra, del texto guardado.
                ...(pj.ResistenciasEnergia ?? []).map((r) => ({ nombre: 'Resistencia a la energía', valor: valorDeResistenciaTotal(r), nota: origenesDeResistenciaTotal(r) })),
                ...(pj.Res ?? []).map((r) => ({ nombre: 'Resistencia a la energía', valor: `${r?.Modificador ?? ''}`.trim(), nota: this.texto(r?.Origen) })),
                // Sus vulnerabilidades (tanda 8z): +50 % del daño de esa energía, una vez aunque la den varias fuentes.
                ...(pj.VulnerabilidadesEnergia ?? []).map((v) => ({ nombre: 'Vulnerabilidad a la energía', valor: textoDeVulnerabilidad(v), nota: origenesDeVulnerabilidad(v) })),
            ].filter((fila) => fila.valor.length > 0),
            bonificadoresDotes: filasDeBonificadoresDotes(pj.BonificadoresDotes),
            bonificadoresRasgos: filasDeBonificadoresRasgos(pj),
            bonificadoresEquipo: filasDeAtaqueDelEquipo(pj),
            reservaPsionica: filasDeLaReservaPsionica(pj.Reserva_psionica),
            enemigos: this.getEnemigosPredilectosVisibles().map((e) => ({
                nombre: e.nombre,
                valor: textoConSigno(e.bono),
                nota: '',
            })),
            // La que conserva sin sus prerrequisitos (al perder un nivel, MJ pág. 87): «… · sin sus prerrequisitos (no se puede usar)».
            dotes: dotesVisiblesPersonaje(pj).map((d) => ({
                texto: d.texto,
                nota: [this.texto(d.ref.Origen), d.ref.Sin_prerrequisitos ? 'sin sus prerrequisitos (no se puede usar)' : '',
                    // La de la tabla que pierde una ex clase: «… · perdida (ex bersérker frenético)» (C1 de la revisión de la 9).
                    notaDePerdida(d.ref.Perdida_por)]
                    .filter(Boolean).join(' · '),
                ref: d.ref,
            })),
            aptitudes: (pj.Claseas ?? []).filter((c) => this.esVisible(c?.Nombre)).map((c) => {
                const extra = this.getExtraVisibleEspecial(c);
                // Lo que da con su extra, con sus mejoras ya sumadas: «Familiaridad con el terreno (Desierto) +2» (tanda 9). Sin
                // cifra, las veces que otra aptitud la mejora con su mismo extra: «… · mejorada 2 veces» (tanda 8z).
                const bonificador = c.Bonificador ?? null;
                const mejoras = bonificador === null ? toInt(c.Mejoras) : 0;
                // La que ha perdido por una ex clase: «Castigar al mal · perdida (ex paladín)».
                const nota = [notaDePerdida(c.Perdida_por), mejoras > 0 ? `mejorada ${mejoras} ${mejoras === 1 ? 'vez' : 'veces'}` : '']
                    .filter(Boolean).join(' · ');
                return {
                    texto: c.Nombre.trim() + (extra ? ` (${extra})` : '') + (bonificador !== null ? ` ${textoConSigno(bonificador)}` : ''), ref: c.Nombre.trim(),
                    ...(nota ? { nota } : {}),
                    ...(aptitudesSinTexto.has(toInt(c.Id)) ? { sinDetalle: true } : {}),
                };
            }),
            gradosSumados: (pj.GradosSumados ?? []).map((grado) => ({
                nombre: grado.especial,
                valor: grado.extra,
                nota: grado.origenes.map((origen) => `${origen.origen} ${origen.grado}`).join(', '),
            })),
            armasNaturales: (pj.Armas_naturales ?? []).filter((a) => this.esVisible(a?.Texto)),
            raciales: this.getRacialesVisibles().map((r) => ({
                texto: r.nombre,
                nota: [this.texto(r.origen), r.energia ? `energía: ${r.energia.toLowerCase()}` : ''].filter((t) => t).join(' · '),
                clave: `${r.id ?? ''}`,
                ref: r,
            })),
            rasgosTipo: (pj.Tipo_criatura?.Rasgos ?? []).filter((r) => this.esVisible(r?.Nombre)).map((r) => ({
                texto: r.Nombre.trim(),
                nota: this.getOrigenRasgoTipo(r),
                clave: `${r.Id ?? ''}`,
                ref: r,
            })),
            plantillas: this.getPlantillasVisibles().map((p: any) => ({ texto: `${p.Nombre}`.trim(), nota: this.detallePlantilla(p), clave: `${p.Id ?? ''}`, ref: p })),
            clasesAsociadas: this.calcularClasesAsociadas(),
            ventajas: this.getVentajasVisibles().map((v) => ({ texto: v.nombre, nota: v.origen ?? '', ref: v })),
            idiomas: (pj.Idiomas ?? []).filter((i) => this.esVisible(i?.Nombre)).map((i) => ({
                texto: i.Nombre.trim(),
                nota: this.texto(i.Origen),
                ayuda: this.texto(i.Descripcion),
            })),
            magia: this.calcularMagia(),
            lanzamientoRacial: lanzamientoRacialPersonaje(pj),
            epicos: this.calcularEpicos(),
            aptitudesEdad: aptitudesDeEdadPersonaje(pj),
            lanzadores: clases
                .map((c) => ({
                    clase: c.Nombre.trim(), texto: textoClasePersonaje(c),
                    // Una ex clase que pierde su magia no lanza: «Conjuros de paladín: perdidos (ex paladín)».
                    detalle: c.Ex?.Pierde_magia
                        ? `Conjuros de ${c.Nombre.trim().toLowerCase()}: perdidos (${c.Ex.Nombre.toLowerCase()})`
                        : this.getSubchipsLanzadorClase(c).join(' · '),
                }))
                .filter((l) => l.detalle.length > 0),
            conjuros: (pj.Conjuros ?? []).filter((c) => this.esVisible(c?.Nombre)).map((c) => ({ texto: c.Nombre.trim(), clave: `${c.Id ?? ''}`, ref: c })),
            sortilegas: this.calcularSortilegas(),
            incarnum: this.calcularIncarnum(clases),
            ...this.calcularEquipo(),
            familiares: this.monstruosVisibles((pj as any).Familiares),
            companeros: this.monstruosVisibles((pj as any).Companeros),
            tituloMontura: pj.Montura ? textosDeLaMascota('montura', fuentesDeLaMascota(pj, this.getCatalogoClasesEfectivo(), 'montura')).etiqueta : '',
            monturas: pj.Montura ? [{
                // «Trueno, caballo de guerra pesado celestial», con sus valores y las aptitudes de su tabla (API 1.57.0; E4).
                texto: nombreConLaCriaturaDeLaMontura(pj.Montura),
                nota: notaDeLaMonturaDeLaFicha(pj.Montura),
                ...(pj.Montura.inactiva ? { ayuda: AYUDA_MASCOTA_INACTIVA } : {}),
            }] : [],
            penalizacionesMascota: (pj.Penalizaciones_mascota ?? []).map((p) => ({
                nombre: 'Ataque y daño con armas', valor: textoConSigno(p.valor, '−'), nota: mientrasDureLaEspera(p),
            })),
            personalidad: this.tienePersonalidadVisible() ? `${pj.Personalidad}`.trim() : '',
            contexto: this.tieneContextoVisible() ? `${pj.Contexto}`.trim() : '',
            // Las imágenes y las voces son las de ahora: en una versión pasada no salen.
            multimedia: !preview && this.version === null,
        };
        modelo.casillasPagina = [...modelo.caracteristicas, ...this.calcularCasillasSalvaciones()];
        Object.assign(modelo, this.calcularHabilidades());
        modelo.pestanas = this.calcularPestanas(modelo);
        return modelo;
    }

    private modeloVacio(): ModeloFicha {
        return {
            tipoPagina: '', tipoPestanas: '', etiquetas: [], motivosHomebrew: [], creador: null, datos: [], franja: [], caracteristicas: [], casillasPagina: [],
            salvaciones: [], defensa: [], bonificadoresCondicionales: [], presaIniciativa: [], defensasEspeciales: [], bonificadoresDotes: [], reservaPsionica: [], bonificadoresRasgos: [], bonificadoresEquipo: [], enemigos: [], habilidades: [],
            habilidadesConRangos: [], verHabilidades: false, dotes: [], aptitudes: [], gradosSumados: [], armasNaturales: [], raciales: [], rasgosTipo: [], plantillas: [],
            clasesAsociadas: [], ventajas: [], idiomas: [], magia: [], lanzadores: [], lanzamientoRacial: null, epicos: null, aptitudesEdad: null, conjuros: [], sortilegas: [],
            incarnum: null, piezas: [], equipo: [], carga: [],
            modificadoresEquipo: [], sinEquipo: false, familiares: [], companeros: [], monturas: [], tituloMontura: '', penalizacionesMascota: [], personalidad: '', contexto: '',
            multimedia: false, pestanas: [],
        };
    }

    private calcularEtiquetas(): EtiquetaFicha[] {
        // PJ o PNJ se ve en todas partes (decisión del propietario del 2026-10-31): el PNJ, con su VD.
        // El personaje épico (NEP 21 o más; reglas épicas, tanda 1), con sus bonificadores en la ayuda.
        const tipo = [...(this.pj?.Muerto ? [{ texto: 'Muerto', aviso: true }] : []), ...etiquetasTipoPersonaje(this.pj), ...(this.pj?.Epico ? [{ texto: 'Épico', ayuda: ayudaEpico(this.pj.Epico) }] : [])];
        if (this.esPreviewNuevoPersonaje || toNumber(this.pj?.Id) <= 0)
            return tipo;
        return [
            ...tipo,
            this.personajeVisiblePublicamente
                ? { texto: 'Público', ayuda: 'Lo puede ver cualquiera' }
                : { texto: 'Privado', ayuda: 'Solo lo ven quien lo creó y su campaña' },
            ...(this.personajeArchivado ? [{ texto: 'Archivado' }] : []),
        ];
    }

    private calcularDatos(clases: Personaje['desgloseClases']): DatoFicha[] {
        const pj = this.pj;
        const preview = this.esPreviewNuevoPersonaje;
        const idRaza = toNumber(pj.Raza?.Id);
        const subtipos = this.getSubtiposVisibles();
        const cuerpo = pj.Cuerpo;
        const ajusteNivel = razaDelCuerpo(pj)?.Ajuste_nivel;
        const dgsRaza = pj.Raza?.Dgs_adicionales;
        const madurez = this.madurezEdad;
        const deidad = this.texto(pj.Deidad);
        return [
            {
                etiqueta: 'Raza',
                valor: this.texto(pj.Raza?.Nombre) || null,
                detalle: !cuerpo && this.texto(pj.Raza?.Tamano?.Nombre) ? `· ${pj.Raza.Tamano.Nombre.trim()}` : null,
                alPulsar: idRaza > 0 ? () => this.verDetallesRaza(this.pj.Raza.Id) : undefined,
            },
            ...(cuerpo ? [{
                etiqueta: 'Cuerpo',
                valor: this.texto(cuerpo.Nombre) || null,
                detalle: this.texto(cuerpo.Via?.Nombre) ? `· por ${cuerpo.Via!.Nombre}` : null,
                alPulsar: () => this.verDetallesRaza(toNumber(cuerpo.Id)),
            }] : []),
            this.datoTamano(),
            {
                etiqueta: 'Tipo de criatura',
                valor: this.texto(pj.Tipo_criatura?.Nombre) || null,
                alPulsar: () => this.verDetallesTipoCriatura(this.pj.Tipo_criatura),
            },
            {
                etiqueta: 'Subtipos',
                valor: subtipos.map((s) => s.Nombre.trim()).join(', ') || null,
                enlaces: subtipos.map((s) => ({ texto: s.Nombre.trim(), alPulsar: () => this.verDetallesSubtipo(s) })),
            },
            // La raza sobre la que se aplica una raza mutada (`rb` de la ficha), con su detalle como la raza.
            {
                etiqueta: 'Raza base',
                valor: this.texto(pj.RazaBase?.Nombre) || null,
                alPulsar: toNumber(pj.RazaBase?.Id) > 0 ? () => this.verDetallesRaza(toNumber(this.pj.RazaBase?.Id)) : undefined,
            },
            {
                etiqueta: clases.length > 1 ? 'Clases' : 'Clase',
                valor: clases.map((c) => textoClasePersonaje(c)).join(', ') || null,
                enlaces: clases.map((c) => ({ texto: textoClasePersonaje(c), alPulsar: () => this.verDetallesClase(c.Nombre) })),
            },
            // Su línea de sangre, el plazo de su próximo nivel y los rasgos que le faltan por elegir.
            ...(pj.Linea_de_sangre ? this.datosDeLaLinea(pj.Linea_de_sangre) : []),
            ...(pj.Elecciones_de_rasgos_pendientes ?? []).map((e) => ({
                etiqueta: 'Rasgo por elegir', valor: textoEleccionDeRasgo(e), detalle: preview ? null : '· se elige al subir de nivel', ancho: 2,
            })),
            // Sus ex clases (el paladín que se volvió vampiro): por qué, que no sube y lo que pierde (MJ págs. 26-55).
            ...clases.filter((c) => !!c.Ex).map((c) => ({ etiqueta: c.Ex!.Nombre, valor: textoExClasePersonaje(c), ancho: 2 })),
            { etiqueta: 'Nivel', valor: this.positivo(this.nivelPersonaje) ? this.nivelPersonaje : null, ayuda: this.nivelDisclaimer },
            {
                etiqueta: 'Valor de desafío (VD)',
                valor: esPnj(pj.tipo) && typeof pj.vd === 'number' ? textoVd(pj.vd) : null,
                ayuda: 'Orientativo: el de su raza a su edad, más sus niveles de clase: +1 por nivel de una clase asociada y +½ por los de las demás hasta sus DG; sin clases, +1 con puntuaciones de élite (Manual de monstruos, pág. 294).',
            },
            {
                etiqueta: 'Características',
                valor: infoDelMetodo(pj.MetodoCaracteristicas)?.nombre ?? null,
            },
            {
                etiqueta: 'Nivel efectivo (NEP)',
                valor: !esPnj(pj.tipo) && this.positivo(pj.NEP) ? toNumber(pj.NEP) : null,
                detalle: this.textoDesgloseNep() ? `· ${this.textoDesgloseNep()}` : null,
                ayuda: this.nepDisclaimer,
            },
            {
                etiqueta: 'Experiencia',
                valor: this.tieneExpVisible() ? `${formatoNumero(toNumber(pj.Experiencia))} PX` : null,
                // La penalización de PX por multiclase (MJ cap. 3), igual en la creación y en la ficha guardada.
                detalle: etiquetaPenalizacionExperiencia(pj.Penalizacion_experiencia)
                    ? `· ${etiquetaPenalizacionExperiencia(pj.Penalizacion_experiencia)}` : null,
                ayuda: textoPenalizacionExperiencia(pj.Penalizacion_experiencia) || null,
            },
            {
                etiqueta: 'DG raciales',
                valor: this.positivo(dgsRaza?.Cantidad)
                    ? `+${textoDadosRaciales(dgsRaza)}${this.texto(dgsRaza.Tipo_criatura) ? ` de ${dgsRaza.Tipo_criatura.trim()}` : ''}`
                    : null,
            },
            { etiqueta: 'Ajuste de nivel', valor: this.positivo(ajusteNivel) ? `+${toNumber(ajusteNivel)}` : null },
            { etiqueta: 'Alineamiento', valor: this.texto(pj.Alineamiento) || null },
            { etiqueta: 'Deidad', valor: deidad || null, alPulsar: deidad ? () => this.verDetallesDeidadPorNombre(this.pj.Deidad) : undefined },
            { etiqueta: 'Región', valor: this.obtenerIdRegionPersonaje() > 0 ? this.nombreRegionPrincipal() : null },
            { etiqueta: 'Género', valor: this.texto(pj.Genero) || null },
            { etiqueta: 'Edad', valor: this.positivo(pj.Edad) ? `${toNumber(pj.Edad)} años` : null },
            { etiqueta: 'Categoría de edad', valor: this.texto(pj.CategoriaEdad?.categoria?.Nombre) || null },
            {
                etiqueta: 'Madurez',
                valor: madurez?.nombre ?? null,
                detalle: textoEnvejecimiento(madurez) ? `· ${textoEnvejecimiento(madurez)}` : null,
                ayuda: madurez ? this.getTooltipMadurezEdad(madurez) : null,
            },
            { etiqueta: 'Altura', valor: this.textoAltura() },
            { etiqueta: 'Peso', valor: this.positivo(pj.Peso) ? `${formatoNumero(toNumber(pj.Peso))} kg` : null },
            { etiqueta: 'Campaña', valor: preview ? null : this.texto(pj.Campana) || null },
            { etiqueta: 'Trama', valor: preview ? null : this.texto(pj.Trama) || null },
            { etiqueta: 'Subtrama', valor: preview ? null : this.texto(pj.Subtrama) || null },
        ];
    }

    private datosDeLaLinea(linea: LineaDeSangreFicha): DatoFicha[] {
        return [
            {
                etiqueta: 'Línea de sangre', valor: linea.nombre, detalle: `· ${textoNivelDeLinea(linea)}`,
                alPulsar: () => this.verDetallesRacialPorNombre({ id: linea.id, nombre: linea.nombre }), ancho: 2,
            },
            { etiqueta: linea.fueraDePlazo ? 'Línea de sangre, fuera de plazo' : 'Próximo nivel de línea', valor: textoProximoPlazo(linea) || null, ancho: 2 },
        ];
    }

    /**
     * El tamaño que cuenta (`tamano` de la ficha): el de la raza movido por las aptitudes que lo cambian, con su espacio y
     * su alcance. Si no es el de la raza, la ayuda dice por qué («Mediano por su raza; Tamaño imponente +1»).
     */
    private datoTamano(): DatoFicha {
        const tamano = this.pj?.Tamano_efectivo;
        const pies = (valor: number | null | undefined) => valor === null || valor === undefined ? null : `${formatoNumero(Number(valor))}'`;
        const medidas = [
            pies(tamano?.espacio) ? `espacio ${pies(tamano?.espacio)}` : null,
            pies(tamano?.alcance) ? `alcance ${pies(tamano?.alcance)}` : null,
        ].filter((parte): parte is string => !!parte);
        const cambia = !!tamano && tamano.pasos !== 0;
        return {
            etiqueta: 'Tamaño',
            valor: this.texto(tamano?.nombre) || null,
            detalle: medidas.length > 0 ? `· ${medidas.join(' · ')}` : null,
            ayuda: cambia
                ? [`${this.texto(tamano?.base?.Nombre)} por su raza`, ...(tamano?.origenes ?? []).map((origen) => `${origen.origen} ${textoConSigno(origen.pasos)}`)].join('; ')
                : null,
        };
    }

    private calcularFranja(): DatoFranja[] {
        const pj = this.pj;
        const defensa = pj.Defensa;
        return [
            // Con la franja de cómo está, los puntos de golpe ya están en ella.
            ...(this.conFranja ? [] : [{ etiqueta: 'Puntos de golpe', etiquetaCorta: 'PG', valor: this.positivo(pj.Vida) ? vidaConEquipo(pj) : null, ayuda: desgloseDeLaVida(pj) || null }]),
            {
                etiqueta: 'Clase de armadura',
                etiquetaCorta: 'CA',
                valor: this.positivo(pj.Ca) ? toNumber(pj.Ca) : null,
                detalle: defensa ? `toque ${defensa.toque.total} · desprev. ${defensa.desprevenido.total}` : null,
                ayuda: this.caDisclaimer,
            },
            { etiqueta: 'Iniciativa', valor: this.iniciativaVisible() ? this.iniciativa : null, ayuda: this.iniciativaDesglose },
            {
                etiqueta: 'Ataque base',
                valor: this.texto(pj.Ataque_base) || null,
                // El bonificador épico de ataque va aparte: suma a todas sus tiradas de ataque, no al ataque base ni a la presa.
                detalle: toNumber(pj.Epico?.bonificadorAtaque) > 0 ? `épico ${textoConSigno(toNumber(pj.Epico?.bonificadorAtaque))}` : null,
                ayuda: pj.Epico ? ayudaEpico(pj.Epico) : null,
            },
            { etiqueta: 'Presa', valor: this.presaDisponible ? this.presa : null, ayuda: this.presaDesglose },
            {
                ...datoFranjaVelocidad(velocidadesDeLaFicha(pj), this.mostrarManiobrabilidad()
                    ? { maniobrabilidad: this.getManiobrabilidadNombre(), abrirReglas: (evento: Event) => this.abrirInfoManiobrabilidad(evento) }
                    : null),
                ayuda: [ayudaDelMovimiento(pj), this.velDisclaimer].filter(Boolean).join('\n'),
            },
        ];
    }

    /** La iniciativa se enseña siempre en la ficha; en la vista previa, con las características ya generadas o si no es +0. */
    private iniciativaVisible(): boolean {
        return !this.esPreviewNuevoPersonaje || this.tieneCaracteristicasParaPreview() || this.iniciativa !== '+0';
    }

    private calcularCaracteristicas(): CasillaFicha[] {
        return casillasCaracteristicasPersonaje(this.pj);
    }

    private calcularCasillasSalvaciones(): CasillaFicha[] {
        return this.salvacionesVisibles.map((s) => {
            const detalle = [
                `clase ${textoConSigno(s.clase)}`,
                s.varios !== 0 ? `varios ${textoConSigno(s.varios)}` : '',
                s.equipo !== 0 ? `equipo ${textoConSigno(s.equipo)}` : '',
                s.epico !== 0 ? `épico ${textoConSigno(s.epico)}` : '',
            ].filter(Boolean).join(' · ');
            return {
                abreviatura: s.nombre.toUpperCase(),
                nombre: s.nombre,
                valor: textoConSigno(s.total),
                detalle,
                ayuda: s.desglose,
                texto: `${s.nombre} ${textoConSigno(s.total)}`,
                secundaria: true,
            };
        });
    }

    private calcularDefensa(): FilaPares[] {
        const pj = this.pj;
        const defensa = pj.Defensa;
        const filas: FilaPares[] = [];
        if (this.positivo(pj.Ca))
            filas.push({ nombre: 'Clase de armadura', valor: `${toNumber(pj.Ca)}`, nota: enLinea(this.caDisclaimer) });
        if (!defensa)
            return filas;
        filas.push(
            { nombre: 'Toque', valor: `${defensa.toque.total}`, nota: textoDesglose(defensa.toque, ' · ') },
            { nombre: 'Desprevenido', valor: `${defensa.desprevenido.total}`, nota: textoDesglose(defensa.desprevenido, ' · ') },
        );
        if (this.llevaArmaduraPuesta || defensa.destrezaMaxima !== null)
            filas.push({ nombre: 'Destreza máxima', valor: textoDestrezaMaxima(defensa.destrezaMaxima), nota: 'La menor de su armadura, su escudo y su carga' });
        if (toNumber(defensa.penalizadorArmadura) !== 0)
            filas.push({ nombre: 'Penalizador de armadura', valor: `${defensa.penalizadorArmadura}`, nota: 'El peor de su armadura y su carga' });
        if (toNumber(defensa.falloConjuroArcano) !== 0)
            filas.push({ nombre: 'Fallo de conjuro arcano', valor: `${defensa.falloConjuroArcano}%` });
        filas.push(...lineasDeFortificacion(defensa.fortificacion).map(({ nombre, valor, de }) => ({ nombre, valor, nota: de })));
        return filas;
    }

    private calcularPresaIniciativa(): FilaPares[] {
        const filas: FilaPares[] = [];
        if (this.iniciativaVisible())
            filas.push({ nombre: 'Iniciativa', valor: this.iniciativa, nota: enLinea(this.iniciativaDesglose) });
        if (this.presaDisponible)
            filas.push({ nombre: 'Presa', valor: this.presa, nota: enLinea(this.presaDesglose) });
        return filas;
    }

    private calcularHabilidades(): Pick<ModeloFicha, 'habilidades' | 'habilidadesConRangos' | 'verHabilidades'> {
        const todas = (this.pj.Habilidades ?? []).filter((h) => this.esVisible(h?.Nombre));
        const fila = (h: Personaje['Habilidades'][number]): HabilidadFila => {
            const extra = this.getExtraVisibleHabilidad(h);
            return {
                nombre: h.Nombre.trim() + (tieneTextoVisible(extra) ? ` (${extra})` : ''),
                car: `${h.Car ?? ''}`.trim().slice(0, 3),
                rangos: rangosConGratuitos(h) + toNumber(h.Rangos_varios),
                total: textoConSigno(totalHabilidad(h)),
                nota: [h.Clasea ? 'de clase' : '', h.Guardada === false ? 'sin guardar' : '',
                    toNumber(h.Rangos_gratuitos) > 0 ? textoRangosGratuitos(toNumber(h.Rangos_gratuitos)) : '', this.texto(h.Varios), textoBonosHabilidad(h), textoElegir10(h)]
                    .filter(Boolean).join(' · '),
                sinGuardar: h.Guardada === false,
            };
        };
        const habilidades = todas.map(fila);
        const habilidadesConRangos = todas
            .filter((h) => rangosConGratuitos(h) + toNumber(h.Rangos_varios) > 0 || this.esVisible(h.Varios))
            .map(fila);
        return {
            habilidades,
            habilidadesConRangos,
            // En la vista previa solo se enseñan si ya tiene rangos en alguna; en la ficha, también para ver todas.
            verHabilidades: habilidadesConRangos.length > 0 || (!this.esPreviewNuevoPersonaje && habilidades.length > 0),
        };
    }

    /**
     * La nota de una plantilla en la ficha: sus DG, su ajuste y si es heredada. Sin los PG de sus DG: ya van en los PG
     * del personaje, y `Suma_dgs_lic` es el dato del bloque del animal, que no vale para cualquier Constitución.
     */
    private detallePlantilla(p: any): string {
        return [
            toNumber(p?.Multiplicador_dgs_lic) > 0 ? `${toNumber(p.Multiplicador_dgs_lic)}${`${p?.Tipo_dgs_lic ?? ''}`.trim()} DG adicionales` : '',
            toNumber(p?.Ajuste_nivel) > 0 ? `ajuste de nivel +${toNumber(p.Ajuste_nivel)}` : '',
            p?.Heredada ? 'heredada' : 'adquirida',
            toNumber(p?.Sesion_adquirida) > 0 ? `en la sesión ${toNumber(p.Sesion_adquirida)}` : '',
        ].filter(Boolean).join(' · ');
    }

    private calcularMagia(): DatoFicha[] {
        const pj = this.pj;
        const prohibidas = this.getEscuelasProhibidasVisibles();
        return [
            { etiqueta: 'Escuela especialista', valor: this.tieneEscuelaEspecialista() ? this.texto(pj.Escuela_especialista?.Nombre) || null : null },
            { etiqueta: 'Escuelas prohibidas', valor: prohibidas.join(', ') || null },
            {
                etiqueta: 'Disciplina especialista',
                valor: this.esVisible(pj.Disciplina_especialista?.Nombre)
                    ? this.texto(pj.Disciplina_especialista.Calificativo) || this.texto(pj.Disciplina_especialista.Nombre)
                    : null,
            },
            { etiqueta: 'Disciplina prohibida', valor: this.texto(pj.Disciplina_prohibida) || null },
            {
                etiqueta: 'Dominios',
                valor: this.getDominiosVisibles().join(', ') || null,
                // Los de un ex clérigo: «Dominios: perdidos (ex clérigo)».
                ...((pj.Dominios_perdidos_por ?? []).length > 0
                    ? { detalle: `· perdidos (${(pj.Dominios_perdidos_por ?? []).map((n) => n.toLowerCase()).join(', ')})` } : {}),
            },
        ];
    }

    private calcularSortilegas(): EntradaLista<AptitudSortilega>[] {
        // Las de sus dotes ya vienen de la API en la ficha; en la vista previa se suman aquí.
        const deDotes = this.esPreviewNuevoPersonaje ? sortilegasDeLasDotes(this.pj.DotesContextuales) : [];
        const fuente = [...(this.pj.Sortilegas ?? []), ...deDotes].filter((s) => this.esVisible(s?.Conjuro?.Nombre));
        const lineas = sortilegasVisibles(fuente.map((s) => ({ ...s, Dg: s.Dgs_necesarios })));
        return fuente.map((s, i) => ({
            texto: lineas[i]?.nombre ?? `${s.Conjuro.Nombre}`.trim(),
            nota: [lineas[i]?.detalle ?? '', this.texto(s.Descripcion)].filter(Boolean).join(' · '),
            ayuda: this.texto(s.Origen) ? `Origen: ${s.Origen.trim()}` : '',
            clave: `${s.Conjuro.Id ?? ''}`,
            ref: s,
        }));
    }

    private calcularEquipo(): Pick<ModeloFicha, 'piezas' | 'equipo' | 'carga' | 'modificadoresEquipo' | 'sinEquipo'> {
        const pj = this.pj;
        const piezas = this.piezasEquipo;
        const cargaVisible = (valor: unknown) => this.tieneCaracteristicasParaPreview()
            ? Number.isFinite(Number(valor))
            : this.positivo(valor);
        const kg = (lb: number) => formatoNumero(lb * 0.453592);
        const ligera = toNumber(pj.Capacidad_carga?.Ligera);
        const media = toNumber(pj.Capacidad_carga?.Media);
        const pesada = toNumber(pj.Capacidad_carga?.Pesada);
        return {
            piezas: this.conLoSinIdentificar(piezas.map((pieza) => ({
                texto: nombreConCantidad(pieza),
                aviso: textoEncargoPieza(pieza.encargo),
                nota: [pieza.encargo ? '' : textoEquipadoPieza(pieza), ...detallesPiezaEquipo(pieza)].filter(Boolean).join(' · '),
                casos: casosDeLaPieza(pieza),
                ayuda: [desgloseDelArma(pieza.arma?.ataques), ayudaDelAlcance(pieza.arma), this.texto(pieza.notas)].filter(Boolean).join('\n'),
                clave: `${pieza.id}`,
                ref: pieza,
            }))),
            equipo: [
                {
                    etiqueta: 'Peso total',
                    valor: piezas.length > 0 ? textoPeso(pj.PesoEquipo ?? 0) : null,
                    detalle: piezas.length > 0 && pj.Movimiento?.carga ? `· carga ${pj.Movimiento.carga.nombre}` : null,
                    ayuda: 'El peso de todo lo que lleva encima',
                },
                {
                    etiqueta: 'Dinero',
                    valor: pj.Dinero ? textoPrecio(pj.Dinero.po ?? 0) : null,
                    ayuda: pj.Dinero ? `Dinero inicial: ${textoPrecio(pj.Dinero.dineroInicial ?? 0)}` : null,
                },
            ],
            carga: [
                { etiqueta: 'Carga ligera', valor: cargaVisible(pj.Capacidad_carga?.Ligera) ? textoPeso(ligera) : null, ayuda: `${kg(ligera)} kg` },
                { etiqueta: 'Carga media', valor: cargaVisible(pj.Capacidad_carga?.Media) ? textoPeso(media) : null, ayuda: `${kg(media)} kg` },
                {
                    etiqueta: 'Carga pesada',
                    valor: cargaVisible(pj.Capacidad_carga?.Pesada) ? textoPeso(pesada) : null,
                    ayuda: `${kg(pesada)} kg\nLevantar sobre la cabeza: ${textoPeso(pesada)}\nLevantar del suelo: ${textoPeso(pesada * 2)}\nEmpujar o arrastrar: ${textoPeso(pesada * 5)}`,
                },
            ],
            modificadoresEquipo: this.modificadoresEquipo.map((modificador) => ({
                texto: textoModificadorEquipo(modificador),
                nota: this.texto(modificador.origen),
                ayuda: ayudaDeModificadorEquipo(modificador),
            })),
            sinEquipo: !this.esPreviewNuevoPersonaje && piezas.length < 1 && !pj.SinIdentificar?.objetos.length,
        };
    }

    /** Lo que lleva sin saber qué es, entre lo que no se ha puesto, por su nombre. */
    private conLoSinIdentificar(piezas: EntradaPieza[]): EntradaPieza[] {
        for (const objeto of this.pj.SinIdentificar?.objetos ?? []) {
            const entrada: EntradaPieza = { texto: nombreDelBotin(objeto), nota: objeto.tesoro ?? '', clave: `sin-identificar-${objeto.id}`, sinIdentificar: objeto };
            const siguiente = piezas.findIndex(({ ref, texto }) => !ref?.equipado && texto.localeCompare(entrada.texto, 'es') > 0);
            piezas.splice(siguiente < 0 ? piezas.length : siguiente, 0, entrada);
        }
        return piezas;
    }

    private monstruosVisibles(lista: unknown): EntradaLista<MonstruoDetalle>[] {
        return toArray(lista)
            .map((item) => item as MonstruoDetalle)
            .filter((monstruo) => toNumber(monstruo?.Id) > 0 && this.esVisible(monstruo?.Nombre))
            .sort(porNombre)
            .map((monstruo) => ({
                texto: `${monstruo.Nombre}`.trim(), clave: `${monstruo.Id}`, ref: monstruo,
                // La mascota inactiva hasta que vuelva a cumplir (`Inactiva` de la ficha; el motivo lo dice «Lo que cambia»).
                ...((monstruo as { Inactiva?: boolean; }).Inactiva ? { nota: `(${NOTA_MASCOTA_INACTIVA})`, ayuda: AYUDA_MASCOTA_INACTIVA } : {}),
            }));
    }

    private calcularEpicos(): ModeloFicha['epicos'] {
        const epicos = this.pj?.ConjurosEpicos;
        if (!epicos || (epicos.porSaber.length < 1 && epicos.conjuros.length < 1))
            return null;
        return {
            espacios: filasDeEspaciosEpicos(epicos),
            conjuros: epicos.conjuros.map((conjuro) => ({ texto: conjuro.nombre, nota: `(${notaDelConjuroEpico(conjuro)})`, clave: `${conjuro.id}`, ref: conjuro.id })),
        };
    }

    private calcularPestanas(m: ModeloFicha): ModeloFicha['pestanas'] {
        const hay = (...listas: unknown[][]) => listas.some((lista) => lista.length > 0);
        const visibles: Record<PestanaFicha, boolean> = {
            combate: true,
            habilidades: m.verHabilidades,
            capacidades: !!m.aptitudesEdad || this.conFranja && this.gastaUsos || hay(m.dotes, m.aptitudes, m.gradosSumados, m.armasNaturales, m.raciales, m.rasgosTipo, m.plantillas, m.clasesAsociadas, m.ventajas, m.idiomas, m.familiares, m.companeros, m.monturas),
            magia: !!m.lanzamientoRacial || this.conFranja && this.gastaMagia || !!m.epicos || this.tieneDatos(m.magia) || hay(m.lanzadores, m.conjuros, m.sortilegas),
            incarnum: !!m.incarnum,
            equipo: this.tieneDatos(m.equipo) || this.tieneDatos(m.carga) || hay(m.piezas, m.modificadoresEquipo) || m.sinEquipo,
            historia: true,
            historial: this.muestraSesiones,
        };
        return (Object.keys(NOMBRES_PESTANAS) as PestanaFicha[])
            .filter((id) => visibles[id])
            .map((id) => ({ id, nombre: NOMBRES_PESTANAS[id] }));
    }

    // Salidas: los enlaces a otros detalles

    @Output() ventajaDetallesPorNombre: EventEmitter<{ nombre: string; origen?: string; }> = new EventEmitter<{ nombre: string; origen?: string; }>();
    verDetallesVentajaPorNombre(ventaja: VentajaVisible): void {
        const referencia = this.normalizarVentajaReferencia(ventaja);
        const nombre = `${referencia.nombre ?? ''}`.trim();
        if (!this.esVisible(nombre))
            return;
        this.ventajaDetallesPorNombre.emit({ nombre, origen: referencia.origen });
    }

    @Output() deidadDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    verDetallesDeidadPorNombre(nombreDeidad: string): void {
        const nombre = `${nombreDeidad ?? ''}`.trim();
        if (this.esVisible(nombre))
            this.deidadDetallesPorNombre.emit(nombre);
    }

    toDoteContextualFallback(dote: DoteLegacy): DoteContextual {
        const fallbackDote: Dote = {
            Id: 0,
            Nombre: dote.Nombre,
            Descripcion: dote.Descripcion,
            Beneficio: dote.Beneficio,
            Normal: '',
            Especial: '',
            Manual: { Id: 0, Nombre: 'Desconocido', Pagina: dote.Pagina ?? 0 },
            Tipos: [],
            Repetible: 0,
            Repetible_distinto_extra: 0,
            Repetible_comb: 0,
            Comp_arma: 0,
            Oficial: true,
            Extras_soportados: {
                Extra_arma: 0,
                Extra_armadura_armaduras: 0,
                Extra_armadura_escudos: 0,
                Extra_armadura: 0,
                Extra_escuela: 0,
                Extra_habilidad: 0,
            },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
            Modificadores: {},
            Prerrequisitos: {},
        };

        return {
            Dote: fallbackDote,
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: this.pj.Id,
                Id_extra: -1,
                Extra: dote.Extra ?? '',
                Origen: dote.Origen ?? 'Desconocido',
            }
        };
    }

    @Output() doteDetalles: EventEmitter<DoteContextual> = new EventEmitter<DoteContextual>();
    verDetallesDote(dote: DoteLegacy) {
        const contextual = (this.pj.DotesContextuales ?? []).find((dc) =>
            dc.Dote.Nombre === dote.Nombre && (dc.Contexto.Extra ?? '') === (dote.Extra ?? ''));
        this.doteDetalles.emit(contextual ?? this.toDoteContextualFallback(dote));
    }

    @Output() conjuroDetalles: EventEmitter<Conjuro> = new EventEmitter<Conjuro>();
    verDetallesConjuro(value: Conjuro) {
        this.conjuroDetalles.emit(value);
    }

    @Output() conjuroDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesConjuroPorId(id: number): void {
        if (Number(id) > 0)
            this.conjuroDetallesId.emit(Number(id));
    }

    @Output() sortilegaDetalles: EventEmitter<AptitudSortilega> = new EventEmitter<AptitudSortilega>();
    verDetallesSortilega(value: AptitudSortilega) {
        if (this.pj.Sortilegas)
            this.sortilegaDetalles.emit(value);
    }

    @Output() tipoDetalles: EventEmitter<TipoCriatura> = new EventEmitter<TipoCriatura>();
    verDetallesTipoCriatura(value: TipoCriatura) {
        this.tipoDetalles.emit(value);
    }

    @Output() razaDetalles: EventEmitter<number> = new EventEmitter<number>();
    verDetallesRaza(idRaza: number) {
        const id = Number(idRaza);
        if (Number.isFinite(id) && id > 0)
            this.razaDetalles.emit(id);
    }

    @Output() rasgoDetalles: EventEmitter<Rasgo> = new EventEmitter<Rasgo>();
    verDetallesRasgo(value: Rasgo) {
        this.rasgoDetalles.emit(value);
    }

    @Output() fusionDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesFusion(id: number | null): void {
        if (Number(id) > 0)
            this.fusionDetallesId.emit(Number(id));
    }

    @Output() chakraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesChakra(id: number): void {
        if (Number(id) > 0)
            this.chakraDetallesId.emit(Number(id));
    }

    @Output() claseDetalles: EventEmitter<string> = new EventEmitter<string>();
    verDetallesClase(nombreClase: string) {
        if (nombreClase && nombreClase.trim().length > 0)
            this.claseDetalles.emit(nombreClase.trim());
    }

    @Output() perfilPublicoDetalles: EventEmitter<{ uid: string; initialDisplayName?: string | null; }> =
        new EventEmitter<{ uid: string; initialDisplayName?: string | null; }>();
    verPerfilPublicoCreador(): void {
        const ownerUid = this.ownerUidNormalizado();
        if (ownerUid.length < 1 || !this.chipCreadorClickable)
            return;
        this.perfilPublicoDetalles.emit({
            uid: ownerUid,
            initialDisplayName: `${this.pj?.ownerDisplayName ?? ''}`.trim() || null,
        });
    }

    @Output() especialDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    verDetallesEspecialPorNombre(nombreEspecial: string) {
        if (this.esVisible(nombreEspecial))
            this.especialDetallesPorNombre.emit(nombreEspecial.trim());
    }

    @Output() racialDetallesPorNombre: EventEmitter<RacialReferencia> = new EventEmitter<RacialReferencia>();
    verDetallesRacialPorNombre(racial: RacialReferencia) {
        const nombreRacial = `${racial?.nombre ?? ''}`.trim();
        if (!this.esVisible(nombreRacial))
            return;
        this.racialDetallesPorNombre.emit({
            id: Number.isFinite(Number(racial?.id)) && Number(racial.id) > 0 ? Number(racial.id) : null,
            nombre: nombreRacial,
        });
    }

    @Output() plantillaDetalles: EventEmitter<{ id?: number | null; nombre: string; }> = new EventEmitter<{ id?: number | null; nombre: string; }>();
    verDetallesPlantilla(plantilla: any) {
        const nombre = `${plantilla?.Nombre ?? ''}`.trim();
        if (!this.esVisible(nombre))
            return;
        const id = Number(plantilla?.Id);
        this.plantillaDetalles.emit({ id: Number.isFinite(id) && id > 0 ? id : null, nombre });
    }

    @Output() monstruoDetalles: EventEmitter<MonstruoDetalle> = new EventEmitter<MonstruoDetalle>();
    verDetallesMonstruo(monstruo: MonstruoDetalle): void {
        const id = toNumber(monstruo?.Id);
        if (Number.isFinite(id) && id > 0)
            this.monstruoDetalles.emit(monstruo);
    }

    @Output() subtipoDetalles: EventEmitter<{ Id?: number | null; Nombre: string; }> = new EventEmitter<{ Id?: number | null; Nombre: string; }>();
    verDetallesSubtipo(subtipo: SubtipoRef) {
        const nombre = `${subtipo?.Nombre ?? ''}`.trim();
        if (!this.esVisible(nombre))
            return;
        const id = Number(subtipo?.Id);
        this.subtipoDetalles.emit({ Id: Number.isFinite(id) && id > 0 ? id : null, Nombre: nombre });
    }
}
