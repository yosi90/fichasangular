import { toInt } from 'src/app/services/utils/normalizacion';

/**
 * La tabla por nivel de una clase (`Desglose_niveles[].Dg`, `.Dote` y `.Armadura_natural`, de `clase_niveles` en la API;
 * `docs/publica/endpoints/catalogos.md`, `ClaseNivelDetalle`). Las clases de monstruo (*Libris Mortis*, págs. 35-40, con las
 * reglas de *Especies salvajes*, cap. 3) no dan un DG, sus puntos de habilidad ni una dote cada tres en cada nivel: solo
 * donde lo dice su tabla, que da además la armadura natural **total** a cada nivel (no se suma nivel a nivel; se apila con
 * la de la raza).
 *
 * - Una clase **tiene tabla** cuando sus filas dicen si dan dote (`Dote` `true` o `false`); sin tabla, `Dote` es `null` (o
 *   no viene, como en la caché de la RTDB, que no escribe los `null`) y la clase da lo de siempre: un DG en cada nivel, las
 *   dotes por nivel de personaje y ninguna armadura natural.
 * - El **nivel de personaje** (niveles de clase + DG raciales + DG de plantilla, `dgsTotales` de `nivel-personaje.ts`) no
 *   cambia: cada nivel de una clase de monstruo lo sube, dé DG o no, y con él van los aumentos de característica cada 4,
 *   los rangos máximos y el NEP (*Libris Mortis*, págs. 32 y 35; *Especies salvajes*, págs. 25, 27 y 28; dictamen del
 *   máster de Rol del 2026-11-20).
 * - Los **DG** de una clase con tabla son sus niveles con `Dg` hasta el suyo (un engendro vampírico 8 tiene 4 DG): con
 *   ellos van los PG, los puntos de habilidad, los prerrequisitos de DG y los bonos por DG (la misma cuenta que la API usa
 *   en el dato `dg` de los prerrequisitos de una mutación).
 * - Las **dotes**: en los niveles de una clase con tabla, solo las de sus filas con `Dote`; en los demás, las de siempre
 *   (el 1.º y cada 3 niveles de personaje). Un engendro vampírico 8 / guerrero 1 tiene las del 1.º y el 6.º de su clase y
 *   la del 9.º nivel de personaje (*Especies salvajes*: «después, dotes normalmente»).
 * - Una **clase por pasos** (la progresión racial del drow, el duérgar…; *Complete Psionic*, págs. 144 y 146; *Underdark*,
 *   págs. 220-221) dice en cada fila en qué nivel de personaje se toma (`Nivel_personaje`). Sus niveles **sin DG** suben el
 *   nivel de personaje, el NEP y los PX, pero no cuentan para las dotes por nivel, los aumentos de característica cada 4 ni
 *   los rangos máximos (`esNivelSinAvance`). La misma regla que la API (`niveles_sin_avance`, `utils/clase_niveles.py`).
 *
 * - La clase de una **línea de sangre** (`Linea_de_sangre`; `lineas-de-sangre.ts`) no es por pasos: su `Nivel_personaje` es
 *   el nivel antes del que hay que tener ese nivel. Tampoco cuenta para las dotes ni los aumentos, pero sí para los rangos.
 *
 * Nada va por el nombre ni el id de una clase: todo sale de su tabla.
 */

/** Lo que estas reglas leen de un nivel de una clase. */
export interface FilaTablaClase {
    Nivel?: number | null;
    Dg?: boolean | null;
    Dote?: boolean | null;
    Armadura_natural?: number | null;
    Nivel_personaje?: number | null;
}

/** Lo que estas reglas leen de una clase: sus filas por nivel. */
export interface ClaseConTabla {
    Desglose_niveles?: readonly FilaTablaClase[] | null;
    Linea_de_sangre?: boolean | null;
}

/** Si es la clase de los niveles de una línea de sangre: su `Nivel_personaje` es un plazo, no un paso. */
export function esClaseDeLinea(clase: ClaseConTabla | null | undefined): boolean {
    return clase?.Linea_de_sangre === true;
}

/** Si la clase tiene tabla por nivel (sus filas dicen si dan dote). */
export function tieneTablaPorNivel(clase: ClaseConTabla | null | undefined): boolean {
    return (clase?.Desglose_niveles ?? []).some((fila) => fila?.Dote === true || fila?.Dote === false);
}

/** La fila de la tabla de la clase de ese nivel (con lo que traiga: el ataque base, las salvaciones…), o `null`. */
export function filaDeNivel<F extends FilaTablaClase>(clase: { Desglose_niveles?: readonly F[] | null; } | null | undefined,
    nivel: number): F | null {
    const buscado = toInt(nivel);
    return (clase?.Desglose_niveles ?? []).find((fila) => toInt(fila?.Nivel) === buscado) ?? null;
}

/** Si el nivel de personaje `nivel` da una dote por la regla de siempre (Manual del jugador, cap. 3: el 1.º y cada 3). */
export function daDotePorNivelDePersonaje(nivel: number): boolean {
    const n = toInt(nivel);
    return n === 1 || (n > 0 && n % 3 === 0);
}

