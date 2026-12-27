import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, forwardRef } from '@angular/core';
import { AbstractControl, FormBuilder, Validators } from '@angular/forms';
import { Subject, take, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { avisarGuardado, avisarSinPermisos } from '../insercion-marco/avisos-insercion';
import { CLASE } from 'src/app/services/utils/nombres-de-catalogo';
import { EdicionDeCatalogo } from '../insercion-marco/edicion-de-catalogo';
import { ErroresDeFormulario } from '../insercion-marco/errores-de-formulario';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { alternarControl, quitarFila } from '../insercion-marco/filas-repetibles';
import { OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { puedeGestionarCatalogo } from 'src/app/services/utils/permisos-catalogo';
import {
    Clase,
    ClaseConjuroEspecialRef,
    ClaseEscuelaEspecialista,
    ClaseHabilidadPorDisciplina,
    ClaseLibroConjuros,
    ClaseMutationRequest,
    ClaseNivelConjuroRequisito,
    ClaseNivelDetalle,
    ClaseNivelMutation,
    ClasePrerrequisitos,
    ClaseAumentoClaseLanzadoraCatalogItem,
    ClaseProgressionCatalogItem,
    ClasePuntosHabilidadCatalogItem,
} from 'src/app/interfaces/clase';
import { TipoDadoCatalogItem } from 'src/app/interfaces/raza-catalogos';
import { AlineamientoBasicoCatalogItem } from 'src/app/interfaces/alineamiento';
import { ClaseMoldeado } from 'src/app/interfaces/incarnum';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { EscuelaConjuros } from 'src/app/interfaces/escuela-conjuros';
import { ExtraDetalle } from 'src/app/interfaces/extra';
import { HabilidadBasicaDetalle } from 'src/app/interfaces/habilidad';
import { Manual } from 'src/app/interfaces/manual';
import {
    PrerequisiteCatalogContext,
    PrerequisiteCatalogItem,
    PrerequisiteCatalogKey,
    PrerequisiteRowModel,
    PrerequisiteType,
} from '../prerrequisito-editor/prerrequisito-editor.models';
import {
    arePrerequisitesIncomplete,
    buildPrerequisitePayload,
    findCatalogName,
    getPrerequisiteCatalogsForTypes,
    getPrerequisiteDefinition,
    getPrerequisiteTypeOptions,
    TIPOS_PRERREQUISITO_SOLO_PLANTILLA,
} from '../prerrequisito-editor/prerrequisito-editor.registry';
import { PrerrequisitosTiposService } from 'src/app/services/prerrequisitos-tipos.service';
import { RazaCatalogosService } from 'src/app/services/raza-catalogos.service';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { CLAVES_PRERREQUISITOS, ClaseService } from 'src/app/services/clase.service';
import { AptitudEspecialService } from 'src/app/services/aptitud-especial.service';
import { ConjuroCatalogosService } from 'src/app/services/conjuro-catalogos.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { DominioService } from 'src/app/services/dominio.service';
import { DoteService } from 'src/app/services/dote.service';
import { EnemigoPredilectoService } from 'src/app/services/enemigo-predilecto.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { EspecialService } from 'src/app/services/especial.service';
import { ExtraService } from 'src/app/services/extra.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { IdiomaService } from 'src/app/services/idioma.service';
import { ManualService } from 'src/app/services/manual.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RazaService } from 'src/app/services/raza.service';
import { RegionService } from 'src/app/services/region.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { UserService } from 'src/app/services/user.service';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { NIVELES_DE_CONJURO } from 'src/app/services/utils/reglas-magia';
import { CatalogosDeExtrasDeDote, opcionesDeExtraDeDote } from 'src/app/services/utils/dote-extras-soportados';
import { extraConTipoArma } from 'src/app/services/utils/extras-dotes';
import { claseDeLaRaza, puedeLlevarClase } from 'src/app/services/utils/clases-de-monstruo';
import { dgsDeClase, tieneTablaPorNivel } from 'src/app/services/utils/clase-niveles';
import { Raza } from 'src/app/interfaces/raza';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import { nombreCombinacionAlineamiento } from 'src/app/services/utils/alineamiento-contrato';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { extrasDisponiblesDeDote, tiposDeDoteDelCatalogo } from 'src/app/services/utils/dote-mapper';
import { textoOSinEspecificar } from 'src/app/services/utils/texto-sin-especificar';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA, opcionDeHabilidad, opcionesDeExtrasDeHabilidad } from 'src/app/services/utils/habilidad-extra-visible';
import { CLAVES_PRERREQUISITOS_INCARNUM } from 'src/app/services/utils/incarnum';
import {
    CAMPOS_CLASE,
    PASOS_CLASE,
    PrerrequisitoDeClaseConservado,
    claveDePrerrequisitoDeClase,
    clavesPrerrequisitoEditablesDeClase,
    falloDeLaProgresionEpica,
    falloDeTablaDeNiveles,
    ProgresionEpicaDeClase,
    prerrequisitosDeClase,
    tipoDePrerrequisitoDeClase,
} from 'src/app/services/utils/clase-formulario';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CatalogoBuscadorComponent } from '../catalogo-buscador/catalogo-buscador.component';
import { HabilidadCustomModalComponent } from '../habilidad-custom-modal/habilidad-custom-modal.component';
import { InsercionMarcoComponent } from '../insercion-marco/insercion-marco.component';
import { NuevaEspecialComponent } from '../nueva-especial/nueva-especial.component';
import { PrerrequisitoEditorHostComponent } from '../prerrequisito-editor/prerrequisito-editor-host.component';
import { PrerrequisitosConservadosComponent } from '../prerrequisito-editor/prerrequisitos-conservados.component';
import { ResistenciasEnergiaEditorComponent } from '../resistencias-energia-editor/resistencias-energia-editor.component';
import { esNombreComodin } from 'src/app/services/utils/comodin';
import { CompetenciasEditorComponent, CompetenciasElegidas, OpcionesDeCompetencias, opcionesDeCompetencias } from '../competencias-editor/competencias-editor.component';
import {
    FilaResistenciaEnergia,
    cuerpoDeResistenciasDeAptitud,
    filasDeResistenciasDeAptitud,
    problemaDeResistenciasEnergia,
} from 'src/app/services/utils/resistencias-energia-formulario';

interface NombreIdItem {
    Id: number;
    Nombre: string;
}

/**
 * Los campos de una dote o una aptitud por nivel que se devuelven tal cual (`ClaseRelacionNivelRow.conservado`); de ellos,
 * el editor cambia `Cuenta_como_clase` (`cuentaComoDeRelacion`, tanda 8d) y los de las dotes de la tabla de la tanda 9
 * (`Otra_si_la_tiene`, `Dote_extra_de` y `Extra_a_distancia`; regla 6.1 del dictamen; `Se_pierde_ex`, C1 de su revisión; y
 * `Otra_que_la_pida`, la otra que ha de pedir la de la tabla).
 */
const CAMPOS_CONSERVADOS_NIVEL = [
    'Extra_arma_deidad', 'Id_enemigo_predilecto_fijo', 'Cuenta_como_clase', 'Otra_si_la_tiene', 'Dote_extra_de', 'Extra_a_distancia',
    'Se_pierde_ex', 'Otra_que_la_pida',
] as const;

/** Las marcas de una dote de la tabla que pone y quita el editor (`alternarMarcaDeDote`; tanda 9). */
type MarcaDeDoteDeLaTabla = 'Otra_si_la_tiene' | 'Otra_que_la_pida' | 'Se_pierde_ex' | 'Extra_a_distancia';

/** El extra «Elegir» de una dote de un nivel (`clases_dotes.id_extra` 0; la API lo lee con `Extra_comodin: "elegir"`). */
const ID_EXTRA_DOTE_ELEGIR = 0;

interface ClaseHabilidadRow {
    uid: string;
    tipo: 'base' | 'custom';
    id_habilidad: number;
    id_extra: number;
    /** `null`: llegó sin texto (el relleno «No especifica» de la base sale `null`) y se devuelve como «No especifica». */
    varios: string | null;
    busqueda: string;
    extraBusqueda: string;
}

/** Una habilidad que es de clase solo con un alineamiento básico (`Habilidades.Por_alineamiento`). */
interface ClaseHabilidadAlineamientoRow {
    uid: string;
    id_habilidad: number;
    busqueda: string;
    /** `ID_EXTRA_HABILIDAD_SIN_EXTRA` (-1): sin extra. */
    id_extra: number;
    extraBusqueda: string;
    id_alineamiento: number;
}

/** Un conjuro de la lista propia de la clase (`Conjuros.Listado`). */
interface ClaseConjuroListadoRow {
    uid: string;
    id_conjuro: number;
    nombre: string;
    nivel: number;
    espontaneo: boolean;
}

interface ClaseRelacionNivelRow {
    uid: string;
    tipo: 'dote' | 'especial';
    nivel: number;
    id: number;
    /** El código de la base tal cual (el especial, 0 «Nada» sin extra; la dote, -1); -1 en un especial nuevo: sin elegir. */
    id_extra: number;
    opcional: number;
    id_interno: number;
    id_especial_requerido: number;
    id_dote_requerida: number;
    busqueda: string;
    extraBusqueda: string;
    /**
     * Lo que la fila guardada lleva aparte (`Extra_arma_deidad`, `Id_enemigo_predilecto_fijo` y `Cuenta_como_clase`: la
     * furia del ojo de Gruumsh, como bárbaro, tanda 8b, que se elige bajo la fila desde la tanda 8d): se devuelve tal cual,
     * porque la API reescribe la fila con lo que llega y, sin esto, lo perdería al guardar.
     */
    conservado: {
        Extra_arma_deidad?: boolean;
        Id_enemigo_predilecto_fijo?: number;
        Cuenta_como_clase?: { Id: number; Nombre: string; };
        Otra_si_la_tiene?: boolean;
        Otra_que_la_pida?: boolean;
        Dote_extra_de?: { Id: number; Nombre: string; };
        Extra_a_distancia?: boolean;
        Se_pierde_ex?: boolean;
    };
    /** Las resistencias a la energía que da la aptitud en ese nivel (`Resistencias_energia` de la fila; tanda 8x). */
    resistencias: FilaResistenciaEnergia[];
    /** Cuántos extras distintos elige el personaje en una fila «Elegir» (`Elecciones`, 1 a 10; tanda 8x). */
    elecciones: number;
}

/** Un conjuro de la lista de la clase que solo da una de sus aptitudes (`Conjuros.Listado_por_especial`). */
interface ClaseConjuroPorEspecialRow {
    uid: string;
    id_conjuro: number;
    conjuroBusqueda: string;
    nivel: number;
    espontaneo: boolean;
    id_especial: number;
    especialBusqueda: string;
    /** 0: con cualquier extra de la aptitud. */
    id_extra: number;
    extraBusqueda: string;
}

/** Un nivel de conjuro que pide una aptitud o una dote (`Conjuros.Niveles_con_requisito`). */
interface ClaseNivelRequisitoRow {
    uid: string;
    nivel: number;
    tipo: 'especial' | 'dote';
    id: number;
    busqueda: string;
}

/**
 * Una fila de «Según sus niveles en una ex clase» (tandas 8e y 8f): lo que da (`Segun_ex_clase`: el paladín caído del
 * guardia negro), lo que recupera de lo que perdió (`Recupera_ex_clase`: el ronin que fue samurái) o desde cuántos niveles
 * intercambia los de la ex clase por los suyos (`Intercambio_ex_clase`). `nivel`, el de esta clase desde el que cuenta;
 * sin aptitud ni extra en el intercambio.
 */
export interface FilaExClase {
    uid: string;
    tipo: 'da' | 'recupera' | 'cambia';
    idClaseEx: number;
    nivelEx: number;
    nivel: number;
    idEspecial: number;
    idExtra: number;
    /** Los nombres con que llegó al editar (por id): se mandan si el catálogo aún no ha llegado. */
    nombres?: Record<number, string>;
}

interface ClaseNivelEditor {
    nivel: number;
    reserva_psionica: number;
    /** La reserva de esencia propia de la clase a ese nivel (total; Magic of Incarnum). */
    reserva_esencia: number;
    /** Los conjuros diarios que ese nivel da a otra clase lanzadora del personaje (el discípulo del dragón). */
    conjuros_adicionales: number;
    nivel_max_poder: number;
    /** Los aumentos de clase lanzadora de ese nivel (ids de `aumentos_clase_lanzadora`). */
    aumentos: number[];
    /**
     * La aptitud del nivel (su `Id_interno`) que pide cada aumento que la pide (`Id_especial_requerido`, tanda 10: los
     * siervos de Orcus y de Demogorgon), por el id del aumento: se conserva al guardar; el formulario no lo edita.
     */
    requisitosAumentos?: Record<number, number>;
    conjuros_diarios: Record<string, number>;
    conjuros_conocidos_nivel: Record<string, number>;
    conjuros_conocidos_total: number;
    /**
     * La tabla propia de la clase (las clases de monstruo de *Libris Mortis*; `Desglose_niveles[].Dg`, `.Dote` y
     * `.Armadura_natural`): si el nivel da un DG, si da una dote y la armadura natural **total** a ese nivel. Solo se
     * mandan con «Tabla propia»; sin ella, la clase da lo de siempre. `nivel_personaje`, solo en una clase por pasos.
     */
    dg: boolean;
    dote: boolean;
    armadura_natural: number;
    nivel_personaje: number | null;
}

type PrerrequisitoEditorItem = PrerequisiteRowModel;

/** Las claves del cuerpo con el nombre de un elemento de otro catálogo (la API solo lee su id). */
const NOMBRES_DE_CATALOGO = new Set([
    'Nombre', 'Nombre_esp', 'Habilidad', 'Extra', 'Dote_prerrequisito', 'Arma', 'Armadura', 'Grupo', 'Conjuro', 'Dominio',
    'Escuela', 'Idioma', 'Raza', 'Subtipo', 'Tamano', 'Actitud', 'Alineamiento', 'Caracteristica', 'Clase_especial',
    'Aptitud_especial',
]);

@Component({
    selector: 'app-nueva-clase',
    templateUrl: './nueva-clase.component.html',
    styleUrls: ['./nueva-clase.component.sass'],
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatButtonModule, MatCheckboxModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTooltipModule, CatalogoBuscadorComponent, HabilidadCustomModalComponent, InsercionMarcoComponent, NuevaEspecialComponent, PrerrequisitoEditorHostComponent, PrerrequisitosConservadosComponent, ResistenciasEnergiaEditorComponent, CompetenciasEditorComponent],
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => NuevaClaseComponent) }],
})
export class NuevaClaseComponent implements OnInit, OnDestroy, OnChanges, EditorDeCatalogo {
    @Input() modo: 'crear' | 'editar' = 'crear';
    @Input() idClase: number | null = null;
    @Input() editorTabKey: string = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() claseCreada = new EventEmitter<Clase>();
    @Output() claseActualizada = new EventEmitter<Clase>();

    private readonly destroy$ = new Subject<void>();
    private uidCounter = 0;
    readonly edicion = new EdicionDeCatalogo<Clase>({
        nombre: CLASE,
        modo: () => this.modo,
        id: () => this.idClase,
        obtener: (id) => this.claseSvc.getClaseFresca(id),
        hidratar: (clase) => this.hidratarDesdeClase(clase),
        foto: () => this.buildEditSnapshot(),
        destruir$: this.destroy$,
    });

