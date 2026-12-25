import type { GradoSumadoPersonaje } from 'src/app/interfaces/personaje';
import { cumpleGradoPedido } from './totales-ficha';
import { Dote } from 'src/app/interfaces/dote';
import { Raza } from 'src/app/interfaces/raza';
import { valorCaracteristicaPorId } from './caracteristicas';
import {
    ClaveEntidadPrerrequisito,
    IdentidadPrerrequisitos,
    existeCoincidenciaClaveEntidad,
} from './identidad-prerrequisitos';
import { getAlineamientoBasicoIdPorNombre, idBasicoDePrerrequisitoAlineamiento } from './alineamiento-contrato';
import { extraComparable, normalizarTexto, primerEntero, primerIdPositivo, primerTexto, textosUnicos, toArray, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { leerComodin } from './comodin';
import { FRASE_SER_PSIONICO, frasePrerrequisito, grupoOpcionalPrerrequisito } from './prerrequisito-frase';
import { AptitudParaPrerrequisitos, ClaseConNivel, ConjuroParaPrerrequisitos, DeidadDelPersonaje, EscuelaEspecialistaDelPersonaje, EvaluacionPrerrequisito, SalvacionesBase, compararDeidad, compararEscuelaEspecialista, evaluarDeidadPatrona, evaluarNarrativo, compararSalvacionMinima, HabilidadParaPrerrequisitos, MotivosPrerrequisitos, compararActitud, compararAlineamientoBasico, compararGenero, compararNivelDeClase, compararRangosHabilidad, compararSubtipo, compararTamano, compararTipoCriatura, cumpleExtraPedido, evaluarAptitudEspecial, evaluarClaseEspecial, vecesQueTieneLaDote } from './prerrequisitos-evaluacion';
import { CLAVES_PRERREQUISITOS_INCARNUM, IncarnumPrerrequisitos, cumplePrerrequisitoIncarnum, incarnumParaPrerrequisitos } from './incarnum';
import { RasgosDeLaFicha, compararConLaFicha } from './prerrequisitos-de-ficha';
import { ClaseLanzadoraParaExtras, esDelTipoDeLanzador, lanzaSuNivelMaximoComo } from './dote-extras-de-criatura';

export type EstadoElegibilidadDote = 'eligible' | 'blocked_failed' | 'blocked_unknown';

export interface DoteEvaluacionContexto {
    identidad: IdentidadPrerrequisitos;
    /** Si es psiónico (tiene un subtipo `Por_ser_psionico`): lo piden las dotes de un tipo `Requiere_psionico`. */
    esPsionico?: boolean;
    caracteristicas: {
        Fuerza: number;
        Destreza: number;
        Constitucion: number;
        Inteligencia: number;
        Sabiduria: number;
        Carisma: number;
    };
    ataqueBase: number;
    nivelesClase: ClaseConNivel[];
    /** `armaNatural`: su extra es un arma natural (F24: Soltura con un arma con su mordisco). */
    dotes: Array<{ id: number | null; nombre: string; idExtra: number; extra: string; armaNatural?: boolean; porEquivalencia?: boolean; }>;
    claseas?: AptitudParaPrerrequisitos[];
    /** Los raciales del personaje (los de su raza), para `aptitud_especial` y `racial`. */
    raciales?: ClaveEntidadPrerrequisito[];
    /** Si es licántropo (una de sus plantillas lo es, `esPlantillaLicantropa`), para `licantropo`. Sin el dato, no. */
    esLicantropo?: boolean;
    /** Su género, por su nombre (`genero`: Ezhrán, solo mujeres). */
    genero?: string;
    /** Las cifras y los rasgos sueltos que miran los prerrequisitos `ficha` (`prerrequisitos-de-ficha.ts`). */
    rasgosDeFicha?: RasgosDeLaFicha;
    /** Las plantillas del personaje, para `aptitud_especial`. */
    plantillas?: ClaveEntidadPrerrequisito[];
    dominios?: Array<{ id: number | null; nombre: string; }>;
    idiomas: Array<{ id: number | null; nombre: string; }>;
    /** Para `habilidad`: cada hueco con su especialidad y las que admite (`compararRangosHabilidad`). */
    habilidades: HabilidadParaPrerrequisitos[];
    conjuros: ConjuroParaPrerrequisitos[];
    conjurosAccesibles?: ConjuroParaPrerrequisitos[];
    competenciasArmas: Array<{ id: number | null; nombre: string; }>;
    competenciasArmaduras?: Array<{ id: number | null; nombre: string; }>;
    competenciasGrupoArmas?: Array<{ id: number | null; nombre: string; }>;
    competenciasGrupoArmaduras?: Array<{ id: number | null; nombre: string; }>;
    lanzador: {
        arcano: number;
        divino: number;
        psionico: number;
    };
    nivelesConjuroMaximos?: {
        arcano: number;
        divino: number;
    };
    escuelaEspecialista?: EscuelaEspecialistaDelPersonaje;
    dgTotal?: number;
    nivelTotal?: number;
    tamanoId?: number | null;
    tipoCriaturaId?: number | null;
    tipoCriaturaNombre?: string;
    /** Otros tipos con los que también cuenta para `tipo_criatura` (la mascota: el de su progresión, además del de su monstruo). */
    otrosTiposCriatura?: Array<{ id: number | null; nombre: string; }>;
    tiposDote?: Array<{ id: number | null; nombre: string; idDote?: number; }>;
    region?: {
        id: number | null;
        nombre: string;
    };
    /**
     * La salvación base que dan las clases, sin la característica ni otros modificadores: `salvacion_minimo` se compara
     * con ella (decisión del propietario del 2026-10-25).
     */
    salvacionesBase: SalvacionesBase;
    alineamiento: string;
    puedeSeleccionarCompanero: boolean;
    puedeSeleccionarFamiliar: boolean;
    catalogoRegiones?: Array<{ id: number | null; nombre: string; }>;
    /** Magic of Incarnum: reserva, nivel de moldeador, fusiones, vínculos y chakras que puede vincular. */
    incarnum?: IncarnumPrerrequisitos;
    /** La reserva psiónica (`reserva_psionica`, también en las dotes desde Magic of Incarnum). */
    reservaPsionica?: number;
    /** El nivel de poder psiónico más alto que manifiesta (`lanzar_poder_psionico_nivel`). */
    nivelPoderPsionicoMaximo?: number;
    /** Si ya manifiesta poderes del nivel más alto de la tabla de una de sus clases psiónicas (`lanzar_nivel_maximo` `psionico`). */
    manifiestaSuNivelMaximo?: boolean;
    /**
     * Cuántas armas naturales tiene, en la forma en que más tiene (`contarArmasNaturales`: las de su raza a su edad y sus
     * plantillas), para `armas_naturales` (Ataque múltiple, tres o más).
     */
    armasNaturales?: number;
    /** Su deidad, para la deidad tutelar (`deidad`: Bendecido por Tem-Et-Nu); `null` o sin él, no tiene. */
    deidad?: DeidadDelPersonaje | null;
    /** Los totales de los especiales que se suman entre clases (`totales-ficha.ts`), para `clase_especial` con un grado. */
    gradosSumados?: GradoSumadoPersonaje[];
    /**
     * Lo de las dotes de monstruo (catalogos.md, «Los prerrequisitos de las dotes de monstruo»): su velocidad de vuelo en
     * pies (`volar`), su armadura natural (`armadura_natural`), el nivel de lanzador de su aptitud sortílega más alta
     * (`sortilega`), cuántos ataques especiales tiene (`ataque_especial`) y cuántos trucos sabe (`trucos`: solo una mascota;
     * un personaje, 0). Sin el dato, 0.
     */
    velocidadVuelo?: number;
    /** Su velocidad de nado en pies (`nadar`: Ataque nadando). Sin el dato, 0. */
    velocidadNado?: number;
    /** Los conjuros que tiene como aptitud sortílega (`conjurosDeSortilegas`), para `sortilega_conjuro` (la oscuridad del drow). */
    conjurosSortilegos?: ReadonlySet<number>;
    armaduraNatural?: number;
    nivelLanzadorSortilegas?: number;
    ataquesEspeciales?: number;
    trucosConocidos?: number;
    /** Sus manos, para `manos_minimas` (Combate con múltiples armas, tres o más; N3). Sin el dato, 2. */
    manos?: number;
    /**
     * Las clases con las que lanza conjuros, para `lanzar_nivel_maximo` (Capacidad de conjuros mejorada y Conocimiento de
     * conjuros; reglas épicas, tanda 4). Sin el dato, ninguna.
     */
    clasesLanzadoras?: ReadonlyArray<Pick<ClaseLanzadoraParaExtras, 'arcana' | 'divina' | 'lanzaSuNivelMaximo' | 'espontanea' | 'lanzaConjuros'>>;
    /**
     * Los ids de las dotes del personaje que cuentan para las dotes excluyentes (`exclusiva`): sin las que conserva sin sus
     * prerrequisitos ni las que mantiene como homebrew (`requisitos_dote`), como la API (`utils/dotes_excluyentes.py`).
     * Vacía, no excluye nada (al volver a juzgar una dote que ya tiene: la API no rechaza una pareja que ya tenía guardada).
     * Sin el dato, las de `dotes`.
     */
    dotesParaExclusiva?: ReadonlyArray<number>;
    /**
     * La dote del catálogo por su id, para seguir la cadena de `Prerrequisitos.dote` de las dotes excluyentes (la que pide
     * una dote que pide la otra). Sin el dato, solo cuentan las que pide directamente.
     */
    doteDelCatalogo?: (id: number) => Pick<Dote, 'Prerrequisitos'> | null | undefined;
}

/**
 * El nivel de lanzador de la aptitud sortílega más alta (`sortilega`): las que lo dan con un número; la de un rasgo que lo da
 * con un texto («igual a sus niveles de clase»), con el primer número que traiga, o no cuenta.
 */
export function nivelLanzadorMaximoDeSortilegas(sortilegas: ReadonlyArray<{ Nivel_lanzador?: number | string | null; Nivel_lanzador_total?: number | null; }> | null | undefined): number {
    return (sortilegas ?? []).reduce((maximo, s) => Math.max(maximo, s?.Nivel_lanzador_total ?? primerEntero(s?.Nivel_lanzador) ?? 0), 0);
}

/** Los ids de los conjuros de esas aptitudes sortílegas (`sortilega_conjuro`). */
export function conjurosDeSortilegas(sortilegas: ReadonlyArray<{ Conjuro?: { Id?: number; } | null; }> | null | undefined): Set<number> {
    return new Set((sortilegas ?? []).map((s) => toInt(s?.Conjuro?.Id)).filter((id) => id > 0));
}

/**
 * Las dotes del personaje y, detrás de cada una, las dotes a las que sustituye en los prerrequisitos (`Cuenta_como`:
 * Dureza azur cuenta como Dureza), con el mismo extra. `doteDelCatalogo` da la ficha completa de una dote por su id.
 */
export function dotesConCuentaComo<T extends { id: number | null; nombre: string; }>(
    dotes: T[],
    doteDelCatalogo: (id: number) => Dote | null | undefined,
): T[] {
    const sustituidas = dotes.flatMap((dote) => (dote.id ? doteDelCatalogo(dote.id)?.Cuenta_como ?? [] : [])
        .filter((otra) => otra.Id > 0)
        .map((otra) => ({ ...dote, id: otra.Id, nombre: otra.Nombre })));
    return [...dotes, ...sustituidas];
}

/**
 * Las dotes del personaje y, detrás de cada una que se elige con un arma (`Extra_arma`, no con un arma natural), una copia
 * con cada arma equivalente a la suya (`equivalentes`: la katana cuenta como espada bastarda y al revés; tanda 8g),
 * marcada `porEquivalencia` para no contarla como otra vez la dote (`vecesQueTieneLaDote`).
 */
export function dotesConArmasEquivalentes<T extends { id: number | null; nombre: string; idExtra: number | null; extra: string; armaNatural?: boolean; }>(
    dotes: T[],
    doteDelCatalogo: (id: number) => Dote | null | undefined,
    equivalentes: (idArma: number) => Array<{ id: number | null; nombre: string; }>,
): Array<T & { porEquivalencia?: boolean; }> {
    const copias = dotes.flatMap((dote) => {
        const idExtra = toInt(dote.idExtra);
        if (!dote.id || idExtra <= 0 || dote.armaNatural === true || !toInt(doteDelCatalogo(dote.id)?.Extras_soportados?.Extra_arma))
            return [];
        return equivalentes(idExtra)
            .filter((arma) => toInt(arma.id) > 0 && !dotes.some((otra) => otra.id === dote.id && toInt(otra.idExtra) === toInt(arma.id)))
            .map((arma) => ({ ...dote, idExtra: toInt(arma.id), extra: arma.nombre, porEquivalencia: true }));
    });
    return [...dotes, ...copias];
}

export interface DoteEvaluacionInput {
    dote: Dote | null | undefined;
    contexto: DoteEvaluacionContexto;
    idExtraSeleccionado?: number | null;
    extraSeleccionado?: string | null;
    /** El extra elegido es un arma natural (F24): no pide competencia (MM, pág. 312) y solo casa con otra natural. */
    extraArmaNatural?: boolean;
}

export interface DoteEvaluacionResultado {
    estado: EstadoElegibilidadDote;
    razones: string[];
    advertencias: string[];
}

type EvaluacionItem = Omit<EvaluacionPrerrequisito, 'frase'>;

function pick(entry: Record<string, any>, keys: string[]): any {
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(entry, key))
            return entry[key];
    }
    return undefined;
}

