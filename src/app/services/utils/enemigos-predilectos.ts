import { ClaseEspecialNivel } from 'src/app/interfaces/clase';
import { EnemigoPredilectoDetalle } from 'src/app/interfaces/enemigo-predilecto-detalle';
import { EnemigoPredilectoSeleccion } from 'src/app/interfaces/enemigo-predilecto-seleccion';
import { toBoolean, toInt } from './normalizacion';
import { compararTexto } from './orden-texto';

/**
 * Los enemigos predilectos con la regla del *Manual del jugador* (pág. 39; la misma que la API, `utils/enemigos_predilectos.py`;
 * contrato: personajes.md, `colecciones.enemigosPredilectos[]`). Cada aptitud con `Otorga_enemigo_predilecto` da un enemigo:
 * la primera que gana el personaje, uno nuevo a +2; cada una de las siguientes, otro nuevo a +2 y +2 a uno cualquiera. Con
 * N, N enemigos y `2N − 1` +2. La fila con `Id_enemigo_predilecto_fijo` (el matagigantes gnomo) no deja elegir: +2 contra
 * ese enemigo. En la selección, `veces` son sus incrementos (la `cantidad` del contrato) y `bono`, `paso × veces`.
 *
 * El paso: una aptitud con `Enemigos_predilectos` (catalogos.md; los exploradores elfo, gnomo y kóbold) da a elegir también
 * los enemigos de su lista con `Solo_con_aptitud` (los siervos de Lolth) y cada incremento contra uno de su lista sube su
 * `Paso` (+3) en vez de +2. Con varias que lo listan, el mayor; sin ninguna, 2. Genérico: vale para cualquier aptitud.
 */

/** Lo que sube cada incremento contra un enemigo que no lista ninguna de sus aptitudes. */
export const PASO_DE_ENEMIGO = 2;

/** Lo que pide elegir una aptitud: un enemigo nuevo o un incremento a uno de los que tiene. */
export interface PeticionEnemigoPredilecto {
    modo: 'nuevo' | 'mas2';
    titulo: string;
    enemigos: EnemigoPredilectoDetalle[];
    /** El paso de cada enemigo con las aptitudes del personaje (`pasosDeEnemigos`); los que no están, +2. */
    pasos: Record<number, number>;
}

function lista(valor: unknown): any[] {
    return Array.isArray(valor) ? valor : (valor && typeof valor === 'object' ? Object.values(valor) : []);
}

/** El paso de cada enemigo de la lista propia de esas aptitudes (`Enemigos_predilectos` de su `Especial`): el mayor. */
export function pasosDeEnemigos(especiales: Iterable<Record<string, any> | null | undefined>): Map<number, number> {
    const pasos = new Map<number, number>();
    for (const especial of especiales) {
        if (!toBoolean(especial?.['Otorga_enemigo_predilecto']))
            continue;
        lista(especial?.['Enemigos_predilectos']).forEach((e) => {
            const id = toInt(e?.Id);
            const paso = Math.max(1, toInt(e?.Paso) || PASO_DE_ENEMIGO);
            if (id > 0)
                pasos.set(id, Math.max(paso, pasos.get(id) ?? 0));
        });
    }
    return pasos;
}

/** El paso de ese enemigo (+2 si ninguna de sus aptitudes lo lista). */
export function pasoDe(pasos: ReadonlyMap<number, number> | Record<number, number> | null | undefined, id: number): number {
    const valor = pasos instanceof Map ? pasos.get(toInt(id)) : (pasos as Record<number, number> | null | undefined)?.[toInt(id)];
    return toInt(valor) > 0 ? toInt(valor) : PASO_DE_ENEMIGO;
}

/** Los enemigos del catálogo que puede elegir: los de todos y los de `Solo_con_aptitud` que lista una de sus aptitudes. */
export function enemigosQuePuedeElegir(catalogo: readonly EnemigoPredilectoDetalle[] | null | undefined,
    pasos: ReadonlyMap<number, number>): EnemigoPredilectoDetalle[] {
    return (catalogo ?? []).filter((e) => !toBoolean(e?.Solo_con_aptitud) || pasos.has(toInt(e?.Id)));
}

/** La lista con el bono de cada enemigo con su paso (`paso × veces`). */
export function conLosPasos(actuales: readonly EnemigoPredilectoSeleccion[], pasos: ReadonlyMap<number, number>): EnemigoPredilectoSeleccion[] {
    return (actuales ?? []).map((e) => ({ ...e, bono: pasoDe(pasos, e.id) * e.veces }));
}

/** Los +2 entre todos que dan `libres` aptitudes que dejan elegir: `2N − 1` (ninguno sin ellas). */
export function incrementosDeEnemigos(libres: number): number {
    const n = Math.max(0, toInt(libres));
    return n > 0 ? 2 * n - 1 : 0;
}

/** Los +2 que gana (positivo) o pierde (negativo) quien tiene `libres` aptitudes y gana o pierde `cambio`. */
export function cambioDeIncrementos(libres: number, cambio: number): number {
    return incrementosDeEnemigos(toInt(libres) + toInt(cambio)) - incrementosDeEnemigos(libres);
}

/** El enemigo fijo de la aptitud de un nivel (`Id_enemigo_predilecto_fijo`); 0 si deja elegir. */
export function idEnemigoFijo(especialNivel: ClaseEspecialNivel | null | undefined): number {
    return Math.max(0, toInt((especialNivel as Record<string, any> | null | undefined)?.['Id_enemigo_predilecto_fijo']));
}

