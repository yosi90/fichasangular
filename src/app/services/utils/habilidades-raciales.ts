import { HabilidadBonoVario } from 'src/app/interfaces/habilidad';
import { PersonajeBonificadorCondicional } from 'src/app/interfaces/personaje';
import { PersonajeParteDto } from 'src/app/interfaces/personajes-api';
import { CampoFichaBonificador, CifraFichaObjetivo } from 'src/app/interfaces/equipo';
import { ModificadorDeCaracteristica } from 'src/app/interfaces/modificador-de-caracteristica';
import { RacialBonificadorCondicional, RacialDetalle } from 'src/app/interfaces/racial';
import { apilarPorTipo, BonificadorConOrigen, partesApiladas } from 'src/app/services/utils/bonificadores-apilados';
import { normalizarTexto, toBoolean, toInt, toNullableText, toNumber, idNombre } from 'src/app/services/utils/normalizacion';
import { normalizarContraBonificador } from 'src/app/services/utils/racial-mapper';
import { conLaCifraDelRasgo } from 'src/app/services/utils/racial-progresion';
import { frasesVisibles } from 'src/app/services/utils/texto-visible';

/*
 * Las habilidades y los bonificadores condicionales de los rasgos raciales del personaje (roadmap
 * `FINALIZADO_razas-mutadas`, guía `docs/publica/RAZAS_MUTADAS.md`, «Los bonificadores condicionales y las habilidades de un
 * rasgo»). La misma regla que la ficha de la API (`utils/racial_bonificadores.py`), con los mismos casos en sus pruebas:
 *
 * - la `Cantidad` (`Rangos`) de las habilidades de un rasgo se suma como la de las habilidades de la raza: las que cuentan
 *   siempre (`Condicion` `null`) a los rangos varios, con el nombre del rasgo; las demás, aparte y sin sumar;
 * - todas son bonificadores raciales y los del mismo tipo no se apilan (Manual del jugador, «Bonificadores»): entre lo que
 *   da la raza a una habilidad (sumado como siempre) y lo que dan sus rasgos, cuentan el mayor bonificador y el peor
 *   penalizador; los que no son raciales (`Se_suma`: la afinidad de una línea de sangre), todos;
 * - los `Bonificadores_condicionales` de un rasgo (el +1 al ataque contra orcos y trasgoides) se enseñan aparte y no se
 *   suman a ninguna cifra; los de siempre (sin `Condicion`), sí, a la cifra que dice su objetivo (`Cifra_ficha`): a la CA
 *   con su tipo, apilados con la armadura natural, el desvío y los varios de la raza (la esquiva +4 del svirfneblin;
 *   `caDeSiempreDeRaciales`; en la ficha, la `defensa` de la API); a las pruebas de una característica y a sus habilidades
 *   (el sigilo de poder del iluminiano; `bonosDeCaracteristicaDeRaciales`; en la ficha, el desglose de cada habilidad); y al
 *   nivel de lanzador de cada clase que lanza, sin pasar de sus DG si lo dice `Tope_dg` (krau;
 *   `nivelLanzadorConRasgos`; en la ficha, `bonificadoresNivelLanzador` de cada clase); y a la iniciativa, a la presa y al
 *   ataque (`partesDeSiempreDeRaciales`). Si cuentan de toque o
 *   desprevenido, si se apilan, qué cifra de la ficha es su tipo (`Campo_ficha`) y su cantidad (`Cantidad_del_valor`, que
 *   sigue la cifra del rasgo) salen del dato, no de su nombre ni de su id;
 * - los rangos gratuitos por DG de una habilidad del rasgo (`Rangos_por_dg`: el dragón zafiro, 1 de Trepar por DG; MM2,
 *   pág. 89) son rangos, no un bonificador: `Rangos_por_dg` × sus DG raciales que cuentan (en una raza por edades, los de
 *   su paso), en `Rangos_gratuitos` de la habilidad (`rangosGratuitosDeRasgos`). Suman al total, a las sinergias y a los
 *   prerrequisitos, pero no se guardan, no cuestan puntos ni cuentan para el máximo por nivel.
 */