function parseNumber(entry: Record<string, any>, keys: string[]): number {
    const value = pick(entry, keys);
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** El `Tipo` de `lanzar_nivel_maximo` y `forma_de_lanzar`: arcano, divino o, sin él, cualquiera (`null`). */
function tipoDeLanzadorPedido(entry: Record<string, any>): { pedido: 'arcano' | 'divino' | null; evaluable: boolean; } {
    const tipo = normalizarTexto(`${pick(entry, ['Tipo', 'tipo']) ?? 'cualquiera'}`);
    const pedido = tipo === 'arcano' || tipo === 'divino' ? tipo : null;
    return { pedido, evaluable: pedido !== null || tipo === 'cualquiera' };
}

/** Un prerrequisito que se tiene o no se tiene, sin nada que leer en su fila (`licantropo`, `poder_seleccionar_familiar`…). */
function buildEvaluacionSiNo(entry: Record<string, any>, cumple: boolean): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), evaluable: true, cumple, razonUnknown: '' };
}

/** Un prerrequisito que pide algo concreto por su id, sin nombre que valga en su lugar (`racial`, `sortilega_conjuro`). */
function buildEvaluacionPorId(entry: Record<string, any>, keys: string[], loTiene: (id: number) => boolean, razonUnknown: string): EvaluacionItem {
    const id = primerIdPositivo(entry, keys);
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), evaluable: id > 0, cumple: id > 0 && loTiene(id), razonUnknown };
}

function normalizarClavePrerrequisito(key: string): string {
    return normalizarTexto(`${key ?? ''}`).replace(/\s+/g, '_');
}

function buildEvaluacionAtaqueBase(entry: Record<string, any>, ataqueBase: number): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = toNumber(pick(entry, ['Ataque_base', 'ataque_base', 'Cantidad', 'cantidad', 'Valor', 'valor']));
    const evaluable = Number.isFinite(requerido) && requerido > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? ataqueBase >= requerido : false,
        razonUnknown: 'Prerrequisito de ataque base con formato no reconocido',
    };
}

