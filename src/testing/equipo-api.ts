/*
 * Respuestas de la API del modelo de objetos (familia 1), recortadas de `rol_dev` (2026-10-25), para las specs.
 * Contrato: `docs/publica/endpoints/catalogos.md` («Equipo»).
 */

export function crearArmaApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 5,
        Nombre: 'Daga',
        Descripcion: 'Hoja corta de doble filo.',
        Origen_descripcion: 'propia',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 54, Nombre: 'Manual del jugador', Pagina: 118 },
        Dano: '1d4',
        Dano_pequeno: '1d3',
        Dano_mediano: '1d4',
        Tipo_dano: { Id: 4, Nombre: 'Cortante o perforante' },
        Tipo_dano_comodin: null,
        Tipo_arma: { Id: 1, Nombre: 'Sencilla' },
        Manejo: { Id: 2, Nombre: 'Ligera' },
        A_distancia: false,
        Arrojadiza: true,
        Doble: false,
        Alcance: null,
        Municion: null,
        Precio: 2,
        Material: { Id: 1, Nombre: 'Hierro' },
        Tamano: { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        Peso: 1,
        Critico: '19-20/x2',
        Critico_rango: 19,
        Critico_multiplicador: 2,
        Critico_multiplicador_2: null,
        Incremento_distancia: 10,
        Indice_fuerza_coste: null,
        Propiedades: [],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

export function crearArmaduraApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 8,
        Nombre: 'Cota de mallas',
        Descripcion: 'Malla de anillas de metal entrelazadas.',
        Origen_descripcion: 'srd',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 54, Nombre: 'Manual del jugador', Pagina: 123 },
        Ca: 5,
        Bon_des: 2,
        Penalizador: -5,
        Precio: 150,
        Material: { Id: 4, Nombre: 'Acero' },
        Peso_armadura: { Id: 2, Nombre: 'Intermedia' },
        Tipo_escudo: null,
        Peso: 40,
        Tamano: { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        Fallo_arcano: 30,
        Es_escudo: false,
        Velocidad_30: 20,
        Velocidad_20: 15,
        Correr_multiplicador: 4,
        Tiempo_poner: null,
        Tiempo_poner_rapido: null,
        Tiempo_quitar: null,
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

/** La rodela (14), que sustituye al «Broquel» (13), borrado: un escudo sin límite de Destreza. */
export function crearRodelaApi(cambios: Record<string, any> = {}): Record<string, any> {
    return crearArmaduraApi({
        Id: 14,
        Nombre: 'Rodela',
        Descripcion: '',
        Origen_descripcion: 'propia',
        Manual: { Id: 54, Nombre: 'Manual del jugador', Pagina: 124 },
        Ca: 1,
        Bon_des: null,
        Penalizador: -1,
        Precio: 15,
        Peso_armadura: null,
        Tipo_escudo: { Id: 1, Nombre: 'Broquel' },
        Peso: 5,
        Fallo_arcano: 5,
        Es_escudo: true,
        Velocidad_30: null,
        Velocidad_20: null,
        Correr_multiplicador: null,
        ...cambios,
    });
}

export function crearMunicionApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 1,
        Nombre: 'Flechas',
        Descripcion: 'Flechas comunes',
        Origen_descripcion: 'propia',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 54, Nombre: 'Manual del jugador', Pagina: null },
        Precio: 1,
        Cantidad_por_precio: 20,
        Peso: 3,
        Armas: [{ Id: 48, Nombre: 'Arco corto' }, { Id: 50, Nombre: 'Arco largo' }],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

