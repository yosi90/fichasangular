import { Clase } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import {
    CapacidadEsencia,
    ClaseMoldeado,
    EsenciaRasgo,
    FormacionIncarnumDto,
    Fusion,
    PersonajeIncarnum,
    PersonajeIncarnumAumento,
    PersonajeIncarnumCd,
    PersonajeIncarnumClase,
    PersonajeIncarnumFormacion,
    PersonajeIncarnumModificadorCapacidad,
    PersonajeIncarnumParte,
    PersonajeIncarnumReceptaculo,
    PersonajeIncarnumRef,
    RacialMoldeado,
    RacialMoldeadoFila,
    SustitucionMoldeado,
} from 'src/app/interfaces/incarnum';
import { PersonajeProgresionMoldeadorSeleccionDto } from 'src/app/interfaces/personajes-api';
import { modificadorCaracteristica } from './caracteristicas';
import { nivelesDeLinea } from './lineas-de-sangre';
import { normalizarTexto, toInt } from './normalizacion';

/*
 * Las reglas de Magic of Incarnum que la creación de personaje adelanta en la web (`docs/publica/INCARNUM.md`, «Qué hace
 * la web»): el bloque `incarnum` del personaje que se está creando, con el mismo cálculo que la API
 * (`api/controllers/personaje_incarnum.py`), los prerrequisitos nuevos, las fusiones que puede moldear cada clase y la
 * comprobación de la formación de partida (`api/controllers/incarnum_formacion.py`), con los mismos códigos. Quien decide
 * es la API al guardar; la web solo adelanta los límites. Todo sale de los datos: ningún nombre ni id fijo.
 */

/** La capacidad de esencia de la tabla para ese nivel de personaje; en el último tramo, +1 cada `Incremento_cada` niveles. */
export function capacidadBasica(nivelPersonaje: number, tabla: CapacidadEsencia[]): number {
    const nivel = Math.max(1, toInt(nivelPersonaje));
    for (const fila of [...tabla].sort((a, b) => a.Nivel_minimo - b.Nivel_minimo)) {
        if (nivel < fila.Nivel_minimo)
            continue;
        if (fila.Nivel_maximo === null) {
            const extra = fila.Incremento_cada ? Math.floor((nivel - fila.Nivel_minimo) / fila.Incremento_cada) : 0;
            return fila.Capacidad + extra;
        }
        if (nivel <= fila.Nivel_maximo)
            return fila.Capacidad;
    }
    return 0;
}

/** El nivel de moldeador: el nivel (de clase, o de personaje en una dote) entre su divisor. */
export function nivelMoldeador(nivel: number, divisor: number | null | undefined): number {
    return Math.floor(Math.max(0, toInt(nivel)) / Math.max(1, toInt(divisor, 1)));
}

/**
 * La capacidad con el bono de una dote de capacidad: la base más el bono, sin pasar del tope si la dote lo tiene (el
 * modificador de Constitución, Magic of Incarnum p. 38, «up to a maximum of your Constitution bonus»), y nunca por debajo
 * de la base. Como `capacidad_con_tope` de la API.
 */
export function capacidadConTope(base: number, bono: number, tope: number | null | undefined): number {
    if (tope === null || tope === undefined)
        return base + bono;
    return Math.max(base, Math.min(base + bono, tope));
}

/** El bono de capacidad de una clase a su nivel: el de la fila de nivel más alto que alcanza (es total, no se suma). */
function bonoCapacidad(filas: ClaseMoldeado['Capacidad'], nivelClase: number): number {
    const alcanzadas = filas.filter((fila) => fila.Nivel <= nivelClase);
    return alcanzadas.length > 0 ? alcanzadas.reduce((a, b) => (b.Nivel > a.Nivel ? b : a)).Bonificador : 0;
}

/**
 * Por chakra, la fila de nivel más alto que alcanza ese nivel de clase (son totales, no se suman): la capacidad de un
 * chakra y el nivel de moldeador de la fusión vinculada a él. Las filas sin chakra no cuentan.
 */
function filasPorChakra<T extends { Nivel: number; Chakra: { Id: number; } | null; }>(filas: T[], nivelClase: number): T[] {
    const porChakra = new Map<number, T>();
    filas.forEach((f) => {
        if (!f.Chakra || f.Nivel > nivelClase)
            return;
        const actual = porChakra.get(f.Chakra.Id);
        if (!actual || f.Nivel > actual.Nivel)
            porChakra.set(f.Chakra.Id, f);
    });
    return Array.from(porChakra.values());
}

/** La referencia de la ficha (`{ id, nombre, nombreOriginal, traducido }`) de un chakra o una fusión del catálogo. */
export const refDe = (item: { Id: number; Nombre: string; Nombre_original?: string | null; Traducido?: boolean; }): PersonajeIncarnumRef => ({
    id: item.Id, nombre: item.Nombre, nombreOriginal: item.Nombre_original ?? null, traducido: !!item.Traducido,
});

/** `{ id, nombre }` de una clase del catálogo: la que da un aumento de clase moldeadora, abre un chakra o da capacidad de más. */
const idNombreDeClase = (clase: Clase): { id: number; nombre: string; } => ({ id: toInt(clase.Id), nombre: clase.Nombre });

/** La referencia del elemento del catálogo o, si no está, la de su id con el nombre «#id». */
const refODesconocido = (item: Parameters<typeof refDe>[0] | null | undefined, id: number): PersonajeIncarnumRef =>
    item ? refDe(item) : { id, nombre: `#${id}`, nombreOriginal: null, traducido: false };

/**
 * La clave de una fuente de crisoles en `clases[]`: «clase:4» o «racial:36120» (el moldeado de un racial; API 1.30.0). Una
 * clase y un racial pueden tener el mismo id (`clave_de` de la API).
 */
export function claveFuenteIncarnum(c: Pick<PersonajeIncarnumClase, 'id' | 'origen'>): string {
    return `${c.origen ?? 'clase'}:${toInt(c.id)}`;
}

/**
 * La clave de la fuente de una fusión de la formación: la de su racial (`idRacial`), la de su clase (`idClase`) o `null`
 * (la fusión de una dote como Moldear fusión), como `clave_de_fuente` de la API.
 */
export function claveFuenteDeFusion(f: { idClase?: number | null; idRacial?: number | null; }): string | null {
    if (toInt(f.idRacial) > 0)
        return `racial:${toInt(f.idRacial)}`;
    if (toInt(f.idClase) > 0)
        return `clase:${toInt(f.idClase)}`;
    return null;
}

/** Las fuentes de crisoles del bloque por su clave (`claveFuenteIncarnum`). */
function fuentesPorClave(bloque: PersonajeIncarnum): Map<string, PersonajeIncarnumClase> {
    return new Map(bloque.clases.map((c) => [claveFuenteIncarnum(c), c]));
}

/** Las fusiones que puede moldear a la vez: las de sus clases y una por cada fusión que da una dote. */
export function fusionesALaVez(bloque: PersonajeIncarnum): number {
    return bloque.clases.reduce((suma, c) => suma + c.fusionesMaximas, 0) + bloque.fusionesDeDotes.length;
}

/**
 * Los vínculos que puede tener a la vez: los de sus clases. Las dotes Chakra … abierto solo abren su chakra; quien no
 * tiene vínculos de clase puede vincular una fusión en cada uno (decisión del 2026-10-29).
 */
export function vinculosALaVez(bloque: PersonajeIncarnum): number {
    const deClases = bloque.clases.reduce((suma, c) => suma + c.vinculos, 0);
    return deClases > 0 ? deClases : new Set(bloque.chakrasDeDotes.map((d) => d.chakra.id)).size;
}

/**
 * Los chakras abiertos para vincular, sin repetir: los de sus clases, los que una clase abre para todas (`chakrasDeClases`)
 * y después los de sus dotes.
 */
/** Los ids de los chakras que no tiene (sin Constitución, los que la piden: el del alma): no se ocupan ni se vinculan. */
export function idsChakrasNoDisponibles(bloque: Pick<PersonajeIncarnum, 'chakrasNoDisponibles'> | null | undefined): Set<number> {
    return new Set((bloque?.chakrasNoDisponibles ?? []).map((ch) => ch.id));
}

export function chakrasAbiertos(bloque: PersonajeIncarnum): PersonajeIncarnumRef[] {
    const vistos = new Set<number>();
    return [
        ...bloque.clases.flatMap((c) => c.chakrasAbiertos),
        ...(bloque.chakrasDeClases ?? []).map((d) => d.chakra),
        ...bloque.chakrasDeDotes.map((d) => d.chakra),
    ].filter((chakra) => !vistos.has(chakra.id) && !!vistos.add(chakra.id));
}

