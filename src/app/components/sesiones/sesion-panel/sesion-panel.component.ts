import { razaBaseDelCuerpo, razaDelCuerpo } from 'src/app/services/utils/cuerpo';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { Component, ComponentRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, ViewContainerRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { catchError, firstValueFrom, of, take } from 'rxjs';
import Swal from 'sweetalert2';
import { NuevoTesoroComponent } from 'src/app/components/botin/nuevo-tesoro/nuevo-tesoro.component';
import { ResultadoApunte, TiendaDeSesion } from 'src/app/components/comercio/tienda-de-sesion';
import { TiendaSesionComponent } from 'src/app/components/sesiones/tienda-sesion/tienda-sesion.component';
import { MarcaManualPipe } from 'src/app/components/shared/listado-nombre/marca-manual.pipe';
import { Clase } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { Dote } from 'src/app/interfaces/dote';
import { Manual } from 'src/app/interfaces/manual';
import { CompaneroMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { Personaje, TipoMagiaEpica } from 'src/app/interfaces/personaje';
import { ConsumoDePieza, PersonajeCompraRequestDto, PersonajeEquipoPiezaDto } from 'src/app/interfaces/personajes-api';
import {
    EventoSesionDto,
    ExperienciaPersonaje,
    MAXIMO_CONCEPTO_EVENTO,
    MAXIMO_NOTAS_SESION,
    MAXIMO_TEXTO_NOTA,
    MAXIMO_TITULO_SESION,
    MascotaPerdida,
    OrigenObjetoObtenido,
    RespuestaSesion,
    SesionEvento,
    SesionPersonaje,
    TIPOS_DE_MASCOTA,
    TipoDeMascota,
    TipoEventoSesion,
} from 'src/app/interfaces/sesiones';
import {
    fuentesDeLaMascota, mascotaDeLaFicha, nombrePropioDeLaMascota, puedeObtenerLaMascota, TEXTOS_MASCOTA, TextosMascotaEnLaSesion, textosDeLaMascota,
} from 'src/app/services/utils/mascota-sesion';
import { Truco } from 'src/app/interfaces/truco';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { DoteService } from 'src/app/services/dote.service';
import { ManualService } from 'src/app/services/manual.service';
import { SesionesService, esSesionDesactualizada } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { TrucoService } from 'src/app/services/truco.service';
import {
    TRUCOS_POR_INTELIGENCIA, TrucoConMotivo, contextoDelTrucoEnsenado, motivoTrucoEnsenado, porMotivoYNombre, textoDeLoQueSustituye,
    trucosQueSeEnsenan,
} from 'src/app/services/utils/companero-trucos';
import { nombreDelCompanero } from 'src/app/services/utils/companero-dotes';
import { leFaltaAlgoAlCompanero } from 'src/app/services/utils/completar-companero';
import { recordarFoco } from 'src/app/services/utils/dialogo';
import { esDoteSuspendida } from 'src/app/services/utils/dote-mapper';
import { nombreConConjuro, textoConSigno, textoPrecio } from 'src/app/services/utils/equipo-texto';
import { textoDelDesarrollo, tiposParaDesarrollar } from 'src/app/services/utils/conjuro-epico';
import { conjuroVetado, LanzadorDeConjuros, lanzadorDeConjuros } from 'src/app/services/utils/conjuros-vetados';
import { buildIdentidadPrerrequisitos } from 'src/app/services/utils/identidad-prerrequisitos';
import { nivelLanzadorMinimo, precioCopiaLibro } from 'src/app/services/utils/libro-conjuros';
import { ManualesDeLaCampana, manualesDelPersonaje } from 'src/app/services/utils/manuales-campana';
import { esEpico } from 'src/app/services/utils/niveles-epicos';
import { normalizarTexto, redondearCentesimas, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { modoHomebrewDeCampana } from 'src/app/services/utils/politica-campana';
import { ETIQUETA_EVENTO, barraExperiencia, cambiosSesion, eventosPrincipales, formatoPx, pxConPenalizacion } from 'src/app/services/utils/sesiones-texto';
import { nivelDeDragonPendiente, textoDelNivelDeDragon } from 'src/app/services/utils/razas-por-edades';
import {
    POLITICA_TIENDA_LIBRE,
    PoliticaTienda,
    ReglaDineroInicial,
    indicePiezaDelCampo,
    politicaTienda,
} from 'src/app/services/utils/tienda-equipo';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/** Los tipos de lo que se apunta (lienzo de sesiones, pantalla 2), cada uno con su formulario corto; `comprar` abre las tiendas y `tesoro`, el tesoro nuevo. */
export type TipoApunte = 'experiencia' | 'dinero' | 'objeto' | 'tesoro' | 'comprar' | 'usar' | 'libro' | 'epico' | 'alineamiento' | 'cumpleanos' | 'truco'
    | 'mascota' | 'nota';

/** Lo que apunta el máster en «Alineamiento y expiación»: el cambio en juego, la caída por conducta o la expiación. */
export type ModoAlineamiento = 'cambio' | 'caida' | 'expiacion';

/** Una opción de un catálogo pequeño (los alineamientos básicos, las deidades, las clases del personaje). */
interface OpcionPanel {
    Id: number;
    Nombre: string;
}

interface BotonApunte {
    id: TipoApunte;
    nombre: string;
}

/** Un libro de conjuros del personaje: una de sus clases con `Conjuros.Libro` (un dato de la clase, no su nombre). */
interface LibroPanel {
    clase: Clase;
    nivel: number;
}

/** Un conjuro que se puede copiar a ese libro, con su nivel en la clase y su precio estimado (la API pone el de verdad). */
interface ConjuroLibroPanel {
    conjuro: Conjuro;
    nivel: number;
    precio: number;
}

/** Un truco que se le puede enseñar al compañero, con por qué no (`null` si se puede) y lo que sustituye. */
export interface TrucoEnsenablePanel extends TrucoConMotivo {
    sustituye: string | null;
}

const MAXIMO_CONJUROS_LISTA = 30;
/** El tipo de dote de las dotes elevadas (`tipos_dotes`), por su nombre normalizado: un dato, como en la API. */
const TIPO_DOTE_ELEVADA = 'elevada';
/**
 * Lo que dice el formulario del cumpleaños: su edad de ahora y, si ya sabe cuándo, la del paso siguiente de su edad
 * (`categoriaEdad.nivelDeDragon`; *Draconomicón*, págs. 142-144).
 */
export function notaDelCumpleanos(pj: Pick<Personaje, 'Edad' | 'CategoriaEdad'> | null | undefined): string {
    const ahora = `Tiene ${toInt(pj?.Edad)} años.`;
    const siguiente = pj?.CategoriaEdad?.nivelDeDragon ?? null;
    if (!siguiente)
        return `${ahora} No le quedan más niveles de dragón: su edad sigue contando, pero sus niveles son de clase.`;
    if (siguiente.pendiente)
        return `${ahora} Ya le toca un nivel de dragón (${textoDelNivelDeDragon(siguiente)}): cumplir más años puede sumarle otros.`;
    return `${ahora} A los ${toInt(siguiente.edad)} su siguiente nivel será de dragón (${textoDelNivelDeDragon(siguiente)}).`;
}

/** Los eventos que cambian la ficha: al apuntarlos o deshacerlos, se vuelven a leer ella, su historial y sus cambios pendientes. */
const CAMBIAN_LA_FICHA: ReadonlySet<TipoEventoSesion> = new Set<TipoEventoSesion>(['subida_nivel', 'modificacion', 'correccion_master', 'plantilla_adquirida',
    'plantilla_perdida', 'raza_mutada_adquirida', 'conversion_muerto_viviente', 'nivel_perdido', 'niveles_intercambiados', 'vuelta_a_la_vida', 'nivel_restablecido', 'cuerpo_nuevo',
    'cambio_alineamiento', 'caida', 'expiacion', 'truco_ensenado', 'conjuro_epico_desarrollado', 'mascota_perdida',
    'mascota_obtenida', 'mascota_revivida', 'mascota_plazo_cumplido', 'objeto_consumido', 'bonificador_inherente', 'cumpleanos', 'nivel_dragon', 'dgs_raciales_anadidos', 'estado', 'descanso']);
/** Uno que esta web no conoce también puede cambiarla. */
const cambiaLaFicha = (tipo: TipoEventoSesion): boolean => CAMBIAN_LA_FICHA.has(tipo) || !(tipo in ETIQUETA_EVENTO);
const AVISO_DESACTUALIZADA = 'Otra persona ha apuntado algo en esta sesión mientras la tenías abierta. Ya está al día: '
    + 'revisa lo que ha cambiado y, si hace falta, vuelve a apuntarlo.';

/**
 * El panel de la sesión abierta (lienzo de sesiones, pantallas 2 y 5): título, fecha y notas (las notas, solo si las
 * ve), los tipos de lo que se apunta con su formulario corto, las tiendas (`TiendaDeSesion`) y el botín, la lista de lo que ha pasado con «Deshacer» en el último, «Cerrar la sesión» y el aviso de la
 * subida. Cada escritura manda la `version` de la última respuesta; con `409 sesion_desactualizada` vuelve a cargar y lo
 * dice. Sin `puedeApuntar`, solo se lee. Los textos de los eventos son los de la API, tal cual.
 */
@Component({
    selector: 'app-sesion-panel',
    templateUrl: './sesion-panel.component.html',
    styleUrls: ['./sesion-panel.component.sass'],
    imports: [FormsModule, MarcaManualPipe, MatButtonModule, MatIconModule],
})
export class SesionPanelComponent implements OnChanges, OnDestroy {
    /** La ficha de ahora (su equipo para usarlo, su dinero, sus clases y su penalización de PX). */
    @Input() pj!: Personaje;
    @Input() clases: Clase[] = [];
    @Input() sesion!: SesionPersonaje;
    @Input() puedeApuntar = false;
    @Input() veNotas = false;
    @Input() experiencia: ExperienciaPersonaje | null = null;
    /**
     * Si apunta los cambios de alineamiento, las caídas y las expiaciones: el máster de su campaña o, sin campaña, el dueño
     * (Guía del DM, pág. 134; la API responde `403 solo_el_master` a los demás).
     */
    @Input() controlaAlineamiento = false;
    /** Tras cada escritura (o al volver a cargar): la sesión al día y los PX. */
    @Input() alCambiar: (respuesta: RespuestaSesion) => void = () => undefined;
    /** «Volver al historial» y al cerrar la sesión. */
    @Input() alSalir: () => void = () => undefined;

    @ViewChild('tiendaHost', { read: ViewContainerRef }) tiendaHost?: ViewContainerRef;

    readonly maximoTitulo = MAXIMO_TITULO_SESION;
    readonly maximoNotas = MAXIMO_NOTAS_SESION;
    readonly maximoConcepto = MAXIMO_CONCEPTO_EVENTO;
    readonly maximoNota = MAXIMO_TEXTO_NOTA;
    readonly etiquetaEvento = ETIQUETA_EVENTO;
    readonly textoPrecio = textoPrecio;
    readonly textoDelDesarrollo = textoDelDesarrollo;
    readonly nombreConConjuro = nombreConConjuro;

    actual!: SesionPersonaje;
    exp: ExperienciaPersonaje | null = null;
    guardando = false;
    error = '';
    aviso = '';

    // La cabecera
    titulo = '';
    fecha = '';
    notas = '';

    // Lo que se apunta
    tipo: TipoApunte | null = null;
    pxModo: 'gana' | 'gasta' = 'gana';
    px: number | null = null;
    pxConcepto = '';
    poModo: 'gana' | 'gasta' = 'gana';
    po: number | null = null;
    poConcepto = '';
    origenObjeto: OrigenObjetoObtenido = 'botin';
    usarModo: 'usa' | 'pierde' = 'usa';
    /** Si cumple lo que pide un tomo para darle su bonificador («si es hechicero»). */
    cumpleCondicion = false;
    idPieza: number | null = null;
    cantidad = 1;
    perdidaConcepto = '';
    idLibro: number | null = null;
    busquedaConjuro = '';
    conjuroElegido: ConjuroLibroPanel | null = null;
    /** El conjuro épico que desarrolla, con qué magia (si puede con las dos) y si no lo paga. */
    epicoElegido: Conjuro | null = null;
    epicoTipo: TipoMagiaEpica | null = null;
    epicoSinCoste = false;
    notaTexto = '';
    alineamientoModo: ModoAlineamiento = 'cambio';
    /** El básico nuevo (o el de la redención de la expiación); `null`, no cambia. */
    idBasico: number | null = null;
    /** La deidad nueva (0, sin deidad); `null`, no cambia. */
    idDeidad: number | null = null;
    alineamientoConcepto = '';
    motivoCaida = '';
    clasesAlineamiento = new Set<number>();
    voluntaria = false;
    /** En la caída y la expiación: sus dotes elevadas (`dotesElevadas`; contrato, «Las dotes elevadas y la mascota»). */
    dotesElevadas = false;
    lanzador = '';
    basicos: OpcionPanel[] = [];
    deidades: OpcionPanel[] = [];
    cargandoAlineamiento = false;
    /** El cumpleaños de una raza por edades: su edad nueva y su concepto. */
    edadNueva: number | null = null;
    edadConcepto = '';
    /** El truco que se le enseña al compañero, y su concepto. */
    trucoElegido: Truco | null = null;
    trucoConcepto = '';
    cargandoTrucos = false;
    /** Las mascotas que siguen perdidas (`mascotasPerdidas` de la sesión), al abrir «Su mascota»; la que se revive. */
    mascotasPerdidas: MascotaPerdida[] | null = null;
    cargandoMascotas = false;
    mascotaRevivir: TipoDeMascota | null = null;
    /** La mascota cuya espera ya pasó sin otra todavía (`mascota_plazo_cumplido`), y si al revivir ya pasó el plazo. */
    mascotaPlazo: TipoDeMascota | null = null;
    mascotaPlazoCumplido = false;
    mascotaConcepto = '';
    private textosMemo: { pj: Personaje; clases: Clase[]; textos: Record<TipoDeMascota, TextosMascotaEnLaSesion>; } | null = null;

    /** Los textos de cada mascota; la montura, con el nombre de la aptitud que la da (E3 de la revisión de la 8k: el siervo infernal). */
    get textosMascota(): Record<TipoDeMascota, TextosMascotaEnLaSesion> {
        if (this.textosMemo?.pj !== this.pj || this.textosMemo?.clases !== this.clases)
            this.textosMemo = { pj: this.pj, clases: this.clases, textos: {
                ...TEXTOS_MASCOTA, montura: textosDeLaMascota('montura', fuentesDeLaMascota(this.pj, this.clases, 'montura')),
            } };
        return this.textosMemo.textos;
    }
    /** De qué manuales puede salir lo que consigue; `null`, de cualquiera. Los del máster, para marcarlos. */
    manuales: ManualesDeLaCampana | null = null;
    private manualesListos: Promise<void> = Promise.resolve();
    private trucosCatalogo: Truco[] | null = null;
    private dotesCatalogo: Dote[] | null = null;

    cargandoTienda = false;
    cargandoConjuros = false;
    private conjurosCatalogo: Conjuro[] | null = null;
    private tienda: ComponentRef<TiendaSesionComponent> | null = null;
    private tiendas: TiendaDeSesion | null = null;
    private tesoro: ComponentRef<NuevoTesoroComponent> | null = null;
    /** El `field` del último error de la API («piezas[2]»), para señalar la pieza en la tienda. */
    private ultimoCampo: string | null = null;

    constructor(
        private sesionesSvc: SesionesService,
        private puertaSubida: SubidaNivelPuertaService,
        private comercioSvc: ComercioService,
        private catalogoTiendaSvc: CatalogoTiendaService,
        private alineamientoSvc: AlineamientoService,
        private deidadSvc: DeidadService,
        private trucoSvc: TrucoService,
        private doteSvc: DoteService,
        private manualSvc: ManualService,
    ) { }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['sesion'] && this.sesion)
            this.ponerSesion(this.sesion);
        if (changes['experiencia'])
            this.exp = this.experiencia;
        if (changes['pj'] || changes['controlaAlineamiento'])
            this.manualesListos = this.leerManuales();
        // La ficha vuelta a leer tras apuntar: su equipo, en las tiendas.
        if (changes['pj'])
            this.tiendas?.refrescar();
    }

    ngOnDestroy(): void {
        this.cerrarTienda();
    }

    private async leerManuales(): Promise<void> {
        const poner = (catalogo: Manual[]) => {
            this.manuales = manualesDelPersonaje(this.pj?.PoliticaCompra, catalogo, this.esMaster);
        };
        poner([]);
        // Los conjuros dicen el suyo por su nombre: sin el catálogo no se sabe cuál es.
        if (this.manuales)
            poner(await this.manualSvc.manualesDeAhora());
    }

    // Lo que se ve

    get idPersonaje(): number {
        return toNumber(this.pj?.Id);
    }

    /** La de su campaña; `null` si juega sin ella. */
    private get idCampana(): number | null {
        const id = toInt(this.pj?.IdCampana);
        return id > 0 ? id : null;
    }

    private get esMaster(): boolean {
        return this.controlaAlineamiento && this.idCampana !== null;
    }

    get abierta(): boolean {
        return this.actual?.estado === 'abierta';
    }

    /** Si se puede escribir: quien apunta y en la sesión abierta. */
    get editable(): boolean {
        return this.puedeApuntar && this.abierta;
    }

    get cambios(): string {
        return this.actual ? cambiosSesion(this.actual.resumen) : '';
    }

    get saldo(): number {
        return toNumber(this.actual?.resumen?.poFin ?? this.pj?.Dinero?.po);
    }

    /** Si enseña también lo de cada escena (`eventosPrincipales`). */
    verTodo = false;

    get eventos(): SesionEvento[] {
        if (!this.actual)
            return [];
        return this.verTodo ? this.actual.eventos : eventosPrincipales(this.actual);
    }

    /** Cuántos no se enseñan hasta pedirlo. */
    get eventosDeMas(): number {
        return this.actual ? this.actual.eventos.length - eventosPrincipales(this.actual).length : 0;
    }

    get botones(): BotonApunte[] {
        return [
            { id: 'experiencia', nombre: 'Experiencia' },
            { id: 'dinero', nombre: 'Dinero' },
            { id: 'objeto', nombre: 'Objeto obtenido' },
            // Lo que encuentra él solo; lo del grupo lo deja el máster en la campaña.
            ...(this.controlaAlineamiento && this.idCampana ? [{ id: 'tesoro' as const, nombre: 'Tesoro' }] : []),
            { id: 'comprar', nombre: 'Comprar, vender o encargar' },
            { id: 'usar', nombre: 'Usar o perder' },
            ...(this.libros.length > 0 && this.politica.copiarConjuros ? [{ id: 'libro' as const, nombre: 'Conjuro al libro' }] : []),
            ...(this.tiposEpicos.length > 0 ? [{ id: 'epico' as const, nombre: 'Conjuro épico' }] : []),
            ...(this.controlaAlineamiento ? [{ id: 'alineamiento' as const, nombre: 'Alineamiento y expiación' }] : []),
            // El cumpleaños de una raza por edades (un dragón): lo apunta quien lleva el tiempo de la partida, como el alineamiento.
            ...(this.controlaAlineamiento && this.pj?.CategoriaEdad ? [{ id: 'cumpleanos' as const, nombre: 'Cumpleaños' }] : []),
            ...(this.companero ? [{ id: 'truco' as const, nombre: 'Enseñar un truco' }] : []),
            ...(this.hayAlgoDeLaMascota ? [{ id: 'mascota' as const, nombre: 'Su mascota' }] : []),
            { id: 'nota', nombre: 'Nota' },
        ];
    }

    /**
     * «Con 6.100 PX puede subir a nivel 4.» y su botón, si le llegan los PX y puede apuntar; con un nivel de dragón pendiente,
     * «Ha cumplido 6 años: su nivel 16 es de dragón (muy joven, 11 DG, ajuste +5).» (contrato: «El avance de edad»).
     */
    get subida(): { texto: string; boton: string; } | null {
        if (!this.exp?.puedeSubir || !this.puedeApuntar)
            return null;
        const dragon = nivelDeDragonPendiente(this.pj);
        const barra = barraExperiencia(this.exp, dragon !== null);
        return {
            texto: dragon
                ? `Ha cumplido ${toInt(this.pj?.Edad)} años: su nivel ${barra.siguienteNivel} es de dragón (${textoDelNivelDeDragon(dragon)}).`
                : `Con ${formatoPx(this.exp.px)} PX puede subir a nivel ${barra.siguienteNivel}.`,
            boton: barra.varios ? `${barra.boton} ${barra.varios}` : barra.boton,
        };
    }

    /** El % que pierde de lo que gana por multiclase ahora (Manual del jugador, cap. 3), el mismo cálculo que la API. */
    get penalizacion(): number {
        return toInt(this.pj?.Penalizacion_experiencia?.porcentaje);
    }

    /** Los que le quedan sin bajar de su nivel. */
    private get pxQuePuedeGastar(): number {
        return Math.max(0, toInt(this.exp?.px) - toInt(this.exp?.pxNivelActual));
    }

    /** Lo que se dice bajo la edad del cumpleaños. */
    get notaCumpleanos(): string {
        return notaDelCumpleanos(this.pj);
    }

    /** Lo que se dice bajo los PX antes de apuntarlos. */
    get notaExperiencia(): string {
        const px = toInt(this.px);
        if (this.pxModo === 'gasta') {
            return `No puede bajar de los PX de su nivel: puede gastar hasta ${formatoPx(this.pxQuePuedeGastar)} PX.`;
        }
        if (px < 1)
            return '';
        return this.penalizacion > 0
            ? `Con −${this.penalizacion} % por multiclase: ${formatoPx(pxConPenalizacion(px, this.penalizacion))} PX.`
            : `Sin penalización por multiclase: suma ${formatoPx(px)} PX.`;
    }

    /**
     * Lo que deja comprar su campaña (`PoliticaCompra` de la ficha; sin campaña, todo), leído como en la tienda de la
     * creación: objetos mágicos, a medida, el precio por pieza, copiar conjuros al libro y los manuales.
     */
    get politica(): PoliticaTienda {
        return { ...politicaTienda(this.pj?.PoliticaCompra), manuales: this.manuales };
    }

    /** En una campaña que no admite homebrew, solo lo oficial: en la compra, en el botín y en los conjuros para el libro. */
    get soloOficial(): boolean {
        return modoHomebrewDeCampana(this.pj?.PoliticaCompra) === 'forbidden';
    }

    /** Lo que tiene para usar o perder: las piezas de su equipo que nadie está mejorando (para usar, las que se consumen). */
    get piezas(): PersonajeEquipoPiezaDto[] {
        return (this.pj?.Equipo ?? []).filter((pieza) => toInt(pieza?.id) > 0 && !pieza.encargo && (this.usarModo !== 'usa' || !!pieza.consumo));
    }

    elegirUsarModo(modo: 'usa' | 'pierde'): void {
        this.usarModo = modo;
        this.cantidad = 1;
        if (!this.piezaElegida)
            this.idPieza = null;
    }

    /** Cómo se consume la pieza elegida; `null` si no se usa. */
    get consumo(): ConsumoDePieza | null {
        return this.usarModo === 'usa' ? this.piezaElegida?.consumo ?? null : null;
    }

    /** Lo más que puede apuntar de la pieza elegida: sus unidades o, al usarla, sus cargas; un tomo, de uno en uno. */
    get cantidadMaxima(): number {
        if (this.consumo?.como === 'efecto')
            return 1;
        return this.consumo?.como === 'cargas' ? toInt(this.consumo.cargas) : Math.max(1, toInt(this.piezaElegida?.cantidad, 1));
    }

    get notaDeLaPieza(): string {
        if (this.usarModo === 'pierde')
            return 'La pieza (o esas unidades) sale de su equipo.';
        switch (this.consumo?.como) {
            case 'efecto': return 'Sube su característica para siempre y sale de su equipo.';
            case 'cargas': return `Le quedan ${this.cantidadMaxima} cargas.`;
            default: return 'Sale de su equipo.';
        }
    }

    get piezaElegida(): PersonajeEquipoPiezaDto | null {
        return this.piezas.find((pieza) => pieza.id === toInt(this.idPieza)) ?? null;
    }

    /** Sus clases con libro de conjuros (`Conjuros.Libro`), del catálogo. */
    get libros(): LibroPanel[] {
        return (this.pj?.desgloseClases ?? [])
            .map((entrada) => ({ clase: this.claseDelCatalogo(entrada), nivel: toInt(entrada?.Nivel) }))
            .filter((libro): libro is LibroPanel => !!libro.clase?.Conjuros?.Libro)
            .filter((libro, indice, todos) => todos.findIndex((otro) => otro.clase.Id === libro.clase.Id) === indice);
    }

    get libroElegido(): LibroPanel | null {
        return this.libros.find((libro) => libro.clase.Id === toInt(this.idLibro)) ?? null;
    }

    /**
     * Los conjuros de la lista de esa clase que encajan con la búsqueda; la API comprueba si los puede copiar. Sin los que
     * no puede elegir por quién es (una lista común que veta una actitud de su alineamiento o un componente que pide una
     * raza, un tipo o un subtipo; `utils/conjuros-vetados.ts`), como la creación y la API (tanda 10 de las reglas épicas).
     */
    get conjurosDelLibro(): ConjuroLibroPanel[] {
        const libro = this.libroElegido;
        const busqueda = normalizarTexto(this.busquedaConjuro, true);
        if (!libro || !this.conjurosCatalogo || busqueda.length < 2)
            return [];
        const lanzador = this.lanzadorDeLaFicha();
        return this.conjurosCatalogo
            .map((conjuro) => ({ conjuro, nivel: (conjuro.Nivel_clase ?? []).find((n) => toInt(n?.Id_clase) === libro.clase.Id)?.Nivel }))
            .filter((item): item is { conjuro: Conjuro; nivel: number; } => item.nivel !== undefined && item.nivel !== null)
            .filter((item) => this.seOfrece(item.conjuro, busqueda) && !conjuroVetado(item.conjuro, lanzador))
            .sort((a, b) => a.nivel - b.nivel || `${a.conjuro.Nombre}`.localeCompare(`${b.conjuro.Nombre}`, 'es'))
            .slice(0, MAXIMO_CONJUROS_LISTA)
            .map((item) => ({
                ...item,
                precio: precioCopiaLibro(item.nivel, nivelLanzadorMinimo(libro.clase, item.nivel) ?? 1, item.conjuro.Coste_material, item.conjuro.Coste_px).total,
            }));
    }

    /** Si su campaña admite el conjuro (lo homebrew y sus manuales) y encaja con la búsqueda, ya normalizada. */
    private seOfrece(conjuro: Conjuro, busqueda: string): boolean {
        return (!this.soloOficial || conjuro.Oficial) && this.manuales?.ofrece(conjuro) !== false
            && normalizarTexto(conjuro.Nombre ?? '', true).includes(busqueda);
    }

    /** Con qué magia puede desarrollar conjuros épicos; ninguna, sin la dote o sin los rangos que pide. */
    get tiposEpicos(): TipoMagiaEpica[] {
        return tiposParaDesarrollar(this.pj?.ConjurosEpicos);
    }

    /** Los conjuros épicos que le quedan por desarrollar con la magia elegida y encajan con la búsqueda. */
    get conjurosEpicos(): Conjuro[] {
        const busqueda = normalizarTexto(this.busquedaConjuro, true);
        const suyos = new Set((this.pj?.ConjurosEpicos?.conjuros ?? []).map((conjuro) => conjuro.id));
        return (this.conjurosCatalogo ?? [])
            .filter((conjuro) => !!conjuro.Epico && !suyos.has(conjuro.Id) && (this.epicoTipo === 'divino' || !conjuro.Epico.Solo_divino))
            .filter((conjuro) => this.seOfrece(conjuro, busqueda))
            .sort((a, b) => `${a.Nombre}`.localeCompare(`${b.Nombre}`, 'es'));
    }

    /** Otra magia: el elegido se queda si también vale con ella. */
    elegirTipoEpico(tipo: TipoMagiaEpica): void {
        this.epicoTipo = tipo;
        if (tipo === 'arcano' && this.epicoElegido?.Epico?.Solo_divino)
            this.epicoElegido = null;
    }

    private motivoNoDesarrollar(): string | null {
        const desarrollo = this.epicoElegido?.Epico?.Desarrollo;
        if (!desarrollo)
            return 'Elige el conjuro.';
        if (this.epicoSinCoste)
            return null;
        if (desarrollo.Po > this.saldo)
            return `No le llega el dinero: tiene ${textoPrecio(this.saldo)}.`;
        return desarrollo.Px > this.pxQuePuedeGastar
            ? `No le llegan los PX: puede gastar ${formatoPx(this.pxQuePuedeGastar)} sin bajar de su nivel.` : null;
    }

    /**
     * Quién copia el conjuro, de la ficha de ahora: las actitudes de su alineamiento y su identidad (su raza y su raza base,
     * su tipo con sus plantillas, sus subtipos y lo que cuenta como por sus rasgos), como `lanzadorDeConjurosActual` de la
     * creación.
     */
    private lanzadorDeLaFicha(): LanzadorDeConjuros {
        const pj = this.pj;
        return lanzadorDeConjuros(pj?.Alineamiento, buildIdentidadPrerrequisitos(razaDelCuerpo(pj) as any, razaBaseDelCuerpo(pj) as any,
            pj?.Subtipos ?? [], pj?.Raciales?.length ? pj.Raciales : null, { tipoActual: pj?.Tipo_criatura ?? null }));
    }

    /**
     * Las clases que pueden caer por su conducta (datos de la clase, como la API): las que solo se recuperan con una
     * expiación (`Ex.Requiere_expiacion`), las que no vuelven nunca (`Ex.Caida_sin_vuelta`: el caballero protector) y las
     * que pierden algo propio al caer (`Ex.Especiales_caida`), que no han caído ya.
     */
    get clasesQuePuedenCaer(): OpcionPanel[] {
        return this.clasesDelPersonaje((entrada, clase) => (clase?.Ex?.Requiere_expiacion === true
            || clase?.Ex?.Caida_sin_vuelta === true || (clase?.Ex?.Especiales_caida ?? []).length > 0)
            && entrada.Ex?.Necesita_expiacion !== true && entrada.Ex?.Sin_vuelta !== true);
    }

    /** Las clases caídas que una expiación puede devolver (`ex.necesitaExpiacion` de la ficha). */
    get clasesCaidas(): OpcionPanel[] {
        return this.clasesDelPersonaje((entrada) => entrada.Ex?.Necesita_expiacion === true);
    }

    /**
     * Si la caída o la expiación pueden llevar `dotesElevadas` (*Libro de obras elevadas*, págs. 20 y 39): la caída, si tiene
     * dotes elevadas (las de tipo «Elevada», por su dato) que no estén suspendidas; la expiación, si alguna lo está
     * (`Contexto.Suspendida` de la ficha; contrato: SESIONES_FRONT.md, «Los datos de las mascotas que da la API»).
     */
    get tieneDotesElevadas(): boolean {
        const elevadas = (this.pj?.DotesContextuales ?? []).filter((d) => (d?.Dote?.Tipos ?? [])
            .some((t: any) => normalizarTexto(`${t?.Nombre ?? ''}`, true) === TIPO_DOTE_ELEVADA));
        return this.alineamientoModo === 'expiacion' ? elevadas.some(esDoteSuspendida) : elevadas.some((d) => !esDoteSuspendida(d));
    }

    /** Las clases de la caída o de la expiación, según el modo. */
    get clasesDelModo(): OpcionPanel[] {
        return this.alineamientoModo === 'caida' ? this.clasesQuePuedenCaer : this.alineamientoModo === 'expiacion' ? this.clasesCaidas : [];
    }

    /** Su compañero animal (uno solo por personaje), si lo tiene. */
    get companero(): CompaneroMonstruoDetalle | null {
        return mascotaDeLaFicha(this.pj, 'companero') as CompaneroMonstruoDetalle | null;
    }

    // La mascota fuera del reciclaje (contrato: personajes.md, «La mascota fuera del reciclaje»)

    /** Las mascotas que tiene (activas o inactivas: las dos se pueden perder). */
    get mascotasQueTiene(): Array<{ mascota: TipoDeMascota; nombre: string; }> {
        return TIPOS_DE_MASCOTA.filter((mascota) => !!mascotaDeLaFicha(this.pj, mascota))
            .map((mascota) => ({ mascota, nombre: nombrePropioDeLaMascota(this.pj, mascota) }));
    }

    /** Las que puede obtener ahora: el hueco vacío y una clase que se la dé. */
    get mascotasQuePuedeObtener(): TipoDeMascota[] {
        return TIPOS_DE_MASCOTA.filter((m) => puedeObtenerLaMascota(this.pj, this.clases, m));
    }

    /** Las que murieron y se les puede devolver la vida (`revivible`). */
    get mascotasRevivibles(): MascotaPerdida[] {
        return (this.mascotasPerdidas ?? []).filter((m) => m.revivible);
    }

    /**
     * Las perdidas con una espera pendiente (la muerta o abandonada, sin otra ni el nivel que la acaba) o con su
     * penalización aún en marcha (MJ, pág. 55: el −1 dura el plazo aunque el nivel acabe la espera o ya tenga otra; desde la
     * API 1.56.0): se puede apuntar que ya pasó el plazo (`mascota_plazo_cumplido`).
     */
    get mascotasConEspera(): MascotaPerdida[] {
        return (this.mascotasPerdidas ?? []).filter((m) => (!!m.esperaReemplazo && m.causa !== 'liberacion') || !!m.penalizacion);
    }

    /** El plazo de la pérdida: el de su espera o, si ya acabó, el de su penalización en la ficha (`espera`). */
    plazoDe(m: MascotaPerdida): string | null {
        return m.esperaReemplazo || (this.pj?.Penalizaciones_mascota ?? []).find((p) => p.mascota === m.mascota)?.espera || null;
    }

    /** Lo que deja de tener al apuntar el plazo: el hueco para otra (si sigue la espera) y, si la tiene, la penalización. */
    textoDelPlazo(m: MascotaPerdida): string {
        const otra = this.textosMascota[m.mascota].femenino ? 'otra' : 'otro';
        const menosUno = m.penalizacion ? `el ${textoConSigno(m.penalizacion, '−')} a sus tiradas de ataque y de daño con armas` : '';
        if (!m.esperaReemplazo)
            return `Deja ${menosUno}`;
        return menosUno ? `Ya puede tener ${otra} y deja ${menosUno}` : `Ya puede tener ${otra}`;
    }

    /** La que se revive, si su espera la acaba también un nivel (la montura del paladín) y aún no lo ha ganado. */
    private get perdidaQueSeRevive(): MascotaPerdida | null {
        return (this.mascotasPerdidas ?? []).find((m) => m.mascota === this.mascotaRevivir) ?? null;
    }

    /** Volver a la vida no acaba esa espera: la API pide `plazoCumplido` mientras no gane el nivel (contrato, `mascota_revivida`). */
    get revivirPidePlazo(): boolean {
        const m = this.perdidaQueSeRevive;
        return !!m?.esperaReemplazo && (m.esperaHastaNivel?.length ?? 0) > 0;
    }

    get textoDelPlazoAlRevivir(): string {
        const m = this.perdidaQueSeRevive;
        const hasta = unirLista((m?.esperaHastaNivel ?? []).map((n) => `${n}`), 'o');
        return `Ya pasó el plazo (${m?.esperaReemplazo ?? ''}${hasta ? ` o su siguiente nivel de ${hasta}` : ''})`;
    }

    get hayAlgoDeLaMascota(): boolean {
        return this.mascotasQueTiene.length > 0 || this.mascotasQuePuedeObtener.length > 0 || this.mascotasRevivibles.length > 0
            || this.mascotasConEspera.length > 0 || this.tieneFuenteDeMascota;
    }

    /** Si alguna clase le da una mascota (para ofrecer «Su mascota» aunque aún no sepa si alguna murió). */
    private get tieneFuenteDeMascota(): boolean {
        return TIPOS_DE_MASCOTA.some((m) => fuentesDeLaMascota(this.pj, this.clases, m).length > 0);
    }

    pedirPerderMascota(mascota: TipoDeMascota): void {
        if (this.idPersonaje > 0)
            this.puertaSubida.solicitarMascota(this.idPersonaje, 'perder', mascota);
    }

    pedirObtenerMascota(mascota: TipoDeMascota): void {
        if (this.idPersonaje > 0)
            this.puertaSubida.solicitarMascota(this.idPersonaje, 'obtener', mascota);
    }

    elegirRevivir(mascota: TipoDeMascota): void {
        this.mascotaRevivir = this.mascotaRevivir === mascota ? null : mascota;
        this.mascotaPlazo = null;
        this.mascotaPlazoCumplido = false;
    }

    elegirPlazo(mascota: TipoDeMascota): void {
        this.mascotaPlazo = this.mascotaPlazo === mascota ? null : mascota;
        this.mascotaRevivir = null;
        this.mascotaPlazoCumplido = false;
    }

    /** Las mascotas perdidas de la sesión abierta (`GET …/sesiones/{numero}`), al abrir «Su mascota». */
    private async cargarMascotasPerdidas(): Promise<void> {
        if (this.cargandoMascotas || !this.actual)
            return;
        this.cargandoMascotas = true;
        try {
            const leida = await this.sesionesSvc.sesion(this.idPersonaje, this.actual.numero);
            this.mascotasPerdidas = leida.mascotasPerdidas ?? [];
        } catch (error: any) {
            this.mascotasPerdidas = [];
            this.error = this.mensaje(error);
        } finally {
            this.cargandoMascotas = false;
        }
    }

    get nombreCompanero(): string {
        return nombreDelCompanero(this.companero);
    }

    /**
     * Los trucos y los fines que se le pueden enseñar con Trato con animales (evento `truco_ensenado`): primero los que puede
     * aprender, después los demás con su motivo (`motivoTrucoEnsenado`, el mismo criterio que la API), y lo que sustituyen.
     */
    /** Las dotes del personaje (el amo del compañero), por su id: las de `Inteligencia_para_trucos`. */
    private get idsDotesDelAmo(): number[] {
        return (this.pj?.DotesContextuales ?? []).map((d) => toInt(d?.Dote?.Id)).filter((id) => id > 0);
    }

    get trucosEnsenables(): TrucoEnsenablePanel[] {
        if (!this.companero || !this.trucosCatalogo)
            return [];
        const catalogo = this.trucosCatalogo;
        const contexto = contextoDelTrucoEnsenado(this.companero, catalogo, this.dotesCatalogo ?? [], this.idsDotesDelAmo);
        return trucosQueSeEnsenan(this.manuales?.ofrecidos(catalogo) ?? catalogo, this.pj?.Oficial === false && !this.soloOficial)
            .map((truco) => ({ truco, motivo: motivoTrucoEnsenado(truco, contexto), sustituye: textoDeLoQueSustituye(truco, contexto) }))
            .sort(porMotivoYNombre);
    }

    /** Lo que sabe ya y cuántos puede aprender: «Sabe 3 de 6 (3 por punto de Inteligencia y lo de sus dotes).» */
    get notaTrucos(): string {
        if (!this.companero || !this.trucosCatalogo)
            return '';
        const contexto = contextoDelTrucoEnsenado(this.companero, this.trucosCatalogo, this.dotesCatalogo ?? [], this.idsDotesDelAmo);
        if (contexto.inteligencia === null || contexto.inteligencia >= 3)
            return '';
        return `Ha aprendido ${contexto.cuenta} de ${contexto.limite} (${TRUCOS_POR_INTELIGENCIA} por punto de Inteligencia, más lo que dan sus dotes). `
            + 'Rol no tira la prueba de Trato con animales ni cuenta las semanas: apúntalo cuando lo haya aprendido.';
    }

    /** Por qué no se puede apuntar aún lo del formulario abierto, o `null` si se puede. */
    get motivoNoApuntar(): string | null {
        switch (this.tipo) {
            case 'experiencia': {
                const px = Number(this.px);
                if (!Number.isInteger(px) || px < 1)
                    return 'Pon los PX (un número entero).';
                if (this.pxModo === 'gasta' && px > this.pxQuePuedeGastar)
                    return 'No puede gastar tantos PX sin bajar de su nivel.';
                return this.pxConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'dinero': {
                const po = Number(this.po);
                if (!Number.isFinite(po) || po <= 0 || redondearCentesimas(po) !== po)
                    return 'Pon la cantidad en po (con dos decimales como mucho).';
                if (this.poModo === 'gasta' && po > this.saldo)
                    return `No le llega: tiene ${textoPrecio(this.saldo)}.`;
                return this.poConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'usar': {
                const pieza = this.piezaElegida;
                if (!pieza)
                    return 'Elige la pieza.';
                const cantidad = Number(this.cantidad);
                if (this.cantidadMaxima < 1)
                    return 'No le quedan cargas.';
                if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > this.cantidadMaxima)
                    return `La cantidad va de 1 a ${this.cantidadMaxima}.`;
                return this.perdidaConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'libro':
                return this.libroElegido && this.conjuroElegido ? null : 'Elige el libro y el conjuro.';
            case 'epico':
                return this.motivoNoDesarrollar();
            case 'alineamiento':
                return this.motivoNoApuntarAlineamiento();
            case 'cumpleanos': {
                const edad = Number(this.edadNueva);
                if (!Number.isInteger(edad) || edad <= toInt(this.pj?.Edad))
                    return `Pon su edad nueva en años, más de ${toInt(this.pj?.Edad)}.`;
                return this.edadConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'truco': {
                if (this.cargandoTrucos)
                    return 'Cargando los trucos…';
                const elegido = this.trucosEnsenables.find((o) => o.truco.Id === this.trucoElegido?.Id);
                if (!elegido)
                    return 'Elige el truco.';
                if (elegido.motivo)
                    return elegido.motivo;
                return this.trucoConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'mascota': {
                if (this.cargandoMascotas)
                    return 'Cargando sus mascotas…';
                if (!this.mascotaRevivir && !this.mascotaPlazo)
                    return 'Elige a quién devolverle la vida, o lo que quieres hacer con su mascota.';
                if (this.mascotaRevivir && this.revivirPidePlazo && !this.mascotaPlazoCumplido)
                    return 'Confirma que ya pasó el plazo para devolverle la vida.';
                return this.mascotaConcepto.length > MAXIMO_CONCEPTO_EVENTO ? `El concepto puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
            }
            case 'nota': {
                const texto = this.notaTexto.trim();
                if (texto.length < 1)
                    return 'Escribe la nota.';
                return texto.length > MAXIMO_TEXTO_NOTA ? `La nota puede tener como mucho ${MAXIMO_TEXTO_NOTA} caracteres.` : null;
            }
            default:
                return null;
        }
    }

    // Acciones

    salir(): void {
        this.cerrarTienda();
        this.alSalir();
    }

    elegirTipo(tipo: TipoApunte): void {
        if (!this.editable || this.guardando)
            return;
        this.error = '';
        if (tipo === 'comprar') {
            this.tipo = null;
            void this.abrirLasTiendas();
            return;
        }
        if (tipo === 'tesoro') {
            this.tipo = null;
            this.abrirTesoro();
            return;
        }
        this.tipo = this.tipo === tipo ? null : tipo;
        this.busquedaConjuro = '';
        if (this.tipo === 'libro') {
            this.idLibro ??= this.libros[0]?.clase.Id ?? null;
            void this.cargarConjuros();
        }
        if (this.tipo === 'epico') {
            if (!this.epicoTipo || !this.tiposEpicos.includes(this.epicoTipo))
                this.epicoTipo = this.tiposEpicos[0] ?? null;
            void this.cargarConjuros();
        }
        if (this.tipo === 'alineamiento')
            void this.cargarAlineamientos();
        if (this.tipo === 'truco')
            void this.cargarTrucos();
        if (this.tipo === 'mascota')
            void this.cargarMascotasPerdidas();
        if (this.tipo === 'cumpleanos')
            this.edadNueva ??= toInt(this.pj?.Edad) + 1;
    }

    elegirTruco(opcion: TrucoEnsenablePanel): void {
        if (opcion.motivo === null)
            this.trucoElegido = opcion.truco;
    }

    cancelarFormulario(): void {
        this.tipo = null;
        this.error = '';
    }

    elegirModoAlineamiento(modo: ModoAlineamiento): void {
        this.alineamientoModo = modo;
        this.clasesAlineamiento = new Set();
        this.dotesElevadas = false;
        this.idBasico = null;
        this.idDeidad = null;
        this.error = '';
    }

    alternarClaseAlineamiento(id: number): void {
        const clases = new Set(this.clasesAlineamiento);
        if (clases.has(id))
            clases.delete(id);
        else
            clases.add(id);
        this.clasesAlineamiento = clases;
    }

    elegirConjuro(item: ConjuroLibroPanel): void {
        this.conjuroElegido = item;
    }

    /** Apunta lo del formulario abierto (el objeto obtenido abre antes la tienda para elegirlo). */
    async apuntar(): Promise<void> {
        if (!this.editable || this.motivoNoApuntar !== null || this.guardando)
            return;
        if (this.tipo === 'objeto') {
            await this.abrirTienda();
            return;
        }
        const evento = this.eventoDelFormulario();
        if (!evento)
            return;
        const hecho = await this.escribir(() => this.sesionesSvc.apuntar(this.idPersonaje, this.actual, evento));
        if (hecho)
            this.limpiarFormulario();
        if (hecho && cambiaLaFicha(evento.tipo))
            this.puertaSubida.subidaHecha(this.idPersonaje);
    }

    /** La cabecera: título, fecha y notas, al salir de cada campo si han cambiado. */
    async guardarCabecera(campo: 'titulo' | 'fecha' | 'notas'): Promise<void> {
        if (!this.puedeApuntar || this.guardando)
            return;
        if (campo === 'titulo') {
            const titulo = this.titulo.trim();
            if (titulo === this.actual.titulo)
                return;
            if (titulo.length < 1 || titulo.length > MAXIMO_TITULO_SESION) {
                this.error = titulo.length < 1 ? 'El título no puede quedar vacío.' : `El título puede tener como mucho ${MAXIMO_TITULO_SESION} caracteres.`;
                this.titulo = this.actual.titulo;
                return;
            }
            await this.escribir(() => this.sesionesSvc.cambiar(this.idPersonaje, this.actual, { titulo }));
        } else if (campo === 'fecha') {
            const fecha = this.fecha || null;
            if (fecha === this.actual.fechaJuego)
                return;
            await this.escribir(() => this.sesionesSvc.cambiar(this.idPersonaje, this.actual, { fechaJuego: fecha }));
        } else {
            const notas = this.notas.trim() || null;
            if (!this.veNotas || notas === (this.actual.notas?.trim() || null))
                return;
            if ((notas ?? '').length > MAXIMO_NOTAS_SESION) {
                this.error = `Las notas pueden tener como mucho ${MAXIMO_NOTAS_SESION} caracteres.`;
                return;
            }
            await this.escribir(() => this.sesionesSvc.cambiar(this.idPersonaje, this.actual, { notas }));
        }
    }

    /** «Deshacer» el último evento (LIFO), tras confirmarlo. */
    async deshacer(evento: SesionEvento): Promise<void> {
        if (!this.editable || !evento.deshacible || this.guardando)
            return;
        const confirmacion = await Swal.fire({
            icon: 'question',
            title: '¿Deshacer lo último?',
            text: evento.texto,
            showCancelButton: true,
            confirmButtonText: 'Deshacer',
            focusCancel: true,
        });
        if (confirmacion.isConfirmed && await this.escribir(() => this.sesionesSvc.deshacer(this.idPersonaje, this.actual))
            && cambiaLaFicha(evento.tipo))
            this.puertaSubida.subidaHecha(this.idPersonaje);
    }

    /** «Cerrar la sesión»: congela su versión de la ficha y vuelve al historial. */
    async cerrarSesion(): Promise<void> {
        if (!this.editable || this.guardando)
            return;
        const confirmacion = await Swal.fire({
            icon: 'question',
            title: `¿Cerrar la sesión ${this.actual.numero}?`,
            text: 'La ficha de ahora queda guardada como la versión de esta sesión. Mientras sea la última, podrás reabrirla.',
            showCancelButton: true,
            confirmButtonText: 'Cerrar la sesión',
            cancelButtonText: 'Seguir en ella',
        });
        if (!confirmacion.isConfirmed)
            return;
        if (await this.escribir(() => this.sesionesSvc.cerrar(this.idPersonaje, this.actual)))
            this.salir();
    }

    pedirSubida(): void {
        if (this.idPersonaje > 0)
            this.puertaSubida.solicitar(this.idPersonaje, nivelDeDragonPendiente(this.pj) ? 'dragon' : 'subida');
    }

    /**
     * «Completar el compañero» (contrato: SESIONES_FRONT, «Lo que la mascota tiene pendiente, fuera de una subida»): para quien
     * apunta, con su compañero activo y algo que le falte (`Pendiente` de la ficha: «Los datos de las mascotas que da la
     * API»). Sin el dato (una ficha de antes), sale siempre y lo dice su pantalla, que carga su criatura.
     */
    get puedeCompletarCompanero(): boolean {
        return this.editable && !!this.companero && !this.companero.Inactiva && leFaltaAlgoAlCompanero(this.companero);
    }

    pedirCompletarCompanero(): void {
        if (this.idPersonaje > 0)
            this.puertaSubida.solicitar(this.idPersonaje, 'companero');
    }

    trackEvento(_indice: number, evento: SesionEvento): number {
        return evento.id;
    }

    // Las tiendas y el botín

    /** «Comprar, vender o encargar»: en la población del grupo o, sin ninguna, el catálogo entero. */
    private async abrirLasTiendas(): Promise<void> {
        if (this.tiendas || this.tienda || this.cargandoTienda || !this.tiendaHost)
            return;
        // Mientras abre, el botón se apaga y pierde el foco: al cerrarla se le devuelve.
        const devolverFoco = recordarFoco();
        this.cargandoTienda = true;
        await this.manualesListos;
        const apuntado = async (accion: () => Promise<RespuestaSesion>): Promise<ResultadoApunte> => {
            const hecho = await this.escribir(accion);
            const error = this.error || this.aviso;
            this.error = '';
            return { hecho, error: hecho ? '' : error, campo: this.ultimoCampo };
        };
        const tiendas = new TiendaDeSesion({
            capa: this.tiendaHost,
            numero: this.actual.numero,
            idCampana: this.idCampana,
            esMaster: this.esMaster,
            politica: this.politica,
            soloOficial: this.soloOficial,
            pj: () => this.pj,
            saldo: () => this.saldo,
            regla: () => this.reglaTienda('compra'),
            comprar: (compra) => apuntado(() => this.sesionesSvc.comprar(this.idPersonaje, this.actual, compra)),
            apuntar: (evento) => apuntado(() => this.sesionesSvc.apuntar(this.idPersonaje, this.actual, evento)),
            alCerrar: () => {
                this.tiendas = null;
                setTimeout(devolverFoco);
            },
        }, this.comercioSvc, this.catalogoTiendaSvc);
        this.tiendas = tiendas;
        try {
            await tiendas.abrir();
        } finally {
            this.cargandoTienda = false;
        }
    }

    /** El botín o un regalo: la tienda de la creación, sin pagarlo. */
    async abrirTienda(): Promise<void> {
        if (this.tienda || this.cargandoTienda || !this.tiendaHost)
            return;
        this.cargandoTienda = true;
        try {
            const [articulos, conjuros] = await Promise.all([this.catalogoTiendaSvc.articulos(), this.catalogoTiendaSvc.conjuros(), this.manualesListos]);
            const ref = this.tiendaHost.createComponent(TiendaSesionComponent);
            ref.setInput('modo', 'botin');
            ref.setInput('titulo', `${this.origenObjeto === 'botin' ? 'Botín' : 'Regalo'} de la sesión ${this.actual.numero}`);
            ref.setInput('regla', this.reglaTienda('botin'));
            ref.setInput('articulos', articulos);
            ref.setInput('conjuros', conjuros);
            ref.setInput('capacidadCarga', this.pj?.Capacidad_carga ?? null);
            // No se compra: la API solo mira ahí lo homebrew y los manuales.
            ref.setInput('politica', { ...POLITICA_TIENDA_LIBRE, manuales: this.manuales });
            ref.setInput('soloOficial', this.soloOficial);
            ref.instance.confirmar.subscribe((compra) => void this.confirmarBotin(compra));
            ref.instance.cancelar.subscribe(() => this.cerrarTienda());
            this.tienda = ref;
        } finally {
            this.cargandoTienda = false;
        }
    }

    /** El tesoro que encuentra él solo: al dejarlo, la API lo apunta en su sesión. */
    private abrirTesoro(): void {
        if (this.tesoro || this.tienda || this.cargandoTienda || !this.tiendaHost)
            return;
        const devolverFoco = recordarFoco();
        const cerrar = () => {
            this.tesoro?.destroy();
            this.tesoro = null;
            setTimeout(devolverFoco);
        };
        const ref = this.tiendaHost.createComponent(NuevoTesoroComponent);
        ref.setInput('idCampana', this.idCampana);
        ref.setInput('personaje', { id: this.idPersonaje, nombre: this.pj?.Nombre ?? '' });
        ref.setInput('lugar', `${this.pj?.Nombre ?? ''} · Sesión ${this.actual.numero}`);
        ref.instance.cerrada.subscribe(cerrar);
        ref.instance.dejado.subscribe(() => {
            cerrar();
            void this.volverALeer();
        });
        this.tesoro = ref;
    }

    cerrarTienda(): void {
        this.tesoro?.destroy();
        this.tesoro = null;
        this.tiendas?.cerrar();
        this.tienda?.destroy();
        this.tienda = null;
    }

    // Lo de dentro

    private ponerSesion(sesion: SesionPersonaje): void {
        this.actual = sesion;
        this.titulo = sesion.titulo;
        this.fecha = sesion.fechaJuego ?? '';
        this.notas = sesion.notas ?? '';
    }

    /**
     * Una escritura: con la `version` de ahora; la respuesta deja la sesión al día (y la lista y la ficha, por
     * `alCambiar`). Con `409 sesion_desactualizada`, vuelve a cargar la sesión y lo dice. Devuelve si se guardó.
     */
    private async escribir(accion: () => Promise<RespuestaSesion>): Promise<boolean> {
        if (this.guardando)
            return false;
        this.guardando = true;
        this.error = '';
        this.aviso = '';
        this.ultimoCampo = null;
        try {
            this.aplicar(await accion());
            return true;
        } catch (error: any) {
            if (esSesionDesactualizada(error))
                await this.recargarDesactualizada();
            else
                this.error = this.mensaje(error);
            return false;
        } finally {
            this.guardando = false;
        }
    }

    private aplicar(respuesta: RespuestaSesion): void {
        this.ponerSesion(respuesta.sesion);
        if (respuesta.experiencia)
            this.exp = respuesta.experiencia;
        this.alCambiar(respuesta);
    }

    /** Otra persona apuntó entre medias: la sesión de ahora (y, si ya no está abierta, de vuelta al historial). */
    private async recargarDesactualizada(): Promise<void> {
        this.aviso = AVISO_DESACTUALIZADA;
        await this.volverALeer();
    }

    private async volverALeer(): Promise<void> {
        try {
            const historial = await this.sesionesSvc.historial(this.idPersonaje);
            const sesion = historial.sesiones.find((s) => s.numero === this.actual.numero);
            if (!sesion)
                return;
            this.aplicar({ sesion, experiencia: historial.experiencia });
        } catch (error: any) {
            this.error = this.mensaje(error);
        }
    }

    private eventoDelFormulario(): EventoSesionDto | null {
        const concepto = (texto: string) => texto.trim() ? { concepto: texto.trim() } : {};
        switch (this.tipo) {
            case 'experiencia':
                return { tipo: this.pxModo === 'gana' ? 'experiencia' : 'experiencia_gastada', px: toInt(this.px), ...concepto(this.pxConcepto) };
            case 'dinero': {
                const po = redondearCentesimas(Number(this.po));
                return { tipo: 'dinero', po: this.poModo === 'gana' ? po : -po, ...concepto(this.poConcepto) };
            }
            case 'usar': {
                const idPersonajeEquipo = toInt(this.idPieza);
                const cantidad = Math.max(1, toInt(this.cantidad, 1));
                if (this.usarModo === 'usa')
                    return { tipo: 'objeto_consumido', idPersonajeEquipo, cantidad,
                        ...(this.consumo?.condicion ? { cumpleCondicion: this.cumpleCondicion } : {}), ...concepto(this.perdidaConcepto) };
                return { tipo: 'objeto_perdido', idPersonajeEquipo, cantidad, ...concepto(this.perdidaConcepto) };
            }
            case 'libro':
                return this.libroElegido && this.conjuroElegido
                    ? { tipo: 'conjuro_copiado', idConjuro: this.conjuroElegido.conjuro.Id, idClase: this.libroElegido.clase.Id }
                    : null;
            case 'epico':
                return this.epicoElegido
                    ? { tipo: 'conjuro_epico_desarrollado', idConjuro: this.epicoElegido.Id, divino: this.epicoTipo === 'divino',
                        ...(this.epicoSinCoste ? { sinCoste: true } : {}) }
                    : null;
            case 'alineamiento':
                return this.eventoDeAlineamiento();
            case 'cumpleanos':
                return { tipo: 'cumpleanos', edad: toInt(this.edadNueva), ...concepto(this.edadConcepto) };
            case 'truco':
                return this.trucoElegido ? { tipo: 'truco_ensenado', idTruco: this.trucoElegido.Id, ...concepto(this.trucoConcepto) } : null;
            case 'mascota':
                if (this.mascotaPlazo)
                    return { tipo: 'mascota_plazo_cumplido', mascota: this.mascotaPlazo, ...concepto(this.mascotaConcepto) };
                return this.mascotaRevivir
                    ? { tipo: 'mascota_revivida', mascota: this.mascotaRevivir,
                        ...(this.revivirPidePlazo ? { plazoCumplido: this.mascotaPlazoCumplido } : {}), ...concepto(this.mascotaConcepto) }
                    : null;
            case 'nota':
                return { tipo: 'nota', texto: this.notaTexto.trim() };
            default:
                return null;
        }
    }

    private motivoNoApuntarAlineamiento(): string | null {
        if (this.cargandoAlineamiento)
            return 'Cargando los alineamientos y las deidades…';
        const largo = (texto: string, que: string) => texto.trim().length > MAXIMO_CONCEPTO_EVENTO
            ? `${que} puede tener como mucho ${MAXIMO_CONCEPTO_EVENTO} caracteres.` : null;
        if (this.alineamientoModo === 'cambio') {
            if (this.idBasico === null && this.idDeidad === null)
                return 'Elige el alineamiento nuevo, la deidad nueva o los dos.';
            return largo(this.alineamientoConcepto, 'El motivo');
        }
        if (this.clasesAlineamiento.size < 1 && !this.dotesElevadas) {
            const o = this.tieneDotesElevadas ? ' (o sus dotes elevadas)' : '';
            return this.alineamientoModo === 'caida' ? `Elige la clase que cae${o}.` : `Elige la clase que recupera${o}.`;
        }
        if (this.alineamientoModo === 'caida')
            return this.motivoCaida.trim().length < 1 ? 'Di por qué cae: un acto maligno, su código, su juramento…' : largo(this.motivoCaida, 'El motivo');
        return largo(this.lanzador, 'Quién la lanza') ?? largo(this.alineamientoConcepto, 'El motivo');
    }

    private eventoDeAlineamiento(): EventoSesionDto | null {
        const texto = (valor: string) => valor.trim() || undefined;
        const clases = [...this.clasesAlineamiento];
        if (this.alineamientoModo === 'caida')
            return { tipo: 'caida', clases, motivo: this.motivoCaida.trim(), ...(this.dotesElevadas ? { dotesElevadas: true } : {}) };
        if (this.alineamientoModo === 'expiacion')
            return {
                tipo: 'expiacion', clases, voluntaria: this.voluntaria, ...(this.dotesElevadas ? { dotesElevadas: true } : {}),
                ...(this.idBasico !== null ? { idAlineamiento: this.idBasico } : {}),
                ...(texto(this.lanzador) ? { lanzador: texto(this.lanzador) } : {}),
                ...(texto(this.alineamientoConcepto) ? { concepto: texto(this.alineamientoConcepto) } : {}),
            };
        return {
            tipo: 'cambio_alineamiento',
            ...(this.idBasico !== null ? { idAlineamiento: this.idBasico } : {}),
            ...(this.idDeidad !== null ? { deidad: this.idDeidad } : {}),
            ...(texto(this.alineamientoConcepto) ? { concepto: texto(this.alineamientoConcepto) } : {}),
        };
    }

    /** Las clases del personaje (con su id del catálogo) que cumplen `filtro`, sin repetir. */
    private clasesDelPersonaje(filtro: (entrada: Personaje['desgloseClases'][number], clase: Clase | null) => boolean): OpcionPanel[] {
        return (this.pj?.desgloseClases ?? [])
            .map((entrada) => ({ entrada, clase: this.claseDelCatalogo(entrada) }))
            .filter(({ entrada, clase }) => !!clase && filtro(entrada, clase))
            .map(({ clase }) => ({ Id: clase!.Id, Nombre: clase!.Nombre }))
            .filter((opcion, indice, todas) => todas.findIndex((otra) => otra.Id === opcion.Id) === indice);
    }

    /** Los alineamientos básicos y las deidades del catálogo, al abrir el formulario (una vez). */
    private async cargarAlineamientos(): Promise<void> {
        if (this.basicos.length > 0 || this.cargandoAlineamiento)
            return;
        this.cargandoAlineamiento = true;
        try {
            const [basicos, deidades] = await Promise.all([
                firstValueFrom(this.alineamientoSvc.getAlineamientosBasicosCatalogo().pipe(take(1))),
                firstValueFrom(this.deidadSvc.getDeidades().pipe(take(1))),
            ]);
            this.basicos = (basicos ?? []).filter((b) => toInt(b?.Id) > 0).map((b) => ({ Id: toInt(b.Id), Nombre: b.Nombre }));
            this.deidades = (deidades ?? []).map((d) => ({ Id: toInt(d?.Id), Nombre: d.Nombre }))
                .sort((a, b) => a.Id === 0 ? -1 : b.Id === 0 ? 1 : a.Nombre.localeCompare(b.Nombre, 'es'));
        } catch (error: any) {
            this.error = this.mensaje(error);
        } finally {
            this.cargandoAlineamiento = false;
        }
    }

    private limpiarFormulario(): void {
        this.tipo = null;
        this.px = null;
        this.pxConcepto = '';
        this.po = null;
        this.poConcepto = '';
        this.idPieza = null;
        this.cantidad = 1;
        this.perdidaConcepto = '';
        this.cumpleCondicion = false;
        this.busquedaConjuro = '';
        this.conjuroElegido = null;
        this.epicoElegido = null;
        this.epicoTipo = null;
        this.epicoSinCoste = false;
        this.notaTexto = '';
        this.edadNueva = null;
        this.edadConcepto = '';
        this.idBasico = null;
        this.idDeidad = null;
        this.alineamientoConcepto = '';
        this.motivoCaida = '';
        this.clasesAlineamiento = new Set();
        this.voluntaria = false;
        this.dotesElevadas = false;
        this.lanzador = '';
        this.trucoElegido = null;
        this.trucoConcepto = '';
        this.mascotaRevivir = null;
        this.mascotaPlazo = null;
        this.mascotaPlazoCumplido = false;
        this.mascotaConcepto = '';
        this.mascotasPerdidas = null;
    }

    /** El catálogo de trucos y el de dotes (lo que dan sus dotes al límite: `Trucos_extra`), al abrir el formulario (una vez). */
    private async cargarTrucos(): Promise<void> {
        if (this.trucosCatalogo || this.cargandoTrucos)
            return;
        this.cargandoTrucos = true;
        try {
            const [trucos, dotes] = await Promise.all([
                firstValueFrom(this.trucoSvc.getTrucos().pipe(take(1))),
                firstValueFrom(this.doteSvc.getDotes().pipe(take(1), catchError(() => of([] as Dote[])))),
            ]);
            this.trucosCatalogo = trucos ?? [];
            this.dotesCatalogo = dotes ?? [];
        } catch (error: any) {
            this.error = this.mensaje(error);
        } finally {
            this.cargandoTrucos = false;
        }
    }

    /** La compra paga del saldo (sin tope: la regla «libre» con el saldo de sugerido); el botín no se paga. */
    private reglaTienda(modo: 'compra' | 'botin'): ReglaDineroInicial {
        return modo === 'compra'
            ? { modo: 'libre', dados: null, multiplicador: 1, maximo: null, sugerido: this.saldo, descripcion: 'Lo paga del saldo.', epico: esEpico(this.pj?.NEP) }
            : { modo: 'libre', dados: null, multiplicador: 1, maximo: null, sugerido: 0, descripcion: 'No se paga.', epico: true };
    }

    private async confirmarBotin(compra: PersonajeCompraRequestDto): Promise<void> {
        const tienda = this.tienda;
        if (!tienda || this.guardando)
            return;
        tienda.setInput('guardando', true);
        tienda.setInput('error', '');
        tienda.setInput('piezaConError', null);
        // El botín: un evento por pieza, uno detrás de otro con la `version` de cada respuesta.
        const piezas = compra.piezas ?? [];
        for (let i = 0; i < piezas.length; i++) {
            const hecho = await this.escribir(() => this.sesionesSvc.apuntar(this.idPersonaje, this.actual, {
                tipo: 'objeto_obtenido', origen: this.origenObjeto, pieza: piezas[i],
            }));
            if (!hecho) {
                if (i > 0) {
                    this.error = `Se apuntaron ${i} de ${piezas.length}. ${this.error || this.aviso}`.trim();
                    this.cerrarTienda();
                    this.tipo = null;
                    return;
                }
                this.trasLaTienda(false);
                return;
            }
        }
        this.trasLaTienda(true);
        this.limpiarFormulario();
    }

    /** Cierra la tienda si se guardó; si no, la deja abierta con el error (y la pieza que señala la API). */
    private trasLaTienda(hecho: boolean): void {
        const tienda = this.tienda;
        if (!tienda)
            return;
        if (hecho) {
            this.cerrarTienda();
            return;
        }
        tienda.setInput('guardando', false);
        tienda.setInput('error', this.error || this.aviso);
        tienda.setInput('piezaConError', indicePiezaDelCampo(this.ultimoCampo) ?? 0);
        tienda.setInput('regla', this.reglaTienda('botin'));
        this.error = '';
    }

    private mensaje(error: any): string {
        this.ultimoCampo = typeof error?.field === 'string' ? error.field : null;
        return mensajeDeError(error, 'No se ha podido guardar.');
    }

    private async cargarConjuros(): Promise<void> {
        if (this.conjurosCatalogo)
            return;
        this.cargandoConjuros = true;
        try {
            this.conjurosCatalogo = await this.catalogoTiendaSvc.conjuros();
        } finally {
            this.cargandoConjuros = false;
        }
    }

    /** La clase del catálogo de una de sus clases: por id (como la API) o, sin id, por nombre. */
    private claseDelCatalogo(entrada: { Id?: number; Nombre: string; }): Clase | null {
        const id = toInt(entrada?.Id);
        if (id > 0)
            return this.clases.find((clase) => clase.Id === id) ?? null;
        const nombre = normalizarTexto(entrada?.Nombre ?? '');
        return this.clases.find((clase) => normalizarTexto(clase?.Nombre ?? '') === nombre) ?? null;
    }
}
