import { ClaseLanzadoraParaExtras, esDelTipoDeLanzador } from './dote-extras-de-criatura';
import { existeCoincidenciaClaveEntidad, ClaveEntidadPrerrequisito, IdentidadPrerrequisitos } from './identidad-prerrequisitos';
import { normalizarTexto, primerIdPositivo, primerTexto, toInt, toNumber } from './normalizacion';
import { avisoSinComprobar, frasePrerrequisito, grupoOpcionalPrerrequisito } from './prerrequisito-frase';
import { compararConLaFicha, RasgosDeLaFicha } from './prerrequisitos-de-ficha';
import type { EvaluacionPrerrequisito, HabilidadParaPrerrequisitos } from './prerrequisitos-evaluacion';

/*
 * Las familias de prerrequisitos que comparten las clases y las dotes (`docs/publica/endpoints/catalogos.md`, «Los requisitos que
 * comparten las clases y las dotes»; API 1.107.0): cada una se comprueba aquí, una sola vez, y la usan `dote-elegibilidad.ts` y
 * `clase-elegibilidad.ts`. La API, en `utils/prerrequisitos_del_personaje.py`. Una familia nueva es una entrada de `FAMILIAS`.
 */

export type EvaluacionItem = Omit<EvaluacionPrerrequisito, 'frase'>;

/** Un compañero animal suyo: su tamaño (`GET /tamanos`) y si nada, para `poder_seleccionar_companero` con `Condicion`. */
export interface CompaneroParaPrerrequisitos {
    idTamano: number;
    nada: boolean;
}

/** Un tipo de una dote suya. `vez` distingue cada dote que tiene: la que es de dos tipos cuenta una vez. */
export interface TipoDeDoteDelPersonaje {
    id: number | null;
    nombre: string;
    idDote?: number;
    vez?: number;
}

/** Lo del personaje que miran las familias compartidas; lo que falte, no lo tiene. */
export interface ContextoPrerrequisitosCompartidos {
    identidad: IdentidadPrerrequisitos;
    plantillas?: ClaveEntidadPrerrequisito[];
    tiposDote?: TipoDeDoteDelPersonaje[];
    region?: { id: number | null; nombre: string; };
    catalogoRegiones?: Array<{ id: number | null; nombre: string; }>;
    lanzador?: { arcano: number; divino: number; psionico: number; };
    /** Las clases con las que lanza conjuros, para `forma_de_lanzar` y `lanzar_nivel_maximo`. Sin el dato, ninguna. */
    clasesLanzadoras?: ReadonlyArray<Pick<ClaseLanzadoraParaExtras, 'arcana' | 'divina' | 'lanzaSuNivelMaximo' | 'espontanea' | 'lanzaConjuros'>>;
    /** Los conjuros que tiene como aptitud sortílega (`conjurosDeSortilegas`), para `sortilega_conjuro`. */
    conjurosSortilegos?: ReadonlySet<number>;
    /** Las cifras y los rasgos sueltos que miran los prerrequisitos `ficha`. */
    rasgosDeFicha?: RasgosDeLaFicha;
    habilidades?: HabilidadParaPrerrequisitos[];
    /** Si puede adquirir un compañero animal. */
    puedeSeleccionarCompanero?: boolean;
    /** Los que ya tiene. */
    companeros?: readonly CompaneroParaPrerrequisitos[];
    tamanoId?: number | null;
}

function numeroDe(entry: Record<string, any>, ...claves: string[]): number {
    const clave = claves.find((c) => Object.prototype.hasOwnProperty.call(entry, c));
    return toNumber(clave ? entry[clave] : undefined);
}

/** Un prerrequisito que se tiene o no se tiene, sin nada que leer en su fila (`licantropo`, `poder_seleccionar_familiar`…). */
export function evaluarSiNo(entry: Record<string, any>, cumple: boolean): EvaluacionItem {
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), evaluable: true, cumple, razonUnknown: '' };
}

/** Un prerrequisito que pide algo concreto por su id, sin nombre que valga en su lugar (`racial`, `sortilega_conjuro`). */
export function evaluarPorId(entry: Record<string, any>, keys: string[], loTiene: (id: number) => boolean, razonUnknown: string): EvaluacionItem {
    const id = primerIdPositivo(entry, keys);
    return { grupoOpcional: grupoOpcionalPrerrequisito(entry), evaluable: id > 0, cumple: id > 0 && loTiene(id), razonUnknown };
}

/** El `Tipo` de `lanzar_nivel_maximo` y `forma_de_lanzar`: arcano, divino o, sin él, cualquiera (`null`). */
export function tipoDeLanzadorPedido(entry: Record<string, any>): { pedido: 'arcano' | 'divino' | null; evaluable: boolean; } {
    const tipo = normalizarTexto(`${entry?.['Tipo'] ?? entry?.['tipo'] ?? 'cualquiera'}`);
    const pedido = tipo === 'arcano' || tipo === 'divino' ? tipo : null;
    return { pedido, evaluable: pedido !== null || tipo === 'cualquiera' };
}

