import type { GradoSumadoPersonaje } from 'src/app/interfaces/personaje';
import { cumpleGradoPedido } from './totales-ficha';
import { Clase } from "src/app/interfaces/clase";
import { valorCaracteristicaPorId } from './caracteristicas';
import { ClaveEntidadPrerrequisito, IdentidadPrerrequisitos, existeCoincidenciaClaveEntidad } from "./identidad-prerrequisitos";
import { getAlineamientoBasicoIdPorNombre, idBasicoDePrerrequisitoAlineamiento } from "./alineamiento-contrato";
import { normalizarTexto, primerIdPositivo, primerTexto, textosUnicos, toArray, toBoolean, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { avisoSinComprobar, frasePrerrequisito, grupoOpcionalPrerrequisito } from './prerrequisito-frase';
import { CLAVES_PRERREQUISITOS_COMPARTIDOS, ContextoPrerrequisitosCompartidos, EvaluacionItem, evaluarPorId, evaluarPrerrequisitoCompartido } from './prerrequisitos-compartidos';
import { esClaseDeLinea, esClasePorPasos } from './clase-niveles';
import { lanzaConjurosDiarios } from './nivel-lanzador-personaje';
import { AptitudParaPrerrequisitos, ConjuroParaPrerrequisitos, EvaluacionPrerrequisito, DeidadDelPersonaje, EscuelaEspecialistaDelPersonaje, ExClaseDelPersonaje, SalvacionesBase, compararDeidad, compararEscuelaEspecialista, compararExClase, evaluarDeidadPatrona, evaluarNarrativo, compararSalvacionMinima, HabilidadParaPrerrequisitos, MotivosPrerrequisitos, compararActitud, compararAlineamientoBasico, compararGenero, compararRangosHabilidad, compararSubtipo, compararTamano, compararTipoCriatura, cumpleExtraPedido, evaluarAptitudEspecial, evaluarClaseEspecial, vecesQueTieneLaDote } from './prerrequisitos-evaluacion';
import { CLAVES_PRERREQUISITOS_INCARNUM, IncarnumPrerrequisitos, cumplePrerrequisitoIncarnum, incarnumParaPrerrequisitos } from './incarnum';
import { esPnj, TipoPersonaje } from './tipo-personaje';

export type EstadoElegibilidadClase = "eligible" | "blocked_failed" | "blocked_unknown";

export interface ClaseEvaluacionContexto extends ContextoPrerrequisitosCompartidos {
    caracteristicas: {
        Fuerza: number;
        Destreza: number;
        Constitucion: number;
        Inteligencia: number;
        Sabiduria: number;
        Carisma: number;
    };
    ataqueBase: number;
    alineamiento: string;
    genero: string;
    dotes: AptitudParaPrerrequisitos[];
    claseas?: AptitudParaPrerrequisitos[];
    /** Los raciales del personaje (los de su raza), para `aptitud_especial`. */
    raciales?: ClaveEntidadPrerrequisito[];
    /** Para `rangos_habilidad`: cada hueco con su especialidad y las que admite (`compararRangosHabilidad`). */
    habilidades?: HabilidadParaPrerrequisitos[];
    /** Los conjuros que puede lanzar («poder lanzar»), con de qué tipo de clase lo lanza (`tipos`). */
    conjuros?: ConjuroParaPrerrequisitos[];
    idiomas: { id: number | null; nombre: string; }[];
    dominios?: { id: number | null; nombre: string; }[];
    competenciasArmas?: { id: number | null; nombre: string; }[];
    competenciasArmaduras?: { id: number | null; nombre: string; }[];
    competenciasGrupoArmas?: { id: number | null; nombre: string; }[];
    competenciasGrupoArmaduras?: { id: number | null; nombre: string; }[];
    nivelesConjuroMaximos?: { arcano: number; divino: number; psionico: number; };
    dgTotal?: number;
    reservaPsionica?: number;
    escuelaEspecialista?: EscuelaEspecialistaDelPersonaje;
    /** Magic of Incarnum: reserva, nivel de moldeador, fusiones, vínculos y chakras que puede vincular. */
    incarnum?: IncarnumPrerrequisitos;
    /** Su deidad, para la deidad tutelar (`deidad`) y la patrona (`deidad_patrona`); `null` o sin él, no tiene. */
    deidad?: DeidadDelPersonaje | null;
    /** Los totales de los especiales que se suman entre clases (`totales-ficha.ts`), para `clase_especial` con un grado. */
    gradosSumados?: GradoSumadoPersonaje[];
    /**
     * Sus salvaciones base (las de sus clases, con el bonificador épico de salvación), para `salvacion_minimo` (el
     * diabolista; tanda 8b). Sin ellas, no se comprueba.
     */
    salvacionesBase?: SalvacionesBase | null;
    /**
     * Las clases de las que es ex en la ficha guardada (`desgloseClases[].Ex`), con su nivel en ellas, para `ex_clase` (el
     * asolador; tanda 8d). En el alta, ninguna.
     */
    exClases?: ExClaseDelPersonaje[];
    /**
     * De qué tipo de clase es la lista en la que está ese conjuro («arcano», «divino»), de las de sus clases; `null`, en
     * ninguna. Para `conjuro_conocido` con `En_su_lista`.
     */
    tiposDeSuLista?: (idConjuro: number) => string[] | null;
    /** Los ids de sus enemigos predilectos (`enemigo_predilecto`). */
    enemigosPredilectos?: ReadonlySet<number>;
    /** Las armas de esos grupos de competencia (`competencia_armas`). */
    armasDeLosGrupos?: (idsGrupos: number[]) => ClaveEntidadPrerrequisito[];
    /**
     * Si su raza ya le da la competencia que da esa dote, con esa arma o, con 0, con alguna: la familiaridad racial cuenta como
     * la dote (*Manual del jugador*, pág. 13).
     */
    competenciaDeSuRaza?: (idDote: number, idArma: number) => boolean;
}

export type { DeidadDelPersonaje } from './prerrequisitos-evaluacion';

export interface ClaseEvaluacionResultado {
    estado: EstadoElegibilidadClase;
    razones: string[];
    advertencias: string[];
    /** Bloqueada y solo por prerrequisitos de alineamiento o de actitud (`PRERREQUISITOS_DE_ALINEAMIENTO`). */
    soloPorAlineamiento?: boolean;
}

/** Los tipos de prerrequisito de alineamiento: una clase que solo falla por ellos se puede elegir como homebrew. */
export const PRERREQUISITOS_DE_ALINEAMIENTO: readonly string[] = [
    "alineamiento_requerido",
    "alineamiento_prohibido",
    "actitud_requerido",
    "actitud_prohibido",
];

const FLAGS_SOPORTADAS: (keyof Clase["Prerrequisitos_flags"])[] = [
    "raza",
    "no_raza",
    "subtipo",
    "caracteristica",
    "ataque_base",
    "habilidad_clase",
    "competencia_arma",
    "competencia_armadura",
    "competencia_grupo_arma",
    "competencia_grupo_armadura",
    "conjuro_conocido",
    "dg",
    "alineamiento_requerido",
    "alineamiento_prohibido",
    "actitud_requerido",
    "actitud_prohibido",
    "genero",
    "dote_elegida",
    "nivel_escuela",
    "rangos_habilidad",
    "idioma",
    "aptitud_especial",
    "lanzador_arcano",
    "lanzador_divino",
    "lanzar_conjuros_arcanos_nivel",
    "lanzar_conjuros_divinos_nivel",
    "lanzar_poder_psionico_nivel",
    "conocer_poder_psionico",
    "reserva_psionica",
    "dominio",
    "tamano_maximo",
    "tamano_minimo",
    "deidad",
    "tipo_criatura",
    "tipo_criatura_prohibido",
    "subtipo_prohibido",
    "deidad_patrona",
    "salvacion_minimo",
    "narrativo",
    "ex_clase",
    ...(CLAVES_PRERREQUISITOS_COMPARTIDOS as (keyof Clase["Prerrequisitos_flags"])[]),
    "conjuros",
    "enemigo_predilecto",
    "competencia_armas",
    ...(CLAVES_PRERREQUISITOS_INCARNUM as (keyof Clase["Prerrequisitos_flags"])[]),
];

/**
 * Los tipos de lanzamiento de una clase («arcano», «divino»; `Conjuros.Arcanos` y `Conjuros.Divinos`): de qué tipo son los
 * conjuros que lanza, para `conjuro_conocido` con `Tipo_lanzamiento` (la bruja del mar; tanda 8b). Sin clase, ninguno.
 */
export function tiposDeLanzamientoDeClase(clase: Pick<Clase, 'Conjuros'> | null | undefined): string[] {
    return [
        ...(clase?.Conjuros?.Arcanos === true ? ['arcano'] : []),
        ...(clase?.Conjuros?.Divinos === true ? ['divino'] : []),
    ];
}

/** Lo que hace falta saber del personaje para las compatibles con condición: las clases que tiene al subir la restringida. */
export interface ContextoCompatibles {
    /** Los ids de las clases de las que tiene niveles. */
    tiene: Iterable<number>;
    /** La clase del catálogo de un id (para saber si la otra lanza conjuros arcanos o divinos). */
    clase?: (id: number) => Pick<Clase, 'Conjuros' | 'Aumenta_clase_lanzadora' | 'Desglose_niveles'> | null | undefined;
}

/**
 * Si un nivel de la clase `idOtra` no cierra la clase restringida `restringida` (`Multiclase_restringida`, el paladín),
 * por su id:
 * - está en sus `Clases_multiclase_compatibles` (el hospitalario, El divino completo, pág. 48) y, si lleva `Condicion`, el
 *   personaje tiene niveles de esa clase (el pícaro del paladín con niveles de inquisidor azote de sombras, El aventurero
 *   completo, págs. 46-47);
 * - o lanza conjuros de una familia de sus `Clases_multiclase_lanzadoras`, con su condición (el monje con niveles de puño
 *   iluminado y las clases arcanas, El arcano completo, págs. 66-67). «Lanza» es tener esa magia sin solo aumentar la de
 *   otra (`Aumenta_clase_lanzadora`) y con conjuros diarios en su tabla (`lanzaConjurosDiarios`: el brujo arcano no).
 * - o es de una clase por pasos (la progresión racial del drow) o de su línea de sangre: esos niveles no son multiclase.
 * La condición se mira con las clases que tiene al subir la restringida (`contexto.tiene`). La API comprueba lo mismo en el
 * alta y la subida (`400 multiclase_restringida`).
 */
export function esClaseCompatibleConRestringida(
    restringida: Pick<Clase, 'Clases_multiclase_compatibles' | 'Clases_multiclase_lanzadoras'> | null | undefined,
    idOtra: number,
    contexto: ContextoCompatibles = { tiene: [] },
): boolean {
    const id = toInt(idOtra);
    if (id < 1)
        return false;
    const tiene = new Set(Array.from(contexto.tiene ?? [], (c) => toInt(c)));
    const cumple = (condicion: { Id: number } | null | undefined) => !condicion || tiene.has(toInt(condicion.Id));
    if ((restringida?.Clases_multiclase_compatibles ?? []).some((c) => toInt(c?.Id) === id && cumple(c?.Condicion)))
        return true;
    const otra = contexto.clase?.(id);
    if (esClasePorPasos(otra) || esClaseDeLinea(otra))
        return true;
    if (!otra || otra.Aumenta_clase_lanzadora === true || !lanzaConjurosDiarios(otra))
        return false;
    return (restringida?.Clases_multiclase_lanzadoras ?? []).some((familia) => cumple(familia?.Condicion)
        && ((familia?.Arcanos === true && otra.Conjuros?.Arcanos === true) || (familia?.Divinos === true && otra.Conjuros?.Divinos === true)));
}

function pick(entry: Record<string, any>, keys: string[]): any {
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(entry, key))
            return entry[key];
    }
    return undefined;
}

