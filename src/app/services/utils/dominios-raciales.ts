import { LanzamientoRaza, ListaLanzamientoRaza } from 'src/app/interfaces/raza';
import { toInt } from 'src/app/services/utils/normalizacion';

/*
 * Los dominios que elige el personaje para su lanzamiento racial (reglas épicas, tanda 8o; contrato: `EPICOS_FRONT.md`,
 * «Tanda 8o»). Su raza da las candidatas y cuántos elige (`Lanzamiento.Listas_a_elegir`: el lamasu, dos de cuatro); los
 * que elige son listas de su lanzamiento racial, como las fijas (`Lanzamiento.Listas`): sus conjuros y su espacio de
 * dominio. La API los comprueba y los guarda (`colecciones.dominiosRaciales`), como `utils/dominios_raciales.py`.
 */

/** Los que valen de `ids`: candidatas de su raza, sin repetir y hasta su cantidad, con su nombre. Sin candidatas, ninguno. */
export function dominiosRacialesElegidos(lanzamiento: LanzamientoRaza | null | undefined, ids: readonly number[] | null | undefined)
    : { Id: number; Nombre: string; }[] {
    const elegir = lanzamiento?.Listas_a_elegir;
    if (!elegir)
        return [];
    const candidatas = new Map(elegir.Listas.map((l) => [toInt(l.Id), l] as const));
    return [...new Set((ids ?? []).map((id) => toInt(id)))]
        .filter((id) => candidatas.has(id))
        .slice(0, Math.max(0, toInt(elegir.Cantidad)))
        .map((id) => ({ Id: id, Nombre: candidatas.get(id)!.Nombre }));
}

/** Las listas de su lanzamiento racial: las fijas de su raza y los dominios que eligió entre sus candidatas. */
export function listasDelLanzamientoRacial(lanzamiento: LanzamientoRaza | null | undefined,
    elegidos: ReadonlyArray<{ Id: number; }> | null | undefined): ListaLanzamientoRaza[] {
    if (!lanzamiento)
        return [];
    const suyos = dominiosRacialesElegidos(lanzamiento, (elegidos ?? []).map((d) => toInt(d?.Id)));
    return [...(lanzamiento.Listas ?? []), ...suyos.map((d) => ({ Tipo: 'dominio' as const, Id: d.Id, Nombre: d.Nombre }))];
}

/** Cuántos le faltan por elegir (0 si su raza no elige ninguno). */
export function dominiosRacialesQueFaltan(lanzamiento: LanzamientoRaza | null | undefined,
    elegidos: ReadonlyArray<{ Id: number; }> | null | undefined): number {
    const cantidad = toInt(lanzamiento?.Listas_a_elegir?.Cantidad);
    return Math.max(0, cantidad - dominiosRacialesElegidos(lanzamiento, (elegidos ?? []).map((d) => toInt(d?.Id))).length);
}

/** «Elige 2 dominios entre Bien, Curación, Ley y Saber.» (el detalle de la raza); sin candidatas, `null`. */
export function textoDominiosAElegir(lanzamiento: LanzamientoRaza | null | undefined): string | null {
    const elegir = lanzamiento?.Listas_a_elegir;
    if (!elegir)
        return null;
    const nombres = elegir.Listas.map((l) => `${l.Nombre ?? ''}`.trim()).filter((n) => n.length > 0);
    const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres.join('');
    const cuantos = toInt(elegir.Cantidad) === 1 ? 'un dominio' : `${toInt(elegir.Cantidad)} dominios`;
    return `Elige ${cuantos} entre ${lista}.`;
}
