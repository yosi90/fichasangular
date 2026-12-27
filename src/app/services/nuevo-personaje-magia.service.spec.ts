import { ManualesDeLaCampana } from './utils/manuales-campana';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { PersonajeService } from './personaje.service';
import { normalizeClase } from './clase.service';
import { normalizeDominio } from './dominio.service';
import { Clase } from '../interfaces/clase';
import { Conjuro } from '../interfaces/conjuro';
import { DeidadDetalle } from '../interfaces/deidad';
import { Raza } from '../interfaces/raza';
import { TipoCriatura } from '../interfaces/tipo_criatura';
import { calcularNivelesLanzadorPersonaje } from './utils/nivel-lanzador-personaje';
import { caToqueYDesprevenidaSinDefensa } from './utils/ficha-pdf-totales';
import { caDeDotes } from './utils/totales-ficha';
import { libroTienda } from './utils/libro-conjuros';
import { normalizeEscuela } from './escuela-conjuros.service';
import { normalizeTamano } from './tamano.service';
import { armaduraNaturalEspecialNivel, conjurosDeAptitudes, listadoConjurosClase, modificadoresCaracteristicaEspecialNivel, nivelesConjuroSinRequisito, pasosTamanoEspecialNivel, textoRequisitoNivelConjuro } from './utils/aptitudes-clase';
import { ajustesCaracteristicaDeRaciales } from './utils/caracteristicas';
import { derivadasDelCambio, fichaConElRasgo, huecosDeRasgo } from './utils/reciclaje-rasgos';
import { normalizeEspecial } from './especial.service';
import { EspecialClaseDetalle } from '../interfaces/especial';
import { PersonajeCreateRequestDto } from '../interfaces/personajes-api';
import { normalizeRazaApi } from './utils/raza-mapper';
import { CONVOCADOR_DIVINO_API, ESCUELAS_API, GUARDAESPALDAS_API, MAGIINGENIERO_API, MAGO_RECORTADO_API, TAMANOS_API } from 'src/testing/clases-propias-api';
import { NACIDO_DEL_INFIERNO_SOBRE_HUMANO_API } from 'src/testing/razas-mutadas-api';

// Reglas de la magia de la creación (auditoría de la matriz del 2026-10-26, fallos 3, 6, 7, 12, 13, 15, 17, 18, 30 y
// 31): cada una con el caso del manual y desde los datos de la clase, la escuela, la disciplina o el dominio.

const TIPO: TipoCriatura = {
    Id: 1, Nombre: 'Humanoide', Descripcion: '', Manual: 'Manual', Id_tipo_dado: 1, Tipo_dado: 8, Id_ataque: 1,
    Id_fortaleza: 1, Id_reflejos: 1, Id_voluntad: 1, Id_puntos_habilidad: 1, Come: true, Respira: true, Duerme: true,
    Recibe_criticos: true, Puede_ser_flanqueado: true, Pierde_constitucion: false, Limite_inteligencia: 0,
    Tesoro: 'Normal', Id_alineamiento: 0, Rasgos: [], Oficial: true,
} as TipoCriatura;

function crearRaza(): Raza {
    return {
        Id: 10, Nombre: 'Humano', Ajuste_nivel: 0, Manual: 'Manual', Clase_predilecta: 'Cualquiera',
        Modificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Alineamiento: {
            Id: 0, Basico: { Id_basico: 0, Nombre: 'No aplica' }, Ley: { Id_ley: 0, Nombre: 'No aplica' },
            Moral: { Id_moral: 0, Nombre: 'No aplica' }, Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' }, Descripcion: '',
        },
        Oficial: true, Ataques_naturales: '', Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
        Dgs_adicionales: {
            Cantidad: 0, Dado: 'd8', Tipo_criatura: 'Humanoide', Ataque_base: 0, Dotes_extra: 0, Puntos_habilidad: 0,
            Multiplicador_puntos_habilidad: 1, Fortaleza: 0, Reflejos: 0, Voluntad: 0,
        },
        Reduccion_dano: '', Resistencia_magica: '', Resistencia_energia: '', Heredada: false, Mutada: false,
        Tamano_mutacion_dependiente: false,
        Prerrequisitos: { actitud_prohibido: [], actitud_requerido: [], alineamiento_prohibido: [], alineamiento_requerido: [], tipo_criatura: [] },
        Armadura_natural: 0, Varios_armadura: 0, Correr: 30, Nadar: 0, Volar: 0, Maniobrabilidad: { Id: 0, Nombre: '-' },
        Trepar: 0, Excavar: 0, Altura_rango_inf: 1.6, Altura_rango_sup: 1.9, Peso_rango_inf: 55, Peso_rango_sup: 95,
        Edad_adulto: 18, Edad_mediana: 40, Edad_viejo: 60, Edad_venerable: 80, Espacio: 5, Alcance: 5, Tipo_criatura: TIPO,
        Subtipos: [], Sortilegas: [], Raciales: [], Habilidades: { Base: [], Custom: [] }, DotesContextuales: [],
    } as unknown as Raza;
}

/** Una fila de conjuros al día: `[cero, uno, …]`, con -1 donde no hay acceso. */
function diarios(...valores: number[]): Record<string, number> {
    const salida: Record<string, number> = {};
    for (let nivel = 0; nivel <= 9; nivel++)
        salida[`Nivel_${nivel}`] = valores[nivel] ?? -1;
    return salida;
}

/** Una clase como la daría la API (`normalizeClase` pone lo demás por defecto). */
function clase(raw: Record<string, any>): Clase {
    return normalizeClase({ Nivel_max_claseo: 20, Conjuros: {}, ...raw });
}

function nivel(n: number, extra: Record<string, any> = {}): Record<string, any> {
    return { Nivel: n, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' }, ...extra };
}

function conjuro(id: number, nombre: string, escuela: string, niveles: Record<string, any>): Conjuro {
    return {
        Id: id, Nombre: nombre, Arcano: true, Divino: true, Psionico: true,
        Escuela: { Id: 0, Nombre: escuela }, Disciplina: { Id: 0, Nombre: '' }, Descriptores: [],
        Nivel_clase: [], Nivel_dominio: [], Nivel_disciplinas: [], Oficial: true, ...niveles,
    } as unknown as Conjuro;
}

function crearServicio(caracteristicas: Partial<Record<'Fuerza' | 'Destreza' | 'Constitucion' | 'Inteligencia' | 'Sabiduria' | 'Carisma', number>>): NuevoPersonajeService {
    const service = new NuevoPersonajeService();
    service.setCatalogoTiposCriatura([TIPO]);
    service.seleccionarRaza(crearRaza());
    service.aplicarCaracteristicasGeneradas({
        Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10, ...caracteristicas,
    });
    return service;
}

describe('Reglas de la magia: el libro del mago (MJ cap. 3)', () => {
    const LIBRO = { Nivel_cero_completo: true, Iniciales: 3, Iniciales_suman_caracteristica: true, Por_nivel: 2 };
    const mago = clase({
        Id: 9, Nombre: 'Mago', Mod_salv_conjuros: 'Inteligencia',
        Conjuros: { Arcanos: true, puede_elegir_especialidad: true, Libro: LIBRO },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) }),
            nivel(3, { Conjuros_diarios: diarios(4, 2, 1) })],
    });
    const deMago = (n: number) => ({ Nivel_clase: [{ Id_clase: 9, Clase: 'Mago', Nivel: n, Espontaneo: false }] });
    const catalogo = [
        conjuro(101, 'Detectar magia', 'Adivinación', deMago(0)),
        conjuro(102, 'Luz', 'Evocación', deMago(0)),
        conjuro(103, 'Mano de mago', 'Transmutación', deMago(0)),
        conjuro(104, 'Prestidigitación', 'Universal', deMago(0)),
        ...[111, 112, 113, 114, 115, 116, 117].map((id) => conjuro(id, `Primero ${id}`, 'Conjuración', deMago(1))),
        conjuro(118, 'Proyectil mágico', 'Evocación', deMago(1)),
        conjuro(121, 'Invisibilidad', 'Ilusión', deMago(2)),
    ];
    const escuelas = [
        { Id: 3, Nombre: 'Conjuración', Nombre_especial: 'Conjurador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
        { Id: 5, Nombre: 'Evocación', Nombre_especial: 'Evocador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
        { Id: 6, Nombre: 'Ilusión', Nombre_especial: 'Ilusionista', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
        { Id: 8, Nombre: 'Transmutación', Nombre_especial: 'Transmutador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
    ];

    function preparar(inteligencia: number): NuevoPersonajeService {
        const service = crearServicio({ Inteligencia: inteligencia });
        service.setCatalogoClases([mago]);
        service.setCatalogoConjuros(catalogo);
        return service;
    }

    it('los homebrew de su lista: una ficha oficial solo los ve si los pide, no cuentan en el cupo ni se añaden solos', () => {
        const service = crearServicio({ Inteligencia: 16 });
        service.setCatalogoClases([mago]);
        service.setCatalogoConjuros([
            ...catalogo,
            { ...conjuro(130, 'Engranaje animado', 'Conjuración', deMago(1)), Oficial: false } as Conjuro,
            { ...conjuro(131, 'Chispa de vapor', 'Evocación', deMago(0)), Oficial: false } as Conjuro,
        ]);
        expect(service.aplicarSiguienteNivelClase(mago).aplicado).toBeTrue();
        const entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.autoadicionadosIds.sort()).toEqual([101, 102, 103, 104]);
        expect(entrada.cupoPendiente.total).toBe(6);
        expect(service.filtrarConjurosDisponibles().map((c) => c.Id)).not.toContain(130);
        expect(service.seleccionarConjuroSesion(130)).toBeFalse();
        expect(service.filtrarConjurosDisponibles('', null, true).map((c) => c.Id)).toContain(130);
        expect(service.seleccionarConjuroSesion(130, true)).toBeTrue();
    });

    it('los de un manual que no admite la campaña, ni se añaden solos ni se ofrecen; a su máster, sí', () => {
        const manuales = [{ Id: 54, Nombre: 'Manual del jugador' }, { Id: 5, Nombre: 'Compendio de conjuros' }];
        const de = (lista: Conjuro[], ids: number[], Manual: string) => lista.map((uno) => ids.includes(uno.Id) ? { ...uno, Manual } : uno);
        const conjuros = de(catalogo, [101, 111], 'Compendio de conjuros');
        for (const saltable of [false, true]) {
            const service = crearServicio({ Inteligencia: 16 });
            service.setCatalogoClases([mago]);
            service.setCatalogoConjuros(conjuros);
            service.ponerManualesDeLaCampana(new ManualesDeLaCampana([54], manuales, saltable));
            service.aplicarSiguienteNivelClase(mago);
            expect(service.getConjurosSesionActual().entradas[0].autoadicionadosIds.includes(101)).toBe(saltable);
            expect(service.filtrarConjurosDisponibles().some((c) => c.Id === 111)).toBe(saltable);
        }
    });

    it('mago 1 con Int 16: todos los de nivel 0 y 3 + 3 de nivel 1 a elegir; en cada nivel nuevo, 2', () => {
        const service = preparar(16);
        expect(service.aplicarSiguienteNivelClase(mago).aplicado).toBeTrue();
        let entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.autoadicionadosIds.sort()).toEqual([101, 102, 103, 104]);
        expect(entrada.cupoPendiente.total).toBe(6);
        // Solo los de nivel 1: no los de nivel 2, que aún no lanza.
        expect(service.filtrarConjurosDisponibles().map((c) => c.Id).sort()).toEqual([111, 112, 113, 114, 115, 116, 117, 118]);
        [111, 112, 113, 114, 115].forEach((id) => service.seleccionarConjuroSesion(id));
        expect(service.puedeCerrarSesionConjuros()).toBeFalse();
        service.seleccionarConjuroSesion(116);
        expect(service.seleccionarConjuroSesion(117)).toBeFalse();
        service.cerrarSesionConjuros();
        expect(service.PersonajeCreacion.Conjuros.length).toBe(10);

        service.aplicarSiguienteNivelClase(mago);
        entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.autoadicionadosIds).toEqual([]);
        expect(entrada.cupoPendiente.total).toBe(2);
        expect(service.filtrarConjurosDisponibles().map((c) => c.Id).sort()).toEqual([117, 118]);
        service.seleccionarConjuroSesion(117);
        service.seleccionarConjuroSesion(118);
        service.cerrarSesionConjuros();

        service.aplicarSiguienteNivelClase(mago);
        // Mago 3: ya lanza los de nivel 2, y elige 2 de cualquier nivel que pueda lanzar.
        expect(service.getConjurosSesionActual().entradas[0].cupoPendiente.total).toBe(1);
        expect(service.filtrarConjurosDisponibles().map((c) => c.Id)).toEqual([121]);
    });

    it('sin escuelas prohibidas en el libro: el especialista en Conjuración que prohíbe Evocación e Ilusión', () => {
        const service = preparar(14);
        service.aplicarSiguienteNivelClase(mago);
        expect(service.aplicarEspecialidadMagicaClase(mago, 1, {
            arcana: { especializar: true, escuelaEspecialistaId: 3, escuelasProhibidasIds: [5, 6] },
        }, escuelas, []).aplicado).toBeTrue();
        service.refrescarSesionConjurosPorEspecialidad();

        const entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.autoadicionadosIds.sort()).toEqual([101, 103, 104]);
        expect(entrada.cupoPendiente.total).toBe(5);
        expect(service.filtrarConjurosDisponibles().map((c) => c.Id)).not.toContain(118);
    });

    it('una sola función dice qué puede añadir al libro (para la tienda): lo que lanza, sin prohibidas ni repetidos', () => {
        const service = preparar(16);
        service.aplicarSiguienteNivelClase(mago);
        [111, 112, 113, 114, 115, 116].forEach((id) => service.seleccionarConjuroSesion(id));
        service.cerrarSesionConjuros();

        expect(service.conjurosAniadiblesAlLibro(mago).map(({ conjuro: c, nivel: n }) => [c.Id, n]))
            .toEqual([[117, 1], [118, 1]]);
        expect(service.conjurosAniadiblesAlLibro(clase({ Id: 7, Nombre: 'Guerrero' }))).toEqual([]);
    });

    it('los que ya están en el libro, con su nivel, para contar sus páginas en la tienda', () => {
        const service = preparar(16);
        service.aplicarSiguienteNivelClase(mago);
        [111, 112, 113, 114, 115, 116].forEach((id) => service.seleccionarConjuroSesion(id));
        service.cerrarSesionConjuros();

        const enElLibro = service.conjurosEnElLibro(mago);
        expect(enElLibro.length).toBe(service.PersonajeCreacion.Conjuros.length);
        expect(enElLibro.filter((item) => item.nivel === 1).map((item) => item.conjuro.Id).sort()).toEqual([111, 112, 113, 114, 115, 116]);
        expect(enElLibro.every((item) => item.nivel === 0 || item.nivel === 1)).toBeTrue();
        // Los de nivel 0 y 1 ocupan una página cada uno.
        const libro = libroTienda(mago, service.conjurosAniadiblesAlLibro(mago), enElLibro);
        expect(libro.paginasUsadas).toBe(enElLibro.length);
        expect(libro.conjuros.map((item) => item.conjuro.Id)).toEqual([117, 118]);
        expect(service.conjurosEnElLibro(clase({ Id: 7, Nombre: 'Guerrero' }))).toEqual([]);
    });

    it('los conjuros del libro se guardan con su origen y sin marcar como copiados', () => {
        const service = preparar(10);
        service.aplicarSiguienteNivelClase(mago);
        service.cerrarSesionConjuros();
        service.PersonajeCreacion.Nombre = 'Ilsa';
        service.PersonajeCreacion.Campana = 'Sin campaña';

        const payload = new PersonajeService({ currentUser: null } as any, {} as any)
            .construirPayloadCreacionDesdePersonaje(service.PersonajeCreacion, { idAlineamiento: 1, idGenero: 1, idCarga: 1, idDeidad: 1 } as any);

        expect(payload.colecciones?.conjurosConocidos?.[0]).toEqual(jasmine.objectContaining({
            origen: 'Mago nivel 1 (clase)', copiado: false,
        }));
    });

    it('el alta manda la clase de cada conjuro y el orden de los niveles con lo elegido en cada uno (sesiones, fase 1)', () => {
        const service = preparar(10);
        service.aplicarSiguienteNivelClase(mago);
        service.cerrarSesionConjuros();
        service.aplicarSiguienteNivelClase(mago);
        service.cerrarSesionConjuros();
        service.PersonajeCreacion.Nombre = 'Ilsa';
        service.PersonajeCreacion.Campana = 'Sin campaña';
        const payload = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            service.PersonajeCreacion,
            { idAlineamiento: 1, idGenero: 1, idCarga: 1, idDeidad: 1, catalogos: { clases: [{ id: 9, nombre: 'Mago' }] } } as any
        );
        const conocidos = payload.colecciones?.conjurosConocidos ?? [];
        expect(conocidos.length).toBeGreaterThan(0);
        expect(conocidos.every((conjuro) => conjuro.idClase === 9)).toBeTrue();

        const dados = [
            { origen: 'clase' as const, idClase: 9, caras: 4, resultado: 4, maximizado: true },
            { origen: 'clase' as const, idClase: 9, caras: 4, resultado: 2, maximizado: false },
        ];
        const niveles = service.getNivelesParaGuardar(payload.progresionLanzador, dados);
        expect(niveles?.map((nivelGuardado) => [nivelGuardado.idClase, nivelGuardado.nivelClase, nivelGuardado.pg])).toEqual([
            [9, 1, { tirada: 4, maximo: true }],
            [9, 2, { tirada: 2, maximo: false }],
        ]);
        const conjurosDelNivel = (i: number) => (niveles?.[i].elecciones ?? []).filter((e) => e.tipo === 'conjuro');
        expect(conjurosDelNivel(0).length).toBeGreaterThan(0);
        expect(conjurosDelNivel(0).every((e) => e.idExtra === 9 && e.origen === 'Mago nivel 1 (clase)')).toBeTrue();
        expect(conjurosDelNivel(1).every((e) => e.origen === 'Mago nivel 2 (clase)')).toBeTrue();
    });

    it('con Int 10 el libro solo tiene los de nivel 0 (MJ cap. 1: 10 + nivel del conjuro)', () => {
        const service = preparar(10);
        service.aplicarSiguienteNivelClase(mago);
        const entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.autoadicionadosIds.length).toBe(4);
        expect(entrada.cupoPendiente.total).toBe(0);
        expect(service.puedeCerrarSesionConjuros()).toBeTrue();
    });
});

