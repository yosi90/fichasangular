import { EquipoCuerpoComun, EquipoPropiedadArma, EquipoRef, TextoEquipo } from './equipo';
import { ManualReferencia } from './manual';

/** Derribo, desarmar (con su bonificador en `Valor`), apuntalar, arma especial de monje, sutileza… */
export interface ArmaPropiedad extends EquipoPropiedadArma {
    Valor: number | null;
}

export interface ArmaDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    Manual: ManualReferencia;
    /** Compuesto por la API («1d8», «1d8/1d6»); `null` si no tiene un dado (rayo, mordisco, red). */
    Dano: string | null;
    Dano_pequeno: string | null;
    Dano_mediano: string | null;
    Tipo_dano: EquipoRef;
    Tipo_arma: EquipoRef | null;
    /** Sin armas, ligera, a una mano, a dos manos; `null` donde no aplica. */
    Manejo: EquipoRef | null;
    A_distancia: boolean;
    Arrojadiza: boolean;
    /** No hace tirada de ataque (el explosionador de arena, un cono con salvación; caché `armas` 7, tanda 8w): no vale para
     * lo que pide atacar con ella (*Desarmar a distancia*). */
    Sin_tirada_de_ataque?: boolean;
    Doble: boolean;
    /** Pies de alcance (10; el látigo, 15). */
    Alcance: number | null;
    Municion: EquipoRef | null;
    /** `null`: su libro no le pone precio y no se compra. */
    Precio: number | null;
    Material: EquipoRef | null;
    Tamano: EquipoRef;
    Peso: number;
    /** Compuesto por la API, en minúscula («19-20/x2», «x3/x4»); `null` si no tiene crítico. */
    Critico: string | null;
    Critico_rango: number | null;
    Critico_multiplicador: number | null;
    Critico_multiplicador_2: number | null;
    Incremento_distancia: number;
    Indice_fuerza_coste: number | null;
    Propiedades: ArmaPropiedad[];
    Oficial: boolean;
    /**
     * Las armas que cuentan como esta para las competencias y los prerrequisitos (caché `armas` 4, tanda 8g: la katana y la
     * espada bastarda). Sin dato, ninguna.
     */
    Equivalentes?: EquipoRef[];
    /**
     * Su tipo alternativo: el tipo con el que también se puede usar, con la limitación que dice su descripción (la espada
     * bastarda y el hacha de guerra enana, «Marcial» a dos manos, MJ, págs. 118-119; las exóticas primitivas de *Escarcha
     * ardiente*, «Marcial» sin sus cualidades especiales, pág. 76; caché `armas` 5, tanda 8s). Sin dato, ninguno.
     */
    Tipo_arma_alternativo?: EquipoRef | null;
    /** Su grupo con una sola competencia para todas (las armas de fuego; caché `armas` 9). Sin dato, ninguno. */
    Grupo_competencia?: EquipoRef | null;
}

/** `POST /armas/add` y `PUT /armas/<id>` (el mismo cuerpo): `docs/publica/endpoints/catalogos.md`, «Armas». */
export interface ArmaCuerpo {
    arma: EquipoCuerpoComun & {
        id_tipo_dano: number;
        id_tipo_arma: number;
        /** Su tipo alternativo (`Tipo_arma_alternativo`; tanda 8u): `null`, ninguno. */
        id_tipo_arma_alternativo: number | null;
        id_manejo: number | null;
        a_distancia: boolean;
        arrojadiza: boolean;
        sin_tirada_de_ataque: boolean;
        doble: boolean;
        alcance: number | null;
        id_municion: number | null;
        dano_pequeno: string | null;
        dano_mediano: string | null;
        critico_rango: number | null;
        critico_multiplicador: number | null;
        critico_multiplicador_2: number | null;
        precio: number | null;
        /** `null`: sin material especial. */
        id_material: number | null;
        id_tamano: number;
        peso: number;
        incremento_distancia: number;
        indice_fuerza_coste: number | null;
    };
    propiedades: { id_propiedad: number; valor: number | null; }[];
    /**
     * Las armas que cuentan como esta y esta como ellas (`armas_equivalentes`; tanda 8g, en el formulario desde la 8h: la
     * katana y la espada bastarda). Sin el campo, la edición conserva las que tenía.
     */
    equivalentes?: number[];
}