/** Una habilidad con cantidad de un rasgo: de qué rasgo, la referencia tal como llega, si es personalizada y su condición. */
export interface HabilidadDeRasgo {
    origen: string;
    ref: Record<string, any>;
    custom: boolean;
    cantidad: number;
    /** `null` si cuenta siempre. */
    condicion: string | null;
    /** Si no es un bonificador racial: se suma a los de la raza y de los demás rasgos (`Se_suma`). */
    seSuma?: boolean;
}

/**
 * Los rasgos que tiene el personaje (con su progresión) sin repetir uno (por `Id`), con la cifra que alcanzan como
 * cantidad de sus bonificadores con `Cantidad_del_valor` (`conLaCifraDelRasgo`: el desvío del dragón radiante es +3 de
 * joven, no el +1 de la base), también si llegan sin pasar por la progresión, como la defensa de la API.
 */
export function unaVezPorRasgo(raciales: RacialDetalle[] | null | undefined): RacialDetalle[] {
    const vistos = new Set<number>();
    return (raciales ?? [])
        .filter((racial) => !!racial && !vistos.has(Number(racial.Id)) && !!vistos.add(Number(racial.Id)))
        .map(conLaCifraDelRasgo);
}

/** Los rangos gratuitos de una habilidad de un rasgo: de qué rasgo, la referencia tal como llega y cuántos. */
export interface RangosGratuitosDeRasgo {
    origen: string;
    ref: Record<string, any>;
    rangos: number;
}

/**
 * Los rangos gratuitos de las habilidades de los rasgos (los que tiene el personaje), una vez por rasgo: `Rangos_por_dg`
 * × `dgsRaciales` (los DG raciales que cuentan). Sin DG que cuenten, ninguno. Solo las del catálogo (`Base`).
 */
export function rangosGratuitosDeRasgos(raciales: RacialDetalle[] | null | undefined, dgsRaciales: number): RangosGratuitosDeRasgo[] {
    const dgs = Math.max(0, toNumber(dgsRaciales));
    if (dgs <= 0)
        return [];
    const salida: RangosGratuitosDeRasgo[] = [];
    unaVezPorRasgo(raciales).forEach((racial) => {
        const origen = `${racial.Nombre ?? ''}`.trim();
        (racial.Habilidades?.Base ?? []).forEach((ref) => {
            const porDg = Math.max(0, toNumber(ref?.['Rangos_por_dg']));
            if (porDg > 0)
                salida.push({ origen, ref, rangos: porDg * dgs });
        });
    });
    return salida;
}

/**
 * Los ids de las habilidades del catálogo de «solo entrenada» que los rasgos del personaje dejan usar sin rangos
 * (`Habilidades_sin_entrenar`: el Saber racial del rilkan, *Magic of Incarnum*, pág. 12). La misma regla que la ficha de
 * la API (`soloEntrenada`, `racial_habilidades_sin_entrenar`): sale del dato, no del nombre del rasgo.
 */
export function habilidadesSinEntrenarDeRasgos(raciales: RacialDetalle[] | null | undefined): Set<number> {
    return new Set((raciales ?? []).flatMap((racial) => (racial?.Habilidades_sin_entrenar ?? []).map((h) => toNumber(h?.Id)))
        .filter((id) => id > 0));
}

/**
 * Lo que suma un rasgo a una habilidad: sus `Rangos` o, con `Cada_niveles_de_clase`, sus `Rangos` por cada tantos niveles de
 * la clase que se lo da (el saber cortesano del cavalier, 1 por nivel; el impulso de habilidad del doblegamentes, 1 cada 2).
 */
export function cantidadDeHabilidad(ref: Record<string, any> | null | undefined, nivelDeSuClase: unknown): number {
    const cantidad = toNumber(ref?.['Rangos'] ?? ref?.['Cantidad']);
    const cada = toInt(ref?.['Cada_niveles_de_clase']);
    return cada > 0 ? cantidad * Math.floor(Math.max(0, toInt(nivelDeSuClase)) / cada) : cantidad;
}

