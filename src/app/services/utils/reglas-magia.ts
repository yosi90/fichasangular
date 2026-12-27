import { CARACTERISTICAS, Caracteristica } from 'src/app/interfaces/caracteristica';
import { Clase } from 'src/app/interfaces/clase';
import { modificadorCaracteristica } from 'src/app/services/utils/caracteristicas';
import { normalizarTexto, toBoolean, toInt, toNumber } from 'src/app/services/utils/normalizacion';

// Las reglas de la magia que la creación aplica antes de guardar (la ficha guardada trae sus cifras de la API, que
// calcula lo mismo en `utils/conjuros_diarios.py`):
// - Para lanzar o aprender un conjuro hace falta la característica de lanzamiento a 10 + su nivel (MJ cap. 1).
// - Conjuros adicionales por característica alta (MJ tabla 1-1) y puntos de poder adicionales (Manual de psiónica
//   expandido, tabla 2-1).
// - El nivel de lanzador de una clase que lo divide (paladín y explorador: la mitad de su nivel; MJ cap. 3).

/** La puntuación de la característica de lanzamiento de la clase (`Mod_salv_conjuros`), o `null` si no tiene. */
export function puntuacionLanzamiento(
    personaje: Partial<Record<Caracteristica, number>> | null | undefined,
    clase: Clase | null | undefined
): number | null {
    const nombre = normalizarTexto(clase?.Mod_salv_conjuros ?? '');
    const clave = CARACTERISTICAS.find((caracteristica) => normalizarTexto(caracteristica) === nombre);
    if (!clave)
        return null;
    const valor = Number(personaje?.[clave]);
    return Number.isFinite(valor) && valor > 0 ? Math.trunc(valor) : null;
}

/**
 * La CD de la salvación de los conjuros, sin su nivel: «13 + nivel (Carisma)» (10 + el nivel del conjuro + el modificador; MJ
 * cap. 10); sin el modificador, solo la característica. `sinNombre`, sin ella.
 */
export function textoCdDeConjuros(caracteristica: string, modificador: number | null | undefined, sinNombre = false): string {
    if (typeof modificador !== 'number')
        return caracteristica;
    return `${10 + modificador} + nivel${sinNombre ? '' : ` (${caracteristica})`}`;
}

/** El modificador de una puntuación (`modificadorCaracteristica`); sin característica (`null`), +0. */
export function modificadorDePuntuacion(puntuacion: number | null): number {
    return puntuacion === null ? 0 : modificadorCaracteristica(puntuacion);
}

/**
 * Si un mago puede especializarse en la escuela, o un psiónico elegir la disciplina: lo dicen sus datos (Universal no;
 * MJ cap. 3).
 */
export function esEspecializable(escuelaODisciplina: { Id?: number; Especializable?: boolean; } | null | undefined): boolean {
    return toNumber(escuelaODisciplina?.Id) > 0 && toBoolean(escuelaODisciplina?.Especializable);
}

/**
 * Las escuelas que puede prohibir el especialista en `idEspecialista`: en las que se puede especializar
 * (`esEspecializable`), que sus datos dejan prohibir (`Prohibible`) y distintas de la suya (MJ cap. 3). Las usan la
 * creación (el motor y el selector de la especialización) y el reciclaje de la escuela.
 */
export function escuelasProhibibles<T extends { Id?: number; Especializable?: boolean; Prohibible?: boolean; }>(
    escuelas: readonly T[] | null | undefined, idEspecialista: number | null | undefined
): T[] {
    const id = toNumber(idEspecialista);
    return (escuelas ?? []).filter((escuela) => esEspecializable(escuela) && toBoolean(escuela?.Prohibible) && toNumber(escuela?.Id) !== id);
}

/**
 * Si la clase tiene escuelas prohibidas: la que lanza conjuros arcanos y se especializa (la elige,
 * `puede_elegir_especialidad`, o la tiene fija, `Escuela_especialista`): el mago (MJ pág. 48). Las prohibidas no quitan
 * nada a las listas de sus otras clases (E3 de la revisión del máster de la 8j; la API hace lo mismo).
 */
