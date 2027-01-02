import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, forwardRef } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import {
    EspecialClaseDetalle,
    EspecialClaseMutationHabilidad,
    EspecialClaseMutationRequest,
} from 'src/app/interfaces/especial';
import { EquipoObjetivoModificador, EquipoRef } from 'src/app/interfaces/equipo';
import { ExtraDetalle } from 'src/app/interfaces/extra';
import { HabilidadBasicaDetalle } from 'src/app/interfaces/habilidad';
import { SubtipoResumen } from 'src/app/interfaces/subtipo';
import { EspecialService } from 'src/app/services/especial.service';
import { ClaseService } from 'src/app/services/clase.service';
import { DoteService } from 'src/app/services/dote.service';
import { Dote } from 'src/app/interfaces/dote';
import { extrasDisponiblesDeDote } from 'src/app/services/utils/dote-mapper';
import { energiasDeLosTiposDeDano } from 'src/app/services/utils/equipo-mapper';
import { tiposDeLaFila } from 'src/app/services/utils/relaciones-equipo-formulario';
import { EquipoService } from 'src/app/services/equipo.service';
import { ExtraService } from 'src/app/services/extra.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { ManualService } from 'src/app/services/manual.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { UserService } from 'src/app/services/user.service';
import { clasesPorAptitud } from 'src/app/services/utils/aptitudes-clase';
import { normalizarTexto, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { porNombre } from 'src/app/services/utils/orden-texto';
import { RazaCatalogosService } from 'src/app/services/raza-catalogos.service';
import { CatalogoBuscadorComponent, OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { PrerequisiteCatalogContext, PrerequisiteCatalogItem, PrerequisiteRowModel, PrerequisiteType } from '../prerrequisito-editor/prerrequisito-editor.models';
import { getPrerequisiteTypeOptions } from '../prerrequisito-editor/prerrequisito-editor.registry';
import { filaNuevaDePrerrequisito, filasDesdePrerrequisitos, prerrequisitosDesdeFilas, tiposConFilas } from 'src/app/services/utils/plantilla-formulario';
import { puedeGestionarCatalogo } from 'src/app/services/utils/permisos-catalogo';
import { avisarGuardado, avisarSinPermisos } from '../insercion-marco/avisos-insercion';
import { CamposDeFormulario, ErroresDeFormulario } from '../insercion-marco/errores-de-formulario';
import { ESPECIAL } from 'src/app/services/utils/nombres-de-catalogo';
import { EdicionDeCatalogo } from '../insercion-marco/edicion-de-catalogo';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { alternarControl, elegirEnControl, quitarFila, vaciarControl } from '../insercion-marco/filas-repetibles';
import { FilaArmaNatural, cuerpoDeArmasNaturales, filasDeArmasNaturales, problemaDeArmasNaturales } from 'src/app/services/utils/armas-naturales';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ArmasNaturalesEditorComponent } from '../armas-naturales-editor/armas-naturales-editor.component';
import { InsercionMarcoComponent } from '../insercion-marco/insercion-marco.component';
import { PrerrequisitoEditorHostComponent } from '../prerrequisito-editor/prerrequisito-editor-host.component';
import { FilaDeLista, ListaDeCatalogoComponent, anadirALista, filaDeOpcion } from '../lista-de-catalogo/lista-de-catalogo.component';
import { CompetenciasEditorComponent, CompetenciasElegidas, competenciasElegidasDe, competenciasVacias, opcionesDeCompetencias } from '../competencias-editor/competencias-editor.component';

/** Los prerrequisitos que admite un especial: con qué actitud se puede elegir (la senda de una clase, por su alineamiento). */
const TIPOS_PRERREQUISITO_ESPECIAL: readonly PrerequisiteType[] = ['actitud_requerido', 'actitud_prohibido'];

/**
 * Los campos del especial a los que apunta un error (el `field` de la API, sin la raíz `especial`, o lo que la web
 * comprueba antes de mandar), con su paso (propuesta 1 de la revisión de duplicados de la tanda 8o; tanda 8q).
 */
const CAMPOS_ESPECIAL: CamposDeFormulario = {
    nombre: { etiqueta: 'Nombre', paso: 0 },
    descripcion: { etiqueta: 'Descripción', paso: 0 },
    manual: { etiqueta: 'Manual', paso: 0 },
    armas_naturales: { etiqueta: 'Armas naturales', paso: 1 },
    // Tanda 8y (formulario desde la 8z): la energía de cada extra, la dote que la ata y los extras compartidos.
    extras: { etiqueta: 'Extras disponibles', paso: 2 },
    energia_de_la_dote: { etiqueta: 'Energías elegidas con la dote', paso: 2 },
    extras_compartidos_con: { etiqueta: 'No repite los extras de', paso: 2 },
    // Tanda 9 (lo nuevo de la 8z): el subtipo del extra de otra aptitud, los extras de otras, el tope y el bonificador.
    subtipo_del_extra_de: { etiqueta: 'Da el subtipo del extra de', paso: 2 },
    extras_de: { etiqueta: 'Elige entre los extras de', paso: 2 },
    repite_mismo_extra_cada_niveles: { etiqueta: 'El mismo extra, una vez más cada', paso: 2 },
    bonificador_por_extra: { etiqueta: 'Bonificador por extra', paso: 2 },
    dotes_lista: { etiqueta: 'Dotes de su lista', paso: 0 },
    niveles_como_clase: { etiqueta: 'Sus niveles cuentan para', paso: 2 },
};

/** Una marca de lo que da el especial en la creación del personaje: su control, que es la clave del cuerpo. */
interface MarcaOtorga {
    clave: 'otorga_dote' | 'otorga_familiar' | 'otorga_companero' | 'otorga_montura' | 'otorga_enemigo_predilecto';
    etiqueta: string;
    ayuda: string;
}

/** Lo que la creación de personajes hace con cada marca (dotes pendientes, hueco de familiar, hueco de compañero, elección
 * de enemigo predilecto). */
export const MARCAS_OTORGA_ESPECIAL: readonly MarcaOtorga[] = [
    {
        clave: 'otorga_dote',
        etiqueta: 'Da una dote adicional',
        ayuda: 'Al tenerlo, el personaje elige una dote más; el tipo de dote es el extra del nivel de la clase.',
    },
    {
        clave: 'otorga_familiar',
        etiqueta: 'Da un familiar',
        ayuda: 'Al tenerlo, la creación le deja elegir un familiar.',
    },
    {
        clave: 'otorga_companero',
        etiqueta: 'Da un compañero animal',
        ayuda: 'Al tenerlo, la creación le deja elegir un compañero animal.',
    },
    {
        clave: 'otorga_montura',
        etiqueta: 'Da una montura',
        ayuda: 'Al tenerlo, la creación le deja elegir una montura; la tabla de la clase dice cómo cuenta.',
    },
    {
        clave: 'otorga_enemigo_predilecto',
        etiqueta: 'Da una elección de enemigo predilecto',
        ayuda: 'Al tenerlo, el personaje elige un enemigo predilecto. No lo marques si el enemigo es fijo.',
    },
];

interface NombreIdItem {
    Id: number;
    Nombre: string;
}

/** La marca de `flags_extra` de lo que da la cifra del extra en cada nivel; `null`, nada (`no_aplica`). */
export type LoQueDaElExtra = 'da_ca' | 'da_armadura_natural' | 'da_rd' | 'da_velocidad' | 'da_pg' | null;

/** Lo que puede dar la cifra del extra: una sola cosa o nada (la API da `400 extra_da_excluyentes` con dos). La ficha suma
 * la de la CA a la CA y la de la velocidad a la velocidad en tierra (el monje: +1 a la CA en 5.º, 10' en 3.º). */
export const LO_QUE_DA_EL_EXTRA: readonly { clave: LoQueDaElExtra; etiqueta: string; }[] = [
    { clave: null, etiqueta: 'Nada' },
    { clave: 'da_ca', etiqueta: 'CA' },
    { clave: 'da_armadura_natural', etiqueta: 'Armadura natural' },
    { clave: 'da_rd', etiqueta: 'RD' },
    { clave: 'da_velocidad', etiqueta: 'Velocidad' },
    // Tanda 8a de las reglas épicas: PG de más (Ignorar castigo, «+12 PG»).
    { clave: 'da_pg', etiqueta: 'PG' },
];

interface EspecialExtraRow {
    uid: string;
    id_extra: number;
    orden: number;
    busqueda: string;
    /** Se puede elegir otra vez aunque ya lo tenga (tanda 8h, E10). */
    repetible: boolean;
    /** Y las veces como mucho (`null`, sin tope; Q1 de las correcciones del máster a la 8h). */
    veces_maximas: number | null;
    /** La energía que da (tanda 8y: el «Aire» de la Especialidad elemental, electricidad); 0, ninguna. */
    id_energia?: number;
    /** El subtipo que da (tanda 8z; formulario desde la 9: el «Fuego» de la Especialidad elemental, el subtipo fuego); 0, ninguno. */
    id_subtipo?: number;
}

/**
 * Una habilidad que da el especial. Solo del catálogo (`habilidades`): `especiales_habilidades` no admite personalizadas
 * y sus ids se solapan con los del catálogo (la personalizada 2 es Autohipnosis y la habilidad 2, Artesanía 1).
 */
interface EspecialHabilidadRow {
    uid: string;
    id_habilidad: number;
    id_extra: number;
    rangos: number;
    busqueda: string;
    extraBusqueda: string;
}

/** Una dote de la lista cerrada de la aptitud (`dotes_lista`; tanda 8g): su extra, 0 «Cualquiera». */
interface FilaDoteDeLista extends FilaDeLista {
    uid: string;
    id_extra: number;
}

/** Las listas de las competencias que da la aptitud (`competencias`; tanda 8s, E5): su clave en el cuerpo. */
type TipoCompetenciaEspecial = keyof NonNullable<EspecialClaseMutationRequest['competencias']>;

/** Lo que suma a una habilidad un extra elegido de la aptitud (`habilidades_por_extra`; tanda 8g). */
interface FilaHabilidadPorExtra {
    uid: string;
    id_extra: number;
    id_habilidad: number;
    bonificador: number;
}

/** Una aptitud de otra clase para la que cuentan los niveles de las clases que dan esta (`niveles_como_clase`). */
interface FilaNivelesComoClase {
    uid: string;
    id_especial: number;
    id_clase: number;
    /** La clase cargada, para enseñarla aunque el catálogo de clases aún no haya llegado. */
    clase: string;
    aun_sin_niveles: boolean;
}

@Component({
    selector: 'app-nueva-especial',
    templateUrl: './nueva-especial.component.html',
    styleUrls: ['./nueva-especial.component.sass'],
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatButtonModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatMenuModule, MatSelectModule, MatTooltipModule, ArmasNaturalesEditorComponent, CatalogoBuscadorComponent, InsercionMarcoComponent, ListaDeCatalogoComponent, PrerrequisitoEditorHostComponent, CompetenciasEditorComponent],
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => NuevaEspecialComponent) }],
})
export class NuevaEspecialComponent implements OnInit, OnDestroy, OnChanges, EditorDeCatalogo {
    /** Abierta dentro de otra inserción (la ventana de la clase): cabecera compacta con su ✕. */
    @Input() modal: boolean = false;
    @Input() modo: 'crear' | 'editar' = 'crear';
    @Input() idEspecial: number | null = null;
    @Input() editorTabKey: string = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() especialCreado = new EventEmitter<EspecialClaseDetalle>();
    @Output() especialActualizado = new EventEmitter<EspecialClaseDetalle>();

