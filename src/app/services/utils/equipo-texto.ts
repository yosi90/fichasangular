import { ArmaNaturalPersonaje } from 'src/app/interfaces/arma-natural';
import { CambiosArmadura, MaterialCambio, OrigenDescripcion } from 'src/app/interfaces/equipo';
import { PersonajeAtaqueConArmaDto, PersonajeEquipoPiezaDto, PersonajeModificadorEquipoDto, PersonajeTotalDto } from 'src/app/interfaces/personajes-api';
import { nombreConEspecialidad } from 'src/app/services/utils/habilidad-extra-visible';
import { nombreConSuExtra } from 'src/app/services/utils/texto-visible';

// Cómo enseña la web los datos del equipo (armas, armaduras, munición, materiales, aptitudes, objetos y conjuntos).
// Guía: `docs/publica/OBJETOS_FRONT.md`.

const NUMERO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

/** Un número con coma decimal y sin ceros de sobra («0,5», «1.500»). */
export function formatoNumero(valor: number): string {
    return NUMERO.format(Number.isFinite(valor) ? valor : 0);
}

/** El precio en po («2 po», «0,5 po»); «—» si no tiene. */
export function textoPrecio(po: number | null | undefined): string {
    return po === null || po === undefined ? '—' : `${formatoNumero(po)} po`;
}

/** Los dados que suma una aptitud de arma, con su tipo y cuándo valen: «1d6 de fuego», «2d6 (contra malignos)». */
export function textoDanoExtra(dados: string, tipo: string | null | undefined, condicion: string | null | undefined): string {
    return `${dados}${tipo ? ` de ${tipo.toLowerCase()}` : ''}${condicion ? ` (${condicion})` : ''}`;
}

/** El precio de un genérico de un conjuro (poción, pergamino, varita…), que depende del conjuro: «50 po × nivel × NL». */
export function textoPrecioGenerico(generico: { Precio_por_nivel: number }): string {
    return `${textoPrecio(generico.Precio_por_nivel)} × nivel × NL`;
}

/** El peso en libras («½ lb» se enseña «0,5 lb»); «—» si no tiene. */
export function textoPeso(lb: number | null | undefined): string {
    return lb === null || lb === undefined ? '—' : `${formatoNumero(lb)} lb`;
}

/** La Destreza máxima de una armadura o escudo: «+4», o «Sin límite» con `null`. */
export function textoDestrezaMaxima(bonDes: number | null | undefined): string {
    if (bonDes === null || bonDes === undefined)
        return 'Sin límite';
    return textoConSigno(bonDes);
}

/**
 * Un bonificador con signo («+2», «-1», «+0»). Con `menos = '−'`, el menos tipográfico del lienzo de los dados
 * («+3», «−1», «+0»).
 */
export function textoConSigno(valor: number, menos: '-' | '−' = '-'): string {
    const texto = `${valor >= 0 ? '+' : ''}${valor}`;
    return menos === '-' ? texto : texto.replace('-', menos);
}

/** Las partes de un desglose, seguidas: «Ataque base +3, Fuerza +3». */
export function partesEnLinea(partes: readonly { origen: string | null; valor: number; }[]): string {
    return partes.map((parte) => `${parte.origen} ${textoConSigno(parte.valor)}`).join(', ');
}

/**
 * Lo que una mejora o un material cambia en la armadura: «penalizador -3, Destreza máxima -2, fallo arcano +10%, una
 * categoría más pesada»; vacío si nada.
 */