/** Una clase del personaje con su ficha del catálogo y su nivel, para los aumentos y los chakras que abre. */
export interface ClaseConNivel {
    clase: Clase | null | undefined;
    nivel: number;
}

/**
 * Los aumentos de clase moldeadora del personaje, por la clase objetivo que los eligió: de qué nivel de qué clase salen
 * (`progresionMoldeador.selecciones`) y qué dan, de los datos de ese nivel (`Aumentos_clase_moldeadora`), como la consulta
 * `aumentosMoldeador` de la API. `sinMagia`: los ids de sus ex clases que pierden su magia (sus aumentos no cuentan);
 * tampoco cuenta el de un nivel que aún no tiene.
 */
export function aumentosMoldeadorPorClase(
    selecciones: PersonajeProgresionMoldeadorSeleccionDto[] | null | undefined,
    clases: ClaseConNivel[],
    sinMagia: ReadonlySet<number> = new Set(),
): Map<number, PersonajeIncarnumAumento[]> {
    const porId = new Map(clases.filter((c) => !!c.clase).map((c) => [toInt(c.clase!.Id), c]));
    const resultado = new Map<number, PersonajeIncarnumAumento[]>();
    [...(selecciones ?? [])]
        .sort((a, b) => toInt(a.idClaseAplicada) - toInt(b.idClaseAplicada) || toInt(a.nivelClaseAplicado) - toInt(b.nivelClaseAplicado))
        .forEach((s) => {
            const aplicada = porId.get(toInt(s.idClaseAplicada));
            const nivel = toInt(s.nivelClaseAplicado);
            if (!aplicada?.clase || sinMagia.has(toInt(aplicada.clase.Id)) || nivel > toInt(aplicada.nivel))
                return;
            const fila = (aplicada.clase.Desglose_niveles ?? []).find((n) => toInt(n?.Nivel) === nivel);
            const aumento = (fila?.Aumentos_clase_moldeadora ?? [])[0];
            if (!aumento)
                return;
            const objetivo = toInt(s.idClaseObjetivo);
            resultado.set(objetivo, [...(resultado.get(objetivo) ?? []), {
                clase: idNombreDeClase(aplicada.clase),
                nivel,
                tipo: { id: aumento.Id, nombre: aumento.Nombre },
                subeTabla: aumento.Sube_tabla,
                fusionesExtra: toInt(aumento.Fusiones_extra),
                vinculosExtra: toInt(aumento.Vinculos_extra),
            }]);
        });
    return resultado;
}

/** Las clases con su ficha del catálogo, sin las ex clases que pierden su magia (`sinMagia`). */
function conSuMagia(clases: ClaseConNivel[], sinMagia: ReadonlySet<number>): Array<ClaseConNivel & { clase: Clase; }> {
    return clases.filter((c): c is ClaseConNivel & { clase: Clase; } => !!c.clase && !sinMagia.has(toInt(c.clase.Id)));
}

/**
 * Los chakras que sus clases abren a su nivel para los crisoles de todas (`Chakras_abiertos`), como `chakrasDeClases` de
 * la ficha de la API; los de sus ex clases que pierden su magia (`sinMagia`), no.
 */
export function chakrasDeSusClases(clases: ClaseConNivel[], sinMagia: ReadonlySet<number> = new Set()): PersonajeIncarnum['chakrasDeClases'] {
    return conSuMagia(clases, sinMagia)
        .flatMap((c) => (c.clase.Chakras_abiertos ?? [])
            .filter((chakra) => chakra.Nivel <= toInt(c.nivel))
            .map((chakra) => ({ chakra: refDe(chakra), clase: idNombreDeClase(c.clase) })));
}

/**
 * La capacidad de más que dan sus clases a su nivel real (`Capacidad_extra`), como los modificadores de ámbito `chakra`,
 * `descriptor` y `dote` de la ficha de la API: de cada clase y objetivo, la fila de nivel más alto que alcanza (es total).
 * Las de sus ex clases que pierden su magia (`sinMagia`), no.
 */
export function capacidadExtraDeSusClases(clases: ClaseConNivel[], sinMagia: ReadonlySet<number> = new Set()): PersonajeIncarnumModificadorCapacidad[] {
    return conSuMagia(clases, sinMagia)
        .flatMap((c) => {
            const clase = idNombreDeClase(c.clase);
            const porObjetivo = new Map<string, PersonajeIncarnumModificadorCapacidad>();
            [...(c.clase.Capacidad_extra ?? [])]
                .filter((x) => x.Nivel <= toInt(c.nivel))
                .sort((a, b) => a.Nivel - b.Nivel)
                .forEach((x) => {
                    const base = { origen: clase.nombre, bono: x.Bono, tope: null, clase };
                    const modificador: PersonajeIncarnumModificadorCapacidad | null = x.Chakra
                        ? { ...base, ambito: 'chakra', chakra: refDe(x.Chakra) }
                        : x.Descriptor
                            ? { ...base, ambito: 'descriptor', descriptor: { id: x.Descriptor.Id, nombre: x.Descriptor.Nombre } }
                            : x.Dote ? { ...base, ambito: 'dote', dote: { id: x.Dote.Id, nombre: x.Dote.Nombre } } : null;
                    if (modificador)
                        porObjetivo.set(`${modificador.ambito}:${idObjetivo(modificador)}`, modificador);
                });
            return [...porObjetivo.values()];
        });
}

/** El id del objetivo de una capacidad de más de una clase: el del chakra, el del descriptor o el de la dote. */
function idObjetivo(m: PersonajeIncarnumModificadorCapacidad): number {
    return toInt((m.ambito === 'chakra' ? m.chakra : m.ambito === 'descriptor' ? m.descriptor : m.ambito === 'dote' ? m.dote : null)?.id);
}

/**
 * Lo que suma la capacidad de más de las clases de un ámbito (`chakra`, `descriptor` o `dote`) a un crisol vinculado a
 * esos chakras, con esos descriptores, o al receptáculo de esa dote (`ids`): todas las que le tocan, una vez cada una.
 */
export function capacidadDeClasesPara(
    modificadores: PersonajeIncarnumModificadorCapacidad[], ambito: 'chakra' | 'descriptor' | 'dote', ids: Iterable<number>,
): number {
    const buscados = new Set(ids);
    return modificadores.filter((m) => m.ambito === ambito && buscados.has(idObjetivo(m))).reduce((suma, m) => suma + m.bono, 0);
}

/**
 * Las clases del personaje que pueden recibir el aumento de clase moldeadora de un nivel de `idClaseAplicada`: las que
 * moldean a su nivel (con su tabla o con un nivel de sustitución tomado), menos la propia clase (decisión D2 del estudio de
 * las clases de prestigio de incarnum). `bloque`: el incarnum del personaje antes de ese nivel.
 */
export function clasesObjetivoAumentoMoldeador(bloque: PersonajeIncarnum | null | undefined, idClaseAplicada: number): { id: number; nombre: string; }[] {
    // El moldeado de un racial (el dragón de incarnum) no es una clase: no recibe aumentos.
    return (bloque?.clases ?? [])
        .filter((c) => (c.origen ?? 'clase') === 'clase' && c.id !== toInt(idClaseAplicada))
        .map((c) => ({ id: c.id, nombre: c.nombre }));
}

/** Una dote del personaje con su ficha del catálogo y el extra elegido (el id del chakra o de la fusión). */
export interface DoteIncarnumEntrada {
    dote: Dote | null | undefined;
    idExtra: number;
}

/** Un racial o un especial del personaje con su `Esencia`. */
export interface RasgoIncarnumEntrada {
    id: number;
    nombre: string;
    esencia: EsenciaRasgo | null | undefined;
    /** Solo en un racial que moldea como una clase (el dragón de incarnum, el gigante totémico): su `Moldeado`. */
    moldeado?: RacialMoldeado | null;
    /**
     * Solo en un especial con `Capacidad_divisor_nivel_clase`: la suma de los niveles de las clases del personaje que lo
     * dan (por su tabla o por un nivel de sustitución tomado), como la ficha de la API.
     */
    nivelClase?: number;
}

/**
 * La capacidad de un racial o un especial receptáculo: la básica o, con divisor por nivel de clase (la Mejora de las
 * púas, 2), el nivel de las clases que lo dan entre él, redondeando hacia abajo (D22; sin las dotes que la suben).
 */
export function capacidadDeReceptaculo(rasgo: RasgoIncarnumEntrada, basica: number): number {
    const divisor = toInt(rasgo.esencia?.Capacidad_divisor_nivel_clase);
    if (divisor < 1)
        return basica;
    return Math.floor(Math.max(0, toInt(rasgo.nivelClase)) / divisor);
}

/** El moldeado de un nivel de sustitución tomado (el monje skarn de 10.º), con el nivel de la clase en que se tomó. */
export interface MoldeadoDeSustitucion {
    moldeado: SustitucionMoldeado;
    nivel: number;
}