/** Si el nivel de personaje `nivel` da un aumento de característica (Manual del jugador, tabla 3-2: cada 4). */
export function daIncrementoPorNivelDePersonaje(nivel: number): boolean {
    const n = toInt(nivel);
    return n > 0 && n % 4 === 0;
}

/** Si ese nivel de la clase da un DG (y sus puntos de habilidad). Sin tabla, siempre. */
export function daDgEnNivel(clase: ClaseConTabla | null | undefined, nivel: number): boolean {
    if (!tieneTablaPorNivel(clase))
        return true;
    return filaDeNivel(clase, nivel)?.Dg !== false;
}

/** Los DG que da la clase hasta ese nivel: sus niveles con DG; sin tabla, su nivel. */
export function dgsDeClase(clase: ClaseConTabla | null | undefined, nivel: number): number {
    const niveles = Math.max(0, toInt(nivel));
    if (!tieneTablaPorNivel(clase))
        return niveles;
    let dgs = 0;
    for (let actual = 1; actual <= niveles; actual++) {
        if (daDgEnNivel(clase, actual))
            dgs++;
    }
    return dgs;
}

/** Si ese nivel de la clase da una dote por su tabla; `null` sin tabla (las de siempre, por nivel de personaje). */
export function doteDeLaTabla(clase: ClaseConTabla | null | undefined, nivel: number): boolean | null {
    if (!tieneTablaPorNivel(clase))
        return null;
    return filaDeNivel(clase, nivel)?.Dote === true;
}

/**
 * La armadura natural que da la clase a ese nivel: el total de su fila (no la suma de las filas); si falta la fila, la de
 * la última que tenga por debajo. Sin tabla, 0.
 */
export function armaduraNaturalDeClase(clase: ClaseConTabla | null | undefined, nivel: number): number {
    const niveles = toInt(nivel);
    if (niveles < 1 || !tieneTablaPorNivel(clase))
        return 0;
    const fila = (clase?.Desglose_niveles ?? [])
        .filter((item) => toInt(item?.Nivel) >= 1 && toInt(item?.Nivel) <= niveles)
        .sort((a, b) => toInt(b?.Nivel) - toInt(a?.Nivel))[0];
    return Math.max(0, toInt(fila?.Armadura_natural));
}

/** Los niveles de personaje en que se toman los niveles de una clase por pasos, en su orden; ninguno si no lo es. */
export function pasosDeClase(clase: ClaseConTabla | null | undefined): number[] {
    return esClaseDeLinea(clase) ? [] : nivelesDePersonajeDeLaTabla(clase);
}

/** Los niveles antes de los que hay que tener los de una clase de línea de sangre, en su orden; ninguno si no lo es. */
export function plazosDeClase(clase: ClaseConTabla | null | undefined): number[] {
    return esClaseDeLinea(clase) ? nivelesDePersonajeDeLaTabla(clase) : [];
}

function nivelesDePersonajeDeLaTabla(clase: ClaseConTabla | null | undefined): number[] {
    return [...(clase?.Desglose_niveles ?? [])]
        .filter((fila) => toInt(fila?.Nivel_personaje) > 0)
        .sort((a, b) => toInt(a?.Nivel) - toInt(b?.Nivel))
        .map((fila) => toInt(fila.Nivel_personaje));
}

/** Si la clase es una progresión racial por pasos (sus filas dicen en qué nivel de personaje se toman). */
export function esClasePorPasos(clase: ClaseConTabla | null | undefined): boolean {
    return pasosDeClase(clase).length > 0;
}

/**
 * Si es una clase por pasos o de línea de sangre sin ningún DG: su dado de golpe y sus puntos de habilidad no se usan (los campos son
 * obligatorios en los datos) y no se enseñan.
 */
export function esPorPasosSinDg(clase: ClaseConTabla | null | undefined): boolean {
    return (esClasePorPasos(clase) || esClaseDeLinea(clase)) && (clase?.Desglose_niveles ?? []).every((fila) => fila?.Dg === false);
}

/** Cuántos niveles de una clase por pasos le tocan a quien tiene `nivelesDeClase` niveles de clase en total. */
export function pasosQueTocan(clase: ClaseConTabla | null | undefined, nivelesDeClase: number): number {
    return pasosDeClase(clase).filter((paso) => paso <= toInt(nivelesDeClase)).length;
}

/**
 * Si ese nivel de la clase no cuenta para las dotes ni los aumentos: el de una clase por pasos sin DG (que tampoco cuenta
 * para los rangos máximos) o el de una línea de sangre (que sí).
 */
export function esNivelSinAvance(clase: ClaseConTabla | null | undefined, nivel: number): boolean {
    return toInt(filaDeNivel(clase, nivel)?.Nivel_personaje) > 0 && !daDgEnNivel(clase, nivel);
}

/** Los niveles de esas clases que no cuentan para las dotes ni los aumentos (`esNivelSinAvance`). */
export function nivelesSinAvance(clases: readonly ClaseConNivel[] | null | undefined): number {
    return (clases ?? []).reduce((total, { clase, nivel }) => total + (clase?.Desglose_niveles ?? [])
        .filter((fila) => toInt(fila?.Nivel) >= 1 && toInt(fila?.Nivel) <= toInt(nivel) && esNivelSinAvance(clase, toInt(fila?.Nivel))).length, 0);
}

