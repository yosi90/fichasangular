// Los mensajes entre la página incrustada y la web que la enmarca (docs/publica/CREADOR_INCRUSTADO.md). El contrato: un
// nombre y una versión, siempre al origen exacto, y solo se atiende a la ventana que contiene la página.

export const NOMBRE_DE_LOS_MENSAJES = 'rol.nuevo-personaje';
export const VERSION_DE_LOS_MENSAJES = 1;

export type MensajeAlMarco =
    | { tipo: 'cargado' | 'sin_sesion' | 'cancelado' }
    | { tipo: 'otra_cuenta'; cuenta: string; esperada: string }
    | { tipo: 'listo'; cuenta: string }
    | { tipo: 'cambios'; sinGuardar: boolean }
    | { tipo: 'creado' | 'terminado'; idPersonaje: number }
    | { tipo: 'error'; code: string; momento: 'abrir' | 'guardar' };

export interface MensajeDelMarco {
    tipo: string;
    [campo: string]: unknown;
}

/** Lo que se usa de `window`: en las pruebas, un doble. */
export type VentanaConMarco = Pick<Window, 'parent' | 'addEventListener' | 'removeEventListener'> & {
    location: Pick<Location, 'ancestorOrigins'>;
    document: Pick<Document, 'referrer'>;
};

export class MensajeroDelMarco {
    /** El origen de la web que enmarca, en cuanto se sabe; hasta entonces, todos los que pueden enmarcar. */
    private destinos: readonly string[];

    constructor(private ventana: VentanaConMarco, private origenes: readonly string[]) {
        const marco = this.origenDelMarco();
        this.destinos = marco ? [marco] : origenes;
    }

    enviar(idCampana: number | null, mensaje: MensajeAlMarco): void {
        const completo = { nombre: NOMBRE_DE_LOS_MENSAJES, version: VERSION_DE_LOS_MENSAJES, idCampana, ...mensaje };
        for (const destino of this.destinos)
            this.ventana.parent.postMessage(completo, destino);
    }

    /** Devuelve la función que deja de escuchar. */
    escuchar(alRecibir: (mensaje: MensajeDelMarco) => void): () => void {
        const oyente = (evento: MessageEvent): void => {
            if (evento.source !== this.ventana.parent || !this.origenes.includes(evento.origin))
                return;
            const mensaje = evento.data;
            if (mensaje?.nombre !== NOMBRE_DE_LOS_MENSAJES || mensaje.version !== VERSION_DE_LOS_MENSAJES || typeof mensaje.tipo !== 'string')
                return;
            this.destinos = [evento.origin];
            alRecibir(mensaje);
        };
        this.ventana.addEventListener('message', oyente as EventListener);
        return () => this.ventana.removeEventListener('message', oyente as EventListener);
    }

    /** Firefox no da `ancestorOrigins`; allí, el de la página que la ha cargado, si es uno de los que pueden. */
    private origenDelMarco(): string | null {
        const candidatos = [this.ventana.location.ancestorOrigins?.[0], origenDe(this.ventana.document.referrer)];
        return candidatos.find((origen) => !!origen && this.origenes.includes(origen)) ?? null;
    }
}

function origenDe(direccion: string): string | null {
    try {
        return new URL(direccion).origin;
    } catch {
        return null;
    }
}
