import { BienDelTesoro, Monedas, ObjetoDelRepartoDto, ObjetoDelTesoro, ParteDelRepartoDto, TesoroTirado } from 'src/app/interfaces/botin';
import { textoCargas, valorDeMonedas } from './botin-texto';
import { textoTamano } from './equipo-texto';
import { mayusculaInicial } from './formato-registros';
import { redondearCentesimas } from './normalizacion';
import { PiezaTienda, construirCompra, precioEstimado } from './tienda-equipo';

/** Un objeto que el máster está revisando, con lo que verán de él. */
export interface ObjetoEnRevision extends ObjetoDelTesoro {
    sinIdentificar: boolean;
    /** Lo que ven los jugadores mientras nadie lo identifique; vacío, lo que diga la API. */
    ven: string;
}

/** El tesoro que el máster está revisando: aún no se ha guardado nada. */
export interface TesoroEnCurso {
    monedas: Monedas;
    bienes: BienDelTesoro[];
    objetos: ObjetoEnRevision[];
    avisos: string[];
}

export const SIN_MONEDAS: Readonly<Monedas> = { pc: 0, pp: 0, po: 0, ppt: 0 };

/** Lo mágico, de primeras, sin identificar. */
export function enRevision(objeto: ObjetoDelTesoro): ObjetoEnRevision {
    return { ...objeto, sinIdentificar: objeto.magica && !!objeto.pieza, ven: mayusculaInicial(objeto.parece) };
}

export function tesoroEnCurso({ monedas, bienes, objetos, avisos }: Omit<TesoroTirado, 'semilla'>): TesoroEnCurso {
    return { monedas, bienes, avisos, objetos: objetos.map(enRevision) };
}

export function tesoroVacio(monedas: Monedas = SIN_MONEDAS): TesoroEnCurso {
    return { monedas: { ...monedas }, bienes: [], objetos: [], avisos: [] };
}

export function noTieneNada({ monedas, bienes, objetos }: TesoroEnCurso): boolean {
    return valorDeMonedas(monedas) <= 0 && bienes.length + objetos.length < 1;
}

const suma = (cosas: readonly { valor: number; }[]): number => redondearCentesimas(cosas.reduce((total, { valor }) => total + valor, 0));

/** Lo que vale, en total y por partes. */
export function valorDelTesoro({ monedas, bienes, objetos }: TesoroEnCurso): { total: number; monedas: number; bienes: number; objetos: number; } {
    const partes = { monedas: valorDeMonedas(monedas), bienes: suma(bienes), objetos: suma(objetos) };
    return { ...partes, total: redondearCentesimas(partes.monedas + partes.bienes + partes.objetos) };
}

/** Lo que se dice bajo el nombre de un objeto: sus cualidades, su tamaño, sus cargas y de qué magia es un pergamino. */
export function detalleDelObjeto({ notas, pieza }: ObjetoDelTesoro, tamanos: ReadonlyMap<number, string> = new Map()): string {
    const magia = `${pieza?.['magia'] ?? ''}`;
    return [
        ...notas,
        textoTamano({ nombre: tamanos.get(pieza?.idTamano ?? 0) ?? '' }),
        pieza?.cargasRestantes === undefined || pieza.cargasRestantes === null ? '' : textoCargas(pieza.cargasRestantes),
        magia === 'divina' ? 'Divino' : magia === 'arcana' ? 'Arcano' : '',
    ].filter(Boolean).join(' · ');
}

/** «Osgo: «más su equipo». Añádelo tú.»: lo que dice la ficha y no se puede tirar. */
export function textoDelAviso(aviso: string): string {
    if (aviso.endsWith('.'))
        return aviso;
    const corte = aviso.indexOf(': ');
    return corte < 0 ? `«${aviso}». Añádelo tú.` : `${aviso.slice(0, corte)}: «${aviso.slice(corte + 2)}». Añádelo tú.`;
}

/** La pieza elegida en el catálogo, como si hubiera salido de la tirada. */
export function objetoDelCatalogo(elegida: PiezaTienda): ObjetoDelTesoro {
    const pieza = { ...construirCompra(0, [elegida]).piezas[0] };
    // En un tesoro no la lleva nadie puesta.
    delete pieza.equipado;
    const { articulo, bonificadorMejora, aptitudes, material } = elegida;
    const detalle = [
        elegida.granCalidad && bonificadorMejora < 1 ? 'gran calidad' : '', elegida.nombreConjuro.toLowerCase(), ...aptitudes.map(({ Nombre }) => Nombre.toLowerCase()),
        material?.Nombre.toLowerCase() ?? '',
    ].filter(Boolean).join(', ');
    return {
        categoria: '', pieza: { ...pieza }, nombre: `${articulo.nombre}${bonificadorMejora > 0 ? ` +${bonificadorMejora}` : ''}${detalle ? ` (${detalle})` : ''}`,
        valor: precioEstimado(elegida), cantidad: elegida.cantidad, magica: articulo.magico || bonificadorMejora > 0 || aptitudes.some(({ Mundana }) => !Mundana),
        maldita: null, notas: [], parece: articulo.tipo === 'objeto' ? '' : articulo.nombre,
    };
}

function objetoAlReparto({ pieza, nombre, cantidad, valor, maldita, sinIdentificar, ven, parece }: ObjetoEnRevision): ObjetoDelRepartoDto {
    if (!pieza)
        return { nombre, cantidad, valor };
    const visto = ven.trim();
    return {
        pieza, ...(maldita ? { maldita: maldita.id } : {}),
        // Lo que no se ha tocado lo pone la API.
        ...(sinIdentificar ? { sinIdentificar: true, ...(visto && visto !== mayusculaInicial(parece) ? { parece: visto } : {}) } : {}),
    };
}

/** Todo lo del tesoro, como lo pide el reparto para un personaje o para el botín. */
export function parteDelReparto({ monedas, bienes, objetos }: TesoroEnCurso): ParteDelRepartoDto {
    const hay = Object.fromEntries(Object.entries(monedas).filter(([, cuantas]) => cuantas > 0)) as Partial<Monedas>;
    return {
        ...(Object.keys(hay).length > 0 ? { monedas: hay } : {}),
        ...(bienes.length > 0 ? { bienes: bienes.map(({ nombre, valor }) => ({ nombre, valor })) } : {}),
        ...(objetos.length > 0 ? { objetos: objetos.map(objetoAlReparto) } : {}),
    };
}
