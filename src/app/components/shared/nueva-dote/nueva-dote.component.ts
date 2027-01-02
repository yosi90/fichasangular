import { Component, EventEmitter, forwardRef, inject, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { EquipoService } from 'src/app/services/equipo.service';
import { AbstractControl, FormBuilder, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { firstValueFrom, Subject, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { PrerrequisitoEditorHostComponent } from '../prerrequisito-editor/prerrequisito-editor-host.component';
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
import { DoteCreateRequest, DoteGradoEspecialDto, DoteHabilidadOtorgadaDto } from 'src/app/interfaces/dotes-api';
import { Dote } from 'src/app/interfaces/dote';
import { ArmaduraDetalle } from 'src/app/interfaces/armadura';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { HabilidadBasicaDetalle } from 'src/app/interfaces/habilidad';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { Manual } from 'src/app/interfaces/manual';
import { DOTE } from 'src/app/services/utils/nombres-de-catalogo';
import { ID_EXTRA_HABILIDAD_SIN_EXTRA, opcionesDeExtrasDeHabilidad } from 'src/app/services/utils/habilidad-extra-visible';
import { ClaveHabilidad, claveDeHabilidad } from 'src/app/services/utils/habilidad-clave';
import {
    idsDeExtrasDisponiblesPorClave,
    ExtrasDisponiblesDeDote,
    extrasDisponiblesVacios,
    GradoEspecialFila,
    gradosEspecialDeDote,
    gruposExcluyentesDelCatalogo,
    habilidadesOtorgadasDeDote,
    HabilidadOtorgadaFila,
    modificadoresDeDote,
    PrerrequisitoConservado,
    prerrequisitosDeDote,
} from 'src/app/services/utils/dote-formulario';
import { tiposDeDoteDelCatalogo } from 'src/app/services/utils/dote-mapper';
import { TEXTO_SIN_ESPECIFICAR, textoOSinEspecificar } from 'src/app/services/utils/texto-sin-especificar';
import { tiposConFilas } from 'src/app/services/utils/plantilla-formulario';
import { OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { EdicionDeCatalogo } from '../insercion-marco/edicion-de-catalogo';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { CamposDeFormulario, ErroresDeFormulario } from '../insercion-marco/errores-de-formulario';
import { ModoInsercion } from '../insercion-marco/insercion-marco.component';
import { DoteService } from 'src/app/services/dote.service';
import { ExtraService } from 'src/app/services/extra.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { ManualService } from 'src/app/services/manual.service';
import { UserService } from 'src/app/services/user.service';
import { puedeGestionarCatalogo } from 'src/app/services/utils/permisos-catalogo';
import { avisarGuardado, avisarSinPermisos } from '../insercion-marco/avisos-insercion';
import { alternarControl, elegirEnControl } from '../insercion-marco/filas-repetibles';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { RacialService } from 'src/app/services/racial.service';
import { IdiomaService } from 'src/app/services/idioma.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { ClaseService } from 'src/app/services/clase.service';
import { RazaService } from 'src/app/services/raza.service';
import { DominioService } from 'src/app/services/dominio.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RegionService } from 'src/app/services/region.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { EspecialService } from 'src/app/services/especial.service';
import { AptitudEspecialService } from 'src/app/services/aptitud-especial.service';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { energiasDeLosTiposDeDano } from 'src/app/services/utils/equipo-mapper';
import { idNombres, idsUnicosOrdenados, normalizarTexto, sinRepetidos, toInt, toIntOrNull, toNumberOrNull } from 'src/app/services/utils/normalizacion';
import { conOpcionSinValor } from 'src/app/services/utils/opcion-sin-valor';
import { familiaDeExtraDeCriatura } from 'src/app/services/utils/dote-extras-de-criatura';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import { doteAdmiteExtra, doteSoportaArmaduras, doteSoportaEscudos, opcionesDeExtraDeDote } from 'src/app/services/utils/dote-extras-soportados';
import { ElementoConTipoArma } from 'src/app/services/utils/competencias-armas';
import { extraConTipoArma } from 'src/app/services/utils/extras-dotes';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CatalogoBuscadorComponent } from '../catalogo-buscador/catalogo-buscador.component';
import { HabilidadCustomModalComponent } from '../habilidad-custom-modal/habilidad-custom-modal.component';
import { InsercionMarcoComponent } from '../insercion-marco/insercion-marco.component';
import { PrerrequisitosConservadosComponent } from '../prerrequisito-editor/prerrequisitos-conservados.component';

type RepeticionKey = 'repetible' | 'repetible_distinto_extra' | 'repetible_comb';
type ExtraFamilyKey = 'extra_arma' | 'extra_armadura' | 'extra_escuela' | 'extra_habilidad' | ExtraDeCriaturaKey | EleccionKey;
/** Los extras de las dotes de monstruo: se eligen al adquirirla entre lo que tiene la criatura, sin lista (catalogos.md). */
type ExtraDeCriaturaKey = 'extra_arma_natural' | 'extra_ataque_especial' | 'extra_sortilega' | 'extra_clase_lanzadora';
/** Y, desde la tanda 8m, una de sus clases lanzadoras (`extra_clase_lanzadora`: Capacidad de conjuros mejorada). */
const EXTRAS_DE_CRIATURA: readonly ExtraDeCriaturaKey[] = ['extra_arma_natural', 'extra_ataque_especial', 'extra_sortilega', 'extra_clase_lanzadora'];
/**
 * Lo que se elige al tomar la dote (tanda 8g; en el formulario desde la 8h): uno de sus conjuros (con sus restricciones y,
 * si se marca, también una de sus aptitudes sortílegas) o de sus dominios, sin lista obligada; un material, una
 * energía o un tipo de dragón de su lista.
 */
type EleccionKey = 'extra_conjuro' | 'extra_dominio' | 'extra_material' | 'extra_energia' | 'extra_dragon';
const ELECCIONES: readonly EleccionKey[] = ['extra_conjuro', 'extra_dominio', 'extra_material', 'extra_energia', 'extra_dragon'];
/** Las familias sin lista que elegir antes de guardar (la del conjuro admite una, opcional). */
const SIN_LISTA_OBLIGADA: readonly ExtraFamilyKey[] = [...EXTRAS_DE_CRIATURA, 'extra_conjuro', 'extra_dominio'];
type ListaDeExtras = keyof ExtrasDisponiblesDeDote;
/** Los conjuros conocidos de más que da una dote de clase lanzadora: el tope de su columna (`tinyint`) en la API. */
const CONJUROS_CONOCIDOS_ADICIONALES_TOPE = 255;

/**
 * Una familia de extra en este formulario: su lista de `extras_disponibles` (`null`: sin lista), cómo se nombra en el
 * selector, sus elementos y el catálogo que carga antes de abrirlo (revisión de duplicados de la 8h, propuesta 3; la tabla
 * común de las familias es `FAMILIAS_DE_EXTRA`).
 */
interface FamiliaDelFormulario {
    lista: ListaDeExtras | null;
    etiqueta: string;
    items: () => ExtraSelectorItem[];
    asegurar?: () => Promise<void>;
}

interface CrearDoteEmitPayload {
    idDote: number;
    nombre: string;
}

/**
 * Los campos de la dote por su clave en el cuerpo del alta (`dote.<campo>` y las listas), para que un error de la API con
 * `field` vaya a su campo (`ErroresDeFormulario`). La dote no tiene pasos: todos en el 0.
 */
const CAMPOS_DOTE: CamposDeFormulario = {
    nombre: { etiqueta: 'Nombre', paso: 0 },
    id_manual: { etiqueta: 'Manual', paso: 0 },
    pagina: { etiqueta: 'Página', paso: 0 },
    id_tipo: { etiqueta: 'Tipo principal', paso: 0 },
    id_tipo2: { etiqueta: 'Tipo secundario', paso: 0 },
    descripcion: { etiqueta: 'Descripción', paso: 0 },
    beneficio: { etiqueta: 'Beneficio', paso: 0 },
    normal: { etiqueta: 'Normal', paso: 0 },
    especial: { etiqueta: 'Especial', paso: 0 },
    modificadores: { etiqueta: 'Modificadores', paso: 0 },
    'modificadores.Reduccion_dano': { etiqueta: 'Reducción del daño', paso: 0 },
    'modificadores.Rd_se_apila': { etiqueta: 'Se suma a la de las clases', paso: 0 },
    'modificadores.Pierde_armadura': { etiqueta: 'Velocidad: se pierde con', paso: 0 },
    'modificadores.Puntos_poder': { etiqueta: 'Puntos de poder', paso: 0 },
    'modificadores.Puntos_poder_crece': { etiqueta: 'Puntos de más cada vez que se repite', paso: 0 },
    'modificadores.Puntos_poder_por_dote': { etiqueta: 'Puntos por cada una', paso: 0 },
    'modificadores.Puntos_poder_id_tipo_dote': { etiqueta: 'Puntos de poder por dotes de tipo', paso: 0 },
    grados_especial: { etiqueta: 'Grados de un especial', paso: 0 },
    habilidades_otorgadas: { etiqueta: 'Habilidades otorgadas', paso: 0 },
    extras_disponibles: { etiqueta: 'Extras', paso: 0 },
    resistencia_energia: { etiqueta: 'Resistencia que da', paso: 0 },
    extra_conjuro_tipo: { etiqueta: 'Tipo de conjuro', paso: 0 },
    extra_conjuro_nivel_maximo: { etiqueta: 'Nivel máximo del conjuro', paso: 0 },
    extra_conjuro_coste_material_maximo: { etiqueta: 'Coste material máximo del conjuro', paso: 0 },
    extra_conjuro_sin_coste_px: { etiqueta: 'Conjuro sin coste de PX', paso: 0 },
    extra_conjuro_conocido: { etiqueta: 'Conjuro que conoce', paso: 0 },
    extra_conjuro_sin_lanzarlo: { etiqueta: 'Conjuro que no hace falta lanzar', paso: 0 },
    espacio_conjuro_adicional: { etiqueta: 'Un espacio de conjuro más', paso: 0 },
    conjuros_conocidos_adicionales: { etiqueta: 'Conjuros conocidos de más', paso: 0 },
    prerrequisitos: { etiqueta: 'Prerrequisitos', paso: 0 },
};

interface ModificadorCatalogoItem {
    key: string;
    label: string;
}

interface ModificadorEditorItem {
    key: string;
    value: number;
}

type HabilidadOtorgadaEditorItem = HabilidadOtorgadaFila;

/**
 * Una habilidad que la dote puede otorgar, del catálogo o personalizada. Se elige por su clave (`habilidad-clave.ts`):
 * los ids de `habilidades` y de `habilidades_custom` se solapan (la 2 es Artesanía 1 en uno y Autohipnosis en el otro).
 */
interface OpcionHabilidadOtorgada {
    clave: ClaveHabilidad;
    custom: boolean;
    habilidad: HabilidadBasicaDetalle;
}

interface PrerrequisitoOption {
    key: PrerequisiteType;
    readonly label: string;
}

type PrerrequisitoEditorItem = PrerequisiteRowModel;
type ExtraSelectorItem = PrerequisiteCatalogItem;
type ArmaduraSelectorItem = ExtraSelectorItem & { esEscudo: boolean; };

@Component({
    selector: 'app-nueva-dote',
    templateUrl: './nueva-dote.component.html',
    styleUrls: ['./nueva-dote.component.sass'],
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, MatButtonModule, MatCheckboxModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatRadioModule, MatSelectModule, MatTooltipModule, CatalogoBuscadorComponent, HabilidadCustomModalComponent, InsercionMarcoComponent, PrerrequisitoEditorHostComponent, PrerrequisitosConservadosComponent],
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => NuevaDoteComponent) }],
})
export class NuevaDoteComponent implements OnInit, OnDestroy, OnChanges, EditorDeCatalogo {
    private static readonly bodyModalClass = 'nueva-dote-modal-open';
    private static readonly preferredManualName = 'Compendio de dotes';
    /** Las familias de extra del formulario, una fila por familia (las de la criatura, sin lista ni selector). */
    private readonly familiasDelFormulario: Record<ExtraFamilyKey, FamiliaDelFormulario> = {
        extra_arma: {
            lista: 'armas', etiqueta: 'armas', items: () => this.armasCatalogo,
            asegurar: () => Promise.all([this.asegurarCatalogo('armas'), this.asegurarTiposDeArma()]).then(() => undefined),
        },
        extra_armadura: {
            lista: 'armaduras', etiqueta: 'armaduras', asegurar: () => this.asegurarCatalogo('armaduras'),
            items: () => this.armadurasCatalogo.filter((item) => this.armaduraCoincideConSubtiposActivos(item)),
        },
        extra_escuela: { lista: 'escuelas', etiqueta: 'escuelas', items: () => this.escuelasCatalogo, asegurar: () => this.asegurarCatalogo('escuelas') },
        extra_habilidad: { lista: 'habilidades', etiqueta: 'habilidades', items: () => this.habilidadesCatalogoPrerrequisito },
        extra_arma_natural: { lista: null, etiqueta: 'armas naturales', items: () => [] },
        extra_ataque_especial: { lista: null, etiqueta: 'ataques especiales', items: () => [] },
        extra_sortilega: { lista: null, etiqueta: 'aptitudes sortílegas', items: () => [] },
        extra_clase_lanzadora: { lista: null, etiqueta: 'clases lanzadoras', items: () => [] },
        extra_conjuro: { lista: 'conjuros', etiqueta: 'conjuros', items: () => this.conjurosCatalogo, asegurar: () => this.asegurarCatalogo('conjuros') },
        extra_dominio: { lista: null, etiqueta: 'dominios', items: () => [] },
        extra_material: { lista: 'materiales', etiqueta: 'materiales', items: () => this.materialesCatalogo, asegurar: () => this.asegurarMateriales() },
        extra_energia: { lista: 'energias', etiqueta: 'energías', items: () => this.energiasCatalogo, asegurar: () => this.asegurarEnergias() },
        extra_dragon: { lista: 'dragones', etiqueta: 'tipos de dragón', items: () => this.dragonesCatalogo, asegurar: () => this.asegurarCatalogo('dotes') },
    };
    readonly conjurosConocidosAdicionalesTope = CONJUROS_CONOCIDOS_ADICIONALES_TOPE;
    private readonly equipoSvc = inject(EquipoService);
    private readonly deidadSvc = inject(DeidadService);
    private readonly racialSvc = inject(RacialService);
    private readonly subtipoSvc = inject(SubtipoService);
    /** Los materiales y las energías (los tipos de daño de `GET /equipo/catalogos`), para sus listas (tanda 8h). */
    materialesCatalogo: ExtraSelectorItem[] = [];
    energiasCatalogo: ExtraSelectorItem[] = [];
    /** Los tipos de dragón que listan las dotes del catálogo (Herencia dracónica, todos). */
    dragonesCatalogo: ExtraSelectorItem[] = [];
    private materialesCargados: Promise<void> | null = null;
    private energiasCargadas: Promise<void> | null = null;
    /** Los tipos de arma (`Tipos_arma` de `GET /equipo/catalogos`): los que admite el extra de arma (tanda 8u). */
    tiposDeArmaCatalogo: Array<{ Id: number; Nombre: string; }> = [];
    private tiposDeArmaCargados: Promise<void> | null = null;
    /** La resistencia más alta que acepta la API (`RESISTENCIA_ENERGIA_TOPE`). */
    readonly resistenciaEnergiaTope = 50;
    private readonly prerrequisitosSoloClase = new Set<PrerequisiteType>([
        'conjuro_conocido',
        'conocer_poder_psionico',
        'conjuros',
        'enemigo_predilecto',
        'competencia_armas',
        'genero',
        'lanzar_poder_psionico_nivel',
        'ex_clase',
        'no_raza',
        'reserva_psionica',
        'subtipo_prohibido',
        'tipo_criatura_prohibido',
    ]);
    readonly modificadoresCatalogo: ModificadorCatalogoItem[] = [
        { key: 'pg_a_n', label: 'Puntos de golpe adicionales por nivel' },
        { key: 'pg_a', label: 'Puntos de golpe adicionales 1 vez' },
        // El valor es cada cuántos DG da uno (Chakra del corazón abierto, 2).
        { key: 'pg_por_dg_divisor', label: 'Un punto de golpe por cada tantos DG' },
        { key: 'caracteristica', label: 'Característica a elegir' },
        { key: 'habilidad', label: 'Puntos extra en una habilidad' },
        { key: 'fuerza', label: 'Fuerza' },
        { key: 'destreza', label: 'Destreza' },
        { key: 'constitucion', label: 'Constitución' },
        { key: 'inteligencia', label: 'Inteligencia' },
        { key: 'sabiduria', label: 'Sabiduría' },
        { key: 'carisma', label: 'Carisma' },
        { key: 'ca', label: 'CA' },
        { key: 'toque', label: 'CA de toque' },
        { key: 'desprevenido', label: 'CA desprevenido' },
        { key: 'arm_nat', label: 'Armadura natural' },
        { key: 'ata_base', label: 'Ataque base' },
        { key: 'ataque', label: 'Ataque (todos los ataques)' },
        { key: 'ataque_arma', label: 'Ataque con el arma elegida' },
        { key: 'dano_arma', label: 'Daño con el arma elegida' },
        { key: 'resistencia_conjuros', label: 'Resistencia a conjuros' },
        { key: 'presa', label: 'Presa' },
        { key: 'iniciativa', label: 'Iniciativa' },
        { key: 'fortaleza', label: 'Fortaleza' },
        { key: 'reflejos', label: 'Reflejos' },
        { key: 'voluntad', label: 'Voluntad' },
        { key: 'espacio', label: 'Espacio' },
        { key: 'alcance', label: 'Alcance' },
        { key: 'correr', label: 'Aumenta velocidad de movimiento' },
        { key: 'nadar', label: 'Aumenta velocidad de nado' },
        { key: 'volar', label: 'Aumenta velocidad de vuelo' },
        { key: 'trepar', label: 'Aumenta velocidad de trepado' },
        { key: 'excavar', label: 'Aumenta velocidad de excavación' },
    ];
    readonly prerrequisitoOpciones: PrerrequisitoOption[] = getPrerequisiteTypeOptions(
        (type) => !this.prerrequisitosSoloClase.has(type) && !TIPOS_PRERREQUISITO_SOLO_PLANTILLA.has(type)
    );
    readonly caracteristicasCatalogo: ExtraSelectorItem[] = [...CATALOGO_CARACTERISTICAS];
    /** Las actitudes de los prerrequisitos `actitud_requerido`/`actitud_prohibido`, del catálogo (`GET /actitudes`). */
    actitudesCatalogo: ExtraSelectorItem[] = [];
    /** «Modificar dote» es esta misma pantalla con la dote cargada (`modo="editar"` e `idDote`). */
    /** El -1 «sin extra» de las habilidades otorgadas, para la plantilla. */
    readonly sinExtraHabilidad = ID_EXTRA_HABILIDAD_SIN_EXTRA;
    @Input() modo: ModoInsercion = 'crear';
    @Input() idDote: number | null = null;
    @Input() editorTabKey = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() doteCreada = new EventEmitter<CrearDoteEmitPayload>();
    @Output() doteActualizada = new EventEmitter<Dote>();
    @ViewChild(PrerrequisitoEditorHostComponent) prerrequisitoEditorHost?: PrerrequisitoEditorHostComponent;

