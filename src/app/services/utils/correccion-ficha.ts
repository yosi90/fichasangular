import { CARACTERISTICAS, Caracteristica } from 'src/app/interfaces/caracteristica';
import {
    PersonajeConjuroAdicionalDto, PersonajeCreateCompaneroDto, PersonajeCreateFamiliarDto, PersonajeCreateMonturaDto, PersonajeCreateNivelEleccionDto, PersonajeCreateRequestDto,
} from 'src/app/interfaces/personajes-api';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { esOrigenDelFamiliar } from './familiar-reglas';
import { vecesQueApuntanLaAptitud } from './niveles-creacion';
import { mismoExtra, toInt } from './normalizacion';
import { DecisionHomebrew } from './personaje-oficialidad';
import type { HuecoDote } from './progresion-epica';
import { aplicarHabilidadesDelMotor, aplicarModificadoresDelMotor, diferencia, familiarConLoDelMotor } from './subida-nivel';

/*
 * La corrección de la ficha (roadmap de sesiones, fase 6; guía `docs/publica/SESIONES_FRONT.md`, «Modificar y corregir»):
 * la web parte de la `entrada` de la sesión abierta y manda a `PUT /personajes/{id}/ficha` esa misma ficha con lo
 * corregido. Lo que sale del motor (las puntuaciones recalculadas desde su base, los PG con la Constitución retroactiva)
 * va como diferencia sobre lo guardado, y lo que se quita, quitado de la `entrada` y de las elecciones de sus niveles: así
 * no se pierde nada de lo que el motor no sabe leer de la ficha (orígenes, extras, competencias, la mascota…).
 */

/** Las claves de las características en la ficha del alta (en minúsculas, «fuerza») y en el motor («Fuerza»). */
export const CARACTERISTICAS_DEL_ALTA: ReadonlyArray<readonly [string, Caracteristica]> = CARACTERISTICAS
    .map((key) => [key.toLowerCase(), key] as const);

/**
 * Las salvaciones: su clave en la ficha del alta («fortaleza», la de `modificadores.salvaciones` y de los totales) y su
 * nombre, que es también su campo en la tabla de la clase (`Salvaciones.Fortaleza`).
 */
export const SALVACIONES_DEL_ALTA = [['fortaleza', 'Fortaleza'], ['reflejos', 'Reflejos'], ['voluntad', 'Voluntad']] as const;

/** Las claves de la característica con ese `id_caracteristica` (1, la fuerza, … 6, el carisma: el orden de `CARACTERISTICAS`). */
export function caracteristicaDelAlta(id: unknown): readonly [string, Caracteristica] | undefined {
    return CARACTERISTICAS_DEL_ALTA[toInt(id) - 1];
}

export interface DoteDeLaFicha {
    idDote: number;
    idExtra: number;
    origen: string;
}

/**
 * Una dote de la ficha que no cumple sus prerrequisitos (`dotesSinSusPrerrequisitos` del motor): su nombre, las razones y
 * el nivel en que la eligió (o `null`). `encadenada`, si no los cumple solo porque pide otra que no los cumple (tanda 8h,
 * E9).
 */
export interface DoteSinSusPrerrequisitos extends DoteDeLaFicha {
    nombre: string;
    razones: string[];
    nivel: number | null;
    encadenada?: boolean;
}

/**
 * La clave de una dote de la ficha (su id, su extra y su origen), para ver cuáles de `dotesSinSusPrerrequisitos` son
 * nuevas. La usan el motor (`dotesSinPrerrequisitosTrasPerder`), el reciclaje y la raza mutada adquirida.
 */
export function claveDoteDeLaFicha(d: DoteDeLaFicha): string {
    return `${d.idDote}|${d.idExtra}|${d.origen}`;
}

/** La misma clave (`claveDoteDeLaFicha`) de una dote contextual del personaje (`DotesContextuales`). */
export function claveDeLaDoteContextual(item: any): string {
    return claveDoteDeLaFicha({ idDote: toInt(item?.Dote?.Id), idExtra: toInt(item?.Contexto?.Id_extra), origen: `${item?.Contexto?.Origen ?? ''}` });
}

