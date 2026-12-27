import { Clase } from 'src/app/interfaces/clase';
import { PersonajeConjuroAdicionalDto, PersonajeConjurosAdicionalesDto } from 'src/app/interfaces/personajes-api';
import { toArray, toInt } from './normalizacion';

/*
 * Los conjuros diarios adicionales que da una clase a otra clase lanzadora del personaje (el discípulo del dragón, *Guía del
 * Dungeon Master*, pág. 185; `docs/publica/endpoints/personajes.md`, «ConjurosAdicionales»): qué niveles los dan y cuántos lo
 * dicen los datos (`Conjuros_diarios_adicionales` de su tabla) y el jugador elige a qué clase y a qué nivel de conjuro va cada uno.
 */

/** Una clase con la que ya lanza conjuros y uno de los niveles que lanza: a donde puede ir un conjuro adicional. */
export interface DestinoConjuroAdicional {
    idClase: number;
    nombreClase: string;
    nivelConjuro: number;
}

/** Los conjuros adicionales de un nivel que faltan por elegir. */
export interface ConjurosAdicionalesPendientes {
    cantidad: number;
    opciones: DestinoConjuroAdicional[];
}

/** Un conjuro adicional que le da un nivel de una clase suya, con a dónde fue (`null`, sin elegir). */
export interface HuecoConjuroAdicional {
    idClaseAplicada: number;
    nombreClase: string;
    nivelClaseAplicado: number;
    destino: { idClase: number; nivelConjuro: number; } | null;
}

/** `conjurosAdicionales` de la ficha o del alta: sus selecciones con números enteros, sin las incompletas. */
export function normalizarConjurosAdicionales(raw: any): PersonajeConjurosAdicionalesDto {
    return {
        selecciones: toArray<any>(raw?.selecciones)
            .map((s) => ({
                idClaseAplicada: toInt(s?.idClaseAplicada),
                nivelClaseAplicado: toInt(s?.nivelClaseAplicado),
                idClaseObjetivo: toInt(s?.idClaseObjetivo),
                nivelConjuro: toInt(s?.nivelConjuro, -1),
            }))
            .filter((s) => s.idClaseAplicada > 0 && s.nivelClaseAplicado > 0 && s.idClaseObjetivo > 0 && s.nivelConjuro >= 0),
    };
}

/** Los que le dan todos sus niveles de clase, en el orden de sus clases y sus niveles, con lo elegido (`selecciones`). */
export function huecosDeConjurosAdicionales(clases: ReadonlyArray<{ clase: Pick<Clase, 'Id' | 'Nombre' | 'Desglose_niveles'> | null; nivel: number; }>,
    selecciones: readonly PersonajeConjuroAdicionalDto[]): HuecoConjuroAdicional[] {
    return clases.flatMap(({ clase, nivel }) => (clase?.Desglose_niveles ?? [])
        .filter((fila) => toInt(fila?.Nivel) <= nivel)
        .sort((a, b) => toInt(a.Nivel) - toInt(b.Nivel))
        .flatMap((fila) => {
            const suyas = selecciones.filter((s) => s.idClaseAplicada === toInt(clase!.Id) && s.nivelClaseAplicado === toInt(fila.Nivel));
            return Array.from({ length: Math.max(0, toInt(fila.Conjuros_diarios_adicionales)) }, (_, i) => ({
                idClaseAplicada: toInt(clase!.Id),
                nombreClase: `${clase!.Nombre ?? ''}`.trim(),
                nivelClaseAplicado: toInt(fila.Nivel),
                destino: suyas[i] ? { idClase: suyas[i].idClaseObjetivo, nivelConjuro: suyas[i].nivelConjuro } : null,
            }));
        }));
}

/** Las selecciones de los huecos que ya tienen a dónde ir. */
export function seleccionesDeLosHuecos(huecos: readonly HuecoConjuroAdicional[]): PersonajeConjuroAdicionalDto[] {
    return huecos.flatMap(({ idClaseAplicada, nivelClaseAplicado, destino }) => destino
        ? [{ idClaseAplicada, nivelClaseAplicado, idClaseObjetivo: destino.idClase, nivelConjuro: destino.nivelConjuro }] : []);
}
