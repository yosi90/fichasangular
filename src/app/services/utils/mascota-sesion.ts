import { Clase } from 'src/app/interfaces/clase';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { CausaMascotaPerdida, CosteDeLaMascota, MascotaPerdida, SalvacionMascota, TipoDeMascota } from 'src/app/interfaces/sesiones';
import { TEXTOS_COMPANERO } from './companero-reglas';
import { tirarDado } from './dados';
import { TEXTOS_FAMILIAR } from './familiar-reglas';
import { columnaDeLaMascota, FuenteMascota, fuentesMascota } from './mascota-cupos';
import { TEXTOS_MONTURA } from './montura-reglas';
import { toInt } from './normalizacion';
import { totalesPersonaje } from './personaje-totales';

/*
 * La mascota fuera del reciclaje (contrato: `personajes.md`, «La mascota fuera del reciclaje»; dictamen del máster de Rol del
 * 2026-11-22, en el roadmap): perderla (el compañero se libera o muere; el familiar muere o se abandona), obtener otra y
 * devolverle la vida, como eventos de la sesión abierta. Rol no cuenta el tiempo ni tira la salvación: lo confirma quien
 * apunta. Lo que cuesta lo calcula la API (`mascotas` de la sesión, `utils/mascota_perdida.coste`): la web no repite la regla.
 */

/** Los textos de cada mascota en la web: su nombre (el de la creación, `TEXTOS_COMPANERO` y `TEXTOS_FAMILIAR`), con artículo y
 * en mayúscula, y la acción de obtener otra (el compañero se llama; el familiar se obtiene). */
export interface TextosMascotaEnLaSesion {
    que: string;
    queConArticulo: string;
    etiqueta: string;
    obtener: string;
    /** El botón de perderla, delante de su nombre: «Liberar o perder a» (el compañero y la montura), «Abandonar o perder a». */
    perder: string;
    /** Si se dice en femenino (la montura): «la montura», «a otra», «Liberarla». */
    femenino?: boolean;
}

function textosDe(que: string, obtener: string, perder: string, femenino = false): TextosMascotaEnLaSesion {
    return { que, queConArticulo: `${femenino ? 'la' : 'el'} ${que}`, etiqueta: que.charAt(0).toUpperCase() + que.slice(1), obtener,
        perder, ...(femenino ? { femenino } : {}) };
}

export const TEXTOS_MASCOTA: Record<TipoDeMascota, TextosMascotaEnLaSesion> = {
    companero: textosDe(TEXTOS_COMPANERO.mascota, `Llamar a un ${TEXTOS_COMPANERO.mascota}`, 'Liberar o perder a'),
    familiar: textosDe(TEXTOS_FAMILIAR.mascota, `Obtener un ${TEXTOS_FAMILIAR.mascota}`, 'Abandonar o perder a'),
    // El paladín llama a su montura (MJ pág. 55); el siervo infernal también se llama (GDM pág. 190).
    montura: textosDe(TEXTOS_MONTURA.mascota, `Llamar a una ${TEXTOS_MONTURA.mascota}`, 'Liberar o perder a', true),
};

/**
 * Las causas de perder cada mascota, con su texto (MJ pág. 35: se libera al compañero; pág. 45: se abandona al familiar;
 * pág. 55: la montura se libera o muere).
 */
export const CAUSAS_DE_PERDER: Record<TipoDeMascota, ReadonlyArray<{ valor: CausaMascotaPerdida; nombre: string; }>> = {
    companero: [{ valor: 'liberacion', nombre: 'Liberarlo' }, { valor: 'muerte', nombre: 'Murió' }],
    familiar: [{ valor: 'abandono', nombre: 'Abandonarlo' }, { valor: 'muerte', nombre: 'Murió' }],
    montura: [{ valor: 'liberacion', nombre: 'Liberarla' }, { valor: 'muerte', nombre: 'Murió' }],
};

/**
 * La mascota de la ficha de ese tipo (activa o inactiva: las dos ocupan el hueco), o `null`. La montura de la ficha llega con
 * la forma del alta (`Montura`): su nombre y si está inactiva.
 */
export function mascotaDeLaFicha(pj: Personaje | null | undefined, mascota: TipoDeMascota)
    : CompaneroMonstruoDetalle | FamiliarMonstruoDetalle | { Nombre: string; Inactiva?: boolean; } | null {
    if (mascota === 'montura')
        return pj?.Montura ? { Nombre: pj.Montura.nombre, ...(pj.Montura.inactiva ? { Inactiva: true } : {}) } : null;
    return (mascota === 'companero' ? pj?.Companeros?.[0] : pj?.Familiares?.[0]) ?? null;
}