describe('Reglas de la magia: el clérigo y sus dominios (MJ cap. 3)', () => {
    const clerigo = clase({
        Id: 4, Nombre: 'Clérigo', Mod_salv_conjuros: 'Sabiduría',
        Conjuros: { Divinos: true, Dependientes_alineamiento: true, Dominio: true, Dominio_cantidad: 2 },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) })],
    });
    const dominios = [
        normalizeDominio({ Id: 5, Nombre: 'Bien', Oficial: true, Alineamientos: [{ Id: 1 }, { Id: 4 }, { Id: 7 }] }),
        normalizeDominio({ Id: 23, Nombre: 'Mal', Oficial: true, Alineamientos: [{ Id: 3 }, { Id: 6 }, { Id: 9 }] }),
        normalizeDominio({
            Id: 18, Nombre: 'Guerra', Oficial: true, Dotes: [
                { Id: 302, Nombre: 'Competencia con arma marcial', Id_extra: null, Extra_arma_deidad: true, Solo_sin_competencia: true },
                { Id: 4, Nombre: 'Soltura con un arma', Id_extra: null, Extra_arma_deidad: true, Solo_sin_competencia: false },
            ],
        }),
        // Antepasado venerado (Fes de Eberron): la competencia con la cimitarra doble o, si ya la tiene, la soltura.
        normalizeDominio({
            Id: 283, Nombre: 'Antepasado venerado', Oficial: true, Dotes: [
                { Id: 155, Nombre: 'Competencia con arma exótica', Id_extra: 300, Extra: 'Cimitarra doble de Valenar', Solo_sin_competencia: true },
                { Id: 4, Nombre: 'Soltura con un arma', Id_extra: 300, Extra: 'Cimitarra doble de Valenar', Solo_con_competencia: true },
            ],
        }),
        normalizeDominio({
            Id: 33, Nombre: 'Superchería', Oficial: true,
            Habilidades_claseas: [{ Id_habilidad: 13, Habilidad: 'Engañar', Id_extra: -1 }],
        }),
        normalizeDominio({ Id: 12, Nombre: 'Destrucción', Oficial: true, Especiales: [{ Id: 1762, Nombre: 'Castigar' }] }),
    ];
    // Las dos dotes de Guerra como las da la API: las dos eligen el arma de todo el catálogo; la competencia, solo de las que
    // cuentan como marciales (`Tipos_arma_del_extra`, tanda 8s).
    const deTodoElCatalogo = (id: number, nombre: string, tipos: number[]) => ({
        Id: id, Nombre: nombre,
        Extras_soportados: { Extra_arma: 1 },
        Extras_disponibles: { Armas: [{ Id: 0, Nombre: 'Elegir' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
        Tipos_arma_del_extra: tipos.map((Id) => ({ Id, Nombre: '' })),
    }) as any;
    const SENCILLA = 1, MARCIAL = 2, EXOTICA = 3;
    const dotesDeGuerra = [deTodoElCatalogo(302, 'Competencia con arma marcial', [MARCIAL]), deTodoElCatalogo(4, 'Soltura con un arma', [])];
    const armasDeGuerra = [
        { Id: 5, Nombre: 'Espada larga', Id_tipo_arma: MARCIAL },
        { Id: 56, Nombre: 'Espada bastarda', Id_tipo_arma: EXOTICA, Id_tipo_arma_alternativo: MARCIAL, Equivalentes: [126] },
        { Id: 126, Nombre: 'Katana', Id_tipo_arma: EXOTICA, Equivalentes: [56] },
        { Id: 61, Nombre: 'Látigo', Id_tipo_arma: EXOTICA },
        { Id: 12, Nombre: 'Maza pesada', Id_tipo_arma: SENCILLA },
    ] as any;
    const heironeous = {
        Id: 1, Nombre: 'Heironeous', Alineamiento: { Id: 3, Id_basico: 1, Nombre: 'Legal bueno' },
        Arma: { Id: 5, Nombre: 'Espada larga' }, Dominios: [], Oficial: true,
    } as unknown as DeidadDetalle;

    function preparar(alineamiento: string, deidad = 'No tener deidad'): NuevoPersonajeService {
        const service = crearServicio({ Sabiduria: 16 });
        service.setCatalogoHabilidades([{
            Id_habilidad: 13, Nombre: 'Engañar', Id_caracteristica: 6, Caracteristica: 'Carisma', Descripcion: '',
            Soporta_extra: false, Entrenada: false, Extras: [],
        }] as any);
        service.setCatalogoClases([clerigo]);
        service.setCatalogoDominios(dominios);
        service.setCatalogoDeidades([heironeous]);
        service.setCatalogoDotes(dotesDeGuerra);
        service.setCatalogoArmasDotes(armasDeGuerra);
        service.PersonajeCreacion.Alineamiento = alineamiento;
        service.PersonajeCreacion.Deidad = deidad;
        return service;
    }

    it('elige dos dominios, por el dato de la clase', () => {
        expect(preparar('Neutral bueno').obtenerDominiosPendientesSiguienteNivelClase(clerigo)?.cantidad).toBe(2);
    });

    it('un dominio de alineamiento solo si el suyo coincide: un clérigo neutral maligno no elige Bien', () => {
        const nombres = (alineamiento: string) => (preparar(alineamiento).obtenerDominiosPendientesSiguienteNivelClase(clerigo)?.opciones ?? [])
            .map((opcion) => opcion.nombre);
        expect(nombres('Neutral maligno')).toContain('Mal');
        expect(nombres('Neutral maligno')).not.toContain('Bien');
        expect(nombres('Neutral autentico')).not.toContain('Bien');
        expect(nombres('Neutral autentico')).not.toContain('Mal');
        expect(nombres('Legal bueno')).toContain('Bien');
    });

    it('el poder concedido de Guerra: competencia y Soltura con el arma predilecta de la deidad', () => {
        const service = preparar('Legal bueno', 'Heironeous');
        expect(service.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();

        const deGuerra = service.PersonajeCreacion.DotesContextuales
            .filter((dote) => (dote.Contexto as any)?.Origen === 'Dominio: Guerra')
            .map((dote) => [dote.Dote.Id, dote.Contexto.Id_extra, dote.Contexto.Extra]);
        expect(deGuerra).toEqual([[302, 5, 'Espada larga'], [4, 5, 'Espada larga']]);
        // Superchería: Engañar pasa a ser de clase.
        expect(service.PersonajeCreacion.Habilidades.find((h) => h.Nombre === 'Engañar')?.Clasea).toBeTrue();
    });

    it('la competencia de Guerra, solo si hace falta: con la espada bastarda ya es competente con la katana (tanda 8r)', () => {
        // La misma lectura que la API (`utils/competencias_con_armas.py`): las armas equivalentes cuentan (ECC, pág. 9).
        const deLaKatana = { ...heironeous, Id: 2, Nombre: 'Deidad de la katana', Arma: { Id: 126, Nombre: 'Katana' } } as DeidadDetalle;
        const service = preparar('Legal bueno', 'Deidad de la katana');
        service.setCatalogoDeidades([heironeous, deLaKatana]);
        (service.PersonajeCreacion as any).competencia_arma = [{ Id: 56, Nombre: 'Espada bastarda' }];
        expect(service.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();

        const deGuerra = service.PersonajeCreacion.DotesContextuales
            .filter((dote) => (dote.Contexto as any)?.Origen === 'Dominio: Guerra')
            .map((dote) => [dote.Dote.Id, dote.Contexto.Id_extra]);
        expect(deGuerra).toEqual([[4, 126]]);
    });

    describe('la competencia de Guerra, solo con un arma que cabe en la lista de su dote (MJ, pág. 93; tanda 8s)', () => {
        const deGuerra = (service: NuevoPersonajeService) => service.PersonajeCreacion.DotesContextuales
            .filter((dote) => (dote.Contexto as any)?.Origen === 'Dominio: Guerra')
            .map((dote) => [dote.Dote.Id, dote.Contexto.Id_extra]);
        const conDeidad = (nombre: string, arma: { Id: number; Nombre: string; }) => {
            const deidad = { ...heironeous, Id: 3, Nombre: nombre, Arma: arma } as DeidadDetalle;
            const service = preparar('Legal bueno', nombre);
            service.setCatalogoDeidades([heironeous, deidad]);
            return service;
        };

        it('Al-Ishtus, con el látigo (exótica), solo da la soltura; Aengrist, con la espada bastarda (cuenta como marcial), las dos', () => {
            const alIshtus = conDeidad('Al-Ishtus', { Id: 61, Nombre: 'Látigo' });
            expect(alIshtus.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();
            expect(deGuerra(alIshtus)).toEqual([[4, 61]]);

            const aengrist = conDeidad('Aengrist', { Id: 56, Nombre: 'Espada bastarda' });
            expect(aengrist.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();
            expect(deGuerra(aengrist)).toEqual([[302, 56], [4, 56]]);
        });

        it('E6 de la revisión del máster de la 8s: sin el catálogo de armas o sin la dote, no pone la competencia', () => {
            const sinArmas = conDeidad('Aengrist', { Id: 56, Nombre: 'Espada bastarda' });
            sinArmas.setCatalogoArmasDotes([]);
            expect(sinArmas.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();
            expect(deGuerra(sinArmas)).toEqual([[4, 56]]);

            const sinLaDote = preparar('Legal bueno', 'Heironeous');
            sinLaDote.setCatalogoDotes([dotesDeGuerra[1]]);
            expect(sinLaDote.aplicarSiguienteNivelClase(clerigo, null, [18, 33]).aplicado).toBeTrue();
            expect(deGuerra(sinLaDote)).toEqual([[4, 5]]);
        });
    });

    describe('Antepasado venerado: la competencia o, si ya la tiene, la soltura (C10 de la revisión del lote 1)', () => {
        const deAntepasado = (service: NuevoPersonajeService) => service.PersonajeCreacion.DotesContextuales
            .filter((dote) => (dote.Contexto as any)?.Origen === 'Dominio: Antepasado venerado')
            .map((dote) => [dote.Dote.Id, dote.Contexto.Id_extra]);
        const conCatalogo = () => {
            const service = preparar('Legal bueno');
            service.setCatalogoDotes([...dotesDeGuerra, deTodoElCatalogo(155, 'Competencia con arma exótica', [EXOTICA])]);
            return service;
        };

        it('sin la competencia, solo la competencia (la que da el dominio no cuenta para la soltura)', () => {
            const service = conCatalogo();
            expect(service.aplicarSiguienteNivelClase(clerigo, null, [283, 33]).aplicado).toBeTrue();
            expect(deAntepasado(service)).toEqual([[155, 300]]);
        });

        it('ya competente, solo la soltura', () => {
            const service = conCatalogo();
            (service.PersonajeCreacion as any).competencia_arma = [{ Id: 300, Nombre: 'Cimitarra doble de Valenar' }];
            expect(service.aplicarSiguienteNivelClase(clerigo, null, [283, 33]).aplicado).toBeTrue();
            expect(deAntepasado(service)).toEqual([[4, 300]]);
        });
    });

    it('las aptitudes del dominio pasan al personaje (Destrucción: Castigar)', () => {
        const service = preparar('Neutral autentico');
        service.aplicarSiguienteNivelClase(clerigo, null, [12, 33]);
        expect(service.PersonajeCreacion.Claseas.map((especial) => especial.Nombre)).toContain('Castigar');
    });

    it('un clérigo neutral de una deidad buena tampoco lanza conjuros malignos ni caóticos', () => {
        const service = preparar('Neutral autentico', 'Heironeous');
        const deClerigo = { Nivel_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 0, Espontaneo: false }] };
        service.setCatalogoConjuros([
            conjuro(201, 'Guía', 'Adivinación', deClerigo),
            { ...conjuro(202, 'Toque maligno', 'Nigromancia', deClerigo), Descriptores: [{ Id: 12, Nombre: 'Maligno' }] } as Conjuro,
            { ...conjuro(203, 'Desorden', 'Encantamiento', deClerigo), Descriptores: [{ Id: 21, Nombre: 'Caótico' }] } as Conjuro,
        ]);
        // Lo que dice el descriptor de alineamiento sale de su `Actitud` (caché `descriptores_conjuros` 3), no de su nombre.
        service.setCatalogoDescriptoresConjuros([
            { Id: 12, Nombre: 'Maligno', Actitud: { Id: 5, Nombre: 'Maligno' } },
            { Id: 21, Nombre: 'Caótico', Actitud: { Id: 3, Nombre: 'Caótico' } },
        ]);
        service.aplicarSiguienteNivelClase(clerigo, null, [33, 12]);
        expect(service.getConjurosSesionActual().entradas[0].elegiblesIds).toEqual([201]);
    });
});

describe('Reglas de la magia: aumento de lanzador de las clases de prestigio (GDM cap. 6)', () => {
    const mago = clase({
        Id: 9, Nombre: 'Mago', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Arcanos: true },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) })],
    });
    const clerigo = clase({
        Id: 4, Nombre: 'Clérigo', Mod_salv_conjuros: 'Sabiduría', Conjuros: { Divinos: true },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) })],
    });
    const psionico = clase({
        Id: 22, Nombre: 'Psiónico', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Psionicos: true, Conocidos_total: true },
        Desglose_niveles: [
            nivel(1, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 2, Conjuros_conocidos_total: 3 }),
            nivel(2, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 6, Conjuros_conocidos_total: 5 }),
        ],
    });
    const prestigio = (id: number, aumento: Record<string, any>) => clase({
        Id: id, Nombre: `Prestigio ${id}`, Prestigio: true, Aumenta_clase_lanzadora: true,
        Desglose_niveles: [nivel(1, { Aumentos_clase_lanzadora: [aumento] })],
    });

    function objetivoDelAumento(clases: Clase[], aumento: Record<string, any>): number[] {
        const service = crearServicio({ Inteligencia: 16, Sabiduria: 16 });
        const prestige = prestigio(500, aumento);
        service.setCatalogoClases([...clases, prestige]);
        clases.forEach((c) => {
            service.aplicarSiguienteNivelClase(c);
            service.cerrarSesionConjuros();
        });
        const resultado = service.aplicarSiguienteNivelClase(prestige);
        if (!resultado.aplicado)
            return (resultado.aumentosClaseLanzadoraPendientes?.[0]?.opciones ?? []).map((o) => o.idClase);
        return (service.getProgresionLanzadorPersistible()?.selecciones ?? []).map((s) => s.idClaseObjetivo);
    }

    it('el aumento arcano sube el mago, no el clérigo', () => {
        expect(objetivoDelAumento([mago, clerigo], { Id: 2, Nombre: 'Arcano', Arcanos: true })).toEqual([9]);
    });

    it('el aumento divino sube el clérigo, no el mago', () => {
        expect(objetivoDelAumento([mago, clerigo], { Id: 3, Nombre: 'Divino', Divinos: true })).toEqual([4]);
    });

    it('«cualquier clase lanzadora» deja elegir entre el mago y el clérigo', () => {
        expect(objetivoDelAumento([mago, clerigo], { Id: 1, Nombre: 'Cualquiera', Arcanos: true, Divinos: true }).sort()).toEqual([4, 9]);
    });

    it('el aumento de manifestador sube el psiónico (Manual de psiónica expandido)', () => {
        expect(objetivoDelAumento([mago, psionico], { Id: 4, Nombre: 'Manifestador', Psionicos: true })).toEqual([22]);
    });
});

