import { OpcionAvanceDgDisponible, Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import {
    CambioPlantilla, filasDeCaracteristicas, filasDePgYCombate, filasDeRasgosRaciales, nombresDeDotes, nombresNuevos, PgPlantilla,
} from './adquirir-plantilla';
import { textoDadosRaciales } from './avance-dg';
import { textoConSigno } from './equipo-texto';
import { FilaAvanceDg, filasDelAvanceDg } from './avance-dg-comparacion';
import { CARACTERISTICAS } from 'src/app/interfaces/caracteristica';
import { NOMBRES_CARACTERISTICAS } from './caracteristicas';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { normalizarTexto, toInt } from './normalizacion';
import { textoVd } from './tipo-personaje';

/*
 * Añadir DG raciales en una sesión (API 1.36.0; *Manual de monstruos*, págs. 290-294; contrato: `personajes.md`, «Añadir
 * DG raciales en una sesión»; lienzo «Rol: añadir DG raciales en una sesión», A1): como el nivel de dragón, la web parte de
 * la `entrada` de la sesión abierta, hidrata el motor de la creación, lo pasa a la raza con sus DG nuevos
 * (`NuevoPersonajeService.tomarAvanceDg`) y manda a `POST /personajes/{id}/niveles/dg-racial` la `entrada` con lo que
 * cambia el motor y sus DG raciales nuevos. Aquí, lo que se pinta sin el motor: lo que cambia al elegir los DG, lo que se
 * elige después y las filas del resumen. Las cifras salen de la API (`avanceDgDisponible` y la raza con esos DG).
 */

const SIN_VD = '—';
const vd = (valor: number | null | undefined): string => valor === null || valor === undefined ? SIN_VD : textoVd(valor);

/**
 * Lo que cambia al elegir los DG, frente a su raza de ahora (`filasDelAvanceDg`), con el VD del PNJ (el de la ficha y el
 * de la opción, que llevan sus clases, sus plantillas y la mutación) en lugar del de la raza, y sin las dotes: van en «Lo
 * que elige después».
 */
export function filasDelAvanceEnLaSesion(actual: Raza, nueva: Raza, vdAntes: number | null | undefined,
    vdDespues: number | null | undefined): FilaAvanceDg[] {
    return filasDelAvanceDg(actual, nueva)
        .filter((fila) => fila.etiqueta !== 'Dotes' && fila.etiqueta !== 'Valor de desafío')
        .concat(vd(vdAntes) !== vd(vdDespues)
            ? [{ etiqueta: 'Valor de desafío', manual: vd(vdAntes), avanzado: vd(vdDespues), detalleManual: null, detalleAvanzado: null }]
            : [])
        .sort((a, b) => ORDEN_FILAS.indexOf(a.etiqueta) - ORDEN_FILAS.indexOf(b.etiqueta));
}

/** El orden de las filas de `filasDelAvanceDg` (el VD, en su sitio de siempre). */
const ORDEN_FILAS = ['Dados de golpe', 'Tamaño', 'Valor de desafío', 'Ataque base', 'Salvaciones base', 'Armadura natural',
    'Espacio / alcance', 'Armas naturales'];

/** «8» o «8 y 12»: los niveles de personaje a los que gana +1 a una característica. */
function textoMejoras(mejoras: readonly number[]): string {
    return unirLista(mejoras.map((n) => `${n}`), 'y');
}

/**
 * «Lo que elige después» (lienzo de la sesión, A1): los PG de sus DG nuevos («4d8»), los +1 a una característica (a qué
 * niveles de personaje), las dotes y los puntos de habilidad, de la opción de `avanceDgDisponible`.
 */
export function loQueEligeDespues(opcion: OpcionAvanceDgDisponible, dado: number): { nombre: string; valor: string; }[] {
    return [
        { nombre: 'Puntos de golpe', valor: `${toInt(opcion.dgsAnadidos)}d${toInt(dado)}` },
        ...(opcion.mejoras.length > 0 ? [{
            nombre: '+1 a una característica',
            valor: opcion.mejoras.length === 1 ? `a nivel ${opcion.mejoras[0]}` : `a los niveles ${textoMejoras(opcion.mejoras)}`,
        }] : []),
        ...(opcion.dotes > 0 ? [{ nombre: opcion.dotes === 1 ? 'Dote' : 'Dotes', valor: `${opcion.dotes}` }] : []),
        { nombre: 'Puntos de habilidad', valor: `${toInt(opcion.puntosHabilidad)}` },
    ];
}

/** Los pasos que tocan con una opción, antes de elegirla del todo (los que dan sus DG nuevos según la API). */
export function pasosDeLaOpcion(opcion: OpcionAvanceDgDisponible | null): Array<'dgs' | 'incremento' | 'pg' | 'habilidades' | 'dotes' | 'resumen'> {
    if (!opcion)
        return ['dgs', 'pg', 'habilidades', 'resumen'];
    return [
        'dgs',
        ...(opcion.mejoras.length > 0 ? ['incremento' as const] : []),
        'pg',
        ...(opcion.puntosHabilidad > 0 ? ['habilidades' as const] : []),
        ...(opcion.dotes > 0 ? ['dotes' as const] : []),
        'resumen',
    ];
}

export interface EntradaCambiosAvanceDg {
    antes: Personaje;
    despues: Personaje;
    /** Su raza con los DG de ahora y con los nuevos, como las da la API. */
    actual: Raza;
    nueva: Raza;
    opcion: OpcionAvanceDgDisponible;
    vdAntes: number | null | undefined;
    pg: PgPlantilla | null;
    /** Lo que salió en cada DG nuevo. */
    tiradas: number[];
    /** Los PG adicionales de su tipo que cambian con el tamaño (el constructo): ya en `pg.total`. */
    pgPorTamano: number;
}

/** «De 7 a 12 DG es Grande»: el rango de su avance con esos DG, si la raza lo trae. */
function porqueDelTamano(raza: Raza, dgs: number): string {
    const rango = (raza.Avance_dg?.Rangos_dg ?? []).find((r) => dgs >= toInt(r.Desde) && dgs <= toInt(r.Hasta));
    const tamano = `${raza.Tamano?.Nombre ?? ''}`.trim();
    return rango && tamano ? `De ${toInt(rango.Desde)} a ${toInt(rango.Hasta)} DG es ${tamano.toLocaleLowerCase('es')}` : `Con ${dgs} DG`;
}

/** Los rangos que gana en cada habilidad, «Avistar +2, Escuchar +2». */
function rangosGanados(antes: Personaje, despues: Personaje): string {
    const clave = (h: { Id: number; Extra?: string; }) => `${toInt(h.Id)}|${normalizarTexto(`${h.Extra ?? ''}`)}`;
    const habia = new Map((antes?.Habilidades ?? []).map((h) => [clave(h), toInt(h.Rangos)]));
    return (despues?.Habilidades ?? [])
        .map((h) => ({ nombre: `${h.Nombre ?? ''}`.trim(), mas: toInt(h.Rangos) - (habia.get(clave(h)) ?? 0) }))
        .filter((h) => h.mas > 0 && h.nombre)
        .map((h) => `${h.nombre} +${h.mas}`)
        .join(', ');
}

/**
 * Lo que cambia con los DG raciales nuevos, para el resumen antes de guardar (lienzo de la sesión, «Lo que cambia»): sus
 * DG, el tamaño, el VD, las características (por el tamaño y el incremento), los PG, el ataque base, la armadura natural,
 * las velocidades, las salvaciones base, el espacio y el alcance, las armas naturales, sus rasgos raciales, las dotes y
 * los rangos nuevos.
 */
export function cambiosDelAvanceDg(e: EntradaCambiosAvanceDg): CambioPlantilla[] {
    const dgs = toInt(e.opcion.dgs);
    const anadidos = toInt(e.opcion.dgsAnadidos);
    const porque = `Con ${dgs} DG`;
    const filas: CambioPlantilla[] = [{
        que: 'DG raciales', antes: textoDadosRaciales(e.actual.Dgs_adicionales) || '—', ahora: textoDadosRaciales(e.nueva.Dgs_adicionales) || '—',
        porque: anadidos === 1 ? '1 DG añadido' : `${anadidos} DG añadidos`,
    }];
    const comparacion = filasDelAvanceDg(e.actual, e.nueva);
    const deLaComparacion = (etiqueta: string, porqueFila: string) => {
        const fila = comparacion.find((f) => f.etiqueta === etiqueta);
        if (fila)
            filas.push({ que: etiqueta, antes: fila.manual, ahora: fila.avanzado, porque: porqueFila });
    };
    deLaComparacion('Tamaño', porqueDelTamano(e.nueva, dgs));
    if (vd(e.vdAntes) !== vd(e.opcion.vd))
        filas.push({ que: 'Valor de desafío', antes: vd(e.vdAntes), ahora: vd(e.opcion.vd), porque });

    // Cada característica, con su porqué: el tamaño (lo que suma la tabla 4-2 entre sus DG de antes y los nuevos) y el +1.
    const porTamano = (clave: string) => toInt((e.nueva.Avance?.Caracteristicas as any)?.[clave])
        - toInt((e.actual.Avance?.Caracteristicas as any)?.[clave]);
    filas.push(...filasDeCaracteristicas(e.antes, e.despues, porque).map((fila) => {
        const clave = CARACTERISTICAS.find((k) => NOMBRES_CARACTERISTICAS[k] === fila.que);
        const tamano = clave ? porTamano(clave) : 0;
        const resto = toInt(fila.ahora) - toInt(fila.antes) - tamano;
        const partes = [
            tamano ? `${textoConSigno(tamano, '−')} por el tamaño` : '',
            resto > 0 ? `+${resto} por el incremento` : '',
        ].filter(Boolean);
        return { ...fila, porque: partes.length ? partes.join(' y ') : porque };
    }));

    const pgYCombate = filasDePgYCombate(e.antes, e.despues, e.pg, e.tiradas, porque);
    if (e.pgPorTamano)
        pgYCombate.filter((f) => f.que === 'Puntos de golpe')
            .forEach((f) => f.porque = `${f.porque}; ${textoConSigno(e.pgPorTamano, '−')} de su tipo por el tamaño`);
    filas.push(...pgYCombate);
    deLaComparacion('Salvaciones base', porque);
    deLaComparacion('Espacio / alcance', 'Por el tamaño');
    deLaComparacion('Armas naturales', 'Por el tamaño');
    filas.push(...filasDeRasgosRaciales(e.antes, e.despues, porque));
    const nuevas = nombresNuevos(nombresDeDotes(e.antes), nombresDeDotes(e.despues));
    if (nuevas.length)
        filas.push({ que: 'Dotes', antes: '—', ahora: nuevas.join(', '), porque: 'Sus DG nuevos' });
    const rangos = rangosGanados(e.antes, e.despues);
    if (rangos)
        filas.push({ que: 'Habilidades', antes: '—', ahora: rangos, porque: 'Los puntos de sus DG nuevos' });
    return filas;
}
