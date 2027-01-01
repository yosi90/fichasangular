import { ManualCitado } from './manual';

/*
 * El modelo de objetos, equipo y armas (familia 1 de la importación de manuales). Contrato:
 * `docs/publica/endpoints/catalogos.md` («Equipo») y la guía `docs/publica/OBJETOS_FRONT.md`.
 */

/** Una referencia `{ Id, Nombre }` de los catálogos del equipo. */
export interface EquipoRef {
    Id: number;
    Nombre: string;
}

/** Un tipo de daño, con si es una energía (`tipos_daños.energia`; Q5 de las correcciones del máster a la 8h). */
export interface EquipoTipoDano extends EquipoRef {
    Energia: boolean;
}

/** De dónde sale la descripción: escrita por nosotros (`propia`, un resumen) o el texto del SRD traducido. */
export type OrigenDescripcion = 'propia' | 'srd';

/** El manual de una entrada del equipo: como `ManualReferencia`, con la página que puede faltar. */
export type ManualDeEquipo = ManualCitado;

/** Los campos de texto que comparten armas, armaduras, munición, materiales, aptitudes, objetos y conjuntos. */
export interface TextoEquipo {
    Descripcion: string;
    Origen_descripcion: OrigenDescripcion;
    Nombre_original: string | null;
    Traducido: boolean;
    /** `null` en los materiales y munición que no dicen su manual. */
    /** La página es `null` si el libro no la dice (algunos materiales de los scripts): «Modificar» la devuelve igual. */
    Manual: ManualDeEquipo | null;
}

export interface EquipoPropiedadArma extends EquipoRef {
    Descripcion: string;
}

export interface EquipoTipoObjeto extends EquipoRef {
    Categoria: CategoriaObjeto;
}

export type CategoriaObjeto = 'mundano' | 'magico' | 'psionico';

export interface EquipoRanura extends EquipoRef {
    Maximo: number;
}

/**
 * Qué cifra de la ficha es un objetivo de los modificadores (`Cifra_ficha`, de `objetivos_modificador.cifra_ficha`): a la
 * que suman la ficha y la creación un bonificador de siempre (`null` los demás).
 */
export type CifraFichaObjetivo = 'ca' | 'salvaciones' | 'fortaleza' | 'reflejos' | 'voluntad' | 'nivel_lanzador' | 'pruebas_caracteristica'
    | 'iniciativa' | 'presa' | 'ataque' | 'dano' | 'caracteristica' | 'habilidad' | 'velocidad' | 'reduccion_dano' | 'resistencia_conjuros'
    | 'resistencia_energia' | 'puntos_golpe';

/** Qué cifra de la ficha es un tipo de bonificador (`Campo_ficha`): la armadura y el escudo puestos, la armadura natural,
 * el desvío y los varios. */
export type CampoFichaBonificador = 'armadura' | 'escudo' | 'armadura_natural' | 'desvio' | 'varios';

/**
 * Un tipo de bonificador, en la única forma del contrato (`Tipos_bonificador` de `GET /equipo/catalogos`, el
 * `Tipo_bonificador` de un modificador de un objeto o una aptitud y el de un bonificador de un rasgo): si se apila con los
 * del mismo tipo, si cuenta en la CA de toque y en la desprevenida (Manual del jugador, pág. 136) y qué cifra de la ficha
 * es (`null` los demás).
 */
export interface EquipoTipoBonificador extends EquipoRef {
    Apila: boolean;
    Cuenta_toque: boolean;
    Cuenta_desprevenido: boolean;
    Campo_ficha: CampoFichaBonificador | null;
}

export interface EquipoDanoPorTamano {
    Dano_mediano: string;
    Danos: { Id_tamano: number; Tamano: string; Dano: string | null; }[];
}

export interface EquipoRiquezaNivel {
    Nivel: number;
    /** La riqueza de un PJ de ese nivel (Guía del DM, tabla 5-1). */
    Po: number;
    /** El valor del equipo de un PNJ de ese nivel (Guía del DM, tabla 4-23); `null` si la tabla no lo da. */
    Po_pnj: number | null;
}

