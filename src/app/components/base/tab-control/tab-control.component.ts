import { Component, EventEmitter, HostListener, Input, NgZone, OnDestroy, OnInit, Output, QueryList, SimpleChanges, Type, ViewChild, ViewChildren } from '@angular/core';
import { CreadorEnCampanaService } from 'src/app/services/creador-en-campana/creador-en-campana.service';
import { TemaWebService, temasWebDelEntorno } from 'src/app/services/tema-web/tema-web.service';
import { MenuLateral, iconoSegunTemas } from 'src/app/services/tema-web/temas-web';
import { ModoPestanaSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { SocialHubOpenRequest, UserPrivateProfileOpenRequest, UserPrivateProfileSectionId, UserPublicProfileTab } from 'src/app/interfaces/user-account';
import { UserService } from '../../../services/user.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { MatTabGroup } from '@angular/material/tabs';
import { Personaje } from 'src/app/interfaces/personaje';
import { Raza } from 'src/app/interfaces/raza';
import { Conjuro } from 'src/app/interfaces/conjuro';
import Swal from 'sweetalert2';
import { AptitudSortilega } from 'src/app/interfaces/aptitud-sortilega';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { Dote } from 'src/app/interfaces/dote';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { RazaService } from 'src/app/services/raza.service';
import { Clase } from 'src/app/interfaces/clase';
import { ClaseService } from 'src/app/services/clase.service';
import { Observable, Subject, filter, take, takeUntil } from 'rxjs';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { DoteService } from 'src/app/services/dote.service';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { EspecialService } from 'src/app/services/especial.service';
import { RacialDetalle, RacialReferencia } from 'src/app/interfaces/racial';
import { RacialService } from 'src/app/services/racial.service';
import type { InicioPnjDeRaza } from 'src/app/services/nuevo-personaje.service';
import { CreacionAbiertaService } from 'src/app/services/creacion-abierta.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { ManualReferenciaNavegacion } from 'src/app/interfaces/manual-referencia-navegacion';
import { ManualAsociadoDetalle } from 'src/app/interfaces/manual-asociado';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RasgoService } from 'src/app/services/rasgo.service';
import { SubtipoDetalle, SubtipoResumen } from 'src/app/interfaces/subtipo';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { VentajaDetalle } from 'src/app/interfaces/ventaja';
import { VentajaService } from 'src/app/services/ventaja.service';
import { combineLatest } from 'rxjs';
import { MonstruoDetalle } from 'src/app/interfaces/monstruo';
import type { PnjDeMonstruoPedido } from 'src/app/components/detalles/detalles-monstruo/detalles-monstruo.component';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { esMonstruoDerivado } from 'src/app/services/utils/monstruo-mapper';
import { ArmaDetalle } from 'src/app/interfaces/arma';
import { ArmaduraDetalle } from 'src/app/interfaces/armadura';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { DeidadService } from 'src/app/services/deidad.service';
import { UserProfileNavigationService } from 'src/app/services/user-profile-navigation.service';
import { FormularioDeCatalogoComponent } from '../../shared/formulario-de-catalogo/formulario-de-catalogo.component';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../../shared/insercion-marco/editor-de-catalogo';
import { EDICIONES_CATALOGO, EdicionCatalogoTab, INSERCIONES_CATALOGO, TIPOS_EDICION, TipoEdicion, claveEdicion, edicionesVacias, tieneInsercion, tipoEdicionDeListado, tipoRolDeEdicion } from 'src/app/services/utils/catalogos-editables';
import { puedeGestionarCatalogo } from 'src/app/services/utils/permisos-catalogo';
import { IdiomaDetalle } from 'src/app/interfaces/idioma';
import { normalizarTexto, toBoolean } from 'src/app/services/utils/normalizacion';
import { esSinDeidad } from 'src/app/services/utils/deidad-seleccion';
import { EntradaEquipo, TipoCatalogoEquipo } from 'src/app/interfaces/equipo';
import { EquipoService } from 'src/app/services/equipo.service';
import { claveEntradaEquipo, claveEquipo, etiquetaEntradaEquipo, tipoDeListaEquipo } from '../../shared/listado-equipo/listas-equipo';
import { ChakraDetalle, Fusion } from 'src/app/interfaces/incarnum';
import { IncarnumService } from 'src/app/services/incarnum.service';
import { AyudaSolicitud } from 'src/app/interfaces/ayuda';
import { AperturaRol, CLAVE_PESTANA_DADOS, CLAVE_PESTANA_PERSONAJES, NavegacionRolService, claveDePestanaListado } from 'src/app/services/navegacion-rol.service';
import { NovedadesService } from 'src/app/services/novedades.service';
import { iconoRol, tipoRolDeClase, tipoRolDeConjuro, tipoRolDeEquipo, tipoRolDeListado, tipoRolDeVentaja, tituloListado } from 'src/app/services/utils/iconos-rol';
import { tituloNuevoPersonaje } from 'src/app/services/utils/tipo-personaje';
import type { PestanaDeSesion } from 'src/app/components/sesiones/adquirir-raza-mutada/adquirir-raza-mutada.component';

/** Lo que hace falta de una entrada para abrir o refrescar su pestaña de «Modificar»: su id y su nombre. */
type EntradaEditable = { Id?: unknown; Nombre?: unknown; };

/**
 * Las pestañas que se abren desde la ficha o el historial de sesiones: la subida, la corrección, la plantilla, la raza
 * mutada, la pérdida, la vuelta a la vida y completar el compañero.
 */
export type { ModoPestanaSesion } from 'src/app/services/subida-nivel-puerta.service';

/** Lo que enseña la pestaña de cada modo y cómo se carga su componente (carga diferida: el bundle inicial va al tope). */
export const PESTANAS_DE_SESION: Record<ModoPestanaSesion, { titulo: string; corta: string; icono: string; cargar: () => Promise<Type<unknown>>; }> = {
    subida: {
        titulo: 'Subir de nivel', corta: 'Subir', icono: 'trending_up',
        cargar: async () => (await import('src/app/components/sesiones/subir-nivel/subir-nivel.component')).SubirNivelComponent,
    },
    dragon: {
        titulo: 'Nivel de dragón', corta: 'Dragón', icono: 'trending_up',
        cargar: async () => (await import('src/app/components/sesiones/nivel-de-dragon/nivel-de-dragon.component')).NivelDeDragonComponent,
    },
    dgRacial: {
        titulo: 'DG raciales', corta: 'DG', icono: 'trending_up',
        cargar: async () => (await import('src/app/components/sesiones/anadir-dg-raciales/anadir-dg-raciales.component')).AnadirDgRacialesComponent,
    },
    correccion: {
        titulo: 'Corregir la ficha', corta: 'Corregir', icono: 'build',
        cargar: async () => (await import('src/app/components/sesiones/corregir-ficha/corregir-ficha.component')).CorregirFichaComponent,
    },
    plantilla: {
        titulo: 'Adquirir una plantilla', corta: 'Plantilla', icono: 'auto_fix_high',
        cargar: async () => (await import('src/app/components/sesiones/adquirir-plantilla/adquirir-plantilla.component')).AdquirirPlantillaComponent,
    },
    mutacion: {
        titulo: 'Adquirir una raza mutada', corta: 'Raza mutada', icono: 'change_circle',
        cargar: async () => (await import('src/app/components/sesiones/adquirir-raza-mutada/adquirir-raza-mutada.component')).AdquirirRazaMutadaComponent,
    },
    perdida: {
        titulo: 'Perder un nivel', corta: 'Perder', icono: 'trending_down',
        cargar: async () => (await import('src/app/components/sesiones/perder-nivel/perder-nivel.component')).PerderNivelComponent,
    },
    intercambio: {
        titulo: 'Intercambiar niveles', corta: 'Intercambiar', icono: 'swap_horiz',
        cargar: async () => (await import('src/app/components/sesiones/intercambiar-niveles/intercambiar-niveles.component')).IntercambiarNivelesComponent,
    },
    vuelta: {
        titulo: 'Devolver la vida', corta: 'Vuelta', icono: 'favorite',
        cargar: async () => (await import('src/app/components/sesiones/devolver-la-vida/devolver-la-vida.component')).DevolverLaVidaComponent,
    },
    companero: {
        titulo: 'Completar el compañero', corta: 'Compañero', icono: 'pets',
        cargar: async () => (await import('src/app/components/sesiones/completar-companero/completar-companero.component')).CompletarCompaneroComponent,
    },
    mascota: {
        titulo: 'Su mascota', corta: 'Mascota', icono: 'emoji_nature',
        cargar: async () => (await import('src/app/components/sesiones/mascota-sesion/mascota-sesion.component')).MascotaSesionComponent,
    },
};

/**
 * Una pestaña de sesión abierta: su personaje, su modo y lo que pasa a su componente (`entradas`). `pestana`, lo que enseña
 * si su componente la renombra (la conversión en muerto viviente, «Conversión: <raza>»); `null`, la de su modo.
 */
export interface SesionAbierta {
    idPersonaje: number;
    nombre: string;
    modo: ModoPestanaSesion;
    cerrar: () => void;
    pestana: PestanaDeSesion | null;
    entradas: Record<string, unknown>;
}

/** Una población abierta en su pestaña; su nombre cambia si el máster lo cambia. */
export interface PoblacionAbierta {
    id: number;
    nombre: string;
    entradas: Record<string, unknown>;
}

interface ListadoTabAbierto {
    key: string;
    tipo: string;
    operacion: string;
    /** Lo que se pone en el buscador del listado al abrirlo («Ver los N en el listado» de la búsqueda global). */
    texto?: string;
}

@Component({
    selector: 'app-tab-control',
    templateUrl: './tab-control.component.html',
    styleUrls: ['./tab-control.component.sass'],
    standalone: false
})
export class TabControlComponent implements OnInit, OnDestroy {
    @Input() AbrirNuevoPersonajeTab!: number;
    @Input() AbrirListadoTab!: number;
    @Input() ListadoTabTipo!: string;
    @Input() ListadoTabOperacion!: string;
    /** La página incrustada en otra web: el creador y los detalles que se abran desde él, sin lo demás de Rol. */
    @Input() soloCreador = false;
    public usrLoggedIn = false;
    public usrPerm: number = 0;
    public privateProfileTabOpen = false;
    public privateProfileOpenRequest: UserPrivateProfileOpenRequest | null = null;
    public socialTabOpen = false;
    public socialOpenRequest: SocialHubOpenRequest | null = null;
    // El icono de cada pestaña (lienzo «Rol: las vistas que faltan», vista 3): el de su catálogo, el mismo en el listado,
    // el detalle, la inserción y la edición.
    readonly tipoRolDeListado = tipoRolDeListado;
    readonly tipoRolDeClase = tipoRolDeClase;
    readonly tipoRolDeConjuro = tipoRolDeConjuro;
    readonly tipoRolDeVentaja = tipoRolDeVentaja;
    readonly tipoRolDeEquipo = tipoRolDeEquipo;
    /** La Ayuda: una sola pestaña, abierta en la sección que se pida (lienzo, vista 9). */
    public ayudaTabOpen = false;
    public ayudaSolicitud: AyudaSolicitud | null = null;
    /** Si al cargar se ha abierto una vista sin sesión de la dirección (`?vista=ayuda`): Novedades se abre sin elegirse. */
    private vistaDeLaUrlAbierta = false;
    /** Los dados (lienzo «Dados: Companion y web»): una sola pestaña, como la Ayuda. */
    public dadosTabOpen = false;
    /**
     * Las novedades (decisión 2 de la ronda de noviembre): una sola pestaña, antes de Personajes. Se abre al entrar, con
     * o sin sesión, salvo que la persona lo haya apagado («Abrir Novedades al entrar»); siempre se puede abrir a mano.
     */
    public novedadesTabOpen = false;
    public publicProfileTabs: UserPublicProfileTab[] = [];
    public detallesPersonajeAbiertos: Personaje[] = [];
    /**
     * Las subidas de nivel (roadmap de sesiones, fase 4), las correcciones de la ficha (fase 6) y las plantillas que se
     * adquieren (fase 7) abiertas: una pestaña por personaje y modo, `subida:<id>`, `correccion:<id>`, `plantilla:<id>`,
     * `mutacion:<id>`, `perdida:<id>` o `vuelta:<id>`.
     */
    public subidasNivelAbiertas: SesionAbierta[] = [];
    /** Lo que enseña la pestaña de cada modo. */
    public readonly PESTANAS_DE_SESION = PESTANAS_DE_SESION;
    private readonly temasActivos = temasWebDelEntorno();
    /** El componente de cada modo, con carga diferida la primera vez que se abre (`SubirNivelComponent`…). */
    public componentesDeSesion: Partial<Record<ModoPestanaSesion, Type<unknown>>> = {};
    /** Las poblaciones de una campaña abiertas (`poblacion:<id>`); su componente se carga la primera vez. */
    public poblacionesAbiertas: PoblacionAbierta[] = [];
    public componentePoblacion: Type<unknown> | null = null;
    /** Cuántas veces se ha pedido abrir una vía en un destino (`DestinoEnSesion.vez`). */
    private vecesDestinoDeSesion = 0;
    public detallesRazaAbiertos: Raza[] = [];
    public detallesConjuroAbiertos: Conjuro[] = [];
    public detallesSortilegaAbiertos: { ap: AptitudSortilega, fuente: string }[] = [];
    public detallesTipoCriaturaAbiertos: TipoCriatura[] = [];
    public detallesRasgoAbiertos: Rasgo[] = [];
    public detallesDoteAbiertos: DoteContextual[] = [];
    public detallesClaseAbiertos: Clase[] = [];
    public detallesEspecialAbiertos: EspecialClaseDetalle[] = [];
    public detallesRacialAbiertos: RacialDetalle[] = [];
    public detallesManualAbiertos: ManualAsociadoDetalle[] = [];
    public detallesPlantillaAbiertos: Plantilla[] = [];
    public detallesSubtipoAbiertos: SubtipoDetalle[] = [];
    public detallesVentajaAbiertos: VentajaDetalle[] = [];
    public detallesMonstruoAbiertos: MonstruoDetalle[] = [];
    public detallesArmaAbiertos: ArmaDetalle[] = [];
    public detallesArmaduraAbiertos: ArmaduraDetalle[] = [];
    /** Los detalles de objetos, materiales, munición, aptitudes especiales de armas y armaduras y conjuntos. */
    public detallesEquipoAbiertos: EntradaEquipo[] = [];
    public detallesDeidadAbiertos: DeidadDetalle[] = [];
    public detallesIdiomaAbiertos: IdiomaDetalle[] = [];
    /** Magic of Incarnum: las crisoles de almas y los chakras. */
    public detallesFusionAbiertos: Fusion[] = [];
    public detallesChakraAbiertos: ChakraDetalle[] = [];
    public listadoTabsAbiertos: ListadoTabAbierto[] = [];
    /** Las pestañas de «Modificar» abiertas, por catálogo (`catalogos-editables.ts`). */
    public ediciones: Record<TipoEdicion, EdicionCatalogoTab[]> = edicionesVacias();
    private readonly TAB_NOVEDADES = 'base:novedades';
    private readonly TAB_PERSONAJES = CLAVE_PESTANA_PERSONAJES;
    private readonly TAB_PROFILE = 'base:perfil';
    private readonly TAB_SOCIAL = 'base:social';
    private readonly TAB_AYUDA = 'base:ayuda';
    private readonly TAB_DADOS = CLAVE_PESTANA_DADOS;
    private readonly TAB_NUEVO = 'base:nuevo';
    private claveActiva: string = this.TAB_PERSONAJES;
    /** La pestaña que se está viendo; al cambiar, se anuncia (el menú por catálogo de B marca su entrada). */
    private get activeTabKey(): string {
        return this.claveActiva;
    }
    private set activeTabKey(clave: string) {
        this.claveActiva = clave;
        this.navegacionRolSvc?.anunciarPestanaActiva(clave);
    }
    private openerByTab = new Map<string, string>();
    private readonly destroy$ = new Subject<void>();

