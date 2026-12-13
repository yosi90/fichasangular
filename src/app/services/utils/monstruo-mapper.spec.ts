import { PROGRESION_API } from "src/testing/companero-animal-api";
import { NOTA_ALERTA, PROGRESION_FAMILIAR_API } from "src/testing/familiar-api";
import {
    leerCompaneroProgresion,
    leerFamiliarProgresion,
    normalizeCompaneroMonstruoDetalle,
    normalizeCompaneroMonstruoDetalleArray,
    normalizeFamiliarMonstruoDetalle,
    normalizeFamiliarMonstruoDetalleArray,
    normalizeMonstruoDetalle,
    normalizeMonstruoDetalleArray,
    normalizeMonstruoIndice
} from "./monstruo-mapper";

function createRawConjuro() {
    return {
        Id: 10,
        Nombre: "Luz",
        Descripcion: "Descripcion",
        Tiempo_lanzamiento: "1 accion",
        Alcance: "Corto",
        Escuela: { Id: 1, Nombre: "Evocacion", Nombre_esp: "Evocacion", Prohibible: 1 },
        Disciplina: { Id: 0, Nombre: "", Nombre_esp: "", Subdisciplinas: [] },
        Manual: "Manual basico",
        Objetivo: "Objetivo",
        Efecto: "",
        Area: "",
        Arcano: 1,
        Divino: 0,
        Psionico: 0,
        Duracion: "1 min",
        Tipo_salvacion: "Ninguna",
        Resistencia_conjuros: 0,
        Resistencia_poderes: 0,
        Descripcion_componentes: "",
        Permanente: 0,
        Puntos_poder: 0,
        Descripcion_aumentos: "",
        Descriptores: [],
        Nivel_clase: [],
        Nivel_dominio: [],
        Nivel_disciplinas: [],
        Componentes: [],
        Oficial: 1,
    };
}