/** Lo que hace falta para calcular el bloque `incarnum` del personaje que se está creando. */
export interface EntradaIncarnumBorrador {
    /**
     * `moldeadoSustitucion`: el de un nivel de sustitución tomado, si la clase no moldea por sí misma; `aumentos`: los de
     * clase moldeadora que la eligieron (`aumentosMoldeadorPorClase`).
     */
    clases: {
        clase: Clase | null | undefined; nombre: string; nivel: number; moldeadoSustitucion?: MoldeadoDeSustitucion | null;
        aumentos?: PersonajeIncarnumAumento[];
    }[];
    /** Los chakras que sus clases abren para todas (`chakrasDeSusClases`). */
    chakrasDeClases?: PersonajeIncarnum['chakrasDeClases'];
    /** La capacidad de más que dan sus clases a los crisoles de todas o a una dote (`capacidadExtraDeSusClases`). */
    capacidadDeClases?: PersonajeIncarnumModificadorCapacidad[];
    dotes: DoteIncarnumEntrada[];
    raciales: RasgoIncarnumEntrada[];
    especiales: RasgoIncarnumEntrada[];
    /** Las puntuaciones por característica, con la clave de `normalizarTexto` de su nombre («constitucion»). */
    puntuaciones: Record<string, number>;
    /** Si no tiene Constitución (la pierde por su tipo): los chakras que la piden (`chakrasConConstitucion`) no están. */
    sinConstitucion?: boolean;
    /** Los chakras del catálogo que piden Constitución (`Chakra.Requiere_constitucion`: el del alma). */
    chakrasConConstitucion?: PersonajeIncarnumRef[];
    /** La categoría de edad de su raza (el id de `categorias_edad`), para la fila del moldeado racial; `null` si no va por edades. */
    idCategoriaEdad?: number | null;
    /** Sus DG raciales: el nivel de moldeador de un moldeado racial sin el suyo. */
    dgsRaciales?: number;
    /** Sus DG: niveles de clase, DG raciales y los de sus plantillas, sin ajustes de nivel. */
    nivelPersonaje: number;
    capacidad: CapacidadEsencia[];
    formacion?: FormacionIncarnumDto | null;
    /** Las fusiones del catálogo, para los nombres de la formación. */
    fusiones?: Fusion[];
}

/** La CD de una fusión con esa característica: `base` + la esencia invertida. */
function cdFusion(nombre: string, puntuaciones: Record<string, number>): PersonajeIncarnumCd {
    const modificador = modificadorCaracteristica(puntuaciones[normalizarTexto(nombre)] ?? 10);
    return { base: 10 + modificador, caracteristica: nombre, modificador };
}

/** La característica del moldeado que usa: la de la clase o la de una dote que la cambia (Moldeador muerto viviente). */
function sustituida(nombre: string, sustituciones: Map<string, string>): string {
    return sustituciones.get(normalizarTexto(nombre)) ?? nombre;
}

/**
 * El `Moldeado` de un nivel de sustitución con la forma del de una clase, desde el nivel en que se tomó: sus fusiones,
 * esencia y vínculos en adelante, y sus chakras (`moldeado_como_clase` de la API).
 */
export function moldeadoComoClase(m: SustitucionMoldeado, nivel: number): ClaseMoldeado {
    return {
        Divisor_nivel_moldeador: m.Divisor_nivel_moldeador,
        Caracteristica_cd: m.Caracteristica_cd,
        Caracteristica_fusiones: m.Caracteristica_fusiones,
        Limitado_por_alineamiento: m.Limitado_por_alineamiento,
        Niveles: [{ Nivel: nivel, Fusiones: m.Fusiones, Esencia: m.Esencia, Vinculos: m.Vinculos }],
        Chakras: m.Chakras.map((chakra) => ({ ...chakra, Nivel: nivel })),
        Capacidad: [],
        Nivel_moldeador_chakras: [],
        Doble_vinculo: [],
        Fusiones: [],
    };
}

/**
 * La fila del moldeado racial que vale en esa categoría de edad: la suya o, sin ella, la de todas (`null` si tampoco la
 * hay), como `fila_de_moldeado_racial` de la API.
 */
export function filaDeMoldeadoRacial(moldeado: RacialMoldeado | null | undefined, idCategoriaEdad: number | null | undefined): RacialMoldeadoFila | null {
    const filas = moldeado?.Filas ?? [];
    const propia = toInt(idCategoriaEdad) > 0 ? filas.find((f) => f.Categoria_edad?.Id === toInt(idCategoriaEdad)) : undefined;
    return propia ?? filas.find((f) => !f.Categoria_edad) ?? null;
}

/**
 * El moldeado racial con la forma del de una clase, para su fila y su nivel de moldeador: las fusiones, la esencia y los
 * vínculos de la fila, sus chakras desde ya y la capacidad de más de cada uno (`moldeado_racial_como_clase` de la API).
 */
export function moldeadoRacialComoClase(m: RacialMoldeado, fila: RacialMoldeadoFila, nivel: number): ClaseMoldeado {
    return {
        Lista: m.Lista,
        Divisor_nivel_moldeador: 1,
        Caracteristica_cd: m.Caracteristica_cd,
        Caracteristica_fusiones: m.Caracteristica_fusiones,
        Limitado_por_alineamiento: m.Limitado_por_alineamiento,
        Niveles: [{ Nivel: nivel, Fusiones: fila.Fusiones, Esencia: fila.Esencia, Vinculos: fila.Vinculos }],
        Chakras: fila.Chakras.map(({ Capacidad_bono, ...chakra }) => ({ ...chakra, Nivel: nivel })),
        Capacidad: fila.Chakras.filter((chakra) => chakra.Capacidad_bono > 0).map(({ Capacidad_bono, ...chakra }) => ({
            Nivel: nivel, Chakra: chakra, Bonificador: Capacidad_bono,
        })),
        Nivel_moldeador_chakras: [],
        Doble_vinculo: [],
        Fusiones: [],
    };
}

/** La fila de la tabla de moldeado que usa una clase: su nivel más los aumentos que la suben (`nivel_tabla` de la API). */
export function nivelTabla(nivel: number, aumentos: PersonajeIncarnumAumento[] = []): number {
    return toInt(nivel) + aumentos.filter((a) => a.subeTabla).length;
}

/**
 * Lo de una clase con moldeado a su nivel. `m`: el `Moldeado` de la clase o el de su nivel de sustitución
 * (`moldeadoComoClase`); `lista`: la clase de cuya lista moldea, si no es ella misma; `aumentos`: los de clase moldeadora
 * que la eligieron, que suben la fila de la tabla y el nivel de moldeador (los chakras, la capacidad y el doble vínculo
 * siguen con su nivel real; decisión D1); `deLinea`: los de su línea de sangre, que solo suben su nivel de moldeador. Las fusiones de más se suman antes del tope de la característica (D4).
 */
function claseIncarnum(
    nombre: string, nivel: number, idClase: number, m: ClaseMoldeado, lista: { id: number; nombre: string; } | null,
    basica: number, puntuaciones: Record<string, number>, sustituciones: Map<string, string> = new Map(),
    aumentos: PersonajeIncarnumAumento[] = [], deLinea = 0,
): PersonajeIncarnumClase | null {
    const tabla = nivelTabla(nivel, aumentos);
    const filas = m.Niveles.filter((fila) => fila.Nivel <= tabla);
    if (filas.length < 1)
        return null;
    const fila = filas.reduce((a, b) => (b.Nivel > a.Nivel ? b : a));
    const fusionesTabla = fila.Fusiones + aumentos.reduce((suma, a) => suma + a.fusionesExtra, 0);
    const caracteristica = m.Caracteristica_fusiones?.Nombre ? sustituida(m.Caracteristica_fusiones.Nombre, sustituciones) : null;
    const puntuacion = caracteristica ? puntuaciones[normalizarTexto(caracteristica)] : undefined;
    const maximas = puntuacion === undefined || puntuacion === null ? 0 : Math.max(0, Math.min(fusionesTabla, puntuacion - 10));
    const bonoGeneral = bonoCapacidad(m.Capacidad.filter((f) => !f.Chakra), nivel);
    const nombreCd = m.Caracteristica_cd?.Nombre ? sustituida(m.Caracteristica_cd.Nombre, sustituciones) : null;
    const moldeador = nivelMoldeador(nivel + aumentos.length + deLinea, m.Divisor_nivel_moldeador);
    return {
        id: idClase,
        nombre,
        origen: 'clase',
        categoriaEdad: null,
        nivel,
        nivelTabla: tabla,
        nivelMoldeador: moldeador,
        nivelMoldeadorChakras: filasPorChakra(m.Nivel_moldeador_chakras ?? [], nivel).map((f) => ({ chakra: refDe(f.Chakra), nivelMoldeador: moldeador + f.Bonificador })),
        fusionesTabla,
        fusionesMaximas: maximas,
        caracteristicaFusiones: caracteristica,
        esencia: fila.Esencia,
        vinculos: fila.Vinculos + aumentos.reduce((suma, a) => suma + a.vinculosExtra, 0),
        chakrasAbiertos: m.Chakras.filter((chakra) => chakra.Nivel <= nivel).map((chakra) => ({ ...refDe(chakra), nivel: chakra.Nivel })),
        capacidadFusiones: basica + bonoGeneral,
        capacidadChakras: filasPorChakra(m.Capacidad, nivel).map((f) => ({
            chakra: refDe(f.Chakra!), capacidad: basica + bonoGeneral + f.Bonificador,
        })),
        cd: nombreCd ? cdFusion(nombreCd, puntuaciones) : null,
        limitadoPorAlineamiento: m.Limitado_por_alineamiento,
        lista: lista ?? { id: idClase, nombre },
        chakrasDobleVinculo: (m.Doble_vinculo ?? []).filter((d) => d.Nivel <= nivel).map((d) => refDe(d.Chakra)),
        aumentos: aumentos.map((a) => ({ ...a, clase: { ...a.clase }, tipo: { ...a.tipo } })),
    };
}

