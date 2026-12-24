import { Clase, ClaseEspecialNivel } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { SubtipoRef, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';
import { sinLosQueIncluyeElTipo } from 'src/app/services/utils/subtipos-del-tipo';
import { AptitudConSubtipo, subtiposDeLaAptitud } from 'src/app/services/utils/vulnerabilidades-energia';

/**
 * Lo que el personaje es por sus clases y sus dotes, sin guardarse con él: los rasgos raciales que dan sus aptitudes de
 * clase (el sentido ciego del discípulo del dragón), el tipo y los subtipos que gana con ellas y los que dan o quitan sus
 * dotes (Herencia dracónica, Forjado por dragones). La misma regla que la ficha de la API (`utils/identidad_ganada.py`):
 * desaparece con la aptitud o la dote y vuelve con ellas. Contrato: `docs/publica/endpoints/personajes.md`.
 */
export interface IdentidadGanada {
    /** Su tipo de criatura; `null`, el suyo. */
    tipo: { Id: number; Nombre: string; } | null;
    subtipos: SubtipoRef[];
    /** Los que le quita una dote (`Forjado por dragones`, la sangre dracónica). */
    quitados: SubtipoRef[];
}

/** Una clase del personaje con su nivel. */
export interface ClaseTomada {
    nombre: string;
    nivel: number;
    clase: Clase | null;
}

/** Una aptitud que tiene (y no ha perdido por una ex clase). */
export interface AptitudTomada {
    Id?: number;
    Id_extra?: number | null;
}

/**
 * Lo que dan las aptitudes que tiene en las tablas de sus clases (`de`, los rasgos o el tipo de su fila), por nivel: con
 * `Nivel`, el de la clase desde el que lo da; si no, el de la fila.
 */
function loQueDanSusAptitudes<T extends { Nivel?: number; }>(clases: readonly ClaseTomada[], aptitudes: readonly AptitudTomada[],
    de: (fila: ClaseEspecialNivel) => readonly T[]): Array<{ dado: T; especial: Record<string, unknown>; nombre: string; nivel: number; nivelDeLaClase: number; }> {
    const tiene = new Set(aptitudes.map((a) => toInt(a?.Id)).filter((id) => id > 0));
    return clases
        .flatMap(({ clase, nombre, nivel }) => (clase?.Desglose_niveles ?? [])
            .flatMap((detalle) => (detalle?.Especiales ?? [])
                .filter((fila) => tiene.has(toInt((fila?.Especial as Record<string, unknown> | undefined)?.['Id'])))
                .flatMap((fila) => de(fila).map((dado) => ({
                    dado, especial: fila.Especial as Record<string, unknown>, nombre,
                    nivel: toInt(dado.Nivel) || toInt(detalle.Nivel), nivelDeLaClase: nivel,
                })))))
        .filter((dado) => dado.nivel <= dado.nivelDeLaClase)
        .sort((a, b) => a.nivel - b.nivel);
}

/**
 * Los rasgos con los que dan sus aptitudes de clase, detrás, con su `Origen` («Discípulo del dragón 5: Sentido ciego») y
 * `De_aptitud`. Uno que ya tiene no se repite, y el que sustituye a otro solo quita uno dado también por una aptitud.
 */
export function conLosRasgosDeSusAptitudes(raciales: readonly RacialDetalle[], clases: readonly ClaseTomada[],
    aptitudes: readonly AptitudTomada[]): RacialDetalle[] {
    const tiene = new Set(raciales.map((racial) => toInt(racial?.Id)));
    let suyos = [...raciales];
    let nuevos: RacialDetalle[] = [];
    // El mismo rasgo de dos clases cuenta una vez, al nivel de la más alta.
    const niveles = new Map<number, number>();
    loQueDanSusAptitudes(clases, aptitudes, (fila) => fila.Raciales ?? []).forEach(({ dado, especial, nombre, nivel, nivelDeLaClase }) => {
        const idExtra = toInt(dado.Id_extra);
        if (idExtra > 0 && !aptitudes.some((a) => toInt(a?.Id) === toInt(especial['Id']) && toInt(a?.Id_extra) === idExtra))
            return;
        if (dado.Sustituye)
            nuevos = nuevos.filter((racial) => toInt(racial.Id) !== toInt(dado.Sustituye?.Id));
        const id = toInt(dado.Racial?.Id);
        niveles.set(id, Math.max(niveles.get(id) ?? 0, nivelDeLaClase));
        const pies = toInt(dado.Pies_si_lo_tiene);
        const conMasPies = (racial: RacialDetalle) => toInt(racial.Id) === id ? { ...racial, Pies_de_mas: toInt(racial.Pies_de_mas) + pies } : racial;
        if (id > 0 && dado.Si_lo_tiene) {
            // Aunque ya tenga el rasgo: `sentidos.ts` decide cuál de los dos le da.
            const deLaClase = { Origen: `${nombre} ${nivel}: ${`${especial['Nombre'] ?? ''}`.trim()}`, De_aptitud: true };
            nuevos.push({ ...dado.Racial, ...deLaClase, Si_lo_tiene: { ...dado.Si_lo_tiene, ...deLaClase, Nivel_de_su_clase: nivelDeLaClase } });
        } else if (id > 0 && !tiene.has(id) && !nuevos.some((racial) => toInt(racial.Id) === id))
            nuevos.push({ ...dado.Racial, Origen: `${nombre} ${nivel}: ${`${especial['Nombre'] ?? ''}`.trim()}`, De_aptitud: true,
                ...(pies > 0 ? { Pies_si_lo_tiene: pies } : {}) });
        else if (pies > 0) {
            // El sentido que ya tenía llega más lejos (`sentidos.ts`).
            suyos = suyos.map(conMasPies);
            nuevos = nuevos.map(conMasPies);
        }
    });
    return [...suyos, ...nuevos.map((racial) => ({ ...racial, Nivel_de_su_clase: niveles.get(toInt(racial.Id)) }))];
}

/** El tipo y los subtipos que gana con sus aptitudes (`aptitudesConSubtipo`, las del catálogo que dan uno) y sus dotes en uso. */
export function identidadGanada(datos: {
    clases: readonly ClaseTomada[];
    aptitudes: readonly AptitudTomada[];
    aptitudesConSubtipo: ReadonlyMap<number, AptitudConSubtipo>;
    dotes: ReadonlyArray<Pick<Dote, 'Tipo_criatura' | 'Subtipos'>>;
}): IdentidadGanada {
    const ganada: IdentidadGanada = { tipo: null, subtipos: [], quitados: [] };
    const sumar = (lista: SubtipoRef[], subtipo: { Id?: number; Nombre?: string; } | null | undefined) => {
        const id = toInt(subtipo?.Id);
        if (id > 0 && !lista.some((s) => toInt(s.Id) === id))
            lista.push({ Id: id, Nombre: `${subtipo?.Nombre ?? ''}`.trim() });
    };
    datos.aptitudes.flatMap((aptitud) => subtiposDeLaAptitud(aptitud?.Id, datos.aptitudes, datos.aptitudesConSubtipo))
        .forEach((subtipo) => sumar(ganada.subtipos, subtipo));
    loQueDanSusAptitudes(datos.clases, datos.aptitudes, (fila) => fila.Tipo_criatura ? [fila.Tipo_criatura] : []).forEach(({ dado }) => {
        ganada.tipo = dado.Tipo;
        sumar(ganada.subtipos, dado.Subtipo);
    });
    datos.dotes.forEach((dote) => {
        if (dote.Tipo_criatura)
            ganada.tipo = dote.Tipo_criatura;
        // Con `Condicion` (solo en furia), no cuenta.
        (dote.Subtipos ?? []).filter((subtipo) => !subtipo.Condicion).forEach((subtipo) => sumar(subtipo.Quita ? ganada.quitados : ganada.subtipos, subtipo));
    });
    return ganada;
}

/** Los subtipos suyos (`propios`) con los que gana, sin los que le quitan ni los que incluye el tipo que gana. */
export function subtiposConLosGanados(propios: readonly SubtipoRef[], ganada: IdentidadGanada, catalogo: readonly SubtipoResumen[]): SubtipoRef[] {
    const quitados = new Set(ganada.quitados.map((s) => toInt(s.Id)));
    const tiene = new Set(propios.map((s) => toInt(s?.Id)));
    const todos = [...propios, ...ganada.subtipos.filter((s) => !tiene.has(toInt(s.Id)))].filter((s) => !quitados.has(toInt(s?.Id)));
    return ganada.tipo ? sinLosQueIncluyeElTipo(todos, catalogo, ganada.tipo.Id) : todos;
}

/**
 * Para la tabla de la clase: «tipo Dragón» y los rasgos raciales que da la aptitud y no se llaman como ella, sin lo que solo
 * los distingue en el catálogo («Alas (Discípulo del dragón)») y, si llegan después de su fila, con su nivel.
 */
export function textosDeLoQueEs(fila: Pick<ClaseEspecialNivel, 'Raciales' | 'Tipo_criatura'> | null | undefined, nombreAptitud: string,
    clase = '', nivelDeLaFila = 0): string[] {
    const { Tipo: tipo, Subtipo: subtipo } = fila?.Tipo_criatura ?? {};
    const deLaClase = ['aptitud de clase', clase, nombreAptitud].map((texto) => normalizarTexto(texto));
    const sinLaClase = (nombre: string) => nombre.replace(/ \(([^()]*)\)$/, (todo, dentro) => deLaClase.includes(normalizarTexto(dentro)) ? '' : todo);
    const desde = (nivel?: number) => nivelDeLaFila > 0 && toInt(nivel) > nivelDeLaFila ? ` (a ${toInt(nivel)}.º)` : '';
    const siYaLaTenia = (dado: NonNullable<ClaseEspecialNivel['Raciales']>[number]) => {
        const mejora = dado.Si_lo_tiene?.Nombre ?? (toInt(dado.Pies_si_lo_tiene) > 0 ? `${toInt(dado.Pies_si_lo_tiene)}' más` : '');
        return mejora ? ` (si ya la tenía, ${mejora})` : '';
    };
    return [
        ...(tipo ? [`tipo ${tipo.Nombre}${subtipo ? ` (${subtipo.Nombre})` : ''}${desde(fila?.Tipo_criatura?.Nivel)}`] : []),
        ...new Set((fila?.Raciales ?? []).map((dado) => ({ nombre: sinLaClase(`${dado.Racial?.Nombre ?? ''}`.trim()), Nivel: dado.Nivel, siYa: siYaLaTenia(dado) }))
            .filter(({ nombre, siYa }) => nombre.length > 0 && (siYa || normalizarTexto(nombre) !== normalizarTexto(nombreAptitud)))
            .map(({ nombre, Nivel, siYa }) => nombre + desde(Nivel) + siYa)),
    ];
}

/** Si la dote da un tipo de criatura o un subtipo, o lo quita. */
export function daTipoOSubtipos(dote: Pick<Dote, 'Tipo_criatura' | 'Subtipos'> | null | undefined): boolean {
    return !!dote?.Tipo_criatura || (dote?.Subtipos?.length ?? 0) > 0;
}