/** El nombre de la mascota de la ficha de ese tipo («Ceniza»; sin él, «el familiar»). */
export function nombrePropioDeLaMascota(pj: Personaje | null | undefined, mascota: TipoDeMascota): string {
    return `${mascotaDeLaFicha(pj, mascota)?.Nombre ?? ''}`.trim() || TEXTOS_MASCOTA[mascota].queConArticulo;
}

/** Las clases del personaje que le dan esa mascota ahora (sin las de una ex clase que perdió la aptitud). */
export function fuentesDeLaMascota(pj: Personaje | null | undefined, clases: Clase[], mascota: TipoDeMascota): FuenteMascota[] {
    return pj ? fuentesMascota(pj, clases, columnaDeLaMascota(mascota)) : [];
}

/** Su coste de la sesión: el de la API (`mascotas` de `GET …/sesiones/{numero}`, ya calculado), o `null` si no le da ninguna. */
export function costeDeLaMascota(mascotas: readonly CosteDeLaMascota[] | null | undefined, mascota: TipoDeMascota): CosteDeLaMascota | null {
    return (mascotas ?? []).find((m) => m.mascota === mascota) ?? null;
}

/** Los PX que le quedan con esa salvación (sin salvación, los de ahora) y si con ellos baja de nivel, de la API. */
export function pxTrasLaSalvacion(coste: CosteDeLaMascota | null, pxAhora: number, salvacion: SalvacionMascota | null): { px: number; baja: boolean; } {
    if (!coste || !salvacion)
        return { px: toInt(pxAhora), baja: false };
    return salvacion === 'superada'
        ? { px: coste.pxSiSupera, baja: coste.bajaSiSupera }
        : { px: coste.pxSiFalla, baja: coste.bajaSiFalla };
}

/** Su Fortaleza total, para la ayuda de «Tirar» (d20 + Fortaleza). */
export function fortalezaDelPersonaje(pj: Personaje | null | undefined): number {
    return toInt(totalesPersonaje(pj)?.salvaciones?.fortaleza?.total);
}

/** La tirada de ayuda: d20 (`tirarDado`, el de la pestaña «Dados») + su Fortaleza contra la CD (la apunta quien juega: Rol no la tira por él). */
export function tirarFortaleza(fortaleza: number, cd: number, d20: number = tirarDado(20)): { d20: number; total: number; salvacion: SalvacionMascota; } {
    const total = toInt(d20) + toInt(fortaleza);
    return { d20: toInt(d20), total, salvacion: total >= toInt(cd) ? 'superada' : 'fallada' };
}

/** Si puede obtener esa mascota ahora: el hueco vacío y alguna clase que se la dé con nivel efectivo de 1 o más. */
export function puedeObtenerLaMascota(pj: Personaje | null | undefined, clases: Clase[], mascota: TipoDeMascota): boolean {
    if (!pj || mascotaDeLaFicha(pj, mascota))
        return false;
    let fuentes = fuentesDeLaMascota(pj, clases, mascota);
    // La montura: solo la dan las que no la mejoran solo (el emisario divino), si alguna la da por sí sola (no `Solo_suma`).
    if (mascota === 'montura')
        fuentes = fuentes.some((f) => !f.datos?.Solo_mejora && !f.datos?.Solo_suma) ? fuentes.filter((f) => !f.datos?.Solo_mejora) : [];
    return fuentes.reduce((total, fuente) => total + Math.max(0, toInt(fuente.aporta)), 0) > 0;
}

/** La pérdida vigente de esa mascota (`mascotasPerdidas`), o `null`. */
export function perdidaDeLaMascota(perdidas: readonly MascotaPerdida[] | null | undefined, mascota: TipoDeMascota): MascotaPerdida | null {
    return (perdidas ?? []).find((p) => p.mascota === mascota) ?? null;
}

/**
 * La ficha de la subida sin una mascota que no tenía (`antes`): la mascota nueva se obtiene después con `mascota_obtenida`
 * (la API rechaza la subida que la trae: `400 subida_cambio_no_permitido`; hallazgo 1 del máster).
 */
export function sinMascotaNueva(ficha: PersonajeCreateRequestDto, antes: PersonajeCreateRequestDto): PersonajeCreateRequestDto {
    const { companero, familiar, montura, ...resto } = ficha;
    return {
        ...resto,
        ...(companero && antes.companero ? { companero } : {}),
        ...(familiar && antes.familiar ? { familiar } : {}),
        ...(montura && antes.montura ? { montura } : {}),
    } as PersonajeCreateRequestDto;
}