/** El chakra o la fusión elegidos como extra de una dote (Abrir chakra, Moldear fusión), con su nombre. */
function extraDe(dote: Dote, idExtra: number, tipo: 'Chakras' | 'Fusiones'): PersonajeIncarnumRef | null {
    const soporta = tipo === 'Chakras' ? dote.Extras_soportados?.Extra_chakra : dote.Extras_soportados?.Extra_fusion;
    if (!soporta || idExtra <= 0)
        return null;
    const item = (dote.Extras_disponibles?.[tipo] ?? []).find((extra) => extra.Id === idExtra);
    return refODesconocido(item, idExtra);
}

/**
 * El bloque `incarnum` del personaje que se está creando, con el mismo cálculo que la ficha de la API: reserva con su
 * desglose, capacidad, por clase fusiones a la vez, vínculos, chakras abiertos y CD, chakras y fusiones de dotes y
 * receptáculos. `null` si no tiene nada de incarnum.
 */
export function calcularIncarnumBorrador(e: EntradaIncarnumBorrador): PersonajeIncarnum | null {
    const basica = capacidadBasica(e.nivelPersonaje, e.capacidad);
    const nivel = Math.max(1, toInt(e.nivelPersonaje));
    const dotes = e.dotes.filter((d): d is { dote: Dote; idExtra: number; } => !!d.dote);
    const sustituciones = new Map(dotes
        .map(({ dote }) => dote.Incarnum?.Sustituye_caracteristica)
        .filter((s): s is NonNullable<typeof s> => !!s)
        .map((s) => [normalizarTexto(s.De.Nombre), s.Por.Nombre] as [string, string]));
    const clases = e.clases
        .map((c) => {
            if (!c.clase)
                return null;
            // El moldeado de la clase o, si no moldea, el de un nivel de sustitución tomado (el monje skarn de 10.º).
            const deSustitucion = !c.clase.Moldeado && c.moldeadoSustitucion ? c.moldeadoSustitucion : null;
            const m = c.clase.Moldeado ?? (deSustitucion ? moldeadoComoClase(deSustitucion.moldeado, deSustitucion.nivel) : null);
            // La lista de otra clase: la del nivel de sustitución o la de su propio moldeado (el guerrero de las púas).
            const deOtra = deSustitucion?.moldeado.Lista ?? c.clase.Moldeado?.Lista ?? null;
            const lista = deOtra ? { id: deOtra.Id, nombre: deOtra.Nombre } : null;
            return m ? claseIncarnum(c.nombre, c.nivel, c.clase.Id, m, lista, basica, e.puntuaciones, sustituciones, c.aumentos ?? [],
                nivelesDeLinea(e.clases)) : null;
        })
        .filter((c): c is PersonajeIncarnumClase => !!c);
    // El moldeado racial, como una clase más (el dragón de incarnum, según su edad): su fila, su nivel de moldeador (o sus
    // DG raciales) y la capacidad de sus crisoles (la de su fila o la básica).
    e.raciales.forEach((r) => {
        const fila = filaDeMoldeadoRacial(r.moldeado, e.idCategoriaEdad);
        if (!r.moldeado || !fila)
            return;
        const nivelRacial = fila.Nivel_moldeador ?? Math.max(0, toInt(e.dgsRaciales));
        const lista = { id: r.moldeado.Lista.Id, nombre: r.moldeado.Lista.Nombre };
        const c = claseIncarnum(r.nombre, nivelRacial, r.id, moldeadoRacialComoClase(r.moldeado, fila, nivelRacial), lista,
            fila.Capacidad ?? basica, e.puntuaciones, sustituciones);
        if (c)
            clases.push({
                ...c, origen: 'racial',
                categoriaEdad: fila.Categoria_edad ? { id: fila.Categoria_edad.Id, nombre: fila.Categoria_edad.Nombre } : null,
            });
    });
    // Sin Constitución, los chakras que la piden no están (el del alma): no se abren para nadie.
    const chakrasNoDisponibles = e.sinConstitucion ? (e.chakrasConConstitucion ?? []).map((ch) => ({ ...ch })) : [];
    const sinChakra = new Set(chakrasNoDisponibles.map((ch) => ch.id));
    const disponible = (chakra: PersonajeIncarnumRef) => !sinChakra.has(chakra.id);
    clases.forEach((c) => {
        c.chakrasAbiertos = c.chakrasAbiertos.filter(disponible);
        c.chakrasDobleVinculo = c.chakrasDobleVinculo.filter(disponible);
    });
    const reserva: PersonajeIncarnumParte[] = clases.filter((c) => c.esencia > 0)
        .map((c) => ({ tipo: c.origen ?? 'clase', origen: c.nombre, valor: c.esencia }));
    // La esencia propia de una clase a su nivel (`Reserva_esencia` de su tabla), moldee o no: el campeón incandescente.
    e.clases.forEach((c) => {
        const propia = toInt(c.clase?.Desglose_niveles?.find((n) => toInt(n.Nivel) === toInt(c.nivel))?.Reserva_esencia);
        if (propia > 0)
            reserva.push({ tipo: 'clase', origen: c.nombre, valor: propia });
    });
    const fusionDeDote = (d: { dote: Dote; idExtra: number; }) => extraDe(d.dote, d.idExtra, 'Fusiones');
    const puedeMoldear = clases.some((c) => c.fusionesMaximas > 0) || dotes.some((d) => !!fusionDeDote(d));
    dotes.forEach(({ dote }) => {
        const inc = dote.Incarnum;
        if (!inc)
            return;
        const valor = puedeMoldear && inc.Esencia_reserva_moldeador !== null ? inc.Esencia_reserva_moldeador : inc.Esencia_reserva;
        if (valor)
            reserva.push({ tipo: 'dote', origen: dote.Nombre, valor });
    });
    const otros: [PersonajeIncarnumReceptaculo['tipo'], RasgoIncarnumEntrada][] = [
        ...e.raciales.map((r): ['racial', RasgoIncarnumEntrada] => ['racial', r]),
        ...e.especiales.map((r): ['especial', RasgoIncarnumEntrada] => ['especial', r]),
    ];
    otros.forEach(([tipo, r]) => {
        if (r.esencia?.Reserva)
            reserva.push({ tipo, origen: r.nombre, valor: r.esencia.Reserva });
    });
    const modCon = modificadorCaracteristica(e.puntuaciones[normalizarTexto('Constitución')] ?? 10);
    const modificadoresCapacidad: PersonajeIncarnum['capacidad']['modificadores'] = [];
    dotes.forEach(({ dote }) => {
        const capacidad = dote.Incarnum?.Capacidad;
        if (!capacidad)
            return;
        modificadoresCapacidad.push({
            origen: dote.Nombre, ambito: capacidad.Ambito, bono: capacidad.Bono,
            tope: capacidad.Tope_constitucion ? Math.max(0, modCon) : null,
        });
    });
    // La capacidad de más de sus clases, sin tope: un crisol por chakra o descriptor, o el receptáculo de una dote.
    modificadoresCapacidad.push(...(e.capacidadDeClases ?? []).map((m) => ({ ...m })));
    // La de una dote: la básica más la de más de sus clases para ella, y después las dotes que suben las de incarnum (con su tope).
    const capacidadDote = (idDote: number) => modificadoresCapacidad.filter((m) => m.ambito === 'dotes')
        .reduce((capacidad, m) => capacidadConTope(capacidad, m.bono, m.tope),
            basica + capacidadDeClasesPara(modificadoresCapacidad, 'dote', [idDote]));
    const formacion = e.formacion ?? { fusiones: [], receptaculos: [] };
    const esenciaDe = new Map(formacion.receptaculos.map((r) => [`${r.tipo}:${r.id}`, r.esencia]));
    const receptaculos: PersonajeIncarnumReceptaculo[] = [
        ...dotes.filter(({ dote }) => !!dote.Incarnum?.Receptaculo)
            .map(({ dote }) => ({ tipo: 'dote' as const, id: dote.Id, nombre: dote.Nombre, capacidad: capacidadDote(dote.Id), esencia: 0 })),
        ...otros.filter(([, r]) => !!r.esencia?.Receptaculo)
            .map(([tipo, r]) => ({ tipo, id: r.id, nombre: r.nombre, capacidad: capacidadDeReceptaculo(r, basica), esencia: 0 })),
    ];
    receptaculos.forEach((r) => r.esencia = esenciaDe.get(`${r.tipo}:${r.id}`) ?? 0);
    const chakrasDeDotes = dotes
        .filter(({ dote }) => !!dote.Incarnum?.Abre_chakra)
        .map((d) => ({ chakra: extraDe(d.dote, d.idExtra, 'Chakras'), dote: { id: d.dote.Id, nombre: d.dote.Nombre } }))
        .filter((d): d is PersonajeIncarnum['chakrasDeDotes'][number] => !!d.chakra && disponible(d.chakra));
    // Los chakras que admiten más de una fusión a la vez, moldeadas y vinculadas (Chakra doble).
    const chakrasDobles = dotes
        .filter(({ dote }) => toInt(dote.Incarnum?.Fusiones_en_chakra) > 1)
        .map((d) => ({
            chakra: extraDe(d.dote, d.idExtra, 'Chakras'),
            dote: { id: d.dote.Id, nombre: d.dote.Nombre },
            fusiones: toInt(d.dote.Incarnum?.Fusiones_en_chakra),
        }))
        .filter((d): d is PersonajeIncarnum['chakrasDobles'][number] => !!d.chakra && disponible(d.chakra));
    const fusionesDeDotes = dotes
        .map((d) => ({ d, fusion: fusionDeDote(d) }))
        .filter(({ fusion }) => !!fusion)
        .map(({ d, fusion }) => ({
            fusion: fusion!,
            dote: { id: d.dote.Id, nombre: d.dote.Nombre },
            nivelMoldeador: d.dote.Incarnum?.Divisor_nivel_moldeador ? nivelMoldeador(nivel, d.dote.Incarnum.Divisor_nivel_moldeador) : null,
            cd: d.dote.Incarnum?.Caracteristica_cd_fusion
                ? cdFusion(sustituida(d.dote.Incarnum.Caracteristica_cd_fusion.Nombre, sustituciones), e.puntuaciones)
                : null,
        }));
    const total = reserva.reduce((suma, p) => suma + p.valor, 0);
    const puntosGolpe: PersonajeIncarnumParte[] = dotes.map(({ dote }) => {
        const inc = dote.Incarnum;
        const tipo = inc?.Pg_por_dote?.Tipo.Id;
        const delTipo = tipo ? dotes.filter((d) => (d.dote.Tipos ?? []).some((t) => toInt(t?.Id) === tipo)).length : 0;
        return { tipo: 'dote', origen: dote.Nombre, valor: toInt(inc?.Pg_por_esencia) * total + toInt(inc?.Pg_por_dote?.Valor) * delTipo };
    }).filter((p) => p.valor !== 0);
    const fusionesMoldeadas = formacion.fusiones.length;
    const bonosHabilidad = e.raciales.flatMap((r) => (r.esencia?.Habilidades_por_fusiones ?? []).map((h) => ({
        origen: r.nombre,
        habilidad: h.Habilidad,
        idsHabilidad: [...h.Ids_habilidad],
        bono: h.Bono + Math.floor(fusionesMoldeadas / Math.max(1, h.Fusiones_por_punto)),
        fusiones: fusionesMoldeadas,
    })));
    const chakrasDeClases = (e.chakrasDeClases ?? []).filter((d) => disponible(d.chakra))
        .map((d) => ({ chakra: { ...d.chakra }, clase: { ...d.clase } }));
    if (clases.length < 1 && !total && receptaculos.length < 1 && chakrasDeDotes.length < 1 && chakrasDeClases.length < 1 && chakrasDobles.length < 1
        && fusionesDeDotes.length < 1 && puntosGolpe.length < 1 && bonosHabilidad.length < 1)
        return null;
    const bloque: PersonajeIncarnum = {
        nivelPersonaje: nivel,
        reserva: { total, desglose: reserva },
        capacidad: { basica, modificadores: modificadoresCapacidad },
        puedeMoldear,
        clases,
        chakrasDeDotes,
        chakrasDeClases,
        chakrasNoDisponibles,
        chakrasDobles,
        fusionesDeDotes,
        receptaculos,
        puntosGolpe,
        bonosHabilidad,
        formacion: null,
    };
    bloque.formacion = formacionDelBorrador(formacion, bloque, e.fusiones ?? []);
    return bloque;
}

