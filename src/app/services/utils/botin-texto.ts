import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { ConjuroQueIdentifica, CriaturaDelTesoro, Monedas, ObjetoDelBotin } from 'src/app/interfaces/botin';
import { formatoNumero, nombreConCantidad, textoPrecio, textoTamano } from './equipo-texto';
import { mayusculaInicial } from './formato-registros';
import { redondearCentesimas } from './normalizacion';

export const PERSONAJE_QUE_NO_VE = 'Otro personaje';

const PO_POR_MONEDA: Readonly<Record<keyof Monedas, number>> = { ppt: 10, po: 1, pp: .1, pc: .01 };
const MONEDAS = Object.keys(PO_POR_MONEDA) as (keyof Monedas)[];

export function valorDeMonedas(monedas: Monedas): number {
    return redondearCentesimas(MONEDAS.reduce((total, clave) => total + monedas[clave] * PO_POR_MONEDA[clave], 0));
}

/** «500 po y 300 pp»; vacío sin ninguna. */
export function textoMonedas(monedas: Monedas): string {
    return unirLista(MONEDAS.filter((clave) => monedas[clave] > 0).map((clave) => `${formatoNumero(monedas[clave])} ${clave}`), 'y');
}

/** Lo que se ve de algo del botín: su nombre o, si nadie lo ha identificado, lo que parece; «Varita», «Poción (curar heridas leves) ×2». */
export function nombreDelBotin(objeto: { nombre?: string | null; parece: string | null; cantidad: number; }): string {
    return nombreConCantidad({ nombre: mayusculaInicial(objeto.nombre || objeto.parece || 'Algo'), cantidad: objeto.cantidad });
}

/** De dónde ha salido: el nombre del tesoro o quién lo dejó. */
export function textoDeDonde({ tesoro, loDejo }: Pick<ObjetoDelBotin, 'tesoro' | 'loDejo'>): string {
    return loDejo ? `Lo dejó ${loDejo.nombre}` : tesoro ?? '';
}

export function textoCargas(cargas: number): string {
    return cargas === 1 ? '1 carga' : `${formatoNumero(cargas)} cargas`;
}

/** Lo que solo ve el máster, y lo que ven los demás: «11 cargas · 165 po · Ven «Varita» · La cueva del ogro». */
export function lineaDelMaster(objeto: ObjetoDelBotin, quien: 'Ve' | 'Ven'): string {
    const { valor = null, tamano = null, cargas = null } = objeto.master ?? {};
    return [
        textoTamano(tamano ? { nombre: tamano } : null),
        cargas === null ? '' : textoCargas(cargas),
        valor === null ? '' : textoPrecio(valor),
        objeto.sinIdentificar ? `${quien} «${mayusculaInicial(objeto.parece)}»` : '',
        textoDeDonde(objeto),
    ].filter(Boolean).join(' · ');
}

/** Lo que es de verdad algo maldito. */
export function textoMaldita({ nombre }: { nombre: string; }): string {
    return `En realidad, ${nombre.charAt(0).toLowerCase()}${nombre.slice(1)}. Solo lo ves tú.`;
}

/** Lo que pide un conjuro para identificar algo: «1 hora y 100 po en materiales», «1 acción estándar, con un foco de 1.500 po que no se gasta». */
export function textoComoSeIdentifica({ tiempo, costePo, focoPo }: ConjuroQueIdentifica): string {
    const gasta = [mayusculaInicial(tiempo), costePo > 0 ? `${textoPrecio(costePo)} en materiales` : ''].filter(Boolean).join(' y ');
    return [gasta, focoPo > 0 ? `con un foco de ${textoPrecio(focoPo)} que no se gasta` : ''].filter(Boolean).join(', ');
}

/** Si un conjuro ve la maldición: «un 1 % por nivel de lanzador de ver la maldición», «siempre». */
export function textoDescubreLaMaldicion({ descubreLaMaldicion: d }: ConjuroQueIdentifica): string {
    if (!d)
        return '';
    return d.porcentaje >= 100 ? 'siempre' : `un ${formatoNumero(d.porcentaje)} %${d.porNivelDeLanzador ? ' por nivel de lanzador' : ''} de ver la maldición`;
}

/** De qué criaturas sale: «Ogro ×2, osgo ×2 y huargo ×3». */
export function textoCriaturas(criaturas: readonly CriaturaDelTesoro[]): string {
    return mayusculaInicial(unirLista(criaturas.map(({ nombre, cuantas = 1 }) =>
        nombreConCantidad({ nombre: (nombre ?? '').toLowerCase(), cantidad: cuantas })), 'y'));
}