/**
 * Las competencias directas de la ficha (las que no salen de su clase, su raza ni sus dotes: `colecciones.competencia_*`,
 * contrato en `personajes.md`), con el campo de su id en el cuerpo y su nombre para la persona.
 */
export const COMPETENCIAS_DIRECTAS = [
    { clave: 'competencia_arma', campo: 'idArma', etiqueta: 'Arma' },
    { clave: 'competencia_armadura', campo: 'idArmadura', etiqueta: 'Armadura' },
    { clave: 'competencia_grupo_arma', campo: 'idGrupoArma', etiqueta: 'Grupo de armas' },
    { clave: 'competencia_grupo_armadura', campo: 'idGrupoArmadura', etiqueta: 'Grupo de armaduras' },
] as const;

export type ClaveCompetenciaDirecta = typeof COMPETENCIAS_DIRECTAS[number]['clave'];

/** Una competencia directa: su id en su catálogo y su origen (como mucho 100 caracteres; vacío si no lo tiene). */
export interface CompetenciaDirecta {
    id: number;
    origen: string;
}

/** Las competencias directas de la `entrada` de la sesión, por su clave (una repetida, una vez, como la API). */
export function competenciasDirectasDeLaEntrada(entrada: PersonajeCreateRequestDto | null | undefined)
    : Record<ClaveCompetenciaDirecta, CompetenciaDirecta[]> {
    const salida = {} as Record<ClaveCompetenciaDirecta, CompetenciaDirecta[]>;
    COMPETENCIAS_DIRECTAS.forEach(({ clave, campo }) => {
        const vistas = new Set<number>();
        salida[clave] = ((entrada?.colecciones as any)?.[clave] ?? []).flatMap((item: any) => {
            const id = toInt(typeof item === 'object' && item !== null ? item[campo] ?? item.id ?? item.Id : item);
            if (id <= 0 || vistas.has(id))
                return [];
            vistas.add(id);
            return [{ id, origen: `${item?.origen ?? ''}` }];
        });
    });
    return salida;
}

