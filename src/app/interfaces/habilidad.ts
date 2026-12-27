export interface HabilidadExtraRef {
    Id_extra: number;
    Extra: string;
    Descripcion: string;
}

/** Una sinergia entre habilidades (MJ tabla 4-5; `HabilidadSinergia` de `GET /habilidades`). */
export interface ReglaSinergia {
    Id_habilidad_origen: number;
    Habilidad_origen: string;
    /** -1 si la regla va por la habilidad; si no, el extra que la identifica en cualquier hueco de su familia. */
    Id_extra_origen: number;
    Id_habilidad_destino: number;
    Habilidad_destino: string;
    Id_extra_destino: number;
    /** Con una habilidad personalizada en ese lado (Autohipnosis), su id; si no, 0. El de la del catálogo va entonces a 0. */
    Id_custom_origen?: number;
    Id_custom_destino?: number;
    Rangos_minimos: number;
    Bonificador: number;
    /** `null`: cuenta siempre; con texto, solo en esas pruebas (se enseña y no se suma). */
    Condicion: string | null;
}

/** Las velocidades que hacen de clase una habilidad (`Velocidad` de `GET /habilidades`). */
export type VelocidadDeHabilidad = 'nadar' | 'trepar';

export interface HabilidadBasicaDetalle {
    Id_habilidad: number;
    Nombre: string;
    Id_caracteristica: number;
    Caracteristica: string;
    Descripcion: string;
    Soporta_extra: boolean;
    Entrenada: boolean;
    Extras: HabilidadExtraRef[];
    /** Cuántas veces sufre el penalizador de armadura (MJ tabla 4-2): 0, 1 o 2 (Nadar). */
    Penalizador_armadura?: number;
    /** Suma a sus pruebas el modificador de tamaño a Esconderse (`Modificador_esconderse` del tamaño): Esconderse. */
    Modificador_tamano?: boolean;
    /**
     * La velocidad que la hace siempre de clase y le da su bonificador racial (`Bonificador_velocidad`) si la criatura la
     * tiene (MM pág. 308: la nadadora, Nadar +8; la trepadora, Trepar +8); `null` en las demás.
     */
    Velocidad?: VelocidadDeHabilidad | null;
    Bonificador_velocidad?: number;
    /** Las sinergias que da esta habilidad (MJ tabla 4-5). */
    Sinergias?: ReglaSinergia[];
}

export interface HabilidadBonoVario {
    valor: number;
    origen: string;
    /** Un bonificador de la raza o de uno de sus rasgos: no se apilan entre sí (`sinApilarRaciales`). */
    racial?: 'raza' | 'rasgo';
    /**
     * La habilidad con su especialidad a la que va («Saber (psiónica)»), si a la ficha no le queda hueco en su familia: se
     * enseña con ella y no se suma a la habilidad en la que está apuntado.
     */
    sin_hueco?: string;
}

export interface HabilidadCustomCreateRequest {
    nombre: string;
    id_caracteristica: number;
}

export type HabilidadCustomUpdateRequest = Partial<HabilidadCustomCreateRequest>;

export interface HabilidadCustomMutationApiResponse {
    message?: string;
    idHabilidad?: number;
    id_habilidad?: number;
    habilidad?: HabilidadBasicaDetalle;
}

export interface HabilidadCustomMutationResponse {
    message: string;
    idHabilidad: number;
    habilidad: HabilidadBasicaDetalle;
}