/**
 * Las actitudes de las filas de resistencia de una fusión que van por actitud (tanda 8z: la casulla planar da frío con el
 * bueno, ácido con el maligno, fuego con el legal y electricidad con el caótico), una vez cada una y por su orden.
 */
export function actitudesDeResistenciaDeFusion(fusion: Pick<Fusion, 'Resistencias_energia'> | null | undefined): { Id: number; Nombre: string; }[] {
    const vistas = new Map<number, string>();
    (fusion?.Resistencias_energia ?? []).forEach((fila) => {
        const id = toInt(fila?.Id_actitud);
        if (id > 0 && !vistas.has(id))
            vistas.set(id, `${fila?.Actitud ?? ''}`.trim());
    });
    return Array.from(vistas, ([Id, Nombre]) => ({ Id, Nombre }));
}

/**
 * Los componentes de su alineamiento con los que puede moldear una fusión de resistencias por actitud (tanda 8z): los de
 * `actitudesDeResistenciaDeFusion` que tiene en su alineamiento (`actitudes`). Con dos, la formación pide elegir uno
 * (`idActitud`); con uno, es ese; vacío en las demás fusiones.
 */
export function componentesDelMoldeado(fusion: Pick<Fusion, 'Resistencias_energia'> | null | undefined, actitudes: ReadonlyArray<number>): { Id: number; Nombre: string; }[] {
    const suyas = new Set(actitudes.map((a) => toInt(a)));
    return actitudesDeResistenciaDeFusion(fusion).filter((a) => suyas.has(a.Id));
}

/** Los chakras a los que se vincula una fusión de la formación: el vínculo y el segundo (el doble vínculo), si los tiene. */
export function vinculosDeFusion(f: { idChakraVinculo?: number | null; idChakraSegundoVinculo?: number | null; }): number[] {
    return [f.idChakraVinculo, f.idChakraSegundoVinculo].map((id) => toInt(id)).filter((id) => id > 0);
}

/**
 * La capacidad de una fusión antes de las dotes de una sola fusión: la de su clase (o la del chakra al que se vincula, si
 * la sube más: el tótem; con dos vínculos, la mejor).
 */
function capacidadDeFusion(clase: PersonajeIncarnumClase | undefined, vinculos: number[], basica: number): number {
    if (!clase)
        return basica;
    const porChakra = clase.capacidadChakras.filter((c) => vinculos.includes(c.chakra.id)).map((c) => c.capacidad);
    return porChakra.length > 0 ? Math.max(...porChakra) : clase.capacidadFusiones;
}

/**
 * Reparte las dotes que suben la capacidad de una sola fusión entre las que pasan de la suya (una fusión por dote, cada una
 * con su tope). Devuelve lo que suma a cada fusión, o `null` si no hay forma de cubrirlas todas. Prueba los repartos
 * posibles, como `asignar_capacidad_extra` de la API: son pocas fusiones y pocas dotes.
 */
function asignarCapacidadExtra(bases: number[], esencias: number[], modificadores: { bono: number; tope: number | null; }[]): number[] | null {
    const necesitan = bases.map((base, i) => i).filter((i) => esencias[i] > bases[i]).sort((a, b) => (bases[a] - esencias[a]) - (bases[b] - esencias[b]));
    const asignado = bases.map(() => 0);
    const usadas = modificadores.map(() => false);
    const cubrir = (k: number): boolean => {
        if (k === necesitan.length)
            return true;
        const i = necesitan[k];
        for (let j = 0; j < modificadores.length; j++) {
            const extra = capacidadConTope(bases[i], modificadores[j].bono, modificadores[j].tope) - bases[i];
            if (usadas[j] || bases[i] + extra < esencias[i])
                continue;
            usadas[j] = true;
            asignado[i] = extra;
            if (cubrir(k + 1))
                return true;
            usadas[j] = false;
            asignado[i] = 0;
        }
        return false;
    };
    return cubrir(0) ? asignado : null;
}

