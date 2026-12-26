import type { PersonajeAtaqueConArmaDto } from './personajes-api';

/**
 * Las armas naturales como dato (`docs/publica/endpoints/catalogos.md`, «Armas naturales como dato», 2026-11-06): las de
 * una raza, una edad de una raza por edades, una plantilla o un monstruo. Los textos de siempre (`Ataques_naturales`,
 * `Ataques`, `Ataque_completo`) se quedan como su descripción.
 */
export interface ArmaNatural {
    Id_arma_natural: number;
    /** El nombre del tipo («Garra»). */
    Arma_natural: string;
    Cantidad: number;
    /** Los dados, sin el bonificador de Fuerza («1d6»); `null` sin daño o cuando depende del tamaño. */
    Dano: string | null;
    Primaria: boolean;
    /** La frase hecha en la API: «2 garras 1d4», «Mordisco 1d6 (ataque secundario)». */
    Texto: string;
    /** Solo en las de un compañero (API 1.104.0): su crítico, y las aptitudes y dotes que se las cambian. Su mejora va ya en `Texto`. */
    Critico?: string | null;
    Origenes?: string[];
}

/**
 * Cómo se junta un arma natural de una plantilla con las de la criatura: `suma` (además de las suyas), `minimo` («si no lo
 * tenía»), `sustituye` (pierde todas las suyas) y `quita` (pierde las de ese tipo, `Cantidad` 0).
 */
export type ModoArmaNatural = 'suma' | 'minimo' | 'sustituye' | 'quita';
/** En qué forma la tiene: en todas, o solo en la animal o la híbrida (el licántropo). */
export type FormaArmaNatural = 'todas' | 'animal' | 'hibrida';

/** El daño de un arma natural en un tamaño (`plantilla_arma_natural_danos`). */
export interface ArmaNaturalDanoTamano {
    Id_tamano: number;
    Tamano: string;
    Dano: string;
}

export interface ArmaNaturalPlantilla extends ArmaNatural {
    Modo: ModoArmaNatural;
    Forma: FormaArmaNatural;
    /**
     * Su daño en cada tamaño, de menor a mayor, cuando no es el de la tabla estándar (el golpetazo del perdido, un paso
     * por debajo; API 1.29.0). Vacío si va por la tabla estándar.
     */
    Danos_por_tamano?: ArmaNaturalDanoTamano[];
}

/** La forma del personaje en que tiene un arma natural: la de siempre, o la que le da una plantilla (el licántropo). */
export type FormaArmaNaturalPersonaje = 'normal' | 'animal' | 'hibrida';

/**
 * Un arma natural de la ficha de un personaje (`armasNaturales` de `GET /personajes/{id}`, desde el 2026-11-07), ya
 * resuelta por la API: las de su raza, sus aptitudes y sus plantillas, un mismo tipo una vez en cada forma.
 */
export interface ArmaNaturalPersonaje extends ArmaNatural {
    Forma: FormaArmaNaturalPersonaje;
    /** Ataque de toque. */
    De_toque: boolean;
    /** Su ataque con todo sumado (API 1.103.0), atacando solo con sus armas naturales; ninguno en la forma animal o híbrida. */
    Ataques: PersonajeAtaqueConArmaDto[];
}

/** Un tipo del catálogo (`GET /armas-naturales`). */
export interface ArmaNaturalTipo {
    Id: number;
    Nombre: string;
    Nombre_plural: string;
    /** La que se propone por defecto (las alas y el coletazo, secundarias). */
    Primaria: boolean;
    Oficial: boolean;
}

/** Un arma natural en el cuerpo del alta o la edición de una raza, sus edades o una plantilla. */
export interface ArmaNaturalCreate {
    id_arma_natural: number;
    cantidad: number;
    dano: string | null;
    primaria: boolean;
    modo?: ModoArmaNatural;
    forma?: FormaArmaNatural;
    /** En una plantilla, su daño en cada tamaño (API 1.29.0); sin él, la API los quita. */
    danos_por_tamano?: { id_tamano: number; dano: string; }[];
}
