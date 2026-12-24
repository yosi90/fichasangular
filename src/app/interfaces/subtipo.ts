import { Alineamiento } from "./alineamiento";
import { EfectoEnergia } from "./resistencia-energia";
import { Comodin } from "./comodin";
import { Movimientos } from "./movimientos";
import { Conjuro } from "./conjuro";
import { DoteContextual } from "./dote-contextual";
import { Rasgo } from "./rasgo";
import { ManualReferencia } from "./manual";

export interface SubtipoRef {
    Id: number;
    Nombre: string;
}

export interface SubtipoCaracteristicas {
    Fuerza: number;
    Destreza: number;
    Constitucion: number;
    Inteligencia: number;
    Sabiduria: number;
    Carisma: number;
}

export interface SubtipoHabilidadBase {
    Id_habilidad: number;
    Habilidad: string;
    Id_caracteristica: number;
    Caracteristica: string;
    Descripcion: string;
    Soporta_extra: boolean;
    Entrenada: boolean;
    Id_extra: number;
    Extra: string;
    /** «elegir» si el extra está por escoger, «cualquiera» si vale cualquiera. */
    Extra_comodin?: Comodin | null;
    Cantidad: number;
    Varios: string;
}

export interface SubtipoHabilidadCustom {
    Id_habilidad: number;
    Habilidad: string;
    Id_caracteristica: number;
    Caracteristica: string;
    Cantidad: number;
}

export interface SubtipoHabilidades {
    Base: SubtipoHabilidadBase[];
    Custom: SubtipoHabilidadCustom[];
}

export interface SubtipoSortilega {
    Conjuro: Conjuro;
    Nivel_lanzador: number;
    Usos_diarios: string;
}

export interface SubtipoResumen {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Manual: ManualReferencia;
    Heredada: boolean;
    Oficial: boolean;
    /** El ajuste de nivel del subtipo (el NEP de la creación lo suma); 0 si la caché aún no lo trae. */
    Ajuste_nivel?: number;
    /**
     * El subtipo que gana una criatura cuando una plantilla le cambia el tipo (el agrandado, MM1, págs. 291 y 311): la
     * creación lo añade. Desde el 2026-11-13 (caché `Subtipos` 4).
     */
    Al_cambiar_tipo?: boolean;
    /**
     * La criatura conserva la Constitución aunque su tipo no la tenga (el constructo viviente del forjado, *Escenario de
     * campaña de Eberron*, pág. 17): la creación no se la quita. Desde el 2026-11-13 (caché `Subtipos` 5).
     */
    Conserva_constitucion?: boolean;
    /**
     * El tipo que lo incluye (`null`: ninguno): una criatura de ese tipo no lo tiene y cumple lo que lo pide (la sangre
     * dracónica y el tipo dragón, *Races of the Dragon*, pág. 4). Desde el 2026-12-02 (caché `Subtipos` 6).
     */
    Incluido_en_tipo?: SubtipoRef | null;
    /**
     * El estado incorporal (MM, págs. 306 y 312; desde el 2026-12-02, caché `Subtipos` 6): sin Fuerza (la Destreza va al
     * ataque y a la presa), sin armadura natural y un desvío igual a su modificador de Carisma con este mínimo (`null`: no
     * da desvío).
     */
    Pierde_fuerza?: boolean;
    Pierde_armadura_natural?: boolean;
    Desvio_carisma_minimo?: number | null;
    /**
     * Los rasgos de su tipo que no tiene la criatura con el subtipo (el constructo viviente del forjado, *Escenario de
     * campaña de Eberron*, pág. 17): la creación los quita del tipo, como los de sus plantillas. Desde el 2026-12-04
     * (caché `Subtipos` 7); `[]` en casi todos.
     */
    Rasgos_tipo_quitados?: SubtipoRef[];
    /**
     * Lo tiene toda criatura con reserva de esencia (el incarnum, *Magic of Incarnum*, pág. 169): la ficha lo añade con
     * reserva mayor que 0 (caché `Subtipos` 8, API 1.30.0).
     */
    Por_reserva_esencia?: boolean;
    /**
     * Lo tiene quien es psiónico (*Manual de psiónica expandido*, pág. 183): con un nivel de una clase psiónica o reserva de
     * puntos de poder. La ficha lo añade (caché `Subtipos` 10, API 1.83.0).
     */
    Por_ser_psionico?: boolean;
    /**
     * Las energías a las que hace vulnerable (+50 % del daño) e inmune, de sus rasgos (el frío: vulnerable al fuego e
     * inmune al frío; *Manual de monstruos*, pág. 312). Caché `subtipos` 9 (tanda 8z); sin el campo, ninguna.
     */
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
}

export interface SubtipoReferenciaCorta {
    Id: number;
    Nombre: string;
    Descripcion: string;
}

