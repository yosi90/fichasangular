import { Injectable } from '@angular/core';
import { AppToastOptions, AppToastType } from '../interfaces/app-toast';
import { AvisoPlataforma, PlatformSessionService } from './platform-session.service';
import { toUserFacingErrorMessage } from './utils/user-facing-error.util';

/** El tipo de aviso de la plataforma que corresponde a cada toast de Rol. */
const TIPO_DE_AVISO: Record<AppToastType, AvisoPlataforma['tipo']> = {
    success: 'exito',
    error: 'error',
    info: 'info',
    system: 'aviso',
};

/**
 * Los avisos que no interrumpen. Van por la cola de la plataforma (`yosiftware.avisos.mostrar`, ecosistema-kit/AVISOS.md):
 * esperan su turno con los de la campana, y la plataforma los pinta, los cierra y suma los repetidos («×2»).
 */
@Injectable({
    providedIn: 'root'
})
export class AppToastService {
    constructor(private sesion: PlatformSessionService) { }

    showSuccess(message: string, options?: AppToastOptions): void {
        this.show('success', message, options);
    }

    showError(message: string, options?: AppToastOptions): void {
        this.show('error', message, options);
    }

    showInfo(message: string, options?: AppToastOptions): void {
        this.show('info', message, options);
    }

    showSystem(message: string, options?: AppToastOptions): void {
        this.show('system', message, options);
    }

    private show(type: AppToastType, rawMessage: string, options?: AppToastOptions): void {
        const texto = toUserFacingErrorMessage(rawMessage, this.getDefaultFallback(type));
        if (texto.length < 1)
            return;

        const aviso: AvisoPlataforma = { texto, tipo: TIPO_DE_AVISO[type], etiqueta: this.resolveEtiqueta(type, texto, options) };
        const duracion = Number(options?.durationMs);
        if (Number.isFinite(duracion) && duracion > 0)
            aviso.duracion = Math.trunc(duracion);
        const lista = (options?.lista ?? []).map((linea) => `${linea ?? ''}`.trim()).filter((linea) => linea.length > 0);
        if (lista.length > 0)
            aviso.lista = lista;
        this.sesion.mostrarAviso(aviso);
    }

    private getDefaultFallback(type: AppToastType): string {
        if (type === 'success')
            return 'Acción completada.';
        if (type === 'info' || type === 'system')
            return 'Hay un aviso para revisar.';
        return 'No se pudo completar la acción.';
    }

    /**
     * La `dedupeKey` dada (la cuenta atrás de un bloqueo cambia el texto y sigue siendo el mismo aviso); sin ella, el
     * tipo, la categoría y el texto: el mismo aviso de otra categoría no se suma.
     */
    private resolveEtiqueta(type: AppToastType, texto: string, options?: AppToastOptions): string {
        const explicit = `${options?.dedupeKey ?? ''}`.trim();
        if (explicit.length > 0)
            return explicit;
        const category = `${options?.category ?? ''}`.trim();
        return `toast:${type}:${category}:${texto}`.toLowerCase();
    }
}
