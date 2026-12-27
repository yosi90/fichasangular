import {
    DanoExtraDto, FortificacionDto, IncrementoDistanciaDto, MejoraPorPoderDto, PersonajeCompraPiezaDto,
} from 'src/app/interfaces/personajes-api';
import type { ReglaIgnorada } from 'src/app/services/utils/reglas-ignoradas';

/*
 * Las poblaciones de una campaña y sus tiendas (API 1.104.0). Contrato: `docs/publica/POBLACIONES_FRONT.md`,
 * `endpoints/campanas.md` («Las poblaciones de una campaña») y `endpoints/personajes.md` («Comprar y vender en una
 * población»). La web pinta lo que manda la API: ni calcula precios ni reparte el dinero.
 */

/** La vista de una población: la del máster lleva lo que el jugador no puede saber. */
export type VistaPoblacion = 'master' | 'jugador';

export interface TamanoPoblacionOpcion {
    id: number;
    nombre: string;
    habitantesMinimo: number;
    /** `null` en la mayor: no tiene tope. */
    habitantesMaximo: number | null;
    limitePo: number;
}

/** `GET /campanas/poblaciones/opciones`: lo que se puede pedir al crear una. */
export interface OpcionesPoblacion {
    mezclas: string[];
    razas: string[];
    tamanos: TamanoPoblacionOpcion[];
    mercancias: { clave: string; nombre: string; magica: boolean; }[];
}

/** Lo que se pide al crear una (`POST`) o al rehacerla (`rehacer` del `PATCH`); lo que falta sale al azar. */
export interface PedidoPoblacion {
    semilla?: string | null;
    tamano?: string | null;
    habitantes?: number | null;
    nombre?: string | null;
    mezcla?: string | null;
    raza?: string | null;
    puerto?: boolean | null;
    manuales?: number[] | null;
    sobra?: string[] | null;
    falta?: string[] | null;
    malditos?: number | null;
}

export interface CrearPoblacionDto extends PedidoPoblacion {
    visible?: boolean;
    grupo?: boolean;
}

/** Una fila de `GET /campanas/{id}/poblaciones`. */
export interface PoblacionResumen {
    id: number;
    nombre: string | null;
    tamano: string;
    habitantes: number;
    puerto: boolean;
    /** `null` para el jugador, que tampoco ve los habitantes exactos. */
    limitePo: number | null;
    visible: boolean;
    grupo: boolean;
    revision: number;
}

export interface PoblacionesCampana {
    idCampana: number;
    dia: number;
    /** Si las crea y las cambia (el máster). */
    puedeCambiarlas: boolean;
    permitirTiendaGeneral: boolean;
    poblaciones: PoblacionResumen[];
}

/** Lo que llevan todas las respuestas de una población. */
export interface CabeceraPoblacion {
    id: number;
    idCampana: number;
    nombre: string | null;
    visible: boolean;
    grupo: boolean;
    revision: number;
    dia: number;
}

/** Una tienda (u oficio) de la población, con cuántas filas tiene de lo mágico y de lo corriente. */
export interface TiendaPoblacion {
    clave: string;
    nombre: string;
    /** Cuántas hay de ese oficio; 0 en las cuentas de una página de mercancía, que no lo dicen. */
    establecimientos: number;
    magicas: number;
    corrientes: number;
}

/** Quien lanza conjuros o crea objetos allí. */
export interface QuienPoblacion {
    idClase: number | null;
    clase: string;
    nivel: number;
    nivelLanzador: number | null;
}

/** Lo que se sabe de la población: exacto para el máster; a ojo (habitantes con una cifra, el dinero en palabras) para el jugador. */
export interface DatosPoblacion {
    tamano: string;
    habitantes: number;
    puerto: boolean;
    /** El nivel de los conjuros que se encuentran seguro; `null`, ninguno. */
    conjurosSeguros: number | null;
    razas: string[];
    /** «de sobra», «va quedando poco» o «casi nada»; vacío en la del máster. */
    dineroAOjo: string;
}

