import { Injectable } from '@angular/core';
import type { InicioPnjDeRaza, NuevoPersonajeService } from './nuevo-personaje.service';

/** Lo que el resto de la web le pide al motor de la creación. */
export type MotorDeLaCreacion = Pick<NuevoPersonajeService, 'pedirInicioPnjDeRaza' | 'resetearCreacionNuevoPersonaje' | 'TipoPersonajeCreacion'>;

/**
 * La creación de «Nuevo personaje», para quien no la lleva dentro: las pestañas, el menú y el enlace de una campaña. El
 * motor (`NuevoPersonajeService`) se carga aparte, con el creador, que se conecta al abrirse; hasta entonces no hay nada
 * elegido y un inicio pedido se guarda para él.
 */
@Injectable({ providedIn: 'root' })
export class CreacionAbiertaService {
    private motor: MotorDeLaCreacion | null = null;
    private inicioPendiente: InicioPnjDeRaza | null = null;

    /** PJ o PNJ; `null` hasta que se elige. */
    get TipoPersonajeCreacion(): MotorDeLaCreacion['TipoPersonajeCreacion'] {
        return this.motor?.TipoPersonajeCreacion ?? null;
    }

    conectar(motor: MotorDeLaCreacion): void {
        this.motor = motor;
        const inicio = this.inicioPendiente;
        this.inicioPendiente = null;
        if (inicio)
            motor.pedirInicioPnjDeRaza(inicio);
    }

    /** «Crear PNJ con clases»: que «Nuevo personaje» empiece un PNJ con esa raza. */
    pedirInicioPnjDeRaza(inicio: InicioPnjDeRaza): void {
        if (this.motor)
            this.motor.pedirInicioPnjDeRaza(inicio);
        else
            this.inicioPendiente = inicio;
    }

    /** Se cierra la pestaña o se deja el personaje: no queda nada elegido. */
    resetearCreacionNuevoPersonaje(): void {
        this.inicioPendiente = null;
        this.motor?.resetearCreacionNuevoPersonaje();
    }
}
