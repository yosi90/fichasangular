import { Clase } from 'src/app/interfaces/clase';
import { Raza } from 'src/app/interfaces/raza';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { ClaseConTabla, esClaseDeLinea, esClasePorPasos, pasosDeClase, pasosQueTocan } from 'src/app/services/utils/clase-niveles';
import { ordinalDelanteDeNivel, ordinalDeNivel } from 'src/app/services/utils/niveles-sustitucion';
import { normalizarTexto, toInt } from 'src/app/services/utils/normalizacion';
import { esRazaMutada } from 'src/app/services/utils/raza-mutacion';

/**
 * Las clases de monstruo en la creación (*Libris Mortis*, págs. 34-35; decisiones del propietario del 2026-11-07: se eligen
 * como raza, la mutada sobre la raza base o una raza propia, y la clase va desde el 1.er nivel y se termina antes que otra). Es la misma regla
 * que comprueba el alta (`docs/publica/endpoints/personajes.md`, «Clases de monstruo»: `clase_requiere_mutacion`,
 * `mutacion_requiere_clase` y `progresion_obligatoria_incompleta`), para que la creación solo ofrezca lo que se puede
 * guardar. Todo sale de los datos de las clases:
 *
 * - una clase con `Mutacion` solo la toma un personaje de esa raza;
 * - la raza que es la `Mutacion` de una clase la lleva desde el 1.er nivel: hasta tener un nivel de ella, solo esa;
 * - una clase con `Progresion_obligatoria` por debajo de su `Nivel_max_claseo`: hasta terminarla, solo esa.
 *
 * Una **clase por pasos** (la progresión racial del drow, el duérgar…: `Nivel_personaje` en su tabla; `docs/publica/
 * RAZAS_MUTADAS.md`, «La progresión racial por pasos») no es una clase de monstruo y no la cierra la campaña: quien es de su
 * raza la toma justo en los niveles de personaje de sus pasos (contados con sus niveles de clase) y en ningún otro. Es la
 * regla del alta (`pasos_raciales_no_cuadran`, `fallo_de_los_pasos`). Con una raza mutada vale también la de su raza base:
 * convertirse no le quita su progresión. Si la mutada lleva una clase de monstruo, que se termina antes que otra, un paso
 * puede quedar para después (nunca adelantarse).
 *
 * La unión es una sola (`clase_raza_mutacion`): la API la da en la clase (`Mutacion`) y, desde el 2026-11-07, también en la
 * raza (`Clase_de_monstruo`, que enseñan los detalles). Estas reglas leen las clases porque necesitan la clase entera (su
 * progresión obligatoria y su nivel máximo): la clase de una raza es la que la tiene como `Mutacion`
 * (`docs/publica/RAZAS_MUTADAS.md`, «Cómo sabe la web qué clase lleva una mutada»).
 */

/** Lo que estas reglas leen de una clase. */
export interface ClaseDeMonstruo {
    Id: number;
    Nombre: string;
    Nivel_max_claseo?: number | null;
    Progresion_obligatoria?: boolean | null;
    Mutacion?: { Id: number; Nombre: string; } | null;
    Linea_de_sangre?: boolean | null;
    Desglose_niveles?: ClaseConTabla['Desglose_niveles'];
}

/** Una clase que ya tiene el personaje, con su nivel (`clase` `null` si no está en el catálogo). */
export interface ClaseTomada {
    clase: ClaseDeMonstruo | null;
    nombre: string;
    nivel: number;
}

export interface ContextoClasesDeMonstruo {
    /** La raza del personaje (con una mutada, la mutada: la combinada lleva su id) y su nombre. */
    idRaza: number;
    nombreRaza: string;
    /** La raza base de una mutada: su clase por pasos sigue valiendo. */
    idRazaBase?: number | null;
    catalogo: readonly ClaseDeMonstruo[];
    tomadas: readonly ClaseTomada[];
}

/**
 * Si es una clase básica: ni de prestigio (`Prestigio`) ni de una línea de sangre ni de monstruo (la que lleva una raza mutada, `Mutacion`, o de
 * progresión obligatoria), como la API (`vuelta_a_la_vida.clase_nueva_de_la_ficha`). Son las del 1.er nivel que se gana al
 * volver sin ningún DG (las demás, `400 vuelta_clase_nueva_no_valida`) y las de la ayuda de la edad inicial.
 */
export function esClaseBasica(clase: Pick<Clase, 'Prestigio' | 'Mutacion' | 'Progresion_obligatoria' | 'Linea_de_sangre'> | null | undefined): boolean {
    return !!clase && clase.Prestigio !== true && !esClaseDeLinea(clase) && toInt(clase.Mutacion?.Id) < 1 && clase.Progresion_obligatoria !== true;
}

/** Si una clase de monstruo puede llevar esa raza: una mutada o una sin DG raciales ni ajuste de nivel (los da la clase). */
export function puedeLlevarClase(raza: Pick<Raza, 'Id' | 'Mutada' | 'Ajuste_nivel' | 'Dgs_adicionales'> | null | undefined): boolean {
    return toInt(raza?.Id) > 0
        && (esRazaMutada(raza) || (toInt(raza?.Ajuste_nivel) === 0 && toInt(raza?.Dgs_adicionales?.Cantidad) === 0));
}

