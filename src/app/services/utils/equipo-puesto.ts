import { CARACTERISTICAS, Caracteristica } from 'src/app/interfaces/caracteristica';
import { BonificadorInherente, EquipoPuesto } from 'src/app/interfaces/equipo-puesto';
import { Personaje } from 'src/app/interfaces/personaje';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { normalizarTexto, toArray, toInt, toText } from 'src/app/services/utils/normalizacion';
import { normalizarTotal, textoDesglose } from 'src/app/services/utils/personaje-totales';

/*
 * Lo que da lo que lleva puesto a lo que la ficha guarda como suyo (`equipoPuesto` de la API; docs/publica/endpoints/
 * personajes.md). Los totales de la API ya lo traen; con las puntuaciones propias se sube de nivel y se miran los
 * prerrequisitos.
 */

const partes = (raw: unknown) => normalizarTotal({ desglose: raw })?.desglose ?? [];

/** `equipoPuesto` de la ficha; `null` si no lo trae. */
export function normalizarEquipoPuesto(raw: any): EquipoPuesto | null {
    if (!raw || typeof raw !== 'object')
        return null;
    const caracteristicas: EquipoPuesto['caracteristicas'] = {};
    CARACTERISTICAS.forEach((clave) => {
        const suya = raw.caracteristicas?.[clave];
        if (suya)
            caracteristicas[clave] = {
                propia: toInt(suya.propia), total: toInt(suya.total), modificador: toInt(suya.modificador), desglose: partes(suya.desglose),
            };
    });
    return {
        caracteristicas,
        puntosGolpe: normalizarTotal(raw.puntosGolpe),
        velocidad: toInt(raw.velocidad),
        ataque: partes(raw.ataque),
        dano: partes(raw.dano),
        reduccionesDano: toArray<any>(raw.reduccionesDano).map((rd) => ({ valor: toText(rd?.valor), origen: toText(rd?.origen) })),
    };
}

/** `bonificadoresInherentes` de la ficha. */
export function normalizarInherentes(raw: any): BonificadorInherente[] {
    return toArray<any>(raw).map((i) => ({ nombre: toText(i?.nombre), valor: toInt(i?.valor), origen: toText(i?.origen) }));
}

/**
 * El desglose de una característica que ha subido un objeto consumido o que cambia lo que lleva puesto («Propia 18, con +2
 * inherente (Manual…) · Guanteletes… +2 (mejora)»), o vacío.
 */
export function desgloseConEquipo(pj: Personaje | null | undefined, clave: Caracteristica): string {
    const desglose = toArray<any>(pj?.EquipoPuesto?.caracteristicas?.[clave]?.desglose);
    const inherente = pj?.Inherentes?.find((i) => normalizarTexto(i.nombre) === normalizarTexto(clave));
    if (desglose.length === 0 && !inherente)
        return '';
    return [
        `Propia ${toInt((pj as any)?.[clave])}${inherente ? `, con ${textoConSigno(inherente.valor)} inherente (${inherente.origen})` : ''}`,
        ...(desglose.length > 0 ? [textoDesglose({ total: 0, desglose }, ' · ')] : []),
    ].join(' · ');
}

/** Los puntos de golpe con los que da lo que lleva puesto. */
export function vidaConEquipo(pj: Personaje | null | undefined): number {
    return toInt(pj?.Vida) + toInt(pj?.EquipoPuesto?.puntosGolpe?.total);
}

/** «Propios 40 · Constitución (5 DG) +5», o vacío si no da ninguno. */
export function desgloseDeLaVida(pj: Personaje | null | undefined): string {
    const suyos = pj?.EquipoPuesto?.puntosGolpe;
    return suyos ? `Propios ${toInt(pj?.Vida)} · ${textoDesglose(suyos, ' · ')}` : '';
}

/** La velocidad en tierra con la que da lo que lleva puesto. */
export function correrConEquipo(pj: Personaje | null | undefined): number {
    return toInt(pj?.Correr) + toInt(pj?.EquipoPuesto?.velocidad);
}

/** Lo que lleva puesto suma siempre a sus ataques y a su daño: una fila con el total y las piezas en la nota. */
export function filasDeAtaqueDelEquipo(pj: Personaje | null | undefined): { nombre: string; valor: string; nota: string; }[] {
    const filas: [string, EquipoPuesto['ataque']][] = [['Ataque', pj?.EquipoPuesto?.ataque ?? []], ['Daño', pj?.EquipoPuesto?.dano ?? []]];
    return filas.filter(([, suyas]) => suyas.length > 0).map(([nombre, suyas]) => ({
        nombre,
        valor: textoConSigno(suyas.reduce((total, parte) => total + parte.valor, 0)),
        nota: suyas.map((parte) => parte.origen).join(', '),
    }));
}

/** Las reducciones del daño de la ficha con las de lo que lleva puesto (no se suman entre sí). */
export function reduccionesConEquipo(pj: Personaje | null | undefined): { Modificador: string; Origen: string; }[] {
    return [...toArray<{ Modificador: string; Origen: string; }>(pj?.Rds),
        ...toArray<{ valor: string; origen: string; }>(pj?.EquipoPuesto?.reduccionesDano).map((rd) => ({ Modificador: rd.valor, Origen: rd.origen }))];
}