export function crearMaterialApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 9,
        Nombre: 'Mithril',
        Descripcion: 'Metal plateado y ligero.',
        Origen_descripcion: 'srd',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 24, Nombre: 'Guía del Dungeon Master', Pagina: 284 },
        Dureza: 15,
        Pg_por_pulgada: 30,
        Cuenta_como_gran_calidad: true,
        Supera_rd: false,
        Efectos: {
            Peso_multiplicador: 0.5,
            Bon_des_mas: 2,
            Penalizador_menos: 3,
            Fallo_arcano_menos: 10,
            Categoria_mas_ligera: true,
            Dano_mod: null,
        },
        Costes: [
            { Aplicacion: { Id: 6, Nombre: 'Armadura ligera' }, Coste: 1000, Coste_por_libra: null, Multiplicador_precio: null, Coste_encantar: null },
            { Aplicacion: { Id: 9, Nombre: 'Escudo' }, Coste: 1000, Coste_por_libra: null, Multiplicador_precio: null, Coste_encantar: null },
        ],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

export function crearEncantamientoApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 1,
        Nombre: 'Afilada',
        Descripcion: 'Este encantamiento dobla el rango de amenaza de un arma.',
        Origen_descripcion: 'srd',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 24, Nombre: 'Guía del Dungeon Master', Pagina: 223 },
        Modificador: 1,
        Coste: 0,
        Aplica_a: { Arma_cuerpo_a_cuerpo: true, Arma_a_distancia: false, Municion: false, Armadura: false, Escudo: false },
        Tipos_dano_requeridos: [{ Id: 2, Nombre: 'Perforante' }, { Id: 3, Nombre: 'Cortante' }],
        Nivel_lanzador: 10,
        Aura: { Intensidad: { Id: 2, Nombre: 'Moderada' }, Escuelas: [{ Id: 8, Nombre: 'Transmutación' }] },
        Requisitos: {
            Dotes: [{ Id: 332, Nombre: 'Fabricar armas y armaduras mágicas' }],
            Conjuros: [{ Id: 1, Nombre: 'Afiladura', Opcional: 0 }],
        },
        Aptitudes_previas: [],
        Epica: false,
        Es_plantilla: false,
        Danos: [],
        Modificadores: [],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

/** El genérico «Poción» (id 1): el conjuro va en la pieza del equipo del personaje. */
export function crearObjetoGenericoApi(cambios: Record<string, any> = {}): Record<string, any> {
    return crearObjetoApi({
        Id: 1,
        Nombre: 'Poción',
        Descripcion: 'Un frasco con un conjuro de nivel 3 o menos.',
        Tipo: { Id: 10, Nombre: 'Poción', Categoria: 'magico' },
        Precio: null,
        Generico_conjuro: { Precio_por_nivel: 50, Nivel_maximo: 3, Usos_componente_caro: 1 },
        ...cambios,
    });
}

export function crearObjetoApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 40,
        Nombre: 'Capa de resistencia +1',
        Descripcion: 'Una capa que protege a quien la lleva.',
        Origen_descripcion: 'propia',
        Nombre_original: 'Cloak of resistance +1',
        Traducido: false,
        Manual: { Id: 24, Nombre: 'Guía del Dungeon Master', Pagina: 253 },
        Tipo: { Id: 20, Nombre: 'Objeto maravilloso', Categoria: 'magico' },
        Precio: 1000,
        Nivel_objeto: null,
        Peso: 1,
        Ranura: { Id: 4, Nombre: 'Hombros' },
        Nivel_lanzador: 5,
        Magico: true,
        Aura: { Intensidad: { Id: 1, Nombre: 'Débil' }, Escuelas: [{ Id: 1, Nombre: 'Abjuración' }] },
        Activaciones: [{ Id: 1, Nombre: 'Uso o continuo', Accion: null }],
        Cargas: null,
        Cargas_se_recuperan: false,
        Usos_por_dia: null,
        Maldito: false,
        Inteligente: false,
        Reliquia: false,
        Requisitos_uso: null,
        Creacion: {
            Coste_po: 500,
            Coste_px: 40,
            Dias: 1,
            Requisitos: { Dotes: [{ Id: 300, Nombre: 'Crear objeto maravilloso' }], Conjuros: [{ Id: 2, Nombre: 'Resistencia' }] },
            Otros_requisitos: null,
        },
        Conjuros: [],
        Modificadores: [{
            Objetivo: { Id: 3, Nombre: 'Salvaciones' },
            Tipo_bonificador: { Id: 15, Nombre: 'Resistencia', Apila: false },
            Valor: 1,
            Caracteristica: null,
            Habilidad: null,
            Tipo_dano: null,
            Condicion: null,
        }],
        Conjunto: null,
        Monstruo: null,
        Arma_base: null,
        Armadura_base: null,
        Bonificador_mejora: null,
        Bonificador_mejora_2: null,
        Material: null,
        Encantamientos: [],
        Generico_conjuro: null,
        Tablas_tirada: [],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

