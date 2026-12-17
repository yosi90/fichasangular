import { ResistenciaEnergiaDato, ResistenciaEnergiaDeAptitud, ResistenciaEnergiaTotal } from 'src/app/interfaces/resistencia-energia';
import { normalizarTexto, toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';

/**
 * `Resistencias_energia` de una raza o una plantilla (cachés `razas` 45 y `plantillas` 31; tanda 8h) y de un rasgo racial
 * (cachés `razas` 52, `monstruos` 38 y `plantillas` 33, con `Se_suma`; tanda 8w).
 */
export function normalizarResistenciasEnergia(raw: any): ResistenciaEnergiaDato[] {
    return toArray(raw)
        .map((item: any) => {
            const dato: ResistenciaEnergiaDato = { Id_tipo: toInt(item?.Id_tipo), Tipo: toText(item?.Tipo), Valor: toInt(item?.Valor) };
            if (item?.Dgs_minimos !== undefined && item?.Dgs_minimos !== null)
                dato.Dgs_minimos = Math.max(1, toInt(item.Dgs_minimos, 1));
            if (item?.Se_suma !== undefined && item?.Se_suma !== null)
                dato.Se_suma = toBoolean(item.Se_suma);
            return dato;
        })
        .filter((dato) => dato.Id_tipo > 0 && dato.Valor > 0);
}

/**
 * `Resistencias_energia` de una aptitud de la tabla de una clase (caché `clases` 59, tanda 8w): sin `Id_tipo` (o `null`),
 * `Id_tipo` `null`, la energía que el personaje elige como extra de la aptitud.
 */
export function normalizarResistenciasEnergiaDeAptitud(raw: any): ResistenciaEnergiaDeAptitud[] {
    return toArray(raw)
        .map((item: any) => ({
            Id_tipo: toInt(item?.Id_tipo) > 0 ? toInt(item.Id_tipo) : null,
            Tipo: toText(item?.Tipo),
            Valor: toInt(item?.Valor),
            Se_suma: toBoolean(item?.Se_suma),
        }))
        .filter((dato) => dato.Valor > 0);
}

/** «Fuego 5, se suma» o «la energía elegida 10»: una resistencia como dato, para el detalle de un rasgo o una aptitud. */
export function textoDeResistenciaDato(dato: { Id_tipo?: number | null; Tipo: string; Valor: number; Se_suma?: boolean; }): string {
    const energia = toInt(dato.Id_tipo) > 0 ? `${dato.Tipo ?? ''}`.trim() : 'la energía elegida';
    return `${energia} ${dato.Valor}${dato.Se_suma ? ', se suma' : ''}`;
}

/** `resistenciasEnergia` de la ficha (`GET /personajes/{id}`; tanda 8h). */
export function normalizarResistenciasEnergiaTotales(raw: any): ResistenciaEnergiaTotal[] {
    return toArray(raw)
        .map((item: any) => ({
            idTipo: toInt(item?.idTipo),
            energia: toText(item?.energia),
            total: toInt(item?.total),
            origenes: toArray(item?.origenes).map((o: any) => ({ origen: toText(o?.origen), valor: toInt(o?.valor), cuenta: toBoolean(o?.cuenta) })),
        }))
        .filter((item) => item.idTipo > 0);
}

/** Si la raza o la plantilla tiene sus resistencias como dato: entonces la ficha las calcula y su texto no se guarda. */
export function tieneResistenciasComoDato(entidad: { Resistencias_energia?: ResistenciaEnergiaDato[] | null; } | null | undefined): boolean {
    return toArray(entidad?.Resistencias_energia).length > 0;
}

/** «Frío 20», el total de una resistencia de la ficha. */
export function valorDeResistenciaTotal(resistencia: ResistenciaEnergiaTotal): string {
    return `${resistencia.energia} ${resistencia.total}`.trim();
}

/** «Celestial 10 · Aasimar 5 (no se suma) · Resistencia a la energía 10»: de dónde sale el total. */
export function origenesDeResistenciaTotal(resistencia: ResistenciaEnergiaTotal): string {
    return resistencia.origenes.map((o) => `${o.origen} ${o.valor}${o.cuenta ? '' : ' (no se suma)'}`).join(' · ');
}

/** Lo que suma una dote a una resistencia (`Resistencia_energia` contra la energía elegida como su extra). */
export interface ResistenciaDeDote {
    nombre: string;
    idExtra: number;
    extra: string;
    valor: number;
}

/**
 * Por energía, la fila de la plantilla con más `Dgs_minimos` que no pasan de los suyos (`dgs`, DG raciales y niveles de
 * clase): la criatura celestial da frío 5 hasta 7 DG y 10 desde 8.
 */
export function resistenciasDeLaPlantillaASusDgs(filas: ResistenciaEnergiaDato[], dgs: number): ResistenciaEnergiaDato[] {
    const porTipo = new Map<number, ResistenciaEnergiaDato>();
    filas.forEach((fila) => {
        const minimo = Math.max(1, toInt(fila.Dgs_minimos, 1));
        if (minimo > Math.max(1, dgs))
            return;
        const previa = porTipo.get(fila.Id_tipo);
        if (!previa || minimo > Math.max(1, toInt(previa.Dgs_minimos, 1)))
            porTipo.set(fila.Id_tipo, fila);
    });
    return [...porTipo.values()];
}

/**
 * Una resistencia de un rasgo racial o de una aptitud de clase (tanda 8w; `otras` de `totales` en la API): su origen (el
 * nombre del rasgo, o «<aptitud> (<clase>)»), la energía y si se suma a las demás en lugar de contar solo la más alta.
 */
export interface ResistenciaDeOtraFuente {
    origen: string;
    idTipo: number;
    energia: string;
    valor: number;
    seSuma: boolean;
}

/**
 * Las resistencias de sus rasgos raciales (`Resistencias_energia` de cada uno; tanda 8w): cada rasgo una vez, aunque lo
 * tenga repetido, con su nombre como origen.
 */
export function resistenciasDeLosRaciales(
    raciales: ReadonlyArray<{ Id?: number; Nombre?: string; Resistencias_energia?: ResistenciaEnergiaDato[]; }> | null | undefined,
): ResistenciaDeOtraFuente[] {
    const vistos = new Set<string>();
    return (raciales ?? []).flatMap((racial) => {
        const nombre = `${racial?.Nombre ?? ''}`.trim();
        const clave = toInt(racial?.Id) > 0 ? `id:${toInt(racial?.Id)}` : `nombre:${normalizarTexto(nombre)}`;
        if (vistos.has(clave))
            return [];
        vistos.add(clave);
        return (racial?.Resistencias_energia ?? [])
            .filter((fila) => toInt(fila?.Id_tipo) > 0 && toInt(fila?.Valor) > 0)
            .map((fila) => ({ origen: nombre, idTipo: toInt(fila.Id_tipo), energia: `${fila.Tipo ?? ''}`, valor: toInt(fila.Valor), seSuma: fila.Se_suma === true }));
    });
}

/** Lo mínimo de una clase para sus resistencias: las aptitudes de cada nivel de su tabla. */
export interface ClaseConResistencias {
    Desglose_niveles?: ReadonlyArray<{
        Nivel: number;
        Especiales?: ReadonlyArray<{ Especial?: Record<string, any>; Resistencias_energia?: ResistenciaEnergiaDeAptitud[]; }>;
    }>;
}

/**
 * Las resistencias de las aptitudes de sus clases (`Resistencias_energia` de cada aptitud de `Desglose_niveles`; tanda 8w),
 * como `de_las_clases` de la API: por clase, aptitud y energía, la fila del nivel más alto que no pasa del que tiene en esa
 * clase (el cantor de tormentas: 5 a nivel 4, 10 a 6). Las de la energía elegida (`Id_tipo` `null`) valen a cada energía
 * que eligió como extra de esa aptitud (`elegidas`, por id de la aptitud). Origen: «<aptitud> (<clase>)».
 */
export function resistenciasDeLasAptitudesDeClase(
    clases: ReadonlyArray<{ nombre: string; nivel: number; clase: ClaseConResistencias | null; }>,
    elegidas: ReadonlyMap<number, ReadonlyArray<{ idTipo: number; energia: string; }>>,
): ResistenciaDeOtraFuente[] {
    const salida: ResistenciaDeOtraFuente[] = [];
    clases.forEach(({ nombre, nivel, clase }) => {
        // `${idEspecial}|${idTipo}` → la fila del nivel más alto, con el nombre de la aptitud.
        const mejor = new Map<string, { idEspecial: number; idTipo: number | null; nivel: number; aptitud: string; fila: ResistenciaEnergiaDeAptitud; }>();
        (clase?.Desglose_niveles ?? []).forEach((filaNivel) => {
            const nivelFila = toInt(filaNivel?.Nivel);
            if (nivelFila > nivel)
                return;
            (filaNivel?.Especiales ?? []).forEach((especialNivel) => {
                const idEspecial = toInt(especialNivel?.Especial?.['Id']);
                (especialNivel?.Resistencias_energia ?? []).forEach((fila) => {
                    const idTipo = toInt(fila?.Id_tipo) > 0 ? toInt(fila.Id_tipo) : null;
                    const clave = `${idEspecial}|${idTipo ?? ''}`;
                    const previa = mejor.get(clave);
                    if (!previa || nivelFila > previa.nivel)
                        mejor.set(clave, { idEspecial, idTipo, nivel: nivelFila, aptitud: `${especialNivel?.Especial?.['Nombre'] ?? ''}`.trim(), fila });
                });
            });
        });
        [...mejor.values()]
            .sort((a, b) => a.idEspecial - b.idEspecial || (a.idTipo ?? 0) - (b.idTipo ?? 0))
            .forEach(({ idEspecial, idTipo, aptitud, fila }) => {
                const origen = `${aptitud} (${nombre.trim()})`.trim();
                const energias = idTipo !== null ? [{ idTipo, energia: `${fila.Tipo ?? ''}` }] : [...(elegidas.get(idEspecial) ?? [])];
                energias.forEach(({ idTipo: id, energia }) =>
                    salida.push({ origen, idTipo: toInt(id), energia, valor: toInt(fila.Valor), seSuma: fila.Se_suma === true }));
            });
    });
    return salida;
}

/**
 * Las energías que eligió como extra de cada aptitud (`{ id de la aptitud: [{ idTipo, energia }] }`): el extra con el nombre
 * de una energía de `energias` (las de los tipos de daño, `energiasDeLosTiposDeDano`), como la API (`extras.nombre =
 * tipos_daños.nombre`). Cada energía una vez por aptitud.
 */
export function energiasElegidasDeLasAptitudes(
    aptitudes: ReadonlyArray<{ Id?: number; Extra?: string | null; }> | null | undefined,
    energias: ReadonlyArray<{ Id: number; Nombre: string; }>,
): Map<number, Array<{ idTipo: number; energia: string; }>> {
    const porNombre = new Map(energias.filter((e) => toInt(e?.Id) > 0).map((e) => [normalizarTexto(e.Nombre), e] as const));
    const salida = new Map<number, Array<{ idTipo: number; energia: string; }>>();
    (aptitudes ?? []).forEach((aptitud) => {
        const id = toInt(aptitud?.Id);
        const energia = porNombre.get(normalizarTexto(aptitud?.Extra ?? ''));
        if (id <= 0 || !energia)
            return;
        const lista = salida.get(id) ?? [];
        if (!lista.some((e) => e.idTipo === toInt(energia.Id)))
            lista.push({ idTipo: toInt(energia.Id), energia: `${energia.Nombre ?? ''}`.trim() });
        salida.set(id, lista);
    });
    return salida;
}

/**
 * El total de cada resistencia a la energía, con la misma regla que la ficha de la API (`resistenciasEnergia`,
 * `utils/resistencias_energia.py`): de la raza, las plantillas y las `otras` (sus rasgos raciales y sus aptitudes de clase,
 * tanda 8w) que no se suman cuenta la más alta (no se apilan), y cada dote suma la suya (Resistencia a la energía, SRD
 * épico: «tu resistencia actual aumenta en 10»), como las `otras` con `seSuma` (la quitina de la dromita). `dotes`, solo
 * las que suman.
 */
export function totalesDeResistencias(
    raza: { nombre: string; filas: ResistenciaEnergiaDato[]; } | null,
    plantillas: Array<{ nombre: string; filas: ResistenciaEnergiaDato[]; }>,
    dgs: number,
    dotes: ResistenciaDeDote[],
    otras: ReadonlyArray<ResistenciaDeOtraFuente> = [],
): ResistenciaEnergiaTotal[] {
    const porTipo = new Map<number, { energia: string; base: Array<[string, number]>; sumadas: Array<[string, number]>; }>();
    const entrada = (idTipo: number, energia: string) => {
        if (!porTipo.has(idTipo))
            porTipo.set(idTipo, { energia, base: [], sumadas: [] });
        return porTipo.get(idTipo)!;
    };
    (raza?.filas ?? []).forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).base.push([raza!.nombre, fila.Valor]));
    plantillas.forEach((plantilla) => resistenciasDeLaPlantillaASusDgs(plantilla.filas, dgs)
        .forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).base.push([plantilla.nombre, fila.Valor])));
    dotes.filter((dote) => dote.valor > 0 && dote.idExtra > 0)
        .forEach((dote) => entrada(dote.idExtra, dote.extra).sumadas.push([dote.nombre, dote.valor]));
    otras.filter((otra) => toInt(otra.idTipo) > 0 && toInt(otra.valor) > 0)
        .forEach((otra) => entrada(toInt(otra.idTipo), otra.energia)[otra.seSuma ? 'sumadas' : 'base'].push([otra.origen, toInt(otra.valor)]));
    return [...porTipo.entries()]
        .sort(([a], [b]) => a - b)
        .map(([idTipo, item]) => {
            const mejor = Math.max(0, ...item.base.map(([, valor]) => valor));
            let elegido = false;
            const origenes = item.base.map(([origen, valor]) => {
                const cuenta = !elegido && valor === mejor;
                elegido = elegido || cuenta;
                return { origen, valor, cuenta };
            });
            item.sumadas.forEach(([origen, valor]) => origenes.push({ origen, valor, cuenta: true }));
            return { idTipo, energia: item.energia, total: mejor + item.sumadas.reduce((suma, [, valor]) => suma + valor, 0), origenes };
        });
}