export interface CambiosCorreccion {
    /** Lo que cambia cada puntuación (la del motor después menos la de antes). */
    caracteristicas: Partial<Record<Caracteristica, number>>;
    /** Los PG totales tras la corrección; `null`, los de antes. */
    puntosGolpe: number | null;
    dotesQuitadas: DoteDeLaFicha[];
    /** Las dotes que dejan de cumplir sus prerrequisitos y se mantienen (homebrew: `requisitos_dote`). */
    dotesMantenidas: number[];
    idiomasQuitados: number[];
    conjurosQuitados: Array<{ idConjuro: number; idClase: number | null; }>;
    /**
     * Las dotes elegidas en el hueco de una quitada (`registrarDoteEnLugarDe`) o en uno libre (la dote adicional épica que
     * no pudo elegir: `registrarDoteEpicaEnHuecoLibre`), con su nivel en `niveles` (o `null`) y su hueco (`hueco`, el de la
     * fuente de su pendiente; sin él, el de la quitada de ese nivel).
     */
    dotesNuevas?: Array<DoteDeLaFicha & { indiceNivel: number | null; hueco?: HuecoDote | null; }>;
    /** Las competencias directas que quedan, solo de las claves que cambian (las demás se quedan como estaban). */
    competenciasDirectas?: Partial<Record<ClaveCompetenciaDirecta, CompetenciaDirecta[]>>;
    /** Los dominios de su lanzamiento racial que elige (tanda 8o); `null` o sin la clave, los que tenía. */
    dominiosRaciales?: number[] | null;
    /** A dónde van los conjuros diarios adicionales de sus clases; `null` o sin la clave, a donde iban. */
    conjurosAdicionales?: PersonajeConjuroAdicionalDto[] | null;
    /** Los datos de la ficha que se corrigen tal cual (alineamiento, deidad, edad, altura, peso). */
    personaje?: Partial<Pick<PersonajeCreateRequestDto['personaje'], 'idAlineamiento' | 'deidad' | 'edad' | 'altura' | 'peso'>>;
    /** Las tiradas de PG corregidas: el índice del nivel en `niveles` y la nueva (solo el máster; sin campaña, el dueño). */
    tiradasPg?: Record<number, number>;
    /**
     * Los rangos repartidos otra vez (nivel a nivel): el cuerpo del motor antes y después del reparto (la diferencia de
     * cada habilidad, como la subida) y los rangos de cada nivel, en el orden de `niveles`.
     */
    rangos?: {
        antes: PersonajeCreateRequestDto;
        despues: PersonajeCreateRequestDto;
        porNivel: PersonajeCreateNivelEleccionDto[][];
    } | null;
    /**
     * Las decisiones homebrew que se vuelven a calcular con lo corregido (las de estos `tipos` se sustituyen por
     * `decisiones`): el alineamiento de una clase, la edad, la altura y el peso.
     */
    decisionesRecalculadas?: { tipos: string[]; decisiones: DecisionHomebrew[]; } | null;
    /**
     * El cuerpo del motor al cargar la ficha y con lo corregido: lo que cambian los modificadores y los rangos varios (lo
     * que daba la dote quitada y lo que da la que entra en su hueco), que la API guarda tal cual.
     */
    motor?: { antes: PersonajeCreateRequestDto; despues: PersonajeCreateRequestDto; } | null;
    /**
     * La montura que se añade (tanda 8l): la del cuerpo del motor, con su tabla a su nivel y lo que eligió con sus DG
     * (`monturaParaGuardar`). Con ella, el amo gana lo que da su tabla (las aptitudes del vínculo, del cuerpo del motor).
     */
    montura?: PersonajeCreateMonturaDto | null;
    /** El compañero animal que se añade (tanda 8m), como la montura: el del cuerpo del motor, con lo que eligió con sus DG. */
    companero?: PersonajeCreateCompaneroDto | null;
    /**
     * El familiar que se añade (tanda 8m): el del cuerpo del motor, con la mitad de los PG de su amo corregidos. Con él, el
     * amo gana también las dotes con su origen (Alerta).
     */
    familiar?: PersonajeCreateFamiliarDto | null;
}

/** Las mascotas que se pueden añadir al corregir la ficha, en el orden en que se aplican. */
const MASCOTAS_DE_LA_CORRECCION: readonly TipoDeMascota[] = ['companero', 'familiar', 'montura'];

/**
 * Quita de `lista` el primer elemento que cumple `es` y lo devuelve (o `undefined` si no hay ninguno). Lo usan la
 * corrección, la pérdida de nivel (`perder-nivel.ts`) y el reciclaje (`reciclaje.ts`).
 */
export function sacarPrimero<T>(lista: T[] | undefined, es: (x: T) => boolean): T | undefined {
    const i = (lista ?? []).findIndex(es);
    return i < 0 ? undefined : lista!.splice(i, 1)[0];
}

/**
 * El índice en `lista` de la aptitud que `es`, de la clase con la que se eligió su extra (C1 de la revisión del máster de
 * la 8x: la energía del brujo arcano no es la del alma predilecta). `idClase` mayor que 0: la de esa clase o, si no, una
 * sin clase (las fichas de antes); 0: una sin clase o, si no, cualquiera; sin él, la primera. -1 si no está.
 */
export function indiceDeLaAptitud<T>(lista: T[], es: (x: T) => boolean, claseDe: (x: T) => number, idClase?: number | null): number {
    if (idClase === undefined || idClase === null)
        return lista.findIndex(es);
    const sinClase = lista.findIndex((x) => es(x) && claseDe(x) <= 0);
    if (idClase > 0) {
        const deLaClase = lista.findIndex((x) => es(x) && claseDe(x) === idClase);
        return deLaClase >= 0 ? deLaClase : sinClase;
    }
    return sinClase >= 0 ? sinClase : lista.findIndex(es);
}

