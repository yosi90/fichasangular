/** Las líneas de sangre (`docs/publica/LINEAS_DE_SANGRE_FRONT.md`). */

export type FuerzaDeLinea = 'menor' | 'intermedia' | 'mayor';

/** `Linea_de_sangre` de un rasgo racial: la línea que es. */
export interface LineaDeSangreRasgo {
    Origen: string;
    Fuerza: FuerzaDeLinea;
    /** La clase de sus niveles. */
    Clase: { Id: number; Nombre: string; };
    /** El nivel antes del que hay que tener cada uno de sus niveles, en orden. */
    Plazos: number[];
    Manual: { Id: number; Nombre: string; } | null;
    Pagina: number;
}

export interface RasgoDeLineaCatalogo {
    Id: number;
    Nombre: string;
    Sustituye: { Id: number; Nombre: string; } | null;
    /** Los de un mismo nivel con el mismo número son una elección: se gana uno. */
    Alternativa: number | null;
    Condicion: string | null;
}

/** Una línea de `GET /lineas-de-sangre`. */
export interface LineaDeSangreCatalogo extends LineaDeSangreRasgo {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Oficial: boolean;
    Rasgos: { Nivel: number; Rasgos: RasgoDeLineaCatalogo[]; }[];
}

/** `lineaDeSangre` de la ficha. */
export interface LineaDeSangreFicha {
    id: number;
    nombre: string;
    origen: string;
    fuerza: FuerzaDeLinea;
    clase: { id: number; nombre: string; };
    niveles: number;
    nivelesMaximos: number;
    /** El NEP sin sus niveles de línea. */
    nivel: number;
    /** Hasta qué nivel tiene los rasgos. */
    alcance: number;
    proximoPlazo: number | null;
    fueraDePlazo: boolean;
    penalizacionPx: number;
}

/** Una de `eleccionesDeRasgosPendientes` de la ficha: un rasgo que gana por su progresión, a elegir entre varios. */
export interface EleccionDeRasgoPendiente {
    Alternativa: number;
    Racial: { Id: number; Nombre: string; };
    Desde: number;
    Medida: 'dg' | 'nivel' | 'linea';
    Opciones: { Id: number; Nombre: string; Condicion: string | null; }[];
}
