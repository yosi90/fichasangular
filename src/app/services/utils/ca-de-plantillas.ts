import { CaModificadorCreate, CaModificadorDato, ModoCa, ObjetivoCa } from 'src/app/interfaces/plantilla';
import { uidDeFila } from 'src/app/components/shared/insercion-marco/filas-repetibles';
import type { FilaDeLista } from 'src/app/components/shared/lista-de-catalogo/lista-de-catalogo.component';
import { toArray, toInt, toIntOrNull } from 'src/app/services/utils/normalizacion';

/*
 * Lo que una plantilla cambia en la CA, como dato (`Ca_modificadores`, caché `plantillas` 37, API 1.80.0;
 * `utils/ca_de_plantillas.py`). El texto de `Ca` es su descripción: no se saca de él ninguna cifra. Cada fila dice a qué
 * cuenta y cómo: la armadura natural se suma, se queda con la mejor de las dos (el liche, +5), tiene un tope o se
 * sustituye o pasa a ser desvío; el desvío y lo que no tiene tipo suman su cifra y, si la dice, el modificador de una característica, con un
 * mínimo. Con tamaño, la fila solo vale a la criatura de ese tamaño (el zombi).
 */

type ConCa = { Ca_modificadores?: readonly CaModificadorDato[] | null; } | null | undefined;

export const OBJETIVOS_CA: readonly { id: number; clave: ObjetivoCa; nombre: string; }[] = [
    { id: 1, clave: 'natural', nombre: 'Armadura natural' },
    { id: 2, clave: 'desvio', nombre: 'Desvío' },
    { id: 3, clave: 'varios', nombre: 'Otro bonificador' },
];
export const MODOS_CA: Readonly<Record<ObjetivoCa, readonly { clave: ModoCa; nombre: string; }[]>> = {
    natural: [
        { clave: 'suma', nombre: 'Se suma' },
        { clave: 'minimo', nombre: 'La mejor de las dos' },
        { clave: 'maximo', nombre: 'Como mucho' },
        { clave: 'fija', nombre: 'La sustituye' },
        { clave: 'desvio', nombre: 'Pasa a ser desvío' },
    ],
    desvio: [
        { clave: 'suma', nombre: 'Lo da' },
        { clave: 'mejora', nombre: 'Mejora el que tenga' },
    ],
    varios: [{ clave: 'suma', nombre: 'Se suma' }],
};
export const VALOR_MAXIMO_CA = 40;

export function normalizarCaModificadores(raw: unknown): CaModificadorDato[] {
    return toArray<any>(raw)
        .filter((fila) => OBJETIVOS_CA.some((objetivo) => objetivo.clave === fila?.Objetivo))
        .map((fila) => ({
            Objetivo: fila.Objetivo as ObjetivoCa,
            Modo: MODOS_CA[fila.Objetivo as ObjetivoCa].some((modo) => modo.clave === fila.Modo) ? fila.Modo as ModoCa : 'suma',
            Valor: toInt(fila.Valor),
            Caracteristica: toInt(fila.Caracteristica?.Id) > 0
                ? { Id: toInt(fila.Caracteristica.Id), Nombre: `${fila.Caracteristica.Nombre ?? ''}` } : null,
            Minimo: toIntOrNull(fila.Minimo),
            Tamano: toInt(fila.Tamano?.Id) > 0 ? { Id: toInt(fila.Tamano.Id), Nombre: `${fila.Tamano.Nombre ?? ''}` } : null,
        }));
}

/** Las filas de la plantilla para un objetivo que valen a ese tamaño: las suyas, si las hay; si no, las de cualquiera. */
function filasDe(plantilla: ConCa, objetivo: ObjetivoCa, idTamano: number): CaModificadorDato[] {
    const filas = (plantilla?.Ca_modificadores ?? []).filter((fila) => fila.Objetivo === objetivo);
    const delTamano = filas.filter((fila) => toInt(fila.Tamano?.Id) > 0 && toInt(fila.Tamano?.Id) === toInt(idTamano));
    return delTamano.length > 0 ? delTamano : filas.filter((fila) => !fila.Tamano);
}

/** La armadura natural con la plantilla, desde la que lleva la criatura hasta ella. */
export function armaduraNaturalConPlantilla(actual: number, plantilla: ConCa, idTamano: number): number {
    return filasDe(plantilla, 'natural', idTamano).reduce((natural, fila) => {
        switch (fila.Modo) {
            case 'minimo': return Math.max(natural, fila.Valor);
            case 'maximo': return Math.min(natural, fila.Valor);
            case 'fija': return fila.Valor;
            case 'desvio': return 0;
            default: return natural + fila.Valor;
        }
    }, actual);
}