export function claseConEscuelasProhibidas(clase: Clase | null | undefined): boolean {
    return !!clase?.Conjuros?.Arcanos
        && (toBoolean(clase?.Conjuros?.puede_elegir_especialidad) || !!clase?.Conjuros?.Escuela_especialista);
}

/**
 * Cuántas escuelas prohíbe el mago que se especializa en esa escuela, o cuántas disciplinas el psiónico de esa disciplina:
 * lo dicen sus datos, no su nombre (2; la adivinación, 1, MJ cap. 3; ninguna en el Manual de psiónica expandido).
 */
export function prohibidasAlEspecializarse(
    escuelaODisciplina: { Prohibidas_al_especializarse?: number; } | null | undefined
): number {
    return Math.max(0, toInt(escuelaODisciplina?.Prohibidas_al_especializarse));
}

/** Si la característica de lanzamiento llega a 10 + el nivel del conjuro. Sin característica (`null`) no limita. */
export function puedeLanzarNivelConjuro(puntuacion: number | null, nivelConjuro: number): boolean {
    return puntuacion === null || puntuacion >= 10 + nivelConjuro;
}

/** Los conjuros adicionales de la tabla 1-1 del MJ (ninguno en el nivel 0). */
export function conjurosAdicionales(modificador: number, nivelConjuro: number): number {
    if (nivelConjuro < 1 || modificador < nivelConjuro)
        return 0;
    return 1 + Math.floor((modificador - nivelConjuro) / 4);
}

/** Los puntos de poder adicionales de la tabla 2-1 del Manual de psiónica expandido: ⌊mod × nivel / 2⌋. */
export function puntosPoderAdicionales(modificador: number, nivelManifestador: number): number {
    if (modificador <= 0 || nivelManifestador <= 0)
        return 0;
    return Math.floor((modificador * nivelManifestador) / 2);
}

/**
 * El nivel de lanzador de una clase: su progresión (niveles con conjuros más los aumentos de prestigio) o, si la clase
 * lo divide (`Nivel_lanzador_divisor`), su nivel efectivo (nivel de clase más aumentos) entre el divisor, en cuanto
 * empieza a lanzar. Paladín 4: progresión 1, nivel de lanzador 2. `deLinea`, los niveles de su línea de sangre: cuentan
 * como de la clase para su nivel de lanzador, no para la fila de su tabla.
 */
export function nivelLanzadorDeClase(clase: Clase | null | undefined, progresion: number, nivelClase: number, aumentos: number,
    deLinea = 0): number {
    if (progresion < 1)
        return 0;
    const divisor = Math.max(1, toInt(clase?.Conjuros?.Nivel_lanzador_divisor, 1));
    if (divisor <= 1)
        return progresion + Math.max(0, deLinea);
    return Math.floor((Math.max(0, nivelClase) + Math.max(0, aumentos) + Math.max(0, deLinea)) / divisor);
}

/** Los niveles de conjuro, del 0 al 9: los que ofrecen los selectores de los editores de catálogo. */
export const NIVELES_DE_CONJURO: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * El nivel de conjuro de una clave de las tablas de la clase (`Conjuros_diarios`, `Conjuros_conocidos_nivel_a_nivel`):
 * «Nivel_3» o «3» dan 3; lo que no nombra un nivel, -1.
 */
export function nivelDeClaveConjuro(clave: string): number {
    const texto = `${clave ?? ''}`.trim();
    if (texto.length < 1)
        return -1;
    const directo = Number(texto);
    if (Number.isFinite(directo))
        return Math.trunc(directo);
    const encontrado = texto.match(/nivel[_\s-]*(\d+)/i);
    return encontrado ? Math.trunc(Number(encontrado[1])) : -1;
}

