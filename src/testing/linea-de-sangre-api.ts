/** Una línea de sangre mayor inventada, con la forma de `GET /razas/raciales/{id}`, y la clase de sus niveles. */
import { clasePorPasosApi } from './progresion-por-pasos-api';

export const CLASE_LINEA_ID = 956;

const rasgo = (Id: number, Nombre: string, extra: Record<string, any> = {}) => ({ Id, Nombre, Descripcion: '', Oficial: true, ...extra });
const fuerza = (Cantidad: number) => ({ Caracteristicas: [{ Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad }] });
const gana = (Desde: number, Gana: Record<string, any>, extra: Record<string, any> = {}) =>
    ({ Medida: 'linea', Desde, Gana, Sustituye: null, Alternativa: null, Condicion: null, Frase: '', ...extra });

/** Fuerza +1 (1), la dote 50 u otra (2), +2 a Trepar que se suma (3), Fuerza +2 en vez de +1 (4) y una elección (5). */
export function lineaDeSangreApi(id = 49563, clase = CLASE_LINEA_ID, plazos = [3, 6, 12], fuerzaDeLinea = 'mayor'): Record<string, any> {
    return rasgo(id, `Línea de prueba (${fuerzaDeLinea})`, {
        Linea_de_sangre: {
            Origen: 'Prueba', Fuerza: fuerzaDeLinea, Clase: { Id: clase, Nombre: `Clase de línea (${fuerzaDeLinea})` }, Plazos: plazos,
            Manual: { Id: 2, Nombre: 'Arcanos desenterrados' }, Pagina: 29,
        },
        Progresion: [
            gana(1, rasgo(901, 'Fuerza +1', fuerza(1))),
            gana(2, rasgo(902, 'Dote de la línea', { Dotes: [{ Id_dote: 50, Dote: 'Dote 50', Id_extra: null, Extra: null, Otra_si_la_tiene: true }] })),
            gana(3, rasgo(903, '+2 a Trepar', {
                Habilidades: { Base: [{ Id_habilidad: 2, Habilidad: 'Trepar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Rangos: 2, Rangos_por_dg: 0, Se_suma: true }], Custom: [] },
            })),
            gana(4, rasgo(904, 'Fuerza +2', fuerza(2)), { Sustituye: { Id: 901, Nombre: 'Fuerza +1' } }),
            gana(5, rasgo(905, 'Aliento'), { Alternativa: 1, Condicion: 'Si es un dragón' }),
            gana(5, rasgo(906, 'Aleteo'), { Alternativa: 1 }),
        ],
    });
}

export function claseDeLineaApi(id = CLASE_LINEA_ID, plazos = [3, 6, 12]): Record<string, any> {
    return {
        ...clasePorPasosApi(id, { Id: 0, Nombre: 'Clase de línea' }, plazos),
        Linea_de_sangre: true, Mutacion: null,
    };
}
