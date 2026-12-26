import { InjectionToken } from '@angular/core';
import { toPositiveInt } from 'src/app/services/utils/normalizacion';
import type { ModoEfectivo } from 'src/app/services/tema-web/temas-web';

/** La página con solo el creador, para el `<iframe>` de Crónica (docs/publica/CREADOR_INCRUSTADO.md). */
export const RUTA_CREADOR_INCRUSTADO = '/incrustado/nuevo-personaje';
/** La misma creación en la web de Rol: `/?vista=nuevo-personaje&campana={id}`. */
export const VISTA_NUEVO_PERSONAJE = 'nuevo-personaje';

export interface PaginaIncrustada {
    /** `null` si falta o no es un número. */
    idCampana: number | null;
    /** El id público de la cuenta con la que la otra web cree que está la persona; `null`, no se comprueba. */
    cuentaEsperada: string | null;
    /** `null`: el modo de la persona. */
    modo: ModoEfectivo | null;
}

export function esModoEfectivo(valor: unknown): valor is ModoEfectivo {
    return valor === 'claro' || valor === 'oscuro';
}

/** Lo que pide la dirección de la página incrustada; `null` si la dirección es otra. */
export function leerPaginaIncrustada(direccion: string): PaginaIncrustada | null {
    const url = new URL(direccion);
    if (url.pathname.replace(/\/+$/, '') !== RUTA_CREADOR_INCRUSTADO)
        return null;
    const tema = url.searchParams.get('tema');
    return {
        idCampana: toPositiveInt(url.searchParams.get('campana')),
        cuentaEsperada: `${url.searchParams.get('cuenta') ?? ''}`.trim() || null,
        modo: esModoEfectivo(tema) ? tema : null,
    };
}

/** Fuera de un `<iframe>`, la página incrustada lleva a la misma creación en la web de Rol. */
export function direccionSinMarco(pagina: PaginaIncrustada): string {
    const parametros = new URLSearchParams({ vista: VISTA_NUEVO_PERSONAJE });
    if (pagina.idCampana !== null)
        parametros.set('campana', `${pagina.idCampana}`);
    return `/?${parametros}`;
}

/** La página incrustada que se está sirviendo; `null`, la web de Rol. */
export const PAGINA_INCRUSTADA = new InjectionToken<PaginaIncrustada | null>('PAGINA_INCRUSTADA', {
    providedIn: 'root',
    factory: () => leerPaginaIncrustada(window.location.href),
});
