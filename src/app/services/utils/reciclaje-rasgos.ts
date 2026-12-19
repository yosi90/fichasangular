import { Clase } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { EspecialClaseDetalle, EspecialDoteDeLista } from 'src/app/interfaces/especial';
import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import type {
    CambioDeRasgoEnElMotor, DoteSeleccionConfirmada, DoteSelectorCandidato, FilaDeTablaDeClase, NuevoPersonajeService,
} from 'src/app/services/nuevo-personaje.service';
import { conocidoDeLaClase } from 'src/app/services/nuevo-personaje.service';
import { extrasDeLaAptitudConSusReglas, extrasElegiblesEspecial, motivoFueraDeLaListaDeLaAptitud, ReglasDeLosExtrasDeAptitud } from './aptitudes-clase';
import { indiceDeLaAptitud, sacarDoteDeLaFicha, sacarPrimero, sinDecisionesDeDotesQueNoTiene } from './correccion-ficha';
import { esLaEleccion, esLaEleccionDelAumento, esLaSeleccionDelAumento, nivelDelOrden, origenDeNivelDeClase, origenDelAumentoDeLanzador } from './niveles-creacion';
import type { ConocidoAprendible, GrupoDeAprendibles } from './reciclaje-nivel-sustitucion';
import { extraComparable, mismoExtra, normalizarTexto, toArray, toInt } from './normalizacion';
import { tieneTextoVisible } from './texto-visible';

/*
 * El reciclaje de un rasgo de clase (R3; *Manual del jugador II*, págs. 194-195, tabla 8-2; contrato en
 * `docs/publica/endpoints/personajes.md`, «Subida de nivel», «El reciclaje», `rasgo`; dictamen del máster de Rol del
 * 2026-11-20 en el roadmap de sesiones). Un hueco es una elección de la tabla de una clase que el personaje tiene: un grupo
 * opcional con dos o más opciones posibles en ese nivel (el estilo de combate del explorador, las dotes adicionales del
 * monje y del mago…) o una aptitud con el extra «Elegir» (el gran arcano del archimago). Qué eligió se deduce por lo que
 * tiene (las fichas de antes no tienen registro). Se cambia por otra opción del mismo hueco; lo que su tabla da por la
 * opción (las dotes con `id_especial_requerido` o `id_dote_requerida` hasta su nivel de clase de ahora) cambia solo, y lo
 * que depende de la antigua y se eligió después bloquea. Nada sale de un nombre ni de un id fijo: todo, de los datos.
 */

/** Una aptitud o una dote de un hueco, con sus nombres. */
export interface ElementoDeRasgo {
    id: number;
    idExtra: number;
    nombre: string;
    extra: string;
    /** La energía que da el extra elegido (tanda 8y: la especialidad elemental, los terrenos planarios), si da una. */
    energia?: { Id: number; Nombre: string; } | null;
}

/** Una dote del personaje en un hueco, con su origen (el de la ficha). */
export interface DoteDelRasgo extends ElementoDeRasgo {
    origen: string;
}

/**
 * El aumento de lanzador que gana o pierde una opción del grupo que lo decide (los siervos de Orcus y de Demogorgon; E5 de
 * la revisión del máster de la tanda 10): su posición en el nivel (`indiceAumento`) y su clase objetivo (0, sin ella: el
 * que no fue a ninguna), con su nombre del catálogo.
 */
export interface AumentoDelRasgo {
    gana: boolean;
    indice: number;
    idClaseObjetivo: number;
    claseObjetivo: string;
}

/** Una opción de un hueco: una aptitud de la tabla, una dote de la tabla o una aptitud que da a elegir una dote. */
export interface OpcionDeRasgo {
    /** Única en su hueco: la fila de la tabla y, con «Elegir», el extra. */
    clave: string;
    tipoFila: 'dote' | 'especial';
    especial: ElementoDeRasgo | null;
    dote: ElementoDeRasgo | null;
    /** La aptitud da a elegir una dote (`Otorga_dote`: la «Dote adicional» del mago), de su tipo (`null`, de cualquiera). */
    daDote: { tipo: string | null; listaDotes?: EspecialDoteDeLista[] | null; } | null;
    /** Su `id_interno` en la tabla de la clase (0 sin él). */
    idInterno: number;
    /** Si es una fila «Elegir»: su aptitud se guarda con la clase de la elección (tanda 8x). */
    elegir: boolean;
    /** Por qué no se puede poner; `null` si se puede. */
    motivo: string | null;
    /** El aumento de lanzador que gana o pierde con ella (con el que gana, una opción por clase objetivo); sin él, ninguno. */
    aumento?: AumentoDelRasgo;
}

/** Un hueco de rasgo de clase del personaje: qué tiene y qué otras opciones hay en él. */
export interface HuecoDeRasgo {
    clave: string;
    idClase: number;
    clase: string;
    nivelClase: number;
    /** El grupo opcional de la tabla, o `null` en una aptitud con «Elegir». */
    grupo: number | null;
    /** La aptitud con «Elegir», o `null` en un grupo. */
    idEspecial: number | null;
    /** Lo que tiene en el hueco. */
    tiene: OpcionDeRasgo;
    /**
     * Con «Elegir», la clase con la que se guardó el extra que tiene (C1 de la revisión del máster de la 8x); 0 sin ella (las
     * fichas de antes) y en un grupo.
     */
    claseDeLaEleccion: number;
    /** La dote que tiene en el hueco: la de la tabla o la que eligió con la aptitud, con su origen; `null` sin dote. */
    doteQueTiene: DoteDelRasgo | null;
    /** Si la aptitud que tiene la da también otro hueco (la dote adicional del mago a 5 y a 10): no se quita. */
    aptitudCompartida: boolean;
    /** Las opciones que puede poner en su lugar (las que no, con su motivo). */
    opciones: OpcionDeRasgo[];
    /** El índice de su nivel en el registro (`Orden_niveles`), con cuyo estado se juzga la dote nueva; `null` si no está. */
    indiceNivel: number | null;
    /** Por qué no se puede reciclar; `null` si se puede. */
    motivo: string | null;
    /**
     * Con «Elegir», la dote con cuyas energías se elige su extra (`Energia_de_la_dote`, tanda 8y: la especialidad elemental,
     * con *Sustitución de energía*); sin ella, no está. Al reciclar esa dote, la aptitud la necesita (C2 de la revisión del
     * máster de la 8y).
     */
    energiaDeLaDote?: number;
    /**
     * Con «Elegir» en una aptitud de una sola elección (`Una_eleccion`, tanda 11, C2 de la revisión del máster): las de una
     * sola elección que toman su extra de ella (`Extras_de`), que cambian con ella (la expulsión del clérigo, con la energía
     * de su conversión espontánea; `derivadasDelCambio`). Sin ellas, no está.
     */
    mismaEleccion?: Array<{ id: number; nombre: string; extras: ReadonlyMap<number, string>; }>;
    /** Lo que la web no puede comprobar al reciclarlo (`Aviso_al_reciclar`, E5): se enseña y no bloquea. Sin él, no está. */
    aviso?: string;
}

/** Una fila de lo que cambia al reciclar el rasgo, con sus nombres para el resumen; `derivado`, lo que cambia solo. */
export interface CambioDeRasgo extends CambioDeRasgoEnElMotor {
    derivado: boolean;
    nombreQuita: string;
    nombrePone: string;
}

