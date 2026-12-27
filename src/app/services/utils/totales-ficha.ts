import type { Clase, ClaseSegunExClase } from 'src/app/interfaces/clase';
import type { DoteGradoEspecial } from 'src/app/interfaces/dote';
import type { BonificadorDotePersonaje, BonificadoresDotesPersonaje, GradoSumadoPersonaje } from 'src/app/interfaces/personaje';
import { normalizarTexto, primerEntero, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';
import { detalleConSustituciones, type NivelSustitucionTomado } from 'src/app/services/utils/niveles-sustitucion';
import type { ExClaseDelPersonaje } from 'src/app/services/utils/prerrequisitos-evaluacion';

/*
 * Lo que la ficha suma de varias fuentes (tanda 8a de las reglas épicas), la misma cuenta que la API al leer la ficha
 * (`utils/totales_de_la_ficha.py`), siempre desde los datos:
 * - **Los grados que se suman entre clases**: los de un especial con `Grado.Sumable` (el ataque furtivo) y los de los
 *   especiales cuyos grados cuentan en otro (`Grado.Id_especial`). De cada clase cuenta su grado en el especial (la cifra
 *   más alta de sus filas hasta su nivel o, si es mayor, cuántos niveles distintos tienen fila), y el total suma las clases
 *   y lo que suman sus dotes (`Grados_especial`, cada vez que se tiene la dote). Solo cuentan los especiales que tiene el
 *   personaje, y una dote sola no da el especial. Las filas con el mismo enemigo predilecto fijo
 *   (`Id_enemigo_predilecto_fijo`: el matagigantes gnomo) son un solo enemigo, un grado; y una clase cuyas filas cuentan
 *   como de otra (`Cuenta_como_clase` de la fila: la furia del ojo de Gruumsh, como bárbaro) suma sus niveles a los de esa
 *   clase y da lo que sube la tabla de esa clase, aunque no tenga niveles en ella (tanda 8b). Una aptitud sustituta con
 *   grados de más (`Grado.Adicional`: la Forma salvaje menguada, 1) los suma a la cifra de cada fila de la tabla que
 *   sustituye (`Sustituida`; el druida mediano 6, 3/día sobre los 2/día del druida; tanda 8d). Lo que una clase da según
 *   los niveles de otra clase que es ex (`Segun_ex_clase`: el paladín caído del guardia negro; tanda 8e) es un origen más,
 *   «Guardia negro (ex paladín)», con sus filas a los niveles de la ex clase.
 * - **Los enemigos predilectos** (C4 de la revisión del máster de la tanda 8b): el total de un especial que se suma y da a
 *   elegir enemigos predilectos (`Grado.Sumable` y `Otorga_enemigo_predilecto`: «Enemigo predilecto») es cuántos enemigos
 *   distintos tiene elegidos (`colecciones.enemigosPredilectos`, que ya siguen la regla del *Manual del jugador*, las
 *   sustituciones y el enemigo fijo). Sale aunque no tenga el especial (los exploradores elfo, gnomo y kóbold tienen el
 *   suyo) y no sale sin enemigos. Sus orígenes, de las filas de sus clases y de sus dotes, son informativos.
 * - **La reducción del daño que se apila** (`Rd_se_apila` del especial o de la dote): la mejor «/-» de las que no se apilan
 *   más la suma de las que se apilan, en una sola entrada.
 */

// La cifra que `conTotal` cambia por el total (sin signo: «+1d6» queda «+9d6»). La cifra de un extra la lee `primerEntero`
// de `normalizacion.ts` («6d6» → 6, «+12 PG» → 12; `null` en «Nada»).
const NUMERO = /\d+/;

/**
 * El grado de una clase en un especial con sus filas hasta su nivel: la cifra más alta de sus extras o, si es mayor,
 * cuántos niveles distintos tiene (las filas sin cifra de una tabla que sube de uno en uno: el asesino 1-9).
 */
export function gradoDeLasFilas(filas: Array<{ nivel: number; extra: unknown; }>): number {
    if (filas.length < 1)
        return 0;
    const cifras = filas.map((fila) => primerEntero(fila.extra)).filter((cifra): cifra is number => cifra !== null);
    return Math.max(cifras.length > 0 ? Math.max(...cifras) : 0, new Set(filas.map((fila) => toInt(fila.nivel))).size);
}

/**
 * El extra de una fila con `grados` más en su cifra («2/día» con 1 → «3/día»); sin cifra («Nada»), el mismo. Como
 * `con_grados_de_mas` de la API (tanda 8d: la fila de la forma salvaje del druida que cambia la Forma salvaje menguada).
 */
export function conGradosDeMas(extra: unknown, grados: number): unknown {
    const cifra = primerEntero(extra);
    return cifra === null || !grados ? extra : toText(extra).replace(NUMERO, `${cifra + grados}`);
}

/** El extra con el total («3d6» con 9 → «9d6»); sin plantilla con número, el número. */
export function conTotal(plantilla: string | null | undefined, total: number): string {
    const texto = toText(plantilla).trim();
    return NUMERO.test(texto) ? texto.replace(NUMERO, `${total}`) : `${total}`;
}

/**
 * El especial al que suman los grados de un especial de la tabla de una clase (`Especial.Grado`): el otro especial
 * (`Id_especial`), el propio si se suma entre clases (`Sumable`) o `null` si no se suma.
 */
export function idTotalDelEspecial(especial: Record<string, any> | null | undefined): number | null {
    const otro = toInt(especial?.['Grado']?.['Id_especial']);
    if (otro > 0)
        return otro;
    const id = toInt(especial?.['Id']);
    return especial?.['Grado']?.['Sumable'] === true && id > 0 ? id : null;
}

/** Una clase del personaje con su nivel en ella y los niveles de sustitución que tiene de ella (tanda 8c, H1). */
export interface ClaseParaGrados {
    clase: Clase | null | undefined;
    nivel: number;
    /** Sus niveles de sustitución: su tabla se lee con lo que quitan y lo que dan (`detalleConSustituciones`). */
    tomados?: readonly NivelSustitucionTomado[];
}

/**
 * Las filas de la tabla de la clase hasta su nivel; con niveles de sustitución, cada nivel con lo que quitan (el druida
 * semiorco pierde la forma salvaje del 6.º y las de después se retrasan) y lo que dan (la «Forma salvaje menguada» del
 * druida mediano), como `_filas_de_cada_clase` de la API.
 */
function detallesHastaSuNivel({ clase, nivel, tomados }: ClaseParaGrados) {
    if (!clase || !tomados?.length)
        return (clase?.Desglose_niveles ?? []).filter((detalle) => toInt(detalle?.Nivel) <= toInt(nivel));
    return Array.from({ length: Math.max(0, toInt(nivel)) }, (_, i) => detalleConSustituciones(clase, i + 1, tomados))
        .filter((detalle) => !!detalle);
}

/** El origen de lo que da una clase según los niveles de otra ex: «Guardia negro (ex paladín)» (tanda 8e; como la API). */
export function origenSegunExClase(clase: string, claseEx: string): string {
    return `${toText(clase).trim()} (ex ${toText(claseEx).trim().toLowerCase()})`;
}

/**
 * Las filas de `Segun_ex_clase` de la clase que cuentan con su nivel en ella y las clases ex del personaje (tanda 8e): la
 * otra clase es ex, con `Nivel_ex` niveles en ella, y esta llega a `Nivel` (el compañero muerto viviente, desde el 5.º de
 * guardia negro).
 */
export function filasSegunExClase(clase: Clase | null | undefined, nivel: number,
    exClases: ReadonlyArray<ExClaseDelPersonaje>): ClaseSegunExClase[] {
    return (clase?.Segun_ex_clase ?? []).filter((fila) => {
        const ex = exClases.find((item) => toInt(item.id) === toInt(fila?.Clase_ex?.Id));
        return !!ex && toInt(fila?.Nivel, 1) <= toInt(nivel) && toInt(fila?.Nivel_ex) <= toInt(ex.nivel);
    });
}

/**
 * Lo que gana la clase en su nivel `nivel` según los niveles de otra ex (tanda 8e): por aptitud, su fila de más niveles de
 * la ex clase de las que cuentan y empiezan en ese nivel (al subir a guardia negro 1 con 9 de paladín, el castigar al bien
 * 3/día, no también el 1/día y el 2/día).
 */
export function otorgadasSegunExClaseEnNivel(clase: Clase | null | undefined, nivel: number,
    exClases: ReadonlyArray<ExClaseDelPersonaje>): ClaseSegunExClase[] {
    const mejores = new Map<number, ClaseSegunExClase>();
    filasSegunExClase(clase, nivel, exClases)
        .filter((fila) => toInt(fila?.Nivel, 1) === toInt(nivel))
        .forEach((fila) => {
            const id = toInt(fila?.Especial?.Id);
            if (id > 0 && toInt(fila.Nivel_ex) >= toInt(mejores.get(id)?.Nivel_ex, 0))
                mejores.set(id, fila);
        });
    return [...mejores.values()];
}

/** Una dote del personaje (una entrada por cada vez que la tiene) con los grados que suma. Sin `cuenta`, cuenta. */
export interface DoteParaGrados {
    nombre: string;
    gradosEspecial: Array<Pick<DoteGradoEspecial, 'Id_especial' | 'Cantidad'>> | null | undefined;
    /** `false` si la conserva sin sus prerrequisitos o la tiene suspendida: entonces no suma. */
    cuenta?: boolean;
}

/**
 * Los totales de los especiales que se suman entre clases que tiene el personaje, como `gradosSumados` de la ficha de la
 * API. `tieneEspecial` dice si el personaje tiene un especial (sus aptitudes de clase: uno sustituido o no elegido no
 * suma). El nombre del especial y la plantilla de su extra (el extra con la cifra más baja: «1d6») salen de las tablas de
 * `catalogo` (por defecto, las de sus clases). `enemigosElegidos`, cuántos enemigos predilectos distintos tiene: el total de
 * los especiales de enemigo predilecto.
 */
export function calcularGradosSumados(
    clases: ClaseParaGrados[],
    tieneEspecial: (idEspecial: number) => boolean,
    dotes: DoteParaGrados[],
    catalogo: Array<Clase | null | undefined> = clases.map((item) => item.clase),
    enemigosElegidos = 0,
    exClases: ReadonlyArray<ExClaseDelPersonaje> = [],
): GradoSumadoPersonaje[] {
    // De cada clase y especial, sus filas; agrupadas por el especial al que suman.
    const filas = new Map<number, Map<string, Array<{ nivel: number; extra: unknown; }>>>();
    // `${idTotal}|${clase}` → sus niveles y la clase como la que cuentan (`Cuenta_como_clase` de alguna de sus filas).
    const como = new Map<string, { nivelClase: number; idComo: number; }>();
    const fijosVistos = new Set<string>();
    clases.forEach((item) => {
        const { clase, nivel } = item;
        const nombreClase = toText(clase?.Nombre).trim();
        detallesHastaSuNivel(item)
            .forEach((detalle) => (detalle?.Especiales ?? []).forEach((fila) => {
                const especial = (fila?.Especial ?? {}) as Record<string, any>;
                const idEspecial = toInt(especial['Id']);
                const idTotal = idTotalDelEspecial(especial);
                if (idTotal === null || !tieneEspecial(idEspecial))
                    return;
                const clave = `${nombreClase}|${idEspecial}`;
                const idComo = toInt(fila?.Cuenta_como_clase?.Id);
                if (idComo > 0)
                    como.set(`${idTotal}|${nombreClase}`, { nivelClase: toInt(nivel), idComo });
                // El mismo enemigo fijo en varias filas es un solo enemigo: su primera fila.
                const fijo = toInt(fila?.Id_enemigo_predilecto_fijo);
                if (fijo > 0) {
                    const visto = `${idTotal}|${clave}|${fijo}`;
                    if (fijosVistos.has(visto))
                        return;
                    fijosVistos.add(visto);
                }
                const deLaClase = filas.get(idTotal) ?? new Map<string, Array<{ nivel: number; extra: unknown; }>>();
                const adicional = fila?.Sustituida === true ? toInt(especial['Grado']?.['Adicional']) : 0;
                const extra = adicional > 0 ? conGradosDeMas(fila?.Extra, adicional) : fila?.Extra;
                deLaClase.set(clave, [...(deLaClase.get(clave) ?? []), { nivel: toInt(fila?.Nivel) || toInt(detalle?.Nivel), extra }]);
                filas.set(idTotal, deLaClase);
            }));
        // Lo que da según los niveles de otra clase ex (el paladín caído del guardia negro; tanda 8e): un origen más, con
        // sus filas a los niveles de la ex clase. El especial, con su `Grado`, de las tablas del catálogo.
        filasSegunExClase(clase, nivel, exClases).forEach((fila) => {
            const idEspecial = toInt(fila?.Especial?.Id);
            const idTotal = idTotalDelEspecial(especialDelCatalogo(catalogo, idEspecial));
            if (idTotal === null || !tieneEspecial(idEspecial))
                return;
            const clave = `${origenSegunExClase(nombreClase, toText(fila?.Clase_ex?.Nombre))}|${idEspecial}`;
            const deLaClase = filas.get(idTotal) ?? new Map<string, Array<{ nivel: number; extra: unknown; }>>();
            deLaClase.set(clave, [...(deLaClase.get(clave) ?? []), { nivel: toInt(fila?.Nivel_ex), extra: toText(fila?.Extra?.Nombre) }]);
            filas.set(idTotal, deLaClase);
        });
    });
    const nivelesEn = (idClase: number) => clases
        .filter((item) => toInt(item.clase?.Id) === idClase)
        .reduce((suma, item) => suma + toInt(item.nivel), 0);

    const origenes = new Map<number, Map<string, number>>();
    const sumar = (idTotal: number, origen: string, grado: number) => {
        const deEse = origenes.get(idTotal) ?? new Map<string, number>();
        deEse.set(origen, (deEse.get(origen) ?? 0) + grado);
        origenes.set(idTotal, deEse);
    };
    // Los niveles que ya cuentan en la tabla de otra clase, por `${idTotal}|${idClase}`: se van sumando, por orden de clase.
    const nivelesEnLaTabla = new Map<string, number>();
    filas.forEach((deLaClase, idTotal) => [...deLaClase.entries()]
        .map(([clave, filasDeLaClase]) => ({ clase: clave.slice(0, clave.lastIndexOf('|')), idEspecial: toInt(clave.slice(clave.lastIndexOf('|') + 1)), filasDeLaClase }))
        .sort((a, b) => a.clase < b.clase ? -1 : a.clase > b.clase ? 1 : a.idEspecial - b.idEspecial)
        .forEach(({ clase, filasDeLaClase }) => {
            const datosComo = como.get(`${idTotal}|${clase}`);
            let grado: number;
            if (datosComo) {
                const tabla = filasDeLaTabla(catalogo, datosComo.idComo, idTotal);
                const clave = `${idTotal}|${datosComo.idComo}`;
                const antes = nivelesEnLaTabla.get(clave) ?? nivelesEn(datosComo.idComo);
                const despues = antes + datosComo.nivelClase;
                nivelesEnLaTabla.set(clave, despues);
                grado = gradoDeLasFilas(tabla.filter((fila) => fila.nivel <= despues))
                    - gradoDeLasFilas(tabla.filter((fila) => fila.nivel <= antes));
            } else
                grado = gradoDeLasFilas(filasDeLaClase);
            if (grado > 0)
                sumar(idTotal, clase, grado);
        }));
    // Una dote sola no da el especial: solo suma a uno que ya tiene de alguna clase.
    dotes.filter((dote) => dote.cuenta !== false).forEach((dote) => (dote.gradosEspecial ?? []).forEach((grado) => {
        const idTotal = toInt(grado?.Id_especial);
        const cantidad = toInt(grado?.Cantidad);
        if (cantidad > 0 && filas.has(idTotal))
            sumar(idTotal, toText(dote.nombre).trim(), cantidad);
    }));

    // Los enemigos predilectos: el total, de los elegidos; sin ninguno, no sale.
    const deEnemigos = totalesDeEnemigos(catalogo);
    const ids = new Set([...origenes.keys()].filter((idTotal) => filas.has(idTotal) && !deEnemigos.has(idTotal)));
    if (enemigosElegidos > 0)
        deEnemigos.forEach((idTotal) => ids.add(idTotal));
    const { nombres, plantillas } = nombresYPlantillas(catalogo, [...ids]);
    return [...ids]
        .sort((a, b) => a - b)
        .map((idTotal) => {
            const deCadaUno = origenes.get(idTotal) ?? new Map<string, number>();
            const total = deEnemigos.has(idTotal)
                ? enemigosElegidos
                : [...deCadaUno.values()].reduce((suma, grado) => suma + grado, 0);
            return {
                idEspecial: idTotal,
                especial: nombres.get(idTotal) ?? '',
                total,
                extra: conTotal(plantillas.get(idTotal), total),
                origenes: [...deCadaUno.entries()].map(([origen, grado]) => ({ origen, grado })),
            };
        })
        .filter((item) => item.total > 0);
}

/** El especial `idEspecial` (con su `Grado`) de alguna tabla de `catalogo`, o `null`. */
function especialDelCatalogo(catalogo: Array<Clase | null | undefined>, idEspecial: number): Record<string, any> | null {
    for (const clase of catalogo)
        for (const detalle of clase?.Desglose_niveles ?? [])
            for (const fila of detalle?.Especiales ?? [])
                if (toInt((fila?.Especial as Record<string, any>)?.['Id']) === idEspecial)
                    return fila.Especial as Record<string, any>;
    return null;
}

/** Los especiales de las tablas de `catalogo` cuyo total es cuántos enemigos predilectos tiene: se suman y dan a elegir uno. */
function totalesDeEnemigos(catalogo: Array<Clase | null | undefined>): Set<number> {
    const ids = new Set<number>();
    catalogo.forEach((clase) => (clase?.Desglose_niveles ?? []).forEach((detalle) => (detalle?.Especiales ?? []).forEach((fila) => {
        const especial = (fila?.Especial ?? {}) as Record<string, any>;
        if (especial['Grado']?.['Sumable'] === true && toBoolean(especial['Otorga_enemigo_predilecto']) && toInt(especial['Id']) > 0)
            ids.add(toInt(especial['Id']));
    })));
    return ids;
}

/**
 * Las filas de la tabla de la clase `idClase` (de `catalogo`) en el especial `idTotal` o en los que cuentan en su total
 * (`Grado.Id_especial`), como `_SQL_TABLA_COMO` de la API: la tabla de la clase como la que cuentan los niveles de otra.
 */
function filasDeLaTabla(catalogo: Array<Clase | null | undefined>, idClase: number, idTotal: number): Array<{ nivel: number; extra: unknown; }> {
    const clase = catalogo.find((item) => toInt(item?.Id) === idClase);
    return (clase?.Desglose_niveles ?? []).flatMap((detalle) => (detalle?.Especiales ?? [])
        .filter((fila) => {
            const especial = (fila?.Especial ?? {}) as Record<string, any>;
            const otro = toInt(especial['Grado']?.['Id_especial']);
            return (otro > 0 ? otro : toInt(especial['Id'])) === idTotal;
        })
        .map((fila) => ({ nivel: toInt(fila?.Nivel) || toInt(detalle?.Nivel), extra: fila?.Extra })));
}

/** El nombre de cada especial y la plantilla de su extra (el extra con la cifra más baja de sus filas en cualquier clase). */
function nombresYPlantillas(catalogo: Array<Clase | null | undefined>, ids: number[]): { nombres: Map<number, string>; plantillas: Map<number, string>; } {
    const buscados = new Set(ids);
    const nombres = new Map<number, string>();
    const mejores = new Map<number, { cifra: number; texto: string; }>();
    catalogo.forEach((clase) => (clase?.Desglose_niveles ?? []).forEach((detalle) => (detalle?.Especiales ?? []).forEach((fila) => {
        const especial = (fila?.Especial ?? {}) as Record<string, any>;
        const id = toInt(especial['Id']);
        if (!buscados.has(id))
            return;
        const nombre = toText(especial['Nombre']).trim();
        if (nombre.length > 0 && !nombres.has(id))
            nombres.set(id, nombre);
        const cifra = primerEntero(fila?.Extra);
        if (cifra !== null && cifra < (mejores.get(id)?.cifra ?? Number.POSITIVE_INFINITY))
            mejores.set(id, { cifra, texto: toText(fila?.Extra).trim() });
    })));
    return { nombres, plantillas: new Map([...mejores.entries()].map(([id, { texto }]) => [id, texto])) };
}

/**
 * Un prerrequisito de aptitud de clase (`clase_especial`) de un especial que se suma entre clases: si pide un grado
 * («Ataque furtivo +3d6»), `true` o `false` según el total (total ≥ el número); si no pide extra, `true` cuando tiene
 * grados de él, también de una aptitud que cuenta en él (`Grado.Id_especial`: la forma salvaje muerta viviente del
 * asolador o la menguada del druida mediano cumplen «Forma salvaje»; tanda 8c, H7). `null` si no aplica y vale la
 * comparación de siempre.
 */
export function cumpleGradoPedido(
    pedido: Record<string, any>,
    gradosSumados: GradoSumadoPersonaje[] | null | undefined,
): boolean | null {
    if (!gradosSumados?.length)
        return null;
    const extra = toText(pedido?.['Extra'] ?? pedido?.['extra']).trim();
    const cifra = primerEntero(extra);
    if (cifra === null && extra.length > 0 && normalizarTexto(extra) !== 'nada')
        return null;
    const id = toInt(pedido?.['Id_especial'] ?? pedido?.['id_especial'] ?? pedido?.['Id'] ?? pedido?.['id']);
    const nombre = normalizarTexto(toText(pedido?.['Clase_especial'] ?? pedido?.['Especial'] ?? pedido?.['Nombre']));
    const grado = gradosSumados.find((item) => (id > 0 && item.idEspecial === id)
        || (id <= 0 && nombre.length > 0 && normalizarTexto(item.especial) === nombre));
    if (cifra === null)
        return grado && grado.total > 0 ? true : null;
    return grado ? grado.total >= cifra : null;
}

/** Una reducción del daño con su origen y si se suma a la de los rasgos de clase. */
export interface ReduccionDanoFuente {
    Modificador: string;
    Origen: string;
    seApila?: boolean;
}

/** Si una reducción del daño no la supera nada («5/-»). */
function esSinTipo(modificador: string): boolean {
    return /^\s*\d+\s*\/\s*[-–—]\s*$/.test(modificador);
}

/**
 * Las reducciones del daño con las que se apilan juntas (Piel gruesa con la del bárbaro: 5/- + 3/- = 8/-): si alguna «/-»
 * se apila, una sola entrada con la mejor «/-» de las que no se apilan más la suma de las que se apilan, con sus orígenes
 * unidos; las demás quedan como estaban. Sin ninguna que se apile, como estaban.
 */
export function combinarReduccionesDano(fuentes: ReduccionDanoFuente[]): Array<{ Modificador: string; Origen: string; }> {
    const sinMarca = ({ Modificador, Origen }: ReduccionDanoFuente) => ({ Modificador, Origen });
    const apilables = fuentes.filter((fuente) => fuente.seApila === true && esSinTipo(fuente.Modificador));
    if (apilables.length < 1)
        return fuentes.map(sinMarca);
    const noApilables = fuentes.filter((fuente) => !apilables.includes(fuente) && esSinTipo(fuente.Modificador));
    const mejor = noApilables.reduce<ReduccionDanoFuente | null>(
        (mayor, fuente) => (primerEntero(fuente.Modificador) ?? 0) > (primerEntero(mayor?.Modificador) ?? 0) ? fuente : mayor, null);
    const partes = [...(mejor ? [mejor] : []), ...apilables];
    const total = partes.reduce((suma, fuente) => suma + (primerEntero(fuente.Modificador) ?? 0), 0);
    const combinada = { Modificador: `${total}/-`, Origen: [...new Set(partes.map((fuente) => fuente.Origen).filter((origen) => origen.length > 0))].join(', ') };
    return [
        ...fuentes.filter((fuente) => !esSinTipo(fuente.Modificador)).map(sinMarca),
        combinada,
    ];
}

/**
 * La resistencia a conjuros con lo que suman las dotes cada vez que se tienen (Resistencia a conjuros mejorada, +2; tanda
 * 8a de las reglas épicas): sobre la más alta que ya tiene, con los orígenes unidos. Una RC escrita como texto («11 + su
 * nivel de clase») lleva la suma detrás. Sin RC, las dotes no dan ninguna.
 */
export function resistenciaConjurosConDotes(
    rcs: Array<{ Modificador: string; Origen: string; }> | null | undefined,
    dotes: Array<{ origen: string; valor: number; }>,
): Array<{ Modificador: string; Origen: string; }> {
    const lista = [...(rcs ?? [])];
    const suman = dotes.filter((dote) => toInt(dote.valor) !== 0);
    const total = suman.reduce((suma, dote) => suma + toInt(dote.valor), 0);
    if (lista.length < 1 || total === 0)
        return lista;
    const numerica = (rc: { Modificador: string; }) => /^\s*\d+\s*$/.test(`${rc?.Modificador ?? ''}`);
    const numericas = lista.filter(numerica);
    const mejor = numericas.length > 0
        ? numericas.reduce((mayor, rc) => Number(rc.Modificador) > Number(mayor.Modificador) ? rc : mayor)
        : lista[0];
    const origenes = [...new Set([mejor.Origen, ...suman.map((dote) => toText(dote.origen).trim())].filter((origen) => `${origen ?? ''}`.length > 0))];
    const modificador = numerica(mejor)
        ? `${Number(mejor.Modificador) + total}`
        : `${`${mejor.Modificador}`.trim()} ${total > 0 ? '+' : '-'} ${Math.abs(total)}`;
    return lista.map((rc) => rc === mejor ? { Modificador: modificador, Origen: origenes.join(', ') } : rc);
}

/** `(clave de bonificadoresDotes, clave de Modificadores)`: lo que suma cada dote cada vez que se tiene. */
const BONIFICADORES_DE_DOTES: ReadonlyArray<[keyof BonificadoresDotesPersonaje, string]> = [
    ['ataque', 'Ataque'],
    ['ataqueArma', 'Ataque_arma'],
    ['danoArma', 'Dano_arma'],
    ['resistenciaConjuros', 'Resistencia_conjuros'],
    ['correr', 'Correr'],
    ['armaduraNatural', 'Armadura_natural'],
    ['ca', 'Ca'],
];

/**
 * Lo que suman sus dotes, como `bonificadoresDotes` de la ficha de la API: por cada vez que tiene la dote (las que cuentan),
 * su nombre, su extra (el arma elegida; `null` sin extra) y lo que suma a todos los ataques, al ataque y al daño con el
 * arma elegida, a la resistencia a conjuros, a la velocidad en tierra, a la armadura natural y a la CA.
 */
export function bonificadoresDeDotes(
    dotes: Array<{ nombre: string; extra?: string | null; modificadores: Record<string, unknown> | null | undefined; }>,
): BonificadoresDotesPersonaje {
    const salida: BonificadoresDotesPersonaje = { ataque: [], ataqueArma: [], danoArma: [], resistenciaConjuros: [], correr: [], armaduraNatural: [], ca: [] };
    dotes.forEach((dote) => BONIFICADORES_DE_DOTES.forEach(([clave, columna]) => {
        const valor = toInt(dote.modificadores?.[columna]);
        const pierdeArmadura = toInt(dote.modificadores?.['Pierde_armadura']);
        if (valor !== 0)
            salida[clave].push({
                origen: toText(dote.nombre).trim(), extra: toText(dote.extra).trim() || null, valor,
                ...(pierdeArmadura > 0 ? { pierdeArmadura } : {}),
            });
    }));
    return salida;
}

/**
 * Lo que suman sus dotes a la CA, como `armadura_natural_de_dotes` y `ca_de_dotes` de la API: `armaduraNatural` (no cuenta de
 * toque; ninguna si sus subtipos la pierden) y `total`, con lo que suman a la CA sin más, que se apila con todo.
 */
export function caDeDotes(bonificadores: Partial<Pick<BonificadoresDotesPersonaje, 'armaduraNatural' | 'ca'>> | null | undefined, sinArmaduraNatural = false):
    { total: number; armaduraNatural: number; partes: { origen: string; tipo: string; valor: number; }[]; } {
    const naturales = sinArmaduraNatural ? [] : bonificadores?.armaduraNatural ?? [];
    const suma = (lista: BonificadorDotePersonaje[]) => lista.reduce((total, item) => total + toInt(item.valor), 0);
    const partes = (lista: BonificadorDotePersonaje[], tipo: string) => lista.map(({ origen, valor }) => ({ origen, tipo, valor }));
    const deLaCa = bonificadores?.ca ?? [];
    return {
        total: suma(naturales) + suma(deLaCa), armaduraNatural: suma(naturales),
        partes: [...partes(naturales, 'armadura natural'), ...partes(deLaCa, 'dote')],
    };
}

/**
 * Los pies que suman sus dotes a la velocidad en tierra (Velocidad épica, +30), salvo las que no suman con la armadura que
 * lleva puesta (`armaduraQueLleva`, la categoría que cuenta: 0 sin armadura, 1 ligera, 2 intermedia, 3 pesada; la
 * `pierdeArmadura` de la entrada: Velocidad épica, «solo con armadura intermedia, ligera o sin armadura»), como
 * `correr_de_dotes` de la API (tanda 8b).
 */
export function correrDeDotes(bonificadores: Pick<BonificadoresDotesPersonaje, 'correr'>, armaduraQueLleva = 0): number {
    return (bonificadores.correr ?? [])
        .filter((item) => !(toInt(item.pierdeArmadura) > 0 && armaduraQueLleva >= toInt(item.pierdeArmadura)))
        .reduce((total, item) => total + toInt(item.valor), 0);
}
