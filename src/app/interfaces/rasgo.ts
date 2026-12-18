import { EfectoEnergia } from './resistencia-energia';

export interface Rasgo {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Oficial: boolean;
    Origen?: string;
    /**
     * En los rasgos de un subtipo (caché `subtipos` 9; tanda 8z) y de un tipo (caché `tipos_criatura` 7; E8 de la revisión
     * del máster de la 8z): las energías a las que hace vulnerable (+50 % del daño) e inmune. Sin el campo, ninguna.
     */
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
}

/**
 * Cuerpo de `POST /rasgos/add` y `PUT /rasgos/<id>` (el mismo; hito 8 del roadmap de inserciones). Desde la tanda 9 de
 * las reglas épicas (API 1.71.0), con las energías a las que hace vulnerable e inmune (los ids de los tipos de daño); sin
 * ellas, la edición conserva las que tiene.
 */
export interface RasgoCuerpo {
    rasgo: {
        nombre: string;
        descripcion: string;
        oficial: boolean;
    };
    vulnerabilidades_energia?: number[];
    inmunidades_energia?: number[];
}
