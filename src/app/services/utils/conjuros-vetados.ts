// Los conjuros que un personaje no puede elegir por quién es (contenido de los manuales, lote 1; C14 y C17 de la revisión
// del máster, 2026-12-19), desde los datos del conjuro y nunca por su nombre:
// - una de sus `Listas_comunes` veta una actitud de su alineamiento (los santificados no son para personajes malignos;
//   *Libro de obras elevadas*): la API responde `400 conjuro_actitud_prohibida`;
// - uno de sus `Componentes` pide al lanzador una raza, un tipo o un subtipo (`Requisitos_lanzador`: cada fila, una
//   alternativa; lo de una fila, a la vez) y no cumple ninguna fila (el cambiante, el drow, el arconte, el celestial;
//   *Razas de Eberron*, pág. 182): `400 conjuro_requisito_lanzador`.
// La misma regla que la API (`utils/conjuros_vetados.py`; docs/publica/ERRORES.md).

import { Conjuro, RequisitoLanzadorConjuro } from 'src/app/interfaces/conjuro';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { IdentidadPrerrequisitos, existeCoincidenciaClaveEntidad } from 'src/app/services/utils/identidad-prerrequisitos';
import { toInt } from 'src/app/services/utils/normalizacion';
import { actitudesDeAlineamientoBasico } from 'src/app/services/utils/alineamiento-contrato';

/** Quién elige el conjuro: las actitudes de su alineamiento (sus ids) y su identidad (razas, tipos y subtipos). */
export interface LanzadorDeConjuros {
    actitudes: ReadonlySet<number>;
    identidad: IdentidadPrerrequisitos;
}

/** El lanzador de un personaje: las actitudes de su alineamiento (por su nombre) y su identidad. La creación y la sesión. */
export function lanzadorDeConjuros(alineamiento: string | null | undefined, identidad: IdentidadPrerrequisitos): LanzadorDeConjuros {
    return { actitudes: new Set(actitudesDeAlineamientoBasico(`${alineamiento ?? ''}`)), identidad };
}

type ConjuroConVetos = Pick<Conjuro, 'Nombre' | 'Listas_comunes' | 'Componentes'> | null | undefined;

/** Si el lanzador cumple una fila de `Requisitos_lanzador`: todo lo que pide, a la vez. */
export function cumpleRequisitoLanzador(requisito: RequisitoLanzadorConjuro, identidad: IdentidadPrerrequisitos): boolean {
    const tipos = identidad.tiposEfectivos ?? identidad.tiposCriatura;
    return (requisito.Id_raza === null || existeCoincidenciaClaveEntidad(identidad.razas, requisito.Id_raza))
        && (requisito.Id_tipo === null || existeCoincidenciaClaveEntidad(tipos, requisito.Id_tipo))
        && (requisito.Id_subtipo === null || existeCoincidenciaClaveEntidad(identidad.subtipos, requisito.Id_subtipo));
}

/** «de raza Drow», «de tipo Ajeno y subtipo Bueno»: lo que pide una fila. */
export function textoRequisitoLanzador(requisito: RequisitoLanzadorConjuro): string {
    const partes = [
        requisito.Id_raza !== null ? `raza ${requisito.Raza ?? requisito.Id_raza}` : '',
        requisito.Id_tipo !== null ? `tipo ${requisito.Tipo ?? requisito.Id_tipo}` : '',
        requisito.Id_subtipo !== null ? `subtipo ${requisito.Subtipo ?? requisito.Id_subtipo}` : '',
    ].filter((parte) => parte.length > 0);
    return `de ${partes.join(' y ')}`;
}

/** «un lanzador de raza Drow, de raza Drow menor o de raza Drow profundo»: lo que pide un componente. */
export function textoRequisitosLanzador(requisitos: readonly RequisitoLanzadorConjuro[] | null | undefined): string {
    const textos = (requisitos ?? []).map(textoRequisitoLanzador);
    return textos.length > 0 ? `un lanzador ${unirLista(textos, 'o')}` : '';
}

/**
 * Por qué el lanzador no puede elegir el conjuro (la frase de la API), o `null` si puede. Primero la lista común, después
 * el componente, como la API.
 */
export function motivoConjuroVetado(conjuro: ConjuroConVetos, lanzador: LanzadorDeConjuros): string | null {
    for (const lista of conjuro?.Listas_comunes ?? []) {
        const vetada = (lista.Actitudes_prohibidas ?? []).find((actitud) => lanzador.actitudes.has(toInt(actitud?.Id)));
        if (vetada)
            return `El conjuro «${conjuro?.Nombre ?? ''}» es de la lista común ${lista.Nombre}: no lo puede elegir un personaje ${`${vetada.Nombre ?? ''}`.toLowerCase()}.`;
    }
    for (const componente of conjuro?.Componentes ?? []) {
        const requisitos = componente?.Requisitos_lanzador ?? [];
        if (requisitos.length > 0 && !requisitos.some((requisito) => cumpleRequisitoLanzador(requisito, lanzador.identidad)))
            return `El conjuro «${conjuro?.Nombre ?? ''}» tiene el componente ${componente.Componente}: solo lo puede elegir ${textoRequisitosLanzador(requisitos)}.`;
    }
    return null;
}

/** Si el lanzador no puede elegir el conjuro (`motivoConjuroVetado`). */
export function conjuroVetado(conjuro: ConjuroConVetos, lanzador: LanzadorDeConjuros): boolean {
    return motivoConjuroVetado(conjuro, lanzador) !== null;
}