function mismaClase(a: Pick<ClaseDeMonstruo, 'Id' | 'Nombre'> | null | undefined, b: Pick<ClaseDeMonstruo, 'Id' | 'Nombre'> | null | undefined): boolean {
    if (!a || !b)
        return false;
    if (toInt(a.Id) > 0 && toInt(b.Id) > 0)
        return toInt(a.Id) === toInt(b.Id);
    return normalizarTexto(a.Nombre ?? '') === normalizarTexto(b.Nombre ?? '');
}

function nivelTomado(tomadas: readonly ClaseTomada[], clase: ClaseDeMonstruo): number {
    return (tomadas ?? [])
        .filter((tomada) => mismaClase(tomada.clase ?? { Id: 0, Nombre: tomada.nombre }, clase))
        .reduce((acc, tomada) => acc + Math.max(0, toInt(tomada.nivel)), 0);
}

/** La clase que lleva esa raza (la que la tiene como `Mutacion`), o `null` si no es la mutación de ninguna. */
export function claseDeLaRaza<T extends ClaseDeMonstruo>(catalogo: readonly T[] | null | undefined, idRaza: number): T | null {
    const id = toInt(idRaza);
    if (id <= 0)
        return null;
    return (catalogo ?? []).find((clase) => toInt(clase?.Mutacion?.Id) === id) ?? null;
}

/** La clase de monstruo que lleva esa raza (`claseDeLaRaza`); `null` sin ella o si es su progresión por pasos. */
export function claseDeMonstruoDeLaRaza<T extends ClaseDeMonstruo>(catalogo: readonly T[] | null | undefined, idRaza: number): T | null {
    const clase = claseDeLaRaza(catalogo, idRaza);
    return esClasePorPasos(clase) ? null : clase;
}

/** «los niveles de personaje 2.º y 4.º», los pasos de una clase por pasos; con uno, «el 2.º nivel de personaje». */
function textoDeLosPasos(clase: ClaseDeMonstruo): string {
    const pasos = pasosDeClase(clase);
    return pasos.length === 1 ? `el ${ordinalDelanteDeNivel(pasos[0])} nivel de personaje`
        : `los niveles de personaje ${unirLista(pasos.map(ordinalDeNivel), 'y')}`;
}

/** Los niveles de clase con los que se cuentan los pasos: sin los de su línea de sangre. */
function nivelesDeClaseTomados(tomadas: readonly ClaseTomada[]): number {
    return (tomadas ?? []).filter((tomada) => !esClaseDeLinea(tomada.clase)).reduce((total, tomada) => total + Math.max(0, toInt(tomada.nivel)), 0);
}

/** Las clases por pasos del personaje: la de su raza y, con una mutada, la de su raza base. */
function clasesPorPasosDelPersonaje(contexto: Pick<ContextoClasesDeMonstruo, 'idRaza' | 'idRazaBase' | 'catalogo'>): ClaseDeMonstruo[] {
    return [...new Set([contexto.idRaza, toInt(contexto.idRazaBase)].map((id) => claseDeLaRaza(contexto.catalogo, id)))]
        .filter((clase): clase is ClaseDeMonstruo => esClasePorPasos(clase));
}

/**
 * Si con esas clases el personaje tiene justo los niveles de su clase por pasos que le tocan: ni uno de más ni un paso
 * saltado (`fallo_de_los_pasos` de la API; con una clase de monstruo, uno puede quedar para después). Sin clase por pasos,
 * siempre.
 */
export function cuadranLosPasos(contexto: Pick<ContextoClasesDeMonstruo, 'idRaza' | 'idRazaBase' | 'catalogo' | 'tomadas'>): boolean {
    const puedeIrAtrasada = claseDeMonstruoDeLaRaza(contexto.catalogo, contexto.idRaza) !== null;
    return clasesPorPasosDelPersonaje(contexto).every((clase) => {
        const tiene = nivelTomado(contexto.tomadas, clase);
        const tocan = pasosQueTocan(clase, nivelesDeClaseTomados(contexto.tomadas));
        return tiene === tocan || (puedeIrAtrasada && tiene < tocan);
    });
}

/** Si con el nivel que va a ganar le toca un nivel de su clase por pasos (también uno que quedó para después). */
function leTocaUnPaso(clase: ClaseDeMonstruo, tomadas: readonly ClaseTomada[]): boolean {
    return nivelTomado(tomadas, clase) < pasosQueTocan(clase, nivelesDeClaseTomados(tomadas) + 1);
}

/** «Hay que terminar «Engendro vampírico» (8 niveles) antes de tomar otra clase.», la frase del alta. */
export function motivoProgresionObligatoria(clase: Pick<ClaseDeMonstruo, 'Nombre' | 'Nivel_max_claseo'>): string {
    return `Hay que terminar «${`${clase.Nombre ?? ''}`.trim()}» (${toInt(clase.Nivel_max_claseo)} niveles) antes de tomar otra clase.`;
}