/**
 * La capacidad de cada fusión de la formación: la de su clase más la de más de las clases por su chakra de vínculo y por
 * sus descriptores (del catálogo de fusiones, `catalogo`), y lo que le suman las dotes de una sola fusión.
 */
export function capacidadesDeFormacion(
    bloque: PersonajeIncarnum,
    fusiones: {
        idFusion?: number; idClase?: number | null; idRacial?: number | null; idChakraVinculo?: number | null;
        idChakraSegundoVinculo?: number | null; esencia: number;
    }[],
    catalogo: Fusion[] = [],
): { bases: number[]; extra: number[] | null; } {
    const clases = fuentesPorClave(bloque);
    const descriptores = (idFusion: number | undefined) =>
        (catalogo.find((item) => item.Id === toInt(idFusion))?.Descriptores ?? []).map((d) => d.Id);
    const deClases = bloque.capacidad.modificadores;
    const fuente = (f: { idClase?: number | null; idRacial?: number | null; }) => {
        const clave = claveFuenteDeFusion(f);
        return clave ? clases.get(clave) : undefined;
    };
    const bases = fusiones.map((f) => capacidadDeFusion(fuente(f), vinculosDeFusion(f), bloque.capacidad.basica)
        + capacidadDeClasesPara(deClases, 'chakra', vinculosDeFusion(f))
        + capacidadDeClasesPara(deClases, 'descriptor', descriptores(f.idFusion)));
    const modificadores = bloque.capacidad.modificadores.filter((m) => m.ambito === 'fusiones');
    return { bases, extra: asignarCapacidadExtra(bases, fusiones.map((f) => f.esencia), modificadores) };
}

/** La esencia que reparte una formación entre sus fusiones y sus receptáculos. */
export function esenciaInvertida(formacion: FormacionIncarnumDto | null | undefined): number {
    return (formacion?.fusiones ?? []).reduce((s, f) => s + toInt(f.esencia), 0)
        + (formacion?.receptaculos ?? []).reduce((s, r) => s + toInt(r.esencia), 0);
}

/** El componente elegido al moldearla (`idActitud`), con el nombre de su fila, como `actitud` de la ficha; `null` sin él. */
function actitudDelBorrador(fusion: Fusion | undefined, idActitud: number | null | undefined): { id: number; nombre: string; } | null {
    const id = toInt(idActitud);
    if (id <= 0)
        return null;
    return { id, nombre: actitudesDeResistenciaDeFusion(fusion).find((a) => a.Id === id)?.Nombre ?? '' };
}

function formacionDelBorrador(formacion: FormacionIncarnumDto, bloque: PersonajeIncarnum, catalogo: Fusion[]): PersonajeIncarnumFormacion | null {
    if (formacion.fusiones.length < 1 && formacion.receptaculos.length < 1)
        return null;
    const clases = fuentesPorClave(bloque);
    const deDote = new Map(bloque.fusionesDeDotes.map((d) => [d.fusion.id, d]));
    const { bases, extra } = capacidadesDeFormacion(bloque, formacion.fusiones, catalogo);
    const chakraRef = (fusion: Fusion | undefined, id: number | null | undefined): PersonajeIncarnumRef | null =>
        id ? refODesconocido(fusion?.Chakras.find((c) => c.Id === id), id) : null;
    return {
        fusiones: formacion.fusiones.map((f, i) => {
            const fusion = catalogo.find((item) => item.Id === f.idFusion);
            const claveFuente = claveFuenteDeFusion(f);
            const clase = claveFuente ? clases.get(claveFuente) : undefined;
            const dote = clase ? undefined : deDote.get(f.idFusion);
            const cd = clase ? clase.cd : dote?.cd ?? null;
            // Con dos vínculos, el mejor.
            const porVinculo = clase ? clase.nivelMoldeadorChakras.filter((n) => vinculosDeFusion(f).includes(n.chakra.id)).map((n) => n.nivelMoldeador) : [];
            const moldeador = clase
                ? (porVinculo.length > 0 ? Math.max(...porVinculo) : clase.nivelMoldeador)
                : (dote?.nivelMoldeador ?? null);
            return {
                fusion: refODesconocido(fusion, f.idFusion),
                clase: clase && (clase.origen ?? 'clase') === 'clase' ? { id: clase.id, nombre: clase.nombre } : null,
                racial: clase?.origen === 'racial' ? { id: clase.id, nombre: clase.nombre } : null,
                chakra: chakraRef(fusion, f.idChakra)!,
                vinculo: chakraRef(fusion, f.idChakraVinculo),
                segundoVinculo: chakraRef(fusion, f.idChakraSegundoVinculo),
                ...(toInt(f.idActitud) > 0 ? { actitud: actitudDelBorrador(fusion, f.idActitud) } : {}),
                esencia: f.esencia,
                capacidad: bases[i] + (extra?.[i] ?? 0),
                nivelMoldeador: moldeador,
                cd: cd ? cd.base + f.esencia : null,
            };
        }),
        esenciaInvertida: esenciaInvertida(formacion),
    };
}

// --- Prerrequisitos nuevos ---------------------------------------------------------------------------------------------

/** Lo que miran los prerrequisitos de incarnum de dotes y clases. */
export interface IncarnumPrerrequisitos {
    reserva: number;
    nivelMoldeador: number;
    fusiones: number;
    vinculos: number;
    chakrasVinculables: number[];
}

/** Los números del incarnum para los prerrequisitos (`esencia_minima`, `nivel_moldeador`, `fusiones_minimas`…). */
export function incarnumParaPrerrequisitos(bloque: PersonajeIncarnum | null | undefined): IncarnumPrerrequisitos {
    if (!bloque)
        return { reserva: 0, nivelMoldeador: 0, fusiones: 0, vinculos: 0, chakrasVinculables: [] };
    return {
        reserva: bloque.reserva.total,
        nivelMoldeador: Math.max(0, ...bloque.clases.map((c) => c.nivelMoldeador), ...bloque.fusionesDeDotes.map((d) => d.nivelMoldeador ?? 0)),
        fusiones: fusionesALaVez(bloque),
        vinculos: vinculosALaVez(bloque),
        chakrasVinculables: chakrasAbiertos(bloque).map((chakra) => chakra.id),
    };
}

/**
 * Si el personaje cumple un prerrequisito de incarnum, o `null` si la clave no es de incarnum. `lanzadorArcano`: su nivel
 * de lanzador arcano (`sin_lanzador_arcano`).
 */
export function cumplePrerrequisitoIncarnum(
    clave: string,
    entrada: Record<string, any>,
    incarnum: IncarnumPrerrequisitos,
    lanzadorArcano: number,
): boolean | null {
    const cantidad = toInt(entrada?.['Cantidad'] ?? entrada?.['cantidad'], 1);
    switch (clave) {
        case 'esencia_minima':
            return incarnum.reserva >= Math.max(1, cantidad);
        case 'sin_esencia':
            return incarnum.reserva <= 0;
        case 'nivel_moldeador':
            return incarnum.nivelMoldeador >= toInt(entrada?.['Nivel'] ?? entrada?.['nivel'], 1);
        case 'fusiones_minimas':
            return incarnum.fusiones >= Math.max(1, cantidad);
        case 'vinculos_minimos':
            return incarnum.vinculos >= Math.max(1, cantidad);
        case 'vinculo_chakra':
            return incarnum.chakrasVinculables.includes(toInt(entrada?.['Id_chakra'] ?? entrada?.['id_chakra']));
        case 'sin_lanzador_arcano':
            return toInt(lanzadorArcano) <= 0;
        default:
            return null;
    }
}

/** Las claves de los prerrequisitos de incarnum (las demás las evalúa cada evaluador como siempre). */
export const CLAVES_PRERREQUISITOS_INCARNUM: readonly string[] = [
    'esencia_minima', 'sin_esencia', 'nivel_moldeador', 'fusiones_minimas', 'vinculos_minimos', 'vinculo_chakra', 'sin_lanzador_arcano',
];

// --- Las fusiones que puede moldear y la formación de partida ---------------------------------------------------------

/** Las actitudes (componentes de alineamiento) del alineamiento básico del personaje y lo que dejan sus dotes. */
export interface AlineamientoParaFusiones {
    /** Los `Id` de las `Actitudes` de su alineamiento básico (`GET /alineamientos/basicos`). */
    actitudes: number[];
    /** Los descriptores que sus dotes dejan moldear sin mirar el alineamiento (`Descriptores_sin_alineamiento`). */
    descriptoresSinAlineamiento: number[];
}

