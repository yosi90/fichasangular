import { Component, DoCheck, EventEmitter, HostListener, Input, Output, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatTabGroup } from '@angular/material/tabs';
import { Observable, Subscription, combineLatest, firstValueFrom, take } from 'rxjs';
import { Caracteristica } from 'src/app/interfaces/caracteristica';
import { Campana, Super } from 'src/app/interfaces/campaña';
import { AlineamientoBasicoCatalogItem } from 'src/app/interfaces/alineamiento';
import { ArmaDetalle } from 'src/app/interfaces/arma';
import { ArmaduraDetalle } from 'src/app/interfaces/armadura';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { DominioDetalle } from 'src/app/interfaces/dominio';
import { GrupoCompetencia } from 'src/app/interfaces/grupo-competencia';
import { Clase, ClaseDoteNivel, ClaseEspecialNivel } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { DisciplinaConjuros } from 'src/app/interfaces/disciplina-conjuros';
import { Dote } from 'src/app/interfaces/dote';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { EnemigoPredilectoDetalle } from 'src/app/interfaces/enemigo-predilecto-detalle';
import { faltaDelReparto, idFilaHabilidad } from 'src/app/services/utils/falta-habilidades';
import { PeticionEnemigoPredilecto } from 'src/app/services/utils/enemigos-predilectos';
import { EscuelaConjuros } from 'src/app/interfaces/escuela-conjuros';
import { HabilidadBasicaDetalle } from 'src/app/interfaces/habilidad';
import { IdiomaDetalle } from 'src/app/interfaces/idioma';
import { MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { Personaje } from 'src/app/interfaces/personaje';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { RegionDetalle } from 'src/app/interfaces/region';
import { Raza } from 'src/app/interfaces/raza';
import { RacialDetalle, RacialReferencia } from 'src/app/interfaces/racial';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { VentajaDetalle } from 'src/app/interfaces/ventaja';
import { CampanaService } from 'src/app/services/campana.service';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { ClaseService } from 'src/app/services/clase.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { ConjuroCatalogosService } from 'src/app/services/conjuro-catalogos.service';
import { DisciplinaConjurosService } from 'src/app/services/disciplina-conjuros.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { DominioService } from 'src/app/services/dominio.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { IdiomaService } from 'src/app/services/idioma.service';
import { DoteService } from 'src/app/services/dote.service';
import { EnemigoPredilectoService } from 'src/app/services/enemigo-predilecto.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { EspecialService } from 'src/app/services/especial.service';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { RegionService } from 'src/app/services/region.service';
import { FichasDescargaBackgroundService } from 'src/app/services/fichas-descarga-background.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { recargandoPorCambioDeIdentidad } from 'src/app/services/platform-session.service';
import { ListaPersonajesService } from 'src/app/services/listas/lista-personajes.service';
import { UserProfileNavigationService } from 'src/app/services/user-profile-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { rolCreaCampanas } from 'src/app/interfaces/user-acl';
import {
    AsignacionAumentoCaracteristica,
    AsignacionCaracteristicas,
    AumentoCaracteristicaPendiente,
    ClaseDominiosPendientes,
    ClaseEspecialExtraPendiente,
    ClaseGrupoOpcionalPendiente,
    ConjurosSesionStateEntrada,
    mensajeConjurosDeDote,
    DotePendienteState,
    DoteSeleccionConfirmada,
    DoteSelectorCandidato,
    EspecialidadMagicaPendiente,
    EspecialidadMagicaSeleccion,
    idsElegiblesDeEntrada,
    NuevoPersonajeDraftResumen,
    MascotaConDg,
    NuevoPersonajeService,
    ResultadoCalculoVidaFinal,
    SeleccionAumentosClaseLanzadora,
    SeleccionDominiosClase,
    SeleccionExtrasEspecialesClase,
    SeleccionOpcionalesClase,
    StepNuevoPersonaje,
} from 'src/app/services/nuevo-personaje.service';
import { elegirExtrasDeLosPendientes } from 'src/app/services/utils/aptitudes-clase';
import { DestinoConjuroAdicional } from 'src/app/services/utils/conjuros-adicionales';
import { elegirAumentoClaseMoldeadora, elegirAumentosClaseLanzadora, elegirConjurosAdicionales } from './aumentos-de-clase';
import { TrucoService } from 'src/app/services/truco.service';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { resolverLoQueEligeElCompanero } from 'src/app/components/sesiones/pasos-con-selectores';
import {
    catalogoDeLaMascota, CriaturaDelSelector, elegirLaMascotaEnElSelector, registrarLaMascota, ResultadoDelSelectorDeMascota,
} from 'src/app/components/sesiones/selector-de-mascota';
import { TipoDeMascota } from 'src/app/interfaces/sesiones';
import { SelectorEspecialidadMagicaConfirmacion } from './selector-especialidad-magica-modal/selector-especialidad-magica-modal.component';
import { SelectorClaseOpcionalModalOpcion } from './selector-clase-opcional-modal/selector-clase-opcional-modal.component';
import { InformacionBasicosModalSection } from './informacion-basicos-modal/informacion-basicos-modal.component';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RazaService } from 'src/app/services/raza.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { RazaCatalogosService } from 'src/app/services/raza-catalogos.service';
import { VentajaService } from 'src/app/services/ventaja.service';
import { PlantillaEvaluacionResultado, evaluarPlantillaParaElegir, plantillaSeOfrece } from 'src/app/services/utils/plantilla-elegibilidad';
import { confirmarEleccionHomebrew } from 'src/app/services/utils/confirmar-homebrew';
import { DEIDAD_SIN_SELECCION, esSinDeidad } from 'src/app/services/utils/deidad-seleccion';
import { evaluarAlineamientoClase } from 'src/app/services/utils/alineamiento-clase';
import { alturaFueraDeRango, pesoFueraDeRango, textoRangoAltura, textoRangoPeso } from 'src/app/services/utils/medidas-raza';
import {
    ConOficial,
    ContextoOficialidad,
    FamiliaHomebrew,
    FuenteHomebrew,
    MOTIVO_VENTAJAS_HOMEBREW,
    claveFuenteHomebrewDe,
    elementosHomebrewPersonaje,
    fuentesHomebrewDeCampana,
    motivoHomebrew,
    motivosHomebrewPersonaje,
    motivosQueConfirmar,
    DecisionHomebrew,
    decisionesHomebrewPersonaje,
    deManualesNoAdmitidos,
    ElementoConManual,
    elementosConManual,
} from 'src/app/services/utils/personaje-oficialidad';
import { buildIdentidadPrerrequisitos } from 'src/app/services/utils/identidad-prerrequisitos';
import { normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { GrupoRacialesOpcionales, SeleccionRacialesOpcionales, agruparRacialesPorOpcional, clavesDeLaSeleccion, seleccionDelGrupoEvaluadoValida } from 'src/app/services/utils/racial-opcionales';
import { evaluarGruposParaSelectorRacial } from 'src/app/services/utils/racial-prerrequisitos';
import { esClaseDeLinea } from 'src/app/services/utils/clase-niveles';
import { esLaClaseDeLaLinea, permiteLineasDeSangre, textoProximoPlazo } from 'src/app/services/utils/lineas-de-sangre';
import type { GrupoRacialOpcionalModal } from './selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { ClaseEvaluacionResultado } from 'src/app/services/utils/clase-elegibilidad';
import { esRazaMutada } from 'src/app/services/utils/raza-mutacion';
import { avisoRazaConClase, esClaseBasica, motivoCampanaSinClasesDeMonstruo } from 'src/app/services/utils/clases-de-monstruo';
import { BasesRazaMutada, EstadoBaseRazaMutada, RequisitoDelPersonajeMutacion } from 'src/app/interfaces/razas-api';
import {
    actitudesDeAlineamientoBasico,
    alineamientosBasicosRegistrados,
    distanciaEntreAlineamientos,
    getVectorDesdeNombreBasico,
    nombreBasicoDesdeVector,
} from 'src/app/services/utils/alineamiento-contrato';
import { EvaluacionAlineamientoRaza, evaluarAlineamientoRaza } from 'src/app/services/utils/alineamiento-raza';
import { CatalogoNombreIdDto, PersonajeContextoCreacionCampanaDto, PersonajeContextoIdsDto } from 'src/app/interfaces/personajes-api';
import { CampaignCreationPolicy, CampaignDetailViewModel } from 'src/app/interfaces/campaign-management';
import Swal from 'sweetalert2';
import { DatosIdeaIa, datosIdeaDePersonaje, TipoIdeaIa } from 'src/app/services/ideas-ia.service';
import type { UsoIdeaIa } from '../shared/ideas-ia/ideas-ia.component';
import { ClaseConMoldeado, DatoFranja, FilaMoldeado, IncarnumTuPersonaje, filasMoldeado, franjaIncarnum, incarnumTuPersonaje } from '../detalles/ficha';
import { IncarnumService } from 'src/app/services/incarnum.service';
import { CapacidadEsencia, Chakra, FormacionIncarnumDto, Fusion, PersonajeIncarnum } from 'src/app/interfaces/incarnum';
import { AlineamientoParaFusiones, CODIGOS_FALLO_FORMACION, FalloFormacion } from 'src/app/services/utils/incarnum';
import { FaltaPaso, PasoCreacionId, hayVentanaDeCreacionAbierta, lineaPersonajeCreacion, pasoCreacionDeLaPestana, textoContinuarCreacion } from './marco';
import {
    ContextoEdad, MOTIVO_PJ_SIN_CLASE, nombreEdadEnFrase, OpcionCategoriaEdad, OpcionPasoEdad, opcionesEdad, pasoEdadInicial,
    puedeQuedarseSinClases, rangoEdadPaso, razaConEdad, razaPorEdades, textoRangoEdad
} from 'src/app/services/utils/razas-por-edades';
import {
    esPnj, MOTIVO_RAZA_SOLO_PNJ_CAMPANA, motivoRazaSoloPnj, motivoRazaSoloPnjSinCampana, TipoPersonaje, tituloNuevoPersonaje
} from 'src/app/services/utils/tipo-personaje';
import { codigoDeError, esSinAcceso, mensajeDeError } from 'src/app/services/utils/error-api';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { nombreDeLaWeb, PERMISO_DE_LA_AVENTURA } from 'src/app/config/webs-de-yosiftware';
import type { FalloAlGuardar, PersonajeCreado } from 'src/app/services/creador-en-campana/creador-en-campana.service';
import { PasoEdadRaza } from 'src/app/interfaces/raza';
import { opcionesAvanceDg, razaConAvanceDg, razaConDgs } from 'src/app/services/utils/avance-dg';
import { normalizarTexto, primerEntero, toInt, toNumber, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { esMetodoFijo } from 'src/app/services/utils/metodos-caracteristicas';
import { idManiobrabilidadDelPersonaje } from 'src/app/services/utils/racial-progresion';
import { caracteristicasPerdidasDe } from 'src/app/services/utils/caracteristicas';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { esTextoExtraPorElegir } from 'src/app/services/utils/habilidad-extra-visible';
import { ClaveHabilidad, claveHabilidad } from 'src/app/services/utils/habilidad-clave';
import { getAlineamientoBasicoIdPorNombre } from 'src/app/services/utils/alineamiento-contrato';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import { esEspecializable, prohibidasAlEspecializarse } from 'src/app/services/utils/reglas-magia';
import { etiquetaManual } from 'src/app/services/utils/manual-mapper';
import { MAX_TIRADAS_PUNTOS_GOLPE, tiradasPuntosGolpe } from 'src/app/services/utils/puntos-golpe';
import { dgsDePlantilla } from 'src/app/services/utils/nivel-personaje';
import { ORIGEN_IDIOMAS_INICIALES, origenDeNivelDeClase } from 'src/app/services/utils/niveles-creacion';
import { idDeLaClaveDelSelector, opcionesDelSelectorDeNivel } from 'src/app/services/utils/niveles-sustitucion';
import { formatoNumero, textoConSigno } from 'src/app/services/utils/equipo-texto';
import { EquipoService } from 'src/app/services/equipo.service';
import { energiasDeLosTiposDeDano } from 'src/app/services/utils/equipo-mapper';
import { PersonajeCompraRequestDto } from 'src/app/interfaces/personajes-api';
import { EquipoCatalogos, MunicionDetalle } from 'src/app/interfaces/equipo';
import {
    ArticuloTienda,
    POLITICA_TIENDA_LIBRE,
    PoliticaTienda,
    indiceConjuroLibroDelCampo,
    ReglaDineroInicial,
    articulosDeCatalogo,
    indicePiezaDelCampo,
    politicaTienda,
    reglaDineroInicial,
} from 'src/app/services/utils/tienda-equipo';
import { POLITICA_SIN_LIMITES, ModoHomebrewCampana, campanaDejaSaltarAlineamiento, campanaDejaSaltarRequisitosPlantilla, campanasQueDirige, maximoFuentesHomebrew,
    modoHomebrewDeCampana } from 'src/app/services/utils/politica-campana';
import { extraConTipoArma, extraDeArmadura, extraDeDote } from 'src/app/services/utils/extras-dotes';
import { doteSoportaArmaduras, doteSoportaEscudos } from 'src/app/services/utils/dote-extras-soportados';
import { LibroTienda, libroTienda } from 'src/app/services/utils/libro-conjuros';
import { mayusculaInicial } from 'src/app/services/utils/formato-registros';
import { comoSaleLaEdadDelManual, edadesDeLaRaza, edadFueraDelManual, edadMinimaInicial, etapaEdad, EtapaEdad, GRUPOS_EDAD_INICIAL, GrupoEdadInicial, motivoEdadFueraDelManual, motivoEdadInicial, razaTieneEdades, textoDadosEdadInicial, textoEdadMaxima, textoEnvejecimiento, tirarEdadInicial } from 'src/app/services/utils/edad-personaje';
import {
    avisoPenalizacionConLimite, etiquetaPenalizacionExperiencia, LimiteNepCampana, limiteNepConPenalizacion, motivoLimiteNepCampana,
    PenalizacionExperiencia, textoFaltaParaElNepInicial, textoLimiteNepCampana, textoPenalizacionExperiencia,
} from 'src/app/services/utils/penalizacion-experiencia';
import { Manual } from 'src/app/interfaces/manual';
import { ManualService } from 'src/app/services/manual.service';
import { ConManual, limiteDeMascotas, ManualesDeLaCampana, unirMarcas } from 'src/app/services/utils/manuales-campana';
import { LimitesRazas } from 'src/app/components/shared/listado-razas/listado-razas.component';
import { marcaFueraDelTope, motivoNepDeLaCampana, nepMinimoDeRaza, nepMinimoSobreBase, TopeNepCampana } from 'src/app/services/utils/nep-campana';
import { esEpico, mensajeNivelesEpicosNoPermitidos, NIVEL_MAXIMO_SIN_EPICOS, permiteNivelesEpicos } from 'src/app/services/utils/niveles-epicos';
import { textoDesglose, textoRangosGratuitos } from 'src/app/services/utils/personaje-totales';

interface VectorAlineamiento {
    ley: number;
    moral: number;
}

type OrigenConflictoAlineamiento = 'raza' | 'deidad';

interface ConflictoDuroAlineamiento {
    origen: OrigenConflictoAlineamiento;
    elegido: string;
    requerido: string;
    prioridad?: number;
}

interface EvaluacionInconsistenciasBasicos {
    previewWarnings: string[];
    hardConflicts: ConflictoDuroAlineamiento[];
    otherOfficialBlockers: string[];
}

interface BasicosDerivedState {
    preferenciasRazaItems: { etiqueta: string; valor: string; }[];
    deidadesFiltradas: DeidadBasicosOption[];
    alineamientosDisponibles: string[];
    evaluacionBasicos: EvaluacionInconsistenciasBasicos;
}

/** Una raza base que da la API (`GET /razas/{id}/bases`), con su raza del catálogo. */
interface CandidataRazaBase {
    raza: Raza;
    estado: EstadoBaseRazaMutada;
    avisos: string[];
}

interface CandidataRazaBaseModal {
    raza: Raza;
    estado: EstadoBaseRazaMutada;
    advertencias: string[];
}

type FiltroTipoLanzadorClase = 'todas' | 'no lanzador' | 'arcano' | 'divino' | 'psionico';
type FiltroRolClase = 'todas' | 'dps' | 'tanque' | 'support' | 'utilidad';
type FiltroPrestigioClase = 'todas' | 'basica' | 'prestigio';

type ClaseRolChip = 'DPS' | 'Tanque' | 'Support' | 'Utilidad';
type ClaseBeneficioTipo = 'dote' | 'especial';
type EstadoCompatibilidadAlineamientoClase = 'compatible' | 'incompatible' | 'neutro';
type CaracteristicaAumentoKey = Caracteristica;

interface ClaseBeneficioNivelItem {
    tipo: ClaseBeneficioTipo;
    nombre: string;
    extra: string;
    opcional: number;
    idExtra: number;
    idDote: number;
    nombreEspecial: string;
    rawDote: Dote | null;
}

interface ClaseBeneficioRenderSimpleItem {
    tipoRender: 'simple';
    beneficio: ClaseBeneficioNivelItem;
}

interface ClaseBeneficioRenderGrupoItem {
    tipoRender: 'grupo_opcional';
    grupo: number;
    opciones: ClaseBeneficioNivelItem[];
}

type ClaseBeneficioRenderItem = ClaseBeneficioRenderSimpleItem | ClaseBeneficioRenderGrupoItem;

interface ClaseSalvacionesDeltaItem {
    fortaleza: number;
    reflejos: number;
    voluntad: number;
}

interface ExtraHabilidadSelectorOpcion {
    valor: string;
    descripcion: string;
}


interface ClaseCompatibilidadAlineamientoItem {
    estado: EstadoCompatibilidadAlineamientoClase;
    etiqueta: string;
    tooltip: string;
    prioridad: number;
    requiereConfirmacion: boolean;
    marcaHomebrew: boolean;
}

interface ClaseListadoItem {
    clase: Clase;
    evaluacion: ClaseEvaluacionResultado;
    siguienteNivel: number;
    salvacionesDelta: ClaseSalvacionesDeltaItem;
    elegida: boolean;
    puedeAplicarse: boolean;
    bloqueoSoloAlineamiento: boolean;
    beneficios: ClaseBeneficioNivelItem[];
    beneficiosRender: ClaseBeneficioRenderItem[];
    roles: ClaseRolChip[];
    compatAlineamiento: ClaseCompatibilidadAlineamientoItem;
    esHomebrew: boolean;
    campaignBlockedReason: string | null;
    /**
     * La experiencia que dejaría de ganar si coge este nivel (multiclase, Manual del jugador, cap. 3): la etiqueta
     * («−20 % de PX») y su explicación; vacías si no pierde nada. No impide cogerlo ni lo vuelve homebrew.
     */
    penalizacionPx: { etiqueta: string; texto: string; };
    /**
     * En una campaña con límite de NEP, lo que la penalización de este nivel le hace a su NEP máximo («Con esta clase
     * tendrá un 20 % de penalización de experiencia: en esta campaña, su nivel máximo (NEP) baja de 8 a 7.»); vacío si
     * no hay límite o la penalización no sube. Si con el nivel pasa del máximo, el motivo va en `campaignBlockedReason`.
     */
    limiteNep: string;
    /**
     * Si la edad no llega a la edad inicial de la clase (Manual del jugador, tabla 6-4), solo para el primer nivel del
     * personaje: la etiqueta («Edad: homebrew») y el motivo; vacías si llega o no hay dato. Cogerla vuelve homebrew la ficha.
     */
    edadInicial: { etiqueta: string; texto: string; };
}

/** Un grupo de clases de la tabla 6-4 con sus dados para la raza elegida, para la ayuda de la edad en Básicos. */
export interface EdadInicialGrupo {
    grupo: GrupoEdadInicial;
    /** «bárbaro, hechicero y pícaro», las clases del catálogo de ese grupo (o «grupo 1» si no se conocen). */
    clases: string;
    /** «+1d4». */
    dados: string;
    /** La edad más baja con una clase del grupo: la mayoría de edad más un 1 por dado. */
    minima: number;
}

interface CampaignCreationValidationResult {
    mode: ModoHomebrewCampana;
    nepLimit: number | null;
    currentNep: number;
    maxSources: number | null;
    sources: FuenteHomebrew[];
    sourceKeys: Set<string>;
    sourceCount: number;
    remainingSources: number | null;
    allowsVentajasDesventajas: boolean;
    blocksExistingNep: boolean;
    blocksExistingHomebrew: boolean;
    blocksExistingVentajas: boolean;
    blockers: string[];
}

interface DeidadBasicosOption {
    nombre: string;
    etiqueta: string;
    disabled: boolean;
}

/**
 * Los errores de `POST /personajes/add` de las reglas del personaje, que traen su frase y se enseñan tal cual: el tipo (PJ o
 * PNJ), la edad y el PJ sin clases (`docs/publica/DRAGONES_FRONT.md`); la raza mutada y su base; y las clases de monstruo
 * (`docs/publica/endpoints/personajes.md`, «Raza mutada y raza base» y «Clases de monstruo»).
 */
const CODIGOS_FALLO_DE_REGLAS: readonly string[] = [
    'tipo_personaje_no_valido', 'paso_edad_obligatorio', 'paso_edad_no_valido', 'paso_edad_no_jugable', 'pnj_solo_master', 'pj_sin_clase',
    'raza_no_encontrada', 'raza_base_obligatoria', 'raza_base_sin_mutada', 'raza_base_no_encontrada', 'raza_base_mutada',
    'raza_base_no_cumple_requisitos', 'alineamiento_no_cumple_mutacion', 'mutacion_fuera_de_momento', 'personaje_no_cumple_mutacion',
    'clase_requiere_mutacion', 'mutacion_requiere_clase', 'progresion_obligatoria_incompleta', 'clase_de_monstruo_no_permitida',
    // Los enemigos predilectos que no cuadran con sus clases (personajes.md, `colecciones.enemigosPredilectos[]`).
    'enemigo_predilecto_no_valido',
    'linea_de_sangre_una_sola', 'linea_de_sangre_requerida', 'linea_de_sangre_primer_nivel', 'linea_de_sangre_no_permitida',
];

/**
 * Los errores de la mascota de `POST /personajes/add` (`docs/publica/endpoints/personajes.md`: «El compañero, comprobado por
 * la API», «El familiar…» y «La montura…»): se enseñan en el selector de esa mascota, para elegir otra.
 */
const CODIGOS_FALLO_MASCOTA: Readonly<Record<TipoDeMascota, readonly string[]>> = {
    companero: ['companero_no_disponible', 'companero_no_cuadra'],
    familiar: ['familiar_no_disponible', 'familiar_no_cuadra'],
    montura: ['montura_no_disponible', 'montura_no_cuadra'],
};

/** La mascota que la API no ha aceptado, por el código de su error (`CODIGOS_FALLO_MASCOTA`); `null` si no es de una mascota. */
function mascotaDelCodigoDeError(codigo: string): TipoDeMascota | null {
    return (Object.keys(CODIGOS_FALLO_MASCOTA) as TipoDeMascota[]).find((tipo) => CODIGOS_FALLO_MASCOTA[tipo].includes(codigo)) ?? null;
}

/** Las mascotas que se eligen al terminar un nivel, en este orden (tras las dotes, que pueden abrir filas de su lista). */
const MASCOTAS_DEL_FIN_DE_NIVEL: readonly TipoDeMascota[] = ['companero', 'familiar', 'montura'];

/** El aviso de cada mascota si no se puede cargar su catálogo. */
const ERROR_AL_CARGAR_LAS_MASCOTAS: Readonly<Record<TipoDeMascota, string>> = {
    companero: 'No se pudo cargar el catálogo de monstruos compañeros',
    familiar: 'No se pudo cargar el catálogo de monstruos familiares',
    montura: 'No se pudo cargar la lista de monturas',
};

/** El título del selector de raciales opcionales al elegir la raza. */
const TITULO_RACIALES_OPCIONALES = 'Seleccionar raciales opcionales';

@Component({
    selector: 'app-nuevo-personaje',
    templateUrl: './nuevo-personaje.component.html',
    styleUrls: ['./nuevo-personaje.component.sass'],
    standalone: false
})
export class NuevoPersonajeComponent implements DoCheck {
    /** Con una ventana de la creación abierta, la ficha flotante se apaga entera (lienzo de las propuestas de los temas, 4b). */
    readonly hayVentanaDeCreacionAbierta = hayVentanaDeCreacionAbierta;
    private static readonly EMPTY_BASICS_EVALUATION: EvaluacionInconsistenciasBasicos = {
        previewWarnings: [],
        hardConflicts: [],
        otherOfficialBlockers: [],
    };
    readonly placeholderContexto = 'De donde viene tu personaje, cual es su familia, linaje, maestros, etc. Esto te ayudara a saber como deberia reaccionar tu personaje ante diversos estimulos.';
    readonly placeholderPersonalidad = 'Altivo, compasivo, incapaz de estarse quieto, maduro o incomprendido. Dale adjetivos a tu personaje para reforzar su interpretacion.';
    /** Ideas con IA de Básicos (`app-ideas-ia`): lo que hay del personaje en el momento de pedirlas. */
    readonly datosParaIdeasIa = (): DatosIdeaIa => datosIdeaDePersonaje(this.Personaje);
    /** La idea de personaje va al trasfondo, como punto de partida. */
    readonly textoActualIdeaIa = (tipo: TipoIdeaIa): string =>
        `${(tipo === 'personalidad' ? this.Personaje?.Personalidad : this.Personaje?.Contexto) ?? ''}`;
    readonly fallbackContexto = 'Eres totalmente antirol hijo mio.';
    readonly fallbackPersonalidad = 'Rellena un fisco puto vago.';
    readonly generos: string[] = [
        'Macho',
        'Hembra',
        'Hermafrodita',
        'Sin genero',
    ];
    readonly deidadSinSeleccion = DEIDAD_SIN_SELECCION;
    readonly tramaSinSeleccionCampana = 'Sin trama';
    readonly subtramaSinSeleccionCampana = 'Sin subtrama';

    Personaje!: Personaje;
    Campanas: Campana[] = [];
    campanasLoading = false;
    Tramas: Super[] = [];
    Subtramas: Super[] = [];
    razasCatalogo: Raza[] = [];
    plantillasCatalogo: Plantilla[] = [];
    private plantillasPorIdCache: { de: Plantilla[]; valor: ReadonlyMap<number, Plantilla>; } = { de: [], valor: new Map() };
    private limitesRazasCache: { clave: string; plantillas: ReadonlyMap<number, Plantilla> | null; manuales: ManualesDeLaCampana | null; valor: LimitesRazas | null; }
        = { clave: 'null', plantillas: null, manuales: null, valor: null };
    /** Los manuales que admite la campaña (el único filtro por manual de los pasos); `null`, cualquiera. */
    manualesCampana: ManualesDeLaCampana | null = null;
    private catalogoManuales: Manual[] = [];
    /** «NEP 5 (máximo 3)» de cada plantilla que no cabe en la campaña y que su máster puede elegir, por su id. */
    marcasPlantillas: ReadonlyMap<number, string> = new Map();
    plantillasElegibles: Plantilla[] = [];
    plantillasBloqueadasCampana: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
    plantillasBloqueadasUnknown: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
    plantillasBloqueadasFailed: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
    filtroPlantillasTexto: string = '';
    filtroPlantillasManual: string = 'Cualquiera';
    incluirHomebrewPlantillas: boolean = false;
    cargandoPlantillas: boolean = true;
    incluirHomebrewIdiomas: boolean = false;
    private hardAlignmentOverrideConfirmed: boolean = false;
    catalogoVentajas: VentajaDetalle[] = [];
    catalogoDesventajas: VentajaDetalle[] = [];
    private catalogoIdiomasCompleto: IdiomaDetalle[] = [];
    /** Los idiomas adicionales permitidos mientras está abierto su selector (calculados al abrirlo). */
    private catalogoIdiomasAdicionales: IdiomaDetalle[] | null = null;

    /**
     * El catálogo de idiomas; al elegir los idiomas adicionales por Inteligencia, solo los que permiten la raza y las
     * clases del personaje (MJ cap. 2). Las ventajas que dan un idioma siguen eligiendo de todo el catálogo.
     */
    get catalogoIdiomas(): IdiomaDetalle[] {
        return this.catalogoIdiomasAdicionales ?? this.catalogoIdiomasCompleto;
    }

    /**
     * Los idiomas que ofrece el selector, fijados al abrirlo: sin los homebrew que la campaña no deja elegir (no admite
     * homebrew o ya no quedan fuentes; un idioma no tiene manual y cada uno es su fuente, como en la API).
     */
    idiomasDelSelector: IdiomaDetalle[] = [];

    private prepararIdiomasDelSelector(): void {
        const validation = this.getCampaignCreationValidation();
        this.idiomasDelSelector = this.catalogoIdiomas
            .filter((idioma) => !this.getCampaignBlockedReasonForCandidate('idioma', idioma, validation));
    }

    set catalogoIdiomas(idiomas: IdiomaDetalle[]) {
        this.catalogoIdiomasCompleto = idiomas ?? [];
    }
    catalogoArmas: ArmaDetalle[] = [];
    catalogoArmaduras: ArmaduraDetalle[] = [];
    catalogoGruposArmas: GrupoCompetencia[] = [];
    catalogoGruposArmaduras: GrupoCompetencia[] = [];
    catalogoClases: Clase[] = [];
    catalogoDotes: Dote[] = [];
    catalogoConjuros: Conjuro[] = [];
    catalogoEscuelas: EscuelaConjuros[] = [];
    catalogoDisciplinas: DisciplinaConjuros[] = [];
    catalogoDominios: DominioDetalle[] = [];
    catalogoRegiones: RegionDetalle[] = [];
    catalogoEnemigosPredilectos: EnemigoPredilectoDetalle[] = [];
    catalogoDeidades: DeidadDetalle[] = [];
    private clasesListado: ClaseListadoItem[] = [];
    /** La lista de clases se hace al leerla, con todo lo que haya cambiado hasta entonces (`recalcularClasesVisibles`). */
    private clasesPorRecalcular = false;
    claseSeleccionadaId: number | null = null;
    filtroClasesTexto: string = '';
    filtroClasesManual: string = 'Cualquiera';
    filtroClasesTipoLanzador: FiltroTipoLanzadorClase = 'todas';
    filtroClasesRol: FiltroRolClase = 'todas';
    filtroClasesPrestigio: FiltroPrestigioClase = 'todas';
    filtroConjurosTexto: string = '';
    /** «También homebrew» en la elección de conjuros de una ficha oficial (por defecto, solo los oficiales). */
    incluirHomebrewConjuros = false;
    filtroConjurosNivel: number | null = null;
    incluirHomebrewClases: boolean = false;
    /** Las clases cogidas contra su alineamiento (con el permiso de la campaña): homebrew, y se guardan como decisión. */
    private clasesConAlineamientoSaltado = new Set<number>();
    private homebrewPorClaseAplicada: boolean = false;
    /** Las plantillas elegidas saltándose sus prerrequisitos: mientras alguna siga elegida, el personaje es homebrew. */
    private plantillasConRequisitosSaltados = new Set<number>();
    selectedCampaignPolicy: CampaignCreationPolicy | null = null;
    private selectedCampaignActiveMasterUid: string | null = null;
    private selectedCampaignDetail: CampaignDetailViewModel | null = null;
    private aventuraAceptadaEn: number | null = null;
    private selectedCampaignPolicyLoading = false;
    private selectedCampaignPolicyRequestKey = '';
    private selectedCampaignPolicyResolved = false;
    catalogoAlineamientosBasicos: AlineamientoBasicoCatalogItem[] = [];
    cargandoVentajas: boolean = true;
    cargandoIdiomas: boolean = true;
    cargandoClases: boolean = true;
    cargandoDeidades: boolean = true;
    private ventajaPendienteIdiomaId: number | null = null;
    modalSelectorIdiomaAbierto = false;
    modalSelectorDominiosAbierto = false;
    modalSelectorAumentosAbierto = false;
    modalSelectorEspecialidadMagicaAbierto = false;
    modalSelectorDotesAbierto = false;
    modalSelectorExtraHabilidadAbierto = false;
    modalSelectorEnemigoPredilectoAbierto = false;
    modalSelectorRazaBaseAbierto = false;
    modalSelectorRacialesOpcionalesAbierto = false;
    modalSelectorPuntosGolpeAbierto = false;
    modalSelectorVisibilidadAbierto = false;
    modalSelectorClaseOpcionalAbierto = false;
    modalInformacionBasicosAbierto = false;
    informacionBasicosModalTitulo = '';
    informacionBasicosModalIcono = 'info';
    informacionBasicosModalSecciones: InformacionBasicosModalSection[] = [];
    selectorDotePendienteActual: DotePendienteState | null = null;
    selectorDoteCandidatos: DoteSelectorCandidato[] = [];
    selectorDotePendientesRestantes = 0;
    selectorExtraHabilidadTitulo = 'Seleccionar extra';
    selectorExtraHabilidadNombre = '';
    selectorExtraHabilidadOpciones: ExtraHabilidadSelectorOpcion[] = [];
    selectorExtraHabilidadValorInicial = '';
    selectorEspecialidadClaseNombre = '';
    selectorEspecialidadRequiereArcano = false;
    selectorEspecialidadRequierePsionico = false;
    /** La escuela de la que la clase es siempre especialista (del catálogo de escuelas): sin selector de especialidad. */
    selectorEspecialidadEscuelaFija: EscuelaConjuros | null = null;
    ventanaDetalleAbierta = false;
    incluirHomebrewRazaBase = false;
    private razaMutadaPendiente: Raza | null = null;
    private candidatasRazaBase: CandidataRazaBase[] = [];
    candidatasRazaBaseModal: CandidataRazaBaseModal[] = [];
    gruposRacialesOpcionalesModal: GrupoRacialOpcionalModal[] = [];
    razaContextoOpcionalesNombre = '';
    private seleccionRacialesOpcionalesPendiente: SeleccionRacialesOpcionales = {};
    private contextoRazaPendienteOpcionales: { raza: Raza; razaBase: Raza | null; } | null = null;
    /** El título del selector de raciales opcionales: el de la raza o el de una elección de la progresión. */
    tituloSelectorRacialesOpcionales = TITULO_RACIALES_OPCIONALES;
    /**
     * Lo que la raza mutada elegida pide del personaje (`Requisitos_del_personaje` de `GET /razas/{id}/bases`): se enseña
     * en Básicos, donde se elige el alineamiento, y lo comprueba la API al guardar. Una condición del máster
     * (`Confirma_master`) es solo un aviso. Las de la mutada cuyo selector de base está abierto, hasta elegirla.
     */
    requisitosMutacion: RequisitoDelPersonajeMutacion[] = [];
    razaMutadaRequisitosNombre = '';
    private requisitosMutacionPendientes: { idRaza: number; requisitos: RequisitoDelPersonajeMutacion[]; } | null = null;
    /** La raza mutada y la base elegidas (para volver a pedir los requisitos con el alineamiento) y lo último pedido. */
    private razaYBaseRequisitos: { idRaza: number; idBase: number; } | null = null;
    private requisitosMutacionPedidos = '';
    private contextoSelectorIdioma: 'ventaja' | 'idiomasIniciales' | null = null;
    private resolverSelectorIdioma: ((completado: boolean) => void) | null = null;
    selectorDominiosTitulo = 'Seleccionar dominios';
    selectorDominiosCantidadObjetivo = 0;
    selectorDominiosCantidadSeleccionada = 0;
    selectorDominiosBloquearCierre = false;
    selectorDominiosOpciones: { id: number; nombre: string; oficial: boolean; }[] = [];
    selectorClaseOpcionalTitulo = 'Grupo opcional';
    selectorClaseOpcionalDescripcion = 'Elige una opción para continuar con el nivel de clase.';
    selectorClaseOpcionalOpciones: SelectorClaseOpcionalModalOpcion[] = [];
    private resolverSelectorDominios: ((seleccion: SeleccionDominiosClase | null) => void) | null = null;
    private resolverSelectorClaseOpcional: ((seleccion: string | null) => void) | null = null;
    selectorAumentosTitulo = 'Seleccionar aumentos de caracteristica';
    selectorAumentosPendientes: AumentoCaracteristicaPendiente[] = [];
    selectorAumentosCaracteristicasActuales: Record<CaracteristicaAumentoKey, number> = {
        Fuerza: 0,
        Destreza: 0,
        Constitucion: 0,
        Inteligencia: 0,
        Sabiduria: 0,
        Carisma: 0,
    };
    selectorAumentosCaracteristicasPerdidas: Partial<Record<CaracteristicaAumentoKey, boolean>> = {};
    selectorAumentosTopes: Partial<Record<CaracteristicaAumentoKey, number>> = {};
    private resolverSelectorAumentos: ((completado: boolean) => void) | null = null;
    /** Las mascotas que eligen con sus DG que quedan tras el reparto abierto (`siguienteTrasElCompanero`). */
    private mascotasConDgTrasElReparto: MascotaConDg[] = [];
    private resolverSelectorEspecialidadMagica: ((seleccion: SelectorEspecialidadMagicaConfirmacion | null) => void) | null = null;
    /** La clase cuya especialización mágica se elige (para no volver a confirmar el homebrew de su escuela fija). */
    private claseEspecialidadEnCurso: Clase | null = null;
    private resolverSelectorDotes: ((seleccion: DoteSeleccionConfirmada | 'omitir' | null) => void) | null = null;
    /** Con el selector de raciales abierto para una elección de la progresión: lo que se elige (`null`, cerrado sin elegir). */
    private resolverEleccionRacial: ((clave: string | null) => void) | null = null;
    /** Quién espera lo elegido de los rasgos a elegir de una plantilla. */
    private resolverEleccionPlantilla: ((seleccion: SeleccionRacialesOpcionales | null) => void) | null = null;
    private resolverSelectorEnemigoPredilecto: ((seleccionId: number | null) => void) | null = null;
    private resolverSelectorExtraHabilidad: ((valor: string | null) => void) | null = null;
    selectorIdiomaTitulo = 'Seleccionar idioma extra';
    selectorIdiomaCantidadObjetivo = 0;
    selectorIdiomaCantidadSeleccionada = 0;
    selectorIdiomaBloquearCierre = false;
    selectorEnemigoPredilectoTitulo = 'Seleccionar enemigo predilecto';
    /** Lo que pide el selector: un enemigo nuevo (del catálogo) o +2 a uno de los que tiene (`selectorEnemigoPredilectoEnemigos`). */
    selectorEnemigoPredilectoModo: PeticionEnemigoPredilecto['modo'] = 'nuevo';
    selectorEnemigoPredilectoEnemigos: EnemigoPredilectoDetalle[] = [];
    /** El paso de cada enemigo con sus aptitudes (+3 los de los exploradores elfo, gnomo y kóbold; los demás, +2). */
    selectorEnemigoPredilectoPasos: Record<number, number> = {};
    /** El hueco donde se abren los selectores de las mascotas, el de las sesiones (`HuecoDeSelectores`; tanda 8t). */
    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);
    private idiomasTemporalesSeleccionados: IdiomaDetalle[] = [];
    private basicosDerivedState: BasicosDerivedState = {
        preferenciasRazaItems: [],
        deidadesFiltradas: [],
        alineamientosDisponibles: alineamientosBasicosRegistrados().map((basico) => basico.Nombre),
        evaluacionBasicos: NuevoPersonajeComponent.EMPTY_BASICS_EVALUATION,
    };
    private basicosDerivedSignature = '';
    resultadoVidaActual: ResultadoCalculoVidaFinal | null = null;
    tiradasVidaTotales = MAX_TIRADAS_PUNTOS_GOLPE;
    tiradasVidaRestantes = 0;
    selectorVisibilidadValorInicial: boolean | null = null;
    /** La tienda del final de la creación: se abre con el personaje ya guardado (decisión del propietario, 2026-10-25). */
    modalTiendaAbierto = false;
    tiendaRegla: ReglaDineroInicial | null = null;
    tiendaArticulos: ArticuloTienda[] = [];
    tiendaGuardando = false;
    tiendaError = '';
    /** La pieza que señala el error de la API (`field: piezas[i]…`), o `null`. */
    tiendaPiezaConError: number | null = null;
    /** El conjuro copiado al libro que señala el error de la API (`field: conjurosLibro[i]`). */
    tiendaCopiaConError: number | null = null;
    /** Los libros de conjuros de sus clases para la pestaña «Conjuros para el libro» (vacío si ninguna tiene libro). */
    tiendaLibros: LibroTienda[] = [];
    /** En una campaña que no admite homebrew, la tienda solo ofrece lo oficial (la API lo comprueba igualmente). */
    tiendaSoloOficial = false;
    /** Lo que la campaña deja comprar en la tienda (objetos mágicos, a medida y precio por pieza); sin campaña, todo. */
    tiendaPolitica: PoliticaTienda = POLITICA_TIENDA_LIBRE;
    private tiendaPersonaje: Personaje | null = null;
    finalizacionEnCurso = false;
    finalizacionState: {
        idPersonaje: number | null;
        sqlOk: boolean;
    } = {
            idPersonaje: null,
            sqlOk: false,
        };
    selectedInternalTabIndex = 0;
    private campanasSub?: Subscription;
    private iniciosSub?: Subscription;
    private plantillasSub?: Subscription;
    private ventajasSub?: Subscription;
    private desventajasSub?: Subscription;
    private habilidadesSub?: Subscription;
    private habilidadesCustomSub?: Subscription;
    private idiomasSub?: Subscription;
    private armasSub?: Subscription;
    private especialesSub?: Subscription;
    private armadurasSub?: Subscription;
    private gruposArmasSub?: Subscription;
    private gruposArmadurasSub?: Subscription;
    private razasSub?: Subscription;
    private clasesSub?: Subscription;
    private dotesSub?: Subscription;
    private conjurosCatalogoCargado = false;
    private escuelasCatalogoCargado = false;
    private disciplinasCatalogoCargado = false;
    private chatOcultoPorModalCaracteristicas = false;
    private dominiosSub?: Subscription;
    private regionesSub?: Subscription;
    private enemigosPredilectosSub?: Subscription;
    private deidadesSub?: Subscription;
    private tiposCriaturaSub?: Subscription;
    private alineamientosBasicosSub?: Subscription;
    private catalogosCifrasSubs: Subscription[] = [];
    @ViewChild(MatTabGroup) TabGroup?: MatTabGroup;
    @Output() personajeFinalizado = new EventEmitter<number>();

    /**
     * La campaña ya elegida antes de entrar, con sus reglas vistas (`CreadorEnCampanaService`): un personaje jugador en
     * ella, sin elegir ni el tipo ni la campaña. `null`, «Nuevo personaje» de siempre.
     */
    @Input() campanaFija: Campana | null = null;
    /** Con `campanaFija`, su dueño ya ha dejado que la web que dirige la campaña apunte en su ficha. */
    @Input() aceptaAventura = false;
    /** La × de la cabecera (en su pestaña de Rol la lleva la pestaña). */
    @Input() cancelable = false;
    /** Al terminar se descargan sus hojas. */
    @Input() descargaHojas = true;
    @Output() cancelar = new EventEmitter<string>();
    /** Si hay algo elegido que se perdería al cerrar (solo con `campanaFija`, como los dos siguientes). */
    @Output() sinGuardar = new EventEmitter<boolean>();
    @Output() personajeGuardado = new EventEmitter<PersonajeCreado>();
    @Output() guardadoFallido = new EventEmitter<FalloAlGuardar>();
    reglasAbiertas = false;
    private hayAlgoSinGuardar = false;
    /** La cuenta que empezó el personaje: ni su borrador ni su alta pueden ir a nombre de otra. */
    private uidDeLaCreacion = '';

    // El marco de la creación (lienzo del 2026-10-26): qué paso se ve, qué pasos salen y lo que se mira a la derecha.
    /** La raza que se mira en el paso de Raza, a la derecha, antes de elegirla. */
    razaMirada: Raza | null = null;
    /** En una raza por edades: el paso de edad que se mira y la raza resuelta a esa edad (`GET /razas/{id}/pasos-edad/{idPaso}`). */
    pasoEdadMiradoId: number | null = null;
    razaMiradaAEdad: Raza | null = null;
    /**
     * Con una raza mutada sobre una base por edades (el nacido del Infierno sobre un dragón): la base, ya elegida. La raza
     * que se mira es entonces la combinada (`GET /razas/{id}/sobre/{idBase}`), y su edad se elige como la de una raza por
     * edades, a esa edad (`?idPasoEdad=`).
     */
    baseDeLaRazaMirada: Raza | null = null;
    cargandoRazaAEdad = false;
    errorRazaAEdad: string | null = null;
    private razaMiradaAEdadPasoId: number | null = null;
    private peticionRazaAEdad = 0;
    /**
     * Un PNJ de una raza que avanza por DG (fase 5, tanda 5b): los DG que se miran (`null`, los de la raza) y la raza a esos
     * DG (`GET /razas/{id}/avance-dg/{dgs}`), cuando llega.
     */
    dgsAvanceMirados: number | null = null;
    razaMiradaAvanzada: Raza | null = null;
    cargandoRazaAvanzada = false;
    errorRazaAvanzada: string | null = null;
    private peticionRazaAvanzada = 0;
    private opcionesEdadCache: { clave: string; valor: OpcionCategoriaEdad[]; } = { clave: '', valor: [] };

    get pasoCreacion(): PasoCreacionId {
        return pasoCreacionDeLaPestana(this.selectedInternalTabIndex, {
            enTienda: this.modalTiendaAbierto,
            enFormacion: this.formacionAbierta,
            eligiendoDotesSinConjuros: this.flujo.pasoActual === 'dotes' && !this.entradaConjurosActual,
        });
    }

    // Magic of Incarnum (roadmap `PAUSADO_incarnum`, fase 3): el bloque del incarnum que calcula la web como la API y la
    // formación de partida, un paso opcional al terminar los niveles (decisión 4 de la fase 0, opción B).
    formacionAbierta = false;
    formacionIncarnum: FormacionIncarnumDto | null = null;
    formacionErrorApi: FalloFormacion | null = null;
    formacionBloque: PersonajeIncarnum | null = null;
    formacionAlineamiento: AlineamientoParaFusiones = { actitudes: [], descriptoresSinAlineamiento: [] };
    incarnumChakras: Chakra[] = [];
    incarnumFusiones: Fusion[] = [];
    /** Tras un error de la API con la formación, continuar vuelve a guardar sin repetir los PG ni la visibilidad. */
    private formacionReintento = false;
    /** La sesión de conjuros del lanzamiento racial sin clases se abrió al terminar: al cerrarla, se sigue terminando. */
    private finalizarTrasLanzamientoRacial = false;
    /**
     * El paso al que se sigue tras los conocidos de más de una dote elegida al final del nivel (Conocimiento de conjuros;
     * tanda 4b), que se eligen en el paso de conjuros después de las dotes; `null` si no hay ninguno abierto.
     */
    private pasoTrasConjurosDeDotes: StepNuevoPersonaje | null = null;
    /** Se termina sin clases tras repartir lo del DG racial único (`repartirDgRacialSinClases`). */
    private finalizarTrasDgRacial = false;
    private incarnumCapacidad: CapacidadEsencia[] = [];
    private incarnumCache: { firma: string; bloque: PersonajeIncarnum | null; tuPersonaje: IncarnumTuPersonaje | null; } =
        { firma: '', bloque: null, tuPersonaje: null };
    private progresionCache: { firma: string; valor: ProgresionMoldeado | null; } = { firma: '', valor: null };

    /** El paso «Formación» sale si el personaje puede moldear fusiones. */
    get pasoConFormacion(): boolean {
        return this.pasoCreacion === 'formacion' || !!this.incarnumBorrador?.puedeMoldear;
    }

    /**
     * El bloque `incarnum` del personaje que se está creando (con la formación, si ya la eligió): solo se recalcula si
     * cambia algo de lo que lo decide. Se deja también en el personaje para la vista previa de la ficha.
     */
    get incarnumBorrador(): PersonajeIncarnum | null {
        this.actualizarIncarnumCache();
        return this.incarnumCache.bloque;
    }

    /** El incarnum de «Tu personaje» en el paso de clases. */
    get incarnumTuPersonajeModelo(): IncarnumTuPersonaje | null {
        this.actualizarIncarnumCache();
        return this.incarnumCache.tuPersonaje;
    }

    private actualizarIncarnumCache(): void {
        const pj = this.Personaje;
        const firma = JSON.stringify([
            (pj?.desgloseClases ?? []).map((c) => [c?.Nombre, c?.Nivel]),
            (pj?.DotesContextuales ?? []).map((d) => [d?.Dote?.Id, d?.Contexto?.Id_extra]),
            (pj?.Raciales ?? []).map((r) => r?.Id),
            (pj?.Claseas ?? []).map((c) => (c as any)?.Id),
            (pj?.Plantillas ?? []).map((p) => p?.Id),
            pj?.Raza?.Id,
            [pj?.Fuerza, pj?.Destreza, pj?.Constitucion, pj?.Inteligencia, pj?.Sabiduria, pj?.Carisma],
            this.formacionIncarnum,
            this.incarnumCapacidad.length,
            this.catalogoClases.length,
            this.catalogoDotes.length,
        ]);
        if (firma === this.incarnumCache.firma)
            return;
        const bloque = this.nuevoPSvc.getIncarnumBorrador(this.formacionIncarnum);
        this.incarnumCache = { firma, bloque, tuPersonaje: incarnumTuPersonaje(bloque, this.clasesConMoldeado()) };
        if (this.Personaje) {
            this.Personaje.Incarnum = bloque;
            // El subtipo incarnum que da su reserva, solo para verlo: no se guarda (la API lo deriva al leer la ficha).
            this.Personaje.Subtipos_por_reserva = this.nuevoPSvc.subtiposPorReserva(bloque);
        }
    }

    /** Una clase del catálogo por su nombre (el del desglose del personaje). */
    private claseDelCatalogo(nombre: string | null | undefined): Clase | undefined {
        return this.catalogoClases.find((clase) => normalizarTexto(clase?.Nombre ?? '') === normalizarTexto(nombre ?? ''));
    }

    /** Las clases del personaje con su `Moldeado` del catálogo (por nombre). */
    private clasesConMoldeado(): ClaseConMoldeado[] {
        return (this.Personaje?.desgloseClases ?? []).map((entrada) => ({
            nombre: `${entrada?.Nombre ?? ''}`.trim(),
            nivel: Number(entrada?.Nivel) || 0,
            moldeado: this.claseDelCatalogo(entrada?.Nombre)?.Moldeado ?? null,
        }));
    }

    /**
     * La progresión de moldeado del paso de clases (lienzo `Clases.dc.html`): la de la clase que se mira si moldea o, si
     * no, la de la primera moldeadora que ya tiene; hasta el nivel que va a tomar y uno más, con los especiales de cada nivel.
     */
    get progresionMoldeado(): ProgresionMoldeado | null {
        const seleccion = this.claseSeleccionadaActual;
        const propia = seleccion?.clase?.Moldeado
            ? { clase: seleccion.clase, siguiente: seleccion.siguienteNivel }
            : (() => {
                const entrada = this.clasesConMoldeado().find((c) => !!c.moldeado);
                const clase = entrada ? this.claseDelCatalogo(entrada.nombre) : undefined;
                return clase && entrada ? { clase, siguiente: entrada.nivel + 1 } : null;
            })();
        const firma = propia ? `${propia.clase.Id}:${propia.siguiente}` : '';
        if (firma !== this.progresionCache.firma) {
            this.progresionCache = {
                firma,
                valor: propia ? {
                    clase: propia.clase,
                    filas: filasMoldeado(propia.clase.Moldeado)
                        .filter((fila) => fila.nivel <= propia.siguiente + 1)
                        .map((fila) => ({
                            ...fila,
                            especial: (propia.clase.Desglose_niveles ?? []).find((n) => n.Nivel === fila.nivel)?.Especiales
                                ?.map((e) => `${e?.Especial?.['Nombre'] ?? ''}`.trim()).filter(Boolean).join(', ') ?? '',
                            estado: fila.nivel < propia.siguiente ? 'hecho' : fila.nivel === propia.siguiente ? 'actual' : 'futuro',
                        })),
                } : null,
            };
        }
        return this.progresionCache.valor;
    }

    /**
     * Las energías (los tipos de daño con `Energia`): las que se eligen en una dote de energía que no lista las suyas (Q5 de
     * las correcciones del máster a la 8h).
     */
    private cargarEnergias(): void {
        this.equipoSvc?.getCatalogos().pipe(take(1)).subscribe({
            next: (catalogos) => this.nuevoPSvc.setCatalogoEnergias(energiasDeLosTiposDeDano(catalogos?.Tipos_dano)),
            error: () => undefined,
        });
    }

    /** La tabla de capacidad y los chakras del incarnum (pequeños): para el bloque del borrador y los extras de las dotes. */
    private cargarCatalogosIncarnum(): void {
        if (!this.incarnumSvc)
            return;
        combineLatest([this.incarnumSvc.getCapacidadEsencia(), this.incarnumSvc.getChakras()]).pipe(take(1)).subscribe({
            next: ([capacidad, chakras]) => {
                this.incarnumCapacidad = capacidad ?? [];
                this.incarnumChakras = chakras ?? [];
                this.nuevoPSvc.setCatalogosIncarnum(capacidad ?? [], this.incarnumFusiones, chakras ?? []);
            },
            error: () => undefined,
        });
    }

    /**
     * Las actitudes del alineamiento básico del personaje (las de los básicos registrados, `actitudesDeAlineamientoBasico`)
     * y los descriptores que sus dotes liberan.
     */
    private alineamientoParaFusiones(): AlineamientoParaFusiones {
        const descriptores = (this.Personaje?.DotesContextuales ?? [])
            .map((d) => (this.catalogoDotes ?? []).find((dote) => Number(dote?.Id) === Number(d?.Dote?.Id)) ?? d?.Dote)
            .flatMap((dote) => dote?.Incarnum?.Descriptores_sin_alineamiento ?? [])
            .map((descriptor) => descriptor.Id);
        return {
            actitudes: actitudesDeAlineamientoBasico(this.Personaje?.Alineamiento ?? ''),
            descriptoresSinAlineamiento: Array.from(new Set(descriptores)),
        };
    }

    /** Abre el paso «Formación» con el bloque del personaje sin formación y el catálogo de fusiones. */
    private async abrirFormacionIncarnum(): Promise<void> {
        if (this.incarnumSvc && this.incarnumFusiones.length < 1) {
            try {
                this.incarnumFusiones = await firstValueFrom(this.incarnumSvc.getFusiones().pipe(take(1)));
                this.nuevoPSvc.setCatalogosIncarnum(this.incarnumCapacidad, this.incarnumFusiones, this.incarnumChakras);
            } catch {
                this.incarnumFusiones = [];
            }
        }
        this.formacionBloque = this.nuevoPSvc.getIncarnumBorrador(null);
        this.formacionAlineamiento = this.alineamientoParaFusiones();
        this.formacionAbierta = true;
    }

    /**
     * Confirma la formación de partida. Si sus fusiones o sus chakras vuelven homebrew la ficha, se pregunta antes (guía de
     * nuevo personaje, «Homebrew»); al cancelar no se aplica y se sigue en la formación. `true` si se aplicó.
     */
    onConfirmarFormacion(formacion: FormacionIncarnumDto): Promise<boolean> {
        const vacia = formacion.fusiones.length < 1 && formacion.receptaculos.length < 1;
        // Los motivos de solo la formación: los de su contexto, sin personaje (las mismas familias que cuenta la ficha).
        const motivos = motivosHomebrewPersonaje(null, this.contextoDeFormacion(vacia ? null : formacion));
        return this.confirmarSiVuelveHomebrew('Elegir la formación', motivos, () => {
            this.formacionIncarnum = vacia ? null : formacion;
            this.nuevoPSvc.setFormacionIncarnum(this.formacionIncarnum);
            this.recalcularOficialidad();
            this.continuarTrasFormacion();
        });
    }

    onSaltarFormacion(): void {
        this.formacionIncarnum = null;
        this.nuevoPSvc.setFormacionIncarnum(null);
        this.recalcularOficialidad();
        this.continuarTrasFormacion();
    }

    /** Tras la formación: los PG y la visibilidad, o, si la API la rechazó, volver a guardar con lo ya elegido. */
    private continuarTrasFormacion(): void {
        this.formacionErrorApi = null;
        if (this.formacionReintento) {
            void this.finalizarPersonajeCompleto();
            return;
        }
        this.abrirSelectorPuntosGolpe();
    }

    @Output() fusionDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesFusion(id: number): void {
        if (Number(id) > 0)
            this.fusionDetallesId.emit(Number(id));
    }

    @Output() chakraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesChakra(id: number): void {
        if (Number(id) > 0)
            this.chakraDetallesId.emit(Number(id));
    }

    /** El paso de Conjuros sale cuando tiene conjuros que elegir o ya tiene alguno (un guerrero no lo ve). */
    get pasoConConjuros(): boolean {
        return this.pasoCreacion === 'conjuros' || this.flujoConjuros.activa || (this.Personaje?.Conjuros ?? []).length > 0;
    }

    get lineaCabeceraCreacion(): string {
        return lineaPersonajeCreacion(this.Personaje);
    }

    /** Lo que se está haciendo y puede tardar («Preparando las dotes…»): lo dice el botón de seguir, apagado; si no, nada. */
    trabajo = '';

    /**
     * Hace lo que puede tardar con el botón de seguir diciéndolo (`trabajo`). Espera antes un momento, para que se pinte
     * aunque lo que venga sea todo cálculo.
     */
    private async diciendo<T>(trabajo: string, hacer: () => T | Promise<T>): Promise<T> {
        this.trabajo = trabajo;
        try {
            await new Promise((resolver) => setTimeout(resolver, 20));
            return await hacer();
        } finally {
            this.trabajo = '';
        }
    }

    get textoContinuarPaso(): string {
        return this.trabajo || textoContinuarCreacion(this.pasoCreacion, {
            conVentajas: !this.campaignForbidsAdvantages,
            conConjuros: this.pasoConConjuros,
            conFormacion: this.pasoConFormacion,
        });
    }

    /** «Ver la ficha» abre la vista previa que ya existe; en pantallas pequeñas no cabe. */
    get puedeVerFichaEnCreacion(): boolean {
        return this.razaElegida && this.isVentanaDetalleHabilitada();
    }

    /** Las cifras del paso, para su franja (un paso sin cifras no la pinta). */
    get franjaPasoCreacion(): DatoFranja[] {
        switch (this.pasoCreacion) {
            case 'plantillas':
                return [
                    { etiqueta: 'Plantillas elegidas', valor: this.plantillasSeleccionadas.length },
                    { etiqueta: 'Tipo de criatura', valor: this.tipoCriaturaSimuladaTexto },
                ];
            case 'ventajas':
                return [
                    { etiqueta: 'Puntos disponibles', valor: this.flujoVentajas.puntosDisponibles },
                    { etiqueta: 'Gastados', valor: this.flujoVentajas.puntosGastados },
                    { etiqueta: 'Te quedan', valor: this.flujoVentajas.puntosRestantes },
                    { etiqueta: 'Ventajas', valor: this.ventajasSeleccionadasCount, detalle: 'de 3' },
                ];
            case 'clases':
                return [
                    { etiqueta: 'Niveles de clase', valor: this.totalNivelesClaseActual },
                    { etiqueta: 'La que eliges', valor: this.claseSeleccionadaActual?.clase?.Nombre ?? null,
                        detalle: this.claseSeleccionadaActual ? `nivel ${this.claseSeleccionadaActual.siguienteNivel}` : null },
                    { etiqueta: 'Puntos de golpe', valor: Number(this.Personaje?.Vida) > 0 ? Number(this.Personaje.Vida) : null },
                    ...franjaIncarnum(this.incarnumBorrador),
                ];
            case 'habilidades':
                return [
                    { etiqueta: 'Puntos por repartir', valor: this.flujoHabilidades.puntosRestantes, detalle: `de ${this.flujoHabilidades.puntosTotales}` },
                    { etiqueta: 'De dónde salen', valor: this.origenHabilidadesTexto },
                    { etiqueta: 'Nivel de referencia', valor: this.flujoHabilidades.nivelPersonajeReferencia },
                ];
            case 'conjuros': {
                const entrada = this.entradaConjurosActual;
                if (!entrada)
                    return [];
                return [
                    { etiqueta: 'Clase', valor: entrada.claseObjetivo?.nombre },
                    { etiqueta: 'Nivel de lanzador', valor: `${entrada.nivelLanzadorPrevio} → ${entrada.nivelLanzadorActual}` },
                    { etiqueta: 'Poder máximo', valor: entrada.tipoLanzamiento === 'psionico' && entrada.nivelMaxPoderAccesiblePsionico >= 0 ? entrada.nivelMaxPoderAccesiblePsionico : null },
                ];
            }
            default:
                return [];
        }
    }

    mirarRaza(raza: Raza, base: Raza | null = null): void {
        this.razaMirada = raza;
        this.baseDeLaRazaMirada = base;
        this.razaMiradaAEdad = null;
        this.razaMiradaAEdadPasoId = null;
        this.errorRazaAEdad = null;
        this.pasoEdadMiradoId = null;
        this.peticionRazaAEdad++;
        this.cargandoRazaAEdad = false;
        this.olvidarAvanceMirado();
        if (razaPorEdades(raza)) {
            const paso = pasoEdadInicial(this.opcionesEdadMirada);
            if (paso)
                void this.mirarPasoEdad(paso);
        }
    }

    // PJ o PNJ (decisión del propietario del 2026-10-31, lienzo de los dragones jugables): lo primero de la creación, que
    // se puede cambiar hasta elegir la raza y se ve en la pestaña, la cabecera, la ficha y el listado.
    get tipoPersonajeCreacion(): TipoPersonaje | null {
        return this.nuevoPSvc.TipoPersonajeCreacion;
    }

    get esPnjCreacion(): boolean {
        return esPnj(this.tipoPersonajeCreacion);
    }

    /** Antes de elegir la raza y sin haber elegido qué se crea: la pantalla «¿Qué vas a crear?». */
    get eligiendoTipoPersonaje(): boolean {
        return !this.campanaFija && this.pasoCreacion === 'raza' && !this.razaElegida && !this.tipoPersonajeCreacion;
    }

    get tituloCreacion(): string {
        return tituloNuevoPersonaje(this.tipoPersonajeCreacion);
    }

    get puedeCambiarTipoPersonaje(): boolean {
        return !this.campanaFija && !this.razaElegida && !!this.tipoPersonajeCreacion;
    }

    elegirTipoPersonaje(tipo: TipoPersonaje): void {
        if (!this.nuevoPSvc.elegirTipoPersonaje(tipo))
            return;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        // Un PJ no avanza por DG: vuelve a los de su raza.
        if (!this.esPnjCreacion)
            this.olvidarAvanceMirado();
        // Con el otro tipo cambian las edades que se pueden elegir: si la que se mira ya no vale, la primera que sí.
        if (this.razaMirada && razaPorEdades(this.razaMirada)) {
            const paso = pasoEdadInicial(this.opcionesEdadMirada, this.pasoEdadMiradoId);
            if (paso && paso.Id !== this.pasoEdadMiradoId)
                void this.mirarPasoEdad(paso);
        }
    }

    cambiarTipoPersonaje(): void {
        this.elegirTipoPersonaje(this.esPnjCreacion ? 'pj' : 'pnj');
    }

    /** Si la raza que se mira crece por edades (trae pasos de edad): su vista previa lleva «Categoría de edad». */
    get razaMiradaPorEdades(): boolean {
        return razaPorEdades(this.razaMirada);
    }

    /**
     * Lo que decide las edades que puede elegir: el tipo y, para un PJ, el NEP máximo de su campaña si ya se conoce (un
     * PNJ no pasa por la política, y el máster de la campaña tampoco tiene ese límite).
     */
    private get contextoEdad(): ContextoEdad {
        const tipo = this.tipoPersonajeCreacion ?? 'pj';
        return { tipo, nepMaximo: this.nepLimiteCampanaClases };
    }

    /** Las categorías de edad de la raza que se mira, con lo que puede elegir (se guardan mientras no cambie nada). */
    get opcionesEdadMirada(): OpcionCategoriaEdad[] {
        const raza = this.razaMirada;
        if (!raza || !razaPorEdades(raza))
            return [];
        const contexto = this.contextoEdad;
        const clave = `${raza.Id}|${this.baseDeLaRazaMirada?.Id ?? ''}|${contexto.tipo}|${contexto.nepMaximo ?? ''}|${raza.Pasos_edad?.length ?? 0}`;
        if (this.opcionesEdadCache.clave !== clave)
            this.opcionesEdadCache = { clave, valor: opcionesEdad(raza, contexto) };
        return this.opcionesEdadCache.valor;
    }

    private get opcionPasoEdadMirado(): OpcionPasoEdad | null {
        return this.opcionesEdadMirada.flatMap((categoria) => categoria.pasos).find((opcion) => opcion.paso.Id === this.pasoEdadMiradoId) ?? null;
    }

    /** Mira la raza a esa edad: pide sus cifras a la API y las pinta debajo (las de la petición más reciente). */
    async mirarPasoEdad(paso: PasoEdadRaza): Promise<void> {
        const raza = this.razaMirada;
        if (!raza)
            return;
        this.pasoEdadMiradoId = paso.Id;
        const peticion = ++this.peticionRazaAEdad;
        this.cargandoRazaAEdad = true;
        this.errorRazaAEdad = null;
        try {
            // Una mutada sobre una base por edades: la combinación a esa edad de la base.
            const base = this.baseDeLaRazaMirada;
            const resuelta = base
                ? await this.razaSvc.getRazaSobreBase(raza.Id, base.Id, paso.Id)
                : await this.razaSvc.getRazaEnPasoEdad(raza.Id, paso.Id);
            if (peticion !== this.peticionRazaAEdad)
                return;
            // Las edades de la raza se conservan aunque la respuesta a una edad no las traiga: Básicos limita los años con ellas.
            this.razaMiradaAEdad = {
                ...resuelta,
                Categorias_edad: (resuelta.Categorias_edad ?? []).length > 0 ? resuelta.Categorias_edad : raza.Categorias_edad,
                Pasos_edad: (resuelta.Pasos_edad ?? []).length > 0 ? resuelta.Pasos_edad : raza.Pasos_edad,
                Paso_edad: resuelta.Paso_edad ?? paso,
            };
            this.razaMiradaAEdadPasoId = paso.Id;
        } catch (error) {
            if (peticion !== this.peticionRazaAEdad)
                return;
            this.razaMiradaAEdad = null;
            this.razaMiradaAEdadPasoId = null;
            this.errorRazaAEdad = mensajeDeError(error, 'No se pudo leer la raza a esa edad.');
        } finally {
            if (peticion === this.peticionRazaAEdad)
                this.cargandoRazaAEdad = false;
        }
    }

    /** Deja de mirar la raza (y, con una mutada sobre una base por edades, su base). */
    cerrarRazaMirada(): void {
        this.razaMirada = null;
        this.baseDeLaRazaMirada = null;
        this.olvidarAvanceMirado();
    }

    /**
     * Si la vista previa lleva «DG raciales»: un PNJ de una raza con `Avance_dg` (no por edades). Con una raza mutada sobre
     * su base, el de la combinada, que lleva el de la base («DG de la raza base», lienzo «Rol: añadir DG raciales en una
     * sesión», C1; API 1.36.0).
     */
    get razaMiradaConAvanceDg(): boolean {
        return razaConAvanceDg(this.razaMirada, this.esPnjCreacion);
    }

    /** Si se mira la raza con DG añadidos (no los suyos). */
    private get mirandoAvance(): boolean {
        const base = this.razaMirada?.Avance_dg?.Dgs_base ?? 0;
        return this.razaMiradaConAvanceDg && this.dgsAvanceMirados !== null && this.dgsAvanceMirados !== base;
    }

    /** La raza avanzada que se mira, si ya llegó y es la de los DG que se miran. */
    private get razaAvanzadaMirada(): Raza | null {
        if (!this.mirandoAvance || this.cargandoRazaAvanzada || this.razaMiradaAvanzada?.Avance?.Dgs !== this.dgsAvanceMirados)
            return null;
        return this.razaMiradaAvanzada;
    }

    /** Mira la raza a esos DG: pide sus cifras a la API y las pinta debajo (las de la petición más reciente). */
    async mirarDgsAvance(dgs: number): Promise<void> {
        const raza = this.razaMirada;
        if (!raza || !this.razaMiradaConAvanceDg)
            return;
        const peticion = ++this.peticionRazaAvanzada;
        this.dgsAvanceMirados = dgs;
        this.errorRazaAvanzada = null;
        if (dgs === (raza.Avance_dg?.Dgs_base ?? 0)) {
            this.razaMiradaAvanzada = null;
            this.cargandoRazaAvanzada = false;
            return;
        }
        this.cargandoRazaAvanzada = true;
        try {
            // Con una raza mutada, la combinada sobre su base avanzada a esos DG (`dgsAvance`, API 1.36.0).
            const base = this.baseDeLaRazaMirada;
            const avanzada = base
                ? await this.razaSvc.getRazaSobreBase(raza.Id, base.Id, null, null, dgs)
                : await this.razaSvc.getRazaAvanzada(raza.Id, dgs);
            if (peticion !== this.peticionRazaAvanzada)
                return;
            this.razaMiradaAvanzada = avanzada;
        } catch (error) {
            if (peticion !== this.peticionRazaAvanzada)
                return;
            this.razaMiradaAvanzada = null;
            this.errorRazaAvanzada = mensajeDeError(error, 'No se pudo leer la raza con esos DG.');
        } finally {
            if (peticion === this.peticionRazaAvanzada)
                this.cargandoRazaAvanzada = false;
        }
    }

    private olvidarAvanceMirado(): void {
        this.dgsAvanceMirados = null;
        this.razaMiradaAvanzada = null;
        this.errorRazaAvanzada = null;
        this.cargandoRazaAvanzada = false;
        this.peticionRazaAvanzada++;
    }

    /** Lo que pinta la vista previa: la raza a la edad (o a los DG) que se mira, si ya llegó; si no, la raza. */
    get razaVistaPrevia(): Raza | null {
        return this.razaMiradaAEdad ?? this.razaAvanzadaMirada ?? this.razaMirada;
    }

    /**
     * Si la raza que se mira lleva una clase (la que la tiene como `Mutacion`): el aviso de que se juega con ella desde el
     * 1.er nivel o, si es su progresión por pasos, en qué niveles la toma (`avisoRazaConClase`). `null` si no.
     */
    get avisoClaseDeMonstruoRazaMirada(): string | null {
        const clase = this.razaMirada ? this.nuevoPSvc.claseDeRaza(this.razaMirada.Id) : null;
        return clase ? avisoRazaConClase(clase) : null;
    }

    /**
     * La clase que el personaje tiene que tomar ahora (la de su raza en el 1.er nivel o en su paso, o una progresión obligatoria sin
     * terminar), con el porqué: el paso de clases solo enseña esa. `null` si puede tomar cualquiera.
     */
    get avisoClaseObligada(): string | null {
        return this.nuevoPSvc.claseObligadaActual()?.motivo ?? null;
    }

    /**
     * El tope de NEP de la campaña (`TopeNepCampana`): `null` sin campaña, sin tope o con un PNJ (no sigue la política).
     * Para su máster es `saltable`: ve lo que no cabe, marcado. Lo miran las razas, las plantillas y las clases.
     */
    private get topeNepCampana(): TopeNepCampana | null {
        const politica = this.selectedCampaignPolicyResolved ? this.effectiveSelectedCampaignPolicy : null;
        if (!politica)
            return null;
        // El NEP con el que se empieza no pasa del máximo (lo comprueba la API al guardar la campaña).
        const inicial = this.normalizarCampaignMaxNep(politica.nepInicialPersonajeNuevo);
        const maximo = inicial ?? this.normalizarCampaignMaxNep(politica.nepMaximoPersonajeNuevo);
        const sinEpicos = !permiteNivelesEpicos(politica);
        return maximo === null && !sinEpicos
            ? null
            : { maximo, sinEpicos, saltable: this.isSelectedCampaignActiveMaster, ...(inicial !== null ? { inicial: true } : {}) };
    }

    /** El límite de NEP de la campaña con esa penalización de PX, si lo tiene que cumplir. */
    private limiteNepCampana(penalizacion?: PenalizacionExperiencia): LimiteNepCampana | null {
        const limite = this.nepLimiteCampanaClases;
        return limite === null
            ? null
            : limiteNepConPenalizacion(limite, penalizacion ?? this.nuevoPSvc.penalizacionExperiencia(), this.topeNepCampana?.inicial);
    }

    /** Los niveles que le faltan para el NEP con el que se empieza en la campaña: hasta tenerlo no se puede terminar. */
    get faltaNepInicial(): FaltaPaso | null {
        const texto = textoFaltaParaElNepInicial(this.limiteNepCampana(), toInt(this.Personaje?.NEP));
        return texto ? { texto } : null;
    }

    /** El límite de NEP de la campaña si lo tiene que cumplir: su máster se lo salta (`overrideReglasCampana`), como en la API. */
    private get nepLimiteCampanaClases(): number | null {
        const tope = this.topeNepCampana;
        return tope && !tope.saltable ? tope.maximo : null;
    }

    /** Las plantillas del catálogo por su id, para el NEP de las que da una raza. */
    private get plantillasPorId(): ReadonlyMap<number, Plantilla> {
        if (this.plantillasPorIdCache.de !== this.plantillasCatalogo)
            this.plantillasPorIdCache = {
                de: this.plantillasCatalogo,
                valor: new Map(this.plantillasCatalogo.map((plantilla) => [toInt(plantilla.Id), plantilla])),
            };
        return this.plantillasPorIdCache.valor;
    }

    /** Lo que la campaña admite en el listado de razas, por su NEP y por sus manuales (el mismo objeto mientras no cambie nada). */
    get limitesRazas(): LimitesRazas | null {
        const tope = this.topeNepCampana;
        const plantillas = this.plantillasPorId;
        const manuales = this.manualesCampana;
        const clave = JSON.stringify(tope);
        const cache = this.limitesRazasCache;
        if (cache.clave !== clave || cache.plantillas !== plantillas || cache.manuales !== manuales)
            this.limitesRazasCache = {
                clave, plantillas, manuales,
                valor: tope || manuales ? {
                    ocultar: !this.isSelectedCampaignActiveMaster,
                    marca: (raza) => unirMarcas(marcaFueraDelTope(tope, nepMinimoDeRaza(raza, plantillas)), manuales?.marca(raza)),
                } : null,
            };
        return this.limitesRazasCache.valor;
    }

    /** «NEP 8 (máximo 3)» o «Manual no admitido» de la raza que mira, si no la admite la campaña y se lo puede saltar; `''` si la admite. */
    get marcaRazaMirada(): string {
        const raza = this.razaVistaPrevia;
        if (!raza)
            return '';
        return this.razaMiradaPorEdades ? this.manualesCampana?.marca(raza) ?? '' : this.limitesRazas?.marca(raza) ?? '';
    }

    /**
     * Si la campaña no deja pasar de NEP 20 (`permitirNivelesEpicos: false`; reglas épicas, tanda 1): no con un PNJ (no
     * sigue la política) ni para su máster, que se lo salta, como el límite de NEP y como la API.
     */
    private get sinNivelesEpicosCampana(): boolean {
        const tope = this.topeNepCampana;
        return !!tope && tope.sinEpicos && !tope.saltable;
    }

    /** El rasgo que es la línea de sangre del personaje, o `null`. */
    get lineaDeSangre(): RacialDetalle | null {
        return this.nuevoPSvc.lineaDeSangreActual();
    }

    /** Si puede elegir una: lo dice la campaña (`permitirLineasDeSangre`), salvo a un PNJ o a su máster, como en la API. */
    get lineasDeSangrePermitidas(): boolean {
        return this.isSelectedCampaignActiveMaster || permiteLineasDeSangre(this.effectiveSelectedCampaignPolicy);
    }

    /** Sin permiso, solo si ya tiene una (para quitarla). */
    get ofreceLineaDeSangre(): boolean {
        return this.lineasDeSangrePermitidas || !!this.lineaDeSangre;
    }

    get lineaDeSangreCerrada(): boolean {
        return this.nuevoPSvc.lineaDeSangreCerrada();
    }

    /** Hasta cuándo puede dejar su siguiente nivel de línea; vacío sin línea o con todos. */
    get avisoPlazoDeLinea(): string {
        return textoProximoPlazo(this.Personaje?.Linea_de_sangre);
    }

    elegirLineaDeSangre(linea: RacialDetalle | null): void {
        if (!this.nuevoPSvc.elegirLineaDeSangre(linea))
            return;
        this.recalcularOficialidad();
        this.recalcularClasesVisibles();
    }

    /** El NEP máximo efectivo del paso de clases (o, a su máster, el de inicio), con la penalización de PX que ya tiene (`textoLimiteNepCampana`). */
    get avisoLimiteNepClases(): string {
        const tope = this.topeNepCampana;
        // A quien lo tiene que cumplir se lo dice el pie (`faltaNepInicial`).
        if (tope?.inicial && !tope.saltable)
            return '';
        const limite = tope?.inicial
            ? limiteNepConPenalizacion(tope.maximo, this.nuevoPSvc.penalizacionExperiencia(), true)
            : this.limiteNepCampana();
        return textoLimiteNepCampana(limite, toInt(this.Personaje?.NEP));
    }

    /** La raza que elige el botón del pie: en una raza por edades, la resuelta a un paso que puede elegir. */
    get razaParaElegir(): Raza | null {
        if (!this.razaMirada || this.motivoRazaSoloPnjMirada)
            return null;
        // Un PNJ con DG añadidos: la raza a esos DG, cuando llegue.
        if (this.mirandoAvance)
            return this.razaAvanzadaMirada;
        if (!this.razaMiradaPorEdades)
            return this.razaMirada;
        const opcion = this.opcionPasoEdadMirado;
        if (!opcion || opcion.bloqueado || this.cargandoRazaAEdad || this.razaMiradaAEdadPasoId !== opcion.paso.Id)
            return null;
        return this.razaMiradaAEdad;
    }

    /**
     * El máster que se salta las reglas de su campaña (`overrideReglasCampana`) puede elegir para un PJ una edad sin ajuste,
     * y el personaje queda homebrew (contrato de los dragones jugables). La campaña se elige en Básicos: hace falta que
     * dirija alguna (o, si ya está elegida, que sea su máster).
     */
    get puedeElegirEdadSinAjusteIgualmente(): boolean {
        if (this.esPnjCreacion)
            return false;
        if (this.hasSelectedCampaignContext)
            return this.esMasterDeLaCampanaElegida;
        return campanasQueDirige(this.Campanas).length > 0;
    }

    /** La raza resuelta a una edad sin ajuste que el máster puede elegir igualmente para un PJ; `null` si no es el caso. */
    get razaParaElegirIgualmente(): Raza | null {
        if (!this.razaMirada || !this.razaMiradaPorEdades || !this.puedeElegirEdadSinAjusteIgualmente)
            return null;
        const opcion = this.opcionPasoEdadMirado;
        if (!opcion || !opcion.bloqueado || !opcion.saltable || this.cargandoRazaAEdad || this.razaMiradaAEdadPasoId !== opcion.paso.Id)
            return null;
        return this.razaMiradaAEdad;
    }

    /** «Elegir Dragón rojo (adulto) igualmente». */
    get textoElegirRazaIgualmente(): string {
        return `Elegir ${razaConEdad(this.razaMirada?.Nombre, this.opcionPasoEdadMirado?.paso.Categoria.Nombre)} igualmente`;
    }

    /**
     * Elige para un PJ una edad sin ajuste, con el aviso de homebrew de siempre (como una plantilla sin sus requisitos). En
     * Básicos solo valdrán las campañas que dirige, y la creación manda `overrideReglasCampana`.
     */
    async elegirRazaMiradaIgualmente(): Promise<void> {
        const raza = this.razaParaElegirIgualmente;
        const opcion = this.opcionPasoEdadMirado;
        if (!raza || !opcion)
            return;
        const titulo = `Elegir ${razaConEdad(this.razaMirada?.Nombre, opcion.paso.Categoria.Nombre)} como personaje jugador`;
        // Se pregunta siempre (es una excepción del máster); si la raza también es homebrew, va en el mismo aviso.
        const motivos = motivosQueConfirmar([opcion.motivo, AVISO_EDAD_SIN_AJUSTE_MASTER, motivoHomebrew('raza', raza)], false);
        if (!await confirmarEleccionHomebrew(titulo, motivos) || this.razaParaElegirIgualmente !== raza)
            return;
        this.seleccionarRaza(raza);
    }

    /** Los DG de la base que se miran en una raza mutada que avanza su base: los elegidos o, sin elegir, los suyos. */
    get dgsBaseMirados(): number {
        return this.dgsAvanceMirados ?? this.razaMirada?.Avance_dg?.Dgs_base ?? 0;
    }

    /** «DG raciales»; con una raza mutada, «DG de la raza base · Gárgola» (lienzo C1). */
    get tituloAvanceDgMirado(): string {
        return this.baseDeLaRazaMirada ? `DG de la raza base · ${this.baseDeLaRazaMirada.Nombre}` : 'DG raciales';
    }

    /** «Elegir Dragón rojo (joven) y continuar». */
    get textoElegirRaza(): string {
        if (!this.razaMirada)
            return 'Elegir y continuar';
        // «Elegir Engendro vampírico (Gárgola, 6 DG) y continuar»: con una raza mutada que avanza su base, la base y sus DG.
        if (this.baseDeLaRazaMirada && this.razaMiradaConAvanceDg)
            return `Elegir ${this.razaMirada.Nombre} (${this.baseDeLaRazaMirada.Nombre}, ${this.dgsBaseMirados} DG) y continuar`;
        if (this.mirandoAvance)
            return `Elegir ${razaConDgs(this.razaMirada.Nombre, this.razaAvanzadaMirada?.Avance)} y continuar`;
        const categoria = this.razaMiradaPorEdades ? this.opcionPasoEdadMirado?.paso.Categoria.Nombre : null;
        return `Elegir ${razaConEdad(this.razaMirada.Nombre, categoria)} y continuar`;
    }

    /** La nota del pie del paso Raza y si es un aviso (por qué no se puede elegir). */
    get notaPieRaza(): { texto: string; aviso: boolean; } {
        if (!this.razaMirada)
            return { texto: 'Pulsa una raza para verla a la derecha antes de elegirla.', aviso: false };
        const soloPnj = this.motivoRazaSoloPnjMirada;
        if (soloPnj)
            return { texto: soloPnj, aviso: true };
        if (this.mirandoAvance && this.errorRazaAvanzada)
            return { texto: this.errorRazaAvanzada, aviso: true };
        if (this.razaMiradaPorEdades) {
            if (this.errorRazaAEdad)
                return { texto: this.errorRazaAEdad, aviso: true };
            const opcion = this.opcionPasoEdadMirado;
            if (opcion?.bloqueado)
                return {
                    texto: opcion.saltable && this.puedeElegirEdadSinAjusteIgualmente
                        ? `${opcion.motivo} Como máster puedes elegirla igualmente: será homebrew y solo podrás guardarlo en una campaña que dirijas.`
                        : `${opcion.motivo ?? ''}`,
                    aviso: true,
                };
            if (!opcion)
                return { texto: 'Esta raza no tiene ninguna edad que puedas elegir como personaje jugador; créala como PNJ.', aviso: true };
            if (this.baseDeLaRazaMirada)
                return { texto: `Sobre ${this.baseDeLaRazaMirada.Nombre}: elige la edad de la raza base; cuentan sus DG y su ajuste con los de la mutación.`, aviso: false };
            return this.esPnjCreacion
                ? { texto: 'Creando un PNJ: todas las edades, sin la política de la campaña.', aviso: false }
                : { texto: 'Las edades sin ajuste de nivel solo se eligen creando un PNJ.', aviso: false };
        }
        if (this.baseDeLaRazaMirada && this.razaMiradaConAvanceDg)
            return { texto: `Sobre ${this.baseDeLaRazaMirada.Nombre}: elige los DG de la raza base.`, aviso: false };
        if (this.marcaRazaMirada)
            return { texto: comoMaster(this.marcaRazaMirada), aviso: true };
        return { texto: 'Elígela con «Elegir y continuar». Un paso hecho no se puede deshacer.', aviso: false };
    }

    /**
     * Por qué no puede tomar la raza que mira si es solo de PNJ: un PJ, nunca; un PNJ, si no dirige ninguna campaña (fase
     * 5, tanda 3b). `null` si puede.
     */
    get motivoRazaSoloPnjMirada(): string | null {
        return motivoRazaSoloPnj(this.razaMirada, this.tipoPersonajeCreacion)
            ?? motivoRazaSoloPnjSinCampana(this.razaMirada, this.tipoPersonajeCreacion, this.dirigeAlgunaCampana);
    }

    /** Si dirige alguna campaña; `null` mientras se cargan. */
    get dirigeAlgunaCampana(): boolean | null {
        if (this.campanasLoading)
            return null;
        return campanasQueDirige(this.Campanas).length > 0;
    }

    /** El listado de razas esconde las solo de PNJ (siguen buscables) a un PJ y al PNJ de quien no dirige ninguna campaña. */
    get ocultarRazasSoloPnj(): boolean {
        return !this.esPnjCreacion || this.dirigeAlgunaCampana === false;
    }

    /** «Elegir y continuar»; una raza homebrew, tras confirmarlo (elegir raza empieza la ficha: no hay homebrew de antes). */
    elegirRazaMirada(): Promise<boolean> {
        const raza = this.razaParaElegir;
        if (!raza)
            return Promise.resolve(false);
        return this.confirmarSiVuelveHomebrew(`Elegir ${raza.Nombre}`, [motivoHomebrew('raza', raza)], () => this.seleccionarRaza(raza), false);
    }

    verFichaEnCreacion(): void {
        if (!this.puedeVerFichaEnCreacion)
            return;
        this.nuevoPSvc.refrescarDerivadasPreviewNuevoPersonaje();
        this.ventanaDetalleAbierta = true;
    }

    constructor(
        private auth: Auth,
        private nuevoPSvc: NuevoPersonajeService,
        private campanaSvc: CampanaService,
        private alineamientoSvc: AlineamientoService,
        private claseSvc: ClaseService,
        private conjuroSvc: ConjuroService,
        private escSvc: EscuelaConjurosService,
        private disSvc: DisciplinaConjurosService,
        private razaSvc: RazaService,
        private plantillaSvc: PlantillaService,
        private ventajaSvc: VentajaService,
        private habilidadSvc: HabilidadService,
        private idiomaSvc: IdiomaService,
        private doteSvc: DoteService,
        private enemigoPredilectoSvc: EnemigoPredilectoService,
        private armaSvc: ArmaService,
        private armaduraSvc: ArmaduraService,
        private grupoArmaSvc: GrupoArmaService,
        private grupoArmaduraSvc: GrupoArmaduraService,
        private dominioSvc: DominioService,
        private regionSvc: RegionService,
        private deidadSvc: DeidadService,
        private tipoCriaturaSvc: TipoCriaturaService,
        private monstruoSvc: MonstruoService,
        private especialSvc: EspecialService,
        private personajeSvc: PersonajeService,
        private fichasDescargaBgSvc: FichasDescargaBackgroundService,
        private userSvc: UserService,
        private userProfileNavigationSvc: UserProfileNavigationService,
        private listaPersonajesSvc?: ListaPersonajesService,
        private equipoSvc?: EquipoService,
        private tamanoSvc?: TamanoService,
        private subtipoSvc?: SubtipoService,
        private razaCatalogosSvc?: RazaCatalogosService,
        private incarnumSvc?: IncarnumService,
        private trucoSvc?: TrucoService,
        private conjuroCatalogosSvc?: ConjuroCatalogosService,
        private manualSvc?: ManualService,
    ) {
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
    }

    ngOnInit(): void {
        void this.inicializarComponente();
    }

    ngOnDestroy(): void {
        this.selectores.cerrar();
        this.nuevoPSvc.persistirBorradorLocalAhora();
        this.nuevoPSvc.desactivarPersistenciaBorradorLocal();
        this.campanasSub?.unsubscribe();
        this.iniciosSub?.unsubscribe();
        this.plantillasSub?.unsubscribe();
        this.ventajasSub?.unsubscribe();
        this.desventajasSub?.unsubscribe();
        this.habilidadesSub?.unsubscribe();
        this.habilidadesCustomSub?.unsubscribe();
        this.idiomasSub?.unsubscribe();
        this.armasSub?.unsubscribe();
        this.especialesSub?.unsubscribe();
        this.armadurasSub?.unsubscribe();
        this.gruposArmasSub?.unsubscribe();
        this.gruposArmadurasSub?.unsubscribe();
        this.razasSub?.unsubscribe();
        this.clasesSub?.unsubscribe();
        this.dotesSub?.unsubscribe();
        this.dominiosSub?.unsubscribe();
        this.regionesSub?.unsubscribe();
        this.enemigosPredilectosSub?.unsubscribe();
        this.deidadesSub?.unsubscribe();
        this.tiposCriaturaSub?.unsubscribe();
        this.alineamientosBasicosSub?.unsubscribe();
        this.catalogosCifrasSubs.forEach((sub) => sub.unsubscribe());
        this.restaurarChatTrasModalCaracteristicas();
    }

    ngDoCheck(): void {
        const hayAlgo = !!this.campanaFija && this.razaElegida && !toPositiveInt(this.Personaje.Id);
        if (hayAlgo === this.hayAlgoSinGuardar)
            return;
        this.hayAlgoSinGuardar = hayAlgo;
        this.sinGuardar.emit(hayAlgo);
    }

    @HostListener('document:keydown.escape', ['$event'])
    alPulsarEscape(evento: Event): void {
        if (!this.reglasAbiertas)
            return;
        evento.preventDefault();
        this.reglasAbiertas = false;
    }

    @HostListener('window:beforeunload')
    onBeforeUnload(): void {
        this.nuevoPSvc.persistirBorradorLocalAhora();
    }

    private async inicializarComponente(): Promise<void> {
        this.uidDeLaCreacion = this.obtenerUidSesionActiva();
        const uid = this.claveDelBorrador;
        let restauracion: 'none' | 'restored' | 'reset' | 'opened-existing' = 'none';
        if (uid.length > 0) {
            restauracion = await this.resolverRestauracionBorradorSiAplica(uid);
            if (restauracion === 'opened-existing')
                return;
        }

        this.nuevoPSvc.refrescarDerivadasPreviewNuevoPersonaje();
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        if (this.campanaFija && !this.tipoPersonajeCreacion)
            this.elegirTipoPersonaje('pj');
        // Un borrador de antes de elegir PJ o PNJ que ya tiene la raza era un personaje jugador.
        if (this.razaElegida && !this.Personaje.tipo)
            this.Personaje.tipo = 'pj';
        this.sincronizarOwnerUidEnCreacion();
        this.normalizarDeidadSeleccionada();
        this.normalizarRegionSeleccionada();
        this.nuevoPSvc.sincronizarConfigGeneradorDesdeCuenta().catch(() => undefined);
        this.normalizarAlineamientoSeleccionado();
        this.sincronizarTabConPaso();
        this.recalcularOficialidad();
        this.rederivarVistaDetalleTrasRestauracion(restauracion);
        this.cargarCampanas();
        this.cargarRazasCatalogo();
        this.cargarPlantillas();
        this.cargarVentajasDesventajas();
        this.cargarHabilidadesBase();
        this.cargarHabilidadesCustom();
        this.cargarIdiomas();
        this.cargarArmas();
        this.cargarEspeciales();
        this.cargarArmaduras();
        this.cargarGruposArmas();
        this.cargarGruposArmaduras();
        this.cargarDominios();
        this.cargarRegiones();
        this.cargarEnemigosPredilectos();
        this.cargarDeidades();
        this.cargarClases();
        this.cargarDotes();
        this.cargarTiposCriatura();
        this.cargarCatalogosCifras();
        this.cargarAlineamientosBasicos();
        this.cargarCatalogosIncarnum();
        this.cargarEnergias();
        if (uid.length > 0)
            this.nuevoPSvc.activarPersistenciaBorradorLocal(uid);
        // «Crear PNJ con clases» del detalle de un monstruo: al abrirse y, ya abierta, cada vez que se pida.
        this.iniciosSub = this.nuevoPSvc.iniciosPedidos$.subscribe(() => void this.atenderInicioPedido());
        void this.atenderInicioPedido();
    }

    /**
     * «Crear PNJ con clases» (fase 5, tanda 3b): un PNJ con la raza enlazada al monstruo ya elegida, y la campaña por
     * elegir en Básicos (si solo dirige una, puesta). Con otra creación ya empezada (la raza elegida), no la pisa: lo dice.
     */
    private async atenderInicioPedido(): Promise<void> {
        const inicio = this.nuevoPSvc.tomarInicioPedido();
        if (!inicio)
            return;
        if (this.razaElegida) {
            await Swal.fire({
                icon: 'info',
                title: 'Ya estás creando un personaje',
                text: `Termínalo o cierra su pestaña antes de crear el PNJ de ${inicio.nombre}.`,
                showConfirmButton: true,
            });
            return;
        }
        this.elegirTipoPersonaje('pnj');
        let raza: Raza | null = null;
        try {
            raza = await firstValueFrom((await this.razaSvc.getRaza(inicio.idRaza)).pipe(take(1)));
        } catch {
            return;
        }
        if (!raza || this.razaElegida)
            return;
        this.mirarRaza(raza);
        // Una raza que avanza por DG se mira a los DG que traiga el inicio y espera, como la de edades, a que se elija en
        // su vista previa; las demás se eligen ya.
        if (this.razaMiradaConAvanceDg) {
            if (toInt(inicio.dgs) > 0)
                await this.mirarDgsAvance(toInt(inicio.dgs));
            return;
        }
        if (this.razaParaElegir === raza)
            await this.elegirRazaMirada();
    }

    /**
     * El PNJ de una raza solo de PNJ va en una campaña que dirija (tanda 3b): si solo dirige una y aún no hay campaña, se
     * pone esa.
     */
    private ponerLaUnicaCampanaQueDirige(): void {
        if (!this.esPnjCreacion || !this.razaSoloPnjElegida || this.hasSelectedCampaignContext)
            return;
        const suyas = campanasQueDirige(this.Campanas);
        if (suyas.length !== 1)
            return;
        this.elegirCampana(suyas[0].Id);
    }

    get flujo() {
        return this.nuevoPSvc.EstadoFlujo;
    }

    get caracteristicasGeneradas(): boolean {
        return this.flujo.caracteristicasGeneradas;
    }

    get modalCaracteristicasAbierto(): boolean {
        return this.flujo.modalCaracteristicasAbierto;
    }

    get tituloVentanaDetalle(): string {
        const nombre = `${this.Personaje?.Nombre ?? ''}`.trim();
        return `${nombre.length > 0 ? nombre : 'Sin nombre'} - En creación`;
    }

    get razaElegida(): boolean {
        return this.nuevoPSvc.RazaSeleccionada !== null;
    }

    get razaSeleccionada(): Raza | null {
        return this.nuevoPSvc.RazaSeleccionada;
    }

    get plantillasSeleccionadas(): Plantilla[] {
        return this.flujo.plantillas.seleccionadas;
    }

    get plantillasOtorgadasRazaPendientes() {
        return this.flujo.plantillas.otorgadasRazaPendientes ?? [];
    }

    get puedeLimpiarSeleccionPlantillas(): boolean {
        return this.plantillasSeleccionadas
            .some((plantilla) => !this.esPlantillaConfirmada(plantilla));
    }

    get tipoCriaturaSimuladaTexto(): string {
        return `${this.Personaje?.Tipo_criatura?.Nombre ?? this.flujo.plantillas.tipoCriaturaSimulada.Nombre ?? '-'}`;
    }

    get mostrarTipoCriaturaResultante(): boolean {
        const raza = this.razaSeleccionada;
        if (!raza)
            return false;

        const tipoBaseId = Number(raza.Tipo_criatura?.Id ?? 0);
        const tipoSimuladoId = Number(this.Personaje?.Tipo_criatura?.Id ?? 0);

        if (!Number.isFinite(tipoBaseId) || !Number.isFinite(tipoSimuladoId))
            return false;

        return tipoBaseId > 0 && tipoSimuladoId > 0 && tipoBaseId !== tipoSimuladoId;
    }

    get manualesPlantillas(): string[] {
        const manuales = this.plantillasCatalogo
            .map(p => p.Manual?.Nombre ?? '')
            .filter(nombre => nombre.trim().length > 0);
        return ['Cualquiera', ...Array.from(new Set(manuales)).sort(compararTexto)];
    }

    get mostrarBloquePlantillas(): boolean {
        return this.caracteristicasGeneradas;
    }

    get flujoVentajas() {
        return this.flujo.ventajas;
    }

    get flujoHabilidades() {
        return this.flujo.habilidades;
    }

    get origenHabilidadesTexto(): string {
        const origen = this.flujoHabilidades?.origen;
        if (!origen)
            return '-';

        if (origen === 'raza_dg') {
            const nombreRaza = `${this.razaSeleccionada?.Nombre ?? ''}`.trim();
            return nombreRaza.length > 0 ? nombreRaza : 'Raza';
        }

        if (origen === 'plantilla_dg') {
            const plantillasConDg = this.plantillasSeleccionadas
                .filter((plantilla) => dgsDePlantilla(plantilla) > 0);
            if (plantillasConDg.length === 1) {
                const nombrePlantilla = `${plantillasConDg[0]?.Nombre ?? ''}`.trim();
                return nombrePlantilla.length > 0 ? nombrePlantilla : 'Plantilla';
            }
            return 'Plantillas';
        }

        if (origen === 'clase_nivel')
            return 'Nivel';

        if (origen === 'companero_dg' && this.flujoHabilidades?.mascotaDg === 'montura')
            return `${this.nuevoPSvc.getTextosDeLaMascota('montura').etiqueta}: ${`${this.nuevoPSvc.PersonajeCreacion.Monturas?.[0]?.Nombre ?? ''}`.trim()
                || this.nuevoPSvc.getTextosDeLaMascota('montura').que}`;
        if (origen === 'companero_dg')
            return `Compañero: ${`${this.nuevoPSvc.PersonajeCreacion.Companeros?.[0]?.Nombre ?? ''}`.trim() || 'compañero animal'}`;

        return `${origen}`;
    }

    get habilidadesOrdenadas(): Personaje['Habilidades'] {
        const visibles = [...this.nuevoPSvc.getHabilidadesSesion()]
            .filter((habilidad) => !this.esNombreHabilidadOcultaEnTabla(`${habilidad?.Nombre ?? ''}`));
        return visibles.sort((a, b) => {
            const customA = !!a?.Custom;
            const customB = !!b?.Custom;
            if (customA !== customB)
                return customA ? 1 : -1;
            return compararTexto(a?.Nombre, b?.Nombre);
        });
    }

    get puedeContinuarHabilidades(): boolean {
        return this.nuevoPSvc.puedeCerrarDistribucionHabilidades();
    }

    /** Lo que falta en Habilidades: los puntos por repartir y la especialidad por elegir, a cuya fila lleva. */
    get faltaHabilidades(): FaltaPaso | null {
        return faltaDelReparto(this.nuevoPSvc.faltaParaCerrarHabilidades(), 'extra');
    }

    readonly idFilaHabilidad = idFilaHabilidad;

    get flujoConjuros() {
        return this.nuevoPSvc.getConjurosSesionActual();
    }

    get entradaConjurosActual(): ConjurosSesionStateEntrada | null {
        const sesion = this.flujoConjuros;
        if (!sesion.activa || sesion.entradas.length < 1)
            return null;
        const indice = Number(sesion.indiceEntradaActual ?? 0);
        return sesion.entradas[indice] ?? sesion.entradas[0] ?? null;
    }

    get conjurosDisponiblesActuales(): Conjuro[] {
        return this.nuevoPSvc.filtrarConjurosDisponibles(this.filtroConjurosTexto, this.filtroConjurosNivel, this.incluirHomebrewConjurosEfectivo);
    }

    /** Con la ficha ya homebrew se ofrecen todos; si no, los homebrew solo con «También homebrew». */
    get incluirHomebrewConjurosEfectivo(): boolean {
        return this.homebrewForzado || this.incluirHomebrewConjuros;
    }

    /** Si la entrada de conjuros abierta tiene homebrew que una ficha oficial puede pedir (el chip «También homebrew»). */
    get hayConjurosHomebrewQuePedir(): boolean {
        return (this.entradaConjurosActual?.elegiblesHomebrewIds ?? []).length > 0;
    }

    alternarHomebrewConjuros(): void {
        if (this.homebrewForzado)
            return;
        this.incluirHomebrewConjuros = !this.incluirHomebrewConjuros;
    }

    get conjurosSeleccionadosActuales(): Conjuro[] {
        const entrada = this.entradaConjurosActual;
        if (!entrada)
            return [];
        const ids = new Set<number>([
            ...(entrada.autoadicionadosIds ?? []),
            ...(entrada.seleccionadosIds ?? []),
        ].map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0));
        return Array.from(ids)
            .map((id) => this.catalogoConjuros.find((conjuro) => Number(conjuro?.Id) === id)
                ?? (this.Personaje?.Conjuros ?? []).find((conjuro) => Number(conjuro?.Id) === id)
                ?? {
                    Id: id,
                    Nombre: `Conjuro ${id}`,
                } as Conjuro)
            .sort((a, b) => {
                const nivelA = Number(entrada.nivelesPorConjuro?.[Number(a?.Id)] ?? 0);
                const nivelB = Number(entrada.nivelesPorConjuro?.[Number(b?.Id)] ?? 0);
                if (nivelA !== nivelB)
                    return nivelA - nivelB;
                return compararTexto(a?.Nombre, b?.Nombre);
            });
    }

    get nivelesConjurosDisponibles(): number[] {
        const entrada = this.entradaConjurosActual;
        if (!entrada)
            return [];
        const visibles = new Set(idsElegiblesDeEntrada(entrada, this.incluirHomebrewConjurosEfectivo));
        return Object.entries(entrada.nivelesPorConjuro ?? {})
            .filter(([id]) => visibles.has(Number(id)))
            .map(([, nivel]) => Number(nivel))
            .filter((nivel) => Number.isFinite(nivel) && nivel >= 0)
            .filter((nivel, index, lista) => lista.indexOf(nivel) === index)
            .sort((a, b) => a - b);
    }

    get mensajeProgresoConjuros(): string {
        const entrada = this.entradaConjurosActual;
        if (!entrada)
            return '';

        // El libro del mago añade solos los de nivel 0 y le deja elegir los demás.
        if (entrada.autoadicion && !entrada.seleccionManual)
            return `Se añadirán automáticamente ${entrada.autoadicionadosIds.length} conjuros.`;
        if (entrada.sinElegibles)
            return 'No hay conjuros elegibles para este avance.';
        if (!entrada.seleccionManual)
            return 'Este avance no otorga nuevos conjuros conocidos.';

        if (Number(entrada.idDote ?? 0) > 0)
            return mensajeConjurosDeDote(entrada);
        if (Number(entrada.cupoInicial?.total ?? 0) > 0) {
            const pendiente = Number(entrada.cupoPendiente?.total ?? 0);
            return `Te quedan ${pendiente} conjuros por elegir.`;
        }

        const pendientesPorNivel = Object.keys(entrada.cupoPendiente?.porNivel ?? {})
            .map((nivel) => Number(nivel))
            .filter((nivel) => Number.isFinite(nivel) && nivel >= 0)
            .sort((a, b) => a - b)
            .map((nivel) => `${entrada.cupoPendiente.porNivel[nivel]} de nivel ${nivel}`)
            .join(', ');
        return pendientesPorNivel.length > 0
            ? `Te quedan ${pendientesPorNivel}.`
            : 'Selección de conjuros completada.';
    }

    get puedeContinuarConjuros(): boolean {
        return this.nuevoPSvc.puedeCerrarSesionConjuros();
    }

    get manualesClases(): string[] {
        const manuales = this.catalogoClases
            .map((clase) => `${clase?.Manual?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);
        return ['Cualquiera', ...Array.from(new Set(manuales)).sort(compararTexto)];
    }

    /** Las clases que enseña el paso de clases, con los filtros y lo que tiene ahora el personaje. */
    get clasesListadoFiltrado(): ClaseListadoItem[] {
        if (this.clasesPorRecalcular) {
            this.clasesPorRecalcular = false;
            this.clasesListado = this.nuevoPSvc.enUnaPasada(() => this.clasesVisibles());
        }
        return this.clasesListado;
    }

    get claseSeleccionadaActual(): ClaseListadoItem | null {
        if (this.claseSeleccionadaId === null)
            return null;
        return this.clasesListadoFiltrado.find((item) => Number(item.clase.Id) === Number(this.claseSeleccionadaId)) ?? null;
    }

    /** «Elegir Guerrero 2 y continuar», o lo que se está haciendo. */
    get textoElegirClase(): string {
        const mirada = this.claseSeleccionadaActual;
        return this.trabajo || `Elegir ${mirada ? `${mirada.clase.Nombre} ${mirada.siguienteNivel} ` : ''}y continuar`;
    }

    get puedeAplicarClaseSeleccionada(): boolean {
        const seleccionada = this.claseSeleccionadaActual;
        return !!seleccionada && seleccionada.puedeAplicarse;
    }

    get mostrarInfoRecomendacionesClase(): boolean {
        const autoReparto = this.Personaje?.Auto_reparto;
        if (!autoReparto || autoReparto.version !== 'quiz_v1')
            return false;
        if (autoReparto.aplicadoAutomaticamente !== true)
            return false;
        if (!autoReparto.recomendacion)
            return false;
        return this.totalNivelesClaseActual <= 0;
    }

    get incluirHomebrewClasesEfectivo(): boolean {
        return this.homebrewForzado || this.incluirHomebrewClases;
    }

    get mostrarColumnaHomebrewClases(): boolean {
        return this.personajeNoOficial || this.incluirHomebrewClases;
    }

    /** La campaña no las permite, o ninguna es de los manuales que admite: el paso no sale. */
    get campaignForbidsAdvantages(): boolean {
        return this.effectiveSelectedCampaignPolicy?.permitirVentajasDesventajas === false
            || this.catalogoVentajas.length + this.catalogoDesventajas.length > 0
            && this.ventajasVisibles.length + this.desventajasVisibles.length < 1
            && this.ventajasElegidas().length < 1;
    }

    get ventajasTabDisabled(): boolean {
        return !this.caracteristicasGeneradas || this.campaignForbidsAdvantages;
    }

    get ventajasSeleccionadasCount(): number {
        return this.flujoVentajas.seleccionVentajas.length;
    }

    get puedeContinuarVentajas(): boolean {
        return this.nuevoPSvc.puedeContinuarDesdeVentajas() && this.idiomasPendientesSelector < 1;
    }

    /** Lo que falta en Ventajas: puntos o el idioma de una ventaja, a cuya fila lleva. */
    get faltaVentajas(): FaltaPaso | null {
        if (this.puedeContinuarVentajas)
            return null;
        if (this.flujoVentajas.hayDeficit)
            return { texto: 'Tienes déficit de puntos de ventaja. Añade desventajas o quita ventajas para continuar.' };
        const sinIdioma = this.ventajasVisibles.find((ventaja) => this.tieneIdiomaPendiente(ventaja));
        return sinIdioma
            ? { texto: `Elige el idioma de ${sinIdioma.Nombre}.`, destino: `ventaja-${sinIdioma.Id}` }
            : { texto: 'Tienes demasiadas ventajas: quita alguna.' };
    }

    get personajeNoOficial(): boolean {
        return this.Personaje.Oficial === false;
    }

    get homebrewForzado(): boolean {
        return this.personajeNoOficial;
    }

    get totalNivelesClaseActual(): number {
        return (this.Personaje?.desgloseClases ?? [])
            .reduce((acc, entrada) => acc + Math.max(0, Number(entrada?.Nivel ?? 0)), 0);
    }

    /** Los DG raciales de su raza (a su edad, en una raza por edades). */
    private get dgsRacialesCreacion(): number {
        return Math.max(
            0,
            Number(this.Personaje?.Raza?.Dgs_adicionales?.Cantidad ?? this.razaSeleccionada?.Dgs_adicionales?.Cantidad ?? 0) || 0
        );
    }

    /**
     * Si puede terminar sin niveles de clase (decisión del propietario del 2026-10-31, `puedeQuedarseSinClases`): un PNJ
     * siempre; un PJ, de una raza por edades con DG raciales a su edad o de una raza con 4 DG raciales o más. Sin clases,
     * todo sale de sus DG raciales.
     */
    get puedeTerminarSinClases(): boolean {
        return puedeQuedarseSinClases({
            tipo: this.tipoPersonajeCreacion,
            porEdades: razaPorEdades(this.razaSeleccionada) || !!this.Personaje?.CategoriaEdad,
            dgsRaciales: this.dgsRacialesCreacion,
        });
    }

    get mostrarBotonFinalizarCreacion(): boolean {
        return (this.totalNivelesClaseActual > 0 || this.puedeTerminarSinClases) && !this.faltaNepInicial;
    }

    /** «Terminar sin clases» mientras no tiene ningún nivel de clase; después, «Finalizar aquí». */
    get textoFinalizarCreacion(): string {
        return this.totalNivelesClaseActual < 1 ? 'Terminar sin clases' : 'Finalizar aquí';
    }

    /** En el paso de clases, el botón de terminar sale también desactivado si aún no puede (con su motivo). */
    get mostrarTerminarEnClases(): boolean {
        return this.mostrarBotonFinalizarCreacion || this.totalNivelesClaseActual < 1 || !!this.faltaNepInicial;
    }

    get incluirHomebrewPlantillasEfectivo(): boolean {
        return this.homebrewForzado || this.incluirHomebrewPlantillas;
    }

    get incluirHomebrewIdiomasEfectivo(): boolean {
        return this.homebrewForzado || this.incluirHomebrewIdiomas;
    }

    get ventajasVisibles(): VentajaDetalle[] {
        return this.queAdmiteLaCampana(this.catalogoVentajas);
    }

    get desventajasVisibles(): VentajaDetalle[] {
        return this.queAdmiteLaCampana(this.catalogoDesventajas);
    }

    /** Lo que se ofrece de un catálogo con los manuales de la campaña (`ManualesDeLaCampana`). */
    queAdmiteLaCampana<T extends ConManual>(catalogo: T[]): T[] {
        return this.manualesCampana?.ofrecidos(catalogo) ?? catalogo;
    }

    get idiomasSeleccionadosParaVentajas(): string[] {
        return this.Personaje.Idiomas.map(i => i.Nombre);
    }

    get idiomasSeleccionadosParaSelector(): string[] {
        const nombres = this.Personaje.Idiomas.map(i => i.Nombre);
        if (this.contextoSelectorIdioma === 'idiomasIniciales') {
            this.idiomasTemporalesSeleccionados.forEach((i) => nombres.push(i.Nombre));
        }

        const vistos = new Set<string>();
        const resultado: string[] = [];
        nombres.forEach((nombre) => {
            const clave = normalizarTexto(nombre);
            if (clave.length < 1 || vistos.has(clave))
                return;
            vistos.add(clave);
            resultado.push(nombre);
        });
        return resultado;
    }

    get idiomasPendientesSelector(): number {
        const objetivo = Math.max(0, Math.trunc(Number(this.selectorIdiomaCantidadObjetivo) || 0));
        const seleccionada = Math.max(0, Math.trunc(Number(this.selectorIdiomaCantidadSeleccionada) || 0));
        return Math.max(0, objetivo - seleccionada);
    }

    get deidadesFiltradas(): DeidadBasicosOption[] {
        this.ensureBasicosDerivedState();
        return this.basicosDerivedState.deidadesFiltradas;
    }

    get alineamientosDisponibles(): string[] {
        this.ensureBasicosDerivedState();
        return this.basicosDerivedState.alineamientosDisponibles;
    }

    get puedeContinuarBasicos(): boolean {
        return this.esTextoNoVacio(this.Personaje.Nombre)
            && this.esTextoNoVacio(this.Personaje.Genero)
            && this.esTextoNoVacio(this.Personaje.Deidad)
            && this.esTextoNoVacio(this.Personaje.Campana)
            && this.esTextoNoVacio(this.Personaje.Trama)
            && this.esTextoNoVacio(this.Personaje.Subtrama)
            && this.esNumeroValidoPositivo(this.Personaje.Edad)
            && this.esNumeroValidoPositivo(this.Personaje.Peso)
            && this.esNumeroValidoPositivo(this.Personaje.Altura)
            && !this.selectedCampaignPolicyLoading
            && !this.tieneHistoriaCampanaIncompleta
            && !this.hasCampaignBlockersForBasicos()
            && !this.motivoPnjCampana
            && !this.motivoRazaSoloPnjCampana
            && !this.motivoEdadSinAjusteCampana
            && !this.motivoEdadFueraDeCategoria;
    }

    /** Si es el máster de la campaña elegida (por su papel en la lista de campañas o, sin él, por el máster activo). */
    private get esMasterDeLaCampanaElegida(): boolean {
        const campana = this.campanaElegida;
        return campana?.CampaignRole
            ? campana.CampaignRole === 'master'
            : (!this.selectedCampaignPolicyResolved || this.isSelectedCampaignActiveMaster);
    }

    /** En una campaña, solo su máster crea PNJ (`pnj_solo_master`): el motivo si la campaña elegida no es suya. */
    get motivoPnjCampana(): string | null {
        if (!this.esPnjCreacion || !this.hasSelectedCampaignContext)
            return null;
        return this.esMasterDeLaCampanaElegida ? null : 'En una campaña, solo su máster puede crear PNJ. Elige otra campaña o «Sin campaña».';
    }

    /** Si la raza elegida (o la base de su mutada) es solo de PNJ: la de un monstruo sin ajuste de nivel (fase 5, tanda 3a). */
    get razaSoloPnjElegida(): boolean {
        return this.razaSeleccionada?.Solo_pnj === true || this.nuevoPSvc.RazaBaseSeleccionadaCompleta?.Solo_pnj === true;
    }

    /**
     * El PNJ de una raza solo de PNJ, solo en una campaña que dirija (tanda 3b): el motivo si está «Sin campaña» (las que no
     * dirige ya salen desactivadas, `campanaSoloDelMaster`). La API: `400 raza_solo_pnj_sin_campana`.
     */
    get motivoRazaSoloPnjCampana(): string | null {
        if (!this.esPnjCreacion || !this.razaSoloPnjElegida)
            return null;
        if (this.hasSelectedCampaignContext && this.esMasterDeLaCampanaElegida)
            return null;
        return `${MOTIVO_RAZA_SOLO_PNJ_CAMPANA} Elige una campaña que dirijas.`;
    }

    /** Un PJ en una edad sin ajuste de nivel (elegida igualmente en el paso Raza): homebrew y solo para el máster. */
    get pjEnEdadSinAjuste(): boolean {
        return !this.esPnjCreacion && this.Personaje?.CategoriaEdad?.jugable === false;
    }

    /**
     * Un PJ en una edad sin ajuste solo lo guarda el máster de su campaña saltándose sus reglas (`overrideReglasCampana`;
     * sin campaña, la API responde `paso_edad_no_jugable`): el motivo si no hay campaña o no es suya.
     */
    get motivoEdadSinAjusteCampana(): string | null {
        if (!this.pjEnEdadSinAjuste)
            return null;
        if (this.hasSelectedCampaignContext && this.esMasterDeLaCampanaElegida)
            return null;
        return `${MOTIVO_EDAD_SIN_AJUSTE_CAMPANA} Elige una campaña que dirijas.`;
    }

    /** Si la campaña del selector no vale (no es su máster): para un PNJ y para un PJ en una edad sin ajuste. */
    campanaSoloDelMaster(campana: Campana): boolean {
        return (this.esPnjCreacion || this.pjEnEdadSinAjuste) && !!campana?.CampaignRole && campana.CampaignRole !== 'master';
    }

    /** Lo que se lee junto a una campaña que no vale: « · solo su máster crea PNJ». */
    get textoCampanaSoloDelMaster(): string {
        return this.esPnjCreacion ? ' · solo su máster crea PNJ' : ' · solo su máster se salta la edad';
    }

    /** En una raza por edades, los años que puede tener con el paso elegido. */
    get rangoEdadCategoria(): { desde: number; hasta: number | null; } | null {
        if (!this.Personaje?.IdPasoEdad)
            return null;
        return rangoEdadPaso(this.razaSeleccionada, this.Personaje.IdPasoEdad);
    }

    /** El motivo si la edad en años no cabe en la categoría elegida (lienzo: «solo acepta los años de la categoría»). */
    get motivoEdadFueraDeCategoria(): string | null {
        const rango = this.rangoEdadCategoria;
        if (!rango || !this.esNumeroValidoPositivo(this.Personaje.Edad))
            return null;
        const edad = Number(this.Personaje.Edad);
        if (edad >= rango.desde && (rango.hasta === null || edad <= rango.hasta))
            return null;
        const categoria = nombreEdadEnFrase(this.Personaje.CategoriaEdad?.categoria?.Nombre);
        return `La edad tiene que estar ${textoRangoEdad(rango)}${categoria ? ` (${categoria})` : ''}.`;
    }

    get motivosBloqueoBasicos(): string[] {
        const motivos: string[] = [];

        if (!this.esTextoNoVacio(this.Personaje.Nombre))
            motivos.push('Debes indicar el nombre del personaje.');
        if (!this.esTextoNoVacio(this.Personaje.Genero))
            motivos.push('Debes elegir el género.');
        if (!this.esTextoNoVacio(this.Personaje.Deidad))
            motivos.push('Debes elegir una deidad o marcar que no tendrá deidad.');
        if (!this.esTextoNoVacio(this.Personaje.Campana))
            motivos.push('Debes elegir una campaña.');
        if (!this.esTextoNoVacio(this.Personaje.Trama))
            motivos.push('Debes elegir una trama.');
        if (!this.esTextoNoVacio(this.Personaje.Subtrama))
            motivos.push('Debes elegir una subtrama.');
        if (this.tieneHistoriaCampanaIncompleta)
            motivos.push('Si eliges una trama concreta para la campaña, debes elegir también una subtrama. Si no, deja la historia sin especificar por ahora.');
        if (!this.esNumeroValidoPositivo(this.Personaje.Edad))
            motivos.push('La edad debe ser un número mayor que 0.');
        if (this.motivoEdadFueraDeCategoria)
            motivos.push(this.motivoEdadFueraDeCategoria);
        if (this.motivoPnjCampana)
            motivos.push(this.motivoPnjCampana);
        if (this.motivoRazaSoloPnjCampana)
            motivos.push(this.motivoRazaSoloPnjCampana);
        if (this.motivoEdadSinAjusteCampana)
            motivos.push(this.motivoEdadSinAjusteCampana);
        if (!this.esNumeroValidoPositivo(this.Personaje.Peso))
            motivos.push('El peso debe ser un número mayor que 0.');
        if (!this.esNumeroValidoPositivo(this.Personaje.Altura))
            motivos.push('La altura debe ser un número mayor que 0.');
        if (this.selectedCampaignPolicyLoading)
            motivos.push('Se está cargando la política de creación de la campaña seleccionada.');

        if (this.hasSelectedCampaignContext && this.selectedCampaignPolicyResolved) {
            this.getCampaignCreationValidation().blockers.forEach((blocker) => motivos.push(blocker));
        }

        return motivos;
    }

    get idRegionSeleccionadaBasicos(): number {
        const raw = (this.Personaje as any)?.Id_region
            ?? (this.Personaje as any)?.id_region
            ?? (this.Personaje as any)?.Region?.Id
            ?? (this.Personaje as any)?.Region?.id
            ?? (this.Personaje as any)?.region?.Id
            ?? (this.Personaje as any)?.region?.id;
        const parsed = Math.trunc(Number(raw));
        if (!Number.isFinite(parsed) || parsed < 0)
            return 0;
        return parsed;
    }

    get campanaTieneTramas(): boolean {
        return this.hasSelectedCampaignContext && this.Tramas.length > 0;
    }

    get canOpenCampaignManagement(): boolean {
        return rolCreaCampanas(this.userSvc.getCurrentRole()) && this.userSvc.can('campanas', 'create');
    }

    get tramaTieneSubtramas(): boolean {
        if (!this.campanaTieneTramas || this.esTramaCampanaSinEspecificar(this.Personaje?.Trama)) {
            return false;
        }
        return this.Subtramas.length > 0;
    }

    get mostrarOpcionSinSubtramaCampana(): boolean {
        return this.hasSelectedCampaignContext && this.esTramaCampanaSinEspecificar(this.Personaje?.Trama);
    }

    get tieneHistoriaCampanaIncompleta(): boolean {
        if (!this.hasSelectedCampaignContext)
            return false;

        if (this.esTramaCampanaSinEspecificar(this.Personaje?.Trama))
            return false;

        return this.esSubtramaCampanaSinEspecificar(this.Personaje?.Subtrama);
    }

    get preferenciaLeyRaza(): string {
        const valor = this.razaSeleccionada?.Alineamiento?.Ley?.Nombre?.trim();
        return valor && valor.length > 0 ? valor : 'No especificada';
    }

    get preferenciaMoralRaza(): string {
        const valor = this.razaSeleccionada?.Alineamiento?.Moral?.Nombre?.trim();
        return valor && valor.length > 0 ? valor : 'No especificada';
    }

    get alineamientoBaseRaza(): string {
        const valor = this.razaSeleccionada?.Alineamiento?.Basico?.Nombre?.trim();
        return valor && valor.length > 0 ? valor : 'No especificado';
    }

    get preferenciasRazaItems(): { etiqueta: string; valor: string; }[] {
        this.ensureBasicosDerivedState();
        return this.basicosDerivedState.preferenciasRazaItems;
    }

    get tienePreferenciasRazaVisibles(): boolean {
        this.ensureBasicosDerivedState();
        return this.basicosDerivedState.preferenciasRazaItems.length > 0;
    }

    get edadRangosItems(): string[] {
        const raza = this.razaSeleccionada;
        if (!raza || !razaTieneEdades(raza))
            return [];
        const items = edadesDeLaRaza(raza).map(({ nombre, valor }) => `${nombre}: ${valor}`);
        const maxima = textoEdadMaxima(raza);
        return maxima ? [...items, `Máxima: ${maxima}`] : items;
    }

    /** Bajo la edad: el envejecimiento que aplica la etapa elegida o, si no envejece, las edades de la raza. */
    get edadRangosHint(): string {
        const rango = this.rangoEdadCategoria;
        if (rango)
            return `${this.Personaje.CategoriaEdad?.categoria?.Nombre ?? 'Su edad'}: ${textoRangoEdad(rango)}`;
        const etapa = this.etapaEdad;
        const envejecimiento = textoEnvejecimiento(etapa);
        if (etapa && envejecimiento)
            return `${etapa.nombre}: ${envejecimiento}`;
        return this.edadRangosItems
            .map((item) => item.replace(':', ''))
            .join(', ');
    }

    /** La etapa de la vida del personaje por su edad y las edades de su raza (Manual del jugador, tabla 6-5). */
    private get etapaEdad(): EtapaEdad | null {
        return etapaEdad(this.Personaje?.Edad, this.razaSeleccionada);
    }

    get etapaEdadActual(): string {
        if (this.Personaje?.CategoriaEdad)
            return this.Personaje.CategoriaEdad.categoria.Nombre;
        if (this.razaSeleccionada && !razaTieneEdades(this.razaSeleccionada))
            return 'Sin edades en la raza';
        return this.etapaEdad?.nombre ?? 'Sin definir';
    }

    get edadMensajeContextual(): string {
        const rango = this.rangoEdadCategoria;
        if (rango)
            return `Su raza crece por categorías de edad: la suya es la que eligió con la raza (${textoRangoEdad(rango)}) y no envejece como en el Manual del jugador.`;
        const raza = this.razaSeleccionada;
        if (raza && !razaTieneEdades(raza))
            return 'Su raza no trae las edades de sus etapas: no se comprueba la edad ni se aplica el envejecimiento.';
        const etapa = this.etapaEdad;
        if (!etapa)
            return 'Introduce una edad para ver su etapa de la vida.';
        if (etapa.id === 'joven')
            return 'Tu personaje aún no tiene la mayoría de edad de su raza: el Manual del jugador no llega ahí y el personaje será homebrew.';
        const maxima = textoEdadMaxima(raza);
        if (maxima && edadFueraDelManual(this.Personaje?.Edad, raza))
            return `Tu personaje pasa de la edad máxima de su raza (${maxima}): el Manual del jugador no llega ahí y el personaje será homebrew.`;
        if (etapa.id === 'adulto')
            return 'Tu personaje es adulto: la edad no cambia sus características.';
        const tope = maxima ? ` (${maxima})` : '';
        const venerable = etapa.id === 'venerable'
            ? ` Vivirá hasta su edad máxima${tope}, que el DM tira en secreto.`
            : '';
        return `Por envejecer: ${textoEnvejecimiento(etapa)} (ninguna baja de 1).${venerable}`;
    }

    /**
     * Por debajo de la mayoría de edad, por debajo de la edad inicial de la clase del primer nivel (tabla 6-4, cuando ya
     * la tiene) o por encima de la edad máxima (la venerable más lo que pueden dar los dados de la tabla 6-5; sin esos
     * dados, sin tope): fuera del Manual del jugador.
     */
    get edadFueraRango(): boolean {
        return edadFueraDelManual(this.Personaje?.Edad, this.razaSeleccionada, this.nuevoPSvc.clasePrimerNivel()?.Grupo_edad_inicial);
    }

    /** Por qué la edad sale del manual (`''` si no sale), con la clase del primer nivel si ya la tiene. */
    private get motivoEdadFueraRango(): string {
        const clase = this.nuevoPSvc.clasePrimerNivel();
        return motivoEdadFueraDelManual(this.Personaje?.Edad, this.razaSeleccionada, clase?.Grupo_edad_inicial, clase?.Nombre);
    }

    /** El aviso bajo la edad cuando sale del manual: por qué y que el personaje será homebrew. */
    get textoEdadFueraRango(): string {
        const motivo = this.motivoEdadFueraRango;
        return motivo ? `${motivo} El personaje será homebrew.` : '';
    }

    /**
     * La edad inicial de la tabla 6-4 por grupo de clases, con los dados de la raza elegida: la ayuda de Básicos y sus
     * botones de «tirar». Vacía si la raza no trae esos dados. Las clases de cada grupo salen de su `Grupo_edad_inicial`;
     * solo las básicas (`esClaseBasica`): las de monstruo piden serlo.
     */
    get edadInicialGrupos(): EdadInicialGrupo[] {
        const raza = this.razaSeleccionada;
        if (!raza || this.rangoEdadCategoria)
            return [];
        return GRUPOS_EDAD_INICIAL
            .map((grupo) => {
                const minima = edadMinimaInicial(raza, grupo);
                if (minima === null)
                    return null;
                const nombres = this.catalogoClases
                    .filter((clase) => toInt(clase?.Grupo_edad_inicial) === grupo && clase?.Oficial !== false && esClaseBasica(clase))
                    .map((clase) => `${clase.Nombre ?? ''}`.trim())
                    .filter((nombre) => nombre.length > 0)
                    .sort(compararTexto);
                return { grupo, clases: nombres.length > 0 ? unirLista(nombres, 'y') : `grupo ${grupo}`, dados: textoDadosEdadInicial(raza, grupo), minima };
            })
            .filter((item): item is EdadInicialGrupo => item !== null);
    }

    /** «Tirar» la edad inicial de un grupo de clases (la mayoría de edad más sus dados, tabla 6-4). */
    tirarEdadInicial(grupo: GrupoEdadInicial): void {
        const edad = tirarEdadInicial(this.razaSeleccionada, grupo);
        if (edad !== null)
            this.onEdadChange(edad);
    }

    get pesoFueraRango(): boolean {
        return pesoFueraDeRango(this.Personaje.Peso, this.razaSeleccionada);
    }

    get alturaFueraRango(): boolean {
        return alturaFueraDeRango(this.Personaje.Altura, this.razaSeleccionada);
    }

    /** El rango de peso de la raza en texto («30-45 kg»), o vacío si no lo da (`medidas-raza.ts`). */
    get rangoPesoRaza(): string {
        return textoRangoPeso(this.razaSeleccionada);
    }

    /** El rango de altura de la raza en texto («1,2-1,5 m»), o vacío si no lo da. */
    get rangoAlturaRaza(): string {
        return textoRangoAltura(this.razaSeleccionada);
    }

    get mostrarPanelDeidad(): boolean {
        return !esSinDeidad(this.Personaje.Deidad);
    }

    get puedeAbrirDetalleDeidadSeleccionada(): boolean {
        return this.deidadSeleccionadaDetalle !== null;
    }

    get deidadSeleccionadaDetalle(): DeidadDetalle | null {
        const nombreNorm = normalizarTexto(this.Personaje.Deidad ?? '');
        if (esSinDeidad(nombreNorm))
            return null;
        return this.catalogoDeidades.find((deidad) => normalizarTexto(deidad?.Nombre ?? '') === nombreNorm) ?? null;
    }

    get deidadSeleccionadaTexto(): string {
        const deidad = this.deidadSeleccionadaDetalle;
        if (deidad)
            return deidad.Nombre;
        const texto = this.Personaje.Deidad?.trim();
        return texto && texto.length > 0 ? texto : 'Sin deidad';
    }

    get deidadAlineamientoInfo(): string {
        return this.getAlineamientoDeidad() ?? 'No disponible en el catalogo local';
    }

    get deidadOficialidadInfo(): string {
        return this.esDeidadOficial() ? 'Oficial' : 'No oficial';
    }

    get deidadDescripcionInfo(): string {
        return `${this.deidadSeleccionadaDetalle?.Descripcion ?? ''}`.trim() || 'No hay detalles adicionales de esta deidad en el catalogo local.';
    }

    get deidadArmaInfo(): string {
        return `${this.deidadSeleccionadaDetalle?.Arma?.Nombre ?? ''}`.trim() || 'No especificada';
    }

    get deidadPabellonInfo(): string {
        return `${this.deidadSeleccionadaDetalle?.Pabellon?.Nombre ?? ''}`.trim() || 'No especificado';
    }

    get deidadManualInfo(): string {
        return etiquetaManual(this.deidadSeleccionadaDetalle?.Manual, 'No disponible');
    }

    get deidadAmbitosInfo(): string[] {
        return (this.deidadSeleccionadaDetalle?.Ambitos ?? [])
            .map((ambito) => `${ambito?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);
    }

    get deidadDominiosInfo(): string[] {
        return (this.deidadSeleccionadaDetalle?.Dominios ?? [])
            .map((dominio) => `${dominio?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);
    }

    get evaluacionBasicosActual(): EvaluacionInconsistenciasBasicos {
        this.ensureBasicosDerivedState();
        return this.basicosDerivedState.evaluacionBasicos;
    }

    get tieneFeedbackRazaBasicos(): boolean {
        const evaluacion = this.evaluacionBasicosActual;
        return evaluacion.hardConflicts.some(c => c.origen === 'raza')
            || evaluacion.previewWarnings.length > 0;
    }

    get tieneConflictoDuroRazaBasicos(): boolean {
        const evaluacion = this.evaluacionBasicosActual;
        return evaluacion.hardConflicts.some(c => c.origen === 'raza');
    }

    get tieneFeedbackDeidadBasicos(): boolean {
        const evaluacion = this.evaluacionBasicosActual;
        return evaluacion.hardConflicts.some(c => c.origen === 'deidad');
    }

    get conflictosDurosRazaPreview(): string[] {
        const evaluacion = this.evaluacionBasicosActual;
        return evaluacion.hardConflicts
            .filter(conflicto => conflicto.origen === 'raza')
            .map(conflicto => `Has elegido ${conflicto.elegido}, mientras que tu raza exige ${conflicto.requerido} (prioridad ${conflicto.prioridad ?? 3}).`);
    }

    get advertenciasRazaPreview(): string[] {
        return this.evaluacionBasicosActual.previewWarnings;
    }

    get conflictosDurosDeidadPreview(): string[] {
        const evaluacion = this.evaluacionBasicosActual;
        return evaluacion.hardConflicts
            .filter(conflicto => conflicto.origen === 'deidad')
            .map(conflicto => `Has elegido ${conflicto.elegido}, mientras que tu deidad exige ${conflicto.requerido}.`);
    }

    private abrirModalInformacionBasicos(
        titulo: string,
        icono: string,
        secciones: InformacionBasicosModalSection[]
    ): void {
        this.informacionBasicosModalTitulo = titulo;
        this.informacionBasicosModalIcono = icono;
        this.informacionBasicosModalSecciones = secciones;
        this.modalInformacionBasicosAbierto = true;
    }

    private esPreferenciaAlineamientoVisible(valor: string): boolean {
        const normalizado = normalizarTexto(valor ?? '');
        return normalizado.length > 0
            && normalizado !== 'no aplica'
            && normalizado !== 'no especificado'
            && normalizado !== 'no especificada'
            && normalizado !== 'ninguna preferencia';
    }

    private isVentanaDetalleHabilitada(): boolean {
        const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const height = typeof window !== 'undefined' ? window.innerHeight : 720;
        return !(width <= 1250 || height <= 700 || height >= width);
    }

    /** Con la campaña ya elegida (también dentro de otra web), taparía el creador: solo la abre «Ver la ficha». */
    private laFichaSeAbreSola(): boolean {
        return !this.campanaFija && this.isVentanaDetalleHabilitada();
    }

    private esDeidadOficial(): boolean {
        if (esSinDeidad(this.Personaje.Deidad))
            return true;
        if (this.catalogoDeidades.length < 1)
            return true;
        const detalle = this.deidadSeleccionadaDetalle;
        return !!detalle && detalle.Oficial !== false;
    }

    private getAlineamientoDeidad(): string | null {
        const alineamiento = `${this.deidadSeleccionadaDetalle?.Alineamiento?.Nombre ?? ''}`.trim();
        return alineamiento.length > 0 ? alineamiento : null;
    }

    private getVectorAlineamiento(nombre: string): VectorAlineamiento | null {
        return getVectorDesdeNombreBasico(nombre);
    }

    private distanciaAlineamiento(a: string, b: string): number | null {
        const a1 = this.getVectorAlineamiento(a);
        const b1 = this.getVectorAlineamiento(b);
        if (!a1 || !b1) {
            return null;
        }
        return distanciaEntreAlineamientos(a1, b1);
    }

    /** El alineamiento de la raza contra el elegido, con la regla común (`services/utils/alineamiento-raza.ts`). */
    private getEvaluacionConflictoRaza(): EvaluacionAlineamientoRaza | null {
        return evaluarAlineamientoRaza(this.razaSeleccionada?.Alineamiento, this.Personaje.Alineamiento);
    }

    private getConflictoDuroRaza(): ConflictoDuroAlineamiento | null {
        const evaluacion = this.getEvaluacionConflictoRaza();
        if (!evaluacion || evaluacion.severidad !== 'hard') {
            return null;
        }

        return {
            origen: 'raza',
            elegido: this.Personaje.Alineamiento,
            requerido: evaluacion.requerido,
            prioridad: evaluacion.prioridad > 0 ? evaluacion.prioridad : undefined,
        };
    }

    private getAdvertenciaRazaNoDura(): string | null {
        const evaluacion = this.getEvaluacionConflictoRaza();
        if (!evaluacion || evaluacion.severidad !== 'soft') {
            return null;
        }

        return `Has elegido ${this.Personaje.Alineamiento}, mientras que tu raza suele exigir ${evaluacion.requerido}. Con esta combinación estarías creando un caso extremadamente inusual (aprox. 1 entre un millón).`;
    }


    private evaluarInconsistenciasBasicos(): EvaluacionInconsistenciasBasicos {
        const previewWarnings: string[] = [];
        const hardConflicts: ConflictoDuroAlineamiento[] = [];
        const otherOfficialBlockers: string[] = [];
        const deidadIngresada = this.Personaje.Deidad?.trim() ?? '';

        if (this.edadFueraRango) {
            otherOfficialBlockers.push(this.motivoEdadFueraRango);
        }
        if (this.pesoFueraRango) {
            otherOfficialBlockers.push(`Peso fuera de rango: ${formatoNumero(toNumber(this.Personaje.Peso))} kg (típico ${this.rangoPesoRaza}).`);
        }
        if (this.alturaFueraRango) {
            otherOfficialBlockers.push(`Altura fuera de rango: ${formatoNumero(toNumber(this.Personaje.Altura))} m (típico ${this.rangoAlturaRaza}).`);
        }

        if (!this.esDeidadOficial()) {
            otherOfficialBlockers.push(`Deidad no oficial: ${deidadIngresada}.`);
        }

        const conflictoRaza = this.getConflictoDuroRaza();
        if (conflictoRaza) {
            hardConflicts.push(conflictoRaza);
        }

        const advertenciaRaza = this.getAdvertenciaRazaNoDura();
        if (advertenciaRaza) {
            previewWarnings.push(advertenciaRaza);
        }

        // La deidad solo limita el alineamiento de las clases que tienen esa regla (`Alineamiento_deidad`, el clérigo):
        // se comprueba al elegir la clase (`evaluarCompatibilidadAlineamientoClase`), no aquí para todos.

        return {
            previewWarnings,
            hardConflicts,
            otherOfficialBlockers,
        };
    }

    getInconsistenciasManual(): string[] {
        const evaluacion = this.evaluarInconsistenciasBasicos();
        const hard = evaluacion.hardConflicts.map((conflicto) => {
            if (conflicto.origen === 'raza') {
                return `Alineamiento incompatible con raza: ${conflicto.elegido} vs ${conflicto.requerido} (prioridad ${conflicto.prioridad ?? 3}).`;
            }
            return `Alineamiento incompatible con deidad: ${conflicto.elegido} vs ${conflicto.requerido}.`;
        });
        return [...evaluacion.previewWarnings, ...hard, ...evaluacion.otherOfficialBlockers];
    }

    /**
     * Si el personaje es oficial (decisión del propietario del 2026-10-17): ningún elemento homebrew (raza, raza base,
     * clases, plantillas, dotes, raciales, idiomas, familiar, compañero, ventajas; `motivosHomebrewPersonaje`) y ninguna
     * restricción saltada (alineamiento, edad, peso, altura, deidad, un PJ en una edad sin ajuste). Se recalcula entero cada vez, así que todo lo que lo
     * vuelve homebrew tiene que estar aquí (antes, una dote o una plantilla homebrew no contaba y el recálculo lo volvía
     * oficial).
     */
    recalcularOficialidad(): void {
        const evaluacion = this.evaluarInconsistenciasBasicos();
        this.Personaje.Oficial = !this.esHomebrewSinContarBasicos(evaluacion) && evaluacion.otherOfficialBlockers.length === 0;
        this.refreshBasicosDerivedState(evaluacion);
    }

    /**
     * Las reglas que se saltó al crearlo, para guardarlas (`decisionesHomebrew`; desde el 2026-11-06 la oficialidad la
     * calcula la API con ellas y con lo que usa). El PJ a una edad sin ajuste no va: lo decide la API.
     */
    private decisionesHomebrewParaGuardar(): DecisionHomebrew[] {
        const evaluacion = this.evaluarInconsistenciasBasicos();
        const alineamientoConfirmado = this.hardAlignmentOverrideConfirmed;
        const clase = this.nuevoPSvc.clasePrimerNivel();
        return decisionesHomebrewPersonaje({
            idRaza: this.Personaje?.Raza?.Id,
            idDeidad: this.deidadSeleccionadaDetalle?.Id,
            alineamientoRaza: alineamientoConfirmado && evaluacion.hardConflicts.some((c) => c.origen === 'raza'),
            alineamientoDeidad: alineamientoConfirmado && evaluacion.hardConflicts.some((c) => c.origen === 'deidad'),
            clasesConAlineamientoSaltado: this.clasesConAlineamientoSaltado,
            plantillasSinRequisitos: this.plantillasSeleccionadas
                .map((plantilla) => Number(plantilla?.Id))
                .filter((id) => this.plantillasConRequisitosSaltados.has(id)),
            edad: comoSaleLaEdadDelManual(this.Personaje?.Edad, this.razaSeleccionada, clase?.Grupo_edad_inicial),
            idClasePrimerNivel: clase?.Id,
            alturaFueraDeRango: this.alturaFueraRango,
            pesoFueraDeRango: this.pesoFueraRango,
        });
    }

    /**
     * Si la ficha es homebrew por algo que no son los datos de Básicos (edad, peso, altura y deidad, que se confirman al
     * salir del paso): un elemento homebrew o una regla saltada.
     */
    private esHomebrewSinContarBasicos(evaluacion: EvaluacionInconsistenciasBasicos = this.evaluarInconsistenciasBasicos()): boolean {
        const tieneConflictoDuroConfirmado = evaluacion.hardConflicts.length > 0 && this.hardAlignmentOverrideConfirmed;
        const motivosHomebrew = motivosHomebrewPersonaje(this.Personaje, this.contextoOficialidad());
        return motivosHomebrew.length > 0
            || tieneConflictoDuroConfirmado
            || this.clasesConAlineamientoSaltado.size > 0
            || this.homebrewPorClaseAplicada
            || this.haySaltoRequisitosPlantilla
            || this.pjEnEdadSinAjuste;
    }

    /**
     * Lo que la oficialidad y las fuentes homebrew de la campaña necesitan y no está en `Personaje` (o no lleva allí su
     * `Oficial`): las dos comprobaciones salen de la misma lista (`elementosHomebrewPersonaje`).
     */
    private contextoOficialidad(): ContextoOficialidad {
        return {
            raza: this.razaSeleccionada,
            razaBase: this.nuevoPSvc.RazaBaseSeleccionadaCompleta,
            deidad: this.deidadSeleccionadaDetalle,
            clases: this.clasesDelPersonajeEnElCatalogo(),
            plantillas: this.plantillasSeleccionadas,
            subtipos: this.nuevoPSvc.subtiposDelPersonajeEnElCatalogo(),
            tieneVentajas: this.flujoVentajas.seleccionVentajas.length > 0 || this.flujoVentajas.seleccionDesventajas.length > 0,
            escuelaEspecialista: this.escuelaEspecialistaDelCatalogo(),
            conjurosEnSesion: this.conjurosElegidosEnSesion(),
            ...this.contextoDeFormacion(this.formacionIncarnum),
        };
    }

    /**
     * Las fusiones y los chakras (donde se moldea cada una y al que se vincula) de una formación de Incarnum, de sus
     * catálogos (con su `Oficial`), sin repetidos.
     */
    private contextoDeFormacion(formacion: FormacionIncarnumDto | null): Pick<ContextoOficialidad, 'fusiones' | 'chakras'> {
        const fusiones = formacion?.fusiones ?? [];
        const idsChakras = new Set(fusiones.flatMap((fusion) => [Number(fusion?.idChakra), Number(fusion?.idChakraVinculo ?? 0)]));
        return {
            fusiones: fusiones
                .map((fusion) => (this.incarnumFusiones ?? []).find((item) => Number(item?.Id) === Number(fusion?.idFusion)))
                .filter((fusion): fusion is Fusion => !!fusion),
            chakras: (this.incarnumChakras ?? []).filter((chakra) => Number(chakra?.Id) > 0 && idsChakras.has(Number(chakra.Id))),
        };
    }

    /** La escuela de especialista del personaje en el catálogo de escuelas (con su `Oficial`), o `null`. */
    private escuelaEspecialistaDelCatalogo(): EscuelaConjuros | null {
        const nombre = normalizarTexto(this.Personaje?.Escuela_especialista?.Nombre ?? '');
        if (nombre.length < 1)
            return null;
        return (this.catalogoEscuelas ?? []).find((escuela) => normalizarTexto(escuela?.Nombre ?? '') === nombre) ?? null;
    }

    /** Los conjuros elegidos en la sesión de conjuros abierta (aún no están en `Personaje.Conjuros`). */
    private conjurosElegidosEnSesion(): Conjuro[] {
        const sesion = this.flujoConjuros;
        if (!sesion?.activa)
            return [];
        return (sesion.entradas ?? [])
            .flatMap((entrada) => entrada?.seleccionadosIds ?? [])
            .map((id) => (this.catalogoConjuros ?? []).find((conjuro) => Number(conjuro?.Id) === Number(id)))
            .filter((conjuro): conjuro is Conjuro => !!conjuro);
    }

    private refreshBasicosDerivedState(evaluacion: EvaluacionInconsistenciasBasicos | null = null): void {
        this.basicosDerivedState = {
            preferenciasRazaItems: this.buildPreferenciasRazaItems(),
            deidadesFiltradas: this.buildDeidadesFiltradas(),
            alineamientosDisponibles: this.buildAlineamientosDisponibles(),
            evaluacionBasicos: evaluacion ?? this.evaluarInconsistenciasBasicos(),
        };
        this.basicosDerivedSignature = this.buildBasicosDerivedSignature();
    }

    private ensureBasicosDerivedState(): void {
        const signature = this.buildBasicosDerivedSignature();
        if (this.basicosDerivedSignature === signature)
            return;
        this.refreshBasicosDerivedState();
    }

    private buildBasicosDerivedSignature(): string {
        const razaId = Number(this.razaSeleccionada?.Id ?? 0);
        const alineamiento = `${this.Personaje?.Alineamiento ?? ''}`.trim();
        const deidad = `${this.Personaje?.Deidad ?? ''}`.trim();
        const campana = this.idCampanaElegida ?? '';
        const politica = this.selectedCampaignPolicy
            ? JSON.stringify(this.selectedCampaignPolicy)
            : 'null';
        return [
            razaId,
            alineamiento,
            deidad,
            campana,
            this.catalogoDeidades.length,
            this.catalogoAlineamientosBasicos.length,
            politica,
        ].join('|');
    }

    private buildPreferenciasRazaItems(): { etiqueta: string; valor: string; }[] {
        const items: { etiqueta: string; valor: string; }[] = [];
        const base = this.razaSeleccionada?.Alineamiento?.Basico?.Nombre?.trim() ?? '';
        const ley = this.razaSeleccionada?.Alineamiento?.Ley?.Nombre?.trim() ?? '';
        const moral = this.razaSeleccionada?.Alineamiento?.Moral?.Nombre?.trim() ?? '';

        if (this.esPreferenciaAlineamientoVisible(base))
            items.push({ etiqueta: 'Base', valor: base });
        if (this.esPreferenciaAlineamientoVisible(ley))
            items.push({ etiqueta: 'Ley / normas', valor: ley });
        if (this.esPreferenciaAlineamientoVisible(moral))
            items.push({ etiqueta: 'Moral / trato', valor: moral });

        return items;
    }

    private buildDeidadesFiltradas(): DeidadBasicosOption[] {
        const validation = this.getCampaignCreationValidation();
        const candidatas = this.catalogoDeidades
            .filter((deidad) => `${deidad?.Nombre ?? ''}`.trim().length > 0 && this.manualesCampana?.ofrece(deidad) !== false)
            .map((deidad) => ({
                nombre: `${deidad.Nombre}`.trim(),
                distancia: this.distanciaAlineamiento(
                    this.Personaje.Alineamiento,
                    `${deidad?.Alineamiento?.Nombre ?? ''}`
                ),
                oficial: deidad.Oficial !== false,
                disabledReason: this.getCampaignBlockedReasonForCandidate('deidad', deidad, validation),
                marca: this.manualesCampana?.marca(deidad) ?? '',
            }))
            .sort((a, b) => {
                const distA = Number.isFinite(a.distancia) ? Number(a.distancia) : 99;
                const distB = Number.isFinite(b.distancia) ? Number(b.distancia) : 99;
                if (distA !== distB)
                    return distA - distB;
                if (a.oficial !== b.oficial)
                    return a.oficial ? -1 : 1;
                return compararTexto(a.nombre, b.nombre);
            })
            .map((item) => ({
                nombre: item.nombre,
                etiqueta: item.disabledReason || item.marca ? `${item.nombre} (${item.disabledReason || item.marca})` : item.nombre,
                disabled: !!item.disabledReason,
            }));
        const lista: DeidadBasicosOption[] = [{
            nombre: this.deidadSinSeleccion,
            etiqueta: this.deidadSinSeleccion,
            disabled: false,
        }, ...candidatas];
        const deidadActual = `${this.Personaje.Deidad ?? ''}`.trim();
        if (deidadActual.length > 0) {
            const existe = lista.some((item) => normalizarTexto(item.nombre) === normalizarTexto(deidadActual));
            if (!existe)
                lista.push({
                    nombre: deidadActual,
                    etiqueta: deidadActual,
                    disabled: false,
                });
        }
        return lista;
    }

    private buildAlineamientosDisponibles(): string[] {
        const nombresCatalogo = this.catalogoAlineamientosBasicos
            .map((item) => `${item?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);

        // Sin el catálogo aún, los que ya registró la web al arrancar (los mismos datos).
        const fuente = nombresCatalogo.length > 0 ? nombresCatalogo : alineamientosBasicosRegistrados().map((basico) => basico.Nombre);
        const vistos = new Set<string>();
        const resultado: string[] = [];
        fuente.forEach((nombre) => {
            const normalizado = normalizarTexto(nombre);
            if (normalizado.length < 1 || vistos.has(normalizado) || normalizado === 'no aplica')
                return;
            vistos.add(normalizado);
            resultado.push(nombre);
        });
        return resultado;
    }

    async continuarDesdeBasicos(desdeAtajoTeclado = false): Promise<void> {
        if (!this.razaElegida || !this.puedeContinuarBasicos) {
            return;
        }

        let mostroAlertaInconsistencias = false;
        this.normalizarAlineamientoSeleccionado();
        if (!this.esTextoNoVacio(this.Personaje.Contexto)) {
            this.Personaje.Contexto = this.fallbackContexto;
        }
        if (!this.esTextoNoVacio(this.Personaje.Personalidad)) {
            this.Personaje.Personalidad = this.fallbackPersonalidad;
        }

        if (!await this.ensureCampaignCreationRulesSatisfied('basicos'))
            return;

        const evaluacion = this.evaluarInconsistenciasBasicos();
        const hayPreview = evaluacion.previewWarnings.length > 0;
        const hayConflictosDuros = evaluacion.hardConflicts.length > 0;
        const hayOtrosBloqueos = evaluacion.otherOfficialBlockers.length > 0;
        const permiteIgnorarAlineamiento = this.canIgnoreAlignmentRestrictionsForCurrentContext;
        // La edad, el peso, la altura o la deidad fuera de los manuales se confirman al salir del paso (no a cada tecla); si
        // la ficha ya es homebrew por otra cosa, no se vuelve a preguntar.
        const soloBloqueosYaHomebrew = !hayPreview && !hayConflictosDuros && hayOtrosBloqueos && this.esHomebrewSinContarBasicos(evaluacion);
        if ((hayPreview || hayConflictosDuros || hayOtrosBloqueos) && !soloBloqueosYaHomebrew) {
            mostroAlertaInconsistencias = true;
            const previewHtml = hayPreview
                ? `<p style="text-align:left; margin: 0 0 6px 0;"><strong>Advertencias</strong></p><ul style="text-align:left; margin-top: 4px;">${evaluacion.previewWarnings.map(i => `<li>${i}</li>`).join('')}</ul>`
                : '';
            const conflictosHtml = hayConflictosDuros
                ? `<p style="text-align:left; margin: 8px 0 6px 0;"><strong>Regla dura de alineamiento</strong></p><ul style="text-align:left; margin-top: 4px;">${evaluacion.hardConflicts.map((c) => c.origen === 'raza'
                    ? `<li>Has elegido <strong>${c.elegido}</strong>, mientras que tu raza exige <strong>${c.requerido}</strong>${c.prioridad ? ` (prioridad ${c.prioridad})` : ''}.</li>`
                    : `<li>Has elegido <strong>${c.elegido}</strong>, mientras que tu deidad exige <strong>${c.requerido}</strong>.</li>`
                ).join('')}</ul><p style="text-align:left; margin: 8px 0 0 0;"><strong>${permiteIgnorarAlineamiento
                    ? 'Con tus elecciones estás saltándote una regla importante del sistema. Si continúas, el personaje quedará marcado como homebrew, seguirá mostrando este aviso en creación y será una rareza excepcional en el mundo.'
                    : 'Esta campaña no permite saltarse restricciones de alineamiento. Debes cambiar tus elecciones antes de continuar.'
                }</strong></p>`
                : '';
            const bloqueosHtml = hayOtrosBloqueos
                ? `<p style="text-align:left; margin: 8px 0 6px 0;"><strong>Impacto en oficialidad</strong></p><ul style="text-align:left; margin-top: 4px;">${evaluacion.otherOfficialBlockers.map(i => `<li>${i}</li>`).join('')}</ul>`
                : '';
            if (hayConflictosDuros && !permiteIgnorarAlineamiento) {
                await Swal.fire({
                    title: 'La campaña no permite este alineamiento',
                    html: `${previewHtml}${conflictosHtml}${bloqueosHtml}`,
                    icon: 'warning',
                    confirmButtonText: 'Entendido',
                    returnFocus: false,
                });
                return;
            }
            const result = await Swal.fire({
                title: 'Tus elecciones van en contra de los manuales',
                html: `Cancelar para cambiarlas o aceptar si quieres continuar con una excepción marcada como homebrew.${previewHtml}${conflictosHtml}${bloqueosHtml}`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Aceptar y continuar',
                returnFocus: false,
            });

            if (!result.isConfirmed) {
                return;
            }

            if (hayConflictosDuros) {
                this.hardAlignmentOverrideConfirmed = true;
            }
        }

        if (!await this.revisarDominiosRaciales())
            return;

        this.recalcularOficialidad();

        if (this.laFichaSeAbreSola()) {
            this.nuevoPSvc.refrescarDerivadasPreviewNuevoPersonaje();
            this.ventanaDetalleAbierta = true;
        }
        if (mostroAlertaInconsistencias)
            await this.esperarSiguienteTickUi();
        if (desdeAtajoTeclado)
            await this.esperarSiguienteTickUi();

        this.limpiarFocoActivoAntesDeModal();
        this.abrirModalCaracteristicas();
    }

    @HostListener('window:resize')
    onViewportResize(): void {
        if (!this.isVentanaDetalleHabilitada() && this.ventanaDetalleAbierta) {
            this.ventanaDetalleAbierta = false;
        }
    }

    @HostListener('document:keydown.enter', ['$event'])
    onEnterPresionado(event: KeyboardEvent): void {
        if (event.repeat || this.trabajo || this.hayModalBloqueandoAtajos())
            return;

        const target = event.target as HTMLElement | null;
        if (this.esElementoInteractivoParaEnter(target))
            return;

        let accionAplicada = false;
        if (this.flujo.pasoActual === 'basicos' && this.puedeContinuarBasicos) {
            void this.continuarDesdeBasicos(true);
            accionAplicada = true;
        } else if (this.flujo.pasoActual === 'plantillas') {
            void this.continuarDesdePlantillas();
            accionAplicada = true;
        } else if (this.flujo.pasoActual === 'ventajas' && this.puedeContinuarVentajas) {
            this.continuarDesdeVentajas();
            accionAplicada = true;
        } else if (this.flujo.pasoActual === 'clases' && this.puedeAplicarClaseSeleccionada) {
            void this.continuarDesdeClases();
            accionAplicada = true;
        } else if (this.flujo.pasoActual === 'habilidades' && this.puedeContinuarHabilidades) {
            void this.continuarDesdeHabilidades();
            accionAplicada = true;
        } else if (this.flujo.pasoActual === 'conjuros' && this.puedeContinuarConjuros) {
            this.continuarDesdeConjuros();
            accionAplicada = true;
        }

        if (accionAplicada)
            event.preventDefault();
    }

    async onSolicitarCerrarVentanaDetalle(): Promise<void> {
        if (this.cancelable) {
            this.cancelar.emit(this.Personaje.Nombre);
            return;
        }
        const result = await Swal.fire({
            icon: 'warning',
            title: 'Cerrar nuevo personaje',
            text: 'Si cierras esta ventana, también se cerrará la pestaña de nuevo personaje y se perderán los datos.',
            showCancelButton: true,
            confirmButtonText: 'Sí, cerrar todo',
            focusCancel: true,
        });

        if (!result.isConfirmed) {
            return;
        }

        if (this.claveDelBorrador.length > 0)
            this.nuevoPSvc.descartarBorradorLocal(this.claveDelBorrador);
        this.ventanaDetalleAbierta = false;
        this.cerrarNuevoPersonajeSolicitado.emit();
    }

    abrirModalCaracteristicas(): void {
        // El chat flotante de la plataforma no debe tapar el generador de características.
        document.body.classList.add('rol-ocultar-chat');
        this.chatOcultoPorModalCaracteristicas = true;
        this.nuevoPSvc.abrirModalCaracteristicas();
    }

    cerrarModalCaracteristicas(): void {
        this.nuevoPSvc.cerrarModalCaracteristicas();
        this.restaurarChatTrasModalCaracteristicas();
    }

    async finalizarGeneracionCaracteristicas(asignaciones: AsignacionCaracteristicas): Promise<void> {
        const aplicado = this.nuevoPSvc.aplicarCaracteristicasGeneradas(asignaciones);
        if (!aplicado) {
            Swal.fire({
                icon: 'warning',
                title: 'No se puede finalizar',
                text: 'Faltan características por asignar.',
                showConfirmButton: true,
            });
            return;
        }

        this.restaurarChatTrasModalCaracteristicas();

        // Los DG raciales no dan aumentos de característica: ya están en las puntuaciones de la raza (Manual de monstruos,
        // pág. 290). Los que tocan cada 4 DG totales llegan con las plantillas y los niveles de clase.
        this.recalcularOficialidad();
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        if (this.nuevoPSvc.iniciarDistribucionHabilidadesPorRazaDG()) {
            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
            this.sincronizarTabConPaso();
            return;
        }

        if (!await this.resolverEleccionesRacialesPendientes())
            return;
        this.nuevoPSvc.registrarDotesPendientesPorRazaExtras(`${this.razaSeleccionada?.Nombre ?? 'Raza'}`);
        const dotesCompletadas = await this.resolverDotesPendientes();
        if (!dotesCompletadas)
            return;

        this.sincronizarTabConPaso();
    }

    irABasicos(): void {
        if (!this.razaElegida) {
            return;
        }
        this.nuevoPSvc.actualizarPasoActual('basicos');
        this.sincronizarTabConPaso();
    }

    irAPlantillas(): void {
        if (!this.caracteristicasGeneradas) {
            return;
        }
        this.recalcularPlantillasVisibles();
        this.nuevoPSvc.actualizarPasoActual('plantillas');
        this.sincronizarTabConPaso();
    }

    private sincronizarTabConPaso(): void {
        this.asegurarPasoCompatibleConCampania();
        this.selectedInternalTabIndex = this.mapearPasoAIndex(this.flujo.pasoActual);
    }

    private rederivarVistaDetalleTrasRestauracion(restauracion: 'none' | 'restored' | 'reset' | 'opened-existing'): void {
        if (restauracion !== 'restored')
            return;
        if (!this.debeReabrirVistaDetalleTrasRestauracion())
            return;

        this.nuevoPSvc.refrescarDerivadasPreviewNuevoPersonaje();
        this.ventanaDetalleAbierta = true;
    }

    private debeReabrirVistaDetalleTrasRestauracion(): boolean {
        if (this.modalCaracteristicasAbierto)
            return false;
        if (!this.laFichaSeAbreSola())
            return false;

        return this.flujo.pasoActual === 'plantillas'
            || this.flujo.pasoActual === 'ventajas'
            || this.flujo.pasoActual === 'clases'
            || this.flujo.pasoActual === 'habilidades'
            || this.flujo.pasoActual === 'conjuros'
            || this.flujo.pasoActual === 'dotes';
    }

    private restaurarChatTrasModalCaracteristicas(): void {
        if (!this.chatOcultoPorModalCaracteristicas)
            return;

        document.body.classList.remove('rol-ocultar-chat');
        this.chatOcultoPorModalCaracteristicas = false;
    }

    onInternalTabIndexChange(index: number): void {
        if (index === this.selectedInternalTabIndex) {
            return;
        }
        Promise.resolve().then(() => {
            if (this.TabGroup) {
                this.TabGroup.selectedIndex = this.selectedInternalTabIndex;
            }
        });
    }

    private mapearPasoAIndex(paso: StepNuevoPersonaje): number {
        if (paso === 'basicos') {
            return 1;
        }
        if (paso === 'plantillas') {
            return 2;
        }
        if (paso === 'ventajas') {
            return 3;
        }
        if (paso === 'clases') {
            return 4;
        }
        if (paso === 'habilidades') {
            return 5;
        }
        if (paso === 'conjuros') {
            return 6;
        }
        if (paso === 'dotes') {
            return 6;
        }
        return 0;
    }

    private esTextoNoVacio(value: string): boolean {
        return (value ?? '').trim().length > 0;
    }

    private esNumeroValidoPositivo(value: number): boolean {
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed > 0;
    }

    usarIdeaIa(uso: UsoIdeaIa): void {
        if (uso.tipo === 'personalidad')
            this.Personaje.Personalidad = uso.texto;
        else
            this.Personaje.Contexto = uso.texto;
    }

    onEdadChange(value: number | string | null | undefined): void {
        this.Personaje.Edad = this.normalizarNumeroConMaxCifras(value, 4, 0);
        // El envejecimiento cambia las características ya generadas.
        if (this.nuevoPSvc.EstadoFlujo?.caracteristicasGeneradas)
            this.nuevoPSvc.recalcularEfectosVentajas();
        this.recalcularOficialidad();
    }

    onPesoChange(value: number | string | null | undefined): void {
        this.Personaje.Peso = this.normalizarNumeroConMaxCifras(value, 3, 2);
        this.recalcularOficialidad();
    }

    onAlturaChange(value: number | string | null | undefined): void {
        this.Personaje.Altura = this.normalizarNumeroConMaxCifras(value, 3, 2);
        this.recalcularOficialidad();
    }

    private normalizarNumeroConMaxCifras(
        value: number | string | null | undefined,
        maxDigits: number,
        maxDecimals: number
    ): number {
        const source = `${value ?? ''}`.replace(',', '.');
        let resultado = '';
        let digitsCount = 0;
        let decimalUsed = false;
        let decimalsCount = 0;

        for (const char of source) {
            if (char >= '0' && char <= '9') {
                if (digitsCount >= maxDigits)
                    continue;
                if (decimalUsed && decimalsCount >= maxDecimals)
                    continue;
                resultado += char;
                digitsCount += 1;
                if (decimalUsed)
                    decimalsCount += 1;
                continue;
            }

            if (char === '.' && !decimalUsed && maxDecimals > 0) {
                if (resultado.length < 1)
                    resultado = '0';
                resultado += '.';
                decimalUsed = true;
            }
        }

        if (resultado === '' || resultado === '.')
            return 0;

        if (resultado.endsWith('.'))
            resultado = resultado.slice(0, -1);

        const parsed = Number(resultado);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    private esperarSiguienteTickUi(): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, 0));
    }

    private limpiarFocoActivoAntesDeModal(): void {
        if (typeof document === 'undefined') {
            return;
        }

        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body || typeof active.blur !== 'function') {
            return;
        }
        active.blur();
    }

    private normalizarDeidadSeleccionada(): void {
        const deidad = `${this.Personaje?.Deidad ?? ''}`.trim();
        this.Personaje.Deidad = deidad.length > 0 ? deidad : this.deidadSinSeleccion;
    }

    private normalizarRegionSeleccionada(): void {
        const rawId = (this.Personaje as any)?.Id_region
            ?? (this.Personaje as any)?.id_region
            ?? (this.Personaje as any)?.Region?.Id
            ?? (this.Personaje as any)?.Region?.id
            ?? (this.Personaje as any)?.region?.Id
            ?? (this.Personaje as any)?.region?.id;
        const rawIdText = `${rawId ?? ''}`.trim();
        const idParsed = Math.trunc(Number(rawIdText));
        const idRawValido = rawIdText.length > 0 && Number.isFinite(idParsed) && idParsed >= 0;

        const nombreRaw = `${(this.Personaje as any)?.Region?.Nombre
            ?? (this.Personaje as any)?.Region?.nombre
            ?? (this.Personaje as any)?.region?.Nombre
            ?? (this.Personaje as any)?.region?.nombre
            ?? ''}`.trim();

        let idRegion: number;
        if (idRawValido) {
            idRegion = idParsed;
        } else {
            const idPorNombre = this.resolverIdRegionCatalogoPorNombre(nombreRaw);
            idRegion = idPorNombre ?? 0;
        }

        const nombreCatalogo = this.resolverNombreRegionCatalogoPorId(idRegion);
        const nombreRegion = idRegion === 0
            ? 'Sin región'
            : (nombreRaw.length > 0 ? nombreRaw : nombreCatalogo);

        (this.Personaje as any).Id_region = idRegion;
        (this.Personaje as any).Region = {
            Id: idRegion,
            Nombre: nombreRegion,
        };
    }

    private resolverIdRegionCatalogoPorNombre(nombreRegion: string): number | null {
        const nombreNorm = normalizarTexto(nombreRegion ?? '');
        if (nombreNorm.length < 1)
            return null;
        const region = (this.catalogoRegiones ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const id = Math.trunc(Number(region?.Id ?? 0));
        if (!Number.isFinite(id) || id <= 0)
            return null;
        return id;
    }

    private resolverNombreRegionCatalogoPorId(idRegion: number): string {
        const id = Math.trunc(Number(idRegion));
        if (!Number.isFinite(id) || id <= 0)
            return '';
        const region = (this.catalogoRegiones ?? [])
            .find((item) => Math.trunc(Number(item?.Id ?? 0)) === id);
        return `${region?.Nombre ?? ''}`.trim();
    }

    private resetHardAlignmentOverride(): void {
        this.hardAlignmentOverrideConfirmed = false;
    }

    onAlineamientoChange(): void {
        this.resetHardAlignmentOverride();
        this.recalcularOficialidad();
        this.recalcularClasesVisibles();
        void this.refrescarRequisitosMutacion();
    }

    onDeidadChange(): void {
        this.normalizarDeidadSeleccionada();
        this.resetHardAlignmentOverride();
        this.recalcularOficialidad();
    }

    onRegionOrigenChange(value: any): void {
        const parsed = Math.trunc(Number(value));
        const idRegion = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
        const nombreCatalogo = this.resolverNombreRegionCatalogoPorId(idRegion);
        const nombreRegion = idRegion === 0
            ? 'Sin región'
            : (nombreCatalogo.length > 0 ? nombreCatalogo : `${(this.Personaje as any)?.Region?.Nombre ?? ''}`.trim());

        (this.Personaje as any).Id_region = idRegion;
        (this.Personaje as any).Region = {
            Id: idRegion,
            Nombre: nombreRegion,
        };
        this.recalcularOficialidad();
    }

    compararAlineamiento = (a: string | null, b: string | null): boolean => {
        return normalizarTexto(a ?? '') === normalizarTexto(b ?? '');
    };

    private normalizarAlineamientoSeleccionado(): void {
        const alineamientosDisponibles = this.buildAlineamientosDisponibles();
        this.basicosDerivedState.alineamientosDisponibles = alineamientosDisponibles;
        const actual = this.Personaje.Alineamiento ?? '';
        const normalizado = normalizarTexto(actual);
        const encontrado = alineamientosDisponibles.find(a => normalizarTexto(a) === normalizado);

        if (encontrado) {
            this.Personaje.Alineamiento = encontrado;
            return;
        }

        // Sin elegir aún, el neutral auténtico (el de un personaje nuevo); uno que no es de la lista, el primero.
        const neutral = normalizado.length < 1 ? normalizarTexto(nombreBasicoDesdeVector(0, 0)) : '';
        this.Personaje.Alineamiento = alineamientosDisponibles.find((a) => neutral.length > 0 && normalizarTexto(a) === neutral)
            ?? alineamientosDisponibles[0] ?? '';
    }

    private hayModalBloqueandoAtajos(): boolean {
        return this.modalCaracteristicasAbierto
            || this.modalSelectorIdiomaAbierto
            || this.modalSelectorDominiosAbierto
            || this.modalSelectorAumentosAbierto
            || this.modalSelectorEspecialidadMagicaAbierto
            || this.modalSelectorDotesAbierto
            || this.modalSelectorEnemigoPredilectoAbierto
            || this.selectores.hayUnoAbierto
            || this.modalSelectorExtraHabilidadAbierto
            || this.modalSelectorRazaBaseAbierto
            || this.modalSelectorRacialesOpcionalesAbierto
            || this.modalSelectorPuntosGolpeAbierto
            || this.modalSelectorVisibilidadAbierto
            || this.modalSelectorClaseOpcionalAbierto
            || this.modalInformacionBasicosAbierto;
    }

    private esElementoInteractivoParaEnter(target: HTMLElement | null): boolean {
        if (!target)
            return false;

        if (target.isContentEditable)
            return true;

        // Permitimos Enter en casi toda la UI para avanzar por pestañas,
        // pero evitamos interferir en controles donde Enter tiene semántica propia.
        const selectorBloqueado = 'textarea, button, a, [role="button"], [role="option"], [role="listbox"], [role="menuitem"], .cdk-overlay-pane';
        return !!target.closest(selectorBloqueado);
    }

    private async cargarCampanas() {
        if (this.campanaFija) {
            this.Campanas = [this.campanaFija];
            this.campanasLoading = false;
            this.elegirCampana(this.campanaFija.Id);
            return;
        }
        this.campanasSub?.unsubscribe();
        this.campanasLoading = true;
        this.campanasSub = (await this.campanaSvc.getListCampanas()).subscribe({
            next: (campanas) => {
                const nextCampanas = this.filtrarCampanasDuplicadasEnSelector(campanas);
                // La lista empieza vacía mientras se lee: la campaña de un borrador recuperado no se suelta por eso.
                if (nextCampanas.length < 1 && this.Campanas.length < 1 && this.idCampanaElegida !== null) {
                    void this.comprobarCampanaDelBorrador();
                    return;
                }
                this.sincronizarNombreCampanaSeleccionada(nextCampanas);
                this.Campanas = nextCampanas;
                this.campanasLoading = false;
                this.actualizarTramas();
                this.ponerLaUnicaCampanaQueDirige();
            },
            error: () => {
                this.campanasLoading = false;
            },
        });
    }

    /** La campaña de un borrador, si la lista sigue vacía: quien ya no está en ella se queda sin campaña. */
    private async comprobarCampanaDelBorrador(): Promise<void> {
        const id = this.idCampanaElegida;
        if (id === null)
            return;
        try {
            await this.campanaSvc.getCampaignDetail(id);
        } catch (error) {
            if (this.idCampanaElegida !== id || this.Campanas.length > 0 || !esSinAcceso(error))
                return;
            this.campanasLoading = false;
            this.quedarseSinCampana();
        }
    }

    private filtrarCampanasDuplicadasEnSelector(campanas: Campana[]): Campana[] {
        const sinCampana = normalizarTexto('Sin campaña');
        return (campanas ?? []).filter((campana) => normalizarTexto(campana?.Nombre ?? '') !== sinCampana);
    }

    /** El nombre de la campaña elegida, al día (cambia si el máster la renombra); la elección es su id. */
    private sincronizarNombreCampanaSeleccionada(campanas: Campana[]): void {
        this.adoptarCampanaPorNombre(campanas);
        const elegida = (campanas ?? []).find((campana) => toPositiveInt(campana?.Id) === this.idCampanaElegida);
        if (elegida?.Nombre)
            this.Personaje.Campana = elegida.Nombre;
    }

    /**
     * Un borrador de antes de guardar el id solo lleva el nombre: la campaña es esa si hay una sola que se llame así (los
     * nombres se repiten); si no, sin campaña.
     */
    private adoptarCampanaPorNombre(campanas: Campana[]): void {
        const nombre = normalizarTexto(this.Personaje?.Campana ?? '');
        if (this.idCampanaElegida !== null || nombre.length < 1 || nombre === normalizarTexto('Sin campaña') || (campanas ?? []).length < 1)
            return;
        const conEseNombre = campanas.filter((campana) => normalizarTexto(campana?.Nombre ?? '') === nombre);
        this.Personaje.IdCampana = conEseNombre.length === 1 ? toPositiveInt(conEseNombre[0].Id) : null;
        if (this.idCampanaElegida === null)
            this.Personaje.Campana = 'Sin campaña';
    }

    /** El id de la campaña en la que se crea; `null`, sin campaña. */
    get idCampanaElegida(): number | null {
        return toPositiveInt(this.Personaje?.IdCampana);
    }

    private get campanaElegida(): Campana | undefined {
        const id = this.idCampanaElegida;
        return id === null ? undefined : this.Campanas.find((campana) => toPositiveInt(campana?.Id) === id);
    }

    /** Elige la campaña por su id (`null`, sin campaña): los nombres se repiten. */
    elegirCampana(idCampana: number | null): void {
        this.Personaje.IdCampana = toPositiveInt(idCampana);
        this.Personaje.Campana = this.campanaElegida?.Nombre ?? 'Sin campaña';
        this.actualizarTramas();
    }

    private quedarseSinCampana(): void {
        this.Personaje.IdCampana = null;
        this.Personaje.Campana = 'Sin campaña';
        this.selectedCampaignPolicy = null;
        this.selectedCampaignActiveMasterUid = null;
        this.selectedCampaignPolicyResolved = true;
        this.selectedCampaignPolicyLoading = false;
        this.selectedCampaignPolicyRequestKey = '';
        this.nuevoPSvc.aplicarRestriccionCampanaGenerador(null);
        this.Tramas = [];
        this.Subtramas = [];
        this.Personaje.Trama = 'Trama base';
        this.Personaje.Subtrama = 'Subtrama base';
        this.syncCampaignPolicyDependentState();
    }

    actualizarTramas(): void {
        const campanaSeleccionada = this.campanaElegida;
        if (!campanaSeleccionada) {
            this.quedarseSinCampana();
            return;
        }

        this.Tramas = campanaSeleccionada?.Tramas.map(t => ({
            Id: t.Id,
            Nombre: t.Nombre
        })) ?? [];

        if (this.Tramas.length < 1) {
            this.Subtramas = [];
            this.Personaje.Trama = this.tramaSinSeleccionCampana;
            this.Personaje.Subtrama = this.subtramaSinSeleccionCampana;
            void this.syncSelectedCampaignPolicy();
            return;
        }

        if (!this.Tramas.find(t => t.Nombre === this.Personaje.Trama)) {
            this.Personaje.Trama = this.tramaSinSeleccionCampana;
            this.Personaje.Subtrama = this.subtramaSinSeleccionCampana;
        }

        void this.syncSelectedCampaignPolicy();
        this.actualizarSubtramas();
    }

    abrirGestionCampanas(): void {
        if (!this.canOpenCampaignManagement)
            return;

        this.userProfileNavigationSvc.openPrivateProfile({
            section: 'campanas',
            requestId: Date.now(),
        });
    }

    actualizarSubtramas(): void {
        const campanaSeleccionada = this.campanaElegida;
        if (!campanaSeleccionada) {
            this.quedarseSinCampana();
            return;
        }

        const tramaSeleccionada = campanaSeleccionada?.Tramas.find(t => t.Nombre === this.Personaje.Trama);
        if (this.esTramaCampanaSinEspecificar(this.Personaje.Trama)) {
            this.Subtramas = [];
            this.Personaje.Subtrama = this.subtramaSinSeleccionCampana;
            return;
        }

        this.Subtramas = tramaSeleccionada?.Subtramas.map(s => ({
            Id: s.Id,
            Nombre: s.Nombre
        })) ?? [];

        if (this.Subtramas.length < 1) {
            this.Personaje.Subtrama = '';
            return;
        }

        if (!this.Subtramas.find(s => s.Nombre === this.Personaje.Subtrama)) {
            this.Personaje.Subtrama = '';
        }
    }

    @Output() razaDetalles: EventEmitter<Raza> = new EventEmitter<Raza>();
    verDetallesRaza(value: Raza) {
        this.razaDetalles.emit(value);
    }

    verDetallesRazaDesdeFicha(idRaza: number): void {
        const raza = this.razaSeleccionada;
        if (!raza)
            return;
        if (Number(raza.Id) !== Number(idRaza))
            return;
        this.razaDetalles.emit(raza);
    }

    @Output() plantillaDetalles: EventEmitter<Plantilla> = new EventEmitter<Plantilla>();
    verDetallesPlantilla(value: Plantilla): void {
        this.plantillaDetalles.emit(value);
    }

    @Output() claseDetalles: EventEmitter<Clase> = new EventEmitter<Clase>();
    verDetallesClase(value: Clase): void {
        const nombre = `${value?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;
        this.claseDetalles.emit(value);
    }

    @Output() conjuroDetalles: EventEmitter<Conjuro> = new EventEmitter<Conjuro>();
    verDetallesConjuro(value: Conjuro): void {
        const id = Number(value?.Id ?? 0);
        const porId = (this.catalogoConjuros ?? []).find((conjuro) => Number(conjuro?.Id) === id)
            ?? (this.Personaje?.Conjuros ?? []).find((conjuro) => Number(conjuro?.Id) === id);
        if (porId) {
            this.conjuroDetalles.emit(porId);
            return;
        }

        const nombreBuscado = normalizarTexto(value?.Nombre ?? '');
        if (nombreBuscado.length < 1)
            return;
        const conjuroPorNombre = (this.catalogoConjuros ?? []).find((conjuro) => normalizarTexto(conjuro?.Nombre ?? '') === nombreBuscado)
            ?? (this.Personaje?.Conjuros ?? []).find((conjuro) => normalizarTexto(conjuro?.Nombre ?? '') === nombreBuscado);
        if (conjuroPorNombre)
            this.conjuroDetalles.emit(conjuroPorNombre);
    }

    verDetallesClaseDesdeFicha(nombreClase: string): void {
        const nombreBuscado = normalizarTexto(nombreClase ?? '');
        if (nombreBuscado.length < 1)
            return;

        const clase = (this.catalogoClases ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreBuscado);
        if (!clase)
            return;

        this.claseDetalles.emit(clase);
    }

    @Output() doteDetalles: EventEmitter<Dote | DoteContextual> = new EventEmitter<Dote | DoteContextual>();
    @Output() especialDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();

    verDetallesDote(value: Dote): void {
        const nombre = `${value?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;
        this.doteDetalles.emit(value);
    }

    verDetallesPlantillaDesdeFicha(payload: { id?: number | null; nombre: string; }): void {
        const id = Number(payload?.id ?? 0);
        if (Number.isFinite(id) && id > 0) {
            const porId = this.plantillasCatalogo.find((p) => Number(p.Id) === id)
                ?? this.plantillasSeleccionadas.find((p) => Number(p.Id) === id);
            if (porId) {
                this.plantillaDetalles.emit(porId);
                return;
            }
        }

        const nombreBuscado = normalizarTexto(payload?.nombre ?? '');
        if (nombreBuscado.length < 1)
            return;
        const plantillaPorNombre = this.plantillasCatalogo.find((p) => normalizarTexto(p.Nombre) === nombreBuscado)
            ?? this.plantillasSeleccionadas.find((p) => normalizarTexto(p.Nombre) === nombreBuscado);
        if (plantillaPorNombre)
            this.plantillaDetalles.emit(plantillaPorNombre);
    }

    @Output() racialDetallesPorNombre: EventEmitter<RacialReferencia> = new EventEmitter<RacialReferencia>();
    /** Los enlaces del detalle de la raza que se mira en el primer paso: sus subtipos, sus dotes y sus plantillas. */
    @Output() subtipoDetalles: EventEmitter<{ Id?: number | null; Nombre: string; }> = new EventEmitter<{ Id?: number | null; Nombre: string; }>();
    @Output() doteDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() plantillaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    /** Los enlaces de las vistas previas de clase y plantilla, por id o por nombre, como en Detalles. */
    @Output() conjuroDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() especialDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() doteDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    @Output() armaDetallesId: EventEmitter<number> = new EventEmitter<number>();
    @Output() armaduraDetallesId: EventEmitter<number> = new EventEmitter<number>();
    verDetallesRacialDesdeReferencia(referencia: RacialReferencia): void {
        const id = Number(referencia?.id);
        const nombre = `${referencia?.nombre ?? ''}`.trim();
        if (!Number.isFinite(id) && nombre.length < 1)
            return;

        this.racialDetallesPorNombre.emit({
            id: Number.isFinite(id) && id > 0 ? id : null,
            nombre,
        });
    }

    @Output() ventajaDetallesPorNombre: EventEmitter<{ nombre: string; origen?: string; }> = new EventEmitter<{ nombre: string; origen?: string; }>();
    verDetallesVentajaDesdeReferencia(referencia: { nombre: string; origen?: string; }): void {
        const nombre = `${referencia?.nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;

        const origen = `${referencia?.origen ?? ''}`.trim();
        this.ventajaDetallesPorNombre.emit({
            nombre,
            origen: origen.length > 0 ? origen : undefined,
        });
    }

    @Output() deidadDetallesPorNombre: EventEmitter<string> = new EventEmitter<string>();
    abrirDetallesDeidadSeleccionada(): void {
        const detalle = this.deidadSeleccionadaDetalle;
        if (!detalle)
            return;
        this.verDetallesDeidadDesdeReferencia(detalle.Nombre);
    }

    verDetallesDeidadDesdeReferencia(nombreDeidad: string): void {
        const nombre = `${nombreDeidad ?? ''}`.trim();
        if (nombre.length < 1)
            return;
        this.deidadDetallesPorNombre.emit(nombre);
    }

    @Output() rasgoDetalles: EventEmitter<Rasgo> = new EventEmitter<Rasgo>();
    verDetallesRasgo(value: Rasgo): void {
        const nombre = `${value?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;
        this.rasgoDetalles.emit(value);
    }

    @Output() monstruoDetalles: EventEmitter<MonstruoDetalle> = new EventEmitter<MonstruoDetalle>();
    verDetallesMonstruoDesdeFicha(monstruo: MonstruoDetalle): void {
        const id = Number(monstruo?.Id ?? 0);
        if (!Number.isFinite(id) || id <= 0)
            return;
        this.monstruoDetalles.emit(monstruo);
    }

    @Output() cerrarNuevoPersonajeSolicitado: EventEmitter<void> = new EventEmitter<void>();

    /**
     * Elige la raza. Una raza mutada abre antes el selector de su raza base (las bases las da la API); las demás se aplican
     * en el acto. La promesa acaba cuando la raza queda aplicada o pendiente de un selector.
     */
    seleccionarRaza(value: Raza): Promise<void> {
        this.cerrarSelectorRacialesOpcionalesContexto();
        // La combinada a la edad elegida de su base por edades: ya está combinada (su base ya se eligió).
        const base = this.baseDeLaRazaMirada;
        if (base && esRazaMutada(value) && Number(value.Id) === Number(this.razaMirada?.Id))
            return this.prepararSeleccionRazaFinal(value, base, true);
        if (!esRazaMutada(value)) {
            this.cerrarSelectorRazaBaseContexto();
            return this.prepararSeleccionRazaFinal(value, null);
        }

        return this.abrirSelectorRazaBase(value);
    }

    onToggleHomebrewRazaBase(value: boolean): void {
        this.incluirHomebrewRazaBase = value;
    }

    onInformacionRazaMutada(): void {
        Swal.fire({
            icon: 'info',
            title: 'Raza mutada',
            html: `
                <p style="text-align:left; margin-bottom:8px;">
                    Has seleccionado una <strong>raza mutada</strong>.
                </p>
                <p style="text-align:left; margin-bottom:8px;">
                    Ahora debes elegir una <strong>raza base</strong>, que será el origen de la mutación.
                </p>
                <p style="text-align:left; margin:0;">
                    El personaje se crea aplicando <strong>raza base -> mutación</strong>.
                </p>
            `,
            confirmButtonText: 'Entendido',
        });
    }

    onCerrarModalRazaBase(): void {
        this.cerrarSelectorRazaBaseContexto();
    }

    async onConfirmarRazaBase(razaBase: Raza): Promise<void> {
        const item = this.candidatasRazaBase.find((c) => Number(c.raza.Id) === Number(razaBase.Id));
        if (!item || !this.razaMutadaPendiente)
            return;
        const razaMutadaConfirmada = this.razaMutadaPendiente;
        if (!this.incluirHomebrewRazaBase && !item.raza.Oficial)
            return;

        if (item.estado === 'con_aviso' && item.avisos.length > 0) {
            const result = await Swal.fire({
                icon: 'warning',
                title: 'Validación parcial de prerrequisitos',
                // Los avisos son frases de la API: como texto, sin interpretarlos.
                text: item.avisos.join(' '),
                showCancelButton: true,
                confirmButtonText: 'Usar esta base',
            });
            if (!result.isConfirmed)
                return;
        }

        // Antes de cerrar el selector: una raza base homebrew (si la mutación ya lo era, ya se confirmó).
        const aceptada = await this.confirmarSiVuelveHomebrew(
            `Usar ${item.raza.Nombre} como raza base`,
            [motivoHomebrew('raza_base', item.raza)],
            () => undefined,
            razaMutadaConfirmada.Oficial === false,
        );
        if (!aceptada)
            return;
        this.cerrarSelectorRazaBaseContexto();
        await this.prepararSeleccionRazaFinal(razaMutadaConfirmada, item.raza);
    }

    /**
     * Abre el selector de la raza base con las que da la API (`GET /razas/{id}/bases`: las que cumplen lo que la mutación
     * pide de la base), cada una con su raza del catálogo. Lo que pide del personaje lo comprueba la API al guardar.
     */
    private async abrirSelectorRazaBase(razaMutada: Raza): Promise<void> {
        if (this.razasCatalogo.length < 1) {
            Swal.fire({
                icon: 'warning',
                title: 'No se pudo abrir el selector de base',
                text: 'Aún no está disponible el catálogo de razas. Inténtalo de nuevo en unos segundos.',
                showConfirmButton: true,
            });
            return;
        }

        let bases: BasesRazaMutada;
        try {
            bases = await this.razaSvc.getBasesDeRazaMutada(razaMutada.Id);
        } catch (error) {
            Swal.fire({
                icon: 'warning',
                title: 'No se pudo abrir el selector de base',
                text: mensajeDeError(error, 'No se pudieron leer las razas base.'),
                showConfirmButton: true,
            });
            return;
        }

        const catalogo = new Map(this.razasCatalogo.map((raza) => [Number(raza.Id), raza]));
        this.requisitosMutacionPendientes = { idRaza: Number(razaMutada.Id), requisitos: bases.Requisitos_del_personaje };
        this.razaMutadaPendiente = razaMutada;
        this.incluirHomebrewRazaBase = false;
        const tope = this.topeNepCampana;
        const cabe = (base: Raza): boolean => this.manualesCampana?.ofrece(base) !== false
            && (!tope || tope.saltable || !marcaFueraDelTope(tope, nepMinimoSobreBase(razaMutada, base, this.plantillasPorId)));
        this.candidatasRazaBase = bases.Bases
            .filter((base) => base.Id !== Number(razaMutada.Id) && catalogo.has(base.Id) && cabe(catalogo.get(base.Id) as Raza))
            .map((base) => ({ raza: catalogo.get(base.Id) as Raza, estado: base.Estado, avisos: base.Avisos }));
        this.reconstruirCandidatasRazaBaseModal();

        if (this.candidatasRazaBase.length < 1) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin razas base compatibles',
                text: bases.Bases.length > 0
                    ? 'La campaña no admite ninguna de sus razas base, por su NEP o por su manual.'
                    : 'No existe ninguna raza base que cumpla los prerrequisitos de esta raza mutada.',
                showConfirmButton: true,
            });
            this.cerrarSelectorRazaBaseContexto();
            return;
        }

        this.modalSelectorRazaBaseAbierto = true;
    }

    private cerrarSelectorRazaBaseContexto(): void {
        this.modalSelectorRazaBaseAbierto = false;
        this.razaMutadaPendiente = null;
        this.candidatasRazaBase = [];
        this.candidatasRazaBaseModal = [];
        this.incluirHomebrewRazaBase = false;
    }

    /**
     * La raza que se elige: con una raza mutada y su base, la que combina la API (`GET /razas/{id}/sobre/{idBase}`; la web
     * no combina); si no, la raza tal cual. Si tiene raciales opcionales, abre antes su selector.
     */
    private async prepararSeleccionRazaFinal(raza: Raza, razaBase: Raza | null, yaCombinada = false): Promise<void> {
        let razaElegida = raza;
        if (esRazaMutada(raza) && razaBase && !yaCombinada) {
            try {
                // Si la mutada se miró a una edad (trae sus edades), a esa edad.
                razaElegida = await this.razaSvc.getRazaSobreBase(raza.Id, razaBase.Id, raza.Paso_edad?.Id ?? null);
            } catch (error) {
                Swal.fire({
                    icon: 'warning',
                    title: 'No se pudo aplicar la raza mutada',
                    text: mensajeDeError(error, 'No se pudo aplicar la raza mutada sobre esa base.'),
                    showConfirmButton: true,
                });
                return;
            }
            // La combinada, con el ajuste y los DG que da la API: si no cabe en la campaña, no se elige.
            const marca = this.limitesRazas?.ocultar ? this.limitesRazas.marca(razaElegida) : '';
            if (marca) {
                Swal.fire({
                    icon: 'warning',
                    title: 'La campaña no admite esta raza',
                    text: `${razaElegida.Nombre} sobre ${razaBase.Nombre}: ${marca}.`,
                    showConfirmButton: true,
                });
                return;
            }
            // Una base por edades cuyas edades se quedan (el nacido del Infierno sobre un dragón): antes, su edad. Se mira la
            // combinada como una raza por edades, a la derecha, y el pie la elige a esa edad (`baseDeLaRazaMirada`).
            if (razaPorEdades(razaElegida) && !razaElegida.Paso_edad) {
                this.mirarRaza(razaElegida, razaBase);
                return;
            }
            // Un PNJ de una raza mutada que avanza su base (API 1.36.0; lienzo «Rol: añadir DG raciales en una sesión», C1):
            // antes, los DG de la base. Se mira la combinada, con «DG de la raza base» a la derecha, y el pie la elige a esos DG.
            if (razaConAvanceDg(razaElegida, this.esPnjCreacion) && opcionesAvanceDg(razaElegida.Avance_dg ?? null, false).some((o) => o.admitida)) {
                this.mirarRaza(razaElegida, razaBase);
                return;
            }
        }
        const razaEfectiva: Raza = JSON.parse(JSON.stringify(razaElegida ?? {}));
        const agrupacion = agruparRacialesPorOpcional(razaEfectiva?.Raciales ?? [], razaEfectiva?.Grupos_raciales);

        if (agrupacion.grupos.length < 1) {
            this.aplicarSeleccionRazaFinal(razaElegida, razaBase, null);
            return;
        }

        const gruposEvaluados = this.evaluarGruposRacialesOpcionales(
            razaEfectiva,
            razaBase,
            agrupacion.grupos
        );
        const gruposSinOpciones = gruposEvaluados.filter((grupo) => grupo.opciones.every((opcion) => opcion.estado === 'blocked'));
        if (gruposSinOpciones.length > 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Sin opciones raciales válidas',
                html: gruposSinOpciones
                    .map((grupo) => {
                        const motivos = grupo.opciones
                            .flatMap((opcion) => opcion.razones)
                            .filter((motivo, idx, arr) => arr.indexOf(motivo) === idx);
                        const detalle = motivos.length > 0
                            ? `<br><small>${motivos.join('<br>')}</small>`
                            : '';
                        return `El grupo opcional ${grupo.grupo} no tiene opciones habilitadas.${detalle}`;
                    })
                    .join('<br><br>'),
                confirmButtonText: 'Entendido',
            });
            return;
        }

        this.abrirSelectorRacialesOpcionales(razaElegida, razaBase, gruposEvaluados);
    }

    onCerrarModalRacialesOpcionales(): void {
        const resolver = this.resolverEleccionRacial;
        this.resolverEleccionRacial = null;
        const dePlantilla = this.resolverEleccionPlantilla;
        this.resolverEleccionPlantilla = null;
        this.cerrarSelectorRacialesOpcionalesContexto();
        resolver?.(null);
        dePlantilla?.(null);
    }

    /**
     * Las elecciones de un grupo opcional que da la progresión de sus rasgos (`Elige_opcional`: el segundo sigilo de poder
     * del iluminiano a 2.º nivel), una a una, con el selector de raciales opcionales de la raza y solo los de ese grupo que
     * aún no tiene. Sin ninguno que elegir, se da por hecha. `false` si se cierra sin elegir (el paso se queda donde está).
     */
    private async resolverEleccionesRacialesPendientes(): Promise<boolean> {
        const hechas = await this.nuevoPSvc.resolverEleccionesRacialesPendientes(({ grupos, titulo }) =>
            new Promise<string | null>((resolve) => {
                this.resolverEleccionRacial = resolve;
                this.abrirModalRacialesOpcionales(this.razaSeleccionada?.Nombre, grupos, titulo);
            }));
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return hechas;
    }

    onInformacionRacialesOpcionales(): void {
        const nombreRaza = `${this.razaContextoOpcionalesNombre ?? ''}`.trim() || 'esta raza';
        Swal.fire({
            icon: 'info',
            title: 'Raciales opcionales',
            html: `
                <p style="text-align:left; margin-bottom:8px;">
                    ${this.resolverEleccionPlantilla ? 'Estas opciones son de la plantilla' : 'Estas opciones aparecen porque tu personaje cuenta como'} <strong>${nombreRaza}</strong>.
                </p>
                <p style="text-align:left; margin:0;">
                    Debes elegir las opciones válidas de cada grupo (una, salvo que el grupo diga cuántas).
                </p>
            `,
            confirmButtonText: 'Entendido',
        });
    }

    onVerDetalleRacialOpcional(referencia: RacialReferencia): void {
        this.verDetallesRacialDesdeReferencia(referencia);
    }

    onConfirmarRacialesOpcionales(seleccion: SeleccionRacialesOpcionales): void {
        if (!this.contextoRazaPendienteOpcionales && !this.resolverEleccionRacial && !this.resolverEleccionPlantilla)
            return;
        const seleccionValida = this.gruposRacialesOpcionalesModal.every((grupo) => seleccionDelGrupoEvaluadoValida(grupo, seleccion?.[grupo.grupo]));
        if (!seleccionValida) {
            Swal.fire({
                icon: 'warning',
                title: 'Selección incompleta',
                text: 'Debes elegir una opción válida en cada grupo opcional.',
                showConfirmButton: true,
            });
            return;
        }

        if (this.resolverEleccionPlantilla) {
            const resolver = this.resolverEleccionPlantilla;
            this.resolverEleccionPlantilla = null;
            this.cerrarSelectorRacialesOpcionalesContexto();
            resolver({ ...seleccion });
            return;
        }
        // Una elección de la progresión (un solo grupo): su rasgo, sin el aviso de homebrew (lo es de su raza, ya elegida).
        if (this.resolverEleccionRacial) {
            const resolver = this.resolverEleccionRacial;
            this.resolverEleccionRacial = null;
            const grupo = this.gruposRacialesOpcionalesModal[0];
            this.cerrarSelectorRacialesOpcionalesContexto();
            resolver(clavesDeLaSeleccion(seleccion?.[grupo?.grupo ?? 0])[0] ?? '');
            return;
        }
        // Antes de cerrar el selector: los raciales homebrew elegidos (si la raza o su base ya lo eran, ya se confirmó).
        const contexto = this.contextoRazaPendienteOpcionales;
        if (!contexto)
            return;
        const motivos = this.gruposRacialesOpcionalesModal.flatMap((grupo) => {
            const claves = clavesDeLaSeleccion(seleccion?.[grupo.grupo]);
            return grupo.opciones
                .filter((opcion) => claves.includes(opcion.clave))
                .map((opcion) => motivoHomebrew('racial', opcion.racial));
        });
        const razaYaHomebrew = contexto.raza?.Oficial === false || contexto.razaBase?.Oficial === false;
        void this.confirmarSiVuelveHomebrew('Elegir raciales homebrew', motivos, () => {
            this.seleccionRacialesOpcionalesPendiente = { ...seleccion };
            this.aplicarSeleccionRazaFinal(contexto.raza, contexto.razaBase, this.seleccionRacialesOpcionalesPendiente);
        }, razaYaHomebrew);
    }

    private abrirSelectorRacialesOpcionales(
        raza: Raza,
        razaBase: Raza | null,
        grupos: GrupoRacialOpcionalModal[]
    ): void {
        this.contextoRazaPendienteOpcionales = { raza, razaBase };
        this.abrirModalRacialesOpcionales(raza?.Nombre, grupos.map((grupo) => ({
            grupo: grupo.grupo,
            elecciones: grupo.elecciones ?? 1,
            maximoConAjuste: grupo.maximoConAjuste ?? null,
            opciones: grupo.opciones.map((opcion) => ({
                clave: opcion.clave,
                racial: opcion.racial,
                estado: opcion.estado,
                razones: [...(opcion.razones ?? [])],
                advertencias: [...(opcion.advertencias ?? [])],
            })),
        })));
    }

    /** Abre el selector de rasgos opcionales sin nada elegido, para una raza, una elección de su progresión o una plantilla. */
    private abrirModalRacialesOpcionales(nombre: string | null | undefined, grupos: GrupoRacialOpcionalModal[],
        titulo = TITULO_RACIALES_OPCIONALES): void {
        this.razaContextoOpcionalesNombre = `${nombre ?? ''}`.trim();
        this.seleccionRacialesOpcionalesPendiente = {};
        this.gruposRacialesOpcionalesModal = grupos;
        this.tituloSelectorRacialesOpcionales = titulo;
        this.modalSelectorRacialesOpcionalesAbierto = true;
    }

    private evaluarGruposRacialesOpcionales(
        razaEfectiva: Raza,
        razaBase: Raza | null,
        grupos: GrupoRacialesOpcionales[],
    ): GrupoRacialOpcionalModal[] {
        const identidad = buildIdentidadPrerrequisitos(
            razaEfectiva,
            razaBase,
            razaEfectiva?.Subtipos ?? [],
            null,
            { catalogoSubtipos: this.nuevoPSvc.CatalogoSubtipos },
        );
        // Una característica que aún no tiene deja el prerrequisito «sin comprobar», con aviso (no lo da por incumplido).
        const caracteristicas = this.nuevoPSvc.caracteristicasActuales({ sinValor: 'sinComprobar' });
        return evaluarGruposParaSelectorRacial(grupos, identidad, caracteristicas);
    }

    private cerrarSelectorRacialesOpcionalesContexto(): void {
        this.modalSelectorRacialesOpcionalesAbierto = false;
        this.contextoRazaPendienteOpcionales = null;
        this.razaContextoOpcionalesNombre = '';
        this.gruposRacialesOpcionalesModal = [];
        this.seleccionRacialesOpcionalesPendiente = {};
        this.tituloSelectorRacialesOpcionales = TITULO_RACIALES_OPCIONALES;
    }

    private aplicarSeleccionRazaFinal(
        raza: Raza,
        razaBase: Raza | null,
        seleccionOpcionales: SeleccionRacialesOpcionales | null
    ): void {
        // Los dominios que elige su raza para su lanzamiento racial (tanda 8o), con el selector de los dominios del clérigo;
        // sin candidatas (casi todas), se aplica en el acto.
        if (raza?.Lanzamiento?.Listas_a_elegir) {
            void this.elegirDominiosRaciales(raza).then((dominios) => {
                if (dominios !== null)
                    this.aplicarRazaConSusDominios(raza, razaBase, seleccionOpcionales, dominios);
            });
            return;
        }
        this.aplicarRazaConSusDominios(raza, razaBase, seleccionOpcionales, []);
    }

    private aplicarRazaConSusDominios(
        raza: Raza,
        razaBase: Raza | null,
        seleccionOpcionales: SeleccionRacialesOpcionales | null,
        dominiosRaciales: number[]
    ): void {
        const aplicado = this.nuevoPSvc.seleccionarRaza(raza, razaBase, seleccionOpcionales, dominiosRaciales);
        if (!aplicado)
            return;

        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        const pendientes = this.requisitosMutacionPendientes;
        const deLaMutada = !!razaBase && esRazaMutada(raza) && pendientes?.idRaza === Number(raza.Id);
        this.requisitosMutacion = deLaMutada ? [...(pendientes?.requisitos ?? [])] : [];
        this.razaMutadaRequisitosNombre = deLaMutada ? `${raza.Nombre ?? ''}` : '';
        this.requisitosMutacionPendientes = null;
        // Lo que ya se pidió (sin alineamiento, al abrir el selector de la base).
        this.razaYBaseRequisitos = deLaMutada ? { idRaza: Number(raza.Id), idBase: Number(razaBase?.Id) } : null;
        this.requisitosMutacionPedidos = deLaMutada ? this.claveRequisitosMutacion(null) : '';
        this.normalizarDeidadSeleccionada();
        this.cerrarSelectorRacialesOpcionalesContexto();
        this.ventanaDetalleAbierta = false;
        this.resetHardAlignmentOverride();
        this.clasesConAlineamientoSaltado.clear();
        this.homebrewPorClaseAplicada = false;
        this.plantillasConRequisitosSaltados.clear();
        this.normalizarAlineamientoSeleccionado();
        this.recalcularOficialidad();
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        void this.refrescarRequisitosMutacion();
        void this.leerCatalogoConjuros();
        this.ponerLaUnicaCampanaQueDirige();
        this.irABasicos();
    }

    private claveRequisitosMutacion(idAlineamiento: number | null): string {
        const elegidas = this.razaYBaseRequisitos;
        return elegidas ? `${elegidas.idRaza}|${elegidas.idBase}|${idAlineamiento ?? ''}` : '';
    }

    /**
     * Vuelve a pedir lo que la raza mutada pide del personaje con su alineamiento básico (`GET /razas/{id}/bases
     * ?idAlineamiento=`), para que el aviso de Básicos diga si se cumple. Solo si cambia la raza, la base o el
     * alineamiento; sin alineamiento elegido, se quedan las frases sin comprobar. Si falla, se quedan las que había.
     */
    async refrescarRequisitosMutacion(): Promise<void> {
        const elegidas = this.razaYBaseRequisitos;
        const idAlineamiento = this.resolverIdAlineamientoCreacion();
        if (!elegidas || idAlineamiento === null)
            return;
        const clave = this.claveRequisitosMutacion(idAlineamiento);
        if (clave === this.requisitosMutacionPedidos)
            return;
        this.requisitosMutacionPedidos = clave;
        try {
            const bases = await this.razaSvc.getBasesDeRazaMutada(elegidas.idRaza, idAlineamiento);
            if (this.requisitosMutacionPedidos === clave)
                this.requisitosMutacion = [...bases.Requisitos_del_personaje];
        } catch {
            if (this.requisitosMutacionPedidos === clave)
                this.requisitosMutacionPedidos = '';
        }
    }

    /** Si algún requisito de la raza mutada no se cumple (con el alineamiento elegido o, al terminar, con todo). */
    get requisitosMutacionIncumplidos(): boolean {
        return this.requisitosMutacion.some((requisito) => requisito.Cumple === false);
    }

    /**
     * Al terminar, antes de las tiradas de PG: lo que la raza mutada pide del personaje, comprobado por la API con todo lo
     * que ya tiene (`POST /razas/{id}/requisitos-del-personaje`: el alineamiento, las características, el nivel, los DG,
     * las clases, el NEP, las dotes y el nivel de lanzador, con lo mismo que manda el alta), para avisar como del
     * alineamiento en vez de enterarse al guardar. Si algo no se cumple, avisa con sus frases y no sigue; el aviso de
     * Básicos se queda con lo comprobado. Si la API no responde, sigue: el alta lo comprueba igual al guardar.
     */
    private async comprobarRequisitosMutacionAntesDeGuardar(): Promise<boolean> {
        const elegidas = this.razaYBaseRequisitos;
        if (!elegidas)
            return true;
        let requisitos: RequisitoDelPersonajeMutacion[];
        try {
            requisitos = await this.razaSvc.comprobarRequisitosDelPersonaje(
                elegidas.idRaza,
                this.personajeSvc.consultaRequisitosMutacion(this.Personaje, elegidas.idBase, this.resolverIdAlineamientoCreacion(),
                    this.nuevoPSvc.getProgresionLanzadorPersistible())
            );
        } catch {
            return true;
        }
        this.requisitosMutacion = [...requisitos];
        const incumplidos = requisitos.filter((requisito) => requisito.Cumple === false);
        if (incumplidos.length < 1)
            return true;
        await Swal.fire({
            icon: 'warning',
            title: `${this.razaMutadaRequisitosNombre} pide del personaje`,
            text: `No se cumple: ${incumplidos.map((requisito) => requisito.Frase).join('; ')}. `
                + 'Así no se podrá guardar el personaje con esta raza.',
            showConfirmButton: true,
        });
        return false;
    }

    private reconstruirCandidatasRazaBaseModal(): void {
        this.candidatasRazaBaseModal = this.candidatasRazaBase.map((item) => ({
            raza: item.raza,
            estado: item.estado,
            advertencias: item.avisos,
        }));
    }

    alternarHomebrewPlantillas(): void {
        if (this.homebrewForzado) {
            return;
        }
        this.incluirHomebrewPlantillas = !this.incluirHomebrewPlantillas;
        this.recalcularPlantillasVisibles();
    }

    onFiltroPlantillasTextoChange(value: string): void {
        this.filtroPlantillasTexto = value ?? '';
        this.recalcularPlantillasVisibles();
    }

    onFiltroPlantillasManualChange(value: string): void {
        this.filtroPlantillasManual = value ?? 'Cualquiera';
        this.recalcularPlantillasVisibles();
    }

    /**
     * Elige una plantilla; una homebrew en una ficha oficial, tras confirmarlo. `alElegir` se hace justo antes de añadirla,
     * solo si se elige (al cancelar, nada).
     */
    seleccionarPlantilla(plantilla: Plantilla, alElegir: () => void = () => undefined): Promise<boolean> {
        return this.confirmarSiVuelveHomebrew(`Elegir ${plantilla?.Nombre ?? 'la plantilla'}`, [motivoHomebrew('plantilla', plantilla)], () => {
            this.conSusElecciones(plantilla, (seleccion) => {
                alElegir();
                this.aplicarPlantilla(plantilla, seleccion);
            });
        });
    }

    /**
     * Si la plantilla tiene rasgos a elegir (la variedad del semidragón), los pide con el selector de rasgos opcionales y
     * sigue con lo elegido; al cerrarlo sin elegir, no la toma. Sin ellos, sigue en el acto.
     */
    private conSusElecciones(plantilla: Plantilla, seguir: (seleccion: SeleccionRacialesOpcionales | null) => void): void {
        const grupos = this.nuevoPSvc.gruposAElegirDeLaPlantilla(plantilla);
        if (grupos.length < 1) {
            seguir(null);
            return;
        }
        this.abrirModalRacialesOpcionales(plantilla?.Nombre, grupos, `Las elecciones de ${`${plantilla?.Nombre ?? ''}`.trim()}`);
        this.resolverEleccionPlantilla = (seleccion) => {
            if (seleccion)
                seguir(seleccion);
        };
    }

    /** Añade la plantilla ya confirmada y recalcula lo que depende de ella. */
    private aplicarPlantilla(plantilla: Plantilla, seleccion: SeleccionRacialesOpcionales | null): void {
        const agregado = this.nuevoPSvc.agregarPlantillaSeleccion(plantilla, seleccion);
        if (!agregado)
            return;
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        this.recalcularOficialidad();
    }

    /** Si la campaña deja saltarse los prerrequisitos de una plantilla (`campanaDejaSaltarRequisitosPlantilla`). */
    get puedeSaltarRequisitosPlantilla(): boolean {
        return campanaDejaSaltarRequisitosPlantilla(this.effectiveSelectedCampaignPolicy);
    }

    /**
     * Elige una plantilla que no cumple sus prerrequisitos (y solo eso: `saltable`), con el aviso de homebrew de siempre.
     * La API no los comprueba al guardar; el personaje queda como homebrew mientras la plantilla siga elegida
     * (`docs/publica/REGLAS_DE_CREACION.md`).
     */
    async elegirPlantillaSaltandoRequisitos(item: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }): Promise<void> {
        if (!item?.evaluacion?.saltable || !this.puedeSaltarRequisitosPlantilla)
            return;
        const motivos = [...item.evaluacion.razones, motivoHomebrew('plantilla', item.plantilla)];
        await this.confirmarSiVuelveHomebrew(`Elegir ${item.plantilla.Nombre} sin cumplir sus requisitos`, motivos, () => {
            this.conSusElecciones(item.plantilla, (seleccion) => {
                this.plantillasConRequisitosSaltados.add(Number(item.plantilla.Id));
                this.plantillaMirada = null;
                this.aplicarPlantilla(item.plantilla, seleccion);
            });
        });
    }

    /**
     * Antes de aplicar una elección que vuelve homebrew la ficha (guía de nuevo personaje, «Homebrew»): si ya es homebrew
     * por otra cosa (`yaEsHomebrew`, por defecto la ficha tal como está) o la elección no tiene motivos, no pregunta y la
     * aplica en el acto; si no, la confirma con sus motivos (`confirmarEleccionHomebrew`) y solo si acepta la aplica. Al
     * cancelar no se aplica nada y la ficha sigue oficial. `true` si se aplicó.
     */
    private confirmarSiVuelveHomebrew(
        titulo: string,
        motivos: (string | null | undefined)[],
        aplicar: () => void = () => undefined,
        yaEsHomebrew: boolean = this.personajeNoOficial,
    ): Promise<boolean> {
        const pendientes = motivosQueConfirmar(motivos, yaEsHomebrew);
        if (pendientes.length < 1) {
            aplicar();
            return Promise.resolve(true);
        }
        return confirmarEleccionHomebrew(titulo, pendientes).then((acepta) => {
            if (acepta)
                aplicar();
            return acepta;
        });
    }

    /** La plantilla cuya vista previa está abierta (pulsar su tarjeta); se elige con su botón del pie. */
    plantillaMirada: Plantilla | null = null;

    abrirPlantilla(plantilla: Plantilla): void {
        this.plantillaMirada = plantilla;
    }

    /** Si la plantilla que se mira está entre las que puede tomar. */
    get plantillaMiradaElegible(): boolean {
        const id = Number(this.plantillaMirada?.Id);
        return this.plantillasElegibles.some((plantilla) => Number(plantilla.Id) === id);
    }

    /** Por qué no puede tomar la plantilla que se mira (campaña, formato o requisitos), o `null`. */
    get bloqueoPlantillaMirada(): { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; } | null {
        const id = Number(this.plantillaMirada?.Id);
        if (!this.plantillaMirada)
            return null;
        return [...this.plantillasBloqueadasCampana, ...this.plantillasBloqueadasUnknown, ...this.plantillasBloqueadasFailed]
            .find((item) => Number(item.plantilla.Id) === id) ?? null;
    }

    elegirPlantillaMirada(): void {
        if (!this.plantillaMirada || !this.plantillaMiradaElegible)
            return;
        void this.seleccionarPlantilla(this.plantillaMirada, () => { this.plantillaMirada = null; });
    }

    /** La nota del pie de plantillas va en tono de aviso si no puede tomar la que mira o no la admite la campaña. */
    get avisoPasoPlantillas(): boolean {
        return !!this.bloqueoPlantillaMirada
            || (this.plantillaMiradaElegible && this.marcasPlantillas.has(Number(this.plantillaMirada?.Id)));
    }

    /** La nota del pie del paso de plantillas. */
    get notaPasoPlantillas(): string {
        if (!this.plantillaMirada)
            return 'Pulsa una plantilla para verla a la derecha. Las heredadas o de la raza ya vienen puestas. Un paso hecho no se puede deshacer.';
        if (this.bloqueoPlantillaMirada)
            return this.bloqueoPlantillaMirada.evaluacion.razones.join(' · ');
        const marca = this.marcasPlantillas.get(Number(this.plantillaMirada.Id));
        if (this.plantillaMiradaElegible && marca)
            return comoMaster(marca);
        if (this.plantillaMiradaElegible)
            return 'Elígela con su botón; puedes tomar varias antes de continuar.';
        return 'Ya la tienes elegida.';
    }

    /** Si sigue elegida alguna plantilla con los prerrequisitos saltados. */
    private get haySaltoRequisitosPlantilla(): boolean {
        return this.plantillasSeleccionadas.some((plantilla) => this.plantillasConRequisitosSaltados.has(Number(plantilla?.Id)));
    }

    getEtiquetaDgsAdicionalesPlantilla(plantilla: Plantilla): string {
        const mult = Number(plantilla?.Licantronia_dg?.Multiplicador ?? 0);
        const dado = `${plantilla?.Licantronia_dg?.Dado ?? ''}`.trim().toUpperCase();
        if (!Number.isFinite(mult) || mult <= 0 || dado.length < 1)
            return '';

        // Los PG de esos DG suman la Con del personaje en su forma animal (Manual de monstruos, «Licántropo»).
        const con = Number(plantilla?.Modificadores_forma_animal?.Constitucion ?? 0);
        return Number.isFinite(con) && con !== 0
            ? `${mult}${dado} PGs · Con ${textoConSigno(con)} en forma animal`
            : `${mult}${dado} PGs`;
    }

    esPlantillaConfirmada(plantilla: Plantilla): boolean {
        return this.nuevoPSvc.esPlantillaConfirmada(Number(plantilla?.Id));
    }

    esPlantillaOtorgadaPorRaza(plantilla: Plantilla): boolean {
        return this.nuevoPSvc.esPlantillaOtorgadaPorRaza(Number(plantilla?.Id));
    }

    getEtiquetaEstadoPlantillaSeleccionada(plantilla: Plantilla): string {
        if (this.esPlantillaOtorgadaPorRaza(plantilla))
            return 'Raza';
        return this.esPlantillaConfirmada(plantilla) ? 'Fijada' : 'Actual';
    }

    getClaseEstadoPlantillaSeleccionada(plantilla: Plantilla): string {
        if (this.esPlantillaOtorgadaPorRaza(plantilla))
            return 'fixed';
        return this.esPlantillaConfirmada(plantilla) ? 'fixed' : 'info';
    }

    puedeQuitarPlantillaSeleccion(plantilla: Plantilla): boolean {
        return !this.esPlantillaConfirmada(plantilla);
    }

    quitarPlantillaSeleccion(idPlantilla: number): void {
        this.nuevoPSvc.quitarPlantillaSeleccion(idPlantilla);
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        this.recalcularOficialidad();
    }

    limpiarSeleccionPlantillas(): void {
        this.nuevoPSvc.limpiarPlantillasSeleccion();
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        this.recalcularOficialidad();
    }

    async continuarDesdePlantillas(): Promise<void> {
        if (!this.caracteristicasGeneradas) {
            return;
        }
        if (!await this.ensureSelectedCampaignPolicyReady())
            return;
        const retornoFinNivelPendiente = this.nuevoPSvc.consumirRetornoFinNivelPendientePlantillas();
        const plantillasPendientesConfirmacion = this.nuevoPSvc.getPlantillasSeleccionadasPendientesConfirmacion();

        this.nuevoPSvc.registrarAumentosPendientesPorProgresion('Plantillas confirmadas');
        const aumentosCompletados = await this.abrirSelectorAumentosCaracteristica();
        if (!aumentosCompletados)
            return;

        this.nuevoPSvc.confirmarSeleccionActualPlantillas();
        if (this.nuevoPSvc.iniciarDistribucionHabilidadesPorPlantillasDG(plantillasPendientesConfirmacion)) {
            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
            this.recalcularPlantillasVisibles();
            this.recalcularClasesVisibles();
            this.sincronizarTabConPaso();
            return;
        }

        const siguientePaso: StepNuevoPersonaje = retornoFinNivelPendiente || this.campaignForbidsAdvantages ? 'clases' : 'ventajas';
        this.nuevoPSvc.actualizarPasoActual(siguientePaso);
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        this.sincronizarTabConPaso();
    }

    continuarDesdeVentajas(): void {
        if (!this.puedeContinuarVentajas) {
            return;
        }
        this.nuevoPSvc.actualizarPasoActual('clases');
        this.recalcularClasesVisibles();
        this.sincronizarTabConPaso();
    }

    /** Abre la vista previa de una clase (pulsar su fila); se elige con «Elegir y continuar». */
    abrirClase(clase: Clase): void {
        this.claseSeleccionadaId = Number(clase?.Id);
    }

    /** La nota del pie del paso de clases: qué hacer, o por qué no se puede elegir la que se mira. */
    get notaPasoClases(): string {
        const item = this.claseSeleccionadaActual;
        if (!item && this.totalNivelesClaseActual < 1) {
            if (!this.puedeTerminarSinClases)
                return `${MOTIVO_PJ_SIN_CLASE} Pulsa una clase para ver a la derecha su siguiente nivel antes de elegirla.`;
            const dgs = this.dgsRacialesCreacion;
            const deDonde = dgs > 0
                ? `sale solo de sus ${dgs} DG raciales`
                : 'su raza no tiene DG raciales: ataque base, salvaciones y PG quedan a 0';
            return `Sin clases, ${deDonde}. Termina con «Terminar sin clases» o pulsa una clase para verla a la derecha.`;
        }
        if (!item) {
            const limite = this.limiteNepCampana();
            return limite && toInt(this.Personaje?.NEP) >= limite.maximo
                ? `Ya tiene el NEP de la campaña: termina con «${this.textoFinalizarCreacion}».`
                : 'Pulsa una clase para ver a la derecha su siguiente nivel antes de elegirla.';
        }
        if (!item.puedeAplicarse)
            return this.motivoDeLaCampana(item) || 'No puedes elegirla: no cumple sus requisitos.';
        const marca = this.manualesCampana?.marca(item.clase);
        if (marca)
            return comoMaster(marca);
        return 'Elígela con «Elegir y continuar». Un paso hecho no se puede deshacer.';
    }

    /** Por qué la campaña no deja elegir esa clase; `''` si la deja. */
    motivoDeLaCampana(item: ClaseListadoItem): string {
        return item.campaignBlockedReason ? `No puedes elegirla: ${item.campaignBlockedReason.replace(/^bloqueada por campaña: /, '')}.` : '';
    }

    /** La nota del pie de clases va en tono de aviso si no puede elegir la que mira o si un PJ no puede quedarse sin clases. */
    get avisoPasoClases(): boolean {
        const item = this.claseSeleccionadaActual;
        return item ? !this.puedeAplicarClaseSeleccionada || !!this.manualesCampana?.marca(item.clase) : this.totalNivelesClaseActual < 1 && !this.puedeTerminarSinClases;
    }

    onFiltroClasesTextoChange(value: string): void {
        this.filtroClasesTexto = value ?? '';
        this.recalcularClasesVisibles();
    }

    onFiltroClasesManualChange(value: string): void {
        this.filtroClasesManual = value ?? 'Cualquiera';
        this.recalcularClasesVisibles();
    }

    onFiltroClasesTipoLanzadorChange(value: FiltroTipoLanzadorClase): void {
        this.filtroClasesTipoLanzador = value ?? 'todas';
        this.recalcularClasesVisibles();
    }

    onFiltroClasesRolChange(value: FiltroRolClase): void {
        this.filtroClasesRol = value ?? 'todas';
        this.recalcularClasesVisibles();
    }

    onFiltroClasesPrestigioChange(value: FiltroPrestigioClase): void {
        this.filtroClasesPrestigio = value ?? 'todas';
        this.recalcularClasesVisibles();
    }

    alternarHomebrewClases(): void {
        if (this.homebrewForzado)
            return;
        this.incluirHomebrewClases = !this.incluirHomebrewClases;
        this.recalcularClasesVisibles();
    }

    /**
     * En una campaña con límite de NEP, una clase que hace aparecer o subir la penalización de PX baja el NEP máximo del
     * personaje (`limiteNepConPenalizacion`): se avisa antes de aplicarla, con la penalización y el máximo que quedaría.
     * Si con ese nivel ya pasa del máximo, no se puede (la lista ya la atenúa; la política pudo llegar después) y no se
     * aplica. `true` si se sigue.
     */
    private async confirmarPenalizacionConLimiteNep(clase: Clase): Promise<boolean> {
        // Sin niveles épicos en la campaña, el nivel que pasa de NEP 20 no se puede (la lista ya lo atenúa).
        if (this.sinNivelesEpicosCampana && esEpico(this.nuevoPSvc.nepConUnNivelMas())) {
            await Swal.fire({
                icon: 'warning',
                title: 'La campaña no permite este nivel',
                text: mensajeNivelesEpicosNoPermitidos(this.nuevoPSvc.nepConUnNivelMas()),
                confirmButtonText: 'Entendido',
            });
            this.recalcularClasesVisibles();
            return false;
        }
        const penalizacion = this.nuevoPSvc.penalizacionExperiencia(clase);
        const limite = this.limiteNepCampana(penalizacion);
        if (!limite)
            return true;
        const motivo = motivoLimiteNepCampana(limite, this.nuevoPSvc.nepConUnNivelMas());
        if (motivo) {
            await Swal.fire({
                icon: 'warning',
                title: 'La campaña no permite este nivel',
                text: `${mayusculaInicial(motivo)}. Así no se podría guardar el personaje.`,
                confirmButtonText: 'Entendido',
            });
            this.recalcularClasesVisibles();
            return false;
        }
        const aviso = avisoPenalizacionConLimite(limite, this.nuevoPSvc.penalizacionExperiencia().porcentaje);
        if (!aviso)
            return true;
        const confirmacion = await Swal.fire({
            icon: 'warning',
            title: 'Penalización de experiencia',
            text: `${aviso} ${textoPenalizacionExperiencia(penalizacion)}`,
            showCancelButton: true,
            confirmButtonText: `Elegir ${`${clase?.Nombre ?? 'la clase'}`.trim()} igualmente`,
        });
        return confirmacion.isConfirmed;
    }

    private aplicandoClase = false;

    /** Un solo nivel por vez: mientras se leen los catálogos, otra pulsación aplicaría el mismo nivel dos veces. */
    async continuarDesdeClases(): Promise<void> {
        if (this.aplicandoClase)
            return;
        this.aplicandoClase = true;
        try {
            await this.aplicarClaseMirada();
        } finally {
            this.aplicandoClase = false;
        }
    }

    private async aplicarClaseMirada(): Promise<void> {
        const seleccion = this.claseSeleccionadaActual;
        if (!seleccion || !seleccion.puedeAplicarse)
            return;

        if (!await this.ensureSelectedCampaignPolicyReady())
            return;
        if (!await this.confirmarPenalizacionConLimiteNep(seleccion.clase))
            return;

        const primerNivelClase = Number(seleccion.siguienteNivel ?? 0) === 1;
        const requiereAvisoAlineamiento = primerNivelClase
            && (seleccion.compatAlineamiento.requiereConfirmacion || seleccion.bloqueoSoloAlineamiento);
        const detalleAlineamiento = seleccion.compatAlineamiento.tooltip;
        if (requiereAvisoAlineamiento) {
            if (!this.canIgnoreAlignmentRestrictionsForCurrentContext) {
                await Swal.fire({
                    icon: 'warning',
                    title: 'La campaña no permite esta clase',
                    html: `${detalleAlineamiento}<br><br><strong>Esta campaña no permite saltarse restricciones de alineamiento. Debes elegir una clase compatible.</strong>`,
                    showConfirmButton: true,
                    confirmButtonText: 'Entendido',
                });
                return;
            }
        }
        // Una clase homebrew, saltarse su alineamiento o, en el primer nivel del personaje, una edad que no llega a la
        // inicial de la clase (tabla 6-4) vuelven homebrew la ficha: se confirma antes de aplicarla.
        const motivosClase = [
            requiereAvisoAlineamiento ? detalleAlineamiento : null,
            primerNivelClase ? motivoHomebrew('clase', seleccion.clase) : null,
            this.nuevoPSvc.clasePrimerNivel()
                ? null
                : motivoEdadInicial(this.Personaje?.Edad, this.razaSeleccionada, seleccion.clase?.Grupo_edad_inicial, seleccion.clase?.Nombre) || null,
        ];
        const tituloClase = requiereAvisoAlineamiento ? 'Aviso de alineamiento de clase' : `Elegir ${seleccion.clase?.Nombre ?? 'la clase'}`;
        if (!await this.confirmarSiVuelveHomebrew(tituloClase, motivosClase))
            return;

        // El nivel estándar o uno de sustitución (R8, D2): lo que pide el nivel se lee ya con el elegido.
        if (!await this.elegirNivelDeSustitucion(seleccion.clase))
            return;

        let seleccionesOpcionales: SeleccionOpcionalesClase | null = null;
        let seleccionesDominios: SeleccionDominiosClase | null = null;
        const gruposOpcionales = this.nuevoPSvc.obtenerOpcionalesSiguienteNivelClase(seleccion.clase);
        if (gruposOpcionales.length > 0) {
            seleccionesOpcionales = await this.solicitarSeleccionesOpcionalesClase(gruposOpcionales);
            if (!seleccionesOpcionales)
                return;
        }

        let seleccionesExtrasEspeciales: SeleccionExtrasEspecialesClase | null = null;
        const especialesExtraPendientes = this.nuevoPSvc.obtenerEspecialesExtraPendientesSiguienteNivelClase(
            seleccion.clase,
            seleccionesOpcionales
        );
        if (especialesExtraPendientes.length > 0) {
            seleccionesExtrasEspeciales = await this.solicitarExtrasEspecialesClase(especialesExtraPendientes);
            if (!seleccionesExtrasEspeciales)
                return;
        }

        const dominiosPendientes = this.nuevoPSvc.obtenerDominiosPendientesSiguienteNivelClase(seleccion.clase);
        if (dominiosPendientes && dominiosPendientes.cantidad > 0) {
            seleccionesDominios = await this.solicitarSeleccionesDominiosClase(dominiosPendientes, seleccion.clase?.Nombre);
            if (!seleccionesDominios)
                return;
        }

        if (!this.conjurosCatalogoCargado)
            await this.diciendo('Cargando los conjuros…', () => this.asegurarCatalogoConjuros());

        let seleccionesAumentosClaseLanzadora: SeleccionAumentosClaseLanzadora | null = null;
        let seleccionAumentoClaseMoldeadora: number | null = null;
        let seleccionConjurosAdicionales: DestinoConjuroAdicional[] | null = null;
        const aplicar = () => this.nuevoPSvc.aplicarSiguienteNivelClase(
            seleccion.clase,
            seleccionesOpcionales,
            seleccionesDominios,
            seleccion.bloqueoSoloAlineamiento,
            seleccionesAumentosClaseLanzadora,
            seleccionesExtrasEspeciales,
            seleccionAumentoClaseMoldeadora,
            seleccionConjurosAdicionales
        );
        let resultado = aplicar();
        if (!resultado.aplicado && (resultado.aumentosClaseLanzadoraPendientes ?? []).length > 0) {
            seleccionesAumentosClaseLanzadora = await elegirAumentosClaseLanzadora(
                seleccion.clase?.Nombre ?? 'Clase',
                resultado.aumentosClaseLanzadoraPendientes ?? []
            );
            if (!seleccionesAumentosClaseLanzadora)
                return;
            resultado = aplicar();
        }
        if (!resultado.aplicado && resultado.aumentoClaseMoldeadoraPendiente) {
            seleccionAumentoClaseMoldeadora = await elegirAumentoClaseMoldeadora(
                seleccion.clase?.Nombre ?? 'Clase',
                resultado.aumentoClaseMoldeadoraPendiente
            );
            if (seleccionAumentoClaseMoldeadora === null)
                return;
            resultado = aplicar();
        }
        if (!resultado.aplicado && resultado.conjurosAdicionalesPendientes) {
            seleccionConjurosAdicionales = await elegirConjurosAdicionales(seleccion.clase?.Nombre ?? 'Clase', resultado.conjurosAdicionalesPendientes);
            if (!seleccionConjurosAdicionales)
                return;
            resultado = aplicar();
        }
        if (!resultado.aplicado) {
            const razones = resultado.evaluacion?.razones?.join(' | ') || resultado.razon || 'No se pudo aplicar el nivel de clase';
            Swal.fire({
                icon: 'warning',
                title: 'No se puede aplicar la clase',
                text: razones,
                showConfirmButton: true,
            });
            this.recalcularClasesVisibles();
            return;
        }

        const especialidadAplicada = await this.resolverEspecialidadMagicaTrasAplicarClase(
            seleccion.clase,
            Number(resultado.nivelAplicado ?? 0)
        );
        if (!especialidadAplicada) {
            this.recalcularClasesVisibles();
            return;
        }

        const enemigosPredilectosPendientes = this.nuevoPSvc.contarSeleccionesEnemigoPredilectoPorEspeciales(
            resultado.especialesAplicados ?? []
        );
        if (enemigosPredilectosPendientes > 0) {
            const completado = await this.resolverEnemigosPredilectosPendientes(resultado.especialesAplicados ?? []);
            if (!completado) {
                this.recalcularClasesVisibles();
                return;
            }
        }

        await this.mostrarAvisos('Nivel aplicado con avisos', resultado.advertencias ?? []);

        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        if (seleccion.clase.Oficial === false) {
            this.homebrewPorClaseAplicada = true;
            this.Personaje.Oficial = false;
        }
        if (requiereAvisoAlineamiento && this.canIgnoreAlignmentRestrictionsForCurrentContext) {
            this.clasesConAlineamientoSaltado.add(Number(seleccion.clase?.Id));
            this.Personaje.Oficial = false;
        }
        this.recalcularOficialidad();

        if (!await this.pedirIdiomasIniciales(this.nuevoPSvc.getIdiomasPendientesPostClase()))
            return;

        const contextoAumentos = origenDeNivelDeClase(seleccion.clase?.Nombre ?? 'Clase', Number(resultado.nivelAplicado ?? 0));
        this.nuevoPSvc.registrarAumentosPendientesPorEspeciales(resultado.especialesAplicados ?? [], contextoAumentos);
        this.nuevoPSvc.registrarAumentosPendientesPorProgresion(contextoAumentos);
        const aumentosCompletados = await this.abrirSelectorAumentosCaracteristica();
        if (!aumentosCompletados)
            return;

        // Lo que la progresión de sus rasgos le deja elegir a este nivel (el segundo sigilo de poder del iluminiano).
        if (!await this.resolverEleccionesRacialesPendientes())
            return;
        this.nuevoPSvc.registrarDotesPendientesPorRazaExtras(`${this.razaSeleccionada?.Nombre ?? 'Raza'}`);
        this.nuevoPSvc.registrarDotesPendientesPorEspeciales(resultado.especialesAplicados ?? [], contextoAumentos);
        this.nuevoPSvc.registrarDoteAdicionalEpica(contextoAumentos);
        this.nuevoPSvc.registrarDotesPendientesPorProgresion(contextoAumentos);

        this.nuevoPSvc.iniciarDistribucionHabilidadesPorClase(seleccion.clase);
        this.filtroConjurosTexto = '';
        this.filtroConjurosNivel = null;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        this.recalcularClasesVisibles();
        // La siguiente ya no se puede elegir (el NEP de la campaña, su último nivel): no se deja a la vista.
        if (!this.puedeAplicarClaseSeleccionada)
            this.claseSeleccionadaId = null;
        this.sincronizarTabConPaso();
    }

    private async resolverEspecialidadMagicaTrasAplicarClase(clase: Clase, nivelAplicado: number): Promise<boolean> {
        const pendiente = this.nuevoPSvc.getEspecialidadMagicaPendiente(clase, nivelAplicado);
        if (!pendiente)
            return true;

        await this.asegurarCatalogoEscuelas();
        await this.asegurarCatalogoDisciplinas();

        // La escuela fija de la clase (`Conjuros.Escuela_especialista`): sin escuelas que prohibir, no hay nada que elegir.
        const escuelaFija = this.nuevoPSvc.escuelaFijaEnCatalogo(pendiente, this.catalogoEscuelas);
        const soloEscuelaFija = !!escuelaFija && !pendiente.requierePsionico && prohibidasAlEspecializarse(escuelaFija) < 1;

        if (pendiente.requierePsionico) {
            // Basta con una disciplina que se pueda elegir: el psiónico no prohíbe ninguna (Manual de psiónica expandido).
            const hayDisciplinas = (this.catalogoDisciplinas ?? [])
                .some(esEspecializable);
            if (!hayDisciplinas) {
                await Swal.fire({
                    icon: 'warning',
                    title: 'No se puede resolver especialización psiónica',
                    text: 'No hay disciplinas válidas para elegir.',
                    showConfirmButton: true,
                });
                return false;
            }
        }

        if (soloEscuelaFija && !await this.confirmarEscuelaEspecialista(escuelaFija, clase))
            return false;
        const seleccion = soloEscuelaFija
            ? { arcana: { especializar: true, escuelaEspecialistaId: toPositiveInt(escuelaFija?.Id) ?? null, escuelasProhibidasIds: [] } }
            : await this.solicitarEspecialidadMagicaClase(clase, pendiente, escuelaFija);
        if (!seleccion)
            return false;

        const payload: EspecialidadMagicaSeleccion = {
            arcana: pendiente.requiereArcano
                ? {
                    especializar: !!seleccion?.arcana?.especializar,
                    escuelaEspecialistaId: seleccion?.arcana?.escuelaEspecialistaId ?? null,
                    escuelasProhibidasIds: [...(seleccion?.arcana?.escuelasProhibidasIds ?? [])],
                }
                : undefined,
            psionica: pendiente.requierePsionico
                ? {
                    disciplinaEspecialistaId: seleccion?.psionica?.disciplinaEspecialistaId ?? null,
                    disciplinaProhibidaId: seleccion?.psionica?.disciplinaProhibidaId ?? null,
                }
                : undefined,
        };

        const resultado = this.nuevoPSvc.aplicarEspecialidadMagicaClase(
            clase,
            nivelAplicado,
            payload,
            this.catalogoEscuelas,
            this.catalogoDisciplinas
        );
        if (!resultado.aplicado) {
            await Swal.fire({
                icon: 'warning',
                title: 'Especialización inválida',
                text: `${resultado.razon ?? 'No se pudo aplicar la especialización seleccionada.'}`,
                showConfirmButton: true,
            });
            return false;
        }

        this.nuevoPSvc.refrescarSesionConjurosPorEspecialidad();
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        this.recalcularOficialidad();
        return true;
    }

    /**
     * Los enemigos predilectos de las aptitudes del nivel aplicado (`resolverEnemigosPredilectos` del servicio: el *Manual
     * del jugador*, pág. 39), con el selector de la creación en cada paso. `false` si falta el catálogo o no se completa.
     */
    private async resolverEnemigosPredilectosPendientes(especiales: ClaseEspecialNivel[]): Promise<boolean> {
        const catalogo = [...(this.catalogoEnemigosPredilectos ?? [])]
            .map((item) => ({ ...item, Id: Number(item?.Id ?? 0), Nombre: `${item?.Nombre ?? ''}`.trim() }))
            .filter((item) => item.Id > 0 && item.Nombre.length > 0)
            .sort(porNombre);
        if (catalogo.length < 1) {
            await Swal.fire({
                icon: 'error',
                title: 'Catálogo de enemigos predilectos no disponible',
                text: 'No hay enemigos predilectos cargados en caché. Sin catálogo no se puede continuar.',
                showConfirmButton: true,
            });
            return false;
        }
        const resuelto = await this.nuevoPSvc.resolverEnemigosPredilectos(especiales, catalogo,
            (peticion) => this.abrirSelectorEnemigoPredilecto(peticion));
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return resuelto;
    }

    private abrirSelectorEnemigoPredilecto(peticion: PeticionEnemigoPredilecto): Promise<number | null> {
        this.selectorEnemigoPredilectoTitulo = peticion.titulo;
        this.selectorEnemigoPredilectoModo = peticion.modo;
        this.selectorEnemigoPredilectoEnemigos = peticion.enemigos;
        this.selectorEnemigoPredilectoPasos = peticion.pasos ?? {};
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        this.modalSelectorEnemigoPredilectoAbierto = true;
        return new Promise<number | null>((resolve) => {
            this.resolverSelectorEnemigoPredilecto = resolve;
        });
    }

    onConfirmarEnemigoPredilecto(idEnemigo: number): void {
        const id = Math.trunc(Number(idEnemigo ?? 0));
        if (!Number.isFinite(id) || id <= 0)
            return;

        this.cerrarSelectorEnemigoPredilectoContexto(id);
    }

    private cerrarSelectorEnemigoPredilectoContexto(seleccionId: number | null): void {
        this.modalSelectorEnemigoPredilectoAbierto = false;
        this.selectorEnemigoPredilectoTitulo = 'Seleccionar enemigo predilecto';
        this.selectorEnemigoPredilectoModo = 'nuevo';
        this.selectorEnemigoPredilectoEnemigos = [];
        this.selectorEnemigoPredilectoPasos = {};

        const resolver = this.resolverSelectorEnemigoPredilecto;
        this.resolverSelectorEnemigoPredilecto = null;
        if (resolver)
            resolver(seleccionId);
    }

    esHabilidadClaseaEfectiva(habilidad: Personaje['Habilidades'][number]): boolean {
        return this.nuevoPSvc.esHabilidadClaseaEfectiva(claveHabilidad(habilidad));
    }

    getLimiteRangoHabilidad(habilidad: Personaje['Habilidades'][number]): number {
        return this.nuevoPSvc.obtenerLimiteRangoHabilidad(claveHabilidad(habilidad));
    }

    getCosteRangoHabilidad(habilidad: Personaje['Habilidades'][number]): number {
        return this.nuevoPSvc.obtenerCosteRangoHabilidad(claveHabilidad(habilidad));
    }

    getTooltipLimiteRangoHabilidad(habilidad: Personaje['Habilidades'][number]): string {
        return this.getCosteRangoHabilidad(habilidad) > 1
            ? 'Transclásea: cada rango cuesta 2 puntos y el límite es la mitad (nivel + 3) / 2'
            : 'Clásea: cada rango cuesta 1 punto y el límite es nivel + 3';
    }

    esHabilidadEntrenada(habilidad: Personaje['Habilidades'][number]): boolean {
        return this.nuevoPSvc.esHabilidadSoloEntrenada(habilidad);
    }

    tieneRangosHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        const rangos = Number(habilidad?.Rangos ?? 0);
        return Number.isFinite(rangos) && rangos > 0;
    }

    /** Los rangos gratuitos de sus rasgos (el dragón zafiro, Trepar): se enseñan aparte de los comprados. */
    rangosGratuitosHabilidad(habilidad: Personaje['Habilidades'][number]): number {
        return toPositiveInt(habilidad?.Rangos_gratuitos) ?? 0;
    }

    getTooltipRangosGratuitos(habilidad: Personaje['Habilidades'][number]): string {
        return `${textoRangosGratuitos(this.rangosGratuitosHabilidad(habilidad))} de sus rasgos: no cuentan para el límite.`;
    }

    esRangoNuevoHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        const rangosActuales = Math.max(0, Math.trunc(Number(habilidad?.Rangos ?? 0)));
        if (Number(habilidad?.Id ?? 0) <= 0 || rangosActuales <= 0)
            return false;
        const rangosIniciales = this.getRangosInicialesSesionHabilidad(habilidad);
        return rangosActuales > rangosIniciales;
    }

    getTooltipRangoHabilidad(habilidad: Personaje['Habilidades'][number]): string {
        const actuales = Math.max(0, Math.trunc(Number(habilidad?.Rangos ?? 0)));
        const iniciales = this.getRangosInicialesSesionHabilidad(habilidad);
        if (this.esRangoNuevoHabilidad(habilidad))
            return `Rangos nuevos en esta distribución: ${actuales - iniciales}.`;
        return 'Rangos previos (sin nuevos en esta distribución).';
    }

    getNombreHabilidadConMarcaEntrenada(habilidad: Personaje['Habilidades'][number]): string {
        const nombre = `${habilidad?.Nombre ?? ''}`;
        return this.esHabilidadEntrenada(habilidad) ? `${nombre}*` : nombre;
    }

    getCaracteristicaAbreviada(caracteristica: string): string {
        const normalizada = normalizarTexto(caracteristica ?? '');
        if (normalizada.startsWith('fue') || normalizada.includes('fuerza'))
            return 'Fue';
        if (normalizada.startsWith('des') || normalizada.includes('destreza'))
            return 'Des';
        if (normalizada.startsWith('con') || normalizada.includes('constitucion'))
            return 'Con';
        if (normalizada.startsWith('int') || normalizada.includes('inteligencia'))
            return 'Int';
        if (normalizada.startsWith('sab') || normalizada.includes('sabiduria'))
            return 'Sab';
        if (normalizada.startsWith('car') || normalizada.includes('carisma'))
            return 'Car';
        return `${caracteristica ?? ''}`.trim();
    }

    getOpcionesExtraHabilidad(habilidad: Personaje['Habilidades'][number]): Array<{ Id_extra: number; Extra: string; Descripcion: string; }> {
        return this.nuevoPSvc.getOpcionesExtraHabilidad(habilidad);
    }

    esExtraPendienteHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        return !!habilidad && this.nuevoPSvc.esExtraHabilidadPendienteParaSesion(habilidad);
    }

    getTextoExtraHabilidad(habilidad: Personaje['Habilidades'][number]): string {
        const extra = `${habilidad?.Extra ?? ''}`.trim();
        if (extra.length > 0)
            return extra;
        if (this.esExtraPendienteHabilidad(habilidad))
            return 'Elegir';
        return '-';
    }

    onExtraHabilidadChange(habilidad: Personaje['Habilidades'][number], value: string): void {
        const aplicado = this.nuevoPSvc.setExtraHabilidad(claveHabilidad(habilidad), `${value ?? ''}`);
        if (!aplicado)
            return;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
    }

    async abrirSelectorExtraHabilidad(habilidad: Personaje['Habilidades'][number]): Promise<void> {
        if (!habilidad?.Soporta_extra || !this.nuevoPSvc.esExtraElegibleHabilidad(claveHabilidad(habilidad)))
            return;
        if (Boolean(habilidad?.Extra_bloqueado))
            return;

        const opciones = this.getOpcionesExtraHabilidad(habilidad)
            .map((extra) => ({
                valor: extra.Extra,
                descripcion: extra.Descripcion,
            }))
            .filter((opcion) => opcion.valor.length > 0);
        if (opciones.length < 1)
            return;

        const seleccionado = await this.abrirSelectorModalExtra(`${habilidad?.Nombre ?? ''}`.trim() || 'Habilidad', `${habilidad?.Extra ?? ''}`, opciones);
        if (!seleccionado)
            return;

        this.onExtraHabilidadChange(habilidad, seleccionado);
    }

    /** Por su catálogo y su id: una personalizada y una del catálogo pueden tener el mismo id. */
    trackByHabilidad(_index: number, habilidad: Personaje['Habilidades'][number]): ClaveHabilidad {
        return claveHabilidad(habilidad);
    }

    esExtraEditableHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        if (!habilidad?.Soporta_extra)
            return false;
        if (!this.nuevoPSvc.esExtraElegibleHabilidad(claveHabilidad(habilidad)))
            return false;
        if (Boolean(habilidad?.Extra_bloqueado))
            return false;
        return this.getOpcionesExtraHabilidad(habilidad).length > 0;
    }

    onConfirmarSelectorExtraHabilidad(valor: string): void {
        const seleccionado = `${valor ?? ''}`.trim();
        if (seleccionado.length < 1)
            return;
        this.cerrarSelectorExtraHabilidadContexto(seleccionado);
    }

    onCerrarSelectorExtraHabilidad(): void {
        this.cerrarSelectorExtraHabilidadContexto(null);
    }

    /** El selector de extras de la creación: el de una habilidad («Saber: extra») y el de una aptitud de clase. */
    private abrirSelectorModalExtra(
        nombre: string,
        valorInicial: string,
        opciones: ExtraHabilidadSelectorOpcion[]
    ): Promise<string | null> {
        this.limpiarFocoActivoAntesDeModal();
        this.selectorExtraHabilidadTitulo = `${nombre}: extra`;
        this.selectorExtraHabilidadNombre = `${nombre ?? ''}`.trim();
        this.selectorExtraHabilidadOpciones = [...(opciones ?? [])];
        this.selectorExtraHabilidadValorInicial = `${valorInicial ?? ''}`.trim();
        this.modalSelectorExtraHabilidadAbierto = true;

        return new Promise<string | null>((resolve) => {
            this.resolverSelectorExtraHabilidad = resolve;
        });
    }

    private cerrarSelectorExtraHabilidadContexto(resultado: string | null): void {
        this.modalSelectorExtraHabilidadAbierto = false;
        this.selectorExtraHabilidadTitulo = 'Seleccionar extra';
        this.selectorExtraHabilidadNombre = '';
        this.selectorExtraHabilidadOpciones = [];
        this.selectorExtraHabilidadValorInicial = '';

        const resolver = this.resolverSelectorExtraHabilidad;
        this.resolverSelectorExtraHabilidad = null;
        resolver?.(resultado);
    }

    /** Sirve para el botón de un rango y para el de subir al máximo: los dos necesitan poder pagar al menos un rango. */
    puedeSubirRangoHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        return !!habilidad && this.nuevoPSvc.puedeSubirRangoHabilidad(claveHabilidad(habilidad));
    }

    puedeBajarRangoHabilidad(habilidad: Personaje['Habilidades'][number]): boolean {
        if (!habilidad)
            return false;
        const actuales = Math.max(0, Math.trunc(Number(habilidad?.Rangos ?? 0)));
        const iniciales = this.getRangosInicialesSesionHabilidad(habilidad);
        return actuales > iniciales;
    }

    ajustarRangoHabilidad(habilidad: Personaje['Habilidades'][number], delta: number): void {
        const aplicado = this.nuevoPSvc.ajustarRangoHabilidad(claveHabilidad(habilidad), delta);
        if (!aplicado)
            return;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
    }

    maxearRangoHabilidad(habilidad: Personaje['Habilidades'][number]): void {
        if (!habilidad)
            return;

        const actual = Number(habilidad?.Rangos ?? 0);
        const limite = this.getLimiteRangoHabilidad(habilidad);
        const margenLimite = Math.max(0, limite - actual);
        const rangosPagables = Math.floor(Math.max(0, Number(this.flujoHabilidades.puntosRestantes ?? 0)) / this.getCosteRangoHabilidad(habilidad));
        const delta = Math.min(margenLimite, rangosPagables);
        if (Number(habilidad?.Id ?? 0) <= 0 || delta < 1)
            return;

        const aplicado = this.nuevoPSvc.ajustarRangoHabilidad(claveHabilidad(habilidad), delta);
        if (!aplicado)
            return;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
    }

    /**
     * Los bonificadores varios de la habilidad («Elfo +2») y, detrás, lo que solo cuenta en un caso, que no se suma a los
     * rangos varios («Svirfneblin +2 (solo bajo tierra)»), como en la ficha.
     */
    getTextoVariosHabilidad(habilidad: Personaje['Habilidades'][number]): string {
        const texto = `${habilidad?.Varios ?? ''}`.trim();
        const varios = texto.length > 0
            ? texto
            : (habilidad?.Bonos_varios ?? [])
                .map((bono) => `${bono?.origen ?? ''} ${Number(bono?.valor ?? 0) >= 0 ? '+' : ''}${Number(bono?.valor ?? 0)}`.trim())
                .filter((item) => item.length > 0)
                .join(', ');
        const situacional = textoDesglose({ total: 0, desglose: [], condicionales: habilidad?.Bonos_condicionales ?? [] }, ' · ');
        return [varios, situacional].filter((parte) => parte.length > 0).join(' · ') || '-';
    }

    private esNombreHabilidadOcultaEnTabla(nombre: string): boolean {
        const normalizado = normalizarTexto(nombre ?? '');
        return normalizado === 'crear 1' || normalizado === 'crear 2';
    }

    private getRangosInicialesSesionHabilidad(habilidad: Personaje['Habilidades'][number]): number {
        if (Number(habilidad?.Id ?? 0) <= 0)
            return 0;
        return this.nuevoPSvc.obtenerRangoInicialHabilidadSesion(claveHabilidad(habilidad));
    }

    async continuarDesdeHabilidades(): Promise<void> {
        if (!this.nuevoPSvc.puedeCerrarDistribucionHabilidades())
            return;
        const origenHabilidades = this.flujoHabilidades?.origen;
        const returnStepHabilidades = this.flujoHabilidades?.returnStep;
        const mascotaDelReparto: MascotaConDg = this.flujoHabilidades?.mascotaDg ?? 'companero';

        if (this.flujoHabilidades?.returnStep === 'dotes') {
            const completado = await this.resolverFlujoPostDotesFinNivel();
            if (!completado)
                return;

            const returnStep = this.nuevoPSvc.cerrarDistribucionHabilidades();
            if (!returnStep)
                return;
            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
            const siguientePaso = this.resolverPasoPostDotesFinNivel();
            await this.seguirTrasLasDotesDelNivel(siguientePaso);
            return;
        }

        if (
            (origenHabilidades === 'raza_dg' || origenHabilidades === 'clase_nivel')
            && returnStepHabilidades !== 'conjuros'
        ) {
            if (origenHabilidades === 'raza_dg') {
                if (!await this.resolverEleccionesRacialesPendientes())
                    return;
                this.nuevoPSvc.registrarDotesPendientesPorRazaExtras(`${this.razaSeleccionada?.Nombre ?? 'Raza'}`);
            }
            const dotesCompletadas = await this.resolverDotesPendientes();
            if (!dotesCompletadas)
                return;
        }

        const returnStep = this.nuevoPSvc.cerrarDistribucionHabilidades();
        if (!returnStep)
            return;

        // Con sus rangos ya puestos, las mejoras y las dotes que elige el compañero (o la montura) con sus DG; y la siguiente.
        if (origenHabilidades === 'companero_dg') {
            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
            await this.resolverLoQueEligeElCompanero(mascotaDelReparto);
            const quedan = this.mascotasConDgTrasElReparto;
            this.mascotasConDgTrasElReparto = [];
            if (quedan.length > 0) {
                await this.siguienteTrasElCompanero(returnStep, quedan);
                return;
            }
        }
        this.nuevoPSvc.actualizarPasoActual(returnStep);
        this.sincronizarTabConPaso();
        // El reparto del DG racial único se abrió al terminar sin clases: se sigue terminando.
        if (this.finalizarTrasDgRacial) {
            this.finalizarTrasDgRacial = false;
            void this.onFinalizarCreacionTemporal();
        }
    }

    onFiltroConjurosTextoChange(value: string): void {
        this.filtroConjurosTexto = `${value ?? ''}`;
    }

    onFiltroConjurosNivelChange(value: number | null): void {
        if (value === null || value === undefined || `${value}` === '')
            this.filtroConjurosNivel = null;
        else
            this.filtroConjurosNivel = Number(value);
    }

    getNivelConjuroEntrada(conjuro: Conjuro): number {
        const entrada = this.entradaConjurosActual;
        if (!entrada)
            return 0;
        return Number(entrada.nivelesPorConjuro?.[Number(conjuro?.Id)] ?? 0);
    }

    esConjuroAutoadicionado(conjuro: Conjuro): boolean {
        const entrada = this.entradaConjurosActual;
        if (!entrada)
            return false;
        return (entrada.autoadicionadosIds ?? []).some((id) => Number(id) === Number(conjuro?.Id));
    }

    /** Un conjuro homebrew en una ficha oficial se confirma antes de añadirlo. */
    agregarConjuroSesion(conjuro: Conjuro): Promise<boolean> {
        return this.confirmarSiVuelveHomebrew(`Elegir ${conjuro?.Nombre ?? 'el conjuro'}`, [motivoHomebrew('conjuro', conjuro)], () => {
            if (this.nuevoPSvc.seleccionarConjuroSesion(Number(conjuro?.Id), this.incluirHomebrewConjurosEfectivo || conjuro?.Oficial === false))
                this.recalcularOficialidad();
        });
    }

    quitarConjuroSesion(conjuro: Conjuro): void {
        this.nuevoPSvc.quitarConjuroSesion(Number(conjuro?.Id));
        this.recalcularOficialidad();
    }

    continuarDesdeConjuros(): void {
        if (!this.nuevoPSvc.puedeCerrarSesionConjuros())
            return;
        if (this.flujoConjuros?.returnStep === 'dotes') {
            void this.continuarDesdeConjurosPostDotes();
            return;
        }
        const nextStep = this.nuevoPSvc.cerrarSesionConjuros();
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        // Los conocidos de más de una dote del final del nivel: se sigue con lo de después de las dotes.
        const trasDotes = this.pasoTrasConjurosDeDotes;
        if (trasDotes) {
            this.pasoTrasConjurosDeDotes = null;
            void this.siguienteTrasElCompanero(trasDotes);
            return;
        }
        this.nuevoPSvc.actualizarPasoActual(nextStep);
        this.sincronizarTabConPaso();
        // La sesión del lanzamiento racial sin clases se abrió al terminar: se sigue terminando.
        if (this.finalizarTrasLanzamientoRacial) {
            this.finalizarTrasLanzamientoRacial = false;
            void this.onFinalizarCreacionTemporal();
        }
    }

    private async continuarDesdeConjurosPostDotes(): Promise<void> {
        const completado = await this.resolverFlujoPostDotesFinNivel();
        if (!completado)
            return;

        this.nuevoPSvc.cerrarSesionConjuros();
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        const siguientePaso = this.resolverPasoPostDotesFinNivel();
        await this.seguirTrasLasDotesDelNivel(siguientePaso);
    }

    /**
     * Tras las dotes del final de un nivel: si una le da conocidos de más que elegir (Conocimiento de conjuros; reglas épicas,
     * tanda 4b), el paso de conjuros solo con ellos (al cerrarlo, `siguientePaso`: `pasoTrasConjurosDeDotes`); si no, lo del
     * compañero y `siguientePaso`.
     */
    private async seguirTrasLasDotesDelNivel(siguientePaso: StepNuevoPersonaje): Promise<void> {
        if (!this.nuevoPSvc.abrirConjurosDeDotesEnLaSesion(siguientePaso)) {
            await this.siguienteTrasElCompanero(siguientePaso);
            return;
        }
        this.pasoTrasConjurosDeDotes = siguientePaso;
        this.irAlPasoDeConjuros();
    }

    /** Lleva al paso de conjuros, con la sesión ya abierta en el servicio y sus filtros limpios. */
    private irAlPasoDeConjuros(): void {
        this.filtroConjurosTexto = '';
        this.filtroConjurosNivel = null;
        this.nuevoPSvc.actualizarPasoActual('conjuros');
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        this.sincronizarTabConPaso();
    }

    /**
     * Los rangos de los DG adicionales del compañero (su reparto, que al cerrarse pide sus mejoras y sus dotes) o, sin
     * puntos que repartir, sus mejoras y sus dotes directamente; después, lo mismo de la montura (tanda 8l) y `siguientePaso`.
     * Con un reparto abierto, las que quedan siguen al cerrarlo (`mascotasConDgTrasElReparto`).
     */
    private async siguienteTrasElCompanero(siguientePaso: StepNuevoPersonaje, mascotas: readonly MascotaConDg[] = ['companero', 'montura']): Promise<void> {
        for (let i = 0; i < mascotas.length; i++) {
            if (!this.nuevoPSvc.getMascotaDelPersonaje(mascotas[i]))
                continue;
            if (this.nuevoPSvc.iniciarDistribucionHabilidadesCompanero(siguientePaso, mascotas[i])) {
                this.mascotasConDgTrasElReparto = mascotas.slice(i + 1);
                this.sincronizarTabConPaso();
                return;
            }
            await this.resolverLoQueEligeElCompanero(mascotas[i]);
        }
        this.nuevoPSvc.actualizarPasoActual(siguientePaso);
        this.sincronizarTabConPaso();
    }

    /**
     * Lo que elige la mascota con sus DG y su tabla (el compañero o la montura), con lo de las sesiones
     * (`resolverLoQueEligeElCompanero` de `pasos-con-selectores.ts`, en el hueco de selectores; tanda 8t): sus mejoras, sus
     * dotes (en el paso de dotes de la creación, que mira también su campaña) y los trucos del compañero.
     */
    private async resolverLoQueEligeElCompanero(mascota: MascotaConDg = 'companero'): Promise<void> {
        await resolverLoQueEligeElCompanero(this.nuevoPSvc, this.selectores, mascota, () => this.resolverDotesPendientes());
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
    }

    /**
     * Lo del final de un nivel: las dotes y las mascotas (`MASCOTAS_DEL_FIN_DE_NIVEL`), en ese orden (una dote puede abrir filas de la
     * lista de la mascota: Compañero elevado, Familiar mejorado). Las dotes cuentan ya con lo que la tabla de la mascota por
     * elegir dará al amo («Compartir fusión» pide compartir conjuros con ella; dictamen del máster de Rol del 2026-12-02):
     * si al final no la elige, las que solo la cumplían así se quitan y se vuelven a elegir.
     */
    private async resolverFlujoPostDotesFinNivel(): Promise<boolean> {
        this.nuevoPSvc.contarConLasMascotasPorElegir(true);
        let dotesCompletadas: boolean;
        try {
            dotesCompletadas = await this.resolverDotesPendientes();
        } finally {
            this.nuevoPSvc.contarConLasMascotasPorElegir(false);
        }
        if (!dotesCompletadas)
            return false;

        for (const tipo of MASCOTAS_DEL_FIN_DE_NIVEL) {
            if (!await this.resolverMascotaPendienteFinNivel(tipo))
                return false;
        }

        return this.volverAElegirLasDotesQueContabanConLaMascota();
    }

    /** Las dotes que solo cumplían sus prerrequisitos con la mascota que no ha elegido: se avisa y se eligen otra vez. */
    private async volverAElegirLasDotesQueContabanConLaMascota(): Promise<boolean> {
        const devueltas = this.nuevoPSvc.devolverDotesQueContabanConLaMascota();
        // Las copias del *Conjuro de familiar* que da el familiar elegido ahora (épico: tanda 8k), si las hay.
        if (devueltas.length < 1)
            return this.nuevoPSvc.getDotesPendientes().some((p) => p.fuente === 'familiar' && p.estado === 'pendiente')
                ? this.resolverDotesPendientes() : true;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        await Swal.fire({
            icon: 'info',
            title: devueltas.length === 1 ? 'Elige otra dote' : 'Elige otras dotes',
            text: `${devueltas.join(', ')} ${devueltas.length === 1 ? 'pide' : 'piden'} una mascota que no has elegido.`,
            confirmButtonText: 'Continuar',
        });
        return this.resolverDotesPendientes();
    }

    private resolverPasoPostDotesFinNivel(): StepNuevoPersonaje {
        const hayPlantillasElegibles = this.hayPlantillasElegiblesPostDotes();
        this.nuevoPSvc.setRetornoFinNivelPendientePlantillas(hayPlantillasElegibles);
        return hayPlantillasElegibles ? 'plantillas' : 'clases';
    }

    /**
     * La mascota (`tipo`) que le da ahora una clase con el hueco vacío (el compañero del druida, el familiar del mago, la
     * montura del paladín de 5.º; MJ págs. 35, 52 y 55): su selector y, elegida, en el motor. «Omitir» la deja sin elegir y
     * sigue; `false` si se cierra el selector sin elegir o el motor no la acepta (lo dice).
     */
    private async resolverMascotaPendienteFinNivel(tipo: TipoDeMascota): Promise<boolean> {
        if (this.nuevoPSvc.getEstadoCuposDeLaMascota(tipo).cuposDisponibles < 1)
            return true;
        const seleccion = await this.elegirMascotaEnElSelector(tipo);
        if (seleccion === null)
            return false;
        if (seleccion === 'omitir')
            return true;
        const resultado = registrarLaMascota(this.nuevoPSvc, tipo, seleccion.criatura, seleccion.nombre);
        if (!resultado.registrado) {
            const textos = this.nuevoPSvc.getTextosDeLaMascota(tipo);
            await Swal.fire({
                icon: 'warning',
                title: `No se pudo registrar ${textos.queConArticulo}`,
                text: resultado.razon || `No se pudo aplicar la selección de ${textos.que} con el estado actual.`,
                confirmButtonText: 'Entendido',
            });
            return false;
        }
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return true;
    }

    /**
     * La API no acepta la mascota (`tipo`) que se mandó (`companero_no_disponible`, `familiar_no_cuadra`,
     * `montura_no_cuadra`…): se quita y, si aún le queda cupo, se vuelve a abrir su selector con el motivo (o, si la API no lo
     * da, «<La mascota> no cuadra con las reglas.») y se pone la elegida; sin cupo, se dice. `true` si se puede volver a
     * guardar (otra mascota, o ninguna si la omite).
     */
    private async volverAElegirMascota(tipo: TipoDeMascota, motivo: string): Promise<boolean> {
        this.nuevoPSvc.quitarMascota(tipo);
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        const que = this.nuevoPSvc.getTextosDeLaMascota(tipo).queConArticulo;
        const errorApi = motivo.length > 0 ? motivo : `${que.charAt(0).toUpperCase()}${que.slice(1)} no cuadra con las reglas.`;
        if (this.nuevoPSvc.getEstadoCuposDeLaMascota(tipo).cuposDisponibles < 1) {
            await Swal.fire({
                icon: 'warning',
                title: 'No se pudo crear el personaje',
                text: errorApi,
                confirmButtonText: 'Entendido',
            });
            return true;
        }
        const seleccion = await this.elegirMascotaEnElSelector(tipo, errorApi);
        if (seleccion === null)
            return false;
        if (seleccion === 'omitir')
            return true;
        const registrado = registrarLaMascota(this.nuevoPSvc, tipo, seleccion.criatura, seleccion.nombre).registrado;
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return registrado;
    }

    /**
     * El selector de la mascota (`tipo`) de las sesiones (`elegirLaMascotaEnElSelector`, en el hueco de selectores; tanda
     * 8t), con su catálogo (`cargarCatalogoDeLaMascota`): el homebrew al abrirlo si la ficha ya no es oficial, el nombre por
     * defecto, el error de la API si lo hay, «Ver su ficha completa» y, antes de cerrarlo, la confirmación si la vuelve
     * homebrew. `null` si no se puede cargar su catálogo o se cierra sin elegir.
     */
    private async elegirMascotaEnElSelector(tipo: TipoDeMascota, errorApi = ''): Promise<ResultadoDelSelectorDeMascota<CriaturaDelSelector>> {
        const catalogo = await this.cargarCatalogoDeLaMascota(tipo);
        if (!catalogo)
            return null;
        return elegirLaMascotaEnElSelector(this.nuevoPSvc, this.selectores, tipo, {
            catalogo,
            limite: limiteDeMascotas(tipo, this.manualesCampana, this.plantillasCatalogo),
            homebrew: !this.Personaje.Oficial,
            alineamiento: `${this.Personaje?.Alineamiento ?? ''}`.trim(),
            errorApi,
            nombre: this.nombrePorDefectoDeLaMascota(tipo),
            detalle: (criatura) => this.verDetallesMonstruoDesdeFicha(criatura),
            // La montura cuenta como el compañero en la lista de lo homebrew (`FAMILIAS_HOMEBREW`).
            confirmar: (criatura) => this.confirmarSiVuelveHomebrew(`Elegir ${criatura.Nombre}`,
                [motivoHomebrew(tipo === 'familiar' ? 'familiar' : 'companero', criatura)]),
        });
    }

    private esCandidatoDoteElegible(candidato: DoteSelectorCandidato): boolean {
        if (!candidato || candidato.restringidaPorTipo || !candidato.repeticionValida)
            return false;
        return candidato.evaluacion?.estado === 'eligible';
    }

    /** Los manuales con los que se marca la dote que se elige. */
    get manualesDeLaDote(): ManualesDeLaCampana | null {
        return this.nuevoPSvc.manualesDeLaDotePendiente(this.selectorDotePendienteActual);
    }

    private aplicarRestriccionesCampanaADotes(candidatos: DoteSelectorCandidato[]): DoteSelectorCandidato[] {
        return (candidatos ?? []).map((candidato) => {
            const dote = candidato?.dote;
            const campaignBlockedReason = this.getCampaignBlockedReasonForCandidate(
                'dote',
                dote
            );
            if (!campaignBlockedReason)
                return candidato;

            const razones = Array.from(new Set([
                ...(candidato?.evaluacion?.razones ?? []),
                campaignBlockedReason,
            ].filter((reason) => `${reason ?? ''}`.trim().length > 0)));

            return {
                ...candidato,
                evaluacion: {
                    estado: 'blocked_failed',
                    razones,
                    advertencias: [...(candidato?.evaluacion?.advertencias ?? [])],
                },
            };
        });
    }

    private getCantidadDotesPendientes(): number {
        return this.nuevoPSvc.getDotesPendientes()
            .filter((pendiente) => pendiente.estado === 'pendiente')
            .length;
    }

    private async resolverDotesPendientes(): Promise<boolean> {
        await this.asegurarCatalogoEscuelas();

        while (true) {
            const pendiente = this.nuevoPSvc.getSiguienteDotePendiente();
            if (!pendiente)
                return true;

            const candidatos = await this.diciendo('Preparando las dotes…', () => this.aplicarRestriccionesCampanaADotes(
                this.nuevoPSvc.obtenerCandidatosDotePendiente(pendiente.id)
            ));
            const elegibles = candidatos.filter((candidato) => this.esCandidatoDoteElegible(candidato));
            if (elegibles.length < 1) {
                await Swal.fire({
                    icon: 'info',
                    title: 'Sin dotes elegibles',
                    text: `No hay dotes elegibles para la pendiente (${pendiente.origen || pendiente.fuente}). Se omitirá automáticamente.`,
                    confirmButtonText: 'Continuar',
                });
                this.nuevoPSvc.omitirDotePendiente(pendiente.id);
                continue;
            }

            const seleccion = await this.abrirSelectorDotePendiente(pendiente, candidatos);
            if (seleccion === null)
                return false;
            if (seleccion === 'omitir') {
                this.nuevoPSvc.omitirDotePendiente(pendiente.id);
                continue;
            }

            const aplicado = this.nuevoPSvc.aplicarDotePendiente(pendiente.id, seleccion);
            if (!aplicado) {
                await Swal.fire({
                    icon: 'warning',
                    title: 'No se pudo aplicar la dote',
                    text: 'La selección ya no es válida con el estado actual del personaje. Elige otra opción.',
                    confirmButtonText: 'Entendido',
                });
                continue;
            }

            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        }
    }

    private async abrirSelectorDotePendiente(
        pendiente: DotePendienteState,
        candidatos: DoteSelectorCandidato[]
    ): Promise<DoteSeleccionConfirmada | 'omitir' | null> {
        this.selectorDotePendienteActual = pendiente;
        this.selectorDoteCandidatos = [...(candidatos ?? [])];
        this.selectorDotePendientesRestantes = this.getCantidadDotesPendientes();
        this.modalSelectorDotesAbierto = true;

        return new Promise<DoteSeleccionConfirmada | 'omitir' | null>((resolve) => {
            this.resolverSelectorDotes = resolve;
        });
    }

    /** Antes de cerrar el selector: una dote homebrew en una ficha oficial se confirma. */
    onConfirmarDotePendiente(seleccion: DoteSeleccionConfirmada): Promise<boolean> {
        const dote = this.selectorDoteCandidatos.find((candidato) => Number(candidato?.dote?.Id) === Number(seleccion?.idDote))?.dote;
        return this.confirmarSiVuelveHomebrew(`Elegir ${dote?.Nombre ?? 'la dote'}`, [motivoHomebrew('dote', dote)], () => {
            const resolver = this.resolverSelectorDotes;
            this.cerrarSelectorDotesContexto();
            resolver?.(seleccion);
        });
    }

    onOmitirDotePendiente(): void {
        const resolver = this.resolverSelectorDotes;
        this.cerrarSelectorDotesContexto();
        resolver?.('omitir');
    }

    private cerrarSelectorDotesContexto(): void {
        this.modalSelectorDotesAbierto = false;
        this.selectorDotePendienteActual = null;
        this.selectorDoteCandidatos = [];
        this.selectorDotePendientesRestantes = 0;
        this.resolverSelectorDotes = null;
    }

    async onFinalizarCreacionTemporal(): Promise<void> {
        if (!this.mostrarBotonFinalizarCreacion)
            return;
        // Sin clases, el DG racial único cuenta (Guía del DM, pág. 172): sus habilidades y su dote se reparten ahora.
        if (await this.repartirDgRacialSinClases())
            return;
        // Sin clases, lo del primer nivel que no llega con una clase: los idiomas adicionales por Inteligencia y los
        // conjuros del lanzamiento racial (los dragones, el rakshasa), en su sesión de conjuros antes de terminar.
        if (!await this.pedirIdiomasIniciales(this.nuevoPSvc.getIdiomasPendientesSinClases()))
            return;
        if (this.nuevoPSvc.hayLanzamientoRacialPendiente() && await this.abrirSesionLanzamientoRacial())
            return;
        // Lo que la raza mutada pide del personaje, con todo lo que ya tiene, antes de las tiradas de PG.
        if (!await this.comprobarRequisitosMutacionAntesDeGuardar())
            return;
        // Magic of Incarnum: quien puede moldear pasa antes por la formación de partida (opcional).
        if (!this.formacionAbierta && this.incarnumBorrador?.puedeMoldear) {
            await this.abrirFormacionIncarnum();
            return;
        }
        this.abrirSelectorPuntosGolpe();
    }

    /**
     * Una raza con 1 DG racial que termina sin clases: ese DG es su nivel, así que se reparten sus puntos de habilidad
     * (volviendo después aquí, `finalizarTrasDgRacial`) y su dote. `true` si se abrió el reparto de habilidades y hay que
     * esperar; `false` si no había nada que repartir o ya está (y se sigue terminando).
     */
    private async repartirDgRacialSinClases(): Promise<boolean> {
        if (!this.nuevoPSvc.dgRacialPendienteSinClases())
            return false;
        if (this.nuevoPSvc.iniciarDistribucionHabilidadesPorRazaDG(true, this.flujo.pasoActual)) {
            this.finalizarTrasDgRacial = true;
            this.Personaje = this.nuevoPSvc.PersonajeCreacion;
            this.sincronizarTabConPaso();
            return true;
        }
        this.nuevoPSvc.marcarDgRacialSinClasesRepartido();
        if (!await this.resolverEleccionesRacialesPendientes())
            return true;
        this.nuevoPSvc.registrarDotesPendientesPorRazaExtras(`${this.razaSeleccionada?.Nombre ?? 'Raza'}`);
        return !await this.resolverDotesPendientes();
    }

    /**
     * Abre la sesión de conjuros del lanzamiento racial sin clases; al cerrarla se sigue terminando
     * (`finalizarTrasLanzamientoRacial`). `false` si no hay nada que elegir (los avisos, si los hay, se enseñan).
     */
    private async abrirSesionLanzamientoRacial(): Promise<boolean> {
        if (!this.conjurosCatalogoCargado)
            await this.diciendo('Cargando los conjuros…', () => this.asegurarCatalogoConjuros());
        const avisos = this.nuevoPSvc.iniciarSesionLanzamientoRacial(this.flujo.pasoActual);
        if (!this.flujoConjuros.activa) {
            await this.mostrarAvisos('Lanzamiento racial', avisos);
            return false;
        }
        this.finalizarTrasLanzamientoRacial = true;
        this.irAlPasoDeConjuros();
        return true;
    }

    /** Los avisos de un paso en una lista («• …») antes de seguir; sin avisos, nada. */
    private async mostrarAvisos(titulo: string, avisos: string[]): Promise<void> {
        if (avisos.length < 1)
            return;
        await Swal.fire({
            icon: 'info',
            title: titulo,
            html: `<div style="text-align:left;">${avisos.map((aviso) => `• ${aviso}`).join('<br>')}</div>`,
            confirmButtonText: 'Continuar',
        });
    }

    onRecalcularPuntosGolpe(): void {
        if (!this.modalSelectorPuntosGolpeAbierto || this.tiradasVidaRestantes < 1)
            return;
        this.resultadoVidaActual = this.nuevoPSvc.calcularVidaFinalAleatoria();
        this.tiradasVidaRestantes = Math.max(0, this.tiradasVidaRestantes - 1);
    }

    onSiguientePuntosGolpe(): void {
        if (!this.modalSelectorPuntosGolpeAbierto || !this.resultadoVidaActual)
            return;
        this.Personaje.Vida = this.resultadoVidaActual.total;
        this.Personaje.Pgs_lic = Math.max(0, Number(this.resultadoVidaActual.detalle?.pgsConstitucionDgsPlantillas) || 0);
        this.modalSelectorPuntosGolpeAbierto = false;
        this.abrirSelectorVisibilidad();
    }

    onCerrarSelectorPuntosGolpe(): void {
        this.modalSelectorPuntosGolpeAbierto = false;
        this.resultadoVidaActual = null;
        this.tiradasVidaRestantes = 0;
        this.resetearEstadoFinalizacion();
    }

    async onConfirmarSelectorVisibilidad(visibleOtros: boolean): Promise<void> {
        if (this.finalizacionEnCurso)
            return;
        this.Personaje.visible_otros_usuarios = !!visibleOtros;
        this.sincronizarOwnerUidEnCreacion();
        await this.finalizarPersonajeCompleto();
    }

    onCerrarSelectorVisibilidad(): void {
        if (this.finalizacionEnCurso)
            return;
        if (this.finalizacionState.sqlOk) {
            void Swal.fire({
                icon: 'warning',
                title: 'Finalizacion pendiente',
                text: 'La creación ya comenzó y no se puede cerrar hasta completar la finalización y apertura de detalles.',
                showConfirmButton: true,
            });
            return;
        }
        this.modalSelectorVisibilidadAbierto = false;
        this.selectorVisibilidadValorInicial = null;
    }

    private abrirSelectorPuntosGolpe(): void {
        this.resetearEstadoFinalizacion();
        // Las tiradas que deja la campaña (`tiradasPuntosGolpe`); sin campaña o sin límite, el máximo.
        // A un PNJ no le aplica la política de la campaña: sin límite de tiradas.
        this.tiradasVidaTotales = tiradasPuntosGolpe(this.esPnjCreacion ? null : this.selectedCampaignPolicy?.maxTiradasPuntosGolpe);
        this.tiradasVidaRestantes = Math.max(0, this.tiradasVidaTotales - 1);
        this.resultadoVidaActual = this.nuevoPSvc.calcularVidaFinalAleatoria();
        this.modalSelectorVisibilidadAbierto = false;
        this.modalSelectorPuntosGolpeAbierto = true;
    }

    private abrirSelectorVisibilidad(): void {
        this.selectorVisibilidadValorInicial = this.Personaje.visible_otros_usuarios ?? false;
        this.modalSelectorVisibilidadAbierto = true;
    }

    private async finalizarPersonajeCompleto(): Promise<void> {
        const accessRestrictionMessage = this.userSvc.getAccessRestrictionMessage('creation');
        if (accessRestrictionMessage.length > 0) {
            await Swal.fire({
                icon: 'warning',
                title: 'No puedes finalizar el personaje',
                text: accessRestrictionMessage,
                showConfirmButton: true,
            });
            return;
        }
        // Si la creación se abrió sin pasar por «Nuevo personaje» (un borrador recuperado), las normas de Rol se piden aquí.
        if (!await normasDeCreacionAceptadas(this.userSvc))
            return;

        if (!await this.ensureCampaignCreationRulesSatisfied('finalizacion'))
            return;

        if (this.haCambiadoLaCuenta || !await this.permisoParaLaAventura())
            return;

        let etapa: 'sql' | 'navegacion' = 'sql';
        let reintentarConOtraMascota = false;
        this.finalizacionEnCurso = true;
        try {
            let idPersonaje = Math.trunc(Number(this.finalizacionState.idPersonaje ?? 0));
            this.persistirBorradorLocalCritico();
            const progresionLanzador = this.nuevoPSvc.getProgresionLanzadorPersistible();
            const nivelesLanzador = this.nuevoPSvc.getNivelesLanzadorPersistibles();
            this.Personaje.ProgresionLanzador = progresionLanzador ?? { selecciones: [] };
            this.Personaje.Niveles_lanzador = nivelesLanzador;

            if (!this.finalizacionState.sqlOk) {
                etapa = 'sql';
                // Con todo ya elegido (dotes, idiomas, familiar…), la oficialidad final antes de guardar.
                this.recalcularOficialidad();
                const contextoIds = this.resolverContextoIdsCreacion();
                const contextoCreacionCampana = this.buildCampaignCreationContextForApi();
                // El método de las características va en la ficha también sin campaña (API 1.35.0): el +1 al VD de élite.
                this.Personaje.MetodoCaracteristicas = this.nuevoPSvc.MetodoGenerador;
                const payload = this.personajeSvc.construirPayloadCreacionDesdePersonaje(
                    this.Personaje,
                    contextoIds,
                    contextoCreacionCampana,
                    progresionLanzador,
                    this.nuevoPSvc.construirMascotasParaGuardar()
                );
                if (this.formacionIncarnum)
                    payload.incarnum = this.formacionIncarnum;
                const decisionesHomebrew = this.decisionesHomebrewParaGuardar();
                if (decisionesHomebrew.length > 0)
                    payload.decisionesHomebrew = decisionesHomebrew;
                // El orden de los niveles con la tirada de PG elegida y lo que se eligió en cada uno (roadmap de sesiones,
                // fase 1). Sin un orden que cuadre (un borrador de antes), no va y la API los guarda sin orden.
                const niveles = this.nuevoPSvc.getNivelesParaGuardar(payload.progresionLanzador, this.resultadoVidaActual?.detalle?.dados);
                if (niveles)
                    payload.niveles = niveles;
                if (this.selectedCampaignDetail?.tipo === 'aventura' && this.hasSelectedCampaignContext)
                    payload.aceptaAventura = this.aventuraAceptada;
                if (this.haCambiadoLaCuenta)
                    return;
                const response = await this.personajeSvc.crearPersonajeApiDesdeCreacion(payload);
                idPersonaje = Math.trunc(Number(response?.idPersonaje ?? 0));
                if (!Number.isFinite(idPersonaje) || idPersonaje <= 0)
                    throw new Error('La API no devolvio un id de personaje valido.');
                this.finalizacionState.idPersonaje = idPersonaje;
                this.finalizacionState.sqlOk = true;
            }

            if (!Number.isFinite(idPersonaje) || idPersonaje <= 0)
                throw new Error('No hay id de personaje para continuar la finalizacion.');

            this.Personaje.Id = idPersonaje;
            this.persistirBorradorLocalCritico();
            if (this.campanaFija)
                this.personajeGuardado.emit({
                    id: idPersonaje, nombre: `${this.Personaje.Nombre ?? ''}`.trim(), linea: this.lineaCabeceraCreacion, enLaCampana: this.hasSelectedCampaignContext,
                });

            const pjNormalizado = this.personajeSvc.normalizarPersonajeParaPersistenciaFinal(this.Personaje, idPersonaje);
            this.Personaje = pjNormalizado;
            this.listaPersonajesSvc?.upsertPersonajeCreadoEnCache(pjNormalizado);

            etapa = 'navegacion';
            this.modalSelectorVisibilidadAbierto = false;
            this.selectorVisibilidadValorInicial = null;
            this.formacionAbierta = false;
            this.formacionReintento = false;
            // El último paso: las compras, con el personaje ya guardado. Si la tienda no puede abrirse, se termina sin ella.
            if (await this.abrirTiendaEquipo(pjNormalizado))
                return;
            this.completarFinalizacion(pjNormalizado);
        } catch (error: any) {
            // La API no acepta la formación de partida: se vuelve a ella con su error, sin repetir los PG ni la visibilidad.
            if (etapa === 'sql' && CODIGOS_FALLO_FORMACION.includes(`${error?.code ?? ''}`)) {
                this.formacionErrorApi = { code: `${error.code}`, field: `${error?.field ?? ''}`, mensaje: mensajeDeError(error, '') };
                this.formacionReintento = true;
                this.modalSelectorVisibilidadAbierto = false;
                await this.abrirFormacionIncarnum();
                return;
            }
            // La API no acepta una mascota: se vuelve a elegir con su motivo y, elegida (u omitida), se guarda otra vez.
            const mascotaRechazada = etapa === 'sql' ? mascotaDelCodigoDeError(codigoDeError(error)) : null;
            if (mascotaRechazada) {
                reintentarConOtraMascota = await this.volverAElegirMascota(mascotaRechazada, mensajeDeError(error, ''));
                return;
            }
            // Con otra cuenta la página se está recargando: lo que falle por eso no se cuenta.
            if (this.haCambiadoLaCuenta || recargandoPorCambioDeIdentidad() || codigoDeError(error) === 'CAMBIO_DE_IDENTIDAD')
                return;
            if (this.campanaFija && etapa === 'sql' && this.avisarDelFallo(error))
                return;
            const complianceMessage = this.userSvc.getComplianceErrorMessage(error, 'creation');
            const texto = complianceMessage || mensajeDeError(error, 'Error no identificado');
            // Los errores de las reglas del personaje (tipo, edad, raza mutada, clases de monstruo) traen su frase.
            const titulo = CODIGOS_FALLO_DE_REGLAS.includes(codigoDeError(error))
                ? 'No se pudo crear el personaje'
                : etapa === 'sql'
                    ? 'No se pudo guardar el personaje'
                    : 'No se pudo finalizar el personaje';
            await Swal.fire({
                icon: 'warning',
                title: titulo,
                text: texto,
                showConfirmButton: true,
            });
        } finally {
            this.finalizacionEnCurso = false;
            if (reintentarConOtraMascota)
                void this.finalizarPersonajeCompleto();
        }
    }

    /**
     * Con la campaña ya elegida, que no se haya guardado lo cuenta quien la abrió: si es algo que se corrige aquí (lo ha
     * rechazado una regla), se enseña como siempre (`false`); si no, sale su pantalla con cómo seguir.
     */
    private avisarDelFallo(error: any): boolean {
        const estado = Number(error?.status ?? 0);
        const code = codigoDeError(error);
        const sinConexion = error instanceof ProfileApiError && estado === 0;
        const corregible = !sinConexion && estado < 500 && code !== 'campana_archivada';
        if (!corregible)
            this.modalSelectorVisibilidadAbierto = false;
        this.guardadoFallido.emit({
            code,
            nombre: `${this.Personaje.Nombre ?? ''}`.trim(),
            corregible,
            reintentar: () => void this.finalizarPersonajeCompleto(),
            guardarSinCampana: () => {
                this.quedarseSinCampana();
                void this.finalizarPersonajeCompleto();
            },
        });
        return !corregible;
    }

    /**
     * En una campaña que dirige otra web, su dueño deja que apunte en su ficha (`aceptaAventura`; sin él, `409
     * falta_aceptar_la_aventura`). Con la campaña ya elegida se marcó antes de empezar; si no, se pregunta aquí.
     */
    private async permisoParaLaAventura(): Promise<boolean> {
        const detalle = this.selectedCampaignDetail;
        if (detalle?.tipo !== 'aventura' || !this.hasSelectedCampaignContext || this.finalizacionState.sqlOk)
            return true;
        if (this.aventuraAceptada)
            return true;
        const respuesta = await Swal.fire({
            title: `${nombreDeLaWeb(detalle.enlace?.servicio) ?? 'La aventura'} puede apuntar en su ficha`,
            text: PERMISO_DE_LA_AVENTURA,
            showCancelButton: true,
            confirmButtonText: 'Aceptar y guardar',
            cancelButtonText: 'Ahora no',
        });
        if (respuesta.isConfirmed)
            this.aventuraAceptadaEn = this.idCampanaElegida;
        return respuesta.isConfirmed;
    }

    private get aventuraAceptada(): boolean {
        return this.campanaFija ? this.aceptaAventura : this.aventuraAceptadaEn !== null && this.aventuraAceptadaEn === this.idCampanaElegida;
    }

    /** Lo que queda tras guardar el personaje (y, si la hay, tras la tienda): abrir su ficha y descargar sus hojas. */
    private completarFinalizacion(pj: Personaje): void {
        const idPersonaje = Math.trunc(Number(pj?.Id ?? 0));
        this.nuevoPSvc.descartarBorradorLocal(this.claveDelBorrador);
        this.personajeFinalizado.emit(idPersonaje);
        if (this.descargaHojas)
            this.descargarSusHojas(pj);
        this.resetearEstadoFinalizacion();
    }

    private descargarSusHojas(pj: Personaje): void {
        this.fichasDescargaBgSvc.descargarFichas(pj, {
            incluirConjuros: true,
            incluirFamiliares: true,
            incluirCompaneros: true,
        });
    }

    /**
     * Abre la tienda con el dinero inicial que le toca por su NEP (el `nivelEfectivo` de la ficha recién guardada: con
     * NEP 1, el oro de su clase; con más, la riqueza de `GET /equipo/catalogos`) y lo que se puede comprar. Devuelve
     * `false` si no puede abrirse (sin la ficha o sin los catálogos).
     */
    private async abrirTiendaEquipo(pj: Personaje): Promise<boolean> {
        if (!this.equipoSvc)
            return false;
        let catalogos: EquipoCatalogos;
        try {
            catalogos = await firstValueFrom(this.equipoSvc.getCatalogos());
        } catch {
            return false;
        }
        const ficha = await this.fichaDeLaApi(pj.Id);
        if (!ficha)
            return false;
        let municiones: MunicionDetalle[] = [];
        try {
            municiones = await firstValueFrom(this.equipoSvc.getMuniciones());
        } catch {
            municiones = [];
        }
        const ventajas = this.ventajasElegidas().filter((ventaja) => (this.catalogoVentajas ?? []).includes(ventaja));
        // Sin campaña, todo (también lo homebrew); en una campaña, su política: si no admite homebrew, solo lo oficial.
        // Con un límite de fuentes homebrew se ofrece todo y la API dice si la compra se pasa.
        this.tiendaSoloOficial = modoHomebrewDeCampana(this.effectiveSelectedCampaignPolicy) === 'forbidden';
        // En la compra, el máster no se salta los manuales; los que ya usa el personaje sí valen (como en la API).
        const manuales = this.manualesCampana?.con(this.elementosConManual()) ?? null;
        this.tiendaPolitica = { ...politicaTienda(this.effectiveSelectedCampaignPolicy), manuales };
        this.tiendaArticulos = articulosDeCatalogo(this.catalogoArmas, this.catalogoArmaduras, municiones);
        this.tiendaRegla = reglaDineroInicial({
            nivelEfectivo: ficha.NEP,
            pnj: esPnj(ficha.tipo),
            nivelPersonaje: ficha.Nivel_personaje ?? null,
            clases: ficha.desgloseClases ?? [],
            duplicaOro: ventajas.some((ventaja) => !!ventaja.Duplica_oro),
            aumentaOro: ventajas.some((ventaja) => !!ventaja.Aumenta_oro),
            deLaCampana: this.effectiveSelectedCampaignPolicy?.dineroInicialPersonajeNuevo ?? null,
        }, catalogos);
        this.tiendaLibros = this.librosParaLaTienda(manuales);
        this.tiendaPersonaje = pj;
        this.tiendaError = '';
        this.tiendaPiezaConError = null;
        this.tiendaCopiaConError = null;
        this.tiendaGuardando = false;
        this.modalTiendaAbierto = true;
        return true;
    }

    /** Las ventajas y las desventajas elegidas, de sus catálogos. */
    private ventajasElegidas(): VentajaDetalle[] {
        const { seleccionVentajas, seleccionDesventajas } = this.flujoVentajas;
        const de = (catalogo: VentajaDetalle[] | null | undefined, elegidas: { id: number; }[]) => elegidas
            .map((elegida) => (catalogo ?? []).find((una) => Number(una?.Id) === Number(elegida.id)))
            .filter((una): una is VentajaDetalle => !!una);
        return [...de(this.catalogoVentajas, seleccionVentajas), ...de(this.catalogoDesventajas, seleccionDesventajas)];
    }

    /**
     * Los libros de sus clases con libro de conjuros (`Conjuros.Libro`, un dato de la clase): lo que puede copiar a cada uno
     * es lo que da la regla única, `conjurosAniadiblesAlLibro`, y las páginas usadas, las de los que ya tiene.
     */
    private librosParaLaTienda(manuales: ManualesDeLaCampana | null): LibroTienda[] {
        return this.clasesDelPersonajeEnElCatalogo()
            .filter((clase) => !!clase.Conjuros?.Libro)
            .filter((clase, indice, todas) => todas.findIndex((otra) => otra.Id === clase.Id) === indice)
            .map((clase) => libroTienda(clase,
                this.nuevoPSvc.conjurosAniadiblesAlLibro(clase).filter((item) => manuales?.ofrece(item.conjuro) !== false), this.nuevoPSvc.conjurosEnElLibro(clase)));
    }

    /** Las clases de su desglose, del catálogo (por nombre); las que no están en el catálogo no salen. */
    private clasesDelPersonajeEnElCatalogo(): Clase[] {
        return (this.Personaje?.desgloseClases ?? [])
            .map((entrada) => this.claseDelCatalogo(entrada?.Nombre))
            .filter((clase): clase is Clase => !!clase);
    }

    /** Guarda la compra (`PUT /personajes/{id}/equipo`); la API calcula los precios y comprueba el dinero. */
    async onConfirmarTienda(compra: PersonajeCompraRequestDto): Promise<void> {
        const pj = this.tiendaPersonaje;
        if (!pj || this.tiendaGuardando)
            return;
        this.tiendaGuardando = true;
        this.tiendaError = '';
        this.tiendaPiezaConError = null;
        this.tiendaCopiaConError = null;
        try {
            const respuesta = await this.personajeSvc.comprarEquipoPersonaje(pj.Id, compra);
            pj.Oficial = respuesta.oficial;
            this.listaPersonajesSvc?.upsertPersonajeCreadoEnCache(pj);
        } catch (error: any) {
            // El `error` de la API tal cual (también `homebrew_no_permitido` y `limite_fuentes_homebrew`) y, si su
            // `field` nombra una pieza, esa pieza señalada.
            this.tiendaError = mensajeDeError(error, 'No se ha podido guardar el equipo.');
            this.tiendaPiezaConError = indicePiezaDelCampo(error?.field);
            this.tiendaCopiaConError = indiceConjuroLibroDelCampo(error?.field);
            this.tiendaGuardando = false;
            return;
        }
        this.cerrarTienda();
        this.completarFinalizacion(await this.fichaDeLaApi(pj.Id) ?? pj);
    }

    onOmitirTienda(): void {
        const pj = this.tiendaPersonaje;
        if (!pj || this.tiendaGuardando)
            return;
        this.cerrarTienda();
        this.completarFinalizacion(pj);
    }

    private cerrarTienda(): void {
        this.modalTiendaAbierto = false;
        this.tiendaGuardando = false;
        this.tiendaError = '';
        this.tiendaPiezaConError = null;
        this.tiendaCopiaConError = null;
        this.tiendaLibros = [];
        this.tiendaPersonaje = null;
    }

    /** La ficha de la API (con su `nivelEfectivo` y, tras la compra, el equipo y la defensa); `null` si no llega. */
    private async fichaDeLaApi(idPersonaje: number): Promise<Personaje | null> {
        try {
            const detalle$ = await this.personajeSvc.getDetallesPersonaje(idPersonaje);
            return await firstValueFrom(detalle$.pipe(take(1)));
        } catch {
            return null;
        }
    }

    private persistirBorradorLocalCritico(): void {
        if (this.claveDelBorrador.length > 0)
            this.nuevoPSvc.persistirBorradorLocalAhora(this.claveDelBorrador);
    }

    /** El borrador es de quien lo empezó y, con la campaña ya elegida, de esa campaña: no se mezcla con el de «Nuevo personaje». */
    private get claveDelBorrador(): string {
        return this.campanaFija && this.uidDeLaCreacion.length > 0
            ? `${this.uidDeLaCreacion}.campana-${this.campanaFija.Id}`
            : this.uidDeLaCreacion;
    }

    /** La sesión ya no es la de quien empezó el personaje (la página se está recargando): no se guarda con la otra. */
    private get haCambiadoLaCuenta(): boolean {
        return this.uidDeLaCreacion.length > 0 && this.obtenerUidSesionActiva() !== this.uidDeLaCreacion;
    }

    private resolverContextoIdsCreacion(): PersonajeContextoIdsDto {
        const tramaNorm = normalizarTexto(this.Personaje.Trama ?? '');
        const subtramaNorm = normalizarTexto(this.Personaje.Subtrama ?? '');
        const campana = this.campanaElegida;
        const trama = (campana?.Tramas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === tramaNorm);
        const subtrama = (trama?.Subtramas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === subtramaNorm);

        const idCampana = this.idCampanaElegida;
        const esSinCampana = idCampana === null;
        const esSinHistoriaCampana = this.esTramaCampanaSinEspecificar(this.Personaje?.Trama);
        const esSubtramaBase = this.esSubtramaCampanaSinEspecificar(this.Personaje?.Subtrama);
        const idTrama = esSinCampana || esSinHistoriaCampana ? null : (toPositiveInt(trama?.Id) ?? null);
        const idSubtrama = esSinCampana || esSinHistoriaCampana || esSubtramaBase ? null : (toPositiveInt(subtrama?.Id) ?? null);
        const ventajasCatalogo = [
            ...(this.catalogoVentajas ?? []),
            ...(this.catalogoDesventajas ?? []),
        ];
        return {
            idCampana,
            idTrama,
            idSubtrama,
            idRegion: this.resolverIdRegionCreacion(),
            idAlineamiento: this.resolverIdAlineamientoCreacion(),
            idDeidad: this.resolverIdDeidadCreacion(),
            idGenero: this.resolverIdGeneroCreacion(),
            idManiobrabilidad: idManiobrabilidadDelPersonaje(this.Personaje),
            idEspArcana: this.resolverIdEscuelaEspecialistaCreacion(),
            idEspPsionica: this.resolverIdDisciplinaEspecialistaCreacion(),
            idDisProhibida: this.resolverIdDisciplinaProhibidaCreacion(),
            catalogos: {
                clases: this.mapearCatalogoNombreId(this.catalogoClases, (item) => item?.Id, (item) => item?.Nombre),
                dominios: this.mapearCatalogoNombreId(this.catalogoDominios, (item) => item?.Id, (item) => item?.Nombre),
                idiomas: this.mapearCatalogoNombreId(this.catalogoIdiomas, (item) => item?.Id, (item) => item?.Nombre),
                ventajas: this.mapearCatalogoNombreId(ventajasCatalogo, (item) => item?.Id, (item) => item?.Nombre),
                escuelas: this.mapearCatalogoNombreId(this.catalogoEscuelas, (item) => item?.Id, (item) => item?.Nombre),
                disciplinas: this.mapearCatalogoNombreId(this.catalogoDisciplinas, (item) => item?.Id, (item) => item?.Nombre),
                regiones: this.mapearCatalogoNombreId(this.catalogoRegiones, (item) => item?.Id, (item) => item?.Nombre),
            },
        };
    }

    private buildCampaignCreationContextForApi(): PersonajeContextoCreacionCampanaDto | null {
        if (!this.hasSelectedCampaignContext)
            return null;

        const generatorState = this.nuevoPSvc.EstadoFlujo?.generador ?? null;
        // Con una serie fija (élite, corrientes o estándar) no hubo tiradas: ni tirada mínima ni tablas.
        const metodoCaracteristicas = this.nuevoPSvc.MetodoGenerador;
        const conTiradas = !esMetodoFijo(metodoCaracteristicas);
        const tiradaMinimaDeclarada = conTiradas ? this.toNonNegativeIntegerOrNull(generatorState?.minimoSeleccionado) : null;
        const tablasDadosUsadas = conTiradas ? this.toNonNegativeIntegerOrNull(generatorState?.tablasPermitidas) : null;

        return {
            tiradaMinimaDeclarada,
            tablasDadosUsadas,
            overrideReglasCampana: this.isSelectedCampaignActiveMaster,
            metodoCaracteristicas,
        };
    }

    private esTramaCampanaSinEspecificar(value: any): boolean {
        const normalizado = normalizarTexto(value ?? '');
        return normalizado.length < 1
            || normalizado === normalizarTexto(this.tramaSinSeleccionCampana)
            || normalizado === normalizarTexto('Trama base');
    }

    private esSubtramaCampanaSinEspecificar(value: any): boolean {
        const normalizado = normalizarTexto(value ?? '');
        return normalizado.length < 1
            || normalizado === normalizarTexto(this.subtramaSinSeleccionCampana)
            || normalizado === normalizarTexto('Subtrama base');
    }

    private mapearCatalogoNombreId<T>(
        items: T[] | null | undefined,
        getId: (item: T) => any,
        getNombre: (item: T) => any
    ): CatalogoNombreIdDto[] {
        const salida: CatalogoNombreIdDto[] = [];
        (items ?? []).forEach((item) => {
            const id = toPositiveInt(getId(item));
            const nombre = `${getNombre(item) ?? ''}`.trim();
            if (!id || nombre.length < 1)
                return;
            salida.push({ id, nombre });
        });
        return salida;
    }

    private resolverIdAlineamientoCreacion(): number | null {
        const nombreNorm = normalizarTexto(this.Personaje?.Alineamiento ?? '');
        const desdeCatalogo = (this.catalogoAlineamientosBasicos ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const idCatalogo = toPositiveInt(desdeCatalogo?.Id);
        if (idCatalogo)
            return idCatalogo;

        return toPositiveInt(getAlineamientoBasicoIdPorNombre(nombreNorm));
    }

    private resolverIdDeidadCreacion(): number {
        const deidadNorm = normalizarTexto(this.Personaje?.Deidad ?? '');
        if (esSinDeidad(deidadNorm))
            return 0;
        const encontrada = (this.catalogoDeidades ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === deidadNorm);
        return toPositiveInt(encontrada?.Id) ?? 0;
    }

    private resolverIdRegionCreacion(): number {
        const rawId = (this.Personaje as any)?.Id_region
            ?? (this.Personaje as any)?.id_region
            ?? (this.Personaje as any)?.Region?.Id
            ?? (this.Personaje as any)?.Region?.id
            ?? (this.Personaje as any)?.region?.Id
            ?? (this.Personaje as any)?.region?.id;
        const rawText = `${rawId ?? ''}`.trim();
        if (rawText.length > 0) {
            const idParsed = Math.trunc(Number(rawText));
            if (Number.isFinite(idParsed) && idParsed >= 0)
                return idParsed;
        }

        const nombreRegion = `${(this.Personaje as any)?.Region?.Nombre
            ?? (this.Personaje as any)?.Region?.nombre
            ?? (this.Personaje as any)?.region?.Nombre
            ?? (this.Personaje as any)?.region?.nombre
            ?? ''}`.trim();
        const idPorNombre = this.resolverIdRegionCatalogoPorNombre(nombreRegion);
        return idPorNombre ?? 0;
    }

    private resolverIdGeneroCreacion(): number | null {
        const genero = normalizarTexto(this.Personaje?.Genero ?? '');
        if (genero === 'macho')
            return 1;
        if (genero === 'hembra')
            return 2;
        if (genero === 'hermafrodita')
            return 3;
        if (genero === 'sin genero')
            return 4;
        return null;
    }

    private resolverIdEscuelaEspecialistaCreacion(): number {
        const nombreNorm = normalizarTexto((this.Personaje?.Escuela_especialista as any)?.Nombre ?? '');
        if (nombreNorm.length < 1 || nombreNorm === 'no especifica')
            return 0;
        const escuela = (this.catalogoEscuelas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        return toPositiveInt((escuela as any)?.Id) ?? 0;
    }

    private resolverIdDisciplinaEspecialistaCreacion(): number {
        const nombreNorm = normalizarTexto((this.Personaje?.Disciplina_especialista as any)?.Nombre ?? '');
        if (nombreNorm.length < 1 || nombreNorm === 'no especifica')
            return 0;
        const disciplina = (this.catalogoDisciplinas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        return toPositiveInt((disciplina as any)?.Id) ?? 0;
    }

    private resolverIdDisciplinaProhibidaCreacion(): number {
        const nombreNorm = normalizarTexto(this.Personaje?.Disciplina_prohibida ?? '');
        if (nombreNorm.length < 1 || nombreNorm === 'ninguna' || nombreNorm === 'no especifica')
            return 0;
        const disciplina = (this.catalogoDisciplinas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        return toPositiveInt((disciplina as any)?.Id) ?? 0;
    }

    private toNonNegativeIntegerOrNull(value: any): number | null {
        if (value === null || value === undefined || `${value}`.trim() === '')
            return null;
        const parsed = Math.trunc(Number(value));
        if (!Number.isFinite(parsed) || parsed < 0)
            return null;
        return parsed;
    }

    private resetearEstadoFinalizacion(): void {
        this.finalizacionState = {
            idPersonaje: null,
            sqlOk: false,
        };
    }

    private sincronizarOwnerUidEnCreacion(): void {
        const uid = this.obtenerUidSesionActiva();
        const nombreSesion = this.obtenerNombreSesionActiva();
        if (uid.length > 0) {
            this.Personaje.ownerUid = uid;
            if (nombreSesion.length > 0)
                this.Personaje.Jugador = nombreSesion;
            return;
        }

        if (`${this.Personaje.ownerUid ?? ''}`.trim().length < 1)
            this.Personaje.ownerUid = null;
    }

    private obtenerUidSesionActiva(): string {
        try {
            return `${this.auth.currentUser?.uid ?? ''}`.trim();
        } catch {
            return '';
        }
    }

    private obtenerNombreSesionActiva(): string {
        try {
            const user = this.auth.currentUser;
            const displayName = `${user?.displayName ?? ''}`.trim();
            if (displayName.length > 0)
                return displayName;
            const email = `${user?.email ?? ''}`.trim();
            if (email.length > 0) {
                const arroba = email.indexOf('@');
                if (arroba > 0)
                    return email.substring(0, arroba).trim();
                return email;
            }
            return '';
        } catch {
            return '';
        }
    }

    private async resolverRestauracionBorradorSiAplica(uid: string): Promise<'none' | 'restored' | 'reset' | 'opened-existing'> {
        if (!this.nuevoPSvc.puedeOfrecerRestauracionBorrador(uid))
            return 'none';

        const resumen = this.nuevoPSvc.getResumenBorradorLocal(uid);
        // Con la campaña ya elegida, uno que ya se guardó (cerró la tienda sin terminar) está en ella: se empieza otro.
        if (this.campanaFija && toPositiveInt(resumen?.personajeId)) {
            this.nuevoPSvc.descartarBorradorLocal(uid);
            this.nuevoPSvc.reiniciar();
            return 'reset';
        }
        if (resumen && await this.tryOpenPersistedCharacterFromDraft(uid, resumen))
            return 'opened-existing';

        // Con «Crear PNJ con clases» pendiente, la otra opción es ese PNJ (tanda 3b).
        const conInicio = this.nuevoPSvc.hayInicioPedido;
        const result = await Swal.fire({
            icon: 'question',
            title: 'Borrador encontrado',
            text: conInicio
                ? 'Encontré una creación de personaje guardada en este navegador. ¿Quieres continuarla o crear el PNJ?'
                : 'Encontré una creación de personaje guardada en este navegador. ¿Quieres continuarla o empezar de cero?',
            showDenyButton: true,
            confirmButtonText: 'Continuar borrador',
            denyButtonText: conInicio ? 'Crear el PNJ' : 'Empezar de cero',
            allowOutsideClick: false,
            allowEscapeKey: false,
        });

        if (result.isConfirmed) {
            this.nuevoPSvc.tomarInicioPedido();
            this.nuevoPSvc.restaurarBorradorLocal(uid);
            return 'restored';
        }

        this.nuevoPSvc.descartarBorradorLocal(uid);
        this.nuevoPSvc.reiniciar();
        return 'reset';
    }

    private async tryOpenPersistedCharacterFromDraft(uid: string, resumen: NuevoPersonajeDraftResumen): Promise<boolean> {
        const idPersonaje = Math.max(0, Math.trunc(Number(resumen?.personajeId ?? 0)));
        if (idPersonaje <= 0)
            return false;
        if (!await this.draftPersistedCharacterExists(idPersonaje))
            return false;

        const nombre = `${resumen?.nombre ?? ''}`.trim();
        const result = await Swal.fire({
            icon: 'question',
            title: 'Personaje ya creado',
            text: nombre.length > 0
                ? `La última creación de ${nombre} ya llegó a guardarse como personaje. ¿Quieres abrirlo o empezar de cero?`
                : 'La última creación ya llegó a guardarse como personaje. ¿Quieres abrirlo o empezar de cero?',
            showDenyButton: true,
            confirmButtonText: 'Abrir personaje',
            denyButtonText: 'Empezar de cero',
            allowOutsideClick: false,
            allowEscapeKey: false,
        });

        this.nuevoPSvc.descartarBorradorLocal(uid);
        this.nuevoPSvc.reiniciar();
        this.resetearEstadoFinalizacion();
        if (result.isConfirmed) {
            this.personajeFinalizado.emit(idPersonaje);
            return true;
        }
        return false;
    }

    private async draftPersistedCharacterExists(idPersonaje: number): Promise<boolean> {
        const id = Math.max(0, Math.trunc(Number(idPersonaje)));
        if (id <= 0)
            return false;
        try {
            const detalle$ = await this.personajeSvc.getDetallesPersonaje(id);
            await firstValueFrom(detalle$.pipe(take(1)));
            return true;
        } catch {
            return false;
        }
    }

    /**
     * El catálogo del selector de la mascota (`tipo`): los monstruos de su lista (`getMonstruosMascota`), con su tabla en el
     * motor (la del compañero, la del familiar o la de la montura). `null` si no se puede cargar (lo dice).
     */
    private async cargarCatalogoDeLaMascota(tipo: TipoDeMascota): Promise<CriaturaDelSelector[] | null> {
        try {
            const [monstruos] = await Promise.all([
                firstValueFrom(this.monstruoSvc.getMonstruosMascota(tipo)),
                this.cargarTablaDeLaMascota(tipo),
            ]);
            return catalogoDeLaMascota(tipo, Array.isArray(monstruos) ? monstruos : []);
        } catch {
            await Swal.fire({
                icon: 'warning',
                title: ERROR_AL_CARGAR_LAS_MASCOTAS[tipo],
                text: 'Revisa la conexión o vuelve a intentarlo en unos segundos.',
                confirmButtonText: 'Entendido',
            });
            return null;
        }
    }

    /** La tabla de la mascota (`tipo`) en el motor: `GET /companeros/progresion`, `/familiares/progresion` o `/monturas/progresion`. */
    private async cargarTablaDeLaMascota(tipo: TipoDeMascota): Promise<void> {
        if (tipo === 'companero')
            this.nuevoPSvc.setProgresionCompanero(await firstValueFrom(this.monstruoSvc.getCompanerosProgresion().pipe(take(1))));
        else if (tipo === 'familiar')
            this.nuevoPSvc.setProgresionFamiliar(await firstValueFrom(this.monstruoSvc.getFamiliaresProgresion().pipe(take(1))));
        else
            this.nuevoPSvc.setProgresionMontura(await firstValueFrom(this.monstruoSvc.getMonturasProgresion().pipe(take(1))));
    }

    /**
     * El nombre con el que se abre el selector de la mascota: «Compañero de <personaje>» o «Familiar de <personaje>» (sin
     * nombre, «Compañero» o «Familiar»); la montura, vacío (lo pone el selector: «Montura de ...»).
     */
    private nombrePorDefectoDeLaMascota(tipo: TipoDeMascota): string {
        if (tipo === 'montura')
            return '';
        const base = tipo === 'companero' ? 'Compañero' : 'Familiar';
        const nombrePj = `${this.Personaje?.Nombre ?? ''}`.trim();
        return nombrePj.length < 1 ? base : `${base} de ${nombrePj}`;
    }

    private async solicitarSeleccionesDominiosClase(
        pendiente: ClaseDominiosPendientes,
        origenNombre: string = ''
    ): Promise<SeleccionDominiosClase | null> {
        const cantidad = Math.max(1, Math.trunc(Number(pendiente?.cantidad ?? 0)));
        const opciones = [...(pendiente?.opciones ?? [])];
        if (opciones.length < cantidad) {
            await Swal.fire({
                icon: 'warning',
                title: 'Dominios insuficientes',
                text: 'No hay suficientes dominios disponibles para completar esta selección.',
                showConfirmButton: true,
            });
            return null;
        }

        this.selectorDominiosTitulo = this.getTituloSelectorDominios(origenNombre, cantidad);
        this.selectorDominiosCantidadObjetivo = cantidad;
        this.selectorDominiosCantidadSeleccionada = 0;
        this.selectorDominiosBloquearCierre = false;
        this.selectorDominiosOpciones = opciones.map((opcion) => ({
            id: Number(opcion.id),
            nombre: `${opcion.nombre ?? ''}`.trim(),
            oficial: opcion.oficial !== false,
        }));
        this.modalSelectorDominiosAbierto = true;

        return new Promise<SeleccionDominiosClase | null>((resolve) => {
            this.resolverSelectorDominios = resolve;
        });
    }

    /**
     * Los dominios que elige la raza para su lanzamiento racial (`Lanzamiento.Listas_a_elegir`, tanda 8o: el lamasu, dos
     * de cuatro), con el mismo selector que los del clérigo. Al elegir la raza, sin mirar su alineamiento (aún no está en
     * los básicos); tras los básicos, con él y con su deidad (`conSuAlineamiento`; E1 y E3, tanda 8p). Sin candidatas,
     * ninguno; `null` si cierra sin elegir.
     */
    private async elegirDominiosRaciales(raza: Raza, conSuAlineamiento = false): Promise<number[] | null> {
        const elegir = this.nuevoPSvc.dominiosRacialesAElegir(raza, { conSuAlineamiento });
        if (!elegir)
            return [];
        const seleccion = await this.solicitarSeleccionesDominiosClase({
            cantidad: elegir.cantidad,
            opciones: elegir.candidatas.map((c) => ({ id: c.id, nombre: c.nombre, oficial: true })),
        }, raza.Nombre);
        return seleccion ? seleccion.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0) : null;
    }

    /**
     * Tras los básicos, si su alineamiento deja fuera alguno de los dominios que eligió su raza o su deidad le da
     * candidatas nuevas (`dominiosRacialesPorRevisar`), los vuelve a pedir. `false` si cierra sin elegir.
     */
    private async revisarDominiosRaciales(): Promise<boolean> {
        const raza = this.nuevoPSvc.RazaSeleccionada;
        if (!raza || !this.nuevoPSvc.dominiosRacialesPorRevisar())
            return true;
        const ids = await this.elegirDominiosRaciales(raza, true);
        if (ids === null)
            return false;
        this.nuevoPSvc.elegirDominiosRaciales(ids, { conSuAlineamiento: true });
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return true;
    }

    onConfirmarDominiosClase(seleccion: SeleccionDominiosClase): void {
        const ids = (seleccion ?? [])
            .map((value) => Number(value))
            .filter((value) => Number.isFinite(value) && value > 0);
        this.selectorDominiosCantidadSeleccionada = ids.length;
        this.cerrarSelectorDominiosContexto(ids);
    }

    onCerrarModalDominiosClase(): void {
        if (this.selectorDominiosBloquearCierre && this.selectorDominiosCantidadSeleccionada < this.selectorDominiosCantidadObjetivo)
            return;
        this.cerrarSelectorDominiosContexto(null);
    }

    onConfirmarAumentosCaracteristica(asignaciones: AsignacionAumentoCaracteristica[]): void {
        const aplicado = this.nuevoPSvc.aplicarAumentosCaracteristica(asignaciones);
        if (!aplicado) {
            Swal.fire({
                icon: 'warning',
                title: 'No se pudieron aplicar los aumentos',
                text: 'Revisa que todas las asignaciones sean validas y vuelve a intentarlo.',
                showConfirmButton: true,
            });
            return;
        }

        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        this.cerrarSelectorAumentosContexto('completado');
        this.recalcularClasesVisibles();
    }

    onCerrarModalAumentosCaracteristica(): void {
        return;
    }

    /** Antes de cerrar el selector: la escuela de especialista elegida, con `confirmarEscuelaEspecialista`. */
    onConfirmarEspecialidadMagica(seleccion: SelectorEspecialidadMagicaConfirmacion): Promise<boolean> {
        const idEscuela = seleccion?.arcana?.especializar ? Number(seleccion.arcana.escuelaEspecialistaId ?? 0) : 0;
        const escuela = idEscuela > 0 ? (this.catalogoEscuelas ?? []).find((item) => Number(item?.Id) === idEscuela) ?? null : null;
        return this.confirmarEscuelaEspecialista(escuela, this.claseEspecialidadEnCurso,
            () => this.cerrarSelectorEspecialidadMagicaContexto(seleccion ?? null));
    }

    /**
     * Especializarse en una escuela homebrew (la Ingeniería mágica) vuelve homebrew la ficha y se confirma (prohibirla,
     * no), al elegirla en el selector o al aplicar la escuela fija de la clase. Si la clase que se aplica ya es homebrew
     * (el magiingeniero), ya se confirmó con ella.
     */
    private confirmarEscuelaEspecialista(escuela: EscuelaConjuros | null, clase: Clase | null, aplicar?: () => void): Promise<boolean> {
        return this.confirmarSiVuelveHomebrew(`Especializarse en ${escuela?.Nombre ?? 'esta escuela'}`,
            [motivoHomebrew('escuela_especialista', escuela)], aplicar, this.personajeNoOficial || clase?.Oficial === false);
    }

    private solicitarEspecialidadMagicaClase(
        clase: Clase,
        pendiente: EspecialidadMagicaPendiente,
        escuelaFija: EscuelaConjuros | null
    ): Promise<SelectorEspecialidadMagicaConfirmacion | null> {
        this.selectorEspecialidadClaseNombre = `${clase?.Nombre ?? ''}`.trim();
        this.claseEspecialidadEnCurso = clase ?? null;
        this.selectorEspecialidadRequiereArcano = !!pendiente?.requiereArcano;
        this.selectorEspecialidadRequierePsionico = !!pendiente?.requierePsionico;
        this.selectorEspecialidadEscuelaFija = escuelaFija;
        this.modalSelectorEspecialidadMagicaAbierto = true;

        return new Promise<SelectorEspecialidadMagicaConfirmacion | null>((resolve) => {
            this.resolverSelectorEspecialidadMagica = resolve;
        });
    }

    private cerrarSelectorEspecialidadMagicaContexto(
        resultado: SelectorEspecialidadMagicaConfirmacion | null
    ): void {
        this.modalSelectorEspecialidadMagicaAbierto = false;
        this.selectorEspecialidadClaseNombre = '';
        this.claseEspecialidadEnCurso = null;
        this.selectorEspecialidadRequiereArcano = false;
        this.selectorEspecialidadRequierePsionico = false;
        this.selectorEspecialidadEscuelaFija = null;

        const resolver = this.resolverSelectorEspecialidadMagica;
        this.resolverSelectorEspecialidadMagica = null;
        if (resolver)
            resolver(resultado);
    }

    private cerrarSelectorDominiosContexto(resultado: SeleccionDominiosClase | null): void {
        this.modalSelectorDominiosAbierto = false;
        this.selectorDominiosTitulo = 'Seleccionar dominios';
        this.selectorDominiosCantidadObjetivo = 0;
        this.selectorDominiosCantidadSeleccionada = 0;
        this.selectorDominiosBloquearCierre = false;
        this.selectorDominiosOpciones = [];

        const resolver = this.resolverSelectorDominios;
        this.resolverSelectorDominios = null;
        if (resolver)
            resolver(resultado);
    }

    private getTituloSelectorDominios(origenNombre: string, cantidad: number): string {
        const origen = `${origenNombre ?? ''}`.trim();
        const elemento = origen.length > 0 ? origen : 'Este elemento';
        if (cantidad === 1)
            return `${elemento} te otorga acceso a un dominio.`;
        return `${elemento} te otorga acceso a ${cantidad} dominios.`;
    }

    private async solicitarSeleccionesOpcionalesClase(grupos: ClaseGrupoOpcionalPendiente[]): Promise<SeleccionOpcionalesClase | null> {
        const selecciones: SeleccionOpcionalesClase = {};
        for (const grupo of grupos) {
            const seleccion = await this.abrirSelectorClaseOpcional(grupo);
            if (!seleccion)
                return null;
            selecciones[grupo.grupo] = `${seleccion}`;
        }

        return selecciones;
    }

    /**
     * El extra de cada aptitud o dote del nivel que lo pide («Elegir»), como en las sesiones (`elegirExtrasDeLosPendientes`),
     * con el selector de extras de la creación. `null` si se cancela o si no hay ningún extra que elegir.
     */
    private solicitarExtrasEspecialesClase(pendientes: ClaseEspecialExtraPendiente[]): Promise<SeleccionExtrasEspecialesClase | null> {
        return elegirExtrasDeLosPendientes(pendientes, {
            ...this.nuevoPSvc.reglasDeLosExtrasDeAptitud(),
            cargarEspecial: (idEspecial) => this.cargarEspecialDelNivel(idEspecial),
            sinExtras: (pendiente) => Swal.fire({
                icon: 'warning',
                title: 'No se puede aplicar la clase',
                text: `No hay ningún extra que elegir para ${pendiente.nombre}.`,
                showConfirmButton: true,
            }),
            elegir: async (_pendiente, titulo, extras) => {
                const valor = await this.abrirSelectorModalExtra(titulo, '', extras.map((extra) => ({ valor: extra.nombre, descripcion: '' })));
                return extras.find((extra) => normalizarTexto(extra.nombre) === normalizarTexto(valor ?? ''));
            },
        });
    }

    private async cargarEspecialDelNivel(idEspecial: number): Promise<EspecialClaseDetalle | null> {
        try {
            return await firstValueFrom(this.especialSvc.getEspecial(idEspecial).pipe(take(1)));
        } catch {
            return null;
        }
    }

    /**
     * Si el siguiente nivel de la clase tiene niveles de sustitución (y la campaña los deja; a un PNJ y al máster de la
     * campaña no les aplica, D10), el selector con el estándar y cada uno (los que no cumple, bloqueados con su motivo).
     * `false` si se cancela. Sin ninguno, se queda el estándar.
     */
    private async elegirNivelDeSustitucion(clase: Clase): Promise<boolean> {
        const politica = this.selectedCampaignPolicy;
        this.nuevoPSvc.setPermiteNivelesSustitucion(!politica || politica.permitirNivelesSustitucion !== false
            || this.esPnjCreacion || this.isSelectedCampaignActiveMaster);
        this.nuevoPSvc.elegirSustitucionSiguienteNivel(clase, null);
        const opciones = this.nuevoPSvc.opcionesDeSustitucionSiguienteNivel(clase);
        if (opciones.length < 1)
            return true;
        const siguiente = opciones[0].nivel.Nivel;
        this.selectorClaseOpcionalTitulo = `Nivel ${siguiente} de ${clase.Nombre}`;
        this.selectorClaseOpcionalDescripcion = 'El nivel estándar o uno de sustitución, que lo reemplaza para siempre.';
        this.selectorClaseOpcionalOpciones = opcionesDelSelectorDeNivel(clase, siguiente, opciones, this.manualesCampana);
        this.modalSelectorClaseOpcionalAbierto = true;
        const clave = await new Promise<string | null>((resolve) => this.resolverSelectorClaseOpcional = resolve);
        if (!clave)
            return false;
        return this.nuevoPSvc.elegirSustitucionSiguienteNivel(clase, idDeLaClaveDelSelector(clave));
    }

    private abrirSelectorClaseOpcional(grupo: ClaseGrupoOpcionalPendiente): Promise<string | null> {
        this.selectorClaseOpcionalTitulo = `Grupo opcional ${grupo?.grupo ?? '?'}`;
        this.selectorClaseOpcionalDescripcion = 'Elige una opción para continuar con el nivel de clase.';
        this.selectorClaseOpcionalOpciones = (grupo?.opciones ?? []).map((opcion) => ({
            clave: `${opcion?.clave ?? ''}`.trim(),
            tipo: opcion?.tipo === 'especial' ? 'especial' : 'dote',
            nombre: `${opcion?.nombre ?? ''}`.trim(),
            extra: `${opcion?.extra ?? ''}`.trim(),
            ...(opcion?.bloqueada ? { bloqueada: true, motivo: `${opcion?.motivo ?? ''}`.trim() } : {}),
        }));
        this.modalSelectorClaseOpcionalAbierto = true;

        return new Promise<string | null>((resolve) => {
            this.resolverSelectorClaseOpcional = resolve;
        });
    }

    onConfirmarSelectorClaseOpcional(clave: string): void {
        const seleccion = `${clave ?? ''}`.trim();
        this.cerrarSelectorClaseOpcionalContexto(seleccion.length > 0 ? seleccion : null);
    }

    onCerrarModalSelectorClaseOpcional(): void {
        this.cerrarSelectorClaseOpcionalContexto(null);
    }

    private cerrarSelectorClaseOpcionalContexto(resultado: string | null): void {
        this.modalSelectorClaseOpcionalAbierto = false;
        this.selectorClaseOpcionalTitulo = 'Grupo opcional';
        this.selectorClaseOpcionalDescripcion = 'Elige una opción para continuar con el nivel de clase.';
        this.selectorClaseOpcionalOpciones = [];

        const resolver = this.resolverSelectorClaseOpcional;
        this.resolverSelectorClaseOpcional = null;
        if (resolver)
            resolver(resultado);
    }

    getClaseFilaCss(item: ClaseListadoItem): string {
        const clases = ['fila-clase', 'creacion-fila-abrible'];
        if (Number(this.claseSeleccionadaId) === Number(item.clase.Id))
            clases.push('creacion-fila-abierta');
        if (item.campaignBlockedReason)
            clases.push('fila-clase--campana-bloqueada');
        if (item.compatAlineamiento.estado === 'incompatible')
            clases.push('fila-clase--alineamiento-incompatible');
        else
            clases.push('fila-clase--alineamiento-compatible');
        return clases.join(' ');
    }

    abrirDetalleBeneficioClase(beneficio: ClaseBeneficioNivelItem, event?: Event): void {
        event?.stopPropagation();
        if (beneficio.tipo === 'dote') {
            if (beneficio.rawDote)
                this.doteDetalles.emit(beneficio.rawDote);
            return;
        }

        const nombreEspecial = `${beneficio.nombreEspecial ?? beneficio.nombre ?? ''}`.trim();
        if (nombreEspecial.length > 0)
            this.especialDetallesPorNombre.emit(nombreEspecial);
    }

    getTooltipBloqueoUnknown(item: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }): string {
        const razones = item.evaluacion.razones.join(' | ');
        const advertencias = item.evaluacion.advertencias.join(' | ');
        if (razones && advertencias)
            return `${razones} | ${advertencias}`;
        return razones || advertencias || 'No se pudo evaluar por completo esta plantilla';
    }

    abrirInfoVentajasHomebrew(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        Swal.fire({
            icon: 'info',
            title: 'Ventajas y desventajas (homebrew)',
            width: 560,
            html: `
                <p style="text-align:left; margin-bottom:10px;">
                    El sistema de ventajas y desventajas es un añadido homebrew para enriquecer la experiencia de juego
                    y, sobre todo, el roleo de los personajes.
                </p>
                <p style="text-align:left; margin-bottom:10px;">
                    Consultar el listado no cambia nada por sí mismo. El personaje solo pasará a no oficial cuando
                    confirmes una o más ventajas o desventajas.
                </p>
                <p style="text-align:left; margin-bottom:10px;">
                    La idea no es conseguir personajes más poderosos, sino darle sabor al roleo. Si solo te importan
                    los combates, te recomendamos no usar esta funcionalidad.
                </p>
                <p style="text-align:left; margin-bottom:4px;"><strong>Sistema de ventajas:</strong></p>
                <ul style="text-align:left; padding-left:18px; margin:0;">
                    <li>Cada personaje puede tener un máximo de tres ventajas.</li>
                    <li>Cada ventaja cuesta puntos de ventaja.</li>
                    <li>Obtienes esos puntos eligiendo desventajas para tu personaje.</li>
                </ul>
            `,
            confirmButtonText: 'Entendido',
        });
    }

    abrirInfoAlineamientoRacial(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();

        const feedback = [
            ...this.advertenciasRazaPreview,
            ...this.conflictosDurosRazaPreview,
            ...(this.tieneConflictoDuroRazaBasicos
                ? ['Si continúas con esta combinación, el personaje se marcará como homebrew (no oficial).']
                : []),
        ];

        this.abrirModalInformacionBasicos(
            'Alineamiento racial',
            'balance',
            [
                {
                    titulo: 'Preferencias de la raza',
                    items: this.tienePreferenciasRazaVisibles
                        ? this.preferenciasRazaItems.map((pref) => `${pref.etiqueta}: ${pref.valor}`)
                        : [],
                    lineas: this.tienePreferenciasRazaVisibles
                        ? []
                        : ['Sin preferencias de alineamiento aplicables.'],
                },
                {
                    titulo: feedback.length > 0 ? 'Estado actual' : '',
                    items: feedback,
                    lineas: feedback.length > 0
                        ? []
                        : ['El alineamiento actual no entra en conflicto con las preferencias raciales visibles.'],
                },
            ]
        );
    }

    abrirInfoEdadRacial(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();

        this.abrirModalInformacionBasicos(
            'Rangos de edad',
            'schedule',
            [
                {
                    titulo: 'Edades de la raza',
                    items: this.edadRangosItems,
                },
                {
                    titulo: 'Etapa actual',
                    lineas: [this.etapaEdadActual, this.edadMensajeContextual],
                },
            ]
        );
    }

    onCerrarModalInformacionBasicos(): void {
        this.modalInformacionBasicosAbierto = false;
        this.informacionBasicosModalTitulo = '';
        this.informacionBasicosModalIcono = 'info';
        this.informacionBasicosModalSecciones = [];
    }

    abrirInfoRecomendacionesClase(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        if (!this.mostrarInfoRecomendacionesClase)
            return;

        const recomendacion = this.Personaje?.Auto_reparto?.recomendacion;
        if (!recomendacion || recomendacion.clases.length < 2)
            return;

        Swal.fire({
            icon: 'info',
            title: 'Recomendaciones',
            width: 560,
            html: `
                <p style="text-align:left; margin-bottom:10px;">
                    Pues yo de ti, elegiría esto…
                </p>
                <p style="text-align:left; margin-bottom:8px;">
                    <strong>${recomendacion.clases[0]}</strong> o <strong>${recomendacion.clases[1]}</strong>
                </p>
                <p style="text-align:left; margin:0;">
                    ${recomendacion.explicacion}
                </p>
            `,
            confirmButtonText: 'Entendido',
        });
    }

    alternarHomebrewIdiomas(): void {
        if (this.homebrewForzado)
            return;
        this.incluirHomebrewIdiomas = !this.incluirHomebrewIdiomas;
    }

    isVentajaSeleccionada(idVentaja: number): boolean {
        return this.flujoVentajas.seleccionVentajas.some(v => v.id === idVentaja);
    }

    isDesventajaSeleccionada(idDesventaja: number): boolean {
        return this.flujoVentajas.seleccionDesventajas.some(v => v.id === idDesventaja);
    }

    tieneIdiomaPendiente(ventaja: VentajaDetalle): boolean {
        if (!ventaja.Idioma_extra)
            return false;
        const seleccion = this.flujoVentajas.seleccionVentajas.find(v => v.id === ventaja.Id);
        return !!seleccion && !seleccion.idioma;
    }

    /** Elegir la primera ventaja o desventaja vuelve homebrew la ficha: se confirma antes (quitarla, no). */
    toggleVentajaSeleccion(ventaja: VentajaDetalle): Promise<boolean> {
        if (this.isVentajaSeleccionada(ventaja.Id)) {
            this.aplicarToggleVentaja(ventaja);
            return Promise.resolve(true);
        }
        return this.confirmarSiVuelveHomebrew(`Elegir ${ventaja.Nombre}`, [MOTIVO_VENTAJAS_HOMEBREW], () => this.aplicarToggleVentaja(ventaja));
    }

    private aplicarToggleVentaja(ventaja: VentajaDetalle): void {
        const resultado = this.nuevoPSvc.toggleVentaja(ventaja.Id);
        if (!resultado.toggled) {
            if (resultado.reason === 'max_reached') {
                Swal.fire({
                    icon: 'warning',
                    title: 'Límite de ventajas alcanzado',
                    text: 'Solo puedes seleccionar hasta 3 ventajas.',
                    showConfirmButton: true,
                });
            }
            return;
        }

        if (resultado.selected && resultado.requiresIdiomaSelection) {
            this.abrirSelectorIdiomaParaVentaja(ventaja.Id);
        }

        this.recalcularOficialidad();
        this.recalcularClasesVisibles();
    }

    toggleDesventajaSeleccion(desventaja: VentajaDetalle): Promise<boolean> {
        const aplicar = () => {
            this.nuevoPSvc.toggleDesventaja(desventaja.Id);
            this.recalcularOficialidad();
            this.recalcularClasesVisibles();
        };
        if (this.isDesventajaSeleccionada(desventaja.Id)) {
            aplicar();
            return Promise.resolve(true);
        }
        return this.confirmarSiVuelveHomebrew(`Elegir ${desventaja.Nombre}`, [MOTIVO_VENTAJAS_HOMEBREW], aplicar);
    }

    onCerrarModalIdioma(): void {
        if (this.contextoSelectorIdioma === 'idiomasIniciales' && this.idiomasPendientesSelector > 0)
            return;

        const pendiente = this.ventajaPendienteIdiomaId;
        const eraContextoVentaja = this.contextoSelectorIdioma === 'ventaja';
        this.cerrarSelectorIdiomaContexto('cancelado');

        if (!eraContextoVentaja || pendiente === null)
            return;

        const seleccion = this.flujoVentajas.seleccionVentajas.find(v => v.id === pendiente);
        if (seleccion && !seleccion.idioma) {
            this.nuevoPSvc.quitarSeleccionVentaja(pendiente);
            this.recalcularOficialidad();
            this.recalcularClasesVisibles();
        }
    }

    /** Antes de cerrar el selector: un idioma homebrew en una ficha oficial se confirma. */
    onConfirmarIdiomaVentaja(idiomasSeleccionados: IdiomaDetalle[]): Promise<boolean> {
        const idiomas = (idiomasSeleccionados ?? [])
            .filter((idioma) => !!idioma)
            .map((idioma) => ({ ...idioma }));
        if (idiomas.length < 1)
            return Promise.resolve(false);
        const titulo = idiomas.length > 1 ? 'Elegir idiomas homebrew' : `Elegir ${idiomas[0].Nombre}`;
        return this.confirmarSiVuelveHomebrew(titulo, idiomas.map((idioma) => motivoHomebrew('idioma', idioma)), () => this.aplicarIdiomasElegidos(idiomas));
    }

    private aplicarIdiomasElegidos(idiomas: IdiomaDetalle[]): void {

        if (this.contextoSelectorIdioma === 'idiomasIniciales') {
            const agregados = idiomas
                .map((idioma) => this.agregarIdiomaInicialTemporal(idioma))
                .filter((ok) => ok).length;

            if (agregados < 1) {
                Swal.fire({
                    icon: 'warning',
                    title: 'No se pudo asignar el idioma',
                    text: 'Los idiomas seleccionados ya estaban asignados o no son válidos para esta selección.',
                    showConfirmButton: true,
                });
                return;
            }

            this.selectorIdiomaCantidadSeleccionada = this.idiomasTemporalesSeleccionados.length;
            if (this.idiomasPendientesSelector < 1) {
                this.cerrarSelectorIdiomaContexto('completado');
            }
            return;
        }

        const pendiente = this.ventajaPendienteIdiomaId;
        if (pendiente === null)
            return;

        const idioma = idiomas[0];
        const asignado = this.nuevoPSvc.seleccionarIdiomaParaVentaja(pendiente, idioma);
        if (!asignado) {
            Swal.fire({
                icon: 'warning',
                title: 'No se pudo asignar el idioma',
                text: 'Ese idioma ya está seleccionado o no es válido para esta ventaja.',
                showConfirmButton: true,
            });
            return;
        }

        this.cerrarSelectorIdiomaContexto('completado');
        this.recalcularOficialidad();
        this.recalcularClasesVisibles();
    }

    onCambioHomebrewModalIdiomas(value: boolean): void {
        if (this.homebrewForzado)
            return;
        this.incluirHomebrewIdiomas = value;
    }

    /**
     * Pide los idiomas adicionales del primer nivel, si quedan (con el primer nivel de clase o, sin clases, al terminar), y
     * los da por elegidos para no volver a pedirlos. `false` si no se completó la elección.
     */
    private async pedirIdiomasIniciales(pendientes: { cantidad: number; }): Promise<boolean> {
        if (pendientes.cantidad < 1)
            return true;
        if (!await this.abrirSelectorIdiomasIniciales(pendientes.cantidad))
            return false;
        this.nuevoPSvc.marcarIdiomasInicialesConcedidos(this.idiomasTemporalesSeleccionados);
        this.Personaje = this.nuevoPSvc.PersonajeCreacion;
        return true;
    }

    abrirSelectorIdiomasIniciales(cantidad: number): Promise<boolean> {
        const objetivo = Math.max(0, Math.trunc(Number(cantidad) || 0));
        if (objetivo < 1) {
            this.cerrarSelectorIdiomaContexto('completado');
            return Promise.resolve(true);
        }

        this.limpiarFocoActivoAntesDeModal();
        this.contextoSelectorIdioma = 'idiomasIniciales';
        this.catalogoIdiomasAdicionales = this.nuevoPSvc.filtrarIdiomasAdicionalesPermitidos(this.catalogoIdiomasCompleto);
        this.selectorIdiomaTitulo = 'Seleccionar idiomas iniciales';
        this.selectorIdiomaCantidadObjetivo = objetivo;
        this.selectorIdiomaCantidadSeleccionada = 0;
        this.selectorIdiomaBloquearCierre = true;
        this.idiomasTemporalesSeleccionados = [];
        this.prepararIdiomasDelSelector();
        this.modalSelectorIdiomaAbierto = true;
        return new Promise<boolean>((resolve) => {
            this.resolverSelectorIdioma = resolve;
        });
    }

    private abrirSelectorAumentosCaracteristica(): Promise<boolean> {
        const pendientes = this.nuevoPSvc.getAumentosCaracteristicaPendientes();
        if (pendientes.length < 1) {
            this.cerrarSelectorAumentosContexto('completado');
            return Promise.resolve(true);
        }

        this.selectorAumentosPendientes = pendientes;
        this.selectorAumentosCaracteristicasActuales = this.construirSnapshotCaracteristicasAumentos();
        this.selectorAumentosCaracteristicasPerdidas = caracteristicasPerdidasDe(this.Personaje);
        this.selectorAumentosTopes = this.nuevoPSvc.getTopesCaracteristicas();
        this.modalSelectorAumentosAbierto = true;

        return new Promise<boolean>((resolve) => {
            this.resolverSelectorAumentos = resolve;
        });
    }

    private abrirSelectorIdiomaParaVentaja(idVentaja: number): void {
        this.limpiarFocoActivoAntesDeModal();
        this.contextoSelectorIdioma = 'ventaja';
        this.resolverSelectorIdioma = null;
        this.ventajaPendienteIdiomaId = idVentaja;
        this.selectorIdiomaTitulo = 'Seleccionar idioma de ventaja';
        this.selectorIdiomaCantidadObjetivo = 1;
        this.selectorIdiomaCantidadSeleccionada = 0;
        this.selectorIdiomaBloquearCierre = false;
        this.prepararIdiomasDelSelector();
        this.modalSelectorIdiomaAbierto = true;
    }

    private cerrarSelectorIdiomaContexto(resultado: 'completado' | 'cancelado' = 'cancelado'): void {
        this.modalSelectorIdiomaAbierto = false;
        this.ventajaPendienteIdiomaId = null;
        this.contextoSelectorIdioma = null;
        this.catalogoIdiomasAdicionales = null;
        this.selectorIdiomaTitulo = 'Seleccionar idioma extra';
        this.selectorIdiomaCantidadObjetivo = 0;
        this.selectorIdiomaCantidadSeleccionada = 0;
        this.selectorIdiomaBloquearCierre = false;
        const resolver = this.resolverSelectorIdioma;
        this.resolverSelectorIdioma = null;
        if (resolver)
            resolver(resultado === 'completado');
    }

    private cerrarSelectorAumentosContexto(resultado: 'completado' | 'cancelado' = 'cancelado'): void {
        this.modalSelectorAumentosAbierto = false;
        this.selectorAumentosPendientes = [];
        this.selectorAumentosTitulo = 'Seleccionar aumentos de caracteristica';
        this.selectorAumentosCaracteristicasActuales = {
            Fuerza: 0,
            Destreza: 0,
            Constitucion: 0,
            Inteligencia: 0,
            Sabiduria: 0,
            Carisma: 0,
        };
        this.selectorAumentosCaracteristicasPerdidas = {};
        this.selectorAumentosTopes = {};
        const resolver = this.resolverSelectorAumentos;
        this.resolverSelectorAumentos = null;
        if (resolver)
            resolver(resultado === 'completado');
    }

    private construirSnapshotCaracteristicasAumentos(): Record<CaracteristicaAumentoKey, number> {
        return this.nuevoPSvc.caracteristicasActuales();
    }

    private agregarIdiomaInicialTemporal(idioma: IdiomaDetalle): boolean {
        const nombre = `${idioma?.Nombre ?? ''}`.trim();
        if (nombre.length < 1 || !!idioma.Secreto)
            return false;

        const yaExiste = this.idiomasSeleccionadosParaSelector
            .some((n) => normalizarTexto(n) === normalizarTexto(nombre));
        if (yaExiste)
            return false;

        this.idiomasTemporalesSeleccionados.push({ ...idioma });
        this.Personaje.Idiomas = [
            ...this.Personaje.Idiomas,
            {
                Nombre: nombre,
                Descripcion: `${idioma.Descripcion ?? ''}`,
                Secreto: !!idioma.Secreto,
                Oficial: !!idioma.Oficial,
                Origen: ORIGEN_IDIOMAS_INICIALES,
            },
        ];
        this.recalcularClasesVisibles();
        return true;
    }

    getMateriaVentaja(item: VentajaDetalle): string {
        const caracteristicas: string[] = [];
        if (item.Fuerza)
            caracteristicas.push('Fuerza');
        if (item.Destreza)
            caracteristicas.push('Destreza');
        if (item.Constitucion)
            caracteristicas.push('Constitucion');
        if (item.Inteligencia)
            caracteristicas.push('Inteligencia');
        if (item.Sabiduria)
            caracteristicas.push('Sabiduria');
        if (item.Carisma)
            caracteristicas.push('Carisma');
        if (caracteristicas.length > 0)
            return caracteristicas.join(', ');

        const salvaciones: string[] = [];
        if (item.Fortaleza)
            salvaciones.push('Fortaleza');
        if (item.Reflejos)
            salvaciones.push('Reflejos');
        if (item.Voluntad)
            salvaciones.push('Voluntad');
        if (salvaciones.length > 0)
            return salvaciones.join(', ');

        if (item.Iniciativa)
            return 'Iniciativa';
        if ((item.Habilidad?.Nombre ?? '').trim().length > 0)
            return item.Habilidad.Nombre;
        if ((item.Idioma?.Nombre ?? '').trim().length > 0)
            return item.Idioma.Nombre;
        if ((item.Rasgo?.Nombre ?? '').trim().length > 0)
            return item.Rasgo.Nombre;
        if (item.Duplica_oro || item.Aumenta_oro)
            return 'Oro inicial';
        return '-';
    }

    getMejoraTexto(item: VentajaDetalle): string {
        const valor = Number(item.Mejora ?? 0);
        if (!Number.isFinite(valor) || valor === 0)
            return '-';
        return valor > 0 ? `+${valor}` : `${valor}`;
    }

    getMateriaVisible(item: VentajaDetalle): string {
        const materia = `${this.getMateriaVentaja(item) ?? ''}`.trim();
        return esTextoExtraPorElegir(materia) ? '' : materia;
    }

    getMejoraVisible(item: VentajaDetalle): string {
        const mejora = `${this.getMejoraTexto(item) ?? ''}`.trim();
        return mejora === '-' ? '' : mejora;
    }

    getDisipableVisible(item: VentajaDetalle): string {
        return item.Disipable ? 'Sí' : '';
    }

    private cargarRazasCatalogo(): void {
        this.razasSub?.unsubscribe();
        this.razasSub = this.razaSvc.getRazas().subscribe({
            next: (razas) => {
                this.razasCatalogo = razas ?? [];
            },
            error: () => {
                this.razasCatalogo = [];
            },
        });
    }

    private cargarPlantillas(): void {
        this.cargandoPlantillas = true;
        this.plantillasSub?.unsubscribe();
        this.plantillasSub = this.plantillaSvc.getPlantillas().subscribe({
            next: (plantillas) => {
                this.plantillasCatalogo = plantillas;
                this.nuevoPSvc.setPlantillasDisponibles(plantillas);
                this.recalcularPlantillasVisibles();
                this.cargandoPlantillas = false;
            },
            error: () => {
                this.plantillasCatalogo = [];
                this.plantillasElegibles = [];
                this.plantillasBloqueadasCampana = [];
                this.plantillasBloqueadasUnknown = [];
                this.plantillasBloqueadasFailed = [];
                this.cargandoPlantillas = false;
            },
        });
    }

    private cargarVentajasDesventajas(): void {
        this.cargandoVentajas = true;
        this.ventajasSub?.unsubscribe();
        this.desventajasSub?.unsubscribe();

        this.ventajasSub = this.ventajaSvc.getVentajas().subscribe({
            next: (ventajas) => {
                this.catalogoVentajas = ventajas;
                this.nuevoPSvc.setCatalogosVentajas(this.catalogoVentajas, this.catalogoDesventajas);
                this.cargandoVentajas = false;
            },
            error: () => {
                this.catalogoVentajas = [];
                this.nuevoPSvc.setCatalogosVentajas([], this.catalogoDesventajas);
                this.cargandoVentajas = false;
            },
        });

        this.desventajasSub = this.ventajaSvc.getDesventajas().subscribe({
            next: (desventajas) => {
                this.catalogoDesventajas = desventajas;
                this.nuevoPSvc.setCatalogosVentajas(this.catalogoVentajas, this.catalogoDesventajas);
                this.cargandoVentajas = false;
            },
            error: () => {
                this.catalogoDesventajas = [];
                this.nuevoPSvc.setCatalogosVentajas(this.catalogoVentajas, []);
                this.cargandoVentajas = false;
            },
        });
    }

    private get effectiveSelectedCampaignPolicy(): CampaignCreationPolicy | null {
        // A un PNJ no le aplica la política de creación de la campaña (contrato de los dragones jugables).
        if (!this.hasSelectedCampaignContext || this.esPnjCreacion)
            return null;
        return {
            ...POLITICA_SIN_LIMITES,
            ...(this.selectedCampaignPolicy ?? {}),
        };
    }

    private get isSelectedCampaignActiveMaster(): boolean {
        const actorUid = `${this.userSvc.CurrentUserUid ?? ''}`.trim();
        const activeMasterUid = `${this.selectedCampaignActiveMasterUid ?? ''}`.trim();
        return actorUid.length > 0 && activeMasterUid.length > 0 && actorUid === activeMasterUid;
    }

    private get hasSelectedCampaignContext(): boolean {
        return this.idCampanaElegida !== null;
    }

    /** Si se crea en una campaña: «visible» es entonces para sus jugadores (la visibilidad del final). */
    get creaEnCampana(): boolean {
        return this.hasSelectedCampaignContext;
    }

    /**
     * Si puede saltarse una regla de alineamiento, con la regla común de la corrección y la API
     * (`campanaDejaSaltarAlineamiento`): sin campaña o con un PNJ (sin política efectiva), sí; en una campaña, si lo deja.
     */
    private get canIgnoreAlignmentRestrictionsForCurrentContext(): boolean {
        return campanaDejaSaltarAlineamiento(this.effectiveSelectedCampaignPolicy);
    }

    private hasCampaignBlockersForBasicos(): boolean {
        if (!this.hasSelectedCampaignContext || !this.selectedCampaignPolicyResolved)
            return false;
        return this.getCampaignCreationValidation().blockers.length > 0;
    }

    private normalizarCampaignMaxNep(value: number | null | undefined): number | null {
        if (value === null || value === undefined || `${value}`.trim() === '')
            return null;
        const parsed = Math.trunc(Number(value));
        if (!Number.isFinite(parsed))
            return null;
        return Math.max(0, parsed);
    }

    /**
     * Las fuentes homebrew del personaje para el límite de la campaña, de la misma lista que la oficialidad y con las
     * familias y la cuenta por manual de la API (`fuentesHomebrewDeCampana`, `personaje-oficialidad.ts`).
     */
    private elementosConManual(): ElementoConManual[] {
        const linea = this.lineaDeSangre;
        return elementosConManual(this.Personaje, this.contextoOficialidad(), [
            ...this.ventajasElegidas(),
            ...(linea ? [{ Nombre: linea.Nombre, Manual: linea.Linea_de_sangre?.Manual }] : []),
        ]);
    }

    private collectCampaignHomebrewSources(): FuenteHomebrew[] {
        return fuentesHomebrewDeCampana(elementosHomebrewPersonaje(this.Personaje, this.contextoOficialidad()));
    }

    private getCampaignCreationValidation(): CampaignCreationValidationResult {
        const policy = this.effectiveSelectedCampaignPolicy;
        const nepInicial = this.normalizarCampaignMaxNep(policy?.nepInicialPersonajeNuevo);
        const nepLimit = nepInicial ?? this.normalizarCampaignMaxNep(policy?.nepMaximoPersonajeNuevo);
        // El NEP con el que terminaría como poco: antes de elegir su primera clase, ya cuenta ese nivel.
        const currentNep = Math.max(0, toInt(this.Personaje?.NEP), this.nuevoPSvc.nepMinimoAlTerminar(this.puedeTerminarSinClases));
        const tieneNep = currentNep > toInt(this.Personaje?.NEP)
            ? `este personaje tendrá NEP ${currentNep} con su primer nivel de clase`
            : `este personaje tiene NEP ${currentNep}`;
        // La regla común de los tres modos (`modoHomebrewDeCampana`), la misma que la tienda de una sesión y el editor.
        const mode = modoHomebrewDeCampana(policy);
        const maxSources = mode === 'unrestricted'
            ? null
            : maximoFuentesHomebrew(policy?.maxFuentesHomebrewGeneralesPorPersonaje);
        const sources = this.collectCampaignHomebrewSources();
        const sourceKeys = new Set(sources.map((source) => source.key));
        const sourceCount = sources.length;
        const remainingSources = mode === 'limited' && maxSources !== null
            ? Math.max(0, maxSources - sourceCount)
            : null;
        const allowsVentajasDesventajas = policy?.permitirVentajasDesventajas !== false;
        const ventajasCount = this.flujoVentajas.seleccionVentajas.length + this.flujoVentajas.seleccionDesventajas.length;
        const blocksExistingNep = !this.isSelectedCampaignActiveMaster && nepLimit !== null && currentNep > nepLimit;
        const blocksExistingHomebrew = mode === 'forbidden'
            ? sourceCount > 0
            : mode === 'limited' && maxSources !== null && sourceCount > maxSources;
        const blocksExistingVentajas = !allowsVentajasDesventajas && ventajasCount > 0;
        const blockers: string[] = [];
        const fuentesTexto = sources.map((source) => source.nombre).join(', ');

        if (blocksExistingNep) {
            blockers.push(nepInicial !== null
                ? `En esta campaña se empieza con NEP ${nepInicial} y ${tieneNep}.`
                : `La campaña limita el NEP de personajes nuevos a ${nepLimit} y ${tieneNep}.`);
        }
        // Sin niveles épicos (`permitirNivelesEpicos`), nadie pasa de NEP 20: tampoco por la raza o las plantillas.
        if (this.sinNivelesEpicosCampana && esEpico(currentNep)) {
            blockers.push(`La campaña no permite los niveles épicos (NEP ${NIVEL_MAXIMO_SIN_EPICOS} como mucho) y ${tieneNep}.`);
        }
        // Con penalización de PX por multiclase, el límite cuenta en experiencia (`limiteNepConPenalizacion`, como la API:
        // `400 nivel_maximo_por_penalizacion`). El paso de clases ya no deja llegar; esto lo cubre al terminar.
        const limitePx = nepLimit === null || this.isSelectedCampaignActiveMaster
            ? null
            : this.limiteNepCampana();
        if (limitePx && !blocksExistingNep && currentNep > limitePx.maximo) {
            blockers.push(`Con su penalización de experiencia (${limitePx.porcentaje} %), la campaña limita su NEP a ${limitePx.maximo} `
                + `y ${tieneNep}.`);
        }

        if (blocksExistingHomebrew) {
            if (mode === 'forbidden') {
                blockers.push(`La campaña no permite homebrew general y el personaje ya usa ${fuentesTexto}.`);
            } else if (maxSources !== null) {
                blockers.push(`La campaña solo permite ${maxSources} fuente(s) homebrew y el personaje ya usa ${sourceCount}: ${fuentesTexto}.`);
            }
        }

        if (blocksExistingVentajas) {
            blockers.push(`La campaña no permite ventajas y desventajas y el personaje ya tiene ${ventajasCount} selección(es) en ese sistema.`);
        }

        // Las clases de monstruo (`permitirClasesDeMonstruo`, Libris Mortis, pág. 31): a un PNJ no le aplica la política
        // (`policy` es `null`) y el máster de la campaña se salta sus reglas (`overrideReglasCampana`), como la API.
        const claseDeMonstruo = this.nuevoPSvc.claseDeMonstruoDeRaza(this.razaSeleccionada?.Id);
        if (policy?.permitirClasesDeMonstruo === false && claseDeMonstruo && !this.isSelectedCampaignActiveMaster) {
            blockers.push(`${motivoCampanaSinClasesDeMonstruo(this.razaSeleccionada?.Nombre, claseDeMonstruo.Nombre)}${this.campanaFija ? '' : ' Elige otra campaña o «Sin campaña».'}`);
        }

        const linea = this.lineaDeSangre;
        if (linea && !this.lineasDeSangrePermitidas)
            blockers.push(`La campaña no permite las líneas de sangre y el personaje tiene «${linea.Nombre}».`);
        if (this.manualesCampana && !this.isSelectedCampaignActiveMaster) {
            const fuera = deManualesNoAdmitidos(this.elementosConManual(), this.manualesCampana);
            if (fuera.length > 0)
                blockers.push(`La campaña no admite ${fuera.length === 1 ? 'este manual' : 'estos manuales'} y el personaje usa algo suyo: ${fuera.join('; ')}.`);
        }

        return {
            mode,
            nepLimit,
            currentNep,
            maxSources,
            sources,
            sourceKeys,
            sourceCount,
            remainingSources,
            allowsVentajasDesventajas,
            blocksExistingNep,
            blocksExistingHomebrew,
            blocksExistingVentajas,
            blockers,
        };
    }

    /**
     * Por qué la campaña no deja elegir un elemento homebrew: no admite homebrew o sería una fuente de más. Para una
     * lista entera, `validation` se calcula una vez fuera.
     */
    private getCampaignBlockedReasonForCandidate(
        familia: FamiliaHomebrew,
        elemento: ConOficial | null | undefined,
        validation: CampaignCreationValidationResult | null = null,
    ): string | null {
        const key = claveFuenteHomebrewDe(familia, elemento);
        if (!key)
            return null;

        const actual = validation ?? this.getCampaignCreationValidation();
        if (actual.sourceKeys.has(key))
            return null;
        if (actual.mode === 'unrestricted')
            return null;
        if (actual.mode === 'forbidden')
            return 'bloqueada por campaña: no permite homebrew';
        if (actual.maxSources !== null && actual.sourceCount >= actual.maxSources)
            return `bloqueada por campaña: límite de ${actual.maxSources} fuente(s) homebrew alcanzado`;
        return null;
    }

    private async ensureCampaignCreationRulesSatisfied(context: 'basicos' | 'finalizacion'): Promise<boolean> {
        if (!await this.ensureSelectedCampaignPolicyReady())
            return false;

        const validation = this.getCampaignCreationValidation();
        if (validation.blockers.length < 1)
            return true;

        const title = context === 'finalizacion'
            ? 'La campaña bloquea la finalización'
            : 'La campaña bloquea continuar';
        const detailHtml = validation.blockers.map((blocker) => `<li>${blocker}</li>`).join('');
        const sourcesHtml = validation.sources.length > 0
            ? `<p style="text-align:left; margin: 8px 0 6px 0;"><strong>Fuentes homebrew detectadas</strong></p><ul style="text-align:left; margin-top: 4px;">${validation.sources.map((source) => `<li>${source.nombre}</li>`).join('')}</ul>`
            : '';

        await Swal.fire({
            icon: 'warning',
            title,
            html: `<p style="text-align:left; margin: 0 0 6px 0;"><strong>Debes corregir estas incompatibilidades antes de seguir.</strong></p><ul style="text-align:left; margin-top: 4px;">${detailHtml}</ul>${sourcesHtml}`,
            confirmButtonText: 'Entendido',
        });
        return false;
    }

    /** Los manuales con su nombre: las razas y los conjuros dicen el suyo sin id. Sin ellos, eso lo comprueba la API al guardar. */
    private async leerManuales(): Promise<Manual[]> {
        try {
            return this.manualSvc ? await firstValueFrom(this.manualSvc.getManuales().pipe(take(1))) : [];
        } catch {
            return [];
        }
    }

    private syncCampaignPolicyDependentState(): void {
        const ids = this.selectedCampaignPolicyResolved ? this.effectiveSelectedCampaignPolicy?.manualesAdmitidos : null;
        this.manualesCampana = ids?.length ? new ManualesDeLaCampana(ids, this.catalogoManuales, this.isSelectedCampaignActiveMaster) : null;
        this.nuevoPSvc.ponerManualesDeLaCampana(this.manualesCampana);
        this.asegurarPasoCompatibleConCampania();
        this.recalcularPlantillasVisibles();
        this.recalcularClasesVisibles();
        this.recalcularOficialidad();
        this.sincronizarTabConPaso();
    }

    private asegurarPasoCompatibleConCampania(): void {
        if (this.flujo.pasoActual === 'ventajas' && this.campaignForbidsAdvantages) {
            this.nuevoPSvc.actualizarPasoActual('clases');
        }
    }

    private async ensureSelectedCampaignPolicyReady(): Promise<boolean> {
        if (!this.hasSelectedCampaignContext)
            return true;

        if (!this.selectedCampaignPolicyResolved && !this.selectedCampaignPolicyLoading)
            await this.syncSelectedCampaignPolicy();

        if (this.selectedCampaignPolicyLoading) {
            await Swal.fire({
                icon: 'info',
                title: 'Cargando campaña',
                text: 'Espera un momento a que se cargue la política de creación de la campaña.',
                confirmButtonText: 'Entendido',
            });
            return false;
        }

        return true;
    }

    private async syncSelectedCampaignPolicy(): Promise<void> {
        const campaignId = this.idCampanaElegida;
        this.selectedCampaignDetail = null;
        if (campaignId === null) {
            this.selectedCampaignPolicy = null;
            this.selectedCampaignActiveMasterUid = null;
            this.selectedCampaignPolicyResolved = true;
            this.nuevoPSvc.aplicarRestriccionCampanaGenerador(null);
            this.selectedCampaignPolicyLoading = false;
            this.selectedCampaignPolicyRequestKey = '';
            this.syncCampaignPolicyDependentState();
            return;
        }

        const requestKey = `${campaignId}`;
        this.selectedCampaignPolicyRequestKey = requestKey;
        this.selectedCampaignPolicyLoading = true;
        this.selectedCampaignPolicyResolved = false;
        try {
            const detail = await this.campanaSvc.getCampaignDetail(campaignId);
            if (detail?.politicaCreacion?.manualesAdmitidos?.length && this.catalogoManuales.length < 1)
                this.catalogoManuales = await this.leerManuales();
            if (this.selectedCampaignPolicyRequestKey !== requestKey)
                return;
            this.selectedCampaignDetail = detail ?? null;
            this.selectedCampaignPolicy = detail?.politicaCreacion ?? null;
            this.selectedCampaignActiveMasterUid = `${detail?.activeMasterUid ?? ''}`.trim() || null;
            this.selectedCampaignPolicyResolved = true;
            this.nuevoPSvc.aplicarRestriccionCampanaGenerador(
                this.esPnjCreacion ? null : (detail?.politicaCreacion ?? null),
                { permitirOverride: this.isSelectedCampaignActiveMaster }
            );
        } catch {
            if (this.selectedCampaignPolicyRequestKey !== requestKey)
                return;
            this.selectedCampaignPolicy = null;
            this.selectedCampaignActiveMasterUid = null;
            this.selectedCampaignPolicyResolved = true;
            this.nuevoPSvc.aplicarRestriccionCampanaGenerador(
                {
                    tiradaMinimaCaracteristica: 3,
                    maxTablasDadosCaracteristicas: 1,
                    permitirPuntuacionesFijas: false,
                }
            );
        } finally {
            if (this.selectedCampaignPolicyRequestKey === requestKey) {
                this.selectedCampaignPolicyLoading = false;
                this.syncCampaignPolicyDependentState();
            }
        }
    }

    private cargarHabilidadesBase(): void {
        this.habilidadesSub?.unsubscribe();
        this.habilidadesSub = this.habilidadSvc.getHabilidades().subscribe({
            next: (habilidades: HabilidadBasicaDetalle[]) => {
                this.nuevoPSvc.setCatalogoHabilidades(habilidades);
            },
            error: () => {
                this.nuevoPSvc.setCatalogoHabilidades([]);
            },
        });
    }

    private cargarHabilidadesCustom(): void {
        this.habilidadesCustomSub?.unsubscribe();
        this.habilidadesCustomSub = this.habilidadSvc.getHabilidadesCustom().subscribe({
            next: (habilidades: HabilidadBasicaDetalle[]) => {
                this.nuevoPSvc.setCatalogoHabilidadesCustom(habilidades);
            },
            error: () => {
                this.nuevoPSvc.setCatalogoHabilidadesCustom([]);
            },
        });
    }

    private cargarIdiomas(): void {
        this.cargandoIdiomas = true;
        this.idiomasSub?.unsubscribe();
        this.idiomasSub = this.idiomaSvc.getIdiomas().subscribe({
            next: (idiomas) => {
                this.catalogoIdiomas = idiomas;
                this.nuevoPSvc.setCatalogoIdiomas(idiomas);
                this.cargandoIdiomas = false;
            },
            error: () => {
                this.catalogoIdiomas = [];
                this.nuevoPSvc.setCatalogoIdiomas([]);
                this.cargandoIdiomas = false;
            },
        });
    }

    private cargarArmas(): void {
        this.armasSub?.unsubscribe();
        this.armasSub = this.armaSvc.getArmas().subscribe({
            next: (armas) => {
                this.catalogoArmas = armas ?? [];
                this.nuevoPSvc.setCatalogoArmasDotes(this.catalogoArmas.map((arma) => extraConTipoArma(arma)));
                this.recalcularClasesVisibles();
            },
            error: () => {
                this.catalogoArmas = [];
                this.nuevoPSvc.setCatalogoArmasDotes([]);
                this.recalcularClasesVisibles();
            },
        });
    }

    /** Las aptitudes del catálogo: las competencias que dan las que tiene (tanda 8u, E5; `setCatalogoEspeciales`). */
    private cargarEspeciales(): void {
        this.especialesSub?.unsubscribe();
        this.especialesSub = this.especialSvc.getEspeciales().subscribe({
            next: (especiales) => this.nuevoPSvc.setCatalogoEspeciales(especiales ?? []),
            error: () => this.nuevoPSvc.setCatalogoEspeciales([]),
        });
    }

    private cargarArmaduras(): void {
        this.armadurasSub?.unsubscribe();
        this.armadurasSub = this.armaduraSvc.getArmaduras().subscribe({
            next: (armaduras) => {
                this.catalogoArmaduras = armaduras ?? [];
                this.nuevoPSvc.setCatalogoArmadurasDotes(this.catalogoArmaduras.map((armadura) => extraDeArmadura(armadura)));
                this.recalcularClasesVisibles();
            },
            error: () => {
                this.catalogoArmaduras = [];
                this.nuevoPSvc.setCatalogoArmadurasDotes([]);
                this.recalcularClasesVisibles();
            },
        });
    }

    private cargarGruposArmas(): void {
        this.gruposArmasSub?.unsubscribe();
        this.gruposArmasSub = this.grupoArmaSvc.getGruposArmas().subscribe({
            next: (grupos) => {
                this.catalogoGruposArmas = grupos ?? [];
                this.nuevoPSvc.setCatalogoGruposArmasDotes(this.catalogoGruposArmas.map((grupo) => extraConTipoArma(grupo)));
                this.recalcularClasesVisibles();
            },
            error: () => {
                this.catalogoGruposArmas = [];
                this.nuevoPSvc.setCatalogoGruposArmasDotes([]);
                this.recalcularClasesVisibles();
            },
        });
    }

    private cargarGruposArmaduras(): void {
        this.gruposArmadurasSub?.unsubscribe();
        this.gruposArmadurasSub = this.grupoArmaduraSvc.getGruposArmaduras().subscribe({
            next: (grupos) => {
                this.catalogoGruposArmaduras = grupos ?? [];
                this.nuevoPSvc.setCatalogoGruposArmadurasDotes(this.catalogoGruposArmaduras.map((grupo) => extraDeDote(grupo)));
                this.recalcularClasesVisibles();
            },
            error: () => {
                this.catalogoGruposArmaduras = [];
                this.nuevoPSvc.setCatalogoGruposArmadurasDotes([]);
                this.recalcularClasesVisibles();
            },
        });
    }

    private async asegurarCatalogoConjuros(): Promise<void> {
        if (await this.leerCatalogoConjuros() || await this.leerCatalogoConjuros())
            return;
        this.catalogoConjuros = [];
        this.nuevoPSvc.setCatalogoConjuros([]);
        this.conjurosCatalogoCargado = true;
    }

    /** La lectura que esté en marcha: con la raza elegida se adelanta (`aplicarRazaConSusDominios`) y el primer nivel la espera. */
    private conjurosEnCamino: Promise<boolean> | null = null;

    private leerCatalogoConjuros(): Promise<boolean> {
        if (this.conjurosCatalogoCargado)
            return Promise.resolve(true);
        return this.conjurosEnCamino ??= this.pedirCatalogoConjuros().finally(() => this.conjurosEnCamino = null);
    }

    private async pedirCatalogoConjuros(): Promise<boolean> {
        try {
            const [conjuros, descriptores] = await Promise.all([
                firstValueFrom(this.conjuroSvc.getConjuros().pipe(take(1))),
                // Los descriptores, con las dotes que piden sus conjuros ([Incarnum]); sin ellos, no se filtra.
                this.conjuroCatalogosSvc ? firstValueFrom(this.conjuroCatalogosSvc.getDescriptores().pipe(take(1))).catch(() => []) : Promise.resolve([]),
            ]);
            this.catalogoConjuros = conjuros ?? [];
            this.nuevoPSvc.setCatalogoDescriptoresConjuros(descriptores ?? []);
            this.nuevoPSvc.setCatalogoConjuros(this.catalogoConjuros);
            this.conjurosCatalogoCargado = true;
            return true;
        } catch {
            return false;
        }
    }

    private async asegurarCatalogoEscuelas(): Promise<void> {
        if (this.escuelasCatalogoCargado)
            return;

        try {
            const escuelas = await firstValueFrom(this.escSvc.getEscuelas().pipe(take(1)));
            this.catalogoEscuelas = escuelas ?? [];
            this.nuevoPSvc.setCatalogoEscuelasDotes(this.catalogoEscuelas.map((escuela) => extraDeDote(escuela)));
        } catch {
            this.catalogoEscuelas = [];
            this.nuevoPSvc.setCatalogoEscuelasDotes([]);
        } finally {
            this.escuelasCatalogoCargado = true;
        }
    }

    private cargarDotes(): void {
        this.dotesSub?.unsubscribe();
        this.dotesSub = this.doteSvc.getDotes().subscribe({
            next: (dotes) => {
                this.catalogoDotes = dotes ?? [];
                this.nuevoPSvc.setCatalogoDotes(this.catalogoDotes);
            },
            error: () => {
                this.catalogoDotes = [];
                this.nuevoPSvc.setCatalogoDotes([]);
            },
        });
    }

    private async asegurarCatalogoDisciplinas(): Promise<void> {
        if (this.disciplinasCatalogoCargado)
            return;

        try {
            const disciplinas = await firstValueFrom(this.disSvc.getDisciplinas().pipe(take(1)));
            this.catalogoDisciplinas = disciplinas ?? [];
        } catch {
            this.catalogoDisciplinas = [];
        } finally {
            this.disciplinasCatalogoCargado = true;
        }
    }

    private cargarDominios(): void {
        this.dominiosSub?.unsubscribe();
        this.dominiosSub = this.dominioSvc.getDominios().subscribe({
            next: (dominios) => {
                this.catalogoDominios = dominios ?? [];
                this.nuevoPSvc.setCatalogoDominios(this.catalogoDominios);
            },
            error: () => {
                this.catalogoDominios = [];
                this.nuevoPSvc.setCatalogoDominios([]);
            },
        });
    }

    private cargarRegiones(): void {
        this.regionesSub?.unsubscribe();
        this.regionesSub = this.regionSvc.getRegiones().subscribe({
            next: (regiones) => {
                this.catalogoRegiones = regiones ?? [];
                this.nuevoPSvc.setCatalogoRegiones(this.catalogoRegiones);
                this.normalizarRegionSeleccionada();
            },
            error: () => {
                this.catalogoRegiones = [];
                this.nuevoPSvc.setCatalogoRegiones([]);
                this.normalizarRegionSeleccionada();
            },
        });
    }

    private cargarEnemigosPredilectos(): void {
        this.enemigosPredilectosSub?.unsubscribe();
        this.enemigosPredilectosSub = this.enemigoPredilectoSvc.getEnemigosPredilectos().subscribe({
            next: (enemigos) => {
                this.catalogoEnemigosPredilectos = enemigos ?? [];
            },
            error: () => {
                this.catalogoEnemigosPredilectos = [];
            },
        });
    }

    private cargarDeidades(): void {
        this.cargandoDeidades = true;
        this.deidadesSub?.unsubscribe();
        this.deidadesSub = this.deidadSvc.getDeidades().subscribe({
            next: (deidades) => {
                this.catalogoDeidades = deidades ?? [];
                this.nuevoPSvc.setCatalogoDeidades(this.catalogoDeidades);
                this.recalcularOficialidad();
                this.cargandoDeidades = false;
            },
            error: () => {
                this.catalogoDeidades = [];
                this.nuevoPSvc.setCatalogoDeidades([]);
                this.refreshBasicosDerivedState();
                this.cargandoDeidades = false;
            },
        });
    }

    private cargarClases(): void {
        this.cargandoClases = true;
        this.clasesSub?.unsubscribe();
        this.clasesSub = this.claseSvc.getClases().subscribe({
            next: (clases) => {
                this.catalogoClases = clases ?? [];
                this.nuevoPSvc.setCatalogoClases(this.catalogoClases);
                this.recalcularClasesVisibles();
                this.cargandoClases = false;
            },
            error: () => {
                this.catalogoClases = [];
                this.nuevoPSvc.setCatalogoClases([]);
                this.recalcularClasesVisibles();
                this.cargandoClases = false;
            },
        });
    }

    private cargarAlineamientosBasicos(): void {
        this.alineamientosBasicosSub?.unsubscribe();
        this.alineamientosBasicosSub = this.alineamientoSvc.getAlineamientosBasicosCatalogo().subscribe({
            next: (alineamientos) => {
                this.catalogoAlineamientosBasicos = alineamientos ?? [];
                this.normalizarAlineamientoSeleccionado();
                this.recalcularOficialidad();
            },
            error: () => {
                this.catalogoAlineamientosBasicos = [];
                this.normalizarAlineamientoSeleccionado();
                this.refreshBasicosDerivedState();
            },
        });
    }

    /**
     * Los catálogos de las cifras de la creación: la tabla de carga y los tamaños con sus multiplicadores (la carga), los
     * subtipos con su ajuste de nivel (el NEP), los tipos de dado (la escalera de dados de las plantillas) y las
     * progresiones de ataque base y salvaciones (las de los DG de una plantilla).
     */
    private cargarCatalogosCifras(): void {
        this.catalogosCifrasSubs.forEach((sub) => sub.unsubscribe());
        this.catalogosCifrasSubs = [];
        const escuchar = <T>(origen: Observable<T[]> | undefined, aplicar: (items: T[]) => void) => {
            if (origen)
                this.catalogosCifrasSubs.push(origen.subscribe({ next: (items) => aplicar(items ?? []), error: () => aplicar([]) }));
        };
        escuchar(this.tamanoSvc?.getCapacidadesCarga(), (filas) => this.nuevoPSvc.setTablaCarga(filas));
        escuchar(this.tamanoSvc?.getTamanos(), (tamanos) => this.nuevoPSvc.setCatalogoTamanos(tamanos));
        escuchar(this.subtipoSvc?.getSubtipos(), (subtipos) => this.nuevoPSvc.setCatalogoSubtipos(subtipos));
        escuchar(this.razaCatalogosSvc?.getTiposDado(), (tipos) => this.nuevoPSvc.setCatalogoTiposDado(tipos));
        // La tabla del compañero animal y sus aptitudes por nivel: las que pone al día al subir de nivel.
        const progresion = this.monstruoSvc?.getCompanerosProgresion?.();
        if (progresion)
            this.catalogosCifrasSubs.push(progresion.subscribe({ next: (valor) => this.nuevoPSvc.setProgresionCompanero(valor), error: () => undefined }));
        // Y las del familiar, que además dan sus cifras al guardar (la armadura natural, la Inteligencia y la RC de su nivel).
        const progresionFamiliar = this.monstruoSvc?.getFamiliaresProgresion?.();
        if (progresionFamiliar)
            this.catalogosCifrasSubs.push(progresionFamiliar.subscribe({ next: (valor) => this.nuevoPSvc.setProgresionFamiliar(valor), error: () => undefined }));
        // Los trucos de Trato con animales: los adicionales del compañero (contrato: «Los trucos del compañero»).
        escuchar(this.trucoSvc?.getTrucos(), (trucos) => this.nuevoPSvc.setCatalogoTrucos(trucos));
    }

    private cargarTiposCriatura(): void {
        this.tiposCriaturaSub?.unsubscribe();
        this.tiposCriaturaSub = this.tipoCriaturaSvc.getTiposCriatura().subscribe({
            next: (tipos: TipoCriatura[]) => {
                this.nuevoPSvc.setCatalogoTiposCriatura(tipos ?? []);
            },
            error: () => {
                this.nuevoPSvc.setCatalogoTiposCriatura([]);
            },
        });
    }

    /** Algo de lo que depende la lista de clases ha cambiado: se rehace la próxima vez que se lea. */
    private recalcularClasesVisibles(): void {
        this.clasesPorRecalcular = true;
    }

    private clasesVisibles(): ClaseListadoItem[] {
        const texto = normalizarTexto(this.filtroClasesTexto);
        const manual = this.filtroClasesManual;
        const evaluadas: ClaseListadoItem[] = [];
        const primeraClase = !this.nuevoPSvc.clasePrimerNivel();
        // La clase que obliga la raza (la de una clase de monstruo, o una progresión obligatoria sin terminar) es la única
        // que se puede tomar: se ofrece siempre, aunque los filtros de la lista (homebrew, manual, texto, tipo de
        // lanzador, rol o prestigio) la ocultaran.
        const idObligada = toInt(this.nuevoPSvc.claseObligadaActual()?.clase?.Id);
        // El límite de NEP de la campaña cuenta en experiencia (`limiteNepConPenalizacion`): un nivel que, con la
        // penalización de PX que tendría, pasa del NEP máximo no se puede elegir (la API lo rechazaría al guardar).
        const nepLimite = this.nepLimiteCampanaClases;
        const inicial = this.topeNepCampana?.inicial;
        const sinEpicos = this.sinNivelesEpicosCampana;
        const nepTras = nepLimite === null && !sinEpicos ? 0 : this.nuevoPSvc.nepConUnNivelMas();
        const porcentajeActual = nepLimite === null ? 0 : this.nuevoPSvc.penalizacionExperiencia().porcentaje;
        const linea = this.lineaDeSangre;

        this.catalogoClases.forEach((clase) => {
            const nombre = `${clase?.Nombre ?? ''}`.trim();
            const descripcion = `${clase?.Descripcion ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const claseId = Number(clase?.Id ?? 0);
            if (!Number.isFinite(claseId) || claseId <= 0)
                return;

            // La clase de una línea de sangre, solo a quien la tiene; la suya, con cualquier filtro.
            const suLinea = esLaClaseDeLaLinea(clase, linea);
            if (esClaseDeLinea(clase) && !suLinea)
                return;
            if (claseId !== idObligada && !suLinea && this.manualesCampana?.ofrece(clase) === false)
                return;
            if (claseId !== idObligada && !suLinea && !this.cumpleFiltrosListadoClase(clase, nombre, descripcion, texto, manual))
                return;

            const evaluacion = this.nuevoPSvc.evaluarClaseParaSeleccion(clase);
            const bloqueoSoloAlineamiento = this.nuevoPSvc.esBloqueoSoloPorAlineamiento(evaluacion);
            const elegiblePorReglasBase = evaluacion.estado === 'eligible' || bloqueoSoloAlineamiento;
            const penalizacion = this.nuevoPSvc.penalizacionExperiencia(clase);
            const limiteNep = limiteNepConPenalizacion(nepLimite, penalizacion, inicial);
            const campaignBlockedReason = this.getCampaignBlockedReasonForCandidate('clase', clase)
                ?? (elegiblePorReglasBase ? motivoNepDeLaCampana(sinEpicos, limiteNep, nepTras) : null);
            if (!elegiblePorReglasBase && !campaignBlockedReason)
                return;
            const puedeAplicarse = elegiblePorReglasBase && !campaignBlockedReason;

            const nivelActual = this.getNivelActualClasePorNombre(clase.Nombre);
            const siguienteNivel = nivelActual + 1;
            const beneficios = this.getBeneficiosSiguienteNivelClase(clase, siguienteNivel);
            // Solo para el primer nivel del personaje: su edad tiene que llegar a la edad inicial de la clase (tabla 6-4).
            const motivoEdad = primeraClase ? motivoEdadInicial(this.Personaje?.Edad, this.razaSeleccionada, clase?.Grupo_edad_inicial, nombre) : '';
            evaluadas.push({
                clase,
                evaluacion,
                siguienteNivel,
                salvacionesDelta: this.getSalvacionesDeltaSiguienteNivelClase(clase, nivelActual, siguienteNivel),
                elegida: nivelActual > 0,
                puedeAplicarse,
                bloqueoSoloAlineamiento,
                beneficios,
                beneficiosRender: this.construirRenderBeneficiosClase(beneficios),
                roles: this.getRolesClase(clase),
                compatAlineamiento: this.evaluarCompatibilidadAlineamientoClase(clase),
                esHomebrew: clase?.Oficial === false,
                campaignBlockedReason,
                penalizacionPx: {
                    etiqueta: etiquetaPenalizacionExperiencia(penalizacion),
                    texto: textoPenalizacionExperiencia(penalizacion),
                },
                limiteNep: avisoPenalizacionConLimite(limiteNep, porcentajeActual),
                edadInicial: {
                    etiqueta: motivoEdad ? 'Edad: homebrew' : '',
                    texto: motivoEdad ? `${motivoEdad} Cogerla vuelve homebrew el personaje.` : '',
                },
            });
        });

        evaluadas.sort((a, b) => {
            const bloqueA = this.getBloqueOrdenClase(a);
            const bloqueB = this.getBloqueOrdenClase(b);
            if (bloqueA !== bloqueB)
                return bloqueA - bloqueB;
            if (b.siguienteNivel !== a.siguienteNivel)
                return b.siguienteNivel - a.siguienteNivel;
            return compararTexto(a.clase.Nombre, b.clase.Nombre);
        });

        return evaluadas;
    }

    /** Los filtros de la lista de clases (homebrew, manual, texto, tipo de lanzador, rol y prestigio). */
    private cumpleFiltrosListadoClase(clase: Clase, nombre: string, descripcion: string, texto: string, manual: string): boolean {
        if (!this.incluirHomebrewClasesEfectivo && clase?.Oficial === false)
            return false;
        if (manual !== 'Cualquiera' && `${clase?.Manual?.Nombre ?? ''}` !== manual)
            return false;
        if (texto.length > 0 && !normalizarTexto(nombre).includes(texto) && !normalizarTexto(descripcion).includes(texto))
            return false;
        return this.cumpleFiltroTipoLanzadorClase(clase)
            && this.cumpleFiltroRolClase(clase)
            && this.cumpleFiltroPrestigioClase(clase);
    }

    private cumpleFiltroTipoLanzadorClase(clase: Clase): boolean {
        if (this.filtroClasesTipoLanzador === 'todas')
            return true;
        if (this.filtroClasesTipoLanzador === 'no lanzador') {
            return !clase?.Conjuros?.Arcanos
                && !clase?.Conjuros?.Divinos
                && !clase?.Conjuros?.Psionicos;
        }
        if (this.filtroClasesTipoLanzador === 'arcano')
            return !!clase?.Conjuros?.Arcanos;
        if (this.filtroClasesTipoLanzador === 'divino')
            return !!clase?.Conjuros?.Divinos;
        return !!clase?.Conjuros?.Psionicos;
    }

    private cumpleFiltroRolClase(clase: Clase): boolean {
        if (this.filtroClasesRol === 'todas')
            return true;
        if (this.filtroClasesRol === 'dps')
            return !!clase?.Roles?.Dps;
        if (this.filtroClasesRol === 'tanque')
            return !!clase?.Roles?.Tanque;
        if (this.filtroClasesRol === 'support')
            return !!clase?.Roles?.Support;
        return !!clase?.Roles?.Utilidad;
    }

    private cumpleFiltroPrestigioClase(clase: Clase): boolean {
        if (this.filtroClasesPrestigio === 'todas')
            return true;
        if (this.filtroClasesPrestigio === 'prestigio')
            return !!clase?.Prestigio;
        return !clase?.Prestigio;
    }

    private getNivelActualClasePorNombre(nombreClase: string): number {
        const nombreNorm = normalizarTexto(nombreClase);
        if (nombreNorm.length < 1)
            return 0;
        const encontrada = (this.Personaje?.desgloseClases ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        return Number(encontrada?.Nivel ?? 0) || 0;
    }

    private getBloqueOrdenClase(item: ClaseListadoItem): number {
        if (item.elegida)
            return 0;
        return 1;
    }

    private getRolesClase(clase: Clase): ClaseRolChip[] {
        const roles: ClaseRolChip[] = [];
        if (clase?.Roles?.Dps)
            roles.push('DPS');
        if (clase?.Roles?.Tanque)
            roles.push('Tanque');
        if (clase?.Roles?.Support)
            roles.push('Support');
        if (clase?.Roles?.Utilidad)
            roles.push('Utilidad');
        return roles;
    }

    getTextoSalvacionesDeltaClase(item: ClaseListadoItem): string {
        return `Fort ${this.formatSignedDeltaClase(item.salvacionesDelta.fortaleza)} | `
            + `Ref ${this.formatSignedDeltaClase(item.salvacionesDelta.reflejos)} | `
            + `Vol ${this.formatSignedDeltaClase(item.salvacionesDelta.voluntad)}`;
    }

    getClaseNivelChipCss(item: ClaseListadoItem): string {
        return Number(item?.siguienteNivel ?? 0) > 1 ? 'good' : '';
    }

    getClaseSalvacionChipCss(value: number): string {
        return Number(value ?? 0) > 0 ? 'good' : '';
    }

    formatSignedDeltaClase(value: number): string {
        return value >= 0 ? `+${value}` : `${value}`;
    }

    private getSalvacionesDeltaSiguienteNivelClase(clase: Clase, nivelActual: number, siguienteNivel: number): ClaseSalvacionesDeltaItem {
        const detalleSiguiente = this.getDetalleNivelClase(clase, siguienteNivel);
        if (!detalleSiguiente) {
            return {
                fortaleza: 0,
                reflejos: 0,
                voluntad: 0,
            };
        }

        const detalleAnterior = nivelActual > 0
            ? this.getDetalleNivelClase(clase, nivelActual)
            : null;
        const fortaleza = (primerEntero(detalleSiguiente.Salvaciones?.Fortaleza) ?? 0)
            - (primerEntero(detalleAnterior?.Salvaciones?.Fortaleza) ?? 0);
        const reflejos = (primerEntero(detalleSiguiente.Salvaciones?.Reflejos) ?? 0)
            - (primerEntero(detalleAnterior?.Salvaciones?.Reflejos) ?? 0);
        const voluntad = (primerEntero(detalleSiguiente.Salvaciones?.Voluntad) ?? 0)
            - (primerEntero(detalleAnterior?.Salvaciones?.Voluntad) ?? 0);

        return {
            fortaleza,
            reflejos,
            voluntad,
        };
    }

    private getDetalleNivelClase(
        clase: Clase,
        nivel: number
    ): { Dotes: ClaseDoteNivel[]; Especiales: ClaseEspecialNivel[]; Salvaciones: { Fortaleza: string; Reflejos: string; Voluntad: string; }; } | null {
        const detalle = (clase?.Desglose_niveles ?? []).find((item) => Number(item?.Nivel ?? 0) === Number(nivel));
        if (!detalle)
            return null;
        return {
            Dotes: detalle.Dotes ?? [],
            Especiales: detalle.Especiales ?? [],
            Salvaciones: {
                Fortaleza: `${detalle?.Salvaciones?.Fortaleza ?? ''}`,
                Reflejos: `${detalle?.Salvaciones?.Reflejos ?? ''}`,
                Voluntad: `${detalle?.Salvaciones?.Voluntad ?? ''}`,
            },
        };
    }

    private getBeneficiosSiguienteNivelClase(clase: Clase, siguienteNivel: number): ClaseBeneficioNivelItem[] {
        const detalle = this.getDetalleNivelClase(clase, siguienteNivel);
        if (!detalle)
            return [];

        const beneficios: ClaseBeneficioNivelItem[] = [];
        (detalle.Dotes ?? []).forEach((doteNivel) => {
            const nombre = `${doteNivel?.Dote?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const extraRaw = `${doteNivel?.Extra ?? ''}`;
            if (this.esExtraCeroBeneficio(extraRaw))
                return;
            const idExtra = Number(doteNivel?.Id_extra ?? 0);
            beneficios.push({
                tipo: 'dote',
                nombre,
                extra: this.resolverExtraBeneficioClase(extraRaw, idExtra, doteNivel?.Dote ?? null, null),
                opcional: Number(doteNivel?.Opcional ?? 0),
                idExtra,
                idDote: Number(doteNivel?.Dote?.Id ?? 0),
                nombreEspecial: '',
                rawDote: doteNivel?.Dote ?? null,
            });
        });
        (detalle.Especiales ?? []).forEach((especialNivel) => {
            const nombreEspecial = this.resolverNombreEspecial(especialNivel?.Especial);
            if (nombreEspecial.length < 1)
                return;
            const extraRaw = `${especialNivel?.Extra ?? ''}`;
            if (this.esExtraCeroBeneficio(extraRaw))
                return;
            const idExtra = Number(especialNivel?.Id_extra ?? 0);
            beneficios.push({
                tipo: 'especial',
                nombre: nombreEspecial,
                extra: this.resolverExtraBeneficioClase(extraRaw, idExtra, null, especialNivel?.Especial ?? null),
                opcional: Number(especialNivel?.Opcional ?? 0),
                idExtra,
                idDote: 0,
                nombreEspecial,
                rawDote: null,
            });
        });

        beneficios.sort((a, b) => {
            if (a.tipo !== b.tipo)
                return a.tipo === 'especial' ? -1 : 1;
            if (a.opcional !== b.opcional)
                return a.opcional - b.opcional;
            return compararTexto(a.nombre, b.nombre);
        });
        return beneficios;
    }

    private construirRenderBeneficiosClase(beneficios: ClaseBeneficioNivelItem[]): ClaseBeneficioRenderItem[] {
        if (beneficios.length < 1)
            return [];

        const opcionesPorGrupo = new Map<number, ClaseBeneficioNivelItem[]>();
        beneficios.forEach((beneficio) => {
            const grupo = Number(beneficio?.opcional ?? 0);
            if (!Number.isFinite(grupo) || grupo <= 0)
                return;
            const opciones = opcionesPorGrupo.get(grupo) ?? [];
            opciones.push(beneficio);
            opcionesPorGrupo.set(grupo, opciones);
        });

        const render: ClaseBeneficioRenderItem[] = [];
        const gruposEmitidos = new Set<number>();
        beneficios.forEach((beneficio) => {
            const grupo = Number(beneficio?.opcional ?? 0);
            if (!Number.isFinite(grupo) || grupo <= 0) {
                render.push({
                    tipoRender: 'simple',
                    beneficio,
                });
                return;
            }

            if (gruposEmitidos.has(grupo))
                return;
            gruposEmitidos.add(grupo);

            const opciones = opcionesPorGrupo.get(grupo) ?? [];
            if (opciones.length > 1) {
                render.push({
                    tipoRender: 'grupo_opcional',
                    grupo,
                    opciones,
                });
                return;
            }

            const unica = opciones[0] ?? beneficio;
            render.push({
                tipoRender: 'simple',
                beneficio: unica,
            });
        });

        return render;
    }

    private resolverNombreEspecial(rawEspecial: any): string {
        const nombre = `${rawEspecial?.Nombre ?? rawEspecial?.nombre ?? rawEspecial?.Especial ?? rawEspecial?.especial ?? ''}`.trim();
        return nombre;
    }

    private esExtraCeroBeneficio(extraRaw: string): boolean {
        const compactado = `${extraRaw ?? ''}`.replace(/\s+/g, '').trim();
        return compactado === '+0' || compactado === '0';
    }

    /** El extra de una dote o un especial de un nivel de clase. Sin extra, la API da `null` (antes, «No aplica»). */
    private normalizarExtraBeneficio(extraRaw: string): string {
        return `${extraRaw ?? ''}`.trim();
    }

    private resolverExtraBeneficioClase(extraRaw: string, idExtra: number, rawDote: Dote | null, rawEspecial: any): string {
        const extraNormalizado = this.normalizarExtraBeneficio(extraRaw);
        if (this.esExtraBeneficioConValor(extraNormalizado))
            return extraNormalizado;

        const id = Number.isFinite(Number(idExtra)) ? Number(idExtra) : 0;
        if (id <= 0)
            return extraNormalizado;

        const extraDesdeDote = this.resolverExtraDesdeDote(rawDote, id);
        if (this.esExtraBeneficioConValor(extraDesdeDote))
            return extraDesdeDote;

        const extraDesdeEspecial = this.resolverExtraDesdeEspecial(rawEspecial, id);
        if (this.esExtraBeneficioConValor(extraDesdeEspecial))
            return extraDesdeEspecial;

        const extraDesdeCatalogoFuente = this.resolverExtraDesdeCatalogoPorFuente(rawDote, id);
        if (this.esExtraBeneficioConValor(extraDesdeCatalogoFuente))
            return extraDesdeCatalogoFuente;

        const extraUnico = this.resolverExtraUnicoEnCatalogos(id);
        if (this.esExtraBeneficioConValor(extraUnico))
            return extraUnico;

        return extraNormalizado;
    }

    private resolverExtraDesdeDote(rawDote: Dote | null, idExtra: number): string {
        if (!rawDote)
            return '';

        const disponibles = rawDote.Extras_disponibles;
        const fuentes = [
            ...(disponibles?.Armas ?? []),
            ...(disponibles?.Armaduras ?? []),
            ...(disponibles?.Escuelas ?? []),
            ...(disponibles?.Habilidades ?? []),
        ];
        const encontrado = fuentes.find((item) => Number(item?.Id ?? 0) === idExtra);
        return `${encontrado?.Nombre ?? ''}`.trim();
    }

    private resolverExtraDesdeEspecial(rawEspecial: any, idExtra: number): string {
        if (!rawEspecial || typeof rawEspecial !== 'object')
            return '';

        const extrasRaw = Array.isArray(rawEspecial?.Extras)
            ? rawEspecial.Extras
            : (rawEspecial?.Extras && typeof rawEspecial.Extras === 'object')
                ? Object.values(rawEspecial.Extras)
                : [];

        const encontrado = extrasRaw.find((item: any) => {
            const id = Number(item?.Id_extra ?? item?.Id ?? item?.id_extra ?? item?.id ?? 0);
            return id === idExtra;
        });
        return `${encontrado?.Extra ?? encontrado?.Nombre ?? ''}`.trim();
    }

    private resolverExtraDesdeCatalogoPorFuente(rawDote: Dote | null, idExtra: number): string {
        if (!rawDote)
            return '';

        const candidatos: string[] = [];
        const pushUnico = (valor: string) => {
            const limpio = `${valor ?? ''}`.trim();
            if (limpio.length < 1)
                return;
            if (!candidatos.includes(limpio))
                candidatos.push(limpio);
        };

        const extraEnArmas = (rawDote.Extras_disponibles?.Armas ?? []).some((item) => Number(item?.Id ?? 0) === idExtra);
        const extraEnArmaduras = (rawDote.Extras_disponibles?.Armaduras ?? []).some((item) => Number(item?.Id ?? 0) === idExtra);
        const extraEnEscuelas = (rawDote.Extras_disponibles?.Escuelas ?? []).some((item) => Number(item?.Id ?? 0) === idExtra);
        const extraEnHabilidades = (rawDote.Extras_disponibles?.Habilidades ?? []).some((item) => Number(item?.Id ?? 0) === idExtra);

        if (extraEnArmas || Number(rawDote.Extras_soportados?.Extra_arma ?? 0) > 0) {
            pushUnico(this.resolverNombreCatalogoPorId(this.catalogoArmas, idExtra));
            pushUnico(this.resolverNombreCatalogoPorId(this.catalogoGruposArmas, idExtra));
        }
        if (extraEnArmaduras || doteSoportaArmaduras(rawDote) || doteSoportaEscudos(rawDote)) {
            pushUnico(this.resolverNombreCatalogoPorId(this.catalogoArmaduras, idExtra));
            pushUnico(this.resolverNombreCatalogoPorId(this.catalogoGruposArmaduras, idExtra));
        }

        if (extraEnEscuelas || extraEnHabilidades)
            return '';

        return candidatos.length === 1 ? candidatos[0] : '';
    }

    private resolverExtraUnicoEnCatalogos(idExtra: number): string {
        const coincidencias: string[] = [];
        const pushCoincidencia = (valor: string) => {
            const limpio = `${valor ?? ''}`.trim();
            if (limpio.length < 1)
                return;
            coincidencias.push(limpio);
        };

        pushCoincidencia(this.resolverNombreCatalogoPorId(this.catalogoArmas, idExtra));
        pushCoincidencia(this.resolverNombreCatalogoPorId(this.catalogoArmaduras, idExtra));
        pushCoincidencia(this.resolverNombreCatalogoPorId(this.catalogoGruposArmas, idExtra));
        pushCoincidencia(this.resolverNombreCatalogoPorId(this.catalogoGruposArmaduras, idExtra));

        return coincidencias.length === 1 ? coincidencias[0] : '';
    }

    private resolverNombreCatalogoPorId(catalogo: Array<{ Id: number; Nombre: string; }>, idExtra: number): string {
        const encontrado = catalogo.find((item) => Number(item?.Id ?? 0) === idExtra);
        return `${encontrado?.Nombre ?? ''}`.trim();
    }

    private esExtraBeneficioConValor(extra: string): boolean {
        const limpio = `${extra ?? ''}`.trim();
        if (limpio.length < 1)
            return false;
        const normalizado = normalizarTexto(limpio).replace(/\s+/g, ' ');
        return normalizado !== 'desconocido'
            && normalizado !== 'sin especificar'
            && normalizado !== 'sin especificacion'
            && normalizado !== 'unknown';
    }

    /**
     * El alineamiento de la clase frente al del personaje y su deidad (`evaluarAlineamientoClase`, el mismo de la
     * corrección de la ficha): sus prerrequisitos de alineamiento van con los demás en `evaluarClaseParaSeleccion`. Solo una
     * regla de prioridad «siempre» obliga a confirmar y vuelve homebrew el personaje; una preferencia («casi siempre»,
     * prioridad menor) se avisa en el tooltip sin más (auditoría de la matriz, 2026-10-26).
     */
    private evaluarCompatibilidadAlineamientoClase(clase: Clase): ClaseCompatibilidadAlineamientoItem {
        if (!getVectorDesdeNombreBasico(this.Personaje.Alineamiento ?? '')) {
            return {
                estado: 'compatible',
                etiqueta: 'Compatible',
                tooltip: 'No se pudo interpretar el alineamiento actual del personaje.',
                prioridad: 0,
                requiereConfirmacion: false,
                marcaHomebrew: false,
            };
        }
        const evaluacion = evaluarAlineamientoClase(clase, {
            alineamiento: this.Personaje.Alineamiento ?? '',
            deidad: this.deidadSeleccionadaDetalle,
            conPrerrequisitos: false,
        });
        if (evaluacion.incumple.length > 0) {
            return {
                estado: 'incompatible',
                etiqueta: 'Incompatible',
                tooltip: [...evaluacion.incumple, ...evaluacion.sinComprobar].join(' | '),
                prioridad: evaluacion.prioridad,
                requiereConfirmacion: evaluacion.estricta,
                marcaHomebrew: evaluacion.estricta,
            };
        }
        const tooltip = !evaluacion.restringe
            ? (evaluacion.sinComprobar.join(' | ') || 'La clase no impone una restricción interpretable de alineamiento.')
            : evaluacion.sinComprobar.length > 0
                ? `Compatible con reservas: ${evaluacion.sinComprobar.join(' | ')}`
                : 'Compatible con el alineamiento del personaje.';
        return {
            estado: 'compatible',
            etiqueta: 'Compatible',
            tooltip,
            prioridad: evaluacion.prioridad,
            requiereConfirmacion: false,
            marcaHomebrew: false,
        };
    }

    private recalcularPlantillasVisibles(): void {
        const raza = this.razaSeleccionada;
        if (!raza) {
            this.plantillasElegibles = [];
            this.plantillasBloqueadasCampana = [];
            this.plantillasBloqueadasUnknown = [];
            this.plantillasBloqueadasFailed = [];
            return;
        }

        const search = normalizarTexto(this.filtroPlantillasTexto);
        const porManual = this.filtroPlantillasManual;
        const ctx = this.nuevoPSvc.getContextoEvaluacionPlantillas(raza, this.incluirHomebrewPlantillasEfectivo);

        const motivoCampana = this.evaluadorCampanaDePlantillas();
        const marcas = new Map<number, string>();
        const elegibles: Plantilla[] = [];
        const bloqueadasCampana: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
        const bloqueadasUnknown: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
        const bloqueadasFailed: { plantilla: Plantilla; evaluacion: PlantillaEvaluacionResultado; }[] = [];
        const idsNoDisponibles = new Set<number>(this.plantillasSeleccionadas
            .map((plantilla) => Number(plantilla?.Id))
            .filter((id) => Number.isFinite(id) && id > 0));

        this.plantillasCatalogo.forEach((plantilla) => {
            const idPlantilla = Number(plantilla?.Id);
            if ((Number.isFinite(idPlantilla) && idsNoDisponibles.has(idPlantilla))
                || this.nuevoPSvc.esPlantillaConfirmada(idPlantilla)
                || !plantillaSeOfrece(plantilla, this.esPnjCreacion)
                || this.manualesCampana?.ofrece(plantilla) === false)
                return;

            const nombre = normalizarTexto(plantilla.Nombre);
            if (search.length > 0 && !nombre.includes(search))
                return;

            if (porManual !== 'Cualquiera' && (plantilla.Manual?.Nombre ?? '') !== porManual)
                return;

            // Sus reglas, la campaña y el alineamiento con las ya elegidas, en ese orden (`evaluarPlantillaParaElegir`).
            const { bloqueo, ...evaluacion } = evaluarPlantillaParaElegir(plantilla, ctx, this.Personaje.Alineamiento,
                this.plantillasSeleccionadas, () => motivoCampana(plantilla));
            if (evaluacion.estado === 'eligible') {
                elegibles.push(plantilla);
                const marca = unirMarcas(this.marcaNepDeLaPlantilla(plantilla), this.manualesCampana?.marca(plantilla));
                if (marca)
                    marcas.set(idPlantilla, marca);
                return;
            }

            if (bloqueo === 'externo') {
                bloqueadasCampana.push({ plantilla, evaluacion });
                return;
            }

            if (evaluacion.estado === 'blocked_unknown') {
                bloqueadasUnknown.push({ plantilla, evaluacion });
                return;
            }

            if (evaluacion.estado === 'blocked_failed') {
                bloqueadasFailed.push({ plantilla, evaluacion });
            }
        });

        this.plantillasElegibles = elegibles;
        this.marcasPlantillas = marcas;
        this.plantillasBloqueadasCampana = bloqueadasCampana;
        this.plantillasBloqueadasUnknown = bloqueadasUnknown;
        this.plantillasBloqueadasFailed = bloqueadasFailed;
    }

    /**
     * Por qué la campaña no deja elegir una plantilla, o `null`: el homebrew de su política y su tope de NEP con el que
     * tendría el personaje al terminar (`nepMinimoAlTerminar`), que su máster se salta.
     */
    private evaluadorCampanaDePlantillas(): (plantilla: Plantilla) => string | null {
        const validation = this.getCampaignCreationValidation();
        const limite = this.limiteNepCampana();
        const sinEpicos = this.sinNivelesEpicosCampana;
        const sinClases = this.puedeTerminarSinClases;
        return (plantilla) => this.getCampaignBlockedReasonForCandidate('plantilla', plantilla, validation)
            ?? (limite || sinEpicos ? motivoNepDeLaCampana(sinEpicos, limite, this.nuevoPSvc.nepMinimoAlTerminar(sinClases, plantilla)) : null);
    }

    /** «NEP 5 (máximo 3)» de una plantilla que no cabe en la campaña y que su máster puede elegir; `''` si cabe. */
    private marcaNepDeLaPlantilla(plantilla: Plantilla): string {
        const tope = this.topeNepCampana;
        return tope?.saltable ? marcaFueraDelTope(tope, this.nuevoPSvc.nepMinimoAlTerminar(this.puedeTerminarSinClases, plantilla)) : '';
    }

    private hayPlantillasElegiblesPostDotes(): boolean {
        const raza = this.razaSeleccionada;
        if (!raza)
            return false;

        const ctx = this.nuevoPSvc.getContextoEvaluacionPlantillas(raza, this.incluirHomebrewPlantillasEfectivo);
        const idsNoDisponibles = new Set<number>(this.plantillasSeleccionadas
            .map((plantilla) => Number(plantilla?.Id))
            .filter((id) => Number.isFinite(id) && id > 0));

        const motivoCampana = this.evaluadorCampanaDePlantillas();
        return this.plantillasCatalogo.some((plantilla) => {
            const idPlantilla = Number(plantilla?.Id);
            if ((Number.isFinite(idPlantilla) && idsNoDisponibles.has(idPlantilla))
                || this.nuevoPSvc.esPlantillaConfirmada(idPlantilla)
                || !plantillaSeOfrece(plantilla, this.esPnjCreacion)
                || this.manualesCampana?.ofrece(plantilla) === false)
                return false;

            return evaluarPlantillaParaElegir(plantilla, ctx, this.Personaje.Alineamiento, this.plantillasSeleccionadas,
                () => motivoCampana(plantilla)).estado === 'eligible';
        });
    }
}


function comoMaster(marca: string): string {
    return `${marca}. Como máster puedes elegirla igualmente.`;
}

/** Un PJ en una edad sin ajuste: solo lo guarda el máster de su campaña saltándose sus reglas (`overrideReglasCampana`). */
const MOTIVO_EDAD_SIN_AJUSTE_CAMPANA = 'Un personaje jugador en una edad sin ajuste de nivel solo lo guarda el máster de su campaña, saltándose sus reglas.';
const AVISO_EDAD_SIN_AJUSTE_MASTER = `${MOTIVO_EDAD_SIN_AJUSTE_CAMPANA} En Básicos solo podrás elegir una campaña que dirijas.`;

/** La progresión de moldeado del paso de clases: las filas de su tabla con los especiales y el nivel que toma. */
interface ProgresionMoldeado {
    clase: Clase;
    filas: (FilaMoldeado & { especial: string; estado: 'hecho' | 'actual' | 'futuro'; })[];
}
