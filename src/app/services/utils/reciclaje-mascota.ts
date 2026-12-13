import { EntradasSelectorMontura, EstadoCuposMontura, MonturaDelPersonaje, resolverEstadoCuposMontura, TEXTOS_MONTURA } from './montura-reglas';
import { Clase } from 'src/app/interfaces/clase';
import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle, MonstruoNivelClase } from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import type { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import {
    claveCompanero, EntradasSelectorCompanero, entradasDelSelectorCompanero, resolverEstadoCuposCompanero, resolverFilaCompanero, TEXTOS_COMPANERO,
} from './companero-reglas';
import {
    claveFamiliar, EntradasSelectorFamiliar, entradasDelSelectorFamiliar, resolverEstadoCuposFamiliar, resolverFilaFamiliar, TEXTOS_FAMILIAR,
} from './familiar-reglas';
import { doteDeNivelClase } from './nivel-clase-monstruo';
import { nivelesDeClaseHasta } from './niveles-creacion';
import { aportaAlDarla, EstadoMascota, filasDeSusListas, idDelMonstruo, ListasDeLaMascota, TextosMascota } from './mascota-cupos';
import { normalizarTexto, toInt } from './normalizacion';
import { conLasAptitudesYDotesDelMotor, DerivadoDelRasgo } from './reciclaje-dominio-escuela';
import { textoVisible } from './texto-visible';
import { textosDeLaMascota } from './mascota-sesion';
import { familiarConLoDelMotor } from './subida-nivel';

/*
 * El reciclaje de la mascota (R3, tercera tanda; *Manual del jugador II*, tabla 8-2; contrato en
 * `docs/publica/endpoints/personajes.md`, «Subida de nivel», «El reciclaje», `rasgo`, «La mascota: el compañero animal o el
 * familiar»; dictamen del máster de Rol del 2026-11-20, D4 y D5). Cambia la criatura del compañero animal o del familiar
 * por otra **de la misma elección**: de la lista de sus clases con una fila del nivel de la elección o menos (el de la fila
 * con la que tiene la que se va, nunca por debajo de lo que la clase aporta al darla; una fila que abre una dote que tiene,
 * hasta el nivel efectivo que tenía al elegirla), juzgada con el personaje de antes de subir (su dote, el ajuste de su
 * lista y su ataque base). Sin coste. Lo derivado (los valores de su nivel, lo que gana el
 * amo) lo pone el motor como al elegirla en la creación (`registrarCompaneroSeleccionado`, `registrarFamiliarSeleccionado`,
 * `registrarMonturaSeleccionada`); lo que eligen el compañero y la montura con sus DG se elige otra vez en la subida. La
 * montura (tanda 8l; `hueco.mascota: "montura"`, API 1.54.0), con su selector y su fila (`resolverFilaDeLaMontura`: el
 * tamaño del amo y las listas que cierran). Lo que dependa de la que se va bloquea
 * (`motivoDeLaMascota`, en `reciclaje.ts`). Todo sale de los datos (`Mascota` de las tablas de clase y `Niveles_clase`).
 */

/** Una criatura del catálogo de la creación de una mascota (una entrada por monstruo y plantilla; la montura, con la forma del compañero). */
export type CriaturaDeMascota = CompaneroMonstruoDetalle | FamiliarMonstruoDetalle | MonturaDelPersonaje;

/** Una criatura de la mascota, con su nombre y el de su plantilla (vacío sin plantilla). */
export interface CriaturaDelRasgo {
    idMonstruo: number;
    idPlantilla: number;
    nombre: string;
    plantilla: string;
}

/** Los catálogos de la creación de las mascotas (`construirCatalogo…DesdeMonstruos`); `null`, si no se han podido leer. */
export interface CatalogosDeMascotas {
    companeros: CompaneroMonstruoDetalle[] | null;
    familiares: FamiliarMonstruoDetalle[] | null;
    monturas: MonturaDelPersonaje[] | null;
}

/** El catálogo de esa mascota. */
function catalogoDe(catalogos: CatalogosDeMascotas, tipo: TipoDeMascota): CriaturaDeMascota[] | null {
    return tipo === 'companero' ? catalogos.companeros : tipo === 'montura' ? catalogos.monturas : catalogos.familiares;
}

/** La mascota de ese tipo del motor (la del personaje de antes de subir). */
function mascotaDelMotor(motor: NuevoPersonajeService, tipo: TipoDeMascota): CriaturaDeMascota | undefined {
    const pj = motor.PersonajeCreacion;
    return (tipo === 'companero' ? pj.Companeros : tipo === 'montura' ? pj.Monturas : pj.Familiares)?.[0];
}

/** La mascota del personaje en la clase que se la da: la criatura que tiene y hasta qué nivel de su lista puede cambiarla. */
export interface HuecoDeMascota {
    tipo: 'mascota';
    clave: string;
    mascota: TipoDeMascota;
    /** Cómo se llama en la web («Compañero animal», «Familiar», «Siervo infernal»: `textosDeLaMascota`); sin ella, la de la mascota. */
    etiqueta?: string;
    idClase: number;
    clase: string;
    tiene: CriaturaDelRasgo;
    /** El nombre que le puso («Colmillo»). */
    nombrePropio: string;
    /** El nivel de la elección: la nueva tiene que tener una fila de ese nivel de su lista o menos. */
    nivelEleccion: number;
    /**
     * El de las filas que abre una dote que tiene (Compañero elevado, Familiar mejorado), por el id de la dote: el nivel
     * efectivo que tenía al elegirla (su nivel en el registro; sin él, el de ahora).
     */
    nivelPorDote: Record<number, number>;
    /** Por qué no se puede reciclar; `null` si se puede. */
    motivo: string | null;
}

/** El cambio de la criatura: la nueva (con todas sus filas, para el motor), su nombre y lo que el amo gana de más con ella. */
export interface PlanMascota {
    tipo: 'mascota';
    hueco: HuecoDeMascota;
    pone: CriaturaDelRasgo;
    nombrePropio: string;
    criatura: CriaturaDeMascota;
    aptitudesNuevas: Array<{ nombre: string; extra: string; }>;
}

/** Las frases de cada mascota (las de la creación, `TEXTOS_COMPANERO`, `TEXTOS_FAMILIAR` y `TEXTOS_MONTURA`). */
const DE_LA_MASCOTA: Record<TipoDeMascota, { textos: TextosMascota; }> = {
    companero: { textos: TEXTOS_COMPANERO },
    familiar: { textos: TEXTOS_FAMILIAR },
    montura: { textos: TEXTOS_MONTURA },
};

/** «un compañero animal», «una montura». */
function unaMascota(textos: TextosMascota): string {
    return `${textos.femenino ? 'una' : 'un'} ${textos.mascota}`;
}

/** El nombre de la mascota para las frases («compañero animal», «familiar»). */
export function nombreDeLaMascota(tipo: TipoDeMascota): string {
    return DE_LA_MASCOTA[tipo].textos.mascota;
}

/** La plantilla de una criatura que se nombra: vacía sin ella o con un texto de relleno («No aplica», `textoVisible`). */
function plantillaVisible(criatura: Pick<CriaturaDelRasgo, 'plantilla'> | null | undefined): string {
    return textoVisible(criatura?.plantilla);
}

/** La criatura con su plantilla, si la tiene: «Lobo», «Lobo (Celestial)», «Gato (Básica)». */
export function nombreDeLaCriatura(criatura: Pick<CriaturaDelRasgo, 'nombre' | 'plantilla'>): string {
    const plantilla = plantillaVisible(criatura);
    return plantilla ? `${criatura.nombre} (${plantilla})` : `${criatura?.nombre ?? ''}`;
}

/**
 * Las dos criaturas del cambio, como la frase de la API: con su plantilla solo si no la comparten («Gato por Búho»,
 * «Lobo por Lobo (Celestial)»).
 */
export function nombresDelCambio(tiene: CriaturaDelRasgo, pone: CriaturaDelRasgo): [string, string] {
    if (normalizarTexto(plantillaVisible(tiene)) === normalizarTexto(plantillaVisible(pone)))
        return [tiene.nombre, pone.nombre];
    return [nombreDeLaCriatura(tiene), nombreDeLaCriatura(pone)];
}

/** La clave de una criatura de la mascota, como la de su catálogo (`claveDe`): su monstruo y su plantilla. */
function claveDeLaCriatura(criatura: Pick<CriaturaDelRasgo, 'idMonstruo' | 'idPlantilla'>): string {
    return `${toInt(criatura.idMonstruo)}:${Math.max(0, toInt(criatura.idPlantilla))}`;
}

/** La clave de una criatura del catálogo (`claveCompanero`, también la de la montura, o `claveFamiliar`): su monstruo y su plantilla. */
function claveDe(tipo: TipoDeMascota, criatura: CriaturaDeMascota | null | undefined): string {
    return tipo === 'familiar' ? claveFamiliar(criatura as FamiliarMonstruoDetalle) : claveCompanero(criatura as CompaneroMonstruoDetalle);
}

/** Las fuentes, el nivel efectivo y las listas de esa mascota en el motor (el personaje de antes de subir). */
function estadoDe(motor: NuevoPersonajeService, tipo: TipoDeMascota): EstadoMascota {
    return motor.getEstadoCuposDeLaMascota(tipo);
}

/** La fila de la lista con la que tiene esa criatura (la del compañero, la del familiar o la de la montura). */
function filaDe(motor: NuevoPersonajeService, tipo: TipoDeMascota, criatura: CriaturaDeMascota, estado: EstadoMascota) {
    if (tipo === 'companero')
        return resolverFilaCompanero(criatura as CompaneroMonstruoDetalle, estado, motor.idsDotesDelPersonaje());
    if (tipo === 'montura')
        return motor.resolverFilaDeLaMontura(criatura as MonturaDelPersonaje, estado as EstadoCuposMontura);
    return resolverFilaFamiliar(criatura as FamiliarMonstruoDetalle, estado, motor.idsDotesDelPersonaje());
}

/** La criatura del catálogo, con su nombre y el de su plantilla. */
export function criaturaDelRasgo(criatura: CriaturaDeMascota): CriaturaDelRasgo {
    const idPlantilla = Math.max(0, toInt(criatura?.Plantilla?.Id));
    return {
        idMonstruo: idDelMonstruo(criatura),
        idPlantilla,
        nombre: `${criatura?.Nombre ?? ''}`.trim(),
        plantilla: idPlantilla > 0 ? `${criatura?.Plantilla?.Nombre ?? ''}`.trim() : '',
    };
}

/**
 * Las mascotas del personaje (las de la ficha guardada, `entrada`), cada una en la primera clase que se la da (el motor,
 * recién hidratado: el personaje de antes de subir), con la criatura que tiene y el nivel de la elección: el `Nivel` más bajo
 * de las filas de su lista con las que la tiene (como la API) y, nunca por debajo, lo que aporta su clase en el nivel en que
 * se la da (el druida, 1; el explorador, que la da a 4 con la mitad, 2). Sin la clase, sin el catálogo o sin otra criatura en su lista hasta
 * ese nivel, con su motivo. Lo que depende de la que se va lo mira `motivoDeLaMascota` al elegir la nueva.
 */
export function huecosDeMascota(motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, catalogos: CatalogosDeMascotas): HuecoDeMascota[] {
    return (['companero', 'familiar', 'montura'] as const).flatMap((tipo): HuecoDeMascota[] => {
        const guardada = entrada[tipo];
        if (!guardada || toInt(guardada.idMonstruo) <= 0)
            return [];
        const { textos } = DE_LA_MASCOTA[tipo];
        const estado = estadoDe(motor, tipo);
        const fuente = estado.fuentesMascota[0] ?? null;
        const catalogo = catalogoDe(catalogos, tipo);
        const enElMotor = mascotaDelMotor(motor, tipo);
        const idPlantilla = Math.max(0, toInt(guardada.idPlantilla));
        const clave = claveDeLaCriatura({ idMonstruo: toInt(guardada.idMonstruo), idPlantilla });
        const delCatalogo = (catalogo ?? []).find((c) => claveDe(tipo, c) === clave) ?? null;
        const tiene: CriaturaDelRasgo = {
            idMonstruo: toInt(guardada.idMonstruo), idPlantilla,
            nombre: `${delCatalogo?.Nombre ?? enElMotor?.Monstruo_origen?.Nombre ?? guardada.nombre ?? ''}`.trim(),
            plantilla: idPlantilla > 0 ? `${delCatalogo?.Plantilla?.Nombre ?? enElMotor?.Plantilla?.Nombre ?? ''}`.trim() : '',
        };
        const base = {
            tipo: 'mascota' as const, clave: `mascota:${tipo}`, mascota: tipo, etiqueta: textosDeLaMascota(tipo, estado.fuentesMascota).etiqueta,
            idClase: toInt(fuente?.idClase), clase: `${fuente?.nombreClase ?? ''}`,
            tiene, nombrePropio: `${guardada.nombre ?? ''}`.trim(), nivelEleccion: 0, nivelPorDote: {},
        };
        if (!fuente)
            return [{ ...base, motivo: `Ninguna de sus clases le da ${unaMascota(textos)}.` }];
        if (!catalogo)
            return [{ ...base, motivo: `No se ha podido leer el catálogo de ${textos.listaDe}. Vuelve a intentarlo en unos segundos.` }];
        const conSusFilas = delCatalogo ?? enElMotor;
        const resuelta = conSusFilas ? filaDe(motor, tipo, conSusFilas, estado) : null;
        // El mínimo de las filas con las que la tiene (su plantilla y, si las hay, las de una dote suya), como la API.
        const deSuFila = Math.max(0, toInt(resuelta?.nivelMinimo));
        // Con el nivel en que su clase se la da, con sus niveles de sustitución (la comadreja del explorador kóbold, a 4.º).
        const nivelEleccion = Math.max(deSuFila, aportaAlDarla(fuente));
        const hueco: HuecoDeMascota = { ...base, nivelEleccion, nivelPorDote: nivelesPorDote(motor, tipo, catalogo, estado.nivelEfectivo), motivo: null };
        return [catalogoDelReciclaje(catalogo, hueco, estado).length > 0 ? hueco
            : { ...hueco, motivo: `No hay ${textos.femenino ? 'otra' : 'otro'} ${textos.mascota} en la lista de sus clases de nivel ${nivelEleccion} o menos.` }];
    });
}

/**
 * El nivel efectivo de la mascota cuando eligió cada dote que tiene y abre una fila del catálogo (Compañero elevado,
 * Familiar mejorado): con las clases de su registro hasta el nivel en que la eligió y lo que le sumaban las dotes apuntadas
 * hasta entonces (*Vínculo natural*, con el tope de su nivel de personaje de entonces: `dotesDelAmoAlNivel`); sin registro,
 * `ahora`.
 */
function nivelesPorDote(motor: NuevoPersonajeService, tipo: TipoDeMascota, catalogo: readonly CriaturaDeMascota[], ahora: number): Record<number, number> {
    const tiene = motor.idsDotesDelPersonaje();
    const ids = new Set(catalogo.flatMap((c) => (c?.Niveles_clase ?? []).map((f) => toInt(doteDeNivelClase(f)?.id))).filter((id) => id > 0 && tiene.has(id)));
    const pj = motor.PersonajeCreacion;
    const salida: Record<number, number> = {};
    ids.forEach((idDote) => {
        const dote = motor.dotesDelPersonaje().find((d) => toInt(d?.Dote?.Id) === idDote);
        const indice = motor.indiceNivelDeLaDote(idDote, toInt(dote?.Contexto?.Id_extra));
        if (indice === null || indice < 0) {
            salida[idDote] = ahora;
            return;
        }
        const niveles = nivelesDeClaseHasta(pj.Orden_niveles, indice);
        const clases = Array.from(niveles.keys()).map((id) => motor.claseDelCatalogo(id)).filter((c): c is Clase => !!c);
        const entonces = {
            ...pj, desgloseClases: clases.map((c) => ({ Id: toInt(c.Id), Nombre: `${c.Nombre}`, Nivel: niveles.get(toInt(c.Id)) ?? 0 })),
        } as Personaje;
        const delAmo = motor.dotesDelAmoAlNivel(indice);
        salida[idDote] = (tipo === 'companero' ? resolverEstadoCuposCompanero(entonces, clases, delAmo)
            : tipo === 'montura' ? resolverEstadoCuposMontura(entonces, clases, pj.Monturas, delAmo, toInt(delAmo.nivelPersonaje))
                : resolverEstadoCuposFamiliar(entonces, clases, delAmo)).nivelEfectivo;
    });
    return salida;
}

/** Hasta qué nivel vale una fila de la lista en el reciclaje: la que abre una dote que tiene, el de esa dote; las demás, el de la elección. */
function nivelDeLaFila(hueco: HuecoDeMascota, fila: MonstruoNivelClase): number {
    const dote = toInt(doteDeNivelClase(fila)?.id);
    const deLaDote = dote > 0 ? hueco.nivelPorDote?.[dote] : undefined;
    return deLaDote === undefined ? hueco.nivelEleccion : Math.max(hueco.nivelEleccion, deLaDote);
}

/**
 * Las criaturas que se ofrecen en lugar de la que tiene: las de la lista de sus clases con una fila del nivel de la
 * elección o menos (la que abre una dote que tiene, del nivel que tenía al elegirla; solo esas filas, para que el selector
 * las juzgue: su dote, su ajuste y su ataque base), sin la que tiene. El druida 6 que eligió un lobo a nivel 1 ve los de la
 * lista básica, no el bisonte; con Compañero elevado, también el lobo celestial.
 */
export function catalogoDelReciclaje<T extends CriaturaDeMascota>(catalogo: readonly T[], hueco: HuecoDeMascota,
    estado: ListasDeLaMascota): T[] {
    const tiene = claveDeLaCriatura(hueco.tiene);
    return (catalogo ?? [])
        .filter((c) => claveDe(hueco.mascota, c) !== tiene)
        .map((c) => ({
            ...c,
            // Las de sus listas: con las que abren sus aptitudes y, de una lista propia, solo las suyas (R8, tanda 1b).
            Niveles_clase: filasDeSusListas(c, estado).filter((f: MonstruoNivelClase) => toInt(f?.Nivel) >= 0 && toInt(f.Nivel) <= nivelDeLaFila(hueco, f)),
        }))
        .filter((c) => c.Niveles_clase.length > 0);
}

/** Los filtros del selector en el reciclaje: el homebrew, el nivel (el compañero) y la plantilla (el familiar); la montura, el homebrew. */
export interface FiltrosDelSelectorDeMascota {
    incluirHomebrew: boolean;
    nivelSeleccionado?: number | null;
    plantillaSeleccionada?: number | null;
}

/** Las entradas del selector del compañero de la creación en el reciclaje (`entradasDelSelectorCompanero`), con el personaje de antes de subir. */
export function entradasDelCompaneroReciclado(motor: NuevoPersonajeService, hueco: HuecoDeMascota, catalogo: readonly CompaneroMonstruoDetalle[],
    filtros: FiltrosDelSelectorDeMascota): EntradasSelectorCompanero {
    const estado = motor.getEstadoCuposCompanero();
    return entradasDelSelectorCompanero({
        companeros: catalogoDelReciclaje(catalogo, hueco, estado), estado, incluirHomebrew: filtros.incluirHomebrew,
        alineamientoPersonaje: `${motor.PersonajeCreacion.Alineamiento ?? ''}`.trim(), dotesPersonaje: motor.idsDotesDelPersonaje(),
        nivelSeleccionado: filtros.nivelSeleccionado ?? null,
    });
}

/** Las entradas del selector del familiar de la creación en el reciclaje (`entradasDelSelectorFamiliar`), con el personaje de antes de subir. */
export function entradasDelFamiliarReciclado(motor: NuevoPersonajeService, hueco: HuecoDeMascota, catalogo: readonly FamiliarMonstruoDetalle[],
    filtros: FiltrosDelSelectorDeMascota): EntradasSelectorFamiliar {
    const estado = motor.getEstadoCuposFamiliar();
    return entradasDelSelectorFamiliar({
        familiares: catalogoDelReciclaje(catalogo, hueco, estado), estado, incluirHomebrew: filtros.incluirHomebrew,
        alineamientoPersonaje: `${motor.PersonajeCreacion.Alineamiento ?? ''}`.trim(), dotesPersonaje: motor.idsDotesDelPersonaje(),
        plantillaSeleccionada: filtros.plantillaSeleccionada ?? null,
    });
}

/**
 * Las entradas del selector de la montura en el reciclaje (`entradasDelSelectorDeMontura` del motor: su fila con el tamaño
 * del amo y las listas que cierran), con el personaje de antes de subir.
 */
export function entradasDeLaMonturaReciclada(motor: NuevoPersonajeService, hueco: HuecoDeMascota, catalogo: readonly MonturaDelPersonaje[],
    filtros: FiltrosDelSelectorDeMascota): EntradasSelectorMontura {
    return motor.entradasDelSelectorDeMontura(catalogoDelReciclaje(catalogo, hueco, motor.getEstadoCuposMontura()), filtros.incluirHomebrew);
}

/**
 * En el motor: la mascota que tiene se va (con lo que su amo lleva por ella) y entra `criatura` con su nombre, como al
 * elegirla en la creación (con los valores y las aptitudes de su nivel de ahora). `razon`, si no se puede.
 */
export function cambiarMascotaEnElMotor(motor: NuevoPersonajeService, tipo: TipoDeMascota, criatura: CriaturaDeMascota, nombre: string)
    : { registrado: boolean; razon: string; } {
    const copia = JSON.parse(JSON.stringify(criatura));
    if (tipo === 'companero') {
        motor.quitarCompanero();
        const r = motor.registrarCompaneroSeleccionado(copia, nombre);
        return { registrado: r.registrado, razon: `${r.razon ?? ''}` };
    }
    if (tipo === 'montura') {
        motor.quitarMontura();
        const r = motor.registrarMonturaSeleccionada(copia, nombre);
        return { registrado: r.registrado, razon: `${r.razon ?? ''}` };
    }
    motor.quitarFamiliar();
    const r = motor.registrarFamiliarSeleccionado(copia, nombre);
    return { registrado: r.registrado, razon: `${r.razon ?? ''}` };
}

/** El plan del cambio en el motor (ya elegido). `false` si no se puede. */
export function aplicarMascotaAlMotor(motor: NuevoPersonajeService, plan: PlanMascota): boolean {
    return cambiarMascotaEnElMotor(motor, plan.hueco.mascota, plan.criatura, plan.nombrePropio).registrado;
}

/**
 * El plan de cambiar la mascota del hueco por `criatura` (la elegida en el selector, con todas sus filas): lo hace en el
 * motor para ver si se puede y qué gana el amo con ella que no tenía (otra tabla del familiar), y lo deja como estaba.
 */
export function planDeLaMascota(motor: NuevoPersonajeService, hueco: HuecoDeMascota, criatura: CriaturaDeMascota, nombre: string)
    : { plan: PlanMascota; motivo: null; } | { plan: null; motivo: string; } {
    const pj = motor.PersonajeCreacion;
    const antes = (pj.Claseas ?? []).map((e) => ({ nombre: `${e?.Nombre ?? ''}`, extra: `${e?.Extra ?? ''}` }));
    const estado = motor.exportarEstadoSubida();
    try {
        const cambio = cambiarMascotaEnElMotor(motor, hueco.mascota, criatura, nombre);
        if (!cambio.registrado)
            return { plan: null, motivo: cambio.razon || `No puede tener esa criatura como ${nombreDeLaMascota(hueco.mascota)}.` };
        const mismo = (a: { nombre: string; extra: string; }, b: { nombre: string; extra: string; }) =>
            normalizarTexto(a.nombre) === normalizarTexto(b.nombre) && normalizarTexto(a.extra) === normalizarTexto(b.extra);
        const aptitudesNuevas = (motor.PersonajeCreacion.Claseas ?? []).map((e) => ({ nombre: `${e?.Nombre ?? ''}`, extra: `${e?.Extra ?? ''}` }))
            .filter((e) => !antes.some((x) => mismo(x, e)));
        return {
            motivo: null,
            plan: { tipo: 'mascota', hueco, pone: criaturaDelRasgo(criatura), nombrePropio: `${nombre ?? ''}`.trim(), criatura, aptitudesNuevas },
        };
    } finally {
        motor.restaurarEstadoSubida(estado);
    }
}

/**
 * Lo que cambia solo con la mascota, para «Lo que cambia» (los valores de su nivel; del compañero y de la montura, lo que
 * eligen con sus DG otra vez).
 */
export function derivadosDeLaMascota(plan: PlanMascota): DerivadoDelRasgo[] {
    const ahora = plan.hueco.mascota === 'companero'
        ? `Los de ${plan.pone.nombre} a su nivel: DG adicionales, trucos, Fuerza, Destreza, armadura natural y aptitudes; sus rangos, de nuevo`
        : plan.hueco.mascota === 'montura'
            ? `Los de ${plan.pone.nombre} a su nivel: DG adicionales, armadura natural, Fuerza, Inteligencia, resistencia a conjuros y aptitudes; sus rangos, de nuevo`
            : `Los de ${plan.pone.nombre} al nivel de su amo: armadura natural, Inteligencia, resistencia a conjuros, PG, ataque y aptitudes`;
    return [{ que: 'Lo que cambia solo', antes: `Los de ${plan.hueco.tiene.nombre}`, ahora }];
}

/**
 * La `entrada` con la mascota nueva: la del cuerpo del motor después del cambio (`motor.despues`, con los valores de su
 * nivel; el familiar, con la mitad de los PG de su amo de la ficha) y, en las colecciones del amo, lo que gana o pierde con
 * ella (las aptitudes de su vínculo, Alerta). Las elecciones de los niveles no cambian: el registro no apunta la mascota.
 */
export function fichaConLaMascota(entrada: PersonajeCreateRequestDto, plan: PlanMascota,
    motor: { antes: PersonajeCreateRequestDto; despues: PersonajeCreateRequestDto; } | null | undefined): PersonajeCreateRequestDto {
    const ficha: PersonajeCreateRequestDto = JSON.parse(JSON.stringify(entrada));
    if (!motor)
        return ficha;
    const despues: PersonajeCreateRequestDto = JSON.parse(JSON.stringify(motor.despues));
    if (plan.hueco.mascota === 'companero' && despues.companero)
        ficha.companero = despues.companero;
    if (plan.hueco.mascota === 'montura' && despues.montura)
        ficha.montura = despues.montura;
    // Sus PG, la mitad de los del amo (los suyos si toma los mayores), como en la subida (`familiarConLoDelMotor`).
    if (plan.hueco.mascota === 'familiar' && despues.familiar)
        ficha.familiar = familiarConLoDelMotor(despues.familiar, undefined, despues.familiar, toInt(entrada.personaje?.puntosGolpe));
    ficha.colecciones = { ...(ficha.colecciones ?? {}) };
    conLasAptitudesYDotesDelMotor(ficha.colecciones, motor.antes.colecciones, motor.despues.colecciones);
    return ficha;
}

/**
 * La ficha de la subida con los rangos del compañero nuevo (los que se repartieron otra vez en la subida, del cuerpo del
 * motor `despues`), sus dotes, sus mejoras y las características que cambian con ellas: el reciclaje las elige de nuevo. La
 * montura nueva, entera como la deja el motor (`monturaParaGuardar`: su tabla a su nivel y lo que eligió con sus DG).
 */
export function conLosRangosDelCompaneroNuevo(ficha: PersonajeCreateRequestDto, plan: PlanMascota | null | undefined,
    despues: PersonajeCreateRequestDto): PersonajeCreateRequestDto {
    if (plan?.hueco.mascota === 'montura' && ficha.montura && despues.montura)
        return { ...ficha, montura: JSON.parse(JSON.stringify(despues.montura)) };
    if (plan?.hueco.mascota !== 'companero' || !ficha.companero || !despues.companero)
        return ficha;
    // Con lo que elige con sus DG (contrato: «Las dotes y las mejoras que elige el compañero»): sus dotes y sus mejoras.
    return {
        ...ficha,
        companero: {
            ...ficha.companero,
            habilidades: JSON.parse(JSON.stringify(despues.companero.habilidades ?? [])),
            dotes: JSON.parse(JSON.stringify(despues.companero.dotes ?? [])),
            mejoras: JSON.parse(JSON.stringify(despues.companero.mejoras ?? [])),
            fuerza: despues.companero.fuerza,
            destreza: despues.companero.destreza,
            inteligencia: despues.companero.inteligencia,
        },
    };
}

/** El cuerpo `reciclaje` de la mascota (contrato, «La mascota: el compañero animal o el familiar»). */
export function reciclajeDeLaMascota(plan: PlanMascota) {
    const ref = (c: CriaturaDelRasgo) => ({ idMonstruo: c.idMonstruo, idPlantilla: Math.max(0, c.idPlantilla) });
    return {
        tipo: 'rasgo' as const, hueco: { idClase: plan.hueco.idClase, mascota: plan.hueco.mascota },
        quita: { mascota: ref(plan.hueco.tiene) }, pone: { mascota: ref(plan.pone) },
    };
}
