import {
    SelectorCompaneroConfirmacion, SelectorCompaneroModalComponent, TextosSelectorCompanero, textosDelSelectorDeMontura,
} from 'src/app/components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';
import {
    SelectorFamiliarConfirmacion, SelectorFamiliarModalComponent,
} from 'src/app/components/nuevo-personaje/selector-familiar-modal/selector-familiar-modal.component';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle, MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import type { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import {
    claveCompanero, construirCatalogoCompanerosDesdeMonstruos, EntradasSelectorCompanero, entradasDelSelectorCompanero,
} from 'src/app/services/utils/companero-reglas';
import {
    claveFamiliar, construirCatalogoFamiliaresDesdeMonstruos, EntradasSelectorFamiliar, entradasDelSelectorFamiliar,
} from 'src/app/services/utils/familiar-reglas';
import { EstadoMascota } from 'src/app/services/utils/mascota-cupos';
import { textosDeLaMascota } from 'src/app/services/utils/mascota-sesion';
import { construirCatalogoMonturasDesdeMonstruos, MonturaDelPersonaje } from 'src/app/services/utils/montura-reglas';
import { toInt } from 'src/app/services/utils/normalizacion';
import { HuecoDeSelectores } from './hueco-selectores';

/*
 * El selector del compañero animal y el del familiar de la creación, abiertos desde una pestaña de la sesión (en su
 * `HuecoDeSelectores`): el reciclaje de la mascota en la subida (`subir-nivel`) y obtener otra fuera del reciclaje
 * (`mascota-sesion`). Cada uno da sus entradas con los filtros del selector (el homebrew y el nivel del compañero o la
 * plantilla del familiar); el selector vuelve a juzgar al cambiarlos.
 */

/** La criatura elegida en el selector (la del catálogo, con todas sus filas) y el nombre que le puso. */
export interface MascotaElegida<T> {
    criatura: T;
    nombre: string;
}

/**
 * Lo que abre el selector de una mascota: su título, sus cupos, el homebrew al abrirlo, el catálogo del que elige y sus
 * entradas con los filtros del selector (`filtros`).
 */
interface SelectorDeMascota<T, F, E> {
    titulo: string;
    cuposDisponibles: number;
    /** La cita de la aptitud que se la da (`TextosMascotaEnLaSesion.cita`, tanda 8l); sin ella, nada. */
    cita?: string;
    homebrew: boolean;
    catalogo: readonly T[];
    entradas: (filtros: F) => E;
}

/**
 * El compañero elegido en el selector de la creación (con el filtro del nivel), o `null` si se cancela. También la montura
 * (tanda 8k), con sus `textos` y sus entradas sin niveles (`entradasDelSelectorMontura`).
 */
export async function elegirCompaneroEnElSelector<T extends CompaneroMonstruoDetalle>(
    selectores: HuecoDeSelectores,
    opciones: SelectorDeMascota<T, { incluirHomebrew: boolean; nivelSeleccionado: number | null; }, EntradasSelectorCompanero>
        & { textos?: TextosSelectorCompanero; },
): Promise<MascotaElegida<T> | null> {
    let homebrew = opciones.homebrew;
    let nivel: number | null = null;
    const entradas = () => {
        const e = opciones.entradas({ incluirHomebrew: homebrew, nivelSeleccionado: nivel });
        nivel = e.nivelSeleccionado;
        return {
            companerosElegibles: e.elegibles, companerosBloqueados: e.bloqueados, nivelesRequeridos: e.nivelesRequeridos, ajustes: e.ajustes,
            soloAcuaticos: e.soloAcuaticos,
            nivelesDisponibles: e.nivelesDisponibles, nivelSeleccionado: e.nivelSeleccionado, incluirHomebrew: homebrew,
        };
    };
    const seleccion = await selectores.abrir<SelectorCompaneroConfirmacion>(SelectorCompaneroModalComponent, {
        titulo: opciones.titulo, ...(opciones.textos ? { textos: opciones.textos } : {}), cuposDisponibles: opciones.cuposDisponibles,
        cita: opciones.cita ?? '',
        nombreCompanero: '', ...entradas(),
    }, ['confirmar'], ['omitir'], {}, {
        incluirHomebrewChange: (valor: boolean) => { homebrew = !!valor; return entradas(); },
        nivelChange: (valor: number | null) => { nivel = valor; return entradas(); },
        nombreCompaneroChange: (valor: string) => ({ nombreCompanero: `${valor ?? ''}` }),
    });
    const criatura = seleccion ? opciones.catalogo.find((c) => claveCompanero(c) === claveCompanero(seleccion.companero)) : null;
    return criatura && seleccion ? { criatura, nombre: seleccion.nombre } : null;
}

/** El familiar elegido en el selector de la creación (con el filtro de la plantilla), o `null` si se cancela. */
export async function elegirFamiliarEnElSelector(
    selectores: HuecoDeSelectores,
    opciones: SelectorDeMascota<FamiliarMonstruoDetalle, { incluirHomebrew: boolean; plantillaSeleccionada: number | null; }, EntradasSelectorFamiliar>,
): Promise<MascotaElegida<FamiliarMonstruoDetalle> | null> {
    let homebrew = opciones.homebrew;
    let plantilla: number | null = null;
    const entradas = () => {
        const e = opciones.entradas({ incluirHomebrew: homebrew, plantillaSeleccionada: plantilla });
        return {
            familiaresElegibles: e.elegibles, familiaresBloqueados: e.bloqueados, nivelesRequeridos: e.nivelesRequeridos,
            plantillasDisponibles: e.plantillas, plantillaSeleccionada: plantilla, incluirHomebrew: homebrew,
        };
    };
    const seleccion = await selectores.abrir<SelectorFamiliarConfirmacion>(SelectorFamiliarModalComponent, {
        titulo: opciones.titulo, cuposDisponibles: opciones.cuposDisponibles, cita: opciones.cita ?? '', nombreFamiliar: '', ...entradas(),
    }, ['confirmar'], ['omitir'], {}, {
        incluirHomebrewChange: (valor: boolean) => { homebrew = !!valor; return entradas(); },
        plantillaChange: (valor: number | null) => { plantilla = valor === null || valor === undefined ? null : toInt(valor) || null; return entradas(); },
        nombreFamiliarChange: (valor: string) => ({ nombreFamiliar: `${valor ?? ''}` }),
    });
    const criatura = seleccion ? opciones.catalogo.find((c) => claveFamiliar(c) === claveFamiliar(seleccion.familiar)) : null;
    return criatura && seleccion ? { criatura, nombre: seleccion.nombre } : null;
}

/**
 * Obtener la montura fuera del reciclaje, con el selector del compañero y sus textos (tanda 8k): en la sesión
 * (`mascota-sesion`) y al corregir la ficha (tanda 8l). La pone en el motor con el catálogo de monturas; lo que elige con
 * sus DG adicionales se elige después. Devuelve el nombre que se le puso, o `null` si se cancela.
 */
export async function obtenerLaMonturaEnElSelector(svc: NuevoPersonajeService, selectores: HuecoDeSelectores,
    opciones: { catalogo: MonturaDelPersonaje[]; homebrew: boolean; }): Promise<string | null> {
    const estado = svc.getEstadoCuposMontura();
    svc.setCatalogoMonturas(opciones.catalogo);
    const elegido = await elegirCompaneroEnElSelector(selectores, {
        ...loComunDelSelector('montura', estado, opciones.homebrew),
        textos: textosDelSelectorDeMontura(estado.fuentesMascota),
        catalogo: opciones.catalogo,
        entradas: (filtros) => svc.entradasDelSelectorDeMontura(opciones.catalogo, filtros.incluirHomebrew),
    });
    return nombreDeLaRegistrada(elegido, (c, nombre) => svc.registrarMonturaSeleccionada(c, nombre), 'No se ha podido poner la montura.');
}

/** El título, los cupos y la cita del selector de una mascota que se obtiene (`textosDeLaMascota`), y el homebrew al abrirlo. */
function loComunDelSelector(tipo: TipoDeMascota, estado: Pick<EstadoMascota, 'cuposDisponibles' | 'fuentesMascota'>, homebrew: boolean) {
    const textos = textosDeLaMascota(tipo, estado.fuentesMascota);
    return { titulo: textos.obtener, cuposDisponibles: Math.max(0, toInt(estado.cuposDisponibles)), cita: textos.cita, homebrew };
}

/**
 * La mascota elegida en el selector, puesta en el motor (`registrar`): el nombre que se le puso (o el de su criatura); si se
 * cancela, `null`; si el motor no la acepta, su razón (o `error`).
 */
function nombreDeLaRegistrada<T extends { Nombre?: string; }>(elegido: MascotaElegida<T> | null,
    registrar: (criatura: T, nombre: string) => { registrado: boolean; razon?: string; }, error: string): string | null {
    if (!elegido)
        return null;
    const r = registrar(elegido.criatura, elegido.nombre);
    if (!r.registrado)
        throw new Error(r.razon || error);
    return `${elegido.nombre || elegido.criatura.Nombre || ''}`.trim();
}

/** Lo que pide obtener una mascota fuera del reciclaje: los monstruos de su lista, el homebrew al abrir y el alineamiento del amo. */
export interface OpcionesObtenerMascota {
    monstruos: MonstruoDetalle[];
    homebrew: boolean;
    alineamiento: string;
}

/**
 * Obtener una mascota fuera del reciclaje, con el selector de la creación: en la sesión (`mascota-sesion`) y al corregir la
 * ficha (la montura desde la tanda 8l; el compañero y el familiar, desde la 8m). Construye su catálogo con los monstruos de
 * su lista y la pone en el motor; lo que elige con sus DG adicionales se elige después. Devuelve el nombre que se le puso,
 * o `null` si se cancela.
 */
export async function obtenerLaMascotaEnElSelector(svc: NuevoPersonajeService, selectores: HuecoDeSelectores, tipo: TipoDeMascota,
    opciones: OpcionesObtenerMascota): Promise<string | null> {
    if (tipo === 'montura')
        return obtenerLaMonturaEnElSelector(svc, selectores, { catalogo: construirCatalogoMonturasDesdeMonstruos(opciones.monstruos), homebrew: opciones.homebrew });
    const dotesPersonaje = svc.idsDotesDelPersonaje();
    if (tipo === 'companero') {
        const estado = svc.getEstadoCuposCompanero();
        const catalogo = construirCatalogoCompanerosDesdeMonstruos(opciones.monstruos);
        const elegido = await elegirCompaneroEnElSelector(selectores, {
            ...loComunDelSelector(tipo, estado, opciones.homebrew),
            catalogo,
            entradas: (filtros) => entradasDelSelectorCompanero({
                companeros: catalogo, estado, alineamientoPersonaje: opciones.alineamiento, incluirHomebrew: filtros.incluirHomebrew,
                dotesPersonaje, nivelSeleccionado: filtros.nivelSeleccionado,
            }),
        });
        return nombreDeLaRegistrada(elegido, (c, nombre) => svc.registrarCompaneroSeleccionado(c, nombre), 'No se ha podido poner el compañero animal.');
    }
    const estado = svc.getEstadoCuposFamiliar();
    const catalogo = construirCatalogoFamiliaresDesdeMonstruos(opciones.monstruos);
    const elegido = await elegirFamiliarEnElSelector(selectores, {
        ...loComunDelSelector(tipo, estado, opciones.homebrew),
        catalogo,
        entradas: (filtros) => entradasDelSelectorFamiliar({
            familiares: catalogo, estado, alineamientoPersonaje: opciones.alineamiento,
            plantillaSeleccionada: filtros.plantillaSeleccionada, incluirHomebrew: filtros.incluirHomebrew, dotesPersonaje,
        }),
    });
    return nombreDeLaRegistrada(elegido, (c, nombre) => svc.registrarFamiliarSeleccionado(c, nombre), 'No se ha podido poner el familiar.');
}