// Tanda 10 de las reglas épicas: el aumento que pide una aptitud del nivel (`Id_especial_requerido`; los siervos de Orcus y
// de Demogorgon, dote adicional o +1 nivel de lanzador, *Libro de oscuridad vil*, pág. 72). Datos inventados.
describe('Reglas de la magia: el aumento de lanzador que pide una aptitud del nivel', () => {
    const mago = clase({
        Id: 9, Nombre: 'Mago', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Arcanos: true },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) })],
    });
    const opcion = (id: number, nombre: string, interno: number, especial: Record<string, any> = {}) => ({
        Especial: { Id: id, Nombre: nombre, ...especial }, Opcional: 2, Id_extra: null, Extra: '', Id_interno: interno,
    });
    const siervo = clase({
        Id: 470, Nombre: 'Siervo de prueba', Prestigio: true, Aumenta_clase_lanzadora: true,
        Desglose_niveles: [nivel(1, {
            Aumentos_clase_lanzadora: [{ Id: 1, Nombre: 'Aumenta una clase lanzadora', Arcanos: true, Divinos: true, Id_especial_requerido: 1 }],
            Especiales: [opcion(3033, 'Conjuros adicionales', 1, { Repetible: true }), opcion(5, 'Dote adicional', 2, { Otorga_dote: true })],
        })],
    });

    function servicio(conMago: boolean): NuevoPersonajeService {
        const service = crearServicio({ Inteligencia: 16 });
        service.setCatalogoClases([mago, siervo]);
        if (conMago) {
            service.aplicarSiguienteNivelClase(mago);
            service.cerrarSesionConjuros();
        }
        return service;
    }

    const claveDe = (service: NuevoPersonajeService, nombre: string) =>
        service.obtenerOpcionalesSiguienteNivelClase(siervo)[0].opciones.find((o) => o.nombre === nombre)!;

    it('con los conjuros, sube el mago; con la dote, no hay aumento', () => {
        const conConjuros = servicio(true);
        expect(conConjuros.aplicarSiguienteNivelClase(siervo, { 2: claveDe(conConjuros, 'Conjuros adicionales').clave }).aplicado).toBeTrue();
        expect((conConjuros.getProgresionLanzadorPersistible()?.selecciones ?? []).map((s) => [s.idClaseObjetivo, s.indiceAumento])).toEqual([[9, 1]]);

        const conDote = servicio(true);
        expect(conDote.aplicarSiguienteNivelClase(siervo, { 2: claveDe(conDote, 'Dote adicional').clave }).aplicado).toBeTrue();
        expect(conDote.getProgresionLanzadorPersistible()?.selecciones ?? []).toEqual([]);
    });

    it('sin una clase lanzadora, los conjuros no se pueden elegir, con su motivo', () => {
        const service = servicio(false);
        const conjuros = claveDe(service, 'Conjuros adicionales');
        expect(conjuros.bloqueada).toBeTrue();
        expect(conjuros.motivo).toContain('clase lanzadora');
        expect(claveDe(service, 'Dote adicional').bloqueada).toBeFalsy();
    });

    it('la tabla dice qué aptitud decide el aumento', () => {
        const service = servicio(true);
        const filas = service.filasDeLaTablaDeClase(siervo, 1);
        expect(filas.filter((f) => f.decideAumentoLanzador).map((f) => f.id)).toEqual([3033]);
        // Repetible (una por nivel): el reciclaje de otro nivel la puede poner aunque la tenga (E5).
        expect(filas.filter((f) => f.repetible).map((f) => f.id)).toEqual([3033]);
    });

    // E5 de la revisión del máster de la tanda 10: su grupo se recicla (MJ II, págs. 194-195), con el aumento.
    it('el reciclaje de su grupo quita y vuelve a poner el aumento, con su elección en el nivel', () => {
        const service = servicio(true);
        service.aplicarSiguienteNivelClase(siervo, { 2: claveDe(service, 'Conjuros adicionales').clave });
        expect(service.aumentoDeLanzadorQuePideUnaAptitud(470, 1, [1, 2])).toEqual({ indice: 1, requerido: 1, idClaseObjetivo: 9, opciones: [{ idClase: 9, nombre: 'Mago' }] });
        // El registro de una ficha guardada lo apunta en su nivel (en la creación, lo apunta la entrada al guardar).
        const nivelDelSiervo = (service.PersonajeCreacion.Orden_niveles ?? []).find((n) => n.idClase === 470)!;
        nivelDelSiervo.elecciones = [...(nivelDelSiervo.elecciones ?? []), { tipo: 'aumento_lanzador', idElemento: 9, valor: 1 }];
        const eleccionesDelNivel = () => nivelDelSiervo.elecciones ?? [];

        const bonusDelMago = () => (service as any).obtenerBonusNivelLanzadorClase('Mago');
        const conElAumento = bonusDelMago();
        expect(service.cambiarAumentoDeLanzador(470, 1, 1, 9, false)).toBeTrue();
        expect(service.getProgresionLanzadorPersistible()).toBeNull();
        // Lo que sumaba al nivel de lanzador del mago se resta, sin bajar de 0.
        expect(bonusDelMago()).toBe(Math.max(0, conElAumento - 1));
        expect(eleccionesDelNivel().filter((e) => e.tipo === 'aumento_lanzador')).toEqual([]);
        expect(service.aumentoDeLanzadorQuePideUnaAptitud(470, 1, [1, 2])?.idClaseObjetivo).toBe(0);
        // Sin él, no hay nada que quitar.
        expect(service.cambiarAumentoDeLanzador(470, 1, 1, 9, false)).toBeFalse();

        expect(service.cambiarAumentoDeLanzador(470, 1, 1, 9, true)).toBeTrue();
        expect((service.getProgresionLanzadorPersistible()?.selecciones ?? []).map((s) => [s.idClaseObjetivo, s.indiceAumento])).toEqual([[9, 1]]);
        expect(eleccionesDelNivel().filter((e) => e.tipo === 'aumento_lanzador').map((e) => [e.idElemento, e.valor])).toEqual([[9, 1]]);
    });

    it('el aumento del grupo es el que pide una de sus aptitudes, no el primero que pide alguna (como la API)', () => {
        const doble = clase({
            Id: 471, Nombre: 'Siervo con dos aumentos', Prestigio: true, Aumenta_clase_lanzadora: true,
            Desglose_niveles: [nivel(1, {
                Aumentos_clase_lanzadora: [
                    { Id: 1, Nombre: 'El de otra aptitud', Arcanos: true, Divinos: true, Id_especial_requerido: 7 },
                    { Id: 2, Nombre: 'El del grupo', Arcanos: true, Divinos: true, Id_especial_requerido: 1 },
                ],
                Especiales: [opcion(3033, 'Conjuros adicionales', 1, { Repetible: true }), opcion(5, 'Dote adicional', 2, { Otorga_dote: true })],
            })],
        });
        const service = crearServicio({ Inteligencia: 16 });
        service.setCatalogoClases([mago, doble]);
        const aumento = service.aumentoDeLanzadorQuePideUnaAptitud(471, 1, [1, 2]);
        expect([aumento?.indice, aumento?.requerido]).toEqual([2, 1]);
        expect(service.aumentoDeLanzadorQuePideUnaAptitud(471, 1, [2])).toBeNull();
    });

    it('el hueco del grupo ofrece la dote sin el aumento, y no si aprendió conjuros con él', () => {
        const service = servicio(true);
        service.aplicarSiguienteNivelClase(siervo, { 2: claveDe(service, 'Conjuros adicionales').clave });
        const hueco = () => huecosDeRasgo(service).find((h) => h.idClase === 470 && h.grupo === 2)!;
        const dote = hueco().opciones.find((o) => o.especial?.id === 5)!;
        expect(hueco().motivo).toBeNull();
        expect(dote.motivo).toBeNull();
        expect(dote.aumento).toEqual({ gana: false, indice: 1, idClaseObjetivo: 9, claseObjetivo: 'Mago' });
        const entrada = {
            niveles: [{ idClase: 9, nivelClase: 1, elecciones: [] }, { idClase: 470, nivelClase: 1, elecciones: [{ tipo: 'aumento_lanzador', idElemento: 9, valor: 1 }] }],
            progresionLanzador: { selecciones: [{ idClaseAplicada: 470, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 9 }] },
        } as unknown as PersonajeCreateRequestDto;
        const ficha = fichaConElRasgo(entrada, { tipo: 'rasgo', hueco: hueco(), pone: dote, doteElegida: null, cambios: [] });
        expect(ficha.progresionLanzador?.selecciones).toEqual([]);
        expect(ficha.niveles![1].elecciones).toEqual([]);

        // Con un conjuro de mago aprendido en ese nivel (su registro), quitarlo lo rompería.
        (service.PersonajeCreacion.Orden_niveles ?? []).find((n) => n.idClase === 470)!.elecciones!.push({ tipo: 'conjuro', idElemento: 77, idExtra: 9 });
        expect(hueco().opciones.find((o) => o.especial?.id === 5)!.motivo).toContain('aprendió conjuros de mago');
    });

    it('los conocidos de más que da el aumento que gana salen de la tabla de su clase objetivo', () => {
        const hechicero = clase({
            Id: 12, Nombre: 'Hechicero', Mod_salv_conjuros: 'Carisma', Conjuros: { Arcanos: true, Conocidos_nivel_a_nivel: true },
            Desglose_niveles: [
                nivel(1, { Conjuros_diarios: diarios(5, 3), Conjuros_conocidos_nivel_a_nivel: diarios(4, 2) }),
                nivel(2, { Conjuros_diarios: diarios(6, 4), Conjuros_conocidos_nivel_a_nivel: diarios(5, 2) }),
            ],
        });
        const service = crearServicio({ Carisma: 16 });
        service.setCatalogoClases([hechicero, siervo]);
        service.aplicarSiguienteNivelClase(hechicero);
        service.cerrarSesionConjuros();
        service.aplicarSiguienteNivelClase(siervo, { 2: claveDe(service, 'Dote adicional').clave });
        expect(service.aumentoDeLanzadorQuePideUnaAptitud(470, 1, [1, 2])?.opciones).toEqual([{ idClase: 12, nombre: 'Hechicero' }]);
        expect(service.conocidosDeUnNivelDeLanzadorMas(470, 1, 1, 12)).toEqual([{ nivelConjuro: 0, cantidad: 1, niveles: [0] }]);
    });
});

// Tanda 10: las dotes que da una aptitud con cada extra de otra dote (*Lanzamiento crítico*), y no si la perdió por una ex
// clase (`Perdida_por`), como la API. Datos inventados.
describe('Las dotes derivadas de una aptitud (Lanzamiento crítico)', () => {
    function servicio(perdida: boolean): NuevoPersonajeService {
        const service = crearServicio({ Destreza: 16 });
        const s = service as any;
        spyOn(s, 'especialesNivelDeLasTablasDeClases').and.returnValue([{ Especial: {
            Id: 1900, Nombre: 'Lanzamiento crítico',
            Dotes_derivadas: [{ Dote: { Id: 6, Nombre: 'Crítico mejorado' }, Dote_origen: { Id: 4, Nombre: 'Soltura con un arma' }, Solo_arrojadizas: true }],
        } }]);
        spyOn(s, 'doteDelCatalogo').and.callFake((id: number) => ({ Id: id, Nombre: id === 6 ? 'Crítico mejorado' : 'Soltura con un arma' }));
        s.catalogoArmasConTipo = [{ Id: 5, Nombre: 'Daga', Arrojadiza: true }];
        const pj = service.PersonajeCreacion as any;
        pj.Claseas = [{ Id: 1900, Nombre: 'Lanzamiento crítico', ...(perdida ? { Perdida_por: ['Ex lanzador maestro'] } : {}) }];
        pj.DotesContextuales = [{ Dote: { Id: 4, Nombre: 'Soltura con un arma' }, Contexto: { Entidad: 'personaje', Id_extra: 5, Extra: 'Daga', Origen: 'Nivel 1' } }];
        service.sincronizarDotesDerivadas();
        return service;
    }

    it('da Crítico mejorado con la daga de su Soltura', () => {
        const derivadas = ((servicio(false).PersonajeCreacion as any).DotesContextuales as any[]).filter((d) => d.Contexto?.Derivada_de);
        expect(derivadas.map((d) => [d.Dote.Id, d.Contexto.Id_extra, d.Contexto.Origen])).toEqual([[6, 5, 'Lanzamiento crítico']]);
    });

    it('con la aptitud perdida por una ex clase, no da nada', () => {
        expect(((servicio(true).PersonajeCreacion as any).DotesContextuales as any[]).some((d) => d.Contexto?.Derivada_de)).toBeFalse();
    });
});