function buildEvaluacionCaracteristica(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idCaracteristica = primerIdPositivo(entry, ['Id_caracteristica', 'id_caracteristica', 'Id', 'id']);
    const minimo = toNumber(pick(entry, ['Cantidad', 'cantidad', 'Valor', 'valor']));
    // Con `Maximo`, la puntuación entre los dos («Int 1 a 2», Truco adicional); sin él (`null`), sin tope.
    const maximo = toNumber(pick(entry, ['Maximo', 'maximo']));
    const actual = valorCaracteristicaPorId(ctx.caracteristicas, idCaracteristica);
    const evaluable = idCaracteristica > 0 && minimo > 0 && Number.isFinite(actual);
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? actual >= minimo && (maximo <= 0 || actual <= maximo) : false,
        razonUnknown: 'Prerrequisito de característica con formato no reconocido',
    };
}

function buildEvaluacionRaza(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idRaza = primerIdPositivo(entry, ['Id_raza', 'id_raza', 'IdRaza', 'idRaza']);
    const nombreRaza = primerTexto(entry, ['Raza', 'raza', 'Nombre', 'nombre']);
    const evaluable = idRaza > 0 || normalizarTexto(nombreRaza).length > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? existeCoincidenciaClaveEntidad(ctx.identidad.razas, idRaza, nombreRaza) : false,
        razonUnknown: 'Prerrequisito de raza con formato no reconocido',
    };
}

/** `plantilla`: tenerla y, si lo pide, ser de ese subtipo (Herencia humana: el humano semidragón). */
function buildEvaluacionPlantilla(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const idPlantilla = primerIdPositivo(entry, ['Id_plantilla', 'id_plantilla']);
    const nombre = primerTexto(entry, ['Plantilla', 'plantilla']);
    const idSubtipo = primerIdPositivo(entry, ['Id_subtipo', 'id_subtipo']);
    const nombreSubtipo = primerTexto(entry, ['Subtipo', 'subtipo']);
    const evaluable = idPlantilla > 0 || normalizarTexto(nombre).length > 0;
    const pideSubtipo = idSubtipo > 0 || normalizarTexto(nombreSubtipo).length > 0;
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple: evaluable && existeCoincidenciaClaveEntidad(ctx.plantillas ?? [], idPlantilla, nombre)
            && (!pideSubtipo || existeCoincidenciaClaveEntidad(ctx.identidad.subtipos, idSubtipo, nombreSubtipo)),
        razonUnknown: 'Prerrequisito de plantilla con formato no reconocido',
    };
}

function buildEvaluacionIdioma(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idIdioma = primerIdPositivo(entry, ['Id_idioma', 'id_idioma', 'Id', 'id']);
    const nombreIdioma = primerTexto(entry, ['Idioma', 'idioma', 'Nombre', 'nombre']);
    const nombreNorm = normalizarTexto(nombreIdioma);
    const evaluable = idIdioma > 0 || nombreNorm.length > 0;
    const cumple = ctx.idiomas.some((idioma) => {
        if (idIdioma > 0 && toNumber(idioma.id) === idIdioma)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(idioma.nombre) === nombreNorm;
    });
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: 'Prerrequisito de idioma con formato no reconocido',
    };
}

/** `habilidad`; la habilidad «Elegir» es la elegida como extra de la dote (`idExtraSeleccionado`, `extraSeleccionado`). */
function buildEvaluacionHabilidad(
    entry: Record<string, any>,
    ctx: DoteEvaluacionContexto,
    pedidos: Record<string, any>[],
    elegida: { id: number; nombre: string; },
): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararRangosHabilidad(entry, ctx.habilidades, pedidos, elegida) };
}

function buildEvaluacionNivelClase(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const { evaluable, cumple } = compararNivelDeClase(entry, ctx.nivelesClase);
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple,
        razonUnknown: 'Prerrequisito nivel_de_clase con formato no reconocido',
    };
}

function buildEvaluacionAlineamiento(
    entry: Record<string, any>,
    idAlineamientoActual: number,
    prohibido: boolean
): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararAlineamientoBasico(idBasicoDePrerrequisitoAlineamiento(entry), idAlineamientoActual, prohibido) };
}

// Un grado de un especial que se suma entre clases («Ataque furtivo +3d6») se cumple con el total de todas.
function buildEvaluacionClaseEspecial(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    return evaluarClaseEspecial(entry, ctx.claseas ?? [], cumpleGradoPedido(entry, ctx.gradosSumados));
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
    const cumple = (actuales ?? []).some((actual) => {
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

function buildEvaluacionDominio(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idDominio = primerIdPositivo(entry, ['Id_dominio', 'id_dominio', 'Id', 'id', 'i']);
    const nombreDominio = primerTexto(entry, ['Dominio', 'dominio', 'Nombre', 'nombre']);
    const nombreNorm = normalizarTexto(nombreDominio);
    const dominios = ctx.dominios ?? [];
    const evaluable = idDominio > 0 || nombreNorm.length > 0;
    const cumple = dominios.some((dominio) => {
        if (idDominio > 0 && toNumber(dominio.id) === idDominio)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(dominio.nombre) === nombreNorm;
    });
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: 'Prerrequisito dominio con formato no reconocido',
    };
}

function buildEvaluacionDg(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = parseNumber(entry, ['Cantidad', 'cantidad', 'Valor', 'valor', 'c']);
    const actual = Math.max(0, toInt(ctx.dgTotal));
    const evaluable = Number.isFinite(requerido);
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? actual >= requerido : false,
        razonUnknown: 'Prerrequisito dg con formato no reconocido',
    };
}

function buildEvaluacionNumeroMinimo(
    entry: Record<string, any>,
    actual: number,
    razonUnknown: string
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = parseNumber(entry, ['Nivel', 'nivel', 'Cantidad', 'cantidad', 'Valor', 'valor', 'c', 'Nivel_lanzador']);
    const evaluable = Number.isFinite(requerido);
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? actual >= requerido : false,
        razonUnknown,
    };
}

function buildEvaluacionNumeroMaximo(
    entry: Record<string, any>,
    actual: number,
    razonUnknown: string
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const requerido = parseNumber(entry, ['Nivel', 'nivel', 'Cantidad', 'cantidad', 'Valor', 'valor', 'c']);
    const evaluable = Number.isFinite(requerido);
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? actual <= requerido : false,
        razonUnknown,
    };
}

function buildEvaluacionTamano(entry: Record<string, any>, ctx: DoteEvaluacionContexto, maximo: boolean): EvaluacionItem {
    const requerido = primerIdPositivo(entry, ['Id_tamano', 'id_tamano', 'IdTamano', 'idTamano', 'Cantidad', 'cantidad', 'Valor', 'valor', 'c']);
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararTamano(requerido, ctx.tamanoId, maximo) };
}

function buildEvaluacionTipoCriatura(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    // Su tipo y los otros con los que cuenta (la mascota: el de su progresión); vale cualquiera. La comparación es la de
    // las clases (`compararTipoCriatura`, con el comodín «Cualquiera»).
    const actuales = [{ id: ctx.tipoCriaturaId ?? null, nombre: ctx.tipoCriaturaNombre ?? '' }, ...(ctx.otrosTiposCriatura ?? [])]
        .map((t) => ({ id: toInt(t.id), nombre: t.nombre ?? '' }))
        .filter((t) => t.id > 0 || normalizarTexto(t.nombre).length > 0);
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararTipoCriatura(entry, actuales, false) };
}

/**
 * `tipo_dote`: si tiene `Cantidad` dotes distintas de ese tipo (`conCantidad`; Metamagia mejorada pide cuatro
 * metamágicas; 1 sin el dato); `ctx.tiposDote` lleva una entrada por dote y tipo.
 */