    guardando: boolean = false;
    puedeCrear: boolean = false;
    confirmandoSelectorPrerrequisitos: boolean = false;
    dotesExistentes: Dote[] = [];
    dotesCatalogoPrerrequisito: ExtraSelectorItem[] = [];
    /** Los grupos de dotes excluyentes que ya existen, de las dotes del catálogo: las sugerencias de «Exclusiva con». */
    gruposExcluyentesCatalogo: string[] = [];
    /** Las habilidades del catálogo como opciones: las de los prerrequisitos de habilidad y las de los extras de habilidad. */
    habilidadesCatalogoPrerrequisito: ExtraSelectorItem[] = [];
    tiposDoteCatalogoPrerrequisito: ExtraSelectorItem[] = [];
    manuales: Manual[] = [];
    manualesOpciones: OpcionCatalogo[] = [];
    tiposDote: Array<{ Id: number; Nombre: string; }> = [];
    modificadoresEditor: ModificadorEditorItem[] = [];
    /** Si la dote que se edita ya daba RD: entonces se manda aunque se vacíe, para quitarla. */
    private teniaReduccionDano = false;
    /** Si la dote que se edita ya dejaba de sumar con armadura: se manda aunque vuelva a 0, para quitarlo. */
    private teniaPierdeArmadura = false;
    /** Si la dote que se edita ya daba un PG por cada tantos DG: se manda aunque se quite, porque la API lo conserva. */
    private teniaPgPorDg = false;
    /** Si la dote que se edita ya daba puntos de poder: se mandan aunque vuelvan a 0, para quitarlos. */
    private teniaPuntosPoder = false;
    /** Si la dote que se edita ya tenía tope de veces (`Repetible_maximo`): se manda `null` para quitarlo. */
    private teniaRepetibleMaximo = false;
    /** Con qué armadura deja de sumar lo que da a la velocidad (`Modificadores.Pierde_armadura`; tanda 8b): los valores
     * que admite la API, de la más ligera a la más pesada. */
    readonly pierdeArmaduraOpciones: ReadonlyArray<{ valor: number; etiqueta: string; }> = [
        { valor: 0, etiqueta: 'Nunca' },
        { valor: 1, etiqueta: 'Armadura ligera o más' },
        { valor: 2, etiqueta: 'Armadura intermedia o más' },
        { valor: 3, etiqueta: 'Armadura pesada' },
    ];
    /** Los grados que suma a un especial que se suma entre clases (`grados_especial`, tanda 8a: Ataque furtivo mejorado). */
    gradosEspecialEditor: GradoEspecialFila[] = [];
    /** Si la dote que se edita ya sumaba grados: se mandan aunque se quiten todos, para borrarlos. */
    private teniaGradosEspecial = false;
    habilidadesCatalogo: HabilidadBasicaDetalle[] = [];
    habilidadesCustomCatalogo: HabilidadBasicaDetalle[] = [];
    armasCatalogo: ExtraSelectorItem[] = [];
    /** Las armas con su tipo, para las dotes pedidas que solo admiten algunas (`opcionesDeExtraDeDote`; tanda 8s). */
    private armasConTipo: ElementoConTipoArma[] = [];
    armadurasCatalogo: ArmaduraSelectorItem[] = [];
    escuelasCatalogo: ExtraSelectorItem[] = [];
    idiomasCatalogo: ExtraSelectorItem[] = [];
    clasesCatalogo: ExtraSelectorItem[] = [];
    razasCatalogo: ExtraSelectorItem[] = [];
    deidadesCatalogo: ExtraSelectorItem[] = [];
    racialesCatalogo: ExtraSelectorItem[] = [];
    subtiposCatalogo: ExtraSelectorItem[] = [];
    dominiosCatalogo: ExtraSelectorItem[] = [];
    regionesCatalogo: ExtraSelectorItem[] = [];
    plantillasCatalogo: ExtraSelectorItem[] = [];
    tiposCriaturaCatalogo: ExtraSelectorItem[] = [];
    gruposArmasCatalogo: ExtraSelectorItem[] = [];
    gruposArmadurasCatalogo: ExtraSelectorItem[] = [];
    conjurosCatalogo: ExtraSelectorItem[] = [];
    especialesCatalogo: ExtraSelectorItem[] = [];
    aptitudesEspecialesCatalogo: ExtraSelectorItem[] = [];
    especialesDetalleCatalogo: EspecialClaseDetalle[] = [];
    extrasCatalogo: ExtraSelectorItem[] = [];
    alineamientosCatalogo: ExtraSelectorItem[] = [];
    tamanosCatalogo: ExtraSelectorItem[] = [];
    habilidadesOtorgadasEditor: HabilidadOtorgadaEditorItem[] = [];
    prerrequisitosEditor: PrerrequisitoEditorItem[] = [];
    prerrequisitosSeleccionados: PrerequisiteType[] = [];
    /** Los prerrequisitos de la dote cargada que el editor no enseña como fila (el comodín 0 de su catálogo). */
    prerrequisitosConservados: PrerrequisitoConservado[] = [];
    extrasSeleccionados: ExtrasDisponiblesDeDote = extrasDisponiblesVacios();
    selectorExtrasVisible: boolean = false;
    selectorExtrasFiltro: string = '';
    selectorExtrasTempIds: number[] = [];
    selectorPrerrequisitosVisible: boolean = false;
    selectorPrerrequisitosFiltro: string = '';
    selectorPrerrequisitosTempKeys: PrerequisiteType[] = [];
    customModalAbierto: boolean = false;
    customModalModo: 'crear' | 'editar' = 'crear';
    customModalRowIndex: number = -1;
    customModalHabilidad: HabilidadBasicaDetalle | null = null;
    opcionesExtraDotePorId = new Map<number, ExtraSelectorItem[]>();
    cargandoCatalogos = new Set<PrerequisiteCatalogKey>();
    catalogosCargados = new Set<PrerequisiteCatalogKey>();
    catalogosPendientes = new Map<PrerequisiteCatalogKey, Promise<void>>();
    readonly prerrequisitosCatalogContext: PrerequisiteCatalogContext = {
        getCatalog: (type) => this.getCatalogoPrerrequisito(type),
        getCatalogName: (type, id) => this.getNombreCatalogo(type, id),
        getDoteExtraOptions: (idDote) => this.getOpcionesExtraDote(idDote),
        dotePermiteExtra: (idDote) => this.doteCatalogoPermiteExtra(idDote),
        getGlobalExtraOptions: () => this.extrasCatalogo,
        habilidadPermiteExtra: (idHabilidad) => this.habilidadCatalogoPermiteExtra(idHabilidad),
        getHabilidadExtraOptions: (idHabilidad) => this.extrasDeHabilidad(idHabilidad),
        especialPermiteExtra: (idEspecial) => this.especialCatalogoPermiteExtra(idEspecial),
        // El tope de una característica (Truco adicional: Int 1 a 2; catalogos.md, «Los prerrequisitos de las dotes de monstruo»).
        admiteMaximoDeCaracteristica: () => true,
        // El segundo tipo de «tantas dotes de un tipo o de otro».
        getCatalogByKey: (clave) => clave === 'tipos_dote' ? this.tiposDoteCatalogoPrerrequisito : [],
        // Los grupos de dotes excluyentes que ya existen (`exclusiva`, por su nombre; contenido de los manuales, lote 1).
        getTextSuggestions: (type) => type === 'exclusiva' ? this.gruposExcluyentesCatalogo : [],
    };
    readonly ensurePrerequisiteCatalogs = (types: PrerequisiteType[]) => this.asegurarCatalogosPrerrequisitos(types);

    /** Las de los dos catálogos, para «Habilidades otorgadas» (la única parte de la dote que admite personalizadas). */
    opcionesHabilidadesOtorgadas: OpcionHabilidadOtorgada[] = [];
    readonly claveSinHabilidad = claveDeHabilidad(0, false);

    readonly form = this.fb.group({
        nombre: ['', [Validators.required, Validators.minLength(3)]],
        beneficio: ['', [Validators.required, Validators.minLength(3)]],
        descripcion: ['', [Validators.required, Validators.minLength(10)]],
        normal: [TEXTO_SIN_ESPECIFICAR],
        especial: [TEXTO_SIN_ESPECIFICAR],
        id_manual: [0, [Validators.required, Validators.min(1)]],
        pagina: [1, [Validators.required, Validators.min(0)]],
        id_tipo: [1, [Validators.required, Validators.min(0)]],
        id_tipo2: [0, [Validators.required, Validators.min(0)]],
        oficial: [true],
        comp_arma: [false],
        repetible: [false],
        repetible_distinto_extra: [false],
        repetible_comb: [false],
        // Las veces que se puede tomar como mucho una repetible (Ocultarse, cinco; tanda 8d): vacío, sin tope.
        repetible_maximo: [null as number | null, [Validators.min(2), Validators.max(99)]],
        extra_arma: [false],
        // Los tipos de arma que admite el extra de arma (`Tipos_arma_del_extra`; tanda 8u): ninguno, cualquier arma.
        tipos_arma_del_extra: [[] as number[]],
        // Si el arma de todo el catálogo ha de ser una que ataca a distancia (Desarmar a distancia; tanda 8v).
        extra_arma_a_distancia: [false],
        extra_armadura_armaduras: [false],
        extra_armadura_escudos: [false],
        extra_escuela: [false],
        extra_habilidad: [false],
        extra_arma_natural: [false],
        extra_ataque_especial: [false],
        extra_sortilega: [false],
        // Tanda 8m: una de sus clases lanzadoras y lo que da en ella (reglas épicas, tanda 4).
        extra_clase_lanzadora: [false],
        espacio_conjuro_adicional: [false],
        conjuros_conocidos_adicionales: [0 as number | null, [Validators.min(0), Validators.max(CONJUROS_CONOCIDOS_ADICIONALES_TOPE)]],
        // Tanda 8h: lo que se elige al tomarla (tanda 8g), la resistencia de la energía y las restricciones del conjuro.
        extra_conjuro: [false],
        extra_dominio: [false],
        extra_material: [false],
        extra_energia: [false],
        extra_dragon: [false],
        resistencia_energia: [null as number | null, [Validators.min(0), Validators.max(this.resistenciaEnergiaTope)]],
        extra_conjuro_tipo: ['' as '' | 'arcano' | 'divino'],
        extra_conjuro_nivel_maximo: [null as number | null, [Validators.min(0), Validators.max(9)]],
        // Y su coste (Conjuro de familiar: 1 po y sin PX; E3 de las correcciones del máster a la 8h).
        extra_conjuro_coste_material_maximo: [null as number | null, [Validators.min(0)]],
        extra_conjuro_sin_coste_px: [false],
        // Uno que conoce (Conjuro de familiar) o, sin ella, uno que puede lanzar (E6 de las correcciones del máster a la 8i).
        extra_conjuro_conocido: [false],
        extra_conjuro_sin_lanzarlo: [false],
        // La RD que da cada vez que se tiene («3/-») y si se suma a la de las clases (tanda 8a de las reglas épicas).
        reduccion_dano: ['', [Validators.maxLength(50)]],
        rd_se_apila: [false],
        pierde_armadura: [0],
        // Los puntos de poder que da a la reserva: los suyos, los de más al repetirla y los de cada dote de un tipo.
        puntos_poder: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        puntos_poder_crece: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        puntos_poder_por_dote: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        puntos_poder_id_tipo_dote: [0],
    }, {
        validators: [
            this.tiposDistintosValidator(),
            this.exclusiveTrueValidator<RepeticionKey>(['repetible', 'repetible_distinto_extra', 'repetible_comb'], 'repeticion_exclusiva'),
            this.extraFamilyExclusiveValidator(),
        ]
    });

