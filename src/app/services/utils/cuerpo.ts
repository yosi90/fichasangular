import { Id_nombre } from 'src/app/interfaces/genericas';
import { Raza } from 'src/app/interfaces/raza';
import { AjusteDelCuerpo, CuerpoAparte } from 'src/app/interfaces/simplificaciones/personaje-simple';
import { RazaSimple } from 'src/app/interfaces/simplificaciones/raza-simple';
import { CARACTERISTICAS_MENTALES } from './edad-personaje';
import { toInt, toNullableText, toText } from './normalizacion';

/*
 * El cuerpo de un personaje cuando no es el de su raza (*Reencarnar*, *Manual del jugador*, págs. 281-282). `Raza` es siempre
 * la de origen: de ella salen sus DG, sus dotes, sus puntos de habilidad, sus idiomas, sus clases predilectas y sus
 * características mentales. De `Cuerpo`, su tamaño, sus armas naturales, sus velocidades, sus rasgos, sus edades, sus
 * características físicas y su ajuste de nivel. Quien lee algo físico de la raza lo lee por aquí.
 */

interface ConCuerpo<R> {
    Raza?: R | null;
    RazaBase?: Id_nombre | null;
    Cuerpo?: R | null;
}

const AJUSTES: ReadonlySet<string> = new Set<AjusteDelCuerpo>(['cuerpo', 'origen', 'ninguno']);

/** La raza del cuerpo que tiene: la de su cuerpo aparte o, sin otro, la suya. */
export function razaDelCuerpo<R>(pj: ConCuerpo<R> | null | undefined): R | null {
    return pj?.Cuerpo ?? pj?.Raza ?? null;
}

/** La raza base de la de su cuerpo, si es mutada: un cuerpo aparte no la tiene. */
export function razaBaseDelCuerpo(pj: Pick<ConCuerpo<unknown>, 'RazaBase' | 'Cuerpo'> | null | undefined): Id_nombre | null {
    return pj?.Cuerpo ? null : pj?.RazaBase ?? null;
}

/** «Elfo (cuerpo de orco)»: su raza con su cuerpo, si es otro; sin otro, `raza` tal cual. */
export function razaConCuerpo(raza: string | null | undefined, cuerpo: { Nombre?: string | null; } | null | undefined): string {
    const suya = toText(raza).trim();
    const otro = toText(cuerpo?.Nombre).trim();
    return otro ? `${suya} (cuerpo de ${otro.toLocaleLowerCase('es')})`.trim() : suya;
}

/** Los modificadores raciales que cuentan: los físicos, los del cuerpo; los mentales, los de su raza. */
export function modificadoresRaciales(raza: Pick<RazaSimple, 'Modificadores'> | null | undefined,
    cuerpo: Pick<RazaSimple, 'Modificadores'> | null | undefined): RazaSimple['Modificadores'] | null {
    if (!cuerpo)
        return raza?.Modificadores ?? null;
    const suyos = { ...cuerpo.Modificadores };
    CARACTERISTICAS_MENTALES.forEach((clave) => suyos[clave] = raza?.Modificadores?.[clave] ?? 0);
    return suyos;
}

/** `cuerpo` de la ficha de la API (la forma de `ra`), o `null` si tiene el de su raza. */
export function leerCuerpo(valor: any): CuerpoAparte | null {
    if (toInt(valor?.Id) < 1)
        return null;
    return {
        ...valor,
        Ajuste_de: AJUSTES.has(valor.Ajuste_de) ? valor.Ajuste_de : 'cuerpo',
        Via: valor.Via ? { Clave: toText(valor.Via.Clave).trim(), Nombre: toText(valor.Via.Nombre).trim() } : null,
    };
}

/** El cuerpo de un personaje en los listados (`{ Id, Nombre }`), o `null` si tiene el de su raza. */
export function leerCuerpoDeListado(valor: any): Id_nombre | null {
    const nombre = toNullableText(valor?.Nombre);
    return toInt(valor?.Id) > 0 && nombre ? { Id: toInt(valor.Id), Nombre: nombre } : null;
}

/** La raza del catálogo de su cuerpo con lo que dice su ficha de él (el ajuste de nivel que cuenta y cómo lo consiguió). */
export function cuerpoConSuRaza(deLaFicha: CuerpoAparte, delCatalogo: Raza | null | undefined): CuerpoAparte {
    return { ...deLaFicha, ...(delCatalogo ?? {}), Ajuste_nivel: deLaFicha.Ajuste_nivel, Ajuste_de: deLaFicha.Ajuste_de, Via: deLaFicha.Via };
}