function createRawMonstruo(overrides: Record<string, any> = {}) {
    return {
        Id: 1,
        Nombre: "Lobo terrible",
        Descripcion: "Descripcion base",
        Manual: { Id: 1, Nombre: "Manual", Pagina: 42 },
        Tipo: { Id: 2, Nombre: "Bestia", Descripcion: "Tipo", Oficial: 1 },
        Tamano: { Id: 3, Nombre: "Mediano", Modificador: 0, Modificador_presa: 0 },
        Dados_golpe: { Cantidad: "2", Tipo_dado: { Id: 1, Nombre: "d8" }, Suma: 2 },
        Movimientos: { Correr: 40, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
        Maniobrabilidad: {
            Id: 0, Nombre: "Ninguna", Velocidad_avance: "", Flotar: 0, Volar_atras: 0, Contramarcha: 0,
            Giro: "", Rotacion: "", Giro_max: "", Angulo_ascenso: "", Velocidad_ascenso: "", Angulo_descenso: "", Descenso_ascenso: 0
        },
        Alineamiento: {
            Id: 1,
            Basico: { Id_basico: 1, Nombre: "Neutral" },
            Ley: { Id_ley: 1, Nombre: "Neutral" },
            Moral: { Id_moral: 1, Nombre: "Neutral" },
            Prioridad: { Id_prioridad: 1, Nombre: "Neutral" },
            Descripcion: "Neutral",
        },
        Iniciativa: 2,
        Defensa: { Ca: 12, Toque: 12, Desprevenido: 10, Armadura_natural: 2, Reduccion_dano: "", Resistencia_conjuros: "", Resistencia_elemental: "" },
        Ataque: { Ataque_base: 1, Presa: 2, Ataques: "Mordisco", Ataque_completo: "Mordisco" },
        Espacio: 5,
        Alcance: 5,
        Salvaciones: { Fortaleza: 4, Reflejos: 3, Voluntad: 1 },
        Caracteristicas: { Fuerza: 15, Destreza: 14, Constitucion: 13, Inteligencia: 2, Sabiduria: 12, Carisma: 6 },
        Cd_sortilegas: "",
        Valor_desafio: "1",
        Tesoro: "Ninguno",
        Familiar: false,
        Companero: true,
        Oficial: true,
        Idiomas: [{ Id: 1, Nombre: "Comun", Descripcion: "", Secreto: 0, Oficial: 1 }],
        Alineamientos_requeridos: {
            Familiar: [{ Id: 1, Nombre: "Neutral" }],
            Companero: [{ Id: 1, Nombre: "Neutral" }],
        },
        Sortilegas: [{ Conjuro: createRawConjuro(), Nivel_lanzador: 1, Usos_diarios: "1/dia" }],
        Habilidades: [{ Id_habilidad: 1, Habilidad: "Avistar", Id_caracteristica: 5, Caracteristica: "Sabiduria", Descripcion: "", Soporta_extra: 0, Entrenada: 0, Id_extra: 0, Extra: "", Rangos: 2 }],
        Dotes: [],
        Niveles_clase: [],
        Subtipos: [{ Id: 1, Nombre: "Frio", Descripcion: "Descripcion subtipo" }],
        Raciales: [],
        Ataques_especiales: [],
        Familiares: [],
        Companeros: [],
        Personajes_relacionados: {
            Por_familiar: [],
            Por_companero: [],
        },
        ...overrides,
    };
}

function createRawFamiliar(overrides: Record<string, any> = {}) {
    return {
        ...createRawMonstruo({ Id: 200, Nombre: "Halcón familiar", Familiar: true }),
        Monstruo_origen: { Id: 5, Nombre: "Halcón" },
        Id_familiar: 44,
        Vida: 12,
        Plantilla: { Id: 8, Nombre: "Plantilla familiar" },
        Especiales: [],
        Personajes: [{ Id_personaje: 1, Nombre: "Aramil" }],
        ...overrides,
    };
}

function createRawCompanero(overrides: Record<string, any> = {}) {
    return {
        ...createRawMonstruo({ Id: 300, Nombre: "Lobo companero", Companero: true }),
        Monstruo_origen: { Id: 9, Nombre: "Lobo" },
        Id_companero: 55,
        Vida: 18,
        Dg_adi: 2,
        Trucos_adi: 1,
        Plantilla: { Id: 4, Nombre: "Companero animal" },
        Especiales: [],
        Personajes: [{ Id_personaje: 2, Nombre: "Kara" }],
        ...overrides,
    };
}

describe("monstruo-mapper: el compañero animal, de los datos", () => {
    it("GET /companeros/progresion y su caché (con las listas como objetos), en orden y sin lo que no es del contrato", () => {
        const api = leerCompaneroProgresion(PROGRESION_API);
        expect(api.Bonos.map((b) => b.Nivel)).toEqual([1, 3, 6, 9, 12, 15, 18]);
        expect(api.Aptitudes.map((a) => a.Nivel)).toEqual([1, 1, 3, 6, 9, 15]);
        expect(api.Aptitudes[4]).toEqual({
            Id: 6, Nivel: 9, Especial: null, Dote: { Id: 49, Nombre: "Ataque múltiple" }, Destinatario: "mascota", Repite_cada: null,
            Alternativa: { Id: 900, Nombre: "Segundo ataque natural" },
        });
        const cache = leerCompaneroProgresion({
            Bonos: { 1: PROGRESION_API.Bonos[1], 0: PROGRESION_API.Bonos[0] },
            Aptitudes: { 0: PROGRESION_API.Aptitudes[0], 1: { ...PROGRESION_API.Aptitudes[1], Destinatario: "otro" }, 2: { Id: 9, Nivel: 2 } },
        });
        expect(cache.Bonos.map((b) => b.Nivel)).toEqual([1, 3]);
        expect(cache.Aptitudes.map((a) => a.Id)).toEqual([1]);
        expect(leerCompaneroProgresion(null)).toEqual({ Bonos: [], Aptitudes: [], Tipo_prerrequisitos: null, Dado_dg_adicionales: null });
    });

    it("el ajuste de cada fila de la lista: 0 o menos, y 0 sin él (una caché de antes)", () => {
        const monstruo = normalizeMonstruoDetalle({
            Id: 56, Nombre: "Bisonte",
            Niveles_clase: [{ Clase: { Id: 5, Nombre: "Druida" }, Nivel: 4, Ajuste: -3 }, { Clase: { Id: 5, Nombre: "Druida" }, Nivel: 1 }],
        });
        expect(monstruo.Niveles_clase.map((f) => [f.Nivel, f.Ajuste])).toEqual([[4, -3], [1, 0]]);
    });

    it("la aptitud que abre una fila (R8, tanda 1b): su `Especial`, con un ajuste que puede ser positivo; sin ella, null", () => {
        const monstruo = normalizeMonstruoDetalle({
            Id: 55, Nombre: "Tejón",
            Niveles_clase: [
                { Clase: { Id: 5, Nombre: "Druida" }, Nivel: 1, Ajuste: 0, Especial: null },
                { Clase: { Id: 5, Nombre: "Druida" }, Nivel: 1, Ajuste: 3, Especial: { Id: 903, Nombre: "Compañero animal excavador" } },
                { Clase: { Id: 5, Nombre: "Druida" }, Nivel: 1 },
            ],
        });
        expect(monstruo.Niveles_clase.map((f) => [f.Ajuste, f.Especial])).toEqual([
            [0, null], [3, { Id: 903, Nombre: "Compañero animal excavador" }], [0, null],
        ]);
    });

    it("los PG mayores de una pseudoplantilla de familiar (`Pg_mayores`, el familiar elemental); sin él, false", () => {
        const progresion = leerFamiliarProgresion({
            Tablas: [], Plantillas: [
                { Id: 6, Nombre: "Familiar elemental", Tabla: { Id: 1, Nombre: "Manual del jugador" }, Pg_ataque_mayores: false, Pg_mayores: true, Sin_aptitudes: [7] },
                { Id: 1, Nombre: "Básica", Tabla: { Id: 1, Nombre: "Manual del jugador" }, Pg_ataque_mayores: false },
            ],
        });
        expect(progresion.Plantillas.map((p) => [p.Id, p.Pg_mayores])).toEqual([[1, false], [6, true]]);
    });
});

describe("monstruo-mapper", () => {
    it("lee su raza de PNJ y su avance (fase 5, tanda 3a); sin ellos, null y sin leer", () => {
        const troll = normalizeMonstruoDetalle(createRawMonstruo({
            Raza: { Id: 433, Nombre: "Troll", Solo_pnj: false },
            Avance: { Segun_clase: true, Rangos_dg: [{ Desde: 7, Hasta: 12, Tamano: { Id: 6, Nombre: "Grande" } }] },
        }), 1);
        expect(troll.Raza).toEqual({ Id: 433, Nombre: "Troll", Solo_pnj: false });
        expect(troll.Avance).toEqual({ Segun_clase: true, Rangos_dg: [{ Desde: 7, Hasta: 12, Tamano: { Id: 6, Nombre: "Grande" } }] });
        const sin = normalizeMonstruoDetalle(createRawMonstruo({ Raza: null }), 1);
        expect(sin.Raza).toBeNull();
        expect(sin.Avance).toEqual({ Segun_clase: null, Rangos_dg: [] });
    });

    it("lee la dieta de la API y deja null lo que no es una dieta", () => {
        expect(normalizeMonstruoDetalle(createRawMonstruo({ Dieta: "omnivoro" }), 1).Dieta).toBe("omnivoro");
        expect(normalizeMonstruoDetalle(createRawMonstruo({ Dieta: null }), 1).Dieta).toBeNull();
        expect(normalizeMonstruoDetalle(createRawMonstruo({ Dieta: "Carnívoro" }), 1).Dieta).toBeNull();
    });

    it("normaliza monstruo completo y respeta recursividad con depth=1", () => {
        const raw = createRawMonstruo({
            Familiares: [
                createRawFamiliar({
                    Familiares: [createRawFamiliar({ Id_familiar: 999 })],
                    Companeros: [createRawCompanero({ Id_companero: 888 })],
                })
            ],
            Companeros: [
                createRawCompanero({
                    Familiares: [createRawFamiliar({ Id_familiar: 777 })],
                    Companeros: [createRawCompanero({ Id_companero: 666 })],
                })
            ],
        });

        const normalized = normalizeMonstruoDetalle(raw, 1);

        expect(normalized.Id).toBe(1);
        expect(normalized.Nombre).toBe("Lobo terrible");
        expect(normalized.Familiares.length).toBe(1);
        expect(normalized.Companeros.length).toBe(1);
        expect(normalized.Familiares[0].Familiares.length).toBe(0);
        expect(normalized.Familiares[0].Companeros.length).toBe(0);
        expect(normalized.Companeros[0].Familiares.length).toBe(0);
        expect(normalized.Companeros[0].Companeros.length).toBe(0);
    });

    it("copia las características y sus modificadores de la API sin convertir el «—» (null) en 0", () => {
        const normalized = normalizeMonstruoDetalle(createRawMonstruo({
            Caracteristicas: {
                Fuerza: 16, Fuerza_modificador: 3,
                Destreza: "17", Destreza_modificador: "3",
                Constitucion: null, Constitucion_modificador: null,
                Inteligencia: 13, Inteligencia_modificador: 1,
                Sabiduria: 20, Sabiduria_modificador: 5,
                Carisma: 10, Carisma_modificador: 0,
            },
        }), 1);

        expect(normalized.Caracteristicas).toEqual({
            Fuerza: 16, Fuerza_modificador: 3,
            Destreza: 17, Destreza_modificador: 3,
            Constitucion: null, Constitucion_modificador: null,
            Inteligencia: 13, Inteligencia_modificador: 1,
            Sabiduria: 20, Sabiduria_modificador: 5,
            Carisma: 10, Carisma_modificador: 0,
        });
    });

    it("normaliza familiar con Id_familiar y datos extendidos", () => {
        const normalized = normalizeFamiliarMonstruoDetalle(createRawFamiliar(), 1);

        expect(normalized.Id_familiar).toBe(44);
        expect(normalized.Monstruo_origen.Nombre).toBe("Halcón");
        expect(normalized.Vida).toBe(12);
        expect(normalized.Personajes.length).toBe(1);
        expect(normalized.Plantilla.Nombre).toBe("Plantilla familiar");
    });

    it("normaliza companero animal con Id_companero y extras", () => {
        const normalized = normalizeCompaneroMonstruoDetalle(createRawCompanero(), 1);

        expect(normalized.Id_companero).toBe(55);
        expect(normalized.Dg_adi).toBe(2);
        expect(normalized.Trucos_adi).toBe(1);
        expect(normalized.Monstruo_origen.Nombre).toBe("Lobo");
        expect(normalized.Plantilla.Nombre).toBe("Companero animal");
    });

    it("lee la mascota inactiva de la ficha (`Inactiva`); sin él, activa y sin el campo", () => {
        expect(normalizeCompaneroMonstruoDetalle(createRawCompanero({ Inactiva: true }), 1).Inactiva).toBeTrue();
        expect(normalizeFamiliarMonstruoDetalle(createRawFamiliar({ Inactiva: true }), 1).Inactiva).toBeTrue();
        expect("Inactiva" in normalizeCompaneroMonstruoDetalle(createRawCompanero(), 1)).toBeFalse();
        expect("Inactiva" in normalizeFamiliarMonstruoDetalle(createRawFamiliar({ Inactiva: false }), 1)).toBeFalse();
    });

    it("acepta entrada array y entrada objeto-map", () => {
        const arrayInput = [createRawMonstruo({ Id: 11 }), createRawMonstruo({ Id: 12 })];
        const mapInput = {
            a: createRawFamiliar({ Id_familiar: 21 }),
            b: createRawFamiliar({ Id_familiar: 22 }),
        };
        const mapCompaneros = {
            a: createRawCompanero({ Id_companero: 31 }),
            b: createRawCompanero({ Id_companero: 32 }),
        };

        const monstruos = normalizeMonstruoDetalleArray(arrayInput, 1);
        const familiares = normalizeFamiliarMonstruoDetalleArray(mapInput, 1);
        const companeros = normalizeCompaneroMonstruoDetalleArray(mapCompaneros, 1);

        expect(monstruos.length).toBe(2);
        expect(familiares.length).toBe(2);
        expect(companeros.length).toBe(2);
    });
});

describe("monstruo-mapper: el familiar, de los datos", () => {
    it("la mascota de cada fila de `Niveles_clase`: `companero`, `familiar` o `null` (una caché de antes o un valor que no es del contrato)", () => {
        const buho = normalizeMonstruoDetalle({
            Id: 70, Nombre: "Búho",
            Niveles_clase: [
                { Clase: { Id: 5, Nombre: "Druida" }, Nivel: 2, Ajuste: -1, Plantilla: { Id: 3, Nombre: "Celestial" }, Dote: { Id: 53, Nombre: "Compañero elevado" }, Mascota: "companero" },
                { Clase: { Id: 8, Nombre: "Hechicero" }, Nivel: 3, Plantilla: { Id: 3, Nombre: "Celestial" }, Dote: { Id: 45, Nombre: "Familiar celestial" }, Mascota: "familiar" },
                { Clase: { Id: 9, Nombre: "Mago" }, Nivel: 3 },
                { Clase: { Id: 9, Nombre: "Mago" }, Nivel: 3, Mascota: "otra" },
            ],
        }, 1);
        expect(buho.Niveles_clase.map((f) => f.Mascota)).toEqual(["companero", "familiar", null, null]);
    });

    it("GET /familiares/progresion y su caché: la tabla por defecto primero, sus filas en orden y los `null` del contrato", () => {
        const api = leerFamiliarProgresion(PROGRESION_FAMILIAR_API);
        expect(api.Tablas.map((t) => [t.Id, t.Por_defecto])).toEqual([[1, true], [2, false]]);
        expect(api.Tablas[0].Bonos[5]).toEqual({ Nivel: 11, Armadura_natural: 6, Inteligencia: 11, Rc_sobre_nivel: 5 });
        expect(api.Tablas[1].Bonos[0]).toEqual({ Nivel: 1, Armadura_natural: 1, Inteligencia: null, Rc_sobre_nivel: null });
        expect(api.Tablas[0].Aptitudes[0]).toEqual({
            Id: 1, Nivel: 1, Especial: null, Dote: { Id: 17, Nombre: "Alerta" }, Destinatario: "amo", Repite_cada: null, Nota: NOTA_ALERTA,
        });
        expect(api.Plantillas.find((p) => p.Id === 5)).toEqual({
            Id: 5, Nombre: "Mejorado", Tabla: { Id: 1, Nombre: "Manual del jugador" }, Pg_ataque_mayores: false, Pg_mayores: false, Sin_aptitudes: [7],
        });
        // La caché, con las listas como objetos y la de por defecto detrás.
        const cache = leerFamiliarProgresion({
            Tablas: { 0: PROGRESION_FAMILIAR_API.Tablas[1], 1: { ...PROGRESION_FAMILIAR_API.Tablas[0], Bonos: { 1: PROGRESION_FAMILIAR_API.Tablas[0].Bonos[1], 0: PROGRESION_FAMILIAR_API.Tablas[0].Bonos[0] } } },
            Plantillas: { 0: { ...PROGRESION_FAMILIAR_API.Plantillas[3], Sin_aptitudes: { 0: 7 } } },
        });
        expect(cache.Tablas.map((t) => t.Id)).toEqual([1, 2]);
        expect(cache.Tablas[0].Bonos.map((b) => b.Nivel)).toEqual([1, 3]);
        expect(cache.Plantillas[0].Sin_aptitudes).toEqual([7]);
        expect(leerFamiliarProgresion(null)).toEqual({ Tablas: [], Plantillas: [], Tipo_prerrequisitos: null });
    });
});

describe("monstruo-mapper: el índice ligero (`MonstruosIndice/<id>`)", () => {
    // Un nodo del índice de rol_dev, con la forma del contrato (catalogos.md, «MonstruoIndice»).
    const nodo = {
        Id: 48, Nombre: "Lobo", Manual: { Id: 1, Nombre: "Manual de monstruos", Pagina: 271 },
        Tipo: { Id: 2, Nombre: "Animal" }, Tamano: { Id: 4, Nombre: "Mediano" }, Valor_desafio: "1",
        Familiar: false, Companero: true, Montura: false, Oficial: true,
    };

    it("lee los campos del contrato, con los mismos valores que el detalle del mismo monstruo", () => {
        const indice = normalizeMonstruoIndice(nodo);
        expect(indice).toEqual(nodo);
        const detalle = normalizeMonstruoDetalle({ ...nodo, Descripcion: "Un lobo." });
        (["Id", "Nombre", "Manual", "Valor_desafio", "Familiar", "Companero", "Oficial"] as const)
            .forEach((campo) => expect(indice[campo]).withContext(campo).toEqual(detalle[campo]));
        expect(indice.Tipo).toEqual({ Id: detalle.Tipo.Id, Nombre: detalle.Tipo.Nombre });
        expect(indice.Tamano).toEqual({ Id: detalle.Tamano.Id, Nombre: detalle.Tamano.Nombre });
    });

    it("no copia lo que no es del índice y deja vacío lo que falta (en la RTDB, una clave vacía no está)", () => {
        const indice = normalizeMonstruoIndice({ Id: 7, Nombre: "Sin datos", Descripcion: "No es del índice", Niveles_clase: [{}] });
        expect(indice).toEqual({
            Id: 7, Nombre: "Sin datos", Manual: { Id: 0, Nombre: "", Pagina: 0 }, Tipo: { Id: 0, Nombre: "" }, Tamano: { Id: 0, Nombre: "" },
            Valor_desafio: "", Familiar: false, Companero: false, Montura: false, Oficial: false,
        });
    });
});