/**
 * Los conocidos que faltan de una fila de la tabla de la clase a otra (la de un nivel de lanzador más, o la del nivel de
 * sustitución que da más): hay que aprender `cantidad`, de la clase y de un nivel de conjuro de `niveles` (el suyo; en una
 * clase con conocidos en total, `nivelConjuro` es `null` y valen los que lanza con la fila nueva).
 */
export interface ConocidosQueFaltan {
    nivelConjuro: number | null;
    cantidad: number;
    niveles: number[];
}

/** Lo que mira `conocidosQueFaltanEntre` de una fila de la tabla de la clase. */
export interface FilaDeConocidos {
    Conjuros_diarios?: Record<string, number> | null;
    Conjuros_conocidos_nivel_a_nivel?: Record<string, number> | null;
    Conjuros_conocidos_total?: number | null;
}

/**
 * Los conocidos nivel a nivel de una fila de la tabla de la clase (`Conjuros_conocidos_nivel_a_nivel`) por nivel de
 * conjuro, sin los negativos (-1 es sin acceso: cuenta como 0). Las claves que no nombran un nivel se descartan.
 */
export function conocidosPorNivelDeConjuro(mapa: Record<string, unknown> | null | undefined): Record<number, number> {
    const resultado: Record<number, number> = {};
    Object.entries(mapa ?? {}).forEach(([clave, valor]) => {
        const nivel = nivelDeClaveConjuro(clave);
        if (nivel >= 0)
            resultado[nivel] = Math.max(0, toInt(valor));
    });
    return resultado;
}

/**
 * Los conocidos de más de cada nivel de conjuro de la fila `despues` frente a `antes` (`Conjuros_conocidos_nivel_a_nivel`):
 * `{ nivel: cuántos }`, solo los que dan alguno. El -1 (sin acceso) cuenta como 0 antes de restar: de -1 a 2 son 2, no 3
 * (lo comparten el motor de las sesiones y el reciclaje; revisor de duplicados, tanda 10b).
 */
export function conocidosDeMasPorNivel(antes: FilaDeConocidos | null | undefined, despues: FilaDeConocidos | null | undefined): Record<number, number> {
    const previo = conocidosPorNivelDeConjuro(antes?.Conjuros_conocidos_nivel_a_nivel);
    const actual = conocidosPorNivelDeConjuro(despues?.Conjuros_conocidos_nivel_a_nivel);
    const delta: Record<number, number> = {};
    new Set([...Object.keys(actual), ...Object.keys(previo)].map((clave) => toInt(clave))).forEach((nivel) => {
        const valor = (actual[nivel] ?? 0) - (previo[nivel] ?? 0);
        if (valor > 0)
            delta[nivel] = valor;
    });
    return delta;
}

/**
 * Los conocidos que da de más la fila `despues` frente a `antes` (`Conjuros_conocidos_total` y, nivel a nivel,
 * `conocidosDeMasPorNivel`); sin fila de antes, todos los de la nueva.
 */
export function conocidosQueFaltanEntre(antes: FilaDeConocidos | null | undefined, despues: FilaDeConocidos | null | undefined): ConocidosQueFaltan[] {
    if (!despues)
        return [];
    const faltan: ConocidosQueFaltan[] = [];
    const total = toInt(despues.Conjuros_conocidos_total) - toInt(antes?.Conjuros_conocidos_total);
    if (total > 0) {
        const niveles = Object.entries(despues.Conjuros_diarios ?? {}).filter(([, valor]) => toInt(valor) > 0)
            .map(([clave]) => nivelDeClaveConjuro(clave)).filter((n) => n >= 0).sort((a, b) => a - b);
        faltan.push({ nivelConjuro: null, cantidad: total, niveles });
    }
    Object.entries(conocidosDeMasPorNivel(antes, despues))
        .sort(([a], [b]) => toInt(a) - toInt(b))
        .forEach(([nivel, mas]) => faltan.push({ nivelConjuro: toInt(nivel), cantidad: mas, niveles: [toInt(nivel)] }));
    return faltan;
}

