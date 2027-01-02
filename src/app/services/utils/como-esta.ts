import {
    CambioDePuntos, ComoEsta, ComoEstaDelGrupo, ConjurosDelDia, ConjurosGastados, ConjurosPreparados, ConsultaDeDescanso, EstadoDelCatalogo, LoRecuperado,
    NoGastado, UsoDelDia, UsoGastado,
} from 'src/app/interfaces/como-esta';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { CARACTERISTICAS } from 'src/app/interfaces/caracteristica';
import { NOMBRES_CARACTERISTICAS } from './caracteristicas';
import { textoTotal } from './dados';
import { mayusculaInicial } from './formato-registros';
import { normalizarTexto, textosNoVacios, toArray, toInt, toIntOrNull, toNullableText, toText } from './normalizacion';

/*
 * Cómo está un personaje: la lectura de lo que da la API, sus frases y lo que se manda al gastar o recuperar algo. Las
 * listas se mandan enteras (contrato: «Sustituye»). Las reglas son de la API.
 */

// La lectura

const objeto = (valor: unknown): Record<string, any> => valor && typeof valor === 'object' && !Array.isArray(valor) ? valor as Record<string, any> : {};

/** `{ fuerza: 2 }`, sin las que no han perdido nada. */
function puntos(valor: unknown): Record<string, number> {
    return Object.fromEntries(Object.entries(objeto(valor)).map(([clave, n]) => [clave, toInt(n)] as const).filter(([, n]) => n > 0));
}

const origen = (valor: any): UsoGastado['de'] => valor?.tipo ? { tipo: toText(valor.tipo), id: toInt(valor.id) } : null;

function leerConjurosGastados(valor: unknown): ConjurosGastados[] {
    return toArray<any>(valor).filter((x) => !!x?.clase).map((x) => ({
        clase: toText(x.clase), prepara: x.prepara === true,
        niveles: Object.fromEntries(Object.entries(objeto(x.niveles)).map(([nivel, suyos]) => [nivel, Array.isArray(suyos) ? suyos.map((c) => toText(c)) : toInt(suyos)])),
        ...(Object.keys(objeto(x.dominio)).length > 0 ? { dominio: Object.fromEntries(Object.entries(objeto(x.dominio)).map(([nivel, c]) => [nivel, toText(c)])) } : {}),
    }));
}

/** `comoEsta`, o `null` si no llega (a quien no apunta en su ficha, o con una API anterior). */
export function leerComoEsta(valor: any): ComoEsta | null {
    if (!valor || typeof valor !== 'object' || typeof valor.pg !== 'number')
        return null;
    return {
        situacion: toText(valor.situacion) || 'activo',
        pg: toInt(valor.pg),
        pgMaximos: toInt(valor.pgMaximos),
        noLetal: toInt(valor.noLetal),
        temporales: toInt(valor.temporales),
        nivelesNegativos: toInt(valor.nivelesNegativos),
        estados: toArray<any>(valor.estados).filter((x) => !!x?.estado)
            .map((x) => ({ estado: toText(x.estado), nombre: toText(x.nombre) || toText(x.estado), quedanSegundos: toIntOrNull(x.quedanSegundos), de: toNullableText(x.de) })),
        encima: toArray<any>(valor.encima).filter((x) => !!x?.id)
            .map((x) => ({ id: toText(x.id), conjuro: toText(x.conjuro), nivelLanzador: toIntOrNull(x.nivelLanzador), quedanSegundos: toIntOrNull(x.quedanSegundos) })),
        pendiente: toArray<any>(valor.pendiente).filter((x) => !!x?.id)
            .map((x) => ({ id: toText(x.id), nombre: toText(x.nombre), quedanSegundos: toIntOrNull(x.quedanSegundos) })),
        caracteristicasDanadas: puntos(valor.caracteristicasDanadas),
        caracteristicasConsumidas: puntos(valor.caracteristicasConsumidas),
        conjuros: valor.conjuros && typeof valor.conjuros === 'object' ? valor.conjuros : null,
        conjurosGastados: leerConjurosGastados(valor.conjurosGastados),
        usosGastados: toArray<any>(valor.usosGastados).filter((x) => !!x?.nombre).map((x) => ({
            nombre: toText(x.nombre), de: origen(x.de), gastados: toInt(x.gastados), alDia: toIntOrNull(x.alDia), ...(x.porSemana === true ? { porSemana: true } : {}),
        })),
        otros: toArray<any>(valor.otros).filter((x) => !!x?.nombre).map((x) => ({ nombre: toText(x.nombre), quedanSegundos: toIntOrNull(x.quedanSegundos) })),
        usos: Array.isArray(valor.usos) ? valor.usos.filter((x: any) => !!x?.nombre).map((x: any): UsoDelDia => ({
            nombre: toText(x.nombre), de: origen(x.de), alDia: toIntOrNull(x.alDia), porSemana: x.porSemana === true, gastados: toInt(x.gastados), quedan: toInt(x.quedan),
        })) : null,
        conjurosAlDia: Array.isArray(valor.conjurosAlDia) ? valor.conjurosAlDia.filter((x: any) => !!x?.clase).map((x: any): ConjurosDelDia => ({
            clase: toText(x.clase), prepara: x.prepara === true, arcanos: x.arcanos === true,
            niveles: toArray<any>(x.niveles).map((n) => ({
                nivel: toInt(n?.nivel), alDia: toInt(n?.alDia), gastados: toInt(n?.gastados),
                dominio: n?.dominio ? { alDia: toInt(n.dominio.alDia), gastados: toInt(n.dominio.gastados) } : null,
            })),
        })) : null,
    };
}

