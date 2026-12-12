import { Dote } from 'src/app/interfaces/dote';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { compararTexto } from './orden-texto';
import { puedeLanzarNivelConjuro } from './reglas-magia';
import { extraComparable, idNombres, normalizarTexto, primerEntero, sinRepetidos, toArray, toBoolean, toInt } from './normalizacion';

/*
 * Los extras de las dotes de monstruo (contrato: `docs/publica/endpoints/catalogos.md`, «Los extras de las dotes de
 * monstruo»): lo que se elige al adquirir Ataque natural mejorado (una de sus armas naturales), Soltura con una aptitud (uno
 * de sus ataques especiales) y Apresurar o Potenciar aptitud sortílega (una de sus sortílegas, con el nivel de lanzador que
 * pide la dote) es algo que ya tiene la criatura que la adquiere, el personaje o su mascota. Cada extra es un `Id_nombre`:
 * el id que va en `idExtra` (el tipo de arma natural, el racial o el conjuro) y su nombre.
 *
 * Desde la tanda 4 de las reglas épicas, también las dotes que se eligen con una clase lanzadora (`Extra_clase_lanzadora`:
 * Capacidad de conjuros mejorada y Conocimiento de conjuros, Guía del DM, págs. 209-210): una de las clases con las que
 * lanza conjuros del nivel más alto de su tabla (su prerrequisito `lanzar_nivel_maximo`); la que da un espacio de conjuro
 * (`Espacio_conjuro_adicional`) se elige además con su nivel: del más bajo de la clase hasta uno más que el más alto que
 * ya lanza en ella, contando sus otros espacios de esa dote (`nivelMasAltoQueLanza`).
 *
 * Desde la tanda 8g, las que se eligen con uno de los conjuros que lanza (`Extra_conjuro`: Conjuro espontáneo, Magia
 * persistente…) o con uno de sus dominios (`Extra_dominio`: Acceso espontáneo a un dominio), como la clase lanzadora.
 */

/** Una clase con la que lanza conjuros, por sus niveles o por el lanzamiento de su raza (reglas épicas, tanda 4). */
export interface ClaseLanzadoraParaExtras {
    Id: number;
    Nombre: string;
    arcana: boolean;
    divina: boolean;
    /** El nivel de conjuro más alto de su tabla (`nivelConjuroMaximoDeLaTabla`). */
    nivelMaximo: number;
    /** El más bajo (`nivelConjuroMinimoDeLaTabla`): 0, o 1 en el paladín y el explorador. */
    nivelMinimo: number;
    /** Si ya lanza conjuros de ese nivel (con la característica para lanzarlos). */
    lanzaSuNivelMaximo: boolean;
    /** Su característica de lanzamiento (`puntuacionLanzamiento`); `null`, sin ella en el catálogo (no se comprueba). */
    puntuacion?: number | null;
    /** Los niveles de los espacios que ya le dan sus Capacidad de conjuros mejorada en esta clase. */
    espaciosElegidos?: readonly number[];
}

/** Un extra de una clase lanzadora: la clase y, en la dote que da un espacio de conjuro, su nivel. */
export type ExtraDeClaseLanzadora = Id_nombre & { Nivel_espacio_conjuro?: number; };

/** Lo que tiene la criatura que adquiere la dote, para ofrecer sus extras. */
export interface CriaturaParaExtras {
    /** Sus tipos de armas naturales (`tiposDeArmasNaturales`), con el `Id_arma_natural`. */
    armasNaturales: readonly Id_nombre[];
    /** Sus ataques especiales, con el `Id` de su racial. */
    ataquesEspeciales: readonly Id_nombre[];
    /** Sus aptitudes sortílegas, con su conjuro y su nivel de lanzador (un número o un texto, el de un rasgo). */
    sortilegas: readonly { Conjuro?: { Id?: number; Nombre?: string; } | null; Nivel_lanzador?: number | string | null; }[];
    /** Las clases con las que lanza conjuros (una mascota, ninguna). */
    clasesLanzadoras?: readonly ClaseLanzadoraParaExtras[];
    /** Los conjuros que lanza (los que conoce o tiene en su lista; una mascota, ninguno; tanda 8g). */
    conjuros?: readonly Id_nombre[];
    /** Sus dominios (tanda 8g). */
    dominios?: readonly Id_nombre[];
}

