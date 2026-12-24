import {
    PersonajeCreateNivelDto,
    PersonajeCreateNivelEleccionDto,
    PersonajeCreateRequestDto,
    PersonajeProgresionLanzadorSeleccionDto,
} from 'src/app/interfaces/personajes-api';
import { mismoExtra, toInt } from 'src/app/services/utils/normalizacion';
import { DadoDeGolpe } from 'src/app/services/utils/puntos-golpe';

/*
 * El orden de los niveles del alta (`niveles` de `POST /personajes/add`, desde el 2026-11-07; guía
 * `docs/publica/SESIONES_FRONT.md`): cada nivel de clase en el orden en que se tomó, con la tirada de PG de su DG y lo que
 * se eligió en él, para que la subida de nivel siga con el mismo motor. La API no comprueba las reglas por nivel: guarda
 * lo que llega.
 *
 * El nivel de cada elección es un dato que el motor apunta al elegir (desde el 2026-11-12, fase 4 de las sesiones):
 * `NuevoPersonajeService` lleva el nivel en curso (`aplicarSiguienteNivelClase`), las dotes y los incrementos pendientes
 * nacen con su nivel, y cada dote, aptitud, dominio, conjuro, idioma, incremento y los rangos de su reparto se apuntan en
 * `Orden_niveles[i].elecciones` (`apuntarEleccion`). Aquí solo se juntan con la tirada de cada DG y los aumentos de nivel
 * de lanzador (`progresionLanzador`, que ya dicen su clase y su nivel).
 */

/** El origen de los idiomas adicionales del 1.er nivel (por Inteligencia), en la ficha y en el registro de su nivel. */
export const ORIGEN_IDIOMAS_INICIALES = 'Idiomas iniciales';
/** El principio del origen de la dote que elige con una aptitud o un rasgo: «Dote adicional: Guerrero nivel 2». */
export const ORIGEN_DOTE_ADICIONAL = 'Dote adicional';
/** El principio del origen de la dote adicional de la raza (la del humano: «Dote adicional de raza: Humano»), en la ficha y en su nivel. */
export const ORIGEN_DOTE_ADICIONAL_DE_RAZA = 'Dote adicional de raza';
/**
 * El principio del origen de la dote de un nivel de personaje (el 1.º y cada 3: *Manual del jugador*, pág. 22, tabla 3-2),
 * con su nivel: «Dote adicional por nivel 6». Lo pone el motor al elegirla (`construirOrigenDoteDesdePendiente`).
 */
export const ORIGEN_DOTE_POR_NIVEL_DE_PERSONAJE = 'Dote adicional por nivel';
/** El de una dote de nivel sin su número (un hueco de nivel sin él): «Dote por nivel» o «Dote por nivel: <origen>». */
export const ORIGEN_DOTE_POR_NIVEL = 'Dote por nivel';

/**
 * El origen de lo que da un nivel de clase, «Guerrero nivel 2» (la clase con su nombre y su nivel de clase): el de las
 * dotes, las aptitudes, los conjuros y los incrementos de ese nivel. La API lo compara tal cual: no cambiar su forma.
 */
export function origenDeNivelDeClase(nombreClase: string, nivelClase: number | string): string {
    return `${nombreClase} nivel ${nivelClase}`;
}

/**
 * La clave de una dote de la tabla de una clase (C3 del dictamen de las aptitudes que dan una dote; tanda 9): su id y su
 * origen («Guerrero nivel 2»), sin mayúsculas ni el número de repetición («(2)»), como `origen_comparable` de la API.
 */
export function claveDeDoteDeLaTabla(idDote: unknown, origen: unknown): string {
    return `${toInt(idDote)}|${`${origen ?? ''}`.trim().replace(/\s*\(\d+\)$/, '').toLocaleLowerCase()}`;
}

/**
 * Un nivel de clase del orden para enseñarlo, con la misma forma en toda la web: «nivel 3 (guerrero 2)», el número del
 * nivel en el orden (`indice` desde 0) y la clase en minúscula con su nivel. Sin nombre, «clase».
 */