/**
 * Los conjuros al día de una fila de la tabla de la clase (`Conjuros_diarios`) por nivel de conjuro; -1 (o lo que no es
 * un número) es sin acceso. Las claves que no nombran un nivel se descartan.
 */
export function conjurosDiariosPorNivel(mapa: Record<string, unknown> | null | undefined): Record<number, number> {
    const resultado: Record<number, number> = {};
    Object.entries(mapa ?? {}).forEach(([clave, valor]) => {
        const nivel = nivelDeClaveConjuro(clave);
        if (nivel >= 0)
            resultado[nivel] = toInt(valor, -1);
    });
    return resultado;
}

/**
 * El nivel de conjuro más alto de la tabla de la clase, en cualquiera de sus filas (el 9.º del mago, el 4.º del
 * explorador); -1 si no tiene conjuros al día. Es el «nivel máximo» de Capacidad de conjuros mejorada y Conocimiento de
 * conjuros (Guía del DM, págs. 209-210; reglas épicas, tanda 4), como `utils/espacios_de_conjuro.py` de la API.
 */
export function nivelConjuroMaximoDeLaTabla(clase: Pick<Clase, 'Desglose_niveles'> | null | undefined): number {
    const niveles = nivelesConjuroDeLaTabla(clase);
    return niveles.length > 0 ? niveles[niveles.length - 1] : -1;
}

/** El nivel de poder más alto de la tabla de una clase psiónica, en cualquiera de sus filas; -1 si no manifiesta poderes. */
export function nivelPoderMaximoDeLaTabla(clase: Pick<Clase, 'Desglose_niveles'> | null | undefined): number {
    return Math.max(-1, ...(clase?.Desglose_niveles ?? []).map((fila) => toInt(fila?.Nivel_max_poder_accesible_nivel_lanzadorPsionico, -1)));
}

/**
 * El nivel de conjuro más bajo al que la clase tiene acceso en su tabla, o -1 si no lanza: el 0 en el mago, el 1 en el
 * paladín y el explorador, sin conjuros de nivel 0 (C2 de la revisión del máster de la tanda 4 de las reglas épicas).
 */
export function nivelConjuroMinimoDeLaTabla(clase: Pick<Clase, 'Desglose_niveles'> | null | undefined): number {
    const niveles = nivelesConjuroDeLaTabla(clase);
    return niveles.length > 0 ? niveles[0] : -1;
}

/** Los niveles de conjuro con algún valor de 0 o más en alguna fila de la tabla de la clase, en orden. */
function nivelesConjuroDeLaTabla(clase: Pick<Clase, 'Desglose_niveles'> | null | undefined): number[] {
    const niveles = new Set<number>();
    for (const fila of clase?.Desglose_niveles ?? []) {
        const diarios = conjurosDiariosPorNivel(fila?.Conjuros_diarios);
        Object.keys(diarios).map((nivel) => toInt(nivel)).filter((nivel) => diarios[nivel] >= 0).forEach((nivel) => niveles.add(nivel));
    }
    return [...niveles].sort((a, b) => a - b);
}

/**
 * Si la clase prepara sus conjuros de toda su lista (el clérigo, el druida; Manual del jugador, cap. 3): no tiene conocidos
 * (`Conocidos_total`, `Conocidos_nivel_a_nivel`) ni libro (`Libro`). Puede lanzar cualquiera de su lista y de sus dominios
 * hasta el nivel que ya lanza (`conjuro_conocido`, «Poder lanzar»; D2 de la tanda 8a de las reglas épicas).
 */
export function preparaDeTodaSuLista(clase: Pick<Clase, 'Conjuros'> | null | undefined): boolean {
    const conjuros = clase?.Conjuros;
    return !!conjuros && !toBoolean(conjuros.Conocidos_total) && !toBoolean(conjuros.Conocidos_nivel_a_nivel) && !conjuros.Libro;
}
