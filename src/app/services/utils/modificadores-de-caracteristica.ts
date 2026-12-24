import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeBonificadorCondicional } from 'src/app/interfaces/personaje';
import { PersonajeParteDto } from 'src/app/interfaces/personajes-api';
import { ModificadorDeCaracteristica } from 'src/app/interfaces/modificador-de-caracteristica';
import { CifraFichaObjetivo } from 'src/app/interfaces/equipo';
import { apilarPorTipo } from 'src/app/services/utils/bonificadores-apilados';
import { caracteristicaPorTexto, caracteristicasPerdidasDe } from 'src/app/services/utils/caracteristicas';
import { idNombre, normalizarTexto, toArray, toBoolean, toInt, toIntOrNull, toNullableText, toNumber, toText } from 'src/app/services/utils/normalizacion';

/**
 * Lo que una aptitud, un rasgo o una dote suma a una cifra con el modificador de una característica (Gracia divina, el
 * Carisma a las salvaciones; Reflejos intuitivos, la Inteligencia en lugar de la Destreza). La misma regla que la ficha de
 * la API (`utils/modificadores_de_caracteristica.py`), con los mismos casos en sus pruebas. No se guarda con el personaje.
 * Contrato: `docs/publica/endpoints/personajes.md`.
 */

/** La característica normal de cada cifra, la que cede con `En_lugar`; la de una habilidad es la suya. */
const NORMAL: Partial<Record<CifraFichaObjetivo, string>> = {
    fortaleza: 'Constitución', reflejos: 'Destreza', voluntad: 'Sabiduría', iniciativa: 'Destreza', presa: 'Fuerza', ca: 'Destreza',
};
const DE_SALVACIONES: readonly CifraFichaObjetivo[] = ['salvaciones', 'fortaleza', 'reflejos', 'voluntad'];

/** Los de siempre, para apilar, y los que solo cuentan en un caso. */
interface Candidato {
    idTipo: number;
    apila: boolean;
    valor: number;
    tipo: string;
    cuentaToque: boolean;
    cuentaDesprevenido: boolean;
    origen: string;
    modificador: ModificadorDeCaracteristica;
}

/** Los `Modificadores_de_caracteristica` de un elemento de la API o de la caché; `{}` si no lleva ninguno. */
export function modificadoresDeCaracteristicaDe(raw: any): { Modificadores_de_caracteristica?: ModificadorDeCaracteristica[]; } {
    const lista = toArray<any>(raw?.Modificadores_de_caracteristica)
        .filter((m) => toInt(m?.Objetivo?.Id) > 0 && idNombre(m?.Caracteristica))
        .map((m): ModificadorDeCaracteristica => ({
            Objetivo: { Id: toInt(m.Objetivo.Id), Nombre: toText(m.Objetivo.Nombre), Cifra_ficha: toNullableText(m.Objetivo.Cifra_ficha) as CifraFichaObjetivo | null },
            Habilidad: idNombre(m.Habilidad),
            Caracteristica: idNombre(m.Caracteristica)!,
            Tipo_bonificador: idNombre(m.Tipo_bonificador) ? { ...m.Tipo_bonificador } : null,
            Solo_positivo: toBoolean(m.Solo_positivo),
            Minimo: toIntOrNull(m.Minimo),
            En_lugar: toBoolean(m.En_lugar),
            En_lugar_de: idNombre(m.En_lugar_de),
            Si_mejora: toBoolean(m.Si_mejora),
            Tope_nivel_de_clase: toBoolean(m.Tope_nivel_de_clase),
            Condicion: toNullableText(m.Condicion),
            Frase: toText(m.Frase),
        }));
    return lista.length > 0 ? { Modificadores_de_caracteristica: lista } : {};
}

type DelPersonaje = Pick<Personaje, 'Modificadores_de_caracteristica'> | null | undefined;

function modificador(pj: DelPersonaje, nombre: string): number {
    const clave = caracteristicaPorTexto(nombre);
    return !clave || caracteristicasPerdidasDe(pj as Personaje)[clave] ? 0 : toNumber((pj as any)?.[`Mod${clave}`]);
}

/** Los que suman siempre a la cifra y los condicionales; de varios «en lugar de», el que más da. */
function candidatos(pj: DelPersonaje, filtro: (m: ModificadorDeCaracteristica) => boolean, normal: string | undefined): { siempre: Candidato[]; condicionales: Candidato[]; } {
    const siempre: Candidato[] = [];
    const condicionales: Candidato[] = [];
    let enLugar: Candidato | null = null;
    (pj?.Modificadores_de_caracteristica ?? []).filter((fila) => filtro(fila.modificador)).forEach(({ nombre, modificador: m, nivel }) => {
        const suya = m.Caracteristica.Nombre;
        let valor = modificador(pj, suya);
        if (m.Solo_positivo)
            valor = Math.max(0, valor);
        if (m.Minimo !== null)
            valor = Math.max(m.Minimo, valor);
        if (m.Tope_nivel_de_clase)
            valor = Math.min(valor, toInt(nivel));
        const deSiempre = m.En_lugar_de?.Nombre ?? normal;
        if (m.En_lugar) {
            if (!deSiempre || normalizarTexto(deSiempre) === normalizarTexto(suya))
                return;
            valor -= modificador(pj, deSiempre);
            if (m.Si_mejora && valor <= 0)
                return;
        }
        const tipo = m.Tipo_bonificador;
        const candidato: Candidato = {
            idTipo: toInt(tipo?.Id), apila: tipo ? !!tipo.Apila : true, valor, tipo: tipo?.Nombre ?? 'Sin tipo',
            cuentaToque: tipo?.Cuenta_toque !== false, cuentaDesprevenido: tipo?.Cuenta_desprevenido !== false,
            origen: `${nombre} (${suya}${m.En_lugar ? ` en lugar de ${deSiempre}` : ''})`, modificador: m,
        };
        if (m.Condicion)
            condicionales.push(candidato);
        else if (m.En_lugar)
            enLugar = !enLugar || valor > (enLugar as Candidato).valor ? candidato : enLugar;
        else
            siempre.push(candidato);
    });
    const conValor = (c: Candidato) => c.valor !== 0;
    return { siempre: [...siempre, ...(enLugar ? [enLugar] : [])].filter(conValor), condicionales: condicionales.filter(conValor) };
}