export interface SubtipoDetalle {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Manual: ManualReferencia;
    Heredada: boolean;
    Oficial: boolean;
    Modificadores_caracteristicas: SubtipoCaracteristicas;
    Minimos_caracteristicas: SubtipoCaracteristicas;
    Ajuste_nivel: number;
    /** Lo gana una criatura cuando una plantilla le cambia el tipo (el agrandado). */
    Al_cambiar_tipo?: boolean;
    /** La criatura conserva la Constitución aunque su tipo no la tenga (el constructo viviente). */
    Conserva_constitucion?: boolean;
    /** El tipo que lo incluye (`null`: ninguno), como en `SubtipoResumen`. */
    Incluido_en_tipo?: SubtipoRef | null;
    /** El estado incorporal, como en `SubtipoResumen`. */
    Pierde_fuerza?: boolean;
    Pierde_armadura_natural?: boolean;
    Desvio_carisma_minimo?: number | null;
    Presa: number;
    Fortaleza: number;
    Reflejos: number;
    Voluntad: number;
    Iniciativa: number;
    Ataque_base: number;
    Ca: string;
    Rd: string;
    Rc: string;
    Re: string;
    Cd: string;
    Tesoro: string;
    Movimientos: Movimientos;
    Maniobrabilidad: Record<string, any>;
    Alineamiento: Alineamiento;
    Idiomas: {
        Id: number;
        Nombre: string;
        Descripcion: string;
        Secreto: boolean;
        Oficial: boolean;
    }[];
    Dotes: DoteContextual[];
    Habilidades: SubtipoHabilidades;
    Sortilegas: SubtipoSortilega[];
    Rasgos: Rasgo[];
    /** Los rasgos de su tipo que no tiene la criatura con el subtipo, como en `SubtipoResumen`. */
    Rasgos_tipo_quitados?: SubtipoRef[];
    /** Si lo tiene toda criatura con reserva de esencia, como en `SubtipoResumen`. */
    Por_reserva_esencia?: boolean;
    /** Si lo tiene quien es psiónico, como en `SubtipoResumen`. */
    Por_ser_psionico?: boolean;
    /** Las vulnerabilidades e inmunidades a la energía de sus rasgos, como en `SubtipoResumen` (tanda 8z). */
    Vulnerabilidades_energia?: EfectoEnergia[];
    Inmunidades_energia?: EfectoEnergia[];
    Plantillas: SubtipoReferenciaCorta[];
}

/** Cuerpo de `POST /subtipos/add` y `PUT /subtipos/<id>` (el mismo; hito 9 del roadmap de inserciones). */
export interface SubtipoCuerpo {
    subtipo: {
        nombre: string;
        descripcion: string;
        id_manual: number;
        pagina: number;
        heredada: boolean;
        /** Opcional en el contrato: sin él, la edición conserva el que tiene. */
        al_cambiar_tipo?: boolean;
        /** Opcional, igual: sin él, la edición conserva el que tiene. */
        conserva_constitucion?: boolean;
        /** Opcional, igual: el tipo que lo incluye (`null`: ninguno). */
        id_tipo_que_lo_incluye?: number | null;
        /** Opcionales, igual: el estado incorporal (el desvío, `null`: no lo da). */
        pierde_fuerza?: boolean;
        pierde_armadura_natural?: boolean;
        desvio_carisma_minimo?: number | null;
        fuerza: number;
        destreza: number;
        constitucion: number;
        inteligencia: number;
        sabiduria: number;
        carisma: number;
        min_fuerza: number;
        min_destreza: number;
        min_constitucion: number;
        min_inteligencia: number;
        min_sabiduria: number;
        min_carisma: number;
        ajuste_nivel: number;
        presa: number;
        fortaleza: number;
        reflejos: number;
        voluntad: number;
        iniciativa: number;
        ataque_base: number;
        /** Los textos que no modifican nada van `null` (la API guarda el texto de relleno). */
        ca: string | null;
        rd: string | null;
        rc: string | null;
        re: string | null;
        cd: string | null;
        tesoro: string | null;
        correr: number;
        nadar: number;
        volar: number;
        trepar: number;
        excavar: number;
        /** `null`: no vuela. */
        id_maniobrabilidad: number | null;
        id_alineamiento: number;
        oficial: boolean;
    };
    idiomas: number[];
    rasgos: number[];
    plantillas: number[];
    dotes: { id_dote: number; id_extra: number; }[];
    habilidades: { id_habilidad: number; id_extra: number; cantidad: number; varios: string | null; }[];
    /** Las habilidades personalizadas (`habilidades_custom`) con su bono. */
    habilidades_custom: { id_habilidad: number; cantidad: number; }[];
    sortilegas: { id_conjuro: number; nivel_lanzador: number; usos_diarios: string | null; }[];
    /** Opcional en el contrato: los rasgos de su tipo que no tiene la criatura con el subtipo (sin él, se conservan). */
    rasgos_tipo_quitados?: number[];
}