/** Si la API admite apuntar lo que le pasa (`cambio`): la misma que dice lo que tiene para gastar. */
export const admiteCambios = (como: ComoEsta | null): boolean => !!como?.usos;

export function leerRecupera(valor: any): LoRecuperado | null {
    if (!valor || typeof valor !== 'object')
        return null;
    return {
        pg: toInt(valor.pg), noLetal: toInt(valor.noLetal), caracteristicas: puntos(valor.caracteristicas), conjuros: leerConjurosGastados(valor.conjuros),
        usos: toArray<any>(valor.usos).map((x) => ({ nombre: toText(x?.nombre), de: origen(x?.de), gastados: toInt(x?.gastados), alDia: null })),
        estados: toArray<any>(valor.estados).map((x) => ({ nombre: toText(x?.nombre), queda: toNullableText(x?.queda) })),
        seAcaba: textosNoVacios(valor.seAcaba), leToca: textosNoVacios(valor.leToca),
    };
}

/** `POST /personajes/{id}/descanso/consulta`. */
export function leerConsultaDeDescanso(valor: any): ConsultaDeDescanso | null {
    const comoEsta = leerComoEsta(valor?.comoEsta);
    const recupera = leerRecupera(valor?.recupera);
    return comoEsta && recupera ? { comoEsta, recupera } : null;
}

export function leerNoGastados(valor: unknown): NoGastado[] {
    return toArray<any>(valor).map((x) => ({
        idPersonajeEquipo: toInt(x?.idPersonajeEquipo), nombre: toText(x?.nombre), cantidad: toInt(x?.cantidad), motivo: toText(x?.motivo),
    }));
}

/** `GET /estados`. */
export function leerEstados(valor: unknown): EstadoDelCatalogo[] {
    return toArray<any>(valor).filter((x) => !!x?.clave).map((x) => ({
        clave: toText(x.clave), nombre: toText(x.nombre), descripcion: toText(x.descripcion), manual: toText(x.manual), pagina: `${x.pagina ?? ''}`, seApunta: x.seApunta === true,
    }));
}

/** `GET /campanas/{id}/fichas/como-estan`. */
export function leerComoEstan(valor: any): ComoEstaDelGrupo[] {
    return toArray<any>(valor?.personajes).flatMap((x) => {
        const comoEsta = leerComoEsta(x?.comoEsta);
        return comoEsta ? [{
            idPersonaje: toInt(x.idPersonaje), nombre: toText(x.nombre), pnj: x.pnj === true, comoEsta,
            sesion: x.sesion ? { numero: toInt(x.sesion.numero), version: toText(x.sesion.version) } : null,
            clases: toArray<any>(x.clases).map((c) => ({ nombre: toText(c?.nombre), nivel: toInt(c?.nivel) })),
            admiteCambios: Array.isArray(x.clases),
        }] : [];
    });
}

// Las frases

const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
/** Lo que dura un asalto (*Manual del jugador*, pág. 138). */
const ASALTO = 6;