/** La dote elegida con la aptitud que la da (la nueva «Dote adicional» del mago): la selección y la dote, con su origen. */
export interface DoteElegidaEnElRasgo {
    seleccion: DoteSeleccionConfirmada;
    dote: DoteDelRasgo;
}

/** Lo que se elige al reciclar un rasgo: el hueco, la opción nueva, la dote que elige con ella y lo que cambia. */
export interface PlanRasgo {
    tipo: 'rasgo';
    hueco: HuecoDeRasgo;
    pone: OpcionDeRasgo;
    doteElegida: DoteElegidaEnElRasgo | null;
    /** Lo que cambia en el motor y en la ficha, sin la dote elegida (va por el selector): lo de la opción y lo derivado. */
    cambios: CambioDeRasgo[];
    /**
     * Con el aumento de lanzador que gana (`pone.aumento`), los conocidos de más que le da a su clase objetivo, por grupo
     * (los elige el jugador, como en el nivel de sustitución), y los que aprende; sin ellos, ninguno.
     */
    aprendibles?: GrupoDeAprendibles[];
    aprendidos?: ConocidoAprendible[];
}

/** El nombre de una aptitud o una dote con su extra, si tiene algo que enseñar (`tieneTextoVisible`): «Dote adicional (Metamágica)». */
export function nombreConExtra(elemento: Pick<ElementoDeRasgo, 'idExtra' | 'nombre' | 'extra'> | null | undefined): string {
    if (!elemento)
        return '';
    const extra = `${elemento.extra ?? ''}`.trim();
    return elemento.idExtra > 0 && tieneTextoVisible(extra) ? `${elemento.nombre} (${extra})` : elemento.nombre;
}

/**
 * El nombre de una opción; con la dote que se eligió con ella, la aptitud y la dote, como la frase de la API («Dote adicional
 * (Potenciar conjuro)»).
 */
export function nombreDeOpcion(opcion: OpcionDeRasgo, dote?: ElementoDeRasgo | null): string {
    if (dote && opcion.especial)
        return `${opcion.especial.nombre} (${nombreConExtra(dote)})`;
    const nombre = nombreConExtra(opcion.especial) || nombreConExtra(opcion.dote);
    return opcion.aumento?.gana ? `${nombre}: ${fraseDelAumento(opcion.aumento)}` : nombre;
}

/** «+1 nivel de lanzador de clérigo» o «sin el +1 nivel de lanzador de clérigo», como la frase de la API. */
export function fraseDelAumento(aumento: AumentoDelRasgo): string {
    const de = aumento.claseObjetivo ? ` de ${aumento.claseObjetivo.toLowerCase()}` : '';
    return aumento.gana ? `+1 nivel de lanzador${de}` : `sin el +1 nivel de lanzador${de}`;
}

/** Lo que tiene en el hueco, con su nombre («Combate con dos armas»; «Dote adicional (Potenciar conjuro)»). */
export function nombreDeLoQueTiene(hueco: HuecoDeRasgo): string {
    return nombreDeOpcion(hueco.tiene, hueco.tiene.daDote ? hueco.doteQueTiene : null);
}

/** Una aptitud que tiene, con la clase con la que eligió su extra (`Id_clase`; 0 sin ella). */
interface EspecialQueTiene extends ElementoDeRasgo { usada: boolean; idClase: number; }
interface DoteQueTiene extends DoteDelRasgo { usada: boolean; }

/**
 * Si una dote del catálogo es del tipo (`null`, cualquiera), como en el selector de dotes (`cumpleRestriccionTipoDote`).
 * Con la lista cerrada de la aptitud (tanda 8g, dictamen B), una de ellas, también por su extra (E5 de la revisión de la
 * 8g: la *Soltura con un arma (arco largo)* del mago elfo, no la de otra arma).
 */
export function esDelTipo(motor: NuevoPersonajeService, idDote: number, tipo: string | null, lista: EspecialDoteDeLista[] | null = null,
    idExtra: number | null = null): boolean {
    if (lista && motivoFueraDeLaListaDeLaAptitud(lista, idDote, '', idExtra) !== null)
        return false;
    if (tipo === null)
        return true;
    const dote = motor.doteDelCatalogo(idDote);
    return !!dote && motor.cumpleRestriccionTipoDote(dote, tipo);
}

/** La opción de una fila (con «Elegir», la de un extra). */
function opcionDeFila(fila: FilaDeTablaDeClase, extra?: { id: number; nombre: string; energia?: { Id: number; Nombre: string; } | null; }): OpcionDeRasgo {
    const elemento: ElementoDeRasgo = {
        id: fila.id, idExtra: extra ? extra.id : fila.idExtra, nombre: fila.nombre, extra: extra ? extra.nombre : fila.extra,
        ...(extra?.energia ? { energia: extra.energia } : {}),
    };
    return {
        clave: `${fila.tipo}:${fila.id}:${fila.idInterno}:${extra ? extra.id : fila.idExtra}`,
        tipoFila: fila.tipo,
        especial: fila.tipo === 'especial' ? elemento : null,
        dote: fila.tipo === 'dote' ? elemento : null,
        daDote: fila.otorgaDote ? { tipo: fila.tipoDeDote, ...(fila.listaDotes ? { listaDotes: fila.listaDotes } : {}) } : null,
        idInterno: fila.idInterno,
        elegir: fila.elegir,
        motivo: fila.motivoActitud,
    };
}

/**
 * Los huecos de rasgo de clase del personaje (el motor recién hidratado, el personaje de antes de subir), nivel a nivel de
 * cada clase que tiene, con lo que eligió en cada uno y las demás opciones. `aptitudes`: el detalle de las aptitudes con
 * «Elegir» (`GET /clases/habilidades/{id}`), para sus opciones; sin él, el hueco sale sin opciones y con su motivo. El
 * motivo de lo que depende de lo que tiene lo pone `rasgosParaReciclar` (`reciclaje.ts`).
 */
