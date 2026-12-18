import { uidDeFila } from 'src/app/components/shared/insercion-marco/filas-repetibles';
import type { FilaDeLista } from 'src/app/components/shared/lista-de-catalogo/lista-de-catalogo.component';
import {
    ResistenciaEnergiaCreate,
    ResistenciaEnergiaDato,
    ResistenciaEnergiaDeAptitud,
    ResistenciaEnergiaDeAptitudCreate,
} from 'src/app/interfaces/resistencia-energia';
import { minusculaInicial } from './formato-registros';
import { toInt } from './normalizacion';

/*
 * Las resistencias a la energía como dato en los formularios de raza y de plantilla (`resistencias_energia` del alta y la
 * edición; `docs/publica/endpoints/catalogos.md` y EPICOS_FRONT, «Tanda 8h»): las filas de `<app-lista-de-catalogo>`, lo
 * que la API comprueba antes de mandarlas y su cuerpo. En la plantilla, cada fila lleva además los DG desde los que vale
 * (la criatura celestial: frío 5 desde 1 DG y 10 desde 8). Desde la tanda 8x, también las de un rasgo racial (con «se suma»)
 * y las de una aptitud de la tabla de una clase (con «la energía elegida», «se suma» y «solo a la natural»).
 */

/** La fila de «la energía elegida» de una aptitud de clase (`Id_tipo` `null` en la API). */
export const ID_ENERGIA_ELEGIDA = -1;

/** La cifra más alta que admite la API (`utils/resistencias_energia.VALOR_MAXIMO`). */
export const VALOR_MAXIMO_RESISTENCIA_ENERGIA = 100;

/** Una fila del formulario: `id` es la energía (el `Id` de su tipo de daño). */
export interface FilaResistenciaEnergia extends FilaDeLista {
    uid: string;
    valor: number | null;
    /** Solo en la plantilla: los DG desde los que vale (1, desde el principio). */
    dgsMinimos: number | null;
    /** En un rasgo racial y en una aptitud de clase: se suma a las demás en lugar de contar solo la más alta. */
    seSuma?: boolean;
    /** En una aptitud de clase, con `seSuma`: solo a la resistencia natural (el acechador invernal de Iborighu). */
    soloALaNatural?: boolean;
    /** En una aptitud de clase (tanda 8y): inmunidad, sin cifra (el erudito elemental a 10.º). Se conserva al editar. */
    inmune?: boolean;
    /** En una aptitud de clase (tanda 8y): la aptitud cuyo extra da la energía elegida. Se conserva al editar. */
    idEspecialEnergia?: number | null;
}

/** Una fila nueva de una energía, sin cifra todavía (se escribe al añadirla) y desde el primer DG. */
export function filaResistenciaEnergia(energia: { id: number; nombre: string; }): FilaResistenciaEnergia {
    return { id: energia.id, nombre: energia.nombre, uid: uidDeFila('resistencia-energia'), valor: null, dgsMinimos: 1 };
}

/** Las filas de lo que trae la API (`Resistencias_energia` de la raza o la plantilla), en su orden. */
export function filasDeResistenciasEnergia(datos: readonly ResistenciaEnergiaDato[] | null | undefined): FilaResistenciaEnergia[] {
    return (datos ?? []).filter((dato) => toInt(dato?.Id_tipo) > 0).map((dato) => ({
        id: toInt(dato.Id_tipo),
        nombre: `${dato.Tipo ?? ''}`,
        uid: uidDeFila('resistencia-energia'),
        valor: toInt(dato.Valor),
        dgsMinimos: Math.max(1, toInt(dato.Dgs_minimos, 1)),
        seSuma: dato.Se_suma === true,
    }));
}

