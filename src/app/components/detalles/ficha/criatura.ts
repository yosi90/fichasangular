import { CARACTERISTICAS, Caracteristica } from 'src/app/interfaces/caracteristica';
import { vecesDeLaDote } from 'src/app/services/utils/dote-mapper';
import { Comodin } from 'src/app/interfaces/comodin';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { Movimientos } from 'src/app/interfaces/movimientos';
import { formatoNumero, textoConSigno } from 'src/app/services/utils/equipo-texto';
import { NOMBRES_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { minusculaInicial } from 'src/app/services/utils/formato-registros';
import { resolverExtraHabilidadVisible } from 'src/app/services/utils/habilidad-extra-visible';
import { toNumber } from 'src/app/services/utils/normalizacion';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { nombreDoteConExtra, textoVisible, tieneNumeroVisible, tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { DatoFicha, DatoFranja, datosVisibles } from './ficha';

/**
 * Lo que enseñan igual las fichas de criaturas y de lo que las cambia (monstruo, plantilla, subtipo, raza): las dotes,
 * las aptitudes sortílegas y el movimiento, ya listos para pintar con las piezas de la ficha.
 */

/** Una dote con su extra («Soltura con un arma (espada larga)») y el contexto con el que se abre su detalle. */
export interface DoteFicha {
    contexto: DoteContextual;
    nombre: string;
}

/**
 * Las dotes con nombre visible, en su orden; la que un monstruo tiene más de una vez, con sus veces, como en su bloque
 * («Dureza (2)»; `Contexto.Veces`, tanda 8o).
 */
export function dotesVisibles(dotes: DoteContextual[] | null | undefined): DoteFicha[] {
    return (dotes ?? [])
        .map((contexto) => ({ contexto, nombre: nombreDoteConExtra(contexto) }))
        .filter((dote) => tieneTextoVisible(dote.nombre))
        .map((dote) => vecesDeLaDote(dote.contexto) > 1 ? { ...dote, nombre: `${dote.nombre} (${vecesDeLaDote(dote.contexto)})` } : dote);
}

/** Una aptitud sortílega: el conjuro (abre su detalle) y «NL 5 · 3/día». */
export interface SortilegaFicha {
    id: number;
    nombre: string;
    detalle: string;
}

/** Lo que leen de una aptitud sortílega de monstruo, plantilla o subtipo. */
interface SortilegaCriatura {
    Conjuro: { Id: number; Nombre: string; };
    /** Un número o, la de un rasgo racial, un texto («igual a sus niveles de clase»). */
    Nivel_lanzador: number | string;
    Usos_diarios: string;
    /** Las de un personaje: el nivel de lanzador y la CD, ya calculados por la API. */
    Nivel_lanzador_total?: number | null;
    Cd?: number | null;
    /** Los DG que hacen falta para tenerla (las de una plantilla). */
    Dg?: number | null;
}

/** Los DG desde los que se tiene una aptitud de una plantilla («desde 13 DG»), o vacío si no pide ninguno. */
export function textoDesdeDg(dg: unknown): string {
    return tieneNumeroVisible(dg) ? `desde ${Number(dg)} DG` : '';
}

/**
 * El nivel de lanzador de una aptitud sortílega para ir tras «Nivel de lanzador»: la cifra («5») o, si es un texto (el de
 * los poderes de un rasgo del gith), en minúscula («igual a sus niveles de clase»).
 */
export function nivelLanzadorEnFrase(valor: unknown): string {
    const texto = `${valor ?? ''}`.trim();
    if (texto.length < 1 || Number.isFinite(Number(texto)))
        return `${toNumber(valor)}`;
    return minusculaInicial(texto);
}

/**
 * El nivel de lanzador de una aptitud sortílega en su celda de una tabla (la de una raza): la cifra, el texto tal cual o
 * «—» si no tiene uno fijo (0 o vacío; `tieneNumeroVisible`).
 */
export function nivelLanzadorEnCelda(valor: unknown): string {
    return tieneNivelLanzadorFijo(valor) ? `${valor}`.trim() : '—';
}

/**
 * Si una aptitud sortílega tiene un nivel de lanzador que decir: una cifra mayor que 0 o un texto («igual a sus DG»). El
 * 0 o vacío es que no tiene uno fijo, y ningún detalle lo enseña como «0» (la tabla de la raza pone «—»; las líneas, nada).
 */
export function tieneNivelLanzadorFijo(valor: unknown): boolean {
    const texto = `${valor ?? ''}`.trim();
    return tieneNumeroVisible(texto) || (texto.length > 0 && !Number.isFinite(Number(texto)));
}

/**
 * El nivel de lanzador de una aptitud sortílega en su línea: «NL 5» o «Nivel de lanzador igual a sus niveles de clase»;
 * vacío si no tiene uno fijo ([tieneNivelLanzadorFijo]).
 */
export function textoNivelLanzadorSortilega(valor: unknown): string {
    if (!tieneNivelLanzadorFijo(valor))
        return '';
    const frase = nivelLanzadorEnFrase(valor);
    return Number.isFinite(Number(frase)) ? `NL ${frase}` : `Nivel de lanzador ${frase}`;
}

/** El nivel de lanzador de una aptitud sortílega: el calculado con el personaje o, sin él, el de su dato. */
export function nivelLanzadorDeSortilega(s: Pick<SortilegaCriatura, 'Nivel_lanzador' | 'Nivel_lanzador_total'>): number | string {
    return s.Nivel_lanzador_total ?? s.Nivel_lanzador;
}

/** «Nivel de lanzador 5 · Usos: 3/día»: la línea de una aptitud sortílega en el detalle de lo que la da (un rasgo, una dote). */
export function detalleDeSortilega(sortilega: { Nivel_lanzador: unknown; Usos_diarios: string | null | undefined; }): string {
    return [
        tieneNivelLanzadorFijo(sortilega.Nivel_lanzador) ? `Nivel de lanzador ${nivelLanzadorEnFrase(sortilega.Nivel_lanzador)}` : '',
        tieneTextoVisible(sortilega.Usos_diarios) ? `Usos: ${sortilega.Usos_diarios}` : '',
    ].filter(Boolean).join(' · ');
}

/** «CD 16», o vacío si no la tiene. */
export function textoCdSortilega(cd: number | null | undefined): string {
    return tieneNumeroVisible(cd) ? `CD ${cd}` : '';
}

/** Las aptitudes sortílegas cuyo conjuro tiene nombre, con su nivel de lanzador, su CD, sus usos y los DG que pide. */
export function sortilegasVisibles(sortilegas: SortilegaCriatura[] | null | undefined): SortilegaFicha[] {
    return (sortilegas ?? [])
        .filter((s) => tieneTextoVisible(s?.Conjuro?.Nombre))
        .map((s) => ({
            id: toNumber(s.Conjuro.Id),
            nombre: `${s.Conjuro.Nombre}`.trim(),
            detalle: [textoNivelLanzadorSortilega(nivelLanzadorDeSortilega(s)), textoCdSortilega(s.Cd), textoVisible(s.Usos_diarios), textoDesdeDg(s.Dg)]
                .filter(Boolean).join(' · '),
        }));
}

/** Una habilidad que da una criatura o lo que la cambia: «Saber (arcano)», el bonificador y lo que añade («Varios»). */
export interface HabilidadFicha {
    nombre: string;
    /** «+8», o vacío si no da bonificador (una habilidad que pasa a ser de clase). */
    valor: string;
    nota: string;
}

/** Lo que leen de una habilidad de plantilla, subtipo o raza (la cantidad la da quien llama). */
interface HabilidadCriatura {
    Habilidad: string;
    Extra?: string | null;
    Extra_comodin?: Comodin | null;
    Varios?: string | null;
}

/**
 * Las habilidades con nombre, por orden alfabético: el nombre con su extra («Elegir» si está por escoger), la cantidad
 * (`Rangos` o `Cantidad`, según el tipo) con signo y «Varios» como nota. Se pintan con `<app-ficha-habilidades>`. El
 * extra sale de `Extra` y su `Extra_comodin`; si el tipo lo lee de otra forma (la raza, también por su id), lo da
 * `extraVisible`.
 */
export function habilidadesVisibles<T extends HabilidadCriatura>(
    habilidades: T[] | null | undefined,
    cantidad: (habilidad: T) => unknown,
    extraVisible: (habilidad: T) => string = (h) => resolverExtraHabilidadVisible({ extra: h.Extra, extraComodin: h.Extra_comodin }),
): HabilidadFicha[] {
    return (habilidades ?? [])
        .filter((h) => tieneTextoVisible(h?.Habilidad))
        .map((h) => {
            const extra = extraVisible(h);
            const nombre = `${h.Habilidad}`.trim();
            const valor = toNumber(cantidad(h));
            return {
                nombre: tieneTextoVisible(extra) ? `${nombre} (${extra})` : nombre,
                valor: valor !== 0 ? textoConSigno(valor) : '',
                nota: textoVisible(h.Varios),
            };
        })
        .sort((a, b) => compararTexto(a.nombre, b.nombre));
}

/** Una distancia en pies como en el manual («30'», «2,5'»), o `null` si no hay un número mayor que 0. */
export function textoPies(valor: unknown): string | null {
    return tieneNumeroVisible(valor) ? `${formatoNumero(Number(valor))}'` : null;
}

/**
 * Los movimientos como en la franja de una criatura: «40'», «nadar 30'», «volar 80' (buena)». El primero es la velocidad
 * base y el resto, sus otros movimientos. La maniobrabilidad (su nombre, o nada si no se enseña) va con el vuelo.
 */
export function textosMovimiento(movimientos: Movimientos | null | undefined, maniobrabilidad: string | null | undefined): string[] {
    const vuelo = tieneTextoVisible(maniobrabilidad) ? ` (${`${maniobrabilidad}`.trim().toLowerCase()})` : '';
    return [
        { nombre: '', valor: toNumber(movimientos?.Correr) },
        { nombre: 'nadar ', valor: toNumber(movimientos?.Nadar) },
        { nombre: 'volar ', valor: toNumber(movimientos?.Volar), extra: vuelo },
        { nombre: 'trepar ', valor: toNumber(movimientos?.Trepar) },
        { nombre: 'excavar ', valor: toNumber(movimientos?.Excavar) },
    ]
        .filter((movimiento) => movimiento.valor > 0)
        .map((movimiento) => `${movimiento.nombre}${movimiento.valor}'${movimiento.extra ?? ''}`);
}

/**
 * La «Velocidad» de la franja de una criatura (`textosMovimiento`): la base de valor y el resto de movimientos de
 * detalle. Si vuela con una maniobrabilidad que enseñar (`vuelo`), esta va con el vuelo y el dato lleva el botón con sus
 * reglas.
 */
export function datoFranjaVelocidad(
    movimientos: Movimientos | null | undefined,
    vuelo: { maniobrabilidad: string | null | undefined; abrirReglas: (evento: Event) => void; } | null,
): DatoFranja {
    const textos = textosMovimiento(movimientos, vuelo?.maniobrabilidad);
    return {
        etiqueta: 'Velocidad',
        valor: textos[0] ?? null,
        detalle: textos.slice(1).join(', '),
        ayudaBoton: vuelo ? { texto: 'Reglas de maniobrabilidad', alPulsar: vuelo.abrirReglas } : null,
    };
}

/**
 * Los datos de la sección «Movimiento»: cada movimiento que tiene (en pies) y la maniobrabilidad, que la API da a
 * `null` sin vuelo.
 */
export function datosMovimiento(movimientos: Movimientos | null | undefined, maniobrabilidad: string | null | undefined): DatoFicha[] {
    return datosVisibles([
        { etiqueta: 'Correr', valor: textoPies(movimientos?.Correr) },
        { etiqueta: 'Nadar', valor: textoPies(movimientos?.Nadar) },
        { etiqueta: 'Volar', valor: textoPies(movimientos?.Volar) },
        { etiqueta: 'Trepar', valor: textoPies(movimientos?.Trepar) },
        { etiqueta: 'Excavar', valor: textoPies(movimientos?.Excavar) },
        { etiqueta: 'Maniobrabilidad', valor: maniobrabilidad },
    ]);
}

/** Las seis características de lo que cambia a una criatura (plantilla, subtipo): un número por cada una. */
/** Las que falten no se enseñan (la forma animal de un licántropo solo trae las físicas). */
type CaracteristicasCriatura = Partial<Record<Caracteristica, number>>;

function datosCaracteristicas(
    valores: CaracteristicasCriatura | null | undefined,
    valor: (numero: number) => string | number | null,
): DatoFicha[] {
    if (!valores)
        return [];
    return datosVisibles(CARACTERISTICAS.map((clave) => ({
        etiqueta: NOMBRES_CARACTERISTICAS[clave],
        valor: valor(toNumber(valores[clave])),
    })));
}

/** Los modificadores de característica distintos de 0, con signo («Fuerza +8»). */
export function datosModificadoresCaracteristicas(valores: CaracteristicasCriatura | null | undefined): DatoFicha[] {
    return datosCaracteristicas(valores, (numero) => numero !== 0 ? textoConSigno(numero) : null);
}

/** Las características mínimas que pide, las mayores que 0 («Inteligencia 3»). */
export function datosMinimosCaracteristicas(valores: CaracteristicasCriatura | null | undefined): DatoFicha[] {
    return datosCaracteristicas(valores, (numero) => numero > 0 ? numero : null);
}
