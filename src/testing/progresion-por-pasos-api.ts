/**
 * La progresión racial por pasos (`docs/publica/RAZAS_MUTADAS.md`, «La progresión racial por pasos»), con la forma de
 * `GET /clases` y de `GET /razas/{id}` y datos inventados: aún no están en la base. El drow, 2 niveles en los niveles de
 * personaje 2.º y 4.º; el duérgar, 1 en el 2.º; todos sin DG, sin dote y sin ataque base ni salvaciones.
 */
import { baseApi, claseDeMonstruoApi } from './clases-de-monstruo-api';

export const RAZA_DROW = { Id: 811, Nombre: 'Drow por pasos' };
export const RAZA_DUERGAR = { Id: 812, Nombre: 'Duérgar por pasos' };

/** Una clase por pasos de esa raza, que se toma en esos niveles de personaje; `conDg`, sus niveles que dan DG. */
export function clasePorPasosApi(id: number, raza: { Id: number; Nombre: string; }, pasos: number[], conDg: number[] = []): Record<string, any> {
    const ceros = pasos.map(() => 0);
    const clase = claseDeMonstruoApi(
        { id, nombre: raza.Nombre, mutacion: raza, ataque: ceros, fortRef: ceros, voluntad: ceros, dgs: conDg, dotes: [], armaduraNatural: {} },
        { Progresion_obligatoria: false, Es_predilecta: false });
    clase['Desglose_niveles'].forEach((fila: Record<string, any>, i: number) => fila['Nivel_personaje'] = pasos[i]);
    return clase;
}

export const CLASE_DROW_API = clasePorPasosApi(911, RAZA_DROW, [2, 4]);
export const CLASE_DUERGAR_API = clasePorPasosApi(912, RAZA_DUERGAR, [2]);

/** La raza de una progresión por pasos: propia, sin DG raciales ni ajuste de nivel. */
export function razaPorPasosApi(raza: { Id: number; Nombre: string; }): Record<string, any> {
    return { ...baseApi('enano'), i: raza.Id, n: raza.Nombre, aju: 0, Mutada: false };
}