function parseNumber(entry: Record<string, any>, keys: string[]): number {
    return toNumber(pick(entry, keys), Number.NaN);
}

function buildEvaluacionRaza(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const razaId = primerIdPositivo(entry, ["Id_raza", "id_raza", "IdRaza", "idRaza"]);
    const razaNombre = primerTexto(entry, ["Raza", "raza", "Nombre_raza", "nombre_raza", "Nombre", "nombre"]);
    if (razaId <= 0 && normalizarTexto(razaNombre).length < 1) {
        return {
            grupoOpcional,
            evaluable: false,
            cumple: false,
            razonUnknown: "Prerrequisito de raza con formato no reconocido",
        };
    }
    const cumple = existeCoincidenciaClaveEntidad(ctx.identidad.razas, razaId, razaNombre);
    return {
        grupoOpcional,
        evaluable: true,
        cumple,
        razonUnknown: "Prerrequisito de raza con formato no reconocido",
    };
}

function buildEvaluacionNoRaza(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const razaId = primerIdPositivo(entry, ["Id_raza", "id_raza", "IdRaza", "idRaza"]);
    const razaNombre = primerTexto(entry, ["Raza", "raza", "Nombre_raza", "nombre_raza", "Nombre", "nombre"]);
    if (razaId <= 0 && normalizarTexto(razaNombre).length < 1) {
        return {
            grupoOpcional,
            evaluable: false,
            cumple: false,
            razonUnknown: "Prerrequisito no_raza con formato no reconocido",
        };
    }
    const cumple = !existeCoincidenciaClaveEntidad(ctx.identidad.razas, razaId, razaNombre);
    return {
        grupoOpcional,
        evaluable: true,
        cumple,
        razonUnknown: "Prerrequisito no_raza con formato no reconocido",
    };
}

