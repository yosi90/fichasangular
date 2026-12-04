import { Alineamiento, AlineamientoBasicoCatalogItem } from 'src/app/interfaces/alineamiento';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { normalizarTexto, toArray, toBoolean, toInt, toIntOrNull } from 'src/app/services/utils/normalizacion';
import { tieneTextoVisible } from 'src/app/services/utils/texto-visible';

export interface AlineamientoVector {
    ley: number;
    moral: number;
}

export interface AlineamientoEjes {
    ley: number | null;
    moral: number | null;
}

/** Un eje del alineamiento: el de la ley o el moral. */
export type EjeAlineamiento = 'ley' | 'moral';

/** Una actitud (`actitudes`) en un eje: su id y su nombre. */
interface ActitudRegistrada {
    id: number;
    nombre: string;
}

/** Un alineamiento básico (`alineamientos_basicos`) como lo dan sus datos: su id, su nombre, su vector y sus dos actitudes. */
interface BasicoRegistrado extends AlineamientoVector {
    id: number;
    nombre: string;
    actitudes: ReadonlySet<number>;
}

/*
 * Los alineamientos básicos y sus actitudes, de los datos (`GET /alineamientos/basicos`, caché `alineamientos_basicos` 4:
 * cada básico con sus `Actitudes`, cada una con su `Eje` y su `Valor`). Nada de esto está escrito en el código (bugs.md de
 * personajes, «Las actitudes y los alineamientos básicos de la web, de los datos»; tanda 6 de la fase 1): lo llena
 * `AlineamientoService` al arrancar la web y cada vez que lee el catálogo (`registrarAlineamientosBasicos`). Es la
 * misma regla que la API (`utils/alineamiento_clase.cargar_basicos`).
 */
let basicosRegistrados: ReadonlyArray<BasicoRegistrado> = [];
let actitudesPorEje: ReadonlyMap<string, ActitudRegistrada> = new Map();

const claveEje = (eje: EjeAlineamiento, valor: number): string => `${eje},${valor}`;

interface ActitudLeida extends ActitudRegistrada {
    eje: EjeAlineamiento;
    valor: number;
}

/** Una actitud de un básico tal como llega (`{ Id, Nombre, Eje, Valor }`), o `null` si no trae eje o valor. */
function leerActitud(raw: any): ActitudLeida | null {
    const eje = normalizarTexto(raw?.Eje);
    const valor = toIntOrNull(raw?.Valor);
    if ((eje !== 'ley' && eje !== 'moral') || valor === null)
        return null;
    return { eje, valor, id: toInt(raw?.Id), nombre: `${raw?.Nombre ?? ''}`.trim() };
}

/** La actitud de la ley y la moral de un básico del catálogo, sin la que no trae su eje o su valor. */
function actitudesDelBasico(item: any): { ley?: ActitudLeida; moral?: ActitudLeida; } {
    const leidas = toArray<any>(item?.Actitudes).map(leerActitud).filter((a): a is ActitudLeida => a !== null);
    return { ley: leidas.find((a) => a.eje === 'ley'), moral: leidas.find((a) => a.eje === 'moral') };
}

/**
 * Guarda los alineamientos básicos del catálogo (`GET /alineamientos/basicos` o su caché). Un básico sin las dos actitudes
 * con su eje y su valor («No aplica», o una caché de antes) no entra: no es un alineamiento interpretable. Un catálogo sin
 * ninguno no borra lo que ya había.
 */
export function registrarAlineamientosBasicos(items: ReadonlyArray<AlineamientoBasicoCatalogItem> | null | undefined): void {
    const basicos: BasicoRegistrado[] = [];
    const actitudes = new Map<string, ActitudRegistrada>();
    toArray<any>(items).forEach((item) => {
        const id = toInt(item?.Id);
        const nombre = `${item?.Nombre ?? ''}`.trim();
        const { ley, moral } = actitudesDelBasico(item);
        if (id <= 0 || nombre.length < 1 || !ley || !moral)
            return;
        basicos.push({ id, nombre, ley: ley.valor, moral: moral.valor, actitudes: new Set([ley.id, moral.id]) });
        [ley, moral].forEach((a) => actitudes.set(claveEje(a.eje, a.valor), { id: a.id, nombre: a.nombre }));
    });
    if (basicos.length < 1)
        return;
    basicosRegistrados = basicos.sort((a, b) => a.id - b.id);
    actitudesPorEje = actitudes;
}

/**
 * La actitud de cada descriptor de alineamiento (`Actitud` de `GET /descriptores`, caché `descriptores_conjuros` 3): id
 * del descriptor → id de la actitud. Los demás no salen.
 */