/**
 * La clase que el personaje tiene que tomar ahora y por qué: la de monstruo de su raza si aún no tiene niveles de ella; sin
 * ella, su clase por pasos (o la de su raza base) si al nivel que va a ganar le toca uno; o la de progresión obligatoria que
 * no ha terminado. `null` si puede tomar cualquiera.
 */
export function claseObligada(contexto: ContextoClasesDeMonstruo): { clase: ClaseDeMonstruo; motivo: string; } | null {
    const deMonstruo = claseDeMonstruoDeLaRaza(contexto.catalogo, contexto.idRaza);
    const raza = `${contexto.nombreRaza ?? ''}`.trim();
    if (deMonstruo && nivelTomado(contexto.tomadas, deMonstruo) < 1) {
        return {
            clase: deMonstruo,
            motivo: `Un personaje de la raza «${raza}» empieza con su clase, «${`${deMonstruo.Nombre ?? ''}`.trim()}», desde el 1.er nivel.`,
        };
    }
    const porPasos = deMonstruo ? undefined : clasesPorPasosDelPersonaje(contexto).find((clase) => leTocaUnPaso(clase, contexto.tomadas));
    if (porPasos) {
        const deSuRaza = toInt(porPasos.Mutacion?.Id) === toInt(contexto.idRaza) ? raza : `${porPasos.Mutacion?.Nombre ?? ''}`.trim();
        return {
            clase: porPasos,
            motivo: `El ${ordinalDelanteDeNivel(nivelesDeClaseTomados(contexto.tomadas) + 1)} nivel de un personaje de la raza «${deSuRaza}» `
                + `es de su progresión racial, «${`${porPasos.Nombre ?? ''}`.trim()}».`,
        };
    }
    const pendiente = (contexto.tomadas ?? []).find((tomada) => !!tomada.clase?.Progresion_obligatoria
        && toInt(tomada.nivel) > 0
        && toInt(tomada.clase.Nivel_max_claseo) > toInt(tomada.nivel));
    if (pendiente?.clase)
        return { clase: pendiente.clase, motivo: motivoProgresionObligatoria(pendiente.clase) };
    return null;
}

/** Por qué el personaje no puede tomar ahora un nivel de esa clase por las reglas de las clases de monstruo; `null` si puede. */
export function motivoClaseDeMonstruo(clase: ClaseDeMonstruo, contexto: ContextoClasesDeMonstruo): string | null {
    // Un nivel de su línea de sangre se puede tomar sin haber terminado la progresión obligatoria.
    if (esClaseDeLinea(clase))
        return null;
    const idMutacion = toInt(clase?.Mutacion?.Id);
    const porPasos = esClasePorPasos(clase);
    if (idMutacion > 0 && idMutacion !== toInt(contexto.idRaza) && !(porPasos && idMutacion === toInt(contexto.idRazaBase))) {
        return `«${`${clase.Nombre ?? ''}`.trim()}» solo la puede tomar un personaje de la raza `
            + `«${`${clase.Mutacion?.Nombre ?? ''}`.trim()}».`;
    }
    const obligada = claseObligada(contexto);
    if (!obligada && porPasos && !leTocaUnPaso(clase, contexto.tomadas))
        return `«${`${clase.Nombre ?? ''}`.trim()}» se toma justo en ${textoDeLosPasos(clase)}.`;
    return obligada && !mismaClase(obligada.clase, clase) ? obligada.motivo : null;
}

/**
 * Por qué no puede tener una raza que lleva una clase de monstruo en una campaña que no las permite
 * (`permitirClasesDeMonstruo`, *Libris Mortis*, pág. 31): al crear el personaje y al convertirse en muerto viviente.
 */
export function motivoCampanaSinClasesDeMonstruo(nombreRaza: string | null | undefined, nombreClase: string | null | undefined): string {
    return `La campaña no permite las clases de monstruo y la raza «${`${nombreRaza ?? ''}`.trim()}» `
        + `se juega con la suya, «${`${nombreClase ?? ''}`.trim()}».`;
}

/**
 * El aviso de una raza que lleva una clase de monstruo, para quien la mira antes de elegirla: «Se juega con su clase,
 * «Engendro vampírico»: la toma desde el 1.er nivel y la termina (8 niveles) antes de cualquier otra.» Con una clase por pasos,
 * los niveles de personaje en que la toma.
 */
export function avisoRazaConClase(clase: ClaseDeMonstruo): string {
    const nombre = `${clase.Nombre ?? ''}`.trim();
    if (esClasePorPasos(clase))
        return `Su progresión racial, «${nombre}», se toma justo en ${textoDeLosPasos(clase)}.`;
    const termina = clase.Progresion_obligatoria && toInt(clase.Nivel_max_claseo) > 1
        ? ` y la termina (${toInt(clase.Nivel_max_claseo)} niveles) antes de cualquier otra`
        : '';
    return `Se juega con su clase, «${nombre}»: la toma desde el 1.er nivel${termina}. Una campaña puede no permitir las clases de monstruo.`;
}
