import { AlineamientoVector, cumpleActitud, distanciaEntreAlineamientos } from './alineamiento-contrato';
import { toInt, toNumber } from './normalizacion';
import type { ComparacionPrerrequisito, HabilidadParaPrerrequisitos } from './prerrequisitos-evaluacion';

/*
 * Los prerrequisitos `ficha` de las dotes y de las clases (`{ Clave, Valor, Cantidad, Nombre, Opcional, Frase }`; API 1.87.0): lo que se lee
 * de una cifra o un rasgo suelto de la ficha y piden una o dos dotes cada vez. La clave dice qué se mira y `Valor`, cuánto o
 * el id de su catálogo (`utils/prerrequisitos_de_ficha.py` de la API).
 */

/** Lo de la ficha que miran esas claves. Lo que falta (`undefined`) no se puede comprobar. */
export interface RasgosDeLaFicha {
    /** El id de su maniobrabilidad al volar (de peor a mejor); 0, no vuela. */
    idManiobrabilidad?: number;
    /** Cuántos idiomas habla. */
    idiomas?: number;
    /** Los ids de las características en las que no tiene puntuación (la Constitución de un muerto viviente). */
    sinCaracteristicas?: readonly number[];
    tiposCriatura?: readonly number[];
    subtipos?: readonly number[];
    /** Cuántas armas naturales tiene de ese tipo, en la forma en que más tiene. */
    armasNaturales?: (idArmaNatural: number) => number;
    /** Su alcance natural, en pies. */
    alcance?: number;
    /** Su alineamiento y el de su deidad (`null`, sin deidad), para los pasos entre los dos. */
    alineamiento?: AlineamientoVector | null;
    deidad?: { alineamiento: AlineamientoVector | null; idBasico: number; competenteConSuArma: boolean; } | null;
    /** Si tiene reducción del daño por su raza (con sus rasgos) o por una plantilla. */
    reduccionDanoNatural?: boolean;
    /** Si resiste alguna energía por su raza, sus rasgos o una plantilla. */
    resistenciaEnergiaNatural?: boolean;
    /** Los tipos de daño de las energías que resiste o a las que es inmune, por lo que sea. */
    energiasQueResiste?: readonly number[];
    resistenciaConjuros?: boolean;
    habilidades?: readonly Pick<HabilidadParaPrerrequisitos, 'id' | 'rangos' | 'custom'>[];
}

/** Cada clave: si se cumple; `undefined`, sin el dato. */
type Comprobacion = (rasgos: RasgosDeLaFicha, valor: number, cantidad: number, idExtra: number) => boolean | undefined;

const COMPROBACIONES: Readonly<Record<string, Comprobacion>> = {
    maniobrabilidad: (r, valor) => r.idManiobrabilidad === undefined ? undefined : r.idManiobrabilidad >= valor,
    idiomas_minimos: (r, valor) => r.idiomas === undefined ? undefined : r.idiomas >= valor,
    sin_caracteristica: (r, valor) => r.sinCaracteristicas?.includes(valor),
    no_tipo_criatura: (r, valor) => r.tiposCriatura ? !r.tiposCriatura.includes(valor) : undefined,
    no_subtipo: (r, valor) => r.subtipos ? !r.subtipos.includes(valor) : undefined,
    arma_natural: (r, valor, cantidad) => r.armasNaturales ? r.armasNaturales(valor) >= cantidad : undefined,
    alcance_natural: (r, valor) => r.alcance === undefined ? undefined : r.alcance >= valor,
    alineamiento_deidad: (r) => {
        if (r.deidad === undefined || r.alineamiento === undefined)
            return undefined;
        // Sin deidad no lo cumple; sin un alineamiento que se pueda leer, no se sabe.
        if (r.deidad === null)
            return false;
        return r.alineamiento && r.deidad.alineamiento
            ? distanciaEntreAlineamientos(r.alineamiento, r.deidad.alineamiento) <= 1
            : undefined;
    },
    // Sin deidad, no adora a ninguno.
    deidad_no: (r, valor) => r.deidad === undefined ? undefined : r.deidad === null || !cumpleActitud(valor, r.deidad.idBasico),
    arma_de_la_deidad: (r) => r.deidad === undefined ? undefined : r.deidad?.competenteConSuArma === true,
    reduccion_dano_natural: (r) => r.reduccionDanoNatural,
    resistencia_energia_natural: (r) => r.resistenciaEnergiaNatural,
    // Hasta elegirla, basta con que resista alguna.
    resistencia_energia_elegida: (r, _valor, _cantidad, idExtra) =>
        idExtra > 0 ? r.energiasQueResiste?.includes(idExtra) : r.energiasQueResiste && r.energiasQueResiste.length > 0,
    resistencia_conjuros: (r) => r.resistenciaConjuros,
    // El ejemplar: tantos rangos en una habilidad que no sea la de `Valor`; las personalizadas llevan otros ids.
    rangos_en_otra_habilidad: (r, valor, cantidad) => r.habilidades?.some((h) =>
        toNumber(h.rangos) >= cantidad && (h.custom === true || toInt(h.id) !== valor)),
};

/** Si la ficha cumple un elemento de `Prerrequisitos.ficha`; sin su clave o sin el dato, no se puede comprobar. */
export function compararConLaFicha(
    entry: Record<string, any>,
    rasgos: RasgosDeLaFicha | null | undefined,
    idExtraSeleccionado = 0,
): ComparacionPrerrequisito {
    const clave = `${entry?.['Clave'] ?? ''}`;
    const comprobar = Object.prototype.hasOwnProperty.call(COMPROBACIONES, clave) ? COMPROBACIONES[clave] : null;
    const cumple = comprobar?.(rasgos ?? {}, toInt(entry?.['Valor']), Math.max(1, toInt(entry?.['Cantidad'], 1)), idExtraSeleccionado);
    return { evaluable: cumple !== undefined, cumple: cumple === true, razonUnknown: 'Prerrequisito de la ficha sin el dato que mira' };
}