export function huecosDeRasgo(motor: NuevoPersonajeService, aptitudes: ReadonlyMap<number, EspecialClaseDetalle | null> = new Map()): HuecoDeRasgo[] {
    const pj = motor.PersonajeCreacion;
    const especiales: EspecialQueTiene[] = (pj.Claseas ?? []).map((e) => ({
        id: toInt(e?.Id), idExtra: extraComparable(e?.Id_extra), nombre: `${e?.Nombre ?? ''}`, extra: `${e?.Extra ?? ''}`, usada: false,
        idClase: toInt(e?.Id_clase), ...((e as any)?.Energia ? { energia: (e as any).Energia } : {}),
    })).filter((e) => e.id > 0);
    const dotes: DoteQueTiene[] = motor.dotesDelPersonaje().map((d) => ({
        id: toInt(d?.Dote?.Id), idExtra: extraComparable(d?.Contexto?.Id_extra), nombre: `${d?.Dote?.Nombre ?? ''}`,
        extra: toInt(d?.Contexto?.Id_extra) > 0 ? `${d?.Contexto?.Extra ?? ''}` : '', origen: `${(d?.Contexto as any)?.Origen ?? ''}`, usada: false,
    })).filter((d) => d.id > 0);
    const orden = pj.Orden_niveles ?? [];
    const huecos: HuecoDeRasgo[] = [];
    // Las reglas que atan el extra de una aptitud a otra, las mismas que al elegirlo (C2 de la revisión del máster de la
    // 8y): la especialidad elemental, solo con una energía de *Sustitución de energía*; la familiaridad con el terreno
    // planario, sin repetir un terreno de la otra. Cada opción, con la energía que da.
    const reglas = motor.reglasDeLosExtrasDeAptitud();

    (pj.desgloseClases ?? []).filter((c) => toInt(c?.Nivel) > 0).forEach((entrada) => {
        const clase = motor.claseDelCatalogo(toInt(entrada?.Id));
        if (!clase)
            return;
        const idClase = toInt(clase.Id);
        for (let n = 1; n <= toInt(entrada?.Nivel); n++) {
            const filas = motor.filasDeLaTablaDeClase(clase, n);
            const indice = orden.findIndex((o) => toInt(o?.idClase) === idClase && toInt(o?.nivelClase) === n);
            const base = { idClase, clase: `${clase.Nombre}`, nivelClase: n, indiceNivel: indice >= 0 ? indice : null };
            const origenDeNivel = origenDeNivelDeClase(clase.Nombre, n);
            const origenDeAptitud = normalizarTexto(motor.origenDeLaDoteDeAptitud(origenDeNivel));
            const conOrigen = (d: DoteQueTiene, origen: string) => normalizarTexto(d.origen) === normalizarTexto(origen);
            // La aptitud elegida con esta clase o sin clase (las fichas de antes): la de otra clase no es de su tabla (C1 y E1 de
            // la revisión del máster de la 8x).
            const deEstaClase = (e: EspecialQueTiene) => e.idClase <= 0 || e.idClase === idClase;
            const conOrigenDeAptitud = (d: DoteQueTiene) => normalizarTexto(d.origen) === origenDeAptitud
                || normalizarTexto(d.origen).startsWith(`${origenDeAptitud} (`);

            /** El hueco de una aptitud con «Elegir» que tiene (`especial`, la suya), con los extras que puede poner. */
            const huecoElegir = (fila: FilaDeTablaDeClase, especial: EspecialQueTiene, k: number | string): HuecoDeRasgo => {
                const tiene = opcionDeFila(fila, { id: especial.idExtra, nombre: especial.extra, energia: especial.energia });
                const detalle = aptitudes.get(fila.id) ?? null;
                const idDoteDeLaEnergia = toInt(detalle?.Energia_de_la_dote?.Id);
                const unaEleccion = detalle?.Una_eleccion === true;
                // La de una sola elección que toma su extra de otra que tiene se recicla con aquella (la expulsión, con la
                // conversión espontánea; tanda 11).
                const origen = unaEleccion ? toArray(detalle?.Extras_de).find((o) => especiales.some((e) => e.id === toInt(o?.Id))) : undefined;
                // Una de una sola elección se juzga sin lo que tiene con ella, que es lo que cambia.
                const sinElla = unaEleccion ? reglasSinLaAptitud(reglas, fila.id) : reglas;
                const opciones = detalle && !origen
                    ? extrasDeLaAptitudConSusReglas(detalle, sinElla, unaEleccion ? [] : motor.idsExtraDeAptitud(fila.id, idClase), n)
                        .filter((x) => !unaEleccion || x.id !== especial.idExtra)
                        .map((x) => ({ ...opcionDeFila(fila, x), motivo: null }))
                    : [];
                const mismaEleccion = unaEleccion ? Array.from(aptitudes.values())
                    .filter((a): a is EspecialClaseDetalle => !!a && a.Una_eleccion === true && toInt(a.Id) !== fila.id
                        && toArray(a.Extras_de).some((o) => toInt(o?.Id) === fila.id))
                    .map((a) => ({ id: toInt(a.Id), nombre: `${a.Nombre ?? ''}`, extras: new Map(extrasElegiblesEspecial(a).map((x) => [x.id, x.nombre] as const)) })) : [];
                const aviso = `${detalle?.Aviso_al_reciclar ?? ''}`.trim();
                return {
                    ...base, clave: `${idClase}:${n}:e${fila.id}:${k}`, grupo: null, idEspecial: fila.id, tiene, claseDeLaEleccion: especial.idClase, doteQueTiene: null,
                    aptitudCompartida: false, opciones,
                    motivo: origen ? `${fila.nombre} toma su extra de ${origen.Nombre}: se recicla con ella.`
                        : detalle ? (opciones.length ? null : `No hay otro extra que elegir en ${fila.nombre}.`) : `No se han podido leer las opciones de ${fila.nombre}.`,
                    ...(idDoteDeLaEnergia > 0 ? { energiaDeLaDote: idDoteDeLaEnergia } : {}),
                    ...(mismaEleccion.length ? { mismaEleccion } : {}),
                    ...(aviso ? { aviso } : {}),
                };
            };
            /** Un hueco por cada elección de la fila (`Elecciones`: las dos energías del brujo arcano), con las de esta clase. */
            const elegirDeEstaFila = (fila: FilaDeTablaDeClase, k: number) => {
                for (let i = 0; i < Math.max(1, fila.elecciones); i++) {
                    const sinUsar = (e: EspecialQueTiene) => !e.usada && e.id === fila.id && e.idExtra > 0;
                    const especial = especiales.find((e) => sinUsar(e) && e.idClase === idClase) ?? especiales.find((e) => sinUsar(e) && e.idClase <= 0);
                    if (!especial)
                        return;
                    especial.usada = true;
                    huecos.push(huecoElegir(fila, especial, i === 0 ? k : `${k}#${i + 1}`));
                }
            };

            /** Lo que eligió en el grupo, por lo que tiene: primero lo que lleva el origen de este nivel. */
            const queTiene = (posibles: FilaDeTablaDeClase[]): { fila: FilaDeTablaDeClase; especial: EspecialQueTiene | null; dote: DoteQueTiene | null; } | null => {
                const doteDeFila = (f: FilaDeTablaDeClase, origen: boolean) => dotes.find((d) => !d.usada && d.id === f.id
                    && (f.idExtra <= 0 || mismoExtra(d.idExtra, f.idExtra)) && (!origen || conOrigen(d, origenDeNivel)));
                const especialDeFila = (f: FilaDeTablaDeClase) => especiales.find((e) => e.id === f.id
                    && (f.elegir ? e.idExtra > 0 && !e.usada && deEstaClase(e) : mismoExtra(e.idExtra, f.idExtra) && (f.otorgaDote || !e.usada)));
                const doteDeAptitud = (f: FilaDeTablaDeClase, origen: boolean) => dotes.find((d) => !d.usada && esDelTipo(motor, d.id, f.tipoDeDote, f.listaDotes ?? null, d.idExtra)
                    && (origen ? conOrigenDeAptitud(d) : normalizarTexto(d.origen).includes(normalizarTexto(`${clase.Nombre}`))));
                const usar = (fila: FilaDeTablaDeClase, especial: EspecialQueTiene | null, dote: DoteQueTiene | null) => {
                    if (especial && !fila.otorgaDote)
                        especial.usada = true;
                    if (dote)
                        dote.usada = true;
                    return { fila, especial, dote };
                };
                for (const origen of [true, false]) {
                    for (const f of posibles) {
                        if (f.tipo === 'dote') {
                            const dote = doteDeFila(f, origen);
                            if (dote)
                                return usar(f, null, dote);
                        } else if (f.otorgaDote) {
                            const especial = especialDeFila(f);
                            const dote = especial ? doteDeAptitud(f, origen) : undefined;
                            if (especial && dote)
                                return usar(f, especial, dote);
                        } else if (!origen) {
                            const especial = especialDeFila(f);
                            if (especial)
                                return usar(f, especial, null);
                        }
                    }
                }
                return null;
            };

            /** Las opciones de una fila del grupo para poner en lugar de `tiene` (con «Elegir», una por extra). */
            const opcionesDeFila = (f: FilaDeTablaDeClase, tiene: OpcionDeRasgo): OpcionDeRasgo[] => {
                // La misma aptitud que da una dote sí: otra dote de su tipo (otra metamágica, MJ pág. 48).
                if (mismaFila(opcionDeFila(f), tiene) && !f.otorgaDote)
                    return [];
                if (f.elegir) {
                    const detalle = aptitudes.get(f.id) ?? null;
                    if (!detalle)
                        return [{ ...opcionDeFila(f), motivo: f.motivoActitud ?? `No se han podido leer las opciones de ${f.nombre}.` }];
                    return extrasDeLaAptitudConSusReglas(detalle, reglas, motor.idsExtraDeAptitud(f.id, idClase), n).map((x) => opcionDeFila(f, x));
                }
                const opcion = opcionDeFila(f);
                if (opcion.motivo || f.otorgaDote)
                    return [opcion];
                // Una aptitud repetible (la de los conjuros del siervo, una por nivel) sí, aunque la tenga de otro nivel (E5).
                const yaLaTiene = f.tipo === 'dote'
                    ? dotes.some((d) => d.id === f.id && (f.idExtra <= 0 || mismoExtra(d.idExtra, f.idExtra)))
                    : !f.repetible && especiales.some((e) => e.id === f.id && mismoExtra(e.idExtra, f.idExtra));
                return [{ ...opcion, motivo: yaLaTiene ? 'Ya la tiene.' : null }];
            };

            /**
             * El grupo que decide un aumento de lanzador (los siervos) se recicla, como en la API (E5 de la revisión del máster
             * de la tanda 10; MJ II, págs. 194-195). La opción que lo quita lo pierde, salvo que con él aprendiera conjuros de
             * su clase objetivo en ese nivel (las elecciones `conjuro` y `conjuro_olvidado` de su registro) o no haya registro;
             * la que lo pone sale una vez por clase lanzadora a la que puede ir (una que tuviera antes de ese nivel: *Libro de
             * oscuridad vil*, pág. 72).
             */
            const conElAumento = (opciones: OpcionDeRasgo[], tiene: OpcionDeRasgo, posibles: FilaDeTablaDeClase[]): OpcionDeRasgo[] => {
                const internos = posibles.filter((f) => f.tipo === 'especial' && f.idInterno > 0).map((f) => f.idInterno);
                const aumento = motor.aumentoDeLanzadorQuePideUnaAptitud(idClase, n, internos);
                if (!aumento)
                    return opciones;
                const loPide = (o: OpcionDeRasgo) => o.tipoFila === 'especial' && o.idInterno === aumento.requerido;
                const registro = indice >= 0 ? orden[indice] : null;
                return opciones.flatMap((o): OpcionDeRasgo[] => {
                    if (loPide(o) === loPide(tiene))
                        return [o];
                    if (!loPide(o)) {
                        const objetivo = aumento.idClaseObjetivo;
                        const nombre = objetivo > 0 ? `${motor.claseDelCatalogo(objetivo)?.Nombre ?? ''}` : '';
                        const aprendio = objetivo > 0 && (registro?.elecciones ?? []).some((e) => (e?.tipo === 'conjuro' || e?.tipo === 'conjuro_olvidado')
                            && toInt(e?.idExtra) === objetivo);
                        const motivo = !registro ? 'No hay registro de ese nivel: no se sabe qué conjuros aprendió con su aumento de nivel de lanzador.'
                            : aprendio ? `Con su aumento de nivel de lanzador aprendió conjuros de ${nombre.toLowerCase()}: quitarlo los rompería.` : null;
                        return [{ ...o, motivo: o.motivo ?? motivo, aumento: { gana: false, indice: aumento.indice, idClaseObjetivo: objetivo, claseObjetivo: nombre } }];
                    }
                    const previas = registro ? new Set(orden.slice(0, indice).map((x) => toInt(x?.idClase))) : null;
                    const destinos = aumento.opciones.filter((c) => !previas || previas.has(c.idClase));
                    if (destinos.length < 1)
                        return [{ ...o, motivo: o.motivo ?? 'No tiene una clase lanzadora de antes a la que sumar el nivel de lanzador.' }];
                    return destinos.map((c) => ({
                        ...o, clave: `${o.clave}:a${c.idClase}`,
                        aumento: { gana: true, indice: aumento.indice, idClaseObjetivo: c.idClase, claseObjetivo: c.nombre },
                    }));
                });
            };

            filas.filter((f) => f.grupo === 0 && f.tipo === 'especial' && f.elegir).forEach((f, k) => elegirDeEstaFila(f, k));

            Array.from(new Set(filas.filter((f) => f.grupo > 0).map((f) => f.grupo))).sort((a, b) => a - b).forEach((grupo) => {
                // Las filas con requisito salen de lo que se eligió antes (las dotes del estilo de combate): no se eligen.
                const posibles = filas.filter((f) => f.grupo === grupo && !esDerivada(f));
                if (posibles.length < 2) {
                    filas.filter((f) => f.grupo === grupo && f.tipo === 'especial' && f.elegir).forEach((f) => elegirDeEstaFila(f, 100 + grupo));
                    return;
                }
                const elegida = queTiene(posibles);
                if (!elegida)
                    return;
                const tiene = elegida.fila.elegir && elegida.especial
                    ? opcionDeFila(elegida.fila, { id: elegida.especial.idExtra, nombre: elegida.especial.extra })
                    : opcionDeFila(elegida.fila);
                const opciones = conElAumento(posibles.flatMap((f) => opcionesDeFila(f, tiene)), tiene, posibles);
                huecos.push({
                    ...base, clave: `${idClase}:${n}:g${grupo}`, grupo, idEspecial: null, tiene, claseDeLaEleccion: 0,
                    doteQueTiene: elegida.dote ? { id: elegida.dote.id, idExtra: elegida.dote.idExtra, nombre: elegida.dote.nombre, extra: elegida.dote.extra, origen: elegida.dote.origen } : null,
                    aptitudCompartida: false, opciones,
                    motivo: opciones.some((o) => !o.motivo) ? null : 'No hay otra opción que pueda poner en ese hueco.',
                });
                if (elegida.fila.elegir && elegida.especial)
                    huecos.push(huecoElegir(elegida.fila, elegida.especial, 100 + grupo));
            });
        }
    });

    // La aptitud que tiene en dos grupos (la «Dote adicional (Metamágica)» del mago a 5 y a 10) está una vez en la ficha. Con
    // «Elegir», cada hueco tiene su extra.
    const deGrupo = (h: HuecoDeRasgo) => h.grupo !== null && !!h.tiene.especial;
    huecos.forEach((h) => h.aptitudCompartida = deGrupo(h) && huecos.some((o) => o !== h && deGrupo(o)
        && o.tiene.especial!.id === h.tiene.especial!.id && mismoExtra(o.tiene.especial!.idExtra, h.tiene.especial!.idExtra)));
    return huecos;
}