export function etiquetaDelNivel(indice: number, nombreClase: string | null | undefined, nivelClase: unknown): string {
    return `nivel ${indice + 1} (${`${nombreClase || 'clase'}`.toLowerCase()} ${toInt(nivelClase)})`;
}

/** El origen de la dote del nivel de personaje `nivel`: «Dote adicional por nivel 6». */
export function origenDotePorNivelDePersonaje(nivel: number): string {
    return `${ORIGEN_DOTE_POR_NIVEL_DE_PERSONAJE} ${toInt(nivel)}`;
}

/**
 * Si lo elegido es la dote de un nivel de personaje (`ORIGEN_DOTE_POR_NIVEL_DE_PERSONAJE`), no la de la tabla de una clase
 * (la del guerrero: «Dote adicional: Guerrero nivel 2»), la de la raza ni la de sus DG. Sale del origen que le pone el
 * motor. Lo usa la vuelta a la vida con niveles después, que vuelve a contar estas dotes con el nivel nuevo.
 */
export function esDotePorNivelDePersonaje(eleccion: Pick<PersonajeCreateNivelEleccionDto, 'tipo' | 'origen'> | null | undefined): boolean {
    const origen = `${eleccion?.origen ?? ''}`.trim();
    return eleccion?.tipo === 'dote' && (origen.startsWith(`${ORIGEN_DOTE_POR_NIVEL_DE_PERSONAJE} `)
        || origen === ORIGEN_DOTE_POR_NIVEL || origen.startsWith(`${ORIGEN_DOTE_POR_NIVEL}:`));
}

/**
 * Si lo elegido es del 1.er nivel del personaje y no del nivel de su clase en que se apuntó: la dote adicional de la raza
 * (*Manual del jugador*, pág. 13) y los idiomas adicionales por Inteligencia (pág. 82). Sale del origen que les pone el
 * motor al elegirlos. Lo usa la vuelta a la vida sin ningún DG: se conservan y pasan al 1.er nivel nuevo.
 */
export function esDelPrimerNivelDelPersonaje(eleccion: Pick<PersonajeCreateNivelEleccionDto, 'tipo' | 'origen'> | null | undefined): boolean {
    const origen = `${eleccion?.origen ?? ''}`.trim();
    return (eleccion?.tipo === 'dote' && origen.startsWith(ORIGEN_DOTE_ADICIONAL_DE_RAZA))
        || (eleccion?.tipo === 'idioma' && origen === ORIGEN_IDIOMAS_INICIALES);
}

/**
 * La `entrada` sin lo que, en los niveles que se van a quitar (`seQuita`), es del 1.er nivel del personaje y no de esos
 * niveles (`esDelPrimerNivelDelPersonaje`: la dote adicional del humano y los idiomas por Inteligencia), y lo apartado. No
 * se va con ellos: se conserva y pasa al 1.er nivel nuevo con el mismo origen. Lo usan la vuelta a la vida sin ningún DG
 * (los niveles de la clase de monstruo) y la conversión en muerto viviente que pierde su único nivel de clase (contrato,
 * «Devolver la vida a un muerto viviente» y «Convertirse en muerto viviente»).
 */
export function apartarLoDelPrimerNivel(entrada: PersonajeCreateRequestDto, seQuita: (nivel: PersonajeCreateNivelDto, indice: number) => boolean)
    : { entrada: PersonajeCreateRequestDto; delPrimerNivel: PersonajeCreateNivelEleccionDto[]; } {
    const delPrimerNivel: PersonajeCreateNivelEleccionDto[] = [];
    const niveles = (entrada.niveles ?? []).map((n, i) => {
        if (!seQuita(n, i))
            return n;
        const elecciones = (n.elecciones ?? []).filter((e) => {
            const aparte = esDelPrimerNivelDelPersonaje(e);
            if (aparte)
                delPrimerNivel.push({ ...e });
            return !aparte;
        });
        return { ...n, elecciones };
    });
    return { entrada: { ...entrada, niveles }, delPrimerNivel };
}