/**
 * Si una clase que limita su lista por alineamiento deja moldear la fusión: cada descriptor de alineamiento de la fusión
 * (`Actitud`) es un componente del alineamiento del personaje, la fusión toma el de quien la moldea o una dote suya deja
 * moldear las de alguno de sus descriptores.
 */
export function alineamientoPermiteFusion(fusion: Fusion, alineamiento: AlineamientoParaFusiones): boolean {
    if (fusion.Alineado_portador || fusion.Descriptores.some((d) => alineamiento.descriptoresSinAlineamiento.includes(d.Id)))
        return true;
    return fusion.Descriptores.filter((d) => d.Actitud).every((d) => alineamiento.actitudes.includes(d.Actitud!.Id));
}

/**
 * Las fusiones de la lista de la clase que puede moldear el personaje (con el límite de alineamiento si la clase lo tiene).
 * `idLista`: la clase de cuya lista moldea (`PersonajeIncarnumClase.lista`; la del nacido del alma para el monje skarn).
 */
export function fusionesMoldeables(idLista: number, limitada: boolean, fusiones: Fusion[], alineamiento: AlineamientoParaFusiones): Fusion[] {
    return fusiones.filter((f) => f.Clases.some((c) => c.Id === idLista) && (!limitada || alineamientoPermiteFusion(f, alineamiento)));
}

/**
 * Cuántas fusiones admite cada chakra a la vez, moldeadas y vinculadas, si es más de una (Chakra doble: 2; no se acumula
 * en el mismo chakra). Los demás, una (`fusiones_por_chakra` de la API).
 */
export function fusionesPorChakra(bloque: PersonajeIncarnum | null | undefined): Map<number, number> {
    const limites = new Map<number, number>();
    (bloque?.chakrasDobles ?? []).forEach((d) => limites.set(d.chakra.id, Math.max(limites.get(d.chakra.id) ?? 1, toInt(d.fusiones, 1))));
    return limites;
}

/** Un fallo de la formación de partida, con el `code` y el `field` de la API. */
export interface FalloFormacion {
    code: string;
    field: string;
    mensaje: string;
}

/**
 * Las clases cuyos vínculos sirven para vincular a ese chakra la fusión de una dote: las que lo tienen abierto a su nivel
 * o, si lo abre para todas una dote Chakra … abierto o una clase (`chakrasDeClases`), cualquiera que tenga vínculos
 * (`_clases_para_vinculo` de la API).
 */
function clasesParaVinculo(clases: PersonajeIncarnumClase[], idChakra: number, abiertoParaTodas: boolean): string[] {
    return clases.filter((c) => (abiertoParaTodas && c.vinculos > 0) || c.chakrasAbiertos.some((ch) => ch.id === idChakra))
        .map(claveFuenteIncarnum);
}

/**
 * Reparte las fusiones de dotes vinculadas (nombre y clases que abren su chakra) entre los vínculos que les quedan a esas
 * clases: el nombre de la primera que ya no cabe en ningún reparto, o `null` si caben todas (`_sin_vinculo_libre` de la API).
 */
function sinVinculoLibre(pendientes: { nombre: string; candidatas: string[]; }[], libres: Map<string, number>): string | null {
    const cabe = (lista: typeof pendientes, quedan: Map<string, number>): boolean => {
        if (lista.length < 1)
            return true;
        for (const idClase of lista[0].candidatas) {
            if ((quedan.get(idClase) ?? 0) > 0) {
                quedan.set(idClase, quedan.get(idClase)! - 1);
                if (cabe(lista.slice(1), quedan))
                    return true;
                quedan.set(idClase, quedan.get(idClase)! + 1);
            }
        }
        return false;
    };
    for (let k = pendientes.length; k >= 0; k--) {
        if (cabe(pendientes.slice(0, k), new Map(libres)))
            return k === pendientes.length ? null : pendientes[k].nombre;
    }
    return null;
}

/**
 * Comprueba la formación de partida como la API (`incarnum_formacion.validar_formacion`): devuelve el primer fallo, con el
 * mismo `code` y `field`, o `null` si cumple. `fusiones`: el catálogo; `nombresChakras`: los nombres por id.
 */