export function textoCambiosArmadura(cambios: CambiosArmadura & Partial<Omit<MaterialCambio, 'Aplicacion'>>): string {
    const categorias = Math.abs(cambios.Categoria_peso);
    return [
        cambios.Penalizador ? `penalizador ${textoConSigno(cambios.Penalizador)}` : '',
        cambios.Destreza_maxima ? `Destreza máxima ${textoConSigno(cambios.Destreza_maxima)}` : '',
        cambios.Fallo_arcano ? `fallo arcano ${textoConSigno(cambios.Fallo_arcano)}%` : '',
        (cambios.Multiplica_fallo_arcano ?? 1) !== 1 ? `fallo arcano ×${formatoNumero(cambios.Multiplica_fallo_arcano ?? 1)}` : '',
        categorias ? `${categorias === 1 ? 'una categoría' : `${categorias} categorías`} más ${cambios.Categoria_peso > 0 ? 'pesada' : 'ligera'}` : '',
        (cambios.Multiplica_peso ?? 1) !== 1 ? `peso ×${formatoNumero(cambios.Multiplica_peso ?? 1)}` : '',
        cambios.Peso ? `pesa ${textoPeso(cambios.Peso)} más` : '',
    ].filter((parte) => parte.length > 0).join(', ');
}

/** El tipo de un bonificador, en minúscula («mejora»); vacío si no tiene o es «Sin tipo». */
export function textoTipoBonificador(nombre: string | null | undefined): string {
    const tipo = `${nombre ?? ''}`.trim().toLowerCase();
    return tipo === 'sin tipo' ? '' : tipo;
}

/**
 * La mejora de un arma o armadura: «+2», o «+1/+1» en un arma doble. La segunda cabeza no se enseña si no la tiene o no
 * lleva mejora (`null` o 0). La usan el detalle de un arma o armadura específica del catálogo y las piezas de la ficha.
 */
export function textoMejora(mejora: number, mejora2: number | null): string {
    return mejora2 ? `${textoConSigno(mejora)}/${textoConSigno(mejora2)}` : textoConSigno(mejora);
}

/** Lo que se dice del texto de una entrada: un resumen nuestro o el texto del SRD. */
export function textoOrigenDescripcion(origen: OrigenDescripcion): string {
    return origen === 'srd' ? 'Texto del SRD' : 'Descripción propia';
}

export function ayudaOrigenDescripcion(origen: OrigenDescripcion): string {
    return origen === 'srd'
        ? 'Texto de la licencia abierta (OGL), traducido por nosotros.'
        : 'Resumen escrito por nosotros: el texto completo está en el manual y la página que se indican.';
}

/** La categoría de una armadura o escudo: su peso («Intermedia») o, en los escudos, su tipo («Escudo (pesado)»). */
export function categoriaArmadura(armadura: {
    Es_escudo: boolean;
    Peso_armadura: { Nombre: string } | null;
    Tipo_escudo: { Nombre: string } | null;
} | null | undefined): string {
    if (!armadura)
        return '';
    if (armadura.Es_escudo) {
        const tipo = `${armadura.Tipo_escudo?.Nombre ?? ''}`.trim();
        return tipo.length > 0 ? `Escudo (${tipo.toLowerCase()})` : 'Escudo';
    }
    return `${armadura.Peso_armadura?.Nombre ?? ''}`.trim();
}

/**
 * Un modificador estructurado en una línea: «Salvaciones +1 (resistencia)», «Habilidad Avistar +5 (competencia)»,
 * con lo condicional al final («contra encantamientos»), que se enseña y no se suma.
 */