/**
 * Las aptitudes con «Elegir» de las tablas de sus clases hasta su nivel: las que hay que leer
 * (`GET /clases/habilidades/{id}`) para ofrecer sus extras en `huecosDeRasgo`.
 */
export function aptitudesConElegir(motor: NuevoPersonajeService): number[] {
    const ids = new Set<number>();
    (motor.PersonajeCreacion.desgloseClases ?? []).forEach((entrada) => {
        const clase = motor.claseDelCatalogo(toInt(entrada?.Id));
        for (let n = 1; clase && n <= toInt(entrada?.Nivel); n++)
            motor.filasDeLaTablaDeClase(clase, n).filter((f) => f.tipo === 'especial' && f.elegir && f.id > 0).forEach((f) => ids.add(f.id));
    });
    return Array.from(ids);
}

/**
 * Las reglas de los extras sin lo que el personaje tiene con la aptitud `idEspecial` (sus extras y, en lo que piden los
 * extras, sus filas): con ellas se juzga el extra nuevo de una aptitud de una sola elección al reciclarla.
 */
export function reglasSinLaAptitud(reglas: ReglasDeLosExtrasDeAptitud, idEspecial: number): ReglasDeLosExtrasDeAptitud {
    const id = toInt(idEspecial);
    const contexto = reglas.requisitosDeLosExtras;
    return {
        ...reglas,
        idsYaTomados: (idE, idClase) => toInt(idE) === id ? [] : reglas.idsYaTomados(idE, idClase),
        ...(contexto ? { requisitosDeLosExtras: () => {
            const c = contexto();
            return { ...c, aptitudes: c.aptitudes.filter((a) => toInt(a?.id) !== id) };
        } } : {}),
    };
}

