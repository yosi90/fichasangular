import { razaDelCuerpo } from 'src/app/services/utils/cuerpo';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, inject, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Auth } from '@angular/fire/auth';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CatalogoBuscadorComponent, OpcionCatalogo, opcionesDeCatalogo } from 'src/app/components/shared/catalogo-buscador/catalogo-buscador.component';
import { CosteAlAdquirirComponent, faltanPo, saldoEnPo, textoLeFaltanPo } from 'src/app/components/sesiones/coste-al-adquirir/coste-al-adquirir.component';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { MarcaManualPipe } from 'src/app/components/shared/listado-nombre/marca-manual.pipe';
import { elegirDoteEnElHueco, empezarLoQueEligeConSusDg, resolverLoQueEligeElCompanero } from 'src/app/components/sesiones/pasos-con-selectores';
import { obtenerLaMascotaEnElSelector } from 'src/app/components/sesiones/selector-de-mascota';
import { FaltaRepartoComponent } from 'src/app/components/sesiones/reparto-rangos/falta-reparto.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { SelectorDominiosModalComponent } from 'src/app/components/nuevo-personaje/selector-dominios-modal/selector-dominios-modal.component';
import { AlineamientoBasicoCatalogItem } from 'src/app/interfaces/alineamiento';
import { Caracteristica } from 'src/app/interfaces/caracteristica';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeConjuroAdicionalDto, PersonajeCreateNivelEleccionDto, PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { CosteDeLaMascota, MAXIMO_MOTIVO_CORRECCION, SesionPersonaje, TipoDeMascota } from 'src/app/interfaces/sesiones';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import {
    DotePendienteState, DoteSelectorCandidato, huecoDeLaFuente, MascotaConDg, NuevoPersonajeService, PasoRepartoRangos,
} from 'src/app/services/nuevo-personaje.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { DestinoDeSesion, DestinoEnSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { evaluarAlineamientoClase, nombreExClase } from 'src/app/services/utils/alineamiento-clase';
import { incumpleArmaDeSuDeidad, incumpleDeidadTutelar } from 'src/app/services/utils/clase-elegibilidad';
import { DominiosAElegir, dominiosRacialesElegidos, dominiosRacialesQueFaltan } from 'src/app/services/utils/dominios-raciales';
import { frasePrerrequisito } from 'src/app/services/utils/prerrequisito-frase';
import { evaluarAlineamientoRaza } from 'src/app/services/utils/alineamiento-raza';
import { CampaignPurchasePolicy } from 'src/app/interfaces/campaign-management';
import {
    campanaDejaMantenerDoteSinPrerrequisitos,
    campanaDejaSaltarAlineamiento,
    maximoFuentesHomebrew,
    modoHomebrewDeCampana,
    ofreceHomebrewALaFicha,
} from 'src/app/services/utils/politica-campana';
import { modificadorCaracteristica, NOMBRES_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { daDgEnNivel } from 'src/app/services/utils/clase-niveles';
import {
    CARACTERISTICAS_DEL_ALTA,
    CambiosCorreccion,
    ClaveCompetenciaDirecta,
    COMPETENCIAS_DIRECTAS,
    CompetenciaDirecta,
    competenciasDirectasDeLaEntrada,
    DoteDeLaFicha,
    fichaDeLaCorreccion,
} from 'src/app/services/utils/correccion-ficha';
import { comoSaleLaEdadDelManual, motivoEdadFueraDelManual } from 'src/app/services/utils/edad-personaje';
import { alturaFueraDeRango, pesoFueraDeRango, textoRangoAltura, textoRangoPeso } from 'src/app/services/utils/medidas-raza';
import { DestinoConjuroAdicional, HuecoConjuroAdicional, seleccionesDeLosHuecos } from 'src/app/services/utils/conjuros-adicionales';
import { etiquetaDelNivel } from 'src/app/services/utils/niveles-creacion';
import { costeDeLaMascota, TEXTOS_MASCOTA, textosDeLaMascota, TextosMascotaEnLaSesion } from 'src/app/services/utils/mascota-sesion';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { claveDeDote, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import { dotesQueVuelvenACumplir, marcarDotesSinPrerrequisitos } from 'src/app/services/utils/perder-nivel';
import {
    claveFuenteHomebrewDe,
    ConOficial,
    decisionesHomebrewPersonaje,
    DecisionHomebrew,
    elementosHomebrewPersonaje,
    FamiliaHomebrew,
    fuentesHomebrewDeCampana,
} from 'src/app/services/utils/personaje-oficialidad';
import { PgSubida, pgTrasCorreccion } from 'src/app/services/utils/subida-nivel';
import type { HuecoDote } from 'src/app/services/utils/progresion-epica';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/** Una dote del personaje en la corrección; si se quita, la que se elige en su hueco. */
interface FilaDote extends DoteDeLaFicha {
    nombre: string;
    extra: string;
    quitada: boolean;
    /** Su nivel en `niveles` (el de su elección), o `null`. */
    indiceNivel: number | null;
    sustituta: DoteElegida | null;
}

/** La dote elegida en un hueco (el de una quitada o uno libre), con el hueco de su pendiente (`huecoDeLaFuente`). */
interface DoteElegida {
    idDote: number;
    idExtra: number;
    nombre: string;
    extra: string;
    hueco: HuecoDote | null;
}

/**
 * Un hueco de dote adicional épica que se quedó sin elegir al subir (no cumplía ninguna de su lista:
 * `huecosEpicosLibres`), en su nivel del registro, y la que se elige ahora.
 */
interface HuecoEpicoLibre {
    indiceNivel: number;
    origen: string;
    elegida: (DoteElegida & { origen: string; }) | null;
}

/** Una dote que deja de cumplir sus prerrequisitos con lo corregido: se quita o se mantiene como homebrew. */
interface DoteRota extends DoteDeLaFicha {
    nombre: string;
    razones: string[];
    nivel: number | null;
    mantenida: boolean;
    /** Si se puede mantener como homebrew (la campaña tiene que admitir homebrew; el máster y un PNJ, siempre). */
    puedeMantener: boolean;
}

/** Una regla que lo corregido deja de cumplir (el alineamiento de una clase o de la raza, la edad, la altura o el peso). */
interface ReglaSaltada {
    clave: string;
    tipo: 'clase' | 'raza' | 'edad' | 'altura' | 'peso';
    nombre: string;
    razones: string[];
    /**
     * Si se puede mantener como homebrew: la clase contra su alineamiento, solo el máster o el dueño sin campaña; las de
     * alineamiento, si la campaña deja saltárselas (`campanaDejaSaltarAlineamiento`; el máster y un PNJ, siempre).
     */
    puedeMantener: boolean;
    /** Por qué no se puede mantener («solo el máster puede mantenerla», «la campaña no deja saltarse el alineamiento»). */
    motivoNoMantener?: string;
    mantenida: boolean;
    idClase?: number;
}

/** Un idioma o un conjuro conocido de la `entrada`, que se puede quitar. */
interface FilaQuitable {
    id: number;
    idClase: number | null;
    nombre: string;
    quitado: boolean;
}

/** Una competencia directa de la ficha (`colecciones.competencia_*`) o una que se añade al corregirla. */
interface FilaCompetencia extends CompetenciaDirecta {
    clave: ClaveCompetenciaDirecta;
    nombre: string;
    quitada: boolean;
    nueva: boolean;
}

/** El origen de una competencia directa que se añade al corregir la ficha. */
const ORIGEN_COMPETENCIA_CORREGIDA = 'Corrección de la ficha';

/** Un nivel con su tirada de PG (`entrada.niveles`). */
interface FilaTirada {
    indice: number;
    etiqueta: string;
    caras: number;
    antes: number | null;
    tirada: number | null;
    maximo: boolean;
}

/**
 * La corrección de la ficha (roadmap de sesiones, fase 6; `PUT /personajes/{id}/ficha`): arreglar un error de la ficha.
 * Es retroactiva (lo corregido vale desde que se creó), así que la web recalcula en cascada lo que depende de ello con el
 * motor de la creación (su propia instancia, hidratada como para la subida): las puntuaciones desde su base, los PG con la
 * Constitución retroactiva y las tiradas corregidas, los prerrequisitos de las dotes (cada una en el nivel en que se
 * eligió, si su registro lo dice), el alineamiento de sus clases y los rangos, que se reparten otra vez nivel a nivel si
 * cambia la Inteligencia; lo que deja de cumplirse se quita o se mantiene como homebrew (dictamen del máster de Rol). Las
 * puntuaciones, la edad y las tiradas de PG las corrige el máster de su campaña (sin campaña, su dueño). Queda como un
 * evento de la sesión abierta, también la 0, y se deshace desde el historial.
 */
@Component({
    selector: 'app-corregir-ficha',
    standalone: true,
    imports: [CommonModule, FormsModule, MarcaManualPipe, MatButtonModule, MatIconModule, FaltaRepartoComponent, RepartoRangosComponent, CatalogoBuscadorComponent, CosteAlAdquirirComponent],
    templateUrl: './corregir-ficha.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass', './corregir-ficha.component.sass'],
    providers: [NuevoPersonajeService],
})
export class CorregirFichaComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;
    /**
     * Dónde abre (tanda 8p, B1 del lienzo «dominios raciales y coste en po»): con `dominiosRaciales`, en «Dominios de su
     * raza», con el foco allí y el selector abierto cuando termina la carga (el botón de la ficha «Elegir dominios»).
     */
    @Input() set destino(valor: DestinoEnSesion | null) {
        this.destinoPendiente = valor?.donde ?? null;
        if (!this.cargando)
            void this.irAlDestino();
    }

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;
    @ViewChild('tarjetaDominiosRaciales') tarjetaDominiosRaciales?: ElementRef<HTMLElement>;
    private destinoPendiente: DestinoDeSesion | null = null;

    readonly maximoMotivo = MAXIMO_MOTIVO_CORRECCION;
    readonly caracteristicas = CARACTERISTICAS_DEL_ALTA;
    readonly nombres = NOMBRES_CARACTERISTICAS;

    cargando = true;
    guardando = false;
    error = '';

    pj: Personaje | null = null;
    /**
     * Los dominios de su lanzamiento racial que elige en la corrección (tanda 8o; los de su raza, `listasAElegir` de la
     * ficha); `null`, los que tenía.
     */
    dominiosRacialesNuevos: number[] | null = null;
    sesion: SesionPersonaje | null = null;
    /** Si corrige lo del máster: las puntuaciones, la edad, las tiradas de PG y mantener una clase contra su alineamiento. */
    puedeLoDelMaster = false;
    /** Quién corrige en la campaña (`rolActor` del historial): el máster se salta su política, con aviso. */
    rolActor: 'jugador' | 'master' | null = null;
    /** Avisos que no bloquean: el alineamiento de la raza que «casi siempre» es otro, una ex clase que sigue siéndolo. */
    avisos: string[] = [];
    base: Record<Caracteristica, number> = {} as Record<Caracteristica, number>;
    dotes: FilaDote[] = [];
    huecosEpicos: HuecoEpicoLibre[] = [];
    rotas: DoteRota[] = [];
    /**
     * Las dotes que conservaba sin sus prerrequisitos (`sinPrerrequisitos`, perdidos en juego) y lo corregido se los devuelve:
     * se guardan sin la marca (*Manual del jugador*, pág. 87; dictamen de la fase 1, B19 (4)).
     */
    vuelvenAValer: Array<DoteDeLaFicha & { nombre: string; }> = [];
    /**
     * Las que solo fallan por una aptitud que perdió por una ex clase y aún no estaban marcadas (tanda 8g, dictamen A): no
     * son dotes rotas; se guardan marcadas sin sus prerrequisitos, como las marca la API al caer.
     */
    quedanSinPrerrequisitos: Array<DoteDeLaFicha & { nombre: string; encadenada?: boolean; }> = [];
    reglas: ReglaSaltada[] = [];
    idiomas: FilaQuitable[] = [];
    conjuros: FilaQuitable[] = [];
    /** Los conjuros diarios adicionales que le dan sus clases, con a dónde va cada uno. */
    conjurosAdicionales: HuecoConjuroAdicional[] = [];
    private destinosAdicionales: DestinoConjuroAdicional[] = [];
    private adicionalesAntes = '';
    readonly tiposCompetencia = COMPETENCIAS_DIRECTAS;
    competencias: FilaCompetencia[] = [];
    /** El tipo de competencia que se va a añadir y sus opciones (las del catálogo del motor que aún no tiene). */
    tipoCompetenciaNueva: ClaveCompetenciaDirecta = 'competencia_arma';
    opcionesCompetencia: OpcionCatalogo[] = [];
    tiradas: FilaTirada[] = [];
    pg: PgSubida | null = null;
    motivo = '';

    alineamientos: AlineamientoBasicoCatalogItem[] = [];
    deidades: DeidadDetalle[] = [];
    /**
     * Las fuentes homebrew que ya usa la ficha (`claveFuenteHomebrewDe`, como las cuenta la API: el manual o el elemento),
     * al cargarla: con «hasta N fuentes» en la campaña, la deidad o la dote que la corrección añade no pueden pasar de N
     * (la API, `limite_fuentes_homebrew`).
     */
    private fuentesDeAntes = new Set<string>();
    idAlineamiento = 0;
    idDeidad = 0;
    edad = 0;
    altura = 0;
    peso = 0;

    /** El reparto de los rangos, nivel a nivel: sus pasos, el que está abierto y si ya se ha hecho. */
    pasosRangos: PasoRepartoRangos[] = [];
    pasoRangos: number | null = null;
    rangosRepartidos = false;

    /** Las mascotas que se pueden añadir, en su orden: la montura desde la tanda 8l; el compañero y el familiar, desde la 8m. */
    readonly tiposDeMascota: readonly TipoDeMascota[] = ['companero', 'familiar', 'montura'];
    /** El nombre que se le puso a cada mascota que se añade (sin ella, no se añade). */
    mascotasNuevas: Partial<Record<TipoDeMascota, string>> = {};
    /** La mascota cuyos rangos de sus DG adicionales se están repartiendo (el compañero o la montura), o `null`. */
    repartiendoMascota: MascotaConDg | null = null;
    /** Si se está eligiendo una mascota o lo que elige con sus DG. */
    eligiendoMascota = false;
    /** Las mascotas perdidas que siguen perdidas: se reemplazan desde la sesión, con su plazo. */
    private mascotasPerdidas = new Set<TipoDeMascota>();
    /** Lo que cuesta cada mascota, de la API (`mascotas` de la sesión: `poAlCorregir`, tanda 8m). */
    private costesDeLasMascotas: CosteDeLaMascota[] = [];
    /** Las po del familiar que se añade las paga otro (`poPagadasPorOtro`, como «Obtener un familiar»). */
    poPagadasPorOtro = false;

    private entrada: PersonajeCreateRequestDto | null = null;
    private finalesAntes: Record<Caracteristica, number> = {} as Record<Caracteristica, number>;
    private cuerpoAntes: PersonajeCreateRequestDto | null = null;
    private modIntAntes = 0;
    private modIntDelReparto: number | null = null;
    private mantenidas = new Set<number>();
    private reglasMantenidas = new Set<string>();
    /** Las reglas que la ficha ya se saltaba al cargarla (sus decisiones homebrew): siguen mantenidas, sea quien sea. */
    private reglasDeAntes = new Set<string>();
    /** La cuenta con la que se abrió: lo que llega después de cerrarla o de cambiar de cuenta se descarta. */
    private readonly cuenta: MismaCuenta;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);
    private readonly cdr = inject(ChangeDetectorRef);
    private destruido = false;

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private motor: MotorDesdeFichaService,
        private alineamientoSvc: AlineamientoService,
        private deidadSvc: DeidadService,
        private monstruoSvc: MonstruoService,
    ) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnInit(): void {
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.destruido = true;
        this.cuenta.destruir();
        this.cerrarModal();
    }

    final(key: Caracteristica): number {
        return toInt((this.svc.PersonajeCreacion as any)?.[key]);
    }

    get pendientes(): Array<DoteRota | ReglaSaltada> {
        return [...this.rotas.filter((r) => !r.mantenida), ...this.reglas.filter((r) => !r.mantenida)];
    }

    /** Si la Inteligencia corregida cambia los puntos de habilidad y aún no se han repartido otra vez. */
    get faltaRepartirRangos(): boolean {
        const mod = toInt(this.svc.PersonajeCreacion?.ModInteligencia);
        return mod !== this.modIntAntes && this.modIntDelReparto !== mod;
    }

    get repartiendo(): boolean {
        return this.pasoRangos !== null;
    }

    get pasoRangosActual(): PasoRepartoRangos | null {
        return this.pasoRangos !== null ? this.pasosRangos[this.pasoRangos] ?? null : null;
    }

    get rangoAltura(): string {
        return textoRangoAltura(this.svc.razaDelCuerpo);
    }

    get rangoPeso(): string {
        return textoRangoPeso(this.svc.razaDelCuerpo);
    }

    /** Lo que cambia, en frases (el resumen antes de guardar). */
    get cambios(): string[] {
        const salida: string[] = [];
        const p = this.entrada?.personaje;
        this.caracteristicas.forEach(([, key]) => {
            if (this.final(key) !== toInt(this.finalesAntes[key]))
                salida.push(`${this.nombres[key]} ${this.finalesAntes[key]} → ${this.final(key)}`);
        });
        if (this.pg && this.pg.total !== toInt(p?.puntosGolpe))
            salida.push(`PG ${toInt(p?.puntosGolpe)} → ${this.pg.total}${this.pg.exacto ? '' : ' (aproximado: hay DG sin su tirada)'}`);
        this.tiradas.filter((t) => t.tirada !== t.antes).forEach((t) => salida.push(`Tirada de PG de ${t.etiqueta}: ${t.antes} → ${t.tirada}`));
        if (this.idAlineamiento !== toInt(p?.idAlineamiento))
            salida.push(`Alineamiento ${this.nombreAlineamiento(toInt(p?.idAlineamiento))} → ${this.nombreAlineamiento(this.idAlineamiento)}`);
        if (this.idDeidad !== toInt(p?.deidad))
            salida.push(`Deidad ${this.nombreDeidad(toInt(p?.deidad))} → ${this.nombreDeidad(this.idDeidad)}`);
        if (this.edad !== toInt(p?.edad))
            salida.push(`Edad ${toInt(p?.edad)} → ${this.edad}`);
        if (this.altura !== toNumber(p?.altura))
            salida.push(`Altura ${toNumber(p?.altura)} → ${this.altura} m`);
        if (this.peso !== toNumber(p?.peso))
            salida.push(`Peso ${toNumber(p?.peso)} → ${this.peso} kg`);
        this.dotes.filter((d) => d.quitada).forEach((d) => salida.push(d.sustituta
            ? `Cambia la dote ${d.nombre}${d.extra ? ` (${d.extra})` : ''} por ${d.sustituta.nombre}${d.sustituta.extra ? ` (${d.sustituta.extra})` : ''}`
            : `Quita la dote ${d.nombre}${d.extra ? ` (${d.extra})` : ''}`));
        this.rotas.filter((r) => r.mantenida).forEach((r) => salida.push(`Mantiene ${r.nombre} sin sus prerrequisitos (homebrew)`));
        this.vuelvenAValer.forEach((d) => salida.push(`Vuelve a poder usar ${d.nombre}: ya cumple sus prerrequisitos`));
        this.quedanSinPrerrequisitos.forEach((d) => salida.push(`Conserva ${d.nombre} sin poder usarla: ${d.encadenada
            ? 'pide una dote que no puede usar' : 'perdió la aptitud que pide'}`));
        this.reglas.filter((r) => r.mantenida).forEach((r) => salida.push(`Mantiene ${r.nombre} (homebrew)`));
        if (this.rangosRepartidos)
            salida.push('Reparte de nuevo los rangos de todos sus niveles');
        if (this.dominiosRacialesNuevos)
            salida.push(`Dominios de su raza: ${this.dominiosRaciales.map((d) => d.nombre).join(', ') || 'ninguno'}`);
        this.idiomas.filter((i) => i.quitado).forEach((i) => salida.push(`Quita el idioma ${i.nombre}`));
        this.conjuros.filter((c) => c.quitado).forEach((c) => salida.push(`Quita el conjuro ${c.nombre}`));
        if (this.adicionalesNuevos)
            this.conjurosAdicionales.filter((h) => h.destino).forEach((h) => salida.push(
                `Conjuro adicional de ${h.nombreClase} ${h.nivelClaseAplicado}: ${this.nombreDelDestino(h.destino!)}`));
        this.competencias.filter((c) => c.quitada || c.nueva)
            .forEach((c) => salida.push(`${c.nueva ? 'Añade' : 'Quita'} la competencia con ${c.nombre}`));
        this.tiposDeMascota.forEach((tipo) => {
            const textos = this.mascotasNuevas[tipo] ? this.textosDeMascota(tipo) : null;
            const po = this.poDeLaMascotaNueva(tipo);
            const pago = po > 0 ? `: ${this.poPagadasPorOtro ? `${this.precio(po)} que paga otro` : `paga ${this.precio(po)}`}` : '';
            if (textos)
                salida.push(`Añade ${textos.queConArticulo} ${this.mascotasNuevas[tipo]}${pago}`);
        });
        return salida;
    }

    /**
     * Los dominios que elige su raza para su lanzamiento racial, o `null`: los de la ficha (`lanzamientoRacial.listasAElegir`,
     * que la API da con su deidad y su alineamiento) o, si la corrección cambia su alineamiento o su deidad, los de su raza
     * con los nuevos (E1 y E3, tanda 8p; `NuevoPersonajeService.dominiosRacialesAElegir`).
     */
    get dominiosRacialesAElegir(): DominiosAElegir | null {
        const deLaFicha = this.pj?.LanzamientoRacial?.listasAElegir ?? null;
        if (!deLaFicha)
            return null;
        return (this.cambiaAlineamientoODeidad ? this.svc.dominiosRacialesAElegir() : null) ?? deLaFicha;
    }

    /** Si la corrección cambia su alineamiento o su deidad. */
    private get cambiaAlineamientoODeidad(): boolean {
        const p = this.entrada?.personaje;
        return !!p && (this.idAlineamiento !== toInt(p.idAlineamiento) || this.idDeidad !== toInt(p.deidad));
    }

    /** Los que eligió (los de la ficha). */
    private get dominiosRacialesGuardados(): number[] {
        return this.pj?.LanzamientoRacial?.listasAElegir?.elegidas ?? [];
    }

    /** Los que tiene (o los que elige en la corrección) que siguen siendo candidatas, con su nombre. */
    get dominiosRaciales(): { id: number; nombre: string; }[] {
        return dominiosRacialesElegidos(this.dominiosRacialesAElegir, this.dominiosRacialesNuevos ?? this.dominiosRacialesGuardados);
    }

    /** A dónde puede ir un conjuro diario adicional: lo que ya lanza y, si no está, a donde iba. */
    destinosDe(hueco: HuecoConjuroAdicional): DestinoConjuroAdicional[] {
        const suyo = hueco.destino;
        return !suyo || this.destinosAdicionales.some((d) => this.claveDelDestino(d) === this.claveDelDestino(suyo)) ? this.destinosAdicionales
            : [{ ...suyo, nombreClase: this.svc.claseDelCatalogo(suyo.idClase)?.Nombre ?? '' }, ...this.destinosAdicionales];
    }

    claveDelDestino(destino: { idClase: number; nivelConjuro: number; } | null): string {
        return destino ? `${destino.idClase}|${destino.nivelConjuro}` : '';
    }

    elegirConjuroAdicional(hueco: HuecoConjuroAdicional, clave: string): void {
        const [idClase, nivelConjuro] = clave.split('|').map(Number);
        hueco.destino = idClase > 0 ? { idClase, nivelConjuro } : null;
    }

    private nombreDelDestino(destino: { idClase: number; nivelConjuro: number; }): string {
        return `${this.svc.claseDelCatalogo(destino.idClase)?.Nombre ?? ''}, nivel ${destino.nivelConjuro}`;
    }

    /** Las selecciones de conjuros adicionales, si cambian; `null`, las que tenía. */
    private get adicionalesNuevos(): PersonajeConjuroAdicionalDto[] | null {
        const selecciones = seleccionesDeLosHuecos(this.conjurosAdicionales);
        return JSON.stringify(selecciones) !== this.adicionalesAntes ? selecciones : null;
    }

    /** Cuántos le faltan por elegir. */
    get dominiosRacialesQueFaltan(): number {
        return dominiosRacialesQueFaltan(this.dominiosRacialesAElegir, this.dominiosRacialesNuevos ?? this.dominiosRacialesGuardados);
    }

    /** Los elige otra vez con el selector de los dominios del clérigo, en el hueco de los selectores de la corrección. */
    async elegirDominiosRaciales(): Promise<void> {
        const elegir = this.dominiosRacialesAElegir;
        if (!elegir)
            return;
        const ids = await this.selectores.abrir<number[]>(SelectorDominiosModalComponent, {
            opciones: elegir.candidatas.map((c) => ({ id: c.id, nombre: c.nombre, oficial: true })),
            titulo: `Dominios de su raza${razaDelCuerpo(this.pj)?.Nombre ? ` (${razaDelCuerpo(this.pj)!.Nombre})` : ''}`,
            cantidadObjetivo: elegir.cantidad, cantidadSeleccionada: 0, bloquearCierreHastaCompletar: false,
        }, ['confirmar'], ['cerrar']);
        if (!ids || !this.cuenta.sigue())
            return;
        this.ponerDominiosRaciales(ids);
    }

    /** Los que elige en la corrección (`null` si son los que ya tenía). */
    private ponerDominiosRaciales(ids: readonly number[]): void {
        const nuevos = [...new Set(ids.map((id) => toInt(id)))].sort((a, b) => a - b);
        this.dominiosRacialesNuevos = nuevos.join(',') === [...this.dominiosRacialesGuardados].sort((a, b) => a - b).join(',')
            ? null : nuevos;
    }

    /**
     * Si su alineamiento o su deidad corregidos dejan fuera alguno de los dominios de su raza que tenía (E1, tanda 8p; MJ,
     * pág. 32), se queda con los que valen y los vuelve a pedir.
     */
    private revisarDominiosRaciales(): void {
        const elegir = this.dominiosRacialesAElegir;
        const ids = this.dominiosRacialesNuevos ?? this.dominiosRacialesGuardados;
        if (!elegir || this.dominiosRaciales.length === ids.length)
            return;
        this.ponerDominiosRaciales(this.dominiosRaciales.map((d) => d.id));
        void this.elegirDominiosRaciales();
    }

    get puedeGuardar(): boolean {
        return !this.guardando && !this.repartiendo && !this.repartiendoMascota && !this.eligiendoMascota && !this.faltaRepartirRangos
            && this.cambios.length > 0 && this.pendientes.length === 0
            && !faltanPo(this.costeDeLaMascotaNueva('familiar'), saldoEnPo(this.pj), this.poPagadasPorOtro);
    }

    /** «Le faltan 60 po.» (el familiar que añade), junto al botón del pie. */
    get leFaltanPo(): string {
        return textoLeFaltanPo(this.costeDeLaMascotaNueva('familiar'), this.pj, this.poPagadasPorOtro);
    }

    /** Lo que cuesta la mascota que añade (`app-coste-al-adquirir`), o `null` si no cuesta po. */
    costeDeLaMascotaNueva(tipo: TipoDeMascota): { px: number; po: number; } | null {
        const po = this.poDeLaMascotaNueva(tipo);
        return po > 0 ? { px: 0, po } : null;
    }

    /**
     * Lo que cuesta la mascota que se añade (`poAlCorregir` de la API; E4 de la revisión del máster de la 8m): el familiar,
     * las po de su aptitud si la clase que lo da lo ganó en una subida; si venía del alta, nada. Sin añadirla, 0.
     */
    poDeLaMascotaNueva(tipo: TipoDeMascota): number {
        return this.mascotasNuevas[tipo] ? costeDeLaMascota(this.costesDeLasMascotas, tipo)?.poAlCorregir ?? 0 : 0;
    }

    precio(valor: number): string {
        return textoPrecio(valor);
    }

    nombreAlineamiento(id: number): string {
        return this.alineamientos.find((a) => toInt(a.Id) === toInt(id))?.Nombre ?? '—';
    }

    nombreDeidad(id: number): string {
        return toInt(id) > 0 ? this.deidades.find((d) => toInt(d.Id) === toInt(id))?.Nombre ?? `#${id}` : 'ninguna';
    }

    // --- Carga -------------------------------------------------------------------------------------------------------

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden corregir la ficha.',
                sinSesion: 'Para corregir la ficha hace falta una sesión abierta: ábrela o reabre la última desde el historial.',
            }, { deCualquierTipo: true });
            if (!leida)
                return;
            const { historial, cargada: { sesion, entrada, pj } } = leida;
            this.sesion = sesion;
            this.entrada = entrada;
            this.pj = pj;
            this.mascotasPerdidas = new Set((leida.cargada.mascotasPerdidas ?? []).map((m) => m.mascota));
            this.costesDeLasMascotas = leida.cargada.mascotas ?? [];
            this.rolActor = historial.rolActor ?? null;
            this.puedeLoDelMaster = historial.rolActor === 'master' || toInt(entrada.personaje?.campana?.id) <= 0;
            const [alineamientos, deidades] = await Promise.all([
                this.motor.primero(this.alineamientoSvc.getAlineamientosBasicosCatalogo()),
                this.motor.primero(this.deidadSvc.getDeidades()),
            ]);
            this.alineamientos = (alineamientos ?? []).filter((a) => toInt(a?.Id) > 0);
            this.deidades = deidades ?? [];
            await this.hidratar();
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se ha podido preparar la corrección.');
        } finally {
            this.cargando = false;
        }
        void this.irAlDestino();
    }

    /** Lleva a su destino (`destino`), una vez cargada: la tarjeta, con el foco, y su selector abierto. */
    private async irAlDestino(): Promise<void> {
        const destino = this.destinoPendiente;
        this.destinoPendiente = null;
        if (destino !== 'dominiosRaciales' || this.error || !this.dominiosRacialesAElegir || this.destruido)
            return;
        // La tarjeta se pinta ya, al acabar la carga, para llevarle el foco.
        this.cdr.detectChanges();
        const tarjeta = this.tarjetaDominiosRaciales?.nativeElement;
        tarjeta?.scrollIntoView({ block: 'start' });
        tarjeta?.focus({ preventScroll: true });
        await this.elegirDominiosRaciales();
    }

    private async hidratar(): Promise<void> {
        const entrada = this.entrada!;
        await this.motor.hidratar(this.svc, this.pj!, entrada);
        this.base = this.svc.getBaseCaracteristicas();
        this.caracteristicas.forEach(([, key]) => this.finalesAntes[key] = this.final(key));
        this.cuerpoAntes = this.motor.cuerpoDelMotor(this.svc, entrada);
        this.modIntAntes = toInt(this.svc.PersonajeCreacion.ModInteligencia);
        this.modIntDelReparto = null;
        this.pasosRangos = [];
        this.pasoRangos = null;
        this.rangosRepartidos = false;
        this.mascotasNuevas = {};
        this.repartiendoMascota = null;
        const decisiones = entrada.decisionesHomebrew ?? [];
        this.mantenidas = new Set(decisiones.filter((d) => d.tipo === 'requisitos_dote').map((d) => toInt(d.idElemento)));
        this.reglasDeAntes = new Set(decisiones.map((d) => d.tipo === 'alineamiento_clase' ? `clase:${toInt(d.idElemento)}`
            : d.tipo === 'alineamiento_raza' ? 'raza' : d.tipo.startsWith('edad_') ? 'edad' : d.tipo === 'altura_fuera_de_rango' ? 'altura' : d.tipo === 'peso_fuera_de_rango' ? 'peso' : ''));
        this.reglasMantenidas = new Set();
        this.idAlineamiento = toInt(entrada.personaje?.idAlineamiento);
        this.idDeidad = toInt(entrada.personaje?.deidad);
        this.fuentesDeAntes = this.fuentesHomebrewDeLaFicha();
        this.edad = toInt(entrada.personaje?.edad);
        this.altura = toNumber(entrada.personaje?.altura);
        this.peso = toNumber(entrada.personaje?.peso);
        this.dotes = this.svc.dotesDelPersonaje()
            .map((d) => {
                const idDote = toInt(d?.Dote?.Id);
                const idExtra = toInt(d?.Contexto?.Id_extra);
                return {
                    idDote, idExtra, origen: `${(d?.Contexto as any)?.Origen ?? ''}`, nombre: `${d?.Dote?.Nombre ?? ''}`,
                    extra: idExtra > 0 ? `${d?.Contexto?.Extra ?? ''}` : '', quitada: false,
                    indiceNivel: this.svc.indiceNivelDeLaDote(idDote, idExtra), sustituta: null,
                };
            })
            .filter((d) => d.idDote > 0);
        this.huecosEpicos = this.svc.huecosEpicosLibres().map((h) => ({ indiceNivel: h.indiceNivel, origen: h.origen, elegida: null }));
        const s: any = this.svc;
        const nombre = (lista: ReadonlyArray<{ Id?: number; Nombre?: string; }> | undefined, id: number) =>
            (lista ?? []).find((x) => toInt(x?.Id) === toInt(id))?.Nombre ?? `#${id}`;
        this.idiomas = (entrada.colecciones?.idiomas ?? []).map((i) => ({
            id: toInt(i.idIdioma), idClase: null, nombre: nombre(this.svc.EstadoFlujo.ventajas.catalogoIdiomas as any, toInt(i.idIdioma)), quitado: false,
        }));
        this.conjuros = (entrada.colecciones?.conjurosConocidos ?? []).filter((c) => !c.copiado).map((c) => {
            const idClase = toInt(c.idClase) > 0 ? toInt(c.idClase) : null;
            const clase = idClase ? ` (${nombre(s.catalogoClases, idClase).toLowerCase()})` : '';
            return { id: toInt(c.idConjuro), idClase, nombre: `${nombre(this.svc.CatalogoConjuros, toInt(c.idConjuro))}${clase}`, quitado: false };
        });
        this.conjurosAdicionales = this.svc.huecosDeConjurosAdicionales();
        this.adicionalesAntes = JSON.stringify(seleccionesDeLosHuecos(this.conjurosAdicionales));
        const directas = competenciasDirectasDeLaEntrada(entrada);
        this.competencias = COMPETENCIAS_DIRECTAS.flatMap(({ clave }) => directas[clave].map((c) => ({
            ...c, clave, nombre: nombre((this.pj as any)?.[clave], c.id), quitada: false, nueva: false,
        })));
        this.elegirTipoCompetencia(this.tipoCompetenciaNueva);
        this.tiradas = (entrada.niveles ?? []).flatMap((n, indice) => {
            const clase = this.svc.claseDelCatalogo(toInt(n.idClase));
            // Las de su clase, o las de una plantilla suya que actualiza los DG (el vampiro, d12), como en la subida.
            const caras = this.svc.carasDadoGolpeDeClase(clase, toInt(n.nivelClase));
            if (!clase || caras < 1 || !daDgEnNivel(clase, toInt(n.nivelClase)))
                return [];
            const fila = {
                indice, etiqueta: etiquetaDelNivel(indice, clase.Nombre, n.nivelClase), caras,
                antes: toInt(n.pg?.tirada) > 0 ? toInt(n.pg?.tirada) : null, tirada: toInt(n.pg?.tirada) > 0 ? toInt(n.pg?.tirada) : null,
                maximo: !!n.pg?.maximo,
            };
            return [fila];
        });
        this.recalcular();
    }

    // --- La cascada ----------------------------------------------------------------------------------------------------

    /**
     * Con lo corregido: los PG (la Constitución retroactiva con las tiradas guardadas y las corregidas), las dotes que dejan
     * de cumplirse (cada una en su nivel) y las reglas que se saltan (el alineamiento de sus clases, la edad, la altura y
     * el peso).
     */
    private recalcular(): void {
        this.destinosAdicionales = this.conjurosAdicionales.length > 0 ? this.svc.destinosDeConjuroAdicional() : [];
        const tiradas: Record<number, number> = {};
        this.tiradas.filter((t) => t.tirada !== null && t.tirada !== t.antes).forEach((t) => tiradas[t.indice] = t.tirada!);
        this.pg = pgTrasCorreccion(this.entrada!, this.svc.nivelDeProgresionDe(this.pj), toInt(this.svc.PersonajeCreacion.ModConstitucion), tiradas);
        // Mantener una dote sin sus prerrequisitos vuelve homebrew la ficha: solo si la campaña admite homebrew (la regla de la
        // API, `requisitos_dote_no_permitido_campana`); si no, solo se puede quitar. Las que ya mantenía siguen.
        const dejaMantenerDotes = campanaDejaMantenerDoteSinPrerrequisitos(this.politica);
        // Las que ya conservaba sin sus prerrequisitos (perdidos en juego, `sinPrerrequisitos`) no se deciden otra vez: siguen
        // marcadas o, si lo corregido se los devuelve, vuelven a valer (dictamen de la fase 1, B19 (4)).
        const sinEllos = this.svc.dotesSinSusPrerrequisitos();
        const guardadas: any[] = this.entrada?.colecciones?.dotes ?? [];
        const marcadas = new Set(guardadas.filter((d) => d?.sinPrerrequisitos).map((d) => claveDeDote(d.idDote, d.idExtra)));
        // Las que solo fallan por una aptitud perdida por una ex clase, tampoco: quedan marcadas (tanda 8g, dictamen A).
        const porPerdidas = this.svc.dotesSinPrerrequisitosPorAptitudesPerdidas();
        // Y las que piden una de esas (o una que conservaba sin ellos y aún no los cumple): caen con ellas y quedan marcadas
        // también (tanda 8h, E9; la API las marca igual al guardar).
        const raices = [...this.svc.marcadasDelCuerpoQueSiguen(guardadas, sinEllos), ...porPerdidas];
        const caen = new Set(this.svc.dotesQueCaenConEllas(raices).map((d) => claveDeDote(d.idDote, d.idExtra)));
        const enCadena = sinEllos.filter((d) => d.encadenada && caen.has(claveDeDote(d.idDote, d.idExtra)));
        const quedan = [...porPerdidas, ...enCadena];
        const deAptitudPerdida = new Set(quedan.map((d) => claveDeDote(d.idDote, d.idExtra)));
        this.quedanSinPrerrequisitos = quedan.filter((d) => !marcadas.has(claveDeDote(d.idDote, d.idExtra)))
            .map(({ idDote, idExtra, origen, nombre }) => ({ idDote, idExtra, origen, nombre,
                ...(enCadena.some((c) => c.idDote === idDote && c.idExtra === idExtra) ? { encadenada: true } : {}) }));
        this.rotas = sinEllos.filter((r) => !marcadas.has(claveDeDote(r.idDote, r.idExtra)) && !deAptitudPerdida.has(claveDeDote(r.idDote, r.idExtra))).map((r) => {
            const mantenida = this.mantenidas.has(r.idDote);
            return { ...r, mantenida, puedeMantener: mantenida || dejaMantenerDotes };
        });
        this.vuelvenAValer = dotesQueVuelvenACumplir(guardadas, sinEllos).map((d) => ({
            ...d, nombre: this.dotes.find((f) => f.idDote === d.idDote && f.idExtra === d.idExtra)?.nombre ?? `${d.idDote}`,
        }));
        this.avisos = [];
        this.reglas = this.reglasSaltadas();
    }

    /**
     * La política de la campaña sobre lo que se corrige (`politicaCompra` de la ficha), como la comprueba la API: `null`
     * sin campaña, en un PNJ (la API no se la da) o si corrige el máster, que se la salta con aviso (`reglasIgnoradas`).
     */
    get politica(): CampaignPurchasePolicy | null {
        return this.rolActor === 'master' || this.entrada?.personaje?.tipo === 'pnj' ? null : this.pj?.PoliticaCompra ?? null;
    }

    /** El aviso del máster que corrige un personaje de su campaña: se salta su política, y se le dirá qué ignora. */
    get avisoDelMaster(): string {
        return this.rolActor === 'master' && this.pj?.PoliticaCompra
            ? 'Como máster, tu corrección no tiene que seguir la política de homebrew y alineamiento de tu campaña: al guardar te diremos qué reglas se salta.'
            : '';
    }

    /** Solo lo que se ha corregido: lo que ya tenía la ficha al cargarla no se vuelve a juzgar aquí. */
    private reglasSaltadas(): ReglaSaltada[] {
        const reglas: ReglaSaltada[] = [];
        const p = this.entrada!.personaje;
        const alineamiento = this.nombreAlineamiento(this.idAlineamiento);
        const alineamientoAntes = this.nombreAlineamiento(toInt(p.idAlineamiento));
        const deidad = this.deidades.find((d) => toInt(d.Id) === this.idDeidad) ?? null;
        const deidadAntes = this.deidades.find((d) => toInt(d.Id) === toInt(p.deidad)) ?? null;
        const cambiaAlineamiento = this.idAlineamiento !== toInt(p.idAlineamiento) || this.idDeidad !== toInt(p.deidad);
        const dejaSaltarAlineamiento = campanaDejaSaltarAlineamiento(this.politica);
        const sinCampana = 'la campaña no deja saltarse las restricciones de alineamiento';
        // Las que cayeron en juego y no han expiado (`ex.necesitaExpiacion` de la ficha): ni cumpliendo vuelven.
        const caidas = new Set((this.pj?.desgloseClases ?? []).filter((c) => c?.Ex?.Necesita_expiacion === true)
            .map((c) => toInt(c.Id)));
        if (cambiaAlineamiento)
            (this.pj?.desgloseClases ?? []).filter((c) => c?.Ex?.Necesita_expiacion === true).forEach((c) =>
                this.avisos.push(`${c.Ex!.Nombre}: cayó y solo la recupera una expiación; corregir su alineamiento o su deidad no se la devuelve.`));
        (cambiaAlineamiento ? this.entrada?.colecciones?.clases ?? [] : []).forEach((c) => {
            const clase = this.svc.claseDelCatalogo(toInt(c.idClase));
            const evaluacion = evaluarAlineamientoClase(clase, { alineamiento, deidad });
            if (!clase || !evaluacion.estricta)
                return;
            const clave = `clase:${toInt(clase.Id)}`;
            // Una ex clase (ya incumplía y no se mantuvo como homebrew: el paladín que se volvió vampiro, o una que cayó en
            // juego y no ha expiado, `Ex.Necesita_expiacion`) sigue ex: una corrección no le devuelve lo que perdió (dictamen
            // del máster de Rol; la API lo rechaza con `clase_ex`).
            if (!this.reglasDeAntes.has(clave) && (caidas.has(toInt(clase.Id))
                || evaluarAlineamientoClase(clase, { alineamiento: alineamientoAntes, deidad: deidadAntes }).estricta)) {
                this.avisos.push(`${nombreExClase(clase.Nombre)}: sigue sin poder subir de nivel en esta clase, y una corrección no le devuelve lo que perdió.`);
                return;
            }
            const puede = this.puedeLoDelMaster && dejaSaltarAlineamiento;
            reglas.push({
                clave, tipo: 'clase', idClase: toInt(clase.Id), nombre: `${clase.Nombre} con su alineamiento`,
                razones: evaluacion.incumple, puedeMantener: puede, mantenida: false,
                motivoNoMantener: puede ? undefined : this.puedeLoDelMaster ? sinCampana : 'solo el máster puede mantenerla',
            });
        });
        const raza = this.svc.RazaSeleccionada;
        // El alineamiento de su raza, con la regla de la creación (`alineamiento-raza.ts`): una regla dura se quita o se
        // mantiene como homebrew (`alineamiento_raza`); un aviso solo se enseña. Solo si lo corregido lo provoca.
        if (this.idAlineamiento !== toInt(p.idAlineamiento)) {
            const conflicto = evaluarAlineamientoRaza(raza?.Alineamiento, alineamiento);
            const antes = evaluarAlineamientoRaza(raza?.Alineamiento, alineamientoAntes);
            if (conflicto?.severidad === 'hard' && antes?.severidad !== 'hard')
                reglas.push({
                    clave: 'raza', tipo: 'raza', nombre: `${raza?.Nombre ?? 'Su raza'} con su alineamiento`,
                    razones: [`Su raza exige ${conflicto.requerido.toLowerCase()}`], puedeMantener: dejaSaltarAlineamiento,
                    mantenida: false, motivoNoMantener: dejaSaltarAlineamiento ? undefined : sinCampana,
                });
            else if (conflicto?.severidad === 'soft')
                this.avisos.push(`${raza?.Nombre ?? 'Su raza'} suele ser ${conflicto.requerido.toLowerCase()}: un caso muy inusual, pero no homebrew.`);
        }
        // La edad, la altura y el peso, contra las de su cuerpo.
        const cuerpo = this.svc.razaDelCuerpo;
        const grupo = this.svc.clasePrimerNivel()?.Grupo_edad_inicial;
        if (this.edad !== toInt(p.edad) && comoSaleLaEdadDelManual(this.edad, cuerpo, grupo))
            reglas.push({ clave: 'edad', tipo: 'edad', nombre: `La edad ${this.edad}`, puedeMantener: true, mantenida: false,
                razones: [motivoEdadFueraDelManual(this.edad, cuerpo, grupo, this.svc.clasePrimerNivel()?.Nombre)] });
        if (this.altura !== toNumber(p.altura) && alturaFueraDeRango(this.altura, cuerpo))
            reglas.push({ clave: 'altura', tipo: 'altura', nombre: `La altura ${this.altura} m`, puedeMantener: true, mantenida: false,
                razones: [`Fuera del rango de su raza (${this.rangoAltura})`] });
        if (this.peso !== toNumber(p.peso) && pesoFueraDeRango(this.peso, cuerpo))
            reglas.push({ clave: 'peso', tipo: 'peso', nombre: `El peso ${this.peso} kg`, puedeMantener: true, mantenida: false,
                razones: [`Fuera del rango de su raza (${this.rangoPeso})`] });
        return reglas.map((r) => ({
            ...r,
            puedeMantener: r.puedeMantener || this.reglasDeAntes.has(r.clave),
            mantenida: this.reglasDeAntes.has(r.clave) || (this.reglasMantenidas.has(r.clave) && r.puedeMantener),
        }));
    }

    cambiarBase(key: Caracteristica, valor: number): void {
        if (!this.puedeLoDelMaster)
            return;
        this.svc.corregirBaseCaracteristica(key, valor);
        this.base = this.svc.getBaseCaracteristicas();
        this.recalcular();
    }

    cambiarEdad(valor: number): void {
        if (!this.puedeLoDelMaster)
            return;
        this.edad = Math.max(0, toInt(valor));
        this.svc.corregirEdad(this.edad);
        this.recalcular();
    }

    cambiarMedidas(): void {
        this.altura = Math.max(0, toNumber(this.altura));
        this.peso = Math.max(0, toNumber(this.peso));
        this.recalcular();
    }

    cambiarAlineamiento(): void {
        this.svc.PersonajeCreacion.Alineamiento = this.nombreAlineamiento(this.idAlineamiento);
        this.svc.PersonajeCreacion.Deidad = this.idDeidad > 0 ? this.nombreDeidad(this.idDeidad) : this.svc.PersonajeCreacion.Deidad;
        this.recalcular();
        this.revisarDominiosRaciales();
    }

    /**
     * Las deidades que se pueden elegir: las oficiales, y las homebrew si la ficha ya lo es y la campaña admite homebrew
     * (o la que tiene); de un manual que admite su campaña.
     */
    get deidadesElegibles(): DeidadDetalle[] {
        const conHomebrew = ofreceHomebrewALaFicha(this.pj?.Oficial, this.politica);
        const actual = toInt(this.entrada?.personaje?.deidad);
        return this.deidades.filter((d) => toInt(d.Id) === actual
            || (this.svc.ManualesDeLaCampana?.ofrece(d) !== false && (d.Oficial !== false || (conHomebrew && !this.superaLasFuentes('deidad', d, 'deidad'))) && !this.rompeDeidadTutelar(d)));
    }

    /**
     * Las fuentes homebrew de la ficha al cargarla (su raza, su raza base, su deidad, sus clases, sus subtipos y sus dotes;
     * `elementosHomebrewPersonaje`, la lista de la creación).
     */
    private fuentesHomebrewDeLaFicha(): Set<string> {
        const entrada = this.entrada;
        const clases = (entrada?.colecciones?.clases ?? []).map((c) => this.svc.claseDelCatalogo(toInt(c.idClase)))
            .filter((clase): clase is NonNullable<typeof clase> => !!clase);
        const deidad = this.deidades.find((d) => toInt(d.Id) === toInt(entrada?.personaje?.deidad)) ?? null;
        const elementos = elementosHomebrewPersonaje(this.svc.PersonajeCreacion, {
            raza: this.svc.RazaSeleccionada, razaBase: this.svc.RazaBaseSeleccionadaCompleta, deidad, clases,
            subtipos: this.svc.subtiposDelPersonajeEnElCatalogo(),
        });
        return new Set(fuentesHomebrewDeCampana(elementos).map((fuente) => fuente.key));
    }

    /**
     * Si con «hasta N fuentes» en la campaña (`modoHomebrewDeCampana`, `limited`) un elemento homebrew sería una fuente de
     * más: no es de las que ya usa la ficha ni de las que añade lo corregido (`sinContar`: la elección que se está
     * cambiando, la deidad o una dote sustituta), y ya hay N. La misma cuenta que la API (`limite_fuentes_homebrew`).
     */
    private superaLasFuentes(familia: FamiliaHomebrew, elemento: ConOficial | null | undefined, sinContar: 'deidad' | number): boolean {
        if (modoHomebrewDeCampana(this.politica) !== 'limited')
            return false;
        const clave = claveFuenteHomebrewDe(familia, elemento);
        if (!clave || this.fuentesDeAntes.has(clave))
            return false;
        const nuevas = new Set<string>();
        const deidad = this.idDeidad !== toInt(this.entrada?.personaje?.deidad) && sinContar !== 'deidad'
            ? this.deidades.find((d) => toInt(d.Id) === this.idDeidad) : null;
        const deLaDeidad = claveFuenteHomebrewDe('deidad', deidad);
        if (deLaDeidad && !this.fuentesDeAntes.has(deLaDeidad))
            nuevas.add(deLaDeidad);
        this.dotes.filter((d) => d.sustituta && d.idDote !== sinContar).forEach((d) => {
            const dote = this.svc.doteDelCatalogo(d.sustituta!.idDote);
            const deLaDote = claveFuenteHomebrewDe('dote', dote);
            if (deLaDote && !this.fuentesDeAntes.has(deLaDote))
                nuevas.add(deLaDote);
        });
        if (nuevas.has(clave))
            return false;
        return this.fuentesDeAntes.size + nuevas.size >= (maximoFuentesHomebrew(this.politica?.maxFuentesHomebrewGeneralesPorPersonaje) ?? 0);
    }

    /** «Sin deidad», si ninguna de sus clases pide una deidad tutelar (o si ya no la tenía). */
    get sinDeidadElegible(): boolean {
        return toInt(this.entrada?.personaje?.deidad) <= 0 || !this.rompeDeidadTutelar(null);
    }

    /**
     * La deidad tutelar que piden sus clases (`Prerrequisitos.deidad`: la Hoja brillante de Heironeous), con la frase de la
     * API: una corrección no puede quitársela (la API: `409 cambio_rompe_prerrequisito`). Vacío si ninguna la pide.
     */
    get deidadesTutelares(): string[] {
        return (this.entrada?.colecciones?.clases ?? []).flatMap((c) => {
            const clase = this.svc.claseDelCatalogo(toInt(c.idClase));
            return (clase?.Prerrequisitos?.deidad ?? []).map((item) => `${clase?.Nombre}: ${frasePrerrequisito('deidad', item)}`);
        });
    }

    /** Si con esa deidad (o sin ninguna) alguna de sus clases deja de tener su deidad tutelar. */
    private rompeDeidadTutelar(deidad: DeidadDetalle | null): boolean {
        const suya = deidad ? { id: toInt(deidad.Id), nombre: `${deidad.Nombre ?? ''}`, idArma: toInt(deidad.Arma?.Id) || null } : null;
        const dotes = this.entrada?.colecciones?.dotes ?? [];
        return (this.entrada?.colecciones?.clases ?? []).some((c) => {
            const clase = this.svc.claseDelCatalogo(toInt(c.idClase));
            return incumpleDeidadTutelar(clase, suya).length > 0 || incumpleArmaDeSuDeidad(clase, suya, dotes).length > 0;
        });
    }

    cambiarTirada(fila: FilaTirada, valor: number): void {
        if (!this.puedeLoDelMaster || fila.maximo || fila.antes === null)
            return;
        fila.tirada = Math.min(fila.caras, Math.max(1, toInt(valor)));
        this.recalcular();
    }

    quitarDote(fila: FilaDote | DoteRota): void {
        const dote = this.dotes.find((d) => !d.quitada && d.idDote === fila.idDote && d.idExtra === fila.idExtra && d.origen === fila.origen);
        if (!dote || !this.svc.quitarDoteDeLaFicha(dote.idDote, dote.idExtra, dote.origen))
            return;
        dote.quitada = true;
        this.mantenidas.delete(dote.idDote);
        this.recalcular();
    }

    /** Elige otra dote en el hueco de la quitada, con el selector de dotes de la creación y los prerrequisitos de su nivel. */
    async elegirOtraDote(fila: FilaDote): Promise<void> {
        if (!fila.quitada || fila.sustituta)
            return;
        const pendiente = this.svc.registrarDoteEnLugarDe(fila, fila.indiceNivel);
        // «Omitir» deja el hueco vacío: la dote se quita sin otra en su lugar.
        const elegida = await elegirDoteEnElHueco(this.svc, this.selectores, pendiente, `Otra dote en lugar de ${fila.nombre}`,
            this.candidatosDeLaCampana(pendiente, fila.idDote));
        if (!elegida)
            return;
        fila.sustituta = { ...elegida, hueco: huecoDeLaFuente(pendiente.fuente) ?? null };
        this.recalcular();
    }

    /** Elige la dote adicional épica de un hueco libre, con su lista y los prerrequisitos de su nivel. */
    async elegirDoteEpica(hueco: HuecoEpicoLibre): Promise<void> {
        if (hueco.elegida)
            return;
        const pendiente = this.svc.registrarDoteEpicaEnHuecoLibre(hueco.indiceNivel);
        if (!pendiente)
            return;
        const elegida = await elegirDoteEnElHueco(this.svc, this.selectores, pendiente, `Dote adicional épica (${hueco.origen})`,
            this.candidatosDeLaCampana(pendiente, 0));
        if (!elegida)
            return;
        hueco.elegida = { ...elegida, hueco: 'epica', origen: `${pendiente.origenFijo ?? hueco.origen}` };
        this.recalcular();
    }

    /**
     * Las candidatas del pendiente que admite la campaña: sin homebrew (salvo el máster o un PNJ), solo las oficiales, que
     * una homebrew la rechazaría la API; con «hasta N fuentes», tampoco las de una fuente de más (la API:
     * `limite_fuentes_homebrew`). `idQuitada`, la dote que deja el hueco (0 si es libre).
     */
    private candidatosDeLaCampana(pendiente: DotePendienteState, idQuitada: number): DoteSelectorCandidato[] {
        const sinHomebrew = modoHomebrewDeCampana(this.politica) === 'forbidden';
        return this.svc.obtenerCandidatosDotePendiente(pendiente.id)
            .filter((c) => c.dote?.Oficial !== false || (!sinHomebrew && !this.superaLasFuentes('dote', c.dote, idQuitada)));
    }

    mantener(rota: DoteRota | ReglaSaltada): void {
        if (!rota.puedeMantener)
            return;
        if ('idDote' in rota)
            this.mantenidas.add(rota.idDote);
        else
            this.reglasMantenidas.add(rota.clave);
        rota.mantenida = true;
    }

    /** Vuelve al valor de antes lo que salta una regla (el alineamiento y la deidad, la edad, la altura o el peso). */
    deshacerRegla(regla: ReglaSaltada): void {
        const p = this.entrada!.personaje;
        if (regla.tipo === 'clase' || regla.tipo === 'raza') {
            this.idAlineamiento = toInt(p.idAlineamiento);
            this.idDeidad = toInt(p.deidad);
            this.cambiarAlineamiento();
            return;
        }
        if (regla.tipo === 'edad') {
            this.cambiarEdad(toInt(p.edad));
            return;
        }
        if (regla.tipo === 'altura')
            this.altura = toNumber(p.altura);
        else
            this.peso = toNumber(p.peso);
        this.cambiarMedidas();
    }

    quitar(fila: FilaQuitable): void {
        fila.quitado = true;
    }

    // --- Los rangos, nivel a nivel -------------------------------------------------------------------------------------

    /** Empieza el reparto de los rangos de todos sus niveles, con la Inteligencia corregida (la corrección es retroactiva). */
    repartirRangos(): void {
        if (this.repartiendoMascota)
            return;
        this.pasosRangos = this.svc.pasosDelRepartoDeRangos();
        this.svc.empezarRepartoDeRangos();
        this.rangosRepartidos = false;
        this.pasoRangos = -1;
        this.siguientePasoRangos();
    }

    /** Cierra el paso abierto (si se puede) y abre el siguiente que da puntos; tras el último, el reparto queda hecho. */
    siguientePasoRangos(): void {
        if (this.pasoRangos === null)
            return;
        if (this.pasoRangos >= 0 && this.svc.EstadoFlujo.habilidades.activa) {
            if (!this.svc.puedeCerrarDistribucionHabilidades())
                return;
            this.svc.cerrarDistribucionHabilidades();
        }
        for (let i = this.pasoRangos + 1; i < this.pasosRangos.length; i++) {
            if (this.svc.abrirPasoDelRepartoDeRangos(this.pasosRangos[i])) {
                this.pasoRangos = i;
                return;
            }
            if (this.svc.EstadoFlujo.habilidades.activa)
                this.svc.cerrarDistribucionHabilidades();
        }
        this.pasoRangos = null;
        this.rangosRepartidos = true;
        this.modIntDelReparto = toInt(this.svc.PersonajeCreacion.ModInteligencia);
        this.recalcular();
    }

    get puedeSeguirRangos(): boolean {
        return this.svc.puedeCerrarDistribucionHabilidades();
    }

    // --- Las mascotas que no tiene --------------------------------------------------------------------------------------

    /**
     * Los textos de la mascota de ese tipo si alguna clase le da una y la ficha no la tiene (ni una perdida que siga
     * perdida, que se reemplaza desde la sesión con su plazo), o si se está añadiendo: su nombre, el verbo de obtenerla y la
     * cita de la aptitud. `null` si no hay ninguna que añadir.
     */
    textosDeMascota(tipo: TipoDeMascota): TextosMascotaEnLaSesion | null {
        const estado = this.svc.getEstadoCuposDeLaMascota(tipo);
        const libre = !this.entrada?.[tipo] && !this.mascotasPerdidas.has(tipo) && toInt(estado.cuposDisponibles) > 0;
        return libre || this.mascotasNuevas[tipo] ? textosDeLaMascota(tipo, estado.fuentesMascota) : null;
    }

    /** Las mascotas que se pueden añadir (o que se están añadiendo), con sus textos: una tarjeta cada una. */
    get mascotasQueAnadir(): Array<{ tipo: TipoDeMascota; textos: TextosMascotaEnLaSesion; }> {
        return this.tiposDeMascota
            .map((tipo) => ({ tipo, textos: this.textosDeMascota(tipo) }))
            .filter((m): m is { tipo: TipoDeMascota; textos: TextosMascotaEnLaSesion; } => m.textos !== null);
    }

    porTipo(_: number, mascota: { tipo: TipoDeMascota; }): TipoDeMascota {
        return mascota.tipo;
    }

    /**
     * Añade la mascota que no tiene (la ficha se quedó sin ella): el selector de la sesión (el del compañero, a su nivel; el
     * de la montura, a su nivel efectivo de ahora) y lo que elige con sus DG adicionales (sus rangos, sus mejoras y sus
     * dotes), como al obtenerla desde la sesión.
     */
    async anadirMascota(tipo: TipoDeMascota): Promise<void> {
        if (this.eligiendoMascota || this.repartiendoMascota || this.mascotasNuevas[tipo] || this.repartiendo || !this.textosDeMascota(tipo))
            return;
        this.eligiendoMascota = true;
        this.error = '';
        try {
            const monstruos = await firstValueFrom(this.monstruoSvc.getMonstruosMascota(tipo));
            if (!this.cuenta.sigue())
                return;
            const nombre = await obtenerLaMascotaEnElSelector(this.svc, this.selectores, tipo, {
                monstruos: monstruos ?? [], homebrew: this.pj?.Oficial === false, alineamiento: `${this.pj?.Alineamiento ?? ''}`.trim(),
                limite: await this.motor.limiteDeSusMascotas(this.svc, tipo),
            });
            if (nombre === null)
                return;
            this.mascotasNuevas = { ...this.mascotasNuevas, [tipo]: nombre };
            this.repartiendoMascota = await empezarLoQueEligeConSusDg(this.svc, this.selectores, tipo);
            if (this.repartiendoMascota)
                return;
            this.recalcular();
        } catch (error: any) {
            this.error = mensajeDeError(error, `No se ha podido añadir ${TEXTOS_MASCOTA[tipo].queConArticulo}.`);
        } finally {
            this.eligiendoMascota = false;
        }
    }

    /** Cierra el reparto de los rangos de la mascota (el compañero o la montura) y elige sus mejoras y sus dotes. */
    async cerrarRangosDeLaMascota(): Promise<void> {
        const tipo = this.repartiendoMascota;
        if (!tipo || !this.svc.puedeCerrarDistribucionHabilidades())
            return;
        this.svc.cerrarDistribucionHabilidades();
        this.repartiendoMascota = null;
        this.eligiendoMascota = true;
        try {
            await resolverLoQueEligeElCompanero(this.svc, this.selectores, tipo);
        } finally {
            this.eligiendoMascota = false;
        }
        this.recalcular();
    }

    /** Quita la mascota que se ha añadido (y lo que daba al amo, con lo que eligió con sus DG). */
    quitarMascotaNueva(tipo: TipoDeMascota): void {
        if (!this.mascotasNuevas[tipo] || this.repartiendoMascota || this.eligiendoMascota)
            return;
        this.svc.quitarMascota(tipo);
        if (tipo === 'familiar')
            this.poPagadasPorOtro = false;
        const { [tipo]: _, ...quedan } = this.mascotasNuevas;
        this.mascotasNuevas = quedan;
        this.recalcular();
    }

    // --- El guardado ---------------------------------------------------------------------------------------------------

    /** Las decisiones homebrew que dependen de lo corregido, vueltas a calcular (solo las de lo que cambia). */
    private decisionesRecalculadas(): CambiosCorreccion['decisionesRecalculadas'] {
        const p = this.entrada!.personaje;
        const tipos: string[] = [];
        const mantenida = (clave: string) => this.reglas.some((r) => r.clave === clave && r.mantenida);
        const estado: Parameters<typeof decisionesHomebrewPersonaje>[0] = { idRaza: toInt(p.idRaza) } as any;
        if (this.idAlineamiento !== toInt(p.idAlineamiento) || this.idDeidad !== toInt(p.deidad)) {
            // `alineamiento_deidad` (el personaje frente a su deidad) ya no lo da la creación: la deidad solo limita a las
            // clases con esa regla (`Alineamiento_deidad`, el clérigo y el cruzado divino), que van en `alineamiento_clase`.
            // Una decisión vieja de ese tipo deja de valer al corregir el alineamiento o la deidad.
            tipos.push('alineamiento_clase', 'alineamiento_deidad');
            // Las mantenidas (también las que ya lo estaban y siguen sin cumplirse); las ex no: siguen ex.
            estado.clasesConAlineamientoSaltado = this.reglas.filter((r) => r.tipo === 'clase' && r.mantenida).map((r) => toInt(r.idClase));
        }
        if (this.idAlineamiento !== toInt(p.idAlineamiento)) {
            tipos.push('alineamiento_raza');
            estado.alineamientoRaza = mantenida('raza')
                || (this.reglasDeAntes.has('raza') && evaluarAlineamientoRaza(this.svc.RazaSeleccionada?.Alineamiento,
                    this.nombreAlineamiento(this.idAlineamiento))?.severidad === 'hard');
        }
        if (this.edad !== toInt(p.edad)) {
            tipos.push('edad_menor_que_la_mayoria', 'edad_menor_que_la_inicial', 'edad_mayor_que_la_maxima');
            if (mantenida('edad')) {
                estado.edad = comoSaleLaEdadDelManual(this.edad, this.svc.razaDelCuerpo, this.svc.clasePrimerNivel()?.Grupo_edad_inicial);
                estado.idClasePrimerNivel = toInt(this.svc.clasePrimerNivel()?.Id);
            }
        }
        if (this.altura !== toNumber(p.altura)) {
            tipos.push('altura_fuera_de_rango');
            estado.alturaFueraDeRango = mantenida('altura');
        }
        if (this.peso !== toNumber(p.peso)) {
            tipos.push('peso_fuera_de_rango');
            estado.pesoFueraDeRango = mantenida('peso');
        }
        return tipos.length > 0 ? { tipos, decisiones: decisionesHomebrewPersonaje(estado) as DecisionHomebrew[] } : null;
    }

    private cambiosParaGuardar(): CambiosCorreccion {
        const caracteristicas: Partial<Record<Caracteristica, number>> = {};
        this.caracteristicas.forEach(([, key]) => caracteristicas[key] = this.final(key) - toInt(this.finalesAntes[key]));
        const p = this.entrada!.personaje;
        const personaje: CambiosCorreccion['personaje'] = {};
        if (this.idAlineamiento !== toInt(p.idAlineamiento))
            personaje.idAlineamiento = this.idAlineamiento;
        if (this.idDeidad !== toInt(p.deidad))
            personaje.deidad = this.idDeidad;
        if (this.edad !== toInt(p.edad))
            personaje.edad = this.edad;
        if (this.altura !== toNumber(p.altura))
            personaje.altura = this.altura;
        if (this.peso !== toNumber(p.peso))
            personaje.peso = this.peso;
        const tiradasPg: Record<number, number> = {};
        this.tiradas.filter((t) => t.tirada !== null && t.tirada !== t.antes).forEach((t) => tiradasPg[t.indice] = t.tirada!);
        const porNivel: PersonajeCreateNivelEleccionDto[][] = this.svc.getOrdenNiveles().map((n) => n.elecciones.filter((e) => e.tipo === 'rangos'));
        return {
            caracteristicas,
            puntosGolpe: this.pg?.total ?? null,
            dotesQuitadas: this.dotes.filter((d) => d.quitada).map(({ idDote, idExtra, origen }) => ({ idDote, idExtra, origen })),
            dotesNuevas: [
                ...this.dotes.filter((d) => d.quitada && d.sustituta).map((d) => ({
                    idDote: d.sustituta!.idDote, idExtra: d.sustituta!.idExtra, origen: d.origen, indiceNivel: d.indiceNivel, hueco: d.sustituta!.hueco,
                })),
                ...this.huecosEpicos.filter((h) => h.elegida).map((h) => ({
                    idDote: h.elegida!.idDote, idExtra: h.elegida!.idExtra, origen: h.elegida!.origen, indiceNivel: h.indiceNivel, hueco: h.elegida!.hueco,
                })),
            ],
            dotesMantenidas: this.rotas.filter((r) => r.mantenida).map((r) => r.idDote),
            idiomasQuitados: this.idiomas.filter((i) => i.quitado).map((i) => i.id),
            conjurosQuitados: this.conjuros.filter((c) => c.quitado).map((c) => ({ idConjuro: c.id, idClase: c.idClase })),
            competenciasDirectas: this.competenciasQueCambian(),
            dominiosRaciales: this.dominiosRacialesNuevos,
            conjurosAdicionales: this.adicionalesNuevos,
            personaje,
            tiradasPg,
            rangos: this.rangosRepartidos && this.cuerpoAntes
                ? { antes: this.cuerpoAntes, despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!), porNivel }
                : null,
            // Lo que daban las dotes quitadas y lo que dan las que entran en su hueco (la API no lo recalcula).
            motor: this.cuerpoAntes ? { antes: this.cuerpoAntes, despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!) } : null,
            decisionesRecalculadas: this.decisionesRecalculadas(),
            ...this.mascotasParaGuardar(),
        };
    }

    /** Las mascotas que se añaden, como las deja el cuerpo del motor (`fichaDeLaCorreccion` las pone en la ficha). */
    private mascotasParaGuardar(): Pick<CambiosCorreccion, 'companero' | 'familiar' | 'montura'> {
        if (!this.tiposDeMascota.some((tipo) => this.mascotasNuevas[tipo]))
            return { companero: null, familiar: null, montura: null };
        const cuerpo = this.motor.cuerpoDelMotor(this.svc, this.entrada!);
        return {
            companero: this.mascotasNuevas.companero ? cuerpo.companero ?? null : null,
            familiar: this.mascotasNuevas.familiar ? cuerpo.familiar ?? null : null,
            montura: this.mascotasNuevas.montura ? cuerpo.montura ?? null : null,
        };
    }

    // --- Las competencias directas -------------------------------------------------------------------------------------

    /** Las que son de ese tipo y no se quitan (las nuevas incluidas). */
    competenciasDe(clave: ClaveCompetenciaDirecta): FilaCompetencia[] {
        return this.competencias.filter((c) => c.clave === clave && !c.quitada);
    }

    etiquetaCompetencia(clave: ClaveCompetenciaDirecta): string {
        return COMPETENCIAS_DIRECTAS.find((t) => t.clave === clave)?.etiqueta ?? '';
    }

    elegirTipoCompetencia(clave: ClaveCompetenciaDirecta): void {
        this.tipoCompetenciaNueva = clave;
        this.actualizarOpcionesCompetencia();
    }

    /** Las cambia quien corrige lo del máster (ninguna regla las da al jugador: no salen de su clase, su raza ni sus dotes). */
    anadirCompetencia(id: number): void {
        if (!this.puedeLoDelMaster)
            return;
        const clave = this.tipoCompetenciaNueva;
        const opcion = opcionesDeCatalogo(this.svc.catalogoDeCompetencias(clave)).find((o) => o.id === id);
        if (!opcion)
            return;
        const ya = this.competencias.find((c) => c.clave === clave && c.id === id);
        if (ya)
            ya.quitada = false;
        else
            this.competencias.push({ clave, id, origen: ORIGEN_COMPETENCIA_CORREGIDA, nombre: opcion.nombre, quitada: false, nueva: true });
        this.alCambiarCompetencias();
    }

    quitarCompetencia(fila: FilaCompetencia): void {
        if (!this.puedeLoDelMaster)
            return;
        if (fila.nueva)
            this.competencias = this.competencias.filter((c) => c !== fila);
        else
            fila.quitada = true;
        this.alCambiarCompetencias();
    }

    /** El motor con las que quedan (las comparan los prerrequisitos `competencia_*`) y la cascada otra vez. */
    private alCambiarCompetencias(): void {
        COMPETENCIAS_DIRECTAS.forEach(({ clave }) => {
            (this.svc.PersonajeCreacion as any)[clave] = this.competenciasDe(clave).map((c) => ({ Id: c.id, Nombre: c.nombre }));
        });
        this.actualizarOpcionesCompetencia();
        this.recalcular();
    }

    private actualizarOpcionesCompetencia(): void {
        const tiene = new Set(this.competenciasDe(this.tipoCompetenciaNueva).map((c) => c.id));
        this.opcionesCompetencia = opcionesDeCatalogo(this.svc.catalogoDeCompetencias(this.tipoCompetenciaNueva)).filter((o) => !tiene.has(o.id));
    }

    /** Las que quedan de cada tipo que cambia (para `fichaDeLaCorreccion`); las de los demás tipos, como estaban. */
    private competenciasQueCambian(): CambiosCorreccion['competenciasDirectas'] {
        const salida: CambiosCorreccion['competenciasDirectas'] = {};
        COMPETENCIAS_DIRECTAS.forEach(({ clave }) => {
            const deEste = this.competencias.filter((c) => c.clave === clave);
            if (deEste.some((c) => c.nueva || c.quitada))
                salida[clave] = deEste.filter((c) => !c.quitada).map(({ id, origen }) => ({ id, origen }));
        });
        return salida;
    }

    async guardar(): Promise<void> {
        if (!this.puedeGuardar || !this.sesion || !this.entrada)
            return;
        this.guardando = true;
        this.error = '';
        try {
            await this.sesionesSvc.corregirFicha(this.idPersonaje, {
                ficha: marcarDotesSinPrerrequisitos(fichaDeLaCorreccion(this.entrada, this.cambiosParaGuardar()), this.quedanSinPrerrequisitos, this.vuelvenAValer),
                version: this.sesion.version,
                ...(this.motivo.trim() ? { motivo: this.motivo.trim().slice(0, this.maximoMotivo) } : {}),
                ...(this.poDeLaMascotaNueva('familiar') > 0 && this.poPagadasPorOtro ? { poPagadasPorOtro: true } : {}),
            });
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            this.alTerminar?.();
        } catch (error: any) {
            if (this.cuenta.sigue())
                this.error = mensajeDeError(error, 'No se ha podido guardar la corrección.');
        } finally {
            this.guardando = false;
        }
    }

    async empezarDeNuevo(): Promise<void> {
        this.error = '';
        this.motivo = '';
        this.cerrarModal();
        await this.hidratar();
    }

    cancelar(): void {
        this.alTerminar?.();
    }

    private cerrarModal(): void {
        this.selectores.cerrar();
    }
}