export function textoModificador(modificador: {
    Objetivo: { Nombre: string } | null;
    Tipo_bonificador: { Nombre: string } | null;
    Valor: number;
    Caracteristica: { Nombre: string } | null;
    Habilidad: { Nombre: string } | null;
    Extra?: { Nombre: string } | null;
    Habilidad_custom?: { Nombre: string } | null;
    Tipo_dano: { Nombre: string } | null;
    Supera?: string | null;
    Condicion: string | null;
    Al_consumir?: boolean;
}): string {
    const objetivo = [modificador.Objetivo?.Nombre, modificador.Caracteristica?.Nombre,
        nombreConEspecialidad(modificador.Habilidad_custom?.Nombre ?? modificador.Habilidad?.Nombre, modificador.Extra?.Nombre), modificador.Tipo_dano?.Nombre]
        .map((parte) => `${parte ?? ''}`.trim())
        .filter((parte) => parte.length > 0)
        .join(' ');
    const tipo = `${modificador.Tipo_bonificador?.Nombre ?? ''}`.trim();
    const condicion = `${modificador.Condicion ?? ''}`.trim();
    return [
        // Una reducción del daño no lleva signo ni tipo y dice qué la supera: «Reducción del daño 10/mágica».
        `${objetivo} ${modificador.Supera ? `${modificador.Valor}/${modificador.Supera}` : textoConSigno(modificador.Valor)}`.trim(),
        tipo.length > 0 && !modificador.Supera ? `(${tipo.toLowerCase()})` : '',
        modificador.Al_consumir ? 'al consumirlo' : '',
        condicion,
    ].filter((parte) => parte.length > 0).join(' ');
}

/** Lo que suma, en corto: «+2 a la CD o, sin salvación, +2 al nivel de lanzador»; vacío si no toca el conjuro. */
export function textoSumaAlConjuro(suma: { cd: number; nivelLanzador: number; }): string {
    const cd = suma.cd ? `${textoConSigno(suma.cd)} a la CD` : '';
    const nivel = suma.nivelLanzador ? `${textoConSigno(suma.nivelLanzador)} al nivel de lanzador` : '';
    return cd && nivel ? `${cd} o, sin salvación, ${nivel}` : cd || nivel;
}

/** A qué se puede poner una aptitud especial: «armas cuerpo a cuerpo, munición». */
export function textoAplicaA(aplica: {
    Arma_cuerpo_a_cuerpo: boolean;
    Arma_a_distancia: boolean;
    Municion: boolean;
    Armadura: boolean;
    Escudo: boolean;
} | null | undefined): string {
    if (!aplica)
        return '';
    return [
        aplica.Arma_cuerpo_a_cuerpo ? 'armas cuerpo a cuerpo' : '',
        aplica.Arma_a_distancia ? 'armas a distancia' : '',
        aplica.Municion ? 'munición' : '',
        aplica.Armadura ? 'armaduras' : '',
        aplica.Escudo ? 'escudos' : '',
    ].filter((parte) => parte.length > 0).join(', ');
}

/** Si un modificador del equipo cuenta en la ficha y, si no, por qué. */
export function ayudaDeModificadorEquipo(modificador: PersonajeModificadorEquipoDto): string {
    if (modificador.sumado)
        return 'Ya está sumado en la ficha';
    if (modificador.ambito)
        return 'Ya está sumado en esos ataques';
    if (modificador.condicion)
        return 'Solo en ese caso: no se suma';
    return modificador.soloSuArma ? 'Solo en los ataques de esa arma' : 'No se suma: tiene otro mayor del mismo tipo';
}

/** Un modificador del equipo de la ficha en una línea, como los del catálogo. */
export function textoModificadorEquipo(modificador: PersonajeModificadorEquipoDto): string {
    const nombre = (ref: { nombre: string } | null) => ref ? { Nombre: ref.nombre } : null;
    return textoModificador({
        Objetivo: nombre(modificador.objetivo),
        Tipo_bonificador: nombre(modificador.tipoBonificador),
        Valor: modificador.valor,
        Caracteristica: nombre(modificador.caracteristica),
        Habilidad: nombre(modificador.habilidad),
        Extra: nombre(modificador.extra ?? null),
        Habilidad_custom: nombre(modificador.habilidadCustom ?? null),
        Tipo_dano: nombre(modificador.tipoDano),
        Supera: modificador.supera,
        Condicion: modificador.condicion,
    });
}