/**
 * En las colecciones de la ficha (`col`), las aptitudes que quita y pone el motor entre las de su cuerpo antes (`colA`) y
 * después (`colD`) de un cambio. Lo usan el reciclaje (`conLasAptitudesYDotesDelMotor`) y la montura que se añade al
 * corregir la ficha (las aptitudes de su vínculo que gana el amo; tanda 8l).
 */
export function conLasAptitudesDelMotor(col: any, colA: any, colD: any): void {
    const especiales: any[] = col.especiales = [...(col.especiales ?? [])];
    const deEspeciales = diferencia(colA?.especiales ?? [], colD?.especiales ?? []);
    deEspeciales.quitados.forEach((e) => sacarPrimero(especiales, (x) => toInt(x?.idEspecial) === toInt(e['idEspecial']) && mismoExtra(x?.idExtra, e['idExtra'])));
    deEspeciales.nuevos.forEach((e) => especiales.push({ ...e }));
}

/**
 * En las colecciones de la ficha (`col`), las aptitudes y las dotes que quita y pone el motor entre las de su cuerpo antes
 * (`colA`) y después (`colD`) de un cambio; con `deLasDotes`, solo esas dotes (las del poder de un dominio). Lo usan el
 * dominio (`reciclaje-dominio-escuela.ts`), la mascota (`reciclaje-mascota.ts`, lo que el amo gana con ella) y la mascota que
 * se añade al corregir la ficha (del familiar, las dotes con su origen; tanda 8m).
 */
export function conLasAptitudesYDotesDelMotor(col: any, colA: any, colD: any, deLasDotes: (dote: any) => boolean = () => true): void {
    const dotes: any[] = col.dotes = [...(col.dotes ?? [])];
    const deDotes = diferencia((colA?.dotes ?? []).filter(deLasDotes), (colD?.dotes ?? []).filter(deLasDotes));
    deDotes.quitados.forEach((d) => sacarDoteDeLaFicha(dotes, toInt(d['idDote']), toInt(d['idExtra']), `${d['origen'] ?? ''}`));
    deDotes.nuevos.forEach((d) => dotes.push({ ...d }));
    conLasAptitudesDelMotor(col, colA, colD);
}

/**
 * Quita de `dotes` (las `colecciones.dotes` de la ficha) la dote con ese id y extra, con -1 (sin extra) y 0 («Elegir»)
 * como el mismo, como la API (`extra_comparable`): primero la que tiene ese `origen`, si se da, y si no, la primera; con
 * `cualquierExtra`, en último caso, la primera con ese id. La devuelve (o `undefined`). Lo usan la corrección, la pérdida
 * de nivel y el reciclaje.
 */
export function sacarDoteDeLaFicha(dotes: any[] | undefined, idDote: number, idExtra: number, origen?: string | null,
    opciones: { cualquierExtra?: boolean; } = {}): any | undefined {
    const es = (x: any) => toInt(x?.idDote) === toInt(idDote) && mismoExtra(x?.idExtra, idExtra);
    return (origen ? sacarPrimero(dotes, (x) => es(x) && `${x?.origen ?? ''}` === origen) : undefined)
        ?? sacarPrimero(dotes, es)
        ?? (opciones.cualquierExtra ? sacarPrimero(dotes, (x) => toInt(x?.idDote) === toInt(idDote)) : undefined);
}

/**
 * Quita de `especiales` (las `colecciones.especiales` de la ficha) la aptitud con ese id y extra (-1 y 0 como el mismo,
 * `mismoExtra`) o, si no está con él, la primera con ese id. Con `idClase` (la clase del nivel), primero la elegida con
 * ella y nunca una elegida con otra. La devuelve (o `undefined`). Lo usan la pérdida de nivel y el intercambio de niveles
 * de una ex clase.
 */