/** Un objeto con una tabla de tirada de mazo, como la Baraja de múltiples cosas (`Tablas_tirada` de `GET /objetos/{id}`). */
export function crearBarajaApi(cambios: Record<string, any> = {}): Record<string, any> {
    const carta = (valor: string, abreviatura: string | null, grupo: string, simbolo: string) =>
        ({ Sistema: 'Carta de juego', Valor: valor, Abreviatura: abreviatura, Grupo: grupo, Simbolo: simbolo });
    const tarot = (valor: string) => ({ Sistema: 'Carta del tarot', Valor: valor, Abreviatura: null, Grupo: null, Simbolo: null });
    const resultado = (Id: number, Nombre: string, Valoracion: string, equivalencias: any[], extra: Record<string, any> = {}) => ({
        Id, Minimo: null, Maximo: null, Nombre, Descripcion: `Efecto de ${Nombre}.`, Valoracion, Se_retira: false,
        Tiradas_extra: 0, Tiradas_extra_obligatorias: false, Termina: false, Equivalencias: equivalencias, ...extra,
    });
    return crearObjetoApi({
        Id: 95,
        Nombre: 'Baraja de múltiples cosas',
        Tipo: { Id: 22, Nombre: 'Artefacto menor', Categoria: 'magico' },
        Manual: { Id: 24, Nombre: 'Guía del Dungeon Master', Pagina: 277 },
        Precio: null,
        Tablas_tirada: [{
            Id: 1, Nombre: 'Baraja de múltiples cosas', Descripcion: 'Se anuncian antes.', Pagina: 278, Tipo: 'mazo', Dados: null,
            Caras: null,
            Resultados: [
                resultado(1, 'Caballero', 'buena', [carta('Valet de corazones', 'J', 'Corazones', '♥'), tarot('Sota de espadas')]),
                resultado(2, 'Bufón', 'buena', [carta('Comodín (sin extra)', null, 'Comodines', '🃏'), tarot('XII. El Colgado')],
                    { Se_retira: true, Tiradas_extra: 2 }),
                resultado(3, 'Loco', 'mala', [carta('Comodín (con extra)', null, 'Comodines', '🃏'), tarot('0. El Loco')],
                    { Se_retira: true, Tiradas_extra: 1, Tiradas_extra_obligatorias: true }),
                resultado(4, 'Mazmorra', 'mala', [carta('As de picas', 'A', 'Picas', '♠'), tarot('Cuatro de espadas')],
                    { Termina: true }),
            ],
        }],
        ...cambios,
    });
}

/** Un arma mágica específica (tipo 30 de `GET /objetos`): un objeto enlazado a su arma base, con su mejora y aptitudes. */
export function crearArmaEspecificaApi(cambios: Record<string, any> = {}): Record<string, any> {
    return crearObjetoApi({
        Id: 120,
        Nombre: 'Espada solar',
        Descripcion: 'Una espada bastarda que brilla como el sol.',
        Nombre_original: 'Sun blade',
        Tipo: { Id: 30, Nombre: 'Arma mágica específica', Categoria: 'magico' },
        Precio: 50335,
        Peso: 2,
        Ranura: null,
        Modificadores: [],
        Arma_base: { Id: 33, Nombre: 'Espada bastarda' },
        Bonificador_mejora: 2,
        Material: null,
        Encantamientos: [{ Id: 1, Nombre: 'Afilada', Descripcion: 'Dobla el rango de amenaza.', Modificador: 1, Coste: 0, Cabeza: 1, Oficial: true }],
        ...cambios,
    });
}