/** Las habilidades con cantidad de los rasgos (los que tiene el personaje, con su progresión), una vez por rasgo. */
export function habilidadesDeRasgos(raciales: RacialDetalle[] | null | undefined): HabilidadDeRasgo[] {
    const salida: HabilidadDeRasgo[] = [];
    unaVezPorRasgo(raciales).forEach((racial) => {
        const origen = `${racial.Nombre ?? ''}`.trim();
        const filas = [
            ...(racial.Habilidades?.Base ?? []).map((ref) => ({ ref, custom: false })),
            ...(racial.Habilidades?.Custom ?? []).map((ref) => ({ ref, custom: true })),
        ];
        filas.forEach(({ ref, custom }) => {
            const cantidad = cantidadDeHabilidad(ref, racial.Nivel_de_su_clase);
            if (cantidad !== 0)
                salida.push({ origen, ref, custom, cantidad, condicion: custom ? null : toNullableText(ref?.['Condicion']), ...(toBoolean(ref?.['Se_suma']) ? { seSuma: true } : {}) });
        });
    });
    return salida;
}

/**
 * Los bonos de cada habilidad sin apilar los raciales: entre lo de la raza (`racial: 'raza'`, sumado como siempre) y lo
 * de sus rasgos (`racial: 'rasgo'`), cuentan el mayor bonificador y el peor penalizador (si empatan, lo de la raza); los
 * demás bonos (dotes, aptitudes, plantillas, ventajas), todos. No cambia la entrada.
 */
export function sinApilarRaciales<K extends string>(bonos: Record<K, HabilidadBonoVario[]>): Record<K, HabilidadBonoVario[]> {
    const salida = {} as Record<K, HabilidadBonoVario[]>;
    (Object.keys(bonos) as K[]).forEach((clave) => {
        const lista = bonos[clave] ?? [];
        const deLaRaza = lista.filter((b) => b.racial === 'raza').reduce((a, b) => a + toNumber(b.valor), 0);
        // De los rasgos, el que supera a la raza (y a los demás) por arriba y por abajo; a igualdad, queda lo de la raza.
        const gana = (signo: 1 | -1) => lista.filter((b) => b.racial === 'rasgo').reduce<HabilidadBonoVario | null>(
            (m, b) => (toNumber(b.valor) * signo > (m ? toNumber(m.valor) * signo : Math.max(0, deLaRaza * signo)) ? b : m), null);
        const mayor = gana(1);
        const peor = gana(-1);
        const superada = deLaRaza > 0 ? !!mayor : deLaRaza < 0 && !!peor;
        salida[clave] = lista.filter((b) => b.racial === 'raza' ? !superada : b.racial === 'rasgo' ? b === mayor || b === peor : true);
    });
    return salida;
}

/** Si un bonificador de un rasgo, o lo que suma con el modificador de una característica, cuenta siempre: sin condición. */
export function esBonificadorDeSiempre(b: Pick<RacialBonificadorCondicional | ModificadorDeCaracteristica, 'Condicion'>): boolean {
    return toNullableText(b?.Condicion) === null;
}

/** Una parte de la CA que suman los bonificadores de siempre de los rasgos: de qué rasgo, su tipo y cuánto. */
export interface ParteCaDeRasgo {
    origen: string;
    tipo: string;
    valor: number;
}

/** Un bonificador de siempre de un rasgo, con lo que dice su tipo. */
interface BonificadorDeSiempre extends BonificadorConOrigen {
    /** La cifra de la ficha que es su tipo (`Campo_ficha`: la armadura natural, el desvío, los varios). */
    campo: CampoFichaBonificador | null;
    /** Una cifra de la raza (su armadura natural, su desvío, sus varios), no de un rasgo. */
    deLaRaza?: boolean;
}

/** La armadura natural, el desvío y los varios de la raza (los campos de la CA de la creación). */
export interface CamposCaDeLaRaza {
    armadura_natural?: number | null;
    desvio?: number | null;
    varios?: number | null;
}

/** Los campos de la CA de un personaje (`Armadura_natural`, `Ca_desvio`, `Ca_varios`), por la cifra que es cada uno. */
export function camposCaDeLaRaza(pj: { Armadura_natural?: unknown; Ca_desvio?: unknown; Ca_varios?: unknown; } | null | undefined): CamposCaDeLaRaza {
    return { armadura_natural: toNumber(pj?.Armadura_natural), desvio: toNumber(pj?.Ca_desvio), varios: toNumber(pj?.Ca_varios) };
}