describe('Reglas de la magia: nivel de lanzador, característica mínima y puntos de poder', () => {
    const paladin = clase({
        Id: 11, Nombre: 'Paladín', Mod_salv_conjuros: 'Sabiduría', Conjuros: { Divinos: true, Nivel_lanzador_divisor: 2 },
        Desglose_niveles: Array.from({ length: 8 }, (_v, i) => nivel(i + 1, { Conjuros_diarios: i < 3 ? diarios() : diarios(-1, i < 5 ? 0 : 1) })),
    });

    function conPaladin(sabiduria: number, nivelClase: number): NuevoPersonajeService {
        const service = crearServicio({ Sabiduria: sabiduria });
        service.setCatalogoClases([paladin]);
        service.PersonajeCreacion.desgloseClases = [{ Id: 11, Nombre: 'Paladín', Nivel: nivelClase }];
        return service;
    }

    it('paladín 4: nivel de lanzador 2 (la mitad de su nivel, MJ cap. 3); paladín 8: 4', () => {
        expect((conPaladin(12, 4) as any).resolverNivelLanzadorMaximoPorTipo('divino')).toBe(2);
        expect((conPaladin(12, 8) as any).resolverNivelLanzadorMaximoPorTipo('divino')).toBe(4);
        expect((conPaladin(12, 3) as any).resolverNivelLanzadorMaximoPorTipo('divino')).toBe(0);
        const resumen = calcularNivelesLanzadorPersonaje(conPaladin(12, 8).PersonajeCreacion, [paladin]);
        expect(resumen[0].nivelLanzador).toBe(4);
    });

    it('paladín 4 con Sab 11 no lanza nada (0 de la tabla y ninguno adicional), así que no cuenta como lanzador', () => {
        expect((conPaladin(11, 4) as any).resolverNivelLanzadorMaximoPorTipo('divino')).toBe(0);
        expect((conPaladin(12, 4) as any).resolverNivelConjuroMaximoPorTipo('divino')).toBe(1);
    });

    it('mago 3 con Int 11 no lanza conjuros de nivel 2 para los prerrequisitos; con Int 12, sí (10 + nivel)', () => {
        const mago = clase({
            Id: 9, Nombre: 'Mago', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Arcanos: true },
            Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) }),
                nivel(3, { Conjuros_diarios: diarios(4, 2, 1) })],
        });
        const nivelMaximo = (inteligencia: number) => {
            const service = crearServicio({ Inteligencia: inteligencia });
            service.setCatalogoClases([mago]);
            service.PersonajeCreacion.desgloseClases = [{ Id: 9, Nombre: 'Mago', Nivel: 3 }];
            return (service as any).resolverNivelConjuroMaximoPorTipo('arcano');
        };
        expect(nivelMaximo(11)).toBe(1);
        expect(nivelMaximo(12)).toBe(2);
    });

    const psionico = clase({
        Id: 22, Nombre: 'Psiónico', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Psionicos: true, puede_elegir_especialidad: true },
        Desglose_niveles: [
            nivel(1, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 2 }),
            nivel(2, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 6 }),
        ],
    });

    function conPsionico(inteligencia: number, bonus = 0): NuevoPersonajeService {
        const service = crearServicio({ Inteligencia: inteligencia });
        service.setCatalogoClases([psionico]);
        service.PersonajeCreacion.desgloseClases = [{ Id: 22, Nombre: 'Psiónico', Nivel: 1 }];
        if (bonus > 0)
            (service as any).incrementarBonusNivelLanzadorClase('Psiónico', bonus);
        return service;
    }

    it('psiónico 1 con Int 16: 2 de la tabla y 1 adicional (MPE tabla 2-1)', () => {
        expect((conPsionico(16) as any).resolverReservaPsionicaActual()).toBe(3);
    });

    it('con la característica en 9 o menos no manifiesta ni cuenta su reserva', () => {
        expect((conPsionico(9) as any).resolverReservaPsionicaActual()).toBe(0);
        expect((conPsionico(9) as any).resolverNivelPoderPsionicoMaximo()).toBe(0);
    });

    it('si ya manifiesta poderes del nivel más alto de la tabla de su clase, con la característica que piden', () => {
        // La tabla del psiónico de prueba llega al nivel 1 de poder: con Int 11 lo manifiesta; con 10, no.
        expect([10, 11].map((inteligencia) => (conPsionico(inteligencia) as any).resolverNivelPoderPsionicoMaximo())).toEqual([0, 1]);
        expect([10, 11].map((inteligencia) => (conPsionico(inteligencia) as any).manifiestaPoderesDeSuNivelMaximo())).toEqual([false, true]);
    });

    it('la reserva de los prerrequisitos cuenta los aumentos de prestigio: psiónico 1 con un aumento, como uno de nivel 2', () => {
        // 6 de la tabla de nivel 2 y ⌊3 × 2 / 2⌋ = 3 adicionales.
        expect((conPsionico(16, 1) as any).resolverReservaPsionicaActual()).toBe(9);
    });

    describe('los puntos de poder adicionales pasado el 20 (MPE, pág. 33; H1 de la revisión del máster)', () => {
        // Un psiónico de 20 filas (puntos de la fila = nivel × 10) con sus filas épicas, que copian la 20 (R9).
        const epico = clase({
            Id: 23, Nombre: 'Psiónico épico', Mod_salv_conjuros: 'Inteligencia', Conjuros: { Psionicos: true },
            Dote_epica_cada: 3, Nivel_max_epico: 40,
            Desglose_niveles: [
                ...Array.from({ length: 20 }, (_, i) => nivel(i + 1, {
                    nivel_max_poder_accesible_nivel_lanzadorPsionico: Math.ceil((i + 1) / 2), Reserva_psionica: (i + 1) * 10,
                })),
                ...Array.from({ length: 20 }, (_, i) => ({
                    Nivel: i + 21, Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' },
                    nivel_max_poder_accesible_nivel_lanzadorPsionico: 10, Reserva_psionica: 200,
                })),
            ],
        });

        function reserva(nivelClase: number, bonus = 0): number {
            const service = crearServicio({ Inteligencia: 30 });
            service.setCatalogoClases([epico]);
            service.PersonajeCreacion.desgloseClases = [{ Id: 23, Nombre: 'Psiónico épico', Nivel: nivelClase }];
            if (bonus > 0)
                (service as any).incrementarBonusNivelLanzadorClase('Psiónico épico', bonus);
            return (service as any).resolverReservaPsionicaActual();
        }

        it('un psiónico 25 con Int 30 tiene 100 adicionales (los de un manifestador 20), no 125', () => {
            expect(reserva(25)).toBe(200 + 100);
        });

        it('un psiónico 20 con 5 aumentos de prestigio, también 100', () => {
            expect(reserva(20, 5)).toBe(200 + 100);
        });

        it('dentro de la tabla, ½ × modificador × nivel de manifestador, como siempre', () => {
            expect(reserva(12)).toBe(120 + 60);
            expect(reserva(15, 3)).toBe(180 + 90);
        });
    });

    it('el psiónico aprende los poderes de su disciplina y los de la lista común, sin disciplina prohibida', () => {
        const service = crearServicio({ Inteligencia: 16 });
        const psionicoConLista = clase({
            ...psionico, Conjuros: { Psionicos: true, puede_elegir_especialidad: true, Conocidos_total: true },
            Desglose_niveles: [nivel(1, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 2, Conjuros_conocidos_total: 3 })],
        });
        service.setCatalogoClases([psionicoConLista]);
        service.setCatalogoConjuros([
            { ...conjuro(301, 'Común de telepatía', '', { Nivel_clase: [{ Id_clase: 22, Clase: 'Psiónico', Nivel: 1, Espontaneo: false }] }), Disciplina: { Id: 6, Nombre: 'Telepatía' } } as Conjuro,
            conjuro(302, 'Del vidente', '', { Nivel_disciplinas: [{ Id_disciplina: 1, Disciplina: 'Psicodetección', Nivel: 1, Espontaneo: false }] }),
            conjuro(303, 'Del telépata', '', { Nivel_disciplinas: [{ Id_disciplina: 6, Disciplina: 'Telepatía', Nivel: 1, Espontaneo: false }] }),
        ]);
        service.aplicarSiguienteNivelClase(psionicoConLista);
        service.aplicarEspecialidadMagicaClase(psionicoConLista, 1, { psionica: { disciplinaEspecialistaId: 1, disciplinaProhibidaId: null } }, [], [
            { Id: 1, Nombre: 'Psicodetección', Nombre_especial: 'Vidente', Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 },
        ]);
        service.refrescarSesionConjurosPorEspecialidad();

        expect(service.filtrarConjurosDisponibles().map((c) => c.Id).sort()).toEqual([301, 302]);
    });

    it('la disciplina del psiónico le hace de clase sus habilidades, también la personalizada (Manual de psiónica expandido, pág. 30)', () => {
        const service = crearServicio({ Inteligencia: 16 });
        const de = (Id: number, Nombre: string, ids: Record<string, unknown>, Habilidad: string) => ({ ...ids, Habilidad, Id_extra: -1, Disciplina: { Id, Nombre } });
        const conDisciplinas = clase({
            ...psionico, Conjuros: { Psionicos: true, puede_elegir_especialidad: true, Conocidos_total: true },
            Habilidades: { Base: [{ Id_habilidad: 8, Habilidad: 'Concentración', Id_extra: -1 }], Custom: [], Por_disciplina: [
                de(3, 'Psicocinesis', { Id_habilidad_custom: 2 }, 'Autohipnosis'), de(3, 'Psicocinesis', { Id_habilidad: 22 }, 'Intimidar'),
                de(1, 'Psicodetección', { Id_habilidad: 6 }, 'Avistar')] },
            Desglose_niveles: [nivel(1, { nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica: 2, Conjuros_conocidos_total: 3 })],
        });
        service.setCatalogoClases([conDisciplinas]);
        service.aplicarSiguienteNivelClase(conDisciplinas);
        const deClase = () => service.PersonajeCreacion.Habilidades.filter((h) => h.Clasea).map((h) => h.Nombre).sort();
        expect(deClase()).toEqual(['Concentración']);
        const disciplina = (Id: number, Nombre: string) => ({ Id, Nombre, Nombre_especial: Nombre, Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 });
        service.aplicarEspecialidadMagicaClase(conDisciplinas, 1, { psionica: { disciplinaEspecialistaId: 3, disciplinaProhibidaId: null } }, [],
            [disciplina(1, 'Psicodetección'), disciplina(3, 'Psicocinesis')]);
        expect(deClase()).toEqual(['Autohipnosis', 'Concentración', 'Intimidar']);
        expect(service.PersonajeCreacion.Habilidades.find((h) => h.Nombre === 'Autohipnosis')?.Custom).toBeTrue();
        expect(service.habilidadesDeClaseDeLaClase(conDisciplinas).map((ref) => ref['Id_habilidad'])).toEqual([8, 22]);
    });
});

// Las clases propias (guía `docs/publica/CLASES_PROPIAS_FRONT.md`): escuela fija, aptitudes según el alineamiento, listas
// de conjuros por aptitud, niveles de conjuro con requisito y el cambio de tamaño. Datos inventados: nada va por nombre.
describe('Clases propias: lo que dicen los datos de la clase y de sus aptitudes', () => {
    const LIBRO = { Nivel_cero_completo: false, Iniciales: 3, Iniciales_suman_caracteristica: false, Por_nivel: 2 };
    const BUENO = { Id_actitud: 4, Actitud: 'Bueno', Opcional: 0, Frase: 'Cualquier alineamiento bueno' };

    function especialNivel(id: number, nombre: string, opcional = 0, especial: Record<string, any> = {}): Record<string, any> {
        return { Especial: { Id: id, Nombre: nombre, ...especial }, Opcional: opcional, Id_extra: null, Extra: '', Id_interno: 0 };
    }

    function claseConLibro(raw: Record<string, any>, especiales: Record<string, any>[] = []): Clase {
        return clase({
            Id: 80, Nombre: 'Lanzador de prueba', Mod_salv_conjuros: 'Inteligencia',
            ...raw,
            Conjuros: { Arcanos: true, Libro: LIBRO, ...(raw['Conjuros'] ?? {}) },
            Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1, 1), Especiales: especiales })],
        });
    }

    const deLaClase = (n: number) => ({ Nivel_clase: [{ Id_clase: 80, Clase: 'Lanzador de prueba', Nivel: n, Espontaneo: false }] });

    function aniadibles(claseObjetivo: Clase, catalogo: Conjuro[]): number[] {
        const service = crearServicio({ Inteligencia: 16 });
        service.setCatalogoClases([claseObjetivo]);
        service.setCatalogoConjuros(catalogo);
        expect(service.aplicarSiguienteNivelClase(claseObjetivo).aplicado).toBeTrue();
        return service.conjurosAniadiblesAlLibro(claseObjetivo).map((item) => Number(item.conjuro.Id)).sort();
    }

    describe('la escuela fija de la clase (Conjuros.Escuela_especialista)', () => {
        const fija = { Id: 9, Nombre: 'Escuela propia', Nombre_esp: 'Especialista propio' };
        const escuelas = [
            { Id: 3, Nombre: 'Conjuración', Nombre_especial: 'Conjurador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 5, Nombre: 'Evocación', Nombre_especial: 'Evocador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 6, Nombre: 'Ilusión', Nombre_especial: 'Ilusionista', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 9, Nombre: 'Escuela propia', Nombre_especial: 'Especialista propio', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2, Oficial: false },
        ];
        const conFija = claseConLibro({ Conjuros: { puede_elegir_especialidad: false, Escuela_especialista: fija } });

        it('pide la especialidad aunque la clase no la elija, con la escuela fija', () => {
            const service = crearServicio({ Inteligencia: 16 });
            expect(service.getEspecialidadMagicaPendiente(conFija, 1)).toEqual({ requiereArcano: true, requierePsionico: false, escuelaFija: fija });
            expect(service.getEspecialidadMagicaPendiente(claseConLibro({}), 1)).toBeNull();
        });

        it('guarda la escuela fija como especialidad (para idEspArcana) aunque no se elija, y sus prohibidas', () => {
            const service = crearServicio({ Inteligencia: 16 });
            const resultado = service.aplicarEspecialidadMagicaClase(conFija, 1, {
                arcana: { especializar: false, escuelaEspecialistaId: null, escuelasProhibidasIds: [3, 5] },
            }, escuelas, []);
            expect(resultado.aplicado).toBeTrue();
            expect(service.PersonajeCreacion.Escuela_especialista).toEqual({ Nombre: 'Escuela propia', Calificativo: 'Especialista propio' });
            expect(service.PersonajeCreacion.Escuelas_prohibidas).toEqual([{ Nombre: 'Conjuración' }, { Nombre: 'Evocación' }]);
        });

        it('pide tantas prohibidas como diga la escuela fija y que esté en el catálogo', () => {
            const service = crearServicio({ Inteligencia: 16 });
            expect(service.aplicarEspecialidadMagicaClase(conFija, 1, {
                arcana: { especializar: true, escuelaEspecialistaId: 3, escuelasProhibidasIds: [5] },
            }, escuelas, []).aplicado).toBeFalse();
            expect(service.aplicarEspecialidadMagicaClase(conFija, 1, {
                arcana: { especializar: true, escuelaEspecialistaId: null, escuelasProhibidasIds: [3, 5] },
            }, escuelas.filter((escuela) => escuela.Id !== 9), []).razon).toBe('No se encuentra la escuela Escuela propia en el catálogo de escuelas.');
        });
    });

    describe('las aptitudes opcionales según el alineamiento (Prerrequisitos de actitud)', () => {
        const conSendas = claseConLibro({}, [
            especialNivel(50, 'Senda buena', 1, { Prerrequisitos: { actitud_requerido: [BUENO], actitud_prohibido: [] } }),
            especialNivel(51, 'Senda libre', 1),
        ]);

        it('la que no permite su alineamiento sale bloqueada con su motivo y no se puede elegir', () => {
            const service = crearServicio({ Inteligencia: 16 });
            service.setCatalogoClases([conSendas]);
            service.PersonajeCreacion.Alineamiento = 'Caotico maligno';
            const [grupo] = service.obtenerOpcionalesSiguienteNivelClase(conSendas);
            expect(grupo.opciones.map((opcion) => [opcion.nombre, !!opcion.bloqueada, opcion.motivo ?? ''])).toEqual([
                ['Senda buena', true, 'No cumple: Cualquier alineamiento bueno'],
                ['Senda libre', false, ''],
            ]);
            expect(service.aplicarSiguienteNivelClase(conSendas, { [grupo.grupo]: grupo.opciones[0].clave }).aplicado).toBeFalse();
        });

        it('con el alineamiento que pide, se puede elegir', () => {
            const service = crearServicio({ Inteligencia: 16 });
            service.setCatalogoClases([conSendas]);
            service.PersonajeCreacion.Alineamiento = 'Legal bueno';
            const [grupo] = service.obtenerOpcionalesSiguienteNivelClase(conSendas);
            expect(grupo.opciones.every((opcion) => !opcion.bloqueada)).toBeTrue();
            expect(service.aplicarSiguienteNivelClase(conSendas, { [grupo.grupo]: grupo.opciones[0].clave }).aplicado).toBeTrue();
            expect(service.PersonajeCreacion.Claseas.map((especial) => especial.Nombre)).toEqual(['Senda buena']);
        });
    });

    describe('la lista de conjuros de una aptitud (Conjuros.Listado_por_especial)', () => {
        const catalogo = [
            conjuro(201, 'De la clase', 'Evocación', deLaClase(1)),
            conjuro(202, 'De la senda', 'Evocación', {}),
        ];
        const listas = {
            Conjuros: {
                Listado: [{ Id: 201, Nombre: 'De la clase', Nivel: 1, Espontaneo: false }],
                Listado_por_especial: [{ Id: 202, Nombre: 'De la senda', Nivel: 1, Espontaneo: false, Especial: { Id: 60, Nombre: 'Senda' }, Extra: null }],
            },
        };

        it('sin la aptitud, solo los de la clase; con ella, también los suyos (al subir de nivel y en la tienda del libro)', () => {
            expect(aniadibles(claseConLibro(listas), catalogo)).toEqual([201]);
            expect(aniadibles(claseConLibro(listas, [especialNivel(60, 'Senda')]), catalogo)).toEqual([201, 202]);
        });
    });

    describe('los niveles de conjuro con requisito (Conjuros.Niveles_con_requisito)', () => {
        const catalogo = [
            conjuro(211, 'De primero', 'Evocación', deLaClase(1)),
            conjuro(212, 'De segundo', 'Evocación', deLaClase(2)),
        ];
        const requisito = { Conjuros: { Niveles_con_requisito: [{ Nivel: 2, Especial: { Id: 70, Nombre: 'Implante' }, Dote: null }] } };

        it('sin la aptitud no ofrece conjuros de ese nivel; con ella, sí', () => {
            expect(aniadibles(claseConLibro(requisito), catalogo)).toEqual([211]);
            expect(aniadibles(claseConLibro(requisito, [especialNivel(70, 'Implante')]), catalogo)).toEqual([211, 212]);
        });
    });

    describe('el cambio de tamaño de una aptitud (Modificadores.Tamano_pasos)', () => {
        const tamanos = [
            { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0, Modificador_esconderse: 0, Multiplicador_carga: 1, Espacio: 5, Alcance: 5, Alcance_largo: 5 },
            { Id: 2, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4, Modificador_esconderse: -4, Multiplicador_carga: 2, Espacio: 10, Alcance: 10, Alcance_largo: 5 },
        ];

        it('pasa a Grande: CA, presa, espacio y alcance del tamaño nuevo', () => {
            const service = crearServicio({ Inteligencia: 16 });
            service.setCatalogoTamanos(tamanos);
            const grande = claseConLibro({}, [especialNivel(90, 'Aptitud grande', 0, { Modificadores: { Tamano_pasos: 1 } })]);
            service.setCatalogoClases([grande]);
            expect(service.PersonajeCreacion.Espacio).toBe(5);
            const caAntes = service.PersonajeCreacion.Ca;
            expect(service.aplicarSiguienteNivelClase(grande).aplicado).toBeTrue();
            const pj = service.PersonajeCreacion;
            expect(pj.Tamano_efectivo).toEqual(jasmine.objectContaining({
                nombre: 'Grande', pasos: 1, base: { Id: 1, Nombre: 'Mediano' }, origenes: [{ origen: 'Aptitud grande', pasos: 1, tipo: 'aptitud' }],
            }));
            expect(pj.Espacio).toBe(10);
            expect(pj.Alcance).toBe(10);
            expect(pj.Ca).toBe(caAntes - 1);
            expect(pj.Presa).toBe(4);
        });

        it('las columnas de características de la aptitud van a las características (Fue +2 y Des −2 al agrandarse)', () => {
            const service = crearServicio({ Inteligencia: 16, Fuerza: 14, Destreza: 12 });
            service.setCatalogoTamanos(tamanos);
            const grande = claseConLibro({}, [especialNivel(92, 'Aptitud grande', 0, {
                Modificadores: { Tamano_pasos: 1, Fuerza: 2, Destreza: -2, Constitucion: 0 },
            })]);
            service.setCatalogoClases([grande]);
            expect(service.aplicarSiguienteNivelClase(grande).aplicado).toBeTrue();

            const pj = service.PersonajeCreacion;
            expect([pj.Fuerza, pj.ModFuerza, pj.Destreza, pj.ModDestreza]).toEqual([16, 3, 10, 0]);
            expect(pj.CaracteristicasVarios.Fuerza).toEqual([{ valor: 2, origen: 'Especial: Aptitud grande' }]);
            // Un recálculo posterior (una ventaja, una plantilla) no la cuenta dos veces.
            service.recalcularEfectosVentajas();
            expect([service.PersonajeCreacion.Fuerza, service.PersonajeCreacion.Destreza]).toEqual([16, 10]);
            // La presa del tamaño nuevo (+4) con la Fuerza nueva (+3).
            expect(service.PersonajeCreacion.Presa).toBe(7);
        });

        it('sin aptitudes que lo cambien, el de la raza', () => {
            const service = crearServicio({ Inteligencia: 16 });
            service.setCatalogoTamanos(tamanos);
            const normal = claseConLibro({}, [especialNivel(91, 'Aptitud normal')]);
            service.setCatalogoClases([normal]);
            service.aplicarSiguienteNivelClase(normal);
            expect(service.PersonajeCreacion.Tamano_efectivo?.nombre).toBe('Mediano');
            expect(service.PersonajeCreacion.Presa).toBe(0);
        });
    });
});

