import { Plantilla } from 'src/app/interfaces/plantilla';
import { Raza } from 'src/app/interfaces/raza';
import { ajusteDePlantillas, dgsDePlantillas, nepMinimo } from './nivel-personaje';
import { esEpico, NIVEL_MAXIMO_SIN_EPICOS } from './niveles-epicos';
import { toInt } from './normalizacion';
import { LimiteNepCampana, motivoLimiteNepCampana } from './penalizacion-experiencia';
import { puedeQuedarseSinClases, razaPorEdades } from './razas-por-edades';

/**
 * El tope de NEP de los personajes nuevos de una campaña (`politicaCreacion.nepMaximoPersonajeNuevo`,
 * `nepInicialPersonajeNuevo` y `permitirNivelesEpicos`): qué razas, plantillas y clases caben. Cuenta el NEP mínimo con el que se puede terminar el
 * personaje (`nepMinimo`: la raza, las plantillas y el nivel de clase que todavía le falte), con la misma suma que la API
 * al guardarlo (`utils/nivel_efectivo.py`; «El personaje supera el NEP máximo permitido por la campaña.»).
 */
export interface TopeNepCampana {
    /** El NEP máximo de la campaña, o `null` si no lo limita. */
    maximo: number | null;
    /** El máximo es el NEP con el que se empieza (`nepInicialPersonajeNuevo`): tampoco se puede terminar con menos. */
    inicial?: boolean;
    /** La campaña no deja pasar de NEP 20. */
    sinEpicos: boolean;
    /** El máster de la campaña, que se salta sus reglas: ve lo que no cabe, marcado. */
    saltable: boolean;
}

/** El NEP más alto que admite el tope, o `null` si no limita nada. */
export function nepMaximoDelTope(tope: TopeNepCampana | null | undefined): number | null {
    if (!tope)
        return null;
    const maximos = [tope.maximo, tope.sinEpicos ? NIVEL_MAXIMO_SIN_EPICOS : null].filter((nep): nep is number => nep !== null);
    return maximos.length > 0 ? Math.min(...maximos) : null;
}

/** Por qué no cabe un NEP en la campaña («bloqueada por campaña: …»), o `null`: sin niveles épicos y, si no, su límite. */
export function motivoNepDeLaCampana(sinEpicos: boolean, limite: LimiteNepCampana | null, nep: number): string | null {
    if (sinEpicos && esEpico(nep))
        return `bloqueada por campaña: no permite los niveles épicos (NEP ${NIVEL_MAXIMO_SIN_EPICOS} como mucho) y tendría NEP ${nep}`;
    return motivoLimiteNepCampana(limite, nep);
}

/** «NEP 8 (máximo 3)» o «NEP 8 (se empieza con 3)»: la marca de lo que no cabe para quien se lo puede saltar. `''` si cabe. */
export function marcaFueraDelTope(tope: TopeNepCampana | null | undefined, nep: number | null): string {
    const maximo = nepMaximoDelTope(tope);
    return maximo !== null && nep !== null && nep > maximo 
        ? `NEP ${nep} (${tope?.inicial && maximo === tope.maximo ? 'se empieza con' : 'máximo'} ${maximo})`
        : '';
}

/** El NEP mínimo de un PJ con esos DG raciales y ese ajuste, y con esas plantillas. */
function nepMinimoCon(dgsRaza: number, ajusteRaza: number, plantillas: readonly Plantilla[], porEdades: boolean): number {
    return nepMinimo({
        nivelesClase: 0,
        dgsRaza,
        dgsPlantillas: dgsDePlantillas(plantillas),
        ajusteRaza,
        ajustePlantillas: ajusteDePlantillas(plantillas),
        ajusteSubtipos: 0,
    }, puedeQuedarseSinClases({ tipo: 'pj', porEdades, dgsRaciales: dgsRaza }));
}

/**
 * El NEP mínimo de un PJ de esa raza, con las plantillas que ella da (`Plantillas_por_subtipo`, resueltas en
 * `plantillas`); en una raza por edades, el de su edad jugable de menos NEP. `null` si no se puede decir (ninguna edad
 * jugable). El de una raza mutada es el suyo sin su base.
 */
export function nepMinimoDeRaza(raza: Raza, plantillas: ReadonlyMap<number, Plantilla>): number | null {
    const ids = new Set((raza?.Plantillas_por_subtipo ?? []).flatMap((grupo) => (grupo?.Plantillas ?? []).map((ref) => toInt(ref?.Id))));
    const suyas = [...ids].map((id) => plantillas.get(id)).filter((plantilla): plantilla is Plantilla => !!plantilla);
    if (razaPorEdades(raza)) {
        const neps = (raza.Pasos_edad ?? [])
            .filter((paso) => paso.Jugable && paso.Ajuste_nivel !== null)
            .map((paso) => nepMinimoCon(toInt(paso.Dgs), toInt(paso.Ajuste_nivel), suyas, true));
        return neps.length > 0 ? Math.min(...neps) : null;
    }
    return nepMinimoCon(toInt(raza?.Dgs_adicionales?.Cantidad), toInt(raza?.Ajuste_nivel), suyas, false);
}

/**
 * El NEP mínimo de un PJ de una raza mutada sobre esa base, para no ofrecer las bases que ya no caben: sus DG, sumados, y
 * el ajuste de la mutada o, si no trae, el de la base, salvo lo que diga la mutación (`Cambios_mutacion`: «heredar» o
 * «sustituir»). `null` si no se puede decir (una base por edades o una regla distinta): entonces lo dice la combinada de
 * la API al elegirla.
 */
export function nepMinimoSobreBase(mutada: Raza, base: Raza, plantillas: ReadonlyMap<number, Plantilla>): number | null {
    if (razaPorEdades(base) || razaPorEdades(mutada))
        return null;
    const combinado = (campo: string, suyo: number, deLaBase: number, sinRegla: number): number | null => {
        const operacion = (mutada.Cambios_mutacion ?? []).find((cambio) => cambio.Campo === campo)?.Operacion;
        return !operacion ? sinRegla : operacion === 'heredar' ? deLaBase : operacion === 'sustituir' ? suyo : null;
    };
    const [ajusteSuyo, ajusteBase] = [toInt(mutada.Ajuste_nivel), toInt(base.Ajuste_nivel)];
    const [dgsSuyos, dgsBase] = [toInt(mutada.Dgs_adicionales?.Cantidad), toInt(base.Dgs_adicionales?.Cantidad)];
    const ajuste = combinado('Ajuste_nivel', ajusteSuyo, ajusteBase, ajusteSuyo || ajusteBase);
    const dgs = combinado('Dgs_adicionales', dgsSuyos, dgsBase, dgsSuyos + dgsBase);
    if (ajuste === null || dgs === null)
        return null;
    return nepMinimoDeRaza({ ...base, Ajuste_nivel: ajuste, Dgs_adicionales: { ...base.Dgs_adicionales, Cantidad: dgs } }, plantillas);
}
