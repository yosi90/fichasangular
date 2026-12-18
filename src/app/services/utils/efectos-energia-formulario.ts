import { EfectosEnergia } from 'src/app/interfaces/resistencia-energia';
import { FilaDeLista } from 'src/app/components/shared/lista-de-catalogo/lista-de-catalogo.component';
import { normalizarEfectosEnergia } from './vulnerabilidades-energia';

/**
 * Las vulnerabilidades y las inmunidades a la energía de un rasgo o de un rasgo racial en su formulario (reglas épicas,
 * tanda 9; `<app-efectos-energia-editor>`): dos listas de filas `{ id, nombre }` con las energías de los tipos de daño.
 */
export interface EfectosEnergiaDelFormulario {
    vulnerabilidades: FilaDeLista[];
    inmunidades: FilaDeLista[];
    /** Si la entrada cargada tenía alguna: entonces el cuerpo las manda siempre, para poder quitarlas. */
    cargadas?: boolean;
}

/** Sin ninguna (un rasgo nuevo). */
export function efectosEnergiaVacios(): EfectosEnergiaDelFormulario {
    return { vulnerabilidades: [], inmunidades: [] };
}

/** Las filas de lo que trae la entrada (`Vulnerabilidades_energia` e `Inmunidades_energia`). */
export function efectosEnergiaDe(entidad: EfectosEnergia | null | undefined): EfectosEnergiaDelFormulario {
    const filas = (raw: unknown) => normalizarEfectosEnergia(raw).map((e) => ({ id: e.Id_tipo, nombre: e.Tipo }));
    const vulnerabilidades = filas(entidad?.Vulnerabilidades_energia);
    const inmunidades = filas(entidad?.Inmunidades_energia);
    return { vulnerabilidades, inmunidades, cargadas: vulnerabilidades.length + inmunidades.length > 0 };
}

/**
 * Las dos claves del cuerpo del alta y la edición (`vulnerabilidades_energia` e `inmunidades_energia`, los ids de los tipos
 * de daño), si tiene alguna o la entrada cargada tenía alguna (sin ellas, la edición conservaría las que había); sin
 * ninguna ni antes ni ahora, ninguna clave (la API deja las que no tenía).
 */
export function cuerpoDeEfectosEnergia(efectos: EfectosEnergiaDelFormulario): { vulnerabilidades_energia?: number[]; inmunidades_energia?: number[]; } {
    if (!efectos.cargadas && efectos.vulnerabilidades.length + efectos.inmunidades.length === 0)
        return {};
    return {
        vulnerabilidades_energia: efectos.vulnerabilidades.map((fila) => fila.id),
        inmunidades_energia: efectos.inmunidades.map((fila) => fila.id),
    };
}

/** Lo que la API rechaza (`400 dato_no_valido`): una energía a la que es vulnerable e inmune a la vez. `null` si vale. */
export function problemaDeEfectosEnergia(efectos: EfectosEnergiaDelFormulario): string | null {
    const inmunes = new Set(efectos.inmunidades.map((fila) => fila.id));
    const ambas = efectos.vulnerabilidades.filter((fila) => inmunes.has(fila.id));
    if (ambas.length === 0)
        return null;
    const nombres = ambas.map((fila) => `${fila.nombre ?? fila.id}`.toLowerCase());
    return `No puede ser vulnerable e inmune a la vez: ${nombres.join(', ')}.`;
}