// Las mismas reglas con las respuestas reales de la API de desarrollo (`src/testing/clases-propias-api.ts`): el
// magiingeniero, el convocador divino y el guardaespaldas tal como los devuelve `GET /clases/<id>`.
describe('Clases propias con las respuestas reales de la API', () => {
    const magiingeniero = normalizeClase(MAGIINGENIERO_API);
    const convocador = normalizeClase(CONVOCADOR_DIVINO_API);
    const guardaespaldas = normalizeClase(GUARDAESPALDAS_API);
    const escuelas = (ESCUELAS_API as any[]).map((raw) => normalizeEscuela(raw));
    const tamanos = (TAMANOS_API as any[]).map((raw) => normalizeTamano(raw));
    const MEDIANO = tamanos.find((tamano) => tamano.Nombre === 'Mediano')!;

    describe('el magiingeniero: escuela fija y el 7.º ligado a una dote', () => {
        it('la especialidad viene fija (la de la clase, homebrew) aunque la clase diga también que puede elegirla', () => {
            const service = crearServicio({ Inteligencia: 16 });
            const pendiente = service.getEspecialidadMagicaPendiente(magiingeniero, 1)!;
            expect(pendiente.escuelaFija).toEqual(magiingeniero.Conjuros.Escuela_especialista!);
            expect(pendiente.requierePsionico).toBeFalse();
            const fija = service.escuelaFijaEnCatalogo(pendiente, escuelas)!;
            expect([fija.Nombre, fija.Oficial, fija.Prohibidas_al_especializarse]).toEqual([pendiente.escuelaFija!.Nombre, false, 2]);
        });

        it('solo se eligen las prohibidas que pide la escuela, nunca una que no se puede prohibir', () => {
            const idFija = magiingeniero.Conjuros.Escuela_especialista!.Id;
            const prohibibles = escuelas.filter((escuela) => escuela.Id > 0 && escuela.Prohibible && escuela.Especializable && escuela.Id !== idFija);
            const noProhibible = escuelas.find((escuela) => escuela.Id > 0 && escuela.Especializable && !escuela.Prohibible)!;
            const aplicar = (ids: number[]) => {
                const service = crearServicio({ Inteligencia: 16 });
                const resultado = service.aplicarEspecialidadMagicaClase(magiingeniero, 1, {
                    arcana: { especializar: false, escuelaEspecialistaId: null, escuelasProhibidasIds: ids },
                }, escuelas, []);
                return { resultado, pj: service.PersonajeCreacion };
            };

            const bien = aplicar([prohibibles[0].Id, prohibibles[1].Id]);
            expect(bien.resultado.aplicado).toBeTrue();
            expect(bien.pj.Escuela_especialista.Nombre).toBe(magiingeniero.Conjuros.Escuela_especialista!.Nombre);
            expect(bien.pj.Escuela_especialista.Calificativo).toBe(magiingeniero.Conjuros.Escuela_especialista!.Nombre_esp);
            expect(aplicar([prohibibles[0].Id, noProhibible.Id]).resultado.aplicado).toBeFalse();
        });

        it('sin la dote del implante no tiene el 7.º; con ella, sí', () => {
            const requisito = magiingeniero.Conjuros.Niveles_con_requisito![0];
            expect(requisito.Especial).toBeNull();
            expect(Array.from(nivelesConjuroSinRequisito(magiingeniero, [], []))).toEqual([requisito.Nivel]);
            expect(nivelesConjuroSinRequisito(magiingeniero, [], [requisito.Dote!.Id]).size).toBe(0);
            expect(textoRequisitoNivelConjuro(magiingeniero, requisito.Nivel)).toBe(requisito.Dote!.Nombre);
        });

        it('su lista suma la de su clase de origen (el mago) a la suya', () => {
            const mago = normalizeClase(MAGO_RECORTADO_API);
            expect(magiingeniero.Conjuros.Clase_origen.Id).toBe(mago.Id);
            const lista = listadoConjurosClase(magiingeniero, [], mago).map((ref) => ref.Id);
            expect(lista).toEqual([...magiingeniero.Conjuros.Listado, ...mago.Conjuros.Listado].map((ref) => ref.Id));
        });
    });

    describe('el convocador divino: sendas según el alineamiento y sus listas', () => {
        function sendasPara(alineamiento: string): Array<[string, boolean]> {
            const service = crearServicio({ Carisma: 16 });
            service.setCatalogoClases([convocador]);
            service.PersonajeCreacion.Alineamiento = alineamiento;
            const grupo = service.obtenerOpcionalesSiguienteNivelClase(convocador)
                .find((item) => item.opciones.some((opcion) => opcion.nombre.startsWith('Senda')))!;
            return grupo.opciones.map((opcion) => [opcion.nombre, !opcion.bloqueada]);
        }

        it('cada alineamiento solo puede elegir su senda', () => {
            expect(sendasPara('Legal bueno')).toEqual([['Senda del esandy', true], ['Senda del uzurna', false], ['Senda del asenda', false]]);
            expect(sendasPara('Caotico maligno')).toEqual([['Senda del esandy', false], ['Senda del uzurna', true], ['Senda del asenda', false]]);
            expect(sendasPara('Neutral autentico')).toEqual([['Senda del esandy', false], ['Senda del uzurna', false], ['Senda del asenda', true]]);
        });

        it('la senda elegida da su lista (y la del asenda, la de su elemento)', () => {
            const especiales = convocador.Desglose_niveles[0].Especiales.map((item) => item.Especial as Record<string, any>);
            const id = (nombre: string) => Number(especiales.find((especial) => especial['Nombre'] === nombre)?.['Id']);
            const porSenda = (aptitud: { id: number; idExtra?: number; }) => conjurosDeAptitudes(convocador, [aptitud]).length;
            const delListado = (filtro: (ref: any) => boolean) => convocador.Conjuros.Listado_por_especial!.filter(filtro).length;

            expect(convocador.Conjuros.Listado).toEqual([]);
            expect(porSenda({ id: id('Senda del esandy') })).toBe(delListado((ref) => ref.Especial.Id === id('Senda del esandy')));
            const comunesAsenda = delListado((ref) => ref.Especial.Id === id('Senda del asenda') && ref.Extra === null);
            const elemento = convocador.Conjuros.Listado_por_especial!.find((ref) => ref.Extra !== null)!.Extra!.Id;
            expect(porSenda({ id: id('Senda del asenda') })).toBe(comunesAsenda);
            expect(porSenda({ id: id('Senda del asenda'), idExtra: elemento }))
                .toBe(comunesAsenda + delListado((ref) => ref.Extra?.Id === elemento));
        });

        it('al aplicar el nivel con la senda, el personaje la tiene y su lista cuenta como de la clase', () => {
            const service = crearServicio({ Carisma: 16 });
            service.setCatalogoClases([convocador]);
            service.PersonajeCreacion.Alineamiento = 'Legal bueno';
            const grupo = service.obtenerOpcionalesSiguienteNivelClase(convocador)
                .find((item) => item.opciones.some((opcion) => opcion.nombre === 'Senda del esandy'))!;
            const clave = grupo.opciones.find((opcion) => opcion.nombre === 'Senda del esandy')!.clave;
            const otros = Object.fromEntries(service.obtenerOpcionalesSiguienteNivelClase(convocador)
                .filter((item) => item.grupo !== grupo.grupo)
                .map((item) => [item.grupo, item.opciones.find((opcion) => !opcion.bloqueada)!.clave]));
            expect(service.aplicarSiguienteNivelClase(convocador, { ...otros, [grupo.grupo]: clave }).aplicado).toBeTrue();

            const aptitudes = (service as any).aptitudesDelPersonaje();
            expect(service.PersonajeCreacion.Claseas.map((especial) => especial.Nombre)).toContain('Senda del esandy');
            expect(listadoConjurosClase(convocador, aptitudes).length).toBe(conjurosDeAptitudes(convocador, aptitudes).length);
            expect(listadoConjurosClase(convocador, aptitudes).length).toBeGreaterThan(0);
        });

        describe('el elemento de la senda del asenda (el extra «Elegir» de la aptitud)', () => {
            function neutralConAsenda(): { service: NuevoPersonajeService; selecciones: Record<number, string>; } {
                const service = crearServicio({ Carisma: 16 });
                service.setCatalogoClases([convocador]);
                service.PersonajeCreacion.Alineamiento = 'Neutral autentico';
                const selecciones = Object.fromEntries(service.obtenerOpcionalesSiguienteNivelClase(convocador)
                    .map((item) => [item.grupo, item.opciones.find((opcion) => !opcion.bloqueada)!.clave]));
                return { service, selecciones };
            }

            it('la senda elegida pide su extra; las otras no', () => {
                const { service, selecciones } = neutralConAsenda();
                expect(service.obtenerEspecialesExtraPendientesSiguienteNivelClase(convocador, selecciones))
                    .toEqual([jasmine.objectContaining({ idEspecial: 2595, nombre: 'Senda del asenda' })]);

                const bueno = crearServicio({ Carisma: 16 });
                bueno.setCatalogoClases([convocador]);
                bueno.PersonajeCreacion.Alineamiento = 'Legal bueno';
                const conEsandy = Object.fromEntries(bueno.obtenerOpcionalesSiguienteNivelClase(convocador)
                    .map((item) => [item.grupo, item.opciones.find((opcion) => !opcion.bloqueada)!.clave]));
                expect(bueno.obtenerEspecialesExtraPendientesSiguienteNivelClase(convocador, conEsandy)).toEqual([]);
            });

            it('sin el elemento no aplica el nivel ni cambia nada', () => {
                const { service, selecciones } = neutralConAsenda();
                const resultado = service.aplicarSiguienteNivelClase(convocador, selecciones);

                expect(resultado.aplicado).toBeFalse();
                expect(resultado.razon).toBe('Falta elegir el extra de Senda del asenda');
                expect(resultado.especialesExtraPendientes?.map((pendiente) => pendiente.nombre)).toEqual(['Senda del asenda']);
                expect(service.PersonajeCreacion.Claseas).toEqual([]);
                expect(service.PersonajeCreacion.desgloseClases ?? []).toEqual([]);
            });

            it('con el elemento, el personaje guarda la senda con su extra y su lista suma los conjuros de ese elemento', () => {
                const { service, selecciones } = neutralConAsenda();
                const [pendiente] = service.obtenerEspecialesExtraPendientesSiguienteNivelClase(convocador, selecciones);

                const resultado = service.aplicarSiguienteNivelClase(convocador, selecciones, null, false, null,
                    { [pendiente.clave]: { idExtra: 137, extra: 'Fuego' } });

                expect(resultado.aplicado).toBeTrue();
                expect(service.PersonajeCreacion.Claseas).toContain(jasmine.objectContaining({ Id: 2595, Id_extra: 137, Nombre: 'Senda del asenda', Extra: 'Fuego' }));
                expect(service.idsExtraDeAptitud(2595)).toEqual([137]);
                const lista = listadoConjurosClase(convocador, (service as any).aptitudesDelPersonaje()).map((ref) => ref.Nombre);
                const delElemento = (elemento: string) => convocador.Conjuros.Listado_por_especial!
                    .filter((ref) => ref.Extra?.Nombre === elemento).map((ref) => ref.Nombre);
                expect(delElemento('Fuego').length).toBeGreaterThan(0);
                delElemento('Fuego').forEach((nombre) => expect(lista).toContain(nombre));
                delElemento('Agua').filter((nombre) => !delElemento('Fuego').includes(nombre))
                    .forEach((nombre) => expect(lista).not.toContain(nombre));

                service.cerrarSesionConjuros();
                service.PersonajeCreacion.Nombre = 'Ileas';
                service.PersonajeCreacion.Campana = 'Sin campaña';

                const payload = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
                    service.PersonajeCreacion,
                    { idAlineamiento: 5, idGenero: 1, idDeidad: 1 } as any,
                );
                expect(payload.colecciones?.especiales).toContain({ idEspecial: 2595, idExtra: 137, idClase: 419 });
            });
        });
    });

    describe('el guardaespaldas: Tamaño imponente', () => {
        const entrada = guardaespaldas.Desglose_niveles
            .flatMap((nivelClase) => nivelClase.Especiales)
            .find((item) => pasosTamanoEspecialNivel(item) !== 0)!;

        it('la aptitud trae +1 de tamaño y Fue +2, Des −2 en sus columnas', () => {
            expect(pasosTamanoEspecialNivel(entrada)).toBe(1);
            expect(modificadoresCaracteristicaEspecialNivel(entrada)).toEqual(jasmine.objectContaining({ Fuerza: 2, Destreza: -2 }));
        });

        it('un Mediano que la tiene pasa a Grande: CA −1, presa +4, espacio y alcance de 10 y Fue +2, Des −2', () => {
            const service = new NuevoPersonajeService();
            service.setCatalogoTiposCriatura([TIPO]);
            service.seleccionarRaza({ ...crearRaza(), Tamano: MEDIANO } as Raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 });
            service.setCatalogoTamanos(tamanos);
            // Una clase de prueba que da en su nivel 1 el especial real del guardaespaldas (en la suya llega en el 8.º).
            const conAptitud = clase({ Id: 81, Nombre: 'Clase de prueba', Desglose_niveles: [nivel(1, { Especiales: [{ ...entrada, Nivel: 1, Opcional: 0 }] })] });
            service.setCatalogoClases([conAptitud]);
            const caAntes = service.PersonajeCreacion.Ca;
            expect(service.aplicarSiguienteNivelClase(conAptitud).aplicado).toBeTrue();

            const pj = service.PersonajeCreacion;
            expect(pj.Tamano_efectivo).toEqual(jasmine.objectContaining({ nombre: 'Grande', pasos: 1, espacio: 10, alcance: 10 }));
            expect([pj.Espacio, pj.Alcance]).toEqual([10, 10]);
            expect([pj.Fuerza, pj.Destreza]).toEqual([16, 10]);
            // −1 por el tamaño y −1 por la Destreza que pierde (12 → 10).
            expect(pj.Ca).toBe(caAntes - 2);
            expect(pj.Presa).toBe(4 + 3);
        });
    });

    describe('la armadura natural de las aptitudes: Cuerpo férreo, diamantino y perfecto del guardaespaldas', () => {
        const cuerpos = guardaespaldas.Desglose_niveles.flatMap((nivelClase) => nivelClase.Especiales
            .filter((item) => armaduraNaturalEspecialNivel(item, item.Extra) !== 0)
            .map((item) => ({ nivel: nivelClase.Nivel, item })));
        const conAptitudes = (id: number, nombre: string, especiales: Record<string, any>[]) => clase({
            Id: id, Nombre: nombre,
            Desglose_niveles: especiales.map((especial, indice) => nivel(indice + 1, { Especiales: [{ ...especial, Nivel: indice + 1, Opcional: 0 }] })),
        });
        const subir = (service: NuevoPersonajeService, claseObjetivo: Clase, veces: number) => {
            for (let i = 0; i < veces; i++)
                expect(service.aplicarSiguienteNivelClase(claseObjetivo).aplicado).toBeTrue();
        };

        it('los datos reales: tres aptitudes con +2 a la armadura natural, a 4.º, 11.º y 18.º', () => {
            expect(cuerpos.map(({ nivel: n, item }) => [n, item.Especial['Nombre'], armaduraNaturalEspecialNivel(item, item.Extra)]))
                .toEqual([[4, 'Cuerpo férreo', 2], [11, 'Cuerpo diamantino (Guardaespaldas)', 2], [18, 'Cuerpo perfecto', 2]]);
        });

        it('guardaespaldas 4.º: Cuerpo férreo sube la armadura natural +2 y la CA con ella, una sola vez', () => {
            const service = crearServicio({});
            service.setCatalogoClases([guardaespaldas]);
            subir(service, guardaespaldas, 3);
            const caAntes = service.PersonajeCreacion.Ca;
            expect(service.PersonajeCreacion.Armadura_natural).toBe(0);

            subir(service, guardaespaldas, 1);
            expect(service.PersonajeCreacion.Claseas.map((aptitud) => aptitud.Nombre)).toContain('Cuerpo férreo');
            expect(service.PersonajeCreacion.Armadura_natural).toBe(2);
            expect(service.PersonajeCreacion.Ca).toBe(caAntes + 2);
            // Un recálculo posterior (una ventaja, una plantilla) no la cuenta dos veces.
            service.recalcularEfectosVentajas();
            expect(service.PersonajeCreacion.Armadura_natural).toBe(2);
            expect(service.PersonajeCreacion.Ca).toBe(caAntes + 2);
        });

        it('se apila con la de la raza y las tres suman +6 («+6 en total», Cuerpo perfecto)', () => {
            const service = new NuevoPersonajeService();
            service.setCatalogoTiposCriatura([TIPO]);
            service.seleccionarRaza({ ...crearRaza(), Armadura_natural: 1 } as Raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 });
            const prueba = conAptitudes(82, 'Clase de prueba', cuerpos.map(({ item }) => item));
            service.setCatalogoClases([prueba]);
            expect(service.PersonajeCreacion.Armadura_natural).toBe(1);
            const cifras: number[] = [];
            for (let i = 0; i < 3; i++) {
                subir(service, prueba, 1);
                cifras.push(service.PersonajeCreacion.Armadura_natural);
            }
            expect(cifras).toEqual([3, 5, 7]);
            expect(service.PersonajeCreacion.Ca).toBe(10 + 7);
        });

        it('la misma aptitud de dos clases cuenta una vez (Cuerpo férreo del guardaespaldas y del discípulo de Dispater)', () => {
            const service = crearServicio({});
            const ferreo = cuerpos[0].item;
            const una = conAptitudes(83, 'Clase de prueba A', [ferreo]);
            const otra = conAptitudes(84, 'Clase de prueba B', [ferreo]);
            service.setCatalogoClases([una, otra]);
            subir(service, una, 1);
            subir(service, otra, 1);
            expect(service.PersonajeCreacion.Armadura_natural).toBe(2);
        });

        it('si la cifra la da el extra, es el total a ese nivel y no se suma (discípulo del ojo: +1 a 2.º, +2 a 4.º)', () => {
            // El especial 163 de `rol_dev`, con sus extras (+0, +1 y +2) y `Extra_da_armnat`.
            const ojo = {
                Id: 163, Nombre: 'Bonificador de armadura natural (discípulo del ojo)', Extra: true, Repetible: false,
                Modificadores: { Armadura_natural: 0, Ca: 0, Tamano_pasos: 0 },
                Extras_soportados: { Extra_no_aplica: false, Extra_da_ca: false, Extra_da_armnat: true, Extra_da_rd: false, Extra_da_vel: false },
            };
            const prueba = conAptitudes(85, 'Clase de prueba', [
                { Especial: ojo, Id_extra: 20, Extra: '+0', Id_interno: 0 },
                { Especial: ojo, Id_extra: 21, Extra: '+1', Id_interno: 0 },
                { Especial: ojo, Id_extra: 22, Extra: '+2', Id_interno: 0 },
            ]);
            const service = crearServicio({});
            service.setCatalogoClases([prueba]);
            const cifras: number[] = [];
            for (let i = 0; i < 3; i++) {
                subir(service, prueba, 1);
                cifras.push(service.PersonajeCreacion.Armadura_natural);
            }
            expect(cifras).toEqual([0, 1, 2]);
        });
    });
});

