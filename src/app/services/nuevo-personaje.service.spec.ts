import { ManualesDeLaCampana } from './utils/manuales-campana';
import { GeneradorAutoCuestionario, NuevoPersonajeService } from './nuevo-personaje.service';
import { Clase, ClaseEspecialMascota } from '../interfaces/clase';
import { DeidadDetalle } from '../interfaces/deidad';
import { DominioDetalle } from '../interfaces/dominio';
import { VentajaDetalle } from '../interfaces/ventaja';
import { HabilidadBasicaDetalle } from '../interfaces/habilidad';
import { IdiomaDetalle } from '../interfaces/idioma';
import { createRacialPlaceholder } from './utils/racial-mapper';
import { Plantilla } from '../interfaces/plantilla';
import { Raza } from '../interfaces/raza';
import { TipoCriatura } from '../interfaces/tipo_criatura';
import { createDefaultUserSettings } from '../interfaces/user-settings';
import { UserSettingsService } from './user-settings.service';
import { PersonajeService } from './personaje.service';
import { totalesPersonaje, totalHabilidad } from './utils/personaje-totales';
import { normalizarClaseMoldeado } from './utils/incarnum-mapper';
import { moldeadoEncarnadoApi } from 'src/testing/incarnum';
import { claveDeHabilidad } from './utils/habilidad-clave';
import { normalizeRazaApi } from './utils/raza-mapper';
import { PROLE_SOBRE_API, RAZAS_API } from 'src/testing/razas-mutadas-api';
import { SelectorIdiomaModalComponent } from '../components/nuevo-personaje/selector-idioma-modal/selector-idioma-modal.component';
import {
    ARANA_PEQUENA, ATAQUE_MULTIPLE, BISONTE, CELESTIAL, CLASES_CON_COMPANERO, COMPANERO_ELEVADO, COMPANERO_SABANDIJA, COMPARTIR_CONJUROS,
    DEVOCION, DOTE_ATAQUE_MULTIPLE, EVASION, LOBO, MONSTRUOS_COMPANERO, MONSTRUOS_SABANDIJA, PELEA_SUCIA, PROGRESION_API,
    SEGUNDO_ATAQUE_NATURAL, TEJON, VINCULO,
} from 'src/testing/companero-animal-api';
import { claveCompanero, construirCatalogoCompanerosDesdeMonstruos } from './utils/companero-reglas';
import { leerCompaneroProgresion, leerFamiliarProgresion } from './utils/monstruo-mapper';
import {
    ALERTA, BASICA, CLASES_CON_FAMILIAR, COMPARTIR, CON_ANIMALES, CON_SU_AMO, DRACONICO, DRAGON_FAMILIAR, DRAGON_NEGRO,
    ESCUDRINAR, EVASION_MEJORADA as EVASION_MEJORADA_FAMILIAR, FAMILIAR_MEJORADO, GATO, MEJORADO, MONSTRUOS_FAMILIAR,
    PERRO_INTERMITENTE, PROGRESION_FAMILIAR_API, RC, TRANSMITIR, VINCULO as VINCULO_FAMILIAR,
} from 'src/testing/familiar-api';
import { claveFamiliar, construirCatalogoFamiliaresDesdeMonstruos } from './utils/familiar-reglas';
import { doteAdmiteExtra } from './utils/dote-extras-soportados';

/** Las banderas con las que la API marca los especiales que dan familiar o compañero (`Otorga_*`). */
const BANDERAS_ESPECIAL_MASCOTA: Record<string, Record<string, boolean>> = {
    'Convocar a un familiar': { Otorga_familiar: true },
    'Compañero animal': { Otorga_companero: true },
};

const GENERADOR_CONFIG_STORAGE_KEY = 'fichas35.nuevoPersonaje.generador.config.v1';

function crearVentajaBase(partial: Partial<VentajaDetalle>): VentajaDetalle {
    return {
        Id: 0,
        Nombre: 'Mock',
        Descripcion: '',
        Disipable: false,
        Coste: -1,
        Mejora: 0,
        Caracteristica: false,
        Fuerza: false,
        Destreza: false,
        Constitucion: false,
        Inteligencia: false,
        Sabiduria: false,
        Carisma: false,
        Fortaleza: false,
        Reflejos: false,
        Voluntad: false,
        Iniciativa: false,
        Duplica_oro: false,
        Aumenta_oro: false,
        Idioma_extra: false,
        Manual: { Id: 0, Nombre: '', Pagina: 0 },
        Rasgo: { Id: 0, Nombre: '', Descripcion: '' },
        Idioma: { Id: 0, Nombre: '', Descripcion: '' },
        Habilidad: { Id: 0, Nombre: '', Descripcion: '' },
        Oficial: true,
        ...partial,
    };
}

/**
 * Los huecos de una familia de habilidades como los da `GET /habilidades`: todos con los mismos `Extras` (ids de
 * `rol_dev`), que es de donde sale la familia.
 */
const EXTRAS_SABER: Array<[number, string]> = [[51, 'Arcano'], [55, 'Historia'], [59, 'Los planos'], [60, 'Religión']];
const EXTRAS_ARTESANIA: Array<[number, string]> = [[2, 'Alquimia'], [5, 'Carpintería'], [13, 'Fabricación de trampas'], [14, 'Herrería']];
function huecosDeFamilia(nombre: string, ids: number[], extras: Array<[number, string]>, entrenada = false) {
    return ids.map((id, indice) => ({
        Id_habilidad: id, Nombre: `${nombre} ${indice + 1}`, Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '',
        Soporta_extra: true, Entrenada: entrenada, Extras: extras.map(([Id_extra, Extra]) => ({ Id_extra, Extra, Descripcion: '' })),
    }));
}

function crearClaseBase(partial?: Partial<Clase>): Clase {
    return {
        Id: 1,
        Nombre: 'Guerrero',
        Descripcion: 'Clase de combate',
        Manual: { Id: 1, Nombre: 'Manual base', Pagina: 30 },
        Tipo_dado: { Id: 1, Nombre: 'd10' },
        Puntos_habilidad: { Id: 1, Valor: 2 },
        Nivel_max_claseo: 20,
        Mod_salv_conjuros: '',
        Conjuros: {
            Dependientes_alineamiento: false,
            Divinos: false,
            Arcanos: false,
            Psionicos: false,
            Conocidos_total: false,
            Conocidos_nivel_a_nivel: false,
            Dominio: false,
            puede_elegir_especialidad: false,
            Lanzamiento_espontaneo: false,
            Clase_origen: { Id: 0, Nombre: '' },
            Listado: [],
        },
        Roles: { Dps: true, Tanque: false, Support: false, Utilidad: false },
        Aumenta_clase_lanzadora: false,
        Es_predilecta: false,
        Prestigio: false,
        Tiene_prerrequisitos: false,
        Alineamiento: {
            Id: 0,
            Basico: { Id_basico: 0, Nombre: 'No aplica' },
            Ley: { Id_ley: 0, Nombre: 'No aplica' },
            Moral: { Id_moral: 0, Nombre: 'No aplica' },
            Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
            Descripcion: '',
        },
        Oficial: true,
        Competencias: { Armas: [], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] },
        Habilidades: {
            Base: [],
            Custom: [],
        },
        Idiomas: [],
        Desglose_niveles: [
            {
                Nivel: 1,
                Ataque_base: '+1',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            },
            {
                Nivel: 2,
                Ataque_base: '+2',
                Salvaciones: { Fortaleza: '+3', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            },
        ],
        Prerrequisitos_flags: {},
        Prerrequisitos: {
            subtipo: [],
            caracteristica: [],
            dg: [],
            dominio: [],
            nivel_escuela: [],
            ataque_base: [],
            reserva_psionica: [],
            lanzar_poder_psionico_nivel: [],
            conocer_poder_psionico: [],
            genero: [],
            competencia_arma: [],
            competencia_armadura: [],
            competencia_grupo_arma: [],
            competencia_grupo_armadura: [],
            dote_elegida: [],
            rangos_habilidad: [],
            idioma: [],
            alineamiento_requerido: [],
            alineamiento_prohibido: [],
            actitud_requerido: [],
            actitud_prohibido: [],
            lanzador_arcano: [],
            lanzador_divino: [],
            lanzar_conjuros_arcanos_nivel: [],
            lanzar_conjuros_divinos_nivel: [],
            conjuro_conocido: [],
            aptitud_especial: [],
            clase_especial: [],
            tamano_maximo: [],
            tamano_minimo: [],
            raza: [],
            no_raza: [],
        },
        ...partial,
    };
}

function crearConjurosDiariosMock(nivelesAccesibles: number[] = []): Record<string, number> {
    const diarios: Record<string, number> = {};
    for (let nivel = 0; nivel <= 9; nivel++) {
        diarios[`Nivel_${nivel}`] = -1;
    }
    (nivelesAccesibles ?? [])
        .map((nivel) => Number(nivel))
        .filter((nivel) => Number.isFinite(nivel) && nivel >= 0 && nivel <= 9)
        .forEach((nivel) => {
            diarios[`Nivel_${Math.trunc(nivel)}`] = 0;
        });
    return diarios;
}

describe('NuevoPersonajeService (generador)', () => {
    function setTiradasTabla(service: NuevoPersonajeService, tabla: number, valores: number[]): void {
        const estado = service.EstadoFlujo.generador;
        const fila = estado.tiradasCache[estado.indiceMinimo];
        const inicio = (tabla - 1) * 6;
        for (let i = 0; i < 6; i++) {
            fila[inicio + i] = Number(valores[i] ?? 3);
        }
    }

    function autoCuestionario(parcial?: Partial<GeneradorAutoCuestionario>): GeneradorAutoCuestionario {
        return {
            q1: 'acero_musculo',
            q2: 'primera_segunda_linea',
            q3: 'social',
            ...parcial,
        };
    }

    it('usa defaults cuando no hay configuración persistida', () => {
        const service = new NuevoPersonajeService();
        const estado = service.EstadoFlujo.generador;

        expect(estado.minimoSeleccionado).toBe(13);
        expect(estado.tablasPermitidas).toBe(3);
    });

    it('sincroniza mínimo y tablas desde settings remotos cuando son válidos', async () => {
        const userSettingsSvc = jasmine.createSpyObj<UserSettingsService>('UserSettingsService', [
            'loadGeneradorConfig',
            'loadProfileSettings',
            'saveGeneradorConfig',
            'migrateLegacyLocalConfigOnce',
        ]);
        userSettingsSvc.loadProfileSettings.and.resolveTo({
            ...createDefaultUserSettings().perfil,
        });
        userSettingsSvc.loadGeneradorConfig.and.resolveTo({
            minimoSeleccionado: 8,
            tablasPermitidas: 5,
            updatedAt: Date.now(),
        });
        userSettingsSvc.saveGeneradorConfig.and.resolveTo();
        userSettingsSvc.migrateLegacyLocalConfigOnce.and.resolveTo();

        const service = new NuevoPersonajeService(userSettingsSvc);
        await service.sincronizarConfigGeneradorDesdeCuenta();

        const estado = service.EstadoFlujo.generador;

        expect(estado.minimoSeleccionado).toBe(8);
        expect(estado.tablasPermitidas).toBe(5);
        expect(userSettingsSvc.migrateLegacyLocalConfigOnce).toHaveBeenCalledWith(GENERADOR_CONFIG_STORAGE_KEY);
    });

    it('sincronizarConfigGeneradorDesdeCuenta no pisa un reparto ya empezado', async () => {
        const userSettingsSvc = jasmine.createSpyObj<UserSettingsService>('UserSettingsService', [
            'loadGeneradorConfig',
            'loadProfileSettings',
            'saveGeneradorConfig',
            'migrateLegacyLocalConfigOnce',
        ]);
        userSettingsSvc.loadProfileSettings.and.resolveTo({
            ...createDefaultUserSettings().perfil,
        });
        userSettingsSvc.loadGeneradorConfig.and.resolveTo({
            minimoSeleccionado: 8,
            tablasPermitidas: 5,
            updatedAt: Date.now(),
        });
        userSettingsSvc.saveGeneradorConfig.and.resolveTo();
        userSettingsSvc.migrateLegacyLocalConfigOnce.and.resolveTo();

        const service = new NuevoPersonajeService(userSettingsSvc);
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);
        const poolAntes = service.EstadoFlujo.generador.poolDisponible.slice();

        await service.sincronizarConfigGeneradorDesdeCuenta();

        expect(service.EstadoFlujo.generador.minimoSeleccionado).toBe(13);
        expect(service.EstadoFlujo.generador.tablasPermitidas).toBe(3);
        expect(service.EstadoFlujo.generador.tablaSeleccionada).toBe(1);
        expect(service.EstadoFlujo.generador.poolDisponible).toEqual(poolAntes);
        expect(service.EstadoFlujo.generador.asignaciones.Fuerza).not.toBeNull();

        service.aplicarRestriccionCampanaGenerador({
            tiradaMinimaCaracteristica: 3,
            maxTablasDadosCaracteristicas: 1,
        });
        service.aplicarRestriccionCampanaGenerador(null);

        expect(service.EstadoFlujo.generador.minimoSeleccionado).toBe(8);
        expect(service.EstadoFlujo.generador.tablasPermitidas).toBe(5);
    });

    it('evaluarClaseParaSeleccion no ofrece a un PJ una clase solo de PNJ', () => {
        const service = new NuevoPersonajeService();
        const combatiente = crearClaseBase({ Nombre: 'Combatiente', Clase_pnj: true, Solo_pnj: true });
        service.elegirTipoPersonaje('pj');
        const evaluacion = service.evaluarClaseParaSeleccion(combatiente);
        expect(evaluacion.estado).toBe('blocked_failed');
        expect(evaluacion.razones).toEqual(['Es una clase de PNJ: un personaje jugador no la puede tomar']);
        // Lo que compara el reciclaje (sus prerrequisitos) no cuenta esta regla.
        expect(service.evaluarClaseParaSeleccion(combatiente, { soloPrerrequisitos: true }).estado).toBe('eligible');
        service.elegirTipoPersonaje('pnj');
        expect(service.evaluarClaseParaSeleccion(combatiente).estado).toBe('eligible');
    });

    it('evaluarClaseParaSeleccion considera competencias directas persistidas en el personaje', () => {
        const service = new NuevoPersonajeService();
        service.PersonajeCreacion.competencia_arma = [{ Id: 7, Nombre: 'Espada larga' }];

        const base = crearClaseBase();
        const clase = crearClaseBase({
            Prerrequisitos_flags: { competencia_arma: true },
            Prerrequisitos: {
                ...base.Prerrequisitos,
                competencia_arma: [{ Id_arma: 7, opcional: 0 }],
            },
        });

        const evaluacion = service.evaluarClaseParaSeleccion(clase);

        expect(evaluacion.estado).toBe('eligible');
    });

    it('si no hay configuración remota mantiene defaults', async () => {
        const userSettingsSvc = jasmine.createSpyObj<UserSettingsService>('UserSettingsService', [
            'loadGeneradorConfig',
            'loadProfileSettings',
            'saveGeneradorConfig',
            'migrateLegacyLocalConfigOnce',
        ]);
        userSettingsSvc.loadProfileSettings.and.resolveTo({
            ...createDefaultUserSettings().perfil,
        });
        userSettingsSvc.loadGeneradorConfig.and.resolveTo(null);
        userSettingsSvc.saveGeneradorConfig.and.resolveTo();
        userSettingsSvc.migrateLegacyLocalConfigOnce.and.resolveTo();

        const service = new NuevoPersonajeService(userSettingsSvc);
        await service.sincronizarConfigGeneradorDesdeCuenta();
        const estado = service.EstadoFlujo.generador;

        expect(estado.minimoSeleccionado).toBe(13);
        expect(estado.tablasPermitidas).toBe(3);
    });

    it('normaliza configuración remota inválida hacia límites válidos', async () => {
        const userSettingsSvc = jasmine.createSpyObj<UserSettingsService>('UserSettingsService', [
            'loadGeneradorConfig',
            'loadProfileSettings',
            'saveGeneradorConfig',
            'migrateLegacyLocalConfigOnce',
        ]);
        userSettingsSvc.loadProfileSettings.and.resolveTo({
            ...createDefaultUserSettings().perfil,
        });
        userSettingsSvc.loadGeneradorConfig.and.resolveTo({
            minimoSeleccionado: 50,
            tablasPermitidas: 0,
            updatedAt: Date.now(),
        });
        userSettingsSvc.saveGeneradorConfig.and.resolveTo();
        userSettingsSvc.migrateLegacyLocalConfigOnce.and.resolveTo();

        const service = new NuevoPersonajeService(userSettingsSvc);
        await service.sincronizarConfigGeneradorDesdeCuenta();
        const estado = service.EstadoFlujo.generador;

        expect(estado.minimoSeleccionado).toBe(13);
        expect(estado.tablasPermitidas).toBe(1);
    });

    it('seleccionar tabla activa la pool y cambiar a otra resetea asignaciones', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);

        const cambio = service.seleccionarTablaGenerador(2);

        expect(cambio).toBeTrue();
        expect(service.EstadoFlujo.generador.tablaSeleccionada).toBe(2);
        expect(service.EstadoFlujo.generador.asignaciones.Fuerza).toBeNull();
        expect(service.EstadoFlujo.generador.poolDisponible.length).toBe(6);
    });

    it('setMinimoGenerador persiste y resetea estado del generador', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);

        service.setMinimoGenerador(9);

        const estado = service.EstadoFlujo.generador;
        expect(estado.minimoSeleccionado).toBe(9);
        expect(estado.tablaSeleccionada).toBeNull();
        expect(estado.poolDisponible.length).toBe(0);
        expect(estado.asignaciones.Fuerza).toBeNull();
    });

    it('setTablasPermitidasGenerador persiste y resetea estado del generador', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);

        service.setTablasPermitidasGenerador(4);

        const estado = service.EstadoFlujo.generador;
        expect(estado.tablasPermitidas).toBe(4);
        expect(estado.tablaSeleccionada).toBeNull();
        expect(estado.poolDisponible.length).toBe(0);
        expect(estado.asignaciones.Fuerza).toBeNull();
    });

    it('aplica restricción temporal de campaña al generador sin perder la preferencia base', async () => {
        const userSettingsSvc = jasmine.createSpyObj<UserSettingsService>('UserSettingsService', [
            'loadGeneradorConfig',
            'loadProfileSettings',
            'saveGeneradorConfig',
            'migrateLegacyLocalConfigOnce',
        ]);
        userSettingsSvc.loadProfileSettings.and.resolveTo({
            ...createDefaultUserSettings().perfil,
        });
        userSettingsSvc.loadGeneradorConfig.and.resolveTo({
            minimoSeleccionado: 8,
            tablasPermitidas: 5,
            updatedAt: Date.now(),
        });
        userSettingsSvc.saveGeneradorConfig.and.resolveTo();
        userSettingsSvc.migrateLegacyLocalConfigOnce.and.resolveTo();

        const service = new NuevoPersonajeService(userSettingsSvc);
        await service.sincronizarConfigGeneradorDesdeCuenta();

        service.aplicarRestriccionCampanaGenerador({
            tiradaMinimaCaracteristica: 3,
            maxTablasDadosCaracteristicas: 1,
        });

        expect(service.EstadoFlujo.generador.minimoSeleccionado).toBe(3);
        expect(service.EstadoFlujo.generador.tablasPermitidas).toBe(1);

        service.aplicarRestriccionCampanaGenerador(null);

        expect(service.EstadoFlujo.generador.minimoSeleccionado).toBe(8);
        expect(service.EstadoFlujo.generador.tablasPermitidas).toBe(5);
    });

    it('preserva el reparto si la restricción de campaña sigue siendo compatible con la tabla elegida', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);
        const poolAntes = service.EstadoFlujo.generador.poolDisponible.slice();

        service.aplicarRestriccionCampanaGenerador({
            tiradaMinimaCaracteristica: 13,
            maxTablasDadosCaracteristicas: 1,
        });

        expect(service.EstadoFlujo.generador.tablasPermitidas).toBe(1);
        expect(service.EstadoFlujo.generador.tablaSeleccionada).toBe(1);
        expect(service.EstadoFlujo.generador.poolDisponible).toEqual(poolAntes);
        expect(service.EstadoFlujo.generador.asignaciones.Fuerza).not.toBeNull();
    });

    it('no resetea el reparto al retirar una restricción inexistente o ya equivalente', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarTablaGenerador(1);
        service.asignarDesdePoolACaracteristica('Fuerza', 0);
        const poolAntes = service.EstadoFlujo.generador.poolDisponible.slice();

        service.aplicarRestriccionCampanaGenerador(null);

        expect(service.EstadoFlujo.generador.tablaSeleccionada).toBe(1);
        expect(service.EstadoFlujo.generador.poolDisponible).toEqual(poolAntes);
        expect(service.EstadoFlujo.generador.asignaciones.Fuerza).not.toBeNull();
    });

    it('lo que la campaña no limita (sin dato o `null`) se queda como sin campaña, cada cosa por su lado', () => {
        const service = new NuevoPersonajeService();
        const { minimoSeleccionado, tablasPermitidas } = service.EstadoFlujo.generador;
        for (const restriccion of [{}, { tiradaMinimaCaracteristica: null, maxTablasDadosCaracteristicas: null }]) {
            service.aplicarRestriccionCampanaGenerador(restriccion);
            expect(service.RestriccionCampanaGenerador).toEqual({ minimo: false, tablas: false });
            expect(service.EstadoFlujo.generador).toEqual(jasmine.objectContaining({ minimoSeleccionado, tablasPermitidas }));
        }

        service.aplicarRestriccionCampanaGenerador({ tiradaMinimaCaracteristica: null, maxTablasDadosCaracteristicas: 1 });
        expect(service.RestriccionCampanaGenerador).toEqual({ minimo: false, tablas: true });
        expect(service.EstadoFlujo.generador).toEqual(jasmine.objectContaining({ minimoSeleccionado, tablasPermitidas: 1 }));
    });

    it('evaluarCuestionarioAuto aplica suelo de constitución y activa Q4 cuando hay empate cercano', () => {
        const service = new NuevoPersonajeService();
        const diagnostico = service.evaluarCuestionarioAuto(autoCuestionario({
            q1: 'acero_musculo',
            q2: 'evitar_contacto',
            q3: 'explorar',
        }));

        expect(diagnostico.score.Constitucion).toBeGreaterThan(0);
        expect(diagnostico.requierePregunta4).toBeTrue();
        expect(diagnostico.recomendacion).not.toBeNull();
    });

    it('evaluarCuestionarioAuto recomienda clases por combinaciones representativas', () => {
        const service = new NuevoPersonajeService();

        const desInt = service.evaluarCuestionarioAuto(autoCuestionario({
            q1: 'rapidez_precision',
            q2: 'evitar_contacto',
            q3: 'manitas',
        }));
        expect(desInt.recomendacion?.clases).toEqual(['Pícaro', 'Mago']);

        const intCon = service.evaluarCuestionarioAuto(autoCuestionario({
            q1: 'magia_arcana',
            q2: 'delante',
            q3: 'investigar',
        }));
        expect(intCon.recomendacion?.clases).toEqual(['Mago', 'Guerrero psíquico']);
    });

    it('evaluarCuestionarioAuto usa fallback por top1 cuando no hay combinación exacta', () => {
        const service = new NuevoPersonajeService();
        const diagnostico = service.evaluarCuestionarioAuto(autoCuestionario({
            q1: 'rapidez_precision',
            q2: 'delante',
            q3: 'explorar',
        }));

        expect(diagnostico.recomendacion?.top1).toBe('Constitucion');
        expect(diagnostico.recomendacion?.clases).toEqual(['Guerrero', 'Clérigo']);
    });

    it('evaluarCuestionarioAuto afina orden por top3 cuando top2 y top3 están muy cerca', () => {
        const service = new NuevoPersonajeService();
        const diagnostico = service.evaluarCuestionarioAuto(autoCuestionario({
            q1: 'labia_presencia',
            q2: 'atras_control_apoyo',
            q3: 'manitas',
        }));

        expect(diagnostico.recomendacion?.top1).toBe('Carisma');
        expect(diagnostico.recomendacion?.top2).toBe('Inteligencia');
        expect(diagnostico.recomendacion?.top3).toBe('Destreza');
        expect(diagnostico.recomendacion?.afinadaPorTop3).toBeTrue();
        expect(diagnostico.recomendacion?.clases).toEqual(['Bardo', 'Hechicero']);
    });

    it('autoRepartirGenerador exige Q4 cuando el score queda en zona de desempate', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(1);
        setTiradasTabla(service, 1, [18, 17, 16, 15, 14, 13]);

        const resultado = service.autoRepartirGenerador(autoCuestionario({
            q1: 'acero_musculo',
            q2: 'evitar_contacto',
            q3: 'explorar',
        }));

        expect(resultado.aplicado).toBeFalse();
    });

    it('autoRepartirGenerador elige la tabla con mayor total', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(3);
        setTiradasTabla(service, 1, [10, 10, 10, 10, 10, 10]);
        setTiradasTabla(service, 2, [15, 15, 15, 15, 15, 15]);
        setTiradasTabla(service, 3, [13, 13, 13, 13, 13, 13]);

        const resultado = service.autoRepartirGenerador(autoCuestionario({
            q1: 'fe_naturaleza_espiritu',
            q2: 'delante',
            q3: 'social',
        }));

        expect(resultado.aplicado).toBeTrue();
        expect(resultado.tablaSeleccionada).toBe(2);
    });

    it('autoRepartirGenerador desempata por mayor valor máximo y luego por menor número de tabla', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(2);
        setTiradasTabla(service, 1, [18, 12, 12, 12, 12, 12]);
        setTiradasTabla(service, 2, [17, 13, 12, 12, 12, 12]);

        let resultado = service.autoRepartirGenerador(autoCuestionario({
            q1: 'fe_naturaleza_espiritu',
            q2: 'delante',
            q3: 'social',
        }));
        expect(resultado.tablaSeleccionada).toBe(1);

        service.resetearGeneradorCaracteristicas();
        setTiradasTabla(service, 1, [16, 16, 16, 14, 14, 14]);
        setTiradasTabla(service, 2, [16, 16, 16, 14, 14, 14]);
        resultado = service.autoRepartirGenerador(autoCuestionario({
            q1: 'fe_naturaleza_espiritu',
            q2: 'delante',
            q3: 'social',
        }));
        expect(resultado.tablaSeleccionada).toBe(1);
    });

    it('autoRepartirGenerador asigna según scoring del cuestionario', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(1);
        setTiradasTabla(service, 1, [18, 17, 16, 15, 14, 13]);

        service.autoRepartirGenerador(autoCuestionario({
            q1: 'fe_naturaleza_espiritu',
            q2: 'delante',
            q3: 'social',
        }));

        const asigs = service.EstadoFlujo.generador.asignaciones;
        expect(asigs.Constitucion).toBe(18);
        expect(asigs.Sabiduria).toBe(17);
        expect(asigs.Carisma).toBe(16);
        expect(asigs.Fuerza).toBe(15);
        expect(asigs.Destreza).toBe(14);
        expect(asigs.Inteligencia).toBe(13);
    });

    it('autoRepartirGenerador ajusta prioridad por modificadores raciales', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(1);
        service.PersonajeCreacion.Raza = {
            Modificadores: {
                Fuerza: 0,
                Destreza: 4,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
        } as any;
        setTiradasTabla(service, 1, [18, 17, 16, 15, 14, 13]);

        service.autoRepartirGenerador(autoCuestionario({
            q1: 'acero_musculo',
            q2: 'evitar_contacto',
            q3: 'explorar',
            q4: 'percepcion',
        }));

        const asigs = service.EstadoFlujo.generador.asignaciones;
        expect((asigs.Destreza ?? 0)).toBeGreaterThan(asigs.Fuerza ?? 0);
    });

    it('autoRepartirGenerador respeta características perdidas', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(1);
        service.PersonajeCreacion.Caracteristicas_perdidas = {
            ...service.PersonajeCreacion.Caracteristicas_perdidas,
            Constitucion: true,
        };
        service.PersonajeCreacion.Constitucion_perdida = true;
        setTiradasTabla(service, 1, [18, 17, 16, 15, 14, 13]);

        service.autoRepartirGenerador(autoCuestionario({
            q1: 'fe_naturaleza_espiritu',
            q2: 'delante',
            q3: 'social',
        }));

        const asigs = service.EstadoFlujo.generador.asignaciones;
        expect(asigs.Constitucion).toBe(0);
        expect(asigs.Sabiduria).toBe(18);
    });

    it('autoRepartirGenerador guarda progreso de Auto_reparto en personaje', () => {
        const service = new NuevoPersonajeService();
        const respuestas = autoCuestionario({
            q1: 'rapidez_precision',
            q2: 'primera_segunda_linea',
            q3: 'manitas',
        });

        service.setAutoRepartoGuardado(respuestas);
        const guardado = service.getAutoRepartoGuardado();

        expect(guardado).not.toBeNull();
        expect(guardado?.respuestas.q1).toBe('rapidez_precision');
        expect(guardado?.aplicadoAutomaticamente).toBeFalse();
        expect(guardado?.recomendacion).not.toBeNull();
    });

    it('autoRepartirGenerador deja el estado listo para finalizar', () => {
        const service = new NuevoPersonajeService();
        service.setTablasPermitidasGenerador(1);
        setTiradasTabla(service, 1, [18, 17, 16, 15, 14, 13]);

        const resultado = service.autoRepartirGenerador(autoCuestionario({
            q1: 'magia_arcana',
            q2: 'atras_control_apoyo',
            q3: 'investigar',
        }));

        expect(resultado.aplicado).toBeTrue();
        expect(service.puedeFinalizarGenerador()).toBeTrue();
        expect(service.getAutoRepartoGuardado()?.aplicadoAutomaticamente).toBeTrue();
    });
});

describe('NuevoPersonajeService (borrador local)', () => {
    const uid = 'uid-borrador-test';
    const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;

    function crearTipoBase(): TipoCriatura {
        return {
            Id: 1,
            Nombre: 'Humanoide',
            Descripcion: 'Mock',
            Manual: 'Mock',
            Id_tipo_dado: 1,
            Tipo_dado: 8,
            Id_ataque: 1,
            Id_fortaleza: 1,
            Id_reflejos: 1,
            Id_voluntad: 1,
            Id_puntos_habilidad: 1,
            Come: true,
            Respira: true,
            Duerme: true,
            Recibe_criticos: true,
            Puede_ser_flanqueado: true,
            Pierde_constitucion: false,
            Limite_inteligencia: 0,
            Tesoro: 'Normal',
            Id_alineamiento: 0,
            Rasgos: [],
            Oficial: true,
        };
    }

    function crearRazaDraft(): Raza {
        const tipo = crearTipoBase();
        return {
            Id: 10,
            Nombre: 'Humano',
            Ajuste_nivel: 1,
            Manual: 'Manual base',
            Clase_predilecta: 'Guerrero',
            Modificadores: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Alineamiento: {
                Id: 1,
                Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                Ley: { Id_ley: 1, Nombre: 'Siempre legal', Valor: 1, Prohibe: false, Id_prioridad: 3 },
                Moral: { Id_moral: 1, Nombre: 'Siempre bueno', Valor: 1, Prohibe: false, Id_prioridad: 3 },
                Prioridad: { Id_prioridad: 1, Nombre: 'Moral' },
                Descripcion: '',
            },
            Oficial: true,
            Ataques_naturales: '',
            Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
            Dgs_adicionales: {
                Cantidad: 0,
                Dado: 'd8',
                Tipo_criatura: 'Humanoide',
                Ataque_base: 0,
                Dotes_extra: 0,
                Puntos_habilidad: 0,
                Multiplicador_puntos_habilidad: 1,
                Fortaleza: 0,
                Reflejos: 0,
                Voluntad: 0,
            },
            Reduccion_dano: '',
            Resistencia_magica: '',
            Resistencia_energia: '',
            Heredada: false,
            Mutada: false,
            Cambios_mutacion: [],
            Prerrequisitos: {
                actitud_prohibido: [],
                actitud_requerido: [],
                alineamiento_prohibido: [],
                alineamiento_requerido: [],
                tipo_criatura: [],
            },
            Armadura_natural: 0,
            Varios_armadura: 0,
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Maniobrabilidad: {
                Id: 0,
                Nombre: '-',
                Velocidad_avance: '',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '',
                Rotacion: '',
                Giro_max: '',
                Angulo_ascenso: '',
                Velocidad_ascenso: '',
                Angulo_descenso: '',
                Descenso_ascenso: 0,
            },
            Trepar: 0,
            Excavar: 0,
            Altura_rango_inf: 1.5,
            Altura_rango_sup: 1.9,
            Peso_rango_inf: 55,
            Peso_rango_sup: 85,
            Edad_adulto: 20,
            Edad_mediana: 40,
            Edad_viejo: 60,
            Edad_venerable: 80,
            Espacio: 5,
            Alcance: 5,
            Tipo_criatura: tipo,
            Subtipos: [],
            Sortilegas: [],
            Raciales: [createRacialPlaceholder('Sentidos agudos')],
            Habilidades: { Base: [], Custom: [] },
            DotesContextuales: [],
        };
    }

    function crearPlantillaDraft(partial?: Partial<Plantilla>): Plantilla {
        return {
            Id: 900,
            Nombre: 'Plantilla draft',
            Descripcion: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Tamano: { Id: 0, Nombre: '-', Modificador: 0, Modificador_presa: 0 },
            Tipo_dado: { Id_tipo_dado: 0, Nombre: '' },
            Actualiza_dg: false,
            Modificacion_dg: { Id_paso_modificacion: 0, Nombre: '' },
            Modificacion_tamano: { Id_paso_modificacion: 0, Nombre: '' },
            Iniciativa: 0,
            Velocidades: '',
            Ca: '',
            Ataque_base: 0,
            Presa: 0,
            Ataques: '',
            Ataque_completo: '',
            Reduccion_dano: '',
            Resistencia_conjuros: '',
            Resistencia_elemental: '',
            Fortaleza: 0,
            Reflejos: 0,
            Voluntad: 0,
            Modificadores_caracteristicas: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Minimos_caracteristicas: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Ajuste_nivel: 0,
            Licantronia_dg: { Id_dado: 0, Dado: '', Multiplicador: 0, Suma: 0 },
            Cd: 0,
            Puntos_habilidad: { Suma: 0, Suma_fija: 0 },
            Nacimiento: false,
            Movimientos: { Correr: 0, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
            Maniobrabilidad: {
                Id: 0,
                Nombre: '',
                Velocidad_avance: '',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '',
                Rotacion: '',
                Giro_max: '',
                Angulo_ascenso: '',
                Velocidad_ascenso: '',
                Angulo_descenso: '',
                Descenso_ascenso: 0,
            },
            Alineamiento: {
                Id: 0,
                Basico: { Id_basico: 0, Nombre: '' },
                Ley: { Id_ley: 0, Nombre: '' },
                Moral: { Id_moral: 0, Nombre: '' },
                Prioridad: { Id_prioridad: 0, Nombre: '' },
                Descripcion: '',
            },
            Oficial: true,
            Dotes: [],
            Subtipos: [],
            Habilidades: [],
            Sortilegas: [],
            Prerrequisitos_flags: {
                actitud_requerido: false,
                actitud_prohibido: false,
                alineamiento_requerido: false,
                caracteristica: false,
                criaturas_compatibles: false,
            },
            Prerrequisitos: {
                actitud_requerido: [],
                actitud_prohibido: [],
                alineamiento_requerido: [],
                caracteristica: [],
                criaturas_compatibles: [],
            },
            Compatibilidad_tipos: [],
            ...partial,
        } as Plantilla;
    }

    beforeEach(() => {
        localStorage.removeItem(storageKey);
    });

    afterEach(() => {
        localStorage.removeItem(storageKey);
    });

    it('serializa y rehidrata un borrador valido', () => {
        const service = new NuevoPersonajeService();
        const raza = crearRazaDraft();
        service.seleccionarRaza(raza);
        service.PersonajeCreacion.Nombre = 'Aldric';
        service.actualizarPasoActual('basicos');
        service.activarPersistenciaBorradorLocal(uid);
        service.persistirBorradorLocalAhora();

        const restaurado = new NuevoPersonajeService();
        expect(restaurado.restaurarBorradorLocal(uid)).toBeTrue();
        expect(restaurado.PersonajeCreacion.Nombre).toBe('Aldric');
        expect(restaurado.RazaSeleccionada?.Nombre).toBe('Humano');
        expect(restaurado.EstadoFlujo.pasoActual).toBe('basicos');
    });

    it('el borrador conserva de qué clase es cada habilidad (multiclase)', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarRaza(crearRazaDraft());
        (service as any).habilidadesDeClasePorOrigen = { 'clase:guerrero': ['habilidad:7'] };
        service.activarPersistenciaBorradorLocal(uid);
        service.persistirBorradorLocalAhora();

        const restaurado = new NuevoPersonajeService();
        expect(restaurado.restaurarBorradorLocal(uid)).toBeTrue();
        expect((restaurado as any).habilidadesDeClasePorOrigen['clase:guerrero']).toEqual(['habilidad:7']);
    });

    it('al restaurar el borrador tras los niveles, los modificadores de las dotes elegidas siguen, una sola vez', () => {
        const service = new NuevoPersonajeService();
        const dote = {
            Id: 501, Nombre: 'Gran fortaleza', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Modificadores: { Fortaleza: 2, Iniciativa: 1 },
        } as any;
        service.seleccionarRaza({ ...crearRazaDraft(), Dotes_adicionales: 1 } as Raza);
        service.setCatalogoDotes([dote]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;
        const [pendiente] = service.registrarDotesPendientesPorRazaExtras('Humano');
        expect(service.aplicarDotePendiente(pendiente.id, { idDote: 501, idExtra: 0, extra: 'No aplica' })).toBeTrue();
        service.activarPersistenciaBorradorLocal(uid);
        service.persistirBorradorLocalAhora();

        const restaurado = new NuevoPersonajeService();
        expect(restaurado.restaurarBorradorLocal(uid)).toBeTrue();
        restaurado.recalcularEfectosVentajas();

        const deLaDote = (mods: any[], clave: string) => mods.filter((mod) => mod[clave] === 'Dote: Gran fortaleza');
        expect(deLaDote(restaurado.PersonajeCreacion.Salvaciones.fortaleza.modsVarios, 'origen').map((mod) => mod.valor)).toEqual([2]);
        expect(deLaDote(restaurado.PersonajeCreacion.Iniciativa_varios as any[], 'Origen').map((mod) => mod.Valor)).toEqual([1]);
    });

    it('ignora borradores corruptos o de otro uid', () => {
        localStorage.setItem(storageKey, '{mal json');
        const service = new NuevoPersonajeService();
        expect(service.restaurarBorradorLocal(uid)).toBeFalse();

        localStorage.setItem(storageKey, JSON.stringify({
            version: 1,
            uid: 'otro-uid',
            updatedAt: Date.now(),
            personaje: { Nombre: 'Intruso' },
            estadoFlujoPersistible: { pasoActual: 'basicos' },
        }));
        expect(service.restaurarBorradorLocal(uid)).toBeFalse();
    });

    it('descarta y elimina borradores caducados de mas de 24 horas', () => {
        localStorage.setItem(storageKey, JSON.stringify({
            version: 1,
            uid,
            updatedAt: Date.now() - (24 * 60 * 60 * 1000) - 1,
            personaje: { Nombre: 'Aldric' },
            estadoFlujoPersistible: { pasoActual: 'basicos' },
        }));

        const service = new NuevoPersonajeService();

        expect(service.puedeOfrecerRestauracionBorrador(uid)).toBeFalse();
        expect(service.restaurarBorradorLocal(uid)).toBeFalse();
        expect(localStorage.getItem(storageKey)).toBeNull();
    });

    it('la sesión de habilidades se guarda por catálogo e id, y la de un borrador de antes (solo el id) vale para los dos', () => {
        const base = new NuevoPersonajeService();
        base.setCatalogoHabilidades(huecosDeFamilia('Artesanía', [2], EXTRAS_ARTESANIA));
        base.seleccionarRaza(crearRazaDraft());
        base.PersonajeCreacion.Nombre = 'Aldric';
        // Como en `rol_dev`: la personalizada 2 (Autohipnosis), con un rango, y la habilidad 2 (Artesanía 1), sin rangos.
        base.PersonajeCreacion.Habilidades.push({
            Id: 2, Nombre: 'Autohipnosis', Clasea: true, Car: 'Sabiduría', Mod_car: 0, Rangos: 1, Rangos_varios: 0, Extra: '', Varios: '',
            Custom: true, Bonos_varios: [],
        } as any);
        base.iniciarDistribucionHabilidadesPorClase(crearClaseBase());
        base.activarPersistenciaBorradorLocal(uid);
        base.persistirBorradorLocalAhora();
        base.desactivarPersistenciaBorradorLocal();

        const borrador = JSON.parse(localStorage.getItem(storageKey) as string);
        expect(borrador.estadoFlujoPersistible.habilidades.rangosIniciales[claveDeHabilidad(2, true)]).toBe(1);
        expect(borrador.estadoFlujoPersistible.habilidades.rangosIniciales[claveDeHabilidad(2, false)]).toBe(0);

        borrador.estadoFlujoPersistible.habilidades.rangosIniciales = { 2: 1 };
        borrador.estadoFlujoPersistible.habilidades.classSkillTemporales = [2];
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        const restaurado = new NuevoPersonajeService();
        expect(restaurado.restaurarBorradorLocal(uid)).toBeTrue();
        const flujo = restaurado.EstadoFlujo.habilidades;
        expect(flujo.rangosIniciales).toEqual({ [claveDeHabilidad(2, false)]: 1, [claveDeHabilidad(2, true)]: 1 });
        expect(flujo.classSkillTemporales).toEqual([claveDeHabilidad(2, false), claveDeHabilidad(2, true)]);
    });

    it('limpia el borrador cuando se reinicia y se persiste de nuevo', () => {
        const service = new NuevoPersonajeService();
        service.seleccionarRaza(crearRazaDraft());
        service.PersonajeCreacion.Nombre = 'Aldric';
        service.activarPersistenciaBorradorLocal(uid);
        service.persistirBorradorLocalAhora();
        expect(localStorage.getItem(storageKey)).not.toBeNull();

        service.reiniciar();
        service.persistirBorradorLocalAhora();
        expect(localStorage.getItem(storageKey)).toBeNull();
    });

    it('degrada a un paso valido si el borrador restaurado ya no es compatible', () => {
        const base = new NuevoPersonajeService();
        base.seleccionarRaza(crearRazaDraft());
        base.PersonajeCreacion.Nombre = 'Aldric';
        base.activarPersistenciaBorradorLocal(uid);
        base.persistirBorradorLocalAhora();
        base.desactivarPersistenciaBorradorLocal();

        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'clases';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = false;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        const service = new NuevoPersonajeService();
        expect(service.restaurarBorradorLocal(uid)).toBeTrue();
        expect(service.EstadoFlujo.pasoActual).toBe('basicos');
    });

    it('restaura el paso avanzado cuando el borrador sí tenía características generadas', () => {
        const base = new NuevoPersonajeService();
        base.seleccionarRaza(crearRazaDraft());
        base.PersonajeCreacion.Nombre = 'Aldric';
        base.activarPersistenciaBorradorLocal(uid);
        base.persistirBorradorLocalAhora();
        base.desactivarPersistenciaBorradorLocal();

        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'clases';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        const service = new NuevoPersonajeService();
        expect(service.restaurarBorradorLocal(uid)).toBeTrue();
        expect(service.EstadoFlujo.pasoActual).toBe('clases');
        expect(service.EstadoFlujo.caracteristicasGeneradas).toBeTrue();
    });

    it('expone un resumen del borrador local con id de personaje persistido', () => {
        const base = new NuevoPersonajeService();
        base.seleccionarRaza(crearRazaDraft());
        base.PersonajeCreacion.Id = 123;
        base.PersonajeCreacion.Nombre = 'Aldric';
        base.actualizarPasoActual('conjuros');
        base.activarPersistenciaBorradorLocal(uid);
        base.persistirBorradorLocalAhora();
        base.desactivarPersistenciaBorradorLocal();

        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'conjuros';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        const service = new NuevoPersonajeService();
        expect(service.getResumenBorradorLocal(uid)).toEqual(jasmine.objectContaining({
            personajeId: 123,
            nombre: 'Aldric',
            pasoActual: 'conjuros',
            caracteristicasGeneradas: true,
        }));
    });

    it('restaura drafts legacy sin volver a sumar modificadores de plantilla sobre las características', () => {
        const base = new NuevoPersonajeService();
        base.seleccionarRaza(crearRazaDraft());
        base.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 10,
            Inteligencia: 10,
            Sabiduria: 10,
            Carisma: 10,
        });
        base.agregarPlantillaSeleccion(crearPlantillaDraft({
            Id: 901,
            Nombre: 'Licántropo lince',
            Modificadores_caracteristicas: {
                Fuerza: 2,
                Destreza: 4,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
        }));
        base.activarPersistenciaBorradorLocal(uid);
        base.persistirBorradorLocalAhora();
        base.desactivarPersistenciaBorradorLocal();

        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        delete borrador.estadoFlujoPersistible.ventajas.baseCaracteristicas;
        delete borrador.estadoFlujoPersistible.ventajas.baseRaciales;
        delete borrador.estadoFlujoPersistible.ventajas.baseIdiomas;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        const restaurado1 = new NuevoPersonajeService();
        expect(restaurado1.restaurarBorradorLocal(uid)).toBeTrue();
        expect(restaurado1.PersonajeCreacion.Fuerza).toBe(16);
        expect(restaurado1.PersonajeCreacion.Destreza).toBe(16);

        restaurado1.activarPersistenciaBorradorLocal(uid);
        restaurado1.persistirBorradorLocalAhora();
        restaurado1.desactivarPersistenciaBorradorLocal();

        const restaurado2 = new NuevoPersonajeService();
        expect(restaurado2.restaurarBorradorLocal(uid)).toBeTrue();
        expect(restaurado2.PersonajeCreacion.Fuerza).toBe(16);
        expect(restaurado2.PersonajeCreacion.Destreza).toBe(16);
    });
});

describe('NuevoPersonajeService (ventajas/desventajas)', () => {
    let service: NuevoPersonajeService;
    let ventajaFuerza: VentajaDetalle;
    let ventajaSalvacion: VentajaDetalle;
    let ventajaHabilidad: VentajaDetalle;
    let ventajaIdioma: VentajaDetalle;
    let ventajaRasgo: VentajaDetalle;
    let ventajaOro: VentajaDetalle;
    let desventajaPuntos: VentajaDetalle;
    let habilidadAvistar: HabilidadBasicaDetalle;
    let idiomaComun: IdiomaDetalle;

    beforeEach(() => {
        service = new NuevoPersonajeService();

        habilidadAvistar = {
            Id_habilidad: 1,
            Nombre: 'Avistar',
            Id_caracteristica: 5,
            Caracteristica: 'Sabiduria',
            Descripcion: '',
            Soporta_extra: false,
            Entrenada: false,
            Extras: [],
        };
        service.setCatalogoHabilidades([habilidadAvistar]);

        idiomaComun = {
            Id: 1,
            Nombre: 'Comun',
            Descripcion: 'Idioma comun',
            Secreto: false,
            Oficial: true,
        };
        service.setCatalogoIdiomas([idiomaComun]);

        ventajaFuerza = crearVentajaBase({
            Id: 101,
            Nombre: 'Fuerza brutal',
            Coste: -2,
            Mejora: 2,
            Fuerza: true,
        });
        ventajaSalvacion = crearVentajaBase({
            Id: 102,
            Nombre: 'Voluntad firme',
            Coste: -1,
            Mejora: 1,
            Voluntad: true,
            Iniciativa: true,
        });
        ventajaHabilidad = crearVentajaBase({
            Id: 103,
            Nombre: 'Ojo agudo',
            Coste: -1,
            Mejora: 2,
            Habilidad: { Id: 1, Nombre: 'Avistar', Descripcion: '' },
        });
        ventajaIdioma = crearVentajaBase({
            Id: 104,
            Nombre: 'Linguista',
            Coste: -1,
            Mejora: 0,
            Idioma_extra: true,
        });
        ventajaRasgo = crearVentajaBase({
            Id: 105,
            Nombre: 'Rasgo raro',
            Coste: -1,
            Mejora: 0,
            Rasgo: { Id: 7, Nombre: 'Sangre antigua', Descripcion: '' },
        });
        ventajaOro = crearVentajaBase({
            Id: 106,
            Nombre: 'Avaro',
            Coste: -1,
            Mejora: 0,
            Duplica_oro: true,
            Aumenta_oro: true,
        });
        desventajaPuntos = crearVentajaBase({
            Id: 201,
            Nombre: 'Miope',
            Coste: 2,
            Mejora: 0,
        });

        service.setCatalogosVentajas(
            [ventajaFuerza, ventajaSalvacion, ventajaHabilidad, ventajaIdioma, ventajaRasgo, ventajaOro],
            [desventajaPuntos]
        );
    });

    it('selección de desventaja aumenta puntos disponibles', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        expect(service.EstadoFlujo.ventajas.puntosDisponibles).toBe(2);
    });

    it('selección de ventaja consume puntos y respeta límite de 3', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaFuerza.Id);
        service.toggleVentaja(ventajaSalvacion.Id);
        service.toggleVentaja(ventajaHabilidad.Id);
        const cuarto = service.toggleVentaja(ventajaRasgo.Id);

        expect(service.EstadoFlujo.ventajas.seleccionVentajas.length).toBe(3);
        expect(service.EstadoFlujo.ventajas.puntosGastados).toBe(4);
        expect(cuarto.toggled).toBeFalse();
        expect(cuarto.reason).toBe('max_reached');
    });

    it('déficit permite edición pero bloquea continuar', () => {
        service.toggleVentaja(ventajaFuerza.Id);
        expect(service.EstadoFlujo.ventajas.hayDeficit).toBeTrue();
        expect(service.puedeContinuarDesdeVentajas()).toBeFalse();
    });

    it('seleccionar y deseleccionar revierte características con origen', () => {
        const base = service.PersonajeCreacion.Fuerza;
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaFuerza.Id);
        expect(service.PersonajeCreacion.Fuerza).toBe(base + 2);
        expect(service.PersonajeCreacion.CaracteristicasVarios.Fuerza.length).toBe(1);

        service.toggleVentaja(ventajaFuerza.Id);
        expect(service.PersonajeCreacion.Fuerza).toBe(base);
        expect(service.PersonajeCreacion.CaracteristicasVarios.Fuerza.length).toBe(0);
    });

    it('seleccionar y deseleccionar revierte salvaciones, iniciativa y habilidades', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaSalvacion.Id);
        service.toggleVentaja(ventajaHabilidad.Id);
        expect(service.PersonajeCreacion.Salvaciones.voluntad.modsVarios.length).toBe(1);
        expect(service.PersonajeCreacion.Iniciativa_varios.length).toBe(1);
        expect(service.PersonajeCreacion.Habilidades.find(h => h.Id === 1)?.Rangos_varios).toBe(2);

        service.toggleVentaja(ventajaSalvacion.Id);
        service.toggleVentaja(ventajaHabilidad.Id);
        expect(service.PersonajeCreacion.Salvaciones.voluntad.modsVarios.length).toBe(0);
        expect(service.PersonajeCreacion.Iniciativa_varios.length).toBe(0);
        expect(service.PersonajeCreacion.Habilidades.find(h => h.Id === 1)?.Rangos_varios).toBe(0);
    });

    it('Rasgo se añade deduplicado', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaRasgo.Id);
        service.toggleVentaja(ventajaRasgo.Id);
        service.toggleVentaja(ventajaRasgo.Id);
        expect(service.PersonajeCreacion.Raciales.filter(r => r.Nombre === 'Sangre antigua').length).toBe(1);
    });

    it('seleccionarRaza precarga raciales desde la raza', () => {
        const svc = new NuevoPersonajeService();
        const racialBase = createRacialPlaceholder('Sangre antigua', 5);
        const sortilegaBase = {
            Conjuro: { Id: 9, Nombre: 'Detectar pensamientos' },
            Nivel_lanzador: 8,
            Usos_diarios: 'A voluntad',
            Descripcion: 'Innata',
            Dgs_necesarios: 0,
            Origen: '',
        };
        const razaMock = {
            Id: 1,
            Nombre: 'Elfo',
            Alineamiento: {
                Basico: { Nombre: 'Neutral autentico' },
            },
            Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Edad_adulto: 20,
            Altura_rango_inf: 1.7,
            Peso_rango_inf: 65,
            Heredada: false,
            Raciales: [racialBase],
            Sortilegas: [sortilegaBase],
        } as unknown as Raza;

        svc.seleccionarRaza(razaMock);

        expect(svc.PersonajeCreacion.Raciales.length).toBe(1);
        expect(svc.PersonajeCreacion.Raciales[0].Id).toBe(5);
        expect(svc.PersonajeCreacion.Raciales[0].Nombre).toBe('Sangre antigua');
        expect(svc.PersonajeCreacion.Raciales[0].Origen).toBe('Elfo');
        expect(svc.PersonajeCreacion.Sortilegas.length).toBe(1);
        expect(svc.PersonajeCreacion.Sortilegas[0].Conjuro.Nombre).toBe('Detectar pensamientos');
        expect(svc.PersonajeCreacion.Sortilegas[0].Origen).toBe('Elfo');
    });

    it('seleccionarRaza reemplaza sortilegas previas cuando la nueva raza no aporta', () => {
        const svc = new NuevoPersonajeService();
        svc.PersonajeCreacion.Sortilegas = [{
            Conjuro: { Id: 5, Nombre: 'Imagen silenciosa' } as any,
            Nivel_lanzador: 3,
            Usos_diarios: '1/dia',
            Descripcion: '',
            Dgs_necesarios: 0,
            Origen: 'Raza vieja',
        }];

        const razaSinSortilegas = {
            Id: 1,
            Nombre: 'Humano',
            Alineamiento: { Basico: { Nombre: 'Neutral autentico' } },
            Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Edad_adulto: 20,
            Altura_rango_inf: 1.7,
            Peso_rango_inf: 65,
            Heredada: false,
            Raciales: [],
            Sortilegas: [],
        } as unknown as Raza;

        svc.seleccionarRaza(razaSinSortilegas);

        expect(svc.PersonajeCreacion.Sortilegas.length).toBe(0);
    });

    it('seleccionarRaza aplica habilidades otorgadas como Rangos_varios sin hacerlas claseas (bonificador racial)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([{
            Id_habilidad: 1,
            Nombre: 'Avistar',
            Id_caracteristica: 5,
            Caracteristica: 'Sabiduria',
            Descripcion: '',
            Soporta_extra: false,
            Entrenada: false,
            Extras: [],
        }]);
        const razaConHabilidades = {
            Id: 1,
            Nombre: 'Elfo',
            Alineamiento: { Basico: { Nombre: 'Neutral autentico' } },
            Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Edad_adulto: 20,
            Altura_rango_inf: 1.7,
            Peso_rango_inf: 65,
            Heredada: false,
            Raciales: [],
            Sortilegas: [],
            Habilidades: {
                Base: [{ Id_habilidad: 1, Habilidad: 'Avistar', Cantidad: 2, Varios: '+2 racial' }],
                Custom: [],
            },
        } as unknown as Raza;

        svc.seleccionarRaza(razaConHabilidades);

        const avistar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 1);
        expect(avistar?.Clasea).toBeFalse();
        expect(avistar?.Rangos_varios).toBe(2);
        expect(`${avistar?.Varios ?? ''}`).toContain('Elfo');
    });

    it('seleccionarRaza no junta una habilidad del catálogo con una personalizada del mismo id: son dos, sin hacerlas cláseas', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([]);
        const razaConDuplicadas = {
            Id: 1,
            Nombre: 'Elfo',
            Alineamiento: { Basico: { Nombre: 'Neutral autentico' } },
            Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Edad_adulto: 20,
            Altura_rango_inf: 1.7,
            Peso_rango_inf: 65,
            Heredada: false,
            Raciales: [],
            Sortilegas: [],
            Habilidades: {
                Base: [{ Id_habilidad: 90, Habilidad: 'Navegar astral', Cantidad: 1, Varios: '' }],
                Custom: [{ Id_habilidad: 90, Habilidad: 'Navegar astral', Cantidad: 2 }],
            },
        } as unknown as Raza;

        svc.seleccionarRaza(razaConDuplicadas);

        // Los ids de `habilidades` y de `habilidades_custom` son de espacios distintos: la 90 de cada lista es otra habilidad.
        const conId90 = svc.PersonajeCreacion.Habilidades.filter((h) => h.Id === 90);
        expect(conId90.length).toBe(2);
        expect(conId90.every((h) => !h.Clasea)).toBeTrue();
        expect(conId90.find((h) => !h.Custom)?.Rangos_varios).toBe(1);
        expect(conId90.find((h) => h.Custom)?.Rangos_varios).toBe(2);
    });

    it('Rasgo no duplica una racial ya presente en la base', () => {
        const svc = new NuevoPersonajeService();
        const baseRacial = createRacialPlaceholder('Sangre antigua', 7);
        svc.PersonajeCreacion.Raciales = [baseRacial];
        svc.setCatalogoHabilidades([habilidadAvistar]);
        svc.setCatalogosVentajas([ventajaRasgo], []);

        svc.toggleVentaja(ventajaRasgo.Id);

        expect(svc.PersonajeCreacion.Raciales.filter(r => r.Nombre === 'Sangre antigua').length).toBe(1);
    });

    it('Idioma_extra requiere idioma elegido para continuar', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        const result = service.toggleVentaja(ventajaIdioma.Id);
        expect(result.requiresIdiomaSelection).toBeTrue();
        expect(service.puedeContinuarDesdeVentajas()).toBeFalse();

        const assigned = service.seleccionarIdiomaParaVentaja(ventajaIdioma.Id, idiomaComun);
        expect(assigned).toBeTrue();
        expect(service.puedeContinuarDesdeVentajas()).toBeTrue();
    });

    it('guarda origen en rasgos obtenidos, idiomas y lista de ventajas', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaRasgo.Id);
        service.toggleVentaja(ventajaIdioma.Id);
        service.seleccionarIdiomaParaVentaja(ventajaIdioma.Id, idiomaComun);

        const rasgo = service.PersonajeCreacion.Raciales.find((r) => r.Nombre === 'Sangre antigua');
        const idioma = service.PersonajeCreacion.Idiomas.find((i) => i.Nombre === 'Comun');
        const ventajaIdiomaGuardada = service.PersonajeCreacion.Ventajas
            .find((v) => typeof v !== 'string' && v.Nombre === 'Linguista');
        const desventajaGuardada = service.PersonajeCreacion.Ventajas
            .find((v) => typeof v !== 'string' && v.Nombre === 'Miope');

        expect(rasgo?.Origen).toBe('Rasgo raro');
        expect(idioma?.Origen).toBe('Linguista');
        expect(idioma?.Descripcion).toBe('Idioma comun');
        expect(typeof ventajaIdiomaGuardada !== 'string' ? ventajaIdiomaGuardada?.Origen : '').toBe('Ventaja');
        expect(typeof desventajaGuardada !== 'string' ? desventajaGuardada?.Origen : '').toBe('Desventaja');
    });

    it('pendientesOro se acumula', () => {
        service.toggleDesventaja(desventajaPuntos.Id);
        service.toggleVentaja(ventajaOro.Id);

        expect(service.EstadoFlujo.ventajas.pendientesOro.length).toBe(2);
    });
});

describe('NuevoPersonajeService (clases)', () => {
    let service: NuevoPersonajeService;
    let claseBase: Clase;

    function crearTipoBase(): TipoCriatura {
        return {
            Id: 1,
            Nombre: 'Humanoide',
            Descripcion: 'Tipo base',
            Manual: 'Manual',
            Id_tipo_dado: 1,
            Tipo_dado: 8,
            Id_ataque: 1,
            Id_fortaleza: 1,
            Id_reflejos: 1,
            Id_voluntad: 1,
            Id_puntos_habilidad: 1,
            Come: true,
            Respira: true,
            Duerme: true,
            Recibe_criticos: true,
            Puede_ser_flanqueado: true,
            Pierde_constitucion: false,
            Limite_inteligencia: 0,
            Tesoro: 'Normal',
            Id_alineamiento: 0,
            Rasgos: [],
            Oficial: true,
        };
    }

    function crearRazaBase(tipo: TipoCriatura): Raza {
        return {
            Id: 10,
            Nombre: 'Humano',
            Ajuste_nivel: 1,
            Manual: 'Manual base',
            Clase_predilecta: 'Guerrero',
            Modificadores: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Alineamiento: {
                Id: 1,
                Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                Ley: { Id_ley: 1, Nombre: 'Siempre legal', Valor: 1, Prohibe: false, Id_prioridad: 3 },
                Moral: { Id_moral: 1, Nombre: 'Siempre bueno', Valor: 1, Prohibe: false, Id_prioridad: 3 },
                Prioridad: { Id_prioridad: 1, Nombre: 'Moral' },
                Descripcion: '',
            },
            Oficial: true,
            Ataques_naturales: '',
            Tamano: { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
            Dgs_adicionales: {
                Cantidad: 1,
                Dado: 'd8',
                Tipo_criatura: 'Humanoide',
                Ataque_base: 0,
                Dotes_extra: 0,
                Puntos_habilidad: 0,
                Multiplicador_puntos_habilidad: 1,
                Fortaleza: 0,
                Reflejos: 0,
                Voluntad: 0,
            },
            Reduccion_dano: '',
            Resistencia_magica: '',
            Resistencia_energia: '',
            Heredada: false,
            Mutada: false,
            Cambios_mutacion: [],
            Prerrequisitos: {
                actitud_prohibido: [],
                actitud_requerido: [],
                alineamiento_prohibido: [],
                alineamiento_requerido: [],
                tipo_criatura: [],
            },
            Armadura_natural: 0,
            Varios_armadura: 0,
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Maniobrabilidad: {
                Id: 0,
                Nombre: '-',
                Velocidad_avance: '',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '',
                Rotacion: '',
                Giro_max: '',
                Angulo_ascenso: '',
                Velocidad_ascenso: '',
                Angulo_descenso: '',
                Descenso_ascenso: 0,
            },
            Trepar: 0,
            Excavar: 0,
            Altura_rango_inf: 1.6,
            Altura_rango_sup: 1.9,
            Peso_rango_inf: 55,
            Peso_rango_sup: 95,
            Edad_adulto: 18,
            Edad_mediana: 40,
            Edad_viejo: 60,
            Edad_venerable: 80,
            Espacio: 5,
            Alcance: 5,
            Tipo_criatura: tipo,
            Subtipos: [],
            Sortilegas: [],
            Raciales: [],
            Habilidades: { Base: [], Custom: [] },
            DotesContextuales: [],
        } as unknown as Raza;
    }

    /** Filas de la tabla 9-1 (`GET /capacidades-carga`) y tamaños con sus multiplicadores (`GET /tamanos`). */
    const TABLA_CARGA = [
        { Fuerza: 14, Ligera: 58, Media: 116, Pesada: 175 },
        { Fuerza: 16, Ligera: 76, Media: 153, Pesada: 230 },
        { Fuerza: 18, Ligera: 100, Media: 200, Pesada: 300 },
        { Fuerza: 20, Ligera: 133, Media: 266, Pesada: 400 },
        { Fuerza: 29, Ligera: 466, Media: 933, Pesada: 1400 },
    ];
    const TAMANOS_CARGA = [
        { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0, Multiplicador_carga: 1, Multiplicador_carga_cuadrupedo: 1.5 },
        { Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4, Multiplicador_carga: 0.75, Multiplicador_carga_cuadrupedo: 1 },
        { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4, Multiplicador_carga: 2, Multiplicador_carga_cuadrupedo: 3 },
    ];
    function conCatalogosCarga(svc: NuevoPersonajeService): NuevoPersonajeService {
        svc.setTablaCarga(TABLA_CARGA);
        svc.setCatalogoTamanos(TAMANOS_CARGA);
        return svc;
    }

    beforeEach(() => {
        service = conCatalogosCarga(new NuevoPersonajeService());
        const tipo = crearTipoBase();
        service.setCatalogoTiposCriatura([tipo]);
        service.seleccionarRaza(crearRazaBase(tipo));
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        claseBase = crearClaseBase();
        service.setCatalogoClases([claseBase]);
        service.setCatalogoDominios([
            { Id: 1, Nombre: 'Bien', Oficial: true } as DominioDetalle,
            { Id: 2, Nombre: 'Guerra', Oficial: true } as DominioDetalle,
        ]);
        service.setCatalogoDeidades([
            {
                Id: 1,
                Nombre: 'Heironeous',
                Descripcion: '',
                Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
                Alineamiento: { Id: 1, Id_basico: 1, Nombre: 'Legal bueno' },
                Arma: { Id: 1, Nombre: 'Espada larga' },
                Pabellon: { Id: 1, Nombre: 'Guerra' },
                Genero: { Id: 1, Nombre: 'Masculino' },
                Ambitos: [{ Id: 1, Nombre: 'Guerra' }],
                Dominios: [{ Id: 2, Nombre: 'Guerra', Oficial: true }],
                Oficial: true,
            } as DeidadDetalle,
        ]);
        service.PersonajeCreacion.Deidad = 'Heironeous';
    });

    it('lo que se guarda al crear: los raciales, las aptitudes de clase con su extra y las dotes de la raza', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Nombre = 'Asherati';
        raza.Dgs_adicionales.Cantidad = 0;
        raza.Raciales = [createRacialPlaceholder('Visión en la oscuridad', 176), createRacialPlaceholder('Nadar en la arena', 177)];
        raza.DotesContextuales = [{
            Dote: { Id: 63, Nombre: 'Resistencia al calor', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: {} } as any,
            Contexto: { Entidad: 'raza', Id_raza: 27, Id_extra: 0, Extra: '' },
        }];
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        const nivel1 = claseBase.Desglose_niveles[0];
        const explorador = crearClaseBase({
            Id: 6,
            Nombre: 'Explorador',
            Desglose_niveles: [{
                ...nivel1,
                Especiales: [
                    { Especial: { Id: 12, Nombre: 'Enemigo predilecto', Otorga_enemigo_predilecto: true }, Nivel: 1, Id_extra: 40, Extra: 'Humanoide (orco)', Opcional: 0, Id_interno: 1, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    { Especial: { Id: 30, Nombre: 'Empatía salvaje' }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0, Id_interno: 2, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                ] as any,
            }],
        });
        service.setCatalogoClases([explorador]);
        expect(service.aplicarSiguienteNivelClase(explorador).aplicado).toBeTrue();
        service.recalcularEfectosVentajas();
        service.PersonajeCreacion.Nombre = 'Sandalyo';
        service.PersonajeCreacion.Campana = 'Sin campaña';

        const payload = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            service.PersonajeCreacion,
            { idAlineamiento: 1, idGenero: 1, idDeidad: 1 } as any,
        );

        expect(payload.colecciones?.raciales).toEqual([{ idRacial: 176, origen: 'Asherati' }, { idRacial: 177, origen: 'Asherati' }]);
        expect(payload.colecciones?.especiales).toEqual([{ idEspecial: 12, idExtra: 40 }, { idEspecial: 30, idExtra: 0 }]);
        expect(payload.colecciones?.dotes).toContain(jasmine.objectContaining({ idDote: 63, origen: 'Asherati' }));
    });

    it('los modificadores de las dotes de la raza se aplican una sola vez, aunque se recalculen las ventajas', () => {
        const raza = crearRazaBase(crearTipoBase());
        raza.Nombre = 'Ogro aplastacráneos';
        raza.DotesContextuales = [{
            Dote: { Id: 32, Nombre: 'Presa mejorada', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: { Presa: 4, Fuerza: 2 } } as any,
            Contexto: { Entidad: 'raza', Id_raza: 44, Id_extra: 0, Extra: '' },
        }];
        service.seleccionarRaza(raza);
        service.recalcularEfectosVentajas();
        service.recalcularEfectosVentajas();

        const presa = service.PersonajeCreacion.Presa_varios.filter((mod: any) => mod.Origen === 'Dote: Presa mejorada');
        const fuerza = service.PersonajeCreacion.CaracteristicasVarios.Fuerza.filter((mod) => mod.origen === 'Dote: Presa mejorada');
        expect(presa.map((mod: any) => mod.Valor)).toEqual([4]);
        expect(fuerza.map((mod) => mod.valor)).toEqual([2]);
    });

    it('los modificadores de características de una dote de plantilla sobreviven al recálculo de las ventajas', () => {
        service.agregarPlantillaSeleccion({
            Id: 100,
            Nombre: 'Plantilla con dote',
            Licantronia_dg: { Id_dado: 0, Dado: '', Multiplicador: 0, Suma: 0 },
            Puntos_habilidad: { Suma: 0, Suma_fija: 0 },
            Habilidades: [],
            Dotes: [{
                Dote: { Id: 70, Nombre: 'Dureza de plantilla', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: { Constitucion: 2 } },
                Contexto: { Entidad: 'plantilla', Id_plantilla: 100, Id_extra: 0, Extra: '' },
            }],
        } as any);
        service.recalcularEfectosVentajas();
        service.recalcularEfectosVentajas();

        const constitucion = service.PersonajeCreacion.CaracteristicasVarios.Constitucion
            .filter((mod) => mod.origen === 'Dote: Dureza de plantilla');
        expect(constitucion.map((mod) => mod.valor)).toEqual([2]);
    });

    it('las dotes que da un racial pasan al personaje con el racial como origen', () => {
        const raza = crearRazaBase(crearTipoBase());
        const racial = createRacialPlaceholder('Linaje celestial', 90);
        racial.Dotes = [{ Id_dote: 501, Dote: 'Alerta', Id_extra: 0, Extra: '' }];
        raza.Raciales = [racial];
        service.setCatalogoDotes([{
            Id: 501, Nombre: 'Alerta', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: {},
        } as any]);
        service.seleccionarRaza(raza);

        const dote = service.PersonajeCreacion.DotesContextuales.find((item) => item.Dote.Id === 501);
        expect((dote?.Contexto as any)?.Origen).toBe('Linaje celestial');
        expect(service.PersonajeCreacion.Dotes.find((item) => item.Nombre === 'Alerta')?.Origen).toBe('Linaje celestial');
    });

    it('una aptitud de clase que llega sin id toma el de otra clase del catálogo que la conoce, para poder guardarse', () => {
        const nivel1 = claseBase.Desglose_niveles[0];
        const especialNivel = (especial: Record<string, any>) => ({
            Especial: especial, Nivel: 1, Id_extra: 0, Extra: '', Opcional: 0, Id_interno: 1, Id_especial_requerido: 0, Id_dote_requerida: 0,
        });
        const sinId = crearClaseBase({
            Id: 6, Nombre: 'Explorador',
            Desglose_niveles: [{ ...nivel1, Especiales: [especialNivel({ Nombre: 'Empatía salvaje' })] as any }],
        });
        const conId = crearClaseBase({
            Id: 5, Nombre: 'Druida',
            Desglose_niveles: [{ ...nivel1, Especiales: [especialNivel({ Id: 30, Nombre: 'Empatía salvaje' })] as any }],
        });
        service.setCatalogoClases([sinId, conId]);

        expect(service.aplicarSiguienteNivelClase(sinId).aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Claseas.find((item) => item.Nombre === 'Empatía salvaje')?.Id).toBe(30);
    });

    it('lo que pide una opción de clase por id_interno es de su propia clase, no del mismo número de otra', () => {
        const nivel1 = claseBase.Desglose_niveles[0];
        const especialNivel = (Nombre: string, Id_interno: number, Id_especial_requerido: number, Opcional: number) => ({
            Especial: { Id: 0, Nombre }, Nivel: 1, Id_extra: 0, Extra: '', Opcional, Id_interno, Id_especial_requerido, Id_dote_requerida: -1,
        });
        // La primera clase tiene una aptitud con id_interno 2.
        const primera = crearClaseBase({
            Id: 70, Nombre: 'Primera',
            Desglose_niveles: [{ ...nivel1, Especiales: [especialNivel('Estilo', 2, -1, 0)] as any }],
        });
        // La segunda ofrece, en un grupo, una opción que pide su propia aptitud 2 (que no tiene) y otra sin requisito.
        const segunda = crearClaseBase({
            Id: 71, Nombre: 'Segunda',
            Desglose_niveles: [{ ...nivel1, Especiales: [especialNivel('Pide su 2', 5, 2, 1), especialNivel('Libre', 6, -1, 1)] as any }],
        });
        service.setCatalogoClases([primera, segunda]);
        expect(service.aplicarSiguienteNivelClase(primera).aplicado).toBeTrue();

        const grupos = service.obtenerOpcionalesSiguienteNivelClase(segunda);
        // Con el 2 de la primera clase no basta: solo queda la libre, que se toma sola (no hay grupo que elegir).
        expect(grupos).toEqual([]);
        expect(service.aplicarSiguienteNivelClase(segunda).aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Claseas.map((item) => item.Nombre)).toContain('Libre');
        expect(service.PersonajeCreacion.Claseas.map((item) => item.Nombre)).not.toContain('Pide su 2');
    });

    it('al elegir la raza (la primera vez o cambiándola) el personaje se queda con sus raciales', () => {
        const nuevo = new NuevoPersonajeService();
        nuevo.resetearCreacionNuevoPersonaje();
        const raza = crearRazaBase(crearTipoBase());
        raza.Raciales = [createRacialPlaceholder('Visión en la oscuridad', 8)];

        nuevo.seleccionarRaza(raza);
        expect(nuevo.PersonajeCreacion.Raciales.map((racial) => racial.Id)).toEqual([8]);

        service.seleccionarRaza(raza);
        expect(service.PersonajeCreacion.Raciales.map((racial) => racial.Id)).toEqual([8]);
    });

    it('la creación guarda todas las habilidades del catálogo, también las que no tienen rangos', () => {
        service.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            { Id_habilidad: 7, Nombre: 'Nadar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            ...huecosDeFamilia('Saber', [32], EXTRAS_SABER, true),
        ]);
        expect(service.aplicarSiguienteNivelClase(claseBase).aplicado).toBeTrue();
        service.PersonajeCreacion.Nombre = 'Completo';
        service.PersonajeCreacion.Campana = 'Sin campaña';

        const payload = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            service.PersonajeCreacion,
            { idAlineamiento: 1, idGenero: 1, idDeidad: 1 } as any,
        );

        expect((payload.colecciones?.habilidades?.base ?? []).map((h) => h.idHabilidad).sort((a, b) => a - b)).toEqual([6, 7, 32]);
    });

    it('un clérigo 5 suma Fortaleza base +4 (salvación buena, MJ tabla 3-6) con los incrementos de cada nivel', () => {
        const fortaleza = ['+2', '+3', '+3', '+4', '+4'];
        const nivel1 = claseBase.Desglose_niveles[0];
        const clerigo = crearClaseBase({
            Id: 4,
            Nombre: 'Clérigo',
            Desglose_niveles: fortaleza.map((valor, indice) => ({
                ...nivel1,
                Nivel: indice + 1,
                Salvaciones: { Fortaleza: valor, Reflejos: '+0', Voluntad: valor },
            })),
        });
        service.setCatalogoClases([clerigo]);
        for (let nivel = 1; nivel <= 5; nivel++)
            expect(service.aplicarSiguienteNivelClase(clerigo).aplicado).toBeTrue();

        const base = service.PersonajeCreacion.Salvaciones.fortaleza.modsClaseos.reduce((acc, mod) => acc + Number(mod.valor), 0);
        expect(base).toBe(4);
    });

    function nivelConEspecial(idEspecial: number, nombre: string) {
        return {
            ...claseBase.Desglose_niveles[0],
            Especiales: [{
                Especial: { Id: idEspecial, Nombre: nombre, ...BANDERAS_ESPECIAL_MASCOTA[nombre] }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0,
                Id_interno: idEspecial, Id_especial_requerido: 0, Id_dote_requerida: 0,
            }] as any,
        };
    }

    function payloadDeLaCreacion() {
        service.PersonajeCreacion.Nombre = 'Con mascota';
        service.PersonajeCreacion.Campana = 'Sin campaña';
        return new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            service.PersonajeCreacion,
            { idAlineamiento: 1, idGenero: 1, idDeidad: 1 } as any,
            null,
            null,
            service.construirMascotasParaGuardar(),
        );
    }

    /** El lobo de la lista del druida (sin plantilla), con su habilidad. */
    const FILA_LOBO_DRUIDA = { Clase: { Id: 5, Nombre: 'Druida' }, Nivel: 1, Ajuste: 0, Plantilla: { Id: 0, Nombre: '' }, Preferencia_legal: { Id: 0, Nombre: '' }, Preferencia_moral: { Id: 0, Nombre: '' }, Dote: { Id: 0, Nombre: '' } };

    it('un druida guarda su compañero animal con su plantilla, sus bonos por nivel, sus habilidades, dotes y especiales', () => {
        const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivelConEspecial(29, 'Compañero animal')] });
        service.setCatalogoClases([druida]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Sabiduria: 12, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [{ Id_habilidad: 6, Habilidad: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Id_extra: -1, Extra: '', Rangos: 3 }],
            Dotes: [], Especiales: [],
        } as any;

        expect(service.registrarCompaneroSeleccionado(lobo, 'Colmillo').registrado).toBeTrue();
        // El druida sube al nivel 6: el compañero pasa a la fila de ese nivel.
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 6 }] as any;
        (service as any).actualizarMascotasPorNivel();

        const companero = payloadDeLaCreacion().companero!;
        expect(companero.nombre).toBe('Colmillo');
        expect(companero.idMonstruo).toBe(55);
        // Sin plantilla: 0 (la fila «No aplica»), como la del lobo en su lista.
        expect(companero.idPlantilla).toBe(0);
        expect([companero.dgAdi, companero.trucosAdi, companero.armaduraNatural, companero.fuerza, companero.destreza]).toEqual([4, 3, 6, 15, 17]);
        expect(companero.vida).toBe(39);
        expect(companero.habilidades).toEqual([{ idHabilidad: 6, idExtra: -1, rangos: 3 }]);
        // Evasión (3) y Devoción (6), suyas; compartir conjuros y vínculo, del amo, con el extra «Compañero animal».
        expect(companero.especiales.map((especial) => especial.idEspecial).sort((a, b) => a - b)).toEqual([EVASION, COMPARTIR_CONJUROS, VINCULO, DEVOCION]);
        expect(companero.dotes).toEqual([]);
    });

    it('con una aptitud que excluye compartir conjuros (el explorador gnomo), el amo conserva el vínculo y no lo comparte', () => {
        // Como el «Compañero animal excavador» (Races of Stone, pág. 150): `Sin_aptitudes_de_mascota` con la fila 1 de la tabla.
        const nivel = nivelConEspecial(29, 'Compañero animal');
        nivel.Especiales = [...nivel.Especiales, {
            Especial: { Id: 999, Nombre: 'Compañero animal excavador' }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0,
            Id_interno: 999, Id_especial_requerido: 0, Id_dote_requerida: 0, Sin_aptitudes_de_mascota: [1],
        }] as any;
        service.setCatalogoClases([crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivel] })]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        // La llevaba de antes (una ficha de antes del arreglo): se le quita.
        service.PersonajeCreacion.Claseas = [{ Id: COMPARTIR_CONJUROS, Id_extra: 0, Nombre: 'Compartir conjuros (Compañero animal)', Extra: 'Compañero animal' }] as any;
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Sabiduria: 12, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [], Dotes: [], Especiales: [],
        } as any;

        expect(service.getEstadoCuposCompanero().sinAptitudes).toEqual([1]);
        const registro = service.registrarCompaneroSeleccionado(lobo, 'Colmillo');
        expect(registro.registrado).toBeTrue();
        expect(registro.especialesAgregadosIds).not.toContain(COMPARTIR_CONJUROS);
        const delAmo = (service.PersonajeCreacion.Claseas ?? []).map((especial) => Number(especial?.Id));
        expect(delAmo).toContain(VINCULO);
        expect(delAmo).not.toContain(COMPARTIR_CONJUROS);
        expect(payloadDeLaCreacion().companero!.especiales.map((especial) => especial.idEspecial).sort((a, b) => a - b)).toEqual([EVASION, VINCULO]);
    });

    describe('Compartir fusión cuenta con la mascota de ese nivel (dictamen del máster de Rol del 2026-12-02, «Tema 2»)', () => {
        // Magic of Incarnum, pág. 41: «with whom you can share spells». La aptitud la dan los especiales de compartir
        // conjuros, que el amo gana con la tabla de su mascota; las dotes del nivel se eligen antes que ella.
        const COMPARTIR_FUSION = {
            Id: 900, Nombre: 'Compartir fusión', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Prerrequisitos: {
                aptitud_especial: [{
                    Id_aptitud_especial: 17, Opcional: 0, Frase: 'Compañero que comparte conjuros', Raciales: [], Plantillas: [], Dotes: [],
                    Especiales: [{ Id: COMPARTIR_CONJUROS, Nombre: 'Compartir conjuros (Compañero animal)' }],
                }],
            },
        } as any;
        const LOBO = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Sabiduria: 12, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [], Dotes: [], Especiales: [],
        } as any;

        /** Un druida 1 (con la dote de su nivel por elegir) y, si se pide, la aptitud del explorador gnomo. */
        function druida1(sinCompartir = false) {
            const nivel = nivelConEspecial(29, 'Compañero animal');
            if (sinCompartir)
                nivel.Especiales = [...nivel.Especiales, {
                    Especial: { Id: 999, Nombre: 'Compañero animal excavador' }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0,
                    Id_interno: 999, Id_especial_requerido: 0, Id_dote_requerida: 0, Sin_aptitudes_de_mascota: [1],
                }] as any;
            const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivel] });
            const raza = crearRazaBase(crearTipoBase());
            raza.Dgs_adicionales.Cantidad = 0;
            raza.Dgs_adicionales.Dotes_extra = 0;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 15, Carisma: 9 });
            service.setCatalogoClases([druida]);
            service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
            service.setCatalogoDotes([COMPARTIR_FUSION]);
            expect(service.aplicarSiguienteNivelClase(druida).aplicado).toBeTrue();
            const [pendiente] = service.registrarDotesPendientesPorProgresion('Druida nivel 1');
            return pendiente;
        }

        const estado = (idPendiente: number) =>
            service.obtenerCandidatosDotePendiente(idPendiente).find((c) => c.dote.Id === 900)?.evaluacion.estado;

        it('sin la mascota por elegir no la cumple; contando con ella, sí, y con la mascota elegida se queda', () => {
            const pendiente = druida1();
            expect(service.getEstadoCuposCompanero().cuposDisponibles).toBe(1);
            expect(estado(pendiente.id)).toBe('blocked_failed');

            service.contarConLasMascotasPorElegir(true);
            expect(estado(pendiente.id)).toBe('eligible');
            expect(service.aplicarDotePendiente(pendiente.id, { idDote: 900, idExtra: 0, extra: '' })).toBeTrue();
            service.contarConLasMascotasPorElegir(false);

            expect(service.registrarCompaneroSeleccionado(LOBO, 'Colmillo').registrado).toBeTrue();
            expect(service.devolverDotesQueContabanConLaMascota()).toEqual([]);
            expect((service.PersonajeCreacion.DotesContextuales ?? []).map((d) => Number(d.Dote?.Id))).toContain(900);
        });

        it('si al final no elige la mascota, la dote se quita y su hueco vuelve a estar pendiente', () => {
            const pendiente = druida1();
            service.contarConLasMascotasPorElegir(true);
            expect(service.aplicarDotePendiente(pendiente.id, { idDote: 900, idExtra: 0, extra: '' })).toBeTrue();
            service.contarConLasMascotasPorElegir(false);

            expect(service.devolverDotesQueContabanConLaMascota()).toEqual(['Compartir fusión']);
            expect((service.PersonajeCreacion.DotesContextuales ?? []).map((d) => Number(d.Dote?.Id))).not.toContain(900);
            expect(service.getSiguienteDotePendiente()?.id).toBe(pendiente.id);
            expect(estado(pendiente.id)).toBe('blocked_failed');
            // Una segunda vez no hay nada que devolver.
            expect(service.devolverDotesQueContabanConLaMascota()).toEqual([]);
        });

        it('el explorador gnomo no comparte conjuros con su compañero: ni contando con él la cumple', () => {
            const pendiente = druida1(true);
            service.contarConLasMascotasPorElegir(true);
            expect(estado(pendiente.id)).toBe('blocked_failed');
            service.contarConLasMascotasPorElegir(false);
        });
    });

    it('los DG adicionales del compañero dan puntos de habilidad por su tipo y su Int, y se reparten en la pestaña de habilidades', () => {
        const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivelConEspecial(29, 'Compañero animal')] });
        service.setCatalogoClases([druida]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.setCatalogoTiposCriatura([{ ...crearTipoBase(), Id: 3, Nombre: 'Animal', Puntos_habilidad: 2 }]);
        service.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            { Id_habilidad: 7, Nombre: 'Nadar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        const rangosDelPersonaje = service.PersonajeCreacion.Habilidades.map((habilidad) => habilidad.Rangos);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' }, Tipo: { Id: 3, Nombre: 'Animal' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Inteligencia_modificador: -4, Sabiduria: 12, Sabiduria_modificador: 1, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [{ Id_habilidad: 6, Habilidad: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Id_extra: -1, Extra: '', Rangos: 3 }],
            Dotes: [], Especiales: [],
        } as any;
        expect(service.registrarCompaneroSeleccionado(lobo, 'Colmillo').registrado).toBeTrue();

        // 2 DG adicionales (druida 3) × máx(1, 2 del animal − 4 de Int) = 2 puntos; tope de rangos con 4 DG en total.
        expect(service.iniciarDistribucionHabilidadesCompanero('clases')).toBeTrue();
        expect(service.EstadoFlujo.habilidades.origen).toBe('companero_dg');
        expect(service.EstadoFlujo.habilidades.puntosTotales).toBe(2);
        expect(service.getHabilidadesSesion().find((habilidad) => habilidad.Id === 6)?.Rangos).toBe(3);
        expect(service.obtenerLimiteRangoHabilidad(claveDeHabilidad(6, false))).toBe(7);
        expect(service.ajustarRangoHabilidad(claveDeHabilidad(6, false), 1)).toBeTrue();
        expect(service.ajustarRangoHabilidad(claveDeHabilidad(7, false), 1)).toBeFalse(); // transclásea: 2 puntos, solo queda 1
        expect(service.ajustarRangoHabilidad(claveDeHabilidad(6, false), 1)).toBeTrue();
        expect(service.cerrarDistribucionHabilidades()).toBe('clases');

        const companero = service.PersonajeCreacion.Companeros[0];
        expect(companero.Habilidades.map((habilidad) => [habilidad.Id_habilidad, habilidad.Rangos])).toEqual([[6, 5]]);
        expect(service.PersonajeCreacion.Habilidades.map((habilidad) => habilidad.Rangos)).toEqual(rangosDelPersonaje);
        expect(service.iniciarDistribucionHabilidadesCompanero('clases')).toBeFalse();
        expect(payloadDeLaCreacion().companero!.habilidades).toEqual([{ idHabilidad: 6, idExtra: -1, rangos: 5 }]);

        // Al subir a druida 6 llegan 2 DG adicionales más: otra vez hay puntos por repartir.
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 6 }] as any;
        (service as any).actualizarMascotasPorNivel();
        expect(service.iniciarDistribucionHabilidadesCompanero('clases')).toBeTrue();
        expect(service.EstadoFlujo.habilidades.puntosTotales).toBe(2);
        expect(service.obtenerLimiteRangoHabilidad(claveDeHabilidad(6, false))).toBe(9);
    });

    it('el compañero elige sus dotes (como criatura) y sus mejoras con sus DG, y las pierde con ellos (contrato: «Las dotes y las mejoras…»)', () => {
        const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivelConEspecial(29, 'Compañero animal')] });
        service.setCatalogoClases([druida]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.setCatalogoTiposCriatura([{ ...crearTipoBase(), Id: 3, Nombre: 'Animal', Puntos_habilidad: 2, Limite_inteligencia: 2 }]);
        const fuerza13 = { Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 13, Opcional: 0, Frase: 'Fuerza 13' };
        const int13 = { Id_caracteristica: 4, Caracteristica: 'Inteligencia', Cantidad: 13, Opcional: 0, Frase: 'Inteligencia 13' };
        const ataquePoderoso = { Id: 70, Nombre: 'Ataque poderoso', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Prerrequisitos: { caracteristica: [fuerza13] } } as any;
        const pericia = { Id: 71, Nombre: 'Pericia en combate', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Prerrequisitos: { caracteristica: [int13] } } as any;
        service.setCatalogoDotes([ataquePoderoso, pericia]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        const rastrear = { Dote: { Id: 40, Nombre: 'Rastrear' }, Contexto: { Entidad: 'personaje', Id_personaje: 0, Extra: '', Id_extra: 0, Adicional: true } };
        const soltura = { Dote: { Id: 50, Nombre: 'Soltura con un arma' }, Contexto: { Entidad: 'personaje', Id_personaje: 0, Extra: 'Mordisco', Id_extra: 72, Adicional: false } };
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' }, Tipo: { Id: 3, Nombre: 'Animal' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Ataque: { Ataque_base: 1, Presa: 2, Ataques: '', Ataque_completo: '' },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Inteligencia_modificador: -4, Sabiduria: 12, Sabiduria_modificador: 1, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [], Dotes: [rastrear, soltura], Especiales: [],
        } as any;
        expect(service.registrarCompaneroSeleccionado(lobo, 'Colmillo').registrado).toBeTrue();
        const dotesDelPersonaje = (service.PersonajeCreacion.DotesContextuales ?? []).length;

        // Druida 3: 2 + 2 DG, le tocan 2; cuenta la Soltura de su bloque (el Rastrear es «(B)»): elige la de su 3.er DG.
        expect(service.companeroTieneAlgoQueElegir()).toBeTrue();
        expect(service.registrarDotesPendientesDelCompanero()).toBe(1);
        expect(service.registrarDotesPendientesDelCompanero()).toBe(0);
        const pendiente = service.getSiguienteDotePendiente()!;
        expect([pendiente.fuente, pendiente.dgCompanero, pendiente.origen]).toEqual(['companero', 3, 'Compañero animal (Colmillo): la de su 3.º DG']);
        // Su mejora del 4.º DG, primero (la Fuerza 14 no cambia lo que puede elegir).
        expect(service.getMejorasPendientesDelCompanero().map((m) => m.id)).toEqual([4]);
        expect(service.topesCaracteristicasDelCompanero()).toEqual({ Inteligencia: 2 });
        expect(service.aplicarMejorasDelCompanero([{ idPendiente: 4, caracteristica: 'Inteligencia' }])).toBeFalse();
        expect(service.aplicarMejorasDelCompanero([{ idPendiente: 4, caracteristica: 'Fuerza' }])).toBeTrue();
        const candidatos = service.obtenerCandidatosDotePendiente(pendiente.id);
        expect(candidatos.find((c) => c.dote.Id === 70)?.evaluacion.estado).toBe('eligible');
        expect(candidatos.find((c) => c.dote.Id === 71)?.evaluacion.estado).toBe('blocked_failed');
        expect(service.aplicarDotePendiente(pendiente.id, { idDote: 70, idExtra: 0, extra: '' })).toBeTrue();
        expect((service.PersonajeCreacion.DotesContextuales ?? []).length).toBe(dotesDelPersonaje);
        expect(service.companeroTieneAlgoQueElegir()).toBeTrue(); // aún le quedan los puntos de sus DG adicionales

        const guardado = payloadDeLaCreacion().companero!;
        expect(guardado.dotes).toEqual([{ idDote: 70, idExtra: 0, dg: 3 }]);
        expect(guardado.mejoras).toEqual([{ dg: 4, idCaracteristica: 1 }]);
        expect(guardado.fuerza).toBe(13 + 1 + 1); // el bono de su tabla y la mejora

        // Druida 2: sin DG adicionales, pierde la dote y la mejora de esos DG.
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 2 }] as any;
        (service as any).actualizarMascotasPorNivel();
        const sinEllas = payloadDeLaCreacion().companero!;
        expect([sinEllas.dgAdi, sinEllas.dotes, sinEllas.mejoras, sinEllas.fuerza]).toEqual([0, [], [], 13]);
    });

    it('quitar el compañero quita también sus dotes pendientes, las elegidas y las por elegir (tanda 8m)', () => {
        const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivelConEspecial(29, 'Compañero animal')] });
        service.setCatalogoClases([druida]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.setCatalogoTiposCriatura([{ ...crearTipoBase(), Id: 3, Nombre: 'Animal', Puntos_habilidad: 2, Limite_inteligencia: 2 }]);
        service.setCatalogoDotes([{ Id: 70, Nombre: 'Ataque poderoso', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Prerrequisitos: {} } as any]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 6 }] as any;
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' }, Tipo: { Id: 3, Nombre: 'Animal' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Ataque: { Ataque_base: 1, Presa: 2, Ataques: '', Ataque_completo: '' },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Inteligencia_modificador: -4, Sabiduria: 12, Sabiduria_modificador: 1, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [], Dotes: [], Especiales: [],
        } as any;
        expect(service.registrarCompaneroSeleccionado(lobo, 'Colmillo').registrado).toBeTrue();
        expect(service.registrarDotesPendientesDelCompanero()).toBeGreaterThan(1);
        const primera = service.getSiguienteDotePendiente()!;
        expect(service.aplicarDotePendiente(primera.id, { idDote: 70, idExtra: 0, extra: '' })).toBeTrue();
        expect(service.getDotesPendientes().some((p) => p.fuente === 'companero' && p.estado !== 'resuelta')).toBeTrue();

        service.quitarMascota('companero');
        expect(service.getDotesPendientes().filter((p) => p.fuente === 'companero')).toEqual([]);
        expect(service.getSiguienteDotePendiente()).toBeNull();

        // Otro compañero empieza de cero: le tocan todas sus dotes otra vez.
        expect(service.registrarCompaneroSeleccionado({ ...lobo, Nombre: 'Lobo' }, 'Garra').registrado).toBeTrue();
        const delNuevo = service.registrarDotesPendientesDelCompanero();
        expect(delNuevo).toBeGreaterThan(1);
        expect(service.getDotesPendientes().filter((p) => p.fuente === 'companero').every((p) => p.origen.includes('Garra'))).toBeTrue();
    });

    it('el extra de una dote de monstruo es algo de la criatura: el compañero elige una de sus armas naturales (catalogos.md)', () => {
        const druida = crearClaseBase({ Id: 5, Nombre: 'Druida', Desglose_niveles: [nivelConEspecial(29, 'Compañero animal')] });
        service.setCatalogoClases([druida]);
        service.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));
        service.setCatalogoTiposCriatura([{ ...crearTipoBase(), Id: 3, Nombre: 'Animal', Puntos_habilidad: 2, Limite_inteligencia: 2 }]);
        const mejorado = {
            Id: 80, Nombre: 'Ataque natural mejorado', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 303 },
            Repetible: 0, Repetible_distinto_extra: 1, Repetible_comb: 0,
            Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_arma_natural: 1 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] }, Prerrequisitos: {},
        } as any;
        const soltura = {
            Id: 81, Nombre: 'Soltura con una aptitud', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 304 },
            Repetible: 0, Repetible_distinto_extra: 1, Repetible_comb: 0,
            Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_ataque_especial: 1 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] }, Prerrequisitos: {},
        } as any;
        service.setCatalogoDotes([mejorado, soltura]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        const lobo = {
            Id: 55, Id_companero: 55, Nombre: 'Lobo', Monstruo_origen: { Id: 55, Nombre: 'Lobo' }, Tipo: { Id: 3, Nombre: 'Animal' },
            Plantilla: { Id: 0, Nombre: '' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Niveles_clase: [FILA_LOBO_DRUIDA],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Dados_golpe: { Cantidad: '2', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 4 },
            Ataque: { Ataque_base: 1, Presa: 2, Ataques: '', Ataque_completo: '' },
            Caracteristicas: { Fuerza: 13, Destreza: 15, Constitucion: 15, Constitucion_modificador: 2, Inteligencia: 2, Inteligencia_modificador: -4, Sabiduria: 12, Sabiduria_modificador: 1, Carisma: 6 },
            Defensa: { Ca: 14, Toque: 12, Desprevenido: 12, Armadura_natural: 2, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Armas_naturales: [{ Id_arma_natural: 1, Arma_natural: 'Mordisco', Cantidad: 1, Dano: '1d6', Primaria: true, Texto: 'Mordisco 1d6' }],
            Ataques_especiales: [],
            Habilidades: [], Dotes: [], Especiales: [],
        } as any;
        expect(service.registrarCompaneroSeleccionado(lobo, 'Colmillo').registrado).toBeTrue();
        expect(service.registrarDotesPendientesDelCompanero()).toBeGreaterThan(0);
        const pendiente = service.getSiguienteDotePendiente()!;
        const candidatos = service.obtenerCandidatosDotePendiente(pendiente.id);
        const deMejorado = candidatos.find((c) => c.dote.Id === 80)!;
        expect([deMejorado.requiereExtra, deMejorado.extrasDisponibles.map((e) => [e.Id, e.Nombre])]).toEqual([true, [[1, 'Mordisco']]]);
        // Sin ataques especiales, Soltura con una aptitud no se puede elegir, con su motivo.
        const deSoltura = candidatos.find((c) => c.dote.Id === 81)!;
        expect(deSoltura.evaluacion.razones).toEqual(['No tiene ningún ataque especial al que aplicarla.']);
        expect(service.aplicarDotePendiente(pendiente.id, { idDote: 80, idExtra: 1, extra: '' })).toBeTrue();
        // Sin dotes en su bloque, la primera que elige es la de su 1.er DG.
        expect(payloadDeLaCreacion().companero!.dotes).toEqual([{ idDote: 80, idExtra: 1, dg: pendiente.dgCompanero! }]);
        expect(pendiente.dgCompanero).toBe(1);
    });

    it('un mago guarda su familiar con los datos de su amo y la tabla del familiar por nivel (MJ cap. 3)', () => {
        const mago = crearClaseBase({ Id: 10, Nombre: 'Mago', Desglose_niveles: [nivelConEspecial(47, 'Convocar a un familiar')] });
        service.setCatalogoClases([mago]);
        service.setProgresionFamiliar(leerFamiliarProgresion(PROGRESION_FAMILIAR_API));
        service.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Mago', Nivel: 5 }] as any;
        const gato = {
            Id: 20, Id_familiar: 20, Nombre: 'Gato', Monstruo_origen: { Id: 20, Nombre: 'Gato' },
            Plantilla: { Id: 1, Nombre: 'Básica' }, Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Niveles_clase: [{ Clase: { Id: 10, Nombre: 'Mago' }, Nivel: 0, Ajuste: 0, Plantilla: { Id: 1, Nombre: 'Básica' }, Preferencia_legal: { Id: 0, Nombre: '' }, Preferencia_moral: { Id: 0, Nombre: '' }, Dote: { Id: 0, Nombre: '' } }],
            Alineamientos_requeridos: { Familiar: [], Companero: [] }, Oficial: true,
            Salvaciones: { Fortaleza: 2, Reflejos: 4, Voluntad: 1 },
            Caracteristicas: { Fuerza: 3, Destreza: 15, Destreza_modificador: 2, Constitucion: 10, Constitucion_modificador: 0, Inteligencia: 2, Sabiduria: 12, Sabiduria_modificador: 1, Carisma: 7 },
            Defensa: { Ca: 14, Toque: 14, Desprevenido: 12, Armadura_natural: 0, Reduccion_dano: '', Resistencia_conjuros: '', Resistencia_elemental: '' },
            Habilidades: [{ Id_habilidad: 6, Habilidad: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Id_extra: -1, Extra: '', Rangos: 1 }],
            Dotes: [], Especiales: [],
        } as any;

        expect(service.registrarFamiliarSeleccionado(gato, 'Bigotes').registrado).toBeTrue();
        service.PersonajeCreacion.Vida = 21;
        service.PersonajeCreacion.Ataque_base = '+2';
        service.PersonajeCreacion.Salvaciones.fortaleza.modsClaseos = [{ valor: 1, origen: 'Mago' }];
        service.PersonajeCreacion.Salvaciones.reflejos.modsClaseos = [{ valor: 1, origen: 'Mago' }];
        service.PersonajeCreacion.Salvaciones.voluntad.modsClaseos = [{ valor: 4, origen: 'Mago' }];
        service.PersonajeCreacion.Habilidades.find((habilidad) => habilidad.Id === 6)!.Rangos = 4;

        const familiar = payloadDeLaCreacion().familiar!;
        expect(familiar.nombre).toBe('Bigotes');
        expect([familiar.idMonstruo, familiar.idPlantilla]).toEqual([20, 1]);
        expect([familiar.vida, familiar.ataqueBase]).toEqual([10, 2]);
        expect([familiar.fortaleza, familiar.reflejos, familiar.voluntad]).toEqual([2, 4, 5]);
        expect([familiar.armaduraNatural, familiar.inteligencia]).toEqual([3, 8]);
        expect(familiar.rc).toBeUndefined();
        expect(familiar.habilidades).toEqual([{ idHabilidad: 6, idExtra: -1, rangos: 4 }]);
        // Las del familiar a nivel 5 (MJ pág. 45): compartir conjuros, evasión mejorada, el vínculo, transmitir conjuros de
        // toque y comunicarse con su amo; las del amo van en el personaje.
        expect(familiar.especiales.map((especial) => especial.idEspecial).sort((a, b) => a - b)).toEqual([57, 81, 82, 83, 84]);
    });

    it('aplicarSiguienteNivelClase crea entrada de clase a nivel 1', () => {
        const res = service.aplicarSiguienteNivelClase(claseBase);
        expect(res.aplicado).toBeTrue();
        // Con el id de la clase, para encontrarla en el catálogo sin depender de su nombre.
        expect(service.PersonajeCreacion.desgloseClases).toEqual([{ Id: 1, Nombre: 'Guerrero', Nivel: 1, Dgs: 1, Caracteristica_lanzamiento: null }]);
        expect(service.PersonajeCreacion.Clases).toContain('Guerrero (1)');
    });

    it('aplicarSiguienteNivelClase guarda la característica de lanzamiento de la clase, como la ficha de la API', () => {
        claseBase.Mod_salv_conjuros = 'Sabiduría';
        service.setCatalogoClases([claseBase]);

        service.aplicarSiguienteNivelClase(claseBase);

        expect(service.PersonajeCreacion.desgloseClases[0].Caracteristica_lanzamiento).toBe('Sabiduría');
        expect(service.PersonajeCreacion.desgloseClases[0].Caracteristica_cd).toBeUndefined();
    });

    it('y la de la CD de sus conjuros si es otra (el chamán espiritual)', () => {
        Object.assign(claseBase, { Mod_salv_conjuros: 'Sabiduría', Mod_cd_conjuros: 'Carisma' });
        service.setCatalogoClases([claseBase]);
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.PersonajeCreacion.desgloseClases[0]).toEqual(jasmine.objectContaining({ Caracteristica_lanzamiento: 'Sabiduría', Caracteristica_cd: 'Carisma' }));
    });

    it('repetir clase incrementa al nivel 2', () => {
        service.aplicarSiguienteNivelClase(claseBase);
        const res = service.aplicarSiguienteNivelClase(claseBase);
        expect(res.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.desgloseClases[0].Nivel).toBe(2);
        expect(service.PersonajeCreacion.Clases).toContain('Guerrero (2)');
    });

    it('seleccionarRaza aplica idiomas automáticos de raza sin duplicados', () => {
        const tipo = crearTipoBase();
        const razaConIdiomas = crearRazaBase(tipo);
        (razaConIdiomas as any).Idiomas = [
            { Id: 1, Nombre: 'Común', Descripcion: 'Base', Secreto: false, Oficial: true },
            { Id: 2, Nombre: 'Común', Descripcion: 'Duplicado', Secreto: false, Oficial: true },
            { Id: 3, Nombre: 'Dracónico', Descripcion: 'Arcano', Secreto: false, Oficial: true },
        ];

        service.seleccionarRaza(razaConIdiomas);

        expect(service.PersonajeCreacion.Idiomas.length).toBe(2);
        expect(service.PersonajeCreacion.Idiomas.some((i) => i.Nombre === 'Común')).toBeTrue();
        expect(service.PersonajeCreacion.Idiomas.some((i) => i.Nombre === 'Dracónico')).toBeTrue();
        expect(service.PersonajeCreacion.Idiomas.find((i) => i.Nombre === 'Común')?.Origen).toBe('Humano');
    });

    it('bloquea aplicación al alcanzar Nivel_max_claseo', () => {
        const claseLimitada = crearClaseBase({ Id: 22, Nombre: 'Monje', Nivel_max_claseo: 1 });
        service.setCatalogoClases([claseLimitada]);
        expect(service.aplicarSiguienteNivelClase(claseLimitada).aplicado).toBeTrue();

        const segunda = service.aplicarSiguienteNivelClase(claseLimitada);
        expect(segunda.aplicado).toBeFalse();
        expect(segunda.evaluacion?.estado).toBe('blocked_failed');
    });

    it('aplica delta de ataque base y salvaciones por nivel', () => {
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.PersonajeCreacion.Ataque_base).toBe('+1');
        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsClaseos[0].valor).toBe(2);

        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.PersonajeCreacion.Ataque_base).toBe('+2');
        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsClaseos[1].valor).toBe(1);
    });

    it('agrega salvaciones de raza desde DG y raciales', () => {
        const tipo = crearTipoBase();
        const razaConSalvaciones = crearRazaBase(tipo);
        razaConSalvaciones.Dgs_adicionales.Fortaleza = 1;
        razaConSalvaciones.Dgs_adicionales.Reflejos = 2;
        razaConSalvaciones.Dgs_adicionales.Voluntad = -1;
        razaConSalvaciones.Raciales = [
            {
                Id: 501,
                Nombre: 'Sangre antigua',
                Descripcion: '',
                Origen: '',
                Opcional: 0,
                Dotes: [],
                Habilidades: { Base: [], Custom: [] },
                Caracteristicas: [],
                Salvaciones: [
                    { Id_salvacion: 1, Salvacion: 'Fortaleza', Cantidad: 2, Condicion: null },
                    { Id_salvacion: 2, Salvacion: 'Reflejos', Cantidad: 1, Condicion: null },
                    { Id_salvacion: 3, Salvacion: 'Voluntad', Cantidad: -2, Condicion: null },
                ],
                Sortilegas: [],
                Ataques: [],
                Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
                Prerrequisitos: { raza: [], caracteristica: [] },
            } as any,
        ];

        service.seleccionarRaza(razaConSalvaciones);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        const fortTotal = service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios.reduce((acc, item) => acc + item.valor, 0);
        const refTotal = service.PersonajeCreacion.Salvaciones.reflejos.modsVarios.reduce((acc, item) => acc + item.valor, 0);
        const volTotal = service.PersonajeCreacion.Salvaciones.voluntad.modsVarios.reduce((acc, item) => acc + item.valor, 0);
        expect(fortTotal).toBe(3);
        expect(refTotal).toBe(3);
        expect(volTotal).toBe(-3);
        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios.some((item) => item.origen === 'Humano DG racial')).toBeTrue();
        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios.some((item) => item.origen === 'Humano - Sangre antigua')).toBeTrue();
    });

    it('ignora entradas raciales de salvaciones malformadas o no numéricas', () => {
        const tipo = crearTipoBase();
        const razaConSalvacionesInvalidas = crearRazaBase(tipo);
        razaConSalvacionesInvalidas.Dgs_adicionales.Fortaleza = 0;
        razaConSalvacionesInvalidas.Dgs_adicionales.Reflejos = 0;
        razaConSalvacionesInvalidas.Dgs_adicionales.Voluntad = 0;
        razaConSalvacionesInvalidas.Raciales = [
            {
                Id: 601,
                Nombre: 'Herencia extraña',
                Descripcion: '',
                Origen: '',
                Opcional: 0,
                Dotes: [],
                Habilidades: { Base: [], Custom: [] },
                Caracteristicas: [],
                Salvaciones: [
                    { Id_salvacion: 1, Salvacion: 'Fortaleza', Cantidad: 'abc', Condicion: null },
                    { Id_salvacion: 9, Salvacion: 'Desconocida', Cantidad: 2, Condicion: null },
                    { Id_salvacion: 3, Salvacion: 'Voluntad', Cantidad: 2, Condicion: null },
                ],
                Sortilegas: [],
                Ataques: [],
                Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
                Prerrequisitos: { raza: [], caracteristica: [] },
            } as any,
        ];

        service.seleccionarRaza(razaConSalvacionesInvalidas);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios.length).toBe(0);
        expect(service.PersonajeCreacion.Salvaciones.reflejos.modsVarios.length).toBe(0);
        expect(service.PersonajeCreacion.Salvaciones.voluntad.modsVarios.length).toBe(1);
        expect(service.PersonajeCreacion.Salvaciones.voluntad.modsVarios[0].valor).toBe(2);
    });

    it('las salvaciones raciales condicionales se guardan con su condición y no suman (enano contra veneno; MJ cap. 2)', () => {
        const tipo = crearTipoBase();
        const enano = crearRazaBase(tipo);
        enano.Nombre = 'Enano';
        enano.Dgs_adicionales.Fortaleza = 0;
        enano.Dgs_adicionales.Reflejos = 0;
        enano.Dgs_adicionales.Voluntad = 0;
        const racial = (id: number, nombre: string, cantidad: number, condicion: string | null) => ({
            Id: id, Nombre: nombre, Descripcion: '', Origen: '', Opcional: 0, Dotes: [], Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [], Sortilegas: [], Ataques: [],
            Salvaciones: [1, 2, 3].map((idSalvacion) => ({ Id_salvacion: idSalvacion, Salvacion: '', Cantidad: cantidad, Condicion: condicion })),
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false }, Prerrequisitos: { raza: [], caracteristica: [] },
        });
        enano.Raciales = [
            racial(12, '+2 en las TS contra veneno', 2, 'Contra veneno'),
            racial(28, '+1 racial a todos los TS', 1, null),
        ] as any;

        service.seleccionarRaza(enano);
        service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 9 });

        const fortaleza = totalesPersonaje(service.PersonajeCreacion).salvaciones.fortaleza;
        expect(fortaleza.total).toBe(1);
        expect(fortaleza.condicionales).toEqual([
            { tipo: 'varios', origen: 'Enano - +2 en las TS contra veneno', valor: 2, condicion: 'Contra veneno' },
        ]);
        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios)
            .toContain(jasmine.objectContaining({ valor: 2, condicion: 'Contra veneno' }));
    });

    it('las salvaciones condicionales de una dote se guardan con su condición y no suman (Cuerpo fortalecido por el incarnum)', () => {
        const dote = {
            Id: 1120, Nombre: 'Cuerpo fortalecido por el incarnum', Modificadores: {}, Habilidades_otorgadas: [],
            Salvaciones_condicionales: [{ Id_salvacion: 1, Salvacion: 'Fortaleza', Cantidad: 4, Condicion: 'Contra el daño masivo' }],
        } as any;

        (service as any).aplicarModificadoresDote(dote, dote.Nombre, 0, '');

        expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios).toContain(
            { valor: 4, origen: 'Dote: Cuerpo fortalecido por el incarnum', condicion: 'Contra el daño masivo' });
        expect(service.PersonajeCreacion.Salvaciones.reflejos.modsVarios).toEqual([]);
        expect(totalesPersonaje(service.PersonajeCreacion).salvaciones.fortaleza.condicionales)
            .toEqual([jasmine.objectContaining({ valor: 4, condicion: 'Contra el daño masivo' })]);
    });

    it('los bonos de habilidad de una dote (Habilidades_otorgadas: Alerta, +2 a Avistar y a Escuchar; MJ cap. 5)', () => {
        const alerta = {
            Id: 17,
            Nombre: 'Alerta',
            Descripcion: '',
            Beneficio: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Modificadores: {},
            Habilidades_otorgadas: [
                { Id_habilidad: 6, Habilidad: 'Avistar', Id_extra: -1, Extra: null, Rangos: 2, Custom: false },
                { Id_habilidad: 17, Habilidad: 'Escuchar', Id_extra: -1, Extra: null, Rangos: 2, Custom: false },
            ],
        } as any;
        service.PersonajeCreacion.Habilidades = [
            { Id: 6, Nombre: 'Avistar', Rangos: 0, Rangos_varios: 0, Custom: false } as any,
            { Id: 17, Nombre: 'Escuchar', Rangos: 0, Rangos_varios: 0, Custom: false } as any,
            { Id: 7, Nombre: 'Buscar', Rangos: 0, Rangos_varios: 0, Custom: false } as any,
        ];

        (service as any).aplicarModificadoresDote(alerta, 'Alerta', 0, '');

        expect(service.PersonajeCreacion.Habilidades.map((h) => h.Rangos_varios)).toEqual([2, 2, 0]);
    });

    it('sinergias en el borrador: con 5 rangos en Saltar, Piruetas suma +2 (MJ tabla 4-5)', () => {
        service.setCatalogoHabilidades([
            {
                Id_habilidad: 37, Nombre: 'Saltar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false,
                Entrenada: false, Extras: [], Penalizador_armadura: 1,
                Sinergias: [{
                    Id_habilidad_origen: 37, Habilidad_origen: 'Saltar', Id_extra_origen: -1, Id_habilidad_destino: 30,
                    Habilidad_destino: 'Piruetas', Id_extra_destino: -1, Rangos_minimos: 5, Bonificador: 2, Condicion: null,
                }],
            },
        ]);
        service.PersonajeCreacion.Habilidades = [
            { Id: 37, Nombre: 'Saltar', Rangos: 5, Rangos_varios: 0, Mod_car: 0, Custom: false, Extra: '' } as any,
            { Id: 30, Nombre: 'Piruetas', Rangos: 0, Rangos_varios: 0, Mod_car: 1, Custom: false, Extra: '' } as any,
        ];

        service.recalcularSinergiasHabilidades();

        const piruetas = service.PersonajeCreacion.Habilidades[1];
        expect(piruetas.Bonos).toEqual([{ tipo: 'sinergia', origen: 'Sinergia (Saltar)', valor: 2 }]);
        expect(totalHabilidad(piruetas)).toBe(3);
    });

    it('una habilidad personalizada recibe y da sinergias (Autohipnosis: Manual de psiónica expandido, tabla 3-2)', () => {
        const regla = { Id_habilidad_origen: 0, Id_extra_origen: -1, Id_habilidad_destino: 0, Id_extra_destino: -1, Rangos_minimos: 5, Bonificador: 2, Condicion: null };
        const enCatalogo = (id: number, nombre: string, Sinergias: any[]) => ({ Id_habilidad: id, Nombre: nombre, Id_caracteristica: 5,
            Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [], Sinergias } as any);
        service.setCatalogoHabilidades([enCatalogo(8, 'Concentración', [{ ...regla, Id_habilidad_origen: 8, Habilidad_origen: 'Concentración', Id_custom_destino: 2, Habilidad_destino: 'Autohipnosis' }])]);
        service.setCatalogoHabilidadesCustom([enCatalogo(2, 'Autohipnosis', [{ ...regla, Id_custom_origen: 2, Habilidad_origen: 'Autohipnosis', Id_custom_destino: 9, Habilidad_destino: 'Usar objeto psiónico', Condicion: 'Con piedras de poder' }])]);
        service.PersonajeCreacion.Habilidades = [
            { Id: 8, Nombre: 'Concentración', Rangos: 5, Rangos_varios: 0, Mod_car: 0, Custom: false, Extra: '' } as any,
            { Id: 2, Nombre: 'Autohipnosis', Rangos: 5, Rangos_varios: 0, Mod_car: 1, Custom: true, Extra: '' } as any,
            { Id: 9, Nombre: 'Usar objeto psiónico', Rangos: 1, Rangos_varios: 0, Mod_car: 0, Custom: true, Extra: '' } as any,
        ];
        service.recalcularSinergiasHabilidades();
        const [, autohipnosis, usar] = service.PersonajeCreacion.Habilidades;
        expect(totalHabilidad(autohipnosis)).toBe(5 + 1 + 2);
        expect(totalHabilidad(usar)).toBe(1);
        expect(usar.Bonos_condicionales?.map((b) => b.origen)).toEqual(['Sinergia (Autohipnosis)']);
    });

    it('el tamaño de la raza modifica Esconderse en el borrador (MJ: Pequeño +4, Grande −4) y no se guarda', () => {
        const habilidadCatalogo = (id: number, nombre: string, modificadorTamano: boolean) => ({
            Id_habilidad: id, Nombre: nombre, Id_caracteristica: 2, Caracteristica: 'Destreza', Descripcion: '', Soporta_extra: false,
            Entrenada: false, Extras: [], Penalizador_armadura: 1, Modificador_tamano: modificadorTamano, Sinergias: [],
        });
        service.setCatalogoHabilidades([habilidadCatalogo(16, 'Esconderse', true), habilidadCatalogo(26, 'Moverse sigilosamente', false)]);
        service.PersonajeCreacion.Habilidades = [
            { Id: 16, Nombre: 'Esconderse', Rangos: 1, Rangos_varios: 0, Mod_car: 2, Custom: false, Extra: '' } as any,
            { Id: 26, Nombre: 'Moverse sigilosamente', Rangos: 1, Rangos_varios: 0, Mod_car: 2, Custom: false, Extra: '' } as any,
        ];
        const conTamano = (tamano: any) => {
            service.PersonajeCreacion.Raza = { ...service.PersonajeCreacion.Raza, Tamano: tamano } as any;
            service.recalcularSinergiasHabilidades();
            return service.PersonajeCreacion.Habilidades;
        };

        const [esconderse, sigilo] = conTamano({ Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4, Modificador_esconderse: 4 });
        expect(esconderse.Bonos).toEqual([{ tipo: 'tamano', origen: 'Tamaño (Pequeño)', valor: 4 }]);
        expect(totalHabilidad(esconderse)).toBe(1 + 2 + 4);
        expect(sigilo.Bonos).toEqual([]);
        expect(totalHabilidad(sigilo)).toBe(1 + 2);
        expect(esconderse.Rangos_varios).toBe(0);

        expect(totalHabilidad(conTamano({ Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4, Modificador_esconderse: -4 })[0]))
            .toBe(1 + 2 - 4);
        // Un Mediano o una caché de razas aún sin el campo: sin parte de tamaño.
        expect(conTamano({ Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0, Modificador_esconderse: 0 })[0].Bonos).toEqual([]);
        expect(conTamano({ Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4 })[0].Bonos).toEqual([]);
    });

    it('al elegir una raza Pequeña, Esconderse suma su tamaño sin esperar al reparto de habilidades', () => {
        service.setCatalogoHabilidades([{
            Id_habilidad: 16, Nombre: 'Esconderse', Id_caracteristica: 2, Caracteristica: 'Destreza', Descripcion: '', Soporta_extra: false,
            Entrenada: false, Extras: [], Penalizador_armadura: 1, Modificador_tamano: true, Sinergias: [],
        }]);
        const raza = crearRazaBase(crearTipoBase());
        raza.Tamano = { Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4, Modificador_esconderse: 4 };

        service.seleccionarRaza(raza);

        const esconderse = service.PersonajeCreacion.Habilidades.find((habilidad) => habilidad.Id === 16);
        expect(esconderse?.Bonos).toEqual([{ tipo: 'tamano', origen: 'Tamaño (Pequeño)', valor: 4 }]);
    });

    it('los prerrequisitos de DG y de tamaño cuentan los DG y los pasos de tamaño de las plantillas', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 0;
        service.seleccionarRaza(raza);
        service.agregarPlantillaSeleccion({
            Id: 9,
            Nombre: 'Licántropo (lobo)',
            Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 4 },
            Modificacion_tamano: { Id_paso_modificacion: 1, Nombre: '+1 paso' },
        } as any);
        service.aplicarSiguienteNivelClase(claseBase);

        expect((service as any).resolverDgTotalActual()).toBe(3);
        expect((service as any).resolverTamanoActualId()).toBe(6);
    });

    describe('el licántropo: los DG del animal dan sus bases y la forma humana, sus características (MM, «Licántropo»)', () => {
        // Las plantillas como las da `GET /plantillas` en `rol_dev`: sus columnas son las del animal en su forma (las
        // salvaciones totales del lobo, 5/5/1, con su Des, su Con y su Sab), los modificadores son los de todas las formas
        // (el +2 a Sab), los de la forma animal van aparte (`Modificadores_forma_animal`, desde el 2026-11-06), y
        // `Licantronia_dg` trae las bases de sus DG (las calcula la API por las progresiones del tipo animal: ataque medio,
        // Fortaleza y Reflejos buenas, Voluntad mala).
        function licantropo(id: number, nombre: string, dgs: number, bases: number[] | null, datos: Partial<Plantilla>): Plantilla {
            const [Ataque_base, Fortaleza, Reflejos, Voluntad] = bases ?? [null, null, null, null];
            return {
                Id: id,
                Nombre: nombre,
                Licantronia_dg: {
                    Id_dado: 3, Dado: 'D8', Multiplicador: dgs, Suma: 0,
                    Tipo_criatura: { Id: 3, Nombre: 'Animal', Puntos_habilidad: 2 },
                    Ataque_base, Fortaleza, Reflejos, Voluntad,
                },
                Habilidades: [],
                Dotes: [],
                ...datos,
            } as any;
        }
        const lobo = (bases: number[] | null = [1, 3, 3, 0]) => licantropo(9, 'Licántropo (lobo) [Infectado]', 2, bases, {
            Ataque_base: 1, Fortaleza: 5, Reflejos: 5, Voluntad: 1,
            Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 2, Carisma: 0 },
            // MM 1, pág. 275: lobo Fue 13, Des 15, Con 15.
            Modificadores_forma_animal: { Fuerza: 2, Destreza: 4, Constitucion: 4 },
        });
        const lince = () => licantropo(16, 'Licántropo (lince) [Nacido]', 1, [0, 2, 2, 0], {
            Ataque_base: 0, Fortaleza: 2, Reflejos: 5, Voluntad: 1,
            Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 2, Carisma: 0 },
            // Razas de Faerûn, pág. 174: lince Fue 7, Des 17, Con 12.
            Modificadores_forma_animal: { Fuerza: -4, Destreza: 6, Constitucion: 2 },
        });

        function humanoCon(plantilla: Plantilla): void {
            const raza = crearRazaBase(crearTipoBase());
            raza.Dgs_adicionales.Cantidad = 0;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            service.agregarPlantillaSeleccion(plantilla);
        }

        function salvacionesDe(origen: string): number[] {
            const salvaciones = service.PersonajeCreacion.Salvaciones;
            return (['fortaleza', 'reflejos', 'voluntad'] as const).map((tipo) => salvaciones[tipo].modsVarios
                .filter((mod) => `${mod.origen}`.startsWith(origen))
                .reduce((acc, mod) => acc + Number(mod.valor), 0));
        }

        it('lobo (animal de 2 DG): ataque base +1 y salvaciones base Fort +3, Ref +3, Vol +0, no las 5/5/1 del lobo', () => {
            humanoCon(lobo());

            expect(salvacionesDe('Licántropo (lobo)')).toEqual([3, 3, 0]);
            expect(service.PersonajeCreacion.Salvaciones.fortaleza.modsVarios.map((mod) => mod.origen))
                .toContain('Licántropo (lobo) [Infectado] (2 DG de animal)');
            expect(`${service.PersonajeCreacion.Ataque_base}`).toBe('+1');
        });

        it('lince (animal de 1 DG): ataque base +0 y salvaciones base Fort +2, Ref +2, Vol +0, no las 2/5/1 del lince', () => {
            humanoCon(lince());

            expect(salvacionesDe('Licántropo (lince)')).toEqual([2, 2, 0]);
            expect(`${service.PersonajeCreacion.Ataque_base}`).toBe('+0');
        });

        it('con un nivel de guerrero, el ataque base y las salvaciones del lobo se suman a las de la clase', () => {
            humanoCon(lobo());
            service.aplicarSiguienteNivelClase(claseBase);

            expect(salvacionesDe('Licántropo (lobo)')).toEqual([3, 3, 0]);
            // Guerrero 1 (+1) + lobo de 2 DG (+1).
            expect(`${service.PersonajeCreacion.Ataque_base}`).toBe('+2');
        });

        it('los PG de los DG del animal, con la Con de la forma animal: lobo 2d8 con Con 13 + 4 (17, +3), lince 1d8 con Con 13 + 2 (15, +2)', () => {
            spyOn<any>(service, 'randomInt').and.returnValue(5);
            [{ plantilla: lobo(), dgs: 2, mod: 3 }, { plantilla: lince(), dgs: 1, mod: 2 }].forEach(({ plantilla, dgs, mod }) => {
                humanoCon(plantilla);
                const resultado = service.calcularVidaFinalAleatoria();

                // Humano sin niveles: solo los DG del animal, cada uno 5 + el modificador de la Con de su forma animal.
                expect(service.PersonajeCreacion.Constitucion).withContext(plantilla.Nombre).toBe(13);
                expect(resultado.total).withContext(plantilla.Nombre).toBe(dgs * (5 + mod));
                expect(resultado.detalle.pgsConstitucionDgsPlantillas).withContext(plantilla.Nombre).toBe(dgs * mod);
                service.quitarPlantillaSeleccion(plantilla.Id);
            });
        });

        it('en forma humana solo lleva el +2 a Sab: ni la Fue, la Des ni la Con del lobo ni las del lince', () => {
            [lobo(), lince()].forEach((plantilla) => {
                humanoCon(plantilla);
                const varios = service.PersonajeCreacion.CaracteristicasVarios;
                const de = (clave: keyof typeof varios) => varios[clave]
                    .filter((mod) => `${mod.origen}` === plantilla.Nombre)
                    .reduce((acc, mod) => acc + Number(mod.valor), 0);

                expect([de('Fuerza'), de('Destreza'), de('Constitucion'), de('Sabiduria')])
                    .withContext(plantilla.Nombre).toEqual([0, 0, 0, 2]);
                expect(service.PersonajeCreacion.Fuerza).withContext(plantilla.Nombre).toBe(14);
                expect(service.PersonajeCreacion.Destreza).withContext(plantilla.Nombre).toBe(12);
                expect(service.PersonajeCreacion.Constitucion).withContext(plantilla.Nombre).toBe(13);
                expect(service.PersonajeCreacion.Sabiduria).withContext(plantilla.Nombre).toBe(13);
                service.quitarPlantillaSeleccion(plantilla.Id);
            });
        });

        it('sin las bases de sus DG (una caché de antes, o sin tipo), lo que diga la plantilla, como antes', () => {
            humanoCon(lobo(null));
            expect(salvacionesDe('Licántropo (lobo)')).toEqual([5, 5, 1]);
        });

        it('una plantilla sin DG propios sigue sumando sus salvaciones y todas sus características', () => {
            humanoCon({
                Id: 134, Nombre: 'Constructo encarnado', Licantronia_dg: null, Habilidades: [], Dotes: [],
                Fortaleza: 2, Reflejos: 0, Voluntad: 0, Ataque_base: 0,
                Modificadores_caracteristicas: { Fuerza: 2, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
            } as any);

            expect(salvacionesDe('Constructo encarnado')).toEqual([2, 0, 0]);
            expect(service.PersonajeCreacion.Fuerza).toBe(16);
        });
    });

    it('recalcula NEP y experiencia tras aplicar clase: la experiencia es la del NEP, con los DG raciales (GDM cap. 6)', () => {
        // Con 2 DG raciales (con 1, el primer nivel de clase ocupa su lugar: GDM, pág. 172).
        const raza = crearRazaBase(crearTipoBase());
        raza.Dgs_adicionales.Cantidad = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        service.aplicarSiguienteNivelClase(claseBase);
        // Raza con 2 DG raciales y ajuste +1, guerrero 1: NEP 4, 6000 PX (antes 1000, sin los DG raciales).
        expect(service.PersonajeCreacion.NEP).toBe(4);
        expect(service.PersonajeCreacion.Experiencia).toBe(6000);
    });

    describe('una raza con 1 DG racial lo cambia por su primer nivel de clase (GDM, pág. 172)', () => {
        function razaDeUnDg(): Raza {
            const raza = crearRazaBase(crearTipoBase());
            raza.Dgs_adicionales = {
                ...raza.Dgs_adicionales, Cantidad: 1, Ataque_base: 1, Fortaleza: 2, Reflejos: 0, Voluntad: 0, Dotes_extra: 1,
                Puntos_habilidad: 2, Multiplicador_puntos_habilidad: 4,
            };
            return raza;
        }

        it('sin clases cuenta; con el primer nivel de clase, ni su ataque base, ni sus salvaciones, ni el NEP', () => {
            service.seleccionarRaza(razaDeUnDg());
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            expect(service.dgRacialSustituible()).toBeTrue();
            // Sin clases (un PNJ), su DG racial es su nivel: NEP 2 (1 + 1 de ajuste).
            service.recalcularEfectosVentajas();
            expect(service.PersonajeCreacion.NEP).toBe(2);

            expect(service.aplicarSiguienteNivelClase(claseBase).aplicado).toBeTrue();
            const pj = service.PersonajeCreacion;
            // Guerrero 1 + ajuste 1: NEP 2 y 1.000 PX (no 3 y 3.000).
            expect(pj.NEP).toBe(2);
            expect(pj.Experiencia).toBe(1000);
            // El ataque base y la Fortaleza son solo los del guerrero 1 (+1 y +2), sin los del DG racial (+1 y +2).
            expect(`${pj.Ataque_base}`).toContain('1');
            expect(`${pj.Ataque_base}`).not.toContain('2');
            expect(pj.Salvaciones.fortaleza.modsVarios.some((mod) => `${mod.origen}`.includes('DG racial'))).toBeFalse();
            // Es su primer nivel: el ×4 de los puntos de habilidad y la dote del nivel 1 son de la clase.
            expect((service as any).esPrimerNivelDelPersonaje()).toBeTrue();
            expect((service as any).getHitosDotesProgresion()).toEqual([1]);
            expect((service as any).resolverDgTotalActual()).toBe(1);
        });

        it('sus habilidades y su dote esperan: al cerrar las características no se reparten', () => {
            service.seleccionarRaza(razaDeUnDg());
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            expect(service.iniciarDistribucionHabilidadesPorRazaDG()).toBeFalse();
            expect(service.registrarDotesPendientesPorRazaExtras('Kobold').filter((d) => d.fuente === 'raza_dg').length).toBe(0);
            // Con un nivel de clase, nunca.
            service.aplicarSiguienteNivelClase(claseBase);
            expect(service.dgRacialPendienteSinClases()).toBeFalse();
            expect(service.iniciarDistribucionHabilidadesPorRazaDG(true, 'clases')).toBeFalse();
            expect(service.registrarDotesPendientesPorRazaExtras('Kobold').filter((d) => d.fuente === 'raza_dg').length).toBe(0);
        });

        it('si termina sin clases, se reparten entonces, una sola vez', () => {
            service.seleccionarRaza(razaDeUnDg());
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            expect(service.dgRacialPendienteSinClases()).toBeTrue();
            expect(service.iniciarDistribucionHabilidadesPorRazaDG(true, 'clases')).toBeTrue();
            expect(service.EstadoFlujo.habilidades.origen).toBe('raza_dg');
            expect(service.EstadoFlujo.habilidades.returnStep).toBe('clases');
            expect(service.registrarDotesPendientesPorRazaExtras('Kobold').filter((d) => d.fuente === 'raza_dg').length).toBe(1);
            expect(service.dgRacialPendienteSinClases()).toBeFalse();
        });

        it('una raza de 2 DG raciales los cuenta siempre', () => {
            const raza = razaDeUnDg();
            raza.Dgs_adicionales.Cantidad = 2;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            expect(service.dgRacialSustituible()).toBeFalse();
            service.aplicarSiguienteNivelClase(claseBase);
            expect(service.PersonajeCreacion.NEP).toBe(4);
        });

        it('las salvaciones base de los prerrequisitos cuentan las de sus DG raciales, si cuentan', () => {
            const raza = razaDeUnDg();
            raza.Dgs_adicionales.Cantidad = 2;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            const antes = (service as any).resolverSalvacionesBaseClase();
            expect(antes.fortaleza).toBe(2);
            service.aplicarSiguienteNivelClase(claseBase);
            // Más la Fortaleza +2 del guerrero 1.
            expect((service as any).resolverSalvacionesBaseClase().fortaleza).toBe(4);

            // Con 1 DG racial y un nivel de clase, sus DG no cuentan.
            const otro = new NuevoPersonajeService();
            otro.seleccionarRaza(razaDeUnDg());
            otro.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            otro.aplicarSiguienteNivelClase(claseBase);
            expect((otro as any).resolverSalvacionesBaseClase().fortaleza).toBe(2);
        });
    });

    describe('la penalización de PX por multiclase (MJ cap. 3, «Experiencia en multiclase»)', () => {
        const nivel = (n: number) => ({ ...crearClaseBase().Desglose_niveles[0], Nivel: n });
        const guerrero = () => crearClaseBase({ Id: 7, Nombre: 'Guerrero', Desglose_niveles: [1, 2, 3, 4].map(nivel) });
        const picaro = () => crearClaseBase({ Id: 12, Nombre: 'Pícaro', Desglose_niveles: [1, 2].map(nivel) });
        const mago = () => crearClaseBase({ Id: 9, Nombre: 'Mago', Desglose_niveles: [1].map(nivel) });

        function conRaza(idPredilecta: number, comodin: 'cualquiera' | null, otras: { Id: number; Nombre: string; }[] = []): void {
            const raza = crearRazaBase(crearTipoBase());
            raza.Dgs_adicionales.Cantidad = 0;
            raza.Id_clase_predilecta = idPredilecta;
            raza.Clase_predilecta_comodin = comodin;
            raza.Clases_predilectas_extra = otras;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            service.setCatalogoClases([guerrero(), picaro(), mago()]);
            [1, 2, 3].forEach(() => service.aplicarSiguienteNivelClase(guerrero()));
        }

        it('un elfo (predilecta: mago) guerrero 3 que coge pícaro perdería un 20 %; con mago, nada', () => {
            conRaza(9, null);
            expect(service.penalizacionExperiencia().porcentaje).toBe(0);
            expect(service.penalizacionExperiencia(picaro()).porcentaje).toBe(20);
            expect(service.penalizacionExperiencia(mago()).porcentaje).toBe(0);
            service.aplicarSiguienteNivelClase(picaro());
            expect(service.PersonajeCreacion.Penalizacion_experiencia?.porcentaje).toBe(20);
            expect(service.PersonajeCreacion.Penalizacion_experiencia?.penalizadas).toEqual(['Pícaro 1']);
        });

        it('un humano (predilecta: cualquiera) no cuenta su clase de más nivel', () => {
            conRaza(0, 'cualquiera');
            expect(service.penalizacionExperiencia(picaro()).porcentaje).toBe(0);
            service.aplicarSiguienteNivelClase(picaro());
            // Pícaro 1 y mago 1 están a la par: nada; la experiencia con la que se crea no cambia (NEP 5: 10.000 PX).
            expect(service.penalizacionExperiencia(mago()).porcentaje).toBe(0);
            expect(service.PersonajeCreacion.Experiencia).toBe(10000);
        });

        it('la prole de Bahamut sobre un elfo (mago y guerrero; Races of the Dragon, pág. 10) guerrero 4 / pícaro 1 no pierde nada', () => {
            conRaza(9, null, [{ Id: 7, Nombre: 'Guerrero' }]);
            service.aplicarSiguienteNivelClase(guerrero());
            service.aplicarSiguienteNivelClase(picaro());
            expect(service.PersonajeCreacion.Penalizacion_experiencia?.porcentaje).toBe(0);
            // Con mago 1 también: mago y guerrero son predilectas y pícaro queda solo.
            expect(service.penalizacionExperiencia(mago()).porcentaje).toBe(0);
            // Sin guerrero de predilecta (antes), −20 %.
            conRaza(9, null);
            service.aplicarSiguienteNivelClase(guerrero());
            expect(service.penalizacionExperiencia(picaro()).porcentaje).toBe(20);
        });

        it('las clases de prestigio no cuentan', () => {
            conRaza(9, null);
            const prestigio = crearClaseBase({ Id: 500, Nombre: 'Caballero', Prestigio: true, Desglose_niveles: [1].map(nivel) });
            expect(service.penalizacionExperiencia(prestigio).porcentaje).toBe(0);
        });

        it('nepConUnNivelMas: el NEP que tendría con el siguiente nivel (el límite de NEP de la campaña)', () => {
            conRaza(9, null);
            // Guerrero 3 y el ajuste de nivel de la raza de prueba: un nivel más, uno más de NEP.
            const nep = service.PersonajeCreacion.NEP;
            expect(nep).toBeGreaterThanOrEqual(3);
            expect(service.nepConUnNivelMas()).toBe(nep + 1);
            service.aplicarSiguienteNivelClase(picaro());
            expect(service.PersonajeCreacion.NEP).toBe(nep + 1);
        });
    });

    describe('las clases del desglose, una sola proyección (`clasesDelDesglose`)', () => {
        const nivel = (n: number) => ({ ...crearClaseBase().Desglose_niveles[0], Nivel: n });
        const guerrero = () => crearClaseBase({ Id: 7, Nombre: 'Guerrero', Desglose_niveles: [1, 2].map(nivel) });
        const mago = () => crearClaseBase({ Id: 9, Nombre: 'Mago', Desglose_niveles: [1, 2].map(nivel) });
        const proyeccion = () => (service as any).clasesDelDesglose().map(({ id, nombre, nivel }: any) => ({ id, nombre, nivel }));
        const prerrequisitos = () => (service as any).nivelesDeClaseParaPrerrequisitos();

        beforeEach(() => service.setCatalogoClases([guerrero(), mago()]));

        it('el id de la entrada y, en un borrador de antes sin él, el de su clase del catálogo por su nombre', () => {
            service.PersonajeCreacion.desgloseClases = [{ Id: 7, Nombre: 'Guerrero', Nivel: 2 }, { Nombre: ' Mago ', Nivel: 1 }] as any;
            expect(proyeccion()).toEqual([{ id: 7, nombre: 'Guerrero', nivel: 2 }, { id: 9, nombre: 'Mago', nivel: 1 }]);
            expect(prerrequisitos()).toEqual([{ id: 7, nombre: 'Guerrero', nivel: 2 }, { id: 9, nombre: 'Mago', nivel: 1 }]);
            // Los `niveles` del alta cuadran con el orden también en la del borrador de antes.
            service.PersonajeCreacion.Orden_niveles = [
                { idClase: 7, nivelClase: 1, elecciones: [] }, { idClase: 9, nivelClase: 1, elecciones: [] }, { idClase: 7, nivelClase: 2, elecciones: [] },
            ] as any;
            expect(service.getNivelesParaGuardar(null, null)?.map((n) => n.idClase)).toEqual([7, 9, 7]);
        });

        it('el id de la entrada aunque el catálogo tenga otra con su nombre (el que manda el alta y el de su orden)', () => {
            // Una clase renombrada en el catálogo: los prerrequisitos ya no la pierden por su nombre de antes.
            service.PersonajeCreacion.desgloseClases = [{ Id: 9, Nombre: 'Mago antiguo', Nivel: 2 }] as any;
            expect(prerrequisitos()).toEqual([{ id: 9, nombre: 'Mago antiguo', nivel: 2 }]);
            // Un id que el catálogo no tiene, con el nombre de otra: el de la entrada, en las tres.
            service.PersonajeCreacion.desgloseClases = [{ Id: 70, Nombre: 'Guerrero', Nivel: 1 }] as any;
            expect(proyeccion()).toEqual([{ id: 70, nombre: 'Guerrero', nivel: 1 }]);
            expect(prerrequisitos()[0].id).toBe(70);
            service.PersonajeCreacion.Orden_niveles = [{ idClase: 70, nivelClase: 1, elecciones: [] }] as any;
            expect(service.getNivelesParaGuardar(null, null)?.map((n) => n.idClase)).toEqual([70]);
        });

        it('sin la clase en el catálogo ni id, fuera de los prerrequisitos por su nombre vacío y con id 0 en el resto', () => {
            service.PersonajeCreacion.desgloseClases = [{ Nombre: '', Nivel: 1 }] as any;
            expect(proyeccion()).toEqual([{ id: 0, nombre: '', nivel: 1 }]);
            expect(prerrequisitos()).toEqual([]);
        });
    });

    describe('las habilidades en multiclase (MJ cap. 3, «Personajes multiclase»)', () => {
        const nivel = (n: number) => ({ ...crearClaseBase().Desglose_niveles[0], Nivel: n });
        const habilidad = (Id_habilidad: number, Nombre: string) => ({
            Id_habilidad, Nombre, Id_caracteristica: 2, Caracteristica: 'Destreza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [],
        });
        const ref = (Id_habilidad: number, Habilidad: string) => ({ Id_habilidad, Habilidad, Id_extra: -1, Extra: '' });
        const guerrero = () => crearClaseBase({
            Id: 7, Nombre: 'Guerrero', Desglose_niveles: [1, 2].map(nivel),
            Habilidades: { Base: [ref(7, 'Nadar')], Custom: [] } as any,
        });
        const picaro = () => crearClaseBase({
            Id: 12, Nombre: 'Pícaro', Desglose_niveles: [1, 2].map(nivel),
            Habilidades: { Base: [ref(8, 'Esconderse')], Custom: [] } as any,
        });
        const avistar = claveDeHabilidad(6, false);
        const nadar = claveDeHabilidad(7, false);
        const esconderse = claveDeHabilidad(8, false);

        function guerreroPicaro(raciales: any[] = []): void {
            service.setCatalogoHabilidades([habilidad(6, 'Avistar'), habilidad(7, 'Nadar'), habilidad(8, 'Esconderse')]);
            const raza = crearRazaBase(crearTipoBase());
            raza.Dgs_adicionales.Cantidad = 0;
            raza.Raciales = raciales;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            service.setCatalogoClases([guerrero(), picaro()]);
            expect(service.aplicarSiguienteNivelClase(guerrero()).aplicado).toBeTrue();
            expect(service.aplicarSiguienteNivelClase(picaro()).aplicado).toBeTrue();
        }

        it('un rango cuesta 1 solo con las de la clase que sube; el tope de clase vale con las de cualquiera', () => {
            guerreroPicaro();
            service.iniciarDistribucionHabilidadesPorClase(picaro());
            expect(service.obtenerCosteRangoHabilidad(esconderse)).toBe(1);
            // Nadar es del guerrero: en el nivel de pícaro cuesta 2, pero su tope es el de clase (nivel 2 + 3).
            expect(service.obtenerCosteRangoHabilidad(nadar)).toBe(2);
            expect(service.esHabilidadClaseaEfectiva(nadar)).toBeFalse();
            expect(service.obtenerLimiteRangoHabilidad(nadar)).toBe(5);
            // Avistar no es de ninguna: transclásea en todo.
            expect(service.obtenerCosteRangoHabilidad(avistar)).toBe(2);
            expect(service.obtenerLimiteRangoHabilidad(avistar)).toBe(2);

            // Al subir otra vez de guerrero, al revés.
            expect(service.aplicarSiguienteNivelClase(guerrero()).aplicado).toBeTrue();
            service.iniciarDistribucionHabilidadesPorClase(guerrero());
            expect(service.obtenerCosteRangoHabilidad(nadar)).toBe(1);
            expect(service.obtenerCosteRangoHabilidad(esconderse)).toBe(2);
            expect(service.obtenerLimiteRangoHabilidad(esconderse)).toBe(6);
            // Las dos se guardan de clase.
            expect(service.PersonajeCreacion.Habilidades.filter((h) => h.Clasea).map((h) => h.Id).sort()).toEqual([7, 8]);
        });

        it('una «siempre de clase» del racial cuesta 1 en las dos clases', () => {
            guerreroPicaro([{
                Id: 900, Nombre: 'Vista aguda', Descripcion: '', Oficial: true, Opcional: 0, Dotes: [],
                Habilidades: { Base: [{ ...ref(6, 'Avistar'), Rangos: 0, Se_considera_clasea: true }], Custom: [] },
                Caracteristicas: [], Salvaciones: [], Sortilegas: [], Ataques: [],
                Prerrequisitos_flags: { raza: false, caracteristica_minima: false }, Prerrequisitos: { raza: [], caracteristica: [] },
            }]);
            service.recalcularEfectosVentajas();
            service.iniciarDistribucionHabilidadesPorClase(picaro());
            expect(service.obtenerCosteRangoHabilidad(avistar)).toBe(1);
            service.iniciarDistribucionHabilidadesPorClase(guerrero());
            expect(service.obtenerCosteRangoHabilidad(avistar)).toBe(1);
        });

        it('las de un dominio son de la clase que lo da', () => {
            guerreroPicaro();
            (service as any).aplicarPoderConcedidoDominio({ Dotes: [], Especiales: [], Habilidades_claseas: [ref(6, 'Avistar')] }, 'Prueba', picaro());
            service.iniciarDistribucionHabilidadesPorClase(picaro());
            expect(service.obtenerCosteRangoHabilidad(avistar)).toBe(1);
            service.iniciarDistribucionHabilidadesPorClase(guerrero());
            expect(service.obtenerCosteRangoHabilidad(avistar)).toBe(2);
            expect(service.obtenerLimiteRangoHabilidad(avistar)).toBe(5);
        });

        it('un borrador de antes, sin lo anotado, sigue con las marcadas de clase', () => {
            guerreroPicaro();
            (service as any).habilidadesDeClasePorOrigen = {};
            service.iniciarDistribucionHabilidadesPorClase(picaro());
            expect(service.obtenerCosteRangoHabilidad(nadar)).toBe(1);
            expect(service.EstadoFlujo.habilidades.deClaseEnLaSesion).toBeNull();
        });
    });

    it('una plantilla que cambia el tamaño mueve la CA, la presa, Esconderse y la carga (MM, «Plantillas»)', () => {
        const svc = conCatalogosCarga(new NuevoPersonajeService());
        const tipo = crearTipoBase();
        svc.setCatalogoTiposCriatura([tipo]);
        svc.setCatalogoTamanos([
            ...TAMANOS_CARGA.map((t) => ({ ...t, Modificador_esconderse: t.Id === 4 ? 4 : (t.Id === 6 ? -4 : 0), Espacio: 5, Alcance: 5, Alcance_largo: 5 })),
        ] as any);
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 0;
        raza.Tamano = { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0, Modificador_esconderse: 0 } as any;
        svc.seleccionarRaza(raza);
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        const caAntes = svc.PersonajeCreacion.Ca;
        svc.agregarPlantillaSeleccion({
            Id: 159,
            Nombre: 'Criado en la mazmorra',
            Modificacion_tamano: { Id_paso_modificacion: -1, Nombre: '-1 paso' },
        } as any);
        svc.confirmarSeleccionActualPlantillas();
        svc.recalcularEfectosVentajas();

        const pj = svc.PersonajeCreacion;
        expect(pj.Tamano_efectivo).toEqual(jasmine.objectContaining({
            id: 4, nombre: 'Pequeño', pasos: -1, origenes: [{ origen: 'Criado en la mazmorra', pasos: -1, tipo: 'plantilla' }],
        }));
        expect(pj.Ca).toBe(caAntes + 1);
        // Pequeño: ×0,75 la carga de Fuerza 14 (58/116/175).
        expect(pj.Capacidad_carga?.Pesada).toBe(131);
        expect((svc as any).resolverTamanoActualId()).toBe(4);
    });

    it('un centauro (4 DG, ajuste +2) explorador 1 tiene NEP 7 y 21.000 PX, como la ficha guardada', () => {
        const tipo = crearTipoBase();
        const centauro = crearRazaBase(tipo);
        centauro.Ajuste_nivel = 2;
        centauro.Dgs_adicionales.Cantidad = 4;
        service.seleccionarRaza(centauro);
        service.aplicarSiguienteNivelClase(claseBase);

        expect(service.PersonajeCreacion.NEP).toBe(7);
        expect(service.PersonajeCreacion.Experiencia).toBe(21000);
    });

    it('el NEP suma el ajuste de nivel de los subtipos, como la API', () => {
        service.setCatalogoSubtipos([{ Id: 40, Nombre: 'Subtipo con ajuste', Ajuste_nivel: 1 } as any]);
        service.PersonajeCreacion.Identidad_propia = { ...service.PersonajeCreacion.Identidad_propia!, Subtipos: [{ Id: 40, Nombre: 'Subtipo con ajuste' }] };
        service.aplicarSiguienteNivelClase(claseBase);

        // Guerrero 1 + ajuste de la raza 1 + ajuste del subtipo 1; el DG racial único de la raza de prueba no cuenta con
        // un nivel de clase (GDM, pág. 172).
        expect(service.PersonajeCreacion.NEP).toBe(3);
        expect(service.PersonajeCreacion.Experiencia).toBe(3000);
    });

    it('recalcula capacidad de carga base con fuerza 14 en tamaño mediano: 58/116/175 lb (MJ tabla 9-1)', () => {
        expect(service.PersonajeCreacion.Capacidad_carga).toEqual({
            Ligera: 58,
            Media: 116,
            Pesada: 175,
        });
    });

    it('recalcula presa al cambiar ataque base por subida de clase', () => {
        expect(service.PersonajeCreacion.Presa).toBe(2);

        service.aplicarSiguienteNivelClase(claseBase);

        expect(service.PersonajeCreacion.Ataque_base).toBe('+1');
        expect(service.PersonajeCreacion.Presa).toBe(3);
    });

    it('recalcula CA al cambiar ModDestreza por aumentos de característica', () => {
        expect(service.PersonajeCreacion.Ca).toBe(11);

        (service as any).aumentosPendientesCaracteristica = [
            { id: 901, valor: 2, origen: 'Test', descripcion: 'Destreza +2' },
        ];
        const aplicado = service.aplicarAumentosCaracteristica([
            { idPendiente: 901, caracteristica: 'Destreza' },
        ]);

        expect(aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Destreza).toBe(14);
        expect(service.PersonajeCreacion.ModDestreza).toBe(2);
        expect(service.PersonajeCreacion.Ca).toBe(12);
    });

    it('recalcula carga y presa al cambiar ModFuerza por aumentos de característica', () => {
        expect(service.PersonajeCreacion.Presa).toBe(2);

        (service as any).aumentosPendientesCaracteristica = [
            { id: 902, valor: 2, origen: 'Test', descripcion: 'Fuerza +2' },
        ];
        const aplicado = service.aplicarAumentosCaracteristica([
            { idPendiente: 902, caracteristica: 'Fuerza' },
        ]);

        expect(aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Fuerza).toBe(16);
        expect(service.PersonajeCreacion.ModFuerza).toBe(3);
        expect(service.PersonajeCreacion.Presa).toBe(3);
        expect(service.PersonajeCreacion.Capacidad_carga).toEqual({
            Ligera: 76,
            Media: 153,
            Pesada: 230,
        });
    });

    it('aplica multiplicador de carga por tamaño pequeño y grande', () => {
        const tipo = crearTipoBase();

        const svcSmall = conCatalogosCarga(new NuevoPersonajeService());
        svcSmall.setCatalogoTiposCriatura([tipo]);
        const razaSmall = crearRazaBase(tipo);
        razaSmall.Ajuste_nivel = 0;
        razaSmall.Dgs_adicionales.Cantidad = 0;
        razaSmall.Tamano = { Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4 } as any;
        svcSmall.seleccionarRaza(razaSmall);
        svcSmall.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        expect(svcSmall.PersonajeCreacion.Capacidad_carga).toEqual({
            Ligera: 43,
            Media: 87,
            Pesada: 131,
        });

        const svcLarge = conCatalogosCarga(new NuevoPersonajeService());
        svcLarge.setCatalogoTiposCriatura([tipo]);
        const razaLarge = crearRazaBase(tipo);
        razaLarge.Ajuste_nivel = 0;
        razaLarge.Dgs_adicionales.Cantidad = 0;
        razaLarge.Tamano = { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 } as any;
        svcLarge.seleccionarRaza(razaLarge);
        svcLarge.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        expect(svcLarge.PersonajeCreacion.Capacidad_carga).toEqual({
            Ligera: 116,
            Media: 232,
            Pesada: 350,
        });
    });

    it('un centauro (Grande, cuadrúpedo) de Fuerza 18 lleva 900 lb de carga pesada (MJ tabla 9-1)', () => {
        const tipo = crearTipoBase();
        const svc = conCatalogosCarga(new NuevoPersonajeService());
        svc.setCatalogoTiposCriatura([tipo]);
        const centauro = crearRazaBase(tipo);
        centauro.Dgs_adicionales.Cantidad = 0;
        centauro.Cuadrupedo = true;
        centauro.Tamano = { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 } as any;
        svc.seleccionarRaza(centauro);
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 18,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(svc.PersonajeCreacion.Capacidad_carga).toEqual({ Ligera: 300, Media: 600, Pesada: 900 });
    });

    it('calcula carga oficial para fuerza alta (30): la fila de Fuerza 20 × 4 (MJ tabla 9-1)', () => {
        const tipo = crearTipoBase();
        const svc = conCatalogosCarga(new NuevoPersonajeService());
        const raza = crearRazaBase(tipo);
        raza.Ajuste_nivel = 0;
        raza.Dgs_adicionales.Cantidad = 0;
        svc.setCatalogoTiposCriatura([tipo]);
        svc.seleccionarRaza(raza);
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 30,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(svc.PersonajeCreacion.Capacidad_carga).toEqual({
            Ligera: 532,
            Media: 1064,
            Pesada: 1600,
        });
    });

    it('getIdiomasPendientesPostClase calcula por ModInt solo en primer nivel global', () => {
        // Int 14 (+2): el modificador sale de las características (el primer nivel de clase las recalcula).
        service.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 14, Sabiduria: 11, Carisma: 9 });

        service.aplicarSiguienteNivelClase(claseBase);
        const primerNivel = service.getIdiomasPendientesPostClase();
        expect(primerNivel.cantidad).toBe(2);

        service.aplicarSiguienteNivelClase(claseBase);
        const segundoNivel = service.getIdiomasPendientesPostClase();
        expect(segundoNivel.cantidad).toBe(0);
    });

    it('no vuelve a conceder por progresion las dotes ya dadas por DGs raciales', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 6;
        raza.Dgs_adicionales.Dotes_extra = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        const dotesRaza = service.registrarDotesPendientesPorRazaExtras('Humano');
        expect(dotesRaza.length).toBe(2);

        service.aplicarSiguienteNivelClase(claseBase);
        const dotesProgresion = service.registrarDotesPendientesPorProgresion('Guerrero nivel 1');
        expect(dotesProgresion.length).toBe(0);
    });

    it('concede dote de progresión en nivel 1 cuando no hay DGs adicionales', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 0;
        raza.Dgs_adicionales.Dotes_extra = 0;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        service.aplicarSiguienteNivelClase(claseBase);
        const dotesProgresion = service.registrarDotesPendientesPorProgresion('Guerrero nivel 1');
        expect(dotesProgresion.length).toBe(1);
        expect(dotesProgresion[0].fuente).toBe('nivel');
    });

    it('un humano licántropo (lince, 1 DG de animal) con 2 niveles de clase: 3 DG, dotes de nivel 1 y 3 (sin contar el ajuste)', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Ajuste_nivel = 0;
        raza.Dgs_adicionales.Cantidad = 0;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        service.agregarPlantillaSeleccion({
            Id: 955,
            Nombre: 'Licántropo (lince) [nacido]',
            Descripcion: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Tamano: { Id: 0, Nombre: '-', Modificador: 0, Modificador_presa: 0 },
            Tipo_dado: { Id_tipo_dado: 0, Nombre: '' },
            Actualiza_dg: false,
            Modificacion_dg: { Id_paso_modificacion: 0, Nombre: '' },
            Modificacion_tamano: { Id_paso_modificacion: 0, Nombre: '' },
            Iniciativa: 0,
            Velocidades: '',
            Ca: '',
            Ataque_base: 0,
            Presa: 0,
            Ataques: '',
            Ataque_completo: '',
            Reduccion_dano: '',
            Resistencia_conjuros: '',
            Resistencia_elemental: '',
            Fortaleza: 0,
            Reflejos: 0,
            Voluntad: 0,
            Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
            Minimos_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
            Ajuste_nivel: 3,
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 1, Suma: 0 },
            Cd: 0,
            Puntos_habilidad: { Suma: 0, Suma_fija: 0 },
            Nacimiento: false,
            Movimientos: { Correr: 0, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
            Maniobrabilidad: { Id: 0, Nombre: '-', Velocidad_avance: '', Flotar: 0, Volar_atras: 0, Contramarcha: 0, Giro: '', Rotacion: '', Giro_max: '', Angulo_ascenso: '', Velocidad_ascenso: '', Angulo_descenso: '', Descenso_ascenso: 0 },
            Alineamiento: { Id: 0, Basico: { Id_basico: 0, Nombre: 'No aplica' }, Ley: { Id_ley: 0, Nombre: 'No aplica' }, Moral: { Id_moral: 0, Nombre: 'No aplica' }, Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' }, Descripcion: '' },
            Oficial: true,
            Dotes: [],
            Subtipos: [],
            Habilidades: [],
            Sortilegas: [],
            Prerrequisitos_flags: {},
            Prerrequisitos: { actitud_requerido: [], actitud_prohibido: [], alineamiento_requerido: [], caracteristica: [], criaturas_compatibles: [], dote: [], habilidades: [], manual: [], nivel_lanzador: [], nivel_psiquico: [], poderes: [], poder_reserva: [], racial: [], racial_clase: [], rasgo: [], rasgo_clase: [], salvacion: [], sortilega: [], subtipo: [], tamano: [], tipo_criatura: [], special: [], clase: [] },
        } as any);
        service.aplicarSiguienteNivelClase(claseBase);
        service.aplicarSiguienteNivelClase(claseBase);

        const dote = {
            Id: 501,
            Nombre: 'Ataque poderoso',
            Descripcion: '',
            Beneficio: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Modificadores: {},
        } as any;
        service.setCatalogoDotes([dote]);

        const pendientes = service.registrarDotesPendientesPorProgresion('Explorador nivel 2');
        // La dote del primer DG (antes se perdía con DG de plantilla) y la de los 3 DG.
        expect(pendientes.map((item) => item.nivelProgresion)).toEqual([1, 3]);
        expect(service.PersonajeCreacion.NEP).toBe(6);

        expect(service.aplicarDotePendiente(pendientes[1].id, {
            idDote: 501,
            idExtra: 0,
            extra: 'No aplica',
        })).toBeTrue();

        expect(service.PersonajeCreacion.Dotes.find((item) => item.Nombre === 'Ataque poderoso')?.Origen)
            .toBe('Dote adicional por nivel 3');
    });

    it('la progresion de dotes sigue funcionando por niveles de clase aunque haya DGs raciales', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 6;
        raza.Dgs_adicionales.Dotes_extra = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        service.registrarDotesPendientesPorRazaExtras('Humano');

        const claseConNivel3 = crearClaseBase({
            Id: 777,
            Nombre: 'Guerrero de prueba',
            Desglose_niveles: [
                ...(claseBase.Desglose_niveles ?? []),
                {
                    Nivel: 3,
                    Ataque_base: '+3',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+1', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([claseConNivel3]);

        service.aplicarSiguienteNivelClase(claseConNivel3);
        expect(service.registrarDotesPendientesPorProgresion('Guerrero nivel 1').length).toBe(0);
        service.aplicarSiguienteNivelClase(claseConNivel3);
        expect(service.registrarDotesPendientesPorProgresion('Guerrero nivel 2').length).toBe(0);
        service.aplicarSiguienteNivelClase(claseConNivel3);
        expect(service.registrarDotesPendientesPorProgresion('Guerrero nivel 3').length).toBe(1);
    });

    it('con DGs raciales altos concede dote de progresion al cruzar el siguiente multiplo de 3', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 8;
        raza.Dgs_adicionales.Dotes_extra = 3;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(service.registrarDotesPendientesPorRazaExtras('Azotamentes').length).toBe(3);
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.registrarDotesPendientesPorProgresion('Guerrero nivel 1').length).toBe(1);
    });

    it('los DG raciales ya alcanzados (4/8/12) no dan aumentos: ya están en la raza (MM, pág. 290)', () => {
        const casos = [
            { dgs: 4, esperado: 0 },
            { dgs: 8, esperado: 0 },
            { dgs: 12, esperado: 0 },
        ];

        casos.forEach(({ dgs, esperado }) => {
            const tipo = crearTipoBase();
            const raza = crearRazaBase(tipo);
            raza.Dgs_adicionales.Cantidad = dgs;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({
                Fuerza: 14,
                Destreza: 12,
                Constitucion: 13,
                Inteligencia: 10,
                Sabiduria: 11,
                Carisma: 9,
            });

            const creados = service.registrarAumentosPendientesPorProgresion('Prueba DGs');
            expect(creados.length).withContext(`DGs ${dgs}`).toBe(esperado);
            expect(service.getAumentosCaracteristicaPendientes().length).withContext(`DGs ${dgs}`).toBe(esperado);
        });
    });

    it('el ogro (4 DG raciales) no gana aumento al crearlo; con guerrero 4 (8 DG totales), uno', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Nombre = 'Ogro';
        raza.Dgs_adicionales.Cantidad = 4;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        // El guerrero de prueba, con su tabla hasta el 4.º nivel.
        const guerrero = crearClaseBase({
            Desglose_niveles: [1, 2, 3, 4].map((nivel) => ({ ...claseBase.Desglose_niveles[0], Nivel: nivel })),
        });
        expect(service.registrarAumentosPendientesPorProgresion('Inicio').length).toBe(0);
        [1, 2, 3].forEach((nivel) => {
            service.aplicarSiguienteNivelClase(guerrero);
            expect(service.registrarAumentosPendientesPorProgresion(`Guerrero nivel ${nivel}`).length)
                .withContext(`guerrero ${nivel} (${4 + nivel} DG)`).toBe(0);
        });
        service.aplicarSiguienteNivelClase(guerrero);
        expect(service.registrarAumentosPendientesPorProgresion('Guerrero nivel 4').length).toBe(1);
        expect(service.getAumentosCaracteristicaPendientes().length).toBe(1);
    });

    it('con 6 DG raciales, el aumento llega a los 8 DG totales (el minotauro bárbaro 2, MM pág. 291)', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 6;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.registrarAumentosPendientesPorProgresion('Bárbaro nivel 1').length).toBe(0);
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.registrarAumentosPendientesPorProgresion('Bárbaro nivel 2').length).toBe(1);
    });

    it('DGs raciales 2 y dos niveles de clase generan aumento al cruzar 4', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(service.registrarAumentosPendientesPorProgresion('Inicio').length).toBe(0);
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.registrarAumentosPendientesPorProgresion('Clase 1').length).toBe(0);
        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.registrarAumentosPendientesPorProgresion('Clase 2').length).toBe(1);
    });

    it('DGs de plantilla (multiplicador) cuentan para la progresion de aumentos', () => {
        const casos = [
            { dgsPlantilla: 3, esperado: 1 },
            { dgsPlantilla: 6, esperado: 2 },
        ];

        casos.forEach(({ dgsPlantilla, esperado }, index) => {
            const tipo = crearTipoBase();
            const raza = crearRazaBase(tipo);
            raza.Dgs_adicionales.Cantidad = 2;
            service.seleccionarRaza(raza);
            service.aplicarCaracteristicasGeneradas({
                Fuerza: 14,
                Destreza: 12,
                Constitucion: 13,
                Inteligencia: 10,
                Sabiduria: 11,
                Carisma: 9,
            });
            service.agregarPlantillaSeleccion({
                Id: 950 + index,
                Nombre: `Lic test ${index + 1}`,
                Licantronia_dg: {
                    Id_dado: 3,
                    Dado: 'D8',
                    Multiplicador: dgsPlantilla,
                    Suma: 99,
                },
            } as any);

            const creados = service.registrarAumentosPendientesPorProgresion('Plantillas');
            expect(creados.length).withContext(`DGs plantilla ${dgsPlantilla}`).toBe(esperado);
        });
    });

    it('NEP incluye DGs adicionales por multiplicador de plantillas', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Ajuste_nivel = 0;
        raza.Dgs_adicionales.Cantidad = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        service.agregarPlantillaSeleccion({
            Id: 981,
            Nombre: 'Lic de NEP',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 3, Suma: 4 },
        } as any);

        service.aplicarSiguienteNivelClase(claseBase);
        expect(service.PersonajeCreacion.NEP).toBe(6);
    });

    it('la suma de los DG del animal no da DG para la progresión ni PG por sí sola (los PG usan la Con de la forma animal)', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 2;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        service.agregarPlantillaSeleccion({
            Id: 982,
            Nombre: 'Lic de PGs',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 1, Suma: 15 },
        } as any);

        const creados = service.registrarAumentosPendientesPorProgresion('Plantillas');
        expect(creados.length).toBe(0);
        // `Pgs_lic` lo pone la elección de los PG: lo que da la Con de la forma animal a esos DG (MM 1, «Licántropo»).
        expect(service.PersonajeCreacion.Pgs_lic).toBe(0);
    });

    it('el ajuste de nivel racial y de plantillas no afecta la progresion de aumentos', () => {
        const tipo = crearTipoBase();
        const raza = crearRazaBase(tipo);
        raza.Dgs_adicionales.Cantidad = 0;
        raza.Ajuste_nivel = 3;
        service.seleccionarRaza(raza);
        service.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        (service.EstadoFlujo.plantillas as any).seleccionadas = [{ Ajuste_nivel: 10 }];

        service.aplicarSiguienteNivelClase(claseBase);
        const creados = service.registrarAumentosPendientesPorProgresion('Clase 1');
        expect(creados.length).toBe(0);
    });

    it('especial con Modificadores.Caracteristica = N genera aumento de valor N', () => {
        const creados = service.registrarAumentosPendientesPorEspeciales([{
            Especial: {
                Nombre: 'Caracteristica +3',
                Modificadores: { Caracteristica: 3 },
            },
            Nivel: 1,
            Id_extra: 0,
            Extra: '',
            Opcional: 0,
            Id_interno: 0,
            Id_especial_requerido: 0,
            Id_dote_requerida: 0,
        } as any], 'Especial de prueba');

        expect(creados.length).toBe(1);
        expect(creados[0].valor).toBe(3);
    });

    it('aplicarAumentosCaracteristica incrementa estadisticas y modificadores', () => {
        const creados = service.registrarAumentosPendientesPorEspeciales([
            {
                Especial: { Nombre: 'Caracteristica +2', Modificadores: { Caracteristica: 2 } },
                Nivel: 1,
                Id_extra: 0,
                Extra: '',
                Opcional: 0,
                Id_interno: 0,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            } as any,
            {
                Especial: { Nombre: 'Caracteristica +1', Modificadores: { Caracteristica: 1 } },
                Nivel: 1,
                Id_extra: 0,
                Extra: '',
                Opcional: 0,
                Id_interno: 0,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            } as any,
        ], 'Especiales');

        const aplicado = service.aplicarAumentosCaracteristica(
            creados.map((pendiente) => ({
                idPendiente: pendiente.id,
                caracteristica: 'Fuerza',
            }))
        );

        expect(aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Fuerza).toBe(17);
        expect(service.PersonajeCreacion.ModFuerza).toBe(3);
        expect(service.getAumentosCaracteristicaPendientes().length).toBe(0);
    });

    it('bloquea aumentos en caracteristicas perdidas', () => {
        service.PersonajeCreacion.Caracteristicas_perdidas = {
            ...service.PersonajeCreacion.Caracteristicas_perdidas,
            Constitucion: true,
        };
        service.PersonajeCreacion.Constitucion_perdida = true;

        const creados = service.registrarAumentosPendientesPorEspeciales([{
            Especial: { Nombre: 'Caracteristica +1', Modificadores: { Caracteristica: 1 } },
            Nivel: 1,
            Id_extra: 0,
            Extra: '',
            Opcional: 0,
            Id_interno: 0,
            Id_especial_requerido: 0,
            Id_dote_requerida: 0,
        } as any], 'Especiales');

        const aplicado = service.aplicarAumentosCaracteristica([{
            idPendiente: creados[0].id,
            caracteristica: 'Constitucion',
        }]);
        expect(aplicado).toBeFalse();
    });

    it('en nivel 1 marca habilidades de clase y añade idiomas fijos', () => {
        service.setCatalogoHabilidades([{
            Id_habilidad: 99,
            Nombre: 'Saber arcano',
            Id_caracteristica: 4,
            Caracteristica: 'Inteligencia',
            Descripcion: '',
            Soporta_extra: false,
            Entrenada: false,
            Extras: [],
        }]);
        const claseConHabilidades = crearClaseBase({
            Id: 50,
            Nombre: 'Mago',
            Habilidades: {
                Base: [{ Id_habilidad: 99, Habilidad: 'Saber arcano', Id_caracteristica: 4, Caracteristica: 'Inteligencia' }],
                Custom: [],
            },
            Idiomas: [{ Id: 1, Nombre: 'Dracónico', Descripcion: 'Idioma dracónico', Secreto: false, Oficial: true }],
        });
        service.setCatalogoClases([claseConHabilidades]);

        service.aplicarSiguienteNivelClase(claseConHabilidades);

        expect(service.PersonajeCreacion.Habilidades.find((h) => h.Id === 99)?.Clasea).toBeTrue();
        expect(service.PersonajeCreacion.Idiomas.some((i) => i.Nombre === 'Dracónico')).toBeTrue();
        expect(service.PersonajeCreacion.Idiomas.find((i) => i.Nombre === 'Dracónico')?.Origen).toBe('Mago nivel 1');
    });

    it('en nivel 1 marca habilidades custom de clase como Custom=true aunque el raw no lo indique', () => {
        service.setCatalogoHabilidades([]);
        service.setCatalogoHabilidadesCustom([{
            Id_habilidad: 199,
            Nombre: 'Saber prohibido',
            Id_caracteristica: 4,
            Caracteristica: 'Inteligencia',
            Descripcion: '',
            Soporta_extra: true,
            Entrenada: false,
            Extras: [{ Id_extra: 1, Extra: 'Abismo', Descripcion: '' }],
        }]);
        const claseConCustom = crearClaseBase({
            Id: 55,
            Nombre: 'Ocultista',
            Habilidades: {
                Base: [],
                Custom: [{ Id_habilidad: 199, Habilidad: 'Saber prohibido' }],
            },
        });
        service.setCatalogoClases([claseConCustom]);

        service.aplicarSiguienteNivelClase(claseConCustom);

        const habilidad = service.PersonajeCreacion.Habilidades.find((h) => h.Id === 199);
        expect(habilidad?.Clasea).toBeTrue();
        expect(habilidad?.Custom).toBeTrue();
        expect(habilidad?.Car).toBe('Inteligencia');
        expect(habilidad?.Soporta_extra).toBeTrue();
        expect((habilidad?.Extras ?? []).length).toBe(1);
    });

    it('añade por nivel solo dotes y especiales no opcionales', () => {
        const claseConExtras = crearClaseBase({
            Id: 60,
            Nombre: 'Pícaro',
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+2', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [
                        { Dote: { Id: 801, Nombre: 'Arma sutil', Descripcion: '', Beneficio: '', Manual: { Pagina: 1 } } as any, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                        { Dote: { Id: 802, Nombre: 'Opcional', Descripcion: '', Beneficio: '', Manual: { Pagina: 1 } } as any, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 1, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    ],
                    Especiales: [
                        { Especial: { Nombre: 'Ataque furtivo' }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                        { Especial: { Nombre: 'Especial opcional' }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 1, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    ],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+3', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [
                        { Dote: { Id: 803, Nombre: 'Evasión mejorada', Descripcion: '', Beneficio: '', Manual: { Pagina: 1 } } as any, Nivel: 2, Id_extra: -1, Extra: '', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    ],
                    Especiales: [
                        { Especial: { Nombre: 'Esquiva asombrosa' }, Nivel: 2, Id_extra: -1, Extra: '', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    ],
                },
            ],
        });
        service.setCatalogoClases([claseConExtras]);

        service.aplicarSiguienteNivelClase(claseConExtras);
        service.aplicarSiguienteNivelClase(claseConExtras);

        const nombresDotes = service.PersonajeCreacion.Dotes.map((d) => d.Nombre);
        const nombresEspeciales = service.PersonajeCreacion.Claseas.map((e) => e.Nombre);
        expect(nombresDotes).toContain('Arma sutil');
        expect(nombresDotes).toContain('Evasión mejorada');
        expect(nombresDotes).not.toContain('Opcional');
        expect(nombresEspeciales).toContain('Ataque furtivo');
        expect(nombresEspeciales).toContain('Esquiva asombrosa');
        expect(nombresEspeciales).not.toContain('Especial opcional');
    });

    it('aplica elecciones opcionales internas de clase cuando se seleccionan', () => {
        const claseOpcional = crearClaseBase({
            Id: 70,
            Nombre: 'Adepto',
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [
                        { Dote: { Id: 901, Nombre: 'Talento A', Descripcion: '', Beneficio: '', Manual: { Pagina: 1 } } as any, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 1, Id_interno: 101, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                        { Dote: { Id: 902, Nombre: 'Talento B', Descripcion: '', Beneficio: '', Manual: { Pagina: 1 } } as any, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 1, Id_interno: 102, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    ],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([claseOpcional]);

        const grupos = service.obtenerOpcionalesSiguienteNivelClase(claseOpcional);
        expect(grupos.length).toBe(1);
        expect(grupos[0].opciones.length).toBe(2);
        const claveTalentoB = grupos[0].opciones.find((opcion) => opcion.nombre === 'Talento B')?.clave;
        expect(claveTalentoB).toBeTruthy();

        const res = service.aplicarSiguienteNivelClase(claseOpcional, { 1: `${claveTalentoB}` });
        expect(res.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Dotes.some((d) => d.Nombre === 'Talento B')).toBeTrue();
        expect(service.PersonajeCreacion.Dotes.some((d) => d.Nombre === 'Talento A')).toBeFalse();
    });

    it('sesión de conjuros usa delta de Conjuros_conocidos_total al subir niveles de clase', () => {
        const claseConConjuros = crearClaseBase({
            Id: 80,
            Nombre: 'Hechicero',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Conocidos_nivel_a_nivel: false,
                Listado: [
                    { Id: 1001, Nombre: 'Luz', Nivel: 0, Espontaneo: true },
                    { Id: 1002, Nombre: 'Armadura de mago', Nivel: 1, Espontaneo: true },
                    { Id: 1003, Nombre: 'Proyectil mágico', Nivel: 1, Espontaneo: true },
                ],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0, 1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 1,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+3' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0, 1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 3,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([claseConConjuros]);
        service.setCatalogoConjuros([
            {
                Id: 1001,
                Nombre: 'Luz',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 80, Clase: 'Hechicero', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1002,
                Nombre: 'Armadura de mago',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 80, Clase: 'Hechicero', Nivel: 1, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1003,
                Nombre: 'Proyectil mágico',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 80, Clase: 'Hechicero', Nivel: 1, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(claseConConjuros);
        let sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].cupoPendiente.total).toBe(1);
        expect(service.puedeCerrarSesionConjuros()).toBeFalse();
        expect(service.seleccionarConjuroSesion(1001)).toBeTrue();
        expect(service.puedeCerrarSesionConjuros()).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Nombre)).toEqual(['Luz']);

        service.aplicarSiguienteNivelClase(claseConConjuros);
        sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].cupoPendiente.total).toBe(2);
        expect(service.seleccionarConjuroSesion(1002)).toBeTrue();
        expect(service.seleccionarConjuroSesion(1003)).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        const nombres = service.PersonajeCreacion.Conjuros.map((c) => c.Nombre);
        expect(nombres).toContain('Luz');
        expect(nombres).toContain('Armadura de mago');
        expect(nombres).toContain('Proyectil mágico');
        expect(service.PersonajeCreacion.Conjuros.length).toBe(3);
    });

    it('sesión de conjuros usa delta por nivel cuando la clase usa Conjuros_conocidos_nivel_a_nivel', () => {
        const clasePorNivel = crearClaseBase({
            Id: 81,
            Nombre: 'Mago',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
                Listado: [
                    { Id: 1101, Nombre: 'Detectar magia', Nivel: 0, Espontaneo: false },
                    { Id: 1102, Nombre: 'Mano de mago', Nivel: 0, Espontaneo: false },
                    { Id: 1103, Nombre: 'Escudo', Nivel: 1, Espontaneo: false },
                ],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: { 0: 2, 1: 0 },
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+3' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0, 1]),
                    Conjuros_conocidos_nivel_a_nivel: { 0: 2, 1: 1 },
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([clasePorNivel]);
        service.setCatalogoConjuros([
            {
                Id: 1101,
                Nombre: 'Detectar magia',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Adivinacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 81, Clase: 'Mago', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1102,
                Nombre: 'Mano de mago',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Transmutacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 81, Clase: 'Mago', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1103,
                Nombre: 'Escudo',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 81, Clase: 'Mago', Nivel: 1, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(clasePorNivel);
        let sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].cupoPendiente.porNivel[0]).toBe(2);
        expect(service.seleccionarConjuroSesion(1101)).toBeTrue();
        expect(service.seleccionarConjuroSesion(1102)).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Nombre)).toEqual(['Detectar magia', 'Mano de mago']);

        service.aplicarSiguienteNivelClase(clasePorNivel);
        sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].cupoPendiente.porNivel[1]).toBe(1);
        expect(service.seleccionarConjuroSesion(1103)).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Nombre)).toEqual(['Detectar magia', 'Mano de mago', 'Escudo']);
    });

    it('el incremento del 4.º nivel refresca la sesión de conjuros: un mago 3 con Int 11 que sube a 12 ya puede poner conjuros de nivel 2 en su libro (MJ págs. 58-59 y 10)', () => {
        const nivel = (numero: number, diarios: number[]) => ({
            Nivel: numero,
            Ataque_base: '+0',
            Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
            Reserva_psionica: 0,
            Reserva_esencia: 0,
            Aumentos_clase_lanzadora: [],
            Conjuros_diarios: crearConjurosDiariosMock(diarios),
            Conjuros_conocidos_nivel_a_nivel: {},
            Conjuros_conocidos_total: 0,
            Dotes: [],
            Especiales: [],
        });
        const conjuro = (id: number, nombre: string, nivelConjuro: number) => ({
            Id: id,
            Nombre: nombre,
            Arcano: true,
            Divino: false,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 82, Clase: 'Mago', Nivel: nivelConjuro, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any);
        const deNivel1 = [2101, 2102, 2103, 2104, 2105, 2106, 2107];
        const deNivel2 = [2201, 2202];
        const mago = crearClaseBase({
            Id: 82,
            Nombre: 'Mago',
            Mod_salv_conjuros: 'Inteligencia',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Libro: { Nivel_cero_completo: true, Iniciales: 3, Iniciales_suman_caracteristica: true, Por_nivel: 2 },
                Listado: [
                    ...deNivel1.map((id) => ({ Id: id, Nombre: `Nivel 1 ${id}`, Nivel: 1, Espontaneo: false })),
                    ...deNivel2.map((id) => ({ Id: id, Nombre: `Nivel 2 ${id}`, Nivel: 2, Espontaneo: false })),
                ],
            },
            Desglose_niveles: [nivel(1, [0, 1]), nivel(2, [0, 1]), nivel(3, [0, 1, 2]), nivel(4, [0, 1, 2])],
        });
        service.setCatalogoClases([mago]);
        service.setCatalogoConjuros([
            ...deNivel1.map((id) => conjuro(id, `Nivel 1 ${id}`, 1)),
            ...deNivel2.map((id) => conjuro(id, `Nivel 2 ${id}`, 2)),
        ]);
        expect(service.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 14, Constitucion: 12, Inteligencia: 11, Sabiduria: 10, Carisma: 8 })).toBeTrue();
        expect(service.PersonajeCreacion.Inteligencia).toBe(11);

        // Niveles 1 a 3: 3 iniciales y 2 por nivel, todos de nivel 1 (con Int 11 no puede lanzar los de nivel 2).
        const elegidos = [[2101, 2102, 2103], [2104, 2105], [2106, 2107]];
        elegidos.forEach((ids) => {
            service.aplicarSiguienteNivelClase(mago);
            expect(service.getConjurosSesionActual().entradas[0].elegiblesIds).not.toContain(2201);
            ids.forEach((id) => expect(service.seleccionarConjuroSesion(id)).toBeTrue());
            expect(service.cerrarSesionConjuros()).toBe('dotes');
        });

        // Nivel 4: la sesión se abre con Int 11 y llega el incremento (paso 4, antes que los conjuros del paso 8).
        service.aplicarSiguienteNivelClase(mago);
        expect(service.getConjurosSesionActual().entradas[0].elegiblesIds).not.toContain(2201);
        const pendientes = service.registrarAumentosPendientesPorProgresion('Mago nivel 4');
        expect(pendientes.length).toBe(1);
        expect(service.aplicarAumentosCaracteristica([{ idPendiente: pendientes[0].id, caracteristica: 'Inteligencia' }])).toBeTrue();
        expect(service.PersonajeCreacion.Inteligencia).toBe(12);

        const entrada = service.getConjurosSesionActual().entradas[0];
        expect(entrada.elegiblesIds).toEqual(jasmine.arrayContaining(deNivel2));
        expect(entrada.cupoPendiente.total).toBe(2);
        expect(service.seleccionarConjuroSesion(2201)).toBeTrue();
        expect(service.seleccionarConjuroSesion(2202)).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Id)).toEqual(jasmine.arrayContaining(deNivel2));
    });

    it('interpreta claves Nivel_X en Conjuros_conocidos_nivel_a_nivel', () => {
        const clasePorNivel = crearClaseBase({
            Id: 811,
            Nombre: 'Mago Clave Nivel',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
                Listado: [{ Id: 1111, Nombre: 'Detectar magia', Nivel: 0, Espontaneo: false }],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 1 } as any,
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([clasePorNivel]);
        service.setCatalogoConjuros([{
            Id: 1111,
            Nombre: 'Detectar magia',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Adivinacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 811, Clase: 'Mago Clave Nivel', Nivel: 0, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        const res = service.aplicarSiguienteNivelClase(clasePorNivel);
        expect(res.aplicado).toBeTrue();
        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].seleccionManual).toBeTrue();
        expect(sesion.entradas[0].cupoPendiente.porNivel[0]).toBe(1);
    });

    it('si usa conocidos nivel a nivel pero delta es 0, no marca autoadicion', () => {
        const claseSinDelta = crearClaseBase({
            Id: 812,
            Nombre: 'Mago sin delta',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
                Listado: [{ Id: 1112, Nombre: 'Luz', Nivel: 0, Espontaneo: false }],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 0 } as any,
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([claseSinDelta]);
        service.setCatalogoConjuros([{
            Id: 1112,
            Nombre: 'Luz',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 812, Clase: 'Mago sin delta', Nivel: 0, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        service.aplicarSiguienteNivelClase(claseSinDelta);
        const sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].seleccionManual).toBeFalse();
        expect(sesion.entradas[0].autoadicion).toBeFalse();
        expect(sesion.entradas[0].autoadicionadosIds.length).toBe(0);
    });

    it('autoadicion: si la clase no limita conocidos, añade todos los elegibles al cerrar sesión', () => {
        const claseAuto = crearClaseBase({
            Id: 82,
            Nombre: 'Invocador',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [
                    { Id: 1201, Nombre: 'Prestidigitación', Nivel: 0, Espontaneo: true },
                    { Id: 1202, Nombre: 'Escudo', Nivel: 1, Espontaneo: true },
                ],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0, 1]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseAuto]);
        service.setCatalogoConjuros([
            {
                Id: 1201,
                Nombre: 'Prestidigitación',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Universal' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 82, Clase: 'Invocador', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1202,
                Nombre: 'Escudo',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 82, Clase: 'Invocador', Nivel: 1, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(claseAuto);
        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].autoadicion).toBeTrue();
        expect(service.puedeCerrarSesionConjuros()).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.length).toBe(2);
    });

    it('sin elegibles: permite continuar sin bloquear la sesión', () => {
        const claseSinElegibles = crearClaseBase({
            Id: 83,
            Nombre: 'Conjurador vacío',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseSinElegibles]);
        service.setCatalogoConjuros([]);

        service.aplicarSiguienteNivelClase(claseSinElegibles);
        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].sinElegibles).toBeTrue();
        expect(service.puedeCerrarSesionConjuros()).toBeTrue();
        expect(service.cerrarSesionConjuros()).toBe('dotes');
    });

    it('no crea sesión de conjuros para clases sin flags canónicos de lanzador', () => {
        const claseSinFlags = crearClaseBase({
            Id: 830,
            Nombre: 'Pseudo lanzador',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: false,
                Conocidos_total: true,
                Listado: [{ Id: 1830, Nombre: 'Luz falsa', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseSinFlags]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(claseSinFlags);

        expect(res.aplicado).toBeTrue();
        expect(service.getConjurosSesionActual().activa).toBeFalse();
    });

    it('bardo nivel 1 entra en conjuros cuando Conjuros_diarios ya otorga acceso real a magia', () => {
        const diariosBardo = crearConjurosDiariosMock([0]);
        diariosBardo['Nivel_0'] = 2;
        const bardo = crearClaseBase({
            Id: 831,
            Nombre: 'Bardo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
                Listado: [
                    { Id: 1831, Nombre: 'Prestidigitación', Nivel: 0, Espontaneo: true },
                    { Id: 1832, Nombre: 'Luz', Nivel: 0, Espontaneo: true },
                    { Id: 1833, Nombre: 'Abrir/Cerrar', Nivel: 0, Espontaneo: true },
                    { Id: 1834, Nombre: 'Mano de mago', Nivel: 0, Espontaneo: true },
                ],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+2', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: diariosBardo,
                Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 4 } as any,
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([bardo]);
        service.setCatalogoConjuros([
            {
                Id: 1831,
                Nombre: 'Prestidigitación',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Universal' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 831, Clase: 'Bardo', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1832,
                Nombre: 'Luz',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 831, Clase: 'Bardo', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1833,
                Nombre: 'Abrir/Cerrar',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Transmutacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 831, Clase: 'Bardo', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1834,
                Nombre: 'Mano de mago',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 1, Nombre: 'Transmutacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 831, Clase: 'Bardo', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(bardo);
        const sesion = service.getConjurosSesionActual();

        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].seleccionManual).toBeTrue();
        expect(sesion.entradas[0].cupoPendiente.porNivel[0]).toBe(4);
        expect(sesion.entradas[0].elegiblesIds.length).toBe(4);
    });

    it('explorador previo a nivel 4 no crea sesión de conjuros si todos los diarios siguen a -1', () => {
        const explorador = crearClaseBase({
            Id: 832,
            Nombre: 'Explorador',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1835, Nombre: 'Hablar con los animales', Nivel: 1, Espontaneo: false }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+1',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([explorador]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(explorador);

        expect(res.aplicado).toBeTrue();
        expect(service.getConjurosSesionActual().activa).toBeFalse();
    });

    it('explorador crea sesión de conjuros al llegar al primer nivel con diarios >= 0', () => {
        const explorador = crearClaseBase({
            Id: 833,
            Nombre: 'Explorador progresivo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1836, Nombre: 'Hablar con los animales', Nivel: 1, Espontaneo: false }],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+2',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 3,
                    Ataque_base: '+3',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 4,
                    Ataque_base: '+4',
                    Salvaciones: { Fortaleza: '+4', Reflejos: '+4', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([explorador]);
        service.setCatalogoConjuros([{
            Id: 1836,
            Nombre: 'Hablar con los animales',
            Arcano: false,
            Divino: true,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Adivinacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 833, Clase: 'Explorador progresivo', Nivel: 1, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        service.aplicarSiguienteNivelClase(explorador);
        expect(service.getConjurosSesionActual().activa).toBeFalse();
        service.aplicarSiguienteNivelClase(explorador);
        expect(service.getConjurosSesionActual().activa).toBeFalse();
        service.aplicarSiguienteNivelClase(explorador);
        expect(service.getConjurosSesionActual().activa).toBeFalse();
        service.aplicarSiguienteNivelClase(explorador);

        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].tipoLanzamiento).toBe('divino');
        expect(sesion.entradas[0].nivelLanzadorPrevio).toBe(0);
        expect(sesion.entradas[0].nivelLanzadorActual).toBe(1);
    });

    it('explorador en el siguiente avance progresa nivel de lanzador de 1 a 2', () => {
        const explorador = crearClaseBase({
            Id: 834,
            Nombre: 'Explorador veterano',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1837, Nombre: 'Hablar con los animales', Nivel: 1, Espontaneo: false }],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+2',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 3,
                    Ataque_base: '+3',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 4,
                    Ataque_base: '+4',
                    Salvaciones: { Fortaleza: '+4', Reflejos: '+4', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 5,
                    Ataque_base: '+5',
                    Salvaciones: { Fortaleza: '+4', Reflejos: '+4', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([explorador]);
        service.setCatalogoConjuros([{
            Id: 1837,
            Nombre: 'Hablar con los animales',
            Arcano: false,
            Divino: true,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Adivinacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 834, Clase: 'Explorador veterano', Nivel: 1, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        service.aplicarSiguienteNivelClase(explorador);
        service.aplicarSiguienteNivelClase(explorador);
        service.aplicarSiguienteNivelClase(explorador);
        service.aplicarSiguienteNivelClase(explorador);
        expect(service.getConjurosSesionActual().entradas[0].nivelLanzadorActual).toBe(1);

        service.cerrarSesionConjuros();
        service.aplicarSiguienteNivelClase(explorador);

        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].nivelLanzadorPrevio).toBe(1);
        expect(sesion.entradas[0].nivelLanzadorActual).toBe(2);
    });

    it('resolverNivelLanzadorMaximoPorTipo usa el progreso real de lanzador para explorador nivel 4', () => {
        const explorador = crearClaseBase({
            Id: 835,
            Nombre: 'Explorador contexto',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+2',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+0' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 3,
                    Ataque_base: '+3',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+3', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 4,
                    Ataque_base: '+4',
                    Salvaciones: { Fortaleza: '+4', Reflejos: '+4', Voluntad: '+1' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([explorador]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Explorador contexto', Nivel: 4 } as any];

        expect((service as any).resolverNivelLanzadorMaximoPorTipo('divino')).toBe(1);
    });

    it('aplica aumento de clase lanzadora sobre clase previa', () => {
        const claseBaseLanzadora = crearClaseBase({
            Id: 84,
            Nombre: 'Mago base',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [
                    { Id: 1301, Nombre: 'Leer magia', Nivel: 0, Espontaneo: false },
                    { Id: 1302, Nombre: 'Escudo', Nivel: 1, Espontaneo: false },
                ],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 1,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+3' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock([0, 1]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 2,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        const clasePrestigio = crearClaseBase({
            Id: 85,
            Nombre: 'Teurgo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: false,
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [{ Id: 1, Nombre: 'Aumenta una clase lanzadora', Arcanos: true, Divinos: true, Psionicos: false }],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseBaseLanzadora, clasePrestigio]);
        service.setCatalogoConjuros([
            {
                Id: 1301,
                Nombre: 'Leer magia',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Universal' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 84, Clase: 'Mago base', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1302,
                Nombre: 'Escudo',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 84, Clase: 'Mago base', Nivel: 1, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(claseBaseLanzadora);
        service.seleccionarConjuroSesion(1301);
        service.cerrarSesionConjuros();

        const res = service.aplicarSiguienteNivelClase(clasePrestigio);
        expect(res.aplicado).toBeTrue();
        const sesion = service.getConjurosSesionActual();
        expect(sesion.activa).toBeTrue();
        expect(sesion.entradas[0].claseObjetivo.nombre).toBe('Mago base');
        expect(sesion.entradas[0].nivelLanzadorActual).toBe(2);
    });

    it('mago 10 con dos aumentos de archimago alcanza nivel de lanzador 12', () => {
        const mago = crearClaseBase({
            Id: 186,
            Nombre: 'Mago veterano',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
            },
            Desglose_niveles: Array.from({ length: 12 }, (_, index) => {
                const nivel = index + 1;
                return {
                    Nivel: nivel,
                    Ataque_base: `+${Math.floor(index / 2)}`,
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(nivel >= 2 ? [0, 1] : [0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: nivel,
                    Dotes: [],
                    Especiales: [],
                };
            }),
        });
        const archimago = crearClaseBase({
            Id: 187,
            Nombre: 'Archimago',
            Aumenta_clase_lanzadora: true,
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [{ Id: 2, Nombre: 'Aumenta clase lanzadora de conjuros arcanos', Arcanos: true, Divinos: false, Psionicos: false }],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+3' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [{ Id: 2, Nombre: 'Aumenta clase lanzadora de conjuros arcanos', Arcanos: true, Divinos: false, Psionicos: false }],
                    Conjuros_diarios: crearConjurosDiariosMock([0]),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([mago, archimago]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Mago veterano', Nivel: 10 } as any];

        const resNivel1 = service.aplicarSiguienteNivelClase(archimago);
        expect(resNivel1.aplicado).toBeTrue();
        service.cerrarSesionConjuros();

        const resNivel2 = service.aplicarSiguienteNivelClase(archimago);
        expect(resNivel2.aplicado).toBeTrue();

        expect((service as any).getNivelLanzadorEfectivoClase('Mago veterano')).toBe(12);
        expect(service.getProgresionLanzadorPersistible()).toEqual({
            selecciones: [
                {
                    idClaseAplicada: 187,
                    nivelClaseAplicado: 1,
                    indiceAumento: 1,
                    idClaseObjetivo: 186,
                },
                {
                    idClaseAplicada: 187,
                    nivelClaseAplicado: 2,
                    indiceAumento: 1,
                    idClaseObjetivo: 186,
                },
            ],
        });
        const sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].claseObjetivo.nombre).toBe('Mago veterano');
        expect(sesion.entradas[0].nivelLanzadorPrevio).toBe(11);
        expect(sesion.entradas[0].nivelLanzadorActual).toBe(12);
    });

    it('si hay varias clases lanzadoras previas, devuelve aumento de lanzador pendiente de selección', () => {
        const arcano = crearClaseBase({
            Id: 87,
            Nombre: 'Arcano',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [{ Id: 1501, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        const divino = crearClaseBase({
            Id: 88,
            Nombre: 'Divino',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Conocidos_total: true,
                Listado: [{ Id: 1502, Nombre: 'Oración menor', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        const prestige = crearClaseBase({
            Id: 89,
            Nombre: 'Teurgo dual',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [{ Id: 1, Nombre: 'Aumenta una clase lanzadora', Arcanos: true, Divinos: true, Psionicos: false }],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([arcano, divino, prestige]);
        service.setCatalogoConjuros([
            {
                Id: 1501,
                Nombre: 'Luz',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 87, Clase: 'Arcano', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1502,
                Nombre: 'Oración menor',
                Divino: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 88, Clase: 'Divino', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(arcano);
        service.seleccionarConjuroSesion(1501);
        service.cerrarSesionConjuros();
        service.aplicarSiguienteNivelClase(divino);
        service.seleccionarConjuroSesion(1502);
        service.cerrarSesionConjuros();

        const res = service.aplicarSiguienteNivelClase(prestige);
        expect(res.aplicado).toBeFalse();
        expect((res.aumentosClaseLanzadoraPendientes ?? []).length).toBe(1);
        expect((res.aumentosClaseLanzadoraPendientes?.[0]?.opciones ?? []).length).toBe(2);
    });

    it('no ofrece como objetivo de aumento una clase lanzadora que aún no empezó a lanzar', () => {
        const explorador = crearClaseBase({
            Id: 120,
            Nombre: 'Explorador sin magia',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Conocidos_total: true,
            },
            Desglose_niveles: [1, 2, 3, 4].map((nivel) => ({
                Nivel: nivel,
                Ataque_base: `+${nivel}`,
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(nivel >= 4 ? [0] : [-1]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: nivel >= 4 ? 1 : 0,
                Dotes: [],
                Especiales: [],
            })),
        });
        const prestigio = crearClaseBase({
            Id: 121,
            Nombre: 'Prestigio temprano',
            Aumenta_clase_lanzadora: true,
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [{ Id: 1, Nombre: 'Aumenta una clase lanzadora', Arcanos: true, Divinos: true, Psionicos: false }],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([explorador, prestigio]);
        service.PersonajeCreacion.desgloseClases = [{ Nombre: 'Explorador sin magia', Nivel: 3 } as any];

        const res = service.aplicarSiguienteNivelClase(prestigio);

        expect(res.aplicado).toBeTrue();
        expect(res.advertencias).toContain('No hay clases lanzadoras previas válidas para Aumenta una clase lanzadora.');
        expect(service.getProgresionLanzadorPersistible()).toBeNull();
        expect((service as any).getNivelLanzadorEfectivoClase('Explorador sin magia')).toBe(0);
    });

    it('arcano/divino válido: permite aplicar nivel cuando Conjuros_diarios está informado', () => {
        const claseArcana = crearClaseBase({
            Id: 890,
            Nombre: 'Arcano válido',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1591, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseArcana]);
        service.setCatalogoConjuros([{
            Id: 1591,
            Nombre: 'Luz',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 890, Clase: 'Arcano válido', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        const res = service.aplicarSiguienteNivelClase(claseArcana);
        expect(res.aplicado).toBeTrue();
    });

    it('arcano/divino inválido sin Conjuros_diarios: bloquea con error de integridad', () => {
        const claseArcanaInvalida = crearClaseBase({
            Id: 891,
            Nombre: 'Arcano sin diarios',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1592, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseArcanaInvalida]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(claseArcanaInvalida);
        expect(res.aplicado).toBeFalse();
        expect(`${res.razon ?? ''}`).toContain('sin Conjuros_diarios');
    });

    it('arcano/divino inválido con nivel psiónico informado: bloquea con error de integridad', () => {
        const claseArcanaInvalida = crearClaseBase({
            Id: 892,
            Nombre: 'Arcano con campo psiónico',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1593, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: 0,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseArcanaInvalida]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(claseArcanaInvalida);
        expect(res.aplicado).toBeFalse();
        expect(`${res.razon ?? ''}`).toContain('no debe informarse en lanzadores arcanos/divinos');
    });

    it('psiónico válido: usa nivel_max_poder_accesible_nivel_lanzadorPsionico sin Conjuros_diarios', () => {
        const clasePsionica = crearClaseBase({
            Id: 893,
            Nombre: 'Psiónico válido',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1594, Nombre: 'Rayo mental', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: 0,
                Reserva_psionica: 2,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([clasePsionica]);
        service.setCatalogoConjuros([{
            Id: 1594,
            Nombre: 'Rayo mental',
            Arcano: false,
            Divino: false,
            Psionico: true,
            Escuela: { Id: 1, Nombre: 'Psionica' } as any,
            Disciplina: { Id: 1, Nombre: 'Telepatia' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 893, Clase: 'Psiónico válido', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        const res = service.aplicarSiguienteNivelClase(clasePsionica);
        expect(res.aplicado).toBeTrue();
        const sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].tipoLanzamiento).toBe('psionico');
        expect(sesion.entradas[0].nivelMaxPoderAccesiblePsionico).toBe(0);
    });

    it('psiónico inválido sin nivel máximo de poder: bloquea con error de integridad', () => {
        const clasePsionicaInvalida = crearClaseBase({
            Id: 894,
            Nombre: 'Psiónico sin nivel máximo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1595, Nombre: 'Empuje', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 2,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([clasePsionicaInvalida]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(clasePsionicaInvalida);
        expect(res.aplicado).toBeFalse();
        expect(`${res.razon ?? ''}`).toContain('falta nivel_max_poder_accesible_nivel_lanzadorPsionico');
    });

    it('psiónico inválido con Conjuros_diarios informado: bloquea con error de integridad', () => {
        const clasePsionicaInvalida = crearClaseBase({
            Id: 895,
            Nombre: 'Psiónico con diarios',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 1596, Nombre: 'Empuje', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: 0,
                Reserva_psionica: 2,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([clasePsionicaInvalida]);
        service.setCatalogoConjuros([]);

        const res = service.aplicarSiguienteNivelClase(clasePsionicaInvalida);
        expect(res.aplicado).toBeFalse();
        expect(`${res.razon ?? ''}`).toContain('Conjuros_diarios no debe informarse en clases psiónicas');
    });

    it('autoadición psiónica usa solo niveles recién desbloqueados por nivel máximo de poder', () => {
        const clasePsionica = crearClaseBase({
            Id: 896,
            Nombre: 'Psiónico progresivo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [
                    { Id: 1597, Nombre: 'Toque mental', Nivel: 0, Espontaneo: true },
                    { Id: 1598, Nombre: 'Arremetida mental', Nivel: 1, Espontaneo: true },
                ],
            },
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: 0,
                    Reserva_psionica: 2,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: {},
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
                {
                    Nivel: 2,
                    Ataque_base: '+1',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+3' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: 1,
                    Reserva_psionica: 4,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: {},
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [],
                },
            ],
        });
        service.setCatalogoClases([clasePsionica]);
        service.setCatalogoConjuros([
            {
                Id: 1597,
                Nombre: 'Toque mental',
                Arcano: false,
                Divino: false,
                Psionico: true,
                Escuela: { Id: 1, Nombre: 'Psionica' } as any,
                Disciplina: { Id: 1, Nombre: 'Psicometabolismo' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 896, Clase: 'Psiónico progresivo', Nivel: 0, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1598,
                Nombre: 'Arremetida mental',
                Arcano: false,
                Divino: false,
                Psionico: true,
                Escuela: { Id: 1, Nombre: 'Psionica' } as any,
                Disciplina: { Id: 1, Nombre: 'Psicoquinesis' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 896, Clase: 'Psiónico progresivo', Nivel: 1, Espontaneo: true }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(clasePsionica);
        let sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].autoadicion).toBeTrue();
        expect(sesion.entradas[0].autoadicionadosIds).toEqual([1597]);
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Id)).toEqual([1597]);

        service.aplicarSiguienteNivelClase(clasePsionica);
        sesion = service.getConjurosSesionActual();
        expect(sesion.entradas[0].autoadicion).toBeTrue();
        expect(sesion.entradas[0].autoadicionadosIds).toEqual([1598]);
        expect(service.cerrarSesionConjuros()).toBe('dotes');
        expect(service.PersonajeCreacion.Conjuros.map((c) => c.Id)).toEqual([1597, 1598]);
    });

    [false, true].forEach((libre) => it(`filtros de conjuros aplican oficialidad, alineamiento y escuela; la disciplina del conjuro no lo excluye (MPE)${libre ? '; una deidad de alineamiento libre (Eberron) admite los opuestos' : ''}`, () => {
        service.setCatalogoDeidades([{
            Id: 829, Nombre: 'La Llama de plata', Alineamiento: { Id: 1, Id_basico: 1, Nombre: 'Legal bueno' }, Alineamiento_libre: libre,
            Arma: { Id: 0, Nombre: '' }, Dominios: [], Oficial: true,
        } as any]);
        service.PersonajeCreacion.Deidad = 'La Llama de plata';
        service.PersonajeCreacion.Oficial = true;
        service.PersonajeCreacion.Alineamiento = 'Legal bueno';
        service.PersonajeCreacion.Escuelas_prohibidas = [{ Nombre: 'Evocacion' }];
        service.PersonajeCreacion.Disciplina_prohibida = 'Telepatia';

        const claseFiltrada = crearClaseBase({
            Id: 86,
            Nombre: 'Teúrgo arcano',
            Alineamiento_deidad: true,
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true, // las escuelas prohibidas solo filtran la clase que se especializa (E3, 8j)
                Dependientes_alineamiento: true,
                Conocidos_total: true,
                Listado: [
                    { Id: 1401, Nombre: 'Valido', Nivel: 0, Espontaneo: false },
                    { Id: 1402, Nombre: 'No oficial', Nivel: 0, Espontaneo: false },
                    { Id: 1403, Nombre: 'Maligno', Nivel: 0, Espontaneo: false },
                    { Id: 1404, Nombre: 'Escuela prohibida', Nivel: 0, Espontaneo: false },
                    { Id: 1405, Nombre: 'Disciplina prohibida', Nivel: 0, Espontaneo: false },
                ],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseFiltrada]);
        service.setCatalogoConjuros([
            {
                Id: 1401,
                Nombre: 'Valido',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 1, Nombre: 'Metacreatividad' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 86, Clase: 'Teúrgo arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1402,
                Nombre: 'No oficial',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 1, Nombre: 'Metacreatividad' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 86, Clase: 'Teúrgo arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: false,
            } as any,
            {
                Id: 1403,
                Nombre: 'Maligno',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 1, Nombre: 'Metacreatividad' } as any,
                Descriptores: [{ Id: 1, Nombre: 'Maligno' }],
                Nivel_clase: [{ Id_clase: 86, Clase: 'Teúrgo arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1404,
                Nombre: 'Escuela prohibida',
                Arcano: true,
                Escuela: { Id: 2, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 1, Nombre: 'Metacreatividad' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 86, Clase: 'Teúrgo arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 1405,
                Nombre: 'Disciplina prohibida',
                Arcano: true,
                Escuela: { Id: 1, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 9, Nombre: 'Telepatia' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 86, Clase: 'Teúrgo arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.setCatalogoDescriptoresConjuros([{ Id: 1, Nombre: 'Maligno', Actitud: { Id: 5, Nombre: 'Maligno' } }]);
        service.aplicarSiguienteNivelClase(claseFiltrada);
        const disponibles = service.filtrarConjurosDisponibles();
        // El Manual de psiónica expandido no tiene disciplina prohibida: la disciplina del conjuro ya no lo quita.
        expect(disponibles.map((c) => c.Nombre)).toEqual(libre ? ['Disciplina prohibida', 'Maligno', 'Valido'] : ['Disciplina prohibida', 'Valido']);
    }));

    it('getEspecialidadMagicaPendiente solo dispara con flag, tipo válido y nivel 1', () => {
        const claseArcana = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        const claseSinFlag = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: false,
            },
        });
        const claseSinTipo = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: false,
                Psionicos: false,
                puede_elegir_especialidad: true,
            },
        });

        expect(service.getEspecialidadMagicaPendiente(claseArcana, 1)).toEqual({
            requiereArcano: true,
            requierePsionico: false,
            escuelaFija: null,
        });
        expect(service.getEspecialidadMagicaPendiente(claseArcana, 2)).toBeNull();
        expect(service.getEspecialidadMagicaPendiente(claseSinFlag, 1)).toBeNull();
        expect(service.getEspecialidadMagicaPendiente(claseSinTipo, 1)).toBeNull();
    });

    it('arcano permite no especializarse y limpia prohibidas', () => {
        const claseArcana = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        service.PersonajeCreacion.Escuela_especialista = { Nombre: 'Abjuracion', Calificativo: 'Abjurador' };
        service.PersonajeCreacion.Escuelas_prohibidas = [{ Nombre: 'Evocacion' }];

        const res = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: false,
                    escuelaEspecialistaId: null,
                    escuelasProhibidasIds: [],
                },
            },
            [],
            []
        );

        expect(res.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Escuela_especialista).toEqual({
            Nombre: 'Cualquiera',
            Calificativo: 'Cualquiera',
        });
        expect(service.PersonajeCreacion.Escuelas_prohibidas).toEqual([]);
    });

    it('arcano especializado valida escuela (>0), conteo de prohibidas y regla de Adivinación', () => {
        const claseArcana = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        const escuelasCatalogo = [
            { Id: -1, Nombre: 'Universal', Nombre_especial: '', Prohibible: false, Especializable: false, Prohibidas_al_especializarse: 0 },
            { Id: 0, Nombre: 'Placeholder', Nombre_especial: '', Prohibible: false, Especializable: false, Prohibidas_al_especializarse: 0 },
            { Id: 1, Nombre: 'Adivinacion', Nombre_especial: 'Adivino', Prohibible: false, Especializable: true, Prohibidas_al_especializarse: 1 },
            { Id: 2, Nombre: 'Abjuracion', Nombre_especial: 'Abjurador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 3, Nombre: 'Evocacion', Nombre_especial: 'Evocador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 4, Nombre: 'Nigromancia', Nombre_especial: 'Nigromante', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 9, Nombre: 'Universal', Nombre_especial: '', Prohibible: false, Especializable: false, Prohibidas_al_especializarse: 0 },
        ] as any;

        const invalida = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 0,
                    escuelasProhibidasIds: [3, 4],
                },
            },
            escuelasCatalogo,
            []
        );
        expect(invalida.aplicado).toBeFalse();

        const generalOk = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 2,
                    escuelasProhibidasIds: [3, 4],
                },
            },
            escuelasCatalogo,
            []
        );
        expect(generalOk.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Abjuracion');
        expect(service.PersonajeCreacion.Escuelas_prohibidas).toEqual([{ Nombre: 'Evocacion' }, { Nombre: 'Nigromancia' }]);

        const adivinacionNuncaProhibida = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 2,
                    escuelasProhibidasIds: [1, 3],
                },
            },
            escuelasCatalogo,
            []
        );
        expect(adivinacionNuncaProhibida.aplicado).toBeFalse();

        const adivinacionEspecialistaOk = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 1,
                    escuelasProhibidasIds: [2],
                },
            },
            escuelasCatalogo,
            []
        );
        expect(adivinacionEspecialistaOk.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Adivinacion');
        expect(service.PersonajeCreacion.Escuelas_prohibidas).toEqual([{ Nombre: 'Abjuracion' }]);

        // Universal no es una especialidad (MJ cap. 3): lo dice su dato.
        const universal = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            { arcana: { especializar: true, escuelaEspecialistaId: 9, escuelasProhibidasIds: [3, 4] } },
            escuelasCatalogo,
            []
        );
        expect(universal.aplicado).toBeFalse();
    });

    it('psiónico elige una disciplina y no prohíbe ninguna (Manual de psiónica expandido)', () => {
        const clasePsionica = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Psionicos: true,
                puede_elegir_especialidad: true,
            },
        });
        const disciplinasCatalogo = [
            { Id: 1, Nombre: 'Metacreatividad', Nombre_especial: 'Metacreador', Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 },
            { Id: 2, Nombre: 'Psicoquinesis', Nombre_especial: 'Psicoquineta', Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 },
        ] as any;

        const sinDisciplina = service.aplicarEspecialidadMagicaClase(
            clasePsionica,
            1,
            { psionica: { disciplinaEspecialistaId: null, disciplinaProhibidaId: null } },
            [],
            disciplinasCatalogo
        );
        expect(sinDisciplina.aplicado).toBeFalse();

        const valida = service.aplicarEspecialidadMagicaClase(
            clasePsionica,
            1,
            { psionica: { disciplinaEspecialistaId: 1, disciplinaProhibidaId: null } },
            [],
            disciplinasCatalogo
        );
        expect(valida.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Disciplina_especialista.Nombre).toBe('Metacreatividad');
        expect(service.PersonajeCreacion.Disciplina_prohibida).toBe('Ninguna');
    });

    it('mixto requiere completar bloque arcano y psiónico', () => {
        const claseMixta = crearClaseBase({
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Psionicos: true,
                puede_elegir_especialidad: true,
            },
        });
        const escuelasCatalogo = [
            { Id: 1, Nombre: 'Adivinacion', Nombre_especial: 'Adivino', Prohibible: false, Especializable: true, Prohibidas_al_especializarse: 1 },
            { Id: 2, Nombre: 'Abjuracion', Nombre_especial: 'Abjurador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 3, Nombre: 'Evocacion', Nombre_especial: 'Evocador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 4, Nombre: 'Nigromancia', Nombre_especial: 'Nigromante', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
        ] as any;
        const disciplinasCatalogo = [
            { Id: 1, Nombre: 'Metacreatividad', Nombre_especial: 'Metacreador', Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 },
            { Id: 2, Nombre: 'Psicoquinesis', Nombre_especial: 'Psicoquineta', Subdisciplinas: [], Especializable: true, Prohibidas_al_especializarse: 0 },
        ] as any;

        const incompleta = service.aplicarEspecialidadMagicaClase(
            claseMixta,
            1,
            {
                arcana: {
                    especializar: false,
                    escuelaEspecialistaId: null,
                    escuelasProhibidasIds: [],
                },
            },
            escuelasCatalogo,
            disciplinasCatalogo
        );
        expect(incompleta.aplicado).toBeFalse();

        const completa = service.aplicarEspecialidadMagicaClase(
            claseMixta,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 2,
                    escuelasProhibidasIds: [3, 4],
                },
                psionica: {
                    disciplinaEspecialistaId: 1,
                    disciplinaProhibidaId: 2,
                },
            },
            escuelasCatalogo,
            disciplinasCatalogo
        );
        expect(completa.aplicado).toBeTrue();
    });

    it('refrescarSesionConjurosPorEspecialidad recalcula elegibles con prohibidas nuevas', () => {
        const claseArcana = crearClaseBase({
            Id: 920,
            Nombre: 'Especialista arcano',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                puede_elegir_especialidad: true,
                Listado: [
                    { Id: 5001, Nombre: 'Escudo', Nivel: 0, Espontaneo: false },
                    { Id: 5002, Nombre: 'Proyectil mágico', Nivel: 0, Espontaneo: false },
                ],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseArcana]);
        service.setCatalogoConjuros([
            {
                Id: 5001,
                Nombre: 'Escudo',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 2, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 920, Clase: 'Especialista arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 5002,
                Nombre: 'Proyectil mágico',
                Arcano: true,
                Divino: false,
                Psionico: false,
                Escuela: { Id: 3, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 920, Clase: 'Especialista arcano', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        const aplicadoNivel = service.aplicarSiguienteNivelClase(claseArcana);
        expect(aplicadoNivel.aplicado).toBeTrue();
        expect(service.getConjurosSesionActual().activa).toBeTrue();
        expect(service.filtrarConjurosDisponibles().map((c) => c.Nombre).sort()).toEqual(['Escudo', 'Proyectil mágico']);

        const escuelasCatalogo = [
            { Id: 1, Nombre: 'Adivinacion', Nombre_especial: 'Adivino', Prohibible: false, Especializable: true, Prohibidas_al_especializarse: 1 },
            { Id: 2, Nombre: 'Abjuracion', Nombre_especial: 'Abjurador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 3, Nombre: 'Evocacion', Nombre_especial: 'Evocador', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
            { Id: 4, Nombre: 'Nigromancia', Nombre_especial: 'Nigromante', Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2 },
        ] as any;

        const aplicadoEspecialidad = service.aplicarEspecialidadMagicaClase(
            claseArcana,
            1,
            {
                arcana: {
                    especializar: true,
                    escuelaEspecialistaId: 2,
                    escuelasProhibidasIds: [3, 4],
                },
            },
            escuelasCatalogo,
            []
        );
        expect(aplicadoEspecialidad.aplicado).toBeTrue();

        service.refrescarSesionConjurosPorEspecialidad();
        expect(service.filtrarConjurosDisponibles().map((c) => c.Nombre)).toEqual(['Escudo']);
    });

    it('filtro de conjuros interpreta Escuelas_prohibidas como string[]', () => {
        service.PersonajeCreacion.Escuelas_prohibidas = ['Evocacion'];

        const claseArcana = crearClaseBase({
            Id: 921,
            Nombre: 'Filtrado por string',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
                Conocidos_total: true,
                Listado: [
                    { Id: 5011, Nombre: 'Armadura de mago', Nivel: 0, Espontaneo: false },
                    { Id: 5012, Nombre: 'Manos ardientes', Nivel: 0, Espontaneo: false },
                ],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        service.setCatalogoClases([claseArcana]);
        service.setCatalogoConjuros([
            {
                Id: 5011,
                Nombre: 'Armadura de mago',
                Arcano: true,
                Escuela: { Id: 2, Nombre: 'Abjuracion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 921, Clase: 'Filtrado por string', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
            {
                Id: 5012,
                Nombre: 'Manos ardientes',
                Arcano: true,
                Escuela: { Id: 3, Nombre: 'Evocacion' } as any,
                Disciplina: { Id: 0, Nombre: '' } as any,
                Descriptores: [],
                Nivel_clase: [{ Id_clase: 921, Clase: 'Filtrado por string', Nivel: 0, Espontaneo: false }],
                Nivel_dominio: [],
                Nivel_disciplinas: [],
                Oficial: true,
            } as any,
        ]);

        service.aplicarSiguienteNivelClase(claseArcana);
        expect(service.filtrarConjurosDisponibles().map((c) => c.Nombre)).toEqual(['Armadura de mago']);
    });

    it('solicita y aplica dominios al subir primer nivel de clase con dominio', () => {
        const claseConDominio = crearClaseBase({
            Id: 90,
            Nombre: 'Clérigo',
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Divinos: true,
                Dominio: true,
                Dominio_cantidad: 1,
            },
        });
        service.setCatalogoClases([claseConDominio]);

        const pendiente = service.obtenerDominiosPendientesSiguienteNivelClase(claseConDominio);
        expect(pendiente).toBeTruthy();
        expect(pendiente?.cantidad).toBe(1);
        expect((pendiente?.opciones ?? []).some((op) => op.nombre === 'Guerra')).toBeTrue();

        const res = service.aplicarSiguienteNivelClase(claseConDominio, null, [2]);
        expect(res.aplicado).toBeTrue();
        expect(service.PersonajeCreacion.Dominios.some((dom) => dom.Nombre === 'Guerra')).toBeTrue();
    });

    it('evalúa prerrequisito de dominio en elegibilidad de clase', () => {
        const claseConPrereqDominio = crearClaseBase({
            Id: 91,
            Nombre: 'Sacerdote de guerra',
            Prerrequisitos_flags: {
                dominio: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                dominio: [{ Id_dominio: 2, opcional: 0 }],
            },
        });
        service.setCatalogoClases([claseConPrereqDominio]);

        const antes = service.evaluarClaseParaSeleccion(claseConPrereqDominio);
        expect(antes.estado).toBe('blocked_failed');

        service.PersonajeCreacion.Dominios.push({ Nombre: 'Guerra' });
        const despues = service.evaluarClaseParaSeleccion(claseConPrereqDominio);
        expect(despues.estado).toBe('eligible');
    });

    it('los dominios de una clase de prestigio amplían la lista de la clase que aumenta (tanda 8c, H2)', () => {
        const paladin = crearClaseBase({ Id: 95, Nombre: 'Paladín', Conjuros: { ...crearClaseBase().Conjuros, Divinos: true } });
        const emisario = crearClaseBase({
            Id: 96, Nombre: 'Emisario divino',
            Conjuros: { ...crearClaseBase().Conjuros, Dominio_cantidad: 1 },
        });
        service.setCatalogoClases([paladin, emisario]);
        // Sin aumentar al paladín, nada.
        expect(service.dominiosQueAmplianLaListaDe(paladin).size).toBe(0);
        (service as any).progresionLanzadorSelecciones = [{ idClaseAplicada: 96, nivelClaseAplicado: 1, idClaseObjetivo: 95 }];
        service.PersonajeCreacion.Orden_niveles = [
            { idClase: 95, nivelClase: 1, elecciones: [] },
            { idClase: 96, nivelClase: 1, elecciones: [{ tipo: 'dominio', idElemento: 2, origen: 'Emisario divino' }] },
        ] as any;
        expect([...service.dominiosQueAmplianLaListaDe(paladin)]).toEqual(['guerra']);
        // Al emisario mismo no le amplía nada (no se aumenta a sí mismo), ni a una clase que nadie aumenta.
        expect(service.dominiosQueAmplianLaListaDe(emisario).size).toBe(0);
        expect(service.dominiosQueAmplianLaListaDe(null).size).toBe(0);
    });
});

describe('NuevoPersonajeService (familiar)', () => {
    function crearEspecialNivel(idEspecial: number, nombre: string, mascota: ClaseEspecialMascota | null = null) {
        return {
            Especial: { Id: idEspecial, Nombre: nombre, ...BANDERAS_ESPECIAL_MASCOTA[nombre] },
            Nivel: 1,
            Id_extra: -1,
            Extra: '',
            Opcional: 0,
            Id_interno: idEspecial,
            Id_especial_requerido: 0,
            Id_dote_requerida: 0,
            Mascota: mascota,
        };
    }

    function crearFamiliarSeleccionable(idFamiliar: number, nombre = 'Cuervo'): any {
        return {
            Id: idFamiliar + 500,
            Id_familiar: idFamiliar,
            Nombre: nombre,
            Plantilla: { Id: 1, Nombre: 'Basica' },
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 20 },
            Niveles_clase: [],
            Alineamientos_requeridos: { Familiar: [], Companero: [] },
            Oficial: true,
        };
    }

    function crearCompaneroSeleccionable(idCompanero: number, nombre = 'Lobo'): any {
        return {
            Id: idCompanero + 700,
            Id_companero: idCompanero,
            Nombre: nombre,
            Plantilla: { Id: 0, Nombre: '' },
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 20 },
            Niveles_clase: [{ Clase: { Id: 5, Nombre: 'Druida' }, Nivel: 1, Ajuste: 0, Plantilla: { Id: 0, Nombre: '' }, Preferencia_legal: { Id: 0, Nombre: '' }, Preferencia_moral: { Id: 0, Nombre: '' }, Dote: { Id: 0, Nombre: '' } }],
            Alineamientos_requeridos: { Familiar: [], Companero: [] },
            Oficial: true,
            Caracteristicas: {
                Fuerza: 12,
                Destreza: 14,
                Constitucion: 10,
                Inteligencia: 2,
                Sabiduria: 10,
                Carisma: 6,
            },
            Defensa: {
                Ca: 14,
                Toque: 12,
                Desprevenido: 12,
                Armadura_natural: 2,
                Reduccion_dano: '',
                Resistencia_conjuros: '',
                Resistencia_elemental: '',
            },
            Dotes: [],
            Especiales: [],
        };
    }

    it('getEstadoCuposFamiliar calcula fuentes, cupos y el nivel del amo', () => {
        const svc = new NuevoPersonajeService();
        const claseMago = crearClaseBase({
            Id: 10,
            Nombre: 'Mago',
            Desglose_niveles: [
                {
                    Nivel: 1,
                    Ataque_base: '+0',
                    Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                    Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                    Reserva_psionica: 0,
                    Reserva_esencia: 0,
                    Aumentos_clase_lanzadora: [],
                    Conjuros_diarios: crearConjurosDiariosMock(),
                    Conjuros_conocidos_nivel_a_nivel: {},
                    Conjuros_conocidos_total: 0,
                    Dotes: [],
                    Especiales: [crearEspecialNivel(47, 'Convocar a un familiar')],
                },
            ],
        });
        const claseGuerrero = crearClaseBase({ Id: 11, Nombre: 'Guerrero' });

        svc.setCatalogoClases([claseMago, claseGuerrero]);
        svc.PersonajeCreacion.desgloseClases = [
            { Nombre: 'Mago', Nivel: 5 } as any,
            { Nombre: 'Guerrero', Nivel: 3 } as any,
        ];
        svc.PersonajeCreacion.Familiares = [crearFamiliarSeleccionable(900)];

        const estado = svc.getEstadoCuposFamiliar();
        expect(estado.fuentesClaseIds).toEqual([10]);
        expect(estado.fuentesTotales).toBe(1);
        expect(estado.cuposConsumidos).toBe(1);
        expect(estado.cuposDisponibles).toBe(0);
        expect(estado.nivelEfectivo).toBe(5);
    });

    it('tieneCompaneroPendienteSinSelector depende de cupos reales', () => {
        const svc = new NuevoPersonajeService();
        const claseDruida = crearClaseBase({
            Id: 5,
            Nombre: 'Druida',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [crearEspecialNivel(29, 'Compañero animal')],
            }],
        });
        svc.setCatalogoClases([claseDruida]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 1 } as any];
        svc.PersonajeCreacion.Companeros = [];

        expect(svc.tieneCompaneroPendienteSinSelector()).toBeTrue();

        svc.PersonajeCreacion.Companeros = [crearCompaneroSeleccionable(1, 'Lobo')];
        expect(svc.tieneCompaneroPendienteSinSelector()).toBeFalse();
    });

    it('getEstadoCuposCompanero calcula fuentes, cupos y nivel efectivo con el Mascota de cada clase', () => {
        const svc = new NuevoPersonajeService();
        const druida = crearClaseBase({
            Id: 5,
            Nombre: 'Druida',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [crearEspecialNivel(29, 'Compañero animal')],
            }],
        });
        const ranger = crearClaseBase({
            Id: 6,
            Nombre: 'Ranger',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+1',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [crearEspecialNivel(29, 'Compañero animal', { Divisor: 2, Ajuste: 0, Lista: { Id: 5, Nombre: 'Druida' }, Solo_lista_propia: false })],
            }],
        });
        svc.setCatalogoClases([druida, ranger]);
        svc.PersonajeCreacion.desgloseClases = [
            { Nombre: 'Druida', Nivel: 4 } as any,
            { Nombre: 'Ranger', Nivel: 5 } as any,
        ];

        const estado = svc.getEstadoCuposCompanero();
        expect(estado.fuentesClaseIds.sort((a, b) => a - b)).toEqual([5, 6]);
        expect(estado.fuentesTotales).toBe(2);
        // Druida y explorador dan un solo compañero, con sus niveles sumados (MJ, cap. 3).
        expect(estado.cuposDisponibles).toBe(1);
        expect(estado.nivelEfectivo).toBe(6); // 4 + floor(5/2), por el `Divisor` 2 de su tabla
        expect(estado.listasIds).toEqual([5]);
    });

    it('registrarCompaneroSeleccionado aplica beneficios y no deja un segundo compañero', () => {
        const svc = new NuevoPersonajeService();
        const druida = crearClaseBase({
            Id: 5,
            Nombre: 'Druida',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [crearEspecialNivel(29, 'Compañero animal')],
            }],
        });
        const bestiario = crearClaseBase({
            Id: 30,
            Nombre: 'Bestiario',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [crearEspecialNivel(29, 'Compañero animal')],
            }],
        });
        svc.setCatalogoClases([druida, bestiario]);
        svc.PersonajeCreacion.desgloseClases = [
            { Nombre: 'Druida', Nivel: 15 } as any,
            { Nombre: 'Bestiario', Nivel: 1 } as any,
        ];
        svc.setCatalogoDotes([DOTE_ATAQUE_MULTIPLE]);
        svc.setProgresionCompanero(leerCompaneroProgresion(PROGRESION_API));

        const primero = svc.registrarCompaneroSeleccionado(crearCompaneroSeleccionable(100, 'Lobo'), 'Compañero de Aldric');
        const segundo = svc.registrarCompaneroSeleccionado(crearCompaneroSeleccionable(100, 'Lobo'));

        // Druida 15 / bestiario 1 = druida 16: Evasión, Devoción y Evasión mejorada; sin armas naturales, el segundo ataque en
        // vez de Ataque múltiple; y lo del amo.
        expect(primero.registrado).toBeTrue();
        expect(primero.nivelTabla).toBe(16);
        expect(primero.dotesAgregadasIds).toEqual([]);
        expect(primero.especialesAgregadosIds).toEqual(jasmine.arrayWithExactContents([157, 158, 43, 159, SEGUNDO_ATAQUE_NATURAL, 57]));
        expect(primero.bonosAplicados.Dg_adicionales).toBe(10);
        expect(primero.bonosAplicados.Trucos_adicionales).toBe(6);
        expect(svc.PersonajeCreacion.Companeros.length).toBe(1);
        expect(svc.PersonajeCreacion.Companeros[0].Nombre).toBe('Compañero de Aldric');
        expect(segundo.registrado).toBeFalse();
        // Druida y bestiario dan un solo compañero: el segundo ya no tiene cupo.
        expect((segundo.razon ?? '').toLowerCase()).toContain('cupos');
    });
});

describe('NuevoPersonajeService (el compañero animal, de los datos)', () => {
    const PROGRESION = leerCompaneroProgresion(PROGRESION_API);
    const CATALOGO = construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_COMPANERO);
    const companero = (idMonstruo: number, idPlantilla = 0) => JSON.parse(JSON.stringify(
        CATALOGO.find((c) => claveCompanero(c) === `${idMonstruo}:${idPlantilla}`)));

    function motor(clases: Array<[string, number]>, partial: Record<string, any> = {}): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases(CLASES_CON_COMPANERO);
        svc.setCatalogoDotes([DOTE_ATAQUE_MULTIPLE]);
        svc.setProgresionCompanero(PROGRESION);
        Object.assign(svc.PersonajeCreacion, { desgloseClases: clases.map(([Nombre, Nivel]) => ({ Nombre, Nivel })), ...partial });
        return svc;
    }

    function guardado(svc: NuevoPersonajeService) {
        return svc.companeroParaGuardar()!;
    }

    it('Faren, druida 6 con el bisonte (−3): los valores de druida 3, con Evasión y sin Devoción (F2)', () => {
        const svc = motor([['Druida', 6], ['Monje', 4]]);
        const r = svc.registrarCompaneroSeleccionado(companero(BISONTE), 'Faren');
        expect(r.registrado).toBeTrue();
        expect(r.nivelTabla).toBe(3);
        const dto = guardado(svc);
        expect([dto.dgAdi, dto.trucosAdi, dto.fuerza, dto.destreza, dto.armaduraNatural]).toEqual([2, 2, 23, 11, 6]);
        expect(dto.idPlantilla).toBe(0);
        expect(dto.especiales.map((e) => e.idEspecial)).toContain(EVASION);
        expect(dto.especiales.map((e) => e.idEspecial)).not.toContain(DEVOCION);
        // Lo del amo va al personaje, con el extra de su vínculo.
        expect(svc.PersonajeCreacion.Claseas.filter((e) => e.Extra === 'Compañero animal').map((e) => e.Id)).toEqual([COMPARTIR_CONJUROS, VINCULO]);
    });

    it('la araña de Compañero sabandija, a druida 3: los valores de druida 3 (+2 DG, Fue y Des +1, armadura natural +2) y Evasión (F13)', () => {
        const arana = JSON.parse(JSON.stringify(construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_SABANDIJA)
            .find((c) => claveCompanero(c) === `${ARANA_PEQUENA}:0`)));
        const conLaDote = { DotesContextuales: [{ Dote: { Id: COMPANERO_SABANDIJA, Nombre: 'Compañero sabandija' }, Contexto: { Entidad: 'personaje', Id_extra: 0, Extra: '', Origen: 'Dote' } }] };
        const svc = motor([['Druida', 3]], conLaDote);
        const r = svc.registrarCompaneroSeleccionado(arana, 'Tejedora');
        expect(r.registrado).toBeTrue();
        expect(r.nivelTabla).toBe(3);
        const dto = guardado(svc);
        expect([dto.dgAdi, dto.trucosAdi, dto.fuerza, dto.destreza, dto.armaduraNatural]).toEqual([2, 2, 8, 18, 3]);
        expect(dto.especiales.map((e) => e.idEspecial)).toContain(EVASION);
        // Sin la dote, no.
        expect(motor([['Druida', 3]]).registrarCompaneroSeleccionado(arana).razon)
            .toBe('Hace falta la dote «Compañero araña» o «Compañero sabandija» para tenerlo como compañero animal.');
    });

    it('druida 4 / explorador 4 (nivel efectivo 6): Devoción y los valores de druida 6', () => {
        const svc = motor([['Druida', 4], ['Explorador', 4]]);
        expect(svc.getEstadoCuposCompanero().nivelEfectivo).toBe(6);
        expect(svc.registrarCompaneroSeleccionado(companero(LOBO)).registrado).toBeTrue();
        const dto = guardado(svc);
        expect([dto.dgAdi, dto.trucosAdi, dto.fuerza, dto.destreza, dto.armaduraNatural]).toEqual([4, 3, 15, 17, 6]);
        expect(dto.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([EVASION, DEVOCION]));
    });

    it('el explorador 8 elige el bisonte de la lista del druida: druida 4 con −3, la tabla de druida 1 (F1)', () => {
        const svc = motor([['Explorador', 8]]);
        const r = svc.registrarCompaneroSeleccionado(companero(BISONTE));
        expect(r.registrado).toBeTrue();
        expect(r.nivelTabla).toBe(1);
        const dto = guardado(svc);
        expect([dto.dgAdi, dto.trucosAdi, dto.fuerza, dto.destreza, dto.armaduraNatural]).toEqual([0, 1, 22, 10, 4]);
        expect(dto.especiales.map((e) => e.idEspecial)).not.toContain(EVASION);
    });

    it('druida 5 / señor de las bestias 2 es druida 10 (El aventurero completo, pág. 78)', () => {
        const svc = motor([['Druida', 5], ['Señor de las bestias', 2]]);
        const r = svc.registrarCompaneroSeleccionado(companero(TEJON));
        expect(r.nivelTabla).toBe(10);
        // El tejón (mordisco y dos garras) cumple Ataque múltiple: la gana como dote adicional.
        expect(r.dotesAgregadasIds).toEqual([ATAQUE_MULTIPLE]);
        expect(guardado(svc).dotes).toEqual([{ idDote: ATAQUE_MULTIPLE, idExtra: 0 }]);
        expect(guardado(svc).especiales.map((e) => e.idEspecial)).not.toContain(SEGUNDO_ATAQUE_NATURAL);
    });

    it('el lobo de druida 9 gana el segundo mordisco y no la dote (F4)', () => {
        const svc = motor([['Druida', 9]]);
        expect(svc.registrarCompaneroSeleccionado(companero(LOBO)).registrado).toBeTrue();
        const dto = guardado(svc);
        expect(dto.dotes).toEqual([]);
        expect(dto.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([EVASION, DEVOCION, SEGUNDO_ATAQUE_NATURAL]));
        expect([dto.dgAdi, dto.fuerza]).toEqual([6, 16]);
    });

    it('Evasión a 3, y no antes (F3)', () => {
        const a2 = motor([['Druida', 2]]);
        a2.registrarCompaneroSeleccionado(companero(LOBO));
        expect(guardado(a2).especiales.map((e) => e.idEspecial)).not.toContain(EVASION);
        const a3 = motor([['Druida', 3]]);
        a3.registrarCompaneroSeleccionado(companero(LOBO));
        expect(guardado(a3).especiales.map((e) => e.idEspecial)).toContain(EVASION);
    });

    it('el animal celestial a druida 2 con Compañero elevado: la plantilla Celestial y −1 (F12)', () => {
        const sinDote = motor([['Druida', 2]]);
        const r = sinDote.registrarCompaneroSeleccionado(companero(LOBO, CELESTIAL));
        expect(r.registrado).toBeFalse();
        expect(r.razon).toContain('Compañero elevado');
        const svc = motor([['Druida', 2]], { DotesContextuales: [{ Dote: { Id: COMPANERO_ELEVADO, Nombre: 'Compañero elevado' }, Contexto: {} }] });
        const conDote = svc.registrarCompaneroSeleccionado(companero(LOBO, CELESTIAL));
        expect(conDote.registrado).toBeTrue();
        expect(conDote.nivelTabla).toBe(1);
        expect(guardado(svc).idPlantilla).toBe(CELESTIAL);
        expect(guardado(svc).dgAdi).toBe(0);
    });

    it('el pirata que elige Pelea sucia no tiene compañero (F11)', () => {
        const svc = motor([['Pirata', 4]], { Claseas: [{ Id: PELEA_SUCIA, Nombre: 'Pelea sucia', Extra: '' }] });
        expect(svc.tieneCompaneroPendienteSinSelector()).toBeFalse();
        expect(svc.registrarCompaneroSeleccionado(companero(LOBO)).registrado).toBeFalse();
    });

    it('sin la tabla del compañero no lo registra (la API no lo aceptaría)', () => {
        const svc = motor([['Druida', 3]]);
        svc.setProgresionCompanero(null);
        expect(svc.registrarCompaneroSeleccionado(companero(LOBO)).razon).toContain('tabla del compañero');
    });

    it('al subir de nivel el druida pone al día su compañero: la fila de su nivel y las aptitudes que tocan', () => {
        const svc = motor([['Druida', 2]]);
        svc.registrarCompaneroSeleccionado(companero(LOBO));
        expect(guardado(svc).dgAdi).toBe(0);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 3 }] as any;
        (svc as any).actualizarMascotasPorNivel();
        let dto = guardado(svc);
        expect([dto.dgAdi, dto.trucosAdi, dto.fuerza, dto.destreza, dto.armaduraNatural]).toEqual([2, 2, 14, 16, 4]);
        expect(dto.especiales.map((e) => e.idEspecial)).toContain(EVASION);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Druida', Nivel: 9 }] as any;
        (svc as any).actualizarMascotasPorNivel();
        dto = guardado(svc);
        expect([dto.dgAdi, dto.fuerza, dto.armaduraNatural]).toEqual([6, 16, 8]);
        expect(dto.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([DEVOCION, SEGUNDO_ATAQUE_NATURAL]));
    });

    it('quitarMascota("companero") quita el compañero y lo que el amo llevaba por él', () => {
        const svc = motor([['Druida', 3]]);
        svc.registrarCompaneroSeleccionado(companero(LOBO));
        svc.quitarMascota('companero');
        expect(svc.PersonajeCreacion.Companeros).toEqual([]);
        expect(svc.PersonajeCreacion.Claseas.some((e) => e.Extra === 'Compañero animal')).toBeFalse();
        expect(svc.tieneCompaneroPendienteSinSelector()).toBeTrue();
    });
});

describe('NuevoPersonajeService (habilidades flujo)', () => {
    function crearRazaConDgs(partial?: Partial<Raza>): Raza {
        return {
            Id: 1,
            Nombre: 'Raza base',
            Ajuste_nivel: 0,
            Manual: 'Manual',
            Clase_predilecta: '',
            Modificadores: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Alineamiento: {
                Id: 0,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'No aplica' },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
                Descripcion: '',
            },
            Oficial: true,
            Ataques_naturales: '',
            Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 } as any,
            Dgs_adicionales: {
                Cantidad: 2,
                Dado: 'd8',
                Tipo_criatura: 'Humanoide',
                Ataque_base: 0,
                Dotes_extra: 0,
                Puntos_habilidad: 2,
                Multiplicador_puntos_habilidad: 1,
                Fortaleza: 0,
                Reflejos: 0,
                Voluntad: 0,
            },
            Reduccion_dano: '',
            Resistencia_magica: '',
            Resistencia_energia: '',
            Heredada: false,
            Mutada: false,
            Cambios_mutacion: [],
            Prerrequisitos: {
                actitud_prohibido: [],
                actitud_requerido: [],
                alineamiento_prohibido: [],
                alineamiento_requerido: [],
                tipo_criatura: [],
            },
            Armadura_natural: 0,
            Varios_armadura: 0,
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Maniobrabilidad: {
                Id: 0, Nombre: '-', Velocidad_avance: '-', Flotar: 0, Volar_atras: 0, Contramarcha: 0, Giro: '-', Rotacion: '-', Giro_max: '-', Angulo_ascenso: '-', Velocidad_ascenso: '-', Angulo_descenso: '-', Descenso_ascenso: 0,
            } as any,
            Trepar: 0,
            Excavar: 0,
            Altura_rango_inf: 1.7,
            Altura_rango_sup: 1.9,
            Peso_rango_inf: 60,
            Peso_rango_sup: 90,
            Edad_adulto: 20,
            Edad_mediana: 40,
            Edad_viejo: 60,
            Edad_venerable: 80,
            Espacio: 5,
            Alcance: 5,
            Tipo_criatura: {
                Id: 1,
                Nombre: 'Humanoide',
                Descripcion: '',
                Manual: '',
                Id_tipo_dado: 1,
                Tipo_dado: 8,
                Id_ataque: 1,
                Id_fortaleza: 1,
                Id_reflejos: 1,
                Id_voluntad: 1,
                Id_puntos_habilidad: 1,
                Come: true,
                Respira: true,
                Duerme: true,
                Recibe_criticos: true,
                Puede_ser_flanqueado: true,
                Pierde_constitucion: false,
                Limite_inteligencia: 0,
                Tesoro: '',
                Id_alineamiento: 0,
                Rasgos: [],
                Oficial: true,
            },
            Subtipos: [],
            Sortilegas: [],
            Raciales: [],
            Habilidades: { Base: [], Custom: [] },
            DotesContextuales: [],
            ...partial,
        } as unknown as Raza;
    }

    it('raza: calcula puntos con ModInt positivo y negativo', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaConDgs({
            Dgs_adicionales: {
                Cantidad: 2,
                Dado: 'd8',
                Tipo_criatura: 'Humanoide',
                Ataque_base: 0,
                Dotes_extra: 0,
                Puntos_habilidad: 2,
                Multiplicador_puntos_habilidad: 1,
                Fortaleza: 0,
                Reflejos: 0,
                Voluntad: 0,
            },
        } as any);
        svc.seleccionarRaza(raza);

        svc.PersonajeCreacion.ModInteligencia = 2;
        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(6);

        svc.cerrarDistribucionHabilidades();
        svc.PersonajeCreacion.ModInteligencia = -2;
        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(2);
    });

    it('raza con DG: la Inteligencia negativa resta y cada DG da al menos 1 punto (centauro, 4 DG)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({
            Nombre: 'Centauro',
            Dgs_adicionales: {
                Cantidad: 4, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: 4, Dotes_extra: 2,
                Puntos_habilidad: 7, Multiplicador_puntos_habilidad: 2, Fortaleza: 1, Reflejos: 4, Voluntad: 4,
            },
        } as any));

        svc.PersonajeCreacion.ModInteligencia = -1;
        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(7);

        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        svc.cerrarDistribucionHabilidades();
        svc.PersonajeCreacion.ModInteligencia = -4;
        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(7);
    });

    it('plantillas: un licántropo lobo (2 DG de animal) tiene (2 + Int, mínimo 1) por DG: 4 con Int 10 y 10 con Int 16 (MM)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs());
        svc.agregarPlantillaSeleccion({
            Id: 9,
            Nombre: 'Licántropo (lobo)',
            Licantronia_dg: {
                Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 4,
                Tipo_criatura: { Id: 3, Nombre: 'Animal', Puntos_habilidad: 2 },
            },
            Puntos_habilidad: { Suma: 0, Suma_fija: 8 },
            Habilidades: [],
        } as any);

        svc.PersonajeCreacion.ModInteligencia = 0;
        expect(svc.iniciarDistribucionHabilidadesPorPlantillasDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(4);

        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        svc.cerrarDistribucionHabilidades();
        svc.PersonajeCreacion.ModInteligencia = 3;
        expect(svc.iniciarDistribucionHabilidadesPorPlantillasDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(10);

        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        svc.cerrarDistribucionHabilidades();
        svc.PersonajeCreacion.ModInteligencia = -4;
        expect(svc.iniciarDistribucionHabilidadesPorPlantillasDG()).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosTotales).toBe(2);
    });

    function sinDgs(): Partial<Raza> {
        return {
            Dgs_adicionales: {
                Cantidad: 0, Dado: '', Tipo_criatura: '', Ataque_base: 0, Dotes_extra: 0,
                Puntos_habilidad: 0, Multiplicador_puntos_habilidad: 0, Fortaleza: 0, Reflejos: 0, Voluntad: 0,
            },
        } as Partial<Raza>;
    }

    /** Puntos que da el último nivel de `desglose` (ya aplicado), como tras `aplicarSiguienteNivelClase`. */
    function puntosDelNivel(svc: NuevoPersonajeService, clase: Clase, desglose: { Nombre: string; Nivel: number; }[]): number {
        svc.PersonajeCreacion.desgloseClases = desglose.map((item) => ({ ...item })) as any;
        svc.iniciarDistribucionHabilidadesPorClase(clase);
        const total = svc.EstadoFlujo.habilidades.puntosTotales;
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        svc.cerrarDistribucionHabilidades();
        return total;
    }

    it('clase: ×4 solo en el primer nivel del personaje (guerrero 1 con Int 10: 8 puntos; nivel 2: 2)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.PersonajeCreacion.ModInteligencia = 0;
        const guerrero = crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } });

        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 1 }])).toBe(8);
        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 2 }])).toBe(2);
    });

    it('clase: el primer nivel de una segunda clase no lleva ×4 (explorador 4 / mago 1 con Int 18: 76 puntos)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.PersonajeCreacion.ModInteligencia = 4;
        const explorador = crearClaseBase({ Id: 6, Nombre: 'Explorador', Puntos_habilidad: { Id: 1, Valor: 6 } });
        const mago = crearClaseBase({ Id: 9, Nombre: 'Mago', Puntos_habilidad: { Id: 1, Valor: 2 } });

        const niveles = [
            puntosDelNivel(svc, explorador, [{ Nombre: 'Explorador', Nivel: 1 }]),
            puntosDelNivel(svc, explorador, [{ Nombre: 'Explorador', Nivel: 2 }]),
            puntosDelNivel(svc, explorador, [{ Nombre: 'Explorador', Nivel: 3 }]),
            puntosDelNivel(svc, explorador, [{ Nombre: 'Explorador', Nivel: 4 }]),
            puntosDelNivel(svc, mago, [{ Nombre: 'Explorador', Nivel: 4 }, { Nombre: 'Mago', Nivel: 1 }]),
        ];

        expect(niveles).toEqual([40, 10, 10, 10, 6]);
        expect(niveles.reduce((a, b) => a + b, 0)).toBe(76);
    });

    it('clase: con DG raciales el primer nivel de clase no lleva ×4 (centauro)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({ Nombre: 'Centauro' }));
        svc.PersonajeCreacion.ModInteligencia = 0;
        const explorador = crearClaseBase({ Id: 6, Nombre: 'Explorador', Puntos_habilidad: { Id: 1, Valor: 6 } });

        expect(puntosDelNivel(svc, explorador, [{ Nombre: 'Explorador', Nivel: 1 }])).toBe(6);
    });

    it('clase: con DG de una plantilla (licántropo) el primer nivel de clase sí lleva ×4: el animal nunca es su primer DG (MM)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.agregarPlantillaSeleccion({
            Id: 100,
            Nombre: 'Licántropo',
            Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 0 },
            Puntos_habilidad: { Suma: 0, Suma_fija: 2 },
            Habilidades: [],
        } as any);
        svc.PersonajeCreacion.ModInteligencia = 0;
        const guerrero = crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } });

        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 1 }])).toBe(8);
    });

    it('clase: al menos 1 punto por nivel aunque la Inteligencia reste (×4 en el primero)', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.PersonajeCreacion.ModInteligencia = -3;
        const guerrero = crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } });

        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 1 }])).toBe(4);
        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 2 }])).toBe(1);
    });

    it('raza con puntos extra (humano): guerrero 1 con Int 10 tiene 4×(2+0)+4 = 12 puntos y 2+1 en el nivel 2', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Humano',
            Puntos_habilidad_extra_primer_nivel: 4,
            Puntos_habilidad_extra_por_nivel: 1,
        }));
        svc.PersonajeCreacion.ModInteligencia = 0;
        const guerrero = crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } });

        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 1 }])).toBe(12);
        expect(puntosDelNivel(svc, guerrero, [{ Nombre: 'Guerrero', Nivel: 2 }])).toBe(3);
    });

    it('raza con dote adicional: una dote pendiente de raza en el primer nivel, una sola vez y con su origen', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({ ...sinDgs(), Nombre: 'Humano', Dotes_adicionales: 1 }));
        svc.setCatalogoDotes([{
            Id: 501, Nombre: 'Alerta', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: {},
        } as any]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;

        const creadas = svc.registrarDotesPendientesPorRazaExtras('Humano');
        expect(creadas.map((pendiente) => pendiente.fuente)).toEqual(['raza']);
        expect(svc.registrarDotesPendientesPorRazaExtras('Humano')).toEqual([]);

        expect(svc.aplicarDotePendiente(creadas[0].id, { idDote: 501, idExtra: 0, extra: 'No aplica' })).toBeTrue();
        expect(svc.PersonajeCreacion.Dotes.find((dote) => dote.Nombre === 'Alerta')?.Origen).toBe('Dote adicional de raza: Humano');
    });

    it('raza con DG raciales y dote adicional (thri-kreen): la dote se concede con los DG de la raza, antes de la clase', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({
            Nombre: 'Thri-kreen',
            Dotes_adicionales: 1,
            Dgs_adicionales: {
                Cantidad: 2, Dado: 'd8', Tipo_criatura: 'Humanoide monstruoso', Ataque_base: 2, Dotes_extra: 1,
                Puntos_habilidad: 5, Multiplicador_puntos_habilidad: 2, Fortaleza: 0, Reflejos: 3, Voluntad: 3,
            },
        } as any));

        expect(svc.PersonajeCreacion.desgloseClases.length).toBe(0);
        const creadas = svc.registrarDotesPendientesPorRazaExtras('Thri-kreen');
        expect(creadas.map((pendiente) => pendiente.fuente)).toEqual(['raza', 'raza_dg']);
    });

    it('dos dotes de los DG raciales llevan cada una su origen: una dote repetible elegida dos veces no se junta', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({
            Nombre: 'Gigante de prueba',
            Dgs_adicionales: {
                Cantidad: 4, Dado: 'd8', Tipo_criatura: 'Gigante', Ataque_base: 3, Dotes_extra: 2,
                Puntos_habilidad: 7, Multiplicador_puntos_habilidad: 1, Fortaleza: 4, Reflejos: 1, Voluntad: 1,
            },
        } as any));
        svc.setCatalogoDotes([{
            Id: 601, Nombre: 'Dote repetible', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Modificadores: {}, Repetible: 1,
        } as any]);

        const creadas = svc.registrarDotesPendientesPorRazaExtras('Gigante de prueba');
        expect(creadas.map((pendiente) => pendiente.fuente)).toEqual(['raza_dg', 'raza_dg']);
        // Se eligen en otro orden: el número sale del orden en que se crearon, no del de elección.
        expect(svc.aplicarDotePendiente(creadas[1].id, { idDote: 601, idExtra: 0, extra: 'No aplica' })).toBeTrue();
        expect(svc.aplicarDotePendiente(creadas[0].id, { idDote: 601, idExtra: 0, extra: 'No aplica' })).toBeTrue();

        const origenes = svc.PersonajeCreacion.Dotes.filter((dote) => dote.Nombre === 'Dote repetible').map((dote) => dote.Origen);
        expect(origenes).toEqual(['DGs de raza: Gigante de prueba (2)', 'DGs de raza: Gigante de prueba']);
        expect(svc.PersonajeCreacion.DotesContextuales.filter((item) => item.Dote.Id === 601).length).toBe(2);
    });

    it('dos especiales con dote del mismo nivel dan dos orígenes distintos', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.setCatalogoDotes([{
            Id: 602, Nombre: 'Dote repetible', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Modificadores: {}, Repetible: 1,
        } as any]);
        const especial = { Especial: { Id: 1, Nombre: 'Dote adicional', Otorga_dote: true }, Extra: '', Id_extra: null } as any;

        const creadas = svc.registrarDotesPendientesPorEspeciales([especial, especial], 'Clase de prueba nivel 1');
        creadas.forEach((pendiente) => expect(svc.aplicarDotePendiente(pendiente.id, { idDote: 602, idExtra: 0, extra: 'No aplica' })).toBeTrue());

        expect(svc.PersonajeCreacion.Dotes.filter((dote) => dote.Nombre === 'Dote repetible').map((dote) => dote.Origen))
            .toEqual(['Dote adicional: Clase de prueba nivel 1', 'Dote adicional: Clase de prueba nivel 1 (2)']);
    });

    it('raza sin DG raciales (humano): la dote adicional espera al primer nivel de clase, no a las características', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({ ...sinDgs(), Nombre: 'Humano', Dotes_adicionales: 1 }));

        expect(svc.registrarDotesPendientesPorRazaExtras('Humano')).toEqual([]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;
        expect(svc.registrarDotesPendientesPorRazaExtras('Humano').map((pendiente) => pendiente.fuente)).toEqual(['raza']);
    });

    it('raza sin dote adicional ni DG raciales: no crea dotes de raza', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        expect(svc.registrarDotesPendientesPorRazaExtras('Elfo')).toEqual([]);
    });

    it('clase sin lanzamiento: habilidades vuelve a dotes', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs());
        const clase = crearClaseBase({ Id: 82, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 0 } });
        svc.setCatalogoClases([clase]);

        svc.aplicarSiguienteNivelClase(clase);
        svc.iniciarDistribucionHabilidadesPorClase(clase);

        expect(svc.EstadoFlujo.habilidades.returnStep).toBe('dotes');
    });

    it('clase lanzadora: habilidades vuelve a conjuros cuando hay sesión activa', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs());
        const clase = crearClaseBase({
            Id: 83,
            Nombre: 'Aprendiz',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseBase().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [{ Id: 9001, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
            },
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock([0]),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 1,
                Dotes: [],
                Especiales: [],
            }],
        });
        svc.setCatalogoClases([clase]);
        svc.setCatalogoConjuros([{
            Id: 9001,
            Nombre: 'Luz',
            Arcano: true,
            Escuela: { Id: 1, Nombre: 'Evocacion' } as any,
            Disciplina: { Id: 0, Nombre: '' } as any,
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 83, Clase: 'Aprendiz', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Oficial: true,
        } as any]);

        svc.aplicarSiguienteNivelClase(clase);
        svc.iniciarDistribucionHabilidadesPorClase(clase);

        expect(svc.EstadoFlujo.habilidades.returnStep).toBe('conjuros');
    });

    it('límites de rangos: clásea = nivelRef + 3 y transclásea = la mitad, ⌊(nivelRef + 3) / 2⌋', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            { Id_habilidad: 7, Nombre: 'Nadar', Id_caracteristica: 2, Caracteristica: 'Destreza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        const raza = crearRazaConDgs({
            Habilidades: {
                Base: [{ Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 1 }],
                Custom: [],
            },
        } as any);
        svc.seleccionarRaza(raza);

        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.obtenerLimiteRangoHabilidad(claveDeHabilidad(6, false))).toBe(5);
        expect(svc.obtenerLimiteRangoHabilidad(claveDeHabilidad(7, false))).toBe(2);
    });

    it('transclásea de nivel 1: 2 puntos por rango, llega a 2 rangos con 4 puntos y al bajar devuelve 2', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            { Id_habilidad: 7, Nombre: 'Nadar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        // Avistar, de clase por su clase (como la marca `aplicarSiguienteNivelClase`).
        svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6)!.Clasea = true;
        svc.PersonajeCreacion.ModInteligencia = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Puntos_habilidad: { Id: 1, Valor: 2 } }));
        svc.EstadoFlujo.habilidades.puntosRestantes = 4;

        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(7, false))).toBe(2);
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(6, false))).toBe(1);
        expect(svc.obtenerLimiteRangoHabilidad(claveDeHabilidad(7, false))).toBe(2);
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(7, false), 1)).toBeTrue();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(7, false), 1)).toBeTrue();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(7, false), 1)).toBeFalse();
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 7)?.Rangos).toBe(2);
        expect(svc.EstadoFlujo.habilidades.puntosRestantes).toBe(0);

        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(7, false), -1)).toBeTrue();
        expect(svc.EstadoFlujo.habilidades.puntosRestantes).toBe(2);
    });

    it('un punto que no llega para ningún rango (solo quedan transcláseas) no bloquea el cierre', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 7, Nombre: 'Nadar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Puntos_habilidad: { Id: 1, Valor: 2 } }));

        svc.EstadoFlujo.habilidades.puntosRestantes = 1;
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
        expect(svc.faltaParaCerrarHabilidades().puntos).toBe(0);

        svc.EstadoFlujo.habilidades.puntosRestantes = 2;
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeFalse();
        expect(svc.faltaParaCerrarHabilidades().puntos).toBe(2);
    });

    it('una «solo entrenada» transclásea se compra a 2 puntos por rango (MJ cap. 4); clásea, a 1', () => {
        const catalogo = [
            { Id_habilidad: 6, Nombre: 'Descifrar escritura', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: false, Entrenada: true, Extras: [] },
        ];
        const svcNoClasea = new NuevoPersonajeService();
        svcNoClasea.setCatalogoHabilidades(catalogo);
        svcNoClasea.seleccionarRaza(crearRazaConDgs());
        svcNoClasea.iniciarDistribucionHabilidadesPorRazaDG();
        svcNoClasea.EstadoFlujo.habilidades.puntosRestantes = 2;

        expect(svcNoClasea.puedeSubirRangoHabilidad(claveDeHabilidad(6, false))).toBeTrue();
        expect(svcNoClasea.ajustarRangoHabilidad(claveDeHabilidad(6, false), 1)).toBeTrue();
        expect(svcNoClasea.EstadoFlujo.habilidades.puntosRestantes).toBe(0);

        const svcClasea = new NuevoPersonajeService();
        svcClasea.setCatalogoHabilidades(catalogo);
        svcClasea.seleccionarRaza(crearRazaConDgs({
            Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Descifrar escritura', Cantidad: 1 }], Custom: [] },
        } as any));
        svcClasea.iniciarDistribucionHabilidadesPorRazaDG();
        svcClasea.EstadoFlujo.habilidades.puntosRestantes = 2;

        expect(svcClasea.ajustarRangoHabilidad(claveDeHabilidad(6, false), 1)).toBeTrue();
        expect(svcClasea.EstadoFlujo.habilidades.puntosRestantes).toBe(1);
    });

    it('una habilidad con extra comprada como transclásea pide elegir su extra (qué Saber)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 32, Nombre: 'Saber', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: true, Entrenada: true, Extras: [{ Id_extra: 12, Extra: 'Religión', Descripcion: '' }] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs());
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        svc.EstadoFlujo.habilidades.puntosRestantes = 2;

        expect(svc.esExtraElegibleHabilidad(claveDeHabilidad(32, false))).toBeFalse();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(32, false), 1)).toBeTrue();
        expect(svc.esExtraElegibleHabilidad(claveDeHabilidad(32, false))).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeFalse();
        expect(svc.faltaParaCerrarHabilidades().sinExtra?.Nombre).toBe('Saber');
        expect(svc.setExtraHabilidad(claveDeHabilidad(32, false), 'Religión')).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
    });

    it('el NEP con el que terminaría como poco cuenta su primer nivel de clase y la plantilla que mira', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs({ ...sinDgs(), Ajuste_nivel: 1 } as any));
        const plantilla = { Id: 5, Ajuste_nivel: 2, Actualiza_dg: false, Licantronia_dg: { Multiplicador: 0 } } as any;
        expect(svc.nepMinimoAlTerminar(false)).toBe(2);
        expect(svc.nepMinimoAlTerminar(true)).toBe(1);
        expect(svc.nepMinimoAlTerminar(false, plantilla)).toBe(4);
        // Mirarla no la elige.
        expect(svc.EstadoFlujo.plantillas.seleccionadas).toEqual([]);
    });

    it('al juzgar una lista, lo del personaje se calcula una sola vez, y al terminar se vuelve a calcular', () => {
        const svc = new NuevoPersonajeService();
        svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
        const clases = [1, 2, 3].map((Id) => crearClaseBase({ Id, Nombre: `Clase ${Id}` }));
        svc.setCatalogoClases(clases);
        const contexto = spyOn<any>(svc, 'contextoDeClasesActual').and.callThrough();

        const juntas = svc.enUnaPasada(() => clases.map((clase) => svc.evaluarClaseParaSeleccion(clase)));
        expect(contexto).toHaveBeenCalledTimes(1);
        expect(juntas).toEqual(clases.map((clase) => svc.evaluarClaseParaSeleccion(clase)));
        expect(contexto).toHaveBeenCalledTimes(4);
        expect(() => svc.enUnaPasada(() => { throw new Error('mal'); })).toThrowError('mal');
        svc.evaluarClaseParaSeleccion(clases[0]);
        expect(contexto).toHaveBeenCalledTimes(5);
    });

    it('no permite cerrar distribución si quedan puntos', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs());
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeFalse();
        expect(svc.cerrarDistribucionHabilidades()).toBeNull();
    });

    it('una habilidad clásea pide su extra con rangos; sin ellos, el hueco queda libre', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            {
                Id_habilidad: 6,
                Nombre: 'Conocimiento arcano',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [{ Id_extra: 1, Extra: 'Planos', Descripcion: '' }],
            },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [{ Id_habilidad: 6, Habilidad: 'Conocimiento arcano', Cantidad: 0 }],
                Custom: [],
            },
        } as any));
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        const clave = claveDeHabilidad(6, false);
        const conPuntos = (puntos: number) => svc.EstadoFlujo.habilidades.puntosRestantes = puntos;

        conPuntos(0);
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
        conPuntos(1);
        expect(svc.ajustarRangoHabilidad(clave, 1)).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeFalse();
        expect(svc.setExtraHabilidad(clave, 'Planos')).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
        // Al quitar su último rango, la especialidad que se eligió aquí se va con él.
        expect(svc.ajustarRangoHabilidad(clave, -1)).toBeTrue();
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6)?.Extra).toBe('');
        conPuntos(0);
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
    });

    it('no bloquea cierre por extra pendiente en habilidades no cláseas sin rangos', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            {
                Id_habilidad: 7,
                Nombre: 'Oficio',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [{ Id_extra: 2, Extra: 'Alquimia', Descripcion: '' }],
            },
        ]);
        svc.seleccionarRaza(crearRazaConDgs());
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;

        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
    });

    it('no permite seleccionar extra en habilidades no cláseas sin rangos', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            {
                Id_habilidad: 7,
                Nombre: 'Oficio',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [{ Id_extra: 2, Extra: 'Alquimia', Descripcion: '' }],
            },
        ]);
        svc.seleccionarRaza(crearRazaConDgs());
        svc.iniciarDistribucionHabilidadesPorRazaDG();

        expect(svc.setExtraHabilidad(claveDeHabilidad(7, false), 'Alquimia')).toBeFalse();
    });

    it('bloquea edición de extra cuando la fuente lo trae predefinido', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            {
                Id_habilidad: 32,
                Nombre: 'Saber 1',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [
                    { Id_extra: 1, Extra: 'Planos', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Religion', Descripcion: '' },
                ],
            },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [{ Id_habilidad: 32, Habilidad: 'Saber 1', Extra: 'Religion', Cantidad: 1 }],
                Custom: [],
            },
        } as any));

        const habilidad = svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === 32);
        expect(habilidad?.Extra).toBe('Religion');
        expect(habilidad?.Extra_bloqueado).toBeTrue();

        svc.iniciarDistribucionHabilidadesPorRazaDG();
        expect(svc.setExtraHabilidad(claveDeHabilidad(32, false), 'Planos')).toBeFalse();
        expect(svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === 32)?.Extra).toBe('Religion');
    });

    it('prohíbe repetir extra en habilidades cláseas de la misma familia', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            {
                Id_habilidad: 2,
                Nombre: 'Artesania 1',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [
                    { Id_extra: 1, Extra: 'Alquimia', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Carpinteria', Descripcion: '' },
                ],
            },
            {
                Id_habilidad: 3,
                Nombre: 'Artesania 2',
                Id_caracteristica: 4,
                Caracteristica: 'Inteligencia',
                Descripcion: '',
                Soporta_extra: true,
                Entrenada: false,
                Extras: [
                    { Id_extra: 1, Extra: 'Alquimia', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Carpinteria', Descripcion: '' },
                ],
            },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [
                    { Id_habilidad: 2, Habilidad: 'Artesania 1', Cantidad: 1 },
                    { Id_habilidad: 3, Habilidad: 'Artesania 2', Cantidad: 1 },
                ],
                Custom: [],
            },
        } as any));
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;

        expect(svc.setExtraHabilidad(claveDeHabilidad(2, false), 'Alquimia')).toBeTrue();
        expect(svc.setExtraHabilidad(claveDeHabilidad(3, false), 'Alquimia')).toBeFalse();
        expect(svc.setExtraHabilidad(claveDeHabilidad(3, false), 'Carpinteria')).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
    });

    it('permite repetir el nombre de una especialidad en otra familia: la familia sale de los ids de los Extras', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            ...huecosDeFamilia('Saber', [32], [[59, 'Planos']]),
            // Una habilidad homebrew con su propia especialidad «Planos» (otro id): no es de la familia de Saber.
            ...huecosDeFamilia('Cartografía', [90], [[900, 'Planos']]),
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [
                    { Id_habilidad: 90, Habilidad: 'Cartografía 1', Cantidad: 1 },
                    { Id_habilidad: 32, Habilidad: 'Saber 1', Cantidad: 1 },
                ],
                Custom: [],
            },
        } as any));
        svc.iniciarDistribucionHabilidadesPorRazaDG();
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;

        expect(svc.setExtraHabilidad(claveDeHabilidad(32, false), 'Planos')).toBeTrue();
        expect(svc.setExtraHabilidad(claveDeHabilidad(90, false), 'Planos')).toBeTrue();
        expect(svc.puedeCerrarDistribucionHabilidades()).toBeTrue();
    });

    it('reparto manual actualiza Rangos y no Rangos_varios', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs());
        svc.iniciarDistribucionHabilidadesPorRazaDG();

        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), 1)).toBeTrue();
        const avistar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6);
        expect(avistar?.Rangos).toBe(1);
        expect(avistar?.Rangos_varios).toBe(0);
    });

    it('no permite bajar una habilidad por debajo del rango inicial confirmado de la sesión', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Buscar', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Buscar', Cantidad: 1 }], Custom: [] },
        } as any));

        svc.iniciarDistribucionHabilidadesPorRazaDG();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), 2)).toBeTrue();
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        expect(svc.cerrarDistribucionHabilidades()).toBe('plantillas');

        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        const buscar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6);

        expect(buscar?.Rangos).toBe(2);
        expect(svc.EstadoFlujo.habilidades.rangosIniciales?.[claveDeHabilidad(6, false)]).toBe(2);
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), -1)).toBeFalse();
        expect(buscar?.Rangos).toBe(2);
    });

    it('solo deshace rangos nuevos y devuelve puntos de esa sesión hasta el suelo inicial', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Buscar', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Buscar', Cantidad: 1 }], Custom: [] },
        } as any));

        svc.iniciarDistribucionHabilidadesPorRazaDG();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), 2)).toBeTrue();
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        expect(svc.cerrarDistribucionHabilidades()).toBe('plantillas');

        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), 2)).toBeTrue();

        const buscar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6);
        expect(buscar?.Rangos).toBe(4);
        expect(svc.EstadoFlujo.habilidades.puntosRestantes).toBe(0);

        expect(svc.ajustarRangoHabilidad(claveDeHabilidad(6, false), -3)).toBeTrue();
        expect(buscar?.Rangos).toBe(2);
        expect(svc.EstadoFlujo.habilidades.puntosRestantes).toBe(2);
    });

    it('familias repetibles: artesanía reparte slots y pierde exceso sobre 3', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            ...huecosDeFamilia('Artesania', [2, 3, 4], EXTRAS_ARTESANIA),
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [{ Id_habilidad: 2, Habilidad: 'Artesania 1', Cantidad: 1 }],
                Custom: [],
            },
        } as any));

        const clase = crearClaseBase({
            Id: 81,
            Nombre: 'Artesano',
            Habilidades: {
                Base: [
                    { Id_habilidad: 2, Habilidad: 'Artesania 1' },
                    { Id_habilidad: 2, Habilidad: 'Artesania 1' },
                    { Id_habilidad: 2, Habilidad: 'Artesania 1' },
                ],
                Custom: [],
            },
        });
        svc.setCatalogoClases([clase]);
        svc.aplicarSiguienteNivelClase(clase);

        const claseas = svc.PersonajeCreacion.Habilidades
            .filter((h) => [2, 3, 4].includes(Number(h.Id)) && h.Clasea);
        expect(claseas.length).toBe(3);
    });

    it('familia saberes ocupa Saber 1..5 aunque exista un Conocimiento de conjuros', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Conocimiento de conjuros', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            ...huecosDeFamilia('Saber', [32, 33, 34, 35, 36], EXTRAS_SABER),
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [{ Id_habilidad: 6, Habilidad: 'Conocimiento de conjuros', Cantidad: 1 }],
                Custom: [],
            },
        } as any));

        const clase = crearClaseBase({
            Id: 82,
            Nombre: 'Cazador de secretos',
            Habilidades: {
                Base: [
                    { Id_habilidad: 32, Habilidad: 'Saber 1' },
                    { Id_habilidad: 32, Habilidad: 'Saber 1' },
                    { Id_habilidad: 32, Habilidad: 'Saber 1' },
                    { Id_habilidad: 32, Habilidad: 'Saber 1' },
                    { Id_habilidad: 32, Habilidad: 'Saber 1' },
                ],
                Custom: [],
            },
        });

        const resultado = svc.aplicarSiguienteNivelClase(clase);
        expect(resultado.aplicado).toBeTrue();

        const saberesClaseos = svc.PersonajeCreacion.Habilidades
            .filter((h) => [32, 33, 34, 35, 36].includes(Number(h.Id)) && h.Clasea);
        expect(saberesClaseos.length).toBe(5);
        expect(saberesClaseos.some((h) => Number(h.Id) === 36)).toBeTrue();
    });

    describe('Saber con especialidad de una clase (demonologista)', () => {
        const extrasSaber = [
            { Id_extra: 51, Extra: 'Arcano', Descripcion: '' },
            { Id_extra: 59, Extra: 'Los planos', Descripcion: '' },
            { Id_extra: 60, Extra: 'Religión', Descripcion: '' },
        ];
        const catalogoSaberes = () => [32, 33, 34, 35, 36].map((id) => ({
            Id_habilidad: id, Nombre: `Saber ${id - 31}`, Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '',
            Soporta_extra: true, Entrenada: true, Extras: extrasSaber,
        }));
        const crearConLosPlanosEnSaber1 = () => {
            const svc = new NuevoPersonajeService();
            svc.setCatalogoHabilidades(catalogoSaberes());
            svc.seleccionarRaza(crearRazaConDgs({ Habilidades: { Base: [], Custom: [] } } as any));
            const saber1 = svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === 32)!;
            saber1.Extra = 'Los planos';
            saber1.Rangos = 8;
            return svc;
        };
        const demonologista = (prerrequisitos = false) => crearClaseBase({
            Id: 460,
            Nombre: 'Demonologista',
            Habilidades: {
                Base: [
                    { Id_habilidad: 32, Habilidad: 'Saber 1', Id_extra: 51, Extra: 'Arcano' },
                    { Id_habilidad: 33, Habilidad: 'Saber 2', Id_extra: 59, Extra: 'Los planos' },
                ],
                Custom: [],
            },
            ...(prerrequisitos ? {
                Tiene_prerrequisitos: true,
                Prerrequisitos_flags: { rangos_habilidad: true },
                Prerrequisitos: {
                    ...crearClaseBase().Prerrequisitos,
                    rangos_habilidad: [{
                        Id_habilidad: 33, Habilidad: 'Saber 2', Rangos: 8, Requiere_extra: 1, Opcional: 0,
                        Extras: [{ Id_extra: 59, Extra: 'Los planos', Extra_comodin: null }], Frase: 'Saber (los planos) 8 rangos',
                    }],
                },
            } : {}),
        } as any);

        it('cumple Saber (los planos) 8 aunque lo tenga en otro hueco', () => {
            const svc = crearConLosPlanosEnSaber1();
            expect(svc.evaluarClaseParaSeleccion(demonologista(true)).estado).toBe('eligible');

            svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === 32)!.Extra = 'Religión';
            expect(svc.evaluarClaseParaSeleccion(demonologista(true)).estado).toBe('blocked_failed');
        });

        it('hace de clase el hueco que ya tiene la especialidad y no le cambia la suya a otro', () => {
            const svc = crearConLosPlanosEnSaber1();
            expect(svc.aplicarSiguienteNivelClase(demonologista()).aplicado).toBeTrue();

            const saberes = svc.PersonajeCreacion.Habilidades.filter((h) => [32, 33, 34, 35, 36].includes(Number(h.Id)));
            const losPlanos = saberes.filter((h) => h.Extra === 'Los planos');
            expect(losPlanos.length).toBe(1);
            expect(Number(losPlanos[0].Id)).toBe(32);
            expect(losPlanos[0].Rangos).toBe(8);
            expect(losPlanos[0].Clasea).toBeTrue();
            const arcano = saberes.filter((h) => h.Extra === 'Arcano');
            expect(arcano.length).toBe(1);
            expect(Number(arcano[0].Id)).not.toBe(32);
            expect(arcano[0].Clasea).toBeTrue();
        });
    });

    describe('familias de Interpretar y Oficio, por sus Extras', () => {
        const EXTRAS_INTERPRETAR: Array<[number, string]> = [[19, 'Actuación'], [20, 'Canto'], [22, 'Danza']];
        const EXTRAS_OFICIO: Array<[number, string]> = [[33, 'Cocinero'], [44, 'Marinero']];
        const crear = () => {
            const svc = new NuevoPersonajeService();
            svc.setCatalogoHabilidades([
                ...huecosDeFamilia('Interpretar', [19, 20, 21], EXTRAS_INTERPRETAR),
                ...huecosDeFamilia('Oficio', [28, 29], EXTRAS_OFICIO),
            ]);
            svc.seleccionarRaza(crearRazaConDgs({ Habilidades: { Base: [], Custom: [] } } as any));
            return svc;
        };
        const hueco = (svc: NuevoPersonajeService, id: number) => svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === id)!;

        it('una clase con Interpretar (canto) y (danza) usa el hueco que ya tiene la danza y no pisa su especialidad', () => {
            const svc = crear();
            hueco(svc, 19).Extra = 'Danza';
            hueco(svc, 19).Rangos = 2;
            const hojacantante = crearClaseBase({
                Id: 283,
                Nombre: 'Hojacantante',
                Habilidades: {
                    Base: [
                        { Id_habilidad: 19, Habilidad: 'Interpretar 1', Id_extra: 20, Extra: 'Canto' },
                        { Id_habilidad: 20, Habilidad: 'Interpretar 2', Id_extra: 22, Extra: 'Danza' },
                    ],
                    Custom: [],
                },
            } as any);
            expect(svc.aplicarSiguienteNivelClase(hojacantante).aplicado).toBeTrue();

            expect(hueco(svc, 19).Extra).toBe('Danza');
            expect(hueco(svc, 19).Clasea).toBeTrue();
            const canto = svc.PersonajeCreacion.Habilidades.filter((h) => h.Extra === 'Canto');
            expect(canto.length).toBe(1);
            expect([20, 21]).toContain(Number(canto[0].Id));
            expect(canto[0].Clasea).toBeTrue();
        });

        it('dos Oficio de clase ocupan los dos huecos de la familia', () => {
            const svc = crear();
            const clase = crearClaseBase({
                Id: 84,
                Nombre: 'Gremial',
                Habilidades: { Base: [{ Id_habilidad: 28, Habilidad: 'Oficio 1' }, { Id_habilidad: 28, Habilidad: 'Oficio 1' }], Custom: [] },
            });
            expect(svc.aplicarSiguienteNivelClase(clase).aplicado).toBeTrue();
            expect(hueco(svc, 28).Clasea).toBeTrue();
            expect(hueco(svc, 29).Clasea).toBeTrue();
        });

        it('no deja repetir la especialidad en otro hueco de Interpretar', () => {
            const svc = crear();
            const clase = crearClaseBase({
                Id: 85,
                Nombre: 'Juglar',
                Habilidades: { Base: [{ Id_habilidad: 19, Habilidad: 'Interpretar 1' }, { Id_habilidad: 19, Habilidad: 'Interpretar 1' }], Custom: [] },
            });
            expect(svc.aplicarSiguienteNivelClase(clase).aplicado).toBeTrue();
            svc.iniciarDistribucionHabilidadesPorClase(clase);

            expect(svc.setExtraHabilidad(claveDeHabilidad(19, false), 'Canto')).toBeTrue();
            expect(svc.setExtraHabilidad(claveDeHabilidad(20, false), 'Canto')).toBeFalse();
            expect(svc.setExtraHabilidad(claveDeHabilidad(20, false), 'Danza')).toBeTrue();
        });
    });

    it('una habilidad personalizada no cuenta para los prerrequisitos de la habilidad con su mismo id (Autohipnosis 2 no es Artesanía 1)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(huecosDeFamilia('Artesania', [2, 3, 4], EXTRAS_ARTESANIA));
        svc.seleccionarRaza(crearRazaConDgs({ Habilidades: { Base: [], Custom: [] } } as any));
        // Delante de Artesanía 1, para que una búsqueda por id la encontrara primero.
        svc.PersonajeCreacion.Habilidades.unshift({
            Id: 2, Nombre: 'Autohipnosis', Clasea: true, Car: 'Sabiduria', Mod_car: 0, Rangos: 6, Rangos_varios: 0,
            Extra: '', Varios: '', Custom: true, Soporta_extra: false, Extras: [], Bonos_varios: [],
        } as any);
        const clase = crearClaseBase({
            Id: 293,
            Nombre: 'Maestro en armas exóticas',
            Tiene_prerrequisitos: true,
            Prerrequisitos_flags: { rangos_habilidad: true },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                rangos_habilidad: [{
                    Id_habilidad: 2, Habilidad: 'Artesania 1', Rangos: 3, Requiere_extra: 0, Extras: [], Opcional: 0, Frase: 'Artesanía 3 rangos',
                }],
            },
        } as any);

        expect(svc.evaluarClaseParaSeleccion(clase).estado).toBe('blocked_failed');
        const artesania = svc.PersonajeCreacion.Habilidades.find((h) => !h.Custom && Number(h.Id) === 3)!;
        artesania.Extra = 'Herrería';
        artesania.Rangos = 3;
        expect(svc.evaluarClaseParaSeleccion(clase).estado).toBe('eligible');
    });

    it('raza no duplica slots de saberes cuando la misma referencia se repite', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            ...huecosDeFamilia('Saber', [32, 33, 34, 35, 36], EXTRAS_SABER),
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: {
                Base: [
                    { Id_habilidad: 32, Habilidad: 'Saber 1', Cantidad: 1 },
                    { Id_habilidad: 32, Habilidad: 'Saber 1', Cantidad: 2 },
                ],
                Custom: [],
            },
        } as any));

        const saberesConBono = svc.PersonajeCreacion.Habilidades
            .filter((h) => [32, 33, 34, 35, 36].includes(Number(h.Id)) && Number(h.Rangos_varios) !== 0);
        expect(saberesConBono.length).toBe(1);
        expect(saberesConBono[0].Id).toBe(32);
        expect(saberesConBono[0].Rangos_varios).toBe(3);
        expect(saberesConBono[0].Clasea).toBeFalse();
    });

    const catalogoElfo = [
        { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        { Id_habilidad: 7, Nombre: 'Buscar', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        { Id_habilidad: 17, Nombre: 'Escuchar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
    ];

    it('elfo: el +2 racial a Avistar, Buscar y Escuchar va a los rangos varios y no las hace de clase (MJ cap. 2)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(catalogoElfo);
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Elfo',
            Habilidades: {
                Base: [
                    { Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 2 },
                    { Id_habilidad: 7, Habilidad: 'Buscar', Cantidad: 2 },
                    { Id_habilidad: 17, Habilidad: 'Escuchar', Cantidad: 2 },
                ],
                Custom: [],
            },
        } as any));
        svc.recalcularEfectosVentajas();

        [6, 7, 17].forEach((id) => {
            const habilidad = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === id);
            expect(habilidad?.Rangos_varios).withContext(`${id}`).toBe(2);
            expect(habilidad?.Clasea).withContext(`${id}`).toBeFalse();
        });

        // Un guerrero (sin Avistar entre sus habilidades de clase) la compra como transclásea.
        svc.PersonajeCreacion.ModInteligencia = 0;
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } }));
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(6, false))).toBeFalse();
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(6, false))).toBe(2);
    });

    function racialSiempreDeClase(base: any[], custom: any[] = []): any {
        return {
            Id: 900, Nombre: 'Erudito de la naturaleza (uldra)', Descripcion: '', Oficial: true, Opcional: 0, Dotes: [],
            Habilidades: { Base: base, Custom: custom }, Caracteristicas: [], Salvaciones: [], Sortilegas: [], Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false }, Prerrequisitos: { raza: [], caracteristica: [] },
        };
    }

    it('un racial «siempre de clase» (Se_considera_clasea) hace de clase la habilidad en los niveles de clase, con su especialidad (uldra, Escarcha ardiente, pág. 41)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([...catalogoElfo, ...huecosDeFamilia('Saber', [32, 33, 34, 35, 36], EXTRAS_SABER)]);
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Uldra',
            Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 2 }], Custom: [] },
            Raciales: [racialSiempreDeClase([
                { Id_habilidad: 32, Habilidad: 'Saber 1', Id_extra: 59, Extra: 'Los planos', Rangos: 0, Se_considera_clasea: true },
                { Id_habilidad: 7, Habilidad: 'Buscar', Id_extra: -1, Extra: '', Rangos: 0, Se_considera_clasea: false },
            ])],
        } as any));
        svc.recalcularEfectosVentajas();

        const saber = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 32)!;
        expect(saber.Clasea).toBeTrue();
        expect(saber.Extra).toBe('Los planos');
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 7)?.Clasea).toBeFalse();
        // El +2 de la raza sigue sin hacer de clase Avistar.
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6)?.Clasea).toBeFalse();

        // Un guerrero (sin Saber entre sus habilidades de clase) la compra a 1 punto y con el tope de clase.
        svc.PersonajeCreacion.ModInteligencia = 0;
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } }));
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(32, false))).toBeTrue();
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(32, false))).toBe(1);
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(7, false))).toBeFalse();
    });

    it('un racial «siempre de clase» también vale al repartir los DG raciales, y se guarda de clase', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(catalogoElfo);
        svc.seleccionarRaza(crearRazaConDgs({
            Nombre: 'Raza con DG',
            Habilidades: { Base: [{ Id_habilidad: 17, Habilidad: 'Escuchar', Cantidad: 0 }], Custom: [] },
            Raciales: [racialSiempreDeClase([{ Id_habilidad: 7, Habilidad: 'Buscar', Id_extra: -1, Rangos: 0, Se_considera_clasea: true }])],
        } as any));
        svc.recalcularEfectosVentajas();

        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 7)?.Clasea).toBeTrue();
        // Escuchar (de la entrada de la raza) solo es de clase en el reparto de sus DG, no para siempre.
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 17)?.Clasea).toBeFalse();
    });

    it('un bonificador racial que solo vale en un caso no se suma: va aparte, con su condición (svirfneblin, MM1, pág. 140; níctero, MM3, pág. 134)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(catalogoElfo);
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Svirfneblin',
            Habilidades: {
                Base: [
                    { Id_habilidad: 7, Habilidad: 'Buscar', Cantidad: 2, Cantidad_condicional: 2, Condicion: 'bajo tierra' },
                    { Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 0, Cantidad_condicional: 8, Condicion: 'en terreno rocoso' },
                    { Id_habilidad: 17, Habilidad: 'Escuchar', Cantidad: 4, Cantidad_condicional: -4, Condicion: 'si su sentido ciego queda anulado' },
                ],
                Custom: [],
            },
        } as any));
        svc.recalcularEfectosVentajas();

        const habilidad = (id: number) => svc.PersonajeCreacion.Habilidades.find((h) => h.Id === id)!;
        expect(habilidad(7).Rangos_varios).toBe(2);
        expect(habilidad(7).Bonos_condicionales).toEqual([{ tipo: 'varios', origen: 'Svirfneblin', valor: 2, condicion: 'bajo tierra' }]);
        expect(habilidad(6).Rangos_varios).toBe(0);
        expect(habilidad(6).Bonos_condicionales?.map((parte) => parte.valor)).toEqual([8]);
        expect(habilidad(17).Rangos_varios).toBe(4);
        expect(habilidad(17).Bonos_condicionales?.map((parte) => parte.valor)).toEqual([-4]);
        // El total del borrador no los cuenta.
        expect(totalHabilidad(habilidad(6))).toBe(Number(habilidad(6).Mod_car ?? 0));
    });

    it('raza con DG raciales (centauro): las habilidades de su entrada son de clase solo al repartir los puntos de esos DG (MM, «Monstruos como razas»)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(catalogoElfo);
        svc.seleccionarRaza(crearRazaConDgs({
            Nombre: 'Centauro',
            Habilidades: {
                Base: [
                    { Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 0 },
                    { Id_habilidad: 17, Habilidad: 'Escuchar', Cantidad: 2 },
                ],
                Custom: [],
            },
        } as any));
        svc.PersonajeCreacion.ModInteligencia = 0;

        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6)?.Clasea).toBeFalse();
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 17)?.Clasea).toBeFalse();

        expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(6, false))).toBeTrue();
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(17, false))).toBeTrue();
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(7, false))).toBeFalse();
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(6, false))).toBe(1);
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(7, false))).toBe(2);
        // 2 DG: tope de clase 2 + 3; Buscar, transclásea, ⌊5 / 2⌋.
        expect(svc.obtenerLimiteRangoHabilidad(claveDeHabilidad(6, false))).toBe(5);
        expect(svc.obtenerLimiteRangoHabilidad(claveDeHabilidad(7, false))).toBe(2);
        svc.EstadoFlujo.habilidades.puntosRestantes = 0;
        svc.cerrarDistribucionHabilidades();

        // En los niveles de clase ya no lo son.
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } }));
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(6, false))).toBeFalse();
        expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(17, false))).toBeFalse();
        expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(17, false))).toBe(2);
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 17)?.Rangos_varios).toBe(2);
    });

    it('una habilidad de la raza con Cantidad 0 no da bonificador ni la hace de clase fuera de los DG raciales', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades(catalogoElfo);
        svc.seleccionarRaza(crearRazaConDgs({
            Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Avistar', Cantidad: 0 }], Custom: [] },
        } as any));
        svc.recalcularEfectosVentajas();

        const avistar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6);
        expect(avistar?.Rangos_varios).toBe(0);
        expect(`${avistar?.Varios ?? ''}`).toBe('');
        expect(avistar?.Clasea).toBeFalse();
    });

    it('el bonificador racial a una Artesanía se queda en su hueco en cada recálculo, y una clase con Artesanía la hace de clase (kobold)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            ...huecosDeFamilia('Artesania', [2, 3, 4], EXTRAS_ARTESANIA),
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Kobold',
            Habilidades: {
                Base: [{ Id_habilidad: 2, Habilidad: 'Artesania 1', Cantidad: 2, Id_extra: 13, Extra: 'Fabricación de trampas' }],
                Custom: [],
            },
        } as any));
        svc.recalcularEfectosVentajas();
        svc.recalcularEfectosVentajas();

        const artesanias = () => svc.PersonajeCreacion.Habilidades.filter((h) => [2, 3, 4].includes(Number(h.Id)));
        const primera = artesanias().find((h) => h.Id === 2);
        expect(primera?.Rangos_varios).toBe(2);
        expect(primera?.Extra).toBe('Fabricación de trampas');
        expect(primera?.Clasea).toBeFalse();
        expect(artesanias().filter((h) => h.Id !== 2).every((h) => Number(h.Rangos_varios) === 0 && `${h.Extra ?? ''}` === '')).toBeTrue();

        const clase = crearClaseBase({
            Id: 83,
            Nombre: 'Artesano',
            Habilidades: { Base: [{ Id_habilidad: 2, Habilidad: 'Artesania 1' }], Custom: [] },
        });
        svc.setCatalogoClases([clase]);
        svc.aplicarSiguienteNivelClase(clase);
        expect(artesanias().find((h) => h.Id === 2)?.Clasea).toBeTrue();
        expect(artesanias().filter((h) => h.Clasea).length).toBe(1);
    });

    it('el bonificador racial a una Artesanía de su elección deja elegir cuál, aunque no sea de clase (duérgar)', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoHabilidades([
            { Id_habilidad: 2, Nombre: 'Artesania 1', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: true, Entrenada: false, Extras: [{ Id_extra: 7, Extra: 'Herrería', Descripcion: '' }] },
        ]);
        svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(),
            Nombre: 'Duérgar',
            Habilidades: { Base: [{ Id_habilidad: 2, Habilidad: 'Artesania 1', Cantidad: 2, Id_extra: 0, Extra: 'Elegir' }], Custom: [] },
        } as any));
        svc.PersonajeCreacion.ModInteligencia = 0;
        svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } }));

        const artesania = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 2)!;
        expect(artesania.Clasea).toBeFalse();
        expect(svc.esExtraElegibleHabilidad(claveDeHabilidad(2, false))).toBeTrue();
        expect(svc.esExtraHabilidadPendienteParaSesion(artesania)).toBeTrue();
        expect(svc.setExtraHabilidad(claveDeHabilidad(2, false), 'Herrería')).toBeTrue();
        expect(artesania.Extra).toBe('Herrería');
    });

    describe('un bonificador a una habilidad con especialidad va a la que la tiene, no a la primera de su familia', () => {
        const SABERES: Array<[number, string]> = [[51, 'Arcano'], [55, 'Historia'], [57, 'Naturaleza'], [59, 'Los planos'], [60, 'Religión'], [61, 'Psiónica']];
        const ARTESANIAS: Array<[number, string]> = [[2, 'Alquimia'], [3, 'Armería'], [14, 'Herrería']];
        // «Autónomo» en `rol`: +2 a Saber (psiónica), apuntado en el hueco Saber 1.
        const autonomo = (otorgada: Record<string, any> = { Id_extra: 61, Extra: 'Psiónica' }) => ({
            Id: 485, Nombre: 'Autónomo', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Modificadores: {},
            Habilidades_otorgadas: [{ Id_habilidad: 32, Habilidad: 'Saber 1', Extra_comodin: null, Rangos: 2, Custom: false, ...otorgada }],
        } as any);
        let svc: NuevoPersonajeService;
        const con = (id: number) => svc.PersonajeCreacion.Habilidades.find((h) => Number(h.Id) === id && !h.Custom)!;
        const poner = (id: number, extra: string, rangos = 1, clasea = false) => Object.assign(con(id), { Extra: extra, Rangos: rangos, Clasea: clasea });
        const saberes = () => [32, 33, 34, 35, 36].map((id) => `${con(id).Extra}:${con(id).Rangos_varios}`);
        const darDote = (dote: any) => {
            (svc as any).agregarDoteAlPersonaje(dote, 'Nivel 1', 0, 'No aplica');
            (svc as any).aplicarModificadoresDote(dote, 'Nivel 1', 0, 'No aplica');
        };
        const elegirRaza = (raza: Record<string, any> = {}) => svc.seleccionarRaza(crearRazaConDgs({
            ...sinDgs(), Nombre: 'Gnomo', Habilidades: { Base: [], Custom: [] }, ...raza } as any));

        beforeEach(() => {
            svc = new NuevoPersonajeService();
            svc.setCatalogoHabilidades([
                ...huecosDeFamilia('Artesanía', [2, 3, 4], ARTESANIAS),
                ...huecosDeFamilia('Saber', [32, 33, 34, 35, 36], SABERES),
            ]);
            elegirRaza();
        });

        it('una dote: al hueco que ya tiene la especialidad, también al recalcular', () => {
            poner(32, 'Arcano', 4);
            poner(33, 'Psiónica', 2);
            darDote(autonomo());
            expect(saberes()).toEqual(['Arcano:0', 'Psiónica:2', ':0', ':0', ':0']);
            svc.recalcularEfectosVentajas();
            expect(saberes()).toEqual(['Arcano:0', 'Psiónica:2', ':0', ':0', ':0']);
            expect(con(33).Varios).toBe('Dote: Autónomo +2');
            expect(con(32).Varios).toBe('');
        });

        it('una dote: sin ella, a un hueco libre, que se queda con la especialidad', () => {
            poner(32, 'Arcano', 4);
            darDote(autonomo());
            expect(saberes()).toEqual(['Arcano:0', 'Psiónica:2', ':0', ':0', ':0']);
            svc.recalcularEfectosVentajas();
            svc.recalcularEfectosVentajas();
            expect(saberes()).toEqual(['Arcano:0', 'Psiónica:2', ':0', ':0', ':0']);
            expect(svc.setExtraHabilidad(claveDeHabilidad(33, false), 'Religión')).toBeFalse();
        });

        it('una dote: si los huecos son todos de clase, a uno por elegir y sin rangos', () => {
            poner(32, 'Arcano', 4, true);
            [33, 34, 35, 36].forEach((id) => poner(id, 'Elegir', 0, true));
            darDote(autonomo());
            expect(saberes()).toEqual(['Arcano:0', 'Psiónica:2', 'Elegir:0', 'Elegir:0', 'Elegir:0']);
        });

        it('una dote que suma a toda la familia no obliga a elegir cada especialidad; la que suma a una sola, sí', () => {
            const maestro = { ...autonomo(), Id: 900, Nombre: 'Maestro del conocimiento', Habilidades_otorgadas: [32, 33, 34, 35, 36]
                .map((id, i) => ({ Id_habilidad: id, Habilidad: `Saber ${i + 1}`, Id_extra: null, Extra: null, Extra_comodin: null, Rangos: 1, Custom: false })) };
            const pendientes = () => [32, 33, 34, 35, 36].filter((id) => svc.esExtraHabilidadPendienteParaSesion(con(id)));
            darDote(maestro);
            svc.iniciarDistribucionHabilidadesPorClase(crearClaseBase({ Id: 80, Nombre: 'Guerrero', Puntos_habilidad: { Id: 1, Valor: 2 } }));
            expect(saberes().map((x) => x.split(':')[1])).toEqual(['1', '1', '1', '1', '1']);
            expect(pendientes()).toEqual([]);
            con(33).Rangos = 1;
            expect(pendientes()).toEqual([33]);
            con(33).Rangos = 0;
            darDote({ ...autonomo({ Id_extra: null, Extra: null }), Id: 901, Nombre: 'Un Saber a elegir' });
            expect(pendientes()).toEqual([32]);
        });

        describe('los cinco Saberes de clase de un mago', () => {
            const MAGO = crearClaseBase({ Id: 9, Nombre: 'Mago', Puntos_habilidad: { Id: 1, Valor: 2 }, Habilidades: {
                Base: [32, 33, 34, 35, 36].map((id, i) => ({ Id_habilidad: id, Habilidad: `Saber ${i + 1}`, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir' })), Custom: [] } } as any);
            const DRUIDA = crearClaseBase({ Id: 5, Nombre: 'Druida', Puntos_habilidad: { Id: 1, Valor: 2 }, Habilidades: {
                Base: [{ Id_habilidad: 32, Habilidad: 'Saber 1', Id_extra: 57, Extra: 'Naturaleza' }], Custom: [] } } as any);
            const nivel = (clase: Clase) => {
                expect(svc.aplicarSiguienteNivelClase(clase).aplicado).toBeTrue();
                svc.iniciarDistribucionHabilidadesPorClase(clase);
            };
            const arcano = () => {
                svc.EstadoFlujo.habilidades.puntosRestantes = 1;
                expect(svc.ajustarRangoHabilidad(claveDeHabilidad(32, false), 1)).toBeTrue();
                expect(svc.faltaParaCerrarHabilidades().sinExtra?.Id).toBe(32);
                expect(svc.setExtraHabilidad(claveDeHabilidad(32, false), 'Arcano')).toBeTrue();
                expect(svc.cerrarDistribucionHabilidades()).not.toBeNull();
            };

            beforeEach(() => {
                svc.setCatalogoClases([MAGO, DRUIDA]);
                nivel(MAGO);
            });

            it('solo pide el que tiene rangos, y Autónomo suma a Saber (psiónica) en uno libre, que se libera sin la dote', () => {
                arcano();
                darDote(autonomo());
                svc.recalcularEfectosVentajas();
                expect(saberes().map((s) => s.replace('Elegir', ''))).toEqual(['Arcano:0', 'Psiónica:2', ':0', ':0', ':0']);
                expect(con(33).Clasea).toBeTrue();
                expect(svc.quitarDoteDeLaFicha(485, 0, 'Nivel 1')).toBeTrue();
                svc.recalcularEfectosVentajas();
                expect(saberes().map((s) => s.replace('Elegir', ''))).toEqual(['Arcano:0', ':0', ':0', ':0', ':0']);
                expect(con(33).Extra_bloqueado).toBeFalse();
            });

            it('al hacerse druida, Saber (naturaleza) toma uno libre y le cuesta 1 punto', () => {
                arcano();
                nivel(DRUIDA);
                expect(saberes().map((s) => s.replace('Elegir', ''))).toEqual(['Arcano:0', 'Naturaleza:0', ':0', ':0', ':0']);
                expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(33, false))).toBe(1);
                expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(32, false))).toBe(2);
                expect(svc.faltaParaCerrarHabilidades().sinExtra).toBeNull();
            });
        });

        it('una dote: sin huecos no pisa otra especialidad ni suma a otra, y queda apuntado con la suya', () => {
            ['Arcano', 'Historia', 'Naturaleza', 'Los planos', 'Religión'].forEach((extra, i) => poner(32 + i, extra));
            const comprobar = () => {
                expect(saberes()).toEqual(['Arcano:0', 'Historia:0', 'Naturaleza:0', 'Los planos:0', 'Religión:0']);
                expect(con(32).Varios).toBe('Dote: Autónomo +2 a Saber (psiónica)');
            };
            darDote(autonomo());
            comprobar();
            svc.recalcularEfectosVentajas();
            comprobar();
        });

        it('sin especialidad, o con cualquiera, a la habilidad que nombra', () => {
            [{ Id_extra: -1, Extra: null }, { Id_extra: null, Extra: 'Cualquiera', Extra_comodin: 'cualquiera' }].forEach((otorgada) => {
                elegirRaza();
                poner(32, 'Arcano', 4);
                darDote(autonomo(otorgada));
                svc.recalcularEfectosVentajas();
                expect(saberes()).withContext(JSON.stringify(otorgada)).toEqual(['Arcano:2', ':0', ':0', ':0', ':0']);
            });
        });

        it('la raza: el +2 del gnomo a Artesanía (alquimia) no cambia la especialidad de la primera Artesanía', () => {
            elegirRaza({ Habilidades: { Base: [], Custom: [] }, Raciales: [{
                Id: 24, Nombre: '+2 a Artesanía (alquimia)', Habilidades: { Base: [{ Id_habilidad: 2, Habilidad: 'Artesanía 1', Id_extra: 2, Extra: 'Alquimia', Rangos: 2 }], Custom: [] },
            }] });
            expect([con(2).Extra, con(2).Rangos_varios]).toEqual(['Alquimia', 2]);
            // La ficha guardada con otra en su primer hueco (la que eligió antes de la regla).
            Object.assign(con(2), { Extra: 'Herrería', Extra_bloqueado: false, Extra_por_bonificador: false, Rangos: 3 });
            svc.recalcularEfectosVentajas();
            expect([2, 3, 4].map((id) => `${con(id).Extra}:${con(id).Rangos_varios}`)).toEqual(['Herrería:0', 'Alquimia:2', ':0']);
        });

        it('una aptitud de clase: Sentido de la naturaleza no quita el Saber (arcano) del mago que se hace druida', () => {
            poner(32, 'Arcano', 4, true);
            spyOn<any>(svc, 'especialesDeClaseDelPersonaje').and.returnValue([{ Especial: {
                Id: 31, Nombre: 'Sentido de la naturaleza', Habilidades: [{ Id_habilidad: 32, Habilidad: 'Saber 1', Id_extra: 57, Extra: 'Naturaleza', Rangos: 2 }],
            } }]);
            svc.recalcularEfectosVentajas();
            expect(saberes()).toEqual(['Arcano:0', 'Naturaleza:2', ':0', ':0', ':0']);
        });

        it('una plantilla: al hueco de la suya; al quitarla, el hueco vuelve a quedar libre', () => {
            poner(32, 'Historia', 1);
            svc.EstadoFlujo.plantillas.seleccionadas = [{ Id: 690, Nombre: 'Magíster', Habilidades: [
                { Id_habilidad: 32, Habilidad: 'Saber 1', Id_extra: 51, Extra: 'Arcano', Rangos: 10 }] } as any];
            svc.recalcularEfectosVentajas();
            expect(saberes()).toEqual(['Historia:0', 'Arcano:10', ':0', ':0', ':0']);
            svc.EstadoFlujo.plantillas.seleccionadas = [];
            svc.recalcularEfectosVentajas();
            expect(saberes()).toEqual(['Historia:0', ':0', ':0', ':0', ':0']);
            expect(con(33).Extra_bloqueado).toBeFalse();
        });
    });

    describe('una personalizada y una del catálogo con el mismo id', () => {
        // Como en `rol_dev`: la personalizada 2 es Autohipnosis y la habilidad 2, Artesanía 1. Son catálogos distintos.
        const autohipnosis = { Id_habilidad: 2, Nombre: 'Autohipnosis', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] };
        const cuchilloDelAlma = () => crearClaseBase({
            Id: 19,
            Nombre: 'Cuchillo del alma',
            Puntos_habilidad: { Id: 1, Valor: 4 },
            Habilidades: {
                Base: [{ Id_habilidad: 2, Habilidad: 'Artesanía 1' }, { Id_habilidad: 6, Habilidad: 'Avistar' }],
                Custom: [{ Id_habilidad: 2, Habilidad: 'Autohipnosis', Id_caracteristica: 5, Caracteristica: 'Sabiduría' }],
            },
        });

        function conCatalogos(): NuevoPersonajeService {
            const svc = new NuevoPersonajeService();
            svc.setCatalogoHabilidades([
                ...huecosDeFamilia('Artesanía', [2, 3, 4], EXTRAS_ARTESANIA),
                { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
            ]);
            svc.setCatalogoHabilidadesCustom([autohipnosis]);
            return svc;
        }

        const conId2 = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.Habilidades.filter((h) => h.Id === 2);
        const artesania1 = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 2 && !h.Custom);
        const deAutohipnosis = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 2 && h.Custom);

        it('el cuchillo del alma hace de clase la Autohipnosis personalizada y la Artesanía 1, cada una en su fila', () => {
            const svc = conCatalogos();
            svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
            const clase = cuchilloDelAlma();
            svc.setCatalogoClases([clase]);

            svc.aplicarSiguienteNivelClase(clase);

            expect(conId2(svc).length).toBe(2);
            expect(artesania1(svc)?.Nombre).toBe('Artesanía 1');
            expect(artesania1(svc)?.Clasea).toBeTrue();
            expect(deAutohipnosis(svc)?.Nombre).toBe('Autohipnosis');
            expect(deAutohipnosis(svc)?.Clasea).toBeTrue();
            expect(deAutohipnosis(svc)?.Car).toBe('Sabiduría');

            svc.PersonajeCreacion.Nombre = 'Cuchillo';
            const payload = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
                svc.PersonajeCreacion,
                { idAlineamiento: 1, idGenero: 1, idDeidad: 1 } as any,
            );
            expect((payload.colecciones as any).habilidades.base.find((h: any) => h.idHabilidad === 2)?.clasea).toBeTrue();
            expect((payload.colecciones as any).habilidades.custom).toEqual([jasmine.objectContaining({ idHabilidad: 2, clasea: true })]);
        });

        it('el bonificador racial a la personalizada 2 no va a la Artesanía 1', () => {
            const svc = conCatalogos();
            svc.seleccionarRaza(crearRazaConDgs({
                ...sinDgs(),
                Nombre: 'Psiónico',
                Habilidades: { Base: [], Custom: [{ Id_habilidad: 2, Habilidad: 'Autohipnosis', Cantidad: 2 }] },
            } as any));

            expect(conId2(svc).length).toBe(2);
            expect(artesania1(svc)?.Rangos_varios).toBe(0);
            expect(artesania1(svc)?.Custom).toBeFalse();
            expect(deAutohipnosis(svc)?.Rangos_varios).toBe(2);
        });

        it('en el reparto, los rangos, el coste y el extra van a la fila de su catálogo', () => {
            const svc = conCatalogos();
            svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
            const clase = cuchilloDelAlma();
            svc.setCatalogoClases([clase]);
            svc.aplicarSiguienteNivelClase(clase);
            svc.PersonajeCreacion.ModInteligencia = 0;
            svc.iniciarDistribucionHabilidadesPorClase(clase);
            svc.EstadoFlujo.habilidades.puntosRestantes = 10;
            const claveAutohipnosis = claveDeHabilidad(2, true);
            const claveArtesania = claveDeHabilidad(2, false);

            expect(svc.obtenerCosteRangoHabilidad(claveAutohipnosis)).toBe(1);
            expect(svc.ajustarRangoHabilidad(claveAutohipnosis, 2)).toBeTrue();
            expect(deAutohipnosis(svc)?.Rangos).toBe(2);
            expect(artesania1(svc)?.Rangos).toBe(0);

            expect(svc.setExtraHabilidad(claveAutohipnosis, 'Alquimia')).toBeFalse();
            expect(svc.setExtraHabilidad(claveArtesania, 'Alquimia')).toBeTrue();
            expect(artesania1(svc)?.Extra).toBe('Alquimia');
            expect(deAutohipnosis(svc)?.Extra).toBe('');

            // El suelo de cada una es el suyo: la Artesanía 1 no tiene rangos nuevos que bajar.
            expect(svc.ajustarRangoHabilidad(claveArtesania, -1)).toBeFalse();
            expect(svc.ajustarRangoHabilidad(claveAutohipnosis, -1)).toBeTrue();
            expect(deAutohipnosis(svc)?.Rangos).toBe(1);
            expect(svc.EstadoFlujo.habilidades.puntosRestantes).toBe(9);
        });

        it('con DG raciales, la personalizada de la raza es de clase para sus puntos y la Artesanía 1 no', () => {
            const svc = conCatalogos();
            svc.seleccionarRaza(crearRazaConDgs({
                Habilidades: { Base: [], Custom: [{ Id_habilidad: 2, Habilidad: 'Autohipnosis', Cantidad: 0 }] },
            } as any));

            expect(svc.iniciarDistribucionHabilidadesPorRazaDG()).toBeTrue();
            expect(svc.EstadoFlujo.habilidades.classSkillTemporales).toEqual([claveDeHabilidad(2, true)]);
            expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(2, true))).toBeTrue();
            expect(svc.esHabilidadClaseaEfectiva(claveDeHabilidad(2, false))).toBeFalse();
            expect(svc.obtenerCosteRangoHabilidad(claveDeHabilidad(2, false))).toBe(2);
        });

        it('el extra de habilidad de una dote (Soltura con una habilidad) es del catálogo: no va a la personalizada', () => {
            const svc = conCatalogos();
            svc.seleccionarRaza(crearRazaConDgs(sinDgs()));
            svc.PersonajeCreacion.Habilidades.unshift({
                Id: 2, Nombre: 'Autohipnosis', Clasea: false, Car: 'Sabiduría', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '',
                Custom: true, Bonos_varios: [],
            } as any);
            const soltura = {
                Id: 900, Nombre: 'Soltura con una habilidad', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
                Modificadores: { Habilidad: 3 }, Extras_soportados: { Extra_habilidad: true },
            } as any;

            (svc as any).aplicarModificadoresDote(soltura, 'Dote: Soltura con una habilidad', 2, 'Artesanía 1');

            expect(artesania1(svc)?.Rangos_varios).toBe(3);
            expect(deAutohipnosis(svc)?.Rangos_varios).toBe(0);
        });
    });
});

describe('NuevoPersonajeService (tipo y subtipos derivados)', () => {
    function crearTipo(id: number, nombre: string): TipoCriatura {
        return {
            Id: id,
            Nombre: nombre,
            Descripcion: `Tipo ${nombre}`,
            Manual: 'Manual test',
            Id_tipo_dado: 1,
            Tipo_dado: 8,
            Id_ataque: 1,
            Id_fortaleza: 1,
            Id_reflejos: 1,
            Id_voluntad: 1,
            Id_puntos_habilidad: 1,
            Come: true,
            Respira: true,
            Duerme: true,
            Recibe_criticos: true,
            Puede_ser_flanqueado: true,
            Pierde_constitucion: false,
            Limite_inteligencia: 0,
            Tesoro: 'Normal',
            Id_alineamiento: 0,
            Rasgos: [],
            Oficial: true,
        };
    }

    function crearRazaMock(tipo: TipoCriatura, subtipos: { Id: number; Nombre: string; }[]): Raza {
        return {
            Id: 1,
            Nombre: 'Raza base',
            Alineamiento: {
                Basico: { Nombre: 'Neutral autentico' },
            },
            Tipo_criatura: tipo,
            Subtipos: subtipos,
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Edad_adulto: 20,
            Altura_rango_inf: 1.7,
            Peso_rango_inf: 65,
            Heredada: false,
            Raciales: [],
            Habilidades: { Base: [], Custom: [] },
        } as unknown as Raza;
    }

    function crearPlantillaMock(partial?: Partial<Plantilla>): Plantilla {
        return {
            Id: 100,
            Nombre: 'Plantilla test',
            Descripcion: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
            Tamano: { Id: 0, Nombre: '-', Modificador: 0, Modificador_presa: 0 },
            Tipo_dado: { Id_tipo_dado: 0, Nombre: '' },
            Actualiza_dg: false,
            Modificacion_dg: { Id_paso_modificacion: 0, Nombre: '' },
            Modificacion_tamano: { Id_paso_modificacion: 0, Nombre: '' },
            Iniciativa: 0,
            Velocidades: '',
            Ca: '',
            Ataque_base: 0,
            Presa: 0,
            Ataques: '',
            Ataque_completo: '',
            Reduccion_dano: '',
            Resistencia_conjuros: '',
            Resistencia_elemental: '',
            Fortaleza: 0,
            Reflejos: 0,
            Voluntad: 0,
            Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
            Modificadores_forma_animal: { Fuerza: 0, Destreza: 0, Constitucion: 0 },
            Minimos_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
            Ajuste_nivel: 0,
            Licantronia_dg: { Id_dado: 0, Dado: '', Multiplicador: 0, Suma: 0 },
            Cd: 0,
            Puntos_habilidad: { Suma: 0, Suma_fija: 0 },
            Nacimiento: false,
            Movimientos: { Correr: 0, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
            Maniobrabilidad: {
                Id: 0,
                Nombre: '',
                Velocidad_avance: '',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '',
                Rotacion: '',
                Giro_max: '',
                Angulo_ascenso: '',
                Velocidad_ascenso: '',
                Angulo_descenso: '',
                Descenso_ascenso: 0,
            },
            Alineamiento: {
                Id: 0,
                Basico: { Id_basico: 0, Nombre: '' },
                Ley: { Id_ley: 0, Nombre: '' },
                Moral: { Id_moral: 0, Nombre: '' },
                Prioridad: { Id_prioridad: 0, Nombre: '' },
                Descripcion: '',
            },
            Entorno: null,
            Organizacion: null,
            Vd: null,
            Tesoro: null,
            Avance: null,
            Nombre_original: null,
            Traducido: false,
            Oficial: true,
            Dotes: [],
            Subtipos: [],
            Habilidades: [],
            Sortilegas: [],
            Raciales: [],
            Ataques_especiales: [],
            Prerrequisitos_flags: {
                actitud_requerido: false,
                actitud_prohibido: false,
                alineamiento_requerido: false,
                caracteristica: false,
                criaturas_compatibles: false,
            },
            Prerrequisitos: {
                actitud_requerido: [],
                actitud_prohibido: [],
                alineamiento_requerido: [],
                caracteristica: [],
                criaturas_compatibles: [],
            },
            Compatibilidad_tipos: [],
            ...partial,
        };
    }

    it('seleccionarRaza fija tipo y subtipos base', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        expect(svc.PersonajeCreacion.Tipo_criatura.Id).toBe(1);
        expect(svc.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Humanoide');
        expect(svc.PersonajeCreacion.Subtipos).toEqual([{ Id: 11, Nombre: 'Humano' }]);
    });

    it('seleccionarRaza incorpora plantillas por subtipo como confirmadas no removibles', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const celestial = crearPlantillaMock({ Id: 20, Nombre: 'Celestial', Nacimiento: true });
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.setPlantillasDisponibles([celestial]);
        const raza = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 12, Nombre: 'Arconte' }]),
            Plantillas_por_subtipo: [{
                Subtipo: { Id: 12, Nombre: 'Arconte' },
                Plantillas: [{ Id: 20, Nombre: 'Celestial' }],
            }],
        } as Raza;

        svc.seleccionarRaza(raza);

        expect(svc.EstadoFlujo.plantillas.seleccionadas.map((p) => p.Id)).toEqual([20]);
        expect(svc.esPlantillaConfirmada(20)).toBeTrue();
        expect(svc.esPlantillaOtorgadaPorRaza(20)).toBeTrue();
        expect(svc.EstadoFlujo.plantillas.heredadaActiva).toBeTrue();

        svc.quitarPlantillaSeleccion(20);
        expect(svc.EstadoFlujo.plantillas.seleccionadas.map((p) => p.Id)).toEqual([20]);

        svc.limpiarPlantillasSeleccion();
        expect(svc.EstadoFlujo.plantillas.seleccionadas.map((p) => p.Id)).toEqual([20]);
    });

    it('resuelve plantillas por subtipo cuando el catalogo llega despues de seleccionar raza', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        const raza = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 12, Nombre: 'Arconte' }]),
            Plantillas_por_subtipo: [{
                Subtipo: { Id: 12, Nombre: 'Arconte' },
                Plantillas: [{ Id: 20, Nombre: 'Celestial' }],
            }],
        } as Raza;

        svc.seleccionarRaza(raza);

        expect(svc.EstadoFlujo.plantillas.seleccionadas).toEqual([]);
        expect(svc.EstadoFlujo.plantillas.otorgadasRazaPendientes).toEqual([{ Id: 20, Nombre: 'Celestial', Descripcion: '' }]);

        svc.setPlantillasDisponibles([crearPlantillaMock({ Id: 20, Nombre: 'Celestial', Nacimiento: true })]);

        expect(svc.EstadoFlujo.plantillas.seleccionadas.map((p) => p.Id)).toEqual([20]);
        expect(svc.EstadoFlujo.plantillas.otorgadasRazaPendientes).toEqual([]);
        expect(svc.esPlantillaConfirmada(20)).toBeTrue();
    });

    it('seleccionarRaza mutada sin base no aplica cambios', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const mutada = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]),
            Id: 77,
            Nombre: 'Mutada',
            Mutada: true,
            Mutacion: { Es_mutada: true },
        } as unknown as Raza;

        const aplicado = svc.seleccionarRaza(mutada);

        expect(aplicado).toBeFalse();
        expect(svc.RazaSeleccionada).toBeNull();
        expect(svc.PersonajeCreacion.Raza.Id).toBe(0);
        expect(svc.PersonajeCreacion.RazaBase).toBeNull();
    });

    it('seleccionarRaza mutada aplica la raza que combina la API y guarda su base aparte', () => {
        // La prole de Bahamut sobre cuatro bases, como la dan `GET /razas/21/sobre/{idBase}` y `GET /razas/{idBase}`
        // (datos de `rol_dev`): la web no combina; aplica lo que llega (fase 2 de las razas mutadas). Desde la fase 4,
        // como en *Races of the Dragon*, pág. 10: los ajustes de la base más +2 Con −2 Des, sin los rasgos raciales de la
        // base, con sus idiomas más el Dracónico y sin sumar a la CA el +2 de esquiva contra dragones (es un rasgo).
        const esperado: Record<string, { tamano: string; ajuste: number; dgs: number; espacio: number }> = {
            '5': { tamano: 'Pequeño', ajuste: 0, dgs: 0, espacio: 5 },
            '18': { tamano: 'Mediano', ajuste: 1, dgs: 2, espacio: 5 },
            '308': { tamano: 'Mediano', ajuste: 2, dgs: 0, espacio: 5 },
            '26': { tamano: 'Grande', ajuste: 1, dgs: 0, espacio: 10 },
        };
        const prole = normalizeRazaApi(RAZAS_API['21']);
        const esquiva = prole.Raciales.find((r) => r.Nombre === 'Esquiva contra dragones (prole de Bahamut)')?.Id ?? 0;
        expect(esquiva).toBeGreaterThan(0);
        Object.entries(esperado).forEach(([idBase, cifras]) => {
            const svc = new NuevoPersonajeService();
            svc.setCatalogoTiposCriatura([crearTipo(11, 'Humanoide')]);
            const combinada = normalizeRazaApi(PROLE_SOBRE_API[idBase]);
            const base = normalizeRazaApi(RAZAS_API[idBase]);

            // La prole tiene los tres aspectos dracónicos como raciales opcionales (grupo 1): se elige el corazón.
            expect(svc.seleccionarRaza(combinada, base, { 1: 'id:34' })).withContext(idBase).toBeTrue();

            const pj = svc.PersonajeCreacion;
            const raza = svc.RazaSeleccionada as Raza;
            expect([pj.Raza.Id, pj.RazaBase?.Id]).withContext(idBase).toEqual([21, Number(idBase)]);
            expect([raza.Tamano?.Nombre, raza.Ajuste_nivel, raza.Dgs_adicionales.Cantidad, raza.Espacio])
                .withContext(idBase).toEqual([cifras.tamano, cifras.ajuste, cifras.dgs, cifras.espacio]);
            expect(pj.Correr).withContext(idBase).toBe(base.Correr);
            expect(pj.Raciales.map((r) => r.Id)).withContext(idBase).toEqual([168, esquiva, 34]);
            expect(pj.Idiomas.map((i) => i.Nombre)).withContext(idBase)
                .toEqual([...(base.Idiomas ?? []).map((i) => i.Nombre), 'Dracónico']);
            const sumados = Object.fromEntries(Object.entries(base.Modificadores)
                .map(([c, v]) => [c, Number(v ?? 0) + Number(prole.Modificadores[c as keyof typeof prole.Modificadores] ?? 0)]));
            expect(raza.Modificadores).withContext(idBase).toEqual(sumados as any);
            expect(raza.Varios_armadura).withContext(idBase).toBe(0);
        });
    });

    it('un idioma automático de la raza no se ofrece como adicional (el Dracónico del drow prole de Bahamut)', () => {
        // `GET /razas/21/sobre/308` de `rol_dev`: el Dracónico es automático (lo une la prole) y está también en los
        // adicionales que hereda del drow. La creación lo deja en la lista de su raza, pero el selector no lo ofrece: ya lo
        // sabe (el componente le pasa los idiomas del personaje como ya elegidos, `idiomasSeleccionadosParaSelector`).
        const svc = new NuevoPersonajeService();
        svc.setCatalogoTiposCriatura([crearTipo(11, 'Humanoide')]);
        const combinada = normalizeRazaApi(PROLE_SOBRE_API['308']);
        expect(svc.seleccionarRaza(combinada, normalizeRazaApi(RAZAS_API['308']), { 1: 'id:34' })).toBeTrue();
        const pj = svc.PersonajeCreacion;
        expect(pj.Idiomas.map((i) => i.Nombre)).toContain('Dracónico');
        const catalogo = [...(PROLE_SOBRE_API['308'].Idiomas ?? []), ...(PROLE_SOBRE_API['308'].Idiomas_adicionales ?? [])]
            .map((idioma: any) => ({ Id: idioma.Id, Nombre: idioma.Nombre, Descripcion: '', Secreto: false, Oficial: true }));
        const permitidos = svc.filtrarIdiomasAdicionalesPermitidos(catalogo as any);
        expect(permitidos.map((i) => i.Nombre)).toContain('Dracónico');

        const selector = new SelectorIdiomaModalComponent();
        selector.idiomas = permitidos;
        selector.idiomasYaSeleccionados = pj.Idiomas.map((i) => i.Nombre);
        expect(selector.idiomasDisponibles.map((i) => i.Nombre)).toEqual(['Abisal', 'Acuano', 'Gnomo', 'Trasgo']);
    });

    it('seleccionarRaza requiere resolver grupos de raciales opcionales', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const raza = {
            ...crearRazaMock(tipoHumanoide, []),
            Id: 40,
            Nombre: 'Prole de bahamut',
            Raciales: [
                createRacialPlaceholder('Vision en la oscuridad', 1),
                {
                    ...createRacialPlaceholder('Linaje de cobre', 2),
                    Opcional: 1,
                },
                {
                    ...createRacialPlaceholder('Linaje de plata', 3),
                    Opcional: 1,
                },
            ],
        } as unknown as Raza;

        const sinSeleccion = svc.seleccionarRaza(raza);
        expect(sinSeleccion).toBeFalse();
        expect(svc.RazaSeleccionada).toBeNull();

        const aplicado = svc.seleccionarRaza(raza, null, { 1: 'id:3' });
        expect(aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.Raciales.map((r) => r.Id)).toEqual([1, 3]);
    });

    it('seleccionar una raza no mutada limpia RazaBase tras una mutada', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);

        const base = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]),
            Id: 10,
            Nombre: 'Humano base',
        } as unknown as Raza;
        const mutada = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 12, Nombre: 'Celestial' }]),
            Id: 20,
            Nombre: 'Mutada',
            Mutada: true,
            Mutacion: { Es_mutada: true },
        } as unknown as Raza;
        const noMutada = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 13, Nombre: 'Terrestre' }]),
            Id: 30,
            Nombre: 'Enano',
            Mutada: false,
            Mutacion: { Es_mutada: false },
        } as unknown as Raza;

        svc.seleccionarRaza(mutada, base);
        expect(svc.PersonajeCreacion.RazaBase?.Id).toBe(10);

        svc.seleccionarRaza(noMutada);
        expect(svc.PersonajeCreacion.Raza.Id).toBe(30);
        expect(svc.PersonajeCreacion.RazaBase).toBeNull();
    });

    it('mutada + base + opcionales aplica la raza combinada y conserva RazaBase', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);

        const base = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]),
            Id: 10,
            Nombre: 'Humano base',
            Raciales: [createRacialPlaceholder('Base obligatoria', 1)],
        } as unknown as Raza;
        // Ya combinada por la API (`GET /razas/{id}/sobre/{idBase}`): los raciales de la base y los de la mutada.
        const mutada = {
            ...crearRazaMock(tipoHumanoide, [{ Id: 12, Nombre: 'Sangre de dragon' }]),
            Id: 20,
            Nombre: 'Prole de bahamut',
            Mutada: true,
            Mutacion: { Es_mutada: true },
            Raciales: [
                createRacialPlaceholder('Base obligatoria', 1),
                { ...createRacialPlaceholder('Linaje de cobre', 2), Opcional: 1 },
                { ...createRacialPlaceholder('Linaje de plata', 3), Opcional: 1 },
            ],
        } as unknown as Raza;

        const aplicado = svc.seleccionarRaza(mutada, base, { 1: 'id:2' });

        expect(aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.RazaBase?.Id).toBe(10);
        expect(svc.PersonajeCreacion.Raza.Id).toBe(20);
        expect(svc.PersonajeCreacion.Raciales.map((r) => r.Id)).toEqual([1, 2]);
    });

    it('agregar plantilla que cambia tipo actualiza Personaje.Tipo_criatura', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const tipoExterno = crearTipo(5, 'Extraplanar');
        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoExterno]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 201,
            Nombre: 'Medio celestial',
            Compatibilidad_tipos: [{
                Id_tipo_comp: 1,
                Id_tipo_nuevo: 5,
                Tipo_comp: 'Humanoide',
                Tipo_nuevo: 'Extraplanar',
                Opcional: 0,
            }],
        }));

        expect(svc.PersonajeCreacion.Tipo_criatura.Id).toBe(5);
        expect(svc.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Extraplanar');
        expect(svc.EstadoFlujo.plantillas.tipoCriaturaSimulada.Id).toBe(5);
    });

    it('un humano fantasma (La senda de los fantasmas) es ajeno sin «sin alma» ni la visión en la oscuridad del ajeno', () => {
        // Los datos de `rol_dev`: el tipo ajeno (2) con sus dos rasgos y la plantilla 207, humanoide (11) → ajeno, que los quita.
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(11, 'Humanoide');
        const vision = { Id: 9, Nombre: "Visión en la oscuridad 60'", Descripcion: '', Oficial: true };
        const sinAlma = { Id: 13, Nombre: 'Sin alma (ajenos)', Descripcion: 'Cuando muere un ajeno, no se libera alma alguna.', Oficial: true };
        const tipoAjeno = { ...crearTipo(2, 'Ajeno'), Rasgos: [vision, sinAlma] } as TipoCriatura;
        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoAjeno]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));
        const compatibilidad = [{ Id_tipo_comp: 11, Id_tipo_nuevo: 2, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Ajeno', Opcional: 0 }];

        // Antes: una plantilla que no quita nada da los dos rasgos del ajeno.
        svc.agregarPlantillaSeleccion(crearPlantillaMock({ Id: 300, Nombre: 'Ajeno de prueba', Compatibilidad_tipos: compatibilidad }));
        expect(svc.PersonajeCreacion.Tipo_criatura.Rasgos.map((r) => r.Id)).toEqual([9, 13]);
        svc.quitarPlantillaSeleccion(300);

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 207,
            Nombre: 'Fantasma (La senda de los fantasmas)',
            Compatibilidad_tipos: compatibilidad,
            Rasgos_tipo_quitados: [{ Id: 9, Nombre: "Visión en la oscuridad 60'" }, { Id: 13, Nombre: 'Sin alma (ajenos)' }],
        }));
        expect(svc.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Ajeno');
        expect(svc.PersonajeCreacion.Tipo_criatura.Rasgos).toEqual([]);

        svc.quitarPlantillaSeleccion(207);
        expect(svc.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Humanoide');
    });

    it('subtipos: acumulativos con union deduplicada y restauracion al quitar', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        const plantillaA = crearPlantillaMock({
            Id: 301,
            Nombre: 'Tocada por fuego',
            Subtipos: [{ Id: 21, Nombre: 'Fuego' }],
        });
        const plantillaB = crearPlantillaMock({
            Id: 302,
            Nombre: 'Tocada por frio',
            Subtipos: [{ Id: 22, Nombre: 'Frio' }],
        });

        svc.agregarPlantillaSeleccion(plantillaA);
        expect(svc.PersonajeCreacion.Subtipos).toEqual([
            { Id: 11, Nombre: 'Humano' },
            { Id: 21, Nombre: 'Fuego' },
        ]);

        svc.agregarPlantillaSeleccion(plantillaB);
        expect(svc.PersonajeCreacion.Subtipos).toEqual([
            { Id: 11, Nombre: 'Humano' },
            { Id: 21, Nombre: 'Fuego' },
            { Id: 22, Nombre: 'Frio' },
        ]);

        svc.quitarPlantillaSeleccion(302);
        expect(svc.PersonajeCreacion.Subtipos).toEqual([
            { Id: 11, Nombre: 'Humano' },
            { Id: 21, Nombre: 'Fuego' },
        ]);
    });

    it('el contexto de las plantillas da el tamaño con los pasos de las ya elegidas, los DG totales y los subtipos de raza y plantillas', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.setCatalogoTamanos([
            { Id: 4, Nombre: 'Pequeño', Modificador: 1, Modificador_presa: -4 },
            { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
            { Id: 6, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 },
        ] as any);
        const raza = crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]);
        (raza as any).Tamano = { Id: 5, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 };
        svc.seleccionarRaza(raza);

        expect(svc.getContextoRequisitosPlantillas().tamanoId).toBe(5);
        expect(svc.getContextoRequisitosPlantillas().subtipos).toEqual([{ id: 11, nombre: 'Humano' }]);

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 303,
            Nombre: 'Gigante de fuego',
            Modificacion_tamano: { Id_paso_modificacion: 1, Nombre: '+1' },
            Subtipos: [{ Id: 21, Nombre: 'Fuego' }],
        }));
        const ctx = svc.getContextoRequisitosPlantillas();

        expect(ctx.tamanoId).toBe(6);
        expect(ctx.subtipos).toEqual([{ id: 11, nombre: 'Humano' }, { id: 21, nombre: 'Fuego' }]);
        expect(ctx.dgTotal).toBe(0);
    });

    it('plantillas confirmadas no se pueden quitar', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        const plantilla = crearPlantillaMock({
            Id: 333,
            Nombre: 'Fijada',
        });
        svc.agregarPlantillaSeleccion(plantilla);
        svc.confirmarSeleccionActualPlantillas();

        svc.quitarPlantillaSeleccion(plantilla.Id);
        expect(svc.PersonajeCreacion.Plantillas.some((p) => p.Id === plantilla.Id)).toBeTrue();
        expect(svc.esPlantillaConfirmada(plantilla.Id)).toBeTrue();
    });

    it('retornoFinNivelPendiente de plantillas se consume una sola vez', () => {
        const svc = new NuevoPersonajeService();

        expect(svc.EstadoFlujo.plantillas.retornoFinNivelPendiente).toBeFalse();

        svc.setRetornoFinNivelPendientePlantillas(true);
        expect(svc.EstadoFlujo.plantillas.retornoFinNivelPendiente).toBeTrue();
        expect(svc.consumirRetornoFinNivelPendientePlantillas()).toBeTrue();
        expect(svc.EstadoFlujo.plantillas.retornoFinNivelPendiente).toBeFalse();
        expect(svc.consumirRetornoFinNivelPendientePlantillas()).toBeFalse();
    });

    it('limpiar selección elimina solo plantillas no confirmadas', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        const plantillaFijada = crearPlantillaMock({
            Id: 334,
            Nombre: 'Fijada',
        });
        const plantillaTemporal = crearPlantillaMock({
            Id: 335,
            Nombre: 'Temporal',
        });

        svc.agregarPlantillaSeleccion(plantillaFijada);
        svc.confirmarSeleccionActualPlantillas();
        svc.agregarPlantillaSeleccion(plantillaTemporal);

        svc.limpiarPlantillasSeleccion();
        const idsRestantes = svc.PersonajeCreacion.Plantillas.map((p) => p.Id);
        expect(idsRestantes).toContain(plantillaFijada.Id);
        expect(idsRestantes).not.toContain(plantillaTemporal.Id);
    });

    it('reaplica dotes automáticas de plantilla sin duplicarlas y las retira al quitar la plantilla', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        const plantilla = crearPlantillaMock({
            Id: 930,
            Nombre: 'Licántropo (lince) [nacido]',
            Dotes: [{
                Dote: {
                    Id: 650,
                    Nombre: 'Alerta',
                    Descripcion: '',
                    Beneficio: '',
                    Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
                    Modificadores: {},
                },
                Contexto: {
                    Entidad: 'plantilla',
                    Id_plantilla: 930,
                    Id_extra: 0,
                    Extra: 'No aplica',
                },
            }] as any,
        });

        svc.agregarPlantillaSeleccion(plantilla);
        svc.recalcularSimulacionPlantillas();

        expect(svc.PersonajeCreacion.Dotes.filter((item) => item.Nombre === 'Alerta').length).toBe(1);
        expect(svc.PersonajeCreacion.Dotes.find((item) => item.Nombre === 'Alerta')?.Origen)
            .toBe('Licántropo (lince) [nacido]');
        expect(svc.PersonajeCreacion.DotesContextuales.filter((item) => item.Dote?.Id === 650).length).toBe(1);

        svc.quitarPlantillaSeleccion(930);

        expect(svc.PersonajeCreacion.Dotes.some((item) => item.Nombre === 'Alerta')).toBeFalse();
        expect(svc.PersonajeCreacion.DotesContextuales.some((item) => item.Dote?.Id === 650)).toBeFalse();
    });

    it('limpiar plantillas restaura tipo y subtipos de la raza', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const tipoExterno = crearTipo(5, 'Extraplanar');
        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoExterno]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, [{ Id: 11, Nombre: 'Humano' }]));

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 401,
            Nombre: 'Medio celestial',
            Compatibilidad_tipos: [{
                Id_tipo_comp: 1,
                Id_tipo_nuevo: 5,
                Tipo_comp: 'Humanoide',
                Tipo_nuevo: 'Extraplanar',
                Opcional: 0,
            }],
            Subtipos: [{ Id: 41, Nombre: 'Celestial' }],
        }));

        expect(svc.PersonajeCreacion.Tipo_criatura.Id).toBe(5);
        expect(svc.PersonajeCreacion.Subtipos).toEqual([
            { Id: 11, Nombre: 'Humano' },
            { Id: 41, Nombre: 'Celestial' },
        ]);

        svc.limpiarPlantillasSeleccion();
        expect(svc.PersonajeCreacion.Tipo_criatura.Id).toBe(1);
        expect(svc.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Humanoide');
        expect(svc.PersonajeCreacion.Subtipos).toEqual([{ Id: 11, Nombre: 'Humano' }]);
    });

    it('pierde Constitución al cambiar el tipo resultante a no-muerto', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const tipoNoMuerto = crearTipo(6, 'Muerto viviente');
        tipoNoMuerto.Pierde_constitucion = true;

        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoNoMuerto]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 501,
            Nombre: 'Plantilla no-muerta',
            Compatibilidad_tipos: [{
                Id_tipo_comp: 1,
                Id_tipo_nuevo: 6,
                Tipo_comp: 'Humanoide',
                Tipo_nuevo: 'Muerto viviente',
                Opcional: 0,
            }],
        }));

        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeTrue();
        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Constitucion).toBeTrue();
        expect(svc.PersonajeCreacion.Constitucion).toBe(0);
        expect(svc.PersonajeCreacion.ModConstitucion).toBe(0);
    });

    it('restaura Constitución al quitar plantilla que causaba pérdida', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const tipoNoMuerto = crearTipo(6, 'Muerto viviente');
        tipoNoMuerto.Pierde_constitucion = true;

        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoNoMuerto]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        const plantillaNoMuerta = crearPlantillaMock({
            Id: 502,
            Nombre: 'Plantilla no-muerta',
            Compatibilidad_tipos: [{
                Id_tipo_comp: 1,
                Id_tipo_nuevo: 6,
                Tipo_comp: 'Humanoide',
                Tipo_nuevo: 'Muerto viviente',
                Opcional: 0,
            }],
        });

        svc.agregarPlantillaSeleccion(plantillaNoMuerta);
        expect(svc.PersonajeCreacion.Constitucion).toBe(0);
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeTrue();
        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Constitucion).toBeTrue();

        svc.quitarPlantillaSeleccion(plantillaNoMuerta.Id);
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeFalse();
        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Constitucion).toBeFalse();
        expect(svc.PersonajeCreacion.Constitucion).toBe(13);
        expect(svc.PersonajeCreacion.ModConstitucion).toBe(1);
    });

    it('un muerto viviente suma el Carisma a Concentración, por el dato de su tipo, y vuelve a la Constitución al dejar de serlo (MM pág. 317)', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const tipoNoMuerto = crearTipo(6, 'Muerto viviente');
        tipoNoMuerto.Pierde_constitucion = true;
        tipoNoMuerto.Habilidades_caracteristica = [
            { Id_habilidad: 8, Habilidad: 'Concentración', Id_caracteristica: 6, Caracteristica: 'Carisma' },
        ];
        svc.setCatalogoTiposCriatura([tipoHumanoide, tipoNoMuerto]);
        svc.setCatalogoHabilidades([
            { Id_habilidad: 8, Nombre: 'Concentración', Id_caracteristica: 3, Caracteristica: 'Constitución', Extras: [] } as any,
            { Id_habilidad: 9, Nombre: 'Diplomacia', Id_caracteristica: 6, Caracteristica: 'Carisma', Extras: [] } as any,
        ]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 14, Inteligencia: 10, Sabiduria: 10, Carisma: 16 });
        const concentracion = () => svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 8)!;

        expect([concentracion().Car, concentracion().Mod_car]).toEqual(['Constitución', 2]);

        const plantilla = crearPlantillaMock({
            Id: 503,
            Nombre: 'Plantilla no-muerta',
            Compatibilidad_tipos: [{ Id_tipo_comp: 1, Id_tipo_nuevo: 6, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Muerto viviente', Opcional: 0 }],
        });
        svc.agregarPlantillaSeleccion(plantilla);
        expect([concentracion().Car, concentracion().Mod_car]).toEqual(['Carisma', 3]);
        // Las demás, con la suya.
        expect(svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 9)?.Car).toBe('Carisma');

        svc.quitarPlantillaSeleccion(plantilla.Id);
        expect([concentracion().Car, concentracion().Mod_car]).toEqual(['Constitución', 2]);
    });

    it('el constructo viviente conserva la Constitución aunque su tipo no la tenga (el forjado, ECS pág. 17)', () => {
        const svc = new NuevoPersonajeService();
        const tipoConstructo = crearTipo(6, 'Constructo');
        tipoConstructo.Pierde_constitucion = true;
        svc.setCatalogoTiposCriatura([tipoConstructo]);
        svc.setCatalogoSubtipos([
            { Id: 70, Nombre: 'constructo viviente', Conserva_constitucion: true } as any,
            { Id: 71, Nombre: 'otro', Conserva_constitucion: false } as any,
        ]);
        const caracteristicas = { Fuerza: 14, Destreza: 12, Constitucion: 15, Inteligencia: 10, Sabiduria: 11, Carisma: 9 };

        svc.seleccionarRaza(crearRazaMock(tipoConstructo, [{ Id: 70, Nombre: 'constructo viviente' }]));
        svc.aplicarCaracteristicasGeneradas(caracteristicas);
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeFalse();
        expect(svc.PersonajeCreacion.Constitucion).toBe(15);
        expect(svc.PersonajeCreacion.ModConstitucion).toBe(2);

        // El mismo tipo sin ese subtipo la pierde.
        svc.seleccionarRaza(crearRazaMock(tipoConstructo, [{ Id: 71, Nombre: 'otro' }]));
        svc.aplicarCaracteristicasGeneradas(caracteristicas);
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeTrue();
        expect(svc.PersonajeCreacion.Constitucion).toBe(0);
    });

    it('interpreta Pierde_constitucion=1 como activo', () => {
        const svc = new NuevoPersonajeService();
        const tipoNoMuerto = {
            ...crearTipo(6, 'Muerto viviente'),
            Pierde_constitucion: 1 as unknown as boolean,
        };

        svc.setCatalogoTiposCriatura([tipoNoMuerto as unknown as TipoCriatura]);
        svc.seleccionarRaza(crearRazaMock(tipoNoMuerto as unknown as TipoCriatura, []));
        const aplicado = svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: null,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        expect(aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeTrue();
        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Constitucion).toBeTrue();
        expect(svc.PersonajeCreacion.Constitucion).toBe(0);
        expect(svc.PersonajeCreacion.ModConstitucion).toBe(0);
    });

    it('ignora modificadores de CON mientras está perdida', () => {
        const svc = new NuevoPersonajeService();
        const tipoNoMuerto = crearTipo(6, 'Muerto viviente');
        tipoNoMuerto.Pierde_constitucion = true;
        const ventajaCon = crearVentajaBase({
            Id: 901,
            Nombre: 'Fortaleza antinatural',
            Coste: -1,
            Mejora: 2,
            Constitucion: true,
        });

        svc.setCatalogoTiposCriatura([tipoNoMuerto]);
        svc.seleccionarRaza(crearRazaMock(tipoNoMuerto, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: null,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });
        svc.setCatalogosVentajas([ventajaCon], []);
        svc.toggleVentaja(ventajaCon.Id);

        expect(svc.PersonajeCreacion.CaracteristicasVarios.Constitucion.length).toBe(1);
        expect(svc.PersonajeCreacion.Constitucion_perdida).toBeTrue();
        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Constitucion).toBeTrue();
        expect(svc.PersonajeCreacion.Constitucion).toBe(0);
        expect(svc.PersonajeCreacion.ModConstitucion).toBe(0);
    });

    it('mecanismo de perdida por clave funciona en una caracteristica distinta de CON', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        (svc as any).setCaracteristicaPerdida('Fuerza', true, 'test');
        (svc as any).aplicarCaracteristicasFinalesDesdeBase();

        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Fuerza).toBeTrue();
        expect(svc.PersonajeCreacion.Fuerza).toBe(0);
        expect(svc.PersonajeCreacion.ModFuerza).toBe(0);

        (svc as any).setCaracteristicaPerdida('Fuerza', false, 'test');
        (svc as any).aplicarCaracteristicasFinalesDesdeBase();

        expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Fuerza).toBeFalse();
        expect(svc.PersonajeCreacion.Fuerza).toBe(14);
        expect(svc.PersonajeCreacion.ModFuerza).toBe(2);
    });

    it('fase 2: aplica modificadores/minimos de plantilla y defensas', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        const raza = crearRazaMock(tipoHumanoide, []);
        (raza as any).Armadura_natural = 1;
        (raza as any).Varios_armadura = 0;
        (raza as any).Reduccion_dano = '5/frio';
        svc.seleccionarRaza(raza);
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 810,
            Nombre: 'Liche',
            Ataque_base: 1,
            Ca: '+5 armadura natural',
            Ca_modificadores: [{ Objetivo: 'natural', Modo: 'suma', Valor: 5 }],
            Iniciativa: 2,
            Presa: 4,
            Reduccion_dano: '15/contundente y magia',
            Resistencia_conjuros: '32',
            Resistencia_elemental: 'Frio 10',
            Modificadores_caracteristicas: {
                Fuerza: 2,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Minimos_caracteristicas: {
                Fuerza: 18,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
        }));

        expect(svc.PersonajeCreacion.Fuerza).toBe(18);
        expect(svc.PersonajeCreacion.ModFuerza).toBe(4);
        expect(svc.PersonajeCreacion.Armadura_natural).toBe(6);
        expect(svc.PersonajeCreacion.Ca).toBe(17);
        expect(svc.PersonajeCreacion.Ataque_base).toBe('+1');
        expect(svc.PersonajeCreacion.Rds.length).toBe(2);
        expect(svc.PersonajeCreacion.Rcs.length).toBe(1);
        expect(svc.PersonajeCreacion.Res.length).toBe(1);
    });

    it('fase 2: aplica NEP/experiencia/oro con ajuste de nivel de plantilla', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 811,
            Nombre: 'Liche',
            Ajuste_nivel: 4,
        }));

        expect(svc.PersonajeCreacion.NEP).toBe(4);
        expect(svc.PersonajeCreacion.Experiencia).toBe(6000);
    });

    it('fase 2: aplica alineamiento por prioridad de plantilla', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        const raza = crearRazaMock(tipoHumanoide, []);
        (raza as any).Alineamiento = {
            Basico: { Nombre: 'Legal bueno' },
        };
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.seleccionarRaza(raza);
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 812,
            Nombre: 'Liche',
            Alineamiento: {
                Id: 32,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 10, Nombre: 'Ninguna preferencia' },
                Moral: { Id_moral: 6, Nombre: 'Siempre maligno', Valor: -1, Prohibe: false, Id_prioridad: 3 },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: 'Se debe respetar a raja tabla.',
            },
        }));

        expect(svc.PersonajeCreacion.Alineamiento).toBe('Legal maligno');
    });

    it('fase 2: aplica habilidades/ataques/dado de golpe de plantilla', () => {
        const svc = new NuevoPersonajeService();
        const tipoHumanoide = crearTipo(1, 'Humanoide');
        svc.setCatalogoTiposCriatura([tipoHumanoide]);
        svc.setCatalogoHabilidades([{
            Id_habilidad: 6,
            Nombre: 'Avistar',
            Id_caracteristica: 5,
            Caracteristica: 'Sabiduria',
            Descripcion: '',
            Soporta_extra: false,
            Entrenada: false,
            Extras: [],
        }]);
        svc.seleccionarRaza(crearRazaMock(tipoHumanoide, []));
        svc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 12,
            Constitucion: 13,
            Inteligencia: 10,
            Sabiduria: 11,
            Carisma: 9,
        });

        svc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 813,
            Nombre: 'Liche',
            Tipo_dado: {
                Id_tipo_dado: 5,
                Nombre: 'd12',
            },
            Habilidades: [{
                Id_habilidad: 6,
                Habilidad: 'Avistar',
                Id_caracteristica: 5,
                Caracteristica: 'Sabiduria',
                Descripcion: '',
                Soporta_extra: false,
                Entrenada: false,
                Id_extra: -1,
                Extra: '-',
                Rangos: 8,
                Varios: 'No especifica',
            }],
            Ataques: 'Toque corruptor',
        }));

        const avistar = svc.PersonajeCreacion.Habilidades.find((h) => h.Id === 6);
        expect(avistar?.Rangos_varios).toBe(8);
        expect(svc.PersonajeCreacion.Dados_golpe).toBe(12);
        const ataqueRacial = svc.PersonajeCreacion.Raciales.find((r) => r.Nombre.includes('Toque corruptor'));
        expect(ataqueRacial?.Origen).toBe('Liche');
    });

    it('contarSeleccionesEnemigoPredilectoPorEspeciales cuenta las aptitudes con Otorga_enemigo_predilecto, no por su nombre', () => {
        const svc = new NuevoPersonajeService();
        const total = svc.contarSeleccionesEnemigoPredilectoPorEspeciales([
            {
                Especial: { Nombre: 'Enemigo predilecto', Otorga_enemigo_predilecto: true },
                Nivel: 1,
                Id_extra: -1,
                Extra: '',
                Opcional: 0,
                Id_interno: 1,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            },
            {
                Especial: { Nombre: 'Rastreo' },
                Nivel: 1,
                Id_extra: -1,
                Extra: '',
                Opcional: 0,
                Id_interno: 2,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            },
            {
                Especial: { Nombre: 'Enemigo predilecto (diablos)', Otorga_enemigo_predilecto: false },
                Nivel: 5,
                Id_extra: -1,
                Extra: '',
                Opcional: 0,
                Id_interno: 3,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            },
            {
                Especial: { Nombre: 'Enemigo predilecto (explorador elfo)', Otorga_enemigo_predilecto: true },
                Nivel: 10,
                Id_extra: -1,
                Extra: '',
                Opcional: 0,
                Id_interno: 4,
                Id_especial_requerido: 0,
                Id_dote_requerida: 0,
            },
        ] as any);

        expect(total).toBe(2);
    });

    it('aplicarSeleccionEnemigoPredilecto acumula +2 al repetir el mismo enemigo', () => {
        const svc = new NuevoPersonajeService();
        expect(svc.aplicarSeleccionEnemigoPredilecto({ Id: 7, Nombre: 'No muerto' })).toBeTrue();
        expect(svc.aplicarSeleccionEnemigoPredilecto({ Id: 7, Nombre: 'No muerto' })).toBeTrue();

        const enemigos = svc.getEnemigosPredilectos();
        expect(enemigos.length).toBe(1);
        expect(enemigos[0].id).toBe(7);
        expect(enemigos[0].bono).toBe(4);
        expect(enemigos[0].veces).toBe(2);
    });

    describe('resolverEnemigosPredilectos (Manual del jugador, pág. 39)', () => {
        const catalogo = [{ Id: 1, Nombre: 'Orcos' }, { Id: 2, Nombre: 'Dragones' }, { Id: 18, Nombre: 'Gigantes' }];
        const aptitud = (extra: Record<string, any> = {}) => ({
            Especial: { Nombre: 'Enemigo predilecto', Otorga_enemigo_predilecto: true }, Nivel: 1, Id_extra: -1, Extra: '', Opcional: 0,
            Id_interno: 1, Id_especial_requerido: 0, Id_dote_requerida: 0, ...extra,
        }) as any;
        const resumen = (svc: NuevoPersonajeService) => svc.getEnemigosPredilectos().map((e) => [e.id, e.veces, e.bono]).sort();

        it('la primera que gana, solo un enemigo nuevo; la siguiente, otro nuevo y +2 a uno cualquiera', async () => {
            const svc = new NuevoPersonajeService();
            const respuestas = [1, 2, 1];
            const pedidas: string[] = [];
            const ok = await svc.resolverEnemigosPredilectos([aptitud(), aptitud({ Id_interno: 2 })], catalogo, async (p) => {
                pedidas.push(`${p.modo}:${p.titulo}:${p.enemigos.map((e) => e.Id).join(',')}`);
                return respuestas.shift() ?? null;
            });

            expect(ok).toBeTrue();
            expect(pedidas).toEqual([
                'nuevo:Enemigo predilecto nuevo (1 de 2):1,2,18',
                'nuevo:Enemigo predilecto nuevo (2 de 2):1,2,18',
                'mas2:+2 a un enemigo predilecto (2 de 2):2,1',
            ]);
            expect(resumen(svc)).toEqual([[1, 2, 4], [2, 1, 2]]);
        });

        it('en la subida, con un enemigo guardado, la aptitud nueva pide uno nuevo y el +2 (también al recién elegido)', async () => {
            const svc = new NuevoPersonajeService();
            svc.PersonajeCreacion.enemigosPredilectos = [{ id: 1, nombre: 'Orcos', bono: 2, veces: 1 }];
            const respuestas = [2, 2];
            const modos: string[] = [];
            expect(await svc.resolverEnemigosPredilectos([aptitud()], catalogo, async (p) => { modos.push(p.modo); return respuestas.shift() ?? null; })).toBeTrue();
            expect(modos).toEqual(['nuevo', 'mas2']);
            expect(resumen(svc)).toEqual([[1, 1, 2], [2, 2, 4]]);
        });

        it('el enemigo nuevo no puede ser uno que ya tiene; cerrar sin elegir no aplica nada más', async () => {
            const svc = new NuevoPersonajeService();
            svc.PersonajeCreacion.enemigosPredilectos = [{ id: 1, nombre: 'Orcos', bono: 2, veces: 1 }];
            expect(await svc.resolverEnemigosPredilectos([aptitud()], catalogo, async () => 1)).toBeFalse();
            expect(await svc.resolverEnemigosPredilectos([aptitud()], catalogo, async () => null)).toBeFalse();
            expect(resumen(svc)).toEqual([[1, 1, 2]]);
        });

        it('la aptitud de enemigo fijo (el matagigantes gnomo) da +2 contra él sin preguntar ni contar como la primera', async () => {
            const svc = new NuevoPersonajeService();
            const elegir = jasmine.createSpy('elegir').and.resolveTo(null);
            expect(await svc.resolverEnemigosPredilectos([aptitud({ Id_enemigo_predilecto_fijo: 18 })], catalogo, elegir)).toBeTrue();
            expect(elegir).not.toHaveBeenCalled();
            expect(resumen(svc)).toEqual([[18, 1, 2]]);
        });

        it('la aptitud racial (el explorador elfo) ofrece los suyos de Solo_con_aptitud y les sube su paso, +3', async () => {
            const conLolth = [...catalogo, { Id: 34, Nombre: 'Siervos de Lolth', Solo_con_aptitud: true }];
            const delElfo = aptitud({
                Especial: {
                    Id: 907, Nombre: 'Enemigo predilecto (explorador elfo)', Otorga_enemigo_predilecto: true,
                    Enemigos_predilectos: [{ Id: 1, Nombre: 'Orcos', Paso: 3, Solo_con_aptitud: false },
                        { Id: 34, Nombre: 'Siervos de Lolth', Paso: 3, Solo_con_aptitud: true }],
                },
            });
            // Sin la aptitud, los siervos de Lolth no se ofrecen.
            const ofrecidos: string[] = [];
            const humano = new NuevoPersonajeService();
            expect(await humano.resolverEnemigosPredilectos([aptitud()], conLolth, async (p) => {
                ofrecidos.push(p.enemigos.map((e) => e.Id).join(','));
                return 1;
            })).toBeTrue();
            expect(ofrecidos).toEqual(['1,2,18']);
            expect(resumen(humano)).toEqual([[1, 1, 2]]);

            const svc = new NuevoPersonajeService();
            const respuestas = [34, 2, 34];
            const pedidas: string[] = [];
            expect(await svc.resolverEnemigosPredilectos([delElfo, { ...delElfo, Id_interno: 2 }], conLolth, async (p) => {
                pedidas.push(`${p.modo}:${p.titulo}:${p.enemigos.map((e) => e.Id).join(',')}:${p.pasos[34] ?? 2}`);
                return respuestas.shift() ?? null;
            })).toBeTrue();
            expect(pedidas).toEqual([
                'nuevo:Enemigo predilecto nuevo (1 de 2):1,2,18,34:3',
                'nuevo:Enemigo predilecto nuevo (2 de 2):1,2,18,34:3',
                'mas2:Sube un enemigo predilecto (2 de 2):2,34:3',
            ]);
            expect(resumen(svc)).toEqual([[2, 1, 2], [34, 2, 6]]);
            // Un reciclaje que le quita un incremento mantiene su paso.
            expect(svc.quitarSeleccionEnemigoPredilecto(34)).toBeTrue();
            expect(resumen(svc)).toEqual([[2, 1, 2], [34, 1, 3]]);
        });
    });
});

describe('NuevoPersonajeService (vida final)', () => {
    function crearTipoVida(pierdeConstitucion = false): TipoCriatura {
        return {
            Id: 1,
            Nombre: 'Humanoide',
            Descripcion: '',
            Manual: 'Manual',
            Id_tipo_dado: 1,
            Tipo_dado: 8,
            Id_ataque: 1,
            Id_fortaleza: 1,
            Id_reflejos: 1,
            Id_voluntad: 1,
            Id_puntos_habilidad: 1,
            Come: true,
            Respira: true,
            Duerme: true,
            Recibe_criticos: true,
            Puede_ser_flanqueado: true,
            Pierde_constitucion: pierdeConstitucion,
            Limite_inteligencia: 0,
            Tesoro: 'Normal',
            Id_alineamiento: 0,
            Rasgos: [],
            Oficial: true,
        };
    }

    function crearRazaVida(tipo: TipoCriatura, dgs = 1): Raza {
        return {
            Id: 1,
            Nombre: 'Raza vida',
            Ajuste_nivel: 0,
            Manual: 'Manual',
            Clase_predilecta: '',
            Modificadores: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Alineamiento: {
                Id: 0,
                Basico: { Id_basico: 0, Nombre: 'Neutral autentico' },
                Ley: { Id_ley: 0, Nombre: 'No aplica' },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
                Descripcion: '',
            },
            Oficial: true,
            Ataques_naturales: '',
            Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 } as any,
            Dgs_adicionales: {
                Cantidad: dgs,
                Dado: 'd8',
                Tipo_criatura: 'Humanoide',
                Ataque_base: 0,
                Dotes_extra: 0,
                Puntos_habilidad: 0,
                Multiplicador_puntos_habilidad: 1,
                Fortaleza: 0,
                Reflejos: 0,
                Voluntad: 0,
            },
            Reduccion_dano: '',
            Resistencia_magica: '',
            Resistencia_energia: '',
            Heredada: false,
            Mutada: false,
            Cambios_mutacion: [],
            Prerrequisitos: {
                actitud_prohibido: [],
                actitud_requerido: [],
                alineamiento_prohibido: [],
                alineamiento_requerido: [],
                tipo_criatura: [],
            },
            Armadura_natural: 0,
            Varios_armadura: 0,
            Correr: 30,
            Nadar: 0,
            Volar: 0,
            Maniobrabilidad: {
                Id: 0,
                Nombre: '-',
                Velocidad_avance: '',
                Flotar: 0,
                Volar_atras: 0,
                Contramarcha: 0,
                Giro: '',
                Rotacion: '',
                Giro_max: '',
                Angulo_ascenso: '',
                Velocidad_ascenso: '',
                Angulo_descenso: '',
                Descenso_ascenso: 0,
            },
            Trepar: 0,
            Excavar: 0,
            Altura_rango_inf: 1.6,
            Altura_rango_sup: 1.9,
            Peso_rango_inf: 50,
            Peso_rango_sup: 80,
            Edad_adulto: 20,
            Edad_mediana: 40,
            Edad_viejo: 60,
            Edad_venerable: 80,
            Espacio: 5,
            Alcance: 5,
            Tipo_criatura: tipo,
            Subtipos: [],
            Sortilegas: [],
            Raciales: [],
            Habilidades: { Base: [], Custom: [] },
            DotesContextuales: [],
            Idiomas: [],
        };
    }

    it('calcula vida con DG racial, clases y bonos de dote Pg_a/Pg_a_n: el primer DG racial va al máximo y ningún nivel de clase (GDM, pág. 172)', () => {
        const svc = new NuevoPersonajeService();
        const tipo = crearTipoVida(false);
        const raza = crearRazaVida(tipo, 2);
        const clase = crearClaseBase({
            Id: 10,
            Nombre: 'Guerrero',
            Tipo_dado: { Id: 4, Nombre: 'd10' },
        });
        const randomSpy = spyOn<any>(svc, 'randomInt').and.returnValues(5, 7, 4);

        svc.setCatalogoClases([clase]);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 2;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 2 } as any];
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: { Modificadores: { Pg_a: 3, Pg_a_n: 1 } } as any,
            Contexto: { Entidad: 'personaje', Id_personaje: 1, Id_extra: 0, Extra: 'No aplica', Origen: 'test' } as any,
        }];

        const resultado = svc.calcularVidaFinalAleatoria();

        // DG raciales d8: el primero al máximo, 8 + 2 + 1, y 5 + 2 + 1; guerrero d10: 7 + 2 + 1 y 4 + 2 + 1; Dureza +3.
        expect(randomSpy).toHaveBeenCalledTimes(3);
        expect(resultado.total).toBe(11 + 8 + 10 + 7 + 3);
        expect(resultado.maximo).toBe(11 + 11 + 13 + 13 + 3);
        expect(resultado.detalle.tiradasAleatorias).toBe(3);
        expect(resultado.detalle.bonoPlanoDotes).toBe(3);
        expect(resultado.detalle.bonoPorDadoClaseDotes).toBe(1);
    });

    it('guerrero 1 con Con 10: 10 PG, el máximo de su d10 (MJ cap. 3), no caras × 2 + 2', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 0);
        svc.setCatalogoClases([crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } })]);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(resultado.total).toBe(10);
        expect(resultado.maximo).toBe(10);
        expect(resultado.detalle.tiradasAleatorias).toBe(0);
    });

    it('guerrero 1 / mago 1 con Con 10: el máximo solo en el primer nivel del personaje (10 + 1d4)', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 0);
        svc.setCatalogoClases([
            crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } }),
            crearClaseBase({ Id: 12, Nombre: 'Mago', Tipo_dado: { Id: 1, Nombre: 'd4' } }),
        ]);
        const randomSpy = spyOn<any>(svc, 'randomInt').and.returnValue(3);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [
            { Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any,
            { Id: 12, Nombre: 'Mago', Nivel: 1 } as any,
        ];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(randomSpy).toHaveBeenCalledOnceWith(1, 4);
        expect(resultado.total).toBe(13);
        expect(resultado.maximo).toBe(14);
    });

    it('mínimo 1 PG por DG: un mago 2 con Con 3 (−4) que saca 1 en el nivel 2 gana 1, no pierde 3', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 0);
        svc.setCatalogoClases([crearClaseBase({ Id: 12, Nombre: 'Mago', Tipo_dado: { Id: 1, Nombre: 'd4' } })]);
        spyOn<any>(svc, 'randomInt').and.returnValue(1);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = -4;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 12, Nombre: 'Mago', Nivel: 2 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(resultado.total).toBe(2);
    });

    it('humano licántropo (lobo, 2 DG d8) guerrero 1: el nivel de guerrero va al máximo y los DG del lobo suman a los PG', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 0);
        svc.setCatalogoClases([crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } })]);
        const randomSpy = spyOn<any>(svc, 'randomInt').and.returnValues(3, 6);
        svc.seleccionarRaza(raza);
        svc.agregarPlantillaSeleccion({
            Id: 9,
            Nombre: 'Licántropo (lobo)',
            Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 4 },
        } as any);
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(randomSpy.calls.allArgs()).toEqual([[1, 8], [1, 8]]);
        expect(resultado.total).toBe(10 + 3 + 6);
        expect(resultado.maximo).toBe(10 + 8 + 8);
    });

    it('el ejemplo del manual: un humano de Con 11 hombre-lobo tiene sus DG de clase con Con 11 y los 2d8 del lobo con Con 15, «2d8+4» (MM 1, «Licántropo»)', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 0);
        svc.setCatalogoClases([crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } })]);
        spyOn<any>(svc, 'randomInt').and.returnValues(3, 6);
        svc.seleccionarRaza(raza);
        svc.agregarPlantillaSeleccion({
            Id: 9,
            Nombre: 'Licántropo (lobo)',
            Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 4 },
            Modificadores_forma_animal: { Fuerza: 2, Destreza: 4, Constitucion: 4 },
        } as any);
        svc.PersonajeCreacion.Constitucion = 11;
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        // Guerrero 1 al máximo con Con 11 (+0): 10. Los 2d8 del lobo con Con 15 (+2): 3 + 2 y 6 + 2. Antes: 10 + 3 + 6.
        expect(resultado.total).toBe(10 + 5 + 8);
        expect(resultado.maximo).toBe(10 + 10 + 10);
        expect(resultado.detalle.pgsConstitucionDgsPlantillas).toBe(4);
    });

    it('una dote de +1 PG por DG cuenta también los DG raciales: centauro (4 DG) guerrero 1, +5', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 4);
        svc.setCatalogoClases([crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } })]);
        spyOn<any>(svc, 'randomInt').and.returnValue(1);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any];
        const sinDote = svc.calcularVidaFinalAleatoria().total;
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: { Modificadores: { Pg_a_n: 1 } } as any,
            Contexto: { Entidad: 'personaje', Id_personaje: 1, Id_extra: 0, Extra: 'No aplica', Origen: 'test' } as any,
        }];

        expect(svc.calcularVidaFinalAleatoria().total).toBe(sinDote + 5);
    });

    it('no aplica CON cuando el tipo pierde constitucion', () => {
        const svc = new NuevoPersonajeService();
        const tipo = crearTipoVida(true);
        const raza = crearRazaVida(tipo, 0);
        const clase = crearClaseBase({
            Id: 11,
            Nombre: 'Monje',
            Tipo_dado: { Id: 3, Nombre: 'd8' },
        });

        svc.setCatalogoClases([clase]);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 5;
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Monje', Nivel: 1 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        // Monje 1 (d8): 8 PG, el máximo de su dado, sin Constitución (antes la prueba esperaba 18, caras × 2 + 2).
        expect(resultado.total).toBe(8);
        expect(resultado.maximo).toBe(8);
        expect(resultado.detalle.constitucionAplicada).toBeFalse();
        expect(resultado.detalle.modificadorConstitucion).toBe(0);
    });

    it('aplica clamp minimo de 1 a total y maximo', () => {
        const svc = new NuevoPersonajeService();
        const tipo = crearTipoVida(false);
        const raza = crearRazaVida(tipo, 0);
        const clase = crearClaseBase({
            Id: 12,
            Nombre: 'Mago',
            Tipo_dado: { Id: 1, Nombre: 'd4' },
        });

        svc.setCatalogoClases([clase]);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = -10;
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Mago', Nivel: 1 } as any];
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: { Modificadores: { Pg_a: -5 } } as any,
            Contexto: { Entidad: 'personaje', Id_personaje: 1, Id_extra: 0, Extra: 'No aplica', Origen: 'test' } as any,
        }];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(resultado.total).toBe(1);
        expect(resultado.maximo).toBe(1);
    });

    it('ogro (4 DG d8, Con 15 +2) sin clase: el primer DG racial va al máximo, 8 + 3d8 + Con × 4 (GDM, pág. 172)', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 4);
        const randomSpy = spyOn<any>(svc, 'randomInt').and.returnValues(4, 5, 6);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 2;
        svc.PersonajeCreacion.desgloseClases = [];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(randomSpy.calls.allArgs()).toEqual([[1, 8], [1, 8], [1, 8]]);
        expect(resultado.total).toBe(8 + 4 + 5 + 6 + 2 * 4);
        expect(resultado.maximo).toBe(8 * 4 + 2 * 4);
        expect(resultado.detalle.dgsRaciales).toBe(4);
    });

    it('una raza con 1 DG racial lo cambia por el primer nivel de clase: guerrero 1, 10 PG, sin el DG racial (GDM, pág. 172)', () => {
        const svc = new NuevoPersonajeService();
        const raza = crearRazaVida(crearTipoVida(false), 1);
        svc.setCatalogoClases([crearClaseBase({ Id: 10, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' } })]);
        const randomSpy = spyOn<any>(svc, 'randomInt').and.returnValue(3);
        svc.seleccionarRaza(raza);
        svc.PersonajeCreacion.ModConstitucion = 0;
        svc.PersonajeCreacion.desgloseClases = [{ Id: 10, Nombre: 'Guerrero', Nivel: 1 } as any];

        const resultado = svc.calcularVidaFinalAleatoria();

        expect(randomSpy).not.toHaveBeenCalled();
        expect(resultado.total).toBe(10);
        expect(resultado.maximo).toBe(10);
        expect(resultado.detalle.dgsRaciales).toBe(0);
        expect(resultado.detalle.flags.dgsRacialesExtra).toBeFalse();
    });

    describe('envejecimiento (MJ, tabla 6-5, pág. 109)', () => {
        // La raza de prueba: adulto a los 20, mediana edad a los 40, viejo a los 60 y venerable a los 80.
        function crearConCaracteristicas(fuerza = 14): NuevoPersonajeService {
            const svc = new NuevoPersonajeService();
            svc.seleccionarRaza(crearRazaVida(crearTipoVida(false), 0));
            svc.aplicarCaracteristicasGeneradas({
                Fuerza: fuerza, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9,
            });
            return svc;
        }

        function puntuaciones(svc: NuevoPersonajeService): number[] {
            const pj = svc.PersonajeCreacion;
            return [pj.Fuerza, pj.Destreza, pj.Constitucion, pj.Inteligencia, pj.Sabiduria, pj.Carisma];
        }

        it('de adulto no cambia nada', () => {
            const svc = crearConCaracteristicas();
            svc.PersonajeCreacion.Edad = 39;
            svc.recalcularEfectosVentajas();

            expect(puntuaciones(svc)).toEqual([14, 12, 13, 10, 11, 9]);
        });

        it('mediana edad: −1 a Fue, Des y Con y +1 a Int, Sab y Car, con su origen en el desglose', () => {
            const svc = crearConCaracteristicas();
            svc.PersonajeCreacion.Edad = 40;
            svc.recalcularEfectosVentajas();

            expect(puntuaciones(svc)).toEqual([13, 11, 12, 11, 12, 10]);
            expect(svc.PersonajeCreacion.ModConstitucion).toBe(1);
            expect(svc.PersonajeCreacion.CaracteristicasVarios.Fuerza).toContain({ valor: -1, origen: 'Envejecimiento: Mediana edad' });
            expect(svc.PersonajeCreacion.CaracteristicasVarios.Carisma).toContain({ valor: 1, origen: 'Envejecimiento: Mediana edad' });
        });

        it('los pasos se acumulan: viejo −3/+2 y venerable −6/+3, también pasada la edad venerable', () => {
            const svc = crearConCaracteristicas();
            svc.PersonajeCreacion.Edad = 60;
            svc.recalcularEfectosVentajas();
            expect(puntuaciones(svc)).toEqual([11, 9, 10, 12, 13, 11]);

            svc.PersonajeCreacion.Edad = 95;
            svc.recalcularEfectosVentajas();
            expect(puntuaciones(svc)).toEqual([8, 6, 7, 13, 14, 12]);
            expect(svc.PersonajeCreacion.CaracteristicasVarios.Destreza).toEqual([{ valor: -6, origen: 'Envejecimiento: Venerable' }]);
        });

        it('ninguna puntuación baja de 1 por envejecer', () => {
            const svc = crearConCaracteristicas(3);
            svc.PersonajeCreacion.Edad = 80;
            svc.recalcularEfectosVentajas();

            expect(svc.PersonajeCreacion.Fuerza).toBe(1);
            expect(svc.PersonajeCreacion.CaracteristicasVarios.Fuerza).toEqual([{ valor: -2, origen: 'Envejecimiento: Venerable' }]);
        });

        it('volver a una edad adulta quita el envejecimiento', () => {
            const svc = crearConCaracteristicas();
            svc.PersonajeCreacion.Edad = 80;
            svc.recalcularEfectosVentajas();
            svc.PersonajeCreacion.Edad = 25;
            svc.recalcularEfectosVentajas();

            expect(puntuaciones(svc)).toEqual([14, 12, 13, 10, 11, 9]);
        });

        it('una raza sin edades no envejece, y antes de generar las características no se aplica', () => {
            const sinEdades = new NuevoPersonajeService();
            const raza = crearRazaVida(crearTipoVida(false), 0);
            raza.Edad_adulto = 0;
            raza.Edad_mediana = 0;
            raza.Edad_viejo = 0;
            raza.Edad_venerable = 0;
            sinEdades.seleccionarRaza(raza);
            sinEdades.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            sinEdades.PersonajeCreacion.Edad = 500;
            sinEdades.recalcularEfectosVentajas();
            expect(puntuaciones(sinEdades)).toEqual([14, 12, 13, 10, 11, 9]);

            const sinGenerar = new NuevoPersonajeService();
            sinGenerar.seleccionarRaza(crearRazaVida(crearTipoVida(false), 0));
            sinGenerar.PersonajeCreacion.Edad = 90;
            sinGenerar.recalcularEfectosVentajas();
            expect(sinGenerar.PersonajeCreacion.CaracteristicasVarios.Fuerza).toEqual([]);
        });

        it('una característica perdida (sin Constitución) no envejece', () => {
            const svc = new NuevoPersonajeService();
            svc.seleccionarRaza(crearRazaVida(crearTipoVida(true), 0));
            svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: null, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
            svc.PersonajeCreacion.Edad = 40;
            svc.recalcularEfectosVentajas();

            expect(svc.PersonajeCreacion.Constitucion).toBe(0);
            expect(svc.PersonajeCreacion.CaracteristicasVarios.Constitucion).toEqual([]);
            expect(svc.PersonajeCreacion.Fuerza).toBe(13);
        });
    });
});

describe('NuevoPersonajeService (dotes repetibles con extra)', () => {
    function crearDoteRepetibleConExtras(): any {
        return {
            Id: 77,
            Nombre: 'Enfoque de arma',
            Descripcion: '',
            Beneficio: '',
            Normal: '',
            Especial: '',
            Manual: { Id: 1, Nombre: 'PHB', Pagina: 101 },
            Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }],
            Repetible: 1,
            Repetible_distinto_extra: 1,
            Repetible_comb: 0,
            Comp_arma: 0,
            Oficial: true,
            Extras_soportados: {
                Extra_arma: 1,
                Extra_armadura_armaduras: 0,
                Extra_armadura_escudos: 0,
                Extra_armadura: 0,
                Extra_escuela: 0,
                Extra_habilidad: 0,
            },
            Extras_disponibles: {
                Armas: [
                    { Id: 10, Nombre: 'Espada larga' },
                    { Id: 11, Nombre: 'Hacha de batalla' },
                ],
                Armaduras: [],
                Escuelas: [],
                Habilidades: [],
            },
            Modificadores: {},
            Prerrequisitos: {},
        };
    }

    it('no ofrece las dotes de un manual que la campaña no admite, salvo a su máster y para una mascota', () => {
        const svc = new NuevoPersonajeService();
        const dote = { ...crearDoteRepetibleConExtras(), Manual: { Id: 39, Nombre: 'Libris Mortis', Pagina: 20 } };
        svc.setCatalogoDotes([dote]);
        (svc as any).dotesPendientes = [{ id: 1, fuente: 'nivel', origen: 'Nivel 3', tipoPermitido: null, estado: 'pendiente' }];
        const ofrecidas = () => svc.obtenerCandidatosDotePendiente(1).map((candidato) => candidato.dote.Id);
        expect(ofrecidas()).toEqual([77]);
        svc.ponerManualesDeLaCampana(new ManualesDeLaCampana([54], [], false));
        expect(ofrecidas()).toEqual([]);
        const suyas = (fuente: string) => svc.manualesDeLaDotePendiente({ fuente } as any);
        expect([suyas('nivel'), suyas('companero')]).toEqual([svc.ManualesDeLaCampana, null]);
        svc.ponerManualesDeLaCampana(new ManualesDeLaCampana([54], [], true));
        expect(ofrecidas()).toEqual([77]);
    });

    it('no permite repetir el mismo extra cuando la dote exige repeticion con extra distinto', () => {
        const svc = new NuevoPersonajeService();
        const dote = crearDoteRepetibleConExtras();

        svc.setCatalogoDotes([dote]);
        (svc as any).dotesPendientes = [{
            id: 1,
            fuente: 'nivel',
            origen: 'Nivel 3',
            tipoPermitido: null,
            estado: 'pendiente',
        }];
        svc.PersonajeCreacion.Dotes = [{
            Nombre: 'Enfoque de arma',
            Descripcion: '',
            Beneficio: '',
            Pagina: 101,
            Extra: 'Espada larga',
            Origen: 'Nivel 1',
        }] as any;
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: dote,
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: 1,
                Id_extra: 10,
                Extra: 'Espada larga',
                Origen: 'Nivel 1',
            },
        }] as any;

        expect(svc.aplicarDotePendiente(1, {
            idDote: 77,
            idExtra: 10,
            extra: 'Espada larga',
        })).toBeFalse();

        expect(svc.aplicarDotePendiente(1, {
            idDote: 77,
            idExtra: 11,
            extra: 'Hacha de batalla',
        })).toBeTrue();
    });
});

describe('NuevoPersonajeService (armas naturales y Ataque múltiple, R3 de la revisión de las fichas guardadas)', () => {
    const ataqueMultiple: any = {
        Id: 49, Nombre: 'Ataque múltiple', Descripcion: '', Beneficio: '', Normal: '', Especial: '',
        Manual: { Id: 47, Nombre: 'Manual de monstruos', Pagina: 303 }, Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }],
        Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0, Oficial: true,
        Extras_soportados: { Extra_arma: 0, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
        Modificadores: {},
        Prerrequisitos: { armas_naturales: [{ Cantidad: 3, Opcional: 0, Frase: 'Tres armas naturales o más' }] },
    };
    const arma = (id: number, nombre: string, cantidad: number, extra: any = {}) =>
        ({ Id_arma_natural: id, Arma_natural: nombre, Cantidad: cantidad, Dano: null, Primaria: true, Texto: nombre, ...extra });

    function estadoDeAtaqueMultiple(raza: any, plantillas: any[] = []): string | undefined {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoDotes([ataqueMultiple]);
        (svc as any).razaSeleccionada = raza;
        (svc as any).estadoFlujo.plantillas.seleccionadas = plantillas;
        (svc as any).dotesPendientes = [{ id: 1, fuente: 'nivel', origen: 'Nivel 3', tipoPermitido: null, estado: 'pendiente' }];
        return svc.obtenerCandidatosDotePendiente(1).find((candidato) => candidato.dote.Id === 49)?.evaluacion?.estado;
    }

    it('un elfo del bosque (la ficha 11, sin armas naturales) no la cumple', () => {
        expect(estadoDeAtaqueMultiple({ Armas_naturales: [] })).toBe('blocked_failed');
    });

    it('un troll (dos garras y un mordisco) sí', () => {
        expect(estadoDeAtaqueMultiple({ Armas_naturales: [arma(2, 'Garra', 2), arma(1, 'Mordisco', 1)] })).toBe('eligible');
    });

    it('un humano licántropo lobo, en forma híbrida (dos garras y el mordisco)', () => {
        const lobo = { Id: 9, Nombre: 'Licántropo (lobo) [Infectado]', Armas_naturales: [
            arma(1, 'Mordisco', 1, { Modo: 'sustituye', Forma: 'animal' }),
            arma(2, 'Garra', 2, { Modo: 'sustituye', Forma: 'hibrida' }),
            arma(1, 'Mordisco', 1, { Modo: 'sustituye', Forma: 'hibrida' }),
        ] };
        expect(estadoDeAtaqueMultiple({ Armas_naturales: [] }, [lobo])).toBe('eligible');
    });
});

describe('NuevoPersonajeService (avisos de la elegibilidad de clases)', () => {
    it('el bloqueo solo por alineamiento lo dice la evaluación (por tipo), aunque haya avisos', () => {
        const service = new NuevoPersonajeService();
        expect(service.esBloqueoSoloPorAlineamiento({
            estado: 'blocked_failed',
            razones: ['No cumple: Neutral bueno'],
            advertencias: ['La web no puede comprobar este requisito: Cuerpo o ataque flexible'],
            soloPorAlineamiento: true,
        })).toBeTrue();
        expect(service.esBloqueoSoloPorAlineamiento({
            estado: 'blocked_failed',
            razones: ['No cumple: Cualquier alineamiento legal', 'No cumple: Ataque base +10'],
            advertencias: [],
            soloPorAlineamiento: false,
        })).toBeFalse();
        expect(service.esBloqueoSoloPorAlineamiento({ estado: 'eligible', razones: [], advertencias: [], soloPorAlineamiento: true })).toBeFalse();
    });
});

describe('NuevoPersonajeService (reglas de la auditoría de la matriz, 2026-10-26)', () => {
    const espadaLarga = { Id: 30, Nombre: 'Espada larga', Id_tipo_arma: 2 };
    const espadaBastarda = { Id: 70, Nombre: 'Espada bastarda', Id_tipo_arma: 3 };

    function claseQuePide(competenciaArma: number): Clase {
        return crearClaseBase({
            Id: 99,
            Nombre: 'Maestro de armas',
            Prerrequisitos_flags: { competencia_arma: true },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                competencia_arma: [{ Id_arma: competenciaArma, Opcional: 0, Frase: 'Competencia con el arma' }],
            },
        });
    }

    function servicioConArmas(): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoArmasDotes([espadaLarga, espadaBastarda]);
        svc.setCatalogoGruposArmasDotes([
            { Id: 1, Nombre: 'Todas las armas sencillas', Id_tipo_arma: 1 },
            { Id: 2, Nombre: 'Todas las armas marciales', Id_tipo_arma: 2 },
        ]);
        return svc;
    }

    function doteBase(partial: Record<string, any>): any {
        return {
            Id: 0, Nombre: '', Descripcion: '', Beneficio: '', Normal: '', Especial: '',
            Manual: { Id: 54, Nombre: 'Manual del jugador', Pagina: 90 },
            Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }],
            Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0, Oficial: true,
            Extras_soportados: { Extra_arma: 0, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
            Modificadores: {},
            Prerrequisitos: {},
            ...partial,
        };
    }

    function conDotePendiente(svc: NuevoPersonajeService, dotes: any[]): void {
        svc.setCatalogoDotes(dotes);
        (svc as any).dotesPendientes = [{ id: 1, fuente: 'nivel', origen: 'Nivel 1', tipoPermitido: null, estado: 'pendiente' }];
    }

    it('un guerrero (todas las armas marciales) es competente con la espada larga, no con la bastarda (MJ cap. 5)', () => {
        const svc = servicioConArmas();
        const guerrero = crearClaseBase({
            Id: 7, Nombre: 'Guerrero',
            Competencias: { Armas: [], Armaduras: [], Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }], Grupos_armadura: [] },
        });
        svc.setCatalogoClases([guerrero, claseQuePide(30), claseQuePide(70)]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }];

        expect(svc.evaluarClaseParaSeleccion(claseQuePide(30)).estado).toBe('eligible');
        expect(svc.evaluarClaseParaSeleccion(claseQuePide(70)).estado).toBe('blocked_failed');
    });

    it('un guerrero puede elegir Soltura con un arma con la espada larga como dote', () => {
        const svc = servicioConArmas();
        svc.setCatalogoClases([crearClaseBase({
            Id: 7, Nombre: 'Guerrero',
            Competencias: { Armas: [], Armaduras: [], Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }], Grupos_armadura: [] },
        })]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }];
        const soltura = doteBase({
            Id: 4, Nombre: 'Soltura con un arma', Comp_arma: 1,
            Extras_soportados: { Extra_arma: 1, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
            Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
            Prerrequisitos: { competencia_arma: [{ Id_arma: 0, Arma: 'Elegir', Arma_comodin: 'elegir', Opcional: 0 }] },
        });
        conDotePendiente(svc, [soltura]);

        expect(svc.aplicarDotePendiente(1, { idDote: 4, idExtra: 70, extra: 'Espada bastarda' })).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { idDote: 4, idExtra: 30, extra: 'Espada larga' })).toBeTrue();
    });

    it('un guerrero no elige Desarmar a distancia con la red ni el shuriken sin Competencia con arma exótica (C1 de la 8v)', () => {
        const guerreroConDesarmar = (): NuevoPersonajeService => {
            const svc = servicioConArmas();
            svc.setCatalogoArmasDotes([
                { Id: 50, Nombre: 'Arco largo', Id_tipo_arma: 2, A_distancia: true } as any,
                { Id: 69, Nombre: 'Red', Id_tipo_arma: 3, A_distancia: true, Arrojadiza: true } as any,
                { Id: 71, Nombre: 'Shuriken', Id_tipo_arma: 3, A_distancia: true, Arrojadiza: true } as any,
            ]);
            svc.setCatalogoClases([crearClaseBase({
                Id: 7, Nombre: 'Guerrero',
                Competencias: {
                    Armas: [], Armaduras: [], Grupos_armadura: [],
                    Grupos_arma: [{ Id: 1, Nombre: 'Todas las armas sencillas' }, { Id: 2, Nombre: 'Todas las armas marciales' }],
                },
            })]);
            svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }];
            const desarmar = doteBase({
                Id: 1500, Nombre: 'Desarmar a distancia',
                Extras_soportados: { Extra_arma: 1, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
                Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
                Extra_arma_a_distancia: true,
                Tipos_arma_del_extra: [{ Id: 1, Nombre: 'Sencilla' }, { Id: 2, Nombre: 'Marcial' }, { Id: 3, Nombre: 'Exótica' }],
                Prerrequisitos: { competencia_arma: [{ Id_arma: 0, Arma: 'Elegir', Arma_comodin: 'elegir', Opcional: 0 }] },
            });
            conDotePendiente(svc, [desarmar]);
            return svc;
        };

        const svc = guerreroConDesarmar();
        expect(svc.aplicarDotePendiente(1, { idDote: 1500, idExtra: 69, extra: 'Red' })).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { idDote: 1500, idExtra: 71, extra: 'Shuriken' })).toBeFalse();
        expect(guerreroConDesarmar().aplicarDotePendiente(1, { idDote: 1500, idExtra: 50, extra: 'Arco largo' })).toBeTrue();

        // Con Competencia con arma exótica (la red), ya puede.
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: doteBase({ Id: 301, Nombre: 'Competencia con arma exótica', Competencias_otorgadas: { Armas: [{ Id: 0, Nombre: 'Elegir', Arma_comodin: 'elegir' }], Grupos_arma: [] } }),
            Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 69, Extra: 'Red' } as any,
        }];
        expect(svc.aplicarDotePendiente(1, { idDote: 1500, idExtra: 71, extra: 'Shuriken' })).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { idDote: 1500, idExtra: 69, extra: 'Red' })).toBeTrue();
    });

    it('cuentan las competencias de la raza (el elfo, con la espada larga) y las de las dotes (Competencia con arma exótica)', () => {
        const svc = servicioConArmas();
        svc.setCatalogoClases([claseQuePide(30), claseQuePide(70)]);
        (svc as any).razaSeleccionada = { Competencias: { Armas: [{ Id: 30, Nombre: 'Espada larga' }], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] } };
        expect(svc.evaluarClaseParaSeleccion(claseQuePide(30)).estado).toBe('eligible');
        expect(svc.evaluarClaseParaSeleccion(claseQuePide(70)).estado).toBe('blocked_failed');

        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: doteBase({ Id: 301, Nombre: 'Competencia con arma exótica', Competencias_otorgadas: { Armas: [{ Id: 0, Nombre: 'Elegir', Arma_comodin: 'elegir' }], Grupos_arma: [] } }),
            Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 70, Extra: 'Espada bastarda' } as any,
        }];
        expect(svc.evaluarClaseParaSeleccion(claseQuePide(70)).estado).toBe('eligible');
    });

    it('el nivel de personaje de Liderazgo cuenta los DG raciales (centauro de 4 DG con guerrero 2: nivel 6)', () => {
        const svc = new NuevoPersonajeService();
        (svc as any).razaSeleccionada = { Dgs_adicionales: { Cantidad: 4 }, Ajuste_nivel: 2 };
        const liderazgo = doteBase({ Id: 343, Nombre: 'Liderazgo', Prerrequisitos: { nivel: [{ Nivel: 6, Opcional: 0, Frase: 'Personaje de nivel 6' }] } });

        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }];
        conDotePendiente(svc, [liderazgo]);
        expect(svc.aplicarDotePendiente(1, { idDote: 343, idExtra: 0, extra: '' })).toBeFalse();

        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 2 }];
        expect(svc.aplicarDotePendiente(1, { idDote: 343, idExtra: 0, extra: '' })).toBeTrue();
    });

    it('Maestría en conjuros se repite (Repetible_comb); Ataque de torbellino, no', () => {
        const svc = new NuevoPersonajeService();
        const maestria = doteBase({ Id: 31, Nombre: 'Maestría en conjuros', Repetible_comb: 1 });
        const torbellino = doteBase({ Id: 292, Nombre: 'Ataque de torbellino' });
        conDotePendiente(svc, [maestria, torbellino]);
        svc.PersonajeCreacion.DotesContextuales = [maestria, torbellino].map((dote) => ({
            Dote: dote,
            Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '' } as any,
        }));

        expect(svc.aplicarDotePendiente(1, { idDote: 292, idExtra: 0, extra: '' })).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { idDote: 31, idExtra: 0, extra: '' })).toBeTrue();
    });

    it('Ocultarse se toma como mucho cinco veces (Repetible_maximo; tanda 8d)', () => {
        const svc = new NuevoPersonajeService();
        const ocultarse = doteBase({ Id: 91, Nombre: 'Ocultarse', Repetible: 1, Repetible_maximo: 5 } as any);
        conDotePendiente(svc, [ocultarse]);
        // Como una ficha de verdad, cada una en las dos listas (`Dotes` y `DotesContextuales`).
        const con = (veces: number) => {
            svc.PersonajeCreacion.DotesContextuales = Array.from({ length: veces }, () => ({
                Dote: ocultarse,
                Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '' } as any,
            }));
            svc.PersonajeCreacion.Dotes = Array.from({ length: veces }, () => ({
                Nombre: 'Ocultarse', Descripcion: '', Beneficio: '', Pagina: 65, Extra: '', Origen: '',
            }) as any);
        };
        con(3);
        expect(svc.aplicarDotePendiente(1, { idDote: 91, idExtra: 0, extra: '' })).toBeTrue();
        conDotePendiente(svc, [ocultarse]);
        con(4);
        expect(svc.aplicarDotePendiente(1, { idDote: 91, idExtra: 0, extra: '' })).toBeTrue();
        conDotePendiente(svc, [ocultarse]);
        con(5);
        expect(svc.aplicarDotePendiente(1, { idDote: 91, idExtra: 0, extra: '' })).toBeFalse();
        // Solo en `Dotes` (fichas de antes, sin contextuales), también cuentan.
        conDotePendiente(svc, [ocultarse]);
        con(5);
        svc.PersonajeCreacion.DotesContextuales = [];
        expect(svc.aplicarDotePendiente(1, { idDote: 91, idExtra: 0, extra: '' })).toBeFalse();
    });

    it('un paladín que gana un nivel de guerrero ya no puede volver a subir de paladín (MJ cap. 3)', () => {
        const svc = new NuevoPersonajeService();
        const paladin = crearClaseBase({ Id: 11, Nombre: 'Paladín', Multiclase_restringida: true });
        const guerrero = crearClaseBase({ Id: 7, Nombre: 'Guerrero' });
        svc.setCatalogoClases([paladin, guerrero]);

        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();
        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        expect(svc.aplicarSiguienteNivelClase(guerrero).aplicado).toBeTrue();

        const evaluacion = svc.evaluarClaseParaSeleccion(paladin);
        expect(evaluacion.estado).toBe('blocked_failed');
        expect(evaluacion.razones[0]).toContain('paladín');
        expect(svc.evaluarClaseParaSeleccion(guerrero).estado).toBe('eligible');
    });

    it('un nacido del Infierno paladín / hechicero puede volver a paladín: su raza le da la multiclase libre (Fiendish Codex II, pág. 78)', () => {
        const svc = new NuevoPersonajeService();
        const paladin = crearClaseBase({ Id: 11, Nombre: 'Paladín', Multiclase_restringida: true });
        const monje = crearClaseBase({ Id: 10, Nombre: 'Monje', Multiclase_restringida: true });
        const hechicero = crearClaseBase({ Id: 8, Nombre: 'Hechicero' });
        svc.setCatalogoClases([paladin, monje, hechicero]);
        // La raza combinada del nacido del Infierno (`Clases_multiclase_libre`: el paladín), por su id.
        (svc as any).razaSeleccionada = { Clases_multiclase_libre: [{ Id: 11, Nombre: 'Paladín' }] };

        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();
        expect(svc.aplicarSiguienteNivelClase(monje).aplicado).toBeTrue();
        expect(svc.aplicarSiguienteNivelClase(hechicero).aplicado).toBeTrue();

        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.desgloseClases.find((c) => c.Nombre === 'Paladín')?.Nivel).toBe(2);
        // El monje no es libre para esta raza: tras otra clase se cierra.
        expect(svc.evaluarClaseParaSeleccion(monje).estado).toBe('blocked_failed');
    });

    it('un guerrero que gana un nivel de paladín sí puede seguir subiendo de paladín, y de guerrero', () => {
        const svc = new NuevoPersonajeService();
        const paladin = crearClaseBase({ Id: 11, Nombre: 'Paladín', Multiclase_restringida: true });
        const guerrero = crearClaseBase({ Id: 7, Nombre: 'Guerrero' });
        svc.setCatalogoClases([paladin, guerrero]);

        expect(svc.aplicarSiguienteNivelClase(guerrero).aplicado).toBeTrue();
        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();

        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        expect(svc.evaluarClaseParaSeleccion(guerrero).estado).toBe('eligible');
    });

    it('los idiomas adicionales salen de la lista de la raza y de la clase (MJ cap. 2: un enano no puede elegir élfico)', () => {
        const svc = new NuevoPersonajeService();
        const catalogo = [
            { Id: 8, Nombre: 'Élfico' }, { Id: 13, Nombre: 'Gigante' }, { Id: 3, Nombre: 'Abisal' }, { Id: 28, Nombre: 'Vrykul' },
        ] as any[];
        (svc as any).razaSeleccionada = { Idiomas_adicionales_cualquiera: false, Idiomas_adicionales: [{ Id: 13, Nombre: 'Gigante' }] };
        expect(svc.filtrarIdiomasAdicionalesPermitidos(catalogo).map((idioma) => idioma.Nombre)).toEqual(['Gigante']);

        svc.setCatalogoClases([crearClaseBase({ Id: 4, Nombre: 'Clérigo', Idiomas_adicionales: [{ Id: 3, Nombre: 'Abisal', Secreto: false, Oficial: true }] })]);
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Clérigo', Nivel: 1 }];
        expect(svc.filtrarIdiomasAdicionalesPermitidos(catalogo).map((idioma) => idioma.Nombre)).toEqual(['Gigante', 'Abisal']);

        (svc as any).razaSeleccionada = { Idiomas_adicionales_cualquiera: true, Idiomas_adicionales: [] };
        expect(svc.filtrarIdiomasAdicionalesPermitidos(catalogo).length).toBe(4);
    });

    it('la dote adicional de una clase sale del especial que la otorga (Otorga_dote), no de su nombre', () => {
        const svc = new NuevoPersonajeService();
        const especial = (datos: Record<string, any>) => ({ Especial: datos, Nivel: 1, Id_extra: -1, Extra: 'Guerrero', Opcional: 0, Id_interno: 1, Id_especial_requerido: 0, Id_dote_requerida: 0 }) as any;

        expect(svc.registrarDotesPendientesPorEspeciales([especial({ Id: 9, Nombre: 'Dote adicional' })], 'Guerrero nivel 1')).toEqual([]);
        const creadas = svc.registrarDotesPendientesPorEspeciales([especial({ Id: 5, Nombre: 'Bonificación de combate', Otorga_dote: true })], 'Guerrero nivel 1');
        expect(creadas.length).toBe(1);
        expect(creadas[0].tipoPermitido).toBe('Guerrero');
    });

    it('lo que piden los requisitos de las plantillas: niveles de clase, nivel de lanzador y dotes', () => {
        const svc = new NuevoPersonajeService();
        svc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 3 }];
        svc.PersonajeCreacion.DotesContextuales = [{
            Dote: doteBase({ Id: 335, Nombre: 'Fabricar objeto maravilloso' }),
            Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '' } as any,
        }];

        const contexto = svc.getContextoRequisitosPlantillas();

        expect(contexto.nivelesClase).toBe(3);
        expect(contexto.nivelLanzador).toBe(0);
        expect(contexto.dotes).toEqual([{ id: 335, nombre: 'Fabricar objeto maravilloso' }]);
    });
});

describe('NuevoPersonajeService (Magic of Incarnum)', () => {
    function claseMoldeadora(): Clase {
        return {
            Id: 406,
            Nombre: 'Nacido del alma',
            Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi({ Divisor_nivel_moldeador: 2, Caracteristica_cd: { Id: 3, Nombre: 'Constitución' } })),
            Habilidades: {
                Base: [],
                Custom: [],
                Por_alineamiento: [
                    { Id_habilidad: 11, Habilidad: 'Diplomacia', Id_extra: null, Extra: null, Alineamiento: { Id: 1, Nombre: 'Legal bueno' } },
                    { Id_habilidad: 22, Habilidad: 'Intimidar', Id_extra: null, Extra: null, Alineamiento: { Id: 9, Nombre: 'Caótico maligno' } },
                ],
            },
            Desglose_niveles: [],
        } as unknown as Clase;
    }

    it('el bloque del borrador sale del catálogo de la clase y de las puntuaciones del personaje', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoClases([claseMoldeadora()]);
        const pj = service.PersonajeCreacion;
        pj.desgloseClases = [{ Nombre: 'Nacido del alma', Nivel: 4 }];
        pj.Constitucion = 14;
        const bloque = service.getIncarnumBorrador()!;
        expect(bloque.clases[0]).toEqual(jasmine.objectContaining({ nivelMoldeador: 2, fusionesMaximas: 4, esencia: 4 }));
        expect(bloque.clases[0].cd).toEqual({ base: 12, caracteristica: 'Constitución', modificador: 2 });
        pj.desgloseClases = [];
        expect(service.getIncarnumBorrador()).toBeNull();
    });

    it('el subtipo incarnum de la reserva de esencia: en la identidad y para verlo, sin guardarlo en sus subtipos (MoI, pág. 169)', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoClases([claseMoldeadora()]);
        service.setCatalogoSubtipos([{ Id: 70, Nombre: 'Incarnum', Por_reserva_esencia: true }, { Id: 9, Nombre: 'Enano' }] as any);
        const pj = service.PersonajeCreacion;
        pj.Constitucion = 14;
        expect(service.subtiposPorReserva()).toEqual([]);
        pj.desgloseClases = [{ Nombre: 'Nacido del alma', Nivel: 4 }];
        expect(service.getIncarnumBorrador()!.reserva.total).toBeGreaterThan(0);
        expect(service.subtiposPorReserva()).toEqual([{ Id: 70, Nombre: 'Incarnum' }]);
        expect(service.identidadPrerrequisitosActual().subtipos.map((s) => s.id)).toContain(70);
        expect((pj.Subtipos ?? []).map((s) => s.Id)).not.toContain(70);
        // Si ya lo tiene (la ficha de la API lo trae en sus subtipos), no se repite.
        pj.Subtipos = [{ Id: 70, Nombre: 'Incarnum' }];
        expect(service.subtiposPorReserva()).toEqual([]);
    });

    it('la Mejora de las púas cuenta el nivel de su clase para su capacidad (subtanda E)', () => {
        const service = new NuevoPersonajeService();
        const mejora = { Id: 15761, Nombre: 'Mejora de las púas', Esencia: { Reserva: 0, Receptaculo: true, Capacidad_divisor_nivel_clase: 2 } };
        const guerrero = {
            Id: 815, Nombre: 'Guerrero de las púas',
            Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi({ Lista: { Id: 406, Nombre: 'Nacido del alma' } })),
            Desglose_niveles: [{ Nivel: 2, Especiales: [{ Especial: mejora, Nivel: 2 }] }],
        } as unknown as Clase;
        service.setCatalogoClases([guerrero]);
        const pj = service.PersonajeCreacion;
        pj.desgloseClases = [{ Nombre: 'Guerrero de las púas', Nivel: 5 }];
        pj.Claseas = [{ Id: 15761, Nombre: 'Mejora de las púas' }] as any;
        const bloque = service.getIncarnumBorrador()!;
        expect(bloque.clases[0].lista).toEqual({ id: 406, nombre: 'Nacido del alma' });
        expect(bloque.receptaculos.find((r) => r.id === 15761)?.capacidad).toBe(2);
    });

    it('las habilidades de clase según el alineamiento: solo las de su alineamiento básico', () => {
        const service = new NuevoPersonajeService();
        service.PersonajeCreacion.Alineamiento = 'Legal bueno';
        expect((service as any).habilidadesPorAlineamientoDeClase(claseMoldeadora()))
            .toEqual([{ Id_habilidad: 11, Habilidad: 'Diplomacia', Id_extra: null, Extra: null }]);
        service.PersonajeCreacion.Alineamiento = 'Neutral auténtico';
        expect((service as any).habilidadesPorAlineamientoDeClase(claseMoldeadora())).toEqual([]);
    });

    it('una dote que elige un chakra ofrece los de la dote como extras', () => {
        const service = new NuevoPersonajeService();
        const dote = {
            Id: 1116, Nombre: 'Chakra menor abierto', Tipos: [],
            Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_chakra: 1, Extra_fusion: 0 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Chakras: [{ Id: 37, Nombre: 'Brazos' }, { Id: 38, Nombre: 'Frente' }], Fusiones: [] },
            Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false, Chakras: false, Fusiones: false },
        } as any;
        expect(doteAdmiteExtra(dote)).toBeTrue();
        expect((service as any).resolverExtrasDisponiblesDote(dote).map((e: any) => e.Nombre)).toEqual(['Brazos', 'Frente']);
    });
});

describe('NuevoPersonajeService (el familiar, de los datos)', () => {
    const PROGRESION = leerFamiliarProgresion(PROGRESION_FAMILIAR_API);
    const CATALOGO = construirCatalogoFamiliaresDesdeMonstruos(MONSTRUOS_FAMILIAR);
    const familiar = (idMonstruo: number, idPlantilla: number) => JSON.parse(JSON.stringify(
        CATALOGO.find((f) => claveFamiliar(f) === `${idMonstruo}:${idPlantilla}`)));
    const ALERTA_DOTE = { Id: ALERTA, Nombre: 'Alerta', Descripcion: '', Beneficio: '', Manual: { Id: 1, Nombre: 'MJ', Pagina: 89 }, Modificadores: {} } as any;

    function motor(clases: Array<[string, number]>, dotes: number[] = []): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases(CLASES_CON_FAMILIAR);
        svc.setCatalogoDotes([ALERTA_DOTE]);
        svc.setProgresionFamiliar(PROGRESION);
        svc.PersonajeCreacion.desgloseClases = clases.map(([Nombre, Nivel]) => ({ Nombre, Nivel })) as any;
        svc.PersonajeCreacion.DotesContextuales = dotes.map((Id) => ({ Dote: { Id, Nombre: `Dote ${Id}` }, Contexto: { Entidad: 'personaje', Id_extra: 0, Extra: '', Origen: 'Dote' } })) as any;
        return svc;
    }

    function delFamiliar(svc: NuevoPersonajeService): number[] {
        return (svc.familiarParaGuardar()?.especiales ?? []).map((e) => e.idEspecial).sort((a, b) => a - b);
    }

    function delAmo(svc: NuevoPersonajeService): number[] {
        return svc.PersonajeCreacion.Claseas.filter((e) => e.Extra === 'Familiar').map((e) => Number(e.Id)).sort((a, b) => a - b);
    }

    it('el mago 1: Alerta como dote del amo con origen «Familiar» y su nota, y lo del vínculo con el extra «Familiar» (D4)', () => {
        const svc = motor([['Mago', 1]]);
        const r = svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA), 'Bigotes');
        expect(r.registrado).toBeTrue();
        expect(r.nivel).toBe(1);
        expect(r.dotesAgregadasIds).toEqual([ALERTA]);
        const alerta = svc.PersonajeCreacion.DotesContextuales.find((d) => d.Dote?.Id === ALERTA)!;
        expect((alerta.Contexto as any).Origen).toBe('Familiar (solo mientras el familiar esté al alcance de la mano del amo)');
        expect(svc.PersonajeCreacion.Dotes.some((d) => d.Nombre === 'Alerta' && d.Origen === (alerta.Contexto as any).Origen)).toBeTrue();
        expect(delAmo(svc)).toEqual([COMPARTIR, VINCULO_FAMILIAR]);
        expect(delFamiliar(svc)).toEqual([EVASION_MEJORADA_FAMILIAR, COMPARTIR, VINCULO_FAMILIAR].sort((a, b) => a - b));
        // Alerta va en el personaje, con su origen, y no en el familiar.
        expect(svc.familiarParaGuardar()!.dotes).toEqual([]);
    });

    it('el mago 3 transmite conjuros de toque con su familiar; el mago 2, no (F5)', () => {
        const svc3 = motor([['Mago', 3]]);
        svc3.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        expect(delFamiliar(svc3)).toContain(TRANSMITIR);
        const svc2 = motor([['Mago', 2]]);
        svc2.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        expect(delFamiliar(svc2)).not.toContain(TRANSMITIR);
    });

    it('el mago 11: la aptitud de resistencia a conjuros y su RC, su nivel +5 (F6)', () => {
        const svc = motor([['Mago', 11]]);
        svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        svc.PersonajeCreacion.Vida = 40;
        const dto = svc.familiarParaGuardar()!;
        expect(dto.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([RC, CON_SU_AMO, CON_ANIMALES]));
        expect([dto.armaduraNatural, dto.inteligencia, dto.rc, dto.vida]).toEqual([6, 11, '16', 20]);
    });

    it('el mago 13 escudriña por medio de su familiar: es del amo, no del familiar (F5)', () => {
        const svc = motor([['Mago', 13]]);
        svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        expect(delAmo(svc)).toContain(ESCUDRINAR);
        expect(delFamiliar(svc)).not.toContain(ESCUDRINAR);
        expect(motor([['Mago', 12]]).registrarFamiliarSeleccionado(familiar(GATO, BASICA)).especialesAgregadosIds).not.toContain(ESCUDRINAR);
    });

    it('el familiar mejorado transmite conjuros y escudriña, sin comunicarse con los animales de su tipo (F7)', () => {
        const svc = motor([['Hechicero', 13]], [FAMILIAR_MEJORADO]);
        svc.PersonajeCreacion.Ataque_base = '+6/+1';
        expect(svc.registrarFamiliarSeleccionado(familiar(PERRO_INTERMITENTE, MEJORADO)).registrado).toBeTrue();
        expect(delFamiliar(svc)).toContain(TRANSMITIR);
        expect(delFamiliar(svc)).not.toContain(CON_ANIMALES);
        expect(delAmo(svc)).toContain(ESCUDRINAR);
        // Sin la dote de su fila, no.
        expect(motor([['Hechicero', 13]]).registrarFamiliarSeleccionado(familiar(PERRO_INTERMITENTE, MEJORADO)).razon)
            .toBe('Hace falta la dote «Familiar mejorado» para tenerlo como familiar.');
    });

    it('el perro intermitente pide un ataque base de +5: el hechicero 5 (+2), no; el hechicero 5 / guerrero 3 (+5), sí (F19)', () => {
        const hechicero = motor([['Hechicero', 5]], [FAMILIAR_MEJORADO]);
        hechicero.PersonajeCreacion.Ataque_base = '+2';
        const r = hechicero.registrarFamiliarSeleccionado(familiar(PERRO_INTERMITENTE, MEJORADO));
        expect(r.registrado).toBeFalse();
        expect(r.razon).toBe('Pide un ataque base de +5 (tienes +2).');
        expect(hechicero.PersonajeCreacion.Familiares).toEqual([]);

        const conGuerrero = motor([['Hechicero', 5], ['Guerrero', 3]], [FAMILIAR_MEJORADO]);
        conGuerrero.PersonajeCreacion.Ataque_base = '+5';
        const bien = conGuerrero.registrarFamiliarSeleccionado(familiar(PERRO_INTERMITENTE, MEJORADO));
        expect(bien.registrado).toBeTrue();
        expect(bien.nivel).toBe(5);
        expect(conGuerrero.familiarParaGuardar()!.ataqueBase).toBe(5);
    });

    it('el dracónico, con su tabla y con los PG y el ataque mayores entre los de su amo y los suyos (F8)', () => {
        const svc = motor([['Hechicero', 9]], [DRAGON_FAMILIAR]);
        expect(svc.registrarFamiliarSeleccionado(familiar(DRAGON_NEGRO, DRACONICO)).registrado).toBeTrue();
        svc.PersonajeCreacion.Vida = 30;
        svc.PersonajeCreacion.Ataque_base = '+4';
        const dto = svc.familiarParaGuardar()!;
        // La tabla dracónica a 9: armadura natural +2, transmitir conjuros de toque y sin RC; la Inteligencia, la suya.
        expect([dto.armaduraNatural, dto.inteligencia, dto.rc]).toEqual([2, 8, undefined]);
        expect(dto.especiales.map((e) => e.idEspecial)).toContain(TRANSMITIR);
        // La cría (30 PG, +4) frente a un amo de 30 PG (15) y +4.
        expect([dto.vida, dto.ataqueBase]).toEqual([30, 4]);
        svc.PersonajeCreacion.Ataque_base = '+2';
        expect(svc.familiarParaGuardar()!.ataqueBase).toBe(4);
    });

    it('el filo aojador 4 tiene un familiar de nivel 1 de la lista del hechicero (F9)', () => {
        const svc = motor([['Filo aojador', 4]]);
        expect(svc.getEstadoCuposFamiliar().nivelEfectivo).toBe(1);
        const r = svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        expect(r.registrado).toBeTrue();
        expect(r.nivel).toBe(1);
        const dto = svc.familiarParaGuardar()!;
        expect([dto.armaduraNatural, dto.inteligencia]).toEqual([1, 6]);
        expect(dto.especiales.map((e) => e.idEspecial)).not.toContain(TRANSMITIR);
        expect(motor([['Filo aojador', 3]]).getEstadoCuposFamiliar().cuposDisponibles).toBe(0);
    });

    it('sin la tabla del familiar no se registra: no se sabría qué le toca', () => {
        const svc = motor([['Mago', 1]]);
        svc.setProgresionFamiliar(null);
        expect(svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA)).razon).toContain('tabla del familiar');
    });

    it('quitarMascota("familiar") quita el familiar, lo de su vínculo y Alerta, para elegir otro', () => {
        const svc = motor([['Mago', 3]]);
        svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA));
        svc.quitarMascota('familiar');
        expect(svc.PersonajeCreacion.Familiares).toEqual([]);
        expect(delAmo(svc)).toEqual([]);
        expect(svc.PersonajeCreacion.DotesContextuales.some((d) => d.Dote?.Id === ALERTA)).toBeFalse();
        expect(svc.PersonajeCreacion.Dotes.some((d) => d.Nombre === 'Alerta')).toBeFalse();
        expect(svc.getEstadoCuposFamiliar().cuposDisponibles).toBe(1);
    });

    it('un solo familiar aunque lo den dos clases, y sin fuente no hay cupo', () => {
        const svc = motor([['Mago', 5], ['Hechicero', 1]]);
        expect(svc.getEstadoCuposFamiliar().nivelEfectivo).toBe(6);
        expect(svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA)).registrado).toBeTrue();
        expect((svc.registrarFamiliarSeleccionado(familiar(GATO, BASICA)).razon ?? '').toLowerCase()).toContain('cupos');
        expect((motor([['Guerrero', 3]]).registrarFamiliarSeleccionado(familiar(GATO, BASICA)).razon ?? '').toLowerCase()).toContain('cupos');
    });
});
