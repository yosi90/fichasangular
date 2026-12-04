import { toInt } from 'src/app/services/utils/normalizacion';

/**
 * Reglas de los puntos de habilidad y los rangos (Manual del jugador, cap. 4).
 *
 * - Cada nivel de clase da (puntos de la clase + modificador de Inteligencia), con un mínimo de 1 aunque la
 *   Inteligencia reste. En el primer nivel del personaje se multiplica por 4; si la raza ya da DG raciales, el primer
 *   nivel ya fue el de esos DG (sus puntos llevan su propio multiplicador) y el primer nivel de clase no lleva ×4. Los DG
 *   de una plantilla no cuentan: el animal de un licántropo nunca es su primer DG (Manual de monstruos).
 * - Los DG de una plantilla (el animal de un licántropo; Manual de monstruos, «Licántropo»): (puntos por DG de su tipo +
 *   modificador de Inteligencia, mínimo 1) por cada DG, sin ×4 en ninguno.
 * - Los DG raciales (Manual de monstruos, cap. 1): (puntos por DG + modificador de Inteligencia, mínimo 1) × (DG + 3). La
 *   raza guarda los dos factores: `Dgs_adicionales.Multiplicador_puntos_habilidad` (los puntos por DG del tipo, 2 en un
 *   humanoide monstruoso) y `Dgs_adicionales.Puntos_habilidad` (DG + 3).
 * - Los puntos extra de la raza (el humano: 4 en el primer nivel y 1 en cada nivel siguiente) se suman aparte.
 * - Un rango de habilidad clásea cuesta 1 punto y su tope es nivel + 3; uno transcláseo cuesta 2 puntos y su tope es la
 *   mitad, ⌊(nivel + 3) / 2⌋. Los rangos son siempre enteros (no hay medios rangos).
 */

export const MULTIPLICADOR_PRIMER_NIVEL = 4;
export const COSTE_RANGO_CLASEA = 1;
export const COSTE_RANGO_TRANSCLASEA = 2;

export interface PuntosHabilidadNivelClase {
    /** Puntos de habilidad por nivel de la clase («2 + mod. de Int» → 2). */
    puntosClase: number;
    modInteligencia: number;
    /** Es el primer nivel del personaje: sin niveles de clase anteriores ni DG de raza o de plantilla. */
    primerNivelPersonaje: boolean;
    /** Puntos extra de la raza en el primer nivel del personaje (`Puntos_habilidad_extra_primer_nivel`). */
    extraPrimerNivel?: number;
    /** Puntos extra de la raza en cada nivel siguiente (`Puntos_habilidad_extra_por_nivel`). */
    extraPorNivel?: number;
}

/** Los puntos de un nivel o un DG: los suyos más el modificador de Inteligencia, con un mínimo de 1. */
function puntosPorNivel(puntos: number, modInteligencia: number): number {
    return Math.max(1, toInt(puntos) + toInt(modInteligencia));
}

export function puntosHabilidadNivelClase(entrada: PuntosHabilidadNivelClase): number {
    const porNivel = puntosPorNivel(entrada.puntosClase, entrada.modInteligencia);
    const extra = Math.max(0, toInt(entrada.primerNivelPersonaje ? entrada.extraPrimerNivel : entrada.extraPorNivel));
    return (entrada.primerNivelPersonaje ? porNivel * MULTIPLICADOR_PRIMER_NIVEL : porNivel) + extra;
}

export interface PuntosHabilidadDgRaciales {
    /** Puntos por DG del tipo de criatura (`Dgs_adicionales.Multiplicador_puntos_habilidad`). */
    puntosPorDg: number;
    /** Por cuánto se multiplica: los DG + 3 (`Dgs_adicionales.Puntos_habilidad`). */
    multiplicador: number;
    modInteligencia: number;
}

export function puntosHabilidadDgRaciales(entrada: PuntosHabilidadDgRaciales): number {
    const multiplicador = Math.max(0, toInt(entrada.multiplicador));
    return multiplicador * puntosPorNivel(entrada.puntosPorDg, entrada.modInteligencia);
}

export interface PuntosHabilidadNivelDeDragon {
    /** Puntos por DG de su tipo (`Dgs_adicionales.Multiplicador_puntos_habilidad`: 6 en un dragón). */
    puntosPorDg: number;
    /** Sus DG de dragón antes y después del nivel (los del paso de su edad). */
    dgsAntes: number;
    dgsDespues: number;
    /** El modificador de Inteligencia antes del nivel, con la categoría nueva y con lo que elija en ese nivel. */
    modInteligenciaAntes: number;
    modInteligenciaTrasLaCategoria: number;
    modInteligencia: number;
}

/**
 * Los puntos de un nivel de dragón (*Draconomicón*, pág. 143): los de cada DG nuevo con su Inteligencia de ahora y, de forma
 * retroactiva, lo que la Inteligencia de su categoría nueva suma a cada DG de dragón que ya tenía (1 por DG por cada +1 a su
 * modificador; no a sus niveles de clase). Sin ×4: no es su primer DG.
 */
export function puntosHabilidadNivelDeDragon(entrada: PuntosHabilidadNivelDeDragon): number {
    const dgsAntes = Math.max(0, toInt(entrada.dgsAntes));
    const nuevos = Math.max(0, toInt(entrada.dgsDespues) - dgsAntes) * puntosPorNivel(entrada.puntosPorDg, entrada.modInteligencia);
    const retroactivo = dgsAntes * Math.max(0, puntosPorNivel(entrada.puntosPorDg, entrada.modInteligenciaTrasLaCategoria)
        - puntosPorNivel(entrada.puntosPorDg, entrada.modInteligenciaAntes));
    return nuevos + retroactivo;
}

export interface PuntosHabilidadDgPlantilla {
    /** Puntos por DG del tipo de esos DG (`Licantronia_dg.Tipo_criatura.Puntos_habilidad`: 2 en un animal). */
    puntosPorDg: number;
    dgs: number;
    modInteligencia: number;
}

export function puntosHabilidadDgPlantilla(entrada: PuntosHabilidadDgPlantilla): number {
    return Math.max(0, toInt(entrada.dgs)) * puntosPorNivel(entrada.puntosPorDg, entrada.modInteligencia);
}

export function costeRangoHabilidad(clasea: boolean): number {
    return clasea ? COSTE_RANGO_CLASEA : COSTE_RANGO_TRANSCLASEA;
}

export function limiteRangosHabilidad(nivelPersonaje: number, clasea: boolean): number {
    const tope = Math.max(0, toInt(nivelPersonaje)) + 3;
    return clasea ? tope : Math.floor(tope / 2);
}
