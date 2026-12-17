import { uidDeFila } from 'src/app/components/shared/insercion-marco/filas-repetibles';
import type { FilaDeLista } from 'src/app/components/shared/lista-de-catalogo/lista-de-catalogo.component';
import { ArmaComoTipo } from 'src/app/interfaces/raza';
import { ArmaComoTipoCreate } from 'src/app/interfaces/razas-api';
import { minusculaInicial } from './formato-registros';
import { toInt } from './normalizacion';

/*
 * Las armas que una raza trata como de otro tipo, su familiaridad con armas, en el formulario de raza (`armas_como_tipo`
 * del alta y la edición; `docs/publica/endpoints/catalogos.md` y EPICOS_FRONT, «Tanda 8v»): las filas de
 * `<app-lista-de-catalogo>`, lo que la API comprueba antes de mandarlas y su cuerpo. Cada arma, una vez (el enano: el urgrosh
 * enano y el hacha de guerra enana, como marciales).
 */

/** Una fila del formulario: `id` es el arma; `idTipo`, el tipo con el que cuenta (vacío hasta elegirlo). */
export interface FilaArmaComoTipo extends FilaDeLista {
    uid: string;
    idTipo: number | null;
}

/** Un arma del catálogo con su tipo (`Tipo_arma` de `ArmaDetalle`). */
export interface ArmaConSuTipo {
    Id: number;
    Nombre: string;
    Tipo_arma?: { Id?: number | null; } | null;
}

/** El tipo de cada arma del catálogo por su id (`Tipo_arma`); las que no lo traen, fuera. */
export function tiposDeLasArmas(armas: readonly ArmaConSuTipo[] | null | undefined): ReadonlyMap<number, number> {
    return new Map((armas ?? [])
        .filter((arma) => toInt(arma?.Tipo_arma?.Id) > 0)
        .map((arma) => [toInt(arma.Id), toInt(arma.Tipo_arma?.Id)]));
}

/** Una fila nueva de un arma, sin tipo todavía (se elige al añadirla). */
export function filaArmaComoTipo(arma: { id: number; nombre: string; }): FilaArmaComoTipo {
    return { id: arma.id, nombre: arma.nombre, uid: uidDeFila('arma-como-tipo'), idTipo: null };
}

/** Las filas de lo que trae la API (`Armas_como_tipo` de la raza), en su orden. */
export function filasDeArmasComoTipo(datos: readonly ArmaComoTipo[] | null | undefined): FilaArmaComoTipo[] {
    return (datos ?? []).filter((dato) => toInt(dato?.Arma?.Id) > 0).map((dato) => ({
        id: toInt(dato.Arma.Id),
        nombre: `${dato.Arma.Nombre ?? ''}`,
        uid: uidDeFila('arma-como-tipo'),
        idTipo: toInt(dato.Tipo?.Id) > 0 ? toInt(dato.Tipo.Id) : null,
    }));
}

/**
 * Los tipos de arma de la familiaridad: los que tienen un grupo «Todas las armas…» (`Tipo_arma` de los grupos de armas;
 * sencilla, marcial y exótica, no la especial del rayo). Lo mismo que la API (E4 de la revisión del máster de la 8v).
 */
export function tiposConGrupo(grupos: readonly { Tipo_arma?: { Id?: number | null; } | null; }[] | null | undefined): ReadonlySet<number> {
    return new Set((grupos ?? []).map((grupo) => toInt(grupo?.Tipo_arma?.Id)).filter((id) => id > 0));
}

/**
 * Lo que falla de una fila antes de mandarla (lo mismo que comprueba la API); `null` si vale. `tipoPropio`, el tipo del
 * arma en el catálogo (`Tipo_arma`), si se sabe; `conGrupo`, los tipos de `tiposConGrupo` (vacío si no han llegado).
 */
export function problemaDeArmaComoTipo(
    fila: FilaArmaComoTipo,
    filas: readonly FilaArmaComoTipo[],
    tipoPropio: number | null,
    conGrupo: ReadonlySet<number> = new Set(),
): string | null {
    if (conGrupo.size > 0 && tipoPropio !== null && !conGrupo.has(tipoPropio))
        return 'Esa arma no se puede tratar como de otro tipo.';
    if (toInt(fila.idTipo) < 1)
        return 'Elige el tipo con el que cuenta.';
    if (tipoPropio !== null && toInt(fila.idTipo) === tipoPropio)
        return 'El arma ya es de ese tipo.';
    if (conGrupo.size > 0 && !conGrupo.has(toInt(fila.idTipo)))
        return 'Un arma solo se trata como sencilla, marcial o exótica.';
    if (filas.some((otra) => otra !== fila && otra.id === fila.id))
        return 'Esa arma ya está.';
    return null;
}

/** El primer problema de las filas, con el nombre del arma («Urgrosh enano: elige el tipo…»); `null` si valen. */
export function problemaDeArmasComoTipo(
    filas: readonly FilaArmaComoTipo[],
    tipoPropio: (idArma: number) => number | null,
    conGrupo: ReadonlySet<number> = new Set(),
): string | null {
    for (const fila of filas) {
        const problema = problemaDeArmaComoTipo(fila, filas, tipoPropio(fila.id), conGrupo);
        if (problema)
            return `${fila.nombre || 'Familiaridad con armas'}: ${minusculaInicial(problema)}`;
    }
    return null;
}

/** El cuerpo (`armas_como_tipo`), en el orden de las filas: modificar sin tocarlas manda lo mismo que llegó. */
export function cuerpoDeArmasComoTipo(filas: readonly FilaArmaComoTipo[]): ArmaComoTipoCreate[] {
    return filas.filter((fila) => fila.id > 0 && toInt(fila.idTipo) > 0)
        .map((fila) => ({ id_arma: fila.id, id_tipo_arma: toInt(fila.idTipo) }));
}
