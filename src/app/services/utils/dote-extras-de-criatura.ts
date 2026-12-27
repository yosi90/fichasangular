import { ClaseConjuroRef } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { ListaLanzamientoRaza } from 'src/app/interfaces/raza';
import { claseValeParaLaLista } from './conjuros-de-lista-de-dotes';
import { nivelesDeClaseDelConjuro, nivelesDeDominioDelConjuro } from './niveles-de-conjuro';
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
 *
 * Desde la tanda 8h (E3 de la revisión de la 8g), el conjuro elegido cumple las restricciones de la dote
 * (`Conjuro_elegido`: su lista, su tipo y su nivel más alto en la lista de una clase de ese tipo; *Conjuro de familiar*,
 * arcano de nivel 8 o menos; *Emanación permanente*, su lista), y la que admite también una aptitud sortílega
 * (`Extra_conjuro` con `Extra_sortilega`: *Conjuro clandestino* y *Magia persistente*) ofrece las dos.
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
    /**
     * La clase de su lanzamiento racial: las listas que su raza lanza además con ella (`Lanzamiento.Listas`; el couatl, la
     * de clérigo y sus dominios), que cuentan con el tipo de la clase (API 1.57.0, tanda 8l).
     */
    listas?: readonly ListaLanzamientoRaza[];
    /**
     * Si prepara de toda su lista (`preparaDeTodaSuLista`: el clérigo, el druida, el paladín, el explorador): con ella lanza
     * los `conjurosLanzables`, y su tipo es el de esos conjuros (C1 de la revisión del máster de la 8o).
     */
    preparaDeTodaSuLista?: boolean;
    /** Si lanza sus conjuros espontáneamente, sin prepararlos (el hechicero, el bardo), para `forma_de_lanzar`. */
    espontanea?: boolean;
    /** Si ya lanza algún conjuro con ella (el paladín de 1.er nivel, no). */
    lanzaConjuros?: boolean;
    /** El nivel de conjuro más alto que lanza con ella; sin él, no se sabe (-1). */
    nivelQueLanza?: number;
    /** Todos los niveles de conjuro que lanza con ella. */
    nivelesQueLanza?: readonly number[];
    /** Sus niveles en la clase, para el `nivel_de_clase` de las dotes de iniciado. */
    nivel?: number;
    /** Los conjuros que sus dotes añaden a la lista de la clase (`conjuros-de-lista-de-dotes.ts`), del tipo de la clase. */
    conjurosDeDotes?: readonly ClaseConjuroRef[];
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
    /**
     * Por conjuro, sus niveles en las listas de clase y de dominio, con el tipo de cada una (`arcano`/`divino`): lo que mira
     * el `Conjuro_elegido` de la dote (tanda 8h). Sin él, un conjuro no cumple una restricción de tipo o de nivel.
     */
    nivelesDeConjuros?: ReadonlyMap<number, readonly NivelDeConjuro[]>;
    /** Por conjuro, si es un poder psiónico y lo que cuesta (`datosDeLosConjuros`; correcciones del máster a la 8h). */
    datosDeConjuros?: ReadonlyMap<number, DatosDelConjuro>;
    /** Sus dominios (tanda 8g). */
    dominios?: readonly Id_nombre[];
    /**
     * Los conjuros que puede lanzar sin haberlos elegido (los de la lista de una clase suya que prepara de toda su lista y de
     * sus dominios, al nivel que lanza), con sus listas y su coste: los ofrece una dote con `Conjuro_elegido` (también la que
     * pide uno que conoce, desde la tanda 8o: los «conoce»). Se calculan solo si hacen falta.
     */
    conjurosLanzables?: () => readonly ConjuroLanzable[];
}

/** Un conjuro del catálogo que puede lanzar (`CriaturaParaExtras.conjurosLanzables`). */
export type ConjuroLanzable = Id_nombre & {
    Nivel_clase?: readonly { Id_clase?: number; Nivel?: number; }[] | null;
    Nivel_dominio?: readonly { Id_dominio?: number; Nivel?: number; }[] | null;
    Psionico?: boolean;
    Coste_material?: number | null;
    Coste_px?: number | null;
};

/** Lo que mira el `Conjuro_elegido` de un conjuro además de sus listas: si es un poder y su coste en po y en PX. */
export interface DatosDelConjuro {
    psionico: boolean;
    costeMaterial: number;
    costePx: number;
}

