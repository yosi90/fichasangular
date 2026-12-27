import {
    SelectorCompaneroConfirmacion, SelectorCompaneroModalComponent, TextosSelectorCompanero, textosDelSelectorDeMontura,
} from 'src/app/components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';
import {
    SelectorFamiliarConfirmacion, SelectorFamiliarModalComponent,
} from 'src/app/components/nuevo-personaje/selector-familiar-modal/selector-familiar-modal.component';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle, MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { ConManual, LimiteDeMascotas } from 'src/app/services/utils/manuales-campana';
import type { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import {
    claveCompanero, construirCatalogoCompanerosDesdeMonstruos, EntradasSelectorCompanero, entradasDelSelectorCompanero,
} from 'src/app/services/utils/companero-reglas';
import {
    claveFamiliar, construirCatalogoFamiliaresDesdeMonstruos, EntradasSelectorFamiliar, entradasDelSelectorFamiliar,
} from 'src/app/services/utils/familiar-reglas';
import { EstadoMascota } from 'src/app/services/utils/mascota-cupos';
import { TEXTOS_MASCOTA, textosDeLaMascota } from 'src/app/services/utils/mascota-sesion';
import { construirCatalogoMonturasDesdeMonstruos, MonturaDelPersonaje } from 'src/app/services/utils/montura-reglas';
import { toInt } from 'src/app/services/utils/normalizacion';
import { HuecoDeSelectores } from './hueco-selectores';

/*
 * El selector del compañero animal y el del familiar de la creación (el del compañero vale también para la montura), en un
 * `HuecoDeSelectores`: en la creación (tanda 8t), en el reciclaje de la mascota en la subida (`subir-nivel`), al obtener otra
 * fuera del reciclaje (`mascota-sesion`) y al corregir la ficha. Cada uno da sus entradas con los filtros del selector (el
 * homebrew y el nivel del compañero o la plantilla del familiar); el selector vuelve a juzgar al cambiarlos.
 */

/** La criatura elegida en el selector (la del catálogo, con todas sus filas) y el nombre que le puso. */
export interface MascotaElegida<T> {
    criatura: T;
    nombre: string;
}

/**
 * Lo que da el selector de una mascota: la elegida; `'omitir'` con «Omitir por ahora» (la creación la deja sin elegir y
 * sigue); `null` si se cierra sin elegir (no hay hueco, o la pantalla lo cierra).
 */
export type ResultadoDelSelectorDeMascota<T> = MascotaElegida<T> | 'omitir' | null;

/** La elegida, o `null` si se omite o se cierra: para las pantallas en las que omitir es no elegir (la sesión). */
export function sinOmitir<T>(resultado: ResultadoDelSelectorDeMascota<T>): MascotaElegida<T> | null {
    return resultado === 'omitir' ? null : resultado;
}

/**
 * Lo que abre el selector de una mascota: su título, sus cupos, el homebrew al abrirlo, el catálogo del que elige y sus
 * entradas con los filtros del selector (`filtros`); y lo que usa la creación (tanda 8t): el error de la API, el nombre con
 * el que se abre, «Ver su ficha completa» y la confirmación antes de cerrarlo.
 */
interface SelectorDeMascota<T, F, E> {
    titulo: string;
    cuposDisponibles: number;
    /** La cita de la aptitud que se la da (`TextosMascotaEnLaSesion.cita`, tanda 8l); sin ella, nada. */
    cita?: string;
    homebrew: boolean;
    catalogo: readonly T[];
    entradas: (filtros: F) => E;
    /** Lo que admite la campaña (`limiteDeMascotas`): lo demás no sale o, para su máster, sale marcado. */
    limite?: LimiteDeMascotas | null;
    /** Por qué la API no ha aceptado la que se mandó (al guardar la creación): encima de la lista; sin él, nada. */
    errorApi?: string;
    /** El nombre con el que se abre (la creación: «Compañero de <personaje>»); sin él, vacío. */
    nombre?: string;
    /** «Ver su ficha completa» de una criatura de la lista; sin él, abre su monstruo en su pestaña (`HuecoDeSelectores.verMonstruo`). */
    detalle?: (criatura: T) => void;
    /**
     * Antes de cerrarlo con la elegida (una mascota homebrew en una ficha oficial se confirma; guía de nuevo personaje,
     * «Homebrew»): con `false`, el selector sigue abierto con lo elegido.
     */
    confirmar?: (criatura: T) => boolean | Promise<boolean>;
}

/** Las entradas y las salidas comunes de los dos selectores: el error de la API, el nombre, el detalle y la confirmación. */
function loDelSelector<T extends { Id?: unknown; Nombre?: unknown; }, S>(selectores: HuecoDeSelectores,
    opciones: SelectorDeMascota<T, any, any>, criaturaDe: (seleccion: S) => T | null | undefined) {
    return {
        ofrecidos: <E>(lista: E[], criatura: (elemento: E) => ConManual) =>
            opciones.limite ? lista.filter((elemento) => opciones.limite!.ofrece(criatura(elemento))) : lista,
        entradas: {
            titulo: opciones.titulo, cuposDisponibles: opciones.cuposDisponibles, cita: opciones.cita ?? '', errorApi: opciones.errorApi ?? '',
            marcaDe: opciones.limite?.marca ?? null,
        },
        cambios: {
            detalle: (criatura: T) => {
                if (opciones.detalle)
                    opciones.detalle(criatura);
                else
                    selectores.verMonstruo(criatura);
                return {};
            },
        },
        antesDeAceptar: opciones.confirmar ? async (seleccion: S) => {
            const criatura = criaturaDe(seleccion);
            return !!criatura && await opciones.confirmar!(criatura);
        } : undefined,
        resultado: (seleccion: S | 'omitir' | null): ResultadoDelSelectorDeMascota<T> => {
            if (seleccion === 'omitir')
                return 'omitir';
            if (seleccion === null)
                return null;
            const criatura = criaturaDe(seleccion);
            return criatura ? { criatura, nombre: (seleccion as { nombre: string; }).nombre } : null;
        },
    };
}

/**
 * El compañero elegido en el selector de la creación (con el filtro del nivel). También la montura (tanda 8k), con sus
 * `textos` y sus entradas sin niveles (`entradasDelSelectorMontura`).
 */
export async function elegirCompaneroEnElSelector<T extends CompaneroMonstruoDetalle>(
    selectores: HuecoDeSelectores,
    opciones: SelectorDeMascota<T, { incluirHomebrew: boolean; nivelSeleccionado: number | null; }, EntradasSelectorCompanero>
        & { textos?: TextosSelectorCompanero; },
): Promise<ResultadoDelSelectorDeMascota<T>> {
    let homebrew = opciones.homebrew;
    let nivel: number | null = null;
    const entradas = () => {
        const e = opciones.entradas({ incluirHomebrew: homebrew, nivelSeleccionado: nivel });
        nivel = e.nivelSeleccionado;
        return {
            companerosElegibles: comun.ofrecidos(e.elegibles, (c) => c), companerosBloqueados: comun.ofrecidos(e.bloqueados, (b) => b.companero),
            nivelesRequeridos: e.nivelesRequeridos, ajustes: e.ajustes, soloAcuaticos: e.soloAcuaticos,
            nivelesDisponibles: e.nivelesDisponibles, nivelSeleccionado: e.nivelSeleccionado, incluirHomebrew: homebrew,
        };
    };
    const comun = loDelSelector<T, SelectorCompaneroConfirmacion>(selectores, opciones,
        (s) => opciones.catalogo.find((c) => claveCompanero(c) === claveCompanero(s.companero)));
    const seleccion = await selectores.abrir<SelectorCompaneroConfirmacion | 'omitir'>(SelectorCompaneroModalComponent, {
        ...comun.entradas, ...(opciones.textos ? { textos: opciones.textos } : {}), nombreCompanero: opciones.nombre ?? '', ...entradas(),
    }, ['confirmar'], [], { omitir: 'omitir' }, {
        ...comun.cambios,
        incluirHomebrewChange: (valor: boolean) => { homebrew = !!valor; return entradas(); },
        nivelChange: (valor: number | null) => { nivel = valor; return entradas(); },
        nombreCompaneroChange: (valor: string) => ({ nombreCompanero: `${valor ?? ''}` }),
    }, comun.antesDeAceptar as ((valor: SelectorCompaneroConfirmacion | 'omitir') => Promise<boolean>) | undefined);
    return comun.resultado(seleccion);
}

/** El familiar elegido en el selector de la creación (con el filtro de la plantilla). */
export async function elegirFamiliarEnElSelector(
    selectores: HuecoDeSelectores,
    opciones: SelectorDeMascota<FamiliarMonstruoDetalle, { incluirHomebrew: boolean; plantillaSeleccionada: number | null; }, EntradasSelectorFamiliar>,
): Promise<ResultadoDelSelectorDeMascota<FamiliarMonstruoDetalle>> {
    let homebrew = opciones.homebrew;
    let plantilla: number | null = null;
    const entradas = () => {
        const e = opciones.entradas({ incluirHomebrew: homebrew, plantillaSeleccionada: plantilla });
        return {
            familiaresElegibles: comun.ofrecidos(e.elegibles, (f) => f), familiaresBloqueados: comun.ofrecidos(e.bloqueados, (b) => b.familiar),
            nivelesRequeridos: e.nivelesRequeridos,
            plantillasDisponibles: e.plantillas, plantillaSeleccionada: plantilla, incluirHomebrew: homebrew,
        };
    };
    const comun = loDelSelector<FamiliarMonstruoDetalle, SelectorFamiliarConfirmacion>(selectores, opciones,
        (s) => opciones.catalogo.find((c) => claveFamiliar(c) === claveFamiliar(s.familiar)));
    const seleccion = await selectores.abrir<SelectorFamiliarConfirmacion | 'omitir'>(SelectorFamiliarModalComponent, {
        ...comun.entradas, nombreFamiliar: opciones.nombre ?? '', ...entradas(),
    }, ['confirmar'], [], { omitir: 'omitir' }, {
        ...comun.cambios,
        incluirHomebrewChange: (valor: boolean) => { homebrew = !!valor; return entradas(); },
        plantillaChange: (valor: number | null) => { plantilla = valor === null || valor === undefined ? null : toInt(valor) || null; return entradas(); },
        nombreFamiliarChange: (valor: string) => ({ nombreFamiliar: `${valor ?? ''}` }),
    }, comun.antesDeAceptar as ((valor: SelectorFamiliarConfirmacion | 'omitir') => Promise<boolean>) | undefined);
    return comun.resultado(seleccion);
}

/** La criatura de una mascota en su catálogo: el compañero, la montura (un compañero con su tabla) o el familiar. */
export type CriaturaDelSelector = CompaneroMonstruoDetalle | FamiliarMonstruoDetalle;

/** El catálogo del selector de una mascota con los monstruos de su lista (`getMonstruosMascota`). */
export function catalogoDeLaMascota(tipo: TipoDeMascota, monstruos: readonly MonstruoDetalle[] | null | undefined): CriaturaDelSelector[] {
    const lista = [...(monstruos ?? [])];
    if (tipo === 'companero')
        return construirCatalogoCompanerosDesdeMonstruos(lista);
    return tipo === 'montura' ? construirCatalogoMonturasDesdeMonstruos(lista) : construirCatalogoFamiliaresDesdeMonstruos(lista);
}

/** Lo que pide elegir una mascota en su selector, con su catálogo (`catalogoDeLaMascota`) y lo que usa la creación. */
export interface OpcionesElegirMascota extends Pick<SelectorDeMascota<CriaturaDelSelector, unknown, unknown>, 'errorApi' | 'nombre' | 'detalle' | 'confirmar' | 'limite'> {
    catalogo: readonly CriaturaDelSelector[];
    homebrew: boolean;
    alineamiento: string;
}

/**
 * Una mascota (`tipo`) en su selector, con las reglas del motor: el título, los cupos y la cita de la aptitud que se la da
 * (`textosDeLaMascota`), y sus entradas (las del compañero, las del familiar o las de la montura, con sus textos). La usan la
 * creación (al terminar un nivel y cuando la API no acepta la que se mandó) y la sesión (`obtenerLaMascotaEnElSelector`).
 */
export async function elegirLaMascotaEnElSelector(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, tipo: TipoDeMascota,
    opciones: OpcionesElegirMascota): Promise<ResultadoDelSelectorDeMascota<CriaturaDelSelector>> {
    const { errorApi, nombre, detalle, confirmar, limite } = opciones;
    const dotesPersonaje = svc.idsDotesDelPersonaje();
    if (tipo === 'montura') {
        const estado = svc.getEstadoCuposMontura();
        const catalogo = [...opciones.catalogo] as MonturaDelPersonaje[];
        svc.setCatalogoMonturas(catalogo);
        return elegirCompaneroEnElSelector(selectores, {
            ...loComunDelSelector(tipo, estado, opciones.homebrew), errorApi, nombre, detalle, confirmar, limite,
            textos: textosDelSelectorDeMontura(estado.fuentesMascota),
            catalogo,
            entradas: (filtros) => svc.entradasDelSelectorDeMontura(catalogo, filtros.incluirHomebrew),
        });
    }
    if (tipo === 'companero') {
        const estado = svc.getEstadoCuposCompanero();
        const catalogo = [...opciones.catalogo] as CompaneroMonstruoDetalle[];
        return elegirCompaneroEnElSelector(selectores, {
            ...loComunDelSelector(tipo, estado, opciones.homebrew), errorApi, nombre, detalle, confirmar, limite,
            catalogo,
            entradas: (filtros) => entradasDelSelectorCompanero({
                companeros: catalogo, estado, alineamientoPersonaje: opciones.alineamiento, incluirHomebrew: filtros.incluirHomebrew,
                dotesPersonaje, nivelSeleccionado: filtros.nivelSeleccionado,
            }),
        });
    }
    const estado = svc.getEstadoCuposFamiliar();
    const catalogo = [...opciones.catalogo] as FamiliarMonstruoDetalle[];
    return elegirFamiliarEnElSelector(selectores, {
        ...loComunDelSelector(tipo, estado, opciones.homebrew), errorApi, nombre, detalle, confirmar, limite,
        catalogo,
        entradas: (filtros) => entradasDelSelectorFamiliar({
            familiares: catalogo, estado, alineamientoPersonaje: opciones.alineamiento,
            plantillaSeleccionada: filtros.plantillaSeleccionada, incluirHomebrew: filtros.incluirHomebrew, dotesPersonaje,
        }),
    });
}

/** Pone en el motor la mascota elegida con el nombre que se le puso (`registrar…Seleccionad…` de su tipo). */
export function registrarLaMascota(svc: NuevoPersonajeService, tipo: TipoDeMascota, criatura: CriaturaDelSelector, nombre: string)
    : { registrado: boolean; razon?: string; } {
    if (tipo === 'companero')
        return svc.registrarCompaneroSeleccionado(criatura as CompaneroMonstruoDetalle, nombre);
    if (tipo === 'montura')
        return svc.registrarMonturaSeleccionada(criatura as MonturaDelPersonaje, nombre);
    return svc.registrarFamiliarSeleccionado(criatura as FamiliarMonstruoDetalle, nombre);
}

/** El título, los cupos y la cita del selector de una mascota que se obtiene (`textosDeLaMascota`), y el homebrew al abrirlo. */
function loComunDelSelector(tipo: TipoDeMascota, estado: Pick<EstadoMascota, 'cuposDisponibles' | 'fuentesMascota'>, homebrew: boolean) {
    const textos = textosDeLaMascota(tipo, estado.fuentesMascota);
    return { titulo: textos.obtener, cuposDisponibles: Math.max(0, toInt(estado.cuposDisponibles)), cita: textos.cita, homebrew };
}

/** Lo que pide obtener una mascota fuera del reciclaje: los monstruos de su lista, el homebrew al abrir y el alineamiento del amo. */
export interface OpcionesObtenerMascota {
    monstruos: MonstruoDetalle[];
    homebrew: boolean;
    alineamiento: string;
    limite?: LimiteDeMascotas | null;
}

/**
 * Obtener una mascota fuera del reciclaje, con el selector de la creación: en la sesión (`mascota-sesion`) y al corregir la
 * ficha (la montura desde la tanda 8l; el compañero y el familiar, desde la 8m). Construye su catálogo con los monstruos de
 * su lista y la pone en el motor; lo que elige con sus DG adicionales se elige después. Devuelve el nombre que se le puso
 * (o el de su criatura), o `null` si se cancela; si el motor no la acepta, lanza su razón.
 */
export async function obtenerLaMascotaEnElSelector(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, tipo: TipoDeMascota,
    opciones: OpcionesObtenerMascota): Promise<string | null> {
    const elegido = sinOmitir(await elegirLaMascotaEnElSelector(svc, selectores, tipo, {
        catalogo: catalogoDeLaMascota(tipo, opciones.monstruos), homebrew: opciones.homebrew, alineamiento: opciones.alineamiento,
        limite: opciones.limite,
    }));
    if (!elegido)
        return null;
    const r = registrarLaMascota(svc, tipo, elegido.criatura, elegido.nombre);
    if (!r.registrado)
        throw new Error(r.razon || `No se ha podido poner ${TEXTOS_MASCOTA[tipo].queConArticulo}.`);
    return `${elegido.nombre || elegido.criatura.Nombre || ''}`.trim();
}
