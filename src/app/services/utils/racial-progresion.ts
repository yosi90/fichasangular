import type { Personaje } from 'src/app/interfaces/personaje';
import { RacialDetalle, RacialProgresion, RacialProgresionVelocidad } from 'src/app/interfaces/racial';
import { EleccionDeRasgoPendiente } from 'src/app/interfaces/linea-de-sangre';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { alcanceDelRasgo, NivelesPorClase } from 'src/app/services/utils/lineas-de-sangre';
import { ORIGEN_DOTE_ADICIONAL } from 'src/app/services/utils/niveles-creacion';
import { toInt, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { TIPOS_VELOCIDAD } from 'src/app/services/utils/racial-mapper';

/**
 * Lo que un rasgo racial da o cambia al llegar a N DG o a nivel N de personaje (`Progresion` de cada racial; contrato
 * en `docs/publica/endpoints/catalogos.md`, guía `docs/publica/RAZAS_MUTADAS.md`). La misma regla que la ficha de la API
 * (`utils/racial_progresion.py`), con los mismos casos en sus pruebas: cada fila vale desde `Desde` y para siempre, en
 * orden; gana un rasgo (tras el que lo da, con `Origen`), quita el que sustituye, suma una dote adicional de un tipo,
 * al menos una velocidad, pone la última cifra que alcanza en el `Valor` del rasgo (y en la cantidad de sus bonificadores
 * con `Cantidad_del_valor`: el sigilo de poder, +2 desde nivel 2) y pide una elección más de un grupo
 * opcional de su raza (`Elige_opcional`). Los DG son los del personaje (los
 * raciales que cuentan, los de plantilla y los de sus clases con su tabla); el nivel, su nivel de personaje sin los de su
 * línea de sangre; y con la medida `linea`, el nivel hasta el que tiene los rasgos de esa línea (`alcanceDeLaLinea`). Las
 * filas con `Alternativa` son una elección: no dan nada hasta que el personaje tiene una de sus opciones.
 */

export type TipoVelocidadProgresion = RacialProgresionVelocidad['Tipo'];

export interface VelocidadDeProgresion {
    Pies: number;
    Maniobrabilidad: { Id: number; Nombre: string; } | null;
    /** Los pies que se añaden a la que ya tiene. */
    Se_suma?: number;
    /** Al menos, la de su velocidad terrestre. */
    Como_terrestre?: boolean;
    /** Los pies que suma a quien ya la tiene, y los que da a quien no. */
    Si_la_tiene?: number;
    Si_no_la_tiene?: number;
}

export interface DoteDeProgresion {
    Tipo_dote: { Id: number; Nombre: string; };
    Racial: { Id: number; Nombre: string; };
    Desde: number;
    Medida: RacialProgresion['Medida'];
    /** Única por rasgo y fila: con ella la creación no la concede dos veces. */
    Clave: string;
}

/**
 * Una elección más de un grupo opcional de rasgos de su raza (`Elige_opcional`: el segundo sigilo de poder del iluminiano
 * a 2.º nivel), distinta de los que ya tiene. La creación la pide como una dote de la progresión, una vez.
 */
export interface EleccionDeProgresion {
    Grupo: number;
    Racial: { Id: number; Nombre: string; };
    Desde: number;
    Medida: RacialProgresion['Medida'];
    /** Única por rasgo y fila: con ella la creación no la pide dos veces. */
    Clave: string;
}

export interface ResultadoProgresionRacial {
    raciales: RacialDetalle[];
    velocidades: Partial<Record<TipoVelocidadProgresion, VelocidadDeProgresion>>;
    dotes: DoteDeProgresion[];
    elecciones: EleccionDeProgresion[];
    /** Las elecciones entre varios rasgos que alcanza y aún no ha hecho (`Alternativa`). */
    alternativas: EleccionDeRasgoPendiente[];
}

/** Con qué se mide la progresión: los DG, el nivel de personaje sin los de su línea y, para la línea, el NEP y sus clases. */
export interface MedidasDeProgresion {
    dg: number;
    nivel: number;
    /** Sin él, el `nivel`. */
    nep?: number;
    clases?: NivelesPorClase;
}

/**
 * Desde cuándo vale una fila de la progresión («a los 6 DG», «a 1 DG», «a nivel 3»): el `Origen` de lo que gana y, con
 * mayúscula, la cabecera de su fila en «Insertar/Modificar racial» (`racial-formulario.ts`).
 */
export function momentoDeProgresion(medida: RacialProgresion['Medida'], desde: number): string {
    if (medida !== 'dg')
        return `a nivel ${desde}`;
    return desde === 1 ? 'a 1 DG' : `a los ${desde} DG`;
}

/** «a nivel 14: Aptitud luz del día (si es bueno) o Aptitud oscuridad profunda (si es maligno)». */
export function textoEleccionDeRasgo(eleccion: EleccionDeRasgoPendiente): string {
    return `${momentoDeProgresion(eleccion.Medida, eleccion.Desde)}: `
        + unirLista(eleccion.Opciones.map((o) => o.Condicion ? `${o.Nombre} (${o.Condicion})` : o.Nombre), 'o');
}

type MedidasAlcanzadas = Record<RacialProgresion['Medida'], number>;

function alcanza(fila: RacialProgresion, medidas: MedidasAlcanzadas): boolean {
    return Number(fila.Desde) <= medidas[fila.Medida];
}

function idQueGana(fila: RacialProgresion): number {
    return Number(fila.Gana?.Id ?? -1);
}

/** Las elecciones que alcanza (sus opciones, por elección) y los rasgos de las que no alcanza (ni son de otra que sí). */
function eleccionesEntreRasgos(filas: RacialProgresion[], medidas: MedidasAlcanzadas): { alcanzadas: RacialProgresion[][]; fuera: Set<number>; } {
    const alcanzadas = new Map<string, RacialProgresion[]>();
    const fuera = new Set<number>();
    filas.filter((fila) => toInt(fila.Alternativa) > 0).forEach((fila) => {
        const clave = `${fila.Medida}:${fila.Desde}:${fila.Alternativa}`;
        if (alcanza(fila, medidas))
            alcanzadas.set(clave, [...(alcanzadas.get(clave) ?? []), fila]);
        else
            fuera.add(idQueGana(fila));
    });
    [...alcanzadas.values()].flat().forEach((fila) => fuera.delete(idQueGana(fila)));
    return { alcanzadas: [...alcanzadas.values()], fuera };
}

function filasOrdenadas(racial: RacialDetalle): RacialProgresion[] {
    return (racial.Progresion ?? [])
        .map((fila, indice) => ({ fila, indice }))
        .sort((a, b) => (a.fila.Desde - b.fila.Desde)
            || ((a.fila.Medida === 'dg' ? 0 : 1) - (b.fila.Medida === 'dg' ? 0 : 1))
            || (a.indice - b.indice))
        .map(x => x.fila);
}

/** Si algún rasgo de la lista crece con los DG o el nivel. */
export function tieneProgresionRacial(raciales: RacialDetalle[] | null | undefined): boolean {
    return (raciales ?? []).some(r => (r?.Progresion?.length ?? 0) > 0);
}

/** Los rasgos entre los que se elige con la progresión de alguno de esos (`Alternativa`), por su id. */
export function idsDeAlternativas(raciales: RacialDetalle[] | null | undefined): Set<number> {
    return new Set((raciales ?? []).flatMap(r => r?.Progresion ?? []).filter(fila => toInt(fila.Alternativa) > 0).map(idQueGana));
}

/**
 * Los rasgos de una ficha guardada sin lo que les dio la progresión, para volver a aplicarla con otros DG o niveles: sin los
 * que ganaron (por el `Origen` que les pone) y con los de su raza (`deSuRaza`) que uno de ellos sustituyó. Los que eligió
 * entre varios se quedan.
 */
export function rasgosSinLaProgresion(raciales: RacialDetalle[], deSuRaza: RacialDetalle[] = []): RacialDetalle[] {
    const filas = raciales.flatMap(dueno => (dueno?.Progresion ?? []).map(fila => ({ dueno, fila })));
    const ganado = (racial: RacialDetalle) => filas.some(({ dueno, fila }) => toInt(fila.Alternativa) < 1 && idQueGana(fila) === Number(racial.Id)
        && racial.Origen === `${dueno.Nombre}, ${momentoDeProgresion(fila.Medida, Number(fila.Desde))}`);
    const quedan = raciales.filter(racial => !ganado(racial));
    const tiene = new Set(quedan.map(racial => Number(racial.Id)));
    const sustituidos = new Set(filas.map(({ fila }) => Number(fila.Sustituye?.Id ?? -1)));
    return [...quedan, ...deSuRaza.filter(racial => toInt(racial?.Opcional) < 1 && !tiene.has(Number(racial.Id)) && sustituidos.has(Number(racial.Id)))];
}

/** Si esa dote de la ficha es la que da ese rasgo o la que eligió en su lugar (`Otra_si_la_tiene`), por su origen. */
export function esLaDoteDelRasgo(racial: RacialDetalle, dote: { idDote: number; origen: string; }): boolean {
    const nombre = `${racial.Nombre ?? ''}`.trim();
    if (dote.origen === nombre)
        return (racial.Dotes ?? []).some(d => toInt(d?.Id_dote) === dote.idDote);
    const sustituta = `${ORIGEN_DOTE_ADICIONAL}: ${nombre}`;
    return nombre.length > 0 && (dote.origen === sustituta || dote.origen.startsWith(`${sustituta} (`));
}

/** Los raciales con lo que les da su progresión con esas medidas, y lo demás que da. No cambia la entrada. */
export function aplicarProgresionRacial(
    raciales: RacialDetalle[] | null | undefined,
    { dg, nivel, nep = nivel, clases }: MedidasDeProgresion,
): ResultadoProgresionRacial {
    let resultado: RacialDetalle[] = (raciales ?? []).filter(r => !!r).map(r => ({ ...r }));
    const velocidades: ResultadoProgresionRacial['velocidades'] = {};
    const dotes: DoteDeProgresion[] = [];
    const elecciones: EleccionDeProgresion[] = [];
    const alternativas: EleccionDeRasgoPendiente[] = [];
    const pendientes = resultado.filter(r => (r.Progresion?.length ?? 0) > 0);
    const vistos = new Set<number>();
    while (pendientes.length > 0) {
        const dueno = pendientes.shift()!;
        if (vistos.has(Number(dueno.Id)))
            continue;
        vistos.add(Number(dueno.Id));
        const filas = filasOrdenadas(dueno);
        const medidas: MedidasAlcanzadas = { dg: Number(dg) || 0, nivel: Number(nivel) || 0, linea: alcanceDelRasgo(dueno, nep, clases) };
        const { alcanzadas, fuera } = eleccionesEntreRasgos(filas, medidas);
        resultado = resultado.filter(r => !fuera.has(Number(r.Id)));
        alcanzadas.filter(opciones => !opciones.some(o => resultado.some(r => Number(r.Id) === idQueGana(o)))).forEach(opciones => alternativas.push({
            Alternativa: toInt(opciones[0].Alternativa),
            Racial: { Id: Number(dueno.Id), Nombre: dueno.Nombre },
            Desde: Number(opciones[0].Desde),
            Medida: opciones[0].Medida,
            Opciones: opciones.map(o => ({ Id: idQueGana(o), Nombre: `${o.Gana?.Nombre ?? ''}`, Condicion: o.Condicion ?? null })),
        }));
        // Lo que gana va tras el dueño, en el orden en que lo gana.
        let ultimo = dueno;
        for (const fila of filas) {
            if (toInt(fila.Alternativa) > 0 || !alcanza(fila, medidas))
                continue;
            const sustituye = Number(fila.Sustituye?.Id ?? -1);
            if (sustituye >= 0 && Number(ultimo.Id) === sustituye)
                ultimo = resultado[Math.max(0, resultado.indexOf(ultimo) - 1)];
            if (sustituye >= 0)
                resultado = resultado.filter(r => Number(r.Id) !== sustituye);
            const gana = fila.Gana;
            if (gana && Number(gana.Id) >= 0 && !resultado.some(r => Number(r.Id) === Number(gana.Id))) {
                const nuevo: RacialDetalle = { ...gana, Origen: `${dueno.Nombre}, ${momentoDeProgresion(fila.Medida, Number(fila.Desde))}`,
                    ...(dueno.De_aptitud ? { De_aptitud: true, Nivel_de_su_clase: dueno.Nivel_de_su_clase } : {}) };
                const posicion = resultado.indexOf(ultimo);
                resultado.splice(posicion >= 0 ? posicion + 1 : resultado.length, 0, nuevo);
                ultimo = nuevo;
                if ((nuevo.Progresion?.length ?? 0) > 0)
                    pendientes.push(nuevo);
            }
            if (fila.Valor)
                dueno.Valor = fila.Valor;
            const velocidad = fila.Velocidad;
            if (velocidad) {
                const actual = velocidades[velocidad.Tipo];
                const pies = Number(velocidad.Pies) || 0;
                if (velocidad.Se_suma) {
                    const base = actual ?? { Pies: 0, Maniobrabilidad: velocidad.Maniobrabilidad ?? null };
                    velocidades[velocidad.Tipo] = { ...base, Se_suma: toInt(base.Se_suma) + pies };
                } else if (toInt(velocidad.Pies_si_la_tiene) > 0) {
                    const base = actual ?? { Pies: 0, Maniobrabilidad: velocidad.Maniobrabilidad ?? null };
                    velocidades[velocidad.Tipo] = { ...base, Si_no_la_tiene: Math.max(toInt(base.Si_no_la_tiene), pies),
                        Si_la_tiene: toInt(base.Si_la_tiene) + toInt(velocidad.Pies_si_la_tiene) };
                } else if (velocidad.Como_terrestre)
                    velocidades[velocidad.Tipo] = { Pies: 0, Maniobrabilidad: velocidad.Maniobrabilidad ?? null, ...actual, Como_terrestre: true };
                else if (!actual || pies > actual.Pies)
                    velocidades[velocidad.Tipo] = { ...actual, Pies: pies, Maniobrabilidad: velocidad.Maniobrabilidad ?? null };
            }
            if (fila.Tipo_dote)
                dotes.push({
                    Tipo_dote: fila.Tipo_dote,
                    Racial: { Id: Number(dueno.Id), Nombre: dueno.Nombre },
                    Desde: Number(fila.Desde),
                    Medida: fila.Medida,
                    Clave: `${dueno.Id}:${fila.Medida}:${fila.Desde}:${fila.Tipo_dote.Id}`,
                });
            if (Number(fila.Elige_opcional) > 0)
                elecciones.push({
                    Grupo: Number(fila.Elige_opcional),
                    Racial: { Id: Number(dueno.Id), Nombre: dueno.Nombre },
                    Desde: Number(fila.Desde),
                    Medida: fila.Medida,
                    Clave: `${dueno.Id}:${fila.Medida}:${fila.Desde}:opcional:${fila.Elige_opcional}`,
                });
        }
    }
    return { raciales: resultado.map(conLaCifraDelRasgo), velocidades, dotes, elecciones, alternativas };
}

const CIFRA_ENTERA = /^[+-]?\d+$/;

/**
 * El rasgo con la cifra que alcanza (`Valor`: «+2») como cantidad de sus bonificadores con `Cantidad_del_valor`, y la
 * frase de la API con esa cantidad. Sin `Valor` o si no es un entero (el aliento, «2d8»), igual. Como
 * `racial_bonificadores.con_la_cifra_del_rasgo` de la API. Con la cifra ya puesta, igual (se puede aplicar dos veces).
 */
export function conLaCifraDelRasgo(racial: RacialDetalle): RacialDetalle {
    const valor = `${racial.Valor ?? ''}`.trim();
    const cantidad = Number(valor);
    if (!CIFRA_ENTERA.test(valor) || cantidad === 0 || !(racial.Bonificadores_condicionales ?? []).some(b => b.Cantidad_del_valor))
        return racial;
    return {
        ...racial,
        Bonificadores_condicionales: (racial.Bonificadores_condicionales ?? []).map(b => !b.Cantidad_del_valor ? b : {
            ...b,
            Cantidad: cantidad,
            Frase: `${b.Frase ?? ''}`.replace(` ${textoConSigno(Number(b.Cantidad))}`, ` ${textoConSigno(cantidad)}`),
        }),
    };
}

/**
 * La velocidad que cuenta: la que tiene o, si es menor, la que da la progresión (`terrestre`, la suya, con
 * `Como_terrestre`), más la que se suma a la que ya tiene; con `Si_la_tiene`, esos pies de más si ya la tenía y, si no,
 * `Si_no_la_tiene`.
 */
export function velocidadConProgresion(
    actual: number | null | undefined,
    tipo: TipoVelocidadProgresion,
    velocidades: ResultadoProgresionRacial['velocidades'],
    terrestre = 0,
): number {
    const dada = velocidades[tipo];
    const pies = Math.max(Number(actual) || 0, Number(dada?.Pies) || 0, dada?.Como_terrestre ? Number(terrestre) || 0 : 0) + toInt(dada?.Se_suma);
    return pies > 0 ? pies + toInt(dada?.Si_la_tiene) : toInt(dada?.Si_no_la_tiene);
}

/** Todas sus velocidades (`actuales`) con las de la progresión (`velocidadConProgresion`). */
export function velocidadesConProgresion(
    actuales: Partial<Record<TipoVelocidadProgresion, number | null>>,
    velocidades: ResultadoProgresionRacial['velocidades'],
): Record<TipoVelocidadProgresion, number> {
    return Object.fromEntries(TIPOS_VELOCIDAD.map((tipo) => [tipo, velocidadConProgresion(actuales[tipo], tipo, velocidades)])) as Record<TipoVelocidadProgresion, number>;
}

/**
 * El id de la maniobrabilidad con la que vuela el personaje: la del vuelo que le da la progresión de un rasgo
 * (`Personaje.Maniobrabilidad`: las alas de la prole de Bahamut a 6 DG) o, si no, la de su raza; 0 si ninguna. La usan la
 * creación al montar su contexto y `PersonajeService` al guardar.
 */
export function idManiobrabilidadDelPersonaje(personaje: Personaje | null | undefined): number {
    return toPositiveInt(personaje?.Maniobrabilidad?.Id) ?? toPositiveInt((personaje as any)?.Raza?.Maniobrabilidad?.Id) ?? 0;
}

/**
 * Las frases que escribe la API en una lista de un rasgo (su `Progresion`, sus `Bonificadores_condicionales`), para su
 * detalle; `null` si no hay ninguna.
 */
export function frasesDeRasgo(filas: ReadonlyArray<{ Frase?: string | null; } | null | undefined> | null | undefined): string[] | null {
    const frases = (filas ?? []).map((fila) => `${fila?.Frase ?? ''}`.trim()).filter((frase) => frase.length > 0);
    return frases.length > 0 ? frases : null;
}

/** Las frases de lo que da o cambia un rasgo a N DG o a nivel N, para su detalle; `null` si nada. */
export function frasesProgresionRacial(racial: RacialDetalle | null | undefined): string[] | null {
    return frasesDeRasgo(racial?.Progresion);
}

/**
 * La CD de un rasgo, en frase para su detalle: «10 + ½ de sus DG raciales + su modificador de Constitución» (MM, pág.
 * 300) o, si la cuenta con todos sus DG (`Cd_dg_totales`), «10 + ½ de todos sus DG + …» (el aliento del aspecto dracónico
 * del corazón), y su bonificador si lleva (`Cd_bonificador`: «… + su modificador de Constitución + 2», el veneno del
 * diablillo). `null` si el rasgo no tiene CD.
 */
export function textoCdRacial(racial: Pick<RacialDetalle, 'Caracteristica_cd' | 'Cd_dg_totales' | 'Cd_bonificador'> | null | undefined): string | null {
    const caracteristica = `${racial?.Caracteristica_cd?.Nombre ?? ''}`.trim();
    if (!caracteristica)
        return null;
    const dg = racial?.Cd_dg_totales ? 'todos sus DG' : 'sus DG raciales';
    const bono = toInt(racial?.Cd_bonificador);
    const extra = bono > 0 ? ` + ${bono}` : bono < 0 ? ` − ${-bono}` : '';
    return `10 + ½ de ${dg} + su modificador de ${caracteristica}${extra}`;
}

/** La CD de un rasgo, corta, para una lista: «CD por Constitución» o, con bonificador, «CD por Constitución +2»; `''` si no tiene. */
export function textoCdCorto(racial: Pick<RacialDetalle, 'Caracteristica_cd' | 'Cd_bonificador'> | null | undefined): string {
    const caracteristica = `${racial?.Caracteristica_cd?.Nombre ?? ''}`.trim();
    if (!caracteristica)
        return '';
    const bono = toInt(racial?.Cd_bonificador);
    return `CD por ${caracteristica}${bono !== 0 ? ` ${textoConSigno(bono)}` : ''}`;
}
