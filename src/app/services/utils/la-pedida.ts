import type { DestinoEnSesion } from 'src/app/services/subida-nivel-puerta.service';

/** El id de la plantilla o de la raza mutada que pide un cambio pendiente al abrir su vía; 0, si no pide ninguna. */
export function pedidaEn(destino: DestinoEnSesion | null, cual: 'plantilla' | 'raza'): number {
    const donde = destino?.donde;
    return typeof donde === 'object' ? (donde as Partial<Record<'plantilla' | 'raza', number>>)[cual] ?? 0 : 0;
}

/** La pedida, la primera; las demás, como estaban. */
export function conLaPedidaPrimera<T>(opciones: T[], esLaPedida: (opcion: T) => boolean): T[] {
    return [...opciones.filter((o) => esLaPedida(o)), ...opciones.filter((o) => !esLaPedida(o))];
}