/**
 * Si con esa deidad (y esas dotes: las de la ficha, `{ idDote, idExtra }`) la clase deja de tener la dote que pide con el
 * arma predilecta de su deidad (`dote_elegida` con `Extra_arma_deidad`: «Soltura con un arma (el arma predilecta de su
 * deidad)», el cruzado divino, *El divino completo*, pág. 30): sus frases, o vacío. Lo usa la corrección de la ficha para
 * no ofrecer una deidad que se la rompa (la API: `409 cambio_rompe_prerrequisito`).
 */
export function incumpleArmaDeSuDeidad(
    clase: Clase | null | undefined,
    deidad: DeidadDelPersonaje | null,
    dotes: Array<{ idDote: number; idExtra?: number | null; }>,
): string[] {
    const arma = toInt(deidad?.idArma);
    return toArray<Record<string, any>>(clase?.Prerrequisitos?.dote_elegida)
        .filter((entry) => entry?.['Extra_arma_deidad'] === true)
        .filter((entry) => arma <= 0 || !(dotes ?? []).some((d) => toInt(d.idDote) === toInt(entry?.['Id_dote_prerrequisito']) && toInt(d.idExtra) === arma))
        .map((entry) => frasePrerrequisito('dote_elegida', entry));
}

/**
 * Por qué un PJ no puede tomar la clase si es solo de PNJ (`Solo_pnj`: el adepto, el combatiente y el plebeyo; Guía del
 * DM, pág. 107), o `null`. Sin tipo, es un PJ (el valor por defecto del contrato). La API: `400 clase_solo_pnj`.
 */
export function motivoClaseSoloPnj(clase: Clase | null | undefined, tipo: TipoPersonaje | null | undefined): string | null {
    return clase?.Solo_pnj === true && !esPnj(tipo) ? 'Es una clase de PNJ: un personaje jugador no la puede tomar' : null;
}

/**
 * Si una deidad no es la deidad tutelar que pide la clase (`Prerrequisitos.deidad`, con sus grupos): sus motivos («No
 * cumple: Deidad tutelar: Heironeous»), o vacío si la cumple o no pide ninguna. Lo usa la corrección de la ficha para no
 * ofrecer una deidad que deje a una clase sin la suya (la API: `409 cambio_rompe_prerrequisito`).
 */
export function incumpleDeidadTutelar(clase: Clase | null | undefined, deidad: DeidadDelPersonaje | null): string[] {
    const entradas = toArray<Record<string, any>>(clase?.Prerrequisitos?.deidad);
    if (entradas.length < 1)
        return [];
    const motivos = new MotivosPrerrequisitos();
    evaluarFamilia(motivos, "deidad", true, entradas, (entry) => compararDeidad(entry, deidad));
    motivos.cerrarGrupos();
    return Array.from(new Set(motivos.fail));
}

function buildEvaluacionSubtipo(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, prohibido = false): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararSubtipo(entry, ctx.identidad.subtipos, prohibido) };
}

/** El tipo de criatura que pide o prohíbe la clase, con el que tiene ahora (con sus plantillas) y los que cuenta como. */
function buildEvaluacionTipoCriatura(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, prohibido: boolean): EvaluacionItem {
    const tipos = ctx.identidad.tiposEfectivos ?? ctx.identidad.tiposCriatura;
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararTipoCriatura(entry, tipos, prohibido) };
}

function buildEvaluacionCaracteristica(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idCaracteristica = primerIdPositivo(entry, ["Id_caracteristica", "id_caracteristica", "c", "Id", "id"]);
    const cantidad = toNumber(pick(entry, ["Cantidad", "cantidad", "Valor", "valor", "d"]), Number.NaN);
    // El máximo, opcional (`Maximo`; `null` o sin él, sin tope).
    const maximo = toNumber(pick(entry, ["Maximo", "maximo"]), 0);
    const actual = valorCaracteristicaPorId(ctx.caracteristicas, idCaracteristica);
    const evaluable = idCaracteristica > 0 && Number.isFinite(cantidad) && Number.isFinite(actual);
    const cumple = evaluable ? actual >= cantidad && (maximo <= 0 || actual <= maximo) : false;
    return {
        grupoOpcional,
        evaluable,
        cumple,
        razonUnknown: "Prerrequisito de caracteristica con formato no reconocido",
    };
}

function buildEvaluacionAtaqueBase(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = toNumber(pick(entry, ["Cantidad", "cantidad", "Valor", "valor", "Ataque_base", "ataque_base", "d"]), Number.NaN);
    const evaluable = Number.isFinite(requerido);
    const cumple = evaluable ? ctx.ataqueBase >= requerido : false;
    return {
        grupoOpcional,
        evaluable,
        cumple,
        razonUnknown: "Prerrequisito de ataque base con formato no reconocido",
    };
}

function buildEvaluacionAlineamiento(
    entry: Record<string, any>,
    alineamientoActualId: number,
    prohibido: boolean
): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararAlineamientoBasico(idBasicoDePrerrequisitoAlineamiento(entry), alineamientoActualId, prohibido) };
}

