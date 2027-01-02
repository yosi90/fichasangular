import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SelectorRacialesOpcionalesModalComponent } from 'src/app/components/nuevo-personaje/selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { CosteAlAdquirirComponent, faltanPo, saldoEnPo, textoLeFaltanPo } from 'src/app/components/sesiones/coste-al-adquirir/coste-al-adquirir.component';
import { HuecoDeSelectores } from 'src/app/components/sesiones/hueco-selectores';
import { MismaCuenta } from 'src/app/components/sesiones/misma-cuenta';
import { NivelQuePierdeComponent } from 'src/app/components/sesiones/nivel-que-pierde/nivel-que-pierde.component';
import {
    catalogosDelNivel, confirmarEmpezarDeNuevo, politicaDeCreacionDe, resolverDotesPendientes, resolverIncrementoPendiente, tiradasDeLaPolitica, tomarNivelDeClase,
} from 'src/app/components/sesiones/pasos-con-selectores';
import { CuerpoCambiado, CuerpoCambiadoComponent } from 'src/app/components/sesiones/cuerpo-cambiado/cuerpo-cambiado.component';
import { PasosSesionComponent } from 'src/app/components/sesiones/pasos-sesion/pasos-sesion.component';
import { faltasDelCuerpo, PreguntasDelCuerpo } from 'src/app/components/sesiones/preguntas-del-cuerpo/preguntas-del-cuerpo';
import { PreguntasDelCuerpoComponent } from 'src/app/components/sesiones/preguntas-del-cuerpo/preguntas-del-cuerpo.component';
import { FilaRangos, puntosPorPagar, QuitarRangosComponent } from 'src/app/components/sesiones/quitar-rangos/quitar-rangos.component';
import type { FaltaPaso } from 'src/app/components/nuevo-personaje/marco/creacion-falta.component';
import { PiezasComunesModule } from 'src/app/components/piezas-comunes.module';
import { textoPuntosPendientes } from 'src/app/services/utils/falta-habilidades';
import { FaltaRepartoComponent } from 'src/app/components/sesiones/reparto-rangos/falta-reparto.component';
import { RepartoRangosComponent } from 'src/app/components/sesiones/reparto-rangos/reparto-rangos.component';
import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCreateNivelEleccionDto, PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { Raza } from 'src/app/interfaces/raza';
import { TipoPrerrequisitoMutacion } from 'src/app/interfaces/razas-api';
import { AdquirirRazaMutadaDto, ExperienciaPersonaje, MAXIMO_CONCEPTO_RAZA_MUTADA, SesionPersonaje } from 'src/app/interfaces/sesiones';
import { CampanaService } from 'src/app/services/campana.service';
import { DisciplinaConjurosService } from 'src/app/services/disciplina-conjuros.service';
import { EnemigoPredilectoService } from 'src/app/services/enemigo-predilecto.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { MotorDesdeFichaService } from 'src/app/services/motor-desde-ficha.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { RazaService } from 'src/app/services/raza.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { DestinoEnSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { conLaPedidaPrimera, pedidaEn } from 'src/app/services/utils/la-pedida';
import { CambioPlantilla } from 'src/app/services/utils/adquirir-plantilla';
import {
    cambiosDeLaMutacion, condicionesDelMaster, edadNoAdulta, esRazaMutadaAdquirible, fichaDeLaMutacion, loQuePierdeEnSuHueco, MOMENTO_DESPUES, nepTrasLaMutacion,
    pagaLosPuntos, quitaDgRaciales, sobreSuRazaDeAhora, tipoQueNoCumpleLaMutacion,
} from 'src/app/services/utils/adquirir-raza-mutada';
import { evaluarAlineamientoRaza } from 'src/app/services/utils/alineamiento-raza';
import { dgsAvanzados } from 'src/app/services/utils/avance-dg';
import { caracteristicasPerdidasDe, modConstitucionQueCuenta } from 'src/app/services/utils/caracteristicas';
import { motivoCampanaSinClasesDeMonstruo } from 'src/app/services/utils/clases-de-monstruo';
import { daDgEnNivel } from 'src/app/services/utils/clase-niveles';
import { confirmarEleccionHomebrew } from 'src/app/services/utils/confirmar-homebrew';
import {
    esConversion, fichaDeLaConversion, MOTIVO_SIN_CONSTITUCION, nepTrasLaConversion, pgDeLaConversion, pxTrasLaConversion, tieneConstitucion,
} from 'src/app/services/utils/conversion-muerto-viviente';
import { claveDeLaDoteContextual, claveDoteDeLaFicha } from 'src/app/services/utils/correccion-ficha';
import { razaDelCuerpo } from 'src/app/services/utils/cuerpo';
import { tirarDado } from 'src/app/services/utils/dados';
import { nombreDeHabilidadConExtra } from 'src/app/services/utils/habilidad-extra-visible';
import { buildIdentidadPrerrequisitos } from 'src/app/services/utils/identidad-prerrequisitos';
import { apartarLoDelPrimerNivel } from 'src/app/services/utils/niveles-creacion';
import { normalizarTexto, toInt, toNumber } from 'src/app/services/utils/normalizacion';
import {
    caracteristicaMasAlta, caracteristicasDelIncrementoPerdido, clasesQuePuedenPerder, doteDeLaClave, dotesQuePuedePerder, FilaPerdida,
    filasDelNivelPerdido, indiceDelNivelQueSePierde, loQueDabaElNivelSinRegistro, nombresDeLaFicha, ordenPorConocer, perdidaDelNivel, quitarElNivelDelMotor, ResultadoPerdida,
} from 'src/app/services/utils/perder-nivel';
import { motivoHomebrew, motivosQueConfirmar } from 'src/app/services/utils/personaje-oficialidad';
import { modoHomebrewDeCampana } from 'src/app/services/utils/politica-campana';
import { sumarAlTotalDePg } from 'src/app/services/utils/puntos-golpe';
import { evaluarGruposParaSelectorRacial } from 'src/app/services/utils/racial-prerrequisitos';
import { agruparRacialesPorOpcional, SeleccionRacialesOpcionales } from 'src/app/services/utils/racial-opcionales';
import { clasesQueDejanDeCumplir, DoteReciclable, dotesParaReciclar, razonesDeSusClases } from 'src/app/services/utils/reciclaje';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';
import {
    cambiosDeLasMascotas, EstadoDeLasMascotas, sinLoQueYaNoDaLaMascota,
} from 'src/app/services/utils/mascota-al-dia';
import { pgTrasCambioDeCon, PgSubida } from 'src/app/services/utils/subida-nivel';
import { mensajeDeError } from 'src/app/services/utils/error-api';

/**
 * Los pasos: los de la raza mutada (la raza, la dote y los puntos que pierde, las dotes que dejan de cumplirse) y, en la
 * conversión en muerto viviente, el nivel que pierde y los del 1.er nivel de su clase de monstruo (el incremento, los PG,
 * los rangos y las dotes del nivel).
 */
export type PasoMutacion = 'raza' | 'nivel' | 'dote' | 'habilidades' | 'dotes' | 'incremento' | 'pg' | 'rangos' | 'doteNivel' | 'resumen';

/** Lo que enseña la pestaña cuando cambia: la conversión en muerto viviente se llama «Conversión: <raza>». */
export interface PestanaDeSesion {
    titulo: string;
    corta: string;
    nombre: string;
}

/** Una raza mutada de la lista, con lo que dice su evaluación con el personaje de ahora y si se puede elegir. */
export interface OpcionMutacion {
    raza: Raza;
    /** La combinada sobre su raza de ahora (`GET /razas/{id}/sobre/{idBase}`), si la API la da. */
    combinada: Raza | null;
    estado: 'elegible' | 'bloqueada';
    motivo: string;
    /** Lo que no se puede comprobar (una condición del máster: el arrepentimiento del nacido del Infierno). */
    avisos: string[];
}

