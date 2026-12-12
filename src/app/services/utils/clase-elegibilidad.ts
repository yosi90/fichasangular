import type { GradoSumadoPersonaje } from 'src/app/interfaces/personaje';
import { cumpleGradoPedido } from './totales-ficha';
import { Clase } from "src/app/interfaces/clase";
import { valorCaracteristicaPorId } from './caracteristicas';
import { ClaveEntidadPrerrequisito, IdentidadPrerrequisitos, existeCoincidenciaClaveEntidad } from "./identidad-prerrequisitos";
import { getAlineamientoBasicoIdPorNombre, idBasicoDePrerrequisitoAlineamiento } from "./alineamiento-contrato";
import { normalizarTexto, textosUnicos, toArray, toBoolean, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { avisoSinComprobar, frasePrerrequisito } from './prerrequisito-frase';
import { lanzaConjurosDiarios } from './nivel-lanzador-personaje';
import { ConjuroParaPrerrequisitos, EvaluacionPrerrequisito, DeidadDelPersonaje, ExClaseDelPersonaje, SalvacionesBase, compararDeidad, compararExClase, evaluarNarrativo, compararSalvacionMinima, HabilidadParaPrerrequisitos, MotivosPrerrequisitos, compararActitud, compararAlineamientoBasico, compararGenero, compararRangosHabilidad, compararSubtipo, compararTamano, compararTipoCriatura, cumpleExtraPedido, evaluarAptitudEspecial } from './prerrequisitos-evaluacion';
import { CLAVES_PRERREQUISITOS_INCARNUM, IncarnumPrerrequisitos, cumplePrerrequisitoIncarnum, incarnumParaPrerrequisitos } from './incarnum';
import { esPnj, TipoPersonaje } from './tipo-personaje';

export type EstadoElegibilidadClase = "eligible" | "blocked_failed" | "blocked_unknown";

export interface ClaseEvaluacionContexto {
    identidad: IdentidadPrerrequisitos;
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
    dotes: { id: number | null; nombre: string; idExtra: number | null; extra: string; }[];
    claseas?: { id: number | null; nombre: string; idExtra: number | null; extra: string; }[];
    /** Los raciales del personaje (los de su raza), para `aptitud_especial`. */
    raciales?: ClaveEntidadPrerrequisito[];
    /** Las plantillas del personaje, para `aptitud_especial`. */
    plantillas?: ClaveEntidadPrerrequisito[];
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
    lanzador?: { arcano: number; divino: number; psionico: number; };
    nivelesConjuroMaximos?: { arcano: number; divino: number; psionico: number; };
    dgTotal?: number;
    reservaPsionica?: number;
    escuelaEspecialista?: { id: number | null; nombre: string; nivelArcano: number; };
    tamanoId?: number | null;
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

function parseOpcional(entry: Record<string, any>): number {
    return Math.max(0, toInt(pick(entry, ["opcional", "Opcional", "o", "O"]), 0));
}

function parseNumber(entry: Record<string, any>, keys: string[]): number {
    return toNumber(pick(entry, keys), Number.NaN);
}

function parseId(entry: Record<string, any>, keys: string[]): number {
    for (const key of keys) {
        const n = toNumber(entry?.[key], 0);
        if (n > 0)
            return n;
    }
    return 0;
}

function parseNombre(entry: Record<string, any>, keys: string[]): string {
    for (const key of keys) {
        const text = `${entry?.[key] ?? ""}`.trim();
        if (text.length > 0)
            return text;
    }
    return "";
}

type EvaluacionItem = Omit<EvaluacionPrerrequisito, 'frase'>;

function buildEvaluacionRaza(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const razaId = parseId(entry, ["Id_raza", "id_raza", "IdRaza", "idRaza"]);
    const razaNombre = parseNombre(entry, ["Raza", "raza", "Nombre_raza", "nombre_raza", "Nombre", "nombre"]);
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
    const grupoOpcional = parseOpcional(entry);
    const razaId = parseId(entry, ["Id_raza", "id_raza", "IdRaza", "idRaza"]);
    const razaNombre = parseNombre(entry, ["Raza", "raza", "Nombre_raza", "nombre_raza", "Nombre", "nombre"]);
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
    return { grupoOpcional: parseOpcional(entry), ...compararSubtipo(entry, ctx.identidad.subtipos, prohibido) };
}

/** El tipo de criatura que pide o prohíbe la clase, con el que tiene ahora (con sus plantillas) y los que cuenta como. */
function buildEvaluacionTipoCriatura(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, prohibido: boolean): EvaluacionItem {
    const tipos = ctx.identidad.tiposEfectivos ?? ctx.identidad.tiposCriatura;
    return { grupoOpcional: parseOpcional(entry), ...compararTipoCriatura(entry, tipos, prohibido) };
}

function buildEvaluacionCaracteristica(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const idCaracteristica = parseId(entry, ["Id_caracteristica", "id_caracteristica", "c", "Id", "id"]);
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
    const grupoOpcional = parseOpcional(entry);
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
    return { grupoOpcional: parseOpcional(entry), ...compararAlineamientoBasico(idBasicoDePrerrequisitoAlineamiento(entry), alineamientoActualId, prohibido) };
}

function buildEvaluacionActitud(
    entry: Record<string, any>,
    alineamientoActualId: number,
    prohibido: boolean
): EvaluacionItem {
    return { grupoOpcional: parseOpcional(entry), ...compararActitud(entry, alineamientoActualId, prohibido) };
}

function buildEvaluacionGenero(entry: Record<string, any>, generoActual: string): EvaluacionItem {
    // El nombre del género lo da la API (`Genero_nombre`, de la tabla `genero`); `Genero` es su id.
    return { grupoOpcional: parseOpcional(entry), ...compararGenero(parseNombre(entry, ["Genero_nombre", "genero_nombre"]), generoActual) };
}

function buildEvaluacionDote(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const idDote = parseId(entry, ["Id_dote_prerrequisito", "Id_dote", "id_dote", "Id", "id", "i"]);
    const nombreDote = parseNombre(entry, ["Dote_prerrequisito", "Dote", "dote", "Nombre", "nombre"]);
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
    if (conArmaDeidad && !ctx.deidad && evaluable && ctx.dotes.filter(esLaDote).length >= cantidadReq) {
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
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? coincidencias.length >= cantidadReq : false,
        razonUnknown: "Prerrequisito de dote con formato no reconocido",
    };
}

function buildEvaluacionIdioma(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const idIdioma = parseId(entry, ["Id_idioma", "id_idioma", "Id", "id", "i"]);
    const nombreIdioma = parseNombre(entry, ["Idioma", "idioma", "Nombre", "nombre"]);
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
    const grupoOpcional = parseOpcional(entry);
    const idDominio = parseId(entry, ["Id_dominio", "id_dominio", "Id", "id", "i"]);
    const nombreDominio = parseNombre(entry, ["Dominio", "dominio", "Nombre", "nombre"]);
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
    const grupoOpcional = parseOpcional(entry);
    const idReq = parseId(entry, idKeys);
    const nombreReq = parseNombre(entry, nombreKeys);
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
    const grupoOpcional = parseOpcional(entry);
    const idConjuro = parseId(entry, ["Id_conjuro", "id_conjuro", "IdConjuro", "idConjuro", "Id", "id", "i"]);
    const nombreConjuro = parseNombre(entry, ["Conjuro", "conjuro", "Poder", "poder", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreConjuro);
    // Con `Tipo_lanzamiento` (tanda 8b): solo si lo lanza desde una clase de ese tipo («como conjuro arcano»).
    const tipo = normalizarTexto(`${entry?.["Tipo_lanzamiento"] ?? entry?.["tipo_lanzamiento"] ?? ""}`);
    const conjurosActuales = ctx.conjuros ?? [];
    const cumple = conjurosActuales.some((conjuro) => {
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

function buildEvaluacionDg(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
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

function buildEvaluacionNivelEscuela(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const idEscuelaReq = parseId(entry, ["Id_escuela", "id_escuela", "IdEscuela", "idEscuela", "Id", "id", "i"]);
    const nombreEscuelaReq = parseNombre(entry, ["Escuela", "escuela", "Nombre", "nombre"]);
    const nombreEscuelaReqNorm = normalizarTexto(nombreEscuelaReq);
    const nivelReq = parseNumber(entry, ["Cantidad", "cantidad", "Nivel", "nivel", "Valor", "valor", "c", "n"]);
    const escuela = ctx.escuelaEspecialista;
    const idEscuelaActual = toNumber(escuela?.id);
    const nombreEscuelaActualNorm = normalizarTexto(escuela?.nombre ?? "");
    const nivelArcanoActual = toNumber(escuela?.nivelArcano ?? ctx.lanzador?.arcano);
    const tieneEscuelaReq = idEscuelaReq > 0 || nombreEscuelaReqNorm.length > 0;
    const tieneEscuelaActual = idEscuelaActual > 0 || nombreEscuelaActualNorm.length > 0;
    const evaluable = tieneEscuelaReq && Number.isFinite(nivelReq) && tieneEscuelaActual;
    const coincideEscuela = idEscuelaReq > 0
        ? (idEscuelaActual > 0
            ? idEscuelaActual === idEscuelaReq
            : (nombreEscuelaReqNorm.length > 0 && nombreEscuelaActualNorm === nombreEscuelaReqNorm))
        : nombreEscuelaReqNorm.length > 0 && nombreEscuelaActualNorm === nombreEscuelaReqNorm;
    const cumple = evaluable
        ? coincideEscuela && nivelArcanoActual >= nivelReq
        : false;

    return {
        grupoOpcional,
        evaluable,
        cumple,
        razonUnknown: "Prerrequisito nivel_escuela con formato no reconocido",
    };
}

function buildEvaluacionRangosHabilidad(entry: Record<string, any>, ctx: ClaseEvaluacionContexto, pedidos: Record<string, any>[]): EvaluacionItem {
    return { grupoOpcional: parseOpcional(entry), ...compararRangosHabilidad(entry, ctx.habilidades ?? [], pedidos) };
}

function buildEvaluacionClaseEspecial(entry: Record<string, any>, ctx: ClaseEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
    const idEspecial = parseId(entry, ["Id_especial", "id_especial", "IdClaseEspecial", "idClaseEspecial", "Id", "id", "i"]);
    const nombreEspecial = parseNombre(entry, ["Clase_especial", "clase_especial", "Especial", "especial", "Nombre", "nombre"]);
    const nombreNorm = normalizarTexto(nombreEspecial);
    const claseasActuales = ctx.claseas ?? [];
    const evaluable = idEspecial > 0 || nombreNorm.length > 0;

    // Un grado de un especial que se suma entre clases («Ataque furtivo +3d6») se cumple con el total de todas.
    const cumple = cumpleGradoPedido(entry, ctx.gradosSumados) ?? claseasActuales.some((especial) => {
        const coincide = (idEspecial > 0 && toNumber(especial.id) === idEspecial)
            || (nombreNorm.length > 0 && normalizarTexto(especial.nombre) === nombreNorm);
        return coincide && cumpleExtraPedido(entry, especial);
    });

    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: "Prerrequisito clase_especial con formato no reconocido",
    };
}

function buildEvaluacionNumeroMinimo(
    entry: Record<string, any>,
    actual: number,
    razonUnknown: string
): EvaluacionItem {
    const grupoOpcional = parseOpcional(entry);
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
    const requerido = parseId(entry, ["Id_tamano", "id_tamano", "IdTamano", "idTamano", "Cantidad", "cantidad", "Valor", "valor", "c"]);
    return { grupoOpcional: parseOpcional(entry), ...compararTamano(requerido, ctx.tamanoId, maximo) };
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
    evaluarFamilia(motivos, "dote_elegida", flags?.dote_elegida, toArray(prer?.dote_elegida), (entry) => buildEvaluacionDote(entry, ctx));
    evaluarFamilia(motivos, "nivel_escuela", flags?.nivel_escuela, toArray(prer?.nivel_escuela), (entry) => buildEvaluacionNivelEscuela(entry, ctx));
    const rangosHabilidad = toArray<Record<string, any>>(prer?.rangos_habilidad);
    evaluarFamilia(motivos, "rangos_habilidad", flags?.rangos_habilidad, rangosHabilidad, (entry) => buildEvaluacionRangosHabilidad(entry, ctx, rangosHabilidad));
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
    evaluarFamilia(motivos, "deidad_patrona", flags?.deidad_patrona, deidadPatrona.length > 0 ? deidadPatrona : [{ Opcional: 0 }], (entry) => ({
        grupoOpcional: parseOpcional(entry),
        evaluable: true,
        cumple: !!ctx.deidad,
        razonUnknown: "",
    }));
    // Unas salvaciones base mínimas (el diabolista, Voluntad +5; tanda 8b): las de sus clases con el bonificador épico.
    evaluarFamilia(motivos, "salvacion_minimo", flags?.salvacion_minimo, toArray(prer?.salvacion_minimo), (entry) => ({
        grupoOpcional: parseOpcional(entry),
        ...compararSalvacionMinima(entry, ctx.salvacionesBase),
    }));
    // Un requisito que confirma el jugador o el máster (la misión del emisario divino; tanda 8c): la web no puede
    // comprobarlo, cuenta como cumplido y va con su aviso.
    evaluarFamilia(motivos, "narrativo", flags?.narrativo, toArray(prer?.narrativo), evaluarNarrativo);
    // Ser ex de otra clase (el asolador, «ex druida que podía lanzar conjuros de druida de 3.er nivel»; tanda 8d): las
    // clases ex de la ficha guardada, con el nivel en ellas (`Nivel_minimo`: con el que su tabla le daba esos conjuros). En
    // el alta no hay ninguna, así que solo se llega en una sesión, después de caer.
    evaluarFamilia(motivos, "ex_clase", flags?.ex_clase, toArray(prer?.ex_clase), (entry) => ({
        grupoOpcional: parseOpcional(entry),
        ...compararExClase(entry, ctx.exClases ?? []),
    }));
    const incarnum = ctx.incarnum ?? incarnumParaPrerrequisitos(null);
    CLAVES_PRERREQUISITOS_INCARNUM.forEach((clave) => evaluarFamilia(
        motivos,
        clave,
        (flags as Record<string, boolean | undefined>)?.[clave],
        toArray(prer?.[clave as keyof Clase["Prerrequisitos"]]),
        (entry) => ({
            grupoOpcional: parseOpcional(entry),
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