/**
 * Lo que cambia con el extra reciclado de una aptitud de una sola elección (`hueco.mismaEleccion`, tanda 11, C2 de la
 * revisión del máster): cada una de las que toman su extra de ella y lo tienen (la expulsión del clérigo y la del
 * sacerdote de guerra, con la energía de su conversión espontánea; *Manual del jugador II*, pág. 195) pasa al nuevo, en el
 * nivel de la clase que la dio. Sin `pone`, solo lo que sale.
 */
function lasDeLaMismaEleccion(motor: NuevoPersonajeService, hueco: HuecoDeRasgo, pone: OpcionDeRasgo | null): CambioDeRasgo[] {
    const viejo = hueco.tiene.especial;
    const nuevo = pone?.especial ?? null;
    if (!viejo || !hueco.mismaEleccion?.length || (nuevo && mismoExtra(nuevo.idExtra, viejo.idExtra)))
        return [];
    const clases = (motor.PersonajeCreacion.desgloseClases ?? []).filter((c) => toInt(c?.Nivel) > 0);
    /** El nivel de la clase (la suya o, sin ella, la primera que la da) en que su tabla da la aptitud. */
    const dondeLaDa = (id: number, idClase: number): { idClase: number; nivelClase: number; } | null => {
        for (const entrada of clases.filter((c) => idClase <= 0 || toInt(c?.Id) === idClase)) {
            const clase = motor.claseDelCatalogo(toInt(entrada?.Id));
            const laDa = clase ? filasHasta(motor, clase, toInt(entrada?.Nivel)).find(({ fila }) => fila.tipo === 'especial' && fila.id === id) : undefined;
            if (clase && laDa)
                return { idClase: toInt(clase.Id), nivelClase: laDa.nivelClase };
        }
        return null;
    };
    return hueco.mismaEleccion.flatMap((hermana) => (motor.PersonajeCreacion.Claseas ?? [])
        .filter((e) => toInt(e?.Id) === hermana.id && mismoExtra(e?.Id_extra, viejo.idExtra))
        .map((e): CambioDeRasgo | null => {
            const idClase = toInt(e?.Id_clase);
            const donde = dondeLaDa(hermana.id, idClase);
            if (!donde)
                return null;
            const extraNuevo = nuevo ? hermana.extras.get(nuevo.idExtra) ?? nuevo.extra : '';
            return {
                nivelClase: donde.nivelClase, idClaseDelNivel: donde.idClase, tipo: 'especial', derivado: true,
                quita: { id: hermana.id, idExtra: viejo.idExtra, idInterno: 0, idClase },
                pone: nuevo ? { id: hermana.id, idExtra: nuevo.idExtra, nombre: hermana.nombre, extra: extraNuevo, idInterno: 0,
                    ...(idClase > 0 ? { idClase } : {}) } : null,
                nombreQuita: nombreConExtra({ idExtra: viejo.idExtra, nombre: hermana.nombre, extra: hermana.extras.get(viejo.idExtra) ?? viejo.extra }),
                nombrePone: nuevo ? nombreConExtra({ idExtra: nuevo.idExtra, nombre: hermana.nombre, extra: extraNuevo }) : '',
            };
        })
        .filter((c): c is CambioDeRasgo => c !== null));
}

/** Una fila de la tabla de una clase, con su nivel de clase. */
export interface FilaConNivel {
    nivelClase: number;
    fila: FilaDeTablaDeClase;
}

/** Las filas de la tabla de la clase hasta `hasta`, con su nivel (también las del reciclaje de un nivel de sustitución). */
export function filasHasta(motor: NuevoPersonajeService, clase: Clase, hasta: number): FilaConNivel[] {
    const filas: FilaConNivel[] = [];
    for (let n = 1; n <= hasta; n++)
        motor.filasDeLaTablaDeClase(clase, n).forEach((fila) => filas.push({ nivelClase: n, fila }));
    return filas;
}

/** Las filas de la tabla de la clase del hueco hasta su nivel de ahora (el de antes de subir), con su nivel. */
function filasDeLaClase(motor: NuevoPersonajeService, hueco: HuecoDeRasgo): FilaConNivel[] {
    const clase = motor.claseDelCatalogo(hueco.idClase);
    const nivel = toInt((motor.PersonajeCreacion.desgloseClases ?? []).find((c) => toInt(c?.Id) === hueco.idClase)?.Nivel);
    return clase ? filasHasta(motor, clase, nivel) : [];
}

/** Si una fila sale de lo que se eligió antes en su tabla (`id_especial_requerido` o `id_dote_requerida`): no se elige. */
export function esDerivada(fila: FilaDeTablaDeClase): boolean {
    return fila.idEspecialRequerido > 0 || fila.idDoteRequerida > 0;
}

/** Si dos opciones son la misma fila de la tabla (con «Elegir», con otro extra; la aptitud que da una dote, con otra). */
export function mismaFila(a: OpcionDeRasgo, b: OpcionDeRasgo): boolean {
    return a.tipoFila === b.tipoFila && a.idInterno === b.idInterno && (a.especial ?? a.dote)?.id === (b.especial ?? b.dote)?.id;
}

/**
 * Lo que la tabla da por la opción: las filas que piden su `id_interno` (como aptitud o como dote, cada uno en su tabla)
 * y, en cadena, las que piden el de ellas.
 */