/** Los ataques de un arma (dos en una doble, uno por cabeza) y, aparte, lanzarla si también se empuña (la daga). */
function ataquesDelArma(pieza: PersonajeEquipoPiezaDto): { suyos: PersonajeAtaqueConArmaDto[]; arrojada?: PersonajeAtaqueConArmaDto; } {
    const ataques = pieza.arma?.ataques ?? [];
    const suyos = ataques.filter((a) => a.uso !== 'arrojada');
    // Una que solo se lanza (la jabalina) no tiene otro.
    return suyos.length > 0 ? { suyos, arrojada: ataques.find((a) => a.uso === 'arrojada') } : { suyos: ataques };
}

/** El ataque de un arma con todo sumado: «+6/+1» (en un arma doble con dos distintos, «+7 y +6»); vacío sin tirada. */
export function textoAtaqueDelArma(pieza: PersonajeEquipoPiezaDto): string {
    return [...new Set(ataquesDelArma(pieza).suyos.map((a) => a.texto ?? ''))].filter(Boolean).join(' y ');
}

/** El daño de un ataque: «1d8+4»; el que podría quedar por debajo, «1d4-2 (mínimo 1)». */
export function textoDano(ataque: PersonajeAtaqueConArmaDto): string {
    return ataque.dano ? `${ataque.dano.texto}${ataque.dano.minimo ? ` (mínimo ${ataque.dano.minimo})` : ''}` : '';
}

/** El daño de un arma con todo sumado: «1d8+4», «1d6+4/1d6+3» en una doble; los dados, si la ficha no trae sus ataques. */
export function textoDanoDelArma(pieza: PersonajeEquipoPiezaDto): string {
    return ataquesDelArma(pieza).suyos.map(textoDano).filter(Boolean).join('/') || (pieza.arma?.dano ?? '');
}

function textosDeAtaque(pieza: PersonajeEquipoPiezaDto): string[] {
    const ataque = textoAtaqueDelArma(pieza);
    const dano = textoDanoDelArma(pieza);
    const arrojada = ataquesDelArma(pieza).arrojada;
    return [
        ataque ? `Ataque ${ataque}` : '',
        dano ? `Daño ${dano}` : '',
        arrojada ? `Arrojada ${[arrojada.texto, textoDano(arrojada)].filter(Boolean).join(', ')}` : '',
    ].filter(Boolean);
}

/** El ataque y el daño de un arma natural con todo sumado: «Ataque +9, daño 1d4+3»; vacío sin ellos (la forma animal). */
export function textoAtaqueNatural(arma: Pick<ArmaNaturalPersonaje, 'Ataques' | 'De_toque'>): string {
    return arma.Ataques.map((a) => [
        a.texto ? `Ataque${arma.De_toque ? ' de toque' : ''} ${a.texto}` : '', a.dano ? `daño ${textoDano(a)}` : '',
    ].filter(Boolean).join(', ')).join(' y ');
}

/** De dónde sale el ataque y el daño de un arma, una línea cada uno: «Ataque: Ataque base +3, Fuerza +3»; vacío sin ellos. */
export function desgloseDelArma(ataques: readonly PersonajeAtaqueConArmaDto[] | null | undefined): string {
    const varias = (ataques ?? []).length > 1;
    return (ataques ?? []).flatMap((a) => {
        const cual = !varias ? '' : a.uso === 'arrojada' ? ' (arrojada)' : a.cabeza ? ` (cabeza ${a.cabeza})` : '';
        const linea = (nombre: string, total: PersonajeTotalDto | null) => total && total.desglose.length > 0
            ? [`${nombre}${cual}: ${partesEnLinea(total.desglose)}`] : [];
        return [...linea('Ataque', a.ataque), ...linea('Daño', a.dano)];
    }).join('\n');
}

/**
 * Lo que se enseña de una pieza del equipo de la ficha, además de su nombre: el material, la gran calidad, la mejora,
 * las aptitudes, el conjuro de un genérico, las cifras de un arma o armadura, las cargas y el peso.
 */