    guardando = false;
    /** Los pasos del marco común de las inserciones; se puede saltar a cualquiera. */
    readonly pasos = PASOS_CLASE;
    pasoActual = 0;
    /**
     * Los errores, como en la raza, la dote y el conjuro: el de la API en el `bloque-error` del marco y, si da `field`
     * (la ruta de la clave en el cuerpo: `Conjuros.Libro.Iniciales`), en su campo y su paso (`CAMPOS_CLASE`).
     */
    readonly errores = new ErroresDeFormulario({
        campos: CAMPOS_CLASE,
        raiz: null,
        control: (campo) => this.controlDeCampo(campo),
        // Las listas (prerrequisitos, conjuros, niveles…) no son controles: su error sigue hasta volver a guardar.
        firma: (campo) => `${this.controlDeCampo(campo)?.value ?? ''}`,
        irAPaso: (paso) => this.pasoActual = paso,
    });
    puedeCrear = false;
    puedeActualizar = false;
    manuales: Manual[] = [];
    clasesCatalogo: Clase[] = [];
    armas: NombreIdItem[] = [];
    armaduras: NombreIdItem[] = [];
    /** Los catálogos del «Extra» de una dote de «Otorgados por nivel» que se elige de todo un catálogo (`opcionesDeExtraDeDote`). */
    private catalogosExtrasDeDote: CatalogosDeExtrasDeDote = { armas: [], armaduras: [], escuelas: [], habilidades: [] };
    gruposArma: NombreIdItem[] = [];
    gruposArmadura: NombreIdItem[] = [];
    /** Las opciones de `<app-competencias-editor>`, rehechas al llegar cada catálogo. */
    opcionesCompetencias: OpcionesDeCompetencias = opcionesDeCompetencias();
    private competenciasEnCache: { clave: string; elegidas: CompetenciasElegidas; } | null = null;
    idiomas: NombreIdItem[] = [];
    dotes: any[] = [];
    /** Las dotes para «Su extra, de los de» (`Dote_extra_de`; tanda 9). */
    opcionesDotes: OpcionCatalogo[] = [];
    especiales: EspecialClaseDetalle[] = [];
    extras: ExtraDetalle[] = [];
    habilidadesBase: HabilidadBasicaDetalle[] = [];
    habilidadesCustom: HabilidadBasicaDetalle[] = [];
    conjuros: any[] = [];
    /** El «sin extra» de una habilidad, para la opción «Sin extra» de la plantilla. */
    readonly sinExtraHabilidad = ID_EXTRA_HABILIDAD_SIN_EXTRA;
    /** Los conjuros para «Añadir conjuro» de la lista propia (`<app-catalogo-buscador>`). */
    opcionesConjuros: OpcionCatalogo[] = [];
    habilidadesRows: ClaseHabilidadRow[] = [];
    relacionesRows: ClaseRelacionNivelRow[] = [];
    /** La ex clase: los ids de las aptitudes de la clase que pierde (`Ex.Especiales`). */
    exEspeciales = new Set<number>();
    /** Las que pierde al caer por su conducta, si no son todas las de `exEspeciales` (`Ex.Especiales_caida`). */
    exEspecialesCaida = new Set<number>();
    /**
     * Con «Multiclase restringida»: las clases que puede tomar sin cerrarla (`Clases_multiclase_compatibles`: el paladín que
     * se hace hospitalario, El divino completo, pág. 48), con su condición si la tiene (se conserva tal como llegó: el
     * formulario aún no la edita). Sin la restricción no se manda ninguna.
     */
    compatiblesMulticlase: { Id: number; Nombre: string; Condicion?: { Id: number; Nombre: string; } | null; }[] = [];
    /** «Según sus niveles en una ex clase» (`Segun_ex_clase`, `Recupera_ex_clase` e `Intercambio_ex_clase`; tandas 8e y 8f). */
    filasExClase: FilaExClase[] = [];
    readonly camposExClase = ['Segun_ex_clase', 'Recupera_ex_clase', 'Intercambio_ex_clase'];
    /** Las aptitudes y los extras del catálogo para esas filas, en opciones del buscador (se calculan al cargarlos). */
    opcionesEspeciales: OpcionCatalogo[] = [];
    private readonly opcionesQueRecuperaPorFila = new Map<string, {
        clases: Clase[]; especiales: OpcionCatalogo[]; idClaseEx: number; idEspecial: number; opciones: OpcionCatalogo[];
    }>();
    opcionesExtras: OpcionCatalogo[] = [];
    /** Las familias de lanzadores que no la cierran (`Clases_multiclase_lanzadoras`), con su condición opcional. */
    lanzadorasMulticlase: NonNullable<Clase['Clases_multiclase_lanzadoras']> = [];
    conjurosPorEspecialRows: ClaseConjuroPorEspecialRow[] = [];
    nivelesRequisitoRows: ClaseNivelRequisitoRow[] = [];
    habilidadesAlineamientoRows: ClaseHabilidadAlineamientoRow[] = [];
    /** Las de cada disciplina psiónica (`Habilidades.Por_disciplina`): el formulario no las cambia, las conserva. */
    private habilidadesPorDisciplina: ClaseHabilidadPorDisciplina[] = [];
    listadoRows: ClaseConjuroListadoRow[] = [];
    listadoFiltro = '';
    listadoNivelFiltro: number | null = null;
    listadoNuevoNivel = 1;
    /** Lo que el editor de prerrequisitos no puede enseñar como fila: se guarda tal cual (`clase-formulario.ts`). */
    prerrequisitosConservados: PrerrequisitoDeClaseConservado[] = [];
    alineamientosBasicos: AlineamientoBasicoCatalogItem[] = [];
    tiposDadoCatalogo: TipoDadoCatalogItem[] = [];
    escuelas: EscuelaConjuros[] = [];
    readonly nivelesConjuroRequisito = NIVELES_DE_CONJURO;
    /**
     * La clase tal como llegó al editarla, para enseñar lo que la API conserva sin que este editor lo edite (Magic of
     * Incarnum: `Moldeado` y sus prerrequisitos).
     */
    private claseCargada: Clase | null = null;
    niveles: ClaseNivelEditor[] = [];
    manualBusqueda = '';
    claseOrigenBusqueda = '';
    /** Las razas de la caché que puede llevar una clase de monstruo: las mutadas y las que no tienen DG raciales ni ajuste. */
    razasConClase: Raza[] = [];
    /**
     * Las opciones de «Raza que lleva la clase»: las que no lleva otra clase (una raza es de una sola
     * clase, `mutacion_de_otra_clase`) y, al modificar, la que ya lleva aunque la caché no la tenga.
     */
    opcionesMutacion: OpcionCatalogo[] = [];
    /** El nombre de la raza que lleva la clase (el de su `Mutacion` o el de la caché). */
    mutacionNombre = '';
    /** El fallo de la tabla de DG, dotes y armadura natural que se ha visto al guardar, antes de mandar. */
    private falloTablaLocal: string | null = null;
    customModalAbierto = false;
    customModalModo: 'crear' | 'editar' = 'crear';
    customModalRowUid = '';
    customModalHabilidad: HabilidadBasicaDetalle | null = null;
    especialModalAbierto = false;
    especialModalModo: 'crear' | 'editar' = 'crear';
    especialModalRowUid = '';
    especialModalId: number | null = null;
    especialModalKey = '';
    selectorPrerrequisitosVisible = false;
    selectorPrerrequisitosFiltro = '';
    selectorPrerrequisitosTempKeys: PrerequisiteType[] = [];
    prerrequisitosEditor: PrerrequisitoEditorItem[] = [];
    prerrequisitosSeleccionados: PrerequisiteType[] = [];
    seleccionados = {
        armas: new Set<number>(),
        armaduras: new Set<number>(),
        gruposArma: new Set<number>(),
        gruposArmadura: new Set<number>(),
        idiomas: new Set<number>(),
        idiomasAdicionales: new Set<number>(),
    };
    cargandoCatalogos = new Set<PrerequisiteCatalogKey>();
    catalogosCargados = new Set<PrerequisiteCatalogKey>();
    catalogosPendientes = new Map<PrerequisiteCatalogKey, Promise<void>>();

    /** El texto de `Mod_salv_conjuros` (el que guarda la base: «Sabiduría», con tilde). */
    /** Las de la CD de los conjuros que admite la API (`Mod_cd_conjuros`). */
    readonly caracteristicasDeCd: readonly string[] = ['Inteligencia', 'Sabiduría', 'Carisma'];
    readonly caracteristicas: NombreIdItem[] = [
        { Id: 0, Nombre: 'No aplica' },
        { Id: 1, Nombre: 'Fuerza' },
        { Id: 2, Nombre: 'Destreza' },
        { Id: 3, Nombre: 'Constitución' },
        { Id: 4, Nombre: 'Inteligencia' },
        { Id: 5, Nombre: 'Sabiduría' },
        { Id: 6, Nombre: 'Carisma' },
    ];
    ataqueBaseCatalogo: ClaseProgressionCatalogItem[] = [
        { Id: 1, Nombre: 'Bueno', Valores: this.generarAtaqueBase('bueno') },
        { Id: 2, Nombre: 'Medio', Valores: this.generarAtaqueBase('medio') },
        { Id: 3, Nombre: 'Pobre', Valores: this.generarAtaqueBase('pobre') },
    ];
    salvacionCatalogo: ClaseProgressionCatalogItem[] = [
        { Id: 1, Nombre: 'Buena', Valores: this.generarSalvacion(true) },
        { Id: 2, Nombre: 'Mala', Valores: this.generarSalvacion(false) },
    ];
    puntosHabilidadCatalogo: ClasePuntosHabilidadCatalogItem[] = [
        { Id: 1, Valor: 2 },
        { Id: 2, Valor: 4 },
        { Id: 3, Valor: 6 },
        { Id: 4, Valor: 8 },
    ];
    aumentosClaseLanzadoraCatalogo: ClaseAumentoClaseLanzadoraCatalogItem[] = [];
    readonly nivelesConjuro = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    /** Solo los tipos que escribe la clase (`CLAVES_PRERREQUISITOS` sin los de Magic of Incarnum, que conserva la API). */
    private readonly tiposPrerrequisitoClase = new Set<PrerequisiteType>(
        clavesPrerrequisitoEditablesDeClase(CLAVES_PRERREQUISITOS).map((clave) => tipoDePrerrequisitoDeClase(clave)));
    readonly prerrequisitoOpciones = getPrerequisiteTypeOptions(
        (type) => !TIPOS_PRERREQUISITO_SOLO_PLANTILLA.has(type) && this.tiposPrerrequisitoClase.has(type));
    /** Las actitudes de los prerrequisitos `actitud_requerido`/`actitud_prohibido`, del catálogo (`GET /actitudes`). */
    actitudesCatalogo: PrerequisiteCatalogItem[] = [];

    private catalogosPrerrequisito: Record<string, PrerequisiteCatalogItem[]> = {
        alineamientos: [],
        aptitudes_especiales: [],
        armaduras: [],
        armas: [],
        clases: [],
        conjuros: [],
        deidades: [],
        dominios: [],
        dotes: [],
        escuelas: [],
        especiales: [],
        extras: [],
        generos: [],
        grupos_arma: [],
        grupos_armadura: [],
        habilidades: [],
        idiomas: [],
        razas: [],
        regiones: [],
        subtipos: [],
        tamanos: [],
        tipos_criatura: [],
        tipos_dote: [],
    };
    private readonly caracteristicasPrerrequisito: PrerequisiteCatalogItem[] = [...CATALOGO_CARACTERISTICAS];
    private variantes: { clave: string; items: PrerequisiteCatalogItem[]; } = { clave: '', items: [] };
    private otrasClases: { base: Clase[] | null; propia: number; items: OpcionCatalogo[]; } = { base: null, propia: 0, items: [] };
    private compatiblesPosibles: { base: OpcionCatalogo[] | null; clave: string; items: OpcionCatalogo[]; } = { base: null, clave: '', items: [] };
    private opcionesExtraDotePorId = new Map<number, PrerequisiteCatalogItem[]>();

    readonly prerrequisitosCatalogContext: PrerequisiteCatalogContext = {
        getCatalog: (type) => this.getCatalogoPrerrequisito(type),
        getCatalogName: (type, id) => this.getNombreCatalogo(type, id),
        getDoteExtraOptions: (idDote) => this.getOpcionesExtraDote(idDote),
        dotePermiteExtra: (idDote) => this.getOpcionesExtraDote(idDote).length > 0,
        admiteArmaDeidad: () => true,
        // El tope de una característica (los requisitos de criatura: «Inteligencia de 3 a 10»).
        admiteMaximoDeCaracteristica: () => true,
        admiteCamposDeClase: () => true,
        getCatalogByKey: (clave) => this.catalogoPorClave(clave),
        getGlobalExtraOptions: () => this.catalogosPrerrequisito['extras'],
        habilidadPermiteExtra: (idHabilidad) => this.habilidadesBase.some((item) => item.Id_habilidad === this.entero(idHabilidad) && item.Soporta_extra),
        getHabilidadExtraOptions: (idHabilidad) => opcionesDeExtrasDeHabilidad(this.habilidadesBase, idHabilidad),
        especialPermiteExtra: (idEspecial) => this.especiales.some((item) => item.Id === this.entero(idEspecial) && item.Extra),
    };
    readonly ensurePrerequisiteCatalogs = (types: PrerequisiteType[]) => this.asegurarCatalogosPrerrequisitos(types);

    readonly form = this.fb.group({
        nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
        descripcion: ['', [Validators.maxLength(4000)]],
        id_manual: [0, [Validators.required, Validators.min(1)]],
        pagina: [0, [Validators.min(0)]],
        oficial: [true],
        // El id de `GET /tipos-dado` (el de la raza y la plantilla); 0 hasta elegir uno.
        tipo_dado: [0, [Validators.required, Validators.min(1)]],
        puntos_habilidad_id: [2, [Validators.required, Validators.min(1)]],
        nivel_max_claseo: [20, [Validators.required, Validators.min(1), Validators.max(20)]],
        // La progresión épica (tanda 8a de las reglas épicas): vacíos, sin ella (`falloDeLaProgresionEpica`).
        solo_epica: [false],
        dote_epica_cada: [null as number | null, [Validators.min(0)]],
        dote_epica_primera: [null as number | null, [Validators.min(1)]],
        nivel_max_epico: [null as number | null, [Validators.min(1)]],
        id_ataque_base: [2, [Validators.required, Validators.min(1)]],
        fortaleza_id: [2, [Validators.required, Validators.min(1)]],
        reflejos_id: [2, [Validators.required, Validators.min(1)]],
        voluntad_id: [2, [Validators.required, Validators.min(1)]],
        mod_salv_conjuros: ['No aplica'],
        // La característica de la CD de sus conjuros, si no es la de lanzarlos; vacía, la misma.
        mod_cd_conjuros: [''],
        prestigio: [false],
        es_predilecta: [false],
        multiclase_restringida: [false],
        alineamiento_deidad: [false],
        alineamiento_deidad_igual: [false],
        // La columna de la tabla 6-4 del Manual del jugador (la edad inicial); 0, sin dato. Y si es una clase de PNJ (el VD).
        grupo_edad_inicial: [0],
        clase_pnj: [false],
        solo_pnj: [false],
        // Las clases de monstruo (*Libris Mortis*, págs. 34-35): se termina antes de tomar otra, no penaliza los PX por
        // multiclase, la raza mutada que lleva (0: ninguna) y si tiene su propia tabla de DG, dotes y armadura natural.
        progresion_obligatoria: [false],
        sin_penalizacion_multiclase: [false],
        // La ex clase (MJ págs. 26-55): si pierde su magia y si solo lo recupera con una expiación.
        ex_pierde_magia: [false],
        ex_requiere_expiacion: [false],
        ex_caida_sin_vuelta: [false],
        mutacion_id: [0],
        tabla_propia: [false],
        // Si la clase da reserva de esencia propia por nivel (el campeón incandescente): enseña su columna.
        esencia_propia: [false],
        // Si da conjuros diarios adicionales a otra clase lanzadora: enseña su columna.
        conjuros_adicionales: [false],
        competencia_arma_deidad: [false],
        aumenta_clase_lanzadora: [false],
        rol_dps: [false],
        rol_tanque: [false],
        rol_support: [false],
        rol_utilidad: [false],
        alineamiento_id: [0],
        alineamiento_nombre: ['No aplica'],
        conjuros_dependientes_alineamiento: [false],
        conjuros_divinos: [false],
        conjuros_arcanos: [false],
        conjuros_psionicos: [false],
        conocidos_total: [false],
        conocidos_nivel: [false],
        dominio: [false],
        dominio_cantidad: [0],
        puede_elegir_especialidad: [false],
        lanzamiento_espontaneo: [false],
        suma_nivel_lanzador: [false],
        clase_origen_id: [0],
        clase_origen_nombre: [''],
        escuela_especialista_id: [0],
        libro_conjuros: [false],
        libro_nivel_cero_completo: [false],
        libro_iniciales: [0, [Validators.min(0)]],
        libro_iniciales_caracteristica: [false],
        libro_por_nivel: [0, [Validators.min(0)]],
        nivel_lanzador_divisor: [1, [Validators.required, Validators.min(1)]],
    });

    constructor(
        private fb: FormBuilder,
        private userSvc: UserService,
        private claseSvc: ClaseService,
        private manualSvc: ManualService,
        private armaSvc: ArmaService,
        private armaduraSvc: ArmaduraService,
        private grupoArmaSvc: GrupoArmaService,
        private grupoArmaduraSvc: GrupoArmaduraService,
        private idiomaSvc: IdiomaService,
        private habilidadSvc: HabilidadService,
        private doteSvc: DoteService,
        private especialSvc: EspecialService,
        private aptitudEspecialSvc: AptitudEspecialService,
        private extraSvc: ExtraService,
        private conjuroSvc: ConjuroService,
        private alineamientoSvc: AlineamientoService,
        private razaSvc: RazaService,
        private dominioSvc: DominioService,
        private escuelaSvc: EscuelaConjurosService,
        private regionSvc: RegionService,
        private subtipoSvc: SubtipoService,
        private tamanoSvc: TamanoService,
        private tipoCriaturaSvc: TipoCriaturaService,
        private prerrequisitosTiposSvc: PrerrequisitosTiposService,
        private razaCatalogosSvc: RazaCatalogosService,
        private deidadSvc: DeidadService,
        private plantillaSvc: PlantillaService,
        private conjuroCatalogosSvc: ConjuroCatalogosService,
        private enemigoPredilectoSvc: EnemigoPredilectoService,
    ) { }

