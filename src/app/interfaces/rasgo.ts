import { EfectoEnergia } from './resistencia-energia';

export interface Rasgo {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Oficial: boolean;
    Origen?: string;
    /**
     * Solo en los rasgos de un subtipo (caché `subtipos` 9; tanda 8z): las energías a las que hace vulnerable (+50 % del
     * daño) e inmune. Sin el campo, ninguna.
     */
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
}

/** Cuerpo de `POST /rasgos/add` y `PUT /rasgos/<id>` (el mismo; hito 8 del roadmap de inserciones). */
export interface RasgoCuerpo {
    rasgo: {
        nombre: string;
        descripcion: string;
        oficial: boolean;
    };
}
