import { Personaje } from 'src/app/interfaces/personaje';
import { ClaseConTabla, nivelesSinAvance } from 'src/app/services/utils/clase-niveles';
import { nivelesDeLinea } from 'src/app/services/utils/lineas-de-sangre';
import { toInt } from 'src/app/services/utils/normalizacion';

/**
 * Los DG totales y el nivel efectivo de personaje (NEP), una sola regla para la creación (la misma que la API,
 * `utils/nivel_efectivo.py`, y la ficha guardada, `nivelEfectivo`).
 *
 * - DG totales = niveles de clase + DG raciales de la raza + DG que añade cada plantilla. Los de una plantilla son los
 *   del animal base de un licántropo (`Licantronia_dg.Multiplicador`); una plantilla que actualiza los DG de la criatura
 *   (`Actualiza_dg`: liche, vampiro, fantasma) no añade ninguno.
 * - NEP = DG totales + ajuste de nivel de la raza, de cada plantilla y de cada subtipo (Guía del DM, cap. 6; Manual de
 *   monstruos: los PX de un personaje de raza monstruosa son los mínimos de su NEP).
 * - El primer DG del personaje: el primer DG racial si la raza tiene DG raciales; si no, su primer nivel de clase. Los DG
 *   de plantilla nunca son el primero (Manual de monstruos, «Licántropo»: el animal nunca es su primer DG).
 * - Una raza con 1 DG racial o menos lo cambia por su primer nivel de clase (Guía del DM, pág. 172; Manual de monstruos,
 *   «Monstruos y niveles de clase»): con algún nivel de clase, ese DG no cuenta en nada (PG, ataque base, salvaciones,
 *   habilidades, dotes, DG totales ni NEP). `dgsRacialesQueCuentan` es la regla; la API usa la misma
 *   (`dgs_raciales_que_cuentan`, `utils/nivel_efectivo.py`).
 */

/**
 * Los DG raciales que cuentan: con 1 DG racial o menos y algún nivel de clase, ninguno, porque el primer nivel de clase
 * ocupa su lugar (Guía del DM, pág. 172). Sin niveles de clase, los de la raza.
 */
export function dgsRacialesQueCuentan(dgsRaciales: number, nivelesClase: number): number {
    const dgs = Math.max(0, toInt(dgsRaciales));
    return dgs <= 1 && toInt(nivelesClase) > 0 ? 0 : dgs;
}

/**
 * Si la raza tiene un DG racial que su primer nivel de clase cambiaría (1 DG o menos, pero alguno): hasta saber si el
 * personaje termina sin clases, las habilidades y la dote de ese DG esperan.
 */
export function dgRacialSustituible(dgsRaciales: number): boolean {
    return toInt(dgsRaciales) > 0 && dgsRacialesQueCuentan(dgsRaciales, 1) === 0;
}

export interface PlantillaConDg {
    Actualiza_dg?: boolean | null;
    Licantronia_dg?: { Multiplicador?: number | null; } | null;
    Ajuste_nivel?: number | null;
}

export interface PartesNivelPersonaje {
    nivelesClase: number;
    dgsRaza: number;
    dgsPlantillas: number;
    ajusteRaza: number;
    ajustePlantillas: number;
    ajusteSubtipos: number;
    /**
     * Un PNJ avanzado por DG (fase 5, tanda 5b): los DG de su raza antes de avanzar. Los aumentos ya alcanzados se cuentan
     * desde ellos, porque los de los DG añadidos sí le tocan (*Manual de monstruos*, pág. 291). Sin avance, `dgsRaza`.
     */
    dgsRazaBase?: number | null;
    /** De sus niveles de clase, los que no cuentan para los aumentos ni las dotes (`nivelesSinAvance`). */
    nivelesSinAvance?: number;
    /** De esos, los de su línea de sangre: sí cuentan para los rangos máximos. */
    nivelesDeLinea?: number;
}

/** Los DG que añade una plantilla (los del animal base de un licántropo), o 0 si actualiza los DG de la criatura. */
export function dgsDePlantilla(plantilla: PlantillaConDg | null | undefined): number {
    if (!plantilla || plantilla.Actualiza_dg)
        return 0;
    return Math.max(0, toInt(plantilla.Licantronia_dg?.Multiplicador));
}

export function dgsDePlantillas(plantillas: readonly (PlantillaConDg | null | undefined)[] | null | undefined): number {
    return (plantillas ?? []).reduce((acc, plantilla) => acc + dgsDePlantilla(plantilla), 0);
}

export function ajusteDePlantillas(plantillas: readonly (PlantillaConDg | null | undefined)[] | null | undefined): number {
    return (plantillas ?? []).reduce((acc, plantilla) => acc + toInt(plantilla?.Ajuste_nivel), 0);
}

/** Niveles de clase + DG raciales + DG de plantilla: su nivel de personaje. */
export function dgsTotales(partes: PartesNivelPersonaje): number {
    return Math.max(0, toInt(partes.nivelesClase) + Math.max(0, toInt(partes.dgsRaza)) + Math.max(0, toInt(partes.dgsPlantillas)));
}

