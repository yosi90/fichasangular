import { HabilidadBonoVario, ReglaSinergia } from 'src/app/interfaces/habilidad';
import { PersonajeParteDto } from 'src/app/interfaces/personajes-api';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA } from 'src/app/services/utils/habilidad-extra-visible';
import { toInt, toNullableText, toNumber } from 'src/app/services/utils/normalizacion';

/** Lo que suman a la habilidad sus bonos varios: todos menos los de otra especialidad sin hueco (`sin_hueco`). */
export function sumaDeBonosVarios(bonos: readonly HabilidadBonoVario[]): number {
    return bonos.reduce((suma, bono) => suma + (bono?.sin_hueco ? 0 : toNumber(bono?.valor)), 0);
}

/** Los bonos varios en una línea: «Elfo +2, Dote: Alerta +2»; el que no tiene hueco, con su habilidad detrás. */
export function textoDeBonosVarios(bonos: readonly HabilidadBonoVario[]): string {
    return bonos
        .map((bono) => `${bono?.origen ?? ''} ${textoConSigno(toNumber(bono?.valor))}${bono?.sin_hueco ? ` a ${bono.sin_hueco}` : ''}`.trim())
        .join(', ');
}

/**
 * Sinergias entre habilidades (Manual del jugador, tabla 4-5), la misma regla que la ficha de la API
 * (`utils/sinergias.py`) con las reglas de `GET /habilidades` (`Sinergias` de cada habilidad de origen).
 *
 * Con `Rangos_minimos` rangos (5) en la habilidad de origen, la de destino gana `Bonificador` (+2); con `Condicion`, solo
 * en esas pruebas (se enseña y no se suma). Un extra distinto de -1 identifica la habilidad por su extra (Saber (arcano)
 * en cualquier hueco de Saber); con -1, por su id. Una personalizada va por el suyo (`Id_custom_*`). Las sinergias se suman
 * entre sí.
 */

/** Una habilidad del personaje: su id, el id de su extra (-1 si no tiene) y sus rangos. */
export interface HabilidadSinergiaRef {
    id: number;
    idExtra: number;
    rangos: number;
    /** Es una habilidad personalizada: `id` es de ese otro catálogo. */
    custom?: boolean;
}

/**
 * Si una habilidad del personaje (su hueco `id` y su extra `idExtra`) es la que nombra una regla: con un extra distinto de
 * -1, por el extra en cualquier hueco de su familia (Saber (arcano) en Saber 1 o en Saber 4); con -1, por su id. Lo usan
 * las sinergias y los prerrequisitos de rangos (`compararRangosHabilidad`).
 */
export function esLaHabilidadDeLaRegla(id: number, idExtra: number, reglaId: number, reglaExtra: number): boolean {
    if (toInt(reglaExtra, ID_EXTRA_HABILIDAD_SIN_EXTRA) !== ID_EXTRA_HABILIDAD_SIN_EXTRA)
        return toInt(idExtra, ID_EXTRA_HABILIDAD_SIN_EXTRA) === toInt(reglaExtra);
    return toInt(id) === toInt(reglaId);
}

/**
 * La parte del tamaño de una habilidad que lo suma (`Modificador_tamano` de `GET /habilidades`: Esconderse), con el
 * `Modificador_esconderse` del tamaño de la raza (Manual del jugador, Esconderse: Pequeño +4, Grande −4…), como la ficha
 * de la API (`parte_tamano`): ninguna si vale 0.
 */
export function bonoTamano(tamano: { Nombre?: string | null; Modificador_esconderse?: number | null; } | null | undefined): PersonajeParteDto[] {
    const valor = toInt(tamano?.Modificador_esconderse);
    if (valor === 0)
        return [];
    const nombre = toNullableText(tamano?.Nombre);
    return [{ tipo: 'tamano', origen: nombre !== null ? `Tamaño (${nombre})` : 'Tamaño', valor }];
}

/** Si la habilidad es la de ese lado de la regla: la personalizada, por su `Id_custom_*`; la del catálogo, como siempre. */
function esElLado(habilidad: Omit<HabilidadSinergiaRef, 'rangos'>, idCustom: number | undefined, id: number, idExtra: number): boolean {
    if (habilidad.custom || toInt(idCustom) > 0)
        return !!habilidad.custom && toInt(habilidad.id) === toInt(idCustom);
    return esLaHabilidadDeLaRegla(habilidad.id, habilidad.idExtra, id, idExtra);
}

/** Las partes de sinergia de una habilidad: las condicionales llevan su `condicion` (no se suman). */
export function bonosSinergia(
    destino: Omit<HabilidadSinergiaRef, 'rangos'>,
    habilidades: readonly HabilidadSinergiaRef[],
    reglas: readonly ReglaSinergia[],
): PersonajeParteDto[] {
    return reglas
        .filter((regla) => esElLado(destino, regla.Id_custom_destino, regla.Id_habilidad_destino, regla.Id_extra_destino)
            && habilidades.some((habilidad) => toInt(habilidad.rangos) >= toInt(regla.Rangos_minimos)
                && esElLado(habilidad, regla.Id_custom_origen, regla.Id_habilidad_origen, regla.Id_extra_origen)))
        .map((regla) => {
            const condicion = toNullableText(regla.Condicion);
            return {
                tipo: 'sinergia',
                origen: `Sinergia (${regla.Habilidad_origen})`,
                valor: toInt(regla.Bonificador),
                ...(condicion !== null ? { condicion } : {}),
            } as PersonajeParteDto;
        });
}
