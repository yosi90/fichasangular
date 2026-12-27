import { DisciplinaConjuros } from "./disciplina-conjuros";
import { EscuelaConjuros } from "./escuela-conjuros";
import { Clave_valor, Id_nombre } from "./genericas";

/** Una lista común de conjuros («Corrupto», «Santificado»…) y las actitudes que veta (`Listas_comunes` del conjuro). */
export interface ListaComunConjuro {
    Id: number;
    Nombre: string;
    Actitudes_prohibidas: Id_nombre[];
    /** La frase de la API, tal cual: «Santificado (no para un personaje maligno)» (caché `conjuros` 8, tanda 10). */
    Frase: string;
}

/** Una alternativa de lo que pide un componente al lanzador: su raza, su tipo y su subtipo (`null`, no lo pide). */
export interface RequisitoLanzadorConjuro {
    Id_raza: number | null;
    Raza: string | null;
    Id_tipo: number | null;
    Tipo: string | null;
    Id_subtipo: number | null;
    Subtipo: string | null;
}

/** Una parte de la CD de un conjuro épico: lo que suma (`Cambio`) o por cuánto multiplica (`Multiplica`) cada vez. */
export interface ParteConjuroEpico {
    Simiente: string | null;
    Factor: string | null;
    /** Lo que no sale de ningún factor, o lo que distingue a una simiente puesta dos veces. */
    Texto: string | null;
    Veces: number;
    Cambio: number | null;
    Multiplica: number | null;
}

/** Cuántos lanzadores más hacen falta y el espacio que pone cada uno (`Nivel: null`, uno épico). */
export interface RitualConjuroEpico {
    Espacios: { Lanzadores: number; Nivel: number | null; }[];
}

/** Lo propio de un conjuro épico (`Epico`; caché `conjuros` 13). */
export interface ConjuroEpico {
    /** La de la prueba de Conocimiento de conjuros con la que se lanza. */
    Cd: number;
    Desarrollo: { Po: number; Dias: number; Px: number; };
    /** Los d6 de daño a quien lo lanza. */
    Retroceso_d6: number;
    Ritual: RitualConjuroEpico | null;
    Solo_divino: boolean;
    Partes: ParteConjuroEpico[];
}

export interface Conjuro {
    Id: number;
    Nombre: string;
    Descripcion: string;
    Tiempo_lanzamiento: string;
    Alcance: string;
    Escuela: EscuelaConjuros;
    Disciplina: DisciplinaConjuros;
    Manual: string;
    Objetivo: string;
    Efecto: string;
    Area: string;
    Arcano: boolean;
    Divino: boolean;
    Psionico: boolean;
    Duracion: string;
    Tipo_salvacion: string;
    Resistencia_conjuros: boolean;
    Resistencia_poderes: boolean;
    Descripcion_componentes: string;
    Permanente: boolean;
    Puntos_poder: number;
    Descripcion_aumentos: string;
    Descriptores: Id_nombre[];
    Nivel_clase: {
        "Id_clase": number;
        "Clase": string;
        "Nivel": number;
        "Espontaneo": boolean;
        /**
         * Las aptitudes de esa clase con las que es espontáneo (caché `conjuros` 9, tanda 11: *Curar heridas leves* en el
         * clérigo que canaliza energía positiva), con su `Frase`; sin el campo, ninguna.
         */
        "Espontaneo_con"?: ConjuroEspontaneoCon[];
    }[];
    Nivel_dominio: {
        "Id_dominio": number;
        "Dominio": string;
        "Nivel": number;
        "Espontaneo": boolean;
    }[];
    Nivel_disciplinas: {
        "Id_disciplina": number;
        "Disciplina": string;
        "Nivel": number;
        "Espontaneo": boolean;
    }[];
    Componentes: {
        Componente: string;
        Id_componente: number;
        /**
         * Lo que pide el componente al lanzador (C17 del lote 1 de los manuales: el cambiante, el drow, el arconte, el
         * celestial): cada fila es una alternativa y lo que no es `null` en ella se cumple a la vez. Vacía, nada.
         */
        Requisitos_lanzador?: RequisitoLanzadorConjuro[];
        /** La frase de la API de quién lo puede elegir, tal cual: «un lanzador de raza Drow o…»; `null` si no pide nada. */
        Frase_lanzador?: string | null;
    }[];
    /** Sus listas comunes con las actitudes que vetan (C14: los santificados no son para personajes malignos). */
    Listas_comunes?: ListaComunConjuro[];
    /**
     * A qué niveles está en alguna lista y con qué nivel de lanzador como poco (caché `conjuros` 10): lo que pide un objeto
     * con él (una varita, un pergamino). Vacía, no está en ninguna.
     */
    Niveles_lanzador_minimos?: NivelLanzadorMinimo[];
    /** Para qué objetos de los que piden algo a su conjuro vale (`Generico_conjuro.Exige`; caché `conjuros` 11): `pocion`, `tatuaje`. */
    Vale_para?: string[];
    /** Po del componente material caro (`null` si no tiene): lo suma el pergamino del que se copia al libro. */
    Coste_material?: number | null;
    /** PX que cuesta lanzarlo (`null` si no cuesta): el pergamino suma 5 po por PX. */
    Coste_px?: number | null;
    /** Lo propio de un conjuro épico; `null` en los demás. */
    Epico?: ConjuroEpico | null;
    Oficial: boolean;
}

export interface NivelLanzadorMinimo {
    Nivel: number;
    Nivel_lanzador: number;
}

/** Una aptitud (con su extra) con la que un conjuro es espontáneo en una clase (`Nivel_clase[].Espontaneo_con`). */
export interface ConjuroEspontaneoCon {
    Especial: { Id: number; Nombre: string; };
    Extra: { Id: number; Nombre: string; } | null;
    Frase: string;
}