/**
 * Adquirir una raza mutada con el personaje ya creado (roadmap de sesiones, fase 7; contrato en `personajes.md`, «Adquirir
 * una raza mutada»): la prole de Bahamut con el Rito del Renacimiento o el nacido del Infierno con la Flagelación. La
 * lista de las que puede adquirir (las de su dato `momento`, evaluadas con el personaje de ahora: su tipo con sus
 * plantillas, lo que pide del personaje y su raza de ahora como base, que comprueba la API), las elecciones de la mutación
 * como al crear (sus rasgos opcionales: el aspecto), lo que pierde en su hueco (la dote y los puntos del humano, las dotes
 * que dejan de cumplirse, que se cambian por otra con el selector de la creación) y el resumen «Lo que cambia» con el coste
 * y el concepto, antes de guardar (`POST /personajes/{id}/raza-mutada`). Usa el motor de la creación en su propia
 * instancia (`MotorDesdeFichaService`, `NuevoPersonajeService.adquirirRazaMutada`) y las piezas de la subida
 * (`subir-nivel.component.sass`, `HuecoDeSelectores`). Se abre desde «Adquirir una raza mutada» del historial
 * (`SubidaNivelPuertaService.solicitar(id, 'mutacion')`) en su pestaña.
 *
 * Con una raza que lleva una clase de monstruo (`Clase_de_monstruo`), es la conversión en muerto viviente (*Libris Mortis*,
 * pág. 34; contrato en `personajes.md`, «Convertirse en muerto viviente»): pierde el último nivel de clase, como en
 * «Perder un nivel» (`fichaSinElNivel`, `perderNivelEnElMotor`), y gana el 1.er nivel de su clase de monstruo con los pasos
 * de la subida (`tomarNivelDeClase`, el incremento, los PG del d12 con las tiradas de la campaña o al máximo si es su
 * primer DG, el reparto de rangos y las dotes). Las dotes que dejan de cumplirse se conservan sin poder usarse.
 *
 * Con un cuerpo que no es el de su raza (desde la API 1.127.0), la ficha la calcula la API, que pide lo que le falte
 * (`PreguntasDelCuerpo`): se elige la raza y se pasa al resumen, sin tocar el motor.
 */
@Component({
    selector: 'app-adquirir-raza-mutada',
    standalone: true,
    imports: [CommonModule, CosteAlAdquirirComponent, CuerpoCambiadoComponent, PreguntasDelCuerpoComponent, QuitarRangosComponent, MatButtonModule, MatIconModule, NivelQuePierdeComponent, PasosSesionComponent, PiezasComunesModule, FaltaRepartoComponent, RepartoRangosComponent],
    templateUrl: './adquirir-raza-mutada.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    providers: [NuevoPersonajeService],
})
export class AdquirirRazaMutadaComponent implements OnInit, OnDestroy {
    @Input() idPersonaje = 0;
    /** Lo que hace la pestaña al terminar o cancelar (la cierra). */
    @Input() alTerminar: (() => void) | null = null;
    /** Lo que enseña la pestaña (la conversión la llama «Conversión: <raza>»; `null`, la de siempre). */
    @Input() alNombrar: ((pestana: PestanaDeSesion | null) => void) | null = null;

    /** La que se pone la primera de la lista: la que pide un cambio pendiente. */
    @Input() set destino(valor: DestinoEnSesion | null) {
        this.pedida = pedidaEn(valor, 'raza');
        this.ponerPedidaLaPrimera();
    }

    private pedida = 0;

    @ViewChild('modalHost', { read: ViewContainerRef }) modalHost?: ViewContainerRef;

    readonly maximoConcepto = MAXIMO_CONCEPTO_RAZA_MUTADA;

    cargando = true;
    evaluando = false;
    guardando = false;
    error = '';
    paso: PasoMutacion = 'raza';
    pasos: PasoMutacion[] = ['raza', 'resumen'];

    pj: Personaje | null = null;
    entrada: PersonajeCreateRequestDto | null = null;
    sesion: SesionPersonaje | null = null;
    experiencia: ExperienciaPersonaje | null = null;
    /** Con qué rol apunta: el máster (y un PNJ) se salta la política de homebrew de la campaña, con aviso. */
    rolActor: 'jugador' | 'master' | null = null;

    opciones: OpcionMutacion[] = [];
    elegida: OpcionMutacion | null = null;
    /** Su raza de ahora, la que pasa a ser la base. */
    anterior: Raza | null = null;

    /** Lo que pierde en su hueco: las dotes adicionales y los puntos de habilidad extra de su raza de antes. */
    pierde = { dotes: 0, puntos: 0 };
    dotesQuePuedePerder: DoteReciclable[] = [];
    dotesPerdidas: string[] = [];
    rangos: FilaRangos[] = [];
    rangosAplicados = false;
    /** Las dotes que dejan de cumplir sus prerrequisitos, cada una con la que entra en su hueco (o ninguna). */
    dotesCambiadas: Array<{ antes: string; ahora: string | null; }> = [];
    dotesResueltas = false;

    pg: PgSubida | null = null;
    cambios: CambioPlantilla[] = [];

    // La conversión en muerto viviente: el nivel que pierde y el 1.er nivel de su clase de monstruo.
    /** Con el orden de sus niveles por conocer: la clase que pierde el nivel, la característica del incremento y la dote. */
    idClaseElegida: number | null = null;
    incrementoElegido: number | null = null;
    doteElegida = '';
    /** Lo que quita el nivel que pierde (`fichaSinElNivel`) y sus filas; `null` sin niveles de clase. */
    perdida: ResultadoPerdida | null = null;
    /** Los DG que le quedan sin ese nivel. */
    private dgsTrasLaPerdida = 0;
    filasPerdida: FilaPerdida[] = [];
    /**
     * Lo que el registro tenía en el nivel que pierde y es del 1.er nivel del personaje (la dote adicional del humano, los
     * idiomas por Inteligencia: `apartarLoDelPrimerNivel`): no se va con él y pasa al 1.er nivel de la clase de monstruo.
     */
    delPrimerNivel: PersonajeCreateNivelEleccionDto[] = [];
    claseDeMonstruo: Clase | null = null;
    nivelMonstruoAplicado = false;
    daDg = true;
    carasDg = 0;
    /** El nivel nuevo es su primer DG: va al máximo y lleva los puntos ×4. */
    primerDg = false;
    tiradasPermitidas = 1;
    tiradas: number[] = [];
    tiradaElegida: number | null = null;
    /** Las dotes que dejan de cumplir un prerrequisito: las conserva sin poder usarlas. */
    sinPrerrequisitos: Array<{ idDote: number; idExtra: number; origen: string; nombre: string; }> = [];
    /** Cómo quedan sus mascotas, juzgadas otra vez antes del resumen (`ponerMascotasAlDia`). */
    private estadoMascotas: EstadoDeLasMascotas = {};
    /** Si su campaña no permite las clases de monstruo (y no se la salta: el máster, un PNJ). */
    private sinClasesDeMonstruo = false;
    private seleccionMutacion: SeleccionRacialesOpcionales | null = null;
    /** El cuerpo del alta del motor tras perder el nivel y antes de la raza y del nivel nuevo. */
    private antesConversion: PersonajeCreateRequestDto | null = null;
    /** Los PG de sus aptitudes (`pgDeAptitudes`: Ignorar castigo) con cada cuerpo de antes, para sumar lo que cambian. */
    private pgAptitudesAntes = 0;
    private pgAptitudesAntesConversion = 0;
    concepto = '';
    /** Las po que cuesta las paga otro (un mecenas, o ya se apuntaron): no salen de su saldo. */
    poPagadasPorOtro = false;

    private antes: PersonajeCreateRequestDto | null = null;
    private pjAntes: Personaje | null = null;
    private razonesClasesAntes = new Map<number, Set<string>>();
    private claveRotasAntes = new Set<string>();
    private tiposPrerrequisito: TipoPrerrequisitoMutacion[] = [];
    /** La cuenta con la que se abrió: lo que llega después de cerrarla o de cambiar de cuenta se descarta. */
    private readonly cuenta: MismaCuenta;
    private readonly selectores = new HuecoDeSelectores(() => this.modalHost);

    constructor(
        public svc: NuevoPersonajeService,
        auth: Auth,
        private sesionesSvc: SesionesService,
        private puerta: SubidaNivelPuertaService,
        private motor: MotorDesdeFichaService,
        private razaSvc: RazaService,
        private personajeSvc: PersonajeService,
        private navegacion: NavegacionRolService,
        private campanaSvc: CampanaService,
        private escuelaSvc: EscuelaConjurosService,
        private disciplinaSvc: DisciplinaConjurosService,
        private enemigoSvc: EnemigoPredilectoService,
    ) {
        this.cuenta = new MismaCuenta(auth);
    }