/** Los `DatosDelConjuro` de los conjuros que lanza, por id. */
export function datosDeLosConjuros(
    conjuros: readonly { Id?: number; Psionico?: boolean; Coste_material?: number | null; Coste_px?: number | null; }[],
): Map<number, DatosDelConjuro> {
    return new Map((conjuros ?? []).filter((c) => toInt(c?.Id) > 0).map((c) => [toInt(c.Id), {
        psionico: c.Psionico === true,
        costeMaterial: Number(c.Coste_material) || 0,
        costePx: Number(c.Coste_px) || 0,
    }]));
}

/** Un nivel de un conjuro en una lista: el de una clase (arcana o divina) o el de un dominio (divino). */
export interface NivelDeConjuro {
    tipo: 'arcano' | 'divino';
    nivel: number;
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
    // Un conjuro o una aptitud sortílega (la pareja de la tanda 8h): se ofrecen las dos en la familia del conjuro.
    if (toBoolean(soportados?.Extra_conjuro) && toBoolean(soportados?.Extra_sortilega))
        return 'conjuro';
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

/** Si la clase es del tipo de lanzador: arcana, divina o, con `null`, cualquiera de las dos. */
export function esDelTipoDeLanzador(clase: Pick<ClaseLanzadoraParaExtras, 'arcana' | 'divina'>, tipo: 'arcano' | 'divino' | null): boolean {
    return tipo === 'arcano' ? clase.arcana : tipo === 'divino' ? clase.divina : (clase.arcana || clase.divina);
}

/** Si la clase es del tipo de lanzador (`null`, cualquiera) y ya lanza su nivel más alto (`lanzar_nivel_maximo`). */
export function lanzaSuNivelMaximoComo(clase: Pick<ClaseLanzadoraParaExtras, 'arcana' | 'divina' | 'lanzaSuNivelMaximo'>,
    tipo: 'arcano' | 'divino' | null): boolean {
    return clase.lanzaSuNivelMaximo && esDelTipoDeLanzador(clase, tipo);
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
 * Si la dote que añade conjuros a la lista de una clase (`Conjuros_de_lista`) se puede tomar con esa: una de las suyas, de su
 * tipo y nivel, y, si la dote pide niveles de esa clase (*Iniciado de Ilmáter*: clérigo 7 o paladín 7), con ellos.
 */
function recibeLosConjurosDeLaDote(lista: NonNullable<Dote['Conjuros_de_lista']>, dote: Dote, clase: ClaseLanzadoraParaExtras): boolean {
    const pedidos = toArray((dote.Prerrequisitos as Record<string, unknown> | undefined)?.['nivel_de_clase'])
        .filter((fila: any) => toInt(fila?.Id_clase) === toInt(clase.Id)).map((fila: any) => toInt(fila?.Nivel));
    return claseValeParaLaLista(lista, { Id: clase.Id, arcana: clase.arcana, divina: clase.divina, nivelQueLanza: clase.nivelQueLanza ?? -1 })
        && (pedidos.length < 1 || clase.nivel === undefined || clase.nivel >= Math.min(...pedidos));
}

/**
 * Los extras de una dote de una clase lanzadora: las que pueden recibir sus conjuros (`Conjuros_de_lista`) o, sin ellos, sus
 * clases que cumplen `lanzar_nivel_maximo` (del tipo que pida) y, en la
 * que da un espacio de conjuro, una opción por clase y nivel (del más bajo de la clase a uno más que el más alto que lanza
 * en ella: «Hechicero, espacio de nivel 10»). Por nombre de clase y nivel.
 */
export function extrasDeClaseLanzadora(dote: Dote | null | undefined, clases: readonly ClaseLanzadoraParaExtras[]): ExtraDeClaseLanzadora[] {
    const tipo = tipoDeLanzadorQuePide(dote);
    const lista = dote?.Conjuros_de_lista ?? null;
    const vale = (clase: ClaseLanzadoraParaExtras) => lista ? recibeLosConjurosDeLaDote(lista, dote!, clase) : lanzaSuNivelMaximoComo(clase, tipo);
    const validas = sinRepetidos((clases ?? []).filter((clase) => toInt(clase?.Id) > 0 && vale(clase)),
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
        case 'conjuro': {
            // La que da su conjuro como aptitud (Marca del dragón aberrante): cualquiera de su lista, lance o no conjuros.
            if (dote?.Conjuro_elegido?.Sin_lanzarlo)
                return extrasConNombre(dote.Conjuro_elegido.Conjuros)
                    .sort((a, b) => compararTexto(a.Nombre, b.Nombre));
            const conjuros = extrasConNombre(criatura.conjuros ?? [])
                .filter((c) => cumpleElConjuroElegido(dote, toInt(c.Id), criatura.nivelesDeConjuros?.get(toInt(c.Id)) ?? null,
                    criatura.datosDeConjuros?.get(toInt(c.Id)) ?? null));
            const sortilegas = toBoolean(dote?.Extras_soportados?.Extra_sortilega)
                ? extrasConNombre(criatura.sortilegas.map((s) => s?.Conjuro))
                    .filter((c) => cumpleElConjuroElegido(dote, toInt(c.Id), null))
                : [];
            return sinRepetidos([...conjuros, ...sortilegas, ...lanzablesQueCumplen(dote, criatura)], (extra) => `${extra.Id}`)
                .sort((a, b) => compararTexto(a.Nombre, b.Nombre));
        }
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

/**
 * Si el conjuro cumple el `Conjuro_elegido` de la dote (tanda 8h, E3; lo mismo que comprueba la API al guardar): no es un
 * poder psiónico (una dote de conjuro no vale para un poder), está en su lista (si la tiene), no pasa del coste que admite
 * (en po y en PX) y, con tipo o nivel máximo, está en la lista de una clase de ese tipo (o de un dominio, si es divino) a un
 * nivel que no lo pasa. `niveles`, los del conjuro (`null`, sin saberlos: no cumple un tipo ni un nivel); `datos`, si es un
 * poder y su coste (`null`, sin saberlos: lo comprueba la API).
 */
export function cumpleElConjuroElegido(
    dote: Dote | null | undefined, idConjuro: number, niveles: readonly NivelDeConjuro[] | null, datos: DatosDelConjuro | null = null,
): boolean {
    if (datos?.psionico)
        return false;
    const elegido = dote?.Conjuro_elegido;
    if (!elegido)
        return true;
    if (elegido.Conjuros.length > 0 && !elegido.Conjuros.some((c) => c.Id === idConjuro))
        return false;
    if (datos && elegido.Coste_material_maximo !== null && datos.costeMaterial > elegido.Coste_material_maximo)
        return false;
    if (datos && elegido.Sin_coste_px && datos.costePx > 0)
        return false;
    if (elegido.Tipo === null && elegido.Nivel_maximo === null)
        return true;
    return (niveles ?? []).some((n) => (elegido.Tipo === null || n.tipo === elegido.Tipo)
        && (elegido.Nivel_maximo === null || n.nivel <= elegido.Nivel_maximo));
}

/**
 * Los conjuros que puede lanzar sin haberlos elegido y que cumplen el `Conjuro_elegido` de la dote. *Conjuro espontáneo*,
 * *Emanación permanente*, *Conjuro clandestino* y *Magia persistente* piden uno «que puedas lanzar»; desde la tanda 8o,
 * también la que pide uno que conoce (`Conocido`: *Conjuro de familiar*), porque un lanzador que prepara de toda su lista
 * «conoce» los conjuros de su lista que puede lanzar (decisión del propietario). Su tipo es el de las clases con las que
 * los lanza, las que preparan de toda su lista (C1 de la revisión del máster de la 8o): lo que el clérigo/hechicero lanza
 * como clérigo es divino aunque esté en la lista del hechicero (MJ, pág. 308), así que no vale para *Conjuro de familiar*,
 * que pide uno arcano. Como la API (`extras_de_monstruo._lo_puede_lanzar`).
 */
function lanzablesQueCumplen(dote: Dote | null | undefined, criatura: CriaturaParaExtras): Id_nombre[] {
    if (!criatura.conjurosLanzables)
        return [];
    const lanzables = criatura.conjurosLanzables();
    if (lanzables.length < 1)
        return [];
    const conLasQueLosLanza = (criatura.clasesLanzadoras ?? []).filter((clase) => clase.preparaDeTodaSuLista === true);
    const niveles = nivelesDeLosConjuros(lanzables, conLasQueLosLanza, criatura.dominios ?? []);
    const datos = datosDeLosConjuros(lanzables);
    return extrasConNombre(lanzables)
        .filter((c) => cumpleElConjuroElegido(dote, toInt(c.Id), niveles.get(toInt(c.Id)) ?? null, datos.get(toInt(c.Id)) ?? null));
}

/**
 * Por conjuro que lanza, sus niveles en las listas de sus clases lanzadoras (arcanas o divinas, `ClaseLanzadoraParaExtras`)
 * y de sus dominios (divinos): el `nivelesDeConjuros` de la criatura (tanda 8h). Una lista de otra clase no cuenta, salvo
 * las que su raza lanza además con la clase de su lanzamiento racial (`listas`), con el tipo de esa clase: el conjuro de
 * clérigo del couatl, que lanza como hechicero, es arcano (tanda 8l, como la API).
 */
export function nivelesDeLosConjuros(
    conjuros: readonly { Id?: number; Nivel_clase?: readonly { Id_clase?: number; Nivel?: number; }[] | null;
        Nivel_dominio?: readonly { Id_dominio?: number; Nivel?: number; }[] | null; }[],
    clases: readonly Pick<ClaseLanzadoraParaExtras, 'Id' | 'arcana' | 'divina' | 'listas' | 'conjurosDeDotes'>[],
    dominios: readonly Id_nombre[],
): Map<number, NivelDeConjuro[]> {
    const tipoDeClase = new Map<number, NivelDeConjuro['tipo'][]>(clases.map((clase) => [toInt(clase.Id),
        [...(clase.arcana ? ['arcano' as const] : []), ...(clase.divina ? ['divino' as const] : [])]]));
    const idsDominio = new Set(dominios.map((dominio) => toInt(dominio.Id)));
    const raciales = clases.flatMap((clase) => (clase.listas ?? []).map((lista) => ({ lista, tipos: tipoDeClase.get(toInt(clase.Id)) ?? [] })));
    const deLasListasRaciales = (tipo: ListaLanzamientoRaza['Tipo'], niveles: { id: number; nivel: number; }[]): NivelDeConjuro[] =>
        raciales.filter(({ lista }) => lista.Tipo === tipo).flatMap(({ lista, tipos }) => niveles
            .filter((n) => toInt(n.id) > 0 && toInt(n.id) === toInt(lista.Id))
            .flatMap((n) => tipos.map((t) => ({ tipo: t, nivel: toInt(n.nivel) }))));
    const resultado = new Map<number, NivelDeConjuro[]>();
    for (const conjuro of conjuros ?? []) {
        const id = toInt(conjuro?.Id);
        if (id <= 0)
            continue;
        const niveles: NivelDeConjuro[] = [
            ...nivelesDeClaseDelConjuro(conjuro).flatMap((n) => (tipoDeClase.get(toInt(n.id)) ?? [])
                .map((tipo) => ({ tipo, nivel: toInt(n.nivel) }))),
            ...nivelesDeDominioDelConjuro(conjuro).filter((n) => idsDominio.has(toInt(n.id)))
                .map((n) => ({ tipo: 'divino' as const, nivel: toInt(n.nivel) })),
            // Los que sus dotes añaden a la lista de una clase, con el tipo de esa clase.
            ...clases.flatMap((clase) => (clase.conjurosDeDotes ?? []).filter((ref) => ref.Id === id)
                .flatMap((ref) => (tipoDeClase.get(toInt(clase.Id)) ?? []).map((tipo) => ({ tipo, nivel: ref.Nivel })))),
            ...deLasListasRaciales('clase', nivelesDeClaseDelConjuro(conjuro)),
            ...deLasListasRaciales('dominio', nivelesDeDominioDelConjuro(conjuro)),
        ];
        resultado.set(id, [...(resultado.get(id) ?? []), ...niveles]);
    }
    return resultado;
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
            if (dote?.Conjuros_de_lista)
                return 'No tiene ninguna clase a cuya lista pueda añadir sus conjuros.';
            const tipo = tipoDeLanzadorQuePide(dote);
            return `No lanza conjuros del nivel más alto de ninguna clase${tipo === 'arcano' ? ' de conjuros arcanos' : tipo === 'divino' ? ' de conjuros divinos' : ''}.`;
        }
        case 'conjuro': {
            const elegido = dote?.Conjuro_elegido;
            if (elegido && elegido.Conjuros.length > 0)
                return 'No conoce ninguno de los conjuros de su lista.';
            const verbo = elegido?.Conocido === true ? 'No conoce' : 'No puede lanzar';
            if (elegido && (elegido.Tipo !== null || elegido.Nivel_maximo !== null))
                return `${verbo} ningún conjuro${elegido.Tipo ? ` ${elegido.Tipo}` : ''}${elegido.Nivel_maximo !== null ? ` de nivel ${elegido.Nivel_maximo} o menos` : ''}.`;
            return 'No lanza ningún conjuro al que aplicarla.';
        }
        case 'dominio':
            return dominiosQuePide(dote).length > 0
                ? 'No tiene ninguno de los dominios que pide.'
                : 'No tiene ningún dominio al que aplicarla.';
        default:
            return 'No hay extras válidos disponibles para esta dote';
    }
}
