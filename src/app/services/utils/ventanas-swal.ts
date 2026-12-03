import type { SweetAlertOptions } from 'sweetalert2';

/**
 * La clase de todas las ventanas de SweetAlert2 de Rol (confirmaciones, avisos, errores y toasts): `.profile-swal`, en
 * `src/styles.sass`, que las pinta con los valores del tema (la superficie de los diálogos, el título en la letra de los
 * nombres, las esquinas, el aviso en su ámbar y la acción en su color). Propuesta 3c del lienzo «Rol: propuestas de los
 * temas» (propietario, 2026-12-03).
 */
export const CLASE_VENTANA_SWAL = 'profile-swal';

/**
 * Lo común de todas las ventanas de SweetAlert2: la clase del tema, «Cancelar» a la izquierda y la acción a la derecha
 * (como las ventanas de la creación), los botones en español si la llamada no dice otra cosa (la librería trae «OK» y
 * «Cancel») y la ventana sobre `body` sin tocar su alto ni su barra de desplazamiento.
 * `AppComponent` pasa cada `Swal.fire` por aquí, así que las llamadas no lo repiten y no llevan colores de botón propios.
 * Lo que diga la llamada manda, salvo la clase de la ventana, que se suma a la suya. Las que destruyen algo (borrar,
 * salir sin guardar, cerrar lo que se pierde) ponen `focusCancel: true`: el foco empieza en «Cancelar».
 */
export function opcionesDeVentanaSwal(opciones: SweetAlertOptions = {}): SweetAlertOptions {
    const clases = opciones.customClass ?? {};
    const deLaLlamada = clases.popup ?? [];
    const popup = [CLASE_VENTANA_SWAL, ...(typeof deLaLlamada === 'string' ? [deLaLlamada] : deLaLlamada)]
        .filter((clase, i, todas) => clase.trim().length > 0 && todas.indexOf(clase) === i)
        .join(' ');
    return {
        target: typeof document !== 'undefined' ? document.body : undefined,
        // Un toast no admite `heightAuto` (SweetAlert2 avisa); en él no hace falta.
        ...(opciones.toast ? {} : { heightAuto: false }),
        scrollbarPadding: false,
        reverseButtons: true,
        confirmButtonText: 'Aceptar',
        cancelButtonText: 'Cancelar',
        ...opciones,
        customClass: { ...clases, popup },
    };
}