/** Un nivel tomado: el n-ésimo de su clase, con lo que se eligió en él. */
export interface NivelTomado {
    idClase: number;
    nivelClase: number;
    /** El nivel de sustitución que tomó en lugar del estándar (`SustitucionNivel.Id`); sin él o `null`, el estándar. */
    idNivelSustitucion?: number | null;
    elecciones?: PersonajeCreateNivelEleccionDto[];
    /**
     * La marca de nivel épico de un nivel ya guardado (`niveles[].epico` de la entrada), que conserva; los nuevos no la
     * llevan: la toman con el NEP de ahora (`services/utils/niveles-epicos.ts`). El alta no la manda.
     */
    epico?: boolean;
}

/** El nivel de una elección (su clase y su nivel en ella), sin lo elegido. */
export type RefNivelTomado = Pick<NivelTomado, 'idClase' | 'nivelClase'>;

export interface EntradaNivelesCreacion {
    /** El orden en que se tomaron los niveles, con sus elecciones (`Personaje.Orden_niveles`). */
    orden: NivelTomado[] | null | undefined;
    /** Las clases que tiene al terminar, con su nivel (`desgloseClases`): si el orden no cuadra con ellas, no se manda. */
    clases: Array<{ id: number; nombre: string; nivel: number; }>;
    /** Los DG de la tirada de PG elegida, en su orden (`ResultadoPuntosGolpe.dados`). */
    dados?: DadoDeGolpe[] | null;
    /** Los aumentos de nivel de lanzador (`progresionLanzador.selecciones`). */
    aumentosLanzador?: PersonajeProgresionLanzadorSeleccionDto[];
}

/** Ese nivel en el orden (su clase y su nivel en ella), o `undefined` si no está o no hay nivel. */
export function nivelDelOrden(orden: NivelTomado[] | null | undefined, nivel: RefNivelTomado | null | undefined): NivelTomado | undefined {
    return nivel
        ? (orden ?? []).find((n) => toInt(n?.idClase) === toInt(nivel.idClase) && toInt(n?.nivelClase) === toInt(nivel.nivelClase))
        : undefined;
}

/**
 * Pone en un nivel del registro (o de la ficha) su nivel de sustitución: `idNivelSustitucion` o, sin él (`null`), el
 * estándar, sin el campo. Lo usan el motor (`cambiarNivelDeSustitucion`) y el reciclaje de un nivel de sustitución.
 */
export function ponerNivelDeSustitucion(nivel: { idNivelSustitucion?: number | null; }, idNivelSustitucion: number | null | undefined): void {
    if (idNivelSustitucion)
        nivel.idNivelSustitucion = idNivelSustitucion;
    else
        delete nivel.idNivelSustitucion;
}

/**
 * El nivel de cada clase al tomar el nivel `indice` del orden (incluido): el `nivelClase` más alto de cada una hasta él. Lo
 * usan los prerrequisitos de una dote con lo que tenía al elegirla (`contextoAlNivel` del motor) y el nivel efectivo de la
 * mascota al elegir su dote (`reciclaje-mascota.ts`, como `_nivel_al_elegir_la_dote` de la API).
 */
export function nivelesDeClaseHasta(orden: NivelTomado[] | null | undefined, indice: number): Map<number, number> {
    const hasta = new Map<number, number>();
    (orden ?? []).slice(0, indice + 1).forEach((n) => hasta.set(toInt(n?.idClase), Math.max(hasta.get(toInt(n?.idClase)) ?? 0, toInt(n?.nivelClase))));
    return hasta;
}

/** Si una elección de un nivel es la de ese tipo y ese elemento, con su extra (`mismoExtra`: sin extra, 0 o -1). */
export function esLaEleccion(eleccion: PersonajeCreateNivelEleccionDto | null | undefined, tipo: PersonajeCreateNivelEleccionDto['tipo'],
    idElemento: unknown, idExtra: unknown): boolean {
    return eleccion?.tipo === tipo && toInt(eleccion?.idElemento) === toInt(idElemento) && mismoExtra(eleccion?.idExtra, idExtra);
}