export function sacarEspecialDeLaFicha(especiales: any[] | undefined, idEspecial: number, idExtra: number, idClase?: number): any | undefined {
    // Con la clase del nivel que se va, la elegida con ella y nunca la de otra clase (E7 de la revisión del máster de la 8x).
    const clase = toInt(idClase) > 0 ? toInt(idClase) : undefined;
    const mismo = (x: any) => toInt(x?.idEspecial) === toInt(idEspecial);
    const sacar = (es: (x: any) => boolean) => {
        const i = especiales ? indiceDeLaAptitud(especiales, es, (x) => toInt(x?.idClase), clase) : -1;
        return i < 0 ? undefined : especiales!.splice(i, 1)[0];
    };
    return sacar((x) => mismo(x) && mismoExtra(x?.idExtra, idExtra)) ?? sacar(mismo);
}

/**
 * Si otro de `niveles` (los que se quedan) sigue dando la aptitud con ese extra: la ficha guarda una sola (el ataque
 * furtivo 1d6 del paladín caído en guardia negro 1 y otra vez en el 4.º; H5 de la revisión del máster de la tanda 8e). La
 * guardada en `especiales` con la clase del nivel que se va (`idClase`; tanda 8x) solo la sigue dando otro nivel de esa
 * clase. Lo usan la pérdida de nivel y el intercambio de niveles de una ex clase.
 */
export function laSigueDandoOtroNivel(especiales: any[] | undefined, niveles: Parameters<typeof vecesQueApuntanLaAptitud>[0],
    idEspecial: number, idExtra: number, idClase: number): boolean {
    const conSuClase = idClase > 0 && (especiales ?? []).some((x) => toInt(x?.idEspecial) === idEspecial && mismoExtra(x?.idExtra, idExtra)
        && toInt(x?.idClase) === idClase);
    return vecesQueApuntanLaAptitud(niveles, idEspecial, idExtra, conSuClase ? idClase : 0) > 0;
}

/**
 * Las aptitudes de `especiales` sin la clase de su elección si el personaje ya no la tiene (`clases`): la API rechaza una
 * clase que no es suya (`400 dato_no_valido`; E7 de la revisión del máster de la 8x). Si ya tiene la misma sin clase, sobra.
 */
export function especialesConSusClases(especiales: any[] | undefined, clases: Array<{ idClase: number; }> | undefined): any[] {
    const suyas = new Set((clases ?? []).map((c) => toInt(c?.idClase)));
    const salida: any[] = [];
    (especiales ?? []).forEach((x) => {
        if (toInt(x?.idClase) <= 0 || suyas.has(toInt(x?.idClase))) {
            salida.push(x);
            return;
        }
        const { idClase: _sinClase, ...sinClase } = x;
        if (!salida.some((y) => toInt(y?.idEspecial) === toInt(x?.idEspecial) && mismoExtra(y?.idExtra, x?.idExtra) && toInt(y?.idClase) <= 0))
            salida.push(sinClase);
    });
    return salida;
}

/**
 * Si `x` (de `colecciones.conjurosConocidos`) es el conjuro `idConjuro` conocido por la clase `idClase` (o sin clase), y
 * no uno copiado en un libro. Lo usan la pérdida de nivel y el intercambio de niveles de una ex clase.
 */
export function esConjuroConocidoDeLaClase(x: any, idConjuro: unknown, idClase: unknown): boolean {
    return !x?.copiado && toInt(x?.idConjuro) === toInt(idConjuro) && (toInt(x?.idClase) === toInt(idClase) || toInt(x?.idClase) < 1);
}

/**
 * Quita de `ficha` los aumentos de nivel de lanzador y de clase moldeadora (`progresionLanzador` y `progresionMoldeador`) y los
 * conjuros diarios adicionales (`conjurosAdicionales`) de los niveles que `sale` dice que se van: la API rechaza el de un
 * nivel que ya no tiene. Lo usan la pérdida de nivel y el intercambio de niveles de una ex clase.
 */