function buildEvaluacionTipoDote(
    entry: Record<string, any>,
    ctx: DoteEvaluacionContexto,
    razonUnknown: string,
    conCantidad = false,
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idTipoReq = primerIdPositivo(entry, ['Id_tipo_dote', 'Id_tipo', 'id_tipo', 'IdTipo', 'idTipo', 'Id', 'id', 'i']);
    const nombreTipoReq = primerTexto(entry, ['Tipo', 'tipo', 'Tipo_dote', 'tipo_dote', 'Nombre', 'nombre']);
    const nombreTipoReqNorm = normalizarTexto(nombreTipoReq);
    const evaluable = idTipoReq > 0 || nombreTipoReqNorm.length > 0;
    const tipos = ctx.tiposDote ?? [];
    const cantidad = conCantidad ? Math.max(1, toInt(pick(entry, ['Cantidad', 'cantidad']), 1)) : 1;
    const cumple = tipos.filter((tipo) => {
        if (idTipoReq > 0 && toNumber(tipo.id) === idTipoReq)
            return true;
        return nombreTipoReqNorm.length > 0 && normalizarTexto(tipo.nombre) === nombreTipoReqNorm;
    }).length >= cantidad;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown,
    };
}

/** `limite_tipo_dote`: no tener otra dote de ese tipo (una sola dote regional por personaje); la que se mira no cuenta. */
function buildEvaluacionLimiteTipoDote(entry: Record<string, any>, ctx: DoteEvaluacionContexto, idDote: number): EvaluacionItem {
    const otras = (ctx.tiposDote ?? []).filter((tipo) => idDote <= 0 || toNumber(tipo.idDote) !== idDote);
    const evaluacion = buildEvaluacionTipoDote(entry, { ...ctx, tiposDote: otras }, 'Prerrequisito limite_tipo_dote con formato no reconocido');
    return { ...evaluacion, cumple: evaluacion.evaluable && !evaluacion.cumple };
}

function buildEvaluacionRegion(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idRegionReq = primerIdPositivo(entry, ['Id_region', 'id_region', 'IdRegion', 'idRegion', 'Id', 'id', 'i']);
    const nombreRegionReq = primerTexto(entry, ['Region', 'region', 'Nombre', 'nombre']);
    const nombreRegionReqNorm = normalizarTexto(nombreRegionReq);
    const regionIdRaw = ctx.region?.id as any;
    const regionIdActual = toNumber(regionIdRaw);
    const regionIdConocido = regionIdRaw !== null
        && regionIdRaw !== undefined
        && `${regionIdRaw}`.trim().length > 0
        && Number.isFinite(Number(regionIdRaw));
    const regionNombreActualNorm = normalizarTexto(ctx.region?.nombre ?? '');
    const catalogoRegiones = ctx.catalogoRegiones ?? [];
    const nombreRegionReqCatalogoNorm = normalizarTexto(
        idRegionReq > 0
            ? catalogoRegiones.find((item) => toNumber(item.id) === idRegionReq)?.nombre ?? ''
            : ''
    );
    const nombreRegionActualCatalogoNorm = normalizarTexto(
        regionIdActual > 0
            ? catalogoRegiones.find((item) => toNumber(item.id) === regionIdActual)?.nombre ?? ''
            : ''
    );
    const nombreReqEfectivoNorm = nombreRegionReqNorm.length > 0
        ? nombreRegionReqNorm
        : nombreRegionReqCatalogoNorm;
    const nombreActualEfectivoNorm = regionNombreActualNorm.length > 0
        ? regionNombreActualNorm
        : nombreRegionActualCatalogoNorm;
    const prerequisitoConocido = idRegionReq > 0 || nombreReqEfectivoNorm.length > 0;
    const contextoConocido = regionIdConocido || nombreActualEfectivoNorm.length > 0;
    const evaluable = prerequisitoConocido && contextoConocido;
    const cumple = (idRegionReq > 0 && regionIdConocido && regionIdActual > 0 && regionIdActual === idRegionReq)
        || (nombreReqEfectivoNorm.length > 0
            && nombreActualEfectivoNorm.length > 0
            && nombreActualEfectivoNorm === nombreReqEfectivoNorm);
    // La raza que la acompaña (`Id_raza`, `Raza`; API 1.79.0): tiene que ser también de esa raza.
    const pideRaza = primerIdPositivo(entry, ['Id_raza']) > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple && (!pideRaza || buildEvaluacionRaza(entry, ctx).cumple) : false,
        razonUnknown: 'Prerrequisito region con formato no reconocido',
    };
}

function buildEvaluacionLanzador(
    entry: Record<string, any>,
    nivelActual: number,
    tipo: 'arcano' | 'divino' | 'psionico'
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const nivelRequerido = toNumber(pick(entry, ['Nivel', 'nivel', 'Cantidad', 'cantidad']));
    const evaluable = nivelRequerido > 0;
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? nivelActual >= nivelRequerido : false,
        razonUnknown: `Prerrequisito lanzador_${tipo} con formato no reconocido`,
    };
}

function buildEvaluacionConjuroEscuela(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idEscuela = primerIdPositivo(entry, ['Id_escuela', 'id_escuela', 'IdEscuela', 'idEscuela']);
    const escuela = primerTexto(entry, ['Escuela', 'escuela', 'Nombre', 'nombre']);
    const escuelaNorm = normalizarTexto(escuela);
    const cantidad = Math.max(1, toInt(pick(entry, ['Cantidad', 'cantidad', 'Nivel', 'nivel'])));
    const evaluable = (idEscuela > 0 || escuelaNorm.length > 0) && cantidad > 0;
    const fuenteConjuros = ctx.conjurosAccesibles !== undefined
        ? ctx.conjurosAccesibles
        : ctx.conjuros;
    const total = fuenteConjuros.reduce((acc, conjuro) => {
        const coincideEscuela = (idEscuela > 0 && toNumber(conjuro.idEscuela) === idEscuela)
            || (escuelaNorm.length > 0 && normalizarTexto(conjuro.escuela) === escuelaNorm);
        return coincideEscuela ? acc + 1 : acc;
    }, 0);
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? total >= cantidad : false,
        razonUnknown: 'Prerrequisito conjuros_escuela con formato no reconocido',
    };
}

function buildEvaluacionLanzEspontaneo(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idConjuro = primerIdPositivo(entry, ['Id_conjuro', 'id_conjuro', 'IdConjuro', 'idConjuro']);
    const nombreConjuro = primerTexto(entry, ['Conjuro', 'conjuro', 'Nombre', 'nombre']);
    const nombreNorm = normalizarTexto(nombreConjuro);
    const evaluable = idConjuro > 0 || nombreNorm.length > 0;
    const cumple = ctx.conjuros.some((conjuro) => {
        if (idConjuro > 0 && toNumber(conjuro.id) === idConjuro)
            return true;
        return nombreNorm.length > 0 && normalizarTexto(conjuro.nombre) === nombreNorm;
    });
    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: 'Prerrequisito lanz_espontaneo con formato no reconocido',
    };
}

/** Poder lanzar un conjuro, de la forma que sea: uno de los que puede lanzar o preparar, o uno que ya conoce (API 1.79.0). */
function buildEvaluacionPoderLanzar(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    const conjuros = [...(ctx.conjurosAccesibles ?? []), ...ctx.conjuros];
    return {
        ...buildEvaluacionLanzEspontaneo(entry, { ...ctx, conjuros }),
        razonUnknown: 'Prerrequisito poder_lanzar_conjuro con formato no reconocido',
    };
}

function buildEvaluacionSalvacion(entry: Record<string, any>, ctx: DoteEvaluacionContexto): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararSalvacionMinima(entry, ctx.salvacionesBase) };
}

function buildEvaluacionActitud(
    entry: Record<string, any>,
    idAlineamiento: number,
    prohibido: boolean
): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararActitud(entry, idAlineamiento, prohibido) };
}

