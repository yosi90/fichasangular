import { cuerpoDeRcFormulas, filasDeRcFormulas, FilaRcFormulario, problemaDeRcFormulas } from 'src/app/services/utils/resistencia-conjuros-formulario';
import { RcFormulasEditorComponent } from '../rc-formulas-editor/rc-formulas-editor.component';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild, forwardRef } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subject, firstValueFrom, take, takeUntil } from 'rxjs';
import Swal from 'sweetalert2';
import { avisarErrorAlGuardar, avisarGuardado, avisarSinPermisos } from '../insercion-marco/avisos-insercion';
import { RACIAL } from 'src/app/services/utils/nombres-de-catalogo';
import { EdicionDeCatalogo } from '../insercion-marco/edicion-de-catalogo';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { alternarControl, quitarFila } from '../insercion-marco/filas-repetibles';
import { puedeGestionarCatalogo } from 'src/app/services/utils/permisos-catalogo';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Dote } from 'src/app/interfaces/dote';
import { HabilidadBasicaDetalle, HabilidadExtraRef } from 'src/app/interfaces/habilidad';
import { RacialDetalle } from 'src/app/interfaces/racial';
import {
    RacialCreateAtaque,
    RacialCreateCaracteristica,
    RacialCreateDote,
    RacialCreateHabilidadBase,
    RacialCreateHabilidadCustom,
    RacialCreatePrerequisitos,
    RacialCreateRequest,
    RacialCreateSalvacion,
    RacialCreateSortilega,
    RacialUpdateRequest,
} from 'src/app/interfaces/raciales-api';
import { Raza } from 'src/app/interfaces/raza';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { DoteService } from 'src/app/services/dote.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { RacialService } from 'src/app/services/racial.service';
import { RazaService } from 'src/app/services/raza.service';
import { UserService } from 'src/app/services/user.service';
import { PrerrequisitoEditorHostComponent } from '../prerrequisito-editor/prerrequisito-editor-host.component';
import {
    PrerequisiteCatalogContext,
    PrerequisiteCatalogItem,
    PrerequisiteRowModel,
    PrerequisiteType,
} from '../prerrequisito-editor/prerrequisito-editor.models';
import {
    arePrerequisitesIncomplete,
    findCatalogName,
    getPrerequisiteTypeOptions,
    syncPrerequisiteRows,
} from '../prerrequisito-editor/prerrequisito-editor.registry';
import { PrerrequisitosTiposService } from 'src/app/services/prerrequisitos-tipos.service';
import { normalizarTexto, toBoolean, toInt } from 'src/app/services/utils/normalizacion';
import { USOS_SORTILEGA_INICIALES } from 'src/app/services/utils/texto-sin-especificar';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { tiposDeDoteDelCatalogo } from 'src/app/services/utils/dote-mapper';
import { conOpcionDeLaFila } from 'src/app/services/utils/opcion-sin-valor';
import { resumenDeModificador, tiposDeLaFila } from 'src/app/services/utils/relaciones-equipo-formulario';
import { ID_EXTRA_HABILIDAD_ELEGIR, ID_EXTRA_HABILIDAD_SIN_EXTRA } from 'src/app/services/utils/habilidad-extra-visible';
import {
    CATALOGOS_CONTRA,
    CATALOGOS_CUENTA_COMO,
    CatalogoContra,
    CatalogoCuentaComo,
    FilaBonificadorRacial,
    FilaCuentaComo,
    FilaProgresionRacial,
    MAXIMO_ALTERNATIVA,
    MAXIMO_GRUPO_OPCIONAL,
    MEDIDAS_PROGRESION,
    VELOCIDADES_PROGRESION,
    cuerpoDeBonificadores,
    cuerpoDeCuentaComo,
    cuerpoDeProgresion,
    falloDeListasDelRacial,
    filaBonificadorVacia,
    filaCuentaComo,
    filaProgresionVacia,
    filasDeBonificadores,
    filasDeCuentaComo,
    filasDeProgresion,
    resumenDeProgresion,
} from 'src/app/services/utils/racial-formulario';
import { textoCdRacial } from 'src/app/services/utils/racial-progresion';
import { EquipoObjetivoModificador, EquipoRef } from 'src/app/interfaces/equipo';
import { EquipoService } from 'src/app/services/equipo.service';
import { RazaCatalogosService } from 'src/app/services/raza-catalogos.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { OpcionCatalogo, nombreDeOpcion, opcionesDeCatalogo, opcionesPorId } from '../catalogo-buscador/catalogo-buscador.component';
import { cargadorDeCatalogos } from '../insercion-marco/edicion-de-catalogo';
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
import { ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';
import { ResistenciasEnergiaEditorComponent } from '../resistencias-energia-editor/resistencias-energia-editor.component';
import { EfectosEnergiaEditorComponent } from '../efectos-energia-editor/efectos-energia-editor.component';
import {
    EfectosEnergiaDelFormulario,
    cuerpoDeEfectosEnergia,
    efectosEnergiaDe,
    efectosEnergiaVacios,
    problemaDeEfectosEnergia,
} from 'src/app/services/utils/efectos-energia-formulario';
import {
    FilaResistenciaEnergia,
    cuerpoDeResistenciasEnergia,
    filasDeResistenciasEnergia,
    problemaDeResistenciasEnergia,
} from 'src/app/services/utils/resistencias-energia-formulario';

type RacialPrerequisiteType = Extract<PrerequisiteType, 'raza' | 'caracteristica'>;
const RAZA_EN_CREACION_PREREQ_ID = 2147483647;
const RAZA_EN_CREACION_PREREQ_LABEL = 'La raza que estoy creando';
/** El nivel de lanzador con el que empieza una sortílega nueva (es texto: «Igual a sus DG» también vale). */
const NIVEL_LANZADOR_INICIAL = '1';

interface RacialCreadoEmitPayload {
    idRacial: number;
    nombre: string;
    racial: RacialDetalle;
    tienePrerrequisitoRaza?: boolean;
    prerrequisitoRazaEnCreacion?: boolean;
}

interface NombreIdItem {
    Id: number;
    Nombre: string;
}

interface DoteRow {
    uid: string;
    id_dote: number;
    id_extra: number;
    otra_si_la_tiene: boolean;
    busqueda: string;
    extraBusqueda: string;
}

interface HabilidadBaseRow {
    uid: string;
    id_habilidad: number;
    rangos: number;
    /** Rangos gratuitos por cada DG racial (el dragón zafiro, 1 de Trepar). */
    rangos_por_dg: number;
    id_extra: number;
    se_considera_clasea: boolean;
    condicion: string;
    /** No es un bonificador racial: se suma al de la raza. */
    se_suma: boolean;
    /** Los rangos, por cada tantos niveles de la clase que da el rasgo (0, no). No se edita: se conserva. */
    cada_niveles_de_clase?: number;
    busqueda: string;
    extraBusqueda: string;
}

interface HabilidadCustomRow {
    uid: string;
    id_habilidad: number;
    rangos: number;
    id_extra: number;
    se_considera_clasea: boolean;
    busqueda: string;
    extraBusqueda: string;
}

interface CaracteristicaRow {
    uid: string;
    id_caracteristica: number;
    cantidad: number;
}

interface SalvacionRow {
    uid: string;
    id_salvacion: number;
    cantidad: number;
    condicion: string;
}

interface SortilegaRow {
    uid: string;
    id_conjuro: number;
    /** Texto, como lo guarda la API: «1», «Igual a sus DG», «Revisar en el manual». */
    nivel_lanzador: string;
    usos_diarios: string;
    busqueda: string;
}

interface AtaqueRow {
    uid: string;
    descripcion: string;
}

@Component({
    selector: 'app-nueva-racial',
    templateUrl: './nueva-racial.component.html',
    styleUrls: ['./nueva-racial.component.sass'],
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatButtonModule, MatCheckboxModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTooltipModule, CatalogoBuscadorComponent, HabilidadCustomModalComponent, InsercionMarcoComponent, ListaDeCatalogoComponent, PrerrequisitoEditorHostComponent, ResistenciasEnergiaEditorComponent, RcFormulasEditorComponent, EfectosEnergiaEditorComponent],
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => NuevaRacialComponent) }],
})
export class NuevaRacialComponent implements OnInit, OnDestroy, OnChanges, EditorDeCatalogo {
    @Input() modal: boolean = false;
    @Input() permitirRazaEnCreacionPrerrequisito: boolean = false;
    @Input() modo: 'crear' | 'editar' = 'crear';
    @Input() idRacial: number | null = null;
    @Input() editorTabKey: string = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() racialCreado = new EventEmitter<RacialCreadoEmitPayload>();
    @Output() racialActualizado = new EventEmitter<RacialDetalle>();
    @ViewChild(PrerrequisitoEditorHostComponent) prerrequisitoEditorHost?: PrerrequisitoEditorHostComponent;

    private readonly destroy$ = new Subject<void>();
    private uidCounter: number = 0;
    readonly edicion = new EdicionDeCatalogo<RacialDetalle>({
        nombre: RACIAL,
        modo: () => this.modo,
        id: () => this.idRacial,
        obtener: (id) => this.racialSvc.getRacial(id),
        hidratar: (racial) => this.hidratarDesdeRacial(racial),
        foto: () => this.buildEditSnapshot(),
        destruir$: this.destroy$,
    });

