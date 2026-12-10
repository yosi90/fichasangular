import { ClaseProgressionCatalogItem } from "./clase";
import { Comodin } from "./comodin";
import { Rasgo } from "./rasgo";

export interface TipoCriatura {
    Id: number;
    Nombre: string;
    /** «cualquiera» en el tipo 0: un listado de consulta lo esconde. */
    Comodin?: Comodin | null;
    Descripcion: string;
    Manual: string;
    Id_tipo_dado: number;
    Tipo_dado: number;
    Id_ataque: number;
    Id_fortaleza: number;
    Id_reflejos: number;
    Id_voluntad: number;
    /**
     * Las progresiones de su ataque base y sus salvaciones (`pa`, `pf`, `pr`, `pv` de la API; caché `tipos_criatura` 5), con
     * su nombre por sus valores («Bueno», «Buena»…) y los veinte valores. `null` con una caché anterior.
     */
    Progresion_ataque?: ClaseProgressionCatalogItem | null;
    Progresion_fortaleza?: ClaseProgressionCatalogItem | null;
    Progresion_reflejos?: ClaseProgressionCatalogItem | null;
    Progresion_voluntad?: ClaseProgressionCatalogItem | null;
    Id_puntos_habilidad: number;
    /** Puntos de habilidad por DG del tipo (2, 4, 6 u 8). */
    Puntos_habilidad?: number;
    Come: boolean;
    Respira: boolean;
    Duerme: boolean;
    Recibe_criticos: boolean;
    Puede_ser_flanqueado: boolean;
    Pierde_constitucion: boolean;
    Limite_inteligencia: number;
    Tesoro: string;
    Id_alineamiento: number;
    Rasgos: Rasgo[];
    /**
     * Las habilidades a las que el tipo cambia la característica (los muertos vivientes, el Carisma en Concentración;
     * Manual de monstruos, pág. 317). `[]` o sin el campo (una caché anterior a la versión 4): ninguna.
     */
    Habilidades_caracteristica?: TipoHabilidadCaracteristica[];
    /**
     * Cuántos DG añadidos dan +1 al VD al avanzar a un monstruo de este tipo por DG (*Manual de monstruos*, tabla 4-4,
     * pág. 293; API 1.33.0, caché `TiposCriatura` 6). `null` o sin el campo: sin dato.
     */
    Dg_por_vd_avance?: number | null;
    /** Los PG adicionales del tipo por su tamaño (el constructo, *Manual de monstruos*, pág. 315; API 1.33.0). `[]`: ninguno. */
    Pg_por_tamano?: TipoPgPorTamano[];
    Oficial: boolean;
}

/** Los PG adicionales de un tipo a un tamaño (`Pg_por_tamano`): el constructo Grande, 30. */
export interface TipoPgPorTamano {
    Id_tamano: number;
    Tamano: string;
    Pg: number;
}

/** Una habilidad a la que el tipo de criatura cambia la característica (`TipoHabilidadCaracteristica` del contrato). */
export interface TipoHabilidadCaracteristica {
    Id_habilidad: number;
    Habilidad: string;
    Id_caracteristica: number;
    Caracteristica: string;
}

/**
 * Un tipo de criatura leído de la API (`GET /tiposCriatura/<id>` y la respuesta del alta y la edición): el de la caché,
 * más el id del manual y la página (`im`, `pg`), que necesita «Modificar tipo de criatura».
 */
export interface TipoCriaturaEditable extends TipoCriatura {
    Id_manual: number;
    Pagina: number;
}

/** Cuerpo de `POST /tiposCriatura/add` y `PUT /tiposCriatura/<id>` (el mismo; hito 9 del roadmap de inserciones). */
export interface TipoCriaturaCuerpo {
    tipo: {
        nombre: string;
        descripcion: string;
        id_manual: number;
        pagina: number;
        id_tipo_dado: number;
        id_ataque: number;
        id_fortaleza: number;
        id_reflejos: number;
        id_voluntad: number;
        id_puntos_habilidad: number;
        come: boolean;
        respira: boolean;
        duerme: boolean;
        criticos: boolean;
        flanqueado: boolean;
        pierde_cons: boolean;
        limite_inteligencia: number;
        /** `null`: sin tesoro propio (la API guarda el texto de relleno). */
        tesoro: string | null;
        id_alineamiento: number;
        oficial: boolean;
    };
    rasgos: number[];
}