    ngOnInit(): void {
        void this.cargar();
    }

    ngOnDestroy(): void {
        this.cuenta.destruir();
        this.selectores.cerrar();
    }

    /** Con un cuerpo que no es el de su raza, lo que pide la API y lo que se le contesta, y lo que ha cambiado. */
    readonly preguntas = new PreguntasDelCuerpo();
    hecho: CuerpoCambiado | null = null;

    get conOtroCuerpo(): boolean {
        return !!this.pj?.Cuerpo;
    }

    get puedeGuardar(): boolean {
        return !this.guardando && !this.faltanPo && (!this.conOtroCuerpo || this.preguntas.contestadas);
    }

    get combinada(): Raza | null {
        return this.elegida?.combinada ?? null;
    }

    get nepDespues(): number {
        const nivel = toInt(this.experiencia?.nivel);
        if (!this.anterior || !this.combinada)
            return nivel;
        return this.conversion
            ? nepTrasLaConversion(nivel, this.anterior, this.combinada, this.nivelesClase, this.pierdeNivel).despues
            : nepTrasLaMutacion(nivel, this.anterior, this.combinada, this.nivelesClase);
    }

    /** Si la elegida es la conversión en muerto viviente: lleva una clase de monstruo. */
    get conversion(): boolean {
        return esConversion(this.elegida?.raza);
    }

    /** Si la conversión le quita un nivel de clase (sin niveles de clase, solo DG raciales, no pierde nada). */
    get pierdeNivel(): boolean {
        return this.nivelesClase > 0;
    }

    /** Si no se sabe en qué orden ganó sus niveles (las fichas de antes del historial): elige la clase el jugador. */
    get sinOrden(): boolean {
        return ordenPorConocer(this.entrada?.niveles);
    }

    /** Sus clases, para elegir la que pierde el nivel con el orden por conocer. */
    get clasesPropias(): Array<{ id: number; nombre: string; nivel: number; }> {
        return clasesQuePuedenPerder(this.svc, this.entrada);
    }

    /** Sus DG (de clase, raciales y de plantilla) antes de la conversión. */
    private get dgs(): number {
        return this.svc.nivelDeProgresionDe(this.pj);
    }

    /** Sin su registro, si el DG que pierde daba incremento o dote (cada 4 y 1.º y cada 3), como al perder un nivel. */
    get pideIncremento(): boolean {
        return this.sinOrden && this.pierdeNivel && loQueDabaElNivelSinRegistro(this.svc, this.pj, this.entrada, this.idClaseElegida).incremento;
    }

    get pideDote(): boolean {
        return this.sinOrden && this.pierdeNivel && loQueDabaElNivelSinRegistro(this.svc, this.pj, this.entrada, this.idClaseElegida).dote;
    }

    get caracteristicasDelIncremento(): Array<{ id: number; nombre: string; valor: number; }> {
        return caracteristicasDelIncrementoPerdido(this.entrada);
    }

    /** Las dotes que puede perder sin registro: las suyas (no las de su raza ni sus plantillas). */
    get dotesSinRegistro(): Array<{ clave: string; nombre: string; }> {
        return dotesQuePuedePerder(this.pj);
    }

    get puedeSeguirPg(): boolean {
        return !this.daDg || this.primerDg || this.tiradaElegida !== null;
    }

    /** Los PX tras la conversión: como al revivir, con el NEP de justo después de perder el nivel. */
    get pxDespues(): number {
        const nivel = toInt(this.experiencia?.nivel);
        const trasPerder = this.anterior && this.combinada
            ? nepTrasLaConversion(nivel, this.anterior, this.combinada, this.nivelesClase, this.pierdeNivel).trasPerder
            : nivel;
        return pxTrasLaConversion(toInt(this.experiencia?.px), trasPerder, this.pierdeNivel);
    }

    private get nivelesClase(): number {
        return (this.entrada?.colecciones?.clases ?? []).reduce((suma, c) => suma + Math.max(0, toInt(c?.nivel)), 0);
    }

    /**
     * Lo que cuesta adquirir la elegida, que se cobra al guardar: los PX, que paga siempre el personaje y no le pueden bajar
     * de nivel, y las po, de su saldo o de quien las pague.
     */
    get coste(): { px: number; po: number; } | null {
        const px = toNumber(this.elegida?.raza?.Coste_al_adquirir?.Px);
        const po = toNumber(this.elegida?.raza?.Coste_al_adquirir?.Po);
        return px > 0 || po > 0 ? { px, po } : null;
    }

    /** No le llegan las po y no las paga otro: no se guarda (`faltanPo`). */
    get faltanPo(): boolean {
        return faltanPo(this.coste, saldoEnPo(this.pj), this.poPagadasPorOtro);
    }

    /** «Le faltan 60 po.», junto al botón del pie. */
    get leFaltanPo(): string {
        return textoLeFaltanPo(this.coste, this.pj, this.poPagadasPorOtro);
    }

    get puntosPorPagar(): number {
        return puntosPorPagar(this.rangos, this.pierde.puntos);
    }

    get puedeCerrarHabilidades(): boolean {
        return pagaLosPuntos(this.rangos.map((r) => ({ rangos: r.quitados, coste: r.coste })), this.pierde.puntos);
    }

    /** Los puntos de habilidad de su raza de antes que aún tiene que quitar. */
    get faltaQuitarRangos(): FaltaPaso | null {
        return this.puedeCerrarHabilidades ? null : { texto: textoPuntosPendientes(this.puntosPorPagar, 'quitar') };
    }

    px(valor: number): string {
        return formatoPx(valor);
    }

    /** El texto de cada paso en la fila de pasos (`app-pasos-sesion`), con su número. */
    readonly etiquetaPaso = (paso: PasoMutacion): string => {
        const nombres: Record<PasoMutacion, string> = {
            raza: this.elegida ? `Raza: ${this.elegida.raza.Nombre}` : 'Raza mutada',
            nivel: 'El nivel que pierde',
            dote: 'La dote que pierde',
            habilidades: 'Los puntos que pierde',
            dotes: 'Dotes que dejan de cumplirse',
            incremento: 'Incremento',
            pg: 'Puntos de golpe',
            rangos: 'Habilidades',
            doteNivel: 'Dotes',
            resumen: 'Resumen',
        };
        return `${this.pasos.indexOf(paso) + 1} · ${nombres[paso]}`;
    };

    // --- Carga -------------------------------------------------------------------------------------------------------

    private async cargar(): Promise<void> {
        this.cargando = true;
        this.error = '';
        this.cuenta.fijar();
        try {
            const leida = await this.motor.cargarSesionDeJuego(this.svc, this.idPersonaje, () => this.cuenta.sigue(), {
                sinPermiso: 'Solo su dueño o el máster de su campaña pueden darle una raza mutada.',
                sinSesion: 'Para adquirir una raza mutada hace falta una sesión de juego abierta: ábrela desde el historial.',
            }, {
                alLeer: (historial) => {
                    this.experiencia = historial.experiencia;
                    this.rolActor = historial.rolActor ?? null;
                },
            });
            if (!leida)
                return;
            const { cargada } = leida;
            this.sesion = cargada.sesion;
            this.entrada = cargada.entrada;
            this.pj = cargada.pj;
            if (toInt(this.entrada.personaje?.idRazaBase) > 0 || this.pj?.RazaBase)
                throw new Error('Ya tiene una raza mutada: no se pone una mutación sobre otra.');
            await this.hidratar();
            const [catalogo, modelo] = await Promise.all([
                this.motor.primero(this.razaSvc.getRazas()),
                this.razaSvc.getModeloMutacion().catch(() => null),
            ]);
            if (!this.cuenta.sigue())
                return;
            this.tiposPrerrequisito = modelo?.Tipos_de_prerrequisito ?? [];
            // Una sola lectura de su campaña: las tiradas de PG y si permite las clases de monstruo.
            const politica = await politicaDeCreacionDe(this.entrada, this.campanaSvc);
            if (!this.cuenta.sigue())
                return;
            this.tiradasPermitidas = tiradasDeLaPolitica(this.entrada, politica);
            this.sinClasesDeMonstruo = politica?.permitirClasesDeMonstruo === false && this.rolActor !== 'master';
            await this.evaluarOpciones(catalogo ?? []);
        } catch (error: any) {
            this.error = mensajeDeError(error, 'No se han podido preparar las razas mutadas.');
        } finally {
            this.cargando = false;
        }
    }