/** Las unidades en las que se dice cuánto dura algo. */
export const UNIDADES_DE_TIEMPO = [
    { clave: 'asaltos', nombre: 'Asaltos', segundos: ASALTO },
    { clave: 'minutos', nombre: 'Minutos', segundos: MINUTO },
    { clave: 'horas', nombre: 'Horas', segundos: HORA },
    { clave: 'dias', nombre: 'Días', segundos: DIA },
] as const;

const cuantos = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

/** «1 h 20 min», «3 días 4 h», «5 asaltos»: con dos unidades como mucho. */
export function textoDeTiempo(segundos: number): string {
    const s = Math.max(0, Math.trunc(segundos));
    if (s < MINUTO)
        return cuantos(Math.ceil(s / ASALTO), 'asalto', 'asaltos');
    const dias = Math.floor(s / DIA);
    const horas = Math.floor(s % DIA / HORA);
    const minutos = Math.floor(s % HORA / MINUTO);
    const partes = [dias ? cuantos(dias, 'día', 'días') : '', horas ? `${horas} h` : '', !dias && minutos ? `${minutos} min` : ''];
    return partes.filter(Boolean).join(' ');
}

/** En qué unidad se dice mejor: la mayor que lo divide entero o, si no, los minutos (o los asaltos). */
export function enSuUnidad(segundos: number): { unidad: string; cuantas: number; } {
    const entera = [...UNIDADES_DE_TIEMPO].reverse().find((u) => segundos >= u.segundos && segundos % u.segundos === 0);
    const unidad = entera ?? (segundos > HORA ? UNIDADES_DE_TIEMPO[1] : UNIDADES_DE_TIEMPO[0]);
    return { unidad: unidad.clave, cuantas: Math.max(1, Math.floor(segundos / unidad.segundos)) };
}

export const CARACTERISTICAS_QUE_SE_PIERDEN = CARACTERISTICAS.map((clave) => ({ clave: clave.toLowerCase(), nombre: NOMBRES_CARACTERISTICAS[clave] }));

export const nombreDeCaracteristica = (clave: string): string => CARACTERISTICAS_QUE_SE_PIERDEN.find((c) => c.clave === clave)?.nombre ?? clave;

/** «Moribundo», «Estable»…; vacío, si está activo. */
export const textoDeSituacion = (situacion: string): string => situacion === 'activo' ? '' : mayusculaInicial(situacion);

export const estaMuerto = (como: ComoEsta): boolean => como.situacion === 'muerto';
/** Se desangra: no puede descansar hasta que lo estabilicen. */
export const seDesangra = (como: ComoEsta): boolean => como.situacion === 'moribundo';

/** La clase de lo que se ha apuntado, para saber qué se cambia al pulsarlo. */
export type TipoDeChip = 'estados' | 'encima' | 'pendiente' | 'otros' | 'caracteristicasDanadas' | 'caracteristicasConsumidas' | 'nivelesNegativos';

/** Un estado o un efecto de los que lleva: su nombre, cuánto le queda y cuál es. */
export interface ChipDeEstado {
    id: string;
    tipo: TipoDeChip;
    /** El sitio que ocupa en su lista o, de una característica, su clave. */
    cual: number | string;
    texto: string;
    nota: string;
    quedanSegundos: number | null;
    /** De una característica o de los niveles negativos, cuántos. */
    cuantos: number;
    /** De qué le viene, para quien lo pregunta. */
    ayuda: string;
}

