import { toInt } from 'src/app/services/utils/normalizacion';
import { ClaveHabilidad, claveHabilidad } from './habilidad-clave';
import { idExtraHabilidadParaGuardar } from './habilidad-extra-visible';
import { sonDeLaMismaFamilia } from './habilidad-familia';

/**
 * De qué habilidades es de clase una clase (un juego de sustitución, un dominio…), como listas de claves. Una habilidad sin
 * especialidades va por la suya (`claveHabilidad`). Una de una familia (Artesanía, Oficio, Interpretar, Saber:
 * `habilidad-familia.ts`), además:
 * - sin especialidad fija («Artesanía»), por su familia: es de clase con cualquier especialidad, cada una comprada por
 *   separado (*Manual del jugador*, cap. 4), también la que eligió por otra clase;
 * - con ella («Saber (religión)»), por su especialidad, esté en el hueco que esté.
 * Un borrador de antes solo tiene las claves de sus huecos, y siguen valiendo.
 */

const PREFIJO_FAMILIA = 'familia';
const PREFIJO_ESPECIALIDAD = 'especialidad';

/** Cada especialidad es de una sola familia: la menor la nombra. */
const claveDeFamilia = (especialidades: readonly number[]): ClaveHabilidad => `${PREFIJO_FAMILIA}:${Math.min(...especialidades)}`;
const claveDeEspecialidad = (idExtra: number): ClaveHabilidad => `${PREFIJO_ESPECIALIDAD}:${toInt(idExtra)}`;

type HabilidadDelPersonaje = Parameters<typeof idExtraHabilidadParaGuardar>[0];

/**
 * Las claves de una habilidad de clase: la de su hueco (`habilidad`; `null` si no quedaba ninguno libre) y, en una
 * familia (`especialidades`, las que admite), la de su especialidad fija (`idExtraFijo`) o la de la familia entera.
 */
export function clavesDeClase(habilidad: HabilidadDelPersonaje | null | undefined, especialidades: readonly number[], idExtraFijo: number): ClaveHabilidad[] {
    const claves = habilidad && toInt(habilidad.Id) > 0 ? [claveHabilidad(habilidad)] : [];
    if (toInt(idExtraFijo) > 0)
        // Con especialidad fija, el hueco no: si luego lleva otra, no es de clase.
        return especialidades.length > 0 ? [claveDeEspecialidad(idExtraFijo)] : claves;
    return especialidades.length > 0 ? [...claves, claveDeFamilia(especialidades)] : claves;
}

/** Si una lista de claves (`clavesDeClase`) hace de clase la habilidad del personaje, que admite `especialidades`. */
export function esDeLaLista(claves: readonly ClaveHabilidad[], habilidad: HabilidadDelPersonaje, especialidades: readonly number[]): boolean {
    if (claves.includes(claveHabilidad(habilidad)))
        return true;
    if (especialidades.length < 1)
        return false;
    return claves.includes(claveDeFamilia(especialidades))
        || claves.includes(claveDeEspecialidad(idExtraHabilidadParaGuardar(habilidad)));
}

/** La lista sin lo que quita un juego de sustitución: la habilidad `clave`, su familia entera o solo `idExtra`. */
export function sinLaHabilidad(claves: readonly ClaveHabilidad[], clave: ClaveHabilidad, especialidades: readonly number[], idExtra: number): ClaveHabilidad[] {
    if (especialidades.length < 1)
        return claves.filter((c) => c !== clave);
    if (toInt(idExtra) <= 0) {
        const suyas = new Set([clave, claveDeFamilia(especialidades), ...especialidades.map(claveDeEspecialidad)]);
        return claves.filter((c) => !suyas.has(c));
    }
    // Una sola especialidad: la familia entera pasa a ser las demás.
    const quedan = claves.includes(claveDeFamilia(especialidades)) ? especialidades.map(claveDeEspecialidad) : [];
    return Array.from(new Set([...claves.filter((c) => c !== clave && c !== claveDeFamilia(especialidades)), ...quedan]))
        .filter((c) => c !== claveDeEspecialidad(idExtra));
}

/** La habilidad y la especialidad (0 o -1, sin fijar) que nombra una referencia de una clase, un dominio o un juego de sustitución. */
export function referenciaDeHabilidad(ref: Record<string, any> | null | undefined): { idHabilidad: number; idExtra: number; } {
    return {
        idHabilidad: toInt(ref?.['Id_habilidad'] ?? ref?.['id_habilidad'] ?? ref?.['Id']),
        idExtra: toInt(ref?.['Id_extra'] ?? ref?.['id_extra'] ?? -1),
    };
}

/** Si la referencia de una clase (`idHabilidad`, y `idExtra` 0 o -1 sin especialidad fija) nombra esa habilidad con esa especialidad. */
export function laNombraLaClase(ref: { idHabilidad: number; idExtra: number; }, idHabilidad: number, idExtra: number,
    familia: (idHabilidad: number) => readonly number[]): boolean {
    const deLaRef = familia(ref.idHabilidad);
    if (deLaRef.length < 1)
        return ref.idHabilidad === idHabilidad;
    if (ref.idExtra > 0)
        return ref.idExtra === idExtra;
    return ref.idHabilidad === idHabilidad || sonDeLaMismaFamilia(familia(idHabilidad), deLaRef);
}