/** Los bonificadores de siempre de los rasgos (una vez por rasgo) que cumplen `filtro`, con su tipo. */
function deSiempre(raciales: RacialDetalle[] | null | undefined,
    filtro: (b: RacialBonificadorCondicional) => boolean): (BonificadorDeSiempre & { bonificador: RacialBonificadorCondicional; })[] {
    return unaVezPorRasgo(raciales).flatMap((racial) => (racial.Bonificadores_condicionales ?? [])
        .filter((b) => esBonificadorDeSiempre(b) && toNumber(b.Cantidad) !== 0 && filtro(b))
        .map((b) => ({
            origen: `${racial.Nombre ?? ''}`.trim(),
            tipo: `${b.Tipo_bonificador?.Nombre ?? ''}`.trim(),
            valor: toNumber(b.Cantidad),
            idTipo: toNumber(b.Tipo_bonificador?.Id),
            apila: !!b.Tipo_bonificador?.Apila,
            cuentaToque: b.Tipo_bonificador?.Cuenta_toque !== false,
            cuentaDesprevenido: b.Tipo_bonificador?.Cuenta_desprevenido !== false,
            campo: b.Tipo_bonificador?.Campo_ficha ?? null,
            bonificador: b,
        })));
}

/** Qué cifra de la ficha es el objetivo de un bonificador (`Cifra_ficha`: `ca`, `nivel_lanzador`…), o `null`. */
function cifraDelObjetivo(b: RacialBonificadorCondicional): CifraFichaObjetivo | null {
    return b?.Objetivo?.Cifra_ficha ?? null;
}

/**
 * Lo que suman a la CA los bonificadores de siempre de los rasgos que tiene el personaje (los de un objetivo con
 * `Cifra_ficha` `ca`: la esquiva +4 del svirfneblin), una vez por rasgo y con la misma regla que la defensa de la API
 * (`personaje_equipo.defensa`): sin apilar los del mismo tipo (`apilarPorTipo`), **también con la armadura natural, el
 * desvío y los varios de la raza** (`campos`): uno del tipo de uno de esos campos (`Campo_ficha`) compite con él (una
 * armadura natural +3 de un rasgo sobre una raza con +2 suma 1 más; los varios son «sin tipo» y se apilan). `total` es lo
 * que suman los rasgos encima de esos campos (que se siguen sumando aparte); `sinToque` y `sinDesprevenido`, lo que de
 * eso no cuenta en la CA de toque ni en la desprevenida, por su tipo (`Cuenta_toque` y `Cuenta_desprevenido`: la esquiva
 * se pierde desprevenido); `partes`, lo de cada rasgo que cuenta (con lo que ya daba el campo de la raza descontado).
 */
export function caDeSiempreDeRaciales(raciales: RacialDetalle[] | null | undefined, campos: CamposCaDeLaRaza = {}, sinArmaduraNatural = false):
    { total: number; sinToque: number; sinDesprevenido: number; partes: ParteCaDeRasgo[]; } {
    const deRasgos = deSiempre(raciales, (b) => cifraDelObjetivo(b) === 'ca');
    // Los campos de la raza, con el tipo del rasgo que es de ese campo (si no hay ninguno, no compiten con nada).
    const deLaRaza: BonificadorDeSiempre[] = (Object.keys(campos) as (keyof CamposCaDeLaRaza)[]).flatMap((campo) => {
        const valor = toNumber(campos[campo]);
        const delMismo = deRasgos.find((f) => f.campo === campo);
        return valor !== 0 && delMismo ? [{ ...delMismo, origen: 'Raza', valor, deLaRaza: true }] : [];
    });
    const cuentan = apilarPorTipo([...deLaRaza, ...deRasgos]);
    const fuera = deLaRaza.filter((f) => !cuentan.includes(f));
    const suma = (filas: readonly BonificadorDeSiempre[]) => filas.reduce((a, f) => a + f.valor, 0);
    const deLosRasgos = cuentan.filter((f) => !f.deLaRaza);
    const neto = (filtro: (f: BonificadorDeSiempre) => boolean) =>
        suma(deLosRasgos.filter(filtro)) - suma(fuera.filter(filtro));
    // En las partes, el rasgo que gana a un campo de la raza enseña lo que suma de más.
    const partes = deLosRasgos.map((f) => {
        const ganado = fuera.find((c) => c.idTipo === f.idTipo);
        return { origen: f.origen, tipo: f.tipo, valor: f.valor - (ganado && f.valor > 0 ? ganado.valor : 0) };
    }).filter((p) => p.valor !== 0);
    // La armadura natural que da un rasgo se suma siempre a la que tenga, como en la `defensa` de la API.
    const armaduras = armadurasNaturalesDeRaciales(raciales, sinArmaduraNatural);
    const armadura = armaduras.reduce((a, p) => a + p.valor, 0);
    return {
        total: neto(() => true) + armadura,
        sinToque: neto((f) => !f.cuentaToque) + armadura,
        sinDesprevenido: neto((f) => !f.cuentaDesprevenido),
        partes: [...partes, ...armaduras],
    };
}