type Familia = 'arma_natural' | 'ataque_especial' | 'sortilega' | 'clase_lanzadora' | 'conjuro' | 'dominio';

/**
 * La familia de extra de criatura de la dote, o `null` si no tiene ninguna (no se juntan con las demás). Una dote de arma
 * que admite también un arma natural (Soltura con un arma; F24) no es de criatura: sus armas naturales se ofrecen junto a
 * las del catálogo (`armasNaturalesDeLaDoteDeArma`).
 */
export function familiaDeExtraDeCriatura(dote: Dote | null | undefined): Familia | null {
    const soportados = dote?.Extras_soportados;
    if (toBoolean(soportados?.Extra_arma_natural))
        return toBoolean(soportados?.Extra_arma) ? null : 'arma_natural';
    if (toBoolean(soportados?.Extra_ataque_especial))
        return 'ataque_especial';
    if (toBoolean(soportados?.Extra_sortilega))
        return 'sortilega';
    if (toBoolean(soportados?.Extra_clase_lanzadora))
        return 'clase_lanzadora';
    if (toBoolean(soportados?.Extra_conjuro))
        return 'conjuro';
    if (toBoolean(soportados?.Extra_dominio))
        return 'dominio';
    return null;
}

/**
 * El tipo de lanzador que pide la dote en su `lanzar_nivel_maximo` (el primero que no es «cualquiera»): `arcano`
 * (Conocimiento de conjuros), `divino` o `null` (cualquiera).
 */
export function tipoDeLanzadorQuePide(dote: Dote | null | undefined): 'arcano' | 'divino' | null {
    const tipos = toArray((dote?.Prerrequisitos as Record<string, unknown> | undefined)?.['lanzar_nivel_maximo'])
        .map((fila: any) => normalizarTexto(`${fila?.Tipo ?? fila?.tipo ?? ''}`));
    return tipos.includes('arcano') ? 'arcano' : tipos.includes('divino') ? 'divino' : null;
}

/** Si la clase es del tipo de lanzador (`null`, cualquiera) y ya lanza su nivel más alto (`lanzar_nivel_maximo`). */
export function lanzaSuNivelMaximoComo(clase: Pick<ClaseLanzadoraParaExtras, 'arcana' | 'divina' | 'lanzaSuNivelMaximo'>,
    tipo: 'arcano' | 'divino' | null): boolean {
    return clase.lanzaSuNivelMaximo && (tipo === 'arcano' ? clase.arcana : tipo === 'divino' ? clase.divina : (clase.arcana || clase.divina));
}

/**
 * El nivel más alto que lanza en la clase, contando los espacios de sus Capacidad de conjuros mejorada (C1 de la revisión
 * del máster de la tanda 4; GDM, pág. 209, y MNE, pág. 52): empieza en el más alto de su tabla y, con sus espacios de
 * menor a mayor, sube al de uno que es justo el siguiente si la característica llega (10 + nivel). Un mago con Int 40 y
 * un espacio de nivel 10 lanza el 10.º: la dote siguiente llega al 11.º. Lo mismo que comprueba la API al guardar.
 */
export function nivelMasAltoQueLanza(clase: Pick<ClaseLanzadoraParaExtras, 'nivelMaximo' | 'puntuacion' | 'espaciosElegidos'>): number {
    return [...(clase.espaciosElegidos ?? [])].sort((a, b) => a - b).reduce((escalon, nivel) =>
        nivel === escalon + 1 && puedeLanzarNivelConjuro(clase.puntuacion ?? null, nivel) ? nivel : escalon, clase.nivelMaximo);
}

/**
 * Los extras de una dote de una clase lanzadora: sus clases que cumplen `lanzar_nivel_maximo` (del tipo que pida) y, en la
 * que da un espacio de conjuro, una opción por clase y nivel (del más bajo de la clase a uno más que el más alto que lanza
 * en ella: «Hechicero, espacio de nivel 10»). Por nombre de clase y nivel.
 */