function buildEvaluacionActitud(
    entry: Record<string, any>,
    alineamientoActualId: number,
    prohibido: boolean
): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararActitud(entry, alineamientoActualId, prohibido) };
}

function buildEvaluacionGenero(entry: Record<string, any>, generoActual: string): EvaluacionItem {
    // El nombre del género lo da la API (`Genero_nombre`, de la tabla `genero`); `Genero` es su id.
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararGenero(primerTexto(entry, ["Genero_nombre", "genero_nombre"]), generoActual) };
}

function buildEvaluacionDote(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idDote = primerIdPositivo(entry, ["Id_dote_prerrequisito", "Id_dote", "id_dote", "Id", "id", "i"]);
    const nombreDote = primerTexto(entry, ["Dote_prerrequisito", "Dote", "dote", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreDote);
    const repetidoReq = Math.max(0, toInt(pick(entry, ["Repetido", "repetido", "r"]), 0));
    const cantidadReq = repetidoReq > 0 ? repetidoReq : 1;
    // Con `Extra_arma_deidad`, el extra es el arma predilecta de su deidad (el cruzado divino, El divino completo, pág. 30):
    // con una deidad sin arma, no la cumple; sin deidad no se sabe el arma, y si tiene la dote con algún arma se avisa
    // de que no se puede comprobar (H4 de las revisiones del máster).
    const conArmaDeidad = entry?.["Extra_arma_deidad"] === true;
    const armaDeidad = conArmaDeidad ? toInt(ctx.deidad?.idArma) : null;
    const esLaDote = (d: { id: number | null; nombre: string; }) => (idDote > 0 && toNumber(d.id) === idDote)
        || (nombreNorm.length > 0 && normalizarTexto(d.nombre) === nombreNorm);
    const evaluable = idDote > 0 || nombreNorm.length > 0;
    if (conArmaDeidad && !ctx.deidad && evaluable && vecesQueTieneLaDote(ctx.dotes.filter(esLaDote)) >= cantidadReq) {
        return {
            grupoOpcional,
            evaluable: true,
            cumple: true,
            razonUnknown: "",
            aviso: avisoSinComprobar(frasePrerrequisito("dote_elegida", entry)),
        };
    }
    const coincidencias = ctx.dotes.filter((d) => {
        if (armaDeidad !== null)
            return esLaDote(d) && armaDeidad > 0 && toInt(d.idExtra) === armaDeidad;
        return esLaDote(d) && cumpleExtraPedido(entry, d);
    });
    const tiene = vecesQueTieneLaDote(coincidencias) >= cantidadReq
        || (cantidadReq === 1 && !!ctx.competenciaDeSuRaza?.(idDote, armaDeidad ?? Math.max(0, toInt(entry?.["Id_extra"]))));
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable && tiene,
        razonUnknown: "Prerrequisito de dote con formato no reconocido",
    };
}

function buildEvaluacionIdioma(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idIdioma = primerIdPositivo(entry, ["Id_idioma", "id_idioma", "Id", "id", "i"]);
    const nombreIdioma = primerTexto(entry, ["Idioma", "idioma", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreIdioma);
    const cumple = ctx.idiomas.some((i) => {
        if (idIdioma > 0 && toNumber(i.id) === idIdioma)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(i.nombre) === nombreNorm;
    });
    const evaluable = idIdioma > 0 || nombreNorm.length > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: "Prerrequisito de idioma con formato no reconocido",
    };
}

function buildEvaluacionDominio(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idDominio = primerIdPositivo(entry, ["Id_dominio", "id_dominio", "Id", "id", "i"]);
    const nombreDominio = primerTexto(entry, ["Dominio", "dominio", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreDominio);
    const dominiosActuales = ctx.dominios ?? [];
    const cumple = dominiosActuales.some((d) => {
        if (idDominio > 0 && toNumber(d.id) === idDominio)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(d.nombre) === nombreNorm;
    });
    const evaluable = idDominio > 0 || nombreNorm.length > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: "Prerrequisito de dominio con formato no reconocido",
    };
}

function buildEvaluacionCompetencia(
    entry: Record<string, any>,
    actuales: Array<{ id: number | null; nombre: string; }>,
    idKeys: string[],
    nombreKeys: string[],
    razonUnknown: string
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idReq = primerIdPositivo(entry, idKeys);
    const nombreReq = primerTexto(entry, nombreKeys);
    const nombreReqNorm = normalizarTexto(nombreReq);
    const evaluable = idReq > 0 || nombreReqNorm.length > 0;
    const cumple = actuales.some((actual) => {
        if (idReq > 0 && toNumber(actual.id) === idReq)
            return true;
        return nombreReqNorm.length > 0 && normalizarTexto(actual.nombre) === nombreReqNorm;
    });

    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown,
    };
}

function buildEvaluacionConjuro(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idConjuro = primerIdPositivo(entry, ["Id_conjuro", "id_conjuro", "IdConjuro", "idConjuro", "Id", "id", "i"]);
    const nombreConjuro = primerTexto(entry, ["Conjuro", "conjuro", "Poder", "poder", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreConjuro);
    // Con `Tipo_lanzamiento` (tanda 8b): solo si lo lanza desde una clase de ese tipo («como conjuro arcano»).
    const tipo = normalizarTexto(`${entry?.["Tipo_lanzamiento"] ?? entry?.["tipo_lanzamiento"] ?? ""}`);
    const conjurosActuales = ctx.conjuros ?? [];
    // Con `En_su_lista` basta con que esté en la lista de una clase suya, aunque no lo pueda lanzar aún (el maestro de las efigies).
    const enSuLista = toBoolean(entry?.["En_su_lista"]) && idConjuro > 0 ? ctx.tiposDeSuLista?.(idConjuro) ?? null : null;
    const cumple = (enSuLista !== null && (tipo.length < 1 || enSuLista.includes(tipo))) || conjurosActuales.some((conjuro) => {
        if (tipo.length > 0 && !(conjuro.tipos ?? []).some((suyo) => normalizarTexto(suyo) === tipo))
            return false;
        if (idConjuro > 0 && toNumber(conjuro.id) === idConjuro)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(conjuro.nombre) === nombreNorm;
    });
    const evaluable = idConjuro > 0 || nombreNorm.length > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: "Prerrequisito de conjuro con formato no reconocido",
    };
}

