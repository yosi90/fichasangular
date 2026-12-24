import { uidDeFila } from 'src/app/components/shared/insercion-marco/filas-repetibles';
import type { FilaDeLista } from 'src/app/components/shared/lista-de-catalogo/lista-de-catalogo.component';
import { MedidaRc, RcFormulaCreate, RcFormulaDato, TipoRc } from 'src/app/interfaces/resistencia-conjuros';
import { toInt } from 'src/app/services/utils/normalizacion';
import { TIPOS_RC } from 'src/app/services/utils/resistencia-conjuros';

/*
 * La resistencia a conjuros como dato en los formularios de raza, plantilla y rasgo racial (`rc_formulas` del alta y la
 * edición). Lo que se comprueba aquí es lo que rechaza la API (`_fila_del_cuerpo` de `utils/resistencia_conjuros.py`).
 */

export const CIFRA_MAXIMA_RC = 100;
export const CONDICION_MAXIMA_RC = 200;

/** Una fila del formulario: `id` es el del tipo en `TIPOS_RC`. */
export interface FilaRcFormulario extends FilaDeLista {
    uid: string;
    tipo: TipoRc;
    base: number | null;
    /** Vacío: una cifra fija. */
    por: MedidaRc | '';
    veces: number | null;
    cada: number | null;
    porEncimaDe: number | null;
    idCaracteristica: number;
    minimo: number | null;
    maximo: number | null;
    dgDesde: number | null;
    dgHasta: number | null;
    suma: boolean;
    condicion: string;
}

export type CampoNumericoRc = 'base' | 'veces' | 'cada' | 'porEncimaDe' | 'minimo' | 'maximo' | 'dgDesde' | 'dgHasta';

export function filaRcNueva(idTipo: number): FilaRcFormulario {
    const tipo = TIPOS_RC.find((item) => item.id === idTipo) ?? TIPOS_RC[0];
    return {
        id: tipo.id, nombre: tipo.nombre, uid: uidDeFila('rc'), tipo: tipo.clave, base: null, por: '', veces: 1, cada: 1, porEncimaDe: 0,
        idCaracteristica: 0, minimo: null, maximo: null, dgDesde: null, dgHasta: null, suma: false, condicion: '',
    };
}

export function filasDeRcFormulas(datos: readonly RcFormulaDato[] | null | undefined): FilaRcFormulario[] {
    return (datos ?? []).map((dato) => ({
        ...filaRcNueva(TIPOS_RC.find((tipo) => tipo.clave === dato.Tipo)?.id ?? 1),
        base: dato.Base, por: dato.Por ?? '', veces: dato.Veces, cada: dato.Cada, porEncimaDe: dato.Por_encima_de,
        idCaracteristica: toInt(dato.Caracteristica?.Id), minimo: dato.Minimo, maximo: dato.Maximo, dgDesde: dato.Dg_desde, dgHasta: dato.Dg_hasta,
        suma: dato.Suma, condicion: dato.Condicion ?? '',
    }));
}

/** Por qué esa fila no se puede mandar; `null` si vale. */
export function problemaDeFilaRc(fila: FilaRcFormulario): string | null {
    if (fila.base === null && !fila.por && fila.idCaracteristica < 1)
        return 'Escribe la cifra.';
    if (Math.abs(fila.base ?? 0) > CIFRA_MAXIMA_RC)
        return `La cifra, de -${CIFRA_MAXIMA_RC} a ${CIFRA_MAXIMA_RC}.`;
    const deCero = [fila.minimo, fila.maximo, fila.dgDesde, fila.dgHasta, fila.por ? fila.porEncimaDe : null];
    if (deCero.some((valor) => valor !== null && (valor < 0 || valor > CIFRA_MAXIMA_RC)))
        return `De 0 a ${CIFRA_MAXIMA_RC}.`;
    if (fila.por && [fila.veces, fila.cada].some((valor) => valor !== null && (valor < 1 || valor > CIFRA_MAXIMA_RC)))
        return `Las veces y cada cuántos, de 1 a ${CIFRA_MAXIMA_RC}.`;
    if (fila.minimo !== null && fila.maximo !== null && fila.minimo > fila.maximo)
        return 'El mínimo no puede pasar del máximo.';
    if (fila.dgDesde !== null && fila.dgHasta !== null && fila.dgDesde > fila.dgHasta)
        return 'Los DG desde los que vale no pueden pasar de los DG hasta los que vale.';
    return fila.condicion.trim().length > CONDICION_MAXIMA_RC ? `La condición, hasta ${CONDICION_MAXIMA_RC} caracteres.` : null;
}

export function problemaDeRcFormulas(filas: readonly FilaRcFormulario[]): string | null {
    return filas.map(problemaDeFilaRc).find((problema) => problema !== null) ?? null;
}

/** El cuerpo (`rc_formulas`): modificar sin tocarlas manda las que llegaron, y quitarlas todas las borra. */
export function cuerpoDeRcFormulas(filas: readonly FilaRcFormulario[]): RcFormulaCreate[] {
    return filas.map((fila) => ({
        tipo: fila.tipo,
        base: fila.base ?? 0,
        por: fila.por || null,
        // Sin nada que la haga crecer, la API solo admite sus valores por defecto.
        veces: fila.por ? fila.veces ?? 1 : 1,
        cada: fila.por ? fila.cada ?? 1 : 1,
        por_encima_de: fila.por ? fila.porEncimaDe ?? 0 : 0,
        id_caracteristica: fila.idCaracteristica > 0 ? fila.idCaracteristica : null,
        minimo: fila.minimo,
        maximo: fila.maximo,
        dg_desde: fila.dgDesde,
        dg_hasta: fila.dgHasta,
        suma: fila.suma,
        condicion: fila.condicion.trim() || null,
    }));
}