export function crearConjuntoApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Id: 1,
        Nombre: 'Atavío del archimago',
        Descripcion: 'Las piezas de un conjunto de mago.',
        Origen_descripcion: 'propia',
        Nombre_original: null,
        Traducido: false,
        Manual: { Id: 70, Nombre: 'Compendio de objetos mágicos', Pagina: 196 },
        Piezas: [{ Id: 40, Nombre: 'Capa de resistencia +1' }],
        Bonificaciones: [{ Piezas: 2, Descripcion: '+1 a las pruebas de nivel de lanzador.' }],
        Oficial: true,
        Comodin: null,
        ...cambios,
    };
}

/** `GET /equipo/catalogos`, recortado a lo que usan la web y sus pruebas. */
export function crearEquipoCatalogosApi(cambios: Record<string, any> = {}): Record<string, any> {
    return {
        Manejos_armas: [{ Id: 1, Nombre: 'Sin armas' }, { Id: 2, Nombre: 'Ligera' }, { Id: 3, Nombre: 'A una mano' }, { Id: 4, Nombre: 'A dos manos' }],
        Propiedades_armas: [{ Id: 1, Nombre: 'Derribo', Descripcion: 'Sirve para derribar.' }],
        Tipos_dano: [{ Id: 1, Nombre: 'Contundente' }],
        Tipos_arma: [{ Id: 1, Nombre: 'Sencilla' }],
        Pesos_armadura: [{ Id: 1, Nombre: 'Ligera' }, { Id: 2, Nombre: 'Intermedia' }, { Id: 3, Nombre: 'Pesada' }],
        Tipos_escudo: [{ Id: 1, Nombre: 'Broquel' }],
        Tipos_objeto: [{ Id: 1, Nombre: 'Equipo de aventurero', Categoria: 'mundano' }, { Id: 10, Nombre: 'Poción', Categoria: 'magico' }],
        Ranuras: [{ Id: 1, Nombre: 'Cabeza', Maximo: 1 }, { Id: 9, Nombre: 'Anillo', Maximo: 2 }],
        Intensidades_aura: [{ Id: 1, Nombre: 'Débil' }],
        Tipos_activacion: [{ Id: 1, Nombre: 'Uso o continuo' }],
        Tipos_accion: [{ Id: 1, Nombre: 'Gratuita' }],
        Tipos_bonificador: [{ Id: 2, Nombre: 'Armadura', Apila: false }, { Id: 7, Nombre: 'Esquiva', Apila: true }],
        Objetivos_modificador: [{ Id: 1, Nombre: 'CA' }],
        Empunaduras: [{ Id: 1, Nombre: 'Mano principal' }, { Id: 2, Nombre: 'Mano torpe' }, { Id: 3, Nombre: 'Dos manos' }],
        Aplicaciones_material: [
            { Id: 1, Nombre: 'Arma', Piezas: ['arma', 'municion'], Manejo: null, Peso_armadura: null },
            { Id: 3, Nombre: 'Arma a una mano', Piezas: ['arma'], Manejo: { Id: 3, Nombre: 'A una mano' }, Peso_armadura: null },
            { Id: 5, Nombre: 'Munición (por pieza)', Piezas: ['municion'], Manejo: null, Peso_armadura: null },
            { Id: 7, Nombre: 'Armadura intermedia', Piezas: ['armadura'], Manejo: null, Peso_armadura: { Id: 2, Nombre: 'Intermedia' } },
            { Id: 9, Nombre: 'Escudo', Piezas: ['escudo'], Manejo: null, Peso_armadura: null },
            { Id: 10, Nombre: 'Cualquier objeto', Piezas: ['arma', 'municion', 'armadura', 'escudo'], Manejo: null, Peso_armadura: null },
        ],
        Danos_por_tamano: [{ Dano_mediano: '1d4', Danos: [{ Id_tamano: 4, Tamano: 'Pequeño', Dano: '1d3' }, { Id_tamano: 5, Tamano: 'Mediano', Dano: '1d4' }] }],
        Riqueza_por_nivel: [{ Nivel: 1, Po: 0, Po_pnj: 900 }, { Nivel: 2, Po: 900, Po_pnj: 2000 }, { Nivel: 3, Po: 2700, Po_pnj: 2500 }, { Nivel: 5, Po: 9000, Po_pnj: 4300 }],
        Oro_inicial_por_clase: [
            { Clase: { Id: 2, Nombre: 'Bárbaro' }, Dados: '4d4', Maximo: 160, Multiplicador: 10 },
            { Clase: { Id: 9, Nombre: 'Guerrero' }, Dados: '6d4', Maximo: 240, Multiplicador: 10 },
            { Clase: { Id: 8, Nombre: 'Monje' }, Dados: '5d4', Maximo: 20, Multiplicador: 1 },
        ],
        ...cambios,
    };
}