export function actitudesDeDescriptores(
    descriptores: ReadonlyArray<{ Id: number; Actitud?: { Id: number; } | null; }> | null | undefined,
): Map<number, number> {
    const mapa = new Map<number, number>();
    toArray<any>(descriptores).forEach((d) => {
        const actitud = toInt(d?.Actitud?.Id);
        if (toInt(d?.Id) > 0 && actitud > 0)
            mapa.set(toInt(d.Id), actitud);
    });
    return mapa;
}

/** Cuántos básicos del catálogo traen sus dos actitudes con su eje y su valor (0 en una caché de antes de la 4). */
export function basicosInterpretables(items: ReadonlyArray<AlineamientoBasicoCatalogItem> | null | undefined): number {
    return toArray<any>(items).filter((item) => {
        const { ley, moral } = actitudesDelBasico(item);
        return !!ley && !!moral;
    }).length;
}

/** Los alineamientos básicos registrados, por id (`{ Id, Nombre }`): los que se pueden elegir. */
export function alineamientosBasicosRegistrados(): { Id: number; Nombre: string; }[] {
    return basicosRegistrados.map((b) => ({ Id: b.id, Nombre: b.nombre }));
}

function basicoPorId(idBasico: number): BasicoRegistrado | undefined {
    const id = toInt(idBasico);
    return basicosRegistrados.find((b) => b.id === id);
}

function basicoPorNombre(nombre: string): BasicoRegistrado | undefined {
    const normalizado = normalizarTexto(nombre, true);
    return normalizado.length > 0
        ? basicosRegistrados.find((b) => normalizarTexto(b.nombre, true) === normalizado)
        : undefined;
}

/** El nombre de un alineamiento básico por su id («Neutral auténtico»), o vacío si no es uno de los registrados. */
export function nombreDeAlineamientoBasico(idBasico: number): string {
    return basicoPorId(idBasico)?.nombre ?? '';
}

/**
 * Las actitudes (sus ids) de un alineamiento básico por su nombre, de sus datos (Magic of Incarnum: qué fusiones puede
 * moldear), o vacío si no es uno de los registrados. Las mismas con las que `cumpleActitud` comprueba una actitud.
 */
export function actitudesDeAlineamientoBasico(nombre: string): number[] {
    return Array.from(basicoPorNombre(nombre)?.actitudes ?? []);
}

/** El nombre en minúscula de la actitud de ese valor en ese eje («legal», «caótico», «maligno»…), de los datos. */
export function textoEjeAlineamientoPorValor(eje: EjeAlineamiento, valor: number): string {
    return (actitudesPorEje.get(claveEje(eje, valor))?.nombre ?? '').toLowerCase();
}

/**
 * Las actitudes opuestas a un alineamiento (la del valor contrario en cada eje que no es neutral: legal bueno → caótico y
 * maligno), por su id. Con ellas se sabe qué descriptores de alineamiento le son opuestos (MJ cap. 3, Clérigo).
 */
export function actitudesOpuestas(vector: AlineamientoVector | null | undefined): number[] {
    if (!vector)
        return [];
    return (['ley', 'moral'] as const)
        .filter((eje) => vector[eje] !== 0)
        .map((eje) => actitudesPorEje.get(claveEje(eje, -vector[eje]))?.id ?? 0)
        .filter((id) => id > 0);
}

export function esAlineamientoSinPreferencia(valor: string): boolean {
    const n = normalizarTexto(valor);
    return n.length < 1 || n.includes("ninguna preferencia") || n.includes("no aplica");
}

/** El id de un alineamiento básico por su nombre (sin mirar tildes ni mayúsculas), o 0 si no es uno de los registrados. */
export function getAlineamientoBasicoIdPorNombre(nombre: string): number {
    return basicoPorNombre(nombre)?.id ?? 0;
}

/** El vector (ley, moral) de un alineamiento básico por su nombre, o `null` si no es uno de los registrados. */
export function getVectorDesdeNombreBasico(nombre: string): AlineamientoVector | null {
    const basico = basicoPorNombre(nombre);
    return basico ? { ley: basico.ley, moral: basico.moral } : null;
}

/**
 * Lo que pide una preferencia de ley o de moral, de sus datos (`preferencia_ley`, `preferencia_moral`; bugs.md de
 * sesiones, 2026-11-13): el valor del eje que nombra (`Valor`: 1 legal o bueno, 0 neutral, −1 caótico o maligno; `null`
 * si no pide nada), si lo prohíbe (`Prohibe`: «Nunca …», «Casi nunca …», «Tendencia a no ser …») y lo que pesa ella sola
 * (`Id_prioridad`: 3 «Siempre» y «Nunca», 2 «Casi», 1 «Tendencia»). Nadie lee su nombre para saberlo.
 */