    guardando: boolean = false;
    /** Los pasos del marco común de las inserciones; se puede saltar a cualquiera. */
    readonly pasos = ['Base', 'Rasgos', 'Progresión', 'Condicionales'];
    private static readonly PASO_BASE = 0;
    private static readonly PASO_PROGRESION = 2;
    private static readonly PASO_CONDICIONALES = 3;
    pasoActual = 0;
    puedeCrear: boolean = false;
    puedeActualizar: boolean = false;
    dotes: Dote[] = [];
    habilidadesBase: HabilidadBasicaDetalle[] = [];
    habilidadesCustom: HabilidadBasicaDetalle[] = [];
    conjuros: Conjuro[] = [];
    razasCatalogo: PrerequisiteCatalogItem[] = [];
    doteRows: DoteRow[] = [];
    habilidadesBaseRows: HabilidadBaseRow[] = [];
    habilidadesCustomRows: HabilidadCustomRow[] = [];
    caracteristicasRows: CaracteristicaRow[] = [];
    salvacionesRows: SalvacionRow[] = [];
    sortilegasRows: SortilegaRow[] = [];
    ataquesRows: AtaqueRow[] = [];
    prerrequisitosSeleccionados: RacialPrerequisiteType[] = [];
    prerrequisitosRows: PrerequisiteRowModel[] = [];
    /** Lo que el rasgo da o cambia a N DG o a nivel N (`progresion[]`). */
    progresionRows: FilaProgresionRacial[] = [];
    /** Lo que suma solo en un caso (`bonificadores_condicionales[]`). */
    bonificadoresRows: FilaBonificadorRacial[] = [];
    /** El error de la comprobación de antes de mandar, en su tarjeta. */
    errorProgresion: string | null = null;
    errorBonificadores: string | null = null;
    errorCuentaComo: string | null = null;
    /** Las razas y los tipos como los que cuenta quien tiene el rasgo (`cuenta_como[]`), en su orden. */
    cuentaComoRows: FilaCuentaComo[] = [];
    /** Las resistencias a la energía que da el rasgo (`resistencias_energia`, con «Se suma»; tanda 8x). */
    resistenciasEnergia: FilaResistenciaEnergia[] = [];
    errorResistenciasEnergia: string | null = null;
    /** La resistencia a conjuros que da, como dato (`rc_formulas`); el texto es su descripción. */
    rcFormulas: FilaRcFormulario[] = [];
    errorRcFormulas: string | null = null;
    /** Las energías a las que hace vulnerable e inmune (`vulnerabilidades_energia` e `inmunidades_energia`; tanda 9). */
    efectosEnergia: EfectosEnergiaDelFormulario = efectosEnergiaVacios();
    racialesOpciones: OpcionCatalogo[] = [];
    tiposDoteOpciones: OpcionCatalogo[] = [];
    maniobrabilidades: OpcionCatalogo[] = [];
    objetivos: EquipoObjetivoModificador[] = [];
    tiposBonificador: EquipoRef[] = [];
    tiposCriaturaOpciones: OpcionCatalogo[] = [];
    subtiposOpciones: OpcionCatalogo[] = [];
    readonly medidasProgresion = MEDIDAS_PROGRESION;
    readonly velocidadesProgresion = VELOCIDADES_PROGRESION;
    readonly catalogosContra = CATALOGOS_CONTRA;
    readonly catalogosCuentaComo = CATALOGOS_CUENTA_COMO;
    readonly maximoGrupoOpcional = MAXIMO_GRUPO_OPCIONAL;
    readonly maximoAlternativa = MAXIMO_ALTERNATIVA;
    customModalAbierto = false;
    customModalModo: 'crear' | 'editar' = 'crear';
    customModalRowUid = '';
    customModalHabilidad: HabilidadBasicaDetalle | null = null;

    readonly caracteristicasCatalogo: PrerequisiteCatalogItem[] = [...CATALOGO_CARACTERISTICAS];
    readonly salvacionesCatalogo: NombreIdItem[] = [
        { Id: 1, Nombre: 'Completa (+2 a +12)' },
        { Id: 2, Nombre: 'Corta (+0 a +6)' },
    ];
    readonly tiposPrerrequisito = getPrerequisiteTypeOptions<RacialPrerequisiteType>(
        (type) => type === 'raza' || type === 'caracteristica'
    );
    readonly prerrequisitosCatalogContext: PrerequisiteCatalogContext = {
        getCatalog: (type) => this.getCatalogoPrerrequisito(type),
        getCatalogName: (type, id) => this.getNombreCatalogoPrerrequisito(type, id),
        getDoteExtraOptions: () => [],
        dotePermiteExtra: () => false,
        getGlobalExtraOptions: () => [],
        habilidadPermiteExtra: () => false,
        especialPermiteExtra: () => false,
    };
    readonly ensurePrerequisiteCatalogs = async (_types: PrerequisiteType[]) => undefined;

    /** Lo que traía el rasgo cargado: con algo, el cuerpo manda el campo siempre, para poder quitarlo. */
    private energiaElegidaCargada = false;
    private reduccionDanoCargada = false;
    private armaduraNaturalCargada = false;
    private resistenciaConjurosCargada = false;