export function chipsDeEstado(como: ComoEsta): ChipDeEstado[] {
    const conTiempo = (tipo: TipoDeChip, cual: number, texto: string, quedanSegundos: number | null, ayuda = '', alAcabar = ''): ChipDeEstado => ({
        id: `${tipo}-${cual}`, tipo, cual, texto, quedanSegundos, cuantos: 0, ayuda,
        nota: quedanSegundos === null ? '' : quedanSegundos === 0 ? alAcabar : textoDeTiempo(quedanSegundos),
    });
    const perdida = (tipo: 'caracteristicasDanadas' | 'caracteristicasConsumidas', nota: string): ChipDeEstado[] => Object.entries(como[tipo]).map(([clave, n]) => ({
        id: `${tipo}-${clave}`, tipo, cual: clave, texto: `${nombreDeCaracteristica(clave)} −${n}`, nota, quedanSegundos: null, cuantos: n, ayuda: '',
    }));
    return [
        ...como.estados.map((e, i) => conTiempo('estados', i, e.nombre, e.quedanSegundos, e.de ? `Por ${e.de}` : '')),
        ...como.encima.map((e, i) => conTiempo('encima', i, e.conjuro, e.quedanSegundos, e.nivelLanzador ? `Nivel de lanzador ${e.nivelLanzador}` : '')),
        ...como.pendiente.map((e, i) => conTiempo('pendiente', i, e.nombre, e.quedanSegundos, '', 'Le toca salvación')),
        ...perdida('caracteristicasDanadas', ''),
        ...perdida('caracteristicasConsumidas', 'consumida'),
        ...(como.nivelesNegativos > 0 ? [{
            id: 'nivelesNegativos', tipo: 'nivelesNegativos' as const, cual: 0, texto: cuantos(como.nivelesNegativos, 'nivel negativo', 'niveles negativos'),
            nota: '', quedanSegundos: null, cuantos: como.nivelesNegativos, ayuda: '',
        }] : []),
        ...como.otros.map((e, i) => conTiempo('otros', i, e.nombre, e.quedanSegundos)),
    ];
}

/** Cuántos conjuros ha gastado, con los de dominio. */
export function conjurosQueHaGastado(gastados: readonly ConjurosGastados[]): number {
    return gastados.reduce((total, x) => total + Object.values(x.niveles).reduce<number>((n, suyos) => n + (Array.isArray(suyos) ? suyos.length : suyos), 0)
        + Object.keys(x.dominio ?? {}).length, 0);
}

/** Lo gastado, en una línea («7 conjuros», «3 aptitudes») y dónde se ve. */
export interface ResumenDeGastado {
    texto: string;
    donde: 'magia' | 'capacidades';
}

export function resumenDeGastado(como: ComoEsta): ResumenDeGastado[] {
    const conjuros = conjurosQueHaGastado(como.conjurosGastados);
    const aptitudes = como.usosGastados.filter((u) => u.de && u.de.tipo !== 'objeto').length;
    const objetos = como.usosGastados.filter((u) => u.de?.tipo === 'objeto').length;
    return [
        ...(conjuros > 0 ? [{ texto: cuantos(conjuros, 'conjuro', 'conjuros'), donde: 'magia' as const }] : []),
        // Sin `de`, los puntos de poder: una reserva con su nombre.
        ...como.usosGastados.filter((u) => !u.de && u.gastados > 0).map((u) => ({ texto: `${u.gastados} ${u.nombre.toLowerCase()}`, donde: 'magia' as const })),
        ...(aptitudes > 0 ? [{ texto: cuantos(aptitudes, 'aptitud', 'aptitudes'), donde: 'capacidades' as const }] : []),
        ...(objetos > 0 ? [{ texto: cuantos(objetos, 'objeto', 'objetos'), donde: 'capacidades' as const }] : []),
    ];
}

/** Lo que llenan la vida y el daño no letal en la barra, en tanto por ciento. */
export function partesDeLaBarra(como: ComoEsta): { vida: number; noLetal: number; } {
    if (como.pgMaximos < 1)
        return { vida: 0, noLetal: 0 };
    const parte = (n: number) => Math.min(100, Math.max(0, n / como.pgMaximos * 100));
    const noLetal = parte(Math.min(como.noLetal, Math.max(0, como.pg)));
    return { vida: parte(como.pg) - noLetal, noLetal };
}

/** En cuántos puntos de golpe se queda, si es una resta o una suma; `null` cuando depende de una regla, que es de la API. */
export function enCuantosQueda(como: ComoEsta, cambio: CambioDePuntos): number | null {
    if (cambio.dano && !cambio.cura && !cambio.temporales && como.temporales < 1)
        return como.pg - cambio.dano;
    if (cambio.cura && !cambio.dano && como.pg >= 0)
        return Math.min(como.pgMaximos, como.pg + cambio.cura);
    return null;
}

// El descanso

/** Una línea de lo que trae un descanso: «Puntos de golpe», «33 → 46». */
export interface LineaDeDescanso {
    que: string;
    cuanto: string;
}