    private async hidratar(): Promise<void> {
        await this.motor.hidratar(this.svc, this.pj!, this.entrada!);
        this.antes = this.motor.cuerpoDelMotor(this.svc, this.entrada!);
        this.pgAptitudesAntes = this.svc.pgDeAptitudes();
        this.pjAntes = JSON.parse(JSON.stringify(this.svc.PersonajeCreacion));
        this.anterior = this.svc.RazaSeleccionada ? JSON.parse(JSON.stringify(this.svc.RazaSeleccionada)) : null;
    }

    /**
     * Su raza de ahora en la nota de arriba: «Gárgola» o, avanzada por DG, «Gárgola (8 DG, Grande)» (lienzo «Rol: añadir
     * DG raciales en una sesión», D).
     */
    get textoRazaDeAhora(): string {
        if (this.conOtroCuerpo)
            return `${razaDelCuerpo(this.pj)?.Nombre ?? ''}`.trim();
        const nombre = `${this.anterior?.Nombre ?? ''}`.trim();
        const dgs = dgsAvanzados(this.anterior?.Avance);
        if (dgs < 1)
            return nombre;
        const tamano = `${this.anterior?.Tamano?.Nombre ?? ''}`.trim();
        return `${nombre} (${[`${dgs} DG`, tamano].filter((t) => !!t).join(', ')})`;
    }

    /** Si su raza de ahora ha avanzado por DG: la base los conserva. */
    get razaDeAhoraAvanzada(): boolean {
        return !this.conOtroCuerpo && dgsAvanzados(this.anterior?.Avance) > 0;
    }

    // --- Las razas mutadas -------------------------------------------------------------------------------------------

    /**
     * Las que puede adquirir: las mutadas de su dato `momento` (`esRazaMutadaAdquirible`), cada una evaluada con el
     * personaje de ahora. Su raza de ahora como base, con la combinación de la API (que comprueba lo que pide de la base);
     * su tipo con sus plantillas (`tipoQueNoCumpleLaMutacion`); lo que pide del personaje (`POST /razas/{id}/
     * requisitos-del-personaje`, la regla del alta); que no le quite DG raciales; y que, con la tabla de edades de la
     * mutada si trae la suya, sea adulto. Sus prerrequisitos no se pueden saltar (no hay decisión homebrew para eso). Las
     * condiciones del máster, de su `pr`, como aviso.
     */
    private async evaluarOpciones(catalogo: Raza[]): Promise<void> {
        const anterior = this.anterior;
        if (!anterior)
            throw new Error('No se ha podido leer su raza de ahora.');
        this.evaluando = true;
        const homebrewPj = this.pj?.Oficial === false;
        const salta = this.rolActor === 'master' || this.entrada?.personaje?.tipo === 'pnj';
        const sinHomebrew = modoHomebrewDeCampana(this.pj?.PoliticaCompra) === 'forbidden' && !salta;
        const candidatas = catalogo.filter((r) => esRazaMutadaAdquirible(r) && toInt(r.Id) !== toInt(anterior.Id))
            .filter((r) => r.Oficial !== false || homebrewPj || !sinHomebrew)
            .filter((r) => this.svc.ManualesDeLaCampana?.ofrece(r) !== false && this.svc.ManualesDeLaCampana?.ofrece(this.claseDeMonstruoDe(r)) !== false);
        const opciones = await Promise.all(candidatas.map((raza) => this.evaluar(raza, anterior, sinHomebrew)));
        if (!this.cuenta.sigue())
            return;
        this.opciones = opciones.sort((a, b) => Number(a.estado === 'bloqueada') - Number(b.estado === 'bloqueada')
            || a.raza.Nombre.localeCompare(b.raza.Nombre, 'es'));
        this.ponerPedidaLaPrimera();
        this.evaluando = false;
    }

    esLaPedida(opcion: OpcionMutacion): boolean {
        return this.pedida > 0 && toInt(opcion.raza.Id) === this.pedida;
    }

    private ponerPedidaLaPrimera(): void {
        this.opciones = conLaPedidaPrimera(this.opciones, (o) => this.esLaPedida(o));
    }

    /** La clase de monstruo que da la conversión, que cuenta para los manuales de la campaña como la raza. */
    private claseDeMonstruoDe(raza: Raza): Clase | null {
        return this.svc.claseDelCatalogo(toInt(raza.Clase_de_monstruo?.Id));
    }

    marca(raza: Raza): string {
        const manuales = this.svc.ManualesDeLaCampana;
        return manuales?.marca(raza) || manuales?.marca(this.claseDeMonstruoDe(raza)) || '';
    }

    private async evaluar(raza: Raza, anterior: Raza, sinHomebrew: boolean): Promise<OpcionMutacion> {
        const opcion: OpcionMutacion = { raza, combinada: null, estado: 'bloqueada', motivo: '', avisos: [] };
        if (sinHomebrew && raza.Oficial === false)
            return { ...opcion, motivo: 'La campaña no admite contenido homebrew.' };
        if (this.conOtroCuerpo)
            return this.sobreSuCuerpo(opcion);
        const motivos = tipoQueNoCumpleLaMutacion(raza, this.tiposPrerrequisito, toInt(this.svc.PersonajeCreacion.Tipo_criatura?.Id))
            .map((frase) => `Su tipo, con sus plantillas: ${frase}`);
        // La conversión en muerto viviente: solo un personaje vivo, y si su campaña permite las clases de monstruo.
        if (esConversion(raza) && !tieneConstitucion(this.entrada, caracteristicasPerdidasDe(this.svc.PersonajeCreacion)))
            motivos.push(MOTIVO_SIN_CONSTITUCION);
        if (esConversion(raza) && this.sinClasesDeMonstruo)
            motivos.push(motivoCampanaSinClasesDeMonstruo(raza.Nombre, raza.Clase_de_monstruo?.Nombre));
        try {
            // Un PNJ avanzado por DG: sobre su base con esos DG (`dgsAvance`, API 1.36.0), que la API comprueba con ellos.
            const { paso, dgsAvance } = sobreSuRazaDeAhora(anterior, this.entrada);
            opcion.combinada = await this.razaSvc.getRazaSobreBase(raza.Id, anterior.Id, paso, MOMENTO_DESPUES, dgsAvance);
        } catch (error: any) {
            motivos.push(mensajeDeError(error, `No se puede aplicar sobre ${anterior.Nombre}.`));
        }
        if (opcion.combinada && quitaDgRaciales(anterior, opcion.combinada))
            motivos.push(`Le quitaría los DG raciales de ${anterior.Nombre}: perder un DG racial aún no se puede.`);
        const edad = toInt(this.svc.PersonajeCreacion.Edad);
        const categoria = opcion.combinada ? edadNoAdulta(edad, anterior, opcion.combinada) : null;
        if (categoria)
            motivos.push(`Con las edades de ${raza.Nombre}, a sus ${edad} años no es adulto (${categoria.toLowerCase()}), y renace adulto.`);
        opcion.avisos = this.avisosDe(raza);
        try {
            const consulta = this.personajeSvc.consultaRequisitosMutacion(this.svc.PersonajeCreacion, anterior.Id,
                toInt(this.entrada?.personaje?.idAlineamiento) || null, this.svc.getProgresionLanzadorPersistible());
            const requisitos = await this.razaSvc.comprobarRequisitosDelPersonaje(raza.Id, consulta);
            motivos.push(...requisitos.filter((r) => r.Cumple === false).map((r) => r.Frase));
        } catch {
            opcion.avisos = [...opcion.avisos, 'No se ha podido comprobar lo que pide del personaje: se comprueba al guardar.'];
        }
        return motivos.length > 0 ? { ...opcion, motivo: motivos.join(' · ') } : { ...opcion, estado: 'elegible' };
    }