export function extrasDeClaseLanzadora(dote: Dote | null | undefined, clases: readonly ClaseLanzadoraParaExtras[]): ExtraDeClaseLanzadora[] {
    const tipo = tipoDeLanzadorQuePide(dote);
    const validas = sinRepetidos((clases ?? []).filter((clase) => toInt(clase?.Id) > 0 && lanzaSuNivelMaximoComo(clase, tipo)),
        (clase) => `${clase.Id}`)
        .sort((a, b) => compararTexto(a.Nombre, b.Nombre));
    if (dote?.Espacio_conjuro_adicional !== true)
        return validas.map((clase) => ({ Id: clase.Id, Nombre: clase.Nombre }));
    return validas.flatMap((clase) => {
        const desde = Math.max(0, clase.nivelMinimo);
        return Array.from({ length: Math.max(0, nivelMasAltoQueLanza(clase) + 2 - desde) },
            (_valor, i) => ({ Id: clase.Id, Nombre: clase.Nombre, Nivel_espacio_conjuro: desde + i }));
    });
}

/** El nivel de lanzador que pide la dote a su sortílega (su prerrequisito `sortilega`; con varios en grupo, el menor). */
export function nivelLanzadorQuePide(dote: Dote | null | undefined): number {
    const filas = toArray((dote?.Prerrequisitos as Record<string, unknown> | undefined)?.['sortilega'])
        .map((fila: any) => ({ nivel: toInt(fila?.Nivel_lanzador), opcional: toInt(fila?.Opcional) }))
        .filter((fila) => fila.nivel > 0);
    const obligatorios = filas.filter((fila) => fila.opcional === 0).map((fila) => fila.nivel);
    if (obligatorios.length > 0)
        return Math.max(...obligatorios);
    return filas.length > 0 ? Math.min(...filas.map((fila) => fila.nivel)) : 0;
}

/** Las referencias con id y nombre, sin repetir el id (`idNombres` y `sinRepetidos`). */
function extrasConNombre(referencias: readonly unknown[]): Id_nombre[] {
    return sinRepetidos(idNombres(referencias).filter((extra) => extra.Nombre.length > 0), (extra) => `${extra.Id}`);
}

/**
 * Las armas naturales que ofrece una dote de arma que también las admite (Soltura, Especialización o Crítico mejorado con
 * un arma, con el mordisco o las garras: «un arma natural cuenta como un arma», MM, pág. 304; F24), marcadas con
 * `Arma_natural`: su `idExtra` es de `armas_naturales` y se guarda con `extraArmaNatural`. Vacío si no las admite.
 */
export function armasNaturalesDeLaDoteDeArma(dote: Dote | null | undefined, criatura: CriaturaParaExtras):
    Array<Id_nombre & { Arma_natural: true; }> {
    const soportados = dote?.Extras_soportados;
    if (!toBoolean(soportados?.Extra_arma) || !toBoolean(soportados?.Extra_arma_natural))
        return [];
    return extrasConNombre(criatura.armasNaturales).map((arma) => ({ ...arma, Arma_natural: true as const }));
}

/**
 * La clave de un extra por su id y su familia (F24): «n:3», el arma natural 3 (el mordisco); «a:3», el arma 3. Un arma
 * natural y un arma con el mismo id son dos extras distintos: la usan el desplegable del selector de dotes y las
 * repeticiones de una dote con distinto extra.
 */
export function claveDeExtra(id: number, armaNatural: boolean, nivelEspacioConjuro?: number | null): string {
    const nivel = nivelEspacioConjuro === null || nivelEspacioConjuro === undefined ? '' : `:${nivelEspacioConjuro}`;
    return `${armaNatural ? 'n' : 'a'}:${id}${nivel}`;
}

/**
 * El nivel del espacio de conjuro de una dote del personaje (`Contexto.Nivel_espacio_conjuro`: Capacidad de conjuros
 * mejorada; reglas épicas, tanda 4), o `null` si no lo lleva: los espacios ya elegidos en una clase, las repeticiones de
 * la dote y el cuerpo de la dote guardada (`marcaDeEspacioDeConjuro`).
 */
export function nivelEspacioConjuroDe(item: { Contexto?: unknown; } | null | undefined): number | null {
    const nivel = (item?.Contexto as { Nivel_espacio_conjuro?: unknown; } | null | undefined)?.Nivel_espacio_conjuro;
    return typeof nivel === 'number' && Number.isFinite(nivel) && nivel >= 0 ? Math.trunc(nivel) : null;
}

/**
 * `nivelEspacioConjuro` para el cuerpo de una dote guardada que da un espacio de conjuro (`nivelEspacioConjuroDe`); si
 * no, nada.
 */
