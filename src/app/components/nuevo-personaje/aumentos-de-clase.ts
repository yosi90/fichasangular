import Swal from 'sweetalert2';
import {
    ClaseAumentoLanzadorPendiente,
    ClaseAumentoMoldeadorPendiente,
    SeleccionAumentosClaseLanzadora,
} from 'src/app/services/nuevo-personaje.service';
import { ConjurosAdicionalesPendientes, DestinoConjuroAdicional } from 'src/app/services/utils/conjuros-adicionales';
import { toInt } from 'src/app/services/utils/normalizacion';

/*
 * El selector de la clase que recibe un aumento de un nivel de clase de prestigio: el de nivel de lanzador (GDM cap. 6) y
 * el de clase moldeadora (*Magic of Incarnum*); y a qué clase y a qué nivel va un conjuro diario adicional. Uno solo para la
 * creación (`NuevoPersonajeComponent`) y para las sesiones (`pasos-con-selectores.ts`). El motor ya elige solo cuando hay una
 * única opción: esto solo se abre con varias.
 */

/** Lo elegido en la lista de la ventana (su clave), o `null` si se cancela. Con grupos, los del desplegable. */
async function elegirDeLaLista(titulo: string, texto: string, opciones: Record<string, string | Record<string, string>>,
    pista: string, falta: string): Promise<string | null> {
    const r = await Swal.fire({
        icon: 'question',
        title: titulo,
        text: texto,
        input: 'select',
        inputOptions: opciones,
        inputPlaceholder: pista,
        showCancelButton: true,
        confirmButtonText: 'Aplicar',
        inputValidator: (valor) => valor ? undefined : falta,
    });
    return r.isConfirmed && r.value ? `${r.value}` : null;
}

/** La clase elegida (su id) en la ventana, o `null` si se cancela. */
async function elegirClaseObjetivo(titulo: string, texto: string, opciones: Record<string, string>): Promise<number | null> {
    const elegida = await elegirDeLaLista(titulo, texto, opciones, 'Elige una clase', 'Elige la clase que sube');
    return elegida === null ? null : toInt(elegida);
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

/** A dónde va cada conjuro diario adicional del nivel (una clase con la que ya lanza y un nivel que ya lanza), o `null` si se cancela. */
export async function elegirConjurosAdicionales(nombreClase: string, pendientes: ConjurosAdicionalesPendientes): Promise<DestinoConjuroAdicional[] | null> {
    const clases = [...new Map(pendientes.opciones.map((o) => [o.idClase, o.nombreClase]))];
    const nivelesDe = (idClase: number) => Object.fromEntries(pendientes.opciones
        .flatMap((o, i) => o.idClase === idClase ? [[`${i}`, `Nivel ${o.nivelConjuro}`]] : []));
    const opciones = clases.length === 1 ? nivelesDe(clases[0][0]) : Object.fromEntries(clases.map(([id, nombre]) => [nombre, nivelesDe(id)]));
    const elegidos: DestinoConjuroAdicional[] = [];
    while (elegidos.length < pendientes.cantidad) {
        const cual = pendientes.cantidad > 1 ? ` (${elegidos.length + 1} de ${pendientes.cantidad})` : '';
        const elegido = await elegirDeLaLista(`${nombreClase}: conjuro diario adicional${cual}`, clases.length === 1 ? `De ${clases[0][1].toLowerCase()}.` : '',
            opciones, 'Elige un nivel', 'Elige el nivel del conjuro');
        if (elegido === null)
            return null;
        elegidos.push(pendientes.opciones[toInt(elegido)]);
    }
    return elegidos;
}
