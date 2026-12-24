import { AptitudSortilega } from 'src/app/interfaces/aptitud-sortilega';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { doteQueSeUsa } from 'src/app/services/utils/dote-mapper';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';

/**
 * Las aptitudes sortílegas de los rasgos raciales del personaje (`Sortilegas` de cada racial: los poderes que un githyanki
 * gana a nivel 3, 6 y 9), en la creación y en la subida de nivel. La misma regla que la ficha de la API
 * (`utils/racial_sortilegas.py`): se suman a las que tiene (las de su raza, las guardadas), detrás y sin repetir un
 * conjuro, con el nombre del rasgo como `Origen`. Las de una aptitud de clase (`De_aptitud`) se suman siempre, porque son
 * otros usos, y se vuelven a dar enteras cada vez. Guía `docs/publica/RAZAS_MUTADAS.md`.
 *
 * Además, las de un rasgo que ya no tiene (lo sustituyó la progresión) salen: las que llevan su nombre como `Origen` y
 * uno de sus conjuros. `antes`, los rasgos de los que se partía (con su progresión, de donde salen los que pudo ganar).
 */
export function sortilegasConLasDeRasgos(
    actuales: AptitudSortilega[] | null | undefined,
    ahora: RacialDetalle[] | null | undefined,
    antes: RacialDetalle[] | null | undefined = [],
): AptitudSortilega[] {
    const tiene = new Set((ahora ?? []).map((racial) => toInt(racial?.Id)));
    const quitados = rasgosPosibles([...(antes ?? []), ...(ahora ?? [])]).filter((racial) => !tiene.has(toInt(racial?.Id)));
    const deUnQuitado = (sortilega: AptitudSortilega) => quitados.some((racial) =>
        normalizarTexto(racial.Nombre) === normalizarTexto(sortilega?.Origen)
        && (racial.Sortilegas ?? []).some((s) => toInt(s?.Conjuro?.Id) === toInt(sortilega?.Conjuro?.Id)));
    const resultado = sortilegasPropias(actuales).filter((sortilega) => !deUnQuitado(sortilega));
    const conjuros = new Set(resultado.map((sortilega) => toInt(sortilega?.Conjuro?.Id)));
    for (const racial of ahora ?? []) {
        for (const sortilega of racial?.Sortilegas ?? []) {
            const id = toInt(sortilega?.Conjuro?.Id);
            if (id <= 0 || (conjuros.has(id) && !racial.De_aptitud))
                continue;
            if (!racial.De_aptitud)
                conjuros.add(id);
            resultado.push({
                Conjuro: { ...sortilega.Conjuro },
                Nivel_lanzador: sortilega.Nivel_lanzador,
                Usos_diarios: `${sortilega.Usos_diarios ?? ''}`.trim(),
                Descripcion: '',
                Dgs_necesarios: 0,
                Origen: `${racial.Nombre ?? ''}`.trim(),
                ...(racial.De_aptitud ? { De_aptitud: true, ...nivelDeLaClase(racial, sortilega.Nivel_lanzador) } : {}),
            });
        }
    }
    return resultado;
}

/** El nivel de lanzador de la sortílega de una aptitud cuyo texto pide «sus niveles de clase»: los de la suya. */
function nivelDeLaClase(racial: RacialDetalle, texto: AptitudSortilega['Nivel_lanzador']): Pick<AptitudSortilega, 'Nivel_lanzador_total'> {
    return toInt(racial.Nivel_de_su_clase) > 0 && normalizarTexto(`${texto ?? ''}`) === 'igual a sus niveles de clase'
        ? { Nivel_lanzador_total: toInt(racial.Nivel_de_su_clase) } : {};
}

/** Las que se guardan con el personaje: sin las que dan sus aptitudes de clase, que la API calcula al leer. */
export function sortilegasPropias(sortilegas: AptitudSortilega[] | null | undefined): AptitudSortilega[] {
    return (sortilegas ?? []).filter((sortilega) => sortilega?.De_aptitud !== true);
}

/** Lo que miran de sus dotes: la dote y, de su contexto, el conjuro elegido y si no la puede usar. */
type DoteConSortilegas = {
    Dote: Pick<DoteContextual['Dote'], 'Id' | 'Nombre' | 'Sortilegas'>;
    Contexto: Pick<DoteContextual['Contexto'], 'Extra' | 'Id_extra'> & { Sin_prerrequisitos?: boolean; Suspendida?: boolean; Perdida_por?: string[]; };
};

/**
 * Las aptitudes sortílegas que dan sus dotes, como `con_las_de_las_dotes` de la API: se suman siempre, aunque ya tenga el
 * mismo conjuro por otro lado. No se guardan (la API las calcula al leer): solo son para la vista previa.
 */
export function sortilegasDeLasDotes(dotes: readonly DoteConSortilegas[] | null | undefined): AptitudSortilega[] {
    const enUso = (dotes ?? []).filter((d) => d?.Dote && doteQueSeUsa(d as DoteContextual));
    const suyas = new Set(enUso.map((d) => toInt(d.Dote.Id)));
    const vistas = new Set<string>();
    return enUso.flatMap(({ Dote: dote, Contexto: contexto }) => (dote.Sortilegas ?? []).flatMap((sortilega) => {
        const conjuro = sortilega.Conjuro ?? { Id: toInt(contexto?.Id_extra), Nombre: `${contexto?.Extra ?? ''}`.trim() };
        const clave = `${dote.Id}|${conjuro.Id}`;
        if (toInt(conjuro.Id) <= 0 || vistas.has(clave))
            return [];
        vistas.add(clave);
        const mejora = sortilega.Mejora && suyas.has(toInt(sortilega.Mejora.Dote.Id)) ? sortilega.Mejora : null;
        return [{
            Conjuro: { ...conjuro } as AptitudSortilega['Conjuro'],
            Nivel_lanzador: sortilega.Nivel_lanzador,
            Usos_diarios: (mejora ?? sortilega).Usos_diarios,
            Descripcion: '',
            Dgs_necesarios: 0,
            Origen: dote.Nombre,
        }];
    }));
}

/** Las de la ficha guardada sin las de sus dotes (que la API añade al leer): las que tiene por lo demás. */
export function sortilegasSinLasDeLasDotes(sortilegas: AptitudSortilega[] | null | undefined,
    dotes: readonly DoteConSortilegas[] | null | undefined): AptitudSortilega[] {
    const resto = [...(sortilegas ?? [])];
    for (const suya of sortilegasDeLasDotes(dotes)) {
        const i = resto.findIndex((s) => toInt(s?.Conjuro?.Id) === toInt(suya.Conjuro.Id)
            && normalizarTexto(s?.Origen) === normalizarTexto(suya.Origen));
        if (i >= 0)
            resto.splice(i, 1);
    }
    return resto;
}

/** Los rasgos y los que pueden ganar con su progresión (también los que ganan esos), una vez cada uno. */
export function rasgosPosibles(raciales: RacialDetalle[]): RacialDetalle[] {
    const vistos = new Map<number, RacialDetalle>();
    const pendientes = [...raciales];
    while (pendientes.length > 0) {
        const racial = pendientes.shift();
        if (!racial || vistos.has(toInt(racial.Id)))
            continue;
        vistos.set(toInt(racial.Id), racial);
        (racial.Progresion ?? []).forEach((fila) => {
            if (fila?.Gana)
                pendientes.push(fila.Gana);
        });
    }
    return [...vistos.values()];
}