    /** Sobre un cuerpo que no es el suyo, lo que pide la raza lo comprueba la API al guardar; en muerto viviente no se puede convertir. */
    private sobreSuCuerpo(opcion: OpcionMutacion): OpcionMutacion {
        return esConversion(opcion.raza) ? { ...opcion, motivo: 'Con un cuerpo que no es el de su raza no puede convertirse en muerto viviente.' }
            : { ...opcion, estado: 'elegible', avisos: this.avisosDe(opcion.raza) };
    }

    /** Lo que confirma el máster y, antes de hacer nada, si no le llega el saldo (dictamen de la fase 1, B13 (6)): solo si las paga otro. */
    private avisosDe(raza: Raza): string[] {
        const po = toNumber(raza.Coste_al_adquirir?.Po);
        return [
            ...condicionesDelMaster(raza).map((frase) => `${frase} (lo confirma el máster)`),
            ...(faltanPo({ po }, saldoEnPo(this.pj), false) ? [`Cuesta ${formatoPx(po)} po y tiene ${formatoPx(saldoEnPo(this.pj))}: solo si las paga otro.`] : []),
        ];
    }

    verDetalles(raza: Raza): void {
        this.navegacion.abrir({ clase: 'detalle', lista: 'razas', item: raza });
    }

    /**
     * «Elegir»: avisa antes si vuelve homebrew la ficha, pide las elecciones de la mutación (sus rasgos opcionales, como al
     * crear) y la aplica en el motor; después, lo que pierde en su hueco.
     */
    async elegir(opcion: OpcionMutacion): Promise<void> {
        if (this.elegida || this.guardando || opcion.estado === 'bloqueada' || !this.anterior)
            return;
        const motivos = motivosQueConfirmar([motivoHomebrew('raza', opcion.raza)], this.pj?.Oficial === false);
        if (motivos.length > 0 && !await confirmarEleccionHomebrew(`Adquirir ${opcion.raza.Nombre}`, motivos))
            return;
        if (this.conOtroCuerpo) {
            this.elegida = opcion;
            this.error = '';
            this.paso = 'resumen';
            return;
        }
        if (!opcion.combinada)
            return;
        const seleccion = await this.eleccionesDeLaMutacion(opcion.combinada);
        if (seleccion === null)
            return;
        // Antes de cambiarla, con su raza de ahora: lo que ya no cumplían sus clases y sus dotes (solo cuenta lo que deja de
        // cumplir con ella), las dotes que puede perder (las elegidas en un hueco que no necesita nada: con la raza nueva, el
        // hueco del humano ya no está) y lo que costó cada rango.
        const pierde = loQuePierdeEnSuHueco(this.anterior, opcion.combinada, this.nivelesClase);
        this.razonesClasesAntes = razonesDeSusClases(this.svc);
        this.claveRotasAntes = new Set(this.svc.dotesSinSusPrerrequisitos().map(claveDoteDeLaFicha));
        const perderibles = pierde.dotes > 0 ? dotesParaReciclar(this.svc) : [];
        const rangos = pierde.puntos > 0 ? this.filasDeRangos() : [];
        if (esConversion(opcion.raza)) {
            await this.elegirConversion(opcion, seleccion, pierde, perderibles, rangos);
            return;
        }
        if (!this.svc.adquirirRazaMutada(opcion.combinada, seleccion)) {
            this.error = `No se ha podido aplicar ${opcion.raza.Nombre} sobre ${this.anterior.Nombre}.`;
            return;
        }
        this.elegida = opcion;
        this.error = '';
        this.pierde = pierde;
        this.dotesQuePuedePerder = perderibles;
        this.rangos = rangos;
        this.pasos = [
            'raza',
            ...(this.pierde.dotes > 0 ? ['dote' as const] : []),
            ...(this.pierde.puntos > 0 ? ['habilidades' as const] : []),
            'resumen',
        ];
        await this.siguiente();
    }

    /**
     * Las elecciones de la mutación (sus rasgos opcionales: el aspecto dracónico, el infernal), con el selector de la
     * creación y la evaluación de cada rasgo con su identidad nueva y sus características. `{}` si no tiene; `null` si se
     * cierra sin elegir.
     */
    private async eleccionesDeLaMutacion(combinada: Raza): Promise<SeleccionRacialesOpcionales | null> {
        const { grupos } = agruparRacialesPorOpcional(combinada.Raciales ?? [], combinada.Grupos_raciales);
        if (grupos.length < 1)
            return {};
        const identidad = buildIdentidadPrerrequisitos(combinada, this.anterior, combinada.Subtipos ?? [], null,
            { catalogoSubtipos: this.svc.CatalogoSubtipos, tipoActual: combinada.Tipo_criatura });
        const evaluados = evaluarGruposParaSelectorRacial(grupos, identidad, this.svc.caracteristicasActuales({ sinValor: 'sinComprobar' }));
        return this.selectores.abrir<SeleccionRacialesOpcionales>(SelectorRacialesOpcionalesModalComponent, {
            grupos: evaluados, titulo: `Las elecciones de ${combinada.Nombre}`, razaContextoNombre: `${combinada.Nombre ?? ''}`,
        }, ['confirmar'], ['cerrar']);
    }

    // --- La conversión en muerto viviente ----------------------------------------------------------------------------

    /**
     * «Elegir» una raza con clase de monstruo: la conversión. Con niveles de clase, el paso del nivel que pierde (con el
     * orden por conocer, la clase la elige el jugador); sin ellos (el gnoll), se aplica ya. Lo que pierde en su hueco (la
     * dote y los puntos del humano), si los hay, va después, y el nivel de la clase de monstruo al final.
     */
    private async elegirConversion(opcion: OpcionMutacion, seleccion: SeleccionRacialesOpcionales,
        pierde: { dotes: number; puntos: number; }, perderibles: DoteReciclable[], rangos: FilaRangos[]): Promise<void> {
        this.elegida = opcion;
        this.seleccionMutacion = seleccion;
        this.error = '';
        this.pierde = pierde;
        this.dotesQuePuedePerder = perderibles;
        this.rangos = rangos;
        this.alNombrar?.({ titulo: 'Convertirse en muerto viviente', corta: 'Conversión', nombre: opcion.raza.Nombre });
        this.pasos = [
            'raza',
            ...(this.pierdeNivel ? ['nivel' as const] : []),
            ...(this.pierde.dotes > 0 ? ['dote' as const] : []),
            ...(this.pierde.puntos > 0 ? ['habilidades' as const] : []),
            'resumen',
        ];
        if (this.pierdeNivel) {
            this.idClaseElegida = this.sinOrden ? this.clasesPropias[this.clasesPropias.length - 1]?.id ?? null : null;
            this.incrementoElegido = this.entrada ? caracteristicaMasAlta(this.entrada) : null;
            this.paso = 'nivel';
            this.recalcularPerdida();
            return;
        }
        await this.aplicarConversion();
    }

    elegirClasePerdida(id: string): void {
        this.idClaseElegida = toInt(id) || null;
        this.recalcularPerdida();
    }

    elegirIncrementoPerdido(id: string): void {
        this.incrementoElegido = toInt(id) || null;
        this.recalcularPerdida();
    }

    elegirDotePerdida(clave: string): void {
        this.doteElegida = clave;
        this.recalcularPerdida();
    }

    /** El nivel que pierde, como en «Perder un nivel»: el último que ganó y lo que eligió en él (`fichaSinElNivel`). */
    recalcularPerdida(): void {
        this.perdida = null;
        this.filasPerdida = [];
        this.delPrimerNivel = [];
        const indice = this.entrada ? indiceDelNivelQueSePierde(this.entrada.niveles, this.idClaseElegida) : null;
        if (!this.entrada || indice === null)
            return;
        // Con su único nivel de clase, la dote del humano y sus idiomas por Inteligencia no se van con él.
        const { entrada, delPrimerNivel } = apartarLoDelPrimerNivel(this.entrada, (_, i) => i === indice);
        this.delPrimerNivel = delPrimerNivel;
        const { resultado, filaDelNivel, dgsDespues } = perdidaDelNivel(this.svc, this.motor, {
            entrada, indice, dgs: this.dgs, incremento: this.incrementoElegido, dote: this.pideDote ? doteDeLaClave(this.doteElegida) : null,
        });
        this.perdida = resultado;
        this.dgsTrasLaPerdida = dgsDespues;
        this.filasPerdida = [filaDelNivel, ...filasDelNivelPerdido(resultado, nombresDeLaFicha(this.svc, this.pj, entrada))];
    }

