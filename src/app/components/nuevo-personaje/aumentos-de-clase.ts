import Swal from 'sweetalert2';
import {
    ClaseAumentoLanzadorPendiente,
    ClaseAumentoMoldeadorPendiente,
    SeleccionAumentosClaseLanzadora,
} from 'src/app/services/nuevo-personaje.service';
import { toInt } from 'src/app/services/utils/normalizacion';

/*
 * El selector de la clase que recibe un aumento de un nivel de clase de prestigio: el de nivel de lanzador (GDM cap. 6) y
 * el de clase moldeadora (*Magic of Incarnum*). Uno solo para la creación (`NuevoPersonajeComponent`) y para las sesiones
 * (`pasos-con-selectores.ts`). El motor ya elige solo cuando hay una única clase posible: esto solo se abre con varias.
 */

/** La clase elegida (su id) en la ventana, o `null` si se cancela. */
async function elegirClaseObjetivo(titulo: string, texto: string, opciones: Record<string, string>): Promise<number | null> {
    const r = await Swal.fire({
        icon: 'question',
        title: titulo,
        text: texto,
        input: 'select',
        inputOptions: opciones,
        inputPlaceholder: 'Elige una clase',
        showCancelButton: true,
        confirmButtonText: 'Aplicar',
        inputValidator: (valor) => valor ? undefined : 'Elige la clase que sube',
    });
    return r.isConfirmed && r.value ? toInt(r.value) : null;
}

/** La clase de cada aumento de nivel de lanzador pendiente, en su posición (`indice` - 1), o `null` si se cancela. */
export async function elegirAumentosClaseLanzadora(
    nombreClase: string,
    pendientes: ClaseAumentoLanzadorPendiente[],
): Promise<SeleccionAumentosClaseLanzadora | null> {
    const selecciones: SeleccionAumentosClaseLanzadora = [];
    for (const pendiente of pendientes ?? []) {
        if ((pendiente.opciones ?? []).length < 1)
            continue;
        const opciones = Object.fromEntries(pendiente.opciones.map((o) => [`${o.idClase}`, `${o.nombreClase} (${o.tipoLanzamiento})`]));
        const elegida = await elegirClaseObjetivo(`${nombreClase}: aumento de lanzador`,
            pendiente.descripcion || 'Elige la clase cuyo nivel de lanzador sube.', opciones);
        if (elegida === null)
            return null;
        selecciones[Math.max(0, toInt(pendiente.indice) - 1)] = elegida;
    }
    return selecciones;
}

/** La clase moldeadora que recibe el aumento de clase moldeadora del nivel, o `null` si se cancela. */
export function elegirAumentoClaseMoldeadora(nombreClase: string, pendiente: ClaseAumentoMoldeadorPendiente): Promise<number | null> {
    const opciones = Object.fromEntries(pendiente.opciones.map((o) => [`${o.idClase}`, o.nombreClase]));
    return elegirClaseObjetivo(`${nombreClase}: ${pendiente.descripcion}`, 'Elige la clase moldeadora que sube.', opciones);
}
