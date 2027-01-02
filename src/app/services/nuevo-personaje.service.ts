import {
    energiasElegidasDeLasAptitudes,
    NivelConResistencias,
    ResistenciaDeDote,
    ResistenciaDeOtraFuente,
    resistenciasDeLasAptitudesDeClase,
    resistenciasDeLosRaciales,
    resistenciasDeLaEsenciaInvertida,
    actitudesDelMoldeado,
    tieneResistenciasComoDato,
    totalesDeResistencias,
} from './utils/resistencias-energia';
import { AptitudConSubtipo, fuentesDeEfectosEnergia, inmunidadesDeResistencias, totalesDeVulnerabilidades } from './utils/vulnerabilidades-energia';
import type { NombresDeLaMascota } from './utils/mascota-al-dia';
import type { LoQueLeFaltaAlCompanero } from './utils/completar-companero';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { AptitudSortilega } from '../interfaces/aptitud-sortilega';
import { CARACTERISTICAS, Caracteristica } from '../interfaces/caracteristica';
import { Clase, ClaseAumentoLanzador, ClaseConjuroRef, ClaseDoteNivel, ClaseEscuelaEspecialista, ClaseEspecialNivel, ClaseNivelDetalle, SustitucionDetalle, SustitucionEspecialNivel } from '../interfaces/clase';
import { Conjuro } from '../interfaces/conjuro';
import { conjurosDeListaDeSusDotes } from './utils/conjuros-de-lista-de-dotes';
import { NivelListaConjuro, nivelesDeClaseDelConjuro, nivelesDeDominioDelConjuro } from './utils/niveles-de-conjuro';
import { DisciplinaConjuros } from '../interfaces/disciplina-conjuros';
import { EspecialDoteDeLista, EspecialDoteDerivada } from '../interfaces/especial';
import { Dote } from '../interfaces/dote';
import { DoteContextual, DoteLegacy } from '../interfaces/dote-contextual';
import { EnemigoPredilectoDetalle } from '../interfaces/enemigo-predilecto-detalle';
import { EnemigoPredilectoSeleccion } from '../interfaces/enemigo-predilecto-seleccion';
import {
    conLosPasos, conMasDos, enemigosQuePuedeElegir, idEnemigoFijo, PASO_DE_ENEMIGO, pasoDe, pasosDeEnemigos, PeticionEnemigoPredilecto,
} from './utils/enemigos-predilectos';
import { EscuelaConjuros } from '../interfaces/escuela-conjuros';
import { DeidadDetalle } from '../interfaces/deidad';
import { DominioDetalle } from '../interfaces/dominio';
import { HabilidadBasicaDetalle, HabilidadBonoVario } from '../interfaces/habilidad';
import { IdiomaDetalle } from '../interfaces/idioma';
import {
    CompaneroBonosNivel,
    CompaneroMonstruoDetalle,
    CompaneroProgresion,
    FamiliarAptitudNivel,
    FamiliarMonstruoDetalle,
    FamiliarProgresion,
    MonturaProgresion,
    MascotaAptitudNivel,
} from '../interfaces/monstruo';
import { aptitudesMonturaDelNivel, conLoQueEligeConSusDg, conLosValoresDeSuTabla, EntradasSelectorMontura, entradasDelSelectorMontura, EstadoCuposMontura, EXTRA_ESPECIAL_MONTURA, listasQueCierran, MonturaDelPersonaje, monturaParaGuardar, resolverEstadoCuposMontura, resolverFilaMontura, valoresDeLaMontura, ValoresMontura } from './utils/montura-reglas';
import { AptitudesMascotaDelNivel, criaturaDeLaMascota, DotesDelAmo, FilaMascotaResuelta, vecesDeLaAptitud } from './utils/mascota-cupos';
import { razonesAlineamientoMascota } from './utils/nivel-clase-monstruo';
import { leerComodin } from './utils/comodin';
import type { ManualesDeLaCampana } from './utils/manuales-campana';
import type { EstadoDeLasMascotas, LoQueDanLasMascotasAlAmo } from './utils/mascota-al-dia';
import { ResistenciaConjurosTotal } from '../interfaces/resistencia-conjuros';
import { BonificadoresDotesPersonaje, GradoSumadoPersonaje, Personaje, PersonajeNivelLanzadorResumen } from '../interfaces/personaje';
import { bonificadoresDeDotes, caDeDotes, calcularGradosSumados, combinarReduccionesDano, otorgadasSegunExClaseEnNivel, correrDeDotes, ReduccionDanoFuente, resistenciaConjurosConDotes } from './utils/totales-ficha';
import { Plantilla } from '../interfaces/plantilla';
import { RegionDetalle } from '../interfaces/region';
import { RacialDetalle } from '../interfaces/racial';
import { EspecialSustituido, ListaLanzamientoRaza, Raza, RazaPlantillaReferencia } from '../interfaces/raza';
import {
    DominiosAElegir, dominiosAElegirDeLaRaza, dominiosDeLaRazaParaSuClase, dominiosRacialesElegidos, listasDelLanzamientoRacial,
} from './utils/dominios-raciales';
import { RazaSimple } from '../interfaces/simplificaciones/raza-simple';
import { NivelPerdido, TipoDeMascota } from '../interfaces/sesiones';
import { SubtipoRef, SubtipoResumen } from '../interfaces/subtipo';
import { TipoCriatura } from '../interfaces/tipo_criatura';
import { VentajaDetalle } from '../interfaces/ventaja';
import { PersonajeCreateColeccionesDto, PersonajeCreateCompaneroDto, PersonajeCreateFamiliarDto, PersonajeCreateMascotasDto, PersonajeCreateMonturaDto, PersonajeCreateNivelDto, PersonajeCreateNivelEleccionDto, PersonajeCreateRequestDto, PersonajeParteDto, PersonajeProgresionLanzadorDto, PersonajeProgresionLanzadorSeleccionDto, PersonajePuntosPoderDto, PersonajeReservaPsionicaDto } from '../interfaces/personajes-api';
import { bonoRacialCondicional, parteCondicionalVarios } from './utils/habilidad-raza-condicional';
import {
    armaduraNaturalDeRaciales,
    bonificadoresCondicionalesDeRaciales,
    bonosDeCaracteristicaDeRaciales,
    caDeSiempreDeRaciales,
    camposCaDeLaRaza,
    nivelLanzadorConRasgos,
    habilidadesDeRasgos,
    habilidadesSinEntrenarDeRasgos,
    rangosGratuitosDeRasgos,
    sinApilarRaciales,
} from './utils/habilidades-raciales';
import { habilidadesPorVelocidad } from './utils/habilidades-velocidad';
import { ArmaNatural } from 'src/app/interfaces/arma-natural';
import { contarArmasNaturales, contarArmasNaturalesDelTipo, tiposDeArmasNaturales } from './utils/armas-naturales';
import { armasNaturalesDeLaDoteDeArma, claveDeExtra, ClaseLanzadoraParaExtras, CriaturaParaExtras, datosDeLosConjuros, extrasDeClaseLanzadora, extrasDeCriaturaDeLaDote, familiaDeExtraDeCriatura, motivoSinExtrasDeCriatura, nivelEspacioConjuroDe, nivelesDeLosConjuros } from './utils/dote-extras-de-criatura';
import { esPlantillaLicantropa, PlantillaEvaluacionContexto, rasgosTipoSinQuitados, resolverAlineamientoPlantillas, simularEstadoPlantillas } from './utils/plantilla-elegibilidad';
import { extraerEjesAlineamientoDesdeContrato } from './utils/alineamiento-contrato';
import { ClaveEntidadPrerrequisito, IdentidadPrerrequisitos, buildIdentidadPrerrequisitos, clavesDeEntidades, coincideClaveEntidad, existeCoincidenciaClaveEntidad } from './utils/identidad-prerrequisitos';
import { CompetenciasDeAptitudes, competenciasDeAptitudes } from './utils/competencias';
import { Competencias } from '../interfaces/genericas';
import { createRacialPlaceholder, normalizeRaciales } from './utils/racial-mapper';
import { ajusteDeLosRaciales, getClaveSeleccionRacial, resolverRacialesFinales, SeleccionRacialesOpcionales } from './utils/racial-opcionales';
import { evaluarGruposParaSelectorRacial } from './utils/racial-prerrequisitos';
import { gruposDeLaPlantilla, plantillaConLoQueTiene, plantillaConSusElecciones } from './utils/plantilla-elecciones';
import type { GrupoRacialOpcionalModal } from 'src/app/components/nuevo-personaje/selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { condicionalesDeCaracteristica, deCaracteristicaAHabilidad, deCaracteristicaALaCa, modificadoresDeCaracteristicaDe } from './utils/modificadores-de-caracteristica';
import { sentidosMejorados } from './utils/sentidos';
import { RasgosDeLaFicha } from './utils/prerrequisitos-de-ficha';
import { aplicarProgresionRacial, esLaDoteDelRasgo, idManiobrabilidadDelPersonaje, idsDeAlternativas, momentoDeProgresion, rasgosSinLaProgresion, ResultadoProgresionRacial, tieneProgresionRacial, velocidadesConProgresion } from './utils/racial-progresion';
import { rasgosPosibles, sortilegasConLasDeRasgos, sortilegasSinLasDeLasDotes } from './utils/racial-sortilegas';
import { estadoDeLaLinea, motivoClaseDeLinea, nivelesDeLinea, ORIGEN_LINEA_DE_SANGRE, rasgoDeLinea } from './utils/lineas-de-sangre';
import { calcularResistenciaConjuros, medidasDelPersonaje, rcDeLaPlantilla, rcDeLaRaza, rcDeLosRasgos } from './utils/resistencia-conjuros';
import { calcularReservaPsionica } from './utils/reserva-psionica';
import { esRazaMutada, especialesDevueltos, especialQueLaSustituye } from './utils/raza-mutacion';
import { normalizeSubtipoRefArray } from './utils/subtipo-mapper';
import { sinLosQueIncluyeElTipo } from './utils/subtipos-del-tipo';
import { ClaseTomada, daTipoOSubtipos, conLosRasgosDeSusAptitudes, IdentidadGanada, identidadGanada, subtiposConLosGanados } from './utils/identidad-ganada';
import { armaduraNaturalConPlantilla, desvioConPlantillas, desvioDeLaArmaduraNatural, variosCaDePlantillas } from './utils/ca-de-plantillas';
import { desvioPorSubtipos, pierdeArmaduraNaturalPorSubtipos, pierdeFuerzaPorSubtipos } from './utils/estado-incorporal';
import { ContextoPrerrequisitosCompartidos, TipoDeDoteDelPersonaje } from './utils/prerrequisitos-compartidos';
import { ClaseEvaluacionContexto, ClaseEvaluacionResultado, ContextoCompatibles, esClaseCompatibleConRestringida, evaluarElegibilidadClase, incumpleLaVariante, motivoClaseSoloPnj, tiposDeLanzamientoDeClase } from './utils/clase-elegibilidad';
import { conjurosDeSortilegas, cumpleArmasNaturalesDeLaDote, DoteEvaluacionContexto, dotesConArmasEquivalentes, dotesConCuentaComo, evaluarElegibilidadDote, esDoteSoloEpica, idsDeDotesPedidas, motivoDoteEpicaFueraDeHueco, nivelLanzadorMaximoDeSortilegas, razaTomaDotesEpicasSinNivelEpico } from './utils/dote-elegibilidad';
import { doteQueSeUsa, esDoteSinUso } from './utils/dote-mapper';
import { AptitudParaPrerrequisitos, ClaseConNivel, ConjuroParaPrerrequisitos, ExClaseDelPersonaje, HabilidadParaPrerrequisitos, conLasQueCumplenComo, sinLasDotesDe, sinLosRangosDe } from './utils/prerrequisitos-evaluacion';
import { especialidadesDelHueco, sonDeLaMismaFamilia } from './utils/habilidad-familia';
import { ClaveHabilidad, claveDeHabilidad, claveHabilidad, clavesDeReferenciaGuardada } from './utils/habilidad-clave';
import { clavesDeLasDotes, DoteConSuExtra, habilidadesDeClaseDeLasDotes, referenciaParaAsegurar, todasAlCosteDeClase } from './utils/habilidades-de-clase-de-dotes';
import { clavesDeClase, esDeLaLista, laNombraLaClase, referenciaDeHabilidad, sinLaHabilidad } from './utils/habilidades-de-clase';
import { CapacidadEsencia, Chakra, FormacionIncarnumDto, Fusion, PersonajeIncarnum } from '../interfaces/incarnum';
import {
    EntradaIncarnumBorrador, aumentosMoldeadorPorClase, calcularIncarnumBorrador, capacidadExtraDeSusClases, chakrasDeSusClases, clasesObjetivoAumentoMoldeador,
    incarnumParaPrerrequisitos, refDe,
} from './utils/incarnum';
import {
    ConjurosAdicionalesPendientes, DestinoConjuroAdicional, HuecoConjuroAdicional, huecosDeConjurosAdicionales, normalizarConjurosAdicionales,
} from './utils/conjuros-adicionales';
import { normalizarEsenciaRasgo, normalizarProgresionMoldeador } from './utils/incarnum-mapper';
import { mayusculaInicial, minusculaInicial } from './utils/formato-registros';
import {
    aptitudesFamiliarDelNivel,
    EstadoCuposFamiliar as EstadoCuposFamiliarUtil,
    resolverEstadoCuposFamiliar,
    resolverFilaFamiliar,
    TablaDelFamiliar,
    esOrigenDelFamiliar,
    ORIGEN_DOTE_FAMILIAR,
    tablaDelFamiliar,
    TEXTOS_FAMILIAR,
} from './utils/familiar-reglas';
import {
    aptitudesCompaneroDelNivel,
    armasNaturalesDelCompanero,
    bonosCompaneroDelNivel,
    bonosCompaneroPorDgAdicionales,
    dadosGolpeCompanero,
    esDotePropiaDelCompanero,
    EstadoCuposCompanero as EstadoCuposCompaneroUtil,
    inteligenciasDeLaMascota,
    puntosDeSusDgAdicionales,
    puntosPendientesDelCompanero,
    resolverEstadoCuposCompanero,
    resolverFilaCompanero,
    TEXTOS_COMPANERO,
} from './utils/companero-reglas';
import {
    aplicarMejoraAlCompanero,
    companeroSinInteligencia,
    contextoDeDotesDelCompanero,
    dgsQueFaltan,
    esDoteDelMonstruoDelCompanero,
    huecosDeDotesDelCompanero,
    huecosDeMejorasDelCompanero,
    origenDeLaDoteDelCompanero,
    origenDeLaMejoraDelCompanero,
    dgDeLaDoteDelCompanero,
    puntuacionesDelCompanero,
    quitarLoDeLosDgQueNoTieneElCompanero,
    conLaInteligenciaDeSuFila,
} from './utils/companero-dotes';
import {
    aplicarTrucosAdicionales,
    hayTrucoAdicionalQueElegir,
    quitarLosTrucosQueNoCaben,
    trucosAdicionalesPendientes,
    trucosDeSuMonstruo,
} from './utils/companero-trucos';
import { Truco } from '../interfaces/truco';
import { aumentoSubeTabla, calcularNivelesLanzadorPersonaje, nivelesDeOtrasClasesAlNivelDeLanzador } from './utils/nivel-lanzador-personaje';
import { UserSettingsService } from './user-settings.service';
import { NuevoPersonajeGeneradorConfig } from '../interfaces/user-settings';
import {
    METODOS_CARACTERISTICAS, MetodoCaracteristicas, MetodoCaracteristicasInfo, esMetodoFijo, leerMetodoCaracteristicas,
    puntuacionesDelMetodo,
} from './utils/metodos-caracteristicas';
import { claveDeDote, extraComparable, idNombres, mismoExtra, normalizarTexto, primerEntero, sinRepetidos, toArray, toBoolean, toInt, toNullableText, toNumber, toNumberOrNull } from 'src/app/services/utils/normalizacion';
import { esPnj, leerTipoPersonaje, TipoPersonaje } from 'src/app/services/utils/tipo-personaje';
import { caracteristicaDeHabilidadPorTipo, normalizarHabilidadesCaracteristica } from 'src/app/services/utils/tipo-habilidad-caracteristica';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA, extraHabilidadElegido, idExtraHabilidadParaGuardar, nombreConEspecialidad } from 'src/app/services/utils/habilidad-extra-visible';
import { NOMBRES_CARACTERISTICAS, ajustesCaracteristicaDeRaciales, caracteristicaPorId, caracteristicaPorTexto, caracteristicasPerdidasDe, modificadorCaracteristica, modificadorParaSumar } from './utils/caracteristicas';
import { experienciaParaNivel } from './utils/experiencia-nivel';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import { rangosConGratuitos, sumarPartes, totalesConElBorrador, totalesPersonaje } from './utils/personaje-totales';
import { resumenClases } from './utils/resumen-clases';
import { construirCompaneroParaGuardar, construirFamiliarParaGuardar } from './utils/mascota-payload';
import { textosDeLaMascota, TextosMascotaEnLaSesion } from './utils/mascota-sesion';
import {
    costeRangoHabilidad, limiteRangosHabilidad, puntosHabilidadDgPlantilla, puntosHabilidadDgRaciales, puntosHabilidadNivelClase,
    puntosHabilidadNivelDeDragon,
} from './utils/puntos-habilidad';
import { tieneTextoVisible } from './utils/texto-visible';
import {
    conjurosAdicionales,
    conjurosDiariosPorNivel,
    escuelasProhibibles,
    esEspecializable,
    modificadorDePuntuacion,
    claseConEscuelasProhibidas,
    nivelDeClaveConjuro,
    nivelConjuroMaximoDeLaTabla,
    nivelConjuroMinimoDeLaTabla,
    nivelPoderMaximoDeLaTabla,
    nivelLanzadorDeClase,
    prohibidasAlEspecializarse,
    puedeLanzarNivelConjuro,
    puntosPoderAdicionales,
    preparaDeTodaSuLista,
    puntuacionLanzamiento,
    ConocidosQueFaltan,
    conocidosDeMasPorNivel,
    conocidosQueFaltanEntre,
} from './utils/reglas-magia';
import {
    actitudesDeAlineamientoBasico,
    actitudesDeDescriptores,
    actitudesOpuestas,
    alineamientosBasicosRegistrados,
    getAlineamientoBasicoIdPorNombre,
    getVectorDesdeNombreBasico,
    nombreBasicoDesdeVector,
} from './utils/alineamiento-contrato';
import { ContextoDeRequisitosDeExtra, motivosDelExtra, requisitosDelExtraDeDote } from './utils/requisitos-de-extras';
import { AptitudDelPersonaje, ReglasDeLosExtrasDeAptitud, armaduraNaturalEspecialNivel, armasNaturalesEspecialNivel, caEspecialNivel, caracteristicaCaEspecialNivel, clasesQueDanLaAptitud, eleccionesDeLaFila, especialDeLaTablaAlNivel, nivelesComoClaseEspecialNivel, sumarPorTipoDeBonificador, tipoBonificadorEspecialNivel, evaluarActitudEspecial, habilidadesEspecialNivel, habilidadesPorExtraDeLaAptitud, esListaDeExcluidas, listaDeDotesDeLaAptitud, listadoConjurosClase, motivoFueraDeLaListaDeLaAptitud, modificadoresCaracteristicaEspecialNivel, nivelesConjuroSinRequisito, pasosTamanoEspecialNivel, pgEspecialNivel, prerrequisitosEspecialNivel, reduccionDanoEspecialNivel, tienePrerrequisitosActitud, velocidadEspecialNivel } from './utils/aptitudes-clase';
import { OrigenTamano, TamanoEfectivo, tamanoEfectivo, tamanoQueCuenta } from './utils/tamano-efectivo';
import { ajusteDePlantillas, aumentosCaracteristicaPorProgresion, dgRacialSustituible, dgsDePlantilla, dgsDePlantillas, dgsRacialesQueCuentan, dgsTotales, nivelDeProgresionDeLaFicha, nivelDeRangos, nivelEfectivoPersonaje, nivelSinLinea, nepMinimo, PartesNivelPersonaje, primerDgEsRacial } from './utils/nivel-personaje';
import { bonificadorAtaqueEpico, bonificadorSalvacionEpico, epicoDeLaFicha, EpicoDeLaFicha, marcarNivelesEpicos, nivelesEpicosPorClase } from './utils/niveles-epicos';
import { doteEnListaEpica, HuecoDote, motivoNivelDeClase, ofreceDoteEpica } from './utils/progresion-epica';
import {
    ClaseParaPenalizacion, ClasePredilecta, clasePredilectaDeRaza, conLaPenalizacionDeLaLinea, noPenalizaMulticlase, PenalizacionExperiencia, penalizacionExperiencia,
} from './utils/penalizacion-experiencia';
import { calcularPuntosGolpe, carasDado, dadoTrasPasos, DadoDeGolpe, dgDelMonstruoDeLaMascota, GrupoDadosGolpe, pgDeLasDotes } from './utils/puntos-golpe';
import {
    apuntarEleccion, claveDeDoteDeLaTabla, construirNivelesCreacion, esLaEleccion, esLaEleccionDelAumento, esLaSeleccionDelAumento, etiquetaDelNivel, origenDelAumentoDeLanzador, nivelDeLaEleccionDeLaAptitud, nivelDelOrden, nivelesDeClaseHasta, ORIGEN_DOTE_ADICIONAL, ORIGEN_DOTE_ADICIONAL_DE_RAZA, vecesQueApuntanLaAptitud, ORIGEN_DOTE_POR_NIVEL, ORIGEN_IDIOMAS_INICIALES,
    NivelTomado, origenDeNivelDeClase, origenDotePorNivelDePersonaje, ponerNivelDeSustitucion, RefNivelTomado,
} from './utils/niveles-creacion';
import { tocaIntercambioConjuros } from './utils/subida-nivel';
import { conjuroSinSuDote, DotesPorDescriptor, dotesRequeridasPorDescriptor } from './utils/conjuros-dote-requerida';
import { conjuroVetado, LanzadorDeConjuros, lanzadorDeConjuros } from './utils/conjuros-vetados';
import { AptitudConDotesDerivadas, DoteDerivada, dotesDerivadas, esDoteDerivada } from './utils/dotes-derivadas';
import { ConjuroCatalogItem } from '../interfaces/conjuro-catalogos';
import { armaduraNaturalDeClase, aumentosQuePideLaAptitud, daDgEnNivel, dgsDeClase, esClaseDeLinea, esNivelSinAvance, hitosDotesProgresion, nivelesSinAvance } from './utils/clase-niveles';
import { claveDeLaDoteContextual, claveDoteDeLaFicha, DoteDeLaFicha, DoteSinSusPrerrequisitos, indiceDeLaAptitud, sacarPrimero } from './utils/correccion-ficha';
import { doteContextualPorId } from './utils/perder-nivel';
import { claseDeLaRaza, claseDeMonstruoDeLaRaza, claseObligada, ContextoClasesDeMonstruo, cuadranLosPasos, motivoClaseDeMonstruo } from './utils/clases-de-monstruo';
import { capacidadCarga, FilaCapacidadCarga } from './utils/capacidad-carga';
import { HabilidadSinergiaRef, bonoTamano, bonosSinergia, sumaDeBonosVarios, textoDeBonosVarios } from './utils/habilidades-bonos';
import { textoAtaqueBase } from './utils/ataque-base';
import { textoConSigno } from './utils/equipo-texto';
import { Tamano } from '../interfaces/tamaño';
import { ElementoConTipoArma, armasDeGrupos, atacaADistancia, competenciasDeDotes, conArmasEquivalentes, conLasDeSuGrupo, conLasDeSuRaza, idsDeSuGrupo, idsEquivalentes } from './utils/competencias-armas';
import { DEIDAD_SIN_SELECCION, esSinDeidad } from './utils/deidad-seleccion';
import { vectorAlineamientoDeidad } from './utils/alineamiento-deidad';
import { cuerpoConSuRaza, modificadoresRaciales, razaDelCuerpo } from './utils/cuerpo';
import { ajustesEnvejecimiento, edadPorDefecto, etapaEdad } from './utils/edad-personaje';
import { categoriaEdadDelPaso } from './utils/razas-por-edades';
import { doteAdmiteExtra, opcionesDeExtraDeDote } from './utils/dote-extras-soportados';
import {
    ContextoRequisitosSustitucion, EvaluacionRequisitosSustitucion, MOTIVO_SUSTITUCION_SIN_DOMINIOS, NivelDeSustitucion, NivelSustitucionTomado, OpcionDeSustitucion, cambiosDeLaListaDeConjuros,
    competenciasQueQuita, especialesDeSusSustituciones, multiplicarCifra, nivelDeSustitucion,
    conjurosConocidosDelNivel, dadoDelNivel, detalleConSustituciones, evaluarRequisitosDeSustitucion, habilidadesDelJuego,
    listadoConSustituciones, moldeadoDeSusSustituciones, opcionesDeSustitucion, esOrigenDeSustitucion, origenDeSustitucion, puntosHabilidadDelNivel,
    conjurosDelLibroQueQuita, dominiosDeLaSustitucion, doteDeLaQueTomaElExtra, quitaLaEscuela, sustitucionDelNivel, sustitucionesDeLaClase,
} from './utils/niveles-sustitucion';

export type StepNuevoPersonaje = 'raza' | 'basicos' | 'plantillas' | 'ventajas' | 'clases' | 'habilidades' | 'conjuros' | 'dotes';
/** `companero_dg`: los DG adicionales del compañero animal (sus habilidades, no las del personaje). */
export type HabilidadesFlujoOrigen = 'raza_dg' | 'plantilla_dg' | 'clase_nivel' | 'companero_dg';
export type TipoLanzamientoConjuros = 'arcano' | 'divino' | 'psionico' | 'mixto';
/** Un conjuro que puede lanzar, para los prerrequisitos, siempre con de qué tipo de clase lo lanza. */
type ConjuroConTipos = Required<ConjuroParaPrerrequisitos>;
export type EstadoCuposFamiliar = EstadoCuposFamiliarUtil;
export type EstadoCuposCompanero = EstadoCuposCompaneroUtil;
export type GeneradorAutoRespuestaQ1 =
    | 'acero_musculo'
    | 'rapidez_precision'
    | 'magia_arcana'
    | 'fe_naturaleza_espiritu'
    | 'voluntad_psionica'
    | 'labia_presencia';
export type GeneradorAutoRespuestaQ2 =
    | 'delante'
    | 'primera_segunda_linea'
    | 'atras_control_apoyo'
    | 'evitar_contacto';
export type GeneradorAutoRespuestaQ3 =
    | 'social'
    | 'investigar'
    | 'explorar'
    | 'manitas';
export type GeneradorAutoRespuestaQ4 =
    | 'aguante'
    | 'acierto'
    | 'potencia_conjuros'
    | 'percepcion'
    | 'social';

export interface GeneradorAutoCuestionario {
    q1?: GeneradorAutoRespuestaQ1;
    q2?: GeneradorAutoRespuestaQ2;
    q3?: GeneradorAutoRespuestaQ3;
    q4?: GeneradorAutoRespuestaQ4;
}

export interface GeneradorAutoScore {
    Fuerza: number;
    Destreza: number;
    Constitucion: number;
    Inteligencia: number;
    Sabiduria: number;
    Carisma: number;
}

export type GeneradorAutoClaseRecomendada = string;
export type GeneradorAutoExplicacionKey =
    | 'par_fue_con'
    | 'par_fue_des'
    | 'par_fue_sab'
    | 'par_fue_car'
    | 'par_des_int'
    | 'par_des_sab'
    | 'par_des_car'
    | 'par_int_des'
    | 'par_int_con'
    | 'par_int_sab'
    | 'par_int_car'
    | 'par_sab_con'
    | 'par_sab_car'
    | 'par_sab_des'
    | 'par_car_con'
    | 'par_car_int'
    | 'fallback_fue'
    | 'fallback_des'
    | 'fallback_con'
    | 'fallback_int'
    | 'fallback_sab'
    | 'fallback_car';

export interface GeneradorAutoRecomendacion {
    clases: [GeneradorAutoClaseRecomendada, GeneradorAutoClaseRecomendada];
    explicacion: string;
    explicacionKey: GeneradorAutoExplicacionKey;
    top1: Caracteristica;
    top2: Caracteristica;
    top3: Caracteristica;
    afinadaPorTop3: boolean;
}

export interface GeneradorAutoDiagnostico {
    score: GeneradorAutoScore;
    ranking: Caracteristica[];
    top2: Caracteristica[];
    recomendacion: GeneradorAutoRecomendacion | null;
    requierePregunta4: boolean;
    pregunta4Aplicada: boolean;
    esCompletoBase: boolean;
}

export interface GeneradorAutoPreguntaOpcion<T> {
    key: T;
    label: string;
    description: string;
}

export interface GeneradorAutoResultado {
    aplicado: boolean;
    tablaSeleccionada?: number;
}

export interface ResultadoCalculoVidaFinal {
    total: number;
    maximo: number;
    detalle: {
        constitucionAplicada: boolean;
        modificadorConstitucion: number;
        tiradasAleatorias: number;
        dgsRaciales: number;
        nivelesClase: number;
        bonoPlanoDotes: number;
        bonoPorDadoClaseDotes: number;
        /** Lo que da la Con de su forma a los DG de las plantillas (el «+4» de «2d8+4»): se guarda en `Pgs_lic`. */
        pgsConstitucionDgsPlantillas: number;
        /** Los PG adicionales de su tipo por su tamaño (`Raza.Pg_adicionales`: el constructo Grande, 30), ya en el total. */
        pgAdicionales?: number;
        /** Los PG de más de sus aptitudes (`Extra_da_pg`: Ignorar castigo), ya en el total. */
        pgAptitudes?: number;
        /** Cada DG de esta tirada, en orden: la tirada de cada nivel que se manda en `niveles` del alta. */
        dados?: DadoDeGolpe[];
        flags: {
            dadosGolpe: boolean;
            dgsRacialesExtra: boolean;
            plantillasDgsAdicionales: boolean;
            plantillasAumentoReduccionDgs: boolean;
            plantillasActualizacionDgsRazaClase: boolean;
            dotesSumaAdicionalDgs: boolean;
        };
    };
}

type CaracteristicaKey = Caracteristica;
type SalvacionKey = 'fortaleza' | 'reflejos' | 'voluntad';
type GeneradorAutoComboKey = `${CaracteristicaKey}_${CaracteristicaKey}`;

interface GeneradorAutoRecomendacionBase {
    clases: [GeneradorAutoClaseRecomendada, GeneradorAutoClaseRecomendada];
    explicacion: string;
    explicacionKey: GeneradorAutoExplicacionKey;
}


const MIN_TIRADA = 3;
const MAX_TIRADA = 13;
const DEFAULT_TIRADA = 13;
const MIN_TABLAS = 1;
const MAX_TABLAS = 5;
const DEFAULT_TABLAS = 3;
const TIRADAS_POR_TABLA = 6;
const FILAS_TIRADAS = MAX_TIRADA - MIN_TIRADA + 1;
const GENERADOR_CONFIG_STORAGE_KEY = 'fichas35.nuevoPersonaje.generador.config.v1';
const MAX_VENTAJAS_SELECCIONABLES = 3;

/** Lo que falta para cerrar un reparto de habilidades (`faltaParaCerrarHabilidades`). */
export interface FaltaDeHabilidades {
    puntos: number;
    sinExtra: Personaje['Habilidades'][number] | null;
    conExtraRepetido: Personaje['Habilidades'][number] | null;
}
/** La descripción del incremento de característica de cada 4 niveles de personaje (MJ p. 22): la subida y la vuelta a la vida. */
const DESCRIPCION_AUMENTO_POR_PROGRESION = 'Aumento por progresión cada 4 niveles efectivos';
const NUEVO_PERSONAJE_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
/** `tipos_salvacion` de los scripts canónicos: el tipo de una salvación racial sale de su `Id_salvacion`. */
const SALVACION_POR_ID: Record<number, SalvacionKey> = { 1: 'fortaleza', 2: 'reflejos', 3: 'voluntad' };
const EXTRA_IDIOMAS_INICIALES = 0;
const GENERADOR_AUTO_Q4_THRESHOLD = 1;
/** Lo que dan los DG de una plantilla (`Licantronia_dg`): el ataque base y las tres salvaciones base. */
interface BasesDeDgs {
    ataqueBase: number;
    fortaleza: number;
    reflejos: number;
    voluntad: number;
}

/** Orígenes de `habilidadesDeClasePorOrigen` que no son una clase. */
const ORIGEN_SIEMPRE_DE_CLASE = 'siempre';
const ORIGEN_DG_RACIALES = 'dg:raza';
const ORIGEN_DG_PLANTILLAS = 'dg:plantillas';

/** La clave de un `id_interno` de la tabla de una clase: `<clase normalizada>|<id>`. */
function claveIdInterno(nombreClase: string | null | undefined, id: number): string {
    return `${normalizarTexto(nombreClase ?? '')}|${toInt(id)}`;
}

/** Si tiene ese `id_interno` de esa clase; uno de un borrador de antes (`*|id`, sin clase) vale para cualquiera. */
function tieneIdInterno(claves: Set<string>, nombreClase: string | null | undefined, id: number): boolean {
    return claves.has(claveIdInterno(nombreClase, id)) || claves.has(`*|${toInt(id)}`);
}

/**
 * El tipo de dote que admite la dote de una aptitud que la da (`Otorga_dote`): el extra de su fila en la tabla de la clase
 * («Metamágica»); con el comodín «Cualquiera» o sin extra, cualquiera (`null`).
 */
export function tipoDeDoteDeLaAptitud(fila: { Extra?: string | null; Extra_comodin?: unknown; } | null | undefined): string | null {
    const extra = `${fila?.Extra ?? ''}`.trim();
    return fila?.Extra_comodin === 'cualquiera' || extra.length < 1 ? null : extra;
}

/** Lo que ha de pedir la que se elige en lugar de la de la fila (`Otra_que_la_pida`): esa dote. Sin la marca, nada. */
function laQueHaDePedir(fila: ClaseDoteNivel): Pick<DotePendienteState, 'quePida'> {
    return fila?.Otra_que_la_pida === true ? { quePida: { Id: toInt(fila.Dote?.Id), Nombre: `${fila.Dote?.Nombre ?? ''}`.trim() } } : {};
}

/**
 * La dote que deja elegir una aptitud que la da (`Otorga_dote`), desde su fila en la tabla de la clase: su lista cerrada
 * (`listaDeDotesDeLaAptitud`, de su `Especial`; tanda 8g, dictamen B) o, sin ella, su tipo (`tipoDeDoteDeLaAptitud`). La
 * comparten el alta y la subida, la corrección, el intercambio y el reciclaje.
 */
export function doteQueDaLaAptitud(fila: { Extra?: string | null; Extra_comodin?: unknown; Especial?: unknown; } | null | undefined):
    { tipo: string | null; listaDotes: EspecialDoteDeLista[] | null; } {
    const listaDotes = listaDeDotesDeLaAptitud(fila?.Especial);
    // La de las excluidas (tanda 9) no cierra el hueco: conserva su tipo.
    return { tipo: listaDotes && !esListaDeExcluidas(listaDotes) ? null : tipoDeDoteDeLaAptitud(fila), listaDotes };
}

/** Si la aptitud del personaje la perdió por una ex clase (`Perdida_por` de su ficha; sin recuperarla). */
export function aptitudPerdidaPorExClase(aptitud: unknown): boolean {
    return toArray((aptitud as Record<string, any> | null | undefined)?.['Perdida_por']).length > 0;
}

/** Los `id_interno` de un borrador: las claves tal cual y los números de antes, sin clase (`*|id`). */
function clavesIdInternoGuardadas(guardados: readonly (string | number)[] | null | undefined): Set<string> {
    return new Set((guardados ?? [])
        .map((valor) => typeof valor === 'string' && valor.includes('|') ? valor : (toInt(valor) > 0 ? `*|${toInt(valor)}` : ''))
        .filter((clave) => clave.length > 0));
}

/** El origen de las dotes que da el poder concedido de un dominio («Dominio: Guerra»), como lo guarda la ficha. */
export function origenDeDominio(nombreDominio: string): string {
    return `Dominio: ${nombreDominio}`;
}

/** El origen de `habilidadesDeClasePorOrigen` de una clase, por su nombre (como `desgloseClases`). */
function origenDeClase(nombreClase: string | null | undefined): string {
    return `clase:${normalizarTexto(nombreClase ?? '')}`;
}

/** Lo que añaden al personaje y a su mascota las aptitudes de la tabla de la mascota a su nivel. */
interface AptitudesMascotaAgregadas {
    especialesAgregadosIds: number[];
    dotesAgregadasIds: number[];
}

/** El extra con el que el personaje lleva las aptitudes de su vínculo con el familiar o el compañero. */
const EXTRA_ESPECIAL_FAMILIAR = 'Familiar';
const EXTRA_ESPECIAL_COMPANERO = 'Compañero animal';
/** Lo que cabe en el `origen` de una dote del alta (`colecciones.dotes[].origen`). */
const LONGITUD_ORIGEN_DOTE = 100;

/**
 * El origen de una dote que el amo gana con su familiar, con la nota de su tabla si cabe: «Familiar (solo mientras el
 * familiar esté al alcance de la mano del amo)». Es lo que la ficha enseña junto a la dote.
 */
export function origenDeDoteDelFamiliar(nota: string | null | undefined, nivelDeLaCopia: number | null = null): string {
    const texto = `${nota ?? ''}`.trim().replace(/\.$/, '');
    const nota_ = minusculaInicial(texto);
    // La copia de una fila que se repite (`Repite_cada`: el *Conjuro de familiar* del familiar épico, tanda 8k), con el
    // nivel en que la gana: «Familiar (nivel 31: por el familiar épico: …)» o, si no cabe, «Familiar (nivel 31)». Como la API
    // (`mascota_inactiva.origen_del_familiar`).
    const corto = nivelDeLaCopia !== null ? `${ORIGEN_DOTE_FAMILIAR} (nivel ${nivelDeLaCopia})` : ORIGEN_DOTE_FAMILIAR;
    if (nota_.length < 1)
        return corto;
    const origen = nivelDeLaCopia !== null ? `${corto.slice(0, -1)}: ${nota_})` : `${corto} (${nota_})`;
    return origen.length <= LONGITUD_ORIGEN_DOTE ? origen : corto;
}

const GENERADOR_AUTO_CON_FLOOR = 1;
const GENERADOR_AUTO_RECOMENDACION_UMBRAL_TOP3 = 1;
const GENERADOR_AUTO_PESOS_POR_POSICION: number[] = [60, 50, 40, 30, 20, 10];
const GENERADOR_AUTO_SCORING_RULES: {
    q1: Record<GeneradorAutoRespuestaQ1, Partial<Record<CaracteristicaKey, number>>>;
    q3: Record<GeneradorAutoRespuestaQ3, Partial<Record<CaracteristicaKey, number>>>;
    q4: Record<'aguante' | 'percepcion' | 'social', Partial<Record<CaracteristicaKey, number>>>;
} = {
    q1: {
        acero_musculo: { Fuerza: 5, Constitucion: 2 },
        rapidez_precision: { Destreza: 5, Constitucion: 2 },
        magia_arcana: { Inteligencia: 5, Constitucion: 1 },
        fe_naturaleza_espiritu: { Sabiduria: 5, Constitucion: 2 },
        voluntad_psionica: { Inteligencia: 3, Sabiduria: 3, Constitucion: 1 },
        labia_presencia: { Carisma: 5, Sabiduria: 1 },
    },
    q3: {
        social: { Carisma: 4, Sabiduria: 1 },
        investigar: { Inteligencia: 4, Sabiduria: 1 },
        explorar: { Sabiduria: 4, Destreza: 1 },
        manitas: { Destreza: 2, Inteligencia: 3 },
    },
    q4: {
        aguante: { Constitucion: 4 },
        percepcion: { Sabiduria: 4 },
        social: { Carisma: 4 },
    },
};

const GENERADOR_AUTO_RECOMENDACIONES_POR_COMBO: Partial<Record<GeneradorAutoComboKey, GeneradorAutoRecomendacionBase>> = {
    Fuerza_Constitucion: {
        clases: ['Guerrero', 'Bárbaro'],
        explicacion: 'Tu perfil apunta a resistencia física y potencia directa en combate. Encajas como combatiente de primera línea capaz de absorber y repartir daño.',
        explicacionKey: 'par_fue_con',
    },
    Fuerza_Destreza: {
        clases: ['Explorador', 'Guerrero'],
        explicacion: 'Combinas fuerza y movilidad, lo que te hace ideal para un combatiente versátil que sabe cuándo golpear y cuándo reposicionarse.',
        explicacionKey: 'par_fue_des',
    },
    Fuerza_Sabiduria: {
        clases: ['Paladín', 'Explorador'],
        explicacion: 'Tu combinación sugiere un guerrero guiado por convicciones o instinto, capaz de luchar con propósito además de potencia física.',
        explicacionKey: 'par_fue_sab',
    },
    Fuerza_Carisma: {
        clases: ['Paladín', 'Bardo'],
        explicacion: 'Tu fuerza se complementa con presencia y liderazgo. Destacas como figura inspiradora en el campo de batalla.',
        explicacionKey: 'par_fue_car',
    },
    Destreza_Inteligencia: {
        clases: ['Pícaro', 'Mago'],
        explicacion: 'Tu perfil mezcla precisión y mente estratégica. Eres eficaz tanto resolviendo situaciones complejas como explotando debilidades enemigas.',
        explicacionKey: 'par_des_int',
    },
    Destreza_Sabiduria: {
        clases: ['Explorador', 'Monje'],
        explicacion: 'Agilidad y percepción te convierten en alguien atento, adaptable y peligroso cuando actúas con disciplina.',
        explicacionKey: 'par_des_sab',
    },
    Destreza_Carisma: {
        clases: ['Bardo', 'Pícaro'],
        explicacion: 'Movilidad y carisma hacen de ti alguien difícil de atrapar y aún más difícil de ignorar.',
        explicacionKey: 'par_des_car',
    },
    Inteligencia_Destreza: {
        clases: ['Mago', 'Pícaro'],
        explicacion: 'Tu fortaleza está en la mente y la precisión. Destacas en control táctico y planificación inteligente.',
        explicacionKey: 'par_int_des',
    },
    Inteligencia_Constitucion: {
        clases: ['Mago', 'Guerrero psíquico'],
        explicacion: 'Poder mental combinado con resistencia te permite mantener el control incluso en situaciones prolongadas.',
        explicacionKey: 'par_int_con',
    },
    Inteligencia_Sabiduria: {
        clases: ['Druida', 'Clérigo'],
        explicacion: 'Equilibras conocimiento y sabiduría, lo que te orienta hacia roles donde comprensión y conexión con fuerzas superiores son clave.',
        explicacionKey: 'par_int_sab',
    },
    Inteligencia_Carisma: {
        clases: ['Hechicero', 'Bardo'],
        explicacion: 'Intelecto y presencia te convierten en un lanzador con fuerte impacto social y narrativo.',
        explicacionKey: 'par_int_car',
    },
    Sabiduria_Constitucion: {
        clases: ['Clérigo', 'Druida'],
        explicacion: 'Tu fortaleza espiritual y resistencia física encajan con figuras protectoras capaces de sostener al grupo.',
        explicacionKey: 'par_sab_con',
    },
    Sabiduria_Carisma: {
        clases: ['Clérigo', 'Paladín'],
        explicacion: 'Convicción interior y liderazgo natural te orientan hacia roles donde fe y carisma van de la mano.',
        explicacionKey: 'par_sab_car',
    },
    Sabiduria_Destreza: {
        clases: ['Explorador', 'Monje'],
        explicacion: 'Instinto y agilidad te permiten anticiparte y actuar con precisión en cualquier entorno.',
        explicacionKey: 'par_sab_des',
    },
    Carisma_Constitucion: {
        clases: ['Paladín', 'Bardo'],
        explicacion: 'Presencia y resistencia te convierten en un referente dentro y fuera del combate.',
        explicacionKey: 'par_car_con',
    },
    Carisma_Inteligencia: {
        clases: ['Hechicero', 'Bardo'],
        explicacion: 'Carisma apoyado por inteligencia te hace destacar tanto en lo social como en el uso creativo del poder.',
        explicacionKey: 'par_car_int',
    },
};

const GENERADOR_AUTO_RECOMENDACIONES_FALLBACK: Record<CaracteristicaKey, GeneradorAutoRecomendacionBase> = {
    Fuerza: {
        clases: ['Guerrero', 'Bárbaro'],
        explicacion: 'Te pega un estilo directo y dominante en primera línea, con enfoque en presión física y aguante.',
        explicacionKey: 'fallback_fue',
    },
    Destreza: {
        clases: ['Pícaro', 'Explorador'],
        explicacion: 'Encajas mejor en un estilo ágil y preciso, aprovechando movilidad, iniciativa y posicionamiento.',
        explicacionKey: 'fallback_des',
    },
    Constitucion: {
        clases: ['Guerrero', 'Clérigo'],
        explicacion: 'Tu perfil favorece papeles sólidos y constantes, capaces de sostenerse mientras aportan al grupo.',
        explicacionKey: 'fallback_con',
    },
    Inteligencia: {
        clases: ['Mago', 'Hechicero'],
        explicacion: 'Tu tendencia apunta a clases con fuerte componente de control y resolución táctica desde el conocimiento.',
        explicacionKey: 'fallback_int',
    },
    Sabiduria: {
        clases: ['Clérigo', 'Druida'],
        explicacion: 'Destacas en estilos de apoyo y lectura del combate, con foco en utilidad y consistencia para el grupo.',
        explicacionKey: 'fallback_sab',
    },
    Carisma: {
        clases: ['Bardo', 'Hechicero'],
        explicacion: 'Tu fuerza está en la presencia y la influencia, ideal para personajes que impactan dentro y fuera del combate.',
        explicacionKey: 'fallback_car',
    },
};

const GENERADOR_AUTO_AFINIDAD_CLASES: Record<string, CaracteristicaKey[]> = {
    'guerrero': ['Fuerza', 'Constitucion'],
    'barbaro': ['Fuerza', 'Constitucion'],
    'explorador': ['Destreza', 'Sabiduria', 'Fuerza'],
    'paladin': ['Fuerza', 'Carisma', 'Sabiduria', 'Constitucion'],
    'bardo': ['Carisma', 'Destreza', 'Inteligencia'],
    'picaro': ['Destreza', 'Inteligencia', 'Carisma'],
    'mago': ['Inteligencia', 'Destreza'],
    'monje': ['Destreza', 'Sabiduria', 'Constitucion'],
    'druida': ['Sabiduria', 'Constitucion', 'Inteligencia'],
    'clerigo': ['Sabiduria', 'Constitucion', 'Carisma', 'Inteligencia'],
    'hechicero': ['Carisma', 'Inteligencia'],
    'guerrero psiquico': ['Inteligencia', 'Fuerza', 'Constitucion', 'Sabiduria'],
};

const GENERADOR_AUTO_OPCIONES_Q2: Record<GeneradorAutoRespuestaQ2, GeneradorAutoPreguntaOpcion<GeneradorAutoRespuestaQ2>> = {
    delante: {
        key: 'delante',
        label: 'Voy delante y que me peguen a mí',
        description: 'Concentras presión, tomas riesgo y sostienes la línea.',
    },
    primera_segunda_linea: {
        key: 'primera_segunda_linea',
        label: 'Primera/segunda línea: pego y me muevo',
        description: 'Participas fuerte en combate sin ser un muro puro.',
    },
    atras_control_apoyo: {
        key: 'atras_control_apoyo',
        label: 'Me quedo atrás: controlar/apoyar/disparar',
        description: 'Priorizas impacto táctico desde una posición segura.',
    },
    evitar_contacto: {
        key: 'evitar_contacto',
        label: 'Evito que me toquen: sigilo/cobertura/trucos',
        description: 'Sobrevives por posicionamiento y evasión.',
    },
};
const GENERADOR_AUTO_OPCIONES_Q3: Record<GeneradorAutoRespuestaQ3, GeneradorAutoPreguntaOpcion<GeneradorAutoRespuestaQ3>> = {
    social: {
        key: 'social',
        label: 'Convencer, liderar, negociar o engañar',
        description: 'Prefieres influir en personas y situaciones.',
    },
    investigar: {
        key: 'investigar',
        label: 'Investigar, saber, planificar, teoría mágica',
        description: 'Te mueve entender y optimizar.',
    },
    explorar: {
        key: 'explorar',
        label: 'Explorar, percibir, sobrevivir, leer el entorno',
        description: 'Tu foco es la lectura del mundo y la anticipación.',
    },
    manitas: {
        key: 'manitas',
        label: 'Trampas, cerrajería, artesanía, ingeniería',
        description: 'Resuelves con técnica y manos.',
    },
};


export interface AsignacionCaracteristicas {
    Fuerza: number | null;
    Destreza: number | null;
    Constitucion: number | null;
    Inteligencia: number | null;
    Sabiduria: number | null;
    Carisma: number | null;
}

/** Lo que fija la campaña en el generador; `null`, lo que no limita. */
interface GeneradorCampanaRestriccionNormalizada {
    minimoSeleccionado: number | null;
    tablasPermitidas: number | null;
}

interface AplicarRestriccionCampanaGeneradorOptions {
    permitirOverride?: boolean;
}

/** Un método del selector del generador y si se puede elegir (la campaña puede no permitir las puntuaciones fijas). */
export interface MetodoGeneradorOpcion extends MetodoCaracteristicasInfo {
    disponible: boolean;
}

export interface GeneradorCaracteristicasState {
    /**
     * Tiradas o una serie fija (élite o corrientes; Guía del DM, pág. 169; fase 5, tanda 4). Un borrador de antes no lo
     * tiene: son tiradas.
     */
    metodo?: MetodoCaracteristicas;
    minimoSeleccionado: number;
    indiceMinimo: number;
    tiradasCache: number[][];
    tablasPermitidas: number;
    tablaSeleccionada: number | null;
    asignaciones: AsignacionCaracteristicas;
    origenesAsignacion: Record<CaracteristicaKey, number | null>;
    poolDisponible: number[];
}

export interface SeleccionVentajaState {
    id: number;
    idioma: IdiomaDetalle | null;
}

export interface PendienteOroState {
    tipo: 'Duplica_oro' | 'Aumenta_oro';
    origen: string;
}

export interface VentajasFlujoState {
    catalogoVentajas: VentajaDetalle[];
    catalogoDesventajas: VentajaDetalle[];
    catalogoHabilidades: HabilidadBasicaDetalle[];
    catalogoHabilidadesCustom: HabilidadBasicaDetalle[];
    catalogoIdiomas: IdiomaDetalle[];
    seleccionVentajas: SeleccionVentajaState[];
    seleccionDesventajas: SeleccionVentajaState[];
    puntosDisponibles: number;
    puntosGastados: number;
    puntosRestantes: number;
    hayDeficit: boolean;
    pendientesOro: PendienteOroState[];
    /** Los bonos de cada habilidad, por su clave (`habilidad-clave.ts`). */
    bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>;
    baseCaracteristicas: Record<CaracteristicaKey, number> | null;
    baseRaciales: RacialDetalle[];
    baseIdiomas: {
        Nombre: string;
        Descripcion: string;
        Secreto: boolean;
        Oficial: boolean;
        Origen?: string;
    }[];
}

export interface HabilidadesFlujoState {
    activa: boolean;
    origen: HabilidadesFlujoOrigen | null;
    returnStep: StepNuevoPersonaje | null;
    puntosTotales: number;
    puntosRestantes: number;
    nivelPersonajeReferencia: number;
    /** Las habilidades que son de clase solo en esta sesión, por su clave (`habilidad-clave.ts`). */
    classSkillTemporales: ClaveHabilidad[];
    /** Los rangos con los que entró cada habilidad en la sesión, por su clave: el suelo al bajar. */
    rangosIniciales?: Record<ClaveHabilidad, number>;
    /** En `companero_dg`, las habilidades del compañero que se reparten (con la forma de las del personaje). */
    habilidadesCompanero?: Personaje['Habilidades'] | null;
    /** En `companero_dg`, de qué mascota son (el compañero o, desde la tanda 8l, la montura); sin dato, el compañero. */
    mascotaDg?: MascotaConDg;
    /**
     * Las que cuestan 1 punto en esta sesión, por su clave: en un nivel de clase, las de esa clase y las que son de clase
     * siempre (MJ cap. 3, «Personajes multiclase»); en los DG raciales o de plantilla, las que son siempre de clase (las de
     * su criatura van en `classSkillTemporales`). `null` o ausente (el compañero, un borrador de antes): las `Clasea`.
     */
    deClaseEnLaSesion?: ClaveHabilidad[] | null;
}

export interface ConjurosCupoPendiente {
    total: number;
    porNivel: Record<number, number>;
}

export interface ConjurosSesionClaseObjetivo {
    id: number;
    nombre: string;
}

export interface ConjurosSesionStateEntrada {
    id: string;
    origen: string;
    claseObjetivo: ConjurosSesionClaseObjetivo;
    tipoLanzamiento: TipoLanzamientoConjuros;
    nivelLanzadorPrevio: number;
    nivelLanzadorActual: number;
    nivelMaxPoderAccesiblePsionico: number;
    seleccionManual: boolean;
    autoadicion: boolean;
    sinElegibles: boolean;
    cupoPendiente: ConjurosCupoPendiente;
    cupoInicial: ConjurosCupoPendiente;
    nivelesPorConjuro: Record<number, number>;
    elegiblesIds: number[];
    /**
     * Los homebrew que puede elegir una ficha oficial con «También homebrew» (elegir uno la vuelve homebrew, con su
     * confirmación). No cuentan para el cupo ni para lo que se añade solo; con la ficha ya homebrew están en `elegiblesIds`.
     */
    elegiblesHomebrewIds?: number[];
    seleccionadosIds: number[];
    autoadicionadosIds: number[];
    avisos: string[];
    /** El nivel de clase en que se abrió la sesión: el de sus conjuros (`niveles[].elecciones`). */
    nivel?: RefNivelTomado | null;
    /**
     * Los conjuros conocidos de más de una dote (Conocimiento de conjuros; reglas épicas, tanda 4b): la dote que los da. Su
     * cupo no hace falta llenarlo para cerrar la sesión (lo que falta queda pendiente) y cada conjuro se guarda con ella.
     */
    idDote?: number;
}

/** Los conjuros conocidos de más que le faltan por elegir de una dote en una clase (`conjurosDeDotesPendientes`). */
export interface ConjurosDeDotePendientes {
    dote: { id: number; nombre: string; };
    clase: Clase;
    pendientes: number;
}

/**
 * Los ids que se pueden elegir en una entrada de conjuros: los de `elegiblesIds` y, con `conHomebrew` (la ficha ya es
 * homebrew o pidió «También homebrew»), los de `elegiblesHomebrewIds`.
 */
export function idsElegiblesDeEntrada(entrada: ConjurosSesionStateEntrada | null | undefined, conHomebrew: boolean): number[] {
    return [...(entrada?.elegiblesIds ?? []), ...(conHomebrew ? entrada?.elegiblesHomebrewIds ?? [] : [])];
}

/**
 * Lo que queda por elegir de los conocidos de más de una dote (Conocimiento de conjuros; reglas épicas, tanda 4b), que no
 * hace falta elegir ya: «Conocimiento de conjuros (Hechicero): te quedan 2 por elegir; puedes dejarlos para más adelante.».
 * Lo usan el paso de conjuros de la creación y el de las sesiones (`app-conjuros-del-nivel`).
 */
export function mensajeConjurosDeDote(entrada: ConjurosSesionStateEntrada): string {
    const pendiente = Math.max(0, toInt(entrada.cupoPendiente?.total));
    const quien = `${entrada.origen} (${entrada.claseObjetivo.nombre})`;
    return pendiente > 0
        ? `${quien}: te quedan ${pendiente} por elegir; puedes dejarlos para más adelante.`
        : `${quien}: elegidos.`;
}

/** El lanzamiento racial de la raza elegida: la clase del catálogo (si está), su nombre y su nivel a su edad. */
interface LanzamientoRacialCreacion {
    clase: Clase | null;
    nombre: string;
    nivel: number;
}

export interface ConjurosFlujoState {
    activa: boolean;
    indiceEntradaActual: number;
    returnStep: StepNuevoPersonaje;
    entradas: ConjurosSesionStateEntrada[];
    avisos: string[];
}

interface ConjurosAccesoNivelesInfo {
    nivelesAccesibles: Set<number> | null;
    nivelesRecienDesbloqueados: Set<number>;
    nivelMaxPoderAccesiblePsionico: number;
    errores: string[];
}

export interface ToggleVentajaResult {
    toggled: boolean;
    selected: boolean;
    requiresIdiomaSelection: boolean;
    reason?: 'not_found' | 'max_reached';
}

export interface AplicacionClaseResultado {
    aplicado: boolean;
    razon?: string;
    evaluacion?: ClaseEvaluacionResultado;
    nivelAplicado?: number;
    advertencias?: string[];
    gruposOpcionalesPendientes?: ClaseGrupoOpcionalPendiente[];
    dominiosPendientes?: ClaseDominiosPendientes;
    aumentosClaseLanzadoraPendientes?: ClaseAumentoLanzadorPendiente[];
    /** El aumento de clase moldeadora del nivel cuya clase objetivo falta por elegir (hay más de una que moldea). */
    aumentoClaseMoldeadoraPendiente?: ClaseAumentoMoldeadorPendiente;
    /** Los conjuros diarios adicionales del nivel cuya clase y cuyo nivel de conjuro faltan por elegir. */
    conjurosAdicionalesPendientes?: ConjurosAdicionalesPendientes;
    /** Las aptitudes del nivel cuyo extra falta por elegir: el nivel no se aplica hasta que se elijan. */
    especialesExtraPendientes?: ClaseEspecialExtraPendiente[];
    especialesAplicados?: ClaseEspecialNivel[];
}

export interface EspecialidadMagicaPendiente {
    requiereArcano: boolean;
    requierePsionico: boolean;
    /**
     * La escuela de la que la clase es siempre especialista (`Conjuros.Escuela_especialista`): no se elige, solo sus
     * escuelas prohibidas. `null` si se elige (o no se especializa).
     */
    escuelaFija: ClaseEscuelaEspecialista | null;
}

export interface EspecialidadArcanaSeleccion {
    especializar: boolean;
    escuelaEspecialistaId: number | null;
    escuelasProhibidasIds: number[];
}

export interface EspecialidadPsionicaSeleccion {
    disciplinaEspecialistaId: number | null;
    disciplinaProhibidaId: number | null;
}

/** Un conjuro que el personaje puede añadir al libro de una clase, con su nivel para ella. */
export interface ConjuroAniadibleLibro {
    conjuro: Conjuro;
    nivel: number;
}

export interface EspecialidadMagicaSeleccion {
    arcana?: EspecialidadArcanaSeleccion;
    psionica?: EspecialidadPsionicaSeleccion;
}

export interface AumentoCaracteristicaPendiente {
    id: number;
    valor: number;
    origen: string;
    descripcion: string;
    /** El nivel de clase que lo da (el nivel en curso al registrarlo); `null` si no es de ningún nivel de clase. */
    nivel?: RefNivelTomado | null;
}

export interface AsignacionAumentoCaracteristica {
    idPendiente: number;
    caracteristica: Caracteristica;
}

/** `raza`: la dote adicional de la raza (`Dotes_adicionales`, el humano); `raza_dg`: la de sus DG raciales. */
/** Una dote que tienen todos los de la raza, con lo que se guarda de ella. */
interface DoteDeRaza {
    dote: Dote;
    idExtra: number;
    extra: string;
    origen: string;
    /** Si ya la tiene, elige otra en su lugar (`Otra_si_la_tiene`). */
    otraSiLaTiene?: boolean;
}

/** Dónde deja `aplicarModificadoresDote` lo que monta el recálculo de las ventajas. */
interface DestinoModificadoresDote {
    caracteristicasVarios: Record<CaracteristicaKey, { valor: number; origen: string; }[]>;
    bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>;
}

/**
 * El hueco de una dote pendiente: la de cada tres niveles (`nivel`), una adicional de una aptitud o de un rasgo
 * (`adicional`), la dote adicional épica de una clase (`epica`; reglas épicas, tanda 3), la de la raza (`raza`), la de los
 * DG raciales (`raza_dg`) o la del compañero animal (`companero`: la elige con sus DG, `dgCompanero`, juzgada como
 * criatura).
 */
export type DoteFuentePendiente = 'nivel' | 'adicional' | 'epica' | 'raza' | 'raza_dg' | 'companero' | 'familiar' | 'montura';

/**
 * Las mascotas que eligen algo con sus DG adicionales (rangos, dotes y mejoras de característica): el compañero animal y,
 * desde la tanda 8l, la montura (contrato: «Las dotes y las mejoras que elige el compañero» y el bloque `montura`). La
 * dote pendiente de cada una lleva su `fuente` («companero» o «montura») y su DG (`dgCompanero`).
 */
export type MascotaConDg = 'companero' | 'montura';

/** Si la fuente de una dote pendiente es la de una mascota que elige con sus DG (el compañero o la montura). */
export function esFuenteDeMascotaConDg(fuente: DoteFuentePendiente | null | undefined): fuente is MascotaConDg {
    return fuente === 'companero' || fuente === 'montura';
}

/** El hueco que se guarda de una dote elegida en una pendiente de esa fuente (`niveles[].elecciones[].hueco`). */
export function huecoDeLaFuente(fuente: DoteFuentePendiente): HuecoDote | undefined {
    if (fuente === 'raza' || fuente === 'raza_dg')
        return 'raza';
    // Las del compañero y la montura (sus DG) y las copias que da la tabla del familiar no son de un hueco de dote del personaje.
    return esFuenteDeMascotaConDg(fuente) || fuente === 'familiar' ? undefined : fuente;
}

/**
 * Un cambio de la ficha que no pasa por el motor, para juzgar con él las dotes que da a elegir (`contextoDeDotesConElCambio`;
 * el intercambio de niveles, `cambioParaLasDotes`): el ataque base, los niveles de las clases que cambian, los niveles de
 * después y las dotes y aptitudes que se van y entran.
 */
export interface CambioDeLaFichaParaLasDotes {
    ataqueBase: string;
    clases: Array<{ id: number; nombre: string; nivel: number; }>;
    niveles: ReadonlyArray<PersonajeCreateNivelDto>;
    quitaDotes: number[];
    poneDotes: Array<{ id: number; nombre: string; idExtra: number; origen: string; }>;
    quitaEspeciales: number[];
    poneEspeciales: Array<{ id: number; nombre: string; idExtra: number; }>;
}

/** El registro de niveles del motor (`Orden_niveles`) desde los `niveles` de una ficha, con sus elecciones y su marca épica. */
function ordenDeNivelesDeLaEntrada(niveles: ReadonlyArray<PersonajeCreateNivelDto>): NivelTomado[] {
    return niveles.map((n) => ({
        idClase: toInt(n?.idClase), nivelClase: toInt(n?.nivelClase),
        ...(toInt(n?.idNivelSustitucion) > 0 ? { idNivelSustitucion: toInt(n?.idNivelSustitucion) } : {}),
        elecciones: (n?.elecciones ?? []).map((e) => ({ ...e })),
        // La marca de nivel épico que tiene guardada (reglas épicas, tanda 1): la conserva.
        ...(typeof n?.epico === 'boolean' ? { epico: n.epico } : {}),
    }));
}

export type DoteEstadoPendiente = 'pendiente' | 'resuelta' | 'omitida';
export type EstadoElegibilidadDote = 'eligible' | 'blocked_failed' | 'blocked_unknown';

/**
 * Una elección más de un grupo opcional de rasgos de su raza que da la progresión de un rasgo y aún no ha hecho (el
 * segundo sigilo de poder del iluminiano a 2.º nivel): los rasgos de ese grupo que todavía no tiene.
 */
export interface EleccionRacialPendiente {
    clave: string;
    grupo: number;
    /** «Sigilos de poder (iluminiano), a nivel 2». */
    origen: string;
    opciones: RacialDetalle[];
    /** Si es una elección entre varios rasgos que le da otro (`Alternativa`), el nombre de ese: el `Origen` del que elija. */
    dueno?: string;
    /** Cuándo toca cada opción, por su id (`Condicion`). */
    condiciones?: Record<number, string>;
}

/** Un paso del reparto de los rangos de la corrección (`pasosDelRepartoDeRangos`). */
export interface PasoRepartoRangos {
    tipo: 'raza_dg' | 'plantilla_dg' | 'clase';
    /** En un nivel de clase, su índice en `Orden_niveles`. */
    indice: number | null;
    etiqueta: string;
    /** Su nivel de personaje (DG incluidos, sin los pasos raciales sin DG): el tope de los rangos es este + 3. */
    nivelPersonaje: number;
}

export interface DotePendienteState {
    id: number;
    fuente: DoteFuentePendiente;
    origen: string;
    tipoPermitido: string | null;
    estado: DoteEstadoPendiente;
    nivelProgresion?: number | null;
    /** El nivel de clase que la da (el nivel en curso al registrarla); `null` en las de los DG raciales o de plantilla. */
    nivel?: RefNivelTomado | null;
    /**
     * En la corrección de la ficha, la que sustituye a una dote quitada: el origen de la quitada (el mismo hueco) y el
     * índice de su nivel en `Orden_niveles`, con cuyo estado se evalúan los prerrequisitos de las candidatas.
     */
    origenFijo?: string | null;
    alNivel?: number | null;
    /**
     * El contexto ya hecho con el que se juzgan sus candidatas (`contextoDeDotesConElCambio`: el intercambio de niveles, con
     * la ficha de después del cambio); sin él, el del personaje (en `alNivel`, si lo tiene).
     */
    contexto?: DoteEvaluacionContexto | null;
    /** La del compañero animal o la montura (`fuente` «companero» o «montura»): el DG total en que la gana. */
    dgCompanero?: number | null;
    /**
     * La dote elegida en ella, si solo cumplía sus prerrequisitos con lo que dará la mascota que aún se va a elegir en ese
     * nivel (`contarConLasMascotasPorElegir`): si no la elige, se devuelve (`devolverDotesQueContabanConLaMascota`).
     */
    contabaConLaMascota?: { idDote: number; idExtra: number; extra: string; origen: string; } | null;
    /**
     * La de una aptitud con `Extra_arma_deidad` (la dote adicional del templario pío; B18 (3)): una dote que se elige con un
     * arma solo se puede elegir con la predilecta de su deidad. Sin deidad (o sin arma), con ninguna.
     */
    conArmaDeidad?: boolean;
    /**
     * La de la raza por su nivel de lanzador (`Raza.Dotes_por_nivel_lanzador`: la Capacidad de conjuros mejorada de los
     * dragones épicos; reglas épicas, tanda 4): solo esa dote.
     */
    soloDote?: { Id: number; Nombre: string; } | null;
    /**
     * La que se elige en lugar de una de la tabla que ya tenía, con `Otra_que_la_pida` (*Combate con dos armas* del guerrero de
     * las púas): solo las que tienen esa entre sus prerrequisitos.
     */
    quePida?: { Id: number; Nombre: string; } | null;
    /** De dónde sale la dote única de `soloDote`, para el motivo del selector; sin él, la raza por su nivel de lanzador. */
    soloDotePor?: string | null;
    /**
     * La de una aptitud con su lista cerrada de dotes (`listaDeDotesDeLaAptitud`; tanda 8g, dictamen B): solo una de ellas
     * (con el extra de su fila, si lo fija), cuyos prerrequisitos cumpla. Sustituye al tipo de dote.
     */
    listaDotes?: EspecialDoteDeLista[] | null;
}

/** Las dotes de quien elige (el personaje o su compañero animal), para no repetirlas. */
interface SujetoDeDotes {
    contextuales: DoteContextual[];
    legacy: Array<{ Nombre?: string; Extra?: string; }>;
    companero: CompaneroMonstruoDetalle | null;
}

export interface DoteEvaluacionResultado {
    estado: EstadoElegibilidadDote;
    razones: string[];
    advertencias: string[];
}

export interface DoteExtraOpcion {
    Id: number;
    Nombre: string;
    /** Su `Id` es un arma natural de la criatura, no un arma del catálogo (Soltura con un arma con su mordisco; F24). */
    Arma_natural?: boolean;
    /**
     * El nivel del espacio de conjuro que da en la clase de su `Id` (Capacidad de conjuros mejorada; reglas épicas, tanda
     * 4): una opción por clase y nivel.
     */
    Nivel_espacio_conjuro?: number;
    /** Lo que da ese extra, para quien lo elige (`DoteExtraItem.Detalle`: los tipos de dragón). */
    Detalle?: string;
}

/**
 * Si la opción es esa: el mismo id y la misma familia (un arma natural y un arma con el mismo id no son la misma) y, si se
 * da `nivelEspacioConjuro`, el mismo nivel del espacio de conjuro.
 */
export function esLaOpcionDeExtra(opcion: DoteExtraOpcion | null | undefined, idExtra: number, armaNatural = false,
    nivelEspacioConjuro?: number | null): boolean {
    return toNumber(opcion?.Id) === toNumber(idExtra) && (opcion?.Arma_natural === true) === armaNatural
        && (nivelEspacioConjuro === undefined || (opcion?.Nivel_espacio_conjuro ?? null) === nivelEspacioConjuro);
}

export interface DoteSelectorCandidato {
    dote: Dote;
    evaluacion: DoteEvaluacionResultado;
    repeticionValida: boolean;
    restringidaPorTipo: boolean;
    requiereExtra: boolean;
    extrasDisponibles: DoteExtraOpcion[];
}

export interface RegistroFamiliarResultado {
    registrado: boolean;
    razon?: string;
    familiarAgregado?: FamiliarMonstruoDetalle;
    /** Las dotes que gana el amo con su familiar (Alerta). */
    dotesAgregadasIds: number[];
    /** Las aptitudes que ganan el amo y el familiar por el nivel del amo. */
    especialesAgregadosIds: number[];
    /** El nivel del amo: el de la tabla del familiar. */
    nivel: number;
}

export interface RegistroCompaneroResultado {
    registrado: boolean;
    razon?: string;
    companeroAgregado?: CompaneroMonstruoDetalle;
    /** Las dotes adicionales que gana el compañero por su nivel (Ataque múltiple, si la cumple). */
    dotesAgregadasIds: number[];
    /** Las aptitudes que ganan el amo y el compañero por su nivel. */
    especialesAgregadosIds: number[];
    /** La fila de la tabla del compañero que le toca (`GET /companeros/progresion`). */
    bonosAplicados: CompaneroBonosNivel;
    /** Su nivel efectivo de druida más el ajuste de su fila de la lista: la fila de la tabla. */
    nivelTabla: number;
}

export interface DoteSeleccionConfirmada {
    idDote: number;
    idExtra: number;
    extra: string;
    /** El extra es un arma natural (`DoteExtraOpcion.Arma_natural`; se guarda con `extraArmaNatural`). */
    extraArmaNatural?: boolean;
    /** El nivel del espacio de conjuro (`DoteExtraOpcion.Nivel_espacio_conjuro`; se guarda con `nivelEspacioConjuro`). */
    nivelEspacioConjuro?: number;
}

export interface ClaseOpcionInternaPendiente {
    clave: string;
    tipo: 'dote' | 'especial';
    nombre: string;
    descripcion: string;
    extra: string;
    idInterno: number;
    idEspecialRequerido: number;
    idDoteRequerida: number;
    /** Si no se puede elegir por el alineamiento del personaje (los prerrequisitos de actitud de la aptitud). */
    bloqueada?: boolean;
    /** Por qué no se puede elegir («No cumple: Cualquier alineamiento bueno»). */
    motivo?: string;
}

export interface ClaseGrupoOpcionalPendiente {
    grupo: number;
    opciones: ClaseOpcionInternaPendiente[];
}

export type SeleccionOpcionalesClase = Record<number, string>;
export type SeleccionDominiosClase = Array<number | string>;

/**
 * Una aptitud o una dote del siguiente nivel de la clase cuyo extra se elige al tomarla: su fila de la tabla de la clase
 * lleva el extra comodín «Elegir» (`Extra_comodin: "elegir"`; el elemento de la senda del asenda, el gran arcano del
 * archimago, la Soltura con una habilidad del anacoreta de las nubes). Las opciones de una aptitud son los `Extras` del
 * especial (`GET /clases/habilidades/<id>`, ver `extrasElegiblesEspecial`); las de una dote las trae `opciones`
 * (`opcionesDeExtraDeDote`, sin los extras con los que ya la tiene).
 */
export interface ClaseEspecialExtraPendiente {
    /** La fila de la tabla del nivel; con ella se manda la elección (`SeleccionExtrasEspecialesClase`). */
    clave: string;
    /** El especial de la aptitud; 0 en una dote. */
    idEspecial: number;
    nombre: string;
    /** Solo en una dote: los extras que se pueden elegir. */
    opciones?: Array<{ id: number; nombre: string; }>;
    /** La clase del nivel: los extras ya elegidos que cuentan son los de esa clase (E1 de la revisión del máster de la 8x). */
    idClase?: number;
    /** Con «Elegir» de varias elecciones (`Elecciones`, tanda 8x), cuál es (desde 1) y cuántas pide la fila. */
    eleccion?: number;
    elecciones?: number;
    /** El nivel de la clase en que se elige: con él, el tope del mismo extra (`Repite_mismo_extra_cada_niveles`, tanda 8z). */
    nivel?: number;
}

export interface SeleccionExtraEspecial {
    idExtra: number;
    extra: string;
    /** La energía que da el extra (tanda 8y: el aire de la especialidad elemental, electricidad); sin el campo, no se sabe. */
    energia?: { Id: number; Nombre: string; } | null;
}

/**
 * Una fila de la tabla de una clase en un nivel (una dote o una aptitud), con su grupo opcional (0, obligatoria) y sus
 * requisitos internos (`id_interno` de otra fila de la tabla): lo que lee el reciclaje de un rasgo de clase.
 */
export interface FilaDeTablaDeClase {
    tipo: 'dote' | 'especial';
    grupo: number;
    /** El id de la dote o de la aptitud. */
    id: number;
    nombre: string;
    /** 0 sin extra. */
    idExtra: number;
    extra: string;
    /** Si su extra se elige al tomarla («Elegir»). */
    elegir: boolean;
    /** Con «Elegir», cuántos extras distintos elige (`Elecciones`, tanda 8x: las dos energías del brujo arcano); 1 si no. */
    elecciones: number;
    /** Una aptitud que da a elegir una dote (`Otorga_dote`), y de qué tipo (`null`, de cualquiera). */
    otorgaDote: boolean;
    tipoDeDote: string | null;
    /** Con `otorgaDote`, su lista cerrada de dotes (`listaDeDotesDeLaAptitud`), solo si la tiene. */
    listaDotes?: EspecialDoteDeLista[];
    /** Una aptitud que deja elegir un enemigo predilecto (`Otorga_enemigo_predilecto`). */
    otorgaEnemigoPredilecto: boolean;
    /** La aptitud se puede tener otra vez (`Repetible`: la de los conjuros del siervo, una por nivel); sin él, no. */
    repetible?: boolean;
    idInterno: number;
    idEspecialRequerido: number;
    idDoteRequerida: number;
    /** Por qué no la permite su alineamiento (los prerrequisitos de actitud de una aptitud); `null` si la permite. */
    motivoActitud: string | null;
    /**
     * Es la aptitud que pide un aumento de lanzador del nivel (`Id_especial_requerido`; tanda 10, los siervos de Orcus y de
     * Demogorgon): su grupo se recicla con el aumento (`aumentoDeLanzadorQuePideUnaAptitud`; E5 de la revisión de la tanda 10).
     */
    decideAumentoLanzador?: boolean;
}

/**
 * Lo que cambia en el motor al reciclar un rasgo de clase, fila a fila: una aptitud o una dote de un nivel de la clase que
 * sale (`quita`) o entra (`pone`), con su `id_interno` de la tabla (0 si no es de una fila: la dote elegida con la aptitud).
 */
/**
 * El aumento de clase lanzadora de un nivel que pide una aptitud de su tabla (`Id_especial_requerido`; los siervos de Orcus y
 * de Demogorgon), para reciclar su grupo (E5 de la revisión del máster de la tanda 10): su posición en el nivel
 * (`indiceAumento`), el `id_interno` de la aptitud que lo pide, a qué clase va ahora (0 si no lo tiene) y las clases
 * lanzadoras a las que podría ir.
 */
export interface AumentoDeLanzadorDelNivel {
    indice: number;
    requerido: number;
    idClaseObjetivo: number;
    opciones: Array<{ idClase: number; nombre: string; }>;
}

export interface CambioDeRasgoEnElMotor {
    nivelClase: number;
    tipo: 'especial' | 'dote';
    /**
     * `idClase`, en una aptitud: la clase con la que se eligió su extra (C1 de la revisión del máster de la 8x). En `quita`,
     * sale la de esa clase (0: la que no guarda clase; sin él, cualquiera); en `pone`, entra con ella (sin él o 0, sin clase).
     */
    quita: { id: number; idExtra: number; origen?: string; idInterno: number; idClase?: number; } | null;
    pone: {
        id: number; idExtra: number; nombre: string; extra: string; origen?: string; idInterno: number; idClase?: number;
        /** La energía que da el extra que entra (tanda 8y, C2 de la revisión del máster): cuenta en sus resistencias. */
        energia?: { Id: number; Nombre: string; } | null;
    } | null;
    /** La aptitud que sale la sigue dando otro nivel (la dote adicional del mago a 5 y a 10): se queda en su lista. */
    conservar?: boolean;
    /**
     * La clase de cuyo nivel es el cambio, si no es la del hueco: la expulsión del sacerdote de guerra que cambia con la
     * conversión espontánea del clérigo (tanda 11). Sin él, la del hueco.
     */
    idClaseDelNivel?: number;
}

/** El extra elegido para cada aptitud de `ClaseEspecialExtraPendiente`, por su `clave`. */
export type SeleccionExtrasEspecialesClase = Record<string, SeleccionExtraEspecial>;

export interface ClaseDominioPendiente {
    id: number;
    nombre: string;
    oficial: boolean;
}

export interface ClaseDominiosPendientes {
    cantidad: number;
    opciones: ClaseDominioPendiente[];
}

export interface IdiomasPendientesPostClase {
    cantidad: number;
    motivo: string;
}

export interface ClaseAumentoLanzadorOpcion {
    idClase: number;
    nombreClase: string;
    tipoLanzamiento: TipoLanzamientoConjuros;
}

export interface ClaseAumentoLanzadorPendiente {
    indice: number;
    descripcion: string;
    opciones: ClaseAumentoLanzadorOpcion[];
}

export interface ClaseAumentoLanzadorSeleccion {
    indice: number;
    objetivo: ClaseAumentoLanzadorOpcion;
}

export type SeleccionAumentosClaseLanzadora = Array<number | string>;

/** El aumento de clase moldeadora de un nivel: su nombre y las clases moldeadoras del personaje que lo pueden recibir. */
export interface ClaseAumentoMoldeadorPendiente {
    descripcion: string;
    opciones: { idClase: number; nombreClase: string; }[];
}

interface ClaseNivelOpcionInterna {
    tipo: 'dote' | 'especial';
    clave: string;
    grupoOpcional: number;
    nombre: string;
    descripcion: string;
    extra: string;
    idInterno: number;
    idEspecialRequerido: number;
    idDoteRequerida: number;
    doteNivel: ClaseDoteNivel | null;
    especialNivel: ClaseEspecialNivel | null;
}

interface ResolucionOpcionalesNivelClase {
    obligatoriasDote: ClaseDoteNivel[];
    obligatoriasEspecial: ClaseEspecialNivel[];
    seleccionadasDote: ClaseDoteNivel[];
    seleccionadasEspecial: ClaseEspecialNivel[];
    gruposPendientes: ClaseGrupoOpcionalPendiente[];
    advertencias: string[];
}

interface ResolucionAumentosClaseLanzadora {
    selecciones: ClaseAumentoLanzadorSeleccion[];
    pendientes: ClaseAumentoLanzadorPendiente[];
    advertencias: string[];
}

export interface EstadoFlujoNuevoPersonaje {
    pasoActual: StepNuevoPersonaje;
    modalCaracteristicasAbierto: boolean;
    caracteristicasGeneradas: boolean;
    generador: GeneradorCaracteristicasState;
    plantillas: PlantillasFlujoState;
    ventajas: VentajasFlujoState;
    habilidades: HabilidadesFlujoState;
    conjuros: ConjurosFlujoState;
}

export interface PlantillasFlujoState {
    disponibles: Plantilla[];
    seleccionadas: Plantilla[];
    confirmadasIds: number[];
    otorgadasRazaIds: number[];
    otorgadasRazaPendientes: RazaPlantillaReferencia[];
    retornoFinNivelPendiente: boolean;
    tipoCriaturaSimulada: {
        Id: number;
        Nombre: string;
    };
    licantropiaActiva: boolean;
    heredadaActiva: boolean;
}

interface NuevoPersonajeDraftEstadoFlujoV1 {
    pasoActual: StepNuevoPersonaje;
    caracteristicasGeneradas: boolean;
    generador: GeneradorCaracteristicasState;
    plantillas: {
        seleccionadas: Plantilla[];
        confirmadasIds: number[];
        otorgadasRazaIds?: number[];
        otorgadasRazaPendientes?: RazaPlantillaReferencia[];
        retornoFinNivelPendiente: boolean;
        tipoCriaturaSimulada: {
            Id: number;
            Nombre: string;
        };
        licantropiaActiva: boolean;
        heredadaActiva: boolean;
    };
    ventajas: {
        seleccionVentajas: SeleccionVentajaState[];
        seleccionDesventajas: SeleccionVentajaState[];
        baseCaracteristicas?: Record<CaracteristicaKey, number> | null;
        baseRaciales?: RacialDetalle[];
        baseIdiomas?: {
            Nombre: string;
            Descripcion: string;
            Secreto: boolean;
            Oficial: boolean;
            Origen?: string;
        }[];
    };
    habilidades: HabilidadesFlujoState;
    conjuros: ConjurosFlujoState;
}

/**
 * Lo que quita del motor un nivel perdido (`dotesSinPrerrequisitosTrasPerder`, `perderNivelEnElMotor`): un nivel menos de
 * su clase, el ataque base de después, la característica que baja su incremento, sus rangos y sus dotes.
 */
export interface CambiosDePerdidaDeNivel {
    idClase?: number | null;
    ataqueBase?: string | null;
    /** Las características que bajan: la del incremento y las que subían las aptitudes que se van (`caracteristicasQueBajan`). */
    caracteristicas?: ReadonlyArray<{ clave: Caracteristica; menos: number; }>;
    rangos?: ReadonlyArray<{ idHabilidad: number; idExtra: number; rangos: number; }>;
    dotesQuitadas?: ReadonlyArray<{ idDote: number; idExtra: number; }>;
}

/**
 * Lo que había antes de un nivel de dragón (`tomarNivelDeDragon`), para sus puntos de habilidad
 * (`iniciarDistribucionHabilidadesDelNivelDeDragon`): sus DG raciales y su modificador de Inteligencia antes y después del
 * cambio de categoría (sin los incrementos que elija con ese nivel).
 */
export interface NivelDeDragonTomado {
    dgsAntes: number;
    modInteligenciaAntes: number;
    modInteligenciaTrasLaCategoria: number;
}

/** Lo que necesita `iniciarSubidaDesdeFicha`. */
export interface DatosSubidaDesdeFicha {
    /** La ficha de ahora (`PersonajeService.fichaDeApi` de la de la sesión abierta). */
    personaje: Personaje;
    /** La `entrada` de la sesión abierta: el cuerpo del alta con sus `niveles`. */
    entrada: PersonajeCreateRequestDto | null;
    /** La raza del catálogo (la de la ficha si no llega) y su base, si es mutada. */
    raza?: Raza | null;
    razaBase?: Raza | null;
    /** La raza del catálogo de su cuerpo, si no es el de la suya. */
    cuerpo?: Raza | null;
    /** Sus plantillas, del catálogo (cuentan para los DG y el NEP). */
    plantillas?: Plantilla[];
    /**
     * Los niveles que ha perdido (`nivelesPerdidos` de la sesión, fase 7): uno de otra clase, perdido después de empezar
     * una con restricción de multiclase, la cierra igual (*Manual del jugador*, pág. 55).
     */
    nivelesPerdidos?: Array<Pick<NivelPerdido, 'idClase' | 'ordenConocido' | 'clasesAnteriores'>>;
}

/** El intercambio de un conjuro conocido en el nivel en curso (`getIntercambioConjurosDelNivel`). */
export interface IntercambioConjurosNivel {
    clase: { id: number; nombre: string; };
    /** El nivel de conjuro más alto que lanza y cuántos por debajo tiene que estar el que olvida. */
    nivelMaximo: number;
    margen: number;
    olvidables: Array<{ conjuro: Conjuro; nivel: number; }>;
    candidatos: (nivelConjuro: number) => Conjuro[];
}

interface NuevoPersonajeDraftV1 {
    version: 1;
    uid: string;
    updatedAt: number;
    personaje: Personaje;
    razaSeleccionada: Raza | null;
    razaBaseSeleccionada: Raza | null;
    estadoFlujoPersistible: NuevoPersonajeDraftEstadoFlujoV1;
    dotesPendientes: DotePendienteState[];
    secuenciaDotePendiente: number;
    dotesProgresionConcedidas: number;
    dotesExtraRazaConcedidas: number;
    dotesAdicionalesRazaConcedidas?: number;
    /** Las dotes de la raza por su nivel de lanzador ya concedidas (`dotesPorNivelLanzadorDeRaza`). */
    dotesPorNivelLanzadorConcedidas?: number;
    /** Las dotes de la progresión de los raciales ya concedidas (`DoteDeProgresion.Clave`). */
    dotesProgresionRacialConcedidas?: string[];
    /** Las elecciones de un grupo opcional de la progresión ya hechas (`EleccionDeProgresion.Clave`). */
    eleccionesProgresionRacialConcedidas?: string[];
    /** Los rasgos opcionales de la raza elegida (los de cada grupo, antes de elegir), para esas elecciones. */
    racialesOpcionalesRaza?: RacialDetalle[];
    /** Los rasgos elegidos con esas elecciones (el segundo sigilo de poder del iluminiano). */
    racialesElegidosPorProgresion?: RacialDetalle[];
    /** Las dotes de los rasgos ganados por la progresión ya añadidas (`racial:dote:extra`). */
    dotesRasgosGanadosConcedidas?: string[];
    dgsCompaneroRepartidos?: number;
    /** Si ya se repartieron las habilidades y la dote del DG racial único al terminar sin clases. */
    dgRacialSinClasesRepartido?: boolean;
    /** De dónde es de clase cada habilidad (`habilidadesDeClasePorOrigen`). */
    habilidadesDeClasePorOrigen?: Record<string, ClaveHabilidad[]>;
    aumentosPendientesCaracteristica: AumentoCaracteristicaPendiente[];
    aumentosProgresionConcedidos: number;
    secuenciaAumentoPendiente: number;
    bonusNivelLanzadorPorClase: Record<string, number>;
    nivelLanzamientoRacialAplicado?: number;
    idiomasInicialesConcedidos?: boolean;
    clasesCerradasPorMulticlase?: string[];
    progresionLanzadorSelecciones?: PersonajeProgresionLanzadorSeleccionDto[];
    /** `clase|id` (`claveIdInterno`); los números sueltos, de los borradores de antes, valen para cualquier clase. */
    idsEspecialesInternosActivos: (string | number)[];
    idsDotesInternosActivos: (string | number)[];
    conjurosSesionPlaceholderPorId: Record<number, Conjuro>;
    /** El nivel de clase en curso (`nivelEnCurso`), para apuntar lo que se elija después de restaurar. */
    nivelEnCurso?: RefNivelTomado | null;
}

export interface NuevoPersonajeDraftResumen {
    uid: string;
    updatedAt: number;
    personajeId: number;
    nombre: string;
    pasoActual: StepNuevoPersonaje;
    caracteristicasGeneradas: boolean;
}

const NUEVO_PERSONAJE_DRAFT_VERSION = 1;
const NUEVO_PERSONAJE_DRAFT_STORAGE_PREFIX = 'fichas35.nuevoPersonaje.draft.v1.';
const NUEVO_PERSONAJE_DRAFT_AUTOSAVE_MS = 1200;
const NUEVO_PERSONAJE_DRAFT_DEBOUNCE_MS = 300;

/** El nivel del conjuro en la lista de la clase (`Nivel_clase`, por su id o su nombre); −1 si no está. */
export function nivelDelConjuroEnLaClase(conjuro: Conjuro | null | undefined, clase: { id: number; nombre: string; }): number {
    if (!conjuro)
        return -1;
    const nombre = normalizarTexto(clase.nombre);
    return nivelesDeClaseDelConjuro(conjuro).find((n) => n.id === toInt(clase.id) || n.nombre === nombre)?.nivel ?? -1;
}

/** Si un conjuro conocido del personaje es de esa clase (su origen, `claseNorm` normalizado); sin origen, cuenta para todas. */
export function esConjuroDeLaClase(conjuro: Conjuro, claseNorm: string): boolean {
    const origenClase = normalizarTexto(claseDelConocido(conjuro));
    return origenClase.length < 1 || origenClase === claseNorm;
}

/** El nombre de la clase por la que sabe el conjuro conocido (`Clase_origen` u `Origen_clase`), o '' si no lo dice. */
export function claseDelConocido(conjuro: Conjuro | null | undefined): string {
    return `${(conjuro as Record<string, any> | null | undefined)?.['Clase_origen'] ?? (conjuro as Record<string, any> | null | undefined)?.['Origen_clase'] ?? ''}`;
}

/** Una copia del conjuro del catálogo como conocido de esa clase (su origen, el que lee `esConjuroDeLaClase`). */
export function conocidoDeLaClase(conjuro: Conjuro, clase: string): Conjuro {
    return { ...JSON.parse(JSON.stringify(conjuro)), Clase_origen: clase, Origen_clase: clase } as Conjuro;
}

/**
 * La dote que da el conjuro conocido (`Id_dote`, el `idDote` de la entrada: uno de los de más de Conocimiento de conjuros;
 * reglas épicas, tanda 4b), o 0 si no sale de una dote.
 */
export function doteDelConjuro(conjuro: Conjuro | null | undefined): number {
    return Math.max(0, toInt((conjuro as Record<string, any> | null | undefined)?.['Id_dote']));
}

/** «Crear PNJ con clases» del detalle de un monstruo (fase 5, tanda 3b): la raza enlazada con la que empieza el PNJ. */
export interface InicioPnjDeRaza {
    idRaza: number;
    nombre: string;
    /** Los DG raciales a los que avanza, si ya se eligieron (fase 5, tanda 5b); sin ellos, se eligen en la vista previa. */
    dgs?: number | null;
}

@Injectable({
    providedIn: 'root'
})
export class NuevoPersonajeService {
    private visibilidadPorDefectoPersonajes = false;
    private inicioPedido: InicioPnjDeRaza | null = null;
    private readonly iniciosPedidosSubject = new Subject<void>();
    /** Avisa a «Nuevo personaje» ya abierto de un inicio pedido (`pedirInicioPnjDeRaza`). */
    readonly iniciosPedidos$: Observable<void> = this.iniciosPedidosSubject.asObservable();
    private personajeCreacion: Personaje = this.crearPersonajeBase();
    private razaSeleccionada: Raza | null = null;
    /** Lo que su raza suma a la CA sin tipo; `null` hasta que se aplican su raza y sus plantillas (la ficha guardada ya lo lleva todo). */
    private caVariosDeLaRaza: number | null = null;
    /** La armadura natural que una de sus plantillas convierte en desvío (el telzhor). */
    private desvioDeArmaduraNatural = 0;
    private razaBaseSeleccionadaCompleta: Raza | null = null;
    private catalogoTiposCriatura: TipoCriatura[] = [];
    /** Las progresiones de ataque base y salvaciones (`GET /clases/catalogos/progresion`): las de los DG de una plantilla. */
    /** Los subtipos con su ajuste de nivel (el NEP lo suma). */
    private catalogoSubtipos: SubtipoResumen[] = [];
    /** El catálogo de subtipos (con lo que incluye cada tipo: `Incluido_en_tipo`), para la identidad de otras pantallas. */
    get CatalogoSubtipos(): readonly SubtipoResumen[] {
        return this.catalogoSubtipos;
    }
    /** La tabla del compañero animal y lo que da cada nivel (`GET /companeros/progresion`); `null` sin cargar. */
    private progresionCompanero: CompaneroProgresion | null = null;
    /** Los trucos y los fines de Trato con animales (`GET /trucos` o su caché): los adicionales del compañero. */
    private catalogoTrucos: Truco[] = [];
    private manualesDeLaCampana: ManualesDeLaCampana | null = null;
    /** Las tablas del familiar y lo que sigue cada pseudoplantilla (`GET /familiares/progresion`); `null` sin cargar. */
    private progresionFamiliar: FamiliarProgresion | null = null;
    /** Las tablas de la montura (`GET /monturas/progresion`; tanda 8k): sin ellas, la montura no se pone al día. */
    private progresionMontura: MonturaProgresion | null = null;
    /** Las criaturas del catálogo de la montura, para las listas que cierra una aptitud (`listasQueCierran`). */
    private catalogoMonturas: MonturaDelPersonaje[] = [];
    /** Las caras de los tipos de dado del catálogo: la escalera de los cambios de dado de las plantillas. */
    private escaleraDados: number[] = [];
    /** La tabla 9-1 de la carga por Fuerza y los tamaños con sus multiplicadores (`GET /capacidades-carga`, `/tamanos`). */
    private tablaCarga: FilaCapacidadCarga[] = [];
    private catalogoTamanos: Tamano[] = [];
    private catalogoClases: Clase[] = [];
    private capacidadEsencia: CapacidadEsencia[] = [];
    private catalogoFusiones: Fusion[] = [];
    private catalogoChakras: Chakra[] = [];
    /** Las energías (`setCatalogoEnergias`): las de una dote de energía que no lista las suyas. */
    private catalogoEnergias: { Id: number; Nombre: string; }[] = [];
    private catalogoDotes: Dote[] = [];
    private catalogoArmasDotes: { Id: number; Nombre: string; }[] = [];
    private catalogoArmadurasDotes: Array<{ Id: number; Nombre: string; Es_escudo?: boolean; }> = [];
    private catalogoGruposArmasDotes: { Id: number; Nombre: string; }[] = [];
    /** Las armas con su tipo y los grupos con el tipo que cubren: para expandir la competencia con un grupo (MJ cap. 5). */
    private catalogoArmasConTipo: ElementoConTipoArma[] = [];
    private catalogoGruposArmasConTipo: ElementoConTipoArma[] = [];
    /**
     * Las aptitudes del catálogo que dan competencias (`Competencias` del especial), por su id: las de las que tiene el
     * personaje cuentan aunque no vengan de una clase (tanda 8u, E5 de la revisión del máster de la 8s). Solo las que dan
     * alguna: se mira por id, sin recorrer el catálogo en cada cálculo.
     */
    private especialesConCompetencias = new Map<number, Record<string, any>>();
    /**
     * Las aptitudes del catálogo que dan un subtipo (el suyo, `Subtipo`, o el de un extra, `Extras[].Subtipo` con
     * `Subtipo_del_extra_de`), por su id: sus vulnerabilidades a la energía (tanda 8z, `recalcularVulnerabilidadesEnergia`).
     */
    private aptitudesConSubtipo = new Map<number, AptitudConSubtipo>();
    /** Las velocidades de la progresión de sus rasgos en el último recálculo, para las que son la terrestre. */
    private velocidadesComoTerrestre: ResultadoProgresionRacial['velocidades'] = {};
    /** `catalogoArmasDeSuRaza` de la última raza y el último catálogo (se recalcula si cambia alguno). */
    private armasDeSuRaza: { catalogo: ElementoConTipoArma[]; raza: unknown; armas: ElementoConTipoArma[]; } | null = null;
    private catalogoGruposArmadurasDotes: { Id: number; Nombre: string; }[] = [];
    private catalogoEscuelasDotes: { Id: number; Nombre: string; }[] = [];
    private catalogoConjuros: Conjuro[] = [];
    /** Las dotes que pide cada descriptor de conjuro ([Incarnum]: Moldear conjuros de incarnum), de la caché de descriptores. */
    private dotesPorDescriptor: DotesPorDescriptor = new Map();
    /** La actitud de cada descriptor de alineamiento (los conjuros opuestos al alineamiento, sin mirar su nombre). */
    private actitudPorDescriptor = new Map<number, number>();
    private conjurosSesionPlaceholderPorId: Record<number, Conjuro> = {};
    private catalogoDominios: DominioDetalle[] = [];
    /** Las candidatas de los dominios de su lanzamiento racial que se le ofrecieron al elegirlos (`dominiosRacialesPorRevisar`). */
    private dominiosRacialesOfrecidos: number[] | null = null;
    private catalogoRegiones: RegionDetalle[] = [];
    private catalogoDeidades: DeidadDetalle[] = [];
    private bonusNivelLanzadorPorClase: Record<string, number> = {};
    /**
     * El nivel del lanzamiento racial (`Raza.Lanzamiento`, el de su edad) que ya se sumó al nivel de lanzador de su clase:
     * 0 hasta la primera sesión de conjuros, en la que se eligen los conjuros de ese nivel.
     */
    private nivelLanzamientoRacialAplicado = 0;
    /**
     * Ya se eligieron los idiomas adicionales por Inteligencia del primer nivel: con el primer nivel de clase o, sin
     * clases, al terminar (`getIdiomasPendientesSinClases`). Así no se piden dos veces.
     */
    private idiomasInicialesConcedidos = false;
    /**
     * Las clases con `Multiclase_restringida` (monje y paladín, MJ cap. 3) en las que ya no puede subir: el personaje ganó
     * un nivel de otra clase después de tenerlas. Por su nombre normalizado, como `desgloseClases`.
     */
    private clasesCerradasPorMulticlase = new Set<string>();
    private progresionLanzadorSelecciones: PersonajeProgresionLanzadorSeleccionDto[] = [];
    /**
     * Los `id_interno` de las aptitudes y dotes de clase que ya tiene, por clase (`claveIdInterno`): son de la tabla de
     * su clase, así que el 2 del explorador (su estilo) no es el 2 del convocador.
     */
    private idsEspecialesInternosActivos = new Set<string>();
    private idsDotesInternosActivos = new Set<string>();
    private dotesPendientes: DotePendienteState[] = [];
    /**
     * Si las aptitudes que perdió por una ex clase (`Perdida_por`) cuentan para los prerrequisitos de las dotes: no cuentan
     * (tanda 8g, dictamen A); solo `dotesSinPrerrequisitosPorAptitudesPerdidas` las cuenta un momento, para ver cuáles
     * fallan solo por ellas.
     */
    private contarLasAptitudesPerdidas = false;
    /**
     * Las dotes de la ficha (`claveDoteDeLaFicha`) que no cuentan como prerrequisito mientras se busca la cadena de las que
     * caen con ellas (`dotesQueCaenConEllas`; tanda 8h, E9). `null` fuera de esa búsqueda.
     */
    private dotesQueNoCuentan: Set<string> | null = null;
    /** Lo ya calculado del personaje mientras se juzga una lista entera (`enUnaPasada`); `null` fuera de ella. */
    private pasada: Map<string, unknown> | null = null;
    /**
     * `marcadasQueSiguenSinCumplir` de la última vez, con las listas de la ficha con que se calculó; se olvida al acabar
     * la tarea en curso (el selector juzga muchas dotes seguidas con la misma ficha).
     */
    private memoMarcadas: { dotes: unknown; claseas: unknown; claves: Set<string>; } | null = null;
    /** Si lo que dará la mascota por elegir cuenta ya para las dotes (`contarConLasMascotasPorElegir`). */
    private contandoConLasMascotasPorElegir = false;
    private secuenciaDotePendiente = 1;
    private dotesProgresionConcedidas = 0;
    private dotesExtraRazaConcedidas = 0;
    private dotesAdicionalesRazaConcedidas = 0;
    private dotesPorNivelLanzadorConcedidas = 0;
    /** Las dotes de la progresión de los raciales ya concedidas (`DoteDeProgresion.Clave`: rasgo, medida, desde y tipo). */
    private dotesProgresionRacialConcedidas = new Set<string>();
    /** Las elecciones de un grupo opcional que da la progresión, ya hechas u omitidas (`EleccionDeProgresion.Clave`). */
    private eleccionesProgresionRacialConcedidas = new Set<string>();
    /**
     * Los rasgos opcionales de la raza elegida, todos los de cada grupo (al elegir la raza solo queda el elegido): de ellos
     * salen las elecciones de la progresión. Sin ellos (la subida de nivel, con la raza del catálogo), los de la raza.
     */
    private racialesOpcionalesRaza: RacialDetalle[] = [];
    /** Los rasgos elegidos con esas elecciones: cuentan como los de la raza (sus salvaciones, sus dotes). */
    private racialesElegidosPorProgresion: RacialDetalle[] = [];
    /** Mientras se mira qué rasgos quita la pérdida de un nivel de esa clase (`conLosRasgosSinUnNivel`). */
    private rasgosSinUnNivelDe: number | null = null;
    /** Las dotes de los rasgos que da la progresión (o se eligen con ella) ya añadidas al personaje (`racial:dote:extra`). */
    private dotesRasgosGanadosConcedidas = new Set<string>();
    /**
     * Una raza con 1 DG racial lo cambia por su primer nivel de clase (`dgRacialSustituible`): sus habilidades y su dote
     * solo se reparten si termina sin clases, y entonces una sola vez.
     */
    private dgRacialSinClasesRepartido = false;
    /** DG adicionales del compañero cuyos puntos de habilidad ya se repartieron. */
    private dgsCompaneroRepartidos = 0;
    /** Si ya ha repartido en esta sesión del motor los puntos pendientes del compañero (los no gastados no se vuelven a pedir). */
    private rangosDelCompaneroRepartidos = false;
    /** Lo mismo de la montura (tanda 8l): sus puntos siempre salen de sus habilidades y las de su monstruo. */
    private rangosDeLaMonturaRepartidos = false;
    /**
     * De dónde es de clase cada habilidad, por su clave: cada clase (`origenDeClase`, con las de sus dominios), las que lo
     * son siempre (`ORIGEN_SIEMPRE_DE_CLASE`, los raciales) y las de la criatura de los DG raciales o de plantilla. Un rango
     * cuesta 1 solo si es de la clase que sube, pero el tope de nivel + 3 vale si es de clase en cualquiera (MJ cap. 3,
     * «Personajes multiclase»).
     */
    private habilidadesDeClasePorOrigen: Record<string, ClaveHabilidad[]> = {};
    /** Al leer una ficha guardada, sus clases usan los huecos que ya guarda de clase y no abren otro por elegir. */
    private leyendoFichaGuardada = false;
    /** Los huecos tomados por la lista de habilidades de clase que se está aplicando (`asegurarHabilidadesDeClase`). */
    private huecosDeEstaLista: Set<ClaveHabilidad> | null = null;
    /** Las habilidades cuya especialidad se ha elegido en el reparto abierto. */
    private readonly extrasElegidosEnLaSesion = new Set<ClaveHabilidad>();
    private firmasDotesPlantillaAplicadas = new Set<string>();
    /**
     * Las dotes condicionales de las plantillas (`Contexto.Solo_si_cumple`) que esperan a evaluarse: se dan después de
     * aplicar las características de todas las plantillas (MM1, pág. 293), si cumple sus prerrequisitos y no las tiene ya
     * (el vampiro, MM1, pág. 258). Las llena `aplicarDotesPlantilla` en cada recálculo.
     */
    private dotesCondicionalesDePlantillas: Array<{ dote: Dote; origen: string; idExtra: number; extra: string; }> = [];
    /**
     * Las plantillas de una ficha ya guardada (la subida, la corrección): sus dotes condicionales se decidieron al
     * aplicarlas y la ficha tiene las que recibió; no se vuelven a evaluar (decisión del máster de Rol del 2026-11-13: un
     * vampiro que llega después a Des 13 no recibe Esquiva). La que se adquiere ahora sí se evalúa.
     */
    private plantillasConDotesDecididas = new Set<number>();
    private aumentosPendientesCaracteristica: AumentoCaracteristicaPendiente[] = [];
    private aumentosProgresionConcedidos = 0;
    private secuenciaAumentoPendiente = 1;
    private generadorConfigBase = this.getConfigGeneradorDefault();
    private restriccionCampanaGenerador: GeneradorCampanaRestriccionNormalizada | null = null;
    private referenciaRestriccionCampanaGenerador: GeneradorCampanaRestriccionNormalizada | null = null;
    private permiteOverrideRestriccionCampanaGenerador = false;
    /** Si la campaña elegida permite las puntuaciones fijas (`permitirPuntuacionesFijas`); sin campaña, sí. */
    private puntuacionesFijasCampana = true;
    private estadoFlujo: EstadoFlujoNuevoPersonaje = this.crearEstadoFlujoBase();
    /**
     * El nivel de clase que se está tomando (desde `aplicarSiguienteNivelClase` hasta que se pasa a algo que no es de un
     * nivel de clase: las plantillas o los DG raciales). Lo que se elige mientras, se apunta en él (`apuntarEnNivel`).
     */
    private nivelEnCurso: RefNivelTomado | null = null;
    /**
     * El nivel de sustitución elegido para el siguiente nivel de una clase, antes de aplicarlo (`elegirSustitucionSiguienteNivel`):
     * la tabla de ese nivel (`obtenerDetalleNivelClase`) ya cuenta con él, y `aplicarSiguienteNivelClase` lo apunta en su
     * nivel (`Orden_niveles[].idNivelSustitucion`). R8; catalogos.md, «Los niveles de sustitución».
     */
    private sustitucionPendiente: { idClase: number; nivelClase: number; idNivelSustitucion: number; } | null = null;
    /**
     * En la subida, desde que se aplica el nivel nuevo: los `Totales` de la ficha (los de la API, de antes del nivel) se
     * rehacen con el borrador del motor y el equipo de la ficha (`totalesConElBorrador`) cada vez que se recalculan la
     * defensa y la presa. Antes de aplicarlo mandan los de la API.
     */
    private totalesDelMotor = false;
    /** Si la campaña deja tomar niveles de sustitución (`permitirNivelesSustitucion`; sin campaña o en un PNJ, sí). */
    private permiteNivelesSustitucion = true;
    /** De cada nivel de `Orden_niveles` de un personaje guardado, si se sabe su orden (`ordenConocido`; la corrección). */
    private ordenConocidoNiveles: boolean[] = [];
    private draftUidActivo = '';
    private draftAutosaveTimer: ReturnType<typeof setInterval> | null = null;
    private draftPersistTimer: ReturnType<typeof setTimeout> | null = null;
    private draftUltimaFirmaPersistida: string | null = null;

    constructor(private userSettingsSvc?: UserSettingsService) { }

    get PersonajeCreacion(): Personaje {
        return this.personajeCreacion;
    }

    get RazaSeleccionada(): Raza | null {
        return this.razaSeleccionada;
    }

    get RazaBaseSeleccionadaCompleta(): Raza | null {
        return this.razaBaseSeleccionadaCompleta;
    }

    /** La raza de su cuerpo: la suya, salvo si tiene otro (*Reencarnar*, `utils/cuerpo.ts`). Todo lo físico sale de ella. */
    get razaDelCuerpo(): Raza | null {
        return this.personajeCreacion?.Cuerpo ? this.personajeCreacion.Cuerpo as unknown as Raza : this.razaSeleccionada;
    }

    private get razaBaseDelCuerpo(): Raza | null {
        return this.personajeCreacion?.Cuerpo ? null : this.razaBaseSeleccionadaCompleta;
    }

    get EstadoFlujo(): EstadoFlujoNuevoPersonaje {
        return this.estadoFlujo;
    }

    /** El catálogo de conjuros cargado (`setCatalogoConjuros`), para leerlo: el reciclaje y los nombres de las sesiones. */
    get CatalogoConjuros(): readonly Conjuro[] {
        return this.catalogoConjuros;
    }

    /** Si la campaña fija la tirada mínima o las tablas del generador. */
    get RestriccionCampanaGenerador(): { minimo: boolean; tablas: boolean; } {
        return {
            minimo: (this.restriccionCampanaGenerador?.minimoSeleccionado ?? null) !== null,
            tablas: (this.restriccionCampanaGenerador?.tablasPermitidas ?? null) !== null,
        };
    }

    get AvisoOverrideRestriccionesCampanaGenerador(): string | null {
        if (!this.permiteOverrideRestriccionCampanaGenerador || !this.referenciaRestriccionCampanaGenerador)
            return null;

        const avisos: string[] = [];
        const minimoActual = this.estadoFlujo.generador.minimoSeleccionado;
        const tablasActuales = this.estadoFlujo.generador.tablasPermitidas;
        const { minimoSeleccionado, tablasPermitidas } = this.referenciaRestriccionCampanaGenerador;
        if (minimoSeleccionado !== null && minimoActual > minimoSeleccionado)
            avisos.push(`tirada mínima ${minimoActual} frente a ${minimoSeleccionado}`);
        if (tablasPermitidas !== null && tablasActuales > tablasPermitidas)
            avisos.push(`tablas permitidas ${tablasActuales} frente a ${tablasPermitidas}`);

        if (!this.puntuacionesFijasCampana && esMetodoFijo(this.MetodoGenerador))
            avisos.push('puntuaciones fijas, que no permite');

        if (avisos.length < 1)
            return null;

        return `Como master estás saltándote tus reglas de campaña: ${avisos.join(' y ')}.`;
    }

    /** El método del generador (tiradas, élite, corrientes o estándar). */
    get MetodoGenerador(): MetodoCaracteristicas {
        return leerMetodoCaracteristicas(this.estadoFlujo.generador.metodo);
    }

    /** Los métodos del selector: las fijas no se pueden elegir si la campaña no las permite (salvo al máster). */
    get MetodosGenerador(): MetodoGeneradorOpcion[] {
        return METODOS_CARACTERISTICAS.map((m) => ({
            ...m,
            disponible: !esMetodoFijo(m.clave) || this.puntuacionesFijasPermitidas(),
        }));
    }

    /**
     * Cambia el método y empieza el reparto de nuevo: con uno fijo, sus seis puntuaciones son la reserva (sin tablas). `false`
     * si la campaña no lo permite.
     */
    setMetodoGenerador(metodo: MetodoCaracteristicas): boolean {
        const clave = leerMetodoCaracteristicas(metodo);
        if (esMetodoFijo(clave) && !this.puntuacionesFijasPermitidas())
            return false;
        this.estadoFlujo.generador.metodo = clave;
        this.resetearGeneradorCaracteristicas();
        return true;
    }

    private puntuacionesFijasPermitidas(): boolean {
        return this.puntuacionesFijasCampana || this.permiteOverrideRestriccionCampanaGenerador;
    }

    getProgresionLanzadorPersistible(): PersonajeProgresionLanzadorDto | null {
        const selecciones = this.progresionLanzadorSelecciones
            .map((seleccion) => ({ ...seleccion }))
            .filter((seleccion) =>
                toNumber(seleccion.idClaseAplicada) > 0
                && toNumber(seleccion.nivelClaseAplicado) > 0
                && toNumber(seleccion.indiceAumento) > 0
                && toNumber(seleccion.idClaseObjetivo) > 0
            );
        if (selecciones.length < 1)
            return null;
        return { selecciones };
    }

    /**
     * La identidad del personaje para los prerrequisitos (dotes, clases, plantillas y rasgos): su raza, su raza base, los
     * subtipos que tiene ahora (los de la raza y los de las plantillas ya elegidas) y lo que cuenta como por sus rasgos.
     * También la de las plantillas en la creación (`getContextoEvaluacionPlantillas` del componente). Con `idDoteJuzgada`, una
     * dote que ya tiene, sin lo que da esa misma dote.
     */
    identidadPrerrequisitosActual(idDoteJuzgada = 0): IdentidadPrerrequisitos {
        // Con los rasgos que tiene ya (los de su raza, los que gana o elige con la progresión): su «cuenta como». Y con el tipo
        // y los subtipos que gana con sus clases y sus dotes, los que da su reserva de esencia (el subtipo incarnum) y los de
        // quien es psiónico, como la ficha de la API.
        const propia = this.personajeCreacion?.Identidad_propia;
        const ganada = this.identidadGanadaActual(idDoteJuzgada);
        const subtipos = subtiposConLosGanados(propia?.Subtipos ?? this.personajeCreacion?.Subtipos ?? [], ganada, this.catalogoSubtipos);
        const porReserva = this.subtiposPorReserva(undefined, subtipos);
        const psionicos = this.subtiposPorSerPsionico(idDoteJuzgada, subtipos);
        return buildIdentidadPrerrequisitos(this.razaDelCuerpo, this.razaBaseDelCuerpo,
            [...subtipos, ...porReserva, ...psionicos],
            this.personajeCreacion?.Raciales?.length ? this.personajeCreacion.Raciales : null,
            { catalogoSubtipos: this.catalogoSubtipos, tipoActual: ganada.tipo ?? propia?.Tipo_criatura ?? this.personajeCreacion?.Tipo_criatura });
    }

    /** Lo que gana ahora con sus aptitudes de clase y sus dotes en uso (`identidad-ganada.ts`), sin la dote `idDoteJuzgada`. */
    private identidadGanadaActual(idDoteJuzgada = 0): IdentidadGanada {
        return identidadGanada({
            clases: this.clasesTomadas(),
            aptitudes: this.aptitudesEnUso(),
            aptitudesConSubtipo: this.aptitudesConSubtipo,
            dotes: this.dotesEnUso(idDoteJuzgada),
        });
    }

    private clasesTomadas(): ClaseTomada[] {
        return this.clasesDelDesglose().map(({ nombre, nivel, clase }) => ({ nombre, nivel, clase }));
    }

    /** Sus aptitudes de clase, sin las que perdió por una ex clase. */
    private aptitudesEnUso(): Personaje['Claseas'] {
        return (this.personajeCreacion?.Claseas ?? []).filter((item) => !aptitudPerdidaPorExClase(item));
    }

    /** Las dotes que tiene y puede usar, del catálogo; sin `idDoteJuzgada` (no se da su propio prerrequisito). */
    private dotesEnUso(idDoteJuzgada = 0): Dote[] {
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter((item) => doteQueSeUsa(item) && !this.dotesQueNoCuentan?.has(claveDeLaDoteContextual(item)))
            .map((item) => this.doteDelCatalogo(toInt(item?.Dote?.Id)) ?? item?.Dote)
            .filter((dote): dote is Dote => !!dote && toInt(dote.Id) !== idDoteJuzgada);
    }

    /**
     * Los subtipos de quien es psiónico (`Por_ser_psionico`; *Manual de psiónica expandido*, pág. 183): con un nivel de una
     * clase psiónica, aunque su reserva sea 0, o con reserva de puntos de poder. Sin los que ya tiene (`tiene`). No se guardan.
     */
    private subtiposPorSerPsionico(idDoteJuzgada = 0, tiene: ReadonlyArray<{ Id?: number; }> = this.personajeCreacion?.Subtipos ?? []): SubtipoRef[] {
        const nuevos = this.subtiposConLaMarca('Por_ser_psionico', tiene);
        if (nuevos.length < 1 || !(this.clasesDelDesglose().some(({ clase, nivel }) => nivel > 0 && clase?.Conjuros?.Psionicos)
            || this.resolverReservaPsionicaActual(idDoteJuzgada) > 0))
            return [];
        return nuevos;
    }

    /** Los subtipos del catálogo con esa marca que no `tiene`. */
    private subtiposConLaMarca(marca: 'Por_ser_psionico' | 'Por_reserva_esencia', tiene: ReadonlyArray<{ Id?: number; }>): SubtipoRef[] {
        const ya = new Set(tiene.map((s) => toInt(s?.Id)));
        return this.catalogoSubtipos.filter((s) => s[marca] && !ya.has(toInt(s.Id))).map((s) => ({ Id: toInt(s.Id), Nombre: `${s.Nombre ?? ''}` }));
    }

    /**
     * Los subtipos que tiene toda criatura con reserva de esencia (`Por_reserva_esencia`: el subtipo incarnum, *Magic of
     * Incarnum*, pág. 169) si la del bloque `incarnum` del borrador (`bloque`; sin él, `getIncarnumBorrador`) es mayor que
     * 0, sin los que ya tiene (`tiene`), como la API (`con_subtipos_por_reserva`). No se guardan: la API los deriva.
     */
    subtiposPorReserva(bloque?: PersonajeIncarnum | null, tiene: ReadonlyArray<{ Id?: number; }> = this.personajeCreacion?.Subtipos ?? [])
        : SubtipoRef[] {
        const nuevos = this.subtiposConLaMarca('Por_reserva_esencia', tiene);
        if (nuevos.length < 1)
            return [];
        const reserva = toInt((bloque === undefined ? this.getIncarnumBorrador() : bloque)?.reserva?.total);
        return reserva > 0 ? nuevos : [];
    }

    /**
     * Sus seis características de ahora: para los prerrequisitos (de clases, dotes, rasgos y plantillas), la base de las
     * ventajas y los aumentos. Una que no tiene valor cuenta 0 (no cumple lo que la pide) o, con `sinValor:
     * 'sinComprobar'`, `NaN`: el prerrequisito que la pide queda «sin comprobar», con su aviso (al elegir un rasgo
     * opcional o una plantilla antes de tener las características).
     */
    caracteristicasActuales({ sinValor = 'cero' }: { sinValor?: 'cero' | 'sinComprobar'; } = {}): Record<CaracteristicaKey, number> {
        const pj = this.personajeCreacion;
        const leer = (valor: unknown) => sinValor === 'sinComprobar' ? Number(valor) : toNumber(valor);
        return {
            Fuerza: leer(pj?.Fuerza),
            Destreza: leer(pj?.Destreza),
            Constitucion: leer(pj?.Constitucion),
            Inteligencia: leer(pj?.Inteligencia),
            Sabiduria: leer(pj?.Sabiduria),
            Carisma: leer(pj?.Carisma),
        };
    }

    /**
     * Lo que piden los requisitos de las plantillas además de las características y el tipo: los niveles de clase que ya
     * tiene (las de nacimiento, solo antes del primero), su nivel de lanzador arcano o divino más alto y sus dotes (el
     * liche, MM 1: lanzador de nivel 11 con Fabricar objeto maravilloso). Y, para las plantillas de los manuales, el
     * tamaño de la raza con los pasos de las plantillas ya elegidas, los DG totales y los subtipos de la raza y de esas
     * plantillas (`docs/publica/endpoints/catalogos.md`, prerrequisitos de las plantillas).
     */
    /**
     * El contexto con el que se evalúa si puede tomar una plantilla (`evaluarElegibilidadPlantilla`): su alineamiento, sus
     * características, su tipo (o la identidad de la creación, con el «cuenta como» de sus rasgos), el tamaño de su raza,
     * las plantillas que ya tiene y lo de `getContextoRequisitosPlantillas`. Lo usan el paso de plantillas de la creación
     * y la adquisición de una plantilla con el personaje ya creado (roadmap de sesiones, fase 7).
     */
    getContextoEvaluacionPlantillas(raza: Raza | null, incluirHomebrew: boolean): PlantillaEvaluacionContexto {
        const pj = this.personajeCreacion;
        const tipoCriaturaActualId = Number(pj.Tipo_criatura?.Id ?? 0);
        const tiposCriaturaIdentidadIds = this.identidadPrerrequisitosActual().tiposCriatura
            .map((tipo) => Number(tipo.id))
            .filter((id) => Number.isFinite(id) && id > 0);
        const identidadCriaturaActualIds = tipoCriaturaActualId > 0
            ? [tipoCriaturaActualId]
            : Array.from(new Set(tiposCriaturaIdentidadIds));

        return {
            alineamiento: pj.Alineamiento,
            // Sin una característica, el requisito que la pide queda «sin comprobar» (no incumplido).
            caracteristicas: this.caracteristicasActuales({ sinValor: 'sinComprobar' }),
            tamanoRazaId: Number(raza?.Tamano?.Id ?? 0),
            tiposCriaturaMiembroIds: identidadCriaturaActualIds,
            tipoCriaturaActualId,
            incluirHomebrew,
            seleccionadas: (this.estadoFlujo.plantillas.seleccionadas ?? []).map((plantilla) => ({
                Id: Number(plantilla.Id),
                Nombre: plantilla.Nombre,
                Nacimiento: !!plantilla.Nacimiento,
                Licantropia: esPlantillaLicantropa(plantilla),
            })),
            ...this.getContextoRequisitosPlantillas(),
        };
    }

    getContextoRequisitosPlantillas(): {
        nivelesClase: number;
        clasesConNivel: ClaseConNivel[];
        nivelPoderPsionicoMaximo: number;
        nivelLanzador: number;
        dotes: ClaveEntidadPrerrequisito[];
        tamanoId: number | null;
        dgTotal: number;
        subtipos: ClaveEntidadPrerrequisito[];
    } {
        return {
            tamanoId: this.resolverTamanoActualId(),
            dgTotal: this.resolverDgTotalActual(),
            subtipos: this.identidadPrerrequisitosActual().subtipos,
            nivelesClase: Math.max(0, this.getNivelClasesActual()),
            // `nivel_de_clase` (el liche seco: caminante del yermo 10) y `lanzar_poder_psionico_nivel` (el erudito
            // espectral: poderes de 6.º nivel), como en las dotes.
            clasesConNivel: this.nivelesDeClaseParaPrerrequisitos(),
            nivelPoderPsionicoMaximo: this.resolverNivelPoderPsionicoMaximo(),
            nivelLanzador: Math.max(this.resolverNivelLanzadorMaximoPorTipo('arcano'), this.resolverNivelLanzadorMaximoPorTipo('divino')),
            dotes: clavesDeEntidades([
                ...(this.personajeCreacion?.DotesContextuales ?? []).map((item) => item?.Dote),
                ...(this.personajeCreacion?.Dotes ?? []),
            ]),
        };
    }

    /**
     * Los idiomas adicionales por Inteligencia que puede elegir (MJ cap. 2): cualquiera no secreto si su raza lo permite
     * (`Idiomas_adicionales_cualquiera`, el humano); si no, los de la lista de su raza más los que añaden sus clases
     * (clérigo: abisal, celestial e infernal; druida: silvano; mago: dracónico).
     */
    filtrarIdiomasAdicionalesPermitidos(catalogo: IdiomaDetalle[]): IdiomaDetalle[] {
        const raza = this.razaSeleccionada;
        if (!raza || raza.Idiomas_adicionales_cualquiera !== false)
            return catalogo;
        const permitidos = new Set<number>((raza.Idiomas_adicionales ?? []).map((idioma) => toNumber(idioma?.Id)));
        (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) =>
            (this.obtenerClaseDeDesglose(entrada)?.Idiomas_adicionales ?? [])
                .forEach((idioma) => permitidos.add(toNumber(idioma?.Id))));
        return (catalogo ?? []).filter((idioma) => permitidos.has(toNumber(idioma?.Id)));
    }

    getNivelesLanzadorPersistibles(): PersonajeNivelLanzadorResumen[] {
        return calcularNivelesLanzadorPersonaje(
            {
                ...this.personajeCreacion,
                ProgresionLanzador: this.getProgresionLanzadorPersistible() ?? { selecciones: [] },
            },
            this.catalogoClases,
            // Con lo que le suman sus rasgos (krau, sin pasar de sus DG), como los prerrequisitos y la ficha de la API.
            this.resolverDgTotalActual()
        );
    }

    activarPersistenciaBorradorLocal(uid: string): void {
        const uidNormalizado = `${uid ?? ''}`.trim();
        this.desactivarPersistenciaBorradorLocal();
        if (uidNormalizado.length < 1)
            return;

        this.draftUidActivo = uidNormalizado;
        this.draftUltimaFirmaPersistida = this.getFirmaBorradorLocal(uidNormalizado);
        this.draftAutosaveTimer = setInterval(() => {
            this.comprobarPersistenciaBorradorActiva();
        }, NUEVO_PERSONAJE_DRAFT_AUTOSAVE_MS);
    }

    desactivarPersistenciaBorradorLocal(): void {
        if (this.draftAutosaveTimer) {
            clearInterval(this.draftAutosaveTimer);
            this.draftAutosaveTimer = null;
        }
        if (this.draftPersistTimer) {
            clearTimeout(this.draftPersistTimer);
            this.draftPersistTimer = null;
        }
        this.draftUidActivo = '';
    }

    puedeOfrecerRestauracionBorrador(uid: string): boolean {
        const uidNormalizado = `${uid ?? ''}`.trim();
        if (uidNormalizado.length < 1)
            return false;
        if (this.tieneCreacionEnCurso())
            return false;
        return this.leerBorradorLocal(uidNormalizado) !== null;
    }

    restaurarBorradorLocal(uid: string): boolean {
        const borrador = this.leerBorradorLocal(uid);
        if (!borrador)
            return false;

        this.hidratarDesdeBorradorLocal(borrador);
        this.draftUltimaFirmaPersistida = this.getFirmaBorradorLocal(`${borrador.uid ?? ''}`.trim());
        return true;
    }

    getResumenBorradorLocal(uid: string): NuevoPersonajeDraftResumen | null {
        const borrador = this.leerBorradorLocal(uid);
        if (!borrador)
            return null;

        return {
            uid: `${borrador.uid ?? ''}`.trim(),
            updatedAt: Math.max(0, toInt(borrador.updatedAt)),
            personajeId: Math.max(0, toInt(borrador.personaje?.Id)),
            nombre: `${borrador.personaje?.Nombre ?? ''}`.trim(),
            pasoActual: this.normalizarPasoRestaurado(
                borrador.estadoFlujoPersistible?.pasoActual ?? 'raza',
                borrador.razaSeleccionada ?? null,
                borrador.personaje ?? null,
                borrador.estadoFlujoPersistible?.caracteristicasGeneradas === true
            ),
            caracteristicasGeneradas: borrador.estadoFlujoPersistible?.caracteristicasGeneradas === true,
        };
    }

    descartarBorradorLocal(uid?: string): void {
        const uidNormalizado = `${uid ?? this.draftUidActivo ?? ''}`.trim();
        if (uidNormalizado.length < 1)
            return;
        this.eliminarBorradorStorage(uidNormalizado);
        if (this.draftUidActivo === uidNormalizado)
            this.draftUltimaFirmaPersistida = null;
    }

    persistirBorradorLocalAhora(uid?: string): void {
        const uidNormalizado = `${uid ?? this.draftUidActivo ?? ''}`.trim();
        if (uidNormalizado.length < 1)
            return;

        const borrador = this.construirBorradorLocal(uidNormalizado);
        if (!borrador) {
            this.eliminarBorradorStorage(uidNormalizado);
            this.draftUltimaFirmaPersistida = null;
            return;
        }

        this.escribirBorradorStorage(uidNormalizado, borrador);
        this.draftUltimaFirmaPersistida = this.firmarBorradorLocal(borrador);
    }

    refrescarDerivadasPreviewNuevoPersonaje(): void {
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasEconomiaYProgresion();
    }

    async sincronizarConfigGeneradorDesdeCuenta(): Promise<void> {
        if (!this.userSettingsSvc)
            return;

        try {
            await this.userSettingsSvc.migrateLegacyLocalConfigOnce(GENERADOR_CONFIG_STORAGE_KEY);
            const perfil = await this.userSettingsSvc.loadProfileSettings();
            this.visibilidadPorDefectoPersonajes = perfil.visibilidadPorDefectoPersonajes === true;
            this.personajeCreacion.visible_otros_usuarios = this.visibilidadPorDefectoPersonajes;
            const remota = await this.userSettingsSvc.loadGeneradorConfig();
            if (!remota)
                return;

            const minimoRaw = Number(remota.minimoSeleccionado);
            const tablasRaw = Number(remota.tablasPermitidas);
            const minimo = this.normalizarMinimo(Number.isFinite(minimoRaw) ? minimoRaw : DEFAULT_TIRADA);
            const tablasPermitidas = this.normalizarTablasPermitidas(Number.isFinite(tablasRaw) ? tablasRaw : DEFAULT_TABLAS);
            this.generadorConfigBase = {
                minimoSeleccionado: minimo,
                tablasPermitidas,
            };
            if (!this.generadorTieneRepartoEnCurso())
                this.aplicarConfigGeneradorEfectiva();
        } catch {
            // Si falla la lectura de settings remotos, mantenemos configuración en memoria.
        }
    }

    aplicarRestriccionCampanaGenerador(
        restriccion: {
            tiradaMinimaCaracteristica?: number | null;
            maxTablasDadosCaracteristicas?: number | null;
            permitirPuntuacionesFijas?: boolean | null;
        } | null | undefined,
        options?: AplicarRestriccionCampanaGeneradorOptions
    ): void {
        if (!restriccion) {
            this.restriccionCampanaGenerador = null;
            this.referenciaRestriccionCampanaGenerador = null;
            this.permiteOverrideRestriccionCampanaGenerador = false;
            this.puntuacionesFijasCampana = true;
            this.aplicarConfigGeneradorEfectiva({ preservarRepartoCompatible: true });
            return;
        }

        const restriccionNormalizada = this.normalizarRestriccionCampanaGenerador(restriccion);
        this.referenciaRestriccionCampanaGenerador = restriccionNormalizada;
        this.permiteOverrideRestriccionCampanaGenerador = options?.permitirOverride === true;
        // Sin el dato, sí (`campanas.md`); si no las permite, un reparto con una serie fija vuelve a las tiradas.
        this.puntuacionesFijasCampana = restriccion.permitirPuntuacionesFijas !== false;
        if (esMetodoFijo(this.MetodoGenerador) && !this.puntuacionesFijasPermitidas()) {
            this.estadoFlujo.generador.metodo = 'tiradas';
            this.resetearGeneradorCaracteristicas();
        }

        if (this.permiteOverrideRestriccionCampanaGenerador) {
            this.restriccionCampanaGenerador = null;
            this.aplicarConfigGeneradorEfectiva({ preservarRepartoCompatible: true });
            return;
        }

        this.restriccionCampanaGenerador = restriccionNormalizada;
        this.aplicarConfigGeneradorEfectiva({ preservarRepartoCompatible: true });
    }

    reiniciar(): void {
        const catalogoHabilidades = this.estadoFlujo.ventajas.catalogoHabilidades.slice();
        const catalogoHabilidadesCustom = this.estadoFlujo.ventajas.catalogoHabilidadesCustom.slice();
        const catalogoIdiomas = this.estadoFlujo.ventajas.catalogoIdiomas.slice();
        const catalogoVentajas = this.estadoFlujo.ventajas.catalogoVentajas.slice();
        const catalogoDesventajas = this.estadoFlujo.ventajas.catalogoDesventajas.slice();
        const catalogoClases = this.catalogoClases.slice();
        const catalogoDotes = this.catalogoDotes.slice();
        const catalogoConjuros = this.catalogoConjuros.slice();
        const catalogoDominios = this.catalogoDominios.slice();
        const catalogoRegiones = this.catalogoRegiones.slice();
        const catalogoDeidades = this.catalogoDeidades.slice();

        this.personajeCreacion = this.crearPersonajeBase();
        this.caVariosDeLaRaza = null;
        this.desvioDeArmaduraNatural = 0;
        this.formacionParaResistencias = null;
        this.dotesMantenidasComoHomebrew = new Set<number>();
        this.razaSeleccionada = null;
        this.razaBaseSeleccionadaCompleta = null;
        this.idsEspecialesInternosActivos.clear();
        this.idsDotesInternosActivos.clear();
        this.conjurosSesionPlaceholderPorId = {};
        this.bonusNivelLanzadorPorClase = {};
        this.nivelLanzamientoRacialAplicado = 0;
        this.idiomasInicialesConcedidos = false;
        this.clasesCerradasPorMulticlase.clear();
        this.progresionLanzadorSelecciones = [];
        this.dotesPendientes = [];
        this.secuenciaDotePendiente = 1;
        this.dotesProgresionConcedidas = 0;
        this.dotesExtraRazaConcedidas = 0;
        this.dotesAdicionalesRazaConcedidas = 0;
        this.dotesPorNivelLanzadorConcedidas = 0;
        this.dotesProgresionRacialConcedidas.clear();
        this.eleccionesProgresionRacialConcedidas.clear();
        this.racialesOpcionalesRaza = [];
        this.racialesElegidosPorProgresion = [];
        this.dotesRasgosGanadosConcedidas.clear();
        this.dgRacialSinClasesRepartido = false;
        this.dgsCompaneroRepartidos = 0;
        this.rangosDelCompaneroRepartidos = false;
        this.rangosDeLaMonturaRepartidos = false;
        this.habilidadesDeClasePorOrigen = {};
        this.aumentosPendientesCaracteristica = [];
        this.aumentosProgresionConcedidos = 0;
        this.secuenciaAumentoPendiente = 1;
        this.nivelEnCurso = null;
        this.sustitucionPendiente = null;
        this.totalesDelMotor = false;
        this.estadoFlujo = this.crearEstadoFlujoBase();

        this.setCatalogoHabilidades(catalogoHabilidades);
        this.setCatalogoHabilidadesCustom(catalogoHabilidadesCustom);
        this.setCatalogoIdiomas(catalogoIdiomas);
        this.setCatalogosVentajas(catalogoVentajas, catalogoDesventajas);
        this.setCatalogoClases(catalogoClases);
        this.setCatalogoDotes(catalogoDotes);
        this.setCatalogoConjuros(catalogoConjuros);
        this.setCatalogoDominios(catalogoDominios);
        this.setCatalogoRegiones(catalogoRegiones);
        this.setCatalogoDeidades(catalogoDeidades);
        this.sincronizarBaseVentajasDesdePersonaje();
        this.programarPersistenciaBorradorLocal();
    }

    resetearCreacionNuevoPersonaje(): void {
        this.reiniciar();
    }

    /**
     * Que «Nuevo personaje» empiece un PNJ con esa raza (fase 5, tanda 3b): lo toma al abrirse o, si ya está abierto, al
     * recibir el aviso (`iniciosPedidos$`).
     */
    pedirInicioPnjDeRaza(inicio: InicioPnjDeRaza): void {
        this.inicioPedido = { idRaza: inicio.idRaza, nombre: inicio.nombre, ...(toInt(inicio.dgs) > 0 ? { dgs: toInt(inicio.dgs) } : {}) };
        this.iniciosPedidosSubject.next();
    }

    get hayInicioPedido(): boolean {
        return this.inicioPedido !== null;
    }

    /** El inicio pedido, una sola vez (después, `null`). */
    tomarInicioPedido(): InicioPnjDeRaza | null {
        const inicio = this.inicioPedido;
        this.inicioPedido = null;
        return inicio;
    }

    /** PJ o PNJ; `null` hasta que se elige, lo primero de la creación. */
    get TipoPersonajeCreacion(): TipoPersonaje | null {
        return leerTipoPersonaje(this.personajeCreacion?.tipo);
    }

    /**
     * Qué se crea: personaje jugador o PNJ (decisión del propietario del 2026-10-31). Se puede cambiar hasta elegir la raza;
     * después, no (devuelve `false`). Un PNJ nace privado.
     */
    elegirTipoPersonaje(tipo: TipoPersonaje): boolean {
        if (this.razaSeleccionada)
            return false;
        this.personajeCreacion.tipo = tipo;
        if (esPnj(tipo))
            this.personajeCreacion.visible_otros_usuarios = false;
        this.programarPersistenciaBorradorLocal();
        return true;
    }

    /**
     * Aplica la raza elegida. Con una raza mutada, `raza` es la que ya combinó la API con su base
     * (`GET /razas/{id}/sobre/{idBase}`; la web no combina) y `razaBase`, la base del catálogo, que se guarda aparte; sin
     * base, una mutada no se aplica (`false`). `dominiosRaciales`: los que eligió entre las candidatas de su raza
     * (`dominiosRacialesAElegir`, tandas 8o y 8p); solo los que son candidatas y hasta su cantidad.
     */
    seleccionarRaza(
        raza: Raza,
        razaBase: Raza | null = null,
        seleccionOpcionales: SeleccionRacialesOpcionales | null = null,
        dominiosRaciales: readonly number[] = []
    ): boolean {
        const usaMutacion = esRazaMutada(raza);
        if (usaMutacion && !razaBase)
            return false;

        const razaEfectiva = this.copiarRaza(raza);
        // Todos los opcionales de cada grupo, antes de quedarse con el elegido: las elecciones de la progresión salen de ahí.
        this.racialesOpcionalesRaza = this.copiarRaciales(razaEfectiva.Raciales).filter((racial) => toInt(racial?.Opcional) > 0);
        if (!this.quedarseConLosRacialesElegidos(razaEfectiva, seleccionOpcionales))
            return false;

        // La línea de sangre no depende de la raza: se queda la que eligió.
        const linea = this.lineaDeSangreActual();
        this.razaSeleccionada = razaEfectiva;
        this.razaBaseSeleccionadaCompleta = usaMutacion && razaBase
            ? this.copiarRaza(razaBase)
            : null;
        this.personajeCreacion.Raza = razaEfectiva;
        this.elegirDominiosRaciales(dominiosRaciales);
        this.personajeCreacion.RazaBase = usaMutacion && razaBase
            ? this.construirRazaSimpleDesdeRaza(razaBase)
            : null;
        this.personajeCreacion.Correr = razaEfectiva.Correr ?? 0;
        this.personajeCreacion.Nadar = razaEfectiva.Nadar ?? 0;
        this.personajeCreacion.Volar = razaEfectiva.Volar ?? 0;
        this.personajeCreacion.Trepar = razaEfectiva.Trepar ?? 0;
        this.personajeCreacion.Excavar = razaEfectiva.Excavar ?? 0;
        this.personajeCreacion.Raciales = this.asignarOrigenRaciales(
            this.copiarRaciales(razaEfectiva.Raciales),
            razaEfectiva.Nombre
        );
        // Las de la raza y las de sus rasgos (`racial-sortilegas.ts`), sin repetir un conjuro.
        this.personajeCreacion.Sortilegas = sortilegasConLasDeRasgos(this.asignarOrigenSortilegas(
            this.copiarSortilegas(razaEfectiva.Sortilegas),
            razaEfectiva.Nombre
        ), this.personajeCreacion.Raciales);
        if (linea)
            this.personajeCreacion.Raciales.push(linea);
        this.clearAutoRepartoGuardado();
        this.personajeCreacion.Idiomas = [];
        this.aplicarIdiomasAutomaticos(razaEfectiva.Nombre, razaEfectiva?.Idiomas ?? []);
        if (razaEfectiva?.Tipo_criatura) {
            this.personajeCreacion.Tipo_criatura = this.copiarTipoCriatura(razaEfectiva.Tipo_criatura);
            this.sincronizarCaracteristicasPerdidasConTipoActual(razaEfectiva?.Subtipos ?? []);
        }
        // Una raza por edades llega ya resuelta a la edad elegida (`GET /razas/{id}/pasos-edad/{idPaso}`): guarda su paso y
        // empieza con los años de ese paso; las demás, con la edad más baja que vale para cualquier clase (la mayoría de
        // edad más los dados del grupo que más tira de la tabla 6-4; sin esos dados, la mayoría de edad).
        const pasoEdad = razaEfectiva.Paso_edad ?? null;
        this.personajeCreacion.IdPasoEdad = pasoEdad ? pasoEdad.Id : null;
        // Un PNJ avanzado por DG llega ya avanzado (`GET /razas/{id}/avance-dg/{dgs}`): guarda sus DG raciales.
        this.personajeCreacion.DgsRacialesAvance = razaEfectiva.Avance?.Dgs ?? null;
        this.personajeCreacion.CategoriaEdad = pasoEdad ? categoriaEdadDelPaso(pasoEdad) : null;
        this.personajeCreacion.Edad = pasoEdad ? pasoEdad.Edad : edadPorDefecto(razaEfectiva);
        this.personajeCreacion.Altura = razaEfectiva.Altura_rango_inf ?? 0;
        this.personajeCreacion.Peso = razaEfectiva.Peso_rango_inf ?? 0;

        const alineamientoBase = razaEfectiva.Alineamiento?.Basico?.Nombre;
        if (alineamientoBase && alineamientoBase.trim().length > 0) {
            this.personajeCreacion.Alineamiento = alineamientoBase;
        }

        this.estadoFlujo.pasoActual = 'basicos';
        this.estadoFlujo.caracteristicasGeneradas = false;
        this.cerrarModalCaracteristicas();
        this.resetearGeneradorCaracteristicas();
        const plantillasDisponiblesActuales = this.estadoFlujo.plantillas.disponibles ?? [];
        this.estadoFlujo.plantillas = this.crearPlantillasFlujoBase();
        this.estadoFlujo.plantillas.disponibles = [...plantillasDisponiblesActuales];
        this.sincronizarPlantillasOtorgadasPorRaza();
        this.estadoFlujo.habilidades = this.crearHabilidadesFlujoBase();
        this.estadoFlujo.conjuros = this.crearConjurosFlujoBase();
        this.personajeCreacion.Plantillas = [];
        this.personajeCreacion.desgloseClases = [];
        this.personajeCreacion.Orden_niveles = [];
        this.personajeCreacion.Clases = '';
        this.personajeCreacion.Conjuros = [];
        this.personajeCreacion.Claseas = [];
        this.personajeCreacion.Dotes = [];
        this.personajeCreacion.DotesContextuales = [];
        this.personajeCreacion.enemigosPredilectos = [];
        this.idsEspecialesInternosActivos.clear();
        this.idsDotesInternosActivos.clear();
        this.dotesPendientes = [];
        this.secuenciaDotePendiente = 1;
        this.dotesProgresionConcedidas = 0;
        this.dotesExtraRazaConcedidas = 0;
        this.dotesAdicionalesRazaConcedidas = 0;
        this.dotesPorNivelLanzadorConcedidas = 0;
        this.dotesProgresionRacialConcedidas.clear();
        this.eleccionesProgresionRacialConcedidas.clear();
        this.racialesElegidosPorProgresion = [];
        this.dotesRasgosGanadosConcedidas.clear();
        this.dgRacialSinClasesRepartido = false;
        this.dgsCompaneroRepartidos = 0;
        this.rangosDelCompaneroRepartidos = false;
        this.rangosDeLaMonturaRepartidos = false;
        this.habilidadesDeClasePorOrigen = {};
        this.firmasDotesPlantillaAplicadas.clear();
        this.plantillasConDotesDecididas.clear();
        this.conjurosSesionPlaceholderPorId = {};
        this.bonusNivelLanzadorPorClase = {};
        this.nivelLanzamientoRacialAplicado = 0;
        this.idiomasInicialesConcedidos = false;
        this.clasesCerradasPorMulticlase.clear();
        this.progresionLanzadorSelecciones = [];
        this.personajeCreacion.ProgresionMoldeador = { selecciones: [] };
        this.personajeCreacion.ConjurosAdicionales = { selecciones: [] };
        this.aumentosPendientesCaracteristica = [];
        this.aumentosProgresionConcedidos = 0;
        this.secuenciaAumentoPendiente = 1;
        this.personajeCreacion.Salvaciones.fortaleza.modsClaseos = [];
        this.personajeCreacion.Salvaciones.reflejos.modsClaseos = [];
        this.personajeCreacion.Salvaciones.voluntad.modsClaseos = [];
        this.agregarDotesDeRaza(razaEfectiva);
        this.recalcularTipoYSubtiposDerivados();
        // La base de las ventajas se toma de la raza nueva antes de recalcularlas: con la base de antes (la raza anterior
        // o ninguna), el recálculo de `limpiarVentajasDesventajas` dejaba el personaje sin los raciales de su raza.
        this.estadoFlujo.ventajas.baseCaracteristicas = null;
        this.sincronizarBaseVentajasDesdePersonaje();
        this.limpiarVentajasDesventajas();
        this.inicializarHabilidadesBase(true);
        this.recalcularEfectosVentajas();
        this.programarPersistenciaBorradorLocal();
        return true;
    }

    setPlantillasDisponibles(plantillas: Plantilla[]): void {
        this.estadoFlujo.plantillas.disponibles = [...plantillas];
        this.sincronizarPlantillasOtorgadasPorRaza();
        this.recalcularSimulacionPlantillas();
    }

    /**
     * Los rasgos a elegir de la plantilla para el selector de rasgos opcionales, con lo que cumple de sus prerrequisitos;
     * vacío si no tiene.
     */
    gruposAElegirDeLaPlantilla(plantilla: Plantilla): GrupoRacialOpcionalModal[] {
        const grupos = gruposDeLaPlantilla(plantilla);
        return grupos.length < 1 ? []
            : evaluarGruposParaSelectorRacial(grupos, this.identidadPrerrequisitosActual(), this.caracteristicasActuales({ sinValor: 'sinComprobar' }));
    }

    /** Toma la plantilla con lo elegido de sus rasgos a elegir; `false` si ya la tiene o falta algo por elegir. */
    agregarPlantillaSeleccion(plantilla: Plantilla, seleccion: SeleccionRacialesOpcionales | null = null): boolean {
        if (this.estadoFlujo.plantillas.seleccionadas.some(p => p.Id === plantilla.Id))
            return false;
        const conLoElegido = plantillaConSusElecciones(plantilla, seleccion);
        if (!conLoElegido)
            return false;

        this.estadoFlujo.plantillas.seleccionadas.push(conLoElegido);
        this.recalcularSimulacionPlantillas();
        return true;
    }

    quitarPlantillaSeleccion(idPlantilla: number): void {
        const idObjetivo = toNumber(idPlantilla);
        if (idObjetivo <= 0 || this.esPlantillaConfirmada(idObjetivo))
            return;

        this.estadoFlujo.plantillas.seleccionadas = this.estadoFlujo.plantillas.seleccionadas
            .filter((p) => toNumber(p.Id) !== idObjetivo);
        this.recalcularSimulacionPlantillas();
    }

    limpiarPlantillasSeleccion(): void {
        const idsConfirmadas = this.getIdsPlantillasConfirmadasSet();
        this.estadoFlujo.plantillas.seleccionadas = idsConfirmadas.size < 1
            ? []
            : this.estadoFlujo.plantillas.seleccionadas
                .filter((plantilla) => idsConfirmadas.has(toNumber(plantilla?.Id)));
        this.recalcularSimulacionPlantillas();
    }

    confirmarSeleccionActualPlantillas(): void {
        // Lo que dan las plantillas (sus DG, sus dotes, sus incrementos) no es de ningún nivel de clase.
        this.nivelEnCurso = null;
        const merged = this.getIdsPlantillasConfirmadasSet();
        this.estadoFlujo.plantillas.seleccionadas.forEach((plantilla) => {
            const id = toNumber(plantilla?.Id);
            if (id > 0)
                merged.add(id);
        });
        this.estadoFlujo.plantillas.confirmadasIds = Array.from(merged);
    }

    getPlantillasSeleccionadasPendientesConfirmacion(): Plantilla[] {
        const idsConfirmadas = this.getIdsPlantillasConfirmadasSet();
        return (this.estadoFlujo.plantillas.seleccionadas ?? [])
            .filter((plantilla) => !idsConfirmadas.has(toNumber(plantilla?.Id)))
            .map((plantilla) => this.clonarProfundo(plantilla));
    }

    esPlantillaConfirmada(idPlantilla: number): boolean {
        const idObjetivo = toNumber(idPlantilla);
        if (idObjetivo <= 0)
            return false;
        return this.getIdsPlantillasConfirmadasSet().has(idObjetivo);
    }

    esPlantillaOtorgadaPorRaza(idPlantilla: number): boolean {
        const idObjetivo = toNumber(idPlantilla);
        if (idObjetivo <= 0)
            return false;
        return (this.estadoFlujo.plantillas.otorgadasRazaIds ?? [])
            .some((id) => toNumber(id) === idObjetivo);
    }

    setRetornoFinNivelPendientePlantillas(activo: boolean): void {
        this.estadoFlujo.plantillas.retornoFinNivelPendiente = !!activo;
    }

    consumirRetornoFinNivelPendientePlantillas(): boolean {
        const activo = !!this.estadoFlujo.plantillas.retornoFinNivelPendiente;
        this.estadoFlujo.plantillas.retornoFinNivelPendiente = false;
        return activo;
    }

    recalcularSimulacionPlantillas(): void {
        this.recalcularTipoYSubtiposDerivados();
        this.recalcularEfectosVentajas();
    }

    setCatalogosVentajas(ventajas: VentajaDetalle[], desventajas: VentajaDetalle[]): void {
        this.estadoFlujo.ventajas.catalogoVentajas = [...ventajas];
        this.estadoFlujo.ventajas.catalogoDesventajas = [...desventajas];
        this.sanitizarSeleccionesVentajas();
        this.recalcularEfectosVentajas();
    }

    setCatalogoHabilidades(habilidades: HabilidadBasicaDetalle[]): void {
        this.estadoFlujo.ventajas.catalogoHabilidades = [...habilidades];
        const debeInicializar = (this.personajeCreacion.Habilidades?.length ?? 0) < 1;
        this.inicializarHabilidadesBase(debeInicializar);
        this.recalcularEfectosVentajas();
    }

    setCatalogoHabilidadesCustom(habilidades: HabilidadBasicaDetalle[]): void {
        this.estadoFlujo.ventajas.catalogoHabilidadesCustom = [...habilidades];
    }

    setCatalogoIdiomas(idiomas: IdiomaDetalle[]): void {
        this.estadoFlujo.ventajas.catalogoIdiomas = [...idiomas];
        this.sanitizarIdiomasEnVentajas();
        this.recalcularEfectosVentajas();
    }

    setCatalogoTiposCriatura(tipos: TipoCriatura[]): void {
        this.catalogoTiposCriatura = [...tipos];
        this.recalcularTipoYSubtiposDerivados();
    }

    /**
     * El ataque base y las salvaciones base de los DG de una plantilla (los del animal base de un licántropo), que la API
     * calcula por las progresiones de su tipo (`Licantronia_dg.Ataque_base`…): «suma el ataque base [...] y las
     * salvaciones base del animal base» (Manual de monstruos, «Licántropo»). `null` si la plantilla no añade DG o no los
     * trae (sin tipo, o una caché de antes).
     */
    private basesDeDgsDePlantilla(plantilla: Plantilla): BasesDeDgs | null {
        const dg = plantilla?.Licantronia_dg;
        if (dgsDePlantilla(plantilla) <= 0 || !dg)
            return null;
        const bases = [dg.Ataque_base, dg.Fortaleza, dg.Reflejos, dg.Voluntad];
        if (bases.some((valor) => typeof valor !== 'number' || !Number.isFinite(valor)))
            return null;
        return { ataqueBase: dg.Ataque_base!, fortaleza: dg.Fortaleza!, reflejos: dg.Reflejos!, voluntad: dg.Voluntad! };
    }

    /** La tabla del compañero animal y sus aptitudes por nivel (`GET /companeros/progresion` o su caché). */
    setProgresionCompanero(progresion: CompaneroProgresion | null): void {
        this.progresionCompanero = progresion;
    }

    /** Los manuales que admite la campaña (`null`, cualquiera): de ellos sale todo lo que ofrece el motor. */
    get ManualesDeLaCampana(): ManualesDeLaCampana | null {
        return this.manualesDeLaCampana;
    }

    ponerManualesDeLaCampana(manuales: ManualesDeLaCampana | null): void {
        this.manualesDeLaCampana = manuales;
    }

    /** Los trucos y los fines de Trato con animales (`GET /trucos` o su caché `Trucos`). */
    setCatalogoTrucos(trucos: Truco[] | null | undefined): void {
        this.catalogoTrucos = [...(trucos ?? [])];
    }

    get CatalogoTrucos(): Truco[] {
        return [...this.trucosOfrecidos];
    }

    /** Los nombres de lo que elige la mascota (sus dotes, sus trucos y sus habilidades, por su id), para «Lo que cambia» de las sesiones. */
    nombresDeLoQueEligeLaMascota(): NombresDeLaMascota {
        return {
            dote: (id) => this.doteDelCatalogo(id)?.Nombre ?? `dote ${id}`,
            truco: (id) => this.catalogoTrucos.find((t) => t.Id === id)?.Nombre ?? `truco ${id}`,
            habilidad: (id) => (this.estadoFlujo.ventajas.catalogoHabilidades ?? []).find((h) => h.Id_habilidad === id)?.Nombre ?? `habilidad ${id}`,
        };
    }

    /** Las tablas del familiar, sus aptitudes por nivel y sus pseudoplantillas (`GET /familiares/progresion` o su caché). */
    setProgresionFamiliar(progresion: FamiliarProgresion | null): void {
        this.progresionFamiliar = progresion;
    }

    /** Las tablas de la montura, lo que da cada nivel y las plantillas con resistencia a conjuros (`GET /monturas/progresion`). */
    setProgresionMontura(progresion: MonturaProgresion | null): void {
        this.progresionMontura = progresion;
    }

    /** Las criaturas que pueden ser montura (`construirCatalogoMonturasDesdeMonstruos`), para las listas cerradas. */
    setCatalogoMonturas(catalogo: MonturaDelPersonaje[]): void {
        this.catalogoMonturas = [...(catalogo ?? [])];
    }

    setCatalogoSubtipos(subtipos: SubtipoResumen[]): void {
        this.catalogoSubtipos = [...(subtipos ?? [])];
        // El subtipo que da cambiar de tipo (`Al_cambiar_tipo`) y el que conserva la Constitución salen de este catálogo.
        if ((this.estadoFlujo.plantillas.seleccionadas ?? []).length > 0)
            this.recalcularTipoYSubtiposDerivados();
        else if (this.personajeCreacion?.Tipo_criatura)
            this.sincronizarCaracteristicasPerdidasConTipoActual();
        this.recalcularNepExperienciaOro();
        // Las vulnerabilidades a la energía de sus subtipos salen de este catálogo (tanda 8z).
        this.recalcularVulnerabilidadesEnergia();
    }

    setTablaCarga(filas: FilaCapacidadCarga[]): void {
        this.tablaCarga = [...(filas ?? [])];
        this.recalcularCapacidadCarga();
    }

    setCatalogoTamanos(tamanos: Tamano[]): void {
        this.catalogoTamanos = [...(tamanos ?? [])];
        this.recalcularCapacidadCarga();
    }

    /** El catálogo de tipos de dado (`GET /tipos-dado`): de sus nombres sale la escalera de dados. */
    setCatalogoTiposDado(tipos: { Nombre?: string | null; }[]): void {
        this.escaleraDados = (tipos ?? []).map((tipo) => carasDado(tipo?.Nombre)).filter((caras) => caras > 0);
    }

    setCatalogoClases(clases: Clase[]): void {
        this.catalogoClases = [...clases];
    }

    /** El catálogo de clases del motor (las fuentes de la mascota, el coste de perderla u obtener otra). */
    get CatalogoClases(): Clase[] {
        return [...this.catalogoClases];
    }

    setCatalogoDotes(dotes: Dote[]): void {
        this.catalogoDotes = [...(dotes ?? [])];
    }

    /** Magic of Incarnum: la tabla de capacidad de esencia y el catálogo de fusiones (para el bloque del borrador). */
    setCatalogosIncarnum(capacidad: CapacidadEsencia[], fusiones: Fusion[], chakras: Chakra[] = []): void {
        this.capacidadEsencia = [...(capacidad ?? [])];
        this.catalogoFusiones = [...(fusiones ?? [])];
        this.catalogoChakras = [...(chakras ?? [])];
    }

    /**
     * Las energías de los tipos de daño (`energiasDeLosTiposDeDano`; Q5 de las correcciones del máster a la 8h). Con ellas
     * cuentan las resistencias de las aptitudes a la energía elegida (tanda 8w): llegan después de un borrador restaurado.
     */
    setCatalogoEnergias(energias: readonly { Id: number; Nombre: string; }[]): void {
        this.catalogoEnergias = [...(energias ?? [])];
        this.recalcularResistenciasEnergia();
    }

    /**
     * Las fusiones (el motor de las sesiones, `MotorDesdeFichaService`): con ellas cuentan las resistencias de los moldeados
     * de su formación guardada (E6 de la revisión del máster de la 8y).
     */
    setCatalogoFusiones(fusiones: Fusion[]): void {
        this.catalogoFusiones = [...(fusiones ?? [])];
        this.recalcularResistenciasEnergia();
    }

    getCatalogoFusiones(): Fusion[] {
        return this.catalogoFusiones;
    }

    /**
     * Magic of Incarnum: el bloque `incarnum` del personaje que se está creando, con el mismo cálculo que la ficha de la
     * API (`calcularIncarnumBorrador`), y la formación de partida si se da. `null` si no tiene nada de incarnum.
     */
    getIncarnumBorrador(formacion: FormacionIncarnumDto | null = null): PersonajeIncarnum | null {
        return calcularIncarnumBorrador(this.entradaIncarnumBorrador(formacion));
    }

    private entradaIncarnumBorrador(formacion: FormacionIncarnumDto | null): EntradaIncarnumBorrador {
        const pj = this.personajeCreacion;
        const clases = (pj.desgloseClases ?? [])
            .filter((entrada) => `${entrada?.Nombre ?? ''}`.trim().length > 0)
            .map((entrada) => {
                const clase = this.obtenerClaseDeDesglose(entrada);
                return {
                    clase,
                    nombre: `${entrada.Nombre}`.trim(),
                    nivel: Math.max(0, toInt(entrada?.Nivel)),
                    // El moldeado de un nivel de sustitución tomado, si la clase no moldea (el monje skarn de 10.º).
                    moldeadoSustitucion: moldeadoDeSusSustituciones(clase, this.sustitucionesTomadasDe(clase)),
                };
            });
        // Los aumentos de clase moldeadora, los chakras que abren sus clases y su capacidad de más; los de una ex clase que
        // pierde su magia, no.
        const sinMagia = new Set((pj.desgloseClases ?? [])
            .filter((entrada) => (entrada as any)?.Ex?.Pierde_magia === true)
            .map((entrada) => toInt(this.obtenerClaseDeDesglose(entrada)?.Id))
            .filter((id) => id > 0));
        const aumentos = aumentosMoldeadorPorClase(pj.ProgresionMoldeador?.selecciones, clases, sinMagia);
        clases.forEach((c) => (c as EntradaIncarnumBorrador['clases'][number]).aumentos = aumentos.get(toInt(c.clase?.Id)) ?? []);
        // La esencia de las aptitudes de clase sale de su clase del catálogo (y de sus niveles de sustitución: la
        // Perspicacia defensiva del monje skarn); cuenta la de las que tiene el personaje.
        const idsEspeciales = new Set((pj.Claseas ?? []).map((especial) => toInt((especial as any)?.Id)).filter((id) => id > 0));
        const especiales = new Map<number, { id: number; nombre: string; esencia: ReturnType<typeof normalizarEsenciaRasgo>; nivelClase: number; }>();
        // La suma de los niveles de las clases que dan cada especial, para la capacidad por nivel de clase (la Mejora de las púas).
        const nivelesDe = new Map<number, number>();
        const contarEspecial = (item: { Especial?: Record<string, any>; } | null | undefined) => {
            const id = toInt(item?.Especial?.['Id']);
            const esencia = normalizarEsenciaRasgo(item?.Especial?.['Esencia']);
            if (id > 0 && esencia && idsEspeciales.has(id) && !especiales.has(id))
                especiales.set(id, { id, nombre: `${item?.Especial?.['Nombre'] ?? ''}`.trim(), esencia, nivelClase: 0 });
            return id;
        };
        clases.forEach(({ clase, nivel }) => {
            const deLaClase = new Set<number>([
                ...(clase?.Desglose_niveles ?? [])
                    .filter((fila) => toInt(fila?.Nivel) <= nivel)
                    .flatMap((fila) => (fila?.Especiales ?? []).map(contarEspecial)),
                ...especialesDeSusSustituciones(clase, this.sustitucionesTomadasDe(clase)).map(contarEspecial),
            ]);
            deLaClase.forEach((id) => nivelesDe.set(id, (nivelesDe.get(id) ?? 0) + nivel));
        });
        especiales.forEach((especial) => especial.nivelClase = nivelesDe.get(especial.id) ?? 0);
        const partes = this.getPartesNivelPersonaje();
        return {
            clases,
            chakrasDeClases: chakrasDeSusClases(clases, sinMagia),
            capacidadDeClases: capacidadExtraDeSusClases(clases, sinMagia),
            dotes: (pj.DotesContextuales ?? []).map((item) => ({
                dote: this.doteDelCatalogo(toNumber(item?.Dote?.Id)) ?? item?.Dote,
                idExtra: toInt(item?.Contexto?.Id_extra),
            })),
            // Con su moldeado, si moldea como una clase (el dragón de incarnum, el gigante totémico).
            raciales: (pj.Raciales ?? []).map((racial) => ({
                id: toInt(racial?.Id), nombre: `${racial?.Nombre ?? ''}`.trim(), esencia: racial?.Esencia, moldeado: racial?.Moldeado ?? null,
            })),
            especiales: Array.from(especiales.values()),
            puntuaciones: Object.fromEntries(CARACTERISTICAS.map((caracteristica) => [normalizarTexto(caracteristica), toNumber(pj[caracteristica])])),
            // Sin Constitución (la quita su tipo), los chakras que la piden no están (el del alma).
            sinConstitucion: this.sinPuntuacionDeConstitucion(),
            chakrasConConstitucion: this.catalogoChakras.filter((c) => c.Requiere_constitucion)
                .map(refDe),
            // La fila del moldeado racial de su categoría de edad y, sin nivel de moldeador propio, sus DG raciales.
            idCategoriaEdad: pj.CategoriaEdad?.categoria?.Id ?? null,
            dgsRaciales: Math.max(0, toInt(partes.dgsRaza)),
            nivelPersonaje: dgsTotales(partes),
            capacidad: this.capacidadEsencia,
            formacion,
            fusiones: this.catalogoFusiones,
        };
    }

    setCatalogoArmasDotes(catalogo: Array<{ Id: number; Nombre: string; Id_tipo_arma?: number | null; }>): void {
        this.catalogoArmasDotes = this.normalizarCatalogoExtras(catalogo);
        this.catalogoArmasConTipo = [...(catalogo ?? [])];
    }

    /**
     * El catálogo de armas con los tipos que les da la raza elegida (`Armas_como_tipo`: el urgrosh enano, marcial para el
     * enano; tanda 8u, `conLasDeSuRaza`): lo leen la lista de *Competencia con arma marcial* y los grupos de un tipo.
     */
    private catalogoArmasDeSuRaza(): ElementoConTipoArma[] {
        const raza = this.razaDelCuerpo?.Armas_como_tipo;
        if (this.armasDeSuRaza?.catalogo !== this.catalogoArmasConTipo || this.armasDeSuRaza.raza !== raza)
            this.armasDeSuRaza = { catalogo: this.catalogoArmasConTipo, raza, armas: conLasDeSuRaza(this.catalogoArmasConTipo, raza) };
        return this.armasDeSuRaza.armas;
    }

    /** Las aptitudes del catálogo (`GET /clases/habilidades`): se quedan las que dan competencias (`especialesConCompetencias`). */
    setCatalogoEspeciales(especiales: ReadonlyArray<{ Id?: number; Competencias?: Competencias | null; } & AptitudConSubtipo> | null | undefined): void {
        this.especialesConCompetencias = new Map();
        this.aptitudesConSubtipo = new Map();
        (especiales ?? []).forEach((especial) => {
            const id = toInt(especial?.Id);
            const competencias = especial?.Competencias;
            if (id > 0 && competencias && Object.values(competencias).some((lista) => (lista?.length ?? 0) > 0))
                this.especialesConCompetencias.set(id, { Id: id, Competencias: competencias });
            // Tanda 8z: las que dan un subtipo, para sus vulnerabilidades a la energía.
            if (id > 0 && (toInt(especial?.Subtipo?.Id) > 0 || toInt(especial?.Subtipo_del_extra_de?.Id) > 0
                || (especial?.Extras ?? []).some((extra) => toInt(extra?.Subtipo?.Id) > 0)))
                this.aptitudesConSubtipo.set(id, especial);
        });
        this.recalcularVulnerabilidadesEnergia();
    }

    setCatalogoArmadurasDotes(catalogo: Array<{ Id: number; Nombre: string; Es_escudo?: boolean; }>): void {
        this.catalogoArmadurasDotes = this.normalizarCatalogoExtras(catalogo);
    }

    setCatalogoGruposArmasDotes(catalogo: Array<{ Id: number; Nombre: string; Id_tipo_arma?: number | null; }>): void {
        this.catalogoGruposArmasDotes = this.normalizarCatalogoExtras(catalogo);
        this.catalogoGruposArmasConTipo = [...(catalogo ?? [])];
    }

    setCatalogoGruposArmadurasDotes(catalogo: Array<{ Id: number; Nombre: string; }>): void {
        this.catalogoGruposArmadurasDotes = this.normalizarCatalogoExtras(catalogo);
    }

    /**
     * El catálogo de armas, armaduras o grupos que ha recibido el motor, para las competencias directas que añade «Corregir
     * la ficha» (`colecciones.competencia_*`).
     */
    catalogoDeCompetencias(clave: 'competencia_arma' | 'competencia_armadura' | 'competencia_grupo_arma' | 'competencia_grupo_armadura')
        : ReadonlyArray<{ Id: number; Nombre: string; }> {
        switch (clave) {
            case 'competencia_arma': return this.catalogoArmasDotes;
            case 'competencia_armadura': return this.catalogoArmadurasDotes;
            case 'competencia_grupo_arma': return this.catalogoGruposArmasDotes;
            default: return this.catalogoGruposArmadurasDotes;
        }
    }

    setCatalogoEscuelasDotes(catalogo: Array<{ Id: number; Nombre: string; }>): void {
        this.catalogoEscuelasDotes = this.normalizarCatalogoExtras(catalogo);
    }

    setCatalogoConjuros(conjuros: Conjuro[]): void {
        this.catalogoConjuros = [...(conjuros ?? [])];
        this.conjurosSesionPlaceholderPorId = {};
    }

    /**
     * Los descriptores de conjuro con sus `Dotes_requeridas` (sin la dote, sus conjuros no se pueden elegir) y su
     * `Actitud` (los de un alineamiento opuesto).
     */
    setCatalogoDescriptoresConjuros(descriptores: ConjuroCatalogItem[]): void {
        this.dotesPorDescriptor = dotesRequeridasPorDescriptor(descriptores);
        this.actitudPorDescriptor = actitudesDeDescriptores(descriptores);
    }

    setCatalogoDominios(dominios: DominioDetalle[]): void {
        this.catalogoDominios = [...dominios];
    }

    setCatalogoRegiones(regiones: RegionDetalle[]): void {
        this.catalogoRegiones = [...(regiones ?? [])];
    }

    setCatalogoDeidades(deidades: DeidadDetalle[]): void {
        this.catalogoDeidades = [...deidades];
    }

    /** Por qué no puede tomar un nivel de esa clase de línea de sangre; `null` si puede o si no lo es. */
    private motivoDeSuLinea(clase: Clase): string | null {
        const dgsRaza = toInt(this.razaSeleccionada?.Dgs_adicionales?.Cantidad);
        return motivoClaseDeLinea(clase, this.lineaDeSangreActual(), dgsRacialesQueCuentan(dgsRaza, 1) + this.getDgsClasesActual());
    }

    /**
     * Si puede tomar un nivel de `clase`, con sus razones. Con `soloPrerrequisitos`, solo si cumple lo que pide (sus
     * prerrequisitos), sin mirar si puede subirla (el nivel máximo, el cierre por multiclase y las reglas de las clases de
     * monstruo): es lo que comparan quienes miran qué deja de cumplir una clase que ya tiene (`razonesDeSusClases`), también
     * una de prestigio terminada.
     */
    evaluarClaseParaSeleccion(clase: Clase, { soloPrerrequisitos = false }: { soloPrerrequisitos?: boolean; } = {}): ClaseEvaluacionResultado {
        const siguienteNivel = this.obtenerSiguienteNivelClase(clase.Nombre);
        // Por encima de su tabla, solo con la progresión épica y con un nivel épico (`progresion-epica.ts`; tanda 3).
        const motivoNivel = soloPrerrequisitos ? null
            : motivoNivelDeClase(clase, siguienteNivel, nivelEfectivoPersonaje(this.getPartesNivelPersonaje()) + 1);
        if (motivoNivel) {
            return {
                estado: 'blocked_failed',
                razones: [motivoNivel],
                advertencias: [],
            };
        }
        if (!soloPrerrequisitos && this.clasesCerradasPorMulticlase.has(normalizarTexto(clase?.Nombre ?? ''))) {
            return {
                estado: 'blocked_failed',
                razones: [`Tras ganar un nivel de otra clase ya no puede volver a subir de ${`${clase?.Nombre ?? ''}`.trim().toLowerCase()}`],
                advertencias: [],
            };
        }
        // Las clases de monstruo (`clases-de-monstruo.ts`): la de su raza desde el 1.er nivel y una progresión obligatoria
        // hasta terminarla; la que lleva una raza mutada, solo con esa raza. Las mismas que comprueba el alta.
        const motivoMonstruo = soloPrerrequisitos ? null : motivoClaseDeMonstruo(clase, this.contextoClasesDeMonstruo());
        if (motivoMonstruo) {
            return {
                estado: 'blocked_failed',
                razones: [motivoMonstruo],
                advertencias: [],
            };
        }
        // Los niveles de una línea de sangre, solo con la suya y nunca como primer nivel (`lineas-de-sangre.ts`).
        const motivoLinea = soloPrerrequisitos ? null : this.motivoDeSuLinea(clase);
        if (motivoLinea) {
            return {
                estado: 'blocked_failed',
                razones: [motivoLinea],
                advertencias: [],
            };
        }
        // La clase solo de PNJ (`Solo_pnj`), en un PJ; también al subir de nivel (el tipo viene de su ficha).
        const motivoSoloPnj = soloPrerrequisitos ? null : motivoClaseSoloPnj(clase, this.TipoPersonajeCreacion);
        if (motivoSoloPnj) {
            return {
                estado: 'blocked_failed',
                razones: [motivoSoloPnj],
                advertencias: [],
            };
        }

        // Las aptitudes que perdió por una ex clase (`Perdida_por`; tanda 8g, dictamen A) no le dejan entrar en una clase, pero
        // no le impiden seguir en la que ya tiene.
        const sinLasPerdidas = siguienteNivel <= 1;
        return evaluarElegibilidadClase(clase,
            this.unaVez(`clase|${sinLasPerdidas}`, () => this.contextoDeClasesActual(sinLasPerdidas)));
    }

    /** El contexto de los prerrequisitos de las clases con lo que tiene ahora el personaje (`evaluarClaseParaSeleccion`). */
    private contextoDeClasesActual(sinLasPerdidas: boolean): ClaseEvaluacionContexto {
        const identidad = this.identidadPrerrequisitosActual();

        const idiomas = (this.personajeCreacion.Idiomas ?? [])
            .map((idioma) => {
                const nombre = `${idioma?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return null;
                return {
                    id: this.resolverIdIdiomaPorNombre(nombre),
                    nombre,
                };
            })
            .filter((item): item is { id: number | null; nombre: string; } => !!item);

        const dotesDesdeContexto = (this.personajeCreacion.DotesContextuales ?? [])
            .reduce<AptitudParaPrerrequisitos[]>((acc, item) => {
                const nombre = `${item?.Dote?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return acc;
                const idExtra = toNumber(item?.Contexto?.Id_extra);
                acc.push({
                    id: toNumber(item?.Dote?.Id) > 0 ? toNumber(item?.Dote?.Id) : null,
                    nombre,
                    idExtra: idExtra > 0 ? idExtra : null,
                    extra: `${item?.Contexto?.Extra ?? ''}`.trim(),
                    ...(item?.Contexto?.Extra_arma_natural === true ? { armaNatural: true } : {}),
                });
                return acc;
            }, []);
        const dotesLegacy = (this.personajeCreacion.Dotes ?? [])
            .reduce<AptitudParaPrerrequisitos[]>((acc, item) => {
                const nombre = `${item?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return acc;
                acc.push({
                    id: null,
                    nombre,
                    idExtra: null,
                    extra: '',
                });
                return acc;
            }, []);
        // Con las aptitudes cuyos prerrequisitos cumplen las suyas sin sumarse (`Cumple_como`; H3 de la revisión de la 8e).
        const claseas = this.aptitudesParaPrerrequisitos({ sinLasPerdidas });
        const habilidades = this.habilidadesParaPrerrequisitos();
        const conjuros = (this.personajeCreacion.Conjuros ?? [])
            .reduce<ConjuroConTipos[]>((acc, conjuro) => {
                const nombre = `${conjuro?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return acc;
                // De qué tipo de clase lo lanza (la de su origen; tanda 8b, `Tipo_lanzamiento`).
                const origen = `${(conjuro as any)?.Clase_origen ?? (conjuro as any)?.Origen_clase ?? ''}`.trim();
                const claseOrigen = origen.length > 0
                    ? this.catalogoClases.find((item) => normalizarTexto(item?.Nombre ?? '') === normalizarTexto(origen))
                    : undefined;
                // Sin origen (fichas antiguas), los tipos de sus clases que lo tienen en su lista (H8 de la revisión de la
                // tanda 8b).
                acc.push(this.conjuroParaPrerrequisitos(conjuro,
                    origen.length > 0 ? tiposDeLanzamientoDeClase(claseOrigen) : this.tiposDeSuLista(toNumber(conjuro?.Id)) ?? [],
                    this.nivelMasAltoEnSusListas(conjuro)));
                return acc;
            }, []);
        // «Poder lanzar» (`conjuro_conocido`; D2 de la tanda 8a de las reglas épicas): sus conocidos y los de su libro y,
        // de una clase que prepara de toda su lista, su lista y sus dominios hasta el nivel que ya lanza.
        const claveConjuro = (conjuro: { id: number | null; nombre: string; }) => conjuro.id !== null ? `id:${conjuro.id}` : `nombre:${normalizarTexto(conjuro.nombre)}`;
        const porClave = new Map(conjuros.map((conjuro) => [claveConjuro(conjuro), conjuro]));
        this.resolverConjurosAccesiblesParaPrerrequisitosDote(preparaDeTodaSuLista).forEach((conjuro) => {
            const clave = claveConjuro(conjuro);
            const previo = porClave.get(clave);
            if (previo) {
                previo.tipos = [...new Set([...previo.tipos, ...conjuro.tipos])];
                previo.nivel = Math.max(previo.nivel, conjuro.nivel);
            }
            else {
                const nuevo = { ...conjuro, tipos: [...conjuro.tipos] };
                porClave.set(clave, nuevo);
                conjuros.push(nuevo);
            }
        });
        const dominios = (this.personajeCreacion.Dominios ?? [])
            .map((item) => {
                const nombre = `${item?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return null;
                return {
                    id: this.resolverIdDominioPorNombre(nombre),
                    nombre,
                };
            })
            .filter((item): item is { id: number | null; nombre: string; } => !!item);
        const nombreEscuelaEspecialista = `${this.personajeCreacion?.Escuela_especialista?.Nombre ?? ''}`.trim();
        const compartido = this.contextoCompartidoDePrerrequisitos(identidad, habilidades);

        return {
            ...compartido,
            caracteristicas: this.caracteristicasActuales(),
            ataqueBase: this.ataqueBaseParaPrerrequisitos(),
            alineamiento: `${this.personajeCreacion.Alineamiento ?? ''}`,
            genero: `${this.personajeCreacion.Genero ?? ''}`,
            dotes: this.conArmasEquivalentesEnLasDotes(dotesConCuentaComo([...dotesDesdeContexto, ...dotesLegacy], (id) => this.doteDelCatalogo(id))),
            claseas,
            raciales: clavesDeEntidades(this.personajeCreacion.Raciales),
            conjuros,
            idiomas,
            dominios,
            competenciasArmas: this.resolverCompetenciasArmasActuales(),
            competenciasArmaduras: this.resolverCompetenciasArmadurasActuales(),
            competenciasGrupoArmas: this.resolverCompetenciasGrupoArmasActuales(),
            competenciasGrupoArmaduras: this.resolverCompetenciasGrupoArmadurasActuales(),
            nivelesConjuroMaximos: {
                arcano: this.resolverNivelConjuroMaximoPorTipo('arcano'),
                divino: this.resolverNivelConjuroMaximoPorTipo('divino'),
                psionico: this.resolverNivelPoderPsionicoMaximo(),
            },
            dgTotal: this.resolverDgTotalActual(),
            reservaPsionica: this.resolverReservaPsionicaActual(),
            incarnum: incarnumParaPrerrequisitos(this.getIncarnumBorrador()),
            escuelaEspecialista: {
                id: this.resolverIdEscuelaPorNombre(nombreEscuelaEspecialista),
                nombre: nombreEscuelaEspecialista,
                nivelArcano: compartido.lanzador.arcano,
            },
            deidad: this.deidadParaPrerrequisitos(),
            gradosSumados: this.gradosSumadosDelPersonaje(),
            salvacionesBase: this.salvacionesBaseConEpicas(),
            exClases: this.exClasesParaPrerrequisitos(),
            tiposDeSuLista: (idConjuro) => this.tiposDeSuLista(idConjuro),
            enemigosPredilectos: new Set(this.getEnemigosPredilectos().map((enemigo) => enemigo.id)),
            armasDeLosGrupos: this.catalogoGruposArmasConTipo.length < 1 ? undefined
                : (idsGrupos) => armasDeGrupos(idsGrupos.map((id) => ({ id, nombre: '' })), this.catalogoGruposArmasConTipo, this.catalogoArmasConTipo),
            competenciaDeSuRaza: (idDote, idArma) => this.suRazaDaLaCompetenciaDe(idDote, idArma),
        };
    }

    /**
     * Si por su raza ya es competente con un arma exótica de las que se eligen con esa dote (el urgrosh enano del enano y
     * *Competencia con arma exótica*, *Manual del jugador*, pág. 13): con `idArma` o, con 0, con alguna de las que su raza trata
     * como de otro tipo. Qué arma admite la dote se mira sin la raza: para la dote, el urgrosh sigue siendo exótico.
     */
    private suRazaDaLaCompetenciaDe(idDote: number, idArma: number): boolean {
        const deSuRaza = (this.razaDelCuerpo?.Armas_como_tipo ?? []).map((item) => toInt(item?.Arma?.Id))
            .filter((id) => id > 0 && (idArma <= 0 || id === idArma));
        const dote = deSuRaza.length > 0 ? this.doteDelCatalogo(idDote) : null;
        return !!dote && (dote.Competencias_otorgadas?.Armas ?? []).some((arma) => leerComodin(arma?.Arma_comodin) === 'elegir')
            && deSuRaza.some((id) => this.esCompetenteConArma(id, '') && this.doteAdmiteElArma(dote, id, this.catalogoArmasConTipo));
    }

    /** Un conjuro como lo comparan los prerrequisitos, con el nivel al que lo tiene. */
    private conjuroParaPrerrequisitos(conjuro: Conjuro, tipos: string[], nivel: number): ConjuroConTipos {
        const delCatalogo = this.obtenerConjuroCatalogoPorId(toInt(conjuro?.Id)) ?? conjuro;
        const id = toNumber(conjuro?.Id);
        const idEscuela = toNumber(conjuro?.Escuela?.Id) || toNumber(delCatalogo?.Escuela?.Id);
        return {
            id: id > 0 ? id : null,
            nombre: `${conjuro?.Nombre ?? ''}`.trim(),
            idEscuela: idEscuela > 0 ? idEscuela : null,
            escuela: `${conjuro?.Escuela?.Nombre || delCatalogo?.Escuela?.Nombre || ''}`.trim(),
            tipos,
            nivel,
            descriptores: (delCatalogo?.Descriptores ?? []).map((descriptor) => toInt(descriptor?.Id)),
            dominios: nivelesDeDominioDelConjuro(delCatalogo).map((dominio) => dominio.id),
        };
    }

    /** Los nombres de sus dominios, normalizados. */
    private nombresDeSusDominios(): Set<string> {
        return new Set((this.personajeCreacion?.Dominios ?? []).map((dominio) => normalizarTexto(dominio?.Nombre ?? '')).filter((nombre) => nombre.length > 0));
    }

    /** El nivel más alto al que un conjuro que conoce está en las listas de sus clases y sus dominios o, si no está, en cualquiera. */
    private nivelMasAltoEnSusListas(conjuro: Conjuro): number {
        const id = toInt(conjuro?.Id);
        const delCatalogo = this.obtenerConjuroCatalogoPorId(id) ?? conjuro;
        const susDominios = this.nombresDeSusDominios();
        const niveles = [
            ...this.susClasesConLista().flatMap((clase) => this.listadoConjurosDe(clase).filter((ref) => toInt(ref?.Id) === id).map((ref) => toInt(ref?.Nivel))),
            ...nivelesDeDominioDelConjuro(delCatalogo).filter((dominio) => susDominios.has(dominio.nombre)).map((dominio) => dominio.nivel),
        ];
        return Math.max(0, ...(niveles.length > 0 ? niveles : nivelesDeClaseDelConjuro(delCatalogo).map((clase) => clase.nivel)));
    }

    /**
     * Lo que miran las familias de prerrequisitos que comparten las clases y las dotes (`prerrequisitos-compartidos.ts`), con
     * lo que tiene ahora el personaje. `yaLaTiene`, al volver a juzgar una dote que ya tiene.
     */
    private contextoCompartidoDePrerrequisitos(identidad: IdentidadPrerrequisitos, habilidades: HabilidadParaPrerrequisitos[], yaLaTiene = false) {
        return {
            identidad,
            habilidades,
            lanzador: {
                arcano: this.resolverNivelLanzadorMaximoPorTipo('arcano'),
                divino: this.resolverNivelLanzadorMaximoPorTipo('divino'),
                psionico: this.resolverNivelLanzadorMaximoPorTipo('psionico'),
            },
            plantillas: clavesDeEntidades(this.personajeCreacion.Plantillas),
            tiposDote: this.tiposDeSusDotes(),
            region: this.regionParaPrerrequisitos(),
            catalogoRegiones: clavesDeEntidades(this.catalogoRegiones),
            // Las clases con las que lanza, para `lanzar_nivel_maximo` (reglas épicas, tanda 4) y `forma_de_lanzar`.
            clasesLanzadoras: this.clasesLanzadorasDelPersonaje(),
            conjurosSortilegos: conjurosDeSortilegas(this.personajeCreacion.Sortilegas),
            rasgosDeFicha: this.rasgosDeFichaParaPrerrequisitos(identidad),
            // «Poder adquirir un compañero nuevo» solo vale al elegir la dote (Libro de obras elevadas, pág. 41; GDM, pág.
            // 200): al volver a juzgar una que ya tiene, con su mascota ya elegida, se cumple.
            puedeSeleccionarCompanero: yaLaTiene || this.getEstadoCuposCompanero().cuposDisponibles > 0,
            companeros: (this.personajeCreacion.Companeros ?? []).map((companero) => ({
                idTamano: toInt(companero?.Tamano?.Id),
                nada: toInt(companero?.Movimientos?.Nadar) > 0,
            })),
            tamanoId: this.resolverTamanoActualId(),
        } satisfies ContextoPrerrequisitosCompartidos;
    }

    /**
     * Una entrada por dote y tipo, con cuál de sus dotes es (`vez`): `tipo_dote` cuenta las dotes de ese tipo (Metamagia
     * mejorada pide cuatro metamágicas; tanda 8a de las reglas épicas).
     */
    private tiposDeSusDotes(): TipoDeDoteDelPersonaje[] {
        const contextuales = (this.personajeCreacion.DotesContextuales ?? []).map((item) => ({
            id: toNumber(item?.Dote?.Id), nombre: `${item?.Dote?.Nombre ?? ''}`.trim(), tipos: item?.Dote?.Tipos,
        }));
        const nombres = new Set(contextuales.map((dote) => normalizarTexto(dote.nombre)));
        const antiguas = (this.personajeCreacion.Dotes ?? [])
            .map((dote) => ({ id: 0, nombre: `${dote?.Nombre ?? ''}`.trim(), tipos: undefined }))
            .filter((dote) => dote.nombre.length > 0 && !nombres.has(normalizarTexto(dote.nombre)));
        return [...contextuales, ...antiguas].flatMap((dote, vez) => {
            const tipos = dote.tipos ?? (this.catalogoDotes ?? []).find((item) => (dote.id > 0 && toNumber(item?.Id) === dote.id)
                || (dote.nombre.length > 0 && normalizarTexto(item?.Nombre ?? '') === normalizarTexto(dote.nombre)))?.Tipos ?? [];
            return tipos
                .map((tipo) => ({ id: toNumber(tipo?.Id) > 0 ? toNumber(tipo?.Id) : null, nombre: `${tipo?.Nombre ?? ''}`.trim(), idDote: dote.id, vez }))
                .filter((tipo) => tipo.id !== null || tipo.nombre.length > 0);
        });
    }

    /** Su región, por su id o por su nombre; la 0, «Sin región». */
    private regionParaPrerrequisitos(): { id: number | null; nombre: string; } {
        const pj = this.personajeCreacion as any;
        const raw = pj?.Region ?? pj?.region ?? null;
        const idRaw = raw?.Id ?? raw?.id ?? pj?.Id_region ?? pj?.id_region;
        const conDato = idRaw !== null && idRaw !== undefined && `${idRaw}`.trim().length > 0;
        const nombre = `${raw?.Nombre ?? raw?.nombre ?? (typeof raw === 'string' ? raw : '') ?? ''}`.trim();
        const id = toNumber(idRaw) > 0 ? toNumber(idRaw) : toNumber(this.resolverIdRegionPorNombre(nombre));
        const suya = id > 0 ? id : (conDato && toNumber(idRaw) === 0 ? 0 : null);
        return { id: suya, nombre: nombre || (suya === 0 ? 'Sin región' : this.resolverNombreRegionPorId(id)) };
    }

    /**
     * Las clases de las que es ex en la ficha guardada (`desgloseClases[].Ex`, de la API), con su nivel en ellas, para
     * `ex_clase` (el asolador; tanda 8d). En el alta ninguna lo lleva.
     */
    private exClasesParaPrerrequisitos(): ExClaseDelPersonaje[] {
        return (this.personajeCreacion?.desgloseClases ?? [])
            .filter((clase) => !!clase?.Ex && toNumber(clase?.Id) > 0)
            .map((clase) => ({ id: toNumber(clase.Id), nivel: toNumber(clase.Nivel) }));
    }

    /**
     * Su deidad para la deidad tutelar de las clases y las dotes (`Prerrequisitos.deidad`) y la dote con el arma de su deidad
     * (`Extra_arma_deidad`): la del catálogo (con su arma) o, si no está, su nombre.
     */
    private deidadParaPrerrequisitos(): { id: number | null; nombre: string; idArma: number | null; } | null {
        if (esSinDeidad(this.personajeCreacion.Deidad))
            return null;
        const deidad = this.obtenerDeidadSeleccionada();
        const nombre = `${deidad?.Nombre ?? this.personajeCreacion.Deidad ?? ''}`.trim();
        const idArma = toInt(deidad?.Arma?.Id);
        return nombre.length > 0 ? { id: deidad ? toInt(deidad.Id) : null, nombre, idArma: idArma > 0 ? idArma : null } : null;
    }

    /**
     * Las habilidades del personaje para los prerrequisitos de rangos de las clases y las dotes: cada hueco con sus rangos,
     * su especialidad (por su id o por su nombre entre los `Extras`) y las especialidades que admite su hueco. Las
     * personalizadas van con `custom`: sus ids son otros (la personalizada 2 no es Artesanía 1).
     */
    private habilidadesParaPrerrequisitos(): HabilidadParaPrerrequisitos[] {
        return (this.personajeCreacion.Habilidades ?? [])
            .filter((habilidad) => `${habilidad?.Nombre ?? ''}`.trim().length > 0)
            .map((habilidad) => {
                const idExtra = idExtraHabilidadParaGuardar(habilidad);
                return {
                    id: toNumber(habilidad?.Id) > 0 ? toNumber(habilidad?.Id) : null,
                    nombre: `${habilidad?.Nombre ?? ''}`.trim(),
                    // Con los gratuitos de sus rasgos (el zafiro, Trepar): son rangos.
                    rangos: rangosConGratuitos(habilidad),
                    idExtra: idExtra > 0 ? idExtra : null,
                    extra: `${habilidad?.Extra ?? ''}`.trim(),
                    idsExtras: habilidad?.Custom ? [] : this.especialidadesDeHabilidad(habilidad),
                    ...(habilidad?.Custom ? { custom: true } : {}),
                };
            });
    }

    esBloqueoSoloPorAlineamiento(evaluacion: ClaseEvaluacionResultado | null | undefined): boolean {
        // Lo decide el tipo de cada prerrequisito que falla (`clase-elegibilidad`), no el texto de su frase.
        return !!evaluacion && evaluacion.estado !== 'eligible' && evaluacion.soloPorAlineamiento === true;
    }

    obtenerOpcionalesSiguienteNivelClase(clase: Clase): ClaseGrupoOpcionalPendiente[] {
        const nivelActual = this.obtenerNivelActualClase(clase.Nombre);
        const siguienteNivel = nivelActual + 1;
        const detalleSiguiente = this.obtenerDetalleNivelClase(clase, siguienteNivel);
        if (!detalleSiguiente)
            return [];

        const resolucion = this.resolverOpcionalesNivelClase(clase, detalleSiguiente, null);
        return resolucion.gruposPendientes;
    }

    /**
     * Las aptitudes que tomará el siguiente nivel de la clase (las obligatorias y las elegidas de cada grupo opcional)
     * cuyo extra se elige al tomarlas. `aplicarSiguienteNivelClase` no aplica el nivel sin el extra de cada una.
     */
    obtenerEspecialesExtraPendientesSiguienteNivelClase(
        clase: Clase,
        seleccionesOpcionales: SeleccionOpcionalesClase | null = null
    ): ClaseEspecialExtraPendiente[] {
        const detalleSiguiente = this.obtenerDetalleNivelClase(clase, this.obtenerNivelActualClase(clase.Nombre) + 1);
        return detalleSiguiente ? this.especialesExtraPendientesNivel(clase, detalleSiguiente, seleccionesOpcionales) : [];
    }

    /**
     * Las energías que eligió con una dote de energía (`Contexto.Id_extra` de cada vez que la tiene; tanda 8y): con ellas, la
     * especialidad elemental del erudito solo ofrece sus elementos (*Sustitución de energía*, *El arcano completo*, pág. 40).
     */
    energiasElegidasConLaDote(idDote: number): number[] {
        const id = toInt(idDote);
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter((item) => toInt(item?.Dote?.Id) === id && toInt(item?.Contexto?.Id_extra) > 0)
            .map((item) => toInt(item.Contexto.Id_extra));
    }

    /**
     * Las reglas que atan el extra de una aptitud a lo que ya tiene (`extrasDeLaAptitudConSusReglas`; tanda 8y): los extras
     * ya elegidos de cada aptitud y las energías elegidas con cada dote. Las piden igual la creación, la subida de nivel
     * (`elegirExtrasDeLosPendientes`) y el reciclaje de rasgos (C2 de la revisión del máster de la 8y).
     */
    reglasDeLosExtrasDeAptitud(): Required<ReglasDeLosExtrasDeAptitud> {
        return {
            idsYaTomados: (idEspecial, idClase) => this.idsExtraDeAptitud(idEspecial, idClase),
            energiasDeLaDote: (idDote) => this.energiasElegidasConLaDote(idDote),
            requisitosDeLosExtras: () => this.contextoDeRequisitosDeExtra(),
        };
    }

    /**
     * Lo del personaje que miran los requisitos de un extra (tanda 11, `requisitos-de-extras.ts`): sus niveles de cada clase,
     * sus aptitudes (con las que cumplen como otras), su alineamiento básico y el de su deidad, y lo que su deidad fija
     * a sus devotos (la energía de los clérigos de Wee Jas).
     */
    contextoDeRequisitosDeExtra(): ContextoDeRequisitosDeExtra {
        const pj = this.personajeCreacion;
        // Con las que perdió por una ex clase, como la API (`requisitos_de_extras.fallo` mira todas las de la ficha).
        const aptitudes = this.aptitudesParaPrerrequisitos({ sinLasPerdidas: false });
        const deidad = this.obtenerDeidadSeleccionada();
        return {
            nivelesDeClase: this.nivelesDeClaseParaPrerrequisitos(),
            aptitudes: aptitudes.map((a) => ({ id: toInt(a.id), idExtra: a.idExtra })),
            idBasico: getAlineamientoBasicoIdPorNombre(`${pj?.Alineamiento ?? ''}`),
            idBasicoDeLaDeidad: deidad ? toInt(deidad.Alineamiento?.Id_basico) : 0,
            deidad: deidad ? { Nombre: deidad.Nombre, Extras_devotos: deidad.Extras_devotos ?? [] } : null,
        };
    }

    /**
     * Los extras que ya tiene el personaje en una aptitud especial (para no ofrecerlos otra vez), uno por cada vez que lo
     * eligió. Con `idClase` (E1 de la revisión del máster de la 8x), solo los elegidos con esa clase y los que no guardan
     * clase (los de las fichas de antes): con otra clase se puede elegir la energía que ya dio una (el erudito elemental
     * con fuego que entra en alma predilecta y vuelve a elegir fuego). Las veces salen también de sus niveles
     * (`Orden_niveles`; E2: el *Alcance arcano* elegido dos veces está una sola vez en sus aptitudes, y no se ofrece una
     * tercera; *Guía del DM*, pág. 177).
     */
    idsExtraDeAptitud(idEspecial: number, idClase: number = 0): number[] {
        const id = toInt(idEspecial);
        const clase = toInt(idClase);
        const suyas = (this.personajeCreacion?.Claseas ?? []).filter((e) => toInt(e?.Id) === id && toInt(e?.Id_extra) > 0
            && (clase <= 0 || toInt(e?.Id_clase) <= 0 || toInt(e?.Id_clase) === clase));
        const veces = new Map<number, number>();
        suyas.forEach((e) => veces.set(toInt(e.Id_extra), (veces.get(toInt(e.Id_extra)) ?? 0) + 1));
        veces.forEach((enSusAptitudes, idExtra) => {
            // La elegida con su clase cuenta solo en los niveles de esa clase; la de antes, sin clase, en todos.
            const conSuClase = clase > 0 && suyas.some((e) => toInt(e.Id_extra) === idExtra && toInt(e?.Id_clase) === clase);
            const enSusNiveles = vecesQueApuntanLaAptitud(this.personajeCreacion?.Orden_niveles, id, idExtra, conSuClase ? clase : 0);
            veces.set(idExtra, Math.max(enSusAptitudes, enSusNiveles));
        });
        return Array.from(veces.entries()).flatMap(([idExtra, n]) => Array.from({ length: n }, () => idExtra));
    }

    private especialesExtraPendientesNivel(
        clase: Clase,
        detalleNivel: ClaseNivelDetalle,
        seleccionesOpcionales: SeleccionOpcionalesClase | null
    ): ClaseEspecialExtraPendiente[] {
        const resolucion = this.resolverOpcionalesNivelClase(clase, detalleNivel, seleccionesOpcionales);
        const especiales: ClaseEspecialExtraPendiente[] = [...resolucion.obligatoriasEspecial, ...resolucion.seleccionadasEspecial]
            .filter((especialNivel) => especialNivel?.Extra_comodin === 'elegir')
            // Una por cada extra que se elige en la fila (`Elecciones`, tanda 8x: las dos energías del brujo arcano).
            .flatMap((especialNivel) => this.clavesDeLasElecciones(detalleNivel, especialNivel).map((clave, i, { length: total }) => {
                const especial = (especialNivel?.Especial as Record<string, any>) ?? {};
                return {
                    clave,
                    idEspecial: toInt(especial?.['Id']),
                    nombre: `${especial?.['Nombre'] ?? ''}`.trim(),
                    idClase: toInt(clase?.Id),
                    eleccion: i + 1,
                    elecciones: total,
                    nivel: toInt(detalleNivel?.Nivel),
                };
            }))
            // Sin el id del especial no se pueden leer sus extras: se queda con el comodín, como antes.
            .filter((pendiente) => pendiente.idEspecial > 0 && pendiente.nombre.length > 0);
        const filasDote = [...resolucion.obligatoriasDote, ...resolucion.seleccionadasDote];
        const dotes: ClaseEspecialExtraPendiente[] = filasDote
            .filter((doteNivel) => doteNivel?.Extra_comodin === 'elegir' && doteNivel?.Extra_arma_deidad !== true
                // La que toma el extra de otra del nivel no se pide aparte (el aasimar encarnado; tanda 8u).
                && !doteDeLaQueTomaElExtra(doteNivel, filasDote))
            .map((doteNivel) => ({
                clave: this.claveDoteNivel(detalleNivel, doteNivel),
                idEspecial: 0,
                nombre: `${doteNivel?.Dote?.Nombre ?? ''}`.trim(),
                opciones: this.extrasElegiblesDoteDeClase(doteNivel),
            }))
            // Sin catálogo con el que elegir, se queda con el comodín, como antes.
            .filter((pendiente) => pendiente.nombre.length > 0 && (pendiente.opciones ?? []).length > 0);
        return [...especiales, ...dotes];
    }

    /** La fila de un especial en la tabla del nivel (su posición: `Id_interno` se repite entre filas de un mismo nivel). */
    private claveEspecialNivel(detalleNivel: ClaseNivelDetalle, especialNivel: ClaseEspecialNivel): string {
        return `especial:${(detalleNivel?.Especiales ?? []).indexOf(especialNivel)}`;
    }

    /**
     * Las claves de cada extra que se elige en una fila «Elegir» (`Elecciones`, tanda 8x): la de la fila
     * (`claveEspecialNivel`) y, desde la segunda, con `#2`, `#3`… Cada una se elige distinta de las anteriores.
     */
    private clavesDeLasElecciones(detalleNivel: ClaseNivelDetalle, especialNivel: ClaseEspecialNivel): string[] {
        const clave = this.claveEspecialNivel(detalleNivel, especialNivel);
        return Array.from({ length: eleccionesDeLaFila(especialNivel) }, (_valor, i) => i === 0 ? clave : `${clave}#${i + 1}`);
    }

    /** La fila de una dote en la tabla del nivel, como `claveEspecialNivel`. */
    private claveDoteNivel(detalleNivel: ClaseNivelDetalle, doteNivel: ClaseDoteNivel): string {
        return `dote:${(detalleNivel?.Dotes ?? []).indexOf(doteNivel)}`;
    }

    /**
     * Los extras con los que se puede tomar la dote de una fila de la tabla de la clase con «Elegir» (la Soltura con una
     * habilidad del anacoreta de las nubes): los de `resolverExtrasDisponiblesDote` con la dote del catálogo de dotes (la
     * de la tabla puede no traer su lista), sin las armas naturales ni los extras con los que ya la tiene.
     */
    private extrasElegiblesDoteDeClase(doteNivel: ClaseDoteNivel): Array<{ id: number; nombre: string; }> {
        const idDote = toInt(doteNivel?.Dote?.Id);
        const dote = this.catalogoDotes.find((item) => toInt(item?.Id) === idDote) ?? doteNivel.Dote;
        const yaTiene = new Set((this.personajeCreacion?.DotesContextuales ?? [])
            .filter((item) => toInt(item?.Dote?.Id) === idDote)
            .map((item) => toInt(item?.Contexto?.Id_extra)));
        // De cuerpo a cuerpo, sin las armas a distancia (el aasimar encarnado; tanda 8u).
        const aDistancia = doteNivel?.Extra_cuerpo_a_cuerpo === true
            ? new Set(this.catalogoArmasConTipo.filter((arma) => arma.A_distancia === true).map((arma) => toInt(arma.Id)))
            : new Set<number>();
        // De los extras que tiene con otra dote (`Dote_extra_de`) y, con `Extra_a_distancia`, solo los de un arma con la que
        // se ataca a distancia (`atacaADistancia`; tanda 9, regla 6.1 del dictamen).
        const idDeOtra = toInt(doteNivel?.Dote_extra_de?.Id);
        const deLaOtra = idDeOtra > 0
            ? new Set((this.personajeCreacion?.DotesContextuales ?? [])
                .filter((item) => !esDoteSinUso(item) && toInt(item?.Dote?.Id) === idDeOtra)
                .map((item) => toInt(item?.Contexto?.Id_extra)))
            : null;
        const soloADistancia = doteNivel?.Extra_a_distancia === true
            ? new Set(this.catalogoArmasConTipo.filter((arma) => atacaADistancia(arma)).map((arma) => toInt(arma.Id)))
            : null;
        return this.resolverExtrasDisponiblesDote(dote)
            .filter((extra) => !extra.Arma_natural && toInt(extra.Id) > 0 && !yaTiene.has(toInt(extra.Id)) && !aDistancia.has(toInt(extra.Id))
                && (!deLaOtra || deLaOtra.has(toInt(extra.Id))) && (!soloADistancia || soloADistancia.has(toInt(extra.Id))))
            .map((extra) => ({ id: toInt(extra.Id), nombre: `${extra.Nombre ?? ''}`.trim() }));
    }

    obtenerDominiosPendientesSiguienteNivelClase(clase: Clase): ClaseDominiosPendientes | null {
        const nivelActual = this.obtenerNivelActualClase(clase.Nombre);
        const siguienteNivel = nivelActual + 1;
        const detalleSiguiente = this.obtenerDetalleNivelClase(clase, siguienteNivel);
        if (!detalleSiguiente)
            return null;

        // Con dominios de su raza para esta clase (E2, tanda 8p), no elige ni los cambia un nivel de sustitución: son los de
        // su raza (`aplicarDominiosDeSuRaza`).
        if (this.dominiosDeLaRazaParaLaClase(clase))
            return null;
        // Un nivel de sustitución que cambia sus dominios (el clérigo planario de 7.º): uno de los suyos, con su alineamiento.
        const deLaSustitucion = dominiosDeLaSustitucion(this.sustitucionDelNivelDeClase(clase, siguienteNivel));
        if (deLaSustitucion) {
            const opciones = this.dominiosDeUnaSustitucion(deLaSustitucion);
            return opciones.length > 0 ? { cantidad: 1, opciones } : null;
        }

        const cantidad = this.resolverCantidadDominiosNivelClase(clase, detalleSiguiente, siguienteNivel);
        if (cantidad < 1)
            return null;

        const opciones = this.dominiosQuePuedeElegir(clase);
        return {
            cantidad,
            opciones,
        };
    }

    getIdiomasPendientesPostClase(): IdiomasPendientesPostClase {
        const nivelClases = this.getNivelClasesActual();
        if (nivelClases !== 1 || this.idiomasInicialesConcedidos) {
            return {
                cantidad: 0,
                motivo: 'Solo se eligen idiomas adicionales en el primer nivel global del personaje',
            };
        }
        return this.idiomasInicialesPorInteligencia();
    }

    /**
     * Sin niveles de clase (un PNJ o un PJ de una raza por edades que se queda en sus DG raciales), los idiomas adicionales
     * por Inteligencia del primer nivel se eligen al terminar, una sola vez.
     */
    getIdiomasPendientesSinClases(): IdiomasPendientesPostClase {
        if (this.getNivelClasesActual() > 0 || this.idiomasInicialesConcedidos)
            return { cantidad: 0, motivo: 'Los idiomas adicionales ya se eligieron o se eligen con el primer nivel de clase' };
        return this.idiomasInicialesPorInteligencia();
    }

    /** Los idiomas adicionales del primer nivel, uno por punto de modificador de Inteligencia (con el primer nivel de clase o sin clases). */
    private idiomasInicialesPorInteligencia(): IdiomasPendientesPostClase {
        return {
            cantidad: Math.max(0, toNumber(this.personajeCreacion.ModInteligencia) + EXTRA_IDIOMAS_INICIALES),
            motivo: 'Idiomas iniciales por modificador de Inteligencia',
        };
    }

    /**
     * Los idiomas adicionales del primer nivel ya están elegidos (`elegidos`, que se apuntan en el nivel en curso): no se
     * vuelven a pedir.
     */
    marcarIdiomasInicialesConcedidos(elegidos: Array<{ Nombre?: string; Id?: number; }> = []): void {
        this.idiomasInicialesConcedidos = true;
        elegidos.forEach((idioma) => this.apuntarIdiomaEnNivel(idioma, ORIGEN_IDIOMAS_INICIALES));
        // También en la base: sin ella, el recálculo del siguiente nivel (`recalcularEfectosVentajas`) los quitaría.
        this.personajeCreacion.Idiomas.filter((idioma) => idioma.Origen === ORIGEN_IDIOMAS_INICIALES)
            .forEach((idioma) => this.agregarIdiomaABaseVentajas(idioma));
    }

    /**
     * Los puntos de habilidad de los DG raciales, al cerrar las características. Con 1 DG racial
     * (`dgRacialSustituible`), no: el primer nivel de clase ocupa su lugar (Guía del DM, pág. 172), y solo si el personaje
     * termina sin clases se reparten, entonces (`sinClases`, volviendo después al paso en que se termina, `pasoVuelta`).
     */
    iniciarDistribucionHabilidadesPorRazaDG(sinClases: boolean = false, pasoVuelta: StepNuevoPersonaje = 'plantillas',
        modInteligencia: number = toNumber(this.personajeCreacion?.ModInteligencia)): boolean {
        this.nivelEnCurso = null;
        const raza = this.razaSeleccionada;
        if (!raza)
            return false;

        const dgsExtra = toNumber(raza?.Dgs_adicionales?.Cantidad);
        if (dgsExtra < 1)
            return false;
        if (this.dgRacialSustituible() && !(sinClases && this.dgRacialPendienteSinClases()))
            return false;

        const total = puntosHabilidadDgRaciales({
            puntosPorDg: toNumber(raza?.Dgs_adicionales?.Multiplicador_puntos_habilidad),
            multiplicador: toNumber(raza?.Dgs_adicionales?.Puntos_habilidad),
            modInteligencia,
        });
        if (total < 1)
            return false;

        if (sinClases)
            this.dgRacialSinClasesRepartido = true;
        this.abrirRepartoDeDgRaciales(raza, total, pasoVuelta);
        return true;
    }

    /**
     * Abre el reparto de `total` puntos de los DG raciales de `raza`: las habilidades de la entrada de la raza son de clase
     * para ellos, y solo para ellos (Manual de monstruos, «Monstruos como razas»), como las del animal en los DG de una
     * plantilla. Lo usan los DG raciales de la creación y el nivel de dragón.
     */
    private abrirRepartoDeDgRaciales(raza: Raza, total: number, pasoVuelta: StepNuevoPersonaje): void {
        const classSkillTemporales = this.referenciasHabilidadesRaza(raza)
            .flatMap(({ raw, custom }) => this.clavesDeClaseDeLaReferencia(raw, custom, this.asegurarHabilidadDesdeRaza(raw, custom)));
        this.anotarHabilidadesDeClase(ORIGEN_DG_RACIALES, classSkillTemporales, true);
        this.iniciarDistribucionHabilidadesInterna('raza_dg', pasoVuelta, total, classSkillTemporales, null, this.habilidadesSiempreDeClase());
    }

    /**
     * Los puntos de habilidad de un nivel de dragón (`tomado`, de `tomarNivelDeDragon`), al cerrar sus incrementos: los de
     * sus DG nuevos con su Inteligencia de ahora y los que da su Inteligencia nueva a sus DG de dragón de antes
     * (`puntosHabilidadNivelDeDragon`, *Draconomicón*, pág. 143). `false` si no da ninguno (la fila del asterisco sin
     * cambio de Inteligencia).
     */
    iniciarDistribucionHabilidadesDelNivelDeDragon(tomado: NivelDeDragonTomado): boolean {
        this.nivelEnCurso = null;
        const raza = this.razaSeleccionada;
        if (!raza)
            return false;
        const total = puntosHabilidadNivelDeDragon({
            puntosPorDg: toNumber(raza.Dgs_adicionales?.Multiplicador_puntos_habilidad),
            dgsAntes: tomado.dgsAntes,
            dgsDespues: toNumber(raza.Dgs_adicionales?.Cantidad),
            modInteligenciaAntes: tomado.modInteligenciaAntes,
            modInteligenciaTrasLaCategoria: tomado.modInteligenciaTrasLaCategoria,
            modInteligencia: toNumber(this.personajeCreacion?.ModInteligencia),
        });
        if (total < 1)
            return false;
        this.abrirRepartoDeDgRaciales(raza, total, 'clases');
        return true;
    }

    /** La raza tiene 1 DG racial, que su primer nivel de clase cambiaría (`dgRacialSustituible`, Guía del DM, pág. 172). */
    dgRacialSustituible(): boolean {
        return dgRacialSustituible(toNumber(this.razaSeleccionada?.Dgs_adicionales?.Cantidad));
    }

    /**
     * Si al terminar sin clases falta repartir lo del DG racial único (sus habilidades y su dote): la raza lo tiene, el
     * personaje no tiene ningún nivel de clase y aún no se ha repartido.
     */
    dgRacialPendienteSinClases(): boolean {
        return this.dgRacialSustituible() && this.getNivelClasesActual() < 1 && !this.dgRacialSinClasesRepartido;
    }

    /** Lo del DG racial único ya va a repartirse al terminar sin clases (cuando no hay puntos de habilidad que repartir). */
    marcarDgRacialSinClasesRepartido(): void {
        this.dgRacialSinClasesRepartido = true;
    }

    /** Los DG raciales que cuentan ahora (`dgsRacialesQueCuentan`): con 1 DG racial y algún nivel de clase, ninguno. */
    private dgsRacialesEfectivos(): number {
        return dgsRacialesQueCuentan(toNumber(this.razaSeleccionada?.Dgs_adicionales?.Cantidad), this.getNivelClasesActual());
    }

    iniciarDistribucionHabilidadesPorPlantillasDG(plantillasObjetivo?: Plantilla[],
        modInteligencia: number = toNumber(this.personajeCreacion?.ModInteligencia)): boolean {
        this.nivelEnCurso = null;
        const seleccionadas = plantillasObjetivo ?? this.estadoFlujo.plantillas.seleccionadas ?? [];
        if (seleccionadas.length < 1)
            return false;

        const plantillasConDg = seleccionadas.filter((plantilla) => dgsDePlantilla(plantilla) > 0);
        if (plantillasConDg.length < 1)
            return false;

        // Cada DG del animal: (puntos de su tipo + mod. de Int, mínimo 1), sin ×4 (Manual de monstruos, «Licántropo»).
        const total = plantillasConDg.reduce((acc, plantilla) => acc + puntosHabilidadDgPlantilla({
            puntosPorDg: toNumber(plantilla?.Licantronia_dg?.Tipo_criatura?.Puntos_habilidad),
            dgs: dgsDePlantilla(plantilla),
            modInteligencia,
        }), 0);

        if (total < 1)
            return false;

        const classSkillTemporales = new Set<ClaveHabilidad>();
        plantillasConDg.forEach((plantilla) => {
            (plantilla?.Habilidades ?? []).forEach((habilidadRef) => {
                const habilidad = this.asegurarHabilidadDesdePlantilla(habilidadRef);
                if (toNumber(habilidad?.Id) > 0)
                    classSkillTemporales.add(claveHabilidad(habilidad));
            });
        });

        const nivelClases = this.getNivelClasesActual();
        const returnStep: StepNuevoPersonaje = nivelClases > 0 ? 'clases' : 'ventajas';
        // Los DG del animal son como un nivel de otra clase: solo sus habilidades (y las que son siempre de clase) cuestan
        // 1 (Manual de monstruos, «Licántropo»: «como si fuera multiclase»).
        this.anotarHabilidadesDeClase(ORIGEN_DG_PLANTILLAS, Array.from(classSkillTemporales), true);
        this.iniciarDistribucionHabilidadesInterna(
            'plantilla_dg',
            returnStep,
            total,
            Array.from(classSkillTemporales),
            null,
            this.habilidadesSiempreDeClase()
        );
        return true;
    }

    /**
     * Llamar con el nivel de clase ya aplicado (`aplicarSiguienteNivelClase`). Un nivel sin DG de una clase con tabla (las
     * de monstruo, *Libris Mortis*, pág. 35) no da puntos de habilidad, tampoco los extra de la raza: van con los DG.
     */
    iniciarDistribucionHabilidadesPorClase(clase: Clase,
        nivel: { nivelClase?: number; primerNivel?: boolean; modInteligencia?: number; puntos?: number; } = {}): boolean {
        // Sin `nivel`, el nivel que se acaba de aplicar; la corrección de la ficha (`abrirPasoDelRepartoDeRangos`) da el
        // de un nivel de antes, con la Inteligencia que tenía entonces, y la vuelta a la vida (`abrirRepartoEnNivel`), los
        // puntos que se reparten en él (`puntos`).
        const nivelClase = nivel.nivelClase ?? this.obtenerNivelActualClase(clase?.Nombre ?? '');
        const daDg = daDgEnNivel(clase, nivelClase);
        // En un nivel de sustitución, los puntos y la lista de habilidades de clase son los de su juego (solo en ese nivel).
        const sustitucion = this.sustitucionDelNivelDeClase(clase, nivelClase);
        const total = nivel.puntos !== undefined ? Math.max(0, toInt(nivel.puntos)) : !daDg ? 0 : puntosHabilidadNivelClase({
            puntosClase: puntosHabilidadDelNivel(clase, sustitucion),
            modInteligencia: nivel.modInteligencia ?? toNumber(this.personajeCreacion?.ModInteligencia),
            primerNivelPersonaje: nivel.primerNivel ?? this.esPrimerNivelDelPersonaje(),
            extraPrimerNivel: toNumber(this.razaSeleccionada?.Puntos_habilidad_extra_primer_nivel),
            extraPorNivel: toNumber(this.razaSeleccionada?.Puntos_habilidad_extra_por_nivel),
        });

        const returnStep: StepNuevoPersonaje = this.estadoFlujo.conjuros.activa ? 'conjuros' : 'dotes';
        // Las especialidades que fija una dote (Saber (local) del mentor soldado) ocupan su hueco, y las personalizadas entran.
        this.asegurarHabilidadesDeClase(habilidadesDeClaseDeLasDotes(this.dotesConSuExtra(), [`${clase?.Nombre ?? ''}`])
            .filter(({ fila }) => !fila.Solo_coste && (fila.Id_habilidad_custom !== null || (fila.Id_habilidad !== null && fila.Id_extra > 0)))
            .map(({ fila }) => referenciaParaAsegurar(fila)));
        // Sin lo anotado de esa clase (un borrador de antes), las marcadas `Clasea`, como antes.
        this.iniciarDistribucionHabilidadesInterna('clase_nivel', returnStep, total, [], null, this.habilidadesDeClaseDelNivel(clase, sustitucion));
        return true;
    }

    /** Sube o baja los rangos de la habilidad de la sesión con esa clave (`habilidad-clave.ts`). */
    ajustarRangoHabilidad(clave: ClaveHabilidad, delta: number): boolean {
        if (!this.estadoFlujo.habilidades.activa)
            return false;

        const cambio = toInt(delta);
        if (cambio === 0)
            return false;

        const habilidad = this.habilidadDelPersonaje(clave);
        if (!habilidad)
            return false;

        const actual = Math.max(0, toNumber(habilidad.Rangos));
        const coste = this.costeDelRangoEnLaSesion(habilidad);

        if (cambio > 0) {
            const limite = this.obtenerLimiteRangoHabilidad(clave);
            const maxSubida = limite - actual;
            const subida = Math.min(cambio, maxSubida);
            if (subida < 1)
                return false;
            if (this.estadoFlujo.habilidades.puntosRestantes < subida * coste)
                return false;

            habilidad.Rangos = actual + subida;
            this.estadoFlujo.habilidades.puntosRestantes -= subida * coste;
            return true;
        }

        const rangoInicial = this.obtenerRangoInicialHabilidadSesion(clave);
        const margenBajada = Math.max(0, actual - rangoInicial);
        const bajada = Math.min(Math.abs(cambio), margenBajada);
        if (bajada < 1)
            return false;

        habilidad.Rangos = actual - bajada;
        this.estadoFlujo.habilidades.puntosRestantes = Math.min(
            this.estadoFlujo.habilidades.puntosTotales,
            this.estadoFlujo.habilidades.puntosRestantes + bajada * coste
        );
        // Sin rangos otra vez, el hueco que se eligió en este reparto queda libre para otra especialidad.
        if (habilidad.Rangos < 1 && toNumber(habilidad.Rangos_varios) === 0 && !habilidad.Extra_bloqueado && this.extrasElegidosEnLaSesion.delete(clave))
            habilidad.Extra = '';
        return true;
    }

    /**
     * Si la habilidad solo se usa entrenada para el personaje que se crea: la marca del catálogo (`Entrenada`), salvo que
     * uno de sus rasgos la deje usar sin rangos (`habilidadesSinEntrenarDeRasgos`: el Saber del rilkan), como la ficha.
     */
    esHabilidadSoloEntrenada(habilidad: Personaje['Habilidades'][number] | null | undefined): boolean {
        if (!habilidad?.Entrenada)
            return false;
        return !!habilidad.Custom || !habilidadesSinEntrenarDeRasgos(this.personajeCreacion?.Raciales).has(toNumber(habilidad.Id));
    }

    /** Puntos que cuesta un rango de la habilidad en esta sesión: 1 si es clásea y 2 si es transclásea. */
    obtenerCosteRangoHabilidad(clave: ClaveHabilidad): number {
        const habilidad = this.habilidadDelPersonaje(clave);
        return habilidad ? this.costeDelRangoEnLaSesion(habilidad) : costeRangoHabilidad(false);
    }

    private costeDelRangoEnLaSesion(habilidad: Personaje['Habilidades'][number]): number {
        return costeRangoHabilidad(this.esHabilidadClaseaParaSesion(habilidad)
            || (this.estadoFlujo.habilidades.origen === 'clase_nivel' && this.cuestaComoDeClase(habilidad)));
    }

    /** Si una dote deja a 1 punto sus rangos sin hacerla de clase (`Solo_coste`: *Aprendiz hábil*, *Guerrillero*). */
    private cuestaComoDeClase(habilidad: Personaje['Habilidades'][number]): boolean {
        if (toNumber(habilidad?.Id) <= 0)
            return false;
        const dotes = this.dotesConSuExtra();
        const clases = this.nombresDeSusClases();
        return todasAlCosteDeClase(dotes, clases)
            || this.esDeEsasDeClase(clavesDeLasDotes(dotes, clases, (id) => this.especialidadesDelCatalogo(id), true), habilidad);
    }

    /** Lo que cuesta un rango de la habilidad para el personaje: 1 si es de clase por algo suyo o se lo deja a 1 una dote. */
    costeDeRangoDelPersonaje(habilidad: Personaje['Habilidades'][number]): number {
        return costeRangoHabilidad(this.esHabilidadDeClaseEnAlguna(habilidad) || this.cuestaComoDeClase(habilidad));
    }

    /** Sus dotes en uso, como las da el catálogo, con el extra que eligió en cada una. */
    private dotesConSuExtra(): DoteConSuExtra[] {
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter((item) => !esDoteSinUso(item))
            .map((item) => ({ dote: this.doteDelCatalogo(toInt(item?.Dote?.Id)) ?? item?.Dote, idExtra: toInt(item?.Contexto?.Id_extra) }))
            .filter((item) => !!item.dote);
    }

    private nombresDeSusClases(): string[] {
        return this.clasesTomadas().map((tomada) => tomada.nombre);
    }

    /** Las que sus dotes hacen de clase en los niveles de `clases` (`habilidades-de-clase-de-dotes.ts`). */
    private habilidadesDeClasePorSusDotes(clases: readonly string[]): ClaveHabilidad[] {
        return clavesDeLasDotes(this.dotesConSuExtra(), clases, (id) => this.especialidadesDelCatalogo(id));
    }

    /**
     * Se le puede subir un rango a la habilidad en esta sesión: no ha llegado a su límite y los puntos que quedan pagan
     * su coste. Una «solo entrenada» transclásea también se compra, a 2 puntos por rango (MJ cap. 4).
     */
    puedeSubirRangoHabilidad(clave: ClaveHabilidad): boolean {
        const habilidad = this.habilidadDelPersonaje(clave);
        if (!habilidad)
            return false;
        return toNumber(habilidad?.Rangos) < this.obtenerLimiteRangoHabilidad(clave)
            && toNumber(this.estadoFlujo.habilidades.puntosRestantes) >= this.obtenerCosteRangoHabilidad(clave);
    }

    /** Queda alguna habilidad a la que subir un rango con los puntos que quedan. */
    private puedeComprarAlgunRangoHabilidad(): boolean {
        return this.getHabilidadesSesion().some((habilidad) => this.puedeSubirRangoHabilidad(claveHabilidad(habilidad)));
    }

    /**
     * Las especialidades que se pueden elegir en una habilidad de la sesión (qué Saber), sin las que ya tiene otra de su
     * familia. Vacías si no pide ninguna o la suya es fija. Las usan la creación y el reparto de rangos de las sesiones.
     */
    getOpcionesExtraHabilidad(habilidad: Personaje['Habilidades'][number]): Array<{ Id_extra: number; Extra: string; Descripcion: string; }> {
        if (!habilidad || !this.esExtraElegibleParaSesion(habilidad) || toBoolean(habilidad.Extra_bloqueado))
            return [];
        const actual = normalizarTexto(`${habilidad.Extra ?? ''}`);
        return (habilidad.Extras ?? [])
            .map((extra) => ({
                Id_extra: toNumber(extra?.Id_extra),
                Extra: `${extra?.Extra ?? ''}`.trim(),
                Descripcion: `${extra?.Descripcion ?? ''}`.trim(),
            }))
            .filter((extra) => extra.Extra.length > 0)
            .filter((extra) => {
                const nombre = normalizarTexto(extra.Extra);
                return nombre === actual || !this.existeExtraDuplicadoEnGrupoParaSesion(habilidad, nombre);
            });
    }

    setExtraHabilidad(clave: ClaveHabilidad, extra: string): boolean {
        const habilidad = this.habilidadDelPersonaje(clave);
        if (!habilidad)
            return false;

        if (!toBoolean(habilidad?.Soporta_extra))
            return false;
        if (!this.esExtraElegibleParaSesion(habilidad))
            return false;
        if (toBoolean(habilidad?.Extra_bloqueado))
            return false;

        const extraLimpio = `${extra ?? ''}`.trim();
        const extraNormalizado = normalizarTexto(extraLimpio);
        const opciones = (habilidad.Extras ?? [])
            .map((item) => `${item?.Extra ?? ''}`.trim())
            .filter((item) => item.length > 0);
        if (opciones.length > 0 && extraHabilidadElegido(extraNormalizado)) {
            const existeOpcion = opciones.some((opcion) => normalizarTexto(opcion) === extraNormalizado);
            if (!existeOpcion)
                return false;
        }
        if (this.existeExtraDuplicadoEnGrupoParaSesion(habilidad, extraNormalizado))
            return false;

        habilidad.Extra = extraLimpio;
        this.extrasElegidosEnLaSesion.add(clave);
        return true;
    }

    /**
     * Los puntos de habilidad de los DG adicionales del compañero animal (MJ, cap. 3: sus DG adicionales le dan puntos de
     * habilidad como cualquier DG de su tipo): (puntos por DG de su tipo + mod. de Int, mínimo 1) por cada DG adicional
     * que aún no se haya repartido. Se reparten en la misma pestaña de habilidades, con sus habilidades: las de su
     * monstruo son cláseas (las que da su entrada) y el tope de rangos es el de sus DG totales. Devuelve si abrió la sesión.
     */
    iniciarDistribucionHabilidadesCompanero(returnStep: StepNuevoPersonaje, mascota: MascotaConDg = 'companero'): boolean {
        const companero = this.getMascotaDelPersonaje(mascota);
        if (!companero)
            return false;
        const total = this.puntosDelCompaneroPorRepartir(companero, mascota);
        if (total < 1)
            return false;
        this.iniciarDistribucionHabilidadesInterna('companero_dg', returnStep, total, [], {
            habilidades: this.habilidadesCompaneroParaSesion(companero),
            dados: dadosGolpeCompanero(companero),
        });
        this.estadoFlujo.habilidades.mascotaDg = mascota;
        return true;
    }

    /**
     * La mascota de ese tipo del personaje (la primera de su lista), o `undefined` sin ella. Las que eligen con sus DG (el
     * compañero animal y la montura) tienen la forma del compañero (`CompaneroMonstruoDetalle`), así que sus reglas
     * (`companero-dotes.ts`) valen para las dos. La usan también las sesiones y el reciclaje.
     */
    getMascotaDelPersonaje(tipo: MascotaConDg): CompaneroMonstruoDetalle | undefined;
    getMascotaDelPersonaje(tipo: TipoDeMascota): CompaneroMonstruoDetalle | FamiliarMonstruoDetalle | undefined;
    getMascotaDelPersonaje(tipo: TipoDeMascota): CompaneroMonstruoDetalle | FamiliarMonstruoDetalle | undefined {
        const pj = this.personajeCreacion;
        return (tipo === 'companero' ? pj.Companeros : tipo === 'montura' ? pj.Monturas : pj.Familiares)?.[0];
    }

    /**
     * Los puntos de habilidad que le quedan por repartir al compañero. Con las habilidades de su monstruo y los puntos de su
     * tipo (`Habilidades_monstruo` y `Puntos_habilidad_tipo`, que pone la carga de las sesiones), los que no ha gastado de
     * todos sus DG adicionales (`puntosPendientesDelCompanero`: también los que les faltaban a las fichas de antes), salvo
     * si ya los ha repartido en esta sesión del motor; sin ellas (la creación), los de sus DG adicionales aún sin repartir.
     */
    private puntosDelCompaneroPorRepartir(companero: CompaneroMonstruoDetalle, mascota: MascotaConDg = 'companero'): number {
        if (companero.Sin_habilidades_dotes === true)
            return 0;
        if (mascota === 'montura' && (this.rangosDeLaMonturaRepartidos || !companero.Habilidades_monstruo))
            return 0;
        if (companero.Habilidades_monstruo && companero.Puntos_habilidad_tipo !== undefined) {
            if (mascota === 'companero' && this.rangosDelCompaneroRepartidos)
                return 0;
            // Cada DG adicional, con la Inteligencia que tenía al ganarlo (tanda 8o, E3).
            return puntosPendientesDelCompanero(companero.Habilidades ?? [], companero.Habilidades_monstruo, toInt(companero.Dg_adi),
                companero.Puntos_habilidad_tipo, inteligenciasDeLaMascota(companero));
        }
        const pendientes = Math.max(0, toInt(companero.Dg_adi) - this.dgsCompaneroRepartidos);
        const tipo = this.buscarTipoCriaturaPorId(toNumber(companero?.Tipo?.Id));
        return pendientes < 1 ? 0 : puntosDeSusDgAdicionales(toNumber(tipo?.Puntos_habilidad), inteligenciasDeLaMascota(companero).slice(-pendientes), pendientes);
    }

    /** Las habilidades del compañero con la forma de las del personaje: todas las del catálogo, con los rangos que tiene. */
    private habilidadesCompaneroParaSesion(companero: CompaneroMonstruoDetalle): Personaje['Habilidades'] {
        const propias = new Map((companero.Habilidades ?? []).map((habilidad) => [toNumber(habilidad?.Id_habilidad), habilidad]));
        return (this.estadoFlujo.ventajas.catalogoHabilidades ?? [])
            .filter((habilidad) => toNumber(habilidad?.Id_habilidad) > 0)
            .map((habilidad) => {
                const propia = propias.get(toNumber(habilidad.Id_habilidad));
                return {
                    ...this.habilidadSesionDesdeCatalogo(habilidad, (clave) => modificadorParaSumar(companero.Caracteristicas, clave)),
                    Clasea: !!propia,
                    Rangos: Math.max(0, toNumber(propia?.Rangos)),
                    Extra: `${propia?.Extra ?? ''}`.trim(),
                };
            });
    }

    /** Lo repartido vuelve a las habilidades del compañero: las que tienen rangos y las que ya daba su monstruo. */
    private guardarHabilidadesCompaneroDeLaSesion(): void {
        const mascota = this.estadoFlujo.habilidades.mascotaDg ?? 'companero';
        const companero = this.getMascotaDelPersonaje(mascota);
        const lista = this.estadoFlujo.habilidades.habilidadesCompanero;
        if (!companero || !Array.isArray(lista))
            return;
        const catalogo = new Map((this.estadoFlujo.ventajas.catalogoHabilidades ?? []).map((habilidad) => [toNumber(habilidad?.Id_habilidad), habilidad]));
        companero.Habilidades = lista
            .filter((habilidad) => habilidad.Clasea || toNumber(habilidad.Rangos) > 0)
            .map((habilidad) => {
                const delCatalogo = catalogo.get(toNumber(habilidad.Id));
                const idExtra = idExtraHabilidadParaGuardar(habilidad);
                return {
                    Id_habilidad: toNumber(habilidad.Id),
                    Habilidad: habilidad.Nombre,
                    Id_caracteristica: toNumber(delCatalogo?.Id_caracteristica),
                    Caracteristica: habilidad.Car,
                    Descripcion: `${delCatalogo?.Descripcion ?? ''}`,
                    Soporta_extra: !!habilidad.Soporta_extra,
                    Entrenada: !!habilidad.Entrenada,
                    Id_extra: idExtra,
                    Extra: idExtra > 0 ? `${habilidad.Extra ?? ''}`.trim() : '',
                    Rangos: toNumber(habilidad.Rangos),
                };
            });
        if (mascota === 'montura') {
            this.rangosDeLaMonturaRepartidos = true;
            return;
        }
        this.dgsCompaneroRepartidos = Math.max(0, toInt(companero.Dg_adi));
        this.rangosDelCompaneroRepartidos = true;
    }

    puedeCerrarDistribucionHabilidades(): boolean {
        const falta = this.faltaParaCerrarHabilidades();
        return falta.puntos === 0 && !falta.sinExtra && !falta.conExtraRepetido;
    }

    /**
     * Lo que falta para cerrar el reparto de habilidades: los puntos que aún puede gastar y la primera habilidad sin su
     * especialidad o con la misma que otra de su familia.
     */
    faltaParaCerrarHabilidades(): FaltaDeHabilidades {
        if (!this.estadoFlujo.habilidades.activa)
            return { puntos: 0, sinExtra: null, conExtraRepetido: null };
        const restantes = toNumber(this.estadoFlujo.habilidades.puntosRestantes);
        const habilidades = this.getHabilidadesSesion();
        return {
            // Los puntos que no alcanzan para ningún rango (1 punto y solo quedan transcláseas) no bloquean el cierre.
            puntos: restantes !== 0 && this.puedeComprarAlgunRangoHabilidad() ? restantes : 0,
            sinExtra: habilidades.find((habilidad) => this.esExtraHabilidadPendienteParaSesion(habilidad)) ?? null,
            conExtraRepetido: habilidades.find((habilidad) => this.tieneElExtraRepetido(habilidad)) ?? null,
        };
    }

    cerrarDistribucionHabilidades(): StepNuevoPersonaje | null {
        if (!this.puedeCerrarDistribucionHabilidades())
            return null;

        const returnStep = this.estadoFlujo.habilidades.returnStep;
        if (this.estadoFlujo.habilidades.origen === 'companero_dg')
            this.guardarHabilidadesCompaneroDeLaSesion();
        if (this.estadoFlujo.habilidades.origen === 'clase_nivel')
            this.apuntarRangosDeLaSesion();
        // Con rangos, un hueco que es de clase por su familia se guarda de clase (la segunda Artesanía de un guerrero).
        const deDg = new Set([ORIGEN_DG_RACIALES, ORIGEN_DG_PLANTILLAS]);
        const origenes = Object.keys(this.habilidadesDeClasePorOrigen).filter((origen) => !deDg.has(origen));
        (this.personajeCreacion?.Habilidades ?? []).filter((h) => !h.Clasea && toNumber(h.Rangos) > 0 && this.esDeClasePorAlgunOrigen(h, origenes))
            .forEach((h) => h.Clasea = true);
        this.estadoFlujo.habilidades = this.crearHabilidadesFlujoBase();
        this.recalcularSinergiasHabilidades();
        return returnStep;
    }

    /**
     * Los rangos que se pusieron en el reparto de un nivel de clase (los de ahora menos con los que entró cada habilidad),
     * en el nivel en curso. Las habilidades personalizadas no van: `rangos` es del catálogo de habilidades.
     */
    private apuntarRangosDeLaSesion(): void {
        const iniciales = this.estadoFlujo.habilidades.rangosIniciales ?? {};
        (this.personajeCreacion?.Habilidades ?? []).forEach((habilidad) => {
            if (toNumber(habilidad?.Id) <= 0 || toBoolean((habilidad as any)?.Custom))
                return;
            const suma = toInt(habilidad?.Rangos) - toInt(iniciales[claveHabilidad(habilidad)]);
            if (suma > 0)
                this.apuntarEnNivel(this.nivelEnCurso, {
                    tipo: 'rangos',
                    idElemento: toInt(habilidad.Id),
                    // Por su texto: al elegir la especialidad solo se guarda ese (`setExtraHabilidad`).
                    ...(idExtraHabilidadParaGuardar(habilidad) > 0 ? { idExtra: idExtraHabilidadParaGuardar(habilidad) } : {}),
                    valor: suma,
                });
        });
    }

    /**
     * Las sinergias de cada habilidad del borrador (`services/utils/habilidades-bonos.ts`, MJ tabla 4-5), con las reglas
     * del catálogo de habilidades: las que suman van a `Bonos` y las condicionales, a `Bonos_condicionales`. También el
     * modificador de tamaño a Esconderse de las habilidades que lo suman (`Modificador_tamano`), con el tamaño de la
     * raza, como la ficha, y lo que la raza suma solo en un caso (`Cantidad_condicional` y `Condicion`, el svirfneblin
     * «+2 bajo tierra»), que va con las condicionales y no se suma. También lo que suman sus rasgos a las pruebas de
     * la característica de cada habilidad (el sigilo de poder del iluminiano, `bonosDeCaracteristicaDeRaciales`), a las
     * del catálogo y a las personalizadas. Y los rangos gratuitos por DG de sus rasgos (`Rangos_gratuitos`: el dragón
     * zafiro, 1 de Trepar por DG), que cuentan como rangos para las sinergias pero no para el máximo por nivel. La ficha
     * guardada los calcula la API: no se guardan.
     */
    recalcularSinergiasHabilidades(): void {
        const catalogo = this.estadoFlujo.ventajas.catalogoHabilidades ?? [];
        const reglas = [...catalogo, ...this.estadoFlujo.ventajas.catalogoHabilidadesCustom ?? []].flatMap((habilidad) => habilidad?.Sinergias ?? []);
        const sumanTamano = new Set(catalogo.filter((habilidad) => habilidad?.Modificador_tamano === true)
            .map((habilidad) => toNumber(habilidad.Id_habilidad)));
        this.recalcularTamanoEfectivo();
        const tamano = tamanoQueCuenta(this.personajeCreacion);
        const parteTamano = bonoTamano(tamano ? { Nombre: tamano.nombre, Modificador_esconderse: tamano.modificadorEsconderse } : null);
        const habilidades = (this.personajeCreacion.Habilidades ?? []).filter((habilidad) => !habilidad?.Custom);
        const gratuitos = this.rangosGratuitosPorHabilidad();
        habilidades.forEach((habilidad) => {
            const rangos = gratuitos.get(claveHabilidad(habilidad)) ?? 0;
            if (rangos > 0 || habilidad.Rangos_gratuitos !== undefined)
                habilidad.Rangos_gratuitos = rangos;
        });
        const personalizadas = (this.personajeCreacion.Habilidades ?? []).filter((habilidad) => !!habilidad?.Custom);
        const refs: HabilidadSinergiaRef[] = [...habilidades, ...personalizadas].map((habilidad) => ({
            id: toNumber(habilidad.Id),
            idExtra: habilidad.Custom ? ID_EXTRA_HABILIDAD_SIN_EXTRA : idExtraHabilidadParaGuardar(habilidad),
            rangos: rangosConGratuitos(habilidad),
            ...(habilidad.Custom ? { custom: true } : {}),
        }));
        const condicionalesRaza = this.bonosRacialesCondicionales();
        const deCaracteristica = bonosDeCaracteristicaDeRaciales(this.personajeCreacion.Raciales);
        const deSuCaracteristica = (habilidad: { Car?: string; }) => deCaracteristica.get(normalizarTexto(`${habilidad?.Car ?? ''}`)) ?? [];
        habilidades.forEach((habilidad, indice) => {
            const bonos = bonosSinergia(refs[indice], refs, reglas);
            const conOtra = deCaracteristicaAHabilidad(this.personajeCreacion, toInt(habilidad.Id), `${habilidad?.Car ?? ''}`);
            habilidad.Bonos = [
                ...(sumanTamano.has(toNumber(habilidad.Id)) ? parteTamano : []),
                ...bonos.filter((bono) => !bono.condicion),
                ...deSuCaracteristica(habilidad),
                ...conOtra.partes,
            ];
            habilidad.Bonos_condicionales = [
                ...bonos.filter((bono) => !!bono.condicion),
                ...(condicionalesRaza.get(claveHabilidad(habilidad)) ?? []),
                ...conOtra.condicionales,
            ];
        });
        // Las personalizadas no tienen tamaño: sus sinergias (Concentración, a Autohipnosis) y lo de su característica.
        personalizadas.forEach((habilidad, indice) => {
            const bonos = bonosSinergia(refs[habilidades.length + indice], refs, reglas);
            const partes = [...bonos.filter((bono) => !bono.condicion), ...deSuCaracteristica(habilidad)];
            const condicionales = bonos.filter((bono) => !!bono.condicion);
            if (partes.length > 0 || habilidad.Bonos)
                habilidad.Bonos = partes;
            if (condicionales.length > 0 || habilidad.Bonos_condicionales)
                habilidad.Bonos_condicionales = condicionales;
        });
    }

    /**
     * Los rangos gratuitos por DG de sus rasgos (`rangosGratuitosDeRasgos`, por sus DG raciales que cuentan: en una raza
     * por edades, los de su paso), por la clave de la habilidad del personaje a la que van (la del hueco de su referencia).
     */
    private rangosGratuitosPorHabilidad(): Map<ClaveHabilidad, number> {
        const porClave = new Map<ClaveHabilidad, number>();
        rangosGratuitosDeRasgos(this.personajeCreacion?.Raciales, this.dgsRacialesEfectivos()).forEach(({ ref, rangos }) => {
            const { habilidad, sinHueco } = this.habilidadQueNombra(ref, false);
            if (habilidad && !sinHueco)
                porClave.set(claveHabilidad(habilidad), (porClave.get(claveHabilidad(habilidad)) ?? 0) + rangos);
        });
        return porClave;
    }

    /**
     * Lo que suman las habilidades de la raza y de sus rasgos solo en un caso (el +2 del enano a Artesanía con objetos de
     * piedra o metal), por la clave de la habilidad del personaje a la que van (la del hueco de su referencia, como el
     * bonificador de siempre: `aplicarHabilidadesOtorgadasPorRaza` y `aplicarHabilidadesDeRasgos`).
     */
    private bonosRacialesCondicionales(): Map<ClaveHabilidad, PersonajeParteDto[]> {
        const raza = this.razaDelCuerpo;
        const porClave = new Map<ClaveHabilidad, PersonajeParteDto[]>();
        const partes: Array<{ ref: Record<string, any>; parte: PersonajeParteDto | null; }> = [
            ...(raza?.Habilidades?.Base ?? []).map((ref) => ({ ref, parte: bonoRacialCondicional(ref, `${raza?.Nombre ?? ''}`) })),
            ...habilidadesDeRasgos(this.personajeCreacion?.Raciales)
                .filter((h) => h.condicion !== null && !h.custom)
                .map((h) => ({ ref: h.ref, parte: parteCondicionalVarios(h.origen, h.cantidad, `${h.condicion}`) })),
        ];
        partes.forEach(({ ref, parte }) => {
            if (!parte)
                return;
            const { habilidad, sinHueco } = this.habilidadQueNombra(ref, false);
            if (!habilidad)
                return;
            const clave = claveHabilidad(habilidad);
            porClave.set(clave, [...(porClave.get(clave) ?? []), sinHueco ? { ...parte, condicion: `${sinHueco}, ${parte.condicion}` } : parte]);
        });
        return porClave;
    }


    getConjurosSesionActual(): ConjurosFlujoState {
        if (this.estadoFlujo.conjuros.activa)
            this.getEntradaConjurosActiva();
        return {
            ...this.estadoFlujo.conjuros,
            entradas: this.estadoFlujo.conjuros.entradas.map((entrada) => ({
                ...entrada,
                claseObjetivo: { ...entrada.claseObjetivo },
                cupoPendiente: {
                    total: toNumber(entrada.cupoPendiente?.total),
                    porNivel: { ...(entrada.cupoPendiente?.porNivel ?? {}) },
                },
                cupoInicial: {
                    total: toNumber(entrada.cupoInicial?.total),
                    porNivel: { ...(entrada.cupoInicial?.porNivel ?? {}) },
                },
                nivelesPorConjuro: { ...(entrada.nivelesPorConjuro ?? {}) },
                elegiblesIds: [...(entrada.elegiblesIds ?? [])],
                seleccionadosIds: [...(entrada.seleccionadosIds ?? [])],
                autoadicionadosIds: [...(entrada.autoadicionadosIds ?? [])],
                avisos: [...(entrada.avisos ?? [])],
            })),
            avisos: [...(this.estadoFlujo.conjuros.avisos ?? [])],
        };
    }

    filtrarConjurosDisponibles(filtroTexto: string = '', nivelConjuro: number | null = null, incluirHomebrew = false): Conjuro[] {
        const entrada = this.getEntradaConjurosActiva();
        if (!entrada || !entrada.seleccionManual)
            return [];

        const filtro = normalizarTexto(filtroTexto);
        const nivelFiltro = nivelConjuro === null ? null : Math.max(0, toInt(nivelConjuro));
        const idsNoDisponibles = new Set<number>([
            ...(entrada.seleccionadosIds ?? []),
            ...(entrada.autoadicionadosIds ?? []),
            ...this.idsElegidosEnOtrasEntradasDeLaClase(entrada),
        ].map((id) => toNumber(id)).filter((id) => id > 0));

        return this.obtenerConjurosElegiblesParaEntrada(entrada, incluirHomebrew)
            .filter((conjuro) => !idsNoDisponibles.has(toNumber(conjuro?.Id)))
            .filter((conjuro) => {
                if (filtro.length < 1)
                    return true;
                return normalizarTexto(conjuro?.Nombre ?? '').includes(filtro);
            })
            .filter((conjuro) => {
                if (nivelFiltro === null)
                    return true;
                return this.resolverNivelConjuroEntrada(entrada, conjuro) === nivelFiltro;
            })
            .sort((a, b) => {
                const nivelA = this.resolverNivelConjuroEntrada(entrada, a);
                const nivelB = this.resolverNivelConjuroEntrada(entrada, b);
                if (nivelA !== nivelB)
                    return nivelA - nivelB;
                return compararTexto(a?.Nombre, b?.Nombre);
            });
    }

    /** Elige un conjuro de la entrada activa; uno homebrew en una ficha oficial, solo con `incluirHomebrew` (ya confirmado). */
    seleccionarConjuroSesion(idConjuro: number, incluirHomebrew = false): boolean {
        const entrada = this.getEntradaConjurosActiva();
        if (!entrada || !entrada.seleccionManual)
            return false;

        const id = toInt(idConjuro);
        if (id <= 0)
            return false;
        if (entrada.seleccionadosIds.includes(id) || entrada.autoadicionadosIds.includes(id)
            || this.idsElegidosEnOtrasEntradasDeLaClase(entrada).has(id))
            return false;

        const conjuro = this.obtenerConjuroCatalogoPorId(id);
        if (!conjuro)
            return false;
        if (!this.obtenerConjurosElegiblesParaEntrada(entrada, incluirHomebrew).some((item) => toNumber(item?.Id) === id))
            return false;

        const nivelConjuro = this.resolverNivelConjuroEntrada(entrada, conjuro);
        if (toNumber(entrada.cupoPendiente?.total) > 0) {
            entrada.cupoPendiente.total = Math.max(0, toNumber(entrada.cupoPendiente.total) - 1);
            entrada.seleccionadosIds = [...entrada.seleccionadosIds, id];
            return true;
        }

        const cupoNivel = toNumber(entrada.cupoPendiente?.porNivel?.[nivelConjuro]);
        if (cupoNivel < 1)
            return false;
        entrada.cupoPendiente.porNivel[nivelConjuro] = Math.max(0, cupoNivel - 1);
        entrada.seleccionadosIds = [...entrada.seleccionadosIds, id];
        return true;
    }

    quitarConjuroSesion(idConjuro: number): boolean {
        const entrada = this.getEntradaConjurosActiva();
        if (!entrada || !entrada.seleccionManual)
            return false;

        const id = toInt(idConjuro);
        if (id <= 0 || !entrada.seleccionadosIds.includes(id))
            return false;

        entrada.seleccionadosIds = entrada.seleccionadosIds.filter((actual) => actual !== id);
        const conjuro = this.obtenerConjuroCatalogoPorId(id);
        if (!conjuro)
            return true;

        const nivelConjuro = this.resolverNivelConjuroEntrada(entrada, conjuro);
        if (toNumber(entrada.cupoInicial?.total) > 0) {
            entrada.cupoPendiente.total = Math.min(
                toNumber(entrada.cupoInicial.total),
                toNumber(entrada.cupoPendiente.total) + 1
            );
            return true;
        }

        const inicialNivel = toNumber(entrada.cupoInicial?.porNivel?.[nivelConjuro]);
        const pendienteNivel = toNumber(entrada.cupoPendiente?.porNivel?.[nivelConjuro]);
        entrada.cupoPendiente.porNivel[nivelConjuro] = Math.min(inicialNivel, pendienteNivel + 1);
        return true;
    }

    puedeCerrarSesionConjuros(): boolean {
        if (!this.estadoFlujo.conjuros.activa)
            return true;

        return this.estadoFlujo.conjuros.entradas.every((entrada) => {
            if (!entrada.seleccionManual)
                return true;
            // Los de más de una dote (Conocimiento de conjuros): los que no elija quedan pendientes (tanda 4b).
            if (entrada.sinElegibles || toInt(entrada.idDote) > 0)
                return true;
            if (toNumber(entrada.cupoPendiente?.total) > 0)
                return false;
            const pendientesPorNivel = Object.values(entrada.cupoPendiente?.porNivel ?? {})
                .reduce((acc, valor) => acc + Math.max(0, toNumber(valor)), 0);
            return pendientesPorNivel === 0;
        });
    }

    cerrarSesionConjuros(): StepNuevoPersonaje {
        if (!this.puedeCerrarSesionConjuros())
            return 'conjuros';

        this.estadoFlujo.conjuros.entradas.forEach((entrada) => {
            const ids = [...(entrada.autoadicionadosIds ?? []), ...(entrada.seleccionadosIds ?? [])];
            ids.forEach((idConjuro) => {
                const conjuro = this.obtenerConjuroCatalogoPorId(idConjuro);
                if (!conjuro)
                    return;
                this.agregarConjuroSesionAPersonaje(entrada, conjuro);
            });
        });

        const returnStep = this.estadoFlujo.conjuros.returnStep || 'dotes';
        this.estadoFlujo.conjuros = this.crearConjurosFlujoBase();
        return returnStep;
    }

    esHabilidadClaseaEfectiva(clave: ClaveHabilidad): boolean {
        const habilidad = this.habilidadDelPersonaje(clave);
        return !!habilidad && this.esHabilidadClaseaParaSesion(habilidad);
    }

    esExtraElegibleHabilidad(clave: ClaveHabilidad): boolean {
        const habilidad = this.habilidadDelPersonaje(clave);
        return !!habilidad && this.esExtraElegibleParaSesion(habilidad);
    }

    /**
     * Las habilidades que reparte la sesión: las del compañero en `companero_dg` y, si no, las del personaje. La pestaña
     * de habilidades es la misma para las dos.
     */
    getHabilidadesSesion(): Personaje['Habilidades'] {
        const flujo = this.estadoFlujo.habilidades;
        if (flujo.activa && flujo.origen === 'companero_dg' && Array.isArray(flujo.habilidadesCompanero))
            return flujo.habilidadesCompanero;
        return this.personajeCreacion.Habilidades ?? [];
    }

    /** La habilidad de la sesión con esa clave: su catálogo y su id (`habilidad-clave.ts`). */
    private habilidadDelPersonaje(clave: ClaveHabilidad): Personaje['Habilidades'][number] | undefined {
        return this.getHabilidadesSesion().find((item) => toNumber(item?.Id) > 0 && claveHabilidad(item) === clave);
    }

    obtenerLimiteRangoHabilidad(clave: ClaveHabilidad): number {
        const habilidad = this.habilidadDelPersonaje(clave);
        if (!habilidad)
            return 0;

        const nivelReferencia = Math.max(
            0,
            toNumber(this.estadoFlujo.habilidades.nivelPersonajeReferencia) || this.getNivelDeRangos()
        );
        return limiteRangosHabilidad(nivelReferencia, this.esHabilidadDeClaseEnAlguna(habilidad));
    }

    private iniciarDistribucionHabilidadesInterna(
        origen: HabilidadesFlujoOrigen,
        returnStep: StepNuevoPersonaje,
        puntosTotales: number,
        classSkillTemporales: ClaveHabilidad[],
        companero: { habilidades: Personaje['Habilidades']; dados: number; } | null = null,
        deClaseEnLaSesion: ClaveHabilidad[] | null = null
    ): void {
        const total = Math.max(0, toInt(puntosTotales));
        const nivelReferencia = companero ? Math.max(0, toInt(companero.dados)) : this.getNivelDeRangos();
        const temporales = Array.from(new Set(classSkillTemporales ?? []));
        const rangosIniciales: Record<ClaveHabilidad, number> = {};
        (companero?.habilidades ?? this.personajeCreacion?.Habilidades ?? []).forEach((habilidad) => {
            if (toNumber(habilidad?.Id) <= 0)
                return;
            rangosIniciales[claveHabilidad(habilidad)] = Math.max(0, toInt(habilidad?.Rangos));
        });

        this.extrasElegidosEnLaSesion.clear();
        this.estadoFlujo.habilidades = {
            activa: true,
            origen,
            returnStep,
            puntosTotales: total,
            puntosRestantes: total,
            nivelPersonajeReferencia: nivelReferencia,
            classSkillTemporales: temporales,
            rangosIniciales,
            habilidadesCompanero: companero?.habilidades ?? null,
            deClaseEnLaSesion: deClaseEnLaSesion ? Array.from(new Set(deClaseEnLaSesion)) : null,
        };
        this.estadoFlujo.pasoActual = 'habilidades';
    }

    /**
     * Los aumentos de característica cada 4 DG totales que aún no se han concedido, sin los que ya alcanzó con sus DG
     * raciales (`aumentosCaracteristicaPorProgresion`).
     */
    registrarAumentosPendientesPorProgresion(origen: string): AumentoCaracteristicaPendiente[] {
        const totalPorProgresion = aumentosCaracteristicaPorProgresion(this.getPartesNivelPersonaje());
        const nuevos = Math.max(0, totalPorProgresion - this.aumentosProgresionConcedidos);
        if (nuevos < 1)
            return [];

        const origenNormalizado = `${origen ?? ''}`.trim() || 'Progresion de nivel';
        const creados = Array.from({ length: nuevos }, () => this.crearPendienteAumento(
            1,
            origenNormalizado,
            DESCRIPCION_AUMENTO_POR_PROGRESION
        ));

        this.aumentosPendientesCaracteristica = [
            ...this.aumentosPendientesCaracteristica,
            ...creados,
        ];
        this.aumentosProgresionConcedidos += nuevos;
        return creados.map((item) => ({ ...item }));
    }

    registrarAumentosPendientesPorEspeciales(especiales: ClaseEspecialNivel[], origen: string): AumentoCaracteristicaPendiente[] {
        const listaEspeciales = Array.isArray(especiales) ? especiales : [];
        const origenNormalizado = `${origen ?? ''}`.trim() || 'Especial de clase';
        const creados: AumentoCaracteristicaPendiente[] = [];
        listaEspeciales.forEach((especialNivel) => {
            const valor = this.resolverValorAumentoDesdeEspecial(especialNivel);
            if (valor < 1)
                return;

            const especialRaw = (especialNivel?.Especial ?? {}) as Record<string, any>;
            const nombreEspecial = `${especialRaw?.['Nombre'] ?? especialRaw?.['nombre'] ?? ''}`.trim() || 'Especial';
            creados.push(this.crearPendienteAumento(
                valor,
                origenNormalizado,
                `Aumento por especial: ${nombreEspecial}`
            ));
        });

        if (creados.length < 1)
            return [];

        this.aumentosPendientesCaracteristica = [
            ...this.aumentosPendientesCaracteristica,
            ...creados,
        ];
        return creados.map((item) => ({ ...item }));
    }

    getAumentosCaracteristicaPendientes(): AumentoCaracteristicaPendiente[] {
        return this.aumentosPendientesCaracteristica.map((item) => ({ ...item }));
    }

    aplicarAumentosCaracteristica(asignaciones: AsignacionAumentoCaracteristica[]): boolean {
        const pendientes = this.aumentosPendientesCaracteristica;
        if (pendientes.length < 1)
            return true;

        const asignacionesLista = Array.isArray(asignaciones) ? asignaciones : [];
        const pendientesPorId = new Set(pendientes.map((item) => toNumber(item?.id)));
        const seleccionPorPendiente = new Map<number, CaracteristicaKey>();

        for (const asignacion of asignacionesLista) {
            const idPendiente = toNumber(asignacion?.idPendiente);
            if (!pendientesPorId.has(idPendiente))
                return false;

            const caracteristicaRaw = `${asignacion?.caracteristica ?? ''}`.trim();
            if (!this.esCaracteristicaAumentoValida(caracteristicaRaw))
                return false;

            if (seleccionPorPendiente.has(idPendiente))
                return false;
            seleccionPorPendiente.set(idPendiente, caracteristicaRaw);
        }

        const incrementos: Record<CaracteristicaKey, number> = {
            Fuerza: 0,
            Destreza: 0,
            Constitucion: 0,
            Inteligencia: 0,
            Sabiduria: 0,
            Carisma: 0,
        };

        for (const pendiente of pendientes) {
            const idPendiente = toNumber(pendiente?.id);
            const caracteristica = seleccionPorPendiente.get(idPendiente);
            if (!caracteristica)
                return false;
            if (this.esCaracteristicaPerdida(caracteristica))
                return false;
            incrementos[caracteristica] += Math.max(0, toNumber(pendiente?.valor));
        }

        // El incremento se suma a la base (la puntuación sin raza, plantillas, dotes ni aptitudes): antes la base pasaba
        // a ser la puntuación final, con lo que suman ellas, y el siguiente recálculo lo contaba dos veces.
        this.sincronizarBaseVentajasDesdePersonaje();
        const base = this.estadoFlujo.ventajas.baseCaracteristicas!;
        CARACTERISTICAS.forEach((key) => {
            const aumento = toNumber(incrementos[key]);
            if (aumento < 1)
                return;
            base[key] = toNumber(base[key]) + aumento;
        });
        this.aplicarCaracteristicasFinalesDesdeBase();
        pendientes.forEach((pendiente) => {
            const caracteristica = seleccionPorPendiente.get(toNumber(pendiente?.id));
            if (caracteristica)
                this.apuntarEnNivel(pendiente.nivel, {
                    tipo: 'incremento',
                    idElemento: CARACTERISTICAS.indexOf(caracteristica) + 1,
                    valor: Math.max(1, toInt(pendiente?.valor)),
                    ...(`${pendiente?.origen ?? ''}`.trim() ? { origen: `${pendiente.origen}`.trim() } : {}),
                });
        });

        this.aumentosPendientesCaracteristica = [];
        // El incremento (paso 4 del MJ, págs. 58-59) va antes que los conjuros del nivel (paso 8), pero la sesión de
        // conjuros se abre al aplicar el nivel con la puntuación de antes: se vuelve a calcular con la nueva, que puede
        // abrir un nivel de conjuro (10 + nivel) o sumar conjuros adicionales.
        this.refrescarSesionConjurosPorEspecialidad();
        return true;
    }

    getTopesCaracteristicas(): Partial<Record<Caracteristica, number>> {
        const topes: Partial<Record<Caracteristica, number>> = {};
        const limiteInteligencia = toNumber(this.personajeCreacion?.Tipo_criatura?.Limite_inteligencia);
        if (limiteInteligencia > 0)
            topes.Inteligencia = limiteInteligencia;
        return topes;
    }

    registrarDotesPendientesPorProgresion(origen: string): DotePendienteState[] {
        const hitosDisponibles = this.getHitosDotesProgresion();
        // Los que llenan las dotes de los DG de sus plantillas (el animal de un licántropo) no se eligen.
        const hitosNuevos = hitosDisponibles.slice(this.dotesProgresionConcedidas + this.getHuecosDeDoteLlenosPorPlantillas());
        if (hitosNuevos.length < 1)
            return [];

        const origenNormalizado = `${origen ?? ''}`.trim() || 'Progresion de nivel';
        const creadas = hitosNuevos.map((nivelProgresion) =>
            this.crearDotePendiente('nivel', origenNormalizado, null, nivelProgresion)
        );
        this.dotesPendientes = [
            ...this.dotesPendientes,
            ...creadas,
        ];
        this.dotesProgresionConcedidas += hitosNuevos.length;
        return creadas.map((item) => ({ ...item }));
    }

    /**
     * Las elecciones de un grupo opcional que da la progresión de sus rasgos (`Elige_opcional`: el segundo sigilo de poder
     * del iluminiano a 2.º nivel) y aún no ha hecho, con los rasgos de ese grupo de su raza que todavía no tiene. Los del
     * grupo son los de la raza elegida antes de quedarse con uno (`racialesOpcionalesRaza`) o, en la subida de nivel, los
     * de la raza del catálogo. Antes, las elecciones entre varios rasgos que le da otro (`Alternativa`), hasta que tenga uno.
     */
    getEleccionesRacialesPendientes(): EleccionRacialPendiente[] {
        const tiene = new Set((this.personajeCreacion?.Raciales ?? []).map((racial) => toInt(racial?.Id)));
        const delGrupo = this.racialesOpcionalesRaza.length > 0
            ? this.racialesOpcionalesRaza
            : (this.razaDelCuerpo?.Raciales ?? []).filter((racial) => toInt(racial?.Opcional) > 0);
        const progresion = this.progresionRacialActual();
        const deSusRasgos = progresion.alternativas.length < 1 ? [] : rasgosPosibles(this.personajeCreacion?.Raciales ?? []);
        const alternativas: EleccionRacialPendiente[] = progresion.alternativas.map((eleccion) => ({
            clave: `${eleccion.Racial.Id}:${eleccion.Medida}:${eleccion.Desde}:alternativa:${eleccion.Alternativa}`,
            grupo: eleccion.Alternativa,
            origen: `${eleccion.Racial.Nombre}, ${momentoDeProgresion(eleccion.Medida, eleccion.Desde)}`,
            dueno: eleccion.Racial.Nombre,
            condiciones: Object.fromEntries(eleccion.Opciones.filter((o) => o.Condicion).map((o) => [o.Id, `${o.Condicion}`])),
            opciones: this.copiarRaciales(eleccion.Opciones.map((o) => deSusRasgos.find((racial) => toInt(racial.Id) === o.Id))
                .filter((racial): racial is RacialDetalle => !!racial)),
        })).filter((eleccion) => eleccion.opciones.length > 0);
        return [...alternativas, ...progresion.elecciones
            .filter((eleccion) => !this.eleccionesProgresionRacialConcedidas.has(eleccion.Clave))
            .map((eleccion) => ({
                clave: eleccion.Clave,
                grupo: eleccion.Grupo,
                origen: `${eleccion.Racial.Nombre}, ${momentoDeProgresion(eleccion.Medida, Number(eleccion.Desde))}`,
                opciones: this.copiarRaciales(delGrupo.filter((racial) =>
                    toInt(racial?.Opcional) === eleccion.Grupo && !tiene.has(toInt(racial?.Id)))),
            }))];
    }

    /**
     * Elige el rasgo de una elección de la progresión: pasa a sus rasgos con su origen (como uno de la raza: con sus
     * efectos, sus salvaciones y sus dotes). `false` si la elección no está pendiente o el rasgo no es de sus opciones.
     */
    aplicarEleccionRacialPendiente(clave: string, idRacial: number): boolean {
        const pendiente = this.getEleccionesRacialesPendientes().find((eleccion) => eleccion.clave === clave);
        const elegido = pendiente?.opciones.find((racial) => toInt(racial?.Id) === toInt(idRacial));
        if (!pendiente || !elegido)
            return false;
        const racial: RacialDetalle = { ...this.copiarRaciales([elegido])[0], Origen: pendiente.dueno ?? pendiente.origen };
        if (!pendiente.dueno)
            this.eleccionesProgresionRacialConcedidas.add(clave);
        this.racialesElegidosPorProgresion = [...this.racialesElegidosPorProgresion, racial];
        const sinRepetir = (lista: RacialDetalle[]) => lista.some((r) => toInt(r?.Id) === toInt(racial.Id)) ? lista : [...lista, racial];
        this.estadoFlujo.ventajas.baseRaciales = sinRepetir(this.estadoFlujo.ventajas.baseRaciales ?? []);
        this.personajeCreacion.Raciales = sinRepetir(this.personajeCreacion.Raciales ?? []);
        if (this.estadoFlujo.ventajas.baseCaracteristicas !== null)
            this.recalcularEfectosVentajas();
        this.agregarDotesDeRasgosGanados();
        this.programarPersistenciaBorradorLocal();
        return true;
    }

    /**
     * El grupo de una elección de la progresión para el selector de raciales opcionales (la creación y la subida de nivel):
     * cada rasgo con lo que cumple de sus prerrequisitos (raza y características), con la identidad del personaje.
     */
    gruposDeEleccionRacial(pendiente: EleccionRacialPendiente): GrupoRacialOpcionalModal[] {
        return evaluarGruposParaSelectorRacial([{ grupo: pendiente.grupo, opciones: pendiente.opciones }],
            this.identidadPrerrequisitosActual(), this.caracteristicasActuales())
            .map((grupo): GrupoRacialOpcionalModal => !pendiente.dueno ? grupo : {
                ...grupo, titulo: pendiente.origen,
                opciones: grupo.opciones.map((opcion) => ({ ...opcion, nota: pendiente.condiciones?.[toInt(opcion.racial.Id)] ?? '' })),
            });
    }

    /** El rasgo de una elección pendiente que corresponde a la clave del selector (`getClaveSeleccionRacial`). */
    idRacialDeEleccion(pendiente: EleccionRacialPendiente, clave: string | null | undefined): number | null {
        const racial = pendiente.opciones.find((opcion) => getClaveSeleccionRacial(opcion) === `${clave ?? ''}`.trim());
        return racial ? toInt(racial.Id) : null;
    }

    /** Da por hecha una elección sin elegir nada (no quedan rasgos de su grupo que no tenga). */
    omitirEleccionRacialPendiente(clave: string): void {
        this.eleccionesProgresionRacialConcedidas.add(clave);
        this.programarPersistenciaBorradorLocal();
    }

    /**
     * Las elecciones de la progresión que tiene pendientes, una a una (la creación y la subida de nivel): sin rasgos de su
     * grupo que no tenga, se da por hecha; si no, `elegir` abre el selector de raciales opcionales con su grupo y su
     * título y devuelve la clave elegida (`getClaveSeleccionRacial`) o `null` si se cierra sin elegir. Una clave que no es
     * de sus opciones la vuelve a pedir. `false` si se cierra sin elegir.
     */
    async resolverEleccionesRacialesPendientes(
        elegir: (eleccion: { pendiente: EleccionRacialPendiente; grupos: GrupoRacialOpcionalModal[]; titulo: string; }) => Promise<string | null>,
    ): Promise<boolean> {
        while (true) {
            const pendiente = this.getEleccionesRacialesPendientes()[0];
            if (!pendiente)
                return true;
            if (pendiente.opciones.length < 1) {
                this.omitirEleccionRacialPendiente(pendiente.clave);
                continue;
            }
            const clave = await elegir({ pendiente, grupos: this.gruposDeEleccionRacial(pendiente), titulo: pendiente.dueno ? 'Elige un rasgo' : `Otro rasgo: ${pendiente.origen}` });
            if (clave === null)
                return false;
            const idRacial = this.idRacialDeEleccion(pendiente, clave);
            if (idRacial !== null)
                this.aplicarEleccionRacialPendiente(pendiente.clave, idRacial);
        }
    }

    /**
     * Los rasgos de su raza con lo que les da la progresión (los que gana a N DG o a nivel N, sin los que deja de tener) y
     * los elegidos con ella. Las salvaciones de la raza salen de aquí (`aplicarSalvacionesRaza`).
     */
    private rasgosDeLaRazaConProgresion(raza: Raza | null = this.razaDelCuerpo): RacialDetalle[] {
        const linea = this.lineaDeSangreActual();
        return this.progresionRacialActual([...this.rasgosDeSuRaza(raza), ...(linea ? [linea] : []), ...this.racialesElegidosPorProgresion]).raciales;
    }

    /** El rasgo que es la línea de sangre del personaje, o `null`. */
    lineaDeSangreActual(): RacialDetalle | null {
        return rasgoDeLinea(this.personajeCreacion?.Raciales) ?? rasgoDeLinea(this.estadoFlujo?.ventajas?.baseRaciales);
    }

    /** Con niveles de clase, la línea ya no se cambia. */
    lineaDeSangreCerrada(): boolean {
        return this.getNivelClasesActual() > 0;
    }

    /**
     * Pone, cambia o quita (`null`) la línea de sangre del personaje que se está creando: un rasgo más, el completo de la API,
     * con sus rasgos por nivel. `false` si no es una línea o si ya tiene niveles de clase (se elige antes).
     */
    elegirLineaDeSangre(linea: RacialDetalle | null): boolean {
        const pj = this.personajeCreacion;
        if ((linea && !linea.Linea_de_sangre) || this.lineaDeSangreCerrada())
            return false;
        const anterior = this.lineaDeSangreActual();
        const nueva = linea ? [{ ...this.copiarRaciales([linea])[0], Origen: ORIGEN_LINEA_DE_SANGRE }] : [];
        const ventajas = this.estadoFlujo.ventajas;
        const sinLinea = rasgosSinLaProgresion(pj.Raciales ?? []).filter((racial) => !racial?.Linea_de_sangre);
        if (anterior)
            pj.Sortilegas = sortilegasConLasDeRasgos(pj.Sortilegas, sinLinea, [anterior]);
        pj.Raciales = [...sinLinea, ...nueva];
        ventajas.baseRaciales = [...(ventajas.baseRaciales ?? []).filter((racial) => !racial?.Linea_de_sangre), ...this.copiarRaciales(nueva)];
        if (ventajas.baseCaracteristicas !== null)
            this.recalcularEfectosVentajas();
        this.recalcularNepExperienciaOro();
        this.programarPersistenciaBorradorLocal();
        return true;
    }

    /** Pone al día en la ficha su línea de sangre y las elecciones entre rasgos que tiene pendientes. */
    private ponerAlDiaLaLineaDeSangre(): void {
        const pj = this.personajeCreacion;
        pj.Linea_de_sangre = estadoDeLaLinea([this.lineaDeSangreActual()], this.nepDeLaProgresion(), this.nivelesPorClase());
        pj.Elecciones_de_rasgos_pendientes = this.progresionRacialActual().alternativas;
    }

    /**
     * Los rasgos de su raza que tiene: los fijos y, de los opcionales, los elegidos. En la creación, la raza elegida ya
     * solo trae los elegidos; en la subida de nivel es la del catálogo, con todos los de cada grupo, y cuentan los que
     * tiene su ficha (si no, los de un aspecto que no eligió darían sus salvaciones o lo que ganan con la progresión).
     */
    private rasgosDeSuRaza(raza: Raza | null): RacialDetalle[] {
        const tiene = new Set((this.personajeCreacion?.Raciales ?? []).map((racial) => toInt(racial?.Id)));
        return (raza?.Raciales ?? []).filter((racial) => toInt(racial?.Opcional) <= 0 || tiene.size < 1 || tiene.has(toInt(racial?.Id)));
    }

    /** Los rasgos que tiene además de los de su raza: los que gana con la progresión y los elegidos con ella. */
    private rasgosGanadosPorLaProgresion(raza: Raza | null = this.razaDelCuerpo): RacialDetalle[] {
        const deLaRaza = new Set(this.rasgosDeSuRaza(raza).map((racial) => toInt(racial?.Id)));
        return this.rasgosDeLaRazaConProgresion(raza).filter((racial) => !deLaRaza.has(toInt(racial?.Id)));
    }

    /**
     * Las dotes de los rasgos que gana con la progresión o elige con ella (`racial_dotes`), una vez cada una: las de los
     * rasgos de su raza se añaden al elegirla (`agregarDotesDeRaza`).
     */
    private agregarDotesDeRasgosGanados(): DotePendienteState[] {
        const pendientes: DotePendienteState[] = [];
        let alguna = false;
        this.dotesDeRaciales(this.rasgosGanadosPorLaProgresion(), '').forEach(({ clave, dote, origen, idExtra, extra, otraSiLaTiene }) => {
            if (this.dotesRasgosGanadosConcedidas.has(clave))
                return;
            this.dotesRasgosGanadosConcedidas.add(clave);
            // Si ya la tiene, elige otra en su lugar, con sus prerrequisitos (`Otra_si_la_tiene`), como la de una clase.
            if (otraSiLaTiene && this.yaTieneLaDote(dote, idExtra)) {
                pendientes.push(this.crearDotePendiente('adicional', origen, null));
                return;
            }
            if (this.agregarDoteAlPersonaje(dote, origen, idExtra, extra)) {
                alguna = true;
                this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'dote', idElemento: toInt(dote?.Id), idExtra, origen });
            }
        });
        this.dotesPendientes = [...this.dotesPendientes, ...pendientes];
        // Lo que suman (la iniciativa, los rangos varios).
        if (alguna && this.estadoFlujo.ventajas.baseCaracteristicas !== null)
            this.recalcularEfectosConservandoVentajas();
        return pendientes;
    }

    /** En la subida de nivel: lo que la progresión de sus rasgos ya le dio (lo eligió al crearlo o al subir) no se repite. */
    private marcarProgresionRacialConcedida(): void {
        this.progresionRacialActual().elecciones.forEach((eleccion) => this.eleccionesProgresionRacialConcedidas.add(eleccion.Clave));
        this.dotesDeRaciales(this.rasgosGanadosPorLaProgresion(), '').forEach(({ clave }) => this.dotesRasgosGanadosConcedidas.add(clave));
    }

    /**
     * Las dotes que da la raza: las de sus DG raciales (`Dgs_adicionales.Dotes_extra`) y su dote adicional
     * (`Dotes_adicionales`, la del humano), que se concede una vez, en el primer DG o nivel del personaje: con DG
     * raciales, al repartir los de la raza (antes de cualquier clase); sin ellos, con el primer nivel de clase. Las dos
     * salen de los datos de la raza, también de una homebrew.
     */
    registrarDotesPendientesPorRazaExtras(origen: string): DotePendienteState[] {
        const deRasgosGanados = this.agregarDotesDeRasgosGanados().map((item) => ({ ...item }));
        const origenNormalizado = `${origen ?? ''}`.trim() || `${this.razaSeleccionada?.Nombre ?? 'Raza'}`;
        // Las del DG racial único, solo al terminar sin clases (con sus habilidades); con un nivel de clase no cuentan.
        const cuentanLasDeLosDg = !this.dgRacialSustituible()
            || (this.dgRacialSinClasesRepartido && this.getNivelClasesActual() < 1);
        const totalDgs = cuentanLasDeLosDg ? Math.max(0, toNumber(this.razaSeleccionada?.Dgs_adicionales?.Dotes_extra)) : 0;
        const nuevasDgs = Math.max(0, totalDgs - this.dotesExtraRazaConcedidas);
        // Sin ningún DG ni nivel todavía (un humano al terminar las características), aún no es su primer nivel; con el DG
        // racial único aún sin repartir, tampoco (su primer nivel será el de clase o ese DG, al terminar sin clases).
        const yaTienePrimerNivel = this.getNivelSinLinea() >= 1
            && (cuentanLasDeLosDg || this.getNivelClasesActual() >= 1);
        const totalAdicionales = yaTienePrimerNivel
            ? Math.max(0, toNumber(this.razaSeleccionada?.Dotes_adicionales))
            : 0;
        const nuevasAdicionales = Math.max(0, totalAdicionales - this.dotesAdicionalesRazaConcedidas);
        // Las que dan sus rasgos al llegar a N DG o a nivel N (el aspecto infernal del cuerpo: una de tipo Tocado por
        // diablos a 4 y a 14 DG), una vez cada una.
        const deLaProgresion = this.progresionRacialActual().dotes
            .filter((dote) => !this.dotesProgresionRacialConcedidas.has(dote.Clave));
        // Las de su nivel de lanzador (la Capacidad de conjuros mejorada de los dragones épicos), las que aún no tiene.
        const porNivelLanzador = this.dotesPorNivelLanzadorDeRaza().slice(this.dotesPorNivelLanzadorConcedidas);
        if (nuevasDgs + nuevasAdicionales + deLaProgresion.length + porNivelLanzador.length < 1)
            return deRasgosGanados;
        const creadas = [
            ...Array.from({ length: nuevasAdicionales }, () => this.crearDotePendiente('raza', origenNormalizado, null)),
            ...Array.from({ length: nuevasDgs }, () => this.crearDotePendiente('raza_dg', origenNormalizado, null)),
            ...deLaProgresion.map((dote) => this.crearDotePendiente('adicional', dote.Racial.Nombre, dote.Tipo_dote.Nombre)),
            ...porNivelLanzador.map(({ dote, nivelLanzador }) => ({
                ...this.crearDotePendiente('raza', origenNormalizado, null),
                soloDote: dote,
                origenFijo: `${ORIGEN_DOTE_ADICIONAL_DE_RAZA}: ${this.razaSeleccionada?.Nombre ?? origenNormalizado} (nivel de lanzador ${nivelLanzador})`
                    .slice(0, LONGITUD_ORIGEN_DOTE),
            })),
        ];
        this.dotesPorNivelLanzadorConcedidas += porNivelLanzador.length;
        deLaProgresion.forEach((dote) => this.dotesProgresionRacialConcedidas.add(dote.Clave));
        this.dotesPendientes = [
            ...this.dotesPendientes,
            ...creadas,
        ];
        this.dotesExtraRazaConcedidas += nuevasDgs;
        this.dotesAdicionalesRazaConcedidas += nuevasAdicionales;
        return [...deRasgosGanados, ...creadas.map((item) => ({ ...item }))];
    }

    /**
     * Las dotes que da la raza por su nivel de lanzador (`Dotes_por_nivel_lanzador`; reglas épicas, tanda 4): por cada fila,
     * una cada `Cada` niveles por encima de `Desde` (⌊(NL − Desde) ÷ Cada⌋), con el nivel de lanzador de su lanzamiento
     * racial (su nivel por edad más sus niveles de esa clase; Manual de niveles épicos, pág. 184: el dragón de fuerza gran
     * sierpe, 36.º, gana 5 Capacidad de conjuros mejorada). En orden, con el nivel de lanzador con que la gana (23, 26…).
     */
    private dotesPorNivelLanzadorDeRaza(): Array<{ dote: { Id: number; Nombre: string; }; nivelLanzador: number; }> {
        const filas = this.razaSeleccionada?.Dotes_por_nivel_lanzador ?? [];
        const racial = this.lanzamientoRacialActual();
        if (filas.length < 1 || !racial)
            return [];
        const nivelLanzador = this.nivelLanzadorDelLanzamientoRacial(racial);
        return filas.flatMap((fila) => {
            const cada = Math.max(1, toInt(fila?.Cada));
            const veces = Math.max(0, Math.floor((nivelLanzador - toInt(fila?.Desde)) / cada));
            return Array.from({ length: veces }, (_valor, i) => ({ dote: { Id: toInt(fila.Dote.Id), Nombre: `${fila.Dote.Nombre ?? ''}`.trim() },
                nivelLanzador: toInt(fila.Desde) + cada * (i + 1) }));
        });
    }

    /**
     * La dote adicional épica del nivel de clase en curso, si su clase la da en él (`Dote_epica_cada`; reglas épicas,
     * tanda 3): en su propio hueco (`epica`) y de su lista (`Dotes_adicionales_epicas`; sin ninguna dote en Rol, el hueco
     * no ofrece nada y no se registra: revisión del máster de la tanda 5a, C1).
     */
    registrarDoteAdicionalEpica(origen: string): DotePendienteState[] {
        const nivel = this.nivelEnCurso;
        const clase = nivel ? this.claseDelCatalogo(nivel.idClase) : null;
        if (!nivel || !clase || !ofreceDoteEpica(clase, nivel.nivelClase))
            return [];
        if (this.dotesPendientes.some((p) => p.fuente === 'epica' && toInt(p.nivel?.idClase) === toInt(nivel.idClase)
            && toInt(p.nivel?.nivelClase) === toInt(nivel.nivelClase)))
            return [];
        const pendiente = this.crearDotePendiente('epica', `${origen ?? ''}`.trim() || origenDeNivelDeClase(clase.Nombre, nivel.nivelClase), null);
        this.dotesPendientes = [...this.dotesPendientes, pendiente];
        return [{ ...pendiente }];
    }

    registrarDotesPendientesPorEspeciales(especiales: ClaseEspecialNivel[], origen: string): DotePendienteState[] {
        const listaEspeciales = Array.isArray(especiales) ? especiales : [];
        const origenNormalizado = `${origen ?? ''}`.trim() || 'Especial de clase';
        const creadas: DotePendienteState[] = [];

        listaEspeciales.forEach((especialNivel) => {
            const especial = (especialNivel?.Especial ?? {}) as Record<string, any>;
            // El especial que da una dote adicional lo dice la API (`Otorga_dote`); el tipo de dote va en el extra.
            if (!toBoolean(especial?.['Otorga_dote']))
                return;

            const { tipo, listaDotes } = doteQueDaLaAptitud(especialNivel);
            const pendiente = this.crearDotePendiente('adicional', origenNormalizado, tipo, null, listaDotes);
            if (especialNivel?.Extra_arma_deidad === true)
                pendiente.conArmaDeidad = true;
            creadas.push(pendiente);
        });

        if (creadas.length < 1)
            return [];
        this.dotesPendientes = [
            ...this.dotesPendientes,
            ...creadas,
        ];
        return creadas.map((item) => ({ ...item }));
    }

    /**
     * Las dotes que le quedan por elegir al compañero animal con sus DG (`huecosDeDotesDelCompanero`; contrato: «Las dotes
     * y las mejoras que elige el compañero»), como dotes pendientes de `fuente` «companero»: se eligen en el mismo selector,
     * juzgadas como criatura. No repite los huecos que ya están pendientes ni los omitidos. Devuelve cuántas registra.
     */
    registrarDotesPendientesDelCompanero(mascota: MascotaConDg = 'companero'): number {
        const companero = this.getMascotaDelPersonaje(mascota);
        if (!companero || companero.Inactiva)
            return 0;
        const yaEstan = this.dotesPendientes
            .filter((p) => p.fuente === mascota && p.estado !== 'resuelta')
            .map((p) => toInt(p.dgCompanero));
        const nuevas = dgsQueFaltan(huecosDeDotesDelCompanero(companero), yaEstan);
        const etiqueta = this.getTextosDeLaMascota(mascota).etiqueta;
        nuevas.forEach((dg) => {
            const pendiente = this.crearDotePendiente(mascota, origenDeLaDoteDelCompanero(companero, dg, etiqueta), null);
            pendiente.nivel = null;
            pendiente.dgCompanero = dg;
            this.dotesPendientes.push(pendiente);
        });
        return nuevas.length;
    }

    /**
     * Si el compañero animal tiene algo que elegir con sus DG: los puntos de sus DG adicionales nuevos, una dote o una mejora
     * de característica que le falta (también las que les faltaban a las fichas de antes). La subida le abre su paso.
     */
    companeroTieneAlgoQueElegir(mascota: MascotaConDg = 'companero'): boolean {
        const falta = this.loQueLeFaltaAlCompanero(mascota);
        return !!falta && (falta.puntos > 0 || falta.dotes.length > 0 || falta.mejoras.length > 0 || falta.trucos > 0);
    }

    /**
     * El tipo con el que cuenta el compañero para sus prerrequisitos (el `Tipo_prerrequisitos` de su progresión), en el
     * compañero; sin el dato, nada (vale el de su monstruo).
     */
    private conSuTipoDePrerrequisitos(companero: CompaneroMonstruoDetalle | null | undefined): void {
        if (!companero)
            return;
        const tipo = this.progresionCompanero?.Tipo_prerrequisitos ?? null;
        if (tipo && toInt(tipo.Id) > 0)
            companero.Tipo_prerrequisitos = { ...tipo };
        else
            delete companero.Tipo_prerrequisitos;
    }

    /**
     * Lo que le falta al compañero activo (contrato: SESIONES_FRONT, «Lo que la mascota tiene pendiente»): los puntos de
     * habilidad por gastar, los DG de las dotes y de las mejoras que le faltan y los trucos adicionales por elegir. `null`
     * sin compañero o inactivo.
     */
    loQueLeFaltaAlCompanero(mascota: MascotaConDg = 'companero'): LoQueLeFaltaAlCompanero | null {
        const companero = this.getMascotaDelPersonaje(mascota);
        if (!companero || companero.Inactiva)
            return null;
        return {
            puntos: this.puntosDelCompaneroPorRepartir(companero, mascota),
            dotes: huecosDeDotesDelCompanero(companero),
            mejoras: huecosDeMejorasDelCompanero(companero),
            // La montura no aprende trucos (contrato: el bloque `montura`, «sin trucos»).
            trucos: mascota === 'companero' ? this.getTrucosPendientesDelCompanero() : 0,
        };
    }

    /**
     * Los trucos adicionales que le quedan por elegir al compañero (contrato: «Los trucos del compañero»): sus `Trucos_adi`
     * menos lo que cuentan los que tiene; ninguno sin el catálogo de trucos, inactivo o con Inteligencia 3 o más.
     */
    getTrucosPendientesDelCompanero(): number {
        if (this.catalogoTrucos.length < 1)
            return 0;
        return trucosAdicionalesPendientes((this.personajeCreacion.Companeros ?? [])[0]);
    }

    /** Si la ficha que se crea ve también los trucos homebrew (una que ya no es oficial). */
    get IncluirTrucosHomebrew(): boolean {
        return this.personajeCreacion.Oficial === false;
    }

    /**
     * Si le queda algún truco adicional por elegir al compañero y alguno de los que se ofrecen le vale: si no, su selector
     * sobra. Lo usan la creación (`NuevoPersonajeComponent`) y las sesiones (`pasos-con-selectores.ts`).
     */
    hayTrucosQueElegirDelCompanero(): boolean {
        return this.getTrucosPendientesDelCompanero() > 0
            && hayTrucoAdicionalQueElegir((this.personajeCreacion.Companeros ?? [])[0], this.trucosOfrecidos, this.IncluirTrucosHomebrew);
    }

    private get trucosOfrecidos(): Truco[] {
        return this.manualesDeLaCampana?.ofrecidos(this.catalogoTrucos) ?? this.catalogoTrucos;
    }

    /** Pone sus trucos adicionales (`idsTrucos`, en el orden en que se eligieron), si todos valen. */
    aplicarTrucosDelCompanero(idsTrucos: readonly number[]): boolean {
        const companero = (this.personajeCreacion.Companeros ?? [])[0];
        const porId = new Map(this.catalogoTrucos.map((t) => [t.Id, t] as const));
        const elegidos = (idsTrucos ?? []).map((id) => porId.get(toInt(id)));
        if (elegidos.some((t) => !t))
            return false;
        return aplicarTrucosAdicionales(companero, elegidos as Truco[], this.catalogoTrucos);
    }

    /** Las del compañero que siguen pendientes quedan sin elegir (en la ficha, pendientes para otra vez). */
    omitirDotesPendientesDelCompanero(mascota: MascotaConDg = 'companero'): void {
        this.dotesPendientes
            .filter((p) => p.fuente === mascota && p.estado === 'pendiente')
            .forEach((p) => p.estado = 'omitida');
    }

    /** La dote elegida para el compañero: con su extra y el DG en que la gana (`Contexto.Dg`), sin tocar al personaje. */
    private aplicarDoteDelCompanero(pendiente: DotePendienteState, dote: Dote, idExtra: number, extraTexto: string,
        armaNatural = false): boolean {
        const companero = this.getMascotaDelPersonaje(pendiente.fuente === 'montura' ? 'montura' : 'companero');
        const dg = toInt(pendiente.dgCompanero);
        if (!companero || dg < 1)
            return false;
        const nueva: DoteContextual = {
            Dote: dote,
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: toNumber(this.personajeCreacion?.Id),
                Extra: extraTexto,
                Id_extra: extraComparable(idExtra),
                Origen: pendiente.origen,
                Dg: dg,
                ...(armaNatural ? { Extra_arma_natural: true } : {}),
            },
        };
        if (esDoteDelMonstruoDelCompanero(companero, nueva))
            return false;
        companero.Dotes = [...(companero.Dotes ?? []), nueva];
        pendiente.estado = 'resuelta';
        return true;
    }

    /**
     * Las mejoras de característica que le quedan al compañero (`huecosDeMejorasDelCompanero`), con la forma de los
     * incrementos del personaje para su mismo selector: una por DG (su `id`).
     */
    getMejorasPendientesDelCompanero(mascota: MascotaConDg = 'companero'): AumentoCaracteristicaPendiente[] {
        const companero = this.getMascotaDelPersonaje(mascota);
        if (!companero || companero.Inactiva)
            return [];
        const etiqueta = this.getTextosDeLaMascota(mascota).etiqueta;
        return huecosDeMejorasDelCompanero(companero).map((dg) => ({
            id: dg,
            valor: 1,
            origen: origenDeLaMejoraDelCompanero(companero, dg, etiqueta),
            descripcion: 'Al llegar a un número de DG múltiplo de 4, +1 a una característica (Manual de monstruos, pág. 290).',
            nivel: null,
        }));
    }

    /** Sus características de ahora (las seis), para el selector de sus mejoras. */
    caracteristicasDelCompanero(mascota: MascotaConDg = 'companero'): Record<Caracteristica, number> {
        return puntuacionesDelCompanero(this.getMascotaDelPersonaje(mascota));
    }

    /** Las que no tiene (el «—»: sin puntuación), que no se pueden mejorar. */
    caracteristicasPerdidasDelCompanero(mascota: MascotaConDg = 'companero'): Partial<Record<Caracteristica, boolean>> {
        const companero = this.getMascotaDelPersonaje(mascota);
        const c = (companero?.Caracteristicas ?? {}) as Record<string, number | null>;
        const perdidas: Partial<Record<Caracteristica, boolean>> = {};
        CARACTERISTICAS.forEach((k) => {
            if (c[k] === null || c[k] === undefined || (k === 'Inteligencia' && companeroSinInteligencia(companero)))
                perdidas[k] = true;
        });
        return perdidas;
    }

    /**
     * El tope de su Inteligencia: el límite de su tipo (`Limite_inteligencia`: un animal, 2; MM pág. 314); sin él, ninguno.
     * La montura no lo tiene (cuenta como bestia mágica y su tabla le sube la Inteligencia; MJ pág. 55).
     */
    topesCaracteristicasDelCompanero(mascota: MascotaConDg = 'companero'): Partial<Record<Caracteristica, number>> {
        const companero = this.getMascotaDelPersonaje(mascota);
        const limite = toInt(companero?.Limite_inteligencia_tipo);
        return limite > 0 ? { Inteligencia: limite } : {};
    }

    /** Pone las mejoras elegidas (`idPendiente`, el DG de cada una). Devuelve si eran todas válidas. */
    aplicarMejorasDelCompanero(asignaciones: AsignacionAumentoCaracteristica[], mascota: MascotaConDg = 'companero'): boolean {
        const companero = this.getMascotaDelPersonaje(mascota);
        if (!companero)
            return false;
        const huecos = new Set(huecosDeMejorasDelCompanero(companero));
        const perdidas = this.caracteristicasPerdidasDelCompanero(mascota);
        const topes = this.topesCaracteristicasDelCompanero(mascota);
        const actuales = this.caracteristicasDelCompanero(mascota);
        const lista = asignaciones ?? [];
        const validas = lista.every((a) => {
            const tope = topes[a.caracteristica];
            actuales[a.caracteristica] += 1;
            return huecos.has(toInt(a.idPendiente)) && !perdidas[a.caracteristica] && (tope === undefined || actuales[a.caracteristica] <= tope);
        });
        if (!validas || new Set(lista.map((a) => toInt(a.idPendiente))).size !== lista.length)
            return false;
        lista.forEach((a) => aplicarMejoraAlCompanero(companero, toInt(a.idPendiente), a.caracteristica));
        return true;
    }

    /**
     * Juzga una lista entera (las clases o las dotes que puede tomar) sin repetir para cada una lo que es del personaje
     * (`unaVez`): dentro de `trabajo` la ficha no puede cambiar.
     */
    enUnaPasada<T>(trabajo: () => T): T {
        if (this.pasada)
            return trabajo();
        this.pasada = new Map();
        try {
            return trabajo();
        } finally {
            this.pasada = null;
        }
    }

    /** Lo que da `calcular`, una sola vez por `clave` dentro de `enUnaPasada`; fuera, cada vez. */
    private unaVez<T>(clave: string, calcular: () => T): T {
        if (!this.pasada)
            return calcular();
        if (!this.pasada.has(clave))
            this.pasada.set(clave, calcular());
        return this.pasada.get(clave) as T;
    }

    getDotesPendientes(): DotePendienteState[] {
        return this.dotesPendientes.map((item) => ({ ...item }));
    }

    getSiguienteDotePendiente(): DotePendienteState | null {
        const siguiente = this.dotesPendientes.find((pendiente) => pendiente.estado === 'pendiente') ?? null;
        return siguiente ? { ...siguiente } : null;
    }

    /** Los manuales que miran las candidatas de una dote: las de una mascota no cuentan, como en la API. */
    manualesDeLaDotePendiente(pendiente: DotePendienteState | null): ManualesDeLaCampana | null {
        return pendiente && esFuenteDeMascotaConDg(pendiente.fuente) ? null : this.manualesDeLaCampana;
    }

    obtenerCandidatosDotePendiente(idPendiente: number): DoteSelectorCandidato[] {
        const pendiente = this.dotesPendientes.find((item) => toNumber(item?.id) === toNumber(idPendiente));
        if (!pendiente || pendiente.estado !== 'pendiente')
            return [];

        const manuales = this.manualesDeLaDotePendiente(pendiente);
        const candidatos = this.enUnaPasada(() => (this.catalogoDotes ?? [])
            .filter((dote) => manuales?.ofrece(dote) !== false)
            .map((dote) => this.crearCandidatoDote(dote, pendiente))
            .filter((item) => !!item) as DoteSelectorCandidato[]);

        return candidatos.sort((a, b) =>
            compararTexto(a?.dote?.Nombre, b?.dote?.Nombre)
        );
    }

    omitirDotePendiente(idPendiente: number): boolean {
        const id = toNumber(idPendiente);
        const pendiente = this.dotesPendientes.find((item) => toNumber(item?.id) === id);
        if (!pendiente || pendiente.estado !== 'pendiente')
            return false;
        pendiente.estado = 'omitida';
        return true;
    }

    aplicarDotePendiente(idPendiente: number, seleccion: DoteSeleccionConfirmada): boolean {
        const pendiente = this.dotesPendientes.find((item) => toNumber(item?.id) === toNumber(idPendiente));
        if (!pendiente || pendiente.estado !== 'pendiente')
            return false;

        const idDote = toNumber(seleccion?.idDote);
        if (idDote <= 0)
            return false;
        const dote = this.doteDelCatalogo(idDote);
        if (!dote)
            return false;

        const idExtraSeleccion = Math.max(0, toNumber(seleccion?.idExtra));
        const extraSeleccion = `${seleccion?.extra ?? ''}`.trim();
        const armaNatural = seleccion?.extraArmaNatural === true && idExtraSeleccion > 0;
        const nivelEspacio = Number.isInteger(seleccion?.nivelEspacioConjuro) && toInt(seleccion?.nivelEspacioConjuro) >= 0
            ? toInt(seleccion?.nivelEspacioConjuro) : null;
        const candidato = this.crearCandidatoDote(dote, pendiente, idExtraSeleccion, extraSeleccion, armaNatural);
        if (!candidato || candidato.restringidaPorTipo || !candidato.repeticionValida)
            return false;
        if (candidato.evaluacion.estado !== 'eligible')
            return false;

        const requiereExtra = candidato.requiereExtra;
        const idExtra = requiereExtra ? idExtraSeleccion : 0;
        if (requiereExtra && idExtra <= 0)
            return false;
        if (requiereExtra && !candidato.extrasDisponibles.some((extra) => esLaOpcionDeExtra(extra, idExtra, armaNatural, nivelEspacio)))
            return false;
        // La que da un espacio de conjuro se elige con su nivel (Capacidad de conjuros mejorada; reglas épicas, tanda 4).
        if (dote.Espacio_conjuro_adicional === true && nivelEspacio === null)
            return false;

        const extraTexto = this.resolverExtraTextoDote(dote, idExtra, extraSeleccion, this.dotesDelSujetoDeLaPendiente(pendiente),
            armaNatural);
        if (requiereExtra && normalizarTexto(extraTexto).length < 1)
            return false;

        if (esFuenteDeMascotaConDg(pendiente.fuente))
            return this.aplicarDoteDelCompanero(pendiente, dote, idExtra, extraTexto, armaNatural);

        const origen = this.construirOrigenDoteDesdePendiente(pendiente);
        const contabaConLaMascota = this.soloLaCumpleConLaMascotaPorElegir(dote, pendiente, idExtraSeleccion, extraSeleccion);
        const agregado = this.agregarDoteAlPersonaje(dote, origen, idExtra, extraTexto, armaNatural,
            dote.Espacio_conjuro_adicional === true ? nivelEspacio : null);
        if (!agregado)
            return false;
        if (contabaConLaMascota)
            pendiente.contabaConLaMascota = { idDote, idExtra, extra: extraTexto, origen };
        this.apuntarEnNivel(pendiente.nivel, { tipo: 'dote', idElemento: idDote, idExtra, origen, hueco: huecoDeLaFuente(pendiente.fuente) });

        this.aplicarModificadoresDote(dote, origen, idExtra, extraTexto);
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();
        pendiente.estado = 'resuelta';
        this.refrescarSesionConjurosSiAbreNivel(idDote);
        return true;
    }

    /**
     * Si la dote abre un nivel de conjuro de alguna clase de la sesión de conjuros (`Niveles_con_requisito`), la sesión se
     * vuelve a calcular para ofrecer ya sus conjuros.
     */
    private refrescarSesionConjurosSiAbreNivel(idDote: number): void {
        const abre = (this.estadoFlujo.conjuros.entradas ?? []).some((entrada) => {
            const clase = this.claseDelCatalogo(entrada?.claseObjetivo?.id);
            return (clase?.Conjuros?.Niveles_con_requisito ?? []).some((fila) => toNumber(fila?.Dote?.Id) === idDote);
        });
        if (abre)
            this.refrescarSesionConjurosPorEspecialidad();
    }

    /** Las aptitudes de enemigo predilecto de esas (`Otorga_enemigo_predilecto`): las que dejan elegir y las de enemigo fijo. */
    contarSeleccionesEnemigoPredilectoPorEspeciales(especiales: ClaseEspecialNivel[]): number {
        const listaEspeciales = Array.isArray(especiales) ? especiales : [];
        return listaEspeciales.reduce((total, especialNivel) => {
            if (!this.esEspecialEnemigoPredilecto(especialNivel))
                return total;
            return total + 1;
        }, 0);
    }

    /** Las clases que le dan el familiar, su cupo y el nivel del amo (de los datos de sus clases). */
    getEstadoCuposFamiliar(): EstadoCuposFamiliar {
        return resolverEstadoCuposFamiliar(this.personajeCreacion, this.catalogoClases, this.dotesDelAmoParaSuMascota());
    }

    /**
     * Las clases que le dan el compañero animal, su cupo y su nivel efectivo de druida (de los datos de sus clases y con lo
     * que le suman sus dotes: Vínculo natural, sin pasar de su nivel de personaje).
     */
    getEstadoCuposCompanero(): EstadoCuposCompanero {
        return resolverEstadoCuposCompanero(this.personajeCreacion, this.catalogoClases, this.dotesDelAmoParaSuMascota());
    }

    /**
     * Las clases que le dan la montura, su cupo, su nivel efectivo y lo que dan a su tabla (tanda 8k): con sus dotes y su
     * nivel de personaje (el siervo infernal sigue su nivel de personaje), como la API.
     */
    getEstadoCuposMontura(): EstadoCuposMontura {
        const delAmo = this.dotesDelAmoParaSuMascota();
        return resolverEstadoCuposMontura(this.personajeCreacion, this.catalogoClases, this.personajeCreacion.Monturas,
            delAmo, toInt(delAmo.nivelPersonaje));
    }

    /** El estado de la mascota de ese tipo (`getEstadoCuposCompanero`, `getEstadoCuposFamiliar` o `getEstadoCuposMontura`). */
    getEstadoCuposDeLaMascota(tipo: TipoDeMascota): EstadoCuposCompanero | EstadoCuposFamiliar | EstadoCuposMontura {
        if (tipo === 'companero')
            return this.getEstadoCuposCompanero();
        return tipo === 'montura' ? this.getEstadoCuposMontura() : this.getEstadoCuposFamiliar();
    }

    /**
     * Los textos de la mascota de ese tipo con las fuentes que se la dan ahora (`textosDeLaMascota`): el nombre de la aptitud
     * de la montura («Siervo infernal») y la cita de la aptitud de cada una.
     */
    getTextosDeLaMascota(tipo: TipoDeMascota): TextosMascotaEnLaSesion {
        return textosDeLaMascota(tipo, this.getEstadoCuposDeLaMascota(tipo).fuentesMascota);
    }

    /** El tamaño del amo (el de su raza), el que mira una fila de la lista de la montura con `Tamano_amo`. */
    private idTamanoDelAmo(): number | null {
        const id = toInt(razaDelCuerpo(this.personajeCreacion)?.Tamano?.Id);
        return id > 0 ? id : null;
    }

    /** La fila de la lista con la que tiene esa montura (`resolverFilaMontura`, con su tamaño y las listas que cierra). */
    resolverFilaDeLaMontura(montura: MonturaDelPersonaje, estado: EstadoCuposMontura = this.getEstadoCuposMontura(),
        dotes: ReadonlySet<number> = this.idsDotesDelPersonaje()): FilaMascotaResuelta {
        const criaturas = this.catalogoMonturas.length > 0 ? this.catalogoMonturas : [montura];
        return resolverFilaMontura(montura, estado, dotes, {
            idTamanoAmo: this.idTamanoDelAmo(), cierran: listasQueCierran(criaturas, estado.aptitudesQueAbren),
        });
    }

    /** Las entradas del selector de la montura con ese catálogo y el homebrew. */
    entradasDelSelectorDeMontura(catalogo: MonturaDelPersonaje[], incluirHomebrew: boolean): EntradasSelectorMontura {
        return entradasDelSelectorMontura({
            monturas: catalogo, estado: this.getEstadoCuposMontura(), dotesPersonaje: this.idsDotesDelPersonaje(),
            idTamanoAmo: this.idTamanoDelAmo(), incluirHomebrew,
        });
    }

    /**
     * Le da al personaje la montura elegida (del catálogo, con su plantilla y sus filas): su nombre propio y, al ponerla al
     * día, lo que da su tabla al amo (el vínculo de empatía, compartir conjuros…).
     */
    registrarMonturaSeleccionada(criatura: MonturaDelPersonaje | null | undefined, nombre = ''): { registrado: boolean; razon: string; } {
        if (!criatura)
            return { registrado: false, razon: 'No se ha elegido ninguna montura.' };
        if (this.getEstadoCuposMontura().cuposDisponibles < 1)
            return { registrado: false, razon: 'Ninguna clase le da ahora una montura, o ya la tiene.' };
        const resuelta = this.resolverFilaDeLaMontura(criatura);
        if (!resuelta.fila)
            return { registrado: false, razon: resuelta.razones.join(' ') || 'No puede tener esa montura.' };
        const tipo = this.buscarTipoCriaturaPorId(toNumber(criatura?.Tipo?.Id));
        const montura: MonturaDelPersonaje = conLoQueEligeConSusDg({
            ...criatura,
            Monstruo_origen: { Id: toInt(criatura.Id), Nombre: `${criatura.Nombre ?? ''}`.trim() },
            Nombre: `${nombre ?? ''}`.trim() || `${criatura.Nombre ?? ''}`.trim(),
            Especiales: [],
        }, tipo?.Puntos_habilidad);
        delete montura.Guardada;
        this.rangosDeLaMonturaRepartidos = false;
        this.personajeCreacion.Monturas = [montura];
        this.ponerMonturaAlDia(montura, this.getEstadoCuposMontura(), this.idsDotesDelPersonaje());
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();
        return { registrado: true, razon: '' };
    }

    /**
     * La montura con su tabla a su nivel: activa (y lo que da al amo) si cumple su fila; si no, como está y, con
     * `desactivar`, inactiva y sin lo que daba al amo. Sin las tablas de la montura, como está.
     */
    private ponerMonturaAlDia(montura: MonturaDelPersonaje, estado: EstadoCuposMontura, dotes: ReadonlySet<number>, desactivar = false): void {
        if ((this.progresionMontura?.Tablas ?? []).length < 1)
            return;
        const resuelta = this.resolverFilaDeLaMontura(montura, estado, dotes);
        if (resuelta.fila) {
            delete montura.Inactiva;
            const { aptitudes, valores } = this.calculoDeLaMontura(montura, estado, resuelta.nivelTabla);
            // Lo que elige con sus DG adicionales (tanda 8l), con sus DG y su tipo para los prerrequisitos (bestia mágica).
            conLosValoresDeSuTabla(montura, valores, this.progresionMontura?.Tipo_prerrequisitos ?? null);
            const suyas = new Set(aptitudes.delAmo.map((a) => toInt(a.Especial?.Id)).filter((id) => id > 0));
            // Fuera las del vínculo que ya no le tocan (al perder un nivel), y dentro las de su nivel.
            const extra = normalizarTexto(EXTRA_ESPECIAL_MONTURA);
            this.personajeCreacion.Claseas = (this.personajeCreacion.Claseas ?? []).filter((e) =>
                normalizarTexto(e?.Extra ?? '') !== extra || suyas.has(toInt(e?.Id)));
            aptitudes.delAmo.forEach((a) => {
                if (a.Especial)
                    this.asegurarEspecialDelVinculo(a.Especial.Id, a.Especial.Nombre, EXTRA_ESPECIAL_MONTURA);
            });
            return;
        }
        if (!desactivar || !this.seJuzgaLaMascota(montura))
            return;
        montura.Inactiva = true;
        // Inactiva, la criatura tal cual: sin sus DG adicionales ni lo que eligió con ellos.
        conLosValoresDeSuTabla(montura, null, this.progresionMontura?.Tipo_prerrequisitos ?? null);
        this.quitarLoQueLeDaSuMascota('montura');
    }

    /**
     * La montura en la forma del alta (`montura`), o `undefined` sin ella: con su tabla a su nivel efectivo (sus valores y
     * sus aptitudes) o, inactiva, los de su monstruo; lo que eligió con sus DG, el de la ficha (`monturaParaGuardar`).
     */
    monturaParaGuardar(): PersonajeCreateMonturaDto | undefined {
        const montura = (this.personajeCreacion.Monturas ?? [])[0];
        if (!montura)
            return undefined;
        if ((this.progresionMontura?.Tablas ?? []).length < 1)
            return montura.Guardada ? JSON.parse(JSON.stringify(montura.Guardada)) : undefined;
        // Con el dado de sus DG adicionales de su progresión (d8) y las dotes del catálogo, para sus PG (tanda 8n).
        const conSuDado = this.conElDadoDeSusDgAdicionales(montura, this.progresionMontura);
        const doteDelCatalogo = (id: number) => this.doteDelCatalogo(id);
        if (montura.Inactiva)
            return monturaParaGuardar(conSuDado, null, doteDelCatalogo);
        const estado = this.getEstadoCuposMontura();
        const resuelta = this.resolverFilaDeLaMontura(montura, estado);
        if (!resuelta.fila)
            return montura.Guardada ? JSON.parse(JSON.stringify(montura.Guardada)) : monturaParaGuardar(conSuDado, null, doteDelCatalogo);
        const { valores, aptitudes } = this.calculoDeLaMontura(montura, estado, resuelta.nivelTabla);
        return monturaParaGuardar(conSuDado, { valores, especiales: aptitudes.especiales, dotes: aptitudes.dotes }, doteDelCatalogo);
    }

    /**
     * La mascota (el compañero o la montura) con el dado de los DG adicionales de su progresión (`Dado_dg_adicionales`: d8,
     * no el de su monstruo; tanda 8n), para sus PG; sin el dato, sin él (vale el de su monstruo).
     */
    private conElDadoDeSusDgAdicionales<T extends CompaneroMonstruoDetalle>(mascota: T,
        progresion: { Dado_dg_adicionales?: { Id: number; Nombre: string; } | null; } | null | undefined): T {
        const dado = progresion?.Dado_dg_adicionales ?? null;
        return { ...mascota, Dado_dg_adicionales: dado && toInt(dado.Id) > 0 ? { ...dado } : null };
    }

    /**
     * Lo que le da su tabla a la montura a `nivelTabla` (el nivel efectivo con el ajuste de su fila): sus valores
     * (`valoresDeLaMontura`, con la Inteligencia y los DG de su monstruo y su plantilla) y sus aptitudes y las del amo
     * (`aptitudesMonturaDelNivel`, sin las filas excluidas).
     */
    private calculoDeLaMontura(montura: MonturaDelPersonaje, estado: EstadoCuposMontura, nivelTabla: number)
        : { valores: ValoresMontura; aptitudes: ReturnType<typeof aptitudesMonturaDelNivel>; } {
        const valores = valoresDeLaMontura(this.progresionMontura, estado.niveles, nivelTabla, {
            inteligencia: (montura.Caracteristicas as any)?.Inteligencia ?? null, dados: dgDelMonstruoDeLaMascota(montura),
        }, toInt(montura.Plantilla?.Id));
        return { valores, aptitudes: aptitudesMonturaDelNivel(this.progresionMontura, valores.tabla, nivelTabla, estado.sinAptitudes) };
    }

    /**
     * Lo que mira de sus dotes el nivel efectivo de su mascota (`nivelConLasDotes`): las suyas del catálogo
     * (`Mascota_nivel_efectivo`) y su nivel de personaje (sus DG), como la API.
     */
    /**
     * Lo que miraban sus dotes del nivel efectivo de su mascota en el nivel `indice` de su orden: las apuntadas hasta ese
     * nivel en su registro y su nivel de personaje de entonces (el de ahora menos los niveles de después), como la API
     * (`reciclaje._nivel_al_elegir_la_dote`): *Vínculo natural* en el reciclaje del compañero (tanda 2B, (1)).
     */
    dotesDelAmoAlNivel(indice: number): DotesDelAmo {
        const orden = this.getOrdenNiveles();
        const ids = new Set(orden.slice(0, indice + 1)
            .flatMap((n) => (n.elecciones ?? []).filter((e) => e.tipo === 'dote').map((e) => toNumber(e.idElemento))));
        return {
            dotes: (this.catalogoDotes ?? []).filter((dote) => ids.has(toNumber(dote?.Id))),
            nivelPersonaje: Math.max(0, dgsTotales(this.getPartesNivelPersonaje()) - Math.max(0, orden.length - indice - 1)),
        };
    }

    private dotesDelAmoParaSuMascota(): DotesDelAmo {
        const ids = this.idsDotesDelPersonaje();
        return {
            dotes: (this.catalogoDotes ?? []).filter((dote) => ids.has(toNumber(dote?.Id))),
            nivelPersonaje: dgsTotales(this.getPartesNivelPersonaje()),
        };
    }

    /**
     * Al final de un nivel de la creación, las dotes se eligen antes que la mascota que ese nivel deja elegir (una dote
     * puede abrir filas de su lista: Compañero elevado, Familiar mejorado). Mientras tanto (`activo`), lo que la tabla de
     * esa mascota dará al amo cuenta ya para los prerrequisitos de las dotes: «Compartir fusión» pide compartir conjuros
     * con ella (dictamen del máster de Rol del 2026-12-02, «Tema 2»). La dote que solo la cumplía así se marca y, si al
     * final no elige la mascota, `devolverDotesQueContabanConLaMascota` la quita y devuelve su hueco.
     */
    contarConLasMascotasPorElegir(activo: boolean): void {
        this.contandoConLasMascotasPorElegir = activo;
    }

    /**
     * Las aptitudes que dará al amo la tabla de cada mascota que aún puede elegir (con cupo), a su nivel efectivo y sin las
     * filas que excluye una aptitud suya (`sinAptitudes`: el explorador gnomo no comparte conjuros); solo mientras
     * `contarConLasMascotasPorElegir`. El familiar, con la tabla por defecto: la de su pseudoplantilla aún no se sabe.
     */
    private especialesDeLasMascotasPorElegir(): Array<{ id: number; nombre: string; }> {
        if (!this.contandoConLasMascotasPorElegir)
            return [];
        const delAmo: AptitudesMascotaDelNivel['delAmo'] = [];
        const companero = this.getEstadoCuposCompanero();
        if (companero.cuposDisponibles > 0)
            delAmo.push(...aptitudesCompaneroDelNivel(this.progresionCompanero, companero.nivelEfectivo, {
                cumpleDote: () => true, monstruoTieneDote: () => false, sinAptitudes: new Set(companero.sinAptitudes),
            }).delAmo);
        const familiar = this.getEstadoCuposFamiliar();
        if (familiar.cuposDisponibles > 0)
            delAmo.push(...aptitudesFamiliarDelNivel(tablaDelFamiliar(this.progresionFamiliar, 0, familiar.nivelEfectivo),
                () => false, familiar.sinAptitudes).delAmo);
        return delAmo
            .map((especial) => ({ id: toInt(especial?.Id), nombre: `${especial?.Nombre ?? ''}`.trim() }))
            .filter((especial) => especial.id > 0);
    }

    /**
     * Si la dote de esa pendiente solo cumple sus prerrequisitos con lo que dará la mascota por elegir
     * (`contarConLasMascotasPorElegir`): sin contarlo, no los cumpliría.
     */
    private soloLaCumpleConLaMascotaPorElegir(dote: Dote, pendiente: DotePendienteState, idExtra: number, extra: string): boolean {
        if (!this.contandoConLasMascotasPorElegir || this.especialesDeLasMascotasPorElegir().length < 1)
            return false;
        this.contandoConLasMascotasPorElegir = false;
        try {
            return this.crearCandidatoDote(dote, pendiente, idExtra, extra)?.evaluacion.estado !== 'eligible';
        } finally {
            this.contandoConLasMascotasPorElegir = true;
        }
    }

    /**
     * Tras los selectores de la mascota: las dotes elegidas que solo cumplían sus prerrequisitos con la mascota por elegir
     * (`contarConLasMascotasPorElegir`) y que sin ella (no la eligió) no los cumplen se quitan, con lo que daban, y su
     * hueco vuelve a estar pendiente. Devuelve sus nombres.
     */
    devolverDotesQueContabanConLaMascota(): string[] {
        const devueltas: string[] = [];
        this.dotesPendientes
            .filter((pendiente) => pendiente.estado === 'resuelta' && !!pendiente.contabaConLaMascota)
            .forEach((pendiente) => {
                const elegida = pendiente.contabaConLaMascota!;
                delete pendiente.contabaConLaMascota;
                const dote = this.doteDelCatalogo(elegida.idDote);
                if (!dote)
                    return;
                const evaluacion = this.evaluarPrerrequisitosDote(dote, elegida.idExtra, elegida.extra, pendiente.alNivel ?? null, true);
                if (evaluacion.estado === 'eligible' || !this.quitarDoteDeLaFicha(elegida.idDote, elegida.idExtra, elegida.origen))
                    return;
                pendiente.estado = 'pendiente';
                devueltas.push(`${dote.Nombre ?? ''}`.trim());
            });
        return devueltas;
    }

    tieneCompaneroPendienteSinSelector(): boolean {
        return this.getEstadoCuposCompanero().cuposDisponibles > 0;
    }

    /** Las dotes del personaje, por id (las que abren una fila de la lista del compañero: Compañero elevado). */
    idsDotesDelPersonaje(): Set<number> {
        const ids = new Set<number>();
        (this.personajeCreacion.DotesContextuales ?? []).forEach((item) => ids.add(toNumber(item?.Dote?.Id)));
        (this.personajeCreacion.Dotes ?? []).forEach((item) => ids.add(toNumber((item as any)?.Id)));
        ids.delete(0);
        return ids;
    }

    /**
     * Le da al personaje el familiar elegido (un monstruo con su pseudoplantilla, de `construirCatalogoFamiliaresDesdeMonstruos`):
     * con la fila de su lista que le vale y las aptitudes de su tabla al nivel de su amo (`GET /familiares/progresion`), las
     * del amo al personaje (Alerta, como dote con origen «Familiar» y su nota). Lleva los valores de su monstruo: lo que le
     * da el nivel de su amo (armadura natural, Inteligencia, resistencia a conjuros, PG y ataque) se le suma al guardar.
     */
    registrarFamiliarSeleccionado(
        familiar: FamiliarMonstruoDetalle | null | undefined,
        nombrePersonalizado: string = ''
    ): RegistroFamiliarResultado {
        const fallo = (razon: string): RegistroFamiliarResultado => ({
            registrado: false, razon, dotesAgregadasIds: [], especialesAgregadosIds: [], nivel: 0,
        });
        const estado = this.getEstadoCuposFamiliar();
        if (estado.cuposDisponibles < 1)
            return fallo('No hay cupos disponibles de familiar');
        if (!familiar || toNumber(familiar?.Id_familiar) <= 0)
            return fallo('Familiar inválido');
        if ((this.progresionFamiliar?.Tablas ?? []).length < 1)
            return fallo('No se ha podido cargar la tabla del familiar. Vuelve a intentarlo en unos segundos.');
        const resuelta = resolverFilaFamiliar(familiar, estado, this.idsDotesDelPersonaje());
        if (!resuelta.fila)
            return fallo(resuelta.razones[0] ?? 'No puede tener este familiar.');

        const familiarGuardar = this.clonarFamiliarParaPersonaje(familiar, nombrePersonalizado);
        this.personajeCreacion.Familiares = [
            ...(this.personajeCreacion.Familiares ?? []),
            familiarGuardar,
        ];
        const { especialesAgregadosIds, dotesAgregadasIds } = this.ponerAptitudesFamiliar(familiarGuardar, resuelta.nivelTabla, estado.sinAptitudes);

        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();

        return {
            registrado: true,
            familiarAgregado: familiarGuardar,
            dotesAgregadasIds,
            especialesAgregadosIds,
            nivel: resuelta.nivelTabla,
        };
    }

    /**
     * Quita la mascota (`tipo`) y lo que el personaje lleva por ella (`quitarLoQueLeDaSuMascota`: las aptitudes de su
     * vínculo, con el extra «Familiar», «Compañero animal» o «Montura», y las dotes con su origen, como Alerta); del
     * compañero y de la montura, además, lo que se les había repartido por sus DG y sus dotes pendientes (`fuente` del mismo
     * tipo, también las ya elegidas: iban en la mascota quitada). Para elegir otra (cuando la API no acepta la que se mandó,
     * al reciclarla o al corregir la ficha).
     */
    quitarMascota(tipo: TipoDeMascota): void {
        if (esFuenteDeMascotaConDg(tipo))
            this.dotesPendientes = this.dotesPendientes.filter((p) => p.fuente !== tipo);
        if (tipo === 'companero') {
            this.personajeCreacion.Companeros = [];
            this.dgsCompaneroRepartidos = 0;
            this.rangosDelCompaneroRepartidos = false;
        } else if (tipo === 'montura') {
            this.personajeCreacion.Monturas = [];
            this.rangosDeLaMonturaRepartidos = false;
        } else {
            this.personajeCreacion.Familiares = [];
        }
        this.quitarLoQueLeDaSuMascota(tipo);
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();
    }

    /**
     * Lo que el personaje lleva por su mascota (`tipo`): las aptitudes de su vínculo (las del amo en la tabla de la mascota,
     * por su id, o con el extra de la mascota) y, del familiar, las dotes con su origen (Alerta). Lo quitan quitar la mascota
     * y dejarla inactiva (`ponerMascotasAlDia`). Una aptitud que también da la otra mascota, si la tiene activa, se queda.
     */
    private quitarLoQueLeDaSuMascota(tipo: TipoDeMascota): void {
        const pj = this.personajeCreacion;
        // Lo que también le dan las otras mascotas, si están activas, se queda.
        const otras: Array<[TipoDeMascota, { Inactiva?: boolean; } | undefined]> = [
            ['companero', (pj.Companeros ?? [])[0]], ['familiar', (pj.Familiares ?? [])[0]], ['montura', (pj.Monturas ?? [])[0]],
        ];
        const deLaOtra = new Set<number>(otras.filter(([t, m]) => t !== tipo && !!m && !m.Inactiva)
            .flatMap(([t]) => [...this.loQueDaLaMascotaAlAmo(t).especiales]));
        const suyas = this.loQueDaLaMascotaAlAmo(tipo).especiales;
        const extra = normalizarTexto(tipo === 'companero' ? EXTRA_ESPECIAL_COMPANERO : tipo === 'montura' ? EXTRA_ESPECIAL_MONTURA : EXTRA_ESPECIAL_FAMILIAR);
        pj.Claseas = (pj.Claseas ?? []).filter((especial) => {
            const id = toInt(especial?.Id);
            return !((suyas.has(id) && !deLaOtra.has(id)) || normalizarTexto(especial?.Extra ?? '') === extra);
        });
        if (tipo === 'familiar')
            this.dotesPendientes = this.dotesPendientes.filter((p) => !(p.fuente === 'familiar' && p.estado !== 'resuelta'));
        if (tipo === 'familiar')
            (pj.DotesContextuales ?? [])
                .filter((dote) => esOrigenDelFamiliar((dote?.Contexto as any)?.Origen))
                .forEach((dote) => this.quitarDoteDeLaFicha(toInt(dote.Dote?.Id), toInt(dote.Contexto?.Id_extra), `${(dote.Contexto as any)?.Origen ?? ''}`));
    }

    /**
     * Lo que da al amo la tabla de su mascota (`tipo`), a cualquier nivel (`Destinatario` `amo` o `ambos` de
     * `GET /companeros/progresion` o de las tablas de `GET /familiares/progresion`): los ids de las aptitudes y de las dotes.
     */
    private loQueDaLaMascotaAlAmo(tipo: TipoDeMascota): LoQueDanLasMascotasAlAmo {
        const aptitudes: MascotaAptitudNivel[] = tipo === 'companero'
            ? [...(this.progresionCompanero?.Aptitudes ?? [])]
            : tipo === 'montura' ? [...(this.progresionMontura?.Aptitudes ?? [])]
                : (this.progresionFamiliar?.Tablas ?? []).flatMap((tabla) => tabla?.Aptitudes ?? []);
        const delAmo = aptitudes.filter((a) => a?.Destinatario === 'amo' || a?.Destinatario === 'ambos');
        return {
            especiales: new Set(delAmo.map((a) => toInt(a?.Especial?.Id)).filter((id) => id > 0)),
            dotes: new Set(delAmo.map((a) => toInt(a?.Dote?.Id)).filter((id) => id > 0)),
        };
    }

    /**
     * Lo que dan al amo las tablas de sus mascotas (`loQueDaLaMascotaAlAmo` de las dos): lo que la ficha de una sesión pierde
     * si el motor se lo quita al poner al día la mascota (`sinLoQueYaNoDaLaMascota`, en `mascota-al-dia.ts`).
     */
    loQueDanLasMascotasAlAmo(): LoQueDanLasMascotasAlAmo {
        const companero = this.loQueDaLaMascotaAlAmo('companero');
        const familiar = this.loQueDaLaMascotaAlAmo('familiar');
        const montura = this.loQueDaLaMascotaAlAmo('montura');
        return {
            especiales: new Set([...companero.especiales, ...familiar.especiales, ...montura.especiales]),
            dotes: new Set([...companero.dotes, ...familiar.dotes, ...montura.dotes]),
        };
    }

    /**
     * Le da al personaje el compañero elegido (un monstruo con su plantilla, de `construirCatalogoCompanerosDesdeMonstruos`):
     * con la fila de su lista que le vale, la de la tabla de su nivel efectivo de druida más el ajuste de esa fila (DG
     * adicionales, armadura natural, Fuerza, Destreza y trucos) y las aptitudes de ese nivel, las del amo al personaje.
     */
    registrarCompaneroSeleccionado(
        companero: CompaneroMonstruoDetalle | null | undefined,
        nombrePersonalizado: string = ''
    ): RegistroCompaneroResultado {
        const fallo = (razon: string): RegistroCompaneroResultado => ({
            registrado: false,
            razon,
            dotesAgregadasIds: [],
            especialesAgregadosIds: [],
            bonosAplicados: bonosCompaneroDelNivel(null, 0),
            nivelTabla: 0,
        });
        const estado = this.getEstadoCuposCompanero();
        if (estado.cuposDisponibles < 1)
            return fallo('No hay cupos disponibles de compañero animal');
        if (!companero || toNumber(companero?.Id_companero) <= 0)
            return fallo('Compañero inválido');
        if ((this.progresionCompanero?.Bonos ?? []).length < 1)
            return fallo('No se ha podido cargar la tabla del compañero animal. Vuelve a intentarlo en unos segundos.');
        const resuelta = resolverFilaCompanero(companero, estado, this.idsDotesDelPersonaje());
        if (!resuelta.fila)
            return fallo(resuelta.razones[0] ?? 'No puede tener este compañero animal.');

        const bonos = bonosCompaneroDelNivel(this.progresionCompanero, resuelta.nivelTabla);
        const companeroGuardar = this.clonarCompaneroParaPersonaje(companero, nombrePersonalizado, bonos);
        this.personajeCreacion.Companeros = [
            ...(this.personajeCreacion.Companeros ?? []),
            companeroGuardar,
        ];
        const { especialesAgregadosIds, dotesAgregadasIds } = this.ponerAptitudesCompanero(companeroGuardar, resuelta.nivelTabla, estado.sinAptitudes);

        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();

        return {
            registrado: true,
            companeroAgregado: companeroGuardar,
            dotesAgregadasIds,
            especialesAgregadosIds,
            bonosAplicados: bonos,
            nivelTabla: resuelta.nivelTabla,
        };
    }

    getEnemigosPredilectos(): EnemigoPredilectoSeleccion[] {
        const lista = Array.isArray(this.personajeCreacion?.enemigosPredilectos)
            ? this.personajeCreacion.enemigosPredilectos
            : [];
        return lista.map((item) => ({
            id: toNumber(item?.id),
            nombre: `${item?.nombre ?? ''}`.trim(),
            bono: toNumber(item?.bono),
            veces: toNumber(item?.veces),
        }));
    }

    /**
     * Un incremento a ese enemigo (el nuevo, a su paso), con el paso de sus aptitudes (`pasos`; sin ellos, los de las tablas
     * de sus clases, `pasosDeEnemigosDelPersonaje`).
     */
    aplicarSeleccionEnemigoPredilecto(enemigo: EnemigoPredilectoDetalle | null | undefined, pasos?: ReadonlyMap<number, number>): boolean {
        const id = toNumber(enemigo?.Id);
        const nombre = `${enemigo?.Nombre ?? ''}`.trim();
        if (id <= 0 || nombre.length < 1)
            return false;

        const actuales = this.getEnemigosPredilectos();
        this.personajeCreacion.enemigosPredilectos = this.mergeEnemigoPredilectoSeleccion(
            actuales,
            { Id: id, Nombre: nombre },
            pasoDe(pasos ?? this.pasosDeEnemigosDelPersonaje(), id)
        );
        return true;
    }

    /**
     * Quita una elección de enemigo predilecto de ese enemigo (un incremento; sin más, el enemigo): la que pierde un nivel
     * de sustitución reciclado (el explorador elfo de 10.º). `false` si no lo tiene.
     */
    quitarSeleccionEnemigoPredilecto(idEnemigo: number): boolean {
        const actuales = this.getEnemigosPredilectos();
        const enemigo = actuales.find((e) => e.id === toInt(idEnemigo));
        if (!enemigo)
            return false;
        const paso = enemigo.veces > 0 && enemigo.bono > 0 ? Math.round(enemigo.bono / enemigo.veces) : pasoDe(this.pasosDeEnemigosDelPersonaje(), enemigo.id);
        enemigo.veces = Math.max(0, enemigo.veces - 1);
        enemigo.bono = paso * enemigo.veces;
        this.personajeCreacion.enemigosPredilectos = actuales.filter((e) => e.veces > 0);
        return true;
    }

    /**
     * Las filas de aptitudes de las tablas de sus clases hasta su nivel, con sus niveles de sustitución
     * (`obtenerDetalleNivelClase`), con su clase y el nivel de clase de cada una, en el orden de su desglose. La usan los
     * pasos de sus enemigos predilectos, los huecos de las dotes de sus aptitudes y las aptitudes que devuelve la raza.
     */
    private filasDeEspecialesDeSusClases(): Array<{ clase: Clase; nivel: number; fila: ClaseEspecialNivel; }> {
        return this.filasDeSusClases((detalle) => detalle.Especiales);
    }

    /** Las filas de dotes de las tablas de sus clases hasta su nivel, como `filasDeEspecialesDeSusClases` (tanda 9). */
    private filasDeDotesDeSusClases(): Array<{ clase: Clase; nivel: number; fila: ClaseDoteNivel; }> {
        return this.filasDeSusClases((detalle) => detalle.Dotes);
    }

    private filasDeSusClases<T>(deLaTabla: (detalle: ClaseNivelDetalle) => readonly T[] | null | undefined): Array<{ clase: Clase; nivel: number; fila: T; }> {
        const filas: Array<{ clase: Clase; nivel: number; fila: T; }> = [];
        (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => {
            const clase = this.obtenerClaseDeDesglose(entrada);
            for (let nivel = 1; clase && nivel <= toInt(entrada?.Nivel); nivel++) {
                const detalle = this.obtenerDetalleNivelClase(clase, nivel);
                (detalle ? deLaTabla(detalle) ?? [] : []).forEach((fila) => filas.push({ clase, nivel, fila }));
            }
        });
        return filas;
    }

    /**
     * Las dotes que le da la tabla de sus clases (con sus niveles de sustitución), por su id y su origen («Clase nivel N»,
     * sin el número de repetición): se ganan sin sus prerrequisitos y no se vuelven a juzgar (C3 del dictamen de las
     * aptitudes que dan una dote; la API, `dotes_aptitud_perdida.de_la_tabla`). Las que se eligen con una aptitud
     * (`Otorga_dote`) sí se juzgan.
     */
    private dotesDeLaTablaDeSusClases(): Set<string> {
        return new Set(this.filasDeDotesDeSusClases()
            .map(({ clase, nivel, fila }) => claveDeDoteDeLaTabla(fila?.Dote?.Id, origenDeNivelDeClase(clase.Nombre, nivel))));
    }

    /**
     * El paso de cada enemigo con sus aptitudes (`pasosDeEnemigos`: el mayor de las que lo listan; los demás, +2): +3 los
     * exploradores elfo, gnomo y kóbold contra los suyos.
     */
    pasosDeEnemigosDelPersonaje(extra: readonly ClaseEspecialNivel[] = []): Map<number, number> {
        // Las aptitudes de sus clases y las de `extra` (las del nivel que gana), con sus `Enemigos_predilectos`.
        return pasosDeEnemigos([...this.filasDeEspecialesDeSusClases().map(({ fila }) => fila), ...(extra ?? [])]
            .map((e) => e?.Especial ?? {}));
    }

    /** La lista con un incremento a ese enemigo (`conMasDos`; el nuevo, a su paso). */
    mergeEnemigoPredilectoSeleccion(
        actuales: EnemigoPredilectoSeleccion[],
        enemigo: EnemigoPredilectoDetalle,
        paso: number = PASO_DE_ENEMIGO
    ): EnemigoPredilectoSeleccion[] {
        const id = toNumber(enemigo?.Id);
        const nombre = `${enemigo?.Nombre ?? ''}`.trim();
        const lista = (Array.isArray(actuales) ? actuales : []).map((item) => ({
            id: toNumber(item?.id),
            nombre: `${item?.nombre ?? ''}`.trim(),
            bono: Math.max(0, toNumber(item?.bono)),
            veces: Math.max(0, toNumber(item?.veces)),
        }));
        return id <= 0 || nombre.length < 1 ? lista : conMasDos(lista, { id, nombre }, paso);
    }

    /**
     * Los enemigos fijos de las aptitudes de sus clases hasta su nivel (`Id_enemigo_predilecto_fijo`: los gigantes del
     * matagigantes gnomo): no cuentan como elegidos al ver si una aptitud que deja elegir es la primera.
     */
    private enemigosFijosDelPersonaje(): Set<number> {
        const fijos = new Set<number>();
        (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => (this.obtenerClaseDeDesglose(entrada)?.Desglose_niveles ?? [])
            .filter((nivel) => toInt(nivel?.Nivel) <= toInt(entrada?.Nivel))
            .forEach((nivel) => (nivel?.Especiales ?? []).forEach((e) => {
                const fijo = idEnemigoFijo(e);
                if (fijo > 0)
                    fijos.add(fijo);
            })));
        return fijos;
    }

    /** Los enemigos que eligió con las aptitudes que dejan elegir (sin los fijos): las que ya ha ganado. */
    eleccionesLibresDeEnemigo(): number {
        const fijos = this.enemigosFijosDelPersonaje();
        return this.getEnemigosPredilectos().filter((e) => e.veces > 0 && !fijos.has(e.id)).length;
    }

    /**
     * Los enemigos predilectos de las aptitudes de un nivel (*Manual del jugador*, pág. 39; `utils/enemigos-predilectos.ts`):
     * la de enemigo fijo, un incremento contra él sin elegir; cada una de las que dejan elegir, un enemigo nuevo (`elegir`
     * en modo `nuevo`, con los del catálogo que puede elegir: los de `Solo_con_aptitud`, solo si una de sus aptitudes los
     * lista) y, si no es la primera que gana, un incremento a uno de los que tiene (modo `mas2`). Cada incremento sube el
     * paso de ese enemigo con sus aptitudes (+2; +3 los de los exploradores elfo, gnomo y kóbold), y al terminar los bonos de
     * todos se ponen con su paso. `false` si se cierra sin elegir o lo elegido no vale.
     */
    async resolverEnemigosPredilectos(especiales: ClaseEspecialNivel[], catalogo: readonly EnemigoPredilectoDetalle[],
        elegir: (peticion: PeticionEnemigoPredilecto) => Promise<number | null>): Promise<boolean> {
        const marcadas = (especiales ?? []).filter((e) => this.esEspecialEnemigoPredilecto(e));
        const pasos = this.pasosDeEnemigosDelPersonaje(marcadas);
        const deLosPasos = Object.fromEntries(pasos);
        const puedeElegir = enemigosQuePuedeElegir(catalogo, pasos);
        const enCatalogo = (id: number) => puedeElegir.find((e) => toInt(e?.Id) === toInt(id)) ?? null;
        for (const fija of marcadas.filter((e) => idEnemigoFijo(e) > 0)) {
            const enemigo = (catalogo ?? []).find((e) => toInt(e?.Id) === idEnemigoFijo(fija));
            if (!enemigo || !this.aplicarSeleccionEnemigoPredilecto(enemigo, pasos))
                return false;
        }
        const libres = marcadas.filter((e) => idEnemigoFijo(e) < 1);
        for (let i = 1; i <= libres.length; i++) {
            const deTotal = libres.length > 1 ? ` (${i} de ${libres.length})` : '';
            const primera = this.eleccionesLibresDeEnemigo() < 1;
            const nuevo = enCatalogo(toInt(await elegir({ modo: 'nuevo', titulo: `Enemigo predilecto nuevo${deTotal}`, enemigos: [...puedeElegir], pasos: deLosPasos })));
            if (!nuevo || this.getEnemigosPredilectos().some((e) => e.id === toInt(nuevo.Id)) || !this.aplicarSeleccionEnemigoPredilecto(nuevo, pasos))
                return false;
            if (primera)
                continue;
            const tiene = this.getEnemigosPredilectos().map((e) => ({ Id: e.id, Nombre: e.nombre }));
            const titulo = tiene.every((e) => pasoDe(pasos, e.Id) === PASO_DE_ENEMIGO) ? '+2 a un enemigo predilecto' : 'Sube un enemigo predilecto';
            const id = toInt(await elegir({ modo: 'mas2', titulo: `${titulo}${deTotal}`, enemigos: tiene, pasos: deLosPasos }));
            const subido = tiene.find((e) => e.Id === id);
            if (!subido || !this.aplicarSeleccionEnemigoPredilecto(subido, pasos))
                return false;
        }
        this.personajeCreacion.enemigosPredilectos = conLosPasos(this.getEnemigosPredilectos(), pasos);
        return true;
    }

    /**
     * Con `listaDotes` (la lista cerrada de una aptitud, `doteQueDaLaAptitud`; tanda 8g), esa lista en lugar del tipo; con
     * la de las excluidas (tanda 9), el tipo y, de él, las que no están en ella.
     */
    private crearDotePendiente(
        fuente: DoteFuentePendiente,
        origen: string,
        tipoPermitido: string | null,
        nivelProgresion: number | null = null,
        listaDotes: EspecialDoteDeLista[] | null = null
    ): DotePendienteState {
        const tipoNormalizado = `${(listaDotes && !esListaDeExcluidas(listaDotes) ? null : tipoPermitido) ?? ''}`.trim();
        return {
            id: this.secuenciaDotePendiente++,
            fuente,
            origen: `${origen ?? ''}`.trim(),
            tipoPermitido: tipoNormalizado.length > 0 ? tipoNormalizado : null,
            estado: 'pendiente',
            nivelProgresion: fuente === 'nivel'
                ? Math.max(0, toInt(nivelProgresion)) || null
                : null,
            // Las de los DG raciales y las del familiar no son de un nivel de clase.
            nivel: fuente !== 'raza_dg' && fuente !== 'familiar' && this.nivelEnCurso ? { ...this.nivelEnCurso } : null,
            ...(listaDotes ? { listaDotes } : {}),
        };
    }

    private normalizarCatalogoExtras(
        catalogo: Array<{ Id: number; Nombre: string; Es_escudo?: boolean; Detalle?: string; }> | null | undefined
    ): Array<{ Id: number; Nombre: string; Es_escudo?: boolean; Detalle?: string; }> {
        const lista = Array.isArray(catalogo)
            ? catalogo
            : (catalogo && typeof catalogo === 'object' ? Object.values(catalogo as any) : []);
        const seen = new Set<string>();
        const normalizado = lista
            .map((item: any) => ({
                Id: toNumber(item?.Id ?? item?.id ?? item?.Id_habilidad ?? item?.IdHabilidad),
                Nombre: `${item?.Nombre ?? item?.nombre ?? ''}`.trim(),
                Es_escudo: toBoolean(item?.Es_escudo),
                ...(item?.Detalle ? { Detalle: `${item.Detalle}` } : {}),
            }))
            .filter((item) => item.Id > 0 || normalizarTexto(item.Nombre).length > 0)
            .filter((item) => {
                const clave = item.Id > 0
                    ? `id:${item.Id}`
                    : `nombre:${normalizarTexto(item.Nombre)}`;
                if (seen.has(clave))
                    return false;
                seen.add(clave);
                return true;
            });

        return normalizado.sort(porNombre);
    }

    private crearCandidatoDote(
        dote: Dote,
        pendiente: DotePendienteState,
        idExtraSeleccionado: number = 0,
        extraSeleccionado: string = '',
        armaNatural = false
    ): DoteSelectorCandidato | null {
        if (!dote || !pendiente)
            return null;

        const restringidaPorTipo = !this.cumpleRestriccionTipoDote(dote, pendiente.tipoPermitido);
        const requiereExtra = doteAdmiteExtra(dote);
        // La dote épica, solo en un hueco de un nivel épico o con la raza que se lo salta (reglas épicas, tanda 2); en el
        // de la dote adicional épica, solo las de la lista de su clase (tanda 3).
        const motivoEpica = this.motivoDoteEpicaEnElHueco(dote, pendiente) ?? this.motivoFueraDeLaListaEpica(dote, pendiente)
            // La de la raza por su nivel de lanzador, solo su dote (reglas épicas, tanda 4).
            ?? (pendiente.soloDote && toInt(pendiente.soloDote.Id) !== toInt(dote.Id)
                ? `En este hueco solo va ${pendiente.soloDote.Nombre} (${pendiente.soloDotePor || 'la que da su raza por su nivel de lanzador'}).` : null)
            // La que se elige en lugar de la de la tabla, si ha de pedirla.
            ?? (pendiente.quePida && !idsDeDotesPedidas(dote.Prerrequisitos).includes(toInt(pendiente.quePida.Id))
                ? `En este hueco solo va una dote que tenga ${pendiente.quePida.Nombre} entre sus prerrequisitos.` : null)
            // La de una aptitud con su lista cerrada, solo una de ellas (tanda 8g, dictamen B).
            ?? motivoFueraDeLaListaDeLaAptitud(pendiente.listaDotes, toInt(dote.Id), `${dote.Nombre ?? ''}`);
        if (motivoEpica)
            return {
                dote,
                restringidaPorTipo,
                requiereExtra,
                extrasDisponibles: [],
                repeticionValida: true,
                evaluacion: { estado: 'blocked_failed', razones: [motivoEpica], advertencias: [] },
            };
        const sujeto = this.dotesDelSujetoDeLaPendiente(pendiente);
        // Sin los extras que piden algo que no tiene (`Prerrequisitos_por_extra`, tanda 11); en el compañero, no se mira.
        const requisitos = (dote.Prerrequisitos_por_extra ?? []).length > 0 && !sujeto.companero
            ? this.unaVez('requisitosDeExtra', () => this.contextoDeRequisitosDeExtra()) : null;
        const extrasBase = this.soloConElArmaDeSuDeidad(dote, pendiente, this.resolverExtrasDisponiblesDote(dote, sujeto))
            .filter((extra) => motivoFueraDeLaListaDeLaAptitud(pendiente.listaDotes, toInt(dote.Id), '', toInt(extra.Id)) === null)
            .filter((extra) => !requisitos || motivosDelExtra(0, toInt(extra.Id), requisitosDelExtraDeDote(dote, toInt(extra.Id)), requisitos).length < 1);
        const extrasDisponibles = this.filtrarExtrasPorRepeticionDote(dote, extrasBase, sujeto);
        // Las del compañero se juzgan como criatura, con lo que tiene en el DG en que la gana.
        const contextoFijo = pendiente.contexto ?? (sujeto.companero
            ? contextoDeDotesDelCompanero(sujeto.companero, toInt(pendiente.dgCompanero), (id) => this.doteDelCatalogo(id))
            : null);

        if (requiereExtra && extrasDisponibles.length < 1) {
            return {
                dote,
                restringidaPorTipo,
                requiereExtra,
                extrasDisponibles: [],
                repeticionValida: false,
                evaluacion: {
                    estado: 'blocked_failed',
                    razones: [motivoSinExtrasDeCriatura(dote)],
                    advertencias: [],
                },
            };
        }

        const alNivel = pendiente.alNivel ?? null;
        // La copia del *Conjuro de familiar* (`fuente` «familiar»): el familiar gana el beneficio de la dote para el conjuro
        // que elige el amo (MNE, pág. 17); no la toma el amo, así que no pide los prerrequisitos de la dote (Int o Car 25,
        // MNE, pág. 54). Solo se juzga el conjuro (`Conjuro_elegido`, en sus extras). C1 de la revisión del máster de la 8k.
        const evaluar = (id: number, nombre: string, natural = false): DoteEvaluacionResultado => pendiente.fuente === 'familiar'
            ? { estado: 'eligible', razones: [], advertencias: [] }
            : this.evaluarPrerrequisitosDote(dote, id, nombre, alNivel, false, contextoFijo, natural);
        if (!requiereExtra) {
            const repeticionValida = this.validarRepeticionDote(dote, 0, '', sujeto);
            const evaluacion = evaluar(0, '');
            return {
                dote,
                restringidaPorTipo,
                requiereExtra,
                extrasDisponibles: [],
                repeticionValida,
                evaluacion,
            };
        }

        const idExtra = Math.max(0, toNumber(idExtraSeleccionado));
        const extraTexto = `${extraSeleccionado ?? ''}`.trim();
        if (idExtra > 0) {
            const extra = extrasDisponibles.find((item) => esLaOpcionDeExtra(item, idExtra, armaNatural));
            const extraNombre = `${extra?.Nombre ?? extraTexto}`.trim();
            const repeticionValida = this.validarRepeticionDote(dote, idExtra, extraNombre, sujeto, armaNatural);
            const evaluacion = evaluar(idExtra, extraNombre, armaNatural);
            return {
                dote,
                restringidaPorTipo,
                requiereExtra,
                extrasDisponibles,
                repeticionValida,
                evaluacion,
            };
        }

        let hayElegible = false;
        let hayUnknown = false;
        const razones: string[] = [];
        const advertencias: string[] = [];
        extrasDisponibles.forEach((extra) => {
            const id = toNumber(extra?.Id);
            const nombre = `${extra?.Nombre ?? ''}`.trim();
            const natural = extra?.Arma_natural === true;
            const repeticionValida = this.validarRepeticionDote(dote, id, nombre, sujeto, natural);
            const evaluacion = evaluar(id, nombre, natural);
            if (repeticionValida && evaluacion.estado === 'eligible')
                hayElegible = true;
            if (evaluacion.estado === 'blocked_unknown')
                hayUnknown = true;
            razones.push(...(evaluacion.razones ?? []));
            advertencias.push(...(evaluacion.advertencias ?? []));
        });

        return {
            dote,
            restringidaPorTipo,
            requiereExtra,
            extrasDisponibles,
            repeticionValida: hayElegible,
            evaluacion: hayElegible
                ? {
                    estado: 'eligible',
                    razones: [],
                    advertencias: Array.from(new Set(advertencias)),
                }
                : {
                    estado: hayUnknown ? 'blocked_unknown' : 'blocked_failed',
                    razones: Array.from(new Set(razones)),
                    advertencias: Array.from(new Set(advertencias)),
                },
        };
    }

    /**
     * En una pendiente `conArmaDeidad` (la dote adicional del templario pío; B18 (3)), una dote que se elige con un arma
     * solo ofrece la predilecta de su deidad (ni otra arma ni un arma natural); las demás, sus extras de siempre.
     */
    private soloConElArmaDeSuDeidad(dote: Dote, pendiente: DotePendienteState, extras: DoteExtraOpcion[]): DoteExtraOpcion[] {
        if (!pendiente?.conArmaDeidad || !toBoolean(dote?.Extras_soportados?.Extra_arma))
            return extras;
        const idArma = toInt(this.obtenerDeidadSeleccionada()?.Arma?.Id);
        return extras.filter((extra) => extra.Arma_natural !== true && idArma > 0 && toInt(extra.Id) === idArma);
    }

    /** Si la dote es del tipo que admite un hueco (`tipoPermitido`; sin él, cualquiera). La usa también el reciclaje de un rasgo. */
    cumpleRestriccionTipoDote(dote: Dote, tipoPermitido: string | null): boolean {
        const tipoNorm = normalizarTexto(`${tipoPermitido ?? ''}`);
        if (tipoNorm.length < 1)
            return true;
        const tipos = Array.isArray(dote?.Tipos) ? dote.Tipos : [];
        return tipos.some((tipo) => normalizarTexto(`${tipo?.Nombre ?? ''}`) === tipoNorm);
    }

    /**
     * Los ataques especiales del personaje: los de sus plantillas y los rasgos raciales con `Ataque_especial` (el aliento,
     * la explosión mental; B8 (5)), sin repetir el racial.
     */
    private ataquesEspecialesDelPersonaje(): Array<{ Id: number; Nombre: string; }> {
        const deLasPlantillas = (this.estadoFlujo.plantillas.seleccionadas ?? [])
            .flatMap((plantilla) => (plantilla?.Ataques_especiales ?? []).map((a) => a?.Racial));
        const deLaRaza = (this.personajeCreacion.Raciales ?? []).filter((racial) => racial?.Ataque_especial === true);
        return sinRepetidos(idNombres([...deLasPlantillas, ...deLaRaza]), (racial) => `${racial.Id}`);
    }

    /**
     * Lo que tiene la criatura que adquiere la dote, para sus extras de criatura (catalogos.md, «Los extras de las dotes de
     * monstruo»): el compañero, lo de su monstruo; el personaje, sus armas naturales (raza a su edad, aptitudes de clase y
     * plantillas), sus ataques especiales (`ataquesEspecialesDelPersonaje`) y sus sortílegas.
     */
    private criaturaParaExtras(sujeto: SujetoDeDotes): CriaturaParaExtras {
        const companero = sujeto.companero;
        if (companero)
            return {
                armasNaturales: tiposDeArmasNaturales({ Armas_naturales: companero.Armas_naturales ?? [] }),
                ataquesEspeciales: companero.Ataques_especiales ?? [],
                sortilegas: companero.Sortilegas ?? [],
            };
        return this.unaVez('criaturaParaExtras', () => this.personajeParaExtras());
    }

    private personajeParaExtras(): CriaturaParaExtras {
        const plantillas = this.estadoFlujo.plantillas.seleccionadas ?? [];
        const clasesLanzadoras = this.clasesLanzadorasDelPersonaje();
        const dominios = idNombres(this.personajeCreacion.Dominios);
        return {
            armasNaturales: tiposDeArmasNaturales(this.razaDelCuerpo, plantillas, this.armasNaturalesDeAptitudesYDotes()),
            ataquesEspeciales: this.ataquesEspecialesDelPersonaje(),
            sortilegas: this.personajeCreacion.Sortilegas ?? [],
            clasesLanzadoras,
            // Tanda 8g: los conjuros que lanza y sus dominios (Conjuro espontáneo, Acceso espontáneo a un dominio).
            conjuros: idNombres(this.personajeCreacion.Conjuros),
            dominios,
            // Tanda 8h: sus niveles en las listas de sus clases y dominios, para el `Conjuro_elegido` de la dote.
            nivelesDeConjuros: nivelesDeLosConjuros(this.personajeCreacion.Conjuros ?? [], clasesLanzadoras, dominios),
            // Y si cada uno es un poder y lo que cuesta (correcciones del máster a la 8h: C2 y E3).
            datosDeConjuros: datosDeLosConjuros(this.personajeCreacion.Conjuros ?? []),
            // Los que puede lanzar sin haberlos elegido (correcciones del máster a la 8i: E6).
            conjurosLanzables: () => this.conjurosQuePuedeLanzar(),
        };
    }

    /**
     * Los conjuros que puede lanzar sin haberlos elegido (E6 de las correcciones del máster a la 8i): los de una clase suya
     * que prepara de toda su lista (lanza conjuros arcanos o divinos sin conocidos ni libro: el clérigo, el druida, el
     * paladín, el explorador) que puede lanzar ya, con sus dominios. Tanda 8j: es lo mismo que «poder lanzar» de los
     * prerrequisitos (`resolverConjurosAccesiblesParaPrerrequisitosDote`), con sus filtros (los homebrew en una ficha
     * oficial, los de alineamiento opuesto, las escuelas prohibidas, los que piden una dote por su descriptor) y la clase
     * del lanzamiento racial. Del catálogo de conjuros.
     */
    private conjurosQuePuedeLanzar(): Conjuro[] {
        const ids = new Set(this.resolverConjurosAccesiblesParaPrerrequisitosDote(preparaDeTodaSuLista)
            .map((conjuro) => toInt(conjuro.id)).filter((id) => id > 0));
        return (this.catalogoConjuros ?? []).filter((conjuro) => ids.has(toInt(conjuro?.Id)));
    }

    /**
     * Las clases con las que lanza conjuros arcanos o divinos (las de su desglose y la de su lanzamiento racial: el
     * hechicero del dragón), con el nivel más alto de su tabla y si ya lo lanza (`nivelesConjuroLanzablesClase`, con la
     * característica): los extras y el prerrequisito `lanzar_nivel_maximo` de Capacidad de conjuros mejorada y
     * Conocimiento de conjuros (reglas épicas, tanda 4).
     */
    private clasesLanzadorasDelPersonaje(): ClaseLanzadoraParaExtras[] {
        const racial = this.lanzamientoRacialActual();
        const clases = [
            ...(this.personajeCreacion?.desgloseClases ?? []).map((entrada) => this.obtenerClaseDeDesglose(entrada)),
            racial?.clase ?? null,
        ].filter((clase): clase is Clase => !!clase && toInt(clase.Id) > 0 && (!!clase.Conjuros?.Arcanos || !!clase.Conjuros?.Divinos));
        return sinRepetidos(clases, (clase) => `${toInt(clase.Id)}`)
            .map((clase) => {
                const nombre = `${clase.Nombre ?? ''}`.trim();
                const nivelMaximo = nivelConjuroMaximoDeLaTabla(clase);
                const progresion = this.progresionLanzadoraDe(clase, racial);
                const nivelesQueLanza = this.nivelesConjuroLanzablesClase(clase, nombre, progresion);
                return {
                    Id: toInt(clase.Id),
                    Nombre: nombre,
                    arcana: !!clase.Conjuros?.Arcanos,
                    divina: !!clase.Conjuros?.Divinos,
                    nivelMaximo,
                    nivelMinimo: nivelConjuroMinimoDeLaTabla(clase),
                    lanzaSuNivelMaximo: nivelMaximo >= 0 && nivelesQueLanza.includes(nivelMaximo),
                    espontanea: !!clase.Conjuros?.Lanzamiento_espontaneo,
                    lanzaConjuros: nivelesQueLanza.length > 0,
                    nivelQueLanza: Math.max(-1, ...nivelesQueLanza),
                    nivelesQueLanza,
                    nivel: this.obtenerNivelActualClase(nombre),
                    conjurosDeDotes: this.conjurosDeSusDotes(clase),
                    puntuacion: puntuacionLanzamiento(this.personajeCreacion, clase),
                    espaciosElegidos: this.espaciosDeConjuroElegidos(toInt(clase.Id)),
                    // Las listas que su raza lanza además con ella (tanda 8l); vacía en las demás clases.
                    listas: this.listasLanzamientoRacial(clase),
                    // Con ella lanza lo que puede lanzar sin elegirlo, con su tipo (C1 de la revisión de la 8o).
                    preparaDeTodaSuLista: preparaDeTodaSuLista(clase),
                };
            })
            .filter((clase) => clase.nivelMaximo >= 0);
    }

    /**
     * El nivel de la tabla de la clase con el que lanza: su nivel de lanzador efectivo o, la del lanzamiento racial, con su
     * nivel por edad aunque aún no se hayan elegido sus conjuros; sin pasar de la última fila de su tabla (el hechicero 36
     * del dragón de fuerza lanza como el de 20).
     */
    private progresionLanzadoraDe(clase: Clase, racial: LanzamientoRacialCreacion | null = this.lanzamientoRacialActual()): number {
        return Math.min(this.obtenerNivelesClaseQueAumentanNivelLanzador(clase).length,
            racial && toInt(racial.clase?.Id) === toInt(clase.Id)
                ? this.nivelLanzadorDelLanzamientoRacial(racial) : this.getNivelLanzadorEfectivoClase(`${clase.Nombre ?? ''}`.trim()));
    }

    /** Los niveles de los espacios de conjuro que le dan en la clase sus dotes ya elegidas (Capacidad de conjuros mejorada). */
    private espaciosDeConjuroElegidos(idClase: number): number[] {
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter((item) => item?.Dote?.Espacio_conjuro_adicional === true && toInt(item?.Contexto?.Id_extra) === idClase)
            .map((item) => nivelEspacioConjuroDe(item))
            .filter((nivel): nivel is number => nivel !== null);
    }

    private resolverExtrasDisponiblesDote(dote: Dote, sujeto: SujetoDeDotes = this.dotesDelSujetoDeLaPendiente(null)): DoteExtraOpcion[] {
        // Una de sus clases lanzadoras y, en la que da un espacio de conjuro, su nivel (una opción por clase y nivel).
        if (familiaDeExtraDeCriatura(dote) === 'clase_lanzadora')
            return sujeto.companero ? []
                : extrasDeClaseLanzadora(dote, this.unaVez('clasesLanzadoras', () => this.clasesLanzadorasDelPersonaje()));
        // Lo que se elige es algo de la criatura (sus armas naturales, sus ataques especiales, sus sortílegas).
        if (familiaDeExtraDeCriatura(dote) !== null)
            return this.normalizarCatalogoExtras(extrasDeCriaturaDeLaDote(dote, this.criaturaParaExtras(sujeto)));
        // Los que lista la dote o, si no lista ninguno o es de todo el catálogo, los del catálogo (`opcionesDeExtraDeDote`,
        // la misma que el «Extra» de las dotes de una clase).
        const extras = opcionesDeExtraDeDote(dote, {
            armas: this.catalogoArmasDeSuRaza(),
            armaduras: this.catalogoArmadurasDotes,
            escuelas: this.catalogoEscuelasDotes,
            habilidades: (this.estadoFlujo.ventajas.catalogoHabilidades ?? [])
                .map((habilidad) => ({ Id: toNumber(habilidad?.Id_habilidad), Nombre: `${habilidad?.Nombre ?? ''}`.trim() }))
                .filter((item) => item.Id > 0 && item.Nombre.length > 0),
            chakras: this.catalogoChakras.map((c) => ({ Id: c.Id, Nombre: c.Nombre })),
            fusiones: this.catalogoFusiones.map((f) => ({ Id: f.Id, Nombre: f.Nombre })),
            ...(this.catalogoEnergias.length > 0 ? { energias: this.catalogoEnergias } : {}),
        });

        // Una dote de arma que admite también un arma natural (F24): sus armas naturales, aparte (su id es de otra tabla).
        const naturales: DoteExtraOpcion[] = this.normalizarCatalogoExtras(armasNaturalesDeLaDoteDeArma(dote, this.criaturaParaExtras(sujeto)))
            .map((arma) => ({ Id: arma.Id, Nombre: arma.Nombre, Arma_natural: true }));
        return [...this.normalizarCatalogoExtras(extras), ...naturales];
    }

    /**
     * Las dotes con las que se mira si una se repite: las del personaje o, en una del compañero animal (`fuente`
     * «companero»), las suyas (las de su monstruo, su tabla y las elegidas).
     */
    private dotesDelSujetoDeLaPendiente(pendiente: DotePendienteState | null | undefined): SujetoDeDotes {
        const companero = esFuenteDeMascotaConDg(pendiente?.fuente) ? this.getMascotaDelPersonaje(pendiente!.fuente as MascotaConDg) ?? null : null;
        if (companero)
            return { contextuales: [...(companero.Dotes_monstruo ?? []), ...(companero.Dotes ?? [])], legacy: [], companero };
        return { contextuales: this.personajeCreacion.DotesContextuales ?? [], legacy: this.personajeCreacion.Dotes ?? [], companero: null };
    }

    private filtrarExtrasPorRepeticionDote(dote: Dote, extras: DoteExtraOpcion[],
        sujeto: SujetoDeDotes = this.dotesDelSujetoDeLaPendiente(null)): DoteExtraOpcion[] {
        if (!toBoolean(dote?.Repetible_distinto_extra))
            return extras;

        const doteNorm = normalizarTexto(`${dote?.Nombre ?? ''}`);
        const idDote = toNumber(dote?.Id);
        // Por su id y su familia: el arma natural 3 y el arma 3 no son el mismo extra (F24).
        const usadosId = new Set<string>();
        const usadosNombre = new Set<string>();

        sujeto.contextuales
            .filter((item) => {
                const idActual = toNumber(item?.Dote?.Id);
                const nombreActual = normalizarTexto(item?.Dote?.Nombre ?? '');
                return (idDote > 0 && idActual === idDote) || (doteNorm.length > 0 && nombreActual === doteNorm);
            })
            .forEach((item) => {
                const idExtra = toNumber(item?.Contexto?.Id_extra);
                const natural = item?.Contexto?.Extra_arma_natural === true;
                if (idExtra > 0)
                    usadosId.add(claveDeExtra(idExtra, natural));
                // Ni con un arma equivalente a la que ya eligió: con la espada bastarda, la katana no (C3 de la 8g).
                this.armasEquivalentesDelExtra(dote, idExtra, natural).forEach((id) => usadosId.add(claveDeExtra(id, false)));
                const extra = normalizarTexto(item?.Contexto?.Extra ?? '');
                if (extra.length > 0)
                    usadosNombre.add(extra);
            });

        return extras.filter((extra) => {
            const id = toNumber(extra?.Id);
            const nombreNorm = normalizarTexto(extra?.Nombre ?? '');
            if (id > 0 && usadosId.has(claveDeExtra(id, extra?.Arma_natural === true)))
                return false;
            if (nombreNorm.length > 0 && usadosNombre.has(nombreNorm))
                return false;
            return true;
        });
    }

    /**
     * Las armas equivalentes al extra de una dote de arma (`Equivalentes`: la katana y la espada bastarda, el wakizashi y
     * la espada corta; tanda 8g): cuentan como la misma al repetir la dote (C3 de la revisión de la 8g). Ni con un arma
     * natural ni en una dote sin extra de arma. En la que da competencia con la elegida, también las de su grupo con una sola
     * competencia (con la pistola, las demás armas de fuego).
     */
    private armasEquivalentesDelExtra(dote: Dote, idExtra: number, armaNatural: boolean): number[] {
        if (armaNatural || idExtra <= 0 || !toBoolean(dote?.Extras_soportados?.Extra_arma))
            return [];
        const daCompetencia = (dote?.Competencias_otorgadas?.Armas ?? []).some((arma) => leerComodin(arma?.Arma_comodin) === 'elegir');
        return [
            ...idsEquivalentes(idExtra, this.catalogoArmasConTipo),
            ...(daCompetencia ? idsDeSuGrupo(idExtra, this.catalogoArmasConTipo) : []),
        ];
    }

    private validarRepeticionDote(dote: Dote, idExtra: number, extraTexto: string,
        sujeto: SujetoDeDotes = this.dotesDelSujetoDeLaPendiente(null), armaNatural = false): boolean {
        const idDote = toNumber(dote?.Id);
        const nombreNorm = normalizarTexto(`${dote?.Nombre ?? ''}`);
        const repetibleDistintoExtra = toBoolean(dote?.Repetible_distinto_extra) && doteAdmiteExtra(dote);
        const contextuales = sujeto.contextuales.filter((item) => {
            const id = toNumber(item?.Dote?.Id);
            const nombre = normalizarTexto(item?.Dote?.Nombre ?? '');
            return (idDote > 0 && id === idDote) || (nombreNorm.length > 0 && nombre === nombreNorm);
        });

        const legacy = sujeto.legacy.filter((item) =>
            normalizarTexto(item?.Nombre ?? '') === nombreNorm
        );
        const yaExiste = contextuales.length > 0 || legacy.length > 0;

        if (!yaExiste)
            return true;

        // Su tope de veces (Ocultarse, cinco; tanda 8d): con él ya alcanzado, no se ofrece más. Cada dote está en las dos
        // listas (`agregarDoteAlPersonaje`; la ficha guardada saca `Dotes` de las contextuales), así que cuentan las
        // contextuales y, de `Dotes`, solo las que no tienen contextual (como `legacySinContexto`).
        const maximo = toNumber(dote?.Repetible_maximo);
        const veces = contextuales.length > 0 ? contextuales.length : legacy.length;
        if (maximo >= 2 && veces >= maximo)
            return false;

        if (repetibleDistintoExtra) {
            const idExtraNorm = Math.max(0, toNumber(idExtra));
            const extraNorm = normalizarTexto(extraTexto ?? '');
            if (idExtraNorm <= 0 && extraNorm.length < 1)
                return false;

            const equivalentes = this.armasEquivalentesDelExtra(dote, idExtraNorm, armaNatural);
            const repetidaContextual = contextuales.some((item) => {
                const existenteIdExtra = toNumber(item?.Contexto?.Id_extra);
                const existenteExtraNorm = normalizarTexto(item?.Contexto?.Extra ?? '');
                if (item?.Contexto?.Extra_arma_natural !== true && equivalentes.includes(existenteIdExtra))
                    return true;
                if (idExtraNorm > 0 && existenteIdExtra > 0)
                    return existenteIdExtra === idExtraNorm && (item?.Contexto?.Extra_arma_natural === true) === armaNatural;
                if (extraNorm.length > 0 && existenteExtraNorm.length > 0)
                    return existenteExtraNorm === extraNorm;
                return existenteIdExtra === idExtraNorm;
            });
            const repetidaLegacy = legacy.some((item) =>
                normalizarTexto(item?.Extra ?? '') === extraNorm
            );
            return !repetidaContextual && !repetidaLegacy;
        }

        // `Repetible_comb`: se repite con una combinación nueva que no es un extra del catálogo (Maestría en conjuros,
        // MJ cap. 5: otros conjuros cada vez).
        if (toBoolean(dote?.Repetible) || toBoolean(dote?.Repetible_comb))
            return true;

        return false;
    }

    /**
     * Sus aptitudes (y `mas`) para los prerrequisitos, `{ id, nombre, idExtra, extra }`, sin las de nombre vacío y con las
     * que cumplen como otras (`conLasQueCumplenComo`). Con `sinLasPerdidas`, sin las que perdió por una ex clase
     * (`Perdida_por`; tanda 8g, dictamen A). La usan las clases, las dotes y los requisitos de un extra.
     */
    private aptitudesParaPrerrequisitos(opciones: { sinLasPerdidas: boolean; mas?: AptitudParaPrerrequisitos[]; }): AptitudParaPrerrequisitos[] {
        return conLasQueCumplenComo([
            ...(this.personajeCreacion?.Claseas ?? [])
                .filter((item) => !(opciones.sinLasPerdidas && aptitudPerdidaPorExClase(item)))
                .map((item) => ({
                    id: toInt((item as any)?.Id) > 0 ? toInt((item as any)?.Id) : null,
                    nombre: `${item?.Nombre ?? ''}`.trim(),
                    idExtra: toInt((item as any)?.Id_extra) > 0 ? toInt((item as any)?.Id_extra) : null,
                    extra: `${(item as any)?.Extra ?? ''}`.trim(),
                })),
            ...(opciones.mas ?? []),
        ].filter((item) => item.nombre.length > 0), this.catalogoClases);
    }

    /** Sus clases con su nivel (`clasesDelDesglose`): para `nivel_de_clase` de las dotes y las plantillas. */
    private nivelesDeClaseParaPrerrequisitos(): ClaseConNivel[] {
        return this.clasesDelDesglose()
            .map(({ id, nombre, nivel }) => ({ id: id > 0 ? id : null, nombre, nivel }))
            .filter((item) => item.nombre.length > 0);
    }

    /**
     * Los prerrequisitos de una dote con lo que tiene el personaje; con `alNivel` (un índice de `Orden_niveles`), con lo
     * que tenía al tomar ese nivel (`contextoAlNivel`: la corrección de la ficha, MJ pág. 87).
     */
    private evaluarPrerrequisitosDote(dote: Dote, idExtra: number, extraTexto: string, alNivel: number | null = null,
        yaLaTiene = false, contextoFijo: DoteEvaluacionContexto | null = null, armaNatural = false): DoteEvaluacionResultado {
        // Con un contexto ya hecho (el del compañero animal, `contextoDeDotesDelCompanero`), se juzga con él.
        if (contextoFijo)
            return this.resultadoDeLaEvaluacionDote(dote, contextoFijo, idExtra, extraTexto, armaNatural);
        const idJuzgada = yaLaTiene ? toInt(dote.Id) : 0;
        // Lo que cuenta mientras se busca una cadena de dotes también lo cambia.
        const clave = ['dote', yaLaTiene, idJuzgada, alNivel, this.contarLasAptitudesPerdidas, ...(this.dotesQueNoCuentan ?? [])].join('|');
        const contexto = this.unaVez(clave, () => {
            const actual = this.contextoDeDotesActual(yaLaTiene, idJuzgada);
            return alNivel === null ? actual : this.contextoAlNivel(actual, alNivel);
        });
        return this.resultadoDeLaEvaluacionDote(dote, contexto, idExtra, extraTexto, armaNatural);
    }

    /** El contexto de los prerrequisitos de las dotes con lo que tiene ahora el personaje (`evaluarPrerrequisitosDote`). */
    private contextoDeDotesActual(yaLaTiene = false, idDoteJuzgada = 0): DoteEvaluacionContexto {
        const identidad = this.identidadPrerrequisitosActual(idDoteJuzgada);
        const psionicos = new Set(this.catalogoSubtipos.filter((s) => s.Por_ser_psionico).map((s) => toInt(s.Id)));

        const nivelesClase = this.nivelesDeClaseParaPrerrequisitos();

        // Una dote suspendida (la elevada tras una caída, `Contexto.Suspendida`) o perdida por una ex clase (`Perdida_por`; C1 de
        // la revisión de la tanda 9) no se puede usar: no cuenta como prerrequisito.
        // Tampoco la que no cumple los suyos mientras se busca su cadena (`dotesQueNoCuentan`; tanda 8h, E9) ni, para una dote
        // nueva, la marcada sin sus prerrequisitos que sigue sin cumplirlos, con su cadena (C1 de la revisión de la 8h).
        const noCuentan = this.dotesQueNoCuentan;
        const marcadas = yaLaTiene ? null : this.marcadasQueSiguenSinCumplir();
        const dotes = (this.personajeCreacion.DotesContextuales ?? [])
            .filter((item) => !esDoteSinUso(item))
            .filter((item) => {
                const clave = claveDeLaDoteContextual(item);
                return !noCuentan?.has(clave) && !marcadas?.has(clave);
            })
            .map((item) => ({
                id: toNumber(item?.Dote?.Id) > 0 ? toNumber(item?.Dote?.Id) : null,
                nombre: `${item?.Dote?.Nombre ?? ''}`.trim(),
                idExtra: toNumber(item?.Contexto?.Id_extra),
                extra: `${item?.Contexto?.Extra ?? ''}`.trim(),
                ...(item?.Contexto?.Extra_arma_natural === true ? { armaNatural: true } : {}),
            }))
            .filter((item) => item.nombre.length > 0);
        const legacySinContexto = (this.personajeCreacion.Dotes ?? [])
            .filter((item) => {
                const nombre = normalizarTexto(item?.Nombre ?? '');
                return !dotes.some((ctxDote) => normalizarTexto(ctxDote.nombre) === nombre);
            })
            .map((item) => ({
                id: null,
                nombre: `${item?.Nombre ?? ''}`.trim(),
                idExtra: 0,
                extra: `${item?.Extra ?? ''}`.trim(),
            }))
            .filter((item) => item.nombre.length > 0);

        // Con las aptitudes cuyos prerrequisitos cumplen las suyas sin sumarse (`Cumple_como`; H3 de la revisión de la 8e).
        // Sin las que perdió por una ex clase (`Perdida_por`; tanda 8g, dictamen A): no cuentan como prerrequisito.
        const claseas = this.aptitudesParaPrerrequisitos({
            sinLasPerdidas: !this.contarLasAptitudesPerdidas,
            // Lo que dará al amo la mascota que aún va a elegir en este nivel (`contarConLasMascotasPorElegir`).
            mas: this.especialesDeLasMascotasPorElegir().map((item) => ({ ...item, idExtra: null, extra: '' })),
        });

        const idiomas = (this.personajeCreacion.Idiomas ?? [])
            .map((idioma) => ({
                id: this.resolverIdIdiomaPorNombre(`${idioma?.Nombre ?? ''}`),
                nombre: `${idioma?.Nombre ?? ''}`.trim(),
            }))
            .filter((item) => item.nombre.length > 0);

        const dominios = (this.personajeCreacion.Dominios ?? [])
            .map((item) => {
                const nombre = `${item?.Nombre ?? ''}`.trim();
                if (nombre.length < 1)
                    return null;
                return {
                    id: this.resolverIdDominioPorNombre(nombre),
                    nombre,
                };
            })
            .filter((item): item is { id: number | null; nombre: string; } => !!item);

        const habilidades = this.habilidadesParaPrerrequisitos();

        const conjuros = (this.personajeCreacion.Conjuros ?? [])
            .map((conjuro) => ({
                id: toNumber(conjuro?.Id) > 0 ? toNumber(conjuro?.Id) : null,
                nombre: `${conjuro?.Nombre ?? ''}`.trim(),
                idEscuela: toNumber(conjuro?.Escuela?.Id) > 0 ? toNumber(conjuro?.Escuela?.Id) : null,
                escuela: `${conjuro?.Escuela?.Nombre ?? ''}`.trim(),
            }))
            .filter((item) => item.nombre.length > 0);
        const conjurosAccesibles = this.resolverConjurosAccesiblesParaPrerrequisitosDote();

        const compartido = this.contextoCompartidoDePrerrequisitos(identidad, habilidades, yaLaTiene);
        const nombreEscuelaEspecialista = `${this.personajeCreacion?.Escuela_especialista?.Nombre ?? ''}`.trim();
        // El nivel de personaje de `nivel` y `nivel_max` (Liderazgo): niveles de clase más DG raciales y de plantilla, sin
        // el ajuste de nivel (decisión del propietario del 2026-10-26, GDM págs. 106-107 y MM pág. 290).
        const nivelTotal = this.getNivelSinLinea();
        const estadoCuposFamiliar = this.getEstadoCuposFamiliar();

        const contexto: DoteEvaluacionContexto = {
            ...compartido,
            deidad: this.deidadParaPrerrequisitos(),
            esPsionico: identidad.subtipos.some((s) => psionicos.has(toInt(s.id))),
            caracteristicas: this.caracteristicasActuales(),
            ataqueBase: this.ataqueBaseParaPrerrequisitos(),
            nivelesClase,
            dotes: this.conArmasEquivalentesEnLasDotes(dotesConCuentaComo([...dotes, ...legacySinContexto], (id) => this.doteDelCatalogo(id))),
            claseas,
            raciales: clavesDeEntidades(this.personajeCreacion.Raciales),
            esLicantropo: (this.estadoFlujo.plantillas.seleccionadas ?? []).some(esPlantillaLicantropa),
            genero: `${this.personajeCreacion.Genero ?? ''}`.trim(),
            dominios,
            idiomas,
            conjuros,
            conjurosAccesibles,
            competenciasArmas: this.resolverCompetenciasArmasActuales(),
            competenciasArmaduras: this.resolverCompetenciasArmadurasActuales(),
            competenciasGrupoArmas: this.resolverCompetenciasGrupoArmasActuales(),
            competenciasGrupoArmaduras: this.resolverCompetenciasGrupoArmadurasActuales(),
            nivelesConjuroMaximos: {
                arcano: this.resolverNivelConjuroMaximoPorTipo('arcano'),
                divino: this.resolverNivelConjuroMaximoPorTipo('divino'),
            },
            escuelaEspecialista: {
                id: this.resolverIdEscuelaPorNombre(nombreEscuelaEspecialista),
                nombre: nombreEscuelaEspecialista,
                nivelArcano: compartido.lanzador.arcano,
            },
            dgTotal: this.resolverDgTotalActual(),
            nivelTotal,
            tipoCriaturaId: toNumber(this.personajeCreacion?.Tipo_criatura?.Id) > 0
                ? toNumber(this.personajeCreacion?.Tipo_criatura?.Id)
                : null,
            tipoCriaturaNombre: `${this.personajeCreacion?.Tipo_criatura?.Nombre ?? ''}`.trim(),
            gradosSumados: this.gradosSumadosDelPersonaje(),
            // Con el bonificador épico de salvación (R8 de las reglas épicas): un prerrequisito de salvación base mínima lo cuenta.
            salvacionesBase: this.salvacionesBaseConEpicas(),
            alineamiento: `${this.personajeCreacion.Alineamiento ?? ''}`.trim(),
            // Como el compañero (`contextoCompartidoDePrerrequisitos`).
            puedeSeleccionarFamiliar: yaLaTiene || estadoCuposFamiliar.cuposDisponibles > 0,
            // Las de su raza (resuelta a su edad), sus aptitudes de clase (el golpetazo y las garras de una clase de
            // monstruo) y sus plantillas, en la forma en que más tiene (el licántropo: la animal o la híbrida).
            armasNaturales: contarArmasNaturales(this.razaDelCuerpo, this.estadoFlujo.plantillas.seleccionadas ?? [],
                this.armasNaturalesDeAptitudesYDotes()),
            incarnum: incarnumParaPrerrequisitos(this.getIncarnumBorrador()),
            reservaPsionica: this.resolverReservaPsionicaActual(idDoteJuzgada),
            nivelPoderPsionicoMaximo: this.resolverNivelPoderPsionicoMaximo(),
            manifiestaSuNivelMaximo: this.manifiestaPoderesDeSuNivelMaximo(),
            // Las dotes de monstruo: su vuelo y su armadura natural (los de su raza a su edad, sus plantillas y subtipos, que
            // la creación ya pone en la ficha), sus aptitudes sortílegas y sus ataques especiales (los de sus plantillas y los
            // de su raza). Un personaje no sabe trucos. Sus manos, las de su raza (N3).
            velocidadVuelo: toNumber(this.personajeCreacion.Volar),
            armaduraNatural: toNumber(this.personajeCreacion.Armadura_natural) + armaduraNaturalDeRaciales(this.personajeCreacion.Raciales, this.personajeCreacion.Sin_armadura_natural)
                + caDeDotes(bonificadoresDeDotes(this.dotesEnUso(idDoteJuzgada).map((dote) => ({ nombre: dote.Nombre, modificadores: dote.Modificadores }))),
                    this.personajeCreacion.Sin_armadura_natural).armaduraNatural,
            nivelLanzadorSortilegas: nivelLanzadorMaximoDeSortilegas(this.personajeCreacion.Sortilegas),
            velocidadNado: toNumber(this.personajeCreacion.Nadar),
            ataquesEspeciales: this.ataquesEspecialesDelPersonaje().length,
            manos: this.razaDelCuerpo?.Manos ?? 2,
            trucosConocidos: 0,
            // Las dotes excluyentes (`exclusiva`): las que cuentan y el catálogo para seguir la cadena de sus prerrequisitos.
            // Al volver a juzgar una dote que ya tiene, ninguna: la API no rechaza una pareja que ya tenía guardada.
            dotesParaExclusiva: yaLaTiene ? [] : this.dotesParaExclusiva(),
            doteDelCatalogo: (id) => this.doteDelCatalogo(id),
        };
        return contexto;
    }

    /** Las cifras y los rasgos sueltos de la ficha que miran los prerrequisitos `ficha` de las dotes (`compararConLaFicha`). */
    private rasgosDeFichaParaPrerrequisitos(identidad: IdentidadPrerrequisitos): RasgosDeLaFicha {
        const pj = this.personajeCreacion;
        const raza = this.razaDelCuerpo;
        const plantillas = this.estadoFlujo.plantillas.seleccionadas ?? [];
        const deidad = this.deidadParaPrerrequisitos();
        const detalleDeidad = this.obtenerDeidadSeleccionada();
        return {
            idManiobrabilidad: toNumber(pj.Volar) > 0 ? idManiobrabilidadDelPersonaje(pj) : 0,
            idiomas: (pj.Idiomas ?? []).length,
            sinCaracteristicas: this.sinPuntuacionDeConstitucion() ? [CARACTERISTICAS.indexOf('Constitucion') + 1] : [],
            tiposCriatura: identidad.tiposCriatura.map((t) => toInt(t.id)),
            subtipos: identidad.subtipos.map((s) => toInt(s.id)),
            armasNaturales: (id) => contarArmasNaturalesDelTipo(id, raza, plantillas, this.armasNaturalesDeAptitudesYDotes()),
            alcance: pj.Alcance ?? undefined,
            alineamiento: getVectorDesdeNombreBasico(`${pj.Alineamiento ?? ''}`),
            deidad: deidad && {
                alineamiento: vectorAlineamientoDeidad(detalleDeidad),
                idBasico: toInt(detalleDeidad?.Alineamiento?.Id_basico) || getAlineamientoBasicoIdPorNombre(`${detalleDeidad?.Alineamiento?.Nombre ?? ''}`),
                competenteConSuArma: toInt(deidad.idArma) > 0 && this.resolverCompetenciasArmasActuales().some((arma) => toInt(arma.id) === toInt(deidad.idArma)),
            },
            reduccionDanoNatural: [raza, ...(pj.Raciales ?? []), ...plantillas].some((fuente) => this.esTextoReglaValido(`${fuente?.Reduccion_dano ?? ''}`)),
            resistenciaEnergiaNatural: [raza, ...plantillas].some(tieneResistenciasComoDato) || resistenciasDeLosRaciales(pj.Raciales).length > 0,
            energiasQueResiste: (pj.ResistenciasEnergia ?? [])
                .filter((r) => r.inmune || r.origenes.some((o) => !o.equipo && o.valor > 0)).map((r) => toInt(r.idTipo)),
            resistenciaConjuros: (this.resistenciaConjurosActual() ?? []).some((rc) => rc.total > 0),
        };
    }

    /** Si no tiene puntuación de Constitución: la quita su tipo o la perdió. */
    private sinPuntuacionDeConstitucion(): boolean {
        const pj = this.personajeCreacion;
        return this.tipoQuitaLaConstitucion(pj.Tipo_criatura, pj.Subtipos ?? []) || toBoolean(pj.Constitucion_perdida);
    }

    /**
     * El contexto de los prerrequisitos de las dotes con un cambio de la ficha que no pasa por el motor (el intercambio de
     * niveles, `fichaConElCambio`): lo de ahora sin las dotes y aptitudes que se van y con las que entran, con los niveles
     * de clase, el ataque base y los niveles de después; con `alNivel` (un índice de esos niveles), con lo que tenía en ese
     * nivel (MJ pág. 87). Con él se juzga una dote pendiente (`registrarDotePendienteDeAptitud` con `contexto`); el motor
     * se queda como estaba.
     */
    contextoDeDotesConElCambio(cambio: CambioDeLaFichaParaLasDotes, alNivel: number | null): DoteEvaluacionContexto {
        const pj = this.personajeCreacion;
        const antes = {
            Ataque_base: pj.Ataque_base, desgloseClases: pj.desgloseClases, DotesContextuales: pj.DotesContextuales,
            Claseas: pj.Claseas, Orden_niveles: pj.Orden_niveles,
        };
        const pasada = this.pasada;
        this.pasada = null;
        try {
            pj.Ataque_base = cambio.ataqueBase;
            const desglose = [...(pj.desgloseClases ?? [])].map((c) => ({ ...c }));
            cambio.clases.forEach((c) => {
                const entrada = desglose.find((d) => toInt(d?.Id) === toInt(c.id));
                if (entrada)
                    entrada.Nivel = c.nivel;
                else
                    desglose.push({ Id: c.id, Nombre: c.nombre, Nivel: c.nivel } as any);
            });
            pj.desgloseClases = desglose.filter((d) => toInt(d?.Nivel) > 0);
            const dotes = [...(pj.DotesContextuales ?? [])];
            cambio.quitaDotes.forEach((id) => {
                const i = dotes.findIndex((d) => toInt(d?.Dote?.Id) === toInt(id));
                if (i >= 0)
                    dotes.splice(i, 1);
            });
            cambio.poneDotes.forEach((d) => dotes.push({
                Dote: this.doteDelCatalogo(d.id) ?? { Id: d.id, Nombre: d.nombre },
                Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: d.idExtra, Extra: '', Origen: d.origen },
            } as any));
            pj.DotesContextuales = dotes;
            pj.Claseas = [
                ...(pj.Claseas ?? []).filter((e) => !cambio.quitaEspeciales.includes(toInt((e as any)?.Id))),
                ...cambio.poneEspeciales.map((e) => ({ Id: e.id, Nombre: e.nombre, Id_extra: e.idExtra, Extra: '' } as any)),
            ];
            pj.Orden_niveles = ordenDeNivelesDeLaEntrada(cambio.niveles);
            const contexto = this.contextoDeDotesActual();
            return alNivel === null ? contexto : this.contextoAlNivel(contexto, alNivel);
        } finally {
            this.pasada = pasada;
            Object.assign(pj, antes);
        }
    }

    private resultadoDeLaEvaluacionDote(dote: Dote, contexto: DoteEvaluacionContexto, idExtra: number, extraTexto: string,
        armaNatural = false): DoteEvaluacionResultado {
        const evaluacion = evaluarElegibilidadDote({
            dote,
            contexto,
            idExtraSeleccionado: Math.max(0, toNumber(idExtra)),
            extraSeleccionado: `${extraTexto ?? ''}`.trim(),
            extraArmaNatural: armaNatural,
        });

        return {
            estado: evaluacion.estado,
            razones: [...(evaluacion.razones ?? [])],
            advertencias: [...(evaluacion.advertencias ?? [])],
        };
    }

    /**
     * Lo que puede lanzar: de cada clase lanzadora suya (las de su desglose y, tanda 8j, la de su lanzamiento racial, a su
     * nivel de lanzador racial) que cumpla `deLaClase`, sus conjuros elegibles al nivel que ya lanza, con los filtros de
     * `obtenerConjurosElegiblesParaClase`.
     */
    private resolverConjurosAccesiblesParaPrerrequisitosDote(
        deLaClase: (clase: Clase) => boolean = () => true,
    ): ConjuroConTipos[] {
        const resultado = new Map<string, ConjuroConTipos>();
        const racial = this.lanzamientoRacialActual();
        const delDesglose = (this.personajeCreacion?.desgloseClases ?? [])
            .map((entrada) => ({ nombre: `${entrada?.Nombre ?? ''}`.trim(), clase: this.obtenerClaseDeDesglose(entrada), racial: false }));
        const nombres = new Set(delDesglose.map((entrada) => normalizarTexto(entrada.nombre)));
        const deLaRaza = racial?.clase && !nombres.has(normalizarTexto(`${racial.clase.Nombre ?? ''}`))
            ? [{ nombre: `${racial.clase.Nombre ?? ''}`.trim(), clase: racial.clase as Clase | null, racial: true }]
            : [];

        [...delDesglose, ...deLaRaza].forEach(({ nombre: nombreClase, clase, racial: esRacial }) => {
            if (nombreClase.length < 1)
                return;

            if (!clase || (!esRacial && !this.tieneLanzamientoPropio(clase)) || !deLaClase(clase))
                return;

            const nivelLanzadorActual = esRacial && racial
                ? this.nivelLanzadorDelLanzamientoRacial(racial)
                : this.getNivelLanzadorEfectivoClase(nombreClase);
            if (nivelLanzadorActual < 1)
                return;

            const detalleActual = this.obtenerDetallePorNivelLanzadorClase(clase, nivelLanzadorActual);
            if (!detalleActual)
                return;

            const detallePrevio = nivelLanzadorActual > 1
                ? this.obtenerDetallePorNivelLanzadorClase(clase, nivelLanzadorActual - 1)
                : null;
            const { conjuros: elegibles, nivelesPorConjuro } = this.obtenerConjurosElegiblesParaClase(
                clase,
                detalleActual,
                nivelLanzadorActual,
                detallePrevio,
                true
            );

            elegibles.forEach((conjuro) => {
                const nuevo = this.conjuroParaPrerrequisitos(conjuro, tiposDeLanzamientoDeClase(clase), toNumber(nivelesPorConjuro[toNumber(conjuro?.Id)]));
                if (nuevo.id === null && nuevo.nombre.length < 1)
                    return;
                const clave = nuevo.id !== null
                    ? `id:${nuevo.id}`
                    : `nombre:${normalizarTexto(nuevo.nombre)}:escuela:${normalizarTexto(nuevo.escuela)}`;
                const previo = resultado.get(clave);
                if (previo) {
                    previo.tipos = [...new Set([...previo.tipos, ...nuevo.tipos])];
                    previo.nivel = Math.max(previo.nivel, nuevo.nivel);
                    return;
                }
                resultado.set(clave, nuevo);
            });
        });

        return Array.from(resultado.values());
    }

    /**
     * El nivel de lanzador más alto de ese tipo para los prerrequisitos: el de verdad (la mitad en el paladín y el
     * explorador, MJ cap. 3), y solo de las clases que pueden lanzar algún conjuro con su característica (MJ cap. 1).
     */
    private resolverNivelLanzadorMaximoPorTipo(tipo: 'arcano' | 'divino' | 'psionico'): number {
        let maximo = 0;
        const clasesDelPersonaje = (this.personajeCreacion?.desgloseClases ?? [])
            .map((entrada) => ({ clase: this.obtenerClaseDeDesglose(entrada), nivel: toInt(entrada?.Nivel) }));
        (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => {
            const nombre = `${entrada?.Nombre ?? ''}`.trim();
            const clase = this.obtenerClaseDeDesglose(entrada);
            if (!clase || !this.tieneLanzamientoPropio(clase))
                return;

            const tipoClase = this.resolverTipoLanzamientoClase(clase);
            const coincide = tipoClase === tipo || (tipoClase === 'mixto' && (tipo === 'arcano' || tipo === 'divino'));
            if (!coincide || this.nivelesConjuroLanzablesClase(clase, nombre).length < 1)
                return;
            const nivel = this.getNivelLanzadorRealClase(clase, nombre);
            // Lo que suman otras clases (el hierofante) y sus rasgos (krau, sin pasar de sus DG) al nivel de lanzador de
            // una clase que lanza conjuros; no al de manifestador (máster de Rol).
            maximo = Math.max(maximo, tipo === 'psionico' ? nivel
                : nivelLanzadorConRasgos(nivel + nivelesDeOtrasClasesAlNivelDeLanzador(clase, clasesDelPersonaje),
                    this.personajeCreacion?.Raciales, this.resolverDgTotalActual()));
        });
        return Math.max(0, maximo);
    }

    /** El nivel de lanzador de verdad de la clase: su progresión o, si la divide (paladín, explorador), la mitad. */
    private getNivelLanzadorRealClase(clase: Clase | null, nombreClase: string): number {
        return nivelLanzadorDeClase(
            clase,
            this.getNivelLanzadorEfectivoClase(nombreClase),
            this.obtenerNivelActualClase(nombreClase),
            this.obtenerBonusNivelLanzadorClase(nombreClase),
            nivelesDeLinea(this.clasesDelDesglose())
        );
    }

    /**
     * Los niveles de conjuro (o de poder) que la clase puede lanzar ahora: los de su tabla en su nivel de lanzador con
     * algún espacio (de la tabla o adicional por característica, MJ tabla 1-1) y con la característica de lanzamiento a
     * 10 + el nivel (MJ cap. 1; Manual de psiónica expandido). Un paladín 4 con Sab 11 no lanza ninguno (0 de la tabla y
     * ninguno adicional). Con `progresion`, a ese nivel de lanzador (el del lanzamiento racial aún sin aplicar).
     */
    private nivelesConjuroLanzablesClase(clase: Clase, nombreClase: string,
        progresion: number = this.getNivelLanzadorEfectivoClase(nombreClase)): number[] {
        if (progresion < 1)
            return [];
        const detalle = this.obtenerDetallePorNivelLanzadorClase(clase, progresion);
        if (!detalle)
            return [];
        const puntuacion = puntuacionLanzamiento(this.personajeCreacion, clase);
        if (clase?.Conjuros?.Psionicos) {
            const maximo = toInt(detalle?.Nivel_max_poder_accesible_nivel_lanzadorPsionico, -1);
            return Array.from({ length: Math.max(0, maximo + 1) }, (_valor, nivel) => nivel)
                .filter((nivel) => puedeLanzarNivelConjuro(puntuacion, nivel));
        }
        const modificador = modificadorDePuntuacion(puntuacion);
        const diarios = conjurosDiariosPorNivel(detalle?.Conjuros_diarios);
        const sinRequisito = this.nivelesConjuroBloqueadosClase(clase);
        return Object.keys(diarios)
            .map((nivel) => toNumber(nivel))
            .filter((nivel) => !sinRequisito.has(nivel))
            .filter((nivel) => toNumber(diarios[nivel]) >= 0 && puedeLanzarNivelConjuro(puntuacion, nivel))
            // Sin característica de lanzamiento en el catálogo no se puede saber si tiene adicionales: no se filtra.
            .filter((nivel) => puntuacion === null || toNumber(diarios[nivel]) > 0 || conjurosAdicionales(modificador, nivel) > 0)
            .sort((a, b) => a - b);
    }

    /**
     * La clase del catálogo de una entrada del desglose: por su id y, si la entrada no lo trae (un borrador de antes),
     * por su nombre.
     */
    private obtenerClaseDeDesglose(entrada: { Id?: number; Nombre?: string; } | null | undefined): Clase | null {
        const id = toInt(entrada?.Id);
        if (id > 0) {
            const porId = this.claseDelCatalogo(id);
            if (porId)
                return porId;
        }
        return this.obtenerClaseCatalogoPorNombre(`${entrada?.Nombre ?? ''}`);
    }

    /**
     * Las clases del desglose con su id, su nombre, su nivel y su clase del catálogo (`obtenerClaseDeDesglose`): lo que usan
     * los `niveles` del alta, la penalización de PX, los prerrequisitos y los hitos de dotes. El id, el de la entrada (el
     * que manda el alta en `colecciones.clases` y el de `Orden_niveles`) y, si no lo trae (un borrador de antes), el de su
     * clase del catálogo; el nombre, el de la entrada o, si no lo trae, el de su clase.
     */
    private clasesDelDesglose(): Array<{ id: number; nombre: string; nivel: number; clase: Clase | null; }> {
        return (this.personajeCreacion?.desgloseClases ?? []).map((entrada) => {
            const clase = this.obtenerClaseDeDesglose(entrada);
            return {
                id: toInt(entrada?.Id) > 0 ? toInt(entrada?.Id) : toInt(clase?.Id),
                nombre: `${entrada?.Nombre ?? clase?.Nombre ?? ''}`.trim(),
                nivel: Math.max(0, toInt(entrada?.Nivel)),
                clase,
            };
        });
    }

    /** Las clases del desglose de ese tipo, con los niveles de conjuro o de poder que ya lanza (`nivelesConjuroLanzablesClase`). */
    private nivelesLanzablesPorClase(tipo: 'arcano' | 'divino' | 'psionico'): Array<{ clase: Clase; niveles: number[]; }> {
        const bandera = ({ arcano: 'Arcanos', divino: 'Divinos', psionico: 'Psionicos' } as const)[tipo];
        return (this.personajeCreacion?.desgloseClases ?? []).flatMap((entrada) => {
            const clase = this.obtenerClaseDeDesglose(entrada);
            return clase?.Conjuros?.[bandera]
                ? [{ clase, niveles: this.nivelesConjuroLanzablesClase(clase, `${entrada?.Nombre ?? ''}`.trim()) }] : [];
        });
    }

    /** El nivel de conjuro más alto de ese tipo que el personaje puede lanzar (con la característica a 10 + nivel). */
    private resolverNivelConjuroMaximoPorTipo(tipo: 'arcano' | 'divino'): number {
        return Math.max(0, ...this.nivelesLanzablesPorClase(tipo).flatMap(({ niveles }) => niveles));
    }

    /** El nivel de poder más alto que el personaje puede manifestar (con la característica a 10 + nivel). */
    private resolverNivelPoderPsionicoMaximo(): number {
        return Math.max(0, ...this.nivelesLanzablesPorClase('psionico').flatMap(({ niveles }) => niveles));
    }

    /** Si con alguna de sus clases psiónicas ya manifiesta el nivel de poder más alto de la tabla de esa clase. */
    private manifiestaPoderesDeSuNivelMaximo(): boolean {
        return this.nivelesLanzablesPorClase('psionico').some(({ clase, niveles }) => {
            const maximo = nivelPoderMaximoDeLaTabla(clase);
            return maximo > 0 && niveles.includes(maximo);
        });
    }

    /**
     * Los puntos de poder de una clase psiónica (`puntosPoder` de la ficha): los de la tabla en el nivel de manifestador (con
     * los aumentos de prestigio) más los adicionales por característica (MPE tabla 2-1). Con la característica en 9 o menos
     * no manifiesta ni aporta puntos. `null` si no es psiónica o aún no manifiesta.
     */
    private puntosPoderDeClase(clase: Clase | null, nombre: string): PersonajePuntosPoderDto | null {
        if (!clase?.Conjuros?.Psionicos)
            return null;
        const progresion = this.getNivelLanzadorEfectivoClase(nombre);
        const detalle = progresion > 0 ? this.obtenerDetallePorNivelLanzadorClase(clase, progresion) : null;
        if (!detalle)
            return null;
        const puntuacion = puntuacionLanzamiento(this.personajeCreacion, clase);
        const puedeManifestar = puedeLanzarNivelConjuro(puntuacion, 0);
        const base = puedeManifestar ? Math.max(0, toInt(detalle.Reserva_psionica)) : 0;
        const adicionales = puedeManifestar
            ? puntosPoderAdicionales(modificadorDePuntuacion(puntuacion), this.nivelManifestadorDeLaTabla(clase, nombre))
            : 0;
        return { base, adicionales, total: base + adicionales, puedeManifestar };
    }

    /**
     * Su reserva de puntos de poder (`calcularReservaPsionica`): la de sus clases, sus rasgos y las dotes que cuentan. Al
     * volver a juzgar una dote que ya tiene (`idDoteJuzgada`), sin ella: no se da su propio prerrequisito (*Talento
     * psiónico*, que pide una reserva).
     */
    private reservaPsionicaActual(idDoteJuzgada = 0): PersonajeReservaPsionicaDto | null {
        // En una ficha guardada, las cifras de sus clases son las de la API hasta que se le aplica un nivel.
        const deLaApi = !!this.personajeCreacion?.Totales && !this.totalesDelMotor;
        return calcularReservaPsionica({
            clases: (this.personajeCreacion?.desgloseClases ?? []).flatMap((entrada) => {
                const nombre = `${entrada?.Nombre ?? ''}`.trim();
                const puntos = deLaApi && entrada?.Puntos_poder ? entrada.Puntos_poder
                    : this.puntosPoderDeClase(this.obtenerClaseDeDesglose(entrada), nombre);
                return puntos ? [{ nombre, puntos }] : [];
            }),
            raciales: this.personajeCreacion?.Raciales,
            dotes: this.dotesEnUso(idDoteJuzgada),
            nivel: this.getNivelSinLinea(),
        });
    }

    /**
     * La resistencia a conjuros y a poderes que tiene con sus DG y niveles de ahora (`calcularResistenciaConjuros`), como
     * `resistenciaConjurosTotal` de la API: la de su raza, sus plantillas y sus rasgos, con lo que suman sus dotes. `null` si
     * va por el VD de un PNJ, que solo calcula la API.
     */
    private resistenciaConjurosActual(): ResistenciaConjurosTotal[] | null {
        const nivel = this.getNivelSinLinea();
        const clases = (this.personajeCreacion?.desgloseClases ?? []).map((entrada) => {
            const clase = this.obtenerClaseDeDesglose(entrada);
            return { nivel: toInt(entrada?.Nivel), dgs: dgsDeClase(clase, toInt(entrada?.Nivel)), deRaza: toInt(clase?.Mutacion?.Id) > 0 };
        });
        return calcularResistenciaConjuros([
            rcDeLaRaza(this.razaDelCuerpo, this.razaBaseDelCuerpo),
            ...(this.estadoFlujo.plantillas.seleccionadas ?? []).map(rcDeLaPlantilla),
            ...rcDeLosRasgos(this.personajeCreacion?.Raciales),
        ], medidasDelPersonaje(clases, { dg: this.resolverDgTotalActual(), nivel, vd: esPnj(this.TipoPersonajeCreacion) ? null : nivel }),
            this.modificadorParaCa, this.bonificadoresDeSusDotes().resistenciaConjuros);
    }

    /** Los puntos de su reserva, para los prerrequisitos (`reserva_psionica`). */
    private resolverReservaPsionicaActual(idDoteJuzgada = 0): number {
        return this.reservaPsionicaActual(idDoteJuzgada)?.total ?? 0;
    }

    /** Los puntos de poder de sus clases y su reserva en la vista previa, como los da la API al leer la ficha (no se guardan). */
    private ponerAlDiaLaReservaPsionica(): void {
        const pj = this.personajeCreacion;
        if (!pj.Totales || this.totalesDelMotor) {
            (pj.desgloseClases ?? []).forEach((entrada) => {
                const puntos = this.puntosPoderDeClase(this.obtenerClaseDeDesglose(entrada), `${entrada?.Nombre ?? ''}`.trim());
                if (puntos)
                    entrada.Puntos_poder = puntos;
                else if (entrada.Puntos_poder)
                    delete entrada.Puntos_poder;
            });
        }
        pj.Reserva_psionica = this.reservaPsionicaActual();
        // Para verlo en la vista previa, como la ficha de la API: no se guarda.
        pj.Subtipos_por_ser_psionico = this.subtiposPorSerPsionico();
    }

    /**
     * El nivel de manifestador con el que se cuentan los puntos de poder adicionales: el de la clase, sin pasar del de la
     * fila más alta de su tabla. No suben más allá del 20 (MPE, pág. 33; tabla 2-1): un psiónico 25, o un psiónico 20 con
     * 5 aumentos de prestigio, los cuenta como uno de 20.
     */
    private nivelManifestadorDeLaTabla(clase: Clase, nombreClase: string): number {
        const real = this.getNivelLanzadorRealClase(clase, nombreClase);
        const maximo = Math.max(0, toInt(clase?.Nivel_max_claseo));
        if (maximo < 1)
            return real;
        const tope = nivelLanzadorDeClase(
            clase,
            this.obtenerNivelesClaseQueAumentanNivelLanzador(clase).filter((nivel) => nivel <= maximo).length,
            maximo,
            0
        );
        return Math.min(real, tope);
    }

    /**
     * Los DG del prerrequisito `dg`: los totales, también los de las plantillas (los del animal de un licántropo), con los
     * DG de cada clase por su tabla (`clase-niveles.ts`: un engendro vampírico 8 tiene 4 DG), no sus niveles.
     */
    private resolverDgTotalActual(): number {
        const partes = this.getPartesNivelPersonaje();
        return dgsTotales({ ...partes, nivelesClase: this.getDgsClasesActual() });
    }

    /**
     * Lo que dan o cambian los rasgos del personaje (`raciales`, por defecto los suyos) a sus DG y su nivel de personaje
     * (`racial-progresion.ts`, la regla de la ficha de la API). Antes de su primer DG o nivel cuenta como 1: el personaje
     * acabado siempre lo tiene.
     */
    progresionRacialActual(raciales: RacialDetalle[] = this.personajeCreacion?.Raciales ?? []): ResultadoProgresionRacial {
        const medidas = () => ({
            dg: Math.max(1, this.resolverDgTotalActual()),
            nivel: Math.max(1, this.getNivelSinLinea()),
            nep: this.nepDeLaProgresion(),
            clases: this.nivelesPorClase(),
        });
        const menos = this.rasgosSinUnNivelDe;
        return aplicarProgresionRacial(raciales, menos === null ? medidas() : this.conUnNivelMenos(menos, medidas));
    }

    /** El NEP con el que se mide la progresión; antes de su primer DG o nivel, como si ya lo tuviera. */
    private nepDeLaProgresion(): number {
        return nivelEfectivoPersonaje(this.getPartesNivelPersonaje()) + (this.getNivelSinLinea() < 1 ? 1 : 0);
    }

    /** Lo que da `mirar` con un nivel menos de esa clase en el desglose, que se queda como estaba. */
    private conUnNivelMenos<T>(idClase: number, mirar: () => T): T {
        const pj = this.personajeCreacion;
        const desglose = pj.desgloseClases;
        const nombre = normalizarTexto(this.claseDelCatalogo(idClase)?.Nombre ?? '');
        pj.desgloseClases = (desglose ?? [])
            .map((c) => normalizarTexto(c?.Nombre ?? '') === nombre ? { ...c, Nivel: toNumber(c.Nivel) - 1 } : c)
            .filter((c) => toNumber(c.Nivel) > 0);
        try {
            return mirar();
        } finally {
            pj.desgloseClases = desglose;
        }
    }

    /**
     * Los rasgos que tiene por la progresión y deja de tener con un nivel menos de esa clase, con las dotes que le dieron (la
     * suya o la que eligió en su lugar): lo que quita la pérdida de ese nivel. `ninguno` cambia si no deja ni vuelve ninguno.
     */
    rasgosAlPerderUnNivel(idClase: number): { cambian: boolean; dotes: Array<{ idDote: number; idExtra: number; origen: string; }>; } {
        if (!tieneProgresionRacial(this.estadoFlujo.ventajas.baseRaciales))
            return { cambian: false, dotes: [] };
        const antes = this.rasgosDeLaRazaConProgresion();
        const despues = this.conLosRasgosSinUnNivel(idClase, () => this.rasgosDeLaRazaConProgresion());
        const quedan = new Set(despues.map((racial) => toInt(racial.Id)));
        const pierde = antes.filter((racial) => !quedan.has(toInt(racial.Id)));
        const dotes = (this.personajeCreacion.DotesContextuales ?? []).map((d) => ({
            idDote: toInt(d?.Dote?.Id), idExtra: toInt(d?.Contexto?.Id_extra), origen: `${(d?.Contexto as any)?.Origen ?? ''}`,
        })).filter((d) => pierde.some((racial) => esLaDoteDelRasgo(racial, d)));
        return { cambian: pierde.length > 0 || despues.length !== antes.length, dotes };
    }

    /** Vuelve a calcular lo que suman sus rasgos como si tuviera un nivel menos de esa clase (`motor-desde-ficha`, una simulación). */
    recalcularLosRasgosSinUnNivel(idClase: number): void {
        this.conLosRasgosSinUnNivel(idClase, () => this.recalcularEfectosConservandoVentajas());
    }

    private conLosRasgosSinUnNivel<T>(idClase: number, hacer: () => T): T {
        this.rasgosSinUnNivelDe = toInt(idClase);
        try {
            return hacer();
        } finally {
            this.rasgosSinUnNivelDe = null;
        }
    }

    /** Los niveles que tiene de cada clase, por su id, con `mas` de una de ellas. */
    private nivelesPorClase(mas: { id: number; niveles: number; } | null = null): Record<number, number> {
        const niveles: Record<number, number> = {};
        this.clasesDelDesglose().forEach(({ id, nivel }) => niveles[id] = (niveles[id] ?? 0) + nivel);
        if (mas && mas.id > 0)
            niveles[mas.id] = (niveles[mas.id] ?? 0) + mas.niveles;
        return niveles;
    }

    /** Los que tiene en las clases que dan esa aptitud, con `niveles` de `nivelesPorClase`. */
    private nivelesQueDanLaAptitud(idEspecial: number, niveles: Record<number, number>): number {
        return clasesQueDanLaAptitud(this.catalogoClases, idEspecial).reduce((total, idClase) => total + (niveles[idClase] ?? 0), 0);
    }

    /** Las velocidades que da la progresión de sus rasgos (al menos esos pies) y, al volar, su maniobrabilidad. */
    private aplicarVelocidadesDeProgresionRacial(progresion: ResultadoProgresionRacial, raciales: RacialDetalle[]): void {
        const pj = this.personajeCreacion;
        // Se guardan sin lo que dan los rasgos de sus aptitudes de clase, que la API vuelve a sumar al leer la ficha.
        const suyas = raciales.some((racial) => racial.De_aptitud && (racial.Progresion?.length ?? 0) > 0)
            ? this.progresionRacialActual(raciales.filter((racial) => !racial.De_aptitud)).velocidades : null;
        pj.Velocidades_propias = suyas ? velocidadesConProgresion(pj, suyas) : undefined;
        this.velocidadesComoTerrestre = progresion.velocidades;
        const volar = progresion.velocidades.Volar;
        const yaVolaba = toInt(pj.Volar);
        Object.assign(pj, velocidadesConProgresion(pj, progresion.velocidades));
        pj.Maniobrabilidad = volar && (volar.Pies > yaVolaba || (yaVolaba < 1 && volar.Como_terrestre) || (yaVolaba < 1 && toInt(volar.Se_suma) > 0)) && volar.Maniobrabilidad ? { ...volar.Maniobrabilidad } : null;
    }

    /** Los DG de las clases del personaje: los niveles con DG de cada una por su tabla; sin tabla, sus niveles. */
    private getDgsClasesActual(): number {
        return (this.personajeCreacion?.desgloseClases ?? [])
            .reduce((acc, entrada) => acc + dgsDeClase(this.obtenerClaseDeDesglose(entrada), toInt(entrada?.Nivel)), 0);
    }

    /** Lo que miran las reglas de las clases de monstruo: la raza del personaje, el catálogo y las clases que ya tiene. */
    private contextoClasesDeMonstruo(): ContextoClasesDeMonstruo {
        return {
            idRaza: toInt(this.razaSeleccionada?.Id),
            nombreRaza: `${this.razaSeleccionada?.Nombre ?? ''}`.trim(),
            idRazaBase: toInt(this.razaBaseSeleccionadaCompleta?.Id),
            catalogo: this.catalogoClases,
            tomadas: (this.personajeCreacion?.desgloseClases ?? [])
                .filter((entrada) => toInt(entrada?.Nivel) > 0)
                .map((entrada) => ({
                    clase: this.obtenerClaseDeDesglose(entrada),
                    nombre: `${entrada?.Nombre ?? ''}`.trim(),
                    nivel: toInt(entrada?.Nivel),
                })),
        };
    }

    /**
     * La clase que el personaje tiene que tomar ahora y por qué (la de su raza en el 1.er nivel, o una progresión
     * obligatoria sin terminar): el paso de clases solo ofrece esa. `null` si puede tomar cualquiera.
     */
    claseObligadaActual(): { clase: Clase; motivo: string; } | null {
        const obligada = claseObligada(this.contextoClasesDeMonstruo());
        if (!obligada)
            return null;
        const clase = this.claseDelCatalogo(obligada.clase.Id);
        return clase ? { clase, motivo: obligada.motivo } : null;
    }

    /** La clase que lleva una raza (la que la tiene como `Mutacion`): de monstruo o su progresión por pasos; o `null`. */
    claseDeRaza(idRaza: number | null | undefined): Clase | null {
        return claseDeLaRaza(this.catalogoClases, toInt(idRaza));
    }

    /** La clase de monstruo que lleva una raza, o `null`: la de una progresión por pasos no lo es. */
    claseDeMonstruoDeRaza(idRaza: number | null | undefined): Clase | null {
        return claseDeMonstruoDeLaRaza(this.catalogoClases, toInt(idRaza));
    }

    /** Si con esas clases (`colecciones.clases` del alta) su raza tiene los pasos raciales que le tocan (`cuadranLosPasos`). */
    cuadranLosPasosCon(clases: ReadonlyArray<{ idClase: number; nivel: number; }>): boolean {
        return cuadranLosPasos({
            idRaza: toInt(this.razaSeleccionada?.Id),
            idRazaBase: toInt(this.razaBaseSeleccionadaCompleta?.Id),
            catalogo: this.catalogoClases,
            tomadas: clases.map(({ idClase, nivel }) => {
                const clase = this.claseDelCatalogo(idClase);
                return { clase, nombre: `${clase?.Nombre ?? ''}`.trim(), nivel };
            }),
        });
    }

    /** El nivel de una ficha guardada que cuenta para las dotes, los aumentos y los rangos (`nivelDeProgresionDeLaFicha`). */
    nivelDeProgresionDe(pj: Personaje | null | undefined): number {
        return nivelDeProgresionDeLaFicha(pj, (entrada) => this.obtenerClaseDeDesglose(entrada));
    }

    /** El tamaño de los prerrequisitos: el del personaje, con los pasos de tamaño de sus plantillas. */
    private resolverTamanoActualId(): number | null {
        const id = toInt(this.resolverTamanoActual()?.Id);
        return id > 0 ? id : null;
    }

    private resolverIdEscuelaPorNombre(nombreEscuela: string): number | null {
        const nombreNorm = normalizarTexto(nombreEscuela);
        if (nombreNorm.length < 1)
            return null;
        const escuela = (this.catalogoEscuelasDotes ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const id = toNumber(escuela?.Id);
        return id > 0 ? id : null;
    }

    /**
     * Las salvaciones base del personaje, para los prerrequisitos de «salvación base mínima»: las de sus clases, las de
     * sus DG raciales (si cuentan) y las de los DG de sus plantillas (el animal del licántropo), que también son base
     * (Manual de monstruos, «Monstruos como razas» y «Licántropo»). Sin las de características, dotes ni objetos.
     */
    private resolverSalvacionesBaseClase(): { fortaleza: number; reflejos: number; voluntad: number; } {
        const salvaciones = totalesPersonaje(this.personajeCreacion).salvaciones;
        const base = {
            fortaleza: sumarPartes(salvaciones.fortaleza, 'clase'),
            reflejos: sumarPartes(salvaciones.reflejos, 'clase'),
            voluntad: sumarPartes(salvaciones.voluntad, 'clase'),
        };
        const deDgsRaciales = this.salvacionesDeDgsRaciales(this.razaSeleccionada);
        base.fortaleza += deDgsRaciales.fortaleza;
        base.reflejos += deDgsRaciales.reflejos;
        base.voluntad += deDgsRaciales.voluntad;
        (this.estadoFlujo.plantillas.seleccionadas ?? []).forEach((plantilla) => {
            const deSusDgs = this.basesDeDgsDePlantilla(plantilla);
            if (!deSusDgs)
                return;
            base.fortaleza += deSusDgs.fortaleza;
            base.reflejos += deSusDgs.reflejos;
            base.voluntad += deSusDgs.voluntad;
        });
        return base;
    }

    /**
     * El ataque base para un prerrequisito de ataque base mínimo (de una clase o de una dote): el de sus clases más el
     * bonificador épico de ataque (SRD 3.5 épico, «Epic Attack Bonus»: cuando una dote, una clase de prestigio u otra regla
     * habla del ataque base, salvo para los ataques adicionales, cuenta la suma; reglas épicas, tanda 5b).
     */
    private ataqueBaseParaPrerrequisitos(): number {
        return (primerEntero(this.personajeCreacion.Ataque_base) ?? 0) + (this.epicoActual()?.bonificadorAtaque ?? 0);
    }

    /**
     * Las salvaciones base para un prerrequisito de «salvación base mínima»: las de `resolverSalvacionesBaseClase` más el
     * bonificador épico de salvación (R8 de las reglas épicas: Guía del DM, pág. 206, los niveles épicos no dan salvación
     * base y el bonificador épico ocupa su lugar). El familiar sigue con las base, sin él.
     */
    private salvacionesBaseConEpicas(): { fortaleza: number; reflejos: number; voluntad: number; } {
        const base = this.resolverSalvacionesBaseClase();
        const epica = this.epicoActual()?.bonificadorSalvacion ?? 0;
        return { fortaleza: base.fortaleza + epica, reflejos: base.reflejos + epica, voluntad: base.voluntad + epica };
    }

    // --- Los niveles épicos (reglas épicas, tanda 1; `services/utils/niveles-epicos.ts`) ---------------------------------

    /**
     * Si es épico cada nivel de `Orden_niveles`, con la regla de la API: los guardados conservan su marca (`epico`) y los
     * nuevos la toman con el NEP de ahora (o `nep`), en su orden y con los de orden desconocido al final.
     */
    private marcasNivelesEpicos(nep?: number): boolean[] {
        const orden = this.personajeCreacion?.Orden_niveles ?? [];
        return marcarNivelesEpicos(orden.map((n, i) => ({
            idClase: toInt(n?.idClase),
            nivelClase: toInt(n?.nivelClase),
            ordenConocido: this.ordenConocidoNiveles[i] !== false,
            ...(typeof n?.epico === 'boolean' ? { epico: n.epico } : {}),
        })), nep ?? nivelEfectivoPersonaje(this.getPartesNivelPersonaje()));
    }

    /** Los niveles épicos de una clase del personaje (0 si no tiene). */
    private nivelesEpicosDeClase(idClase: number, nep?: number): number {
        return nivelesEpicosPorClase(this.personajeCreacion?.Orden_niveles, this.marcasNivelesEpicos(nep)).get(toInt(idClase)) ?? 0;
    }

    /**
     * Por qué una dote de un tipo `Solo_epica` no va en el hueco `pendiente`, o `null` (reglas épicas, tanda 2; la API,
     * `400 dote_epica_sin_nivel_epico`): solo en la dote de cada tres niveles ganada con un nivel de clase épico, o en
     * cualquier hueco del personaje (no del compañero) si su raza o su raza base se lo saltan.
     */
    private motivoDoteEpicaEnElHueco(dote: Dote, pendiente: DotePendienteState): string | null {
        if (!esDoteSoloEpica(dote))
            return null;
        const nivel = pendiente.nivel ?? null;
        // Las copias que da la tabla del familiar (el *Conjuro de familiar* del familiar épico) no van en un hueco de dote.
        const huecoEpico = pendiente.fuente === 'epica' || pendiente.fuente === 'familiar'
            || (pendiente.fuente === 'nivel' && !!nivel && this.esNivelEpico(nivel.idClase, nivel.nivelClase));
        const razaExenta = !esFuenteDeMascotaConDg(pendiente.fuente)
            && razaTomaDotesEpicasSinNivelEpico(this.personajeCreacion?.IdPasoEdad, this.razaSeleccionada, this.razaBaseSeleccionadaCompleta);
        return motivoDoteEpicaFueraDeHueco(dote, huecoEpico, razaExenta);
    }

    /**
     * Por qué la dote no va en el hueco de la dote adicional épica de su clase, o `null` (la API,
     * `400 dote_hueco_no_valido`): no está en su lista (por ella o por uno de sus tipos; sin ninguna dote en Rol, el hueco
     * no se registra).
     */
    private motivoFueraDeLaListaEpica(dote: Dote, pendiente: DotePendienteState): string | null {
        if (pendiente.fuente !== 'epica')
            return null;
        const clase = this.claseDelCatalogo(pendiente.nivel?.idClase);
        const nombre = `${clase?.Nombre ?? ''}`.trim();
        return doteEnListaEpica(clase, dote) ? null : `No está en la lista de dotes adicionales épicas de ${nombre}`;
    }

    /** Si el nivel `nivelClase` de `idClase` es épico (con el NEP de ahora). */
    private esNivelEpico(idClase: number, nivelClase: number): boolean {
        const i = (this.personajeCreacion?.Orden_niveles ?? [])
            .findIndex((n) => toInt(n?.idClase) === toInt(idClase) && toInt(n?.nivelClase) === toInt(nivelClase));
        return i >= 0 && this.marcasNivelesEpicos()[i] === true;
    }

    /**
     * Si el personaje es épico (NEP 21 o más): sus niveles épicos de clase y sus bonificadores épicos de ataque y de
     * salvación, como `epico` de la ficha de la API; `null` si no lo es.
     */
    epicoActual(nep?: number): EpicoDeLaFicha | null {
        const nivel = nep ?? nivelEfectivoPersonaje(this.getPartesNivelPersonaje());
        return epicoDeLaFicha(nivel, this.marcasNivelesEpicos(nivel).filter((epico) => epico).length);
    }

    private resolverCompetenciasClaseActuales(
        fuente: keyof Clase['Competencias'],
        idKeys: string[],
        nombreKeys: string[]
    ): Array<{ id: number | null; nombre: string; }> {
        const competencias: Array<{ id: number | null; nombre: string; }> = [];
        (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => {
            const nombre = `${entrada?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const clase = this.catalogoClases.find((item) =>
                normalizarTexto(item?.Nombre ?? '') === normalizarTexto(nombre)
            );
            if (!clase)
                return;
            // Sin las que no gana por sus niveles de sustitución (`competencia_*`); otra fuente se las puede dar.
            const quitadas = competenciasQueQuita(clase, this.sustitucionesTomadasDe(clase), fuente);
            const referencias = (Array.isArray(clase?.Competencias?.[fuente])
                ? (clase.Competencias[fuente] as Record<string, any>[])
                : [])
                .filter((ref) => !quitadas.has(idKeys.reduce((actual, key) => actual > 0 ? actual : toNumber(ref?.[key]), 0)));
            referencias.forEach((ref: Record<string, any>) => {
                const id = idKeys.reduce((actual, key) => {
                    if (actual > 0)
                        return actual;
                    return toNumber(ref?.[key]);
                }, 0);
                const nombreRef = nombreKeys.reduce((actual, key) => {
                    if (actual.length > 0)
                        return actual;
                    return `${ref?.[key] ?? ''}`.trim();
                }, "");
                if (id <= 0 && nombreRef.length < 1)
                    return;
                competencias.push({
                    id: id > 0 ? id : null,
                    nombre: nombreRef,
                });
            });
        });

        return this.normalizarCatalogoExtras(
            competencias.map((item) => ({
                Id: toNumber(item.id),
                Nombre: `${item?.nombre ?? ''}`.trim(),
            }))
        ).map((item) => ({
            id: item.Id > 0 ? item.Id : null,
            nombre: item.Nombre,
        }));
    }

    private resolverCompetenciasDirectasPersonajeActuales(
        values: any,
        idKeys: string[],
        nombreKeys: string[]
    ): Array<{ id: number | null; nombre: string; }> {
        const entries = Array.isArray(values)
            ? values
            : (values && typeof values === 'object' ? Object.values(values) : []);
        return this.normalizarCatalogoExtras(
            entries.map((item: any) => ({
                Id: idKeys.reduce((acc, key) => acc > 0 ? acc : toNumber(item?.[key]), 0),
                Nombre: nombreKeys.reduce((acc, key) => acc.length > 0 ? acc : `${item?.[key] ?? ''}`.trim(), ''),
            }))
        ).map((item) => ({
            id: item.Id > 0 ? item.Id : null,
            nombre: item.Nombre,
        }));
    }

    private fusionarCompetenciasActuales(
        fromClase: Array<{ id: number | null; nombre: string; }>,
        fromPersonaje: Array<{ id: number | null; nombre: string; }>
    ): Array<{ id: number | null; nombre: string; }> {
        const resultado: Array<{ id: number | null; nombre: string; }> = [];
        const vistos = new Set<string>();

        [...fromClase, ...fromPersonaje].forEach((item) => {
            const id = toNumber(item?.id) > 0 ? toNumber(item?.id) : null;
            const nombre = `${item?.nombre ?? ''}`.trim();
            if (id === null && nombre.length < 1)
                return;

            const key = id !== null ? `id:${id}` : `nombre:${normalizarTexto(nombre)}`;
            if (vistos.has(key))
                return;
            vistos.add(key);
            resultado.push({ id, nombre });
        });

        return resultado;
    }

    /**
     * Las armas con las que es competente el personaje: las de sus clases, su raza y sus dotes (Competencia con arma
     * marcial: la elegida) y todas las del tipo de cada grupo con el que es competente (MJ cap. 5: «todas las armas
     * marciales» da competencia con cada arma marcial). Lo comparan los prerrequisitos `competencia_arma`.
     */
    private resolverCompetenciasArmasActuales(): Array<{ id: number | null; nombre: string; }> {
        // Con las armas equivalentes a las suyas (`Equivalentes`: la katana y la espada bastarda; tanda 8g).
        // Y las de su grupo con una sola competencia (`Grupo_competencia`: las armas de fuego).
        return conArmasEquivalentes(
            conLasDeSuGrupo(this.resolverCompetenciasArmasSinEquivalentes(), this.catalogoArmasConTipo), this.catalogoArmasConTipo);
    }

    /**
     * Las dotes del contexto de los prerrequisitos con las copias por arma equivalente (`dotesConArmasEquivalentes`: la
     * Soltura con la katana cumple la que pide Soltura con la espada bastarda; tanda 8g).
     */
    private conArmasEquivalentesEnLasDotes<T extends { id: number | null; nombre: string; idExtra: number | null; extra: string; armaNatural?: boolean; }>(dotes: T[]) {
        return dotesConArmasEquivalentes(dotes, (id) => this.doteDelCatalogo(id),
            (idArma) => conArmasEquivalentes([{ id: idArma, nombre: '' }], this.catalogoArmasConTipo).slice(1));
    }

    /**
     * Las competencias que dan las aptitudes que tiene (`Competencias` del especial: la *Senda de la hoja* del pirata;
     * tanda 8s, E5): las que tiene en `Claseas`, de los niveles de sus clases y de sus sustituciones y, desde la tanda 8u
     * (E5 de la revisión del máster de la 8s), del catálogo (`especialesConCompetencias`: las que da otra cosa, como la API).
     */
    private competenciasDeSusAptitudes(): CompetenciasDeAptitudes {
        const ids = new Set((this.personajeCreacion?.Claseas ?? []).map((especial) => toInt((especial as any)?.Id)).filter((id) => id > 0));
        const especiales: Array<Record<string, any> | undefined> = [];
        if (ids.size > 0)
            (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => {
                const clase = this.obtenerClaseDeDesglose(entrada);
                if (!clase)
                    return;
                (clase.Desglose_niveles ?? []).forEach((fila) => (fila?.Especiales ?? []).forEach((item) => especiales.push(item?.Especial)));
                especialesDeSusSustituciones(clase, this.sustitucionesTomadasDe(clase)).forEach((item) => especiales.push(item?.Especial));
            });
        ids.forEach((id) => especiales.push(this.especialesConCompetencias.get(id)));
        return competenciasDeAptitudes(especiales, ids);
    }

    /** El arma predilecta de su deidad, si una de sus clases da competencia con ella (`Competencia_arma_deidad`: el alma predilecta). */
    private elArmaDeSuDeidad(): ClaveEntidadPrerrequisito[] {
        const laDa = (this.personajeCreacion?.desgloseClases ?? []).some((entrada) => this.obtenerClaseDeDesglose(entrada)?.Competencia_arma_deidad === true);
        const arma = laDa ? this.obtenerDeidadSeleccionada()?.Arma : null;
        return arma ? clavesDeEntidades([arma]) : [];
    }

    /** `resolverCompetenciasArmasActuales` sin las armas equivalentes. */
    private resolverCompetenciasArmasSinEquivalentes(): Array<{ id: number | null; nombre: string; }> {
        return this.fusionarCompetenciasActuales(
            this.resolverCompetenciasClaseActuales(
                'Armas',
                ['Id', 'id', 'Id_arma', 'id_arma'],
                ['Nombre', 'nombre', 'Arma', 'arma']
            ),
            [
                ...this.resolverCompetenciasDirectasPersonajeActuales(
                    this.personajeCreacion?.competencia_arma,
                    ['Id', 'id', 'Id_arma', 'id_arma'],
                    ['Nombre', 'nombre', 'Arma', 'arma']
                ),
                ...clavesDeEntidades(this.razaDelCuerpo?.Competencias?.Armas),
                ...this.competenciasDeSusAptitudes().Armas,
                ...this.elArmaDeSuDeidad(),
                ...competenciasDeDotes(this.personajeCreacion?.DotesContextuales).armas,
                ...armasDeGrupos(this.resolverCompetenciasGrupoArmasActuales(), this.catalogoGruposArmasConTipo, this.catalogoArmasDeSuRaza()),
            ]
        );
    }

    private resolverCompetenciasArmadurasActuales(): Array<{ id: number | null; nombre: string; }> {
        return this.fusionarCompetenciasActuales(
            this.resolverCompetenciasClaseActuales(
                'Armaduras',
                ['Id', 'id', 'Id_armadura', 'id_armadura', 'Id_arma', 'id_arma'],
                ['Nombre', 'nombre', 'Armadura', 'armadura', 'Arma', 'arma']
            ),
            [
                ...this.resolverCompetenciasDirectasPersonajeActuales(
                    this.personajeCreacion?.competencia_armadura,
                    ['Id', 'id', 'Id_armadura', 'id_armadura', 'Id_arma', 'id_arma'],
                    ['Nombre', 'nombre', 'Armadura', 'armadura', 'Arma', 'arma']
                ),
                ...clavesDeEntidades(this.razaDelCuerpo?.Competencias?.Armaduras),
                ...this.competenciasDeSusAptitudes().Armaduras,
                ...competenciasDeDotes(this.personajeCreacion?.DotesContextuales).armaduras,
            ]
        );
    }

    private resolverCompetenciasGrupoArmasActuales(): Array<{ id: number | null; nombre: string; }> {
        return this.fusionarCompetenciasActuales(
            this.resolverCompetenciasClaseActuales(
                'Grupos_arma',
                ['Id', 'id', 'Id_grupo', 'id_grupo'],
                ['Nombre', 'nombre', 'Grupo', 'grupo']
            ),
            [
                ...this.resolverCompetenciasDirectasPersonajeActuales(
                    this.personajeCreacion?.competencia_grupo_arma,
                    ['Id', 'id', 'Id_grupo', 'id_grupo'],
                    ['Nombre', 'nombre', 'Grupo', 'grupo']
                ),
                ...clavesDeEntidades(this.razaDelCuerpo?.Competencias?.Grupos_arma),
                ...this.competenciasDeSusAptitudes().Grupos_arma,
                ...competenciasDeDotes(this.personajeCreacion?.DotesContextuales).grupos,
            ]
        );
    }

    private resolverCompetenciasGrupoArmadurasActuales(): Array<{ id: number | null; nombre: string; }> {
        return this.fusionarCompetenciasActuales(
            this.resolverCompetenciasClaseActuales(
                'Grupos_armadura',
                ['Id', 'id', 'Id_grupo', 'id_grupo'],
                ['Nombre', 'nombre', 'Grupo', 'grupo']
            ),
            [
                ...this.resolverCompetenciasDirectasPersonajeActuales(
                    this.personajeCreacion?.competencia_grupo_armadura,
                    ['Id', 'id', 'Id_grupo', 'id_grupo'],
                    ['Nombre', 'nombre', 'Grupo', 'grupo']
                ),
                ...clavesDeEntidades(this.razaDelCuerpo?.Competencias?.Grupos_armadura),
                ...this.competenciasDeSusAptitudes().Grupos_armadura,
                ...competenciasDeDotes(this.personajeCreacion?.DotesContextuales).gruposArmadura,
            ]
        );
    }

    private tieneClaseaPorNombre(texto: string): boolean {
        const objetivo = normalizarTexto(`${texto ?? ''}`);
        if (objetivo.length < 1)
            return false;
        return (this.personajeCreacion.Claseas ?? []).some((especial) =>
            normalizarTexto(especial?.Nombre ?? '').includes(objetivo)
        );
    }

    private clonarFamiliarParaPersonaje(familiar: FamiliarMonstruoDetalle, nombrePersonalizado: string = ''): FamiliarMonstruoDetalle {
        const nombreVisible = `${nombrePersonalizado ?? ''}`.trim();
        return {
            ...familiar,
            Nombre: nombreVisible.length > 0 ? nombreVisible : `${familiar?.Nombre ?? ''}`.trim(),
            Plantilla: {
                Id: Math.max(0, toInt(familiar?.Plantilla?.Id)),
                Nombre: `${familiar?.Plantilla?.Nombre ?? ''}`.trim(),
            },
            Especiales: [...(familiar?.Especiales ?? [])],
            Dotes: [...(familiar?.Dotes ?? [])],
        };
    }

    /**
     * Los bonos por nivel del compañero y del familiar siguen al nivel del amo: al aplicar un nivel de clase, el compañero
     * pasa a la fila de la tabla de su nivel efectivo con el ajuste de su lista (`ponerCompaneroAlDia`) y el familiar gana
     * las aptitudes que tocan al nivel de su amo (`ponerFamiliarAlDia`; sus cifras, al guardar). La inactiva que vuelve a
     * cumplir se activa; con `desactivar` (`ponerMascotasAlDia`), la que no cumple queda inactiva.
     */
    private actualizarMascotasPorNivel(dotes: ReadonlySet<number> = this.idsDotesDelPersonaje(), desactivar = false): void {
        const estadoCompanero = this.getEstadoCuposCompanero();
        (this.personajeCreacion.Companeros ?? []).forEach((companero) => this.ponerCompaneroAlDia(companero, estadoCompanero, dotes, desactivar));

        const estadoFamiliar = this.getEstadoCuposFamiliar();
        (this.personajeCreacion.Familiares ?? []).forEach((familiar) => this.ponerFamiliarAlDia(familiar, estadoFamiliar, dotes, desactivar));

        if ((this.personajeCreacion.Monturas ?? []).length > 0) {
            const estadoMontura = this.getEstadoCuposMontura();
            (this.personajeCreacion.Monturas ?? []).forEach((montura) => this.ponerMonturaAlDia(montura, estadoMontura, dotes, desactivar));
        }
    }

    /**
     * Vuelve a juzgar las mascotas con lo que tiene ahora el personaje (contrato: `personajes.md`, «La mascota inactiva, y la
     * mascota en los cambios de la ficha»; dictamen del máster de Rol del 2026-11-21): las vías de la sesión que cambian el
     * nivel o las clases (perder un nivel, convertirse en muerto viviente, devolver la vida, adquirir una plantilla o una
     * raza mutada) lo hacen antes de armar la ficha. La que cumple su fila (sus listas, su nivel, su ajuste, su ataque base y
     * la dote que la abre, sin la que se tiene sin sus prerrequisitos: `idsDotesQueValen`) lleva los valores de su nivel; la
     * que no, queda inactiva (`Inactiva`) con los de su monstruo, y su amo pierde lo que le daba. Devuelve cómo queda cada una.
     */
    ponerMascotasAlDia(): EstadoDeLasMascotas {
        const pj = this.personajeCreacion;
        if ((pj.Companeros ?? []).length < 1 && (pj.Familiares ?? []).length < 1 && (pj.Monturas ?? []).length < 1)
            return {};
        const dotes = this.idsDotesQueValen();
        const actividad = () => [...(pj.Companeros ?? []), ...(pj.Familiares ?? []), ...(pj.Monturas ?? [])].map((m) => !!m?.Inactiva).join();
        const antes = actividad();
        this.actualizarMascotasPorNivel(dotes, true);
        // Lo que gana o pierde el amo con ella (Alerta y sus rangos varios, el vínculo), como al elegirla o quitarla.
        if (actividad() !== antes) {
            this.recalcularDerivadasPorCaracteristicas();
            this.recalcularDerivadasPorCombate();
        }
        return this.estadoDeLasMascotas(dotes);
    }

    /**
     * Cómo está cada mascota (la primera de cada clase) y, si está inactiva, por qué: el `motivo` de su fila, con las frases
     * de la API (con las dotes que tiene sin sus prerrequisitos, que no la abren).
     */
    private estadoDeLasMascotas(dotes: ReadonlySet<number>): EstadoDeLasMascotas {
        const estado: EstadoDeLasMascotas = {};
        const sinPrerrequisitos = new Set([...this.idsDotesDelPersonaje()].filter((id) => !dotes.has(id)));
        const companero = (this.personajeCreacion.Companeros ?? [])[0];
        if (companero)
            estado.companero = {
                nombre: `${companero.Nombre ?? ''}`.trim(), inactiva: !!companero.Inactiva,
                motivo: companero.Inactiva ? this.conSuAlineamiento(resolverFilaCompanero(companero, this.getEstadoCuposCompanero(), dotes, sinPrerrequisitos), companero, 'companero').motivo : '',
            };
        const familiar = (this.personajeCreacion.Familiares ?? [])[0];
        if (familiar)
            estado.familiar = {
                nombre: `${familiar.Nombre ?? ''}`.trim(), inactiva: !!familiar.Inactiva,
                motivo: familiar.Inactiva ? this.conSuAlineamiento(resolverFilaFamiliar(familiar, this.getEstadoCuposFamiliar(), dotes, sinPrerrequisitos), familiar, 'familiar').motivo : '',
            };
        const montura = (this.personajeCreacion.Monturas ?? [])[0];
        if (montura)
            estado.montura = {
                nombre: `${montura.Nombre ?? ''}`.trim(), inactiva: !!montura.Inactiva,
                motivo: montura.Inactiva ? this.resolverFilaDeLaMontura(montura, this.getEstadoCuposMontura(), dotes).motivo : '',
            };
        return estado;
    }

    /**
     * Las dotes del personaje que abren una fila de su mascota: las que tiene y puede usar, sin las que conserva sin sus
     * prerrequisitos (`Sin_prerrequisitos` de su ficha), las suspendidas (`Suspendida`: las elevadas tras una caída, LOE
     * pág. 39) ni las que ya no los cumplen (`dotesSinSusPrerrequisitos`, donde no cuenta «poder adquirir una mascota
     * nueva»: MJ pág. 87).
     */
    private idsDotesQueValen(): Set<number> {
        const sin = new Set(this.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
        const ids = new Set<number>();
        (this.personajeCreacion.DotesContextuales ?? []).forEach((d) => {
            if (doteQueSeUsa(d) && !sin.has(claveDeLaDoteContextual(d)))
                ids.add(toInt(d?.Dote?.Id));
        });
        (this.personajeCreacion.Dotes ?? []).forEach((item) => ids.add(toNumber((item as any)?.Id)));
        ids.delete(0);
        return ids;
    }

    /**
     * La fila de la mascota que ya tiene, con el alineamiento de su amo: si no cumple el que pide (los de su criatura o las
     * preferencias estrictas de su fila, `razonesAlineamientoMascota`, como la API), sin fila, con el motivo de que queda
     * inactiva (contrato: personajes.md, «La mascota y el alineamiento»). Sin alineamiento, como estaba.
     */
    private conSuAlineamiento(resuelta: FilaMascotaResuelta, mascota: CompaneroMonstruoDetalle | FamiliarMonstruoDetalle,
        tipo: TipoDeMascota): FilaMascotaResuelta {
        const alineamiento = `${this.personajeCreacion?.Alineamiento ?? ''}`.trim();
        // Sin un alineamiento que se entienda, como estaba (al guardar, la API lo juzga).
        if (!resuelta.fila || getAlineamientoBasicoIdPorNombre(alineamiento) <= 0)
            return resuelta;
        const requeridos = tipo === 'companero'
            ? (mascota as any)?.Alineamientos_requeridos?.Companero ?? []
            : (mascota as any)?.Alineamientos_requeridos?.Familiar ?? [];
        const sustantivo = tipo === 'companero' ? 'compañero' : 'familiar';
        const razones = razonesAlineamientoMascota(requeridos, [resuelta.fila], alineamiento, sustantivo);
        if (razones.length < 1)
            return resuelta;
        const textos = tipo === 'companero' ? TEXTOS_COMPANERO : TEXTOS_FAMILIAR;
        const porque = razones[0].replace(/\.$/, '');
        return {
            ...resuelta, fila: null, nivelTabla: 0, razones,
            motivo: `El ${textos.mascota} «${criaturaDeLaMascota(mascota)}»: ${minusculaInicial(porque)} (el personaje es ${alineamiento.toLowerCase()}): queda inactivo hasta que vuelva a cumplir.`,
        };
    }

    /** Si se puede juzgar la mascota: trae las filas de las listas de su monstruo (`Niveles_clase`). */
    private seJuzgaLaMascota(mascota: CompaneroMonstruoDetalle | FamiliarMonstruoDetalle): boolean {
        return (mascota?.Niveles_clase ?? []).length > 0;
    }

    /**
     * El familiar con las aptitudes de su tabla al nivel de su amo (y activo, si estaba inactivo). Sin su fila en la lista
     * (o sin la tabla), se queda como está: al guardar, la API dice por qué; con `desactivar`, queda inactivo, sin las
     * aptitudes de su tabla y sin lo que le daba a su amo (sus cifras, las de su criatura, al guardar).
     */
    private ponerFamiliarAlDia(familiar: FamiliarMonstruoDetalle, estado: EstadoCuposFamiliar, dotes: ReadonlySet<number>, desactivar = false): void {
        if ((this.progresionFamiliar?.Tablas ?? []).length < 1)
            return;
        const resuelta = this.conSuAlineamiento(resolverFilaFamiliar(familiar, estado, dotes), familiar, 'familiar');
        if (resuelta.fila) {
            delete familiar.Inactiva;
            this.ponerAptitudesFamiliar(familiar, resuelta.nivelTabla, estado.sinAptitudes);
            this.quitarLasCopiasDeMasDelFamiliar(familiar, resuelta.nivelTabla);
            return;
        }
        if (!desactivar || !this.seJuzgaLaMascota(familiar))
            return;
        this.ponerAptitudesFamiliar(familiar, 0, estado.sinAptitudes);
        familiar.Inactiva = true;
        this.quitarLoQueLeDaSuMascota('familiar');
    }

    /**
     * Las copias de una fila del familiar que se repite (`Repite_cada`: el *Conjuro de familiar* del familiar épico, MNE,
     * pág. 17, tabla 1-15) que pasan de las que le tocan a su `nivel` (al perder un nivel): se quitan, con su conjuro,
     * empezando por la de nivel más alto («Familiar (nivel 31)»), sean dotes ya elegidas o pendientes. Como la API
     * (`mascota_inactiva.quitar_las_copias_de_mas`). C3 de la revisión del máster de la 8k.
     */
    private quitarLasCopiasDeMasDelFamiliar(familiar: FamiliarMonstruoDetalle, nivel: number): void {
        const nivelDe = (origen: string | null | undefined): number => toInt(/\(nivel (\d+)/.exec(`${origen ?? ''}`)?.[1]);
        const veces = new Map<number, number>();
        (this.tablaDelFamiliar(familiar, nivel).tabla?.Aptitudes ?? [])
            .filter((a) => toInt(a?.Repite_cada) > 0 && toInt(a?.Dote?.Id) > 0 && (a?.Destinatario === 'amo' || a?.Destinatario === 'ambos'))
            .forEach((a) => veces.set(toInt(a.Dote!.Id), (veces.get(toInt(a.Dote!.Id)) ?? 0) + vecesDeLaAptitud(a, nivel)));
        veces.forEach((toca, idDote) => {
            const elegidas = (this.personajeCreacion.DotesContextuales ?? [])
                .filter((item) => toInt(item?.Dote?.Id) === idDote && esOrigenDelFamiliar((item?.Contexto as any)?.Origen))
                .map((item) => ({ origen: `${(item?.Contexto as any)?.Origen ?? ''}`, idExtra: toInt(item?.Contexto?.Id_extra), pendiente: null as DotePendienteState | null }));
            const porElegir = this.dotesPendientes
                .filter((p) => p.fuente === 'familiar' && p.estado !== 'resuelta' && toInt(p.soloDote?.Id) === idDote)
                .map((p) => ({ origen: `${p.origenFijo ?? ''}`, idExtra: 0, pendiente: p as DotePendienteState | null }));
            [...elegidas, ...porElegir]
                .sort((a, b) => nivelDe(b.origen) - nivelDe(a.origen))
                .slice(0, Math.max(0, elegidas.length + porElegir.length - toca))
                .forEach((copia) => {
                    if (copia.pendiente) {
                        this.dotesPendientes = this.dotesPendientes.filter((p) => p !== copia.pendiente);
                        return;
                    }
                    this.quitarDoteDeLaFicha(idDote, copia.idExtra, copia.origen);
                    // Y la pendiente ya resuelta de esa copia, para que no vuelva a contar como elegida.
                    this.dotesPendientes = this.dotesPendientes.filter((p) => !(p.fuente === 'familiar' && p.estado === 'resuelta'
                        && toInt(p.soloDote?.Id) === idDote && `${p.origenFijo ?? ''}` === copia.origen));
                });
        });
    }

    /** La tabla que sigue el familiar con su pseudoplantilla y su fila al nivel de su amo. */
    private tablaDelFamiliar(familiar: FamiliarMonstruoDetalle, nivel: number): TablaDelFamiliar {
        return tablaDelFamiliar(this.progresionFamiliar, toInt(familiar?.Plantilla?.Id), nivel);
    }

    /**
     * Las aptitudes de la tabla del familiar al nivel de su amo (`GET /familiares/progresion`), sin las que excluye su
     * pseudoplantilla ni las que excluye una aptitud del amo (`sinAptitudes`, de `EstadoMascota`): las del amo, al personaje
     * (con el extra «Familiar»; Alerta, como dote con origen «Familiar» y la nota de su tabla); las suyas, al familiar; y
     * fuera del familiar las que aún no le tocan. Devuelve lo que añade.
     */
    private ponerAptitudesFamiliar(familiar: FamiliarMonstruoDetalle, nivel: number,
        sinAptitudes: readonly number[] = []): AptitudesMascotaAgregadas {
        return this.ponerAptitudesMascota(familiar, {
            aptitudes: (monstruoTieneDote) => aptitudesFamiliarDelNivel(this.tablaDelFamiliar(familiar, nivel), monstruoTieneDote,
                sinAptitudes),
            esDotePropia: (item) => item?.Contexto?.['Entidad'] === 'personaje',
            extra: EXTRA_ESPECIAL_FAMILIAR,
            entidad: 'familiar',
            dotesDelAmo: (aptitud) => this.asegurarDoteDelAmoPorSuFamiliar(aptitud, nivel),
        });
    }

    /**
     * El compañero en la fila de la tabla de su nivel efectivo con el ajuste de su lista: la diferencia de Fuerza, Destreza
     * y armadura natural con la fila que llevaba (por sus DG adicionales; inactivo, ninguna), sus DG adicionales, sus trucos
     * y las aptitudes de ese nivel, y activo. Sin su fila en la lista (o sin la tabla), se queda como está: al guardar, la
     * API dice por qué; con `desactivar`, queda inactivo: sin lo de su fila (vale su monstruo), sin las aptitudes de su
     * tabla y sin lo que le daba a su amo.
     */
    private ponerCompaneroAlDia(companero: CompaneroMonstruoDetalle, estado: EstadoCuposCompanero, dotes: ReadonlySet<number>, desactivar = false): void {
        if ((this.progresionCompanero?.Bonos ?? []).length < 1)
            return;
        const resuelta = this.conSuAlineamiento(resolverFilaCompanero(companero, estado, dotes), companero, 'companero');
        if (!resuelta.fila && (!desactivar || !this.seJuzgaLaMascota(companero)))
            return;
        const anterior = companero.Inactiva
            ? bonosCompaneroDelNivel(null, 0)
            : bonosCompaneroPorDgAdicionales(this.progresionCompanero, toInt(companero?.Dg_adi));
        const nueva = resuelta.fila ? bonosCompaneroDelNivel(this.progresionCompanero, resuelta.nivelTabla) : bonosCompaneroDelNivel(null, 0);
        const caracteristicas = companero.Caracteristicas as Record<string, any>;
        if (caracteristicas) {
            caracteristicas['Fuerza'] = toNumber(caracteristicas['Fuerza']) + nueva.Fuerza_destreza - anterior.Fuerza_destreza;
            caracteristicas['Destreza'] = toNumber(caracteristicas['Destreza']) + nueva.Fuerza_destreza - anterior.Fuerza_destreza;
        }
        if (companero.Defensa)
            companero.Defensa.Armadura_natural = toNumber(companero.Defensa.Armadura_natural) + nueva.Armadura_natural - anterior.Armadura_natural;
        companero.Dg_adi = nueva.Dg_adicionales;
        companero.Trucos_adi = nueva.Trucos_adicionales;
        // Con menos DG, pierde las dotes elegidas y las mejoras de los que ya no tiene (contrato, «Al perder un nivel…»); con
        // menos trucos adicionales, los últimos que eligió (contrato, «Los trucos del compañero»).
        quitarLoDeLosDgQueNoTieneElCompanero(companero);
        quitarLosTrucosQueNoCaben(companero);
        conLaInteligenciaDeSuFila(companero, resuelta.fila);
        if (resuelta.fila) {
            delete companero.Inactiva;
            this.ponerAptitudesCompanero(companero, resuelta.nivelTabla, estado.sinAptitudes);
            return;
        }
        this.ponerAptitudesCompanero(companero, 0, estado.sinAptitudes);
        companero.Inactiva = true;
        this.quitarLoQueLeDaSuMascota('companero');
    }

    /**
     * Las aptitudes y la dote de la tabla del compañero a su nivel de la tabla (`GET /companeros/progresion`): las del amo,
     * al personaje (con el extra «Compañero animal»); las suyas, al compañero; y fuera del compañero las que aún no le
     * tocan. Una dote, si la cumple con las armas naturales de su monstruo y no la tiene ya; si no, su alternativa. Sin las
     * que excluye una aptitud del amo (`sinAptitudes`, de `EstadoMascota`: el explorador gnomo no comparte conjuros).
     * Devuelve lo que añade.
     */
    private ponerAptitudesCompanero(companero: CompaneroMonstruoDetalle, nivelTabla: number,
        sinAptitudes: readonly number[] = []): AptitudesMascotaAgregadas {
        this.conSuTipoDePrerrequisitos(companero);
        const armas = armasNaturalesDelCompanero(companero);
        return this.ponerAptitudesMascota(companero, {
            aptitudes: (monstruoTieneDote) => aptitudesCompaneroDelNivel(this.progresionCompanero, nivelTabla, {
                cumpleDote: (idDote) => {
                    const dote = this.doteDelCatalogo(idDote);
                    return !dote || cumpleArmasNaturalesDeLaDote(dote, armas);
                },
                monstruoTieneDote,
                sinAptitudes: new Set(sinAptitudes),
            }),
            esDotePropia: esDotePropiaDelCompanero,
            extra: EXTRA_ESPECIAL_COMPANERO,
            entidad: 'companero',
        });
    }

    /**
     * Lo común de `ponerAptitudesFamiliar` y `ponerAptitudesCompanero`: lo que da la tabla de la mascota a su nivel
     * (`aptitudes`, con las dotes que ya tiene su monstruo: las que no son suyas, `esDotePropia`). Las aptitudes del amo, al
     * personaje con el `extra` de la mascota (y fuera las que excluye una aptitud suya, `delAmoQueNo`: el explorador gnomo
     * no comparte conjuros, aunque las llevara de antes); las dotes del amo, con `dotesDelAmo` (Alerta, por el familiar); las
     * aptitudes de la mascota, a ella con su `entidad`; sus dotes adicionales, con el `extra` de origen; y fuera de la mascota
     * las aptitudes y las dotes suyas que aún no le tocan. Devuelve lo que añade.
     */
    private ponerAptitudesMascota<A extends MascotaAptitudNivel>(
        mascota: CompaneroMonstruoDetalle | FamiliarMonstruoDetalle,
        opciones: {
            aptitudes: (monstruoTieneDote: (idDote: number) => boolean) => AptitudesMascotaDelNivel<A>;
            esDotePropia: (item: { Contexto?: Record<string, any> | null; } | null | undefined) => boolean;
            extra: string;
            entidad: TipoDeMascota;
            dotesDelAmo?: (aptitud: A) => boolean;
        },
    ): AptitudesMascotaAgregadas {
        const aptitudes = opciones.aptitudes((idDote) => (mascota?.Dotes ?? [])
            .some((item) => toNumber(item?.Dote?.Id) === idDote && !opciones.esDotePropia(item)));
        const especialesAgregadosIds: number[] = [];
        aptitudes.delAmo.forEach((especial) => {
            if (this.asegurarEspecialDelVinculo(especial.Id, especial.Nombre, opciones.extra))
                especialesAgregadosIds.push(especial.Id);
        });
        if (aptitudes.delAmoQueNo.length > 0) {
            const excluidas = new Set(aptitudes.delAmoQueNo);
            const extra = normalizarTexto(opciones.extra);
            this.personajeCreacion.Claseas = (this.personajeCreacion.Claseas ?? []).filter((especial) =>
                !(excluidas.has(toInt(especial?.Id)) && normalizarTexto(especial?.Extra ?? '') === extra));
        }
        aptitudes.especiales.forEach((especial) => {
            if (this.asegurarEspecialMascota(mascota, especial.Id, especial.Nombre, opciones.entidad))
                especialesAgregadosIds.push(especial.Id);
        });
        const dotesDelAmo = opciones.dotesDelAmo;
        const dotesAgregadasIds = dotesDelAmo
            ? aptitudes.dotesDelAmo.filter((aptitud) => dotesDelAmo(aptitud)).map((aptitud) => toInt(aptitud.Dote?.Id))
            : [];
        aptitudes.dotes.forEach((dote) => {
            if (this.asegurarDoteMascota(mascota, dote.Id, dote.Nombre, opciones.extra))
                dotesAgregadasIds.push(dote.Id);
        });
        const tiene = new Set(aptitudes.especiales.map((especial) => especial.Id));
        const quitarEspeciales = new Set(aptitudes.especialesQueNo.filter((id) => !tiene.has(id)));
        const quitarDotes = new Set(aptitudes.dotesQueNo);
        mascota.Especiales = (mascota.Especiales ?? [])
            .filter((item) => !quitarEspeciales.has(toNumber((item?.Especial as any)?.Id)));
        // Las que eligió el compañero con sus DG (`Contexto.Dg`) no son de su tabla: no se quitan aquí.
        mascota.Dotes = (mascota.Dotes ?? [])
            .filter((item) => !(opciones.esDotePropia(item) && quitarDotes.has(toNumber(item?.Dote?.Id)) && dgDeLaDoteDelCompanero(item) < 1));
        return { especialesAgregadosIds, dotesAgregadasIds };
    }

    /**
     * El familiar y el compañero animal para `POST /personajes/add` (uno de cada, como el manual y el contrato: los
     * cupos no dejan elegir más). El familiar se monta con los datos de su amo. Las aptitudes de su vínculo, que el personaje lleva con el
     * extra «Familiar» o «Compañero animal», van también con la mascota.
     */
    construirMascotasParaGuardar(): PersonajeCreateMascotasDto {
        const mascotas: PersonajeCreateMascotasDto = {};
        const familiar = this.familiarParaGuardar();
        if (familiar)
            mascotas.familiar = familiar;

        const companero = this.companeroParaGuardar();
        if (companero)
            mascotas.companero = companero;

        const montura = this.monturaParaGuardar();
        if (montura)
            mascotas.montura = montura;
        return mascotas;
    }

    /**
     * El familiar en la forma del alta (`familiar`), o `undefined` sin él: con los PG y el ataque base de su amo (con su
     * bonificador épico; por defecto, los del personaje: `vidaAmo` para otros) y la fila de su tabla al nivel de su amo. Lo usan el alta y las
     * pantallas de la sesión (`MotorDesdeFichaService.cuerpoDelMotor`), que ponen en la ficha lo que cambia al subir.
     */
    familiarParaGuardar(opciones: { vidaAmo?: number; } = {}): PersonajeCreateFamiliarDto | undefined {
        const familiar = (this.personajeCreacion.Familiares ?? [])[0];
        if (!familiar)
            return undefined;
        const nivel = this.getEstadoCuposFamiliar().nivelEfectivo;
        return construirFamiliarParaGuardar(familiar, {
            vida: opciones.vidaAmo ?? toNumber(this.personajeCreacion.Vida),
            // El de su amo con el bonificador épico de ataque (tanda 8b; la API, `familiar.amo_de`): el de un amo épico lo incluye.
            ataqueBase: this.ataqueBaseParaPrerrequisitos(),
            salvacionesBase: this.resolverSalvacionesBaseClase(),
            habilidades: (this.personajeCreacion.Habilidades ?? [])
                .filter((habilidad) => !habilidad?.Custom && toNumber(habilidad?.Id) > 0 && toNumber(habilidad?.Rangos) > 0)
                .map((habilidad) => ({
                    idHabilidad: toNumber(habilidad.Id),
                    idExtra: idExtraHabilidadParaGuardar(habilidad),
                    rangos: toNumber(habilidad.Rangos),
                })),
        }, this.tablaDelFamiliar(familiar, nivel));
    }

    /**
     * El compañero animal en la forma del alta (`companero`), o `undefined` sin él. Lo usan el alta y las pantallas de la
     * sesión (`MotorDesdeFichaService.cuerpoDelMotor`), que ponen en la ficha lo que cambia al subir de nivel.
     */
    companeroParaGuardar(): PersonajeCreateCompaneroDto | undefined {
        const companero = (this.personajeCreacion.Companeros ?? [])[0];
        return companero
            ? construirCompaneroParaGuardar(this.conElDadoDeSusDgAdicionales(companero, this.progresionCompanero),
                this.idsDelVinculo(EXTRA_ESPECIAL_COMPANERO), (id) => this.doteDelCatalogo(id))
            : undefined;
    }

    /** Las aptitudes que el personaje lleva por su mascota (con el extra «Familiar» o «Compañero animal»). */
    private idsDelVinculo(extra: string): number[] {
        return (this.personajeCreacion.Claseas ?? [])
            .filter((especial) => normalizarTexto(especial?.Extra ?? '') === normalizarTexto(extra))
            .map((especial) => toNumber(especial?.Id))
            .filter((id) => id > 0);
    }

    /** El compañero del personaje: el del catálogo, con su nombre y los bonos de la fila de la tabla que le toca. */
    private clonarCompaneroParaPersonaje(
        companero: CompaneroMonstruoDetalle,
        nombrePersonalizado: string,
        bonos: CompaneroBonosNivel
    ): CompaneroMonstruoDetalle {
        const nombreVisible = `${nombrePersonalizado ?? ''}`.trim();
        const caracteristicas = {
            ...(companero?.Caracteristicas ?? {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            }),
        };
        const defensa = {
            ...(companero?.Defensa ?? {
                Ca: 0,
                Toque: 0,
                Desprevenido: 0,
                Armadura_natural: 0,
                Reduccion_dano: '',
                Resistencia_conjuros: '',
                Resistencia_elemental: '',
            }),
        };

        caracteristicas.Fuerza = toNumber(caracteristicas.Fuerza) + toNumber(bonos?.Fuerza_destreza);
        caracteristicas.Destreza = toNumber(caracteristicas.Destreza) + toNumber(bonos?.Fuerza_destreza);
        defensa.Armadura_natural = toNumber(defensa.Armadura_natural) + toNumber(bonos?.Armadura_natural);

        return {
            ...companero,
            Nombre: nombreVisible.length > 0 ? nombreVisible : `${companero?.Nombre ?? ''}`.trim(),
            Plantilla: {
                Id: Math.max(0, toInt(companero?.Plantilla?.Id)),
                Nombre: `${companero?.Plantilla?.Nombre ?? ''}`.trim(),
            },
            Caracteristicas: caracteristicas,
            Defensa: defensa,
            Dg_adi: toNumber(bonos?.Dg_adicionales),
            Trucos_adi: toNumber(bonos?.Trucos_adicionales),
            Especiales: [...(companero?.Especiales ?? [])],
            Dotes: [...(companero?.Dotes ?? [])],
            // Las de su monstruo, para contar las que le tocan elegir; y el límite de Inteligencia de su tipo (sus mejoras).
            Dotes_monstruo: [...(companero?.Dotes ?? [])],
            Limite_inteligencia_tipo: toInt(this.buscarTipoCriaturaPorId(toNumber(companero?.Tipo?.Id))?.Limite_inteligencia),
            Mejoras: [],
            // Los que trae entrenados su monstruo; los adicionales se eligen después (contrato: «Los trucos del compañero»).
            Trucos: trucosDeSuMonstruo(companero),
        };
    }

    /** La dote del catálogo con ese id, si está cargada. */
    doteDelCatalogo(idDote: number): Dote | undefined {
        return (this.catalogoDotes ?? []).find((item) => toNumber(item?.Id) === idDote);
    }

    private crearDotePlaceholder(idDote: number, nombre: string): Dote {
        return {
            Id: idDote,
            Nombre: nombre,
            Descripcion: '',
            Beneficio: '',
            Normal: '',
            Especial: '',
            Manual: { Id: 0, Nombre: 'No especificado', Pagina: 0 },
            Tipos: [],
            Repetible: 0,
            Repetible_distinto_extra: 0,
            Repetible_comb: 0,
            Comp_arma: 0,
            Oficial: true,
            Extras_soportados: {
                Extra_arma: 0,
                Extra_armadura_armaduras: 0,
                Extra_armadura_escudos: 0,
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
            Extras_de_todo_el_catalogo: {
                Armas: false,
                Armaduras: false,
                Escuelas: false,
                Habilidades: false,
            },
            Modificadores: {},
            Prerrequisitos: {},
        };
    }

    /**
     * Una dote que el amo gana con su familiar (Alerta), con el origen «Familiar» y la nota de su tabla; `false` si ya la
     * tiene. La de una fila que se repite (`Repite_cada`: el *Conjuro de familiar* del familiar épico, al 21 y cada 10;
     * tanda 8k), tantas copias como veces la gana a su `nivel` (`vecesDeLaAptitud`), cada una con el nivel en que la gana en
     * su origen; si la dote pide un extra (el conjuro que conoce), cada copia que falta queda como dote pendiente de esa
     * dote sola (`fuente` «familiar»), y el amo elige su extra en el selector de dotes, como las demás.
     */
    private asegurarDoteDelAmoPorSuFamiliar(aptitud: FamiliarAptitudNivel, nivel: number): boolean {
        const idDote = toInt(aptitud?.Dote?.Id);
        const nombre = `${aptitud?.Dote?.Nombre ?? ''}`.trim();
        if (idDote <= 0)
            return false;
        const dote = this.doteDelCatalogo(idDote) ?? this.crearDotePlaceholder(idDote, nombre);
        if (toInt(aptitud?.Repite_cada) > 0)
            return this.asegurarCopiasDelFamiliar(aptitud, dote, nivel);
        const yaExiste = (this.personajeCreacion.DotesContextuales ?? []).some((item) => toNumber(item?.Dote?.Id) === idDote)
            || (this.personajeCreacion.Dotes ?? []).some((item) =>
                toNumber((item as Record<string, any>)?.['Id']) === idDote
                || (nombre.length > 0 && normalizarTexto(item?.Nombre ?? '') === normalizarTexto(nombre)));
        if (yaExiste)
            return false;
        const origen = origenDeDoteDelFamiliar(aptitud?.Nota);
        if (!this.agregarDoteAlPersonaje(dote, origen, 0, 'No aplica'))
            return false;
        this.aplicarModificadoresDote(dote, origen, 0, 'No aplica');
        return true;
    }

    /** Las copias que faltan de una dote de una fila del familiar que se repite (`asegurarDoteDelAmoPorSuFamiliar`). */
    private asegurarCopiasDelFamiliar(aptitud: FamiliarAptitudNivel, dote: Dote, nivel: number): boolean {
        const idDote = toInt(dote?.Id);
        const tiene = (this.personajeCreacion.DotesContextuales ?? []).filter((item) => toNumber(item?.Dote?.Id) === idDote
            && esOrigenDelFamiliar((item?.Contexto as any)?.Origen)).length;
        const porElegir = this.dotesPendientes.filter((p) => p.fuente === 'familiar' && p.estado !== 'resuelta'
            && toInt(p.soloDote?.Id) === idDote).length;
        const veces = vecesDeLaAptitud(aptitud, nivel);
        let agregada = false;
        for (let vez = tiene + porElegir; vez < veces; vez++) {
            const origen = origenDeDoteDelFamiliar(aptitud?.Nota, toInt(aptitud.Nivel) + vez * toInt(aptitud.Repite_cada));
            if (doteAdmiteExtra(dote)) {
                this.dotesPendientes.push({
                    ...this.crearDotePendiente('familiar', origen, null),
                    soloDote: { Id: idDote, Nombre: `${dote?.Nombre ?? ''}`.trim() },
                    soloDotePor: 'la que le da su familiar',
                    origenFijo: origen,
                });
                continue;
            }
            if (this.agregarDoteAlPersonaje(dote, origen, 0, 'No aplica')) {
                this.aplicarModificadoresDote(dote, origen, 0, 'No aplica');
                agregada = true;
            }
        }
        return agregada;
    }

    /**
     * Una aptitud del amo por su mascota (el vínculo y compartir conjuros del compañero; compartir conjuros, el vínculo de
     * empatía, comunicarse con su amo y escudriñar del familiar), con el extra de la mascota («Familiar», «Compañero
     * animal»); `false` si ya la tiene.
     */
    private asegurarEspecialDelVinculo(idEspecial: number, nombre: string, extra: string): boolean {
        const nombreEspecial = `${nombre ?? ''}`.trim();
        const duplicado = (this.personajeCreacion.Claseas ?? []).some((especial) =>
            (toNumber(especial?.Id) === toNumber(idEspecial) || normalizarTexto(especial?.Nombre ?? '') === normalizarTexto(nombreEspecial))
            && normalizarTexto(especial?.Extra ?? '') === normalizarTexto(extra)
        );
        if (duplicado)
            return false;
        this.personajeCreacion.Claseas.push({
            Id: toNumber(idEspecial),
            Id_extra: 0,
            Nombre: nombreEspecial,
            Extra: extra,
        });
        return true;
    }

    /**
     * Una aptitud de la mascota por su nivel (Evasión y Devoción del compañero; evasión mejorada, transmitir conjuros de
     * toque o la resistencia a conjuros del familiar), con su `entidad` en el contexto; `false` si ya la tiene.
     */
    private asegurarEspecialMascota(mascota: CompaneroMonstruoDetalle | FamiliarMonstruoDetalle, idEspecial: number, nombre: string,
        entidad: TipoDeMascota): boolean {
        const nombreEspecial = `${nombre ?? ''}`.trim();
        const especiales = Array.isArray(mascota?.Especiales) ? [...mascota.Especiales] : [];
        const duplicado = especiales.some((item) =>
            toNumber((item as any)?.Especial?.Id) === idEspecial
            || normalizarTexto((item as any)?.Especial?.Nombre ?? '') === normalizarTexto(nombreEspecial)
        );
        if (duplicado)
            return false;

        especiales.push({
            Especial: {
                Id: idEspecial,
                Nombre: nombreEspecial,
                Descripcion: '',
                Manual: { Id: 0, Nombre: 'No especificado', Pagina: 0 },
                Id_posicion: 0,
                Orden: 0,
                Tiene_prerrequisitos: false,
                Oficial: true,
            } as any,
            Contexto: {
                Entidad: entidad,
            },
        });
        mascota.Especiales = especiales;
        return true;
    }

    /** Una dote adicional de la mascota por su nivel (Ataque múltiple del compañero), con su `origen`; `false` si ya la tiene. */
    private asegurarDoteMascota(mascota: CompaneroMonstruoDetalle | FamiliarMonstruoDetalle, idDote: number, nombre: string, origen: string): boolean {
        const dote = this.doteDelCatalogo(idDote)
            ?? this.crearDotePlaceholder(idDote, `${nombre ?? ''}`.trim());
        const dotes = Array.isArray(mascota?.Dotes) ? [...mascota.Dotes] : [];
        const duplicado = dotes.some((item) => toNumber(item?.Dote?.Id) === idDote);
        if (duplicado)
            return false;
        dotes.push({
            Dote: dote,
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: toNumber(this.personajeCreacion?.Id),
                Extra: origen,
                Id_extra: 0,
                Origen: origen,
            } as any,
        });
        mascota.Dotes = dotes;
        return true;
    }

    private construirOrigenDoteDesdePendiente(pendiente: DotePendienteState): string {
        // La que sustituye a una dote quitada al corregir la ficha va en su mismo hueco, con su origen.
        if (`${pendiente?.origenFijo ?? ''}`.trim())
            return `${pendiente.origenFijo}`.trim();
        if (pendiente.fuente === 'nivel') {
            const nivelProgresion = Math.max(0, toInt(pendiente?.nivelProgresion));
            if (nivelProgresion > 0)
                return origenDotePorNivelDePersonaje(nivelProgresion);
        }

        const prefijos: Record<DoteFuentePendiente, string> = {
            nivel: ORIGEN_DOTE_POR_NIVEL,
            adicional: ORIGEN_DOTE_ADICIONAL,
            epica: 'Dote adicional épica',
            raza: ORIGEN_DOTE_ADICIONAL_DE_RAZA,
            raza_dg: 'DGs de raza',
            companero: 'Compañero animal',
            familiar: ORIGEN_DOTE_FAMILIAR,
            montura: this.getTextosDeLaMascota('montura').etiqueta,
        };
        const prefijo = prefijos[pendiente.fuente] ?? ORIGEN_DOTE_ADICIONAL;
        const origen = `${pendiente?.origen ?? ''}`.trim();
        const base = origen.length > 0 ? `${prefijo}: ${origen}` : prefijo;
        const numero = this.numeroDotePendiente(pendiente);
        return numero > 1 ? `${base} (${numero})` : base;
    }

    /**
     * El puesto de la dote pendiente entre las que comparten fuente y origen (los dos DG raciales de un ogro, las dotes
     * adicionales de una raza, dos especiales con dote del mismo nivel), por orden de creación. Así cada una lleva un
     * origen propio y estable («DGs de raza: Ogro (2)»): la ficha guarda una dote repetible por dote, extra y origen, y
     * dos iguales con el mismo origen se juntarían en una. Las pendientes no se borran al resolverse, así que el número
     * no cambia.
     */
    private numeroDotePendiente(pendiente: DotePendienteState): number {
        const hermanas = this.dotesPendientes
            .filter((item) => item.fuente === pendiente.fuente
                && `${item.origen ?? ''}`.trim() === `${pendiente.origen ?? ''}`.trim()
                && toInt(item.nivelProgresion) === toInt(pendiente.nivelProgresion))
            .sort((a, b) => toNumber(a.id) - toNumber(b.id));
        return Math.max(1, hermanas.findIndex((item) => toNumber(item.id) === toNumber(pendiente.id)) + 1);
    }

    private resolverExtraTextoDote(dote: Dote, idExtra: number, extraSeleccionado: string,
        sujeto: SujetoDeDotes = this.dotesDelSujetoDeLaPendiente(null), armaNatural = false): string {
        const requiereExtra = doteAdmiteExtra(dote);
        if (!requiereExtra)
            return 'No aplica';

        const id = Math.max(0, toNumber(idExtra));
        if (id > 0) {
            const extra = this.resolverExtrasDisponiblesDote(dote, sujeto)
                .find((item) => esLaOpcionDeExtra(item, id, armaNatural));
            if (extra)
                return `${extra?.Nombre ?? ''}`.trim();
        }

        const extraTexto = `${extraSeleccionado ?? ''}`.trim();
        return extraTexto.length > 0 ? extraTexto : 'No aplica';
    }

    private agregarDoteAlPersonaje(dote: Dote, origen: string, idExtra: number, extraTexto: string, armaNatural = false,
        nivelEspacioConjuro: number | null = null): boolean {
        const nombre = `${dote?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return false;
        const extra = `${extraTexto ?? ''}`.trim() || 'No aplica';
        const idExtraNormalizado = Math.max(0, toNumber(idExtra));
        const origenNormalizado = `${origen ?? ''}`.trim();

        const duplicadaLegacy = (this.personajeCreacion.Dotes ?? []).some((item) =>
            normalizarTexto(item?.Nombre ?? '') === normalizarTexto(nombre)
            && normalizarTexto(item?.Extra ?? '') === normalizarTexto(extra)
            && normalizarTexto(item?.Origen ?? '') === normalizarTexto(origenNormalizado)
        );
        let agregadoLegacy = false;
        if (!duplicadaLegacy) {
            this.personajeCreacion.Dotes.push({
                Nombre: nombre,
                Descripcion: `${dote?.Descripcion ?? ''}`.trim(),
                Beneficio: `${dote?.Beneficio ?? ''}`.trim(),
                Pagina: toNumber(dote?.Manual?.Pagina),
                Extra: extra,
                Origen: origenNormalizado,
            });
            agregadoLegacy = true;
        }

        const idDote = toNumber(dote?.Id);
        let agregadoContextual = false;
        if (idDote > 0) {
            const duplicadaContextual = (this.personajeCreacion.DotesContextuales ?? []).some((item) =>
                toNumber(item?.Dote?.Id) === idDote
                && toNumber(item?.Contexto?.Id_extra) === idExtraNormalizado
                && (item?.Contexto?.Extra_arma_natural === true) === armaNatural
                && nivelEspacioConjuroDe(item) === nivelEspacioConjuro
                && normalizarTexto((item?.Contexto as any)?.Origen ?? '') === normalizarTexto(origenNormalizado)
            );
            if (!duplicadaContextual) {
                this.personajeCreacion.DotesContextuales.push({
                    Dote: dote,
                    Contexto: {
                        Entidad: 'personaje',
                        Id_personaje: toNumber(this.personajeCreacion?.Id),
                        Extra: extra,
                        Id_extra: idExtraNormalizado,
                        Origen: origenNormalizado,
                        ...(armaNatural && idExtraNormalizado > 0 ? { Extra_arma_natural: true } : {}),
                        ...(nivelEspacioConjuro !== null && idExtraNormalizado > 0 ? { Nivel_espacio_conjuro: nivelEspacioConjuro } : {}),
                    },
                });
                agregadoContextual = true;
            }
        }
        if (agregadoContextual)
            this.sincronizarDotesDerivadas();
        if (agregadoContextual && daTipoOSubtipos(dote))
            this.ponerAlDiaLaIdentidadGanada();

        return agregadoLegacy || agregadoContextual;
    }

    /**
     * Sin `destino`, los modificadores van directos al personaje (dotes de nivel y de plantilla). Con él, las
     * características y las habilidades van a lo que está montando el recálculo de las ventajas.
     */
    private aplicarModificadoresDote(dote: Dote, _origen: string, idExtra: number, extraTexto: string, destino?: DestinoModificadoresDote): void {
        const origen = `Dote: ${`${dote?.Nombre ?? ''}`.trim() || 'Sin nombre'}`;
        const mods = (dote?.Modificadores ?? {}) as Record<string, any>;
        const get = (clave: string): number => toNumber(mods?.[clave]);
        const caracteristicasVarios = destino?.caracteristicasVarios ?? this.personajeCreacion.CaracteristicasVarios;

        CARACTERISTICAS.forEach((key) => {
            const valor = get(key);
            if (valor === 0)
                return;
            (caracteristicasVarios[key] ?? []).push({
                valor,
                origen,
            });
        });

        const aplicarSalvacion = (tipo: SalvacionKey, clave: string) => {
            const valor = get(clave);
            if (valor === 0)
                return;
            this.personajeCreacion.Salvaciones[tipo].modsVarios.push({
                valor,
                origen,
            });
        };
        aplicarSalvacion('fortaleza', 'Fortaleza');
        aplicarSalvacion('reflejos', 'Reflejos');
        aplicarSalvacion('voluntad', 'Voluntad');
        // Las que solo cuentan en un caso (Cuerpo fortalecido por el incarnum: +4 a Fortaleza contra el daño masivo): se
        // guardan con su condición y no se suman, como las de los raciales.
        (dote?.Salvaciones_condicionales ?? []).forEach((item) =>
            this.registrarSalvacionPorId(item?.Id_salvacion, item?.Cantidad, origen, toNullableText(item?.Condicion)));

        const iniciativa = get('Iniciativa');
        if (iniciativa !== 0) {
            this.personajeCreacion.Iniciativa_varios.push({
                Valor: iniciativa,
                Origen: origen,
            });
        }

        const presa = get('Presa');
        if (presa !== 0) {
            this.personajeCreacion.Presa_varios.push({
                Valor: presa,
                Origen: origen,
            });
        }

        const bonusHabilidad = get('Habilidad');
        if (bonusHabilidad !== 0)
            this.aplicarModificadorHabilidadDesdeDote(dote, bonusHabilidad, origen, idExtra, extraTexto, destino?.bonosHabilidades);

        // Las habilidades que mejora la dote (`Habilidades_otorgadas`: Alerta, +2 a Avistar y a Escuchar; MJ cap. 5).
        (dote?.Habilidades_otorgadas ?? []).forEach((otorgada) => {
            const valor = toInt(otorgada?.Rangos);
            if (valor === 0)
                return;
            const { habilidad, sinHueco } = this.habilidadQueNombra(otorgada, toBoolean(otorgada?.Custom));
            if (habilidad)
                this.sumarBonoHabilidad(habilidad, valor, origen, destino?.bonosHabilidades, sinHueco);
        });
    }

    /** Un bono a una habilidad: al destino del recálculo de las ventajas, si lo hay, o directo a la habilidad. */
    private sumarBonoHabilidad(
        objetivo: Personaje['Habilidades'][number],
        valor: number,
        origen: string,
        bonosHabilidades?: Record<ClaveHabilidad, HabilidadBonoVario[]>,
        sinHueco: string | null = null,
    ): void {
        if (bonosHabilidades) {
            this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(objetivo), valor, origen, undefined, sinHueco);
            return;
        }
        const bonos = Array.isArray(objetivo.Bonos_varios) ? [...objetivo.Bonos_varios] : [];
        bonos.push({ valor, origen, ...(sinHueco ? { sin_hueco: sinHueco } : {}) });
        objetivo.Bonos_varios = bonos;
        objetivo.Rangos_varios = sumaDeBonosVarios(bonos);
        objetivo.Varios = textoDeBonosVarios(bonos);
    }

    private aplicarModificadorHabilidadDesdeDote(
        dote: Dote,
        valor: number,
        origen: string,
        idExtra: number,
        extraTexto: string,
        bonosHabilidades?: Record<ClaveHabilidad, HabilidadBonoVario[]>
    ): void {
        const requiereExtraHabilidad = toBoolean(dote?.Extras_soportados?.Extra_habilidad);
        const idObjetivo = requiereExtraHabilidad ? Math.max(0, toNumber(idExtra)) : 0;
        const extraNorm = normalizarTexto(extraTexto ?? '');

        // El extra de habilidad de una dote (Soltura con una habilidad) es una habilidad del catálogo, no una personalizada.
        const objetivo = requiereExtraHabilidad ? this.buscarHabilidadDelPersonaje(idObjetivo, extraNorm, false) : null;
        if (!objetivo)
            return;
        this.sumarBonoHabilidad(objetivo, valor, origen, bonosHabilidades);
    }

    aplicarIdiomasAutomaticos(origen: string, idiomas: IdiomaDetalle[]): IdiomaDetalle[] {
        const agregados: IdiomaDetalle[] = [];
        const origenNormalizado = `${origen ?? ''}`.trim();
        const existentes = new Set(
            (this.personajeCreacion.Idiomas ?? [])
                .map((idioma) => normalizarTexto(idioma?.Nombre ?? ''))
                .filter((nombre) => nombre.length > 0)
        );

        const idiomaLista = Array.isArray(idiomas)
            ? idiomas
            : (idiomas && typeof idiomas === 'object' ? Object.values(idiomas as any) : []);
        idiomaLista.forEach((idiomaRaw: any) => {
            const nombre = `${idiomaRaw?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;

            const nombreNorm = normalizarTexto(nombre);
            if (existentes.has(nombreNorm))
                return;

            const idioma = {
                Nombre: nombre,
                Descripcion: `${idiomaRaw?.Descripcion ?? ''}`.trim(),
                Secreto: !!idiomaRaw?.Secreto,
                Oficial: idiomaRaw?.Oficial !== false,
                Origen: origenNormalizado.length > 0 ? origenNormalizado : undefined,
            };
            this.personajeCreacion.Idiomas.push(idioma);
            this.agregarIdiomaABaseVentajas(idioma);
            existentes.add(nombreNorm);
            agregados.push(idiomaRaw);
        });
        return agregados;
    }

    getEspecialidadMagicaPendiente(clase: Clase, nivelAplicado: number): EspecialidadMagicaPendiente | null {
        const nivel = Math.max(0, toInt(nivelAplicado));
        if (nivel !== 1)
            return null;
        // Un nivel de sustitución que no deja especializarse (`escuela`: el mago elfo y el replicante de 1.er nivel).
        if (clase?.Conjuros?.Arcanos && quitaLaEscuela(clase, this.sustitucionesTomadasDe(clase), nivel))
            return null;
        const escuelaFija = clase?.Conjuros?.Arcanos ? (clase?.Conjuros?.Escuela_especialista ?? null) : null;
        const puedeElegir = toBoolean(clase?.Conjuros?.puede_elegir_especialidad);
        if (!puedeElegir && !escuelaFija)
            return null;

        const requiereArcano = !!clase?.Conjuros?.Arcanos;
        const requierePsionico = puedeElegir && !!clase?.Conjuros?.Psionicos;
        if (!requiereArcano && !requierePsionico)
            return null;

        return {
            requiereArcano,
            requierePsionico,
            escuelaFija,
        };
    }

    /**
     * La escuela fija de la clase en el catálogo de escuelas (para sus escuelas prohibidas, `Prohibidas_al_especializarse`);
     * `null` si el catálogo no la tiene.
     */
    /**
     * Sin especialización arcana: generalista, sin escuelas prohibidas. El mago que no se especializa y el nivel de
     * sustitución que se la quita (`escuela`).
     */
    private quitarLaEspecializacionArcana(): void {
        this.personajeCreacion.Escuela_especialista = { Nombre: 'Cualquiera', Calificativo: 'Cualquiera' };
        this.personajeCreacion.Escuelas_prohibidas = [];
    }

    escuelaFijaEnCatalogo(pendiente: EspecialidadMagicaPendiente | null, escuelasCatalogo: EscuelaConjuros[]): EscuelaConjuros | null {
        const id = toInt(pendiente?.escuelaFija?.Id);
        return id > 0 ? (escuelasCatalogo ?? []).find((escuela) => toInt(escuela?.Id) === id) ?? null : null;
    }

    aplicarEspecialidadMagicaClase(
        clase: Clase,
        nivelAplicado: number,
        seleccion: EspecialidadMagicaSeleccion,
        escuelasCatalogo: EscuelaConjuros[],
        disciplinasCatalogo: DisciplinaConjuros[]
    ): { aplicado: boolean; razon?: string; } {
        const pendiente = this.getEspecialidadMagicaPendiente(clase, nivelAplicado);
        if (!pendiente)
            return { aplicado: true };

        if (pendiente.requiereArcano) {
            const arcana = seleccion?.arcana;
            const especializar = !!pendiente.escuelaFija || toBoolean(arcana?.especializar);
            if (!especializar) {
                this.quitarLaEspecializacionArcana();
            } else {
                const escuelasEspecializables = this.obtenerCatalogoEscuelasEspecializables(escuelasCatalogo);
                const idEspecialista = pendiente.escuelaFija ? toInt(pendiente.escuelaFija.Id) : toInt(arcana?.escuelaEspecialistaId);
                const escuelaEspecialista = pendiente.escuelaFija
                    ? this.escuelaFijaEnCatalogo(pendiente, escuelasCatalogo)
                    : escuelasEspecializables.find((escuela) => toNumber(escuela?.Id) === idEspecialista);
                if (!escuelaEspecialista) {
                    return {
                        aplicado: false,
                        razon: pendiente.escuelaFija
                            ? `No se encuentra la escuela ${pendiente.escuelaFija.Nombre} en el catálogo de escuelas.`
                            : 'Debes seleccionar una escuela válida para especializarte.',
                    };
                }

                const prohibibles = escuelasProhibibles(escuelasEspecializables, idEspecialista);
                const idsProhibidas = Array.from(new Set(
                    (arcana?.escuelasProhibidasIds ?? [])
                        .map((id) => toInt(id))
                        .filter((id) => id > 0 && id !== idEspecialista)
                ));
                const prohibidasSeleccionadas = prohibibles
                    .filter((escuela) => idsProhibidas.includes(toNumber(escuela?.Id)));
                const prohibidasRequeridas = prohibidasAlEspecializarse(escuelaEspecialista);
                if (prohibidasSeleccionadas.length !== prohibidasRequeridas) {
                    return {
                        aplicado: false,
                        razon: prohibidasRequeridas === 1
                            ? 'Debes seleccionar exactamente 1 escuela prohibida.'
                            : `Debes seleccionar exactamente ${prohibidasRequeridas} escuelas prohibidas.`,
                    };
                }

                this.personajeCreacion.Escuela_especialista = {
                    Nombre: `${escuelaEspecialista?.Nombre ?? ''}`.trim() || 'Cualquiera',
                    Calificativo: `${escuelaEspecialista?.Nombre_especial ?? ''}`.trim()
                        || `${escuelaEspecialista?.Nombre ?? ''}`.trim()
                        || 'Cualquiera',
                };
                this.personajeCreacion.Escuelas_prohibidas = prohibidasSeleccionadas.map((escuela) => ({
                    Nombre: `${escuela?.Nombre ?? ''}`.trim(),
                }));
            }
        }

        if (pendiente.requierePsionico) {
            const psionica = seleccion?.psionica;
            const disciplinasEspecializables = this.obtenerCatalogoDisciplinasEspecializables(disciplinasCatalogo);
            const idEspecialista = toInt(psionica?.disciplinaEspecialistaId);
            const idProhibida = toInt(psionica?.disciplinaProhibidaId);
            const disciplinaEspecialista = disciplinasEspecializables
                .find((disciplina) => toNumber(disciplina?.Id) === idEspecialista);
            if (!disciplinaEspecialista) {
                return {
                    aplicado: false,
                    razon: 'Debes seleccionar una disciplina válida para especializarte.',
                };
            }
            const requiereProhibida = prohibidasAlEspecializarse(disciplinaEspecialista) > 0;
            const disciplinaProhibida = requiereProhibida
                ? disciplinasEspecializables.find((disciplina) =>
                    toNumber(disciplina?.Id) === idProhibida && idProhibida !== idEspecialista) ?? null
                : null;
            if (requiereProhibida && !disciplinaProhibida) {
                return {
                    aplicado: false,
                    razon: 'Debes seleccionar una disciplina prohibida distinta a la especialista.',
                };
            }

            this.personajeCreacion.Disciplina_especialista = {
                Nombre: `${disciplinaEspecialista?.Nombre ?? ''}`.trim() || 'Ninguna',
                Calificativo: `${disciplinaEspecialista?.Nombre_especial ?? ''}`.trim()
                    || `${disciplinaEspecialista?.Nombre ?? ''}`.trim()
                    || 'Ninguna',
            };
            this.personajeCreacion.Disciplina_prohibida = `${disciplinaProhibida?.Nombre ?? ''}`.trim() || 'Ninguna';
            // Se elige con la clase ya puesta: las habilidades de clase de la disciplina entran ahora.
            this.anotarHabilidadesDeClase(origenDeClase(clase?.Nombre), this.asegurarHabilidadesDeClase(this.habilidadesDeSuDisciplina(clase)));
        }

        return { aplicado: true };
    }

    refrescarSesionConjurosPorEspecialidad(): void {
        if (!this.estadoFlujo.conjuros.activa)
            return;

        const entradasActuales = this.estadoFlujo.conjuros.entradas ?? [];
        const entradasRecalculadas: ConjurosSesionStateEntrada[] = [];
        const avisos: string[] = [];

        entradasActuales.forEach((entradaActual) => {
            // Las de los conocidos de más de una dote, abajo, con lo elegido de nuevo.
            if (toInt(entradaActual?.idDote) > 0)
                return;
            const idClase = toNumber(entradaActual?.claseObjetivo?.id);
            const nombreClase = `${entradaActual?.claseObjetivo?.nombre ?? ''}`.trim();
            const claseObjetivo = this.catalogoClases.find((clase) =>
                (idClase > 0 && toNumber(clase?.Id) === idClase)
                || (nombreClase.length > 0 && normalizarTexto(clase?.Nombre ?? '') === normalizarTexto(nombreClase))
            ) ?? null;

            if (!claseObjetivo) {
                avisos.push(`No se pudo recalcular conjuros para ${nombreClase || 'clase desconocida'}.`);
                entradasRecalculadas.push({ ...entradaActual });
                return;
            }

            const recalculo = this.crearEntradaSesionConjuros(
                claseObjetivo,
                `${entradaActual?.origen ?? ''}`.trim(),
                toNumber(entradaActual?.nivelLanzadorPrevio),
                toNumber(entradaActual?.nivelLanzadorActual)
            );
            if (!recalculo.entrada) {
                avisos.push(...(recalculo.avisos ?? []));
                entradasRecalculadas.push({ ...entradaActual });
                return;
            }

            avisos.push(...(recalculo.avisos ?? []));
            entradasRecalculadas.push(recalculo.entrada);
        });

        this.estadoFlujo.conjuros = {
            ...this.estadoFlujo.conjuros,
            activa: entradasRecalculadas.length > 0,
            indiceEntradaActual: 0,
            entradas: entradasRecalculadas,
            avisos: [
                ...(this.estadoFlujo.conjuros.avisos ?? []),
                ...avisos,
            ],
        };
        this.abrirConjurosDeDotesEnLaSesion(this.estadoFlujo.conjuros.returnStep);
    }

    aplicarSiguienteNivelClase(
        clase: Clase,
        seleccionesOpcionales: SeleccionOpcionalesClase | null = null,
        seleccionesDominios: SeleccionDominiosClase | null = null,
        permitirBloqueoSoloAlineamiento: boolean = false,
        seleccionesAumentosClaseLanzadora: SeleccionAumentosClaseLanzadora | null = null,
        seleccionesExtrasEspeciales: SeleccionExtrasEspecialesClase | null = null,
        seleccionAumentoClaseMoldeadora: number | null = null,
        seleccionConjurosAdicionales: readonly DestinoConjuroAdicional[] | null = null
    ): AplicacionClaseResultado {
        const evaluacion = this.evaluarClaseParaSeleccion(clase);
        const bloqueoSoloAlineamiento = this.esBloqueoSoloPorAlineamiento(evaluacion);
        if (evaluacion.estado !== 'eligible' && !(permitirBloqueoSoloAlineamiento && bloqueoSoloAlineamiento)) {
            return {
                aplicado: false,
                razon: evaluacion.razones[0] ?? 'La clase no cumple los prerrequisitos actuales',
                evaluacion,
            };
        }

        const nivelActual = this.obtenerNivelActualClase(clase.Nombre);
        const siguienteNivel = nivelActual + 1;
        const detalleSiguiente = this.obtenerDetalleNivelClase(clase, siguienteNivel);
        if (!detalleSiguiente) {
            return {
                aplicado: false,
                razon: `No existe desglose de nivel ${siguienteNivel} para la clase ${clase.Nombre}`,
                evaluacion,
            };
        }

        const detalleAnterior = nivelActual > 0
            ? this.obtenerDetalleNivelClase(clase, nivelActual)
            : null;
        const dominiosPendientes = this.obtenerDominiosPendientesSiguienteNivelClase(clase);
        const seleccionDominios = this.resolverSeleccionesDominiosClase(dominiosPendientes, seleccionesDominios);
        if (dominiosPendientes && seleccionDominios.length < dominiosPendientes.cantidad) {
            return {
                aplicado: false,
                razon: 'Falta seleccionar dominios de clase',
                evaluacion,
                dominiosPendientes,
            };
        }
        const resolucionAumentosClaseLanzadora = this.resolverAumentosClaseLanzadora(
            clase,
            detalleSiguiente,
            seleccionesAumentosClaseLanzadora,
            this.idsInternosDeAptitudesDelNivel(clase, detalleSiguiente, seleccionesOpcionales)
        );
        if (resolucionAumentosClaseLanzadora.pendientes.length > 0) {
            return {
                aplicado: false,
                razon: 'Falta seleccionar la clase objetivo para uno o mas aumentos de nivel de lanzador',
                evaluacion,
                advertencias: resolucionAumentosClaseLanzadora.advertencias,
                aumentosClaseLanzadoraPendientes: resolucionAumentosClaseLanzadora.pendientes,
            };
        }
        const aumentoMoldeador = this.resolverAumentoClaseMoldeadora(clase, detalleSiguiente, seleccionAumentoClaseMoldeadora);
        if (aumentoMoldeador.pendiente) {
            return {
                aplicado: false,
                razon: 'Falta elegir la clase moldeadora que recibe el aumento',
                evaluacion,
                aumentoClaseMoldeadoraPendiente: aumentoMoldeador.pendiente,
            };
        }
        const adicionales = this.resolverConjurosAdicionales(detalleSiguiente, seleccionConjurosAdicionales);
        if (adicionales.pendientes) {
            return {
                aplicado: false,
                razon: 'Falta elegir la clase y el nivel de los conjuros adicionales',
                evaluacion,
                conjurosAdicionalesPendientes: adicionales.pendientes,
            };
        }

        const erroresContratoConjuros = this.validarContratoConjurosParaAplicacionNivelClase(
            clase,
            siguienteNivel,
            resolucionAumentosClaseLanzadora.selecciones
        );
        if (erroresContratoConjuros.length > 0) {
            return {
                aplicado: false,
                razon: erroresContratoConjuros[0],
                evaluacion,
                advertencias: erroresContratoConjuros,
            };
        }

        const especialesExtraPendientes = this.especialesExtraPendientesNivel(clase, detalleSiguiente, seleccionesOpcionales)
            .filter((pendiente) => toInt(seleccionesExtrasEspeciales?.[pendiente.clave]?.idExtra) <= 0
                || `${seleccionesExtrasEspeciales?.[pendiente.clave]?.extra ?? ''}`.trim().length < 1);
        if (especialesExtraPendientes.length > 0) {
            return {
                aplicado: false,
                razon: `Falta elegir el extra de ${especialesExtraPendientes.map((pendiente) => pendiente.nombre).join(', ')}`,
                evaluacion,
                especialesExtraPendientes,
            };
        }

        this.cerrarClasesPorMulticlase(clase);
        this.actualizarDesgloseClase(clase, siguienteNivel);
        // En la subida, los totales de la API ya no cuentan este nivel: desde aquí, los del motor.
        this.totalesDelMotor = !!this.personajeCreacion.Totales;
        // El orden real de los niveles, para el alta (`niveles`; roadmap de sesiones, fase 1).
        // El nivel de sustitución elegido para este nivel (`elegirSustitucionSiguienteNivel`), si es de él.
        const pendiente = this.sustitucionPendiente;
        const idNivelSustitucion = pendiente && pendiente.idClase === toInt(clase?.Id) && pendiente.nivelClase === siguienteNivel
            ? pendiente.idNivelSustitucion
            : null;
        this.sustitucionPendiente = null;
        this.personajeCreacion.Orden_niveles = [
            ...(this.personajeCreacion.Orden_niveles ?? []),
            { idClase: toInt(clase?.Id), nivelClase: siguienteNivel, ...(idNivelSustitucion ? { idNivelSustitucion } : {}) },
        ];
        this.anotarSustitucionesEnElDesglose(clase);
        // Lo que se elija hasta terminar este nivel se apunta en él (`niveles[].elecciones`; sesiones, fase 4).
        this.nivelEnCurso = { idClase: toInt(clase?.Id), nivelClase: siguienteNivel };
        this.registrarAumentoClaseMoldeadora(clase, siguienteNivel, aumentoMoldeador.idClaseObjetivo);
        this.personajeCreacion.ConjurosAdicionales = {
            selecciones: [
                ...normalizarConjurosAdicionales(this.personajeCreacion.ConjurosAdicionales).selecciones,
                ...adicionales.destinos.map(({ idClase, nivelConjuro }) =>
                    ({ idClaseAplicada: toInt(clase?.Id), nivelClaseAplicado: siguienteNivel, idClaseObjetivo: idClase, nivelConjuro })),
            ],
        };
        // Un nivel épico (el NEP pasa de 20 al ganarlo) no da ataque base ni salvaciones base: los bonificadores épicos
        // van aparte (`Epico`; Guía del DM, págs. 206-207).
        const nivelEpico = this.esNivelEpico(toInt(clase?.Id), siguienteNivel);
        if (!nivelEpico)
            this.aplicarDeltaAtaqueBaseClase(clase.Nombre, siguienteNivel, detalleSiguiente, detalleAnterior);
        this.recalcularDerivadasPorCombate();
        if (!nivelEpico)
            this.aplicarDeltaSalvacionesClase(clase.Nombre, siguienteNivel, detalleSiguiente, detalleAnterior);

        if (siguienteNivel === 1) {
            this.aplicarHabilidadesPrimerNivelClase(clase);
            this.aplicarIdiomasPrimerNivelClase(clase);
        }
        const sustitucionDelNivel = this.sustitucionDelNivelDeClase(clase, siguienteNivel);
        this.aplicarHabilidadesDeSustitucion(sustitucionDelNivel);
        this.aplicarConjurosConocidosDeSustitucion(clase, sustitucionDelNivel, siguienteNivel);

        const resolucionOpcionales = this.resolverOpcionalesNivelClase(clase, detalleSiguiente, seleccionesOpcionales);
        const habiaSelecciones = !!seleccionesOpcionales && Object.keys(seleccionesOpcionales).length > 0;
        if (habiaSelecciones && resolucionOpcionales.gruposPendientes.length > 0) {
            return {
                aplicado: false,
                razon: 'No se pudo resolver una o más elecciones opcionales de clase',
                evaluacion,
                advertencias: resolucionOpcionales.advertencias,
                gruposOpcionalesPendientes: resolucionOpcionales.gruposPendientes,
            };
        }
        const dotesAplicar = [
            ...resolucionOpcionales.obligatoriasDote,
            ...resolucionOpcionales.seleccionadasDote,
        ];
        const especialesAplicar = [
            ...resolucionOpcionales.obligatoriasEspecial,
            ...resolucionOpcionales.seleccionadasEspecial,
            // Lo que gana en este nivel según los niveles de otra clase ex (el paladín caído del guardia negro; tanda 8e).
            ...this.especialesSegunExClaseDelNivel(clase, siguienteNivel),
        ];
        this.aplicarDotesNivelClase(clase, siguienteNivel, dotesAplicar, detalleSiguiente, seleccionesExtrasEspeciales);
        this.aplicarEspecialesNivelClase(clase, especialesAplicar, detalleSiguiente, seleccionesExtrasEspeciales);
        // Un nivel más de un juego sube lo que valen sus aptitudes de `Por_nivel_del_juego` (su fila es la del primero).
        const subeUnaPorNivel = !!sustitucionDelNivel && especialesDeSusSustituciones(clase, this.sustitucionesTomadasDe(clase))
            .some((e) => e.Por_nivel_del_juego);
        if (subeUnaPorNivel)
            this.ponerAlDiaLasAptitudesPorNivelDelJuego();
        const cambiaCaracteristicas = subeUnaPorNivel || especialesAplicar.some((especialNivel) =>
            Object.values(modificadoresCaracteristicaEspecialNivel(especialNivel)).some((valor) => toInt(valor) !== 0));
        // Su armadura natural se suma a la de la raza y las plantillas al recalcular (`armaduraNaturalDeAptitudes`).
        // La de la tabla de la clase (las de monstruo), también: el total de este nivel frente al del anterior.
        const cambiaArmaduraNatural = especialesAplicar.some((especialNivel) =>
            armaduraNaturalEspecialNivel(especialNivel, especialNivel?.Extra) !== 0
            || (especialNivel?.Especial as Record<string, any>)?.['Extras_soportados']?.['Extra_da_armnat'] === true)
            || armaduraNaturalDeClase(clase, siguienteNivel) !== armaduraNaturalDeClase(clase, nivelActual);
        // Las habilidades que mejora y la reducción del daño que da (la de su extra), también al recalcular.
        const cambiaHabilidadesORd = especialesAplicar.some((especialNivel) =>
            habilidadesEspecialNivel(especialNivel).length > 0
            || toArray((especialNivel?.Especial as Record<string, any>)?.['Habilidades_por_extra']).length > 0
            || (especialNivel?.Especial as Record<string, any>)?.['Extras_soportados']?.['Extra_da_rd'] === true);
        // El primer nivel de clase ocupa el lugar del DG racial único: su ataque base y sus salvaciones dejan de contar.
        const sustituyeDgRacial = this.getNivelClasesActual() === 1 && this.dgRacialSustituible();
        // Un rasgo que crece con los DG o el nivel (los aspectos de la prole de Bahamut) puede dar algo en este nivel.
        const creceUnRasgo = tieneProgresionRacial(this.estadoFlujo.ventajas.baseRaciales) || tieneProgresionRacial(this.personajeCreacion.Raciales);
        // Sus rasgos raciales, su tipo o su subtipo (el sentido ciego y el tipo dragón del discípulo del dragón).
        const daIdentidad = especialesAplicar.some((especialNivel) => (especialNivel?.Raciales?.length ?? 0) > 0 || !!especialNivel?.Tipo_criatura
            || this.aptitudesConSubtipo.has(toInt((especialNivel?.Especial as Record<string, any>)?.['Id'])))
            || dotesAplicar.some((d) => daTipoOSubtipos(this.doteDelCatalogo(toInt(d?.Dote?.Id))));
        if (cambiaCaracteristicas || cambiaArmaduraNatural || cambiaHabilidadesORd || sustituyeDgRacial || creceUnRasgo || daIdentidad) {
            // Sus características se suman con las demás (dotes, plantillas, ventajas) desde la base.
            this.recalcularEfectosVentajas();
        }
        if (cambiaCaracteristicas || cambiaArmaduraNatural || especialesAplicar.some((especialNivel) => pasosTamanoEspecialNivel(especialNivel) !== 0)) {
            // Una aptitud que cambia el tamaño cambia la CA, la presa, Esconderse y la carga.
            this.recalcularDerivadasPorCaracteristicas();
            this.recalcularSinergiasHabilidades();
        }
        // Lo que suman sus aptitudes a la CA y a la velocidad, con las de este nivel y sus niveles en cada clase (el
        // movimiento rápido del monje 3.º, el del discípulo del ojo a 3.º sin aptitud nueva): antes se recalculaba al
        // empezar el nivel, sin las aptitudes que da, y no se veía hasta el siguiente.
        this.recalcularDefensasYPresa();
        if (dominiosDeLaSustitucion(sustitucionDelNivel) && !this.sustitucionSinDominiosQueElegir(sustitucionDelNivel))
            this.quitarLosDominiosDeLaClase(clase);
        if (quitaLaEscuela(clase, this.sustitucionesTomadasDe(clase).filter((t) => t.nivelClase === siguienteNivel), siguienteNivel))
            this.quitarLaEspecializacionArcana();
        if (this.resolverCantidadDominiosNivelClase(clase, detalleSiguiente, siguienteNivel) > 0)
            this.aplicarDominiosDeSuRaza(clase);
        this.aplicarDominiosNivelClase(clase, siguienteNivel, seleccionDominios);
        const advertenciasConjuros = this.prepararSesionConjurosTrasNivelClase(
            clase,
            siguienteNivel,
            detalleSiguiente,
            detalleAnterior,
            resolucionAumentosClaseLanzadora.selecciones,
            resolucionAumentosClaseLanzadora.advertencias
        );
        this.actualizarMascotasPorNivel();
        this.recalcularDerivadasEconomiaYProgresion();

        return {
            aplicado: true,
            nivelAplicado: siguienteNivel,
            evaluacion,
            advertencias: [
                ...(evaluacion.advertencias ?? []),
                ...resolucionOpcionales.advertencias,
                ...advertenciasConjuros,
                ...aumentoMoldeador.advertencias,
            ],
            gruposOpcionalesPendientes: resolucionOpcionales.gruposPendientes,
            especialesAplicados: especialesAplicar.map((especialNivel) => ({ ...especialNivel })),
        };
    }

    toggleVentaja(idVentaja: number): ToggleVentajaResult {
        const index = this.estadoFlujo.ventajas.seleccionVentajas.findIndex(v => v.id === idVentaja);
        if (index >= 0) {
            this.estadoFlujo.ventajas.seleccionVentajas.splice(index, 1);
            this.recalcularEfectosVentajas();
            return {
                toggled: true,
                selected: false,
                requiresIdiomaSelection: false,
            };
        }

        const ventaja = this.estadoFlujo.ventajas.catalogoVentajas.find(v => v.Id === idVentaja);
        if (!ventaja) {
            return {
                toggled: false,
                selected: false,
                requiresIdiomaSelection: false,
                reason: 'not_found',
            };
        }

        if (this.estadoFlujo.ventajas.seleccionVentajas.length >= MAX_VENTAJAS_SELECCIONABLES) {
            return {
                toggled: false,
                selected: false,
                requiresIdiomaSelection: false,
                reason: 'max_reached',
            };
        }

        this.estadoFlujo.ventajas.seleccionVentajas.push({
            id: ventaja.Id,
            idioma: null,
        });
        this.recalcularEfectosVentajas();

        return {
            toggled: true,
            selected: true,
            requiresIdiomaSelection: ventaja.Idioma_extra,
        };
    }

    toggleDesventaja(idDesventaja: number): ToggleVentajaResult {
        const index = this.estadoFlujo.ventajas.seleccionDesventajas.findIndex(v => v.id === idDesventaja);
        if (index >= 0) {
            this.estadoFlujo.ventajas.seleccionDesventajas.splice(index, 1);
            this.recalcularEfectosVentajas();
            return {
                toggled: true,
                selected: false,
                requiresIdiomaSelection: false,
            };
        }

        const desventaja = this.estadoFlujo.ventajas.catalogoDesventajas.find(v => v.Id === idDesventaja);
        if (!desventaja) {
            return {
                toggled: false,
                selected: false,
                requiresIdiomaSelection: false,
                reason: 'not_found',
            };
        }

        this.estadoFlujo.ventajas.seleccionDesventajas.push({
            id: desventaja.Id,
            idioma: null,
        });
        this.recalcularEfectosVentajas();

        return {
            toggled: true,
            selected: true,
            requiresIdiomaSelection: false,
        };
    }

    seleccionarIdiomaParaVentaja(idVentaja: number, idioma: IdiomaDetalle): boolean {
        const seleccion = this.estadoFlujo.ventajas.seleccionVentajas.find(v => v.id === idVentaja);
        if (!seleccion)
            return false;

        const ventaja = this.estadoFlujo.ventajas.catalogoVentajas.find(v => v.Id === idVentaja);
        if (!ventaja || !ventaja.Idioma_extra)
            return false;

        if (idioma.Secreto)
            return false;

        if (this.idiomaYaEnPersonajeOSeleccion(idioma.Nombre, idVentaja))
            return false;

        seleccion.idioma = {
            ...idioma,
        };
        this.recalcularEfectosVentajas();
        return true;
    }

    quitarSeleccionVentaja(idVentaja: number): void {
        const previoVentajas = this.estadoFlujo.ventajas.seleccionVentajas.length;
        const previoDesventajas = this.estadoFlujo.ventajas.seleccionDesventajas.length;

        this.estadoFlujo.ventajas.seleccionVentajas = this.estadoFlujo.ventajas.seleccionVentajas.filter(v => v.id !== idVentaja);
        this.estadoFlujo.ventajas.seleccionDesventajas = this.estadoFlujo.ventajas.seleccionDesventajas.filter(v => v.id !== idVentaja);

        if (previoVentajas !== this.estadoFlujo.ventajas.seleccionVentajas.length
            || previoDesventajas !== this.estadoFlujo.ventajas.seleccionDesventajas.length) {
            this.recalcularEfectosVentajas();
        }
    }

    limpiarVentajasDesventajas(): void {
        this.estadoFlujo.ventajas.seleccionVentajas = [];
        this.estadoFlujo.ventajas.seleccionDesventajas = [];
        this.recalcularEfectosVentajas();
    }

    puedeContinuarDesdeVentajas(): boolean {
        if (this.estadoFlujo.ventajas.hayDeficit)
            return false;

        if (this.estadoFlujo.ventajas.seleccionVentajas.length > MAX_VENTAJAS_SELECCIONABLES)
            return false;

        return this.estadoFlujo.ventajas.seleccionVentajas.every((seleccion) => {
            const ventaja = this.estadoFlujo.ventajas.catalogoVentajas.find(v => v.Id === seleccion.id);
            if (!ventaja?.Idioma_extra)
                return true;
            return seleccion.idioma !== null;
        });
    }

    abrirModalCaracteristicas(): void {
        this.asegurarTiradasPorIndice(this.estadoFlujo.generador.indiceMinimo);
        this.estadoFlujo.modalCaracteristicasAbierto = true;
    }

    cerrarModalCaracteristicas(): void {
        this.estadoFlujo.modalCaracteristicasAbierto = false;
    }

    actualizarPasoActual(paso: StepNuevoPersonaje): void {
        this.estadoFlujo.pasoActual = paso;
        this.persistirBorradorLocalAhora();
    }

    setMinimoGenerador(minimo: number): void {
        const index = this.getIndexByMinimo(minimo);
        this.generadorConfigBase.minimoSeleccionado = this.getMinimoByIndex(index);
        this.persistirConfigGenerador();
        this.aplicarConfigGeneradorEfectiva({ forceReset: true });
    }

    setTablasPermitidasGenerador(cantidad: number): void {
        const tablas = this.normalizarTablasPermitidas(cantidad);
        this.generadorConfigBase.tablasPermitidas = tablas;
        this.persistirConfigGenerador();
        this.aplicarConfigGeneradorEfectiva({ forceReset: true });
    }

    seleccionarTablaGenerador(tabla: number): boolean {
        const tablaNormalizada = this.normalizarTablaSeleccionada(tabla);
        if (tablaNormalizada === null) {
            return false;
        }
        this.asegurarTiradasPorIndice(this.estadoFlujo.generador.indiceMinimo);
        this.estadoFlujo.generador.tablaSeleccionada = tablaNormalizada;
        this.estadoFlujo.generador.poolDisponible = this.getTiradasTabla(tablaNormalizada).slice();
        this.estadoFlujo.generador.asignaciones = this.crearAsignacionesVacias();
        this.estadoFlujo.generador.origenesAsignacion = this.crearOrigenesAsignacionVacios();

        CARACTERISTICAS.forEach((key) => {
            if (this.esCaracteristicaPerdida(key))
                this.estadoFlujo.generador.asignaciones[key] = 0;
        });

        return true;
    }

    resetearGeneradorCaracteristicas(): void {
        const minimo = this.estadoFlujo.generador.minimoSeleccionado;
        const indice = this.getIndexByMinimo(minimo);
        this.estadoFlujo.generador.minimoSeleccionado = this.getMinimoByIndex(indice);
        this.estadoFlujo.generador.indiceMinimo = indice;
        this.estadoFlujo.generador.tablaSeleccionada = null;
        // Con una serie fija, sus seis puntuaciones son la reserva desde el principio; con tiradas, la de la tabla elegida.
        this.estadoFlujo.generador.poolDisponible = puntuacionesDelMetodo(this.MetodoGenerador) ?? [];
        this.estadoFlujo.generador.asignaciones = this.crearAsignacionesVacias();
        this.estadoFlujo.generador.origenesAsignacion = this.crearOrigenesAsignacionVacios();
        CARACTERISTICAS.forEach((key) => {
            if (this.esCaracteristicaPerdida(key))
                this.estadoFlujo.generador.asignaciones[key] = 0;
        });
    }

    getTiradasTabla(tabla: number): number[] {
        const tablaNormalizada = this.normalizarTablaConFallback(tabla);
        this.asegurarTiradasPorIndice(this.estadoFlujo.generador.indiceMinimo);
        const fila = this.estadoFlujo.generador.tiradasCache[this.estadoFlujo.generador.indiceMinimo];
        const inicio = (tablaNormalizada - 1) * TIRADAS_POR_TABLA;
        return fila.slice(inicio, inicio + TIRADAS_POR_TABLA);
    }

    autoRepartirGenerador(input: GeneradorAutoCuestionario): GeneradorAutoResultado {
        if (!this.esCuestionarioAutoGeneradorValido(input))
            return { aplicado: false };

        const diagnostico = this.evaluarCuestionarioAuto(input);
        if (diagnostico.requierePregunta4 && !input.q4)
            return { aplicado: false };

        const rankingGlobal = diagnostico.ranking as CaracteristicaKey[];
        const rankingActivas = rankingGlobal.filter((key) => !this.esCaracteristicaPerdida(key));
        if (rankingActivas.length < 1)
            return { aplicado: false };

        // Con una serie fija no hay tabla que elegir: se reparte la serie entera.
        let tablaSeleccionada: number | undefined;
        if (esMetodoFijo(this.MetodoGenerador)) {
            this.resetearGeneradorCaracteristicas();
        } else {
            this.asegurarTiradasPorIndice(this.estadoFlujo.generador.indiceMinimo);
            const tablasDisponibles = Array.from({ length: this.estadoFlujo.generador.tablasPermitidas }, (_, i) => i + 1);
            if (tablasDisponibles.length < 1)
                return { aplicado: false };
            const mejor = this.seleccionarMejorTablaAutoGenerador(tablasDisponibles, rankingActivas);
            if (mejor === null || !this.seleccionarTablaGenerador(mejor))
                return { aplicado: false };
            tablaSeleccionada = mejor;
        }

        const poolOrdenado = this.estadoFlujo.generador.poolDisponible
            .map((valor, index) => ({ valor, index }))
            .filter((item) => item.valor >= 0)
            .sort((a, b) => {
                if (b.valor !== a.valor)
                    return b.valor - a.valor;
                return a.index - b.index;
            });

        if (poolOrdenado.length < rankingActivas.length)
            return { aplicado: false };

        for (let i = 0; i < rankingActivas.length; i++) {
            if (!this.asignarDesdePoolACaracteristica(rankingActivas[i], poolOrdenado[i].index))
                return { aplicado: false };
        }

        const aplicado = this.puedeFinalizarGenerador();
        this.setAutoRepartoGuardado(input, diagnostico, aplicado);
        return {
            aplicado,
            tablaSeleccionada,
        };
    }

    evaluarCuestionarioAuto(input: GeneradorAutoCuestionario): GeneradorAutoDiagnostico {
        const score = this.crearScoreAutoVacio();
        this.aplicarDeltaScoreAuto(score, { Constitucion: GENERADOR_AUTO_CON_FLOOR });
        if (input.q1)
            this.aplicarDeltaScoreAuto(score, GENERADOR_AUTO_SCORING_RULES.q1[input.q1]);
        if (input.q2)
            this.aplicarRespuestaQ2Auto(score, input.q1, input.q2);
        if (input.q3)
            this.aplicarDeltaScoreAuto(score, GENERADOR_AUTO_SCORING_RULES.q3[input.q3]);

        const esCompletoBase = !!input.q1 && !!input.q2 && !!input.q3;
        const requierePregunta4 = esCompletoBase ? this.debeMostrarPregunta4(score) : false;
        const pregunta4Aplicada = !!(requierePregunta4 && input.q4);
        if (pregunta4Aplicada)
            this.aplicarRespuestaQ4Auto(score, input.q1, input.q4 as GeneradorAutoRespuestaQ4);

        const ranking = this.getRankingCaracteristicasAutoGenerador(score);
        const recomendacion = esCompletoBase
            ? this.getRecomendacionAutoDesdeScore(score, ranking)
            : null;
        return {
            score,
            ranking: ranking.slice() as Caracteristica[],
            top2: ranking.slice(0, 2) as Caracteristica[],
            recomendacion,
            requierePregunta4,
            pregunta4Aplicada,
            esCompletoBase,
        };
    }

    debeMostrarPregunta4(score: GeneradorAutoScore): boolean {
        const valores = Object.values(score)
            .map((value) => toNumber(value))
            .sort((a, b) => b - a);
        if (valores.length < 3)
            return false;
        const segundo = valores[1];
        const tercero = valores[2];
        return Math.abs(segundo - tercero) <= GENERADOR_AUTO_Q4_THRESHOLD;
    }

    getOpcionesQ2(q1?: GeneradorAutoRespuestaQ1 | null): GeneradorAutoPreguntaOpcion<GeneradorAutoRespuestaQ2>[] {
        const base: GeneradorAutoRespuestaQ2[] = ['delante', 'primera_segunda_linea', 'atras_control_apoyo', 'evitar_contacto'];
        const preferida = this.getOpcionPreferidaQ2(q1 ?? undefined);
        return this.ordenarOpcionesConPreferida(base, preferida)
            .map((key) => ({ ...GENERADOR_AUTO_OPCIONES_Q2[key] }));
    }

    getOpcionesQ3(q1?: GeneradorAutoRespuestaQ1 | null): GeneradorAutoPreguntaOpcion<GeneradorAutoRespuestaQ3>[] {
        const base: GeneradorAutoRespuestaQ3[] = ['social', 'investigar', 'explorar', 'manitas'];
        const preferida = this.getOpcionPreferidaQ3(q1 ?? undefined);
        return this.ordenarOpcionesConPreferida(base, preferida)
            .map((key) => ({ ...GENERADOR_AUTO_OPCIONES_Q3[key] }));
    }

    getAutoRepartoGuardado(): Personaje['Auto_reparto'] | null {
        const actual = this.personajeCreacion.Auto_reparto;
        if (!actual || actual.version !== 'quiz_v1')
            return null;
        return {
            ...actual,
            respuestas: { ...(actual.respuestas ?? {}) },
            score: { ...(actual.score ?? this.crearScoreAutoVacio()) },
            ranking: [...(actual.ranking ?? [])],
            top2: [...(actual.top2 ?? [])],
            recomendacion: actual.recomendacion
                ? {
                    ...actual.recomendacion,
                    clases: [...(actual.recomendacion.clases ?? [])],
                }
                : null,
            aplicadoAutomaticamente: actual.aplicadoAutomaticamente === true,
        };
    }

    setAutoRepartoGuardado(
        respuestas: GeneradorAutoCuestionario,
        diagnostico?: GeneradorAutoDiagnostico,
        aplicadoAutomaticamente = false
    ): void {
        const evaluacion = diagnostico ?? this.evaluarCuestionarioAuto(respuestas);
        this.personajeCreacion.Auto_reparto = {
            version: 'quiz_v1',
            respuestas: { ...respuestas },
            score: { ...evaluacion.score },
            ranking: [...evaluacion.ranking],
            top2: [...evaluacion.top2],
            recomendacion: evaluacion.recomendacion
                ? {
                    ...evaluacion.recomendacion,
                    clases: [...evaluacion.recomendacion.clases],
                }
                : null,
            pregunta4Aplicada: evaluacion.pregunta4Aplicada,
            aplicadoAutomaticamente,
            updatedAt: Date.now(),
        };
    }

    clearAutoRepartoGuardado(): void {
        this.personajeCreacion.Auto_reparto = null;
    }

    asignarDesdePoolACaracteristica(caracteristica: CaracteristicaKey, indexPool: number): boolean {
        if (!this.poolGeneradorActivo()) {
            return false;
        }

        if (indexPool < 0 || indexPool >= this.estadoFlujo.generador.poolDisponible.length) {
            return false;
        }

        if (this.estadoFlujo.generador.asignaciones[caracteristica] !== null) {
            return false;
        }

        if (this.esCaracteristicaPerdida(caracteristica)) {
            return false;
        }

        const valor = this.estadoFlujo.generador.poolDisponible[indexPool];
        if (valor < 0) {
            return false;
        }

        this.estadoFlujo.generador.asignaciones[caracteristica] = valor;
        this.estadoFlujo.generador.origenesAsignacion[caracteristica] = indexPool;
        this.estadoFlujo.generador.poolDisponible[indexPool] = -1;
        return true;
    }

    desasignarCaracteristicaGenerador(caracteristica: CaracteristicaKey): boolean {
        if (!this.poolGeneradorActivo()) {
            return false;
        }

        if (this.esCaracteristicaPerdida(caracteristica)) {
            return false;
        }

        const valor = this.estadoFlujo.generador.asignaciones[caracteristica];
        if (valor === null) {
            return false;
        }

        const indexPool = this.estadoFlujo.generador.origenesAsignacion[caracteristica];
        if (indexPool === null || indexPool < 0 || indexPool >= this.estadoFlujo.generador.poolDisponible.length) {
            return false;
        }

        this.estadoFlujo.generador.poolDisponible[indexPool] = valor;
        this.estadoFlujo.generador.asignaciones[caracteristica] = null;
        this.estadoFlujo.generador.origenesAsignacion[caracteristica] = null;
        return true;
    }

    desasignarDesdeIndicePoolGenerador(indexPool: number): boolean {
        if (!this.poolGeneradorActivo()) {
            return false;
        }

        if (indexPool < 0 || indexPool >= this.estadoFlujo.generador.poolDisponible.length) {
            return false;
        }

        if (this.estadoFlujo.generador.poolDisponible[indexPool] >= 0) {
            return false;
        }

        const caracteristica = CARACTERISTICAS.find((key) =>
            this.estadoFlujo.generador.origenesAsignacion[key] === indexPool
            && this.estadoFlujo.generador.asignaciones[key] !== null
        );

        if (!caracteristica) {
            return false;
        }

        return this.desasignarCaracteristicaGenerador(caracteristica);
    }

    /** Si hay reserva que repartir: la de la tabla elegida o, con una serie fija, la serie. */
    private poolGeneradorActivo(): boolean {
        const generador = this.estadoFlujo.generador;
        return (generador.tablaSeleccionada !== null || esMetodoFijo(this.MetodoGenerador)) && generador.poolDisponible.length > 0;
    }

    puedeFinalizarGenerador(): boolean {
        const asigs = this.estadoFlujo.generador.asignaciones;
        return CARACTERISTICAS.every((key) => this.esCaracteristicaPerdida(key) || asigs[key] !== null);
    }

    getAsignacionesGenerador(): AsignacionCaracteristicas {
        return {
            Fuerza: this.estadoFlujo.generador.asignaciones.Fuerza,
            Destreza: this.estadoFlujo.generador.asignaciones.Destreza,
            Constitucion: this.estadoFlujo.generador.asignaciones.Constitucion,
            Inteligencia: this.estadoFlujo.generador.asignaciones.Inteligencia,
            Sabiduria: this.estadoFlujo.generador.asignaciones.Sabiduria,
            Carisma: this.estadoFlujo.generador.asignaciones.Carisma,
        };
    }

    aplicarCaracteristicasGeneradas(asignaciones: AsignacionCaracteristicas): boolean {
        const razaMods = this.personajeCreacion.Raza?.Modificadores;

        if (CARACTERISTICAS.some((key) => !this.esCaracteristicaPerdida(key) && asignaciones[key] === null)) {
            return false;
        }

        CARACTERISTICAS.forEach((key) => {
            const perdida = this.esCaracteristicaPerdida(key);
            const base = perdida ? 0 : toNumber(asignaciones[key]);
            const final = perdida ? 0 : base + toNumber(razaMods?.[key]);
            this.setValorCaracteristica(key, final);
            this.setModCaracteristica(key, perdida ? 0 : modificadorCaracteristica(final));
        });
        this.sincronizarAliasConstitucionPerdida();

        this.estadoFlujo.caracteristicasGeneradas = true;
        this.estadoFlujo.modalCaracteristicasAbierto = false;
        this.estadoFlujo.pasoActual = 'plantillas';
        this.estadoFlujo.ventajas.baseCaracteristicas = null;
        this.sincronizarBaseVentajasDesdePersonaje();
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularEfectosVentajas();
        return true;
    }

    recalcularEfectosVentajas(): void {
        this.recalcularPuntosVentajas();
        this.resetearAplicacionesVentajas();
        this.liberarHuecosDeBonificadores();
        this.sincronizarBaseVentajasDesdePersonaje();
        this.ponerAlDiaLaIdentidadGanada();

        const caracteristicasVarios = this.crearCaracteristicasVariosVacias();
        const nuevosRaciales = this.copiarRaciales(this.estadoFlujo.ventajas.baseRaciales);
        // Los de sus plantillas, por sus DG (la base es la de la raza: `reconstruirBaseRacialesDesdeBorrador` los quita).
        this.agregarRacialesDeSusPlantillas(nuevosRaciales);
        // Y los de sus aptitudes de clase, que no se guardan (`De_aptitud`).
        this.agregarRacialesDeSusAptitudes(nuevosRaciales);
        // Lo que dan o cambian sus rasgos a sus DG y su nivel (`racial-progresion.ts`): lo ganado, con sus efectos.
        const progresion = this.progresionRacialActual(nuevosRaciales);
        nuevosRaciales.splice(0, nuevosRaciales.length, ...sentidosMejorados(progresion.raciales));
        const nuevosIdiomas = this.copiarIdiomas(this.estadoFlujo.ventajas.baseIdiomas);
        const bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]> = {};
        const pendientesOro: PendienteOroState[] = [];
        this.aplicarEfectosPlantillasFase2(caracteristicasVarios, nuevosRaciales, bonosHabilidades);
        this.aplicarVelocidadesDeProgresionRacial(progresion, nuevosRaciales);
        this.aplicarHabilidadesSiempreDeClase(nuevosRaciales, bonosHabilidades);
        this.aplicarHabilidadesDeRasgos(nuevosRaciales, bonosHabilidades);
        this.aplicarModificadoresDotesDelPersonaje({ caracteristicasVarios, bonosHabilidades });
        this.aplicarCaracteristicasEspecialesDelPersonaje(caracteristicasVarios);
        this.aplicarHabilidadesEspecialesDelPersonaje(bonosHabilidades);

        const todasLasSelecciones: Array<{ detalle: VentajaDetalle; seleccion: SeleccionVentajaState; claseOrigen: 'Ventaja' | 'Desventaja'; }> = [
            ...this.estadoFlujo.ventajas.seleccionDesventajas
                .map((seleccion) => ({
                    detalle: this.estadoFlujo.ventajas.catalogoDesventajas.find(v => v.Id === seleccion.id),
                    seleccion,
                    claseOrigen: 'Desventaja' as const,
                }))
                .filter((x): x is { detalle: VentajaDetalle; seleccion: SeleccionVentajaState; claseOrigen: 'Desventaja'; } => !!x.detalle),
            ...this.estadoFlujo.ventajas.seleccionVentajas
                .map((seleccion) => ({
                    detalle: this.estadoFlujo.ventajas.catalogoVentajas.find(v => v.Id === seleccion.id),
                    seleccion,
                    claseOrigen: 'Ventaja' as const,
                }))
                .filter((x): x is { detalle: VentajaDetalle; seleccion: SeleccionVentajaState; claseOrigen: 'Ventaja'; } => !!x.detalle),
        ];

        todasLasSelecciones.forEach(({ detalle, seleccion }) => {
            const origen = detalle.Nombre?.trim() || `Ventaja ${detalle.Id}`;
            this.aplicarModificadoresCaracteristica(detalle, origen, caracteristicasVarios);
            this.aplicarModificadoresSalvacion(detalle, origen);
            this.aplicarModificadorIniciativa(detalle, origen);
            this.aplicarModificadorHabilidad(detalle, origen, bonosHabilidades);
            this.aplicarRasgo(detalle, nuevosRaciales, origen);
            this.aplicarIdioma(detalle, seleccion, nuevosIdiomas, origen);
            this.registrarPendienteOro(detalle, origen, pendientesOro);
        });
        this.aplicarCaracteristicasRaciales(nuevosRaciales, caracteristicasVarios);
        this.aplicarEnvejecimiento(caracteristicasVarios);

        this.personajeCreacion.CaracteristicasVarios = caracteristicasVarios;
        this.aplicarCaracteristicasFinalesDesdeBase();
        // Las dotes condicionales de las plantillas, con las características ya finales (MM1, pág. 293: las dotes, al final).
        if (this.aplicarDotesCondicionalesDePlantillas({ caracteristicasVarios, bonosHabilidades }))
            this.aplicarCaracteristicasFinalesDesdeBase();
        // Los bonificadores raciales a una habilidad (de la raza y de sus rasgos) no se apilan: cuenta lo mayor.
        this.estadoFlujo.ventajas.bonosHabilidades = sinApilarRaciales(bonosHabilidades);
        this.aplicarBonosHabilidadEnPersonaje();
        this.personajeCreacion.Raciales = nuevosRaciales;
        // Las sortílegas de sus rasgos, también de los que gana con la progresión (los poderes del githyanki a nivel 3, 6 y
        // 9), y sin las de uno que ya no tiene (`racial-sortilegas.ts`, la regla de la ficha de la API).
        this.personajeCreacion.Sortilegas = sortilegasConLasDeRasgos(this.personajeCreacion.Sortilegas, nuevosRaciales,
            [...(this.estadoFlujo.ventajas.baseRaciales ?? []), ...(this.razaDelCuerpo?.Raciales ?? [])]);
        this.ponerAlDiaLaLineaDeSangre();
        // Lo que sus rasgos suman solo en un caso (el +1 al ataque contra orcos), aparte: no entra en la CA ni en el ataque.
        this.ponerLosModificadoresDeCaracteristica();
        this.personajeCreacion.Bonificadores_condicionales = [...bonificadoresCondicionalesDeRaciales(nuevosRaciales),
            ...condicionalesDeCaracteristica(this.personajeCreacion)];
        // Los de siempre (la esquiva del svirfneblin), en la CA, y los de las pruebas de una característica (el sigilo de
        // poder del iluminiano), en sus habilidades.
        this.recalcularDefensasYPresa();
        this.recalcularSinergiasHabilidades();
        this.personajeCreacion.Idiomas = nuevosIdiomas;
        this.estadoFlujo.ventajas.pendientesOro = pendientesOro;
        this.personajeCreacion.Ventajas = todasLasSelecciones
            .map((x) => ({
                Nombre: `${x.detalle.Nombre ?? ''}`.trim(),
                Origen: x.claseOrigen,
            }))
            .filter((v) => v.Nombre.length > 0);

        if (this.personajeCreacion.Ventajas.length > 0) {
            this.personajeCreacion.Oficial = false;
        }
    }

    private recalcularPuntosVentajas(): void {
        const desventajas = this.estadoFlujo.ventajas.seleccionDesventajas
            .map(s => this.estadoFlujo.ventajas.catalogoDesventajas.find(d => d.Id === s.id))
            .filter((d): d is VentajaDetalle => !!d);
        const ventajas = this.estadoFlujo.ventajas.seleccionVentajas
            .map(s => this.estadoFlujo.ventajas.catalogoVentajas.find(v => v.Id === s.id))
            .filter((v): v is VentajaDetalle => !!v);

        const puntosDisponibles = desventajas.reduce((acc, d) => {
            const coste = toNumber(d.Coste);
            return acc + (coste > 0 ? coste : 0);
        }, 0);
        const puntosGastados = ventajas.reduce((acc, v) => acc + Math.abs(toNumber(v.Coste)), 0);
        const puntosRestantes = puntosDisponibles - puntosGastados;

        this.estadoFlujo.ventajas.puntosDisponibles = puntosDisponibles;
        this.estadoFlujo.ventajas.puntosGastados = puntosGastados;
        this.estadoFlujo.ventajas.puntosRestantes = puntosRestantes;
        this.estadoFlujo.ventajas.hayDeficit = puntosRestantes < 0;
    }

    private resetearAplicacionesVentajas(): void {
        this.personajeCreacion.CaracteristicasVarios = this.crearCaracteristicasVariosVacias();
        this.personajeCreacion.Salvaciones.fortaleza.modsVarios = [];
        this.personajeCreacion.Salvaciones.reflejos.modsVarios = [];
        this.personajeCreacion.Salvaciones.voluntad.modsVarios = [];
        this.personajeCreacion.Iniciativa_varios = [];
        this.personajeCreacion.Presa_varios = [];
        this.estadoFlujo.ventajas.bonosHabilidades = {};
        this.estadoFlujo.ventajas.pendientesOro = [];
    }

    private sincronizarBaseVentajasDesdePersonaje(): void {
        if (this.estadoFlujo.ventajas.baseCaracteristicas !== null)
            return;

        this.estadoFlujo.ventajas.baseCaracteristicas = this.caracteristicasActuales();
        this.estadoFlujo.ventajas.baseRaciales = this.copiarRaciales(this.personajeCreacion.Raciales);
        this.estadoFlujo.ventajas.baseIdiomas = this.copiarIdiomas(this.personajeCreacion.Idiomas);
    }

    private aplicarCaracteristicasFinalesDesdeBase(): void {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        if (!base)
            return;

        CARACTERISTICAS.forEach((key) => {
            const perdida = this.esCaracteristicaPerdida(key);
            const minimoPlantilla = this.obtenerMinimoCaracteristicaPorPlantillas(key);
            const final = perdida
                ? 0
                : Math.max(this.puntuacionSinMinimo(key, base, this.personajeCreacion.CaracteristicasVarios), minimoPlantilla);
            this.setValorCaracteristica(key, final);
            this.setModCaracteristica(key, perdida ? 0 : modificadorCaracteristica(final));
        });
        this.recalcularDerivadasPorCaracteristicas();
        this.sincronizarAliasConstitucionPerdida();
    }

    /**
     * La puntuación de una característica: la base + lo que le suman sus `caracteristicasVarios`, sin el mínimo de las
     * plantillas.
     */
    private puntuacionSinMinimo(
        key: CaracteristicaKey,
        base: Record<CaracteristicaKey, number>,
        caracteristicasVarios: Personaje['CaracteristicasVarios'],
    ): number {
        return toNumber(base[key]) + (caracteristicasVarios[key] ?? []).reduce((acc, mod) => acc + toNumber(mod.valor), 0);
    }

    private aplicarModificadoresCaracteristica(
        detalle: VentajaDetalle,
        origen: string,
        caracteristicasVarios: Record<CaracteristicaKey, { valor: number; origen: string; }[]>
    ): void {
        const valor = toNumber(detalle.Mejora);
        if (valor === 0)
            return;

        const objetivos: CaracteristicaKey[] = [];
        if (detalle.Fuerza)
            objetivos.push('Fuerza');
        if (detalle.Destreza)
            objetivos.push('Destreza');
        if (detalle.Constitucion)
            objetivos.push('Constitucion');
        if (detalle.Inteligencia)
            objetivos.push('Inteligencia');
        if (detalle.Sabiduria)
            objetivos.push('Sabiduria');
        if (detalle.Carisma)
            objetivos.push('Carisma');

        objetivos.forEach((key) => {
            caracteristicasVarios[key].push({
                valor,
                origen,
            });
        });
    }

    private aplicarModificadoresSalvacion(detalle: VentajaDetalle, origen: string): void {
        const valor = toNumber(detalle.Mejora);
        if (valor === 0)
            return;

        const registrar = (tipo: SalvacionKey) => {
            this.personajeCreacion.Salvaciones[tipo].modsVarios.push({
                valor,
                origen,
            });
        };

        if (detalle.Fortaleza)
            registrar('fortaleza');
        if (detalle.Reflejos)
            registrar('reflejos');
        if (detalle.Voluntad)
            registrar('voluntad');
    }

    /**
     * Las salvaciones base de los DG raciales de la raza, si cuentan (con 1 DG racial y un nivel de clase, no: Guía del
     * DM, pág. 172); 0 si no. Las que se suman a la ficha (`aplicarSalvacionesRaza`) y las que cuentan como base en los
     * prerrequisitos (`resolverSalvacionesBaseClase`).
     */
    private salvacionesDeDgsRaciales(raza: Raza | null | undefined): Record<SalvacionKey, number> {
        if (this.dgsRacialesEfectivos() <= 0)
            return { fortaleza: 0, reflejos: 0, voluntad: 0 };
        const dgs = raza?.Dgs_adicionales;
        return { fortaleza: toNumber(dgs?.Fortaleza), reflejos: toNumber(dgs?.Reflejos), voluntad: toNumber(dgs?.Voluntad) };
    }

    /**
     * Las salvaciones de la raza: las de sus DG raciales y las de sus raciales (`Salvaciones`: `Id_salvacion`, `Cantidad`
     * y `Condicion`). Las de un racial con condición («Contra veneno», Manual del jugador cap. 2) se guardan con ella y no
     * se suman al total; las que no la tienen (el +1 del mediano), sí.
     */
    private aplicarSalvacionesRaza(raza: Raza | null): void {
        const nombreRaza = `${raza?.Nombre ?? 'Raza'}`.trim() || 'Raza';
        const registrar = (tipo: SalvacionKey, valor: number, origen: string) => {
            if (!Number.isFinite(valor) || valor === 0)
                return;
            this.personajeCreacion.Salvaciones[tipo].modsVarios.push({ valor, origen });
        };

        // Sus DG son los de su raza, también con otro cuerpo.
        const deDgsRaciales = this.salvacionesDeDgsRaciales(this.razaSeleccionada);
        const origenDgs = `${`${this.razaSeleccionada?.Nombre ?? 'Raza'}`.trim() || 'Raza'} DG racial`;
        (['fortaleza', 'reflejos', 'voluntad'] as SalvacionKey[])
            .forEach((tipo) => registrar(tipo, deDgsRaciales[tipo], origenDgs));

        // Los de su raza con lo que les da la progresión: también los que gana a N DG o a nivel N o elige con ella, sin
        // los que deja de tener (los de sus plantillas van aparte).
        const raciales = this.rasgosDeLaRazaConProgresion(raza);
        raciales.forEach((racial: any) => {
            const nombreRacial = `${racial?.Nombre ?? racial?.nombre ?? 'Racial'}`.trim() || 'Racial';
            const origen = `${nombreRaza} - ${nombreRacial}`;
            const salvaciones = Array.isArray(racial?.Salvaciones)
                ? racial.Salvaciones
                : (racial?.Salvaciones && typeof racial.Salvaciones === 'object'
                    ? Object.values(racial.Salvaciones as any)
                    : []);

            salvaciones.forEach((item: any) =>
                this.registrarSalvacionPorId(item?.Id_salvacion, item?.Cantidad, origen, toNullableText(item?.Condicion)));
        });
    }

    /**
     * Un bonificador a la salvación de `Id_salvacion` (`SALVACION_POR_ID`), de un racial o de una dote. Con `condicion`
     * («Contra veneno») se guarda con ella y no se suma al total; sin ella, sí.
     */
    private registrarSalvacionPorId(idSalvacion: unknown, cantidad: unknown, origen: string, condicion: string | null): void {
        const tipo = SALVACION_POR_ID[toInt(idSalvacion)];
        const valor = toInt(cantidad);
        if (!tipo || valor === 0)
            return;
        this.personajeCreacion.Salvaciones[tipo].modsVarios.push({
            valor,
            origen,
            ...(condicion ? { condicion } : {}),
        });
    }

    private aplicarModificadorIniciativa(detalle: VentajaDetalle, origen: string): void {
        if (!detalle.Iniciativa)
            return;

        const valor = toNumber(detalle.Mejora);
        if (valor === 0)
            return;

        this.personajeCreacion.Iniciativa_varios.push({
            Valor: valor,
            Origen: origen,
        });
    }

    private aplicarModificadorHabilidad(
        detalle: VentajaDetalle,
        origen: string,
        bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>
    ): void {
        const valor = toNumber(detalle.Mejora);
        if (valor === 0)
            return;

        // La habilidad de una ventaja es del catálogo (`habilidades`), no una personalizada.
        const habilidadObjetivo = this.buscarHabilidadDelPersonaje(
            toNumber(detalle.Habilidad?.Id), normalizarTexto(detalle.Habilidad?.Nombre ?? ''), false);
        if (!habilidadObjetivo)
            return;

        this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidadObjetivo), valor, origen);
    }

    /**
     * Un bono a la habilidad en lo que monta el recálculo de las ventajas (`estadoFlujo.ventajas.bonosHabilidades`). Los de
     * la raza y de sus rasgos son `racial`: no se apilan entre sí (`sinApilarRaciales`). El de una especialidad sin hueco
     * (`habilidadQueNombra`) se apunta con ella y no se suma.
     */
    private agregarBonoHabilidad(
        bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>,
        clave: ClaveHabilidad,
        valor: number,
        origen: string,
        racial?: 'raza' | 'rasgo',
        sinHueco: string | null = null,
    ): void {
        (bonosHabilidades[clave] ??= []).push(sinHueco ? { valor, origen, sin_hueco: sinHueco }
            : racial ? { valor, origen, racial } : { valor, origen });
    }

    /**
     * La habilidad del personaje a la que va un bonificador que nombra `ref` (de una dote, la raza, un rasgo, una plantilla o
     * una aptitud). Si pide una especialidad (Saber (psiónica)), la que la tiene en cualquier hueco de su familia; si ninguna,
     * uno libre, que se queda con ella. Sin huecos, la de la referencia, con `sinHueco` (el bonificador se apunta y no se
     * suma a otra especialidad). Sin especialidad, la de la referencia. `otorgar`: la añade si el personaje no la tiene.
     */
    private habilidadQueNombra(
        ref: Record<string, any> | null | undefined,
        custom: boolean,
        otorgar = false,
    ): { habilidad: Personaje['Habilidades'][number] | null; sinHueco: string | null; } {
        const id = toNumber(ref?.['Id_habilidad']);
        const nombre = normalizarTexto(`${ref?.['Habilidad'] ?? ''}`);
        const especialidad = this.especialidadQueNombra(ref ?? {}, custom);
        if (!especialidad && !otorgar)
            return { habilidad: this.buscarHabilidadDelPersonaje(id, nombre, custom), sinHueco: null };
        const suya = this.asegurarHabilidadDesdeReferencia(ref ?? {}, {
            customPreferido: custom,
            marcarClasea: false,
            expandirFamiliaConDuplicados: false,
            porBonificador: true,
        });
        if (suya || !especialidad)
            return { habilidad: suya, sinHueco: null };
        const habilidad = this.buscarHabilidadDelPersonaje(id, nombre, custom);
        return { habilidad, sinHueco: nombreConEspecialidad(habilidad?.Nombre, especialidad) };
    }

    /** La especialidad fija que pide la referencia de una habilidad («Psiónica»); vacía si no pide ninguna. */
    private especialidadQueNombra(ref: Record<string, any>, custom: boolean): string {
        const delCatalogo = this.buscarDefinicionHabilidadCatalogo(toNumber(ref['Id_habilidad']), normalizarTexto(`${ref['Habilidad'] ?? ''}`), custom);
        const { bloqueado, valor } = this.resolverExtraFijoDesdeReferencia(ref, this.resolverExtrasHabilidadDesdeReferencia(ref, delCatalogo));
        return bloqueado ? valor : '';
    }

    /**
     * Los huecos con la especialidad que les puso un bonificador vuelven a estar por elegir antes de repartir otra vez los
     * bonificadores: así no se queda el de una plantilla o un rasgo que ya no tiene. Los que tienen rangos se quedan como
     * están.
     */
    private liberarHuecosDeBonificadores(): void {
        (this.personajeCreacion.Habilidades ?? [])
            .filter((habilidad) => habilidad.Extra_por_bonificador && toNumber(habilidad.Rangos) <= 0)
            .forEach((habilidad) => {
                habilidad.Extra = '';
                habilidad.Extra_bloqueado = false;
                habilidad.Extra_por_bonificador = false;
                habilidad.Rangos_varios = 0;
            });
    }

    /**
     * La habilidad del personaje en un catálogo (`custom`: el de las personalizadas; si no, `habilidades`): por su clave
     * (`habilidad-clave.ts`) y, sin id o si no está, por su nombre ya normalizado. No se busca en el otro catálogo: sus
     * ids son de otro espacio.
     */
    private buscarHabilidadDelPersonaje(id: number, nombreNorm: string, custom: boolean): Personaje['Habilidades'][number] | null {
        const delCatalogo = (this.personajeCreacion.Habilidades ?? []).filter((h) => !!h?.Custom === custom);
        if (id > 0) {
            const clave = claveDeHabilidad(id, custom);
            const porId = delCatalogo.find((h) => claveHabilidad(h) === clave);
            if (porId)
                return porId;
        }
        if (nombreNorm.length < 1)
            return null;
        return delCatalogo.find((h) => normalizarTexto(h?.Nombre ?? '') === nombreNorm) ?? null;
    }

    private aplicarBonosHabilidadEnPersonaje(): void {
        this.actualizarModsHabilidadesPorCaracteristica();
        this.personajeCreacion.Habilidades = this.personajeCreacion.Habilidades.map((h) => {
            const bonos = this.estadoFlujo.ventajas.bonosHabilidades[claveHabilidad(h)] ?? [];
            return {
                ...h,
                Rangos_varios: sumaDeBonosVarios(bonos),
                Varios: textoDeBonosVarios(bonos),
                Bonos_varios: bonos,
            };
        });
    }

    private aplicarRasgo(detalle: VentajaDetalle, raciales: RacialDetalle[], origen: string): void {
        const nombre = `${detalle.Rasgo?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;

        const existe = raciales.some(r => normalizarTexto(r.Nombre) === normalizarTexto(nombre));
        if (!existe) {
            const nuevoRasgo = createRacialPlaceholder(nombre);
            nuevoRasgo.Origen = origen;
            raciales.push(nuevoRasgo);
        }
    }

    private aplicarIdioma(
        detalle: VentajaDetalle,
        seleccion: SeleccionVentajaState,
        idiomas: { Nombre: string; Descripcion: string; Secreto: boolean; Oficial: boolean; Origen?: string; }[],
        origen: string
    ): void {
        if (detalle.Idioma_extra) {
            if (!seleccion.idioma)
                return;

            const nombre = `${seleccion.idioma.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            if (idiomas.some(i => normalizarTexto(i.Nombre) === normalizarTexto(nombre)))
                return;

            idiomas.push({
                Nombre: nombre,
                Descripcion: `${seleccion.idioma.Descripcion ?? ''}`.trim(),
                Secreto: !!seleccion.idioma.Secreto,
                Oficial: !!seleccion.idioma.Oficial,
                Origen: origen,
            });
            return;
        }

        const nombreIdioma = `${detalle.Idioma?.Nombre ?? ''}`.trim();
        if (nombreIdioma.length < 1)
            return;
        if (idiomas.some(i => normalizarTexto(i.Nombre) === normalizarTexto(nombreIdioma)))
            return;

        idiomas.push({
            Nombre: nombreIdioma,
            Descripcion: `${detalle.Idioma?.Descripcion ?? ''}`.trim(),
            Secreto: false,
            Oficial: detalle.Oficial !== false,
            Origen: origen,
        });
    }

    private registrarPendienteOro(detalle: VentajaDetalle, origen: string, pendientes: PendienteOroState[]): void {
        if (detalle.Duplica_oro) {
            pendientes.push({
                tipo: 'Duplica_oro',
                origen,
            });
        }
        if (detalle.Aumenta_oro) {
            pendientes.push({
                tipo: 'Aumenta_oro',
                origen,
            });
        }
    }

    private aplicarEfectosPlantillasFase2(
        caracteristicasVarios: Record<CaracteristicaKey, { valor: number; origen: string; }[]>,
        raciales: RacialDetalle[],
        bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>
    ): void {
        const seleccionadas = this.estadoFlujo.plantillas.seleccionadas;
        const raza = this.razaDelCuerpo;
        this.limpiarDotesAplicadasPorPlantillas();
        this.dotesCondicionalesDePlantillas = [];

        this.personajeCreacion.Correr = toNumber(raza?.Correr);
        this.personajeCreacion.Nadar = toNumber(raza?.Nadar);
        this.personajeCreacion.Volar = toNumber(raza?.Volar);
        this.personajeCreacion.Trepar = toNumber(raza?.Trepar);
        this.personajeCreacion.Excavar = toNumber(raza?.Excavar);

        this.personajeCreacion.Rds = [];
        this.personajeCreacion.Rcs = [];
        this.personajeCreacion.Res = [];

        if (this.esTextoReglaValido(`${raza?.Reduccion_dano ?? ''}`)) {
            this.personajeCreacion.Rds.push({
                Modificador: `${raza?.Reduccion_dano ?? ''}`.trim(),
                Origen: `${raza?.Nombre ?? 'Raza'}`.trim(),
            });
        }
        // La de sus rasgos raciales (`Reduccion_dano`: la aptitud demoníaca del fey'ri, 10/mágica; E4 de la revisión del
        // máster de la 8y), con el rasgo como origen.
        this.agregarTextosDeLosRasgos(this.personajeCreacion.Rds, 'Reduccion_dano', raciales);
        this.personajeCreacion.Rds.push(...this.reduccionesDanoDeAptitudesYDotes());
        if (this.esTextoReglaValido(`${raza?.Resistencia_magica ?? ''}`)) {
            this.personajeCreacion.Rcs.push({
                Modificador: `${raza?.Resistencia_magica ?? ''}`.trim(),
                Origen: `${raza?.Nombre ?? 'Raza'}`.trim(),
            });
        }
        // La de sus rasgos raciales (`Resistencia_conjuros`: la que gana la pixi en su clase de monstruo), igual.
        this.agregarTextosDeLosRasgos(this.personajeCreacion.Rcs, 'Resistencia_conjuros', raciales);
        // Con sus resistencias como dato (tanda 8h), las cuenta `ResistenciasEnergia`; el texto solo si no las tiene.
        if (!tieneResistenciasComoDato(raza) && this.esTextoReglaValido(`${raza?.Resistencia_energia ?? ''}`)) {
            this.personajeCreacion.Res.push({
                Modificador: `${raza?.Resistencia_energia ?? ''}`.trim(),
                Origen: `${raza?.Nombre ?? 'Raza'}`.trim(),
            });
        }
        this.aplicarHabilidadesOtorgadasPorRaza(raza, bonosHabilidades);
        this.aplicarSalvacionesRaza(raza);

        const ataqueClases = this.calcularAtaqueBaseDesdeClases();
        // El ataque base de los DG raciales, si cuentan (con 1 DG racial y un nivel de clase, no: Guía del DM, pág. 172).
        const ataqueRacial = this.dgsRacialesEfectivos() > 0 ? toNumber(this.razaSeleccionada?.Dgs_adicionales?.Ataque_base) : 0;
        let ataqueBase = ataqueRacial + ataqueClases;
        let armaduraNatural = toNumber(raza?.Armadura_natural) + this.armaduraNaturalDeAptitudes() + this.armaduraNaturalDeClases();
        let desvioDeNatural = 0;
        const idTamano = this.resolverTamanoActualId() ?? 0;
        let dadoGolpe = this.resolverDadoGolpeTipoActual();

        const hayReglasAlineamiento = seleccionadas.some((plantilla) => this.tieneRestriccionAlineamientoPlantilla(plantilla));
        if (hayReglasAlineamiento) {
            const alineamientoResuelto = resolverAlineamientoPlantillas(this.personajeCreacion.Alineamiento, seleccionadas);
            if (!alineamientoResuelto.conflicto && normalizarTexto(alineamientoResuelto.alineamiento).length > 0)
                this.personajeCreacion.Alineamiento = alineamientoResuelto.alineamiento;
        }

        seleccionadas.forEach((plantilla) => {
            const origen = this.origenDePlantilla(plantilla);
            // Con DG de un tipo que se conoce (el animal del licántropo), su ataque base y sus salvaciones base salen de sus
            // progresiones; las columnas de la plantilla son las del animal en su forma (sus salvaciones, con su Des, su
            // Con y su Sab) y no se suman. Sin tipo, como antes: lo que diga la plantilla.
            const basesDgs = this.basesDeDgsDePlantilla(plantilla);
            const tipoDgs = `${plantilla?.Licantronia_dg?.Tipo_criatura?.Nombre ?? ''}`.trim().toLowerCase();
            const origenDgs = `${origen} (${dgsDePlantilla(plantilla)} DG${tipoDgs ? ` de ${tipoDgs}` : ''})`;
            ataqueBase += basesDgs ? basesDgs.ataqueBase : toNumber(plantilla?.Ataque_base);

            if (toNumber(plantilla?.Movimientos?.Correr) > 0)
                this.personajeCreacion.Correr = toNumber(plantilla.Movimientos.Correr);
            // Lo que suma a la velocidad en tierra (el perdido, +10 pies; API 1.29.0), sobre la que tenga.
            if (toNumber(plantilla?.Bonificador_correr) !== 0)
                this.personajeCreacion.Correr = Math.max(0, toNumber(this.personajeCreacion.Correr) + toNumber(plantilla.Bonificador_correr));
            if (toNumber(plantilla?.Movimientos?.Nadar) > 0)
                this.personajeCreacion.Nadar = toNumber(plantilla.Movimientos.Nadar);
            if (toNumber(plantilla?.Movimientos?.Volar) > 0)
                this.personajeCreacion.Volar = toNumber(plantilla.Movimientos.Volar);
            if (toNumber(plantilla?.Movimientos?.Trepar) > 0)
                this.personajeCreacion.Trepar = toNumber(plantilla.Movimientos.Trepar);
            if (toNumber(plantilla?.Movimientos?.Excavar) > 0)
                this.personajeCreacion.Excavar = toNumber(plantilla.Movimientos.Excavar);

            const salvacionesPlantilla: Record<SalvacionKey, number> = basesDgs
                ? { fortaleza: basesDgs.fortaleza, reflejos: basesDgs.reflejos, voluntad: basesDgs.voluntad }
                : { fortaleza: toNumber(plantilla?.Fortaleza), reflejos: toNumber(plantilla?.Reflejos), voluntad: toNumber(plantilla?.Voluntad) };
            (Object.keys(salvacionesPlantilla) as SalvacionKey[]).forEach((tipo) => {
                if (salvacionesPlantilla[tipo] !== 0) {
                    this.personajeCreacion.Salvaciones[tipo].modsVarios.push({
                        valor: salvacionesPlantilla[tipo],
                        origen: basesDgs ? origenDgs : origen,
                    });
                }
            });
            if (toNumber(plantilla?.Iniciativa) !== 0) {
                this.personajeCreacion.Iniciativa_varios.push({
                    Valor: toNumber(plantilla.Iniciativa),
                    Origen: origen,
                });
            }
            if (toNumber(plantilla?.Presa) !== 0) {
                this.personajeCreacion.Presa_varios.push({
                    Valor: toNumber(plantilla.Presa),
                    Origen: origen,
                });
            }

            // Lo que vale en todas las formas (en un licántropo, el +2 a Sab). Los cambios de la forma animal
            // (`Modificadores_forma_animal`) no: el personaje se crea en su forma humanoide (Manual de monstruos,
            // «Licántropo», «Características»); solo cuentan para la Con de los PG de los DG del animal.
            CARACTERISTICAS.forEach((key) => {
                const valor = toNumber((plantilla?.Modificadores_caracteristicas as Record<string, any>)?.[key]);
                if (valor !== 0) {
                    caracteristicasVarios[key].push({
                        valor,
                        origen,
                    });
                }
            });

            // Su armadura natural, sobre la que lleva hasta aquí. Su desvío y lo que suma sin tipo dependen de sus
            // características: van con las defensas (`recalcularDefensasYPresa`).
            desvioDeNatural = Math.max(desvioDeNatural, desvioDeLaArmaduraNatural(armaduraNatural, plantilla, idTamano));
            armaduraNatural = armaduraNaturalConPlantilla(armaduraNatural, plantilla, idTamano);

            if (this.esTextoReglaValido(`${plantilla?.Reduccion_dano ?? ''}`)) {
                this.personajeCreacion.Rds.push({
                    Modificador: `${plantilla?.Reduccion_dano ?? ''}`.trim(),
                    Origen: origen,
                });
            }
            if (this.esTextoReglaValido(`${plantilla?.Resistencia_conjuros ?? ''}`)) {
                this.personajeCreacion.Rcs.push({
                    Modificador: `${plantilla?.Resistencia_conjuros ?? ''}`.trim(),
                    Origen: origen,
                });
            }
            if (!tieneResistenciasComoDato(plantilla) && this.esTextoReglaValido(`${plantilla?.Resistencia_elemental ?? ''}`)) {
                this.personajeCreacion.Res.push({
                    Modificador: `${plantilla?.Resistencia_elemental ?? ''}`.trim(),
                    Origen: origen,
                });
            }

            this.agregarRacialPlantillaTexto(raciales, `${plantilla?.Ataques ?? ''}`, origen, 'Ataques');
            this.agregarRacialPlantillaTexto(raciales, `${plantilla?.Ataque_completo ?? ''}`, origen, 'Ataque completo');

            (plantilla?.Habilidades ?? []).forEach((habilidadRef) => {
                const rangos = toNumber(habilidadRef?.Rangos);
                if (rangos === 0)
                    return;

                const ref = this.referenciaDeLaPlantilla(habilidadRef);
                const { habilidad, sinHueco } = this.especialidadQueNombra(ref, false) ? this.habilidadQueNombra(ref, false, true)
                    : { habilidad: this.asegurarHabilidadDesdePlantilla(habilidadRef), sinHueco: null };
                if (!habilidad || toNumber(habilidad.Id) <= 0)
                    return;

                this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), rangos, origen, undefined, sinHueco);
            });

            this.aplicarDotesPlantilla(plantilla, origen);

            const dadoDirecto = this.resolverDadoDesdePlantilla(plantilla);
            if (dadoDirecto > 0)
                dadoGolpe = dadoDirecto;
            const pasoDado = toNumber(plantilla?.Modificacion_dg?.Id_paso_modificacion);
            if (pasoDado !== 0)
                dadoGolpe = this.aplicarPasoDado(dadoGolpe, pasoDado);

        });

        // La resistencia a conjuros de más de sus dotes, sobre la más alta que ya tiene (tanda 8a de las reglas épicas).
        this.personajeCreacion.Rcs = resistenciaConjurosConDotes(this.personajeCreacion.Rcs, this.bonificadoresDeSusDotes().resistenciaConjuros);
        this.personajeCreacion.Ataque_base = textoAtaqueBase(ataqueBase);
        // Con un subtipo que la quita (el incorporal, MM pág. 312), la armadura natural de su raza, sus plantillas y sus
        // mutaciones es 0 (C23).
        this.personajeCreacion.Sin_armadura_natural = pierdeArmaduraNaturalPorSubtipos(this.catalogoSubtipos, this.personajeCreacion.Subtipos);
        this.personajeCreacion.Armadura_natural = this.personajeCreacion.Sin_armadura_natural ? 0 : armaduraNatural;
        this.caVariosDeLaRaza = toNumber(raza?.Varios_armadura);
        this.desvioDeArmaduraNatural = desvioDeNatural;
        this.personajeCreacion.Dados_golpe = dadoGolpe;

        this.recalcularDerivadasEconomiaYProgresion(seleccionadas);
        // Con la raza nueva cambia la parte de su tamaño a Esconderse.
        this.recalcularSinergiasHabilidades();
    }

    /**
     * Las dotes que tienen todos los de la raza: las de la raza (`raza_dotes`, como la Resistencia al calor del asherati),
     * con la raza como origen, y las de sus raciales (`racial_dotes`), con el racial como origen. La dote es la del
     * catálogo si está (con sus modificadores); si no, la que trae la raza o, de un racial, su id y su nombre.
     */
    private resolverDotesDeRaza(raza: Raza | null): DoteDeRaza[] {
        const origenRaza = `${raza?.Nombre ?? ''}`.trim() || 'Raza';
        const deLaRaza = (raza?.DotesContextuales ?? [])
            .filter((entrada) => toNumber(entrada?.Dote?.Id) > 0)
            .map((entrada) => ({
                dote: this.doteDelCatalogo(toNumber(entrada.Dote.Id)) ?? entrada.Dote,
                idExtra: toNumber(entrada?.Contexto?.Id_extra),
                extra: `${entrada?.Contexto?.Extra ?? ''}`.trim() || 'No aplica',
                origen: origenRaza,
            }));
        const deSusRaciales = this.dotesDeRaciales(raza?.Raciales ?? [], origenRaza);
        return [...deLaRaza, ...deSusRaciales];
    }

    /**
     * Las dotes de unos rasgos (`racial_dotes`), con el rasgo como origen (o `origenSinNombre`, si no tiene nombre): la del
     * catálogo si está o, si no, su id y su nombre. `clave` (rasgo, dote y extra) distingue cada una: las de los rasgos
     * de su raza (`resolverDotesDeRaza`) y las de los que gana con la progresión (`agregarDotesDeRasgosGanados`).
     */
    private dotesDeRaciales(raciales: RacialDetalle[], origenSinNombre: string): (DoteDeRaza & { clave: string; })[] {
        return raciales.flatMap((racial) => (racial?.Dotes ?? [])
            .filter((entrada) => toNumber(entrada?.Id_dote) > 0)
            .map((entrada) => ({
                dote: this.doteDelCatalogo(toNumber(entrada.Id_dote))
                    ?? this.crearDotePlaceholder(toNumber(entrada.Id_dote), `${entrada?.Dote ?? ''}`.trim()),
                idExtra: toNumber(entrada?.Id_extra),
                extra: `${entrada?.Extra ?? ''}`.trim() || 'No aplica',
                origen: `${racial?.Nombre ?? ''}`.trim() || origenSinNombre,
                clave: `${toInt(racial?.Id)}:${toNumber(entrada.Id_dote)}:${toNumber(entrada?.Id_extra)}`,
                otraSiLaTiene: entrada?.Otra_si_la_tiene === true,
            })));
    }

    /** Las dotes de la raza pasan al personaje: se guardan con él y cuentan para los prerrequisitos. */
    private agregarDotesDeRaza(raza: Raza): void {
        this.resolverDotesDeRaza(raza).forEach(({ dote, idExtra, extra, origen }) =>
            this.agregarDoteAlPersonaje(dote, origen, idExtra, extra));
    }

    /**
     * Los modificadores de todas las dotes del personaje (de raza, de sus raciales, de plantilla, de nivel, de familiar),
     * una vez cada una: el recálculo de las ventajas parte de cero (`resetearAplicacionesVentajas`), así que aquí vuelven
     * a ponerse. Al elegir una dote de nivel se aplica directa al personaje; si después se recalcula (al restaurar un
     * borrador, al tocar las ventajas), esto la repone una sola vez en vez de perderla.
     */
    private aplicarModificadoresDotesDelPersonaje(destino: DestinoModificadoresDote): void {
        (this.personajeCreacion.DotesContextuales ?? []).forEach((entrada) => {
            const idDote = toNumber(entrada?.Dote?.Id);
            if (idDote <= 0)
                return;
            const dote = this.doteDelCatalogo(idDote) ?? entrada.Dote;
            const idExtra = toNumber(entrada?.Contexto?.Id_extra);
            const extra = `${entrada?.Contexto?.Extra ?? ''}`.trim() || 'No aplica';
            this.aplicarModificadoresDote(dote, `${(entrada?.Contexto as any)?.Origen ?? ''}`, idExtra, extra, destino);
        });
    }

    /**
     * Las dotes de la plantilla pasan al personaje; sus modificadores los aplica después el recálculo, con las demás. Las
     * condicionales (`Contexto.Solo_si_cumple`) esperan a `aplicarDotesCondicionalesDePlantillas`, con las características
     * de todas las plantillas ya aplicadas; las de una plantilla de la ficha (`plantillasConDotesDecididas`) ya las tiene
     * la ficha si las recibió.
     */
    private aplicarDotesPlantilla(plantilla: Plantilla, origen: string): void {
        (plantilla?.Dotes ?? []).forEach((entrada) => {
            const dote = entrada?.Dote;
            const nombre = `${dote?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;

            const contexto = entrada?.Contexto as { Id_extra?: number; Extra?: string; Solo_si_cumple?: boolean; } | undefined;
            const idExtra = toNumber(contexto?.Id_extra);
            const extra = `${contexto?.Extra ?? ''}`.trim() || 'No aplica';
            if (contexto?.Solo_si_cumple === true) {
                if (!this.plantillasConDotesDecididas.has(toInt(plantilla?.Id)))
                    this.dotesCondicionalesDePlantillas.push({ dote, origen, idExtra, extra });
                return;
            }
            this.agregarDoteAlPersonaje(dote, origen, idExtra, extra);
            this.registrarFirmaDotePlantilla(dote, origen, idExtra, extra);
        });
        // Las de sus rasgos (`racial_dotes`) que ya tiene por sus DG, como las de los rasgos de la raza
        // (`resolverDotesDeRaza`), con el rasgo como origen; se vuelven a poner en cada recálculo, como las de la plantilla.
        const dgs = this.resolverDgTotalActual();
        const rasgos = [...(plantilla?.Raciales ?? []), ...(plantilla?.Ataques_especiales ?? [])]
            .filter((item) => toInt(item?.Racial?.Id) > 0 && toNumber(item?.Dg) <= dgs)
            .map((item) => item.Racial as RacialDetalle);
        this.dotesDeRaciales(rasgos, origen).forEach(({ dote, origen: deDonde, idExtra, extra }) => {
            this.agregarDoteAlPersonaje(dote, deDonde, idExtra, extra);
            this.registrarFirmaDotePlantilla(dote, deDonde, idExtra, extra);
        });
    }

    /**
     * Las dotes condicionales de las plantillas («si cumple los prerrequisitos y no las tiene ya»: el vampiro, MM1, pág.
     * 258; el alumno encapuchado, *Libris Mortis*, pág. 84; la criatura sin mente, MM3, pág. 45): con las características
     * finales, cada una se da si no la tiene ya (la misma dote; sin extra, `-1` y `0` son lo mismo) y sus prerrequisitos no
     * fallan (uno que la web no sabe comprobar no la quita). Sin dote de reemplazo y sin homebrew. Sus modificadores van a
     * `destino`, como los de las demás; si alguna cambia una característica, se vuelven a calcular. `true` si da alguna.
     */
    private aplicarDotesCondicionalesDePlantillas(destino: DestinoModificadoresDote): boolean {
        const pendientes = this.dotesCondicionalesDePlantillas;
        this.dotesCondicionalesDePlantillas = [];
        let alguna = false;
        pendientes.forEach(({ dote: deLaPlantilla, origen, idExtra, extra }) => {
            const dote = this.doteDelCatalogo(toNumber(deLaPlantilla?.Id)) ?? deLaPlantilla;
            if (this.yaTieneLaDote(dote, idExtra))
                return;
            if (this.evaluarPrerrequisitosDote(dote, Math.max(0, idExtra), extra === 'No aplica' ? '' : extra).estado === 'blocked_failed')
                return;
            if (!this.agregarDoteAlPersonaje(dote, origen, idExtra, extra))
                return;
            this.registrarFirmaDotePlantilla(dote, origen, idExtra, extra);
            this.aplicarModificadoresDote(dote, origen, idExtra, extra, destino);
            alguna = true;
        });
        return alguna;
    }

    /** Si ya tiene la dote, con el mismo extra (sin extra, `-1` y `0` son lo mismo): por su id o, sin id, por su nombre. */
    private yaTieneLaDote(dote: Dote, idExtra: number): boolean {
        const id = toNumber(dote?.Id);
        const nombre = normalizarTexto(`${dote?.Nombre ?? ''}`);
        const extra = extraComparable(idExtra);
        return (this.personajeCreacion.DotesContextuales ?? []).some((entrada) =>
            (id > 0 ? toNumber(entrada?.Dote?.Id) === id : normalizarTexto(`${entrada?.Dote?.Nombre ?? ''}`) === nombre)
            && extraComparable(entrada?.Contexto?.Id_extra) === extra);
    }

    private limpiarDotesAplicadasPorPlantillas(): void {
        if (this.firmasDotesPlantillaAplicadas.size < 1)
            return;

        this.personajeCreacion.Dotes = (this.personajeCreacion.Dotes ?? []).filter((dote) =>
            !this.firmasDotesPlantillaAplicadas.has(this.getFirmaDoteLegacy(dote))
        );
        this.personajeCreacion.DotesContextuales = (this.personajeCreacion.DotesContextuales ?? []).filter((entrada) =>
            !this.firmasDotesPlantillaAplicadas.has(this.getFirmaDoteContextual(entrada))
        );
        this.firmasDotesPlantillaAplicadas.clear();
    }

    private registrarFirmaDotePlantilla(dote: Dote, origen: string, idExtra: number, extra: string): void {
        const nombre = `${dote?.Nombre ?? ''}`.trim();
        this.firmasDotesPlantillaAplicadas.add(this.getFirmaDoteNormalizada(nombre, extra, origen));
        this.firmasDotesPlantillaAplicadas.add(
            this.getFirmaDoteContextualNormalizada(toNumber(dote?.Id), nombre, idExtra, origen)
        );
    }

    private getFirmaDoteLegacy(dote: DoteLegacy): string {
        return this.getFirmaDoteNormalizada(
            `${dote?.Nombre ?? ''}`.trim(),
            `${dote?.Extra ?? ''}`.trim() || 'No aplica',
            `${dote?.Origen ?? ''}`.trim()
        );
    }

    private getFirmaDoteContextual(entrada: DoteContextual): string {
        return this.getFirmaDoteContextualNormalizada(
            toNumber(entrada?.Dote?.Id),
            `${entrada?.Dote?.Nombre ?? ''}`.trim(),
            toNumber(entrada?.Contexto?.Id_extra),
            `${(entrada?.Contexto as any)?.Origen ?? ''}`.trim()
        );
    }

    private getFirmaDoteNormalizada(nombre: string, extra: string, origen: string): string {
        return [
            normalizarTexto(nombre),
            normalizarTexto(extra),
            normalizarTexto(origen),
        ].join('|');
    }

    private getFirmaDoteContextualNormalizada(idDote: number, nombre: string, idExtra: number, origen: string): string {
        const identidad = Math.max(0, toInt(idDote)) > 0
            ? `id:${Math.max(0, toInt(idDote))}`
            : `nombre:${normalizarTexto(nombre)}`;
        return [
            identidad,
            `extra:${extraComparable(idExtra)}`,
            `origen:${normalizarTexto(origen)}`,
        ].join('|');
    }

    /** Un rango cuesta 1 en esta sesión: es de clase para lo que se reparte (`deClaseEnLaSesion`) o solo en ella. */
    private esHabilidadClaseaParaSesion(habilidad: Personaje['Habilidades'][number]): boolean {
        if (toNumber(habilidad?.Id) > 0 && this.esDeEsasDeClase(this.estadoFlujo.habilidades.classSkillTemporales, habilidad))
            return true;
        const deLaSesion = this.estadoFlujo.habilidades.deClaseEnLaSesion;
        if (Array.isArray(deLaSesion))
            return toNumber(habilidad?.Id) > 0 && this.esDeEsasDeClase(deLaSesion, habilidad);
        return !!habilidad.Clasea;
    }

    /**
     * Su tope es el de una de clase (nivel + 3): lo es en cualquiera de las clases del personaje (con sus dominios), por
     * su raza (los raciales «siempre de clase»), en sus DG raciales o de plantilla, o en esta sesión (MJ cap. 3,
     * «Personajes multiclase»); en un personaje guardado, también la que su ficha da de clase (`deClase`). El compañero,
     * solo con lo suyo. La usa también el reciclaje de la subida (el destino de los rangos).
     */
    esHabilidadDeClaseEnAlguna(habilidad: Personaje['Habilidades'][number]): boolean {
        if (habilidad.Clasea || this.esHabilidadClaseaParaSesion(habilidad))
            return true;
        if (this.estadoFlujo.habilidades.origen === 'companero_dg' || toNumber(habilidad?.Id) <= 0)
            return false;
        return this.esDeClasePorAlgunOrigen(habilidad)
            || this.esDeEsasDeClase(this.habilidadesDeClasePorSusDotes(this.nombresDeSusClases()), habilidad);
    }

    /** Si la hace de clase algo de lo anotado (`habilidadesDeClasePorOrigen`). */
    private esDeClasePorAlgunOrigen(habilidad: Personaje['Habilidades'][number], origenes = Object.keys(this.habilidadesDeClasePorOrigen)): boolean {
        return origenes.some((origen) => this.esDeEsasDeClase(this.habilidadesDeClasePorOrigen[origen] ?? [], habilidad));
    }

    /** Si esas claves (`habilidades-de-clase.ts`) hacen de clase la habilidad, por su hueco, su especialidad o su familia. */
    private esDeEsasDeClase(claves: readonly ClaveHabilidad[], habilidad: Personaje['Habilidades'][number]): boolean {
        return esDeLaLista(claves, habilidad, this.especialidadesDeHabilidad(habilidad));
    }

    /** Las especialidades de la habilidad del catálogo con ese id (vacías si no las tiene). Las usa el reciclaje. */
    especialidadesDelCatalogo(idHabilidad: number): number[] {
        return especialidadesDelHueco(this.buscarDefinicionHabilidadCatalogo(toInt(idHabilidad), '', false)?.Extras);
    }

    /**
     * Hace de clase las habilidades de `refs` (las de una clase, un dominio, un juego de sustitución o un rasgo), cada una en
     * su hueco, y devuelve sus claves (`clavesDeClase`). Las de una misma lista van a huecos distintos; con los que ya son
     * de clase por otra (la Artesanía de un guerrero que se hace pícaro) no se abre otro.
     */
    private asegurarHabilidadesDeClase(refs: ReadonlyArray<{ ref: Record<string, any>; custom?: boolean; }>): ClaveHabilidad[] {
        this.huecosDeEstaLista = new Set();
        const claves = refs.flatMap(({ ref, custom }) => {
            const habilidad = this.asegurarHabilidadDesdeReferencia(ref, { marcarClasea: true, customPreferido: !!custom });
            if (habilidad)
                this.huecosDeEstaLista!.add(claveHabilidad(habilidad));
            return this.clavesDeClaseDeLaReferencia(ref, !!custom, habilidad);
        });
        this.huecosDeEstaLista = null;
        return claves;
    }

    private clavesDeClaseDeLaReferencia(ref: Record<string, any>, custom: boolean, habilidad: Personaje['Habilidades'][number] | null): ClaveHabilidad[] {
        const { idHabilidad, idExtra } = referenciaDeHabilidad(ref);
        const especialidades = custom ? [] : habilidad ? this.especialidadesDeHabilidad(habilidad) : this.especialidadesDelCatalogo(idHabilidad);
        return clavesDeClase(habilidad, especialidades, idExtra);
    }

    /** Anota de dónde es de clase cada una (`habilidadesDeClasePorOrigen`); `reemplazar`, lo de ese origen desde cero. */
    private anotarHabilidadesDeClase(origen: string, claves: readonly ClaveHabilidad[], reemplazar = false): void {
        const anteriores = reemplazar ? [] : (this.habilidadesDeClasePorOrigen[origen] ?? []);
        this.habilidadesDeClasePorOrigen[origen] = Array.from(new Set([...anteriores, ...claves]));
    }

    /** Las que son de clase en todos los repartos (los raciales, `Se_considera_clasea`). */
    private habilidadesSiempreDeClase(): ClaveHabilidad[] {
        return this.habilidadesDeClasePorOrigen[ORIGEN_SIEMPRE_DE_CLASE] ?? [];
    }

    /**
     * Las de clase en un nivel de `clase`: lo anotado de ella, las de siempre y las de sus dotes; `null` sin lo anotado de esa clase (un
     * borrador de antes), y entonces valen las marcadas `Clasea`. Lo usan el reparto de un nivel de clase
     * (`iniciarDistribucionHabilidadesPorClase`) y el coste de un rango comprado en un nivel ya hecho (`esHabilidadDeClaseDe`).
     */
    private habilidadesDeClaseDe(clase: Clase | null | undefined): ClaveHabilidad[] | null {
        const deLaClase = this.habilidadesDeClasePorOrigen[origenDeClase(clase?.Nombre)];
        return Array.isArray(deLaClase)
            ? [...deLaClase, ...this.habilidadesSiempreDeClase(), ...this.habilidadesDeClasePorSusDotes([`${clase?.Nombre ?? ''}`])] : null;
    }

    /**
     * Las de clase en un nivel de `clase` que es de sustitución: las de la clase con las que añade su juego y sin las que
     * quita (RoS pág. 146: el cambio de la lista vale solo en ese nivel). Las de siempre (los raciales) se quedan.
     */
    private habilidadesDeClaseDelNivel(clase: Clase | null | undefined, sustitucion: NivelDeSustitucion | null): ClaveHabilidad[] | null {
        const deLaClase = this.habilidadesDeClaseDe(clase);
        if (!sustitucion || !deLaClase)
            return deLaClase;
        const { quita } = habilidadesDelJuego(sustitucion.juego);
        const siempre = new Set([...this.habilidadesSiempreDeClase(), ...this.habilidadesDeClasePorSusDotes([`${clase?.Nombre ?? ''}`])]);
        const quedan = quita.reduce((claves: ClaveHabilidad[], q) =>
            sinLaHabilidad(claves, claveDeHabilidad(q.Id_habilidad, false), this.especialidadesDelCatalogo(toInt(q.Id_habilidad)), toInt(q.Id_extra)),
            deLaClase.filter((clave) => !siempre.has(clave)));
        const anadidas = this.habilidadesDeClasePorOrigen[origenDeSustitucion(sustitucion.juego)] ?? [];
        return Array.from(new Set([...quedan, ...siempre, ...anadidas]));
    }

    /**
     * Se elige el extra de la habilidad (qué Saber, qué Artesanía): si es clásea, si ya tiene rangos, comprados como
     * transclásea, o si tiene un bonificador que se aplica a una sola (el +2 del duérgar a una Artesanía de su elección).
     */
    private esExtraElegibleParaSesion(habilidad: Personaje['Habilidades'][number]): boolean {
        return this.esHabilidadDeClaseEnAlguna(habilidad)
            || toNumber(habilidad?.Rangos) > 0
            || toNumber(habilidad?.Rangos_varios) !== 0;
    }

    /** Los rangos con los que entró en la sesión la habilidad con esa clave (`habilidad-clave.ts`): el suelo al bajar. */
    obtenerRangoInicialHabilidadSesion(clave: ClaveHabilidad): number {
        const mapa = this.estadoFlujo?.habilidades?.rangosIniciales ?? {};
        const valor = toNumber(mapa?.[clave] ?? 0);
        if (!Number.isFinite(valor))
            return 0;

        return Math.max(0, Math.trunc(valor));
    }

    /**
     * La habilidad pide su extra (qué Saber) y aún no lo tiene: tiene rangos o un bonificador que va a una sola. Uno de clase
     * sin rangos se queda libre (los cinco Saberes de un mago), salvo el que da a elegir un juego de sustitución al tomarlo.
     * También si el bonificador es para toda la familia (*Maestro del conocimiento*, +1 a todos los Saberes).
     */
    esExtraHabilidadPendienteParaSesion(habilidad: Personaje['Habilidades'][number]): boolean {
        if (!this.esExtraElegibleParaSesion(habilidad))
            return false;
        const clave = claveHabilidad(habilidad);
        const enUso = toNumber(habilidad.Rangos) > 0 || this.tieneUnBonificadorSoloSuyo(habilidad)
            || Object.entries(this.habilidadesDeClasePorOrigen).some(([origen, claves]) => esOrigenDeSustitucion(origen) && claves.includes(clave));
        if (!enUso)
            return false;
        if (!toBoolean(habilidad?.Soporta_extra))
            return false;

        return !extraHabilidadElegido(normalizarTexto(`${habilidad?.Extra ?? ''}`));
    }

    /** Tiene un bonificador que no va a todos los huecos de su familia: hay que saber a cuál. */
    private tieneUnBonificadorSoloSuyo(habilidad: Personaje['Habilidades'][number]): boolean {
        if (toNumber(habilidad.Rangos_varios) === 0)
            return false;
        const suyas = this.especialidadesDeHabilidad(habilidad);
        const huecos = this.getHabilidadesSesion().filter((otra) => sonDeLaMismaFamilia(suyas, this.especialidadesDeHabilidad(otra)));
        const bonos = (habilidad.Bonos_varios ?? []).filter((bono) => toNumber(bono?.valor) !== 0);
        return huecos.length < 2 || bonos.length < 1
            || bonos.some(({ origen }) => !huecos.every((hueco) => (hueco.Bonos_varios ?? []).some((bono) => bono.origen === origen)));
    }

    /**
     * Las especialidades que admite el hueco de una habilidad del personaje (sus `Extras`, o los del catálogo si no los
     * trae), de las que sale su familia (`habilidad-familia.ts`). Una habilidad personalizada no tiene familia.
     */
    private especialidadesDeHabilidad(habilidad: Personaje['Habilidades'][number] | null | undefined): number[] {
        if (!habilidad || habilidad.Custom)
            return [];
        const propias = especialidadesDelHueco(habilidad.Extras);
        if (propias.length > 0)
            return propias;
        return especialidadesDelHueco(this.buscarDefinicionHabilidadCatalogo(toNumber(habilidad.Id), '', false)?.Extras);
    }

    /** Otra habilidad de la misma familia (las Artesanías, los Saberes…) ya tiene ese extra. */
    existeExtraDuplicadoEnGrupoParaSesion(
        habilidadObjetivo: Personaje['Habilidades'][number],
        extraNormalizadoObjetivo: string
    ): boolean {
        if (!extraHabilidadElegido(extraNormalizadoObjetivo))
            return false;

        const familia = this.especialidadesDeHabilidad(habilidadObjetivo);
        if (familia.length < 1)
            return false;
        const claveObjetivo = claveHabilidad(habilidadObjetivo);

        return this.getHabilidadesSesion().some((habilidad) => {
            if (claveHabilidad(habilidad) === claveObjetivo)
                return false;
            if (!this.esExtraElegibleParaSesion(habilidad))
                return false;
            if (!toBoolean(habilidad?.Soporta_extra))
                return false;
            if (!sonDeLaMismaFamilia(familia, this.especialidadesDeHabilidad(habilidad)))
                return false;
            const extraNormalizado = normalizarTexto(`${habilidad?.Extra ?? ''}`);
            if (!extraHabilidadElegido(extraNormalizado))
                return false;
            return extraNormalizado === extraNormalizadoObjetivo;
        });
    }

    private tieneElExtraRepetido(habilidad: Personaje['Habilidades'][number]): boolean {
        return this.esExtraElegibleParaSesion(habilidad)
            && toBoolean(habilidad?.Soporta_extra)
            && this.existeExtraDuplicadoEnGrupoParaSesion(habilidad, normalizarTexto(`${habilidad?.Extra ?? ''}`));
    }

    /** Los huecos de una familia que tiene el personaje (Saber 1 a 5), por su id. */
    private obtenerSlotsFamilia(familia: readonly number[]): Personaje['Habilidades'][number][] {
        return this.personajeCreacion.Habilidades
            .filter((habilidad) => sonDeLaMismaFamilia(familia, this.especialidadesDeHabilidad(habilidad)))
            .sort((a, b) => toNumber(a?.Id) - toNumber(b?.Id) || compararTexto(a?.Nombre, b?.Nombre));
    }

    /**
     * El hueco de la familia (Artesanía 1, 2, 3…) ya está tomado para lo que se otorga: si se otorga como habilidad de
     * clase, si ya es de clase; si no, si ya se usa (rangos, un bonificador o de clase). Así una clase hace de clase la
     * Artesanía en la que la raza da su bonificador, en vez de saltársela.
     */
    private esSlotHabilidadOcupado(habilidad: Personaje['Habilidades'][number] | null | undefined, paraClasea = false): boolean {
        if (!habilidad)
            return true;
        if (paraClasea)
            return !!habilidad?.Clasea;
        return toNumber(habilidad?.Rangos) > 0
            || toNumber(habilidad?.Rangos_varios) > 0
            || !!habilidad?.Clasea;
    }

    /**
     * El hueco de la familia para lo que se otorga. Con una especialidad fija (Saber (los planos)), la cuenta la habilidad y
     * no el hueco: si el personaje ya la tiene en uno, es ese; si no, uno libre que no tenga ya otra especialidad elegida y, si
     * no queda otro, uno de clase que está por elegir y sin rangos (al leer una ficha guardada, solo para un bonificador).
     */
    private resolverSlotFamiliaParaOtorgamiento(
        familia: readonly number[],
        preferida: Personaje['Habilidades'][number] | null,
        paraClasea: boolean,
        extraFijo = ''
    ): Personaje['Habilidades'][number] | null {
        const slots = this.obtenerSlotsFamilia(familia);
        if (slots.length < 1)
            return preferida;

        const extraFijoNorm = normalizarTexto(extraFijo);
        if (extraFijoNorm.length > 0) {
            const conLaEspecialidad = slots.find((slot) => normalizarTexto(`${slot?.Extra ?? ''}`) === extraFijoNorm);
            if (conLaEspecialidad)
                return conLaEspecialidad;
        }
        // Sin especialidad fija vale cualquiera (`habilidades-de-clase.ts`): el que ya es de clase por otra y no se ha tomado
        // para esta lista, mejor uno por elegir. De una ficha guardada no se abre otro por elegir.
        const yaDeClase = paraClasea && extraFijoNorm.length < 1 ? slots.filter((slot) => slot.Clasea) : [];
        const sinTomar = yaDeClase.filter((slot) => !this.huecosDeEstaLista?.has(claveHabilidad(slot)));
        const deOtra = sinTomar.find((slot) => !slot.Extra_bloqueado);
        if (deOtra)
            return deOtra;
        if (this.leyendoFichaGuardada && yaDeClase.length > 0)
            return sinTomar[0] ?? yaDeClase[yaDeClase.length - 1];
        const ocupado = (slot: Personaje['Habilidades'][number]) => this.esSlotHabilidadOcupado(slot, paraClasea)
            || (extraFijoNorm.length > 0 && extraHabilidadElegido(normalizarTexto(`${slot?.Extra ?? ''}`)));

        const clavePreferida = claveHabilidad(preferida);
        if (preferida && slots.some((item) => claveHabilidad(item) === clavePreferida) && !ocupado(preferida))
            return preferida;

        const porElegir = (paraClasea && this.leyendoFichaGuardada) || extraFijoNorm.length < 1 ? undefined
            : slots.find((slot) => toNumber(slot?.Rangos) <= 0 && !extraHabilidadElegido(`${slot?.Extra ?? ''}`));
        return slots.find((slot) => !ocupado(slot)) ?? porElegir ?? sinTomar[0] ?? null;
    }

    private asegurarHabilidadDesdeReferencia(
        referencia: Record<string, any>,
        opciones: {
            customPreferido?: boolean;
            marcarClasea?: boolean;
            expandirFamiliaConDuplicados?: boolean;
            /** Lo pide un bonificador: el hueco libre al que pone la especialidad es suyo (`liberarHuecosDeBonificadores`). */
            porBonificador?: boolean;
            extraFallback?: string;
            variosFallback?: string;
        } = {}
    ): Personaje['Habilidades'][number] | null {
        const idObjetivoRaw = toNumber(
            referencia?.['Id_habilidad'] ?? referencia?.['id_habilidad'] ?? referencia?.['Id'] ?? referencia?.['id']
        );
        const nombreObjetivo = `${referencia?.['Habilidad'] ?? referencia?.['habilidad'] ?? referencia?.['Nombre'] ?? referencia?.['nombre'] ?? ''}`.trim();
        const nombreNorm = normalizarTexto(nombreObjetivo);
        // Su catálogo sale de dónde viene la referencia (`Habilidades.Custom` de la clase o la raza, `Custom` de la dote):
        // los ids de las personalizadas y los de las del catálogo son de espacios distintos y no se mezclan.
        const custom = !!(opciones.customPreferido || toBoolean(referencia?.['Custom'] ?? referencia?.['custom']));
        const detalleCatalogo = this.buscarDefinicionHabilidadCatalogo(idObjetivoRaw, nombreNorm, custom);
        const idObjetivoCatalogo = toNumber(detalleCatalogo?.Id_habilidad);
        const idObjetivo = idObjetivoRaw > 0 ? idObjetivoRaw : idObjetivoCatalogo;
        const marcarClasea = opciones.marcarClasea !== false;
        const expandirFamiliaConDuplicados = opciones.expandirFamiliaConDuplicados !== false;
        const entrenada = toBoolean(
            referencia?.['Entrenada'] ?? referencia?.['entrenada'] ?? detalleCatalogo?.Entrenada
        );
        const idCaracteristica = toNumber(
            referencia?.['Id_caracteristica'] ?? referencia?.['id_caracteristica']
            ?? referencia?.['IdCaracteristica'] ?? referencia?.['idCaracteristica']
            ?? detalleCatalogo?.Id_caracteristica
        );
        const textoCaracteristica = `${referencia?.['Caracteristica'] ?? referencia?.['caracteristica'] ?? detalleCatalogo?.Caracteristica ?? ''}`.trim();
        const soportaExtra = toBoolean(
            referencia?.['Soporta_extra'] ?? referencia?.['soporta_extra'] ?? detalleCatalogo?.Soporta_extra
        );
        const extras = this.resolverExtrasHabilidadDesdeReferencia(referencia, detalleCatalogo);
        const extraFijoReferencia = this.resolverExtraFijoDesdeReferencia(referencia, extras);
        const keyCar = this.resolverCaracteristicaPorIdOTexto(idCaracteristica, textoCaracteristica);

        // La del personaje, en el mismo catálogo: por su clave y, sin id, por su nombre.
        const existente = this.buscarHabilidadDelPersonaje(idObjetivo, nombreNorm, custom);

        const familia = custom ? [] : [especialidadesDelHueco(extras), this.especialidadesDeHabilidad(existente)]
            .find((especialidades) => especialidades.length > 0) ?? [];
        if (familia.length > 0) {
            // Sin expandir (la raza), la referencia apunta a su hueco (Artesanía 1) y se queda en él en cada recálculo, salvo que
            // pida una especialidad: la cuenta la habilidad y no el hueco, que puede tener ya otra.
            const slotFamilia = !expandirFamiliaConDuplicados && existente && !extraFijoReferencia.bloqueado
                ? existente
                : this.resolverSlotFamiliaParaOtorgamiento(familia, existente, marcarClasea, extraFijoReferencia.bloqueado ? extraFijoReferencia.valor : '');
            if (slotFamilia) {
                if (marcarClasea)
                    slotFamilia.Clasea = true;
                slotFamilia.Entrenada = slotFamilia.Entrenada === true || entrenada;
                if (soportaExtra)
                    slotFamilia.Soporta_extra = true;
                if ((slotFamilia.Extras ?? []).length < 1 && extras.length > 0)
                    slotFamilia.Extras = extras;
                if (`${slotFamilia.Car ?? ''}`.trim().length < 1) {
                    slotFamilia.Car = this.etiquetaCaracteristica(keyCar, textoCaracteristica);
                    slotFamilia.Mod_car = this.modificadorPorCaracteristica(keyCar);
                }
                if (extraFijoReferencia.bloqueado) {
                    if (slotFamilia.Extra_por_bonificador || !extraHabilidadElegido(`${slotFamilia.Extra ?? ''}`))
                        slotFamilia.Extra_por_bonificador = !!opciones.porBonificador;
                    slotFamilia.Extra = extraFijoReferencia.valor;
                    slotFamilia.Extra_bloqueado = true;
                }
                return slotFamilia;
            }
            // Sin hueco libre, una especialidad fija no pisa la que ya tiene el suyo.
            if (existente && (this.esSlotHabilidadOcupado(existente, marcarClasea) || extraFijoReferencia.bloqueado))
                return null;
        }

        if (existente) {
            // La misma regla sin su familia (el catálogo aún sin cargar): otra especialidad ya elegida no se pisa.
            const suExtra = normalizarTexto(`${existente.Extra ?? ''}`);
            if (extraFijoReferencia.bloqueado && extraHabilidadElegido(suExtra) && suExtra !== normalizarTexto(extraFijoReferencia.valor))
                return null;
            if (marcarClasea)
                existente.Clasea = true;
            existente.Entrenada = existente.Entrenada === true || entrenada;
            if (soportaExtra)
                existente.Soporta_extra = true;
            if ((existente.Extras ?? []).length < 1 && extras.length > 0)
                existente.Extras = extras;
            if (`${existente.Car ?? ''}`.trim().length < 1) {
                existente.Car = this.etiquetaCaracteristica(keyCar, textoCaracteristica);
                existente.Mod_car = this.modificadorPorCaracteristica(keyCar);
            }
            if (extraFijoReferencia.bloqueado) {
                existente.Extra = extraFijoReferencia.valor;
                existente.Extra_bloqueado = true;
            }
            return existente;
        }

        if (idObjetivo <= 0 && nombreNorm.length < 1)
            return null;

        const nuevoId = idObjetivo > 0 ? idObjetivo : this.getNuevoIdHabilidad();
        const nuevoNombre = nombreObjetivo.length > 0
            ? nombreObjetivo
            : (`${detalleCatalogo?.Nombre ?? ''}`.trim().length > 0 ? `${detalleCatalogo?.Nombre ?? ''}`.trim() : `Habilidad ${nuevoId}`);

        const nuevaHabilidad: Personaje['Habilidades'][number] = {
            Id: nuevoId,
            Nombre: nuevoNombre,
            Clasea: marcarClasea,
            Entrenada: entrenada,
            Car: this.etiquetaCaracteristica(keyCar, textoCaracteristica),
            Mod_car: this.modificadorPorCaracteristica(keyCar),
            Rangos: 0,
            Rangos_varios: 0,
            Extra: extraFijoReferencia.bloqueado
                ? extraFijoReferencia.valor
                : `${referencia?.['Extra'] ?? referencia?.['extra'] ?? opciones.extraFallback ?? ''}`,
            Extra_bloqueado: extraFijoReferencia.bloqueado,
            Varios: `${referencia?.['Varios'] ?? referencia?.['varios'] ?? opciones.variosFallback ?? ''}`,
            Custom: custom,
            Soporta_extra: soportaExtra,
            Extras: extras,
            Bonos_varios: [],
        };

        this.personajeCreacion.Habilidades = [
            ...this.personajeCreacion.Habilidades,
            nuevaHabilidad,
        ].sort(porNombre);

        return nuevaHabilidad;
    }

    /**
     * La definición de una habilidad en su catálogo: el de las personalizadas (`custom`) o el de `habilidades`, por su id
     * o, sin él, por su nombre. No se busca en el otro: sus ids son de otro espacio.
     */
    private buscarDefinicionHabilidadCatalogo(idObjetivo: number, nombreNorm: string, custom: boolean): HabilidadBasicaDetalle | null {
        const catalogo = (custom ? this.estadoFlujo.ventajas.catalogoHabilidadesCustom : this.estadoFlujo.ventajas.catalogoHabilidades) ?? [];
        if (idObjetivo > 0) {
            const porId = catalogo.find((h) => toNumber(h?.Id_habilidad) === idObjetivo) ?? null;
            if (porId)
                return porId;
        }
        if (nombreNorm.length > 0)
            return catalogo.find((h) => normalizarTexto(h?.Nombre ?? '') === nombreNorm) ?? null;
        return null;
    }

    private resolverExtrasHabilidadDesdeReferencia(
        referencia: Record<string, any>,
        detalleCatalogo: HabilidadBasicaDetalle | null
    ): Array<{ Id_extra: number; Extra: string; Descripcion: string; }> {
        const extrasRaw = Array.isArray(referencia?.['Extras'])
            ? referencia['Extras']
            : (referencia?.['Extras'] && typeof referencia['Extras'] === 'object')
                ? Object.values(referencia['Extras'])
                : [];

        const extrasReferencia = extrasRaw
            .map((extra: any) => ({
                Id_extra: toNumber(extra?.Id_extra ?? extra?.id_extra ?? extra?.Id ?? extra?.id),
                Extra: `${extra?.Extra ?? extra?.extra ?? extra?.Nombre ?? extra?.nombre ?? ''}`.trim(),
                Descripcion: `${extra?.Descripcion ?? extra?.descripcion ?? ''}`.trim(),
            }))
            .filter((extra) => extra.Id_extra > 0 || extra.Extra.length > 0 || extra.Descripcion.length > 0);
        if (extrasReferencia.length > 0)
            return extrasReferencia;

        return (detalleCatalogo?.Extras ?? []).map((extra) => ({
            Id_extra: toNumber(extra?.Id_extra),
            Extra: `${extra?.Extra ?? ''}`.trim(),
            Descripcion: `${extra?.Descripcion ?? ''}`.trim(),
        }));
    }

    private resolverExtraFijoDesdeReferencia(
        referencia: Record<string, any>,
        extrasDisponibles: Array<{ Id_extra: number; Extra: string; Descripcion: string; }>
    ): { bloqueado: boolean; valor: string; } {
        // Con la marca de la API (`Extra_comodin`), por elegir o cualquiera: no pide ninguna.
        if (toNullableText(referencia?.['Extra_comodin']) !== null)
            return { bloqueado: false, valor: '' };
        const extraRaw = `${referencia?.['Extra'] ?? referencia?.['extra'] ?? ''}`.trim();
        const extraNorm = normalizarTexto(extraRaw);
        if (extraRaw.length > 0 && extraHabilidadElegido(extraNorm))
            return { bloqueado: true, valor: extraRaw };

        const idExtra = toNumber(
            referencia?.['Id_extra'] ?? referencia?.['id_extra'] ?? referencia?.['IdExtra'] ?? referencia?.['idExtra']
        );
        if (idExtra <= 0)
            return { bloqueado: false, valor: '' };

        const encontrado = extrasDisponibles.find((item) => toNumber(item?.Id_extra) === idExtra);
        const valor = `${encontrado?.Extra ?? ''}`.trim();
        const valorNorm = normalizarTexto(valor);
        if (valor.length > 0 && extraHabilidadElegido(valorNorm))
            return { bloqueado: true, valor };

        return { bloqueado: false, valor: '' };
    }

    /** Las habilidades de la entrada de la raza (`Habilidades.Base` y `Habilidades.Custom`). */
    private referenciasHabilidadesRaza(raza: Raza | null): Array<{ raw: Record<string, any>; custom: boolean; }> {
        const habilidadesRaza = raza?.Habilidades;
        const baseRefs = (habilidadesRaza?.Base ?? []) as Record<string, any>[];
        const customRefs = (habilidadesRaza?.Custom ?? []) as Record<string, any>[];
        return [
            ...baseRefs.map((ref) => ({ raw: ref, custom: false })),
            ...customRefs.map((ref) => ({ raw: ref, custom: true })),
        ];
    }

    /**
     * Las habilidades de la raza: su bonificador racial (`Cantidad`, el +2 del elfo a Avistar) va a los rangos varios y no
     * las hace de clase (MJ cap. 2). Con DG raciales son de clase solo al repartir los puntos de esos DG
     * (`iniciarDistribucionHabilidadesPorRazaDG`); las de `Cantidad` 0 están solo para eso.
     */
    private aplicarHabilidadesOtorgadasPorRaza(
        raza: Raza | null,
        bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>
    ): void {
        const origen = `${raza?.Nombre ?? 'Raza'}`.trim() || 'Raza';
        const refs = this.referenciasHabilidadesRaza(raza);
        if (refs.length < 1)
            return;

        refs.forEach(({ raw, custom }) => {
            const { habilidad, sinHueco } = this.habilidadQueNombra(raw, custom, true);
            const cantidad = toNumber(raw['Cantidad'] ?? raw['cantidad'] ?? raw['Rangos'] ?? raw['rangos']);
            if (!habilidad || cantidad === 0 || toNumber(habilidad.Id) <= 0)
                return;
            this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), cantidad, origen, 'raza', sinHueco);
        });
    }

    /**
     * Las habilidades con cantidad de los rasgos que tiene (`Rangos` de sus `Habilidades`: el +2 a Avistar, Buscar y
     * Escuchar del aspecto dracónico de la mente, el +10 a Saltar del de las alas), también los ganados por la progresión:
     * las que cuentan siempre van a los rangos varios con el nombre del rasgo, como las de la raza y sin apilarse con ellas
     * (`sinApilarRaciales`); las que solo valen en un caso, aparte (`bonosRacialesCondicionales`). Con su especialidad, si la
     * nombran, en su hueco. Como se rehacen en cada recálculo, se van al elegir otro rasgo u otra raza.
     */
    private aplicarHabilidadesDeRasgos(raciales: RacialDetalle[], bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>): void {
        habilidadesDeRasgos(raciales)
            .filter((h) => h.condicion === null)
            .forEach((h) => {
                const { habilidad, sinHueco } = this.habilidadQueNombra(h.ref, h.custom, true);
                if (habilidad && (h.custom || toNumber(habilidad.Id) > 0))
                    this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), h.cantidad, h.origen, h.seSuma ? undefined : 'rasgo', sinHueco);
            });
    }

    /** El origen de lo que da una plantilla: su nombre (el que excluye `getOrigenesExcluidosRestauracionBorrador`). */
    private origenDePlantilla(plantilla: Plantilla): string {
        return `${plantilla?.Nombre ?? ''}`.trim() || `Plantilla ${toNumber(plantilla?.Id)}`;
    }

    /**
     * Los rasgos y los ataques especiales de sus plantillas que ya tiene por sus DG (`Raciales[].Dg` y
     * `Ataques_especiales[].Dg`: desde cuántos DG; 0, desde el principio), en sus `raciales`, con la plantilla como origen:
     * la ficha los enseña (las inmunidades del liche, el olfato del licántropo) y cuentan como los de la raza (la
     * «licantropía contraída» del licántropo infectado hace de clase Control de forma, MM1, pág. 303). El que ya tiene (de
     * la raza o de otra plantilla) no se repite.
     */
    private agregarRacialesDeSusPlantillas(raciales: RacialDetalle[]): void {
        const dgs = this.resolverDgTotalActual();
        const tiene = new Set(raciales.map((racial) => toInt(racial?.Id)).filter((id) => id > 0));
        (this.estadoFlujo.plantillas.seleccionadas ?? []).forEach((plantilla) => {
            const origen = this.origenDePlantilla(plantilla);
            [...(plantilla?.Raciales ?? []), ...(plantilla?.Ataques_especiales ?? [])]
                .filter((item) => toInt(item?.Racial?.Id) > 0 && toNumber(item?.Dg) <= dgs)
                .forEach((item) => {
                    const [racial] = this.copiarRaciales([item.Racial]);
                    if (!racial || tiene.has(toInt(racial.Id)))
                        return;
                    tiene.add(toInt(racial.Id));
                    raciales.push({ ...racial, Origen: origen });
                });
        });
    }

    private agregarRacialesDeSusAptitudes(raciales: RacialDetalle[]): void {
        const conEllos = () => conLosRasgosDeSusAptitudes(raciales, this.clasesTomadas(), this.aptitudesEnUso());
        const menos = this.rasgosSinUnNivelDe;
        const todos = menos === null ? conEllos() : this.conUnNivelMenos(menos, conEllos);
        raciales.push(...this.copiarRaciales(todos.slice(raciales.length)));
    }

    /**
     * Las habilidades que un racial hace siempre de clase (`Se_considera_clasea` de sus `Habilidades`: el uldra, Saber
     * (naturaleza), *Escarcha ardiente*, pág. 41): de clase en todos los repartos (niveles de clase y DG raciales), como
     * las `Habilidades_claseas` de un dominio. Con su especialidad, si la nombra (`Id_extra`), en su hueco.
     *
     * Y las que hace de clase su velocidad nadadora o trepadora (MM pág. 308; `habilidadesPorVelocidad`), con su +8 racial
     * en los rangos varios, que no se apila con el de la raza ni con los de sus rasgos (`sinApilarRaciales`). Va después
     * de poner sus velocidades (la raza, sus plantillas y la progresión de sus rasgos).
     */
    private aplicarHabilidadesSiempreDeClase(
        raciales: RacialDetalle[],
        bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>,
    ): void {
        const refs = (raciales ?? []).flatMap((racial) => {
            const habilidades = racial?.Habilidades;
            return [
                ...(habilidades?.Base ?? []).map((ref) => ({ ref, custom: false })),
                ...(habilidades?.Custom ?? []).map((ref) => ({ ref, custom: true })),
            ]
                .filter(({ ref }) => toBoolean(ref?.['Se_considera_clasea']));
        });
        const claves = this.asegurarHabilidadesDeClase(refs);
        habilidadesPorVelocidad(this.estadoFlujo.ventajas.catalogoHabilidades, this.personajeCreacion).forEach((porVelocidad) => {
            const habilidad = this.asegurarHabilidadDesdeReferencia({ Id_habilidad: porVelocidad.idHabilidad }, { marcarClasea: true });
            claves.push(...clavesDeClase(habilidad, [], 0));
            if (habilidad && porVelocidad.bonificador > 0)
                this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), porVelocidad.bonificador, porVelocidad.origen, 'rasgo');
        });
        this.anotarHabilidadesDeClase(ORIGEN_SIEMPRE_DE_CLASE, claves, true);
    }

    private asegurarHabilidadDesdeRaza(
        habilidadRef: Record<string, any>,
        customPreferido: boolean
    ): Personaje['Habilidades'][number] | null {
        return this.asegurarHabilidadDesdeReferencia(habilidadRef, {
            customPreferido,
            marcarClasea: false,
            expandirFamiliaConDuplicados: false,
        });
    }

    private obtenerNivelActualClase(nombreClase: string): number {
        const nombreNorm = normalizarTexto(nombreClase);
        if (nombreNorm.length < 1)
            return 0;
        const encontrada = (this.personajeCreacion.desgloseClases ?? [])
            .find((clase) => normalizarTexto(clase?.Nombre ?? '') === nombreNorm);
        return toNumber(encontrada?.Nivel);
    }

    private obtenerSiguienteNivelClase(nombreClase: string): number {
        return this.obtenerNivelActualClase(nombreClase) + 1;
    }

    /**
     * La fila de la tabla de la clase de ese nivel, con los niveles de sustitución que tiene de ella (y el que toma ahora):
     * sin lo que quitan, con lo que da el suyo y con sus ajustes (`detalleConSustituciones`). Una aptitud de un juego cuyo
     * extra es el mismo en todos sus niveles (`Extra_del_juego`) lleva el que eligió en el primero.
     */
    private obtenerDetalleNivelClase(clase: Clase, nivel: number): ClaseNivelDetalle | null {
        const detalle = detalleConSustituciones(clase, nivel, this.sustitucionesTomadasDe(clase));
        return detalle ? this.conExtrasDelJuego(detalle) : null;
    }

    /** Los niveles de sustitución que tiene de la clase (`Orden_niveles`) y el elegido para su siguiente nivel. */
    private sustitucionesTomadasDe(clase: Clase | null | undefined): NivelSustitucionTomado[] {
        const idClase = toInt(clase?.Id);
        if (idClase <= 0)
            return [];
        const tomados = sustitucionesDeLaClase(this.personajeCreacion?.Orden_niveles, idClase);
        const pendiente = this.sustitucionPendiente;
        if (pendiente && pendiente.idClase === idClase && !tomados.some((t) => t.nivelClase === pendiente.nivelClase))
            tomados.push({ nivelClase: pendiente.nivelClase, idNivelSustitucion: pendiente.idNivelSustitucion });
        return tomados;
    }

    /** El nivel de sustitución de ese nivel de la clase (el tomado o el elegido para el siguiente), o `null` si es estándar. */
    sustitucionDelNivelDeClase(clase: Clase | null | undefined, nivelClase: number): NivelDeSustitucion | null {
        return sustitucionDelNivel(clase, this.sustitucionesTomadasDe(clase), nivelClase);
    }

    /** Con `Extra_del_juego`, el extra que ya eligió para esa aptitud en otro nivel del juego (sus `Claseas`). */
    private conExtrasDelJuego(detalle: ClaseNivelDetalle): ClaseNivelDetalle {
        const delJuego = (detalle.Especiales ?? []).filter((e) => (e as any)?.Extra_del_juego === true && e?.Extra_comodin === 'elegir');
        if (delJuego.length < 1)
            return detalle;
        return {
            ...detalle,
            Especiales: detalle.Especiales.map((e) => {
                if (!delJuego.includes(e))
                    return e;
                const id = toInt((e?.Especial as Record<string, any>)?.['Id']);
                const ya = (this.personajeCreacion?.Claseas ?? []).find((c: any) => toInt(c?.Id) === id && toInt(c?.Id_extra) > 0) as any;
                return ya ? { ...e, Id_extra: toInt(ya.Id_extra), Extra: `${ya.Extra ?? ''}`, Extra_comodin: null } : e;
            }),
        };
    }

    /** Si la campaña deja tomar niveles de sustitución (la creación, con su política; la subida, con `politicaCompra`). */
    setPermiteNivelesSustitucion(permite: boolean): void {
        this.permiteNivelesSustitucion = permite !== false;
    }

    /**
     * Los niveles de sustitución que puede tomar en el siguiente nivel de la clase (uno por juego que lo tenga), con lo que
     * dicen sus requisitos ahora (D3): si los cumple, por qué no y los avisos de lo que no se puede comprobar (D6). Vacío si
     * la campaña no los deja o la clase no tiene ninguno en ese nivel.
     */
    opcionesDeSustitucionSiguienteNivel(clase: Clase): OpcionDeSustitucion[] {
        if (!this.permiteNivelesSustitucion)
            return [];
        const siguiente = this.obtenerNivelActualClase(clase?.Nombre ?? '') + 1;
        const opciones = opcionesDeSustitucion(clase, siguiente)
            .filter((opcion) => this.manualesDeLaCampana?.ofrece(opcion.juego) !== false);
        if (opciones.length < 1)
            return [];
        const contexto = this.contextoRequisitosSustitucion();
        return opciones.map((opcion) => {
            const evaluacion = evaluarRequisitosDeSustitucion(opcion.juego, siguiente, contexto);
            if (!this.sustitucionSinDominiosQueElegir(opcion))
                return { ...opcion, ...evaluacion };
            return {
                ...opcion,
                ...evaluacion,
                cumple: false,
                motivos: [...evaluacion.motivos, `No cumple: ${MOTIVO_SUSTITUCION_SIN_DOMINIOS}`],
                faltan: [...evaluacion.faltan, MOTIVO_SUSTITUCION_SIN_DOMINIOS],
            };
        });
    }

    /**
     * Un nivel de sustitución que quita los dominios de la clase y no deja ninguno entre los que elegir (sin `Dominios`,
     * o ninguno que admita su alineamiento o la ficha oficial): no se puede tomar, y la clase conserva los suyos.
     */
    private sustitucionSinDominiosQueElegir(sustitucion: NivelDeSustitucion | null): boolean {
        const refs = dominiosDeLaSustitucion(sustitucion);
        return !!refs && this.dominiosDeUnaSustitucion(refs).length < 1;
    }

    /**
     * Elige el nivel de sustitución del siguiente nivel de la clase (o el estándar, con `null`) antes de aplicarlo: los
     * opcionales, los extras y el resto de lo que pide el nivel se leen ya con él. `false` si no es de ese nivel de la clase,
     * la campaña no los deja o no cumple sus requisitos (y se queda el estándar).
     */
    elegirSustitucionSiguienteNivel(clase: Clase, idNivelSustitucion: number | null): boolean {
        const idClase = toInt(clase?.Id);
        const siguiente = this.obtenerNivelActualClase(clase?.Nombre ?? '') + 1;
        this.sustitucionPendiente = null;
        if (idNivelSustitucion === null || toInt(idNivelSustitucion) <= 0)
            return true;
        const opcion = this.opcionesDeSustitucionSiguienteNivel(clase).find((o) => o.nivel.Id === toInt(idNivelSustitucion));
        if (!opcion || !opcion.cumple || idClase <= 0)
            return false;
        this.sustitucionPendiente = { idClase, nivelClase: siguiente, idNivelSustitucion: opcion.nivel.Id };
        return true;
    }

    /** El nivel de sustitución elegido para el siguiente nivel (sin aplicar todavía), o `null`. */
    getSustitucionPendiente(): { idClase: number; nivelClase: number; idNivelSustitucion: number; } | null {
        return this.sustitucionPendiente ? { ...this.sustitucionPendiente } : null;
    }

    /**
     * Los requisitos de un juego para el nivel `nivelClase` de su clase con lo que tiene ahora (el personaje de antes de
     * subir): lo que mira el reciclaje de un nivel de sustitución (`reciclaje-nivel-sustitucion.ts`).
     */
    requisitosDeSustitucionAhora(juego: SustitucionDetalle, nivelClase: number): EvaluacionRequisitosSustitucion {
        return evaluarRequisitosDeSustitucion(juego, nivelClase, this.contextoRequisitosSustitucion());
    }

    /**
     * Los requisitos de un juego para el nivel `nivelClase` de su clase con lo que tenía al tomar el nivel `indice` de su
     * registro (`Orden_niveles`), a punto de tomarlo: el reciclaje de un nivel los pide ahora y cuando eligió el nivel
     * original (MJ II, pág. 197). Desde lo de ahora, sin lo que llegó en ese nivel y los siguientes según su registro: sus
     * rangos y sus dotes (los tipos de dote). Lo que no está en el registro (la raza, el alineamiento, la deidad) lo mira la
     * API con la ficha de entonces (`sustitucionesQueNoCumplia` de la sesión). `null` si no se sabe el orden de ese nivel.
     */
    requisitosDeSustitucionAlTomarlo(juego: SustitucionDetalle, nivelClase: number, indice: number): EvaluacionRequisitosSustitucion | null {
        const orden = this.personajeCreacion?.Orden_niveles ?? [];
        if (indice < 0 || indice >= orden.length || this.ordenConocidoNiveles[indice] === false)
            return null;
        const elecciones = orden.slice(indice).flatMap((n) => n?.elecciones ?? []);
        const dotes = sinLasDotesDe(this.personajeCreacion?.DotesContextuales ?? [], elecciones,
            (d) => ({ id: d?.Dote?.Id, idExtra: d?.Contexto?.Id_extra }));
        const contexto = this.contextoRequisitosSustitucion();
        return evaluarRequisitosDeSustitucion(juego, nivelClase, {
            ...contexto,
            habilidades: sinLosRangosDe(contexto.habilidades, elecciones),
            tiposDeDote: this.tiposDeDoteDe(dotes),
        });
    }

    /** El nivel de la clase en que está ahora (su entrada del desglose), 0 si no la tiene. */
    nivelActualDeLaClase(clase: Clase | null | undefined): number {
        return this.obtenerNivelActualClase(clase?.Nombre ?? '');
    }

    /**
     * Cambia en el registro el nivel de sustitución de un nivel que ya tiene (el reciclaje R8, tanda 2; MJ II, pág. 197):
     * `idNivelSustitucion` (`null`, el estándar) en el nivel `nivelClase` de `idClase`, con lo que va con él en el motor y
     * no es una fila de su tabla: los ajustes de ataque base y salvaciones, las habilidades de clase del juego (D14) y los
     * conocidos que da sin elegirlos (`Conocido`). Lo de las filas de la tabla (sus aptitudes y sus dotes) lo cambia quien
     * llama con `aplicarCambiosDeRasgo`. `false` si no tiene ese nivel o el nivel no es de esa clase y ese nivel.
     */
    cambiarNivelDeSustitucion(idClase: number, nivelClase: number, idNivelSustitucion: number | null): boolean {
        const clase = this.claseDelCatalogo(idClase);
        const nivel = nivelDelOrden(this.personajeCreacion?.Orden_niveles, { idClase: toInt(idClase), nivelClase: toInt(nivelClase) });
        if (!clase || !nivel)
            return false;
        const nuevo = toInt(idNivelSustitucion) > 0 ? nivelDeSustitucion(clase, idNivelSustitucion) : null;
        if (toInt(idNivelSustitucion) > 0 && (!nuevo || nuevo.nivel.Nivel !== toInt(nivelClase)))
            return false;
        // La fila que cuenta para el ataque base y las salvaciones: la de su último nivel que no es épico.
        const actual = this.obtenerNivelActualClase(clase.Nombre) - this.nivelesEpicosDeClase(toInt(clase.Id));
        const viejo = this.sustitucionDelNivelDeClase(clase, nivelClase);
        const detalleAntes = this.obtenerDetalleNivelClase(clase, actual);
        ponerNivelDeSustitucion(nivel, nuevo?.nivel.Id ?? null);
        const detalleDespues = this.obtenerDetalleNivelClase(clase, actual);
        this.anotarSustitucionesEnElDesglose(clase);
        // Los ajustes de los niveles de sustitución (el −1 al ataque base de la prole de Bahamut): la diferencia, en su nivel
        // (un nivel épico no cuenta en ellos).
        if (detalleAntes && detalleDespues && toInt(nivelClase) <= actual) {
            this.aplicarDeltaAtaqueBaseClase(clase.Nombre, toInt(nivelClase), detalleDespues, detalleAntes);
            this.recalcularDerivadasPorCombate();
            this.aplicarDeltaSalvacionesClase(clase.Nombre, toInt(nivelClase), detalleDespues, detalleAntes);
        }
        // Las habilidades de clase del juego que se va, si no le queda otro nivel suyo; las del que entra.
        if (viejo && !this.sustitucionesTomadasDe(clase).some((t) => nivelDeSustitucion(clase, t.idNivelSustitucion)?.juego.Id === viejo.juego.Id)) {
            const origen = origenDeSustitucion(viejo.juego);
            const salen = this.habilidadesDeClasePorOrigen[origen] ?? [];
            delete this.habilidadesDeClasePorOrigen[origen];
            (this.personajeCreacion.Habilidades ?? []).filter((h) => h.Clasea && this.esDeEsasDeClase(salen, h))
                .forEach((h) => h.Clasea = this.esDeClasePorAlgunOrigen(h));
        }
        this.aplicarHabilidadesDeSustitucion(nuevo);
        // Los conocidos que daba sin elegirlos el que se va (si el nuevo no los da) salen; los del nuevo, entran.
        const entran = new Set(conjurosConocidosDelNivel(nuevo).map((c) => c.Id));
        const claseNorm = normalizarTexto(clase.Nombre);
        conjurosConocidosDelNivel(viejo).filter((c) => !entran.has(c.Id)).forEach((c) =>
            sacarPrimero(this.personajeCreacion.Conjuros ?? [], (x) => toNumber(x?.Id) === c.Id && esConjuroDeLaClase(x, claseNorm)));
        this.aplicarConjurosConocidosDeSustitucion(clase, nuevo, toInt(nivelClase));
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCaracteristicas();
        return true;
    }

    /** Lo que miran los requisitos de un juego (`evaluarRequisitosDeSustitucion`), con lo que tiene ahora. */
    private contextoRequisitosSustitucion(): ContextoRequisitosSustitucion {
        const alineamiento = `${this.personajeCreacion?.Alineamiento ?? ''}`;
        const escuela = `${this.personajeCreacion?.Escuela_especialista?.Nombre ?? ''}`.trim();
        return {
            identidad: this.identidadPrerrequisitosActual(),
            alineamientoBasicoId: getAlineamientoBasicoIdPorNombre(alineamiento),
            genero: `${this.personajeCreacion?.Genero ?? ''}`,
            deidad: this.deidadParaPrerrequisitos(),
            habilidades: this.habilidadesParaPrerrequisitos(),
            tiposDeDote: this.tiposDeDoteDe(this.personajeCreacion?.DotesContextuales ?? []),
            escuelaEspecialista: escuela.length > 0 ? { id: this.resolverIdEscuelaPorNombre(escuela), nombre: escuela } : null,
            // Sus dominios (el clérigo raptorán; B2 (1b)).
            dominios: (this.personajeCreacion.Dominios ?? [])
                .map((item) => `${item?.Nombre ?? ''}`.trim())
                .filter((nombre) => nombre.length > 0)
                .map((nombre) => ({ id: this.resolverIdDominioPorNombre(nombre), nombre })),
            // Sus aptitudes, con las que cumplen como otras (`clase_especial`: el Bastón Púrpura; tanda 11, E6).
            aptitudes: this.aptitudesParaPrerrequisitos({ sinLasPerdidas: true }),
        };
    }

    /** Los tipos de esas dotes (para `tipo_dote`), del catálogo o de la propia dote. */
    private tiposDeDoteDe(dotes: ReadonlyArray<DoteContextual>): ContextoRequisitosSustitucion['tiposDeDote'] {
        return dotes
            .flatMap((d) => (this.doteDelCatalogo(toNumber(d?.Dote?.Id))?.Tipos ?? (d?.Dote as any)?.Tipos ?? []) as any[])
            .map((t: any) => ({ id: toInt(t?.Id) > 0 ? toInt(t?.Id) : null, nombre: `${t?.Nombre ?? ''}` }));
    }

    /**
     * Las habilidades de clase que añade el juego del nivel de sustitución: de clase para el máximo de rangos (D14, como las
     * de cualquier clase que tiene), anotadas con el origen del juego. Su coste de clase es solo el de su nivel
     * (`iniciarDistribucionHabilidadesPorClase`).
     */
    private aplicarHabilidadesDeSustitucion(sustitucion: NivelDeSustitucion | null): void {
        if (!sustitucion)
            return;
        const { anade } = habilidadesDelJuego(sustitucion.juego);
        if (anade.length < 1)
            return;
        this.anotarHabilidadesDeClase(origenDeSustitucion(sustitucion.juego),
            this.asegurarHabilidadesDeClase(anade.map((ref) => ({ ref: ref as unknown as Record<string, any> }))));
        this.personajeCreacion.Habilidades = this.personajeCreacion.Habilidades.slice().sort(porNombre);
    }

    /** Los conjuros que el nivel de sustitución le hace conocer sin elegirlos (`Conocido`), como de su clase. */
    private aplicarConjurosConocidosDeSustitucion(clase: Clase, sustitucion: NivelDeSustitucion | null, nivelClase: number): void {
        conjurosConocidosDelNivel(sustitucion).forEach((ref) => {
            if (this.esConjuroYaConocidoPorClase(clase.Nombre, ref.Id))
                return;
            const conjuro = this.obtenerConjuroCatalogoPorId(ref.Id) ?? this.crearConjuroPlaceholderDesdeClase(clase, ref, nivelClase);
            this.agregarConjuroSesionAPersonaje({
                claseObjetivo: { id: toInt(clase.Id), nombre: clase.Nombre },
                nivelesPorConjuro: { [ref.Id]: ref.Nivel },
                origen: origenDeNivelDeClase(clase.Nombre, nivelClase),
                nivel: { idClase: toInt(clase.Id), nivelClase },
            } as unknown as ConjurosSesionStateEntrada, conjuro);
        });
    }

    private obtenerClaseCatalogoPorNombre(nombreClase: string): Clase | null {
        const nombreNorm = normalizarTexto(nombreClase);
        if (nombreNorm.length < 1)
            return null;
        return this.catalogoClases.find((item) =>
            normalizarTexto(item?.Nombre ?? '') === nombreNorm
        ) ?? null;
    }

    private usaConjurosDiariosParaNivelLanzador(clase: Clase | null | undefined): boolean {
        return !!clase?.Conjuros?.Arcanos
            || !!clase?.Conjuros?.Divinos;
    }

    private tieneLanzamientoPropio(clase: Clase | null | undefined): boolean {
        return this.usaConjurosDiariosParaNivelLanzador(clase)
            || !!clase?.Conjuros?.Psionicos;
    }

    private puedeAumentarLanzador(clase: Clase | null | undefined): boolean {
        return !!clase?.Aumenta_clase_lanzadora;
    }

    private detalleCuentaComoNivelLanzadorBase(clase: Clase | null | undefined, detalleNivel: ClaseNivelDetalle | null | undefined): boolean {
        if (!clase || !detalleNivel)
            return false;
        if (this.usaConjurosDiariosParaNivelLanzador(clase))
            return this.tieneAccesoRealConjurosDiarios(detalleNivel);
        if (!!clase?.Conjuros?.Psionicos)
            return toInt(detalleNivel?.Nivel_max_poder_accesible_nivel_lanzadorPsionico) >= 0;
        return false;
    }

    private requierePrimerEscalonLanzadorEnNivelUno(clase: Clase | null | undefined): boolean {
        if (!this.tieneLanzamientoPropio(clase))
            return false;
        return this.listadoConjurosDe(clase).some((ref) => Math.max(0, toNumber(ref?.Nivel)) === 0);
    }

    private obtenerNivelesClaseQueAumentanNivelLanzador(clase: Clase | null | undefined): number[] {
        if (!this.tieneLanzamientoPropio(clase))
            return [];
        return (clase?.Desglose_niveles ?? [])
            .filter((detalle) => this.detalleCuentaComoNivelLanzadorBase(clase, detalle))
            .map((detalle) => Math.max(1, toInt(detalle?.Nivel)))
            .filter((nivel, index, lista) => nivel > 0 && lista.indexOf(nivel) === index)
            .sort((a, b) => a - b);
    }

    private obtenerNivelLanzadorBaseClase(nombreClase: string, nivelClaseMaximo?: number): number {
        const clase = this.obtenerClaseCatalogoPorNombre(nombreClase);
        if (!this.tieneLanzamientoPropio(clase))
            return 0;
        const nivelLimite = nivelClaseMaximo === undefined
            ? this.obtenerNivelActualClase(nombreClase)
            : Math.max(0, toInt(nivelClaseMaximo));
        if (nivelLimite < 1)
            return 0;
        return this.obtenerNivelesClaseQueAumentanNivelLanzador(clase)
            .filter((nivelClase) => nivelClase <= nivelLimite)
            .length;
    }

    private obtenerDetallePorNivelLanzadorClase(clase: Clase | null | undefined, nivelLanzador: number): ClaseNivelDetalle | null {
        const nivelObjetivo = Math.max(0, toInt(nivelLanzador));
        if (!clase || nivelObjetivo < 1)
            return null;
        const hitos = this.obtenerNivelesClaseQueAumentanNivelLanzador(clase);
        const nivelClase = hitos[nivelObjetivo - 1];
        if (!Number.isFinite(nivelClase) || nivelClase < 1)
            return null;
        return this.obtenerDetalleNivelClase(clase, nivelClase);
    }

    /**
     * MJ cap. 3, monje y paladín: quien gana un nivel de otra clase ya no puede volver a subir la suya. Antes de aplicar
     * un nivel de `clase`, cierra las que ya tiene con `Multiclase_restringida` (un dato de la clase, no su nombre), salvo
     * las que su raza deja dejar y retomar (`Clases_multiclase_libre`, por su id: el paladín de la prole de Bahamut y del
     * nacido del Infierno, el paladín y el monje del iluminiano) y salvo que `clase` no la cierre
     * (`esClaseCompatibleConRestringida`: el paladín que se hace hospitalario, El divino completo, pág. 48; un paso racial).
     */
    private cerrarClasesPorMulticlase(clase: Clase): void {
        const nombreNuevo = normalizarTexto(clase?.Nombre ?? '');
        const libres = new Set((this.razaSeleccionada?.Clases_multiclase_libre ?? []).map((libre) => toInt(libre?.Id)));
        // Las compatibles con condición miran las clases que tiene, con la nueva (el pícaro del paladín inquisidor).
        const contexto = this.contextoCompatibles([
            ...(this.personajeCreacion.desgloseClases ?? []).map((entrada) => toInt(this.obtenerClaseDeDesglose(entrada)?.Id)),
            toInt(clase?.Id),
        ]);
        (this.personajeCreacion.desgloseClases ?? []).forEach((entrada) => {
            const nombre = normalizarTexto(entrada?.Nombre ?? '');
            if (nombre.length < 1 || nombre === nombreNuevo || toNumber(entrada?.Nivel) < 1)
                return;
            const catalogo = this.obtenerClaseDeDesglose(entrada);
            if (catalogo?.Multiclase_restringida === true && !libres.has(toInt(catalogo.Id))
                && !esClaseCompatibleConRestringida(catalogo, toInt(clase?.Id), contexto))
                this.clasesCerradasPorMulticlase.add(nombre);
        });
    }

    /** Las clases que tiene el personaje y cómo buscar una en el catálogo, para `esClaseCompatibleConRestringida`. */
    private contextoCompatibles(tiene: number[]): ContextoCompatibles {
        return { tiene: tiene.filter((id) => id > 0), clase: (id) => this.claseDelCatalogo(id) };
    }

    /** Los niveles de sustitución de la clase en su entrada del desglose (`Niveles_sustitucion`), como en la ficha guardada. */
    private anotarSustitucionesEnElDesglose(clase: Clase): void {
        const entrada = (this.personajeCreacion.desgloseClases ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === normalizarTexto(clase?.Nombre ?? ''));
        if (!entrada)
            return;
        const niveles = sustitucionesDeLaClase(this.personajeCreacion.Orden_niveles, toInt(clase?.Id))
            .map((t) => ({ t, s: sustitucionDelNivel(clase, [t], t.nivelClase) }))
            .filter((x) => !!x.s)
            .map(({ t, s }) => ({ nivelClase: t.nivelClase, id: t.idNivelSustitucion, sustitucion: { id: s!.juego.Id, nombre: s!.juego.Nombre } }));
        if (niveles.length > 0)
            entrada.Niveles_sustitucion = niveles;
        else
            delete entrada.Niveles_sustitucion;
    }

    private actualizarDesgloseClase(clase: Clase, nivel: number): void {
        const nombre = `${clase?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;

        const nombreNorm = normalizarTexto(nombre);
        const nivelNormalizado = Math.max(1, toInt(nivel));
        // La característica con la que lanza y, si es otra, la de la CD, como las da la API en la ficha guardada (`clases[]`).
        const caracteristicas = {
            Caracteristica_lanzamiento: tieneTextoVisible(clase?.Mod_salv_conjuros) ? `${clase.Mod_salv_conjuros}`.trim() : null,
            ...(tieneTextoVisible(clase?.Mod_cd_conjuros) ? { Caracteristica_cd: `${clase.Mod_cd_conjuros}`.trim() } : {}),
        };
        const desglose = [...(this.personajeCreacion.desgloseClases ?? [])];
        const index = desglose.findIndex((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);

        const idClase = toInt(clase?.Id) > 0 ? toInt(clase.Id) : undefined;
        if (index >= 0) {
            desglose[index] = {
                Id: idClase ?? desglose[index].Id,
                Nombre: desglose[index].Nombre,
                Nivel: nivelNormalizado,
                // Los DG que da a su nivel: en una clase con tabla (el engendro vampírico 5.º, 3), distintos del nivel.
                Dgs: dgsDeClase(clase, nivelNormalizado),
                ...caracteristicas,
            };
        } else {
            desglose.push({
                Id: idClase,
                Nombre: nombre,
                Nivel: nivelNormalizado,
                // Los DG que da a su nivel: en una clase con tabla (el engendro vampírico 5.º, 3), distintos del nivel.
                Dgs: dgsDeClase(clase, nivelNormalizado),
                ...caracteristicas,
            });
        }

        this.personajeCreacion.desgloseClases = desglose;
        this.regenerarTextoClasesDesdeDesglose();
    }

    private regenerarTextoClasesDesdeDesglose(): void {
        this.personajeCreacion.Clases = resumenClases(this.personajeCreacion.desgloseClases);
    }

    private aplicarDeltaAtaqueBaseClase(
        nombreClase: string,
        nivel: number,
        detalleSiguiente: ClaseNivelDetalle,
        detalleAnterior: ClaseNivelDetalle | null
    ): void {
        const ataqueSiguiente = primerEntero(detalleSiguiente?.Ataque_base) ?? 0;
        const ataqueAnterior = detalleAnterior
            ? (primerEntero(detalleAnterior?.Ataque_base) ?? 0)
            : 0;
        const delta = ataqueSiguiente - ataqueAnterior;
        if (delta === 0)
            return;

        const ataqueActual = primerEntero(this.personajeCreacion.Ataque_base) ?? 0;
        this.personajeCreacion.Ataque_base = textoAtaqueBase(ataqueActual + delta);
    }

    private aplicarDeltaSalvacionesClase(
        nombreClase: string,
        nivel: number,
        detalleSiguiente: ClaseNivelDetalle,
        detalleAnterior: ClaseNivelDetalle | null
    ): void {
        const origen = origenDeNivelDeClase(nombreClase, nivel);
        const definiciones: Array<{ key: SalvacionKey; campo: 'Fortaleza' | 'Reflejos' | 'Voluntad'; }> = [
            { key: 'fortaleza', campo: 'Fortaleza' },
            { key: 'reflejos', campo: 'Reflejos' },
            { key: 'voluntad', campo: 'Voluntad' },
        ];

        definiciones.forEach(({ key, campo }) => {
            const siguiente = primerEntero(detalleSiguiente?.Salvaciones?.[campo]) ?? 0;
            const previo = detalleAnterior
                ? (primerEntero(detalleAnterior?.Salvaciones?.[campo]) ?? 0)
                : 0;
            const delta = siguiente - previo;
            if (delta === 0)
                return;
            this.personajeCreacion.Salvaciones[key].modsClaseos.push({
                valor: delta,
                origen,
            });
        });
    }

    /**
     * Las habilidades del catálogo que la clase hace de clase: las de `Habilidades.Base` y las que lo son solo con un
     * alineamiento básico (`Habilidades.Por_alineamiento`: el nacido del alma) o con su disciplina psiónica
     * (`Habilidades.Por_disciplina`). Las personalizadas van aparte (`habilidadesCustomDeLaClase`). Las usan el primer nivel de la clase y el reciclaje de la subida (la clase que sube).
     */
    habilidadesDeClaseDeLaClase(clase: Clase): Record<string, any>[] {
        return [...(clase?.Habilidades?.Base ?? []) as Record<string, any>[], ...this.habilidadesPorAlineamientoDeClase(clase),
            ...this.habilidadesDeSuDisciplina(clase).filter((ref) => !ref.custom).map(({ ref }) => ref)];
    }

    /** Las personalizadas que la clase hace de clase: las de `Habilidades.Custom` y las de su disciplina psiónica. */
    private habilidadesCustomDeLaClase(clase: Clase): Record<string, any>[] {
        return [...(clase?.Habilidades?.Custom ?? []), ...this.habilidadesDeSuDisciplina(clase).filter((ref) => ref.custom).map(({ ref }) => ref)];
    }

    /** Las de `Habilidades.Por_disciplina` de la disciplina en la que se especializa el personaje. */
    private habilidadesDeSuDisciplina(clase: Clase | null | undefined): Array<{ ref: Record<string, any>; custom: boolean; }> {
        const suya = normalizarTexto(this.personajeCreacion?.Disciplina_especialista?.Nombre ?? '');
        return (clase?.Habilidades?.Por_disciplina ?? [])
            .filter((item) => suya.length > 0 && normalizarTexto(item.Disciplina.Nombre) === suya)
            .map((item) => referenciaParaAsegurar(item));
    }

    private aplicarHabilidadesPrimerNivelClase(clase: Clase): void {
        const refsBase = (clase?.Habilidades?.Base ?? []);
        const refsCustom = this.habilidadesCustomDeLaClase(clase);
        if (refsBase.length < 1 && refsCustom.length < 1)
            return;

        this.anotarHabilidadesDeClase(origenDeClase(clase?.Nombre), this.asegurarHabilidadesDeClase([
            ...this.habilidadesDeClaseDeLaClase(clase).map((ref) => ({ ref })),
            ...refsCustom.map((ref) => ({ ref, custom: true })),
        ]));

        this.personajeCreacion.Habilidades = this.personajeCreacion.Habilidades
            .slice()
            .sort(porNombre);
    }

    /** Las habilidades de `Habilidades.Por_alineamiento` de la clase que coinciden con el alineamiento básico del personaje. */
    private habilidadesPorAlineamientoDeClase(clase: Clase): Record<string, any>[] {
        const alineamiento = `${this.personajeCreacion.Alineamiento ?? ''}`.trim();
        const idBasico = getAlineamientoBasicoIdPorNombre(alineamiento);
        return (clase?.Habilidades?.Por_alineamiento ?? [])
            .filter((item) => normalizarTexto(item.Alineamiento?.Nombre ?? '') === normalizarTexto(alineamiento)
                || (idBasico > 0 && toInt(item.Alineamiento?.Id) === idBasico))
            .map((item) => ({ Id_habilidad: item.Id_habilidad, Habilidad: item.Habilidad, Id_extra: item.Id_extra, Extra: item.Extra }));
    }

    private getNuevoIdHabilidad(): number {
        return (this.personajeCreacion.Habilidades ?? [])
            .reduce((maximo, habilidad) => Math.max(maximo, toNumber(habilidad?.Id)), 0) + 1;
    }

    private aplicarIdiomasPrimerNivelClase(clase: Clase): void {
        const origen = origenDeNivelDeClase(clase.Nombre, 1);
        this.aplicarIdiomasAutomaticos(origen, clase?.Idiomas ?? [])
            .forEach((idioma) => this.apuntarIdiomaEnNivel(idioma, origen));
    }

    /** Un idioma del nivel en curso, con su id (el de su catálogo si no lo trae). */
    private apuntarIdiomaEnNivel(idioma: { Nombre?: string; Id?: number; }, origen: string): void {
        const idIdioma = toInt(idioma?.Id) || toInt(this.resolverIdIdiomaPorNombre(`${idioma?.Nombre ?? ''}`));
        if (idIdioma > 0)
            this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'idioma', idElemento: idIdioma, origen });
    }

    /** Apunta una elección en su nivel de clase (`Orden_niveles[].elecciones`); sin nivel, no se apunta. */
    private apuntarEnNivel(nivel: RefNivelTomado | null | undefined, eleccion: PersonajeCreateNivelEleccionDto): void {
        apuntarEleccion(this.personajeCreacion?.Orden_niveles, nivel, eleccion);
    }

    /** Los dominios que elige la clase en su primer nivel: el dato de la clase (el clérigo, 2; MJ cap. 3). */
    private resolverCantidadDominiosNivelClase(
        clase: Clase,
        _detalleSiguiente: ClaseNivelDetalle,
        siguienteNivel: number
    ): number {
        if (siguienteNivel !== 1)
            return 0;
        return Math.max(0, toInt(clase?.Conjuros?.Dominio_cantidad));
    }

    /**
     * Los dominios que puede elegir: los de su deidad (sin deidad, todos) y, de los de alineamiento, solo los que
     * coinciden con el suyo (MJ cap. 3, Clérigo: un clérigo neutral maligno no puede elegir Bien), sin los que ya tiene y,
     * si la ficha es oficial, sin los homebrew. Al crear y en el reciclaje de un dominio (`reciclaje-dominio-escuela.ts`).
     * Con niveles de la clase de su lanzamiento racial, tampoco los de su raza, que ya son sus dominios de clase (E4,
     * tanda 8q: el espiritista de un lamasu clérigo; tenerlo dos veces no da nada más; la API lo rechaza con
     * `400 dominio_de_su_raza`).
     */
    dominiosQuePuedeElegir(_clase: Clase): ClaseDominioPendiente[] {
        const dominiosPropiosDeidad = this.obtenerDominiosDeidadSeleccionada();
        const fuente = dominiosPropiosDeidad.length > 0
            ? dominiosPropiosDeidad
            : this.catalogoDominios;
        const dominiosActuales = new Set(
            [...(this.personajeCreacion.Dominios ?? []), ...this.dominiosDeSuRazaConPoder()]
                .map((dominio) => normalizarTexto(dominio?.Nombre ?? ''))
                .filter((nombre) => nombre.length > 0)
        );

        return this.opcionesDeDominio(fuente
            .filter((dominio) => toNumber(dominio?.Id) > 0 && `${dominio?.Nombre ?? ''}`.trim().length > 0)
            .filter((dominio) => !dominiosActuales.has(normalizarTexto(dominio?.Nombre ?? ''))));
    }

    /**
     * Los `dominios` que admite su alineamiento (`dominioPermiteAlineamiento`) y, si la ficha es oficial, sin los homebrew,
     * como opciones del selector, por nombre (`dominiosQuePuedeElegir` y `dominiosDeUnaSustitucion`).
     */
    private opcionesDeDominio(dominios: ReadonlyArray<DominioDetalle>): ClaseDominioPendiente[] {
        const excluirHomebrew = this.personajeCreacion.Oficial !== false;
        const idAlineamiento = getAlineamientoBasicoIdPorNombre(`${this.personajeCreacion.Alineamiento ?? ''}`);
        return dominios
            .filter((dominio) => !excluirHomebrew || dominio?.Oficial !== false)
            .filter((dominio) => this.dominioPermiteAlineamiento(dominio, idAlineamiento))
            .map((dominio) => ({
                id: toNumber(dominio.Id),
                nombre: `${dominio.Nombre ?? ''}`.trim(),
                oficial: dominio.Oficial !== false,
            }))
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    /**
     * Los dominios entre los que elige quien toma un nivel de sustitución que cambia los suyos (`SustitucionNivel.Dominios`):
     * los del catálogo que admite su alineamiento y, si la ficha es oficial, sin los homebrew. Sin mirar su deidad: el nivel
     * dice cuáles (el dominio planario de su alineamiento).
     */
    private dominiosDeUnaSustitucion(refs: ReadonlyArray<{ Id: number; Nombre: string; }>): ClaseDominioPendiente[] {
        return this.opcionesDeDominio(refs
            .map((ref) => this.dominioDelCatalogo(toInt(ref.Id)))
            .filter((dominio): dominio is DominioDetalle => !!dominio));
    }

    /**
     * Quita los dominios de la clase, con lo que da su poder, como el reciclaje de un dominio (`quitarDominioDelMotor`): el
     * nivel de sustitución que los cambia por otro. Son los apuntados en sus niveles; en una ficha sin registro, los que da
     * la clase (`Dominio_cantidad`, los dos del clérigo a 1.er nivel), los primeros de la ficha sin los apuntados en los
     * niveles de otras clases: los de otra clase se quedan. Las elecciones de cuando los tomó se quedan en su nivel: son lo
     * que eligió entonces.
     */
    private quitarLosDominiosDeLaClase(clase: Clase): void {
        const idClase = toInt(clase?.Id);
        const dominiosDeNiveles = (deLaClase: boolean) => (this.personajeCreacion.Orden_niveles ?? [])
            .filter((n) => (toInt(n?.idClase) === idClase) === deLaClase)
            .flatMap((n) => (n.elecciones ?? []).filter((e) => e?.tipo === 'dominio').map((e) => toInt(e.idElemento)))
            .filter((id) => id > 0);
        const apuntados = dominiosDeNiveles(true);
        const ids = apuntados.length > 0 ? apuntados : this.dominiosDeLaClaseSinRegistro(clase, new Set(dominiosDeNiveles(false)));
        Array.from(new Set(ids)).forEach((id) => this.quitarDominioDelMotor(id, null));
    }

    /** Los dominios que dio la clase en una ficha sin registro: los primeros que da, sin los de otras clases (`deOtras`). */
    private dominiosDeLaClaseSinRegistro(clase: Clase, deOtras: ReadonlySet<number>): number[] {
        const cantidad = Math.max(0, toInt(clase?.Conjuros?.Dominio_cantidad));
        return (this.personajeCreacion.Dominios ?? [])
            .map((d) => this.idDelDominio(d))
            .filter((id) => id > 0 && !deOtras.has(id))
            .slice(0, cantidad);
    }

    private resolverSeleccionesDominiosClase(
        pendientes: ClaseDominiosPendientes | null,
        selecciones: SeleccionDominiosClase | null
    ): ClaseDominioPendiente[] {
        if (!pendientes || pendientes.cantidad < 1)
            return [];

        const candidatas = pendientes.opciones;
        if (candidatas.length < 1)
            return [];

        const parsearEntrada = (value: number | string): ClaseDominioPendiente | null => {
            const id = toInt(value);
            if (id > 0)
                return candidatas.find((opcion) => opcion.id === id) ?? null;
            const nombreNorm = normalizarTexto(`${value ?? ''}`);
            if (nombreNorm.length < 1)
                return null;
            return candidatas.find((opcion) => normalizarTexto(opcion.nombre) === nombreNorm) ?? null;
        };

        const unicos = new Set<number>();
        const resultado: ClaseDominioPendiente[] = [];
        const seleccionLista = Array.isArray(selecciones) ? selecciones : [];
        seleccionLista.forEach((seleccion) => {
            const dominio = parsearEntrada(seleccion);
            if (!dominio || unicos.has(dominio.id))
                return;
            unicos.add(dominio.id);
            resultado.push(dominio);
        });

        if (resultado.length >= pendientes.cantidad)
            return resultado.slice(0, pendientes.cantidad);

        if (candidatas.length <= pendientes.cantidad)
            return candidatas.slice(0, pendientes.cantidad);

        return resultado;
    }

    private aplicarDominiosNivelClase(clase: Clase, _nivel: number, dominios: ClaseDominioPendiente[]): void {
        if (dominios.length < 1)
            return;

        const nombresActuales = new Set(
            (this.personajeCreacion.Dominios ?? [])
                .map((dominio) => normalizarTexto(dominio?.Nombre ?? ''))
                .filter((nombre) => nombre.length > 0)
        );

        dominios.forEach((dominio) => {
            const nombre = `${dominio?.nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const nombreNorm = normalizarTexto(nombre);
            if (nombresActuales.has(nombreNorm))
                return;
            this.personajeCreacion.Dominios.push({ Nombre: nombre });
            nombresActuales.add(nombreNorm);
            const idDominio = this.idDelDominio({ Id: dominio?.id, Nombre: nombre });
            if (idDominio > 0)
                this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'dominio', idElemento: idDominio, origen: `${clase?.Nombre ?? ''}`.trim() || undefined });
            this.aplicarPoderConcedidoDominio(this.dominioDelCatalogo(dominio.id) ?? null, nombre, clase);
        });
    }

    /**
     * El nivel de la clase que elegiría sus dominios con los de su raza (E2, tanda 8p; MM, pág. 307): los poderes
     * concedidos de los dominios de su raza (`dominiosDeLaRazaParaLaClase`), sin apuntarlos en sus dominios ni en el nivel:
     * la API los da en la ficha (`dominios`) desde los de su raza.
     */
    private aplicarDominiosDeSuRaza(clase: Clase): void {
        (this.dominiosDeLaRazaParaLaClase(clase) ?? []).forEach((dominio) =>
            this.aplicarPoderConcedidoDominio(this.dominioDelCatalogo(dominio.Id), dominio.Nombre, clase));
    }

    /**
     * El poder concedido del dominio, desde sus datos (MJ cap. 3): sus dotes (la de Guerra, con el arma predilecta de la
     * deidad; la de `Solo_con_competencia`, solo si ya era competente, como la soltura de Antepasado venerado; la
     * competencia, solo si no la tiene ya y si el arma cabe en la lista de su dote: con un arma exótica que no
     * cuenta como marcial, solo la soltura; MJ, pág. 93, tanda 8s, como la API; sin el catálogo de armas o sin la dote en el
     * de dotes, tampoco la competencia: mejor que falte a que la API rechace el alta, E6 de la revisión del máster de la 8s),
     * sus habilidades de clase y sus aptitudes. Lo que no es dote,
     * habilidad ni aptitud queda en su texto (`Poder`), que la ficha enseña con el dominio.
     */
    private aplicarPoderConcedidoDominio(dominio: DominioDetalle | null, nombreDominio: string, clase: Clase): void {
        if (!dominio)
            return;
        const origen = origenDeDominio(nombreDominio);
        const armaDeidad = this.obtenerDeidadSeleccionada()?.Arma ?? null;
        // La competencia se mira antes de poner ninguna: la competencia que da el dominio no cuenta para su
        // `Solo_con_competencia` (Antepasado venerado: la competencia o, si ya la tenía, la soltura; C10 del lote 1).
        const dotes = (dominio.Dotes ?? []).map((doteDominio) => {
            const conArmaDeidad = !!doteDominio?.Extra_arma_deidad;
            const idExtra = conArmaDeidad ? toInt(armaDeidad?.Id) : extraComparable(doteDominio?.Id_extra);
            const extra = conArmaDeidad ? `${armaDeidad?.Nombre ?? ''}`.trim() : `${doteDominio?.Extra ?? ''}`.trim();
            const competente = (doteDominio?.Solo_sin_competencia || doteDominio?.Solo_con_competencia)
                ? this.esCompetenteConArma(idExtra, extra) : false;
            return { doteDominio, conArmaDeidad, idExtra, extra, competente };
        });
        dotes.forEach(({ doteDominio, conArmaDeidad, idExtra, extra, competente }) => {
            if (conArmaDeidad && !(toInt(armaDeidad?.Id) > 0))
                return;
            if (doteDominio?.Solo_sin_competencia && competente)
                return;
            if (doteDominio?.Solo_con_competencia && !competente)
                return;
            const delCatalogo = this.doteDelCatalogo(toInt(doteDominio?.Id));
            if (conArmaDeidad && !(delCatalogo && this.doteAdmiteElArma(delCatalogo, idExtra)))
                return;
            const dote = delCatalogo ?? this.crearDotePlaceholder(toInt(doteDominio?.Id), `${doteDominio?.Nombre ?? ''}`.trim());
            const textoExtra = extra || 'No aplica';
            if (this.agregarDoteAlPersonaje(dote, origen, idExtra, textoExtra))
                this.aplicarModificadoresDote(dote, origen, idExtra, textoExtra);
        });
        // Son de clase de la clase que da el dominio (MJ cap. 3: las añade a las habilidades de clase del clérigo).
        this.anotarHabilidadesDeClase(origenDeClase(clase?.Nombre), this.asegurarHabilidadesDeClase((dominio.Habilidades_claseas ?? [])
            .map((habilidad) => ({ ref: {
                Id_habilidad: habilidad.Id_habilidad,
                Habilidad: habilidad.Habilidad,
                Id_extra: habilidad.Id_extra,
                Extra: habilidad.Extra ?? '',
            } }))));
        (dominio.Especiales ?? []).forEach((especial) => {
            const nombre = `${especial?.Nombre ?? ''}`.trim();
            const yaLaTiene = (this.personajeCreacion.Claseas ?? [])
                .some((actual) => normalizarTexto(actual?.Nombre ?? '') === normalizarTexto(nombre));
            if (nombre.length > 0 && !yaLaTiene)
                this.personajeCreacion.Claseas.push({ Id: toInt(especial?.Id) || undefined, Id_extra: 0, Nombre: nombre, Extra: '' });
        });
    }

    /**
     * Si la dote admite el arma como extra (`opcionesDeExtraDeDote`: de su lista o, si es de todo el catálogo, de sus
     * `Tipos_arma_del_extra` y, con `Extra_arma_a_distancia`, de las que atacan a distancia). Sin el catálogo de armas
     * cargado, solo si no mira el tipo del arma (*Soltura con un arma*, o la que lo tiene en su lista): sin con qué mirar el
     * tipo, *Competencia con arma marcial* no (E6 de la revisión del máster de la 8s), ni *Desarmar a distancia* (tanda 8v).
     */
    private doteAdmiteElArma(dote: Dote, idArma: number, catalogo = this.catalogoArmasDeSuRaza()): boolean {
        const armas = this.catalogoArmasConTipo.length > 0 ? catalogo : [{ Id: idArma, Nombre: '' }];
        return opcionesDeExtraDeDote(dote, { armas, armaduras: [], escuelas: [], habilidades: [] })
            .some((opcion) => opcion.Id === idArma);
    }

    /** Si el personaje ya es competente con esa arma (por su id o, sin él, por su nombre). */
    private esCompetenteConArma(idArma: number, nombreArma: string): boolean {
        return existeCoincidenciaClaveEntidad(this.resolverCompetenciasArmasActuales(), idArma, nombreArma);
    }

    /** Un dominio del catálogo (`GET /dominios`: su poder, sus dotes, sus habilidades y sus alineamientos), o `null`. */
    dominioDelCatalogo(idDominio: number): DominioDetalle | null {
        const id = toInt(idDominio);
        return id > 0 ? (this.catalogoDominios ?? []).find((dominio) => toInt(dominio?.Id) === id) ?? null : null;
    }

    /**
     * Si el alineamiento del personaje puede elegir el dominio: los de alineamiento (Bien, Caos, Ley y Mal, y los
     * planarios) traen en sus datos los alineamientos que lo pueden elegir; los demás, ninguno (cualquiera). Los dominios
     * de una deidad no lo traen: se mira el del catálogo.
     */
    private dominioPermiteAlineamiento(dominio: DominioDetalle, idAlineamientoBasico: number): boolean {
        const datos = this.dominioDelCatalogo(toInt(dominio?.Id)) ?? dominio;
        const permitidos = (datos?.Alineamientos ?? []).map((alineamiento) => toInt(alineamiento?.Id)).filter((id) => id > 0);
        return permitidos.length < 1 || permitidos.includes(idAlineamientoBasico);
    }

    private obtenerDominiosDeidadSeleccionada(): DominioDetalle[] {
        const deidadActual = this.obtenerDeidadSeleccionada();
        return deidadActual?.Dominios ?? [];
    }

    /** La deidad del personaje, del catálogo (para la regla de la deidad de sus clases); sin deidad, `null`. */
    deidadDelPersonaje(): DeidadDetalle | null {
        return this.obtenerDeidadSeleccionada();
    }

    /** La deidad elegida del catálogo; sin deidad (la fila de relleno no está en el catálogo), `null`. */
    private obtenerDeidadSeleccionada(): DeidadDetalle | null {
        if (esSinDeidad(this.personajeCreacion.Deidad))
            return null;
        const deidadNorm = normalizarTexto(this.personajeCreacion.Deidad ?? '');
        if (deidadNorm.length < 1)
            return null;
        return this.catalogoDeidades.find((deidad) =>
            toInt(deidad?.Id) > 0 && normalizarTexto(deidad?.Nombre ?? '') === deidadNorm) ?? null;
    }

    private agregarIdiomaABaseVentajas(idioma: {
        Nombre: string;
        Descripcion: string;
        Secreto: boolean;
        Oficial: boolean;
        Origen?: string;
    }): void {
        const nombreNorm = normalizarTexto(idioma?.Nombre ?? '');
        if (nombreNorm.length < 1)
            return;
        if (this.estadoFlujo.ventajas.baseIdiomas
            .some((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm)) {
            return;
        }
        this.estadoFlujo.ventajas.baseIdiomas.push({ ...idioma });
    }

    private extraerOpcionesNivelClase(detalleNivel: ClaseNivelDetalle): ClaseNivelOpcionInterna[] {
        const opciones: ClaseNivelOpcionInterna[] = [];
        let contador = 0;

        (detalleNivel?.Dotes ?? []).forEach((doteNivel) => {
            const nombre = `${doteNivel?.Dote?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const grupoOpcional = Math.max(0, toInt(doteNivel?.Opcional));
            opciones.push({
                tipo: 'dote',
                clave: `dote:${contador++}`,
                grupoOpcional,
                nombre,
                descripcion: `${doteNivel?.Dote?.Descripcion ?? ''}`.trim(),
                extra: `${doteNivel?.Extra ?? ''}`.trim(),
                idInterno: toNumber(doteNivel?.Id_interno),
                idEspecialRequerido: toNumber(doteNivel?.Id_especial_requerido),
                idDoteRequerida: toNumber(doteNivel?.Id_dote_requerida),
                doteNivel,
                especialNivel: null,
            });
        });

        (detalleNivel?.Especiales ?? []).forEach((especialNivel) => {
            const nombre = `${(especialNivel?.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim();
            if (nombre.length < 1)
                return;
            const grupoOpcional = Math.max(0, toInt(especialNivel?.Opcional));
            opciones.push({
                tipo: 'especial',
                clave: `especial:${contador++}`,
                grupoOpcional,
                nombre,
                descripcion: `${(especialNivel?.Especial as Record<string, any>)?.['Descripcion'] ?? ''}`.trim(),
                extra: `${especialNivel?.Extra ?? ''}`.trim(),
                idInterno: toNumber(especialNivel?.Id_interno),
                idEspecialRequerido: toNumber(especialNivel?.Id_especial_requerido),
                idDoteRequerida: toNumber(especialNivel?.Id_dote_requerida),
                doteNivel: null,
                especialNivel,
            });
        });

        return opciones;
    }

    /** Lo que pide la opción (una aptitud o una dote de la tabla de su clase, por su `id_interno`) ya lo tiene. */
    private cumplePrerequisitosInternosOpcion(
        clase: Clase,
        opcion: ClaseNivelOpcionInterna,
        idsEspeciales: Set<string>,
        idsDotes: Set<string>
    ): boolean {
        if (opcion.idEspecialRequerido > 0 && !tieneIdInterno(idsEspeciales, clase?.Nombre, opcion.idEspecialRequerido))
            return false;
        if (opcion.idDoteRequerida > 0 && !tieneIdInterno(idsDotes, clase?.Nombre, opcion.idDoteRequerida))
            return false;
        return true;
    }

    private registrarIdInternoTemporal(
        clase: Clase,
        opcion: ClaseNivelOpcionInterna,
        idsEspeciales: Set<string>,
        idsDotes: Set<string>
    ): void {
        if (opcion.idInterno <= 0)
            return;
        (opcion.tipo === 'dote' ? idsDotes : idsEspeciales).add(claveIdInterno(clase?.Nombre, opcion.idInterno));
    }

    private mapearOpcionesPendientes(clase: Clase, detalleNivel: ClaseNivelDetalle, opciones: ClaseNivelOpcionInterna[]): ClaseOpcionInternaPendiente[] {
        return opciones.map((opcion) => {
            const actitud = this.evaluarOpcionDelGrupo(clase, detalleNivel, opcion);
            return {
                clave: opcion.clave,
                tipo: opcion.tipo,
                nombre: opcion.nombre,
                descripcion: opcion.descripcion,
                extra: opcion.extra,
                idInterno: opcion.idInterno,
                idEspecialRequerido: opcion.idEspecialRequerido,
                idDoteRequerida: opcion.idDoteRequerida,
                ...(actitud.cumple ? {} : { bloqueada: true, motivo: actitud.motivos.join(' · ') }),
            };
        });
    }

    /**
     * Si el alineamiento del personaje permite la opción: las aptitudes pueden pedir una actitud (`Prerrequisitos` del
     * especial del nivel: la senda esandy del convocador divino, un alineamiento bueno). Las dotes no llevan esa marca.
     */
    /**
     * Si se puede elegir la opción de un grupo: lo que permite su alineamiento (`evaluarActitudOpcion`) y, si es la aptitud
     * que pide un aumento de lanzador del nivel (`Id_especial_requerido`; tanda 10, los siervos de Orcus y de Demogorgon),
     * que tenga una clase lanzadora a la que sumarlo («los no lanzadores deben elegir la dote», *Libro de oscuridad vil*,
     * pág. 72).
     */
    private evaluarOpcionDelGrupo(clase: Clase, detalleNivel: ClaseNivelDetalle, opcion: ClaseNivelOpcionInterna): { cumple: boolean; motivos: string[]; } {
        const actitud = this.evaluarActitudOpcion(opcion);
        if (!actitud.cumple || opcion.tipo !== 'especial' || opcion.idInterno <= 0)
            return actitud;
        const aumentos = aumentosQuePideLaAptitud(detalleNivel, opcion.idInterno);
        if (aumentos.length > 0 && aumentos.every((a) => this.listarOpcionesAumentoClaseLanzadora(clase, a).length < 1))
            return { cumple: false, motivos: ['No tiene una clase lanzadora a la que sumar el nivel'] };
        // La variante de la clase que nombra la aptitud, con lo que pide solo ella (el señor de los animales).
        const incumple = incumpleLaVariante(clase, toInt((opcion.especialNivel?.Especial as Record<string, any> | undefined)?.['Id']),
            () => this.unaVez('clase|true', () => this.contextoDeClasesActual(true)));
        return incumple.length > 0 ? { cumple: false, motivos: incumple } : actitud;
    }

    private evaluarActitudOpcion(opcion: ClaseNivelOpcionInterna): { cumple: boolean; motivos: string[]; } {
        if (opcion.tipo !== 'especial' || !opcion.especialNivel)
            return { cumple: true, motivos: [] };
        const prerrequisitos = prerrequisitosEspecialNivel(opcion.especialNivel);
        if (!tienePrerrequisitosActitud(prerrequisitos))
            return { cumple: true, motivos: [] };
        return evaluarActitudEspecial(prerrequisitos, getAlineamientoBasicoIdPorNombre(`${this.personajeCreacion.Alineamiento ?? ''}`));
    }

    private resolverOpcionalesNivelClase(
        clase: Clase,
        detalleNivel: ClaseNivelDetalle,
        seleccionesOpcionales: SeleccionOpcionalesClase | null
    ): ResolucionOpcionalesNivelClase {
        const opciones = this.extraerOpcionesNivelClase(detalleNivel);
        const idsEspeciales = new Set<string>(this.idsEspecialesInternosActivos);
        const idsDotes = new Set<string>(this.idsDotesInternosActivos);
        const advertencias: string[] = [];
        const obligatoriasDote: ClaseDoteNivel[] = [];
        const obligatoriasEspecial: ClaseEspecialNivel[] = [];
        const seleccionadasDote: ClaseDoteNivel[] = [];
        const seleccionadasEspecial: ClaseEspecialNivel[] = [];
        const gruposPendientes: ClaseGrupoOpcionalPendiente[] = [];

        opciones
            .filter((opcion) => opcion.grupoOpcional === 0)
            .forEach((opcion) => {
                if (!this.cumplePrerequisitosInternosOpcion(clase, opcion, idsEspeciales, idsDotes)) {
                    advertencias.push(`No se aplicó ${opcion.tipo} "${opcion.nombre}" por prerrequisito interno no cumplido`);
                    return;
                }

                if (opcion.tipo === 'dote' && opcion.doteNivel)
                    obligatoriasDote.push(opcion.doteNivel);
                if (opcion.tipo === 'especial' && opcion.especialNivel)
                    obligatoriasEspecial.push(opcion.especialNivel);
                this.registrarIdInternoTemporal(clase, opcion, idsEspeciales, idsDotes);
            });

        const grupos = Array.from(
            new Set(opciones.filter((opcion) => opcion.grupoOpcional > 0).map((opcion) => opcion.grupoOpcional))
        ).sort((a, b) => a - b);

        grupos.forEach((grupo) => {
            const opcionesGrupo = opciones.filter((opcion) => opcion.grupoOpcional === grupo);
            const elegibles = opcionesGrupo.filter((opcion) => this.cumplePrerequisitosInternosOpcion(clase, opcion, idsEspeciales, idsDotes));
            if (elegibles.length < 1) {
                advertencias.push(`No hay opciones habilitadas para el grupo opcional ${grupo}`);
                return;
            }
            // Las que no permite su alineamiento se enseñan con su motivo, pero no se pueden elegir.
            const permitidas = elegibles.filter((opcion) => this.evaluarOpcionDelGrupo(clase, detalleNivel, opcion).cumple);
            if (permitidas.length < 1) {
                advertencias.push(`Tu alineamiento no permite ninguna opción del grupo opcional ${grupo}`);
                return;
            }

            const claveSeleccionada = `${seleccionesOpcionales?.[grupo] ?? ''}`.trim();
            if (claveSeleccionada.length < 1 && elegibles.length > 1) {
                gruposPendientes.push({
                    grupo,
                    opciones: this.mapearOpcionesPendientes(clase, detalleNivel, elegibles),
                });
                return;
            }

            const elegida = claveSeleccionada.length > 0
                ? permitidas.find((opcion) => opcion.clave === claveSeleccionada) ?? null
                : permitidas[0];
            if (!elegida) {
                gruposPendientes.push({
                    grupo,
                    opciones: this.mapearOpcionesPendientes(clase, detalleNivel, elegibles),
                });
                advertencias.push(`Selección no válida para el grupo opcional ${grupo}`);
                return;
            }

            if (elegida.tipo === 'dote' && elegida.doteNivel)
                seleccionadasDote.push(elegida.doteNivel);
            if (elegida.tipo === 'especial' && elegida.especialNivel)
                seleccionadasEspecial.push(elegida.especialNivel);
            this.registrarIdInternoTemporal(clase, elegida, idsEspeciales, idsDotes);
        });

        return {
            obligatoriasDote,
            obligatoriasEspecial,
            seleccionadasDote,
            seleccionadasEspecial,
            gruposPendientes,
            advertencias,
        };
    }

    private registrarIdInternoDote(clase: Clase, idInterno: number): void {
        const id = toInt(idInterno);
        if (id > 0)
            this.idsDotesInternosActivos.add(claveIdInterno(clase?.Nombre, id));
    }

    private registrarIdInternoEspecial(clase: Clase, idInterno: number): void {
        const id = toInt(idInterno);
        if (id > 0)
            this.idsEspecialesInternosActivos.add(claveIdInterno(clase?.Nombre, id));
    }

    private aplicarDotesNivelClase(
        clase: Clase,
        nivel: number,
        dotesNivel: ClaseDoteNivel[],
        detalleNivel: ClaseNivelDetalle | null = null,
        seleccionesExtras: SeleccionExtrasEspecialesClase | null = null,
    ): void {
        const origen = origenDeNivelDeClase(clase.Nombre, nivel);
        dotesNivel.forEach((doteNivel) => {
            const nombre = `${doteNivel?.Dote?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return;

            // Con el arma predilecta de su deidad (el cruzado divino; B18 (3)), como la dote del dominio de la Guerra: sin
            // deidad con arma, no la gana (la clase la pide).
            const armaDeidad = doteNivel?.Extra_arma_deidad === true ? this.obtenerDeidadSeleccionada()?.Arma ?? null : null;
            if (doteNivel?.Extra_arma_deidad === true && !(toInt(armaDeidad?.Id) > 0))
                return;
            // El extra «Elegir» de la tabla se cambia por el que se ha elegido (la habilidad de la Soltura del anacoreta); el
            // de la que toma el extra de otra del nivel, por el de esa (el aasimar encarnado; tanda 8u).
            const deLaFila = doteDeLaQueTomaElExtra(doteNivel, dotesNivel) ?? doteNivel;
            const elegido = !armaDeidad && detalleNivel && doteNivel?.Extra_comodin === 'elegir'
                ? seleccionesExtras?.[this.claveDoteNivel(detalleNivel, deLaFila)] ?? null
                : null;
            // La que toma su extra de los de otra dote (tanda 9) sin ninguno que elegir no se gana con el comodín.
            if (toInt(doteNivel?.Dote_extra_de?.Id) > 0 && !elegido)
                return;
            const idExtra = armaDeidad ? toInt(armaDeidad.Id) : elegido ? toInt(elegido.idExtra) : toNumber(doteNivel?.Id_extra);
            const extra = (armaDeidad ? `${armaDeidad.Nombre ?? ''}` : elegido ? `${elegido.extra ?? ''}` : `${doteNivel?.Extra ?? ''}`).trim()
                || 'No aplica';
            // Si ya la tiene, elige otra en su lugar, con sus prerrequisitos (`Otra_si_la_tiene`: el mágico de guerra,
            // *Potenciación espontánea*; tanda 9, regla 6.1 del dictamen).
            if (doteNivel?.Otra_si_la_tiene === true && this.yaTieneLaDote(doteNivel.Dote, idExtra)) {
                this.dotesPendientes = [...this.dotesPendientes, { ...this.crearDotePendiente('adicional', origen, null), ...laQueHaDePedir(doteNivel) }];
                this.registrarIdInternoDote(clase, toNumber(doteNivel?.Id_interno));
                return;
            }
            const agregado = this.agregarDoteAlPersonaje(doteNivel.Dote, origen, idExtra, extra);
            if (agregado) {
                this.aplicarModificadoresDote(doteNivel.Dote, origen, idExtra, extra);
                this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'dote', idElemento: toInt(doteNivel?.Dote?.Id), idExtra, origen });
            }

            this.registrarIdInternoDote(clase, toNumber(doteNivel?.Id_interno));
        });
    }

    private aplicarEspecialesNivelClase(
        clase: Clase,
        especialesNivel: ClaseEspecialNivel[],
        detalleNivel: ClaseNivelDetalle,
        seleccionesExtras: SeleccionExtrasEspecialesClase | null
    ): void {
        especialesNivel.forEach((especialNivel) => {
            const nombreDeLaTabla = `${(especialNivel?.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim();
            if (nombreDeLaTabla.length < 1)
                return;
            const especialRaw = (especialNivel?.Especial as Record<string, any>) ?? {};
            const idDeLaTabla = toNumber(especialRaw?.['Id'] ?? especialRaw?.['id']) || this.resolverIdEspecialPorNombre(nombreDeLaTabla);
            // La que su raza pone en lugar de esa (el engendro vampírico: reprender en lugar de expulsar).
            const sustituta = this.especialSustituto(idDeLaTabla);
            const nombre = sustituta?.Nombre || nombreDeLaTabla;
            const idEspecial = sustituta?.Id ?? idDeLaTabla;
            // El extra «Elegir» de la tabla se cambia por el que se ha elegido (el elemento del asenda), uno por cada elección
            // de la fila (`Elecciones`, tanda 8x), con la clase de la elección (`Id_clase`; E1 de la revisión del máster de
            // la 8w: la energía del alma predilecta no vale al brujo arcano).
            const elegidos = especialNivel?.Extra_comodin === 'elegir'
                ? this.clavesDeLasElecciones(detalleNivel, especialNivel)
                    .map((clave) => seleccionesExtras?.[clave] ?? null)
                    .filter((e): e is SeleccionExtraEspecial => !!e)
                : [];
            const idClase = toInt(clase?.Id);
            const filas: Array<{ idExtra: number; extra: string; idClase: number; energia?: { Id: number; Nombre: string; } | null; }> = elegidos.length > 0
                ? elegidos.map((e) => ({ idExtra: toInt(e.idExtra), extra: `${e.extra ?? ''}`.trim(), idClase, ...(e.energia !== undefined ? { energia: e.energia } : {}) }))
                : [{ idExtra: toNumber(especialNivel?.Id_extra), extra: `${especialNivel?.Extra ?? ''}`.trim(), idClase: 0 }];
            filas.forEach(({ idExtra, extra, idClase: deLaClase, energia }) => {
                const duplicado = (this.personajeCreacion.Claseas ?? []).some((especial) =>
                    normalizarTexto(especial?.Nombre ?? '') === normalizarTexto(nombre)
                    && normalizarTexto(especial?.Extra ?? '') === normalizarTexto(extra)
                    && (deLaClase <= 0 || toInt(especial?.Id_clase) === deLaClase)
                );
                if (!duplicado)
                    this.personajeCreacion.Claseas.push({
                        Id: idEspecial > 0 ? idEspecial : undefined,
                        Id_extra: idExtra,
                        Nombre: nombre,
                        Extra: extra,
                        ...(deLaClase > 0 ? { Id_clase: deLaClase } : {}),
                        // La energía que da el extra (tanda 8y: la especialidad elemental del erudito).
                        ...(energia !== undefined ? { Energia: energia } : {}),
                    });
                // En su nivel, aunque ya la tuviera de otro (la «Dote adicional» metamágica del mago a 5 y a 10): la da este también.
                if (idEspecial > 0)
                    this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'especial', idElemento: idEspecial, idExtra });
            });
            this.registrarIdInternoEspecial(clase, toNumber(especialNivel?.Id_interno));
        });
        this.sincronizarDotesDerivadas();
    }

    /** La aptitud que su raza de ahora pone en lugar de la de `idEspecial` (`especialQueLaSustituye`), o `null`. */
    private especialSustituto(idEspecial: number): { Id: number; Nombre: string; } | null {
        return especialQueLaSustituye(this.razaDelCuerpo?.Especiales_sustituidos, idEspecial);
    }

    /** Las aptitudes de sus clases que sustituye su raza (`especialSustituto`), ya cambiadas y sin repetir. */
    private sustituirEspecialesDeLaRaza(): void {
        const resultado: Personaje['Claseas'] = [];
        (this.personajeCreacion.Claseas ?? []).forEach((especial) => {
            const sustituta = this.especialSustituto(toInt(especial?.Id));
            const nueva = sustituta ? { ...especial, Id: sustituta.Id, Nombre: sustituta.Nombre || especial.Nombre } : especial;
            if (!resultado.some((e) => normalizarTexto(e?.Nombre ?? '') === normalizarTexto(nueva?.Nombre ?? '')
                && normalizarTexto(e?.Extra ?? '') === normalizarTexto(nueva?.Extra ?? '')))
                resultado.push(nueva);
        });
        this.personajeCreacion.Claseas = resultado;
    }

    /**
     * El id de una aptitud especial por su nombre, en las tablas de nivel del catálogo de clases. La API y la caché siempre
     * dan `Especial.Id`; esto es para una clase de una caché antigua que no lo traiga, para que la aptitud se guarde
     * (`colecciones.especiales` necesita el id). 0 si ninguna clase la conoce con id.
     */
    private resolverIdEspecialPorNombre(nombre: string): number {
        const buscado = normalizarTexto(nombre);
        return this.especialesDeLasTablasDeClases().find((especial) => normalizarTexto(especial.nombre) === buscado)?.id ?? 0;
    }

    /** Las aptitudes especiales con id de las tablas de nivel del catálogo de clases, en su orden. */
    private especialesDeLasTablasDeClases(): Array<{ id: number; nombre: string; }> {
        return this.especialesNivelDeLasTablasDeClases()
            .map((especialNivel) => {
                const especial = (especialNivel?.Especial as Record<string, any>) ?? {};
                return { id: toNumber(especial?.['Id']), nombre: `${especial?.['Nombre'] ?? ''}`.trim() };
            })
            .filter((especial) => especial.id > 0);
    }

    /** Los especiales de las tablas de nivel del catálogo de clases (con sus datos: `Modificadores`…), en su orden. */
    /** Las aptitudes de los niveles de sustitución que tiene, de cada clase (`especialesDeSusSustituciones`). */
    private especialesDeSusNivelesDeSustitucion(): ClaseEspecialNivel[] {
        return (this.personajeCreacion?.desgloseClases ?? [])
            .map((entrada) => this.obtenerClaseDeDesglose(entrada))
            .filter((clase): clase is Clase => !!clase && (clase.Sustituciones ?? []).length > 0)
            .flatMap((clase) => especialesDeSusSustituciones(clase, this.sustitucionesTomadasDe(clase)));
    }

    /**
     * El extra de las aptitudes de `Por_nivel_del_juego` que tiene, con su número por los niveles del juego que tiene de
     * ahora (Perspicacia arcana, +2 con uno y +4 con dos). Tras tomar o perder un nivel del juego.
     */
    private ponerAlDiaLasAptitudesPorNivelDelJuego(): void {
        this.especialesDeSusNivelesDeSustitucion()
            .filter((e) => (e as SustitucionEspecialNivel).Por_nivel_del_juego && multiplicarCifra(e.Extra, 1) !== null)
            .forEach((e) => {
                const id = toInt((e.Especial as Record<string, any>)?.['Id']);
                (this.personajeCreacion?.Claseas ?? []).filter((c: any) => toInt(c?.Id) === id).forEach((c: any) => c.Extra = `${e.Extra ?? ''}`);
            });
    }

    private especialesNivelDeLasTablasDeClases(): ClaseEspecialNivel[] {
        return (this.catalogoClases ?? []).flatMap((clase) => (clase?.Desglose_niveles ?? []).flatMap((nivel) => nivel?.Especiales ?? []));
    }

    /**
     * Los `Id_interno` de las aptitudes que gana en ese nivel de la clase (las fijas y las elegidas de cada grupo opcional):
     * con ellos se ve si gana el aumento de lanzador que pide una (`Id_especial_requerido`; tanda 10).
     */
    private idsInternosDeAptitudesDelNivel(clase: Clase, detalleNivel: ClaseNivelDetalle, seleccionesOpcionales: SeleccionOpcionalesClase | null): Set<number> {
        const resolucion = this.resolverOpcionalesNivelClase(clase, detalleNivel, seleccionesOpcionales);
        return new Set([...resolucion.obligatoriasEspecial, ...resolucion.seleccionadasEspecial]
            .map((especialNivel) => toInt(especialNivel?.Id_interno))
            .filter((id) => id > 0));
    }

    private resolverAumentosClaseLanzadora(
        claseAplicada: Clase,
        detalleNivel: ClaseNivelDetalle,
        selecciones: SeleccionAumentosClaseLanzadora | null,
        internosDelNivel: ReadonlySet<number> = new Set()
    ): ResolucionAumentosClaseLanzadora {
        const aumentos = Array.isArray(detalleNivel?.Aumentos_clase_lanzadora)
            ? detalleNivel.Aumentos_clase_lanzadora
            : [];
        const resultado: ResolucionAumentosClaseLanzadora = {
            selecciones: [],
            pendientes: [],
            advertencias: [],
        };
        if (aumentos.length < 1)
            return resultado;

        const entradas = Array.isArray(selecciones) ? selecciones : [];
        aumentos.forEach((aumento, index) => {
            // Su posición en el nivel (`indiceAumento`), también si no lo gana: el siguiente no cambia de número.
            const indice = index + 1;
            // El que pide una aptitud del nivel que no eligió (la dote adicional de un siervo, en lugar de los conjuros): no.
            const requerido = toInt(aumento?.Id_especial_requerido);
            if (requerido > 0 && !internosDelNivel.has(requerido))
                return;
            const descripcion = `${aumento?.Nombre ?? ''}`.trim() || `Aumento ${indice}`;
            const opciones = this.listarOpcionesAumentoClaseLanzadora(claseAplicada, aumento);
            if (opciones.length < 1) {
                resultado.advertencias.push(`No hay clases lanzadoras previas válidas para ${descripcion}.`);
                return;
            }

            if (opciones.length === 1) {
                resultado.selecciones.push({
                    indice,
                    objetivo: opciones[0],
                });
                return;
            }

            const valorSeleccionado = entradas[index];
            const idSeleccion = toInt(valorSeleccionado);
            const nombreSeleccion = normalizarTexto(`${valorSeleccionado ?? ''}`);
            const opcion = opciones.find((item) => toNumber(item.idClase) === idSeleccion)
                ?? opciones.find((item) => normalizarTexto(item.nombreClase) === nombreSeleccion)
                ?? null;

            if (!opcion) {
                resultado.pendientes.push({
                    indice,
                    descripcion,
                    opciones,
                });
                return;
            }

            resultado.selecciones.push({
                indice,
                objetivo: opcion,
            });
        });

        return resultado;
    }

    /**
     * El aumento de clase moldeadora del nivel (`Aumentos_clase_moldeadora`; *Magic of Incarnum*): va a una clase del
     * personaje que moldea, que no sea la propia (decisión D2 del estudio de las clases de prestigio de incarnum). Con una
     * sola, se elige sola; con varias, hace falta `seleccion` (su id); sin ninguna, el aumento se pierde con un aviso.
     */
    private resolverAumentoClaseMoldeadora(
        clase: Clase,
        detalleNivel: ClaseNivelDetalle,
        seleccion: number | null
    ): { idClaseObjetivo: number | null; pendiente: ClaseAumentoMoldeadorPendiente | null; advertencias: string[]; } {
        const aumento = (detalleNivel?.Aumentos_clase_moldeadora ?? [])[0];
        if (!aumento)
            return { idClaseObjetivo: null, pendiente: null, advertencias: [] };
        const opciones = clasesObjetivoAumentoMoldeador(this.getIncarnumBorrador(), toInt(clase?.Id))
            .map((c) => ({ idClase: c.id, nombreClase: c.nombre }))
            .sort((a, b) => compararTexto(a.nombreClase, b.nombreClase));
        if (opciones.length < 1)
            return { idClaseObjetivo: null, pendiente: null, advertencias: [`${aumento.Nombre}: no tiene otra clase que moldee crisoles de almas.`] };
        if (opciones.length === 1)
            return { idClaseObjetivo: opciones[0].idClase, pendiente: null, advertencias: [] };
        const elegida = opciones.find((o) => o.idClase === toInt(seleccion));
        return elegida
            ? { idClaseObjetivo: elegida.idClase, pendiente: null, advertencias: [] }
            : { idClaseObjetivo: null, pendiente: { descripcion: aumento.Nombre, opciones }, advertencias: [] };
    }

    /** Guarda a qué clase va el aumento de clase moldeadora de ese nivel y lo apunta en sus elecciones (`aumento_moldeador`). */
    private registrarAumentoClaseMoldeadora(clase: Clase, nivelClase: number, idClaseObjetivo: number | null): void {
        const idClase = toInt(clase?.Id);
        if (!idClaseObjetivo || idClase <= 0)
            return;
        const selecciones = normalizarProgresionMoldeador(this.personajeCreacion.ProgresionMoldeador).selecciones
            .filter((s) => !(s.idClaseAplicada === idClase && s.nivelClaseAplicado === nivelClase));
        this.personajeCreacion.ProgresionMoldeador = {
            selecciones: [...selecciones, { idClaseAplicada: idClase, nivelClaseAplicado: nivelClase, idClaseObjetivo }],
        };
        this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'aumento_moldeador', idElemento: idClaseObjetivo });
    }

    /** A dónde puede ir un conjuro diario adicional: cada clase con la que ya lanza (también la de su raza) y sus niveles, desde el 1 (la API no admite el 0). */
    destinosDeConjuroAdicional(): DestinoConjuroAdicional[] {
        return this.clasesLanzadorasDelPersonaje()
            .sort((a, b) => compararTexto(a.Nombre, b.Nombre))
            .flatMap((clase) => (clase.nivelesQueLanza ?? []).filter((nivel) => nivel > 0).map((nivelConjuro) => ({ idClase: clase.Id, nombreClase: clase.Nombre, nivelConjuro })));
    }

    /** Los conjuros diarios adicionales que le dan sus clases, con a dónde fue cada uno (la corrección de la ficha). */
    huecosDeConjurosAdicionales(): HuecoConjuroAdicional[] {
        return huecosDeConjurosAdicionales(
            (this.personajeCreacion?.desgloseClases ?? []).map((entrada) => ({ clase: this.obtenerClaseDeDesglose(entrada), nivel: toInt(entrada?.Nivel) })),
            normalizarConjurosAdicionales(this.personajeCreacion?.ConjurosAdicionales).selecciones);
    }

    /**
     * Los conjuros diarios adicionales de un nivel (`Conjuros_diarios_adicionales`: el discípulo del dragón): cada uno, a una clase
     * con la que ya lanza y a un nivel que ya lanza. Con un solo destino se eligen solos; sin ninguno, no hay nada que elegir.
     */
    private resolverConjurosAdicionales(detalleNivel: ClaseNivelDetalle, elegidos: readonly DestinoConjuroAdicional[] | null)
        : { destinos: DestinoConjuroAdicional[]; pendientes: ConjurosAdicionalesPendientes | null; } {
        const cantidad = Math.max(0, toInt(detalleNivel?.Conjuros_diarios_adicionales));
        const opciones = cantidad > 0 ? this.destinosDeConjuroAdicional() : [];
        if (opciones.length < 2)
            return { destinos: opciones.length === 1 ? Array.from({ length: cantidad }, () => opciones[0]) : [], pendientes: null };
        const destinos = (elegidos ?? []).slice(0, cantidad)
            .flatMap((elegido) => opciones.filter((o) => o.idClase === toInt(elegido?.idClase) && o.nivelConjuro === toInt(elegido?.nivelConjuro, -1)));
        return destinos.length < cantidad ? { destinos: [], pendientes: { cantidad, opciones } } : { destinos, pendientes: null };
    }

    private listarOpcionesAumentoClaseLanzadora(
        claseAplicada: Clase,
        aumento: ClaseAumentoLanzador
    ): ClaseAumentoLanzadorOpcion[] {
        const idClaseAplicada = toInt(claseAplicada?.Id);
        // También la clase con la que lanza su raza, aunque no tenga niveles de ella (el hechicero de un dragón o de la draña:
        // *Draconomicón*, pág. 24; la clase de monstruo «Draña hechicera» sube ese hechicero), como la API.
        const racial = this.lanzamientoRacialActual();
        const previas = [
            ...(this.personajeCreacion.desgloseClases ?? [])
                .filter((item) => toNumber(item?.Nivel) > 0)
                .map((item) => this.obtenerClaseDeDesglose(item))
                .filter((item) => !!item && this.getNivelLanzadorEfectivoClase(item.Nombre) > 0),
            racial && this.nivelLanzadorDelLanzamientoRacial(racial) > 0 ? racial.clase : null,
        ].filter((item): item is Clase => !!item && toInt(item.Id) !== idClaseAplicada && this.tieneLanzamientoPropio(item));

        // El tipo de magia que sube el aumento sale de sus datos (GDM cap. 6): «cualquier clase lanzadora» sube una
        // arcana o una divina; el arcano, solo una arcana; el de manifestador, una psiónica.
        const candidatas = previas.filter((clase) =>
            (!!aumento?.Arcanos && !!clase?.Conjuros?.Arcanos)
            || (!!aumento?.Divinos && !!clase?.Conjuros?.Divinos)
            || (!!aumento?.Psionicos && !!clase?.Conjuros?.Psionicos));

        const usadas = new Set<number>();
        return candidatas
            .map((clase) => ({
                idClase: toNumber(clase?.Id),
                nombreClase: `${clase?.Nombre ?? ''}`.trim(),
                tipoLanzamiento: this.resolverTipoLanzamientoClase(clase),
            }))
            .filter((item) => item.idClase > 0 && item.nombreClase.length > 0)
            .filter((item) => {
                if (usadas.has(item.idClase))
                    return false;
                usadas.add(item.idClase);
                return true;
            })
            .sort((a, b) => compararTexto(a.nombreClase, b.nombreClase));
    }

    private validarContratoConjurosParaAplicacionNivelClase(
        claseAplicada: Clase,
        nivelAplicado: number,
        aumentosLanzador: ClaseAumentoLanzadorSeleccion[]
    ): string[] {
        const errores: string[] = [];
        const nivelReferencia = Math.max(1, toInt(nivelAplicado));

        if (this.tieneLanzamientoPropio(claseAplicada)) {
            const bonusActual = this.obtenerBonusNivelLanzadorClase(claseAplicada?.Nombre ?? '');
            const nivelPrevioBase = this.obtenerNivelLanzadorBaseClase(claseAplicada?.Nombre ?? '', nivelReferencia - 1);
            const nivelActualBase = this.obtenerNivelLanzadorBaseClase(claseAplicada?.Nombre ?? '', nivelReferencia);
            const nivelPrevio = Math.max(0, nivelPrevioBase + bonusActual);
            const nivelActual = Math.max(0, nivelActualBase + bonusActual);
            if (nivelActual > nivelPrevio) {
                const detalleActual = this.obtenerDetallePorNivelLanzadorClase(claseAplicada, nivelActual);
                if (!detalleActual) {
                    errores.push(`No existe desglose equivalente al nivel de lanzador ${nivelActual} para validar el contrato de conjuros de ${claseAplicada?.Nombre ?? 'clase desconocida'}.`);
                } else {
                    const detallePrevio = nivelPrevio > 0 ? this.obtenerDetallePorNivelLanzadorClase(claseAplicada, nivelPrevio) : null;
                    const acceso = this.resolverAccesoConjurosPorTipo(claseAplicada, detalleActual, detallePrevio);
                    errores.push(...acceso.errores);
                }
            } else if (nivelReferencia === 1 && this.requierePrimerEscalonLanzadorEnNivelUno(claseAplicada)) {
                const detalleActual = this.obtenerDetalleNivelClase(claseAplicada, 1);
                if (!detalleActual) {
                    errores.push(`No existe desglose de nivel 1 para validar el contrato de conjuros de ${claseAplicada?.Nombre ?? 'clase desconocida'}.`);
                } else {
                    const acceso = this.resolverAccesoConjurosPorTipo(claseAplicada, detalleActual, null);
                    errores.push(...acceso.errores);
                }
            }
        }

        (aumentosLanzador ?? []).forEach((seleccion) => {
            const idClase = toNumber(seleccion?.objetivo?.idClase);
            const nombreClase = `${seleccion?.objetivo?.nombreClase ?? ''}`.trim();
            const objetivo = this.catalogoClases.find((clase) =>
                (idClase > 0 && toNumber(clase?.Id) === idClase)
                || (nombreClase.length > 0 && normalizarTexto(clase?.Nombre ?? '') === normalizarTexto(nombreClase))
            );
            if (!objetivo) {
                errores.push(`No se pudo resolver la clase objetivo del aumento de lanzador #${toNumber(seleccion?.indice)} para validar contrato de conjuros.`);
                return;
            }
            // El que solo sube el nivel de lanzador (el maestro del saber épico) no le da una fila nueva de su tabla.
            if (!this.aumentoLanzadorSubeTabla(claseAplicada, nivelAplicado, seleccion))
                return;

            const nivelPrevio = this.getNivelLanzadorEfectivoClase(objetivo.Nombre);
            const nivelActual = nivelPrevio + 1;
            if (!this.tieneLanzamientoPropio(objetivo))
                return;

            const detalleActual = this.obtenerDetallePorNivelLanzadorClase(objetivo, nivelActual);
            if (!detalleActual) {
                errores.push(`No existe desglose equivalente al nivel de lanzador ${nivelActual} para validar el contrato de conjuros de ${objetivo?.Nombre ?? 'clase desconocida'}.`);
                return;
            }
            const detallePrevio = nivelPrevio > 0 ? this.obtenerDetallePorNivelLanzadorClase(objetivo, nivelPrevio) : null;
            const acceso = this.resolverAccesoConjurosPorTipo(objetivo, detalleActual, detallePrevio);
            errores.push(...acceso.errores);
        });

        return errores;
    }

    private prepararSesionConjurosTrasNivelClase(
        claseAplicada: Clase,
        nivelAplicado: number,
        _detalleSiguiente: ClaseNivelDetalle,
        _detalleAnterior: ClaseNivelDetalle | null,
        aumentosLanzador: ClaseAumentoLanzadorSeleccion[],
        advertenciasAumentos: string[] = []
    ): string[] {
        const entradas: ConjurosSesionStateEntrada[] = [];
        const avisos: string[] = [...(advertenciasAumentos ?? [])];
        const origenBase = origenDeNivelDeClase(claseAplicada?.Nombre ?? 'Clase', Math.max(1, toInt(nivelAplicado)));

        // El lanzamiento racial (los dragones, el rakshasa) entra en la primera sesión: sus conjuros se eligen aquí, con la
        // tabla de la clase al nivel de la raza, y ese nivel se suma desde ya a los niveles reales de la clase (*Draconomicón*,
        // pág. 24), así que el nivel de esa clase que se aplique ahora empieza encima.
        const racial = this.aplicarLanzamientoRacialPendiente(claseAplicada, nivelAplicado);
        avisos.push(...racial.avisos);
        if (racial.entrada)
            entradas.push(racial.entrada);

        if (this.tieneLanzamientoPropio(claseAplicada)) {
            const bonusActual = this.obtenerBonusNivelLanzadorClase(claseAplicada?.Nombre ?? '');
            const nivelClaseActual = Math.max(1, toInt(nivelAplicado));
            const nivelPrevioBase = this.obtenerNivelLanzadorBaseClase(claseAplicada?.Nombre ?? '', nivelClaseActual - 1);
            const nivelActualBase = this.obtenerNivelLanzadorBaseClase(claseAplicada?.Nombre ?? '', nivelClaseActual);
            const nivelPrevio = Math.max(0, nivelPrevioBase + bonusActual);
            const nivelActual = Math.max(0, nivelActualBase + bonusActual);
            if (nivelActual > nivelPrevio) {
                const { entrada, avisos: avisosEntrada } = this.crearEntradaSesionConjuros(
                    claseAplicada,
                    `${origenBase} (clase)`,
                    nivelPrevio,
                    nivelActual
                );
                avisos.push(...avisosEntrada);
                if (entrada)
                    entradas.push(entrada);
            }
        }

        (aumentosLanzador ?? []).forEach((seleccion) => {
            const idClase = toNumber(seleccion?.objetivo?.idClase);
            const nombreClase = `${seleccion?.objetivo?.nombreClase ?? ''}`.trim();
            const objetivo = this.catalogoClases.find((clase) =>
                (idClase > 0 && toNumber(clase?.Id) === idClase)
                || (nombreClase.length > 0 && normalizarTexto(clase?.Nombre ?? '') === normalizarTexto(nombreClase))
            );
            if (!objetivo) {
                avisos.push(`No se pudo resolver la clase objetivo del aumento de lanzador #${toNumber(seleccion?.indice)}.`);
                return;
            }
            if (!this.tieneLanzamientoPropio(objetivo))
                return;

            // El que solo sube el nivel de lanzador (`Sube_tabla` false: el maestro del saber épico, SRD 3.5 épico) se
            // guarda, pero no sube la fila de la tabla de la clase objetivo: ni conjuros al día ni conocidos nuevos.
            if (!this.aumentoLanzadorSubeTabla(claseAplicada, nivelAplicado, seleccion)) {
                this.registrarSeleccionProgresionLanzador(claseAplicada, nivelAplicado, seleccion, objetivo);
                return;
            }
            const nivelPrevio = this.getNivelLanzadorEfectivoClase(objetivo.Nombre);
            const nivelActual = nivelPrevio + 1;
            this.incrementarBonusNivelLanzadorClase(objetivo.Nombre, 1);
            this.registrarSeleccionProgresionLanzador(claseAplicada, nivelAplicado, seleccion, objetivo);
            const { entrada, avisos: avisosEntrada } = this.crearEntradaSesionConjuros(
                objetivo,
                origenDelAumentoDeLanzador(origenBase, `${objetivo.Nombre}`),
                nivelPrevio,
                nivelActual
            );
            avisos.push(...avisosEntrada);
            if (entrada)
                entradas.push(entrada);
        });

        this.abrirSesionConjuros(entradas, avisos, 'dotes');
        // Tras los del nivel, los conocidos de más de sus dotes que dejó pendientes (Conocimiento de conjuros; tanda 4b): el
        // hechicero épico abre la sesión aunque no tenga nada más que elegir.
        this.abrirConjurosDeDotesEnLaSesion('dotes');
        return avisos;
    }

    /** Deja abierta la sesión de conjuros con esas entradas (activa si hay alguna), que vuelve a `returnStep` al cerrarla. */
    private abrirSesionConjuros(entradas: ConjurosSesionStateEntrada[], avisos: string[], returnStep: StepNuevoPersonaje): void {
        // Sus conjuros son del nivel en curso (los de una sesión vuelta a calcular conservan el suyo).
        entradas.forEach((entrada) => {
            if (entrada.nivel === undefined)
                entrada.nivel = this.nivelEnCurso ? { ...this.nivelEnCurso } : null;
        });
        this.estadoFlujo.conjuros = {
            activa: entradas.length > 0,
            indiceEntradaActual: 0,
            returnStep,
            entradas,
            avisos,
        };
    }

    /**
     * Los conjuros conocidos de más que dan sus dotes (`Conjuros_conocidos_adicionales`: Conocimiento de conjuros, *Guía del
     * DM*, pág. 210; reglas épicas, tanda 4b) y aún no ha elegido, por dote y clase (la de su `Id_extra`): los de cada vez que
     * tiene la dote con esa clase, menos los que ya sabe de ella. Los que no elija quedan pendientes; la API comprueba el cupo.
     */
    conjurosDeDotesPendientes(): ConjurosDeDotePendientes[] {
        return [...this.cuposDeConjurosDeDotes().values()].flatMap((grupo) => {
            const clase = this.claseDelCatalogo(grupo.idClase);
            if (!clase)
                return [];
            const claseNorm = normalizarTexto(clase.Nombre ?? '');
            const sabe = (this.personajeCreacion?.Conjuros ?? [])
                .filter((conjuro) => doteDelConjuro(conjuro) === grupo.dote.id && esConjuroDeLaClase(conjuro, claseNorm)).length;
            const pendientes = grupo.cupo - sabe;
            return pendientes > 0 ? [{ dote: grupo.dote, clase, pendientes }] : [];
        });
    }

    /**
     * Los conocidos sin los de una dote que pasan de su cupo con las dotes que tiene ahora (sin la dote, todos; se quedan
     * los primeros): lo que queda cuando se quita la dote (el reciclaje, la corrección). La API rechaza los que sobran
     * (`conjuro_de_dote_no_valido`). Lo usa el cuerpo del motor (`MotorDesdeFichaService.cuerpoDelMotor`).
     */
    conjurosSinLosDeDotesDeMas(): Conjuro[] {
        const cupos = this.cuposDeConjurosDeDotes();
        const usados = new Map<string, number>();
        return (this.personajeCreacion?.Conjuros ?? []).filter((conjuro) => {
            const idDote = doteDelConjuro(conjuro);
            if (idDote < 1)
                return true;
            const idClase = toInt(this.obtenerClaseCatalogoPorNombre(claseDelConocido(conjuro))?.Id);
            const clave = `${idDote}:${idClase}`;
            usados.set(clave, (usados.get(clave) ?? 0) + 1);
            return usados.get(clave)! <= (cupos.get(clave)?.cupo ?? 0);
        });
    }

    /**
     * Los conocidos de más de cada dote y clase (`dote:clase`): `Conjuros_conocidos_adicionales` por cada vez que tiene la
     * dote con esa clase (la de su `Id_extra`). Solo las del personaje, como las cuenta la API.
     */
    private cuposDeConjurosDeDotes(): Map<string, { dote: { id: number; nombre: string; }; idClase: number; cupo: number; }> {
        const grupos = new Map<string, { dote: { id: number; nombre: string; }; idClase: number; cupo: number; }>();
        (this.personajeCreacion?.DotesContextuales ?? []).forEach((item) => {
            const adicionales = Math.max(0, toInt(item?.Dote?.Conjuros_conocidos_adicionales));
            const idDote = toInt(item?.Dote?.Id);
            const idClase = toInt(item?.Contexto?.Id_extra);
            if (adicionales < 1 || idDote < 1 || idClase < 1 || (item?.Contexto?.Entidad ?? 'personaje') !== 'personaje')
                return;
            const clave = `${idDote}:${idClase}`;
            const grupo = grupos.get(clave) ?? { dote: { id: idDote, nombre: `${item.Dote.Nombre ?? ''}`.trim() }, idClase, cupo: 0 };
            grupo.cupo += adicionales;
            grupos.set(clave, grupo);
        });
        return grupos;
    }

    /**
     * Pone en la sesión de conjuros (abriéndola con `returnStep` si no lo está) los conjuros de más que faltan de sus dotes
     * (`conjurosDeDotesPendientes`), una entrada por dote y clase, tras las demás y en lugar de las de dotes que ya tuviera:
     * de la lista de la clase, de cualquier nivel que ya lance en ella, sin los que sabe ni los de sus escuelas prohibidas
     * (en el mago, a su libro). Su cupo no hace falta llenarlo. `true` si la sesión tiene alguna.
     */
    abrirConjurosDeDotesEnLaSesion(returnStep: StepNuevoPersonaje): boolean {
        const nuevas = this.conjurosDeDotesPendientes()
            .map((pendiente) => this.crearEntradaConjurosDeDote(pendiente))
            .filter((entrada): entrada is ConjurosSesionStateEntrada => !!entrada);
        const flujo = this.estadoFlujo.conjuros;
        if (flujo.activa) {
            nuevas.forEach((entrada) => entrada.nivel = this.nivelEnCurso ? { ...this.nivelEnCurso } : null);
            flujo.entradas = [...flujo.entradas.filter((entrada) => toInt(entrada.idDote) < 1), ...nuevas];
            flujo.activa = flujo.entradas.length > 0;
            return nuevas.length > 0;
        }
        if (nuevas.length < 1)
            return false;
        this.abrirSesionConjuros(nuevas, [], returnStep);
        return true;
    }

    /** La entrada de la sesión con los conjuros de más de una dote en una clase; `null` si la clase aún no lanza. */
    private crearEntradaConjurosDeDote(pendiente: ConjurosDeDotePendientes): ConjurosSesionStateEntrada | null {
        const clase = pendiente.clase;
        const nivel = this.progresionLanzadoraDe(clase);
        const detalle = nivel > 0 ? this.obtenerDetallePorNivelLanzadorClase(clase, nivel) : null;
        if (!detalle)
            return null;
        const elegibles = this.obtenerConjurosElegiblesParaClase(clase, detalle, nivel);
        const ids = elegibles.conjuros.map((conjuro) => toNumber(conjuro?.Id)).filter((id) => id > 0);
        return {
            id: `${normalizarTexto(clase.Nombre)}:dote:${pendiente.dote.id}`,
            origen: pendiente.dote.nombre,
            claseObjetivo: { id: toNumber(clase.Id), nombre: `${clase.Nombre ?? ''}`.trim() },
            tipoLanzamiento: this.resolverTipoLanzamientoClase(clase),
            nivelLanzadorPrevio: nivel,
            nivelLanzadorActual: nivel,
            nivelMaxPoderAccesiblePsionico: Math.max(-1, toNumber(elegibles.acceso.nivelMaxPoderAccesiblePsionico)),
            seleccionManual: true,
            autoadicion: false,
            sinElegibles: ids.length < 1,
            cupoPendiente: { total: pendiente.pendientes, porNivel: {} },
            cupoInicial: { total: pendiente.pendientes, porNivel: {} },
            nivelesPorConjuro: { ...elegibles.nivelesPorConjuro },
            elegiblesIds: ids,
            elegiblesHomebrewIds: [],
            seleccionadosIds: [],
            autoadicionadosIds: [],
            avisos: [...elegibles.avisos],
            idDote: pendiente.dote.id,
        };
    }

    /** Los conjuros ya elegidos en las demás entradas de la sesión de la misma clase: no se eligen dos veces. */
    private idsElegidosEnOtrasEntradasDeLaClase(entrada: ConjurosSesionStateEntrada): Set<number> {
        const idClase = toInt(entrada?.claseObjetivo?.id);
        return new Set(this.estadoFlujo.conjuros.entradas
            .filter((otra) => otra !== entrada && otra.id !== entrada.id && toInt(otra?.claseObjetivo?.id) === idClase)
            .flatMap((otra) => [...(otra.seleccionadosIds ?? []), ...(otra.autoadicionadosIds ?? [])])
            .map((id) => toInt(id)));
    }

    /** Si la raza lanza conjuros (`Lanzamiento`, el de su edad) y aún no se eligieron los de su nivel racial. */
    hayLanzamientoRacialPendiente(): boolean {
        return this.lanzamientoRacialPendiente() !== null;
    }

    /**
     * Sin niveles de clase (un PNJ, o un dragón PJ que se queda en sus pasos de edad), el lanzamiento racial no llega con
     * el primer nivel: se abre una sesión de conjuros solo con él, con la tabla de su clase al nivel de su raza, que vuelve
     * a `returnStep` al cerrarla. Devuelve los avisos; si no hay nada que elegir, la sesión no queda activa.
     */
    iniciarSesionLanzamientoRacial(returnStep: StepNuevoPersonaje): string[] {
        const { entrada, avisos } = this.aplicarLanzamientoRacialPendiente(null, 0);
        this.abrirSesionConjuros(entrada ? [entrada] : [], [...avisos], returnStep);
        return avisos;
    }

    /** La clase del lanzamiento racial de la raza elegida (del catálogo) y su nivel a su edad; `null` si no lanza. */
    private lanzamientoRacialActual(): LanzamientoRacialCreacion | null {
        const lanzamiento = this.razaDelCuerpo?.Lanzamiento ?? null;
        const nivel = Math.max(0, toInt(lanzamiento?.Nivel));
        if (!lanzamiento || nivel < 1)
            return null;
        const clase = this.claseDeSuLanzamientoRacial();
        return { clase, nombre: clase?.Nombre ?? `${lanzamiento.Clase?.Nombre ?? ''}`.trim(), nivel };
    }

    /**
     * El nivel de lanzador del lanzamiento racial, como el de la ficha (`lanzamientoRacial.nivelLanzador`): su nivel por
     * edad más sus niveles reales de esa clase (*Draconomicón*, pág. 24) y los aumentos de las clases de prestigio que
     * suben esa clase (el archimago de un dragón hechicero; MNE, pág. 184). Es el nivel de lanzador efectivo de la clase
     * (`getNivelLanzadorEfectivoClase`, con lo que ya se aplicó del racial) más lo que falta por aplicar del racial. La
     * dote adicional del dragón épico (`dotesPorNivelLanzadorDeRaza`) y sus clases lanzadoras lo usan (C7 de la revisión
     * del máster de la tanda 4 de las reglas épicas).
     */
    private nivelLanzadorDelLanzamientoRacial(racial: LanzamientoRacialCreacion): number {
        return this.getNivelLanzadorEfectivoClase(racial.nombre) + Math.max(0, racial.nivel - this.nivelLanzamientoRacialAplicado);
    }

    /** El lanzamiento racial y los niveles suyos que aún no se aplicaron (al menos 1); `null` si no lanza o ya están todos. */
    private lanzamientoRacialPendiente(): { racial: LanzamientoRacialCreacion; pendiente: number; } | null {
        const racial = this.lanzamientoRacialActual();
        const pendiente = racial ? racial.nivel - this.nivelLanzamientoRacialAplicado : 0;
        return racial && pendiente >= 1 ? { racial, pendiente } : null;
    }

    /**
     * Suma el nivel del lanzamiento racial que falta al nivel de lanzador de su clase y crea la entrada de la sesión con los
     * conjuros que da (de 0, o de los niveles reales que ya tuviera, a ese nivel más). Solo una vez por nivel racial. Sin
     * clase aplicada (`null`), con los niveles que ya tenga de su clase (ninguno, si no tiene clases).
     */
    private aplicarLanzamientoRacialPendiente(
        claseAplicada: Clase | null,
        nivelAplicado: number
    ): { entrada: ConjurosSesionStateEntrada | null; avisos: string[]; } {
        const pendienteRacial = this.lanzamientoRacialPendiente();
        if (!pendienteRacial)
            return { entrada: null, avisos: [] };
        const { racial, pendiente } = pendienteRacial;
        if (!racial.clase || !this.tieneLanzamientoPropio(racial.clase))
            return { entrada: null, avisos: [`No se encontró en el catálogo la clase del lanzamiento racial (${racial.nombre}).`] };

        const mismaClase = normalizarTexto(racial.clase.Nombre) === normalizarTexto(claseAplicada?.Nombre ?? '');
        const nivelesReales = mismaClase ? Math.max(0, toInt(nivelAplicado) - 1) : undefined;
        const nivelPrevio = Math.max(0, this.obtenerNivelLanzadorBaseClase(racial.clase.Nombre, nivelesReales)
            + this.obtenerBonusNivelLanzadorClase(racial.clase.Nombre));
        this.incrementarBonusNivelLanzadorClase(racial.clase.Nombre, pendiente);
        this.nivelLanzamientoRacialAplicado = racial.nivel;
        const { entrada, avisos } = this.crearEntradaSesionConjuros(
            racial.clase,
            `Lanzamiento racial (${this.razaDelCuerpo?.Nombre ?? 'raza'}: ${racial.clase.Nombre} de nivel ${racial.nivel})`,
            nivelPrevio,
            nivelPrevio + pendiente
        );
        return { entrada, avisos };
    }

    /**
     * Las listas que la raza lanza además con la clase de su lanzamiento racial, con su tipo (el dragón azul: clérigo y los
     * dominios de Aire, Ley y Mal); vacía para otra clase o sin lanzamiento.
     */
    private listasLanzamientoRacial(claseObjetivo: Clase | null | undefined): ListaLanzamientoRaza[] {
        return this.esLaClaseDeSuLanzamientoRacial(claseObjetivo)
            ? listasDelLanzamientoRacial(this.razaDelCuerpo?.Lanzamiento, this.personajeCreacion.Dominios_raciales)
            : [];
    }

    /** La clase del catálogo de su lanzamiento racial (el clérigo de la androesfinge); `null` si no lanza o no está. */
    private claseDeSuLanzamientoRacial(): Clase | null {
        const lanzamiento = this.razaDelCuerpo?.Lanzamiento ?? null;
        return lanzamiento ? this.obtenerClaseDeDesglose(lanzamiento.Clase) : null;
    }

    /** Si `clase` es la de su lanzamiento racial (la del clérigo de la androesfinge). */
    private esLaClaseDeSuLanzamientoRacial(clase: Clase | null | undefined): boolean {
        if (!clase)
            return false;
        const suClase = this.claseDeSuLanzamientoRacial();
        return !!suClase && ((toInt(suClase.Id) > 0 && toInt(suClase.Id) === toInt(clase.Id))
            || normalizarTexto(suClase.Nombre) === normalizarTexto(clase.Nombre ?? ''));
    }

    /**
     * Los dominios de su raza que son los de `clase` (E2, tanda 8p; MM, pág. 307): con niveles de la clase de su lanzamiento
     * racial, si su raza le da dominios (`dominiosDeLaRazaParaSuClase`), esa clase no elige los suyos y los de su raza dan
     * sus poderes concedidos. `null` si `clase` elige los suyos.
     */
    dominiosDeLaRazaParaLaClase(clase: Clase | null | undefined): { Id: number; Nombre: string; }[] | null {
        return this.esLaClaseDeSuLanzamientoRacial(clase)
            ? dominiosDeLaRazaParaSuClase(this.razaDelCuerpo?.Lanzamiento, this.personajeCreacion.Dominios_raciales)
            : null;
    }

    /**
     * Los dominios de su raza que ya son sus dominios de clase (E4, tanda 8q): los de `dominiosDeLaRazaParaLaClase` si
     * tiene niveles de la clase de su lanzamiento racial; si no, ninguno.
     */
    private dominiosDeSuRazaConPoder(): { Id: number; Nombre: string; }[] {
        const suClase = this.claseDeSuLanzamientoRacial();
        if (!suClase || this.obtenerNivelActualClase(suClase.Nombre) < 1)
            return [];
        return this.dominiosDeLaRazaParaLaClase(suClase) ?? [];
    }

    /**
     * Los dominios que elige su raza para su lanzamiento racial (tandas 8o y 8p): cuántos y entre cuáles, los de su raza y,
     * si los toma también de su deidad (`De_la_deidad`), los de su deidad; de ellos, los que admite su alineamiento (MJ,
     * pág. 32), como la API (`utils/dominios_raciales.candidatas_de`). `conSuAlineamiento: false`, sin mirarlo (al elegir
     * la raza, antes de los básicos). Sin elección, `null`.
     */
    dominiosRacialesAElegir(raza: Raza | null = this.razaDelCuerpo, opciones: { conSuAlineamiento?: boolean; } = {}): DominiosAElegir | null {
        const idAlineamiento = opciones.conSuAlineamiento === false ? null : this.alineamientoBasicoDeLosDominios();
        return dominiosAElegirDeLaRaza(raza?.Lanzamiento, this.obtenerDominiosDeidadSeleccionada(),
            (id) => idAlineamiento === null || this.dominioPermiteAlineamiento({ Id: id } as DominioDetalle, idAlineamiento));
    }

    /**
     * El alineamiento básico con que se filtran los dominios de su raza: su id; 0 si es uno que no se corresponde con
     * ninguno («No aplica», que no está entre los básicos interpretables: no admite ningún dominio de alineamiento, MJ,
     * pág. 32; E3 de la revisión del máster de la 8p); `null` si aún no tiene o no hay básicos cargados (no se mira).
     */
    private alineamientoBasicoDeLosDominios(): number | null {
        const nombre = `${this.personajeCreacion?.Alineamiento ?? ''}`.trim();
        const id = getAlineamientoBasicoIdPorNombre(nombre);
        if (id > 0)
            return id;
        return nombre.length > 0 && alineamientosBasicosRegistrados().length > 0 ? 0 : null;
    }

    /**
     * Elige los dominios de su lanzamiento racial (los que valen de `ids`, con `dominiosRacialesAElegir`) y apunta las
     * candidatas que se le ofrecieron, para `dominiosRacialesPorRevisar`.
     */
    elegirDominiosRaciales(ids: readonly number[], opciones: { conSuAlineamiento?: boolean; } = { conSuAlineamiento: false }): void {
        const elegir = this.dominiosRacialesAElegir(this.razaDelCuerpo, opciones);
        this.personajeCreacion.Dominios_raciales = dominiosRacialesElegidos(elegir, ids).map((d) => ({ Id: d.id, Nombre: d.nombre }));
        this.dominiosRacialesOfrecidos = elegir ? elegir.candidatas.map((c) => toInt(c.id)) : null;
    }

    /**
     * Si hay que volver a elegir los dominios de su lanzamiento racial tras los básicos (E1 y E3, tanda 8p): su alineamiento
     * deja fuera alguno de los elegidos, o su deidad le da candidatas que no se le ofrecieron. Las candidatas que ya no
     * están y no eligió no cuentan.
     */
    dominiosRacialesPorRevisar(): boolean {
        const elegir = this.dominiosRacialesAElegir();
        if (!elegir)
            return false;
        const candidatas = new Set(elegir.candidatas.map((c) => toInt(c.id)));
        const elegidos = (this.personajeCreacion.Dominios_raciales ?? []).map((d) => toInt(d?.Id));
        if (elegidos.some((id) => !candidatas.has(id)))
            return true;
        const ofrecidos = this.dominiosRacialesOfrecidos;
        return !!ofrecidos && [...candidatas].some((id) => !ofrecidos.includes(id));
    }

    /** El nivel del conjuro en las listas extra del lanzamiento racial (el más bajo), o `null` si no está en ninguna. */
    private nivelConjuroEnListasRaciales(listas: ListaLanzamientoRaza[], conjuro: Conjuro): number | null {
        if (listas.length < 1)
            return null;
        const enLista = (tipo: ListaLanzamientoRaza['Tipo']) => (item: NivelListaConjuro) =>
            listas.some((lista) => lista.Tipo === tipo && ((lista.Id > 0 && lista.Id === item.id) || normalizarTexto(lista.Nombre) === item.nombre));
        const validos = [
            ...nivelesDeClaseDelConjuro(conjuro).filter(enLista('clase')),
            ...nivelesDeDominioDelConjuro(conjuro).filter(enLista('dominio')),
        ].map((item) => item.nivel).filter((nivel) => nivel >= 0);
        return validos.length > 0 ? Math.min(...validos) : null;
    }

    private crearEntradaSesionConjuros(
        claseObjetivo: Clase,
        origen: string,
        nivelLanzadorPrevio: number,
        nivelLanzadorActual: number
    ): { entrada: ConjurosSesionStateEntrada | null; avisos: string[]; } {
        const avisos: string[] = [];
        const detalleActual = this.obtenerDetallePorNivelLanzadorClase(claseObjetivo, nivelLanzadorActual);
        const detallePrevio = nivelLanzadorPrevio > 0
            ? this.obtenerDetallePorNivelLanzadorClase(claseObjetivo, nivelLanzadorPrevio)
            : null;
        if (!detalleActual) {
            avisos.push(`No existe desglose equivalente al nivel de lanzador ${nivelLanzadorActual} para conjuros de ${claseObjetivo?.Nombre ?? 'clase desconocida'}.`);
            return { entrada: null, avisos };
        }

        if (this.requiereAccesoRealConjurosDiarios(claseObjetivo) && !this.tieneAccesoRealConjurosDiarios(detalleActual))
            return { entrada: null, avisos };

        const elegibles = this.obtenerConjurosElegiblesParaClase(
            claseObjetivo,
            detalleActual,
            nivelLanzadorActual,
            detallePrevio
        );
        avisos.push(...elegibles.avisos);

        const libro = claseObjetivo?.Conjuros?.Libro ?? null;
        const cupoLibro = libro ? this.calcularCupoLibro(claseObjetivo, libro, nivelLanzadorPrevio, elegibles) : null;
        const cupoTotal = cupoLibro
            ? cupoLibro.total
            : claseObjetivo?.Conjuros?.Conocidos_total
                ? Math.max(
                    0,
                    toNumber(detalleActual?.Conjuros_conocidos_total)
                    - toNumber(detallePrevio?.Conjuros_conocidos_total)
                )
                : 0;
        const usaConocidosTotal = !!claseObjetivo?.Conjuros?.Conocidos_total || !!libro;
        const usaConocidosPorNivel = !!claseObjetivo?.Conjuros?.Conocidos_nivel_a_nivel;
        const cupoPorNivel = usaConocidosPorNivel
            ? conocidosDeMasPorNivel(detallePrevio, detalleActual)
            : {};
        const totalPorNivel = Object.values(cupoPorNivel).reduce((acc, value) => acc + Math.max(0, toNumber(value)), 0);
        const requiereSeleccionManual = cupoTotal > 0 || totalPorNivel > 0;
        const tipoLanzamiento = this.resolverTipoLanzamientoClase(claseObjetivo);
        const autoadicion = !usaConocidosTotal && !usaConocidosPorNivel;
        const sinElegibles = elegibles.conjuros.length < 1;
        const idsAutoadicionados = cupoLibro
            ? cupoLibro.autoadicionadosIds
            : autoadicion
            ? elegibles.conjuros
                .filter((conjuro) => {
                    const id = toNumber(conjuro?.Id);
                    if (id <= 0)
                        return false;
                    const nivelConjuro = toNumber(elegibles.nivelesPorConjuro[id]);
                    return elegibles.acceso.nivelesRecienDesbloqueados.has(nivelConjuro);
                })
                .map((conjuro) => toNumber(conjuro?.Id))
                .filter((id) => id > 0)
            : [];
        const autoadicionActiva = (autoadicion || !!cupoLibro) && !sinElegibles && idsAutoadicionados.length > 0;
        const homebrew = requiereSeleccionManual
            ? this.conjurosHomebrewElegibles(claseObjetivo, detalleActual, nivelLanzadorActual, detallePrevio, elegibles.conjuros)
            : { ids: [] as number[], nivelesPorConjuro: {} as Record<number, number> };

        const entrada: ConjurosSesionStateEntrada = {
            id: `${normalizarTexto(claseObjetivo.Nombre)}:${origen}:${nivelLanzadorActual}`,
            origen: `${origen ?? ''}`.trim() || origenDeNivelDeClase(claseObjetivo.Nombre, nivelLanzadorActual),
            claseObjetivo: {
                id: toNumber(claseObjetivo?.Id),
                nombre: `${claseObjetivo?.Nombre ?? ''}`.trim(),
            },
            tipoLanzamiento,
            nivelLanzadorPrevio: Math.max(0, toNumber(nivelLanzadorPrevio)),
            nivelLanzadorActual: Math.max(0, toNumber(nivelLanzadorActual)),
            nivelMaxPoderAccesiblePsionico: Math.max(-1, toNumber(elegibles.acceso.nivelMaxPoderAccesiblePsionico)),
            seleccionManual: requiereSeleccionManual,
            autoadicion: autoadicionActiva,
            sinElegibles,
            cupoPendiente: {
                total: cupoTotal,
                porNivel: { ...cupoPorNivel },
            },
            cupoInicial: {
                total: cupoTotal,
                porNivel: { ...cupoPorNivel },
            },
            nivelesPorConjuro: { ...homebrew.nivelesPorConjuro, ...elegibles.nivelesPorConjuro },
            elegiblesIds: elegibles.conjuros.map((conjuro) => toNumber(conjuro?.Id)).filter((id) => id > 0),
            elegiblesHomebrewIds: homebrew.ids,
            seleccionadosIds: [],
            autoadicionadosIds: idsAutoadicionados,
            avisos,
        };
        return { entrada, avisos: [] };
    }

    /**
     * Lo que entra en el libro de conjuros en este nivel de lanzador (MJ cap. 3, Mago), desde los datos del libro de la
     * clase: al empezar, todos los de nivel 0 que puede añadir (sin los de escuelas prohibidas) y `Iniciales` (más el
     * modificador de su característica, si suman) a elegir; en cada nivel nuevo, `Por_nivel` de los que puede lanzar. Los
     * copiados después (comprados) no cuentan aquí: el cupo es el de cada nivel, no el total del libro.
     */
    /**
     * Los conjuros gratis del libro que no gana por el nivel que está tomando, si es un nivel de sustitución de esa misma
     * clase que los quita (`libro_por_nivel`); 0 si no. Un aumento de lanzador de otra clase no lo es.
     */
    private conjurosDelLibroQueQuitaElNivelEnCurso(claseObjetivo: Clase): number {
        const enCurso = this.nivelEnCurso;
        if (!enCurso || toInt(enCurso.idClase) !== toInt(claseObjetivo?.Id))
            return 0;
        return conjurosDelLibroQueQuita(this.sustitucionDelNivelDeClase(claseObjetivo, toInt(enCurso.nivelClase)));
    }

    private calcularCupoLibro(
        claseObjetivo: Clase,
        libro: NonNullable<Clase['Conjuros']['Libro']>,
        nivelLanzadorPrevio: number,
        elegibles: { conjuros: Conjuro[]; nivelesPorConjuro: Record<number, number>; }
    ): { total: number; autoadicionadosIds: number[]; } {
        const ids = elegibles.conjuros.map((conjuro) => toNumber(conjuro?.Id)).filter((id) => id > 0);
        const empieza = Math.max(0, toNumber(nivelLanzadorPrevio)) < 1;
        const autoadicionadosIds = empieza && libro.Nivel_cero_completo
            ? ids.filter((id) => toNumber(elegibles.nivelesPorConjuro[id]) === 0)
            : [];
        const modificador = Math.max(0, modificadorDePuntuacion(puntuacionLanzamiento(this.personajeCreacion, claseObjetivo)));
        const cupo = empieza
            ? Math.max(0, toInt(libro.Iniciales)) + (libro.Iniciales_suman_caracteristica ? modificador : 0)
            : Math.max(0, toInt(libro.Por_nivel) - this.conjurosDelLibroQueQuitaElNivelEnCurso(claseObjetivo));
        const elegiblesARepartir = ids.filter((id) => !autoadicionadosIds.includes(id)
            && (!empieza || toNumber(elegibles.nivelesPorConjuro[id]) > 0)).length;
        return { total: Math.min(cupo, elegiblesARepartir), autoadicionadosIds };
    }

    /**
     * Los conjuros que el personaje puede añadir al libro de esa clase en su nivel de lanzador: los de su lista que puede
     * lanzar (nivel accesible y característica a 10 + nivel), sin los de escuelas prohibidas ni los que ya tiene. Es la
     * misma regla para los que gana al subir de nivel y para los que copie pagando en la tienda.
     */
    conjurosAniadiblesAlLibro(claseObjetivo: Clase, nivelLanzador?: number): ConjuroAniadibleLibro[] {
        if (!claseObjetivo?.Conjuros?.Libro)
            return [];
        const progresion = nivelLanzador ?? this.getNivelLanzadorEfectivoClase(claseObjetivo.Nombre);
        const detalle = progresion > 0 ? this.obtenerDetallePorNivelLanzadorClase(claseObjetivo, progresion) : null;
        if (!detalle)
            return [];
        const elegibles = this.obtenerConjurosElegiblesParaClase(claseObjetivo, detalle, progresion);
        return elegibles.conjuros.map((conjuro) => ({
            conjuro,
            nivel: toNumber(elegibles.nivelesPorConjuro[toNumber(conjuro?.Id)]),
        }));
    }

    /**
     * Los conjuros que ya están en el libro de esa clase, con su nivel en ella: los que sabe por esa clase (los de la
     * sesión de nivel). Con ellos la tienda cuenta las páginas usadas del libro (MJ cap. 10: una por nivel; los de nivel 0,
     * una).
     */
    conjurosEnElLibro(claseObjetivo: Clase): ConjuroAniadibleLibro[] {
        if (!claseObjetivo?.Conjuros?.Libro)
            return [];
        const claseNorm = normalizarTexto(claseObjetivo.Nombre ?? '');
        const sinDominios = new Set<string>();
        return (this.personajeCreacion.Conjuros ?? [])
            .filter((conjuro) => toNumber(conjuro?.Id) > 0 && esConjuroDeLaClase(conjuro, claseNorm))
            .map((conjuro) => ({
                conjuro,
                nivel: this.resolverNivelConjuroParaClase(
                    claseObjetivo,
                    this.obtenerConjuroCatalogoPorId(toNumber(conjuro?.Id)) ?? conjuro,
                    sinDominios
                ),
            }))
            .filter((item): item is ConjuroAniadibleLibro => item.nivel !== null);
    }

    private construirNivelesAccesiblesDesdeDiarios(mapaDiarios: Record<number, number>, sinRequisito: Set<number> = new Set()): Set<number> {
        const resultado = new Set<number>();
        Object.keys(mapaDiarios)
            .map((nivel) => toNumber(nivel))
            .filter((nivel) => Number.isFinite(nivel) && nivel >= 0 && !sinRequisito.has(nivel))
            .forEach((nivel) => {
                if (toNumber(mapaDiarios[nivel]) >= 0)
                    resultado.add(nivel);
            });
        return resultado;
    }

    /** Las aptitudes especiales que tiene el personaje (su id y su extra): dan listas de conjuros y abren niveles. */
    private aptitudesDelPersonaje(): AptitudDelPersonaje[] {
        return (this.personajeCreacion?.Claseas ?? [])
            .map((especial) => ({ id: toNumber(especial?.Id), idExtra: toNumber(especial?.Id_extra) }))
            .filter((aptitud) => aptitud.id > 0);
    }

    /** La clase de la que toma la lista de conjuros (`Conjuros.Clase_origen`), del catálogo; `null` si no toma ninguna. */
    private claseOrigenDe(clase: Clase | null | undefined): Clase | null {
        const id = toNumber(clase?.Conjuros?.Clase_origen?.Id);
        if (id <= 0 || id === toNumber(clase?.Id))
            return null;
        return this.claseDelCatalogo(id);
    }

    /** Los niveles de conjuro de la clase que piden una aptitud o una dote que el personaje no tiene. */
    private nivelesConjuroBloqueadosClase(clase: Clase | null | undefined): Set<number> {
        return nivelesConjuroSinRequisito(
            clase,
            this.aptitudesDelPersonaje().map((aptitud) => aptitud.id),
            (this.personajeCreacion?.DotesContextuales ?? []).map((item) => toNumber(item?.Dote?.Id)),
        );
    }

    private construirNivelesAccesiblesHastaNivelMax(nivelMax: number): Set<number> {
        const resultado = new Set<number>();
        const limite = Math.max(-1, toInt(nivelMax));
        if (limite < 0)
            return resultado;
        for (let nivel = 0; nivel <= limite; nivel++) {
            resultado.add(nivel);
        }
        return resultado;
    }

    private requiereAccesoRealConjurosDiarios(clase: Clase | null | undefined): boolean {
        return this.usaConjurosDiariosParaNivelLanzador(clase);
    }

    private tieneAccesoRealConjurosDiarios(detalleNivel: ClaseNivelDetalle | null | undefined): boolean {
        const diarios = conjurosDiariosPorNivel(detalleNivel?.Conjuros_diarios);
        return Object.values(diarios).some((valor) => toNumber(valor) >= 0);
    }

    private resolverAccesoConjurosPorTipo(
        claseObjetivo: Clase,
        detalleActual: ClaseNivelDetalle,
        detallePrevio: ClaseNivelDetalle | null
    ): ConjurosAccesoNivelesInfo {
        const requiereArcano = !!claseObjetivo?.Conjuros?.Arcanos;
        const requiereDivino = !!claseObjetivo?.Conjuros?.Divinos;
        const requierePsionico = !!claseObjetivo?.Conjuros?.Psionicos;
        const usaConjurosDiarios = requiereArcano || requiereDivino;
        const errores: string[] = [];

        const diariosActual = conjurosDiariosPorNivel(detalleActual?.Conjuros_diarios);
        const diariosPrevio = conjurosDiariosPorNivel(detallePrevio?.Conjuros_diarios);
        const diariosInformados = Object.keys(diariosActual).length > 0;
        const diariosInformadosPrevio = Object.keys(diariosPrevio).length > 0;

        const nivelMaxPoderPsionico = Math.max(
            -1,
            toInt(detalleActual?.Nivel_max_poder_accesible_nivel_lanzadorPsionico)
        );
        const nivelMaxPoderPsionicoPrevio = detallePrevio
            ? Math.max(-1, toInt(detallePrevio?.Nivel_max_poder_accesible_nivel_lanzadorPsionico))
            : -1;

        if (usaConjurosDiarios && requierePsionico) {
            errores.push(`Contrato de conjuros inválido en ${claseObjetivo?.Nombre ?? 'clase desconocida'}: no se admite mezcla con conjuros diarios y psiónica.`);
            return {
                nivelesAccesibles: null,
                nivelesRecienDesbloqueados: new Set<number>(),
                nivelMaxPoderAccesiblePsionico: nivelMaxPoderPsionico,
                errores,
            };
        }

        if (usaConjurosDiarios) {
            if (!diariosInformados) {
                errores.push(`Contrato de conjuros inválido en ${claseObjetivo?.Nombre ?? 'clase desconocida'}: lanzador arcano/divino sin Conjuros_diarios.`);
            }
            if (nivelMaxPoderPsionico >= 0) {
                errores.push(
                    `Contrato de conjuros inválido en ${claseObjetivo?.Nombre ?? 'clase desconocida'}: nivel_max_poder_accesible_nivel_lanzadorPsionico no debe informarse en lanzadores arcanos/divinos ni en clases que usan Conjuros_diarios.`
                );
            }

            // Un nivel que pide una aptitud o una dote que no tiene no da espacios ni conjuros (`Niveles_con_requisito`).
            const sinRequisito = this.nivelesConjuroBloqueadosClase(claseObjetivo);
            const nivelesActuales = this.construirNivelesAccesiblesDesdeDiarios(diariosActual, sinRequisito);
            const nivelesPrevios = this.construirNivelesAccesiblesDesdeDiarios(diariosPrevio, sinRequisito);
            const nivelesRecienDesbloqueados = new Set<number>(
                Array.from(nivelesActuales).filter((nivel) => !nivelesPrevios.has(nivel))
            );
            return {
                nivelesAccesibles: nivelesActuales,
                nivelesRecienDesbloqueados,
                nivelMaxPoderAccesiblePsionico: -1,
                errores,
            };
        }

        if (requierePsionico) {
            if (nivelMaxPoderPsionico < 0)
                errores.push(`Contrato psiónico inválido en ${claseObjetivo?.Nombre ?? 'clase desconocida'}: falta nivel_max_poder_accesible_nivel_lanzadorPsionico.`);
            if (diariosInformados || diariosInformadosPrevio)
                errores.push(`Contrato psiónico inválido en ${claseObjetivo?.Nombre ?? 'clase desconocida'}: Conjuros_diarios no debe informarse en clases psiónicas.`);

            const nivelesActuales = this.construirNivelesAccesiblesHastaNivelMax(nivelMaxPoderPsionico);
            const nivelesPrevios = this.construirNivelesAccesiblesHastaNivelMax(nivelMaxPoderPsionicoPrevio);
            const nivelesRecienDesbloqueados = new Set<number>(
                Array.from(nivelesActuales).filter((nivel) => !nivelesPrevios.has(nivel))
            );
            return {
                nivelesAccesibles: nivelesActuales,
                nivelesRecienDesbloqueados,
                nivelMaxPoderAccesiblePsionico: nivelMaxPoderPsionico,
                errores,
            };
        }

        return {
            nivelesAccesibles: null,
            nivelesRecienDesbloqueados: new Set<number>(),
            nivelMaxPoderAccesiblePsionico: -1,
            errores,
        };
    }

    private obtenerConjurosElegiblesParaClase(
        claseObjetivo: Clase,
        detalleActual: ClaseNivelDetalle,
        nivelLanzadorActual: number,
        detallePrevio: ClaseNivelDetalle | null = null,
        incluirConjurosYaConocidos = false,
        incluirHomebrew = false
    ): { conjuros: Conjuro[]; nivelesPorConjuro: Record<number, number>; avisos: string[]; acceso: ConjurosAccesoNivelesInfo; } {
        const avisos: string[] = [];
        const resultado: Conjuro[] = [];
        const nivelesPorConjuro: Record<number, number> = {};
        const usados = new Set<number>();
        const acceso = this.resolverAccesoConjurosPorTipo(claseObjetivo, detalleActual, detallePrevio);
        avisos.push(...acceso.errores);
        // Una ficha oficial solo ve los oficiales, salvo que pida también los homebrew (la selección manual).
        const incluirSoloOficiales = !incluirHomebrew && this.personajeCreacion?.Oficial !== false;
        const dominiosSeleccionados = new Set(
            (this.personajeCreacion?.Dominios ?? [])
                .map((dominio) => normalizarTexto(dominio?.Nombre ?? ''))
                .filter((nombre) => nombre.length > 0)
        );
        // Las escuelas prohibidas solo son de la clase que se especializa: el mago (MJ pág. 48; E3 de la revisión del
        // máster de la 8j). Un mago/clérigo sí lanza como clérigo los conjuros de sus escuelas prohibidas.
        const escuelasProhibidas = new Set(
            (claseConEscuelasProhibidas(claseObjetivo) ? (this.personajeCreacion?.Escuelas_prohibidas ?? []) : [])
                .map((escuela) => normalizarTexto(this.extraerNombreEscuelaProhibida(escuela)))
                .filter((nombre) => nombre.length > 0)
        );
        const puntuacion = puntuacionLanzamiento(this.personajeCreacion, claseObjetivo);

        const listasRaciales = this.listasLanzamientoRacial(claseObjetivo);
        const dotesDelPersonaje = this.idsDotesDelPersonaje();
        const lanzador = this.lanzadorDeConjurosActual();
        // Los que añade una dote a la lista de la clase se lanzan con el tipo de la clase, aunque solo sean del otro.
        const deSusDotes = new Set(this.conjurosDeSusDotes(claseObjetivo).map((ref) => ref.Id));
        // El clérigo de una deidad de alineamiento libre (las de Eberron) lanza los de cualquier alineamiento; el druida, no.
        const opuestosFuera = claseObjetivo?.Conjuros?.Dependientes_alineamiento === true
            && !(claseObjetivo.Alineamiento_deidad && this.obtenerDeidadSeleccionada()?.Alineamiento_libre);
        // Los de las listas extra del lanzamiento racial se lanzan con el tipo de su clase (arcanos en el dragón, aunque en su lista sean divinos).
        const puedeAgregar = (conjuro: Conjuro, nivelConjuro: number, deListaRacial = false): boolean => {
            const id = toNumber(conjuro?.Id);
            if (id <= 0 || usados.has(id))
                return false;
            if (!deListaRacial && !deSusDotes.has(id) && !this.esConjuroCompatibleTipoLanzamiento(claseObjetivo, conjuro))
                return false;
            if (acceso.nivelesAccesibles && !acceso.nivelesAccesibles.has(nivelConjuro))
                return false;
            // Para lanzar o aprender un conjuro hace falta la característica a 10 + su nivel (MJ cap. 1).
            if (!puedeLanzarNivelConjuro(puntuacion, nivelConjuro))
                return false;
            if (incluirSoloOficiales && conjuro?.Oficial === false)
                return false;
            if (this.manualesDeLaCampana?.ofrece(conjuro) === false)
                return false;
            if (opuestosFuera && this.esConjuroOpuestoAAlineamientoActual(conjuro))
                return false;
            const escuela = normalizarTexto(conjuro?.Escuela?.Nombre ?? '');
            if (escuela.length > 0 && escuelasProhibidas.has(escuela))
                return false;
            // Un descriptor que pide una dote que no tiene ([Incarnum]: Moldear conjuros de incarnum), como la API.
            if (conjuroSinSuDote(conjuro, this.dotesPorDescriptor, dotesDelPersonaje))
                return false;
            // Ni el que no puede elegir por quién es: una lista común que veta una actitud de su alineamiento (los
            // santificados, a un maligno) o un componente que pide una raza, un tipo o un subtipo (C14 y C17), como la API.
            if (conjuroVetado(conjuro, lanzador))
                return false;
            if (!incluirConjurosYaConocidos && this.esConjuroYaConocidoPorClase(claseObjetivo?.Nombre ?? '', id))
                return false;
            return true;
        };

        this.catalogoConjuros.forEach((conjuro) => {
            const nivelPropio = this.resolverNivelConjuroParaClase(claseObjetivo, conjuro, dominiosSeleccionados);
            const nivelConjuro = nivelPropio ?? this.nivelConjuroEnListasRaciales(listasRaciales, conjuro);
            if (nivelConjuro === null)
                return;
            if (!puedeAgregar(conjuro, nivelConjuro, nivelPropio === null))
                return;
            const id = toNumber(conjuro?.Id);
            usados.add(id);
            nivelesPorConjuro[id] = nivelConjuro;
            resultado.push(conjuro);
        });

        this.listadoConjurosDe(claseObjetivo).forEach((ref) => {
            const id = toNumber(ref?.Id);
            const nivel = toNumber(ref?.Nivel);
            if (id <= 0)
                return;
            if (acceso.nivelesAccesibles && !acceso.nivelesAccesibles.has(nivel))
                return;
            let conjuro = this.obtenerConjuroCatalogoPorId(id);
            if (!conjuro) {
                conjuro = this.crearConjuroPlaceholderDesdeClase(claseObjetivo, ref, nivelLanzadorActual);
                this.conjurosSesionPlaceholderPorId[id] = conjuro;
            }
            if (!puedeAgregar(conjuro, nivel))
                return;
            usados.add(id);
            nivelesPorConjuro[id] = nivel;
            resultado.push(conjuro);
        });

        return { conjuros: resultado, nivelesPorConjuro, avisos, acceso };
    }

    /**
     * Quién elige los conjuros (`utils/conjuros-vetados.ts`): las actitudes de su alineamiento, de los datos, y su
     * identidad de los prerrequisitos (su raza, su tipo con sus plantillas y sus subtipos).
     */
    private lanzadorDeConjurosActual(): LanzadorDeConjuros {
        return lanzadorDeConjuros(this.personajeCreacion?.Alineamiento, this.identidadPrerrequisitosActual());
    }

    /**
     * Los de la lista de una clase suya que prepara de toda ella, a esos niveles, con los mismos filtros que al crearlo;
     * `null`, si no prepara de toda su lista o no está en el catálogo. Los niveles llegan de la ficha: aquí no se cuentan.
     */
    conjurosQuePreparaDeSuLista(nombreClase: string, niveles: readonly number[]): { Nombre: string; Nivel: number; }[] | null {
        const clase = this.obtenerClaseCatalogoPorNombre(nombreClase);
        if (!clase || !preparaDeTodaSuLista(clase))
            return null;
        const detalle = { Conjuros_diarios: Object.fromEntries(niveles.map((nivel) => [`Nivel_${nivel}`, 1])) } as unknown as ClaseNivelDetalle;
        const { conjuros, nivelesPorConjuro } = this.obtenerConjurosElegiblesParaClase(clase, detalle, 1, null, true);
        return conjuros.map((conjuro) => ({ Nombre: conjuro.Nombre, Nivel: nivelesPorConjuro[toInt(conjuro.Id)] }));
    }

    /** Los conjuros que sus dotes añaden a la lista de la clase, la que eligió en cada una (los iniciados). */
    private conjurosDeSusDotes(clase: Clase | null | undefined): ClaseConjuroRef[] {
        return conjurosDeListaDeSusDotes(this.dotesConSuExtra(), toInt(clase?.Id));
    }

    /** El nivel del conjuro en la lista de la clase para este personaje: con lo que le añaden sus dotes. −1 si no está. */
    nivelDelConjuroEnSuLista(conjuro: Conjuro | null | undefined, clase: { id: number; nombre: string; }): number {
        const deDotes = conjurosDeListaDeSusDotes(this.dotesConSuExtra(), clase.id).find((ref) => ref.Id === toInt(conjuro?.Id));
        return deDotes ? deDotes.Nivel : nivelDelConjuroEnLaClase(conjuro, clase);
    }

    private resolverNivelConjuroParaClase(
        claseObjetivo: Clase,
        conjuro: Conjuro,
        dominiosSeleccionados: Set<string>
    ): number | null {
        // Lo que cambian sus niveles de sustitución en la lista de la clase manda: el que entra, a su nivel; el que sale, fuera.
        const cambio = cambiosDeLaListaDeConjuros(claseObjetivo, this.sustitucionesTomadasDe(claseObjetivo)).get(toInt(conjuro?.Id));
        if (cambio !== undefined)
            return cambio ? toInt(cambio.Nivel) : null;
        // Los que añaden sus dotes a la lista de esa clase, a su nivel.
        const deDotes = this.conjurosDeSusDotes(claseObjetivo).find((ref) => ref.Id === toInt(conjuro?.Id));
        if (deDotes)
            return deDotes.Nivel;
        const nombreClaseNorm = normalizarTexto(claseObjetivo?.Nombre ?? '');
        const idClase = toNumber(claseObjetivo?.Id);
        const niveles = nivelesDeClaseDelConjuro(conjuro);
        // La lista de la clase de origen (`Conjuros.Clase_origen`: el magiingeniero toma la del mago) cuenta como suya.
        const idOrigen = toNumber(this.claseOrigenDe(claseObjetivo)?.Id);
        const nivelClase = niveles
            .find((item) => (idClase > 0 && item.id === idClase) || (nombreClaseNorm.length > 0 && item.nombre === nombreClaseNorm))
            ?? (idOrigen > 0 ? niveles.find((item) => item.id === idOrigen) : undefined);
        if (nivelClase && nivelClase.nivel >= 0)
            return nivelClase.nivel;

        // El psiónico aprende también los poderes de la disciplina que eligió (Manual de psiónica expandido); los de las
        // demás disciplinas no están en su lista.
        const disciplinaElegida = normalizarTexto(this.personajeCreacion?.Disciplina_especialista?.Nombre ?? '');
        if (claseObjetivo?.Conjuros?.Psionicos && toBoolean(claseObjetivo?.Conjuros?.puede_elegir_especialidad) && disciplinaElegida.length > 0) {
            const nivelDisciplina = (Array.isArray(conjuro?.Nivel_disciplinas) ? conjuro.Nivel_disciplinas : [])
                .find((nivel) => normalizarTexto(nivel?.Disciplina ?? '') === disciplinaElegida);
            if (nivelDisciplina && toNumber(nivelDisciplina.Nivel) >= 0)
                return toNumber(nivelDisciplina.Nivel);
        }

        // Los dominios que amplían la lista: los suyos si la clase tiene dominios (el clérigo) o, si no, los que le da una clase
        // de prestigio que la aumenta (el emisario divino de un paladín; tanda 8c, H2 de la revisión de la 8b).
        const dominiosDeLaLista = claseObjetivo?.Conjuros?.Dominio ? dominiosSeleccionados : this.dominiosQueAmplianLaListaDe(claseObjetivo);
        if (dominiosDeLaLista.size > 0) {
            const compatibles = nivelesDeDominioDelConjuro(conjuro)
                .filter((item) => item.nombre.length > 0 && dominiosDeLaLista.has(item.nombre) && item.nivel >= 0)
                .sort((a, b) => a.nivel - b.nivel);
            if (compatibles.length > 0)
                return compatibles[0].nivel;
        }

        const refListado = this.listadoConjurosDe(claseObjetivo)
            .find((ref) => toNumber(ref?.Id) === toNumber(conjuro?.Id));
        if (refListado)
            return toNumber(refListado?.Nivel);

        return null;
    }

    /**
     * Los tipos de lanzamiento («arcano», «divino») de las clases del personaje con ese conjuro en su lista, con la de su raza y
     * sus dominios; `null` si no está en ninguna. Los de un conocido sin `Clase_origen` (fichas antiguas) para «poder lanzar»
     * con tipo (H8 de la revisión de la tanda 8b) y `conjuro_conocido` con `En_su_lista`.
     */
    private tiposDeSuLista(idConjuro: number): string[] | null {
        if (idConjuro <= 0)
            return null;
        const suyas = this.susClasesConLista().filter((clase) => this.listadoConjurosDe(clase).some((ref) => toNumber(ref?.Id) === idConjuro));
        const susDominios = this.nombresDeSusDominios();
        const deSuDominio = nivelesDeDominioDelConjuro(this.obtenerConjuroCatalogoPorId(idConjuro)).some((dominio) => susDominios.has(dominio.nombre));
        return suyas.length < 1 && !deSuDominio ? null
            : [...new Set([...suyas.flatMap((clase) => tiposDeLanzamientoDeClase(clase)), ...(deSuDominio ? ['divino'] : [])])];
    }

    /** Sus clases y la de su lanzamiento racial. */
    private susClasesConLista(): Clase[] {
        const suyas = (this.personajeCreacion?.desgloseClases ?? []).map((entrada) => this.obtenerClaseDeDesglose(entrada));
        return sinRepetidos([...suyas, this.lanzamientoRacialActual()?.clase ?? null].filter((clase): clase is Clase => !!clase),
            (clase) => `${toInt(clase.Id) || normalizarTexto(clase.Nombre ?? '')}`);
    }

    /**
     * Los dominios (sus nombres normalizados) que amplían la lista de una clase sin dominios propios: los que eligió en los
     * niveles de una clase de prestigio que da dominios (`Conjuros.Dominio_cantidad`) y cuyo aumento de clase lanzadora fue a
     * esa clase (el emisario divino de un paladín: *Dominio otorgado*, SRD 3.5 épico, «expands a paladin's selection of
     * spells, but he or she does not gain the ability to cast higher-level spells»; MNE, pág. 29). Sin espacio de dominio:
     * los conjuros del dominio entran en la lista con su nivel, hasta el que ya lanza (lo filtra el acceso de la clase). Es
     * un dato de las clases, no de nombres: una de prestigio que dé dominios y aumente a otra hace lo mismo.
     */
    dominiosQueAmplianLaListaDe(claseObjetivo: Clase | null | undefined): Set<string> {
        const idObjetivo = toInt(claseObjetivo?.Id);
        const salida = new Set<string>();
        if (idObjetivo <= 0)
            return salida;
        const queLaAumentan = new Set(this.progresionLanzadorSelecciones
            .filter((seleccion) => toInt(seleccion?.idClaseObjetivo) === idObjetivo && toInt(seleccion?.idClaseAplicada) !== idObjetivo)
            .map((seleccion) => toInt(seleccion?.idClaseAplicada)));
        if (queLaAumentan.size < 1)
            return salida;
        (this.personajeCreacion?.Orden_niveles ?? [])
            .filter((nivel) => queLaAumentan.has(toInt(nivel?.idClase))
                && toInt(this.claseDelCatalogo(nivel?.idClase)?.Conjuros?.Dominio_cantidad) > 0)
            .forEach((nivel) => (nivel?.elecciones ?? [])
                .filter((eleccion) => eleccion?.tipo === 'dominio')
                .forEach((eleccion) => {
                    const nombre = normalizarTexto(this.dominioDelCatalogo(toInt(eleccion?.idElemento))?.Nombre ?? '');
                    if (nombre.length > 0)
                        salida.add(nombre);
                }));
        return salida;
    }

    private esConjuroCompatibleTipoLanzamiento(claseObjetivo: Clase, conjuro: Conjuro): boolean {
        const requiereArcano = !!claseObjetivo?.Conjuros?.Arcanos;
        const requiereDivino = !!claseObjetivo?.Conjuros?.Divinos;
        const requierePsionico = !!claseObjetivo?.Conjuros?.Psionicos;
        return (requiereArcano && !!conjuro?.Arcano)
            || (requiereDivino && !!conjuro?.Divino)
            || (requierePsionico && !!conjuro?.Psionico);
    }

    /**
     * Si el conjuro es de un alineamiento opuesto al del personaje o al de su deidad (MJ cap. 3, Clérigo: un clérigo
     * neutral de una deidad buena tampoco lanza conjuros malignos): si alguno de sus descriptores es de una actitud
     * opuesta (la `Actitud` del descriptor y las de los básicos, de los datos; nunca por su nombre).
     */
    private esConjuroOpuestoAAlineamientoActual(conjuro: Conjuro): boolean {
        const deidad = this.obtenerDeidadSeleccionada();
        const opuestas = new Set([getVectorDesdeNombreBasico(`${this.personajeCreacion?.Alineamiento ?? ''}`), vectorAlineamientoDeidad(deidad)]
            .flatMap((vector) => actitudesOpuestas(vector)));
        if (opuestas.size < 1)
            return false;
        return toArray<any>(conjuro?.Descriptores)
            .some((descriptor) => opuestas.has(this.actitudPorDescriptor.get(toInt(descriptor?.Id ?? descriptor?.id)) ?? 0));
    }

    /** Las escuelas en que se puede especializar un mago: las que lo dicen sus datos (Universal no; MJ cap. 3). */
    private obtenerCatalogoEscuelasEspecializables(escuelasCatalogo: EscuelaConjuros[]): EscuelaConjuros[] {
        const usadas = new Set<number>();
        return (escuelasCatalogo ?? [])
            .filter(esEspecializable)
            .filter((escuela) => {
                const id = toNumber(escuela?.Id);
                if (usadas.has(id))
                    return false;
                usadas.add(id);
                return true;
            })
            .sort(porNombre);
    }

    private obtenerCatalogoDisciplinasEspecializables(disciplinasCatalogo: DisciplinaConjuros[]): DisciplinaConjuros[] {
        const usadas = new Set<number>();
        return (disciplinasCatalogo ?? [])
            .filter(esEspecializable)
            .filter((disciplina) => {
                const id = toNumber(disciplina?.Id);
                if (usadas.has(id))
                    return false;
                usadas.add(id);
                return true;
            })
            .sort(porNombre);
    }

    private extraerNombreEscuelaProhibida(value: string | { Nombre?: string; } | null | undefined): string {
        if (typeof value === 'string')
            return value;
        if (value && typeof value === 'object')
            return `${(value as { Nombre?: string; })?.Nombre ?? ''}`;
        return '';
    }

    private resolverTipoLanzamientoClase(clase: Clase): TipoLanzamientoConjuros {
        const tipos: TipoLanzamientoConjuros[] = [];
        if (clase?.Conjuros?.Arcanos)
            tipos.push('arcano');
        if (clase?.Conjuros?.Divinos)
            tipos.push('divino');
        if (clase?.Conjuros?.Psionicos)
            tipos.push('psionico');
        if (tipos.length < 1)
            return 'arcano';
        if (tipos.length === 1)
            return tipos[0];
        return 'mixto';
    }

    /** Si el aumento de lanzador `seleccion` del nivel `nivelAplicado` de `claseAplicada` sube la fila de la tabla. */
    private aumentoLanzadorSubeTabla(claseAplicada: Clase, nivelAplicado: number, seleccion: ClaseAumentoLanzadorSeleccion): boolean {
        return aumentoSubeTabla(this.catalogoClases, {
            idClaseAplicada: toInt(claseAplicada?.Id),
            nivelClaseAplicado: toInt(nivelAplicado),
            indiceAumento: toInt(seleccion?.indice),
        });
    }

    private getNivelLanzadorEfectivoClase(nombreClase: string): number {
        const nivelBase = this.obtenerNivelLanzadorBaseClase(nombreClase);
        const bonus = this.obtenerBonusNivelLanzadorClase(nombreClase);
        return Math.max(0, nivelBase + bonus);
    }

    private obtenerBonusNivelLanzadorClase(nombreClase: string): number {
        const key = normalizarTexto(nombreClase);
        if (key.length < 1)
            return 0;
        return Math.max(0, toNumber(this.bonusNivelLanzadorPorClase[key]));
    }

    /** Suma `delta` al nivel de lanzador de más de la clase; con uno negativo (el aumento que se pierde), resta, sin bajar de 0. */
    private incrementarBonusNivelLanzadorClase(nombreClase: string, delta: number): void {
        const key = normalizarTexto(nombreClase);
        if (key.length < 1)
            return;
        const actual = this.obtenerBonusNivelLanzadorClase(nombreClase);
        this.bonusNivelLanzadorPorClase[key] = Math.max(0, actual + toInt(delta));
    }

    private registrarSeleccionProgresionLanzador(
        claseAplicada: Clase,
        nivelAplicado: number,
        seleccion: ClaseAumentoLanzadorSeleccion,
        claseObjetivo: Clase
    ): void {
        const entrada: PersonajeProgresionLanzadorSeleccionDto = {
            idClaseAplicada: toInt(claseAplicada?.Id),
            nivelClaseAplicado: toInt(nivelAplicado),
            indiceAumento: toInt(seleccion?.indice),
            idClaseObjetivo: toInt(claseObjetivo?.Id),
        };
        if (
            entrada.idClaseAplicada <= 0
            || entrada.nivelClaseAplicado <= 0
            || entrada.indiceAumento <= 0
            || entrada.idClaseObjetivo <= 0
        ) {
            return;
        }

        const existente = this.progresionLanzadorSelecciones.findIndex((item) =>
            esLaSeleccionDelAumento(item, entrada.idClaseAplicada, entrada.nivelClaseAplicado, entrada.indiceAumento));
        if (existente >= 0) {
            this.progresionLanzadorSelecciones[existente] = entrada;
            return;
        }
        this.progresionLanzadorSelecciones.push(entrada);
    }

    private getEntradaConjurosActiva(): ConjurosSesionStateEntrada | null {
        if (!this.estadoFlujo.conjuros.activa)
            return null;
        const preferida = this.estadoFlujo.conjuros.entradas.findIndex((entrada) => {
            if (!entrada.seleccionManual || entrada.sinElegibles)
                return false;
            if (toNumber(entrada.cupoPendiente?.total) > 0)
                return true;
            const pendientePorNivel = Object.values(entrada.cupoPendiente?.porNivel ?? {})
                .reduce((acc, value) => acc + Math.max(0, toNumber(value)), 0);
            return pendientePorNivel > 0;
        });
        if (preferida >= 0) {
            this.estadoFlujo.conjuros.indiceEntradaActual = preferida;
            return this.estadoFlujo.conjuros.entradas[preferida];
        }
        const indice = Math.max(0, toInt(this.estadoFlujo.conjuros.indiceEntradaActual));
        return this.estadoFlujo.conjuros.entradas[indice] ?? this.estadoFlujo.conjuros.entradas[0] ?? null;
    }

    /**
     * Los que puede elegir en esa entrada: los de `elegiblesIds` y, con `incluirHomebrew` o con la ficha ya homebrew, los
     * homebrew que una ficha oficial no ve sin pedirlos (`elegiblesHomebrewIds`).
     */
    private obtenerConjurosElegiblesParaEntrada(entrada: ConjurosSesionStateEntrada, incluirHomebrew = false): Conjuro[] {
        return idsElegiblesDeEntrada(entrada, incluirHomebrew || this.personajeCreacion?.Oficial === false)
            .map((id) => this.obtenerConjuroCatalogoPorId(id))
            .filter((conjuro): conjuro is Conjuro => !!conjuro);
    }

    /**
     * Los homebrew que una ficha oficial podría elegir en esta entrada si los pide (con su nivel): los mismos de la lista
     * de la clase sin quitar los no oficiales. Con la ficha ya homebrew ya están entre los elegibles.
     */
    private conjurosHomebrewElegibles(
        claseObjetivo: Clase,
        detalleActual: ClaseNivelDetalle,
        nivelLanzadorActual: number,
        detallePrevio: ClaseNivelDetalle | null,
        oficiales: Conjuro[],
    ): { ids: number[]; nivelesPorConjuro: Record<number, number>; } {
        if (this.personajeCreacion?.Oficial === false)
            return { ids: [], nivelesPorConjuro: {} };
        const yaElegibles = new Set(oficiales.map((conjuro) => toNumber(conjuro?.Id)));
        const todos = this.obtenerConjurosElegiblesParaClase(claseObjetivo, detalleActual, nivelLanzadorActual, detallePrevio, false, true);
        const ids = todos.conjuros
            .filter((conjuro) => conjuro?.Oficial === false && !yaElegibles.has(toNumber(conjuro?.Id)))
            .map((conjuro) => toNumber(conjuro?.Id))
            .filter((id) => id > 0);
        return { ids, nivelesPorConjuro: Object.fromEntries(ids.map((id) => [id, toNumber(todos.nivelesPorConjuro[id])])) };
    }

    private resolverNivelConjuroEntrada(entrada: ConjurosSesionStateEntrada, conjuro: Conjuro): number {
        const nivel = toNumber(entrada?.nivelesPorConjuro?.[toNumber(conjuro?.Id)]);
        return Math.max(0, nivel);
    }

    private obtenerConjuroCatalogoPorId(idConjuro: number): Conjuro | null {
        const id = toInt(idConjuro);
        if (id <= 0)
            return null;
        if (this.conjurosSesionPlaceholderPorId[id])
            return this.conjurosSesionPlaceholderPorId[id];
        return this.catalogoConjuros.find((conjuro) => toNumber(conjuro?.Id) === id)
            ?? this.personajeCreacion.Conjuros.find((conjuro) => toNumber(conjuro?.Id) === id)
            ?? null;
    }

    private agregarConjuroSesionAPersonaje(entrada: ConjurosSesionStateEntrada, conjuroBase: Conjuro): void {
        const id = toNumber(conjuroBase?.Id);
        const nombreClase = `${entrada?.claseObjetivo?.nombre ?? ''}`.trim();
        if (id <= 0 || nombreClase.length < 1)
            return;
        if (this.esConjuroYaConocidoPorClase(nombreClase, id))
            return;

        const nivelClase = toNumber(entrada?.nivelesPorConjuro?.[id]);
        const conjuro: Conjuro = JSON.parse(JSON.stringify(conjuroBase));
        const conjuroRaw = conjuro as Record<string, any>;
        conjuroRaw['Origen'] = `${entrada?.origen ?? ''}`.trim();
        conjuroRaw['Clase_origen'] = nombreClase;
        conjuroRaw['Origen_clase'] = nombreClase;
        if (toInt(entrada?.idDote) > 0)
            conjuroRaw['Id_dote'] = toInt(entrada.idDote);
        else
            delete conjuroRaw['Id_dote'];

        const idClase = toNumber(entrada?.claseObjetivo?.id);
        const nivelesClase = Array.isArray(conjuro.Nivel_clase)
            ? [...conjuro.Nivel_clase]
            : (conjuro.Nivel_clase && typeof conjuro.Nivel_clase === 'object' ? Object.values(conjuro.Nivel_clase as any) : []);
        const yaTieneNivelClase = nivelesClase.some((nivel) =>
            toNumber((nivel as Record<string, any>)?.['Id_clase']) === idClase
            || normalizarTexto((nivel as Record<string, any>)?.['Clase'] ?? '') === normalizarTexto(nombreClase)
        );
        if (!yaTieneNivelClase && idClase > 0) {
            nivelesClase.push({
                Id_clase: idClase,
                Clase: nombreClase,
                Nivel: Math.max(0, nivelClase),
                Espontaneo: false,
            } as any);
            conjuro.Nivel_clase = nivelesClase as any;
        }

        this.personajeCreacion.Conjuros.push(conjuro);
        this.apuntarEnNivel(entrada?.nivel, {
            tipo: 'conjuro',
            idElemento: id,
            ...(idClase > 0 ? { idExtra: idClase } : {}),
            ...(`${entrada?.origen ?? ''}`.trim() ? { origen: `${entrada.origen}`.trim() } : {}),
        });
    }


    private esConjuroYaConocidoPorClase(nombreClase: string, idConjuro: number): boolean {
        const id = toInt(idConjuro);
        if (id <= 0)
            return false;

        const claseNorm = normalizarTexto(nombreClase);
        return (this.personajeCreacion.Conjuros ?? [])
            .some((conjuro) => toNumber(conjuro?.Id) === id && esConjuroDeLaClase(conjuro, claseNorm));
    }

    /** La lista de conjuros de la clase (`listadoConjurosClase`) con lo que cambian sus niveles de sustitución. */
    private listadoConjurosDe(clase: Clase | null | undefined): ClaseConjuroRef[] {
        const deDotes = this.conjurosDeSusDotes(clase);
        const suyos = listadoConjurosClase(clase, this.aptitudesDelPersonaje(), this.claseOrigenDe(clase ?? null));
        return listadoConSustituciones(clase, [...deDotes, ...suyos.filter((ref) => !deDotes.some((d) => d.Id === toInt(ref?.Id)))],
            this.sustitucionesTomadasDe(clase), Number.MAX_SAFE_INTEGER);
    }

    private crearConjuroPlaceholderDesdeClase(clase: Clase, ref: ClaseConjuroRef, nivelClase: number): Conjuro {
        const nombreClase = `${clase?.Nombre ?? ''}`.trim();
        const nombre = `${ref?.Nombre ?? ''}`.trim();
        const nivelConjuro = Math.max(0, toInt(ref?.Nivel));
        const base: Conjuro = {
            Id: toInt(ref?.Id),
            Nombre: nombre.length > 0 ? nombre : `Conjuro ${toNumber(ref?.Id)}`,
            Descripcion: '',
            Tiempo_lanzamiento: '',
            Alcance: '',
            Escuela: {
                Id: 0,
                Nombre: '',
                Nombre_especial: '',
                Prohibible: false,
            },
            Disciplina: {
                Id: 0,
                Nombre: '',
                Nombre_especial: '',
                Subdisciplinas: [],
            },
            Manual: `${clase?.Manual?.Nombre ?? ''}`.trim(),
            Objetivo: '',
            Efecto: '',
            Area: '',
            Arcano: !!clase?.Conjuros?.Arcanos,
            Divino: !!clase?.Conjuros?.Divinos,
            Psionico: !!clase?.Conjuros?.Psionicos,
            Duracion: '',
            Tipo_salvacion: '',
            Resistencia_conjuros: false,
            Resistencia_poderes: false,
            Descripcion_componentes: '',
            Permanente: false,
            Puntos_poder: 0,
            Descripcion_aumentos: '',
            Descriptores: [],
            Nivel_clase: [{
                Id_clase: toNumber(clase?.Id),
                Clase: nombreClase,
                Nivel: nivelConjuro,
                Espontaneo: !!ref?.Espontaneo,
            }],
            Nivel_dominio: [],
            Nivel_disciplinas: [],
            Componentes: [],
            Oficial: clase?.Oficial !== false,
        };

        const conjuroConOrigen = base as Record<string, any>;
        conjuroConOrigen['Origen'] = origenDeNivelDeClase(nombreClase, nivelClase);
        conjuroConOrigen['Clase_origen'] = nombreClase;
        conjuroConOrigen['Origen_clase'] = nombreClase;
        return base;
    }

    private resolverIdIdiomaPorNombre(nombreIdioma: string): number | null {
        const nombreNorm = normalizarTexto(nombreIdioma);
        if (nombreNorm.length < 1)
            return null;
        const idioma = (this.estadoFlujo.ventajas.catalogoIdiomas ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const id = toNumber(idioma?.Id);
        return id > 0 ? id : null;
    }

    /** El id de un dominio del catálogo por su nombre (los dominios de una ficha de la creación no lo llevan), o `null`. */
    private resolverIdDominioPorNombre(nombreDominio: string): number | null {
        const nombreNorm = normalizarTexto(nombreDominio);
        if (nombreNorm.length < 1)
            return null;
        const dominio = (this.catalogoDominios ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const id = toNumber(dominio?.Id);
        return id > 0 ? id : null;
    }

    private resolverIdRegionPorNombre(nombreRegion: string): number | null {
        const nombreNorm = normalizarTexto(nombreRegion);
        if (nombreNorm.length < 1)
            return null;
        const region = (this.catalogoRegiones ?? [])
            .find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNorm);
        const id = toNumber(region?.Id);
        return id > 0 ? id : null;
    }

    private resolverNombreRegionPorId(idRegion: number): string {
        const id = toNumber(idRegion);
        if (id <= 0)
            return '';
        const region = (this.catalogoRegiones ?? [])
            .find((item) => toNumber(item?.Id) === id);
        return `${region?.Nombre ?? ''}`.trim();
    }

    private calcularAtaqueBaseDesdeClases(): number {
        return (this.personajeCreacion?.desgloseClases ?? []).reduce((acumulado, claseDesglose) => {
            const nombre = `${claseDesglose?.Nombre ?? ''}`.trim();
            if (nombre.length < 1)
                return acumulado;
            const nivel = toNumber(claseDesglose?.Nivel);
            if (nivel <= 0)
                return acumulado;

            const claseCatalogo = this.obtenerClaseDeDesglose(claseDesglose);
            if (!claseCatalogo)
                return acumulado;

            // Sus niveles épicos no dan ataque base (Guía del DM, pág. 206): cuenta la fila de su último nivel que no lo es.
            const nivelBase = nivel - this.nivelesEpicosDeClase(toInt(claseCatalogo.Id));
            if (nivelBase <= 0)
                return acumulado;
            const detalleNivel = this.obtenerDetalleNivelClase(claseCatalogo, nivelBase);
            if (!detalleNivel)
                return acumulado;

            return acumulado + (primerEntero(detalleNivel?.Ataque_base) ?? 0);
        }, 0);
    }

    /**
     * El NEP y la experiencia mínima de ese NEP (Guía del DM, cap. 6; Manual de monstruos): los dos con el mismo NEP que
     * la ficha guardada, que cuenta los DG raciales, los de plantilla y los ajustes de nivel (`utils/nivel-personaje.ts`).
     */
    private recalcularNepExperienciaOro(plantillasSeleccionadas?: Plantilla[]): void {
        const nep = nivelEfectivoPersonaje(this.getPartesNivelPersonaje(plantillasSeleccionadas));
        this.personajeCreacion.NEP = nep;
        this.personajeCreacion.Epico = this.epicoActual(nep);
        this.personajeCreacion.Experiencia = experienciaParaNivel(nep);
        this.personajeCreacion.Penalizacion_experiencia = this.penalizacionExperiencia();
        this.ponerAlDiaLaLineaDeSangre();
    }

    /**
     * La penalización de PX por multiclase (`services/utils/penalizacion-experiencia.ts`, Manual del jugador, cap. 3): con
     * las clases del personaje y, si se pasa `claseNueva`, con un nivel más de esa clase (lo que pasaría al cogerlo). La
     * clases predilectas son las de los datos de su raza (`Id_clase_predilecta`, su comodín «cualquiera» y
     * `Clases_predilectas_extra`, `clasePredilectaDeRaza`); las de prestigio,
     * por su dato `Prestigio`, y como ellas las que no penalizan la multiclase (`Sin_penalizacion_multiclase`: las clases
     * de monstruo de *Libris Mortis*, pág. 35).
     */
    penalizacionExperiencia(claseNueva?: Clase | null): PenalizacionExperiencia {
        const clases: ClaseParaPenalizacion[] = this.clasesDelDesglose()
            .map(({ id, nombre, nivel, clase }) => ({ id, nombre, nivel, prestigio: noPenalizaMulticlase(clase) }));
        if (claseNueva) {
            const id = toInt(claseNueva.Id);
            const nombre = normalizarTexto(claseNueva.Nombre);
            const existente = clases.find((clase) => (id > 0 && clase.id === id) || normalizarTexto(clase.nombre) === nombre);
            if (existente)
                existente.nivel += 1;
            else
                clases.push({
                    id,
                    nombre: `${claseNueva.Nombre ?? ''}`.trim(),
                    nivel: 1,
                    prestigio: noPenalizaMulticlase(claseNueva),
                });
        }
        // Y la de su línea de sangre, si le falta un nivel (con el NEP y las clases que tendría).
        const deLaLinea = estadoDeLaLinea([this.lineaDeSangreActual()], claseNueva ? this.nepConUnNivelMas() : this.nepDeLaProgresion(),
            this.nivelesPorClase(claseNueva ? { id: toInt(claseNueva.Id), niveles: 1 } : null));
        return conLaPenalizacionDeLaLinea(penalizacionExperiencia(clases, this.clasePredilectaRaza()), deLaLinea?.penalizacionPx);
    }

    /**
     * El NEP que tendría con un nivel de clase más (lo que pasaría al coger el siguiente nivel de cualquier clase), con la
     * misma regla que el NEP de ahora (`nivelEfectivoPersonaje`): con 1 DG racial o menos, el primer nivel de clase ocupa
     * su lugar y el NEP no sube. Lo usa el límite de NEP de la campaña en el paso de clases.
     */
    nepConUnNivelMas(): number {
        const partes = this.getPartesNivelPersonaje();
        const nivelesClase = partes.nivelesClase + 1;
        return nivelEfectivoPersonaje({
            ...partes,
            nivelesClase,
            dgsRaza: dgsRacialesQueCuentan(toNumber(this.razaSeleccionada?.Dgs_adicionales?.Cantidad), nivelesClase),
        });
    }

    /**
     * El menor NEP con el que puede terminar (`nepMinimo`), con una plantilla más si se pasa: lo que mira el tope de NEP de
     * la campaña antes de que tenga su primer nivel de clase.
     */
    nepMinimoAlTerminar(sinClases: boolean, plantillaNueva?: Plantilla | null): number {
        const plantillas = plantillaNueva ? [...this.estadoFlujo.plantillas.seleccionadas, plantillaNueva] : null;
        return nepMinimo({
            ...this.getPartesNivelPersonaje(plantillas),
            dgsRaza: toNumber(this.razaSeleccionada?.Dgs_adicionales?.Cantidad),
        }, sinClases);
    }

    /**
     * La clase del primer nivel del personaje (la primera que cogió: la de la edad inicial, Manual del jugador, tabla
     * 6-4), o `null` si aún no tiene niveles de clase.
     */
    clasePrimerNivel(): Clase | null {
        const primera = (this.personajeCreacion?.desgloseClases ?? [])[0];
        return primera ? this.obtenerClaseDeDesglose(primera) : null;
    }

    private clasePredilectaRaza(): ClasePredilecta | null {
        return clasePredilectaDeRaza(this.razaSeleccionada);
    }

    private recalcularDerivadasPorCaracteristicas(): void {
        this.recalcularDerivadasPorCombate();
        this.recalcularCapacidadCarga();
        this.actualizarModsHabilidadesPorCaracteristica();
    }

    private recalcularDerivadasPorCombate(): void {
        this.recalcularDefensasYPresa();
    }

    private recalcularDerivadasEconomiaYProgresion(plantillasSeleccionadas?: Plantilla[]): void {
        this.recalcularNepExperienciaOro(plantillasSeleccionadas);
    }

    /** Si una raza o una plantilla da una RD o una resistencia. Sin dato, la API da `null` (antes, «No especifica»…). */
    private esTextoReglaValido(valor: string): boolean {
        return normalizarTexto(valor).length > 0;
    }

    /** Las caras del dado de golpe del tipo de criatura, por el nombre de su dado («d8»); 0 si no lo dice. */
    private resolverDadoGolpeTipoActual(): number {
        // El suyo: el tipo que gana con una clase no cambia los DG que ya tiene.
        return carasDado((this.personajeCreacion.Identidad_propia ?? this.personajeCreacion).Tipo_criatura?.Tipo_dado);
    }

    /** Las caras del dado de golpe que fija una plantilla (`Tipo_dado.Nombre`); 0 si no fija ninguno («Elegir»). */
    private resolverDadoDesdePlantilla(plantilla: Plantilla): number {
        return carasDado(plantilla?.Tipo_dado?.Nombre);
    }

    /**
     * El dado al que pasan todos los DG por una plantilla que los actualiza (`Actualiza_dg` con su dado: el liche y el
     * vampiro, d12; Manual de monstruos, págs. 180 y 257: «todos los DG actuales y futuros»), también los de los niveles de
     * clase; `null` si ninguna. La misma regla que la API (`subida_nivel.caras_por_plantillas`).
     */
    private dadoComunDePlantillas(plantillas: Plantilla[]): number | null {
        let comun: number | null = null;
        (plantillas ?? []).forEach((plantilla) => {
            const directo = this.resolverDadoDesdePlantilla(plantilla);
            if (toBoolean(plantilla?.Actualiza_dg) && directo > 0)
                comun = directo;
        });
        return comun;
    }

    /** El conjuro del catálogo con ese id (o el del personaje); `null` si no está (la pérdida de un nivel, por su nombre). */
    conjuroDelCatalogo(idConjuro: number | null | undefined): Conjuro | null {
        return this.obtenerConjuroCatalogoPorId(toInt(idConjuro));
    }

    /** La clase del catálogo con ese id; `null` si no está (las pantallas de las sesiones la buscan por su `idClase`). */
    claseDelCatalogo(idClase: number | null | undefined): Clase | null {
        return this.catalogoClases.find((item) => toInt(item?.Id) === toInt(idClase)) ?? null;
    }

    /** Las caras del DG de un nivel de la clase con sus plantillas de ahora (`dadoComunDePlantillas`), o las de la clase. */
    carasDadoGolpeDeClase(clase: Clase | null | undefined, nivelClase?: number): number {
        const sustitucion = nivelClase !== undefined ? this.sustitucionDelNivelDeClase(clase, nivelClase) : null;
        return this.dadoComunDePlantillas(this.estadoFlujo.plantillas.seleccionadas ?? []) ?? carasDado(dadoDelNivel(clase, sustitucion));
    }

    /** Las caras del dado de los DG raciales de ahora (el de su tipo, movido por sus plantillas: `Dados_golpe`). */
    carasDadoGolpeRacial(): number {
        return toInt(this.personajeCreacion?.Dados_golpe);
    }

    /** Sube o baja el dado por la escalera de los tipos de dado del catálogo (`setCatalogoTiposDado`). */
    private aplicarPasoDado(actual: number, pasos: number): number {
        return dadoTrasPasos(actual, pasos, this.escaleraDados);
    }

    /**
     * La carga del borrador (`services/utils/capacidad-carga.ts`, Manual del jugador tabla 9-1): la fila de su Fuerza por
     * el multiplicador de su tamaño, de bípedo o de cuadrúpedo según la raza, como la ficha de la API.
     */
    private recalcularCapacidadCarga(): void {
        this.recalcularTamanoEfectivo();
        const tamano = this.resolverTamanoActual();
        const multiplicador = this.razaDelCuerpo?.Cuadrupedo
            ? tamano?.Multiplicador_carga_cuadrupedo
            : tamano?.Multiplicador_carga;
        this.personajeCreacion.Capacidad_carga = capacidadCarga(toInt(this.personajeCreacion?.Fuerza), this.tablaCarga, multiplicador);
    }

    /**
     * El tamaño del personaje para la carga y los prerrequisitos: el efectivo (`calcularTamanoEfectivo`, el de su raza
     * movido por sus plantillas y sus aptitudes), el mismo que el de la CA, la presa y Esconderse. Sin él, el de su raza.
     */
    private resolverTamanoActual(): Tamano | null {
        const efectivo = this.calcularTamanoEfectivo();
        if (efectivo)
            return efectivo.tamano;
        const tamano = razaDelCuerpo(this.personajeCreacion)?.Tamano;
        return toInt(tamano?.Id) > 0 ? (tamano as Tamano) : null;
    }

    private obtenerMinimoCaracteristicaPorPlantillas(key: CaracteristicaKey): number {
        return this.estadoFlujo.plantillas.seleccionadas.reduce((maximo, plantilla) => {
            const valor = toNumber((plantilla?.Minimos_caracteristicas as Record<string, any>)?.[key]);
            if (valor <= 0)
                return maximo;
            return Math.max(maximo, valor);
        }, 0);
    }

    /**
     * El tamaño que cuenta (`tamano-efectivo.ts`, la misma regla que la ficha de la API): el de la raza movido por las
     * plantillas (`Modificacion_tamano`) y las aptitudes (`Tamano_pasos`) del personaje que lo cambian, con el espacio y
     * el alcance que se guardan.
     */
    private recalcularTamanoEfectivo(): void {
        const efectivo = this.calcularTamanoEfectivo();
        this.personajeCreacion.Tamano_efectivo = efectivo?.ficha ?? null;
        this.personajeCreacion.Espacio = efectivo?.ficha.espacio ?? null;
        this.personajeCreacion.Alcance = efectivo?.ficha.alcance ?? null;
    }

    private calcularTamanoEfectivo(): TamanoEfectivo | null {
        const raza = this.razaDelCuerpo;
        const tamanoRaza = razaDelCuerpo(this.personajeCreacion)?.Tamano;
        // Lo que trae la raza manda; el catálogo añade lo que no trae (espacio, alcance, carga).
        const delCatalogo = this.catalogoTamanos.find((tamano) => toInt(tamano?.Id) === toInt(tamanoRaza?.Id));
        const base = tamanoRaza ? ({ ...(delCatalogo ?? {}), ...tamanoRaza } as Tamano) : (delCatalogo ?? null);
        return tamanoEfectivo(base, this.catalogoTamanos, this.origenesTamano(), raza?.Espacio, raza?.Alcance, this.plantillasTamano(),
            raza?.Cuadrupedo === true);
    }

    /**
     * Las plantillas del personaje que cambian el tamaño (`Modificacion_tamano.Id_paso_modificacion`, en categorías). El
     * `Tamano` fijo de un licántropo es el de su forma animal, no el suyo: no cuenta.
     */
    private plantillasTamano(): OrigenTamano[] {
        return (this.estadoFlujo.plantillas.seleccionadas ?? [])
            .map((plantilla): OrigenTamano => ({
                origen: `${plantilla?.Nombre ?? ''}`.trim(),
                pasos: toInt(plantilla?.Modificacion_tamano?.Id_paso_modificacion),
                tipo: 'plantilla',
            }))
            .filter((origen) => origen.pasos !== 0);
    }

    /** Las aptitudes del personaje que cambian el tamaño, con las categorías que suma cada una (las de las tablas de clase). */
    private origenesTamano(): OrigenTamano[] {
        const vistos = new Set<number>();
        return this.especialesDeClaseDelPersonaje()
            .filter((especialNivel) => {
                const id = toNumber((especialNivel?.Especial as Record<string, any>)?.['Id']);
                if (vistos.has(id))
                    return false;
                vistos.add(id);
                return true;
            })
            .map((especialNivel) => ({
                origen: `${(especialNivel?.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim(),
                pasos: pasosTamanoEspecialNivel(especialNivel),
            }))
            .filter((origen) => origen.pasos !== 0);
    }

    /**
     * El especial de las tablas de clase de cada aptitud que tiene el personaje (`Claseas`), con sus `Modificadores`: el
     * mismo especial en cualquier clase y nivel trae los mismos datos, así que vale el primero.
     */
    private especialesDeClaseDelPersonaje(): ClaseEspecialNivel[] {
        const porId = this.especialesNivelPorId();
        return this.aptitudesDelPersonaje()
            .map((aptitud) => porId.get(aptitud.id))
            .filter((especialNivel): especialNivel is ClaseEspecialNivel => !!especialNivel);
    }

    /** El primer especial de las tablas de clase de cada id de aptitud (el mismo especial trae los mismos datos). */
    private especialesNivelPorId(): Map<number, ClaseEspecialNivel> {
        const porId = new Map<number, ClaseEspecialNivel>();
        // Primero las de sus niveles de sustitución, con su valor por los niveles del juego (`Por_nivel_del_juego`).
        [...this.especialesDeSusNivelesDeSustitucion(), ...this.especialesNivelDeLasTablasDeClases()].forEach((especialNivel) => {
            const id = toNumber((especialNivel?.Especial as Record<string, any>)?.['Id']);
            if (id > 0 && !porId.has(id))
                porId.set(id, especialNivel);
        });
        return porId;
    }

    /**
     * Lo que las aptitudes del personaje suman a su armadura natural (`armaduraNaturalEspecialNivel`). Los datos solo traen
     * mejoras («+2 a su armadura natural» de Cuerpo férreo, diamantino y perfecto del guardaespaldas; «un bonificador +1 a
     * la armadura natural» del discípulo del ojo), que se apilan con la de la raza y las plantillas y entre aptitudes
     * distintas (+6 en total el guardaespaldas 18.º). Una aptitud cuenta una vez aunque la den dos clases (Cuerpo férreo
     * del guardaespaldas y del discípulo de Dispater) y, si la cifra la da su extra, cuenta la más alta que tiene: es el
     * total a ese nivel («se incrementa al nivel 4 a +2»), no se suman.
     */
    private armaduraNaturalDeAptitudes(): number {
        return this.porAptitudLaMayor(armaduraNaturalEspecialNivel).reduce((total, { valor }) => total + Math.max(0, valor), 0);
    }

    /**
     * La armadura natural de la tabla de sus clases (las de monstruo, *Libris Mortis*, pág. 35): la de la fila del nivel que
     * tiene de cada una, que es el total a ese nivel (no la suma de las filas), y se apila con la de la raza, las plantillas
     * y las aptitudes (`armaduraNaturalDeClase`, `clase-niveles.ts`).
     */
    private armaduraNaturalDeClases(): number {
        return (this.personajeCreacion?.desgloseClases ?? [])
            .reduce((total, entrada) => total + armaduraNaturalDeClase(this.obtenerClaseDeDesglose(entrada), toInt(entrada?.Nivel)), 0);
    }

    /**
     * Los ajustes de característica de los rasgos raciales que tiene (`Caracteristicas` de cada rasgo: el aspecto infernal
     * elegido del nacido del Infierno), con el nombre del rasgo como origen. Van con los demás `caracteristicasVarios`, que
     * se rehacen en cada recálculo: cuentan una vez y, si se deja de elegir el rasgo (otra raza u otro aspecto), se van.
     */
    private aplicarCaracteristicasRaciales(raciales: RacialDetalle[], caracteristicasVarios: Personaje['CaracteristicasVarios']): void {
        ajustesCaracteristicaDeRaciales(raciales)
            .forEach(({ clave, valor, origen }) => (caracteristicasVarios[clave] ?? []).push({ valor, origen }));
    }

    /**
     * El envejecimiento del Manual del jugador (tabla 6-5, pág. 109; `services/utils/edad-personaje.ts`): según la edad
     * elegida y las edades de la raza, sus pasos van a las características con el origen «Envejecimiento: Viejo», sin
     * bajar ninguna de 1. Va el último, sobre lo que ya suman la raza, las plantillas, las dotes y las ventajas, y solo con
     * las características ya generadas (antes no hay puntuaciones que envejecer).
     */
    private aplicarEnvejecimiento(caracteristicasVarios: Personaje['CaracteristicasVarios']): void {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        const etapa = etapaEdad(this.personajeCreacion?.Edad, this.razaDelCuerpo);
        if (!this.estadoFlujo.caracteristicasGeneradas || !base || !etapa)
            return;
        const valores: Partial<Record<CaracteristicaKey, number>> = {};
        CARACTERISTICAS.forEach((key) => {
            valores[key] = this.puntuacionSinMinimo(key, base, caracteristicasVarios);
        });
        const origen = `Envejecimiento: ${etapa.nombre}`;
        ajustesEnvejecimiento(etapa, valores, (clave) => this.esCaracteristicaPerdida(clave))
            .forEach(({ clave, valor }) => (caracteristicasVarios[clave] ?? []).push({ valor, origen }));
    }

    /**
     * Las columnas de características de las aptitudes del personaje (`Modificadores.Fuerza`…: Fue +2 y Des −2 de un
     * cambio de tamaño como *agrandar persona*) van a sus características, como las de las dotes y las plantillas
     * (guía `docs/publica/CLASES_PROPIAS_FRONT.md`).
     */
    private aplicarCaracteristicasEspecialesDelPersonaje(caracteristicasVarios: Personaje['CaracteristicasVarios']): void {
        this.especialesDeClaseDelPersonaje().forEach((especialNivel) => {
            const origen = `Especial: ${`${(especialNivel?.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim()}`;
            const modificadores = modificadoresCaracteristicaEspecialNivel(especialNivel);
            CARACTERISTICAS.forEach((key) => {
                const valor = toInt(modificadores[key]);
                if (valor !== 0)
                    (caracteristicasVarios[key] ?? []).push({ valor, origen });
            });
        });
    }

    /**
     * Las habilidades que mejoran las aptitudes del personaje (`Habilidades` del especial: el «Bonificador de habilidad
     * (Engendro vampírico)», +2 a siete habilidades a 4.º nivel, que con el +2 de su raza hacen +4), a sus rangos varios
     * con el nombre de la aptitud como origen. Una aptitud cuenta una vez aunque el personaje la tenga con varios extras
     * o de dos clases (el mismo especial trae los mismos datos); como se rehacen en cada recálculo, no se apilan.
     */
    private aplicarHabilidadesEspecialesDelPersonaje(bonosHabilidades: Record<ClaveHabilidad, HabilidadBonoVario[]>): void {
        const vistos = new Set<number>();
        this.especialesDeClaseDelPersonaje().forEach((especialNivel) => {
            const especial = (especialNivel?.Especial as Record<string, any>) ?? {};
            const id = toNumber(especial?.['Id']);
            if (vistos.has(id))
                return;
            vistos.add(id);
            const origen = `${especial?.['Nombre'] ?? ''}`.trim();
            habilidadesEspecialNivel(especialNivel).forEach((ref) => {
                // Del catálogo (`especiales_habilidades` no admite personalizadas), en su hueco si nombra la especialidad.
                const { habilidad, sinHueco } = this.habilidadQueNombra(ref, false, true);
                if (habilidad && toNumber(habilidad.Id) > 0)
                    this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), ref.Rangos, origen, undefined, sinHueco);
            });
        });
        // Lo que suma cada extra elegido de la aptitud (`Habilidades_por_extra`: Entrenamiento de especialista, +3 a las de
        // la categoría; tanda 8g), por las veces que la eligió con ese extra.
        const porId = this.especialesNivelPorId();
        const vistas = new Set<string>();
        this.aptitudesDelPersonaje().forEach((aptitud) => {
            const especial = (porId.get(aptitud.id)?.Especial as Record<string, any>) ?? null;
            const clave = `${aptitud.id}:${aptitud.idExtra}`;
            if (!especial || vistas.has(clave))
                return;
            vistas.add(clave);
            const origen = `${especial?.['Nombre'] ?? ''}`.trim();
            habilidadesPorExtraDeLaAptitud(especial, toInt(aptitud.idExtra), this.vecesElegidaEnSusNiveles(aptitud.id, toInt(aptitud.idExtra))).forEach((ref) => {
                const { habilidad, sinHueco } = this.habilidadQueNombra(ref, false, true);
                if (habilidad && toNumber(habilidad.Id) > 0)
                    this.agregarBonoHabilidad(bonosHabilidades, claveHabilidad(habilidad), ref.Rangos, origen, undefined, sinHueco);
            });
        });
    }

    /**
     * Cuántas veces eligió la aptitud con ese extra en sus niveles (`Orden_niveles`: la misma categoría de Entrenamiento de
     * especialista en dos niveles; tanda 8g); 1 si sus niveles no lo apuntan (una ficha de antes), porque la tiene.
     */
    private vecesElegidaEnSusNiveles(idEspecial: number, idExtra: number): number {
        const veces = (this.personajeCreacion?.Orden_niveles ?? [])
            .flatMap((nivel) => nivel?.elecciones ?? [])
            .filter((eleccion) => esLaEleccion(eleccion, 'especial', idEspecial, idExtra))
            .length;
        return Math.max(1, veces);
    }

    /**
     * Los totales de los especiales que se suman entre clases (el ataque furtivo del pícaro y del asesino, con Ataque
     * furtivo mejorado; `totales-ficha.ts`), como `gradosSumados` de la ficha de la API: de sus clases a su nivel, de las
     * aptitudes que tiene y de sus dotes que cuentan (ni suspendidas ni sin sus prerrequisitos); el de los enemigos
     * predilectos, cuántos distintos tiene elegidos.
     */
    gradosSumadosDelPersonaje(): GradoSumadoPersonaje[] {
        const aptitudes = new Set(this.aptitudesDelPersonaje().map((aptitud) => aptitud.id));
        return calcularGradosSumados(
            (this.personajeCreacion?.desgloseClases ?? [])
                .map((entrada) => {
                    const clase = this.obtenerClaseDeDesglose(entrada);
                    return { clase, nivel: toInt(entrada?.Nivel), tomados: this.sustitucionesTomadasDe(clase) };
                }),
            (idEspecial) => aptitudes.has(idEspecial),
            (this.personajeCreacion?.DotesContextuales ?? []).map((item) => ({
                nombre: `${item?.Dote?.Nombre ?? ''}`.trim(),
                gradosEspecial: item?.Dote?.Grados_especial ?? this.doteDelCatalogo(toInt(item?.Dote?.Id))?.Grados_especial,
                cuenta: doteQueSeUsa(item),
            })),
            [...(this.personajeCreacion?.desgloseClases ?? []).map((entrada) => this.obtenerClaseDeDesglose(entrada)), ...(this.catalogoClases ?? [])],
            new Set(this.getEnemigosPredilectos().filter((enemigo) => enemigo.id > 0 && enemigo.veces > 0).map((enemigo) => enemigo.id)).size,
            this.exClasesParaPrerrequisitos(),
        );
    }

    /**
     * Lo que gana la clase en `nivel` según los niveles de otra clase ex del personaje (`Segun_ex_clase`: el guardia negro
     * que fue paladín; tanda 8e), como aptitudes de su tabla: por aptitud, la fila de más niveles de la ex clase.
     */
    private especialesSegunExClaseDelNivel(clase: Clase, nivel: number): ClaseEspecialNivel[] {
        return otorgadasSegunExClaseEnNivel(clase, nivel, this.exClasesParaPrerrequisitos()).map((fila) => ({
            Especial: { Id: toInt(fila.Especial?.Id), Nombre: `${fila.Especial?.Nombre ?? ''}`.trim() },
            Nivel: nivel,
            Id_extra: toInt(fila.Extra?.Id) > 0 ? toInt(fila.Extra.Id) : null,
            Extra: `${fila.Extra?.Nombre ?? ''}`.trim(),
            Opcional: 0,
            Id_interno: 0,
            Id_especial_requerido: -1,
            Id_dote_requerida: -1,
        }));
    }

    /**
     * Las reducciones del daño que dan las aptitudes del personaje (la cifra del extra, con `Extra_da_rd`: «5/plateada» del
     * engendro vampírico; de «1/-» a «5/-» la momia), con el nombre de la aptitud como origen. De cada aptitud, la más alta
     * que tiene: el extra es el total a ese nivel, no se suman.
     */
    private reduccionesDanoDeAptitudes(): ReduccionDanoFuente[] {
        const porId = this.especialesNivelPorId();
        const mayores = new Map<number, ReduccionDanoFuente & { cifra: number; }>();
        (this.personajeCreacion?.Claseas ?? []).forEach((aptitud) => {
            const id = toNumber(aptitud?.Id);
            const especialNivel = porId.get(id);
            const rd = reduccionDanoEspecialNivel(especialNivel, aptitud?.Extra);
            const cifra = primerEntero(rd) ?? 0;
            if (cifra > (mayores.get(id)?.cifra ?? 0))
                mayores.set(id, {
                    Modificador: rd,
                    Origen: `${aptitud?.Nombre ?? ''}`.trim(),
                    seApila: (especialNivel?.Especial as Record<string, any>)?.['Rd_se_apila'] === true,
                    cifra,
                });
        });
        return Array.from(mayores.values()).map(({ Modificador, Origen, seApila }) => ({ Modificador, Origen, seApila }));
    }

    /**
     * Las reducciones del daño de sus aptitudes y de sus dotes (`Modificadores.Reduccion_dano`, cada vez que tiene la dote:
     * Piel gruesa, «3/-»). Las que se apilan (`Rd_se_apila`) se suman a la mejor «/-» de sus aptitudes que no se apila, en
     * una sola entrada (`combinarReduccionesDano`: bárbaro 20.º y Piel gruesa, 8/-); la de una dote que no se apila va
     * aparte.
     */
    private reduccionesDanoDeAptitudesYDotes(): Array<{ Modificador: string; Origen: string; }> {
        const deDotes: ReduccionDanoFuente[] = this.dotesQueSuman()
            .map(({ nombre, dote }) => ({
                Modificador: `${dote?.Modificadores?.Reduccion_dano ?? ''}`.trim(),
                Origen: nombre,
                seApila: dote?.Modificadores?.Rd_se_apila === true,
            }))
            .filter((fuente) => (primerEntero(fuente.Modificador) ?? 0) > 0);
        return [
            ...combinarReduccionesDano([...this.reduccionesDanoDeAptitudes(), ...deDotes.filter((fuente) => fuente.seApila)]),
            ...deDotes.filter((fuente) => !fuente.seApila).map(({ Modificador, Origen }) => ({ Modificador, Origen })),
        ];
    }

    /**
     * Lo que suman a las resistencias a la energía sus dotes (`Resistencia_energia` contra la energía elegida como extra:
     * Resistencia a la energía, 10; tanda 8g), de las que suman (ni suspendidas ni sin sus prerrequisitos), una por cada vez
     * que las tiene: la misma energía se apila (SRD 3.5 épico, «Energy Resistance»). Ya no se guardan en `Res`: la ficha
     * de la API da el total (`resistenciasEnergia`, tanda 8h).
     */
    private resistenciasEnergiaDeDotes(): ResistenciaDeDote[] {
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter(doteQueSeUsa)
            .map((item) => {
                const dote = this.doteDelCatalogo(toInt(item?.Dote?.Id)) ?? item?.Dote;
                return {
                    nombre: `${dote?.Nombre ?? item?.Dote?.Nombre ?? ''}`.trim(),
                    idExtra: toInt(item?.Contexto?.Id_extra),
                    extra: `${item?.Contexto?.Extra ?? ''}`.trim(),
                    valor: toInt(dote?.Resistencia_energia),
                };
            })
            .filter((dote) => dote.valor > 0 && dote.idExtra > 0);
    }

    /**
     * El total de cada resistencia a la energía, como la ficha de la API (tanda 8h, E2; tanda 8w): la más alta de la raza,
     * las plantillas (a sus DG), sus rasgos raciales y sus aptitudes de clase, más lo que suman sus dotes y las que se suman
     * (la quitina de la dromita). Va con las defensas (`recalcularDefensasYPresa`): se rehace al cambiar la raza, las
     * plantillas o los rasgos, al tomar una dote y al subir un nivel de clase.
     */
    private recalcularResistenciasEnergia(): void {
        const raza = this.razaDelCuerpo;
        this.personajeCreacion.ResistenciasEnergia = totalesDeResistencias(
            tieneResistenciasComoDato(raza) ? { nombre: `${raza?.Nombre ?? 'Raza'}`.trim(), filas: raza!.Resistencias_energia! } : null,
            (this.estadoFlujo?.plantillas?.seleccionadas ?? []).filter((plantilla) => tieneResistenciasComoDato(plantilla))
                .map((plantilla) => ({ nombre: `${plantilla?.Nombre ?? ''}`.trim(), filas: plantilla.Resistencias_energia! })),
            this.resolverDgTotalActual(),
            this.resistenciasEnergiaDeDotes(),
            this.resistenciasEnergiaDeRasgosYAptitudes(),
        );
        this.recalcularVulnerabilidadesEnergia();
    }

    /**
     * Sus vulnerabilidades a la energía, como la ficha de la API (`vulnerabilidadesEnergia`, tanda 8z): de sus subtipos, los
     * rasgos de su tipo (E8 de la revisión del máster de la 8z), sus rasgos raciales y el subtipo de sus aptitudes de clase
     * (`fuentesDeEfectosEnergia`), una por energía y sin las que anula
     * una inmunidad (la de una fuente o la de una aptitud, `inmune` de sus resistencias). Se rehace con las resistencias.
     */
    private recalcularVulnerabilidadesEnergia(): void {
        if (!this.personajeCreacion)
            return;
        this.personajeCreacion.VulnerabilidadesEnergia = totalesDeVulnerabilidades(
            // Los subtipos suyos: los de sus aptitudes, por `Claseas`.
            fuentesDeEfectosEnergia((this.personajeCreacion.Identidad_propia ?? this.personajeCreacion).Subtipos, this.personajeCreacion.Raciales, this.personajeCreacion.Claseas,
                this.catalogoSubtipos, this.aptitudesConSubtipo, this.personajeCreacion.Tipo_criatura?.Rasgos),
            inmunidadesDeResistencias(this.personajeCreacion.ResistenciasEnergia),
        );
    }

    /**
     * Las resistencias de sus rasgos raciales (los que tiene, con los opcionales que eligió) y las de las aptitudes de sus
     * clases, a los niveles que tiene en cada una (tanda 8w). Las de la energía elegida valen a las energías que eligió
     * como extra de esa aptitud (`catalogoEnergias`: sin él, ninguna).
     */
    private resistenciasEnergiaDeRasgosYAptitudes(): ResistenciaDeOtraFuente[] {
        const orden = this.personajeCreacion?.Orden_niveles;
        const clases = this.clasesDelDesglose().map((c) => ({
            ...c,
            // Los niveles de sustitución que tomó cuentan como filas de su tabla (el discípulo del Fénix; tanda 8y).
            sustituciones: this.sustitucionesTomadasDe(c.clase)
                .map((t) => nivelDeSustitucion(c.clase, t.idNivelSustitucion)?.nivel)
                .filter((nivel): nivel is NonNullable<typeof nivel> => !!nivel) as unknown as NivelConResistencias[],
        }));
        return [
            ...resistenciasDeLosRaciales(this.personajeCreacion?.Raciales),
            ...resistenciasDeLasAptitudesDeClase(clases,
                energiasElegidasDeLasAptitudes(this.personajeCreacion?.Claseas, this.catalogoEnergias,
                    // E6 (tanda 8y): el nivel de la clase en que se eligió, de sus niveles.
                    (idEspecial, idExtra, idClase) => nivelDeLaEleccionDeLaAptitud(orden, idEspecial, idExtra, idClase))),
            ...this.resistenciasDeSuFormacion(),
        ];
    }

    /** La formación de partida elegida, para las resistencias de sus fusiones (tanda 8y). */
    private formacionParaResistencias: FormacionIncarnumDto | null = null;

    /**
     * Las dotes que la ficha guardada mantiene sin sus prerrequisitos como homebrew (la decisión `requisitos_dote` de su
     * `entrada`): no cuentan para las dotes excluyentes (`dotesParaExclusiva`), como en la API.
     */
    private dotesMantenidasComoHomebrew: ReadonlySet<number> = new Set<number>();

    /**
     * Las dotes del personaje que cuentan para las dotes excluyentes (`exclusiva`; contenido de los manuales, lote 1): las
     * que tiene, sin las que conserva sin sus prerrequisitos (`Sin_prerrequisitos`) ni las que mantiene como homebrew
     * (`requisitos_dote`), como `utils/dotes_excluyentes.py` de la API.
     */
    private dotesParaExclusiva(): number[] {
        return (this.personajeCreacion.DotesContextuales ?? [])
            .filter((item) => (item?.Contexto as any)?.Sin_prerrequisitos !== true)
            .map((item) => toInt(item?.Dote?.Id))
            .filter((id) => id > 0 && !this.dotesMantenidasComoHomebrew.has(id));
    }

    /**
     * Las resistencias de las fusiones de su formación de partida con la esencia invertida en cada una (tanda 8y;
     * `resistenciasDeLaEsenciaInvertida`), con las actitudes de su alineamiento (la casulla planar).
     */
    private resistenciasDeSuFormacion(): ResistenciaDeOtraFuente[] {
        const fusiones = this.formacionParaResistencias?.fusiones ?? [];
        if (fusiones.length < 1 && (this.formacionParaResistencias?.receptaculos ?? []).length < 1)
            return [];
        const actitudes = actitudesDeAlineamientoBasico(`${this.personajeCreacion?.Alineamiento ?? ''}`);
        const deLosMoldeados = fusiones.flatMap((f) => {
            const fusion = this.catalogoFusiones.find((c) => toInt(c?.Id) === toInt(f.idFusion));
            // Con el componente elegido al moldearla, solo ese (la casulla planar; tanda 8z).
            return fusion ? resistenciasDeLaEsenciaInvertida(`${fusion.Nombre ?? ''}`, fusion.Resistencias_energia, toInt(f.esencia), actitudesDelMoldeado(actitudes, f.idActitud),
                [f.idChakraVinculo, f.idChakraSegundoVinculo]) : [];
        });
        // La esencia invertida en sus aptitudes (E3 de la revisión del máster de la 8y: la defensa de incarnum del duskling).
        const porId = this.especialesNivelPorId();
        const deSusAptitudes = (this.formacionParaResistencias?.receptaculos ?? [])
            .filter((r) => r.tipo === 'especial')
            .flatMap((r) => {
                const especial = porId.get(toInt(r.id))?.Especial as Record<string, any> | undefined;
                return especial ? resistenciasDeLaEsenciaInvertida(`${especial['Nombre'] ?? ''}`,
                    especial['Esencia']?.['Resistencias_por_esencia'], toInt(r.esencia)) : [];
            });
        return [...deLosMoldeados, ...deSusAptitudes];
    }

    /** La formación de partida que se confirma (o `null` al saltarla): cuenta para las resistencias de la ficha. */
    setFormacionIncarnum(formacion: FormacionIncarnumDto | null): void {
        this.formacionParaResistencias = formacion;
        this.recalcularResistenciasEnergia();
    }

    /**
     * Las dotes que suman a la ficha, una por cada vez que las tiene (ni suspendidas ni sin sus prerrequisitos, como la
     * API), con la del catálogo si está y su nombre.
     */
    private dotesQueSuman(): Array<{ nombre: string; extra: string; dote: Dote; }> {
        return (this.personajeCreacion?.DotesContextuales ?? [])
            .filter(doteQueSeUsa)
            .map((item) => {
                const dote = this.doteDelCatalogo(toInt(item?.Dote?.Id)) ?? item?.Dote;
                return { nombre: `${dote?.Nombre ?? item?.Dote?.Nombre ?? ''}`.trim(), extra: `${item?.Contexto?.Extra ?? ''}`.trim(), dote };
            })
            .filter((item): item is { nombre: string; extra: string; dote: Dote; } => !!item.dote && item.nombre.length > 0);
    }

    /** Lo que suman sus dotes (`bonificadoresDeDotes`), como `bonificadoresDotes` de la ficha de la API. */
    private bonificadoresDeSusDotes(): BonificadoresDotesPersonaje {
        return bonificadoresDeDotes(this.dotesQueSuman()
            .map(({ nombre, extra, dote }) => ({ nombre, extra, modificadores: dote?.Modificadores })));
    }

    /**
     * Las armas naturales que dan las aptitudes del personaje (`Armas_naturales` del especial: el golpetazo de las clases
     * de monstruo, el mordisco y las dos garras del necrófago), con el daño del extra que tiene de cada una: la última que
     * ganó, que es la de su nivel (1d6 el golpetazo de un engendro de 7.º), y las que dan sus dotes (*Cola de dragón*).
     */
    private armasNaturalesDeAptitudesYDotes(): ArmaNatural[] {
        const porId = this.especialesNivelPorId();
        const ultimas = new Map<number, ArmaNatural[]>();
        (this.personajeCreacion?.Claseas ?? []).forEach((aptitud) => {
            const id = toNumber(aptitud?.Id);
            const armas = armasNaturalesEspecialNivel(porId.get(id), aptitud?.Extra);
            if (armas.length > 0)
                ultimas.set(id, armas);
        });
        return [...ultimas.values(), ...(this.personajeCreacion?.DotesContextuales ?? []).map((d) => d?.Dote?.Armas_naturales ?? [])].flat();
    }

    /**
     * Lo que suman con el modificador de una característica sus aptitudes en uso, sus rasgos y las dotes que cuentan, cada
     * elemento una vez (Gracia divina; `modificadores-de-caracteristica.ts`): lo leen sus totales. No se guarda.
     */
    private ponerLosModificadoresDeCaracteristica(): void {
        const pj = this.personajeCreacion;
        const porId = this.especialesNivelPorId();
        const niveles = this.nivelesPorClase();
        const deUna = <T extends { Id?: number; }>(lista: T[]) => [...new Map(lista.map((item) => [toInt(item?.Id), item])).values()];
        pj.Modificadores_de_caracteristica = [
            ...deUna(this.aptitudesEnUso()).map((aptitud) => (porId.get(toInt(aptitud.Id))?.Especial ?? {}) as Record<string, unknown>)
                .map((especial) => ({ nombre: especial['Nombre'], suyos: modificadoresDeCaracteristicaDe(especial).Modificadores_de_caracteristica, id: toInt(especial['Id']) })),
            ...[...deUna(pj.Raciales ?? []), ...deUna(this.dotesEnUso())].map((item) => ({ nombre: item.Nombre, suyos: item.Modificadores_de_caracteristica, id: 0 })),
        ].flatMap(({ nombre, suyos, id }) => (suyos ?? []).map((modificador) => ({
            nombre: `${nombre ?? ''}`.trim(), modificador, ...(modificador.Tope_nivel_de_clase ? { nivel: this.nivelesQueDanLaAptitud(id, niveles) } : {}),
        })));
    }

    private recalcularDefensasYPresa(): void {
        this.recalcularTamanoEfectivo();
        this.ponerLosModificadoresDeCaracteristica();
        // En la ficha guardada, el de la API es el de antes de lo que se le aplica ahora.
        delete this.personajeCreacion.Bonificadores_ataque_rasgos;
        const modTamanoCa = toNumber(tamanoQueCuenta(this.personajeCreacion)?.modificador);
        this.personajeCreacion.Ca_desvio = this.desvioDelPersonaje();
        if (this.caVariosDeLaRaza !== null) {
            this.personajeCreacion.Ca_varios = this.caVariosDeLaRaza + variosCaDePlantillas(
                this.estadoFlujo.plantillas.seleccionadas ?? [], this.resolverTamanoActualId() ?? 0, this.modificadorParaCa);
        }

        const bonificadoresDotes = this.bonificadoresDeSusDotes();
        this.personajeCreacion.Ca = 10
            + toNumber(this.personajeCreacion.ModDestreza)
            + modTamanoCa
            + toNumber(this.personajeCreacion.Armadura_natural)
            + toNumber(this.personajeCreacion.Ca_desvio)
            + toNumber(this.personajeCreacion.Ca_varios)
            // Los bonificadores de siempre de sus rasgos, con su tipo (la esquiva +4 del svirfneblin) y apilados con la
            // armadura natural, el desvío y los varios de la raza, como la defensa de la API; la API los suma al leer la
            // ficha, así que no se guardan en `Ca_varios`.
            + caDeSiempreDeRaciales(this.personajeCreacion.Raciales, camposCaDeLaRaza(this.personajeCreacion),
                this.personajeCreacion.Sin_armadura_natural).total
            // Y lo que suman sus aptitudes, como la API al leer la ficha (el monje 5: +1 y su Sabiduría).
            + this.caDeAptitudes()
            + deCaracteristicaALaCa(this.personajeCreacion).total
            // Y lo que suman sus dotes (Piel blindada, Suerte de los héroes), que tampoco se guarda.
            + caDeDotes(bonificadoresDotes, this.personajeCreacion.Sin_armadura_natural).total;
        // Con lo que suman sus dotes (Velocidad épica): la API lo suma al leer la ficha, así que no va en `Correr`.
        // La creación no lleva armadura (`correrDeDotes` sin ella): Velocidad épica suma siempre.
        this.personajeCreacion.Correr_aptitudes = this.velocidadDeAptitudes() + correrDeDotes(bonificadoresDotes);
        this.ponerLasVelocidadesComoLaTerrestre();
        // Para la vista previa de la ficha, como los da la API al leerla (no se guardan).
        this.personajeCreacion.BonificadoresDotes = bonificadoresDotes;
        this.personajeCreacion.GradosSumados = this.gradosSumadosDelPersonaje();
        this.ponerAlDiaLaReservaPsionica();
        this.personajeCreacion.ResistenciaConjurosTotal = this.resistenciaConjurosActual();
        this.recalcularResistenciasEnergia();

        if (this.totalesDelMotor && this.personajeCreacion.Totales)
            this.personajeCreacion.Totales = totalesConElBorrador(this.personajeCreacion, this.personajeCreacion.Totales);
        // Ataque base + Fuerza + tamaño + varios, la misma regla que la presa de la API.
        this.personajeCreacion.Presa = totalesPersonaje(this.personajeCreacion).presa?.total ?? 0;
    }

    /** Las velocidades que son la terrestre (las alas del discípulo del dragón), con lo que le suman sus aptitudes y sus dotes. */
    private ponerLasVelocidadesComoLaTerrestre(): void {
        const pj = this.personajeCreacion;
        const terrestre = toInt(pj.Correr) > 0 ? toInt(pj.Correr) + toInt(pj.Correr_aptitudes) : 0;
        (['Nadar', 'Volar', 'Trepar', 'Excavar'] as const).filter((tipo) => this.velocidadesComoTerrestre[tipo]?.Como_terrestre)
            .forEach((tipo) => pj[tipo] = Math.max(toInt(pj[tipo]), terrestre + toInt(this.velocidadesComoTerrestre[tipo]?.Se_suma)));
    }

    /**
     * Lo que las aptitudes del personaje suman a su CA (`caEspecialNivel` y su característica, si es positiva), con el tipo
     * de cada una, como `utils/cifras_de_aptitudes.py` de la API. De cada aptitud, la cifra más alta de sus extras (el
     * extra es el total a ese nivel), contando los niveles que suma a la tabla de otra clase (`conNivelesComoClase`); la que
     * gana así sin tenerla no suma su característica («pero no puede añadir su bonificador de Sabiduría a la CA», El
     * arcano completo, pág. 66). La creación no lleva armadura ni carga, así que no las pierde (la ficha sí lo mira).
     */
    private caDeAptitudes(): number {
        return sumarPorTipoDeBonificador(this.conNivelesComoClase(caEspecialNivel)
            .flatMap(({ especialNivel, valor, propia }) => {
                const tipo = tipoBonificadorEspecialNivel(especialNivel);
                const caracteristica = propia ? caracteristicaCaEspecialNivel(especialNivel) : null;
                const modificador = caracteristica ? Math.max(0, this.modificadorParaCa(caracteristica)) : 0;
                return [{ tipo, valor }, { tipo, valor: modificador }];
            }));
    }

    /** Los pies que suman a su velocidad en tierra sus aptitudes con «Da velocidad» (`velocidadEspecialNivel`), la cifra
     * más alta de cada una, contando los niveles que suma a la tabla de otra clase; de las de un tipo que no se apila, la
     * mayor. */
    /**
     * Los PG de más que dan sus aptitudes (`pgEspecialNivel`: la cifra del extra con `Extra_da_pg`, Ignorar castigo «+12
     * PG»): de cada aptitud, la más alta que tiene (el extra es el total a ese nivel), y entre aptitudes distintas se suman.
     */
    pgDeAptitudes(): number {
        return this.porAptitudLaMayor(pgEspecialNivel).reduce((total, { valor }) => total + Math.max(0, valor), 0) + this.pgDelTipoQueGana();
    }

    /**
     * Los PG adicionales por tamaño del tipo que gana con sus aptitudes o sus dotes (el adepto de la estrella verde,
     * constructo; *El arcano completo*, pág. 25), sin los que ya le daba su raza. Con un subtipo que conserva la
     * Constitución no los hay, como `pgAdicionales` de la API.
     */
    private pgDelTipoQueGana(): number {
        const { tipo, subtipos } = this.identidadGanadaActual();
        if (!tipo || this.algunoConservaLaConstitucion([...(this.personajeCreacion?.Subtipos ?? []), ...subtipos]))
            return 0;
        const idTamano = this.resolverTamanoActualId();
        const pg = (this.buscarTipoCriaturaPorId(tipo.Id)?.Pg_por_tamano ?? []).find((fila) => toInt(fila.Id_tamano) === idTamano)?.Pg;
        return Math.max(0, toInt(pg) - Math.max(0, toInt(this.razaDelCuerpo?.Pg_adicionales)));
    }

    /**
     * Los PG de sus aptitudes (`pgDeAptitudes`) que pierde sin esas aptitudes (las del nivel que pierde, `quitado.especiales`
     * de `fichaSinElNivel`): de cada aptitud queda la más alta que le sigue quedando (Ignorar castigo de un nivel anterior).
     */
    pgDeAptitudesQuePierde(especialesQuitados: ReadonlyArray<{ idEspecial: number; idExtra: number; }> | null | undefined): number {
        if ((especialesQuitados ?? []).length < 1)
            return 0;
        const pj = this.personajeCreacion;
        const guardadas = pj.Claseas;
        const antes = this.pgDeAptitudes();
        try {
            pj.Claseas = this.aptitudesSin(especialesQuitados);
            return antes - this.pgDeAptitudes();
        } finally {
            pj.Claseas = guardadas;
        }
    }

    /**
     * Sus aptitudes (`Claseas`) sin esas, una por cada una: la última del mismo extra o, si no, la última de ese especial
     * (la del nivel más alto, la que se va con el nivel que pierde).
     */
    private aptitudesSin(quitadas: ReadonlyArray<{ idEspecial: number; idExtra: number; }> | null | undefined): Personaje['Claseas'] {
        const quedan = [...(this.personajeCreacion.Claseas ?? [])];
        const ultima = (cumple: (e: Personaje['Claseas'][number]) => boolean): number => {
            for (let k = quedan.length - 1; k >= 0; k--)
                if (cumple(quedan[k]))
                    return k;
            return -1;
        };
        (quitadas ?? []).forEach((q) => {
            const i = ultima((e) => toInt(e?.Id) === toInt(q.idEspecial) && toInt(e?.Id_extra) === toInt(q.idExtra));
            const j = i >= 0 ? i : ultima((e) => toInt(e?.Id) === toInt(q.idEspecial));
            if (j >= 0)
                quedan.splice(j, 1);
        });
        return quedan;
    }

    private velocidadDeAptitudes(): number {
        return sumarPorTipoDeBonificador(this.conNivelesComoClase(velocidadEspecialNivel)
            .map(({ especialNivel, valor }) => ({ tipo: tipoBonificadorEspecialNivel(especialNivel), valor })));
    }

    /**
     * `porAptitudLaMayor` con los niveles que cuentan como de otra clase (`Niveles_como_clase`): quien tiene una aptitud
     * que los suma (el discípulo del ojo) cuenta los niveles de las clases que se la dan como niveles de esa clase para su
     * aptitud (el movimiento rápido del monje), con la cifra de la tabla de esa clase al nivel conjunto; si no la tiene, la
     * gana con esa cifra (`propia: false`). Sin `Aun_sin_niveles`, solo si ya tiene niveles de esa clase.
     */
    private conNivelesComoClase(
        cifra: (especialNivel: ClaseEspecialNivel, extra: string | null | undefined) => number,
    ): Array<{ especialNivel: ClaseEspecialNivel; valor: number; propia: boolean; }> {
        const porId = this.porAptitudLaMayorPorId(cifra);
        const salida = new Map<number, { especialNivel: ClaseEspecialNivel; valor: number; propia: boolean; }>();
        porId.forEach((entrada, id) => salida.set(id, { ...entrada, propia: true }));
        const niveles = this.nivelesPorClase();
        const sumados = new Map<string, { idClase: number; idEspecial: number; deMas: number; }>();
        porId.forEach(({ especialNivel }, id) => nivelesComoClaseEspecialNivel(especialNivel).forEach((regla) => {
            if (!regla.Aun_sin_niveles && (niveles[regla.Clase.Id] ?? 0) <= 0)
                return;
            const deMas = this.nivelesQueDanLaAptitud(id, niveles);
            const clave = `${regla.Clase.Id}:${regla.Especial.Id}`;
            const previo = sumados.get(clave);
            sumados.set(clave, { idClase: regla.Clase.Id, idEspecial: regla.Especial.Id, deMas: (previo?.deMas ?? 0) + deMas });
        }));
        sumados.forEach(({ idClase, idEspecial, deMas }) => {
            if (deMas <= 0)
                return;
            const clase = this.claseDelCatalogo(idClase);
            const fila = especialDeLaTablaAlNivel(clase, idEspecial, (niveles[idClase] ?? 0) + deMas);
            if (!fila)
                return;
            const valor = cifra(fila, fila.Extra);
            const previa = salida.get(idEspecial);
            if (previa)
                previa.valor = Math.max(previa.valor, valor);
            else
                salida.set(idEspecial, { especialNivel: fila, valor, propia: false });
        });
        return Array.from(salida.values());
    }

    /** De cada aptitud que tiene (`Claseas`), su especial de nivel y la cifra más alta de `cifra` entre sus extras. */
    private porAptitudLaMayor(
        cifra: (especialNivel: ClaseEspecialNivel, extra: string | null | undefined) => number,
    ): Array<{ especialNivel: ClaseEspecialNivel; valor: number; }> {
        return Array.from(this.porAptitudLaMayorPorId(cifra).values());
    }

    /** `porAptitudLaMayor`, por el id de cada aptitud. */
    private porAptitudLaMayorPorId(
        cifra: (especialNivel: ClaseEspecialNivel, extra: string | null | undefined) => number,
    ): Map<number, { especialNivel: ClaseEspecialNivel; valor: number; }> {
        const porId = this.especialesNivelPorId();
        const mayores = new Map<number, { especialNivel: ClaseEspecialNivel; valor: number; }>();
        (this.personajeCreacion?.Claseas ?? []).forEach((aptitud) => {
            const id = toNumber(aptitud?.Id);
            const especialNivel = porId.get(id);
            if (!especialNivel)
                return;
            const valor = cifra(especialNivel, aptitud?.Extra);
            mayores.set(id, { especialNivel, valor: Math.max(mayores.get(id)?.valor ?? Number.NEGATIVE_INFINITY, valor) });
        });
        return mayores;
    }

    /**
     * Su desvío (C23): el mayor del de sus subtipos (el incorporal: su modificador de Carisma, como mínimo +1; MM pág. 312) y
     * los de sus plantillas (el Erudito espectral, 5 + su modificador de Carisma). Hoy no lo da nada más en la creación: los
     * conjuros y los objetos van en la defensa de la API, que se queda con el mayor.
     */
    private desvioDelPersonaje(): number {
        return desvioConPlantillas(
            Math.max(this.desvioDeArmaduraNatural,
                desvioPorSubtipos(this.catalogoSubtipos, this.personajeCreacion.Subtipos, this.modificadorParaCa('Carisma'))),
            this.estadoFlujo.plantillas.seleccionadas ?? [], this.resolverTamanoActualId() ?? 0, this.modificadorParaCa);
    }

    /** El modificador de una característica por su nombre, para lo que suma a la CA o a la resistencia a conjuros; 0 si no la tiene. */
    private readonly modificadorParaCa = (nombre: string): number => {
        const clave = caracteristicaPorTexto(nombre);
        return !clave || this.esCaracteristicaPerdida(clave) ? 0 : toNumber(this.modificadorPorCaracteristica(clave));
    };

    /** Añade a las reducciones del daño o a las resistencias a conjuros las de sus rasgos raciales, con el rasgo como origen y sin repetir. */
    private agregarTextosDeLosRasgos(lista: { Modificador: string; Origen: string; }[], campo: 'Reduccion_dano' | 'Resistencia_conjuros',
        raciales: readonly RacialDetalle[]): void {
        raciales.forEach((racial) => {
            const texto = `${racial?.[campo] ?? ''}`.trim();
            const origen = `${racial?.Nombre ?? ''}`.trim();
            if (this.esTextoReglaValido(texto) && !lista.some((r) => r.Origen === origen && r.Modificador === texto))
                lista.push({ Modificador: texto, Origen: origen });
        });
    }

    private agregarRacialPlantillaTexto(
        raciales: RacialDetalle[],
        texto: string,
        origen: string,
        prefijo: string
    ): void {
        const limpio = `${texto ?? ''}`.trim();
        if (!this.esTextoReglaValido(limpio))
            return;
        const nombreRacial = `${prefijo}: ${limpio}`.trim();
        const existe = raciales.some(r => normalizarTexto(r.Nombre) === normalizarTexto(nombreRacial));
        if (existe)
            return;

        const racial = createRacialPlaceholder(nombreRacial);
        racial.Origen = origen;
        raciales.push(racial);
    }

    private tieneRestriccionAlineamientoPlantilla(plantilla: Plantilla): boolean {
        if (toNumber(plantilla?.Alineamiento?.Prioridad?.Id_prioridad) <= 0)
            return false;

        const ejes = extraerEjesAlineamientoDesdeContrato(plantilla?.Alineamiento);
        return ejes.ley !== null || ejes.moral !== null;
    }

    /** La habilidad que nombra una plantilla, como referencia de las del personaje. */
    private referenciaDeLaPlantilla(habilidadRef: Plantilla['Habilidades'][number]): Record<string, any> {
        return {
            Id_habilidad: toNumber(habilidadRef?.Id_habilidad),
            Habilidad: `${habilidadRef?.Habilidad ?? ''}`.trim(),
            Id_caracteristica: toNumber(habilidadRef?.Id_caracteristica),
            Caracteristica: `${habilidadRef?.Caracteristica ?? ''}`.trim(),
            Extra: `${habilidadRef?.Extra ?? ''}`.trim(),
            Varios: `${habilidadRef?.Varios ?? ''}`.trim(),
            Soporta_extra: !!habilidadRef?.Soporta_extra,
            Extra_comodin: habilidadRef?.Extra_comodin ?? null,
        };
    }

    private asegurarHabilidadDesdePlantilla(habilidadRef: Plantilla['Habilidades'][number]): Personaje['Habilidades'][number] | null {
        return this.asegurarHabilidadDesdeReferencia(this.referenciaDeLaPlantilla(habilidadRef), {
            marcarClasea: false,
            customPreferido: false,
        });
    }

    private copiarRaza(raza: Raza): Raza {
        return JSON.parse(JSON.stringify(raza ?? {}));
    }

    /**
     * Deja en `raza` (una copia) los rasgos que eligió de sus grupos (`resolverRacialesFinales`, con `Grupos_raciales`) y su
     * ajuste de nivel con lo que suben (el fey'ri con una aptitud con asterisco, +3; tanda 8y), como el de la ficha de la
     * API: lo cuentan el NEP de la creación y lo que se guarda. `false` si faltan sus opcionales. La usan la raza elegida en
     * la creación (`seleccionarRaza`) y la raza mutada adquirida (`adquirirRazaMutada`, tanda 8z).
     */
    private quedarseConLosRacialesElegidos(raza: Raza, seleccion: SeleccionRacialesOpcionales | null): boolean {
        const raciales = resolverRacialesFinales(this.copiarRaciales(raza.Raciales), seleccion, raza.Grupos_raciales);
        if (!raciales)
            return false;
        raza.Raciales = raciales;
        raza.Ajuste_nivel = toNumber(raza.Ajuste_nivel) + ajusteDeLosRaciales(raciales);
        return true;
    }

    private construirRazaSimpleDesdeRaza(raza: Raza): RazaSimple {
        return {
            Id: toNumber(raza?.Id),
            Nombre: `${raza?.Nombre ?? ''}`.trim(),
            Ajuste_nivel: toNumber(raza?.Ajuste_nivel),
            Tamano: {
                Id: toNumber(raza?.Tamano?.Id),
                Nombre: `${raza?.Tamano?.Nombre ?? '-'}`,
                Modificador: toNumber(raza?.Tamano?.Modificador),
                Modificador_presa: toNumber(raza?.Tamano?.Modificador_presa),
                Modificador_esconderse: toNumber(raza?.Tamano?.Modificador_esconderse),
            },
            Dgs_adicionales: {
                Cantidad: toNumber(raza?.Dgs_adicionales?.Cantidad),
                Dado: `${raza?.Dgs_adicionales?.Dado ?? ''}`.trim(),
                Tipo_criatura: `${raza?.Dgs_adicionales?.Tipo_criatura ?? ''}`.trim(),
            },
            Manual: `${raza?.Manual ?? ''}`.trim(),
            Clase_predilecta: `${raza?.Clase_predilecta ?? ''}`.trim(),
            Modificadores: {
                Fuerza: toNumber(raza?.Modificadores?.Fuerza),
                Destreza: toNumber(raza?.Modificadores?.Destreza),
                Constitucion: toNumber(raza?.Modificadores?.Constitucion),
                Inteligencia: toNumber(raza?.Modificadores?.Inteligencia),
                Sabiduria: toNumber(raza?.Modificadores?.Sabiduria),
                Carisma: toNumber(raza?.Modificadores?.Carisma),
            },
            Altura_rango_inf: toNumber(raza?.Altura_rango_inf),
            Altura_rango_sup: toNumber(raza?.Altura_rango_sup),
            Peso_rango_inf: toNumber(raza?.Peso_rango_inf),
            Peso_rango_sup: toNumber(raza?.Peso_rango_sup),
            Edad_adulto: toNumber(raza?.Edad_adulto),
            Edad_mediana: toNumber(raza?.Edad_mediana),
            Edad_viejo: toNumber(raza?.Edad_viejo),
            Edad_venerable: toNumber(raza?.Edad_venerable),
            Oficial: toBoolean(raza?.Oficial),
        };
    }

    private copiarRaciales(value: RacialDetalle[] | null | undefined): RacialDetalle[] {
        return normalizeRaciales(value)
            .map((r) => {
                const origen = `${r?.Origen ?? ''}`.trim();
                return {
                    ...r,
                    Nombre: `${r?.Nombre ?? ''}`.trim(),
                    Origen: origen.length > 0 ? origen : undefined,
                };
            })
            .filter((r) => normalizarTexto(r.Nombre).length > 0);
    }

    private copiarSortilegas(value: AptitudSortilega[] | null | undefined): AptitudSortilega[] {
        const listado = Array.isArray(value)
            ? value
            : (value && typeof value === 'object' ? Object.values(value as any) : []);

        return listado
            .map((s: any) => ({
                Conjuro: { ...(s?.Conjuro ?? {}) } as any,
                Nivel_lanzador: toNumber(s?.Nivel_lanzador),
                Usos_diarios: `${s?.Usos_diarios ?? ''}`.trim(),
                Descripcion: `${s?.Descripcion ?? ''}`.trim(),
                Dgs_necesarios: toNumber(s?.Dgs_necesarios),
                Origen: `${s?.Origen ?? ''}`.trim(),
            }))
            .filter((s) => normalizarTexto(`${s?.Conjuro?.Nombre ?? ''}`).length > 0);
    }

    private copiarIdiomas(value: { Nombre: string; Descripcion: string; Secreto: boolean; Oficial: boolean; Origen?: string; }[] | null | undefined) {
        return (value ?? [])
            .map((i) => ({
                Nombre: `${i?.Nombre ?? ''}`.trim(),
                Descripcion: `${i?.Descripcion ?? ''}`.trim(),
                Secreto: !!i?.Secreto,
                Oficial: !!i?.Oficial,
                Origen: `${i?.Origen ?? ''}`.trim() || undefined,
            }))
            .filter(i => i.Nombre.length > 0);
    }

    private recalcularTipoYSubtiposDerivados(): void {
        const seleccionadas = this.estadoFlujo.plantillas.seleccionadas;
        const { simulacion, ...propia } = this.identidadDeSuRazaYPlantillas();
        this.personajeCreacion.Identidad_propia = propia;
        this.aplicarLaIdentidadDeAhora();
        this.estadoFlujo.plantillas.tipoCriaturaSimulada = {
            Id: toNumber(propia.Tipo_criatura.Id),
            Nombre: `${propia.Tipo_criatura.Nombre ?? '-'}`,
        };
        this.estadoFlujo.plantillas.licantropiaActiva = simulacion.licantropiaActiva;
        this.estadoFlujo.plantillas.heredadaActiva = simulacion.heredadaActiva;
        this.personajeCreacion.Plantillas = seleccionadas.map(plantilla => this.mapPlantillaParaPersonaje(plantilla));
        this.sincronizarCaracteristicasPerdidasConTipoActual();
        if (this.estadoFlujo.caracteristicasGeneradas) {
            this.aplicarCaracteristicasFinalesDesdeBase();
        } else {
            this.aplicarPerdidasSinGenerador();
        }
        // El tipo nuevo puede cambiar la característica de alguna habilidad (el muerto viviente, Carisma en Concentración).
        this.actualizarModsHabilidadesPorCaracteristica();
        // Y sus vulnerabilidades: las de los rasgos de su tipo y de sus subtipos (E8 de la revisión del máster de la 8z).
        this.recalcularVulnerabilidadesEnergia();
    }

    /** El tipo y los subtipos que le dan su raza y sus plantillas, los que se guardan con él. */
    private identidadDeSuRazaYPlantillas(): NonNullable<Personaje['Identidad_propia']> & { simulacion: ReturnType<typeof simularEstadoPlantillas>; } {
        const tipoBase = this.resolverTipoBaseRaza();
        const seleccionadas = this.estadoFlujo.plantillas.seleccionadas;
        const simulacion = simularEstadoPlantillas(tipoBase, seleccionadas);
        const tipoResultante = this.resolverTipoCriaturaResultante(
            tipoBase,
            simulacion.tipoCriaturaActualId,
            simulacion.tipoCriaturaActualNombre
        );
        const subtiposBase = this.copiarSubtipos(this.razaDelCuerpo?.Subtipos ?? []);
        const subtipos = this.resolverSubtiposResultantes(subtiposBase, seleccionadas,
            simulacion.cambianElTipo.length > 0 || this.mutacionCambiaElTipo(), toNumber(tipoResultante?.Id));
        return { Tipo_criatura: tipoResultante, Subtipos: subtipos, simulacion };
    }

    /**
     * Pone en el personaje el tipo y los subtipos de ahora: los suyos con los que gana con sus aptitudes de clase y sus dotes.
     * `false` si no cambian.
     */
    private aplicarLaIdentidadDeAhora(): boolean {
        const pj = this.personajeCreacion;
        const propia = pj.Identidad_propia;
        if (!propia)
            return false;
        const seleccionadas = this.estadoFlujo.plantillas.seleccionadas;
        const ganada = this.identidadGanadaActual();
        const tipoResultante = ganada.tipo && ganada.tipo.Id !== toNumber(propia.Tipo_criatura?.Id)
            ? this.resolverTipoCriaturaResultante(propia.Tipo_criatura, ganada.tipo.Id, ganada.tipo.Nombre)
            : propia.Tipo_criatura;
        const subtiposResultantes = subtiposConLosGanados(propia.Subtipos, ganada, this.catalogoSubtipos);
        const firma = (idTipo: number, subtipos: SubtipoRef[]) => `${idTipo}:${subtipos.map((s) => toNumber(s?.Id)).sort((a, b) => a - b).join()}`;
        const cambia = firma(toNumber(pj.Tipo_criatura?.Id), pj.Subtipos ?? []) !== firma(toNumber(tipoResultante.Id), subtiposResultantes);
        // Sin los rasgos de su tipo que quitan sus plantillas (el fantasma, ajeno sin «sin alma») y sus subtipos (el
        // constructo viviente del forjado), los de sus subtipos del catálogo (`Rasgos_tipo_quitados`).
        const idsSubtipos = new Set(subtiposResultantes.map((subtipo) => toNumber(subtipo?.Id)));
        const rasgosTipoConOrigen = rasgosTipoSinQuitados(this.asignarOrigenRasgosTipo(
            tipoResultante.Rasgos,
            tipoResultante.Nombre
        ), [...seleccionadas, ...this.catalogoSubtipos.filter((subtipo) => idsSubtipos.has(toNumber(subtipo?.Id)))]);

        pj.Tipo_criatura = {
            ...tipoResultante,
            Rasgos: rasgosTipoConOrigen,
        };
        pj.Subtipos = subtiposResultantes;
        return cambia;
    }

    /** Su tipo y sus subtipos tras un nivel o una dote que los da o los quita, con las características que pierde o recupera. */
    private ponerAlDiaLaIdentidadGanada(): void {
        if (!this.aplicarLaIdentidadDeAhora())
            return;
        this.sincronizarCaracteristicasPerdidasConTipoActual();
        this.actualizarModsHabilidadesPorCaracteristica();
        this.recalcularVulnerabilidadesEnergia();
    }

    /**
     * El tipo y los subtipos que se guardan de una ficha de la API, que los da con los que gana: los de su raza y sus
     * plantillas y los demás que tiene y no gana con nada.
     */
    private identidadPropiaDeLaFicha(): NonNullable<Personaje['Identidad_propia']> {
        const pj = this.personajeCreacion;
        const { Tipo_criatura: tipo, Subtipos: suyos } = this.identidadDeSuRazaYPlantillas();
        const ganada = this.identidadGanadaActual();
        const derivados = new Set([...ganada.subtipos, ...this.catalogoSubtipos.filter((s) => s.Por_ser_psionico || s.Por_reserva_esencia)]
            .map((s) => toInt(s.Id)).filter((id) => !suyos.some((s) => toInt(s.Id) === id)));
        const tiene = this.copiarSubtipos(pj.Subtipos ?? []).filter((s) => !derivados.has(toInt(s.Id)));
        // Los que ahora no tiene porque se los quita una dote o el tipo que gana.
        const quitados = suyos.filter((s) => !tiene.some((x) => toInt(x.Id) === toInt(s.Id))
            && (!!ganada.tipo || ganada.quitados.some((x) => toInt(x.Id) === toInt(s.Id))));
        return { Tipo_criatura: ganada.tipo ? tipo : this.copiarTipoCriatura(pj.Tipo_criatura), Subtipos: [...tiene, ...quitados] };
    }

    private resolverTipoBaseRaza(): TipoCriatura {
        if (this.razaDelCuerpo?.Tipo_criatura)
            return this.copiarTipoCriatura(this.razaDelCuerpo.Tipo_criatura);
        if (this.personajeCreacion?.Tipo_criatura)
            return this.copiarTipoCriatura(this.personajeCreacion.Tipo_criatura);
        return this.crearTipoCriaturaFallback(0, '-');
    }

    private resolverTipoCriaturaResultante(tipoBase: TipoCriatura, tipoResultanteIdRaw: number, tipoResultanteNombreRaw: string): TipoCriatura {
        const tipoResultanteId = toNumber(tipoResultanteIdRaw);
        const tipoBaseId = toNumber(tipoBase?.Id);
        const tipoFinalId = tipoResultanteId > 0 ? tipoResultanteId : tipoBaseId;

        const fromCatalog = this.buscarTipoCriaturaPorId(tipoFinalId);
        if (fromCatalog)
            return this.copiarTipoCriatura(fromCatalog);

        if (tipoFinalId > 0 && tipoBaseId > 0 && tipoFinalId === tipoBaseId)
            return this.copiarTipoCriatura(tipoBase);

        const nombreResultado = `${tipoResultanteNombreRaw ?? ''}`.trim();
        if (nombreResultado.length > 0)
            return this.crearTipoCriaturaFallback(tipoFinalId, nombreResultado);

        if (tipoFinalId > 0)
            return this.crearTipoCriaturaFallback(tipoFinalId, `Tipo #${tipoFinalId}`);

        return this.copiarTipoCriatura(tipoBase);
    }

    /**
     * Si su raza mutada le cambia el tipo de su raza base (el engendro vampírico sobre un humano: de humanoide a muerto
     * viviente; *Libris Mortis*, pág. 34), por los tipos de las dos razas. Como una plantilla que cambia el tipo, le da el
     * agrandado (Manual de monstruos, pág. 311), al crear y al convertirse.
     */
    private mutacionCambiaElTipo(): boolean {
        const base = toNumber(this.razaBaseDelCuerpo?.Tipo_criatura?.Id);
        const mutada = toNumber(this.razaDelCuerpo?.Tipo_criatura?.Id);
        return base > 0 && mutada > 0 && base !== mutada;
    }

    /**
     * Los subtipos de la raza con los de sus plantillas y, si algo le cambia de verdad el tipo (`cambiaElTipo`: una
     * plantilla cuya pareja de tipos lleva a otro tipo, no a «Cualquiera», de `simularEstadoPlantillas`, o su raza mutada,
     * `mutacionCambiaElTipo`), los que da cambiar de tipo (`Al_cambiar_tipo` del catálogo de subtipos: el agrandado, MM1,
     * pág. 291); sin los que incluye su tipo final `idTipoFinal` (`Incluido_en_tipo`: el semidragón pierde la sangre
     * dracónica, *Races of the Dragon*, pág. 4). Sale de los datos, no del nombre.
     */
    private resolverSubtiposResultantes(subtiposBase: SubtipoRef[], seleccionadas: Plantilla[], cambiaElTipo = false,
        idTipoFinal = 0): SubtipoRef[] {
        let actuales = this.copiarSubtipos(subtiposBase);
        seleccionadas.forEach((plantilla) => {
            const subtiposPlantilla = this.copiarSubtipos(plantilla?.Subtipos ?? []);
            if (subtiposPlantilla.length > 0)
                actuales = this.unirSubtiposDeduplicados(actuales, subtiposPlantilla);
        });
        if (cambiaElTipo) {
            const alCambiarTipo = this.catalogoSubtipos
                .filter((subtipo) => subtipo?.Al_cambiar_tipo === true && toNumber(subtipo?.Id) > 0)
                .map((subtipo) => ({ Id: toNumber(subtipo.Id), Nombre: `${subtipo.Nombre ?? ''}`.trim() }));
            actuales = this.unirSubtiposDeduplicados(actuales, alCambiarTipo);
        }
        return sinLosQueIncluyeElTipo(actuales, this.catalogoSubtipos, idTipoFinal);
    }

    private sincronizarPlantillasOtorgadasPorRaza(): void {
        const refs = this.getReferenciasPlantillasOtorgadasPorRaza();
        const oldOtorgadas = new Set((this.estadoFlujo.plantillas.otorgadasRazaIds ?? []).map((id) => toNumber(id)));
        const resolved: Plantilla[] = [];
        const pendientes: RazaPlantillaReferencia[] = [];

        refs.forEach((ref) => {
            const plantilla = this.resolverPlantillaOtorgadaPorRaza(ref);
            if (plantilla) {
                if (!resolved.some((item) => toNumber(item.Id) === toNumber(plantilla.Id)))
                    resolved.push(this.clonarProfundo(plantilla));
                return;
            }
            pendientes.push(this.clonarProfundo(ref));
        });

        const resolvedIds = new Set(resolved.map((plantilla) => toNumber(plantilla.Id)).filter((id) => id > 0));
        const seleccionadasSinOtorgadasStale = (this.estadoFlujo.plantillas.seleccionadas ?? [])
            .filter((plantilla) => {
                const id = toNumber(plantilla?.Id);
                return !oldOtorgadas.has(id) || resolvedIds.has(id);
            });
        const idsSeleccionadas = new Set(seleccionadasSinOtorgadasStale.map((plantilla) => toNumber(plantilla?.Id)));

        resolved.forEach((plantilla) => {
            const id = toNumber(plantilla?.Id);
            if (id > 0 && !idsSeleccionadas.has(id)) {
                seleccionadasSinOtorgadasStale.push(plantilla);
                idsSeleccionadas.add(id);
            }
        });

        const confirmadas = new Set(
            (this.estadoFlujo.plantillas.confirmadasIds ?? [])
                .map((id) => toNumber(id))
                .filter((id) => id > 0 && (!oldOtorgadas.has(id) || resolvedIds.has(id)))
        );
        resolvedIds.forEach((id) => confirmadas.add(id));

        this.estadoFlujo.plantillas.seleccionadas = seleccionadasSinOtorgadasStale;
        this.estadoFlujo.plantillas.confirmadasIds = Array.from(confirmadas);
        this.estadoFlujo.plantillas.otorgadasRazaIds = Array.from(resolvedIds);
        this.estadoFlujo.plantillas.otorgadasRazaPendientes = pendientes;
    }

    private getReferenciasPlantillasOtorgadasPorRaza(): RazaPlantillaReferencia[] {
        const resultado: RazaPlantillaReferencia[] = [];
        const vistos = new Set<string>();
        (this.razaSeleccionada?.Plantillas_por_subtipo ?? []).forEach((grupo) => {
            (grupo?.Plantillas ?? []).forEach((plantilla) => {
                const id = toNumber(plantilla?.Id);
                const nombre = `${plantilla?.Nombre ?? ''}`.trim();
                const key = id > 0 ? `id:${id}` : `n:${normalizarTexto(nombre)}`;
                if ((id <= 0 && nombre.length < 1) || vistos.has(key))
                    return;
                vistos.add(key);
                resultado.push({
                    Id: id,
                    Nombre: nombre,
                    Descripcion: `${plantilla?.Descripcion ?? ''}`.trim(),
                });
            });
        });
        return resultado;
    }

    private resolverPlantillaOtorgadaPorRaza(ref: RazaPlantillaReferencia): Plantilla | null {
        const id = toNumber(ref?.Id);
        if (id > 0) {
            const porId = (this.estadoFlujo.plantillas.disponibles ?? [])
                .find((plantilla) => toNumber(plantilla?.Id) === id);
            if (porId)
                return porId;
        }
        const nombre = normalizarTexto(ref?.Nombre ?? '');
        if (nombre.length < 1)
            return null;
        return (this.estadoFlujo.plantillas.disponibles ?? [])
            .find((plantilla) => normalizarTexto(plantilla?.Nombre ?? '') === nombre) ?? null;
    }

    private buscarTipoCriaturaPorId(idTipo: number): TipoCriatura | null {
        const id = toNumber(idTipo);
        if (id <= 0)
            return null;
        return this.catalogoTiposCriatura.find((tipo) => toNumber(tipo?.Id) === id) ?? null;
    }

    private copiarTipoCriatura(tipo: TipoCriatura | null | undefined): TipoCriatura {
        if (!tipo)
            return this.crearTipoCriaturaFallback(0, '-');

        return {
            Id: toNumber(tipo.Id),
            Nombre: `${tipo.Nombre ?? '-'}`,
            Descripcion: `${tipo.Descripcion ?? ''}`,
            Manual: `${tipo.Manual ?? ''}`,
            Id_tipo_dado: toNumber(tipo.Id_tipo_dado),
            Tipo_dado: toNumber(tipo.Tipo_dado),
            Id_ataque: toNumber(tipo.Id_ataque),
            Id_fortaleza: toNumber(tipo.Id_fortaleza),
            Id_reflejos: toNumber(tipo.Id_reflejos),
            Id_voluntad: toNumber(tipo.Id_voluntad),
            Id_puntos_habilidad: toNumber(tipo.Id_puntos_habilidad),
            Come: toBoolean(tipo.Come),
            Respira: toBoolean(tipo.Respira),
            Duerme: toBoolean(tipo.Duerme),
            Recibe_criticos: toBoolean(tipo.Recibe_criticos),
            Puede_ser_flanqueado: toBoolean(tipo.Puede_ser_flanqueado),
            Pierde_constitucion: toBoolean(tipo.Pierde_constitucion),
            Limite_inteligencia: toNumber(tipo.Limite_inteligencia),
            Tesoro: `${tipo.Tesoro ?? ''}`,
            Id_alineamiento: toNumber(tipo.Id_alineamiento),
            Rasgos: this.asignarOrigenRasgosTipo(tipo.Rasgos, tipo.Nombre),
            Habilidades_caracteristica: normalizarHabilidadesCaracteristica(tipo.Habilidades_caracteristica),
            Oficial: toBoolean(tipo.Oficial),
        };
    }

    private crearTipoCriaturaFallback(id: number, nombre: string): TipoCriatura {
        return {
            Id: toNumber(id),
            Nombre: `${nombre ?? '-'}`,
            Descripcion: '',
            Manual: '',
            Id_tipo_dado: 0,
            Tipo_dado: 0,
            Id_ataque: 0,
            Id_fortaleza: 0,
            Id_reflejos: 0,
            Id_voluntad: 0,
            Id_puntos_habilidad: 0,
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
            Oficial: false,
        };
    }

    private copiarSubtipos(value: SubtipoRef[] | null | undefined): SubtipoRef[] {
        return normalizeSubtipoRefArray(value)
            .map((subtipo) => ({
                Id: toNumber(subtipo?.Id),
                Nombre: `${subtipo?.Nombre ?? ''}`.trim(),
            }))
            .filter((subtipo) => subtipo.Nombre.length > 0 || subtipo.Id > 0);
    }

    private unirSubtiposDeduplicados(base: SubtipoRef[], extra: SubtipoRef[]): SubtipoRef[] {
        const resultado: SubtipoRef[] = [];
        const vistos = new Set<string>();

        [...base, ...extra].forEach((subtipo) => {
            const id = toNumber(subtipo?.Id);
            const nombreNorm = normalizarTexto(`${subtipo?.Nombre ?? ''}`);
            const key = id > 0 ? `id:${id}` : `n:${nombreNorm}`;
            if ((id <= 0 && nombreNorm.length < 1) || vistos.has(key))
                return;
            vistos.add(key);
            resultado.push({
                Id: id,
                Nombre: `${subtipo?.Nombre ?? ''}`.trim(),
            });
        });

        return resultado;
    }

    private idiomaYaEnPersonajeOSeleccion(nombreIdioma: string, exceptVentajaId?: number): boolean {
        const normalizado = normalizarTexto(nombreIdioma);
        if (normalizado.length < 1)
            return false;

        const enBase = this.estadoFlujo.ventajas.baseIdiomas.some(i => normalizarTexto(i.Nombre) === normalizado);
        if (enBase)
            return true;

        return this.estadoFlujo.ventajas.seleccionVentajas
            .filter(v => v.id !== exceptVentajaId)
            .some((v) => normalizarTexto(v.idioma?.Nombre ?? '') === normalizado);
    }

    private comprobarPersistenciaBorradorActiva(): void {
        const uid = `${this.draftUidActivo ?? ''}`.trim();
        if (uid.length < 1)
            return;

        const firmaActual = this.getFirmaBorradorLocal(uid);
        if (firmaActual === this.draftUltimaFirmaPersistida)
            return;

        this.programarPersistenciaBorradorLocal();
    }

    private programarPersistenciaBorradorLocal(): void {
        const uid = `${this.draftUidActivo ?? ''}`.trim();
        if (uid.length < 1)
            return;

        if (this.draftPersistTimer)
            clearTimeout(this.draftPersistTimer);

        this.draftPersistTimer = setTimeout(() => {
            this.draftPersistTimer = null;
            this.persistirBorradorLocalAhora(uid);
        }, NUEVO_PERSONAJE_DRAFT_DEBOUNCE_MS);
    }

    private construirBorradorLocal(uid: string): NuevoPersonajeDraftV1 | null {
        const uidNormalizado = `${uid ?? ''}`.trim();
        if (uidNormalizado.length < 1)
            return null;
        if (!this.tieneCreacionEnCurso())
            return null;

        return {
            version: NUEVO_PERSONAJE_DRAFT_VERSION,
            uid: uidNormalizado,
            updatedAt: Date.now(),
            personaje: this.clonarProfundo(this.personajeCreacion),
            razaSeleccionada: this.clonarProfundo(this.razaSeleccionada),
            razaBaseSeleccionada: this.clonarProfundo(this.razaBaseSeleccionadaCompleta),
            estadoFlujoPersistible: {
                pasoActual: this.resolverPasoPersistible(this.estadoFlujo.pasoActual),
                caracteristicasGeneradas: this.estadoFlujo.caracteristicasGeneradas === true,
                generador: this.clonarProfundo(this.estadoFlujo.generador),
                plantillas: {
                    seleccionadas: this.clonarProfundo(this.estadoFlujo.plantillas.seleccionadas),
                    confirmadasIds: this.clonarProfundo(this.estadoFlujo.plantillas.confirmadasIds),
                    otorgadasRazaIds: this.clonarProfundo(this.estadoFlujo.plantillas.otorgadasRazaIds),
                    otorgadasRazaPendientes: this.clonarProfundo(this.estadoFlujo.plantillas.otorgadasRazaPendientes),
                    retornoFinNivelPendiente: this.estadoFlujo.plantillas.retornoFinNivelPendiente === true,
                    tipoCriaturaSimulada: this.clonarProfundo(this.estadoFlujo.plantillas.tipoCriaturaSimulada),
                    licantropiaActiva: this.estadoFlujo.plantillas.licantropiaActiva === true,
                    heredadaActiva: this.estadoFlujo.plantillas.heredadaActiva === true,
                },
                ventajas: {
                    seleccionVentajas: this.clonarProfundo(this.estadoFlujo.ventajas.seleccionVentajas),
                    seleccionDesventajas: this.clonarProfundo(this.estadoFlujo.ventajas.seleccionDesventajas),
                    baseCaracteristicas: this.clonarProfundo(this.estadoFlujo.ventajas.baseCaracteristicas),
                    baseRaciales: this.clonarProfundo(this.estadoFlujo.ventajas.baseRaciales),
                    baseIdiomas: this.clonarProfundo(this.estadoFlujo.ventajas.baseIdiomas),
                },
                habilidades: this.clonarProfundo(this.estadoFlujo.habilidades),
                conjuros: this.clonarProfundo(this.estadoFlujo.conjuros),
            },
            dotesPendientes: this.clonarProfundo(this.dotesPendientes),
            secuenciaDotePendiente: Math.max(1, toInt(this.secuenciaDotePendiente)),
            dotesProgresionConcedidas: Math.max(0, toInt(this.dotesProgresionConcedidas)),
            dotesExtraRazaConcedidas: Math.max(0, toInt(this.dotesExtraRazaConcedidas)),
            dotesAdicionalesRazaConcedidas: Math.max(0, toInt(this.dotesAdicionalesRazaConcedidas)),
            dotesPorNivelLanzadorConcedidas: Math.max(0, toInt(this.dotesPorNivelLanzadorConcedidas)),
            dotesProgresionRacialConcedidas: [...this.dotesProgresionRacialConcedidas],
            eleccionesProgresionRacialConcedidas: [...this.eleccionesProgresionRacialConcedidas],
            racialesOpcionalesRaza: this.clonarProfundo(this.racialesOpcionalesRaza),
            racialesElegidosPorProgresion: this.clonarProfundo(this.racialesElegidosPorProgresion),
            dotesRasgosGanadosConcedidas: [...this.dotesRasgosGanadosConcedidas],
            dgsCompaneroRepartidos: Math.max(0, toInt(this.dgsCompaneroRepartidos)),
            dgRacialSinClasesRepartido: this.dgRacialSinClasesRepartido,
            habilidadesDeClasePorOrigen: this.clonarProfundo(this.habilidadesDeClasePorOrigen),
            aumentosPendientesCaracteristica: this.clonarProfundo(this.aumentosPendientesCaracteristica),
            aumentosProgresionConcedidos: Math.max(0, toInt(this.aumentosProgresionConcedidos)),
            secuenciaAumentoPendiente: Math.max(1, toInt(this.secuenciaAumentoPendiente)),
            bonusNivelLanzadorPorClase: this.clonarProfundo(this.bonusNivelLanzadorPorClase),
            nivelLanzamientoRacialAplicado: Math.max(0, toInt(this.nivelLanzamientoRacialAplicado)),
            idiomasInicialesConcedidos: this.idiomasInicialesConcedidos,
            clasesCerradasPorMulticlase: Array.from(this.clasesCerradasPorMulticlase.values()),
            progresionLanzadorSelecciones: this.getProgresionLanzadorPersistible()?.selecciones ?? [],
            idsEspecialesInternosActivos: Array.from(this.idsEspecialesInternosActivos.values()),
            idsDotesInternosActivos: Array.from(this.idsDotesInternosActivos.values()),
            conjurosSesionPlaceholderPorId: this.clonarProfundo(this.conjurosSesionPlaceholderPorId),
            nivelEnCurso: this.nivelEnCurso ? { ...this.nivelEnCurso } : null,
        };
    }

    private hidratarDesdeBorradorLocal(borrador: NuevoPersonajeDraftV1): void {
        const catalogoHabilidades = this.estadoFlujo.ventajas.catalogoHabilidades.slice();
        const catalogoHabilidadesCustom = this.estadoFlujo.ventajas.catalogoHabilidadesCustom.slice();
        const catalogoIdiomas = this.estadoFlujo.ventajas.catalogoIdiomas.slice();
        const catalogoVentajas = this.estadoFlujo.ventajas.catalogoVentajas.slice();
        const catalogoDesventajas = this.estadoFlujo.ventajas.catalogoDesventajas.slice();
        const catalogoClases = this.catalogoClases.slice();
        const catalogoDotes = this.catalogoDotes.slice();
        const catalogoConjuros = this.catalogoConjuros.slice();
        const catalogoDominios = this.catalogoDominios.slice();
        const catalogoRegiones = this.catalogoRegiones.slice();
        const catalogoDeidades = this.catalogoDeidades.slice();

        this.personajeCreacion = this.clonarProfundo(borrador.personaje ?? this.crearPersonajeBase());
        this.caVariosDeLaRaza = null;
        this.desvioDeArmaduraNatural = 0;
        this.razaSeleccionada = this.clonarProfundo(borrador.razaSeleccionada ?? null);
        this.razaBaseSeleccionadaCompleta = this.clonarProfundo(borrador.razaBaseSeleccionada ?? null);
        this.estadoFlujo = this.crearEstadoFlujoBase();

        const flujoPersistido = borrador.estadoFlujoPersistible;
        if (flujoPersistido) {
            const caracteristicasGeneradas = flujoPersistido.caracteristicasGeneradas === true;
            this.estadoFlujo.modalCaracteristicasAbierto = false;
            this.estadoFlujo.caracteristicasGeneradas = caracteristicasGeneradas;
            this.estadoFlujo.pasoActual = this.normalizarPasoRestaurado(
                flujoPersistido.pasoActual,
                this.razaSeleccionada,
                this.personajeCreacion,
                caracteristicasGeneradas
            );
            this.estadoFlujo.generador = this.clonarProfundo(flujoPersistido.generador ?? this.estadoFlujo.generador);
            this.estadoFlujo.plantillas = {
                ...this.crearPlantillasFlujoBase(),
                seleccionadas: this.clonarProfundo(flujoPersistido.plantillas?.seleccionadas ?? []),
                confirmadasIds: this.clonarProfundo(flujoPersistido.plantillas?.confirmadasIds ?? []),
                otorgadasRazaIds: this.clonarProfundo(flujoPersistido.plantillas?.otorgadasRazaIds ?? []),
                otorgadasRazaPendientes: this.clonarProfundo(flujoPersistido.plantillas?.otorgadasRazaPendientes ?? []),
                retornoFinNivelPendiente: flujoPersistido.plantillas?.retornoFinNivelPendiente === true,
                tipoCriaturaSimulada: this.clonarProfundo(
                    flujoPersistido.plantillas?.tipoCriaturaSimulada ?? this.crearPlantillasFlujoBase().tipoCriaturaSimulada
                ),
                licantropiaActiva: flujoPersistido.plantillas?.licantropiaActiva === true,
                heredadaActiva: flujoPersistido.plantillas?.heredadaActiva === true,
            };
            this.estadoFlujo.ventajas = {
                ...this.crearVentajasFlujoBase(),
                seleccionVentajas: this.clonarProfundo(flujoPersistido.ventajas?.seleccionVentajas ?? []),
                seleccionDesventajas: this.clonarProfundo(flujoPersistido.ventajas?.seleccionDesventajas ?? []),
            };
            this.estadoFlujo.habilidades = this.normalizarClavesSesionHabilidades({
                ...this.crearHabilidadesFlujoBase(),
                ...this.clonarProfundo(flujoPersistido.habilidades ?? this.crearHabilidadesFlujoBase()),
            });
            this.estadoFlujo.conjuros = {
                ...this.crearConjurosFlujoBase(),
                ...this.clonarProfundo(flujoPersistido.conjuros ?? this.crearConjurosFlujoBase()),
            };
        }
        this.restaurarBasesVentajasDesdeBorrador(borrador);

        this.dotesPendientes = this.clonarProfundo(borrador.dotesPendientes ?? []);
        this.secuenciaDotePendiente = Math.max(1, toInt(borrador.secuenciaDotePendiente));
        this.dotesProgresionConcedidas = Math.max(0, toInt(borrador.dotesProgresionConcedidas));
        this.dotesExtraRazaConcedidas = Math.max(0, toInt(borrador.dotesExtraRazaConcedidas));
        this.dotesAdicionalesRazaConcedidas = Math.max(0, toInt(borrador.dotesAdicionalesRazaConcedidas));
        this.dotesPorNivelLanzadorConcedidas = Math.max(0, toInt(borrador.dotesPorNivelLanzadorConcedidas));
        this.dotesProgresionRacialConcedidas = new Set((borrador.dotesProgresionRacialConcedidas ?? []).map((c) => `${c}`));
        this.eleccionesProgresionRacialConcedidas = new Set((borrador.eleccionesProgresionRacialConcedidas ?? []).map((c) => `${c}`));
        this.racialesOpcionalesRaza = this.copiarRaciales(borrador.racialesOpcionalesRaza ?? []);
        this.racialesElegidosPorProgresion = this.copiarRaciales(borrador.racialesElegidosPorProgresion ?? []);
        this.dotesRasgosGanadosConcedidas = new Set((borrador.dotesRasgosGanadosConcedidas ?? []).map((c) => `${c}`));
        this.dgsCompaneroRepartidos = Math.max(0, toInt(borrador.dgsCompaneroRepartidos));
        this.dgRacialSinClasesRepartido = borrador.dgRacialSinClasesRepartido === true;
        this.habilidadesDeClasePorOrigen = this.clonarProfundo(borrador.habilidadesDeClasePorOrigen ?? {});
        this.aumentosPendientesCaracteristica = this.clonarProfundo(borrador.aumentosPendientesCaracteristica ?? []);
        this.aumentosProgresionConcedidos = Math.max(0, toInt(borrador.aumentosProgresionConcedidos));
        this.secuenciaAumentoPendiente = Math.max(1, toInt(borrador.secuenciaAumentoPendiente));
        this.bonusNivelLanzadorPorClase = this.clonarProfundo(borrador.bonusNivelLanzadorPorClase ?? {});
        this.nivelLanzamientoRacialAplicado = Math.max(0, toInt(borrador.nivelLanzamientoRacialAplicado));
        this.idiomasInicialesConcedidos = borrador.idiomasInicialesConcedidos === true;
        this.clasesCerradasPorMulticlase = new Set((borrador.clasesCerradasPorMulticlase ?? []).map((nombre) => normalizarTexto(nombre)));
        this.progresionLanzadorSelecciones = this.normalizarSeleccionesProgresionLanzadorBorrador(
            borrador.progresionLanzadorSelecciones
        );
        this.conjurosSesionPlaceholderPorId = this.clonarProfundo(borrador.conjurosSesionPlaceholderPorId ?? {});
        this.nivelEnCurso = borrador.nivelEnCurso
            ? { idClase: toInt(borrador.nivelEnCurso.idClase), nivelClase: toInt(borrador.nivelEnCurso.nivelClase) }
            : null;
        this.idsEspecialesInternosActivos = clavesIdInternoGuardadas(borrador.idsEspecialesInternosActivos);
        this.idsDotesInternosActivos = clavesIdInternoGuardadas(borrador.idsDotesInternosActivos);

        this.setCatalogoHabilidades(catalogoHabilidades);
        this.setCatalogoHabilidadesCustom(catalogoHabilidadesCustom);
        this.setCatalogoIdiomas(catalogoIdiomas);
        this.setCatalogosVentajas(catalogoVentajas, catalogoDesventajas);
        this.setCatalogoClases(catalogoClases);
        this.setCatalogoDotes(catalogoDotes);
        this.setCatalogoConjuros(catalogoConjuros);
        this.setCatalogoDominios(catalogoDominios);
        this.setCatalogoRegiones(catalogoRegiones);
        this.setCatalogoDeidades(catalogoDeidades);

        this.sincronizarCaracteristicasPerdidasConTipoActual();
        this.recalcularTipoYSubtiposDerivados();
        this.sincronizarBaseVentajasDesdePersonaje();
        this.recalcularEfectosVentajas();
        this.recalcularSimulacionPlantillas();
        this.refrescarDerivadasPreviewNuevoPersonaje();
    }

    private normalizarSeleccionesProgresionLanzadorBorrador(
        selecciones?: PersonajeProgresionLanzadorSeleccionDto[] | null
    ): PersonajeProgresionLanzadorSeleccionDto[] {
        return Array.isArray(selecciones)
            ? selecciones
                .map((seleccion) => ({
                    idClaseAplicada: toInt(seleccion?.idClaseAplicada),
                    nivelClaseAplicado: toInt(seleccion?.nivelClaseAplicado),
                    indiceAumento: toInt(seleccion?.indiceAumento),
                    idClaseObjetivo: toInt(seleccion?.idClaseObjetivo),
                }))
                .filter((seleccion) =>
                    seleccion.idClaseAplicada > 0
                    && seleccion.nivelClaseAplicado > 0
                    && seleccion.indiceAumento > 0
                    && seleccion.idClaseObjetivo > 0
                )
            : [];
    }

    private restaurarBasesVentajasDesdeBorrador(borrador: NuevoPersonajeDraftV1): void {
        const ventajasPersistidas = borrador.estadoFlujoPersistible?.ventajas;
        this.estadoFlujo.ventajas.baseCaracteristicas = this.resolverBaseCaracteristicasRestaurada(
            ventajasPersistidas?.baseCaracteristicas,
            borrador
        );
        this.estadoFlujo.ventajas.baseRaciales = Array.isArray(ventajasPersistidas?.baseRaciales)
            ? this.copiarRaciales(ventajasPersistidas?.baseRaciales)
            : this.reconstruirBaseRacialesDesdeBorrador();
        this.estadoFlujo.ventajas.baseIdiomas = Array.isArray(ventajasPersistidas?.baseIdiomas)
            ? this.copiarIdiomas(ventajasPersistidas?.baseIdiomas)
            : this.reconstruirBaseIdiomasDesdeBorrador();
    }

    private resolverBaseCaracteristicasRestaurada(
        basePersistida: Record<CaracteristicaKey, number> | null | undefined,
        borrador: NuevoPersonajeDraftV1
    ): Record<CaracteristicaKey, number> {
        if (basePersistida && typeof basePersistida === 'object') {
            return {
                Fuerza: toNumber(basePersistida.Fuerza),
                Destreza: toNumber(basePersistida.Destreza),
                Constitucion: toNumber(basePersistida.Constitucion),
                Inteligencia: toNumber(basePersistida.Inteligencia),
                Sabiduria: toNumber(basePersistida.Sabiduria),
                Carisma: toNumber(basePersistida.Carisma),
            };
        }

        const baseDesdeGenerador = this.intentarReconstruirBaseCaracteristicasDesdeGenerador(borrador);
        if (baseDesdeGenerador)
            return baseDesdeGenerador;

        const personaje = borrador.personaje ?? this.personajeCreacion;
        const caracteristicasVarios = personaje?.CaracteristicasVarios as Record<string, Array<{ valor?: number | null; Valor?: number | null; }>> | undefined;
        const resultado = {} as Record<CaracteristicaKey, number>;

        CARACTERISTICAS.forEach((key) => {
            if (this.esCaracteristicaPerdida(key)) {
                resultado[key] = 0;
                return;
            }

            const total = toNumber((personaje as Record<string, any>)?.[key]);
            const suma = (Array.isArray(caracteristicasVarios?.[key]) ? caracteristicasVarios[key] : [])
                .reduce((acc, item) => acc + toNumber(item?.valor ?? item?.Valor), 0);
            resultado[key] = total - suma;
        });

        return resultado;
    }

    private intentarReconstruirBaseCaracteristicasDesdeGenerador(
        borrador: NuevoPersonajeDraftV1
    ): Record<CaracteristicaKey, number> | null {
        if (borrador.estadoFlujoPersistible?.caracteristicasGeneradas !== true)
            return null;
        if (Math.max(0, toInt(borrador.aumentosProgresionConcedidos)) > 0)
            return null;

        const asignaciones = borrador.estadoFlujoPersistible?.generador?.asignaciones;
        if (!asignaciones)
            return null;

        const razaMods = borrador.razaSeleccionada?.Modificadores ?? this.razaSeleccionada?.Modificadores;
        const resultado = {} as Record<CaracteristicaKey, number>;

        for (const key of CARACTERISTICAS) {
            if (this.esCaracteristicaPerdida(key)) {
                resultado[key] = 0;
                continue;
            }

            const asignada = asignaciones[key];
            if (asignada === null || asignada === undefined)
                return null;

            resultado[key] = toNumber(asignada) + toNumber((razaMods as Record<string, any> | undefined)?.[key]);
        }

        return resultado;
    }

    private reconstruirBaseRacialesDesdeBorrador(): RacialDetalle[] {
        const origenesExcluidos = this.getOrigenesExcluidosRestauracionBorrador();
        return this.copiarRaciales((this.personajeCreacion.Raciales ?? []).filter((racial: any) => {
            if (racial?.De_aptitud)
                return false;
            const origen = normalizarTexto(racial?.Origen ?? '');
            return origen.length < 1 || !origenesExcluidos.has(origen);
        }));
    }

    private reconstruirBaseIdiomasDesdeBorrador() {
        const origenesExcluidos = this.getOrigenesExcluidosRestauracionBorrador();
        return this.copiarIdiomas((this.personajeCreacion.Idiomas ?? []).filter((idioma) => {
            const origen = normalizarTexto(idioma?.Origen ?? '');
            return origen.length < 1 || !origenesExcluidos.has(origen);
        }));
    }

    private getOrigenesExcluidosRestauracionBorrador(): Set<string> {
        const origenes = new Set<string>();

        (this.personajeCreacion.Ventajas ?? []).forEach((ventaja) => {
            const nombre = normalizarTexto(
                typeof ventaja === 'string'
                    ? ventaja
                    : (ventaja?.Nombre ?? '')
            );
            if (nombre.length > 0)
                origenes.add(nombre);
        });

        (this.estadoFlujo.plantillas.seleccionadas ?? []).forEach((plantilla) => {
            const nombre = normalizarTexto(plantilla?.Nombre ?? '');
            if (nombre.length > 0)
                origenes.add(nombre);
        });

        return origenes;
    }

    private leerBorradorLocal(uid: string): NuevoPersonajeDraftV1 | null {
        const uidNormalizado = `${uid ?? ''}`.trim();
        if (uidNormalizado.length < 1)
            return null;

        const raw = this.leerStorage(this.getClaveBorradorLocal(uidNormalizado));
        if (!raw)
            return null;

        try {
            const parsed = JSON.parse(raw) as NuevoPersonajeDraftV1;
            if (!this.esBorradorLocalValido(parsed, uidNormalizado))
                return null;
            if (this.estaBorradorLocalCaducado(parsed)) {
                this.eliminarBorradorStorage(uidNormalizado);
                return null;
            }
            return parsed;
        } catch {
            return null;
        }
    }

    private esBorradorLocalValido(value: NuevoPersonajeDraftV1 | null | undefined, uid: string): value is NuevoPersonajeDraftV1 {
        if (!value || typeof value !== 'object')
            return false;
        if (toNumber((value as any).version) !== NUEVO_PERSONAJE_DRAFT_VERSION)
            return false;
        if (`${(value as any).uid ?? ''}`.trim() !== `${uid ?? ''}`.trim())
            return false;
        if (!(value as any).personaje || !(value as any).estadoFlujoPersistible)
            return false;
        return true;
    }

    private estaBorradorLocalCaducado(borrador: NuevoPersonajeDraftV1): boolean {
        const updatedAt = toInt((borrador as any)?.updatedAt);
        if (updatedAt <= 0)
            return true;

        return (Date.now() - updatedAt) > NUEVO_PERSONAJE_DRAFT_TTL_MS;
    }

    private escribirBorradorStorage(uid: string, borrador: NuevoPersonajeDraftV1): void {
        this.escribirStorage(this.getClaveBorradorLocal(uid), JSON.stringify(borrador));
    }

    private eliminarBorradorStorage(uid: string): void {
        this.eliminarStorage(this.getClaveBorradorLocal(uid));
    }

    private getClaveBorradorLocal(uid: string): string {
        return `${NUEVO_PERSONAJE_DRAFT_STORAGE_PREFIX}${`${uid ?? ''}`.trim()}`;
    }

    private getFirmaBorradorLocal(uid: string): string | null {
        const borrador = this.construirBorradorLocal(uid);
        return borrador ? this.firmarBorradorLocal(borrador) : null;
    }

    private firmarBorradorLocal(borrador: NuevoPersonajeDraftV1): string {
        const firma = {
            ...borrador,
            updatedAt: 0,
        };
        return JSON.stringify(firma);
    }

    private tieneCreacionEnCurso(): boolean {
        if (this.razaSeleccionada !== null)
            return true;
        if (`${this.personajeCreacion?.Nombre ?? ''}`.trim().length > 0)
            return true;
        if (this.estadoFlujo.pasoActual !== 'raza')
            return true;
        return false;
    }

    private resolverPasoPersistible(paso: StepNuevoPersonaje): StepNuevoPersonaje {
        return this.normalizarPasoRestaurado(
            paso,
            this.razaSeleccionada,
            this.personajeCreacion,
            this.estadoFlujo.caracteristicasGeneradas === true
        );
    }

    private normalizarPasoRestaurado(
        paso: StepNuevoPersonaje,
        razaSeleccionada: Raza | null = this.razaSeleccionada,
        personaje: Personaje | null = this.personajeCreacion,
        caracteristicasGeneradas: boolean = this.estadoFlujo.caracteristicasGeneradas === true
    ): StepNuevoPersonaje {
        if (!razaSeleccionada || toNumber(personaje?.Raza?.Id) <= 0)
            return 'raza';

        const pasoNormalizado: StepNuevoPersonaje = (
            paso === 'basicos'
            || paso === 'plantillas'
            || paso === 'ventajas'
            || paso === 'clases'
            || paso === 'habilidades'
            || paso === 'conjuros'
            || paso === 'dotes'
        ) ? paso : 'raza';

        if (pasoNormalizado === 'raza')
            return 'basicos';

        if (!caracteristicasGeneradas && this.pasoRequiereCaracteristicasGeneradas(pasoNormalizado))
            return 'basicos';

        return pasoNormalizado;
    }

    private pasoRequiereCaracteristicasGeneradas(paso: StepNuevoPersonaje): boolean {
        return paso === 'plantillas'
            || paso === 'ventajas'
            || paso === 'clases'
            || paso === 'habilidades'
            || paso === 'conjuros'
            || paso === 'dotes';
    }

    private leerStorage(key: string): string | null {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    private escribirStorage(key: string, value: string): void {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Ignorado: localStorage puede no estar disponible.
        }
    }

    private eliminarStorage(key: string): void {
        try {
            localStorage.removeItem(key);
        } catch {
            // Ignorado: localStorage puede no estar disponible.
        }
    }

    private clonarProfundo<T>(value: T): T {
        if (typeof structuredClone === 'function')
            return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    private crearEstadoFlujoBase(): EstadoFlujoNuevoPersonaje {
        const config = this.getConfigGeneradorEfectiva();
        const indiceMinimo = this.getIndexByMinimo(config.minimoSeleccionado);
        return {
            pasoActual: 'raza',
            modalCaracteristicasAbierto: false,
            caracteristicasGeneradas: false,
            generador: {
                metodo: 'tiradas',
                minimoSeleccionado: this.getMinimoByIndex(indiceMinimo),
                indiceMinimo,
                tiradasCache: this.crearTiradasCache(),
                tablasPermitidas: config.tablasPermitidas,
                tablaSeleccionada: null,
                asignaciones: this.crearAsignacionesVacias(),
                origenesAsignacion: this.crearOrigenesAsignacionVacios(),
                poolDisponible: [],
            },
            plantillas: this.crearPlantillasFlujoBase(),
            ventajas: this.crearVentajasFlujoBase(),
            habilidades: this.crearHabilidadesFlujoBase(),
            conjuros: this.crearConjurosFlujoBase(),
        };
    }

    private crearPlantillasFlujoBase(): PlantillasFlujoState {
        return {
            disponibles: [],
            seleccionadas: [],
            confirmadasIds: [],
            otorgadasRazaIds: [],
            otorgadasRazaPendientes: [],
            retornoFinNivelPendiente: false,
            tipoCriaturaSimulada: {
                Id: toNumber(this.personajeCreacion?.Tipo_criatura?.Id),
                Nombre: `${this.personajeCreacion?.Tipo_criatura?.Nombre ?? '-'}`,
            },
            licantropiaActiva: false,
            heredadaActiva: false,
        };
    }

    private getIdsPlantillasConfirmadasSet(): Set<number> {
        return new Set(
            (this.estadoFlujo?.plantillas?.confirmadasIds ?? [])
                .map((id) => toNumber(id))
                .filter((id) => id > 0)
        );
    }

    /** Los niveles de clase, DG y ajustes de nivel del personaje en creación (`services/utils/nivel-personaje.ts`). */
    private getPartesNivelPersonaje(plantillas?: Plantilla[] | null): PartesNivelPersonaje {
        const seleccionadas = plantillas ?? this.estadoFlujo.plantillas.seleccionadas;
        return {
            nivelesClase: this.getNivelClasesActual(),
            // Con 1 DG racial y algún nivel de clase, ese DG no cuenta (Guía del DM, pág. 172).
            dgsRaza: this.dgsRacialesEfectivos(),
            dgsPlantillas: dgsDePlantillas(seleccionadas),
            ajusteRaza: toNumber(this.razaDelCuerpo?.Ajuste_nivel),
            ajustePlantillas: ajusteDePlantillas(seleccionadas),
            ajusteSubtipos: this.getAjusteSubtiposActual(),
            // Un PNJ avanzado por DG: los aumentos de sus DG añadidos sí le tocan (MM, pág. 291).
            dgsRazaBase: this.razaSeleccionada?.Avance?.Dgs_base ?? null,
            nivelesSinAvance: nivelesSinAvance(this.clasesDelDesglose()),
            nivelesDeLinea: nivelesDeLinea(this.clasesDelDesglose()),
        };
    }

    /** Los subtipos del personaje en el catálogo de subtipos (con su `Oficial`, su manual y su ajuste de nivel). */
    subtiposDelPersonajeEnElCatalogo(): SubtipoResumen[] {
        const porId = new Map(this.catalogoSubtipos.map((subtipo) => [toNumber(subtipo?.Id), subtipo]));
        return ((this.personajeCreacion?.Identidad_propia ?? this.personajeCreacion)?.Subtipos ?? [])
            .map((subtipo) => porId.get(toNumber(subtipo?.Id)))
            .filter((subtipo): subtipo is SubtipoResumen => !!subtipo);
    }

    /** El ajuste de nivel de los subtipos del personaje, del catálogo de subtipos (como la API). */
    private getAjusteSubtiposActual(): number {
        return this.subtiposDelPersonajeEnElCatalogo().reduce((acc, subtipo) => acc + toNumber(subtipo?.Ajuste_nivel), 0);
    }

    private crearVentajasFlujoBase(): VentajasFlujoState {
        return {
            catalogoVentajas: [],
            catalogoDesventajas: [],
            catalogoHabilidades: [],
            catalogoHabilidadesCustom: [],
            catalogoIdiomas: [],
            seleccionVentajas: [],
            seleccionDesventajas: [],
            puntosDisponibles: 0,
            puntosGastados: 0,
            puntosRestantes: 0,
            hayDeficit: false,
            pendientesOro: [],
            bonosHabilidades: {},
            baseCaracteristicas: null,
            baseRaciales: [],
            baseIdiomas: [],
        };
    }

    /**
     * La sesión de habilidades de un borrador con las claves de ahora (`habilidad-clave.ts`): los de antes guardaban las
     * habilidades de clase temporales y los rangos iniciales por su id solo, que pasa a las habilidades con ese id.
     */
    private normalizarClavesSesionHabilidades(flujo: HabilidadesFlujoState): HabilidadesFlujoState {
        const habilidades = flujo.origen === 'companero_dg' && Array.isArray(flujo.habilidadesCompanero)
            ? flujo.habilidadesCompanero
            : this.personajeCreacion.Habilidades;
        const rangosIniciales: Record<ClaveHabilidad, number> = {};
        Object.entries(flujo.rangosIniciales ?? {}).forEach(([referencia, rangos]) =>
            clavesDeReferenciaGuardada(referencia, habilidades).forEach((clave) => rangosIniciales[clave] = toNumber(rangos)));
        return {
            ...flujo,
            classSkillTemporales: Array.from(new Set((flujo.classSkillTemporales ?? [])
                .flatMap((referencia) => clavesDeReferenciaGuardada(referencia, habilidades)))),
            rangosIniciales,
        };
    }

    private crearHabilidadesFlujoBase(): HabilidadesFlujoState {
        return {
            activa: false,
            origen: null,
            returnStep: null,
            puntosTotales: 0,
            puntosRestantes: 0,
            nivelPersonajeReferencia: 0,
            classSkillTemporales: [],
            rangosIniciales: {},
        };
    }

    private crearConjurosFlujoBase(): ConjurosFlujoState {
        return {
            activa: false,
            indiceEntradaActual: 0,
            returnStep: 'dotes',
            entradas: [],
            avisos: [],
        };
    }

    private crearTiradasCache(): number[][] {
        return Array.from(
            { length: FILAS_TIRADAS },
            () => Array.from({ length: MAX_TABLAS * TIRADAS_POR_TABLA }, () => 0)
        );
    }

    private crearAsignacionesVacias(): AsignacionCaracteristicas {
        return {
            Fuerza: null,
            Destreza: null,
            Constitucion: null,
            Inteligencia: null,
            Sabiduria: null,
            Carisma: null,
        };
    }

    private crearOrigenesAsignacionVacios(): Record<CaracteristicaKey, number | null> {
        return {
            Fuerza: null,
            Destreza: null,
            Constitucion: null,
            Inteligencia: null,
            Sabiduria: null,
            Carisma: null,
        };
    }

    private asegurarTiradasPorIndice(index: number): void {
        const seguro = Math.max(0, Math.min(FILAS_TIRADAS - 1, index));
        const fila = this.estadoFlujo.generador.tiradasCache[seguro];
        if (fila[0] !== 0) {
            return;
        }

        const minimo = this.getMinimoByIndex(seguro);
        for (let i = 0; i < MAX_TABLAS * TIRADAS_POR_TABLA; i++) {
            fila[i] = this.randomInt(minimo, 18);
        }
    }

    private getMinimoByIndex(index: number): number {
        return this.normalizarMinimo(MIN_TIRADA + index);
    }

    private getIndexByMinimo(minimo: number): number {
        const normalizado = this.normalizarMinimo(minimo);
        return normalizado - MIN_TIRADA;
    }

    private normalizarMinimo(minimo: number): number {
        return Math.max(MIN_TIRADA, Math.min(MAX_TIRADA, minimo));
    }

    private normalizarTablasPermitidas(tablas: number): number {
        const normalizadas = Math.trunc(tablas);
        if (!Number.isFinite(normalizadas)) {
            return DEFAULT_TABLAS;
        }
        return Math.max(MIN_TABLAS, Math.min(MAX_TABLAS, normalizadas));
    }

    private normalizarRestriccionCampanaGenerador(
        restriccion: { tiradaMinimaCaracteristica?: number | null; maxTablasDadosCaracteristicas?: number | null; }
    ): GeneradorCampanaRestriccionNormalizada {
        const minimo = toNumberOrNull(restriccion.tiradaMinimaCaracteristica);
        const tablas = toNumberOrNull(restriccion.maxTablasDadosCaracteristicas);
        return {
            minimoSeleccionado: minimo === null ? null : this.normalizarMinimo(minimo),
            tablasPermitidas: tablas === null ? null : this.normalizarTablasPermitidas(tablas),
        };
    }

    private normalizarTablaSeleccionada(tabla: number): number | null {
        const normalizada = Math.trunc(tabla);
        if (!Number.isFinite(normalizada)) {
            return null;
        }

        return normalizada >= MIN_TABLAS && normalizada <= this.estadoFlujo.generador.tablasPermitidas
            ? normalizada
            : null;
    }

    private normalizarTablaConFallback(tabla: number): number {
        const normalizada = Math.trunc(tabla);
        if (!Number.isFinite(normalizada)) {
            return MIN_TABLAS;
        }
        return Math.max(MIN_TABLAS, Math.min(MAX_TABLAS, normalizada));
    }

    private esCuestionarioAutoGeneradorValido(input: GeneradorAutoCuestionario | null | undefined): input is GeneradorAutoCuestionario {
        if (!input)
            return false;
        return !!input.q1 && !!input.q2 && !!input.q3;
    }

    private getRankingCaracteristicasAutoGenerador(score: GeneradorAutoScore): CaracteristicaKey[] {
        return [...CARACTERISTICAS].sort((a, b) => {
            const scoreA = toNumber(score[a]);
            const scoreB = toNumber(score[b]);
            const modA = this.getModRacialGenerador(a);
            const modB = this.getModRacialGenerador(b);
            if (scoreB !== scoreA)
                return scoreB - scoreA;
            if (modB !== modA)
                return modB - modA;
            return CARACTERISTICAS.indexOf(a) - CARACTERISTICAS.indexOf(b);
        });
    }

    private getRecomendacionAutoDesdeScore(
        score: GeneradorAutoScore,
        ranking: CaracteristicaKey[]
    ): GeneradorAutoRecomendacion | null {
        const top1 = ranking[0];
        const top2 = ranking[1];
        const top3 = ranking[2];
        if (!top1 || !top2 || !top3)
            return null;

        const directa = this.getRecomendacionBaseAuto(top1, top2);
        const inversa = directa ? null : this.getRecomendacionBaseAuto(top2, top1);
        const base = directa ?? inversa ?? GENERADOR_AUTO_RECOMENDACIONES_FALLBACK[top1];
        if (!base)
            return null;

        const clases: [GeneradorAutoClaseRecomendada, GeneradorAutoClaseRecomendada] = [...base.clases];
        let afinadaPorTop3 = false;
        const scoreTop2 = toNumber(score[top2]);
        const scoreTop3 = toNumber(score[top3]);
        if (Math.abs(scoreTop2 - scoreTop3) <= GENERADOR_AUTO_RECOMENDACION_UMBRAL_TOP3) {
            const afinidadPrimera = this.getAfinidadClaseConTop3Auto(clases[0], top3);
            const afinidadSegunda = this.getAfinidadClaseConTop3Auto(clases[1], top3);
            if (afinidadSegunda > afinidadPrimera) {
                const temp = clases[0];
                clases[0] = clases[1];
                clases[1] = temp;
                afinadaPorTop3 = true;
            }
        }

        return {
            clases,
            explicacion: base.explicacion,
            explicacionKey: base.explicacionKey,
            top1,
            top2,
            top3,
            afinadaPorTop3,
        };
    }

    private getRecomendacionBaseAuto(
        topA: CaracteristicaKey,
        topB: CaracteristicaKey
    ): GeneradorAutoRecomendacionBase | null {
        const key = `${topA}_${topB}` as GeneradorAutoComboKey;
        return GENERADOR_AUTO_RECOMENDACIONES_POR_COMBO[key] ?? null;
    }

    private getAfinidadClaseConTop3Auto(claseNombre: string, top3: CaracteristicaKey): number {
        const normalizado = normalizarTexto(claseNombre);
        const afinidades = GENERADOR_AUTO_AFINIDAD_CLASES[normalizado] ?? [];
        return afinidades.includes(top3) ? 1 : 0;
    }

    private crearScoreAutoVacio(): GeneradorAutoScore {
        return {
            Fuerza: 0,
            Destreza: 0,
            Constitucion: 0,
            Inteligencia: 0,
            Sabiduria: 0,
            Carisma: 0,
        };
    }

    private aplicarDeltaScoreAuto(
        score: GeneradorAutoScore,
        delta: Partial<Record<CaracteristicaKey, number>> | null | undefined
    ): void {
        if (!delta)
            return;
        CARACTERISTICAS.forEach((key) => {
            const actual = toNumber(score[key]);
            const extra = toNumber(delta[key]);
            score[key] = actual + extra;
        });
    }

    private aplicarRespuestaQ2Auto(
        score: GeneradorAutoScore,
        q1: GeneradorAutoRespuestaQ1 | undefined,
        q2: GeneradorAutoRespuestaQ2
    ): void {
        if (q2 === 'delante') {
            this.aplicarDeltaScoreAuto(score, { Constitucion: 5 });
            if (q1 === 'acero_musculo')
                this.aplicarDeltaScoreAuto(score, { Fuerza: 2 });
            else if (q1 === 'fe_naturaleza_espiritu')
                this.aplicarDeltaScoreAuto(score, { Sabiduria: 2 });
            else if (q1 === 'labia_presencia')
                this.aplicarDeltaScoreAuto(score, { Carisma: 1, Fuerza: 1 });
            return;
        }

        if (q2 === 'primera_segunda_linea') {
            this.aplicarDeltaScoreAuto(score, { Constitucion: 2 });
            if (q1 === 'rapidez_precision')
                this.aplicarDeltaScoreAuto(score, { Destreza: 3 });
            else if (q1 === 'acero_musculo')
                this.aplicarDeltaScoreAuto(score, { Fuerza: 3 });
            else if (q1 === 'magia_arcana')
                this.aplicarDeltaScoreAuto(score, { Destreza: 1, Inteligencia: 2 });
            return;
        }

        if (q2 === 'atras_control_apoyo') {
            this.aplicarDeltaScoreAuto(score, { Constitucion: 1 });
            if (q1 === 'magia_arcana')
                this.aplicarDeltaScoreAuto(score, { Inteligencia: 3 });
            else if (q1 === 'fe_naturaleza_espiritu')
                this.aplicarDeltaScoreAuto(score, { Sabiduria: 3 });
            else if (q1 === 'rapidez_precision')
                this.aplicarDeltaScoreAuto(score, { Destreza: 3 });
            else if (q1 === 'labia_presencia')
                this.aplicarDeltaScoreAuto(score, { Carisma: 3 });
            return;
        }

        if (q2 === 'evitar_contacto') {
            this.aplicarDeltaScoreAuto(score, { Destreza: 4, Inteligencia: 1 });
        }
    }

    private aplicarRespuestaQ4Auto(
        score: GeneradorAutoScore,
        q1: GeneradorAutoRespuestaQ1 | undefined,
        q4: GeneradorAutoRespuestaQ4
    ): void {
        if (q4 === 'acierto') {
            if (q1 === 'acero_musculo')
                this.aplicarDeltaScoreAuto(score, { Fuerza: 4 });
            else if (q1 === 'rapidez_precision')
                this.aplicarDeltaScoreAuto(score, { Destreza: 4 });
            else
                this.aplicarDeltaScoreAuto(score, { Fuerza: 2, Destreza: 2 });
            return;
        }

        if (q4 === 'potencia_conjuros') {
            if (q1 === 'magia_arcana')
                this.aplicarDeltaScoreAuto(score, { Inteligencia: 4 });
            else if (q1 === 'fe_naturaleza_espiritu')
                this.aplicarDeltaScoreAuto(score, { Sabiduria: 4 });
            else if (q1 === 'labia_presencia')
                this.aplicarDeltaScoreAuto(score, { Carisma: 4 });
            else
                this.aplicarDeltaScoreAuto(score, { Inteligencia: 2, Sabiduria: 2 });
            return;
        }

        const deltaMap: Record<'aguante' | 'percepcion' | 'social', Partial<Record<CaracteristicaKey, number>>> =
            GENERADOR_AUTO_SCORING_RULES.q4;
        if (q4 === 'aguante' || q4 === 'percepcion' || q4 === 'social')
            this.aplicarDeltaScoreAuto(score, deltaMap[q4]);
    }

    private getOpcionPreferidaQ2(q1?: GeneradorAutoRespuestaQ1): GeneradorAutoRespuestaQ2 {
        if (!q1)
            return 'primera_segunda_linea';
        if (q1 === 'acero_musculo')
            return 'delante';
        if (q1 === 'rapidez_precision')
            return 'primera_segunda_linea';
        if (q1 === 'labia_presencia')
            return 'atras_control_apoyo';
        return 'atras_control_apoyo';
    }

    private getOpcionPreferidaQ3(q1?: GeneradorAutoRespuestaQ1): GeneradorAutoRespuestaQ3 {
        if (!q1)
            return 'social';
        if (q1 === 'labia_presencia')
            return 'social';
        if (q1 === 'magia_arcana' || q1 === 'voluntad_psionica')
            return 'investigar';
        if (q1 === 'fe_naturaleza_espiritu')
            return 'explorar';
        if (q1 === 'rapidez_precision')
            return 'manitas';
        return 'explorar';
    }

    private ordenarOpcionesConPreferida<T>(base: T[], preferida: T): T[] {
        const resto = base.filter((item) => item !== preferida);
        return [preferida, ...resto];
    }

    private seleccionarMejorTablaAutoGenerador(
        tablasDisponibles: number[],
        rankingActivas: CaracteristicaKey[]
    ): number | null {
        const evaluadas = tablasDisponibles.map((tabla) => {
            const tiradas = this.getTiradasTabla(tabla);
            const total = tiradas.reduce((acc, valor) => acc + toNumber(valor), 0);
            const maximo = tiradas.reduce((acc, valor) => Math.max(acc, toNumber(valor)), 0);
            const utilidad = this.calcularUtilidadTablaAutoGenerador(tiradas, rankingActivas);
            return { tabla, total, maximo, utilidad };
        });

        evaluadas.sort((a, b) => {
            if (b.total !== a.total)
                return b.total - a.total;
            if (b.maximo !== a.maximo)
                return b.maximo - a.maximo;
            if (b.utilidad !== a.utilidad)
                return b.utilidad - a.utilidad;
            return a.tabla - b.tabla;
        });

        return evaluadas[0]?.tabla ?? null;
    }

    private calcularUtilidadTablaAutoGenerador(
        tiradasTabla: number[],
        rankingActivas: CaracteristicaKey[]
    ): number {
        const valoresOrdenados = [...tiradasTabla]
            .map((valor) => toNumber(valor))
            .sort((a, b) => b - a);
        const limite = Math.min(valoresOrdenados.length, rankingActivas.length);
        let utilidad = 0;
        for (let i = 0; i < limite; i++) {
            const caracteristica = rankingActivas[i];
            const peso = GENERADOR_AUTO_PESOS_POR_POSICION[i] ?? 0;
            const valorFinal = valoresOrdenados[i] + this.getModRacialGenerador(caracteristica);
            utilidad += valorFinal * peso;
        }
        return utilidad;
    }

    private getModRacialGenerador(caracteristica: CaracteristicaKey): number {
        return toNumber(this.personajeCreacion?.Raza?.Modificadores?.[caracteristica]);
    }

    private persistirConfigGenerador(): void {
        if (!this.userSettingsSvc)
            return;

        const payload: Pick<NuevoPersonajeGeneradorConfig, 'minimoSeleccionado' | 'tablasPermitidas'> = {
            minimoSeleccionado: this.generadorConfigBase.minimoSeleccionado,
            tablasPermitidas: this.generadorConfigBase.tablasPermitidas,
        };
        this.userSettingsSvc.saveGeneradorConfig(payload).catch(() => {
            // Si falla la escritura remota, mantenemos la configuración actual en memoria.
        });
    }

    private aplicarConfigGeneradorEfectiva(options?: { forceReset?: boolean; preservarRepartoCompatible?: boolean; }): void {
        const config = this.getConfigGeneradorEfectiva();
        const minimoPrevio = this.estadoFlujo.generador.minimoSeleccionado;
        const indicePrevio = this.estadoFlujo.generador.indiceMinimo;
        const tablasPrevias = this.estadoFlujo.generador.tablasPermitidas;
        const indiceMinimo = this.getIndexByMinimo(config.minimoSeleccionado);
        const minimoNormalizado = this.getMinimoByIndex(indiceMinimo);
        const configuracionSinCambios = minimoPrevio === minimoNormalizado
            && tablasPrevias === config.tablasPermitidas;

        this.estadoFlujo.generador.minimoSeleccionado = minimoNormalizado;
        this.estadoFlujo.generador.indiceMinimo = indiceMinimo;
        this.estadoFlujo.generador.tablasPermitidas = config.tablasPermitidas;
        this.asegurarTiradasPorIndice(indiceMinimo);

        if (options?.forceReset) {
            this.resetearGeneradorCaracteristicas();
            return;
        }

        if (configuracionSinCambios)
            return;

        if (options?.preservarRepartoCompatible
            && this.puedePreservarRepartoGenerador(indicePrevio, indiceMinimo, config.tablasPermitidas)) {
            return;
        }

        this.resetearGeneradorCaracteristicas();
    }

    private puedePreservarRepartoGenerador(indicePrevio: number, indiceNuevo: number, tablasPermitidasNuevas: number): boolean {
        // Una serie fija no depende de la tirada mínima ni de las tablas.
        if (esMetodoFijo(this.MetodoGenerador))
            return true;

        if (indicePrevio !== indiceNuevo)
            return false;

        const tablaSeleccionada = this.estadoFlujo.generador.tablaSeleccionada;
        if (tablaSeleccionada === null)
            return !this.generadorTieneRepartoEnCurso();

        return tablaSeleccionada >= 1 && tablaSeleccionada <= tablasPermitidasNuevas;
    }

    private generadorTieneRepartoEnCurso(): boolean {
        if (this.estadoFlujo.generador.tablaSeleccionada !== null)
            return true;

        if ((this.estadoFlujo.generador.poolDisponible?.length ?? 0) > 0)
            return true;

        return CARACTERISTICAS.some((key) => {
            if (this.esCaracteristicaPerdida(key))
                return false;
            return this.estadoFlujo.generador.asignaciones[key] !== null;
        });
    }

    private getConfigGeneradorEfectiva(): { minimoSeleccionado: number; tablasPermitidas: number; } {
        return {
            minimoSeleccionado: this.restriccionCampanaGenerador?.minimoSeleccionado ?? this.generadorConfigBase.minimoSeleccionado,
            tablasPermitidas: this.restriccionCampanaGenerador?.tablasPermitidas ?? this.generadorConfigBase.tablasPermitidas,
        };
    }

    private getConfigGeneradorDefault(): { minimoSeleccionado: number; tablasPermitidas: number; } {
        return {
            minimoSeleccionado: DEFAULT_TIRADA,
            tablasPermitidas: DEFAULT_TABLAS,
        };
    }

    /**
     * `niveles` del alta (`services/utils/niveles-creacion.ts`): el orden en que se tomaron sus niveles, la tirada de cada
     * DG de clase (`dados`, los de la tirada de PG elegida) y lo que se eligió en cada uno y se sabe por su origen. `null`
     * si no hay un orden que cuadre con sus clases (un borrador de antes): la API los guarda entonces sin orden.
     */
    getNivelesParaGuardar(
        progresionLanzador: PersonajeProgresionLanzadorDto | null | undefined,
        dados: DadoDeGolpe[] | null | undefined
    ): PersonajeCreateNivelDto[] | null {
        return construirNivelesCreacion({
            orden: this.personajeCreacion?.Orden_niveles,
            clases: this.clasesDelDesglose().map(({ id, nombre, nivel }) => ({ id, nombre, nivel })),
            dados,
            aumentosLanzador: progresionLanzador?.selecciones,
        });
    }

    // --- La subida de nivel (roadmap de sesiones, fase 4) -----------------------------------------------------------------

    /**
     * Prepara el motor para subir un nivel a un personaje guardado (`SubirNivelComponent`, con su propia instancia de este
     * servicio): el `Personaje` de su ficha (`PersonajeService.fichaDeApi`) y los contadores desde los niveles de su
     * `entrada` (`GET /personajes/{id}/sesiones/{numero}`). Los catálogos se cargan antes, como en la creación.
     * - Lo ya concedido (las dotes de nivel y de la raza, los incrementos cada 4, los idiomas iniciales) se cuenta como en
     *   la creación, con lo que tiene ahora: el siguiente nivel solo pide lo suyo.
     * - Las clases cerradas por multiclase (paladín, monje), con el orden real: una restringida a la que siguió otra clase
     *   con el orden conocido. Los niveles de las fichas de antes (`ordenConocido: false`) se dan por cumplidos.
     * - La base de las características: la puntuación final menos lo que suman la raza, las plantillas, las dotes y las
     *   aptitudes (lo que el motor vuelve a calcular); los incrementos de antes quedan en ella.
     * - La clase de cada conjuro conocido, de la `entrada` (la ficha no la trae).
     */
    iniciarSubidaDesdeFicha(datos: DatosSubidaDesdeFicha): void {
        this.reiniciar();
        const ficha = this.clonarProfundo(datos.personaje);
        this.personajeCreacion = { ...this.crearPersonajeBase(), ...ficha } as Personaje;
        this.caVariosDeLaRaza = null;
        this.desvioDeArmaduraNatural = 0;
        const pj = this.personajeCreacion;
        // La ficha no dice las especialidades que admite cada habilidad: sin ellas, los rangos de una (la segunda Artesanía) se
        // apuntarían sin la suya y se perderían al guardar.
        pj.Habilidades = (pj.Habilidades ?? []).map((habilidad) => this.conSusEspecialidades(habilidad));
        // Las sortílegas de sus dotes las calcula la API al leer: ni se guardan ni quitan sitio a las de un rasgo.
        pj.Sortilegas = sortilegasSinLasDeLasDotes(pj.Sortilegas, pj.DotesContextuales);
        const niveles = datos.entrada?.niveles ?? [];
        // Con lo que se eligió en cada nivel: la corrección evalúa con ello las dotes en su nivel y reparte los rangos.
        pj.Orden_niveles = ordenDeNivelesDeLaEntrada(niveles);
        this.ordenConocidoNiveles = niveles.map((n) => (n as any)?.ordenConocido !== false);
        // Los aumentos de clase moldeadora elegidos, de la entrada (como los de lanzador).
        pj.ProgresionMoldeador = normalizarProgresionMoldeador(datos.entrada?.progresionMoldeador ?? ficha.ProgresionMoldeador);
        pj.ConjurosAdicionales = normalizarConjurosAdicionales(datos.entrada?.conjurosAdicionales ?? ficha.ConjurosAdicionales);
        // Su formación guardada (los moldeados con su esencia y la esencia de sus receptáculos): cuenta en el total de sus
        // resistencias como en la creación (E6 de la revisión del máster de la 8y).
        this.formacionParaResistencias = datos.entrada?.incarnum ? this.clonarProfundo(datos.entrada.incarnum) : null;
        // Las que mantiene sin sus prerrequisitos como homebrew: no cuentan para las dotes excluyentes.
        this.dotesMantenidasComoHomebrew = new Set((datos.entrada?.decisionesHomebrew ?? [])
            .filter((d) => d?.tipo === 'requisitos_dote').map((d) => toInt(d?.idElemento)).filter((id) => id > 0));
        this.razaSeleccionada = this.clonarProfundo(datos.raza ?? (pj.Raza as Raza) ?? null);
        this.razaBaseSeleccionadaCompleta = this.clonarProfundo(datos.razaBase ?? null);
        if (pj.Cuerpo)
            pj.Cuerpo = cuerpoConSuRaza(pj.Cuerpo, this.clonarProfundo(datos.cuerpo ?? null));
        const plantillas = this.clonarProfundo(datos.plantillas ?? []).map((p) => plantillaConLoQueTiene(p, pj.Raciales));
        this.estadoFlujo.plantillas.seleccionadas = plantillas;
        this.estadoFlujo.plantillas.confirmadasIds = plantillas.map((p) => toInt(p?.Id)).filter((id) => id > 0);
        this.plantillasConDotesDecididas = new Set(this.estadoFlujo.plantillas.confirmadasIds);
        this.estadoFlujo.caracteristicasGeneradas = true;

        // La clase de cada conjuro conocido, de la entrada, y la dote que lo da (Conocimiento de conjuros; tanda 4b).
        const clasePorConjuro = new Map<number, { idClase: number; idDote: number; }[]>();
        (datos.entrada?.colecciones?.conjurosConocidos ?? []).filter((c) => !c.copiado && toInt(c.idClase) > 0)
            .forEach((c) => clasePorConjuro.set(toInt(c.idConjuro), [...(clasePorConjuro.get(toInt(c.idConjuro)) ?? []),
                { idClase: toInt(c.idClase), idDote: Math.max(0, toInt(c.idDote)) }]));
        pj.Conjuros = (pj.Conjuros ?? []).flatMap((conjuro) => {
            const clases = (clasePorConjuro.get(toInt(conjuro?.Id)) ?? [])
                .map(({ idClase, idDote }) => ({ nombre: this.claseDelCatalogo(idClase)?.Nombre, idDote }))
                .filter((c): c is { nombre: string; idDote: number; } => !!c.nombre);
            return clases.length < 1 ? [conjuro] : clases.map(({ nombre, idDote }) =>
                ({ ...conjuro, Clase_origen: nombre, Origen_clase: nombre, ...(idDote > 0 ? { Id_dote: idDote } : {}) } as Conjuro));
        });

        // Lo ya concedido: se registra lo que le toca con lo que tiene y se descarta (ya lo eligió).
        const alternativas = idsDeAlternativas(pj.Raciales);
        this.racialesElegidosPorProgresion = this.copiarRaciales((pj.Raciales ?? []).filter((racial) => alternativas.has(toInt(racial?.Id))));
        this.marcarProgresionRacialConcedida();
        this.registrarDotesPendientesPorRazaExtras('');
        this.registrarDotesPendientesPorProgresion('');
        this.registrarAumentosPendientesPorProgresion('');
        this.dotesPendientes = [];
        this.aumentosPendientesCaracteristica = [];
        this.idiomasInicialesConcedidos = true;
        this.dgRacialSinClasesRepartido = this.getNivelClasesActual() < 1;
        // Su lanzamiento racial ya lo tiene (lo eligió al crearlo o con su último nivel de dragón): su nivel ya suma al de su
        // clase y no se vuelve a elegir con el siguiente nivel (*Draconomicón*, pág. 24); solo lo que suba un nivel de dragón.
        const racial = this.lanzamientoRacialActual();
        if (racial?.clase) {
            this.incrementarBonusNivelLanzadorClase(racial.clase.Nombre, racial.nivel);
            this.nivelLanzamientoRacialAplicado = racial.nivel;
        }
        // Los rangos de los DG adicionales que ya tenía su compañero ya están repartidos: al subir, solo los de los nuevos.
        this.dgsCompaneroRepartidos = Math.max(0, toInt((pj.Companeros ?? [])[0]?.Dg_adi));
        this.rangosDelCompaneroRepartidos = false;
        this.rangosDeLaMonturaRepartidos = false;
        this.conSuTipoDePrerrequisitos((pj.Companeros ?? [])[0]);

        // Las clases cerradas por multiclase, con el orden real (sin contar las que no la cierran).
        const libres = new Set((this.razaSeleccionada?.Clases_multiclase_libre ?? []).map((libre) => toInt(libre?.Id)));
        niveles.forEach((nivel, i) => {
            const clase = this.claseDelCatalogo(nivel?.idClase);
            if (!clase?.Multiclase_restringida || libres.has(toInt(clase.Id)) || niveles.findIndex((n) => toInt(n.idClase) === toInt(clase.Id)) !== i)
                return;
            const contexto = this.contextoCompatibles(niveles.map((n) => toInt(n.idClase)));
            const laCierra = (idClase: number) => idClase !== toInt(clase.Id) && !esClaseCompatibleConRestringida(clase, idClase, contexto);
            if (niveles.slice(i + 1).some((n) => laCierra(toInt(n.idClase)) && (n as any).ordenConocido !== false)
                || (datos.nivelesPerdidos ?? []).some((p) => laCierra(toInt(p.idClase)) && p.ordenConocido !== false
                    && (p.clasesAnteriores ?? []).map((c) => toInt(c)).includes(toInt(clase.Id))))
                this.clasesCerradasPorMulticlase.add(normalizarTexto(clase.Nombre));
        });

        // El lanzador: las selecciones de los aumentos y lo que suman a cada clase. Las de una ex clase que pierde su magia
        // no suman (el ex hospitalario, El divino completo, pág. 48: la ficha de la API tampoco las cuenta).
        const exSinMagia = new Set((ficha.desgloseClases ?? [])
            .filter((c) => c?.Ex?.Pierde_magia === true)
            .map((c) => normalizarTexto(c?.Nombre ?? '')));
        this.progresionLanzadorSelecciones = this.normalizarSeleccionesProgresionLanzadorBorrador(datos.entrada?.progresionLanzador?.selecciones);
        this.progresionLanzadorSelecciones.forEach((seleccion) => {
            const objetivo = this.claseDelCatalogo(seleccion.idClaseObjetivo);
            const aplicada = this.claseDelCatalogo(seleccion.idClaseAplicada);
            if (objetivo && !(aplicada && exSinMagia.has(normalizarTexto(aplicada.Nombre)))
                && aumentoSubeTabla(this.catalogoClases, seleccion))
                this.incrementarBonusNivelLanzadorClase(objetivo.Nombre, 1);
        });

        // Lo que ya tomó de las tablas de sus clases (los ids internos de las dotes y aptitudes, para los opcionales) y de
        // qué clase es cada habilidad (el coste en la multiclase).
        const idsDotes = new Set((pj.DotesContextuales ?? []).map((d) => toInt(d?.Dote?.Id)));
        const idsEspeciales = new Set((pj.Claseas ?? []).map((e) => toInt(e?.Id)));
        this.leyendoFichaGuardada = true;
        (pj.desgloseClases ?? []).forEach((entrada) => {
            const clase = this.obtenerClaseDeDesglose(entrada);
            if (!clase)
                return;
            for (let nivel = 1; nivel <= toInt(entrada?.Nivel); nivel++) {
                const detalle = this.obtenerDetalleNivelClase(clase, nivel);
                (detalle?.Dotes ?? []).filter((d) => idsDotes.has(toInt(d?.Dote?.Id)))
                    .forEach((d) => this.registrarIdInternoDote(clase, toInt(d?.Id_interno)));
                (detalle?.Especiales ?? []).filter((e) => idsEspeciales.has(toInt((e?.Especial as any)?.Id))
                    || idsEspeciales.has(toInt(this.especialSustituto(toInt((e?.Especial as any)?.Id))?.Id)))
                    .forEach((e) => this.registrarIdInternoEspecial(clase, toInt(e?.Id_interno)));
            }
            this.aplicarHabilidadesPrimerNivelClase(clase);
            // Las de clase de sus niveles de sustitución, para el máximo de rangos (D14).
            for (let nivel = 1; nivel <= toInt(entrada?.Nivel); nivel++)
                this.aplicarHabilidadesDeSustitucion(this.sustitucionDelNivelDeClase(clase, nivel));
        });
        this.leyendoFichaGuardada = false;

        // La base de las características: la final menos lo que suma lo que el motor vuelve a calcular.
        const finales = {} as Record<CaracteristicaKey, number>;
        CARACTERISTICAS.forEach((key) => finales[key] = toNumber((pj as Record<string, any>)[key]));
        this.estadoFlujo.ventajas.baseCaracteristicas = { ...finales };
        pj.Identidad_propia = this.identidadPropiaDeLaFicha();
        // Sin lo que ya le dio la progresión, que se vuelve a aplicar con sus niveles de cada momento.
        this.estadoFlujo.ventajas.baseRaciales = rasgosSinLaProgresion(this.reconstruirBaseRacialesDesdeBorrador(), this.razaDelCuerpo?.Raciales ?? []);
        this.estadoFlujo.ventajas.baseIdiomas = this.reconstruirBaseIdiomasDesdeBorrador();
        this.recalcularEfectosConservandoVentajas();
        const base = this.estadoFlujo.ventajas.baseCaracteristicas!;
        CARACTERISTICAS.forEach((key) => {
            const suma = (pj.CaracteristicasVarios?.[key] ?? []).reduce((acc, mod) => acc + toNumber(mod?.valor), 0);
            base[key] = this.esCaracteristicaPerdida(key) ? 0 : finales[key] - suma;
        });
        this.aplicarCaracteristicasFinalesDesdeBase();

        this.nivelEnCurso = null;
        this.estadoFlujo.pasoActual = 'clases';
    }

    /** Las elecciones apuntadas en el nivel que se está tomando (el último del orden). */
    getEleccionesDelNivelEnCurso(): PersonajeCreateNivelEleccionDto[] {
        return (nivelDelOrden(this.personajeCreacion?.Orden_niveles, this.nivelEnCurso)?.elecciones ?? []).map((e) => ({ ...e }));
    }

    /** El nivel que se está tomando (`null` sin ninguno). */
    getNivelEnCurso(): RefNivelTomado | null {
        return this.nivelEnCurso ? { ...this.nivelEnCurso } : null;
    }

    /**
     * El intercambio de un conjuro conocido en el nivel en curso (MJ p. 28 y 43-44), si la clase lo tiene en ese nivel
     * (`Conjuros.Intercambio`): los conocidos de antes de este nivel que puede olvidar (de un nivel al menos `Margen` por
     * debajo del más alto que lanza) y, para cada nivel de conjuro, los que puede aprender en su lugar (de su lista, que no
     * conozca). `null` si no toca.
     */
    getIntercambioConjurosDelNivel(): IntercambioConjurosNivel | null {
        const nivel = this.nivelEnCurso;
        const clase = nivel ? this.claseDelCatalogo(nivel.idClase) : null;
        const intercambio = clase?.Conjuros?.Intercambio ?? null;
        if (!clase || !nivel || !intercambio || !tocaIntercambioConjuros(intercambio, nivel.nivelClase))
            return null;
        const lanzables = this.nivelesConjuroLanzablesClase(clase, clase.Nombre);
        if (lanzables.length < 1)
            return null;
        const nivelMaximo = Math.max(...lanzables);
        const tope = nivelMaximo - Math.max(0, toInt(intercambio.Margen));
        if (tope < 0)
            return null;
        const claseNorm = normalizarTexto(clase.Nombre);
        const nivelEnLaClase = (conjuro: Conjuro): number => this.nivelDelConjuroEnSuLista(conjuro, { id: toInt(clase.Id), nombre: clase.Nombre ?? '' });
        const deEsteNivel = new Set(this.getEleccionesDelNivelEnCurso().filter((e) => e.tipo === 'conjuro').map((e) => toInt(e.idElemento)));
        const olvidables = (this.personajeCreacion.Conjuros ?? [])
            .filter((c) => esConjuroDeLaClase(c, claseNorm) && !deEsteNivel.has(toInt(c?.Id)))
            .map((c) => ({ conjuro: this.obtenerConjuroCatalogoPorId(toInt(c?.Id)) ?? c, nivel: -1 }))
            .map((o) => ({ ...o, nivel: nivelEnLaClase(o.conjuro) }))
            .filter((o) => o.nivel >= 0 && o.nivel <= tope)
            .sort((a, b) => a.nivel - b.nivel || porNombre(a.conjuro, b.conjuro));
        const conHomebrew = this.personajeCreacion.Oficial === false;
        const candidatos = (nivelConjuro: number): Conjuro[] => (this.catalogoConjuros ?? [])
            .filter((c) => (conHomebrew || c?.Oficial !== false) && this.manualesDeLaCampana?.ofrece(c) !== false && nivelEnLaClase(c) === nivelConjuro)
            .filter((c) => !this.esConjuroYaConocidoPorClase(clase.Nombre, toInt(c?.Id)))
            .sort(porNombre);
        return { clase: { id: toInt(clase.Id), nombre: clase.Nombre }, nivelMaximo, margen: toInt(intercambio.Margen), olvidables, candidatos };
    }

    /**
     * Olvida un conocido y aprende otro del mismo nivel (el intercambio), apuntando `conjuro_olvidado` (con el que entra
     * en `valor`) y el conjuro nuevo en el nivel en curso. `false` si no vale.
     */
    aplicarIntercambioConjuro(idOlvidado: number, idNuevo: number): boolean {
        const opciones = this.getIntercambioConjurosDelNivel();
        const olvidado = opciones?.olvidables.find((o) => toInt(o.conjuro?.Id) === toInt(idOlvidado));
        const nuevo = olvidado ? opciones!.candidatos(olvidado.nivel).find((c) => toInt(c?.Id) === toInt(idNuevo)) : undefined;
        if (!opciones || !olvidado || !nuevo
            || this.getEleccionesDelNivelEnCurso().some((e) => e.tipo === 'conjuro_olvidado'))
            return false;
        const claseNorm = normalizarTexto(opciones.clase.nombre);
        const indice = (this.personajeCreacion.Conjuros ?? [])
            .findIndex((c) => toInt(c?.Id) === toInt(idOlvidado) && esConjuroDeLaClase(c, claseNorm));
        if (indice < 0)
            return false;
        // El que entra por uno de más de una dote (Conocimiento de conjuros) ocupa su sitio en ella.
        const idDote = doteDelConjuro(this.personajeCreacion.Conjuros[indice]);
        this.personajeCreacion.Conjuros.splice(indice, 1);
        this.apuntarEnNivel(this.nivelEnCurso, { tipo: 'conjuro_olvidado', idElemento: toInt(idOlvidado), idExtra: opciones.clase.id, valor: toInt(idNuevo) });
        this.agregarConjuroSesionAPersonaje({
            origen: `${origenDeNivelDeClase(opciones.clase.nombre, this.nivelEnCurso!.nivelClase)} (intercambio)`,
            claseObjetivo: { id: opciones.clase.id, nombre: opciones.clase.nombre },
            nivelesPorConjuro: { [toInt(idNuevo)]: olvidado.nivel },
            nivel: this.nivelEnCurso,
            ...(idDote > 0 ? { idDote } : {}),
        } as unknown as ConjurosSesionStateEntrada, nuevo);
        return true;
    }

    // --- La corrección de la ficha (roadmap de sesiones, fase 6) -------------------------------------------------------
    // La corrección es retroactiva: lo corregido vale desde que se creó, y lo que deja de cumplirse se quita o se mantiene
    // como homebrew (dictamen del máster de Rol). El motor, hidratado como para la subida, recalcula las puntuaciones
    // desde su base, vuelve a evaluar los prerrequisitos de las dotes que tiene (cada una con lo que tenía en el nivel en
    // que la eligió, si su registro lo dice), deja elegir otra dote en el hueco de una quitada y reparte otra vez los
    // rangos, nivel a nivel, como la creación.

    /** El ajuste racial de una característica (`Modificadores` de la raza): la creación lo suma a la tirada en la base. */
    private ajusteRacialCaracteristica(key: Caracteristica): number {
        return this.esCaracteristicaPerdida(key) ? 0 : toNumber(modificadoresRaciales(this.razaSeleccionada, this.personajeCreacion.Cuerpo)?.[key]);
    }

    /**
     * La base de las características como la enseña la corrección: la tirada con los incrementos de antes, sin el ajuste
     * de la raza (el +2 a la Constitución del enano), que el motor guarda en su base y no vuelve a calcular.
     */
    getBaseCaracteristicas(): Record<Caracteristica, number> {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        return Object.fromEntries(CARACTERISTICAS.map((key) => [key, toNumber(base?.[key]) - this.ajusteRacialCaracteristica(key)])) as Record<Caracteristica, number>;
    }

    /** Corrige la base (sin la raza: `getBaseCaracteristicas`) y recalcula su puntuación (con la raza, las plantillas…). */
    corregirBaseCaracteristica(key: Caracteristica, valor: number): void {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        if (!base || !CARACTERISTICAS.includes(key) || this.esCaracteristicaPerdida(key))
            return;
        base[key] = Math.max(1, Math.trunc(toNumber(valor))) + this.ajusteRacialCaracteristica(key);
        this.aplicarCaracteristicasFinalesDesdeBase();
    }

    /** Corrige la edad y recalcula lo que depende de ella (el envejecimiento de la tabla 6-5 en las características). */
    corregirEdad(edad: number): void {
        const pj = this.personajeCreacion;
        pj.Edad = Math.max(0, Math.trunc(toNumber(edad)));
        this.recalcularEfectosConservandoVentajas();
    }

    /**
     * Vuelve a calcular lo que suman sus rasgos, sus dotes, sus plantillas y su edad (`recalcularEfectosVentajas`, el
     * recálculo de la creación) sin tocar sus ventajas: un personaje guardado las trae en su ficha, no en la selección.
     */
    private recalcularEfectosConservandoVentajas(): void {
        const ventajas = [...(this.personajeCreacion.Ventajas ?? [])];
        this.recalcularEfectosVentajas();
        this.personajeCreacion.Ventajas = ventajas;
    }

    /** Lo que se eligió en cada nivel, en su orden (una copia). */
    getOrdenNiveles(): Array<{ idClase: number; nivelClase: number; idNivelSustitucion?: number; elecciones: PersonajeCreateNivelEleccionDto[]; }> {
        return (this.personajeCreacion?.Orden_niveles ?? []).map((n) => ({
            idClase: toInt(n?.idClase), nivelClase: toInt(n?.nivelClase),
            ...(toInt(n?.idNivelSustitucion) > 0 ? { idNivelSustitucion: toInt(n?.idNivelSustitucion) } : {}),
            elecciones: (n?.elecciones ?? []).map((e) => ({ ...e })),
        }));
    }

    /**
     * El índice en `Orden_niveles` del nivel en que se eligió la dote (por su elección `dote`, la última que la tiene), si
     * se sabe el orden de ese nivel; `null` si no (las fichas de antes del historial, las dotes de la raza).
     */
    indiceNivelDeLaDote(idDote: number, idExtra: number): number | null {
        const orden = this.personajeCreacion?.Orden_niveles ?? [];
        for (let i = orden.length - 1; i >= 0; i--) {
            const eleccion = (orden[i]?.elecciones ?? []).find((e) => esLaEleccion(e, 'dote', idDote, idExtra));
            if (eleccion)
                return this.ordenConocidoNiveles[i] === false ? null : i;
        }
        return null;
    }

    /**
     * El contexto de los prerrequisitos de una dote con lo que tenía el personaje al tomar el nivel `indice` de su orden
     * (MJ pág. 87: la dote se elige con lo que se tiene en ese nivel). Desde lo de ahora, sin lo que llegó en los niveles
     * posteriores según su registro: sus incrementos (las características), sus niveles de clase (el ataque base, el nivel
     * y los DG), sus dotes y sus rangos. Lo demás (el nivel de lanzador, los conjuros…) se queda con lo de ahora.
     */
    private contextoAlNivel(contexto: DoteEvaluacionContexto, indice: number): DoteEvaluacionContexto {
        const orden = this.personajeCreacion?.Orden_niveles ?? [];
        if (indice < 0 || indice >= orden.length - 1)
            return contexto;
        const posteriores = orden.slice(indice + 1);
        const elecciones = posteriores.flatMap((n) => n?.elecciones ?? []);
        const caracteristicas = { ...contexto.caracteristicas } as Record<string, number>;
        elecciones.filter((e) => e.tipo === 'incremento').forEach((e) => {
            const key = CARACTERISTICAS[toInt(e.idElemento) - 1];
            if (key)
                caracteristicas[key] = toNumber(caracteristicas[key]) - Math.max(1, toInt(e.valor));
        });
        const hasta = nivelesDeClaseHasta(orden, indice);
        const ataqueDe = (idClase: number, nivel: number) => {
            const clase = this.claseDelCatalogo(idClase);
            return clase && nivel > 0 ? (primerEntero(this.obtenerDetalleNivelClase(clase, nivel)?.Ataque_base) ?? 0) : 0;
        };
        // Lo que sumaron al ataque base los niveles posteriores: la diferencia de su tabla, salvo los épicos, que no dan
        // ataque base (los de una clase de prestigio épica, ninguno). Y el bonificador épico de ataque, que cuenta para el
        // ataque base de un prerrequisito (`ataqueBaseParaPrerrequisitos`): el de entonces, con los niveles épicos de entonces.
        const marcas = this.marcasNivelesEpicos();
        const ataquePosteriores = posteriores.reduce((acc, n, i) => marcas[indice + 1 + i] === true ? acc
            : acc + ataqueDe(toInt(n?.idClase), toInt(n?.nivelClase)) - ataqueDe(toInt(n?.idClase), toInt(n?.nivelClase) - 1), 0);
        const epicoAhora = this.epicoActual()?.bonificadorAtaque ?? 0;
        const epicoEntonces = Math.min(epicoAhora, bonificadorAtaqueEpico(marcas.slice(0, indice + 1).filter((epico) => epico).length));
        // Lo mismo con las salvaciones base (H5 de las revisiones del máster): lo que sumaron las tablas de los niveles
        // posteriores no épicos y el bonificador épico de salvación de entonces.
        const salvacionDe = (idClase: number, nivel: number, clave: 'Fortaleza' | 'Reflejos' | 'Voluntad') => {
            const clase = this.claseDelCatalogo(idClase);
            return clase && nivel > 0 ? (primerEntero(this.obtenerDetalleNivelClase(clase, nivel)?.Salvaciones?.[clave]) ?? 0) : 0;
        };
        const salvacionPosteriores = (clave: 'Fortaleza' | 'Reflejos' | 'Voluntad') => posteriores.reduce((acc, n, i) => marcas[indice + 1 + i] === true ? acc
            : acc + salvacionDe(toInt(n?.idClase), toInt(n?.nivelClase), clave) - salvacionDe(toInt(n?.idClase), toInt(n?.nivelClase) - 1, clave), 0);
        const salvacionEpicaAhora = this.epicoActual()?.bonificadorSalvacion ?? 0;
        const salvacionEpicaEntonces = Math.min(salvacionEpicaAhora,
            bonificadorSalvacionEpico(marcas.slice(0, indice + 1).filter((epico) => epico).length));
        const salvacionAlNivel = (actual: number, clave: 'Fortaleza' | 'Reflejos' | 'Voluntad') =>
            toNumber(actual) - salvacionPosteriores(clave) - (salvacionEpicaAhora - salvacionEpicaEntonces);
        const dotes = sinLasDotesDe(contexto.dotes ?? [], elecciones, (d) => ({ id: d.id, idExtra: d.idExtra }));
        const habilidades = sinLosRangosDe(contexto.habilidades ?? [], elecciones);
        return {
            ...contexto,
            caracteristicas: caracteristicas as DoteEvaluacionContexto['caracteristicas'],
            ataqueBase: toNumber(contexto.ataqueBase) - ataquePosteriores - (epicoAhora - epicoEntonces),
            salvacionesBase: {
                fortaleza: salvacionAlNivel(contexto.salvacionesBase?.fortaleza, 'Fortaleza'),
                reflejos: salvacionAlNivel(contexto.salvacionesBase?.reflejos, 'Reflejos'),
                voluntad: salvacionAlNivel(contexto.salvacionesBase?.voluntad, 'Voluntad'),
            },
            nivelesClase: (contexto.nivelesClase ?? [])
                .map((c) => ({ ...c, nivel: hasta.get(toInt(c.id)) ?? 0 }))
                .filter((c) => c.nivel > 0),
            dotes,
            habilidades,
            dgTotal: Math.max(0, toNumber(contexto.dgTotal)
                - posteriores.filter((n) => daDgEnNivel(this.claseDelCatalogo(n?.idClase), toInt(n?.nivelClase))).length),
            nivelTotal: Math.max(0, toNumber(contexto.nivelTotal)
                - posteriores.filter((n) => !esClaseDeLinea(this.claseDelCatalogo(n?.idClase))).length),
        };
    }

    /** Si la dote con ese origen se eligió en un hueco (de nivel, adicional de una clase o de la raza), no la dio fija nada. */
    esDoteElegida(origen: string): boolean {
        return this.huecoDeDote(origen) !== null;
    }

    /**
     * Quita del personaje una dote que tiene (la primera con ese id, extra y origen) y su elección, y lo que daba (sus
     * modificadores a las características, las salvaciones, la iniciativa, la presa y las habilidades: el recálculo de la
     * creación, que parte de las dotes que le quedan). `false` si no la tiene.
     */
    quitarDoteDeLaFicha(idDote: number, idExtra: number, origen: string): boolean {
        const pj = this.personajeCreacion;
        const i = (pj.DotesContextuales ?? []).findIndex((d) => toInt(d?.Dote?.Id) === toInt(idDote)
            && toInt(d?.Contexto?.Id_extra) === toInt(idExtra) && `${(d?.Contexto as any)?.Origen ?? ''}` === `${origen ?? ''}`);
        if (i < 0)
            return false;
        const indiceNivel = this.indiceNivelDeLaDote(idDote, idExtra);
        const [quitada] = pj.DotesContextuales.splice(i, 1);
        this.quitarDeLaListaDeDotes(quitada);
        this.sincronizarDotesDerivadas();
        const nivel = indiceNivel !== null ? pj.Orden_niveles?.[indiceNivel] : undefined;
        const k = (nivel?.elecciones ?? []).findIndex((e) => esLaEleccion(e, 'dote', idDote, idExtra));
        if (nivel && k >= 0)
            nivel.elecciones!.splice(k, 1);
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCombate();
        return true;
    }

    /** Quita de `Dotes` (la lista por nombre) la de una dote contextual que se quita, por su nombre y su origen. */
    private quitarDeLaListaDeDotes(quitada: DoteContextual | undefined): void {
        const pj = this.personajeCreacion;
        const j = (pj.Dotes ?? []).findIndex((d) => normalizarTexto(d?.Nombre ?? '') === normalizarTexto(quitada?.Dote?.Nombre ?? '')
            && `${d?.Origen ?? ''}` === `${(quitada?.Contexto as any)?.Origen ?? ''}`);
        if (j >= 0)
            pj.Dotes.splice(j, 1);
    }

    /**
     * Los PG que dan esas dotes (`Modificadores.Pg_a`, Dureza +3; `Pg_a_n`, +N por DG; y ⌊DG ÷ `Pg_por_dg_divisor`⌋) con
     * `dgs` DG, del catálogo (`pgDeLasDotes`): lo que se va con ellas al perder el nivel en que se eligieron.
     */
    pgQueDanLasDotes(dotes: ReadonlyArray<{ idDote: number; }>, dgs: number): number {
        return pgDeLasDotes(dotes.map((d) => this.doteDelCatalogo(toInt(d.idDote))?.Modificadores as Record<string, unknown> | undefined), dgs);
    }

    /**
     * Lo que cambian los PG que dan las dotes de un cuerpo del alta (`colecciones.dotes`) con `dgsAntes` DG a otro con
     * `dgsDespues`: las dotes nuevas (con todos sus DG: `Pg_a_n` y el divisor son retroactivos), las que se van y, con los
     * DG que gana o pierde, lo que dan por DG las que ya tenía. Lo suman los cambios de la ficha a los PG de sus dados (la
     * subida, la plantilla, la raza mutada, el nivel de dragón, los DG raciales y la vuelta a la vida), que no los cuentan.
     */
    cambioDePgPorLasDotes(antes: Pick<PersonajeCreateRequestDto, 'colecciones'> | null | undefined, dgsAntes: number,
        despues: Pick<PersonajeCreateRequestDto, 'colecciones'> | null | undefined, dgsDespues: number): number {
        const dotes = (cuerpo: Pick<PersonajeCreateRequestDto, 'colecciones'> | null | undefined) =>
            (cuerpo?.colecciones?.dotes ?? []).map((d) => ({ idDote: toInt(d?.idDote) }));
        return this.pgQueDanLasDotes(dotes(despues), dgsDespues) - this.pgQueDanLasDotes(dotes(antes), dgsAntes);
    }

    /**
     * Quita una dote que tiene por su id y su extra (la primera; si no, la primera con ese id), con lo que da
     * (`quitarDoteDeLaFicha`). `false` si no la tiene.
     */
    quitarDotePorId(idDote: number, idExtra: number): boolean {
        const dote = doteContextualPorId(this.personajeCreacion.DotesContextuales, idDote, idExtra);
        return !!dote && this.quitarDoteDeLaFicha(toInt(dote.Dote?.Id), toInt(dote.Contexto?.Id_extra), `${(dote.Contexto as any)?.Origen ?? ''}`);
    }

    /**
     * Las dotes del propio personaje (sin `Entidad` o con la del personaje): las de su raza o sus plantillas no se eligen
     * ni se quitan al corregir la ficha.
     */
    dotesDelPersonaje(): DoteContextual[] {
        // Las que da una aptitud con el extra de otra dote (tanda 10) no se eligen: salen solas (`sincronizarDotesDerivadas`).
        return (this.personajeCreacion.DotesContextuales ?? [])
            .filter((d) => (!d?.Contexto?.Entidad || d.Contexto.Entidad === 'personaje') && !esDoteDerivada(d));
    }

    /**
     * Rehace las dotes que le dan sus aptitudes con cada extra de otra dote suya (`Dotes_derivadas` de la aptitud en la
     * tabla de su clase; tanda 10: *Lanzamiento crítico*, *Crítico mejorado* con cada arma arrojadiza de su *Soltura con un
     * arma*): quita las de antes y pone las de ahora, con `Contexto.Derivada_de`. Cuentan como suyas para los
     * prerrequisitos; no se guardan (la API las deriva al leer la ficha). Al ganar una aptitud y al tomar o quitar una dote.
     */
    sincronizarDotesDerivadas(): void {
        const pj = this.personajeCreacion;
        if (!pj)
            return;
        const propias = (pj.DotesContextuales ?? []).filter((d) => !esDoteDerivada(d));
        // Sin las que perdió por una ex clase (`Perdida_por`): sus derivadas tampoco cuentan (la API las marca igual).
        const suyas = new Set(this.aptitudesEnUso().map((e) => toInt(e?.Id)).filter((id) => id > 0));
        const aptitudes = new Map<number, AptitudConDotesDerivadas>();
        this.especialesNivelDeLasTablasDeClases().forEach((fila) => {
            const especial = (fila?.Especial as Record<string, any>) ?? {};
            const id = toInt(especial?.['Id']);
            const derivadas = toArray<EspecialDoteDerivada>(especial?.['Dotes_derivadas']);
            if (suyas.has(id) && derivadas.length > 0 && !aptitudes.has(id))
                aptitudes.set(id, { id, nombre: `${especial?.['Nombre'] ?? ''}`.trim(), derivadas });
        });
        const esArrojadiza = (idArma: number) => this.catalogoArmasConTipo.some((a) => toInt(a?.Id) === idArma && a?.Arrojadiza === true);
        const nuevas: DoteContextual[] = dotesDerivadas(Array.from(aptitudes.values()), propias, esArrojadiza)
            .map((d) => ({ d, dote: this.doteDelCatalogo(d.idDote) }))
            .filter((x): x is { d: DoteDerivada; dote: Dote; } => !!x.dote)
            .map(({ d, dote }) => ({
                Dote: dote,
                Contexto: {
                    Entidad: 'personaje', Id_personaje: toNumber(pj.Id), Extra: d.extra, Id_extra: d.idExtra, Origen: d.aptitud.Nombre,
                    Derivada_de: { Aptitud: d.aptitud, Dote: d.origen },
                },
            }));
        const antes = (pj.DotesContextuales ?? []).length - propias.length;
        if (antes === 0 && nuevas.length === 0)
            return;
        pj.DotesContextuales = [...propias, ...nuevas];
    }

    /**
     * Las dotes que dejan de cumplir sus prerrequisitos con lo que quita una pérdida de nivel (o la Constitución perdida a
     * 1.er nivel): se conservan sin poder usarse hasta que vuelva a cumplirlos (*Manual del jugador*, pág. 87; no es
     * homebrew). Se evalúa con el motor cambiado por lo que quita (un nivel menos de su clase, el ataque base, la
     * característica que baja, los rangos y las dotes que se van) y se deja como estaba; solo las que antes cumplían.
     * Con el registro por nivel, cada dote se juzga en el nivel en que la eligió, como en la corrección.
     */
    dotesSinPrerrequisitosTrasPerder(cambios: CambiosDePerdidaDeNivel): Array<{ idDote: number; idExtra: number; origen: string; nombre: string; }> {
        const antes = new Set(this.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
        return this.conLoQueQuitaLaPerdida(cambios, () => this.dotesSinSusPrerrequisitos().filter((d) => !antes.has(claveDoteDeLaFicha(d)))
            .map(({ idDote, idExtra, origen, nombre }) => ({ idDote, idExtra, origen, nombre })));
    }

    /** Su resistencia a conjuros antes y después de lo que quita una pérdida de nivel, que se deja como estaba. */
    resistenciaConjurosAlPerder(cambios: CambiosDePerdidaDeNivel): Record<'antes' | 'despues', Pick<Personaje, 'ResistenciaConjurosTotal'>> {
        return {
            antes: { ResistenciaConjurosTotal: this.resistenciaConjurosActual() },
            despues: { ResistenciaConjurosTotal: this.conLoQueQuitaLaPerdida(cambios, () => this.resistenciaConjurosActual()) },
        };
    }

    /** Lo que da `mirar` con el motor sin lo que quita una pérdida de nivel; después, el motor queda como estaba. */
    private conLoQueQuitaLaPerdida<T>(cambios: CambiosDePerdidaDeNivel, mirar: () => T): T {
        const pj = this.personajeCreacion;
        const guardado = {
            ataqueBase: pj.Ataque_base,
            desglose: (pj.desgloseClases ?? []).map((c) => ({ ...c })),
            habilidades: (pj.Habilidades ?? []).map((h) => ({ ...h })),
            dotes: [...(pj.DotesContextuales ?? [])],
        };
        const raciales = pj.Raciales;
        const caracteristicas = this.caracteristicasQueBajaLaPerdida(cambios);
        try {
            this.quitarLoDelNivelPerdido(cambios, caracteristicas);
            if (cambios.idClase && (tieneProgresionRacial(this.estadoFlujo.ventajas.baseRaciales)
                || (raciales ?? []).some((racial) => racial.De_aptitud))) {
                const base = this.copiarRaciales(this.estadoFlujo.ventajas.baseRaciales);
                this.agregarRacialesDeSusPlantillas(base);
                this.agregarRacialesDeSusAptitudes(base);
                pj.Raciales = sentidosMejorados(this.progresionRacialActual(base).raciales);
            }
            return mirar();
        } finally {
            caracteristicas.forEach(({ clave, valor }) => this.corregirBaseCaracteristica(clave, valor));
            pj.Raciales = raciales;
            pj.Ataque_base = guardado.ataqueBase;
            pj.desgloseClases = guardado.desglose;
            pj.Habilidades = guardado.habilidades;
            pj.DotesContextuales = guardado.dotes;
        }
    }

    /**
     * Quita del motor, para siempre, el nivel que pierde (*Libris Mortis*, pág. 34: convertirse en muerto viviente pierde el
     * último nivel de clase antes de ganar el de su clase de monstruo): lo de `dotesSinPrerrequisitosTrasPerder` (un nivel
     * menos de su clase, el ataque base, la característica del incremento, los rangos y las dotes de ese nivel), además su
     * registro (`indiceNivel` en su orden) y sus aptitudes, y vuelve a calcular lo que suman. Lo que se quita de la ficha
     * lo calcula `fichaSinElNivel` (`perder-nivel.ts`); esto deja el motor igual, para que el nivel nuevo se tome con lo que
     * le queda (su nivel de personaje, sus dotes, sus rangos).
     */
    perderNivelEnElMotor(cambios: CambiosDePerdidaDeNivel & {
        indiceNivel: number | null;
        especialesQuitados?: ReadonlyArray<{ idEspecial: number; idExtra: number; }>;
    }): void {
        const pj = this.personajeCreacion;
        const dotes = (cambios.dotesQuitadas ?? []).map((q) => (pj.DotesContextuales ?? [])
            .find((d) => toInt(d?.Dote?.Id) === toInt(q.idDote) && toInt(d?.Contexto?.Id_extra) === toInt(q.idExtra)))
            .filter((d): d is DoteContextual => !!d);
        const rasgosAntes = this.rasgosDeLaRazaConProgresion();
        this.quitarLoDelNivelPerdido(cambios, this.caracteristicasQueBajaLaPerdida(cambios));
        this.olvidarLosRasgosPerdidos(rasgosAntes);
        const clase = cambios.idClase ? this.claseDelCatalogo(cambios.idClase) : null;
        if (clase && !(pj.desgloseClases ?? []).some((c) => normalizarTexto(c?.Nombre ?? '') === normalizarTexto(clase.Nombre ?? '')))
            this.olvidarHabilidadesDeClase(clase);
        dotes.forEach((quitada) => this.quitarDeLaListaDeDotes(quitada));
        pj.Claseas = this.aptitudesSin(cambios.especialesQuitados);
        const indice = cambios.indiceNivel;
        if (indice !== null && indice >= 0 && indice < (pj.Orden_niveles ?? []).length) {
            pj.Orden_niveles = (pj.Orden_niveles ?? []).filter((_, i) => i !== indice);
            this.ordenConocidoNiveles = this.ordenConocidoNiveles.filter((_, i) => i !== indice);
        }
        // Con un nivel menos de un juego, sus aptitudes de `Por_nivel_del_juego` valen menos.
        this.ponerAlDiaLasAptitudesPorNivelDelJuego();
        // Lo ya concedido por la progresión (las dotes de nivel y los incrementos cada 4), con su nivel de ahora, como al
        // hidratarlo: el nivel siguiente vuelve a dar lo de ese nivel (el guerrero 4 que pasa a guerrero 3 / engendro 1).
        const dotesPendientes = this.dotesPendientes;
        const aumentosPendientes = this.aumentosPendientesCaracteristica;
        this.dotesProgresionConcedidas = 0;
        this.aumentosProgresionConcedidos = 0;
        this.registrarDotesPendientesPorProgresion('');
        this.registrarAumentosPendientesPorProgresion('');
        this.dotesPendientes = dotesPendientes;
        this.aumentosPendientesCaracteristica = aumentosPendientes;
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCombate();
    }

    /**
     * Olvida lo concedido de los rasgos de la progresión que ya no tiene tras perder un nivel (`antes`, los que tenía): sus
     * dotes, sus elecciones y los que eligió, para que un nivel nuevo que los alcance los vuelva a dar.
     */
    private olvidarLosRasgosPerdidos(antes: RacialDetalle[]): void {
        const quedan = new Set(this.rasgosDeLaRazaConProgresion().map((racial) => toInt(racial.Id)));
        const perdidos = new Set(antes.map((racial) => toInt(racial.Id)).filter((id) => !quedan.has(id)));
        const elegidos = new Set(this.racialesElegidosPorProgresion.map((racial) => toInt(racial.Id)).filter((id) => perdidos.has(id)));
        const sinLosElegidos = (lista: RacialDetalle[]) => lista.filter((racial) => !elegidos.has(toInt(racial?.Id)));
        this.racialesElegidosPorProgresion = sinLosElegidos(this.racialesElegidosPorProgresion);
        this.estadoFlujo.ventajas.baseRaciales = sinLosElegidos(this.estadoFlujo.ventajas.baseRaciales ?? []);
        this.dotesRasgosGanadosConcedidas.forEach((clave) => {
            if (perdidos.has(toInt(clave.split(':')[0])))
                this.dotesRasgosGanadosConcedidas.delete(clave);
        });
        const progresion = this.progresionRacialActual();
        const siguen = (concedidas: Set<string>, ahora: ReadonlyArray<{ Clave: string; }>) => concedidas.forEach((clave) => {
            if (!ahora.some((x) => x.Clave === clave))
                concedidas.delete(clave);
        });
        siguen(this.dotesProgresionRacialConcedidas, progresion.dotes);
        siguen(this.eleccionesProgresionRacialConcedidas, progresion.elecciones);
    }

    /**
     * Sin ningún nivel de `clase` (los perdió todos): sus habilidades dejan de ser de clase por ella, y las que solo lo eran
     * por ella dejan de serlo del todo, con su tope a la mitad (*Manual del jugador*, pág. 62: es de clase si lo es de
     * cualquiera de las clases que tiene). El Esconderse del engendro vampírico que vuelve a la vida.
     */
    private olvidarHabilidadesDeClase(clase: Clase): void {
        const soloSuyas = this.habilidadesSoloDeLaClase(clase);
        delete this.habilidadesDeClasePorOrigen[origenDeClase(clase?.Nombre)];
        soloSuyas.forEach((habilidad) => habilidad.Clasea = false);
    }

    /** Las habilidades del personaje que solo son de clase por `clase`: dejan de serlo al perder su último nivel. */
    habilidadesSoloDeLaClase(clase: Clase): Personaje['Habilidades'] {
        const origen = origenDeClase(clase?.Nombre);
        const otros = Object.keys(this.habilidadesDeClasePorOrigen).filter((de) => de !== origen);
        return (this.personajeCreacion?.Habilidades ?? []).filter((habilidad) =>
            this.esDeClasePorAlgunOrigen(habilidad, [origen]) && !this.esDeClasePorAlgunOrigen(habilidad, otros));
    }

    /** Las características que baja el nivel perdido, cada una con su base de ahora (sin la raza) y lo que baja. */
    private caracteristicasQueBajaLaPerdida(cambios: CambiosDePerdidaDeNivel): Array<{ clave: Caracteristica; valor: number; menos: number; }> {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        return (cambios.caracteristicas ?? [])
            .filter(({ clave }) => !!base && !this.esCaracteristicaPerdida(clave))
            .map(({ clave, menos }) => ({ clave, menos: toInt(menos), valor: toNumber(base![clave]) - this.ajusteRacialCaracteristica(clave) }));
    }

    /** Lo que quita del motor el nivel perdido (lo común de la simulación y de `perderNivelEnElMotor`). */
    private quitarLoDelNivelPerdido(cambios: CambiosDePerdidaDeNivel, caracteristicas: ReadonlyArray<{ clave: Caracteristica; valor: number; menos: number; }>): void {
        const pj = this.personajeCreacion;
        if (tieneTextoVisible(cambios.ataqueBase ?? ''))
            pj.Ataque_base = `${cambios.ataqueBase}`;
        const clase = cambios.idClase ? this.claseDelCatalogo(cambios.idClase) : null;
        if (clase)
            pj.desgloseClases = (pj.desgloseClases ?? [])
                .map((c) => normalizarTexto(c?.Nombre ?? '') === normalizarTexto(clase.Nombre ?? '') ? { ...c, Nivel: toNumber(c.Nivel) - 1 } : c)
                .filter((c) => toNumber(c.Nivel) > 0);
        (cambios.rangos ?? []).forEach((r) => {
            const h = this.habilidadDeLaEleccion(r.idHabilidad, r.idExtra);
            if (h)
                h.Rangos = Math.max(0, toNumber(h.Rangos) - toInt(r.rangos));
        });
        (cambios.dotesQuitadas ?? []).forEach((q) => {
            const i = (pj.DotesContextuales ?? []).findIndex((d) => toInt(d?.Dote?.Id) === toInt(q.idDote) && toInt(d?.Contexto?.Id_extra) === toInt(q.idExtra));
            if (i >= 0)
                pj.DotesContextuales.splice(i, 1);
        });
        caracteristicas.forEach(({ clave, valor, menos }) => this.corregirBaseCaracteristica(clave, valor - menos));
    }

    /**
     * Las de `dotesSinSusPrerrequisitos` que solo fallan por las aptitudes que perdió por una ex clase (`Perdida_por`; tanda
     * 8g, dictamen A): con ellas los cumplirían. Se conservan marcadas sin sus prerrequisitos (como las marca la API al
     * caer), no son dotes rotas; vuelven a valer al recuperar la aptitud.
     */
    dotesSinPrerrequisitosPorAptitudesPerdidas(): Array<{ idDote: number; idExtra: number; origen: string; nombre: string; }> {
        if (!(this.personajeCreacion.Claseas ?? []).some(aptitudPerdidaPorExClase))
            return [];
        const sin = this.dotesSinSusPrerrequisitos();
        this.contarLasAptitudesPerdidas = true;
        try {
            const conEllas = new Set(this.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
            return sin.filter((d) => !conEllas.has(claveDoteDeLaFicha(d))).map(({ idDote, idExtra, origen, nombre }) => ({ idDote, idExtra, origen, nombre }));
        } finally {
            this.contarLasAptitudesPerdidas = false;
        }
    }

    /**
     * Las dotes del personaje que no cumplen sus prerrequisitos (las del catálogo; una que no se puede comprobar no
     * cuenta), cada una con lo que tenía en el nivel en que la eligió (`indiceNivelDeLaDote`, `contextoAlNivel`) o, sin
     * ese dato, con lo de ahora. `nivel` es su nivel en ese orden (1, 2…), o `null`. Con las que caen con ellas
     * (`dotesQueCaenConEllas`, `encadenada`): la que pide una dote que no cumple tampoco los cumple (*Manual del
     * jugador*, pág. 87; E9 de la revisión de la 8g, tanda 8h). Una marcada que vuelve a cumplir no cuenta como sin ellos.
     */
    dotesSinSusPrerrequisitos(): DoteSinSusPrerrequisitos[] {
        const directas = this.dotesQueNoCumplen();
        return [...directas, ...this.dotesQueCaenConEllas(directas, directas)];
    }

    /**
     * Las dotes del personaje que dejan de cumplir sus prerrequisitos porque piden una de `raices` (o de las que caen con
     * ellas, hasta el final de la cadena): se juzgan sin que esas cuenten como prerrequisito. Sin las de `yaFallan` (por
     * defecto, las que ya no cumplen por sí mismas) ni las propias raíces. La usa también «Corregir la ficha», con las que
     * conservaba sin sus prerrequisitos (tanda 8h, E9).
     */
    dotesQueCaenConEllas(raices: readonly DoteDeLaFicha[], yaFallan: readonly DoteDeLaFicha[] = this.dotesQueNoCumplen()): DoteSinSusPrerrequisitos[] {
        if (raices.length === 0)
            return [];
        const vistas = new Set([...yaFallan, ...raices].map(claveDoteDeLaFicha));
        const previas = this.dotesQueNoCuentan;
        const noCuentan = new Set([...(previas ?? []), ...raices.map(claveDoteDeLaFicha)]);
        const caen: DoteSinSusPrerrequisitos[] = [];
        this.dotesQueNoCuentan = noCuentan;
        try {
            for (;;) {
                const nuevas = this.dotesQueNoCumplen().filter((d) => !vistas.has(claveDoteDeLaFicha(d)));
                if (nuevas.length === 0)
                    return caen;
                nuevas.forEach((d) => {
                    vistas.add(claveDoteDeLaFicha(d));
                    noCuentan.add(claveDoteDeLaFicha(d));
                    caen.push({ ...d, encadenada: true });
                });
            }
        } finally {
            this.dotesQueNoCuentan = previas;
        }
    }

    /**
     * Las dotes marcadas sin sus prerrequisitos en el cuerpo guardado (`dotesDelCuerpo`, las `colecciones.dotes` con
     * `sinPrerrequisitos`) que siguen sin cumplirlos: las de `sinEllos` (por defecto, `dotesSinSusPrerrequisitos`) con su id
     * y su extra. Son las raíces de la cadena (`dotesQueCaenConEllas`) en «Subir de nivel» y «Corregir la ficha» (tanda 8h,
     * E9 y C1; revisión de duplicados de la 8h, propuesta 2). El motor de la creación tiene su propia
     * `marcadasQueSiguenSinCumplir`: no tiene cuerpo (lee las marcas de `DotesContextuales`, sin las suspendidas) y cuenta
     * las claves con su origen.
     */
    marcadasDelCuerpoQueSiguen(dotesDelCuerpo: readonly any[] | null | undefined,
        sinEllos: readonly DoteSinSusPrerrequisitos[] = this.dotesSinSusPrerrequisitos()): DoteSinSusPrerrequisitos[] {
        const marcadas = new Set((dotesDelCuerpo ?? []).filter((d) => d?.sinPrerrequisitos === true)
            .map((d) => claveDeDote(d?.idDote, d?.idExtra)));
        return sinEllos.filter((d) => marcadas.has(claveDeDote(d.idDote, d.idExtra)));
    }

    /**
     * Las dotes de la ficha (`claveDoteDeLaFicha`) que no cuentan como prerrequisito de una dote nueva: las marcadas sin sus
     * prerrequisitos (`Sin_prerrequisitos`) que siguen sin cumplirlos y las que caen con ellas (*Manual del jugador*,
     * pág. 87; C1 de la revisión de la 8h: el ex druida con *Forma salvaje Diminuta* marcada no toma *Forma salvaje
     * Minúscula*). La marcada que vuelve a cumplirlos en este nivel sí cuenta. Vacío sin marcadas.
     */
    private marcadasQueSiguenSinCumplir(): Set<string> {
        const pj = this.personajeCreacion;
        const memo = this.memoMarcadas;
        if (memo && memo.dotes === pj.DotesContextuales && memo.claseas === pj.Claseas)
            return memo.claves;
        const marcadas = new Set((pj.DotesContextuales ?? [])
            .filter((item) => !esDoteSinUso(item) && (item?.Contexto as any)?.Sin_prerrequisitos === true)
            .map(claveDeLaDoteContextual));
        let claves = new Set<string>();
        if (marcadas.size > 0) {
            const fallan = this.dotesQueNoCumplen().filter((d) => marcadas.has(claveDoteDeLaFicha(d)));
            claves = new Set([...fallan, ...this.dotesQueCaenConEllas(fallan, fallan)].map(claveDoteDeLaFicha));
        }
        this.memoMarcadas = { dotes: pj.DotesContextuales, claseas: pj.Claseas, claves };
        queueMicrotask(() => this.memoMarcadas = null);
        return claves;
    }

    /** Las dotes que no cumplen sus prerrequisitos por sí mismas, con lo que cuenta ahora como prerrequisito. */
    private dotesQueNoCumplen(): DoteSinSusPrerrequisitos[] {
        // Las de la tabla de sus clases, sin juzgar (C3; siguen contando como prerrequisito de las demás). Por la dote y su
        // extra, como la API (`dotes_aptitud_perdida.de_la_tabla`), que guarda las dotes por los dos.
        const deLaTabla = this.dotesDeLaTablaDeSusClases();
        const dotes = this.dotesDelPersonaje();
        const exentas = new Set(dotes
            .filter((d) => deLaTabla.has(claveDeDoteDeLaTabla(d?.Dote?.Id, (d?.Contexto as any)?.Origen)))
            .map((d) => claveDeDote(d?.Dote?.Id, d?.Contexto?.Id_extra)));
        // Ni las que dan fijas los rasgos que gana con la progresión: se ganan sin sus prerrequisitos.
        this.dotesDeRaciales(this.rasgosGanadosPorLaProgresion(), '').filter((r) => dotes.some((d) =>
            toInt(d?.Dote?.Id) === toInt(r.dote?.Id) && `${(d?.Contexto as any)?.Origen ?? ''}`.trim() === r.origen))
            .forEach((r) => exentas.add(claveDeDote(r.dote.Id, r.idExtra)));
        return dotes.flatMap((d) => {
            const dote = this.catalogoDotes.find((c) => toInt(c?.Id) === toInt(d?.Dote?.Id));
            if (!dote || exentas.has(claveDeDote(dote.Id, d?.Contexto?.Id_extra)))
                return [];
            const indice = this.indiceNivelDeLaDote(toInt(dote.Id), toInt(d?.Contexto?.Id_extra));
            const evaluacion = this.evaluarPrerrequisitosDote(dote, toInt(d?.Contexto?.Id_extra), `${d?.Contexto?.Extra ?? ''}`, indice, true);
            return evaluacion.estado === 'blocked_failed'
                ? [{ idDote: toInt(dote.Id), idExtra: toInt(d?.Contexto?.Id_extra), origen: `${(d?.Contexto as any)?.Origen ?? ''}`,
                    nombre: `${dote.Nombre ?? ''}`, razones: evaluacion.razones ?? [], nivel: indice === null ? null : indice + 1 }]
                : [];
        });
    }

    /**
     * El hueco de dote que tenía un origen (el de una dote quitada): de qué fuente es y qué tipo de dote admite, con los
     * huecos que le dan sus datos (las dotes de la progresión, las de las aptitudes de sus clases nivel a nivel, la
     * adicional y las de los DG de su raza y las de sus rasgos) y sus orígenes construidos como en la creación
     * (`construirOrigenDoteDesdePendiente`). `null` si ninguno tiene ese origen (una ficha de antes con otro texto).
     */
    private huecoDeDote(origen: string): Pick<DotePendienteState, 'fuente' | 'tipoPermitido' | 'nivelProgresion' | 'listaDotes' | 'quePida'> | null {
        const buscado = `${origen ?? ''}`.trim();
        const pendientes = this.dotesPendientes;
        const secuencia = this.secuenciaDotePendiente;
        const nivelEnCurso = this.nivelEnCurso;
        this.nivelEnCurso = null;
        try {
            const huecos: DotePendienteState[] = [];
            this.dotesPendientes = huecos;
            const raza = `${this.razaSeleccionada?.Nombre ?? 'Raza'}`;
            this.getHitosDotesProgresion().forEach((n) => huecos.push(this.crearDotePendiente('nivel', '', null, n)));
            this.filasDeEspecialesDeSusClases()
                .filter(({ fila }) => toBoolean((fila?.Especial as Record<string, any>)?.['Otorga_dote']))
                .forEach(({ clase, nivel, fila }) => {
                    const { tipo, listaDotes } = doteQueDaLaAptitud(fila);
                    huecos.push(this.crearDotePendiente('adicional', origenDeNivelDeClase(clase.Nombre, nivel), tipo, null, listaDotes));
                });
            for (let n = 0; n < toNumber(this.razaSeleccionada?.Dotes_adicionales); n++)
                huecos.push(this.crearDotePendiente('raza', raza, null));
            for (let n = 0; n < toNumber(this.razaSeleccionada?.Dgs_adicionales?.Dotes_extra); n++)
                huecos.push(this.crearDotePendiente('raza_dg', raza, null));
            this.progresionRacialActual().dotes.forEach((d) => huecos.push(this.crearDotePendiente('adicional', d.Racial.Nombre, d.Tipo_dote.Nombre)));
            // La que eligió en lugar de una de la tabla que ya tenía (`Otra_si_la_tiene`; tanda 9): de cualquier tipo.
            this.filasDeDotesDeSusClases().filter(({ fila }) => fila?.Otra_si_la_tiene === true)
                .forEach(({ clase, nivel, fila }) =>
                    huecos.push({ ...this.crearDotePendiente('adicional', origenDeNivelDeClase(clase.Nombre, nivel), null), ...laQueHaDePedir(fila) }));
            this.rasgosGanadosPorLaProgresion().filter((racial) => (racial.Dotes ?? []).some((d) => d?.Otra_si_la_tiene === true))
                .forEach((racial) => huecos.push(this.crearDotePendiente('adicional', racial.Nombre, null)));
            (this.personajeCreacion?.desgloseClases ?? []).forEach((entrada) => {
                const clase = this.obtenerClaseDeDesglose(entrada);
                for (let nivel = 1; clase && nivel <= toInt(entrada?.Nivel); nivel++)
                    if (ofreceDoteEpica(clase, nivel))
                        huecos.push(this.crearDotePendiente('epica', origenDeNivelDeClase(clase.Nombre, nivel), null));
            });
            const hueco = huecos.find((h) => this.construirOrigenDoteDesdePendiente(h) === buscado);
            return hueco
                ? { fuente: hueco.fuente, tipoPermitido: hueco.tipoPermitido, nivelProgresion: hueco.nivelProgresion, listaDotes: hueco.listaDotes ?? null, quePida: hueco.quePida ?? null }
                : null;
        } finally {
            this.dotesPendientes = pendientes;
            this.secuenciaDotePendiente = secuencia;
            this.nivelEnCurso = nivelEnCurso;
        }
    }

    /**
     * Una dote pendiente en el hueco de una quitada (la corrección: elegir otra en su lugar, con el selector de dotes de la
     * creación): con su origen, el tipo que admite su hueco (`huecoDeDote`; sin él, cualquiera) y su nivel, con cuyo estado
     * se evalúan las candidatas. Se resuelve con `aplicarDotePendiente`, que la apunta en su nivel.
     */
    registrarDoteEnLugarDe(quitada: { idDote: number; idExtra: number; origen: string; }, indiceNivel: number | null): DotePendienteState {
        const hueco = this.huecoDeDote(quitada.origen) ?? { fuente: 'nivel' as const, tipoPermitido: null, nivelProgresion: null, listaDotes: null, quePida: null };
        const nivel = indiceNivel !== null ? this.personajeCreacion.Orden_niveles?.[indiceNivel] : undefined;
        const pendiente: DotePendienteState = {
            ...this.crearDotePendiente(hueco.fuente, '', hueco.tipoPermitido, hueco.nivelProgresion ?? null, hueco.listaDotes),
            ...(hueco.quePida ? { quePida: hueco.quePida } : {}),
            nivel: nivel ? { idClase: toInt(nivel.idClase), nivelClase: toInt(nivel.nivelClase) } : null,
            origenFijo: `${quitada.origen ?? ''}`.trim() || 'API',
            alNivel: nivel ? indiceNivel : null,
        };
        this.dotesPendientes = [...this.dotesPendientes, pendiente];
        return { ...pendiente };
    }

    /**
     * Los niveles de su registro con la dote adicional épica de su clase sin elegir (`ofreceDoteEpica` y ninguna elección
     * `dote` con hueco `epica` en ese nivel): la que no pudo elegir al subir porque no cumplía ninguna. Solo los niveles
     * con algo apuntado en su registro: sin él (una ficha de antes del registro) no se sabe qué eligió.
     */
    huecosEpicosLibres(): Array<{ indiceNivel: number; idClase: number; nivelClase: number; origen: string; }> {
        return (this.personajeCreacion.Orden_niveles ?? []).flatMap((nivel, indiceNivel) => {
            const clase = this.claseDelCatalogo(toInt(nivel?.idClase));
            const elecciones = nivel?.elecciones ?? [];
            if (!clase || elecciones.length < 1 || !ofreceDoteEpica(clase, toInt(nivel.nivelClase))
                || elecciones.some((e) => e?.tipo === 'dote' && e.hueco === 'epica'))
                return [];
            return [{
                indiceNivel, idClase: toInt(clase.Id), nivelClase: toInt(nivel.nivelClase),
                origen: origenDeNivelDeClase(`${clase.Nombre ?? ''}`, toInt(nivel.nivelClase)),
            }];
        });
    }

    /**
     * La dote adicional épica de un hueco libre (`huecosEpicosLibres`), pendiente en su nivel: con la lista épica de su
     * clase y el personaje de ahora (sin `alNivel`: se quedó libre porque entonces no cumplía ninguna y se elige cuando
     * cumpla alguna), con el origen que le habría puesto la subida. Se resuelve con `aplicarDotePendiente`, que la apunta en
     * su nivel con su hueco. `null` si ese nivel no tiene el hueco libre.
     */
    registrarDoteEpicaEnHuecoLibre(indiceNivel: number): DotePendienteState | null {
        const hueco = this.huecosEpicosLibres().find((h) => h.indiceNivel === toInt(indiceNivel));
        if (!hueco)
            return null;
        const base = this.crearDotePendiente('epica', hueco.origen, null);
        const pendiente: DotePendienteState = {
            ...base,
            nivel: { idClase: hueco.idClase, nivelClase: hueco.nivelClase },
            alNivel: null,
            origenFijo: this.construirOrigenDoteDesdePendiente(base),
        };
        this.dotesPendientes = [...this.dotesPendientes, pendiente];
        return { ...pendiente };
    }

    // --- El reciclaje de un rasgo de clase (R3; Manual del jugador II, págs. 194-195) ----------------------------------
    // Qué es reciclable, qué eligió en cada hueco y lo que cambia sale de los datos de la tabla de la clase
    // (`reciclaje-rasgos.ts`); aquí, las filas de la tabla y el cambio en el motor.

    /** Las filas de la tabla de `clase` en su nivel `nivel` (sus dotes y sus aptitudes), en su orden. */
    filasDeLaTablaDeClase(clase: Clase, nivel: number): FilaDeTablaDeClase[] {
        const detalle = this.obtenerDetalleNivelClase(clase, nivel);
        if (!detalle || toInt(detalle.Nivel) !== toInt(nivel))
            return [];
        return this.extraerOpcionesNivelClase(detalle).map((opcion) => {
            const fila = opcion.doteNivel ?? opcion.especialNivel;
            const elemento = ((opcion.doteNivel?.Dote ?? opcion.especialNivel?.Especial) ?? {}) as Record<string, any>;
            const otorgaDote = opcion.tipo === 'especial' && toBoolean(elemento?.['Otorga_dote']);
            const daDote = otorgaDote ? doteQueDaLaAptitud(fila) : null;
            const actitud = this.evaluarActitudOpcion(opcion);
            return {
                tipo: opcion.tipo,
                grupo: opcion.grupoOpcional,
                id: toInt(elemento?.['Id']),
                nombre: opcion.nombre,
                idExtra: extraComparable(fila?.Id_extra),
                extra: opcion.extra,
                elegir: fila?.Extra_comodin === 'elegir',
                elecciones: opcion.tipo === 'especial' && fila?.Extra_comodin === 'elegir' ? eleccionesDeLaFila(opcion.especialNivel) : 1,
                otorgaDote,
                tipoDeDote: daDote?.tipo ?? null,
                ...(daDote?.listaDotes ? { listaDotes: daDote.listaDotes } : {}),
                // Las que dejan elegir (las de enemigo fijo no cuentan: no cambian con el reciclaje).
                otorgaEnemigoPredilecto: opcion.tipo === 'especial' && this.esEspecialEnemigoPredilecto(opcion.especialNivel)
                    && idEnemigoFijo(opcion.especialNivel) < 1,
                ...(opcion.tipo === 'especial' && toBoolean(elemento?.['Repetible']) ? { repetible: true } : {}),
                idInterno: toInt(opcion.idInterno),
                idEspecialRequerido: toInt(opcion.idEspecialRequerido),
                idDoteRequerida: toInt(opcion.idDoteRequerida),
                motivoActitud: actitud.cumple ? null : actitud.motivos.join(' · '),
                ...(opcion.tipo === 'especial' && aumentosQuePideLaAptitud(detalle, opcion.idInterno).length > 0
                    ? { decideAumentoLanzador: true } : {}),
            };
        });
    }

    /**
     * El origen que pone la creación a la dote que da una aptitud del nivel `origen` («Dote adicional: Mago nivel 5») o, con
     * `fuente` `epica`, a la dote adicional épica de ese nivel («Dote adicional épica: Guardia negro nivel 13»).
     */
    origenDeLaDoteDeAptitud(origen: string, fuente: 'adicional' | 'epica' = 'adicional'): string {
        return this.construirOrigenDoteDesdePendiente({ id: -1, fuente, origen, tipoPermitido: null, estado: 'pendiente' });
    }

    /**
     * Una dote pendiente de una aptitud que da a elegir una dote (la «Dote adicional» del mago), en su nivel de clase
     * (`nivel`, donde se apunta) y con el tipo que admite: la del hueco de un rasgo reciclado, con el selector de dotes de
     * la creación. Sus candidatas se evalúan con el personaje del nivel `alNivel` de su registro (`null`, con el de ahora).
     * Con `origenFijo`, la nueva va con ese origen (el de la que sustituye). Se resuelve con `aplicarDotePendiente`.
     */
    registrarDotePendienteDeAptitud(datos: {
        origen: string; tipoPermitido: string | null; nivel: RefNivelTomado | null; alNivel: number | null; origenFijo?: string | null;
        /** `epica`: la dote adicional épica de ese nivel (con la lista de su clase), en lugar de la de una aptitud. */
        fuente?: 'adicional' | 'epica';
        /** El contexto con el que se juzgan sus candidatas (`contextoDeDotesConElCambio`), en lugar del del personaje. */
        contexto?: DoteEvaluacionContexto | null;
        /** La lista cerrada de la aptitud (`listaDeDotesDeLaAptitud`; tanda 8g, dictamen B), en lugar del tipo. */
        listaDotes?: EspecialDoteDeLista[] | null;
    }): DotePendienteState {
        const pendiente: DotePendienteState = {
            ...this.crearDotePendiente(datos.fuente ?? 'adicional', datos.origen, datos.tipoPermitido, null, datos.listaDotes),
            nivel: datos.nivel ? { idClase: toInt(datos.nivel.idClase), nivelClase: toInt(datos.nivel.nivelClase) } : null,
            origenFijo: `${datos.origenFijo ?? ''}`.trim() || null,
            alNivel: datos.alNivel,
            ...(datos.contexto ? { contexto: datos.contexto } : {}),
        };
        this.dotesPendientes = [...this.dotesPendientes, pendiente];
        return { ...pendiente };
    }

    /**
     * Cambia en el motor un rasgo de clase de `idClase` (el reciclaje R3), fila a fila: primero sale lo que se va (la
     * aptitud de `Claseas`, salvo si la sigue dando otro nivel; la dote, con lo que da) con su elección y su `id_interno`, y
     * después entra lo nuevo, apuntado en su nivel, como en la creación. `false` si algo no está (el motor puede quedar a
     * medias: quien llama lo deja como estaba).
     */
    aplicarCambiosDeRasgo(idClase: number, cambios: CambioDeRasgoEnElMotor[]): boolean {
        const clase = this.claseDelCatalogo(idClase);
        if (!clase)
            return false;
        const pj = this.personajeCreacion;
        const ref = (nivelClase: number, idClaseDelNivel?: number): RefNivelTomado => ({ idClase: toInt(idClaseDelNivel) || toInt(clase.Id), nivelClase: toInt(nivelClase) });
        const quitarEleccion = (nivelClase: number, tipo: 'especial' | 'dote', id: number, idExtra: number, idClaseDelNivel?: number) => {
            const nivel = nivelDelOrden(pj.Orden_niveles, ref(nivelClase, idClaseDelNivel));
            const k = (nivel?.elecciones ?? []).findIndex((e) => esLaEleccion(e, tipo, id, idExtra));
            if (nivel && k >= 0)
                nivel.elecciones!.splice(k, 1);
        };
        const ids = (tipo: 'especial' | 'dote') => tipo === 'dote' ? this.idsDotesInternosActivos : this.idsEspecialesInternosActivos;

        for (const cambio of cambios.filter((c) => !!c.quita)) {
            const quita = cambio.quita!;
            if (cambio.tipo === 'dote') {
                const dote = (pj.DotesContextuales ?? []).find((d) => toInt(d?.Dote?.Id) === toInt(quita.id)
                    && mismoExtra(d?.Contexto?.Id_extra, quita.idExtra)
                    && (quita.origen === undefined || `${(d?.Contexto as any)?.Origen ?? ''}` === quita.origen));
                if (!dote || !this.quitarDoteDeLaFicha(toInt(dote.Dote?.Id), toInt(dote.Contexto?.Id_extra), `${(dote.Contexto as any)?.Origen ?? ''}`))
                    return false;
            } else if (!cambio.conservar) {
                const i = indiceDeLaAptitud(pj.Claseas ?? [], (e) => toInt(e?.Id) === toInt(quita.id) && mismoExtra(e?.Id_extra, quita.idExtra),
                    (e) => toInt(e?.Id_clase), quita.idClase);
                if (i < 0)
                    return false;
                pj.Claseas.splice(i, 1);
            }
            quitarEleccion(cambio.nivelClase, cambio.tipo, quita.id, quita.idExtra, cambio.idClaseDelNivel);
            if (toInt(quita.idInterno) > 0)
                ids(cambio.tipo).delete(claveIdInterno(clase.Nombre, quita.idInterno));
        }
        this.recalcularEfectosConservandoVentajas();

        for (const cambio of cambios.filter((c) => !!c.pone)) {
            const pone = cambio.pone!;
            const idExtra = extraComparable(pone.idExtra);
            if (cambio.tipo === 'especial') {
                const conClase = toInt(pone.idClase);
                if (!(pj.Claseas ?? []).some((e) => toInt(e?.Id) === toInt(pone.id) && mismoExtra(e?.Id_extra, idExtra)
                    && (conClase <= 0 || toInt(e?.Id_clase) === conClase)))
                    pj.Claseas.push({
                        Id: toInt(pone.id), Id_extra: idExtra, Nombre: pone.nombre, Extra: pone.extra, ...(conClase > 0 ? { Id_clase: conClase } : {}),
                        ...(pone.energia ? { Energia: pone.energia } : {}),
                    });
                this.apuntarEnNivel(ref(cambio.nivelClase, cambio.idClaseDelNivel), { tipo: 'especial', idElemento: toInt(pone.id), idExtra });
            } else {
                const dote = this.doteDelCatalogo(toInt(pone.id));
                if (!dote)
                    return false;
                const origen = `${pone.origen ?? ''}`.trim() || origenDeNivelDeClase(clase.Nombre, toInt(cambio.nivelClase));
                const extra = idExtra > 0 ? this.resolverExtraTextoDote(dote, idExtra, pone.extra) : `${pone.extra ?? ''}`.trim() || 'No aplica';
                // Lo que da (sus modificadores), con el recálculo de abajo, que parte de todas sus dotes.
                if (!this.agregarDoteAlPersonaje(dote, origen, idExtra, extra))
                    return false;
                this.apuntarEnNivel(ref(cambio.nivelClase), { tipo: 'dote', idElemento: toInt(pone.id), idExtra, origen });
            }
            if (toInt(pone.idInterno) > 0)
                ids(cambio.tipo).add(claveIdInterno(clase.Nombre, pone.idInterno));
        }
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();
        return true;
    }

    /**
     * El aumento de lanzador del nivel de `idClase` que pide una de las aptitudes `internos` de su tabla (las del grupo;
     * `aumentosQuePideLaAptitud`, como la API), o `null`.
     */
    aumentoDeLanzadorQuePideUnaAptitud(idClase: number, nivelClase: number, internos: readonly number[]): AumentoDeLanzadorDelNivel | null {
        const clase = this.claseDelCatalogo(idClase);
        const detalle = clase ? this.obtenerDetalleNivelClase(clase, toInt(nivelClase)) : null;
        const aumento = internos.map((interno) => aumentosQuePideLaAptitud(detalle, interno)[0]).find((a) => !!a);
        if (!clase || !detalle || !aumento)
            return null;
        const indice = (detalle.Aumentos_clase_lanzadora ?? []).indexOf(aumento) + 1;
        const seleccion = this.progresionLanzadorSelecciones.find((s) => esLaSeleccionDelAumento(s, clase.Id, nivelClase, indice));
        return {
            indice, requerido: toInt(aumento.Id_especial_requerido), idClaseObjetivo: toInt(seleccion?.idClaseObjetivo),
            opciones: this.listarOpcionesAumentoClaseLanzadora(clase, aumento).map((o) => ({ idClase: toInt(o.idClase), nombre: o.nombreClase })),
        };
    }

    /**
     * Gana o pierde el aumento de lanzador `indice` del nivel de `idClase` (el reciclaje de su grupo; E5 de la revisión de
     * la tanda 10): la selección de `progresionLanzador`, lo que suma al nivel de lanzador de la clase objetivo (si sube su
     * tabla) y su elección `aumento_lanzador` en el nivel, como en la creación. `false` si no se puede.
     */
    cambiarAumentoDeLanzador(idClase: number, nivelClase: number, indice: number, idClaseObjetivo: number, gana: boolean): boolean {
        const clase = this.claseDelCatalogo(idClase);
        const objetivo = this.claseDelCatalogo(idClaseObjetivo);
        if (!clase || !objetivo || toInt(indice) < 1)
            return false;
        const seleccion: ClaseAumentoLanzadorSeleccion = { indice: toInt(indice), objetivo: { idClase: toInt(objetivo.Id), nombreClase: `${objetivo.Nombre}` } as ClaseAumentoLanzadorOpcion };
        const sube = this.aumentoLanzadorSubeTabla(clase, nivelClase, seleccion);
        const ref: RefNivelTomado = { idClase: toInt(clase.Id), nivelClase: toInt(nivelClase) };
        if (gana) {
            if (sube)
                this.incrementarBonusNivelLanzadorClase(objetivo.Nombre, 1);
            this.registrarSeleccionProgresionLanzador(clase, nivelClase, seleccion, objetivo);
            this.apuntarEnNivel(ref, { tipo: 'aumento_lanzador', idElemento: toInt(objetivo.Id), valor: toInt(indice) });
            return true;
        }
        const i = this.progresionLanzadorSelecciones.findIndex((s) => esLaSeleccionDelAumento(s, ref.idClase, ref.nivelClase, indice));
        if (i < 0)
            return false;
        this.progresionLanzadorSelecciones.splice(i, 1);
        if (sube)
            this.incrementarBonusNivelLanzadorClase(objetivo.Nombre, -1);
        const nivel = nivelDelOrden(this.personajeCreacion.Orden_niveles, ref);
        const k = (nivel?.elecciones ?? []).findIndex((e) => esLaEleccionDelAumento(e, indice));
        if (nivel && k >= 0)
            nivel.elecciones!.splice(k, 1);
        return true;
    }

    /**
     * Los conocidos de más que da el aumento `indice` del nivel de `idClase` a `idClaseObjetivo` (el que gana el reciclaje
     * de su grupo): la tabla de la clase objetivo de su nivel de lanzador de ahora al siguiente (`Conjuros_conocidos_total`
     * o `_nivel_a_nivel`); ninguno si el aumento no sube su tabla o la clase no tiene conocidos.
     */
    conocidosDeUnNivelDeLanzadorMas(idClase: number, nivelClase: number, indice: number, idClaseObjetivo: number): ConocidosQueFaltan[] {
        const clase = this.claseDelCatalogo(idClase);
        const objetivo = this.claseDelCatalogo(idClaseObjetivo);
        if (!clase || !objetivo || !this.aumentoLanzadorSubeTabla(clase, nivelClase, { indice: toInt(indice) } as ClaseAumentoLanzadorSeleccion))
            return [];
        const ahora = this.getNivelLanzadorEfectivoClase(objetivo.Nombre);
        return conocidosQueFaltanEntre(this.obtenerDetallePorNivelLanzadorClase(objetivo, ahora), this.obtenerDetallePorNivelLanzadorClase(objetivo, ahora + 1));
    }

    /** Las dotes del personaje que da el poder concedido del dominio (las de su origen, `origenDeDominio`). */
    dotesDelDominio(nombreDominio: string): DoteContextual[] {
        const origen = normalizarTexto(origenDeDominio(nombreDominio));
        return (this.personajeCreacion.DotesContextuales ?? []).filter((d) => normalizarTexto(`${(d?.Contexto as any)?.Origen ?? ''}`) === origen);
    }

    /** El id de un dominio del personaje: el suyo o, sin él (los de una ficha de la creación), el del catálogo con su nombre; 0 si no. */
    idDelDominio(dominio: { Id?: number; Nombre?: string; } | null | undefined): number {
        return toInt(dominio?.Id) || toInt(this.resolverIdDominioPorNombre(`${dominio?.Nombre ?? ''}`));
    }

    /**
     * Los dominios del catálogo que le quedarían sin `idQuita` (por su id o su nombre) y con `idPone` (`null`: sin poner
     * otro). Lo que da otro dominio que le queda no sale con el que se quita (`habilidadesQueDejanDeSerDeClase`,
     * `cambiarDominio` y el reciclaje de un dominio).
     */
    dominiosQueLeQuedan(idQuita: number, idPone: number | null): DominioDetalle[] {
        const nombreQuita = normalizarTexto(this.dominioDelCatalogo(idQuita)?.Nombre ?? '');
        return [
            ...(this.personajeCreacion.Dominios ?? []).filter((d) => toInt(d?.Id) !== toInt(idQuita) && normalizarTexto(d?.Nombre ?? '') !== nombreQuita)
                .map((d) => this.dominioDelCatalogo(this.idDelDominio(d))),
            ...(idPone ? [this.dominioDelCatalogo(idPone)] : []),
        ].filter((d): d is DominioDetalle => !!d);
    }

    /**
     * Las habilidades del personaje que el dominio `idQuita` hacía de clase y que dejarían de serlo si lo cambiara por
     * `idPone` (`null`: sin poner otro): las que no lo son por una de sus clases, por otro dominio que le quede ni por lo
     * que las hace siempre de clase (los raciales, los DG de la raza o de una plantilla). Lo usan el reciclaje de un
     * dominio (el tope de los rangos de una transclásea) y `cambiarDominio`.
     */
    habilidadesQueDejanDeSerDeClase(idQuita: number, idPone: number | null): Personaje['Habilidades'][number][] {
        const pj = this.personajeCreacion;
        const quita = this.dominioDelCatalogo(idQuita);
        if (!quita)
            return [];
        const quedan = this.dominiosQueLeQuedan(idQuita, idPone);
        const deLaReferencia = (ref: Record<string, any>) => (pj.Habilidades ?? []).filter((h) => !h.Custom
            && laNombraLaClase(referenciaDeHabilidad(ref), toInt(h.Id), idExtraHabilidadParaGuardar(h), (id) => this.especialidadesDelCatalogo(id)));
        const noSonClases = Object.keys(this.habilidadesDeClasePorOrigen).filter((origen) => !origen.startsWith(origenDeClase('')));
        const siguenDeClase = new Set([
            ...(pj.Habilidades ?? []).filter((h) => this.esDeClasePorAlgunOrigen(h, noSonClases)).map((h) => claveHabilidad(h)),
            ...(pj.desgloseClases ?? []).map((c) => this.obtenerClaseDeDesglose(c)).filter((c): c is Clase => !!c)
                .flatMap((c) => this.habilidadesDeClaseDeLaClase(c)).flatMap((ref) => deLaReferencia(ref)).map((h) => claveHabilidad(h)),
            ...quedan.flatMap((d) => d.Habilidades_claseas ?? []).flatMap((ref) => deLaReferencia(ref as Record<string, any>)).map((h) => claveHabilidad(h)),
        ]);
        return Array.from(new Set((quita.Habilidades_claseas ?? []).flatMap((ref) => deLaReferencia(ref as Record<string, any>))))
            .filter((h) => !siguenDeClase.has(claveHabilidad(h)));
    }

    /**
     * Cambia el dominio `idQuita` de `idClase` por `idPone` (el reciclaje de un rasgo de clase, R3; *Manual del jugador II*,
     * pág. 195). Sale con lo que da su poder (las dotes con su origen, «Dominio: Agua», sus aptitudes si no las da otro
     * dominio que le quede y sus habilidades de clase, `habilidadesQueDejanDeSerDeClase`; los rangos se quedan) y su
     * elección del 1.er nivel de la clase; entra el nuevo en su lugar, como al crear (`aplicarPoderConcedidoDominio`),
     * apuntado en ese nivel. Sus conjuros de dominio salen de sus datos (`Nivel_dominio`). `false` si no tiene el que sale
     * o falta alguno en el catálogo (el motor puede quedar a medias: quien llama lo deja como estaba).
     */
    cambiarDominio(idClase: number, idQuita: number, idPone: number): boolean {
        const clase = this.claseDelCatalogo(idClase);
        const pone = this.dominioDelCatalogo(idPone);
        const pj = this.personajeCreacion;
        if (!clase || !pone)
            return false;
        const i = this.quitarDominioDelMotor(idQuita, idPone);
        if (i < 0)
            return false;
        const primero: RefNivelTomado = { idClase: toInt(clase.Id), nivelClase: 1 };
        const nivel = nivelDelOrden(pj.Orden_niveles, primero);
        const k = (nivel?.elecciones ?? []).findIndex((e) => esLaEleccion(e, 'dominio', idQuita, 0));
        if (nivel && k >= 0)
            nivel.elecciones!.splice(k, 1);

        pj.Dominios.splice(i, 0, { Id: toInt(pone.Id), Nombre: `${pone.Nombre ?? ''}`.trim() });
        this.apuntarEnNivel(primero, { tipo: 'dominio', idElemento: toInt(pone.Id), origen: `${clase.Nombre ?? ''}`.trim() || undefined });
        this.aplicarPoderConcedidoDominio(pone, `${pone.Nombre ?? ''}`.trim(), clase);
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCaracteristicas();
        this.recalcularDerivadasPorCombate();
        return true;
    }

    /**
     * Quita el dominio `idQuita` de sus dominios con lo que da su poder: las dotes con su origen («Dominio: Agua»), sus
     * aptitudes si no las da otro dominio que le quede y sus habilidades de clase (`habilidadesQueDejanDeSerDeClase`; los
     * rangos se quedan). `idPone`, el que entra en su lugar (`null`, ninguno), para no quitar lo que también da ese. Devuelve
     * dónde estaba en sus dominios, o −1 si no lo tiene o no está en el catálogo. No toca el registro ni recalcula.
     */
    private quitarDominioDelMotor(idQuita: number, idPone: number | null): number {
        const quita = this.dominioDelCatalogo(idQuita);
        const pj = this.personajeCreacion;
        const i = (pj.Dominios ?? []).findIndex((d) => toInt(d?.Id) === toInt(idQuita) || normalizarTexto(d?.Nombre ?? '') === normalizarTexto(quita?.Nombre ?? ''));
        if (!quita || i < 0)
            return -1;
        const sinClase = this.habilidadesQueDejanDeSerDeClase(idQuita, idPone);
        const deOtro = new Set(this.dominiosQueLeQuedan(idQuita, idPone).flatMap((d) => d.Especiales ?? []).map((e) => normalizarTexto(e?.Nombre ?? '')));
        const [quitado] = pj.Dominios.splice(i, 1);
        this.dotesDelDominio(`${quitado?.Nombre ?? quita.Nombre}`)
            .forEach((d) => this.quitarDoteDeLaFicha(toInt(d.Dote?.Id), toInt(d.Contexto?.Id_extra), `${(d.Contexto as any)?.Origen ?? ''}`));
        (quita.Especiales ?? []).filter((e) => !deOtro.has(normalizarTexto(e?.Nombre ?? ''))).forEach((e) => {
            const j = (pj.Claseas ?? []).findIndex((x) => coincideClaveEntidad({ id: toInt(x?.Id), nombre: `${x?.Nombre ?? ''}` }, e?.Id, e?.Nombre));
            if (j >= 0)
                pj.Claseas.splice(j, 1);
        });
        sinClase.forEach((h) => h.Clasea = false);
        return i;
    }

    // --- Adquirir una raza mutada (roadmap de sesiones, fase 7) --------------------------------------------------------

    /**
     * Pasa el personaje guardado (hidratado con `iniciarSubidaDesdeFicha`) a la raza mutada `combinada`, la que da la API con
     * su raza de ahora como base (`GET /razas/{id}/sobre/{idBase}`; la web no combina), con sus rasgos opcionales elegidos
     * (el aspecto dracónico, el infernal). Su raza de ahora pasa a ser la base y se rehace lo que sale de la raza, como al
     * elegirla en la creación, sin tocar lo demás (sus clases, sus dotes elegidas, sus rangos, sus plantillas): los ajustes
     * de característica (los de la combinada en lugar de los de antes, en la base de sus puntuaciones), sus rasgos y sus
     * sortílegas, las dotes de su raza, sus idiomas automáticos (el Dracónico), el tipo y los subtipos (con sus plantillas)
     * y el recálculo de la creación (velocidades, salvaciones, habilidades raciales, la edad con la tabla de la mutada).
     * Lo que pierde en su hueco (la dote y los puntos del humano, las dotes que dejan de cumplirse) lo elige el jugador
     * después. `false` si no se puede: no es mutada, ya tiene una (no hay mutación sobre mutación) o faltan sus opcionales.
     */
    adquirirRazaMutada(combinada: Raza, seleccionOpcionales: SeleccionRacialesOpcionales | null = null): boolean {
        const anterior = this.razaSeleccionada;
        if (!anterior || !esRazaMutada(combinada) || esRazaMutada(anterior) || this.razaBaseSeleccionadaCompleta || this.personajeCreacion.Cuerpo)
            return false;
        const nueva = this.copiarRaza(combinada);
        const opcionales = this.copiarRaciales(nueva.Raciales).filter((racial) => toInt(racial?.Opcional) > 0);
        // Con el ajuste de los rasgos que eligió de la combinada (los de su base cuentan si la mutación los conserva; tanda
        // 8z), como al elegirla en la creación.
        if (!this.quedarseConLosRacialesElegidos(nueva, seleccionOpcionales))
            return false;
        const pj = this.personajeCreacion;
        const deLaAnterior = (origen: unknown) => normalizarTexto(`${origen ?? ''}`) === normalizarTexto(`${anterior.Nombre ?? ''}`);

        // La base de sus puntuaciones lleva el ajuste de su raza (`getBaseCaracteristicas`): el de la combinada en su lugar.
        this.cambiarAjusteDeRaza(anterior, nueva);

        // Las dotes de su raza de antes (las suyas y las de sus rasgos) se van; las de la combinada llegan con ella.
        this.resolverDotesDeRaza(anterior).forEach((d) => this.quitarDoteDeRaza(d));

        this.racialesOpcionalesRaza = opcionales;
        this.razaBaseSeleccionadaCompleta = this.copiarRaza(anterior);
        this.razaSeleccionada = nueva;
        pj.Raza = nueva;
        pj.RazaBase = this.construirRazaSimpleDesdeRaza(anterior);
        // Sus rasgos y sus sortílegas: los de la raza de antes se van y entran los de la combinada (con lo que conserve de ella).
        this.estadoFlujo.ventajas.baseRaciales = [
            ...(this.estadoFlujo.ventajas.baseRaciales ?? []).filter((racial) => !deLaAnterior(racial?.Origen)),
            ...this.asignarOrigenRaciales(this.copiarRaciales(nueva.Raciales), nueva.Nombre),
        ];
        pj.Sortilegas = [
            ...(pj.Sortilegas ?? []).filter((sortilega) => !deLaAnterior(sortilega?.Origen)),
            ...this.asignarOrigenSortilegas(this.copiarSortilegas(nueva.Sortilegas), nueva.Nombre),
        ];
        this.agregarDotesDeRaza(nueva);
        this.aplicarIdiomasAutomaticos(nueva.Nombre, nueva.Idiomas ?? []);
        // Las aptitudes de sus clases que sustituye la mutada (el clérigo convertido: reprender en lugar de expulsar).
        this.sustituirEspecialesDeLaRaza();
        this.recalcularTipoYSubtiposDerivados();
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCombate();
        return true;
    }

    // --- El nivel de dragón (dragones, tanda 6) --------------------------------------------------------------------------

    /**
     * Pasa el personaje guardado (hidratado con `iniciarSubidaDesdeFicha`) de su raza a su edad, `actual`, al paso siguiente,
     * `nueva` (las dos como las da la API: `GET /razas/{id}/pasos-edad/{idPaso}` o, con una raza mutada, la combinada sobre
     * su base a esa edad): un nivel de dragón (*Draconomicón*, págs. 142-144; contrato: `personajes.md`, «El avance de
     * edad»). Como `adquirirRazaMutada`, rehace lo que sale de la raza sin tocar lo demás: los ajustes de característica de
     * la categoría nueva (en la base de sus puntuaciones), sus rasgos (sin los opcionales que ya eligió), sus sortílegas y
     * las dotes de su raza, y con el recálculo de la creación sus DG, su ataque base, sus salvaciones, su armadura natural,
     * su tamaño y sus velocidades. La edad no cambia (la apuntó el cumpleaños). Registra lo que dan sus DG nuevos (los
     * incrementos y las dotes por DG totales); sus puntos de habilidad, con `iniciarDistribucionHabilidadesDelNivelDeDragon`,
     * y su lanzamiento racial, si sube, con `hayLanzamientoRacialPendiente`. `null` sin raza o sin el paso nuevo.
     */
    tomarNivelDeDragon(actual: Raza, nueva: Raza): NivelDeDragonTomado | null {
        const paso = nueva?.Paso_edad ?? null;
        if (!paso)
            return null;
        const origen = `Nivel de dragón (${`${paso.Categoria?.Nombre ?? ''}`.trim().toLocaleLowerCase('es')}, ${toInt(paso.Dgs)} DG)`;
        return this.cambiarARazaConOtrosDg(actual, nueva, origen, (pj) => {
            pj.IdPasoEdad = paso.Id;
            pj.CategoriaEdad = categoriaEdadDelPaso(paso);
        });
    }

    /**
     * Añadir DG raciales en una sesión a un PNJ cuya raza avanza (API 1.36.0; *Manual de monstruos*, págs. 290-294;
     * contrato: `personajes.md`, «Añadir DG raciales en una sesión»): como el nivel de dragón, pasa el personaje guardado de
     * su raza con sus DG de ahora, `actual`, a la raza con `dgs` DG raciales totales, `nueva` (las dos como las da la API:
     * `GET /razas/{id}/avance-dg/{dgs}` o, con una raza mutada, la combinada sobre su base avanzada). Rehace lo que sale de
     * la raza (las puntuaciones y la armadura natural de su tamaño, sus DG, su ataque base, sus salvaciones, su tamaño) y
     * registra lo que dan sus DG nuevos (los incrementos y las dotes por sus DG totales); sus puntos de habilidad, con
     * `iniciarDistribucionHabilidadesDelNivelDeDragon`. `null` sin raza o si no le añade ningún DG.
     */
    tomarAvanceDg(actual: Raza, nueva: Raza, dgs: number): NivelDeDragonTomado | null {
        if (toInt(dgs) <= toNumber(actual?.Dgs_adicionales?.Cantidad))
            return null;
        return this.cambiarARazaConOtrosDg(actual, nueva, `DG raciales (${toInt(dgs)} DG)`, (pj) => pj.DgsRacialesAvance = toInt(dgs));
    }

    /**
     * Lo común del nivel de dragón y de los DG raciales de una sesión: el personaje hidratado pasa de su raza `actual` a
     * `nueva`, que solo cambia en lo que dan sus DG (o su edad), sin tocar lo demás. `anotar` guarda en el personaje lo
     * que dice cuál es (su paso de edad o sus DG raciales totales). Lo que dan sus DG nuevos se registra con `origen`.
     */
    private cambiarARazaConOtrosDg(actual: Raza, nueva: Raza, origen: string, anotar: (pj: Personaje) => void): NivelDeDragonTomado | null {
        const delMotor = this.razaSeleccionada;
        // Con otro cuerpo no se sabe qué parte de esos DG es del cuerpo y cuál de su raza: la API tampoco lo calcula.
        if (!delMotor || !actual || !nueva || this.personajeCreacion.Cuerpo)
            return null;
        const pj = this.personajeCreacion;
        const tomado: NivelDeDragonTomado = {
            dgsAntes: toNumber(actual.Dgs_adicionales?.Cantidad),
            modInteligenciaAntes: toNumber(pj.ModInteligencia),
            modInteligenciaTrasLaCategoria: toNumber(pj.ModInteligencia),
        };
        const raza = this.copiarRaza(nueva);
        const nombres = new Set([delMotor.Nombre, actual.Nombre, raza.Nombre].map((n) => normalizarTexto(`${n ?? ''}`)));
        const deLaRaza = (origenRasgo: unknown) => nombres.has(normalizarTexto(`${origenRasgo ?? ''}`));

        this.cambiarAjusteDeRaza(actual, raza);
        [...this.resolverDotesDeRaza(delMotor), ...(actual !== delMotor ? this.resolverDotesDeRaza(actual) : [])]
            .forEach((d) => this.quitarDoteDeRaza(d));
        this.razaSeleccionada = raza;
        pj.Raza = raza;
        // Sus rasgos: los de su raza nueva, con los opcionales que ya eligió.
        this.estadoFlujo.ventajas.baseRaciales = [
            ...(this.estadoFlujo.ventajas.baseRaciales ?? []).filter((r) => !deLaRaza(r?.Origen) || toInt(r?.Opcional) > 0),
            ...this.asignarOrigenRaciales(this.copiarRaciales(raza.Raciales).filter((r) => toInt(r?.Opcional) <= 0), raza.Nombre),
        ];
        pj.Sortilegas = [
            ...(pj.Sortilegas ?? []).filter((s) => !deLaRaza(s?.Origen)),
            ...this.asignarOrigenSortilegas(this.copiarSortilegas(raza.Sortilegas), raza.Nombre),
        ];
        anotar(pj);
        this.agregarDotesDeRaza(raza);
        this.recalcularTipoYSubtiposDerivados();
        this.recalcularEfectosConservandoVentajas();
        this.recalcularDerivadasPorCombate();
        tomado.modInteligenciaTrasLaCategoria = toNumber(pj.ModInteligencia);

        // Lo que dan sus DG nuevos: los incrementos y las dotes por DG totales (y las de su raza, si da más).
        this.registrarAumentosPendientesPorProgresion(origen);
        this.registrarDotesPendientesPorRazaExtras(origen);
        this.registrarDotesPendientesPorProgresion(origen);
        return tomado;
    }

    /**
     * Devolver la vida a un muerto viviente de clase de monstruo (*Libris Mortis*, pág. 35; contrato en `personajes.md`,
     * «Devolver la vida a un muerto viviente»): lo contrario de `adquirirRazaMutada`. El personaje guardado (hidratado con
     * su raza mutada y su base, y ya sin los niveles de la clase de monstruo: `perderNivelEnElMotor`) vuelve a su raza de
     * antes, entera: los ajustes de característica de la de antes en lugar de los de la mutada (`actual`, la combinada que da
     * la API sobre su base; sin ella, la del motor), sin los rasgos, las sortílegas, las dotes ni los idiomas que solo traía
     * la mutada, con los rasgos de la base que no tenga, las aptitudes que la raza sustituía otra vez de la tabla de su clase
     * (`especialesDevueltos`) y el tipo y los subtipos de la base con sus plantillas (sin el agrandado). La Constitución deja
     * de estar perdida y vuelve con la puntuación `constitucion` (la guardada, o 2 menos), y su modificador vuelve a sumar.
     * No se añade ninguna dote (el contrato no lo admite). `false` si no tiene una raza mutada sobre una base.
     */
    devolverLaRazaBase(actual: Raza | null, constitucion: number | null): boolean {
        const mutada = this.razaSeleccionada;
        const anterior = this.razaBaseSeleccionadaCompleta;
        if (!mutada || !anterior || !esRazaMutada(mutada))
            return false;
        const ajustes = actual ?? mutada;
        const nueva = this.copiarRaza(anterior);
        const pj = this.personajeCreacion;
        const nombresMutada = new Set([normalizarTexto(`${mutada.Nombre ?? ''}`), normalizarTexto(`${ajustes.Nombre ?? ''}`)]);
        const deLaMutada = (origen: unknown) => nombresMutada.has(normalizarTexto(`${origen ?? ''}`));

        // La base de sus puntuaciones lleva el ajuste de su raza: el de la de antes en lugar del de la mutada.
        this.cambiarAjusteDeRaza(ajustes, nueva);

        // Las dotes de la mutada se van, salvo las que da también la de antes (no se añade ninguna).
        const deLaBase = this.resolverDotesDeRaza(nueva);
        const mismaDote = (a: DoteDeRaza, b: DoteDeRaza) => toInt(a.dote?.Id) === toInt(b.dote?.Id) && mismoExtra(a.idExtra, b.idExtra);
        [...this.resolverDotesDeRaza(mutada), ...(actual ? this.resolverDotesDeRaza(actual) : [])]
            .filter((d) => !deLaBase.some((b) => mismaDote(b, d)))
            .forEach((d) => this.quitarDoteDeRaza(d));

        this.racialesOpcionalesRaza = this.copiarRaciales(nueva.Raciales).filter((racial) => toInt(racial?.Opcional) > 0);
        this.razaBaseSeleccionadaCompleta = null;
        this.razaSeleccionada = nueva;
        pj.Raza = nueva;
        pj.RazaBase = null;
        // Sus rasgos y sus sortílegas: los de la mutada se van y vuelven los de la de antes que no tenga (sin los opcionales,
        // que ya eligió al crearlo).
        const raciales = (this.estadoFlujo.ventajas.baseRaciales ?? []).filter((racial) => !deLaMutada(racial?.Origen));
        const conRacial = new Set(raciales.map((racial) => normalizarTexto(racial?.Nombre ?? '')));
        this.estadoFlujo.ventajas.baseRaciales = [
            ...raciales,
            ...this.asignarOrigenRaciales(this.copiarRaciales(nueva.Raciales)
                .filter((racial) => toInt(racial?.Opcional) <= 0 && !conRacial.has(normalizarTexto(racial?.Nombre ?? ''))), nueva.Nombre),
        ];
        const sortilegas = (pj.Sortilegas ?? []).filter((sortilega) => !deLaMutada(sortilega?.Origen));
        const conSortilega = new Set(sortilegas.map((s) => normalizarTexto(`${s?.Conjuro?.Nombre ?? ''}`)));
        pj.Sortilegas = [
            ...sortilegas,
            ...this.asignarOrigenSortilegas(this.copiarSortilegas(nueva.Sortilegas)
                .filter((s) => !conSortilega.has(normalizarTexto(`${s?.Conjuro?.Nombre ?? ''}`))), nueva.Nombre),
        ];
        // Los idiomas que solo traía la mutada.
        const idiomasDeLaBase = new Set((nueva.Idiomas ?? []).map((i) => normalizarTexto(i?.Nombre ?? '')));
        const seQueda = (idioma: { Nombre?: string; Origen?: string; } | null | undefined) =>
            !deLaMutada(idioma?.Origen) || idiomasDeLaBase.has(normalizarTexto(idioma?.Nombre ?? ''));
        pj.Idiomas = (pj.Idiomas ?? []).filter(seQueda);
        this.estadoFlujo.ventajas.baseIdiomas = (this.estadoFlujo.ventajas.baseIdiomas ?? []).filter(seQueda);
        // Las aptitudes que sustituía, otra vez de la tabla de su clase (el clérigo vuelve a expulsar).
        this.devolverEspecialesSustituidos(ajustes.Especiales_sustituidos ?? mutada.Especiales_sustituidos ?? []);
        this.recalcularTipoYSubtiposDerivados();
        this.recalcularEfectosConservandoVentajas();
        // La Constitución vuelve con su puntuación (sin ella, la que tenga la base del motor).
        if (constitucion !== null)
            this.devolverCaracteristica('Constitucion', constitucion);
        this.recalcularDerivadasPorCombate();
        return true;
    }

    /** Una característica que tenía perdida y vuelve a tener, con esa puntuación final (al menos 1). */
    private devolverCaracteristica(key: CaracteristicaKey, puntuacion: number): void {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        if (!base || this.esCaracteristicaPerdida(key))
            return;
        const varios = (this.personajeCreacion.CaracteristicasVarios?.[key] ?? []).reduce((acc, mod) => acc + toNumber(mod?.valor), 0);
        base[key] = Math.max(1, toInt(puntuacion)) - varios;
        this.aplicarCaracteristicasFinalesDesdeBase();
    }

    /**
     * Le quita al personaje guardado una plantilla que tiene (contrato en `personajes.md`, «Perder una plantilla») con todo lo
     * que le daba, menos los rasgos que se quedan para siempre (`Se_pierde.Conserva`), que siguen con ella como origen. Las
     * características que le quitaba vuelven con su puntuación (`puntuaciones`). Da cuáles vuelven, o `null` si no la tiene.
     */
    quitarPlantillaDeLaFicha(idPlantilla: number, puntuaciones: Readonly<Partial<Record<CaracteristicaKey, number>>> = {}): CaracteristicaKey[] | null {
        const id = toInt(idPlantilla);
        const plantillas = this.estadoFlujo.plantillas;
        const plantilla = plantillas.seleccionadas.find((p) => toInt(p?.Id) === id);
        if (!plantilla)
            return null;
        const pj = this.personajeCreacion;
        const origen = normalizarTexto(this.origenDePlantilla(plantilla));
        const esSuyo = (deDonde: unknown) => normalizarTexto(`${deDonde ?? ''}`) === origen;
        const perdidas = CARACTERISTICAS.filter((key) => this.esCaracteristicaPerdida(key));

        const base = this.estadoFlujo.ventajas.baseRaciales ?? [];
        const conserva = new Set((plantilla.Se_pierde?.Conserva ?? []).map((rasgo) => toInt(rasgo.Id)));
        const seQuedan = (pj.Raciales ?? []).filter((racial) => conserva.has(toInt(racial?.Id)) && esSuyo(racial?.Origen)
            && !base.some((r) => toInt(r?.Id) === toInt(racial?.Id)));
        this.estadoFlujo.ventajas.baseRaciales = [...base, ...this.copiarRaciales(seQuedan)];

        plantillas.seleccionadas = plantillas.seleccionadas.filter((p) => p !== plantilla);
        plantillas.confirmadasIds = plantillas.confirmadasIds.filter((p) => toInt(p) !== id);
        plantillas.otorgadasRazaIds = (plantillas.otorgadasRazaIds ?? []).filter((p) => toInt(p) !== id);
        this.plantillasConDotesDecididas.delete(id);
        // Sus dotes, también las que recibió por cumplir sus prerrequisitos, que el recálculo no vuelve a mirar.
        pj.DotesContextuales = (pj.DotesContextuales ?? []).filter((d) => !esSuyo((d?.Contexto as any)?.Origen));
        pj.Dotes = (pj.Dotes ?? []).filter((d) => !esSuyo(d?.Origen));
        this.sincronizarDotesDerivadas();
        pj.Sortilegas = (pj.Sortilegas ?? []).filter((s) => !esSuyo(s?.Origen));

        this.recalcularTipoYSubtiposDerivados();
        this.recalcularEfectosConservandoVentajas();
        const vuelven = perdidas.filter((key) => !this.esCaracteristicaPerdida(key));
        vuelven.forEach((key) => this.devolverCaracteristica(key, toInt(puntuaciones[key])));
        this.recalcularDerivadasPorCombate();
        return vuelven;
    }

    /**
     * La base de sus puntuaciones (`getBaseCaracteristicas`, que lleva el ajuste de su raza) con los ajustes de `a` en lugar
     * de los de `de`, salvo en las características perdidas: al adquirir una raza mutada y al devolverle la de antes.
     */
    private cambiarAjusteDeRaza(de: Raza, a: Raza): void {
        const base = this.estadoFlujo.ventajas.baseCaracteristicas;
        if (base)
            CARACTERISTICAS.forEach((key) => {
                if (!this.esCaracteristicaPerdida(key))
                    base[key] = toNumber(base[key]) - toNumber(de.Modificadores?.[key]) + toNumber(a.Modificadores?.[key]);
            });
    }

    /**
     * Quita del personaje una dote de su raza (`resolverDotesDeRaza`): la de las contextuales con su id, su extra y su origen,
     * y la de la lista con su nombre y su origen. Al adquirir una raza mutada (las de la de antes) y al devolverle la de antes
     * (las que solo traía la mutada).
     */
    private quitarDoteDeRaza({ dote, idExtra, origen }: DoteDeRaza): void {
        const pj = this.personajeCreacion;
        const i = (pj.DotesContextuales ?? []).findIndex((d) => toInt(d?.Dote?.Id) === toInt(dote?.Id)
            && toInt(d?.Contexto?.Id_extra) === extraComparable(idExtra)
            && normalizarTexto(`${(d?.Contexto as any)?.Origen ?? ''}`) === normalizarTexto(origen));
        if (i >= 0)
            pj.DotesContextuales.splice(i, 1);
        const j = (pj.Dotes ?? []).findIndex((d) => normalizarTexto(d?.Nombre ?? '') === normalizarTexto(dote?.Nombre ?? '')
            && normalizarTexto(d?.Origen ?? '') === normalizarTexto(origen));
        if (j >= 0)
            pj.Dotes.splice(j, 1);
    }

    /** Las aptitudes que la raza sustituía (`sustituidos`), otra vez de las tablas de sus clases (`especialesDevueltos`). */
    private devolverEspecialesSustituidos(sustituidos: ReadonlyArray<EspecialSustituido>): void {
        const deLasTablas: Personaje['Claseas'] = [];
        this.filasDeEspecialesDeSusClases().forEach(({ fila: e }) => {
            const id = toInt((e?.Especial as Record<string, any>)?.['Id']);
            if (id > 0)
                deLasTablas.push({ Id: id, Id_extra: toNumber(e?.Id_extra), Nombre: `${(e?.Especial as Record<string, any>)?.['Nombre'] ?? ''}`.trim(), Extra: `${e?.Extra ?? ''}`.trim() });
        });
        this.personajeCreacion.Claseas = especialesDevueltos(this.personajeCreacion.Claseas ?? [], sustituidos, deLasTablas,
            (e) => ({ id: toInt(e?.Id), extra: extraComparable(e?.Id_extra) }));
    }

    /**
     * El modificador de Inteligencia al tomar el nivel `indice` de su orden (sin los incrementos de después); −1, antes del
     * primero. Lo usan el reparto de la corrección y la vuelta a la vida (los ×4 del nivel que pasa a ser su primer DG).
     */
    modInteligenciaAlNivel(indice: number): number {
        const orden = this.personajeCreacion?.Orden_niveles ?? [];
        const idInteligencia = CARACTERISTICAS.indexOf('Inteligencia') + 1;
        const despues = orden.slice(Math.max(0, indice + 1)).flatMap((n) => n?.elecciones ?? [])
            .filter((e) => e.tipo === 'incremento' && toInt(e.idElemento) === idInteligencia)
            .reduce((acc, e) => acc + Math.max(1, toInt(e.valor)), 0);
        return modificadorCaracteristica(toNumber(this.personajeCreacion?.Inteligencia) - despues);
    }

    /**
     * Los pasos del reparto de los rangos de la corrección, en el orden de la creación: los DG raciales que cuentan, los de
     * sus plantillas y cada nivel de clase de su orden, con su nivel de personaje (el tope de los rangos).
     */
    pasosDelRepartoDeRangos(): PasoRepartoRangos[] {
        const pasos: PasoRepartoRangos[] = [];
        const dgRaza = !this.dgRacialSustituible() ? this.dgsRacialesEfectivos() : 0;
        if (dgRaza > 0)
            pasos.push({ tipo: 'raza_dg', indice: null, etiqueta: `DG raciales (${dgRaza})`, nivelPersonaje: dgRaza });
        const dgPlantillas = dgsDePlantillas(this.estadoFlujo.plantillas.seleccionadas ?? []);
        if (dgPlantillas > 0)
            pasos.push({ tipo: 'plantilla_dg', indice: null, etiqueta: `DG de plantilla (${dgPlantillas})`, nivelPersonaje: dgRaza + dgPlantillas });
        let nivelPersonaje = dgRaza + dgPlantillas;
        (this.personajeCreacion?.Orden_niveles ?? []).forEach((n, i) => {
            const clase = this.claseDelCatalogo(n?.idClase);
            if (!esNivelSinAvance(clase, toInt(n?.nivelClase)) || esClaseDeLinea(clase))
                nivelPersonaje++;
            pasos.push({
                tipo: 'clase', indice: i, nivelPersonaje,
                etiqueta: mayusculaInicial(etiquetaDelNivel(i, clase?.Nombre, n?.nivelClase)),
            });
        });
        return pasos;
    }

    /** Empieza el reparto: todos los rangos a 0 y sin los rangos apuntados en sus niveles. */
    empezarRepartoDeRangos(): void {
        (this.personajeCreacion?.Habilidades ?? []).forEach((h) => h.Rangos = 0);
        (this.personajeCreacion?.Orden_niveles ?? []).forEach((n) => n.elecciones = (n.elecciones ?? []).filter((e) => e.tipo !== 'rangos'));
        this.estadoFlujo.habilidades = this.crearHabilidadesFlujoBase();
    }

    /**
     * Abre el reparto de un paso con las reglas de la creación: sus puntos con la Inteligencia de entonces (×4 en el primer
     * nivel del personaje), sus habilidades de clase y el tope de su nivel; los de un nivel de clase se apuntan en él al
     * cerrarlo (`cerrarDistribucionHabilidades`). `false` si el paso no da puntos.
     */
    abrirPasoDelRepartoDeRangos(paso: PasoRepartoRangos): boolean {
        const modInicial = this.modInteligenciaAlNivel(-1);
        let abierto = false;
        if (paso.tipo === 'raza_dg')
            abierto = this.iniciarDistribucionHabilidadesPorRazaDG(false, 'clases', modInicial);
        else if (paso.tipo === 'plantilla_dg')
            abierto = this.iniciarDistribucionHabilidadesPorPlantillasDG(undefined, modInicial);
        else
            abierto = this.abrirRepartoDelNivelDelOrden(toInt(paso.indice), {
                primerNivel: toInt(paso.indice) === 0 && !primerDgEsRacial(this.getPartesNivelPersonaje()),
                modInteligencia: this.modInteligenciaAlNivel(toInt(paso.indice)),
            });
        if (abierto)
            this.estadoFlujo.habilidades.nivelPersonajeReferencia = Math.max(1, toInt(paso.nivelPersonaje));
        return abierto && toInt(this.estadoFlujo.habilidades.puntosTotales) > 0;
    }

    /**
     * Abre el reparto del nivel `indice` de su orden, ya hecho, con la clase de ese nivel (`opciones`, las de
     * `iniciarDistribucionHabilidadesPorClase` salvo su nivel de clase): el de la corrección (`abrirPasoDelRepartoDeRangos`)
     * y el de la vuelta a la vida (`abrirRepartoEnNivel`). `false` sin ese nivel o sin su clase.
     */
    private abrirRepartoDelNivelDelOrden(indice: number, opciones: { primerNivel?: boolean; modInteligencia?: number; puntos?: number; }): boolean {
        const nivel = this.personajeCreacion?.Orden_niveles?.[toInt(indice)];
        const clase = nivel ? this.claseDelCatalogo(nivel.idClase) : null;
        if (!nivel || !clase)
            return false;
        this.nivelEnCurso = { idClase: toInt(nivel.idClase), nivelClase: toInt(nivel.nivelClase) };
        return this.iniciarDistribucionHabilidadesPorClase(clase, { ...opciones, nivelClase: toInt(nivel.nivelClase) });
    }

    // --- Lo que cambia en un nivel ya hecho (la vuelta a la vida con niveles después) -----------------------------------

    /**
     * Abre el reparto de `puntos` en el nivel `indice` de su orden, ya hecho: con el coste de la clase de ese nivel y el tope
     * de su nivel de personaje de ahora; los rangos se apuntan en ese nivel al cerrarlo (`cerrarDistribucionHabilidades`).
     * Lo usa la vuelta a la vida con niveles después (los puntos que vuelven de los rangos que pasan del máximo y los ×4
     * del nivel que pasa a ser su primer DG). `false` sin ese nivel, sin su clase o sin puntos.
     */
    abrirRepartoEnNivel(indice: number, puntos: number): boolean {
        return toInt(puntos) >= 1 && this.abrirRepartoDelNivelDelOrden(indice, { puntos: toInt(puntos) });
    }

    /**
     * Si un rango de la habilidad comprado en un nivel de `clase` costó 1 punto (es de esa clase, o de todas: los raciales)
     * o 2. Sin lo anotado de esa clase (un borrador de antes), si la tiene marcada de clase.
     */
    esHabilidadDeClaseDe(habilidad: Personaje['Habilidades'][number], clase: Clase): boolean {
        const deLaClase = this.habilidadesDeClaseDe(clase);
        return this.esDeEsasDeClase(deLaClase ?? this.habilidadesSiempreDeClase(), habilidad) || (!deLaClase && !!habilidad?.Clasea);
    }

    /**
     * La habilidad del catálogo de la sesión (no personalizada) de unos rangos del registro (`idHabilidad`, `idExtra`): sin
     * extra, la habilidad guarda -1 y la elección no lo lleva (0), y son la misma (`mismoExtra`). Lo usan quitar
     * los rangos de un nivel perdido y la vuelta a la vida con niveles después.
     */
    habilidadDeLaEleccion(idHabilidad: unknown, idExtra: unknown): Personaje['Habilidades'][number] | undefined {
        return (this.personajeCreacion?.Habilidades ?? []).find((x) => !x?.Custom && toInt(x?.Id) === toInt(idHabilidad)
            && mismoExtra(idExtraHabilidadParaGuardar(x), idExtra));
    }

    /**
     * Un incremento de característica (+1) pendiente, apuntado en el nivel `indice` de su orden, ya hecho: el que le falta al
     * volver a contar los de cada 4 niveles de personaje (la vuelta a la vida con niveles después). Se resuelve con
     * `aplicarAumentosCaracteristica`, que lo apunta en ese nivel. `false` sin ese nivel.
     */
    registrarIncrementoEnNivel(indice: number): boolean {
        const nivel = this.personajeCreacion?.Orden_niveles?.[toInt(indice)];
        if (!nivel)
            return false;
        const clase = this.claseDelCatalogo(nivel.idClase);
        this.aumentosPendientesCaracteristica = [...this.aumentosPendientesCaracteristica, {
            ...this.crearPendienteAumento(1, origenDeNivelDeClase(clase?.Nombre ?? 'Clase', toInt(nivel.nivelClase)), DESCRIPCION_AUMENTO_POR_PROGRESION),
            nivel: { idClase: toInt(nivel.idClase), nivelClase: toInt(nivel.nivelClase) },
        }];
        return true;
    }

    /** Lo elegido en el nivel `indice` de su orden (su registro), cambiado: sin el incremento que pierde, con los rangos que quedan. */
    fijarEleccionesDelNivel(indice: number, elecciones: PersonajeCreateNivelEleccionDto[]): void {
        const nivel = this.personajeCreacion?.Orden_niveles?.[toInt(indice)];
        if (nivel)
            nivel.elecciones = (elecciones ?? []).map((e) => ({ ...e }));
    }

    /** El estado del motor para el borrador de la subida (el mismo que el de la creación, sin la cuenta). */
    exportarEstadoSubida(): unknown {
        return this.construirBorradorLocal('subida');
    }

    /** Vuelve al estado de un borrador de la subida (`exportarEstadoSubida`). `false` si no vale. */
    restaurarEstadoSubida(estado: unknown): boolean {
        if (!this.esBorradorLocalValido(estado as NuevoPersonajeDraftV1, 'subida'))
            return false;
        this.hidratarDesdeBorradorLocal(estado as NuevoPersonajeDraftV1);
        return true;
    }

    /**
     * Los PG del personaje (`services/utils/puntos-golpe.ts`, Manual del jugador cap. 3): cada DG, lo que sale en su dado
     * + Constitución (mínimo 1 por DG); el máximo solo en el primer DG del personaje, racial o de clase (Guía del DM,
     * pág. 172; con 1 DG racial o menos, el primer nivel de clase ocupa su lugar); los DG de plantilla también suman; y
     * los bonos de las dotes (`Modificadores.Pg_a_n` por DG, todos los DG, y `Modificadores.Pg_a`).
     */
    calcularVidaFinalAleatoria(): ResultadoCalculoVidaFinal {
        const raza = this.razaSeleccionada;
        const plantillas = this.estadoFlujo.plantillas.seleccionadas ?? [];
        const partes = this.getPartesNivelPersonaje(plantillas);
        const bonoDotes = this.resolverBonosPgsDesdeDotes();
        const reglaConstitucion = this.resolverModConstitucionParaVida();

        const flags = {
            dadosGolpe: false,
            dgsRacialesExtra: false,
            plantillasDgsAdicionales: false,
            plantillasAumentoReduccionDgs: false,
            plantillasActualizacionDgsRazaClase: false,
            dotesSumaAdicionalDgs: bonoDotes.bonoPlano !== 0 || bonoDotes.bonoPorDadoClase !== 0 || bonoDotes.divisoresPorDg.length > 0,
        };

        let dadoRacial = this.resolverCarasDadoRacialParaVida(raza);
        // Una plantilla que actualiza los DG (liche, vampiro, fantasma) cambia el dado de todos, también los de clase.
        const dadoComun = this.dadoComunDePlantillas(plantillas);
        plantillas.forEach((plantilla) => {
            const dadoDirecto = this.resolverDadoDesdePlantilla(plantilla);
            const pasoDado = toInt(plantilla?.Modificacion_dg?.Id_paso_modificacion);
            const actualizaDg = toBoolean(plantilla?.Actualiza_dg);

            if (dadoDirecto > 0 && dadoDirecto > dadoRacial)
                dadoRacial = dadoDirecto;
            else if (pasoDado !== 0)
                dadoRacial = this.aplicarPasoDado(dadoRacial, pasoDado);


            flags.plantillasAumentoReduccionDgs = flags.plantillasAumentoReduccionDgs || pasoDado !== 0;
            flags.plantillasActualizacionDgsRazaClase = flags.plantillasActualizacionDgsRazaClase || actualizaDg;
            flags.plantillasDgsAdicionales = flags.plantillasDgsAdicionales || dgsDePlantilla(plantilla) > 0;
        });

        const nivelesClase: GrupoDadosGolpe[] = (this.personajeCreacion.desgloseClases ?? [])
            .filter((entrada) => toInt(entrada?.Nivel) > 0)
            .flatMap((entrada) => {
                const clase = this.obtenerClaseDeDesglose(entrada);
                const idClase = toInt(clase?.Id) || toInt(entrada?.Id) || undefined;
                const caras = (nivelClase?: number) => dadoComun
                    ?? (carasDado(dadoDelNivel(clase, nivelClase ? this.sustitucionDelNivelDeClase(clase, nivelClase) : null)) || dadoRacial);
                // Con niveles de sustitución con otro DG (el guerrero enano, d12), un grupo por tramo del mismo dado, en el
                // orden de sus niveles (la k-ésima tirada de la clase es su k-ésimo nivel: `construirNivelesCreacion`).
                if (this.sustitucionesTomadasDe(clase).length > 0) {
                    const grupos: GrupoDadosGolpe[] = [];
                    for (let nivel = 1; nivel <= toInt(entrada.Nivel); nivel++) {
                        if (!daDgEnNivel(clase, nivel))
                            continue;
                        const ultimo = grupos[grupos.length - 1];
                        if (ultimo && ultimo.caras === caras(nivel))
                            ultimo.cantidad++;
                        else
                            grupos.push({ cantidad: 1, caras: caras(nivel), idClase });
                    }
                    return grupos;
                }
                // Una clase con tabla por nivel (las de monstruo) solo da DG en sus niveles con `Dg` (`clase-niveles.ts`).
                return [{ cantidad: dgsDeClase(clase, toInt(entrada.Nivel)), caras: caras(), idClase }];
            })
            .filter((grupo) => grupo.cantidad > 0);
        flags.dadosGolpe = nivelesClase.length > 0;

        // Los DG de una plantilla (los del animal de un licántropo) con la Con de su forma animal: la del personaje + lo
        // que sube en esa forma (Manual de monstruos, «Licántropo», «DG y puntos de golpe»).
        const dgsPlantillas: GrupoDadosGolpe[] = plantillas
            .filter((plantilla) => dgsDePlantilla(plantilla) > 0)
            .map((plantilla) => ({
                cantidad: dgsDePlantilla(plantilla),
                caras: carasDado(plantilla?.Licantronia_dg?.Dado) || dadoRacial,
                modConstitucion: this.modConstitucionFormaAnimal(plantilla, reglaConstitucion),
            }));
        const resultado = calcularPuntosGolpe({
            dgsRaciales: { cantidad: partes.dgsRaza, caras: dadoComun ?? dadoRacial },
            nivelesClase,
            dgsPlantillas,
            modConstitucion: reglaConstitucion.modificador,
            bonoPorDg: bonoDotes.bonoPorDadoClase,
            bonoPlano: bonoDotes.bonoPlano,
            divisoresPorDg: bonoDotes.divisoresPorDg,
            tirar: (caras) => this.randomInt(1, caras),
        });
        // Los DG raciales que cuentan los decide `calcularPuntosGolpe` (con 1 o menos, el primer nivel de clase ocupa su lugar).
        flags.dgsRacialesExtra = resultado.dgsRaciales > 0;
        // Los PG adicionales de su tipo por su tamaño (el constructo, MM, pág. 315): se suman una vez, sin dado.
        const pgAdicionales = Math.max(0, toInt(this.razaDelCuerpo?.Pg_adicionales));
        // Y los de sus aptitudes (Ignorar castigo, «+12 PG»; tanda 8a de las reglas épicas).
        const pgAptitudes = this.pgDeAptitudes();

        return {
            total: resultado.total + pgAdicionales + pgAptitudes,
            maximo: resultado.maximo + pgAdicionales + pgAptitudes,
            detalle: {
                constitucionAplicada: reglaConstitucion.aplica,
                modificadorConstitucion: reglaConstitucion.modificador,
                tiradasAleatorias: resultado.tiradas,
                dgsRaciales: resultado.dgsRaciales,
                nivelesClase: nivelesClase.reduce((acc, grupo) => acc + grupo.cantidad, 0),
                bonoPlanoDotes: bonoDotes.bonoPlano,
                bonoPorDadoClaseDotes: bonoDotes.bonoPorDadoClase,
                pgsConstitucionDgsPlantillas: dgsPlantillas
                    .reduce((suma, grupo) => suma + toInt(grupo.modConstitucion) * toInt(grupo.cantidad), 0),
                pgAdicionales,
                pgAptitudes,
                dados: resultado.dados,
                flags,
            },
        };
    }

    /**
     * El modificador de Constitución de los DG del animal de una plantilla: el de la Con del personaje + lo que sube en su
     * forma animal (`Modificadores_forma_animal.Constitucion`; un humano de Con 11 con lobo, +4: Con 15, +2). Sin
     * Constitución (perdida o por su tipo), 0, como los demás DG.
     */
    private modConstitucionFormaAnimal(plantilla: Plantilla, regla: { aplica: boolean; modificador: number; }): number {
        if (!regla.aplica)
            return 0;
        const ajuste = toInt(plantilla?.Modificadores_forma_animal?.Constitucion);
        return ajuste === 0
            ? regla.modificador
            : modificadorCaracteristica(toNumber(this.personajeCreacion?.Constitucion) + ajuste);
    }

    private randomInt(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    private resolverModConstitucionParaVida(): { aplica: boolean; modificador: number; } {
        if (this.sinPuntuacionDeConstitucion())
            return { aplica: false, modificador: 0 };
        return {
            aplica: true,
            modificador: toNumber(this.personajeCreacion?.ModConstitucion),
        };
    }

    /** Las caras de los DG raciales: el dado de la raza, el del personaje en curso o el de su tipo de criatura. */
    private resolverCarasDadoRacialParaVida(raza: Raza | null): number {
        return carasDado(raza?.Dgs_adicionales?.Dado)
            || Math.max(0, toInt(this.personajeCreacion?.Dados_golpe))
            || this.resolverDadoGolpeTipoActual();
    }

    /**
     * Los PG que dan las dotes del personaje: `Modificadores.Pg_a` (Dureza, +3), `Modificadores.Pg_a_n` (+N por DG) y los
     * del incarnum (Corazón de incarnum, la reserva; Cuerpo fortalecido por el incarnum, 2 por dote de incarnum), que
     * calcula el bloque `incarnum` del borrador como la API (`puntosGolpe`).
     */
    private resolverBonosPgsDesdeDotes(): { bonoPlano: number; bonoPorDadoClase: number; divisoresPorDg: number[]; } {
        const dotes = this.personajeCreacion.DotesContextuales ?? [];
        const deDotes = dotes.reduce((acc, entrada) => ({
            bonoPlano: acc.bonoPlano + toInt(entrada?.Dote?.Modificadores?.['Pg_a']),
            bonoPorDadoClase: acc.bonoPorDadoClase + toInt(entrada?.Dote?.Modificadores?.['Pg_a_n']),
        }), { bonoPlano: 0, bonoPorDadoClase: 0 });
        // ⌊DG ÷ divisor⌋ (`Modificadores.Pg_por_dg_divisor`: Chakra del corazón abierto, 2; reglas épicas, tanda 2).
        const divisoresPorDg = dotes.map((entrada) => toInt(entrada?.Dote?.Modificadores?.['Pg_por_dg_divisor'])).filter((d) => d >= 1);
        const incarnum = (this.getIncarnumBorrador()?.puntosGolpe ?? []).reduce((suma, parte) => suma + toInt(parte.valor), 0);
        return { ...deDotes, bonoPlano: deDotes.bonoPlano + incarnum, divisoresPorDg };
    }

    private esCaracteristicaAumentoValida(value: string): value is CaracteristicaKey {
        return (CARACTERISTICAS as string[]).includes(`${value ?? ''}`.trim());
    }

    /** El nivel de los rangos máximos (`nivelDeRangos`). */
    private getNivelDeRangos(): number {
        return nivelDeRangos(this.getPartesNivelPersonaje());
    }

    /** Su nivel de personaje sin los niveles de su línea de sangre (`nivelSinLinea`). */
    private getNivelSinLinea(): number {
        return nivelSinLinea(this.getPartesNivelPersonaje());
    }

    /**
     * El nivel de clase recién aplicado es el primero del personaje: no hay otros niveles de clase ni DG raciales (esos
     * fueron su primer DG). Los DG de una plantilla no cuentan: el animal de un licántropo nunca es su primer DG (Manual
     * de monstruos), así que su primer nivel de clase sí lleva el ×4.
     */
    esPrimerNivelDelPersonaje(): boolean {
        return this.getNivelClasesActual() <= 1 && !primerDgEsRacial(this.getPartesNivelPersonaje());
    }

    /** La suma de los niveles de clase del personaje (`desgloseClases`), sin DG ni ajuste de nivel. */
    private getNivelClasesActual(): number {
        return (this.personajeCreacion?.desgloseClases ?? [])
            .reduce((acc, clase) => acc + toNumber(clase?.Nivel), 0);
    }

    /**
     * Las dotes de la progresión (1 en el primer nivel y otra cada 3: 3, 6, 9…; Manual del jugador, cap. 3), sin las de los
     * DG raciales, que da la raza (`Dgs_adicionales.Dotes_extra`). Si el primer DG no fue racial, su dote es de esta
     * progresión, también con DG de plantilla (un humano licántropo lobo guerrero 1: 3 DG, 2 dotes). En los niveles de una
     * clase con tabla (las de monstruo), solo las de su tabla (`hitosDotesProgresion`, `clase-niveles.ts`).
     */
    private getHitosDotesProgresion({ sinDgsDePlantillas = false }: { sinDgsDePlantillas?: boolean; } = {}): number[] {
        const partes = this.getPartesNivelPersonaje();
        return hitosDotesProgresion({
            dgsRaza: partes.dgsRaza,
            dgsPlantillas: sinDgsDePlantillas ? 0 : partes.dgsPlantillas,
            clases: this.clasesDelDesglose(),
        });
    }

    /**
     * Los huecos de dote que abren los DG de sus plantillas (el animal de un licántropo) y que ya llenan las dotes no
     * adicionales de esas plantillas: «añade las del animal a las de la criatura base; si así tiene más de las que tocan
     * por sus DG totales, las de más son adicionales» (MM1, pág. 178). Son las dotes que dan sus DG (las de los hitos con
     * ellos menos las de sin ellos), como mucho las que no son adicionales (`Contexto.Adicional`: la «(B)» del animal y la
     * Voluntad de hierro del licántropo). Sale de los datos: cualquier plantilla que añada DG.
     */
    private getHuecosDeDoteLlenosPorPlantillas(): number {
        const noAdicionales = (this.estadoFlujo.plantillas.seleccionadas ?? [])
            .filter((plantilla) => dgsDePlantilla(plantilla) > 0)
            .reduce((total, plantilla) => total + (plantilla?.Dotes ?? [])
                .filter((entrada) => toNumber(entrada?.Dote?.Id) > 0 && (entrada?.Contexto as { Adicional?: boolean; } | undefined)?.Adicional !== true)
                .length, 0);
        if (noAdicionales < 1)
            return 0;
        const deSusDgs = this.getHitosDotesProgresion().length - this.getHitosDotesProgresion({ sinDgsDePlantillas: true }).length;
        return Math.max(0, Math.min(noAdicionales, deSusDgs));
    }


    private crearPendienteAumento(valor: number, origen: string, descripcion: string): AumentoCaracteristicaPendiente {
        return {
            id: this.secuenciaAumentoPendiente++,
            valor: Math.max(1, toInt(valor)),
            origen: `${origen ?? ''}`.trim(),
            descripcion: `${descripcion ?? ''}`.trim(),
            nivel: this.nivelEnCurso ? { ...this.nivelEnCurso } : null,
        };
    }

    private resolverValorAumentoDesdeEspecial(especialNivel: ClaseEspecialNivel): number {
        const especialRaw = (especialNivel?.Especial ?? {}) as Record<string, any>;
        const candidatos = [
            especialRaw?.['Modificadores']?.['Caracteristica'],
            especialRaw?.['modificadores']?.['caracteristica'],
            especialRaw?.['Bonificadores']?.['Caracteristica'],
            especialRaw?.['bonificadores']?.['caracteristica'],
            especialRaw?.['Caracteristica'],
            especialRaw?.['caracteristica'],
        ];

        for (const candidato of candidatos) {
            const valor = toInt(candidato);
            if (valor > 0)
                return valor;
        }

        return 0;
    }

    /** Si la aptitud del nivel deja elegir un enemigo predilecto: su marca `Otorga_enemigo_predilecto` (API 1.26.0; antes,
     * por su nombre, que también pedía elegir en las de enemigo fijo, como «Enemigo predilecto (diablos)»). */
    private esEspecialEnemigoPredilecto(especialNivel: ClaseEspecialNivel | null | undefined): boolean {
        return toBoolean((especialNivel?.Especial as Record<string, any> | undefined)?.['Otorga_enemigo_predilecto']);
    }

    private esCaracteristicaPerdida(key: CaracteristicaKey): boolean {
        return caracteristicasPerdidasDe(this.personajeCreacion)[key];
    }

    private setCaracteristicaPerdida(key: CaracteristicaKey, estado: any, _origen?: string): void {
        const valor = toBoolean(estado);
        const perdidasActuales = {
            ...this.personajeCreacion.Caracteristicas_perdidas,
            [key]: valor,
        };
        this.personajeCreacion.Caracteristicas_perdidas = perdidasActuales;

        if (key === 'Constitucion')
            this.personajeCreacion.Constitucion_perdida = valor;
    }

    private sincronizarAliasConstitucionPerdida(): void {
        this.personajeCreacion.Constitucion_perdida = this.esCaracteristicaPerdida('Constitucion');
        this.personajeCreacion.Caracteristicas_perdidas = {
            ...this.personajeCreacion.Caracteristicas_perdidas,
            Constitucion: this.personajeCreacion.Constitucion_perdida,
        };
    }

    /**
     * Las características que quita el tipo actual: la Constitución si el tipo no la tiene (`Pierde_constitucion`), salvo
     * que uno de sus subtipos la conserve (`Conserva_constitucion` del catálogo de subtipos: el constructo viviente del
     * forjado, *Escenario de campaña de Eberron*, pág. 17). Sale de los datos, no del nombre; como la API.
     */
    private sincronizarCaracteristicasPerdidasConTipoActual(subtipos: SubtipoRef[] = this.personajeCreacion?.Subtipos ?? []): void {
        this.setCaracteristicaPerdida('Constitucion', this.tipoQuitaLaConstitucion(this.personajeCreacion?.Tipo_criatura, subtipos), 'tipo_criatura');
        // Un subtipo sin Fuerza (el incorporal, MM págs. 306 y 312; C23): la pierde mientras lo tenga, como la Constitución.
        this.setCaracteristicaPerdida('Fuerza', pierdeFuerzaPorSubtipos(this.catalogoSubtipos, subtipos), 'subtipo');
    }

    private tipoQuitaLaConstitucion(tipo: TipoCriatura | null | undefined, subtipos: SubtipoRef[]): boolean {
        return toBoolean(tipo?.Pierde_constitucion) && !this.algunoConservaLaConstitucion(subtipos);
    }

    private algunoConservaLaConstitucion(subtipos: ReadonlyArray<{ Id?: number; }> | null | undefined): boolean {
        const conservan = new Set(this.catalogoSubtipos
            .filter((subtipo) => subtipo?.Conserva_constitucion === true)
            .map((subtipo) => toNumber(subtipo?.Id)));
        return (subtipos ?? []).some((subtipo) => conservan.has(toNumber(subtipo?.Id)));
    }

    private aplicarPerdidasSinGenerador(): void {
        CARACTERISTICAS.forEach((key) => {
            if (!this.esCaracteristicaPerdida(key))
                return;
            this.setValorCaracteristica(key, 0);
            this.setModCaracteristica(key, 0);
        });
        this.sincronizarAliasConstitucionPerdida();
    }

    private asignarOrigenRaciales(raciales: RacialDetalle[], origen: string): RacialDetalle[] {
        const origenNormalizado = `${origen ?? ''}`.trim();
        if (origenNormalizado.length < 1)
            return raciales;
        return raciales.map((racial) => ({
            ...racial,
            Origen: `${racial?.Origen ?? ''}`.trim() || origenNormalizado,
        }));
    }

    private asignarOrigenSortilegas(sortilegas: AptitudSortilega[], origen: string): AptitudSortilega[] {
        const origenNormalizado = `${origen ?? ''}`.trim();
        if (origenNormalizado.length < 1)
            return sortilegas;
        return sortilegas.map((sortilega) => ({
            ...sortilega,
            Origen: `${sortilega?.Origen ?? ''}`.trim() || origenNormalizado,
        }));
    }

    private asignarOrigenRasgosTipo(rasgos: any, nombreTipo: string): any[] {
        const origenTipo = `${nombreTipo ?? ''}`.trim();
        const listado = Array.isArray(rasgos)
            ? rasgos
            : (rasgos && typeof rasgos === 'object' ? Object.values(rasgos) : []);
        return listado.map((rasgo: any) => {
            const origen = `${rasgo?.Origen ?? rasgo?.origen ?? ''}`.trim();
            return {
                ...rasgo,
                Origen: origen.length > 0 ? origen : (origenTipo.length > 0 ? origenTipo : undefined),
            };
        });
    }

    private crearCaracteristicasVariosVacias() {
        return {
            Fuerza: [],
            Destreza: [],
            Constitucion: [],
            Inteligencia: [],
            Sabiduria: [],
            Carisma: [],
        };
    }

    private inicializarHabilidadesBase(force: boolean): void {
        if (this.estadoFlujo.ventajas.catalogoHabilidades.length < 1)
            return;

        if (!force && this.personajeCreacion.Habilidades.length > 0)
            return;

        this.personajeCreacion.Habilidades = this.estadoFlujo.ventajas.catalogoHabilidades
            .map((h) => this.habilidadSesionDesdeCatalogo(h, (clave) => this.modificadorPorCaracteristica(clave)))
            .sort(porNombre);
    }

    /** Una habilidad de la ficha con las especialidades que admite, las del catálogo. */
    private conSusEspecialidades(habilidad: Personaje['Habilidades'][number]): Personaje['Habilidades'][number] {
        const delCatalogo = habilidad.Custom ? null : this.buscarDefinicionHabilidadCatalogo(toNumber(habilidad.Id), '', false);
        if (!delCatalogo)
            return habilidad;
        const { Soporta_extra, Extras } = this.habilidadSesionDesdeCatalogo(delCatalogo, () => 0);
        return { ...habilidad, Soporta_extra, Extras };
    }

    /**
     * Una habilidad del catálogo con la forma de las del personaje, sin rangos ni extra elegido. `modificador` da el de
     * su característica (el del personaje o el de su compañero animal).
     */
    private habilidadSesionDesdeCatalogo(
        h: HabilidadBasicaDetalle,
        modificador: (clave: CaracteristicaKey) => number
    ): Personaje['Habilidades'][number] {
        const carKey = this.resolverCaracteristicaPorIdOTexto(h.Id_caracteristica, h.Caracteristica);
        return {
            Id: toNumber(h.Id_habilidad),
            Nombre: `${h.Nombre ?? ''}`,
            Clasea: false,
            Entrenada: !!h.Entrenada,
            Car: this.etiquetaCaracteristica(carKey, h.Caracteristica),
            Mod_car: modificador(carKey),
            Rangos: 0,
            Rangos_varios: 0,
            Extra: '',
            Extra_bloqueado: false,
            Varios: '',
            Custom: false,
            Soporta_extra: !!h.Soporta_extra,
            Extras: (h.Extras ?? []).map((extra) => ({
                Id_extra: toNumber(extra?.Id_extra),
                Extra: `${extra?.Extra ?? ''}`,
                Descripcion: `${extra?.Descripcion ?? ''}`,
            })),
            Bonos_varios: [],
        };
    }

    /**
     * La característica de cada habilidad y su modificador. En las del catálogo, la que le da el tipo del personaje
     * (`Habilidades_caracteristica`: un muerto viviente suma el Carisma a Concentración, Manual de monstruos, pág. 317) o,
     * si su tipo no la cambia, la de la habilidad en el catálogo: así vuelve a la suya si deja de ser de ese tipo. Como la
     * API en la ficha guardada.
     */
    private actualizarModsHabilidadesPorCaracteristica(): void {
        const tipo = this.tipoCriaturaParaHabilidades();
        this.personajeCreacion.Habilidades = this.personajeCreacion.Habilidades.map((h) => {
            const car = h.Custom ? `${h.Car ?? ''}` : this.caracteristicaDeHabilidadDelCatalogo(h, tipo);
            return {
                ...h,
                Car: car,
                Mod_car: this.modificadorPorCaracteristica(this.resolverCaracteristicaPorTexto(car)),
            };
        });
    }

    /** El tipo del personaje en curso, del catálogo de tipos si está cargado (con sus datos al día). */
    private tipoCriaturaParaHabilidades(): TipoCriatura | null {
        const actual = this.personajeCreacion?.Tipo_criatura ?? null;
        return this.buscarTipoCriaturaPorId(toNumber(actual?.Id)) ?? actual;
    }

    /** El texto de la característica de una habilidad del catálogo con el tipo `tipo` (`Car` de la ficha en curso). */
    private caracteristicaDeHabilidadDelCatalogo(h: Personaje['Habilidades'][number], tipo: TipoCriatura | null): string {
        const id = toNumber(h.Id);
        const porTipo = caracteristicaDeHabilidadPorTipo(tipo, id);
        if (porTipo)
            return NOMBRES_CARACTERISTICAS[porTipo];
        const delCatalogo = this.buscarDefinicionHabilidadCatalogo(id, '', false);
        if (!delCatalogo)
            return `${h.Car ?? ''}`;
        return this.etiquetaCaracteristica(
            this.resolverCaracteristicaPorIdOTexto(delCatalogo.Id_caracteristica, delCatalogo.Caracteristica),
            delCatalogo.Caracteristica);
    }

    private sanitizarSeleccionesVentajas(): void {
        const idsVentajas = new Set(this.estadoFlujo.ventajas.catalogoVentajas.map(v => v.Id));
        const idsDesventajas = new Set(this.estadoFlujo.ventajas.catalogoDesventajas.map(v => v.Id));

        this.estadoFlujo.ventajas.seleccionVentajas = this.estadoFlujo.ventajas.seleccionVentajas
            .filter(v => idsVentajas.has(v.id))
            .slice(0, MAX_VENTAJAS_SELECCIONABLES);
        this.estadoFlujo.ventajas.seleccionDesventajas = this.estadoFlujo.ventajas.seleccionDesventajas
            .filter(v => idsDesventajas.has(v.id));
    }

    private sanitizarIdiomasEnVentajas(): void {
        const idsIdiomas = new Set(this.estadoFlujo.ventajas.catalogoIdiomas.map(i => i.Id));
        this.estadoFlujo.ventajas.seleccionVentajas = this.estadoFlujo.ventajas.seleccionVentajas.map((seleccion) => {
            if (!seleccion.idioma)
                return seleccion;
            return {
                ...seleccion,
                idioma: idsIdiomas.has(seleccion.idioma.Id) ? seleccion.idioma : null,
            };
        });
    }

    private resolverCaracteristicaPorIdOTexto(id: number, texto: string): CaracteristicaKey {
        return caracteristicaPorId(id) ?? this.resolverCaracteristicaPorTexto(texto);
    }

    /** La característica del texto; si no se reconoce ninguna, Destreza. */
    private resolverCaracteristicaPorTexto(texto: string): CaracteristicaKey {
        return caracteristicaPorTexto(texto) ?? 'Destreza';
    }

    private etiquetaCaracteristica(key: CaracteristicaKey, fallback: string): string {
        const fallbackValue = `${fallback ?? ''}`.trim();
        if (fallbackValue.length > 0)
            return fallbackValue;
        return key;
    }

    private modificadorPorCaracteristica(key: CaracteristicaKey): number {
        if (key === 'Fuerza')
            return this.personajeCreacion.ModFuerza;
        if (key === 'Destreza')
            return this.personajeCreacion.ModDestreza;
        if (key === 'Constitucion')
            return this.personajeCreacion.ModConstitucion;
        if (key === 'Inteligencia')
            return this.personajeCreacion.ModInteligencia;
        if (key === 'Sabiduria')
            return this.personajeCreacion.ModSabiduria;
        return this.personajeCreacion.ModCarisma;
    }

    private setValorCaracteristica(key: CaracteristicaKey, valor: number): void {
        (this.personajeCreacion as Record<string, any>)[key] = toNumber(valor);
    }

    private setModCaracteristica(key: CaracteristicaKey, mod: number): void {
        const prop = `Mod${key}`;
        (this.personajeCreacion as Record<string, any>)[prop] = toNumber(mod);
    }

    private mapPlantillaParaPersonaje(plantilla: Plantilla) {
        return {
            Id: toNumber(plantilla.Id),
            Nombre: `${plantilla.Nombre ?? ''}`,
            Ataques: `${plantilla.Ataques ?? ''}`,
            Ataque_completo: `${plantilla.Ataque_completo ?? ''}`,
            Id_tamano: toNumber(plantilla.Tamano?.Id),
            Tamano: `${plantilla.Tamano?.Nombre ?? '-'}`,
            Id_tamano_pasos: toNumber(plantilla.Modificacion_tamano?.Id_paso_modificacion),
            Tamano_pasos: `${plantilla.Modificacion_tamano?.Nombre ?? '-'}`,
            // Pendiente para aplicacion de efectos: si Tipo_dado es "Elegir", no altera los dados de golpe del personaje.
            Id_dados_golpe: toNumber(plantilla.Tipo_dado?.Id_tipo_dado),
            Dados_golpe: `${plantilla.Tipo_dado?.Nombre ?? '-'}`,
            Id_dados_golpe_pasos: toNumber(plantilla.Modificacion_dg?.Id_paso_modificacion),
            Dados_golpe_pasos: `${plantilla.Modificacion_dg?.Nombre ?? '-'}`,
            Actualiza_dgs: !!plantilla.Actualiza_dg,
            Multiplicador_dgs_lic: toNumber(plantilla.Licantronia_dg?.Multiplicador),
            Tipo_dgs_lic: `${plantilla.Licantronia_dg?.Dado ?? ''}`,
            Suma_dgs_lic: toNumber(plantilla.Licantronia_dg?.Suma),
            Correr: toNumber(plantilla.Movimientos?.Correr),
            Nadar: toNumber(plantilla.Movimientos?.Nadar),
            Volar: toNumber(plantilla.Movimientos?.Volar),
            Maniobrabilidad: `${plantilla.Maniobrabilidad?.Nombre ?? '-'}`,
            Trepar: toNumber(plantilla.Movimientos?.Trepar),
            Excavar: toNumber(plantilla.Movimientos?.Excavar),
            Ataque_base: toNumber(plantilla.Ataque_base),
            Ca: `${plantilla.Ca ?? ''}`,
            Reduccion_dano: `${plantilla.Reduccion_dano ?? ''}`,
            Resistencia_conjuros: `${plantilla.Resistencia_conjuros ?? ''}`,
            Resistencia_elemental: `${plantilla.Resistencia_elemental ?? ''}`,
            Velocidades: `${plantilla.Velocidades ?? ''}`,
            Iniciativa: toNumber(plantilla.Iniciativa),
            Presa: toNumber(plantilla.Presa),
            Ajuste_nivel: toNumber(plantilla.Ajuste_nivel),
            Heredada: !!plantilla.Nacimiento,
        };
    }

    private crearPersonajeBase(): Personaje {
        return {
            Id: 0,
            Nombre: '',
            ownerUid: null,
            visible_otros_usuarios: this.visibilidadPorDefectoPersonajes,
            // Qué se crea (PJ o PNJ) se elige lo primero; hasta entonces, sin dato.
            tipo: null,
            IdPasoEdad: null,
            DgsRacialesAvance: null,
            CategoriaEdad: null,
            Id_region: 0,
            Region: {
                Id: 0,
                Nombre: 'Sin región',
            },
            Raza: {
                Id: 0,
                Nombre: '',
                Ajuste_nivel: 0,
                Tamano: {
                    Id: 0,
                    Nombre: '-',
                    Modificador: 0,
                    Modificador_presa: 0,
                },
                Dgs_adicionales: {
                    Cantidad: 0,
                    Dado: '',
                    Tipo_criatura: '',
                },
                Manual: '',
                Clase_predilecta: '',
                Modificadores: {
                    Fuerza: 0,
                    Destreza: 0,
                    Constitucion: 0,
                    Inteligencia: 0,
                    Sabiduria: 0,
                    Carisma: 0,
                },
                Oficial: true,
            },
            RazaBase: null,
            ProgresionLanzador: { selecciones: [] },
            ProgresionMoldeador: { selecciones: [] },
            ConjurosAdicionales: { selecciones: [] },
            Niveles_lanzador: [],
            Clases: '',
            desgloseClases: [],
            Personalidad: '',
            Contexto: '',
            Campana: 'Sin campaña',
            Trama: 'Trama base',
            Subtrama: 'Subtrama base',
            Archivado: false,
            Ataque_base: '0',
            Ca: 10,
            Armadura_natural: 0,
            Ca_desvio: 0,
            Ca_varios: 0,
            Presa: 0,
            Presa_varios: [],
            Iniciativa_varios: [],
            Tipo_criatura: {
                Id: 0,
                Nombre: '-',
                Descripcion: '',
                Manual: '',
                Id_tipo_dado: 0,
                Tipo_dado: 0,
                Id_ataque: 0,
                Id_fortaleza: 0,
                Id_reflejos: 0,
                Id_voluntad: 0,
                Id_puntos_habilidad: 0,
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
                Oficial: false,
            },
            Subtipos: [],
            Fuerza: 10,
            ModFuerza: 0,
            Destreza: 10,
            ModDestreza: 0,
            Constitucion: 10,
            ModConstitucion: 0,
            Caracteristicas_perdidas: {
                Fuerza: false,
                Destreza: false,
                Constitucion: false,
                Inteligencia: false,
                Sabiduria: false,
                Carisma: false,
            },
            Constitucion_perdida: false,
            Inteligencia: 10,
            ModInteligencia: 0,
            Sabiduria: 10,
            ModSabiduria: 0,
            Carisma: 10,
            ModCarisma: 0,
            CaracteristicasVarios: this.crearCaracteristicasVariosVacias(),
            NEP: 0,
            Experiencia: 0,
            Deidad: DEIDAD_SIN_SELECCION,
            // El neutral auténtico, de los datos (vacío si aún no se han leído: la creación lo pone al leerlos).
            Alineamiento: nombreBasicoDesdeVector(0, 0),
            Genero: 'Sin genero',
            Vida: 0,
            Correr: 0,
            Nadar: 0,
            Volar: 0,
            Trepar: 0,
            Excavar: 0,
            Oficial: true,
            Dados_golpe: 0,
            Pgs_lic: 0,
            Jugador: '',
            Edad: 0,
            Altura: 0,
            Peso: 0,
            Rds: [],
            Rcs: [],
            Res: [],
            Escuela_especialista: {
                Nombre: 'Cualquiera',
                Calificativo: 'Cualquiera',
            },
            Disciplina_especialista: {
                Nombre: 'Ninguna',
                Calificativo: 'Ninguna',
            },
            Disciplina_prohibida: 'Ninguna',
            Capacidad_carga: {
                Ligera: 0,
                Media: 0,
                Pesada: 0,
            },
            Salvaciones: {
                fortaleza: {
                    modsClaseos: [],
                    modsVarios: [],
                },
                reflejos: {
                    modsClaseos: [],
                    modsVarios: [],
                },
                voluntad: {
                    modsClaseos: [],
                    modsVarios: [],
                },
            },
            Dominios: [],
            competencia_arma: [],
            competencia_armadura: [],
            competencia_grupo_arma: [],
            competencia_grupo_armadura: [],
            Plantillas: [],
            Familiares: [],
            Companeros: [],
            Conjuros: [],
            Claseas: [],
            Raciales: [],
            Habilidades: [],
            Dotes: [],
            DotesContextuales: [],
            enemigosPredilectos: [],
            Auto_reparto: null,
            Ventajas: [],
            Idiomas: [],
            Sortilegas: [],
            Escuelas_prohibidas: [],
        };
    }
}