export function detallesPiezaEquipo(pieza: PersonajeEquipoPiezaDto): string[] {
    const detalles: string[] = [];
    if (pieza.elementoBase) detalles.push(pieza.elementoBase.nombre);
    if (pieza.material) detalles.push(pieza.material.nombre);
    if (pieza.granCalidad) detalles.push('Gran calidad');
    if (pieza.bonificadorMejora > 0) detalles.push(textoMejora(pieza.bonificadorMejora, pieza.bonificadorMejora2));
    if (pieza.encantamientos.length > 0) detalles.push(pieza.encantamientos.map((enc) => enc.nombre).join(', '));
    if ((pieza.poderes ?? []).length > 0) detalles.push(`Con el poder de ${pieza.poderes.map((poder) => poder.nombre).join(', ')}`);
    if (pieza.conjuro) {
        const niveles = [
            pieza.nivelConjuro !== null ? `nivel ${pieza.nivelConjuro}` : '',
            pieza.nivelLanzador !== null ? `NL ${pieza.nivelLanzador}` : '',
        ].filter((parte) => parte.length > 0).join(', ');
        detalles.push(niveles.length > 0 ? `${pieza.conjuro.nombre} (${niveles})` : pieza.conjuro.nombre);
    }
    if (pieza.sumaAlConjuro) detalles.push(textoSumaAlConjuro(pieza.sumaAlConjuro));
    if (pieza.indiceFuerza !== null) detalles.push(`Índice de Fuerza ${textoConSigno(pieza.indiceFuerza)}`);
    detalles.push(...textosDeAtaque(pieza));
    if (pieza.arma?.critico) detalles.push(`Crítico ${pieza.arma.critico}`);
    if (pieza.armadura) {
        detalles.push(`CA ${textoConSigno(pieza.armadura.ca)}`);
        detalles.push(`Destreza máxima ${textoDestrezaMaxima(pieza.armadura.bonDes)}`);
        if (pieza.armadura.penalizador !== 0) detalles.push(`Penalizador ${pieza.armadura.penalizador}`);
        if (pieza.armadura.falloArcano > 0) detalles.push(`Fallo arcano ${pieza.armadura.falloArcano}%`);
    }
    if (pieza.cargasRestantes !== null) detalles.push(`${pieza.cargasRestantes} cargas`);
    if (pieza.peso !== null) detalles.push(textoPeso(pieza.peso));
    return detalles;
}

/** El nombre de una pieza para distinguirla de otra igual, con su conjuro: «Varita (Bola de fuego)». */
export function nombreConConjuro(pieza: Pick<PersonajeEquipoPiezaDto, 'nombre' | 'conjuro'>): string {
    return nombreConSuExtra(pieza.nombre, pieza.conjuro?.nombre);
}

/** Una pieza del equipo de la ficha con su cantidad: «Flechas ×20»; solo el nombre si es una. */
export function nombreConCantidad(pieza: { nombre: string; cantidad: number; }): string {
    return pieza.cantidad > 1 ? `${pieza.nombre} ×${pieza.cantidad}` : pieza.nombre;
}

/** Una pieza que se está mejorando, con quién la tiene y desde qué día se recoge; vacío si no lo está. */
export function textoEncargoPieza(encargo: PersonajeEquipoPiezaDto['encargo'] | undefined): string {
    if (!encargo)
        return '';
    const quien = encargo.quien === 'personaje' ? 'La está mejorando él mismo' : `La mejoran en ${encargo.lugar ?? 'una población'}`;
    return `${quien}: se recoge desde el día ${encargo.diaEntrega}`;
}

/** Dónde lo lleva: «Equipado (hombros)», «Equipado (mano principal)», «No lo lleva encima» o nada si solo lo lleva encima. */
export function textoEquipadoPieza(pieza: PersonajeEquipoPiezaDto): string {
    if (!pieza.equipado)
        return pieza.llevado ? '' : 'No lo lleva encima';
    const donde = pieza.ranura?.nombre ?? pieza.empunadura?.nombre ?? '';
    return donde.length > 0 ? `Equipado (${donde.toLowerCase()})` : 'Equipado';
}