/** El desvío en que la plantilla convierte la armadura natural que lleva hasta ella (el telzhor); 0 si no lo hace. */
export function desvioDeLaArmaduraNatural(actual: number, plantilla: ConCa, idTamano: number): number {
    return Math.max(0, ...filasDe(plantilla, 'natural', idTamano)
        .filter((fila) => fila.Modo === 'desvio').map((fila) => actual + fila.Valor));
}

function valorDe(fila: CaModificadorDato, modificador: (caracteristica: string) => number): number {
    const valor = fila.Valor + (fila.Caracteristica ? modificador(fila.Caracteristica.Nombre) : 0);
    return fila.Minimo === null || fila.Minimo === undefined ? valor : Math.max(valor, fila.Minimo);
}

/**
 * Su desvío con las plantillas: el mayor del que ya tiene (`actual`: el de sus subtipos) y los que dan ellas, que no se
 * apilan, con lo que lo mejoran las que solo suben el que tenga.
 */
export function desvioConPlantillas(actual: number, plantillas: readonly ConCa[], idTamano: number,
    modificador: (caracteristica: string) => number): number {
    const filas = plantillas.flatMap((plantilla) => filasDe(plantilla, 'desvio', idTamano));
    const suma = (modo: ModoCa) => filas.filter((fila) => fila.Modo === modo).map((fila) => valorDe(fila, modificador));
    const mayor = Math.max(0, actual, ...suma('suma'));
    return mayor > 0 ? suma('mejora').reduce((total, valor) => total + valor, mayor) : 0;
}

/** Lo que las plantillas suman a la CA sin ser armadura natural ni desvío. */
export function variosCaDePlantillas(plantillas: readonly ConCa[], idTamano: number, modificador: (caracteristica: string) => number): number {
    return plantillas.flatMap((plantilla) => filasDe(plantilla, 'varios', idTamano)).reduce((suma, fila) => suma + valorDe(fila, modificador), 0);
}

// --- El formulario de la plantilla ---------------------------------------------------------------------------------

/** Una fila del formulario: `id` es el del objetivo en `OBJETIVOS_CA`. */
export interface FilaCaPlantilla extends FilaDeLista {
    uid: string;
    objetivo: ObjetivoCa;
    modo: ModoCa;
    valor: number | null;
    idCaracteristica: number;
    minimo: number | null;
    idTamano: number;
}

export function filaCaPlantilla(idObjetivo: number): FilaCaPlantilla {
    const objetivo = OBJETIVOS_CA.find((item) => item.id === idObjetivo) ?? OBJETIVOS_CA[0];
    return {
        id: objetivo.id, nombre: objetivo.nombre, uid: uidDeFila('ca-plantilla'), objetivo: objetivo.clave, modo: 'suma', valor: null,
        idCaracteristica: 0, minimo: null, idTamano: 0,
    };
}

export function filasCaDePlantilla(datos: readonly CaModificadorDato[] | null | undefined): FilaCaPlantilla[] {
    return (datos ?? []).map((dato) => ({
        ...filaCaPlantilla(OBJETIVOS_CA.find((item) => item.clave === dato.Objetivo)?.id ?? 1),
        modo: dato.Modo, valor: dato.Valor, idCaracteristica: toInt(dato.Caracteristica?.Id), minimo: dato.Minimo ?? null,
        idTamano: toInt(dato.Tamano?.Id),
    }));
}

/** Por qué esa fila no se puede mandar (lo que comprueba la API); `null` si vale. */
export function problemaDeFilaCa(fila: FilaCaPlantilla, filas: readonly FilaCaPlantilla[]): string | null {
    if (fila.valor === null && fila.idCaracteristica < 1 && fila.modo !== 'desvio')
        return 'Escribe la cifra.';
    if ([fila.valor, fila.minimo].some((valor) => valor !== null && Math.abs(valor) > VALOR_MAXIMO_CA))
        return `De -${VALOR_MAXIMO_CA} a ${VALOR_MAXIMO_CA}.`;
    if (filas.some((otra) => otra.uid !== fila.uid && otra.objetivo === fila.objetivo && otra.idTamano === fila.idTamano))
        return 'Ya hay otra igual para ese tamaño.';
    return null;
}

export function problemaDeCaDePlantilla(filas: readonly FilaCaPlantilla[]): string | null {
    return filas.map((fila) => problemaDeFilaCa(fila, filas)).find((problema) => problema !== null) ?? null;
}

export function cuerpoCaDePlantilla(filas: readonly FilaCaPlantilla[]): CaModificadorCreate[] {
    return filas.map((fila) => ({
        objetivo: fila.objetivo,
        modo: fila.modo,
        valor: fila.valor ?? 0,
        id_caracteristica: fila.objetivo !== 'natural' && fila.idCaracteristica > 0 ? fila.idCaracteristica : null,
        minimo: fila.objetivo !== 'natural' ? fila.minimo : null,
        id_tamano: fila.idTamano > 0 ? fila.idTamano : null,
    }));
}