/** La lista con un incremento a ese enemigo (el nuevo, a su paso; sin él, +2), por su nombre. */
export function conMasDos(actuales: readonly EnemigoPredilectoSeleccion[], enemigo: { id: number; nombre: string; },
    paso: number = PASO_DE_ENEMIGO): EnemigoPredilectoSeleccion[] {
    const elegidos = (actuales ?? []).map((e) => ({ ...e }));
    const existente = elegidos.find((e) => e.id === enemigo.id);
    if (existente) {
        existente.nombre = enemigo.nombre || existente.nombre;
        existente.veces += 1;
        existente.bono = paso * existente.veces;
    } else
        elegidos.push({ id: enemigo.id, nombre: enemigo.nombre, bono: paso, veces: 1 });
    return elegidos.sort((a, b) => compararTexto(a.nombre, b.nombre));
}

/** Los enemigos de la ficha de la API (`enemigosPredilectos`: `{ id, nombre, cantidad, bonificador }`). */
export function enemigosDeLaFicha(crudos: unknown): EnemigoPredilectoSeleccion[] {
    return (Array.isArray(crudos) ? crudos : [])
        .map((e: any) => {
            const veces = Math.max(0, toInt(e?.cantidad));
            return { id: toInt(e?.id), nombre: `${e?.nombre ?? ''}`.trim(), veces, bono: toInt(e?.bonificador) || 2 * veces };
        })
        .filter((e) => e.id > 0 && e.veces > 0)
        .sort((a, b) => compararTexto(a.nombre, b.nombre));
}

type FilaDeEnemigo = { idEnemigo: number; cantidad?: number; };

function porEnemigo(filas: readonly FilaDeEnemigo[] | null | undefined): Map<number, number> {
    const mapa = new Map<number, number>();
    (filas ?? []).forEach((f) => {
        const id = toInt(f?.idEnemigo);
        if (id > 0)
            mapa.set(id, (mapa.get(id) ?? 0) + Math.max(1, toInt(f?.cantidad ?? 1)));
    });
    return mapa;
}

/**
 * Los enemigos de la `entrada` con lo que ha cambiado el motor (`antes` y `despues`, sus cuerpos): a cada enemigo, sus +2
 * de la entrada más los que gana o pierde en el motor; uno por enemigo, sin los que se quedan sin ninguno.
 */
export function enemigosConLoDelMotor(entrada: readonly FilaDeEnemigo[] | null | undefined, antes: readonly FilaDeEnemigo[] | null | undefined,
    despues: readonly FilaDeEnemigo[] | null | undefined): Array<{ idEnemigo: number; cantidad: number; }> {
    const resultado = porEnemigo(entrada);
    const a = porEnemigo(antes);
    const d = porEnemigo(despues);
    new Set([...a.keys(), ...d.keys()]).forEach((id) => resultado.set(id, (resultado.get(id) ?? 0) + (d.get(id) ?? 0) - (a.get(id) ?? 0)));
    return [...resultado.entries()].filter(([, cantidad]) => cantidad > 0).map(([idEnemigo, cantidad]) => ({ idEnemigo, cantidad }));
}

const enemigos = (n: number) => n === 1 ? 'un enemigo predilecto' : `${n} enemigos predilectos`;

/**
 * Por qué no cuadran los enemigos de un nivel reciclado (`null` si cuadran): quien tiene `libres` aptitudes y gana o pierde
 * `cambio` (las del nivel nuevo menos las del que se va) quita (`quita`, uno por +2) o pone (`pone`, uno por +2) los +2 que
 * cambian, y `cambio` enemigos dejan de serlo o lo son nuevos (`tiene`, los que tiene, con sus +2).
 */
export function motivoDeLosEnemigosDelNivel(libres: number, cambio: number, tiene: ReadonlyArray<{ id: number; veces: number; }>,
    quita: ReadonlyArray<{ id: number; }>, pone: ReadonlyArray<{ id: number; }>): string | null {
    const delta = cambioDeIncrementos(libres, cambio);
    if (cambio < 0) {
        const pierde = -cambio;
        const quedan = new Map(tiene.map((e) => [e.id, e.veces]));
        quita.forEach((e) => quedan.set(e.id, (quedan.get(e.id) ?? 0) - 1));
        const fuera = tiene.filter((e) => e.veces > 0 && (quedan.get(e.id) ?? 0) <= 0).length;
        if (quita.length !== -delta || fuera !== pierde)
            return `El nivel nuevo da ${enemigos(pierde)} menos: quita ${-delta === 1 ? 'un +2' : `${-delta} de sus +2`}, y que ${pierde === 1 ? 'uno de sus enemigos deje' : `${pierde} de sus enemigos dejen`} de serlo.`;
    }
    if (cambio > 0) {
        const nuevos = new Set(pone.map((e) => e.id).filter((id) => !tiene.some((t) => t.id === id && t.veces > 0))).size;
        if (pone.length !== delta || nuevos !== cambio)
            return `El nivel nuevo da ${enemigos(cambio)} más: elige ${delta === 1 ? 'un +2' : `${delta} +2`}, con ${cambio === 1 ? 'un enemigo nuevo' : `${cambio} enemigos nuevos`}.`;
    }
    return null;
}