/** Si la selección de `progresionLanzador` es la del aumento `indice` del nivel `nivelClase` de `idClase`. */
export function esLaSeleccionDelAumento(seleccion: Partial<PersonajeProgresionLanzadorSeleccionDto> | null | undefined,
    idClase: unknown, nivelClase: unknown, indice: unknown): boolean {
    return toInt(seleccion?.idClaseAplicada) === toInt(idClase) && toInt(seleccion?.nivelClaseAplicado) === toInt(nivelClase)
        && toInt(seleccion?.indiceAumento) === toInt(indice);
}

/** Si la elección de un nivel es su aumento de lanzador `indice` (`aumento_lanzador`, con el índice en `valor`; sin él, cualquiera). */
export function esLaEleccionDelAumento(eleccion: PersonajeCreateNivelEleccionDto | null | undefined, indice: unknown): boolean {
    return eleccion?.tipo === 'aumento_lanzador' && toInt(eleccion?.valor ?? indice) === toInt(indice);
}

/** El origen de los conjuros que aprende con un aumento de nivel de lanzador a `claseObjetivo`, tras el de su nivel. */
export function origenDelAumentoDeLanzador(origenBase: string, claseObjetivo: string): string {
    return `${origenBase} (aumento de lanzador: ${claseObjetivo})`;
}

/**
 * Cuántas veces apuntan `niveles` la aptitud con ese extra (`esLaEleccion`). Con `soloDeLaClase` mayor que 0, solo los
 * niveles de esa clase: la aptitud elegida con su clase (`idClase`; tanda 8x) solo la da esa clase, y la de antes, sin
 * clase, cualquiera. Lo usan los extras ya elegidos (`idsExtraDeAptitud`), la pérdida de nivel y el intercambio de niveles.
 */
export function vecesQueApuntanLaAptitud(niveles: ReadonlyArray<{ idClase?: number | null; elecciones?: PersonajeCreateNivelEleccionDto[] | null; } | null | undefined> | null | undefined,
    idEspecial: number, idExtra: number, soloDeLaClase = 0): number {
    return (niveles ?? [])
        .filter((nivel) => soloDeLaClase <= 0 || toInt(nivel?.idClase) === soloDeLaClase)
        .flatMap((nivel) => nivel?.elecciones ?? [])
        .filter((eleccion) => esLaEleccion(eleccion, 'especial', idEspecial, idExtra)).length;
}

/**
 * El nivel de la clase en que se eligió por primera vez la aptitud con ese extra (`esLaEleccion`), en los niveles de esa
 * clase (con `idClase` 0, en cualquiera), o `null` si no lo apunta ninguno (E6 de la revisión del máster de la 8w, tanda
 * 8y: la cifra de la energía elegida depende del nivel en que se eligió). La misma regla que la ficha de la API. Cuentan
 * también los niveles de orden desconocido (`ordenConocido: false`, tanda 8z): de ellos no se sabe su sitio entre los de
 * las otras clases, pero sí su nivel de la clase, que es el que se mira aquí.
 */
export function nivelDeLaEleccionDeLaAptitud(niveles: ReadonlyArray<{ idClase?: number | null; nivelClase?: number | null; elecciones?: PersonajeCreateNivelEleccionDto[] | null; } | null | undefined> | null | undefined,
    idEspecial: number, idExtra: number, idClase = 0): number | null {
    const niveles_ = (niveles ?? [])
        .filter((nivel) => idClase <= 0 || toInt(nivel?.idClase) === idClase)
        .filter((nivel) => (nivel?.elecciones ?? []).some((eleccion) => esLaEleccion(eleccion, 'especial', idEspecial, idExtra)))
        .map((nivel) => toInt(nivel?.nivelClase))
        .filter((n) => n > 0);
    return niveles_.length > 0 ? Math.min(...niveles_) : null;
}