    private readonly destroy$ = new Subject<void>();
    private uidFila = 0;

    /** «Modificar dote»: la dote por su `GET`, si hay cambios y la pregunta al cerrar (`insercion-marco`). */
    readonly edicion = new EdicionDeCatalogo<Dote>({
        nombre: DOTE,
        modo: () => this.modo,
        id: () => this.idDote,
        obtener: (id) => this.doteSvc.getDoteFresco(id),
        antesDeHidratar: (dote) => this.prepararCatalogosDeDote(dote),
        hidratar: (dote) => this.hidratarDesdeDote(dote),
        foto: () => this.foto(),
        destruir$: this.destroy$,
    });

    /** El error global (en el `bloque-error` del marco) y, si la API lo da, el de su campo. */
    readonly errores = new ErroresDeFormulario({
        campos: CAMPOS_DOTE,
        raiz: 'dote',
        control: (campo) => (this.form.controls as Record<string, AbstractControl>)[campo],
        firma: (campo) => this.firmaCampo(campo),
        irAPaso: () => undefined,
    });

    constructor(
        private fb: FormBuilder,
        private doteSvc: DoteService,
        private extraSvc: ExtraService,
        private habilidadSvc: HabilidadService,
        private manualSvc: ManualService,
        private userSvc: UserService,
        private armaSvc: ArmaService,
        private armaduraSvc: ArmaduraService,
        private escuelaSvc: EscuelaConjurosService,
        private idiomaSvc: IdiomaService,
        private claseSvc: ClaseService,
        private razaSvc: RazaService,
        private dominioSvc: DominioService,
        private regionSvc: RegionService,
        private plantillaSvc: PlantillaService,
        private tipoCriaturaSvc: TipoCriaturaService,
        private grupoArmaSvc: GrupoArmaService,
        private grupoArmaduraSvc: GrupoArmaduraService,
        private conjuroSvc: ConjuroService,
        private especialSvc: EspecialService,
        private aptitudEspecialSvc: AptitudEspecialService,
        private alineamientoSvc: AlineamientoService,
        private tamanoSvc: TamanoService,
        private prerrequisitosTiposSvc: PrerrequisitosTiposService,
        private razaCatalogosSvc: RazaCatalogosService,
    ) { }

