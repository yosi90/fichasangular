import { HabilidadBasicaDetalle, VelocidadDeHabilidad } from 'src/app/interfaces/habilidad';
import { toNumber } from 'src/app/services/utils/normalizacion';

/*
 * Las velocidades nadadora y trepadora (*Manual de monstruos*, pág. 308; tanda B del dictamen de los dragones): la criatura
 * con velocidad nadadora tiene Nadar siempre de clase y +8 racial, y con la trepadora, Trepar. Sale de los datos de la
 * habilidad (`Velocidad` y `Bonificador_velocidad` de `GET /habilidades`) y de la velocidad del personaje (la de su raza a su
 * edad o la que le da su plantilla). El bonificador es racial: no se apila con el de la raza ni con los de sus rasgos, cuenta
 * el mayor (`sinApilarRaciales`). La misma regla que la API (`utils/habilidad_de_clase.py`), con los mismos casos.
 */

/** El origen con el que se lee el bonificador en los rangos varios («Velocidad nadadora +8»), como lo apunta la API. */
export const ORIGEN_DE_LA_VELOCIDAD: Readonly<Record<VelocidadDeHabilidad, string>> = {
    nadar: 'Velocidad nadadora',
    trepar: 'Velocidad trepadora',
};

/** El campo de velocidad del personaje de cada una. */
const CAMPO_DE_LA_VELOCIDAD: Readonly<Record<VelocidadDeHabilidad, 'Nadar' | 'Trepar'>> = {
    nadar: 'Nadar',
    trepar: 'Trepar',
};

/** `Velocidad` de `GET /habilidades`: una de las velocidades que conoce, o `null`. */
export function velocidadDeHabilidad(valor: unknown): VelocidadDeHabilidad | null {
    const texto = `${valor ?? ''}`.trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(CAMPO_DE_LA_VELOCIDAD, texto) ? texto as VelocidadDeHabilidad : null;
}

export interface HabilidadPorVelocidad {
    idHabilidad: number;
    bonificador: number;
    origen: string;
}

/** Las habilidades del catálogo que la velocidad del personaje hace de clase, con su bonificador racial (0 si no da). */
export function habilidadesPorVelocidad(
    catalogo: readonly HabilidadBasicaDetalle[] | null | undefined,
    velocidades: Partial<Record<'Nadar' | 'Trepar', number>> | null | undefined,
): HabilidadPorVelocidad[] {
    return (catalogo ?? [])
        .map((habilidad) => ({ habilidad, velocidad: velocidadDeHabilidad(habilidad?.Velocidad) }))
        .filter(({ habilidad, velocidad }) => !!velocidad && toNumber(habilidad?.Id_habilidad) > 0
            && toNumber(velocidades?.[CAMPO_DE_LA_VELOCIDAD[velocidad]]) > 0)
        .map(({ habilidad, velocidad }) => ({
            idHabilidad: toNumber(habilidad.Id_habilidad),
            bonificador: Math.max(0, toNumber(habilidad.Bonificador_velocidad)),
            origen: ORIGEN_DE_LA_VELOCIDAD[velocidad as VelocidadDeHabilidad],
        }));
}