/** Un ataque de un arma del equipo como lo da la API (`arma.ataques`), con una mejora de +1 al ataque y al daño. */
export function ataqueConArmaApi(uso: string, bonificadores: number[], [caracteristica, modificador]: [string, number], dano: string, cabeza: number | null = null) {
    const parte = (tipo: string, origen: string, valor: number) => ({ tipo, origen, valor });
    return {
        uso, cabeza, bonificadores, texto: bonificadores.map((b) => `+${b}`).join('/'),
        ataque: { total: bonificadores[0], desglose: [
            parte('ataqueBase', 'Ataque base', bonificadores[0] - modificador - 1), parte('caracteristica', caracteristica, modificador), parte('equipo', 'Mejora', 1),
        ] },
        dano: { texto: dano, total: 1, desglose: [parte('equipo', 'Mejora', 1)] },
        condicionales: { ataque: [], dano: [] },
    };
}

/**
 * Lo que trae la ficha (`GET /personajes/{id}`) de un personaje con equipo: una cota de mallas y una rodela puestas, una
 * daga empuñada, 20 flechas, una capa de resistencia +1 y una poción de curar heridas leves; para mezclar con
 * `crearDetalleApi` (`src/testing/personaje-detalle-api.ts`).
 */
export function crearEquipoFichaApi(cambios: Record<string, any> = {}): Record<string, any> {
    const pieza = (datos: Record<string, any>) => ({
        id: 1, orden: 1, tipo: 'objeto', elemento: null, nombre: '', cantidad: 1, equipado: false, llevado: true, ranura: null, empunadura: null,
        tamano: null, material: null, granCalidad: false, bonificadorMejora: 0, bonificadorMejora2: null, indiceFuerza: null,
        encantamientos: [], conjuro: null, nivelConjuro: null, nivelLanzador: null, cargasRestantes: null, notas: null,
        peso: null, arma: null, armadura: null,
        ...datos,
    });
    const parte = (origen: string, valor: number, bonificador: string) => ({ tipo: 'bonificador', origen, valor, bonificador });
    const base = [
        { tipo: 'base', origen: 'Base', valor: 10 },
        { tipo: 'caracteristica', origen: 'Destreza', valor: 2 },
        { tipo: 'tamano', origen: 'Tamaño (Grande)', valor: -1 },
    ];
    return {
        ca: 18,
        equipo: [
            pieza({ id: 1, orden: 1, tipo: 'armadura', elemento: { id: 8, nombre: 'Cota de mallas' }, nombre: 'Cota de mallas', equipado: true, granCalidad: true, peso: 80, armadura: { esEscudo: false, ca: 5, bonDes: 2, penalizador: -4, falloArcano: 30 } }),
            pieza({ id: 2, orden: 2, tipo: 'armadura', elemento: { id: 14, nombre: 'Rodela' }, nombre: 'Rodela', equipado: true, peso: 10, armadura: { esEscudo: true, ca: 1, bonDes: null, penalizador: -1, falloArcano: 5 } }),
            pieza({ id: 3, orden: 3, tipo: 'arma', elemento: { id: 5, nombre: 'Daga' }, nombre: 'Daga', equipado: true, empunadura: { id: 1, nombre: 'Mano principal' }, bonificadorMejora: 1, encantamientos: [{ id: 1, nombre: 'Afilada', cabeza: 1 }], peso: 2, arma: { dano: '1d6', critico: '17-20/x2', ataques: [
                ataqueConArmaApi('unaMano', [7, 2], ['Fuerza', 0], '1d6+1'), ataqueConArmaApi('arrojada', [8, 3], ['Destreza', 1], '1d6+1'),
            ] } }),
            pieza({ id: 4, orden: 4, tipo: 'municion', elemento: { id: 1, nombre: 'Flechas' }, nombre: 'Flechas', cantidad: 20, peso: 3 }),
            pieza({ id: 5, orden: 5, tipo: 'objeto', elemento: { id: 40, nombre: 'Capa de resistencia +1' }, nombre: 'Capa de resistencia +1', equipado: true, ranura: { id: 4, nombre: 'Hombros' }, peso: 1 }),
            pieza({ id: 6, orden: 6, tipo: 'objeto', elemento: { id: 1, nombre: 'Poción' }, nombre: 'Poción', cantidad: 2, conjuro: { id: 1, nombre: 'Curar heridas leves' }, nivelConjuro: 1, nivelLanzador: 1, notas: 'Para el camino' }),
        ],
        modificadoresEquipo: [{
            origen: 'Capa de resistencia +1',
            objetivo: { id: 3, nombre: 'Salvaciones' },
            tipoBonificador: { id: 15, nombre: 'Resistencia', apila: false },
            valor: 1, caracteristica: null, habilidad: null, tipoDano: null, condicion: null, sumado: true,
        }, {
            origen: 'Capa de resistencia +1',
            objetivo: { id: 3, nombre: 'Salvaciones' },
            tipoBonificador: { id: 4, nombre: 'Competencia', apila: false },
            valor: 2, caracteristica: null, habilidad: null, tipoDano: null, condicion: 'contra encantamientos', sumado: false,
        }],
        defensa: {
            ca: { total: 18, desglose: [...base, parte('Cota de mallas', 5, 'Armadura'), parte('Rodela', 1, 'Escudo'), parte('Armadura natural', 1, 'Armadura natural')] },
            toque: { total: 11, desglose: base },
            desprevenido: { total: 16, desglose: [base[0], base[2], parte('Cota de mallas', 5, 'Armadura'), parte('Rodela', 1, 'Escudo'), parte('Armadura natural', 1, 'Armadura natural')] },
            destrezaMaxima: 2,
            penalizadorArmadura: -5,
            falloConjuroArcano: 35,
        },
        movimiento: {
            carga: { id: 2, nombre: 'media' }, reducidaPor: ['armadura', 'carga'],
            correr: 20, nadar: 0, volar: 0, trepar: 0, excavar: 0, multiplicadorCorrer: 4,
        },
        pesoEquipo: 96,
        dinero: { po: 12.5, dineroInicial: 240 },
        salvaciones: {
            fortaleza: { total: 12, desglose: [{ tipo: 'caracteristica', origen: 'Constitución', valor: 4 }, { tipo: 'clase', origen: 'Explorador', valor: 6 }, { tipo: 'varios', origen: 'Centauro', valor: 1 }, { tipo: 'equipo', origen: 'Capa de resistencia +1', valor: 1, bonificador: 'Resistencia' }] },
            reflejos: { total: 15, desglose: [{ tipo: 'caracteristica', origen: 'Destreza', valor: 4 }, { tipo: 'clase', origen: null, valor: 6 }, { tipo: 'varios', origen: 'Centauro', valor: 4 }, { tipo: 'equipo', origen: 'Capa de resistencia +1', valor: 1, bonificador: 'Resistencia' }] },
            voluntad: { total: 7, desglose: [{ tipo: 'caracteristica', origen: 'Sabiduría', valor: 4 }, { tipo: 'clase', origen: 'Explorador', valor: 2 }, { tipo: 'equipo', origen: 'Capa de resistencia +1', valor: 1, bonificador: 'Resistencia' }] },
        },
        ...cambios,
    };
}