export interface DatoPreferenciaAlineamiento {
    Valor?: number | null;
    Prohibe?: boolean;
    Id_prioridad?: number;
}

/** El dato de una preferencia tal como llega de la API o de la caché (sin `Valor`, no pide nada). */
export function datoDePreferencia(raw: any): Required<DatoPreferenciaAlineamiento> {
    const valor = toIntOrNull(raw?.Valor);
    return {
        Valor: valor === null ? null : Math.max(-1, Math.min(1, valor)),
        Prohibe: toBoolean(raw?.Prohibe),
        Id_prioridad: toInt(raw?.Id_prioridad),
    };
}

/** Lo que pide una preferencia de un eje: el valor del eje (1 legal o bueno, 0 neutral, −1 caótico o maligno) y si lo prohíbe. */
export interface ReglaPreferenciaAlineamiento {
    valor: number;
    prohibe: boolean;
    /** Lo que pesa ella sola (`Id_prioridad`). */
    prioridad: number;
    /** De prioridad «siempre» (3) o más: no se salta sin volver homebrew la ficha, traiga o no esa prioridad el alineamiento. */
    estricta: boolean;
}

/** La prioridad desde la que una regla de alineamiento no se puede saltar sin volver homebrew la ficha («siempre»). */
export const PRIORIDAD_ALINEAMIENTO_ESTRICTA = 3;

/** La regla de una preferencia de ley o de moral, de sus datos, o `null` si no pide nada. */
export function reglaDePreferenciaAlineamiento(preferencia: DatoPreferenciaAlineamiento | null | undefined): ReglaPreferenciaAlineamiento | null {
    const dato = datoDePreferencia(preferencia);
    if (dato.Valor === null)
        return null;
    return {
        valor: dato.Valor,
        prohibe: dato.Prohibe,
        prioridad: dato.Id_prioridad,
        estricta: dato.Id_prioridad >= PRIORIDAD_ALINEAMIENTO_ESTRICTA,
    };
}

/**
 * Si el valor de un eje del personaje (1, 0 o −1) no cumple la regla de una preferencia: el que pide, si no lo prohíbe;
 * otro, si lo prohíbe. Sin regla, la cumple. Un solo sitio para las clases, las razas y las mascotas (como la API,
 * `Preferencia.incumple` de `utils/alineamiento_clase.py`).
 */
export function incumplePreferenciaAlineamiento(regla: ReglaPreferenciaAlineamiento | null | undefined, valorDelEje: number): boolean {
    if (!regla)
        return false;
    const coincide = valorDelEje === regla.valor;
    return regla.prohibe ? coincide : !coincide;
}

/** El valor que exige una preferencia (`null` si no exige ninguno: sin preferencia o una que prohíbe). */
function valorExigido(preferencia: DatoPreferenciaAlineamiento | null | undefined): number | null {
    const regla = reglaDePreferenciaAlineamiento(preferencia);
    return regla && !regla.prohibe ? regla.valor : null;
}

/** El vector (ley, moral) de un alineamiento básico por su id, de sus datos, o `null` si no es uno de los registrados. */
export function getVectorDesdeIdBasico(idBasico: number): AlineamientoVector | null {
    const basico = basicoPorId(idBasico);
    return basico ? { ley: basico.ley, moral: basico.moral } : null;
}

/** Los pasos entre dos alineamientos, sumando los dos ejes (legal bueno → neutral bueno, 1; → caótico maligno, 4). */
export function distanciaEntreAlineamientos(a: AlineamientoVector, b: AlineamientoVector): number {
    return Math.abs(a.ley - b.ley) + Math.abs(a.moral - b.moral);
}

/**
 * Si un alineamiento básico cumple una actitud: si la tiene en uno de sus dos ejes (neutral, en cualquiera), de sus datos.
 * Un solo sitio para las clases, las dotes, las plantillas y las razas (la API: `utils/alineamiento_clase.cumple_actitud`).
 */
export function cumpleActitud(idActitud: number, idBasico: number): boolean {
    return basicoPorId(idBasico)?.actitudes.has(toInt(idActitud)) ?? false;
}

/**
 * El alineamiento básico (1-9) que pide un prerrequisito de alineamiento de una clase, una dote o una plantilla:
 * `Id_alineamiento_basico` o, sin él, su nombre (`Alineamiento_basico`). Nunca `Id_alineamiento`, que es la combinación
 * de la tabla `alineamientos` (el legal bueno «siempre» es la 3, que como básico sería el legal maligno).
 */