    private readonly destroy$ = new Subject<void>();
    private uidCounter = 0;
    readonly edicion = new EdicionDeCatalogo<EspecialClaseDetalle>({
        nombre: ESPECIAL,
        modo: () => this.modo,
        id: () => this.idEspecial,
        obtener: (id) => this.especialSvc.getEspecialFresco(id),
        hidratar: (especial) => this.hidratarDesdeEspecial(especial),
        foto: () => this.buildEditSnapshot(),
        destruir$: this.destroy$,
    });

    guardando = false;
    /** Los pasos del marco común de las inserciones; se puede saltar a cualquiera. */
    readonly pasos = ['Base', 'Bonos', 'Relaciones'];
    pasoActual = 0;
    puedeCrear = false;
    puedeActualizar = false;
    extras: ExtraDetalle[] = [];
    habilidades: HabilidadBasicaDetalle[] = [];
    subtipos: SubtipoResumen[] = [];
    extraRows: EspecialExtraRow[] = [];
    habilidadRows: EspecialHabilidadRow[] = [];
    /**
     * Las armas naturales que da la aptitud (`armas_naturales`, con `<app-armas-naturales-editor>`): quien la tiene tiene al
     * menos esas de ese tipo; sin daño, el de su extra en cada nivel (el golpetazo de las clases de monstruo).
     */
    armasNaturales: FilaArmaNatural[] = [];
    /**
     * El error global (en el `bloque-error` del marco) y el del campo que falla (de `CAMPOS_ESPECIAL`): el que dice la API
     * o el que la web ve antes de mandar (la página sin su manual, una fila de las armas naturales que no vale).
     */
    readonly errores = new ErroresDeFormulario({
        campos: CAMPOS_ESPECIAL,
        raiz: 'especial',
        control: (campo) => campo in this.form.controls ? this.form.controls[campo as keyof typeof this.form.controls] : null,
        firma: (campo) => JSON.stringify(this.firmaCampo(campo)),
        irAPaso: (paso) => this.pasoActual = paso,
    });
    /** La lista cerrada de la dote que da (`dotes_lista`; formulario desde la tanda 8h): vacía, una de su tipo. */
    dotesLista: FilaDoteDeLista[] = [];
    /** Si la lista es la de las que no puede elegir de su tipo (`excluida` en todas; tanda 9: el caballero zhayino). */
    dotesListaExcluidas = false;
    /** Las aptitudes entre cuyos extras ya elegidos elige la suya (`extras_de`; tanda 8z, formulario desde la 9). */
    extrasDe: FilaDeLista[] = [];
    /** Lo que suma cada extra elegido a sus habilidades (`habilidades_por_extra`; formulario desde la tanda 8h). */
    habilidadesPorExtra: FilaHabilidadPorExtra[] = [];
    /** Las aptitudes de otra clase a las que suma sus niveles (`niveles_como_clase`): el puño iluminado, a dos del monje. */
    nivelesComoClase: FilaNivelesComoClase[] = [];
    /** Las clases que dan cada aptitud en su tabla: las que se pueden elegir con ella (la API rechaza las demás). */
    private clasesDeCadaAptitud: ReadonlyMap<number, OpcionCatalogo[]> = new Map();
    /** Las competencias que da (`competencias`; tanda 8s, E5 de la revisión del máster de la 8r): la *Senda de la hoja*. */
    competencias: CompetenciasElegidas = competenciasVacias();
    opcionesCompetencia = opcionesDeCompetencias();
    /** Las dotes del catálogo, para la lista (con sus extras). */
    private dotesCatalogo: Dote[] = [];
    dotesOpciones: OpcionCatalogo[] = [];
    habilidadesOpciones: OpcionCatalogo[] = [];
    /** Los prerrequisitos de actitud, con el editor compartido. */
    readonly tiposPrerrequisito = getPrerequisiteTypeOptions((tipo) => TIPOS_PRERREQUISITO_ESPECIAL.includes(tipo));
    prerrequisitosTipos: PrerequisiteType[] = [];
    prerrequisitosFilas: PrerequisiteRowModel[] = [];
    actitudes: PrerequisiteCatalogItem[] = [];
    readonly catalogContext: PrerequisiteCatalogContext = {
        getCatalog: (tipo) => TIPOS_PRERREQUISITO_ESPECIAL.includes(tipo) ? this.actitudes : [],
        getCatalogName: (tipo, id) => (TIPOS_PRERREQUISITO_ESPECIAL.includes(tipo) ? this.actitudes : []).find((item) => item.id === this.entero(id))?.nombre ?? '',
        getDoteExtraOptions: () => [],
        dotePermiteExtra: () => false,
        getGlobalExtraOptions: () => [],
        habilidadPermiteExtra: () => false,
        especialPermiteExtra: () => false,
    };

