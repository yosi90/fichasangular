import { Caracteristica } from 'src/app/interfaces/caracteristica';
import { Personaje } from 'src/app/interfaces/personaje';
import { caracteristicasPerdidasDe, modificadorCaracteristica } from 'src/app/services/utils/caracteristicas';
import { toArray, toInt } from 'src/app/services/utils/normalizacion';

/** La puntuación de una característica con lo que lleva puesto (nunca menos de 1; sin tenerla, la suya). */
export function puntuacionConEquipo(pj: Personaje | null | undefined, clave: Caracteristica): number {
    const propia = toInt((pj as any)?.[clave]);
    const suma = toArray<{ valor: number; }>(pj?.EquipoPuesto?.caracteristicas?.[clave]?.desglose).reduce((total, p) => total + p.valor, 0);
    return propia <= 0 || suma === 0 || caracteristicasPerdidasDe(pj)[clave] ? propia : Math.max(1, propia + suma);
}

/** El modificador de esa puntuación. Sin nada que la cambie, el de la ficha. */
export function modificadorConEquipo(pj: Personaje | null | undefined, clave: Caracteristica): number {
    const total = puntuacionConEquipo(pj, clave);
    return total === toInt((pj as any)?.[clave]) ? toInt((pj as any)?.[`Mod${clave}`]) : modificadorCaracteristica(total);
}