function derivadasDe(filas: FilaConNivel[], opcion: OpcionDeRasgo | null): FilaConNivel[] {
    if (!opcion || opcion.idInterno <= 0)
        return [];
    const internos = new Set([`${opcion.tipoFila}:${opcion.idInterno}`]);
    const salida: FilaConNivel[] = [];
    for (let cambia = true; cambia;) {
        cambia = false;
        for (const x of filas) {
            const f = x.fila;
            const pide = (f.idEspecialRequerido > 0 && internos.has(`especial:${f.idEspecialRequerido}`))
                || (f.idDoteRequerida > 0 && internos.has(`dote:${f.idDoteRequerida}`));
            if (!pide || salida.includes(x))
                continue;
            salida.push(x);
            if (f.idInterno > 0)
                internos.add(`${f.tipo}:${f.idInterno}`);
            cambia = true;
        }
    }
    return salida;
}

const nombreDeFila = (f: FilaDeTablaDeClase) => nombreConExtra({ idExtra: f.idExtra, nombre: f.nombre, extra: f.extra });

/**
 * Lo que cambia solo con la opción (págs. 194-195): lo que su tabla da por la antigua (sus dotes y sus aptitudes, en
 * cadena, hasta su nivel de clase de ahora) sale, si lo tiene, y entra lo que da por la nueva, emparejado por su nivel y
 * su grupo; la dote nueva, con el origen de la que sustituye o el de su nivel (Combate con dos armas pasa a Disparo
 * rápido; con 6 niveles, Combate con dos armas mejorado pasa a Disparos múltiples). La aptitud que sale se queda si la da
 * también una fila fija de la tabla. Sin `pone`, solo lo que sale (para ver qué deja de cumplir lo que tiene).
 */
export function derivadasDelCambio(motor: NuevoPersonajeService, hueco: HuecoDeRasgo, pone: OpcionDeRasgo | null): CambioDeRasgo[] {
    if (pone && mismaFila(hueco.tiene, pone))
        return lasDeLaMismaEleccion(motor, hueco, pone);
    const filas = filasDeLaClase(motor, hueco);
    const deQuita = derivadasDe(filas, hueco.tiene);
    const dePone = derivadasDe(filas, pone);
    const salen = deQuita.filter((x) => !dePone.includes(x));
    const entran = dePone.filter((x) => !deQuita.includes(x));
    const involucradas = new Set([...deQuita, ...dePone]);
    const dotes = motor.dotesDelPersonaje();
    const usadas = new Set<number>();
    const claseas = motor.PersonajeCreacion.Claseas ?? [];
    const canonico = (nivelClase: number) => origenDeNivelDeClase(hueco.clase, nivelClase);
    /** Lo que tiene de esa fila: la dote (la del origen de su nivel, si la hay) o la aptitud; `null` si no la tiene. */
    const loQueTiene = ({ nivelClase, fila }: FilaConNivel): { id: number; idExtra: number; origen?: string; } | null => {
        if (fila.tipo === 'especial') {
            const aptitud = claseas[indiceDeLaAptitud(claseas, (e) => toInt(e?.Id) === fila.id
                && (fila.elegir ? toInt(e?.Id_extra) > 0 : mismoExtra(toInt(e?.Id_extra), fila.idExtra)), (e) => toInt(e?.Id_clase), fila.elegir ? hueco.idClase : undefined)];
            return aptitud ? { id: fila.id, idExtra: extraComparable(aptitud.Id_extra), ...(fila.elegir ? { idClase: toInt(aptitud.Id_clase) } : {}) } : null;
        }
        const candidatas = dotes.map((d, i) => ({ d, i })).filter(({ d, i }) => !usadas.has(i) && toInt(d?.Dote?.Id) === fila.id
            && (fila.idExtra <= 0 || mismoExtra(toInt(d?.Contexto?.Id_extra), fila.idExtra)));
        const elegida = candidatas.find(({ d }) => normalizarTexto(`${(d?.Contexto as any)?.Origen ?? ''}`) === normalizarTexto(canonico(nivelClase))) ?? candidatas[0];
        if (!elegida)
            return null;
        usadas.add(elegida.i);
        return { id: fila.id, idExtra: extraComparable(elegida.d?.Contexto?.Id_extra), origen: `${(elegida.d?.Contexto as any)?.Origen ?? ''}` };
    };
    const laDaOtraFila = (f: FilaDeTablaDeClase) => filas.some((x) => !involucradas.has(x) && x.fila.tipo === 'especial' && x.fila.grupo === 0
        && !esDerivada(x.fila) && x.fila.id === f.id && mismoExtra(x.fila.idExtra, f.idExtra));
    const claves = Array.from(new Set([...salen, ...entran].map((x) => `${x.nivelClase}:${x.fila.grupo}`)))
        .sort((a, b) => a.split(':').map(Number).reduce((r, v, i) => r || v - Number(b.split(':')[i]), 0));
    return claves.flatMap((clave) => {
        const deLaClave = (lista: FilaConNivel[]) => lista.filter((x) => `${x.nivelClase}:${x.fila.grupo}` === clave);
        const q = deLaClave(salen);
        const p = deLaClave(entran);
        return Array.from({ length: Math.max(q.length, p.length) }, (_, i): CambioDeRasgo[] => {
            const sale = q[i];
            const entra = p[i];
            const tenia = sale ? loQueTiene(sale) : null;
            const quita: CambioDeRasgo | null = sale && tenia ? {
                nivelClase: sale.nivelClase, tipo: sale.fila.tipo, derivado: true, conservar: sale.fila.tipo === 'especial' && laDaOtraFila(sale.fila),
                quita: { ...tenia, idInterno: sale.fila.idInterno }, pone: null, nombreQuita: nombreDeFila(sale.fila), nombrePone: '',
            } : null;
            const puesta: CambioDeRasgo['pone'] = entra ? {
                id: entra.fila.id, idExtra: entra.fila.idExtra, nombre: entra.fila.nombre, extra: entra.fila.extra, idInterno: entra.fila.idInterno,
                ...(entra.fila.tipo === 'dote' ? { origen: (sale?.fila.tipo === 'dote' && tenia?.origen) || canonico(entra.nivelClase) } : {}),
            } : null;
            if (quita && entra && quita.tipo === entra.fila.tipo)
                return [{ ...quita, pone: puesta, nombrePone: nombreDeFila(entra.fila) }];
            return [
                ...(quita ? [quita] : []),
                ...(entra ? [{ nivelClase: entra.nivelClase, tipo: entra.fila.tipo, derivado: true, quita: null, pone: puesta, nombreQuita: '', nombrePone: nombreDeFila(entra.fila) }] : []),
            ];
        }).flat();
    }).concat(lasDeLaMismaEleccion(motor, hueco, pone));
}

/**
 * Lo que cambia al poner `pone` en el hueco (sin la dote que se elija con ella, que va por el selector): la aptitud o la
 * dote que tiene sale y entra la nueva, en el nivel del hueco; y lo derivado (`derivadasDelCambio`).
 */
