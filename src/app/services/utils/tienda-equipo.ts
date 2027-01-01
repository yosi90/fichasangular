import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { CampaignCreationPolicy } from 'src/app/interfaces/campaign-management';
import { ArmaDetalle } from 'src/app/interfaces/arma';
import { ArmaduraDetalle } from 'src/app/interfaces/armadura';
import {
    AplicacionMaterial,
    EncantamientoDetalle,
    EquipoCatalogos,
    GenericoConjuro,
    MaterialCoste,
    MaterialDetalle,
    MunicionDetalle,
    ObjetoDetalle,
    PiezaMaterial,
} from 'src/app/interfaces/equipo';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCompraPiezaDto, PersonajeCompraRequestDto, PersonajeTipoPiezaDto } from 'src/app/interfaces/personajes-api';
import { formatoNumero, textoConSigno, textoDestrezaMaxima, textoPeso, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { ConjuroDeObjeto, conjurosQueAdmite, cumpleLoQueExige, lanzadorMinimoDelObjeto, nivelMasBajoDelConjuro } from 'src/app/services/utils/conjuro-de-objeto';
import { mejoraSePoneEn, mejoraValeCon } from 'src/app/services/utils/mejoras-de-objeto';
import { componentesCaros, ConjuroParaElLibro, valorPorNivelDeConjuro } from 'src/app/services/utils/libro-conjuros';
import { esEpico, NIVEL_EPICO } from 'src/app/services/utils/niveles-epicos';
import { ConManual, ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { normalizarTexto, redondearCentesimas, toNumberOrNull } from 'src/app/services/utils/normalizacion';

/*
 * La tienda del final de la creación (decisión del propietario del 2026-10-25; `docs/publica/OBJETOS_FRONT.md`, «Las
 * compras»): el dinero inicial que le toca, el precio estimado de cada pieza y la compra para `PUT
 * /personajes/{id}/equipo`. La API es la que manda: calcula el precio de verdad y comprueba el dinero y la política de la
 * campaña; aquí se estima con sus mismas reglas (`docs/publica/endpoints/personajes.md`) para enseñar lo que lleva
 * gastado mientras compra. Desde el 2026-10-26 (lienzo de la creación), con material y aptitudes especiales, que salen
 * de los datos: los materiales con coste para la pieza (`Aplicaciones_material`) y las aptitudes que se le aplican.
 */

/** Lo que se puede comprar: un arma, una armadura o escudo, una munición o un objeto del catálogo. */
export interface ArticuloTienda {
    tipo: PersonajeTipoPiezaDto;
    id: number;
    nombre: string;
    /** El precio del catálogo en po (en la munición, el de un lote); `null` si no se puede comprar. */
    precio: number | null;
    peso: number | null;
    /** Las piezas de un lote de munición (20 flechas); 1 en lo demás. */
    lote: number;
    /** Pociones, pergaminos, varitas…: su fórmula; el conjuro se elige al comprar. */
    generico: GenericoConjuro | null;
    oficial: boolean;
    Manual?: ConManual['Manual'];
    /** Para agrupar y buscar: «Marcial», «Intermedia», «Poción»… */
    categoria: string;
    /** Si se lleva puesto al comprarlo: armas, armaduras y las armas y armaduras mágicas específicas (objetos 30 y 31). */
    sePone: boolean;
    /** Las dos cifras que enseña su fila del catálogo (daño y crítico, CA y Destreza máxima, base y mejora…). */
    cifras: [string, string];
    /** A qué pieza se le aplican material y aptitudes de arma o armadura; `null` en los objetos (llevan sus mejoras). */
    pieza: PiezaMaterial | null;
    /** El id de su manejo (ligera, a una mano, a dos manos) o de su peso de armadura, para el coste del material. */
    manejo: number | null;
    pesoArmadura: number | null;
    aDistancia: boolean;
    arrojadiza: boolean;
    /** El id de su tipo de daño, para las aptitudes que piden uno (afilada). */
    tipoDano: number | null;
    /** Un objeto mágico o psiónico del catálogo (la campaña puede no dejarlo comprar). */
    magico: boolean;
    /** Un objeto psiónico: el conjuro de un genérico es un poder. */
    psionico: boolean;
    /**
     * Las cargas con las que se crea un objeto que las gasta para siempre (`Cargas` sin `Cargas_se_recuperan`): se puede
     * comprar gastado (Guía del DM, pág. 199). `null` en lo demás.
     */
    cargas: number | null;
    /** El id de su tipo de objeto, para las mejoras que se ponen a los de un tipo (las gemas de una varita). */
    idTipoObjeto: number | null;
}

/** Una pieza de la compra, con lo que la persona elige. */
export interface PiezaTienda {
    articulo: ArticuloTienda;
    cantidad: number;
    equipado: boolean;
    granCalidad: boolean;
    bonificadorMejora: number;
    /** Material especial y el coste que le toca por la pieza (el de su aplicación más concreta). */
    material: MaterialDetalle | null;
    costeMaterial: MaterialCoste | null;
    aptitudes: EncantamientoDetalle[];
    idConjuro: number | null;
    nombreConjuro: string;
    /** El conjuro elegido, para saber qué mejoras valen con él; `null` sin elegir. */
    conjuro: ConjuroDeObjeto | null;
    nivelConjuro: number | null;
    nivelLanzador: number | null;
    /** Las que le quedan si se compra gastado (de 1 a `articulo.cargas`); `null`, con todas. */
    cargasRestantes: number | null;
}

/** Cómo se decide el dinero inicial de este personaje. */
export interface ReglaDineroInicial {
    /** `dados`: nivel 1, el oro de su clase (se tira o se pone a mano); `riqueza`: nivel 2 o más; `campana`: el que da su campaña; `libre`: sin tope. */
    modo: 'dados' | 'riqueza' | 'libre' | 'campana';
    /** «6d4» en `dados`. */
    dados: string | null;
    /** Lo que multiplica la tirada: ×10 po (y ×2 con la ventaja que duplica el oro). */
    multiplicador: number;
    /** El máximo que admite la API; `null` sin tope. */
    maximo: number | null;
    /** Con cuánto empieza en su campaña (`dineroInicialPersonajeNuevo`): no puede ser menos. */
    minimo?: number;
    /** El dinero con el que empieza la tienda: la riqueza de su nivel o, con dados, 0 hasta tirarlos. */
    sugerido: number;
    descripcion: string;
    /** Si puede comprar equipo épico: desde el nivel efectivo 21 (el botín, siempre). */
    epico?: boolean;
}

export interface ContextoDineroInicial {
    /** El NEP de la ficha (`nivelEfectivo`): niveles de clase + DG raciales + ajustes de nivel. Lo calcula la API. */
    nivelEfectivo: number;
    /** Un PNJ compra con el valor del equipo de un PNJ (Guía del DM, tabla 4-23), no con la riqueza de un PJ. */
    pnj?: boolean;
    /** Sus DG sin ajustes (`nivelPersonaje` de la ficha): el nivel de un PNJ sin NEP. */
    nivelPersonaje?: number | null;
    /** Sus clases, con id o con nombre (el borrador de la creación puede no tener el id). */
    clases: { Id?: number; Nombre: string; }[];
    duplicaOro: boolean;
    aumentaOro: boolean;
    /** El dinero con el que se empieza en su campaña (`dineroInicialPersonajeNuevo`); sin él, el de su clase o su nivel. */
    deLaCampana?: number | null;
}

/** Lo que la campaña deja comprar (`politicaCreacion`, 2026-10-26); sin campaña, todo. */
export interface PoliticaTienda {
    objetosMagicos: boolean;
    aMedida: boolean;
    /** Lo que puede costar una pieza (una unidad), en po; `null` sin tope. */
    precioMaximo: number | null;
    /** Copiar conjuros al libro, pagándolos (`permitirCopiarConjuros`, 2026-10-27). */
    copiarConjuros: boolean;
    /** Los manuales de los que puede salir lo que compra (`manualesAdmitidos`); sin ellos, cualquiera. */
    manuales?: ManualesDeLaCampana | null;
    /** Por qué no puede ser mágico, si no es cosa de la campaña. */
    sinMagia?: string;
}

export const POLITICA_TIENDA_LIBRE: PoliticaTienda = { objetosMagicos: true, aMedida: true, precioMaximo: null, copiarConjuros: true };

/** Un conjuro que se copia al libro de una clase en la compra (`conjurosLibro`), con su precio estimado. */
export interface CopiaLibro extends ConjuroParaElLibro {
    idClase: number;
    clase: string;
}

const GRAN_CALIDAD: Readonly<Record<Exclude<PersonajeTipoPiezaDto, 'objeto'>, number>> = { arma: 300, armadura: 150, municion: 6 };
const MAGIA_POR_PUNTO: Readonly<Record<Exclude<PersonajeTipoPiezaDto, 'objeto'>, number>> = { arma: 2000, armadura: 1000, municion: 2000 };
const MUNICION_POR_LOTE_MAGICO = 50;
/** Guía del DM: la mejora llega como mucho a +5 y, con el equivalente de las aptitudes, el total a +10. */
export const MEJORA_MAXIMA = 5;
export const BONIFICADOR_TOTAL_MAXIMO = 10;
/**
 * Por encima, el equipo es épico (*Manual de niveles épicos*, págs. 124-126): desde el `NIVEL_EPICO`, y la parte del
 * precio que da el bonificador se multiplica por diez. El libro no le pone límite; el de la mejora es el de la API.
 */
export const MEJORA_EPICA_MAXIMA = 40;
const PRECIO_EPICO = 10;

const SIN_CIFRAS: [string, string] = ['', ''];

function articuloBase(tipo: PersonajeTipoPiezaDto, id: number, nombre: string): Omit<ArticuloTienda, 'precio' | 'peso' | 'oficial' | 'categoria' | 'sePone'> {
    return {
        tipo, id, nombre, lote: 1, generico: null, cifras: SIN_CIFRAS, pieza: null, manejo: null, pesoArmadura: null,
        aDistancia: false, arrojadiza: false, tipoDano: null, magico: false, psionico: false, cargas: null, idTipoObjeto: null,
    };
}

export function articuloDeArma(arma: ArmaDetalle): ArticuloTienda {
    return {
        ...articuloBase('arma', arma.Id, arma.Nombre), Manual: arma.Manual,
        precio: arma.Precio, peso: arma.Peso, oficial: arma.Oficial, categoria: arma.Tipo_arma?.Nombre ?? '', sePone: true,
        cifras: [arma.Dano ?? '—', arma.Critico ?? '—'],
        pieza: 'arma', manejo: arma.Manejo?.Id ?? null, aDistancia: !!arma.A_distancia, arrojadiza: !!arma.Arrojadiza,
        tipoDano: arma.Tipo_dano?.Id ?? null,
    };
}

export function articuloDeArmadura(armadura: ArmaduraDetalle): ArticuloTienda {
    return {
        ...articuloBase('armadura', armadura.Id, armadura.Nombre), Manual: armadura.Manual,
        precio: armadura.Precio, peso: armadura.Peso, oficial: armadura.Oficial,
        categoria: armadura.Es_escudo ? 'Escudo' : (armadura.Peso_armadura?.Nombre ?? ''), sePone: true,
        cifras: [textoConSigno(armadura.Ca), textoDestrezaMaxima(armadura.Bon_des)],
        pieza: armadura.Es_escudo ? 'escudo' : 'armadura', pesoArmadura: armadura.Peso_armadura?.Id ?? null,
    };
}

export function articuloDeMunicion(municion: MunicionDetalle): ArticuloTienda {
    const lote = Math.max(1, municion.Cantidad_por_precio ?? 1);
    return {
        ...articuloBase('municion', municion.Id, municion.Nombre), Manual: municion.Manual,
        precio: municion.Precio, peso: municion.Peso, lote, oficial: municion.Oficial, categoria: 'Munición', sePone: false,
        cifras: [(municion.Armas ?? []).map((arma) => arma.Nombre).join(', '), `${lote}`],
        pieza: 'municion',
    };
}

/**
 * Lo que la tienda tiene siempre a la vista, de los catálogos: las armas, las armaduras y escudos y la munición (los
 * objetos se buscan en la API). La misma lista para la tienda de la creación y la de una sesión.
 */
export function articulosDeCatalogo(
    armas: readonly ArmaDetalle[] | null | undefined,
    armaduras: readonly ArmaduraDetalle[] | null | undefined,
    municiones: readonly MunicionDetalle[] | null | undefined,
): ArticuloTienda[] {
    return [
        ...(armas ?? []).map((arma) => articuloDeArma(arma)),
        ...(armaduras ?? []).map((armadura) => articuloDeArmadura(armadura)),
        ...(municiones ?? []).map((municion) => articuloDeMunicion(municion)),
    ];
}

export function articuloDeObjeto(objeto: ObjetoDetalle): ArticuloTienda {
    const base = objeto.Arma_base ?? objeto.Armadura_base;
    return {
        ...articuloBase('objeto', objeto.Id, objeto.Nombre), Manual: objeto.Manual,
        precio: objeto.Precio, peso: objeto.Peso, generico: objeto.Generico_conjuro, oficial: objeto.Oficial,
        categoria: objeto.Tipo?.Nombre ?? '', sePone: objeto.Arma_base !== null || objeto.Armadura_base !== null,
        cifras: base
            ? [base.Nombre, objeto.Bonificador_mejora ? textoConSigno(objeto.Bonificador_mejora) : '—']
            : [objeto.Tipo?.Nombre ?? '', objeto.Ranura?.Nombre ?? '—'],
        idTipoObjeto: objeto.Tipo?.Id ?? null,
        magico: !!objeto.Tipo && objeto.Tipo.Categoria !== 'mundano',
        psionico: objeto.Tipo?.Categoria === 'psionico',
        cargas: (objeto.Cargas ?? 0) > 0 && !objeto.Cargas_se_recuperan ? Math.trunc(objeto.Cargas ?? 0) : null,
    };
}

/** Si se puede comprar: con precio o con su fórmula (un genérico de un conjuro). Las filas comodín o sin id, no. */
export function sePuedeComprar(articulo: ArticuloTienda): boolean {
    return articulo.id > 0 && (articulo.generico !== null || (articulo.precio !== null && articulo.precio >= 0));
}

/** Si se le pueden poner mejora, aptitudes y material (armas, armaduras, escudos y munición). */
export function seConfiguraAMedida(articulo: ArticuloTienda): boolean {
    return articulo.pieza !== null;
}

/** Una pieza nueva con lo de partida: la munición, un lote entero; lo demás, una unidad; puesta si se lleva encima. */
export function nuevaPieza(articulo: ArticuloTienda): PiezaTienda {
    return {
        articulo,
        cantidad: articulo.tipo === 'municion' ? articulo.lote : 1,
        equipado: articulo.sePone,
        granCalidad: false,
        bonificadorMejora: 0,
        material: null,
        costeMaterial: null,
        aptitudes: [],
        idConjuro: null,
        nombreConjuro: '',
        conjuro: null,
        nivelConjuro: articulo.generico ? 1 : null,
        nivelLanzador: articulo.generico ? 1 : null,
        cargasRestantes: null,
    };
}

/** Si la pieza se compra gastada: con menos cargas de las que tiene recién creada. */
export function piezaGastada(pieza: PiezaTienda): boolean {
    const maximo = pieza.articulo.cargas;
    return maximo !== null && pieza.cargasRestantes !== null && pieza.cargasRestantes < maximo;
}

/** Si a la pieza le falta algo para poder comprarla (el conjuro de un genérico, sus cargas), qué. */
export function faltaEnPieza(pieza: PiezaTienda): string | null {
    const maximo = pieza.articulo.cargas;
    if (pieza.cargasRestantes !== null && (maximo === null || pieza.cargasRestantes < 1 || pieza.cargasRestantes > maximo
        || !Number.isInteger(pieza.cargasRestantes)))
        return maximo === null ? 'Se compra con todas sus cargas' : `Entre 1 y ${maximo} cargas`;
    const generico = pieza.articulo.generico;
    if (!generico)
        return null;
    if (!pieza.idConjuro)
        return 'Elige el conjuro';
    if (pieza.conjuro && !cumpleLoQueExige(pieza.conjuro, generico))
        return `«${pieza.conjuro.Nombre}» no vale. Solo conjuros: ${conjurosQueAdmite(generico)?.toLocaleLowerCase('es')}`;
    if (pieza.nivelConjuro === null || pieza.nivelConjuro < 0)
        return 'Pon el nivel del conjuro';
    if (generico.Nivel_maximo !== null && pieza.nivelConjuro > generico.Nivel_maximo)
        return `Admite conjuros hasta el nivel ${generico.Nivel_maximo}`;
    if (pieza.conjuro && pieza.nivelConjuro < nivelMasBajoDelConjuro(pieza.conjuro))
        return `«${pieza.conjuro.Nombre}» es, como poco, de nivel ${nivelMasBajoDelConjuro(pieza.conjuro)}`;
    if (pieza.nivelLanzador === null || pieza.nivelLanzador < 1)
        return 'Pon el nivel de lanzador';
    const minimo = lanzadorMinimoDelObjeto(pieza.conjuro, pieza.nivelConjuro);
    if (pieza.nivelLanzador < minimo)
        return `A nivel ${pieza.nivelConjuro} pide, como poco, nivel de lanzador ${minimo}`;
    return null;
}

// Material y aptitudes ------------------------------------------------------------------------------------------------

/**
 * Las aplicaciones de material que valen para la pieza (`Aplicaciones_material` de `GET /equipo/catalogos`), de la más
 * concreta (la de su manejo o su peso) a la más general («Cualquier objeto»), como las ordena la API.
 */
export function aplicacionesDeArticulo(articulo: ArticuloTienda, aplicaciones: AplicacionMaterial[]): number[] {
    const pieza = articulo.pieza;
    if (!pieza)
        return [];
    return aplicaciones
        .filter((aplicacion) => aplicacion.Piezas.includes(pieza)
            && (aplicacion.Manejo === null || aplicacion.Manejo.Id === articulo.manejo)
            && (aplicacion.Peso_armadura === null || aplicacion.Peso_armadura.Id === articulo.pesoArmadura))
        .map((aplicacion) => ({
            id: aplicacion.Id,
            orden: [aplicacion.Manejo || aplicacion.Peso_armadura ? 0 : 1, aplicacion.Piezas.length, aplicacion.Id],
        }))
        .sort((a, b) => a.orden[0] - b.orden[0] || a.orden[1] - b.orden[1] || a.orden[2] - b.orden[2])
        .map((aplicacion) => aplicacion.id);
}

/** El coste del material para la pieza: el de la primera de sus aplicaciones que lo tenga, o `null` si no se aplica. */
export function costeMaterialPara(material: MaterialDetalle, aplicacionesOrdenadas: number[]): MaterialCoste | null {
    for (const id of aplicacionesOrdenadas) {
        const coste = (material.Costes ?? []).find((c) => c.Aplicacion?.Id === id);
        if (coste)
            return coste;
    }
    return null;
}

export interface MaterialAplicable {
    material: MaterialDetalle;
    coste: MaterialCoste;
}

/** Los materiales que se le pueden poner a la pieza (los que tienen coste para alguna de sus aplicaciones). */
export function materialesAplicables(articulo: ArticuloTienda, materiales: MaterialDetalle[], aplicaciones: AplicacionMaterial[]): MaterialAplicable[] {
    const orden = aplicacionesDeArticulo(articulo, aplicaciones);
    if (orden.length < 1)
        return [];
    return materiales
        .filter((material) => material.Id > 0)
        .map((material) => ({ material, coste: costeMaterialPara(material, orden) }))
        .filter((item): item is MaterialAplicable => item.coste !== null);
}

/** Si se le puede poner a la pieza: `Aplica_a` (y, en las armas, el tipo de daño que pide) o, en un objeto, `Mejora_de_objeto`. */
export function aptitudSeAplica(aptitud: EncantamientoDetalle, articulo: ArticuloTienda): boolean {
    const aplica = aptitud.Aplica_a;
    switch (articulo.pieza) {
        case 'municion':
            return aplica.Municion;
        case 'armadura':
            return aplica.Armadura;
        case 'escudo':
            return aplica.Escudo;
        case 'arma': {
            const pide = aptitud.Tipos_dano_requeridos ?? [];
            if (pide.length > 0 && !pide.some((tipo) => tipo.Id === articulo.tipoDano))
                return false;
            if (articulo.aDistancia)
                return aplica.Arma_a_distancia;
            return aplica.Arma_cuerpo_a_cuerpo || (articulo.arrojadiza && aplica.Arma_a_distancia);
        }
        default:
            return mejoraSePoneEn(aptitud.Mejora_de_objeto, articulo.id, articulo.idTipoObjeto);
    }
}

/** Las que se pueden comprar para la pieza; las épicas, solo si puede llevar equipo `epico`. */
export function aptitudesAplicables(articulo: ArticuloTienda, aptitudes: EncantamientoDetalle[], epico = false): EncantamientoDetalle[] {
    return aptitudes.filter((aptitud) => aptitud.Id > 0 && (epico || !aptitud.Epica) && aptitudSeAplica(aptitud, articulo));
}

/** Si la pieza ya lleva una de las aptitudes que esta pide antes (o no pide ninguna). */
export function tieneSuPrevia(aptitud: EncantamientoDetalle, puestas: readonly EncantamientoDetalle[]): boolean {
    const previas = aptitud.Aptitudes_previas ?? [];
    return previas.length < 1 || previas.some((previa) => puestas.some((puesta) => puesta.Id === previa.Id));
}

/** Las puestas que se sostienen: al quitar una, se van también las que la pedían (y las que pedían a esas). */
export function aptitudesConSuPrevia(puestas: EncantamientoDetalle[]): EncantamientoDetalle[] {
    const quedan = puestas.filter((aptitud) => tieneSuPrevia(aptitud, puestas));
    return quedan.length === puestas.length ? puestas : aptitudesConSuPrevia(quedan);
}

/** La mejora más el equivalente de sus aptitudes. */
export function bonificadorTotal(pieza: Pick<PiezaTienda, 'bonificadorMejora' | 'aptitudes'>): number {
    return Math.max(0, Math.trunc(pieza.bonificadorMejora || 0)) + pieza.aptitudes.reduce((total, aptitud) => total + Math.max(0, aptitud.Modificador || 0), 0);
}

/** Lo que cuesta una aptitud ella sola en una pieza de ese tipo: por su equivalente en bonificador o, si no suma, su precio fijo. */
export function costeDeAptitud(aptitud: Pick<EncantamientoDetalle, 'Modificador' | 'Coste'>, tipo: PersonajeTipoPiezaDto): number {
    return aptitud.Modificador > 0 && tipo !== 'objeto' ? MAGIA_POR_PUNTO[tipo] * aptitud.Modificador ** 2 : aptitud.Coste;
}

/** Si es mágica: con mejora o con alguna aptitud que lo sea. Lo mágico es de gran calidad. */
function esMagica(pieza: PiezaTienda): boolean {
    return pieza.bonificadorMejora > 0 || pieza.aptitudes.some((aptitud) => !aptitud.Mundana);
}

/** Si es mágica, por lo que lleva o porque lo es la del catálogo. */
export function tieneMagia(pieza: PiezaTienda): boolean {
    return pieza.articulo.magico || esMagica(pieza);
}

/** Si la pieza va a medida: mejora, aptitudes o material especial (la campaña puede no dejarlo). */
function esAMedida(pieza: PiezaTienda): boolean {
    return esMagica(pieza) || pieza.material !== null;
}

/** Si es la del catálogo sin nada suyo, ni siquiera la gran calidad o su conjuro: lo único que una tienda puede tener siempre. */
export function esTalCual(pieza: PiezaTienda): boolean {
    const { tipo: _tipo, id: _id, cantidad: _cantidad, ...loSuyo } = piezaSuelta(pieza);
    return Object.keys(loSuyo).length < 1;
}

/** Si su bonificador pasa de los topes de la Guía del DM: entonces cuesta diez veces más. */
function pasaDeLosTopes(pieza: PiezaTienda): boolean {
    return pieza.bonificadorMejora > MEJORA_MAXIMA || pieza.aptitudes.some((aptitud) => aptitud.Modificador > MEJORA_MAXIMA)
        || bonificadorTotal(pieza) > BONIFICADOR_TOTAL_MAXIMO;
}

/** Si la pieza es del equipo épico: por encima de los topes o con una aptitud épica. */
export function esEpica(pieza: PiezaTienda): boolean {
    return pasaDeLosTopes(pieza) || pieza.aptitudes.some((aptitud) => aptitud.Epica);
}

// El precio --------------------------------------------------------------------------------------------------------

export interface LineaPrecio {
    etiqueta: string;
    /** En po, ya por todas sus unidades. */
    po: number;
}

/**
 * El precio de una pieza desglosado (todas sus unidades), en po, con las reglas de la API: el del catálogo (la munición,
 * por pieza) por el multiplicador del material, el coste del material (fijo y por libra), la gran calidad (300 po en
 * armas, 150 en armaduras, 6 por pieza de munición; incluida en lo mágico y en el material que cuenta como de gran
 * calidad), la magia (2.000 po × bonificador² en armas, 1.000 en armaduras y entre 50 en munición; el bonificador suma el
 * equivalente de las aptitudes; por diez si es épico), los precios fijos de las aptitudes y el coste de encantar del material; los genéricos,
 * precio por nivel × nivel del conjuro (el 0 cuenta ½) × nivel de lanzador, más lo que cueste lanzarlo (su componente caro y sus PX) por
 * cada uso que da el objeto.
 */
export function desglosePrecio(pieza: PiezaTienda): LineaPrecio[] {
    const articulo = pieza.articulo;
    const cantidad = Math.max(1, Math.trunc(pieza.cantidad || 1));
    if (articulo.tipo === 'objeto') {
        // Gastado, en proporción a las cargas que le quedan (Guía del DM, pág. 199), como la API.
        const gastada = piezaGastada(pieza);
        const proporcion = gastada ? (pieza.cargasRestantes ?? 0) / (articulo.cargas ?? 1) : 1;
        const cargas = gastada ? `${pieza.cargasRestantes} de ${articulo.cargas} cargas` : '';
        const mejoras = pieza.aptitudes.filter((mejora) => mejora.Coste > 0)
            .map((mejora) => ({ etiqueta: mejora.Nombre, po: redondearCentesimas(mejora.Coste * cantidad) }));
        if (articulo.generico) {
            const detalle = [`conjuro de nivel ${pieza.nivelConjuro ?? 0}`, `NL ${pieza.nivelLanzador ?? 0}`, cargas].filter(Boolean).join(', ');
            const usos = articulo.generico.Usos_componente_caro ?? 0;
            const caro = componentesCaros(pieza.conjuro?.Coste_material, pieza.conjuro?.Coste_px) * usos;
            return [{ etiqueta: `${articulo.nombre} (${detalle})`,
                po: redondearCentesimas(valorPorNivelDeConjuro(articulo.generico.Precio_por_nivel, pieza.nivelConjuro, pieza.nivelLanzador ?? 0) * proporcion * cantidad) },
                ...(caro > 0 ? [{ etiqueta: usos > 1 ? `Lo que cuesta lanzarlo (×${usos})` : 'Lo que cuesta lanzarlo', po: redondearCentesimas(caro * proporcion * cantidad) }] : []),
                ...mejoras];
        }
        return [{ etiqueta: gastada ? `${articulo.nombre} (${cargas})` : articulo.nombre,
            po: redondearCentesimas((articulo.precio ?? 0) * proporcion * cantidad) }, ...mejoras];
    }
    const tipo = articulo.tipo;
    const porLote = tipo === 'municion' ? Math.max(1, articulo.lote) : 1;
    const coste = pieza.material ? pieza.costeMaterial : null;
    const multiplicador = coste?.Multiplicador_precio ?? 1;
    const pesoUnidad = (articulo.peso ?? 0) / porLote;
    const lineas: LineaPrecio[] = [];
    const sumar = (etiqueta: string, porUnidad: number) => {
        if (porUnidad !== 0)
            lineas.push({ etiqueta, po: redondearCentesimas(porUnidad * cantidad) });
    };
    sumar(`${articulo.nombre}${multiplicador !== 1 ? ` (×${formatoNumero(multiplicador)})` : ''}`, ((articulo.precio ?? 0) / porLote) * multiplicador);
    if (pieza.material && coste)
        sumar(pieza.material.Nombre, (coste.Coste ?? 0) + (coste.Coste_por_libra ?? 0) * pesoUnidad);
    const magica = esMagica(pieza);
    if ((pieza.granCalidad || magica || pieza.aptitudes.some((aptitud) => aptitud.Exige_gran_calidad)) && !(pieza.material?.Cuenta_como_gran_calidad && coste))
        sumar('Gran calidad', GRAN_CALIDAD[tipo]);
    const entreLote = tipo === 'municion' ? MUNICION_POR_LOTE_MAGICO : 1;
    const total = bonificadorTotal(pieza);
    if (total > 0) {
        const partes = [textoConSigno(pieza.bonificadorMejora), ...pieza.aptitudes.filter((a) => a.Modificador > 0)
            .map((a) => `${a.Nombre.toLowerCase()} ${textoConSigno(a.Modificador)}`)];
        sumar(`Bonificador ${textoConSigno(total)} (${partes.join(', ')})`, (MAGIA_POR_PUNTO[tipo] * total * total * (pasaDeLosTopes(pieza) ? PRECIO_EPICO : 1)) / entreLote);
    }
    if (magica && pieza.material && coste?.Coste_encantar)
        sumar(`Encantar ${pieza.material.Nombre.toLowerCase()}`, coste.Coste_encantar / entreLote);
    pieza.aptitudes.filter((a) => (a.Coste ?? 0) > 0).forEach((a) => sumar(a.Nombre, a.Coste / entreLote));
    return lineas;
}

/** El precio estimado de una pieza (todas sus unidades), en po (la suma de `desglosePrecio`). */
export function precioEstimado(pieza: PiezaTienda): number {
    return redondearCentesimas(desglosePrecio(pieza).reduce((total, linea) => total + linea.po, 0));
}

/** Lo que cuesta una unidad (para el precio máximo por pieza de la campaña). */
export function precioPorUnidad(pieza: PiezaTienda): number {
    return redondearCentesimas(precioEstimado(pieza) / Math.max(1, Math.trunc(pieza.cantidad || 1)));
}

/** El peso de una pieza (todas sus unidades), en libras; la munición pesa por lote. */
export function pesoEstimado(pieza: PiezaTienda): number {
    const peso = pieza.articulo.peso ?? 0;
    const porUnidad = pieza.articulo.tipo === 'municion' ? peso / Math.max(1, pieza.articulo.lote) : peso;
    const mejoras = pieza.aptitudes.reduce((total, aptitud) => total + (aptitud.Peso || 0), 0);
    return redondearCentesimas((porUnidad + mejoras) * Math.max(1, Math.trunc(pieza.cantidad || 1)));
}

/** Por qué no vale la pieza tal como está configurada (reglas de la Guía del DM y política de la campaña), o `null`. */
export function motivoPiezaNoValida(pieza: PiezaTienda, politica: PoliticaTienda = POLITICA_TIENDA_LIBRE, epico = false): string | null {
    if (pieza.articulo.tipo === 'objeto') {
        if (!politica.objetosMagicos && tieneMagia(pieza))
            return politica.sinMagia ?? 'Esta campaña no permite comprar objetos mágicos.';
        const unicas = pieza.aptitudes.filter((mejora) => mejora.Mejora_de_objeto?.Unica);
        if (unicas.length > 1)
            return `${unirLista(unicas.map((mejora) => `«${mejora.Nombre}»`), 'y')} no pueden ir en la misma pieza.`;
        const sinConjuro = pieza.aptitudes.find((mejora) => !mejoraValeCon(mejora.Mejora_de_objeto, pieza.conjuro));
        if (sinConjuro)
            return `«${sinConjuro.Nombre}» no vale con ese conjuro.`;
    }
    if (pieza.articulo.tipo !== 'objeto') {
        if (esAMedida(pieza) && !politica.aMedida)
            return 'Esta campaña no permite objetos a medida.';
        if (pieza.bonificadorMejora < 1 && pieza.aptitudes.some((aptitud) => !aptitud.Mundana))
            return 'Para añadir aptitudes, la pieza necesita al menos un +1.';
        const huerfana = pieza.aptitudes.find((aptitud) => !tieneSuPrevia(aptitud, pieza.aptitudes));
        if (huerfana)
            return `«${huerfana.Nombre}» pide antes ${unirLista(huerfana.Aptitudes_previas.map((previa) => `«${previa.Nombre}»`), 'o')}.`;
        if (!epico && bonificadorTotal(pieza) > BONIFICADOR_TOTAL_MAXIMO)
            return `El bonificador total no puede pasar de ${textoConSigno(BONIFICADOR_TOTAL_MAXIMO)}.`;
        if (!epico && esEpica(pieza))
            return `El equipo épico se compra desde el nivel ${NIVEL_EPICO}.`;
    }
    if (politica.precioMaximo !== null && precioPorUnidad(pieza) > politica.precioMaximo)
        return `Esta campaña no deja comprar piezas de más de ${textoPrecio(politica.precioMaximo)}.`;
    return faltaEnPieza(pieza);
}

export interface ResumenCompra {
    gastado: number;
    queda: number;
    peso: number;
    /** Si el dinero inicial vale (dentro del tope) y llega para todo. */
    alcanza: boolean;
    dentroDelTope: boolean;
}

export function resumenCompra(dineroInicial: number, piezas: PiezaTienda[], regla: ReglaDineroInicial, copias: CopiaLibro[] = []): ResumenCompra {
    const gastado = redondearCentesimas(piezas.reduce((acc, pieza) => acc + precioEstimado(pieza), 0)
        + copias.reduce((acc, copia) => acc + copia.precio.total, 0));
    const dinero = Math.max(0, dineroInicial || 0);
    return {
        gastado,
        queda: redondearCentesimas(dinero - gastado),
        peso: redondearCentesimas(piezas.reduce((acc, pieza) => acc + pesoEstimado(pieza), 0)),
        alcanza: gastado <= dinero,
        dentroDelTope: regla.maximo === null || dinero <= regla.maximo,
    };
}

/** La carga que lleva con ese peso, según su capacidad de carga: «carga ligera, hasta 76 lb»; vacío sin capacidad. */
export function textoCarga(peso: number, capacidad: Personaje['Capacidad_carga'] | null | undefined): string {
    const ligera = Number(capacidad?.Ligera) || 0;
    const media = Number(capacidad?.Media) || 0;
    const pesada = Number(capacidad?.Pesada) || 0;
    if (ligera <= 0)
        return '';
    if (peso <= ligera)
        return `carga ligera, hasta ${textoPeso(ligera)}`;
    if (peso <= media)
        return `carga media, hasta ${textoPeso(media)}`;
    if (peso <= pesada)
        return `carga pesada, hasta ${textoPeso(pesada)}`;
    return `pasa de su carga pesada (${textoPeso(pesada)})`;
}

/**
 * El precio máximo de una pieza de la política de la campaña (`precioMaximoPorObjeto`): po enteros, 0 o más; vacío,
 * negativo o algo que no es un número, sin tope (`null`). Lo usan el mapper de la API, el editor de la campaña y la tienda.
 */
export function normalizarPrecioMaximoPorPieza(value: unknown): number | null {
    const valor = toNumberOrNull(value);
    const entero = valor === null ? null : Math.trunc(valor);
    return entero !== null && entero >= 0 ? entero : null;
}

/** Lo que la tienda deja comprar según la política de la campaña (sin campaña, todo). */
export function politicaTienda(politica: Partial<CampaignCreationPolicy> | null | undefined): PoliticaTienda {
    if (!politica)
        return POLITICA_TIENDA_LIBRE;
    return {
        objetosMagicos: politica.permitirObjetosMagicos !== false,
        aMedida: politica.permitirObjetosAMedida !== false,
        precioMaximo: normalizarPrecioMaximoPorPieza(politica.precioMaximoPorObjeto),
        copiarConjuros: politica.permitirCopiarConjuros !== false,
    };
}

/** La nota del pie de la tienda: lo que la campaña no deja comprar (o vacío). */
export function notaPoliticaTienda(politica: PoliticaTienda): string {
    return [
        politica.objetosMagicos ? '' : politica.sinMagia ?? 'Esta campaña no permite objetos mágicos.',
        politica.aMedida ? '' : 'Esta campaña no permite objetos a medida.',
        politica.precioMaximo === null ? '' : `Como mucho ${textoPrecio(politica.precioMaximo)} por pieza.`,
    ].filter(Boolean).join(' ');
}

// Las pestañas del catálogo ---------------------------------------------------------------------------------------

/** De dónde salen las filas de una pestaña: un catálogo de la web o una búsqueda de objetos en la API. */
export type OrigenPestanaTienda = 'arma' | 'armadura' | 'municion' | 'objeto' | 'especifica' | 'libro';

export interface ContextoPestanasTienda {
    politica: PoliticaTienda;
    /** Si alguna de sus clases tiene libro de conjuros (`Conjuros.Libro` de la clase, no su nombre). */
    libro?: boolean;
}

/**
 * Una pestaña del catálogo de la tienda. Son una lista con condición: cada una dice si sale para este personaje y su
 * campaña (por ejemplo, las específicas solo si la campaña deja comprar objetos mágicos, y «Conjuros para el libro» si
 * alguna de sus clases tiene libro y la campaña deja copiarlos). Una pestaña nueva se añade aquí con su condición.
 */
export interface PestanaTienda {
    id: OrigenPestanaTienda;
    nombre: string;
    /** Las cabeceras de las dos cifras de cada fila (`ArticuloTienda.cifras`). */
    columnas: [string, string];
    sale: (contexto: ContextoPestanasTienda) => boolean;
}

export const PESTANAS_TIENDA: readonly PestanaTienda[] = [
    { id: 'arma', nombre: 'Armas', columnas: ['Daño', 'Crítico'], sale: () => true },
    { id: 'armadura', nombre: 'Armaduras y escudos', columnas: ['CA', 'Des. máx.'], sale: () => true },
    { id: 'municion', nombre: 'Munición', columnas: ['Para', 'Lote'], sale: () => true },
    { id: 'objeto', nombre: 'Objetos', columnas: ['Tipo', 'Ranura'], sale: () => true },
    { id: 'especifica', nombre: 'Armas y armaduras específicas', columnas: ['Base', 'Mejora'], sale: (c) => c.politica.objetosMagicos },
    { id: 'libro', nombre: 'Conjuros para el libro', columnas: ['Nivel', 'Escuela'], sale: (c) => !!c.libro && c.politica.copiarConjuros },
];

export function pestanasTienda(contexto: ContextoPestanasTienda): PestanaTienda[] {
    return PESTANAS_TIENDA.filter((pestana) => pestana.sale(contexto));
}

// El dinero inicial --------------------------------------------------------------------------------------------------

/**
 * Cómo se decide el dinero inicial (`dineroInicial` de la compra), por el NEP y con las reglas de la API: un PJ con NEP 1,
 * el oro inicial de su clase (los dados de la tabla 7-1 del Manual del jugador, el doble con la ventaja que duplica el
 * oro); con NEP 2 o más, la fila de su NEP en `Riqueza_por_nivel` (la única tabla: la web no lleva otra). Un PNJ, el valor
 * del equipo de un PNJ de su nivel (`Po_pnj` de la misma fila; Guía del DM, tabla 4-23 y pág. 199), también en el 1: su
 * NEP o, sin NEP, su nivel de personaje. Sin oro de clase, sin fila para su nivel (por encima de 20) o con la ventaja que
 * aumenta el oro, no hay tope. En una campaña que da el dinero con el que se empieza, ese: ni más ni menos, salvo con las
 * ventajas (el doble con NEP 1, o ese y más).
 */
export function reglaDineroInicial(contexto: ContextoDineroInicial, catalogos: Pick<EquipoCatalogos, 'Oro_inicial_por_clase' | 'Riqueza_por_nivel'>): ReglaDineroInicial {
    const nivel = contexto.nivelEfectivo > 0 ? contexto.nivelEfectivo : (contexto.nivelPersonaje ?? 0);
    return { ...reglaDelDinero(contexto, catalogos), epico: esEpico(nivel) };
}

function reglaDelDinero(contexto: ContextoDineroInicial, catalogos: Pick<EquipoCatalogos, 'Oro_inicial_por_clase' | 'Riqueza_por_nivel'>): ReglaDineroInicial {
    const nep = Math.max(1, Math.trunc(contexto.nivelEfectivo || 1));
    const libre = (descripcion: string): ReglaDineroInicial => ({ modo: 'libre', dados: null, multiplicador: 1, maximo: null, sugerido: 0, descripcion });
    if (contexto.pnj) {
        const nivel = Math.trunc((contexto.nivelEfectivo || 0) > 0 ? contexto.nivelEfectivo : (contexto.nivelPersonaje ?? 0));
        const valor = catalogos.Riqueza_por_nivel.find((fila) => fila.Nivel === nivel)?.Po_pnj ?? null;
        if (valor === null)
            return libre(`La Guía del DM no da el valor del equipo de un PNJ de nivel ${nivel}: pon el dinero que quieras darle.`);
        return {
            modo: 'riqueza', dados: null, multiplicador: 1, maximo: valor, sugerido: valor,
            descripcion: `Valor del equipo de un PNJ de nivel ${nivel} (Guía del DM, tabla 4-23).`,
        };
    }
    if (contexto.deLaCampana !== null && contexto.deLaCampana !== undefined) {
        const doble = contexto.duplicaOro && nep <= 1;
        const po = contexto.deLaCampana * (doble ? 2 : 1);
        const porVentaja = doble ? ', el doble por tu ventaja' : contexto.aumentaOro ? ', o más por tu ventaja' : '';
        return {
            modo: 'campana', dados: null, multiplicador: 1, minimo: po, maximo: contexto.aumentaOro ? null : po, sugerido: po,
            // Sin ventaja no hay nada que explicar: la cifra de arriba ya dice que es el de la campaña.
            descripcion: porVentaja ? `En esta campaña se empieza con ${textoPrecio(contexto.deLaCampana)}${porVentaja}.` : '',
        };
    }
    if (nep >= 2) {
        const riqueza = catalogos.Riqueza_por_nivel.find((fila) => fila.Nivel === nep);
        if (!riqueza)
            return libre(`La Guía del DM no da riqueza para un NEP ${nep}: pon el dinero que acuerdes con tu máster.`);
        return {
            modo: 'riqueza', dados: null, multiplicador: 1, maximo: riqueza.Po, sugerido: riqueza.Po,
            descripcion: `Riqueza de un personaje de NEP ${nep} (Guía del DM).`,
        };
    }
    if (contexto.aumentaOro)
        return libre('Tu ventaja aumenta el oro inicial: pon el dinero con el que empiezas.');
    const oro = oroDeSusClases(contexto.clases, catalogos.Oro_inicial_por_clase);
    if (!oro)
        return libre('Su clase no tiene oro inicial en la tabla: pon el dinero que acuerdes con tu máster.');
    const factor = contexto.duplicaOro ? 2 : 1;
    return {
        modo: 'dados',
        dados: oro.Dados,
        multiplicador: oro.Multiplicador * factor,
        maximo: oro.Maximo * factor,
        sugerido: 0,
        descripcion: `Oro inicial de ${oro.Clase.Nombre}: ${oro.Dados} × ${oro.Multiplicador} po${factor > 1 ? ', el doble por tu ventaja' : ''}.`,
    };
}

/** El oro de la primera de sus clases que lo tenga, por id (como la API) o, si no hay id, por nombre. */
function oroDeSusClases(clases: ContextoDineroInicial['clases'], tabla: EquipoCatalogos['Oro_inicial_por_clase']) {
    const candidatas = tabla.filter((fila) => clases.some((clase) =>
        (clase.Id && clase.Id > 0) ? clase.Id === fila.Clase.Id : normalizarTexto(clase.Nombre) === normalizarTexto(fila.Clase.Nombre)));
    return candidatas.sort((a, b) => a.Clase.Id - b.Clase.Id)[0] ?? null;
}

/** La pieza que nombra el `field` de un error de la compra («piezas[2].cantidad» → 2), o `null` si no nombra ninguna. */
export function indicePiezaDelCampo(campo: unknown): number | null {
    return indiceDelCampo(campo, 'piezas');
}

/** El conjuro copiado que nombra el `field` de un error de la compra («conjurosLibro[1].idConjuro» → 1), o `null`. */
export function indiceConjuroLibroDelCampo(campo: unknown): number | null {
    return indiceDelCampo(campo, 'conjurosLibro');
}

function indiceDelCampo(campo: unknown, lista: string): number | null {
    const encontrado = `${campo ?? ''}`.match(new RegExp(`^${lista}\\[(\\d+)\\]`));
    return encontrado ? Number(encontrado[1]) : null;
}

/** Tira los dados del oro inicial («6d4» × 10); `aleatorio` da un número en [0, 1), como `Math.random`. */
export function tirarOroInicial(regla: ReglaDineroInicial, aleatorio: () => number = Math.random): number {
    const partes = `${regla.dados ?? ''}`.trim().toLowerCase().match(/^(\d+)d(\d+)$/);
    if (!partes)
        return regla.sugerido;
    const [cuantos, caras] = [Number(partes[1]), Number(partes[2])];
    let suma = 0;
    for (let i = 0; i < cuantos; i++)
        suma += Math.floor(aleatorio() * caras) + 1;
    return suma * regla.multiplicador;
}

/** El cuerpo de `PUT /personajes/{id}/equipo`, con los conjuros que copia al libro si los hay. */
export function construirCompra(dineroInicial: number, piezas: PiezaTienda[], copias: CopiaLibro[] = []): PersonajeCompraRequestDto {
    return {
        dineroInicial: redondearCentesimas(Math.max(0, dineroInicial || 0)),
        ...(copias.length > 0 ? { conjurosLibro: copias.map((copia) => ({ idConjuro: copia.conjuro.Id, idClase: copia.idClase })) } : {}),
        piezas: piezas.map((pieza) => {
            const dto: PersonajeCompraPiezaDto = {
                tipo: pieza.articulo.tipo,
                id: pieza.articulo.id,
                cantidad: Math.max(1, Math.trunc(pieza.cantidad || 1)),
                equipado: pieza.equipado,
            };
            if (pieza.aptitudes.length > 0)
                dto.encantamientos = pieza.aptitudes.map((aptitud) => ({ id: aptitud.Id, cabeza: 1 }));
            if (pieza.articulo.tipo !== 'objeto') {
                if (pieza.granCalidad)
                    dto.granCalidad = true;
                if (pieza.bonificadorMejora > 0)
                    dto.bonificadorMejora = Math.min(MEJORA_EPICA_MAXIMA, Math.trunc(pieza.bonificadorMejora));
                if (pieza.material)
                    dto.idMaterial = pieza.material.Id;
            }
            if (pieza.articulo.generico && pieza.idConjuro) {
                dto.idConjuro = pieza.idConjuro;
                dto.nivelConjuro = pieza.nivelConjuro ?? 0;
                dto.nivelLanzador = pieza.nivelLanzador ?? 1;
            }
            if (piezaGastada(pieza))
                dto.cargasRestantes = Math.trunc(pieza.cargasRestantes ?? 0);
            return dto;
        }),
    };
}

/** El cuerpo de una pieza que no lleva nadie puesta: la de una tienda, un encargo o un tesoro. */
export function piezaSuelta(pieza: PiezaTienda): Omit<PersonajeCompraPiezaDto, 'equipado'> {
    const { equipado: _equipado, ...suelta } = construirCompra(0, [pieza]).piezas[0];
    return suelta;
}