export interface EquipoOroInicialClase {
    Clase: EquipoRef;
    /** «6d4». */
    Dados: string;
    Multiplicador: number;
    Maximo: number;
}

/** Las piezas a las que se aplica el coste de un material. */
export type PiezaMaterial = 'arma' | 'municion' | 'armadura' | 'escudo';

/**
 * A qué se aplica cada coste de un material (`MaterialDetalle.Costes`): sus piezas y el manejo o el peso que pide. Una
 * pieza usa el coste de la primera que tenga el material, de la más concreta a la más general.
 */
export interface AplicacionMaterial extends EquipoRef {
    Piezas: PiezaMaterial[];
    Manejo: EquipoRef | null;
    Peso_armadura: EquipoRef | null;
}

/** `GET /equipo/catalogos`: los catálogos pequeños del equipo (caché de la RTDB `EquipoCatalogos`). */
/**
 * Un objetivo de los modificadores (Ataque, CA, Salvaciones…). `Lista_del_rasgo`: en un rasgo racial, la lista propia
 * donde va (sus salvaciones, características o habilidades), así que no vale como bonificador condicional; `null` los demás.
 * `De_siempre_en_el_rasgo`: en un rasgo racial, un bonificador a este objetivo puede ir sin condición (cuenta siempre y se
 * suma con su tipo): la CA, la iniciativa, la presa, el ataque, las pruebas de característica y habilidades y el nivel de lanzador. Las tres marcas salen de
 * las columnas de `objetivos_modificador`.
 */
export interface EquipoObjetivoModificador extends EquipoRef {
    Cifra_ficha: CifraFichaObjetivo | null;
    Lista_del_rasgo: 'salvaciones' | 'caracteristicas' | 'habilidades' | null;
    De_siempre_en_el_rasgo: boolean;
    /** Si en un rasgo pide una característica (las pruebas de característica y habilidades). */
    Caracteristica_en_el_rasgo: boolean;
    /** Los tipos de bonificador que no valen con este objetivo, en ningún modificador (la «Mejora» a la CA). */
    Tipos_no_validos: EquipoRef[];
}

export interface EquipoCatalogos {
    Manejos_armas: EquipoRef[];
    Propiedades_armas: EquipoPropiedadArma[];
    Tipos_dano: EquipoTipoDano[];
    Tipos_arma: EquipoRef[];
    Pesos_armadura: EquipoRef[];
    Tipos_escudo: EquipoRef[];
    Tipos_objeto: EquipoTipoObjeto[];
    Ranuras: EquipoRanura[];
    Intensidades_aura: EquipoRef[];
    Tipos_activacion: EquipoRef[];
    Tipos_accion: EquipoRef[];
    Tipos_bonificador: EquipoTipoBonificador[];
    Objetivos_modificador: EquipoObjetivoModificador[];
    Empunaduras: EquipoRef[];
    Aplicaciones_material: AplicacionMaterial[];
    Danos_por_tamano: EquipoDanoPorTamano[];
    Riqueza_por_nivel: EquipoRiquezaNivel[];
    Oro_inicial_por_clase: EquipoOroInicialClase[];
}

/** Un modificador de un objeto o de una aptitud especial (capa de resistencia +1: salvaciones, resistencia, +1). */
export interface ModificadorEstructurado {
    Objetivo: EquipoRef | null;
    Tipo_bonificador: EquipoTipoBonificador | null;
    Valor: number;
    Caracteristica: EquipoRef | null;
    Habilidad: EquipoRef | null;
    /** Solo en esa especialidad de la habilidad (Saber (geografía)); sin ella, en toda la familia. */
    Extra?: EquipoRef | null;
    /** Una habilidad personalizada, en vez de `Habilidad` (Conocimiento de psiónica). */
    Habilidad_custom?: EquipoRef | null;
    Tipo_dano: EquipoRef | null;
    /** Lo que supera una reducción del daño («mágica»; «-», nada); `null`, no es una reducción del daño. */
    Supera?: string | null;
    /** Lo condicional: se enseña y no se suma. */
    Condicion: string | null;
    /** Lo da para siempre al consumir el objeto (un tomo), no mientras lo lleva puesto. */
    Al_consumir?: boolean;
}