/**
 * `tipo_dote`: si tiene `Cantidad` dotes de ese tipo o, con `Id_tipo_dote2`, de uno de los dos, sumadas (Metamagia mejorada pide
 * cuatro metamágicas; el maestro del saber, tres metamágicas o de creación de objetos); 1 sin el dato. El tipo 0,
 * «Cualquiera», cuenta todas. `limite_tipo_dote` pregunta por una (`cantidad`).
 */
export function evaluarTipoDote(entry: Record<string, any>, tiposDote: readonly TipoDeDoteDelPersonaje[] | undefined, cantidad?: number,
    razonUnknown = 'Prerrequisito tipo_dote con formato no reconocido'): EvaluacionItem {
    const pedidos = [
        { id: primerIdPositivo(entry, ['Id_tipo_dote', 'Id_tipo', 'id_tipo', 'IdTipo', 'idTipo', 'Id', 'id', 'i']),
            nombre: normalizarTexto(primerTexto(entry, ['Tipo', 'tipo', 'Tipo_dote', 'tipo_dote', 'Nombre', 'nombre'])) },
        { id: primerIdPositivo(entry, ['Id_tipo_dote2']), nombre: normalizarTexto(primerTexto(entry, ['Tipo_dote2'])) },
    ].filter((tipo) => tipo.id > 0 || tipo.nombre.length > 0);
    const cualquiera = entry?.['Id_tipo_dote'] !== undefined && entry['Id_tipo_dote'] !== null && toNumber(entry['Id_tipo_dote'], -1) === 0;
    const suyas = new Set((tiposDote ?? [])
        .map((tipo, i) => ({ tipo, vez: tipo.vez ?? -1 - i }))
        .filter(({ tipo }) => cualquiera || pedidos.some((pedido) => (pedido.id > 0 && toNumber(tipo.id) === pedido.id)
            || (pedido.nombre.length > 0 && normalizarTexto(tipo.nombre) === pedido.nombre)))
        .map(({ vez }) => vez));
    const evaluable = cualquiera || pedidos.length > 0;
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple: evaluable && suyas.size >= (cantidad ?? Math.max(1, toInt(entry?.['Cantidad'] ?? entry?.['cantidad'], 1))),
        razonUnknown,
    };
}

/**
 * `plantilla` (dotes, clases y plantillas: el demiliche, un liche): si tiene la pedida, por su id o su nombre. Sin el `razonUnknown`:
 * cada evaluador pone el suyo.
 */
export function compararPlantilla(pedido: Record<string, any>, plantillas: ClaveEntidadPrerrequisito[]): { evaluable: boolean; cumple: boolean; } {
    const id = primerIdPositivo(pedido, ['Id_plantilla', 'id_plantilla']);
    const nombre = primerTexto(pedido, ['Plantilla', 'plantilla']);
    const evaluable = id > 0 || normalizarTexto(nombre).length > 0;
    return { evaluable, cumple: evaluable && existeCoincidenciaClaveEntidad(plantillas, id, nombre) };
}

/** `plantilla`: tenerla y, si lo pide, ser de ese subtipo (Herencia humana: el humano semidragón). */
function evaluarPlantilla(entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos): EvaluacionItem {
    const { evaluable, cumple } = compararPlantilla(entry, ctx.plantillas ?? []);
    const idSubtipo = primerIdPositivo(entry, ['Id_subtipo', 'id_subtipo']);
    const nombreSubtipo = primerTexto(entry, ['Subtipo', 'subtipo']);
    const pideSubtipo = idSubtipo > 0 || normalizarTexto(nombreSubtipo).length > 0;
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple: cumple
            && (!pideSubtipo || existeCoincidenciaClaveEntidad(ctx.identidad.subtipos, idSubtipo, nombreSubtipo)),
        razonUnknown: 'Prerrequisito de plantilla con formato no reconocido',
    };
}

/** `region`: la suya y, con `Id_raza`, siendo además de esa raza («elfo de Aglarond»). */
function evaluarRegion(entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos): EvaluacionItem {
    const nombreDelCatalogo = (id: number) => id > 0
        ? normalizarTexto((ctx.catalogoRegiones ?? []).find((item) => toNumber(item.id) === id)?.nombre ?? '') : '';
    const idPedido = primerIdPositivo(entry, ['Id_region', 'id_region', 'IdRegion', 'idRegion', 'Id', 'id', 'i']);
    const pedido = normalizarTexto(primerTexto(entry, ['Region', 'region', 'Nombre', 'nombre'])) || nombreDelCatalogo(idPedido);
    const crudo = ctx.region?.id as unknown;
    const suId = toNumber(crudo);
    const conId = crudo !== null && crudo !== undefined && `${crudo}`.trim().length > 0 && Number.isFinite(Number(crudo));
    const suya = normalizarTexto(ctx.region?.nombre ?? '') || nombreDelCatalogo(suId);
    const evaluable = (idPedido > 0 || pedido.length > 0) && (conId || suya.length > 0);
    const esLaSuya = (idPedido > 0 && conId && suId === idPedido) || (pedido.length > 0 && suya === pedido);
    const idRaza = primerIdPositivo(entry, ['Id_raza']);
    return {
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        evaluable,
        cumple: evaluable && esLaSuya
            && (idRaza <= 0 || existeCoincidenciaClaveEntidad(ctx.identidad.razas, idRaza, primerTexto(entry, ['Raza', 'raza']))),
        razonUnknown: 'Prerrequisito region con formato no reconocido',
    };
}