/** Una clase del personaje y su nivel, en el orden en que la cogió (la clase de monstruo, la primera). */
export interface ClaseConNivel {
    clase: ClaseConTabla | null | undefined;
    nivel: number;
}

export interface EntradaHitosDotes {
    /** Los DG raciales que cuentan (`dgsRacialesQueCuentan`): sus dotes las da la raza (`Dgs_adicionales.Dotes_extra`). */
    dgsRaza: number;
    /** Los DG de plantilla (los del animal de un licántropo). */
    dgsPlantillas: number;
    clases: readonly ClaseConNivel[];
}

/**
 * Los niveles de personaje que dan una dote de la progresión (Manual del jugador, cap. 3: el 1.º y cada 3), sin las de los
 * DG raciales, que da la raza. Los niveles se cuentan en orden: los DG raciales, los de plantilla y después las clases, en
 * el orden en que se cogieron (los de una clase por pasos, en su nivel de personaje). Un nivel de una clase con tabla da dote
 * si su fila lo dice, y no por ser el 1.º, el 3.º…; uno sin avance (`esNivelSinAvance`) no sube la cuenta.
 * Sin clases con tabla, es la regla de siempre: los hitos 1, 3, 6, 9… por encima de los DG raciales.
 */
export function hitosDotesProgresion(entrada: EntradaHitosDotes): number[] {
    const hitos: number[] = [];
    let nivelPersonaje = Math.max(0, toInt(entrada.dgsRaza));
    const porNivelDePersonaje = (nivel: number) => {
        if (daDotePorNivelDePersonaje(nivel))
            hitos.push(nivel);
    };
    for (let dg = 0; dg < Math.max(0, toInt(entrada.dgsPlantillas)); dg++)
        porNivelDePersonaje(++nivelPersonaje);
    nivelesConLosPasosEnSuSitio(entrada.clases).forEach(({ clase, nivel }) => {
        if (!esNivelSinAvance(clase, nivel))
            nivelPersonaje++;
        const deLaTabla = doteDeLaTabla(clase, nivel);
        if (deLaTabla === null)
            porNivelDePersonaje(nivelPersonaje);
        else if (deLaTabla)
            hitos.push(nivelPersonaje);
    });
    return hitos;
}

/** Los niveles de las clases, uno a uno: los de cada clase seguidos y los de una clase por pasos, en su nivel de personaje. */
function nivelesConLosPasosEnSuSitio(clases: readonly ClaseConNivel[] | null | undefined): ClaseConNivel[] {
    const deUnaEnUna = ({ clase, nivel }: ClaseConNivel): ClaseConNivel[] =>
        Array.from({ length: Math.max(0, toInt(nivel)) }, (_, i) => ({ clase, nivel: i + 1 }));
    const niveles = (clases ?? []).filter(({ clase }) => !esClasePorPasos(clase)).flatMap(deUnaEnUna);
    (clases ?? []).filter(({ clase }) => esClasePorPasos(clase)).forEach((porPasos) => {
        const pasos = pasosDeClase(porPasos.clase);
        deUnaEnUna(porPasos).forEach((paso, i) => niveles.splice(pasos[i] ? pasos[i] - 1 : niveles.length, 0, paso));
    });
    return niveles;
}

/** Lo que leen de un nivel las reglas del aumento de lanzador que pide una aptitud. */
interface NivelConAumentos<A> {
    Aumentos_clase_lanzadora?: readonly A[] | null;
    Especiales?: readonly { Id_interno?: number | null; Especial?: unknown; }[] | null;
}

/**
 * Los aumentos de lanzador del nivel que pide la aptitud con ese `Id_interno` (`Id_especial_requerido`; tanda 10: los
 * siervos de Orcus y de Demogorgon, dote adicional o +1 nivel de lanzador). Sin `Id_interno`, ninguno.
 */
export function aumentosQuePideLaAptitud<A extends { Id_especial_requerido?: number | null; }>(
    nivel: NivelConAumentos<A> | null | undefined, idInterno: number | null | undefined): A[] {
    const id = toInt(idInterno);
    return id > 0 ? (nivel?.Aumentos_clase_lanzadora ?? []).filter((a) => toInt(a?.Id_especial_requerido) === id) : [];
}

/** El nombre de la aptitud del nivel que pide el aumento (`Id_especial_requerido`), o `null` si no pide ninguna. */
export function aptitudQuePideElAumento(nivel: NivelConAumentos<unknown> | null | undefined,
    aumento: { Id_especial_requerido?: number | null; } | null | undefined): string | null {
    const requerido = toInt(aumento?.Id_especial_requerido);
    if (requerido <= 0)
        return null;
    const aptitud = (nivel?.Especiales ?? []).find((e) => toInt(e?.Id_interno) === requerido);
    const nombre = `${(aptitud?.Especial as { Nombre?: string; } | undefined)?.Nombre ?? ''}`.trim();
    return nombre || null;
}