function buildEvaluacionCompArma(
    entry: Record<string, any>,
    ctx: DoteEvaluacionContexto,
    idExtraSeleccionado: number,
    extraSeleccionado: string,
    armaNatural = false
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idArma = primerIdPositivo(entry, ['Id_arma', 'id_arma', 'IdArma', 'idArma']);
    const arma = primerTexto(entry, ['Arma', 'arma', 'Nombre', 'nombre']);
    // «Elegir» (la competencia con el arma que se elija como extra de la dote) lo marca la API en `Arma_comodin`.
    const esElegir = leerComodin(entry?.['Arma_comodin']) === 'elegir';
    // Con un arma natural, la tiene: toda criatura es competente con las suyas (MM, pág. 312; F24).
    if (esElegir && armaNatural && idExtraSeleccionado > 0)
        return { grupoOpcional, evaluable: true, cumple: true, razonUnknown: 'Prerrequisito competencia_arma con formato no reconocido' };

    if (esElegir && idExtraSeleccionado <= 0 && normalizarTexto(extraSeleccionado).length < 1) {
        return {
            grupoOpcional,
            evaluable: true,
            cumple: true,
            razonUnknown: 'Prerrequisito competencia_arma con formato no reconocido',
        };
    }

    const idObjetivo = esElegir ? Math.max(0, toNumber(idExtraSeleccionado)) : idArma;
    const nombreObjetivo = esElegir ? `${extraSeleccionado ?? ''}`.trim() : arma;
    const nombreObjetivoNorm = normalizarTexto(nombreObjetivo);

    const evaluable = idObjetivo > 0 || nombreObjetivoNorm.length > 0;
    const cumple = ctx.competenciasArmas.some((comp) => {
        if (idObjetivo > 0 && toNumber(comp.id) === idObjetivo)
            return true;
        return nombreObjetivoNorm.length > 0 && normalizarTexto(comp.nombre) === nombreObjetivoNorm;
    });

    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? cumple : false,
        razonUnknown: 'Prerrequisito competencia_arma con formato no reconocido',
    };
}

function buildEvaluacionDote(
    entry: Record<string, any>,
    ctx: DoteEvaluacionContexto,
    idExtraSeleccionado: number,
    extraSeleccionado: string,
    armaNatural = false
): EvaluacionItem {
    const grupoOpcional = grupoOpcionalPrerrequisito(entry);
    const idDoteReq = primerIdPositivo(entry, ['Id_dote_prerrequisito', 'id_dote_prerrequisito', 'Id_dote', 'id_dote', 'Id', 'id']);
    const nombreDoteReq = primerTexto(entry, ['Dote_prerrequisito', 'dote_prerrequisito', 'Dote', 'dote', 'Nombre', 'nombre']);
    const nombreNorm = normalizarTexto(nombreDoteReq);
    const repetidoReq = Math.max(0, toInt(pick(entry, ['Repetido', 'repetido', 'r'])));
    const cantidadReq = repetidoReq > 0 ? repetidoReq : 1;
    const evaluable = idDoteReq > 0 || nombreNorm.length > 0;
    const seleccion = { idExtra: idExtraSeleccionado, extra: extraSeleccionado };

    const coincidencias = ctx.dotes.filter((dote) => {
        const coincideDote = (idDoteReq > 0 && toNumber(dote.id) === idDoteReq)
            || (nombreNorm.length > 0 && normalizarTexto(dote.nombre) === nombreNorm);
        // Con el extra «Elegir», un arma natural solo casa con la misma natural (la Soltura con el mordisco; F24).
        const mismaFamilia = leerComodin(entry?.['Extra_comodin']) !== 'elegir' || idExtraSeleccionado <= 0
            || (dote.armaNatural === true) === armaNatural;
        return coincideDote && mismaFamilia && cumpleExtraPedido(entry, dote, seleccion);
    });

    return {
        grupoOpcional,
        evaluable,
        cumple: evaluable ? vecesQueTieneLaDote(coincidencias) >= cantidadReq : false,
        razonUnknown: 'Prerrequisito de dote con formato no reconocido',
    };
}