export function quitarAumentosDeNiveles(ficha: PersonajeCreateRequestDto,
    sale: (s: { idClaseAplicada: number; nivelClaseAplicado: number; }) => boolean): void {
    if (ficha.progresionLanzador?.selecciones)
        ficha.progresionLanzador = { selecciones: ficha.progresionLanzador.selecciones.filter((s) => !sale(s)) };
    if (ficha.progresionMoldeador?.selecciones)
        ficha.progresionMoldeador = { selecciones: ficha.progresionMoldeador.selecciones.filter((s) => !sale(s)) };
    if (ficha.conjurosAdicionales?.selecciones)
        ficha.conjurosAdicionales = { selecciones: ficha.conjurosAdicionales.selecciones.filter((s) => !sale(s)) };
}

/**
 * Las decisiones homebrew sin las de mantener una dote sin sus prerrequisitos (`requisitos_dote`) que ya no tiene
 * (`dotes`, las `colecciones.dotes` de la ficha): fuera, o la API las rechaza por no ser del personaje. Lo usan la
 * corrección, la raza mutada y la vuelta a la vida.
 */
export function sinDecisionesDeDotesQueNoTiene(decisiones: DecisionHomebrew[], dotes: any[] | undefined): DecisionHomebrew[] {
    return decisiones.filter((d) => d.tipo !== 'requisitos_dote' || (dotes ?? []).some((x: any) => toInt(x?.idDote) === toInt(d.idElemento)));
}

/**
 * Si el conjuro conocido `conocido` (de `colecciones.conjurosConocidos`) conserva la dote que lo da: no sale de una dote
 * (`idDote`: los de más de Conocimiento de conjuros; reglas épicas, tanda 4b) o su dote sigue en `dotes`
 * (`colecciones.dotes`) con su clase. Lo usan la corrección, el reciclaje y la pérdida de nivel.
 */
export function conservaSuDote(conocido: any, dotes: any[] | undefined): boolean {
    return toInt(conocido?.idDote) < 1
        || (dotes ?? []).some((d: any) => toInt(d?.idDote) === toInt(conocido.idDote) && toInt(d?.idExtra) === toInt(conocido.idClase));
}

/**
 * Los conjuros conocidos de la ficha sin los de una dote (`idDote`: los de más de Conocimiento de conjuros; reglas épicas,
 * tanda 4b) que se van con ella: los de una dote y clase que ya no está en sus `dotes` (`colecciones.dotes`) y los que el
 * `motor` quita (los tenía antes y no después: los de más de una dote que se quita, `conjurosSinLosDeDotesDeMas`). Si se
 * quedan, la API los rechaza (`conjuro_de_dote_no_valido`). Lo usan el reciclaje de una dote y la corrección.
 */
export function sinLosConjurosDeDotesQueSeVan(conocidos: any[] | undefined, dotes: any[] | undefined,
    motor?: { antes: PersonajeCreateRequestDto; despues: PersonajeCreateRequestDto; } | null): any[] {
    const resto = [...(conocidos ?? [])];
    const mismo = (a: any, b: any) => toInt(a?.idDote) === toInt(b?.idDote) && toInt(a?.idConjuro) === toInt(b?.idConjuro)
        && toInt(a?.idClase) === toInt(b?.idClase);
    if (motor)
        diferencia(motor.antes.colecciones?.conjurosConocidos ?? [], motor.despues.colecciones?.conjurosConocidos ?? []).quitados
            .filter((q: any) => toInt(q?.idDote) > 0)
            .forEach((q) => sacarPrimero(resto, (x: any) => mismo(x, q)));
    return resto.filter((c: any) => conservaSuDote(c, dotes));
}

/**
 * Las elecciones de los niveles guardados sin la de ese tipo y ese elemento (la primera, de abajo arriba): la quitada y
 * su nivel en `niveles`, o `null` si no estaba.
 */