function deCifras(...cifras: CifraFichaObjetivo[]): (m: ModificadorDeCaracteristica) => boolean {
    return (m) => !m.Habilidad && cifras.some((cifra) => cifra === m.Objetivo.Cifra_ficha);
}

function aPartes(filas: Candidato[]): PersonajeParteDto[] {
    return apilarPorTipo(filas).map((c) => ({ tipo: 'bonificador', origen: c.origen, valor: c.valor, bonificador: c.tipo }));
}

function aCondicionales(filas: Candidato[]): PersonajeParteDto[] {
    return filas.map((c) => ({ tipo: 'varios', origen: c.origen, valor: c.valor, condicion: c.modificador.Condicion }));
}

/** Lo que suma a una salvación, y lo que solo cuenta en un caso. */
export function deCaracteristicaASalvacion(pj: DelPersonaje, cual: 'fortaleza' | 'reflejos' | 'voluntad'): { partes: PersonajeParteDto[]; condicionales: PersonajeParteDto[]; } {
    const { siempre, condicionales } = candidatos(pj, deCifras('salvaciones', cual), NORMAL[cual]);
    return { partes: aPartes(siempre), condicionales: aCondicionales(condicionales) };
}

/** Lo que suma siempre a esas cifras (`iniciativa`, `ataque`; en la presa, `presa` y `ataque`). */
export function deCaracteristicaACifras(pj: DelPersonaje, ...cifras: CifraFichaObjetivo[]): PersonajeParteDto[] {
    return aPartes(candidatos(pj, deCifras(...cifras), NORMAL[cifras[0]]).siempre);
}

/**
 * Lo que suma a la CA, con lo que de eso no cuenta de toque ni desprevenido (por su tipo). La que hace de Destreza (Estático,
 * la Constitución) suma la diferencia y, como ella, desprevenido no cuenta si es positiva.
 */
export function deCaracteristicaALaCa(pj: DelPersonaje): { total: number; sinToque: number; sinDesprevenido: number; partes: { origen: string; tipo: string; valor: number; }[]; } {
    const cuentan = apilarPorTipo(candidatos(pj, deCifras('ca'), NORMAL.ca).siempre);
    const deDestreza = cuentan.find((c) => c.modificador.En_lugar)?.modificador.Caracteristica.Nombre;
    const positivo = (caracteristica: string) => Math.max(0, modificador(pj, caracteristica));
    const suma = (filas: Candidato[]) => filas.reduce((total, c) => total + c.valor, 0);
    return {
        total: suma(cuentan),
        sinToque: suma(cuentan.filter((c) => !c.cuentaToque)),
        sinDesprevenido: suma(cuentan.filter((c) => !c.cuentaDesprevenido))
            + (deDestreza ? positivo(deDestreza) - positivo(`${NORMAL.ca}`) : 0),
        partes: cuentan.map(({ origen, tipo, valor }) => ({ origen, tipo, valor })),
    };
}

/** Lo que suma a una habilidad del catálogo, y lo que solo cuenta en un caso. */
export function deCaracteristicaAHabilidad(pj: DelPersonaje, idHabilidad: number, caracteristica: string): { partes: PersonajeParteDto[]; condicionales: PersonajeParteDto[]; } {
    const { siempre, condicionales } = candidatos(pj, (m) => toInt(m.Habilidad?.Id) === idHabilidad, caracteristica || undefined);
    return { partes: aPartes(siempre), condicionales: aCondicionales(condicionales) };
}

/** Lo que solo cuenta en un caso y no es de una salvación ni de una habilidad, como `bonificadoresCondicionales` de la API. */
export function condicionalesDeCaracteristica(pj: DelPersonaje): PersonajeBonificadorCondicional[] {
    const cifras = new Set((pj?.Modificadores_de_caracteristica ?? []).filter(({ modificador: m }) => !m.Habilidad)
        .map(({ modificador: m }) => m.Objetivo.Cifra_ficha));
    return [...cifras].filter((cifra): cifra is CifraFichaObjetivo => !!cifra && !DE_SALVACIONES.includes(cifra))
        .flatMap((cifra) => candidatos(pj, deCifras(cifra), NORMAL[cifra]).condicionales).map((c) => ({
            objetivo: { Id: c.modificador.Objetivo.Id, Nombre: c.modificador.Objetivo.Nombre },
            tipoBonificador: { Id: c.idTipo, Nombre: c.tipo },
            valor: c.valor,
            condicion: `${c.modificador.Condicion}`,
            contra: [],
            origen: c.origen,
            frase: c.modificador.Frase,
        }));
}