/** Lo que solo ve el máster de una población. */
export interface DatosDelMaster {
    limitePo: number;
    dinero: { total: number; disponible: number; };
    mezcla: string;
    razas: { raza: string; cuantos: number; }[];
    centrosDePoder: { tipo: string; alineamiento: string; }[];
    /** Quién manda la guardia; vacío, no hay. */
    condestable: string;
    guardias: number;
    milicia: number;
    gente: { idClase: number; clase: string; niveles: { nivel: number; cuantos: number; }[]; }[];
    lanzan: (QuienPoblacion & { conjurosHasta: number | null; })[];
    crean: (QuienPoblacion & { idDote: number; dote: string; })[];
    semilla: string;
    manuales: number[];
    sobra: string[];
    falta: string[];
    malditos: number;
    /** De lo mágico que salió, cuánto era demasiado caro para venderse allí. */
    tiradas: { huecos: number; demasiadoCaras: number; };
    /** Lo que cambió la última vez que pasaron días o se renovó lo mágico (`dias` 0); `null`, nada todavía. */
    ultimoPaso: { dias: number; nuevas: number; retiradas: number; } | null;
}

/** `GET /campanas/{id}/poblaciones/{idPoblacion}`. */
export interface PoblacionDetalle extends CabeceraPoblacion {
    datos: DatosPoblacion;
    tiendas: TiendaPoblacion[];
    /** `null` en la vista del jugador. */
    master: DatosDelMaster | null;
}

/** Lo que es y lo que hace una pieza a la venta, con su mejora ya puesta; de una maldita, lo que aparenta. */
export interface DetalleMercancia {
    encantamientos: { id: number; nombre: string; cabeza: number; }[];
    material: { id: number; nombre: string; } | null;
    /** `null`, el de quien la lleve. */
    tamano: { id: number; nombre: string; } | null;
    conjuro: { id: number; nombre: string; } | null;
    /** `ataque2`, el de la otra cabeza de un arma doble; `danosExtra`, los dados de sus aptitudes (el fuego de *flamígera*). */
    arma: {
        dano: string | null; critico: string | null; ataque: number; ataque2: number | null;
        danosExtra: DanoExtraDto[]; incrementoDistancia: IncrementoDistanciaDto | null; mejoraPorPoder: MejoraPorPoderDto | null;
    } | null;
    armadura: { esEscudo: boolean; ca: number; bonDes: number | null; penalizador: number; falloArcano: number; } | null;
    municion: { danosExtra: DanoExtraDto[]; } | null;
    fortificacion: FortificacionDto | null;
}

/** Una línea del mostrador: las piezas iguales van juntas (`ids`). */
export interface FilaMercancia {
    ids: string[];
    /** En qué campo de la compra va: `mercancia` (sus `ids`), `piezas` (su `pieza`) o `sinFicha` (su `nombre`). */
    seCompraCon: 'mercancia' | 'piezas' | 'sinFicha';
    /** Falta en lo que no tiene ficha (un poni, una noche de posada). */
    pieza: PersonajeCompraPiezaDto | null;
    /** `null` en lo que no tiene ficha. */
    detalle: DetalleMercancia | null;
    nombre: string;
    precio: number;
    /** Lo que pesa una, en libras; `null` si no se sabe. */
    peso: number | null;
    /** Los `idManual` de los que sale: los que mira la compra si la campaña los limita. */
    manuales: number[];
    tiendas: string[];
    magica: boolean;
    /** `null`: las que hagan falta. */
    unidades: number | null;
    nueva: boolean;
    // Solo para el máster
    precioOriginal: number | null;
    notas: string[];
    /** Lo que es de verdad una pieza maldita. */
    maldita: { nombre: string; } | null;
    seVaElDia: number | null;
}

export interface FiltrosMercancia {
    limit?: number;
    offset?: number;
    orden?: 'tienda' | 'nombre' | 'precio';
    buscar?: string;
    tienda?: string | null;
    magica?: boolean | null;
    nuevas?: boolean;
    precioMaximo?: number | null;
    vista?: VistaPoblacion;
}

export interface PaginaMercancia extends CabeceraPoblacion {
    total: number;
    tiendas: TiendaPoblacion[];
    mercancia: FilaMercancia[];
}

/** Lo que el máster pone en una tienda (`anadir` del `PATCH`): una pieza o algo sin ficha con su nombre y su precio. */
export interface AnadirPiezaDto {
    pieza?: PersonajeCompraPiezaDto;
    nombre?: string;
    precio?: number;
    tienda?: string;
    cantidad?: number;
    siempre?: boolean;
    maldita?: number;
}

