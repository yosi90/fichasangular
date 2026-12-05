import { ClaseEspecialNivel } from 'src/app/interfaces/clase';
import { EnemigoPredilectoDetalle } from 'src/app/interfaces/enemigo-predilecto-detalle';
import { EnemigoPredilectoSeleccion } from 'src/app/interfaces/enemigo-predilecto-seleccion';
import { toInt } from './normalizacion';
import { compararTexto } from './orden-texto';

/**
 * Los enemigos predilectos con la regla del *Manual del jugador* (pág. 47; la misma que la API, `utils/enemigos_predilectos.py`;
 * contrato: personajes.md, `colecciones.enemigosPredilectos[]`). Cada aptitud con `Otorga_enemigo_predilecto` da un enemigo:
 * la primera que gana el personaje, uno nuevo a +2; cada una de las siguientes, otro nuevo a +2 y +2 a uno cualquiera. Con
 * N, N enemigos y `2N − 1` +2. La fila con `Id_enemigo_predilecto_fijo` (el matagigantes gnomo) no deja elegir: +2 contra
 * ese enemigo. En la selección, `veces` son sus +2 (la `cantidad` del contrato) y `bono`, `2 × veces`.
 */

/** Lo que pide elegir una aptitud: un enemigo nuevo o +2 a uno de los que tiene. */
export interface PeticionEnemigoPredilecto {
    modo: 'nuevo' | 'mas2';
    titulo: string;
    enemigos: EnemigoPredilectoDetalle[];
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

/** La lista con +2 a ese enemigo (el nuevo, a +2), por su nombre. */
export function conMasDos(actuales: readonly EnemigoPredilectoSeleccion[], enemigo: { id: number; nombre: string; }): EnemigoPredilectoSeleccion[] {
    const lista = (actuales ?? []).map((e) => ({ ...e }));
    const existente = lista.find((e) => e.id === enemigo.id);
    if (existente) {
        existente.nombre = enemigo.nombre || existente.nombre;
        existente.veces += 1;
        existente.bono = 2 * existente.veces;
    } else
        lista.push({ id: enemigo.id, nombre: enemigo.nombre, bono: 2, veces: 1 });
    return lista.sort((a, b) => compararTexto(a.nombre, b.nombre));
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