    /** El índice del nivel que pierde en su registro (`entrada.niveles`), o `null`. */
    private get indicePerdido(): number | null {
        return this.pierdeNivel && this.entrada ? indiceDelNivelQueSePierde(this.entrada.niveles, this.idClaseElegida) : null;
    }

    get puedeSeguirNivel(): boolean {
        return !!this.perdida && (!this.pideDote || !!this.doteElegida);
    }

    /**
     * Aplica la conversión en el motor: quita el nivel que pierde (`perderNivelEnElMotor`), guarda el cuerpo de después
     * (lo que compara la ficha) y le cambia la raza por la combinada. Después, lo que pierde en su hueco (si hay) y el nivel
     * de su clase de monstruo (`tomarNivelDeMonstruo`, al llegar a sus pasos).
     */
    async aplicarConversion(): Promise<void> {
        const combinada = this.combinada;
        if (!combinada || !this.entrada || (this.pierdeNivel && !this.puedeSeguirNivel))
            return;
        const perdida = this.perdida;
        const indice = this.indicePerdido;
        if (perdida && indice !== null)
            quitarElNivelDelMotor(this.svc, perdida, this.entrada.niveles![indice].idClase, indice);
        this.antesConversion = this.motor.cuerpoDelMotor(this.svc, this.entrada);
        this.pgAptitudesAntesConversion = this.svc.pgDeAptitudes();
        if (!this.svc.adquirirRazaMutada(combinada, this.seleccionMutacion)) {
            this.error = `No se ha podido aplicar ${this.elegida?.raza.Nombre ?? 'la raza'} sobre ${this.anterior?.Nombre ?? 'su raza'}.`;
            await this.reiniciar();
            return;
        }
        await this.siguiente();
    }

    /**
     * El 1.er nivel de su clase de monstruo, con los selectores de la subida (su alineamiento no se fuerza: se propone), y
     * sus pasos: el incremento, los PG (sin ellos, al máximo, si es su primer DG), los rangos y las dotes del nivel.
     * `false` si no se puede o se cierra un selector: se empieza de nuevo.
     */
    private async tomarNivelDeMonstruo(): Promise<boolean> {
        const clase = this.svc.claseDelCatalogo(toInt(this.combinada?.Clase_de_monstruo?.Id));
        if (!clase) {
            this.error = `No se encuentra la clase de monstruo «${this.combinada?.Clase_de_monstruo?.Nombre ?? ''}» en el catálogo de clases.`;
            await this.reiniciar();
            return false;
        }
        const nivel = await tomarNivelDeClase(this.svc, this.selectores, clase,
            catalogosDelNivel(this.motor, this.escuelaSvc, this.disciplinaSvc, this.enemigoSvc), { permitirBloqueoSoloAlineamiento: true });
        if (nivel.estado !== 'aplicado') {
            await this.reiniciar();
            return false;
        }
        this.claseDeMonstruo = clase;
        this.nivelMonstruoAplicado = true;
        this.daDg = daDgEnNivel(clase, nivel.nivelClase);
        this.carasDg = this.svc.carasDadoGolpeDeClase(clase);
        this.primerDg = this.svc.esPrimerNivelDelPersonaje();
        this.svc.iniciarDistribucionHabilidadesPorClase(clase);
        const delNivel: PasoMutacion[] = [
            ...(this.svc.getAumentosCaracteristicaPendientes().length > 0 ? ['incremento' as const] : []),
            ...(this.daDg && this.carasDg > 0 ? ['pg' as const] : []),
            ...(this.svc.EstadoFlujo.habilidades.activa ? ['rangos' as const] : []),
            ...(this.svc.getDotesPendientes().some((d) => d.estado === 'pendiente') ? ['doteNivel' as const] : []),
        ];
        this.pasos = [...this.pasos.filter((p) => p !== 'resumen'), ...delNivel, 'resumen'];
        this.calcularPg();
        return true;
    }

    tirar(): void {
        if (this.tiradas.length >= this.tiradasPermitidas || this.carasDg < 1 || this.primerDg)
            return;
        const tirada = tirarDado(this.carasDg);
        this.tiradas = [...this.tiradas, tirada];
        this.tiradaElegida = Math.max(this.tiradaElegida ?? 0, tirada);
        this.calcularPg();
    }

    elegirTirada(tirada: number): void {
        this.tiradaElegida = tirada;
        this.calcularPg();
    }

    /**
     * Los PG de la conversión: sin el DG del nivel que pierde, sin la Constitución en ningún DG y con el de la clase de
     * monstruo (su tirada; al máximo si es su primer DG; sin DG, nada).
     */
    private calcularPg(): void {
        const tirada = !this.daDg ? null : this.primerDg ? this.carasDg : this.tiradaElegida;
        const dgsTrasPerder = this.perdida ? this.dgsTrasLaPerdida : this.dgs;
        const pg = pgDeLaConversion(this.perdida?.ficha ?? this.entrada!, dgsTrasPerder, this.daDg ? tirada ?? 0 : null);
        // Lo que dan las dotes con el DG de la clase de monstruo (las que se van con el nivel perdido ya las quita la pérdida).
        this.pg = this.conLoDeLasDotes(pg, this.antesConversion, dgsTrasPerder, dgsTrasPerder + (this.daDg ? 1 : 0),
            this.pgAptitudesAntesConversion);
    }

    /**
     * Los PG con lo que cambian las dotes del cuerpo `antes` al del motor ahora (`cambioDePgPorLasDotes`) y los de sus
     * aptitudes desde `pgAptitudesAntes` (`pgDeAptitudes`: Ignorar castigo).
     */
    private conLoDeLasDotes<T extends { total: number; }>(pg: T, antes: PersonajeCreateRequestDto | null, dgsAntes: number, dgsDespues: number,
        pgAptitudesAntes: number): T {
        const deLasDotes = antes ? this.svc.cambioDePgPorLasDotes(antes, dgsAntes, this.motor.cuerpoDelMotor(this.svc, this.entrada!), dgsDespues) : 0;
        return sumarAlTotalDePg(pg, deLasDotes + this.svc.pgDeAptitudes() - pgAptitudesAntes);
    }

    cerrarRangos(): void {
        if (!this.svc.puedeCerrarDistribucionHabilidades())
            return;
        this.svc.cerrarDistribucionHabilidades();
        void this.siguiente();
    }

    private async resolverIncremento(): Promise<void> {
        await resolverIncrementoPendiente(this.svc, this.selectores, `Incremento de característica de ${this.claseDeMonstruo?.Nombre ?? 'su clase'} 1`);
        // Con más Inteligencia, los puntos de este nivel también suben: el reparto se vuelve a abrir.
        if (this.svc.EstadoFlujo.habilidades.activa && this.claseDeMonstruo)
            this.svc.iniciarDistribucionHabilidadesPorClase(this.claseDeMonstruo);
        await this.siguiente();
    }

    private async resolverDotesDelNivel(): Promise<void> {
        if (await resolverDotesPendientes(this.svc, this.selectores))
            await this.siguiente();
    }

    // --- Lo que pierde en su hueco -------------------------------------------------------------------------------------

    async siguiente(): Promise<void> {
        const i = this.pasos.indexOf(this.paso);
        let siguiente = this.pasos[i + 1] ?? 'resumen';
        // En la conversión, el nivel de su clase de monstruo, tras lo que pierde.
        if (this.conversion && !this.nivelMonstruoAplicado && PASOS_TRAS_LA_MUTACION.has(siguiente)) {
            if (!await this.tomarNivelDeMonstruo())
                return;
            siguiente = this.pasos[this.pasos.indexOf(this.paso) + 1] ?? 'resumen';
        }
        // Antes del resumen, las dotes que dejan de cumplir sus prerrequisitos con todo lo de antes (también los rangos). En
        // la conversión no se cambian: se conservan sin poder usarse.
        if (siguiente === 'resumen' && !this.conversion && !this.dotesResueltas && this.hayDotesRotas()) {
            this.pasos = [...this.pasos.filter((p) => p !== 'resumen'), 'dotes', 'resumen'];
            siguiente = 'dotes';
        }
        this.paso = siguiente;
        if (siguiente === 'dotes')
            await this.resolverDotesRotas();
        else if (siguiente === 'incremento')
            await this.resolverIncremento();
        else if (siguiente === 'doteNivel')
            await this.resolverDotesDelNivel();
        else if (siguiente === 'resumen')
            this.prepararResumen();
    }