    /** Los especiales sumables en cuyo total puede contar este: todos menos él mismo. */
    /** Si admite grados de más (`grado.adicional`): solo un especial que se suma o cuenta en otro (tanda 8d). */
    get admiteGradosDeMas(): boolean {
        return this.form.controls.grado_sumable.value === true || this.entero(this.form.controls.grado_id_especial.value) > 0;
    }

    get especialesParaGrado(): NombreIdItem[] {
        const propio = this.esModoEdicion ? this.edicion.id : 0;
        return this.especialesSumables.filter((item) => item.Id !== propio);
    }

    readonly marcasOtorga = MARCAS_OTORGA_ESPECIAL;
    readonly loQueDaElExtraOpciones = LO_QUE_DA_EL_EXTRA;
    /** Los especiales que se suman entre clases (`Grado.Sumable`): en el total de cuál cuenta este («Furia +1/día» en
     * la furia; tanda 8b). */
    especialesSumables: NombreIdItem[] = [];
    /** Todos los especiales, para «Cumple los prerrequisitos de» (`Cumple_como`; tanda 8f). */
    private especialesCatalogo: OpcionCatalogo[] = [];

    /** Los manuales, para el que describe la aptitud (`especial.manual`; tanda 8m). */
    manuales: OpcionCatalogo[] = [];

    /** Las energías (los tipos de daño con `Energia` de los catálogos del equipo), para la que da cada extra (tanda 8y). */
    energias: EquipoRef[] = [];

    /** Las dotes que eligen una energía (`Extra_energia`), para la que ata las energías de sus extras (tanda 8y). */
    dotesEnergiaOpciones: OpcionCatalogo[] = [];
    /** Si la aptitud cargada tenía algún extra con energía: entonces el cuerpo la manda siempre, para poder quitarla. */
    private energiasCargadas = false;
    /** Lo mismo con el subtipo de sus extras (tanda 9). */
    private subtiposCargados = false;

    anadirExtrasDe(id: number): void {
        this.extrasDe = anadirALista(this.extrasDe, this.opcionesCumpleComo, id, filaDeOpcion);
        this.errores.seguirCambios();
    }

    quitarExtrasDe(fila: FilaDeLista): void {
        this.extrasDe = this.extrasDe.filter((otra) => otra.id !== fila.id);
        this.errores.seguirCambios();
    }

    alternarDotesListaExcluidas(): void {
        this.dotesListaExcluidas = !this.dotesListaExcluidas;
        this.errores.seguirCambios();
    }

    /**
     * Elige una regla de sus extras en su buscador (0, ninguna): la dote que ata sus energías (`id_dote_energia`), la aptitud
     * cuyos extras no repite (`id_especial_compartidos`) o la aptitud cuyo extra elegido da el subtipo
     * (`id_especial_subtipo`; tanda 9). Las opciones de las dos aptitudes, las de «Cumple los prerrequisitos de».
     */
    elegirReglaDeExtras(campo: 'id_dote_energia' | 'id_especial_compartidos' | 'id_especial_subtipo', id: number): void {
        elegirEnControl(this.form.controls[campo], this.entero(id));
        this.errores.seguirCambios();
    }

    /** Los especiales cuyos prerrequisitos puede cumplir este: todos menos él mismo. */
    get opcionesCumpleComo(): OpcionCatalogo[] {
        const propio = this.esModoEdicion ? this.edicion.id : 0;
        return this.especialesCatalogo.filter((item) => item.id !== propio);
    }

    /** Elige la aptitud cuyos prerrequisitos cumple (0, ninguna). */
    elegirCumpleComo(id: number): void {
        this.form.controls.cumple_como.setValue(this.entero(id));
        this.form.controls.cumple_como.markAsDirty();
    }
    /** Las categorías de armadura (`Pesos_armadura` de los catálogos del equipo), de la más ligera a la más pesada: con
     * cuál se pierde lo que suma a la CA y a la velocidad. */
    pesosArmadura: EquipoRef[] = [];
    /** Los tipos de bonificador (`Tipos_bonificador` de los catálogos del equipo): el de lo que suma a la CA y a la
     * velocidad (API 1.32.0). */
    tiposBonificador: EquipoRef[] = [];
    /** La CA entre los objetivos de los modificadores, con los tipos que no valen con ella. */
    private objetivosDeCa: EquipoObjetivoModificador[] = [];

    /** Los tipos que se ofrecen: si la aptitud suma a la CA, sin los que no valen con ella (la «Mejora», que es la de una
     * armadura), que la API rechaza con `400 tipo_bonificador_no_valido`. El que ya tiene, siempre. */
    get tiposOfrecidos(): EquipoRef[] {
        const raw = this.form.getRawValue();
        const sumaALaCa = raw.da_ca === true || this.entero(raw.ca) !== 0 || this.entero(raw.id_caracteristica_ca) > 0;
        return tiposDeLaFila(this.tiposBonificador, this.objetivosDeCa, sumaALaCa ? this.objetivosDeCa[0]?.Id ?? null : null,
            toPositiveInt(raw.id_tipo_bonificador));
    }

    readonly caracteristicas: NombreIdItem[] = [
        { Id: 0, Nombre: 'No aplica' },
        { Id: 1, Nombre: 'Fuerza' },
        { Id: 2, Nombre: 'Destreza' },
        { Id: 3, Nombre: 'Constitución' },
        { Id: 4, Nombre: 'Inteligencia' },
        { Id: 5, Nombre: 'Sabiduría' },
        { Id: 6, Nombre: 'Carisma' },
    ];