function quitarEleccion(ficha: PersonajeCreateRequestDto, tipo: string, idElemento: number, idExtra: number | null)
    : { indice: number; eleccion: PersonajeCreateNivelEleccionDto; } | null {
    const niveles = ficha.niveles ?? [];
    for (let indice = niveles.length - 1; indice >= 0; indice--) {
        const eleccion = sacarPrimero(niveles[indice].elecciones, (e) => e.tipo === tipo && toInt(e.idElemento) === toInt(idElemento)
            && (idExtra === null || toInt(e.idExtra) === toInt(idExtra)));
        if (eleccion)
            return { indice, eleccion };
    }
    return null;
}

/** La ficha de la corrección: la `entrada` con lo corregido. */
export function fichaDeLaCorreccion(entrada: PersonajeCreateRequestDto, cambios: CambiosCorreccion): PersonajeCreateRequestDto {
    const ficha: PersonajeCreateRequestDto = JSON.parse(JSON.stringify(entrada));
    CARACTERISTICAS_DEL_ALTA.forEach(([clave, key]) => {
        const delta = toInt(cambios.caracteristicas[key]);
        const guardada = (ficha.caracteristicas as any)?.[clave];
        if (delta !== 0 && guardada && !guardada.perdido)
            guardada.valor = toInt(guardada.valor) + delta;
    });
    if (cambios.puntosGolpe !== null)
        ficha.personaje.puntosGolpe = Math.max(0, toInt(cambios.puntosGolpe));

    const col: any = ficha.colecciones = { ...(ficha.colecciones ?? {}) };
    col.dotes = [...(col.dotes ?? [])];
    // El hueco de cada quitada, por su nivel: la que entra en su lugar ocupa el mismo (la adicional, la épica, la de la raza).
    const huecosQuitados: Array<{ indice: number; hueco: HuecoDote; }> = [];
    cambios.dotesQuitadas.forEach((d) => {
        sacarDoteDeLaFicha(col.dotes, d.idDote, d.idExtra, d.origen);
        const quitada = quitarEleccion(ficha, 'dote', d.idDote, d.idExtra);
        if (quitada?.eleccion.hueco)
            huecosQuitados.push({ indice: quitada.indice, hueco: quitada.eleccion.hueco });
    });
    (cambios.dotesNuevas ?? []).forEach((d) => {
        col.dotes.push({ idDote: d.idDote, idExtra: d.idExtra, origen: d.origen });
        const nivel = d.indiceNivel !== null ? ficha.niveles?.[d.indiceNivel] : undefined;
        if (!nivel)
            return;
        const deLaQuitada = huecosQuitados.findIndex((h) => h.indice === d.indiceNivel && (!d.hueco || h.hueco === d.hueco));
        const hueco = d.hueco ?? (deLaQuitada >= 0 ? huecosQuitados[deLaQuitada].hueco : null);
        if (deLaQuitada >= 0)
            huecosQuitados.splice(deLaQuitada, 1);
        nivel.elecciones = [...(nivel.elecciones ?? []),
            { tipo: 'dote', idElemento: d.idDote, idExtra: d.idExtra, origen: d.origen, ...(hueco ? { hueco } : {}) }];
    });
    if (cambios.conjurosAdicionales)
        ficha.conjurosAdicionales = { selecciones: cambios.conjurosAdicionales.map((s) => ({ ...s })) };
    if (cambios.dominiosRaciales)
        col.dominiosRaciales = cambios.dominiosRaciales.map((idDominio) => ({ idDominio }));
    COMPETENCIAS_DIRECTAS.forEach(({ clave, campo }) => {
        const quedan = cambios.competenciasDirectas?.[clave];
        if (quedan)
            col[clave] = quedan.map((c) => ({ [campo]: c.id, ...(c.origen ? { origen: c.origen } : {}) }));
    });
    Object.entries(cambios.personaje ?? {}).forEach(([clave, valor]) => {
        if (valor !== undefined && valor !== null)
            (ficha.personaje as any)[clave] = valor;
    });
    Object.entries(cambios.tiradasPg ?? {}).forEach(([indice, tirada]) => {
        const nivel = ficha.niveles?.[toInt(indice)];
        if (nivel?.pg && !nivel.pg.maximo)
            nivel.pg = { ...nivel.pg, tirada: toInt(tirada) };
    });
    if (cambios.motor) {
        aplicarModificadoresDelMotor(ficha, cambios.motor.antes, cambios.motor.despues);
        // Con los rangos repartidos otra vez, sus varios van con ellos (abajo).
        if (!cambios.rangos)
            aplicarHabilidadesDelMotor(ficha, cambios.motor.antes, cambios.motor.despues, true);
    }
    if (cambios.rangos) {
        aplicarHabilidadesDelMotor(ficha, cambios.rangos.antes, cambios.rangos.despues);
        (ficha.niveles ?? []).forEach((nivel, i) => {
            nivel.elecciones = [...(nivel.elecciones ?? []).filter((e) => e.tipo !== 'rangos'), ...(cambios.rangos!.porNivel[i] ?? [])];
        });
    }
    // Las mascotas que se añaden (la montura desde la tanda 8l; el compañero y el familiar desde la 8m), con lo que gana el
    // amo con ellas: las aptitudes de su vínculo y, del familiar, las dotes con su origen.
    const nuevas = MASCOTAS_DE_LA_CORRECCION.filter((tipo) => !!cambios[tipo] && !ficha[tipo]);
    nuevas.forEach((tipo) => (ficha as any)[tipo] = JSON.parse(JSON.stringify(cambios[tipo])));
    if (ficha.familiar && nuevas.includes('familiar'))
        ficha.familiar = familiarConLoDelMotor(ficha.familiar, undefined, ficha.familiar, toInt(ficha.personaje?.puntosGolpe));
    if (nuevas.length > 0 && cambios.motor) {
        const conFamiliar = nuevas.includes('familiar');
        conLasAptitudesYDotesDelMotor(col, cambios.motor.antes.colecciones, cambios.motor.despues.colecciones,
            (d) => conFamiliar && esOrigenDelFamiliar(d?.origen));
    }
    col.idiomas = [...(col.idiomas ?? [])];
    cambios.idiomasQuitados.forEach((id) => {
        sacarPrimero(col.idiomas, (x: any) => toInt(x?.idIdioma) === toInt(id));
        quitarEleccion(ficha, 'idioma', id, null);
    });
    col.conjurosConocidos = [...(col.conjurosConocidos ?? [])];
    cambios.conjurosQuitados.forEach((c) => {
        sacarPrimero(col.conjurosConocidos, (x: any) => !x?.copiado && toInt(x?.idConjuro) === c.idConjuro
            && (c.idClase === null || toInt(x?.idClase) === c.idClase));
        quitarEleccion(ficha, 'conjuro', c.idConjuro, c.idClase);
    });
    col.conjurosConocidos = sinLosConjurosDeDotesQueSeVan(col.conjurosConocidos, col.dotes, cambios.motor);

    const recalculadas = cambios.decisionesRecalculadas;
    const decisiones = [...(ficha.decisionesHomebrew ?? [])
        .filter((d) => !recalculadas || !recalculadas.tipos.includes(d.tipo)), ...(recalculadas?.decisiones ?? [])];
    cambios.dotesMantenidas.forEach((id) => {
        if (!decisiones.some((d) => d.tipo === 'requisitos_dote' && toInt(d.idElemento) === toInt(id)))
            decisiones.push({ tipo: 'requisitos_dote', idElemento: toInt(id) });
    });
    // Las que mantenía y ya no tiene (se ha quitado la dote).
    const vigentes = sinDecisionesDeDotesQueNoTiene(decisiones, col.dotes);
    if (vigentes.length > 0 || ficha.decisionesHomebrew !== undefined)
        ficha.decisionesHomebrew = vigentes;
    return ficha;
}
