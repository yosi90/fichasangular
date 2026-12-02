import { SubtipoRef, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { toNumber } from 'src/app/services/utils/normalizacion';

/**
 * Los subtipos que incluye un tipo de criatura (`Incluido_en_tipo` del catálogo de subtipos; C24, dictamen del máster de
 * Rol del 2026-12-02; *Races of the Dragon*, pág. 4): una criatura de ese tipo no tiene el subtipo (quien gana el tipo
 * dragón pierde la sangre dracónica) y cumple lo que lo pide. Salen del dato, no del nombre; la API hace lo mismo
 * (`utils/subtipos_del_tipo.py`).
 */

/** Los subtipos del catálogo que incluye alguno de esos tipos: los que cumple sin tenerlos. */
export function subtiposQueIncluyeElTipo(catalogo: readonly SubtipoResumen[] | null | undefined,
    idsTipos: readonly number[]): SubtipoRef[] {
    const tipos = new Set(idsTipos.map((id) => toNumber(id)).filter((id) => id > 0));
    if (tipos.size < 1)
        return [];
    return (catalogo ?? [])
        .filter((subtipo) => toNumber(subtipo?.Id) > 0 && tipos.has(toNumber(subtipo?.Incluido_en_tipo?.Id)))
        .map((subtipo) => ({ Id: toNumber(subtipo.Id), Nombre: `${subtipo.Nombre ?? ''}`.trim() }));
}

/** `subtipos` sin los que incluye el tipo `idTipo` (la criatura de ese tipo no los tiene). */
export function sinLosQueIncluyeElTipo(subtipos: SubtipoRef[], catalogo: readonly SubtipoResumen[] | null | undefined,
    idTipo: number): SubtipoRef[] {
    const fuera = new Set(subtiposQueIncluyeElTipo(catalogo, [idTipo]).map((subtipo) => subtipo.Id));
    return fuera.size < 1 ? subtipos : subtipos.filter((subtipo) => !fuera.has(toNumber(subtipo?.Id)));
}