/** Las filas de las resistencias de una aptitud de la tabla de una clase (tanda 8x): sin energía, «la energía elegida». */
export function filasDeResistenciasDeAptitud(datos: readonly ResistenciaEnergiaDeAptitud[] | null | undefined): FilaResistenciaEnergia[] {
    return (datos ?? []).map((dato) => {
        const inmune = dato?.Inmune === true;
        const energia = toInt(dato?.Id_tipo) > 0 ? `${dato.Tipo ?? ''}` : 'La energía elegida';
        return {
            id: toInt(dato?.Id_tipo) > 0 ? toInt(dato.Id_tipo) : ID_ENERGIA_ELEGIDA,
            nombre: inmune ? `${energia} (inmunidad)` : energia,
            uid: uidDeFila('resistencia-energia'),
            valor: inmune ? null : toInt(dato?.Valor),
            dgsMinimos: 1,
            seSuma: dato?.Se_suma === true,
            soloALaNatural: dato?.Se_suma === true && dato?.Solo_a_la_natural === true,
            ...(inmune ? { inmune } : {}),
            ...(toInt(dato?.Id_especial_energia) > 0 ? { idEspecialEnergia: toInt(dato?.Id_especial_energia) } : {}),
        };
    });
}

/** El cuerpo de las resistencias de una aptitud de clase (`Resistencias_energia` de la fila, tanda 8x). */
export function cuerpoDeResistenciasDeAptitud(filas: readonly FilaResistenciaEnergia[]): ResistenciaEnergiaDeAptitudCreate[] {
    return filas.filter((fila) => fila.id > 0 || fila.id === ID_ENERGIA_ELEGIDA).map((fila) => ({
        Id_tipo: fila.id > 0 ? fila.id : null,
        Valor: fila.inmune === true ? null : toInt(fila.valor),
        Se_suma: fila.inmune !== true && fila.seSuma === true,
        Solo_a_la_natural: fila.inmune !== true && fila.seSuma === true && fila.soloALaNatural === true,
        ...(fila.inmune === true ? { Inmune: true } : {}),
        ...(fila.id === ID_ENERGIA_ELEGIDA && toInt(fila.idEspecialEnergia) > 0 ? { Id_especial_energia: toInt(fila.idEspecialEnergia) } : {}),
    }));
}

/** Lo que falla de una fila antes de mandarla (lo mismo que comprueba la API); `null` si vale. */
export function problemaDeResistenciaEnergia(
    fila: FilaResistenciaEnergia,
    filas: readonly FilaResistenciaEnergia[],
    conDgs: boolean,
): string | null {
    const valor = toInt(fila.valor, 0);
    // Una inmunidad (tanda 8y) no lleva cifra.
    if (fila.inmune !== true && (fila.valor === null || valor < 1 || valor > VALOR_MAXIMO_RESISTENCIA_ENERGIA))
        return `La cifra va de 1 a ${VALOR_MAXIMO_RESISTENCIA_ENERGIA}.`;
    if (conDgs && (fila.dgsMinimos === null || toInt(fila.dgsMinimos, 0) < 1))
        return 'Los DG empiezan en 1.';
    const dgs = (otra: FilaResistenciaEnergia) => conDgs ? Math.max(1, toInt(otra.dgsMinimos, 1)) : 1;
    if (filas.some((otra) => otra !== fila && otra.id === fila.id && dgs(otra) === dgs(fila)))
        return conDgs ? 'Esa energía ya está desde los mismos DG.' : 'Esa energía ya está.';
    return null;
}

/** El primer problema de las filas, con el nombre de la energía («Fuego: la cifra va de 1 a 100.»); `null` si valen. */
export function problemaDeResistenciasEnergia(filas: readonly FilaResistenciaEnergia[], conDgs: boolean): string | null {
    for (const fila of filas) {
        const problema = problemaDeResistenciaEnergia(fila, filas, conDgs);
        if (problema)
            return `${fila.nombre || 'Resistencia a la energía'}: ${minusculaInicial(problema)}`;
    }
    return null;
}

/**
 * El cuerpo (`resistencias_energia`), en el orden de las filas: modificar sin tocarlas manda lo mismo que llegó. Con
 * `conSeSuma` (un rasgo racial, tanda 8x), cada fila con `se_suma`.
 */
export function cuerpoDeResistenciasEnergia(filas: readonly FilaResistenciaEnergia[], conDgs: boolean, conSeSuma = false): ResistenciaEnergiaCreate[] {
    return filas.filter((fila) => fila.id > 0).map((fila) => ({
        id_tipo: fila.id,
        valor: toInt(fila.valor),
        ...(conDgs ? { dgs_minimos: Math.max(1, toInt(fila.dgsMinimos, 1)) } : {}),
        ...(conSeSuma ? { se_suma: fila.seSuma === true } : {}),
    }));
}
