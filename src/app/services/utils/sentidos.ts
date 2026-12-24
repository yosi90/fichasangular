import { RacialDetalle } from 'src/app/interfaces/racial';
import { toInt } from 'src/app/services/utils/normalizacion';

/**
 * Los sentidos especiales de los rasgos con su alcance y las aptitudes que los mejoran a quien ya los tenía (el cazador
 * oscuro da visión en la oscuridad y, a quien ya la tenía, 30' más). La misma regla que la ficha de la API
 * (`utils/sentidos.py`), con los mismos casos en sus pruebas.
 */

const PIES_DEL_NOMBRE = /\d+(?=\s*(?:'|’|pies))/;

const esDe = (a: RacialDetalle, b: RacialDetalle) => toInt(a.Sentido?.Id) === toInt(b.Sentido?.Id);
const alcance = (racial: RacialDetalle) => toInt(racial.Alcance_pies);

function sinMarcas(racial: RacialDetalle): RacialDetalle {
    const { Pies_si_lo_tiene, Pies_de_mas, Alcance_sin_mejorar, ...limpio } = racial;
    // Uno ya mejorado (la ficha guardada, al subir de nivel) vuelve a su alcance: lo mejoran otra vez las aptitudes de ahora.
    return toInt(Alcance_sin_mejorar) > 0 ? conSuAlcance(limpio, toInt(Alcance_sin_mejorar)) : limpio;
}

/** El rasgo con ese alcance, también en su nombre («Visión en la oscuridad 90'»). */
function conSuAlcance(racial: RacialDetalle, pies: number): RacialDetalle {
    const nombre = `${racial.Nombre ?? ''}`.trim();
    return { ...racial, Nombre: PIES_DEL_NOMBRE.test(nombre) ? nombre.replace(PIES_DEL_NOMBRE, `${pies}`) : `${nombre} ${pies}'`, Alcance_pies: pies };
}

/**
 * Los rasgos con los sentidos que mejoran las aptitudes de clase: el que ya tenía llega más lejos (el de más alcance, si
 * tiene varios) y el de la aptitud no se repite. No cambia la lista de entrada.
 */
export function sentidosMejorados(raciales: readonly RacialDetalle[] | null | undefined): RacialDetalle[] {
    const salida: RacialDetalle[] = [];
    const porMejorar: RacialDetalle[] = [];
    const conOtro: RacialDetalle[] = [];
    const conMas = (racial: RacialDetalle, pies: number) => pies > 0 && alcance(racial) > 0
        ? { ...conSuAlcance(racial, alcance(racial) + pies), Alcance_sin_mejorar: toInt(racial.Alcance_sin_mejorar) || alcance(racial) } : racial;
    (raciales ?? []).forEach((racial) => {
        if (racial.Si_lo_tiene)
            conOtro.push(racial);
        else if (toInt(racial.Pies_si_lo_tiene) > 0 && alcance(racial) > 0)
            porMejorar.push(racial);
        else
            salida.push(conMas(sinMarcas(racial), toInt(racial.Pies_de_mas)));
    });
    porMejorar.forEach((racial) => {
        let mejor = -1;
        salida.forEach((r, i) => {
            if (esDe(r, racial) && alcance(r) > 0 && (mejor < 0 || alcance(r) > alcance(salida[mejor])))
                mejor = i;
        });
        const deMas = toInt(racial.Pies_de_mas);
        if (mejor >= 0)
            salida[mejor] = conMas(salida[mejor], toInt(racial.Pies_si_lo_tiene) + deMas);
        else
            salida.push(conMas(sinMarcas(racial), deMas));
    });
    // La aptitud que da otro rasgo a quien ya tenía ese sentido; quien ya llega igual o más lejos se queda con el suyo.
    conOtro.forEach(({ Si_lo_tiene: otro, ...racial }) => {
        if (!salida.some((r) => esDe(r, racial) || esDe(r, otro!)))
            salida.push(racial);
        else if (!salida.some((r) => esDe(r, otro!) && alcance(r) >= alcance(otro!)))
            salida.push({ ...otro! });
    });
    return salida;
}
