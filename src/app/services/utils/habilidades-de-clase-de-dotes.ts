import { Dote, DoteHabilidadDeClase } from 'src/app/interfaces/dote';
import { ClaveHabilidad, claveDeHabilidad } from './habilidad-clave';
import { nombreConEspecialidad } from './habilidad-extra-visible';
import { clavesDeClase } from './habilidades-de-clase';
import { normalizarTexto, toInt } from './normalizacion';

/**
 * Las habilidades que hacen de clase las dotes de un personaje (`Habilidades_de_clase` de `GET /dotes`: *Educación*,
 * *Aprendiz*, los iniciados, *Herencia dracónica*), con las reglas de `utils/habilidad_de_clase.py` en la API: para las clases
 * que nombra la dote (o todas) y con el extra que eligió. Las de `Solo_coste` (*Aprendiz hábil*) cuestan 1 punto por rango,
 * sin ser de clase.
 */

/** Una dote que tiene el personaje, con el extra que eligió (0, ninguno). */
export interface DoteConSuExtra {
    dote: Pick<Dote, 'Habilidades_de_clase' | 'Conjuros_de_lista'>;
    idExtra: number;
}

/**
 * Las filas que cuentan para el personaje. `clases`, los nombres de las clases por las que se pregunta: la del nivel que se
 * reparte o todas las suyas (para el máximo de rangos).
 */
export function habilidadesDeClaseDeLasDotes(dotes: readonly DoteConSuExtra[], clases: readonly string[]): { idExtraDote: number; fila: DoteHabilidadDeClase; }[] {
    const nombres = new Set(clases.map((nombre) => normalizarTexto(nombre)));
    return dotes.flatMap(({ dote, idExtra }) => {
        const da = dote?.Habilidades_de_clase;
        if (!da || (da.Clases.length > 0 && !da.Clases.some((clase) => nombres.has(normalizarTexto(clase.Nombre)))))
            return [];
        return da.Habilidades
            .filter((fila) => fila.Id_extra_de_la_dote === null || fila.Id_extra_de_la_dote === toInt(idExtra))
            .map((fila) => ({ idExtraDote: toInt(idExtra), fila }));
    });
}

/**
 * Las claves (`habilidades-de-clase.ts`) de las que hacen de clase; con `soloCoste`, las que solo cuestan 1 punto. La
 * elegida como extra de la dote, solo ella, no su familia. `especialidades`, las de una habilidad del catálogo.
 */
export function clavesDeLasDotes(dotes: readonly DoteConSuExtra[], clases: readonly string[], especialidades: (idHabilidad: number) => readonly number[],
    soloCoste = false): ClaveHabilidad[] {
    return habilidadesDeClaseDeLasDotes(dotes, clases)
        .filter(({ fila }) => fila.Solo_coste === soloCoste)
        .flatMap(({ fila, idExtraDote }) => {
            if (fila.Id_habilidad_custom !== null)
                return [claveDeHabilidad(fila.Id_habilidad_custom, true)];
            if (fila.Id_habilidad === null)
                return !soloCoste && idExtraDote > 0 ? [claveDeHabilidad(idExtraDote, false)] : [];
            const suyas = especialidades(fila.Id_habilidad);
            return suyas.length > 0 ? clavesDeClase(null, suyas, fila.Id_extra) : [claveDeHabilidad(fila.Id_habilidad, false)];
        });
}

/**
 * Una habilidad de clase del catálogo (`Id_habilidad`) o personalizada (`Id_habilidad_custom`), la de una dote o la de una
 * disciplina psiónica, en la forma con la que el motor la asegura en la ficha (`asegurarHabilidadesDeClase`).
 */
export function referenciaParaAsegurar(
    fila: Pick<DoteHabilidadDeClase, 'Id_habilidad' | 'Id_habilidad_custom' | 'Habilidad' | 'Id_extra' | 'Extra'>,
): { ref: Record<string, any>; custom: boolean; } {
    return {
        ref: { Id_habilidad: fila.Id_habilidad_custom ?? fila.Id_habilidad, Habilidad: fila.Habilidad, Id_extra: fila.Id_extra, Extra: fila.Extra ?? '' },
        custom: fila.Id_habilidad_custom !== null,
    };
}

/** Si alguna deja a 1 punto los rangos de cualquier habilidad (*Aprendiz hábil*). */
export function todasAlCosteDeClase(dotes: readonly DoteConSuExtra[], clases: readonly string[]): boolean {
    return habilidadesDeClaseDeLasDotes(dotes, clases).some(({ fila }) => fila.Solo_coste && fila.Id_habilidad === null && fila.Id_habilidad_custom === null);
}

/** Lo que dice el detalle de la dote: «Saber (local)», «Saber», «la elegida»… Las que dependen de un extra, en su extra. */
export function textosDeHabilidadesDeClase(da: Dote['Habilidades_de_clase']): { deClase: string[]; aUnPunto: string[]; clases: string[]; } {
    const fijas = (da?.Habilidades ?? []).filter((fila) => fila.Id_extra_de_la_dote === null);
    const nombre = (fila: DoteHabilidadDeClase) => fila.Id_habilidad === null && fila.Id_habilidad_custom === null
        ? (fila.Solo_coste ? 'Cualquier habilidad' : 'La habilidad elegida')
        : nombreConEspecialidad(fila.Habilidad, fila.Extra);
    return {
        deClase: fijas.filter((fila) => !fila.Solo_coste).map(nombre),
        aUnPunto: fijas.filter((fila) => fila.Solo_coste).map(nombre),
        clases: (da?.Clases ?? []).map((clase) => clase.Nombre),
    };
}
