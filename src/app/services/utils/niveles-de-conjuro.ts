import { normalizarTexto, toArray, toNumber } from './normalizacion';

/** Un nivel de un conjuro en la lista de una clase o de un dominio: su id, su nombre normalizado y el nivel. */
export interface NivelListaConjuro {
    id: number;
    nombre: string;
    nivel: number;
}

/**
 * Los niveles del conjuro en las listas de clase (`Nivel_clase`), leídos igual de la API y de la caché. Los usan el motor
 * y el `Conjuro_elegido` de las dotes (`nivelesDeLosConjuros`).
 */
export function nivelesDeClaseDelConjuro(conjuro: { Nivel_clase?: unknown; } | null | undefined): NivelListaConjuro[] {
    return toArray<Record<string, any>>(conjuro?.Nivel_clase).map((nivel) => ({
        id: toNumber(nivel?.['Id_clase'] ?? nivel?.['id_clase']),
        nombre: normalizarTexto(nivel?.['Clase'] ?? nivel?.['clase'] ?? ''),
        nivel: toNumber(nivel?.['Nivel'] ?? nivel?.['nivel']),
    }));
}

/** Los niveles del conjuro en las listas de dominio (`Nivel_dominio`), leídos igual de la API y de la caché. */
export function nivelesDeDominioDelConjuro(conjuro: { Nivel_dominio?: unknown; } | null | undefined): NivelListaConjuro[] {
    return toArray<Record<string, any>>(conjuro?.Nivel_dominio).map((nivel) => ({
        id: toNumber(nivel?.['Id_dominio'] ?? nivel?.['id_dominio']),
        nombre: normalizarTexto(nivel?.['Dominio'] ?? nivel?.['dominio'] ?? ''),
        nivel: toNumber(nivel?.['Nivel'] ?? nivel?.['nivel']),
    }));
}