/**
 * El nivel con el que van las dotes por nivel y los aumentos de característica: los DG totales sin los niveles de una
 * progresión racial por pasos que no dan DG (*Complete Psionic*, págs. 144 y 146) ni los de su línea de sangre (*Arcanos
 * desenterrados*, pág. 19).
 */
export function nivelDeProgresion(partes: PartesNivelPersonaje): number {
    return Math.max(0, dgsTotales(partes) - Math.max(0, toInt(partes.nivelesSinAvance)));
}

/** El nivel de los rangos máximos: el de `nivelDeProgresion` y los de su línea de sangre (*Arcanos desenterrados*, pág. 19). */
export function nivelDeRangos(partes: PartesNivelPersonaje): number {
    return nivelDeProgresion(partes) + Math.max(0, toInt(partes.nivelesDeLinea));
}

/** Su nivel de personaje sin los niveles de su línea de sangre: el de la medida `nivel` de la progresión de un rasgo. */
export function nivelSinLinea(partes: PartesNivelPersonaje): number {
    return Math.max(0, dgsTotales(partes) - Math.max(0, toInt(partes.nivelesDeLinea)));
}

/** El `nivelDeRangos` de una ficha guardada. */
export function nivelDeRangosDeLaFicha(pj: Pick<Personaje, 'Nivel_personaje' | 'desgloseClases'> | null | undefined,
    claseDe: (entrada: Personaje['desgloseClases'][number]) => ClaseConTabla | null | undefined): number {
    return nivelDeProgresionDeLaFicha(pj, claseDe)
        + nivelesDeLinea((pj?.desgloseClases ?? []).map((entrada) => ({ clase: claseDe(entrada), nivel: toInt(entrada?.Nivel) })));
}

/** El `nivelDeProgresion` de una ficha guardada: su nivel de personaje sin sus niveles sin avance. */
export function nivelDeProgresionDeLaFicha(pj: Pick<Personaje, 'Nivel_personaje' | 'desgloseClases'> | null | undefined,
    claseDe: (entrada: Personaje['desgloseClases'][number]) => ClaseConTabla | null | undefined): number {
    const sinAvance = nivelesSinAvance((pj?.desgloseClases ?? []).map((entrada) => ({ clase: claseDe(entrada), nivel: toInt(entrada?.Nivel) })));
    return Math.max(0, toInt(pj?.Nivel_personaje) - sinAvance);
}

/**
 * Los aumentos de característica de la progresión (+1 cada 4 DG totales) que le tocan al personaje: los de sus DG totales
 * menos los que ya alcanzó con sus DG raciales, que ya están en las puntuaciones de la raza (*Manual de monstruos*,
 * pág. 290: «no obtienen incrementos… por los niveles "ya alcanzados" con sus DG raciales»). El ogro (4 DG) no gana
 * ninguno al crearlo; con guerrero 4 (8 DG), uno. Vale también para las razas por edades, cuyas tablas lo incluyen todo.
 * Un PNJ avanzado por DG cuenta desde los DG de su raza sin avanzar (`dgsRazaBase`): la gárgola (4 DG) a 12 DG, dos. Los
 * niveles sin avance de una progresión racial por pasos no cuentan (`nivelDeProgresion`).
 */
export function aumentosCaracteristicaPorProgresion(partes: PartesNivelPersonaje): number {
    const dgsYaEnLaRaza = toInt(partes.dgsRazaBase) > 0 ? toInt(partes.dgsRazaBase) : toInt(partes.dgsRaza);
    const yaAlcanzados = Math.floor(Math.max(0, dgsYaEnLaRaza) / 4);
    return Math.max(0, Math.floor(nivelDeProgresion(partes) / 4) - yaAlcanzados);
}

/** DG totales + ajuste de nivel de la raza, de las plantillas y de los subtipos. */
export function nivelEfectivoPersonaje(partes: PartesNivelPersonaje): number {
    return Math.max(0, dgsTotales(partes) + toInt(partes.ajusteRaza) + toInt(partes.ajustePlantillas) + toInt(partes.ajusteSubtipos));
}

/**
 * El menor NEP con el que puede terminar el personaje, con `dgsRaza` los DG de su raza sin descontar: el de ahora y, si
 * no puede quedarse sin clases (`sinClases`) y no tiene ninguna, con su primer nivel de clase.
 */
export function nepMinimo(partes: PartesNivelPersonaje, sinClases: boolean): number {
    const nivelesClase = sinClases ? toInt(partes.nivelesClase) : Math.max(1, toInt(partes.nivelesClase));
    return nivelEfectivoPersonaje({ ...partes, nivelesClase, dgsRaza: dgsRacialesQueCuentan(partes.dgsRaza, nivelesClase) });
}

/** El primer DG del personaje es racial: la raza tiene DG raciales (los de plantilla no cuentan). */
export function primerDgEsRacial(partes: Pick<PartesNivelPersonaje, 'dgsRaza'>): boolean {
    return toInt(partes.dgsRaza) > 0;
}
