import {
    ConjurosHabituales, LanzamientoCriatura, LanzamientoRaza, ListaLanzamientoRaza, ListasAElegirRaza,
} from 'src/app/interfaces/raza';
import { idNombre, idNombres, toArray, toInt, toNumber, toText } from './normalizacion';

// La lectura de `Lanzamiento`, con qué clase lanza conjuros una criatura sin tener niveles de ella: la misma forma en la
// raza y en el monstruo (catalogos.md, «El lanzamiento de un monstruo»).

/**
 * Las listas que se lanzan además con la clase del lanzamiento racial (`Lanzamiento.Listas` de la raza y `listas` del
 * `lanzamientoRacial` de la ficha, con la misma forma): `clase` o `dominio`, su id y su nombre.
 */
export function normalizarListasLanzamiento(raw: any): ListaLanzamientoRaza[] {
    return toArray(raw)
        .map((lista: any) => ({
            Tipo: (toText(lista?.Tipo).trim().toLowerCase() === 'dominio' ? 'dominio' : 'clase') as ListaLanzamientoRaza['Tipo'],
            Id: toNumber(lista?.Id),
            Nombre: toText(lista?.Nombre).trim(),
            ...(lista?.Habitual === true ? { Habitual: true } : {}),
        }))
        .filter((lista) => lista.Id > 0 || lista.Nombre.length > 0);
}

/** `Lanzamiento.Listas_a_elegir` (tandas 8o y 8p), o `null` sin cantidad o sin candidatas. */
function listasAElegir(raw: any): ListasAElegirRaza | null {
    const cantidad = toNumber(raw?.Cantidad);
    const listas = normalizarListasLanzamiento(raw?.Listas);
    return cantidad >= 1 && listas.length > 0 ? { Cantidad: cantidad, Listas: listas, De_la_deidad: raw?.De_la_deidad === true } : null;
}

function conjurosHabituales(raw: any): ConjurosHabituales | null {
    const conjuros = toArray(raw?.Conjuros)
        .map((conjuro: any) => ({
            Id: toInt(conjuro?.Id),
            Nombre: toText(conjuro?.Nombre).trim(),
            Nivel: toInt(conjuro?.Nivel),
            Veces: toInt(conjuro?.Veces),
            De_dominio: conjuro?.De_dominio === true,
        }))
        .filter((conjuro) => conjuro.Id > 0);
    return conjuros.length > 0 ? { Tipo: raw?.Tipo === 'conocidos' ? 'conocidos' : 'preparados', Conjuros: conjuros } : null;
}

function lanzamientoDeUnaClase(raw: any): LanzamientoCriatura | null {
    const clase = idNombre(raw?.Clase, { filtro: 'conIdONombre' });
    if (!clase)
        return null;
    return {
        Clase: { ...clase, Con_dominios: raw?.Clase?.Con_dominios === true },
        Nivel: toNumber(raw?.Nivel),
        Listas: normalizarListasLanzamiento(raw?.Listas),
        Listas_a_elegir: listasAElegir(raw?.Listas_a_elegir),
        Caracteristica_cd: idNombre(raw?.Caracteristica_cd),
        Componentes_innecesarios: idNombres(raw?.Componentes_innecesarios),
        Descriptores_vetados: idNombres(raw?.Descriptores_vetados),
        Poderes_de_dominio: raw?.Poderes_de_dominio === true,
        Conjuros_habituales: conjurosHabituales(raw?.Conjuros_habituales),
    };
}

/** `Lanzamiento` de la raza o del monstruo, o `null` si no lanza con ninguna clase. */
export function normalizarLanzamiento(raw: any): LanzamientoRaza | null {
    const principal = lanzamientoDeUnaClase(raw);
    if (!principal)
        return null;
    return {
        ...principal,
        Otras_clases: toArray(raw?.Otras_clases).flatMap((otra: any) => {
            const lanzamiento = lanzamientoDeUnaClase(otra);
            return lanzamiento ? [{ ...lanzamiento, Alternativa: otra?.Alternativa === true }] : [];
        }),
    };
}