export function idBasicoDePrerrequisitoAlineamiento(entry: Record<string, any>): number {
    const id = Number(entry?.["Id_alineamiento_basico"] ?? entry?.["id_alineamiento_basico"]);
    if (Number.isFinite(id) && id > 0)
        return id;
    return getAlineamientoBasicoIdPorNombre(`${entry?.["Alineamiento_basico"] ?? entry?.["alineamiento_basico"] ?? ""}`);
}

/** El nombre del alineamiento básico de ese vector («Caótico bueno»), de sus datos, o vacío si no hay ninguno. */
export function nombreBasicoDesdeVector(ley: number, moral: number): string {
    return basicosRegistrados.find((b) => b.ley === ley && b.moral === moral)?.nombre ?? '';
}

/** Un eje del alineamiento en minúscula («nunca legal»), o vacío si no tiene preferencia. */
function textoEjeAlineamiento(nombre: string | null | undefined): string {
    const limpio = `${nombre ?? ''}`.trim();
    return tieneTextoVisible(limpio) && !esAlineamientoSinPreferencia(limpio) ? limpio.toLowerCase() : '';
}

/**
 * Las preferencias de ley y de moral como las enseñan los detalles (lienzo aprobado): «Nunca legal», «Siempre caótico,
 * siempre bueno». Las que no tienen preferencia no salen; vacío si no queda ninguna.
 */
export function textoEjesAlineamiento(ley: string | null | undefined, moral: string | null | undefined): string {
    const ejes = [textoEjeAlineamiento(ley), textoEjeAlineamiento(moral)].filter((eje) => eje.length > 0);
    return mayusculaInicial(ejes.filter((eje, indice) => ejes.indexOf(eje) === indice).join(', '));
}

/**
 * El alineamiento de una criatura, una plantilla o una clase como lo enseñan los detalles: el básico («Neutral bueno»)
 * o, sin él, sus preferencias («Nunca legal»), y «Sin preferencia» si ninguna la tiene. Vacío si no hay alineamiento.
 */
export function textoAlineamiento(alineamiento: Alineamiento | null | undefined): string {
    const basico = `${alineamiento?.Basico?.Nombre ?? ''}`.trim();
    if (tieneTextoVisible(basico))
        return basico;
    const ley = alineamiento?.Ley?.Nombre;
    const moral = alineamiento?.Moral?.Nombre;
    const ejes = textoEjesAlineamiento(ley, moral);
    if (ejes.length > 0)
        return ejes;
    return tieneTextoVisible(ley) || tieneTextoVisible(moral) ? 'Sin preferencia' : '';
}

/**
 * El nombre de una combinación de alineamiento del catálogo (`GET /alineamientos/combinaciones`, que no trae `Nombre`):
 * el texto de los detalles (`textoAlineamiento`) y su prioridad detrás («Legal maligno · Siempre»). Vacío si no hay
 * alineamiento.
 */
export function nombreCombinacionAlineamiento(combinacion: {
    Basico?: { Nombre?: string | null; } | null;
    Ley?: { Nombre?: string | null; } | null;
    Moral?: { Nombre?: string | null; } | null;
    Prioridad?: { Nombre?: string | null; } | null;
} | null | undefined): string {
    const texto = textoAlineamiento({
        Basico: { Nombre: `${combinacion?.Basico?.Nombre ?? ''}` },
        Ley: { Nombre: `${combinacion?.Ley?.Nombre ?? ''}` },
        Moral: { Nombre: `${combinacion?.Moral?.Nombre ?? ''}` },
    } as Alineamiento);
    const prioridad = `${combinacion?.Prioridad?.Nombre ?? ''}`.trim();
    return texto && tieneTextoVisible(prioridad) ? `${texto} · ${prioridad}` : texto;
}

/**
 * Lo que exige un alineamiento en cada eje: el de su preferencia si pide un valor (`Valor` sin `Prohibe`) o el de su
 * básico; `null` en el eje que no exige ninguno (una preferencia que prohíbe no exige un valor).
 */
export function extraerEjesAlineamientoDesdeContrato(alineamiento: any): AlineamientoEjes {
    const vectorBasico = getVectorDesdeIdBasico(Number(alineamiento?.Basico?.Id_basico))
        ?? getVectorDesdeNombreBasico(`${alineamiento?.Basico?.Nombre ?? ""}`);
    const leyPreferida = valorExigido(alineamiento?.Ley);
    const moralPreferida = valorExigido(alineamiento?.Moral);

    return {
        ley: leyPreferida ?? vectorBasico?.ley ?? null,
        moral: moralPreferida ?? vectorBasico?.moral ?? null,
    };
}

