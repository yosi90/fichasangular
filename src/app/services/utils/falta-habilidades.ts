import { FaltaPaso } from 'src/app/components/nuevo-personaje/marco/creacion-falta.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { FaltaDeHabilidades } from 'src/app/services/nuevo-personaje.service';
import { claveHabilidad } from './habilidad-clave';

type Habilidad = Personaje['Habilidades'][number];

/** Cómo llama cada pantalla a la especialidad de una habilidad (Saber, Oficio…): la creación tiene la columna «Extra». */
const ESPECIALIDAD = {
    extra: { elige: 'Elige el extra de', repetido: (nombre: string) => `El extra de ${nombre} ya lo tiene otra: elige uno distinto.` },
    especialidad: { elige: 'Elige la especialidad de', repetido: (nombre: string) => `La especialidad de ${nombre} ya la tiene otra: elige una distinta.` },
};

/** El `id` de la fila de una habilidad en la tabla donde se reparten sus rangos. */
export function idFilaHabilidad(habilidad: Habilidad): string {
    return `habilidad-${claveHabilidad(habilidad)}`;
}

/** «Te quedan 3 puntos por repartir.» */
export function textoPuntosPendientes(puntos: number, accion: string): string {
    return `${puntos === 1 ? 'Te queda 1 punto' : `Te quedan ${puntos} puntos`} por ${accion}.`;
}

/**
 * Lo que falta para cerrar un reparto de habilidades, en la creación y en las sesiones de un personaje: los puntos por
 * repartir y la especialidad por elegir, a cuya fila lleva.
 */
export function faltaDelReparto(falta: FaltaDeHabilidades, llamada: keyof typeof ESPECIALIDAD): FaltaPaso | null {
    const { puntos, sinExtra, conExtraRepetido } = falta;
    const habilidad = sinExtra ?? conExtraRepetido;
    const partes = [
        puntos > 0 ? textoPuntosPendientes(puntos, 'repartir') : '',
        puntos < 0 ? `Te has pasado ${-puntos} ${puntos === -1 ? 'punto' : 'puntos'}: quita rangos.` : '',
        sinExtra ? `${ESPECIALIDAD[llamada].elige} ${sinExtra.Nombre}.` : '',
        !sinExtra && conExtraRepetido ? ESPECIALIDAD[llamada].repetido(conExtraRepetido.Nombre) : '',
    ].filter(Boolean);
    return partes.length > 0 ? { texto: partes.join(' '), destino: habilidad ? idFilaHabilidad(habilidad) : null } : null;
}