export function validarFormacionIncarnum(
    formacion: FormacionIncarnumDto,
    bloque: PersonajeIncarnum | null,
    fusiones: Fusion[],
    alineamiento: AlineamientoParaFusiones,
    nombresChakras: Map<number, string> = new Map(),
): FalloFormacion | null {
    const b: PersonajeIncarnum = bloque ?? {
        nivelPersonaje: 1, reserva: { total: 0, desglose: [] }, capacidad: { basica: 0, modificadores: [] }, puedeMoldear: false,
        clases: [], chakrasDeDotes: [], chakrasDeClases: [], chakrasNoDisponibles: [], chakrasDobles: [], fusionesDeDotes: [],
        receptaculos: [], puntosGolpe: [],
        bonosHabilidad: [], formacion: null,
    };
    const fallo = (code: string, field: string, mensaje: string): FalloFormacion => ({ code, field, mensaje });
    const limites = fusionesPorChakra(b);
    const limite = (id: number) => limites.get(id) ?? 1;
    // Por su clave (`claveFuenteIncarnum`): una clase y un racial que moldea pueden tener el mismo id.
    const clases = fuentesPorClave(b);
    // Sin Constitución no tiene los chakras que la piden (el del alma): no se ocupan ni se vinculan.
    const noDisponibles = idsChakrasNoDisponibles(b);
    const deDotes = new Set(b.fusionesDeDotes.map((d) => d.fusion.id));
    // Las dotes Chakra … abierto abren su chakra: se vincula con los vínculos de la clase y, sin ninguno, con el de la dote.
    const abiertosPorDotes = new Set(b.chakrasDeDotes.map((d) => d.chakra.id));
    // Los que abre una clase a su nivel valen igual para los crisoles de todas sus clases, sin la excepción de quien no
    // tiene vínculos (decisión D5 del estudio de las clases de prestigio de incarnum).
    const abiertosPorClases = new Set((b.chakrasDeClases ?? []).map((d) => d.chakra.id));
    const sinVinculosDeClase = b.clases.reduce((suma, c) => suma + c.vinculos, 0) <= 0;
    const nombreChakra = (id: number | null | undefined, porDefecto = '') => nombresChakras.get(toInt(id)) ?? porDefecto;
    const vistas = new Set<number>();
    const ocupados = new Map<number, number>();
    const vinculados = new Map<number, number>();
    const dobles = new Set<string>();
    const porClase = new Map<string, number>();
    const vinculosPorClase = new Map<string, number>();
    const pendientes: { nombre: string; candidatas: string[]; }[] = [];
    for (let i = 0; i < formacion.fusiones.length; i++) {
        const f = formacion.fusiones[i];
        const ruta = `incarnum.fusiones[${i}]`;
        const fusion = fusiones.find((item) => item.Id === f.idFusion);
        if (!fusion)
            return fallo('fusion_no_encontrada', `${ruta}.idFusion`, 'Algún crisol de almas de la formación no existe.');
        const nombre = fusion.Nombre;
        if (vistas.has(f.idFusion))
            return fallo('fusion_repetida', `${ruta}.idFusion`, `${nombre} solo se puede moldear una vez.`);
        vistas.add(f.idFusion);
        // El componente del alineamiento con que la moldea (la casulla planar; `_comprobar_actitud` de la API, tanda 8z).
        const propias = actitudesDeResistenciaDeFusion(fusion).map((a) => a.Id);
        const campoActitud = `${ruta}.idActitud`;
        if (toInt(f.idActitud) > 0) {
            if (!propias.includes(toInt(f.idActitud)))
                return fallo('dato_no_valido', campoActitud, `${nombre} no se moldea con ese componente del alineamiento.`);
            if (!alineamiento.actitudes.map((a) => toInt(a)).includes(toInt(f.idActitud)))
                return fallo('dato_no_valido', campoActitud, `${nombre}: el componente elegido no es de su alineamiento.`);
        } else if (componentesDelMoldeado(fusion, alineamiento.actitudes).length > 1) {
            return fallo('dato_no_valido', campoActitud, `${nombre}: elige con qué componente de su alineamiento lo moldea.`);
        }
        const fuente = claveFuenteDeFusion(f);
        const clase = fuente ? clases.get(fuente) : undefined;
        if (fuente) {
            if (!clase)
                return toInt(f.idRacial) > 0
                    ? fallo('clase_sin_moldeado', `${ruta}.idRacial`, `${nombre}: el personaje no moldea crisoles de almas con ese racial.`)
                    : fallo('clase_sin_moldeado', `${ruta}.idClase`, `${nombre}: el personaje no moldea crisoles de almas con esa clase.`);
            // La lista de la clase o, con el moldeado de un nivel de sustitución, la de otra (el monje skarn: la del nacido del alma).
            const lista = clase.lista ?? { id: clase.id, nombre: clase.nombre };
            if (!fusion.Clases.some((c) => c.Id === lista.id))
                return fallo('fusion_fuera_de_lista', `${ruta}.idFusion`, `${nombre} no está en la lista de crisoles de almas de ${lista.nombre}.`);
            if (clase.limitadoPorAlineamiento && !alineamientoPermiteFusion(fusion, alineamiento))
                return fallo('fusion_no_alineada', `${ruta}.idFusion`, `${nombre} no se puede moldear con el alineamiento del personaje.`);
            porClase.set(fuente, (porClase.get(fuente) ?? 0) + 1);
        } else if (!deDotes.has(f.idFusion)) {
            return fallo('fusion_fuera_de_lista', `${ruta}.idFusion`, `${nombre} no es de ninguna de sus clases ni la ha elegido con una dote.`);
        }
        const chakra = fusion.Chakras.find((c) => c.Id === f.idChakra);
        if (!chakra || !chakra.Ocupa || noDisponibles.has(f.idChakra))
            return fallo('chakra_no_valido', `${ruta}.idChakra`, `${nombre} no se puede moldear en el chakra ${nombreChakra(f.idChakra, chakra?.Nombre ?? 'elegido')}.`);
        const enChakra = limite(f.idChakra);
        if ((ocupados.get(f.idChakra) ?? 0) >= enChakra)
            return fallo('chakra_ocupado', `${ruta}.idChakra`, `El chakra ${nombreChakra(f.idChakra, chakra.Nombre)} ya tiene `
                + (enChakra === 1 ? 'un crisol de almas.' : `${enChakra} crisoles de almas.`));
        ocupados.set(f.idChakra, (ocupados.get(f.idChakra) ?? 0) + 1);
        const segundo = toInt(f.idChakraSegundoVinculo) > 0 ? toInt(f.idChakraSegundoVinculo) : null;
        if (segundo !== null) {
            // Doble vínculo (el tótem del totemista de nivel 11): a la vez el chakra que ocupa y uno de los de su clase,
            // una sola fusión por cada uno de ellos.
            const par = [toInt(f.idChakraVinculo), segundo];
            const doble = par.includes(f.idChakra) ? par.filter((id) => id !== f.idChakra) : [];
            const permitidos = clase ? clase.chakrasDobleVinculo.map((ch) => ch.id) : [];
            const campoSegundo = `${ruta}.idChakraSegundoVinculo`;
            if (par[0] === par[1] || doble.length !== 1 || !permitidos.includes(doble[0]))
                return fallo('vinculo_no_valido', campoSegundo, `${nombre} no se puede vincular a la vez a los chakras `
                    + `${nombreChakra(par[0], 'elegido')} y ${nombreChakra(segundo, 'elegido')}.`);
            const clave = `${fuente}:${doble[0]}`;
            if (dobles.has(clave))
                return fallo('vinculo_no_valido', campoSegundo,
                    `Con ${clase!.nombre} solo un crisol de almas se vincula a la vez al chakra ${nombreChakra(doble[0])} y al que ocupa.`);
            dobles.add(clave);
        }
        const vinculos: [number | null | undefined, string][] = [[f.idChakraVinculo, `${ruta}.idChakraVinculo`], [segundo, `${ruta}.idChakraSegundoVinculo`]];
        for (const [vinculo, campo] of vinculos) {
            if (!vinculo)
                continue;
            const destino = fusion.Chakras.find((c) => c.Id === vinculo);
            if (!destino || !destino.Vinculo || (vinculo !== f.idChakra && destino.Ocupa) || noDisponibles.has(vinculo))
                return fallo('vinculo_no_valido', campo, `${nombre} no se puede vincular al chakra ${nombreChakra(vinculo, destino?.Nombre ?? 'elegido')}.`);
            const cabe = limite(vinculo);
            if ((vinculados.get(vinculo) ?? 0) >= cabe)
                return fallo('vinculo_repetido', campo, `El chakra ${nombreChakra(vinculo, destino.Nombre)} ya tiene `
                    + (cabe === 1 ? 'un crisol de almas vinculado.' : `${cabe} crisoles de almas vinculados.`));
            vinculados.set(vinculo, (vinculados.get(vinculo) ?? 0) + 1);
            const porDote = abiertosPorDotes.has(vinculo);
            if (porDote && sinVinculosDeClase)
                continue;
            const paraTodas = porDote || abiertosPorClases.has(vinculo);
            const candidatas = clase ? [] : clasesParaVinculo(b.clases, vinculo, paraTodas);
            if (clase && (paraTodas || clase.chakrasAbiertos.some((ch) => ch.id === vinculo)))
                // Cada vínculo gasta uno de su clase (el doble vínculo, dos).
                vinculosPorClase.set(fuente!, (vinculosPorClase.get(fuente!) ?? 0) + 1);
            else if (!clase && candidatas.length > 0)
                // Moldear fusión: a cualquier chakra abierto de sus clases, con un vínculo de alguna (se reparten al final).
                pendientes.push({ nombre, candidatas });
            else
                return fallo('chakra_cerrado', campo, `${nombre}: el chakra ${nombreChakra(vinculo, destino.Nombre)} aún no está abierto para vincular.`);
        }
    }
    for (const [clave, cantidad] of porClase) {
        const c = clases.get(clave)!;
        if (cantidad > c.fusionesMaximas)
            return fallo('demasiadas_fusiones', 'incarnum.fusiones', `Con ${c.nombre} puede moldear como mucho ${c.fusionesMaximas} crisoles de almas a la vez.`);
    }
    for (const [clave, cantidad] of vinculosPorClase) {
        const c = clases.get(clave)!;
        if (cantidad > c.vinculos)
            return fallo('demasiados_vinculos', 'incarnum.fusiones', `Con ${c.nombre} puede vincular como mucho ${c.vinculos} crisoles de almas a la vez.`);
    }
    const libres = new Map(b.clases.map((c) => [claveFuenteIncarnum(c), c.vinculos - (vinculosPorClase.get(claveFuenteIncarnum(c)) ?? 0)]));
    const sinVinculo = sinVinculoLibre(pendientes, libres);
    if (sinVinculo !== null)
        return fallo('demasiados_vinculos', 'incarnum.fusiones', `${sinVinculo}: sus clases ya no tienen vínculos libres en ese chakra.`);
    const { bases, extra } = capacidadesDeFormacion(b, formacion.fusiones, fusiones);
    if (extra === null) {
        let peor = 0;
        formacion.fusiones.forEach((f, i) => {
            if (f.esencia - bases[i] > formacion.fusiones[peor].esencia - bases[peor])
                peor = i;
        });
        const nombre = fusiones.find((item) => item.Id === formacion.fusiones[peor].idFusion)?.Nombre ?? '';
        return fallo('capacidad_superada', `incarnum.fusiones[${peor}].esencia`, `${nombre} admite como mucho ${bases[peor]} de esencia.`);
    }
    const vistosReceptaculos = new Set<string>();
    for (let j = 0; j < formacion.receptaculos.length; j++) {
        const r = formacion.receptaculos[j];
        const ruta = `incarnum.receptaculos[${j}]`;
        const receptaculo = b.receptaculos.find((item) => item.tipo === r.tipo && item.id === r.id);
        if (!receptaculo)
            return fallo('receptaculo_no_valido', ruta, 'Algún receptáculo de la formación no es del personaje o no admite esencia.');
        const clave = `${r.tipo}:${r.id}`;
        if (vistosReceptaculos.has(clave))
            return fallo('receptaculo_repetido', ruta, `${receptaculo.nombre} está repetido en la formación.`);
        vistosReceptaculos.add(clave);
        if (r.esencia > receptaculo.capacidad)
            return fallo('capacidad_superada', `${ruta}.esencia`, `${receptaculo.nombre} admite como mucho ${receptaculo.capacidad} de esencia.`);
    }
    const total = esenciaInvertida(formacion);
    if (total > b.reserva.total)
        return fallo('esencia_insuficiente', 'incarnum', `La formación reparte ${total} de esencia y la reserva es de ${b.reserva.total}.`);
    return null;
}

/** Los códigos de error de la formación de partida que da `POST /personajes/add` (tabla de `docs/publica/INCARNUM.md`). */
export const CODIGOS_FALLO_FORMACION: readonly string[] = [
    'fusion_no_encontrada', 'fusion_repetida', 'clase_sin_moldeado', 'fusion_fuera_de_lista', 'fusion_no_alineada',
    'chakra_no_valido', 'chakra_ocupado', 'vinculo_no_valido', 'vinculo_repetido', 'chakra_cerrado', 'demasiadas_fusiones',
    'demasiados_vinculos', 'capacidad_superada', 'receptaculo_no_valido', 'receptaculo_repetido', 'esencia_insuficiente',
];