describe('La velocidad y la CA de las aptitudes: el tipo de bonificador y los niveles como de otra clase (API 1.32.0)', () => {
    // Datos inventados con la forma de la caché `clases` 40: el movimiento rápido del monje (de mejora) y el de otra clase
    // (de mejora o sin tipo), y una aptitud que suma sus niveles a la tabla del monje (el discípulo del ojo).
    const MEJORA = { Id: 10, Nombre: 'Mejora', Apila: false };
    const movimiento = (id: number, nombre: string, tipo: Record<string, any> | null) => ({
        Id: id, Nombre: nombre, Extra: true, Repetible: false, Modificadores: { Ca: 0, Id_caracteristica_ca: 0 },
        Extras_soportados: { Extra_no_aplica: false, Extra_da_ca: false, Extra_da_armnat: false, Extra_da_rd: false, Extra_da_vel: true },
        Tipo_bonificador: tipo, Niveles_como_clase: [],
    });
    const deMonje = movimiento(9051, 'Movimiento rápido (Monje de prueba)', MEJORA);
    const conTabla = (id: number, nombre: string, filas: Array<[number, Record<string, any>, string]>, niveles = 6) => clase({
        Id: id, Nombre: nombre,
        Desglose_niveles: Array.from({ length: niveles }, (_, i) => i + 1).map((n) => nivel(n, {
            Especiales: filas.filter(([nf]) => nf === n)
                .map(([nf, especial, extra]) => ({ Especial: especial, Nivel: nf, Id_extra: 1, Extra: extra, Id_interno: 0, Opcional: 0 })),
        })),
    });
    const monje = conTabla(9010, 'Monje de prueba', [[1, deMonje, '+0'], [3, deMonje, "10'"], [6, deMonje, "20'"]]);
    const subir = (service: NuevoPersonajeService, claseObjetivo: Clase, veces: number) => {
        for (let i = 0; i < veces; i++)
            expect(service.aplicarSiguienteNivelClase(claseObjetivo).aplicado).toBeTrue();
    };

    it('dos movimientos rápidos de mejora no se suman; uno sin tipo, sí', () => {
        const sagrado = movimiento(9052, 'Movimiento rápido (Puño de prueba)', MEJORA);
        const puno = conTabla(9011, 'Puño de prueba', [[1, sagrado, "10'"]]);
        const service = crearServicio({});
        service.setCatalogoClases([monje, puno]);
        subir(service, monje, 3);
        // El del monje 3.º cuenta en el mismo nivel en que lo gana.
        expect(service.PersonajeCreacion.Correr_aptitudes).toBe(10);
        subir(service, puno, 1);
        expect(service.PersonajeCreacion.Correr_aptitudes).toBe(10);

        const barbaro = movimiento(9053, 'Movimiento rápido (Bárbaro de prueba)', null);
        const otra = conTabla(9012, 'Bárbaro de prueba', [[1, barbaro, "10'"]]);
        const conBarbaro = crearServicio({});
        conBarbaro.setCatalogoClases([monje, otra]);
        subir(conBarbaro, monje, 3);
        subir(conBarbaro, otra, 1);
        expect(conBarbaro.PersonajeCreacion.Correr_aptitudes).toBe(20);
    });

    it('el discípulo del ojo suma sus niveles a los de monje, también sin niveles de monje', () => {
        const ojo = {
            ...movimiento(9160, 'Movimiento rápido (Ojo de prueba)', null),
            Extras_soportados: { Extra_no_aplica: true, Extra_da_ca: false, Extra_da_armnat: false, Extra_da_rd: false, Extra_da_vel: false },
            Niveles_como_clase: [{ Especial: { Id: 9051, Nombre: deMonje.Nombre }, Clase: { Id: 9010, Nombre: 'Monje de prueba' }, Aun_sin_niveles: true }],
        };
        const discipulo = conTabla(9023, 'Ojo de prueba', [[1, ojo, 'Nada']], 3);
        const cifras: number[] = [];
        const service = crearServicio({});
        service.setCatalogoClases([monje, discipulo]);
        for (let i = 0; i < 3; i++) {
            subir(service, discipulo, 1);
            cifras.push(service.PersonajeCreacion.Correr_aptitudes ?? 0);
        }
        expect(cifras).toEqual([0, 0, 10]);

        // Monje 3 y discípulo 3: monje de 6.º, 20'.
        const conMonje = crearServicio({});
        conMonje.setCatalogoClases([monje, discipulo]);
        subir(conMonje, monje, 3);
        subir(conMonje, discipulo, 3);
        expect(conMonje.PersonajeCreacion.Correr_aptitudes).toBe(20);
    });

    it('de las filas de una aptitud cuenta la más alta: la CA de esquiva y la reducción del daño del enano defensor', () => {
        // Revisión del máster de la tanda 5a de las reglas épicas, H2: la cifra de cada fila es el total a ese nivel.
        const ESQUIVA = { Id: 8, Nombre: 'Esquiva', Apila: true };
        const ca = {
            ...movimiento(2394, 'Bonificador en la CA (prueba)', ESQUIVA),
            Extras_soportados: { Extra_no_aplica: false, Extra_da_ca: true, Extra_da_armnat: false, Extra_da_rd: false, Extra_da_vel: false },
        };
        const rd = {
            ...movimiento(12, 'Reducción de daño (prueba)', null),
            Extras_soportados: { Extra_no_aplica: false, Extra_da_ca: false, Extra_da_armnat: false, Extra_da_rd: true, Extra_da_vel: false },
        };
        const enano = conTabla(9400, 'Enano de prueba', [[1, ca, '+1'], [4, ca, '+2'], [6, rd, '3/-'], [7, ca, '+3'], [10, ca, '+4'],
            [10, rd, '6/-']], 10);
        const service = crearServicio({});
        service.setCatalogoClases([enano]);
        const cifras: number[] = [];
        for (let i = 0; i < 10; i++) {
            subir(service, enano, 1);
            cifras.push((service as any).caDeAptitudes());
        }
        expect(cifras).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
        expect((service as any).reduccionesDanoDeAptitudes()).toEqual([{ Modificador: '6/-', Origen: 'Reducción de daño (prueba)', seApila: false }]);
    });

    it('sin Aun_sin_niveles, solo con niveles de la clase de la tabla (el monje tatuado)', () => {
        const tatuado = {
            ...movimiento(9296, 'Aptitudes de monje (Tatuado de prueba)', null),
            Extras_soportados: { Extra_no_aplica: true, Extra_da_ca: false, Extra_da_armnat: false, Extra_da_rd: false, Extra_da_vel: false },
            Niveles_como_clase: [{ Especial: { Id: 9051, Nombre: deMonje.Nombre }, Clase: { Id: 9010, Nombre: 'Monje de prueba' }, Aun_sin_niveles: false }],
        };
        const clasePrueba = conTabla(9296, 'Tatuado de prueba', [[1, tatuado, 'Nada']], 3);
        const service = crearServicio({});
        service.setCatalogoClases([monje, clasePrueba]);
        subir(service, clasePrueba, 3);
        expect(service.PersonajeCreacion.Correr_aptitudes).toBe(0);
        subir(service, monje, 1);
        expect(service.PersonajeCreacion.Correr_aptitudes).toBe(10);
    });
});

describe('La dote de una clase con el extra «Elegir» (la Soltura con una habilidad del anacoreta de las nubes)', () => {
    // Datos inventados con la forma de la caché `clases` 39: la dote de la tabla lleva «Elegir» (`Extra_comodin`, id 0) y
    // la del catálogo de dotes dice que se elige una habilidad.
    const soltura = {
        Id: 9070, Nombre: 'Soltura con una habilidad de prueba', Descripcion: '', Beneficio: '',
        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 1 },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Habilidades: true },
    };
    const anacoreta = clase({
        Id: 9071, Nombre: 'Anacoreta de prueba',
        Desglose_niveles: [nivel(1, { Dotes: [{ Dote: soltura, Nivel: 1, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir',
            Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }] })],
    });
    const preparar = () => {
        const service = crearServicio({});
        service.setCatalogoClases([anacoreta]);
        service.setCatalogoDotes([soltura as any]);
        service.setCatalogoHabilidades([
            { Id_habilidad: 5, Nombre: 'Concentración' }, { Id_habilidad: 8, Nombre: 'Avistar' },
        ] as any);
        return service;
    };

    it('pide elegir la habilidad, con las del catálogo, y no aplica el nivel sin ella', () => {
        const service = preparar();
        const [pendiente] = service.obtenerEspecialesExtraPendientesSiguienteNivelClase(anacoreta);
        expect(pendiente).toEqual(jasmine.objectContaining({ clave: 'dote:0', idEspecial: 0, nombre: 'Soltura con una habilidad de prueba' }));
        expect(pendiente.opciones?.map((o) => o.nombre)).toEqual(['Avistar', 'Concentración']);
        expect(service.aplicarSiguienteNivelClase(anacoreta).aplicado).toBeFalse();
    });

    it('con la habilidad elegida, el personaje tiene la dote con ese extra', () => {
        const service = preparar();
        const resultado = service.aplicarSiguienteNivelClase(anacoreta, null, null, false, null, { 'dote:0': { idExtra: 5, extra: 'Concentración' } });
        expect(resultado.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.DotesContextuales.map((d) => [d.Dote.Id, d.Contexto.Id_extra, d.Contexto.Extra]))
            .toContain([9070, 5, 'Concentración']);
    });
});

