import { PersonajeCompraPiezaDto } from './personajes-api';

/*
 * El tesoro de un encuentro y el botín del grupo (contrato: `docs/publica/POBLACIONES_FRONT.md`, «El tesoro de un encuentro»,
 * API 1.105.0). En las rutas el botín se llama `fondo`.
 */

export interface PersonajeBreve {
    id: number;
    nombre: string;
}

/** Una pieza como la que se compra: se pasa al reparto tal como vino de la tirada (con su `magia`, `valorAnadido`…). */
export type PiezaDelTesoro = Partial<PersonajeCompraPiezaDto> & Record<string, unknown>;

// La tirada

export interface Monedas {
    pc: number;
    pp: number;
    po: number;
    ppt: number;
}

export type MalditaDelTesoro = { id: number; nombre: string; };

export interface ObjetoDelTesoro {
    /** `mundano`, `menor`, `intermedio` o `mayor`: para tirar otro en su lugar; vacía en lo que añade el máster. */
    categoria: string;
    /** `null`, algo sin ficha. */
    pieza: PiezaDelTesoro | null;
    nombre: string;
    valor: number;
    cantidad: number;
    magica: boolean;
    maldita: MalditaDelTesoro | null;
    notas: string[];
    /** Lo que se ve de algo mágico sin identificarlo («Anillo»). */
    parece: string;
}

export interface BienDelTesoro {
    /** `gema` o `arte`, para tirar otro en su lugar; vacío en lo que añade el máster. */
    tipo: string;
    nombre: string;
    valor: number;
}

export interface TesoroTirado {
    semilla: string;
    monedas: Monedas;
    bienes: BienDelTesoro[];
    objetos: ObjetoDelTesoro[];
    /** Lo que dice la ficha de una criatura y no se puede tirar. */
    avisos: string[];
}

export interface CriaturaDelTesoro {
    idMonstruo?: number;
    nombre?: string;
    vd?: string;
    tesoro?: string;
    cuantas?: number;
}

export type PedidoDeTesoro = ({ nivel: number; } | { criaturas: CriaturaDelTesoro[]; }) & { malditos?: boolean; };

// El reparto

export type ObjetoDelRepartoDto =
    | { pieza: PiezaDelTesoro; maldita?: number; sinIdentificar?: boolean; parece?: string; }
    | { nombre: string; cantidad?: number; valor?: number; };

export interface ParteDelRepartoDto {
    monedas?: Partial<Monedas>;
    bienes?: { nombre?: string; valor: number; }[];
    objetos?: ObjetoDelRepartoDto[];
}

/** Lo que se deja: a unos personajes, en su sesión abierta, y al botín del grupo. */
export interface RepartoDto {
    concepto?: string;
    reparto?: (ParteDelRepartoDto & { idPersonaje: number; })[];
    fondo?: ParteDelRepartoDto;
}

// El botín

/** Un personaje de la campaña al que se le puede dar algo: `sesionAbierta`, el número de la suya. */
export interface PersonajeDelBotin extends PersonajeBreve {
    pnj: boolean;
    sesionAbierta: number | null;
    mio: boolean;
}

/** Lo que solo sabe el máster de algo que nadie ha identificado (o de lo del botín). */
export interface SecretoDelObjeto {
    valor: number | null;
    maldita: MalditaDelTesoro | null;
    /** Ya se sabe que está maldita. */
    descubierta: boolean;
    tamano: string | null;
    cargas: number | null;
}

export interface ObjetoDelBotin {
    id: number;
    sinIdentificar: boolean;
    parece: string | null;
    /** Al jugador, `null` mientras nadie lo identifique. */
    nombre: string | null;
    cantidad: number;
    tesoro: string | null;
    personaje: PersonajeBreve | null;
    conSorbo: boolean;
    loDejo: PersonajeBreve | null;
    /** `null` para quien juega. */
    master: SecretoDelObjeto | null;
}

export interface MotivoDelBotin {
    codigo: string;
    mensaje: string;
}

export interface DineroCogido {
    personaje: PersonajeBreve | null;
    mio: boolean;
    po: number;
    devolvible: number;
    motivo: MotivoDelBotin | null;
}

export interface ObjetoCogido {
    id: number;
    sinIdentificar: boolean;
    parece: string | null;
    nombre: string | null;
    cantidad: number;
    tesoro: string | null;
    personaje: PersonajeBreve | null;
    mio: boolean;
    devolvibles: number;
    motivo: MotivoDelBotin | null;
}

/** Un conjuro que dice lo que es algo sin identificar. */
export interface ConjuroQueIdentifica {
    idConjuro: number;
    nombre: string;
    tiempo: string;
    costePo: number;
    /** Lo que vale el foco que pide, que no se gasta. */
    focoPo: number;
    /** Solo al máster: la probabilidad de que descubra una maldición. */
    descubreLaMaldicion: { porcentaje: number; porNivelDeLanzador: boolean; } | null;
}

export interface BotinDelGrupo {
    po: number;
    /** Solo el máster: corregir lo que hay. */
    puedeCambiarlo: boolean;
    objetos: ObjetoDelBotin[];
    personajes: PersonajeDelBotin[];
    cogido: { dinero: DineroCogido[]; objetos: ObjetoCogido[]; };
    comoSeIdentifica: ConjuroQueIdentifica[];
}

export interface SinIdentificarDeCampana {
    objetos: ObjetoDelBotin[];
    comoSeIdentifica: ConjuroQueIdentifica[];
}

/** Algo que un personaje lleva sin saber qué es. */
export interface ObjetoSinIdentificar {
    id: number;
    parece: string;
    cantidad: number;
    tesoro: string | null;
    /** Basta con probarlo: una poción. */
    conSorbo: boolean;
}

/** Lo que un personaje lleva sin saber qué es, en su ficha. */
export interface SinIdentificarDeFicha {
    objetos: ObjetoSinIdentificar[];
    comoSeIdentifica: ConjuroQueIdentifica[];
}

/** Una cosa que alguien tiene, por el id de donde se ha leído. */
export type ReferenciaCogido = ({ idCogido: number; } | { idSinIdentificar: number; } | { idPersonajeEquipo: number; }) & { cantidad?: number; };

export interface LoQueSeCoge {
    po?: number;
    objetos?: { id: number; cantidad?: number; }[];
}

export interface LoQueSeDevuelve {
    po?: number;
    objetos?: ReferenciaCogido[];
}

export interface PartesIguales {
    po: number;
    partes: { personaje: PersonajeBreve | null; po: number; seLoLleva: boolean; }[];
}