/**
 * `conjuros`: poder lanzar `Cantidad` conjuros de ese tipo, ese nivel o más y esas escuelas, descriptores y dominios (uno de
 * cada lista que traiga); de ellos, `Cantidad_superior` de `Nivel_superior` o más (el maestro del saber). Con
 * `Escuelas_distintas`, cada uno de una escuela (el archimago); con `Mismo_descriptor`, todos con el mismo de la lista (el
 * erudito elemental). Como la API (`_conjuros` de `utils/prerrequisitos_del_personaje.py`).
 */
function buildEvaluacionConjuros(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const cantidad = toInt(entry?.["Cantidad"]);
    const tipo = normalizarTexto(`${entry?.["Tipo_lanzamiento"] ?? ""}`);
    const ids = (lista: string) => toArray<Record<string, any>>(entry?.[lista]).map((item) => toInt(item?.["Id"]));
    const escuelas = ids("Escuelas");
    const descriptores = ids("Descriptores");
    const dominios = ids("Dominios");
    const deEsosFiltros = (ctx.conjuros ?? []).filter((conjuro) => (tipo.length < 1 || (conjuro.tipos ?? []).some((suyo) => normalizarTexto(suyo) === tipo))
        && toNumber(conjuro.nivel) >= toInt(entry?.["Nivel_minimo"])
        && (escuelas.length < 1 || escuelas.includes(toInt(conjuro.idEscuela)))
        && (descriptores.length < 1 || descriptores.some((id) => (conjuro.descriptores ?? []).includes(id)))
        && (dominios.length < 1 || dominios.some((id) => (conjuro.dominios ?? []).includes(id))));
    const cuantos = (lista: ConjuroParaPrerrequisitos[]) => new Set(lista.map((conjuro) => toBoolean(entry?.["Escuelas_distintas"])
        ? conjuro.idEscuela ?? normalizarTexto(conjuro.escuela)
        : conjuro.id ?? normalizarTexto(conjuro.nombre))).size;
    const grupos = toBoolean(entry?.["Mismo_descriptor"])
        ? descriptores.map((id) => deEsosFiltros.filter((conjuro) => (conjuro.descriptores ?? []).includes(id)))
        : [deEsosFiltros];
    const superiores = toInt(entry?.["Cantidad_superior"]);
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable: cantidad > 0,
        cumple: cantidad > 0 && grupos.some((grupo) => cuantos(grupo) >= cantidad
            && cuantos(grupo.filter((conjuro) => toNumber(conjuro.nivel) >= toInt(entry?.["Nivel_superior"]))) >= superiores),
        razonUnknown: "Prerrequisito conjuros con formato no reconocido",
    };
}

/** `competencia_armas`: ser competente con `Cantidad` armas de un grupo o del otro (el arcanamach suelio). */
function buildEvaluacionCompetenciaArmas(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupos = [toInt(entry?.["Id_grupo_arma"]), toInt(entry?.["Id_grupo_arma2"])].filter((id) => id > 0);
    const suyas = new Set((ctx.competenciasArmas ?? []).map((arma) => toInt(arma.id)).filter((id) => id > 0));
    const evaluable = grupos.length > 0 && !!ctx.armasDeLosGrupos;
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple: evaluable && ctx.armasDeLosGrupos!(grupos).filter((arma) => suyas.has(toInt(arma.id))).length >= Math.max(1, toInt(entry?.["Cantidad"], 1)),
        razonUnknown: "Prerrequisito competencia_armas con formato no reconocido",
    };
}

function buildEvaluacionDg(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = parseNumber(entry, ["Cantidad", "cantidad", "Valor", "valor", "c"]);
    const actual = Math.max(0, toInt(ctx.dgTotal));
    const evaluable = Number.isFinite(requerido);
    const cumple = evaluable ? actual >= requerido : false;
    return {
        grupoOpcional,
        evaluable,
        cumple,
        razonUnknown: "Prerrequisito de dg con formato no reconocido",
    };
}

function buildEvaluacionRangosHabilidad(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, pedidos: Record<string, any>[]): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararRangosHabilidad(entry, ctx.habilidades ?? [], pedidos) };
}

// Un grado de un especial que se suma entre clases («Ataque furtivo +3d6») se cumple con el total de todas.
function buildEvaluacionClaseEspecial(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    return evaluarClaseEspecial(entry, ctx.claseas ?? [], cumpleGradoPedido(entry, ctx.gradosSumados));
}

function buildEvaluacionNumeroMinimo(
    entry: Record<string, any>,
    actual: number,
    razonUnknown: string
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = parseNumber(entry, ["Nivel", "nivel", "Cantidad", "cantidad", "Valor", "valor", "c"]);
    const evaluable = Number.isFinite(requerido);
    const cumple = evaluable ? actual >= requerido : false;
    return {
        grupoOpcional,
        evaluable,
        cumple,
        razonUnknown,
    };
}

function buildEvaluacionTamano(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, maximo: boolean): EvaluacionItem {
    const requerido = primerIdPositivo(entry, ["Id_tamano", "id_tamano", "IdTamano", "idTamano", "Cantidad", "cantidad", "Valor", "valor", "c"]);
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararTamano(requerido, ctx.tamanoId, maximo) };
}

function evaluarFamilia(
    motivos: MotivosPrerrequisitos,
    clave: string,
    activa: boolean | undefined,
    entries: Record<string, any>[],
    build: (entry: Record<string, any>) => EvaluacionItem,
    opciones?: { permitirSinDatos?: boolean; }
): void {
    if (!toBoolean(activa))
        return;
    if (entries.length < 1) {
        if (!opciones?.permitirSinDatos)
            motivos.unknown.push("Familia de prerrequisito activa sin datos");
        return;
    }

    entries.forEach((entry) => motivos.registrar({ ...build(entry), frase: frasePrerrequisito(clave, entry), clave }));
}

/** El id de la variante de la clase que pide ese requisito (`Variante`: la aptitud que la nombra), o 0 si lo piden todas. */
function varianteDe(entry: Record<string, any>): number {
    return Math.max(0, toInt(entry?.["Variante"]?.["Id"]));
}

