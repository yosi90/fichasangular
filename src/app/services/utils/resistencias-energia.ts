import { ResistenciaEnergiaDato, ResistenciaEnergiaTotal } from 'src/app/interfaces/resistencia-energia';
import { toArray, toBoolean, toInt, toText } from 'src/app/services/utils/normalizacion';

/** `Resistencias_energia` de una raza o una plantilla (cachés `razas` 45 y `plantillas` 31; tanda 8h). */
export function normalizarResistenciasEnergia(raw: any): ResistenciaEnergiaDato[] {
    return toArray(raw)
        .map((item: any) => {
            const dato: ResistenciaEnergiaDato = { Id_tipo: toInt(item?.Id_tipo), Tipo: toText(item?.Tipo), Valor: toInt(item?.Valor) };
            if (item?.Dgs_minimos !== undefined && item?.Dgs_minimos !== null)
                dato.Dgs_minimos = Math.max(1, toInt(item.Dgs_minimos, 1));
            return dato;
        })
        .filter((dato) => dato.Id_tipo > 0 && dato.Valor > 0);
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
 * El total de cada resistencia a la energía, con la misma regla que la ficha de la API (`resistenciasEnergia`,
 * `utils/resistencias_energia.py`): de la raza y las plantillas cuenta la más alta (no se apilan), y cada dote suma la suya
 * (Resistencia a la energía, SRD épico: «tu resistencia actual aumenta en 10»). `dotes`, solo las que suman.
 */
export function totalesDeResistencias(
    raza: { nombre: string; filas: ResistenciaEnergiaDato[]; } | null,
    plantillas: Array<{ nombre: string; filas: ResistenciaEnergiaDato[]; }>,
    dgs: number,
    dotes: ResistenciaDeDote[],
): ResistenciaEnergiaTotal[] {
    const porTipo = new Map<number, { energia: string; base: Array<[string, number]>; dotes: Array<[string, number]>; }>();
    const entrada = (idTipo: number, energia: string) => {
        if (!porTipo.has(idTipo))
            porTipo.set(idTipo, { energia, base: [], dotes: [] });
        return porTipo.get(idTipo)!;
    };
    (raza?.filas ?? []).forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).base.push([raza!.nombre, fila.Valor]));
    plantillas.forEach((plantilla) => resistenciasDeLaPlantillaASusDgs(plantilla.filas, dgs)
        .forEach((fila) => entrada(fila.Id_tipo, fila.Tipo).base.push([plantilla.nombre, fila.Valor])));
    dotes.filter((dote) => dote.valor > 0 && dote.idExtra > 0)
        .forEach((dote) => entrada(dote.idExtra, dote.extra).dotes.push([dote.nombre, dote.valor]));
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
            item.dotes.forEach(([origen, valor]) => origenes.push({ origen, valor, cuenta: true }));
            return { idTipo, energia: item.energia, total: mejor + item.dotes.reduce((suma, [, valor]) => suma + valor, 0), origenes };
        });
}
