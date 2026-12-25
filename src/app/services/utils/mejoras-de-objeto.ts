import { EncantamientoDetalle, MejoraDeObjeto } from 'src/app/interfaces/equipo';
import { textoSumaAlConjuro } from 'src/app/services/utils/equipo-texto';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';

/**
 * Las mejoras que se ponen a un objeto (`Mejora_de_objeto` de `GET /encantamientos`): las gemas de una varita y las del libro
 * de conjuros. A qué objetos van y con qué conjuros valen lo dicen los datos.
 */

/** El conjuro de un objeto, con lo que miran las mejoras. */
export interface ConjuroDeObjeto {
    Id: number;
    Nombre: string;
    Escuela?: { Id: number; } | null;
    Descriptores?: readonly { Id: number; }[] | null;
}

/** Si la mejora se pone a ese objeto, por él mismo o por su tipo. */
export function mejoraSePoneEn(mejora: MejoraDeObjeto | null, idObjeto: number, idTipoObjeto: number | null): boolean {
    return !!mejora && (mejora.Objetos.some((objeto) => objeto.Id === idObjeto) || mejora.Tipos_objeto.some((tipo) => tipo.Id === idTipoObjeto));
}

/** Si la mejora vale con ese conjuro: con una de sus condiciones entera basta; sin condiciones, siempre. */
export function mejoraValeCon(mejora: MejoraDeObjeto | null, conjuro: ConjuroDeObjeto | null): boolean {
    if (!mejora || mejora.Conjuros.length < 1)
        return true;
    if (!conjuro)
        return false;
    return mejora.Conjuros.some((pide) => (!pide.Escuela || pide.Escuela.Id === conjuro.Escuela?.Id)
        && (!pide.Descriptor || (conjuro.Descriptores ?? []).some((descriptor) => descriptor.Id === pide.Descriptor?.Id))
        && (!pide.Conjuro || pide.Conjuro.Id === conjuro.Id));
}

export function textoSumaDeLaMejora(aptitud: EncantamientoDetalle): string {
    const mejora = aptitud.Mejora_de_objeto;
    return mejora ? textoSumaAlConjuro({ cd: mejora.Suma_cd, nivelLanzador: mejora.Suma_nivel_lanzador }) : '';
}

/** A qué objetos se pone, con el nombre del catálogo: «Varita», «Libro de conjuros ignífugo». */
export function textoObjetosDeLaMejora(mejora: MejoraDeObjeto | null): string {
    return mejora ? unirLista([...mejora.Tipos_objeto, ...mejora.Objetos].map((ref) => ref.Nombre), 'y') : '';
}

/** Con qué conjuros vale: «Conjuración (Llamada)», «Caótico, Plegaria o Recitación». */
export function textoConjurosDeLaMejora(mejora: MejoraDeObjeto | null): string {
    return mejora ? unirLista(mejora.Conjuros.map((pide) => {
        const [primero, ...resto] = [pide.Conjuro, pide.Escuela, pide.Descriptor].filter((ref) => !!ref).map((ref) => ref!.Nombre);
        return resto.length > 0 ? `${primero} (${resto.join(', ')})` : primero;
    }), 'o') : '';
}