describe('Lanzamiento racial (Draconomicón, pág. 24): la raza lanza como una clase y suma sus niveles', () => {
    const hechicero = clase({
        Id: 7, Nombre: 'Hechicero', Mod_salv_conjuros: 'Carisma', Conjuros: { Arcanos: true, Conocidos_total: true },
        Desglose_niveles: [
            nivel(1, { Conjuros_diarios: diarios(5, 3), Conjuros_conocidos_total: 2 }),
            nivel(2, { Conjuros_diarios: diarios(6, 4), Conjuros_conocidos_total: 3 }),
            nivel(3, { Conjuros_diarios: diarios(6, 5), Conjuros_conocidos_total: 4 }),
        ],
    });
    const guerrero = clase({ Id: 1, Nombre: 'Guerrero', Desglose_niveles: [nivel(1)] });
    const deHechicero = (n: number) => ({ Nivel_clase: [{ Id_clase: 7, Clase: 'Hechicero', Nivel: n, Espontaneo: true }] });
    const catalogo = [
        conjuro(201, 'Luz', 'Evocación', deHechicero(0)),
        conjuro(202, 'Proyectil mágico', 'Evocación', deHechicero(1)),
        conjuro(203, 'Escudo', 'Abjuración', deHechicero(1)),
        // Solo de clérigo y divino: lo lanza como arcano por la lista extra de su raza.
        { ...conjuro(301, 'Bendición', 'Encantamiento', { Nivel_clase: [{ Id_clase: 2, Clase: 'Clérigo', Nivel: 1, Espontaneo: false }] }), Arcano: false },
        { ...conjuro(302, 'Nube brumosa', 'Conjuración', { Nivel_dominio: [{ Id_dominio: 5, Dominio: 'Aire', Nivel: 1 }] }), Arcano: false },
    ];

    function preparar(lanzamiento: Raza['Lanzamiento']): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoTiposCriatura([TIPO]);
        service.seleccionarRaza({ ...crearRaza(), Lanzamiento: lanzamiento });
        service.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 14 });
        service.setCatalogoClases([hechicero, guerrero]);
        service.setCatalogoConjuros(catalogo);
        return service;
    }

    it('en la primera sesión elige los conjuros del nivel de su raza, aunque su primer nivel sea de otra clase', () => {
        const service = preparar({ Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 2, Listas: [] });
        expect(service.aplicarSiguienteNivelClase(guerrero).aplicado).toBeTrue();

        const entradas = service.getConjurosSesionActual().entradas;
        expect(entradas.length).toBe(1);
        expect(entradas[0].claseObjetivo.nombre).toBe('Hechicero');
        expect([entradas[0].nivelLanzadorPrevio, entradas[0].nivelLanzadorActual]).toEqual([0, 2]);
        expect(entradas[0].cupoPendiente.total).toBe(3);
        expect(entradas[0].origen).toContain('Lanzamiento racial');
    });

    it('sus niveles reales de la clase se suman encima del nivel racial, y el racial no se repite', () => {
        const service = preparar({ Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 2, Listas: [] });
        service.aplicarSiguienteNivelClase(hechicero);

        const entradas = service.getConjurosSesionActual().entradas;
        expect(entradas.map((e) => [e.nivelLanzadorPrevio, e.nivelLanzadorActual])).toEqual([[0, 2], [2, 3]]);
        expect(entradas[1].cupoPendiente.total).toBe(1);

        service.cerrarSesionConjuros();
        service.aplicarSiguienteNivelClase(guerrero);
        expect(service.getConjurosSesionActual().entradas.length).toBe(0);
    });

    it('los aumentos de lanzador de otra clase suben el de su raza, aunque no tenga niveles de esa clase (la draña)', () => {
        const aumento = { Id: 1, Nombre: 'Aumenta clase lanzadora de conjuros arcanos', Arcanos: true, Divinos: false, Psionicos: false };
        const drana = clase({
            Id: 500, Nombre: 'Draña hechicera', Aumenta_clase_lanzadora: true,
            Desglose_niveles: [nivel(1), nivel(2, { Aumentos_clase_lanzadora: [aumento] })],
        });
        const service = preparar({ Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 1, Listas: [] });
        service.setCatalogoClases([hechicero, guerrero, drana]);
        service.aplicarSiguienteNivelClase(drana);
        expect(service.getConjurosSesionActual().entradas.map((e) => [e.nivelLanzadorPrevio, e.nivelLanzadorActual])).toEqual([[0, 1]]);
        service.cerrarSesionConjuros();

        const segundo = service.aplicarSiguienteNivelClase(drana);
        expect(segundo.aplicado).toBeTrue();
        expect(segundo.advertencias ?? []).toEqual([]);
        expect(service.getConjurosSesionActual().entradas.map((e) => [e.nivelLanzadorPrevio, e.nivelLanzadorActual])).toEqual([[1, 2]]);
        expect(service.getProgresionLanzadorPersistible()?.selecciones).toEqual([
            jasmine.objectContaining({ idClaseAplicada: 500, nivelClaseAplicado: 2, indiceAumento: 1, idClaseObjetivo: 7 }),
        ]);
    });

    it('las listas extra de su raza (una clase y un dominio) entran como arcanas', () => {
        const service = preparar({
            Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 2,
            Listas: [{ Tipo: 'clase', Id: 2, Nombre: 'Clérigo' }, { Tipo: 'dominio', Id: 5, Nombre: 'Aire' }],
        });
        service.aplicarSiguienteNivelClase(guerrero);

        expect(service.getConjurosSesionActual().entradas[0].elegiblesIds.sort()).toEqual([201, 202, 203, 301, 302]);
    });

    it('sin clases, el lanzamiento racial abre su propia sesión, que vuelve al paso en el que estaba', () => {
        const service = preparar({ Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 2, Listas: [] });
        expect(service.hayLanzamientoRacialPendiente()).toBeTrue();

        expect(service.iniciarSesionLanzamientoRacial('clases')).toEqual([]);
        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas.map((e) => [e.claseObjetivo.nombre, e.nivelLanzadorPrevio, e.nivelLanzadorActual])).toEqual([['Hechicero', 0, 2]]);
        expect(sesion.entradas[0].cupoPendiente.total).toBe(3);
        expect(service.hayLanzamientoRacialPendiente()).toBeFalse();

        service.seleccionarConjuroSesion(202);
        service.seleccionarConjuroSesion(203);
        service.seleccionarConjuroSesion(201);
        expect(service.cerrarSesionConjuros()).toBe('clases');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Id).sort()).toEqual([201, 202, 203]);

        // Si después toma un nivel de hechicero, sus niveles se suman encima y el racial no se repite.
        service.aplicarSiguienteNivelClase(hechicero);
        expect(service.getConjurosSesionActual().entradas.map((e) => [e.nivelLanzadorPrevio, e.nivelLanzadorActual])).toEqual([[2, 3]]);
    });

    it('sin lanzamiento racial no hay nada pendiente ni sesión que abrir', () => {
        const service = preparar(null);
        expect(service.hayLanzamientoRacialPendiente()).toBeFalse();
        service.iniciarSesionLanzamientoRacial('clases');
        expect(service.getConjurosSesionActual().activa).toBeFalse();
    });

    it('sin lanzamiento racial (o con nivel 0 a su edad) no hay sesión de conjuros para un guerrero', () => {
        [null, { Clase: { Id: 7, Nombre: 'Hechicero', Con_dominios: false }, Nivel: 0, Listas: [] }].forEach((lanzamiento) => {
            const service = preparar(lanzamiento);
            service.aplicarSiguienteNivelClase(guerrero);
            expect(service.getConjurosSesionActual().activa).toBeFalse();
        });
    });
});

describe('Los idiomas adicionales del primer nivel, con y sin clases', () => {
    function preparar(): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoTiposCriatura([TIPO]);
        service.seleccionarRaza(crearRaza());
        service.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 14, Sabiduria: 10, Carisma: 10 });
        return service;
    }

    it('sin clases se piden al terminar, una sola vez, y ya no vuelven con el primer nivel de clase', () => {
        const service = preparar();
        const guerrero = clase({ Id: 1, Nombre: 'Guerrero', Desglose_niveles: [nivel(1)] });
        service.setCatalogoClases([guerrero]);
        expect(service.getIdiomasPendientesSinClases().cantidad).toBe(2);

        service.marcarIdiomasInicialesConcedidos();
        expect(service.getIdiomasPendientesSinClases().cantidad).toBe(0);
        service.aplicarSiguienteNivelClase(guerrero);
        expect(service.getIdiomasPendientesPostClase().cantidad).toBe(0);
    });

    it('los elegidos siguen al tomar otro nivel', () => {
        const service = preparar();
        const guerrero = clase({ Id: 1, Nombre: 'Guerrero', Desglose_niveles: [nivel(1), nivel(2)] });
        service.setCatalogoClases([guerrero]);
        service.aplicarSiguienteNivelClase(guerrero);
        service.PersonajeCreacion.Idiomas = [...service.PersonajeCreacion.Idiomas,
            { Nombre: 'Gnoll', Descripcion: '', Secreto: false, Oficial: true, Origen: 'Idiomas iniciales' }];
        service.marcarIdiomasInicialesConcedidos([{ Nombre: 'Gnoll' }]);

        service.recalcularEfectosVentajas();
        service.aplicarSiguienteNivelClase(guerrero);

        expect(service.PersonajeCreacion.Idiomas.map((idioma) => idioma.Nombre)).toContain('Gnoll');
    });

    it('con clases se piden con el primer nivel, no al terminar', () => {
        const service = preparar();
        const guerrero = clase({ Id: 1, Nombre: 'Guerrero', Desglose_niveles: [nivel(1)] });
        service.setCatalogoClases([guerrero]);
        service.aplicarSiguienteNivelClase(guerrero);

        expect(service.getIdiomasPendientesPostClase().cantidad).toBe(2);
        expect(service.getIdiomasPendientesSinClases().cantidad).toBe(0);
    });
});

describe('PJ o PNJ y la edad de una raza por edades, en la creación', () => {
    it('el tipo se elige lo primero, se puede cambiar hasta elegir la raza y un PNJ nace privado', () => {
        const service = new NuevoPersonajeService();
        expect(service.TipoPersonajeCreacion).toBeNull();
        service.PersonajeCreacion.visible_otros_usuarios = true;

        expect(service.elegirTipoPersonaje('pnj')).toBeTrue();
        expect(service.TipoPersonajeCreacion).toBe('pnj');
        expect(service.PersonajeCreacion.visible_otros_usuarios).toBeFalse();
        expect(service.elegirTipoPersonaje('pj')).toBeTrue();

        service.setCatalogoTiposCriatura([TIPO]);
        service.seleccionarRaza(crearRaza());
        expect(service.elegirTipoPersonaje('pnj')).toBeFalse();
        expect(service.TipoPersonajeCreacion).toBe('pj');
    });

    it('una raza resuelta a una edad guarda su paso y empieza con sus años; sin edades, nada', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoTiposCriatura([TIPO]);
        const paso = { Id: 13, Edad: 16, Categoria: { Id: 3, Nombre: 'Joven' }, Orden: 3, Dgs: 13, Ajuste_nivel: 6, Armadura_natural: 12, Nep_base: 19, Jugable: true, Vd: 7 };
        service.seleccionarRaza({ ...crearRaza(), Paso_edad: paso });

        expect(service.PersonajeCreacion.IdPasoEdad).toBe(13);
        expect(service.PersonajeCreacion.CategoriaEdad?.categoria.Nombre).toBe('Joven');
        expect(service.PersonajeCreacion.Edad).toBe(16);

        service.seleccionarRaza(crearRaza());
        expect(service.PersonajeCreacion.IdPasoEdad).toBeNull();
        expect(service.PersonajeCreacion.CategoriaEdad).toBeNull();
        expect(service.PersonajeCreacion.Edad).toBe(18);
    });
});

// Los ajustes de característica de un rasgo racial (`racial_caracteristicas`), con la raza real de `rol_dev`: el nacido del
// Infierno sobre el humano (*Fiendish Codex II*, pág. 78), cuyos aspectos infernales son rasgos opcionales.
describe('Los ajustes de característica de los rasgos raciales: los aspectos infernales del nacido del Infierno', () => {
    const nacido = normalizeRazaApi(NACIDO_DEL_INFIERNO_SOBRE_HUMANO_API);
    const cuerpo = nacido.Raciales.find((racial) => racial.Nombre === 'Aspecto infernal (cuerpo)')!;
    const espiritu = nacido.Raciales.find((racial) => racial.Nombre === 'Aspecto infernal (espíritu)')!;
    const GENERADAS = { Fuerza: 10, Destreza: 10, Constitucion: 14, Inteligencia: 12, Sabiduria: 10, Carisma: 10 };

    function elegir(service: NuevoPersonajeService, aspecto: { Id: number; }): void {
        expect(service.seleccionarRaza(nacido, crearRaza(), { 1: `id:${aspecto.Id}` })).toBeTrue();
        service.aplicarCaracteristicasGeneradas(GENERADAS);
    }

    function nuevo(): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoTiposCriatura([TIPO]);
        return service;
    }

    const cifras = (service: NuevoPersonajeService) => {
        const pj = service.PersonajeCreacion;
        return [pj.Constitucion, pj.ModConstitucion, pj.Inteligencia, pj.Carisma];
    };

    it('los datos reales: la raza no ajusta nada y cada aspecto, opcional, lleva los suyos', () => {
        expect(Object.values(nacido.Modificadores).every((valor) => Number(valor) === 0)).toBeTrue();
        expect([cuerpo.Opcional, espiritu.Opcional]).toEqual([1, 1]);
        expect(ajustesCaracteristicaDeRaciales([cuerpo])).toEqual([
            { clave: 'Constitucion', valor: 2, origen: 'Aspecto infernal (cuerpo)' },
            { clave: 'Inteligencia', valor: -2, origen: 'Aspecto infernal (cuerpo)' },
        ]);
    });

    it('un humano nacido del Infierno con el aspecto del cuerpo: Con +2 e Int −2, con el rasgo como origen y una vez', () => {
        const service = nuevo();
        elegir(service, cuerpo);
        expect(service.PersonajeCreacion.Raciales.map((racial) => racial.Nombre)).toContain('Aspecto infernal (cuerpo)');
        expect(cifras(service)).toEqual([16, 3, 10, 10]);
        expect(service.PersonajeCreacion.CaracteristicasVarios.Constitucion).toEqual([{ valor: 2, origen: 'Aspecto infernal (cuerpo)' }]);
        expect(service.PersonajeCreacion.CaracteristicasVarios.Inteligencia).toEqual([{ valor: -2, origen: 'Aspecto infernal (cuerpo)' }]);
        // Un recálculo posterior (una ventaja, una plantilla) no lo cuenta dos veces.
        service.recalcularEfectosVentajas();
        expect(cifras(service)).toEqual([16, 3, 10, 10]);
    });

    it('con el del espíritu, los suyos: Con −2 y Car +2', () => {
        const service = nuevo();
        elegir(service, espiritu);
        expect(cifras(service)).toEqual([12, 1, 12, 12]);
    });

    it('al cambiar de aspecto se van los del anterior', () => {
        const service = nuevo();
        elegir(service, cuerpo);
        elegir(service, espiritu);
        expect(cifras(service)).toEqual([12, 1, 12, 12]);
        const origenes = Object.values(service.PersonajeCreacion.CaracteristicasVarios).flat().map((item) => item.origen);
        expect(origenes).not.toContain('Aspecto infernal (cuerpo)');
    });

    it('un rasgo que no es opcional también suma, y una sola vez aunque llegue repetido', () => {
        const rasgo = { ...cuerpo, Id: 9001, Nombre: 'Rasgo de prueba', Opcional: 0, Caracteristicas: [{ Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 2 }] };
        expect(ajustesCaracteristicaDeRaciales([rasgo, rasgo])).toEqual([{ clave: 'Fuerza', valor: 2, origen: 'Rasgo de prueba' }]);
        const service = nuevo();
        service.seleccionarRaza({ ...crearRaza(), Raciales: [rasgo] } as Raza);
        service.aplicarCaracteristicasGeneradas(GENERADAS);
        expect([service.PersonajeCreacion.Fuerza, service.PersonajeCreacion.Constitucion]).toEqual([12, 14]);
    });
});

