import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { MovimientoFicha } from 'src/app/interfaces/movimiento-ficha';
import { Movimientos } from 'src/app/interfaces/movimientos';
import { Personaje } from 'src/app/interfaces/personaje';
import { correrConEquipo } from 'src/app/services/utils/equipo-puesto';
import { toArray, toInt, toNumberOrNull, toText } from 'src/app/services/utils/normalizacion';

/*
 * Lo que se mueve de verdad un personaje: la API ya lo da con sus mejoras y con lo que le quitan la armadura puesta y su carga
 * (`movimiento`; docs/publica/endpoints/personajes.md). Las velocidades propias de la ficha no cambian.
 */

const CAUSAS = { armadura: 'la armadura', carga: 'la carga' } as const;

/** `movimiento` de la ficha; `null` si no lo trae. */
export function normalizarMovimiento(raw: any): MovimientoFicha | null {
    if (!raw || typeof raw !== 'object')
        return null;
    return {
        carga: raw.carga ? { id: toInt(raw.carga.id), nombre: toText(raw.carga.nombre) } : null,
        reducidaPor: toArray<string>(raw.reducidaPor).filter((causa): causa is 'armadura' | 'carga' => causa in CAUSAS),
        Correr: toInt(raw.correr),
        Nadar: toInt(raw.nadar),
        Volar: toInt(raw.volar),
        Trepar: toInt(raw.trepar),
        Excavar: toInt(raw.excavar),
        multiplicadorCorrer: toNumberOrNull(raw.multiplicadorCorrer),
    };
}

/** Las velocidades con las que se mueve; sin `movimiento` (la vista previa, una versión de antes), las suyas. */
export function velocidadesDeLaFicha(pj: Personaje): Movimientos {
    return pj.Movimiento ?? { Correr: correrConEquipo(pj), Nadar: pj.Nadar, Volar: pj.Volar, Trepar: pj.Trepar, Excavar: pj.Excavar };
}

/** «Sin la armadura y la carga, 30'.» y «Al correr, ×4.», una por línea; vacío si no trae `movimiento`. */
export function ayudaDelMovimiento(pj: Personaje): string {
    const movimiento = pj.Movimiento;
    if (!movimiento)
        return '';
    const lineas = movimiento.reducidaPor.length > 0
        ? [`Sin ${unirLista(movimiento.reducidaPor.map((causa) => CAUSAS[causa]), 'y')}, ${correrConEquipo(pj)}'.`] : [];
    if (movimiento.multiplicadorCorrer !== null && correrConEquipo(pj) > 0)
        lineas.push(movimiento.multiplicadorCorrer > 0 ? `Al correr, ×${movimiento.multiplicadorCorrer}.` : 'No puede correr.');
    return lineas.join('\n');
}