/** Los rangos y las dotes de cada variante, por su id. */
function requisitosDeLasVariantes(clase: Clase, ctx: ClaseEvaluacionContexto): Map<number, EvaluacionPrerrequisito[]> {
    const salida = new Map<number, EvaluacionPrerrequisito[]>();
    const rangos = toArray<Record<string, any>>(clase?.Prerrequisitos?.rangos_habilidad);
    const anadir = (clave: string, entries: Record<string, any>[], build: (entry: Record<string, any>, variante: number) => EvaluacionItem) =>
        entries.forEach((entry) => {
            const variante = varianteDe(entry);
            if (variante > 0)
                salida.set(variante, [...(salida.get(variante) ?? []), { ...build(entry, variante), frase: frasePrerrequisito(clave, entry), clave }]);
        });
    anadir("rangos_habilidad", rangos, (entry, variante) => buildEvaluacionRangosHabilidad(entry, ctx,
        rangos.filter((otro) => [0, variante].includes(varianteDe(otro)))));
    anadir("dote_elegida", toArray(clase?.Prerrequisitos?.dote_elegida), (entry) => buildEvaluacionDote(entry, ctx));
    return salida;
}

/**
 * Por qué no puede elegir esa variante de la clase (la aptitud `idEspecial`: el vínculo animal del señor de los animales): lo que
 * no cumple de lo que pide ella; vacío si lo cumple o si no pide nada.
 */
export function incumpleLaVariante(clase: Clase, idEspecial: number, contexto: () => ClaseEvaluacionContexto): string[] {
    const suyos = [clase?.Prerrequisitos?.rangos_habilidad, clase?.Prerrequisitos?.dote_elegida]
        .some((filas) => toArray<Record<string, any>>(filas).some((fila) => idEspecial > 0 && varianteDe(fila) === idEspecial));
    if (!suyos)
        return [];
    const motivos = new MotivosPrerrequisitos();
    motivos.registrarConjuntos([requisitosDeLasVariantes(clase, contexto()).get(idEspecial) ?? []]);
    return motivos.fail;
}

/** Los prerrequisitos de alineamiento y de actitud de la clase (`PRERREQUISITOS_DE_ALINEAMIENTO`), con el básico (1-9). */
function evaluarFamiliasDeAlineamiento(motivos: MotivosPrerrequisitos, clase: Clase, alineamientoActualId: number): void {
    const flags = clase?.Prerrequisitos_flags ?? {};
    const prer = clase?.Prerrequisitos ?? ({} as Clase["Prerrequisitos"]);
    evaluarFamilia(motivos, "alineamiento_requerido", flags?.alineamiento_requerido, toArray(prer?.alineamiento_requerido), (entry) => buildEvaluacionAlineamiento(entry, alineamientoActualId, false));
    evaluarFamilia(motivos, "alineamiento_prohibido", flags?.alineamiento_prohibido, toArray(prer?.alineamiento_prohibido), (entry) => buildEvaluacionAlineamiento(entry, alineamientoActualId, true));
    evaluarFamilia(motivos, "actitud_requerido", flags?.actitud_requerido, toArray(prer?.actitud_requerido), (entry) => buildEvaluacionActitud(entry, alineamientoActualId, false));
    evaluarFamilia(motivos, "actitud_prohibido", flags?.actitud_prohibido, toArray(prer?.actitud_prohibido), (entry) => buildEvaluacionActitud(entry, alineamientoActualId, true));
}

/**
 * Solo los prerrequisitos de alineamiento y de actitud de una clase, con un alineamiento (su nombre básico): lo que
 * `evaluarElegibilidadClase` comprueba de ellos, sin las demás razones (`alineamiento-clase.ts`, la clase ya tomada).
 */
export function evaluarPrerrequisitosDeAlineamientoClase(clase: Clase, alineamiento: string): { incumple: string[]; sinComprobar: string[]; } {
    const motivos = new MotivosPrerrequisitos();
    evaluarFamiliasDeAlineamiento(motivos, clase, getAlineamientoBasicoIdPorNombre(alineamiento));
    motivos.cerrarGrupos();
    return { incumple: Array.from(new Set(motivos.fail)), sinComprobar: Array.from(new Set(motivos.unknown)) };
}