    /** «Perder esta»: la dote adicional de su raza de antes que pierde (no la necesita nada de lo que tiene). */
    async perderDote(dote: DoteReciclable): Promise<void> {
        if (dote.motivo || this.dotesPerdidas.length >= this.pierde.dotes)
            return;
        if (!this.svc.quitarDoteDeLaFicha(dote.idDote, dote.idExtra, dote.origen))
            return;
        this.dotesPerdidas = [...this.dotesPerdidas, dote.extra ? `${dote.nombre} (${dote.extra})` : dote.nombre];
        this.dotesQuePuedePerder = this.dotesQuePuedePerder.filter((d) => d !== dote);
        if (this.dotesPerdidas.length >= this.pierde.dotes)
            await this.siguiente();
    }

    /** Las habilidades con rangos, con lo que costó cada rango (1 de clase, 2 transclásea: Manual del jugador, cap. 4). */
    private filasDeRangos(): FilaRangos[] {
        return (this.svc.PersonajeCreacion.Habilidades ?? [])
            .filter((h) => toNumber(h?.Rangos) > 0)
            .map((h) => ({
                id: toInt(h.Id), custom: !!h.Custom, rangos: toInt(h.Rangos), quitados: 0,
                nombre: nombreDeHabilidadConExtra(h),
                coste: this.svc.costeDeRangoDelPersonaje(h),
            }))
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }

    /** «Continuar»: quita los rangos elegidos en el motor. */
    async cerrarHabilidades(): Promise<void> {
        if (!this.puedeCerrarHabilidades || this.rangosAplicados)
            return;
        this.rangos.filter((r) => r.quitados > 0).forEach((r) => {
            const h = (this.svc.PersonajeCreacion.Habilidades ?? []).find((x) => toInt(x?.Id) === r.id && !!x?.Custom === r.custom);
            if (h)
                h.Rangos = Math.max(0, toNumber(h.Rangos) - r.quitados);
        });
        this.rangosAplicados = true;
        await this.siguiente();
    }

    private hayDotesRotas(): boolean {
        return this.svc.dotesSinSusPrerrequisitos().some((d) => !this.claveRotasAntes.has(claveDoteDeLaFicha(d)));
    }

    /**
     * Las dotes que dejan de cumplir sus prerrequisitos con la raza nueva (*Races of the Dragon*, pág. 10): cada una se
     * quita y se elige otra que sí cumpla en su mismo hueco (su origen y su nivel), con el selector de dotes de la creación;
     * sin ninguna que cumpla, se queda sin ella. Las que dependían de ella, igual (otra vuelta).
     */
    private async resolverDotesRotas(): Promise<void> {
        for (let vuelta = 0; vuelta < 5; vuelta++) {
            const rotas = this.svc.dotesSinSusPrerrequisitos().filter((d) => !this.claveRotasAntes.has(claveDoteDeLaFicha(d)));
            if (rotas.length < 1)
                break;
            for (const rota of rotas) {
                const indice = rota.nivel === null ? null : rota.nivel - 1;
                if (!this.svc.quitarDoteDeLaFicha(rota.idDote, rota.idExtra, rota.origen))
                    continue;
                const antes = new Set((this.svc.PersonajeCreacion.DotesContextuales ?? []).map(claveDeLaDoteContextual));
                this.svc.registrarDoteEnLugarDe(rota, indice);
                if (!await resolverDotesPendientes(this.svc, this.selectores)) {
                    // Cerrado sin elegir: el hueco se queda vacío (la dote ya no vale).
                    this.svc.getDotesPendientes().filter((p) => p.estado === 'pendiente').forEach((p) => this.svc.omitirDotePendiente(p.id));
                }
                const entra = (this.svc.PersonajeCreacion.DotesContextuales ?? []).find((d) => !antes.has(claveDeLaDoteContextual(d)));
                const extra = toInt(entra?.Contexto?.Id_extra) > 0 ? ` (${entra?.Contexto?.Extra ?? ''})` : '';
                this.dotesCambiadas = [...this.dotesCambiadas, { antes: rota.nombre, ahora: entra ? `${entra.Dote?.Nombre ?? ''}${extra}` : null }];
            }
        }
        this.dotesResueltas = true;
    }

    // --- El resumen y el guardado --------------------------------------------------------------------------------------

    /** Lo que exige el alineamiento de su raza nueva si ya no es el suyo (y la de antes no lo exigía): se propone el cambio. */
    private alineamientoExigido(): string | null {
        const alineamiento = `${this.pjAntes?.Alineamiento ?? ''}`;
        const ahora = evaluarAlineamientoRaza(this.combinada?.Alineamiento, alineamiento);
        const antes = evaluarAlineamientoRaza(this.anterior?.Alineamiento, alineamiento);
        return ahora && (!antes || normalizarTexto(antes.requerido) !== normalizarTexto(ahora.requerido)) ? ahora.requerido : null;
    }

    private prepararResumen(): void {
        this.estadoMascotas = this.svc.ponerMascotasAlDia();
        if (this.conversion) {
            this.calcularPg();
            this.sinPrerrequisitos = this.svc.dotesSinSusPrerrequisitos().filter((d) => !this.claveRotasAntes.has(claveDoteDeLaFicha(d)))
                .map(({ idDote, idExtra, origen, nombre }) => ({ idDote, idExtra, origen, nombre }));
        } else
            this.pg = this.conLoDeLasDotes(pgTrasCambioDeCon(this.entrada!, this.dgs, modConstitucionQueCuenta(this.svc.PersonajeCreacion), null),
                this.antes, this.dgs, this.dgs, this.pgAptitudesAntes);
        this.cambios = cambiosDeLaMutacion({
            antes: this.pjAntes!,
            despues: this.svc.PersonajeCreacion,
            anterior: this.anterior!,
            combinada: this.combinada!,
            experiencia: this.experiencia,
            nepDespues: this.nepDespues,
            pg: this.pg,
            dotesPerdidas: this.dotesPerdidas,
            rangosQuitados: this.rangos.filter((r) => r.quitados > 0).map((r) => ({ nombre: r.nombre, rangos: r.quitados })),
            dotesCambiadas: this.dotesCambiadas,
            exClases: clasesQueDejanDeCumplir(this.svc, this.razonesClasesAntes),
            alineamientoExigido: this.alineamientoExigido(),
            conversion: this.conversion ? this.resumenDeLaConversion() : null,
        });
        // Sus mascotas, con los valores de su nivel nuevo o inactivas hasta que vuelvan a cumplir (la conversión pierde un nivel;
        // las dos cambian los PG y el ataque base del amo): contrato, «La mascota inactiva…».
        this.cambios = [...this.cambios, ...cambiosDeLasMascotas(this.entrada!, () => this.fichaParaGuardar(), this.estadoMascotas, this.svc.nombresDeLoQueEligeLaMascota())];
    }

    /** Lo propio de la conversión en el resumen: el nivel perdido y el ganado, los PX, las dotes sin usar y las aptitudes. */
    private resumenDeLaConversion() {
        const nivel = this.indicePerdido !== null ? this.entrada?.niveles?.[this.indicePerdido] : null;
        const nombre = (id: number) => this.pjAntes?.Claseas?.find((e) => toInt(e?.Id) === id)?.Nombre ?? '';
        const sustituidas = (this.combinada?.Especiales_sustituidos ?? [])
            .filter((s) => (this.pjAntes?.Claseas ?? []).some((e) => toInt(e?.Id) === toInt(s.Especial.Id)))
            .map((s) => ({ antes: nombre(toInt(s.Especial.Id)) || s.Especial.Nombre, ahora: s.Especial_nuevo.Nombre }));
        return {
            perdida: nivel ? { clase: this.svc.claseDelCatalogo(nivel.idClase)?.Nombre ?? `Clase ${nivel.idClase}`, nivelClase: toInt(nivel.nivelClase) } : null,
            loQuePierde: this.filasPerdida.slice(1),
            claseDeMonstruo: this.claseDeMonstruo?.Nombre ?? `${this.combinada?.Clase_de_monstruo?.Nombre ?? ''}`,
            pxAntes: toInt(this.experiencia?.px),
            pxDespues: this.pxDespues,
            sinPoderUsar: this.sinPrerrequisitos.map((d) => d.nombre),
            sustituidas,
        };
    }

