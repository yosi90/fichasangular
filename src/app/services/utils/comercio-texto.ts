import { Encargo, FilaMercancia, MotivoComercio, PoblacionDetalle, PoblacionResumen, TiendaPoblacion } from 'src/app/interfaces/comercio';
import { PersonajeEquipoPiezaDto } from 'src/app/interfaces/personajes-api';
import { conDanosDeSiempre, formatoNumero, nombreConConjuro, textoConSigno, textoDanosDeSiempre, textoFortificacion, textoIncrementoDistancia, textoMejora, textoMejoraSegunElPoder, textoPeso, textoPrecio, textosDeCasos, textoTamano } from './equipo-texto';

/** El nombre de una población; el generador puede dejarla sin él. */
export function nombrePoblacion(poblacion: { nombre: string | null; } | null | undefined): string {
    return poblacion?.nombre?.trim() || 'Población sin nombre';
}

/** «Ciudad grande · Puerto · 13.795 habitantes · Hasta 40.000 po». */
export function lineaPoblacion(poblacion: PoblacionResumen): string {
    return [
        poblacion.tamano,
        poblacion.puerto ? 'Puerto' : '',
        `${formatoNumero(poblacion.habitantes)} habitantes`,
        poblacion.limitePo === null ? '' : `Hasta ${textoPrecio(poblacion.limitePo)}`,
    ].filter(Boolean).join(' · ');
}

/** Lo que sabe el jugador al entrar en sus tiendas: «Ciudad grande · Puerto · Unos 10.000 habitantes · Dinero de sobra». */
export function lineaParaElJugador({ datos }: Pick<PoblacionDetalle, 'datos'>): string {
    return [
        datos.tamano,
        datos.puerto ? 'Puerto' : '',
        `${datos.dineroAOjo ? 'Unos ' : ''}${formatoNumero(datos.habitantes)} habitantes`,
        textoDinero(datos.dineroAOjo),
    ].filter(Boolean).join(' · ');
}

/** El dinero de la población como lo dice la API («de sobra», «va quedando poco», «casi nada»), en una frase. */
export function textoDinero(aOjo: string): string {
    if (!aOjo)
        return '';
    return aOjo.startsWith('de ') ? `Dinero ${aOjo}` : `Dinero: ${aOjo}`;
}

/** Los nombres de esas tiendas (`claves`) de la población: «El yunque, La torre». */
export function nombresDeTiendas(claves: readonly string[], tiendas: readonly TiendaPoblacion[]): string {
    return claves.map((clave) => tiendas.find((tienda) => tienda.clave === clave)?.nombre ?? '').filter(Boolean).join(', ');
}

/** «1 día», «6 días». */
export function textoDias(dias: number): string {
    return `${formatoNumero(dias)} ${dias === 1 ? 'día' : 'días'}`;
}

/** Cuándo estará un encargo: «Al momento» si no tarda, o «El día 13». */
export function textoEntrega(dias: number, diaEntrega: number): string {
    return dias < 1 ? 'Al momento' : `El día ${diaEntrega}`;
}

/** Cuándo se recoge un encargo: «Listo para recoger» o «El día 13 (faltan 6 días)». */
export function textoCuandoSeRecoge(encargo: Encargo): string {
    return encargo.listo ? 'Listo para recoger' : `El día ${encargo.diaEntrega} (${encargo.faltan === 1 ? 'falta' : 'faltan'} ${textoDias(encargo.faltan)})`;
}

/** Quién hace un encargo: el personaje o la población. */
export function textoQuienLoHace(encargo: Encargo, personaje = 'el personaje'): string {
    return encargo.quien === 'personaje' ? `Lo hace ${personaje}` : encargo.lugar ?? 'En una población';
}

/** Si el máster puede permitir todo lo que lo impide. */
export function loPermiteTodo(motivos: readonly MotivoComercio[]): boolean {
    return motivos.length > 0 && motivos.every((motivo) => motivo.loPermiteElMaster);
}

/** Las frases de los motivos, sin repetir y seguidas. */
export function textoMotivos(motivos: readonly MotivoComercio[]): string {
    return [...new Set(motivos.map((motivo) => motivo.mensaje))].join(' ');
}

const MEZCLAS: Record<string, string> = {
    aislada: 'Casi todos de una raza',
    mezclada: 'Sobre todo de una raza',
    integrada: 'De muchas razas',
};

export function textoMezcla(mezcla: string): string {
    return MEZCLAS[mezcla] ?? mezcla;
}

/** El nombre de una pieza de su equipo con lo que la distingue: «Espada larga +1 (flamígera)», «Espada larga (gran calidad)». */
export function nombreDePieza(pieza: PersonajeEquipoPiezaDto | null, porDefecto = ''): string {
    if (!pieza)
        return porDefecto;
    const detalle = [
        pieza.granCalidad && pieza.bonificadorMejora < 1 ? 'gran calidad' : '',
        ...pieza.encantamientos.map((aptitud) => aptitud.nombre.toLowerCase()),
        pieza.material?.nombre.toLowerCase() ?? '',
        textoTamano(pieza.tamano).toLowerCase(),
    ].filter(Boolean).join(', ');
    const nombre = `${nombreConConjuro(pieza)}${pieza.bonificadorMejora > 0 ? ` ${textoMejora(pieza.bonificadorMejora, pieza.bonificadorMejora2)}` : ''}`;
    return detalle ? `${nombre} (${detalle})` : nombre;
}

/** Lo que un arma o una munición a la venta solo suma en un caso, una línea cada cosa: «En un crítico, más 1d10 de fuego». */
export function casosDelDetalle(detalle: FilaMercancia['detalle']): string[] {
    return textosDeCasos(detalle?.arma?.danosExtra ?? detalle?.municion?.danosExtra ?? []);
}

/** Las cifras de una pieza a la venta (sus aptitudes van en el nombre): «Tamaño pequeño · Daño 1d6+1 · 19-20/x2 · +1 al ataque · 2 lb», «CA +5 · Destreza máxima +3 · 20 lb». */
export function textoDetalle({ detalle, peso }: Pick<FilaMercancia, 'detalle' | 'peso'>): string {
    const { arma, armadura, municion, fortificacion } = detalle ?? { arma: null, armadura: null, municion: null, fortificacion: null };
    const ataques = arma ? [arma.ataque, arma.ataque2].filter((ataque): ataque is number => !!ataque).map((ataque) => textoConSigno(ataque)).join('/') : '';
    const dano = arma ? conDanosDeSiempre(arma.dano ?? '', arma.danosExtra) : '';
    const deLaMunicion = textoDanosDeSiempre(municion?.danosExtra ?? []);
    return [
        textoTamano(detalle?.tamano),
        dano ? `Daño ${dano}` : '',
        deLaMunicion ? `Añade ${deLaMunicion}` : '',
        arma?.critico ?? '',
        ataques ? `${ataques} al ataque` : '',
        arma?.incrementoDistancia ? textoIncrementoDistancia(arma.incrementoDistancia) : '',
        arma?.mejoraPorPoder ? textoMejoraSegunElPoder(arma.mejoraPorPoder) : '',
        armadura ? `CA ${textoConSigno(armadura.ca)}` : '',
        armadura && armadura.bonDes !== null ? `Destreza máxima ${textoConSigno(armadura.bonDes)}` : '',
        armadura?.penalizador ? `Penalizador ${textoConSigno(armadura.penalizador)}` : '',
        textoFortificacion(fortificacion),
        peso ? textoPeso(peso) : '',
    ].filter(Boolean).join(' · ');
}