    constructor(
        private usrSvc: UserService,
        private pSvc: PersonajeService,
        private rSvc: RazaService,
        private tcSvc: TipoCriaturaService,
        private clSvc: ClaseService,
        private conjuroSvc: ConjuroService,
        private doteSvc: DoteService,
        private especialSvc: EspecialService,
        private racialSvc: RacialService,
        private rasgoSvc: RasgoService,
        private plantillaSvc: PlantillaService,
        private subtipoSvc: SubtipoService,
        private ventajaSvc: VentajaService,
        private monstruoSvc: MonstruoService,
        private armaSvc: ArmaService,
        private armaduraSvc: ArmaduraService,
        private deidadSvc: DeidadService,
        private creacion: CreacionAbiertaService,
        private navegacionRolSvc: NavegacionRolService,
        private ngZone: NgZone,
        private userProfileNavSvc?: UserProfileNavigationService,
        private equipoSvc?: EquipoService,
        private incarnumSvc?: IncarnumService,
        private novedadesSvc?: NovedadesService,
        private puertaSubida?: SubidaNivelPuertaService,
        private tema?: TemaWebService,
        public creadorEnCampana?: CreadorEnCampanaService,
    ) { }

    @ViewChild(MatTabGroup) TabGroup!: MatTabGroup;
    /** Los formularios de inserción y de «Modificar» abiertos (cada uno, en su `FormularioDeCatalogoComponent`). */
    @ViewChildren(FormularioDeCatalogoComponent) formulariosDeCatalogo!: QueryList<FormularioDeCatalogoComponent>;
    /** Los mismos, por `EDITOR_DE_CATALOGO`: si hay cambios sin guardar antes de cerrar su pestaña. */
    @ViewChildren(EDITOR_DE_CATALOGO) editoresDeCatalogo!: QueryList<EditorDeCatalogo>;

    ngOnInit() {
        this.tema?.menuLateral$
            .pipe(takeUntil(this.destroy$))
            .subscribe((menu) => this.menuLateral = menu);
        this.usrSvc.isLoggedIn$
            .pipe(takeUntil(this.destroy$))
            .subscribe((loggedIn) => {
                const teniaSesion = this.usrLoggedIn;
                this.usrLoggedIn = loggedIn === true;
                // Solo al perder la sesión: sin cuenta llegan varios `false` al cargar (el inicial y el de Firebase), y no
                // deben cerrar lo público que ya esté abierto, como la Ayuda de un enlace `?vista=ayuda`.
                if (teniaSesion && !this.usrLoggedIn)
                    this.cerrarTodasLasTabsPorLogout();
            });
        this.usrPerm = this.usrSvc.Usuario.permisos;
        this.usrSvc.permisos$
            .pipe(takeUntil(this.destroy$))
            .subscribe((permisos) => {
                this.usrPerm = Number(permisos) === 1 ? 1 : 0;
            });
        this.navegacionRolSvc.aperturas$
            .pipe(takeUntil(this.destroy$))
            .subscribe((apertura) => this.abrirDesdeNavegacion(apertura));
        this.puertaSubida?.solicitudes$
            .pipe(takeUntil(this.destroy$))
            .subscribe((s) => void (s.destino
                ? this.abrirSubidaNivel(s.idPersonaje, s.modo, { destino: { donde: s.destino, vez: ++this.vecesDestinoDeSesion } })
                : this.abrirSubidaNivel(s.idPersonaje, s.modo)));
        // La mascota fuera del reciclaje: una pestaña por personaje; otra acción la vuelve a abrir con la suya.
        this.puertaSubida?.mascotas$
            .pipe(takeUntil(this.destroy$))
            .subscribe((s) => {
                const abierta = this.subidasNivelAbiertas.find((x) => x.idPersonaje === s.idPersonaje && x.modo === 'mascota');
                if (abierta && (abierta.entradas['accion'] !== s.accion || abierta.entradas['mascota'] !== s.mascota))
                    this.quitarSubidaNivel(s.idPersonaje, 'mascota');
                void this.abrirSubidaNivel(s.idPersonaje, 'mascota', { accion: s.accion, mascota: s.mascota });
            });
        this.userProfileNavSvc?.privateProfileOpen$
            .pipe(takeUntil(this.destroy$))
            .subscribe((request) => this.abrirPerfilPrivado(request));
        this.userProfileNavSvc?.socialOpen$
            .pipe(takeUntil(this.destroy$))
            .subscribe((request) => this.abrirSocial(request));
        this.userProfileNavSvc?.ayudaOpen$
            .pipe(takeUntil(this.destroy$))
            .subscribe((solicitud) => this.abrirAyuda(solicitud));
        this.userProfileNavSvc?.publicProfileOpen$
            .pipe(takeUntil(this.destroy$))
            .subscribe((payload) => this.abrirPerfilPublico(payload));
        if (this.soloCreador) {
            this.AbrirNuevoPersonajeTab = 1;
            this.activeTabKey = this.TAB_NUEVO;
            this.creadorEnCampana?.abrirIncrustado();
            return;
        }
        this.userProfileNavSvc?.nuevoPersonajeEnCampana$
            .pipe(takeUntil(this.destroy$))
            .subscribe((idCampana) => this.abrirCreadorEnCampana(idCampana));
        this.atenderVistaDeLaUrl();
        void this.abrirNovedadesAlEntrar();
    }

    /**
     * El enlace normal de Crónica (`?vista=nuevo-personaje&campana={id}`): la pestaña de «Nuevo personaje» con la campaña ya
     * elegida. Con otro personaje empezado no lo pisa: se queda en él.
     */
    private abrirCreadorEnCampana(idCampana: number | null): void {
        if (!this.AbrirNuevoPersonajeTab)
            this.creadorEnCampana?.abrir(idCampana);
        // El enlace se atiende al crearse las pestañas: el marco cambia después de pintarlas.
        setTimeout(() => this.NuevoPersonajeAbierto.emit());
    }

    /** Si hay algún detalle abierto desde el creador. */
    get hayDetallesDelCreador(): boolean {
        return this.buildOrderedTabKeys().length > 1;
    }

    /**
     * Al cargar la página: si la preferencia lo pide (por defecto, sí), abre Novedades y la deja elegida, salvo que la
     * persona ya se haya ido a otra pestaña mientras se decidía (entonces solo la abre).
     */
    private async abrirNovedadesAlEntrar(): Promise<void> {
        if (!this.novedadesSvc || !(await this.novedadesSvc.abrirAlEntrar()) || this.novedadesTabOpen)
            return;
        // Un enlace a una vista sin sesión (`?vista=ayuda`) cuenta como haberse ido ya a otra pestaña.
        const sinMoverse = this.activeTabKey === this.TAB_PERSONAJES && !this.vistaDeLaUrlAbierta;
        this.novedadesTabOpen = true;
        if (sinMoverse)
            this.focusOpenedTab(this.TAB_NOVEDADES);
    }

    /**
     * `?vista=campanas&campana={id}` y `?vista=cuenta` (notificaciones de Rol): se abren al tener sesión.
     * `?vista=ayuda&seccion={sección}#{apartado}` (la información de privacidad de 3.5 Companion): al momento, sin sesión.
     */
    private atenderVistaDeLaUrl(): void {
        const url = new URL(window.location.href);
        if (!url.searchParams.has('vista'))
            return;
        const parametros = new URLSearchParams(url.searchParams);
        const ancla = url.hash;
        url.searchParams.delete('vista');
        url.searchParams.delete('campana');
        url.searchParams.delete('seccion');
        url.hash = '';
        window.history.replaceState(window.history.state, '', url);
        if (this.userProfileNavSvc?.esVistaSinSesion(parametros)) {
            this.vistaDeLaUrlAbierta = this.userProfileNavSvc.abrirVista(parametros, ancla);
            return;
        }
        this.usrSvc.isLoggedIn$
            .pipe(filter((logueado) => logueado === true), take(1), takeUntil(this.destroy$))
            .subscribe(() => this.userProfileNavSvc?.abrirVista(parametros));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngAfterViewInit() {
        this.activeTabKey = this.tabKeyByIndex(this.TabGroup?.selectedIndex ?? 0) ?? this.getDefaultBaseTabKey();
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['AbrirNuevoPersonajeTab'] && changes['AbrirNuevoPersonajeTab'].currentValue) {
            setTimeout(() => {
                this.registerOpenContext(this.TAB_NUEVO, this.getSafeOpenerKey());
                this.selectTabByKey(this.TAB_NUEVO);
            }, 100);
        }
        if (changes['AbrirListadoTab'] && changes['AbrirListadoTab'].currentValue) {
            const tipo = `${changes['ListadoTabTipo']?.currentValue ?? this.ListadoTabTipo ?? ''}`;
            const operacion = `${changes['ListadoTabOperacion']?.currentValue ?? this.ListadoTabOperacion ?? ''}`;
            setTimeout(() => {
                this.abrirListadoTab(tipo, operacion);
            }, 100);
        }
    }

    onTabChange(event: any) {
        const key = this.tabKeyByIndex(Number(event?.index ?? 0));
        this.activeTabKey = key ?? this.getDefaultBaseTabKey();
    }