/** Apunta una elección en su nivel del orden (si el nivel no está, no se apunta: no es de ningún nivel de clase). */
export function apuntarEleccion(
    orden: NivelTomado[] | null | undefined,
    nivel: RefNivelTomado | null | undefined,
    eleccion: PersonajeCreateNivelEleccionDto,
): boolean {
    const destino = nivelDelOrden(orden, nivel);
    if (!destino)
        return false;
    destino.elecciones = [...(destino.elecciones ?? []), eleccion];
    return true;
}

/** Si el orden tiene, de cada clase, sus niveles del 1 al suyo y en orden (y nada de otra clase). */
export function ordenCuadra(orden: NivelTomado[], clases: EntradaNivelesCreacion['clases']): boolean {
    const esperados = new Map(clases.filter((c) => toInt(c.id) > 0 && toInt(c.nivel) > 0).map((c) => [toInt(c.id), toInt(c.nivel)]));
    const vistos = new Map<number, number>();
    for (const nivel of orden) {
        const siguiente = (vistos.get(nivel.idClase) ?? 0) + 1;
        if (!esperados.has(nivel.idClase) || nivel.nivelClase !== siguiente)
            return false;
        vistos.set(nivel.idClase, siguiente);
    }
    return [...esperados].every(([id, nivel]) => vistos.get(id) === nivel);
}

/** `niveles` del alta, o `null` si no hay un orden que cuadre con las clases (la API los guarda entonces sin orden). */
export function construirNivelesCreacion(entrada: EntradaNivelesCreacion): PersonajeCreateNivelDto[] | null {
    const orden = (entrada.orden ?? []).map((n) => ({ idClase: toInt(n?.idClase), nivelClase: toInt(n?.nivelClase) }));
    if (orden.length < 1 || !ordenCuadra(orden, entrada.clases))
        return null;

    const niveles: PersonajeCreateNivelDto[] = (entrada.orden ?? []).map((n) => ({
        idClase: toInt(n?.idClase),
        nivelClase: toInt(n?.nivelClase),
        ...(toInt(n?.idNivelSustitucion) > 0 ? { idNivelSustitucion: toInt(n?.idNivelSustitucion) } : {}),
        elecciones: (n?.elecciones ?? []).map((e) => ({ ...e })),
    }));
    const indice = new Map(orden.map((n, i) => [`${n.idClase}:${n.nivelClase}`, i]));
    const nivelDe = (idClase: number, nivelClase: number): PersonajeCreateNivelDto | null => {
        const i = indice.get(`${idClase}:${nivelClase}`);
        return i === undefined ? null : niveles[i];
    };

    // La tirada de cada DG de clase: el k-ésimo DG de una clase es su k-ésimo nivel, si cada nivel da uno (una clase de
    // monstruo con niveles sin DG se queda sin tirada).
    const dadosPorClase = new Map<number, DadoDeGolpe[]>();
    (entrada.dados ?? []).filter((d) => d?.origen === 'clase' && toInt(d.idClase) > 0)
        .forEach((d) => dadosPorClase.set(toInt(d.idClase), [...(dadosPorClase.get(toInt(d.idClase)) ?? []), d]));
    entrada.clases.forEach((clase) => {
        const dados = dadosPorClase.get(toInt(clase.id)) ?? [];
        if (dados.length !== toInt(clase.nivel))
            return;
        dados.forEach((dado, k) => {
            const nivel = nivelDe(toInt(clase.id), k + 1);
            if (nivel)
                nivel.pg = { tirada: toInt(dado.resultado) || null, maximo: dado.maximizado === true };
        });
    });

    (entrada.aumentosLanzador ?? []).forEach((aumento) => nivelDe(toInt(aumento.idClaseAplicada), toInt(aumento.nivelClaseAplicado))?.elecciones!.push({
        tipo: 'aumento_lanzador',
        idElemento: toInt(aumento.idClaseObjetivo),
        valor: toInt(aumento.indiceAumento),
    }));
    return niveles;
}