    readonly form = this.fb.group({
        // Los límites de la API (`especial_controller`): nombre de 100 como mucho y descripción obligatoria.
        nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
        descripcion: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(5000)]],
        oficial: [true],
        extra: [false],
        repetible: [false],
        rep_mismo_extra: [false],
        rep_comb: [false],
        act_extra: [false],
        otorga_dote: [false],
        otorga_familiar: [false],
        otorga_companero: [false],
        otorga_montura: [false],
        otorga_enemigo_predilecto: [false],
        // Lo que suma a una característica que elige quien la tiene («Característica +2»: 2; API 1.32.0 la devuelve).
        caracteristica: [0],
        id_caracteristica_ca: [0],
        // El tipo de bonificador de lo que suma a la CA y a la velocidad (API 1.32.0): 0, sin tipo.
        id_tipo_bonificador: [0],
        id_subtipo: [0],
        subtipoBusqueda: [''],
        fuerza: [0],
        destreza: [0],
        constitucion: [0],
        inteligencia: [0],
        sabiduria: [0],
        carisma: [0],
        ca: [0],
        arm_nat: [0],
        tamano_pasos: [0],
        no_aplica: [true],
        da_ca: [false],
        da_armadura_natural: [false],
        da_rd: [false],
        da_velocidad: [false],
        da_pg: [false],
        // Tanda 8a de las reglas épicas: su RD «/-» se suma a la de los rasgos de clase, y el número del extra se suma
        // entre clases (el ataque furtivo).
        rd_se_apila: [false],
        grado_sumable: [false],
        // El especial en cuyo total cuenta (`grado.id_especial`): 0, en ninguno. Nunca a la vez que se suma.
        grado_id_especial: [0],
        // Los grados de más sobre las filas de la tabla que sustituye (la Forma salvaje menguada, 1; tanda 8d).
        grado_adicional: [0, [Validators.min(0), Validators.max(20)]],
        // La aptitud cuyos prerrequisitos cumple, sin sumarse (`Cumple_como`; la imposición de manos del paladín caído): 0,
        // ninguna.
        cumple_como: [0],
        // Con qué pierde lo que suma a la CA y a la velocidad (API 1.31.0): 0, nunca.
        pierde_armadura: [0],
        pierde_escudo: [false],
        pierde_carga: [0],
        // El manual y la página que la describen (tanda 8l; formulario desde la 8m): sin manual, sin página.
        id_manual: [null as number | null],
        pagina_manual: [null as number | null, [Validators.min(1)]],
        // Tanda 8y (formulario desde la 8z): la dote con la que se eligen las energías de sus extras y la aptitud cuyos extras
        // no repite; 0, ninguna. No se llaman como su clave del cuerpo para que un error de la API no deje el control
        // inválido (lo enseña su buscador).
        id_dote_energia: [0],
        id_especial_compartidos: [0],
        // Tanda 9 (lo nuevo de la 8z): la aptitud cuyo extra da el subtipo (0, ninguna), cada cuántos niveles se repite el
        // mismo extra (vacío, sin tope) y el bonificador por extra (vacío, ninguno). Con otro nombre que su clave, como arriba.
        id_especial_subtipo: [0],
        cada_niveles: [null as number | null, [Validators.min(1), Validators.max(40)]],
        bonificador_extra: [null as number | null, [Validators.min(1), Validators.max(20)]],
    });

    constructor(
        private fb: FormBuilder,
        private userSvc: UserService,
        private especialSvc: EspecialService,
        private habilidadSvc: HabilidadService,
        private extraSvc: ExtraService,
        private subtipoSvc: SubtipoService,
        private razaCatalogosSvc: RazaCatalogosService,
        private equipoSvc: EquipoService,
        private doteSvc: DoteService,
        private manualSvc: ManualService,
        private armaSvc: ArmaService,
        private armaduraSvc: ArmaduraService,
        private grupoArmaSvc: GrupoArmaService,
        private grupoArmaduraSvc: GrupoArmaduraService,
        private claseSvc: ClaseService,
    ) { }

    ngOnInit(): void {
        this.resetFilas();
        this.actualizarPermisos();
        this.userSvc.acl$.pipe(takeUntil(this.destroy$)).subscribe(() => this.actualizarPermisos());
        this.userSvc.isLoggedIn$.pipe(takeUntil(this.destroy$)).subscribe(() => this.actualizarPermisos());
        this.cargarCatalogos();
        this.edicion.cargarSiHaceFalta();
        this.form.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.errores.seguirCambios());
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['modo'] || changes['idEspecial'])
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

    async guardarEspecial(): Promise<void> {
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
        const problemaManual = this.problemaDelManual();
        if (problemaManual) {
            this.errores.marcar('manual', problemaManual);
            return;
        }
        const problemaArmas = problemaDeArmasNaturales(this.armasNaturales, false);
        if (problemaArmas) {
            this.errores.marcar('armas_naturales', problemaArmas);
            return;
        }
        if (this.nivelesComoClase.some((fila) => (fila.id_especial > 0) !== (fila.id_clase > 0))) {
            this.errores.marcar('niveles_como_clase', 'Elige la aptitud y la clase.');
            return;
        }

        const payload = this.construirPayload();
        this.guardando = true;
        try {
            if (this.esModoEdicion) {
                const idEspecial = this.edicion.id;
                if (idEspecial <= 0)
                    throw new Error('No se encontró un id de especial válido para editar.');
                const response = await this.especialSvc.actualizarEspecial(idEspecial, payload);
                await avisarGuardado(ESPECIAL, true, response.message);
                this.hidratarDesdeEspecial(response.especial);
                this.especialActualizado.emit(response.especial);
                this.cerrar.emit();
            } else {
                const response = await this.especialSvc.crearEspecial(payload);
                await avisarGuardado(ESPECIAL, false, response.message);
                this.especialCreado.emit(response.especial);
                this.resetFormulario();
            }
        } catch (error: unknown) {
            // En el marco y, si la API dice en qué campo (el manual que no encuentra), también en ese campo y su paso.
            this.errores.mostrar(error, this.esModoEdicion ? 'No se ha podido actualizar el especial.' : 'No se ha podido crear el especial.');
        } finally {
            this.guardando = false;
        }
    }

    cancelar(): void {
        this.cerrar.emit();
    }

    /** Elige el manual que la describe; con ✕, ninguno (y sin página). */
    elegirManual(id: number): void {
        elegirEnControl(this.form.controls.id_manual, id);
        this.errores.seguirCambios();
    }

    quitarManual(): void {
        vaciarControl(this.form.controls.id_manual);
        vaciarControl(this.form.controls.pagina_manual);
        this.errores.seguirCambios();
    }

    /** Lo que vale ahora un campo de `CAMPOS_ESPECIAL`, para saber si se ha corregido su error. */
    private firmaCampo(campo: string): unknown {
        if (campo === 'manual')
            return [this.form.controls.id_manual.value, this.form.controls.pagina_manual.value];
        if (campo === 'armas_naturales')
            return this.armasNaturales;
        if (campo === 'extras')
            return this.extraRows.map((row) => [row.id_extra, row.id_energia ?? 0, row.id_subtipo ?? 0]);
        if (campo === 'energia_de_la_dote')
            return this.form.controls.id_dote_energia.value;
        if (campo === 'extras_compartidos_con')
            return this.form.controls.id_especial_compartidos.value;
        if (campo === 'subtipo_del_extra_de')
            return this.form.controls.id_especial_subtipo.value;
        if (campo === 'extras_de')
            return this.extrasDe.map((fila) => fila.id);
        if (campo === 'repite_mismo_extra_cada_niveles')
            return [this.form.controls.cada_niveles.value, this.form.controls.rep_mismo_extra.value];
        if (campo === 'bonificador_por_extra')
            return this.form.controls.bonificador_extra.value;
        if (campo === 'dotes_lista')
            return [this.dotesLista.map((fila) => [fila.id, fila.id_extra]), this.dotesListaExcluidas];
        if (campo === 'niveles_como_clase')
            return this.nivelesComoClase.map((fila) => [fila.id_especial, fila.id_clase, fila.aun_sin_niveles]);
        return this.form.get(campo)?.value ?? null;
    }

    /** Una página sin manual no vale (la API responde 400, `CK_especiales_pagina`). */
    private problemaDelManual(): string | null {
        const raw = this.form.getRawValue();
        return this.entero(raw.id_manual) < 1 && this.texto(raw.pagina_manual).length > 0 ? 'La página va con su manual.' : null;
    }

    /** `especial.manual`: el manual con su página (si la tiene) o `null`, sin el dato. Siempre, para poder quitarlo. */
    private manualPayload(raw: ReturnType<NuevaEspecialComponent['form']['getRawValue']>): EspecialClaseMutationRequest['especial']['manual'] {
        const idManual = this.entero(raw.id_manual);
        if (idManual < 1)
            return null;
        const pagina = this.entero(raw.pagina_manual);
        return pagina > 0 ? { id_manual: idManual, pagina } : { id_manual: idManual };
    }

    toggleBoolean(controlName: keyof typeof this.form.controls): void {
        alternarControl(this.form.controls[controlName]);
    }

    /** Lo que da la cifra del extra (la primera marca puesta), o `null` si nada. */
    get loQueDaElExtra(): LoQueDaElExtra {
        return LO_QUE_DA_EL_EXTRA.find((opcion) => opcion.clave && this.form.controls[opcion.clave].value === true)?.clave ?? null;
    }

    /** Elige lo que da la cifra del extra: una sola cosa, o nada (`no_aplica`). */
    elegirLoQueDaElExtra(clave: LoQueDaElExtra): void {
        const valores: Record<string, boolean> = { no_aplica: clave === null };
        for (const opcion of LO_QUE_DA_EL_EXTRA)
            if (opcion.clave)
                valores[opcion.clave] = opcion.clave === clave;
        this.form.patchValue(valores);
        this.form.markAsDirty();
    }

    /** Las cargas con las que se puede perder: todas menos la más ligera (con carga ligera no se pierde nada). */
    get pesosCarga(): EquipoRef[] {
        return this.pesosArmadura.slice(1);
    }

    agregarExtra(): void {
        this.extraRows = [...this.extraRows, this.crearExtraRow()];
    }

    quitarExtra(index: number): void {
        this.extraRows = quitarFila(this.extraRows, index, () => this.crearExtraRow());
    }

    seleccionarExtra(index: number, id: number): void {
        const extra = this.extras.find((item) => item.Id === this.entero(id));
        this.extraRows = this.extraRows.map((row, rowIndex) => rowIndex === index
            ? { ...row, id_extra: extra?.Id ?? 0, busqueda: extra?.Nombre ?? '' }
            : row);
    }

    cambiarArmasNaturales(filas: FilaArmaNatural[]): void {
        this.armasNaturales = filas;
        this.errores.seguirCambios();
    }

    agregarHabilidad(): void {
        this.habilidadRows = [...this.habilidadRows, this.crearHabilidadRow()];
    }

    quitarHabilidad(index: number): void {
        this.habilidadRows = quitarFila(this.habilidadRows, index, () => this.crearHabilidadRow());
    }

    seleccionarHabilidad(index: number, id: number): void {
        const habilidad = this.habilidades.find((item) => item.Id_habilidad === this.entero(id));
        this.habilidadRows = this.habilidadRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_habilidad: habilidad?.Id_habilidad ?? 0, busqueda: habilidad?.Nombre ?? '', id_extra: -1, extraBusqueda: '' }
            : item);
    }

    seleccionarExtraHabilidad(index: number, id: number): void {
        const row = this.habilidadRows[index];
        const extra = this.getExtrasHabilidad(row).find((item) => item.Id_extra === this.entero(id));
        this.habilidadRows = this.habilidadRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_extra: extra?.Id_extra ?? -1, extraBusqueda: extra?.Extra ?? '' }
            : item);
    }

    seleccionarSubtipo(id: number): void {
        const subtipo = this.subtipos.find((item) => item.Id === this.entero(id));
        this.form.patchValue({
            id_subtipo: subtipo?.Id ?? 0,
            subtipoBusqueda: subtipo?.Nombre ?? '',
        });
        this.form.controls.id_subtipo.markAsDirty();
    }

    getExtrasFiltrados(row: EspecialExtraRow): ExtraDetalle[] {
        return this.filtrarPorNombre(this.extras, row.busqueda);
    }

    getHabilidadesFiltradas(row: EspecialHabilidadRow): HabilidadBasicaDetalle[] {
        return this.filtrarHabilidades(this.habilidades, row.busqueda);
    }

    getExtrasHabilidad(row: EspecialHabilidadRow): Array<{ Id_extra: number; Extra: string; }> {
        const habilidad = this.habilidades.find((item) => item.Id_habilidad === this.entero(row.id_habilidad));
        return (habilidad?.Extras ?? []).map((item) => ({ Id_extra: item.Id_extra, Extra: item.Extra }));
    }

    getExtrasHabilidadFiltrados(row: EspecialHabilidadRow): Array<{ Id_extra: number; Extra: string; }> {
        return this.filtrarExtras(this.getExtrasHabilidad(row), row.extraBusqueda);
    }

    getSubtiposFiltrados(): SubtipoResumen[] {
        return this.filtrarPorNombre(this.subtipos, this.form.controls.subtipoBusqueda.value ?? '');
    }

    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return this.edicion.confirmarSalida();
    }

    anadirDoteALista(id: number): void {
        const opcion = this.dotesOpciones.find((item) => item.id === id);
        if (opcion)
            this.dotesLista = [...this.dotesLista, { id, nombre: opcion.nombre, uid: this.uid(), id_extra: 0 }];
    }

    quitarDoteDeLista(fila: FilaDeLista): void {
        this.dotesLista = this.dotesLista.filter((item) => item.uid !== fila.uid);
    }

    cambiarCompetencias(elegidas: CompetenciasElegidas): void {
        this.competencias = elegidas;
    }

    /** Los extras que se pueden fijar a una dote de la lista: los que lista la dote (sin lista, «Cualquiera»). */
    extrasDeLaDoteDeLista(fila: FilaDeLista): { Id: number; Nombre: string; }[] {
        const dote = this.dotesCatalogo.find((item) => this.entero(item?.Id) === fila.id);
        return extrasDisponiblesDeDote(dote).filter((extra) => this.entero(extra?.Id) > 0)
            .map((extra) => ({ Id: this.entero(extra.Id), Nombre: this.texto(extra.Nombre) }));
    }

    filaDoteDeLista(fila: FilaDeLista): FilaDoteDeLista {
        return fila as FilaDoteDeLista;
    }

    /** Los extras de la propia aptitud (sus filas con extra): con cuál suma a una habilidad. */
    get extrasDeLaAptitud(): { Id: number; Nombre: string; }[] {
        return this.extraRows.filter((row) => this.entero(row.id_extra) > 0)
            .map((row) => ({ Id: this.entero(row.id_extra), Nombre: this.extras.find((extra) => extra.Id === this.entero(row.id_extra))?.Nombre ?? row.busqueda }));
    }

    agregarHabilidadPorExtra(): void {
        this.habilidadesPorExtra = [...this.habilidadesPorExtra, { uid: this.uid(), id_extra: 0, id_habilidad: 0, bonificador: 1 }];
    }

    quitarHabilidadPorExtra(index: number): void {
        this.habilidadesPorExtra = this.habilidadesPorExtra.filter((_, i) => i !== index);
    }

    agregarNivelesComoClase(): void {
        this.nivelesComoClase = [...this.nivelesComoClase, { uid: this.uid(), id_especial: 0, id_clase: 0, clase: '', aun_sin_niveles: false }];
    }

    quitarNivelesComoClase(index: number): void {
        this.nivelesComoClase = this.nivelesComoClase.filter((_, i) => i !== index);
        this.errores.seguirCambios();
    }

    /** Elige la aptitud; su clase sigue si también la da y, si solo la da una, es esa. */
    elegirAptitudDeOtraClase(fila: FilaNivelesComoClase, id: number): void {
        fila.id_especial = this.entero(id);
        const clases = this.clasesDeCadaAptitud.get(fila.id_especial) ?? [];
        const clase = clases.find((opcion) => opcion.id === fila.id_clase) ?? (clases.length === 1 ? clases[0] : null);
        this.elegirClaseDeLaAptitud(fila, clase?.id ?? 0);
    }

    elegirClaseDeLaAptitud(fila: FilaNivelesComoClase, id: number): void {
        fila.id_clase = this.entero(id);
        fila.clase = this.clasesDeLaAptitud(fila).find((opcion) => opcion.id === fila.id_clase)?.nombre ?? '';
        this.errores.seguirCambios();
    }

    /** Las clases que dan esa aptitud y, si el catálogo no la trae, la que ya tenía la fila. */
    clasesDeLaAptitud(fila: FilaNivelesComoClase): OpcionCatalogo[] {
        const clases = this.clasesDeCadaAptitud.get(fila.id_especial) ?? [];
        return fila.id_clase < 1 || !fila.clase || clases.some((opcion) => opcion.id === fila.id_clase)
            ? clases
            : [{ id: fila.id_clase, nombre: fila.clase }, ...clases];
    }

    private construirPayload(): EspecialClaseMutationRequest {
        const raw = this.form.getRawValue();
        const conEnergias = this.energiasCargadas || this.extraRows.some((row) => this.entero(row.id_energia) > 0);
        const conSubtipos = this.subtiposCargados || this.extraRows.some((row) => this.entero(row.id_subtipo) > 0);
        const cadaNiveles = this.entero(raw.cada_niveles);
        const bonificador = this.entero(raw.bonificador_extra);
        const payload: EspecialClaseMutationRequest = {
            especial: {
                nombre: this.texto(raw.nombre),
                descripcion: this.texto(raw.descripcion),
                extra: raw.extra === true,
                repetible: raw.repetible === true,
                rep_mismo_extra: raw.rep_mismo_extra === true,
                rep_comb: raw.rep_comb === true,
                act_extra: raw.act_extra === true,
                caracteristica: this.entero(raw.caracteristica),
                id_caracteristica_ca: this.entero(raw.id_caracteristica_ca),
                bonificadores: {
                    fuerza: this.entero(raw.fuerza),
                    destreza: this.entero(raw.destreza),
                    constitucion: this.entero(raw.constitucion),
                    inteligencia: this.entero(raw.inteligencia),
                    sabiduria: this.entero(raw.sabiduria),
                    carisma: this.entero(raw.carisma),
                    ca: this.entero(raw.ca),
                    arm_nat: this.entero(raw.arm_nat),
                    tamano_pasos: this.entero(raw.tamano_pasos),
                },
                flags_extra: {
                    no_aplica: raw.no_aplica === true,
                    da_ca: raw.da_ca === true,
                    da_armadura_natural: raw.da_armadura_natural === true,
                    da_rd: raw.da_rd === true,
                    da_velocidad: raw.da_velocidad === true,
                    da_pg: raw.da_pg === true,
                },
                // Se suma entre clases o cuenta en el total de otro especial: las dos cosas a la vez no valen.
                grado: {
                    sumable: raw.grado_sumable === true,
                    id_especial: raw.grado_sumable !== true && this.entero(raw.grado_id_especial) > 0 ? this.entero(raw.grado_id_especial) : null,
                    // Solo si se suma o cuenta en otro (la API rechaza los demás).
                    adicional: raw.grado_sumable === true || this.entero(raw.grado_id_especial) > 0 ? this.entero(raw.grado_adicional) : 0,
                },
                rd_se_apila: raw.da_rd === true && raw.rd_se_apila === true,
                cumple_como: this.entero(raw.cumple_como) > 0 ? this.entero(raw.cumple_como) : null,
                manual: this.manualPayload(raw),
                // Siempre (`null`, ninguna): sin la clave, la API conservaría la que tenía.
                energia_de_la_dote: this.entero(raw.id_dote_energia) > 0 ? this.entero(raw.id_dote_energia) : null,
                extras_compartidos_con: this.entero(raw.id_especial_compartidos) > 0 ? this.entero(raw.id_especial_compartidos) : null,
                // Siempre, por lo mismo (tanda 9): `null` o `[]`, nada.
                subtipo_del_extra_de: this.entero(raw.id_especial_subtipo) > 0 ? this.entero(raw.id_especial_subtipo) : null,
                extras_de: this.extrasDe.map((fila) => fila.id),
                // Solo con «Repite el mismo extra» (la API lo pide).
                repite_mismo_extra_cada_niveles: raw.rep_mismo_extra === true && cadaNiveles > 0 ? cadaNiveles : null,
                bonificador_por_extra: bonificador > 0 ? bonificador : null,
                se_pierde: {
                    id_armadura: this.entero(raw.pierde_armadura),
                    escudo: raw.pierde_escudo === true,
                    id_carga: this.entero(raw.pierde_carga),
                },
                id_tipo_bonificador: this.entero(raw.id_tipo_bonificador) > 0 ? this.entero(raw.id_tipo_bonificador) : null,
                id_subtipo: this.entero(raw.id_subtipo),
                oficial: raw.oficial === true,
                otorga_dote: raw.otorga_dote === true,
                otorga_familiar: raw.otorga_familiar === true,
                otorga_companero: raw.otorga_companero === true,
                otorga_montura: raw.otorga_montura === true,
                otorga_enemigo_predilecto: raw.otorga_enemigo_predilecto === true,
            },
            extras: this.extraRows
                .filter((row) => this.entero(row.id_extra) > 0)
                .map((row) => ({
                    id_extra: this.entero(row.id_extra),
                    orden: Math.max(1, this.entero(row.orden, 1)),
                    repetible: row.repetible === true,
                    veces_maximas: this.vecesMaximas(row.repetible, row.veces_maximas),
                    // Si hay alguna, ahora o al cargar, en todos (`null`, ninguna): sin la clave, la API conservaría la que tenía.
                    ...(conEnergias ? { id_energia: this.entero(row.id_energia) > 0 ? this.entero(row.id_energia) : null } : {}),
                    ...(conSubtipos ? { id_subtipo: this.entero(row.id_subtipo) > 0 ? this.entero(row.id_subtipo) : null } : {}),
                })),
            habilidades: this.construirHabilidadesPayload(),
            armas_naturales: cuerpoDeArmasNaturales(this.armasNaturales, false),
            // Siempre (sin `otorga_dote`, vacía): sin el campo, la API conservaría la que tenía.
            dotes_lista: raw.otorga_dote === true
                ? this.dotesLista.map((fila) => ({
                    id_dote: fila.id, id_extra: Math.max(0, this.entero(fila.id_extra)),
                    // Todas o ninguna (tanda 9): la lista es de las que se eligen o de las que no.
                    ...(this.dotesListaExcluidas ? { excluida: true } : {}),
                }))
                : [],
            habilidades_por_extra: this.habilidadesPorExtra
                .filter((fila) => this.entero(fila.id_extra) > 0 && this.entero(fila.id_habilidad) > 0)
                .map((fila) => ({ id_extra: this.entero(fila.id_extra), id_habilidad: this.entero(fila.id_habilidad), bonificador: this.entero(fila.bonificador) })),
            // Siempre: sin el campo, la API conservaría las que tenía.
            niveles_como_clase: this.nivelesComoClase
                .filter((fila) => fila.id_especial > 0 && fila.id_clase > 0)
                .map((fila) => ({ id_especial: fila.id_especial, id_clase: fila.id_clase, aun_sin_niveles: fila.aun_sin_niveles })),
            // Siempre, ordenadas: sin el campo, la API conservaría las que tenía.
            competencias: {
                armas: this.idsDeCompetencia('armas'),
                armaduras: this.idsDeCompetencia('armaduras'),
                gruposArma: this.idsDeCompetencia('gruposArma'),
                gruposArmadura: this.idsDeCompetencia('gruposArmadura'),
            },
            prerrequisitos: prerrequisitosDesdeFilas(this.prerrequisitosFilas, TIPOS_PRERREQUISITO_ESPECIAL) as unknown as EspecialClaseMutationRequest['prerrequisitos'],
        };
        return payload;
    }

    anadirPrerrequisito(tipo: PrerequisiteType): void {
        const { fila, tipos } = filaNuevaDePrerrequisito(tipo, TIPOS_PRERREQUISITO_ESPECIAL, this.prerrequisitosTipos, () => this.uid());
        this.prerrequisitosTipos = tipos;
        this.prerrequisitosFilas = [...this.prerrequisitosFilas, fila];
    }

    alCambiarTiposPrerrequisito(tipos: PrerequisiteType[]): void {
        this.prerrequisitosTipos = tipos;
    }

    alCambiarPrerrequisitos(filas: PrerequisiteRowModel[]): void {
        this.prerrequisitosFilas = filas;
    }

    private hidratarPrerrequisitos(especial: EspecialClaseDetalle | null): void {
        const { filas } = filasDesdePrerrequisitos(especial?.Prerrequisitos, TIPOS_PRERREQUISITO_ESPECIAL, () => this.uid());
        this.prerrequisitosFilas = filas;
        this.prerrequisitosTipos = tiposConFilas(TIPOS_PRERREQUISITO_ESPECIAL, filas);
    }

    private construirHabilidadesPayload(): EspecialClaseMutationHabilidad[] {
        return this.habilidadRows
            .filter((row) => this.entero(row.id_habilidad) > 0)
            .map((row) => ({
                id_habilidad: this.entero(row.id_habilidad),
                id_extra: this.entero(row.id_extra) > 0 ? this.entero(row.id_extra) : -1,
                rangos: Math.max(0, this.entero(row.rangos)),
            }));
    }

    private idsDeCompetencia(tipo: TipoCompetenciaEspecial): number[] {
        return [...new Set(this.competencias[tipo].map((id) => this.entero(id)).filter((id) => id > 0))].sort((a, b) => a - b);
    }

    private cargarCatalogos(): void {
        const opciones = (tipo: TipoCompetenciaEspecial) => (items: readonly { Id: number; Nombre: string; }[] | null | undefined) =>
            this.opcionesCompetencia = { ...this.opcionesCompetencia, [tipo]: opcionesDeCompetencias({ [tipo]: items })[tipo] };
        this.armaSvc.getArmas().pipe(takeUntil(this.destroy$)).subscribe(opciones('armas'));
        this.armaduraSvc.getArmaduras().pipe(takeUntil(this.destroy$)).subscribe(opciones('armaduras'));
        this.grupoArmaSvc.getGruposArmas().pipe(takeUntil(this.destroy$)).subscribe(opciones('gruposArma'));
        this.grupoArmaduraSvc.getGruposArmaduras().pipe(takeUntil(this.destroy$)).subscribe(opciones('gruposArmadura'));
        this.extraSvc.getExtras().pipe(takeUntil(this.destroy$)).subscribe((extras) => this.extras = this.ordenar(extras));
        this.habilidadSvc.getHabilidades().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.habilidades = this.ordenarHabilidades(items);
            this.habilidadesOpciones = (this.habilidades ?? []).map((item) => ({ id: this.entero(item.Id_habilidad), nombre: this.texto(item.Nombre) }))
                .filter((item) => item.id > 0 && item.nombre.length > 0);
        });
        this.doteSvc.getDotes().pipe(takeUntil(this.destroy$)).subscribe((dotes) => {
            this.dotesCatalogo = dotes ?? [];
            this.dotesOpciones = opcionesDeCatalogo(this.dotesCatalogo.filter((dote) => this.entero(dote?.Id) > 0));
            this.dotesEnergiaOpciones = opcionesDeCatalogo(this.dotesCatalogo.filter((dote) => this.entero(dote?.Id) > 0
                && this.entero(dote?.Extras_soportados?.Extra_energia) > 0));
        });
        this.claseSvc.getClases().pipe(takeUntil(this.destroy$)).subscribe((clases) => this.clasesDeCadaAptitud = clasesPorAptitud(clases));
        this.subtipoSvc.getSubtipos().pipe(takeUntil(this.destroy$)).subscribe((items) => this.subtipos = this.ordenar(items));
        this.especialSvc.getEspeciales().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.especialesSumables = (items ?? [])
                .filter((item) => item?.Grado?.Sumable === true && this.entero(item?.Id) > 0)
                .map((item) => ({ Id: this.entero(item.Id), Nombre: this.texto(item.Nombre) }))
                .sort(porNombre);
            this.especialesCatalogo = opcionesDeCatalogo((items ?? []).filter((item) => this.entero(item?.Id) > 0));
        });
        this.equipoSvc.getCatalogos().pipe(takeUntil(this.destroy$)).subscribe((catalogos) => {
            this.pesosArmadura = (catalogos?.Pesos_armadura ?? [])
                .filter((item) => this.entero(item?.Id) > 0 && this.texto(item?.Nombre).length > 0)
                .sort((a, b) => this.entero(a.Id) - this.entero(b.Id));
            this.tiposBonificador = (catalogos?.Tipos_bonificador ?? [])
                .filter((item) => this.entero(item?.Id) > 0 && this.texto(item?.Nombre).length > 0)
                .sort(porNombre);
            this.objetivosDeCa = (catalogos?.Objetivos_modificador ?? []).filter((item) => item?.Cifra_ficha === 'ca');
            this.energias = energiasDeLosTiposDeDano(catalogos?.Tipos_dano).sort(porNombre);
        });
        this.manualSvc.getManuales().pipe(takeUntil(this.destroy$)).subscribe((items) => this.manuales = opcionesDeCatalogo(items ?? []));
        this.razaCatalogosSvc.getActitudes().pipe(takeUntil(this.destroy$)).subscribe((items) => {
            this.actitudes = (items ?? [])
                .map((item) => ({ id: this.entero(item?.Id), nombre: this.texto(item?.Nombre) }))
                .filter((item) => item.id > 0 && item.nombre.length > 0);
        });
    }

    private hidratarDesdeEspecial(especial: EspecialClaseDetalle): void {
        this.form.reset({
            nombre: especial.Nombre ?? '',
            descripcion: especial.Descripcion ?? '',
            oficial: especial.Oficial !== false,
            extra: especial.Extra === true,
            repetible: especial.Repetible === true,
            rep_mismo_extra: especial.Repite_mismo_extra === true,
            rep_comb: especial.Repite_combinacion === true,
            act_extra: especial.Activa_extra === true,
            otorga_dote: especial.Otorga_dote === true,
            otorga_familiar: especial.Otorga_familiar === true,
            otorga_companero: especial.Otorga_companero === true,
            otorga_montura: especial.Otorga_montura === true,
            otorga_enemigo_predilecto: especial.Otorga_enemigo_predilecto === true,
            // `Caracteristica` del detalle es la que suma a la CA (`id_c_ca`); lo que suma a una característica a elegir va
            // en `Bonificadores.Caracteristica` (API 1.32.0).
            caracteristica: this.entero(especial.Bonificadores?.Caracteristica),
            id_caracteristica_ca: this.entero(especial.Caracteristica?.Id),
            id_tipo_bonificador: this.entero(especial.Tipo_bonificador?.Id),
            id_subtipo: this.entero(especial.Subtipo?.Id),
            subtipoBusqueda: especial.Subtipo?.Nombre ?? '',
            fuerza: this.entero(especial.Bonificadores?.Fuerza),
            destreza: this.entero(especial.Bonificadores?.Destreza),
            constitucion: this.entero(especial.Bonificadores?.Constitucion),
            inteligencia: this.entero(especial.Bonificadores?.Inteligencia),
            sabiduria: this.entero(especial.Bonificadores?.Sabiduria),
            carisma: this.entero(especial.Bonificadores?.Carisma),
            ca: this.entero(especial.Bonificadores?.CA),
            arm_nat: this.entero(especial.Bonificadores?.Armadura_natural),
            tamano_pasos: this.entero(especial.Bonificadores?.Tamano_pasos),
            no_aplica: especial.Flags_extra?.No_aplica === true,
            da_ca: especial.Flags_extra?.Da_CA === true,
            da_armadura_natural: especial.Flags_extra?.Da_armadura_natural === true,
            da_rd: especial.Flags_extra?.Da_RD === true,
            da_velocidad: especial.Flags_extra?.Da_velocidad === true,
            da_pg: especial.Flags_extra?.Da_PG === true,
            rd_se_apila: especial.Rd_se_apila === true,
            grado_sumable: especial.Grado?.Sumable === true,
            grado_id_especial: this.entero(especial.Grado?.Id_especial),
            grado_adicional: this.entero(especial.Grado?.Adicional),
            cumple_como: this.entero(especial.Cumple_como?.Id),
            pierde_armadura: this.entero(especial.Se_pierde?.Armadura?.Id),
            pierde_escudo: especial.Se_pierde?.Escudo === true,
            pierde_carga: this.entero(especial.Se_pierde?.Carga?.Id),
            id_manual: this.entero(especial.Manual?.Id) > 0 ? this.entero(especial.Manual?.Id) : null,
            pagina_manual: this.entero(especial.Manual?.Id) > 0 && this.entero(especial.Manual?.Pagina) > 0 ? this.entero(especial.Manual?.Pagina) : null,
            id_dote_energia: this.entero(especial.Energia_de_la_dote?.Id),
            id_especial_compartidos: this.entero(especial.Extras_compartidos_con?.Id),
            id_especial_subtipo: this.entero(especial.Subtipo_del_extra_de?.Id),
            cada_niveles: toPositiveInt(especial.Repite_mismo_extra_cada_niveles),
            bonificador_extra: toPositiveInt(especial.Bonificador_por_extra),
        });
        this.errores.limpiar();
        this.extrasDe = (especial.Extras_de ?? []).filter((item) => this.entero(item?.Id) > 0)
            .map((item) => ({ id: this.entero(item.Id), nombre: this.texto(item.Nombre) }));
        this.extraRows = this.hidratarExtras(especial);
        this.habilidadRows = this.hidratarHabilidades(especial);
        this.armasNaturales = filasDeArmasNaturales(especial.Armas_naturales);
        this.dotesLista = (especial.Dotes_lista ?? []).filter((fila) => this.entero(fila?.Id_dote) > 0)
            .map((fila) => ({ id: this.entero(fila.Id_dote), nombre: this.texto(fila.Dote), uid: this.uid(), id_extra: Math.max(0, this.entero(fila.Id_extra)) }));
        this.dotesListaExcluidas = (especial.Dotes_lista ?? []).some((fila) => fila?.Excluida === true);
        this.habilidadesPorExtra = (especial.Habilidades_por_extra ?? [])
            .map((fila) => ({ uid: this.uid(), id_extra: this.entero(fila?.Id_extra), id_habilidad: this.entero(fila?.Id_habilidad), bonificador: this.entero(fila?.Bonificador) }));
        this.nivelesComoClase = (especial.Niveles_como_clase ?? []).map((fila) => ({
            uid: this.uid(), id_especial: this.entero(fila.Especial.Id), id_clase: this.entero(fila.Clase.Id), clase: this.texto(fila.Clase.Nombre),
            aun_sin_niveles: fila.Aun_sin_niveles === true,
        }));
        this.competencias = competenciasElegidasDe(especial.Competencias);
        this.hidratarPrerrequisitos(especial);
        this.edicion.tomarPuntoDePartida();
    }

    private hidratarExtras(especial: EspecialClaseDetalle): EspecialExtraRow[] {
        const rows = (especial.Extras ?? [])
            .filter((item) => this.entero(item.Id_extra) > 0)
            .map((item) => ({
                uid: this.uid(),
                id_extra: this.entero(item.Id_extra),
                orden: Math.max(1, this.entero(item.Orden, 1)),
                busqueda: item.Extra ?? '',
                repetible: item.Repetible === true,
                veces_maximas: this.vecesMaximas(item.Repetible, item.Veces_maximas),
                id_energia: this.entero(item.Energia?.Id),
                id_subtipo: this.entero(item.Subtipo?.Id),
            }));
        this.energiasCargadas = rows.some((row) => row.id_energia > 0);
        this.subtiposCargados = rows.some((row) => row.id_subtipo > 0);
        return rows.length > 0 ? rows : [this.crearExtraRow()];
    }

    private hidratarHabilidades(especial: EspecialClaseDetalle): EspecialHabilidadRow[] {
        const rows = (especial.Habilidades ?? [])
            .filter((item) => this.entero(item.Id_habilidad) > 0)
            .map((item) => ({
                uid: this.uid(),
                id_habilidad: this.entero(item.Id_habilidad),
                id_extra: this.entero(item.Id_extra, -1),
                rangos: Math.max(0, this.entero(item.Rangos)),
                busqueda: item.Habilidad ?? '',
                extraBusqueda: item.Extra ?? '',
            }));
        return rows.length > 0 ? rows : [this.crearHabilidadRow()];
    }

    private buildEditSnapshot(): string {
        const payload = this.construirPayload();
        return JSON.stringify({
            ...payload,
            extras: [...(payload.extras ?? [])].sort((a, b) => a.id_extra - b.id_extra || a.orden - b.orden),
            habilidades: [...(payload.habilidades ?? [])].sort((a, b) => a.id_habilidad - b.id_habilidad || a.id_extra - b.id_extra || a.rangos - b.rangos),
        });
    }

    private resetFormulario(): void {
        this.form.reset({
            nombre: '',
            descripcion: '',
            oficial: true,
            extra: false,
            repetible: false,
            rep_mismo_extra: false,
            rep_comb: false,
            act_extra: false,
            otorga_dote: false,
            otorga_familiar: false,
            otorga_companero: false,
            otorga_montura: false,
            otorga_enemigo_predilecto: false,
            caracteristica: 0,
            id_caracteristica_ca: 0,
            id_tipo_bonificador: 0,
            id_subtipo: 0,
            subtipoBusqueda: '',
            fuerza: 0,
            destreza: 0,
            constitucion: 0,
            inteligencia: 0,
            sabiduria: 0,
            carisma: 0,
            ca: 0,
            arm_nat: 0,
            tamano_pasos: 0,
            no_aplica: true,
            da_ca: false,
            da_armadura_natural: false,
            da_rd: false,
            da_velocidad: false,
            da_pg: false,
            rd_se_apila: false,
            grado_sumable: false,
            grado_id_especial: 0,
            grado_adicional: 0,
            cumple_como: 0,
            pierde_armadura: 0,
            pierde_escudo: false,
            pierde_carga: 0,
            id_manual: null,
            pagina_manual: null,
            id_dote_energia: 0,
            id_especial_compartidos: 0,
            id_especial_subtipo: 0,
            cada_niveles: null,
            bonificador_extra: null,
        });
        this.errores.limpiar();
        this.resetFilas();
        this.edicion.olvidar();
    }

    private resetFilas(): void {
        this.extraRows = [this.crearExtraRow()];
        this.energiasCargadas = false;
        this.subtiposCargados = false;
        this.habilidadRows = [this.crearHabilidadRow()];
        this.armasNaturales = [];
        this.dotesLista = [];
        this.dotesListaExcluidas = false;
        this.extrasDe = [];
        this.habilidadesPorExtra = [];
        this.nivelesComoClase = [];
        this.competencias = competenciasVacias();
        this.hidratarPrerrequisitos(null);
    }

    private actualizarPermisos(): void {
        // Modificar pide en la API el mismo permiso que crear (`docs/publica/CATALOGOS_ALTA_Y_EDICION_FRONT.md`).
        this.puedeCrear = puedeGestionarCatalogo(this.userSvc, 'especiales');
        this.puedeActualizar = this.puedeCrear;
    }

    private crearExtraRow(): EspecialExtraRow {
        return { uid: this.uid(), id_extra: 0, orden: 1, busqueda: '', repetible: false, veces_maximas: null, id_energia: 0, id_subtipo: 0 };
    }

    private crearHabilidadRow(): EspecialHabilidadRow {
        return { uid: this.uid(), id_habilidad: 0, id_extra: -1, rangos: 0, busqueda: '', extraBusqueda: '' };
    }

    private ordenar<T extends { Nombre: string; }>(items: T[]): T[] {
        return [...(items ?? [])].sort(porNombre);
    }

    private ordenarHabilidades(items: HabilidadBasicaDetalle[]): HabilidadBasicaDetalle[] {
        return [...(items ?? [])].sort(porNombre);
    }

    private filtrarPorNombre<T extends { Nombre: string; }>(items: T[], query: string): T[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items.filter((item) => normalizarTexto(item.Nombre).includes(filtro)).slice(0, 40);
    }

    private filtrarHabilidades(items: HabilidadBasicaDetalle[], query: string): HabilidadBasicaDetalle[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items.filter((item) => normalizarTexto(item.Nombre).includes(filtro)).slice(0, 40);
    }

    private filtrarExtras<T extends { Extra: string; }>(items: T[], query: string): T[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items.filter((item) => normalizarTexto(item.Extra).includes(filtro)).slice(0, 40);
    }

    private uid(): string {
        this.uidCounter += 1;
        return `especial_${Date.now()}_${this.uidCounter}`;
    }

    /** Las veces como mucho de un extra: solo si es repetible y desde 2; si no, `null` (sin tope). */
    private vecesMaximas(repetible: unknown, veces: unknown): number | null {
        return repetible === true && this.entero(veces) >= 2 ? this.entero(veces) : null;
    }

    private texto(value: unknown): string {
        return `${value ?? ''}`.trim();
    }

    private entero(value: unknown, fallback: number = 0): number {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
    }
}
