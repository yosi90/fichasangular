import { Clase } from 'src/app/interfaces/clase';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { CausaMascotaPerdida, CosteDeLaMascota, MascotaPerdida, SalvacionMascota, TipoDeMascota } from 'src/app/interfaces/sesiones';
import { TEXTOS_COMPANERO } from './companero-reglas';
import { tirarDado } from './dados';
import { TEXTOS_FAMILIAR } from './familiar-reglas';
import { minusculaInicial } from './formato-registros';
import { columnaDeLaMascota, FuenteMascota, fuentesMascota } from './mascota-cupos';
import { fuentePrincipalDeLaMontura, fuentesQueDanLaMontura, TEXTOS_MONTURA } from './montura-reglas';
import { citaDelManual } from './manual-mapper';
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
    /** Con el artículo indeterminado, en su género: «un compañero animal», «una montura». */
    unQue: string;
    etiqueta: string;
    obtener: string;
    /** El botón de perderla, delante de su nombre: «Liberar o perder a» (el compañero y la montura), «Abandonar o perder a». */
    perder: string;
    /** Si se dice en femenino (la montura): «la montura», «a otra», «Liberarla». */
    femenino?: boolean;
    /**
     * La cita de la aptitud que se la da («(Manual del jugador 1, pág. 55)», `citaDelManual`; tanda 8l): la del manual de su
     * especial en la clase principal. Sin dato, no está.
     */
    cita?: string;
}

/** Los textos de la mascota `que`; `obtener`, el verbo de obtener otra delante de `unQue` («Llamar a», «Obtener»). */
function textosDe(que: string, obtener: string, perder: string, femenino = false): TextosMascotaEnLaSesion {
    const unQue = `${femenino ? 'una' : 'un'} ${que}`;
    return { que, queConArticulo: `${femenino ? 'la' : 'el'} ${que}`, unQue, etiqueta: que.charAt(0).toUpperCase() + que.slice(1),
        obtener: `${obtener} ${unQue}`, perder, ...(femenino ? { femenino } : {}) };
}

export const TEXTOS_MASCOTA: Record<TipoDeMascota, TextosMascotaEnLaSesion> = {
    companero: textosDe(TEXTOS_COMPANERO.mascota, 'Llamar a', 'Liberar o perder a'),
    familiar: textosDe(TEXTOS_FAMILIAR.mascota, 'Obtener', 'Abandonar o perder a'),
    // El paladín llama a su montura (MJ pág. 55); el siervo infernal también se llama (GDM pág. 190).
    montura: textosDe(TEXTOS_MONTURA.mascota, 'Llamar a', 'Liberar o perder a', true),
};

/**
 * Los textos de la mascota con la cita de la aptitud que se la da (tanda 8l: la del manual de su especial; sin él, sin
 * cita), de la fuente principal: la de la montura (`fuentePrincipalDeLaMontura`) o la primera clase que da el compañero o el
 * familiar. La montura, además, con el nombre de su aptitud (`textosConElNombreDeLaMontura`).
 */
export function textosDeLaMascota(mascota: TipoDeMascota, fuentes: readonly FuenteMascota[] | null | undefined): TextosMascotaEnLaSesion {
    const textos = mascota === 'montura' ? textosConElNombreDeLaMontura(fuentes) : TEXTOS_MASCOTA[mascota];
    const conNombre = conNombreDeAptitud(fuentes);
    const principal = mascota === 'montura' ? fuentePrincipalDeLaMontura(conNombre.length > 0 ? conNombre : fuentes) : (fuentes ?? [])[0];
    const cita = citaDelManual(principal?.manualEspecial);
    return cita ? { ...textos, cita } : textos;
}

/** Las fuentes con el nombre de su aptitud. */
function conNombreDeAptitud(fuentes: readonly FuenteMascota[] | null | undefined): FuenteMascota[] {
    return (fuentes ?? []).filter((f) => `${f?.nombreEspecial ?? ''}`.trim().length > 0);
}

/**
 * Los textos de la montura con el nombre de la aptitud que se la da (E3 de la revisión del máster de la 8k): la montura
 * del guardia negro es su «siervo infernal» (GDM, pág. 190), no una montura; la del paladín, su «montura especial». Del
 * dato (`FuenteMascota.nombreEspecial`, el de la primera clase que la da, sin la aclaración entre paréntesis: «Montura
 * especial (jinete escolta)», «montura especial»); sin él, los de siempre (`TEXTOS_MASCOTA`). El compañero y el familiar
 * se llaman siempre así. El género, el de la primera palabra del nombre (en «-a», femenino).
 */
function textosConElNombreDeLaMontura(fuentes: readonly FuenteMascota[] | null | undefined): TextosMascotaEnLaSesion {
    const nombre = `${fuentePrincipalDeLaMontura(conNombreDeAptitud(fuentes))?.nombreEspecial ?? ''}`.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (nombre.length < 1)
        return TEXTOS_MASCOTA.montura;
    const que = minusculaInicial(nombre);
    const femenino = /a$/i.test(que.split(/\s+/)[0]);
    return textosDe(que, 'Llamar a', 'Liberar o perder a', femenino);
}

/** La clase de la que cuenta el nivel efectivo de la montura (la primera que la da, en minúscula: «guardia negro»), o ''. */
export function claseDeLaMontura(fuentes: readonly FuenteMascota[] | null | undefined): string {
    return minusculaInicial(fuentePrincipalDeLaMontura(fuentes)?.nombreClase);
}

/**
 * Las causas de perder cada mascota, con su texto (MJ pág. 35: se libera al compañero; pág. 45: se abandona al familiar;
 * pág. 55: la montura se libera o muere), con el género de sus textos (`textosDeLaMascota`: «Liberarlo», el siervo).
 */
export function causasDePerder(mascota: TipoDeMascota, textos: TextosMascotaEnLaSesion = TEXTOS_MASCOTA[mascota])
    : ReadonlyArray<{ valor: CausaMascotaPerdida; nombre: string; }> {
    const lo = textos.femenino ? 'la' : 'lo';
    return mascota === 'familiar'
        ? [{ valor: 'abandono', nombre: `Abandonar${lo}` }, { valor: 'muerte', nombre: 'Murió' }]
        : [{ valor: 'liberacion', nombre: `Liberar${lo}` }, { valor: 'muerte', nombre: 'Murió' }];
}

export const CAUSAS_DE_PERDER: Record<TipoDeMascota, ReadonlyArray<{ valor: CausaMascotaPerdida; nombre: string; }>> = {
    companero: causasDePerder('companero'),
    familiar: causasDePerder('familiar'),
    montura: causasDePerder('montura'),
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
    const todas = fuentesDeLaMascota(pj, clases, mascota);
    // La montura: solo la dan las que no la mejoran solo (el emisario divino), si alguna la da por sí sola (no `Solo_suma`).
    const fuentes = mascota === 'montura' ? fuentesQueDanLaMontura(todas) : todas;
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