export function cambiosDelRasgo(motor: NuevoPersonajeService, hueco: HuecoDeRasgo, pone: OpcionDeRasgo): CambioDeRasgo[] {
    const n = hueco.nivelClase;
    const tiene = hueco.tiene;
    const cambios: CambioDeRasgo[] = [];
    const mismaAptitud = !!tiene.especial && !!pone.especial && tiene.especial.id === pone.especial.id && mismoExtra(tiene.especial.idExtra, pone.especial.idExtra);
    if ((tiene.especial || pone.especial) && !mismaAptitud)
        cambios.push({
            nivelClase: n, tipo: 'especial', derivado: false, conservar: hueco.aptitudCompartida,
            // Con «Elegir», sale la de la clase con la que se eligió y entra con la del hueco (C1 de la revisión del máster de la 8x).
            quita: tiene.especial ? { id: tiene.especial.id, idExtra: tiene.especial.idExtra, idInterno: tiene.idInterno,
                ...(tiene.elegir ? { idClase: hueco.claseDeLaEleccion } : {}) } : null,
            pone: pone.especial ? { ...pone.especial, idInterno: pone.idInterno, ...(pone.elegir ? { idClase: hueco.idClase } : {}) } : null,
            nombreQuita: nombreConExtra(tiene.especial), nombrePone: nombreConExtra(pone.especial),
        });
    // La dote que tenía en el hueco (la de la tabla o la que eligió con la aptitud) sale; la de la tabla nueva, entra.
    if (hueco.doteQueTiene)
        cambios.push({
            nivelClase: n, tipo: 'dote', derivado: false,
            quita: { id: hueco.doteQueTiene.id, idExtra: hueco.doteQueTiene.idExtra, origen: hueco.doteQueTiene.origen, idInterno: tiene.dote ? tiene.idInterno : 0 },
            pone: null, nombreQuita: nombreConExtra(hueco.doteQueTiene), nombrePone: '',
        });
    if (pone.dote)
        cambios.push({
            nivelClase: n, tipo: 'dote', derivado: false, quita: null,
            pone: { ...pone.dote, origen: origenDeNivelDeClase(hueco.clase, n), idInterno: pone.idInterno },
            nombreQuita: '', nombrePone: nombreConExtra(pone.dote),
        });
    return [...cambios, ...derivadasDelCambio(motor, hueco, pone)];
}

/** El origen de la dote que se elige con la aptitud nueva: el de la que tenía con la misma aptitud o el de la creación. */
export function origenDeLaDoteNueva(motor: NuevoPersonajeService, hueco: HuecoDeRasgo): string {
    return hueco.tiene.daDote && hueco.doteQueTiene ? hueco.doteQueTiene.origen : motor.origenDeLaDoteDeAptitud(origenDeNivelDeClase(hueco.clase, hueco.nivelClase));
}

/**
 * Las candidatas del selector en el hueco de una dote que se va (`quitada`; la dote reciclada, `huecoDeLaDoteReciclada`, o
 * la que se eligió con la aptitud de un rasgo): sin ella, si no tiene extra (con extra, otra especialidad suya sí vale), y
 * sin `conHomebrew`, solo las oficiales.
 */
export function candidatasEnLugarDe(candidatos: DoteSelectorCandidato[], quitada: { id: number; idExtra: number; } | null,
    conHomebrew: boolean = true): DoteSelectorCandidato[] {
    return candidatos.filter((c) => !(quitada && toInt(c.dote?.Id) === quitada.id && quitada.idExtra <= 0)
        && (conHomebrew || c.dote?.Oficial !== false));
}

/**
 * La dote pendiente del hueco para el selector de dotes de la creación, con la opción nueva ya puesta (sin la antigua ni
 * lo derivado de ella): de su tipo, en el nivel del hueco y juzgada con el personaje de ese nivel. Cambia el motor: quien
 * llama lo deja como estaba. `null` si la opción no da dote o no se puede poner.
 */
export function huecoDeLaDoteDelRasgo(motor: NuevoPersonajeService, hueco: HuecoDeRasgo, pone: OpcionDeRasgo,
    cambios: CambioDeRasgo[] = cambiosDelRasgo(motor, hueco, pone)) {
    if (!pone.daDote || !motor.aplicarCambiosDeRasgo(hueco.idClase, cambios))
        return null;
    const pendiente = motor.registrarDotePendienteDeAptitud({
        origen: origenDeNivelDeClase(hueco.clase, hueco.nivelClase), tipoPermitido: pone.daDote.tipo, listaDotes: pone.daDote.listaDotes ?? null,
        nivel: { idClase: hueco.idClase, nivelClase: hueco.nivelClase }, alNivel: hueco.indiceNivel, origenFijo: origenDeLaDoteNueva(motor, hueco),
    });
    const candidatos = candidatasEnLugarDe(motor.obtenerCandidatosDotePendiente(pendiente.id), hueco.tiene.daDote ? hueco.doteQueTiene : null);
    return { pendiente, candidatos };
}

/** El cambio del rasgo en el motor (el plan ya elegido): lo de la opción, lo derivado y la dote elegida en su hueco. */
export function aplicarRasgoAlMotor(motor: NuevoPersonajeService, plan: PlanRasgo): boolean {
    if (plan.pone.daDote) {
        const hueco = huecoDeLaDoteDelRasgo(motor, plan.hueco, plan.pone, plan.cambios);
        return !!hueco && !!plan.doteElegida && motor.aplicarDotePendiente(hueco.pendiente.id, plan.doteElegida.seleccion)
            && aplicarElAumentoAlMotor(motor, plan);
    }
    return motor.aplicarCambiosDeRasgo(plan.hueco.idClase, plan.cambios) && aplicarElAumentoAlMotor(motor, plan);
}

/** El aumento de lanzador que gana o pierde el plan, en el motor, con los conocidos que aprende con él. */
function aplicarElAumentoAlMotor(motor: NuevoPersonajeService, plan: PlanRasgo): boolean {
    const aumento = plan.pone.aumento;
    if (!aumento || aumento.idClaseObjetivo <= 0)
        return true;
    if (!motor.cambiarAumentoDeLanzador(plan.hueco.idClase, plan.hueco.nivelClase, aumento.indice, aumento.idClaseObjetivo, aumento.gana))
        return false;
    for (const a of aumento.gana ? plan.aprendidos ?? [] : []) {
        const conjuro = motor.CatalogoConjuros.find((k) => toInt(k?.Id) === a.idConjuro);
        if (!conjuro)
            return false;
        motor.PersonajeCreacion.Conjuros.push(conocidoDeLaClase(conjuro, aumento.claseObjetivo) as Conjuro);
    }
    return true;
}

/** Las filas que cambian en la ficha: las del plan y la dote elegida con la aptitud, si la hay. */
function cambiosEnLaFicha(plan: PlanRasgo): CambioDeRasgoEnElMotor[] {
    const dote = plan.doteElegida?.dote;
    return [
        ...plan.cambios,
        ...(dote ? [{ nivelClase: plan.hueco.nivelClase, tipo: 'dote' as const, quita: null, pone: { ...dote, idInterno: 0 } }] : []),
    ];
}

/**
 * La `entrada` con el rasgo reciclado: en sus aptitudes y sus dotes, lo que sale y lo que entra (las dotes, con su
 * origen), y en las elecciones de su nivel (el del hueco y el de cada derivada), lo nuevo en lugar de lo viejo, como lo
 * apunta la API. Sin las decisiones homebrew de una dote que ya no tiene.
 */