export interface EquipoAura {
    Intensidad: EquipoRef | null;
    Escuelas: EquipoRef[];
}

export interface MaterialCoste {
    Aplicacion: EquipoRef;
    Coste: number | null;
    Coste_por_libra: number | null;
    Multiplicador_precio: number | null;
    Coste_encantar: number | null;
}

/** Lo que una mejora o un material cambia en las cifras de la armadura (0, nada). */
export interface CambiosArmadura {
    Penalizador: number;
    Destreza_maxima: number;
    Fallo_arcano: number;
    /** Categorías de más («una más pesada», 1). */
    Categoria_peso: number;
}

/** Lo que un material cambia según a qué se aplica, además de sus `Efectos` (el oro, una categoría más pesada). */
export interface MaterialCambio extends CambiosArmadura {
    Aplicacion: EquipoRef;
    Multiplica_fallo_arcano: number;
    Multiplica_peso: number;
    /** Libras de más, en una pieza de tamaño Mediano. */
    Peso: number;
}

/** Lo que un material da a quien lleva o empuña la pieza, según a qué se aplica (la armadura ligera, el escudo…). */
export interface MaterialModificador extends ModificadorEstructurado {
    Aplicacion: EquipoRef;
}

export interface MaterialDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    Dureza: number | null;
    Pg_por_pulgada: number | null;
    Cuenta_como_gran_calidad: boolean;
    Supera_rd: boolean;
    Efectos: {
        Peso_multiplicador: number | null;
        Bon_des_mas: number | null;
        Penalizador_menos: number | null;
        Fallo_arcano_menos: number | null;
        Categoria_mas_ligera: boolean;
        Dano_mod: number | null;
    };
    Costes: MaterialCoste[];
    Modificadores: MaterialModificador[];
    Cambios: MaterialCambio[];
    Oficial: boolean;
}

export interface MunicionDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    /** El precio y el peso son de un lote de `Cantidad_por_precio` piezas (20 flechas: 1 po y 3 lb). */
    Precio: number | null;
    /** `null` si el libro no lo dice: una pieza. */
    Cantidad_por_precio: number | null;
    Peso: number | null;
    Armas: EquipoRef[];
    Oficial: boolean;
}

export interface EncantamientoAplicaA {
    Arma_cuerpo_a_cuerpo: boolean;
    Arma_a_distancia: boolean;
    Municion: boolean;
    Armadura: boolean;
    Escudo: boolean;
}

/** Una mejora que se pone a un objeto: a cuáles, con qué conjuros vale y lo que suma al suyo. */
export interface MejoraDeObjeto {
    Tipos_objeto: EquipoRef[];
    Objetos: EquipoRef[];
    /** Con una fila entera basta (escuela, descriptor y conjuro a la vez); vacía, no depende del conjuro. */
    Conjuros: { Escuela: EquipoRef | null; Descriptor: EquipoRef | null; Conjuro: EquipoRef | null; }[];
    Suma_cd: number;
    /** Con `Suma_cd`, solo si el conjuro no permite salvación. */
    Suma_nivel_lanzador: number;
    /** No se junta con otra que también lo sea: una sola gema por varita. */
    Unica: boolean;
}