    readonly form = this.fb.group({
        nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
        descripcion: ['', [Validators.maxLength(5000)]],
        oficial: [true],
        /** La característica de su CD (10 + ½ DG raciales + su modificador); 0, ninguna. */
        id_caracteristica_cd: [0],
        /** Si esa CD cuenta todos los DG del personaje y no solo los raciales (el aliento del aspecto del corazón). */
        cd_dg_totales: [false],
        /** Lo que se suma además a esa CD: el bonificador racial de su texto (el veneno del diablillo, +2); 0, ninguno. */
        cd_bonificador: [0, [Validators.min(-20), Validators.max(20), Validators.pattern(/^-?\d+$/)]],
        /** Los puntos de poder que da a la reserva y los que da por cada nivel de personaje (el kalashtar, 1); 0, ninguno. */
        puntos_poder: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        puntos_poder_por_nivel: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        /** Lo que suma a la armadura natural que ya tenga; 0, nada. */
        armadura_natural: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]],
        /** Su energía es la de la resistencia a la energía de otro de sus rasgos (el rayo de la dromita; tanda 8z). */
        energia_elegida: [false],
        /** La reducción del daño que da («10/mágica», la aptitud demoníaca del fey'ri); vacía, ninguna. */
        reduccion_dano: ['', [Validators.maxLength(100)]],
        resistencia_conjuros: ['', [Validators.maxLength(100)]],
    });

    constructor(
        private fb: FormBuilder,
        private userSvc: UserService,
        private racialSvc: RacialService,
        private doteSvc: DoteService,
        private habilidadSvc: HabilidadService,
        private conjuroSvc: ConjuroService,
        private razaSvc: RazaService,
        private prerrequisitosTiposSvc: PrerrequisitosTiposService,
        private equipoSvc: EquipoService,
        private razaCatalogosSvc: RazaCatalogosService,
        private tipoCriaturaSvc: TipoCriaturaService,
        private subtipoSvc: SubtipoService,
    ) { }

    ngOnInit(): void {
        void this.prerrequisitosTiposSvc.cargar();
        this.resetFilas();
        this.actualizarPermisos();
        this.userSvc.acl$
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.actualizarPermisos());
        this.userSvc.isLoggedIn$
            .pipe(takeUntil(this.destroy$))
            .subscribe(() => this.actualizarPermisos());
        this.cargarCatalogos();
        this.edicion.cargarSiHaceFalta();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['modo'] || changes['idRacial'])
            this.edicion.cargarSiHaceFalta();
    }

    get nombreControl() {
        return this.form.controls.nombre;
    }

    get descripcionControl() {
        return this.form.controls.descripcion;
    }

    get creacionBloqueada(): boolean {
        return this.guardando || this.cargandoEdicion || !this.puedeGuardar;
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

    get etiquetaAccionPrincipal(): string {
        return this.edicion.textoAccion(this.guardando);
    }

    get isDirty(): boolean {
        return this.edicion.hayCambios;
    }

    async guardarRacial(): Promise<void> {
        if (!this.puedeGuardar) {
            await avisarSinPermisos(this.userSvc.getPermissionDeniedMessage());
            return;
        }

        this.form.markAllAsTouched();
        if (this.form.invalid)
            return;

        if (arePrerequisitesIncomplete(this.prerrequisitosRows, this.prerrequisitosSeleccionados)) {
            await Swal.fire({
                icon: 'warning',
                title: 'Prerrequisitos incompletos',
                text: 'Configura todos los prerrequisitos marcados antes de crear el racial.',
                showConfirmButton: true,
            });
            return;
        }

        if (this.comprobarListas())
            return;

        const payload = this.construirPayload();
        this.guardando = true;
        try {
            if (this.esModoEdicion) {
                const idRacial = this.edicion.id;
                if (idRacial <= 0)
                    throw new Error('No se encontró un id de racial válido para editar.');

                const response = await this.racialSvc.actualizarRacial(idRacial, payload as RacialUpdateRequest);
                const racialActualizado = await firstValueFrom(this.racialSvc.getRacial(response.idRacial).pipe(take(1)));
                await avisarGuardado(RACIAL, true, response.message);
                this.hidratarDesdeRacial(racialActualizado);
                this.racialActualizado.emit(racialActualizado);
                this.cerrar.emit();
            } else {
                const tienePrerrequisitoRaza = (payload.prerrequisitos?.raza?.length ?? 0) > 0;
                const prerrequisitoRazaEnCreacion = this.tienePrerrequisitoRazaEnCreacion();
                const response = await this.racialSvc.crearRacial(payload);
                await avisarGuardado(RACIAL, false, response.message);
                this.racialCreado.emit({
                    idRacial: response.idRacial,
                    nombre: response.racial.Nombre,
                    racial: response.racial,
                    tienePrerrequisitoRaza,
                    prerrequisitoRazaEnCreacion,
                });
                this.resetFormulario();
            }
        } catch (error: any) {
            await avisarErrorAlGuardar(RACIAL, this.esModoEdicion, error);
        } finally {
            this.guardando = false;
        }
    }

    async crearRacial(): Promise<void> {
        await this.guardarRacial();
    }

    cancelar(): void {
        this.cerrar.emit();
    }

    toggleOficial(): void {
        alternarControl(this.form.controls.oficial);
    }

    toggleCdDgTotales(): void {
        alternarControl(this.form.controls.cd_dg_totales);
    }

    toggleEnergiaElegida(): void {
        alternarControl(this.form.controls.energia_elegida);
    }

    /** Al quitar la característica de la CD (lo elige quien edita), la CD deja de contar todos los DG y de llevar bonificador. */
    alCambiarCaracteristicaCd(): void {
        if (toInt(this.form.controls.id_caracteristica_cd.value) <= 0) {
            this.form.controls.cd_dg_totales.setValue(false);
            this.form.controls.cd_bonificador.setValue(0);
        }
    }

    /** La CD como la lee el detalle del racial, o que no tiene. */
    get textoCd(): string {
        const id = toInt(this.form.controls.id_caracteristica_cd.value);
        const caracteristica = this.caracteristicasCatalogo.find((item) => item.id === id);
        const texto = textoCdRacial({
            Caracteristica_cd: caracteristica ? { Id: id, Nombre: caracteristica.nombre } : null,
            Cd_dg_totales: this.form.controls.cd_dg_totales.value === true,
            Cd_bonificador: toInt(this.form.controls.cd_bonificador.value),
        });
        return texto ? `La CD: ${texto}.` : 'Sin CD: la aptitud no pide salvación.';
    }

    /** El chip de la CD con todos los DG sale con una característica de la CD (o si ya lo tenía, para no esconderlo). */
    get muestraCdDgTotales(): boolean {
        return toInt(this.form.controls.id_caracteristica_cd.value) > 0 || this.form.controls.cd_dg_totales.value === true;
    }

    /** El bonificador de la CD sale con una característica de la CD (o si ya lo tenía, para no esconderlo). */
    get muestraCdBonificador(): boolean {
        return toInt(this.form.controls.id_caracteristica_cd.value) > 0 || toInt(this.form.controls.cd_bonificador.value) !== 0;
    }

    filasCuentaComo(catalogo: CatalogoCuentaComo): FilaCuentaComo[] {
        return this.cuentaComoRows.filter((fila) => fila.catalogo === catalogo);
    }

    opcionesCuentaComo(catalogo: CatalogoCuentaComo): OpcionCatalogo[] {
        return catalogo === 'raza' ? this.razasCatalogo : this.tiposCriaturaOpciones;
    }

    /** Añade al final (las filas van en el orden en que se guardan) la raza o el tipo elegido, si no estaba. */
    anadirCuentaComo(catalogo: CatalogoCuentaComo, id: number): void {
        const opcion = this.opcionesCuentaComo(catalogo).find((item) => item.id === id);
        if (!opcion || this.cuentaComoRows.some((fila) => fila.catalogo === catalogo && fila.id === id))
            return;
        this.cuentaComoRows = [...this.cuentaComoRows, filaCuentaComo(catalogo, opcion.id, opcion.nombre)];
        this.errorCuentaComo = null;
    }

    quitarCuentaComo(fila: { uid?: string; }): void {
        this.cuentaComoRows = this.cuentaComoRows.filter((item) => item.uid !== fila.uid);
        this.errorCuentaComo = null;
    }

    cambiarResistenciasEnergia(filas: FilaResistenciaEnergia[]): void {
        this.resistenciasEnergia = filas;
        this.errorResistenciasEnergia = null;
    }

    cambiarRcFormulas(filas: FilaRcFormulario[]): void {
        this.rcFormulas = filas;
        this.errorRcFormulas = null;
    }

    cambiarEfectosEnergia(efectos: EfectosEnergiaDelFormulario): void {
        this.efectosEnergia = efectos;
    }

    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return this.edicion.confirmarSalida();
    }

    agregarDote(): void {
        this.doteRows = [...this.doteRows, this.crearDoteRow()];
    }

    quitarDote(index: number): void {
        this.doteRows = quitarFila(this.doteRows, index, () => this.crearDoteRow());
    }

    seleccionarDote(index: number, id: number): void {
        const dote = this.buscarPorId(this.dotes, id);
        this.doteRows = this.doteRows.map((row, rowIndex) => {
            if (rowIndex !== index)
                return row;
            return {
                ...row,
                id_dote: dote?.Id ?? 0,
                busqueda: dote?.Nombre ?? '',
                id_extra: 0,
                extraBusqueda: '',
            };
        });
    }

    seleccionarExtraDote(index: number, id: number): void {
        const row = this.doteRows[index];
        const extra = this.getDoteExtras(row).find((item) => item.Id_extra === Number(id));
        this.doteRows = this.doteRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_extra: extra?.Id_extra ?? 0, extraBusqueda: extra?.Extra ?? '' }
            : item);
    }

    agregarHabilidadBase(): void {
        this.habilidadesBaseRows = [...this.habilidadesBaseRows, this.crearHabilidadBaseRow()];
    }

    quitarHabilidadBase(index: number): void {
        this.habilidadesBaseRows = quitarFila(this.habilidadesBaseRows, index, () => this.crearHabilidadBaseRow());
    }

    seleccionarHabilidadBase(index: number, id: number): void {
        const habilidad = this.buscarHabilidad(this.habilidadesBase, id);
        this.habilidadesBaseRows = this.habilidadesBaseRows.map((row, rowIndex) => rowIndex === index
            ? { ...row, id_habilidad: habilidad?.Id_habilidad ?? 0, busqueda: habilidad?.Nombre ?? '', id_extra: this.idExtraInicial(habilidad), extraBusqueda: '' }
            : row);
    }

    seleccionarExtraHabilidadBase(index: number, id: number): void {
        const row = this.habilidadesBaseRows[index];
        const extra = this.getHabilidadBaseExtras(row).find((item) => item.Id_extra === Number(id));
        this.habilidadesBaseRows = this.habilidadesBaseRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_extra: extra?.Id_extra ?? ID_EXTRA_HABILIDAD_ELEGIR, extraBusqueda: extra?.Extra ?? '' }
            : item);
    }

    agregarHabilidadCustom(): void {
        this.habilidadesCustomRows = [...this.habilidadesCustomRows, this.crearHabilidadCustomRow()];
    }

    abrirCrearCustom(): void {
        this.customModalModo = 'crear';
        this.customModalRowUid = '';
        this.customModalHabilidad = null;
        this.customModalAbierto = true;
    }

    abrirEditarCustom(row: HabilidadCustomRow): void {
        if (Number(row.id_habilidad) <= 0)
            return;
        const habilidad = this.buscarHabilidad(this.habilidadesCustom, row.id_habilidad);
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

    onHabilidadCustomGuardada(habilidad: HabilidadBasicaDetalle): void {
        this.upsertHabilidadCustom(habilidad);
        const targetUid = this.customModalRowUid;
        if (targetUid) {
            this.habilidadesCustomRows = this.habilidadesCustomRows.map((row) => row.uid === targetUid
                ? { ...row, id_habilidad: habilidad.Id_habilidad, busqueda: habilidad.Nombre, id_extra: this.idExtraInicial(habilidad), extraBusqueda: '' }
                : row);
        } else {
            const empty = this.habilidadesCustomRows.find((row) => Number(row.id_habilidad) <= 0);
            if (empty)
                this.habilidadesCustomRows = this.habilidadesCustomRows.map((row) => row.uid === empty.uid
                    ? { ...row, id_habilidad: habilidad.Id_habilidad, busqueda: habilidad.Nombre, id_extra: this.idExtraInicial(habilidad), extraBusqueda: '' }
                    : row);
            else
                this.habilidadesCustomRows = [...this.habilidadesCustomRows, { ...this.crearHabilidadCustomRow(), id_habilidad: habilidad.Id_habilidad, busqueda: habilidad.Nombre }];
        }
        this.cerrarCustomModal();
    }

    quitarHabilidadCustom(index: number): void {
        this.habilidadesCustomRows = quitarFila(this.habilidadesCustomRows, index, () => this.crearHabilidadCustomRow());
    }

    seleccionarHabilidadCustom(index: number, id: number): void {
        const habilidad = this.buscarHabilidad(this.habilidadesCustom, id);
        this.habilidadesCustomRows = this.habilidadesCustomRows.map((row, rowIndex) => rowIndex === index
            ? { ...row, id_habilidad: habilidad?.Id_habilidad ?? 0, busqueda: habilidad?.Nombre ?? '', id_extra: this.idExtraInicial(habilidad), extraBusqueda: '' }
            : row);
    }

    seleccionarExtraHabilidadCustom(index: number, id: number): void {
        const row = this.habilidadesCustomRows[index];
        const extra = this.getHabilidadCustomExtras(row).find((item) => item.Id_extra === Number(id));
        this.habilidadesCustomRows = this.habilidadesCustomRows.map((item, rowIndex) => rowIndex === index
            ? { ...item, id_extra: extra?.Id_extra ?? ID_EXTRA_HABILIDAD_ELEGIR, extraBusqueda: extra?.Extra ?? '' }
            : item);
    }

    agregarCaracteristica(): void {
        this.caracteristicasRows = [...this.caracteristicasRows, this.crearCaracteristicaRow()];
    }

    quitarCaracteristica(index: number): void {
        this.caracteristicasRows = quitarFila(this.caracteristicasRows, index, () => this.crearCaracteristicaRow());
    }

    agregarSalvacion(): void {
        this.salvacionesRows = [...this.salvacionesRows, this.crearSalvacionRow()];
    }

    quitarSalvacion(index: number): void {
        this.salvacionesRows = quitarFila(this.salvacionesRows, index, () => this.crearSalvacionRow());
    }

    agregarSortilega(): void {
        this.sortilegasRows = [...this.sortilegasRows, this.crearSortilegaRow()];
    }

    quitarSortilega(index: number): void {
        this.sortilegasRows = quitarFila(this.sortilegasRows, index, () => this.crearSortilegaRow());
    }

    seleccionarConjuro(index: number, id: number): void {
        const conjuro = this.buscarPorId(this.conjuros, id);
        this.sortilegasRows = this.sortilegasRows.map((row, rowIndex) => rowIndex === index
            ? { ...row, id_conjuro: conjuro?.Id ?? 0, busqueda: conjuro?.Nombre ?? '' }
            : row);
    }

    agregarAtaque(): void {
        this.ataquesRows = [...this.ataquesRows, this.crearAtaqueRow()];
    }

    quitarAtaque(index: number): void {
        this.ataquesRows = quitarFila(this.ataquesRows, index, () => this.crearAtaqueRow());
    }

    agregarProgresion(): void {
        this.progresionRows = [...this.progresionRows, filaProgresionVacia()];
        this.errorProgresion = null;
    }

    quitarProgresion(uid: string): void {
        this.progresionRows = this.progresionRows.filter((fila) => fila.uid !== uid);
        this.errorProgresion = null;
    }

    elegirRasgoProgresion(fila: FilaProgresionRacial, clave: 'id_racial_gana' | 'id_racial_sustituye', id: number | null): void {
        fila[clave] = id !== null && id > 0 ? id : null;
        this.errorProgresion = null;
    }

    /** Elegir o quitar el movimiento: sin él, no hay pies ni maniobrabilidad; la maniobrabilidad, solo al volar. */
    cambiarVelocidadProgresion(fila: FilaProgresionRacial): void {
        if (!fila.velocidad) {
            fila.pies = null;
            fila.se_suma = false;
            fila.pies_si_la_tiene = null;
        }
        if (!fila.velocidad || fila.velocidad === 'correr')
            fila.como_terrestre = false;
        if (fila.velocidad !== 'volar')
            fila.id_maniobrabilidad = null;
        this.errorProgresion = null;
    }

    resumenProgresion(fila: FilaProgresionRacial, indice: number): string {
        return resumenDeProgresion(fila, indice);
    }

    /** Los raciales que puede ganar o sustituir una fila (no el propio rasgo que se modifica). */
    get racialesParaProgresion(): OpcionCatalogo[] {
        const propio = this.esModoEdicion ? this.edicion.id : 0;
        return propio > 0 ? this.racialesOpciones.filter((item) => item.id !== propio) : this.racialesOpciones;
    }

    agregarBonificador(): void {
        this.bonificadoresRows = [...this.bonificadoresRows, filaBonificadorVacia()];
        this.errorBonificadores = null;
    }

    quitarBonificador(uid: string): void {
        this.bonificadoresRows = this.bonificadoresRows.filter((fila) => fila.uid !== uid);
        this.errorBonificadores = null;
    }

    /** Los objetivos que valen en un bonificador condicional (los de `Lista_del_rasgo` van en su lista) y el de la fila. */
    objetivosDeBonificador(fila: FilaBonificadorRacial): EquipoRef[] {
        return conOpcionDeLaFila(this.objetivos.filter((item) => item.Lista_del_rasgo === null || item.Id === fila.id_objetivo), fila.id_objetivo);
    }

    /** Las opciones de un selector con la de la fila si el catálogo no la lista (llega con el rasgo). */
    readonly opcionesCon = conOpcionDeLaFila;

    opcionesContra(catalogo: CatalogoContra): OpcionCatalogo[] {
        if (catalogo === 'tipo_criatura')
            return this.tiposCriaturaOpciones;
        if (catalogo === 'subtipo')
            return this.subtiposOpciones;
        return this.razasCatalogo.map((raza) => ({ id: raza.id, nombre: raza.nombre }));
    }

    idsContra(fila: FilaBonificadorRacial): number[] {
        return fila.contra.filter((c) => c.catalogo === fila.catalogoContra).map((c) => c.id);
    }

    anadirContra(fila: FilaBonificadorRacial, id: number): void {
        if (id < 0 || fila.contra.some((c) => c.catalogo === fila.catalogoContra && c.id === id))
            return;
        const nombre = nombreDeOpcion(this.opcionesContra(fila.catalogoContra), id);
        fila.contra = [...fila.contra, { catalogo: fila.catalogoContra, id, nombre }];
        this.errorBonificadores = null;
    }

    quitarContra(fila: FilaBonificadorRacial, indice: number): void {
        fila.contra = fila.contra.filter((_, i) => i !== indice);
        this.errorBonificadores = null;
    }

    nombreCatalogoContra(catalogo: CatalogoContra): string {
        return CATALOGOS_CONTRA.find((item) => item.clave === catalogo)?.nombre ?? catalogo;
    }

    /** Si el objetivo de la fila pide una característica (`Caracteristica_en_el_rasgo`: las pruebas de característica). */
    pideCaracteristica(fila: FilaBonificadorRacial): boolean {
        return this.objetivos.some((item) => item.Id === fila.id_objetivo && item.Caracteristica_en_el_rasgo);
    }

    /** Al cambiar a qué se aplica: un objetivo que no pide característica no la lleva (la API la rechazaría). */
    cambiarObjetivoBonificador(fila: FilaBonificadorRacial): void {
        if (!this.pideCaracteristica(fila))
            fila.id_caracteristica = null;
        this.errorBonificadores = null;
    }

    /** La cantidad sigue la cifra del rasgo (la que le da su progresión: el sigilo de poder, +2 desde nivel 2). */
    alternarCantidadDelValor(fila: FilaBonificadorRacial): void {
        fila.cantidad_del_valor = !fila.cantidad_del_valor;
        this.errorBonificadores = null;
    }

    /** «1 · Ataque +1 (racial)», el resumen de un bonificador en su cabecera (`resumenDeModificador`, el de los dos editores). */
    resumenBonificador(fila: FilaBonificadorRacial, indice: number): string {
        const de = this.caracteristicasCatalogo.find((item) => item.id === fila.id_caracteristica)?.nombre ?? null;
        return resumenDeModificador(this.objetivos, this.tiposBonificador,
            { id_objetivo: fila.id_objetivo, id_tipo_bonificador: fila.id_tipo_bonificador, cifra: fila.cantidad, de }, indice);
    }

    /** Los tipos que valen con el objetivo de la fila (no la «Mejora» a la CA) y el de la fila. */
    tiposDeBonificador(fila: FilaBonificadorRacial): EquipoRef[] {
        return tiposDeLaFila(this.tiposBonificador, this.objetivos, fila.id_objetivo, fila.id_tipo_bonificador);
    }

    /** No pasa de los DG del personaje (krau, al nivel de lanzador). */
    alternarTopeDg(fila: FilaBonificadorRacial): void {
        fila.tope_dg = !fila.tope_dg;
        this.errorBonificadores = null;
    }

    /** Si el catálogo ya trae la opción de la fila (si no, se enseña con su id para no perderla). */
    opcionEsta(opciones: readonly OpcionCatalogo[], id: number): boolean {
        return opciones.some((opcion) => opcion.id === id);
    }

    limpiarErrorBonificadores(): void {
        this.errorBonificadores = null;
    }

    limpiarErrorProgresion(): void {
        this.errorProgresion = null;
    }

    /**
     * Lo que la API rechazaría de la progresión, de los bonificadores o del «cuenta como»: lo enseña en su tarjeta y salta
     * a su paso.
     */
    private comprobarListas(): boolean {
        const idRacial = this.esModoEdicion ? this.edicion.id : null;
        const fallo = falloDeListasDelRacial(
            { progresion: this.progresionRows, bonificadores: this.bonificadoresRows, cuentaComo: this.cuentaComoRows },
            idRacial, this.objetivos);
        this.errorProgresion = fallo?.lista === 'progresion' ? fallo.mensaje : null;
        this.errorBonificadores = fallo?.lista === 'bonificadores' ? fallo.mensaje : null;
        this.errorCuentaComo = fallo?.lista === 'cuentaComo' ? fallo.mensaje : null;
        // Las resistencias a la energía, como las comprueba la API (tanda 8x).
        this.errorResistenciasEnergia = problemaDeResistenciasEnergia(this.resistenciasEnergia, false);
        this.errorRcFormulas = problemaDeRcFormulas(this.rcFormulas);
        // Con un problema, no se manda (antes devolvía `false` y se mandaba igual: lo rechazaba la API).
        if (this.errorResistenciasEnergia || this.errorRcFormulas) {
            this.pasoActual = NuevaRacialComponent.PASO_CONDICIONALES;
            return true;
        }
        // Una energía vulnerable e inmune a la vez: la API lo rechaza (tanda 9); el editor lo dice debajo.
        if (problemaDeEfectosEnergia(this.efectosEnergia)) {
            this.pasoActual = NuevaRacialComponent.PASO_CONDICIONALES;
            return true;
        }
        if (fallo)
            this.pasoActual = {
                progresion: NuevaRacialComponent.PASO_PROGRESION,
                bonificadores: NuevaRacialComponent.PASO_CONDICIONALES,
                cuentaComo: NuevaRacialComponent.PASO_BASE,
            }[fallo.lista];
        return fallo !== null;
    }

    async togglePrerrequisito(type: RacialPrerequisiteType, checked: boolean): Promise<void> {
        const set = new Set<RacialPrerequisiteType>(this.prerrequisitosSeleccionados);
        if (checked)
            set.add(type);
        else
            set.delete(type);

        const nextTypes = Array.from(set);
        if (this.prerrequisitoEditorHost) {
            await this.prerrequisitoEditorHost.prepareTypes(nextTypes);
            return;
        }
        this.prerrequisitosSeleccionados = nextTypes;
        this.prerrequisitosRows = syncPrerequisiteRows(this.prerrequisitosRows, nextTypes);
    }

    onPrerrequisitosSeleccionadosChange(types: PrerequisiteType[]): void {
        this.prerrequisitosSeleccionados = types.filter((type): type is RacialPrerequisiteType =>
            type === 'raza' || type === 'caracteristica'
        );
        this.prerrequisitosRows = this.prerrequisitosRows.filter((row) =>
            this.prerrequisitosSeleccionados.includes(row.tipo as RacialPrerequisiteType)
        );
    }

    onPrerrequisitosRowsChange(rows: PrerequisiteRowModel[]): void {
        this.prerrequisitosRows = rows.filter((row) =>
            row.tipo === 'raza' || row.tipo === 'caracteristica'
        );
    }

    isPrerrequisitoActivo(type: RacialPrerequisiteType): boolean {
        return this.prerrequisitosSeleccionados.includes(type);
    }

    getDotesFiltradas(row: DoteRow): Dote[] {
        return this.filtrarPorNombre(this.dotes, row.busqueda);
    }

    getDoteExtras(row: DoteRow): HabilidadExtraRef[] {
        const dote = this.buscarPorId(this.dotes, row.id_dote);
        if (!dote)
            return [];
        return [
            ...(dote.Extras_disponibles?.Armas ?? []).map((item) => ({ Id_extra: item.Id, Extra: item.Nombre, Descripcion: '' })),
            ...(dote.Extras_disponibles?.Armaduras ?? []).map((item) => ({ Id_extra: item.Id, Extra: item.Nombre, Descripcion: '' })),
            ...(dote.Extras_disponibles?.Escuelas ?? []).map((item) => ({ Id_extra: item.Id, Extra: item.Nombre, Descripcion: '' })),
            ...(dote.Extras_disponibles?.Habilidades ?? []).map((item) => ({ Id_extra: item.Id, Extra: item.Nombre, Descripcion: '' })),
        ];
    }

    getDoteExtrasFiltrados(row: DoteRow): HabilidadExtraRef[] {
        return this.filtrarExtras(this.getDoteExtras(row), row.extraBusqueda);
    }

    getHabilidadesBaseFiltradas(row: HabilidadBaseRow): HabilidadBasicaDetalle[] {
        return this.filtrarHabilidades(this.habilidadesBase, row.busqueda);
    }

    getHabilidadesCustomFiltradas(row: HabilidadCustomRow): HabilidadBasicaDetalle[] {
        return this.filtrarHabilidades(this.habilidadesCustom, row.busqueda);
    }

    getHabilidadBaseExtras(row: HabilidadBaseRow): HabilidadExtraRef[] {
        return this.buscarHabilidad(this.habilidadesBase, row.id_habilidad)?.Extras ?? [];
    }

    getHabilidadCustomExtras(row: HabilidadCustomRow): HabilidadExtraRef[] {
        return this.buscarHabilidad(this.habilidadesCustom, row.id_habilidad)?.Extras ?? [];
    }

    getHabilidadBaseExtrasFiltradas(row: HabilidadBaseRow): HabilidadExtraRef[] {
        return this.filtrarExtras(this.getHabilidadBaseExtras(row), row.extraBusqueda);
    }

    getHabilidadCustomExtrasFiltradas(row: HabilidadCustomRow): HabilidadExtraRef[] {
        return this.filtrarExtras(this.getHabilidadCustomExtras(row), row.extraBusqueda);
    }

    getConjurosFiltrados(row: SortilegaRow): Conjuro[] {
        return this.filtrarPorNombre(this.conjuros, row.busqueda);
    }

    trackByUid(_: number, row: { uid: string; }): string {
        return row.uid;
    }

    trackById(_: number, item: { Id?: number; id?: number; Id_habilidad?: number; Id_extra?: number; }): number {
        return Number(item.Id ?? item.id ?? item.Id_habilidad ?? item.Id_extra ?? 0);
    }

    private cargarCatalogos(): void {
        this.doteSvc.getDotes()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (items) => {
                    this.dotes = this.ordenar(items);
                    this.tiposDoteOpciones = opcionesDeCatalogo(tiposDeDoteDelCatalogo(items).filter((tipo) => tipo.Id > 0));
                },
                error: () => this.dotes = [],
            });
        const cargar = cargadorDeCatalogos(this.destroy$);
        cargar(this.racialSvc.getRaciales(), (items) => this.racialesOpciones = opcionesDeCatalogo(items));
        cargar(this.razaCatalogosSvc.getManiobrabilidades(), (items) =>
            this.maniobrabilidades = opcionesPorId(opcionesDeCatalogo(items).filter((item) => item.id > 0)));
        cargar(this.equipoSvc.getCatalogos(), (catalogos) => {
            this.objetivos = catalogos?.Objetivos_modificador ?? [];
            this.tiposBonificador = catalogos?.Tipos_bonificador ?? [];
        });
        cargar(this.tipoCriaturaSvc.getTiposCriatura(), (items) => this.tiposCriaturaOpciones = opcionesDeCatalogo(items));
        cargar(this.subtipoSvc.getSubtipos(), (items) => this.subtiposOpciones = opcionesDeCatalogo(items));
        this.habilidadSvc.getHabilidades()
            .pipe(takeUntil(this.destroy$))
            .subscribe({ next: (items) => this.habilidadesBase = this.ordenarHabilidades(items), error: () => this.habilidadesBase = [] });
        this.habilidadSvc.getHabilidadesCustom()
            .pipe(takeUntil(this.destroy$))
            .subscribe({ next: (items) => this.habilidadesCustom = this.ordenarHabilidades(items), error: () => this.habilidadesCustom = [] });
        this.habilidadSvc.habilidadesCustomMutadas$
            .pipe(takeUntil(this.destroy$))
            .subscribe((habilidad) => this.upsertHabilidadCustom(habilidad));
        this.conjuroSvc.getConjuros()
            .pipe(takeUntil(this.destroy$))
            .subscribe({ next: (items) => this.conjuros = this.ordenar(items), error: () => this.conjuros = [] });
        this.razaSvc.getRazas()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (items) => this.razasCatalogo = this.ordenar(items).map((raza) => ({ id: raza.Id, nombre: raza.Nombre })),
                error: () => this.razasCatalogo = [],
            });
    }

    private hidratarDesdeRacial(racial: RacialDetalle): void {
        this.form.reset({
            nombre: this.texto(racial?.Nombre),
            descripcion: this.texto(racial?.Descripcion),
            oficial: racial?.Oficial !== false,
            id_caracteristica_cd: toInt(racial?.Caracteristica_cd?.Id),
            cd_dg_totales: racial?.Cd_dg_totales === true,
            cd_bonificador: toInt(racial?.Cd_bonificador),
            puntos_poder: toInt(racial?.Puntos_poder),
            puntos_poder_por_nivel: toInt(racial?.Puntos_poder_por_nivel),
            armadura_natural: toInt(racial?.Armadura_natural),
            energia_elegida: racial?.Energia_elegida === true,
            reduccion_dano: this.texto(racial?.Reduccion_dano),
            resistencia_conjuros: this.texto(racial?.Resistencia_conjuros),
        });
        this.energiaElegidaCargada = racial?.Energia_elegida === true;
        this.reduccionDanoCargada = this.texto(racial?.Reduccion_dano).length > 0;
        this.armaduraNaturalCargada = toInt(racial?.Armadura_natural) > 0;
        this.resistenciaConjurosCargada = this.texto(racial?.Resistencia_conjuros).length > 0;

        this.progresionRows = filasDeProgresion(racial);
        this.bonificadoresRows = filasDeBonificadores(racial);
        this.cuentaComoRows = filasDeCuentaComo(racial);
        this.resistenciasEnergia = filasDeResistenciasEnergia(racial?.Resistencias_energia);
        this.errorResistenciasEnergia = null;
        this.rcFormulas = filasDeRcFormulas(racial?.Rc_formulas);
        this.errorRcFormulas = null;
        this.efectosEnergia = efectosEnergiaDe(racial);
        this.errorProgresion = null;
        this.errorBonificadores = null;
        this.errorCuentaComo = null;
        this.doteRows = this.hidratarDotes(racial);
        this.habilidadesBaseRows = this.hidratarHabilidadesBase(racial);
        this.habilidadesCustomRows = this.hidratarHabilidadesCustom(racial);
        this.caracteristicasRows = this.hidratarCaracteristicas(racial);
        this.salvacionesRows = this.hidratarSalvaciones(racial);
        this.sortilegasRows = this.hidratarSortilegas(racial);
        this.ataquesRows = this.hidratarAtaques(racial);
        this.hidratarPrerrequisitos(racial);
        this.edicion.tomarPuntoDePartida();
    }

    private construirPayload(): RacialCreateRequest {
        const nombre = this.texto(this.form.value.nombre);
        const descripcion = this.texto(this.form.value.descripcion);
        const idCaracteristicaCd = toInt(this.form.value.id_caracteristica_cd);
        const energiaElegida = this.form.value.energia_elegida === true;
        const reduccionDano = this.texto(this.form.value.reduccion_dano);
        const armaduraNatural = toInt(this.form.value.armadura_natural);
        const resistenciaConjuros = this.texto(this.form.value.resistencia_conjuros);
        const payload: RacialCreateRequest = {
            racial: {
                nombre,
                ...(descripcion.length > 0 ? { descripcion } : {}),
                oficial: this.form.value.oficial === true,
                ...(idCaracteristicaCd > 0 ? { id_caracteristica_cd: idCaracteristicaCd } : {}),
                // Siempre: al modificar, sin él se conservaría el que había.
                cd_dg_totales: this.form.value.cd_dg_totales === true,
                cd_bonificador: toInt(this.form.value.cd_bonificador),
                puntos_poder: toInt(this.form.value.puntos_poder),
                puntos_poder_por_nivel: toInt(this.form.value.puntos_poder_por_nivel),
                // Con valor, ahora o al cargar (`false`, `null`): al modificar, sin ellos se conservarían los que había.
                ...(energiaElegida || this.energiaElegidaCargada ? { energia_elegida: energiaElegida } : {}),
                ...(armaduraNatural > 0 || this.armaduraNaturalCargada ? { armadura_natural: armaduraNatural } : {}),
                ...(reduccionDano.length > 0 || this.reduccionDanoCargada ? { reduccion_dano: reduccionDano || null } : {}),
                ...(resistenciaConjuros.length > 0 || this.resistenciaConjurosCargada ? { resistencia_conjuros: resistenciaConjuros || null } : {}),
            },
        };

        const dotes = this.construirDotesPayload();
        const habilidadesBase = this.construirHabilidadesBasePayload();
        const habilidadesCustom = this.construirHabilidadesCustomPayload();
        const caracteristicas = this.construirCaracteristicasPayload();
        const salvaciones = this.construirSalvacionesPayload();
        const sortilegas = this.construirSortilegasPayload();
        const ataques = this.construirAtaquesPayload();
        const prerrequisitos = this.construirPrerrequisitosPayload();

        if (dotes.length > 0)
            payload.dotes = dotes;
        if (habilidadesBase.length > 0 || habilidadesCustom.length > 0)
            payload.habilidades = {
                ...(habilidadesBase.length > 0 ? { base: habilidadesBase } : {}),
                ...(habilidadesCustom.length > 0 ? { custom: habilidadesCustom } : {}),
            };
        if (caracteristicas.length > 0)
            payload.caracteristicas = caracteristicas;
        if (salvaciones.length > 0)
            payload.salvaciones = salvaciones;
        if (sortilegas.length > 0)
            payload.sortilegas = sortilegas;
        if (ataques.length > 0)
            payload.ataques = ataques;
        if ((prerrequisitos.raza?.length ?? 0) > 0 || (prerrequisitos.caracteristica?.length ?? 0) > 0)
            payload.prerrequisitos = prerrequisitos;
        // Siempre: al modificar, la lista que se manda reemplaza a la que había (`[]`, ninguna).
        payload.progresion = cuerpoDeProgresion(this.progresionRows);
        payload.bonificadores_condicionales = cuerpoDeBonificadores(this.bonificadoresRows);
        payload.cuenta_como = cuerpoDeCuentaComo(this.cuentaComoRows);
        payload.resistencias_energia = cuerpoDeResistenciasEnergia(this.resistenciasEnergia, false, true);
        payload.rc_formulas = cuerpoDeRcFormulas(this.rcFormulas);
        Object.assign(payload, cuerpoDeEfectosEnergia(this.efectosEnergia));

        return payload;
    }

    private buildEditSnapshot(): string {
        return JSON.stringify(this.normalizarPayloadParaComparacion(this.construirPayload()));
    }

    private normalizarPayloadParaComparacion(payload: RacialCreateRequest): RacialCreateRequest {
        const normalizado: RacialCreateRequest = {
            racial: {
                nombre: this.texto(payload?.racial?.nombre),
                oficial: payload?.racial?.oficial === true,
                ...(this.texto(payload?.racial?.descripcion).length > 0
                    ? { descripcion: this.texto(payload?.racial?.descripcion) }
                    : {}),
                ...(payload?.racial?.id_caracteristica_cd ? { id_caracteristica_cd: payload.racial.id_caracteristica_cd } : {}),
                cd_dg_totales: payload?.racial?.cd_dg_totales === true,
                cd_bonificador: toInt(payload?.racial?.cd_bonificador),
                puntos_poder: toInt(payload?.racial?.puntos_poder),
                puntos_poder_por_nivel: toInt(payload?.racial?.puntos_poder_por_nivel),
                ...(payload?.racial?.energia_elegida !== undefined ? { energia_elegida: payload.racial.energia_elegida === true } : {}),
                ...(payload?.racial?.armadura_natural !== undefined ? { armadura_natural: toInt(payload.racial.armadura_natural) } : {}),
                ...(payload?.racial?.reduccion_dano !== undefined ? { reduccion_dano: this.texto(payload.racial.reduccion_dano) || null } : {}),
                ...(payload?.racial?.resistencia_conjuros !== undefined ? { resistencia_conjuros: this.texto(payload.racial.resistencia_conjuros) || null } : {}),
            },
            // En su orden: el de las filas es el de la progresión (y el de los bonificadores, el de la ficha; el del
            // «cuenta como», el que se guarda).
            progresion: payload.progresion ?? [],
            bonificadores_condicionales: payload.bonificadores_condicionales ?? [],
            cuenta_como: payload.cuenta_como ?? [],
            // Las resistencias y las energías a las que hace vulnerable o inmune (tanda 9: sin ellas, cambiarlas no
            // contaba como un cambio).
            resistencias_energia: payload.resistencias_energia ?? [],
            rc_formulas: payload.rc_formulas ?? [],
            vulnerabilidades_energia: [...(payload.vulnerabilidades_energia ?? [])].sort((a, b) => a - b),
            inmunidades_energia: [...(payload.inmunidades_energia ?? [])].sort((a, b) => a - b),
        };

        if ((payload.dotes?.length ?? 0) > 0) {
            normalizado.dotes = [...(payload.dotes ?? [])]
                .sort((a, b) => toInt(a.id_dote) - toInt(b.id_dote) || toInt(a.id_extra) - toInt(b.id_extra));
        }

        if ((payload.habilidades?.base?.length ?? 0) > 0 || (payload.habilidades?.custom?.length ?? 0) > 0) {
            normalizado.habilidades = {
                ...(payload.habilidades?.base?.length
                    ? {
                        base: [...payload.habilidades.base]
                            .sort((a, b) => toInt(a.id_habilidad) - toInt(b.id_habilidad) || toInt(a.id_extra) - toInt(b.id_extra)),
                    }
                    : {}),
                ...(payload.habilidades?.custom?.length
                    ? {
                        custom: [...payload.habilidades.custom]
                            .sort((a, b) => toInt(a.id_habilidad) - toInt(b.id_habilidad) || toInt(a.id_extra) - toInt(b.id_extra)),
                    }
                    : {}),
            };
        }

        if ((payload.caracteristicas?.length ?? 0) > 0) {
            normalizado.caracteristicas = [...(payload.caracteristicas ?? [])]
                .sort((a, b) => toInt(a.id_caracteristica) - toInt(b.id_caracteristica) || toInt(a.cantidad) - toInt(b.cantidad));
        }

        if ((payload.salvaciones?.length ?? 0) > 0) {
            normalizado.salvaciones = [...(payload.salvaciones ?? [])]
                .sort((a, b) => toInt(a.id_salvacion) - toInt(b.id_salvacion) || toInt(a.cantidad) - toInt(b.cantidad));
        }

        if ((payload.sortilegas?.length ?? 0) > 0) {
            normalizado.sortilegas = [...(payload.sortilegas ?? [])]
                .sort((a, b) => toInt(a.id_conjuro) - toInt(b.id_conjuro));
        }

        if ((payload.ataques?.length ?? 0) > 0) {
            normalizado.ataques = [...(payload.ataques ?? [])]
                .sort((a, b) => compararTexto(this.texto(a.descripcion), this.texto(b.descripcion)));
        }

        if ((payload.prerrequisitos?.raza?.length ?? 0) > 0 || (payload.prerrequisitos?.caracteristica?.length ?? 0) > 0) {
            normalizado.prerrequisitos = {
                ...(payload.prerrequisitos?.raza?.length
                    ? {
                        raza: [...payload.prerrequisitos.raza]
                            .sort((a, b) => toInt(a.id_raza) - toInt(b.id_raza)),
                    }
                    : {}),
                ...(payload.prerrequisitos?.caracteristica?.length
                    ? {
                        caracteristica: [...payload.prerrequisitos.caracteristica]
                            .sort((a, b) =>
                                toInt(a.id_caracteristica) - toInt(b.id_caracteristica)
                                || toInt(a.cantidad) - toInt(b.cantidad)
                                || toInt(a.opcional) - toInt(b.opcional)),
                    }
                    : {}),
            };
        }

        return normalizado;
    }

    private construirDotesPayload(): RacialCreateDote[] {
        return this.doteRows
            .filter((row) => toInt(row.id_dote) > 0)
            .map((row) => ({
                id_dote: toInt(row.id_dote),
                id_extra: toInt(row.id_extra) > 0 ? toInt(row.id_extra) : -1,
                otra_si_la_tiene: row.otra_si_la_tiene === true,
            }));
    }

    private construirHabilidadesBasePayload(): RacialCreateHabilidadBase[] {
        return this.habilidadesBaseRows
            .filter((row) => toInt(row.id_habilidad) > 0)
            .map((row) => ({
                id_habilidad: toInt(row.id_habilidad),
                rangos: toInt(row.rangos),
                ...(toInt(row.rangos_por_dg) > 0 ? { rangos_por_dg: toInt(row.rangos_por_dg) } : {}),
                id_extra: this.idExtraHabilidad(row.id_extra),
                se_considera_clasea: row.se_considera_clasea === true,
                // Sin condición, cuenta siempre (la API la guarda NULL).
                ...(this.texto(row.condicion).length > 0 ? { condicion: this.texto(row.condicion) } : {}),
                ...(row.se_suma ? { se_suma: true } : {}),
                ...(toInt(row.cada_niveles_de_clase) > 0 ? { cada_niveles_de_clase: toInt(row.cada_niveles_de_clase) } : {}),
            }));
    }

    private construirHabilidadesCustomPayload(): RacialCreateHabilidadCustom[] {
        return this.habilidadesCustomRows
            .filter((row) => toInt(row.id_habilidad) > 0)
            .map((row) => ({
                id_habilidad: toInt(row.id_habilidad),
                rangos: toInt(row.rangos),
                id_extra: this.idExtraHabilidad(row.id_extra),
                se_considera_clasea: row.se_considera_clasea === true,
            }));
    }

    private construirCaracteristicasPayload(): RacialCreateCaracteristica[] {
        return this.caracteristicasRows
            .filter((row) => toInt(row.id_caracteristica) > 0 && toInt(row.cantidad) !== 0)
            .map((row) => ({
                id_caracteristica: toInt(row.id_caracteristica),
                cantidad: toInt(row.cantidad),
            }));
    }

    private construirSalvacionesPayload(): RacialCreateSalvacion[] {
        return this.salvacionesRows
            .filter((row) => toInt(row.id_salvacion) > 0 && toInt(row.cantidad) !== 0)
            .map((row) => ({
                id_salvacion: toInt(row.id_salvacion),
                cantidad: toInt(row.cantidad),
                // Sin condición, cuenta siempre (NULL en la base, como el +1 del mediano).
                ...(this.texto(row.condicion).length > 0 ? { condicion: this.texto(row.condicion) } : {}),
            }));
    }

    private construirSortilegasPayload(): RacialCreateSortilega[] {
        return this.sortilegasRows
            .filter((row) => toInt(row.id_conjuro) > 0)
            .map((row) => ({
                id_conjuro: toInt(row.id_conjuro),
                nivel_lanzador: this.texto(row.nivel_lanzador, NIVEL_LANZADOR_INICIAL),
                usos_diarios: this.texto(row.usos_diarios, USOS_SORTILEGA_INICIALES),
            }));
    }

    private construirAtaquesPayload(): RacialCreateAtaque[] {
        return this.ataquesRows
            .map((row) => this.texto(row.descripcion))
            .filter((descripcion) => descripcion.length > 0)
            .map((descripcion) => ({ descripcion }));
    }

    private construirPrerrequisitosPayload(): RacialCreatePrerequisitos {
        const prerrequisitos: RacialCreatePrerequisitos = {};
        const tiposActivos = new Set(this.prerrequisitosSeleccionados);
        this.prerrequisitosRows
            .filter((row) => tiposActivos.has(row.tipo as RacialPrerequisiteType))
            .forEach((row) => {
                if (row.tipo === 'raza') {
                    const idRaza = toInt(row.id);
                    if (idRaza === RAZA_EN_CREACION_PREREQ_ID)
                        return;
                    if (idRaza > 0)
                        prerrequisitos.raza = [...(prerrequisitos.raza ?? []), { id_raza: idRaza }];
                    return;
                }

                if (row.tipo === 'caracteristica') {
                    const idCaracteristica = toInt(row.id);
                    const cantidad = toInt(row.valor);
                    if (idCaracteristica > 0 && cantidad > 0) {
                        const opcional = toInt(row.opcional);
                        prerrequisitos.caracteristica = [
                            ...(prerrequisitos.caracteristica ?? []),
                            {
                                id_caracteristica: idCaracteristica,
                                cantidad,
                                ...(opcional > 0 ? { opcional } : {}),
                            },
                        ];
                    }
                }
            });
        return prerrequisitos;
    }

    private resetFormulario(): void {
        this.form.reset({
            nombre: '', descripcion: '', oficial: true, id_caracteristica_cd: 0, cd_dg_totales: false, cd_bonificador: 0,
            puntos_poder: 0, puntos_poder_por_nivel: 0, armadura_natural: 0,
            energia_elegida: false, reduccion_dano: '', resistencia_conjuros: '',
        });
        this.energiaElegidaCargada = false;
        this.reduccionDanoCargada = false;
        this.armaduraNaturalCargada = false;
        this.resistenciaConjurosCargada = false;
        this.resetFilas();
        this.edicion.olvidar();
    }

    private resetFilas(): void {
        this.doteRows = [this.crearDoteRow()];
        this.habilidadesBaseRows = [this.crearHabilidadBaseRow()];
        this.habilidadesCustomRows = [this.crearHabilidadCustomRow()];
        this.caracteristicasRows = [this.crearCaracteristicaRow()];
        this.salvacionesRows = [this.crearSalvacionRow()];
        this.sortilegasRows = [this.crearSortilegaRow()];
        this.ataquesRows = [this.crearAtaqueRow()];
        this.prerrequisitosSeleccionados = [];
        this.prerrequisitosRows = [];
        this.progresionRows = [];
        this.bonificadoresRows = [];
        this.cuentaComoRows = [];
        this.resistenciasEnergia = [];
        this.errorResistenciasEnergia = null;
        this.rcFormulas = [];
        this.errorRcFormulas = null;
        this.efectosEnergia = efectosEnergiaVacios();
        this.errorProgresion = null;
        this.errorBonificadores = null;
        this.errorCuentaComo = null;
    }

    private actualizarPermisos(): void {
        // Modificar pide en la API el mismo permiso que crear (`docs/publica/CATALOGOS_ALTA_Y_EDICION_FRONT.md`).
        this.puedeCrear = puedeGestionarCatalogo(this.userSvc, 'raciales');
        this.puedeActualizar = this.puedeCrear;
    }

    private getCatalogoPrerrequisito(type: PrerequisiteType): PrerequisiteCatalogItem[] {
        if (type === 'raza')
            return this.getRazasCatalogoPrerrequisito();
        if (type === 'caracteristica')
            return this.caracteristicasCatalogo;
        return [];
    }

    private getNombreCatalogoPrerrequisito(type: PrerequisiteType, id: number): string {
        if (type === 'raza' && toInt(id) === RAZA_EN_CREACION_PREREQ_ID)
            return RAZA_EN_CREACION_PREREQ_LABEL;
        return findCatalogName(type, id, this.getCatalogoPrerrequisito(type));
    }

    private getRazasCatalogoPrerrequisito(): PrerequisiteCatalogItem[] {
        if (!this.permitirRazaEnCreacionPrerrequisito)
            return this.razasCatalogo;
        return [
            { id: RAZA_EN_CREACION_PREREQ_ID, nombre: RAZA_EN_CREACION_PREREQ_LABEL },
            ...this.razasCatalogo,
        ];
    }

    private tienePrerrequisitoRazaEnCreacion(): boolean {
        if (!this.permitirRazaEnCreacionPrerrequisito || !this.prerrequisitosSeleccionados.includes('raza'))
            return false;
        return this.prerrequisitosRows.some((row) =>
            row.tipo === 'raza' && toInt(row.id) === RAZA_EN_CREACION_PREREQ_ID
        );
    }

    private hidratarDotes(racial: RacialDetalle): DoteRow[] {
        const rows = (racial?.Dotes ?? []).map((item) => ({
            uid: this.uid(),
            id_dote: toInt(this.pick(item, 'Id_dote', 'id_dote', 'id', 'Id')),
            id_extra: toInt(this.pick(item, 'Id_extra', 'id_extra', 'i_ex', 'ie')),
            otra_si_la_tiene: item?.Otra_si_la_tiene === true,
            busqueda: this.texto(this.pick(item, 'Dote', 'dote', 'Nombre', 'nombre')),
            extraBusqueda: this.texto(this.pick(item, 'Extra', 'extra', 'x')),
        }));
        return rows.length > 0 ? rows : [this.crearDoteRow()];
    }

    private hidratarHabilidadesBase(racial: RacialDetalle): HabilidadBaseRow[] {
        const rows = (racial?.Habilidades?.Base ?? []).map((item) => ({
            uid: this.uid(),
            id_habilidad: toInt(this.pick(item, 'Id_habilidad', 'id_habilidad', 'id_h', 'ih', 'Id', 'id')),
            rangos: toInt(this.pick(item, 'Rangos', 'rangos', 'Cantidad', 'cantidad', 'r')),
            rangos_por_dg: Math.max(0, toInt(this.pick(item, 'Rangos_por_dg', 'rangos_por_dg'))),
            id_extra: toInt(this.pick(item, 'Id_extra', 'id_extra', 'i_ex', 'ie'), ID_EXTRA_HABILIDAD_SIN_EXTRA),
            se_considera_clasea: toBoolean(this.pick(item, 'Se_considera_clasea', 'se_considera_clasea', 'Clasea', 'clasea', 'sc')),
            condicion: this.texto(this.pick(item, 'Condicion', 'condicion', 'c')),
            se_suma: item?.['Se_suma'] === true,
            cada_niveles_de_clase: toInt(item?.['Cada_niveles_de_clase']),
            busqueda: this.texto(this.pick(item, 'Habilidad', 'habilidad', 'Nombre', 'nombre', 'n')),
            extraBusqueda: this.texto(this.pick(item, 'Extra', 'extra', 'x')),
        }));
        return rows.length > 0 ? rows : [this.crearHabilidadBaseRow()];
    }

    private hidratarHabilidadesCustom(racial: RacialDetalle): HabilidadCustomRow[] {
        const rows = (racial?.Habilidades?.Custom ?? []).map((item) => ({
            uid: this.uid(),
            id_habilidad: toInt(this.pick(item, 'Id_habilidad', 'id_habilidad', 'id_h', 'ih', 'Id', 'id')),
            rangos: toInt(this.pick(item, 'Rangos', 'rangos', 'Cantidad', 'cantidad', 'r')),
            id_extra: toInt(this.pick(item, 'Id_extra', 'id_extra', 'i_ex', 'ie'), ID_EXTRA_HABILIDAD_SIN_EXTRA),
            se_considera_clasea: toBoolean(this.pick(item, 'Se_considera_clasea', 'se_considera_clasea', 'Clasea', 'clasea', 'sc')),
            busqueda: this.texto(this.pick(item, 'Habilidad', 'habilidad', 'Nombre', 'nombre', 'n')),
            extraBusqueda: this.texto(this.pick(item, 'Extra', 'extra', 'x')),
        }));
        return rows.length > 0 ? rows : [this.crearHabilidadCustomRow()];
    }

    private hidratarCaracteristicas(racial: RacialDetalle): CaracteristicaRow[] {
        const rows = (racial?.Caracteristicas ?? []).map((item) => ({
            uid: this.uid(),
            id_caracteristica: toInt(this.pick(item, 'Id_caracteristica', 'id_caracteristica', 'Id', 'id')),
            cantidad: toInt(this.pick(item, 'Cantidad', 'cantidad', 'c')),
        }));
        return rows.length > 0 ? rows : [this.crearCaracteristicaRow()];
    }

    private hidratarSalvaciones(racial: RacialDetalle): SalvacionRow[] {
        const rows = (racial?.Salvaciones ?? []).map((item) => ({
            uid: this.uid(),
            id_salvacion: toInt(this.pick(item, 'Id_salvacion', 'id_salvacion', 'Id', 'id')),
            cantidad: toInt(this.pick(item, 'Cantidad', 'cantidad', 'c')),
            condicion: this.texto(this.pick(item, 'Condicion', 'condicion', 'd')),
        }));
        return rows.length > 0 ? rows : [this.crearSalvacionRow()];
    }

    private hidratarSortilegas(racial: RacialDetalle): SortilegaRow[] {
        const rows = (racial?.Sortilegas ?? []).map((item) => ({
            uid: this.uid(),
            id_conjuro: toInt(item?.Conjuro?.Id ?? this.pick(item, 'Id_conjuro', 'id_conjuro', 'Id', 'id')),
            nivel_lanzador: this.texto(this.pick(item, 'Nivel_lanzador', 'nivel_lanzador', 'nl'), NIVEL_LANZADOR_INICIAL),
            usos_diarios: this.texto(this.pick(item, 'Usos_diarios', 'usos_diarios', 'ud'), USOS_SORTILEGA_INICIALES),
            busqueda: this.texto(item?.Conjuro?.Nombre ?? this.pick(item, 'Conjuro', 'conjuro', 'Nombre', 'nombre')),
        }));
        return rows.length > 0 ? rows : [this.crearSortilegaRow()];
    }

    private hidratarAtaques(racial: RacialDetalle): AtaqueRow[] {
        const rows = (racial?.Ataques ?? []).map((item) => ({
            uid: this.uid(),
            descripcion: this.texto(this.pick(item, 'Descripcion', 'descripcion', 'd')),
        }));
        return rows.length > 0 ? rows : [this.crearAtaqueRow()];
    }

    private hidratarPrerrequisitos(racial: RacialDetalle): void {
        const rows: PrerequisiteRowModel[] = [];
        const seleccionados = new Set<RacialPrerequisiteType>();

        (racial?.Prerrequisitos?.raza ?? []).forEach((item) => {
            const idRaza = toInt(this.pick(item, 'Id_raza', 'id_raza', 'Id', 'id'));
            if (idRaza <= 0)
                return;
            seleccionados.add('raza');
            rows.push({
                uid: this.uid(),
                tipo: 'raza',
                id: idRaza,
                valor: 1,
                opcional: toInt(this.pick(item, 'Opcional', 'opcional', 'o')),
                id_extra: null,
                repetido: 1,
                requiere_extra: false,
                salvacion_tipo: 'fortaleza',
            });
        });

        (racial?.Prerrequisitos?.caracteristica ?? []).forEach((item) => {
            const idCaracteristica = toInt(this.pick(item, 'Id_caracteristica', 'id_caracteristica', 'Id', 'id'));
            const cantidad = toInt(this.pick(item, 'Cantidad', 'cantidad', 'c'));
            if (idCaracteristica <= 0 || cantidad <= 0)
                return;
            seleccionados.add('caracteristica');
            rows.push({
                uid: this.uid(),
                tipo: 'caracteristica',
                id: idCaracteristica,
                valor: cantidad,
                opcional: toInt(this.pick(item, 'Opcional', 'opcional', 'o')),
                id_extra: null,
                repetido: 1,
                requiere_extra: false,
                salvacion_tipo: 'fortaleza',
            });
        });

        this.prerrequisitosSeleccionados = Array.from(seleccionados);
        this.prerrequisitosRows = rows;
    }

    private crearDoteRow(): DoteRow {
        return { uid: this.uid(), id_dote: 0, id_extra: 0, otra_si_la_tiene: false, busqueda: '', extraBusqueda: '' };
    }

    private crearHabilidadBaseRow(): HabilidadBaseRow {
        return { uid: this.uid(), id_habilidad: 0, rangos: 0, rangos_por_dg: 0, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, se_considera_clasea: false, condicion: '', se_suma: false, busqueda: '', extraBusqueda: '' };
    }

    private crearHabilidadCustomRow(): HabilidadCustomRow {
        return { uid: this.uid(), id_habilidad: 0, rangos: 0, id_extra: ID_EXTRA_HABILIDAD_SIN_EXTRA, se_considera_clasea: false, busqueda: '', extraBusqueda: '' };
    }

    private upsertHabilidadCustom(habilidad: HabilidadBasicaDetalle): void {
        if (!habilidad || toInt(habilidad.Id_habilidad) <= 0)
            return;
        const others = this.habilidadesCustom.filter((item) => toInt(item.Id_habilidad) !== toInt(habilidad.Id_habilidad));
        this.habilidadesCustom = this.ordenarHabilidades([...others, habilidad]);
        this.habilidadesCustomRows = this.habilidadesCustomRows.map((row) => toInt(row.id_habilidad) === toInt(habilidad.Id_habilidad)
            ? { ...row, busqueda: habilidad.Nombre }
            : row);
    }

    private crearCaracteristicaRow(): CaracteristicaRow {
        return { uid: this.uid(), id_caracteristica: 0, cantidad: 0 };
    }

    private crearSalvacionRow(): SalvacionRow {
        return { uid: this.uid(), id_salvacion: 0, cantidad: 0, condicion: '' };
    }

    private crearSortilegaRow(): SortilegaRow {
        return { uid: this.uid(), id_conjuro: 0, nivel_lanzador: NIVEL_LANZADOR_INICIAL, usos_diarios: USOS_SORTILEGA_INICIALES, busqueda: '' };
    }

    private crearAtaqueRow(): AtaqueRow {
        return { uid: this.uid(), descripcion: '' };
    }

    /**
     * El extra de una habilidad tal como lo guarda la API: el elegido, 0 («Elegir»: la habilidad admite extra y falta
     * escogerlo) o -1 (no lleva).
     */
    private idExtraHabilidad(valor: unknown): number {
        const id = toInt(valor, ID_EXTRA_HABILIDAD_SIN_EXTRA);
        return id >= ID_EXTRA_HABILIDAD_ELEGIR ? id : ID_EXTRA_HABILIDAD_SIN_EXTRA;
    }

    private idExtraInicial(habilidad: HabilidadBasicaDetalle | undefined): number {
        return habilidad?.Soporta_extra ? ID_EXTRA_HABILIDAD_ELEGIR : ID_EXTRA_HABILIDAD_SIN_EXTRA;
    }

    private uid(): string {
        this.uidCounter += 1;
        return `racial_${Date.now()}_${this.uidCounter}`;
    }

    private buscarPorId<T extends { Id: number; }>(items: T[], id: number): T | undefined {
        const numericId = toInt(id);
        return items.find((item) => item.Id === numericId);
    }

    private buscarHabilidad(items: HabilidadBasicaDetalle[], id: number): HabilidadBasicaDetalle | undefined {
        const numericId = toInt(id);
        return items.find((item) => item.Id_habilidad === numericId);
    }

    private filtrarPorNombre<T extends { Nombre: string; }>(items: T[], query: string): T[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items
            .filter((item) => normalizarTexto(item.Nombre).includes(filtro))
            .slice(0, 40);
    }

    private filtrarHabilidades(items: HabilidadBasicaDetalle[], query: string): HabilidadBasicaDetalle[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items
            .filter((item) => normalizarTexto(item.Nombre).includes(filtro))
            .slice(0, 40);
    }

    private filtrarExtras(items: HabilidadExtraRef[], query: string): HabilidadExtraRef[] {
        const filtro = normalizarTexto(query);
        if (filtro.length < 1)
            return items.slice(0, 40);
        return items
            .filter((item) => normalizarTexto(item.Extra).includes(filtro))
            .slice(0, 40);
    }

    private ordenar<T extends { Nombre: string; }>(items: T[]): T[] {
        return [...items].sort(porNombre);
    }

    private ordenarHabilidades(items: HabilidadBasicaDetalle[]): HabilidadBasicaDetalle[] {
        return [...items].sort(porNombre);
    }

    private pick(source: any, ...keys: string[]): any {
        if (!source || typeof source !== 'object')
            return undefined;
        for (const key of keys) {
            if (Object.prototype.hasOwnProperty.call(source, key))
                return source[key];
        }
        return undefined;
    }

    private texto(value: unknown, fallback: string = ''): string {
        const text = `${value ?? ''}`.trim();
        return text.length > 0 ? text : fallback;
    }

}