export function fichaConElRasgo(entrada: PersonajeCreateRequestDto, plan: PlanRasgo): PersonajeCreateRequestDto {
    const ficha = fichaConLosCambiosDeClase(entrada, plan.hueco.idClase, cambiosEnLaFicha(plan));
    const aumento = plan.pone.aumento;
    return aumento && aumento.idClaseObjetivo > 0 ? fichaConElAumento(ficha, plan.hueco, aumento, plan.aprendidos ?? []) : ficha;
}

/**
 * La ficha (ya copiada) con el aumento de lanzador que gana o pierde el rasgo, como lo apunta la API: su selección en
 * `progresionLanzador`, su elección `aumento_lanzador` en el nivel del hueco y, con el que gana, los conocidos que aprende
 * con él (en sus conocidos, con el origen del aumento, y como elecciones `conjuro` de ese nivel).
 */
function fichaConElAumento(ficha: PersonajeCreateRequestDto, hueco: HuecoDeRasgo, aumento: AumentoDelRasgo,
    aprendidos: ConocidoAprendible[]): PersonajeCreateRequestDto {
    const { idClase, nivelClase } = hueco;
    const selecciones = (ficha.progresionLanzador?.selecciones ?? []).filter((s) => !esLaSeleccionDelAumento(s, idClase, nivelClase, aumento.indice));
    const elecciones = nivelDelOrden(ficha.niveles, { idClase, nivelClase })?.elecciones;
    if (aumento.gana) {
        selecciones.push({ idClaseAplicada: idClase, nivelClaseAplicado: nivelClase, indiceAumento: aumento.indice, idClaseObjetivo: aumento.idClaseObjetivo });
        elecciones?.push({ tipo: 'aumento_lanzador', idElemento: aumento.idClaseObjetivo, valor: aumento.indice });
        const col: any = ficha.colecciones = { ...(ficha.colecciones ?? {}) };
        const conocidos: any[] = col.conjurosConocidos = [...(col.conjurosConocidos ?? [])];
        const origen = origenDelAumentoDeLanzador(origenDeNivelDeClase(hueco.clase, nivelClase), aumento.claseObjetivo);
        aprendidos.forEach((a) => {
            conocidos.push({ idConjuro: a.idConjuro, idClase: aumento.idClaseObjetivo, origen });
            elecciones?.push({ tipo: 'conjuro', idElemento: a.idConjuro, idExtra: aumento.idClaseObjetivo });
        });
    } else
        sacarPrimero(elecciones, (e) => esLaEleccionDelAumento(e, aumento.indice));
    ficha.progresionLanzador = { ...(ficha.progresionLanzador ?? {}), selecciones };
    return ficha;
}

/**
 * La `entrada` con los cambios de las filas de la tabla de `idClase` (`CambioDeRasgoEnElMotor`): en sus aptitudes y sus
 * dotes, lo que sale y lo que entra (las dotes, con su origen), y en las elecciones del nivel de cada una, lo nuevo en
 * lugar de lo viejo, como lo apunta la API. Sin las decisiones homebrew de una dote que ya no tiene. Lo usan el reciclaje
 * de un rasgo (`fichaConElRasgo`) y el de un nivel de sustitución (`reciclaje-nivel-sustitucion.ts`).
 */
export function fichaConLosCambiosDeClase(entrada: PersonajeCreateRequestDto, idClase: number, cambios: CambioDeRasgoEnElMotor[])
    : PersonajeCreateRequestDto {
    const ficha: PersonajeCreateRequestDto = JSON.parse(JSON.stringify(entrada));
    const col: any = ficha.colecciones = { ...(ficha.colecciones ?? {}) };
    const especiales: any[] = col.especiales = [...(col.especiales ?? [])];
    const dotes: any[] = col.dotes = [...(col.dotes ?? [])];
    ficha.niveles = (ficha.niveles ?? []).map((n) => ({ ...n, elecciones: [...(n.elecciones ?? [])] }));
    const nivel = (c: CambioDeRasgoEnElMotor) => nivelDelOrden(ficha.niveles, { idClase: toInt(c.idClaseDelNivel) || idClase, nivelClase: c.nivelClase });
    cambios.forEach((c) => {
        const elecciones = nivel(c)?.elecciones;
        if (c.quita) {
            if (c.tipo === 'especial' && !c.conservar) {
                const i = indiceDeLaAptitud(especiales, (x) => toInt(x?.idEspecial) === c.quita!.id && mismoExtra(toInt(x?.idExtra), c.quita!.idExtra),
                    (x) => toInt(x?.idClase), c.quita.idClase);
                if (i >= 0)
                    especiales.splice(i, 1);
            }
            if (c.tipo === 'dote')
                sacarDoteDeLaFicha(dotes, c.quita.id, c.quita.idExtra, c.quita.origen);
            sacarPrimero(elecciones, (e) => esLaEleccion(e, c.tipo, c.quita!.id, c.quita!.idExtra));
        }
        if (c.pone) {
            const idExtra = extraComparable(c.pone.idExtra);
            // Con «Elegir», con la clase del hueco, como en la creación: la energía que elija cuenta con su cifra (tanda 8x).
            const conClase = toInt(c.pone.idClase);
            if (c.tipo === 'especial' && !especiales.some((x) => toInt(x?.idEspecial) === c.pone!.id && mismoExtra(toInt(x?.idExtra), idExtra)
                && (conClase <= 0 || toInt(x?.idClase) === conClase)))
                especiales.push({ idEspecial: c.pone.id, idExtra, ...(conClase > 0 ? { idClase: conClase } : {}) });
            if (c.tipo === 'dote')
                dotes.push({ idDote: c.pone.id, idExtra, ...(c.pone.origen ? { origen: c.pone.origen } : {}) });
            elecciones?.push({ tipo: c.tipo, idElemento: c.pone.id, idExtra, ...(c.tipo === 'dote' && c.pone.origen ? { origen: c.pone.origen } : {}) });
        }
    });
    if (ficha.decisionesHomebrew)
        ficha.decisionesHomebrew = sinDecisionesDeDotesQueNoTiene(ficha.decisionesHomebrew, dotes);
    return ficha;
}

/** El hueco del cuerpo `reciclaje` (`{ idClase, nivelClase, grupo }` o `{ idClase, nivelClase, idEspecial }`). */
export function huecoDelCuerpo(hueco: HuecoDeRasgo): { idClase: number; nivelClase: number; grupo: number; } | { idClase: number; nivelClase: number; idEspecial: number; } {
    return hueco.grupo !== null
        ? { idClase: hueco.idClase, nivelClase: hueco.nivelClase, grupo: hueco.grupo }
        : { idClase: hueco.idClase, nivelClase: hueco.nivelClase, idEspecial: toInt(hueco.idEspecial) };
}

/** Lo que tiene y lo que pone, como en el contrato: `{ especial: { id, idExtra } | null, dote: { id, idExtra } | null }`. */
export function opcionesDelCuerpo(plan: PlanRasgo) {
    const ref = (e: ElementoDeRasgo | null | undefined) => e ? { id: e.id, idExtra: extraComparable(e.idExtra) } : null;
    const { hueco, pone } = plan;
    return {
        quita: { especial: ref(hueco.tiene.especial), dote: ref(hueco.tiene.dote || hueco.tiene.daDote ? hueco.doteQueTiene : null) },
        pone: { especial: ref(pone.especial), dote: ref(pone.dote ?? plan.doteElegida?.dote) },
    };
}
