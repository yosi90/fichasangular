import { CifraFichaObjetivo } from './equipo';

/**
 * Lo que un elemento (aptitud, rasgo o dote) suma a una cifra o a una habilidad con el modificador de una característica
 * (`ModificadorDeCaracteristica` del contrato, `docs/publica/endpoints/catalogos.md`).
 */
export interface ModificadorDeCaracteristica {
    Objetivo: { Id: number; Nombre: string; Cifra_ficha: CifraFichaObjetivo | null; };
    Habilidad: { Id: number; Nombre: string; } | null;
    Caracteristica: { Id: number; Nombre: string; };
    /** `null`, sin tipo: se apila. */
    Tipo_bonificador: { Id: number; Nombre: string; Apila?: boolean; Cuenta_toque?: boolean; Cuenta_desprevenido?: boolean; } | null;
    Solo_positivo: boolean;
    Minimo: number | null;
    /** Usa esa característica en vez de la normal de la cifra. */
    En_lugar: boolean;
    /** Con `En_lugar`, a cuál sustituye si no es siempre la misma (el ataque a distancia, la Destreza). */
    En_lugar_de: { Id: number; Nombre: string; } | null;
    /** Con `En_lugar`, es opcional (una dote): no cuenta si sale peor. */
    Si_mejora: boolean;
    /** Sin pasar de su nivel en las clases que dan la aptitud (Defensa astuta). */
    Tope_nivel_de_clase: boolean;
    /** Solo cuenta en ese caso: se enseña aparte. */
    Condicion: string | null;
    Frase: string;
}

/** El de un elemento que tiene el personaje, con su nombre. */
export interface ModificadorDeCaracteristicaDelPersonaje {
    nombre: string;
    modificador: ModificadorDeCaracteristica;
    /** Con `Tope_nivel_de_clase`, sus niveles en las clases que dan la aptitud. */
    nivel?: number;
}