/** `PATCH /campanas/{id}/poblaciones/{idPoblacion}`: solo lo que cambia. */
export interface CambiosPoblacionDto {
    revision?: number;
    nombre?: string | null;
    visible?: boolean;
    grupo?: boolean;
    rehacer?: Omit<PedidoPoblacion, 'nombre'>;
    renovar?: boolean;
    quitar?: string[];
    /** Con el precio nulo, vuelve el suyo. */
    precios?: { id: string; precio: number | null; }[];
    anadir?: AnadirPiezaDto[];
    dinero?: number | null;
}

/** `POST /campanas/{id}/tiempo`. */
export interface PasoDelTiempo {
    dia: number;
    poblaciones: { id: number; nombre: string | null; nuevas: number; retiradas: number; }[];
}

/** `POST …/conjuro`: si hay quien lo lance, quién (`loHace`) y lo que cobra. */
export interface ConsultaConjuro {
    puede: boolean;
    motivos: MotivoComercio[];
    nombre: string;
    /** `null` si nadie lo lanza allí. */
    precio: number | null;
    nivelConjuro: number | null;
    nivelLanzador: number | null;
    loHace: QuienPoblacion | null;
}

/** Por qué no se puede algo, en una frase, y si el máster lo puede permitir. */
export interface MotivoComercio {
    codigo: string;
    mensaje: string;
    loPermiteElMaster: boolean;
}

// Los encargos

export type QuienHace = 'poblacion' | 'personaje';

export interface Encargo {
    id: number;
    quien: QuienHace;
    que: 'nueva' | 'mejora';
    nombre: string;
    idPersonajeEquipo: number | null;
    idPoblacion: number | null;
    lugar: string | null;
    po: number;
    px: number;
    dias: number;
    diaEntrega: number;
    enCurso: boolean;
    /** Los días que faltan; 0, ya está. */
    faltan: number;
    listo: boolean;
    /** Solo en los de la campaña. */
    personaje: { id: number; nombre: string; } | null;
}

export interface EncargosCampana {
    dia: number;
    encargos: Encargo[];
}

/** Lo que se manda a `POST /personajes/{id}/encargos/consulta` y, con quién la hace, en el evento `encargo`. */
export interface PedidoEncargo {
    pieza: Partial<PersonajeCompraPiezaDto>;
    idPersonajeEquipo?: number;
    cantidad?: number;
    idPoblacion?: number;
}

/** Una manera de tener la pieza: si se puede, por qué no, lo que cuesta y cuándo está. */
export interface OpcionEncargo {
    puede: boolean;
    motivos: MotivoComercio[];
    po: number;
    px: number;
    dias: number;
    diaEntrega: number;
}

export interface RequisitoEncargo {
    que: string;
    nombre: string;
    cumple: boolean;
    tiene: string;
    /** Los PX de los que no puede bajar; `null` en los demás. */
    noBajaDe: number | null;
    /** Alguien de la población pone el conjuro que le falta. */
    conAyuda: boolean;
}

export interface OpcionPersonaje extends OpcionEncargo {
    requisitos: RequisitoEncargo[];
    desglose: { materiales: number; piezaSinMagia: number; ayuda: number; };
    /** Lo que pide el catálogo y no se puede comprobar («ser elfo»): lo confirma quien apunta. */
    aComprobar: string | null;
}

export interface ConsultaEncargo {
    que: 'nueva' | 'mejora';
    nombre: string;
    dia: number;
    precio: number;
    desglose: { queda: number; yaVale: number; };
    /** `null` sin población. */
    poblacion: (OpcionEncargo & { loHace: QuienPoblacion | null; }) | null;
    personaje: OpcionPersonaje;
    reglasIgnoradas: ReglaIgnorada[];
}

// Vender

/** Una pieza de `POST /personajes/{id}/ventas/consulta`. */
export interface PiezaALaVenta {
    idPersonajeEquipo: number;
    nombre: string;
    cantidad: number;
    elegida: boolean;
    daPorUnidad: number | null;
    /** Cuántas le compran de las que se piden. */
    compran: number;
    po: number;
    /** Por qué no la compran, o por qué no más: la frase de la API. */
    mensaje: string | null;
}

export interface ConsultaVentas {
    piezas: PiezaALaVenta[];
    total: number;
}

/** Una pieza maldita que lleva un personaje sin saberlo (`GET /campanas/{id}/malditos`, solo el máster). */
export interface PiezaMaldita {
    idPersonajeEquipo: number;
    personaje: { id: number; nombre: string; };
    parece: string;
    es: { id: number; nombre: string; };
}
