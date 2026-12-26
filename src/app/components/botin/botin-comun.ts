import { PersonajeBreve } from 'src/app/interfaces/botin';
import { SesionesService } from 'src/app/services/sesiones.service';

/** Lo que ha cambiado mientras se miraba: se dice y se vuelve a pedir el botín. */
const HA_CAMBIADO: ReadonlySet<string> = new Set([
    'ya_cogido', 'no_queda_bastante', 'fondo_insuficiente', 'no_esta_en_el_fondo', 'fondo_ha_cambiado', 'nada_que_repartir', 'sin_sesion_abierta',
    'cogido_no_encontrado', 'sin_identificar_no_encontrado', 'ya_no_lo_tiene', 'estado_alterado', 'reparto_no_deshacible', 'reparto_no_encontrado',
]);

export function haCambiadoElBotin(error: any): boolean {
    return HA_CAMBIADO.has(`${error?.code ?? ''}`);
}

/** El número de la sesión que se le abriría a cada personaje; sin poder leer las suyas, no sale. */
export async function sesionesQueSeAbririan(sesiones: SesionesService, personajes: readonly PersonajeBreve[]): Promise<Map<number, number>> {
    const numeros = await Promise.all(personajes.map(async ({ id }) => {
        const historial = await sesiones.historial(id).catch(() => null);
        return historial ? [id, Math.max(0, ...historial.sesiones.map(({ numero }) => numero)) + 1] as const : null;
    }));
    return new Map(numeros.filter((numero) => numero !== null));
}
