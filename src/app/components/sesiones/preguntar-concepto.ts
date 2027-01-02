import Swal from 'sweetalert2';
import { MAXIMO_CONCEPTO_EVENTO } from 'src/app/interfaces/sesiones';

export interface PreguntaConConcepto {
    titulo: string;
    texto?: string;
    /** Lo que se puede escribir: «De qué», «Cómo lo recupera». */
    que: string;
    aceptar: string;
    /** Lo que ya se sabe que lo causó: sale puesto. */
    causa?: string | null;
}

/** Confirma algo que se apunta en la sesión y, si se quiere, por qué: el `concepto` de la petición. `null`, si se vuelve atrás. */
export async function preguntarConcepto({ titulo, texto, que, aceptar, causa }: PreguntaConConcepto): Promise<{ concepto?: string } | null> {
    const r = await Swal.fire({
        icon: 'question', title: titulo, text: texto,
        input: 'text', inputLabel: `${que} (opcional)`, inputValue: (causa ?? '').slice(0, MAXIMO_CONCEPTO_EVENTO),
        inputAttributes: { maxlength: `${MAXIMO_CONCEPTO_EVENTO}` },
        showCancelButton: true, confirmButtonText: aceptar, cancelButtonText: 'Volver',
    });
    if (!r.isConfirmed)
        return null;
    const concepto = `${r.value ?? ''}`.trim();
    return concepto ? { concepto } : {};
}