    ngOnInit(): void {
        void this.prerrequisitosTiposSvc.cargar();
        this.reiniciarFilas();
        this.actualizarPermisos();
        this.userSvc.acl$.pipe(takeUntil(this.destroy$)).subscribe(() => this.actualizarPermisos());
        this.userSvc.isLoggedIn$.pipe(takeUntil(this.destroy$)).subscribe(() => this.actualizarPermisos());
        this.form.controls.nivel_max_claseo.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.sincronizarNiveles());
        this.form.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.errores.seguirCambios());
        this.cargarCatalogosBase();
        this.edicion.cargarSiHaceFalta();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['modo'] || changes['idClase'])
            this.edicion.cargarSiHaceFalta();
    }

    get esModoEdicion(): boolean {
        return this.edicion.editando;
    }

    get cargandoEdicion(): boolean {
        return this.edicion.cargando;
    }

    get puedeGuardar(): boolean {
        return this.esModoEdicion ? this.puedeActualizar : this.puedeCrear;
    }

    get guardadoBloqueado(): boolean {
        return this.guardando || this.cargandoEdicion || !this.puedeGuardar;
    }

    get etiquetaAccionPrincipal(): string {
        return this.edicion.textoAccion(this.guardando);
    }

    get isDirty(): boolean {
        return this.edicion.hayCambios;
    }

    /** Si la clase tiene su propia tabla de DG, dotes y armadura natural (las clases de monstruo). */
    get tablaPropia(): boolean {
        return this.form.controls.tabla_propia.value === true;
    }

    /** Si la clase da reserva de esencia propia por nivel (`Desglose_niveles[].Reserva_esencia`). */
    get daConjurosAdicionales(): boolean {
        return this.form.controls.conjuros_adicionales.value === true;
    }

    get esenciaPropia(): boolean {
        return this.form.controls.esencia_propia.value === true;
    }

    /**
     * El error de la tabla de DG, dotes y armadura natural: el de la API (`tabla_de_niveles_incompleta` o
     * `tabla_de_niveles_no_valida`, con `field` `Desglose_niveles`) o, antes de mandar, el mismo que daría.
     */
    get errorTablaDeNiveles(): string | null {
        return this.errores.mensajeDe('Desglose_niveles') ?? this.falloTablaLocal;
    }

    /** Los DG que lleva la clase a ese nivel, como en el libro: «3d12». */
    dgsAcumulados(nivel: number): string {
        const dgs = dgsDeClase({ Desglose_niveles: this.filasDeTabla() }, nivel);
        const dado = this.tiposDadoCatalogo.find((item) => item.Id === this.entero(this.form.controls.tipo_dado.value))?.Nombre ?? '';
        return dado ? `${dgs}${dado.toLowerCase()}` : `${dgs}`;
    }

    seleccionarMutacion(id: number): void {
        const opcion = this.opcionesMutacion.find((item) => item.id === this.entero(id));
        this.mutacionNombre = opcion?.nombre ?? '';
        this.form.controls.mutacion_id.setValue(opcion?.id ?? 0);
        this.form.controls.mutacion_id.markAsDirty();
    }

    quitarMutacion(): void {
        this.seleccionarMutacion(0);
    }

    get ataqueBaseSeleccionado(): ClaseProgressionCatalogItem {
        return this.ataqueBaseCatalogo.find((item) => item.Id === this.entero(this.form.controls.id_ataque_base.value, 2)) ?? this.ataqueBaseCatalogo[1];
    }

    get fortalezaSeleccionada(): ClaseProgressionCatalogItem {
        return this.salvacionCatalogo.find((item) => item.Id === this.entero(this.form.controls.fortaleza_id.value, 2)) ?? this.salvacionCatalogo[1];
    }

    get reflejosSeleccionados(): ClaseProgressionCatalogItem {
        return this.salvacionCatalogo.find((item) => item.Id === this.entero(this.form.controls.reflejos_id.value, 2)) ?? this.salvacionCatalogo[1];
    }

    get voluntadSeleccionada(): ClaseProgressionCatalogItem {
        return this.salvacionCatalogo.find((item) => item.Id === this.entero(this.form.controls.voluntad_id.value, 2)) ?? this.salvacionCatalogo[1];
    }

    get esLanzadorArcanoODivino(): boolean {
        return this.form.controls.conjuros_arcanos.value === true || this.form.controls.conjuros_divinos.value === true;
    }

    get esLanzadorPsionico(): boolean {
        return this.form.controls.conjuros_psionicos.value === true;
    }

    get esLanzadorConjuros(): boolean {
        return this.esLanzadorArcanoODivino || this.esLanzadorPsionico;
    }

    get muestraConjurosConocidosTotal(): boolean {
        return this.esLanzadorArcanoODivino && this.form.controls.conocidos_total.value === true;
    }

    get muestraConjurosConocidosPorNivel(): boolean {
        return this.esLanzadorArcanoODivino && this.form.controls.conocidos_nivel.value === true;
    }

    get conjurosConocidosLimitados(): boolean {
        return this.esLanzadorArcanoODivino && (this.form.controls.conocidos_total.value === true || this.form.controls.conocidos_nivel.value === true);
    }

    get muestraAumentaClaseLanzadora(): boolean {
        return this.esLanzadorArcanoODivino && this.form.controls.prestigio.value === true;
    }

    /** Lo que la API conserva al guardar y este editor no edita: lo de Magic of Incarnum que cargan los scripts. */
    get moldeadoConservado(): ClaseMoldeado | null {
        return this.claseCargada?.Moldeado ?? null;
    }

    /** Los prerrequisitos de Magic of Incarnum de la clase cargada (los conserva la API), con su frase. */
    get prerrequisitosIncarnumConservados(): string[] {
        const prerrequisitos: any = this.claseCargada?.Prerrequisitos ?? {};
        return CLAVES_PRERREQUISITOS_INCARNUM.flatMap((clave) => (prerrequisitos[clave] ?? [])
            .map((item: any) => this.texto(item?.Frase, clave)));
    }

    get muestraAumentosLanzador(): boolean {
        return this.form.controls.aumenta_clase_lanzadora.value === true || this.niveles.some((nivel) => nivel.aumentos.length > 0);
    }

    get listadoFiltrado(): ClaseConjuroListadoRow[] {
        const filtro = normalizarTexto(this.listadoFiltro);
        return this.listadoRows.filter((row) => (this.listadoNivelFiltro === null || row.nivel === this.listadoNivelFiltro)
            && (filtro.length < 1 || normalizarTexto(row.nombre).includes(filtro)));
    }

    get puedeEspecializarse(): boolean {
        return this.esLanzadorConjuros && this.form.controls.conjuros_divinos.value !== true;
    }

    get etiquetaEspecialidadLanzador(): string {
        if (this.form.controls.conjuros_arcanos.value === true && this.esLanzadorPsionico)
            return 'Puede especializarse en una escuela o disciplina psionica';
        if (this.esLanzadorPsionico)
            return 'Puede especializarse en una disciplina psionica';
        return 'Puede especializarse en una escuela arcana';
    }

    async guardarClase(): Promise<void> {
        if (!this.puedeGuardar) {
            await avisarSinPermisos(this.userSvc.getPermissionDeniedMessage());
            return;
        }
        this.errores.limpiar();
        this.form.markAllAsTouched();
        if (this.form.invalid) {
            this.errores.irAlPrimerError();
            return;
        }
        if (this.listadoIncompleto())
            return;
        const falloEpica = falloDeLaProgresionEpica(this.progresionEpicaDelFormulario());
        if (falloEpica) {
            this.pasoActual = 0;
            await Swal.fire({ icon: 'warning', title: 'Progresión épica', text: falloEpica, showConfirmButton: true });
            return;
        }
        const falloIntercambio = this.falloParejasDeIntercambio;
        if (falloIntercambio) {
            this.pasoActual = 5;
            await Swal.fire({ icon: 'warning', title: 'Intercambio de niveles', text: falloIntercambio, showConfirmButton: true });
            return;
        }
        const falloResistencias = this.falloResistenciasDeAptitudes();
        if (falloResistencias) {
            this.pasoActual = 5;
            await Swal.fire({ icon: 'warning', title: 'Resistencias a la energía', text: falloResistencias, showConfirmButton: true });
            return;
        }
        this.falloTablaLocal = this.tablaPropia
            ? falloDeTablaDeNiveles(this.filasDeTabla(), this.entero(this.form.controls.nivel_max_claseo.value, 20),
                this.entero(this.form.controls.mutacion_id.value) > 0)
            : null;
        if (this.falloTablaLocal) {
            this.pasoActual = this.pasos.indexOf('Progresión');
            return;
        }
        if (arePrerequisitesIncomplete(this.prerrequisitosEditor, this.prerrequisitosSeleccionados)) {
            await Swal.fire({ icon: 'warning', title: 'Prerrequisitos incompletos', text: 'Completa o desmarca los prerrequisitos antes de guardar.', showConfirmButton: true });
            return;
        }

        const payload = this.construirPayload();
        this.guardando = true;
        try {
            if (this.esModoEdicion) {
                const idClase = this.edicion.id;
                if (idClase <= 0)
                    throw new Error('No se encontro un id de clase valido para editar.');
                const response = await this.claseSvc.actualizarClase(idClase, payload);
                await avisarGuardado(CLASE, true, response.message);
                this.hidratarDesdeClase(response.clase);
                this.claseActualizada.emit(response.clase);
                this.cerrar.emit();
            } else {
                const response = await this.claseSvc.crearClase(payload);
                await avisarGuardado(CLASE, false, response.message);
                this.claseCreada.emit(response.clase);
                this.resetFormulario();
            }
        } catch (error: any) {
            this.errores.mostrar(error, this.esModoEdicion ? 'No se ha podido actualizar la clase.' : 'No se ha podido crear la clase.');
        } finally {
            this.guardando = false;
        }
    }

    cancelar(): void {
        this.cerrar.emit();
    }

    toggleBoolean(controlName: keyof typeof this.form.controls): void {
        if (controlName === 'alineamiento_deidad_igual' && this.form.controls.alineamiento_deidad.value !== true)
            return;
        alternarControl(this.form.controls[controlName]);
        // «El mismo alineamiento que su deidad» solo vale con la regla de la deidad (la API: `400 dato_no_valido`).
        if (controlName === 'alineamiento_deidad' && this.form.controls.alineamiento_deidad.value !== true
            && this.form.controls.alineamiento_deidad_igual.value === true)
            alternarControl(this.form.controls.alineamiento_deidad_igual);
        this.normalizarControlesMagia(controlName);
    }

    /** Las clases que se pueden añadir como compatibles: las del catálogo, sin ella misma ni las que ya están. */
    get opcionesCompatibles(): OpcionCatalogo[] {
        const fuera = new Set(this.compatiblesMulticlase.map((item) => item.Id));
        const opciones = this.opcionesCondicion;
        const { base, clave, items } = this.compatiblesPosibles;
        const nueva = [...fuera].join(',');
        if (base === opciones && clave === nueva)
            return items;
        this.compatiblesPosibles = { base: opciones, clave: nueva, items: opciones.filter((item) => !fuera.has(item.id)) };
        return this.compatiblesPosibles.items;
    }

    anadirCompatible(id: number): void {
        const clase = this.clasesCatalogo.find((item) => item.Id === this.entero(id));
        if (!clase || this.compatiblesMulticlase.some((item) => item.Id === clase.Id))
            return;
        this.compatiblesMulticlase = [...this.compatiblesMulticlase, { Id: clase.Id, Nombre: clase.Nombre }]
            .sort((a, b) => compararTexto(a.Nombre, b.Nombre));
    }

    quitarCompatible(id: number): void {
        this.compatiblesMulticlase = this.compatiblesMulticlase.filter((item) => item.Id !== this.entero(id));
    }

    /**
     * Las clases que pueden ser la condición de una compatible o de una familia: las del catálogo, sin ella misma. La
     * misma lista mientras no cambia el catálogo: la piden muchas filas en cada pasada.
     */
    get opcionesCondicion(): OpcionCatalogo[] {
        const propia = this.entero(this.idClase);
        if (this.otrasClases.base !== this.clasesCatalogo || this.otrasClases.propia !== propia)
            this.otrasClases = {
                base: this.clasesCatalogo,
                propia,
                items: opcionesDeCatalogo(this.clasesCatalogo.filter((item) => this.entero(item.Id) > 0 && this.entero(item.Id) !== propia)),
            };
        return this.otrasClases.items;
    }

    /** La condición de una compatible («solo con niveles de…»: el pícaro del paladín inquisidor azote de sombras); 0, ninguna. */
    condicionDeCompatible(compatible: { Id: number; }, id: number): void {
        const condicion = this.condicionDelCatalogo(id);
        this.compatiblesMulticlase = this.compatiblesMulticlase
            .map((item) => item.Id === compatible.Id ? { ...item, Condicion: condicion } : item);
    }

    anadirFilaExClase(tipo: FilaExClase['tipo']): void {
        this.filasExClase = [...this.filasExClase, {
            uid: this.uid(), tipo, idClaseEx: 0, nivelEx: tipo === 'cambia' ? 11 : 1, nivel: 1, idEspecial: 0, idExtra: 0,
        }];
    }

    quitarFilaExClase(uid: string): void {
        this.filasExClase = this.filasExClase.filter((fila) => fila.uid !== uid);
    }

    /** Cambia un dato de una fila de «Según sus niveles en una ex clase» (los niveles, de 1 a 40). */
    cambiarFilaExClase(fila: FilaExClase, campo: 'idClaseEx' | 'nivelEx' | 'nivel' | 'idEspecial' | 'idExtra', valor: unknown): void {
        const numero = this.entero(valor);
        const limpio = campo === 'nivelEx' || campo === 'nivel' ? Math.min(40, Math.max(1, numero)) : Math.max(0, numero);
        this.filasExClase = this.filasExClase.map((item) => item.uid === fila.uid ? { ...item, [campo]: limpio } : item);
    }

    /**
     * Si la aptitud de una fila admite un extra (el ataque furtivo «1d6»). Si la aptitud aún no está en el catálogo cargado,
     * el extra con que llegó se conserva.
     */
    filaExClaseConExtra(fila: FilaExClase): boolean {
        const especial = this.especiales.find((item) => item.Id === fila.idEspecial);
        return fila.tipo === 'da' && (especial ? !!especial.Extra : fila.idExtra > 0);
    }

    /**
     * Por qué no vale un intercambio de niveles de las filas (C5 de la revisión del máster de la tanda 8f), o `null`: su ex
     * clase tiene otro dado de golpe u otros puntos de habilidad por nivel que esta (los niveles conservan su tirada de PG
     * y sus rangos). Como la API (`400 dato_no_valido`); una ex clase que aún no está en el catálogo cargado no se mira.
     */
    get falloParejasDeIntercambio(): string | null {
        const dado = this.entero(this.form.controls.tipo_dado.value);
        const puntos = this.entero(this.form.controls.puntos_habilidad_id.value);
        for (const fila of this.filasExClase) {
            if (fila.tipo !== 'cambia' || fila.idClaseEx < 1)
                continue;
            const ex = this.clasesCatalogo.find((item) => this.entero(item.Id) === fila.idClaseEx);
            const dadoEx = this.entero(ex?.Tipo_dado?.Id);
            const puntosEx = this.entero(ex?.Puntos_habilidad?.Id);
            if ((dado > 0 && dadoEx > 0 && dado !== dadoEx) || (puntos > 0 && puntosEx > 0 && puntos !== puntosEx))
                return `«${ex?.Nombre ?? ''}» tiene otro dado de golpe u otros puntos de habilidad por nivel: el intercambio de niveles solo vale entre clases con los mismos, porque los niveles conservan su tirada de PG y sus rangos.`;
        }
        return null;
    }

    /**
     * Las aptitudes que puede recuperar una fila «Recupera» (C6 de la revisión del máster de la tanda 8f): solo las que pierde
     * su ex clase al serlo (`Ex.Especiales`), como comprueba la API (`400 dato_no_valido`, `field`
     * `Recupera_ex_clase.Especial.Id`). Sin ex clase elegida o sin sus datos en el catálogo cargado, ninguna (y la que ya
     * tenía, por su nombre).
     */
    opcionesQueRecupera(fila: FilaExClase): OpcionCatalogo[] {
        const guardada = this.opcionesQueRecuperaPorFila.get(fila.uid);
        if (guardada && guardada.clases === this.clasesCatalogo && guardada.especiales === this.opcionesEspeciales
            && guardada.idClaseEx === fila.idClaseEx && guardada.idEspecial === fila.idEspecial)
            return guardada.opciones;
        const ex = this.clasesCatalogo.find((item) => this.entero(item.Id) === fila.idClaseEx);
        const pierde = new Set((ex?.Ex?.Especiales ?? []).map((e) => this.entero(e?.Id)));
        const opciones = this.opcionesEspeciales.filter((item) => pierde.has(item.id));
        if (fila.idEspecial > 0 && !opciones.some((item) => item.id === fila.idEspecial) && fila.nombres?.[fila.idEspecial])
            opciones.push({ id: fila.idEspecial, nombre: fila.nombres[fila.idEspecial] });
        // Misma lista mientras no cambien la fila ni los catálogos: el buscador reinicia su texto en cada cambio de entrada.
        this.opcionesQueRecuperaPorFila.set(fila.uid, {
            clases: this.clasesCatalogo, especiales: this.opcionesEspeciales,
            idClaseEx: fila.idClaseEx, idEspecial: fila.idEspecial, opciones,
        });
        return opciones;
    }

    trackFilaExClase(_: number, fila: FilaExClase): string {
        return fila.uid;
    }

    anadirFamilia(): void {
        this.lanzadorasMulticlase = [...this.lanzadorasMulticlase, { Arcanos: true, Divinos: false, Condicion: null }];
    }

    quitarFamilia(indice: number): void {
        this.lanzadorasMulticlase = this.lanzadorasMulticlase.filter((_, i) => i !== indice);
    }

    /** Arcanos o divinos de una familia; una familia no se queda sin ninguno de los dos (pasa al otro). */
    alternarFamilia(indice: number, campo: 'Arcanos' | 'Divinos'): void {
        this.lanzadorasMulticlase = this.lanzadorasMulticlase.map((item, i) => {
            if (i !== indice)
                return item;
            const cambiada = { ...item, [campo]: !item[campo] };
            if (!cambiada.Arcanos && !cambiada.Divinos)
                cambiada[campo === 'Arcanos' ? 'Divinos' : 'Arcanos'] = true;
            return cambiada;
        });
    }

    condicionDeFamilia(indice: number, id: number): void {
        const condicion = this.condicionDelCatalogo(id);
        this.lanzadorasMulticlase = this.lanzadorasMulticlase.map((item, i) => i === indice ? { ...item, Condicion: condicion } : item);
    }

    private condicionDelCatalogo(id: number): { Id: number; Nombre: string; } | null {
        const clase = this.clasesCatalogo.find((item) => item.Id === this.entero(id));
        return clase ? { Id: clase.Id, Nombre: clase.Nombre } : null;
    }

    /**
     * La clase como la que cuentan los niveles de esta para la aptitud de la fila (`Cuenta_como_clase`: la furia del ojo de
     * Gruumsh, como bárbaro; tanda 8d); 0, los de esta clase.
     */
    /** El primer problema de las resistencias o de «Cuántas elige» de las aptitudes, con su nivel; `null` si valen (tanda 8x). */
    private falloResistenciasDeAptitudes(): string | null {
        for (const row of this.relacionesRows.filter((fila) => fila.tipo === 'especial' && this.entero(fila.id) > 0)) {
            const problema = problemaDeResistenciasEnergia(row.resistencias, false);
            if (problema)
                return `${row.busqueda} (nivel ${row.nivel}). ${problema}`;
            const elecciones = this.entero(row.elecciones, 1);
            if (this.esFilaDeElegir(row) && (elecciones < 1 || elecciones > 10))
                return `${row.busqueda} (nivel ${row.nivel}): elige de 1 a 10.`;
        }
        return null;
    }

    /** Las resistencias a la energía de la aptitud de la fila (tanda 8x). */
    cambiarResistenciasDeRelacion(row: ClaseRelacionNivelRow, filas: FilaResistenciaEnergia[]): void {
        row.resistencias = filas;
    }

    /** Si la fila es «Elegir» (el extra 0 de un especial con extras «Elegir»): solo entonces pide cuántos. */
    esFilaDeElegir(row: ClaseRelacionNivelRow): boolean {
        return row.tipo === 'especial' && esNombreComodin({ Nombre: row.extraBusqueda }, 'elegir');
    }

    /**
     * Pone o quita una marca de la dote de la fila (tanda 9): `Otra_si_la_tiene`, si el personaje ya la tiene, elige otra en
     * su lugar; `Se_pierde_ex` (C1 de su revisión), la clase ex la pierde (las de una clase de prestigio, siempre, *El arcano
     * completo*, pág. 17; las de una básica, si su manual lo dice); `Extra_a_distancia`, su extra solo de un arma a
     * distancia (pide `Dote_extra_de`); `Otra_que_la_pida`, la otra ha de tener la de la tabla entre sus prerrequisitos
     * (pide `Otra_si_la_tiene`, y se va con ella).
     */
    alternarMarcaDeDote(row: ClaseRelacionNivelRow, marca: MarcaDeDoteDeLaTabla): void {
        const antes = row.conservado[marca] === true;
        const conservado = { ...row.conservado, [marca]: true };
        if (antes)
            delete conservado[marca];
        if (!conservado.Dote_extra_de)
            delete conservado.Extra_a_distancia;
        if (!conservado.Otra_si_la_tiene)
            delete conservado.Otra_que_la_pida;
        row.conservado = conservado;
    }

    /**
     * La dote de cuyos extras sale el de la fila (`Dote_extra_de`; tanda 9): con ella, el extra es «Elegir» (el 0), porque
     * lo elige el personaje entre los suyos. 0, ninguna (y deja de ser solo a distancia).
     */
    doteExtraDeDeRelacion(row: ClaseRelacionNivelRow, id: number): void {
        const { Dote_extra_de: _antes, Extra_a_distancia: distancia, ...resto } = row.conservado;
        const dote = this.dotes.find((item) => this.entero(item?.Id) === this.entero(id));
        if (!dote) {
            row.conservado = resto;
            return;
        }
        const elegir = this.getExtrasRelacion(row).find((extra) => extra.Id_extra === ID_EXTRA_DOTE_ELEGIR);
        row.conservado = { ...resto, Dote_extra_de: { Id: this.entero(dote.Id), Nombre: this.texto(dote.Nombre) }, ...(distancia ? { Extra_a_distancia: true } : {}) };
        row.id_extra = ID_EXTRA_DOTE_ELEGIR;
        row.extraBusqueda = elegir?.Extra ?? 'Elegir';
    }

    cuentaComoDeRelacion(row: ClaseRelacionNivelRow, id: number): void {
        const { Cuenta_como_clase: _antes, ...resto } = row.conservado;
        const clase = this.condicionDelCatalogo(id);
        row.conservado = clase ? { ...resto, Cuenta_como_clase: clase } : resto;
    }

    toggleConjurosConocidosLimitados(): void {
        const activar = !this.conjurosConocidosLimitados;
        this.form.patchValue({
            conocidos_total: activar,
            conocidos_nivel: false,
        }, { emitEvent: false });
        this.form.controls.conocidos_total.markAsDirty();
        this.form.controls.conocidos_total.markAsTouched();
        this.form.controls.conocidos_nivel.markAsDirty();
        this.form.controls.conocidos_nivel.markAsTouched();
    }

    setModoConjurosConocidos(modo: 'total' | 'nivel'): void {
        this.form.patchValue({
            conocidos_total: modo === 'total',
            conocidos_nivel: modo === 'nivel',
        }, { emitEvent: false });
        this.form.controls.conocidos_total.markAsDirty();
        this.form.controls.conocidos_total.markAsTouched();
        this.form.controls.conocidos_nivel.markAsDirty();
        this.form.controls.conocidos_nivel.markAsTouched();
    }

    private normalizarControlesMagia(controlName: keyof typeof this.form.controls): void {
        if (controlName === 'conjuros_psionicos' && this.form.controls.conjuros_psionicos.value === true) {
            this.form.patchValue({
                conjuros_arcanos: false,
                conjuros_divinos: false,
            }, { emitEvent: false });
        }
        if ((controlName === 'conjuros_arcanos' || controlName === 'conjuros_divinos') && this.esLanzadorArcanoODivino)
            this.form.controls.conjuros_psionicos.setValue(false, { emitEvent: false });

        if (controlName === 'conocidos_total' && this.form.controls.conocidos_total.value === true)
            this.form.controls.conocidos_nivel.setValue(false);
        if (controlName === 'conocidos_nivel' && this.form.controls.conocidos_nivel.value === true)
            this.form.controls.conocidos_total.setValue(false);

        if (!this.esLanzadorArcanoODivino) {
            this.form.patchValue({
                aumenta_clase_lanzadora: false,
                conjuros_dependientes_alineamiento: false,
                conocidos_total: false,
                conocidos_nivel: false,
            }, { emitEvent: false });
        }

        if (!this.muestraAumentaClaseLanzadora)
            this.form.controls.aumenta_clase_lanzadora.setValue(false, { emitEvent: false });

        if (!this.puedeEspecializarse)
            this.form.controls.puede_elegir_especialidad.setValue(false, { emitEvent: false });

        if (!this.esLanzadorConjuros) {
            this.form.patchValue({
                lanzamiento_espontaneo: false,
                puede_elegir_especialidad: false,
                suma_nivel_lanzador: false,
            }, { emitEvent: false });
        }
    }

    seleccionarManual(id: number): void {
        const manual = this.manuales.find((item) => item.Id === this.entero(id));
        this.form.patchValue({ id_manual: manual?.Id ?? 0 });
        this.manualBusqueda = manual?.Nombre ?? '';
    }

    seleccionarClaseOrigen(id: number): void {
        const clase = this.clasesCatalogo.find((item) => item.Id === this.entero(id));
        this.form.patchValue({ clase_origen_id: clase?.Id ?? 0, clase_origen_nombre: clase?.Nombre ?? '' });
        this.claseOrigenBusqueda = clase?.Nombre ?? '';
    }

    isSeleccionado(tipo: keyof NuevaClaseComponent['seleccionados'], id: number): boolean {
        return this.seleccionados[tipo].has(this.entero(id));
    }

    /** Lo elegido en las cuatro listas de las competencias, para `<app-competencias-editor>` (el mismo objeto mientras no cambie). */
    get competenciasElegidas(): CompetenciasElegidas {
        const elegidas: CompetenciasElegidas = {
            armas: this.ordenarIds(this.seleccionados.armas), armaduras: this.ordenarIds(this.seleccionados.armaduras),
            gruposArma: this.ordenarIds(this.seleccionados.gruposArma), gruposArmadura: this.ordenarIds(this.seleccionados.gruposArmadura),
        };
        const clave = JSON.stringify(elegidas);
        if (this.competenciasEnCache?.clave !== clave)
            this.competenciasEnCache = { clave, elegidas };
        return this.competenciasEnCache.elegidas;
    }

    cambiarCompetencias(elegidas: CompetenciasElegidas): void {
        const ids = (lista: readonly number[]) => new Set(lista.map((id) => this.entero(id)).filter((id) => id > 0));
        this.seleccionados.armas = ids(elegidas.armas);
        this.seleccionados.armaduras = ids(elegidas.armaduras);
        this.seleccionados.gruposArma = ids(elegidas.gruposArma);
        this.seleccionados.gruposArmadura = ids(elegidas.gruposArmadura);
    }

    private rehacerOpcionesCompetencias(): void {
        this.opcionesCompetencias = opcionesDeCompetencias({
            armas: this.armas, armaduras: this.armaduras, gruposArma: this.gruposArma, gruposArmadura: this.gruposArmadura,
        });
    }

    toggleSeleccion(tipo: keyof NuevaClaseComponent['seleccionados'], id: number, checked: boolean): void {
        const target = this.seleccionados[tipo];
        const value = this.entero(id);
        if (value <= 0)
            return;
        if (checked)
            target.add(value);
        else
            target.delete(value);
    }

    setRelacionOpcional(row: ClaseRelacionNivelRow, checked: boolean): void {
        row.opcional = checked ? 1 : 0;
    }

    getManualesFiltrados(): Manual[] {
        return this.filtrarPorNombre(this.manuales, this.manualBusqueda);
    }

    getClasesFiltradas(): Clase[] {
        return this.filtrarPorNombre(this.clasesCatalogo, this.claseOrigenBusqueda);
    }

    /**
     * Las habilidades que se pueden poner en la fila: las de su catálogo menos las que ya tiene otra fila del mismo tipo.
     * Cada una va una sola vez en la clase (la API responde `400 habilidad_de_clase_repetida`): cada especialidad va en su
     * propia habilidad (Saber 1 con Arcano, Saber 2 con Arquitectura e ingeniería).
     */
    getHabilidadesFiltradas(row: ClaseHabilidadRow): HabilidadBasicaDetalle[] {
        const elegidas = new Set(this.habilidadesRows
            .filter((otra) => otra.uid !== row.uid && otra.tipo === row.tipo && this.entero(otra.id_habilidad) > 0)
            .map((otra) => this.entero(otra.id_habilidad)));
        const libres = this.getCatalogoHabilidades(row.tipo).filter((item) => !elegidas.has(item.Id_habilidad));
        return this.filtrarHabilidades(libres, row.busqueda);
    }

    getExtrasHabilidad(row: ClaseHabilidadRow): Array<{ Id_extra: number; Extra: string; }> {
        const habilidad = this.getCatalogoHabilidades(row.tipo).find((item) => item.Id_habilidad === this.entero(row.id_habilidad));
        return (habilidad?.Extras ?? []).map((item) => ({ Id_extra: item.Id_extra, Extra: item.Extra }));
    }

    /** Las opciones de los autocompletados se rehacen en cada detección de cambios: sin esto, el panel de «Extra» no deja elegir ninguna. */
    readonly trackById = (_: number, item: { Id: number; }): number => item.Id;
    readonly trackByIdExtra = (_: number, extra: { Id_extra: number; }): number => extra.Id_extra;
    readonly trackByIdHabilidad = (_: number, habilidad: { Id_habilidad: number; }): number => habilidad.Id_habilidad;

    getExtrasHabilidadFiltrados(row: ClaseHabilidadRow): Array<{ Id_extra: number; Extra: string; }> {
        return this.filtrarExtras(this.getExtrasHabilidad(row), row.extraBusqueda);
    }

    agregarHabilidad(tipo: 'base' | 'custom' = 'base'): void {
        this.habilidadesRows = [...this.habilidadesRows, this.crearHabilidadRow(tipo)];
    }

    /** Cambiar de catálogo vacía la fila: el mismo id es otra habilidad en el otro (la 2, Artesanía 1 o Autohipnosis). */
    cambiarTipoHabilidad(row: ClaseHabilidadRow, tipo: 'base' | 'custom'): void {
        this.habilidadesRows = this.habilidadesRows.map((actual) => actual.uid === row.uid && actual.tipo !== tipo
            ? { ...this.crearHabilidadRow(tipo), uid: actual.uid }
            : actual);
    }

    quitarHabilidad(index: number): void {
        this.habilidadesRows = quitarFila(this.habilidadesRows, index, () => this.crearHabilidadRow('base'));
    }

    seleccionarHabilidad(index: number, id: number): void {
        const row = this.habilidadesRows[index];
        const habilidad = this.getCatalogoHabilidades(row.tipo).find((item) => item.Id_habilidad === this.entero(id));
        this.habilidadesRows = this.habilidadesRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_habilidad: habilidad?.Id_habilidad ?? 0, busqueda: habilidad?.Nombre ?? '', id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: '' }
            : item);
    }

    seleccionarExtraHabilidad(index: number, id: number): void {
        const row = this.habilidadesRows[index];
        const extra = this.getExtrasHabilidad(row).find((item) => item.Id_extra === this.entero(id));
        this.habilidadesRows = this.habilidadesRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_extra: extra?.Id_extra ?? ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: extra?.Extra ?? '' }
            : item);
    }

    abrirCrearCustom(): void {
        this.customModalModo = 'crear';
        this.customModalRowUid = '';
        this.customModalHabilidad = null;
        this.customModalAbierto = true;
    }

    abrirEditarCustom(row: ClaseHabilidadRow): void {
        if (row.tipo !== 'custom' || this.entero(row.id_habilidad) <= 0)
            return;
        const habilidad = this.habilidadesCustom.find((item) => item.Id_habilidad === this.entero(row.id_habilidad));
        if (!habilidad)
            return;
        this.customModalModo = 'editar';
        this.customModalRowUid = row.uid;
        this.customModalHabilidad = habilidad;
        this.customModalAbierto = true;
    }

    cerrarCustomModal(): void {
        this.customModalAbierto = false;
        this.customModalRowUid = '';
        this.customModalHabilidad = null;
    }

    onCustomGuardada(habilidad: HabilidadBasicaDetalle): void {
        this.upsertHabilidadCustom(habilidad);
        const targetUid = this.customModalRowUid;
        if (targetUid.length > 0) {
            this.habilidadesRows = this.habilidadesRows.map((row) => row.uid === targetUid
                ? { ...row, tipo: 'custom', id_habilidad: habilidad.Id_habilidad, busqueda: habilidad.Nombre, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: '' }
                : row);
        } else {
            this.habilidadesRows = [...this.habilidadesRows, { ...this.crearHabilidadRow('custom'), id_habilidad: habilidad.Id_habilidad, busqueda: habilidad.Nombre }];
        }
        this.cerrarCustomModal();
    }

    agregarHabilidadAlineamiento(): void {
        this.habilidadesAlineamientoRows = [...this.habilidadesAlineamientoRows, {
            uid: this.uid(), id_habilidad: 0, busqueda: '', id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: '', id_alineamiento: 0,
        }];
    }

    quitarHabilidadAlineamiento(index: number): void {
        this.habilidadesAlineamientoRows = this.habilidadesAlineamientoRows.filter((_, i) => i !== index);
    }

    getHabilidadesAlineamientoFiltradas(row: ClaseHabilidadAlineamientoRow): HabilidadBasicaDetalle[] {
        return this.filtrarHabilidades(this.habilidadesBase, row.busqueda);
    }

    seleccionarHabilidadAlineamiento(row: ClaseHabilidadAlineamientoRow, id: number): void {
        const habilidad = this.habilidadesBase.find((item) => item.Id_habilidad === this.entero(id));
        this.habilidadesAlineamientoRows = this.habilidadesAlineamientoRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_habilidad: habilidad?.Id_habilidad ?? 0, busqueda: habilidad?.Nombre ?? '', id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: '' }
            : actual);
    }

    getExtrasHabilidadAlineamiento(row: ClaseHabilidadAlineamientoRow): Array<{ Id_extra: number; Extra: string; }> {
        const habilidad = this.habilidadesBase.find((item) => item.Id_habilidad === this.entero(row.id_habilidad));
        return this.filtrarExtras((habilidad?.Extras ?? []).map((item) => ({ Id_extra: item.Id_extra, Extra: item.Extra })), row.extraBusqueda);
    }

    seleccionarExtraHabilidadAlineamiento(row: ClaseHabilidadAlineamientoRow, id: number): void {
        const extra = this.getExtrasHabilidadAlineamiento({ ...row, extraBusqueda: '' }).find((item) => item.Id_extra === this.entero(id));
        this.habilidadesAlineamientoRows = this.habilidadesAlineamientoRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_extra: extra?.Id_extra ?? ID_EXTRA_HABILIDAD_SIN_EXTRA, extraBusqueda: extra?.Extra ?? '' }
            : actual);
    }

    agregarConjuroListado(id: number): void {
        const conjuro = this.conjuros.find((item) => this.getId(item) === this.entero(id));
        if (!conjuro)
            return;
        const nivel = Math.min(9, Math.max(0, this.entero(this.listadoNuevoNivel)));
        if (!this.listadoRows.some((row) => row.id_conjuro === this.getId(conjuro) && row.nivel === nivel))
            this.listadoRows = [...this.listadoRows, { uid: this.uid(), id_conjuro: this.getId(conjuro), nombre: this.texto(conjuro.Nombre), nivel, espontaneo: false }];
    }

    quitarConjuroListado(row: ClaseConjuroListadoRow): void {
        this.listadoRows = this.listadoRows.filter((actual) => actual.uid !== row.uid);
    }

    contarListadoNivel(nivel: number): number {
        return this.listadoRows.filter((row) => row.nivel === nivel).length;
    }

    /** Las celdas de un nivel de clase en una tabla por nivel de conjuro (`tablaPorNivelDeConjuro`). */
    celdasPorNivelDeConjuro(nivel: ClaseNivelEditor, campo: 'conjuros_diarios' | 'conjuros_conocidos_nivel'): Record<string, number> {
        return nivel[campo];
    }

    nombreAumento(id: number): string {
        return this.aumentosClaseLanzadoraCatalogo.find((item) => item.Id === id)?.Nombre ?? `Aumento ${id}`;
    }

    agregarRelacion(tipo: 'dote' | 'especial'): void {
        this.relacionesRows = [...this.relacionesRows, this.crearRelacionRow(tipo)];
    }

    /** Cambiar entre dote y especial vacía lo elegido: el mismo id es otra cosa en el otro catálogo. */
    cambiarTipoRelacion(row: ClaseRelacionNivelRow, tipo: 'dote' | 'especial'): void {
        this.relacionesRows = this.relacionesRows.map((actual) => actual.uid === row.uid && actual.tipo !== tipo
            ? { ...actual, tipo, id: 0, id_extra: -1, busqueda: '', extraBusqueda: '', conservado: {}, resistencias: [], elecciones: 1 }
            : actual);
    }

    quitarRelacion(index: number): void {
        this.relacionesRows = this.relacionesRows.filter((_, rowIndex) => rowIndex !== index);
    }

    getRelacionesNivel(nivel: number, tipo: 'dote' | 'especial'): ClaseRelacionNivelRow[] {
        return this.relacionesRows.filter((row) => row.nivel === nivel && row.tipo === tipo);
    }

    getCatalogoRelacion(row: ClaseRelacionNivelRow): any[] {
        return row.tipo === 'dote' ? this.dotes : this.especiales;
    }

    getRelacionesFiltradas(row: ClaseRelacionNivelRow): any[] {
        return this.filtrarPorNombre(this.getCatalogoRelacion(row), row.busqueda);
    }

    /** Otra dote u otro especial vacía el extra: el mismo id es otra cosa en otra dote (un arma, una escuela…). */
    seleccionarRelacion(row: ClaseRelacionNivelRow, id: number): void {
        const item = this.getCatalogoRelacion(row).find((actual) => this.getId(actual) === this.entero(id));
        const nuevo = item ? this.getId(item) : 0;
        this.relacionesRows = this.relacionesRows.map((actual) => actual.uid === row.uid
            ? {
                ...actual, id: nuevo, busqueda: item?.Nombre ?? '',
                ...(nuevo !== actual.id ? { id_extra: -1, extraBusqueda: '', conservado: {}, resistencias: [], elecciones: 1 } : {}),
            }
            : actual);
    }

    /**
     * Las opciones del «Extra» de la fila: las de su especial (`Extras`) o, en una dote, los suyos (`opcionesDeExtraDeDote`:
     * sus `Extras_disponibles` o, si se elige de todo un catálogo, las armas, armaduras, escuelas o habilidades), con el
     * id que guarda `clases_dotes.id_extra`. En una dote con extras, primero «Elegir» (el 0: el personaje lo elige al
     * ganarla, como la Soltura con una habilidad del anacoreta de las nubes), que no es lo mismo que sin extra (-1).
     */
    getExtrasRelacion(row: ClaseRelacionNivelRow): Array<{ Id_extra: number; Extra: string; }> {
        if (row.tipo !== 'especial') {
            const dote = this.dotes.find((item) => this.getId(item) === this.entero(row.id));
            const opciones = opcionesDeExtraDeDote(dote, this.catalogosExtrasDeDote).map((item) => ({ Id_extra: item.Id, Extra: item.Nombre }));
            return opciones.length > 0 ? [{ Id_extra: ID_EXTRA_DOTE_ELEGIR, Extra: 'Elegir' }, ...opciones] : opciones;
        }
        const especial = this.especiales.find((item) => item.Id === this.entero(row.id));
        return (especial?.Extras ?? []).map((item) => ({ Id_extra: item.Id_extra, Extra: item.Extra }));
    }

    getExtrasRelacionFiltrados(row: ClaseRelacionNivelRow): Array<{ Id_extra: number; Extra: string; }> {
        return this.filtrarExtras(this.getExtrasRelacion(row), row.extraBusqueda);
    }

    seleccionarExtraRelacion(row: ClaseRelacionNivelRow, id: number): void {
        const extra = this.getExtrasRelacion(row).find((item) => item.Id_extra === this.entero(id));
        this.relacionesRows = this.relacionesRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_extra: extra?.Id_extra ?? -1, extraBusqueda: extra?.Extra ?? '' }
            : actual);
    }

    abrirCrearEspecial(row?: ClaseRelacionNivelRow): void {
        this.especialModalModo = 'crear';
        this.especialModalRowUid = row?.uid ?? '';
        this.especialModalId = null;
        this.especialModalKey = `quick:especial:nueva:${Date.now()}`;
        this.especialModalAbierto = true;
    }

    abrirEditarEspecial(row: ClaseRelacionNivelRow): void {
        if (row.tipo !== 'especial' || this.entero(row.id) <= 0)
            return;
        this.especialModalModo = 'editar';
        this.especialModalRowUid = row.uid;
        this.especialModalId = this.entero(row.id);
        this.especialModalKey = `quick:especial:${this.especialModalId}:${Date.now()}`;
        this.especialModalAbierto = true;
    }

    cerrarEspecialModal(): void {
        this.especialModalAbierto = false;
        this.especialModalRowUid = '';
        this.especialModalId = null;
    }

    onEspecialGuardado(especial: EspecialClaseDetalle): void {
        this.upsertEspecial(especial);
        if (this.especialModalRowUid.length > 0) {
            this.relacionesRows = this.relacionesRows.map((row) => row.uid === this.especialModalRowUid
                ? { ...row, tipo: 'especial', id: especial.Id, busqueda: especial.Nombre, id_extra: -1, extraBusqueda: '', conservado: row.id === especial.Id ? row.conservado : {} }
                : row);
        }
        this.cerrarEspecialModal();
    }

    abrirSelectorPrerrequisitos(): void {
        this.selectorPrerrequisitosTempKeys = [...this.prerrequisitosSeleccionados];
        this.selectorPrerrequisitosFiltro = '';
        this.selectorPrerrequisitosVisible = true;
    }

    cerrarSelectorPrerrequisitos(): void {
        this.selectorPrerrequisitosVisible = false;
        this.selectorPrerrequisitosFiltro = '';
    }

    togglePrerrequisitoTemp(key: PrerequisiteType): void {
        const set = new Set(this.selectorPrerrequisitosTempKeys);
        if (set.has(key))
            set.delete(key);
        else
            set.add(key);
        this.selectorPrerrequisitosTempKeys = Array.from(set);
    }

    async confirmarSelectorPrerrequisitos(): Promise<void> {
        await this.asegurarCatalogosPrerrequisitos(this.selectorPrerrequisitosTempKeys);
        this.prerrequisitosSeleccionados = [...this.selectorPrerrequisitosTempKeys];
        this.prerrequisitosEditor = this.prerrequisitosEditor.filter((row) => this.prerrequisitosSeleccionados.includes(row.tipo));
        this.cerrarSelectorPrerrequisitos();
    }

    getPrerrequisitosFiltrados() {
        const filtro = normalizarTexto(this.selectorPrerrequisitosFiltro);
        if (filtro.length < 1)
            return this.prerrequisitoOpciones;
        return this.prerrequisitoOpciones.filter((item) => normalizarTexto(item.label).includes(filtro));
    }

    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return this.edicion.confirmarSalida();
    }

    /**
     * El cuerpo de `POST /clases/add` y `PUT /clases/<id>`: la clase entera, porque la edición reemplaza todo lo que
     * escribe el alta (lo que no viene queda vacío). Solo depende de lo que hay en el formulario (no de los catálogos
     * cargados), para que guardar sin cambios mande lo mismo que llegó.
     */
    /** La progresión épica del formulario (un campo vacío, `null`). */
    private progresionEpicaDelFormulario(): ProgresionEpicaDeClase {
        const raw = this.form.getRawValue();
        const numero = (valor: unknown) => valor === null || valor === undefined || `${valor}`.trim() === '' ? null : this.entero(valor);
        return {
            prestigio: raw.prestigio === true,
            nivelMaxClaseo: this.entero(raw.nivel_max_claseo, 20),
            soloEpica: raw.solo_epica === true,
            cada: numero(raw.dote_epica_cada),
            primera: numero(raw.dote_epica_primera),
            maxEpico: numero(raw.nivel_max_epico),
        };
    }

    private construirPayload(): ClaseMutationRequest {
        const raw = this.form.getRawValue();
        const nivelMax = this.entero(raw.nivel_max_claseo, 20);
        const epica = this.progresionEpicaDelFormulario();
        const prerrequisitos = this.construirPrerrequisitosPayload();
        const idOrigen = this.entero(raw.clase_origen_id);
        const payload: ClaseMutationRequest = {
            Nombre: this.texto(raw.nombre),
            Descripcion: this.texto(raw.descripcion),
            Manual: { Id: this.entero(raw.id_manual), Nombre: this.texto(this.manualBusqueda), Pagina: this.entero(raw.pagina) },
            Tipo_dado: { Id: this.entero(raw.tipo_dado), Nombre: '' },
            Puntos_habilidad: { Id: this.entero(raw.puntos_habilidad_id), Valor: 0 },
            Nivel_max_claseo: nivelMax,
            Mod_salv_conjuros: this.texto(raw.mod_salv_conjuros, 'No aplica'),
            Mod_cd_conjuros: this.texto(raw.mod_cd_conjuros) || null,
            Competencia_arma_deidad: raw.competencia_arma_deidad === true,
            Conjuros: {
                Dependientes_alineamiento: raw.conjuros_dependientes_alineamiento === true,
                Divinos: raw.conjuros_divinos === true,
                Arcanos: raw.conjuros_arcanos === true,
                Psionicos: raw.conjuros_psionicos === true,
                Conocidos_total: raw.conocidos_total === true,
                Conocidos_nivel_a_nivel: raw.conocidos_nivel === true,
                Dominio: this.entero(raw.dominio_cantidad) > 0,
                Dominio_cantidad: this.entero(raw.dominio_cantidad),
                puede_elegir_especialidad: raw.puede_elegir_especialidad === true,
                Lanzamiento_espontaneo: raw.lanzamiento_espontaneo === true,
                // Sin clase de origen, `null` (la API también lee el 0 como «sin clase de origen»).
                Clase_origen: idOrigen > 0 ? { Id: idOrigen, Nombre: this.texto(raw.clase_origen_nombre) } : null,
                Libro: this.construirLibro(raw),
                Nivel_lanzador_divisor: Math.max(1, this.entero(raw.nivel_lanzador_divisor, 1)),
                Suma_nivel_lanzador: raw.suma_nivel_lanzador === true,
                Listado: this.listadoRows
                    .filter((row) => this.entero(row.id_conjuro) > 0)
                    .map((row) => ({ Id: this.entero(row.id_conjuro), Nombre: row.nombre, Nivel: this.entero(row.nivel), Espontaneo: row.espontaneo === true })),
                Escuela_especialista: this.construirEscuelaEspecialista(this.entero(raw.escuela_especialista_id)),
                Listado_por_especial: this.construirListadoPorEspecial(),
                Niveles_con_requisito: this.construirNivelesConRequisito(),
            },
            Roles: {
                Dps: raw.rol_dps === true,
                Tanque: raw.rol_tanque === true,
                Support: raw.rol_support === true,
                Utilidad: raw.rol_utilidad === true,
            },
            Aumenta_clase_lanzadora: raw.aumenta_clase_lanzadora === true,
            Es_predilecta: raw.es_predilecta === true,
            Prestigio: raw.prestigio === true,
            Solo_epica: epica.soloEpica,
            Dote_epica_cada: epica.cada,
            Dote_epica_primera: epica.primera,
            Nivel_max_epico: epica.maxEpico,
            Multiclase_restringida: raw.multiclase_restringida === true,
            Alineamiento_deidad: raw.alineamiento_deidad === true,
            Alineamiento_deidad_igual: raw.alineamiento_deidad === true && raw.alineamiento_deidad_igual === true,
            Clases_multiclase_compatibles: raw.multiclase_restringida === true ? this.compatiblesMulticlase.map((item) => ({ ...item })) : [],
            Clases_multiclase_lanzadoras: raw.multiclase_restringida === true ? this.lanzadorasMulticlase.map((item) => ({ ...item })) : [],
            ...this.construirFilasExClase(),
            Grupo_edad_inicial: Number(raw.grupo_edad_inicial) || 0,
            Clase_pnj: raw.clase_pnj === true,
            Solo_pnj: raw.solo_pnj === true,
            Progresion_obligatoria: raw.progresion_obligatoria === true,
            Sin_penalizacion_multiclase: raw.sin_penalizacion_multiclase === true,
            Ex: {
                Pierde_magia: raw.ex_pierde_magia === true,
                Requiere_expiacion: raw.ex_requiere_expiacion === true,
                Especiales: this.aptitudesDeLaClase.filter((item) => this.exEspeciales.has(item.Id)),
                // La caída por su conducta (dictamen de la fase 1, B18 (8)): sin vuelta y lo que pierde al caer.
                Caida_sin_vuelta: raw.ex_caida_sin_vuelta === true,
                Especiales_caida: this.aptitudesDeLaClase.filter((item) => this.exEspecialesCaida.has(item.Id)),
            },
            // `null`: ninguna (al modificar, la quita). La API solo lee el `Id`.
            Mutacion: this.entero(raw.mutacion_id) > 0 ? { Id: this.entero(raw.mutacion_id), Nombre: this.mutacionNombre } : null,
            Tiene_prerrequisitos: Object.values(prerrequisitos).some((items) => Array.isArray(items) && items.length > 0),
            Alineamiento: this.construirAlineamiento(raw),
            Oficial: raw.oficial === true,
            Competencias: this.construirCompetencias(),
            Habilidades: this.construirHabilidadesPayload(),
            Idiomas: this.ordenarIds(this.seleccionados.idiomas).map((id) => ({ Id: id, Nombre: this.refNombre(this.idiomas, id).Nombre, Descripcion: '', Secreto: false, Oficial: true })),
            Idiomas_adicionales: this.ordenarIds(this.seleccionados.idiomasAdicionales)
                .map((id) => ({ Id: id, Nombre: this.refNombre(this.idiomas, id).Nombre, Secreto: false, Oficial: true })),
            Desglose_niveles: this.construirDesglose(nivelMax),
            Prerrequisitos_flags: {},
            Prerrequisitos: prerrequisitos,
            Ataque_base: { Id: this.entero(raw.id_ataque_base) },
            Salvaciones: {
                Fortaleza: { Id: this.entero(raw.fortaleza_id) },
                Reflejos: { Id: this.entero(raw.reflejos_id) },
                Voluntad: { Id: this.entero(raw.voluntad_id) },
            },
        };
        return payload;
    }

    /** `Conjuros.Libro`: `null` si la clase no tiene libro de conjuros. */
    private construirLibro(raw: any): ClaseLibroConjuros | null {
        if (raw.libro_conjuros !== true)
            return null;
        return {
            Nivel_cero_completo: raw.libro_nivel_cero_completo === true,
            Iniciales: Math.max(0, this.entero(raw.libro_iniciales)),
            Iniciales_suman_caracteristica: raw.libro_iniciales_caracteristica === true,
            Por_nivel: Math.max(0, this.entero(raw.libro_por_nivel)),
        };
    }

    /** Un conjuro de la lista propia sin elegir (o repetido en el mismo nivel) no deja guardar: se dice dónde. */
    private listadoIncompleto(): boolean {
        const vistos = new Set<string>();
        const repetido = this.listadoRows.find((row) => {
            const clave = `${row.id_conjuro}:${row.nivel}`;
            const ya = vistos.has(clave);
            vistos.add(clave);
            return ya;
        });
        if (!repetido)
            return false;
        void Swal.fire({ icon: 'warning', title: 'Conjuro repetido', text: `«${repetido.nombre}» está dos veces en el nivel ${repetido.nivel} de la lista.`, showConfirmButton: true });
        this.pasoActual = this.pasos.indexOf('Magia');
        return true;
    }

    private construirEscuelaEspecialista(idEscuela: number): ClaseEscuelaEspecialista | null {
        if (idEscuela <= 0)
            return null;
        const escuela = this.escuelas.find((item) => item.Id === idEscuela);
        return { Id: idEscuela, Nombre: escuela?.Nombre ?? '', Nombre_esp: escuela?.Nombre_especial ?? '' };
    }

    private construirListadoPorEspecial(): ClaseConjuroEspecialRef[] {
        return this.conjurosPorEspecialRows
            .filter((row) => this.entero(row.id_conjuro) > 0 && this.entero(row.id_especial) > 0)
            .map((row) => ({
                Id: this.entero(row.id_conjuro),
                Nombre: this.texto(row.conjuroBusqueda),
                Nivel: Math.min(9, Math.max(0, this.entero(row.nivel))),
                Espontaneo: row.espontaneo === true,
                Especial: { Id: this.entero(row.id_especial), Nombre: this.texto(row.especialBusqueda) },
                Extra: this.entero(row.id_extra) > 0 ? { Id: this.entero(row.id_extra), Nombre: this.texto(row.extraBusqueda) } : null,
            }));
    }

    /** `Segun_ex_clase`, `Recupera_ex_clase` e `Intercambio_ex_clase` de las filas completas (con clase ex y, si la lleva, aptitud). */
    private construirFilasExClase(): Pick<ClaseMutationRequest, 'Segun_ex_clase' | 'Recupera_ex_clase' | 'Intercambio_ex_clase'> {
        const completas = this.filasExClase.filter((fila) => fila.idClaseEx > 0 && (fila.tipo === 'cambia' || fila.idEspecial > 0));
        const nombre = (lista: readonly OpcionCatalogo[], fila: FilaExClase, id: number) => lista.find((item) => item.id === id)?.nombre
            ?? fila.nombres?.[id] ?? '';
        const claseEx = (fila: FilaExClase) => ({
            Id: fila.idClaseEx, Nombre: this.clasesCatalogo.find((item) => item.Id === fila.idClaseEx)?.Nombre ?? fila.nombres?.[fila.idClaseEx] ?? '',
        });
        return {
            Segun_ex_clase: completas.filter((fila) => fila.tipo === 'da').map((fila) => {
                const idExtra = this.filaExClaseConExtra(fila) ? fila.idExtra : 0;
                return {
                    Clase_ex: claseEx(fila), Nivel_ex: fila.nivelEx, Nivel: fila.nivel,
                    Especial: { Id: fila.idEspecial, Nombre: nombre(this.opcionesEspeciales, fila, fila.idEspecial) },
                    Extra: { Id: idExtra, Nombre: idExtra > 0 ? nombre(this.opcionesExtras, fila, idExtra) : '' },
                };
            }),
            Recupera_ex_clase: completas.filter((fila) => fila.tipo === 'recupera').map((fila) => ({
                Clase_ex: claseEx(fila), Nivel_ex: fila.nivelEx, Nivel: fila.nivel,
                Especial: { Id: fila.idEspecial, Nombre: nombre(this.opcionesEspeciales, fila, fila.idEspecial) },
            })),
            Intercambio_ex_clase: completas.filter((fila) => fila.tipo === 'cambia').map((fila) => ({ Clase_ex: claseEx(fila), Nivel_ex: fila.nivelEx })),
        };
    }

    /** Las filas de «Según sus niveles en una ex clase» de una clase guardada. */
    private hidratarFilasExClase(clase: Clase): FilaExClase[] {
        type Ref = { Id: number; Nombre?: string; };
        const fila = (tipo: FilaExClase['tipo'], item: { Clase_ex?: Ref; Nivel_ex?: number; Nivel?: number; Especial?: Ref; Extra?: Ref; }): FilaExClase => ({
            uid: this.uid(), tipo, idClaseEx: this.entero(item.Clase_ex?.Id), nivelEx: this.entero(item.Nivel_ex, 1),
            nivel: this.entero(item.Nivel, 1), idEspecial: this.entero(item.Especial?.Id), idExtra: this.entero(item.Extra?.Id),
            nombres: Object.fromEntries([item.Clase_ex, item.Especial, item.Extra].filter((ref): ref is Ref => this.entero(ref?.Id) > 0)
                .map((ref) => [this.entero(ref.Id), this.texto(ref.Nombre)])),
        });
        return [
            ...(clase.Segun_ex_clase ?? []).map((item) => fila('da', item)),
            ...(clase.Recupera_ex_clase ?? []).map((item) => fila('recupera', item)),
            ...(clase.Intercambio_ex_clase ?? []).map((item) => fila('cambia', item)),
        ].filter((item) => item.idClaseEx > 0);
    }

    private construirNivelesConRequisito(): ClaseNivelConjuroRequisito[] {
        return this.nivelesRequisitoRows
            .filter((row) => this.entero(row.id) > 0)
            .map((row) => {
                const ref = { Id: this.entero(row.id), Nombre: this.texto(row.busqueda) };
                return {
                    Nivel: Math.min(9, Math.max(0, this.entero(row.nivel))),
                    Especial: row.tipo === 'especial' ? ref : null,
                    Dote: row.tipo === 'dote' ? ref : null,
                };
            });
    }

    agregarConjuroPorEspecial(): void {
        this.conjurosPorEspecialRows = [...this.conjurosPorEspecialRows, {
            uid: this.uid(), id_conjuro: 0, conjuroBusqueda: '', nivel: 1, espontaneo: false,
            id_especial: 0, especialBusqueda: '', id_extra: 0, extraBusqueda: '',
        }];
    }

    quitarConjuroPorEspecial(index: number): void {
        this.conjurosPorEspecialRows = this.conjurosPorEspecialRows.filter((_, rowIndex) => rowIndex !== index);
    }

    getConjurosFiltrados(row: ClaseConjuroPorEspecialRow): any[] {
        return this.filtrarPorNombre(this.conjuros, row.conjuroBusqueda);
    }

    seleccionarConjuroPorEspecial(row: ClaseConjuroPorEspecialRow, id: number): void {
        const conjuro = this.conjuros.find((item) => this.getId(item) === this.entero(id));
        this.conjurosPorEspecialRows = this.conjurosPorEspecialRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_conjuro: conjuro ? this.getId(conjuro) : 0, conjuroBusqueda: conjuro?.Nombre ?? '' }
            : actual);
    }

    /**
     * Las aptitudes que da la clase en sus niveles (las filas de «Otorgados por nivel» con su aptitud elegida, hasta su
     * nivel máximo), sin repetir y por nombre: las que puede perder al ser ex. Se guarda mientras no cambien sus
     * entradas: una lista nueva en cada detección de cambios rehacía los chips sin fin y congelaba el editor.
     */
    get aptitudesDeLaClase(): { Id: number; Nombre: string; }[] {
        const nivelMax = this.entero(this.form.controls.nivel_max_claseo.value, 20);
        // Las filas se editan en sitio (`[(ngModel)]="row.nivel"`): la clave lleva lo que cuenta de cada una.
        const clave = `${nivelMax}|${this.relacionesRows.map((row) => `${row.tipo}:${row.id}:${row.nivel}:${row.busqueda ?? ''}`).join(',')}`;
        const cache = this.aptitudesDeLaClaseCache;
        if (cache && cache.clave === clave && cache.especiales === this.especiales)
            return cache.valor;
        const valor = this.calcularAptitudesDeLaClase(nivelMax);
        this.aptitudesDeLaClaseCache = { clave, especiales: this.especiales, valor };
        return valor;
    }

    private aptitudesDeLaClaseCache: {
        clave: string; especiales: unknown; valor: { Id: number; Nombre: string; }[];
    } | null = null;

    trackAptitudPorId(_: number, aptitud: { Id: number; }): number {
        return aptitud.Id;
    }

    private calcularAptitudesDeLaClase(nivelMax: number): { Id: number; Nombre: string; }[] {
        const porId = new Map<number, string>();
        for (const row of this.relacionesRows) {
            const id = this.entero(row.id);
            if (row.tipo !== 'especial' || id <= 0 || row.nivel < 1 || row.nivel > nivelMax || porId.has(id))
                continue;
            porId.set(id, this.texto(this.especiales.find((item) => item.Id === id)?.Nombre ?? row.busqueda));
        }
        return [...porId].map(([Id, Nombre]) => ({ Id, Nombre })).sort((a, b) => compararTexto(a.Nombre, b.Nombre));
    }

    /** Marca o desmarca una aptitud que pierde la ex clase o, con `alCaer`, la que pierde al caer por su conducta. */
    toggleExEspecial(id: number, alCaer = false): void {
        const siguiente = new Set(alCaer ? this.exEspecialesCaida : this.exEspeciales);
        if (!siguiente.delete(id))
            siguiente.add(id);
        if (alCaer)
            this.exEspecialesCaida = siguiente;
        else
            this.exEspeciales = siguiente;
    }

    /** Las aptitudes que da la clase en sus niveles (las del paso «Dotes y especiales»); sin ninguna, todas. */
    getEspecialesDeLaClase(busqueda: string): EspecialClaseDetalle[] {
        const ids = new Set(this.relacionesRows.filter((row) => row.tipo === 'especial').map((row) => this.entero(row.id)));
        const propias = this.especiales.filter((item) => ids.has(item.Id));
        return this.filtrarPorNombre(propias.length > 0 ? propias : this.especiales, busqueda);
    }

    seleccionarEspecialConjuro(row: ClaseConjuroPorEspecialRow, id: number): void {
        const especial = this.especiales.find((item) => item.Id === this.entero(id));
        this.conjurosPorEspecialRows = this.conjurosPorEspecialRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_especial: especial?.Id ?? 0, especialBusqueda: especial?.Nombre ?? '', id_extra: 0, extraBusqueda: '' }
            : actual);
    }

    getExtrasConjuroPorEspecial(row: ClaseConjuroPorEspecialRow): Array<{ Id_extra: number; Extra: string; }> {
        const especial = this.especiales.find((item) => item.Id === this.entero(row.id_especial));
        return this.filtrarExtras((especial?.Extras ?? []).map((item) => ({ Id_extra: item.Id_extra, Extra: item.Extra })), row.extraBusqueda);
    }

    seleccionarExtraConjuroPorEspecial(row: ClaseConjuroPorEspecialRow, id: number): void {
        const extra = this.getExtrasConjuroPorEspecial({ ...row, extraBusqueda: '' }).find((item) => item.Id_extra === this.entero(id));
        this.conjurosPorEspecialRows = this.conjurosPorEspecialRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id_extra: extra?.Id_extra ?? 0, extraBusqueda: extra?.Extra ?? '' }
            : actual);
    }

    agregarNivelRequisito(): void {
        this.nivelesRequisitoRows = [...this.nivelesRequisitoRows, { uid: this.uid(), nivel: 1, tipo: 'especial', id: 0, busqueda: '' }];
    }

    quitarNivelRequisito(index: number): void {
        this.nivelesRequisitoRows = this.nivelesRequisitoRows.filter((_, rowIndex) => rowIndex !== index);
    }

    cambiarTipoNivelRequisito(row: ClaseNivelRequisitoRow, tipo: 'especial' | 'dote'): void {
        this.nivelesRequisitoRows = this.nivelesRequisitoRows.map((actual) => actual.uid === row.uid
            ? { ...actual, tipo, id: 0, busqueda: '' }
            : actual);
    }

    getRequisitosFiltrados(row: ClaseNivelRequisitoRow): any[] {
        return row.tipo === 'dote' ? this.filtrarPorNombre(this.dotes, row.busqueda) : this.getEspecialesDeLaClase(row.busqueda);
    }

    seleccionarRequisitoNivel(row: ClaseNivelRequisitoRow, id: number): void {
        const item = (row.tipo === 'dote' ? this.dotes : this.especiales).find((actual: any) => this.getId(actual) === this.entero(id));
        this.nivelesRequisitoRows = this.nivelesRequisitoRows.map((actual) => actual.uid === row.uid
            ? { ...actual, id: item ? this.getId(item) : 0, busqueda: item?.Nombre ?? '' }
            : actual);
    }

    private hidratarConjurosPorEspecial(clase: Clase): ClaseConjuroPorEspecialRow[] {
        return (clase.Conjuros?.Listado_por_especial ?? []).map((ref) => ({
            uid: this.uid(),
            id_conjuro: this.entero(ref.Id),
            conjuroBusqueda: ref.Nombre ?? '',
            nivel: this.entero(ref.Nivel),
            espontaneo: ref.Espontaneo === true,
            id_especial: this.entero(ref.Especial?.Id),
            especialBusqueda: ref.Especial?.Nombre ?? '',
            id_extra: this.entero(ref.Extra?.Id),
            extraBusqueda: ref.Extra?.Nombre ?? '',
        }));
    }

    private hidratarNivelesRequisito(clase: Clase): ClaseNivelRequisitoRow[] {
        return (clase.Conjuros?.Niveles_con_requisito ?? []).map((fila) => ({
            uid: this.uid(),
            nivel: this.entero(fila.Nivel),
            tipo: fila.Dote ? 'dote' as const : 'especial' as const,
            id: this.entero(fila.Dote?.Id ?? fila.Especial?.Id),
            busqueda: fila.Dote?.Nombre ?? fila.Especial?.Nombre ?? '',
        }));
    }

    private construirAlineamiento(raw: any): any {
        return {
            Id: this.entero(raw.alineamiento_id),
            Basico: { Id_basico: 0, Nombre: '' },
            Ley: { Id_ley: 0, Nombre: '' },
            Moral: { Id_moral: 0, Nombre: '' },
            Prioridad: { Id_prioridad: 0, Nombre: '' },
            Descripcion: this.texto(raw.alineamiento_nombre, 'No aplica'),
        };
    }

    private construirCompetencias(): any {
        return {
            Armas: this.ordenarIds(this.seleccionados.armas).map((id) => this.refNombre(this.armas, id)),
            Armaduras: this.ordenarIds(this.seleccionados.armaduras).map((id) => this.refNombre(this.armaduras, id)),
            Grupos_arma: this.ordenarIds(this.seleccionados.gruposArma).map((id) => this.refNombre(this.gruposArma, id)),
            Grupos_armadura: this.ordenarIds(this.seleccionados.gruposArmadura).map((id) => this.refNombre(this.gruposArmadura, id)),
        };
    }

    /** Los ids de una selección en orden (la API los lee en cualquier orden; así la foto no depende de cómo se marcaron). */
    private ordenarIds(ids: Set<number>): number[] {
        return Array.from(ids).sort((a, b) => a - b);
    }

    private construirHabilidadesPayload(): any {
        const base: any[] = [];
        const custom: any[] = [];
        this.habilidadesRows
            .filter((row) => this.entero(row.id_habilidad) > 0)
            .forEach((row) => {
                const item = {
                    Id_habilidad: this.entero(row.id_habilidad),
                    Id_extra: this.entero(row.id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA),
                    // Sin texto al cargarla (el relleno de la base sale `null`), «No especifica»: sigue saliendo `null`.
                    Varios: row.varios === null ? textoOSinEspecificar(null) : row.varios.trim(),
                    Habilidad: row.busqueda,
                    Extra: row.extraBusqueda || 'No aplica',
                };
                if (row.tipo === 'custom')
                    custom.push(item);
                else
                    base.push(item);
            });
        const porAlineamiento = this.habilidadesAlineamientoRows
            .filter((row) => this.entero(row.id_habilidad) > 0 && this.entero(row.id_alineamiento) > 0)
            .map((row) => ({
                Id_habilidad: this.entero(row.id_habilidad),
                Habilidad: row.busqueda,
                Id_extra: this.entero(row.id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA),
                Extra: row.extraBusqueda || null,
                Alineamiento: {
                    Id: this.entero(row.id_alineamiento),
                    Nombre: this.alineamientosBasicos.find((item) => item.Id === this.entero(row.id_alineamiento))?.Nombre ?? '',
                },
            }));
        return { Base: base, Custom: custom, Por_alineamiento: porAlineamiento, Por_disciplina: this.habilidadesPorDisciplina };
    }

    /**
     * La tabla de DG, dotes y armadura natural va en todas las filas: con «Tabla propia», la del formulario; sin ella, lo
     * de siempre (`Dg: true`, `Dote: null`, `Armadura_natural: 0`, lo que da la lectura de una clase sin tabla), con lo
     * que la clase queda sin tabla (`docs/publica/endpoints/catalogos.md`, «Las clases de monstruo»).
     */
    private construirDesglose(nivelMax: number): ClaseNivelMutation[] {
        this.sincronizarNiveles();
        const extrasEspecialesActivos = new Map<number, number>();
        const tabla = this.tablaPropia;
        return this.niveles.slice(0, nivelMax).map((nivel) => ({
            Nivel: nivel.nivel,
            Dg: tabla ? nivel.dg === true : true,
            Dote: tabla ? nivel.dote === true : null,
            Armadura_natural: tabla ? Math.max(0, this.entero(nivel.armadura_natural)) : 0,
            Nivel_personaje: tabla ? this.nivelDePersonajeDe(nivel) : null,
            Ataque_base: this.ataqueBaseSeleccionado.Valores[nivel.nivel - 1] ?? '+0',
            Salvaciones: {
                Fortaleza: this.fortalezaSeleccionada.Valores[nivel.nivel - 1] ?? '+0',
                Reflejos: this.reflejosSeleccionados.Valores[nivel.nivel - 1] ?? '+0',
                Voluntad: this.voluntadSeleccionada.Valores[nivel.nivel - 1] ?? '+0',
            },
            // La clave con la que la API lee y escribe el poder máximo (en minúscula, como la da `GET /clases/<id>`).
            nivel_max_poder_accesible_nivel_lanzadorPsionico: this.entero(nivel.nivel_max_poder, -1),
            Reserva_psionica: this.entero(nivel.reserva_psionica),
            Reserva_esencia: this.esenciaPropia ? Math.max(0, this.entero(nivel.reserva_esencia)) : 0,
            Conjuros_diarios_adicionales: this.daConjurosAdicionales ? Math.max(0, this.entero(nivel.conjuros_adicionales)) : 0,
            Aumentos_clase_lanzadora: [...nivel.aumentos].sort((a, b) => a - b).map((id) => ({
                Id: id,
                Nombre: this.aumentosClaseLanzadoraCatalogo.find((item) => item.Id === id)?.Nombre ?? '',
                ...(this.entero(nivel.requisitosAumentos?.[id]) > 0 ? { Id_especial_requerido: this.entero(nivel.requisitosAumentos?.[id]) } : {}),
            })),
            Conjuros_diarios: this.limpiarMapaNumerico(nivel.conjuros_diarios, -1),
            Conjuros_conocidos_nivel_a_nivel: this.limpiarMapaNumerico(nivel.conjuros_conocidos_nivel, 0),
            Conjuros_conocidos_total: this.entero(nivel.conjuros_conocidos_total),
            Dotes: this.relacionesRows.filter((row) => row.tipo === 'dote' && row.nivel === nivel.nivel && this.entero(row.id) > 0).map((row) => ({
                Dote: { Id: this.entero(row.id), Nombre: row.busqueda } as any,
                Nivel: nivel.nivel,
                Id_extra: this.entero(row.id_extra, -1),
                Extra: row.extraBusqueda || 'No aplica',
                Opcional: this.entero(row.opcional),
                Id_interno: this.entero(row.id_interno),
                Id_especial_requerido: this.entero(row.id_especial_requerido),
                Id_dote_requerida: this.entero(row.id_dote_requerida),
                ...row.conservado,
                // Siempre: sin la clave, la API conserva la que tenía.
                Otra_que_la_pida: row.conservado.Otra_que_la_pida === true,
            })),
            Especiales: this.relacionesRows.filter((row) => row.tipo === 'especial' && row.nivel === nivel.nivel && this.entero(row.id) > 0).map((row) => {
                const especial = this.especiales.find((item) => item.Id === this.entero(row.id));
                const idExtra = this.resolverExtraEspecial(row, especial, extrasEspecialesActivos);
                return {
                    Especial: { Id: this.entero(row.id), Nombre: row.busqueda },
                    Nivel: nivel.nivel,
                    Id_extra: idExtra,
                    Extra: this.getNombreExtraEspecial(especial, idExtra, row.extraBusqueda),
                    Opcional: this.entero(row.opcional),
                    Id_interno: this.entero(row.id_interno),
                    Id_especial_requerido: this.entero(row.id_especial_requerido),
                    Id_dote_requerida: this.entero(row.id_dote_requerida),
                    ...row.conservado,
                    // Siempre, también vacías: la API reescribe las de la clase con lo que llega (tanda 8x).
                    Resistencias_energia: cuerpoDeResistenciasDeAptitud(row.resistencias),
                    ...(this.esFilaDeElegir(row) && this.entero(row.elecciones, 1) > 1 ? { Elecciones: this.entero(row.elecciones, 1) } : {}),
                };
            }),
        }));
    }

    /** Las filas de la tabla propia, como las leen `dgsDeClase` (`clase-niveles.ts`) y `falloDeTablaDeNiveles`. */
    private filasDeTabla() {
        return this.niveles.map((nivel) => ({
            nivel: nivel.nivel,
            Nivel: nivel.nivel,
            dg: nivel.dg === true,
            Dg: nivel.dg === true,
            dote: nivel.dote === true,
            Dote: nivel.dote === true,
            armadura_natural: this.entero(nivel.armadura_natural),
            nivel_personaje: this.nivelDePersonajeDe(nivel),
        }));
    }

    /** El nivel de personaje en que se toma ese nivel de una clase por pasos; vacío, `null`. */
    private nivelDePersonajeDe(nivel: ClaseNivelEditor): number | null {
        return nivel.nivel_personaje === null || nivel.nivel_personaje === undefined ? null : this.entero(nivel.nivel_personaje);
    }

    /**
     * El extra que se manda de un especial: el de la fila tal cual (el 0 «Nada» de la base es «sin extra»). Solo una fila
     * sin elegir (-1, una nueva) toma el de su especial en un nivel anterior si el especial lo activa (`Activa_extra`), o
     * el 0: el -1 no existe en `extras` y la API lo rechazaría.
     */
    private resolverExtraEspecial(
        row: ClaseRelacionNivelRow,
        especial: EspecialClaseDetalle | undefined,
        activos: Map<number, number>,
    ): number {
        const idEspecial = this.entero(row.id);
        const idExtra = this.entero(row.id_extra, -1);
        if (idExtra >= 0) {
            if (idExtra > 0 && especial?.Activa_extra === true)
                activos.set(idEspecial, idExtra);
            return idExtra;
        }
        if (especial?.Activa_extra === true)
            return activos.get(idEspecial) ?? 0;
        return 0;
    }

    private getNombreExtraEspecial(especial: EspecialClaseDetalle | undefined, idExtra: number, fallback: string): string {
        if (idExtra <= 0)
            return 'No aplica';
        return especial?.Extras?.find((item) => item.Id_extra === idExtra)?.Extra ?? (fallback || 'No aplica');
    }

    /**
     * Los prerrequisitos que escribe la clase: las filas del editor y los conservados tal cual llegaron. Los de Magic of
     * Incarnum no van: la API los conserva.
     */
    private construirPrerrequisitosPayload(): ClasePrerrequisitos {
        const raw = buildPrerequisitePayload(this.prerrequisitosEditor, this.prerrequisitosCatalogContext);
        const out = clavesPrerrequisitoEditablesDeClase(CLAVES_PRERREQUISITOS)
            .reduce((acc, key) => ({ ...acc, [key]: [] }), {} as ClasePrerrequisitos);
        Object.keys(raw).forEach((key) => {
            const target = claveDePrerrequisitoDeClase(key as PrerequisiteType);
            if (Array.isArray((out as any)[target]))
                (out as any)[target] = [...(out as any)[target], ...(raw[key] ?? [])];
        });
        this.prerrequisitosConservados.forEach(({ clave, item }) => {
            if (Array.isArray((out as any)[clave]))
                (out as any)[clave] = [...(out as any)[clave], item];
        });
        return out;
    }

    quitarPrerrequisitoConservado(index: number): void {
        this.prerrequisitosConservados = this.prerrequisitosConservados.filter((_, i) => i !== index);
    }

    private cargarActitudes(): void {
        this.razaCatalogosSvc.getActitudes().pipe(takeUntil(this.destroy$)).subscribe({
            next: (items) => this.actitudesCatalogo = this.toCatalog(items, 'Id', 'Nombre'),
            error: () => this.actitudesCatalogo = [],
        });
    }

    private cargarCatalogosBase(): void {
        this.claseSvc.getCatalogosProgresion().pipe(takeUntil(this.destroy$)).subscribe({
            next: (catalogos) => {
                if (catalogos.ataques_base.length > 0)
                    this.ataqueBaseCatalogo = catalogos.ataques_base;
                if (catalogos.salvaciones.length > 0)
                    this.salvacionCatalogo = catalogos.salvaciones;
                if (catalogos.puntos_habilidad.length > 0)
                    this.puntosHabilidadCatalogo = catalogos.puntos_habilidad;
                this.aumentosClaseLanzadoraCatalogo = catalogos.aumentos_clase_lanzadora;
            },
            error: () => {
                this.aumentosClaseLanzadoraCatalogo = [];
            },
        });
        this.manualSvc.getManuales().pipe(takeUntil(this.destroy$)).subscribe((items) => this.manuales = this.ordenar(items ?? []));
        this.cargarActitudes();
        // Los dados de golpe, sin el 0 «Elegir» y por su id (d4, d6, d8…).
        this.razaCatalogosSvc.getTiposDado().pipe(takeUntil(this.destroy$)).subscribe({
            next: (items) => this.tiposDadoCatalogo = (items ?? []).filter((item) => item.Id > 0).sort((a, b) => a.Id - b.Id),
            error: () => this.tiposDadoCatalogo = [],
        });
        this.alineamientoSvc.getAlineamientosBasicosCatalogo().pipe(takeUntil(this.destroy$)).subscribe({
            next: (items) => this.alineamientosBasicos = (items ?? []).filter((item) => this.entero(item?.Id) > 0),
            error: () => this.alineamientosBasicos = [],
        });
        this.claseSvc.getClases().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.clasesCatalogo = this.ordenar(items ?? []);
            this.catalogosPrerrequisito['clases'] = this.toCatalog(items, 'Id', 'Nombre');
            this.actualizarOpcionesMutacion();
        });
        this.razaSvc.getRazas().pipe(takeUntil(this.destroy$)).subscribe({
            next: (items) => {
                this.razasConClase = (items ?? []).filter(puedeLlevarClase);
                this.actualizarOpcionesMutacion();
            },
            error: () => this.razasConClase = [],
        });
        this.armaSvc.getArmas().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.armas = this.toNombreId(items);
            this.rehacerOpcionesCompetencias();
            // Con su tipo, para las dotes que solo admiten algunos (Competencia con arma marcial; tanda 8s).
            this.catalogosExtrasDeDote = { ...this.catalogosExtrasDeDote, armas: (items ?? []).map((arma) => extraConTipoArma(arma)) };
            this.catalogosPrerrequisito['armas'] = this.toCatalog(items, 'Id', 'Nombre');
        });
        this.armaduraSvc.getArmaduras().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.armaduras = this.toNombreId(items);
            this.rehacerOpcionesCompetencias();
            const escudos = new Set((items ?? []).filter((item) => item?.Es_escudo === true).map((item) => this.getId(item)));
            this.catalogosExtrasDeDote = {
                ...this.catalogosExtrasDeDote,
                armaduras: this.armaduras.map((item) => ({ ...item, Es_escudo: escudos.has(item.Id) })),
            };
            this.catalogosPrerrequisito['armaduras'] = this.toCatalog(items, 'Id', 'Nombre');
        });
        this.grupoArmaSvc.getGruposArmas().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.gruposArma = this.toNombreId(items);
            this.rehacerOpcionesCompetencias();
            this.catalogosPrerrequisito['grupos_arma'] = this.toCatalog(items, 'Id', 'Nombre');
        });
        this.grupoArmaduraSvc.getGruposArmaduras().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.gruposArmadura = this.toNombreId(items);
            this.rehacerOpcionesCompetencias();
            this.catalogosPrerrequisito['grupos_armadura'] = this.toCatalog(items, 'Id', 'Nombre');
        });
        this.idiomaSvc.getIdiomas().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.idiomas = this.toNombreId(items);
            this.catalogosPrerrequisito['idiomas'] = this.toCatalog(items, 'Id', 'Nombre');
        });
        this.habilidadSvc.getHabilidades().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.habilidadesBase = this.ordenarHabilidades(items ?? []);
            this.catalogosExtrasDeDote = {
                ...this.catalogosExtrasDeDote,
                habilidades: this.habilidadesBase.map((item) => ({ Id: item.Id_habilidad, Nombre: item.Nombre })),
            };
            this.catalogosPrerrequisito['habilidades'] = this.habilidadesBase.map(opcionDeHabilidad);
        });
        // Cada fila ya es de su catálogo (`Habilidades.Base` o `.Custom` del GET, o el botón con el que se añadió): los ids
        // de las personalizadas y de las del catálogo se solapan, así que el id solo no dice de cuál es.
        this.habilidadSvc.getHabilidadesCustom().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.habilidadesCustom = this.ordenarHabilidades(items ?? []);
        });
        this.habilidadSvc.habilidadesCustomMutadas$.pipe(takeUntil(this.destroy$)).subscribe((habilidad) => this.upsertHabilidadCustom(habilidad));
        this.doteSvc.getDotes().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.dotes = this.ordenar(items ?? []);
            this.opcionesDotes = opcionesDeCatalogo(this.dotes.filter((item) => this.entero(item.Id) > 0));
            this.catalogosPrerrequisito['dotes'] = this.toCatalog(items, 'Id', 'Nombre');
            this.catalogosPrerrequisito['tipos_dote'] = this.toCatalog(tiposDeDoteDelCatalogo(items), 'Id', 'Nombre');
            this.actualizarOpcionesExtraDote(items ?? []);
        });
        this.especialSvc.getEspeciales().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.especiales = this.ordenar(items ?? []);
            this.catalogosPrerrequisito['especiales'] = this.toCatalog(items, 'Id', 'Nombre');
            this.opcionesEspeciales = opcionesDeCatalogo(this.especiales.filter((item) => this.entero(item.Id) > 0));
        });
        this.especialSvc.especialesMutados$.pipe(takeUntil(this.destroy$)).subscribe((especial) => this.upsertEspecial(especial));
        this.extraSvc.getExtras().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.extras = this.ordenar(items ?? []);
            this.catalogosPrerrequisito['extras'] = this.toCatalog(items, 'Id', 'Nombre');
            this.opcionesExtras = opcionesDeCatalogo(this.extras.filter((item) => this.entero(item.Id) > 0));
        });
        this.escuelaSvc.getEscuelas().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.escuelas = (items ?? []).filter((escuela) => escuela.Id > 0).sort(porNombre);
            this.catalogosExtrasDeDote = { ...this.catalogosExtrasDeDote, escuelas: this.escuelas };
        });
        this.conjuroSvc.getConjuros().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.conjuros = this.ordenar(items ?? []);
            this.opcionesConjuros = opcionesDeCatalogo(items);
            this.catalogosPrerrequisito['conjuros'] = this.toCatalog(items, 'Id', 'Nombre');
        });
    }

    /**
     * Las razas que puede llevar la clase: las de la caché que no lleva otra clase (la que la lleva es la que la
     * tiene como `Mutacion`, `claseDeLaRaza`) y, al modificar, la suya, aunque la caché no la tenga.
     */
    private actualizarOpcionesMutacion(): void {
        const propia = this.esModoEdicion ? this.edicion.id : 0;
        const opciones: OpcionCatalogo[] = this.razasConClase
            .filter((raza) => {
                const otra = claseDeLaRaza(this.clasesCatalogo, raza.Id);
                return !otra || (propia > 0 && otra.Id === propia);
            })
            .map((raza) => ({ id: this.entero(raza.Id), nombre: this.texto(raza.Nombre) }));
        const actual = this.entero(this.form.controls.mutacion_id.value);
        if (actual > 0 && !opciones.some((opcion) => opcion.id === actual))
            opciones.push({ id: actual, nombre: this.mutacionNombre || `#${actual}` });
        this.opcionesMutacion = opciones.sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    private hidratarDesdeClase(clase: Clase): void {
        this.claseCargada = clase;
        this.mutacionNombre = this.texto(clase.Mutacion?.Nombre);
        this.manualBusqueda = clase.Manual?.Nombre ?? '';
        this.claseOrigenBusqueda = clase.Conjuros?.Clase_origen?.Nombre ?? '';
        this.form.reset({
            nombre: clase.Nombre ?? '',
            descripcion: clase.Descripcion ?? '',
            id_manual: this.entero(clase.Manual?.Id),
            pagina: this.entero(clase.Manual?.Pagina),
            oficial: clase.Oficial !== false,
            tipo_dado: this.entero(clase.Tipo_dado?.Id),
            puntos_habilidad_id: this.entero(clase.Puntos_habilidad?.Id, this.inferirPuntosHabilidadId(clase.Puntos_habilidad?.Valor)),
            nivel_max_claseo: this.entero(clase.Nivel_max_claseo, 20),
            solo_epica: clase.Solo_epica === true,
            dote_epica_cada: clase.Dote_epica_cada ?? null,
            dote_epica_primera: clase.Dote_epica_primera ?? null,
            nivel_max_epico: clase.Nivel_max_epico ?? null,
            id_ataque_base: this.entero(clase.Ataque_base?.Id, this.inferirAtaqueBaseId(clase.Desglose_niveles)),
            fortaleza_id: this.entero(clase.Salvaciones?.Fortaleza?.Id, this.inferirSalvacionId(clase.Desglose_niveles, 'Fortaleza')),
            reflejos_id: this.entero(clase.Salvaciones?.Reflejos?.Id, this.inferirSalvacionId(clase.Desglose_niveles, 'Reflejos')),
            voluntad_id: this.entero(clase.Salvaciones?.Voluntad?.Id, this.inferirSalvacionId(clase.Desglose_niveles, 'Voluntad')),
            mod_salv_conjuros: clase.Mod_salv_conjuros ?? 'No aplica',
            mod_cd_conjuros: clase.Mod_cd_conjuros ?? '',
            competencia_arma_deidad: clase.Competencia_arma_deidad === true,
            conjuros_adicionales: (clase.Desglose_niveles ?? []).some((nivel) => this.entero(nivel.Conjuros_diarios_adicionales) > 0),
            prestigio: clase.Prestigio === true,
            es_predilecta: clase.Es_predilecta === true,
            multiclase_restringida: clase.Multiclase_restringida === true,
            alineamiento_deidad: clase.Alineamiento_deidad === true,
            alineamiento_deidad_igual: clase.Alineamiento_deidad_igual === true,
            grupo_edad_inicial: Number(clase.Grupo_edad_inicial) || 0,
            clase_pnj: clase.Clase_pnj === true,
            solo_pnj: clase.Solo_pnj === true,
            progresion_obligatoria: clase.Progresion_obligatoria === true,
            sin_penalizacion_multiclase: clase.Sin_penalizacion_multiclase === true,
            ex_pierde_magia: clase.Ex?.Pierde_magia === true,
            ex_requiere_expiacion: clase.Ex?.Requiere_expiacion === true,
            ex_caida_sin_vuelta: clase.Ex?.Caida_sin_vuelta === true,
            mutacion_id: this.entero(clase.Mutacion?.Id),
            tabla_propia: tieneTablaPorNivel(clase),
            esencia_propia: (clase.Desglose_niveles ?? []).some((nivel) => this.entero(nivel.Reserva_esencia) > 0),
            aumenta_clase_lanzadora: clase.Aumenta_clase_lanzadora === true,
            rol_dps: clase.Roles?.Dps === true,
            rol_tanque: clase.Roles?.Tanque === true,
            rol_support: clase.Roles?.Support === true,
            rol_utilidad: clase.Roles?.Utilidad === true,
            alineamiento_id: this.entero(clase.Alineamiento?.Id),
            alineamiento_nombre: clase.Alineamiento?.Descripcion ?? 'No aplica',
            conjuros_dependientes_alineamiento: clase.Conjuros?.Dependientes_alineamiento === true,
            conjuros_divinos: clase.Conjuros?.Divinos === true,
            conjuros_arcanos: clase.Conjuros?.Arcanos === true,
            conjuros_psionicos: clase.Conjuros?.Psionicos === true,
            conocidos_total: clase.Conjuros?.Conocidos_total === true,
            conocidos_nivel: clase.Conjuros?.Conocidos_nivel_a_nivel === true,
            dominio: clase.Conjuros?.Dominio === true,
            dominio_cantidad: this.entero(clase.Conjuros?.Dominio_cantidad),
            puede_elegir_especialidad: clase.Conjuros?.puede_elegir_especialidad === true,
            lanzamiento_espontaneo: clase.Conjuros?.Lanzamiento_espontaneo === true,
            suma_nivel_lanzador: clase.Conjuros?.Suma_nivel_lanzador === true,
            clase_origen_id: this.entero(clase.Conjuros?.Clase_origen?.Id),
            clase_origen_nombre: clase.Conjuros?.Clase_origen?.Nombre ?? '',
            escuela_especialista_id: this.entero(clase.Conjuros?.Escuela_especialista?.Id),
            libro_conjuros: !!clase.Conjuros?.Libro,
            libro_nivel_cero_completo: clase.Conjuros?.Libro?.Nivel_cero_completo === true,
            libro_iniciales: this.entero(clase.Conjuros?.Libro?.Iniciales),
            libro_iniciales_caracteristica: clase.Conjuros?.Libro?.Iniciales_suman_caracteristica === true,
            libro_por_nivel: this.entero(clase.Conjuros?.Libro?.Por_nivel),
            nivel_lanzador_divisor: Math.max(1, this.entero(clase.Conjuros?.Nivel_lanzador_divisor, 1)),
        });
        this.listadoRows = (clase.Conjuros?.Listado ?? []).map((ref) => ({
            uid: this.uid(),
            id_conjuro: this.entero(ref.Id),
            nombre: this.texto(ref.Nombre),
            nivel: this.entero(ref.Nivel),
            espontaneo: ref.Espontaneo === true,
        }));
        this.habilidadesAlineamientoRows = (clase.Habilidades?.Por_alineamiento ?? []).map((item) => ({
            uid: this.uid(),
            id_habilidad: this.entero(item.Id_habilidad),
            busqueda: this.texto(item.Habilidad),
            id_extra: item.Id_extra === null || item.Id_extra === undefined
                ? ID_EXTRA_HABILIDAD_SIN_EXTRA : this.entero(item.Id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA),
            extraBusqueda: this.texto(item.Extra),
            id_alineamiento: this.entero(item.Alineamiento?.Id),
        }));
        this.habilidadesPorDisciplina = clase.Habilidades?.Por_disciplina ?? [];
        this.habilidadesRows = this.hidratarHabilidades(clase);
        this.niveles = this.hidratarNiveles(clase);
        this.relacionesRows = this.hidratarRelaciones(clase);
        this.exEspeciales = new Set((clase.Ex?.Especiales ?? []).map((item) => this.entero(item.Id)).filter((id) => id > 0));
        this.exEspecialesCaida = new Set((clase.Ex?.Especiales_caida ?? []).map((item) => this.entero(item.Id)).filter((id) => id > 0));
        this.compatiblesMulticlase = (clase.Clases_multiclase_compatibles ?? [])
            .map((item) => ({ Id: this.entero(item.Id), Nombre: this.texto(item.Nombre), Condicion: item.Condicion ?? null }))
            .filter((item) => item.Id > 0);
        this.lanzadorasMulticlase = (clase.Clases_multiclase_lanzadoras ?? []).map((item) => ({ ...item }));
        this.filasExClase = this.hidratarFilasExClase(clase);
        this.conjurosPorEspecialRows = this.hidratarConjurosPorEspecial(clase);
        this.nivelesRequisitoRows = this.hidratarNivelesRequisito(clase);
        const prerrequisitos = prerrequisitosDeClase(clase, this.tiposPrerrequisitoClase, () => this.uid());
        this.prerrequisitosEditor = prerrequisitos.filas;
        this.prerrequisitosConservados = prerrequisitos.conservados;
        this.prerrequisitosSeleccionados = this.hidratarPrerrequisitosSeleccionados(prerrequisitos.filas);
        this.asegurarCatalogosPrerrequisitos(this.prerrequisitosSeleccionados).catch(() => undefined);
        this.hidratarSelecciones(clase);
        this.falloTablaLocal = null;
        this.actualizarOpcionesMutacion();
        this.edicion.tomarPuntoDePartida();
    }

    private hidratarHabilidades(clase: Clase): ClaseHabilidadRow[] {
        const rows = [
            ...(clase.Habilidades?.Base ?? []).map((item: any) => this.habilidadRowDesdePayload(item, 'base' as const)),
            ...(clase.Habilidades?.Custom ?? []).map((item: any) => this.habilidadRowDesdePayload(item, 'custom' as const)),
        ].filter((row) => row.id_habilidad > 0);
        return rows.length > 0 ? rows : [this.crearHabilidadRow('base')];
    }

    private habilidadRowDesdePayload(item: any, tipo: 'base' | 'custom'): ClaseHabilidadRow {
        return {
            uid: this.uid(),
            tipo,
            id_habilidad: this.entero(item?.Id_habilidad ?? item?.id_habilidad),
            id_extra: this.entero(item?.Id_extra ?? item?.id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA),
            varios: item?.Varios === null || item?.Varios === undefined ? null : this.texto(item.Varios),
            busqueda: this.texto(item?.Habilidad ?? item?.Nombre),
            extraBusqueda: this.texto(item?.Extra, 'No aplica'),
        };
    }

    /** Los niveles de su tabla, sin los épicos: `Nivel_max_claseo`, al menos 1 (20 si no es un número). */
    private nivelesDeLaTabla(clase: Clase): number {
        return Math.max(1, this.entero(clase.Nivel_max_claseo, 20));
    }

    private hidratarNiveles(clase: Clase): ClaseNivelEditor[] {
        const max = this.nivelesDeLaTabla(clase);
        const byNivel = new Map((clase.Desglose_niveles ?? []).map((item) => [this.entero(item.Nivel), item]));
        return Array.from({ length: max }, (_, index) => {
            const nivel = index + 1;
            const source = byNivel.get(nivel);
            return {
                nivel,
                reserva_psionica: this.entero(source?.Reserva_psionica),
                reserva_esencia: this.entero(source?.Reserva_esencia),
                conjuros_adicionales: this.entero(source?.Conjuros_diarios_adicionales),
                nivel_max_poder: this.entero(source?.Nivel_max_poder_accesible_nivel_lanzadorPsionico, -1),
                aumentos: (source?.Aumentos_clase_lanzadora ?? []).map((item) => this.entero(item.Id)).filter((id) => id > 0),
                requisitosAumentos: Object.fromEntries((source?.Aumentos_clase_lanzadora ?? [])
                    .filter((item) => this.entero(item.Id_especial_requerido) > 0)
                    .map((item) => [this.entero(item.Id), this.entero(item.Id_especial_requerido)])),
                conjuros_diarios: { ...(source?.Conjuros_diarios ?? {}) },
                conjuros_conocidos_nivel: { ...(source?.Conjuros_conocidos_nivel_a_nivel ?? {}) },
                conjuros_conocidos_total: this.entero(source?.Conjuros_conocidos_total),
                dg: source?.Dg !== false,
                dote: source?.Dote === true,
                armadura_natural: Math.max(0, this.entero(source?.Armadura_natural)),
                nivel_personaje: source?.Nivel_personaje ?? null,
            };
        });
    }

    /**
     * Las dotes y las aptitudes de cada nivel de su tabla. Las de sus niveles épicos (por encima de `Nivel_max_claseo`;
     * reglas épicas, tanda 3) no se editan aquí: las conserva la API.
     */
    private hidratarRelaciones(clase: Clase): ClaseRelacionNivelRow[] {
        const max = this.nivelesDeLaTabla(clase);
        return (clase.Desglose_niveles ?? []).filter((nivel) => this.entero(nivel.Nivel) <= max).flatMap((nivel) => [
            ...(nivel.Dotes ?? []).map((item: any) => this.relacionDesdeNivel('dote', nivel.Nivel, item)),
            ...(nivel.Especiales ?? []).map((item: any) => this.relacionDesdeNivel('especial', nivel.Nivel, item)),
        ]);
    }

    private relacionDesdeNivel(tipo: 'dote' | 'especial', nivel: number, item: any): ClaseRelacionNivelRow {
        const source = tipo === 'dote' ? item?.Dote : item?.Especial;
        // Sin extra en la lectura (`null`): el especial guarda el 0 («Nada») y la dote el -1, salvo la del arma de la deidad,
        // que guarda el 0 (su extra es el arma de la deidad de cada personaje). «Elegir» llega con su 0.
        const sinExtra = tipo === 'especial' || item?.Extra_arma_deidad === true ? 0 : -1;
        return {
            uid: this.uid(),
            tipo,
            nivel: this.entero(nivel, 1),
            id: this.entero(source?.Id),
            id_extra: item?.Id_extra === null || item?.Id_extra === undefined ? sinExtra : this.entero(item.Id_extra, sinExtra),
            opcional: this.entero(item?.Opcional),
            id_interno: this.entero(item?.Id_interno),
            id_especial_requerido: this.entero(item?.Id_especial_requerido, -1),
            id_dote_requerida: this.entero(item?.Id_dote_requerida, -1),
            busqueda: this.texto(source?.Nombre),
            extraBusqueda: this.texto(item?.Extra, 'No aplica'),
            conservado: Object.fromEntries(CAMPOS_CONSERVADOS_NIVEL
                .filter((campo) => item?.[campo] !== undefined && item?.[campo] !== null)
                .map((campo) => [campo, item[campo]])),
            resistencias: tipo === 'especial' ? filasDeResistenciasDeAptitud(item?.Resistencias_energia) : [],
            elecciones: tipo === 'especial' ? Math.max(1, this.entero(item?.Elecciones, 1)) : 1,
        };
    }

    /** Los tipos marcados son los de las filas (un tipo solo con conservados no se marca: el editor le añadiría una vacía). */
    private hidratarPrerrequisitosSeleccionados(filas: PrerrequisitoEditorItem[]): PrerequisiteType[] {
        return Array.from(new Set(filas.map((fila) => fila.tipo)))
            .filter((key) => this.prerrequisitoOpciones.some((option) => option.key === key));
    }

    private sincronizarNiveles(): void {
        const max = Math.max(1, Math.min(30, this.entero(this.form.controls.nivel_max_claseo.value, 20)));
        const current = new Map(this.niveles.map((item) => [item.nivel, item]));
        const niveles: ClaseNivelEditor[] = [];
        for (let nivel = 1; nivel <= max; nivel++) {
            // Un nivel nuevo da un DG y ninguna dote, con la armadura natural del anterior (es el total: no baja).
            niveles.push(current.get(nivel) ?? {
                nivel,
                reserva_psionica: 0,
                reserva_esencia: 0,
                conjuros_adicionales: 0,
                nivel_max_poder: -1,
                aumentos: [],
                conjuros_diarios: {},
                conjuros_conocidos_nivel: {},
                conjuros_conocidos_total: 0,
                dg: true,
                dote: false,
                armadura_natural: niveles[nivel - 2]?.armadura_natural ?? 0,
                nivel_personaje: null,
            });
        }
        this.niveles = niveles;
        this.relacionesRows = this.relacionesRows.filter((row) => row.nivel <= max);
    }

    private reiniciarFilas(): void {
        this.habilidadesRows = [this.crearHabilidadRow('base')];
        this.relacionesRows = [];
        this.exEspeciales = new Set();
        this.exEspecialesCaida = new Set();
        this.compatiblesMulticlase = [];
        this.lanzadorasMulticlase = [];
        this.filasExClase = [];
        this.conjurosPorEspecialRows = [];
        this.nivelesRequisitoRows = [];
        this.habilidadesAlineamientoRows = [];
        this.habilidadesPorDisciplina = [];
        this.listadoRows = [];
        this.prerrequisitosConservados = [];
        this.sincronizarNiveles();
    }

    private hidratarSelecciones(clase: Clase): void {
        this.seleccionados.armas = new Set((clase.Competencias?.Armas ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
        this.seleccionados.armaduras = new Set((clase.Competencias?.Armaduras ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
        this.seleccionados.gruposArma = new Set((clase.Competencias?.Grupos_arma ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
        this.seleccionados.gruposArmadura = new Set((clase.Competencias?.Grupos_armadura ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
        this.seleccionados.idiomas = new Set((clase.Idiomas ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
        this.seleccionados.idiomasAdicionales = new Set((clase.Idiomas_adicionales ?? []).map((item: any) => this.getId(item)).filter((id) => id > 0));
    }

    private resetFormulario(): void {
        this.form.reset({
            nombre: '',
            descripcion: '',
            id_manual: 0,
            pagina: 0,
            oficial: true,
            tipo_dado: 0,
            puntos_habilidad_id: 2,
            nivel_max_claseo: 20,
            solo_epica: false,
            dote_epica_cada: null,
            dote_epica_primera: null,
            nivel_max_epico: null,
            id_ataque_base: 2,
            fortaleza_id: 2,
            reflejos_id: 2,
            voluntad_id: 2,
            mod_salv_conjuros: 'No aplica',
            mod_cd_conjuros: '',
            competencia_arma_deidad: false,
            conjuros_adicionales: false,
            prestigio: false,
            es_predilecta: false,
            multiclase_restringida: false,
            alineamiento_deidad: false,
            alineamiento_deidad_igual: false,
            grupo_edad_inicial: 0,
            clase_pnj: false,
            solo_pnj: false,
            progresion_obligatoria: false,
            sin_penalizacion_multiclase: false,
            ex_pierde_magia: false,
            ex_requiere_expiacion: false,
            ex_caida_sin_vuelta: false,
            mutacion_id: 0,
            tabla_propia: false,
            esencia_propia: false,
            aumenta_clase_lanzadora: false,
            rol_dps: false,
            rol_tanque: false,
            rol_support: false,
            rol_utilidad: false,
            alineamiento_id: 0,
            alineamiento_nombre: 'No aplica',
            conjuros_dependientes_alineamiento: false,
            conjuros_divinos: false,
            conjuros_arcanos: false,
            conjuros_psionicos: false,
            conocidos_total: false,
            conocidos_nivel: false,
            dominio: false,
            dominio_cantidad: 0,
            puede_elegir_especialidad: false,
            lanzamiento_espontaneo: false,
            suma_nivel_lanzador: false,
            clase_origen_id: 0,
            clase_origen_nombre: '',
            escuela_especialista_id: 0,
            libro_conjuros: false,
            libro_nivel_cero_completo: false,
            libro_iniciales: 0,
            libro_iniciales_caracteristica: false,
            libro_por_nivel: 0,
            nivel_lanzador_divisor: 1,
        });
        this.claseCargada = null;
        this.mutacionNombre = '';
        this.falloTablaLocal = null;
        this.manualBusqueda = '';
        this.claseOrigenBusqueda = '';
        this.prerrequisitosEditor = [];
        this.prerrequisitosSeleccionados = [];
        this.seleccionados.armas.clear();
        this.seleccionados.armaduras.clear();
        this.seleccionados.gruposArma.clear();
        this.seleccionados.gruposArmadura.clear();
        this.seleccionados.idiomas.clear();
        this.seleccionados.idiomasAdicionales.clear();
        this.reiniciarFilas();
        this.edicion.olvidar();
    }

    private crearHabilidadRow(tipo: 'base' | 'custom'): ClaseHabilidadRow {
        return { uid: this.uid(), tipo, id_habilidad: 0, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, varios: null, busqueda: '', extraBusqueda: '' };
    }

    private crearRelacionRow(tipo: 'dote' | 'especial'): ClaseRelacionNivelRow {
        return {
            uid: this.uid(),
            tipo,
            nivel: 1,
            id: 0,
            id_extra: -1,
            opcional: 0,
            id_interno: 0,
            // -1: no pide otro especial ni otra dote (lo que guarda la base; el 0 sería un id).
            id_especial_requerido: -1,
            id_dote_requerida: -1,
            busqueda: '',
            extraBusqueda: '',
            conservado: {},
            resistencias: [],
            elecciones: 1,
        };
    }

    /**
     * La foto para saber si hay cambios: el cuerpo sin los nombres que pone la web desde los catálogos (llegan después de
     * hidratar y la API no los lee), salvo el de la propia clase.
     */
    private buildEditSnapshot(): string {
        const payload = this.construirPayload();
        return JSON.stringify(payload, function (this: any, clave: string, valor: unknown) {
            return this !== payload && typeof valor === 'string' && NOMBRES_DE_CATALOGO.has(clave) ? undefined : valor;
        });
    }

    /** El control de un campo de `CAMPOS_CLASE` (las listas no tienen). */
    private controlDeCampo(campo: string): AbstractControl | null {
        const control = CAMPOS_CLASE[campo]?.control;
        return control ? this.form.get(control) : null;
    }

    private actualizarPermisos(): void {
        // Modificar pide en la API el mismo permiso que crear (`docs/publica/CATALOGOS_ALTA_Y_EDICION_FRONT.md`).
        this.puedeCrear = puedeGestionarCatalogo(this.userSvc, 'clases');
        this.puedeActualizar = this.puedeCrear;
    }

    private async asegurarCatalogosPrerrequisitos(types: PrerequisiteType[]): Promise<void> {
        const keys = getPrerequisiteCatalogsForTypes(types);
        await Promise.all(keys.map((key) => this.cargarCatalogoPrerrequisito(key)));
    }

    private cargarCatalogoPrerrequisito(key: PrerequisiteCatalogKey): Promise<void> {
        if (this.catalogosCargados.has(key))
            return Promise.resolve();
        const pendiente = this.catalogosPendientes.get(key);
        if (pendiente)
            return pendiente;
        this.cargandoCatalogos.add(key);
        const promise = new Promise<void>((resolve) => {
            const done = (items: PrerequisiteCatalogItem[]) => {
                this.catalogosPrerrequisito[key] = this.ordenarCatalog(items);
                this.catalogosCargados.add(key);
                this.cargandoCatalogos.delete(key);
                resolve();
            };
            if (key === 'alineamientos') {
                // Las combinaciones no traen `Nombre`: se nombran como en la plantilla («Legal maligno · Siempre»).
                this.alineamientoSvc.getAlineamientosCombinacionesCatalogo().pipe(take(1)).subscribe({ next: (items: any[]) => done(this.toCatalog((items ?? []).map((item) => ({ Id: item?.Id, Nombre: nombreCombinacionAlineamiento(item) })), 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'aptitudes_especiales') {
                this.aptitudEspecialSvc.getAptitudesEspeciales().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'descriptores') {
                this.conjuroCatalogosSvc.getDescriptores().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'enemigos_predilectos') {
                this.enemigoPredilectoSvc.getEnemigosPredilectos().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'plantillas') {
                this.plantillaSvc.getPlantillas().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'deidades') {
                this.deidadSvc.getDeidades().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'dominios') {
                this.dominioSvc.getDominios().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'generos') {
                this.deidadSvc.getGeneros().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'escuelas') {
                this.escuelaSvc.getEscuelas().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'razas') {
                this.razaSvc.getRazas().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'regiones') {
                this.regionSvc.getRegiones().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'subtipos') {
                this.subtipoSvc.getSubtipos().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'tamanos') {
                this.tamanoSvc.getTamanos().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else if (key === 'tipos_criatura') {
                this.tipoCriaturaSvc.getTiposCriatura().pipe(take(1)).subscribe({ next: (items) => done(this.toCatalog(items, 'Id', 'Nombre')), error: () => done([]) });
            } else {
                done(this.catalogosPrerrequisito[key] ?? []);
            }
        });
        this.catalogosPendientes.set(key, promise);
        return promise.finally(() => this.catalogosPendientes.delete(key));
    }

    /** El catálogo del que elige un tipo: el primero de los suyos en el registro; las actitudes y las características, los suyos. */
    private getCatalogoPrerrequisito(type: PrerequisiteType): PrerequisiteCatalogItem[] {
        if (type === 'actitud_prohibido' || type === 'actitud_requerido')
            return this.actitudesCatalogo;
        if (type === 'caracteristica')
            return this.caracteristicasPrerrequisito;
        const [clave] = getPrerequisiteDefinition(type).requiredCatalogs;
        return clave ? this.catalogoPorClave(clave) : [];
    }

    /** El de un campo propio de un tipo, por su clave; el de las variantes sale de la tabla de la clase. */
    private catalogoPorClave(clave: PrerequisiteCatalogKey): PrerequisiteCatalogItem[] {
        return clave === 'variantes' ? this.variantesDeLaClase() : this.catalogosPrerrequisito[clave] ?? [];
    }

    /**
     * Las aptitudes de la tabla entre las que se elige (las opcionales) y las que ya nombra algún prerrequisito: las que pueden hacer
     * una variante (`Variante`; el señor de los animales). La misma lista mientras no cambian.
     */
    private variantesDeLaClase(): PrerequisiteCatalogItem[] {
        const nombradas = new Set(this.prerrequisitosEditor.map((fila) => this.entero(fila.campos?.['Variante'])));
        const porId = new Map(this.relacionesRows
            .filter((row) => row.tipo === 'especial' && this.entero(row.id) > 0 && (this.entero(row.opcional) > 0 || nombradas.has(this.entero(row.id))))
            .map((row) => [this.entero(row.id), row.busqueda]));
        const clave = JSON.stringify([...porId]);
        if (clave !== this.variantes.clave)
            this.variantes = { clave, items: this.ordenarCatalog(Array.from(porId, ([id, nombre]) => ({ id, nombre }))) };
        return this.variantes.items;
    }

    private getNombreCatalogo(tipo: PrerequisiteType, id: number): string {
        return findCatalogName(tipo, id, this.getCatalogoPrerrequisito(tipo));
    }

    private getOpcionesExtraDote(idDote: number): PrerequisiteCatalogItem[] {
        return this.opcionesExtraDotePorId.get(this.entero(idDote)) ?? [];
    }

    private actualizarOpcionesExtraDote(dotes: any[]): void {
        const next = new Map<number, PrerequisiteCatalogItem[]>();
        (dotes ?? []).forEach((dote) => {
            const extras: PrerequisiteCatalogItem[] = extrasDisponiblesDeDote(dote)
                .map((item) => ({ id: this.getId(item), nombre: this.texto(item?.Nombre) }));
            if (extras.length > 0)
                next.set(this.getId(dote), this.ordenarCatalog(extras.filter((item) => item.id > 0)));
        });
        this.opcionesExtraDotePorId = next;
    }

    private upsertHabilidadCustom(habilidad: HabilidadBasicaDetalle): void {
        if (!habilidad || this.entero(habilidad.Id_habilidad) <= 0)
            return;
        const others = this.habilidadesCustom.filter((item) => item.Id_habilidad !== habilidad.Id_habilidad);
        this.habilidadesCustom = this.ordenarHabilidades([...others, habilidad]);
        this.habilidadesRows = this.habilidadesRows.map((row) => row.tipo === 'custom' && row.id_habilidad === habilidad.Id_habilidad
            ? { ...row, busqueda: habilidad.Nombre }
            : row);
    }

    private upsertEspecial(especial: EspecialClaseDetalle): void {
        if (!especial || this.entero(especial.Id) <= 0)
            return;
        const others = this.especiales.filter((item) => item.Id !== especial.Id);
        this.especiales = this.ordenar([...others, especial]);
        this.catalogosPrerrequisito['especiales'] = this.toCatalog(this.especiales, 'Id', 'Nombre');
        this.relacionesRows = this.relacionesRows.map((row) => row.tipo === 'especial' && row.id === especial.Id
            ? { ...row, busqueda: especial.Nombre }
            : row);
    }

    private getCatalogoHabilidades(tipo: 'base' | 'custom'): HabilidadBasicaDetalle[] {
        return tipo === 'custom' ? this.habilidadesCustom : this.habilidadesBase;
    }

    private refNombre(catalogo: NombreIdItem[], id: number): NombreIdItem {
        const item = catalogo.find((actual) => actual.Id === id);
        return { Id: id, Nombre: item?.Nombre ?? '' };
    }

    /** Las celdas de una tabla por nivel de conjuro con su valor; una vacía es el relleno (-1 los diarios, 0 los conocidos). */
    private limpiarMapaNumerico(source: Record<string, any>, fallback: number): Record<string, number> {
        return Object.keys(source ?? {}).reduce((acc: Record<string, number>, key) => {
            if (source[key] === null || source[key] === undefined || `${source[key]}`.trim() === '')
                return acc;
            const value = this.entero(source[key], fallback);
            if (value !== fallback)
                acc[key] = value;
            return acc;
        }, {});
    }

    private inferirAtaqueBaseId(niveles: ClaseNivelDetalle[]): number {
        return this.inferirProgresionId(niveles.map((nivel) => nivel.Ataque_base), this.ataqueBaseCatalogo, 2);
    }

    private inferirSalvacionId(niveles: ClaseNivelDetalle[], key: 'Fortaleza' | 'Reflejos' | 'Voluntad'): number {
        return this.inferirProgresionId(niveles.map((nivel) => nivel.Salvaciones?.[key]), this.salvacionCatalogo, 2);
    }

    private inferirProgresionId(valores: any[], catalogo: ClaseProgressionCatalogItem[], fallback: number): number {
        const compact = (valores ?? []).map((item) => this.texto(item)).filter((item) => item.length > 0);
        const encontrada = catalogo.find((item) => compact.every((valor, index) => item.Valores[index] === valor));
        return encontrada?.Id ?? fallback;
    }

    private inferirPuntosHabilidadId(valor: any): number {
        const puntos = this.entero(valor, 4);
        return this.puntosHabilidadCatalogo.find((item) => item.Valor === puntos)?.Id ?? 2;
    }

    private generarAtaqueBase(tipo: 'bueno' | 'medio' | 'pobre'): string[] {
        return Array.from({ length: 30 }, (_, index) => {
            const nivel = index + 1;
            const value = tipo === 'bueno' ? nivel : tipo === 'medio' ? Math.floor(nivel * 0.75) : Math.floor(nivel * 0.5);
            return this.formatBonus(value);
        });
    }

    private generarSalvacion(buena: boolean): string[] {
        return Array.from({ length: 30 }, (_, index) => {
            const nivel = index + 1;
            const value = buena ? 2 + Math.floor(nivel / 2) : Math.floor(nivel / 3);
            return this.formatBonus(value);
        });
    }

    private formatBonus(value: number): string {
        return value >= 0 ? `+${value}` : `${value}`;
    }

    private filtrarPorNombre<T extends { Nombre?: string; }>(items: T[], query: string): T[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 50);
        return items.filter((item) => normalizarTexto(item.Nombre ?? '').includes(filtro)).slice(0, 50);
    }

    private filtrarHabilidades(items: HabilidadBasicaDetalle[], query: string): HabilidadBasicaDetalle[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 50);
        return items.filter((item) => normalizarTexto(item.Nombre).includes(filtro)).slice(0, 50);
    }

    private filtrarExtras<T extends { Extra: string; }>(items: T[], query: string): T[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 50);
        return items.filter((item) => normalizarTexto(item.Extra).includes(filtro)).slice(0, 50);
    }

    private toNombreId(items: any[]): NombreIdItem[] {
        return this.ordenar((items ?? []).map((item) => ({ Id: this.getId(item), Nombre: this.texto(item?.Nombre) })).filter((item) => item.Id > 0 && item.Nombre.length > 0));
    }

    private toCatalog(items: any[], idKey: string, nombreKey: string): PrerequisiteCatalogItem[] {
        return this.ordenarCatalog((items ?? []).map((item) => ({ id: this.entero(item?.[idKey] ?? item?.id), nombre: this.texto(item?.[nombreKey] ?? item?.nombre) })).filter((item) => item.id > 0 && item.nombre.length > 0));
    }

    private ordenar<T extends { Nombre?: string; }>(items: T[]): T[] {
        return [...(items ?? [])].sort(porNombre);
    }

    private ordenarHabilidades(items: HabilidadBasicaDetalle[]): HabilidadBasicaDetalle[] {
        return [...(items ?? [])].sort(porNombre);
    }

    private ordenarCatalog(items: PrerequisiteCatalogItem[]): PrerequisiteCatalogItem[] {
        const map = new Map<number, string>();
        (items ?? []).forEach((item) => {
            if (this.entero(item.id) > 0 && this.texto(item.nombre).length > 0 && !map.has(this.entero(item.id)))
                map.set(this.entero(item.id), this.texto(item.nombre));
        });
        return Array.from(map.entries())
            .map(([id, nombre]) => ({ id, nombre }))
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    private getId(item: any): number {
        return this.entero(item?.Id ?? item?.id ?? item?.Id_dote ?? item?.Id_habilidad);
    }

    private uid(): string {
        this.uidCounter += 1;
        return `clase_${Date.now()}_${this.uidCounter}`;
    }

    private texto(value: unknown, fallback: string = ''): string {
        const text = `${value ?? ''}`.trim();
        return text.length > 0 ? text : fallback;
    }

    private entero(value: unknown, fallback: number = 0): number {
        const parsed = Math.trunc(Number(value));
        return Number.isFinite(parsed) ? parsed : fallback;
    }
}