    /** La ficha que se manda, sin lo que el amo pierde por su mascota si queda inactiva (`sinLoQueYaNoDaLaMascota`). */
    private fichaParaGuardar(): PersonajeCreateRequestDto {
        const antes = this.conversion ? this.antesConversion! : this.antes!;
        return sinLoQueYaNoDaLaMascota(this.fichaDelMotor(), antes, this.motor.cuerpoDelMotor(this.svc, this.entrada!), this.svc.loQueDanLasMascotasAlAmo());
    }

    private fichaDelMotor(): PersonajeCreateRequestDto {
        if (this.conversion)
            return fichaDeLaConversion({
                entrada: this.perdida?.ficha ?? this.entrada!,
                antes: this.antesConversion!,
                despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!),
                idRaza: toInt(this.elegida?.raza?.Id),
                idRazaBase: toInt(this.anterior?.Id),
                puntosGolpe: this.pg?.total ?? toInt(this.entrada?.personaje.puntosGolpe),
                idClaseDeMonstruo: toInt(this.claseDeMonstruo?.Id),
                nivel: {
                    idClase: toInt(this.claseDeMonstruo?.Id), nivelClase: 1,
                    elecciones: [...this.delPrimerNivel, ...this.svc.getEleccionesDelNivelEnCurso()],
                },
                sustituidos: this.combinada?.Especiales_sustituidos ?? [],
                sinPrerrequisitos: this.sinPrerrequisitos,
            });
        return fichaDeLaMutacion({
            entrada: this.entrada!,
            antes: this.antes!,
            despues: this.motor.cuerpoDelMotor(this.svc, this.entrada!),
            idRaza: toInt(this.elegida?.raza?.Id),
            idRazaBase: toInt(this.anterior?.Id),
            puntosGolpe: this.pg?.total ?? toInt(this.entrada?.personaje.puntosGolpe),
        });
    }

    async guardar(): Promise<void> {
        if (!this.puedeGuardar || !this.elegida || !this.sesion || this.paso !== 'resumen')
            return;
        this.guardando = true;
        this.error = '';
        try {
            const concepto = this.concepto.trim().slice(0, MAXIMO_CONCEPTO_RAZA_MUTADA);
            const nivelPerdido = this.indicePerdido !== null ? this.entrada?.niveles?.[this.indicePerdido] : null;
            const { razaMutada } = await this.sesionesSvc.adquirirRazaMutada(this.idPersonaje, {
                idRaza: toInt(this.elegida.raza.Id),
                ...(this.conOtroCuerpo ? this.loDeSuCuerpo() : { ficha: this.fichaParaGuardar() }),
                version: this.sesion.version,
                ...(this.coste && this.coste.po > 0 && this.poPagadasPorOtro ? { poPagadasPorOtro: true } : {}),
                ...(concepto ? { concepto } : {}),
                // La conversión: la tirada del DG de su clase de monstruo (no si es su primer DG, que va al máximo) y, con el
                // orden por conocer, la clase que pierde el nivel.
                ...(this.conversion && this.daDg && !this.primerDg && this.tiradaElegida !== null
                    ? { pg: { tirada: this.tiradaElegida, tiradas: [...this.tiradas] } } : {}),
                ...(this.conversion && this.sinOrden && nivelPerdido ? { idClase: toInt(nivelPerdido.idClase) } : {}),
            });
            if (!this.cuenta.sigue())
                return;
            this.puerta.subidaHecha(this.idPersonaje);
            if (this.conOtroCuerpo) {
                const era = razaDelCuerpo(this.pj);
                this.hecho = { ...razaMutada, era: { id: toInt(era?.Id), nombre: `${era?.Nombre ?? ''}` } };
                return;
            }
            this.alTerminar?.();
        } catch (error: any) {
            if (!this.cuenta.sigue())
                return;
            const faltan = faltasDelCuerpo(error);
            if (faltan.length > 0) {
                this.preguntas.preguntar(faltan, this.pj!, this.elegida.raza.Grupos_raciales);
                return;
            }
            this.error = mensajeDeError(error, 'No se ha podido adquirir la raza mutada.');
            this.paso = this.pasoDelError(`${error?.field ?? ''}`, `${error?.code ?? ''}`);
        } finally {
            this.guardando = false;
        }
    }

    /** Lo que va en lugar de la ficha: los rasgos que elige, lo que deja y, si la API los pide, sus dados. */
    private loDeSuCuerpo(): Pick<AdquirirRazaMutadaDto, 'cuerpo' | 'deja' | 'pg'> {
        const { rasgos, ...demas } = this.preguntas.respuestas;
        return { cuerpo: rasgos ? { rasgos } : {}, ...demas };
    }

    /**
     * El paso al que se refiere un error de la API: los de la raza (`field: idRaza`: su momento, sus prerrequisitos, sus DG,
     * la mutación sobre otra), en «Raza»; lo que cuesta (`dinero_insuficiente`, `experiencia_insuficiente`, también con
     * `idRaza`), la edad (`ficha.personaje.edad`) y lo demás de la ficha, en el resumen.
     */
    pasoDelError(field: string, code = ''): PasoMutacion {
        if (field === 'idRaza' && !ERRORES_DEL_COSTE.has(code))
            return 'raza';
        // La conversión: la tirada, en los PG; la clase que pierde el nivel, en el nivel.
        if (field.startsWith('pg') && this.pasos.includes('pg'))
            return 'pg';
        if (field === 'idClase' && this.pasos.includes('nivel'))
            return 'nivel';
        return 'resumen';
    }

    /** «Volver al resumen» desde el paso de un error. */
    volverAlResumen(): void {
        this.paso = 'resumen';
    }

    async descartar(): Promise<void> {
        if (!await confirmarEmpezarDeNuevo('Empezar de nuevo', 'Se pierde la raza mutada elegida y lo que has elegido con ella.'))
            return;
        await this.reiniciar(false);
    }

    /** Vuelve a la lista con el motor como estaba (también tras un selector cerrado en la conversión). */
    private async reiniciar(conservarError = true): Promise<void> {
        const error = conservarError ? this.error : '';
        this.elegida = null;
        this.pasos = ['raza', 'resumen'];
        this.paso = 'raza';
        this.preguntas.olvidar();
        this.pierde = { dotes: 0, puntos: 0 };
        this.dotesQuePuedePerder = [];
        this.dotesPerdidas = [];
        this.rangos = [];
        this.rangosAplicados = false;
        this.dotesCambiadas = [];
        this.dotesResueltas = false;
        this.pg = null;
        this.cambios = [];
        this.poPagadasPorOtro = false;
        this.idClaseElegida = null;
        this.incrementoElegido = null;
        this.doteElegida = '';
        this.perdida = null;
        this.filasPerdida = [];
        this.delPrimerNivel = [];
        this.claseDeMonstruo = null;
        this.nivelMonstruoAplicado = false;
        this.daDg = true;
        this.carasDg = 0;
        this.primerDg = false;
        this.tiradas = [];
        this.tiradaElegida = null;
        this.sinPrerrequisitos = [];
        this.seleccionMutacion = null;
        this.antesConversion = null;
        this.alNombrar?.(null);
        this.error = error;
        await this.hidratar();
    }

    cancelar(): void {
        this.alTerminar?.();
    }
}

/** Los pasos tras los de la raza mutada: al llegar a uno, la conversión toma antes el nivel de su clase de monstruo. */
const PASOS_TRAS_LA_MUTACION: ReadonlySet<PasoMutacion> = new Set<PasoMutacion>(['incremento', 'pg', 'rangos', 'doteNivel', 'resumen']);

/** Los errores de lo que cuesta (con `field: idRaza`), que se enseñan en el resumen, donde está el coste. */
const ERRORES_DEL_COSTE: ReadonlySet<string> = new Set(['dinero_insuficiente', 'experiencia_insuficiente']);