function evaluateFamily(
    key: string,
    entries: Record<string, any>[],
    ctx: DoteEvaluacionContexto,
    idExtraSeleccionado: number,
    extraSeleccionado: string,
    idAlineamiento: number,
    armaNatural = false,
    idDote = 0,
): EvaluacionItem[] {
    if (entries.length < 1)
        return [];

    const keyNorm = normalizarClavePrerrequisito(key);

    if (keyNorm === 'ataque_base')
        return entries.map((entry) => buildEvaluacionAtaqueBase(entry, toNumber(ctx.ataqueBase)));
    if (keyNorm === 'caracteristica')
        return entries.map((entry) => buildEvaluacionCaracteristica(entry, ctx));
    if (keyNorm === 'raza')
        return entries.map((entry) => buildEvaluacionRaza(entry, ctx));
    if (keyNorm === 'plantilla')
        return entries.map((entry) => buildEvaluacionPlantilla(entry, ctx));
    if (keyNorm === 'deidad')
        return entries.map((entry) => compararDeidad(entry, ctx.deidad));
    if (keyNorm === 'idioma')
        return entries.map((entry) => buildEvaluacionIdioma(entry, ctx));
    if (keyNorm === 'habilidad')
        return entries.map((entry) => buildEvaluacionHabilidad(entry, ctx, entries, { id: idExtraSeleccionado, nombre: extraSeleccionado }));
    if (keyNorm === 'nivel_de_clase')
        return entries.map((entry) => buildEvaluacionNivelClase(entry, ctx));
    if (keyNorm === 'aptitud_especial')
        return entries.map((entry) => evaluarAptitudEspecial(entry, ctx));
    if (keyNorm === 'alineamiento_requerido')
        return entries.map((entry) => buildEvaluacionAlineamiento(entry, idAlineamiento, false));
    if (keyNorm === 'alineamiento_prohibido')
        return entries.map((entry) => buildEvaluacionAlineamiento(entry, idAlineamiento, true));
    if (keyNorm === 'actitud_prohibido')
        return entries.map((entry) => buildEvaluacionActitud(entry, idAlineamiento, true));
    if (keyNorm === 'actitud_requerido')
        return entries.map((entry) => buildEvaluacionActitud(entry, idAlineamiento, false));
    if (keyNorm === 'clase_especial')
        return entries.map((entry) => buildEvaluacionClaseEspecial(entry, ctx));
    if (keyNorm === 'competencia_arma')
        return entries.map((entry) => buildEvaluacionCompArma(entry, ctx, idExtraSeleccionado, extraSeleccionado, armaNatural));
    if (keyNorm === 'competencia_armadura') {
        return entries.map((entry) => buildEvaluacionCompetencia(
            entry,
            ctx.competenciasArmaduras ?? [],
            ['Id_armadura', 'id_armadura', 'IdArmadura', 'idArmadura', 'Id', 'id', 'i'],
            ['Armadura', 'armadura', 'Nombre', 'nombre'],
            'Prerrequisito competencia_armadura con formato no reconocido'
        ));
    }
    if (keyNorm === 'competencia_grupo_arma') {
        return entries.map((entry) => buildEvaluacionCompetencia(
            entry,
            ctx.competenciasGrupoArmas ?? [],
            ['Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'Id', 'id', 'i'],
            ['Grupo', 'grupo', 'Nombre', 'nombre'],
            'Prerrequisito competencia_grupo_arma con formato no reconocido'
        ));
    }
    if (keyNorm === 'competencia_grupo_armadura') {
        return entries.map((entry) => buildEvaluacionCompetencia(
            entry,
            ctx.competenciasGrupoArmaduras ?? [],
            ['Id_grupo', 'id_grupo', 'IdGrupo', 'idGrupo', 'Id', 'id', 'i'],
            ['Grupo', 'grupo', 'Nombre', 'nombre'],
            'Prerrequisito competencia_grupo_armadura con formato no reconocido'
        ));
    }
    if (keyNorm === 'dg')
        return entries.map((entry) => buildEvaluacionDg(entry, ctx));
    if (keyNorm === 'dominio')
        return entries.map((entry) => buildEvaluacionDominio(entry, ctx));
    if (keyNorm === 'dote')
        return entries.map((entry) => buildEvaluacionDote(entry, ctx, idExtraSeleccionado, extraSeleccionado, armaNatural));
    if (keyNorm === 'escuela_nivel')
        return entries.map((entry) => compararEscuelaEspecialista(entry, ctx.escuelaEspecialista, toNumber(ctx.lanzador.arcano), idExtraSeleccionado));
    if (keyNorm === 'lanzador_arcano')
        return entries.map((entry) => buildEvaluacionLanzador(entry, toNumber(ctx.lanzador.arcano), 'arcano'));
    if (keyNorm === 'lanzador_divino')
        return entries.map((entry) => buildEvaluacionLanzador(entry, toNumber(ctx.lanzador.divino), 'divino'));
    if (keyNorm === 'lanzador_psionico')
        return entries.map((entry) => buildEvaluacionLanzador(entry, toNumber(ctx.lanzador.psionico), 'psionico'));
    if (keyNorm === 'lanzar_conjuros_arcanos_nivel') {
        return entries.map((entry) => buildEvaluacionNumeroMinimo(
            entry,
            toNumber(ctx.nivelesConjuroMaximos?.arcano),
            'Prerrequisito lanzar_conjuros_arcanos_nivel con formato no reconocido'
        ));
    }
    if (keyNorm === 'lanzar_conjuros_divinos_nivel') {
        return entries.map((entry) => buildEvaluacionNumeroMinimo(
            entry,
            toNumber(ctx.nivelesConjuroMaximos?.divino),
            'Prerrequisito lanzar_conjuros_divinos_nivel con formato no reconocido'
        ));
    }
    // Lanzar conjuros del nivel máximo de una clase (de una arcana o una divina, si lo pide; reglas épicas, tanda 4).
    if (keyNorm === 'lanzar_nivel_maximo') {
        return entries.map((entry) => {
            // De una clase psiónica (Manifestación mejorada, Manual de psiónica expandido; API 1.86.0).
            if (normalizarTexto(`${pick(entry, ['Tipo', 'tipo']) ?? ''}`) === 'psionico')
                return buildEvaluacionSiNo(entry, ctx.manifiestaSuNivelMaximo === true);
            const { pedido, evaluable } = tipoDeLanzadorPedido(entry);
            return {
                grupoOpcional: grupoOpcionalPrerrequisito(entry),
                evaluable,
                cumple: evaluable && (ctx.clasesLanzadoras ?? []).some((clase) => lanzaSuNivelMaximoComo(clase, pedido)),
                razonUnknown: 'Prerrequisito lanzar_nivel_maximo con formato no reconocido',
            };
        });
    }
    // Preparar los conjuros o lanzarlos espontáneamente, con una clase que ya los lance (Cogitación alacre, Metamagia
    // rápida; El mago completo, págs. 37 y 46; API 1.85.0).
    if (keyNorm === 'forma_de_lanzar') {
        return entries.map((entry) => {
            const forma = normalizarTexto(`${pick(entry, ['Forma', 'forma']) ?? ''}`);
            const tipo = tipoDeLanzadorPedido(entry);
            const evaluable = ['preparada', 'espontanea'].includes(forma) && tipo.evaluable;
            return {
                grupoOpcional: grupoOpcionalPrerrequisito(entry),
                evaluable,
                cumple: evaluable && (ctx.clasesLanzadoras ?? []).some((clase) => clase.lanzaConjuros === true
                    && !!clase.espontanea === (forma === 'espontanea')
                    && esDelTipoDeLanzador(clase, tipo.pedido)),
                razonUnknown: 'Prerrequisito forma_de_lanzar con formato no reconocido',
            };
        });
    }
    // Un conjuro concreto como aptitud sortílega (Intensificar la oscuridad; API 1.85.0).
    if (keyNorm === 'sortilega_conjuro') {
        return entries.map((entry) => buildEvaluacionPorId(entry, ['Id_conjuro', 'id_conjuro'],
            (id) => !!ctx.conjurosSortilegos?.has(id), 'Prerrequisito sortilega_conjuro con formato no reconocido'));
    }
    // Una deidad tutelar, cualquiera (Creyente auténtico; API 1.85.0).
    if (keyNorm === 'deidad_patrona')
        return entries.map((entry) => evaluarDeidadPatrona(entry, ctx.deidad));
    // Un rasgo racial concreto (el sigilo de poder que mejora cada sigilo mejorado; API 1.86.0).
    if (keyNorm === 'racial') {
        return entries.map((entry) => buildEvaluacionPorId(entry, ['Id_racial', 'id_racial'],
            (id) => (ctx.raciales ?? []).some((racial) => toInt(racial.id) === id), 'Prerrequisito racial con formato no reconocido'));
    }
    // Ser licántropo, de la clase que sea (Conjurar en forma de licántropo; API 1.86.0).
    if (keyNorm === 'licantropo')
        return entries.map((entry) => buildEvaluacionSiNo(entry, ctx.esLicantropo === true));
    // El género, como en las clases (Ezhrán), y una cifra o un rasgo suelto de la ficha (hablar cuatro idiomas; API 1.87.0).
    if (keyNorm === 'genero') {
        return entries.map((entry) => ({ grupoOpcional: grupoOpcionalPrerrequisito(entry),
            ...compararGenero(primerTexto(entry, ['Genero_nombre', 'genero_nombre']), ctx.genero) }));
    }
    if (keyNorm === 'ficha') {
        return entries.map((entry) => ({ grupoOpcional: grupoOpcionalPrerrequisito(entry),
            ...compararConLaFicha(entry, ctx.rasgosDeFicha, idExtraSeleccionado) }));
    }
    if (keyNorm === 'conjuros_escuela')
        return entries.map((entry) => buildEvaluacionConjuroEscuela(entry, ctx));
    if (keyNorm === 'lanz_espontaneo')
        return entries.map((entry) => buildEvaluacionLanzEspontaneo(entry, ctx));
    if (keyNorm === 'poder_lanzar_conjuro')
        return entries.map((entry) => buildEvaluacionPoderLanzar(entry, ctx));
    if (keyNorm === 'subtipo')
        return entries.map((entry) => ({ grupoOpcional: grupoOpcionalPrerrequisito(entry), ...compararSubtipo(entry, ctx.identidad.subtipos, false) }));
    if (keyNorm === 'limite_tipo_dote')
        return entries.map((entry) => buildEvaluacionLimiteTipoDote(entry, ctx, idDote));
    if (keyNorm === 'nivel')
        return entries.map((entry) => buildEvaluacionNumeroMinimo(entry, toNumber(ctx.nivelTotal), 'Prerrequisito nivel con formato no reconocido'));
    if (keyNorm === 'nivel_max')
        return entries.map((entry) => buildEvaluacionNumeroMaximo(entry, toNumber(ctx.nivelTotal), 'Prerrequisito nivel_max con formato no reconocido'));
    if (keyNorm === 'region')
        return entries.map((entry) => buildEvaluacionRegion(entry, ctx));
    if (keyNorm === 'salvacion_minimo')
        return entries.map((entry) => buildEvaluacionSalvacion(entry, ctx));
    if (keyNorm === 'tamano_maximo')
        return entries.map((entry) => buildEvaluacionTamano(entry, ctx, true));
    if (keyNorm === 'tamano_minimo')
        return entries.map((entry) => buildEvaluacionTamano(entry, ctx, false));
    if (keyNorm === 'tipo_criatura')
        return entries.map((entry) => buildEvaluacionTipoCriatura(entry, ctx));
    if (keyNorm === 'tipo_dote')
        return entries.map((entry) => buildEvaluacionTipoDote(entry, ctx, 'Prerrequisito tipo_dote con formato no reconocido', true));
    if (keyNorm === 'poder_seleccionar_companero')
        return entries.map((entry) => buildEvaluacionSiNo(entry, !!ctx.puedeSeleccionarCompanero));
    if (keyNorm === 'reserva_psionica')
        return entries.map((entry) => buildEvaluacionNumeroMinimo(entry, toNumber(ctx.reservaPsionica), 'Prerrequisito reserva_psionica con formato no reconocido'));
    // Las dotes de monstruo: el mínimo de cada una contra lo de la criatura (`DoteEvaluacionContexto`, sin él, 0).
    const DE_MONSTRUO: Record<string, number | undefined> = {
        armas_naturales: ctx.armasNaturales,
        volar: ctx.velocidadVuelo,
        nadar: ctx.velocidadNado,
        dominios_minimos: ctx.dominios?.length,
        armadura_natural: ctx.armaduraNatural,
        sortilega: ctx.nivelLanzadorSortilegas,
        ataque_especial: ctx.ataquesEspeciales,
        trucos: ctx.trucosConocidos,
        manos_minimas: ctx.manos ?? 2,
    };
    if (Object.prototype.hasOwnProperty.call(DE_MONSTRUO, keyNorm))
        return entries.map((entry) => buildEvaluacionNumeroMinimo(entry, toNumber(DE_MONSTRUO[keyNorm]), `Prerrequisito ${keyNorm} con formato no reconocido`));
    if (keyNorm === 'lanzar_poder_psionico_nivel')
        return entries.map((entry) => buildEvaluacionNumeroMinimo(entry, toNumber(ctx.nivelPoderPsionicoMaximo), 'Prerrequisito lanzar_poder_psionico_nivel con formato no reconocido'));
    if (CLAVES_PRERREQUISITOS_INCARNUM.includes(keyNorm)) {
        const incarnum = ctx.incarnum ?? incarnumParaPrerrequisitos(null);
        return entries.map((entry) => buildEvaluacionSiNo(entry,
            !!cumplePrerrequisitoIncarnum(keyNorm, entry, incarnum, toNumber(ctx.lanzador?.arcano))));
    }
    // Lo que confirma el jugador o el máster (Liderazgo épico, la puntuación de Liderazgo; tanda 8d).
    if (keyNorm === 'narrativo')
        return entries.map(evaluarNarrativo);
    if (keyNorm === 'poder_seleccionar_familiar')
        return entries.map((entry) => buildEvaluacionSiNo(entry, !!ctx.puedeSeleccionarFamiliar));

    return entries.map((entry) => ({
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable: false,
        cumple: false,
        razonUnknown: `Prerrequisito no soportado: ${key}`,
    }));
}

/**
 * Si unas armas naturales cumplen el prerrequisito `armas_naturales` de una dote, con sus grupos «uno de estos»; sin él,
 * sí. Lo usa el compañero animal (Ataque múltiple a 9: la dote, con tres o más armas naturales; si no, su alternativa),
 * con las de su monstruo, como la API (`utils/companero_animal.py`).
 */
export function cumpleArmasNaturalesDeLaDote(dote: Dote | null | undefined, armasNaturales: number): boolean {
    const pedidos = toArray<Record<string, any>>((dote?.Prerrequisitos as Record<string, any> | undefined)?.['armas_naturales']);
    if (pedidos.length < 1)
        return true;
    const motivos = new MotivosPrerrequisitos();
    evaluateFamily('armas_naturales', pedidos, { armasNaturales } as DoteEvaluacionContexto, 0, '', 0)
        .forEach((evaluacion, index) => motivos.registrar({ ...evaluacion, frase: frasePrerrequisito('armas_naturales', pedidos[index]) }));
    motivos.cerrarGrupos();
    return motivos.fail.length < 1 && motivos.unknown.length < 1;
}

/** La familia de los niveles de una clase que saltan los demás prerrequisitos (tanda 8e). */
const CLAVE_ALTERNATIVA_CLASE = 'alternativa_clase';

/**
 * Si tiene los niveles de alguna clase de `alternativa_clase` (`{ Id_clase, Clase, Nivel }`): con ellos, la dote se toma sin
 * los demás prerrequisitos (Precisión asombrosa, explorador 11; reglas épicas, tanda 8e).
 */
export function cumpleAlternativaDeClase(prerrequisitos: Record<string, any> | null | undefined,
    nivelesClase: ReadonlyArray<ClaseConNivel> | null | undefined): boolean {
    const clave = Object.keys(prerrequisitos ?? {}).find((key) => normalizarClavePrerrequisito(key) === CLAVE_ALTERNATIVA_CLASE);
    return !!clave && toArray<Record<string, any>>(prerrequisitos?.[clave])
        .some((pedido) => compararNivelDeClase(pedido, nivelesClase ?? []).cumple);
}

/** La familia de las dotes excluyentes («Exclusiva con»; contenido de los manuales, lote 1). */
const CLAVE_EXCLUSIVA = 'exclusiva';

/** Los ids de las dotes que piden unos prerrequisitos (`dote`, también las alternativas). */
function idsDeDotesPedidas(prerrequisitos: Record<string, any> | null | undefined): number[] {
    return Object.keys(prerrequisitos ?? {})
        .filter((key) => normalizarClavePrerrequisito(key) === 'dote')
        .flatMap((key) => toArray<Record<string, any>>(prerrequisitos?.[key]))
        .map((pedido) => primerIdPositivo(pedido, ['Id_dote_prerrequisito', 'Id_dote', 'Id']))
        .filter((id) => id > 0);
}

/**
 * Las dotes que pide una dote, directa o encadenadamente: las de su `Prerrequisitos.dote` y, con `doteDelCatalogo`, las que
 * piden esas, hasta el final de la cadena (como `cierre_de_prerrequisitos` de la API).
 */
export function dotesPedidasEnCadena(dote: Pick<Dote, 'Prerrequisitos'> | null | undefined,
    doteDelCatalogo?: (id: number) => Pick<Dote, 'Prerrequisitos'> | null | undefined): Set<number> {
    const vistas = new Set<number>();
    const pendientes = idsDeDotesPedidas(dote?.Prerrequisitos);
    while (pendientes.length > 0) {
        const id = pendientes.pop()!;
        if (vistas.has(id))
            continue;
        vistas.add(id);
        pendientes.push(...idsDeDotesPedidas(doteDelCatalogo?.(id)?.Prerrequisitos));
    }
    return vistas;
}

/**
 * Las raíces de un grupo de dotes excluyentes: de `dotes` (las del grupo que tiene el personaje), las que no piden,
 * directa o encadenadamente (`pide`), ninguna otra de `dotes` (como `raices` de la API, `utils/dotes_excluyentes.py`).
 */
export function raicesDelGrupo(dotes: ReadonlySet<number>, pide: (id: number) => ReadonlySet<number>): Set<number> {
    return new Set([...dotes].filter((id) => ![...pide(id)].some((otra) => otra !== id && dotes.has(otra))));
}

/**
 * `exclusiva` («Exclusiva con»): de cada grupo de dotes excluyentes de la dote (`{ Id_grupo, Grupo, Dotes, Frase }`, con
 * **las otras** dotes del grupo) el personaje tiene como mucho una raíz, una dote del grupo que no pide (directa o
 * encadenadamente) otra del grupo que tenga (*Manual planario*, pág. 37; *El mago completo*, pág. 36: con Herencia
 * infernal, Poder infernal y Presencia infernal hay una sola). Se cumple si con esta no hay más de una, o si esta no añade
 * ninguna raíz a las que ya tenía (como la API, que no rechaza lo que ya tenía guardado si no empeora). Las que tiene, de
 * `dotesParaExclusiva` (sin el dato, las de `dotes`); la cadena de las suyas, del catálogo (`doteDelCatalogo`).
 */
function evaluarExclusiva(entries: Record<string, any>[], dote: Dote, ctx: DoteEvaluacionContexto): EvaluacionItem[] {
    const idDote = toInt(dote?.Id);
    const tiene = new Set((ctx.dotesParaExclusiva ?? (ctx.dotes ?? []).filter((d) => d.porEquivalencia !== true).map((d) => toInt(d.id)))
        .filter((id) => id > 0 && id !== idDote));
    const cadenas = new Map<number, Set<number>>();
    const pide = (id: number): Set<number> => {
        if (!cadenas.has(id))
            cadenas.set(id, dotesPedidasEnCadena(id === idDote ? dote : ctx.doteDelCatalogo?.(id), ctx.doteDelCatalogo));
        return cadenas.get(id)!;
    };
    return entries.map((entry) => {
        const suyas = new Set(toArray<Record<string, any>>(entry?.['Dotes'])
            .map((otra) => primerIdPositivo(otra, ['Id_dote', 'Id']))
            .filter((otra) => tiene.has(otra)));
        const antes = raicesDelGrupo(suyas, pide);
        const despues = raicesDelGrupo(new Set([...suyas, idDote]), pide);
        return {
            grupoOpcional: grupoOpcionalPrerrequisito(entry),
            evaluable: true,
            cumple: despues.size <= 1 || [...despues].every((raiz) => antes.has(raiz)),
            razonUnknown: '',
        };
    });
}

export function evaluarElegibilidadDote(input: DoteEvaluacionInput): DoteEvaluacionResultado {
    const dote = input?.dote;
    const ctx = input?.contexto;
    if (!dote || !ctx) {
        return {
            estado: 'blocked_unknown',
            razones: ['No se pudo evaluar la dote seleccionada'],
            advertencias: [],
        };
    }

    const motivos = new MotivosPrerrequisitos();
    const advertencias: string[] = [];
    const prerrequisitos = (dote?.Prerrequisitos ?? {}) as Record<string, any>;
    const idExtraSeleccionado = extraComparable(input?.idExtraSeleccionado);
    const extraSeleccionado = `${input?.extraSeleccionado ?? ''}`.trim();
    const idAlineamiento = getAlineamientoBasicoIdPorNombre(ctx.alineamiento);

    // Con los niveles de una clase que la dejan tomar sin los demás prerrequisitos (Precisión asombrosa, «o ser explorador
    // de 11.º nivel»; tanda 8e), se puede elegir; si no, se miran los demás como siempre. Las dotes excluyentes se miran
    // siempre: no son un prerrequisito que salte la alternativa, la API las comprueba al guardar la ficha.
    const soloExclusiva = cumpleAlternativaDeClase(prerrequisitos, ctx.nivelesClase);

    Object.keys(prerrequisitos).forEach((key) => {
        const entries = toArray<Record<string, any>>(prerrequisitos[key]);
        const clave = normalizarClavePrerrequisito(key);
        if (entries.length < 1 || clave === CLAVE_ALTERNATIVA_CLASE || (soloExclusiva && clave !== CLAVE_EXCLUSIVA))
            return;

        const evaluaciones = clave === CLAVE_EXCLUSIVA ? evaluarExclusiva(entries, dote, ctx) : evaluateFamily(
            key,
            entries,
            ctx,
            idExtraSeleccionado,
            extraSeleccionado,
            idAlineamiento,
            input?.extraArmaNatural === true,
            toNumber(dote.Id)
        );
        evaluaciones.forEach((evaluacion, index) => {
            motivos.registrar({ ...evaluacion, frase: frasePrerrequisito(key, entries[index]) });
        });
    });

    // Las dotes de un tipo psiónico piden ser psiónico, aunque la dote no lo diga (*Manual de psiónica expandido*, págs. 39-40).
    if (!soloExclusiva && (dote.Tipos ?? []).some((tipo) => tipo.Requiere_psionico))
        motivos.registrar({ grupoOpcional: 0, evaluable: true, cumple: ctx.esPsionico === true, razonUnknown: '', frase: FRASE_SER_PSIONICO });

    motivos.cerrarGrupos();
    advertencias.push(...textosUnicos(motivos.avisos));
    const failDedupe = textosUnicos(motivos.fail);
    const unknownDedupe = textosUnicos(motivos.unknown);

    if (unknownDedupe.length > 0) {
        return {
            estado: 'blocked_unknown',
            razones: unknownDedupe,
            advertencias,
        };
    }

    if (failDedupe.length > 0) {
        return {
            estado: 'blocked_failed',
            razones: failDedupe,
            advertencias,
        };
    }

    return {
        estado: 'eligible',
        razones: [],
        advertencias,
    };
}

// --- La dote épica como regla (reglas épicas, tanda 2; la API, `utils/dotes_epicas.py`) ------------------------------

/** Por qué no se elige una dote de un tipo `Solo_epica` en un hueco que no es de un nivel épico. */
export const MOTIVO_DOTE_EPICA = 'Dote épica: solo en un hueco de dote ganado con un nivel épico (Guía del DM, pág. 209)';

/** Si la dote es de un tipo `Solo_epica` (la «Épica»): solo va en un hueco de dote ganado con un nivel épico. */
export function esDoteSoloEpica(dote: Pick<Dote, 'Tipos'> | null | undefined): boolean {
    return (dote?.Tipos ?? []).some((tipo) => tipo?.Solo_epica === true);
}

type RazaDotesEpicas = Pick<Raza, 'Dotes_epicas_sin_nivel_epico' | 'Dotes_epicas_desde_categoria' | 'Categorias_edad'
    | 'Pasos_edad' | 'Paso_edad' | 'Categoria_edad'>;

/** El orden de la categoría de edad del personaje en su raza (la de la raza resuelta a su edad o la de su paso). */
function ordenDeSuCategoria(raza: RazaDotesEpicas, idPasoEdad: number | null | undefined): number | null {
    const categorias = raza.Categorias_edad ?? [];
    const ordenDe = (idCategoria: number) => categorias.find((c) => toInt(c?.Categoria?.Id) === idCategoria)?.Orden;
    const paso = raza.Paso_edad ?? (raza.Pasos_edad ?? []).find((p) => toInt(p?.Id) === toInt(idPasoEdad)) ?? null;
    const idCategoria = toInt(raza.Categoria_edad?.Categoria?.Id ?? paso?.Categoria?.Id);
    const orden = (idCategoria > 0 ? ordenDe(idCategoria) : undefined) ?? raza.Categoria_edad?.Orden ?? paso?.Orden;
    return orden === undefined || orden === null ? null : toInt(orden);
}

/**
 * Si su raza (o su raza base) le deja tomar las dotes épicas en cualquier hueco de dote: siempre
 * (`Dotes_epicas_sin_nivel_epico`: los dragones de fuerza y prismático, MNE, pág. 184) o desde una categoría de edad que
 * ya alcanza (`Dotes_epicas_desde_categoria`: los dragones desde «Viejo», Draconomicón, pág. 66).
 */
export function razaTomaDotesEpicasSinNivelEpico(idPasoEdad: number | null | undefined,
    ...razas: Array<RazaDotesEpicas | null | undefined>): boolean {
    return razas.some((raza) => {
        if (!raza)
            return false;
        if (raza.Dotes_epicas_sin_nivel_epico === true)
            return true;
        const desde = toInt(raza.Dotes_epicas_desde_categoria?.Id);
        if (desde <= 0)
            return false;
        const ordenDesde = (raza.Categorias_edad ?? []).find((c) => toInt(c?.Categoria?.Id) === desde)?.Orden;
        const actual = ordenDeSuCategoria(raza, idPasoEdad);
        return ordenDesde !== undefined && ordenDesde !== null && actual !== null && actual >= toInt(ordenDesde);
    });
}

/**
 * Por qué la dote no se puede elegir en ese hueco (`MOTIVO_DOTE_EPICA`), o `null`: una dote de un tipo `Solo_epica` solo
 * en un hueco de un nivel épico (`huecoEpico`: la dote de cada tres niveles que se gana con un nivel de clase épico) o
 * con la raza que se lo salta (`razaExenta`). Las dotes adicionales épicas de las clases son de la tanda 3.
 */
export function motivoDoteEpicaFueraDeHueco(dote: Pick<Dote, 'Tipos'> | null | undefined, huecoEpico: boolean,
    razaExenta: boolean): string | null {
    return esDoteSoloEpica(dote) && !huecoEpico && !razaExenta ? MOTIVO_DOTE_EPICA : null;
}