const nombreDelEstado = (como: ComoEsta, clave: string): string => como.estados.find((e) => e.estado === clave)?.nombre ?? clave;

/** «33 → 46», con su menos tipográfico. */
export const deUnoAOtro = (a: number, b: number): string => `${textoTotal(a)} → ${textoTotal(b)}`;

/** Lo que trae un descanso, antes de apuntarlo: lo que recupera, lo que se le acaba o le sigue durando y lo que no se cura así. */
export function leDevuelveElDescanso(antes: ComoEsta, { comoEsta: luego, recupera }: ConsultaDeDescanso): { recupera: LineaDeDescanso[]; pasa: LineaDeDescanso[]; noSeCura: LineaDeDescanso[]; } {
    const conjuros = conjurosQueHaGastado(recupera.conjuros);
    const dura = [...luego.encima.map((e) => ({ que: e.conjuro, s: e.quedanSegundos })), ...luego.estados.map((e) => ({ que: e.nombre, s: e.quedanSegundos })),
        ...luego.otros.map((e) => ({ que: e.nombre, s: e.quedanSegundos })), ...luego.pendiente.map((e) => ({ que: e.nombre, s: e.quedanSegundos }))];
    return {
        recupera: [
            ...(luego.pg !== antes.pg ? [{ que: 'Puntos de golpe', cuanto: deUnoAOtro(antes.pg, luego.pg) }] : []),
            ...(luego.noLetal !== antes.noLetal ? [{ que: 'Daño no letal', cuanto: deUnoAOtro(antes.noLetal, luego.noLetal) }] : []),
            ...(conjuros > 0 ? [{ que: 'Conjuros', cuanto: `${conjuros}` }] : []),
            ...recupera.usos.map((u) => ({ que: u.nombre, cuanto: `${u.gastados}` })),
            ...Object.keys(recupera.caracteristicas).map((c) => ({
                que: `${nombreDeCaracteristica(c)} dañada`, cuanto: deUnoAOtro(antes.caracteristicasDanadas[c] ?? 0, luego.caracteristicasDanadas[c] ?? 0),
            })),
            ...recupera.estados.map((e) => ({ que: e.nombre, cuanto: e.queda ? `Queda ${nombreDelEstado(luego, e.queda).toLowerCase()}` : 'Se le pasa' })),
        ],
        pasa: [
            ...recupera.seAcaba.map((que) => ({ que, cuanto: 'Se acaba' })),
            ...recupera.leToca.map((que) => ({ que, cuanto: 'Le toca salvación' })),
            ...dura.filter((d) => d.s !== null && d.s > 0 && !recupera.leToca.includes(d.que)).map((d) => ({ que: d.que, cuanto: `Le queda ${textoDeTiempo(d.s!)}` })),
        ],
        noSeCura: [
            ...(luego.nivelesNegativos > 0 ? [{ que: luego.nivelesNegativos === 1 ? 'Nivel negativo' : 'Niveles negativos', cuanto: `${luego.nivelesNegativos}` }] : []),
            ...Object.entries(luego.caracteristicasConsumidas).map(([c, n]) => ({ que: `${nombreDeCaracteristica(c)} consumida`, cuanto: `${n}` })),
        ],
    };
}

/** Lo mismo, en una línea, para quien descansa con el grupo: «Recupera 7 conjuros · Deja de estar fatigado». */
export function resumenDelDescanso(antes: ComoEsta, { comoEsta: luego, recupera }: ConsultaDeDescanso): string {
    const gastado = resumenDeGastado({ ...antes, conjurosGastados: recupera.conjuros, usosGastados: recupera.usos }).map((g) => g.texto);
    const partes = [
        ...(gastado.length > 0 ? [`Recupera ${unirLista(gastado, 'y')}`] : []),
        ...(antes.noLetal > 0 && luego.noLetal < 1 ? ['Se le pasa el daño no letal'] : []),
        ...recupera.estados.map((e) => e.queda ? `Queda ${nombreDelEstado(luego, e.queda).toLowerCase()}` : `Deja de estar ${e.nombre.toLowerCase()}`),
        ...Object.keys(recupera.caracteristicas).map((c) => `Recupera ${nombreDeCaracteristica(c)}`),
        ...(recupera.leToca.length > 0 ? [`Le toca salvación: ${unirLista(recupera.leToca, 'y')}`] : []),
    ];
    return partes.join(' · ') || (antes.pg >= antes.pgMaximos ? 'Ya está entero' : '');
}