    @HostListener('document:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent): void {
        // Un Esc que ya ha usado otro (el menú de la cinta o de «Otros» al cerrarse) no cierra también la pestaña, ni el que cierra una ventana de encima.
        if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open], [aria-modal="true"]')) {
            if (this.activeTabKey === this.TAB_NUEVO && this.soloCreador)
                return;
            if (this.activeTabKey === this.TAB_NUEVO) {
                Swal.fire({
                    title: "¿Estas seguro?",
                    text: "Perderás el personaje que estás creando",
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: "Sí, sácame de aquí",
                    focusCancel: true,
                }).then((result) => {
                    if (result.isConfirmed)
                        this.onEscPressed();
                });
            } else
                this.onEscPressed();
        }
    }

    // Función que se ejecuta al presionar "Esc"
    onEscPressed(): void {
        const currentIndex = this.TabGroup.selectedIndex;
        if (currentIndex === null || currentIndex === undefined)
            return;
        const activeKey = this.tabKeyByIndex(currentIndex);
        // Personajes no se cierra (Novedades, antes que ella, sí).
        if (!activeKey || activeKey === this.TAB_PERSONAJES)
            return;
        const tabLabel = this.TabGroup._tabs.toArray()[currentIndex].textLabel;
        if (activeKey === this.TAB_NOVEDADES) {
            this.quitarNovedades();
            return;
        }
        if (activeKey === this.TAB_PROFILE) {
            this.quitarPerfilPrivado();
            return;
        }
        if (activeKey === this.TAB_SOCIAL) {
            this.quitarSocial();
            return;
        }
        if (activeKey === this.TAB_AYUDA) {
            this.quitarAyuda();
            return;
        }
        if (activeKey === this.TAB_DADOS) {
            this.quitarDados();
            return;
        }
        if (activeKey?.startsWith('perfil-publico:')) {
            this.quitarPerfilPublico(activeKey);
            return;
        }
        if (activeKey === this.TAB_NUEVO) {
            this.quitarNuevoPersonaje();
            return;
        }
        if (activeKey?.startsWith('poblacion:')) {
            this.quitarPoblacion(Number(activeKey.split(':')[1]));
            return;
        }
        if (activeKey?.startsWith('listado:')) {
            void this.quitarListado(activeKey);
            return;
        }
        if (activeKey?.startsWith('edicion:')) {
            void this.quitarEdicion(activeKey);
            return;
        }
        if (this.detallesPersonajeAbiertos.map(p => p.Nombre).includes(tabLabel) && this.quitarDetallesPersonaje(tabLabel))
            return;
        else if (this.detallesRazaAbiertos.map(r => r.Nombre).includes(tabLabel) && this.quitarDetallesRaza(tabLabel))
            return;
        else if (this.detallesConjuroAbiertos.map(c => c.Nombre).includes(tabLabel) && this.quitarDetallesConjuro(tabLabel))
            return;
        else if (this.detallesSortilegaAbiertos.map(c => c.ap.Conjuro.Nombre).includes(tabLabel) && this.quitarDetallesSortilega(tabLabel))
            return;
        else if (this.detallesTipoCriaturaAbiertos.map(t => t.Nombre).includes(tabLabel) && this.quitarDetallesTipoCriatura(tabLabel))
            return;
        else if (this.detallesRasgoAbiertos.map(t => t.Nombre).includes(tabLabel) && this.quitarDetallesRasgo(tabLabel))
            return;
        else if (this.detallesClaseAbiertos.map(c => this.getEtiquetaClase(c)).includes(tabLabel) && this.quitarDetallesClase(tabLabel))
            return;
        else if (this.detallesDoteAbiertos.map(d => this.getEtiquetaDote(d)).includes(tabLabel) && this.quitarDetallesDotePorLabel(tabLabel))
            return;
        else if (this.detallesVentajaAbiertos.map(v => this.getEtiquetaVentaja(v)).includes(tabLabel) && this.quitarDetallesVentaja(tabLabel))
            return;
        else if (this.detallesEspecialAbiertos.map(e => this.getEtiquetaEspecial(e)).includes(tabLabel) && this.quitarDetallesEspecial(tabLabel))
            return;
        else if (this.detallesRacialAbiertos.map(r => this.getEtiquetaRacial(r)).includes(tabLabel) && this.quitarDetallesRacial(tabLabel))
            return;
        else if (this.detallesPlantillaAbiertos.map(p => this.getEtiquetaPlantilla(p)).includes(tabLabel) && this.quitarDetallesPlantilla(tabLabel))
            return;
        else if (this.detallesSubtipoAbiertos.map(s => this.getEtiquetaSubtipo(s)).includes(tabLabel) && this.quitarDetallesSubtipo(tabLabel))
            return;
        else if (this.detallesMonstruoAbiertos.map(m => this.getEtiquetaMonstruo(m)).includes(tabLabel) && this.quitarDetallesMonstruo(tabLabel))
            return;
        else if (this.detallesArmaAbiertos.map(a => this.getEtiquetaArma(a)).includes(tabLabel) && this.quitarDetallesArma(tabLabel))
            return;
        else if (this.detallesArmaduraAbiertos.map(a => this.getEtiquetaArmadura(a)).includes(tabLabel) && this.quitarDetallesArmadura(tabLabel))
            return;
        else if (this.detallesEquipoAbiertos.map(e => this.getEtiquetaEquipo(e)).includes(tabLabel) && this.quitarDetallesEquipo(tabLabel))
            return;
        else if (this.detallesDeidadAbiertos.map(d => this.getEtiquetaDeidad(d)).includes(tabLabel) && this.quitarDetallesDeidad(tabLabel))
            return;
        else if (this.detallesIdiomaAbiertos.map(i => this.getEtiquetaIdioma(i)).includes(tabLabel) && this.quitarDetallesIdioma(tabLabel))
            return;
        else if (this.detallesManualAbiertos.map(m => this.getEtiquetaManual(m)).includes(tabLabel) && this.quitarDetallesManual(tabLabel))
            return;
        else if (this.detallesFusionAbiertos.map(f => this.getEtiquetaFusion(f)).includes(tabLabel) && this.quitarDetallesFusion(tabLabel))
            return;
        else if (this.detallesChakraAbiertos.map(c => this.getEtiquetaChakra(c)).includes(tabLabel) && this.quitarDetallesChakra(tabLabel))
            return;
    }

    private buildOrderedTabKeys(): string[] {
        const keys: string[] = [];
        if (this.novedadesTabOpen)
            keys.push(this.TAB_NOVEDADES);
        if (!this.soloCreador)
            keys.push(this.TAB_PERSONAJES);
        if (this.usrLoggedIn && this.privateProfileTabOpen)
            keys.push(this.TAB_PROFILE);
        if (this.socialTabOpen)
            keys.push(this.TAB_SOCIAL);
        if (this.ayudaTabOpen)
            keys.push(this.TAB_AYUDA);
        if (this.dadosTabOpen)
            keys.push(this.TAB_DADOS);
        keys.push(...this.detallesPersonajeAbiertos.map((pj) => this.getPersonajeTabKey(pj)));
        keys.push(...this.subidasNivelAbiertas.map((subida) => this.getSubidaTabKey(subida.idPersonaje, subida.modo)));
        keys.push(...this.poblacionesAbiertas.map((poblacion) => this.getPoblacionTabKey(poblacion.id)));
        keys.push(...this.publicProfileTabs.map((tab) => this.getPublicProfileTabKey(tab)));
        if (this.AbrirNuevoPersonajeTab)
            keys.push(this.TAB_NUEVO);
        keys.push(...this.listadoTabsAbiertos.map((tab) => tab.key));
        TIPOS_EDICION.forEach((tipo) => keys.push(...this.ediciones[tipo].map((tab) => tab.key)));
        keys.push(...this.detallesManualAbiertos.map((manual) => this.getManualTabKey(manual)));
        keys.push(...this.detallesRazaAbiertos.map((raza) => this.getRazaTabKey(raza)));
        keys.push(...this.detallesConjuroAbiertos.map((conjuro) => this.getConjuroTabKey(conjuro)));
        keys.push(...this.detallesSortilegaAbiertos.map((tupla) => this.getSortilegaTabKey(tupla)));
        keys.push(...this.detallesTipoCriaturaAbiertos.map((tipo) => this.getTipoTabKey(tipo)));
        keys.push(...this.detallesRasgoAbiertos.map((rasgo) => this.getRasgoTabKey(rasgo)));
        keys.push(...this.detallesClaseAbiertos.map((clase) => this.getClaseTabKey(clase)));
        keys.push(...this.detallesEspecialAbiertos.map((especial) => this.getEspecialTabKey(especial)));
        keys.push(...this.detallesRacialAbiertos.map((racial) => this.getRacialTabKey(racial)));
        keys.push(...this.detallesDoteAbiertos.map((doteCtx) => this.getDoteTabKey(doteCtx)));
        keys.push(...this.detallesVentajaAbiertos.map((ventaja) => this.getVentajaTabKey(ventaja)));
        keys.push(...this.detallesPlantillaAbiertos.map((plantilla) => this.getPlantillaTabKey(plantilla)));
        keys.push(...this.detallesSubtipoAbiertos.map((subtipo) => this.getSubtipoTabKey(subtipo)));
        keys.push(...this.detallesMonstruoAbiertos.map((monstruo) => this.getMonstruoTabKey(monstruo)));
        keys.push(...this.detallesArmaAbiertos.map((arma) => this.getArmaTabKey(arma)));
        keys.push(...this.detallesArmaduraAbiertos.map((armadura) => this.getArmaduraTabKey(armadura)));
        keys.push(...this.detallesEquipoAbiertos.map((entrada) => claveEntradaEquipo(entrada)));
        keys.push(...this.detallesDeidadAbiertos.map((deidad) => this.getDeidadTabKey(deidad)));
        keys.push(...this.detallesIdiomaAbiertos.map((idioma) => this.getIdiomaTabKey(idioma)));
        keys.push(...this.detallesFusionAbiertos.map((fusion) => this.getFusionTabKey(fusion)));
        keys.push(...this.detallesChakraAbiertos.map((chakra) => this.getChakraTabKey(chakra)));
        return keys;
    }

    private tabKeyByIndex(index: number): string | null {
        const keys = this.buildOrderedTabKeys();
        if (!Number.isFinite(index) || index < 0 || index >= keys.length)
            return null;
        return keys[index];
    }

    private tabIndexByKey(key: string): number {
        const keys = this.buildOrderedTabKeys();
        return keys.indexOf(key);
    }

    private isTabKeyOpen(key: string): boolean {
        return this.tabIndexByKey(key) >= 0;
    }

    private getSafeOpenerKey(): string {
        if (this.isTabKeyOpen(this.activeTabKey))
            return this.activeTabKey;
        return this.getDefaultBaseTabKey();
    }

    private registerOpenContext(targetKey: string, openerKey: string): void {
        if (!targetKey || this.openerByTab.has(targetKey))
            return;
        const opener = this.isTabKeyOpen(openerKey) ? openerKey : this.getDefaultBaseTabKey();
        this.openerByTab.set(targetKey, opener);
    }

    private selectTabByKey(key: string, fallbackToPersonajes: boolean = true): void {
        if (!this.TabGroup)
            return;
        const idx = this.tabIndexByKey(key);
        if (idx >= 0) {
            this.TabGroup.selectedIndex = idx;
            this.activeTabKey = key;
            return;
        }
        if (fallbackToPersonajes) {
            const fallbackKey = this.getDefaultBaseTabKey();
            const idxFallback = this.tabIndexByKey(fallbackKey);
            if (idxFallback >= 0) {
                this.TabGroup.selectedIndex = idxFallback;
                this.activeTabKey = fallbackKey;
            }
        }
    }

    private focusOpenedTab(targetKey: string): void {
        setTimeout(() => this.selectTabByKey(targetKey), 100);
    }

    private closeTabWithNavigation(closingKey: string, removeFn: () => boolean): boolean {
        const wasActive = this.activeTabKey === closingKey;
        const opener = this.openerByTab.get(closingKey) ?? this.getDefaultBaseTabKey();
        const removed = removeFn();
        if (!removed)
            return false;

        this.openerByTab.delete(closingKey);

        if (!wasActive)
            return true;

        const target = this.isTabKeyOpen(opener) ? opener : this.getDefaultBaseTabKey();
        this.selectTabByKey(target, true);
        return true;
    }

    async abrirDetallesPersonaje(value: number) {
        const abierto = this.detallesPersonajeAbiertos.find(p => p.Id == value);
        if (abierto)
            this.selectTabByKey(this.getPersonajeTabKey(abierto));
        else {
            (await this.pSvc.getDetallesPersonaje(value)).pipe(take(1)).subscribe(personaje => {
                const targetKey = this.getPersonajeTabKey(personaje);
                this.detallesPersonajeAbiertos.push(personaje);
                this.registerOpenContext(targetKey, this.getSafeOpenerKey());
                this.focusOpenedTab(targetKey);
            });
        }
    }
    quitarDetallesPersonaje(value: string | Personaje): boolean {
        const tab = typeof value === 'string'
            ? this.detallesPersonajeAbiertos.find(p => p.Nombre === value)
            : this.detallesPersonajeAbiertos.find(p => Number(p.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getPersonajeTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesPersonajeAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesPersonajeAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    public abrirPerfilPrivado(request?: UserPrivateProfileOpenRequest | UserPrivateProfileSectionId | null): void {
        if (!this.usrLoggedIn)
            return;
        this.privateProfileOpenRequest = this.buildPrivateProfileOpenRequest(request);
        this.abrirPestanaFija(this.TAB_PROFILE, this.privateProfileTabOpen, () => this.privateProfileTabOpen = true);
    }

    public quitarPerfilPrivado(): boolean {
        return this.cerrarPestanaFija(this.TAB_PROFILE, this.privateProfileTabOpen, () => this.privateProfileTabOpen = false);
    }

    public abrirSocial(request?: SocialHubOpenRequest | null): void {
        this.socialOpenRequest = this.buildSocialOpenRequest(request);
        this.abrirPestanaFija(this.TAB_SOCIAL, this.socialTabOpen, () => this.socialTabOpen = true);
    }

    public quitarSocial(): boolean {
        return this.cerrarPestanaFija(this.TAB_SOCIAL, this.socialTabOpen, () => {
            this.socialTabOpen = false;
            this.socialOpenRequest = null;
        });
    }

    /** Abre la Ayuda (una sola pestaña) en su sección; si ya está abierta, va a ella y cambia de sección. */
    public abrirAyuda(solicitud: AyudaSolicitud = { seccion: 'primeros-pasos', id: Date.now() }): void {
        this.ayudaSolicitud = solicitud;
        this.abrirPestanaFija(this.TAB_AYUDA, this.ayudaTabOpen, () => this.ayudaTabOpen = true);
    }

    public quitarAyuda(): boolean {
        return this.cerrarPestanaFija(this.TAB_AYUDA, this.ayudaTabOpen, () => {
            this.ayudaTabOpen = false;
            this.ayudaSolicitud = null;
        });
    }

    /** Abre la pestaña «Novedades» (la entrada de Ayuda, la búsqueda global); si ya está abierta, va a ella. */
    public abrirNovedades(): void {
        this.abrirPestanaFija(this.TAB_NOVEDADES, this.novedadesTabOpen, () => this.novedadesTabOpen = true);
    }

    public quitarNovedades(): boolean {
        return this.cerrarPestanaFija(this.TAB_NOVEDADES, this.novedadesTabOpen, () => this.novedadesTabOpen = false);
    }

    /** Abre la pestaña «Dados»; si ya está abierta, va a ella. */
    public abrirDados(): void {
        this.abrirPestanaFija(this.TAB_DADOS, this.dadosTabOpen, () => this.dadosTabOpen = true);
    }

    public quitarDados(): boolean {
        return this.cerrarPestanaFija(this.TAB_DADOS, this.dadosTabOpen, () => this.dadosTabOpen = false);
    }

    /**
     * Abre una pestaña fija, de las que solo hay una (perfil, Social, Ayuda, Novedades, Dados): si ya está abierta, va a
     * ella; si no, la marca como abierta con `abrir`, recuerda desde qué pestaña se abrió y la elige.
     */
    private abrirPestanaFija(clave: string, abierta: boolean, abrir: () => void): void {
        if (abierta) {
            this.selectTabByKey(clave, true);
            return;
        }
        abrir();
        this.registerOpenContext(clave, this.getSafeOpenerKey());
        this.focusOpenedTab(clave);
    }

    /** Cierra una pestaña fija, si está abierta (`cerrar` la marca como cerrada), y vuelve a la que la abrió. */
    private cerrarPestanaFija(clave: string, abierta: boolean, cerrar: () => void): boolean {
        if (!abierta)
            return false;
        return this.closeTabWithNavigation(clave, () => {
            cerrar();
            return true;
        });
    }

    private buildSocialOpenRequest(request?: SocialHubOpenRequest | null): SocialHubOpenRequest {
        return {
            section: request?.section ?? 'resumen',
            campaignId: Number(request?.campaignId) > 0 ? Number(request?.campaignId) : null,
            requestId: Number(request?.requestId) > 0 ? Number(request?.requestId) : Date.now(),
        };
    }

    private cerrarTodasLasTabsPorLogout(): void {
        // La página se recarga sin sesión (`PlatformSessionService`), y la incrustada solo tiene el creador.
        if (this.soloCreador)
            return;
        const hadNuevoPersonajeOpen = !!this.AbrirNuevoPersonajeTab;
        const hadListadoTabsOpen = this.listadoTabsAbiertos.length > 0;

        this.privateProfileTabOpen = false;
        this.privateProfileOpenRequest = null;
        this.socialTabOpen = false;
        this.socialOpenRequest = null;
        this.ayudaTabOpen = false;
        this.ayudaSolicitud = null;
        this.dadosTabOpen = false;
        this.publicProfileTabs = [];
        this.detallesPersonajeAbiertos = [];
        this.subidasNivelAbiertas = [];
        this.poblacionesAbiertas = [];
        this.detallesRazaAbiertos = [];
        this.detallesConjuroAbiertos = [];
        this.detallesSortilegaAbiertos = [];
        this.detallesTipoCriaturaAbiertos = [];
        this.detallesRasgoAbiertos = [];
        this.detallesDoteAbiertos = [];
        this.detallesClaseAbiertos = [];
        this.detallesEspecialAbiertos = [];
        this.detallesRacialAbiertos = [];
        this.detallesManualAbiertos = [];
        this.detallesPlantillaAbiertos = [];
        this.detallesSubtipoAbiertos = [];
        this.detallesVentajaAbiertos = [];
        this.detallesMonstruoAbiertos = [];
        this.detallesArmaAbiertos = [];
        this.detallesArmaduraAbiertos = [];
        this.detallesEquipoAbiertos = [];
        this.detallesDeidadAbiertos = [];
        this.detallesIdiomaAbiertos = [];
        this.detallesFusionAbiertos = [];
        this.detallesChakraAbiertos = [];
        this.listadoTabsAbiertos = [];
        this.ediciones = edicionesVacias();
        this.creacion.resetearCreacionNuevoPersonaje();
        this.creadorEnCampana?.cerrar();
        this.AbrirNuevoPersonajeTab = 0;
        this.openerByTab.clear();
        // Novedades es pública, como Personajes: se queda abierta y, si era la elegida, lo sigue siendo.
        const destino = this.novedadesTabOpen && this.activeTabKey === this.TAB_NOVEDADES ? this.TAB_NOVEDADES : this.TAB_PERSONAJES;
        this.activeTabKey = destino;

        if (hadNuevoPersonajeOpen)
            this.CerrarNuevoPersonajeTab.emit();
        if (hadListadoTabsOpen)
            this.CerrarListadoTab.emit();
        if (this.TabGroup)
            this.selectTabByKey(destino, true);
    }

    public abrirPerfilPublico(payload: UserPublicProfileTab): void {
        const uid = `${payload?.uid ?? ''}`.trim();
        if (uid.length < 1)
            return;

        const existente = this.publicProfileTabs.find((tab) => tab.uid === uid);
        if (existente) {
            if (!existente.initialDisplayName && payload.initialDisplayName)
                existente.initialDisplayName = payload.initialDisplayName;
            this.selectTabByKey(this.getPublicProfileTabKey(existente));
            return;
        }

        const tab: UserPublicProfileTab = {
            uid,
            initialDisplayName: `${payload?.initialDisplayName ?? ''}`.trim() || null,
        };
        const targetKey = this.getPublicProfileTabKey(tab);
        this.publicProfileTabs.push(tab);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    public quitarPerfilPublico(value?: string | UserPublicProfileTab): boolean {
        const key = typeof value === 'string'
            ? value
            : value ? this.getPublicProfileTabKey(value) : (this.activeTabKey.startsWith('perfil-publico:') ? this.activeTabKey : '');
        const tab = this.publicProfileTabs.find((item) => this.getPublicProfileTabKey(item) === key);
        if (!tab)
            return false;

        return this.closeTabWithNavigation(this.getPublicProfileTabKey(tab), () => {
            const indexTab = this.publicProfileTabs.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.publicProfileTabs.splice(indexTab, 1);
            return true;
        });
    }

    public actualizarEtiquetaPerfilPublico(payload: { uid: string; displayName: string | null; }): void {
        const uid = `${payload?.uid ?? ''}`.trim();
        if (uid.length < 1)
            return;

        const tab = this.publicProfileTabs.find((item) => item.uid === uid);
        if (!tab)
            return;

        tab.initialDisplayName = `${payload?.displayName ?? ''}`.trim() || tab.initialDisplayName || null;
    }

    recibirObjetoListado(value: { item: any, tipo: string }, operacion: string = 'detalles') {
        const tipoEdicion = normalizarTexto(operacion) === 'modificar' ? tipoEdicionDeListado(value.tipo, value.item) : null;
        if (tipoEdicion) {
            // Los listados del equipo (munición, materiales, aptitudes, objetos, conjuntos) dan la entrada con su tipo.
            this.abrirEdicion(tipoEdicion, tipoDeListaEquipo(value.tipo) ? value.item?.item : value.item);
            return;
        }
        if (value.tipo === 'razas') {
            this.abrirDetallesRaza(value.item);
        } else if (value.tipo === 'conjuros') {
            this.abrirDetallesConjuro(value.item);
        } else if (value.tipo === 'tipos de criatura') {
            this.abrirDetallesTipoCriatura(value.item);
        } else if (value.tipo === 'rasgos') {
            this.abrirDetallesRasgo(value.item);
        } else if (value.tipo === 'clases') {
            this.abrirDetallesClase(value.item);
        } else if (value.tipo === 'dotes') {
            this.abrirDetallesDote(value.item);
        } else if (value.tipo === 'ventajas') {
            this.abrirDetallesVentaja(value.item);
        } else if (value.tipo === 'especiales') {
            this.abrirDetallesEspecial(value.item);
        } else if (value.tipo === 'raciales') {
            this.abrirDetallesRacial(value.item);
        } else if (value.tipo === 'líneas de sangre') {
            // Una línea es un rasgo racial: su detalle es el del rasgo, que se lee entero por su id.
            this.abrirDetallesRacialPorId(Number(value.item?.Id));
        } else if (value.tipo === 'plantillas') {
            this.abrirDetallesPlantilla(value.item);
        } else if (value.tipo === 'subtipos') {
            this.abrirDetallesSubtipoDesdeResumen(value.item);
        } else if (value.tipo === 'monstruos') {
            // El listado y la búsqueda global dan la entrada del índice (`MonstruoIndice`): el detalle se lee por su id.
            this.abrirDetallesMonstruoPorId(Number(value.item?.Id));
        } else if (value.tipo === 'armas') {
            this.abrirDetallesArma(value.item);
        } else if (value.tipo === 'armaduras') {
            this.abrirDetallesArmadura(value.item);
        } else if (value.tipo === 'deidades') {
            this.abrirDetallesDeidad(value.item);
        } else if (value.tipo === 'idiomas') {
            this.abrirDetallesIdioma(value.item);
        } else if (value.tipo === 'crisoles de almas') {
            this.abrirDetallesFusion(value.item);
        } else if (value.tipo === 'chakras') {
            this.abrirDetallesChakraPorId(Number(value.item?.Id));
        } else if (value.tipo === 'manuales') {
            this.abrirDetallesManual(value.item);
        } else if (tipoDeListaEquipo(value.tipo)) {
            this.abrirDetallesEquipo(value.item);
        }
    }

    async abrirDetallesRaza(raza: Raza) {
        const abierto = this.detallesRazaAbiertos.find(r => r.Id === raza.Id);
        if (abierto)
            this.selectTabByKey(this.getRazaTabKey(abierto));
        else {
            const targetKey = this.getRazaTabKey(raza);
            this.detallesRazaAbiertos.push(raza);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    async abrirDetallesRazaPorId(idRaza: number) {
        const abierto = this.detallesRazaAbiertos.find(r => r.Id === idRaza);
        if (abierto) {
            this.selectTabByKey(this.getRazaTabKey(abierto));
            return;
        }

        (await this.rSvc.getRaza(idRaza)).subscribe(raza => {
            this.abrirDetallesRaza(raza);
        });
    }

    quitarDetallesRaza(value: string | Raza): boolean {
        const tab = typeof value === 'string'
            ? this.detallesRazaAbiertos.find(r => r.Nombre === value)
            : this.detallesRazaAbiertos.find(r => Number(r.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getRazaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesRazaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesRazaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    async abrirDetallesConjuro(conjuro: Conjuro) {
        const abierto = this.detallesConjuroAbiertos.find(c => c.Id === conjuro.Id);
        if (abierto)
            this.selectTabByKey(this.getConjuroTabKey(abierto));
        else {
            const targetKey = this.getConjuroTabKey(conjuro);
            this.detallesConjuroAbiertos.push(conjuro);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }
    quitarDetallesConjuro(value: string | Conjuro): boolean {
        const tab = typeof value === 'string'
            ? this.detallesConjuroAbiertos.find(c => c.Nombre === value)
            : this.detallesConjuroAbiertos.find(c => Number(c.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getConjuroTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesConjuroAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesConjuroAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    async abrirDetallesSortilega(ap: AptitudSortilega, fuente: string) {
        const abierto = this.detallesSortilegaAbiertos.find(c => c.ap.Conjuro.Id === ap.Conjuro.Id);
        if (abierto)
            this.selectTabByKey(this.getSortilegaTabKey(abierto));
        else {
            const tupla = { ap, fuente };
            const targetKey = this.getSortilegaTabKey(tupla);
            this.detallesSortilegaAbiertos.push(tupla);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }
    quitarDetallesSortilega(value: string | { ap: AptitudSortilega, fuente: string }): boolean {
        const tab = typeof value === 'string'
            ? this.detallesSortilegaAbiertos.find(c => c.ap.Conjuro.Nombre === value)
            : this.detallesSortilegaAbiertos.find(c => Number(c.ap.Conjuro.Id) === Number(value.ap.Conjuro.Id));
        if (!tab)
            return false;
        const closingKey = this.getSortilegaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesSortilegaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesSortilegaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    async abrirDetallesTipoCriatura(tipo: TipoCriatura) {
        const abierto = this.detallesTipoCriaturaAbiertos.find(t => t.Id === tipo.Id);
        if (abierto)
            this.selectTabByKey(this.getTipoTabKey(abierto));
        else {
            const targetKey = this.getTipoTabKey(tipo);
            this.detallesTipoCriaturaAbiertos.push(tipo);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }
    quitarDetallesTipoCriatura(value: string | TipoCriatura): boolean {
        const tab = typeof value === 'string'
            ? this.detallesTipoCriaturaAbiertos.find(t => t.Nombre === value)
            : this.detallesTipoCriaturaAbiertos.find(t => Number(t.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getTipoTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesTipoCriaturaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesTipoCriaturaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    abrirDetallesRasgo(rasgo: Rasgo) {
        if (!rasgo)
            return;

        const id = Number(rasgo?.Id);
        if (Number.isFinite(id) && id > 0) {
            const abierto = this.detallesRasgoAbiertos.find(r => r.Id === id);
            if (abierto) {
                this.selectTabByKey(this.getRasgoTabKey(abierto));
                return;
            }

            this.rasgoSvc.getRasgo(id).pipe(take(1)).subscribe({
                next: detalle => this.abrirDetallesRasgoConDatos({
                    Id: id,
                    Nombre: `${detalle?.Nombre ?? rasgo?.Nombre ?? ''}`.trim(),
                    Descripcion: `${detalle?.Descripcion ?? rasgo?.Descripcion ?? ''}`,
                    Oficial: toBoolean(detalle?.Oficial ?? rasgo?.Oficial, true),
                }),
                error: () => this.abrirDetallesRasgoConDatos({
                    Id: id,
                    Nombre: `${rasgo?.Nombre ?? ''}`.trim(),
                    Descripcion: `${rasgo?.Descripcion ?? ''}`,
                    Oficial: toBoolean(rasgo?.Oficial, true),
                }),
            });
            return;
        }

        this.abrirDetallesRasgoConDatos({
            Id: 0,
            Nombre: `${rasgo?.Nombre ?? ''}`.trim(),
            Descripcion: `${rasgo?.Descripcion ?? ''}`,
            Oficial: toBoolean(rasgo?.Oficial, true),
        });
    }

    private abrirDetallesRasgoConDatos(rasgo: Rasgo): void {
        const nombre = `${rasgo?.Nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;

        const abierto = this.detallesRasgoAbiertos.find(r =>
            (Number(r.Id) > 0 && Number(rasgo.Id) > 0 && Number(r.Id) === Number(rasgo.Id))
            || normalizarTexto(r.Nombre) === normalizarTexto(nombre));
        if (abierto) {
            this.selectTabByKey(this.getRasgoTabKey(abierto));
            return;
        }

        const creado: Rasgo = {
            Id: Number(rasgo?.Id) > 0 ? Number(rasgo.Id) : 0,
            Nombre: nombre,
            Descripcion: `${rasgo?.Descripcion ?? ''}`,
            Oficial: toBoolean(rasgo?.Oficial, true),
        };
        const targetKey = this.getRasgoTabKey(creado);
        this.detallesRasgoAbiertos.push({
            ...creado,
        });
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }
    quitarDetallesRasgo(value: string | Rasgo): boolean {
        const tab = typeof value === 'string'
            ? this.detallesRasgoAbiertos.find(t => t.Nombre === value)
            : this.detallesRasgoAbiertos.find(t => Number(t.Id) > 0 && Number(t.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getRasgoTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesRasgoAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesRasgoAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    getEtiquetaClase(clase: Clase): string {
        return `${clase.Nombre} (Clase)`;
    }

    getEtiquetaEspecial(especial: EspecialClaseDetalle): string {
        return `${especial.Nombre} (Especial)`;
    }

    getEtiquetaRacial(racial: RacialDetalle): string {
        return `${racial.Nombre} (Racial)`;
    }

    getEtiquetaManual(manual: ManualAsociadoDetalle): string {
        return `${manual.Nombre} (Manual)`;
    }

    getEtiquetaPlantilla(plantilla: Plantilla): string {
        return `${plantilla.Nombre} (Plantilla)`;
    }

    getEtiquetaSubtipo(subtipo: SubtipoDetalle): string {
        return `${subtipo.Nombre} (Subtipo)`;
    }

    getEtiquetaVentaja(ventaja: VentajaDetalle): string {
        return `${ventaja.Nombre} (${iconoRol(tipoRolDeVentaja(ventaja)).etiqueta})`;
    }

    getEtiquetaMonstruo(monstruo: MonstruoDetalle): string {
        return `${monstruo.Nombre} (Monstruo)`;
    }

    getEtiquetaArma(arma: ArmaDetalle): string {
        return `${arma.Nombre} (Arma)`;
    }

    getEtiquetaArmadura(armadura: ArmaduraDetalle): string {
        return `${armadura.Nombre} (${armadura.Es_escudo ? 'Escudo' : 'Armadura'})`;
    }

    getEtiquetaEquipo(entrada: EntradaEquipo): string {
        return etiquetaEntradaEquipo(entrada);
    }

    getEtiquetaDeidad(deidad: DeidadDetalle): string {
        return `${deidad.Nombre} (Deidad)`;
    }

    getEtiquetaIdioma(idioma: IdiomaDetalle): string {
        return `${idioma.Nombre} (Idioma)`;
    }

    getEtiquetaFusion(fusion: Fusion): string {
        return `${fusion.Nombre} (Crisol de almas)`;
    }

    getEtiquetaChakra(chakra: ChakraDetalle): string {
        return `${chakra.Nombre} (Chakra)`;
    }

    getEtiquetaListadoTab(tab: ListadoTabAbierto): string {
        const tipo = `${tab?.tipo ?? ''}`.trim();
        const operacion = normalizarTexto(tab?.operacion ?? '');
        if (operacion === 'insertar')
            return INSERCIONES_CATALOGO[tipo] ?? `Insertar ${tipo}`;
        if (operacion === 'modificar')
            return `Modificar ${tituloListado(tipo)}`;
        return `Lista de ${tituloListado(tipo)}`;
    }

    /** Si la inserción de un listado ya tiene pantalla (si no, «Insertar» abre su listado). */
    readonly tieneInsercion = tieneInsercion;
    /** El formulario de la pestaña de inserción de un listado («razas» → `raza`). */
    readonly tipoEdicionDeListado = tipoEdicionDeListado;
    /** Los catálogos con pestaña de «Modificar», en su orden, y el icono de cada una. */
    readonly tiposEdicion = TIPOS_EDICION;
    readonly tipoRolDeEdicion = tipoRolDeEdicion;

    /** El menú lateral del tema (`TemaWebService.menuLateral$`): por acción (A y C) o por catálogo (B). */
    menuLateral: MenuLateral = 'accion';

    /**
     * «Modificar» en los detalles que no lo tenían (especiales, raciales e idiomas): solo con el menú por catálogo (B),
     * donde no está «Modificar» del menú de siempre, y con permiso para ese catálogo. En A y C se siguen modificando
     * desde el menú, como antes.
     */
    modificableSoloEnElDetalle(lista: string): boolean {
        return this.menuLateral === 'catalogo' && puedeGestionarCatalogo(this.usrSvc, lista);
    }

    /** El nombre completo de una pestaña de «Modificar» («Editar racial: Alas»): su `label` y su tooltip. */
    etiquetaEdicion(tab: EdicionCatalogoTab): string {
        return EDICIONES_CATALOGO[tab.tipo].etiqueta(tab.nombre);
    }

    /** Lo que se lee en una pestaña de «Modificar» («Editar Alas»). */
    textoEdicion(tab: EdicionCatalogoTab): string {
        return EDICIONES_CATALOGO[tab.tipo].texto(tab.nombre);
    }

    /**
     * Abre la subida de nivel de un personaje (la pide la ficha con «Subir a nivel N», `SubidaNivelPuertaService`), la
     * corrección de su ficha («Corregir la ficha», fase 6) o la plantilla que adquiere («Adquirir una plantilla», fase 7)
     * en su pestaña, junto a las fichas; si ya está abierta, la enseña. Cada componente se carga la primera vez.
     */
    async abrirSubidaNivel(idPersonaje: number, modo: ModoPestanaSesion = 'subida', entradasExtra: Record<string, unknown> = {}): Promise<void> {
        const id = Math.trunc(Number(idPersonaje));
        if (!(id > 0))
            return;
        const clave = this.getSubidaTabKey(id, modo);
        const yaAbierta = this.subidasNivelAbiertas.find((subida) => subida.idPersonaje === id && subida.modo === modo);
        if (yaAbierta) {
            // Con un destino (tanda 8p: «Dominios de su raza» de la corrección), la que ya estaba abierta vuelve a él.
            if (entradasExtra['destino'])
                yaAbierta.entradas = { ...yaAbierta.entradas, destino: entradasExtra['destino'] };
            this.selectTabByKey(clave);
            return;
        }
        if (!this.componentesDeSesion[modo])
            this.componentesDeSesion[modo] = await PESTANAS_DE_SESION[modo].cargar();
        const nombre = this.detallesPersonajeAbiertos.find((pj) => Number(pj.Id) === id)?.Nombre ?? 'Personaje';
        const abierta: SesionAbierta = { idPersonaje: id, nombre, modo, cerrar: () => this.quitarSubidaNivel(id, modo), pestana: null, entradas: {} };
        // La raza mutada se renombra si es la conversión en muerto viviente.
        abierta.entradas = {
            idPersonaje: id, alTerminar: abierta.cerrar,
            ...(modo === 'mutacion' ? { alNombrar: (pestana: PestanaDeSesion | null) => abierta.pestana = pestana } : {}),
            ...entradasExtra,
        };
        this.subidasNivelAbiertas.push(abierta);
        this.registerOpenContext(clave, this.getSafeOpenerKey());
        this.focusOpenedTab(clave);
    }

    /** El icono de la pestaña de un modo (`auto_awesome` es solo de la IA: con los temas apagados, el de antes). */
    iconoDeSesion(modo: ModoPestanaSesion): string {
        return iconoSegunTemas(PESTANAS_DE_SESION[modo].icono, this.temasActivos);
    }

    /** El título de una pestaña de sesión («Subir de nivel: Aldric»), con el que le ponga su componente si la renombra. */
    tituloDeSesion(subida: SesionAbierta): string {
        return `${subida.pestana?.titulo ?? PESTANAS_DE_SESION[subida.modo].titulo}: ${subida.pestana?.nombre ?? subida.nombre}`;
    }

    quitarSubidaNivel(idPersonaje: number, modo: ModoPestanaSesion = 'subida'): boolean {
        const subida = this.subidasNivelAbiertas.find((item) => item.idPersonaje === Number(idPersonaje) && item.modo === modo);
        if (!subida)
            return false;
        return this.closeTabWithNavigation(this.getSubidaTabKey(subida.idPersonaje, subida.modo), () => {
            const indice = this.subidasNivelAbiertas.indexOf(subida);
            if (indice < 0)
                return false;
            this.subidasNivelAbiertas.splice(indice, 1);
            return true;
        });
    }

    /** Una población de una campaña en su pestaña (la abre «Poblaciones» de la gestión de campañas). */
    async abrirPoblacion(apertura: Extract<AperturaRol, { clase: 'poblacion' }>): Promise<void> {
        const clave = this.getPoblacionTabKey(apertura.idPoblacion);
        this.componentePoblacion ??= (await import('src/app/components/comercio/poblacion-vista/poblacion-vista.component')).PoblacionVistaComponent;
        if (this.poblacionesAbiertas.some((poblacion) => poblacion.id === apertura.idPoblacion)) {
            this.selectTabByKey(clave);
            return;
        }
        const abierta: PoblacionAbierta = { id: apertura.idPoblacion, nombre: apertura.nombre, entradas: {} };
        abierta.entradas = {
            idCampana: apertura.idCampana, idPoblacion: apertura.idPoblacion, campana: apertura.campana ?? '',
            alNombrar: (nombre: string) => abierta.nombre = nombre,
        };
        this.poblacionesAbiertas.push(abierta);
        this.registerOpenContext(clave, this.getSafeOpenerKey());
        this.focusOpenedTab(clave);
    }

    quitarPoblacion(id: number): boolean {
        return this.closeTabWithNavigation(this.getPoblacionTabKey(id), () => {
            const indice = this.poblacionesAbiertas.findIndex((poblacion) => poblacion.id === id);
            if (indice < 0)
                return false;
            this.poblacionesAbiertas.splice(indice, 1);
            return true;
        });
    }

    private getPoblacionTabKey(id: number): string {
        return `poblacion:${id}`;
    }

    private getSubidaTabKey(idPersonaje: number, modo: ModoPestanaSesion = 'subida'): string {
        return `${modo}:${Number(idPersonaje)}`;
    }

    private getPersonajeTabKey(personaje: Personaje): string {
        return `personaje:${Number(personaje?.Id ?? 0)}`;
    }

    public getEtiquetaPerfilPublico(tab: UserPublicProfileTab): string {
        const label = `${tab?.initialDisplayName ?? ''}`.trim();
        return `${label.length > 0 ? label : 'Perfil público'} (Perfil)`;
    }

    private getPublicProfileTabKey(tab: UserPublicProfileTab): string {
        return `perfil-publico:${tab.uid}`;
    }

    private getRazaTabKey(raza: Raza): string {
        return `raza:${Number(raza?.Id ?? 0)}`;
    }

    private getConjuroTabKey(conjuro: Conjuro): string {
        return `conjuro:${Number(conjuro?.Id ?? 0)}`;
    }

    private getSortilegaTabKey(tupla: { ap: AptitudSortilega, fuente: string }): string {
        return `sortilega:${Number(tupla?.ap?.Conjuro?.Id ?? 0)}`;
    }

    private getTipoTabKey(tipo: TipoCriatura): string {
        return `tipo:${Number(tipo?.Id ?? 0)}`;
    }

    private getRasgoTabKey(rasgo: Rasgo): string {
        const id = Number(rasgo?.Id ?? 0);
        if (Number.isFinite(id) && id > 0)
            return `rasgo:${id}`;
        return `rasgo:name:${normalizarTexto(rasgo?.Nombre ?? '')}`;
    }

    private getClaseTabKey(clase: Clase): string {
        return `clase:${Number(clase?.Id ?? 0)}`;
    }

    private getEspecialTabKey(especial: EspecialClaseDetalle): string {
        return `especial:${Number(especial?.Id ?? 0)}`;
    }

    private getRacialTabKey(racial: RacialDetalle): string {
        return `racial:${Number(racial?.Id ?? 0)}`;
    }

    private getDoteTabKey(doteCtx: DoteContextual): string {
        return `dote:${this.getClaveDoteTab(doteCtx)}`;
    }

    private getVentajaTabKey(ventaja: VentajaDetalle): string {
        const variante = this.esDesventaja(ventaja) ? 'd' : 'v';
        return `ventaja:${Number(ventaja?.Id ?? 0)}:${variante}`;
    }

    private getPlantillaTabKey(plantilla: Plantilla): string {
        return `plantilla:${Number(plantilla?.Id ?? 0)}`;
    }

    private getSubtipoTabKey(subtipo: SubtipoDetalle): string {
        return `subtipo:${Number(subtipo?.Id ?? 0)}`;
    }

    private getMonstruoTabKey(monstruo: MonstruoDetalle): string {
        return `monstruo:${Number(monstruo?.Id ?? 0)}`;
    }

    private getArmaTabKey(arma: ArmaDetalle): string {
        return `arma:${Number(arma?.Id ?? 0)}`;
    }

    private getArmaduraTabKey(armadura: ArmaduraDetalle): string {
        return `armadura:${Number(armadura?.Id ?? 0)}`;
    }

    private getDeidadTabKey(deidad: DeidadDetalle): string {
        return `deidad:${Number(deidad?.Id ?? 0)}`;
    }

    private getIdiomaTabKey(idioma: IdiomaDetalle): string {
        return `idioma:${Number(idioma?.Id ?? 0)}`;
    }

    private getFusionTabKey(fusion: Fusion): string {
        return `fusion:${Number(fusion?.Id ?? 0)}`;
    }

    private getChakraTabKey(chakra: ChakraDetalle): string {
        return `chakra:${Number(chakra?.Id ?? 0)}`;
    }

    private getListadoTabKey(tipo: string, operacion: string): string {
        return claveDePestanaListado(tipo, operacion);
    }

    private getListadoTabByKey(key: string): ListadoTabAbierto | undefined {
        return this.listadoTabsAbiertos.find((tab) => tab.key === key);
    }

    private getManualTabKey(manual: ManualAsociadoDetalle): string {
        return `manual:${Number(manual?.Id ?? 0)}`;
    }

    private esDesventaja(ventaja: VentajaDetalle): boolean {
        return tipoRolDeVentaja(ventaja) === 'desventaja';
    }

    async abrirDetallesClase(clase: Clase) {
        const abierto = this.detallesClaseAbiertos.find(c => c.Id === clase.Id);
        if (abierto)
            this.selectTabByKey(this.getClaseTabKey(abierto));
        else {
            const targetKey = this.getClaseTabKey(clase);
            this.detallesClaseAbiertos.push(clase);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    abrirDetallesConjuroPorId(idConjuro: number) {
        const id = Number(idConjuro);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesConjuroAbiertos.find(c => c.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getConjuroTabKey(abierto));
            return;
        }

        this.conjuroSvc.getConjuro(id).pipe(take(1)).subscribe(conjuro => {
            this.abrirDetallesConjuro(conjuro);
        });
    }

    abrirDetallesDotePorId(idDote: number) {
        const id = Number(idDote);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesDoteAbiertos.find(d => Number(d?.Dote?.Id) === id);
        if (abierto) {
            this.selectTabByKey(this.getDoteTabKey(abierto));
            return;
        }

        this.doteSvc.getDote(id).pipe(take(1)).subscribe(dote => {
            this.abrirDetallesDote(dote);
        });
    }

    abrirDetallesDotePorNombre(nombreDote: string) {
        if (this.esNombreNoAplicable(nombreDote))
            return;

        const abierto = this.detallesDoteAbiertos.find(d => normalizarTexto(d?.Dote?.Nombre ?? '') === normalizarTexto(nombreDote));
        if (abierto) {
            this.selectTabByKey(this.getDoteTabKey(abierto));
            return;
        }

        this.doteSvc.getDotes().pipe(take(1)).subscribe(dotes => {
            const encontrada = dotes.find(d => normalizarTexto(d?.Nombre ?? '') === normalizarTexto(nombreDote));
            if (encontrada) {
                this.abrirDetallesDote(encontrada);
                return;
            }

            Swal.fire({
                icon: 'warning',
                title: 'Dote no encontrada',
                text: `No se encontró una dote catalogada para "${nombreDote}"`,
                showConfirmButton: true
            });
        });
    }

    abrirDetallesClasePorNombre(nombreClase: string) {
        if (!nombreClase || nombreClase.trim().length < 1)
            return;

        const encontrado = this.detallesClaseAbiertos.find(c => normalizarTexto(c.Nombre) === normalizarTexto(nombreClase));
        if (encontrado) {
            this.selectTabByKey(this.getClaseTabKey(encontrado));
            return;
        }

        this.clSvc.buscarPorNombre(nombreClase).pipe(take(1)).subscribe(clase => {
            if (clase) {
                this.abrirDetallesClase(clase);
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Clase no encontrada',
                    text: `No se encontró la clase "${nombreClase}" en cache`,
                    showConfirmButton: true
                });
            }
        });
    }

    abrirDetallesClasePorId(idClase: number) {
        const id = Number(idClase);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesClaseAbiertos.find(c => c.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getClaseTabKey(abierto));
            return;
        }

        this.clSvc.getClase(id).pipe(take(1)).subscribe(clase => {
            this.abrirDetallesClase(clase);
        });
    }

    quitarDetallesClase(value: string | Clase): boolean {
        const tab = typeof value === 'string'
            ? this.detallesClaseAbiertos.find(c => this.getEtiquetaClase(c) === value)
            : this.detallesClaseAbiertos.find(c => Number(c.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getClaseTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesClaseAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesClaseAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    async abrirDetallesEspecial(especial: EspecialClaseDetalle) {
        const abierto = this.detallesEspecialAbiertos.find(e => e.Id === especial.Id);
        if (abierto)
            this.selectTabByKey(this.getEspecialTabKey(abierto));
        else {
            const targetKey = this.getEspecialTabKey(especial);
            this.detallesEspecialAbiertos.push(especial);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    abrirDetallesEspecialPorId(idEspecial: number) {
        const id = Number(idEspecial);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesEspecialAbiertos.find(e => e.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getEspecialTabKey(abierto));
            return;
        }

        this.especialSvc.getEspecial(id).pipe(take(1)).subscribe(especial => {
            this.abrirDetallesEspecial(especial);
        });
    }

    abrirDetallesEspecialPorNombre(nombreEspecial: string) {
        if (this.esNombreNoAplicable(nombreEspecial))
            return;

        const abierto = this.detallesEspecialAbiertos.find(e => normalizarTexto(e.Nombre) === normalizarTexto(nombreEspecial));
        if (abierto) {
            this.selectTabByKey(this.getEspecialTabKey(abierto));
            return;
        }

        this.especialSvc.getEspeciales().pipe(take(1)).subscribe(especiales => {
            const encontrado = especiales.find(e => normalizarTexto(e.Nombre) === normalizarTexto(nombreEspecial));
            if (encontrado) {
                this.abrirDetallesEspecial(encontrado);
                return;
            }

            this.doteSvc.getDotes().pipe(take(1)).subscribe(dotes => {
                const doteEncontrada = dotes.find(d => normalizarTexto(d?.Nombre ?? '') === normalizarTexto(nombreEspecial));
                if (doteEncontrada) {
                    this.abrirDetallesDote(doteEncontrada);
                    return;
                }

                Swal.fire({
                    icon: 'warning',
                    title: 'Especial no encontrado',
                    text: `No se encontró un especial catalogado para "${nombreEspecial}"`,
                    showConfirmButton: true
                });
            });
        });
    }

    quitarDetallesEspecial(value: string | EspecialClaseDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesEspecialAbiertos.find(e => this.getEtiquetaEspecial(e) === value)
            : this.detallesEspecialAbiertos.find(e => Number(e.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getEspecialTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesEspecialAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesEspecialAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    async abrirDetallesRacial(racial: RacialDetalle) {
        const abierto = this.detallesRacialAbiertos.find(r => r.Id === racial.Id);
        if (abierto)
            this.selectTabByKey(this.getRacialTabKey(abierto));
        else {
            const targetKey = this.getRacialTabKey(racial);
            this.detallesRacialAbiertos.push(racial);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    /**
     * La pestaña de «Modificar» de una entrada: desde la fila de su listado en modo modificar o desde el lápiz de su
     * detalle. Una sola por entrada: si ya está abierta, va a ella.
     */
    abrirEdicion<T extends EntradaEditable>(tipo: TipoEdicion, entrada: T | null | undefined): void {
        const id = Math.trunc(Number(entrada?.Id));
        if (!Number.isFinite(id) || id <= 0)
            return;

        const nombre = `${entrada?.Nombre ?? ''}`.trim();
        const key = claveEdicion(tipo, id);
        const abierta = this.ediciones[tipo].find((tab) => tab.key === key);
        if (abierta) {
            if (nombre.length > 0)
                abierta.nombre = nombre;
            this.selectTabByKey(abierta.key);
            return;
        }

        this.ediciones[tipo].push({ key, tipo, id, nombre: nombre || `#${id}` });
        this.registerOpenContext(key, this.getSafeOpenerKey());
        this.focusOpenedTab(key);
    }

    /** Cierra una pestaña de «Modificar» (sin nada, la activa); con cambios sin guardar, su formulario pregunta antes. */
    async quitarEdicion(value?: string | EdicionCatalogoTab): Promise<boolean> {
        const key = typeof value === 'string'
            ? value
            : value?.key ?? (this.activeTabKey.startsWith('edicion:') ? this.activeTabKey : '');
        const tab = TIPOS_EDICION
            .map((tipo) => this.ediciones[tipo].find((item) => item.key === key))
            .find((item): item is EdicionCatalogoTab => !!item);
        if (!tab)
            return false;
        const editor = this.editoresDeCatalogo?.toArray().find((componente) => componente.editorTabKey === tab.key);
        if (editor && !(await editor.confirmarSalidaSiHayCambios()))
            return false;

        return this.closeTabWithNavigation(tab.key, () => {
            const abiertas = this.ediciones[tab.tipo];
            const indexTab = abiertas.indexOf(tab);
            if (indexTab < 0)
                return false;
            abiertas.splice(indexTab, 1);
            return true;
        });
    }

    /** Tras guardar una modificación: su detalle abierto (si lo hay) y el nombre de su pestaña, con lo nuevo. */
    onEdicionGuardada<T extends EntradaEditable>(tipo: TipoEdicion, entrada: T | null | undefined): void {
        const id = Number(entrada?.Id);
        if (!entrada || !(id > 0))
            return;

        const detalles = this.detallesDeEdicion(tipo);
        const detalleIndex = detalles.findIndex((item) => Number(item.Id) === id);
        if (detalleIndex >= 0)
            detalles.splice(detalleIndex, 1, entrada);
        // El detalle de una dote guarda la dote con su contexto (quién la tiene): se cambia la dote y se deja el contexto.
        if (tipo === 'dote')
            this.detallesDoteAbiertos = this.detallesDoteAbiertos
                .map((ctx) => Number(ctx?.Dote?.Id) === id ? { ...ctx, Dote: entrada as unknown as Dote } : ctx);
        // Los detalles del equipo (munición, materiales, aptitudes, objetos y conjuntos) van con su tipo.
        if (tipo === 'municion' || tipo === 'material' || tipo === 'encantamiento' || tipo === 'objeto' || tipo === 'conjunto')
            this.detallesEquipoAbiertos = this.detallesEquipoAbiertos
                .map((abierta) => abierta.tipo === tipo && Number(abierta.item?.Id) === id ? { tipo, item: entrada } as unknown as EntradaEquipo : abierta);
        // El detalle de un manual lleva además lo que lo cita (`Asociados`): se cambian sus datos y se deja lo demás.
        if (tipo === 'manual')
            this.detallesManualAbiertos = this.detallesManualAbiertos
                .map((manual) => Number(manual?.Id) === id ? { ...manual, ...(entrada as object) } as ManualAsociadoDetalle : manual);
        // Un familiar o un compañero que sale del monstruo lleva su mismo `Id`: solo se cambia el detalle del monstruo.
        if (tipo === 'monstruo')
            this.detallesMonstruoAbiertos = this.detallesMonstruoAbiertos
                .map((monstruo) => Number(monstruo?.Id) === id && !esMonstruoDerivado(monstruo) ? entrada as unknown as MonstruoDetalle : monstruo);

        const tab = this.ediciones[tipo].find((item) => item.id === id);
        if (tab)
            tab.nombre = `${entrada.Nombre ?? ''}`.trim() || tab.nombre;
    }

    /** Los detalles abiertos del catálogo de una pestaña de «Modificar», para refrescarlos al guardar. */
    private detallesDeEdicion(tipo: TipoEdicion): { Id?: unknown; }[] {
        switch (tipo) {
            case 'racial':
                return this.detallesRacialAbiertos;
            case 'idioma':
                return this.detallesIdiomaAbiertos;
            case 'especial':
                return this.detallesEspecialAbiertos;
            case 'clase':
                return this.detallesClaseAbiertos;
            case 'plantilla':
                return this.detallesPlantillaAbiertos;
            case 'raza':
                return this.detallesRazaAbiertos;
            case 'conjuro':
                return this.detallesConjuroAbiertos;
            case 'dote':
                // Van con su contexto (`DoteContextual`): los refresca `onEdicionGuardada`.
                return [];
            case 'monstruo':
                // Con ellos pueden estar sus familiares y compañeros (con el mismo `Id`): los refresca `onEdicionGuardada`.
                return [];
            case 'arma':
                return this.detallesArmaAbiertos;
            case 'armadura':
                return this.detallesArmaduraAbiertos;
            case 'rasgo':
                return this.detallesRasgoAbiertos;
            case 'ventaja':
            case 'desventaja':
                return this.detallesVentajaAbiertos;
            case 'fusion':
                return this.detallesFusionAbiertos;
            case 'chakra':
                return this.detallesChakraAbiertos;
            case 'municion':
            case 'material':
            case 'encantamiento':
            case 'objeto':
            case 'conjunto':
                // Van con su tipo (`EntradaEquipo`): los refresca `onEdicionGuardada`.
                return [];
            case 'tipo_criatura':
                return this.detallesTipoCriaturaAbiertos;
            case 'subtipo':
                return this.detallesSubtipoAbiertos;
            case 'deidad':
                return this.detallesDeidadAbiertos;
            case 'manual':
                // Llevan además lo que cita el manual (`Asociados`): los refresca `onEdicionGuardada`.
                return [];
        }
    }

    /** El lápiz «Modificar» del detalle de una ventaja o una desventaja: cada una con su tipo (el signo de su coste). */
    abrirEdicionVentaja(ventaja: VentajaDetalle): void {
        this.abrirEdicion(tipoRolDeVentaja(ventaja), ventaja);
    }

    abrirDetallesRacialPorId(idRacial: number) {
        const id = Number(idRacial);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesRacialAbiertos.find(r => r.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getRacialTabKey(abierto));
            return;
        }

        this.racialSvc.getRacial(id).pipe(take(1)).subscribe(racial => {
            this.abrirDetallesRacial(racial);
        });
    }

    abrirDetallesRacialPorNombre(nombreRacial: string) {
        if (this.esNombreNoAplicable(nombreRacial))
            return;

        const abierto = this.buscarRacialPorNombre(this.detallesRacialAbiertos, nombreRacial);
        if (abierto) {
            this.selectTabByKey(this.getRacialTabKey(abierto));
            return;
        }

        this.racialSvc.getRaciales().pipe(take(1)).subscribe(raciales => {
            const encontrada = this.buscarRacialPorNombre(raciales, nombreRacial);
            if (encontrada) {
                this.abrirDetallesRacial(encontrada);
                return;
            }

            Swal.fire({
                icon: 'warning',
                title: 'Racial no encontrada',
                text: `No se encontró una racial catalogada para "${nombreRacial}"`,
                showConfirmButton: true
            });
        });
    }

    abrirDetallesRacialDesdeReferencia(referencia: RacialReferencia | string) {
        if (typeof referencia === 'string') {
            this.abrirDetallesRacialPorNombre(referencia.trim());
            return;
        }

        const id = Number(referencia?.id);
        if (Number.isFinite(id) && id > 0) {
            this.abrirDetallesRacialPorId(id);
            return;
        }

        this.abrirDetallesRacialPorNombre(`${referencia?.nombre ?? ''}`.trim());
    }

    abrirDetallesTipoCriaturaPorId(idTipo: number) {
        const id = Number(idTipo);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesTipoCriaturaAbiertos.find(t => t.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getTipoTabKey(abierto));
            return;
        }

        this.tcSvc.getTipoCriatura(id).pipe(take(1)).subscribe(tipo => {
            this.abrirDetallesTipoCriatura(tipo);
        });
    }

    async abrirDetallesPlantilla(plantilla: Plantilla) {
        const abierto = this.detallesPlantillaAbiertos.find(p => p.Id === plantilla.Id);
        if (abierto)
            this.selectTabByKey(this.getPlantillaTabKey(abierto));
        else {
            const targetKey = this.getPlantillaTabKey(plantilla);
            this.detallesPlantillaAbiertos.push(plantilla);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    abrirDetallesPlantillaPorId(idPlantilla: number) {
        const id = Number(idPlantilla);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesPlantillaAbiertos.find(p => p.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getPlantillaTabKey(abierto));
            return;
        }

        this.plantillaSvc.getPlantilla(id).pipe(take(1)).subscribe(plantilla => {
            this.abrirDetallesPlantilla(plantilla);
        });
    }

    abrirDetallesPlantillaPorNombre(nombrePlantilla: string) {
        if (!nombrePlantilla || nombrePlantilla.trim().length < 1)
            return;

        const abierta = this.detallesPlantillaAbiertos.find(p => normalizarTexto(p.Nombre) === normalizarTexto(nombrePlantilla));
        if (abierta) {
            this.selectTabByKey(this.getPlantillaTabKey(abierta));
            return;
        }

        this.plantillaSvc.buscarPorNombre(nombrePlantilla).pipe(take(1)).subscribe(plantilla => {
            if (plantilla) {
                this.abrirDetallesPlantilla(plantilla);
                return;
            }

            Swal.fire({
                icon: 'warning',
                title: 'Plantilla no encontrada',
                text: `No se encontro la plantilla "${nombrePlantilla}"`,
                showConfirmButton: true
            });
        });
    }

    abrirDetallesPlantillaDesdeFicha(payload: { id?: number | null; nombre: string; }) {
        const id = Number(payload?.id ?? 0);
        if (Number.isFinite(id) && id > 0) {
            this.abrirDetallesPlantillaPorId(id);
            return;
        }

        this.abrirDetallesPlantillaPorNombre(payload?.nombre ?? '');
    }

    async abrirDetallesSubtipo(subtipo: SubtipoDetalle) {
        const abierto = this.detallesSubtipoAbiertos.find(s => s.Id === subtipo.Id);
        if (abierto)
            this.selectTabByKey(this.getSubtipoTabKey(abierto));
        else {
            const targetKey = this.getSubtipoTabKey(subtipo);
            this.detallesSubtipoAbiertos.push(subtipo);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    abrirDetallesSubtipoPorId(idSubtipo: number) {
        const id = Number(idSubtipo);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesSubtipoAbiertos.find(s => s.Id === id);
        if (abierto) {
            this.selectTabByKey(this.getSubtipoTabKey(abierto));
            return;
        }

        this.subtipoSvc.getSubtipo(id).pipe(take(1)).subscribe(subtipo => {
            this.abrirDetallesSubtipo(subtipo);
        });
    }

    abrirDetallesSubtipoPorNombre(nombreSubtipo: string) {
        if (!nombreSubtipo || nombreSubtipo.trim().length < 1)
            return;

        const abierto = this.detallesSubtipoAbiertos.find(s => normalizarTexto(s.Nombre) === normalizarTexto(nombreSubtipo));
        if (abierto) {
            this.selectTabByKey(this.getSubtipoTabKey(abierto));
            return;
        }

        this.subtipoSvc.buscarPorNombre(nombreSubtipo).pipe(take(1)).subscribe(subtipo => {
            if (subtipo) {
                this.abrirDetallesSubtipoPorId(subtipo.Id);
                return;
            }

            Swal.fire({
                icon: 'warning',
                title: 'Subtipo no encontrado',
                text: `No se encontro el subtipo "${nombreSubtipo}"`,
                showConfirmButton: true
            });
        });
    }

    abrirDetallesSubtipoDesdeResumen(subtipo: SubtipoResumen) {
        const id = Number(subtipo?.Id ?? 0);
        if (Number.isFinite(id) && id > 0) {
            this.abrirDetallesSubtipoPorId(id);
            return;
        }
        this.abrirDetallesSubtipoPorNombre(subtipo?.Nombre ?? '');
    }

    abrirDetallesSubtipoDesdeReferencia(payload: { Id?: number | null; Nombre?: string; } | string) {
        if (typeof payload === 'string') {
            this.abrirDetallesSubtipoPorNombre(payload.trim());
            return;
        }

        const id = Number(payload?.Id ?? 0);
        if (Number.isFinite(id) && id > 0) {
            this.abrirDetallesSubtipoPorId(id);
            return;
        }

        this.abrirDetallesSubtipoPorNombre(`${payload?.Nombre ?? ''}`.trim());
    }

    abrirDetallesMonstruo(monstruo: MonstruoDetalle) {
        if (!monstruo || Number(monstruo?.Id) <= 0)
            return;

        const abierto = this.detallesMonstruoAbiertos.find(m => Number(m.Id) === Number(monstruo.Id));
        if (abierto) {
            this.selectTabByKey(this.getMonstruoTabKey(abierto));
            return;
        }

        const targetKey = this.getMonstruoTabKey(monstruo);
        this.detallesMonstruoAbiertos.push(monstruo);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesMonstruoPorId(idMonstruo: number) {
        const id = Number(idMonstruo);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesMonstruoAbiertos.find(m => Number(m.Id) === id);
        if (abierto) {
            this.selectTabByKey(this.getMonstruoTabKey(abierto));
            return;
        }

        this.monstruoSvc.getMonstruo(id).pipe(take(1)).subscribe(monstruo => {
            this.abrirDetallesMonstruo(monstruo);
        });
    }

    abrirDetallesArma(arma: ArmaDetalle) {
        if (!arma || Number(arma?.Id) <= 0)
            return;

        const abierto = this.detallesArmaAbiertos.find(a => Number(a.Id) === Number(arma.Id));
        if (abierto) {
            this.selectTabByKey(this.getArmaTabKey(abierto));
            return;
        }

        const targetKey = this.getArmaTabKey(arma);
        this.detallesArmaAbiertos.push(arma);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesArmaPorId(idArma: number) {
        const id = Number(idArma);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesArmaAbiertos.find(a => Number(a.Id) === id);
        if (abierto) {
            this.selectTabByKey(this.getArmaTabKey(abierto));
            return;
        }

        this.armaSvc.getArma(id).pipe(take(1)).subscribe(arma => {
            this.abrirDetallesArma(arma);
        });
    }

    quitarDetallesArma(value: string | ArmaDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesArmaAbiertos.find(a => this.getEtiquetaArma(a) === value)
            : this.detallesArmaAbiertos.find(a => Number(a.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getArmaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesArmaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesArmaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    abrirDetallesArmadura(armadura: ArmaduraDetalle) {
        if (!armadura || Number(armadura?.Id) <= 0)
            return;

        const abierto = this.detallesArmaduraAbiertos.find(a => Number(a.Id) === Number(armadura.Id));
        if (abierto) {
            this.selectTabByKey(this.getArmaduraTabKey(abierto));
            return;
        }

        const targetKey = this.getArmaduraTabKey(armadura);
        this.detallesArmaduraAbiertos.push(armadura);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesArmaduraPorId(idArmadura: number) {
        const id = Number(idArmadura);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesArmaduraAbiertos.find(a => Number(a.Id) === id);
        if (abierto) {
            this.selectTabByKey(this.getArmaduraTabKey(abierto));
            return;
        }

        this.armaduraSvc.getArmadura(id).pipe(take(1)).subscribe(armadura => {
            this.abrirDetallesArmadura(armadura);
        });
    }

    abrirDetallesEquipo(entrada: EntradaEquipo) {
        if (!entrada?.item || Number(entrada.item.Id) <= 0)
            return;

        const targetKey = claveEntradaEquipo(entrada);
        if (this.detallesEquipoAbiertos.some((abierta) => claveEntradaEquipo(abierta) === targetKey)) {
            this.selectTabByKey(targetKey);
            return;
        }

        this.detallesEquipoAbiertos.push(entrada);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesEquipoPorId(referencia: { tipo: TipoCatalogoEquipo; id: number; }) {
        const id = Number(referencia?.id);
        if (!referencia?.tipo || !Number.isFinite(id) || id <= 0)
            return;

        const targetKey = claveEquipo(referencia.tipo, id);
        if (this.detallesEquipoAbiertos.some((abierta) => claveEntradaEquipo(abierta) === targetKey)) {
            this.selectTabByKey(targetKey);
            return;
        }

        this.equipoSvc?.getEntrada(referencia.tipo, id).pipe(take(1)).subscribe({
            next: (entrada) => this.abrirDetallesEquipo(entrada),
            error: () => undefined,
        });
    }

    abrirDetallesDeidad(deidad: DeidadDetalle) {
        if (!deidad || Number(deidad?.Id) <= 0)
            return;

        const abierto = this.detallesDeidadAbiertos.find((item) => Number(item.Id) === Number(deidad.Id));
        if (abierto) {
            this.selectTabByKey(this.getDeidadTabKey(abierto));
            return;
        }

        const targetKey = this.getDeidadTabKey(deidad);
        this.detallesDeidadAbiertos.push(deidad);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesDeidadPorId(idDeidad: number) {
        const id = Number(idDeidad);
        if (!Number.isFinite(id) || id <= 0)
            return;

        const abierto = this.detallesDeidadAbiertos.find((item) => Number(item.Id) === id);
        if (abierto) {
            this.selectTabByKey(this.getDeidadTabKey(abierto));
            return;
        }

        this.deidadSvc.getDeidad(id).pipe(take(1)).subscribe((deidad) => {
            this.abrirDetallesDeidad(deidad);
        });
    }

    abrirDetallesDeidadPorNombre(nombreDeidad: string) {
        const nombre = `${nombreDeidad ?? ''}`.trim();
        const nombreNormalizado = normalizarTexto(nombre);
        if (esSinDeidad(nombreNormalizado))
            return;

        const abierta = this.detallesDeidadAbiertos.find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNormalizado);
        if (abierta) {
            this.selectTabByKey(this.getDeidadTabKey(abierta));
            return;
        }

        this.deidadSvc.getDeidades().pipe(take(1)).subscribe({
            next: (deidades) => {
                const encontrada = (deidades ?? []).find((item) => normalizarTexto(item?.Nombre ?? '') === nombreNormalizado);
                if (encontrada) {
                    this.abrirDetallesDeidad(encontrada);
                    return;
                }

                Swal.fire({
                    icon: 'warning',
                    title: 'Deidad no encontrada',
                    text: `No se encontro la deidad "${nombre}"`,
                    showConfirmButton: true
                });
            },
            error: () => {
                Swal.fire({
                    icon: 'warning',
                    title: 'No se pudo cargar el catálogo',
                    text: 'Error leyendo deidades desde cache local.',
                    showConfirmButton: true
                });
            },
        });
    }

    quitarDetallesDeidad(value: string | DeidadDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesDeidadAbiertos.find((item) => this.getEtiquetaDeidad(item) === value)
            : this.detallesDeidadAbiertos.find((item) => Number(item.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getDeidadTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesDeidadAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesDeidadAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    abrirDetallesIdioma(idioma: IdiomaDetalle) {
        if (!idioma || Number(idioma?.Id) <= 0)
            return;

        const abierto = this.detallesIdiomaAbiertos.find((item) => Number(item.Id) === Number(idioma.Id));
        if (abierto) {
            this.selectTabByKey(this.getIdiomaTabKey(abierto));
            return;
        }

        const targetKey = this.getIdiomaTabKey(idioma);
        this.detallesIdiomaAbiertos.push(idioma);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesFusion(fusion: Fusion): void {
        this.abrirDetalleEnLista(this.detallesFusionAbiertos, fusion, (item) => this.getFusionTabKey(item));
    }

    abrirDetallesFusionPorId(idFusion: number): void {
        this.abrirDetallePorIdEnLista(idFusion, this.detallesFusionAbiertos, (item) => this.getFusionTabKey(item),
            (id) => this.incarnumSvc?.getFusion(id), (fusion) => this.abrirDetallesFusion(fusion));
    }

    quitarDetallesFusion(value: string | Fusion): boolean {
        return this.quitarDetalleDeLista(this.detallesFusionAbiertos, value,
            (item) => this.getEtiquetaFusion(item), (item) => this.getFusionTabKey(item));
    }

    abrirDetallesChakra(chakra: ChakraDetalle): void {
        this.abrirDetalleEnLista(this.detallesChakraAbiertos, chakra, (item) => this.getChakraTabKey(item));
    }

    abrirDetallesChakraPorId(idChakra: number): void {
        this.abrirDetallePorIdEnLista(idChakra, this.detallesChakraAbiertos, (item) => this.getChakraTabKey(item),
            (id) => this.incarnumSvc?.getChakra(id), (chakra) => this.abrirDetallesChakra(chakra));
    }

    quitarDetallesChakra(value: string | ChakraDetalle): boolean {
        return this.quitarDetalleDeLista(this.detallesChakraAbiertos, value,
            (item) => this.getEtiquetaChakra(item), (item) => this.getChakraTabKey(item));
    }

    /** Abre el detalle en su pestaña de una lista de detalles abiertos (por `Id`), o enfoca la que ya estaba. */
    private abrirDetalleEnLista<T extends { Id: number }>(lista: T[], item: T, clave: (item: T) => string): void {
        if (!item || Number(item?.Id) <= 0)
            return;
        if (this.enfocarDetalleAbierto(lista, Number(item.Id), clave))
            return;
        const targetKey = clave(item);
        lista.push(item);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    /** Abre el detalle por su id: enfoca el que ya estaba o pide el que da `pedir` y lo abre con `abrir`. */
    private abrirDetallePorIdEnLista<T extends { Id: number }>(
        idItem: number,
        lista: T[],
        clave: (item: T) => string,
        pedir: (id: number) => Observable<T> | undefined,
        abrir: (item: T) => void,
    ): void {
        const id = Number(idItem);
        if (!Number.isFinite(id) || id <= 0)
            return;
        if (this.enfocarDetalleAbierto(lista, id, clave))
            return;
        pedir(id)?.pipe(take(1)).subscribe({ next: abrir, error: () => undefined });
    }

    /** Si el detalle con ese `Id` ya está abierto, enfoca su pestaña y devuelve `true`. */
    private enfocarDetalleAbierto<T extends { Id: number }>(lista: T[], id: number, clave: (item: T) => string): boolean {
        const abierto = lista.find((item) => Number(item.Id) === id);
        if (abierto)
            this.selectTabByKey(clave(abierto));
        return !!abierto;
    }

    /** Cierra la pestaña del detalle (por su etiqueta o por el elemento) y lo quita de su lista. */
    private quitarDetalleDeLista<T extends { Id: number }>(
        lista: T[],
        value: string | T,
        etiqueta: (item: T) => string,
        clave: (item: T) => string,
    ): boolean {
        const tab = typeof value === 'string'
            ? lista.find((item) => etiqueta(item) === value)
            : lista.find((item) => Number(item.Id) === Number(value.Id));
        if (!tab)
            return false;
        return this.closeTabWithNavigation(clave(tab), () => {
            const indexTab = lista.indexOf(tab);
            if (indexTab < 0)
                return false;
            lista.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesIdioma(value: string | IdiomaDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesIdiomaAbiertos.find((item) => this.getEtiquetaIdioma(item) === value)
            : this.detallesIdiomaAbiertos.find((item) => Number(item.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getIdiomaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesIdiomaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesIdiomaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesArmadura(value: string | ArmaduraDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesArmaduraAbiertos.find(a => this.getEtiquetaArmadura(a) === value)
            : this.detallesArmaduraAbiertos.find(a => Number(a.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getArmaduraTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesArmaduraAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesArmaduraAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesEquipo(value: string | EntradaEquipo): boolean {
        const tab = typeof value === 'string'
            ? this.detallesEquipoAbiertos.find((entrada) => this.getEtiquetaEquipo(entrada) === value)
            : this.detallesEquipoAbiertos.find((entrada) => claveEntradaEquipo(entrada) === claveEntradaEquipo(value));
        if (!tab)
            return false;
        return this.closeTabWithNavigation(claveEntradaEquipo(tab), () => {
            const indexTab = this.detallesEquipoAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesEquipoAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesMonstruo(value: string | MonstruoDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesMonstruoAbiertos.find(m => this.getEtiquetaMonstruo(m) === value)
            : this.detallesMonstruoAbiertos.find(m => Number(m.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getMonstruoTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesMonstruoAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesMonstruoAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesRacial(value: string | RacialDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesRacialAbiertos.find(r => this.getEtiquetaRacial(r) === value)
            : this.detallesRacialAbiertos.find(r => Number(r.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getRacialTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesRacialAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesRacialAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesPlantilla(value: string | Plantilla): boolean {
        const tab = typeof value === 'string'
            ? this.detallesPlantillaAbiertos.find(p => this.getEtiquetaPlantilla(p) === value)
            : this.detallesPlantillaAbiertos.find(p => Number(p.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getPlantillaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesPlantillaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesPlantillaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesSubtipo(value: string | SubtipoDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesSubtipoAbiertos.find(s => this.getEtiquetaSubtipo(s) === value)
            : this.detallesSubtipoAbiertos.find(s => Number(s.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getSubtipoTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesSubtipoAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesSubtipoAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    abrirDetallesManual(manual: ManualAsociadoDetalle): void {
        if (!manual || Number(manual.Id) <= 0)
            return;
        const abierto = this.detallesManualAbiertos.find(m => m.Id === manual.Id);
        if (abierto) {
            this.selectTabByKey(this.getManualTabKey(abierto));
            return;
        }

        const targetKey = this.getManualTabKey(manual);
        this.detallesManualAbiertos.push(manual);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    quitarDetallesManual(value: string | ManualAsociadoDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesManualAbiertos.find(m => this.getEtiquetaManual(m) === value)
            : this.detallesManualAbiertos.find(m => Number(m.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getManualTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesManualAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesManualAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    getEtiquetaDote(doteCtx: DoteContextual): string {
        return `${doteCtx.Dote.Nombre} (Dote - ${doteCtx.Contexto.Entidad}${this.sufijoElegidoDote(doteCtx)})`;
    }

    /** Lo que se ve en la pestaña de una dote: su nombre y, si la tiene, la elección («Soltura con un arma: Espada larga»). */
    getNombreDoteTab(doteCtx: DoteContextual): string {
        return `${doteCtx.Dote.Nombre}${this.sufijoElegidoDote(doteCtx)}`;
    }

    /** «: Espada larga», si la dote lleva una elección; si no («No aplica»), nada. */
    private sufijoElegidoDote(doteCtx: DoteContextual): string {
        return doteCtx.Contexto.Extra && doteCtx.Contexto.Extra !== 'No aplica' ? `: ${doteCtx.Contexto.Extra}` : '';
    }

    getClaveDoteTab(doteCtx: DoteContextual): string {
        return `${doteCtx.Dote.Id}|${doteCtx.Contexto.Entidad}|${doteCtx.Contexto.Id_extra}|${doteCtx.Contexto.Extra ?? ''}`;
    }

    toDoteContextual(dote: Dote | DoteContextual): DoteContextual {
        if ((dote as DoteContextual).Dote)
            return dote as DoteContextual;
        return {
            Dote: dote as Dote,
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: 0,
                Id_extra: -1,
                Extra: 'No aplica',
                Origen: '',
            }
        };
    }

    async abrirDetallesDote(dote: Dote | DoteContextual) {
        const doteCtx = this.toDoteContextual(dote);
        const clave = this.getClaveDoteTab(doteCtx);
        const abierto = this.detallesDoteAbiertos.find(tab => this.getClaveDoteTab(tab) === clave);

        if (abierto)
            this.selectTabByKey(this.getDoteTabKey(abierto));
        else {
            const targetKey = this.getDoteTabKey(doteCtx);
            this.detallesDoteAbiertos.push(doteCtx);
            this.registerOpenContext(targetKey, this.getSafeOpenerKey());
            this.focusOpenedTab(targetKey);
        }
    }

    abrirDetallesVentaja(ventaja: VentajaDetalle) {
        if (!ventaja || Number(ventaja.Id) <= 0)
            return;

        const abierto = this.detallesVentajaAbiertos.find(v => Number(v.Id) === Number(ventaja.Id));
        if (abierto) {
            this.selectTabByKey(this.getVentajaTabKey(abierto));
            return;
        }

        const targetKey = this.getVentajaTabKey(ventaja);
        this.detallesVentajaAbiertos.push(ventaja);
        this.registerOpenContext(targetKey, this.getSafeOpenerKey());
        this.focusOpenedTab(targetKey);
    }

    abrirDetallesVentajaDesdeReferencia(payload: { nombre: string; origen?: string; }): void {
        const nombre = `${payload?.nombre ?? ''}`.trim();
        if (nombre.length < 1)
            return;

        combineLatest([
            this.ventajaSvc.getVentajas().pipe(take(1)),
            this.ventajaSvc.getDesventajas().pipe(take(1)),
        ]).subscribe({
            next: ([ventajas, desventajas]) => {
                const encontrada = this.buscarVentajaDesdeReferencia(nombre, `${payload?.origen ?? ''}`.trim(), ventajas, desventajas);
                if (encontrada) {
                    this.abrirDetallesVentaja(encontrada);
                    return;
                }

                Swal.fire({
                    icon: 'warning',
                    title: 'Ventaja/Desventaja no encontrada',
                    text: `No se encontró "${nombre}" en el catálogo local.`,
                    showConfirmButton: true
                });
            },
            error: () => {
                Swal.fire({
                    icon: 'warning',
                    title: 'No se pudo cargar el catálogo',
                    text: 'Error leyendo ventajas y desventajas desde cache local.',
                    showConfirmButton: true
                });
            },
        });
    }

    quitarDetallesDote(doteCtx: DoteContextual): boolean {
        const clave = this.getClaveDoteTab(doteCtx);
        const tab = this.detallesDoteAbiertos.find(d => this.getClaveDoteTab(d) === clave);
        if (!tab)
            return false;
        const closingKey = this.getDoteTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesDoteAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesDoteAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    quitarDetallesDotePorLabel(label: string): boolean {
        const tab = this.detallesDoteAbiertos.find(d => this.getEtiquetaDote(d) === label);
        if (!tab)
            return false;
        return this.quitarDetallesDote(tab);
    }

    quitarDetallesVentaja(value: string | VentajaDetalle): boolean {
        const tab = typeof value === 'string'
            ? this.detallesVentajaAbiertos.find(v => this.getEtiquetaVentaja(v) === value)
            : this.detallesVentajaAbiertos.find(v => Number(v.Id) === Number(value.Id));
        if (!tab)
            return false;
        const closingKey = this.getVentajaTabKey(tab);
        return this.closeTabWithNavigation(closingKey, () => {
            const indexTab = this.detallesVentajaAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.detallesVentajaAbiertos.splice(indexTab, 1);
            return true;
        });
    }

    verPersonajes() {
        this.selectTabByKey(this.getDefaultBaseTabKey(), true);
    }

    @Output() CerrarNuevoPersonajeTab: EventEmitter<void> = new EventEmitter();
    /** Se ha abierto con la campaña ya elegida, desde un enlace: el marco pone su pestaña. */
    @Output() NuevoPersonajeAbierto: EventEmitter<void> = new EventEmitter();
    /**
     * «Nuevo personaje» desde el inicio vacío o, con su raza, «Crear PNJ con clases» del detalle de un monstruo (fase 5,
     * tanda 3b): lo abre el menú, que comprueba la sesión y el permiso.
     */
    @Output() NuevoPersonajeSolicitado: EventEmitter<InicioPnjDeRaza | null> = new EventEmitter();

    /** «Crear PNJ con clases»: un PNJ de la raza enlazada al monstruo, con los DG elegidos en su bloque «Avance», si los hay. */
    crearPnjDeMonstruo({ monstruo, dgs }: PnjDeMonstruoPedido): void {
        const raza = monstruo?.Raza;
        if (!raza || !(raza.Id > 0))
            return;
        this.NuevoPersonajeSolicitado.emit({ idRaza: raza.Id, nombre: raza.Nombre, ...(dgs ? { dgs } : {}) });
    }
    /** La pestaña dice qué se crea: «Nuevo personaje» hasta elegirlo y después «Nuevo personaje jugador» o «Nuevo PNJ». */
    get etiquetaNuevoPersonaje(): string {
        return tituloNuevoPersonaje(this.creacion?.TipoPersonajeCreacion);
    }

    quitarNuevoPersonaje() {
        this.closeTabWithNavigation(this.TAB_NUEVO, () => {
            this.creacion.resetearCreacionNuevoPersonaje();
            this.creadorEnCampana?.cerrar();
            this.CerrarNuevoPersonajeTab.emit();
            return true;
        });
    }

    onCerrarNuevoPersonajeSolicitado(): void {
        this.quitarNuevoPersonaje();
    }

    onNuevoPersonajeFinalizado(idPersonaje: number): void {
        const id = Math.trunc(Number(idPersonaje));
        if (!Number.isFinite(id) || id <= 0)
            return;
        if (this.soloCreador) {
            this.creadorEnCampana?.terminar();
            return;
        }
        this.quitarNuevoPersonaje();
        void this.abrirDetallesPersonaje(id);
    }

    @Output() CerrarListadoTab: EventEmitter<void> = new EventEmitter();
    abrirListadoTab(tipo: string, operacion: string, texto?: string): void {
        const tipoNormalizado = `${tipo ?? ''}`.trim();
        const operacionNormalizada = `${operacion ?? ''}`.trim();
        if (tipoNormalizado.length < 1 || operacionNormalizada.length < 1)
            return;

        const key = this.getListadoTabKey(tipoNormalizado, operacionNormalizada);
        const abierto = this.getListadoTabByKey(key);
        if (abierto) {
            if (texto !== undefined)
                abierto.texto = texto;
            this.selectTabByKey(abierto.key);
            return;
        }

        const tab: ListadoTabAbierto = {
            key,
            tipo: tipoNormalizado,
            operacion: operacionNormalizada,
            ...(texto !== undefined ? { texto } : {}),
        };
        this.listadoTabsAbiertos.push(tab);
        this.registerOpenContext(key, this.getSafeOpenerKey());
        this.focusOpenedTab(key);
    }

    async quitarListado(value?: string | ListadoTabAbierto): Promise<boolean> {
        const key = typeof value === 'string'
            ? value
            : value?.key ?? (this.activeTabKey.startsWith('listado:') ? this.activeTabKey : '');
        const tab = this.getListadoTabByKey(key);
        if (!tab)
            return false;
        if (!(await this.puedeCerrarListado(tab)))
            return false;
        return this.closeTabWithNavigation(tab.key, () => {
            const indexTab = this.listadoTabsAbiertos.indexOf(tab);
            if (indexTab < 0)
                return false;
            this.listadoTabsAbiertos.splice(indexTab, 1);
            this.CerrarListadoTab.emit();
            return true;
        });
    }

    private getDefaultBaseTabKey(): string {
        return this.soloCreador ? this.TAB_NUEVO : this.TAB_PERSONAJES;
    }

    private async puedeCerrarListado(tab: ListadoTabAbierto): Promise<boolean> {
        if (tab.tipo !== 'razas' || tab.operacion !== 'insertar')
            return true;
        // La de «Nueva raza»: las de «Modificar» preguntan desde su pestaña (`quitarEdicion`).
        const formulario = this.formulariosDeCatalogo?.find((item) => item.tipo === 'raza' && item.modo !== 'editar');
        if (!formulario)
            return true;
        return formulario.confirmarSalidaConRacialesPendientes();
    }

    /** Un nombre vacío no abre nada. Los nombres de relleno («No aplica», «Nada») ya llegan a `null` de la API. */
    private esNombreNoAplicable(value: string): boolean {
        return normalizarTexto(value).replace(/[.]/g, '').length < 1;
    }

    private nombreRacialBase(value: string): string {
        const sinParentesis = `${value ?? ''}`.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
        return normalizarTexto(sinParentesis);
    }

    private buscarVentajaPorNombre(coleccion: VentajaDetalle[], nombre: string): VentajaDetalle | null {
        const objetivo = normalizarTexto(nombre);
        const candidatas = coleccion
            .filter(v => normalizarTexto(v?.Nombre ?? '') === objetivo)
            .sort((a, b) => Number(a.Id) - Number(b.Id));
        return candidatas[0] ?? null;
    }

    private buscarVentajaDesdeReferencia(
        nombre: string,
        origen: string,
        ventajas: VentajaDetalle[],
        desventajas: VentajaDetalle[]
    ): VentajaDetalle | null {
        const origenNormalizado = normalizarTexto(origen);

        if (origenNormalizado === 'desventaja')
            return this.buscarVentajaPorNombre(desventajas, nombre) ?? this.buscarVentajaPorNombre(ventajas, nombre);

        if (origenNormalizado === 'ventaja')
            return this.buscarVentajaPorNombre(ventajas, nombre) ?? this.buscarVentajaPorNombre(desventajas, nombre);

        return this.buscarVentajaPorNombre(ventajas, nombre) ?? this.buscarVentajaPorNombre(desventajas, nombre);
    }

    private buscarRacialPorNombre(raciales: RacialDetalle[], nombreRacial: string): RacialDetalle | undefined {
        const objetivo = normalizarTexto(nombreRacial);
        const objetivoBase = this.nombreRacialBase(nombreRacial);

        const exacta = raciales.find(r => normalizarTexto(r.Nombre) === objetivo);
        if (exacta)
            return exacta;

        const porBase = raciales.find(r => this.nombreRacialBase(r.Nombre) === objetivoBase);
        if (porBase)
            return porBase;

        return raciales.find((r) => {
            const actual = normalizarTexto(r.Nombre);
            const actualBase = this.nombreRacialBase(r.Nombre);
            return actual.includes(objetivo)
                || objetivo.includes(actual)
                || actualBase.includes(objetivoBase)
                || objetivoBase.includes(actualBase);
        });
    }

    /** Lo que se abre desde fuera de las pestañas (la búsqueda global, los manuales): como si viniera de su listado. */
    abrirDesdeNavegacion(apertura: AperturaRol): void {
        if (apertura.clase === 'detalle')
            this.recibirObjetoListado({ item: apertura.item, tipo: apertura.lista }, 'detalles');
        else if (apertura.clase === 'personaje')
            void this.abrirDetallesPersonaje(apertura.id);
        else if (apertura.clase === 'manual')
            this.abrirDetallesManual(apertura.manual);
        else if (apertura.clase === 'referencia-manual')
            this.abrirDesdeManual(apertura.referencia);
        else if (apertura.clase === 'dados')
            this.abrirDados();
        else if (apertura.clase === 'novedades')
            this.abrirNovedades();
        else if (apertura.clase === 'personajes')
            this.selectTabByKey(this.TAB_PERSONAJES);
        else if (apertura.clase === 'poblacion')
            void this.abrirPoblacion(apertura);
        else if (apertura.clase === 'insercion')
            this.abrirListadoTab(apertura.lista, 'insertar');
        else
            this.abrirListadoTab(apertura.lista, 'detalles', apertura.texto);
    }

    private abrirDesdeManual(payload: ManualReferenciaNavegacion): void {
        if (payload.tipo === 'dote') {
            this.abrirDetallesDotePorId(payload.id);
            return;
        }
        if (payload.tipo === 'conjuro') {
            this.abrirDetallesConjuroPorId(payload.id);
            return;
        }
        if (payload.tipo === 'raza') {
            this.abrirDetallesRazaPorId(payload.id);
            return;
        }
        if (payload.tipo === 'clase') {
            this.abrirDetallesClasePorId(payload.id);
            return;
        }
        if (payload.tipo === 'tipo') {
            this.abrirDetallesTipoCriaturaPorId(payload.id);
            return;
        }
        if (payload.tipo === 'plantilla') {
            if (Number(payload.id) > 0)
                this.abrirDetallesPlantillaPorId(payload.id);
            else
                this.abrirDetallesPlantillaPorNombre(payload.nombre);
            return;
        }
        if (payload.tipo === 'subtipo') {
            if (Number(payload.id) > 0)
                this.abrirDetallesSubtipoPorId(payload.id);
            else
                this.abrirDetallesSubtipoPorNombre(payload.nombre);
            return;
        }
        if (payload.tipo === 'monstruo') {
            this.abrirDetallesMonstruoPorId(payload.id);
        }
    }

    private buildPrivateProfileOpenRequest(
        request?: UserPrivateProfileOpenRequest | UserPrivateProfileSectionId | null
    ): UserPrivateProfileOpenRequest {
        if (typeof request === 'string') {
            return {
                section: request,
                requestId: Date.now(),
                campaignId: null,
            };
        }

        if (request?.section) {
            return {
                section: request.section,
                requestId: Number(request.requestId) > 0 ? Number(request.requestId) : Date.now(),
                campaignId: Number(request.campaignId) > 0 ? Number(request.campaignId) : null,
            };
        }

        return {
            section: 'resumen',
            requestId: Date.now(),
            campaignId: null,
        };
    }
}
