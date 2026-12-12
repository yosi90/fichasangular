import { Dote } from './dote';

export interface DoteCreateDoteDto {
    nombre: string;
    beneficio: string;
    descripcion: string;
    normal: string;
    especial: string;
    id_manual: number;
    pagina: number;
    id_tipo: number;
    id_tipo2: number;
    oficial: boolean;
    repetible: boolean;
    repetible_distinto_extra: boolean;
    repetible_comb: boolean;
    comp_arma: boolean;
    extra_arma: boolean;
    extra_armadura_armaduras: boolean;
    extra_armadura_escudos: boolean;
    extra_escuela: boolean;
    extra_habilidad: boolean;
    /** Los extras de las dotes de monstruo (catalogos.md): se eligen entre lo que tiene la criatura, sin lista. */
    extra_arma_natural?: boolean;
    extra_ataque_especial?: boolean;
    extra_sortilega?: boolean;
    [key: string]: any;
}

export interface DoteCreateExtrasDisponiblesDto {
    armas: number[];
    armaduras: number[];
    escuelas: number[];
    habilidades: number[];
    [key: string]: any;
}

export interface DoteHabilidadOtorgadaDto {
    id_habilidad: number;
    id_extra?: number;
    rangos: number;
    custom?: boolean;
    [key: string]: any;
}

export interface DoteHabilidadesOtorgadasDto {
    base?: DoteHabilidadOtorgadaDto[];
    custom?: DoteHabilidadOtorgadaDto[];
}

export type DoteHabilidadesOtorgadasPayload = DoteHabilidadOtorgadaDto[] | DoteHabilidadesOtorgadasDto;

export interface DoteGradoEspecialDto {
    id_especial: number;
    cantidad: number;
}

export interface DoteCreateRequest {
    dote: DoteCreateDoteDto;
    /** Los números por clave y, desde la tanda 8a de las reglas épicas, `reduccion_dano` (texto o `null`) y `rd_se_apila`. */
    modificadores?: Record<string, number | string | boolean | null>;
    habilidades_otorgadas?: DoteHabilidadesOtorgadasPayload;
    /** Los grados que suma a un especial que se suma entre clases (tanda 8a). Sin la clave, la edición conserva los guardados. */
    grados_especial?: DoteGradoEspecialDto[];
    extras_disponibles?: DoteCreateExtrasDisponiblesDto;
    prerrequisitos?: Record<string, Array<Record<string, any>>>;
    [key: string]: any;
}

/** La respuesta del alta (201) y de la edición (200): `dote` es la entrada ya guardada, como su `GET`. */
export interface DoteCreateApiResponse {
    message: string;
    idDote: number;
    dote: unknown;
}

export interface DoteCreateResponse {
    message: string;
    idDote: number;
    dote: Dote;
}