// Los conjuros

const esPorNivel = (valor: Record<string, unknown>): boolean => Object.keys(valor).every((clave) => /^\d+$/.test(clave) || clave === 'dominio');

function preparadosDe(valor: unknown): ConjurosPreparados {
    const { dominio, ...niveles } = objeto(valor);
    return {
        niveles: Object.fromEntries(Object.entries(niveles).filter(([, suyos]) => Array.isArray(suyos)).map(([nivel, suyos]) => [nivel, (suyos as unknown[]).map((c) => toText(c))])),
        dominio: Object.fromEntries(Object.entries(objeto(dominio)).map(([nivel, c]) => [nivel, toText(c)])),
    };
}

/** Si se sabe qué conjuros lleva preparados. */
export const sabeLosPreparados = (como: ComoEsta): boolean => Object.keys(como.conjuros ?? {}).length > 0;

/** Lo que lleva preparado de una clase; `null`, si no se sabe. Sin clase de por medio, es de la única que prepara. */
export function preparadosDeLaClase(como: ComoEsta, clase: string): ConjurosPreparados | null {
    if (!sabeLosPreparados(como))
        return null;
    const conjuros = como.conjuros!;
    if (esPorNivel(conjuros))
        return (como.conjurosAlDia ?? []).find((c) => c.prepara)?.clase === clase || !como.conjurosAlDia ? preparadosDe(conjuros) : null;
    const suya = Object.keys(conjuros).find((nombre) => normalizarTexto(nombre) === normalizarTexto(clase));
    return suya ? preparadosDe(conjuros[suya]) : null;
}

/** `conjuros` con lo que prepara de una clase cambiado: por clase, si prepara con más de una. */
export function conLosPreparados(como: ComoEsta, clase: string, suyos: ConjurosPreparados): Record<string, unknown> {
    const queLanzan = como.conjurosAlDia ?? [];
    const enElDto = (p: ConjurosPreparados) => ({
        ...Object.fromEntries(Object.entries(p.niveles).filter(([, lista]) => lista.length > 0)),
        ...(Object.keys(p.dominio).length > 0 ? { dominio: p.dominio } : {}),
    });
    if (queLanzan.length < 2)
        return enElDto(suyos);
    const todos = queLanzan.filter((c) => c.prepara).map(({ clase: otra }) => [otra, otra === clase ? suyos : preparadosDeLaClase(como, otra)] as const);
    return Object.fromEntries(todos.filter((par): par is readonly [string, ConjurosPreparados] => par[1] !== null).map(([otra, p]) => [otra, enElDto(p)]));
}

/** Un conjuro preparado, gastado o no. Los iguales van uno por uno: gastar uno deja los demás. */
export interface ConjuroPreparado {
    id: string;
    nombre: string;
    gastado: boolean;
    dominio: boolean;
}

/** Lo que lleva de un nivel, gastado y sin gastar. Lo gastado que ya no está entre los preparados también sale. */
export function conjurosDelNivel(como: ComoEsta, clase: string, nivel: number): ConjuroPreparado[] {
    const clave = `${nivel}`;
    const preparados = preparadosDeLaClase(como, clase);
    const gastado = como.conjurosGastados.find((g) => normalizarTexto(g.clase) === normalizarTexto(clase));
    const nombres = preparados?.niveles[clave] ?? [];
    const quedan = [...(Array.isArray(gastado?.niveles[clave]) ? gastado!.niveles[clave] as string[] : [])];
    const suyos = nombres.map((nombre) => {
        const sitio = quedan.findIndex((g) => normalizarTexto(g) === normalizarTexto(nombre));
        if (sitio >= 0)
            quedan.splice(sitio, 1);
        return { nombre, gastado: sitio >= 0, dominio: false };
    });
    const deDominio = preparados?.dominio[clave] ?? gastado?.dominio?.[clave];
    return [
        ...suyos, ...quedan.map((nombre) => ({ nombre, gastado: true, dominio: false })),
        ...(deDominio ? [{ nombre: deDominio, gastado: !!gastado?.dominio?.[clave], dominio: true }] : []),
    ].map((c, i) => ({ id: `${clave}-${i}`, ...c }));
}