/** Una aptitud especial de armas, armaduras, escudos y munición, o una mejora de un objeto (`GET /encantamientos`). */
export interface EncantamientoDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    /** Bonificador equivalente; 0 si tiene precio fijo. */
    Modificador: number;
    /** Precio fijo en po. */
    Coste: number;
    Aplica_a: EncantamientoAplicaA;
    Tipos_dano_requeridos: EquipoRef[];
    Nivel_lanzador: number | null;
    Aura: EquipoAura;
    Requisitos: {
        Dotes: EquipoRef[];
        /** `Opcional` 0 es obligatorio; los alternativos llevan el mismo número de grupo (basta con uno). */
        Conjuros: (EquipoRef & { Opcional: number; })[];
    };
    /** Las aptitudes que pide antes (la sinergia): con llevar una en la misma pieza basta. */
    Aptitudes_previas: EquipoRef[];
    /** De las reglas épicas: se compra desde el nivel efectivo 21. */
    Epica: boolean;
    /** Una mejora que no es mágica (la quilla, las púas): no pide un +1 ni hace mágica la pieza. */
    Mundana: boolean;
    /** Solo en una pieza de gran calidad: la compra se la pone (la espada nodal). */
    Exige_gran_calidad: boolean;
    /** Las libras de más, en una pieza de tamaño Mediano. */
    Peso: number;
    /** Lo que suma a las cifras de la armadura (los contrapesos estabilizadores). */
    Cambia_armadura: CambiosArmadura;
    /** Las que se ponen a un objeto (las gemas de una varita); `null` en las de armas y armaduras. */
    Mejora_de_objeto: MejoraDeObjeto | null;
    Es_plantilla: boolean;
    Danos: { Dados: string; Tipo_dano: EquipoRef | null; Condicion: string | null; }[];
    Modificadores: ModificadorEstructurado[];
    Oficial: boolean;
}

export interface GenericoConjuro {
    Precio_por_nivel: number;
    Nivel_maximo: number | null;
    Usos_componente_caro: number | null;
    /** Lo que pide a su conjuro (`Vale_para` del conjuro): `pocion`, `tatuaje` o nada (API 1.100.0). */
    Exige: string | null;
}

/** Una aptitud especial de un arma o armadura mágica específica (`Cabeza` 2: la segunda cabeza de un arma doble). */
export interface EncantamientoDeObjeto extends EquipoRef {
    Descripcion: string;
    Modificador: number;
    Coste: number;
    Cabeza: number;
    Oficial: boolean;
}

export interface ObjetoDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    Tipo: EquipoTipoObjeto | null;
    Precio: number | null;
    Nivel_objeto: number | null;
    Peso: number | null;
    Ranura: EquipoRef | null;
    Nivel_lanzador: number | null;
    /** Si es mágico o psiónico de verdad, también en una categoría corriente (API 1.120.0). */
    Magico: boolean;
    Aura: EquipoAura;
    Activaciones: (EquipoRef & { Accion: EquipoRef | null; })[];
    Cargas: number | null;
    /** Si sus cargas se recuperan cada día: entonces no se compra gastado (Guía del DM, pág. 199). */
    Cargas_se_recuperan: boolean;
    Usos_por_dia: number | null;
    Maldito: boolean;
    Inteligente: boolean;
    Reliquia: boolean;
    Requisitos_uso: string | null;
    Creacion: {
        Coste_po: number | null;
        Coste_px: number | null;
        Dias: number | null;
        Requisitos: { Dotes: EquipoRef[]; Conjuros: (EquipoRef & { Opcional: number; })[]; };
        Otros_requisitos: string | null;
    };
    Conjuros: (EquipoRef & { Nivel_lanzador: number | null; Cargas_por_uso: number | null; Usos_por_dia: number | null; })[];
    Modificadores: ModificadorEstructurado[];
    Conjunto: EquipoRef | null;
    /** Las monturas: el monstruo enlazado. */
    Monstruo: EquipoRef | null;
    /** Las armas y armaduras mágicas específicas (tipos 30 y 31): su base, mejora, material y aptitudes; `null` en los demás. */
    Arma_base: EquipoRef | null;
    Armadura_base: EquipoRef | null;
    Bonificador_mejora: number | null;
    /** El de la segunda cabeza de un arma doble. */
    Bonificador_mejora_2: number | null;
    Material: EquipoRef | null;
    Encantamientos: EncantamientoDeObjeto[];
    /** Pociones, pergaminos, varitas…: el genérico de un conjuro, con su fórmula. */
    Generico_conjuro: GenericoConjuro | null;
    /** Sus tablas de tirada (la Baraja de múltiples cosas, la Bolsa de trucos…), en su orden; vacía si no tiene. */
    Tablas_tirada: TablaTirada[];
    Oficial: boolean;
}

/** `mazo`: se saca uno de los resultados que quedan; `dado`: se tiran `Dados` d `Caras` y sale el del rango. */
export type TipoTablaTirada = 'mazo' | 'dado';
export type ValoracionTirada = 'buena' | 'mala' | 'neutra';