describe('Los totales de la tanda 8a de las reglas épicas en la creación', () => {
    // Datos inventados con la forma de las cachés `especiales` 14, `clases` 46 y `dotes` 24.
    const aptitud = (id: number, nombre: string, extras: Record<string, boolean>, resto: Record<string, any> = {}) => ({
        Id: id, Nombre: nombre, Extra: true, Repetible: false, Modificadores: { Ca: 0, Id_caracteristica_ca: 0 },
        Extras_soportados: { Extra_no_aplica: false, Extra_da_ca: false, Extra_da_armnat: false, Extra_da_rd: false, Extra_da_vel: false, Extra_da_pg: false, ...extras },
        Tipo_bonificador: null, Niveles_como_clase: [], Grado: { Sumable: false, Id_especial: null }, Rd_se_apila: false, ...resto,
    });
    const conTabla = (id: number, nombre: string, filas: Array<[number, Record<string, any>, string]>, niveles = 4,
        salvaciones: (n: number) => Record<string, string> = () => ({ Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' })) => clase({
        Id: id, Nombre: nombre,
        Desglose_niveles: Array.from({ length: niveles }, (_, i) => i + 1).map((n) => nivel(n, {
            Salvaciones: salvaciones(n),
            Especiales: filas.filter(([nf]) => nf === n)
                .map(([nf, especial, extra]) => ({ Especial: especial, Nivel: nf, Id_extra: 1, Extra: extra, Id_interno: 0, Opcional: 0 })),
        })),
    });
    const subir = (service: NuevoPersonajeService, claseObjetivo: Clase, veces: number) => {
        for (let i = 0; i < veces; i++)
            expect(service.aplicarSiguienteNivelClase(claseObjetivo).aplicado).toBeTrue();
    };
    const darDote = (service: NuevoPersonajeService, id: number, nombre: string, modificadores: Record<string, any>, extra = '') =>
        service.PersonajeCreacion.DotesContextuales.push({
            Dote: { Id: id, Nombre: nombre, Tipos: [], Modificadores: modificadores } as any,
            Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: extra, Origen: 'Nivel 1' } as any,
        });

    it('suma el ataque furtivo de dos clases y el de su dote, y lo deja para la vista previa', () => {
        const furtivo = aptitud(9700, 'Ataque furtivo', {}, { Grado: { Sumable: true, Id_especial: null } });
        const picaro = conTabla(9701, 'Pícaro de prueba', [[1, furtivo, '1d6'], [3, furtivo, '2d6']]);
        const asesino = conTabla(9702, 'Asesino de prueba', [[1, furtivo, '1d6'], [2, furtivo, '1d6']]);
        const service = crearServicio({});
        service.setCatalogoClases([picaro, asesino]);
        subir(service, picaro, 3);
        subir(service, asesino, 2);
        darDote(service, 9703, 'Ataque furtivo mejorado', {});
        service.PersonajeCreacion.DotesContextuales[0].Dote.Grados_especial = [{ Id_especial: 9700, Especial: 'Ataque furtivo', Cantidad: 1 }];
        expect(service.gradosSumadosDelPersonaje()).toEqual([{
            idEspecial: 9700,
            especial: 'Ataque furtivo',
            total: 5,
            extra: '5d6',
            origenes: [{ origen: 'Asesino de prueba', grado: 2 }, { origen: 'Pícaro de prueba', grado: 2 }, { origen: 'Ataque furtivo mejorado', grado: 1 }],
        }]);
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.GradosSumados?.[0]?.total).toBe(5);
    });

    it('el total de los enemigos predilectos son los que tiene elegidos, aunque no tenga el especial (C4 de la revisión de la tanda 8b)', () => {
        const enemigo = aptitud(9720, 'Enemigo predilecto', {}, { Grado: { Sumable: true, Id_especial: null }, Otorga_enemigo_predilecto: true });
        const explorador = conTabla(9721, 'Explorador de prueba', [[1, enemigo, 'Primero']]);
        const guerrero = conTabla(9722, 'Guerrero de prueba', []);
        const service = crearServicio({});
        service.setCatalogoClases([explorador, guerrero]);
        subir(service, guerrero, 1);
        expect(service.gradosSumadosDelPersonaje()).toEqual([]);
        service.PersonajeCreacion.enemigosPredilectos = [
            { id: 18, nombre: 'Gigantes', bono: 4, veces: 2 },
            { id: 26, nombre: 'Humanoides (orcos)', bono: 2, veces: 1 },
        ];
        expect(service.gradosSumadosDelPersonaje()).toEqual([{ idEspecial: 9720, especial: 'Enemigo predilecto', total: 2, extra: '2', origenes: [] }]);
    });

    it('la RD que se apila se suma a la mejor «/-» de sus aptitudes, en una sola entrada', () => {
        const rd = aptitud(9710, 'Reducción del daño (prueba)', { Extra_da_rd: true });
        const barbaro = conTabla(9711, 'Bárbaro de prueba', [[1, rd, '1/-'], [2, rd, '5/-']]);
        const service = crearServicio({});
        service.setCatalogoClases([barbaro]);
        subir(service, barbaro, 2);
        darDote(service, 9712, 'Piel gruesa', { Reduccion_dano: '3/-', Rd_se_apila: true });
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.Rds).toEqual([{ Modificador: '8/-', Origen: 'Reducción del daño (prueba), Piel gruesa' }]);
    });

    it('la RD de una dote que no se apila va aparte', () => {
        const service = crearServicio({});
        darDote(service, 9713, 'Dote de prueba', { Reduccion_dano: '2/-', Rd_se_apila: false });
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.Rds).toEqual([{ Modificador: '2/-', Origen: 'Dote de prueba' }]);
    });

    it('los PG de una aptitud que los da: la cifra más alta de su extra, en el total de la vida', () => {
        const ignorar = aptitud(9720, 'Ignorar castigo (prueba)', { Extra_da_pg: true });
        const prueba = conTabla(9721, 'Clase de PG de prueba', [[1, ignorar, '+3 PG'], [2, ignorar, '+12 PG']]);
        const service = crearServicio({});
        service.setCatalogoClases([prueba]);
        subir(service, prueba, 2);
        expect(service.pgDeAptitudes()).toBe(12);
        const vida = service.calcularVidaFinalAleatoria();
        expect(vida.detalle.pgAptitudes).toBe(12);

        // Al perder el nivel 2, se va la de «+12 PG» y queda la de «+3 PG» (tanda 8b: en todos los cambios de la ficha).
        const delNivel2 = (service.PersonajeCreacion.Claseas ?? []).find((e: any) => `${e?.Extra ?? ''}`.includes('12'));
        expect(delNivel2).toBeDefined();
        const claseasAntes = service.PersonajeCreacion.Claseas;
        expect(service.pgDeAptitudesQuePierde([{ idEspecial: 9720, idExtra: Number(delNivel2?.Id_extra ?? 0) }]))
            .toBe(service.pgDeAptitudes() - 3);
        expect(service.PersonajeCreacion.Claseas).toBe(claseasAntes);
        expect(service.pgDeAptitudesQuePierde([])).toBe(0);
    });

    it('la velocidad de las dotes va a la de las aptitudes, no a la de la raza (la API la suma al leer)', () => {
        const service = crearServicio({});
        darDote(service, 9730, 'Velocidad épica', { Correr: 30 });
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.Correr_aptitudes).toBe(30);
        expect(service.PersonajeCreacion.BonificadoresDotes?.correr).toEqual([{ origen: 'Velocidad épica', extra: null, valor: 30 }]);
    });

    it('la armadura natural y la CA de las dotes suman a la CA (la natural, no de toque) y no se guardan', () => {
        const service = crearServicio({});
        service.recalcularEfectosVentajas();
        const pj = service.PersonajeCreacion;
        const [ca, natural, varios, toque] = [Number(pj.Ca), Number(pj.Armadura_natural), Number(pj.Ca_varios), caToqueYDesprevenidaSinDefensa(pj).toque];
        darDote(service, 9731, 'Piel blindada', { Armadura_natural: 1 });
        darDote(service, 9732, 'Voto de paz', { Armadura_natural: 2, Ca: 2 });
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.Ca).toBe(ca + 5);
        expect(caToqueYDesprevenidaSinDefensa(service.PersonajeCreacion).toque).toBe(toque + 2);
        expect([service.PersonajeCreacion.Armadura_natural, service.PersonajeCreacion.Ca_varios].map(Number)).toEqual([natural, varios]);

        // Un incorporal no tiene armadura natural: solo cuenta lo que suman a la CA.
        service.PersonajeCreacion.Sin_armadura_natural = true;
        expect(caDeDotes(service.PersonajeCreacion.BonificadoresDotes, true)).toEqual({
            total: 2, armaduraNatural: 0, partes: [{ origen: 'Voto de paz', tipo: 'dote', valor: 2 }],
        });
    });

    it('la RC de las dotes se suma a la que ya tiene', () => {
        const service = crearServicio({});
        service.PersonajeCreacion.Raza = { ...service.PersonajeCreacion.Raza, Resistencia_magica: '18' } as any;
        (service as any).razaSeleccionada = { ...(service as any).razaSeleccionada, Resistencia_magica: '18' };
        darDote(service, 9740, 'Resistencia a conjuros mejorada', { Resistencia_conjuros: 2 });
        service.recalcularEfectosVentajas();
        expect(service.PersonajeCreacion.Rcs).toEqual([{ Modificador: '20', Origen: 'Humano, Resistencia a conjuros mejorada' }]);
    });

    it('al juzgar una dote con lo que tenía en un nivel anterior, las salvaciones base de entonces (H5)', () => {
        const prueba = conTabla(9750, 'Clase de salvaciones de prueba', [], 3,
            (n) => ({ Fortaleza: ['+2', '+3', '+3'][n - 1], Reflejos: '+0', Voluntad: ['+0', '+0', '+1'][n - 1] }));
        const service = crearServicio({});
        service.setCatalogoClases([prueba]);
        subir(service, prueba, 3);
        const contexto = { caracteristicas: {}, ataqueBase: 0, nivelesClase: [], dotes: [], habilidades: [], salvacionesBase: { fortaleza: 3, reflejos: 0, voluntad: 1 } };
        expect((service as any).contextoAlNivel(contexto, 0).salvacionesBase).toEqual({ fortaleza: 2, reflejos: 0, voluntad: 0 });
        expect((service as any).contextoAlNivel(contexto, 1).salvacionesBase).toEqual({ fortaleza: 3, reflejos: 0, voluntad: 0 });
    });
});

// Reglas épicas, tanda 8u (E3 y E5 de la revisión del máster de la 8s; `docs/publica/EPICOS_FRONT.md`, «Tanda 8u»).
describe('Tanda 8u: la familiaridad con armas de la raza y las competencias de todas las aptitudes', () => {
    const SENCILLA = 1, MARCIAL = 2, EXOTICA = 3;
    const armas = [
        { Id: 5, Nombre: 'Espada larga', Id_tipo_arma: MARCIAL },
        { Id: 12, Nombre: 'Maza pesada', Id_tipo_arma: SENCILLA },
        { Id: 64, Nombre: 'Urgrosh enano', Id_tipo_arma: EXOTICA },
    ] as any;
    const competenciaMarcial = {
        Id: 302, Nombre: 'Competencia con arma marcial',
        Extras_soportados: { Extra_arma: 1 },
        Extras_disponibles: { Armas: [{ Id: 0, Nombre: 'Elegir' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
        Tipos_arma_del_extra: [{ Id: MARCIAL, Nombre: 'Marcial' }],
    } as any;

    it('E3: el enano toma Competencia con arma marcial con el urgrosh; el humano, no', () => {
        const humano = crearServicio({});
        humano.setCatalogoArmasDotes(armas);
        expect((humano as any).doteAdmiteElArma(competenciaMarcial, 64)).toBeFalse();
        expect((humano as any).doteAdmiteElArma(competenciaMarcial, 5)).toBeTrue();
        const enano = crearServicio({});
        enano.seleccionarRaza({
            ...crearRaza(), Id: 3, Nombre: 'Enano',
            Armas_como_tipo: [{ Arma: { Id: 64, Nombre: 'Urgrosh enano' }, Tipo: { Id: MARCIAL, Nombre: 'Marcial' } }],
        } as Raza);
        enano.setCatalogoArmasDotes(armas);
        expect((enano as any).doteAdmiteElArma(competenciaMarcial, 64)).toBeTrue();
        expect((enano as any).doteAdmiteElArma(competenciaMarcial, 12)).toBeFalse();
    });

    it('la familiaridad racial cuenta como Competencia con arma exótica si es competente con el arma (Manual del jugador, pág. 13)', () => {
        const competenciaExotica = {
            ...competenciaMarcial, Id: 301, Nombre: 'Competencia con arma exótica', Tipos_arma_del_extra: [{ Id: EXOTICA, Nombre: 'Exótica' }],
            Competencias_otorgadas: { Armas: [{ Id: 0, Nombre: 'Elegir', Arma_comodin: 'elegir' }], Grupos_arma: [] },
        } as any;
        const enano = crearServicio({});
        enano.seleccionarRaza({
            ...crearRaza(), Id: 3, Nombre: 'Enano',
            Armas_como_tipo: [{ Arma: { Id: 64, Nombre: 'Urgrosh enano' }, Tipo: { Id: MARCIAL, Nombre: 'Marcial' } }],
        } as Raza);
        enano.setCatalogoArmasDotes(armas);
        enano.setCatalogoDotes([competenciaExotica, competenciaMarcial]);
        const cuenta = (idDote: number, idArma: number) => (enano as any).suRazaDaLaCompetenciaDe(idDote, idArma);
        expect(cuenta(301, 64)).toBeFalse();
        enano.PersonajeCreacion.competencia_arma = [{ Id: 64, Nombre: 'Urgrosh enano' }] as any;
        expect([cuenta(301, 64), cuenta(301, 0), cuenta(301, 5), cuenta(302, 64)]).toEqual([true, true, false, false]);
    });

    it('el arma predilecta de su deidad, si una de sus clases la da (el alma predilecta)', () => {
        const service = crearServicio({});
        service.setCatalogoArmasDotes(armas);
        service.setCatalogoClases([clase({ Id: 60, Nombre: 'Alma predilecta', Competencia_arma_deidad: true }), clase({ Id: 61, Nombre: 'Otra' })]);
        spyOn<any>(service, 'obtenerDeidadSeleccionada').and.returnValue({ Id: 4, Nombre: 'Heironeous', Arma: { Id: 5, Nombre: 'Espada larga' } });
        const ids = (Id: number, Nombre: string) => {
            service.PersonajeCreacion.desgloseClases = [{ Id, Nombre, Nivel: 1 }] as any;
            return (service as any).resolverCompetenciasArmasActuales().map((arma: any) => arma.id);
        };
        expect(ids(60, 'Alma predilecta')).toEqual([5]);
        expect(ids(61, 'Otra')).toEqual([]);
    });

    it('E5: las competencias de una aptitud que no da ninguna de sus clases salen del catálogo de aptitudes', () => {
        const service = crearServicio({});
        service.setCatalogoArmasDotes(armas);
        service.PersonajeCreacion.Claseas = [{ Id: 77, Nombre: 'Senda de la hoja' }] as any;
        const ids = () => (service as any).resolverCompetenciasArmasActuales().map((arma: any) => arma.id);
        expect(ids()).not.toContain(5);
        service.setCatalogoEspeciales([
            { Id: 77, Competencias: { Armas: [{ Id: 5, Nombre: 'Espada larga' }] } as any },
            { Id: 78, Competencias: { Armas: [{ Id: 12, Nombre: 'Maza pesada' }] } as any },
            { Id: 79, Competencias: null },
        ]);
        expect(ids()).toContain(5);
        expect(ids()).not.toContain(12);
    });
});

// C1 y C2 de la revisión del máster de la tanda 11: la energía se elige una vez, con la conversión espontánea (MJ II,
// pág. 195), y la expulsión de cada clase la toma de ella; reciclarla cambia todas.
describe('La conversión espontánea y la expulsión: una sola elección por personaje', () => {
    const CONVERSION = 16281;
    const EXPULSAR = 28;
    const POSITIVA = 501;
    const NEGATIVA = 502;
    const fila = (id: number, nombre: string) => ({
        Especial: { Id: id, Nombre: nombre }, Opcional: 0, Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Id_interno: 0,
    });
    const clerigo = clase({ Id: 4, Nombre: 'Clérigo', Desglose_niveles: [nivel(1, { Especiales: [fila(CONVERSION, 'Conversión espontánea'), fila(EXPULSAR, 'Expulsar')] })] });
    const sacerdote = clase({ Id: 5, Nombre: 'Sacerdote de guerra', Desglose_niveles: [nivel(1, { Especiales: [fila(EXPULSAR, 'Expulsar')] })] });
    const extras = [{ Id_extra: POSITIVA, Extra: 'Energía positiva', Orden: 1 }, { Id_extra: NEGATIVA, Extra: 'Energía negativa', Orden: 2 }];
    const aptitudes = new Map<number, EspecialClaseDetalle | null>([
        [CONVERSION, normalizeEspecial({ Id: CONVERSION, Nombre: 'Conversión espontánea', Una_eleccion: true, Aviso_al_reciclar: 'Solo si su dios lo permite.', Extras: extras })],
        [EXPULSAR, normalizeEspecial({ Id: EXPULSAR, Nombre: 'Expulsar', Una_eleccion: true, Extras: extras, Extras_de: [{ Id: CONVERSION, Nombre: 'Conversión espontánea' }] })],
    ]);

    function servicio(): NuevoPersonajeService {
        const service = crearServicio({ Sabiduria: 14 });
        service.setCatalogoClases([clerigo, sacerdote]);
        const positiva = { idExtra: POSITIVA, extra: 'Energía positiva' };
        const elegir = (c: Clase) => Object.fromEntries(service.obtenerEspecialesExtraPendientesSiguienteNivelClase(c).map((p) => [p.clave, positiva]));
        expect(service.aplicarSiguienteNivelClase(clerigo, null, null, false, null, elegir(clerigo)).aplicado).toBeTrue();
        expect(service.aplicarSiguienteNivelClase(sacerdote, null, null, false, null, elegir(sacerdote)).aplicado).toBeTrue();
        return service;
    }

    it('la expulsión se recicla con la conversión, que cambia también la de la otra clase', () => {
        const service = servicio();
        const huecos = huecosDeRasgo(service, aptitudes);
        const expulsiones = huecos.filter((h) => h.idEspecial === EXPULSAR);
        expect(expulsiones.length).toBe(2);
        expulsiones.forEach((h) => expect(h.motivo).toBe('Expulsar toma su extra de Conversión espontánea: se recicla con ella.'));

        const conversion = huecos.find((h) => h.idEspecial === CONVERSION)!;
        expect(conversion.motivo).toBeNull();
        expect(conversion.aviso).toBe('Solo si su dios lo permite.');
        expect(conversion.opciones.map((o) => o.especial?.idExtra)).toEqual([NEGATIVA]);
        const cambios = derivadasDelCambio(service, conversion, conversion.opciones[0]);
        expect(cambios.map((c) => [c.idClaseDelNivel, c.nivelClase, c.quita?.idExtra, c.pone?.idExtra, c.nombrePone]).sort()).toEqual([
            [4, 1, POSITIVA, NEGATIVA, 'Expulsar (Energía negativa)'],
            [5, 1, POSITIVA, NEGATIVA, 'Expulsar (Energía negativa)'],
        ]);
    });
});