/** Los gastados, con uno más o uno menos: el preparado, con su nombre; quien no prepara, con un espacio. */
export function conConjuroGastado(como: ComoEsta, clase: ConjurosDelDia, nivel: number, gasta: boolean, conjuro: { nombre: string; dominio: boolean; } | null): ConjurosGastados[] {
    const clave = `${nivel}`;
    const es = (g: ConjurosGastados) => normalizarTexto(g.clase) === normalizarTexto(clase.clase);
    const suyo: ConjurosGastados = como.conjurosGastados.find(es) ?? { clase: clase.clase, prepara: clase.prepara, niveles: {} };
    const niveles = { ...suyo.niveles };
    const dominio = { ...suyo.dominio };
    if (conjuro?.dominio) {
        if (gasta)
            dominio[clave] = conjuro.nombre;
        else
            delete dominio[clave];
    } else if (conjuro) {
        const lista = [...(Array.isArray(niveles[clave]) ? niveles[clave] as string[] : [])];
        const sitio = lista.findIndex((g) => normalizarTexto(g) === normalizarTexto(conjuro.nombre));
        if (gasta)
            lista.push(conjuro.nombre);
        else if (sitio >= 0)
            lista.splice(sitio, 1);
        niveles[clave] = lista;
    } else {
        niveles[clave] = Math.max(0, (typeof niveles[clave] === 'number' ? niveles[clave] as number : 0) + (gasta ? 1 : -1));
    }
    const limpios = Object.fromEntries(Object.entries(niveles).filter(([, suyos]) => Array.isArray(suyos) ? suyos.length > 0 : suyos > 0));
    const { dominio: _antes, ...resto } = suyo;
    const nuevo: ConjurosGastados = { ...resto, niveles: limpios, ...(Object.keys(dominio).length > 0 ? { dominio } : {}) };
    return [...como.conjurosGastados.filter((g) => !es(g)), ...(Object.keys(limpios).length > 0 || nuevo.dominio ? [nuevo] : [])];
}

// Lo que tiene para gastar

/** Sus clases con sitio para algún conjuro cada día. */
export const clasesQueLanzan = (como: ComoEsta): ConjurosDelDia[] => (como.conjurosAlDia ?? []).filter((c) => c.niveles.some((n) => n.alDia > 0 || n.dominio));

/** Si lanza conjuros; en la lectura del grupo, que no dice sus clases, se sabe por los que ha gastado. */
export const lanzaConjuros = (como: ComoEsta): boolean => clasesQueLanzan(como).length > 0 || como.conjurosGastados.length > 0;

/** Lo que gasta de algo suyo: una aptitud, un rasgo, una dote o una pieza. */
export const usosDeLoSuyo = (como: ComoEsta): UsoDelDia[] => (como.usos ?? []).filter((u) => u.de);

/** Las reservas que no salen de nada suyo: los puntos de poder. */
export const reservas = (como: ComoEsta): UsoDelDia[] => (como.usos ?? []).filter((u) => !u.de);

// Los usos

/** Si dos apuntes son del mismo uso: de dónde sale o, de una pieza o sin saberlo, también cómo se llama. */
export function esElMismoUso(a: Pick<UsoGastado, 'nombre' | 'de'>, b: Pick<UsoGastado, 'nombre' | 'de'>): boolean {
    const mismoNombre = normalizarTexto(a.nombre) === normalizarTexto(b.nombre);
    if (!a.de || !b.de)
        return !a.de && !b.de && mismoNombre;
    return a.de.tipo === b.de.tipo && a.de.id === b.de.id && (a.de.tipo !== 'objeto' || mismoNombre);
}

/** Lo gastado, con tantos más (o menos) de un uso. */
export function conUsoGastado(como: ComoEsta, uso: UsoDelDia, mas: number): UsoGastado[] {
    const eran = como.usosGastados.find((g) => esElMismoUso(g, uso))?.gastados ?? 0;
    const gastados = Math.max(0, eran + mas);
    return [
        ...como.usosGastados.filter((g) => !esElMismoUso(g, uso)),
        ...(gastados > 0 ? [{ nombre: uso.nombre, de: uso.de, gastados, alDia: uso.alDia, ...(uso.porSemana ? { porSemana: true } : {}) }] : []),
    ];
}