/**
 * La armadura natural que da cada rasgo por sí mismo (`Armadura_natural`): no se guarda con el personaje. Ninguna si un
 * subtipo suyo la pierde (`Personaje.Sin_armadura_natural`: el incorporal; *Manual de monstruos*, pág. 312).
 */
function armadurasNaturalesDeRaciales(raciales: RacialDetalle[] | null | undefined, sinArmaduraNatural: boolean): ParteCaDeRasgo[] {
    return sinArmaduraNatural ? [] : (raciales ?? []).filter((racial) => toInt(racial?.Armadura_natural) !== 0)
        .map((racial) => ({ origen: racial.Nombre, tipo: 'Armadura natural', valor: toInt(racial.Armadura_natural) }));
}

/** Lo que suman sus rasgos a su armadura natural. */
export function armaduraNaturalDeRaciales(raciales: RacialDetalle[] | null | undefined, sinArmaduraNatural = false): number {
    return armadurasNaturalesDeRaciales(raciales, sinArmaduraNatural).reduce((total, parte) => total + parte.valor, 0);
}

/**
 * Las partes del desglose de los bonificadores de siempre de los rasgos a esas cifras de la ficha (`iniciativa`; en la
 * presa, `presa` y `ataque` juntas, que es una tirada de ataque): una vez por rasgo y sin apilar los del mismo tipo. La
 * regla de `partes_de_siempre` de la API (el raudoumbrío, +2 a la iniciativa). No se guardan en los modificadores.
 */
export function partesDeSiempreDeRaciales(raciales: RacialDetalle[] | null | undefined, ...cifras: CifraFichaObjetivo[]): PersonajeParteDto[] {
    return partesApiladas(deSiempre(raciales, (b) => cifras.some((cifra) => cifra === cifraDelObjetivo(b))));
}

/**
 * El nivel de lanzador de una clase que lanza conjuros con los bonificadores de siempre de los rasgos al nivel de lanzador
 * (los de un objetivo con `Cifra_ficha` `nivel_lanzador`: krau, el sigilo de poder del iluminiano, *Races of Destiny*,
 * pág. 54), una vez por rasgo: primero los que no tienen tope, sin apilar los del mismo tipo; después los de `Tope_dg`,
 * cada uno sin pasar de los DG del personaje (`dgs`). Una clase con nivel de lanzador 0 no recibe nada. La regla de
 * `nivel_lanzador_con_rasgos` de la API (máster de Rol: un mago 5/guerrero 2 con 7 DG lanza a 7; un mago 6, a 6).
 */
export function nivelLanzadorConRasgos(nivelLanzador: number, raciales: RacialDetalle[] | null | undefined, dgs: number): number {
    let nivel = toNumber(nivelLanzador);
    if (nivel <= 0)
        return Math.max(0, nivel);
    const filas = deSiempre(raciales, (b) => cifraDelObjetivo(b) === 'nivel_lanzador');
    apilarPorTipo(filas.filter((f) => !f.bonificador.Tope_dg)).forEach((f) => nivel += f.valor);
    apilarPorTipo(filas.filter((f) => f.bonificador.Tope_dg)).forEach((f) => {
        nivel += f.valor > 0 ? Math.min(f.valor, Math.max(0, toNumber(dgs) - nivel)) : f.valor;
    });
    return Math.max(0, nivel);
}