/** `forma_de_lanzar`: preparar los conjuros o lanzarlos espontáneamente, con una clase que ya los lance (Metamagia rápida). */
function evaluarFormaDeLanzar(entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos): EvaluacionItem {
    const forma = normalizarTexto(`${entry?.['Forma'] ?? entry?.['forma'] ?? ''}`);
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
}

/**
 * `poder_seleccionar_companero`: poder adquirir un compañero animal o, con `Condicion`, tener uno que la cumpla: `montable`, más
 * grande que el personaje (el jinete escolta), o `acuatico`, que nade (el guardián de las olas). Si lo puede adquirir y aún no lo
 * ha elegido, no se sabe y va con su aviso.
 */
function evaluarCompanero(entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos): EvaluacionItem {
    const condicion = normalizarTexto(`${entry?.['Condicion'] ?? ''}`);
    if (condicion.length < 1)
        return evaluarSiNo(entry, !!ctx.puedeSeleccionarCompanero);
    const CONDICIONES: Record<string, (companero: CompaneroParaPrerrequisitos) => boolean> = {
        montable: (c) => c.idTamano > 0 && toInt(ctx.tamanoId) > 0 && c.idTamano > toInt(ctx.tamanoId),
        acuatico: (c) => c.nada,
    };
    const laCumple = Object.prototype.hasOwnProperty.call(CONDICIONES, condicion) ? CONDICIONES[condicion] : null;
    if (!laCumple)
        return { ...evaluarSiNo(entry, false), evaluable: false, razonUnknown: 'Prerrequisito poder_seleccionar_companero con formato no reconocido' };
    if ((ctx.companeros ?? []).some(laCumple))
        return evaluarSiNo(entry, true);
    return ctx.puedeSeleccionarCompanero
        ? { ...evaluarSiNo(entry, true), aviso: avisoSinComprobar(frasePrerrequisito('poder_seleccionar_companero', entry)) }
        : evaluarSiNo(entry, false);
}

type Evaluador = (entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos, idExtra: number) => EvaluacionItem;

const FAMILIAS: Readonly<Record<string, Evaluador>> = {
    tipo_dote: (entry, ctx) => evaluarTipoDote(entry, ctx.tiposDote),
    forma_de_lanzar: evaluarFormaDeLanzar,
    region: evaluarRegion,
    // Un conjuro concreto como aptitud sortílega (Intensificar la oscuridad, el doblegamentes).
    sortilega_conjuro: (entry, ctx) => evaluarPorId(entry, ['Id_conjuro', 'id_conjuro'],
        (id) => !!ctx.conjurosSortilegos?.has(id), 'Prerrequisito sortilega_conjuro con formato no reconocido'),
    plantilla: evaluarPlantilla,
    ficha: (entry, ctx, idExtra) => ({
        grupoOpcional: grupoOpcionalPrerrequisito(entry),
        ...compararConLaFicha(entry, { ...ctx.rasgosDeFicha, habilidades: ctx.habilidades }, idExtra),
    }),
    lanzador_psionico: (entry, ctx) => {
        const nivel = numeroDe(entry, 'Nivel', 'nivel', 'Cantidad', 'cantidad');
        return {
            grupoOpcional: grupoOpcionalPrerrequisito(entry),
            evaluable: nivel > 0,
            cumple: nivel > 0 && toNumber(ctx.lanzador?.psionico) >= nivel,
            razonUnknown: 'Prerrequisito lanzador_psionico con formato no reconocido',
        };
    },
    poder_seleccionar_companero: evaluarCompanero,
};

/** Las claves de `Prerrequisitos` que comparten las clases y las dotes. */
export const CLAVES_PRERREQUISITOS_COMPARTIDOS: readonly string[] = Object.keys(FAMILIAS);

/** Un elemento de una familia compartida contra el personaje; `idExtra`, el que se elige para la dote que lo pide. */
export function evaluarPrerrequisitoCompartido(clave: string, entry: Record<string, any>, ctx: ContextoPrerrequisitosCompartidos, idExtra = 0): EvaluacionItem {
    return FAMILIAS[clave](entry, ctx, idExtra);
}
