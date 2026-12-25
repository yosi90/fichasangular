import { Movimientos } from './movimientos';

/** Lo que se mueve un personaje con la armadura puesta y su carga (`movimiento` de la ficha, API 1.92.0), en pies. */
export interface MovimientoFicha extends Movimientos {
    /** La carga que lleva: 1 ligera, 2 media, 3 pesada; 4 y 5, más que pesada. */
    carga: { id: number; nombre: string; } | null;
    /** Qué le reduce la velocidad en tierra. */
    reducidaPor: ('armadura' | 'carga')[];
    /** Por cuánto multiplica su velocidad al correr; 0, no puede. */
    multiplicadorCorrer: number | null;
}

/** Cómo queda una pieza al ponérsela, quitársela o dejarla (`PATCH /personajes/{id}/equipo/{idPieza}`). */
export interface CambioDePieza {
    equipado?: boolean;
    llevado?: boolean;
}
