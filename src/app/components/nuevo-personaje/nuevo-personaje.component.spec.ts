import { construirCatalogoCompanerosDesdeMonstruos } from 'src/app/services/utils/companero-reglas';
import { construirCatalogoFamiliaresDesdeMonstruos } from 'src/app/services/utils/familiar-reglas';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import Swal from 'sweetalert2';
import { Campana } from 'src/app/interfaces/campaña';
import { Clase } from 'src/app/interfaces/clase';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { Raza } from 'src/app/interfaces/raza';
import { VentajaDetalle } from 'src/app/interfaces/ventaja';
import { AsignacionCaracteristicas, NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { NuevoPersonajeComponent } from './nuevo-personaje.component';
import { SelectorAumentosCaracteristicaModalComponent } from './selector-aumentos-caracteristica-modal/selector-aumentos-caracteristica-modal.component';
import { SelectorCompaneroModalComponent } from './selector-companero-modal/selector-companero-modal.component';
import { SelectorFamiliarModalComponent } from './selector-familiar-modal/selector-familiar-modal.component';
import { Subject, of, throwError } from 'rxjs';
import { normalizeArma } from 'src/app/services/arma.service';
import { normalizeArmadura } from 'src/app/services/armadura.service';
import { normalizeEquipoCatalogos, normalizeMunicion } from 'src/app/services/utils/equipo-mapper';
import { crearArmaApi, crearArmaduraApi, crearEquipoCatalogosApi, crearMunicionApi } from 'src/testing/equipo-api';
import { normalizeClase } from 'src/app/services/clase.service';
import { normalizeEspecial } from 'src/app/services/especial.service';
import { CONVOCADOR_DIVINO_API, GRAN_ARCANO_API, SENDA_ASENDA_API } from 'src/testing/clases-propias-api';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { razaPorEdadesApi, razaPorEdadesEnPasoApi } from 'src/testing/raza-por-edades';
import { razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import { claveDeHabilidad } from 'src/app/services/utils/habilidad-clave';
import { lineaDeSangreApi } from 'src/testing/linea-de-sangre-api';
import { normalizeRacial } from 'src/app/services/utils/racial-mapper';
import { baseApi, claseDeMonstruoApi, ENGENDRO_VAMPIRICO, razaDeMonstruoSobreApi } from 'src/testing/clases-de-monstruo-api';

function crearRazaMock(oficial = true): Raza {
    return {
        Id: 1,
        Nombre: 'Elfo',
        Ajuste_nivel: 0,
        Manual: 'Manual base',
        Clase_predilecta: 'Mago',
        Modificadores: {
            Fuerza: 0,
            Destreza: 2,
            Constitucion: -2,
            Inteligencia: 0,
            Sabiduria: 0,
            Carisma: 0,
        },
        Alineamiento: {
            Id: 1,
            Basico: { Id_basico: 1, Nombre: 'Neutral bueno' },
            Ley: { Id_ley: 2, Nombre: 'Tendencia caotica', Valor: -1, Prohibe: false, Id_prioridad: 1 },
            Moral: { Id_moral: 1, Nombre: 'Tendencia buena', Valor: 1, Prohibe: false, Id_prioridad: 1 },
            Prioridad: { Id_prioridad: 1, Nombre: 'Moral' },
            Descripcion: 'Mock',
        },
        Oficial: oficial,
        Ataques_naturales: 'No especifica',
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
        Reduccion_dano: 'No especifica',
        Resistencia_magica: 'No especifica',
        Resistencia_energia: 'No especifica',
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
            Velocidad_avance: 'N/A',
            Flotar: 0,
            Volar_atras: 0,
            Contramarcha: 0,
            Giro: 'N/A',
            Rotacion: 'N/A',
            Giro_max: 'N/A',
            Angulo_ascenso: 'N/A',
            Velocidad_ascenso: 'N/A',
            Angulo_descenso: 'N/A',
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
        Tipo_criatura: {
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
        },
        Subtipos: [],
        Sortilegas: [],
        Raciales: [],
        Habilidades: { Base: [], Custom: [] },
        DotesContextuales: [],
    };
}

function crearRazaConAlineamientoBasico(nombre: string): Raza {
    const raza = crearRazaMock();
    raza.Alineamiento.Basico.Nombre = nombre;
    return raza;
}

/** Una preferencia con su dato (lo que pide sale de él, no del nombre): `[nombre, valor, prohíbe, prioridad]`. */
type PreferenciaMock = [string, number, boolean, number];

function crearRazaConPreferenciasSinBasico(ley: PreferenciaMock, moral: PreferenciaMock): Raza {
    const raza = crearRazaMock();
    raza.Alineamiento.Basico = { Id_basico: 0, Nombre: 'No aplica' };
    raza.Alineamiento.Ley = { ...raza.Alineamiento.Ley, Nombre: ley[0], Valor: ley[1], Prohibe: ley[2], Id_prioridad: ley[3] };
    raza.Alineamiento.Moral = { ...raza.Alineamiento.Moral, Nombre: moral[0], Valor: moral[1], Prohibe: moral[2], Id_prioridad: moral[3] };
    raza.Alineamiento.Prioridad = { Id_prioridad: 3, Nombre: 'Siempre' };
    return raza;
}

function crearRazaConConflictoDuroAlineamiento(): Raza {
    const raza = crearRazaMock();
    raza.Alineamiento.Basico = { Id_basico: 3, Nombre: 'Legal maligno' };
    raza.Alineamiento.Ley = { ...raza.Alineamiento.Ley, Nombre: 'Siempre legal', Valor: 1, Prohibe: false, Id_prioridad: 3 };
    raza.Alineamiento.Moral = { ...raza.Alineamiento.Moral, Nombre: 'Siempre maligno', Valor: -1, Prohibe: false, Id_prioridad: 3 };
    raza.Alineamiento.Prioridad = { Id_prioridad: 3, Nombre: 'Siempre' };
    return raza;
}

function crearRazaConPrioridadNoDura(): Raza {
    const raza = crearRazaConConflictoDuroAlineamiento();
    raza.Alineamiento.Ley = { ...raza.Alineamiento.Ley, Nombre: 'Casi siempre legal', Id_prioridad: 2 };
    raza.Alineamiento.Moral = { ...raza.Alineamiento.Moral, Nombre: 'Casi siempre maligno', Id_prioridad: 2 };
    raza.Alineamiento.Prioridad = { Id_prioridad: 2, Nombre: 'Casi siempre' };
    return raza;
}

function crearRazaMutadaConPrerequisito(): Raza {
    const raza = crearRazaMock();
    raza.Id = 99;
    raza.Nombre = 'Mutada celestial';
    raza.Mutada = true;
    (raza as any).Mutacion = { Es_mutada: true, Tiene_prerrequisitos: true };
    (raza as any).Prerrequisitos_flags = {
        alineamiento_requerido: true,
    };
    (raza as any).Prerrequisitos = {
        alineamiento_requerido: [{ id_alineamiento: 1, opcional: 0 }],
    };
    return raza;
}

function crearRazaMutadaConWarning(): Raza {
    const raza = crearRazaMock();
    raza.Id = 199;
    raza.Nombre = 'Mutada incierta';
    raza.Mutada = true;
    (raza as any).Mutacion = { Es_mutada: true, Tiene_prerrequisitos: true };
    (raza as any).Prerrequisitos_flags = {
        alineamiento_requerido: true,
    };
    (raza as any).Prerrequisitos = {
        alineamiento_requerido: [{ id_ley: 99, opcional: 0 }],
    };
    return raza;
}

function crearRazaConRacialesOpcionales(): Raza {
    const raza = crearRazaMock();
    raza.Id = 300;
    raza.Nombre = 'Prole de bahamut';
    raza.Raciales = [
        {
            Id: 1,
            Nombre: 'Vision en la oscuridad',
            Descripcion: '',
            Opcional: 0,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        } as any,
        {
            Id: 2,
            Nombre: 'Linaje de plata',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        } as any,
        {
            Id: 3,
            Nombre: 'Linaje de bronce',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: false, caracteristica_minima: false },
            Prerrequisitos: { raza: [], caracteristica: [] },
        } as any,
    ];
    return raza;
}

function crearVentajaMock(overrides: Partial<VentajaDetalle> = {}): VentajaDetalle {
    return {
        Id: 10,
        Nombre: 'Fuerte',
        Descripcion: '',
        Disipable: false,
        Coste: -1,
        Mejora: 1,
        Caracteristica: false,
        Fuerza: true,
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
        ...overrides,
    };
}

function crearRazaMutadaConRacialesOpcionalesPrereq(): Raza {
    const raza = crearRazaConRacialesOpcionales();
    raza.Id = 301;
    raza.Nombre = 'Prole mutada';
    raza.Mutada = true;
    (raza as any).Mutacion = { Es_mutada: true, Tiene_prerrequisitos: false };
    raza.Raciales = [
        {
            Id: 2,
            Nombre: 'Linaje de plata',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: { raza: [{ id_raza: 301 }], caracteristica: [] },
        } as any,
        {
            Id: 3,
            Nombre: 'Linaje de bronce',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: { raza: [{ id_raza: 10 }], caracteristica: [] },
        } as any,
    ];
    return raza;
}

function crearRazaMutadaConOpcionalesBloqueadas(): Raza {
    const raza = crearRazaMutadaConRacialesOpcionalesPrereq();
    raza.Id = 302;
    raza.Nombre = 'Mutada bloqueada';
    raza.Raciales = [
        {
            Id: 40,
            Nombre: 'Linaje imposible A',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: { raza: [{ id_raza: 999 }], caracteristica: [] },
        } as any,
        {
            Id: 41,
            Nombre: 'Linaje imposible B',
            Descripcion: '',
            Opcional: 1,
            Dotes: [],
            Habilidades: { Base: [], Custom: [] },
            Caracteristicas: [],
            Salvaciones: [],
            Sortilegas: [],
            Ataques: [],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: { raza: [{ id_raza: 998 }], caracteristica: [] },
        } as any,
    ];
    return raza;
}

function crearClaseMock(partial?: Partial<Clase>): Clase {
    return {
        Id: 1,
        Nombre: 'Guerrero',
        Descripcion: 'Clase base',
        Manual: { Id: 1, Nombre: 'Manual base', Pagina: 10 },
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
        Habilidades: { Base: [], Custom: [] },
        Idiomas: [],
        Desglose_niveles: [{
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
        }],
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

function crearPlantillaMock(partial?: Partial<Plantilla>): Plantilla {
    return {
        Id: 1,
        Nombre: 'Plantilla mock',
        Descripcion: '',
        Manual: { Id: 1, Nombre: 'Manual base', Pagina: 10 },
        Tamano: { Id: 0, Nombre: '-', Modificador: 0, Modificador_presa: 0 },
        Tipo_dado: { Id_tipo_dado: 0, Nombre: 'Elegir' },
        Actualiza_dg: false,
        Modificacion_dg: { Id_paso_modificacion: 0, Nombre: 'No modifica' },
        Modificacion_tamano: { Id_paso_modificacion: 0, Nombre: 'No modifica' },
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
        Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 0, Suma: 0 },
        Cd: 0,
        Puntos_habilidad: { Suma: 0, Suma_fija: 0 },
        Nacimiento: false,
        Movimientos: { Correr: 0, Nadar: 0, Volar: 0, Trepar: 0, Excavar: 0 },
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
        Alineamiento: {
            Id: 0,
            Basico: { Id_basico: 0, Nombre: 'No aplica' },
            Ley: { Id_ley: 0, Nombre: 'No aplica' },
            Moral: { Id_moral: 0, Nombre: 'No aplica' },
            Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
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
        Prerrequisitos_flags: {},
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

function crearDeidadesMock(): DeidadDetalle[] {
    return [
        {
            Id: 1,
            Nombre: 'Heironeous',
            Descripcion: 'Deidad del valor y la justicia.',
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 110 },
            Alineamiento: { Id: 1, Id_basico: 1, Nombre: 'Legal bueno' },
            Arma: { Id: 1, Nombre: 'Espada larga' },
            Pabellon: { Id: 1, Nombre: 'Guerra' },
            Genero: { Id: 1, Nombre: 'Masculino' },
            Ambitos: [{ Id: 1, Nombre: 'Guerra' }],
            Dominios: [{ Id: 1, Nombre: 'Bien', Oficial: true }],
            Oficial: true,
        },
        {
            Id: 2,
            Nombre: 'Gruumsh',
            Descripcion: 'Deidad orca de la conquista.',
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 111 },
            Alineamiento: { Id: 9, Id_basico: 9, Nombre: 'Caotico maligno' },
            Arma: { Id: 2, Nombre: 'Lanza' },
            Pabellon: { Id: 2, Nombre: 'Conquista' },
            Genero: { Id: 1, Nombre: 'Masculino' },
            Ambitos: [{ Id: 2, Nombre: 'Destrucción' }],
            Dominios: [{ Id: 2, Nombre: 'Guerra', Oficial: true }],
            Oficial: true,
        },
        {
            Id: 3,
            Nombre: 'St. Cuthbert',
            Descripcion: 'Deidad del orden y la disciplina.',
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 112 },
            Alineamiento: { Id: 2, Id_basico: 2, Nombre: 'Legal neutral' },
            Arma: { Id: 3, Nombre: 'Maza' },
            Pabellon: { Id: 3, Nombre: 'Orden' },
            Genero: { Id: 1, Nombre: 'Masculino' },
            Ambitos: [{ Id: 3, Nombre: 'Protección' }],
            Dominios: [{ Id: 3, Nombre: 'Ley', Oficial: true }],
            Oficial: true,
        },
    ];
}

describe('NuevoPersonajeComponent', () => {
    let component: NuevoPersonajeComponent;
    let nuevoPSvc: NuevoPersonajeService;
    let campanaSvcMock: any;
    let alineamientoSvcMock: any;
    let claseSvcMock: any;
    let conjuroSvcMock: any;
    let escuelaSvcMock: any;
    let disciplinaSvcMock: any;
    let razaSvcMock: any;
    let plantillaSvcMock: any;
    let ventajaSvcMock: any;
    let habilidadSvcMock: any;
    let idiomaSvcMock: any;
    let doteSvcMock: any;
    let enemigoPredilectoSvcMock: any;
    let armaSvcMock: any;
    let armaduraSvcMock: any;
    let grupoArmaSvcMock: any;
    let grupoArmaduraSvcMock: any;
    let dominioSvcMock: any;
    let regionSvcMock: any;
    let deidadSvcMock: any;
    let tipoCriaturaSvcMock: any;
    let monstruoSvcMock: any;
    let especialSvcMock: any;
    let personajeSvcMock: any;
    let fichasDescargaBgSvcMock: any;
    let userSvcMock: any;
    let userProfileNavigationSvcMock: any;

    beforeEach(() => {
        nuevoPSvc = new NuevoPersonajeService();
        campanaSvcMock = {
            getListCampanas: async () => of([]),
        };
        alineamientoSvcMock = {
            getAlineamientosBasicosCatalogo: () => of([]),
        };
        claseSvcMock = {
            getClases: () => of([]),
        };
        conjuroSvcMock = {
            getConjuros: () => of([]),
        };
        escuelaSvcMock = {
            getEscuelas: () => of([]),
        };
        disciplinaSvcMock = {
            getDisciplinas: () => of([]),
        };
        razaSvcMock = {
            getBasesDeRazaMutada: jasmine.createSpy('getBasesDeRazaMutada').and.callFake(async (idRaza: number) => ({
                Raza: { Id: idRaza, Nombre: '' },
                Bases: (component?.razasCatalogo ?? []).filter((raza) => raza.Id !== idRaza).map((raza) => ({
                    Id: raza.Id, Nombre: raza.Nombre, Oficial: raza.Oficial !== false, Estado: 'elegible', Avisos: [],
                })),
                Requisitos_del_personaje: [],
            })),
            getRazaSobreBase: jasmine.createSpy('getRazaSobreBase').and.callFake(async () => {
                throw new Error('Sin raza combinada en la prueba');
            }),
            getRazas: () => of([
                crearRazaMock(),
                {
                    ...crearRazaMock(),
                    Id: 2,
                    Nombre: 'Humano base',
                    Alineamiento: {
                        ...crearRazaMock().Alineamiento,
                        Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                    },
                },
            ]),
        };
        plantillaSvcMock = {
            getPlantillas: () => of([]),
        };
        ventajaSvcMock = {
            getVentajas: () => of([]),
            getDesventajas: () => of([]),
        };
        habilidadSvcMock = {
            getHabilidades: () => of([]),
            getHabilidadesCustom: () => of([]),
        };
        idiomaSvcMock = {
            getIdiomas: () => of([]),
        };
        doteSvcMock = {
            getDotes: () => of([]),
        };
        enemigoPredilectoSvcMock = {
            getEnemigosPredilectos: () => of([]),
        };
        armaSvcMock = {
            getArmas: () => of([]),
        };
        armaduraSvcMock = {
            getArmaduras: () => of([]),
        };
        grupoArmaSvcMock = {
            getGruposArmas: () => of([]),
        };
        grupoArmaduraSvcMock = {
            getGruposArmaduras: () => of([]),
        };
        dominioSvcMock = {
            getDominios: () => of([]),
        };
        regionSvcMock = {
            getRegiones: () => of([]),
        };
        deidadSvcMock = {
            getDeidades: () => of(crearDeidadesMock()),
        };
        tipoCriaturaSvcMock = {
            getTiposCriatura: () => of([]),
        };
        monstruoSvcMock = {
            getMonstruosMascota: jasmine.createSpy('getMonstruosMascota').and.returnValue(of([])),
        };
        especialSvcMock = {
            getEspeciales: () => of([]),
        };
        personajeSvcMock = {
            construirPayloadCreacionDesdePersonaje: jasmine.createSpy('construirPayloadCreacionDesdePersonaje').and.returnValue({}),
            crearPersonajeApiDesdeCreacion: jasmine.createSpy('crearPersonajeApiDesdeCreacion').and.resolveTo({
                message: 'ok',
                idPersonaje: 123,
                ownerUserId: '00000000-0000-0000-0000-000000000010',
            }),
            getDetallesPersonaje: jasmine.createSpy('getDetallesPersonaje').and.resolveTo(of({ Id: 123, Nombre: 'Aldric' } as any)),
            normalizarPersonajeParaPersistenciaFinal: jasmine.createSpy('normalizarPersonajeParaPersistenciaFinal').and.callFake((pj: any, id: number) => ({
                ...pj,
                Id: id,
            })),
        };
        fichasDescargaBgSvcMock = {
            descargarFichas: jasmine.createSpy('descargarFichas').and.callFake(() => undefined),
        };
        userSvcMock = {
            CurrentPrivateProfile: {
                role: 'jugador',
            },
            CurrentUserUid: 'uid-actor',
            getCurrentRole: jasmine.createSpy('getCurrentRole').and.callFake(() => userSvcMock.CurrentPrivateProfile?.role ?? 'jugador'),
            can: jasmine.createSpy('can').and.returnValue(false),
            getAccessRestrictionMessage: jasmine.createSpy('getAccessRestrictionMessage').and.returnValue(''),
            getComplianceErrorMessage: jasmine.createSpy('getComplianceErrorMessage').and.returnValue(''),
        };
        userProfileNavigationSvcMock = {
            openPrivateProfile: jasmine.createSpy('openPrivateProfile'),
        };
        component = new NuevoPersonajeComponent(
            { currentUser: null } as any,
            nuevoPSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.catalogoDeidades = crearDeidadesMock();
        nuevoPSvc.setCatalogoDeidades(component.catalogoDeidades);
        component.seleccionarRaza(crearRazaMock());
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Heironeous';
        component.Personaje.Edad = 20;
        component.Personaje.Peso = 55;
        component.Personaje.Altura = 1.5;
        component.recalcularOficialidad();
    });

    it('seleccionarRaza mueve automáticamente a Básicos', () => {
        expect(component.selectedInternalTabIndex).toBe(1);
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('basicos');
    });

    it('si el alineamiento base de raza no existe en el selector, usa Legal bueno visible', () => {
        component.seleccionarRaza(crearRazaConAlineamientoBasico('Alineamiento desconocido'));
        expect(component.Personaje.Alineamiento).toBe('Legal bueno');
    });

    it('al seleccionar una raza mutada abre selector de base y no aplica hasta confirmar', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        component.razasCatalogo = [
            crearRazaMock(),
            {
                ...crearRazaMock(),
                Id: 2,
                Nombre: 'Humano base',
                Alineamiento: {
                    ...crearRazaMock().Alineamiento,
                    Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                },
            },
        ];

        await component.seleccionarRaza(crearRazaMutadaConPrerequisito());

        expect(razaSvcMock.getBasesDeRazaMutada).toHaveBeenCalledWith(99);
        expect(component.modalSelectorRazaBaseAbierto).toBeTrue();
        expect(component.candidatasRazaBaseModal.map((c) => c.raza.Id)).toEqual([1, 2]);
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
    });

    it('confirmar base en mutada aplica la seleccion y cierra modal', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        component.razasCatalogo = [
            crearRazaMock(),
            {
                ...crearRazaMock(),
                Id: 2,
                Nombre: 'Humano base',
                Alineamiento: {
                    ...crearRazaMock().Alineamiento,
                    Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                },
            },
        ];
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const combinada = { ...crearRazaMutadaConPrerequisito(), Nombre: 'Mutada celestial (combinada)' };
        razaSvcMock.getRazaSobreBase.and.resolveTo(combinada);
        // Lo que la mutación pide del personaje (fase 3): se avisa en Básicos, donde se elige el alineamiento.
        const requisitos = [
            { Frase: 'Cualquier alineamiento no maligno', Cumple: null, Confirma_master: false },
            { Frase: 'Completar el Rito del Renacimiento', Cumple: null, Confirma_master: true },
        ];
        razaSvcMock.getBasesDeRazaMutada.and.resolveTo({
            Raza: { Id: 99, Nombre: 'Mutada celestial' },
            Bases: [{ Id: 2, Nombre: 'Humano base', Oficial: true, Estado: 'elegible', Avisos: [] }],
            Requisitos_del_personaje: requisitos,
        });

        await component.seleccionarRaza(crearRazaMutadaConPrerequisito());
        expect(component.requisitosMutacion).toEqual([]);
        await component.onConfirmarRazaBase({
            ...crearRazaMock(),
            Id: 2,
            Nombre: 'Humano base',
            Alineamiento: {
                ...crearRazaMock().Alineamiento,
                Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
            },
        });

        expect(component.modalSelectorRazaBaseAbierto).toBeFalse();
        expect(razaSvcMock.getRazaSobreBase).toHaveBeenCalledWith(99, 2, null);
        // La raza que se aplica es la que combina la API.
        expect(nuevoPSvc.PersonajeCreacion.Raza.Nombre).toBe('Mutada celestial (combinada)');
        expect(nuevoPSvc.PersonajeCreacion.RazaBase?.Id).toBe(2);
        expect(component.selectedInternalTabIndex).toBe(1);
        expect(component.requisitosMutacion).toEqual(requisitos);
        expect(component.razaMutadaRequisitosNombre).toBe('Mutada celestial (combinada)');

        // Con el alineamiento elegido, se vuelve a pedir con su básico y dice si se cumple; sin cambios, no se repite.
        const comprobados = [
            { Frase: 'Cualquier alineamiento no maligno', Cumple: false, Confirma_master: false },
            { Frase: 'Completar el Rito del Renacimiento', Cumple: null, Confirma_master: true },
        ];
        razaSvcMock.getBasesDeRazaMutada.calls.reset();
        razaSvcMock.getBasesDeRazaMutada.and.resolveTo({ Raza: { Id: 99, Nombre: 'Mutada celestial' }, Bases: [],
            Requisitos_del_personaje: comprobados });
        component.Personaje.Alineamiento = 'Neutral maligno';
        component.onAlineamientoChange();
        await Promise.resolve();
        await Promise.resolve();
        expect(razaSvcMock.getBasesDeRazaMutada).toHaveBeenCalledOnceWith(99, 6);
        expect(component.requisitosMutacion).toEqual(comprobados);
        expect(component.requisitosMutacionIncumplidos).toBeTrue();
        component.onAlineamientoChange();
        await component.refrescarRequisitosMutacion();
        expect(razaSvcMock.getBasesDeRazaMutada).toHaveBeenCalledTimes(1);
    });

    it('si la API no combina la raza, avisa con su texto y no aplica nada', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.razasCatalogo = [{ ...crearRazaMock(), Id: 2, Nombre: 'Humano base' }];
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        razaSvcMock.getRazaSobreBase.and.rejectWith(new Error('La raza base no cumple lo que pide «Mutada celestial».'));

        await component.seleccionarRaza(crearRazaMutadaConPrerequisito());
        await component.onConfirmarRazaBase({ ...crearRazaMock(), Id: 2, Nombre: 'Humano base' });

        expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({
            text: 'La raza base no cumple lo que pide «Mutada celestial».',
        }));
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
    });

    it('permite base homebrew solo cuando se activa el toggle', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        const baseOficial = {
            ...crearRazaMock(),
            Id: 2,
            Nombre: 'Humano base',
            Oficial: true,
        };
        const baseHomebrew = {
            ...crearRazaMock(false),
            Id: 3,
            Nombre: 'Bestial homebrew',
            Oficial: false,
        };
        component.razasCatalogo = [baseOficial, baseHomebrew];
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        razaSvcMock.getRazaSobreBase.and.resolveTo(crearRazaMutadaConWarning());

        await component.seleccionarRaza(crearRazaMutadaConWarning());
        await component.onConfirmarRazaBase(baseHomebrew);
        expect(nuevoPSvc.PersonajeCreacion.RazaBase).toBeNull();

        component.incluirHomebrewRazaBase = true;
        await component.onConfirmarRazaBase(baseHomebrew);
        expect(nuevoPSvc.PersonajeCreacion.RazaBase?.Id).toBe(3);
    });

    it('base con warning muestra aviso y permite continuar', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        const base = {
            ...crearRazaMock(),
            Id: 2,
            Nombre: 'Humano base',
        };
        component.razasCatalogo = [base];
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        // La API la da con un aviso (algo que no pudo comprobar).
        razaSvcMock.getBasesDeRazaMutada.and.resolveTo({
            Raza: { Id: 199, Nombre: 'Mutada incierta' },
            Bases: [{ Id: 2, Nombre: 'Humano base', Oficial: true, Estado: 'con_aviso', Avisos: ['No se ha podido comprobar: x.'] }],
            Requisitos_del_personaje: [],
        });
        razaSvcMock.getRazaSobreBase.and.resolveTo(crearRazaMutadaConWarning());

        await component.seleccionarRaza(crearRazaMutadaConWarning());
        expect(component.candidatasRazaBaseModal.map((c) => c.estado)).toEqual(['con_aviso']);
        await component.onConfirmarRazaBase(base);

        expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({ text: 'No se ha podido comprobar: x.' }));
        expect(nuevoPSvc.PersonajeCreacion.RazaBase?.Id).toBe(2);
        expect(component.selectedInternalTabIndex).toBe(1);
    });

    it('si no hay candidatas elegibles muestra alerta y no aplica seleccion', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        component.razasCatalogo = [{
            ...crearRazaMock(),
            Id: 2,
            Nombre: 'Base caotica',
            Alineamiento: {
                ...crearRazaMock().Alineamiento,
                Basico: { Id_basico: 1, Nombre: 'Caotico bueno' },
            },
        }];
        const mutadaExigente = crearRazaMutadaConPrerequisito();
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        // La API no da ninguna base.
        razaSvcMock.getBasesDeRazaMutada.and.resolveTo({
            Raza: { Id: 99, Nombre: 'Mutada celestial' }, Bases: [], Requisitos_del_personaje: [],
        });

        await component.seleccionarRaza(mutadaExigente);

        expect(swalSpy).toHaveBeenCalled();
        expect(component.modalSelectorRazaBaseAbierto).toBeFalse();
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
    });

    it('seleccionar raza con opcionales abre modal y bloquea avance', () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;

        component.seleccionarRaza(crearRazaConRacialesOpcionales());

        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeTrue();
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
        expect(component.selectedInternalTabIndex).toBe(0);
    });

    it('confirmar raciales opcionales aplica raza y avanza', () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;

        component.seleccionarRaza(crearRazaConRacialesOpcionales());
        component.onConfirmarRacialesOpcionales({ 1: 'id:2' });

        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeFalse();
        expect(nuevoPSvc.RazaSeleccionada?.Id).toBe(300);
        expect(component.selectedInternalTabIndex).toBe(1);
    });

    describe('los dominios que elige la raza (tanda 8o)', () => {
        function razaQueEligeDominios(): Raza {
            const raza = crearRazaMock();
            raza.Lanzamiento = {
                Clase: { Id: 1, Nombre: 'Clérigo', Con_dominios: true }, Nivel: 7, Listas: [],
                Listas_a_elegir: { Cantidad: 2, Listas: [
                    { Tipo: 'dominio', Id: 20, Nombre: 'Bien' }, { Tipo: 'dominio', Id: 21, Nombre: 'Ley' },
                    { Tipo: 'dominio', Id: 22, Nombre: 'Saber' },
                ] },
            } as any;
            return raza;
        }

        it('pide los dominios con el selector del clérigo y los guarda con la raza', async () => {
            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            const dominiosSpy = spyOn<any>(component, 'solicitarSeleccionesDominiosClase').and.resolveTo([20, 22]);

            component.seleccionarRaza(razaQueEligeDominios());
            await new Promise((resolve) => setTimeout(resolve));

            expect(dominiosSpy).toHaveBeenCalledWith(jasmine.objectContaining({ cantidad: 2 }), 'Elfo');
            expect(nuevoPSvc.RazaSeleccionada?.Id).toBe(1);
            expect(nuevoPSvc.PersonajeCreacion.Dominios_raciales).toEqual([{ Id: 20, Nombre: 'Bien' }, { Id: 22, Nombre: 'Saber' }]);
        });

        it('si cierra el selector sin elegir, no aplica la raza', async () => {
            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            spyOn<any>(component, 'solicitarSeleccionesDominiosClase').and.resolveTo(null);

            component.seleccionarRaza(razaQueEligeDominios());
            await new Promise((resolve) => setTimeout(resolve));

            expect(nuevoPSvc.RazaSeleccionada).toBeNull();
        });
    });

    it('cancelar raciales opcionales no aplica selección', () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;

        component.seleccionarRaza(crearRazaConRacialesOpcionales());
        component.onCerrarModalRacialesOpcionales();

        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeFalse();
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
        expect(component.selectedInternalTabIndex).toBe(0);
    });

    it('mutada + base con opcionales abre modal y habilita opciones por identidad dual', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        const base = {
            ...crearRazaMock(),
            Id: 10,
            Nombre: 'Elfo base',
        };
        component.razasCatalogo = [base];
        razaSvcMock.getRazaSobreBase.and.resolveTo(crearRazaMutadaConRacialesOpcionalesPrereq());

        await component.seleccionarRaza(crearRazaMutadaConRacialesOpcionalesPrereq());
        await component.onConfirmarRazaBase(base);

        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeTrue();
        const grupoUno = component.gruposRacialesOpcionalesModal.find((g) => g.grupo === 1);
        expect(grupoUno).toBeTruthy();
        expect((grupoUno?.opciones ?? []).every((opcion) => opcion.estado !== 'blocked')).toBeTrue();
    });

    it('muestra opciones raciales bloqueadas cuando no cumplen prerrequisitos', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        const base = {
            ...crearRazaMock(),
            Id: 10,
            Nombre: 'Elfo base',
        };
        const mutada = crearRazaMutadaConRacialesOpcionalesPrereq();
        mutada.Raciales = [
            ...(mutada.Raciales ?? []),
            {
                Id: 99,
                Nombre: 'Linaje vetado',
                Descripcion: '',
                Opcional: 1,
                Dotes: [],
                Habilidades: { Base: [], Custom: [] },
                Caracteristicas: [],
                Salvaciones: [],
                Sortilegas: [],
                Ataques: [],
                Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
                Prerrequisitos: { raza: [{ id_raza: 999 }], caracteristica: [] },
            } as any,
        ];
        component.razasCatalogo = [base];
        razaSvcMock.getRazaSobreBase.and.resolveTo(mutada);

        await component.seleccionarRaza(mutada);
        await component.onConfirmarRazaBase(base);

        const bloqueada = component.gruposRacialesOpcionalesModal
            .flatMap((g) => g.opciones)
            .find((opcion) => opcion.racial.Nombre === 'Linaje vetado');
        expect(bloqueada?.estado).toBe('blocked');
        expect((bloqueada?.razones ?? []).length).toBeGreaterThan(0);
    });

    it('si un grupo opcional queda sin opciones habilitadas muestra alerta y no avanza', async () => {
        nuevoPSvc.reiniciar();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        component.selectedInternalTabIndex = 0;
        const base = {
            ...crearRazaMock(),
            Id: 10,
            Nombre: 'Elfo base',
        };
        component.razasCatalogo = [base];
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        razaSvcMock.getRazaSobreBase.and.resolveTo(crearRazaMutadaConOpcionalesBloqueadas());

        await component.seleccionarRaza(crearRazaMutadaConOpcionalesBloqueadas());
        await component.onConfirmarRazaBase(base);

        expect(swalSpy).toHaveBeenCalled();
        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeFalse();
        expect(nuevoPSvc.RazaSeleccionada).toBeNull();
        expect(component.selectedInternalTabIndex).toBe(0);
    });

    it('usa catálogo cacheado de alineamientos cuando existe', () => {
        alineamientoSvcMock.getAlineamientosBasicosCatalogo = () => of([
            { Id: 88, Nombre: 'Alineamiento custom cacheado' },
            { Id: 89, Nombre: 'Legal bueno' },
        ]);

        component.ngOnInit();

        expect(component.alineamientosDisponibles).toContain('Alineamiento custom cacheado');
    });

    it('usa fallback local de alineamientos cuando el catálogo cacheado está vacío', () => {
        alineamientoSvcMock.getAlineamientosBasicosCatalogo = () => of([]);

        component.ngOnInit();

        expect(component.alineamientosDisponibles).toContain('Legal bueno');
        expect(component.alineamientosDisponibles.length).toBeGreaterThan(1);
    });

    it('onInternalTabIndexChange no permite cambiar el paso por navegación manual', () => {
        component.selectedInternalTabIndex = 1;
        component.onInternalTabIndexChange(0);
        expect(component.selectedInternalTabIndex).toBe(1);
    });

    it('puedeContinuarBasicos es false si falta un campo obligatorio visible', () => {
        component.Personaje.Nombre = '';
        expect(component.puedeContinuarBasicos).toBeFalse();
        expect(component.motivosBloqueoBasicos).toContain('Debes indicar el nombre del personaje.');
    });

    it('puedeContinuarBasicos es true cuando todos los campos visibles obligatorios están completos', () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Genero = 'Macho';
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Heironeous';
        component.Personaje.Campana = 'Sin campaña';
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.Personaje.Edad = 21;
        component.Personaje.Peso = 75;
        component.Personaje.Altura = 1.8;

        expect(component.puedeContinuarBasicos).toBeTrue();
    });

    it('mantiene Sin región por defecto al normalizar básicos', () => {
        component.ngOnInit();

        expect((component.Personaje as any).Id_region).toBe(0);
        expect((component.Personaje as any).Region?.Nombre).toBe('Sin región');
        expect(component.idRegionSeleccionadaBasicos).toBe(0);
    });

    it('onRegionOrigenChange actualiza id y nombre de región en personaje', () => {
        component.catalogoRegiones = [
            { Id: 3, Nombre: 'Costa de la espada', Oficial: true } as any,
        ];

        component.onRegionOrigenChange(3);

        expect((component.Personaje as any).Id_region).toBe(3);
        expect((component.Personaje as any).Region?.Nombre).toBe('Costa de la espada');
        expect(component.idRegionSeleccionadaBasicos).toBe(3);
    });

    it('resolverContextoIdsCreacion incluye idRegion y catalogo de regiones', () => {
        component.catalogoRegiones = [
            { Id: 4, Nombre: 'Rashemen', Oficial: true } as any,
        ];
        component.onRegionOrigenChange(4);

        const contexto = (component as any).resolverContextoIdsCreacion();

        expect(contexto.idRegion).toBe(4);
        expect((contexto.catalogos?.regiones ?? []).some((item: any) => item.id === 4 && item.nombre === 'Rashemen')).toBeTrue();
    });

    it('actualizarTramas con Sin campaña resetea trama y subtrama', () => {
        component.Tramas = [{ Id: 1, Nombre: 'Temporal' }];
        component.Subtramas = [{ Id: 1, Nombre: 'Temporal' }];
        component.Personaje.Campana = 'Sin campaña';
        component.Personaje.Trama = 'Otra trama';
        component.Personaje.Subtrama = 'Otra subtrama';

        component.actualizarTramas();

        expect(component.Tramas.length).toBe(0);
        expect(component.Subtramas.length).toBe(0);
        expect(component.Personaje.Trama).toBe('Trama base');
        expect(component.Personaje.Subtrama).toBe('Subtrama base');
    });

    it('cargarCampanas filtra Sin campaña del listado porque el selector ya la pinta fija', async () => {
        campanaSvcMock.getListCampanas = async () => of([
            { Id: 0, Nombre: 'Sin campaña', Tramas: [] },
            { Id: 1, Nombre: 'Campaña A', Tramas: [] },
        ]);

        await (component as any).cargarCampanas();

        expect(component.Campanas.map((item) => item.Nombre)).toEqual(['Campaña A']);
    });

    it('cargarCampanas reacciona a emisiones posteriores y resetea selección inválida', async () => {
        const campanas$ = new Subject<Campana[]>();
        campanaSvcMock.getListCampanas = async () => campanas$.asObservable();
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama vieja';
        component.Personaje.Subtrama = 'Sub vieja';

        await (component as any).cargarCampanas();

        campanas$.next([{
            Id: 1,
            Nombre: 'Campaña A',
            Tramas: [{ Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] }],
        }]);
        campanas$.next([{
            Id: 2,
            Nombre: 'Campaña B',
            Tramas: [],
        }]);

        expect(component.Campanas.map((item) => item.Nombre)).toEqual(['Campaña B']);
        expect(component.Personaje.Campana).toBe('Sin campaña');
        expect(component.Personaje.Trama).toBe('Trama base');
        expect(component.Personaje.Subtrama).toBe('Subtrama base');
    });

    it('cargarCampanas preserva la selección cuando la campaña cambia de nombre pero mantiene Id', async () => {
        const campanas$ = new Subject<Campana[]>();
        campanaSvcMock.getListCampanas = async () => campanas$.asObservable();
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama 1';
        component.Personaje.Subtrama = 'Sub 1';

        await (component as any).cargarCampanas();

        campanas$.next([{
            Id: 1,
            Nombre: 'Campaña A',
            Tramas: [{ Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] }],
        }]);
        campanas$.next([{
            Id: 1,
            Nombre: 'Campaña Renombrada',
            Tramas: [{ Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] }],
        }]);

        expect(component.Personaje.Campana).toBe('Campaña Renombrada');
        expect(component.Personaje.Trama).toBe('Trama 1');
        expect(component.Personaje.Subtrama).toBe('Sub 1');
    });

    it('cargarCampanas marca estado de carga hasta recibir la primera emisión', async () => {
        const campanas$ = new Subject<Campana[]>();
        campanaSvcMock.getListCampanas = async () => campanas$.asObservable();

        const loadingPromise = (component as any).cargarCampanas();
        expect(component.campanasLoading).toBeTrue();

        await loadingPromise;
        campanas$.next([{
            Id: 2,
            Nombre: 'Campaña B',
            Tramas: [],
        }]);

        expect(component.campanasLoading).toBeFalse();
    });

    it('actualizarTramas resetea a Sin campaña cuando la selección actual ya no es válida', () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            Tramas: [{ Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] }],
        }];
        component.Personaje.Campana = 'Campaña oculta';
        component.Personaje.IdCampana = 99;
        component.Personaje.Trama = 'Trama fantasma';
        component.Personaje.Subtrama = 'Subtrama fantasma';
        component.Tramas = [{ Id: 99, Nombre: 'Temporal' }];
        component.Subtramas = [{ Id: 999, Nombre: 'Temporal' }];

        component.actualizarTramas();

        expect(component.Personaje.Campana).toBe('Sin campaña');
        expect(component.Personaje.Trama).toBe('Trama base');
        expect(component.Personaje.Subtrama).toBe('Subtrama base');
        expect(component.Tramas).toEqual([]);
        expect(component.Subtramas).toEqual([]);
    });

    it('actualizarTramas con campaña valida deja la historia sin especificar por defecto', () => {
        const campanas: Campana[] = [{
            Id: 1,
            Nombre: 'Campaña A',
            Tramas: [
                { Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] },
                { Id: 11, Nombre: 'Trama 2', Subtramas: [{ Id: 101, Nombre: 'Sub 2' }] },
            ],
        }];
        component.Campanas = campanas;
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Invalida';
        component.Personaje.Subtrama = 'Invalida';

        component.actualizarTramas();

        expect(component.Personaje.Trama).toBe(component.tramaSinSeleccionCampana);
        expect(component.Personaje.Subtrama).toBe(component.subtramaSinSeleccionCampana);
    });

    it('actualizarTramas carga la politica aunque la campaña no tenga tramas', async () => {
        component.Campanas = [{
            Id: 7,
            Nombre: 'Campaña sin tramas',
            CampaignRole: 'jugador',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña sin tramas';
        component.Personaje.IdCampana = 7;
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 7,
                nombre: 'Campaña sin tramas',
                campaignRole: 'jugador',
                membershipStatus: 'activo',
            },
            politicaCreacion: {
                tiradaMinimaCaracteristica: null,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: null,
                permitirHomebrewGeneral: false,
                permitirVentajasDesventajas: true,
                permitirIgnorarRestriccionesAlineamiento: true,
                maxFuentesHomebrewGeneralesPorPersonaje: 0,
            },
        });

        component.actualizarTramas();
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(campanaSvcMock.getCampaignDetail).toHaveBeenCalledWith(7);
        expect(component.selectedCampaignPolicy?.permitirHomebrewGeneral).toBeFalse();
        expect(component.Personaje.Trama).toBe(component.tramaSinSeleccionCampana);
        expect(component.Personaje.Subtrama).toBe(component.subtramaSinSeleccionCampana);
    });

    it('resolverContextoIdsCreacion mantiene idCampana y omite trama/subtrama cuando la historia queda sin especificar', () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            Tramas: [{ Id: 10, Nombre: 'Trama 1', Subtramas: [{ Id: 100, Nombre: 'Sub 1' }] }],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = component.tramaSinSeleccionCampana;
        component.Personaje.Subtrama = component.subtramaSinSeleccionCampana;

        const contexto = (component as any).resolverContextoIdsCreacion();

        expect(contexto.idCampana).toBe(1);
        expect(contexto.idTrama).toBeNull();
        expect(contexto.idSubtrama).toBeNull();
    });

    it('puedeContinuarBasicos permite campaña sin trama ni subtrama concretas', () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Genero = 'Macho';
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Heironeous';
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = component.tramaSinSeleccionCampana;
        component.Personaje.Subtrama = component.subtramaSinSeleccionCampana;
        component.Personaje.Edad = 21;
        component.Personaje.Peso = 75;
        component.Personaje.Altura = 1.8;

        expect(component.puedeContinuarBasicos).toBeTrue();
    });

    it('puedeContinuarBasicos bloquea trama concreta sin subtrama', () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Genero = 'Macho';
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Heironeous';
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama 1';
        component.Personaje.Subtrama = '';
        component.Personaje.Edad = 21;
        component.Personaje.Peso = 75;
        component.Personaje.Altura = 1.8;

        expect(component.puedeContinuarBasicos).toBeFalse();
        expect(component.motivosBloqueoBasicos).toContain('Si eliges una trama concreta para la campaña, debes elegir también una subtrama. Si no, deja la historia sin especificar por ahora.');
    });

    it('canOpenCampaignManagement solo se activa para master o superior con permiso de crear campañas', () => {
        userSvcMock.CurrentPrivateProfile = { role: 'master' };
        userSvcMock.getCurrentRole.and.returnValue('master');
        userSvcMock.can.and.returnValue(true);

        expect(component.canOpenCampaignManagement).toBeTrue();
        expect(userSvcMock.can).toHaveBeenCalledWith('campanas', 'create');

        userSvcMock.can.calls.reset();
        userSvcMock.CurrentPrivateProfile = { role: 'jugador' };
        userSvcMock.getCurrentRole.and.returnValue('jugador');
        userSvcMock.can.and.returnValue(true);

        expect(component.canOpenCampaignManagement).toBeFalse();
        expect(userSvcMock.can).not.toHaveBeenCalled();
    });

    it('canOpenCampaignManagement admite admin aunque el CurrentPrivateProfile esté degradado', () => {
        userSvcMock.CurrentPrivateProfile = { role: 'jugador' };
        userSvcMock.getCurrentRole.and.returnValue('admin');
        userSvcMock.can.and.returnValue(true);

        expect(component.canOpenCampaignManagement).toBeTrue();
        expect(userSvcMock.can).toHaveBeenCalledWith('campanas', 'create');
    });

    it('abrirGestionCampanas navega al perfil privado en la sección de campañas cuando tiene permiso', () => {
        userSvcMock.CurrentPrivateProfile = { role: 'colaborador' };
        userSvcMock.getCurrentRole.and.returnValue('colaborador');
        userSvcMock.can.and.returnValue(true);

        component.abrirGestionCampanas();

        expect(userProfileNavigationSvcMock.openPrivateProfile).toHaveBeenCalledWith(jasmine.objectContaining({
            section: 'campanas',
        }));
    });

    it('abrirGestionCampanas no navega cuando no puede gestionar campañas', () => {
        userSvcMock.CurrentPrivateProfile = { role: 'jugador' };
        userSvcMock.getCurrentRole.and.returnValue('jugador');
        userSvcMock.can.and.returnValue(true);

        component.abrirGestionCampanas();

        expect(userProfileNavigationSvcMock.openPrivateProfile).not.toHaveBeenCalled();
    });

    it('syncSelectedCampaignPolicy aplica 3/1 al generador cuando el actor es jugador y la campaña fija esos límites', async () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            CampaignRole: 'jugador',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 1,
                nombre: 'Campaña A',
                campaignRole: 'jugador',
                membershipStatus: 'activo',
            },
            politicaCreacion: {
                tiradaMinimaCaracteristica: 3,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: 1,
                permitirHomebrewGeneral: true,
                permitirVentajasDesventajas: false,
                permitirIgnorarRestriccionesAlineamiento: false,
                maxFuentesHomebrewGeneralesPorPersonaje: 1,
            },
        });

        await (component as any).syncSelectedCampaignPolicy();

        expect(component.selectedCampaignPolicy?.tiradaMinimaCaracteristica).toBe(3);
        expect(nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado).toBe(3);
        expect(nuevoPSvc.EstadoFlujo.generador.tablasPermitidas).toBe(1);
    });

    it('syncSelectedCampaignPolicy no restringe el generador solo cuando el actor es el master activo', async () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            CampaignRole: 'master',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 1,
                nombre: 'Campaña A',
                campaignRole: 'master',
                membershipStatus: 'activo',
            },
            activeMasterUid: 'uid-actor',
            politicaCreacion: {
                tiradaMinimaCaracteristica: 3,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: 1,
                permitirHomebrewGeneral: true,
                permitirVentajasDesventajas: false,
                permitirIgnorarRestriccionesAlineamiento: false,
                maxFuentesHomebrewGeneralesPorPersonaje: 1,
            },
        });

        await (component as any).syncSelectedCampaignPolicy();

        expect(component.selectedCampaignPolicy?.tiradaMinimaCaracteristica).toBe(3);
        expect(nuevoPSvc.RestriccionCampanaGenerador).toEqual({ minimo: false, tablas: false });
        expect(nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado).toBe(13);
        expect(nuevoPSvc.EstadoFlujo.generador.tablasPermitidas).toBe(3);
    });

    it('syncSelectedCampaignPolicy restringe el generador si no puede confirmar activeMasterUid aunque campaignRole sea master', async () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            CampaignRole: 'master',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 1,
                nombre: 'Campaña A',
                campaignRole: 'master',
                membershipStatus: 'activo',
            },
            activeMasterUid: 'uid-otro',
            politicaCreacion: {
                tiradaMinimaCaracteristica: 3,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: 1,
                permitirHomebrewGeneral: true,
                permitirVentajasDesventajas: false,
                permitirIgnorarRestriccionesAlineamiento: false,
                maxFuentesHomebrewGeneralesPorPersonaje: 1,
            },
        });

        await (component as any).syncSelectedCampaignPolicy();

        expect(nuevoPSvc.RestriccionCampanaGenerador).toEqual({ minimo: true, tablas: true });
        expect(nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado).toBe(3);
        expect(nuevoPSvc.EstadoFlujo.generador.tablasPermitidas).toBe(1);
    });

    it('actualizarTramas sin campaña libera la restricción temporal del generador', () => {
        nuevoPSvc.aplicarRestriccionCampanaGenerador({
            tiradaMinimaCaracteristica: 3,
            maxTablasDadosCaracteristicas: 1,
        });
        component.Personaje.Campana = 'Sin campaña';

        component.actualizarTramas();

        expect(nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado).toBe(13);
        expect(nuevoPSvc.EstadoFlujo.generador.tablasPermitidas).toBe(3);
    });

    it('deidadesFiltradas bloquea nuevas deidades homebrew cuando la campaña no permite más fuentes (y la elegida cuenta)', () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.seleccionarRaza(crearRazaMock(false));
        component.catalogoDeidades = [
            ...crearDeidadesMock(),
            {
                Id: 99,
                Nombre: 'Diosa homebrew',
                Descripcion: '',
                Manual: { Id: 9, Nombre: 'Manual homebrew', Pagina: 1 },
                Alineamiento: { Id: 2, Id_basico: 2, Nombre: 'Legal neutral' },
                Arma: { Id: 1, Nombre: 'Espada larga' },
                Pabellon: { Id: 1, Nombre: 'Prueba' },
                Genero: { Id: 1, Nombre: 'Femenino' },
                Ambitos: [],
                Dominios: [],
                Oficial: false,
            } as any,
        ];
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;

        const deidadHomebrew = component.deidadesFiltradas.find((item) => item.nombre === 'Diosa homebrew');

        expect(deidadHomebrew?.disabled).toBeTrue();
        expect(`${deidadHomebrew?.etiqueta ?? ''}`).toContain('bloqueada por campaña');
        // Elegida igualmente (o con otra política), es una fuente más, la de su manual.
        const antes = (component as any).getCampaignCreationValidation().sourceCount;
        component.Personaje.Deidad = 'Diosa homebrew';
        const despues = (component as any).getCampaignCreationValidation();
        expect(despues.sourceCount).toBe(antes + 1);
        expect(despues.sources.map((fuente: any) => fuente.nombre)).toContain('Manual homebrew (Deidad: Diosa homebrew)');
        expect(despues.blocksExistingHomebrew).toBeTrue();
    });

    it('el selector de idiomas no ofrece los homebrew que la campaña no deja elegir; elegidos, cuentan como fuente', () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.seleccionarRaza(crearRazaMock(true));
        component.catalogoIdiomas = [
            { Id: 1, Nombre: 'Común', Descripcion: '', Secreto: false, Oficial: true },
            { Id: 28, Nombre: 'Vrykul', Descripcion: '', Secreto: false, Oficial: false },
        ] as any;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: false,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 0,
        };
        (component as any).selectedCampaignPolicyResolved = true;

        (component as any).abrirSelectorIdiomaParaVentaja(5);
        expect(component.idiomasDelSelector.map((idioma) => idioma.Nombre)).toEqual(['Común']);
        (component as any).cerrarSelectorIdiomaContexto('cancelado');

        component.Personaje.Idiomas = [{ Id: 28, Nombre: 'Vrykul', Oficial: false }] as any;
        const validation = (component as any).getCampaignCreationValidation();
        expect(validation.sources.map((fuente: any) => fuente.nombre)).toEqual(['Idioma: Vrykul']);
        expect(validation.blocksExistingHomebrew).toBeTrue();

        // Sin campaña, se ofrecen todos.
        component.Personaje.Campana = 'Sin campaña';
        (component as any).abrirSelectorIdiomaParaVentaja(5);
        expect(component.idiomasDelSelector.length).toBe(2);
    });

    it('las clases de monstruo: el aviso de la raza que se mira y del paso de clases, y la campaña que no las permite (Libris Mortis)', () => {
        const engendro = normalizeClase(claseDeMonstruoApi(ENGENDRO_VAMPIRICO));
        nuevoPSvc.setCatalogoClases([engendro]);
        const humano = baseApi('humano');
        const raza = normalizeRazaApi(razaDeMonstruoSobreApi(ENGENDRO_VAMPIRICO, humano, { Fuerza: 2, Carisma: 2 }));

        component.mirarRaza(raza);
        expect(component.avisoClaseDeMonstruoRazaMirada).toContain('Se juega con su clase, «Engendro vampírico»');
        component.mirarRaza(normalizeRazaApi(humano));
        expect(component.avisoClaseDeMonstruoRazaMirada).toBeNull();

        expect(nuevoPSvc.seleccionarRaza(raza, normalizeRazaApi(humano))).toBeTrue();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        expect(component.avisoClaseObligada).toContain('empieza con su clase, «Engendro vampírico», desde el 1.er nivel');

        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: null,
            permitirClasesDeMonstruo: false,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        const motivo = 'La campaña no permite las clases de monstruo y la raza «Engendro vampírico» se juega con la suya, '
            + '«Engendro vampírico». Elige otra campaña o «Sin campaña».';
        expect(component.motivosBloqueoBasicos).toContain(motivo);

        // Su máster se salta las reglas (`overrideReglasCampana`), y sin la opción en `false` no hay bloqueo.
        (component as any).selectedCampaignActiveMasterUid = 'uid-actor';
        expect(component.motivosBloqueoBasicos).not.toContain(motivo);
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        component.selectedCampaignPolicy = { ...component.selectedCampaignPolicy, permitirClasesDeMonstruo: true };
        expect(component.motivosBloqueoBasicos).not.toContain(motivo);
    });

    it('la campaña que no admite las líneas de sangre no las ofrece y avisa a quien ya tiene una, que puede quitarla', () => {
        const linea = normalizeRacial(lineaDeSangreApi());
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null, nepMaximoPersonajeNuevo: null, maxTablasDadosCaracteristicas: null, permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true, permitirIgnorarRestriccionesAlineamiento: true, maxFuentesHomebrewGeneralesPorPersonaje: null,
            permitirLineasDeSangre: false,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        const avisos = () => component.motivosBloqueoBasicos.filter((motivo) => motivo.includes(linea.Nombre));
        expect(component.ofreceLineaDeSangre).toBeFalse();

        component.elegirLineaDeSangre(linea);
        expect(component.ofreceLineaDeSangre).toBeTrue();
        expect(avisos().length).toBe(1);
        // Su máster se salta la opción.
        (component as any).selectedCampaignActiveMasterUid = 'uid-actor';
        expect(avisos()).toEqual([]);
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        component.elegirLineaDeSangre(null);
        expect(component.lineaDeSangre).toBeNull();
        expect(component.ofreceLineaDeSangre).toBeFalse();
        expect(avisos()).toEqual([]);
    });

    it('la clase que obliga la raza se ofrece aunque los filtros de la lista la oculten', () => {
        const engendro = normalizeClase(claseDeMonstruoApi(ENGENDRO_VAMPIRICO));
        nuevoPSvc.setCatalogoClases([engendro]);
        component.catalogoClases = [engendro];
        const humano = baseApi('humano');
        const raza = normalizeRazaApi(razaDeMonstruoSobreApi(ENGENDRO_VAMPIRICO, humano, { Fuerza: 2, Carisma: 2 }));
        expect(nuevoPSvc.seleccionarRaza(raza, normalizeRazaApi(humano))).toBeTrue();
        component.Personaje = nuevoPSvc.PersonajeCreacion;
        const visibles = () => component.clasesListadoFiltrado.map((item) => item.clase.Nombre);

        // Otro manual, el homebrew apagado, otro tipo de lanzador o un texto que no es el suyo: el engendro sigue.
        const filtros: Array<() => void> = [
            () => { component.filtroClasesManual = 'Manual del jugador 3.5'; },
            () => { component.incluirHomebrewClases = false; (engendro as any).Oficial = false; },
            () => { component.filtroClasesTipoLanzador = 'arcano'; },
            () => { component.filtroClasesTexto = 'guerrero'; },
        ];
        filtros.forEach((aplicar) => {
            aplicar();
            (component as any).recalcularClasesVisibles();
            expect(visibles()).withContext(JSON.stringify([component.filtroClasesManual, component.filtroClasesTipoLanzador,
                component.filtroClasesTexto])).toContain('Engendro vampírico');
        });
    });

    describe('lo que la raza mutada pide del personaje, al terminar', () => {
        const consulta = { idRazaBase: 2, idAlineamiento: 1, caracteristicas: { inteligencia: 2 }, clases: [{ idClase: 9, nivel: 1 }] };

        const preparar = (requisitos: any[] | Error) => {
            (component as any).razaYBaseRequisitos = { idRaza: 99, idBase: 2 };
            component.razaMutadaRequisitosNombre = 'Prole de Bahamut';
            personajeSvcMock.consultaRequisitosMutacion = jasmine.createSpy('consultaRequisitosMutacion').and.returnValue(consulta);
            spyOn(component as any, 'resolverIdAlineamientoCreacion').and.returnValue(1);
            razaSvcMock.comprobarRequisitosDelPersonaje = jasmine.createSpy('comprobarRequisitosDelPersonaje')
                .and.callFake(async () => {
                    if (requisitos instanceof Error)
                        throw requisitos;
                    return requisitos;
                });
            return spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        };

        it('si algo no se cumple, avisa con sus frases y no sigue a las tiradas de PG', async () => {
            const requisitos = [
                { Frase: 'Cualquier alineamiento no maligno', Cumple: true, Confirma_master: false },
                { Frase: 'Inteligencia 3', Cumple: false, Confirma_master: false },
                { Frase: 'Completar el Rito del Renacimiento', Cumple: null, Confirma_master: true },
            ];
            const swal = preparar(requisitos);

            expect(await (component as any).comprobarRequisitosMutacionAntesDeGuardar()).toBeFalse();

            expect(personajeSvcMock.consultaRequisitosMutacion).toHaveBeenCalledWith(
                component.Personaje, 2, 1, (component as any).nuevoPSvc.getProgresionLanzadorPersistible());
            expect(razaSvcMock.comprobarRequisitosDelPersonaje).toHaveBeenCalledWith(99, consulta);
            const aviso = swal.calls.mostRecent().args[0] as any;
            expect(aviso.title).toBe('Prole de Bahamut pide del personaje');
            expect(aviso.text).toBe('No se cumple: Inteligencia 3. Así no se podrá guardar el personaje con esta raza.');
            // El aviso de Básicos se queda con lo comprobado.
            expect(component.requisitosMutacion).toEqual(requisitos);
            expect(component.requisitosMutacionIncumplidos).toBeTrue();
        });

        it('si todo se cumple (o lo confirma el máster), sigue sin avisar', async () => {
            const swal = preparar([
                { Frase: 'Inteligencia 3', Cumple: true, Confirma_master: false },
                { Frase: 'Completar el Rito del Renacimiento', Cumple: null, Confirma_master: true },
            ]);
            expect(await (component as any).comprobarRequisitosMutacionAntesDeGuardar()).toBeTrue();
            expect(swal).not.toHaveBeenCalled();
        });

        it('si la API no responde, sigue (el alta lo comprueba al guardar); sin raza mutada, no pregunta', async () => {
            const swal = preparar(new Error('sin red'));
            expect(await (component as any).comprobarRequisitosMutacionAntesDeGuardar()).toBeTrue();
            expect(swal).not.toHaveBeenCalled();

            (component as any).razaYBaseRequisitos = null;
            razaSvcMock.comprobarRequisitosDelPersonaje.calls.reset();
            expect(await (component as any).comprobarRequisitosMutacionAntesDeGuardar()).toBeTrue();
            expect(razaSvcMock.comprobarRequisitosDelPersonaje).not.toHaveBeenCalled();
        });

        it('terminar no llega a las tiradas de PG si no se cumple', async () => {
            preparar([{ Frase: 'Inteligencia 3', Cumple: false, Confirma_master: false }]);
            spyOnProperty(component, 'mostrarBotonFinalizarCreacion', 'get').and.returnValue(true);
            spyOn(component as any, 'repartirDgRacialSinClases').and.resolveTo(false);
            spyOn(component as any, 'pedirIdiomasIniciales').and.resolveTo(true);
            spyOn(nuevoPSvc, 'hayLanzamientoRacialPendiente').and.returnValue(false);
            const pg = spyOn(component as any, 'abrirSelectorPuntosGolpe');

            await component.onFinalizarCreacionTemporal();
            expect(pg).not.toHaveBeenCalled();

            razaSvcMock.comprobarRequisitosDelPersonaje.and.resolveTo([{ Frase: 'Inteligencia 3', Cumple: true, Confirma_master: false }]);
            await component.onFinalizarCreacionTemporal();
            expect(pg).toHaveBeenCalledTimes(1);
        });
    });

    describe('fuentes homebrew de la campaña (las de la API, la misma lista que la oficialidad)', () => {
        const politica = (max: number) => ({
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: max,
        });
        const manualCasa = { Id: 9, Nombre: 'Manual de la casa', Pagina: 1 };

        beforeEach(() => {
            component.Personaje.Campana = 'Campaña A';
            component.Personaje.IdCampana = 1;
            component.seleccionarRaza(crearRazaMock(true));
            (component as any).selectedCampaignPolicyResolved = true;
        });

        it('cuentan los raciales y los conjuros homebrew (antes la web no los contaba y la API sí)', () => {
            component.selectedCampaignPolicy = politica(1);
            component.Personaje.Raciales = [{ Id: 50, Nombre: 'Racial de la casa', Oficial: false }] as any;
            component.Personaje.Conjuros = [{ Id: 70, Nombre: 'Rayo de la casa', Oficial: false, Manual: 'Manual de la casa' }] as any;

            const validation = (component as any).getCampaignCreationValidation();

            expect(validation.sourceCount).toBe(2);
            expect(validation.sources.map((fuente: any) => fuente.nombre)).toEqual([
                'Racial: Racial de la casa',
                'Manual de la casa (Conjuro: Rayo de la casa)',
            ]);
            expect(validation.blocksExistingHomebrew).toBeTrue();
        });

        it('dos elementos homebrew del mismo manual son una sola fuente, como en la API', () => {
            component.selectedCampaignPolicy = politica(1);
            component.Personaje.DotesContextuales = [
                { Dote: { Id: 80, Nombre: 'Dote de la casa', Oficial: false, Manual: manualCasa }, Contexto: { Entidad: 'personaje' } },
                { Dote: { Id: 81, Nombre: 'Otra dote de la casa', Oficial: false, Manual: manualCasa }, Contexto: { Entidad: 'personaje' } },
            ] as any;

            const validation = (component as any).getCampaignCreationValidation();

            expect(validation.sourceCount).toBe(1);
            expect(validation.sources[0].nombre).toBe('Manual de la casa (Dote: Dote de la casa, Dote: Otra dote de la casa)');
            expect(validation.blocksExistingHomebrew).toBeFalse();
            // Otra dote de ese manual no gasta otra fuente; la de otro manual, sí.
            expect((component as any).getCampaignBlockedReasonForCandidate('dote', { Id: 82, Nombre: 'Tercera', Oficial: false, Manual: manualCasa })).toBeNull();
            expect((component as any).getCampaignBlockedReasonForCandidate('dote', { Id: 83, Nombre: 'Ajena', Oficial: false, Manual: { Id: 10, Nombre: 'Otro manual', Pagina: 1 } }))
                .toContain('bloqueada por campaña');
        });

        it('cuentan los chakras homebrew de la formación (donde se moldea y al que se vincula), como la API', () => {
            component.selectedCampaignPolicy = politica(0);
            component.incarnumFusiones = [{ Id: 40, Nombre: 'Fusión del libro', Oficial: true }] as any;
            component.incarnumChakras = [
                { Id: 3, Nombre: 'Corona', Oficial: true },
                { Id: 12, Nombre: 'Chakra de la casa', Oficial: false },
            ] as any;
            component.formacionIncarnum = {
                fusiones: [{ idFusion: 40, idClase: null, idChakra: 3, idChakraVinculo: 12, esencia: 0 }],
                receptaculos: [],
            };

            const validation = (component as any).getCampaignCreationValidation();

            expect(validation.sources.map((fuente: any) => [fuente.key, fuente.nombre])).toEqual([['chakras:12', 'Chakra: Chakra de la casa']]);
            expect(validation.blocksExistingHomebrew).toBeTrue();
        });
    });

    it('un chakra homebrew de la formación vuelve homebrew la ficha', () => {
        component.seleccionarRaza(crearRazaMock(true));
        component.incarnumFusiones = [{ Id: 40, Nombre: 'Fusión del libro', Oficial: true }] as any;
        component.incarnumChakras = [{ Id: 12, Nombre: 'Chakra de la casa', Oficial: false }] as any;
        component.formacionIncarnum = { fusiones: [{ idFusion: 40, idClase: null, idChakra: 12, idChakraVinculo: null, esencia: 0 }], receptaculos: [] };

        component.recalcularOficialidad();

        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('la formación con una fusión o un chakra homebrew se confirma antes; al cancelar, sigue en la formación', async () => {
        component.seleccionarRaza(crearRazaMock(true));
        component.incarnumFusiones = [
            { Id: 40, Nombre: 'Fusión del libro', Oficial: true },
            { Id: 41, Nombre: 'Fusión de la casa', Oficial: false },
        ] as any;
        component.incarnumChakras = [{ Id: 3, Nombre: 'Corona', Oficial: true }, { Id: 12, Nombre: 'Chakra de la casa', Oficial: false }] as any;
        component.formacionAbierta = true;
        const continuar = spyOn<any>(component, 'abrirSelectorPuntosGolpe');
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        const formacion = {
            fusiones: [
                { idFusion: 40, idClase: null, idChakra: 12, idChakraVinculo: null, esencia: 0 },
                { idFusion: 41, idClase: null, idChakra: 3, idChakraVinculo: null, esencia: 0 },
            ],
            receptaculos: [],
        };

        expect(await component.onConfirmarFormacion(formacion)).toBeFalse();
        expect(component.formacionIncarnum).toBeNull();
        expect(component.formacionAbierta).toBeTrue();
        expect(continuar).not.toHaveBeenCalled();
        expect(component.Personaje.Oficial).toBeTrue();
        const html = `${(swalSpy.calls.mostRecent().args[0] as any).html}`;
        expect(html).toContain('Crisol de almas homebrew: Fusión de la casa');
        expect(html).toContain('Chakra homebrew: Chakra de la casa');

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        expect(await component.onConfirmarFormacion(formacion)).toBeTrue();
        expect(component.formacionIncarnum).toEqual(formacion);
        expect(continuar).toHaveBeenCalled();
        expect(component.Personaje.Oficial).toBeFalse();

        // Lo oficial no pregunta.
        swalSpy.calls.reset();
        component.Personaje.Oficial = true;
        await component.onConfirmarFormacion({ fusiones: [{ idFusion: 40, idClase: null, idChakra: 3, idChakraVinculo: null, esencia: 0 }], receptaculos: [] });
        expect(swalSpy).not.toHaveBeenCalled();
    });

    it('getInconsistenciasManual incluye peso, altura y edad fuera de rango (la edad, solo por debajo de la mayoría de edad)', () => {
        component.Personaje.Edad = 12;
        component.Personaje.Peso = 120;
        component.Personaje.Altura = 2.2;

        const inconsistencias = component.getInconsistenciasManual();

        expect(inconsistencias.some(i => i.includes('Edad por debajo de la mayoría de edad'))).toBeTrue();
        expect(inconsistencias).toContain('Peso fuera de rango: 120 kg (típico 55-85 kg).');
        expect(inconsistencias).toContain('Altura fuera de rango: 2,2 m (típico 1,5-1,9 m).');
    });

    it('getInconsistenciasManual incluye deidad no oficial', () => {
        component.Personaje.Deidad = 'Dios inventado';
        const inconsistencias = component.getInconsistenciasManual();
        expect(inconsistencias.some(i => i.includes('Deidad no oficial'))).toBeTrue();
    });

    it('getInconsistenciasManual registra conflicto duro de raza en prioridad 3 sin forzar homebrew hasta confirmar', () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.Alineamiento = 'Legal neutral';
        component.Personaje.Deidad = 'No tener deidad';
        const inconsistencias = component.getInconsistenciasManual();
        expect(inconsistencias.some(i => i.includes('Alineamiento incompatible con raza'))).toBeTrue();
        component.recalcularOficialidad();
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('getInconsistenciasManual detecta referencia racial desde Ley/Moral cuando Basico es No aplica', () => {
        component.seleccionarRaza(crearRazaConPreferenciasSinBasico(['Casi siempre legal', 1, false, 2], ['Casi siempre maligno', -1, false, 2]));
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'No tener deidad';

        const inconsistencias = component.getInconsistenciasManual();

        expect(inconsistencias.some(i => i.includes('extremadamente inusual'))).toBeTrue();
    });

    it('recalcularOficialidad mantiene oficial hasta confirmar cuando hay conflicto duro de deidad', () => {
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Gruumsh';
        component.recalcularOficialidad();
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('recalcularOficialidad no fuerza homebrew antes de elegir raza', () => {
        component.Personaje.Oficial = true;

        component.recalcularOficialidad();

        expect(component.Personaje.Oficial).toBeTrue();
        expect(component.homebrewForzado).toBeFalse();
    });

    it('selector de deidad muestra listado completo y conserva No tener deidad como primera opción', () => {
        component.Personaje.Deidad = component.deidadSinSeleccion;

        const deidades = component.deidadesFiltradas;
        expect(deidades[0].nombre).toBe(component.deidadSinSeleccion);
        expect(deidades.map((item) => item.nombre)).toContain('Heironeous');
        expect(deidades.map((item) => item.nombre)).toContain('Gruumsh');
        expect(deidades.map((item) => item.nombre)).toContain('St. Cuthbert');
    });

    it('onDeidadChange normaliza vacío a No tener deidad', () => {
        component.Personaje.Deidad = '';

        component.onDeidadChange();

        expect(component.Personaje.Deidad).toBe(component.deidadSinSeleccion);
    });

    it('onDeidadChange mantiene la deidad seleccionada', () => {
        component.Personaje.Deidad = 'Gruumsh';

        component.onDeidadChange();

        expect(component.Personaje.Deidad).toBe('Gruumsh');
    });

    it('puedeAbrirDetalleDeidadSeleccionada solo vale true para deidades presentes en catálogo', () => {
        component.Personaje.Deidad = 'Heironeous';
        expect(component.puedeAbrirDetalleDeidadSeleccionada).toBeTrue();

        component.Personaje.Deidad = component.deidadSinSeleccion;
        expect(component.puedeAbrirDetalleDeidadSeleccionada).toBeFalse();

        component.Personaje.Deidad = 'Dios inventado';
        expect(component.puedeAbrirDetalleDeidadSeleccionada).toBeFalse();
    });

    it('abrirDetallesDeidadSeleccionada reutiliza el evento de detalles por nombre', () => {
        component.Personaje.Deidad = 'Heironeous';
        const emitSpy = spyOn(component.deidadDetallesPorNombre, 'emit');

        component.abrirDetallesDeidadSeleccionada();

        expect(emitSpy).toHaveBeenCalledOnceWith('Heironeous');
    });

    it('abrirDetallesDeidadSeleccionada no emite si la deidad no existe en catálogo', () => {
        component.Personaje.Deidad = 'Dios inventado';
        const emitSpy = spyOn(component.deidadDetallesPorNombre, 'emit');

        component.abrirDetallesDeidadSeleccionada();

        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('abrirInfoAlineamientoRacial abre el modal propio con preferencias y feedback', () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.Alineamiento = 'Neutral bueno';
        component.onAlineamientoChange();

        component.abrirInfoAlineamientoRacial();

        expect(component.modalInformacionBasicosAbierto).toBeTrue();
        expect(component.informacionBasicosModalTitulo).toBe('Alineamiento racial');
        expect(component.informacionBasicosModalSecciones[0].titulo).toBe('Preferencias de la raza');
        expect(component.informacionBasicosModalSecciones[0].items).toContain('Ley / normas: Siempre legal');
        expect(component.informacionBasicosModalSecciones[1].titulo).toBe('Estado actual');
        expect(component.informacionBasicosModalSecciones[1].items?.join(' ')).toContain('Neutral bueno');
    });

    it('abrirInfoAlineamientoRacial no lista valores de alineamiento que no aplican y unifica etiquetas', () => {
        component.seleccionarRaza(crearRazaConPreferenciasSinBasico(['Tendencia a ser caótico', -1, false, 1], ['Tendencia a ser bueno', 1, false, 1]));

        component.abrirInfoAlineamientoRacial();

        expect(component.informacionBasicosModalSecciones[0].items).toEqual([
            'Ley / normas: Tendencia a ser caótico',
            'Moral / trato: Tendencia a ser bueno',
        ]);
    });

    it('abrirInfoEdadRacial abre el modal propio con rangos listados y contexto actual', () => {
        component.seleccionarRaza(crearRazaMock());
        component.onEdadChange(45);

        component.abrirInfoEdadRacial();

        expect(component.informacionBasicosModalTitulo).toBe('Rangos de edad');
        expect(component.informacionBasicosModalSecciones[0].titulo).toBe('Edades de la raza');
        expect(component.informacionBasicosModalSecciones[0].items).toEqual([
            'Adulto: 20',
            'Mediana: 40',
            'Viejo: 60',
            'Venerable: 80',
        ]);
        expect(component.informacionBasicosModalSecciones[1].lineas).toEqual([
            'Mediana edad',
            'Por envejecer: −1 a Fue, Des y Con; +1 a Int, Sab y Car (ninguna baja de 1).',
        ]);
        expect(component.edadRangosHint).toBe('Mediana edad: −1 a Fue, Des y Con; +1 a Int, Sab y Car');
        component.onEdadChange(25);
        expect(component.edadRangosHint).toBe('Adulto 20, Mediana 40, Viejo 60, Venerable 80');
    });

    it('las etapas de edad salen de las edades de la raza: viejo hasta la venerable y venerable desde ella (MJ, tabla 6-5)', () => {
        component.seleccionarRaza(crearRazaMock());

        component.onEdadChange(19);
        expect(component.etapaEdadActual).toBe('Joven');
        component.onEdadChange(20);
        expect(component.etapaEdadActual).toBe('Adulto');
        component.onEdadChange(60);
        expect(component.etapaEdadActual).toBe('Viejo');
        component.onEdadChange(79);
        expect(component.etapaEdadActual).toBe('Viejo');
        component.onEdadChange(80);
        expect(component.etapaEdadActual).toBe('Venerable');
        component.onEdadChange(95);
        expect(component.etapaEdadActual).toBe('Venerable');
        expect(component.edadMensajeContextual).toContain('edad máxima');
    });

    it('pasar de la edad venerable no vuelve homebrew el personaje; no llegar a la mayoría de edad, sí', () => {
        component.seleccionarRaza(crearRazaMock());
        component.Personaje.Deidad = 'No tener deidad';

        component.onEdadChange(95);
        expect(component.edadFueraRango).toBeFalse();
        expect(component.getInconsistenciasManual().some((i) => i.includes('Edad'))).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();

        component.onEdadChange(15);
        expect(component.edadFueraRango).toBeTrue();
        expect(component.getInconsistenciasManual()).toContain('Edad por debajo de la mayoría de edad de la raza: 15 (adulto a los 20).');
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('pasar de la edad máxima de la raza (venerable + sus dados, tabla 6-5) sí la vuelve homebrew, con aviso', () => {
        const raza = crearRazaMock();
        (raza as any).Edad_maxima_dados = 2;
        (raza as any).Edad_maxima_caras = 20;
        component.seleccionarRaza(raza);
        component.Personaje.Deidad = 'No tener deidad';
        const maxima = Number(raza.Edad_venerable) + 40;

        component.onEdadChange(maxima);
        expect(component.edadFueraRango).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();

        component.onEdadChange(maxima + 1);
        expect(component.edadFueraRango).toBeTrue();
        expect(component.textoEdadFueraRango).toContain('Edad por encima de la edad máxima de la raza');
        expect(component.getInconsistenciasManual()).toContain(
            `Edad por encima de la edad máxima de la raza: ${maxima + 1} (venerable a los ${raza.Edad_venerable}, +2d20: como mucho ${maxima}).`);
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('la edad inicial por clase (MJ tabla 6-4): empieza con una edad que vale para cualquier clase, se puede tirar y la ayuda da cada grupo', () => {
        const raza = crearRazaMock();
        Object.assign(raza, {
            Edad_inicial_dados_1: 1, Edad_inicial_caras_1: 4, Edad_inicial_dados_2: 1, Edad_inicial_caras_2: 6,
            Edad_inicial_dados_3: 2, Edad_inicial_caras_3: 6,
        });
        component.catalogoClases = [
            { Id: 7, Nombre: 'Guerrero', Grupo_edad_inicial: 2, Oficial: true, Prestigio: false } as any,
            { Id: 9, Nombre: 'Mago', Grupo_edad_inicial: 3, Oficial: true, Prestigio: false } as any,
        ];
        component.seleccionarRaza(raza);

        // La mayoría de edad más los dados del grupo que más tira (2d6): 20 + 2.
        expect(component.Personaje.Edad).toBe(22);
        expect(component.edadInicialGrupos.map((g) => `${g.clases}: ${g.dados} (${g.minima})`))
            .toEqual(['grupo 1: +1d4 (21)', 'Guerrero: +1d6 (21)', 'Mago: +2d6 (22)']);
        // Tirar: la mayoría de edad más 2d6.
        component.tirarEdadInicial(3);
        expect(component.Personaje.Edad).toBeGreaterThanOrEqual(22);
        expect(component.Personaje.Edad).toBeLessThanOrEqual(32);
    });

    it('con la clase del primer nivel, una edad por debajo de su edad inicial vuelve homebrew la ficha, con su motivo', () => {
        const raza = crearRazaMock();
        Object.assign(raza, { Edad_inicial_dados_2: 1, Edad_inicial_caras_2: 6 });
        component.seleccionarRaza(raza);
        component.Personaje.Deidad = 'No tener deidad';
        component.onEdadChange(20);
        expect(component.edadFueraRango).toBeFalse();

        spyOn((component as any).nuevoPSvc, 'clasePrimerNivel').and.returnValue({ Id: 7, Nombre: 'guerrero', Grupo_edad_inicial: 2 });
        component.recalcularOficialidad();
        expect(component.edadFueraRango).toBeTrue();
        expect(component.textoEdadFueraRango)
            .toBe('Edad por debajo de la edad inicial de guerrero: 20 (adulto a los 20, +1d6: al menos 21). El personaje será homebrew.');
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('una raza sin edades no comprueba la edad (antes, cualquier edad la volvía homebrew)', () => {
        const raza = crearRazaMock();
        raza.Edad_adulto = 0;
        raza.Edad_mediana = 0;
        raza.Edad_viejo = 0;
        raza.Edad_venerable = 0;
        component.seleccionarRaza(raza);
        component.Personaje.Deidad = 'No tener deidad';

        component.onEdadChange(40);

        expect(component.edadFueraRango).toBeFalse();
        expect(component.etapaEdadActual).toBe('Sin edades en la raza');
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('si existe una deidad custom en el personaje, también aparece en el selector', () => {
        component.Personaje.Deidad = 'Dios inventado';

        const deidades = component.deidadesFiltradas;
        expect(deidades.map((item) => item.nombre)).toContain('Dios inventado');
    });

    it('recalcularOficialidad pone false con contradicciones de manual', () => {
        component.Personaje.Peso = 999;
        component.recalcularOficialidad();
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('una raza sin altura o peso (0) no tiene rango y no los comprueba', () => {
        const raza = crearRazaMock();
        raza.Altura_rango_inf = 0;
        raza.Altura_rango_sup = 0;
        raza.Peso_rango_inf = 0;
        raza.Peso_rango_sup = 0;
        component.seleccionarRaza(raza);
        component.Personaje.Deidad = 'No tener deidad';

        component.onPesoChange(70);
        component.onAlturaChange(1.8);

        expect(component.pesoFueraRango).toBeFalse();
        expect(component.alturaFueraRango).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('continuarDesdeBasicos no vuelve a preguntar por el peso si la ficha ya es homebrew por otra cosa', async () => {
        component.seleccionarRaza(crearRazaMock(false));
        component.Personaje.Deidad = 'No tener deidad';
        component.Personaje.Peso = 999;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy.calls.allArgs().some((args) => (args[0] as any)?.title === 'Tus elecciones van en contra de los manuales')).toBeFalse();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('continuarDesdeBasicos cancela al rechazar alerta', async () => {
        component.Personaje.Peso = 999;
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.continuarDesdeBasicos();

        expect(component.modalCaracteristicasAbierto).toBeFalse();
    });

    it('continuarDesdeBasicos abre modal al aceptar alerta', async () => {
        component.Personaje.Peso = 999;
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('continuarDesdeBasicos configura Swal de inconsistencias con returnFocus desactivado', async () => {
        component.Personaje.Peso = 999;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).toHaveBeenCalled();
        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(swalConfig.returnFocus).toBeFalse();
    });

    it('continuarDesdeBasicos con conflicto duro de raza en prioridad 3 marca homebrew al confirmar', async () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.Alineamiento = 'Legal neutral';
        component.Personaje.Deidad = 'No tener deidad';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).toHaveBeenCalledTimes(1);
        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.html ?? ''}`).toContain('Regla dura de alineamiento');
        expect(`${swalConfig.html ?? ''}`).toContain('tu raza exige');
        expect(`${swalConfig.html ?? ''}`).toContain('quedará marcado como homebrew');
        expect(component.Personaje.Oficial).toBeFalse();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('continuarDesdeBasicos bloquea el avance si la campaña no permite saltarse alineamiento', async () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.Campana = 'Caballeros';
        component.Personaje.IdCampana = 1;
        component.Personaje.Alineamiento = 'Legal neutral';
        component.Personaje.Deidad = 'No tener deidad';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: 3,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: 1,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: false,
            permitirIgnorarRestriccionesAlineamiento: false,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.title ?? ''}`).toContain('La campaña no permite este alineamiento');
        expect(`${swalConfig.html ?? ''}`).toContain('Esta campaña no permite saltarse restricciones de alineamiento');
        expect(component.modalCaracteristicasAbierto).toBeFalse();
    });

    it('un PNJ de una campaña que no deja saltarse el alineamiento puede saltárselo, como en la corrección y la API (homebrew, con aviso)', async () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.tipo = 'pnj';
        expect(component.esPnjCreacion).toBeTrue();
        component.Personaje.Campana = 'Caballeros';
        component.Personaje.IdCampana = 1;
        component.Personaje.Alineamiento = 'Legal neutral';
        component.Personaje.Deidad = 'No tener deidad';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: 3,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: 1,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: false,
            permitirIgnorarRestriccionesAlineamiento: false,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        // Solo su máster crea PNJ en la campaña.
        (component as any).selectedCampaignActiveMasterUid = 'uid-actor';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.title ?? ''}`).not.toContain('La campaña no permite');
        expect(`${swalConfig.html ?? ''}`).toContain('quedará marcado como homebrew');
        expect(component.Personaje.Oficial).toBeFalse();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('continuarDesdeBasicos no exige el alineamiento de la deidad a todos (MJ cap. 3: un guerrero LB de Gruumsh sigue siendo oficial)', async () => {
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Gruumsh';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).not.toHaveBeenCalled();
        expect(component.Personaje.Oficial).toBeTrue();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('el selector de idiomas adicionales solo ofrece los de la lista de la raza mientras está abierto (MJ cap. 2)', () => {
        component.catalogoIdiomas = [
            { Id: 8, Nombre: 'Élfico', Descripcion: '', Secreto: false, Oficial: true },
            { Id: 13, Nombre: 'Gigante', Descripcion: '', Secreto: false, Oficial: true },
        ] as any;
        (nuevoPSvc as any).razaSeleccionada = { Idiomas_adicionales_cualquiera: false, Idiomas_adicionales: [{ Id: 13, Nombre: 'Gigante' }] };

        void component.abrirSelectorIdiomasIniciales(1);
        const ofrecidos = component.catalogoIdiomas;

        expect(ofrecidos.map((idioma) => idioma.Nombre)).toEqual(['Gigante']);
        expect(component.catalogoIdiomas).toBe(ofrecidos);
        (component as any).cerrarSelectorIdiomaContexto('cancelado');
        expect(component.catalogoIdiomas.length).toBe(2);
    });

    it('la regla de la deidad solo la tienen las clases con Alineamiento_deidad (el clérigo): LB de Gruumsh, incompatible y homebrew', () => {
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'Gruumsh';
        const guerrero = crearClaseMock({ Id: 7, Nombre: 'Guerrero' });
        const clerigo = crearClaseMock({ Id: 4, Nombre: 'Clérigo', Alineamiento_deidad: true });

        const compatGuerrero = (component as any).evaluarCompatibilidadAlineamientoClase(guerrero);
        const compatClerigo = (component as any).evaluarCompatibilidadAlineamientoClase(clerigo);

        expect(compatGuerrero.estado).toBe('compatible');
        expect(compatClerigo.estado).toBe('incompatible');
        expect(compatClerigo.requiereConfirmacion).toBeTrue();
        expect(compatClerigo.marcaHomebrew).toBeTrue();
        expect(compatClerigo.tooltip).toContain('Gruumsh');
    });

    it('continuarDesdeBasicos bloquea si la campaña prohíbe todo el homebrew y la raza ya es homebrew', async () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            CampaignRole: 'jugador',
            Tramas: [],
        }];
        component.seleccionarRaza(crearRazaMock(false));
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 1,
                nombre: 'Campaña A',
                campaignRole: 'jugador',
                membershipStatus: 'activo',
            },
            politicaCreacion: {
                tiradaMinimaCaracteristica: null,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: null,
                permitirHomebrewGeneral: false,
                permitirVentajasDesventajas: true,
                permitirIgnorarRestriccionesAlineamiento: true,
                maxFuentesHomebrewGeneralesPorPersonaje: 0,
            },
        });
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.title ?? ''}`).toContain('La campaña bloquea continuar');
        expect(`${swalConfig.html ?? ''}`).toContain('no permite homebrew general');
        expect(component.modalCaracteristicasAbierto).toBeFalse();
    });

    it('puedeContinuarBasicos es false cuando la campaña ya bloquea el homebrew elegido', () => {
        component.seleccionarRaza(crearRazaMock(false));
        component.Personaje.Nombre = 'Aranel';
        component.Personaje.Genero = 'Hembra';
        component.Personaje.Deidad = 'No tener deidad';
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.Personaje.Edad = 120;
        component.Personaje.Peso = 42;
        component.Personaje.Altura = 1.8;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: false,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 0,
        };
        (component as any).selectedCampaignPolicyResolved = true;

        expect(component.puedeContinuarBasicos).toBeFalse();
        expect(component.motivosBloqueoBasicos.some((motivo) => motivo.includes('no permite homebrew general'))).toBeTrue();
    });

    it('motivosBloqueoBasicos informa cuando la politica de campaña sigue cargando', () => {
        component.Personaje.Nombre = 'Aranel';
        component.Personaje.Genero = 'Hembra';
        component.Personaje.Deidad = 'No tener deidad';
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.Personaje.Edad = 120;
        component.Personaje.Peso = 42;
        component.Personaje.Altura = 1.8;
        (component as any).selectedCampaignPolicyLoading = true;

        expect(component.puedeContinuarBasicos).toBeFalse();
        expect(component.motivosBloqueoBasicos).toContain('Se está cargando la política de creación de la campaña seleccionada.');
    });

    it('continuarDesdeBasicos sigue bloqueando homebrew aunque el actor sea el activeMasterUid', async () => {
        component.Campanas = [{
            Id: 1,
            Nombre: 'Campaña A',
            CampaignRole: 'master',
            Tramas: [],
        }];
        component.seleccionarRaza(crearRazaMock(false));
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.resolveTo({
            campaign: {
                id: 1,
                nombre: 'Campaña A',
                campaignRole: 'master',
                membershipStatus: 'activo',
            },
            activeMasterUid: 'uid-actor',
            politicaCreacion: {
                tiradaMinimaCaracteristica: 3,
                nepMaximoPersonajeNuevo: null,
                maxTablasDadosCaracteristicas: 1,
                permitirHomebrewGeneral: false,
                permitirVentajasDesventajas: true,
                permitirIgnorarRestriccionesAlineamiento: true,
                maxFuentesHomebrewGeneralesPorPersonaje: 0,
            },
        });
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.title ?? ''}`).toContain('La campaña bloquea continuar');
        expect(`${swalConfig.html ?? ''}`).toContain('no permite homebrew general');
        expect(component.modalCaracteristicasAbierto).toBeFalse();
        expect(nuevoPSvc.RestriccionCampanaGenerador).toEqual({ minimo: false, tablas: false });
    });

    it('deidad permite diferencia de un paso sin conflicto duro', async () => {
        component.Personaje.Alineamiento = 'Legal bueno';
        component.Personaje.Deidad = 'St. Cuthbert';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).not.toHaveBeenCalled();
        expect(component.Personaje.Oficial).toBeTrue();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('continuarDesdeBasicos avisa de la raza y no de la deidad (la deidad se comprueba con la clase que tenga esa regla)', async () => {
        component.seleccionarRaza(crearRazaConPrioridadNoDura());
        component.Personaje.Alineamiento = 'Caotico maligno';
        component.Personaje.Deidad = 'Heironeous';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).toHaveBeenCalledTimes(1);
        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.html ?? ''}`).toContain('tu raza suele exigir');
        expect(`${swalConfig.html ?? ''}`).not.toContain('tu deidad exige');
        expect(`${swalConfig.html ?? ''}`).toContain('1 entre un millón');
    });

    it('continuarDesdeBasicos no marca homebrew por conflicto duro si el usuario cancela', async () => {
        component.seleccionarRaza(crearRazaConConflictoDuroAlineamiento());
        component.Personaje.Alineamiento = 'Legal neutral';
        component.Personaje.Deidad = 'No tener deidad';
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.continuarDesdeBasicos();

        expect(component.Personaje.Oficial).toBeTrue();
        expect(component.modalCaracteristicasAbierto).toBeFalse();
    });

    it('raza con preferencia casi siempre muestra advertencia pero no marca homebrew', async () => {
        component.seleccionarRaza(crearRazaConPrioridadNoDura());
        component.Personaje.Alineamiento = 'Caotico maligno';
        component.Personaje.Deidad = 'No tener deidad';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).toHaveBeenCalledTimes(1);
        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.html ?? ''}`).toContain('Advertencias');
        expect(`${swalConfig.html ?? ''}`).toContain('1 entre un millón');
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('continuarDesdeBasicos abre ventana flotante en escritorio', async () => {
        spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1600);
        spyOnProperty(window, 'innerHeight', 'get').and.returnValue(900);

        await component.continuarDesdeBasicos();

        expect(component.ventanaDetalleAbierta).toBeTrue();
    });

    it('continuarDesdeBasicos no abre ventana flotante en layout móvil/tablet', async () => {
        spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1024);
        spyOnProperty(window, 'innerHeight', 'get').and.returnValue(800);

        await component.continuarDesdeBasicos();

        expect(component.ventanaDetalleAbierta).toBeFalse();
    });

    it('onSolicitarCerrarVentanaDetalle emite cierre al confirmar', async () => {
        component.ventanaDetalleAbierta = true;
        const emitSpy = spyOn(component.cerrarNuevoPersonajeSolicitado, 'emit');
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.onSolicitarCerrarVentanaDetalle();

        expect(component.ventanaDetalleAbierta).toBeFalse();
        expect(emitSpy).toHaveBeenCalled();
    });

    it('onSolicitarCerrarVentanaDetalle mantiene ventana si cancela', async () => {
        component.ventanaDetalleAbierta = true;
        const emitSpy = spyOn(component.cerrarNuevoPersonajeSolicitado, 'emit');
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.onSolicitarCerrarVentanaDetalle();

        expect(component.ventanaDetalleAbierta).toBeTrue();
        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('reenvia la referencia de ventaja desde la vista previa', () => {
        const emitSpy = spyOn(component.ventajaDetallesPorNombre, 'emit');
        component.verDetallesVentajaDesdeReferencia({ nombre: 'Bendecido', origen: 'Ventaja' });
        expect(emitSpy).toHaveBeenCalledWith({ nombre: 'Bendecido', origen: 'Ventaja' });
    });

    it('resuelve clase desde la preview y emite detalle de clase', () => {
        const clase = crearClaseMock({ Id: 901, Nombre: 'Mago' });
        component.catalogoClases = [clase];
        const emitSpy = spyOn(component.claseDetalles, 'emit');

        component.verDetallesClaseDesdeFicha('Mago');

        expect(emitSpy).toHaveBeenCalledWith(clase);
    });

    it('tituloVentanaDetalle usa el nombre del personaje cuando existe', () => {
        component.Personaje.Nombre = 'Pepe';
        expect(component.tituloVentanaDetalle).toBe('Pepe - En creación');
    });

    it('tituloVentanaDetalle usa fallback cuando no hay nombre', () => {
        component.Personaje.Nombre = '   ';
        expect(component.tituloVentanaDetalle).toBe('Sin nombre - En creación');
    });

    it('continuarDesdeBasicos sin inconsistencias abre modal sin alerta', async () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Peso = 55;
        component.Personaje.Altura = 1.5;
        component.Personaje.Edad = 20;
        component.Personaje.Deidad = 'Heironeous';
        component.Personaje.Alineamiento = 'Legal bueno';
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeBasicos();

        expect(swalSpy).not.toHaveBeenCalled();
        expect(component.modalCaracteristicasAbierto).toBeTrue();
    });

    it('continuarDesdeBasicos autorrellena contexto y personalidad cuando están vacíos', async () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Contexto = '   ';
        component.Personaje.Personalidad = '';

        await component.continuarDesdeBasicos();

        expect(component.Personaje.Contexto).toBe(component.fallbackContexto);
        expect(component.Personaje.Personalidad).toBe(component.fallbackPersonalidad);
    });

    it('continuarDesdeBasicos no sobreescribe contexto ni personalidad si ya tenían valor', async () => {
        component.Personaje.Nombre = 'Aldric';
        component.Personaje.Contexto = 'Contexto custom';
        component.Personaje.Personalidad = 'Personalidad custom';

        await component.continuarDesdeBasicos();

        expect(component.Personaje.Contexto).toBe('Contexto custom');
        expect(component.Personaje.Personalidad).toBe('Personalidad custom');
    });

    it('no avanza a Plantillas sin características generadas', () => {
        component.irAPlantillas();
        expect(component.selectedInternalTabIndex).toBe(1);
    });

    it('finalizarGeneracionCaracteristicas aplica valores y avanza a Plantillas', async () => {
        const asignaciones: AsignacionCaracteristicas = {
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        };

        await component.finalizarGeneracionCaracteristicas(asignaciones);

        expect(component.caracteristicasGeneradas).toBeTrue();
        expect(component.selectedInternalTabIndex).toBe(2);
        expect(component.Personaje.Fuerza).toBe(14);
        expect(component.Personaje.Destreza).toBe(17);
        expect(component.Personaje.Constitucion).toBe(11);
        expect(component.Personaje.ModDestreza).toBe(3);
    });

    it('si la raza aporta DGs con puntos de habilidad, tras básicos entra en habilidades', async () => {
        const razaConDgs = crearRazaMock();
        razaConDgs.Dgs_adicionales.Cantidad = 2;
        razaConDgs.Dgs_adicionales.Puntos_habilidad = 2;
        razaConDgs.Dgs_adicionales.Multiplicador_puntos_habilidad = 1;
        component.seleccionarRaza(razaConDgs);

        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
        expect(component.selectedInternalTabIndex).toBe(5);
    });

    it('flujo de tabs: Plantillas -> Ventajas y desventajas', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        await component.continuarDesdePlantillas();
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('ventajas');
        expect(component.selectedInternalTabIndex).toBe(3);
    });

    it('continuarDesdePlantillas salta ventajas cuando la campaña las prohíbe', async () => {
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: false,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: null,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;

        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        await component.continuarDesdePlantillas();

        expect(component.campaignForbidsAdvantages).toBeTrue();
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
        expect(component.selectedInternalTabIndex).toBe(4);
    });

    it('al salir de plantillas, DGs por plantilla pueden disparar selector de aumentos', async () => {
        const razaConDgs = crearRazaMock();
        razaConDgs.Dgs_adicionales.Cantidad = 2;
        component.seleccionarRaza(razaConDgs);
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaLic = crearPlantillaMock({
            Id: 800,
            Nombre: 'Lic de test',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 3, Suma: 4 },
        });
        component.seleccionarPlantilla(plantillaLic);
        const abrirAumentosSpy = spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);

        await component.continuarDesdePlantillas();

        expect(abrirAumentosSpy).toHaveBeenCalled();
        expect(nuevoPSvc.esPlantillaConfirmada(plantillaLic.Id)).toBeTrue();
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
        expect(component.selectedInternalTabIndex).toBe(5);
    });

    it('aplica dotes automáticas de plantilla al personaje durante el flujo normal', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaConDote = crearPlantillaMock({
            Id: 820,
            Nombre: 'Licántropo (lince) [nacido]',
            Dotes: [{
                Dote: {
                    Id: 620,
                    Nombre: 'Alerta',
                    Descripcion: '',
                    Beneficio: '',
                    Manual: { Id: 1, Nombre: 'Manual base', Pagina: 1 },
                    Modificadores: {},
                },
                Contexto: {
                    Entidad: 'plantilla',
                    Id_plantilla: 820,
                    Id_extra: 0,
                    Extra: 'No aplica',
                },
            }] as any,
        });

        component.seleccionarPlantilla(plantillaConDote);

        expect(component.Personaje.Dotes.some((dote) =>
            dote.Nombre === 'Alerta' && dote.Origen === 'Licántropo (lince) [nacido]'
        )).toBeTrue();
        expect(component.Personaje.DotesContextuales.some((dote) =>
            dote.Dote?.Id === 620 && (dote.Contexto as any)?.Origen === 'Licántropo (lince) [nacido]'
        )).toBeTrue();
    });

    it('tras confirmar plantillas, las confirmadas quedan inmutables', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaFijada = crearPlantillaMock({ Id: 801, Nombre: 'Fijada' });
        component.seleccionarPlantilla(plantillaFijada);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);

        await component.continuarDesdePlantillas();
        component.quitarPlantillaSeleccion(plantillaFijada.Id);

        expect(component.plantillasSeleccionadas.some((p) => p.Id === plantillaFijada.Id)).toBeTrue();
        expect(component.esPlantillaConfirmada(plantillaFijada)).toBeTrue();
    });

    it('una plantilla que solo falla por sus prerrequisitos se ofrece y se elige igualmente con el aviso de homebrew', async () => {
        component.seleccionarRaza(crearRazaMock());
        const simulacro = crearPlantillaMock({
            Id: 805,
            Nombre: 'Simulacro de sombra',
            Prerrequisitos_flags: { dg: true },
            Prerrequisitos: { ...crearPlantillaMock().Prerrequisitos, dg: [{ Cantidad: 10, Opcional: 0, Frase: '10 dados de golpe' }] },
        });
        component.plantillasCatalogo = [simulacro];
        (component as any).recalcularPlantillasVisibles();

        const bloqueada = component.plantillasBloqueadasFailed.find((item) => item.plantilla.Id === 805);
        expect(bloqueada?.evaluacion.razones).toEqual(['No cumple: 10 dados de golpe']);
        expect(bloqueada?.evaluacion.saltable).toBeTrue();
        expect(component.puedeSaltarRequisitosPlantilla).toBeTrue();

        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        await component.elegirPlantillaSaltandoRequisitos(bloqueada!);

        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('El personaje quedará marcado como Homebrew');
        expect(component.plantillasSeleccionadas.some((p) => p.Id === 805)).toBeTrue();
        expect(component.Personaje.Oficial).toBeFalse();

        component.quitarPlantillaSeleccion(805);
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('pulsar una plantilla abre su vista previa sin elegirla; se elige con su botón y la vista previa se cierra', () => {
        component.seleccionarRaza(crearRazaMock());
        const plantilla = crearPlantillaMock({ Id: 807, Nombre: 'Celestial' });
        component.plantillasCatalogo = [plantilla];
        (component as any).recalcularPlantillasVisibles();

        component.abrirPlantilla(plantilla);
        expect(component.plantillaMirada?.Id).toBe(807);
        expect(component.plantillasSeleccionadas.some((p) => p.Id === 807)).toBeFalse();
        expect(component.plantillaMiradaElegible).toBeTrue();
        expect(component.bloqueoPlantillaMirada).toBeNull();

        component.elegirPlantillaMirada();
        expect(component.plantillasSeleccionadas.some((p) => p.Id === 807)).toBeTrue();
        expect(component.plantillaMirada).toBeNull();
    });

    it('la vista previa de una plantilla que no cumple dice por qué y no deja elegirla con el botón normal', () => {
        component.seleccionarRaza(crearRazaMock());
        const simulacro = crearPlantillaMock({
            Id: 808,
            Nombre: 'Simulacro de sombra',
            Prerrequisitos_flags: { dg: true },
            Prerrequisitos: { ...crearPlantillaMock().Prerrequisitos, dg: [{ Cantidad: 10, Opcional: 0, Frase: '10 dados de golpe' }] },
        });
        component.plantillasCatalogo = [simulacro];
        (component as any).recalcularPlantillasVisibles();

        component.abrirPlantilla(simulacro);
        expect(component.plantillaMiradaElegible).toBeFalse();
        expect(component.bloqueoPlantillaMirada?.evaluacion.saltable).toBeTrue();
        expect(component.notaPasoPlantillas).toContain('10 dados de golpe');
        component.elegirPlantillaMirada();
        expect(component.plantillasSeleccionadas.some((p) => p.Id === 808)).toBeFalse();
    });

    it('no elige la plantilla si se cancela el aviso de homebrew', async () => {
        component.seleccionarRaza(crearRazaMock());
        const plantilla = crearPlantillaMock({ Id: 806, Nombre: 'Gigantesca' });
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.elegirPlantillaSaltandoRequisitos({
            plantilla,
            evaluacion: { estado: 'blocked_failed', razones: ['No cumple: Tamaño grande o mayor'], advertencias: [], saltable: true },
        });

        expect(component.plantillasSeleccionadas.some((p) => p.Id === 806)).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('solo permite quitar desde la UI plantillas no confirmadas', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaFijada = crearPlantillaMock({ Id: 812, Nombre: 'Fijada' });
        component.seleccionarPlantilla(plantillaFijada);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        await component.continuarDesdePlantillas();

        const plantillaNueva = crearPlantillaMock({ Id: 813, Nombre: 'Nueva editable' });
        component.seleccionarPlantilla(plantillaNueva);

        expect(component.puedeQuitarPlantillaSeleccion(plantillaFijada)).toBeFalse();
        expect(component.puedeQuitarPlantillaSeleccion(plantillaNueva)).toBeTrue();
    });
    it('en vueltas posteriores solo limpia plantillas nuevas no confirmadas', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaFijada = crearPlantillaMock({ Id: 802, Nombre: 'Fijada' });
        component.seleccionarPlantilla(plantillaFijada);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        await component.continuarDesdePlantillas();

        const plantillaNuevaA = crearPlantillaMock({ Id: 803, Nombre: 'Nueva A' });
        const plantillaNuevaB = crearPlantillaMock({ Id: 804, Nombre: 'Nueva B' });
        component.seleccionarPlantilla(plantillaNuevaA);
        component.seleccionarPlantilla(plantillaNuevaB);

        component.limpiarSeleccionPlantillas();
        const ids = component.plantillasSeleccionadas.map((p) => p.Id);
        expect(ids).toContain(plantillaFijada.Id);
        expect(ids).not.toContain(plantillaNuevaA.Id);
        expect(ids).not.toContain(plantillaNuevaB.Id);
    });

    it('no reabre habilidades por DGs de plantillas ya confirmadas en una vuelta posterior', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaFijada = crearPlantillaMock({
            Id: 805,
            Nombre: 'Licántropo fijado',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 1, Suma: 0, Tipo_criatura: { Id: 3, Nombre: 'Animal', Puntos_habilidad: 2 } },
            Puntos_habilidad: { Suma: 0, Suma_fija: 4 },
        });
        component.seleccionarPlantilla(plantillaFijada);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);

        await component.continuarDesdePlantillas();

        // 1 DG de animal con Int 12: 2 + 1 (Manual de monstruos, «Licántropo»).
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
        expect(nuevoPSvc.EstadoFlujo.habilidades.puntosTotales).toBe(3);

        nuevoPSvc.EstadoFlujo.habilidades.puntosRestantes = 0;
        expect(nuevoPSvc.cerrarDistribucionHabilidades()).toBe('ventajas');
        nuevoPSvc.actualizarPasoActual('plantillas');

        const plantillaNueva = crearPlantillaMock({ Id: 806, Nombre: 'Nueva sin DG' });
        component.seleccionarPlantilla(plantillaNueva);

        await component.continuarDesdePlantillas();

        expect(nuevoPSvc.EstadoFlujo.habilidades.activa).toBeFalse();
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('ventajas');
    });

    it('en una vuelta posterior solo concede habilidades por los DGs de plantillas nuevas', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantillaFijada = crearPlantillaMock({
            Id: 807,
            Nombre: 'Licántropo fijado',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 1, Suma: 0 },
            Puntos_habilidad: { Suma: 0, Suma_fija: 4 },
        });
        component.seleccionarPlantilla(plantillaFijada);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);

        await component.continuarDesdePlantillas();

        nuevoPSvc.EstadoFlujo.habilidades.puntosRestantes = 0;
        expect(nuevoPSvc.cerrarDistribucionHabilidades()).toBe('ventajas');
        nuevoPSvc.actualizarPasoActual('plantillas');

        const plantillaNueva = crearPlantillaMock({
            Id: 808,
            Nombre: 'Nueva con DG',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 2, Suma: 0 },
            Puntos_habilidad: { Suma: 0, Suma_fija: 2 },
        });
        component.seleccionarPlantilla(plantillaNueva);

        await component.continuarDesdePlantillas();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
        expect(nuevoPSvc.EstadoFlujo.habilidades.puntosTotales).toBe(2);
    });

    it('no muestra en bloqueadas plantillas ya seleccionadas o confirmadas', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        const plantilla = crearPlantillaMock({ Id: 910, Nombre: 'No duplicar en bloqueadas' });
        component.plantillasCatalogo = [plantilla];
        nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);

        component.seleccionarPlantilla(plantilla);

        expect(component.plantillasBloqueadasUnknown.some((item) => item.plantilla.Id === plantilla.Id)).toBeFalse();
        expect(component.plantillasBloqueadasFailed.some((item) => item.plantilla.Id === plantilla.Id)).toBeFalse();

        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        await component.continuarDesdePlantillas();
        (component as any).recalcularPlantillasVisibles();

        expect(component.plantillasBloqueadasUnknown.some((item) => item.plantilla.Id === plantilla.Id)).toBeFalse();
        expect(component.plantillasBloqueadasFailed.some((item) => item.plantilla.Id === plantilla.Id)).toBeFalse();
    });

    it('recalcularPlantillasVisibles mueve plantillas homebrew a bloqueadas por campaña cuando ya no hay fuentes disponibles', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        component.seleccionarRaza(crearRazaMock(false));
        component.incluirHomebrewPlantillas = true;
        // De otro manual que la raza homebrew: otra fuente (las del mismo manual son una sola, como en la API).
        const plantillaHomebrew = crearPlantillaMock({ Id: 911, Nombre: 'Plantilla homebrew', Oficial: false, Manual: { Id: 2, Nombre: 'Otro manual', Pagina: 1 } });
        component.plantillasCatalogo = [plantillaHomebrew];
        nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);

        (component as any).recalcularPlantillasVisibles();

        expect(component.plantillasBloqueadasCampana.some((item) => item.plantilla.Id === plantillaHomebrew.Id)).toBeTrue();
        expect(component.plantillasElegibles.some((item) => item.Id === plantillaHomebrew.Id)).toBeFalse();
    });

    describe('lo que no cabe en el NEP máximo de la campaña', () => {
        const razaCon = (Id: number, Ajuste_nivel: number) => ({ ...crearRazaMock(), Id, Nombre: `Raza ${Id}`, Ajuste_nivel });
        const menor = crearPlantillaMock({ Id: 951, Nombre: 'Menor', Ajuste_nivel: 2 });
        const mayor = crearPlantillaMock({ Id: 952, Nombre: 'Mayor', Ajuste_nivel: 4 });

        async function preparar(masterUid: string): Promise<void> {
            await component.finalizarGeneracionCaracteristicas({
                Fuerza: 14, Destreza: 15, Constitucion: 13, Inteligencia: 12, Sabiduria: 10, Carisma: 8,
            });
            component.Personaje.Campana = 'Campaña A';
            component.Personaje.IdCampana = 1;
            component.selectedCampaignPolicy = {
                tiradaMinimaCaracteristica: null, nepMaximoPersonajeNuevo: 3, maxTablasDadosCaracteristicas: null, permitirHomebrewGeneral: true,
                permitirVentajasDesventajas: true, permitirIgnorarRestriccionesAlineamiento: true, maxFuentesHomebrewGeneralesPorPersonaje: null,
            };
            (component as any).selectedCampaignPolicyResolved = true;
            (component as any).selectedCampaignActiveMasterUid = masterUid;
            component.seleccionarRaza(crearRazaMock());
            component.plantillasCatalogo = [menor, mayor];
            nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);
            (component as any).recalcularPlantillasVisibles();
        }
        const elegibles = () => component.plantillasElegibles.map((p) => p.Nombre);

        it('a un jugador no se le ofrece, con su primer nivel de clase ya contado', async () => {
            await preparar('uid-otro');
            expect(component.limitesRazas?.ocultar).toBeTrue();
            expect(component.limitesRazas?.marca(razaCon(2, 2))).toBe('');
            expect(component.limitesRazas?.marca(razaCon(3, 5))).toBe('NEP 6 (máximo 3)');
            expect(elegibles()).toEqual(['Menor']);
            expect(component.plantillasBloqueadasCampana.map((item) => item.plantilla.Nombre)).toEqual(['Mayor']);
            expect(component.plantillasBloqueadasCampana[0].evaluacion.razones.join()).toContain('NEP máximo es 3 y tendría NEP 5');
            expect(component.marcasPlantillas.size).toBe(0);
        });

        it('su máster lo ve marcado y lo puede elegir', async () => {
            await preparar('uid-actor');
            expect(component.limitesRazas?.ocultar).toBeFalse();
            expect(elegibles()).toEqual(['Menor', 'Mayor']);
            expect([...component.marcasPlantillas]).toEqual([[952, 'NEP 5 (máximo 3)']]);
        });

        it('con el NEP con el que se empieza, no se termina hasta tenerlo', async () => {
            await preparar('uid-otro');
            component.selectedCampaignPolicy = { ...component.selectedCampaignPolicy!, nepMaximoPersonajeNuevo: 5, nepInicialPersonajeNuevo: 3 };
            component.Personaje.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }] as any;
            component.Personaje.NEP = 1;
            expect(component.faltaNepInicial?.texto).toBe('Se empieza con NEP 3: le faltan 2 niveles.');
            expect(component.avisoLimiteNepClases).withContext('ya lo dice el pie').toBe('');
            expect(component.mostrarBotonFinalizarCreacion).toBeFalse();
            expect(component.mostrarTerminarEnClases).toBeTrue();
            component.Personaje.NEP = 3;
            expect(component.faltaNepInicial).toBeNull();
            expect(component.notaPasoClases).toBe('Ya tiene el NEP de la campaña: termina con «Finalizar aquí».');
            expect(component.mostrarBotonFinalizarCreacion).toBeTrue();
            expect(component.limitesRazas?.marca(razaCon(3, 5))).toBe('NEP 6 (se empieza con 3)');

            // Su máster puede terminar con otro, y se le dice.
            (component as any).selectedCampaignActiveMasterUid = 'uid-actor';
            component.Personaje.NEP = 1;
            expect(component.mostrarBotonFinalizarCreacion).toBeTrue();
            expect(component.avisoLimiteNepClases).toBe('En esta campaña se empieza con NEP 3; ahora tiene NEP 1.');
        });

        it('lo de un manual que no admite no se ofrece en ningún paso; a su máster, marcado', async () => {
            const de = (Id: number, Nombre: string) => ({ Manual: { Id, Nombre, Pagina: 1 } });
            const rara = crearPlantillaMock({ Id: 953, Nombre: 'Rara', Ajuste_nivel: 0, ...de(39, 'Libris Mortis') });
            for (const uid of ['uid-otro', 'uid-actor']) {
                await preparar(uid);
                const master = uid === 'uid-actor';
                component.plantillasCatalogo = [rara];
                nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);
                (component as any).catalogoManuales = [{ Id: 54, Nombre: 'Manual del jugador' }, { Id: 39, Nombre: 'Libris Mortis' }];
                component.selectedCampaignPolicy = { ...component.selectedCampaignPolicy!, nepMaximoPersonajeNuevo: null, manualesAdmitidos: [54] };
                (component as any).syncCampaignPolicyDependentState();

                expect(component.limitesRazas).toEqual(jasmine.objectContaining({ ocultar: !master }));
                expect(component.limitesRazas?.marca({ ...razaCon(4, 0), Manual: 'Libris Mortis, Página: 35' })).toBe('Manual no admitido');
                expect(elegibles()).toEqual(master ? ['Rara'] : []);
                expect(component.marcasPlantillas.get(953)).toBe(master ? 'Manual no admitido' : undefined);
                component.catalogoVentajas = [{ Id: 1, Nombre: 'Rico', ...de(39, 'Libris Mortis') }, { Id: 2, Nombre: 'Veloz', ...de(54, 'Manual del jugador') }] as any;
                expect(component.ventajasVisibles.length).toBe(master ? 2 : 1);
                expect(component.campaignForbidsAdvantages).toBeFalse();
                const [rico, veloz] = component.catalogoVentajas;
                component.catalogoVentajas = [rico];
                expect(component.campaignForbidsAdvantages).withContext('sin ninguna que ofrecer, el paso no sale').toBe(!master);
                component.catalogoVentajas = [rico, veloz];
                expect(nuevoPSvc.ManualesDeLaCampana?.ofrece(de(39, 'Libris Mortis'))).withContext('las dotes las filtra el motor').toBe(master);

                component.Personaje.Conjuros = [{ Id: 9, Nombre: 'Frío de tumba', Manual: 'Libris Mortis' }] as any;
                const bloqueos: string[] = (component as any).getCampaignCreationValidation().blockers;
                expect(bloqueos.some((uno) => uno.includes('Libris Mortis (Conjuro: Frío de tumba)'))).toBe(!master);
            }
        });

        it('el listado de razas recibe el mismo objeto mientras no cambie el tope', async () => {
            await preparar('uid-otro');
            expect(component.limitesRazas).toBe(component.limitesRazas);
            component.selectedCampaignPolicy = { ...component.selectedCampaignPolicy!, nepMaximoPersonajeNuevo: null, permitirNivelesEpicos: true };
            expect(component.limitesRazas).toBeNull();
        });
    });

    it('en Habilidades, el pie dice los puntos que quedan y a qué fila le falta el extra', () => {
        const saber = { Id: 32, Nombre: 'Saber', Custom: false } as any;
        const falta = spyOn(nuevoPSvc, 'faltaParaCerrarHabilidades').and.returnValue({ puntos: 1, sinExtra: saber, conExtraRepetido: saber });
        expect(component.faltaHabilidades).toEqual({
            texto: 'Te queda 1 punto por repartir. Elige el extra de Saber.', destino: component.idFilaHabilidad(saber),
        });
        falta.and.returnValue({ puntos: 0, sinExtra: null, conExtraRepetido: saber });
        expect(component.faltaHabilidades?.texto).toBe('El extra de Saber ya lo tiene otra: elige uno distinto.');
        falta.and.returnValue({ puntos: 12, sinExtra: null, conExtraRepetido: null });
        expect(component.faltaHabilidades).toEqual({ texto: 'Te quedan 12 puntos por repartir.', destino: null });
        falta.and.returnValue({ puntos: 0, sinExtra: null, conExtraRepetido: null });
        expect(component.faltaHabilidades).toBeNull();
    });

    it('mientras prepara algo largo, el botón de seguir lo dice y al acabar vuelve a su texto', async () => {
        const antes = component.textoContinuarPaso;
        let mientras = '';
        await (component as any).diciendo('Preparando las dotes…', () => mientras = component.textoContinuarPaso);
        expect(mientras).toBe('Preparando las dotes…');
        expect(component.textoContinuarPaso).toBe(antes);
    });

    it('los conjuros se adelantan al elegir la raza y, si esa lectura falla, se piden otra vez al hacer falta', async () => {
        const conjuroSvc = (component as any).conjuroSvc;
        const getConjuros = spyOn(conjuroSvc, 'getConjuros').and.returnValue(throwError(() => new Error('caída')));
        // La lectura que adelantó la raza de la preparación, terminada y olvidada.
        await (component as any).asegurarCatalogoConjuros();
        (component as any).conjurosCatalogoCargado = false;
        await component.seleccionarRaza(crearRazaMock());
        expect(getConjuros).toHaveBeenCalledTimes(1);
        getConjuros.and.returnValue(of([{ Id: 1, Nombre: 'Luz' }]));
        await (component as any).asegurarCatalogoConjuros();
        expect(component.catalogoConjuros.length).toBe(1);
        await (component as any).asegurarCatalogoConjuros();
        expect(getConjuros).toHaveBeenCalledTimes(2);
    });

    it('la lista de clases se hace una sola vez aunque se avise varias, al leerla', () => {
        const evaluar = spyOn(nuevoPSvc, 'evaluarClaseParaSeleccion').and.callThrough();
        component.catalogoClases = [crearClaseMock({ Id: 7, Nombre: 'Guerrero' })];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        (component as any).recalcularClasesVisibles();
        expect(evaluar).not.toHaveBeenCalled();
        expect(component.clasesListadoFiltrado.length).toBe(1);
        expect(component.clasesListadoFiltrado.length).toBe(1);
        expect(evaluar).toHaveBeenCalledTimes(1);
    });

    it('al mutar tipo de criatura, reevaluá compatibilidad de plantillas y mantiene otros prerrequisitos', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });

        const liche = crearPlantillaMock({
            Id: 920,
            Nombre: 'Liche',
            Compatibilidad_tipos: [{
                Id_tipo_comp: 1,
                Id_tipo_nuevo: 9,
                Tipo_comp: 'Humanoide',
                Tipo_nuevo: 'No muerto',
                Opcional: 0,
            }],
        });
        const licantropo = crearPlantillaMock({
            Id: 921,
            Nombre: 'Licántropo',
            Prerrequisitos_flags: { criaturas_compatibles: true },
            Prerrequisitos: {
                ...crearPlantillaMock().Prerrequisitos,
                criaturas_compatibles: [{ Id_tipo_compatible: 1, opcional: 0 }],
            },
        });
        const exigeCarismaAlto = crearPlantillaMock({
            Id: 922,
            Nombre: 'Exige Carisma 99',
            Prerrequisitos_flags: { caracteristica: true },
            Prerrequisitos: {
                ...crearPlantillaMock().Prerrequisitos,
                caracteristica: [{ Id_caracteristica: 6, Cantidad: 99, opcional: 0 }],
            },
        });

        component.plantillasCatalogo = [liche, licantropo, exigeCarismaAlto];
        nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);
        (component as any).recalcularPlantillasVisibles();
        expect(component.plantillasElegibles.some((p) => p.Id === licantropo.Id)).toBeTrue();

        component.seleccionarPlantilla(liche);

        expect(component.Personaje.Tipo_criatura?.Id).toBe(9);
        expect(component.plantillasElegibles.some((p) => p.Id === licantropo.Id)).toBeFalse();
        expect(component.plantillasBloqueadasFailed.some((item) => item.plantilla.Id === licantropo.Id)).toBeTrue();
        expect(component.plantillasBloqueadasFailed.some((item) => item.plantilla.Id === exigeCarismaAlto.Id)).toBeTrue();
    });

    it('criaturas_compatibles no se cumple por colision numerica con id de subtipo', async () => {
        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });

        component.Personaje.Tipo_criatura = {
            ...component.Personaje.Tipo_criatura!,
            Id: 1,
            Nombre: 'Humanoide',
        } as any;
        component.Personaje.Subtipos = [{ Id: 77, Nombre: 'Fuego' } as any];

        const requiereTipo77 = crearPlantillaMock({
            Id: 923,
            Nombre: 'Solo tipo 77',
            Prerrequisitos_flags: { criaturas_compatibles: true },
            Prerrequisitos: {
                ...crearPlantillaMock().Prerrequisitos,
                criaturas_compatibles: [{ Id_tipo_compatible: 77, opcional: 0 }],
            },
        });

        component.plantillasCatalogo = [requiereTipo77];
        nuevoPSvc.setPlantillasDisponibles(component.plantillasCatalogo);
        (component as any).recalcularPlantillasVisibles();

        expect(component.plantillasElegibles.some((p) => p.Id === requiereTipo77.Id)).toBeFalse();
        expect(component.plantillasBloqueadasFailed.some((item) => item.plantilla.Id === requiereTipo77.Id)).toBeTrue();
    });

    it('continuarDesdeVentajas avanza al paso clases', () => {
        component.continuarDesdeVentajas();
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
        expect(component.selectedInternalTabIndex).toBe(4);
    });

    it('mapearPasoAIndex incluye habilidades, conjuros y dotes', () => {
        expect((component as any).mapearPasoAIndex('habilidades')).toBe(5);
        expect((component as any).mapearPasoAIndex('conjuros')).toBe(6);
        expect((component as any).mapearPasoAIndex('dotes')).toBe(6);
    });

    it('muestra nombre de raza en origen de habilidades cuando viene de DG racial', () => {
        const raza = crearRazaMock();
        raza.Nombre = 'Semielfo';
        component.seleccionarRaza(raza);
        nuevoPSvc.EstadoFlujo.habilidades.origen = 'raza_dg';

        expect(component.origenHabilidadesTexto).toBe('Semielfo');
    });

    it('muestra nombre de plantilla en origen de habilidades cuando solo hay una con DG', () => {
        const plantilla = crearPlantillaMock({
            Nombre: 'Liche',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 2, Suma: 0 },
        });
        nuevoPSvc.EstadoFlujo.plantillas.seleccionadas = [plantilla];
        nuevoPSvc.EstadoFlujo.habilidades.origen = 'plantilla_dg';

        expect(component.origenHabilidadesTexto).toBe('Liche');
    });

    it('muestra Plantillas en origen de habilidades cuando hay varias con DG', () => {
        const plantillaA = crearPlantillaMock({
            Nombre: 'A',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 1, Suma: 0 },
        });
        const plantillaB = crearPlantillaMock({
            Id: 2,
            Nombre: 'B',
            Licantronia_dg: { Id_dado: 3, Dado: 'D8', Multiplicador: 2, Suma: 0 },
        });
        nuevoPSvc.EstadoFlujo.plantillas.seleccionadas = [plantillaA, plantillaB];
        nuevoPSvc.EstadoFlujo.habilidades.origen = 'plantilla_dg';

        expect(component.origenHabilidadesTexto).toBe('Plantillas');
    });

    it('muestra Nivel en origen de habilidades cuando viene de clase', () => {
        nuevoPSvc.EstadoFlujo.habilidades.origen = 'clase_nivel';
        expect(component.origenHabilidadesTexto).toBe('Nivel');
    });

    it('filtros combinados de clases devuelven solo coincidencias válidas', () => {
        const mago = crearClaseMock({
            Id: 2,
            Nombre: 'Mago',
            Descripcion: 'Lanzador arcano de soporte',
            Manual: { Id: 2, Nombre: 'Manual arcano', Pagina: 20 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
            },
            Roles: { Dps: false, Tanque: false, Support: true, Utilidad: true },
        });
        const guerrero = crearClaseMock({
            Id: 3,
            Nombre: 'Guerrero',
            Manual: { Id: 1, Nombre: 'Manual base', Pagina: 10 },
            Roles: { Dps: true, Tanque: true, Support: false, Utilidad: false },
        });
        component.catalogoClases = [mago, guerrero];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);

        component.onFiltroClasesTextoChange('mago');
        component.onFiltroClasesManualChange('Manual arcano');
        component.onFiltroClasesTipoLanzadorChange('arcano');
        component.onFiltroClasesRolChange('support');
        component.onFiltroClasesPrestigioChange('basica');

        expect(component.clasesListadoFiltrado.length).toBe(1);
        expect(component.clasesListadoFiltrado[0].clase.Nombre).toBe('Mago');
    });

    it('oculta clases con prerrequisitos no cumplidos y mantiene visibles las elegibles', () => {
        const elegida = crearClaseMock({ Id: 11, Nombre: 'Guerrero' });
        const elegible = crearClaseMock({ Id: 12, Nombre: 'Mago' });
        const bloqueada = crearClaseMock({
            Id: 13,
            Nombre: 'Titán',
            Prerrequisitos_flags: { caracteristica: true },
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                caracteristica: [{ Id_caracteristica: 1, Cantidad: 99, opcional: 0 }],
            },
        });
        const unknown = crearClaseMock({
            Id: 14,
            Nombre: 'No evaluable',
            Prerrequisitos_flags: { competencia_arma: true },
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                competencia_arma: [{ Id_arma: 1, opcional: 0 }],
            },
        });
        component.Personaje.desgloseClases = [{ Nombre: 'Guerrero', Nivel: 1 }];
        component.catalogoClases = [unknown, bloqueada, elegible, elegida];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const orden = component.clasesListadoFiltrado.map((item) => item.clase.Nombre);
        expect(orden[0]).toBe('Guerrero');
        expect(orden[1]).toBe('Mago');
        expect(orden).not.toContain('Titán');
        expect(orden).not.toContain('No evaluable');
    });

    it('habilita Siguiente en clases solo con selección elegible', () => {
        const elegible = crearClaseMock({ Id: 21, Nombre: 'Explorador' });
        const bloqueada = crearClaseMock({
            Id: 22,
            Nombre: 'Coloso',
            Prerrequisitos_flags: { caracteristica: true },
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                caracteristica: [{ Id_caracteristica: 1, Cantidad: 99, opcional: 0 }],
            },
        });
        component.catalogoClases = [elegible, bloqueada];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        component.abrirClase(bloqueada);
        expect(component.puedeAplicarClaseSeleccionada).toBeFalse();

        component.abrirClase(elegible);
        expect(component.puedeAplicarClaseSeleccionada).toBeTrue();
    });

    it('muestra recomendaciones de clase solo con auto-reparto aplicado y sin clases previas', () => {
        component.Personaje.Auto_reparto = {
            version: 'quiz_v1',
            respuestas: {
                q1: 'magia_arcana',
                q2: 'delante',
                q3: 'investigar',
            },
            score: {
                Fuerza: 2,
                Destreza: 1,
                Constitucion: 7,
                Inteligencia: 9,
                Sabiduria: 3,
                Carisma: 0,
            },
            ranking: ['Inteligencia', 'Constitucion', 'Sabiduria', 'Fuerza', 'Destreza', 'Carisma'],
            top2: ['Inteligencia', 'Constitucion'],
            recomendacion: {
                clases: ['Mago', 'Guerrero psíquico'],
                explicacion: 'Poder mental combinado con resistencia te permite mantener el control incluso en situaciones prolongadas.',
                top1: 'Inteligencia',
                top2: 'Constitucion',
                top3: 'Sabiduria',
                afinadaPorTop3: false,
            },
            pregunta4Aplicada: false,
            aplicadoAutomaticamente: true,
            updatedAt: Date.now(),
        };
        component.Personaje.desgloseClases = [];
        expect(component.mostrarInfoRecomendacionesClase).toBeTrue();

        component.Personaje.desgloseClases = [{ Nombre: 'Mago', Nivel: 1 }];
        expect(component.mostrarInfoRecomendacionesClase).toBeFalse();

        component.Personaje.desgloseClases = [];
        component.Personaje.Auto_reparto.aplicadoAutomaticamente = false;
        expect(component.mostrarInfoRecomendacionesClase).toBeFalse();
    });

    it('abre modal de recomendaciones en pestaña clases', () => {
        component.Personaje.Auto_reparto = {
            version: 'quiz_v1',
            respuestas: {
                q1: 'rapidez_precision',
                q2: 'evitar_contacto',
                q3: 'manitas',
            },
            score: {
                Fuerza: 0,
                Destreza: 11,
                Constitucion: 3,
                Inteligencia: 4,
                Sabiduria: 0,
                Carisma: 0,
            },
            ranking: ['Destreza', 'Inteligencia', 'Constitucion', 'Fuerza', 'Sabiduria', 'Carisma'],
            top2: ['Destreza', 'Inteligencia'],
            recomendacion: {
                clases: ['Pícaro', 'Mago'],
                explicacion: 'Tu perfil mezcla precisión y mente estratégica. Eres eficaz tanto resolviendo situaciones complejas como explotando debilidades enemigas.',
                top1: 'Destreza',
                top2: 'Inteligencia',
                top3: 'Constitucion',
                afinadaPorTop3: false,
            },
            pregunta4Aplicada: false,
            aplicadoAutomaticamente: true,
            updatedAt: Date.now(),
        };
        component.Personaje.desgloseClases = [];

        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        component.abrirInfoRecomendacionesClase();

        expect(swalSpy).toHaveBeenCalled();
        expect((swalSpy.calls.mostRecent().args[0] as any).title).toBe('Recomendaciones');
    });

    it('mantiene visible una clase incompatible por alineamiento y la marca como aplicable con aviso', () => {
        const barbaro = crearClaseMock({
            Id: 31,
            Nombre: 'Bárbaro',
            Alineamiento: {
                Id: 100,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'Nunca legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: '',
            },
        });
        component.Personaje.Alineamiento = 'Legal bueno';
        component.catalogoClases = [barbaro];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);

        (component as any).recalcularClasesVisibles();

        expect(component.clasesListadoFiltrado.length).toBe(1);
        expect(component.clasesListadoFiltrado[0].compatAlineamiento.estado).toBe('incompatible');
        expect(component.clasesListadoFiltrado[0].puedeAplicarse).toBeTrue();
    });

    it('recalcularClasesVisibles mantiene visible una clase homebrew pero la bloquea por campaña al alcanzar el límite', () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        component.seleccionarRaza(crearRazaMock(false));
        component.incluirHomebrewClases = true;
        // De otro manual que la raza homebrew: otra fuente (las del mismo manual son una sola, como en la API).
        const claseHomebrew = crearClaseMock({
            Id: 999,
            Nombre: 'Espadachín astral',
            Oficial: false,
            Manual: { Id: 2, Nombre: 'Otro manual', Pagina: 1 },
        });
        component.catalogoClases = [claseHomebrew];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);

        (component as any).recalcularClasesVisibles();

        expect(component.clasesListadoFiltrado.length).toBe(1);
        expect(component.clasesListadoFiltrado[0].campaignBlockedReason).toContain('bloqueada por campaña');
        expect(component.clasesListadoFiltrado[0].puedeAplicarse).toBeFalse();
        // Una del mismo manual que la raza no gasta otra fuente.
        expect((component as any).getCampaignBlockedReasonForCandidate('clase', { ...claseHomebrew, Manual: { Id: 1, Nombre: 'Manual base', Pagina: 3 } })).toBeNull();
    });

    describe('el límite de NEP de la campaña con la penalización de PX (propietario, 2026-11-07)', () => {
        const SIN = { porcentaje: 0, penalizadas: [], referencia: null, predilectas: [] };
        const CON_20 = { porcentaje: 20, penalizadas: ['Pícaro 3'], referencia: 'Guerrero 5', predilectas: [] };
        let guerrero: Clase;
        let picaro: Clase;

        // Un elfo guerrero 5 / pícaro 2 (NEP 7) en una campaña con límite 8: subir pícaro lo deja igualado (sin
        // penalización) o, como aquí, con un 20 % (guerrero 6 / pícaro 2 no; pícaro 3 frente a guerrero 5, sí).
        function preparar(nepTras: number, masterUid = 'uid-otro'): void {
            component.Personaje.Campana = 'Campaña A';
            component.Personaje.IdCampana = 1;
            component.selectedCampaignPolicy = {
                tiradaMinimaCaracteristica: null,
                nepMaximoPersonajeNuevo: 8,
                maxTablasDadosCaracteristicas: null,
                permitirHomebrewGeneral: true,
                permitirVentajasDesventajas: true,
                permitirIgnorarRestriccionesAlineamiento: true,
                maxFuentesHomebrewGeneralesPorPersonaje: null,
            };
            (component as any).selectedCampaignPolicyResolved = true;
            (component as any).selectedCampaignActiveMasterUid = masterUid;
            guerrero = crearClaseMock({ Id: 7, Nombre: 'Guerrero' });
            picaro = crearClaseMock({ Id: 12, Nombre: 'Pícaro' });
            component.catalogoClases = [guerrero, picaro];
            nuevoPSvc.setCatalogoClases(component.catalogoClases);
            spyOn(nuevoPSvc, 'nepConUnNivelMas').and.returnValue(nepTras);
            spyOn(nuevoPSvc, 'penalizacionExperiencia').and.callFake((clase?: Clase | null) => (clase?.Id === 12 ? CON_20 : SIN) as any);
            (component as any).recalcularClasesVisibles();
        }

        const item = (id: number) => component.clasesListadoFiltrado.find((c) => Number(c.clase.Id) === id)!;

        it('un nivel que con su penalización pasa del NEP máximo no se puede elegir', () => {
            preparar(8);
            expect(item(7).puedeAplicarse).toBeTrue();
            expect(item(12).puedeAplicarse).toBeFalse();
            expect(item(12).campaignBlockedReason)
                .toBe('bloqueada por campaña: con un 20 % de penalización de experiencia, su NEP máximo baja a 7 y tendría NEP 8');
            expect(component.avisoLimiteNepClases).toContain('La campaña limita el NEP de los personajes nuevos a 8');
            component.abrirClase(picaro);
            expect(component.notaPasoClases)
                .toBe('No puedes elegirla: con un 20 % de penalización de experiencia, su NEP máximo baja a 7 y tendría NEP 8.');
        });

        it('si cabe, avisa antes de aplicarlo y no lo aplica si cancela', async () => {
            preparar(7);
            expect(item(12).puedeAplicarse).toBeTrue();
            expect(item(12).limiteNep)
                .toBe('Con esta clase tendrá un 20 % de penalización de experiencia: en esta campaña, su nivel máximo (NEP) baja de 8 a 7.');
            expect(item(7).limiteNep).toBe('');
            const fire = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
            component.abrirClase(picaro);

            await component.continuarDesdeClases();

            expect((fire.calls.mostRecent().args[0] as any).title).toBe('Penalización de experiencia');
            expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Pícaro')).toBeFalse();
        });

        it('su máster se lo salta, como en la API', () => {
            preparar(8, 'uid-actor');
            expect(item(12).puedeAplicarse).toBeTrue();
            expect(item(12).limiteNep).toBe('');
            expect(component.avisoLimiteNepClases).toBe('');
        });
    });

    it('pulsar dos veces mientras se leen los catálogos aplica un solo nivel', async () => {
        const guerrero = crearClaseMock({ Id: 33, Nombre: 'Guerrero' });
        component.catalogoClases = [guerrero];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(guerrero);
        spyOn(component as any, 'pedirIdiomasIniciales').and.resolveTo(false);

        await Promise.all([component.continuarDesdeClases(), component.continuarDesdeClases()]);

        expect(component.Personaje.desgloseClases.map((c) => c.Nivel)).toEqual([1]);
    });

    it('incompatibilidad P3: al confirmar, aplica clase y deja personaje no oficial', async () => {
        const barbaro = crearClaseMock({
            Id: 32,
            Nombre: 'Bárbaro',
            Alineamiento: {
                Id: 100,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'Nunca legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: '',
            },
        });
        component.Personaje.Alineamiento = 'Legal bueno';
        component.catalogoClases = [barbaro];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(barbaro);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeClases();

        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Bárbaro' && c.Nivel === 1)).toBeTrue();
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('incompatibilidad P2: al confirmar, aplica clase y la marca como homebrew por saltarse alineamiento', async () => {
        const claseP2 = crearClaseMock({
            Id: 33,
            Nombre: 'Monje estricto',
            Alineamiento: {
                Id: 101,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'Nunca legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 2, Nombre: 'Casi siempre' },
                Descripcion: '',
            },
        });
        component.Personaje.Alineamiento = 'Legal bueno';
        component.catalogoClases = [claseP2];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseP2);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeClases();

        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Monje estricto' && c.Nivel === 1)).toBeTrue();
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('avisa por alineamiento solo al nivel 1 de cada clase incompatible', async () => {
        const detalleNivelBase = {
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
        };
        const barbaro = crearClaseMock({
            Id: 381,
            Nombre: 'Bárbaro',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Alineamiento: {
                Id: 100,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'Nunca legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: '',
            },
            Desglose_niveles: [
                {
                    ...detalleNivelBase,
                    Nivel: 1,
                } as any,
                {
                    ...detalleNivelBase,
                    Nivel: 2,
                    Ataque_base: '+2',
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+0', Voluntad: '+0' },
                } as any,
            ],
        });
        const monje = crearClaseMock({
            Id: 382,
            Nombre: 'Monje estricto',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Alineamiento: {
                Id: 101,
                Basico: { Id_basico: 0, Nombre: 'No aplica' },
                Ley: { Id_ley: 0, Nombre: 'Nunca legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 0, Nombre: 'No aplica' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: '',
            },
        });
        component.Personaje.Alineamiento = 'Legal bueno';
        component.catalogoClases = [barbaro, monje];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        (component as any).recalcularClasesVisibles();
        component.abrirClase(barbaro);
        await component.continuarDesdeClases();
        (component as any).recalcularClasesVisibles();

        component.abrirClase(barbaro);
        await component.continuarDesdeClases();
        (component as any).recalcularClasesVisibles();

        component.abrirClase(monje);
        await component.continuarDesdeClases();

        const avisosAlineamiento = swalSpy.calls.allArgs()
            .map((args) => args[0] as any)
            .filter((config) => config?.title === 'Aviso de alineamiento de clase');
        // El primero vuelve homebrew la ficha: el del monje ya no se pregunta (guía, «Homebrew»).
        expect(avisosAlineamiento.length).toBe(1);
        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Bárbaro' && c.Nivel === 2)).toBeTrue();
        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Monje estricto' && c.Nivel === 1)).toBeTrue();
    });

    it('aplicar clase homebrew marca personaje como no oficial', async () => {
        const claseHomebrew = crearClaseMock({
            Id: 34,
            Nombre: 'Ejemplo homebrew',
            Oficial: false,
        });
        component.incluirHomebrewClases = true;
        component.catalogoClases = [claseHomebrew];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseHomebrew);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeClases();

        expect((swalSpy.calls.first().args[0] as any).title).toBe('Elegir Ejemplo homebrew');
        expect(`${(swalSpy.calls.first().args[0] as any).html}`).toContain('Clase homebrew: Ejemplo homebrew');

        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Ejemplo homebrew' && c.Nivel === 1)).toBeTrue();
        expect(component.Personaje.Oficial).toBeFalse();
    });

    it('una clase homebrew pregunta antes de aplicarse: al cancelar no se aplica y la ficha sigue oficial', async () => {
        const claseHomebrew = crearClaseMock({ Id: 35, Nombre: 'Otra homebrew', Oficial: false });
        component.incluirHomebrewClases = true;
        component.catalogoClases = [claseHomebrew];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseHomebrew);
        const aplicar = spyOn(nuevoPSvc, 'aplicarSiguienteNivelClase').and.callThrough();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.continuarDesdeClases();

        expect(aplicar).not.toHaveBeenCalled();
        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Otra homebrew')).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('con la ficha ya homebrew, una clase homebrew no vuelve a preguntar', async () => {
        component.seleccionarRaza(crearRazaMock(false));
        const claseHomebrew = crearClaseMock({ Id: 36, Nombre: 'Tercera homebrew', Oficial: false });
        component.catalogoClases = [claseHomebrew];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseHomebrew);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await component.continuarDesdeClases();

        expect(swalSpy.calls.allArgs().some((args) => `${(args[0] as any)?.html ?? ''}`.includes('Clase homebrew'))).toBeFalse();
    });

    it('una plantilla homebrew pregunta antes de elegirse; al cancelar no se elige; con la ficha ya homebrew no pregunta', async () => {
        component.seleccionarRaza(crearRazaMock());
        const homebrew = crearPlantillaMock({ Id: 820, Nombre: 'Plantilla de la casa', Oficial: false });
        const otra = crearPlantillaMock({ Id: 821, Nombre: 'Otra de la casa', Oficial: false });
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        expect(await component.seleccionarPlantilla(homebrew)).toBeFalse();
        expect(component.plantillasSeleccionadas.some((p) => p.Id === 820)).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Plantilla homebrew: Plantilla de la casa');

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        await component.seleccionarPlantilla(homebrew);
        expect(component.Personaje.Oficial).toBeFalse();
        swalSpy.calls.reset();
        await component.seleccionarPlantilla(otra);
        expect(swalSpy).not.toHaveBeenCalled();
    });

    it('una plantilla con rasgos a elegir abre el selector: al cerrarlo no se toma y al confirmar da lo elegido (API 1.80.0)', () => {
        component.seleccionarRaza(crearRazaMock());
        const variedad = crearPlantillaMock({ Id: 830, Nombre: 'Semidragón', Raciales: [
            { Racial: { Id: 902, Nombre: 'Rojo' }, Dg: 0, Opcional: 1 }, { Racial: { Id: 903, Nombre: 'Azul' }, Dg: 0, Opcional: 1 },
        ] as any });
        const tomada = () => component.plantillasSeleccionadas.find((p) => p.Id === 830);

        component.seleccionarPlantilla(variedad);
        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeTrue();
        component.onCerrarModalRacialesOpcionales();
        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeFalse();
        expect(tomada()).toBeUndefined();

        component.seleccionarPlantilla(variedad);
        component.onConfirmarRacialesOpcionales({ 1: 'id:903' });
        expect(component.modalSelectorRacialesOpcionalesAbierto).toBeFalse();
        expect(tomada()?.Raciales.map((item) => item.Racial.Id)).toEqual([903]);
        expect(component.Personaje.Raciales.map((racial) => racial.Id)).toContain(903);
    });

    it('una dote homebrew se confirma antes de cerrar su selector: al cancelar, el selector sigue abierto', async () => {
        const dote: any = { Id: 900, Nombre: 'Dote de la casa', Oficial: false };
        component.modalSelectorDotesAbierto = true;
        component.selectorDoteCandidatos = [{ dote } as any];
        const resolver = jasmine.createSpy('resolver');
        (component as any).resolverSelectorDotes = resolver;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.onConfirmarDotePendiente({ idDote: 900, idExtra: -1, extra: '' });
        expect(component.modalSelectorDotesAbierto).toBeTrue();
        expect(resolver).not.toHaveBeenCalled();

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        await component.onConfirmarDotePendiente({ idDote: 900, idExtra: -1, extra: '' });
        expect(component.modalSelectorDotesAbierto).toBeFalse();
        expect(resolver).toHaveBeenCalled();
    });

    it('la escuela de especialista homebrew se confirma antes de cerrar el selector; si la clase ya es homebrew, no', async () => {
        component.catalogoEscuelas = [{ Id: 12, Nombre: 'Ingeniería mágica', Nombre_especial: '', Prohibible: true, Oficial: false }];
        const resolver = jasmine.createSpy('resolver');
        component.modalSelectorEspecialidadMagicaAbierto = true;
        (component as any).resolverSelectorEspecialidadMagica = resolver;
        const seleccion = { arcana: { especializar: true, escuelaEspecialistaId: 12, escuelasProhibidasIds: [] } } as any;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.onConfirmarEspecialidadMagica(seleccion);
        expect(component.modalSelectorEspecialidadMagicaAbierto).toBeTrue();
        expect(resolver).not.toHaveBeenCalled();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Escuela de especialista homebrew: Ingeniería mágica');

        swalSpy.calls.reset();
        (component as any).claseEspecialidadEnCurso = crearClaseMock({ Id: 418, Nombre: 'Magiingeniero', Oficial: false });
        await component.onConfirmarEspecialidadMagica(seleccion);
        expect(swalSpy).not.toHaveBeenCalled();
        expect(resolver).toHaveBeenCalledWith(seleccion);
    });

    it('prohibir una escuela homebrew no pregunta', async () => {
        component.catalogoEscuelas = [{ Id: 12, Nombre: 'Ingeniería mágica', Nombre_especial: '', Prohibible: true, Oficial: false }];
        (component as any).resolverSelectorEspecialidadMagica = jasmine.createSpy('resolver');
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await component.onConfirmarEspecialidadMagica({ arcana: { especializar: true, escuelaEspecialistaId: 5, escuelasProhibidasIds: [12] } } as any);

        expect(swalSpy).not.toHaveBeenCalled();
    });

    it('un conjuro homebrew se confirma antes de añadirse; al cancelar no se añade', async () => {
        const conjuro: any = { Id: 950, Nombre: 'Engranaje animado', Oficial: false };
        const seleccionar = spyOn(nuevoPSvc, 'seleccionarConjuroSesion').and.returnValue(true);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        expect(await component.agregarConjuroSesion(conjuro)).toBeFalse();
        expect(seleccionar).not.toHaveBeenCalled();

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        await component.agregarConjuroSesion(conjuro);
        expect(seleccionar).toHaveBeenCalledWith(950, true);

        swalSpy.calls.reset();
        await component.agregarConjuroSesion({ Id: 951, Nombre: 'Rayo arcano', Oficial: true } as any);
        expect(swalSpy).not.toHaveBeenCalled();
    });

    it('los conjuros homebrew solo se ofrecen a una ficha oficial con «Incluir homebrew»', () => {
        expect(component.incluirHomebrewConjurosEfectivo).toBeFalse();
        component.alternarHomebrewConjuros();
        expect(component.incluirHomebrewConjurosEfectivo).toBeTrue();
        const filtrar = spyOn(nuevoPSvc, 'filtrarConjurosDisponibles').and.returnValue([]);
        void component.conjurosDisponiblesActuales;
        expect(filtrar).toHaveBeenCalledWith('', null, true);
    });

    it('un idioma homebrew se confirma antes de añadirse; al cancelar no se añade', async () => {
        (component as any).contextoSelectorIdioma = 'idiomasIniciales';
        const aplicar = spyOn<any>(component, 'aplicarIdiomasElegidos');
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        const idioma: any = { Id: 70, Nombre: 'Vrykul', Descripcion: '', Secreto: false, Oficial: false };

        expect(await component.onConfirmarIdiomaVentaja([idioma])).toBeFalse();
        expect(aplicar).not.toHaveBeenCalled();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Idioma homebrew: Vrykul');

        swalSpy.calls.reset();
        await component.onConfirmarIdiomaVentaja([{ ...idioma, Id: 1, Nombre: 'Común', Oficial: true }]);
        expect(swalSpy).not.toHaveBeenCalled();
        expect(aplicar).toHaveBeenCalled();
    });

    it('una raza homebrew pregunta al elegirla; al cancelar no se elige', async () => {
        const raza = crearRazaMock(false);
        component.razaMirada = raza;
        const seleccionar = spyOn(component, 'seleccionarRaza');
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        expect(await component.elegirRazaMirada()).toBeFalse();
        expect(seleccionar).not.toHaveBeenCalled();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Raza homebrew: Elfo');

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        await component.elegirRazaMirada();
        expect(seleccionar).toHaveBeenCalledWith(raza);
    });

    it('una mascota homebrew se confirma antes de cerrar su selector: al cancelar, el selector sigue abierto (tanda 8t)', async () => {
        const familiar: any = { Id_familiar: 3, Nombre: 'Gato de la casa', Oficial: false, Plantilla: { Id: 0 } };
        spyOn<any>(component, 'cargarCatalogoDeLaMascota').and.resolveTo([familiar]);
        const abrir = spyOn((component as any).selectores, 'abrir').and.resolveTo(null);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        await (component as any).elegirMascotaEnElSelector('familiar');
        const antesDeAceptar = abrir.calls.mostRecent().args[6] as (valor: unknown) => Promise<boolean>;
        expect(await antesDeAceptar({ familiar, nombre: 'Bigotes' })).toBeFalse();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Gato de la casa');

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        expect(await antesDeAceptar({ familiar, nombre: 'Bigotes' })).toBeTrue();
    });

    it('continuarDesdeClases bloquea una clase incompatible si la campaña no permite ignorar alineamiento', async () => {
        const monje = crearClaseMock({
            Id: 45,
            Nombre: 'Monje estricto',
            Alineamiento: {
                Id: 1,
                Basico: { Id_basico: 1, Nombre: 'Legal bueno' },
                Ley: { Id_ley: 1, Nombre: 'Legal' },
                Moral: { Id_moral: 1, Nombre: 'Bueno' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Duro' },
                Descripcion: 'Solo para legales buenos',
            },
        });
        component.Personaje.Campana = 'Caballeros';
        component.Personaje.IdCampana = 1;
        component.Personaje.Alineamiento = 'Caotico maligno';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: 3,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: 1,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: false,
            permitirIgnorarRestriccionesAlineamiento: false,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        component.catalogoClases = [monje];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        (component as any).recalcularClasesVisibles();
        component.abrirClase(monje);
        await component.continuarDesdeClases();

        const swalConfig = swalSpy.calls.mostRecent().args[0] as any;
        expect(`${swalConfig.title ?? ''}`).toContain('La campaña no permite esta clase');
        expect(component.Personaje.desgloseClases.some((c) => c.Nombre === 'Monje estricto')).toBeFalse();
    });

    it('continuarDesdeClases avanza a habilidades cuando aplica correctamente', async () => {
        const clase = crearClaseMock({ Id: 340, Nombre: 'Guardabosques' });
        component.Personaje.ModInteligencia = 0;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        await component.continuarDesdeClases();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
        expect(component.selectedInternalTabIndex).toBe(5);
    });

    it('habilidades bloquea continuar si quedan puntos por repartir', async () => {
        const clase = crearClaseMock({
            Id: 346,
            Nombre: 'Rastreador',
            Puntos_habilidad: { Id: 1, Valor: 2 },
        });
        nuevoPSvc.setCatalogoHabilidades([
            { Id_habilidad: 6, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
        ]);
        component.Personaje.ModInteligencia = 0;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        await component.continuarDesdeClases();

        expect(component.puedeContinuarHabilidades).toBeFalse();
    });

    it('habilidadesOrdenadas filtra Crear 1/2 y ordena normales antes de custom', () => {
        component.Personaje.Habilidades = [
            { Id: 1, Nombre: 'Crear 1', Clasea: false, Entrenada: false, Car: 'Inteligencia', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '', Custom: false, Soporta_extra: false, Extras: [], Bonos_varios: [] },
            { Id: 2, Nombre: 'Conocimiento oscuro', Clasea: false, Entrenada: false, Car: 'Inteligencia', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '', Custom: true, Soporta_extra: false, Extras: [], Bonos_varios: [] },
            { Id: 3, Nombre: 'Avistar', Clasea: false, Entrenada: false, Car: 'Sabiduria', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '', Custom: false, Soporta_extra: false, Extras: [], Bonos_varios: [] },
            { Id: 4, Nombre: 'Abrir cerraduras', Clasea: false, Entrenada: false, Car: 'Destreza', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '', Custom: false, Soporta_extra: false, Extras: [], Bonos_varios: [] },
            { Id: 5, Nombre: 'Crear 2', Clasea: false, Entrenada: false, Car: 'Inteligencia', Mod_car: 0, Rangos: 0, Rangos_varios: 0, Extra: '', Varios: '', Custom: true, Soporta_extra: false, Extras: [], Bonos_varios: [] },
        ] as any;

        const nombres = component.habilidadesOrdenadas.map((h) => h.Nombre);
        expect(nombres).toEqual(['Abrir cerraduras', 'Avistar', 'Conocimiento oscuro']);
    });

    it('abrevia característica en la tabla de habilidades', () => {
        expect(component.getCaracteristicaAbreviada('Fuerza')).toBe('Fue');
        expect(component.getCaracteristicaAbreviada('Destreza')).toBe('Des');
        expect(component.getCaracteristicaAbreviada('Constitución')).toBe('Con');
        expect(component.getCaracteristicaAbreviada('Inteligencia')).toBe('Int');
        expect(component.getCaracteristicaAbreviada('Sabiduría')).toBe('Sab');
        expect(component.getCaracteristicaAbreviada('Carisma')).toBe('Car');
    });

    it('marca como rango nuevo solo cuando supera el valor inicial de la sesión', () => {
        const habilidad = {
            Id: 10,
            Nombre: 'Avistar',
            Rangos: 2,
            Clasea: true,
            Entrenada: false,
        } as any;
        nuevoPSvc.EstadoFlujo.habilidades.rangosIniciales = { [claveDeHabilidad(10, false)]: 1 };

        expect(component.tieneRangosHabilidad(habilidad)).toBeTrue();
        expect(component.esRangoNuevoHabilidad(habilidad)).toBeTrue();
    });

    it('marca como rango previo cuando no supera el valor inicial', () => {
        const habilidad = {
            Id: 11,
            Nombre: 'Escuchar',
            Rangos: 1,
            Clasea: true,
            Entrenada: false,
        } as any;
        nuevoPSvc.EstadoFlujo.habilidades.rangosIniciales = { [claveDeHabilidad(11, false)]: 1 };

        expect(component.tieneRangosHabilidad(habilidad)).toBeTrue();
        expect(component.esRangoNuevoHabilidad(habilidad)).toBeFalse();
    });

    it('no permite bajar rangos cuando la habilidad está en el valor inicial de la sesión', () => {
        const habilidad = {
            Id: 12,
            Nombre: 'Buscar',
            Rangos: 3,
            Clasea: true,
            Entrenada: false,
        } as any;
        nuevoPSvc.EstadoFlujo.habilidades.rangosIniciales = { [claveDeHabilidad(12, false)]: 3 };

        expect(component.puedeBajarRangoHabilidad(habilidad)).toBeFalse();
    });

    it('permite bajar rangos solo cuando la habilidad supera el valor inicial de la sesión', () => {
        const habilidad = {
            Id: 13,
            Nombre: 'Buscar',
            Rangos: 4,
            Clasea: true,
            Entrenada: false,
        } as any;
        nuevoPSvc.EstadoFlujo.habilidades.rangosIniciales = { [claveDeHabilidad(13, false)]: 3 };

        expect(component.puedeBajarRangoHabilidad(habilidad)).toBeTrue();
    });

    it('una personalizada y una del catálogo con el mismo id son dos filas, cada una con sus rangos iniciales', () => {
        // Como en `rol_dev`: la personalizada 2 es Autohipnosis y la habilidad 2, Artesanía 1.
        const artesania = { Id: 2, Nombre: 'Artesanía 1', Rangos: 1, Clasea: true, Custom: false } as any;
        const autohipnosis = { Id: 2, Nombre: 'Autohipnosis', Rangos: 1, Clasea: true, Custom: true } as any;
        nuevoPSvc.EstadoFlujo.habilidades.rangosIniciales = { [claveDeHabilidad(2, false)]: 1, [claveDeHabilidad(2, true)]: 0 };

        expect(component.trackByHabilidad(0, artesania)).not.toBe(component.trackByHabilidad(1, autohipnosis));
        expect(component.puedeBajarRangoHabilidad(artesania)).toBeFalse();
        expect(component.puedeBajarRangoHabilidad(autohipnosis)).toBeTrue();
        expect(component.esRangoNuevoHabilidad(autohipnosis)).toBeTrue();
    });

    it('onExtraHabilidadChange actualiza extra y desbloquea continuar si era obligatorio', () => {
        component.Personaje.Habilidades = [
            {
                Id: 55,
                Nombre: 'Conocimiento arcano',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 1,
                Rangos_varios: 0,
                Extra: '',
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [{ Id_extra: 1, Extra: 'Planos', Descripcion: '' }],
                Bonos_varios: [],
            },
        ] as any;
        nuevoPSvc.EstadoFlujo.habilidades = {
            activa: true,
            origen: 'clase_nivel',
            returnStep: 'dotes',
            puntosTotales: 0,
            puntosRestantes: 0,
            nivelPersonajeReferencia: 1,
            classSkillTemporales: [],
        };

        expect(component.puedeContinuarHabilidades).toBeFalse();
        component.onExtraHabilidadChange(component.Personaje.Habilidades[0], 'Planos');
        expect(component.Personaje.Habilidades[0].Extra).toBe('Planos');
        expect(component.puedeContinuarHabilidades).toBeTrue();
    });

    it('getOpcionesExtraHabilidad no filtra extras de Saber por los de otra familia con el mismo nombre', () => {
        // La familia sale de los ids de los Extras: una habilidad homebrew con su propia «Planos» no es un Saber.
        component.Personaje.Habilidades = [
            {
                Id: 32,
                Nombre: 'Saber 1',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 0,
                Rangos_varios: 0,
                Extra: '',
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [
                    { Id_extra: 1, Extra: 'Planos', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Religion', Descripcion: '' },
                ],
                Bonos_varios: [],
            },
            {
                Id: 90,
                Nombre: 'Cartografía 1',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 0,
                Rangos_varios: 0,
                Extra: 'Planos',
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [
                    { Id_extra: 900, Extra: 'Planos', Descripcion: '' },
                    { Id_extra: 901, Extra: 'Religion', Descripcion: '' },
                ],
                Bonos_varios: [],
            },
        ] as any;

        const opciones = component.getOpcionesExtraHabilidad(component.Personaje.Habilidades[0] as any);
        expect(opciones.some((opcion) => opcion.Extra === 'Planos')).toBeTrue();
    });

    it('abrirSelectorExtraHabilidad abre modal y aplica selección al confirmar', async () => {
        component.Personaje.Habilidades = [
            {
                Id: 55,
                Nombre: 'Saber 1',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 0,
                Rangos_varios: 0,
                Extra: '',
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [{ Id_extra: 1, Extra: 'Planos', Descripcion: '' }],
                Bonos_varios: [],
            },
        ] as any;

        const apertura = component.abrirSelectorExtraHabilidad(component.Personaje.Habilidades[0] as any);
        expect(component.modalSelectorExtraHabilidadAbierto).toBeTrue();

        component.onConfirmarSelectorExtraHabilidad('Planos');
        await apertura;

        expect(component.Personaje.Habilidades[0].Extra).toBe('Planos');
        expect(component.modalSelectorExtraHabilidadAbierto).toBeFalse();
    });

    it('abrirSelectorExtraHabilidad no cambia extra al cancelar modal', async () => {
        component.Personaje.Habilidades = [
            {
                Id: 56,
                Nombre: 'Saber 2',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 0,
                Rangos_varios: 0,
                Extra: 'Religion',
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [
                    { Id_extra: 1, Extra: 'Planos', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Religion', Descripcion: '' },
                ],
                Bonos_varios: [],
            },
        ] as any;

        const apertura = component.abrirSelectorExtraHabilidad(component.Personaje.Habilidades[0] as any);
        expect(component.modalSelectorExtraHabilidadAbierto).toBeTrue();

        component.onCerrarSelectorExtraHabilidad();
        await apertura;

        expect(component.Personaje.Habilidades[0].Extra).toBe('Religion');
        expect(component.modalSelectorExtraHabilidadAbierto).toBeFalse();
    });

    it('no permite editar extra cuando viene bloqueado por la fuente', () => {
        component.Personaje.Habilidades = [
            {
                Id: 57,
                Nombre: 'Saber 3',
                Clasea: true,
                Entrenada: false,
                Car: 'Inteligencia',
                Mod_car: 0,
                Rangos: 0,
                Rangos_varios: 0,
                Extra: 'Religion',
                Extra_bloqueado: true,
                Varios: '',
                Custom: false,
                Soporta_extra: true,
                Extras: [
                    { Id_extra: 1, Extra: 'Planos', Descripcion: '' },
                    { Id_extra: 2, Extra: 'Religion', Descripcion: '' },
                ],
                Bonos_varios: [],
            },
        ] as any;

        expect(component.esExtraEditableHabilidad(component.Personaje.Habilidades[0] as any)).toBeFalse();
    });

    it('continuarDesdeHabilidades con retorno dotes completa pipeline y vuelve a clases', async () => {
        const clase = crearClaseMock({
            Id: 347,
            Nombre: 'Iniciado',
            Puntos_habilidad: { Id: 1, Valor: 0 },
        });
        spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);
        component.Personaje.ModInteligencia = 0;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        await component.continuarDesdeClases();
        await component.continuarDesdeHabilidades();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
        expect(component.selectedInternalTabIndex).toBe(4);
    });

    it('en clase_nivel resuelve dotes pendientes al continuar desde habilidades, no al aplicar clase', async () => {
        const clase = crearClaseMock({
            Id: 374,
            Nombre: 'Cazador marcial',
            Puntos_habilidad: { Id: 1, Valor: 0 },
        });
        component.Personaje.ModInteligencia = 0;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        const resolverDotesSpy = spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);

        await component.continuarDesdeClases();
        expect(resolverDotesSpy).not.toHaveBeenCalled();

        await component.continuarDesdeHabilidades();
        expect(resolverDotesSpy).toHaveBeenCalledTimes(1);
    });

    it('en raza_dg registra dotes extras antes de resolver pendientes al continuar desde habilidades', async () => {
        spyOn(nuevoPSvc, 'puedeCerrarDistribucionHabilidades').and.returnValue(true);
        const registrarRazaSpy = spyOn(nuevoPSvc, 'registrarDotesPendientesPorRazaExtras').and.returnValue([]);
        const resolverDotesSpy = spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);
        const cerrarSpy = spyOn(nuevoPSvc, 'cerrarDistribucionHabilidades').and.returnValue('plantillas');
        const pasoSpy = spyOn(nuevoPSvc, 'actualizarPasoActual');
        spyOn<any>(component, 'sincronizarTabConPaso');

        (nuevoPSvc.EstadoFlujo.habilidades as any) = {
            activa: true,
            origen: 'raza_dg',
            returnStep: 'plantillas',
            puntosTotales: 0,
            puntosRestantes: 0,
            nivelPersonajeReferencia: 0,
            classSkillTemporales: [],
        };

        await component.continuarDesdeHabilidades();

        expect(registrarRazaSpy).toHaveBeenCalledTimes(1);
        expect(registrarRazaSpy).toHaveBeenCalledWith(jasmine.any(String));
        expect(resolverDotesSpy).toHaveBeenCalledTimes(1);
        expect(cerrarSpy).toHaveBeenCalled();
        expect(pasoSpy).toHaveBeenCalledWith('plantillas');
    });

    it('continuarDesdeHabilidades salta a conjuros cuando hay sesión activa', async () => {
        const claseConConjuros = crearClaseMock({
            Id: 348,
            Nombre: 'Aspirante arcano',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [
                    { Id: 4001, Nombre: 'Luz', Nivel: 0, Espontaneo: true },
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
        component.catalogoConjuros = [{
            Id: 4001,
            Nombre: 'Luz',
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: { Id: 1, Nombre: 'Evocacion', Nombre_especial: '', Prohibible: true },
            Disciplina: { Id: 0, Nombre: '', Nombre_especial: '', Subdisciplinas: [] },
            Manual: '',
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 0,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 348, Clase: 'Aspirante arcano', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: true,
        } as any];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [claseConConjuros];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseConConjuros);

        await component.continuarDesdeClases();
        expect((nuevoPSvc.EstadoFlujo.habilidades as any).returnStep).toBe('conjuros');
        await component.continuarDesdeHabilidades();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('conjuros');
        expect(component.selectedInternalTabIndex).toBe(6);
    });

    it('continuarDesdeHabilidades salta dotes si la clase divina aun no tiene acceso real a magia', async () => {
        const explorador = crearClaseMock({
            Id: 3481,
            Nombre: 'Explorador',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Divinos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 4081, Nombre: 'Hablar con los animales', Nivel: 1, Espontaneo: false }],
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
        component.catalogoClases = [explorador];
        component.catalogoConjuros = [];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(explorador);
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('clases');

        await component.continuarDesdeClases();
        expect((nuevoPSvc.EstadoFlujo.habilidades as any).returnStep).toBe('dotes');

        await component.continuarDesdeHabilidades();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
        expect(component.selectedInternalTabIndex).toBe(4);
    });

    it('tras las dotes del nivel, los conocidos de más de Conocimiento de conjuros en su paso, y después lo de antes (tanda 4b)', async () => {
        spyOn(nuevoPSvc, 'puedeCerrarDistribucionHabilidades').and.returnValue(true);
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn(nuevoPSvc, 'cerrarDistribucionHabilidades').and.returnValue('dotes');
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('clases');
        spyOn(nuevoPSvc, 'iniciarDistribucionHabilidadesCompanero').and.returnValue(false);
        spyOn<any>(component, 'resolverLoQueEligeElCompanero').and.resolveTo();
        spyOn<any>(component, 'sincronizarTabConPaso');
        const abrir = spyOn(nuevoPSvc, 'abrirConjurosDeDotesEnLaSesion').and.callFake((returnStep) => {
            (nuevoPSvc.EstadoFlujo.conjuros as any).returnStep = returnStep;
            return true;
        });
        const paso = spyOn(nuevoPSvc, 'actualizarPasoActual');
        (nuevoPSvc.EstadoFlujo.habilidades as any) = {
            activa: true, origen: 'clase_nivel', returnStep: 'dotes', puntosTotales: 0, puntosRestantes: 0,
            nivelPersonajeReferencia: 0, classSkillTemporales: [],
        };

        await component.continuarDesdeHabilidades();
        expect(abrir).toHaveBeenCalledWith('clases');
        expect(paso.calls.mostRecent().args).toEqual(['conjuros']);

        spyOn(nuevoPSvc, 'puedeCerrarSesionConjuros').and.returnValue(true);
        const cerrar = spyOn(nuevoPSvc, 'cerrarSesionConjuros').and.returnValue('clases');
        component.continuarDesdeConjuros();
        await Promise.resolve();
        await Promise.resolve();
        expect(cerrar).toHaveBeenCalledTimes(1);
        expect(paso.calls.mostRecent().args).toEqual(['clases']);
        expect((component as any).pasoTrasConjurosDeDotes).toBeNull();
    });

    it('sin conocidos de más que elegir, tras las dotes del nivel se sigue como antes', async () => {
        spyOn(nuevoPSvc, 'puedeCerrarDistribucionHabilidades').and.returnValue(true);
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn(nuevoPSvc, 'cerrarDistribucionHabilidades').and.returnValue('dotes');
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('clases');
        spyOn(nuevoPSvc, 'iniciarDistribucionHabilidadesCompanero').and.returnValue(false);
        spyOn<any>(component, 'resolverLoQueEligeElCompanero').and.resolveTo();
        spyOn<any>(component, 'sincronizarTabConPaso');
        spyOn(nuevoPSvc, 'abrirConjurosDeDotesEnLaSesion').and.returnValue(false);
        const paso = spyOn(nuevoPSvc, 'actualizarPasoActual');
        (nuevoPSvc.EstadoFlujo.habilidades as any) = {
            activa: true, origen: 'clase_nivel', returnStep: 'dotes', puntosTotales: 0, puntosRestantes: 0,
            nivelPersonajeReferencia: 0, classSkillTemporales: [],
        };

        await component.continuarDesdeHabilidades();
        expect(paso.calls.allArgs()).toEqual([['clases']]);
    });

    it('continuarDesdeConjuros con retorno dotes completa pipeline y vuelve a clases', async () => {
        const claseConConjuros = crearClaseMock({
            Id: 349,
            Nombre: 'Adepto místico',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Conocidos_total: true,
                Listado: [
                    { Id: 4002, Nombre: 'Detectar magia', Nivel: 0, Espontaneo: true },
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
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('clases');
        const conjuro = {
            Id: 4002,
            Nombre: 'Detectar magia',
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: { Id: 1, Nombre: 'Adivinacion', Nombre_especial: '', Prohibible: true },
            Disciplina: { Id: 0, Nombre: '', Nombre_especial: '', Subdisciplinas: [] },
            Manual: '',
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 0,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 349, Clase: 'Adepto místico', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: true,
        } as any;
        component.catalogoConjuros = [conjuro];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [claseConConjuros];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseConConjuros);

        await component.continuarDesdeClases();
        (nuevoPSvc.EstadoFlujo.habilidades as any).returnStep = 'conjuros';
        await component.continuarDesdeHabilidades();
        (nuevoPSvc.EstadoFlujo.conjuros as any).returnStep = 'dotes';
        component.agregarConjuroSesion(conjuro);
        component.continuarDesdeConjuros();
        await Promise.resolve();
        await Promise.resolve();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
        expect(component.selectedInternalTabIndex).toBe(4);
    });

    it('mensaje de progreso no afirma autoadición en conocidos nivel a nivel sin delta', async () => {
        const claseSinDelta = crearClaseMock({
            Id: 350,
            Nombre: 'Mago sin delta',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
                Listado: [{ Id: 4003, Nombre: 'Luz', Nivel: 0, Espontaneo: false }],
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
                Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 0 } as any,
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        component.catalogoConjuros = [{
            Id: 4003,
            Nombre: 'Luz',
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: { Id: 1, Nombre: 'Evocacion', Nombre_especial: '', Prohibible: true },
            Disciplina: { Id: 0, Nombre: '', Nombre_especial: '', Subdisciplinas: [] },
            Manual: '',
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 0,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 350, Clase: 'Mago sin delta', Nivel: 0, Espontaneo: false }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: true,
        } as any];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [claseSinDelta];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseSinDelta);

        await component.continuarDesdeClases();
        (nuevoPSvc.EstadoFlujo.habilidades as any).returnStep = 'conjuros';
        await component.continuarDesdeHabilidades();

        expect(component.mensajeProgresoConjuros.toLowerCase()).not.toContain('automatic');
        expect(component.mensajeProgresoConjuros).toContain('no otorga nuevos conjuros conocidos');
    });

    it('expone recién obtenidos vacío cuando no hay obtención en el avance', async () => {
        const claseSinObtencion = crearClaseMock({
            Id: 351,
            Nombre: 'Sin obtención',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: true,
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
                Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 0 } as any,
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        component.catalogoConjuros = [];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [claseSinObtencion];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseSinObtencion);

        await component.continuarDesdeClases();
        (nuevoPSvc.EstadoFlujo.habilidades as any).returnStep = 'conjuros';
        await component.continuarDesdeHabilidades();

        expect(component.conjurosSeleccionadosActuales.length).toBe(0);
    });

    it('si unos conjuros se añaden solos y otros se eligen (el libro del mago), dice los que faltan', () => {
        const entrada = { autoadicion: true, autoadicionadosIds: [1, 2], seleccionManual: true, cupoInicial: { total: 5, porNivel: {} }, cupoPendiente: { total: 3, porNivel: {} } };
        const conEntrada = spyOnProperty(component, 'entradaConjurosActual').and.returnValue(entrada as any);
        expect(component.mensajeProgresoConjuros).toBe('Te quedan 3 conjuros por elegir.');
        conEntrada.and.returnValue({ ...entrada, seleccionManual: false } as any);
        expect(component.mensajeProgresoConjuros).toBe('Se añadirán automáticamente 2 conjuros.');
    });

    it('no duplica mensajes de sin elegibles en la sesión de conjuros', async () => {
        const claseSinElegibles = crearClaseMock({
            Id: 3511,
            Nombre: 'Sin elegibles',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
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
        component.catalogoClases = [claseSinElegibles];
        component.catalogoConjuros = [];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseSinElegibles);

        await component.continuarDesdeClases();
        expect((nuevoPSvc.EstadoFlujo.habilidades as any).returnStep).toBe('conjuros');
        await component.continuarDesdeHabilidades();

        const entrada = component.entradaConjurosActual;
        expect(entrada).not.toBeNull();
        expect(entrada?.sinElegibles).toBeTrue();
        expect(component.mensajeProgresoConjuros).toBe('No hay conjuros elegibles para este avance.');
        expect((entrada?.avisos ?? []).some((text) => text.toLowerCase().includes('sin conjuros elegibles para sin elegibles'))).toBeFalse();
        expect((entrada?.avisos ?? []).some((text) => text.toLowerCase().includes('no hay conjuros elegibles para sin elegibles'))).toBeFalse();
        expect(component.conjurosDisponiblesActuales.length).toBe(0);
        expect(component.conjurosSeleccionadosActuales.length).toBe(0);
    });

    it('entrada psiónica expone nivel máximo de poder accesible para la UI', async () => {
        const clasePsionica = crearClaseMock({
            Id: 352,
            Nombre: 'Psiónico base',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: false,
                Divinos: false,
                Psionicos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 4004, Nombre: 'Empuje mental', Nivel: 0, Espontaneo: true }],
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
        component.catalogoConjuros = [{
            Id: 4004,
            Nombre: 'Empuje mental',
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: { Id: 1, Nombre: 'Psionica', Nombre_especial: '', Prohibible: false },
            Disciplina: { Id: 1, Nombre: 'Telepatia', Nombre_especial: '', Subdisciplinas: [] },
            Manual: '',
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: false,
            Divino: false,
            Psionico: true,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 1,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 352, Clase: 'Psiónico base', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: true,
        } as any];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [clasePsionica];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clasePsionica);

        await component.continuarDesdeClases();
        (nuevoPSvc.EstadoFlujo.habilidades as any).returnStep = 'conjuros';
        await component.continuarDesdeHabilidades();

        expect(component.entradaConjurosActual?.tipoLanzamiento).toBe('psionico');
        expect(component.entradaConjurosActual?.nivelMaxPoderAccesiblePsionico).toBe(0);
    });

    it('entrada arcana no expone nivel máximo de poder psiónico', async () => {
        const claseArcana = crearClaseMock({
            Id: 353,
            Nombre: 'Arcano base',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Conocidos_total: false,
                Conocidos_nivel_a_nivel: false,
                Listado: [{ Id: 4005, Nombre: 'Luz', Nivel: 0, Espontaneo: true }],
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
        component.catalogoConjuros = [{
            Id: 4005,
            Nombre: 'Luz',
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: { Id: 1, Nombre: 'Evocacion', Nombre_especial: '', Prohibible: true },
            Disciplina: { Id: 0, Nombre: '', Nombre_especial: '', Subdisciplinas: [] },
            Manual: '',
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: true,
            Divino: false,
            Psionico: false,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 0,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{ Id_clase: 353, Clase: 'Arcano base', Nivel: 0, Espontaneo: true }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: true,
        } as any];
        nuevoPSvc.setCatalogoConjuros(component.catalogoConjuros);
        component.catalogoClases = [claseArcana];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseArcana);

        await component.continuarDesdeClases();
        (nuevoPSvc.EstadoFlujo.habilidades as any).returnStep = 'conjuros';
        await component.continuarDesdeHabilidades();

        expect(component.entradaConjurosActual?.tipoLanzamiento).toBe('arcano');
        expect(component.entradaConjurosActual?.nivelMaxPoderAccesiblePsionico).toBe(-1);
    });

    it('al aplicar clase con especialidad, resuelve especialidad antes de idiomas', async () => {
        const clase = crearClaseMock({
            Id: 370,
            Nombre: 'Mago',
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        component.Personaje.ModInteligencia = 2;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        const orden: string[] = [];
        spyOn<any>(component, 'solicitarEspecialidadMagicaClase').and.callFake(async () => {
            orden.push('especialidad');
            return {
                arcana: {
                    especializar: false,
                    escuelaEspecialistaId: null,
                    escuelasProhibidasIds: [],
                },
            };
        });
        spyOn(component, 'abrirSelectorIdiomasIniciales').and.callFake(async () => {
            orden.push('idiomas');
            return true;
        });

        await component.continuarDesdeClases();

        expect(orden).toEqual(['especialidad', 'idiomas']);
    });

    it('el modal de especialidad bloquea avance hasta confirmación válida', async () => {
        const clase = crearClaseMock({
            Id: 371,
            Nombre: 'Mago',
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        component.Personaje.ModInteligencia = 2;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        let resolverEspecialidad: ((value: any) => void) | null = null;
        spyOn<any>(component, 'solicitarEspecialidadMagicaClase').and.returnValue(
            new Promise((resolve) => {
                resolverEspecialidad = resolve;
            })
        );
        const abrirIdiomasSpy = spyOn(component, 'abrirSelectorIdiomasIniciales').and.resolveTo(true);
        const promise = component.continuarDesdeClases();
        await Promise.resolve();

        expect(abrirIdiomasSpy).not.toHaveBeenCalled();
        expect(resolverEspecialidad).not.toBeNull();

        if (!resolverEspecialidad)
            fail('Resolver de especialidad no inicializado');

        const resolverEspecialidadFn = resolverEspecialidad!;
        resolverEspecialidadFn({
            arcana: {
                especializar: false,
                escuelaEspecialistaId: null,
                escuelasProhibidasIds: [],
            },
        });
        await promise;

        expect(abrirIdiomasSpy).toHaveBeenCalledWith(2);
    });

    it('abre el selector propio para opcionales de clase y devuelve la selección confirmada', async () => {
        const promise = (component as any).solicitarSeleccionesOpcionalesClase([{
            grupo: 1,
            opciones: [
                { clave: 'dote:801', tipo: 'dote', nombre: 'Presa mejorada', extra: 'No aplica' },
                { clave: 'especial:901', tipo: 'especial', nombre: 'Estilo de combate', extra: 'Combate con dos armas' },
            ],
        }]);
        await Promise.resolve();

        expect(component.modalSelectorClaseOpcionalAbierto).toBeTrue();
        expect(component.selectorClaseOpcionalTitulo).toBe('Grupo opcional 1');
        expect(component.selectorClaseOpcionalOpciones).toEqual([
            { clave: 'dote:801', tipo: 'dote', nombre: 'Presa mejorada', extra: 'No aplica' },
            { clave: 'especial:901', tipo: 'especial', nombre: 'Estilo de combate', extra: 'Combate con dos armas' },
        ]);

        component.onConfirmarSelectorClaseOpcional('especial:901');

        await expectAsync(promise).toBeResolvedTo({ 1: 'especial:901' });
        expect(component.modalSelectorClaseOpcionalAbierto).toBeFalse();
        expect(component.selectorClaseOpcionalOpciones).toEqual([]);
    });

    it('cancelar el selector propio de opcionales de clase aborta la selección', async () => {
        const promise = (component as any).solicitarSeleccionesOpcionalesClase([{
            grupo: 2,
            opciones: [
                { clave: 'dote:802', tipo: 'dote', nombre: 'Puñetazo aturdidor', extra: 'No aplica' },
            ],
        }]);
        await Promise.resolve();

        expect(component.modalSelectorClaseOpcionalAbierto).toBeTrue();

        component.onCerrarModalSelectorClaseOpcional();

        await expectAsync(promise).toBeResolvedTo(null);
        expect(component.modalSelectorClaseOpcionalAbierto).toBeFalse();
        expect(component.selectorClaseOpcionalTitulo).toBe('Grupo opcional');
    });

    describe('el extra «Elegir» de una aptitud de la clase (el elemento de la senda del asenda)', () => {
        const pendienteAsenda = { clave: 'especial:2', idEspecial: 2595, nombre: 'Senda del asenda' };

        it('abre el selector de extras con los del especial y devuelve el elegido con su id', async () => {
            especialSvcMock.getEspecial = jasmine.createSpy('getEspecial').and.returnValue(of(normalizeEspecial(SENDA_ASENDA_API)));
            const promise = (component as any).solicitarExtrasEspecialesClase([pendienteAsenda]);
            await new Promise((resolve) => setTimeout(resolve));

            expect(especialSvcMock.getEspecial).toHaveBeenCalledWith(2595);
            expect(component.modalSelectorExtraHabilidadAbierto).toBeTrue();
            expect(component.selectorExtraHabilidadTitulo).toBe('Senda del asenda: extra');
            expect(component.selectorExtraHabilidadOpciones.map((opcion) => opcion.valor)).toEqual(['Fuego', 'Aire', 'Agua', 'Tierra']);

            component.onConfirmarSelectorExtraHabilidad('Fuego');

            await expectAsync(promise).toBeResolvedTo({ 'especial:2': { idExtra: 137, extra: 'Fuego' } });
            expect(component.modalSelectorExtraHabilidadAbierto).toBeFalse();
        });

        it('no ofrece los extras que el personaje ya tiene en esa aptitud', async () => {
            especialSvcMock.getEspecial = () => of(normalizeEspecial(GRAN_ARCANO_API));
            component.Personaje.Claseas = [{ Id: 107, Id_extra: 105, Nombre: 'Gran arcano', Extra: 'Fuego arcano' }];
            const promise = (component as any).solicitarExtrasEspecialesClase([{ clave: 'especial:0', idEspecial: 107, nombre: 'Gran arcano' }]);
            await new Promise((resolve) => setTimeout(resolve));

            const ofrecidos = component.selectorExtraHabilidadOpciones.map((opcion) => opcion.valor);
            expect(ofrecidos).not.toContain('Fuego arcano');
            expect(ofrecidos).not.toContain('Elegir');
            component.onCerrarSelectorExtraHabilidad();
            await expectAsync(promise).toBeResolvedTo(null);
        });

        it('cancelar el selector no aplica el nivel', async () => {
            especialSvcMock.getEspecial = () => of(normalizeEspecial(SENDA_ASENDA_API));
            const promise = (component as any).solicitarExtrasEspecialesClase([pendienteAsenda]);
            await new Promise((resolve) => setTimeout(resolve));

            component.onCerrarSelectorExtraHabilidad();

            await expectAsync(promise).toBeResolvedTo(null);
        });

        it('sin extras que elegir avisa y no sigue', async () => {
            especialSvcMock.getEspecial = () => of(normalizeEspecial({ ...SENDA_ASENDA_API, Extras: [] }));
            const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            await expectAsync((component as any).solicitarExtrasEspecialesClase([pendienteAsenda])).toBeResolvedTo(null);
            expect(swalSpy).toHaveBeenCalled();
            expect(component.modalSelectorExtraHabilidadAbierto).toBeFalse();
        });

        it('continuarDesdeClases pide el elemento antes de aplicar el nivel y el personaje lo guarda', async () => {
            const convocador = normalizeClase(CONVOCADOR_DIVINO_API);
            component.Personaje.Alineamiento = 'Neutral autentico';
            component.Personaje.Carisma = 16;
            component.catalogoClases = [convocador];
            component.incluirHomebrewClases = true;
            nuevoPSvc.setCatalogoClases(component.catalogoClases);
            (component as any).recalcularClasesVisibles();
            component.abrirClase(convocador);
            expect(component.puedeAplicarClaseSeleccionada).toBeTrue();
            const grupos = nuevoPSvc.obtenerOpcionalesSiguienteNivelClase(convocador);
            const selecciones = Object.fromEntries(grupos.map((item) => [item.grupo, item.opciones.find((opcion) => !opcion.bloqueada)!.clave]));
            spyOn<any>(component, 'solicitarSeleccionesOpcionalesClase').and.resolveTo(selecciones);
            const extrasSpy = spyOn<any>(component, 'solicitarExtrasEspecialesClase').and.callFake(
                async (pendientes: Array<{ clave: string; }>) => ({ [pendientes[0].clave]: { idExtra: 139, extra: 'Agua' } }));
            spyOn(component, 'abrirSelectorIdiomasIniciales').and.resolveTo(true);
            spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
            spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            await component.continuarDesdeClases();

            expect(extrasSpy).toHaveBeenCalledWith([jasmine.objectContaining({ idEspecial: 2595, nombre: 'Senda del asenda' })]);
            expect(nuevoPSvc.PersonajeCreacion.Claseas).toContain(jasmine.objectContaining({ Id: 2595, Id_extra: 139, Extra: 'Agua' }));
        });
    });

    it('mago puede confirmar no especializarse y continuar el flujo', async () => {
        const clase = crearClaseMock({
            Id: 372,
            Nombre: 'Mago',
            Puntos_habilidad: { Id: 1, Valor: 0 },
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                puede_elegir_especialidad: true,
            },
        });
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);
        spyOn<any>(component, 'solicitarEspecialidadMagicaClase').and.resolveTo({
            arcana: {
                especializar: false,
                escuelaEspecialistaId: null,
                escuelasProhibidasIds: [],
            },
        });

        await component.continuarDesdeClases();

        expect(component.Personaje.Escuela_especialista.Nombre).toBe('Cualquiera');
        expect(component.Personaje.Escuelas_prohibidas).toEqual([]);
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
    });

    it('psiónico no continúa a idiomas si la selección de especialidad es inválida', async () => {
        disciplinaSvcMock.getDisciplinas = () => of([
            { Id: 1, Nombre: 'Metacreatividad', Nombre_especial: 'Metacreador', Subdisciplinas: [] },
            { Id: 2, Nombre: 'Psicoquinesis', Nombre_especial: 'Psicoquineta', Subdisciplinas: [] },
        ]);
        const clase = crearClaseMock({
            Id: 373,
            Nombre: 'Psiónico',
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Psionicos: true,
                puede_elegir_especialidad: true,
            },
        });
        component.Personaje.ModInteligencia = 2;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        spyOn<any>(component, 'solicitarEspecialidadMagicaClase').and.resolveTo({
            psionica: {
                disciplinaEspecialistaId: null,
                disciplinaProhibidaId: null,
            },
        });
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const abrirIdiomasSpy = spyOn(component, 'abrirSelectorIdiomasIniciales').and.resolveTo(true);

        await component.continuarDesdeClases();

        expect(abrirIdiomasSpy).not.toHaveBeenCalled();
        expect(component.Personaje.Disciplina_especialista.Nombre).toBe('Ninguna');
    });

    it('si hay idiomas pendientes tras aplicar clase, abre el selector de idiomas iniciales', async () => {
        const clase = crearClaseMock({ Id: 341, Nombre: 'Explorador' });
        component.Personaje.ModInteligencia = 2;
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        const abrirIdiomasSpy = spyOn(component, 'abrirSelectorIdiomasIniciales').and.resolveTo(true);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        await component.continuarDesdeClases();

        expect(abrirIdiomasSpy).toHaveBeenCalledWith(2);
        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('habilidades');
    });

    it('tras generar caracteristicas, los DG raciales no dan aumentos (ya están en la raza; MM, pág. 290)', async () => {
        const razaConDgs = crearRazaMock();
        razaConDgs.Dgs_adicionales.Cantidad = 8;
        component.seleccionarRaza(razaConDgs);
        const abrirAumentosSpy = spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);

        await component.finalizarGeneracionCaracteristicas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });

        expect(abrirAumentosSpy).not.toHaveBeenCalled();
        expect(nuevoPSvc.getAumentosCaracteristicaPendientes().length).toBe(0);
    });

    it('si coinciden idiomas y aumentos, resuelve idiomas antes de aumentos', async () => {
        const razaConDgs = crearRazaMock();
        razaConDgs.Dgs_adicionales.Cantidad = 3;
        component.seleccionarRaza(razaConDgs);
        component.Personaje.ModInteligencia = 2;

        const clase = crearClaseMock({ Id: 360, Nombre: 'Cazador' });
        component.catalogoClases = [clase];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(clase);

        const ordenLlamadas: string[] = [];
        const abrirIdiomasSpy = spyOn(component, 'abrirSelectorIdiomasIniciales').and.callFake(async (_cantidad: number) => {
            ordenLlamadas.push('idiomas');
            return true;
        });
        const abrirAumentosSpy = spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.callFake(async () => {
            ordenLlamadas.push('aumentos');
            return true;
        });
        spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);

        await component.continuarDesdeClases();

        expect(abrirIdiomasSpy).toHaveBeenCalled();
        expect(abrirAumentosSpy).toHaveBeenCalledTimes(1);
        expect(ordenLlamadas).toEqual(['idiomas', 'aumentos']);
    });

    it('si coinciden aumento por multiplo de 4 y por especial, abre una sola vez con ambos', async () => {
        const razaConDgs = crearRazaMock();
        razaConDgs.Dgs_adicionales.Cantidad = 3;
        component.seleccionarRaza(razaConDgs);
        component.Personaje.ModInteligencia = 0;

        const claseConEspecialAumento = crearClaseMock({
            Id: 361,
            Nombre: 'Adepto del poder',
            Desglose_niveles: [{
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
                Especiales: [{
                    Especial: {
                        Nombre: 'Caracteristica +2',
                        Modificadores: { Caracteristica: 2 },
                    },
                    Nivel: 1,
                    Id_extra: 0,
                    Extra: '',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
            }],
        });
        component.catalogoClases = [claseConEspecialAumento];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseConEspecialAumento);

        const abrirAumentosSpy = spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        const registrarEspecialesSpy = spyOn(nuevoPSvc, 'registrarAumentosPendientesPorEspeciales').and.callThrough();
        const registrarProgresionSpy = spyOn(nuevoPSvc, 'registrarAumentosPendientesPorProgresion').and.callThrough();
        spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);

        await component.continuarDesdeClases();

        expect(abrirAumentosSpy).toHaveBeenCalledTimes(1);
        expect(registrarEspecialesSpy).toHaveBeenCalled();
        expect(registrarProgresionSpy).toHaveBeenCalled();
    });

    it('si la clase requiere dominio, usa el flujo de selector de dominios', async () => {
        const claseConDominio = crearClaseMock({
            Id: 342,
            Nombre: 'Clérigo',
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Dominio: true,
                // Cuántos dominios elige: un dato de la clase (el clérigo, 2).
                Dominio_cantidad: 1,
            },
        });
        nuevoPSvc.setCatalogoDominios([{ Id: 1, Nombre: 'Guerra', Oficial: true } as any]);
        component.Personaje.Deidad = 'No tener deidad';
        component.Personaje.ModInteligencia = 0;
        component.catalogoClases = [claseConDominio];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        const dominiosSpy = spyOn<any>(component, 'solicitarSeleccionesDominiosClase').and.resolveTo([1]);
        (component as any).recalcularClasesVisibles();
        component.abrirClase(claseConDominio);

        await component.continuarDesdeClases();

        expect(dominiosSpy).toHaveBeenCalled();
        expect(component.Personaje.Dominios.some((d) => d.Nombre === 'Guerra')).toBeTrue();
    });

    it('regla de visibilidad de columna homebrew se calcula correctamente', () => {
        component.Personaje.Oficial = true;
        component.incluirHomebrewClases = false;
        expect(component.mostrarColumnaHomebrewClases).toBeFalse();

        component.incluirHomebrewClases = true;
        expect(component.mostrarColumnaHomebrewClases).toBeTrue();

        component.Personaje.Oficial = false;
        component.incluirHomebrewClases = false;
        expect(component.mostrarColumnaHomebrewClases).toBeTrue();
    });

    it('beneficios de siguiente nivel generan chips y emiten detalle de dote/especial', () => {
        const claseConBeneficios = crearClaseMock({
            Id: 35,
            Nombre: 'Campeón',
            Desglose_niveles: [{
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
                Dotes: [{
                    Dote: { Id: 400, Nombre: 'Ataque poderoso' } as any,
                    Nivel: 1,
                    Id_extra: 0,
                    Extra: 'Espada larga',
                    Opcional: 1,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
                Especiales: [{
                    Especial: { Nombre: 'Furia marcial' },
                    Nivel: 1,
                    Id_extra: 0,
                    Extra: 'versión base',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
            }],
        });
        component.catalogoClases = [claseConBeneficios];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();
        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficios.length).toBe(2);
        expect(fila.beneficios.some((b) => b.tipo === 'dote' && b.extra === 'Espada larga')).toBeTrue();
        expect(fila.beneficios.some((b) => b.tipo === 'especial' && b.nombre === 'Furia marcial')).toBeTrue();

        const doteSpy = spyOn(component.doteDetalles, 'emit');
        const especialSpy = spyOn(component.especialDetallesPorNombre, 'emit');

        const doteBeneficio = fila.beneficios.find((b) => b.tipo === 'dote');
        const especialBeneficio = fila.beneficios.find((b) => b.tipo === 'especial');
        if (doteBeneficio)
            component.abrirDetalleBeneficioClase(doteBeneficio);
        if (especialBeneficio)
            component.abrirDetalleBeneficioClase(especialBeneficio);

        expect(doteSpy).toHaveBeenCalled();
        expect(especialSpy).toHaveBeenCalledWith('Furia marcial');
    });

    it('calcula salvaciones de siguiente nivel como delta y conserva +0 en el texto', () => {
        const claseConSalvaciones = crearClaseMock({
            Id: 374,
            Nombre: 'Defensor',
            Desglose_niveles: [{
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
            }],
        });

        component.catalogoClases = [claseConSalvaciones];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.salvacionesDelta).toEqual({
            fortaleza: 2,
            reflejos: 0,
            voluntad: 0,
        });
        expect(component.getTextoSalvacionesDeltaClase(fila)).toBe('Fort +2 | Ref +0 | Vol +0');
    });

    it('calcula delta de salvaciones respecto al nivel anterior cuando la clase ya está elegida', () => {
        const claseConDosNiveles = crearClaseMock({
            Id: 375,
            Nombre: 'Custodio',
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
                    Salvaciones: { Fortaleza: '+3', Reflejos: '+1', Voluntad: '+0' },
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
        component.Personaje.desgloseClases = [{ Nombre: 'Custodio', Nivel: 1 }];
        component.catalogoClases = [claseConDosNiveles];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.siguienteNivel).toBe(2);
        expect(fila.salvacionesDelta).toEqual({
            fortaleza: 1,
            reflejos: 1,
            voluntad: 0,
        });
        expect(component.getTextoSalvacionesDeltaClase(fila)).toBe('Fort +1 | Ref +1 | Vol +0');
    });

    it('solo pinta el nivel de clase como good a partir de nivel 2', () => {
        expect(component.getClaseNivelChipCss({ siguienteNivel: 1 } as any)).toBe('');
        expect(component.getClaseNivelChipCss({ siguienteNivel: 2 } as any)).toBe('good');
        expect(component.getClaseNivelChipCss({ siguienteNivel: 3 } as any)).toBe('good');
    });

    it('solo pinta como good las salvaciones que suman', () => {
        expect(component.getClaseSalvacionChipCss(0)).toBe('');
        expect(component.getClaseSalvacionChipCss(-1)).toBe('');
        expect(component.getClaseSalvacionChipCss(1)).toBe('good');
        expect(component.getClaseSalvacionChipCss(2)).toBe('good');
    });

    it('deja vacío el extra sin dato (null desde la API) y filtra beneficios con extra +0 o 0 en la tabla de clases', () => {
        const claseConFiltrosExtra = crearClaseMock({
            Id: 36,
            Nombre: 'Psi guerrero',
            Desglose_niveles: [{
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
                Dotes: [
                    {
                        Dote: { Id: 410, Nombre: 'Talento innato' } as any,
                        Nivel: 1,
                        Id_extra: null,
                        Extra: '',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Dote: { Id: 411, Nombre: 'Cuchilla mental' } as any,
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: ' +0 ',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Dote: { Id: 412, Nombre: 'Soltura con un arma' } as any,
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: 'Desconocido',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                ],
                Especiales: [
                    {
                        Especial: { Nombre: 'Talento innato mejorado' },
                        Nivel: 1,
                        Id_extra: null,
                        Extra: '',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Especial: { Nombre: 'Talento latente' },
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: '0',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Especial: { Nombre: 'Dominio mental' },
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: 'Desconocido',
                        Opcional: 0,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                ],
            }],
        });
        component.catalogoClases = [claseConFiltrosExtra];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficios.length).toBe(4);
        expect(fila.beneficios.some((b) => b.nombre === 'Cuchilla mental')).toBeFalse();
        expect(fila.beneficios.some((b) => b.nombre === 'Talento latente')).toBeFalse();

        const doteNoAplica = fila.beneficios.find((b) => b.tipo === 'dote' && b.nombre === 'Talento innato');
        const especialNoAplica = fila.beneficios.find((b) => b.tipo === 'especial' && b.nombre === 'Talento innato mejorado');
        expect(doteNoAplica?.extra).toBe('');
        expect(especialNoAplica?.extra).toBe('');

        expect(fila.beneficios.some((b) => b.tipo === 'dote' && b.nombre === 'Soltura con un arma' && b.extra === 'Desconocido')).toBeTrue();
        expect(fila.beneficios.some((b) => b.tipo === 'especial' && b.nombre === 'Dominio mental' && b.extra === 'Desconocido')).toBeTrue();
        expect(fila.beneficios.every((b) => b.extra.toLowerCase() !== 'no aplica')).toBeTrue();
    });

    it('resuelve extra desconocido usando catalogo cuando hay Id_extra y soporte de dote', () => {
        component.catalogoArmas = [
            {
                Id: 77,
                Nombre: 'Espada bastarda',
            } as any,
        ];
        const claseConExtraDesconocido = crearClaseMock({
            Id: 370,
            Nombre: 'Guerrero experto',
            Desglose_niveles: [{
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
                Dotes: [{
                    Dote: {
                        Id: 701,
                        Nombre: 'Soltura con un arma',
                        Extras_soportados: {
                            Extra_arma: 1,
                            Extra_armadura: 0,
                            Extra_escuela: 0,
                            Extra_habilidad: 0,
                        },
                        Extras_disponibles: {
                            Armas: [{ Id: 77, Nombre: 'Desconocido' }],
                            Armaduras: [],
                            Escuelas: [],
                            Habilidades: [],
                        },
                    } as any,
                    Nivel: 1,
                    Id_extra: 77,
                    Extra: 'Desconocido',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
                Especiales: [],
            }],
        });

        component.catalogoClases = [claseConExtraDesconocido];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficios.length).toBe(1);
        expect(fila.beneficios[0].extra).toBe('Espada bastarda');
    });

    it('mantiene extra desconocido cuando no hay correspondencia fiable en catalogos', () => {
        component.catalogoArmas = [];
        component.catalogoArmaduras = [];
        component.catalogoGruposArmas = [];
        component.catalogoGruposArmaduras = [];
        const claseSinResolucion = crearClaseMock({
            Id: 371,
            Nombre: 'Monje incierto',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [{
                    Dote: {
                        Id: 702,
                        Nombre: 'Talento dudoso',
                        Extras_soportados: {
                            Extra_arma: 1,
                            Extra_armadura: 0,
                            Extra_escuela: 0,
                            Extra_habilidad: 0,
                        },
                        Extras_disponibles: {
                            Armas: [],
                            Armaduras: [],
                            Escuelas: [],
                            Habilidades: [],
                        },
                    } as any,
                    Nivel: 1,
                    Id_extra: 909,
                    Extra: 'Desconocido',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
                Especiales: [],
            }],
        });

        component.catalogoClases = [claseSinResolucion];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficios.length).toBe(1);
        expect(fila.beneficios[0].extra).toBe('Desconocido');
    });

    it('agrupa opcionales del mismo grupo como un bloque Elige entre', () => {
        const claseOpcionalDoble = crearClaseMock({
            Id: 372,
            Nombre: 'Monje',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [
                    {
                        Dote: { Id: 801, Nombre: 'Presa mejorada' } as any,
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: 'No aplica',
                        Opcional: 1,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Dote: { Id: 802, Nombre: 'Puñetazo aturdidor' } as any,
                        Nivel: 1,
                        Id_extra: 0,
                        Extra: 'No aplica',
                        Opcional: 1,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                ],
                Especiales: [],
            }],
        });

        component.catalogoClases = [claseOpcionalDoble];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficios.length).toBe(2);
        expect(fila.beneficiosRender.length).toBe(1);
        expect(fila.beneficiosRender[0].tipoRender).toBe('grupo_opcional');
        if (fila.beneficiosRender[0].tipoRender === 'grupo_opcional') {
            expect(fila.beneficiosRender[0].opciones.length).toBe(2);
            expect(fila.beneficiosRender[0].opciones.some((o) => o.nombre === 'Presa mejorada')).toBeTrue();
            expect(fila.beneficiosRender[0].opciones.some((o) => o.nombre === 'Puñetazo aturdidor')).toBeTrue();
        }
    });

    it('agrupa opcionales mixtos dote/especial en el mismo bloque', () => {
        const claseOpcionalMixta = crearClaseMock({
            Id: 373,
            Nombre: 'Adepto marcial',
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+2', Reflejos: '+2', Voluntad: '+2' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: crearConjurosDiariosMock(),
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [{
                    Dote: { Id: 803, Nombre: 'Presa mejorada' } as any,
                    Nivel: 1,
                    Id_extra: 0,
                    Extra: 'No aplica',
                    Opcional: 1,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
                Especiales: [{
                    Especial: { Nombre: 'Golpe sin armas mejorado' },
                    Nivel: 1,
                    Id_extra: 0,
                    Extra: 'No aplica',
                    Opcional: 1,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
            }],
        });

        component.catalogoClases = [claseOpcionalMixta];
        nuevoPSvc.setCatalogoClases(component.catalogoClases);
        (component as any).recalcularClasesVisibles();

        const fila = component.clasesListadoFiltrado[0];
        expect(fila.beneficiosRender.length).toBe(1);
        expect(fila.beneficiosRender[0].tipoRender).toBe('grupo_opcional');
        if (fila.beneficiosRender[0].tipoRender === 'grupo_opcional') {
            expect(fila.beneficiosRender[0].opciones.length).toBe(2);
            expect(fila.beneficiosRender[0].opciones.some((o) => o.tipo === 'dote')).toBeTrue();
            expect(fila.beneficiosRender[0].opciones.some((o) => o.tipo === 'especial')).toBeTrue();
        }
    });

    it('muestra contador de ventajas y puntos desde el estado del servicio', async () => {
        const ventaja: VentajaDetalle = {
            Id: 10,
            Nombre: 'Fuerte',
            Descripcion: '',
            Disipable: false,
            Coste: -1,
            Mejora: 1,
            Caracteristica: false,
            Fuerza: true,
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
        };
        const desventaja: VentajaDetalle = {
            ...ventaja,
            Id: 11,
            Nombre: 'Miope',
            Coste: 1,
            Mejora: -1,
            Fuerza: false,
            Habilidad: { Id: 0, Nombre: 'Avistar', Descripcion: '' },
        };

        nuevoPSvc.setCatalogosVentajas([ventaja], [desventaja]);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        await component.toggleDesventajaSeleccion(desventaja);
        await component.toggleVentajaSeleccion(ventaja);

        expect(component.ventajasSeleccionadasCount).toBe(1);
        expect(component.flujoVentajas.puntosDisponibles).toBe(1);
        expect(component.flujoVentajas.puntosRestantes).toBe(0);
    });

    it('bloquea continuar desde ventajas con déficit', async () => {
        const ventaja: VentajaDetalle = {
            Id: 12,
            Nombre: 'Caro',
            Descripcion: '',
            Disipable: false,
            Coste: -3,
            Mejora: 1,
            Caracteristica: false,
            Fuerza: true,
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
        };
        nuevoPSvc.setCatalogosVentajas([ventaja], []);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        await component.toggleVentajaSeleccion(ventaja);

        expect(component.flujoVentajas.hayDeficit).toBeTrue();
        expect(component.puedeContinuarVentajas).toBeFalse();
        expect(component.faltaVentajas?.texto).toContain('Tienes déficit de puntos de ventaja');
    });

    it('en Ventajas, lo que falta es el idioma de una ventaja y lleva a ella; sin nada que falte, nada', () => {
        expect(component.faltaVentajas).toBeNull();
        spyOnProperty(component, 'puedeContinuarVentajas').and.returnValue(false);
        spyOnProperty(component, 'ventajasVisibles').and.returnValue([{ Id: 4, Nombre: 'Otra' }, { Id: 9, Nombre: 'Políglota' }] as any);
        spyOn(component, 'tieneIdiomaPendiente').and.callFake((ventaja: any) => ventaja.Id === 9);
        expect(component.faltaVentajas).toEqual({ texto: 'Elige el idioma de Políglota.', destino: 'ventaja-9' });
    });

    it('returnStep dotes en habilidades ejecuta pipeline post-dotes y vuelve a clases', async () => {
        spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);
        spyOn(nuevoPSvc, 'getEstadoCuposFamiliar').and.returnValue({
            fuentes: [],
            fuentesClaseIds: [],
            fuentesTotales: 0,
            cuposConsumidos: 0,
            cuposDisponibles: 0,
            nivelEfectivo: 0,
            fuentesMascota: [],
            listasIds: [],
        } as any);
        spyOn(nuevoPSvc, 'tieneCompaneroPendienteSinSelector').and.returnValue(false);
        spyOn(nuevoPSvc, 'cerrarDistribucionHabilidades').and.returnValue('dotes');
        const pasoSpy = spyOn(nuevoPSvc, 'actualizarPasoActual');
        spyOn<any>(component, 'sincronizarTabConPaso');

        (nuevoPSvc.EstadoFlujo.habilidades as any) = {
            activa: true,
            origen: 'clase_nivel',
            returnStep: 'dotes',
            puntosTotales: 0,
            puntosRestantes: 0,
            nivelPersonajeReferencia: 0,
            classSkillTemporales: [],
        };

        await component.continuarDesdeHabilidades();

        expect(pasoSpy).toHaveBeenCalledWith('clases');
    });

    it('pipeline post-dotes resuelve en orden compañero, familiar y montura', async () => {
        const orden: string[] = [];
        spyOn<any>(component, 'resolverDotesPendientes').and.callFake(async () => {
            orden.push('dotes');
            return true;
        });
        spyOn<any>(component, 'resolverMascotaPendienteFinNivel').and.callFake(async (tipo: string) => {
            orden.push(tipo);
            return true;
        });

        const resultado = await (component as any).resolverFlujoPostDotesFinNivel();
        expect(resultado).toBeTrue();
        expect(orden).toEqual(['dotes', 'companero', 'familiar', 'montura']);
    });

    it('si se cierra el selector de una mascota sin elegir, el fin del nivel se para ahí', async () => {
        const orden: string[] = [];
        spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(true);
        spyOn<any>(component, 'resolverMascotaPendienteFinNivel').and.callFake(async (tipo: string) => {
            orden.push(tipo);
            return tipo !== 'familiar';
        });

        expect(await (component as any).resolverFlujoPostDotesFinNivel()).toBeFalse();
        expect(orden).toEqual(['companero', 'familiar']);
    });

    describe('las mascotas, con el selector de las sesiones (tanda 8t)', () => {
        const estadoCon = (cupos: number) => ({ fuentes: [], fuentesClaseIds: [5], fuentesTotales: 1, cuposConsumidos: 0, cuposDisponibles: cupos, nivelEfectivo: 6, fuentesMascota: [], listasIds: [5], aptitudesQueAbren: [], sinAptitudes: [] } as any);

        it('el compañero elegido se pone en el motor con el nombre que se le puso', async () => {
            spyOn(nuevoPSvc, 'getEstadoCuposCompanero').and.returnValue(estadoCon(1));
            const companero = { Id: 110, Id_companero: 10, Nombre: 'Lobo', Plantilla: { Id: 1, Nombre: 'Base' } } as any;
            const elegir = spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo({ criatura: companero, nombre: 'Compañero de prueba' });
            const registrarSpy = spyOn(nuevoPSvc, 'registrarCompaneroSeleccionado').and.returnValue({ registrado: true } as any);

            expect(await (component as any).resolverMascotaPendienteFinNivel('companero')).toBeTrue();
            expect(elegir).toHaveBeenCalledWith('companero');
            // La plantilla va con el compañero (la de su fila): ya no hay selector base, elevado y sabandija.
            expect(registrarSpy).toHaveBeenCalledWith(companero, 'Compañero de prueba');
        });

        it('el familiar elegido se pone con su plantilla dentro (la de su fila)', async () => {
            spyOn(nuevoPSvc, 'getEstadoCuposFamiliar').and.returnValue(estadoCon(1));
            const familiar = { Id: 11, Id_familiar: 11, Nombre: 'Gato', Plantilla: { Id: 1, Nombre: 'Básica' } } as any;
            spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo({ criatura: familiar, nombre: 'Bigotes' });
            const registrarSpy = spyOn(nuevoPSvc, 'registrarFamiliarSeleccionado').and.returnValue({ registrado: true } as any);

            expect(await (component as any).resolverMascotaPendienteFinNivel('familiar')).toBeTrue();
            expect(registrarSpy).toHaveBeenCalledWith(familiar, 'Bigotes');
        });

        it('la montura elegida se pone con registrarMonturaSeleccionada', async () => {
            spyOn(nuevoPSvc, 'getEstadoCuposMontura').and.returnValue(estadoCon(1));
            const montura = { Id: 31, Id_companero: 31, Nombre: 'Caballo de guerra pesado', Plantilla: { Id: 0, Nombre: '' } } as any;
            spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo({ criatura: montura, nombre: 'Relámpago' });
            const registrarSpy = spyOn(nuevoPSvc, 'registrarMonturaSeleccionada').and.returnValue({ registrado: true, razon: '' });

            expect(await (component as any).resolverMascotaPendienteFinNivel('montura')).toBeTrue();
            expect(registrarSpy).toHaveBeenCalledWith(montura, 'Relámpago');
        });

        it('sin cupo no abre nada; «Omitir» sigue sin ponerla; cerrar el selector para', async () => {
            const cupos = spyOn(nuevoPSvc, 'getEstadoCuposCompanero').and.returnValue(estadoCon(0));
            const elegir = spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo('omitir');
            const registrarSpy = spyOn(nuevoPSvc, 'registrarCompaneroSeleccionado');

            expect(await (component as any).resolverMascotaPendienteFinNivel('companero')).toBeTrue();
            expect(elegir).not.toHaveBeenCalled();

            cupos.and.returnValue(estadoCon(1));
            expect(await (component as any).resolverMascotaPendienteFinNivel('companero')).toBeTrue();
            expect(registrarSpy).not.toHaveBeenCalled();

            elegir.and.resolveTo(null);
            expect(await (component as any).resolverMascotaPendienteFinNivel('companero')).toBeFalse();
            expect(registrarSpy).not.toHaveBeenCalled();
        });

        it('si el motor no acepta la elegida, lo dice con su razón y para', async () => {
            spyOn(nuevoPSvc, 'getEstadoCuposMontura').and.returnValue(estadoCon(1));
            spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo({ criatura: { Id_companero: 31, Nombre: 'Caballo' }, nombre: '' });
            spyOn(nuevoPSvc, 'registrarMonturaSeleccionada').and.returnValue({ registrado: false, razon: 'No puede tener esa montura.' });
            const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            expect(await (component as any).resolverMascotaPendienteFinNivel('montura')).toBeFalse();
            const aviso = swalSpy.calls.mostRecent().args[0] as any;
            expect(aviso.title).toBe('No se pudo registrar la montura');
            expect(aviso.text).toBe('No puede tener esa montura.');
        });

        for (const caso of [
            { tipo: 'companero', codigo: 'companero_no_cuadra', motivo: 'El compañero cuenta como el de un druida de nivel 3 (nivel efectivo 6, −3 de su lista): le tocan 2 DG adicionales, no 4.', registrar: 'registrarCompaneroSeleccionado', cupos: 'getEstadoCuposCompanero' },
            { tipo: 'familiar', codigo: 'familiar_no_cuadra', motivo: 'El familiar es el de un amo de nivel 3: le falta «Transmitir conjuros de toque».', registrar: 'registrarFamiliarSeleccionado', cupos: 'getEstadoCuposFamiliar' },
            { tipo: 'montura', codigo: 'montura_no_disponible', motivo: 'Ninguna clase le da una montura.', registrar: 'registrarMonturaSeleccionada', cupos: 'getEstadoCuposMontura' },
        ] as const) {
            it(`si la API no acepta ${caso.tipo === 'montura' ? 'la montura' : `el ${caso.tipo}`}, la quita y vuelve a abrir su selector con el motivo`, async () => {
                const quitarSpy = spyOn(nuevoPSvc, 'quitarMascota');
                spyOn(nuevoPSvc, caso.cupos).and.returnValue(estadoCon(1));
                const criatura = { Id: 110, Id_companero: 10, Id_familiar: 10, Nombre: 'Bisonte', Plantilla: { Id: 0, Nombre: '' } } as any;
                const elegir = spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo({ criatura, nombre: '' });
                const registrar = spyOn<any>(nuevoPSvc, caso.registrar).and.returnValue({ registrado: true });

                expect(await (component as any).volverAElegirMascota(caso.tipo, caso.motivo)).toBeTrue();
                expect(quitarSpy).toHaveBeenCalledWith(caso.tipo);
                expect(elegir).toHaveBeenCalledWith(caso.tipo, caso.motivo);
                expect(registrar).toHaveBeenCalledWith(criatura, '');
            });
        }

        it('la API sin motivo: «La montura no cuadra con las reglas.»; sin cupo, lo dice y se puede volver a guardar', async () => {
            spyOn(nuevoPSvc, 'quitarMascota');
            const cupos = spyOn(nuevoPSvc, 'getEstadoCuposMontura').and.returnValue(estadoCon(1));
            const elegir = spyOn<any>(component, 'elegirMascotaEnElSelector').and.resolveTo('omitir');

            expect(await (component as any).volverAElegirMascota('montura', '')).toBeTrue();
            expect(elegir).toHaveBeenCalledWith('montura', 'La montura no cuadra con las reglas.');

            elegir.and.resolveTo(null);
            expect(await (component as any).volverAElegirMascota('montura', 'x')).toBeFalse();

            cupos.and.returnValue(estadoCon(0));
            const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
            elegir.calls.reset();
            expect(await (component as any).volverAElegirMascota('montura', 'Sin montura.')).toBeTrue();
            expect(elegir).not.toHaveBeenCalled();
            expect((swalSpy.calls.mostRecent().args[0] as any).text).toBe('Sin montura.');
        });

        it('el selector se abre en el hueco con el título de la sesión, el nombre por defecto, el error de la API y el detalle', async () => {
            component.Personaje.Nombre = 'Aldric';
            spyOn(nuevoPSvc, 'getEstadoCuposCompanero').and.returnValue(estadoCon(1));
            const lobo = { Id: 12, Id_companero: 12, Nombre: 'Lobo', Plantilla: { Id: 0, Nombre: '' }, Oficial: true } as any;
            spyOn<any>(component, 'cargarCatalogoDeLaMascota').and.resolveTo([lobo]);
            const abrir = spyOn((component as any).selectores, 'abrir').and.resolveTo({ companero: lobo, nombre: 'Risco', nivel: null });
            const detalle = spyOn(component, 'verDetallesMonstruoDesdeFicha');

            expect(await (component as any).elegirMascotaEnElSelector('companero', 'No cuadra.')).toEqual({ criatura: lobo, nombre: 'Risco' });
            const [tipo, entradas, aceptar, rechazar, fijos, cambios] = abrir.calls.mostRecent().args as any[];
            expect(tipo).toBe(SelectorCompaneroModalComponent);
            expect(entradas.titulo).toBe('Llamar a un compañero animal');
            expect(entradas.nombreCompanero).toBe('Compañero de Aldric');
            expect(entradas.errorApi).toBe('No cuadra.');
            expect(aceptar).toEqual(['confirmar']);
            expect(rechazar).toEqual([]);
            expect(fijos).toEqual({ omitir: 'omitir' });
            cambios.detalle(lobo);
            expect(detalle).toHaveBeenCalledWith(lobo);
        });

        it('el familiar y la montura abren su selector: el familiar, con su nombre por defecto; la montura, con sus textos y su catálogo en el motor', async () => {
            component.Personaje.Nombre = '';
            spyOn(nuevoPSvc, 'getEstadoCuposFamiliar').and.returnValue(estadoCon(1));
            spyOn(nuevoPSvc, 'getEstadoCuposMontura').and.returnValue(estadoCon(1));
            const catalogo = spyOn<any>(component, 'cargarCatalogoDeLaMascota').and.resolveTo([]);
            const abrir = spyOn((component as any).selectores, 'abrir').and.resolveTo('omitir');
            const setCatalogo = spyOn(nuevoPSvc, 'setCatalogoMonturas');

            expect(await (component as any).elegirMascotaEnElSelector('familiar')).toBe('omitir');
            let [tipo, entradas] = abrir.calls.mostRecent().args as any[];
            expect(tipo).toBe(SelectorFamiliarModalComponent);
            expect(entradas.titulo).toBe('Obtener un familiar');
            expect(entradas.nombreFamiliar).toBe('Familiar');

            expect(await (component as any).elegirMascotaEnElSelector('montura')).toBe('omitir');
            [tipo, entradas] = abrir.calls.mostRecent().args as any[];
            expect(tipo).toBe(SelectorCompaneroModalComponent);
            expect(entradas.titulo).toBe('Llamar a una montura');
            expect(entradas.textos.nombre).toBe('montura');
            expect(entradas.nombreCompanero).toBe('');
            expect(setCatalogo).toHaveBeenCalledWith([]);

            catalogo.and.resolveTo(null);
            abrir.calls.reset();
            expect(await (component as any).elegirMascotaEnElSelector('companero')).toBeNull();
            expect(abrir).not.toHaveBeenCalled();
        });

        it('los catálogos leen solo el detalle de los monstruos que pueden serlo (getMonstruosMascota) y ponen su tabla en el motor', async () => {
            const fila = (mascota: string) => ({ Clase: { Id: 9, Nombre: 'Mago' }, Nivel: 1, Ajuste: 0, Ataque_base_minimo: null, Plantilla: { Id: 1, Nombre: 'Básica' }, Mascota: mascota });
            const gato = { Id: 11, Nombre: 'Gato', Familiar: true, Companero: false, Niveles_clase: [fila('familiar')], Oficial: true } as any;
            const lobo = { Id: 12, Nombre: 'Lobo', Familiar: false, Companero: true, Niveles_clase: [fila('companero')], Oficial: true } as any;
            monstruoSvcMock.getMonstruosMascota.and.callFake((tipo: string) => of(tipo === 'familiar' ? [gato] : tipo === 'companero' ? [lobo] : []));
            monstruoSvcMock.getFamiliaresProgresion = () => of({ Tablas: [], Aptitudes: [], Plantillas: [] });
            monstruoSvcMock.getCompanerosProgresion = () => of({ Bonos: [], Aptitudes: [] });
            monstruoSvcMock.getMonturasProgresion = () => of({ Tablas: [], Bonos: [], Aptitudes: [], Plantillas: [] });
            const tablaFamiliar = spyOn(nuevoPSvc, 'setProgresionFamiliar');
            const tablaCompanero = spyOn(nuevoPSvc, 'setProgresionCompanero');
            const tablaMontura = spyOn(nuevoPSvc, 'setProgresionMontura');

            const familiares = await (component as any).cargarCatalogoDeLaMascota('familiar');
            const companeros = await (component as any).cargarCatalogoDeLaMascota('companero');
            expect(await (component as any).cargarCatalogoDeLaMascota('montura')).toEqual([]);

            expect(monstruoSvcMock.getMonstruosMascota.calls.allArgs()).toEqual([['familiar'], ['companero'], ['montura']]);
            expect(familiares).toEqual(construirCatalogoFamiliaresDesdeMonstruos([gato]));
            expect(companeros).toEqual(construirCatalogoCompanerosDesdeMonstruos([lobo]));
            expect(tablaFamiliar).toHaveBeenCalled();
            expect(tablaCompanero).toHaveBeenCalled();
            expect(tablaMontura).toHaveBeenCalled();
        });

        it('si no se puede cargar el catálogo, lo dice y no abre el selector', async () => {
            monstruoSvcMock.getMonstruosMascota.and.returnValue(throwError(() => new Error('red')));
            monstruoSvcMock.getMonturasProgresion = () => of({});
            spyOn(nuevoPSvc, 'setProgresionMontura');
            const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            expect(await (component as any).cargarCatalogoDeLaMascota('montura')).toBeNull();
            expect((swalSpy.calls.mostRecent().args[0] as any).title).toBe('No se pudo cargar la lista de monturas');
        });

        it('lo que elige con sus DG va por el hueco: las mejoras de la montura con su título y las dotes con el paso de dotes de la creación', async () => {
            const montura = { Nombre: 'Relámpago' } as any;
            spyOn(nuevoPSvc, 'getMascotaDelPersonaje').and.returnValue(montura);
            const mejoras = spyOn(nuevoPSvc, 'getMejorasPendientesDelCompanero').and.returnValues([{ id: 3, valor: 1 }] as any, [] as any);
            spyOn(nuevoPSvc, 'caracteristicasDelCompanero').and.returnValue({} as any);
            spyOn(nuevoPSvc, 'caracteristicasPerdidasDelCompanero').and.returnValue({});
            spyOn(nuevoPSvc, 'topesCaracteristicasDelCompanero').and.returnValue({});
            const aplicar = spyOn(nuevoPSvc, 'aplicarMejorasDelCompanero').and.returnValue(true);
            spyOn(nuevoPSvc, 'registrarDotesPendientesDelCompanero').and.returnValue(1);
            const dotes = spyOn<any>(component, 'resolverDotesPendientes').and.resolveTo(false);
            const omitir = spyOn(nuevoPSvc, 'omitirDotesPendientesDelCompanero');
            const abrir = spyOn((component as any).selectores, 'abrir').and.resolveTo([{ caracteristica: 'Fuerza' }]);

            await (component as any).resolverLoQueEligeElCompanero('montura');
            expect(mejoras).toHaveBeenCalledWith('montura');
            expect(abrir.calls.mostRecent().args[0]).toBe(SelectorAumentosCaracteristicaModalComponent);
            expect((abrir.calls.mostRecent().args[1] as any).titulo).toContain('Relámpago');
            expect(aplicar).toHaveBeenCalledWith([{ caracteristica: 'Fuerza' }] as any, 'montura');
            expect(dotes).toHaveBeenCalled();
            expect(omitir).toHaveBeenCalledWith('montura');
        });
    });

    it('returnStep dotes en habilidades usa destino plantillas cuando quedan elegibles', async () => {
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('plantillas');
        spyOn(nuevoPSvc, 'cerrarDistribucionHabilidades').and.returnValue('dotes');
        const pasoSpy = spyOn(nuevoPSvc, 'actualizarPasoActual');
        spyOn<any>(component, 'sincronizarTabConPaso');

        (nuevoPSvc.EstadoFlujo.habilidades as any) = {
            activa: true,
            origen: 'clase_nivel',
            returnStep: 'dotes',
            puntosTotales: 0,
            puntosRestantes: 0,
            nivelPersonajeReferencia: 0,
            classSkillTemporales: [],
        };

        await component.continuarDesdeHabilidades();

        expect(pasoSpy).toHaveBeenCalledWith('plantillas');
    });

    it('returnStep dotes en conjuros cierra sesión y vuelve a clases', async () => {
        spyOn(nuevoPSvc, 'puedeCerrarSesionConjuros').and.returnValue(true);
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        const cerrarSpy = spyOn(nuevoPSvc, 'cerrarSesionConjuros').and.returnValue('dotes');
        const pasoSpy = spyOn(nuevoPSvc, 'actualizarPasoActual');
        spyOn<any>(component, 'sincronizarTabConPaso');

        (nuevoPSvc.EstadoFlujo.conjuros as any) = {
            activa: true,
            indiceEntradaActual: 0,
            returnStep: 'dotes',
            entradas: [],
            avisos: [],
        };

        component.continuarDesdeConjuros();
        await Promise.resolve();
        await Promise.resolve();

        expect(cerrarSpy).toHaveBeenCalled();
        expect(pasoSpy).toHaveBeenCalledWith('clases');
    });

    it('returnStep dotes en conjuros usa destino plantillas cuando quedan elegibles', async () => {
        spyOn(nuevoPSvc, 'puedeCerrarSesionConjuros').and.returnValue(true);
        spyOn<any>(component, 'resolverFlujoPostDotesFinNivel').and.resolveTo(true);
        spyOn<any>(component, 'resolverPasoPostDotesFinNivel').and.returnValue('plantillas');
        const cerrarSpy = spyOn(nuevoPSvc, 'cerrarSesionConjuros').and.returnValue('dotes');
        const pasoSpy = spyOn(nuevoPSvc, 'actualizarPasoActual');
        spyOn<any>(component, 'sincronizarTabConPaso');

        (nuevoPSvc.EstadoFlujo.conjuros as any) = {
            activa: true,
            indiceEntradaActual: 0,
            returnStep: 'dotes',
            entradas: [],
            avisos: [],
        };

        component.continuarDesdeConjuros();
        await Promise.resolve();
        await Promise.resolve();

        expect(cerrarSpy).toHaveBeenCalled();
        expect(pasoSpy).toHaveBeenCalledWith('plantillas');
    });

    it('continuarDesdePlantillas salta ventajas si viene de retorno de fin de nivel', async () => {
        (nuevoPSvc.EstadoFlujo as any).caracteristicasGeneradas = true;
        nuevoPSvc.setRetornoFinNivelPendientePlantillas(true);
        spyOn<any>(component, 'abrirSelectorAumentosCaracteristica').and.resolveTo(true);
        spyOn<any>(component, 'sincronizarTabConPaso');

        await component.continuarDesdePlantillas();

        expect(nuevoPSvc.EstadoFlujo.pasoActual).toBe('clases');
    });

    it('aplicarRestriccionesCampanaADotes bloquea una dote homebrew nueva cuando ya se alcanzó el límite', () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 1,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        component.seleccionarRaza(crearRazaMock(false));
        const candidatos = (component as any).aplicarRestriccionesCampanaADotes([{
            dote: {
                Id: 77,
                Nombre: 'Dote homebrew',
                Beneficio: '',
                Descripcion: '',
                Manual: { Id: 1, Nombre: 'Manual homebrew', Pagina: 1 },
                Tipos: [],
                Oficial: false,
            },
            evaluacion: { estado: 'eligible', razones: [], advertencias: [] },
            repeticionValida: true,
            restringidaPorTipo: false,
            requiereExtra: false,
            extrasDisponibles: [],
        }]);

        expect(candidatos[0].evaluacion.estado).toBe('blocked_failed');
        expect(candidatos[0].evaluacion.razones.some((reason: string) => reason.includes('bloqueada por campaña'))).toBeTrue();
    });

    it('mostrarBotonFinalizarCreacion: con una clase; sin clases, un PNJ, pero no un PJ de una raza sin edades', () => {
        component.Personaje.desgloseClases = [];
        component.Personaje.Raza.Dgs_adicionales.Cantidad = 0;
        expect(component.mostrarBotonFinalizarCreacion).toBeFalse();

        component.Personaje.desgloseClases = [{ Nombre: 'Mago', Nivel: 1 } as any];
        expect(component.mostrarBotonFinalizarCreacion).toBeTrue();
        expect(component.textoFinalizarCreacion).toBe('Finalizar aquí');

        // Un PJ de una raza con 4 DG raciales o más (el centauro) puede terminar sin clases; con 3, no.
        component.Personaje.desgloseClases = [];
        component.Personaje.Raza.Dgs_adicionales.Cantidad = 4;
        expect(component.mostrarBotonFinalizarCreacion).toBeTrue();
        component.Personaje.Raza.Dgs_adicionales.Cantidad = 3;
        expect(component.mostrarBotonFinalizarCreacion).toBeFalse();

        component.Personaje.tipo = 'pnj';
        expect(component.mostrarBotonFinalizarCreacion).toBeTrue();
        expect(component.textoFinalizarCreacion).toBe('Terminar sin clases');
    });

    it('onFinalizarCreacionTemporal abre selector de PG y realiza tirada inicial', async () => {
        component.Personaje.desgloseClases = [{ Nombre: 'Mago', Nivel: 1 } as any];
        const vidaSpy = spyOn(nuevoPSvc, 'calcularVidaFinalAleatoria').and.returnValue({
            total: 18,
            maximo: 18,
            detalle: {
                constitucionAplicada: true,
                modificadorConstitucion: 1,
                tiradasAleatorias: 1,
                dgsRaciales: 0,
                nivelesClase: 1,
                bonoPlanoDotes: 0,
                bonoPorDadoClaseDotes: 0,
                pgsConstitucionDgsPlantillas: 0,
                flags: {
                    dadosGolpe: true,
                    dgsRacialesExtra: false,
                    plantillasDgsAdicionales: false,
                    plantillasAumentoReduccionDgs: false,
                    plantillasActualizacionDgsRazaClase: false,
                    dotesSumaAdicionalDgs: false,
                },
            },
        });

        await component.onFinalizarCreacionTemporal();

        expect(vidaSpy).toHaveBeenCalledTimes(1);
        expect(component.modalSelectorPuntosGolpeAbierto).toBeTrue();
        expect(component.tiradasVidaRestantes).toBe(2);
        expect(component.resultadoVidaActual?.total).toBe(18);
    });

    it('las tiradas de PG las decide la campaña: con 1 (el Manual del jugador) no se puede recalcular; sin límite, 3', async () => {
        component.Personaje.desgloseClases = [{ Nombre: 'Mago', Nivel: 1 } as any];
        spyOn(nuevoPSvc, 'calcularVidaFinalAleatoria').and.returnValue({ total: 4, maximo: 4, detalle: {} as any });

        component.selectedCampaignPolicy = { maxTiradasPuntosGolpe: 1 } as any;
        await component.onFinalizarCreacionTemporal();
        expect(component.tiradasVidaTotales).toBe(1);
        expect(component.tiradasVidaRestantes).toBe(0);

        component.selectedCampaignPolicy = { maxTiradasPuntosGolpe: null } as any;
        await component.onFinalizarCreacionTemporal();
        expect(component.tiradasVidaTotales).toBe(3);
        expect(component.tiradasVidaRestantes).toBe(2);
    });

    it('recalcular PG consume intentos y se bloquea al llegar a cero', () => {
        component.modalSelectorPuntosGolpeAbierto = true;
        component.tiradasVidaRestantes = 2;
        spyOn(nuevoPSvc, 'calcularVidaFinalAleatoria').and.returnValues(
            {
                total: 15,
                maximo: 20,
                detalle: {
                    constitucionAplicada: true,
                    modificadorConstitucion: 0,
                    tiradasAleatorias: 1,
                    dgsRaciales: 0,
                    nivelesClase: 1,
                    bonoPlanoDotes: 0,
                    bonoPorDadoClaseDotes: 0,
                    pgsConstitucionDgsPlantillas: 0,
                    flags: {
                        dadosGolpe: true,
                        dgsRacialesExtra: false,
                        plantillasDgsAdicionales: false,
                        plantillasAumentoReduccionDgs: false,
                        plantillasActualizacionDgsRazaClase: false,
                        dotesSumaAdicionalDgs: false,
                    },
                },
            } as any,
            {
                total: 16,
                maximo: 20,
                detalle: {
                    constitucionAplicada: true,
                    modificadorConstitucion: 0,
                    tiradasAleatorias: 1,
                    dgsRaciales: 0,
                    nivelesClase: 1,
                    bonoPlanoDotes: 0,
                    bonoPorDadoClaseDotes: 0,
                    pgsConstitucionDgsPlantillas: 0,
                    flags: {
                        dadosGolpe: true,
                        dgsRacialesExtra: false,
                        plantillasDgsAdicionales: false,
                        plantillasAumentoReduccionDgs: false,
                        plantillasActualizacionDgsRazaClase: false,
                        dotesSumaAdicionalDgs: false,
                    },
                },
            } as any
        );

        component.onRecalcularPuntosGolpe();
        expect(component.tiradasVidaRestantes).toBe(1);

        component.onRecalcularPuntosGolpe();
        expect(component.tiradasVidaRestantes).toBe(0);

        component.onRecalcularPuntosGolpe();
        expect(component.tiradasVidaRestantes).toBe(0);
    });

    it('Siguiente en PG abre selector de visibilidad y confirmar visibilidad dispara finalizacion completa', async () => {
        component.modalSelectorPuntosGolpeAbierto = true;
        component.resultadoVidaActual = {
            total: 27,
            maximo: 31,
            detalle: {
                constitucionAplicada: true,
                modificadorConstitucion: 2,
                tiradasAleatorias: 1,
                dgsRaciales: 1,
                nivelesClase: 1,
                bonoPlanoDotes: 0,
                bonoPorDadoClaseDotes: 0,
                pgsConstitucionDgsPlantillas: 0,
                flags: {
                    dadosGolpe: true,
                    dgsRacialesExtra: true,
                    plantillasDgsAdicionales: false,
                    plantillasAumentoReduccionDgs: false,
                    plantillasActualizacionDgsRazaClase: false,
                    dotesSumaAdicionalDgs: false,
                },
            },
        };

        component.onSiguientePuntosGolpe();
        expect(component.Personaje.Vida).toBe(27);
        expect(component.modalSelectorPuntosGolpeAbierto).toBeFalse();
        expect(component.modalSelectorVisibilidadAbierto).toBeTrue();

        const emitSpy = spyOn(component.personajeFinalizado, 'emit');
        await component.onConfirmarSelectorVisibilidad(true);
        expect(component.Personaje.visible_otros_usuarios).toBeTrue();
        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).toHaveBeenCalledTimes(1);
        expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledTimes(1);
        expect(emitSpy).toHaveBeenCalledWith(123);
        expect(component.modalSelectorVisibilidadAbierto).toBeFalse();
    });

    describe('la tienda del final de la creación', () => {
        let equipoSvcMock: any;

        beforeEach(() => {
            equipoSvcMock = {
                getCatalogos: jasmine.createSpy('getCatalogos').and.returnValue(of(normalizeEquipoCatalogos(crearEquipoCatalogosApi()))),
                getMuniciones: jasmine.createSpy('getMuniciones').and.returnValue(of([normalizeMunicion(crearMunicionApi())])),
            };
            (component as any).equipoSvc = equipoSvcMock;
            component.catalogoArmas = [normalizeArma(crearArmaApi()), normalizeArma(crearArmaApi({ Id: 99, Nombre: 'Hacha casera', Oficial: false }))];
            component.catalogoArmaduras = [normalizeArmadura(crearArmaduraApi())];
            component.Personaje.desgloseClases = [{ Id: 9, Nombre: 'Guerrero', Nivel: 1 }];
            // La ficha recién guardada, con el NEP que da la API (`nivelEfectivo`).
            personajeSvcMock.getDetallesPersonaje.and.resolveTo(of({ Id: 123, Nombre: 'Aldric', NEP: 1, desgloseClases: [{ Id: 9, Nombre: 'Guerrero', Nivel: 1 }] } as any));
            personajeSvcMock.comprarEquipoPersonaje = jasmine.createSpy('comprarEquipoPersonaje').and.resolveTo({
                idPersonaje: 123, coste: 2, dineroInicial: 60, dinero: 58, costes: [2], costesConjuros: [], oficial: true,
            });
        });

        it('se abre como último paso, con el personaje ya guardado, y aún no abre la ficha', async () => {
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).toHaveBeenCalledTimes(1);
            expect(component.modalSelectorVisibilidadAbierto).toBeFalse();
            expect(component.modalTiendaAbierto).toBeTrue();
            expect(component.tiendaRegla).toEqual(jasmine.objectContaining({ modo: 'dados', dados: '6d4', maximo: 240 }));
            expect(component.tiendaArticulos.map((a) => a.nombre)).toEqual(['Daga', 'Hacha casera', 'Cota de mallas', 'Flechas']);
            expect(emitSpy).not.toHaveBeenCalled();
            expect(fichasDescargaBgSvcMock.descargarFichas).not.toHaveBeenCalled();
        });

        it('comprar guarda el equipo con la API y termina la creación con la ficha ya equipada', async () => {
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            const compra = { dineroInicial: 60, piezas: [{ tipo: 'arma' as const, id: 5, cantidad: 1, equipado: true }] };
            await component.onConfirmarTienda(compra);
            expect(personajeSvcMock.comprarEquipoPersonaje).toHaveBeenCalledWith(123, compra);
            expect(personajeSvcMock.getDetallesPersonaje).toHaveBeenCalledWith(123);
            expect(component.modalTiendaAbierto).toBeFalse();
            expect(emitSpy).toHaveBeenCalledWith(123);
            expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledWith(jasmine.objectContaining({ Id: 123, Nombre: 'Aldric' }), jasmine.anything());
        });

        it('si la API rechaza la compra, enseña el error y la tienda sigue abierta', async () => {
            personajeSvcMock.comprarEquipoPersonaje.and.rejectWith(new Error('El equipo cuesta 300 po y solo hay 60 po.'));
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            await component.onConfirmarTienda({ dineroInicial: 60, piezas: [] });
            expect(component.modalTiendaAbierto).toBeTrue();
            expect(component.tiendaError).toBe('El equipo cuesta 300 po y solo hay 60 po.');
            expect(component.tiendaGuardando).toBeFalse();
            expect(emitSpy).not.toHaveBeenCalled();
        });

        it('terminar sin comprar abre la ficha sin tocar el equipo', async () => {
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            component.onOmitirTienda();
            expect(personajeSvcMock.comprarEquipoPersonaje).not.toHaveBeenCalled();
            expect(component.modalTiendaAbierto).toBeFalse();
            expect(emitSpy).toHaveBeenCalledWith(123);
            expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledTimes(1);
        });

        it('el dinero inicial sale del NEP de la ficha, no de los niveles de clase', async () => {
            personajeSvcMock.getDetallesPersonaje.and.resolveTo(of({ Id: 123, Nombre: 'Aldric', NEP: 2, desgloseClases: [{ Id: 9, Nombre: 'Guerrero', Nivel: 1 }] } as any));
            await component.onConfirmarSelectorVisibilidad(false);
            expect(component.tiendaRegla).toEqual(jasmine.objectContaining({ modo: 'riqueza', maximo: 900, sugerido: 900 }));
        });

        it('un PNJ compra con el valor del equipo de un PNJ de su nivel (Guía del DM, tabla 4-23), no con la riqueza de un PJ', async () => {
            personajeSvcMock.getDetallesPersonaje.and.resolveTo(of({ Id: 123, Nombre: 'Guardia', tipo: 'pnj', NEP: 5, Nivel_personaje: 5,
                desgloseClases: [{ Id: 9, Nombre: 'Guerrero', Nivel: 5 }] } as any));
            await component.onConfirmarSelectorVisibilidad(false);
            expect(component.tiendaRegla).toEqual(jasmine.objectContaining({ modo: 'riqueza', maximo: 4300, sugerido: 4300 }));
        });

        it('sin campaña se ofrece también lo homebrew', async () => {
            await component.onConfirmarSelectorVisibilidad(false);
            expect(component.tiendaSoloOficial).toBeFalse();
            expect(component.tiendaArticulos.some((articulo) => !articulo.oficial)).toBeTrue();
        });

        it('si la campaña no deja comprar homebrew, la API lo dice y se señala la pieza', async () => {
            personajeSvcMock.comprarEquipoPersonaje.and.rejectWith(new ProfileApiError('Esta campaña no deja comprar homebrew: «Hacha casera».', 'homebrew_no_permitido', 400, 'piezas[1]'));
            await component.onConfirmarSelectorVisibilidad(false);
            await component.onConfirmarTienda({ dineroInicial: 60, piezas: [] });
            expect(component.tiendaError).toBe('Esta campaña no deja comprar homebrew: «Hacha casera».');
            expect(component.tiendaPiezaConError).toBe(1);
            expect(component.modalTiendaAbierto).toBeTrue();
        });

        it('el límite de fuentes homebrew no señala ninguna pieza', async () => {
            personajeSvcMock.comprarEquipoPersonaje.and.rejectWith(new ProfileApiError('La compra pasa del límite de fuentes homebrew de la campaña.', 'limite_fuentes_homebrew', 400, 'piezas'));
            await component.onConfirmarSelectorVisibilidad(false);
            await component.onConfirmarTienda({ dineroInicial: 60, piezas: [] });
            expect(component.tiendaError).toBe('La compra pasa del límite de fuentes homebrew de la campaña.');
            expect(component.tiendaPiezaConError).toBeNull();
        });

        it('si no llega la ficha guardada (sin su NEP), termina sin tienda', async () => {
            personajeSvcMock.getDetallesPersonaje.and.rejectWith(new Error('sin red'));
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            expect(component.modalTiendaAbierto).toBeFalse();
            expect(emitSpy).toHaveBeenCalledWith(123);
        });

        it('si no hay catálogos del equipo, termina sin tienda', async () => {
            equipoSvcMock.getCatalogos.and.returnValue(throwError(() => new Error('sin red')));
            const emitSpy = spyOn(component.personajeFinalizado, 'emit');
            await component.onConfirmarSelectorVisibilidad(false);
            expect(component.modalTiendaAbierto).toBeFalse();
            expect(emitSpy).toHaveBeenCalledWith(123);
        });
    });

    it('finalizarPersonajeCompleto pasa progresionLanzador al payload de creación', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        const progresionLanzador = {
            selecciones: [
                {
                    idClaseAplicada: 187,
                    nivelClaseAplicado: 2,
                    indiceAumento: 1,
                    idClaseObjetivo: 186,
                },
            ],
        };
        spyOn(nuevoPSvc, 'getProgresionLanzadorPersistible').and.returnValue(progresionLanzador);

        await component.onConfirmarSelectorVisibilidad(true);

        expect(personajeSvcMock.construirPayloadCreacionDesdePersonaje).toHaveBeenCalledWith(
            component.Personaje,
            jasmine.any(Object),
            null,
            progresionLanzador,
            {}
        );
    });

    it('finalizarPersonajeCompleto bloquea el POST si la campaña sigue siendo incompatible por homebrew', async () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 1;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.seleccionarRaza(crearRazaMock(false));
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: false,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 0,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await (component as any).finalizarPersonajeCompleto();

        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).not.toHaveBeenCalled();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).title ?? ''}`).toContain('La campaña bloquea la finalización');
    });

    it('con homebrew general y límite 0 no cabe ninguna fuente, como en la API (campanas.md, los tres modos)', () => {
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 7;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.seleccionarRaza(crearRazaMock(false));
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: 0,
        };

        const validation = (component as any).getCampaignCreationValidation();

        expect(validation.mode).toBe('forbidden');
        expect(validation.blocksExistingHomebrew).toBeTrue();
    });

    it('finalizarPersonajeCompleto bloquea el POST si compliance exige aceptar normas de creación', async () => {
        userSvcMock.getAccessRestrictionMessage.and.callFake((scope: string) => scope === 'creation'
            ? 'Debes aceptar las normas de creación vigentes antes de continuar.'
            : '');
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await (component as any).finalizarPersonajeCompleto();

        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).not.toHaveBeenCalled();
        expect((swalSpy.calls.mostRecent().args[0] as any).text).toBe('Debes aceptar las normas de creación vigentes antes de continuar.');
    });

    it('finalizarPersonajeCompleto traduce CREATION_POLICY_ACCEPTANCE_REQUIRED cuando el POST responde 403 funcional', async () => {
        personajeSvcMock.crearPersonajeApiDesdeCreacion.and.rejectWith({
            status: 403,
            code: 'CREATION_POLICY_ACCEPTANCE_REQUIRED',
            message: 'Forbidden',
        });
        userSvcMock.getComplianceErrorMessage.and.callFake((error: any, scope: string) => {
            if (scope === 'creation' && `${error?.code ?? ''}` === 'CREATION_POLICY_ACCEPTANCE_REQUIRED')
                return 'Debes aceptar las normas de creación vigentes antes de continuar.';
            return '';
        });
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        await (component as any).finalizarPersonajeCompleto();

        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).toHaveBeenCalledTimes(1);
        expect((swalSpy.calls.mostRecent().args[0] as any).text).toBe('Debes aceptar las normas de creación vigentes antes de continuar.');
    });

    it('finalizarPersonajeCompleto envía overrideReglasCampana solo si el actor es el activeMasterUid de la campaña', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        component.Campanas = [{
            Id: 7,
            Nombre: 'Campaña A',
            CampaignRole: 'master',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 7;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: null,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        (component as any).selectedCampaignActiveMasterUid = 'uid-actor';
        nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado = 11;
        nuevoPSvc.EstadoFlujo.generador.tablasPermitidas = 2;

        await component.onConfirmarSelectorVisibilidad(true);

        expect(personajeSvcMock.construirPayloadCreacionDesdePersonaje).toHaveBeenCalledWith(
            component.Personaje,
            jasmine.any(Object),
            jasmine.objectContaining({
                tiradaMinimaDeclarada: 11,
                tablasDadosUsadas: 2,
                overrideReglasCampana: true,
            }),
            null,
            {}
        );
    });

    describe('la campaña es su id', () => {
        const campana = (id: number, nombre: string): any => ({ Id: id, Nombre: nombre, CampaignRole: 'jugador', Tramas: [] });
        const POLITICA = { permitirHomebrewGeneral: true, permitirVentajasDesventajas: true, permitirIgnorarRestriccionesAlineamiento: true };
        const detalle = (id: number, tipo = 'master') => ({ campaign: { id }, tipo, enlace: { servicio: 'cronica', id: 'x' }, politicaCreacion: { ...POLITICA }, activeMasterUid: null });
        const contexto = () => personajeSvcMock.construirPayloadCreacionDesdePersonaje.calls.mostRecent().args[1];
        const alta = () => personajeSvcMock.crearPersonajeApiDesdeCreacion;
        /** Como si los datos de la cuenta fueran suyos: quien empieza el personaje. */
        const empezadoPor = (uid: string): void => {
            (component as any).auth = { currentUser: { uid } };
            (component as any).uidDeLaCreacion = uid;
        };

        beforeEach(() => personajeSvcMock.construirPayloadCreacionDesdePersonaje.and.callFake(() => ({})));
        beforeEach(() => campanaSvcMock.getCampaignDetail = jasmine.createSpy('getCampaignDetail').and.callFake(async (id: number) => detalle(id)));

        it('con dos que se llaman igual, crea en la elegida', async () => {
            component.Campanas = [campana(7, 'El faro'), campana(8, 'El faro')];
            component.elegirCampana(8);
            await (component as any).finalizarPersonajeCompleto();
            expect(campanaSvcMock.getCampaignDetail.calls.allArgs().every(([id]: [number]) => id === 8)).toBeTrue();
            expect(contexto().idCampana).toBe(8);
        });

        it('un borrador de antes, con solo el nombre: la única que se llama así; con dos, ninguna', () => {
            component.Personaje.Campana = 'El faro';
            (component as any).sincronizarNombreCampanaSeleccionada([campana(7, 'El faro'), campana(9, 'Otra')]);
            expect(component.idCampanaElegida).toBe(7);
            component.Personaje.IdCampana = null;
            component.Personaje.Campana = 'El faro';
            (component as any).sincronizarNombreCampanaSeleccionada([campana(7, 'El faro'), campana(8, 'El faro')]);
            expect(component.idCampanaElegida).toBeNull();
            expect(component.Personaje.Campana).toBe('Sin campaña');
        });

        it('si el máster la renombra, sigue siendo la misma', () => {
            component.Campanas = [campana(7, 'El faro')];
            component.elegirCampana(7);
            (component as any).sincronizarNombreCampanaSeleccionada([campana(7, 'El faro negro'), campana(8, 'El faro')]);
            expect(component.idCampanaElegida).toBe(7);
            expect(component.Personaje.Campana).toBe('El faro negro');
        });

        it('la de un borrador no se suelta porque la lista llegue vacía, solo si ya no está en ella', async () => {
            component.Personaje.IdCampana = 7;
            component.Personaje.Campana = 'El faro';
            await (component as any).cargarCampanas();
            await Promise.resolve();
            expect(component.idCampanaElegida).toBe(7);
            campanaSvcMock.getCampaignDetail.and.rejectWith({ status: 403 });
            await (component as any).cargarCampanas();
            await new Promise((resolver) => setTimeout(resolver));
            expect(component.idCampanaElegida).toBeNull();
            expect(component.campanasLoading).toBeFalse();
        });

        it('en una que dirige otra web pide el permiso antes de guardar, y sin él no guarda', async () => {
            campanaSvcMock.getCampaignDetail.and.callFake(async (id: number) => detalle(id, 'aventura'));
            component.Campanas = [campana(7, 'El faro')];
            component.elegirCampana(7);
            const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
            await (component as any).finalizarPersonajeCompleto();
            expect((pregunta.calls.mostRecent().args[0] as any).title).toBe('Crónica puede apuntar en su ficha');
            expect(alta()).not.toHaveBeenCalled();
            pregunta.and.resolveTo({ isConfirmed: true } as any);
            await (component as any).finalizarPersonajeCompleto();
            expect(alta().calls.mostRecent().args[0].aceptaAventura).toBeTrue();
        });

        describe('con la campaña ya elegida al entrar', () => {
            beforeEach(async () => {
                campanaSvcMock.getCampaignDetail.and.callFake(async (id: number) => detalle(id, 'aventura'));
                component.campanaFija = campana(7, 'El faro');
                component.aceptaAventura = true;
                component.descargaHojas = false;
                empezadoPor('ana');
                await (component as any).cargarCampanas();
            });

            it('no pide la lista ni deja cambiar a PNJ, y guarda en ella con el permiso, sin volver a preguntar', async () => {
                const listar = spyOn(campanaSvcMock, 'getListCampanas').and.callThrough();
                const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
                const guardado = jasmine.createSpy('guardado');
                component.personajeGuardado.subscribe(guardado);
                await (component as any).cargarCampanas();
                expect(listar).not.toHaveBeenCalled();
                expect(component.puedeCambiarTipoPersonaje).toBeFalse();
                expect(component.eligiendoTipoPersonaje).toBeFalse();
                await (component as any).finalizarPersonajeCompleto();
                expect(contexto().idCampana).toBe(7);
                expect(alta().calls.mostRecent().args[0].aceptaAventura).toBeTrue();
                expect(pregunta).not.toHaveBeenCalled();
                expect(guardado).toHaveBeenCalledOnceWith(jasmine.objectContaining({ id: 123, nombre: 'Aldric', enLaCampana: true }));
                expect(fichasDescargaBgSvcMock.descargarFichas).not.toHaveBeenCalled();
            });

            it('si la cuenta ha cambiado, no guarda a nombre de la nueva', async () => {
                (component as any).auth = { currentUser: { uid: 'berto' } };
                await (component as any).finalizarPersonajeCompleto();
                expect(alta()).not.toHaveBeenCalled();
            });

            it('tampoco si cambia mientras se prepara el alta', async () => {
                personajeSvcMock.construirPayloadCreacionDesdePersonaje.and.callFake(() => {
                    (component as any).auth = { currentUser: { uid: 'berto' } };
                    return {};
                });
                await (component as any).finalizarPersonajeCompleto();
                expect(personajeSvcMock.construirPayloadCreacionDesdePersonaje).toHaveBeenCalled();
                expect(alta()).not.toHaveBeenCalled();
            });

            it('lo que falle porque la cuenta ha cambiado no se cuenta: la página se está recargando', async () => {
                const fallo = jasmine.createSpy('guardadoFallido');
                component.guardadoFallido.subscribe(fallo);
                const ventana = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
                alta().and.callFake(() => {
                    (component as any).auth = { currentUser: { uid: 'berto' } };
                    return Promise.reject({ status: 0, code: '' });
                });
                await (component as any).finalizarPersonajeCompleto();
                expect(alta()).toHaveBeenCalledTimes(1);
                expect(fallo).not.toHaveBeenCalled();
                expect(ventana).not.toHaveBeenCalled();
            });

            it('la ficha en creación no se abre sola: taparía el creador', () => {
                spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1600);
                spyOnProperty(window, 'innerHeight', 'get').and.returnValue(900);
                expect((component as any).laFichaSeAbreSola()).toBeFalse();
                component.campanaFija = null;
                expect((component as any).laFichaSeAbreSola()).toBeTrue();
            });

            it('de uno que ya se guardó no queda borrador que ofrecer: se empieza otro', async () => {
                spyOn(nuevoPSvc, 'puedeOfrecerRestauracionBorrador').and.returnValue(true);
                spyOn(nuevoPSvc, 'getResumenBorradorLocal').and.returnValue({ personajeId: 123, nombre: 'Aldric' } as any);
                const descartar = spyOn(nuevoPSvc, 'descartarBorradorLocal');
                const ventana = spyOn(Swal, 'fire');
                expect(await (component as any).resolverRestauracionBorradorSiAplica('ana.campana-7')).toBe('reset');
                expect(descartar).toHaveBeenCalledOnceWith('ana.campana-7');
                expect(ventana).not.toHaveBeenCalled();
            });

            it('su borrador es de quien lo empezó y de esa campaña, también si la cuenta cambia', () => {
                const guardar = spyOn(nuevoPSvc, 'persistirBorradorLocalAhora');
                (component as any).auth = { currentUser: { uid: 'berto' } };
                (component as any).persistirBorradorLocalCritico();
                expect(guardar).toHaveBeenCalledOnceWith('ana.campana-7');
            });

            it('avisa de que hay algo sin guardar, y deja de haberlo al crearlo', async () => {
                const avisos: boolean[] = [];
                component.sinGuardar.subscribe((hay) => avisos.push(hay));
                component.ngDoCheck();
                component.ngDoCheck();
                await (component as any).finalizarPersonajeCompleto();
                component.ngDoCheck();
                expect(avisos).toEqual([true, false]);
            });

            it('sin conexión lo cuenta quien la abrió, y reintentar vuelve a guardar; lo de las reglas se enseña aquí', async () => {
                const fallos: any[] = [];
                component.guardadoFallido.subscribe((fallo) => fallos.push(fallo));
                const ventana = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
                alta().and.rejectWith({ status: 502, code: '' });
                await (component as any).finalizarPersonajeCompleto();
                expect(fallos[0]).toEqual(jasmine.objectContaining({ nombre: 'Aldric', corregible: false }));
                expect(ventana).not.toHaveBeenCalled();

                alta().and.rejectWith({ status: 409, code: 'edad_no_valida', message: 'La edad no vale.' });
                await (component as any).finalizarPersonajeCompleto();
                expect(fallos[1]).toEqual(jasmine.objectContaining({ code: 'edad_no_valida', corregible: true }));
                expect(ventana).toHaveBeenCalledTimes(1);

                alta().and.resolveTo({ idPersonaje: 124 });
                fallos[0].reintentar();
                await new Promise((resolver) => setTimeout(resolver));
                expect(alta()).toHaveBeenCalledTimes(3);
                expect(component.Personaje.Id).toBe(124);
            });

            it('archivada mientras lo creaba: se puede guardar sin campaña', async () => {
                const fallos: any[] = [];
                const guardados: any[] = [];
                component.guardadoFallido.subscribe((fallo) => fallos.push(fallo));
                component.personajeGuardado.subscribe((guardado) => guardados.push(guardado));
                alta().and.rejectWith({ status: 409, code: 'campana_archivada' });
                await (component as any).finalizarPersonajeCompleto();
                expect(fallos[0].corregible).toBeFalse();
                alta().and.resolveTo({ idPersonaje: 125 });
                fallos[0].guardarSinCampana();
                await new Promise((resolver) => setTimeout(resolver));
                expect(contexto().idCampana).toBeNull();
                expect(alta().calls.mostRecent().args[0].aceptaAventura).toBeUndefined();
                expect(guardados).toEqual([jasmine.objectContaining({ id: 125, enLaCampana: false })]);
            });
        });
    });

    it('finalizarPersonajeCompleto no envía overrideReglasCampana si no coincide el activeMasterUid', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        component.Campanas = [{
            Id: 7,
            Nombre: 'Campaña A',
            CampaignRole: 'master',
            Tramas: [],
        }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 7;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: null,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        nuevoPSvc.EstadoFlujo.generador.minimoSeleccionado = 9;
        nuevoPSvc.EstadoFlujo.generador.tablasPermitidas = 1;

        await component.onConfirmarSelectorVisibilidad(true);

        expect(personajeSvcMock.construirPayloadCreacionDesdePersonaje).toHaveBeenCalledWith(
            component.Personaje,
            jasmine.any(Object),
            jasmine.objectContaining({
                tiradaMinimaDeclarada: 9,
                tablasDadosUsadas: 1,
                overrideReglasCampana: false,
            }),
            null,
            {}
        );
    });

    it('finalizarPersonajeCompleto envía el método; con una serie fija, sin tirada mínima ni tablas (fase 5, tanda 4)', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        component.Campanas = [{ Id: 7, Nombre: 'Campaña A', CampaignRole: 'jugador', Tramas: [] }];
        component.Personaje.Campana = 'Campaña A';
        component.Personaje.IdCampana = 7;
        component.Personaje.Trama = 'Trama base';
        component.Personaje.Subtrama = 'Subtrama base';
        component.selectedCampaignPolicy = {
            tiradaMinimaCaracteristica: null,
            nepMaximoPersonajeNuevo: null,
            maxTablasDadosCaracteristicas: null,
            permitirHomebrewGeneral: true,
            permitirVentajasDesventajas: true,
            permitirIgnorarRestriccionesAlineamiento: true,
            maxFuentesHomebrewGeneralesPorPersonaje: null,
        };
        (component as any).selectedCampaignPolicyResolved = true;
        (component as any).selectedCampaignActiveMasterUid = 'uid-otro';
        nuevoPSvc.setMetodoGenerador('elite');

        await component.onConfirmarSelectorVisibilidad(true);

        // También en la ficha, para el +1 al VD de élite (API 1.35.0).
        expect(component.Personaje.MetodoCaracteristicas).toBe('elite');
        expect(personajeSvcMock.construirPayloadCreacionDesdePersonaje).toHaveBeenCalledWith(
            component.Personaje,
            jasmine.any(Object),
            jasmine.objectContaining({
                tiradaMinimaDeclarada: null,
                tablasDadosUsadas: null,
                metodoCaracteristicas: 'elite',
            }),
            null,
            {}
        );
    });

    it('cerrar selector visibilidad no altera la preferencia actual', () => {
        component.Personaje.visible_otros_usuarios = false;
        component.modalSelectorVisibilidadAbierto = true;
        component.onCerrarSelectorVisibilidad();
        expect(component.Personaje.visible_otros_usuarios).toBeFalse();
        expect(component.modalSelectorVisibilidadAbierto).toBeFalse();
    });

    it('si falla la finalización tras SQL ok, reintentar no repite POST /personajes/add', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        personajeSvcMock.crearPersonajeApiDesdeCreacion.and.resolveTo({
            message: 'ok',
            idPersonaje: 456,
            ownerUserId: '00000000-0000-0000-0000-000000000009',
        });
        personajeSvcMock.normalizarPersonajeParaPersistenciaFinal.and.callFake((pj: any, id: number) => {
            if (personajeSvcMock.normalizarPersonajeParaPersistenciaFinal.calls.count() === 1)
                throw new Error('normalizacion caida');
            return {
                ...pj,
                Id: id,
            };
        });
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const emitSpy = spyOn(component.personajeFinalizado, 'emit');

        await component.onConfirmarSelectorVisibilidad(true);
        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).toHaveBeenCalledTimes(1);
        expect(component.finalizacionState.sqlOk).toBeTrue();
        expect(emitSpy).not.toHaveBeenCalled();

        await component.onConfirmarSelectorVisibilidad(true);
        expect(personajeSvcMock.crearPersonajeApiDesdeCreacion).toHaveBeenCalledTimes(1);
        expect(emitSpy).toHaveBeenCalledWith(456);
    });

    it('si SQL ok y falla la finalización, persiste el borrador crítico con el id ya asignado', async () => {
        const uid = 'uid-finalizacion-parcial';
        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.PersonajeCreacion.Fuerza = 16;
        borradorSvc.PersonajeCreacion.Destreza = 12;
        borradorSvc.PersonajeCreacion.Constitucion = 14;
        borradorSvc.PersonajeCreacion.Inteligencia = 10;
        borradorSvc.PersonajeCreacion.Sabiduria = 18;
        borradorSvc.PersonajeCreacion.Carisma = 8;
        borradorSvc.PersonajeCreacion.desgloseClases = [{ Nombre: 'Clérigo', Nivel: 5 }];
        borradorSvc.PersonajeCreacion.Clases = 'Clérigo (5)';
        borradorSvc.PersonajeCreacion.Dominios = [{ Nombre: 'Guerra' }, { Nombre: 'Ley' }] as any;
        borradorSvc.PersonajeCreacion.Conjuros = [{ Id: 77, Nombre: 'Bendecir', Escuela: { Id: 2, Nombre: 'Encantamiento' } } as any];
        borradorSvc.PersonajeCreacion.Idiomas = [{ Id: 1, Nombre: 'Común' }] as any;
        borradorSvc.PersonajeCreacion.Habilidades = [{ Id: 1, Nombre: 'Concentración', Rangos: 8 }] as any;
        borradorSvc.PersonajeCreacion.Dotes = [{ Nombre: 'Soltura con un arma' }] as any;
        borradorSvc.actualizarPasoActual('conjuros');

        personajeSvcMock.crearPersonajeApiDesdeCreacion.and.resolveTo({
            message: 'ok',
            idPersonaje: 456,
            ownerUserId: '00000000-0000-0000-0000-000000000009',
        });
        personajeSvcMock.normalizarPersonajeParaPersistenciaFinal.and.callFake(() => {
            throw new Error('normalizacion caida');
        });
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        const componentParcial = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            borradorSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );
        componentParcial.modalSelectorVisibilidadAbierto = true;

        await (componentParcial as any).inicializarComponente();
        await componentParcial.onConfirmarSelectorVisibilidad(true);

        const raw = localStorage.getItem(storageKey);
        expect(raw).not.toBeNull();
        const borrador = JSON.parse(raw as string);
        expect(borrador.personaje.Id).toBe(456);
        expect(borrador.personaje.Clases).toBe('Clérigo (5)');
        expect(borrador.personaje.Conjuros.length).toBe(1);
        expect(borrador.personaje.Dominios.length).toBe(2);

        componentParcial.ngOnDestroy();
        localStorage.removeItem(storageKey);
    });

    it('lanza descarga background con pack completo aunque no haya secundarios', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        component.Personaje.Conjuros = [];
        component.Personaje.Sortilegas = [];
        component.Personaje.Familiares = [];
        component.Personaje.Companeros = [];

        await component.onConfirmarSelectorVisibilidad(true);

        expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledTimes(1);
        expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledWith(jasmine.any(Object), {
            incluirConjuros: true,
            incluirFamiliares: true,
            incluirCompaneros: true,
        });
    });

    it('lanza descarga background tras finalizar cuando hay secundarios', async () => {
        component.modalSelectorVisibilidadAbierto = true;
        component.Personaje.Conjuros = [{ Id: 1, Nombre: 'Luz' } as any];
        component.Personaje.Sortilegas = [];
        component.Personaje.Familiares = [{ Id: 11, Nombre: 'Cuervo' } as any];
        component.Personaje.Companeros = [{ Id: 21, Nombre: 'Lobo' } as any];

        await component.onConfirmarSelectorVisibilidad(true);

        expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledTimes(1);
        expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledWith(jasmine.any(Object), {
            incluirConjuros: true,
            incluirFamiliares: true,
            incluirCompaneros: true,
        });
    });

    it('bloquea cierre del modal de visibilidad cuando hay finalizacion parcial', () => {
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        component.modalSelectorVisibilidadAbierto = true;
        component.finalizacionState = {
            idPersonaje: 123,
            sqlOk: true,
        };

        component.onCerrarSelectorVisibilidad();

        expect(component.modalSelectorVisibilidadAbierto).toBeTrue();
        expect(swalSpy).toHaveBeenCalled();
    });

    it('ventajas y desventajas muestran entradas homebrew sin toggle previo', () => {
        component.catalogoVentajas = [
            crearVentajaMock({ Id: 1, Nombre: 'Oficial', Oficial: true }),
            crearVentajaMock({ Id: 2, Nombre: 'Homebrew', Oficial: false }),
        ];
        component.catalogoDesventajas = [
            crearVentajaMock({ Id: 3, Nombre: 'Desventaja homebrew', Oficial: false }),
        ];

        expect(component.ventajasVisibles.map((item) => item.Nombre)).toEqual(['Oficial', 'Homebrew']);
        expect(component.desventajasVisibles.map((item) => item.Nombre)).toEqual(['Desventaja homebrew']);
    });

    it('recupera oficialidad al quitar todas las ventajas y desventajas', async () => {
        const ventaja = crearVentajaMock({ Id: 12, Nombre: 'Uso real del sistema' });
        nuevoPSvc.setCatalogosVentajas([ventaja], []);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

        component.recalcularOficialidad();
        expect(component.Personaje.Oficial).toBeTrue();

        await component.toggleVentajaSeleccion(ventaja);
        expect(swalSpy).toHaveBeenCalledTimes(1);
        expect(component.Personaje.Oficial).toBeFalse();

        // Quitarla no pregunta.
        await component.toggleVentajaSeleccion(ventaja);
        expect(swalSpy).toHaveBeenCalledTimes(1);
        expect(component.Personaje.Oficial).toBeTrue();
    });

    it('la primera ventaja pregunta antes de elegirse: al cancelar no se elige; con la ficha ya homebrew no se pregunta', async () => {
        const ventaja = crearVentajaMock({ Id: 12, Nombre: 'Uso real del sistema' });
        const otra = crearVentajaMock({ Id: 13, Nombre: 'Otra ventaja' });
        nuevoPSvc.setCatalogosVentajas([ventaja, otra], []);
        const swalSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

        expect(await component.toggleVentajaSeleccion(ventaja)).toBeFalse();
        expect(component.isVentajaSeleccionada(12)).toBeFalse();
        expect(component.Personaje.Oficial).toBeTrue();
        expect(`${(swalSpy.calls.mostRecent().args[0] as any).html}`).toContain('Ventajas y desventajas (homebrew)');

        swalSpy.and.resolveTo({ isConfirmed: true } as any);
        await component.toggleVentajaSeleccion(ventaja);
        expect(component.isVentajaSeleccionada(12)).toBeTrue();
        swalSpy.calls.reset();
        await component.toggleVentajaSeleccion(otra);
        expect(swalSpy).not.toHaveBeenCalled();
        expect(component.isVentajaSeleccionada(13)).toBeTrue();
    });

    it('limita edad, peso y altura al maximo de cifras permitido', () => {
        component.onEdadChange('12345');
        component.onPesoChange('70.55');
        component.onAlturaChange('12.34');

        expect(component.Personaje.Edad).toBe(1234);
        expect(component.Personaje.Peso).toBe(70.5);
        expect(component.Personaje.Altura).toBe(12.3);
    });

    it('persistencia de modal: si vuelves al componente, mantiene estado del servicio', () => {
        nuevoPSvc.abrirModalCaracteristicas();
        nuevoPSvc.actualizarPasoActual('basicos');

        const componentReabierto = new NuevoPersonajeComponent(
            { currentUser: null } as any,
            nuevoPSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );
        componentReabierto.ngOnInit();

        expect(componentReabierto.modalCaracteristicasAbierto).toBeTrue();
        expect(componentReabierto.selectedInternalTabIndex).toBe(1);
    });

    it('muestra prompt y restaura borrador local al continuar', async () => {
        const uid = 'uid-borrador-component';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.actualizarPasoActual('basicos');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const fireSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restoredSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restoredSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentRestaurado as any).inicializarComponente();

        expect(fireSpy).toHaveBeenCalled();
        expect(componentRestaurado.Personaje.Nombre).toBe('Aldric');
        expect(componentRestaurado.selectedInternalTabIndex).toBe(1);

        componentRestaurado.ngOnDestroy();
        localStorage.removeItem(`fichas35.nuevoPersonaje.draft.v1.${uid}`);
    });

    it('reabre la preview flotante al restaurar un draft avanzado en desktop', async () => {
        const uid = 'uid-borrador-preview-desktop';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.actualizarPasoActual('habilidades');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'habilidades';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1600);
        spyOnProperty(window, 'innerHeight', 'get').and.returnValue(900);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restauradoSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restauradoSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentRestaurado as any).inicializarComponente();

        expect(componentRestaurado.selectedInternalTabIndex).toBe(5);
        expect(componentRestaurado.ventanaDetalleAbierta).toBeTrue();

        componentRestaurado.ngOnDestroy();
        localStorage.removeItem(storageKey);
    });

    it('restaura dotes automáticas de plantilla al reabrir un borrador avanzado', async () => {
        const uid = 'uid-borrador-plantilla-dotes';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.aplicarCaracteristicasGeneradas({
            Fuerza: 14,
            Destreza: 15,
            Constitucion: 13,
            Inteligencia: 12,
            Sabiduria: 10,
            Carisma: 8,
        });
        borradorSvc.agregarPlantillaSeleccion(crearPlantillaMock({
            Id: 821,
            Nombre: 'Licántropo (lince) [nacido]',
            Dotes: [{
                Dote: {
                    Id: 621,
                    Nombre: 'Alerta',
                    Descripcion: '',
                    Beneficio: '',
                    Manual: { Id: 1, Nombre: 'Manual base', Pagina: 1 },
                    Modificadores: {},
                },
                Contexto: {
                    Entidad: 'plantilla',
                    Id_plantilla: 821,
                    Id_extra: 0,
                    Extra: 'No aplica',
                },
            }] as any,
        }));
        borradorSvc.actualizarPasoActual('habilidades');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1600);
        spyOnProperty(window, 'innerHeight', 'get').and.returnValue(900);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restauradoSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restauradoSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentRestaurado as any).inicializarComponente();

        expect(componentRestaurado.Personaje.Dotes.some((dote) =>
            dote.Nombre === 'Alerta' && dote.Origen === 'Licántropo (lince) [nacido]'
        )).toBeTrue();
        expect(componentRestaurado.Personaje.DotesContextuales.some((dote) =>
            dote.Dote?.Id === 621 && (dote.Contexto as any)?.Origen === 'Licántropo (lince) [nacido]'
        )).toBeTrue();

        componentRestaurado.ngOnDestroy();
        localStorage.removeItem(storageKey);
    });

    it('no reabre la preview flotante al restaurar un draft avanzado fuera de desktop', async () => {
        const uid = 'uid-borrador-preview-mobile';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.actualizarPasoActual('habilidades');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'habilidades';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        spyOnProperty(window, 'innerWidth', 'get').and.returnValue(1024);
        spyOnProperty(window, 'innerHeight', 'get').and.returnValue(800);
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restauradoSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restauradoSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentRestaurado as any).inicializarComponente();

        expect(componentRestaurado.selectedInternalTabIndex).toBe(5);
        expect(componentRestaurado.ventanaDetalleAbierta).toBeFalse();

        componentRestaurado.ngOnDestroy();
        localStorage.removeItem(storageKey);
    });

    it('abre el personaje ya persistido si el borrador local ya tenía id válido en backend', async () => {
        const uid = 'uid-borrador-persistido';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Id = 456;
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.actualizarPasoActual('conjuros');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        personajeSvcMock.getDetallesPersonaje.and.resolveTo(of({ Id: 456, Nombre: 'Aldric' } as any));
        const fireSpy = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restauradoSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restauradoSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );
        const emitSpy = spyOn(componentRestaurado.personajeFinalizado, 'emit');

        await (componentRestaurado as any).inicializarComponente();

        expect(fireSpy).toHaveBeenCalled();
        expect(personajeSvcMock.getDetallesPersonaje).toHaveBeenCalledWith(456);
        expect(emitSpy).toHaveBeenCalledWith(456);
        expect(localStorage.getItem(storageKey)).toBeNull();

        componentRestaurado.ngOnDestroy();
    });

    it('permite empezar de cero y limpia el borrador local', async () => {
        const uid = 'uid-borrador-reset';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false, isDenied: true } as any);
        const limpioSvc = new NuevoPersonajeService();
        const componentLimpio = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            limpioSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentLimpio as any).inicializarComponente();

        expect(componentLimpio.razaSeleccionada).toBeNull();
        expect(componentLimpio.selectedInternalTabIndex).toBe(0);
        expect(localStorage.getItem(`fichas35.nuevoPersonaje.draft.v1.${uid}`)).toBeNull();

        componentLimpio.ngOnDestroy();
    });

    it('restaurar borrador sin ventajas reales limpia un Oficial stale', async () => {
        const uid = 'uid-borrador-ventajas-stale';
        const borradorSvc = new NuevoPersonajeService();
        borradorSvc.seleccionarRaza(crearRazaMock());
        borradorSvc.PersonajeCreacion.Nombre = 'Aldric';
        borradorSvc.PersonajeCreacion.Oficial = false;
        borradorSvc.actualizarPasoActual('ventajas');
        borradorSvc.activarPersistenciaBorradorLocal(uid);
        borradorSvc.persistirBorradorLocalAhora();
        borradorSvc.desactivarPersistenciaBorradorLocal();

        const storageKey = `fichas35.nuevoPersonaje.draft.v1.${uid}`;
        const raw = localStorage.getItem(storageKey) as string;
        const borrador = JSON.parse(raw);
        borrador.estadoFlujoPersistible.pasoActual = 'ventajas';
        borrador.estadoFlujoPersistible.caracteristicasGeneradas = true;
        localStorage.setItem(storageKey, JSON.stringify(borrador));

        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
        const restauradoSvc = new NuevoPersonajeService();
        const componentRestaurado = new NuevoPersonajeComponent(
            { currentUser: { uid, displayName: 'Aldric', email: 'aldric@test.com' } } as any,
            restauradoSvc,
            campanaSvcMock,
            alineamientoSvcMock,
            claseSvcMock,
            conjuroSvcMock,
            escuelaSvcMock,
            disciplinaSvcMock,
            razaSvcMock,
            plantillaSvcMock,
            ventajaSvcMock,
            habilidadSvcMock,
            idiomaSvcMock,
            doteSvcMock,
            enemigoPredilectoSvcMock,
            armaSvcMock,
            armaduraSvcMock,
            grupoArmaSvcMock,
            grupoArmaduraSvcMock,
            dominioSvcMock,
            regionSvcMock,
            deidadSvcMock,
            tipoCriaturaSvcMock,
            monstruoSvcMock,
            especialSvcMock,
            personajeSvcMock,
            fichasDescargaBgSvcMock,
            userSvcMock,
            userProfileNavigationSvcMock,
        );

        await (componentRestaurado as any).inicializarComponente();

        expect(componentRestaurado.flujo.pasoActual).toBe('ventajas');
        expect(componentRestaurado.flujoVentajas.seleccionVentajas.length).toBe(0);
        expect(componentRestaurado.flujoVentajas.seleccionDesventajas.length).toBe(0);
        expect(componentRestaurado.Personaje.Oficial).toBeTrue();

        componentRestaurado.ngOnDestroy();
        localStorage.removeItem(storageKey);
    });

    it('mantiene el personaje no oficial si existe una ventaja real seleccionada', () => {
        component.flujoVentajas.seleccionVentajas.push({ id: 22, idioma: null });

        component.recalcularOficialidad();

        expect(component.Personaje.Oficial).toBeFalse();
    });

    describe('dragones jugables: qué se crea y la edad de la raza (lienzo, tableros 0 a 2)', () => {
        const razaPorEdades = () => normalizeRazaApi(razaPorEdadesApi());
        const esperar = () => new Promise((resolve) => setTimeout(resolve));

        beforeEach(() => {
            razaSvcMock.getRazaEnPasoEdad = jasmine.createSpy('getRazaEnPasoEdad')
                .and.callFake(async (_id: number, idPaso: number) => normalizeRazaApi(razaPorEdadesEnPasoApi(idPaso)));
            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            component.selectedInternalTabIndex = 0;
        });

        it('lo primero es elegir personaje jugador o PNJ; el título lo dice y se puede cambiar hasta elegir la raza', () => {
            expect(component.eligiendoTipoPersonaje).toBeTrue();
            expect(component.tituloCreacion).toBe('Nuevo personaje');

            component.elegirTipoPersonaje('pnj');
            expect(component.eligiendoTipoPersonaje).toBeFalse();
            expect(component.tituloCreacion).toBe('Nuevo PNJ');
            expect(component.puedeCambiarTipoPersonaje).toBeTrue();
            component.cambiarTipoPersonaje();
            expect(component.tituloCreacion).toBe('Nuevo personaje jugador');

            component.seleccionarRaza(crearRazaMock());
            expect(component.puedeCambiarTipoPersonaje).toBeFalse();
        });

        it('una raza solo de PNJ no la elige un PJ (el pie dice por qué); un PNJ, sí (fase 5, tanda 3a)', () => {
            const saga: Raza = { ...crearRazaMock(), Nombre: 'Saga marina', Solo_pnj: true, Monstruo: { Id: 4299, Nombre: 'Saga marina' } };
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(saga);
            expect(component.razaParaElegir).toBeNull();
            expect(component.notaPieRaza.aviso).toBeTrue();
            expect(component.notaPieRaza.texto).toContain('raza de PNJ');

            // El PNJ, de quien dirige alguna campaña (tanda 3b).
            component.Campanas = [{ Id: 6, Nombre: 'Mía', CampaignRole: 'master', Tramas: [] } as unknown as Campana];
            component.cambiarTipoPersonaje();
            expect(component.razaParaElegir).toBe(saga);
            expect(component.notaPieRaza.aviso).toBeFalse();
        });

        describe('el PNJ de una raza solo de PNJ, solo en una campaña que dirija (fase 5, tanda 3b)', () => {
            const saga = (): Raza => ({ ...crearRazaMock(), Nombre: 'Saga marina', Solo_pnj: true, Monstruo: { Id: 4299, Nombre: 'Saga marina' } });
            const mia = { Id: 6, Nombre: 'Mía', CampaignRole: 'master', Tramas: [] } as unknown as Campana;
            const ajena = { Id: 5, Nombre: 'Ajena', CampaignRole: 'jugador', Tramas: [] } as unknown as Campana;

            it('sin dirigir ninguna campaña no la elige (el pie dice por qué) y el listado la esconde', () => {
                component.campanasLoading = false;
                component.Campanas = [ajena];
                component.elegirTipoPersonaje('pnj');
                expect(component.ocultarRazasSoloPnj).toBeTrue();
                component.mirarRaza(saga());
                expect(component.razaParaElegir).toBeNull();
                expect(component.notaPieRaza.aviso).toBeTrue();
                expect(component.notaPieRaza.texto).toContain('No diriges ninguna');
            });

            it('mientras se cargan las campañas no la bloquea (lo mira Básicos)', () => {
                component.campanasLoading = true;
                component.Campanas = [];
                component.elegirTipoPersonaje('pnj');
                expect(component.dirigeAlgunaCampana).toBeNull();
                expect(component.ocultarRazasSoloPnj).toBeFalse();
                const raza = saga();
                component.mirarRaza(raza);
                expect(component.razaParaElegir).toBe(raza);
            });

            it('con una sola campaña que dirige, la pone; «Sin campaña» no deja seguir', async () => {
                component.campanasLoading = false;
                component.Campanas = [ajena, mia];
                component.elegirTipoPersonaje('pnj');
                expect(component.ocultarRazasSoloPnj).toBeFalse();
                component.mirarRaza(saga());
                await component.elegirRazaMirada();
                expect(component.Personaje.Campana).toBe('Mía');
                expect(component.motivoRazaSoloPnjCampana).toBeNull();

                component.elegirCampana(null);
                expect(component.motivoRazaSoloPnjCampana).toContain('Elige una campaña que dirijas');
                expect(component.puedeContinuarBasicos).toBeFalse();
            });

            it('una raza cualquiera no pide campaña', () => {
                component.elegirTipoPersonaje('pnj');
                component.seleccionarRaza(crearRazaMock());
                component.Personaje.Campana = 'Sin campaña';
                expect(component.motivoRazaSoloPnjCampana).toBeNull();
            });

            it('«Crear PNJ con clases» del monstruo: elige PNJ y su raza', async () => {
                const raza = saga();
                razaSvcMock.getRaza = jasmine.createSpy('getRaza').and.callFake(async () => of(raza));
                component.campanasLoading = false;
                component.Campanas = [mia];
                nuevoPSvc.pedirInicioPnjDeRaza({ idRaza: 500, nombre: 'Saga marina' });
                // Lo atiende al abrirse (aquí sin `ngOnInit`) y, ya abierta, con `iniciosPedidos$`.
                await (component as any).atenderInicioPedido();

                expect(razaSvcMock.getRaza).toHaveBeenCalledWith(500);
                expect(component.esPnjCreacion).toBeTrue();
                expect(component.Personaje.Raza.Nombre).toBe('Saga marina');
                expect(component.Personaje.Campana).toBe('Mía');
                expect(nuevoPSvc.hayInicioPedido).toBeFalse();
            });
        });

        it('mirar una raza por edades pide la raza a esa edad y el botón dice la edad', async () => {
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();

            expect(razaSvcMock.getRazaEnPasoEdad).toHaveBeenCalledWith(709, 11);
            expect(component.razaVistaPrevia?.Dgs_adicionales.Cantidad).toBe(7);
            expect(component.textoElegirRaza).toBe('Elegir Dragón rojo (cría) y continuar');
            expect(component.razaParaElegir?.Paso_edad?.Id).toBe(11);
            expect(component.opcionesEdadMirada.map((c) => c.bloqueada)).toEqual([false, false, false, true]);
            expect(component.notaPieRaza.texto).toBe('Las edades sin ajuste de nivel solo se eligen creando un PNJ.');

            await component.mirarPasoEdad(component.opcionesEdadMirada[2].pasos[1].paso);
            expect(component.textoElegirRaza).toBe('Elegir Dragón rojo (joven) y continuar');
            expect(component.razaVistaPrevia?.Ajuste_nivel).toBe(6);
        });

        it('un PNJ elige cualquier edad; al volver a PJ, una edad sin ajuste pasa a la primera que sí', async () => {
            component.elegirTipoPersonaje('pnj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            expect(component.opcionesEdadMirada.every((c) => !c.bloqueada)).toBeTrue();
            await component.mirarPasoEdad(component.opcionesEdadMirada[3].pasos[0].paso);
            expect(component.razaParaElegir?.Paso_edad?.Id).toBe(15);
            expect(component.notaPieRaza.texto).toContain('Creando un PNJ');

            component.cambiarTipoPersonaje();
            await esperar();
            expect(component.pasoEdadMiradoId).toBe(11);
            expect(razaSvcMock.getRazaEnPasoEdad).toHaveBeenCalledWith(709, 11);
        });

        it('sin la raza a esa edad (error de la API) no se puede elegir y el pie dice por qué', async () => {
            razaSvcMock.getRazaEnPasoEdad.and.rejectWith(new ProfileApiError('Esa edad no es de esta raza.', 'paso_edad_no_valido', 404, 'idPasoEdad'));
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            expect(component.razaParaElegir).toBeNull();
            expect(component.notaPieRaza).toEqual({ texto: 'Esa edad no es de esta raza.', aviso: true });
        });

        it('elegirla guarda el paso; en Básicos la edad se limita a los años de ese paso', async () => {
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            await component.mirarPasoEdad(component.opcionesEdadMirada[2].pasos[0].paso);
            component.elegirRazaMirada();

            expect(component.Personaje.IdPasoEdad).toBe(13);
            expect(component.Personaje.Edad).toBe(16);
            expect(component.lineaCabeceraCreacion).toContain('Dragón rojo (joven)');
            expect(component.edadRangosHint).toBe('Joven: de 16 a 19 años');
            expect(component.motivoEdadFueraDeCategoria).toBeNull();
            component.Personaje.Edad = 30;
            expect(component.motivoEdadFueraDeCategoria).toBe('La edad tiene que estar de 16 a 19 años (joven).');
            expect(component.motivosBloqueoBasicos).toContain('La edad tiene que estar de 16 a 19 años (joven).');
        });

        it('una mutada sobre una base por edades: tras la base se elige su edad, a esa edad, y se guarda el paso de la base', async () => {
            // El nacido del Infierno sobre un dragón (`GET /razas/{id}/sobre/{idBase}?idPasoEdad=`; bugs.md, 2026-11-12).
            const dragon = razaPorEdades();
            const nacido = { ...crearRazaMock(), Id: 99, Nombre: 'Nacido del Infierno', Mutada: true } as any;
            const combinada = (idPaso: number | null) => ({
                ...(idPaso ? normalizeRazaApi(razaPorEdadesEnPasoApi(idPaso)) : dragon),
                Id: 99, Nombre: 'Nacido del Infierno', Mutada: true,
            } as any);
            razaSvcMock.getRazaSobreBase.and.callFake(async (_id: number, _base: number, idPaso: number | null = null) => combinada(idPaso));
            component.razasCatalogo = [dragon, nacido];
            component.elegirTipoPersonaje('pj');

            await component.seleccionarRaza(nacido);
            expect(component.modalSelectorRazaBaseAbierto).toBeTrue();
            await component.onConfirmarRazaBase(dragon);
            await esperar();

            // No se aplica todavía: se mira la combinada, con las edades de la base, a su primera edad jugable.
            expect(nuevoPSvc.PersonajeCreacion.Raza?.Id).not.toBe(99);
            expect(component.baseDeLaRazaMirada?.Id).toBe(709);
            expect(component.razaMirada?.Nombre).toBe('Nacido del Infierno');
            expect(razaSvcMock.getRazaSobreBase).toHaveBeenCalledWith(99, 709, 11);
            expect(razaSvcMock.getRazaEnPasoEdad).not.toHaveBeenCalled();
            expect(component.notaPieRaza.texto).toContain('Sobre Dragón rojo: elige la edad de la raza base');
            await component.mirarPasoEdad(component.opcionesEdadMirada[2].pasos[0].paso);
            expect(razaSvcMock.getRazaSobreBase).toHaveBeenCalledWith(99, 709, 13);
            expect(component.textoElegirRaza).toBe('Elegir Nacido del Infierno (joven) y continuar');

            await component.elegirRazaMirada();
            expect(component.Personaje.IdPasoEdad).toBe(13);
            expect(component.Personaje.RazaBase?.Id).toBe(709);
            expect(component.Personaje.Raza.Nombre).toBe('Nacido del Infierno');

            // Mirar otra raza del listado olvida la base.
            component.mirarRaza(crearRazaMock());
            expect(component.baseDeLaRazaMirada).toBeNull();
        });

        it('un PNJ en una campaña solo lo crea su máster: las demás campañas salen desactivadas', () => {
            component.elegirTipoPersonaje('pnj');
            component.seleccionarRaza(crearRazaMock());
            const ajena = { Id: 5, Nombre: 'Ajena', CampaignRole: 'jugador', Tramas: [] } as Campana;
            const mia = { Id: 6, Nombre: 'Mía', CampaignRole: 'master', Tramas: [] } as Campana;
            component.Campanas = [ajena, mia];

            expect(component.campanaSoloDelMaster(ajena)).toBeTrue();
            expect(component.campanaSoloDelMaster(mia)).toBeFalse();
            component.Personaje.Campana = 'Ajena';
            component.Personaje.IdCampana = 5;
            expect(component.motivoPnjCampana).toContain('solo su máster puede crear PNJ');
            component.Personaje.Campana = 'Mía';
            component.Personaje.IdCampana = 6;
            expect(component.motivoPnjCampana).toBeNull();
        });

        it('un PNJ puede terminar sin clases, también sin DG raciales (todo a 0), y la nota del pie lo explica', () => {
            component.elegirTipoPersonaje('pnj');
            const humano = crearRazaMock();
            humano.Dgs_adicionales.Cantidad = 0;
            component.seleccionarRaza(humano);
            component.Personaje.desgloseClases = [];

            expect(component.puedeTerminarSinClases).toBeTrue();
            expect(component.mostrarTerminarEnClases).toBeTrue();
            expect(component.textoFinalizarCreacion).toBe('Terminar sin clases');
            expect(component.notaPasoClases).toContain('su raza no tiene DG raciales');
            expect(component.avisoPasoClases).toBeFalse();
        });

        it('un PJ de una raza por edades con DG a su edad puede terminar sin clases; un PJ de otra raza, no, con el motivo', async () => {
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            await component.mirarPasoEdad(component.opcionesEdadMirada[2].pasos[0].paso);
            component.elegirRazaMirada();
            component.Personaje.desgloseClases = [];

            expect(component.puedeTerminarSinClases).toBeTrue();
            expect(component.notaPasoClases).toContain('sale solo de sus 13 DG raciales');

            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            component.elegirTipoPersonaje('pj');
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.desgloseClases = [];
            expect(component.puedeTerminarSinClases).toBeFalse();
            expect(component.mostrarBotonFinalizarCreacion).toBeFalse();
            // El botón sale desactivado y el motivo, en tono de aviso, en la nota del pie.
            expect(component.mostrarTerminarEnClases).toBeTrue();
            expect(component.notaPasoClases).toContain('Un PJ necesita al menos un nivel de clase');
            expect(component.avisoPasoClases).toBeTrue();
        });

        it('terminar sin clases pide los idiomas adicionales y abre la sesión del lanzamiento racial; al cerrarla, los PG', async () => {
            component.elegirTipoPersonaje('pnj');
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.desgloseClases = [];
            nuevoPSvc.actualizarPasoActual('clases');
            let pendiente = true;
            let activa = false;
            spyOn(nuevoPSvc, 'getIdiomasPendientesSinClases').and.returnValues({ cantidad: 2, motivo: '' }, { cantidad: 0, motivo: '' });
            const marcar = spyOn(nuevoPSvc, 'marcarIdiomasInicialesConcedidos').and.callThrough();
            const idiomas = spyOn(component, 'abrirSelectorIdiomasIniciales').and.resolveTo(true);
            spyOn(nuevoPSvc, 'hayLanzamientoRacialPendiente').and.callFake(() => pendiente);
            const iniciar = spyOn(nuevoPSvc, 'iniciarSesionLanzamientoRacial').and.callFake(() => {
                pendiente = false;
                activa = true;
                return [];
            });
            spyOn(nuevoPSvc, 'getConjurosSesionActual').and.callFake(() => ({
                activa,
                indiceEntradaActual: 0,
                returnStep: 'clases',
                entradas: activa ? [{ claseObjetivo: { id: 9, nombre: 'Hechicero' } } as any] : [],
                avisos: [],
            }));
            spyOn(nuevoPSvc, 'puedeCerrarSesionConjuros').and.returnValue(true);
            spyOn(nuevoPSvc, 'cerrarSesionConjuros').and.callFake(() => {
                activa = false;
                return 'clases';
            });
            spyOn(nuevoPSvc, 'calcularVidaFinalAleatoria').and.returnValue({ total: 0, maximo: 0, detalle: {} as any });

            await component.onFinalizarCreacionTemporal();

            expect(idiomas).toHaveBeenCalledOnceWith(2);
            expect(marcar).toHaveBeenCalledTimes(1);
            expect(iniciar).toHaveBeenCalledOnceWith('clases');
            expect(component.flujo.pasoActual).toBe('conjuros');
            expect(component.modalSelectorPuntosGolpeAbierto).toBeFalse();

            component.continuarDesdeConjuros();
            await esperar();

            expect(component.flujo.pasoActual).toBe('clases');
            expect(iniciar).toHaveBeenCalledTimes(1);
            expect(idiomas).toHaveBeenCalledTimes(1);
            expect(component.modalSelectorPuntosGolpeAbierto).toBeTrue();
        });

        it('el máster puede elegir para un PJ una edad sin ajuste igualmente: homebrew y solo en una campaña que dirija', async () => {
            const ajena = { Id: 5, Nombre: 'Ajena', CampaignRole: 'jugador', Tramas: [] } as Campana;
            const mia = { Id: 6, Nombre: 'Mía', CampaignRole: 'master', Tramas: [] } as Campana;
            component.Campanas = [ajena, mia];
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            expect(component.puedeElegirEdadSinAjusteIgualmente).toBeTrue();

            await component.mirarPasoEdad(component.opcionesEdadMirada[3].pasos[0].paso);
            expect(component.razaParaElegir).toBeNull();
            expect(component.razaParaElegirIgualmente?.Paso_edad?.Id).toBe(15);
            expect(component.textoElegirRazaIgualmente).toBe('Elegir Dragón rojo (juvenil) igualmente');
            expect(component.notaPieRaza.aviso).toBeTrue();
            expect(component.notaPieRaza.texto).toContain('Como máster puedes elegirla igualmente');

            const swal = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
            await component.elegirRazaMiradaIgualmente();
            const opciones = swal.calls.mostRecent().args[0] as any;
            expect(opciones.html).toContain('El manual no da ajuste de nivel a esta edad; solo como PNJ.');
            expect(opciones.html).toContain('Homebrew');

            expect(component.Personaje.IdPasoEdad).toBe(15);
            expect(component.pjEnEdadSinAjuste).toBeTrue();
            expect(component.Personaje.Oficial).toBeFalse();
            expect(component.motivoEdadSinAjusteCampana).toContain('Elige una campaña que dirijas.');
            expect(component.motivosBloqueoBasicos.some((m) => m.includes('Elige una campaña que dirijas.'))).toBeTrue();
            expect(component.campanaSoloDelMaster(ajena)).toBeTrue();
            expect(component.campanaSoloDelMaster(mia)).toBeFalse();
            expect(component.textoCampanaSoloDelMaster).toBe(' · solo su máster se salta la edad');
            component.Personaje.Campana = 'Mía';
            component.Personaje.IdCampana = 6;
            expect(component.motivoEdadSinAjusteCampana).toBeNull();
        });

        it('quien no dirige ninguna campaña no puede elegir para un PJ una edad sin ajuste', async () => {
            component.Campanas = [{ Id: 5, Nombre: 'Ajena', CampaignRole: 'jugador', Tramas: [] } as Campana];
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(razaPorEdades());
            await esperar();
            await component.mirarPasoEdad(component.opcionesEdadMirada[3].pasos[0].paso);

            expect(component.puedeElegirEdadSinAjusteIgualmente).toBeFalse();
            expect(component.razaParaElegirIgualmente).toBeNull();
            expect(component.notaPieRaza).toEqual({ texto: 'El manual no da ajuste de nivel a esta edad; solo como PNJ.', aviso: true });
        });

        it('el `pj_sin_clase` de la API se enseña con su texto', async () => {
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.Nombre = 'Aldric';
            component.Personaje.desgloseClases = [];
            const texto = 'Un PJ necesita al menos un nivel de clase; sin clases solo puede ser un PNJ, una raza que se juega por edades o una raza con 4 DG raciales o más.';
            personajeSvcMock.crearPersonajeApiDesdeCreacion.and.rejectWith(new ProfileApiError(texto, 'pj_sin_clase', 400, 'colecciones.clases'));
            const swal = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            await component.onConfirmarSelectorVisibilidad(false);

            const opciones = swal.calls.mostRecent().args[0] as any;
            expect(opciones.title).toBe('No se pudo crear el personaje');
            expect(opciones.text).toBe(texto);
        });

        it('los errores de las clases de monstruo del alta se enseñan con su texto y sin hablar de SQL', async () => {
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.Nombre = 'Aldric';
            component.Personaje.desgloseClases = [{ Id: 9, Nombre: 'Guerrero', Nivel: 1 }];
            const swal = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
            const errores: Array<[string, string, string]> = [
                ['clase_requiere_mutacion', '«Engendro vampírico» solo la puede tomar un personaje de la raza «Engendro vampírico».', 'colecciones.clases'],
                ['mutacion_requiere_clase', 'Un personaje de la raza «Engendro vampírico» tiene que tener la clase «Engendro vampírico».', 'personaje.idRaza'],
                ['progresion_obligatoria_incompleta', 'Hay que terminar «Engendro vampírico» (8 niveles) antes de tomar otra clase.', 'colecciones.clases'],
                ['clase_de_monstruo_no_permitida', 'La campaña no permite personajes de una clase de monstruo.', 'personaje.idRaza'],
            ];
            for (const [code, texto, field] of errores) {
                personajeSvcMock.crearPersonajeApiDesdeCreacion.and.rejectWith(new ProfileApiError(texto, code, 400, field));
                await component.onConfirmarSelectorVisibilidad(false);
                const opciones = swal.calls.mostRecent().args[0] as any;
                expect(opciones.title).withContext(code).toBe('No se pudo crear el personaje');
                expect(opciones.text).withContext(code).toBe(texto);
            }
        });

        it('el error del contrato al guardar se enseña con su texto y sin hablar de SQL', async () => {
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.Nombre = 'Aldric';
            component.Personaje.desgloseClases = [{ Id: 9, Nombre: 'Guerrero', Nivel: 1 }];
            personajeSvcMock.crearPersonajeApiDesdeCreacion.and.rejectWith(
                new ProfileApiError('El manual no da ajuste de nivel a esta edad; solo como PNJ.', 'paso_edad_no_jugable', 400, 'personaje.idPasoEdad'));
            const swal = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

            await component.onConfirmarSelectorVisibilidad(false);

            const opciones = swal.calls.mostRecent().args[0] as any;
            expect(opciones.title).toBe('No se pudo crear el personaje');
            expect(opciones.text).toBe('El manual no da ajuste de nivel a esta edad; solo como PNJ.');
        });

        it('si la API no acepta una mascota al guardar, se vuelve a elegir con su motivo (tanda 8t)', async () => {
            component.seleccionarRaza(crearRazaMock());
            component.Personaje.Nombre = 'Aldric';
            component.Personaje.desgloseClases = [{ Id: 9, Nombre: 'Druida', Nivel: 1 }];
            const volver = spyOn<any>(component, 'volverAElegirMascota').and.resolveTo(false);
            const swal = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
            const casos: Array<[string, string]> = [['companero_no_disponible', 'companero'], ['familiar_no_cuadra', 'familiar'], ['montura_no_cuadra', 'montura']];
            for (const [code, tipo] of casos) {
                personajeSvcMock.crearPersonajeApiDesdeCreacion.and.rejectWith(new ProfileApiError(`No cuadra (${tipo}).`, code, 400));
                await component.onConfirmarSelectorVisibilidad(false);
                expect(volver.calls.mostRecent().args).withContext(code).toEqual([tipo, `No cuadra (${tipo}).`]);
            }
            expect(swal).not.toHaveBeenCalled();
        });
    });
    describe('el avance por DG de un PNJ (fase 5, tanda 5b)', () => {
        // La gárgola (4 DG; MM, págs. 290-294); sin «solo PNJ», para no depender aquí de las campañas que dirige.
        const gargola = () => normalizeRazaApi(razaConAvanceApi({ Solo_pnj: false }));

        beforeEach(() => {
            razaSvcMock.getRazaAvanzada = jasmine.createSpy('getRazaAvanzada')
                .and.callFake(async (_id: number, dgs: number) => normalizeRazaApi(razaAvanzadaApi(dgs)));
            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            component.selectedInternalTabIndex = 0;
        });

        it('un PJ no ve «DG raciales»; un PNJ sí, y sin elegir DG elige la raza tal cual', () => {
            component.elegirTipoPersonaje('pj');
            component.mirarRaza(gargola());
            expect(component.razaMiradaConAvanceDg).toBeFalse();

            component.cambiarTipoPersonaje();
            expect(component.razaMiradaConAvanceDg).toBeTrue();
            expect(component.razaParaElegir?.Id).toBe(417);
            expect(component.razaParaElegir?.Avance).toBeNull();
            expect(component.textoElegirRaza).toBe('Elegir Gárgola y continuar');
        });

        it('al elegir 12 DG pide la raza avanzada, la pinta, la elige y guarda sus DG raciales', async () => {
            component.elegirTipoPersonaje('pnj');
            component.mirarRaza(gargola());
            await component.mirarDgsAvance(12);

            expect(razaSvcMock.getRazaAvanzada).toHaveBeenCalledWith(417, 12);
            expect(component.razaVistaPrevia?.Tamano.Nombre).toBe('Grande');
            expect(component.textoElegirRaza).toBe('Elegir Gárgola (12 DG) y continuar');
            expect(component.razaParaElegir?.Avance?.Dgs).toBe(12);

            await component.elegirRazaMirada();
            expect(component.Personaje.DgsRacialesAvance).toBe(12);
            expect(nuevoPSvc.RazaSeleccionada?.Dgs_adicionales.Cantidad).toBe(12);
        });

        it('volver a sus DG la deja como era; pasar a PJ olvida los DG', async () => {
            component.elegirTipoPersonaje('pnj');
            component.mirarRaza(gargola());
            await component.mirarDgsAvance(8);
            expect(component.razaParaElegir?.Avance?.Dgs).toBe(8);

            await component.mirarDgsAvance(4);
            expect(component.razaParaElegir?.Avance).toBeNull();
            expect(razaSvcMock.getRazaAvanzada).toHaveBeenCalledTimes(1);

            await component.mirarDgsAvance(12);
            component.cambiarTipoPersonaje();
            expect(component.dgsAvanceMirados).toBeNull();
            expect(component.razaVistaPrevia?.Avance).toBeNull();
        });

        it('sin la raza a esos DG (error de la API) no se puede elegir y el pie dice por qué', async () => {
            razaSvcMock.getRazaAvanzada.and.rejectWith(new ProfileApiError('Esos DG no valen para esta raza.', 'dgs_avance_no_validos', 400, 'dgs'));
            component.elegirTipoPersonaje('pnj');
            component.mirarRaza(gargola());
            await component.mirarDgsAvance(13);
            expect(component.razaParaElegir).toBeNull();
            expect(component.notaPieRaza).toEqual({ texto: 'Esos DG no valen para esta raza.', aviso: true });
        });

        it('«Crear PNJ con clases» se queda en la vista previa para elegir los DG, y con los DG del inicio, a esos DG', async () => {
            razaSvcMock.getRaza = jasmine.createSpy('getRaza').and.callFake(async () => of(gargola()));
            component.campanasLoading = true;
            nuevoPSvc.pedirInicioPnjDeRaza({ idRaza: 417, nombre: 'Gárgola', dgs: 10 });
            await (component as any).atenderInicioPedido();

            expect(component.esPnjCreacion).toBeTrue();
            expect(component.razaElegida).toBeFalsy();
            expect(component.razaMirada?.Id).toBe(417);
            expect(razaSvcMock.getRazaAvanzada).toHaveBeenCalledWith(417, 10);
            expect(component.razaParaElegir?.Avance?.Dgs).toBe(10);
        });

        it('una raza mutada sobre una base que avanza (tanda 5c, C1): antes de elegirla, «DG de la raza base» con la combinada', async () => {
            // El engendro vampírico sobre la gárgola: la combinada lleva el `Avance_dg` de la base (API 1.36.0).
            const mutada = { ...gargola(), Id: 21, Nombre: 'Engendro vampírico', Mutada: true, Avance_dg: null } as any;
            const combinada = (dgs: number | null) => normalizeRazaApi(dgs ? razaAvanzadaApi(dgs, { i: 21, n: 'Engendro vampírico', Solo_pnj: false })
                : razaConAvanceApi({ i: 21, n: 'Engendro vampírico', Solo_pnj: false }));
            razaSvcMock.getRazaSobreBase.and.callFake(async (_id: number, _base: number, _paso: number | null, _momento: string | null, dgs: number | null) =>
                combinada(dgs ?? null));
            component.elegirTipoPersonaje('pnj');

            await (component as any).prepararSeleccionRazaFinal(mutada, gargola());
            expect(component.razaElegida).toBeFalsy();
            expect(component.razaMirada?.Nombre).toBe('Engendro vampírico');
            expect(component.baseDeLaRazaMirada?.Nombre).toBe('Gárgola');
            expect(component.razaMiradaConAvanceDg).toBeTrue();
            expect(component.tituloAvanceDgMirado).toBe('DG de la raza base · Gárgola');
            expect(component.notaPieRaza).toEqual({ texto: 'Sobre Gárgola: elige los DG de la raza base.', aviso: false });
            expect(component.textoElegirRaza).toBe('Elegir Engendro vampírico (Gárgola, 4 DG) y continuar');

            await component.mirarDgsAvance(6);
            expect(razaSvcMock.getRazaSobreBase).toHaveBeenCalledWith(21, 417, null, null, 6);
            expect(razaSvcMock.getRazaAvanzada).not.toHaveBeenCalled();
            expect(component.textoElegirRaza).toBe('Elegir Engendro vampírico (Gárgola, 6 DG) y continuar');
            expect(component.razaParaElegir?.Avance?.Dgs).toBe(6);

            // Un PJ no avanza: la combinada se elige en el acto.
            component.cerrarRazaMirada();
            nuevoPSvc.reiniciar();
            component.Personaje = nuevoPSvc.PersonajeCreacion;
            component.elegirTipoPersonaje('pj');
            await (component as any).prepararSeleccionRazaFinal(mutada, gargola());
            expect(component.razaMirada).toBeNull();
        });

        it('los PG suman los adicionales de su tipo por su tamaño (el constructo Grande, 30)', () => {
            component.elegirTipoPersonaje('pnj');
            component.seleccionarRaza(normalizeRazaApi(razaConAvanceApi({ Solo_pnj: false, Pg_adicionales: 30 })));
            spyOn(nuevoPSvc as any, 'randomInt').and.returnValue(1);
            const con = nuevoPSvc.calcularVidaFinalAleatoria();
            (nuevoPSvc as any).razaSeleccionada = { ...(nuevoPSvc as any).razaSeleccionada, Pg_adicionales: 0 };
            const sin = nuevoPSvc.calcularVidaFinalAleatoria();

            expect(con.total - sin.total).toBe(30);
            expect(con.maximo - sin.maximo).toBe(30);
            expect(con.detalle.pgAdicionales).toBe(30);
        });
    });
});