export function evaluarElegibilidadClase(clase: Clase, ctx: ClaseEvaluacionContexto): ClaseEvaluacionResultado {
    const motivos = new MotivosPrerrequisitos();
    const advertencias: string[] = [];
    const flags = clase?.Prerrequisitos_flags ?? {};
    const prer = clase?.Prerrequisitos ?? ({} as Clase["Prerrequisitos"]);
    const alineamientoActualId = getAlineamientoBasicoIdPorNombre(ctx.alineamiento);

    Object.entries(flags).forEach(([key, value]) => {
        const soportada = FLAGS_SOPORTADAS.includes(key as keyof Clase["Prerrequisitos_flags"])
            || key === "clase_especial";
        if (toBoolean(value) && !soportada)
            motivos.unknown.push(`Prerrequisito no soportado en fase actual: ${key}`);
    });

    evaluarFamilia(motivos, "raza", flags?.raza, toArray(prer?.raza), (entry) => buildEvaluacionRaza(entry, ctx));
    evaluarFamilia(motivos, "no_raza", flags?.no_raza, toArray(prer?.no_raza), (entry) => buildEvaluacionNoRaza(entry, ctx));
    evaluarFamilia(motivos, "subtipo", flags?.subtipo, toArray(prer?.subtipo), (entry) => buildEvaluacionSubtipo(entry, ctx));
    evaluarFamilia(motivos, "subtipo_prohibido", flags?.subtipo_prohibido, toArray(prer?.subtipo_prohibido), (entry) => buildEvaluacionSubtipo(entry, ctx, true));
    evaluarFamilia(motivos, "tipo_criatura", flags?.tipo_criatura, toArray(prer?.tipo_criatura), (entry) => buildEvaluacionTipoCriatura(entry, ctx, false));
    evaluarFamilia(motivos, "tipo_criatura_prohibido", flags?.tipo_criatura_prohibido, toArray(prer?.tipo_criatura_prohibido), (entry) => buildEvaluacionTipoCriatura(entry, ctx, true));
    evaluarFamilia(motivos, "caracteristica", flags?.caracteristica, toArray(prer?.caracteristica), (entry) => buildEvaluacionCaracteristica(entry, ctx));
    evaluarFamilia(motivos, "ataque_base", flags?.ataque_base, toArray(prer?.ataque_base), (entry) => buildEvaluacionAtaqueBase(entry, ctx));
    evaluarFamiliasDeAlineamiento(motivos, clase, alineamientoActualId);
    evaluarFamilia(motivos, "genero", flags?.genero, toArray(prer?.genero), (entry) => buildEvaluacionGenero(entry, ctx.genero));
    evaluarFamilia(motivos, "clase_especial", flags?.habilidad_clase, toArray(prer?.clase_especial), (entry) => buildEvaluacionClaseEspecial(entry, ctx), { permitirSinDatos: true });
    evaluarFamilia(motivos, "competencia_arma", flags?.competencia_arma, toArray(prer?.competencia_arma), (entry) => buildEvaluacionCompetencia(
        entry,
        ctx.competenciasArmas ?? [],
        ["Id_arma", "id_arma", "IdArma", "idArma", "Id", "id", "i"],
        ["Arma", "arma", "Nombre", "nombre"],
        "Prerrequisito competencia_arma con formato no reconocido"
    ));
    evaluarFamilia(motivos, "competencia_armadura", flags?.competencia_armadura, toArray(prer?.competencia_armadura), (entry) => buildEvaluacionCompetencia(
        entry,
        ctx.competenciasArmaduras ?? [],
        ["Id_armadura", "id_armadura", "IdArmadura", "idArmadura", "Id_arma", "id_arma", "Id", "id", "i"],
        ["Armadura", "armadura", "Nombre", "nombre"],
        "Prerrequisito competencia_armadura con formato no reconocido"
    ));
    evaluarFamilia(motivos, "competencia_grupo_arma", flags?.competencia_grupo_arma, toArray(prer?.competencia_grupo_arma), (entry) => buildEvaluacionCompetencia(
        entry,
        ctx.competenciasGrupoArmas ?? [],
        ["Id_grupo", "id_grupo", "IdGrupo", "idGrupo", "Id", "id", "i"],
        ["Grupo", "grupo", "Nombre", "nombre"],
        "Prerrequisito competencia_grupo_arma con formato no reconocido"
    ));
    evaluarFamilia(motivos, "competencia_grupo_armadura", flags?.competencia_grupo_armadura, toArray(prer?.competencia_grupo_armadura), (entry) => buildEvaluacionCompetencia(
        entry,
        ctx.competenciasGrupoArmaduras ?? [],
        ["Id_grupo", "id_grupo", "IdGrupo", "idGrupo", "Id", "id", "i"],
        ["Grupo", "grupo", "Nombre", "nombre"],
        "Prerrequisito competencia_grupo_armadura con formato no reconocido"
    ));
    evaluarFamilia(motivos, "conjuro_conocido", flags?.conjuro_conocido, toArray(prer?.conjuro_conocido), (entry) => buildEvaluacionConjuro(entry, ctx));
    evaluarFamilia(motivos, "dg", flags?.dg, toArray(prer?.dg), (entry) => buildEvaluacionDg(entry, ctx));
    // Lo que pide cada variante de la clase (`Variante`) va aparte: hay que cumplir entera la elegida o, sin elegirla, alguna.
    const variantes = requisitosDeLasVariantes(clase, ctx);
    const sinVariante = (entries: unknown) => toArray<Record<string, any>>(entries).filter((entry) => varianteDe(entry) < 1);
    const dotes = sinVariante(prer?.dote_elegida);
    evaluarFamilia(motivos, "dote_elegida", flags?.dote_elegida, dotes, (entry) => buildEvaluacionDote(entry, ctx), { permitirSinDatos: variantes.size > 0 });
    evaluarFamilia(motivos, "nivel_escuela", flags?.nivel_escuela, toArray(prer?.nivel_escuela), (entry) => compararEscuelaEspecialista(entry, ctx.escuelaEspecialista, toNumber(ctx.lanzador?.arcano)));
    const rangosHabilidad = sinVariante(prer?.rangos_habilidad);
    evaluarFamilia(motivos, "rangos_habilidad", flags?.rangos_habilidad, rangosHabilidad, (entry) => buildEvaluacionRangosHabilidad(entry, ctx, rangosHabilidad), { permitirSinDatos: variantes.size > 0 });
    const elegidas = [...variantes.keys()].filter((id) => (ctx.claseas ?? []).some((aptitud) => toInt(aptitud.id) === id));
    motivos.registrarConjuntos((elegidas.length > 0 ? elegidas : [...variantes.keys()]).map((id) => variantes.get(id) ?? []));
    evaluarFamilia(motivos, "idioma", flags?.idioma, toArray(prer?.idioma), (entry) => buildEvaluacionIdioma(entry, ctx));
    evaluarFamilia(motivos, "aptitud_especial", flags?.aptitud_especial, toArray(prer?.aptitud_especial), (entry) => evaluarAptitudEspecial(entry, ctx), { permitirSinDatos: true });
    evaluarFamilia(motivos, "lanzador_arcano", flags?.lanzador_arcano, toArray(prer?.lanzador_arcano), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.lanzador?.arcano),
        "Prerrequisito lanzador_arcano con formato no reconocido"
    ));
    evaluarFamilia(motivos, "lanzador_divino", flags?.lanzador_divino, toArray(prer?.lanzador_divino), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.lanzador?.divino),
        "Prerrequisito lanzador_divino con formato no reconocido"
    ));
    evaluarFamilia(motivos, "lanzar_conjuros_arcanos_nivel", flags?.lanzar_conjuros_arcanos_nivel, toArray(prer?.lanzar_conjuros_arcanos_nivel), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.nivelesConjuroMaximos?.arcano),
        "Prerrequisito lanzar_conjuros_arcanos_nivel con formato no reconocido"
    ));
    evaluarFamilia(motivos, "lanzar_conjuros_divinos_nivel", flags?.lanzar_conjuros_divinos_nivel, toArray(prer?.lanzar_conjuros_divinos_nivel), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.nivelesConjuroMaximos?.divino),
        "Prerrequisito lanzar_conjuros_divinos_nivel con formato no reconocido"
    ));
    evaluarFamilia(motivos, "lanzar_poder_psionico_nivel", flags?.lanzar_poder_psionico_nivel, toArray(prer?.lanzar_poder_psionico_nivel), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.nivelesConjuroMaximos?.psionico),
        "Prerrequisito lanzar_poder_psionico_nivel con formato no reconocido"
    ));
    evaluarFamilia(motivos, "conocer_poder_psionico", flags?.conocer_poder_psionico, toArray(prer?.conocer_poder_psionico), (entry) => buildEvaluacionConjuro(entry, ctx));
    evaluarFamilia(motivos, "reserva_psionica", flags?.reserva_psionica, toArray(prer?.reserva_psionica), (entry) => buildEvaluacionNumeroMinimo(
        entry,
        toNumber(ctx.reservaPsionica),
        "Prerrequisito reserva_psionica con formato no reconocido"
    ));
    evaluarFamilia(motivos, "dominio", flags?.dominio, toArray(prer?.dominio), (entry) => buildEvaluacionDominio(entry, ctx));
    evaluarFamilia(motivos, "clase_especial", (flags as any)?.clase_especial, toArray(prer?.clase_especial), (entry) => buildEvaluacionClaseEspecial(entry, ctx), { permitirSinDatos: true });
    evaluarFamilia(motivos, "tamano_maximo", flags?.tamano_maximo, toArray(prer?.tamano_maximo), (entry) => buildEvaluacionTamano(entry, ctx, true));
    evaluarFamilia(motivos, "tamano_minimo", flags?.tamano_minimo, toArray(prer?.tamano_minimo), (entry) => buildEvaluacionTamano(entry, ctx, false));
    evaluarFamilia(motivos, "deidad", flags?.deidad, toArray(prer?.deidad), (entry) => compararDeidad(entry, ctx.deidad));
    // Tener una deidad tutelar, cualquiera (el emisario divino y el sumo conversor; tanda 8a de las reglas épicas).
    // Con la bandera y sin filas, obligatorio igual.
    const deidadPatrona = toArray<Record<string, any>>(prer?.deidad_patrona);
    evaluarFamilia(motivos, "deidad_patrona", flags?.deidad_patrona, deidadPatrona.length > 0 ? deidadPatrona : [{ Opcional: 0 }], (entry) => evaluarDeidadPatrona(entry, ctx.deidad));
    // Unas salvaciones base mínimas (el diabolista, Voluntad +5; tanda 8b): las de sus clases con el bonificador épico.
    evaluarFamilia(motivos, "salvacion_minimo", flags?.salvacion_minimo, toArray(prer?.salvacion_minimo), (entry) => ({
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        ...compararSalvacionMinima(entry, ctx.salvacionesBase),
    }));
    // Un requisito que confirma el jugador o el máster (la misión del emisario divino; tanda 8c): la web no puede
    // comprobarlo, cuenta como cumplido y va con su aviso.
    evaluarFamilia(motivos, "narrativo", flags?.narrativo, toArray(prer?.narrativo), evaluarNarrativo);
    // Ser ex de otra clase (el asolador, «ex druida que podía lanzar conjuros de druida de 3.er nivel»; tanda 8d): las
    // clases ex de la ficha guardada, con el nivel en ellas (`Nivel_minimo`: con el que su tabla le daba esos conjuros). En
    // el alta no hay ninguna, así que solo se llega en una sesión, después de caer.
    evaluarFamilia(motivos, "ex_clase", flags?.ex_clase, toArray(prer?.ex_clase), (entry) => ({
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        ...compararExClase(entry, ctx.exClases ?? []),
    }));
    // Las que comparten las clases y las dotes, y las tres solo de las clases (API 1.107.0).
    const POR_FAMILIA: Record<string, (entry: Record<string, any>) => EvaluacionItem> = {
        ...Object.fromEntries(CLAVES_PRERREQUISITOS_COMPARTIDOS.map((clave) => [clave,
            (entry: Record<string, any>) => evaluarPrerrequisitoCompartido(clave, entry, ctx)])),
        conjuros: (entry) => buildEvaluacionConjuros(entry, ctx),
        enemigo_predilecto: (entry) => evaluarPorId(entry, ["Id_enemigo"], (id) => !!ctx.enemigosPredilectos?.has(id),
            "Prerrequisito enemigo_predilecto con formato no reconocido"),
        competencia_armas: (entry) => buildEvaluacionCompetenciaArmas(entry, ctx),
    };
    Object.entries(POR_FAMILIA).forEach(([clave, build]) => evaluarFamilia(motivos, clave,
        (flags as Record<string, boolean | undefined>)[clave], toArray(prer?.[clave as keyof Clase["Prerrequisitos"]]), build));
    const incarnum = ctx.incarnum ?? incarnumParaPrerrequisitos(null);
    CLAVES_PRERREQUISITOS_INCARNUM.forEach((clave) => evaluarFamilia(
        motivos,
        clave,
        (flags as Record<string, boolean | undefined>)?.[clave],
        toArray(prer?.[clave as keyof Clase["Prerrequisitos"]]),
        (entry) => ({
            grupoOpcional: grupoOpcionalPrerrequisito(entry),
            evaluable: true,
            cumple: !!cumplePrerrequisitoIncarnum(clave, entry, incarnum, toNumber(ctx.lanzador?.arcano)),
            razonUnknown: '',
        }),
        { permitirSinDatos: clave === 'sin_esencia' || clave === 'sin_lanzador_arcano' },
    ));
    motivos.cerrarGrupos();
    advertencias.push(...textosUnicos(motivos.avisos));

    const soloPorAlineamiento = motivos.soloPorTipos(PRERREQUISITOS_DE_ALINEAMIENTO);
    if (motivos.unknown.length > 0) {
        return {
            estado: "blocked_unknown",
            razones: Array.from(new Set(motivos.unknown)),
            advertencias,
            soloPorAlineamiento,
        };
    }

    if (motivos.fail.length > 0) {
        return {
            estado: "blocked_failed",
            razones: Array.from(new Set(motivos.fail)),
            advertencias,
            soloPorAlineamiento,
        };
    }

    return {
        estado: "eligible",
        razones: [],
        advertencias,
    };
}