    ngOnInit(): void {
        void this.prerrequisitosTiposSvc.cargar();
        this.agregarModificador();
        this.agregarHabilidadOtorgada();

        this.recalcularPermisos();
        this.userSvc.acl$
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.recalcularPermisos());
        this.userSvc.isLoggedIn$
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.recalcularPermisos());

        this.razaCatalogosSvc.getActitudes()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (actitudes) => this.actitudesCatalogo = this.aItemsSelector(actitudes),
                error: () => this.actitudesCatalogo = [],
            });

        this.doteSvc.getDotes()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (dotes) => {
                    this.dotesExistentes = Array.isArray(dotes) ? dotes : [];
                    this.actualizarCatalogoDotesPrerrequisito(this.dotesExistentes);
                    this.actualizarOpcionesExtraDote(this.dotesExistentes);
                    this.actualizarTiposDoteDesdeCatalogo(this.dotesExistentes);
                    this.catalogosCargados.add('dotes');
                    this.catalogosCargados.add('tipos_dote');
                    this.form.controls.nombre.updateValueAndValidity({ onlySelf: true, emitEvent: false });
                },
                error: () => {
                    this.dotesExistentes = [];
                    this.dotesCatalogoPrerrequisito = [];
                    this.opcionesExtraDotePorId = new Map<number, ExtraSelectorItem[]>();
                    this.tiposDote = [{ Id: 0, Nombre: 'Sin tipo secundario' }];
                    this.tiposDoteCatalogoPrerrequisito = [];
                }
            });

        this.manualSvc.getManuales()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (manuales) => {
                    this.manuales = (Array.isArray(manuales) ? [...manuales] : [])
                        .sort(porNombre);
                    this.manualesOpciones = opcionesDeCatalogo(this.manuales);
                    this.sincronizarManualSeleccionado();
                },
                error: () => {
                    this.manuales = [];
                    this.manualesOpciones = [];
                }
            });

        this.habilidadSvc.getHabilidades()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (habilidades) => {
                    this.habilidadesCatalogo = Array.isArray(habilidades) ? [...habilidades] : [];
                    this.actualizarCatalogosDeHabilidades();
                    this.catalogosCargados.add('habilidades');
                },
                error: () => {
                    this.habilidadesCatalogo = [];
                    this.actualizarCatalogosDeHabilidades();
                }
            });

        this.habilidadSvc.getHabilidadesCustom()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (habilidades) => {
                    this.habilidadesCustomCatalogo = Array.isArray(habilidades) ? [...habilidades] : [];
                    this.actualizarCatalogosDeHabilidades();
                },
                error: () => {
                    this.habilidadesCustomCatalogo = [];
                    this.actualizarCatalogosDeHabilidades();
                }
            });

        this.habilidadSvc.habilidadesCustomMutadas$
            .pipe(takeUntil(this.destroy$))
            .subscribe((habilidad) => this.upsertHabilidadCustom(habilidad));

        this.form.valueChanges
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.errores.seguirCambios());

        this.edicion.cargarSiHaceFalta();
    }

    ngOnChanges(cambios: SimpleChanges): void {
        if (cambios['modo'] || cambios['idDote'])
            this.edicion.cargarSiHaceFalta();
    }

    get editando(): boolean {
        return this.edicion.editando;
    }

    /** El error del marco: el de la API o el de guardar, y si no, el de las reglas del formulario. */
    get errorDelMarco(): string {
        return this.errores.global || this.mensajeErrorFormulario;
    }

    async confirmarSalidaSiHayCambios(): Promise<boolean> {
        return this.edicion.confirmarSalida();
    }

    quitarPrerrequisitoConservado(indice: number): void {
        this.prerrequisitosConservados = this.prerrequisitosConservados.filter((_, i) => i !== indice);
    }

    ngOnDestroy(): void {
        this.actualizarBloqueoScrollModal();
        this.destroy$.next();
        this.destroy$.complete();
    }

    get mensajeErrorFormulario(): string {
        if (this.form.hasError('tipos_iguales'))
            return 'id_tipo e id_tipo2 no pueden ser iguales.';
        if (this.form.hasError('repeticion_exclusiva'))
            return 'Solo una modalidad de repetición puede estar activa.';
        if (this.form.hasError('extra_tipo_exclusivo'))
            return 'Solo un tipo de extra puede estar activo.';
        return '';
    }

    get mensajePermisosInsuficientes(): string {
        return this.userSvc.getPermissionDeniedMessage();
    }

    get permiteSeleccionarCompetencia(): boolean {
        return this.extraTipoSeleccionado === 'extra_arma' || this.extraTipoSeleccionado === 'extra_armadura';
    }

    get subtipoArmaduraActivo(): boolean {
        return this.form.controls.extra_armadura_armaduras.value === true;
    }

    get subtipoEscudoActivo(): boolean {
        return this.form.controls.extra_armadura_escudos.value === true;
    }

    get repeticionSeleccionada(): RepeticionKey | '' {
        const activo = (['repetible', 'repetible_distinto_extra', 'repetible_comb'] as RepeticionKey[])
            .find((key) => this.form.controls[key].value === true);
        return activo ?? '';
    }

    get modificadoresPreview(): Array<{ key: string; label: string; value: number; }> {
        const agregado = new Map<string, number>();
        this.modificadoresEditor.forEach((item) => {
            const key = `${item.key ?? ''}`.trim();
            if (key.length < 1)
                return;
            const valor = toInt(item.value, 0);
            if (valor === 0)
                return;
            agregado.set(key, (agregado.get(key) ?? 0) + valor);
        });

        return Array.from(agregado.entries()).map(([key, value]) => ({
            key,
            label: this.getEtiquetaModificador(key),
            value,
        }));
    }

    onToggleRepeticion(key: RepeticionKey, checked: boolean): void {
        if (!checked)
            return;
        (['repetible', 'repetible_distinto_extra', 'repetible_comb'] as RepeticionKey[])
            .filter((item) => item !== key)
            .forEach((item) => this.form.controls[item].setValue(false));
    }

    onRepeticionSeleccionada(value: any): void {
        const repeticion = this.esRepeticionKey(value) ? value : '';
        (['repetible', 'repetible_distinto_extra', 'repetible_comb'] as RepeticionKey[])
            .forEach((item) => this.form.controls[item].setValue(item === repeticion));
    }

    limpiarRepeticion(): void {
        (['repetible', 'repetible_distinto_extra', 'repetible_comb'] as RepeticionKey[])
            .forEach((item) => this.form.controls[item].setValue(false));
    }

    get extraTipoSeleccionado(): ExtraFamilyKey | '' {
        if (this.form.controls.extra_arma.value === true)
            return 'extra_arma';
        if (this.subtipoArmaduraActivo || this.subtipoEscudoActivo)
            return 'extra_armadura';
        if (this.form.controls.extra_escuela.value === true)
            return 'extra_escuela';
        if (this.form.controls.extra_habilidad.value === true)
            return 'extra_habilidad';
        // El conjuro antes que la sortílega: con las dos, es un conjuro que admite también una sortílega (tanda 8h).
        return ELECCIONES.find((clave) => this.form.controls[clave].value === true)
            ?? EXTRAS_DE_CRIATURA.find((clave) => this.form.controls[clave].value === true) ?? '';
    }

    get requiereSelectorExtras(): boolean {
        const tipo = this.extraTipoSeleccionado;
        return tipo !== '' && !SIN_LISTA_OBLIGADA.includes(tipo);
    }

    /** Si la familia elegida se elige entre lo que tiene la criatura, sin lista (la nota de la tarjeta). */
    get extraSinLista(): boolean {
        const tipo = this.extraTipoSeleccionado;
        return tipo !== '' && SIN_LISTA_OBLIGADA.includes(tipo) && tipo !== 'extra_conjuro';
    }

    /** «También una de sus aptitudes sortílegas»: la pareja de conjuro y sortílega (Conjuro clandestino; tanda 8h). */
    get conjuroAdmiteSortilega(): boolean {
        return this.form.controls.extra_conjuro.value === true && this.form.controls.extra_sortilega.value === true;
    }

    /** Con la sortílega, ni tipo ni nivel: una aptitud sortílega no es arcana ni divina (Q3; la API responde 400). */
    onConjuroAdmiteSortilega(admite: boolean): void {
        this.form.controls.extra_sortilega.setValue(admite);
        if (admite) {
            this.form.controls.extra_conjuro_tipo.setValue('');
            this.form.controls.extra_conjuro_nivel_maximo.setValue(null);
        }
    }

    /** Cuántos conjuros tiene la lista de la dote (vacía: cualquiera de los que lanza). */
    get cantidadConjurosElegibles(): number {
        return this.extrasSeleccionados.conjuros.length;
    }

    get cantidadExtrasSeleccionadosActual(): number {
        const key = this.getExtrasPayloadKeyFromExtraTipo(this.extraTipoSeleccionado);
        if (!key)
            return 0;
        return this.extrasSeleccionados[key].length;
    }

    get totalOpcionesTipoExtraActual(): number {
        return this.getItemsSelectorExtrasPorTipo(this.extraTipoSeleccionado).length;
    }

    get textoAccionPrincipal(): string {
        if (this.guardando)
            return this.edicion.textoAccion(true);
        if (this.requiereSelectorExtras && this.cantidadExtrasSeleccionadosActual < 1)
            return 'Elegir extras';
        if (this.prerrequisitosPendientes)
            return 'Configurar prerrequisitos';
        return this.edicion.textoAccion(false);
    }

    get itemsSelectorExtrasActual(): ExtraSelectorItem[] {
        return this.getItemsSelectorExtrasPorTipo(this.extraTipoSeleccionado);
    }

    get itemsSelectorExtrasFiltrados(): ExtraSelectorItem[] {
        const filtro = normalizarTexto(this.selectorExtrasFiltro);
        return this.itemsSelectorExtrasActual.filter((item) => {
            if (filtro.length < 1)
                return true;
            return normalizarTexto(item.nombre).includes(filtro);
        });
    }

    get etiquetaTipoExtraActual(): string {
        const tipo = this.extraTipoSeleccionado;
        if (!tipo)
            return 'extras';
        return this.getEtiquetaTipoExtra(tipo);
    }

    get selectorTodosActivos(): boolean {
        const total = this.itemsSelectorExtrasActual.length;
        return total > 0 && this.selectorExtrasTempIds.length === total;
    }

    get puedeConfirmarSelectorExtras(): boolean {
        // La lista de conjuros es opcional (vacía: cualquiera de los que lanza): se puede dejar vacía.
        return this.selectorExtrasTempIds.length > 0 || this.extraTipoSeleccionado === 'extra_conjuro';
    }

    get hayPrerrequisitosMarcados(): boolean {
        return this.prerrequisitosSeleccionados.length > 0;
    }

    get prerrequisitosPendientes(): boolean {
        return arePrerequisitesIncomplete(this.prerrequisitosEditor, this.prerrequisitosSeleccionados);
    }

    get prerrequisitosSelectorFiltrados(): PrerrequisitoOption[] {
        const filtro = normalizarTexto(this.selectorPrerrequisitosFiltro);
        return this.prerrequisitoOpciones.filter((item) => {
            if (filtro.length < 1)
                return true;
            return normalizarTexto(item.label).includes(filtro);
        });
    }

    onExtraTipoSeleccionado(value: any): void {
        const extraTipo = this.esExtraFamilyKey(value) ? value : '';
        this.form.controls.extra_arma.setValue(extraTipo === 'extra_arma');
        this.form.controls.extra_escuela.setValue(extraTipo === 'extra_escuela');
        this.form.controls.extra_habilidad.setValue(extraTipo === 'extra_habilidad');
        EXTRAS_DE_CRIATURA.forEach((clave) => this.form.controls[clave].setValue(extraTipo === clave));
        ELECCIONES.forEach((clave) => this.form.controls[clave].setValue(extraTipo === clave));
        this.limpiarLoDeLasElecciones(extraTipo);
        if (extraTipo === 'extra_armadura') {
            const mantenerArmaduras = this.subtipoArmaduraActivo || !this.subtipoEscudoActivo;
            this.form.controls.extra_armadura_armaduras.setValue(mantenerArmaduras);
            this.form.controls.extra_armadura_escudos.setValue(this.subtipoEscudoActivo);
        } else {
            this.form.controls.extra_armadura_armaduras.setValue(false);
            this.form.controls.extra_armadura_escudos.setValue(false);
        }
        if (!this.permiteSeleccionarCompetencia)
            this.form.controls.comp_arma.setValue(false);
    }

    limpiarTipoExtra(): void {
        this.form.controls.extra_arma.setValue(false);
        this.form.controls.extra_armadura_armaduras.setValue(false);
        this.form.controls.extra_armadura_escudos.setValue(false);
        this.form.controls.extra_escuela.setValue(false);
        this.form.controls.extra_habilidad.setValue(false);
        EXTRAS_DE_CRIATURA.forEach((clave) => this.form.controls[clave].setValue(false));
        ELECCIONES.forEach((clave) => this.form.controls[clave].setValue(false));
        this.limpiarLoDeLasElecciones('');
        this.form.controls.comp_arma.setValue(false);
    }

    /** Lo que solo vale con una familia (la resistencia de la energía, las restricciones del conjuro) se vacía sin ella. */
    private limpiarLoDeLasElecciones(extraTipo: ExtraFamilyKey | ''): void {
        if (extraTipo !== 'extra_clase_lanzadora') {
            this.form.controls.espacio_conjuro_adicional.setValue(false);
            this.form.controls.conjuros_conocidos_adicionales.setValue(0);
        }
        if (extraTipo !== 'extra_energia')
            this.form.controls.resistencia_energia.setValue(null);
        if (extraTipo !== 'extra_conjuro') {
            this.form.controls.extra_conjuro_tipo.setValue('');
            this.form.controls.extra_conjuro_nivel_maximo.setValue(null);
            this.form.controls.extra_conjuro_coste_material_maximo.setValue(null);
            this.form.controls.extra_conjuro_sin_coste_px.setValue(false);
            this.form.controls.extra_conjuro_conocido.setValue(false);
            this.form.controls.extra_conjuro_sin_lanzarlo.setValue(false);
        }
    }

    onSubtipoArmaduraChange(kind: 'armaduras' | 'escudos', checked: boolean): void {
        if (kind === 'armaduras')
            this.form.controls.extra_armadura_armaduras.setValue(checked);
        else
            this.form.controls.extra_armadura_escudos.setValue(checked);

        if (!this.subtipoArmaduraActivo && !this.subtipoEscudoActivo) {
            this.form.controls.comp_arma.setValue(false);
            this.extrasSeleccionados.armaduras = [];
            if (this.extraTipoSeleccionado === 'extra_armadura')
                return;
        }

        if (this.extraTipoSeleccionado !== 'extra_armadura')
            return;

        this.extrasSeleccionados.armaduras = this.filtrarIdsArmaduraPorSubtipo(this.extrasSeleccionados.armaduras);
        this.selectorExtrasTempIds = this.filtrarIdsArmaduraPorSubtipo(this.selectorExtrasTempIds);
    }

    async onAccionPrincipal(): Promise<void> {
        if (this.guardando || this.edicion.cargando)
            return;
        if (!this.puedeCrear) {
            await avisarSinPermisos(this.mensajePermisosInsuficientes);
            return;
        }

        if (this.requiereSelectorExtras && this.cantidadExtrasSeleccionadosActual < 1) {
            await this.abrirSelectorExtras();
            return;
        }

        if (this.prerrequisitosPendientes) {
            this.abrirSelectorPrerrequisitos();
            return;
        }

        await this.guardarDote();
    }

    seleccionarManual(id: number): void {
        elegirEnControl(this.form.controls.id_manual, toInt(id, 0));
    }

    async abrirSelectorExtras(): Promise<void> {
        const tipo = this.extraTipoSeleccionado;
        if (!tipo) {
            await Swal.fire({
                icon: 'info',
                title: 'Selecciona un tipo de extra',
                text: 'Debes marcar primero el tipo de extra en la sección "Tipo de extra".',
                confirmButtonText: 'Entendido'
            });
            return;
        }

        try {
            await this.asegurarCatalogoExtraTipo(tipo);
        } catch {
            await this.mostrarErrorCargaCatalogo('No se pudieron cargar los extras disponibles para este tipo.');
            return;
        }

        const items = this.getItemsSelectorExtrasPorTipo(tipo);
        if (items.length < 1) {
            await Swal.fire({
                icon: 'warning',
                title: 'Sin elementos disponibles',
                text: `No hay elementos cargados para ${this.getEtiquetaTipoExtra(tipo)}.`,
                confirmButtonText: 'Entendido'
            });
            return;
        }

        this.selectorExtrasTempIds = [...this.getIdsSeleccionadosPorTipo(tipo)];
        this.selectorExtrasFiltro = '';
        this.selectorExtrasVisible = true;
        this.actualizarBloqueoScrollModal();
    }

    cerrarSelectorExtras(): void {
        this.selectorExtrasVisible = false;
        this.selectorExtrasFiltro = '';
        this.selectorExtrasTempIds = [];
        this.actualizarBloqueoScrollModal();
    }

    confirmarSelectorExtras(): void {
        const tipo = this.extraTipoSeleccionado;
        if (!tipo)
            return;
        if (!this.puedeConfirmarSelectorExtras)
            return;
        this.asignarIdsSeleccionadosPorTipo(tipo, this.selectorExtrasTempIds);
        this.cerrarSelectorExtras();
    }

    isExtraTemporalSeleccionado(id: number): boolean {
        return this.selectorExtrasTempIds.includes(toInt(id, 0));
    }

    toggleExtraTemporal(id: number, checked: boolean): void {
        const idNum = toInt(id, 0);
        if (idNum < 1)
            return;
        if (checked) {
            this.selectorExtrasTempIds = idsUnicosOrdenados([...this.selectorExtrasTempIds, idNum], 0);
            return;
        }
        this.selectorExtrasTempIds = this.selectorExtrasTempIds.filter((current) => current !== idNum);
    }

    toggleTodosExtrasTemporales(checked: boolean): void {
        if (!checked) {
            this.selectorExtrasTempIds = [];
            return;
        }
        this.selectorExtrasTempIds = idsUnicosOrdenados(this.itemsSelectorExtrasActual.map((item) => item.id), 0);
    }

    seleccionarTodosExtrasTemporales(): void {
        this.selectorExtrasTempIds = idsUnicosOrdenados(this.itemsSelectorExtrasActual.map((item) => item.id), 0);
    }

    agregarModificador(): void {
        this.modificadoresEditor = [
            ...this.modificadoresEditor,
            { key: '', value: 0 }
        ];
    }

    eliminarModificador(index: number): void {
        if (index < 0 || index >= this.modificadoresEditor.length)
            return;
        this.modificadoresEditor = this.modificadoresEditor.filter((_, i) => i !== index);
        if (this.modificadoresEditor.length < 1)
            this.agregarModificador();
    }

    onModificadorChange(index: number, patch: Partial<ModificadorEditorItem>): void {
        if (index < 0 || index >= this.modificadoresEditor.length)
            return;
        this.modificadoresEditor = this.modificadoresEditor.map((row, i) => i === index ? { ...row, ...patch } : row);
    }

    getEtiquetaModificador(key: string): string {
        const item = this.modificadoresCatalogo.find((mod) => mod.key === key);
        return item?.label ?? 'Modificador';
    }

    abrirInfoRepeticion(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        Swal.fire({
            icon: 'info',
            title: 'Repetición de dotes',
            width: 620,
            html: `
                <p style="text-align:left; margin-bottom:10px;">
                    Por defecto, una dote se obtiene una sola vez.
                    Esta sección solo se usa cuando la dote rompe esa regla general.
                </p>
                <p style="text-align:left; margin-bottom:8px;"><strong>Opciones:</strong></p>
                <ul style="text-align:left; padding-left:18px; margin:0;">
                    <li><strong>Repetible sin restricciones</strong>: se puede elegir varias veces sin condiciones extra.</li>
                    <li><strong>Repetible con extra distinto</strong>: se puede repetir si cambia el extra elegido.</li>
                    <li><strong>Repetible por combinación</strong>: pensado para creación de clases; permite que la misma dote aparezca en distintos niveles de progresión cuando forma parte de elecciones opcionales.</li>
                </ul>
            `,
            confirmButtonText: 'Entendido',
        });
    }

    /** El selector de con qué armadura se pierde, solo si la dote da velocidad (o ya lo tenía marcado). */
    get muestraPierdeArmadura(): boolean {
        return this.modificadoresEditor.some((mod) => mod.key === 'correr' && toInt(mod.value, 0) !== 0)
            || toInt(this.form.controls.pierde_armadura.value, 0) > 0;
    }

    /** Los especiales que se suman entre clases (`Grado.Sumable`): los únicos a los que una dote puede sumar grados. */
    get especialesSumables(): ExtraSelectorItem[] {
        const sumables = new Set(this.especialesDetalleCatalogo
            .filter((especial) => especial?.Grado?.Sumable === true)
            .map((especial) => toInt(especial?.Id, 0)));
        return this.especialesCatalogo.filter((item) => sumables.has(toInt(item.id, 0)));
    }

    agregarGradoEspecial(): void {
        void this.asegurarCatalogo('especiales').catch(() => undefined);
        this.gradosEspecialEditor = [...this.gradosEspecialEditor, { id_especial: 0, cantidad: 1 }];
    }

    cambiarGradoEspecial(index: number, cambio: Partial<GradoEspecialFila>): void {
        this.gradosEspecialEditor = this.gradosEspecialEditor.map((fila, i) => i === index ? { ...fila, ...cambio } : fila);
    }

    eliminarGradoEspecial(index: number): void {
        this.gradosEspecialEditor = this.gradosEspecialEditor.filter((_, i) => i !== index);
    }

    agregarHabilidadOtorgada(): void {
        this.habilidadesOtorgadasEditor = [
            ...this.habilidadesOtorgadasEditor,
            { id_habilidad: 0, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, rangos: 0, custom: false }
        ];
    }

    claveHabilidadOtorgada(row: HabilidadOtorgadaEditorItem): ClaveHabilidad {
        return claveDeHabilidad(row.id_habilidad, row.custom);
    }

    /** La habilidad elegida en el selector, por su clave: su id y de qué catálogo es. */
    seleccionarHabilidadOtorgada(index: number, clave: ClaveHabilidad): void {
        const opcion = this.opcionHabilidadOtorgada(clave);
        this.onHabilidadOtorgadaChange(index, {
            id_habilidad: toInt(opcion?.habilidad.Id_habilidad, 0),
            custom: opcion?.custom ?? false,
            id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA,
        });
    }

    eliminarHabilidadOtorgada(index: number): void {
        if (index < 0 || index >= this.habilidadesOtorgadasEditor.length)
            return;
        this.habilidadesOtorgadasEditor = this.habilidadesOtorgadasEditor.filter((_, i) => i !== index);
        if (this.habilidadesOtorgadasEditor.length < 1)
            this.agregarHabilidadOtorgada();
    }

    onHabilidadOtorgadaChange(index: number, patch: Partial<HabilidadOtorgadaEditorItem>): void {
        if (index < 0 || index >= this.habilidadesOtorgadasEditor.length)
            return;

        const current = this.habilidadesOtorgadasEditor[index];
        const next: HabilidadOtorgadaEditorItem = {
            ...current,
            ...patch,
        };

        if (!this.habilidadPermiteExtra(next))
            next.id_extra = ID_EXTRA_HABILIDAD_SIN_EXTRA;

        this.habilidadesOtorgadasEditor = this.habilidadesOtorgadasEditor.map((row, i) => i === index ? next : row);
    }

    abrirCrearCustom(): void {
        this.customModalModo = 'crear';
        this.customModalRowIndex = -1;
        this.customModalHabilidad = null;
        this.customModalAbierto = true;
    }

    abrirEditarCustomOtorgada(index: number): void {
        const row = this.habilidadesOtorgadasEditor[index];
        if (!row?.custom || toInt(row.id_habilidad, 0) <= 0)
            return;
        const habilidad = this.habilidadDeFila(row);
        if (!habilidad)
            return;
        this.customModalModo = 'editar';
        this.customModalRowIndex = index;
        this.customModalHabilidad = habilidad;
        this.customModalAbierto = true;
    }

    cerrarCustomModal(): void {
        this.customModalAbierto = false;
        this.customModalRowIndex = -1;
        this.customModalHabilidad = null;
    }

    onHabilidadCustomGuardada(habilidad: HabilidadBasicaDetalle): void {
        this.upsertHabilidadCustom(habilidad);
        const targetIndex = this.customModalRowIndex;
        if (targetIndex >= 0 && targetIndex < this.habilidadesOtorgadasEditor.length) {
            this.onHabilidadOtorgadaChange(targetIndex, { id_habilidad: habilidad.Id_habilidad, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, custom: true });
        } else {
            const emptyIndex = this.habilidadesOtorgadasEditor.findIndex((row) => toInt(row.id_habilidad, 0) <= 0);
            if (emptyIndex >= 0)
                this.onHabilidadOtorgadaChange(emptyIndex, { id_habilidad: habilidad.Id_habilidad, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, custom: true });
            else
                this.habilidadesOtorgadasEditor = [...this.habilidadesOtorgadasEditor, { id_habilidad: habilidad.Id_habilidad, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, rangos: 0, custom: true }];
        }
        this.cerrarCustomModal();
    }

    habilidadPermiteExtra(row: HabilidadOtorgadaEditorItem): boolean {
        return !!this.habilidadDeFila(row)?.Soporta_extra;
    }

    getExtrasDeHabilidad(row: HabilidadOtorgadaEditorItem): Array<{ Id_extra: number; Extra: string; }> {
        return this.habilidadDeFila(row)?.Extras ?? [];
    }

    private habilidadDeFila(row: HabilidadOtorgadaEditorItem): HabilidadBasicaDetalle | undefined {
        return this.opcionHabilidadOtorgada(this.claveHabilidadOtorgada(row))?.habilidad;
    }

    private opcionHabilidadOtorgada(clave: ClaveHabilidad): OpcionHabilidadOtorgada | undefined {
        return this.opcionesHabilidadesOtorgadas.find((item) => item.clave === clave);
    }

    abrirSelectorPrerrequisitos(): void {
        this.selectorPrerrequisitosTempKeys = [...this.prerrequisitosSeleccionados];
        this.selectorPrerrequisitosFiltro = '';
        this.selectorPrerrequisitosVisible = true;
        this.actualizarBloqueoScrollModal();
    }

    cerrarSelectorPrerrequisitos(): void {
        this.selectorPrerrequisitosVisible = false;
        this.selectorPrerrequisitosFiltro = '';
        this.selectorPrerrequisitosTempKeys = [];
        this.actualizarBloqueoScrollModal();
    }

    async confirmarSelectorPrerrequisitos(): Promise<void> {
        if (this.confirmandoSelectorPrerrequisitos)
            return;

        this.confirmandoSelectorPrerrequisitos = true;
        try {
            const tipos = [...this.selectorPrerrequisitosTempKeys];
            if (this.prerrequisitoEditorHost)
                await this.prerrequisitoEditorHost.prepareTypes(tipos);
            else {
                await this.asegurarCatalogosPrerrequisitos(tipos);
                this.prerrequisitosSeleccionados = tipos;
                this.prerrequisitosEditor = this.syncFilasPrerrequisitosLocal(tipos);
            }
            this.cerrarSelectorPrerrequisitos();
        } catch {
            await this.mostrarErrorCargaCatalogo('No se pudieron cargar todos los catálogos necesarios para los prerrequisitos elegidos.');
        } finally {
            this.confirmandoSelectorPrerrequisitos = false;
        }
    }

    isTipoPrerrequisitoTemporalSeleccionado(key: PrerequisiteType): boolean {
        return this.selectorPrerrequisitosTempKeys.includes(key);
    }

    toggleTipoPrerrequisitoTemporal(key: PrerequisiteType, checked: boolean): void {
        if (checked) {
            this.selectorPrerrequisitosTempKeys = [...new Set([...this.selectorPrerrequisitosTempKeys, key])];
            void this.precargarCatalogosPrerrequisitos([key]);
            return;
        }
        this.selectorPrerrequisitosTempKeys = this.selectorPrerrequisitosTempKeys.filter((item) => item !== key);
    }

    seleccionarTodosPrerrequisitosTemporales(): void {
        this.selectorPrerrequisitosTempKeys = this.prerrequisitoOpciones.map((item) => item.key);
    }

    limpiarPrerrequisitosTemporales(): void {
        this.selectorPrerrequisitosTempKeys = [];
    }

    onPrerrequisitosSeleccionadosChange(tipos: PrerequisiteType[]): void {
        this.prerrequisitosSeleccionados = [...tipos];
    }

    onPrerrequisitosRowsChange(rows: PrerrequisitoEditorItem[]): void {
        this.prerrequisitosEditor = [...rows];
        void this.precargarCatalogosDependientesDePrerrequisitos(rows);
    }

    getEtiquetaPrerrequisito(key: PrerequisiteType): string {
        return getPrerequisiteDefinition(key).label;
    }

    getCatalogoPrerrequisito(tipo: PrerequisiteType): ExtraSelectorItem[] {
        if (tipo === 'actitud_prohibido' || tipo === 'actitud_requerido')
            return this.actitudesCatalogo;
        if (tipo === 'alineamiento_prohibido' || tipo === 'alineamiento_requerido')
            return this.alineamientosCatalogo;
        if (tipo === 'caracteristica')
            return this.caracteristicasCatalogo;
        if (tipo === 'aptitud_especial')
            return this.aptitudesEspecialesCatalogo;
        if (tipo === 'clase_especial')
            return this.especialesCatalogo;
        if (tipo === 'competencia_arma')
            return this.armasCatalogo;
        if (tipo === 'competencia_armadura')
            return this.armadurasCatalogo;
        if (tipo === 'competencia_grupo_arma')
            return this.gruposArmasCatalogo;
        if (tipo === 'competencia_grupo_armadura')
            return this.gruposArmadurasCatalogo;
        if (tipo === 'conjuros_escuela' || tipo === 'escuela_nivel')
            return this.escuelasCatalogo;
        if (tipo === 'dominio')
            return this.dominiosCatalogo;
        if (tipo === 'dote')
            return this.dotesCatalogoPrerrequisito;
        if (tipo === 'habilidad')
            return this.habilidadesCatalogoPrerrequisito;
        if (tipo === 'idioma')
            return this.idiomasCatalogo;
        if (tipo === 'lanz_espontaneo' || tipo === 'poder_lanzar_conjuro' || tipo === 'sortilega_conjuro')
            return this.conjurosCatalogo;
        if (tipo === 'limite_tipo_dote' || tipo === 'tipo_dote')
            return this.tiposDoteCatalogoPrerrequisito;
        if (tipo === 'nivel_de_clase' || tipo === 'alternativa_clase')
            return this.clasesCatalogo;
        if (tipo === 'raza')
            return this.razasCatalogo;
        if (tipo === 'region')
            return this.regionesCatalogo;
        if (tipo === 'plantilla')
            return this.plantillasCatalogo;
        if (tipo === 'deidad')
            return this.deidadesCatalogo;
        if (tipo === 'racial')
            return this.racialesCatalogo;
        if (tipo === 'subtipo')
            return this.subtiposCatalogo;
        if (tipo === 'tamano_maximo' || tipo === 'tamano_minimo')
            return this.tamanosCatalogo;
        if (tipo === 'tipo_criatura')
            return this.tiposCriaturaCatalogo;
        return [];
    }

    getOpcionesExtraDote(idDote: number): ExtraSelectorItem[] {
        const id = toInt(idDote, 0);
        if (id < 1)
            return [];

        const cache = this.opcionesExtraDotePorId.get(id);
        if (cache)
            return cache;

        const dote = this.dotesExistentes.find((item) => toInt(item?.Id, 0) === id);
        if (!dote)
            return [];

        const opciones = this.resolverOpcionesExtraDote(dote);
        this.opcionesExtraDotePorId.set(id, opciones);
        return opciones;
    }

    /** Los extras de una habilidad del catálogo (Saber: arcano, naturaleza…), para el prerrequisito que los pide. */
    extrasDeHabilidad(idHabilidad: number): PrerequisiteCatalogItem[] {
        return opcionesDeExtrasDeHabilidad(this.habilidadesCatalogo, idHabilidad);
    }

    habilidadCatalogoPermiteExtra(idHabilidad: number): boolean {
        const habilidad = this.habilidadesCatalogo.find((item) => toInt(item?.Id_habilidad, 0) === toInt(idHabilidad, 0));
        return !!habilidad?.Soporta_extra;
    }

    especialCatalogoPermiteExtra(idEspecial: number): boolean {
        const especial = this.especialesDetalleCatalogo.find((item) => toInt(item?.Id, 0) === toInt(idEspecial, 0));
        return !!(especial?.Extra || especial?.Activa_extra);
    }

    doteCatalogoPermiteExtra(idDote: number): boolean {
        const dote = this.dotesExistentes.find((item) => toInt(item?.Id, 0) === toInt(idDote, 0));
        return !!dote && doteAdmiteExtra(dote, { incarnum: false });
    }

    private getClaveCatalogoExtraDote(idDote: number): PrerequisiteCatalogKey | null {
        const dote = this.dotesExistentes.find((item) => toInt(item?.Id, 0) === toInt(idDote, 0));
        if (!dote)
            return null;
        if (toInt(dote?.Extras_soportados?.Extra_arma, 0) > 0)
            return 'armas';
        if (doteSoportaArmaduras(dote) || doteSoportaEscudos(dote))
            return 'armaduras';
        if (toInt(dote?.Extras_soportados?.Extra_escuela, 0) > 0)
            return 'escuelas';
        if (toInt(dote?.Extras_soportados?.Extra_habilidad, 0) > 0)
            return 'habilidades';
        return null;
    }

    private async precargarCatalogosDependientesDePrerrequisitos(rows: PrerrequisitoEditorItem[]): Promise<void> {
        const claves = new Set<PrerequisiteCatalogKey>();

        rows.forEach((row) => {
            if (row.tipo !== 'dote')
                return;
            const clave = this.getClaveCatalogoExtraDote(row.id);
            if (clave)
                claves.add(clave);
        });

        if (claves.size < 1)
            return;

        try {
            await Promise.all(Array.from(claves).map((clave) => this.asegurarCatalogo(clave)));
        } catch {
            // Best-effort: si falla la precarga, el selector permanecera vacio hasta el siguiente intento.
        }
    }

    toggleOficial(): void {
        alternarControl(this.form.controls.oficial);
    }

    get oficialActivo(): boolean {
        return this.form.controls.oficial.value === true;
    }

    get tiposPrimarios(): Array<{ Id: number; Nombre: string; }> {
        return this.tiposDote.filter((tipo) => tipo.Id > 0);
    }

    /** Crea la dote o, en «Modificar», la guarda entera (`PUT /dotes/<id>`, el mismo cuerpo que el alta). */
    async guardarDote(): Promise<void> {
        if (!this.puedeCrear) {
            await avisarSinPermisos(this.mensajePermisosInsuficientes);
            return;
        }

        this.errores.limpiar();
        this.form.markAllAsTouched();
        const errorDominio = this.validarReglasDominio();
        if (this.form.invalid || errorDominio.length > 0) {
            this.errores.global = errorDominio.length > 0 ? errorDominio : this.mensajeErrorFormulario || 'Revisa los campos obligatorios.';
            this.errores.irAlPrimerError();
            return;
        }

        const payload = this.buildPayload();
        const editando = this.editando;
        this.guardando = true;
        try {
            if (editando) {
                const respuesta = await this.doteSvc.actualizarDote(this.edicion.id, payload);
                await avisarGuardado(DOTE, true, respuesta.message);
                this.hidratarDesdeDote(respuesta.dote);
                this.doteActualizada.emit(respuesta.dote);
                this.cerrar.emit();
            } else {
                const respuesta = await this.doteSvc.crearDote(payload);
                await avisarGuardado(DOTE, false, respuesta.message);
                this.doteCreada.emit({ idDote: respuesta.idDote, nombre: payload.dote.nombre });
                this.resetFormulario();
            }
        } catch (error: unknown) {
            this.errores.mostrar(error, editando ? 'No se ha podido actualizar la dote.' : 'No se ha podido crear la dote.');
        } finally {
            this.guardando = false;
        }
    }

    /** El tope de veces solo vale en una dote repetible; sin tope ni uno que quitar, el cuerpo no lleva la clave. */
    private repetibleMaximoPayload(valor: unknown): { repetible_maximo?: number | null } {
        const tope = this.repeticionSeleccionada && toInt(valor, 0) >= 2 ? toInt(valor, 0) : null;
        if (tope !== null)
            return { repetible_maximo: tope };
        return this.teniaRepetibleMaximo ? { repetible_maximo: null } : {};
    }

    private buildPayload(): DoteCreateRequest {
        const raw = this.form.getRawValue();
        const extrasDisponibles = this.construirExtrasDisponiblesPayload();
        const gradosEspecial = this.construirGradosEspecialPayload();

        return {
            dote: {
                nombre: `${raw.nombre ?? ''}`.trim(),
                beneficio: `${raw.beneficio ?? ''}`.trim(),
                descripcion: `${raw.descripcion ?? ''}`.trim(),
                normal: `${raw.normal ?? ''}`.trim(),
                especial: `${raw.especial ?? ''}`.trim(),
                id_manual: toInt(raw.id_manual, 0),
                pagina: toInt(raw.pagina, 0),
                id_tipo: toInt(raw.id_tipo, 0),
                id_tipo2: toInt(raw.id_tipo2, 0),
                oficial: !!raw.oficial,
                repetible: !!raw.repetible,
                repetible_distinto_extra: !!raw.repetible_distinto_extra,
                repetible_comb: !!raw.repetible_comb,
                // Con tope, o `null` para quitar el que tenía la dote cargada; sin la clave, la API no lo toca.
                ...this.repetibleMaximoPayload(raw.repetible_maximo),
                comp_arma: !!raw.comp_arma,
                extra_arma: !!raw.extra_arma,
                // Siempre (sin la clave, la edición conservaría la que tenía); sin extra de arma, apagada.
                extra_arma_a_distancia: raw.extra_arma === true && !!raw.extra_arma_a_distancia,
                extra_armadura_armaduras: !!raw.extra_armadura_armaduras,
                extra_armadura_escudos: !!raw.extra_armadura_escudos,
                extra_escuela: !!raw.extra_escuela,
                extra_habilidad: !!raw.extra_habilidad,
                // Los extras de las dotes de monstruo, solo activos (sin ellos, la API los toma por desactivados).
                ...(raw.extra_arma_natural ? { extra_arma_natural: true } : {}),
                ...(raw.extra_ataque_especial ? { extra_ataque_especial: true } : {}),
                ...(raw.extra_sortilega ? { extra_sortilega: true } : {}),
                // Tanda 8m: siempre, como las elecciones (sin la clave, la edición conserva lo que había).
                ...this.claseLanzadoraPayload(raw),
                // Tanda 8h: siempre, para que cambiar de familia apague la anterior (sin la clave, la API la conserva).
                ...this.eleccionesPayload(raw),
            },
            modificadores: this.construirModificadoresPayload(),
            habilidades_otorgadas: this.construirHabilidadesOtorgadasPayload(),
            extras_disponibles: extrasDisponibles,
            // Siempre (sin la clave, la edición conservaría los que tenía); sin extra de arma, ninguno.
            tipos_arma_del_extra: raw.extra_arma === true
                ? [...new Set((raw.tipos_arma_del_extra ?? []).map((id: unknown) => toInt(id)).filter((id: number) => id > 0))]
                : [],
            prerrequisitos: this.construirPrerrequisitosPayload(),
            ...(gradosEspecial ? { grados_especial: gradosEspecial } : {}),
        };
    }

    /**
     * Una de sus clases lanzadoras (`extra_clase_lanzadora`) y lo que da en ella: un espacio de conjuro más y los conjuros
     * conocidos de más. Sin la familia, los dos a cero: la API los rechaza sin ella.
     */
    private claseLanzadoraPayload(raw: ReturnType<NuevaDoteComponent['form']['getRawValue']>): Record<string, boolean | number> {
        const clase = raw.extra_clase_lanzadora === true;
        return {
            extra_clase_lanzadora: clase,
            espacio_conjuro_adicional: clase && raw.espacio_conjuro_adicional === true,
            conjuros_conocidos_adicionales: clase ? toInt(raw.conjuros_conocidos_adicionales, 0) : 0,
        };
    }

    /**
     * Lo que se elige al tomarla (las banderas de `ELECCIONES`), la resistencia de
     * la energía (0 sin ella) y, con el conjuro, sus restricciones (`null`: sin restricción; sin el conjuro no van y la API
     * las quita).
     */
    private eleccionesPayload(raw: ReturnType<NuevaDoteComponent['form']['getRawValue']>): Record<string, boolean | number | string | null> {
        const conjuro = raw.extra_conjuro === true;
        const sortilega = conjuro && raw.extra_sortilega === true;
        const energia = raw.extra_energia === true;
        return {
            extra_conjuro: conjuro,
            extra_dominio: raw.extra_dominio === true,
            extra_material: raw.extra_material === true,
            extra_energia: energia,
            extra_dragon: raw.extra_dragon === true,
            resistencia_energia: energia ? toInt(raw.resistencia_energia, 0) : 0,
            ...(conjuro ? {
                extra_conjuro_tipo: sortilega ? null : raw.extra_conjuro_tipo || null,
                extra_conjuro_nivel_maximo: sortilega ? null : toIntOrNull(raw.extra_conjuro_nivel_maximo),
                extra_conjuro_coste_material_maximo: toNumberOrNull(raw.extra_conjuro_coste_material_maximo),
                extra_conjuro_sin_coste_px: raw.extra_conjuro_sin_coste_px === true,
                extra_conjuro_conocido: raw.extra_conjuro_conocido === true,
                // Solo con una lista: sin ella no hay de dónde elegir.
                extra_conjuro_sin_lanzarlo: raw.extra_conjuro_sin_lanzarlo === true && raw.extra_conjuro_conocido !== true
                    && this.cantidadConjurosElegibles > 0,
            } : {}),
        };
    }

    /**
     * Antes de rellenar «Modificar», los catálogos que hacen falta para enseñar la dote y volver a mandarla igual: las
     * armaduras si admite armaduras o escudos (el cuerpo solo lleva las que cuadran con su subtipo) y los de los tipos de
     * sus prerrequisitos (los nombres de las filas).
     */
    private async prepararCatalogosDeDote(dote: Dote): Promise<void> {
        const tipos = Object.keys(dote?.Prerrequisitos ?? {})
            .filter((tipo) => (dote.Prerrequisitos[tipo] ?? []).length > 0)
            .filter((tipo): tipo is PrerequisiteType => this.prerrequisitoOpciones.some((opcion) => opcion.key === tipo));
        const cargas: Promise<void>[] = [this.precargarCatalogosPrerrequisitos(tipos)];
        if (doteSoportaArmaduras(dote) || doteSoportaEscudos(dote))
            cargas.push(this.asegurarCatalogo('armaduras'));
        if ((dote?.Grados_especial ?? []).length > 0)
            cargas.push(this.asegurarCatalogo('especiales'));
        // Los nombres de sus listas de materiales, energías y conjuros (tanda 8h).
        const soportados = dote?.Extras_soportados;
        if (toInt(soportados?.Extra_material) > 0)
            cargas.push(this.asegurarMateriales());
        if (toInt(soportados?.Extra_energia) > 0)
            cargas.push(this.asegurarEnergias());
        if (toInt(soportados?.Extra_dragon) > 0)
            cargas.push(this.asegurarCatalogo('dotes'));
        if ((dote?.Conjuro_elegido?.Conjuros ?? []).length > 0)
            cargas.push(this.asegurarCatalogo('conjuros'));
        await Promise.all(cargas.map((carga) => carga.catch(() => undefined)));
    }

    /** Rellena el formulario con la dote de la API (su `GET` o la respuesta de guardar). */
    private hidratarDesdeDote(dote: Dote): void {
        const tipos = dote?.Tipos ?? [];
        const extras = dote?.Extras_soportados;
        // `Repetible_maximo` ya llega normalizado (`normalizeDoteApi`: 2 o más, o `null`).
        this.teniaRepetibleMaximo = (dote?.Repetible_maximo ?? null) !== null;
        this.form.reset({
            nombre: dote?.Nombre ?? '',
            beneficio: textoOSinEspecificar(dote?.Beneficio),
            descripcion: textoOSinEspecificar(dote?.Descripcion),
            normal: textoOSinEspecificar(dote?.Normal),
            especial: textoOSinEspecificar(dote?.Especial),
            id_manual: toInt(dote?.Manual?.Id, 0),
            pagina: toInt(dote?.Manual?.Pagina, 0),
            id_tipo: toInt(tipos[0]?.Id, 0),
            id_tipo2: toInt(tipos[1]?.Id, 0),
            oficial: dote?.Oficial === true,
            comp_arma: toInt(dote?.Comp_arma) > 0,
            repetible: toInt(dote?.Repetible) > 0,
            repetible_distinto_extra: toInt(dote?.Repetible_distinto_extra) > 0,
            repetible_comb: toInt(dote?.Repetible_comb) > 0,
            repetible_maximo: dote?.Repetible_maximo ?? null,
            extra_arma: toInt(extras?.Extra_arma) > 0,
            tipos_arma_del_extra: (dote?.Tipos_arma_del_extra ?? []).map((tipo) => toInt(tipo?.Id)).filter((id) => id > 0),
            extra_arma_a_distancia: dote?.Extra_arma_a_distancia === true,
            extra_armadura_armaduras: toInt(extras?.Extra_armadura_armaduras) > 0,
            extra_armadura_escudos: toInt(extras?.Extra_armadura_escudos) > 0,
            extra_escuela: toInt(extras?.Extra_escuela) > 0,
            extra_habilidad: toInt(extras?.Extra_habilidad) > 0,
            extra_arma_natural: toInt(extras?.Extra_arma_natural) > 0,
            extra_ataque_especial: toInt(extras?.Extra_ataque_especial) > 0,
            extra_sortilega: toInt(extras?.Extra_sortilega) > 0,
            extra_clase_lanzadora: toInt(extras?.Extra_clase_lanzadora) > 0,
            espacio_conjuro_adicional: dote?.Espacio_conjuro_adicional === true,
            conjuros_conocidos_adicionales: toInt(dote?.Conjuros_conocidos_adicionales, 0),
            extra_conjuro: toInt(extras?.Extra_conjuro) > 0,
            extra_dominio: toInt(extras?.Extra_dominio) > 0,
            extra_material: toInt(extras?.Extra_material) > 0,
            extra_energia: toInt(extras?.Extra_energia) > 0,
            extra_dragon: toInt(extras?.Extra_dragon) > 0,
            resistencia_energia: toInt(dote?.Resistencia_energia) > 0 ? toInt(dote?.Resistencia_energia) : null,
            extra_conjuro_tipo: dote?.Conjuro_elegido?.Tipo ?? '',
            extra_conjuro_nivel_maximo: dote?.Conjuro_elegido?.Nivel_maximo ?? null,
            extra_conjuro_coste_material_maximo: dote?.Conjuro_elegido?.Coste_material_maximo ?? null,
            extra_conjuro_sin_coste_px: dote?.Conjuro_elegido?.Sin_coste_px === true,
            extra_conjuro_conocido: dote?.Conjuro_elegido?.Conocido === true,
            extra_conjuro_sin_lanzarlo: dote?.Conjuro_elegido?.Sin_lanzarlo === true,
            reduccion_dano: `${dote?.Modificadores?.Reduccion_dano ?? ''}`.trim(),
            rd_se_apila: dote?.Modificadores?.Rd_se_apila === true,
            pierde_armadura: toInt(dote?.Modificadores?.Pierde_armadura),
            puntos_poder: toInt(dote?.Modificadores?.Puntos_poder),
            puntos_poder_crece: toInt(dote?.Modificadores?.Puntos_poder_crece),
            puntos_poder_por_dote: toInt(dote?.Modificadores?.Puntos_poder_por_dote),
            puntos_poder_id_tipo_dote: toInt(dote?.Modificadores?.Puntos_poder_id_tipo_dote),
        });
        this.modificadoresEditor = modificadoresDeDote(dote);
        this.teniaReduccionDano = `${dote?.Modificadores?.Reduccion_dano ?? ''}`.trim().length > 0;
        this.teniaPierdeArmadura = toInt(dote?.Modificadores?.Pierde_armadura) > 0;
        this.teniaPgPorDg = toInt(dote?.Modificadores?.['Pg_por_dg_divisor']) > 0;
        this.teniaPuntosPoder = toInt(dote?.Modificadores?.Puntos_poder) > 0 || toInt(dote?.Modificadores?.Puntos_poder_por_dote) > 0;
        this.gradosEspecialEditor = gradosEspecialDeDote(dote);
        this.teniaGradosEspecial = this.gradosEspecialEditor.length > 0;
        if (this.modificadoresEditor.length < 1)
            this.agregarModificador();
        this.habilidadesOtorgadasEditor = habilidadesOtorgadasDeDote(dote);
        if (this.habilidadesOtorgadasEditor.length < 1)
            this.agregarHabilidadOtorgada();
        this.extrasSeleccionados = idsDeExtrasDisponiblesPorClave(dote);
        const tiposEditables = new Set(this.prerrequisitoOpciones.map((opcion) => opcion.key));
        const { filas, conservados } = prerrequisitosDeDote(dote, tiposEditables, () => `pre_dote_${++this.uidFila}`);
        this.prerrequisitosEditor = filas;
        this.prerrequisitosSeleccionados = tiposConFilas(this.prerrequisitoOpciones.map((opcion) => opcion.key), filas);
        this.prerrequisitosConservados = conservados;
        this.errores.limpiar();
        this.edicion.tomarPuntoDePartida();
    }

    /** Lo que se compara para saber si hay cambios: el formulario y sus listas (sin los nombres de los catálogos). */
    private foto(): string {
        return JSON.stringify({
            form: this.form.getRawValue(),
            modificadores: this.construirModificadoresPayload(),
            grados: this.construirGradosEspecialPayload(),
            habilidades: this.habilidadesOtorgadasEditor,
            extras: this.construirExtrasDisponiblesPayload(),
            prerrequisitos: this.prerrequisitosEditor,
            conservados: this.prerrequisitosConservados.map(({ fila, item }) => fila ?? item),
        });
    }

    private firmaCampo(campo: string): string {
        const control = (this.form.controls as Record<string, AbstractControl>)[campo];
        if (control)
            return JSON.stringify(control.value);
        if (campo === 'modificadores')
            return JSON.stringify(this.modificadoresEditor);
        if (campo === 'habilidades_otorgadas')
            return JSON.stringify(this.habilidadesOtorgadasEditor);
        if (campo === 'extras_disponibles')
            return JSON.stringify(this.extrasSeleccionados);
        return JSON.stringify([this.prerrequisitosEditor, this.prerrequisitosConservados]);
    }

    private resetFormulario(): void {
        this.form.reset({
            nombre: '',
            beneficio: '',
            descripcion: '',
            normal: TEXTO_SIN_ESPECIFICAR,
            especial: TEXTO_SIN_ESPECIFICAR,
            id_manual: 0,
            pagina: 1,
            id_tipo: 1,
            id_tipo2: 0,
            oficial: true,
            comp_arma: false,
            repetible: false,
            repetible_distinto_extra: false,
            repetible_comb: false,
            repetible_maximo: null,
            extra_arma: false,
            tipos_arma_del_extra: [],
            extra_arma_a_distancia: false,
            extra_armadura_armaduras: false,
            extra_armadura_escudos: false,
            extra_escuela: false,
            extra_habilidad: false,
            extra_arma_natural: false,
            extra_ataque_especial: false,
            extra_sortilega: false,
            extra_clase_lanzadora: false,
            espacio_conjuro_adicional: false,
            conjuros_conocidos_adicionales: 0,
            extra_conjuro: false,
            extra_dominio: false,
            extra_material: false,
            extra_energia: false,
            extra_dragon: false,
            resistencia_energia: null,
            extra_conjuro_tipo: '',
            extra_conjuro_nivel_maximo: null,
            extra_conjuro_coste_material_maximo: null,
            extra_conjuro_sin_coste_px: false,
            extra_conjuro_conocido: false,
            extra_conjuro_sin_lanzarlo: false,
            reduccion_dano: '',
            rd_se_apila: false,
            pierde_armadura: 0,
            puntos_poder: 0,
            puntos_poder_crece: 0,
            puntos_poder_por_dote: 0,
            puntos_poder_id_tipo_dote: 0,
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.modificadoresEditor = [];
        this.teniaReduccionDano = false;
        this.teniaPierdeArmadura = false;
        this.teniaPgPorDg = false;
        this.teniaPuntosPoder = false;
        this.teniaRepetibleMaximo = false;
        this.gradosEspecialEditor = [];
        this.teniaGradosEspecial = false;
        this.agregarModificador();
        this.habilidadesOtorgadasEditor = [];
        this.agregarHabilidadOtorgada();
        this.prerrequisitosEditor = [];
        this.prerrequisitosSeleccionados = [];
        this.prerrequisitosConservados = [];
        this.errores.limpiar();
        this.edicion.olvidar();
        this.extrasSeleccionados = extrasDisponiblesVacios();
        this.selectorExtrasVisible = false;
        this.selectorExtrasFiltro = '';
        this.selectorExtrasTempIds = [];
        this.selectorPrerrequisitosVisible = false;
        this.selectorPrerrequisitosFiltro = '';
        this.selectorPrerrequisitosTempKeys = [];
        this.sincronizarManualSeleccionado();
        this.actualizarBloqueoScrollModal();
    }

    private recalcularPermisos(): void {
        this.puedeCrear = puedeGestionarCatalogo(this.userSvc, 'dotes');
    }

    private actualizarTiposDoteDesdeCatalogo(dotes: Dote[]): void {
        const tipos = tiposDeDoteDelCatalogo(dotes);

        // El tipo 0 («Cualquiera», que en una dote quería decir «sin segundo tipo») ya no sale en sus `Tipos`.
        this.tiposDote = conOpcionSinValor(tipos, { Id: 0, Nombre: 'Sin tipo secundario' });
        this.tiposDoteCatalogoPrerrequisito = tipos
            .filter((item) => item.Id > 0)
            .map((item) => ({ id: item.Id, nombre: item.Nombre }));

        // En «Modificar» mandan los tipos de la dote cargada.
        if (this.editando)
            return;
        const idTipoActual = toInt(this.form.controls.id_tipo.value, -1);
        if (!this.tiposPrimarios.some((tipo) => tipo.Id === idTipoActual) && this.tiposPrimarios.length > 0)
            this.form.controls.id_tipo.setValue(this.tiposPrimarios[0].Id);

        const idTipo2Actual = toInt(this.form.controls.id_tipo2.value, -1);
        if (!this.tiposDote.some((tipo) => tipo.Id === idTipo2Actual))
            this.form.controls.id_tipo2.setValue(0);
    }

    private sincronizarManualSeleccionado(): void {
        // En «Modificar» manda el manual de la dote cargada.
        if (this.manuales.length < 1 || this.editando)
            return;

        const idActual = toInt(this.form.controls.id_manual.value, -1);
        if (!this.manuales.some((manual) => toInt(manual?.Id, -1) === idActual))
            this.form.controls.id_manual.setValue(this.getManualPorDefectoId());
    }

    private getManualPorDefectoId(): number {
        const manualPreferido = this.manuales.find((manual) =>
            normalizarTexto(`${manual?.Nombre ?? ''}`) === normalizarTexto(NuevaDoteComponent.preferredManualName)
        );
        if (manualPreferido)
            return toInt(manualPreferido.Id, 0);
        return toInt(this.manuales[0]?.Id, 0);
    }

    private validarReglasDominio(): string {
        const nombre = `${this.form.controls.nombre.value ?? ''}`.trim();
        if (this.edicion.nombreOcupado(this.dotesExistentes, nombre))
            return 'Ya existe una dote con ese nombre (comparación normalizada).';

        const extras = this.construirExtrasDisponiblesPayload();
        const flagArmas = this.form.controls.extra_arma.value === true;
        const flagArmaduras = this.subtipoArmaduraActivo || this.subtipoEscudoActivo;
        const flagEscuelas = this.form.controls.extra_escuela.value === true;
        const flagHabilidades = this.form.controls.extra_habilidad.value === true;
        const compArma = this.form.controls.comp_arma.value === true;

        if (compArma && !this.permiteSeleccionarCompetencia)
            return 'Requiere competencia solo aplica cuando el tipo de extra es arma o armadura.';

        if (!flagArmas && extras.armas.length > 0)
            return 'extras_disponibles.armas tiene datos pero extra_arma está desactivado.';
        if (!flagArmaduras && extras.armaduras.length > 0)
            return 'extras_disponibles.armaduras tiene datos pero extra_armadura está desactivado.';
        if (flagArmaduras && extras.armaduras.some((id) => !this.armaduraSeleccionablePorSubtipo(id)))
            return 'Hay armaduras o escudos seleccionados que no coinciden con los subtipos activos.';
        if (!flagEscuelas && extras.escuelas.length > 0)
            return 'extras_disponibles.escuelas tiene datos pero extra_escuela está desactivado.';
        if (!flagHabilidades && extras.habilidades.length > 0)
            return 'extras_disponibles.habilidades tiene datos pero extra_habilidad está desactivado.';
        if (toInt(this.form.controls.puntos_poder_id_tipo_dote.value, 0) > 0 && toInt(this.form.controls.puntos_poder_por_dote.value, 0) < 1)
            return 'Faltan los puntos de poder que da por cada dote de ese tipo.';
        if (this.requiereSelectorExtras && this.cantidadExtrasSeleccionadosActual < 1)
            return 'La dote usa extras, pero no has seleccionado ningún elemento disponible.';
        if (this.hayPrerrequisitosMarcados && this.prerrequisitosPendientes)
            return 'Hay prerrequisitos marcados sin configurar. Revisa la sección de prerrequisitos.';

        return '';
    }

    /** Un catálogo `{ Id, Nombre }` como opciones de los selectores: solo los que tienen id y nombre, por nombre. */
    private aItemsSelector(items: ReadonlyArray<{ Id?: unknown; Nombre?: unknown; }> | null | undefined): ExtraSelectorItem[] {
        return (Array.isArray(items) ? items : [])
            .map((item) => ({ id: toInt(item?.Id, 0), nombre: `${item?.Nombre ?? ''}`.trim() }))
            .filter((item) => item.id > 0 && item.nombre.length > 0)
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    private actualizarCatalogoDotesPrerrequisito(dotes: Dote[]): void {
        this.dotesCatalogoPrerrequisito = this.aItemsSelector(dotes);
        const dragones = dotes.flatMap((dote) => dote?.Extras_disponibles?.Dragones ?? []);
        this.dragonesCatalogo = this.aItemsSelector(sinRepetidos(dragones, (dragon) => `${dragon.Id}`));
        this.gruposExcluyentesCatalogo = gruposExcluyentesDelCatalogo(dotes);
    }

    /**
     * Los prerrequisitos de habilidad y los extras de habilidad de la dote son del catálogo (`dote_prerrequisito_habilidad`
     * y `dotes_extra_habilidades` apuntan a `habilidades`); las otorgadas, de los dos catálogos, cada una con su clave.
     */
    private actualizarCatalogosDeHabilidades(): void {
        this.habilidadesCatalogoPrerrequisito = this.aItemsSelector(this.habilidadesCatalogo
            .map((habilidad) => ({ Id: habilidad?.Id_habilidad, Nombre: habilidad?.Nombre })));
        const opcion = (habilidad: HabilidadBasicaDetalle, custom: boolean): OpcionHabilidadOtorgada =>
            ({ clave: claveDeHabilidad(habilidad.Id_habilidad, custom), custom, habilidad });
        this.opcionesHabilidadesOtorgadas = [
            ...this.habilidadesCatalogo.map((habilidad) => opcion(habilidad, false)),
            ...this.habilidadesCustomCatalogo.map((habilidad) => opcion(habilidad, true)),
        ].sort((a, b) => porNombre(a.habilidad, b.habilidad));
    }

    private upsertHabilidadCustom(habilidad: HabilidadBasicaDetalle): void {
        if (!habilidad || toInt(habilidad.Id_habilidad, 0) <= 0)
            return;
        const others = this.habilidadesCustomCatalogo.filter((item) => toInt(item.Id_habilidad, 0) !== toInt(habilidad.Id_habilidad, 0));
        this.habilidadesCustomCatalogo = [...others, habilidad]
            .sort(porNombre);
        this.actualizarCatalogosDeHabilidades();
    }

    private actualizarCatalogoEspecialesPrerrequisito(especiales: EspecialClaseDetalle[]): void {
        this.especialesDetalleCatalogo = Array.isArray(especiales) ? [...especiales] : [];
        this.especialesCatalogo = this.aItemsSelector(this.especialesDetalleCatalogo);
    }

    private actualizarCatalogoExtrasPrerrequisito(extras: Array<{ Id: number; Nombre: string; }>): void {
        this.extrasCatalogo = this.aItemsSelector(extras);
    }

    private actualizarOpcionesExtraDote(dotes: Dote[]): void {
        const mapa = new Map<number, ExtraSelectorItem[]>();

        (Array.isArray(dotes) ? dotes : []).forEach((dote) => {
            const idDote = toInt(dote?.Id, 0);
            if (idDote < 1)
                return;

            mapa.set(idDote, this.resolverOpcionesExtraDote(dote));
        });

        this.opcionesExtraDotePorId = mapa;
    }

    private async asegurarCatalogoExtraTipo(tipo: ExtraFamilyKey): Promise<void> {
        return this.familiasDelFormulario[tipo].asegurar?.();
    }

    /** Los materiales especiales (`GET /materiales`), una vez. */
    private asegurarMateriales(): Promise<void> {
        this.materialesCargados ??= firstValueFrom(this.equipoSvc.getMateriales())
            .then((materiales) => { this.materialesCatalogo = this.aItemsSelector(materiales); })
            .catch((error) => { this.materialesCargados = null; throw error; });
        return this.materialesCargados;
    }

    /** Los tipos de arma de `GET /equipo/catalogos`, una vez (tanda 8u). */
    private asegurarTiposDeArma(): Promise<void> {
        this.tiposDeArmaCargados ??= firstValueFrom(this.equipoSvc.getCatalogos())
            .then((catalogos) => {
                this.tiposDeArmaCatalogo = idNombres(catalogos?.Tipos_arma).filter((tipo) => tipo.Nombre.length > 0);
            })
            .catch((error) => { this.tiposDeArmaCargados = null; throw error; });
        return this.tiposDeArmaCargados;
    }

    /**
     * Las energías: los tipos de daño de `GET /equipo/catalogos` (`tipos_daños`, la tabla de la familia) que son energías
     * (`Energia`; Q5 de las correcciones del máster a la 8h), una vez.
     */
    private asegurarEnergias(): Promise<void> {
        this.energiasCargadas ??= firstValueFrom(this.equipoSvc.getCatalogos())
            .then((catalogos) => { this.energiasCatalogo = this.aItemsSelector(energiasDeLosTiposDeDano(catalogos?.Tipos_dano)); })
            .catch((error) => { this.energiasCargadas = null; throw error; });
        return this.energiasCargadas;
    }

    private async asegurarCatalogosPrerrequisitos(tipos: PrerequisiteType[]): Promise<void> {
        const claves = getPrerequisiteCatalogsForTypes(tipos);
        await Promise.all(claves.map((clave) => this.asegurarCatalogo(clave)));
    }

    private async precargarCatalogosPrerrequisitos(tipos: PrerequisiteType[]): Promise<void> {
        try {
            await this.asegurarCatalogosPrerrequisitos(tipos);
        } catch {
            // Best-effort: si falla la precarga, se reintenta al confirmar.
        }
    }

    private async asegurarCatalogo(clave: PrerequisiteCatalogKey): Promise<void> {
        if (this.catalogosCargados.has(clave))
            return;

        const pendiente = this.catalogosPendientes.get(clave);
        if (pendiente)
            return pendiente;

        const carga = this.cargarCatalogo(clave)
            .then(() => {
                this.catalogosCargados.add(clave);
                this.catalogosPendientes.delete(clave);
                this.cargandoCatalogos.delete(clave);
            })
            .catch((error) => {
                this.catalogosPendientes.delete(clave);
                this.cargandoCatalogos.delete(clave);
                throw error;
            });

        this.cargandoCatalogos.add(clave);
        this.catalogosPendientes.set(clave, carga);
        return carga;
    }

    private async cargarCatalogo(clave: PrerequisiteCatalogKey): Promise<void> {
        if (clave === 'alineamientos') {
            const alineamientos = await firstValueFrom(this.alineamientoSvc.getAlineamientosBasicosCatalogo());
            this.alineamientosCatalogo = this.aItemsSelector(alineamientos);
            return;
        }

        if (clave === 'aptitudes_especiales') {
            const aptitudes = await firstValueFrom(this.aptitudEspecialSvc.getAptitudesEspeciales());
            this.aptitudesEspecialesCatalogo = aptitudes
                .map((item) => ({ id: item.Id, nombre: item.Nombre }))
                .filter((item) => item.id > 0 && item.nombre.length > 0)
                .sort((a, b) => compararTexto(a.nombre, b.nombre));
            return;
        }

        if (clave === 'armaduras') {
            const armaduras = await firstValueFrom(this.armaduraSvc.getArmaduras());
            this.armadurasCatalogo = (Array.isArray(armaduras) ? armaduras : [])
                .map((armadura) => ({
                    id: toInt(armadura?.Id, 0),
                    nombre: `${armadura?.Nombre ?? ''}`.trim(),
                    esEscudo: !!armadura?.Es_escudo,
                }))
                .filter((armadura) => armadura.id > 0 && armadura.nombre.length > 0)
                .sort((a, b) => compararTexto(a.nombre, b.nombre));
            this.actualizarOpcionesExtraDote(this.dotesExistentes);
            return;
        }

        if (clave === 'armas') {
            const armas = await firstValueFrom(this.armaSvc.getArmas());
            this.armasCatalogo = this.aItemsSelector(armas);
            this.armasConTipo = (armas ?? []).map((arma) => extraConTipoArma(arma));
            this.actualizarOpcionesExtraDote(this.dotesExistentes);
            return;
        }

        if (clave === 'clases') {
            const clases = await firstValueFrom(this.claseSvc.getClases());
            this.clasesCatalogo = this.aItemsSelector(clases);
            return;
        }

        if (clave === 'conjuros') {
            const conjuros = await firstValueFrom(this.conjuroSvc.getConjuros());
            this.conjurosCatalogo = this.aItemsSelector(conjuros);
            return;
        }

        if (clave === 'dotes') {
            const dotes = await firstValueFrom(this.doteSvc.getDotes());
            this.dotesExistentes = Array.isArray(dotes) ? dotes : [];
            this.actualizarCatalogoDotesPrerrequisito(this.dotesExistentes);
            this.actualizarOpcionesExtraDote(this.dotesExistentes);
            this.actualizarTiposDoteDesdeCatalogo(this.dotesExistentes);
            return;
        }

        if (clave === 'dominios') {
            const dominios = await firstValueFrom(this.dominioSvc.getDominios());
            this.dominiosCatalogo = this.aItemsSelector(dominios);
            return;
        }

        if (clave === 'escuelas') {
            const escuelas = await firstValueFrom(this.escuelaSvc.getEscuelas());
            this.escuelasCatalogo = this.aItemsSelector(escuelas);
            this.actualizarOpcionesExtraDote(this.dotesExistentes);
            return;
        }

        if (clave === 'especiales') {
            const especiales = await firstValueFrom(this.especialSvc.getEspeciales());
            this.actualizarCatalogoEspecialesPrerrequisito(Array.isArray(especiales) ? especiales : []);
            return;
        }

        if (clave === 'extras') {
            const extras = await firstValueFrom(this.extraSvc.getExtras());
            this.actualizarCatalogoExtrasPrerrequisito(Array.isArray(extras) ? extras : []);
            return;
        }

        if (clave === 'grupos_arma') {
            const grupos = await firstValueFrom(this.grupoArmaSvc.getGruposArmas());
            this.gruposArmasCatalogo = this.aItemsSelector(grupos);
            return;
        }

        if (clave === 'grupos_armadura') {
            const grupos = await firstValueFrom(this.grupoArmaduraSvc.getGruposArmaduras());
            this.gruposArmadurasCatalogo = this.aItemsSelector(grupos);
            return;
        }

        if (clave === 'habilidades') {
            const habilidades = await firstValueFrom(this.habilidadSvc.getHabilidades());
            this.habilidadesCatalogo = Array.isArray(habilidades) ? [...habilidades] : [];
            const custom = await firstValueFrom(this.habilidadSvc.getHabilidadesCustom());
            this.habilidadesCustomCatalogo = Array.isArray(custom) ? [...custom] : [];
            this.actualizarCatalogosDeHabilidades();
            return;
        }

        if (clave === 'idiomas') {
            const idiomas = await firstValueFrom(this.idiomaSvc.getIdiomas());
            this.idiomasCatalogo = this.aItemsSelector(idiomas);
            return;
        }

        if (clave === 'razas') {
            const razas = await firstValueFrom(this.razaSvc.getRazas());
            this.razasCatalogo = this.aItemsSelector(razas);
            return;
        }

        if (clave === 'deidades') {
            const deidades = await firstValueFrom(this.deidadSvc.getDeidades());
            this.deidadesCatalogo = this.aItemsSelector(deidades);
            return;
        }

        if (clave === 'raciales') {
            const raciales = await firstValueFrom(this.racialSvc.getRaciales());
            this.racialesCatalogo = this.aItemsSelector(raciales);
            return;
        }

        if (clave === 'plantillas') {
            const plantillas = await firstValueFrom(this.plantillaSvc.getPlantillas());
            this.plantillasCatalogo = this.aItemsSelector(plantillas);
            return;
        }

        if (clave === 'subtipos') {
            const subtipos = await firstValueFrom(this.subtipoSvc.getSubtipos());
            this.subtiposCatalogo = this.aItemsSelector(subtipos);
            return;
        }

        if (clave === 'tamanos') {
            const tamanos = await firstValueFrom(this.tamanoSvc.getTamanos());
            this.tamanosCatalogo = this.aItemsSelector(tamanos);
            return;
        }

        if (clave === 'regiones') {
            const regiones = await firstValueFrom(this.regionSvc.getRegiones());
            this.regionesCatalogo = this.aItemsSelector(regiones);
            return;
        }

        if (clave === 'tipos_criatura') {
            const tipos = await firstValueFrom(this.tipoCriaturaSvc.getTiposCriatura());
            this.tiposCriaturaCatalogo = this.aItemsSelector(tipos);
            return;
        }

        if (clave === 'tipos_dote') {
            await this.asegurarCatalogo('dotes');
        }
    }

    private async mostrarErrorCargaCatalogo(texto: string): Promise<void> {
        await Swal.fire({
            icon: 'warning',
            title: 'Error al cargar datos',
            text: texto,
            confirmButtonText: 'Entendido',
        });
    }

    private construirModificadoresPayload(): Record<string, number | string | boolean | null> {
        const out: Record<string, number> = {};
        this.modificadoresEditor.forEach((item) => {
            if (`${item.key ?? ''}`.trim().length < 1)
                return;
            const valor = toInt(item.value, 0);
            if (valor !== 0)
                out[item.key] = (out[item.key] ?? 0) + valor;
        });
        if (this.teniaPgPorDg)
            out['pg_por_dg_divisor'] ??= 0;
        // Con qué armadura deja de sumar a la velocidad: sin marca ni antes ni ahora, no se manda.
        const pierdeArmadura = toInt(this.form.controls.pierde_armadura.value, 0);
        const conArmadura: Record<string, number> = {
            ...(pierdeArmadura > 0 || this.teniaPierdeArmadura ? { Pierde_armadura: pierdeArmadura } : {}),
            ...this.construirPuntosPoderPayload(),
        };
        // La RD (vacía, ninguna) y si se apila, que pide una RD. Sin RD ni antes ni ahora, no se mandan.
        const reduccionDano = `${this.form.controls.reduccion_dano.value ?? ''}`.trim();
        if (reduccionDano.length < 1 && !this.teniaReduccionDano)
            return { ...out, ...conArmadura };
        return {
            ...out,
            ...conArmadura,
            reduccion_dano: reduccionDano.length > 0 ? reduccionDano : null,
            rd_se_apila: reduccionDano.length > 0 && this.form.controls.rd_se_apila.value === true,
        };
    }

    /** Los puntos de poder, los cuatro juntos (los de más, con los suyos; los de un tipo, con su tipo). Sin nada ni antes ni ahora, no se mandan. */
    private construirPuntosPoderPayload(): Record<string, number> {
        const { puntos_poder, puntos_poder_crece, puntos_poder_por_dote, puntos_poder_id_tipo_dote } = this.form.getRawValue();
        const puntos = toInt(puntos_poder, 0);
        const tipo = toInt(puntos_poder_id_tipo_dote, 0);
        const porDote = tipo > 0 ? toInt(puntos_poder_por_dote, 0) : 0;
        if (puntos < 1 && porDote < 1 && !this.teniaPuntosPoder)
            return {};
        return {
            Puntos_poder: puntos,
            Puntos_poder_crece: puntos > 0 ? toInt(puntos_poder_crece, 0) : 0,
            Puntos_poder_por_dote: porDote,
            Puntos_poder_id_tipo_dote: porDote > 0 ? tipo : 0,
        };
    }

    /** Las filas completas, una por especial (la última manda). Sin filas ni antes ni ahora, no se manda: la API conserva. */
    private construirGradosEspecialPayload(): DoteGradoEspecialDto[] | null {
        const porEspecial = new Map<number, DoteGradoEspecialDto>();
        this.gradosEspecialEditor
            .map((fila) => ({ id_especial: toInt(fila.id_especial, 0), cantidad: toInt(fila.cantidad, 0) }))
            .filter((fila) => fila.id_especial > 0 && fila.cantidad > 0)
            .forEach((fila) => porEspecial.set(fila.id_especial, fila));
        if (porEspecial.size < 1 && !this.teniaGradosEspecial)
            return null;
        return Array.from(porEspecial.values());
    }

    /** Sin extra (`ID_EXTRA_HABILIDAD_SIN_EXTRA`), sin `id_extra`: la API guarda el -1 «sin extra» (el 0 es el extra «Elegir»). */
    private construirHabilidadesOtorgadasPayload(): DoteHabilidadOtorgadaDto[] {
        return this.habilidadesOtorgadasEditor
            .filter((item) => toInt(item.id_habilidad, 0) > 0)
            .map((item) => {
                const habilidad: DoteHabilidadOtorgadaDto = {
                    id_habilidad: toInt(item.id_habilidad, 0),
                    rangos: toInt(item.rangos, 0),
                    custom: item.custom === true,
                };
                const idExtra = toInt(item.id_extra, ID_EXTRA_HABILIDAD_SIN_EXTRA);
                return idExtra >= 0 ? { ...habilidad, id_extra: idExtra } : habilidad;
            });
    }

    /** Las filas del editor y, tal cual, los prerrequisitos que el editor no enseña (`prerrequisitosConservados`). */
    private construirPrerrequisitosPayload(): Record<string, Array<Record<string, any>>> {
        const payload = buildPrerequisitePayload(this.prerrequisitosEditor, this.prerrequisitosCatalogContext);
        this.prerrequisitosConservados.forEach(({ clave, item, fila }) => {
            const entrada = fila ? getPrerequisiteDefinition(fila.tipo).toPayload(fila, this.prerrequisitosCatalogContext) : item;
            if (entrada)
                payload[clave] = [...(payload[clave] ?? []), entrada];
        });
        return payload;
    }

    private getNombreCatalogo(tipo: PrerequisiteType, id: number): string {
        return findCatalogName(tipo, id, this.getCatalogoPrerrequisito(tipo));
    }

    private syncFilasPrerrequisitosLocal(tipos: PrerequisiteType[]): PrerrequisitoEditorItem[] {
        const prevRows = [...this.prerrequisitosEditor];
        const selected = new Set(tipos);
        let next = prevRows.filter((row) => selected.has(row.tipo));
        tipos.forEach((tipo) => {
            if (!next.some((row) => row.tipo === tipo))
                next = [...next, getPrerequisiteDefinition(tipo).createDefaultRow()];
        });
        return next;
    }

    private construirExtrasDisponiblesPayload(): ExtrasDisponiblesDeDote {
        const extraTipo = this.extraTipoSeleccionado;
        const keyActiva = this.getExtrasPayloadKeyFromExtraTipo(extraTipo);
        const base = extrasDisponiblesVacios();

        if (!keyActiva)
            return base;

        const seleccionados = idsUnicosOrdenados(this.extrasSeleccionados[keyActiva], 0);
        base[keyActiva] = keyActiva === 'armaduras'
            ? this.filtrarIdsArmaduraPorSubtipo(seleccionados)
            : seleccionados;

        return base;
    }

    private getEtiquetaTipoExtra(tipo: ExtraFamilyKey): string {
        return this.familiasDelFormulario[tipo].etiqueta;
    }

    private getItemsSelectorExtrasPorTipo(tipo: ExtraFamilyKey | ''): ExtraSelectorItem[] {
        return tipo ? this.familiasDelFormulario[tipo].items() : [];
    }

    private getExtrasPayloadKeyFromExtraTipo(tipo: ExtraFamilyKey | ''): ListaDeExtras | '' {
        return (tipo && this.familiasDelFormulario[tipo].lista) || '';
    }

    private getIdsSeleccionadosPorTipo(tipo: ExtraFamilyKey | ''): number[] {
        const key = this.getExtrasPayloadKeyFromExtraTipo(tipo);
        if (!key)
            return [];
        return key === 'armaduras'
            ? this.filtrarIdsArmaduraPorSubtipo(this.extrasSeleccionados[key])
            : this.extrasSeleccionados[key];
    }

    private asignarIdsSeleccionadosPorTipo(tipo: ExtraFamilyKey | '', ids: number[]): void {
        const key = this.getExtrasPayloadKeyFromExtraTipo(tipo);
        if (!key)
            return;
        this.extrasSeleccionados[key] = key === 'armaduras'
            ? this.filtrarIdsArmaduraPorSubtipo(ids)
            : idsUnicosOrdenados(ids, 0);
    }

    private armaduraCoincideConSubtiposActivos(item: ArmaduraSelectorItem | null | undefined): boolean {
        if (!item)
            return false;
        if (this.subtipoArmaduraActivo && this.subtipoEscudoActivo)
            return true;
        if (this.subtipoEscudoActivo)
            return item.esEscudo === true;
        if (this.subtipoArmaduraActivo)
            return item.esEscudo !== true;
        return false;
    }

    private armaduraSeleccionablePorSubtipo(id: number): boolean {
        const objetivo = toInt(id, -1);
        if (objetivo === 0)
            return true;
        if (objetivo < 1)
            return false;
        const armadura = this.armadurasCatalogo.find((item) => item.id === objetivo);
        if (!armadura)
            return false;
        return this.armaduraCoincideConSubtiposActivos(armadura);
    }

    private filtrarIdsArmaduraPorSubtipo(ids: number[]): number[] {
        return idsUnicosOrdenados(ids, 0).filter((id) => this.armaduraSeleccionablePorSubtipo(id));
    }

    /**
     * Los extras con los que se pide una dote como prerrequisito: los que lista o, si se elige de todo su catálogo, los de
     * ese catálogo (`opcionesDeExtraDeDote`, la misma regla que la creación y el editor de clases). Sin el chakra ni la
     * fusión: este formulario no los ofrece (`doteCatalogoPermiteExtra`).
     */
    private resolverOpcionesExtraDote(dote: Dote): ExtraSelectorItem[] {
        const comoOpcion = (item: ExtraSelectorItem) => ({ Id: item.id, Nombre: item.nombre });
        const sinIncarnum = { ...dote, Extras_soportados: { ...dote?.Extras_soportados, Extra_chakra: 0, Extra_fusion: 0 } } as Dote;
        return opcionesDeExtraDeDote(sinIncarnum, {
            armas: this.armasCatalogo.map((item) => ({ ...this.armasConTipo.find((arma) => arma.Id === item.id), ...comoOpcion(item) })),
            armaduras: this.armadurasCatalogo.map((item) => ({ ...comoOpcion(item), Es_escudo: item.esEscudo })),
            escuelas: this.escuelasCatalogo.map(comoOpcion),
            habilidades: this.habilidadesCatalogoPrerrequisito.map(comoOpcion),
        }).map((opcion) => ({ id: opcion.Id, nombre: opcion.Nombre }));
    }

    private esExtraFamilyKey(value: any): value is ExtraFamilyKey {
        return typeof value === 'string' && Object.prototype.hasOwnProperty.call(this.familiasDelFormulario, value);
    }

    private esRepeticionKey(value: any): value is RepeticionKey {
        return (['repetible', 'repetible_distinto_extra', 'repetible_comb'] as RepeticionKey[]).includes(value as RepeticionKey);
    }

    private extraFamilyExclusiveValidator(): ValidatorFn {
        return (group: AbstractControl): ValidationErrors | null => {
            const activos = [
                group.get('extra_arma')?.value === true,
                group.get('extra_armadura_armaduras')?.value === true || group.get('extra_armadura_escudos')?.value === true,
                group.get('extra_escuela')?.value === true,
                group.get('extra_habilidad')?.value === true,
                // La sortílega con el conjuro es su pareja (tanda 8h): cuentan como una.
                ...EXTRAS_DE_CRIATURA.map((clave) => group.get(clave)?.value === true
                    && !(clave === 'extra_sortilega' && group.get('extra_conjuro')?.value === true)),
                ...ELECCIONES.map((clave) => group.get(clave)?.value === true),
            ].filter(Boolean).length;
            return activos > 1 ? { extra_tipo_exclusivo: true } : null;
        };
    }

    private tiposDistintosValidator(): ValidatorFn {
        return (group: AbstractControl): ValidationErrors | null => {
            const idTipo = toInt(group.get('id_tipo')?.value, -1);
            const idTipo2 = toInt(group.get('id_tipo2')?.value, -2);
            if (idTipo >= 0 && idTipo2 >= 0 && idTipo === idTipo2)
                return { tipos_iguales: true };
            return null;
        };
    }

    private exclusiveTrueValidator<T extends string>(keys: T[], errorKey: string): ValidatorFn {
        return (group: AbstractControl): ValidationErrors | null => {
            const activos = keys.filter((key) => group.get(key)?.value === true).length;
            if (activos > 1)
                return { [errorKey]: true };
            return null;
        };
    }

    private actualizarBloqueoScrollModal(): void {
        if (typeof document === 'undefined' || !document.body?.classList)
            return;

        const hayModalAbierto = this.selectorExtrasVisible || this.selectorPrerrequisitosVisible;
        document.body.classList.toggle(NuevaDoteComponent.bodyModalClass, hayModalAbierto);
    }
}
