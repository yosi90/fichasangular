import { BotinDelGrupo, ObjetoCogido, ObjetoDelBotin, ObjetoDelTesoro, PersonajeDelBotin, SecretoDelObjeto, TesoroTirado } from 'src/app/interfaces/botin';

export const SIRA = { id: 31, nombre: 'Sira' };
export const BRANN = { id: 32, nombre: 'Brann' };

export function crearPersonajeDelBotin(cambios: Partial<PersonajeDelBotin> = {}): PersonajeDelBotin {
    return { ...SIRA, pnj: false, sesionAbierta: 4, mio: true, ...cambios };
}

export function crearSecreto(cambios: Partial<SecretoDelObjeto> = {}): SecretoDelObjeto {
    return { valor: 165, maldita: null, descubierta: false, tamano: null, cargas: null, ...cambios };
}

/** Una varita que nadie ha identificado, como la ve quien juega. */
export function crearObjetoDelBotin(cambios: Partial<ObjetoDelBotin> = {}): ObjetoDelBotin {
    return {
        id: 12, sinIdentificar: true, parece: 'varita', nombre: null, cantidad: 1, tesoro: 'La cueva del ogro', personaje: null, conSorbo: false, loDejo: null,
        master: null, ...cambios,
    };
}

export function crearObjetoCogido(cambios: Partial<ObjetoCogido> = {}): ObjetoCogido {
    return {
        id: 5, sinIdentificar: false, parece: null, nombre: 'Poción (curar heridas leves)', cantidad: 1, tesoro: 'El puente de piedra', personaje: SIRA, mio: true,
        devolvibles: 1, motivo: null, ...cambios,
    };
}

export function crearBotin(cambios: Partial<BotinDelGrupo> = {}): BotinDelGrupo {
    return {
        po: 1200, puedeCambiarlo: false, objetos: [crearObjetoDelBotin()],
        personajes: [crearPersonajeDelBotin(), crearPersonajeDelBotin({ ...BRANN, mio: false, sesionAbierta: null })],
        cogido: { dinero: [], objetos: [] }, comoSeIdentifica: [
            { idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: null },
        ], ...cambios,
    };
}

export function crearObjetoTirado(cambios: Partial<ObjetoDelTesoro> = {}): ObjetoDelTesoro {
    return {
        categoria: 'menor', pieza: { tipo: 'arma', id: 26, bonificadorMejora: 1 }, nombre: 'Espada larga +1', valor: 2315, cantidad: 1, magica: true, maldita: null,
        notas: [], parece: 'espada larga', ...cambios,
    };
}

export function crearTesoro(cambios: Partial<TesoroTirado> = {}): TesoroTirado {
    return {
        semilla: 'abc', monedas: { pc: 0, pp: 300, po: 500, ppt: 0 }, bienes: [{ tipo: 'gema', nombre: 'Amatista', valor: 100 }], objetos: [crearObjetoTirado()], avisos: [],
        ...cambios,
    };
}