export function marcaDeEspacioDeConjuro(item: { Contexto?: unknown; } | null | undefined): { nivelEspacioConjuro?: number; } {
    const nivel = nivelEspacioConjuroDe(item);
    return nivel === null ? {} : { nivelEspacioConjuro: nivel };
}

/**
 * `extraArmaNatural: true` para el cuerpo de una dote guardada si su extra es un arma natural (`Contexto.Extra_arma_natural`
 * con un `Id_extra` mayor que 0; F24: Soltura con un arma con su mordisco); si no, nada.
 */
export function marcaDeArmaNatural(item: { Contexto?: { Id_extra?: unknown; Extra_arma_natural?: boolean; } | null; } | null | undefined): { extraArmaNatural?: true; } {
    return item?.Contexto?.Extra_arma_natural === true && extraComparable(item?.Contexto?.Id_extra) > 0 ? { extraArmaNatural: true } : {};
}

/** Los extras de la dote que tiene la criatura (vacío si la dote no tiene extra de criatura). */
export function extrasDeCriaturaDeLaDote(dote: Dote | null | undefined, criatura: CriaturaParaExtras): Id_nombre[] {
    switch (familiaDeExtraDeCriatura(dote)) {
        case 'arma_natural':
            return extrasConNombre(criatura.armasNaturales);
        case 'ataque_especial':
            return extrasConNombre(criatura.ataquesEspeciales);
        case 'sortilega': {
            const pide = nivelLanzadorQuePide(dote);
            return extrasConNombre(criatura.sortilegas
                .filter((s) => (primerEntero(s?.Nivel_lanzador) ?? 0) >= pide)
                .map((s) => s?.Conjuro));
        }
        case 'clase_lanzadora':
            return extrasDeClaseLanzadora(dote, criatura.clasesLanzadoras ?? []);
        case 'conjuro':
            return extrasConNombre(criatura.conjuros ?? []).sort((a, b) => compararTexto(a.Nombre, b.Nombre));
        case 'dominio': {
            // Si la dote pide dominios, se elige uno de ellos (Lanzamiento mejorado basado en el alineamiento: Bien, Caos,
            // Ley o Mal; C4 de la revisión de la 8g).
            const pedidos = dominiosQuePide(dote);
            return extrasConNombre(criatura.dominios ?? [])
                .filter((d) => pedidos.length < 1 || pedidos.includes(toInt(d.Id)))
                .sort((a, b) => compararTexto(a.Nombre, b.Nombre));
        }
        default:
            return [];
    }
}

/** Los dominios de los prerrequisitos de la dote (`Prerrequisitos.dominio`, `dote_prerrequisito_dominio`). */
function dominiosQuePide(dote: Dote | null | undefined): number[] {
    return toArray<{ Id_dominio?: unknown; }>(dote?.Prerrequisitos?.['dominio'])
        .map((p) => toInt(p?.Id_dominio))
        .filter((id) => id > 0);
}

/** Por qué no se puede elegir una dote de extra de criatura sin ninguno que elegir. */
export function motivoSinExtrasDeCriatura(dote: Dote | null | undefined): string {
    switch (familiaDeExtraDeCriatura(dote)) {
        case 'arma_natural':
            return 'No tiene ninguna arma natural a la que aplicarla.';
        case 'ataque_especial':
            return 'No tiene ningún ataque especial al que aplicarla.';
        case 'sortilega': {
            const pide = nivelLanzadorQuePide(dote);
            return pide > 0
                ? `No tiene ninguna aptitud sortílega a nivel de lanzador ${pide} o más.`
                : 'No tiene ninguna aptitud sortílega a la que aplicarla.';
        }
        case 'clase_lanzadora': {
            const tipo = tipoDeLanzadorQuePide(dote);
            return `No lanza conjuros del nivel más alto de ninguna clase${tipo === 'arcano' ? ' de conjuros arcanos' : tipo === 'divino' ? ' de conjuros divinos' : ''}.`;
        }
        case 'conjuro':
            return 'No lanza ningún conjuro al que aplicarla.';
        case 'dominio':
            return dominiosQuePide(dote).length > 0
                ? 'No tiene ninguno de los dominios que pide.'
                : 'No tiene ningún dominio al que aplicarla.';
        default:
            return 'No hay extras válidos disponibles para esta dote';
    }
}