/** Una equivalencia de un resultado en otro sistema: la carta de juego «Valet de corazones» (J, Corazones, ♥). */
export interface EquivalenciaTirada {
    Sistema: string;
    Valor: string;
    Abreviatura: string | null;
    /** El palo o el grupo. */
    Grupo: string | null;
    Simbolo: string | null;
}

export interface ResultadoTirada {
    Id: number;
    /** El rango del dado; `null` en un mazo. */
    Minimo: number | null;
    Maximo: number | null;
    Nombre: string;
    Descripcion: string;
    Valoracion: ValoracionTirada | null;
    /** Al salir: no vuelve al mazo (o no se repite). */
    Se_retira: boolean;
    /** Cuántas más permite sacar, aparte de las anunciadas, y si hay que sacarlas. */
    Tiradas_extra: number;
    Tiradas_extra_obligatorias: boolean;
    /** Al salir ya no se saca ni se tira más. */
    Termina: boolean;
    Equivalencias: EquivalenciaTirada[];
}

export interface TablaTirada {
    Id: number;
    Nombre: string;
    Descripcion: string | null;
    Pagina: number | null;
    Tipo: TipoTablaTirada;
    Dados: number | null;
    Caras: number | null;
    Resultados: ResultadoTirada[];
}

export interface ConjuntoObjetosDetalle extends TextoEquipo {
    Id: number;
    Nombre: string;
    Piezas: EquipoRef[];
    Bonificaciones: { Piezas: number; Descripcion: string; }[];
    Oficial: boolean;
}

/** Los filtros de `GET /objetos` (paginada, en el servidor). */
export interface FiltrosObjetos {
    tipo?: number | null;
    categoria?: CategoriaObjeto | null;
    ranura?: number | null;
    manual?: number | null;
    q?: string | null;
    /** `true`: solo las armas y armaduras mágicas específicas; `false`: solo los demás objetos. */
    especificas?: boolean | null;
    /** `true`: solo los malditos; `false`: solo los demás. */
    maldito?: boolean | null;
    limit?: number;
    offset?: number;
}

export interface PaginaObjetos {
    items: ObjetoDetalle[];
    total: number;
    hayMas: boolean;
}

/** Los catálogos del equipo con listado y detalle propios en la web (además de armas y armaduras). */
export type TipoCatalogoEquipo = 'objeto' | 'material' | 'municion' | 'encantamiento' | 'conjunto';

/** Una entrada de esos catálogos con su tipo, para abrir su detalle. */
export type EntradaEquipo =
    | { tipo: 'objeto'; item: ObjetoDetalle }
    | { tipo: 'material'; item: MaterialDetalle }
    | { tipo: 'municion'; item: MunicionDetalle }
    | { tipo: 'encantamiento'; item: EncantamientoDetalle }
    | { tipo: 'conjunto'; item: ConjuntoObjetosDetalle };

/**
 * Lo que comparten los cuerpos del alta y la edición del equipo (`POST /armas/add`, `PUT /armas/<id>`…; hito 7 del
 * roadmap de inserciones): el nombre, la descripción propia o del SRD con su origen, el nombre original, el manual y su
 * página y si es oficial.
 */
export interface EquipoCuerpoComun {
    nombre: string;
    descripcion: string;
    origen_descripcion: OrigenDescripcion;
    nombre_original: string | null;
    traducido: boolean;
    id_manual: number;
    pagina: number;
    oficial: boolean;
}

/*
 * Los cuerpos del alta y la edición de munición, materiales, aptitudes especiales, objetos y conjuntos (`POST …/add` y
 * `PUT …/<id>`, el mismo cuerpo; segunda parte del hito 7 del roadmap de inserciones; `docs/publica/endpoints/
 * catalogos.md`, «Alta y edición de munición, materiales…»). Un solo permiso para los cinco: `objetos`.
 */

/** Lo común, con el manual y la página que pueden faltar (la munición y los materiales de los scripts). */
export type EquipoCuerpoComunSinManual = Omit<EquipoCuerpoComun, 'id_manual' | 'pagina'> & {
    id_manual: number | null;
    pagina: number | null;
};

