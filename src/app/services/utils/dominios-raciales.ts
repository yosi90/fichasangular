import { LanzamientoRaza, ListaLanzamientoRaza } from 'src/app/interfaces/raza';
import { toInt } from 'src/app/services/utils/normalizacion';

/*
 * Los dominios que elige el personaje para su lanzamiento racial (reglas épicas, tandas 8o y 8p; contrato: `EPICOS_FRONT.md`,
 * «Tanda 8o» y «Tanda 8p»). Su raza da las candidatas y cuántos elige (`Lanzamiento.Listas_a_elegir`: el lamasu, dos de
 * cuatro); con `De_la_deidad` (los ángeles, el clangarconte y el ghaele), también los dominios de su deidad, y de todas,
 * solo las que admite su alineamiento (MJ, pág. 32). Los que elige son listas de su lanzamiento racial, como las fijas
 * (`Lanzamiento.Listas`): sus conjuros y su espacio de dominio. La API los comprueba y los guarda
 * (`colecciones.dominiosRaciales`), como `utils/dominios_raciales.py`.
 */

/**
 * Cuántos dominios elige y entre cuáles: la forma común del catálogo (`dominiosAElegirDeLaRaza`) y de la ficha
 * (`lanzamientoRacial.listasAElegir`, que la API da ya con su deidad y su alineamiento).
 */
export interface DominiosAElegir {
    cantidad: number;
    candidatas: ReadonlyArray<{ id: number; nombre: string; deLaDeidad?: boolean; }>;
}

/**
 * Del catálogo: las candidatas de su raza y, si su raza las toma también de su deidad (`De_la_deidad`, tanda 8p), los
 * dominios de su deidad (sin deidad, solo los de la raza); de todas, las que `admite` (su alineamiento). Sin elección, `null`.
 */
export function dominiosAElegirDeLaRaza(
    lanzamiento: LanzamientoRaza | null | undefined,
    dominiosDeSuDeidad: ReadonlyArray<{ Id: number; Nombre: string; }> = [],
    admite: (idDominio: number) => boolean = () => true,
): DominiosAElegir | null {
    const elegir = lanzamiento?.Listas_a_elegir;
    if (!elegir)
        return null;
    const vistas = new Set<number>();
    const candidatas: { id: number; nombre: string; deLaDeidad: boolean; }[] = [];
    const poner = (id: number, nombre: string, deLaDeidad: boolean) => {
        if (id < 1 || vistas.has(id))
            return;
        vistas.add(id);
        if (admite(id))
            candidatas.push({ id, nombre, deLaDeidad });
    };
    elegir.Listas.forEach((l) => poner(toInt(l.Id), `${l.Nombre ?? ''}`.trim(), false));
    if (elegir.De_la_deidad)
        dominiosDeSuDeidad.forEach((d) => poner(toInt(d?.Id), `${d?.Nombre ?? ''}`.trim(), true));
    return { cantidad: Math.max(0, toInt(elegir.Cantidad)), candidatas };
}

/** Los que valen de `ids`: candidatas, sin repetir y hasta su cantidad, con su nombre. Sin elección, ninguno. */
export function dominiosRacialesElegidos(elegir: DominiosAElegir | null | undefined, ids: readonly number[] | null | undefined)
    : { id: number; nombre: string; }[] {
    if (!elegir)
        return [];
    const candidatas = new Map(elegir.candidatas.map((c) => [toInt(c.id), c] as const));
    return [...new Set((ids ?? []).map((id) => toInt(id)))]
        .filter((id) => candidatas.has(id))
        .slice(0, Math.max(0, toInt(elegir.cantidad)))
        .map((id) => ({ id, nombre: candidatas.get(id)!.nombre }));
}

/** Cuántos le faltan por elegir de `ids` (0 si no elige ninguno). */
export function dominiosRacialesQueFaltan(elegir: DominiosAElegir | null | undefined, ids: readonly number[] | null | undefined): number {
    return elegir ? Math.max(0, toInt(elegir.cantidad) - dominiosRacialesElegidos(elegir, ids).length) : 0;
}

/**
 * Las listas de su lanzamiento racial: las fijas de su raza y los dominios que eligió (ya comprobados al elegirlos: pueden
 * ser de su deidad), hasta los que elige su raza.
 */
export function listasDelLanzamientoRacial(lanzamiento: LanzamientoRaza | null | undefined,
    elegidos: ReadonlyArray<{ Id: number; Nombre?: string; }> | null | undefined): ListaLanzamientoRaza[] {
    if (!lanzamiento)
        return [];
    const cantidad = Math.max(0, toInt(lanzamiento.Listas_a_elegir?.Cantidad));
    const suyos = (elegidos ?? []).filter((d) => toInt(d?.Id) > 0).slice(0, cantidad);
    return [...(lanzamiento.Listas ?? []), ...suyos.map((d) => ({ Tipo: 'dominio' as const, Id: toInt(d.Id), Nombre: `${d.Nombre ?? ''}` }))];
}

/**
 * Los dominios que su raza da a la clase de su lanzamiento racial (E2, tanda 8p; MM, pág. 307): si lanza como una clase
 * con dominios (`Clase.Con_dominios`: la androesfinge, el lamasu, los ángeles…) y le da alguno, fijo o elegido, los de esa
 * clase son esos, con sus poderes concedidos; esa clase no elige otros. `null` si su raza no le da dominios.
 */
export function dominiosDeLaRazaParaSuClase(lanzamiento: LanzamientoRaza | null | undefined,
    elegidos: ReadonlyArray<{ Id: number; Nombre?: string; }> | null | undefined): { Id: number; Nombre: string; }[] | null {
    if (!lanzamiento?.Clase?.Con_dominios)
        return null;
    const daDominios = !!lanzamiento.Listas_a_elegir || (lanzamiento.Listas ?? []).some((l) => l.Tipo === 'dominio');
    if (!daDominios)
        return null;
    return listasDelLanzamientoRacial(lanzamiento, elegidos)
        .filter((l) => l.Tipo === 'dominio' && toInt(l.Id) > 0)
        .map((l) => ({ Id: toInt(l.Id), Nombre: `${l.Nombre ?? ''}`.trim() }));
}

/** «Elige 2 dominios entre Bien, Curación, Ley y Saber.» (el detalle de la raza); sin candidatas, `null`. */
export function textoDominiosAElegir(lanzamiento: LanzamientoRaza | null | undefined): string | null {
    const elegir = lanzamiento?.Listas_a_elegir;
    if (!elegir)
        return null;
    const nombres = elegir.Listas.map((l) => `${l.Nombre ?? ''}`.trim()).filter((n) => n.length > 0);
    const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres.join('');
    const cuantos = toInt(elegir.Cantidad) === 1 ? 'un dominio' : `${toInt(elegir.Cantidad)} dominios`;
    return elegir.De_la_deidad
        ? `Elige ${cuantos} entre ${lista} o los de su deidad.`
        : `Elige ${cuantos} entre ${lista}.`;
}