/**
 * Las frases de los bonificadores de un rasgo para su detalle, aparte los que cuentan siempre (la esquiva +4 del
 * svirfneblin, krau: «Bonificadores») de los que solo cuentan en un caso («Bonificadores condicionales»).
 */
export function frasesBonificadoresDeRasgo(racial: RacialDetalle | null | undefined): { deSiempre: string[]; condicionales: string[]; } {
    const todos = [...(racial?.Bonificadores_condicionales ?? []), ...(racial?.Modificadores_de_caracteristica ?? [])];
    return {
        deSiempre: frasesVisibles(todos.filter((b) => esBonificadorDeSiempre(b))),
        condicionales: frasesVisibles(todos.filter((b) => !esBonificadorDeSiempre(b))),
    };
}

/**
 * Lo que suman a las habilidades de cada característica los bonificadores de siempre de los rasgos a sus pruebas (el +1
 * sin tipo de un sigilo de poder del iluminiano, +2 desde nivel 2 por `Cantidad_del_valor`), por el nombre normalizado de
 * la característica («fuerza»): las partes `bonificador` de su desglose, sin apilar los del mismo tipo. La misma regla que
 * la ficha de la API (`aplicar_bonificadores_de_caracteristica`). No se guardan en los rangos varios.
 */
export function bonosDeCaracteristicaDeRaciales(raciales: RacialDetalle[] | null | undefined): Map<string, PersonajeParteDto[]> {
    const porCaracteristica = new Map<string, BonificadorDeSiempre[]>();
    deSiempre(raciales, (b) => !!b.Caracteristica).forEach((f) => {
        const clave = normalizarTexto(f.bonificador.Caracteristica?.Nombre ?? '');
        porCaracteristica.set(clave, [...(porCaracteristica.get(clave) ?? []), f]);
    });
    const salida = new Map<string, PersonajeParteDto[]>();
    porCaracteristica.forEach((filas, clave) => salida.set(clave, partesApiladas(filas)));
    return salida;
}

/**
 * Los bonificadores condicionales de los rasgos que tiene el personaje, como los da la ficha de la API
 * (`bonificadoresCondicionales`): cada uno con su rasgo de origen, una vez por rasgo. Los de siempre no: se suman a la CA.
 */
export function bonificadoresCondicionalesDeRaciales(raciales: RacialDetalle[] | null | undefined): PersonajeBonificadorCondicional[] {
    const salida: PersonajeBonificadorCondicional[] = [];
    unaVezPorRasgo(raciales).forEach((racial) => {
        (racial.Bonificadores_condicionales ?? []).filter((b) => !esBonificadorDeSiempre(b)).forEach((b) => salida.push({
            objetivo: { Id: b.Objetivo.Id, Nombre: b.Objetivo.Nombre },
            tipoBonificador: { Id: b.Tipo_bonificador.Id, Nombre: b.Tipo_bonificador.Nombre },
            valor: toNumber(b.Cantidad),
            condicion: b.Condicion ?? '',
            contra: (b.Contra ?? []).map((c) => ({ ...c })),
            origen: `${racial.Nombre ?? ''}`.trim(),
            frase: b.Frase,
        }));
    });
    return salida;
}

/** `bonificadoresCondicionales` de la ficha de la API; los que no traen objetivo o valen 0 no se leen. */
export function leerBonificadoresCondicionales(raw: unknown): PersonajeBonificadorCondicional[] {
    return (Array.isArray(raw) ? raw : [])
        .filter((b: any) => b && typeof b === 'object' && b.objetivo && toNumber(b.valor) !== 0)
        .map((b: any) => ({
            objetivo: idNombre(b.objetivo, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            tipoBonificador: idNombre(b.tipoBonificador, { filtro: 'conIdONombre' }) ?? { Id: 0, Nombre: '' },
            valor: toNumber(b.valor),
            condicion: `${b.condicion ?? ''}`.trim(),
            contra: normalizarContraBonificador(Array.isArray(b.contra) ? b.contra : []),
            origen: `${b.origen ?? ''}`.trim(),
            frase: `${b.frase ?? ''}`.trim(),
        }));
}