export interface MunicionCuerpo {
    municion: EquipoCuerpoComunSinManual & {
        precio: number | null;
        cantidad_por_precio: number | null;
        peso: number | null;
    };
}

export interface MaterialCosteCuerpo {
    id_aplicacion: number;
    coste: number | null;
    coste_por_libra: number | null;
    multiplicador_precio: number | null;
    coste_encantar: number | null;
}

export interface MaterialCuerpo {
    material: EquipoCuerpoComunSinManual & {
        dureza: number | null;
        pg_por_pulgada: number | null;
        cuenta_como_gran_calidad: boolean;
        supera_rd: boolean;
        peso_multiplicador: number | null;
        bon_des_mas: number | null;
        penalizador_menos: number | null;
        fallo_arcano_menos: number | null;
        categoria_mas_ligera: boolean;
        dano_mod: number | null;
    };
    costes: MaterialCosteCuerpo[];
}

/** Un modificador estructurado en un cuerpo (aptitudes y objetos). */
export interface ModificadorCuerpo {
    id_objetivo: number;
    id_tipo_bonificador: number;
    valor: number;
    id_caracteristica: number | null;
    id_habilidad: number | null;
    id_extra: number | null;
    id_habilidad_custom: number | null;
    id_tipo_dano: number | null;
    supera: string | null;
    condicion: string | null;
}

/** Los requisitos de creación: `opcional` 0 es obligatorio; los alternativos, el mismo número de grupo. */
export interface RequisitosCuerpo {
    dotes: number[];
    conjuros: { id_conjuro: number; opcional: number; }[];
}

export interface EncantamientoCuerpo {
    encantamiento: EquipoCuerpoComun & {
        modificador: number;
        coste: number;
        aplica_arma_cc: boolean;
        aplica_arma_distancia: boolean;
        aplica_municion: boolean;
        aplica_armadura: boolean;
        aplica_escudo: boolean;
        nivel_lanzador: number | null;
        id_intensidad_aura: number | null;
        es_plantilla: boolean;
        epica: boolean;
    };
    aptitudes_previas: number[];
    aura_escuelas: number[];
    tipos_dano: number[];
    requisitos: RequisitosCuerpo;
    danos: { dados: string; id_tipo_dano: number | null; condicion: string | null; }[];
    modificadores: ModificadorCuerpo[];
}

export interface ObjetoCuerpo {
    objeto: EquipoCuerpoComun & {
        id_tipo_objeto: number;
        precio: number | null;
        nivel_objeto: number | null;
        peso: number | null;
        id_ranura: number | null;
        nivel_lanzador: number | null;
        id_intensidad_aura: number | null;
        cargas: number | null;
        cargas_se_recuperan: boolean;
        usos_por_dia: number | null;
        maldito: boolean;
        inteligente: boolean;
        es_reliquia: boolean;
        requisitos_uso: string | null;
        coste_creacion_po: number | null;
        coste_creacion_px: number | null;
        dias_creacion: number | null;
        requisitos_otros: string | null;
        id_conjunto: number | null;
        id_monstruo: number | null;
        es_generico_conjuro: boolean;
        precio_por_nivel_conjuro: number | null;
        nivel_conjuro_maximo: number | null;
        usos_componente_caro: number | null;
        id_arma_base: number | null;
        id_armadura_base: number | null;
        bonificador_mejora: number | null;
        bonificador_mejora_2: number | null;
        id_material: number | null;
    };
    aura_escuelas: number[];
    activaciones: { id_tipo_activacion: number; id_tipo_accion: number | null; }[];
    requisitos: RequisitosCuerpo;
    conjuros: { id_conjuro: number; nivel_lanzador: number | null; cargas_por_uso: number | null; usos_por_dia: number | null; }[];
    modificadores: ModificadorCuerpo[];
    encantamientos: { id_encantamiento: number; cabeza: number; }[];
}

export interface ConjuntoObjetosCuerpo {
    conjunto: EquipoCuerpoComun;
    piezas: number[];
    bonificaciones: { piezas: number; descripcion: string; }[];
}
