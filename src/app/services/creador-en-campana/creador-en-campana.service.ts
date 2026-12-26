import { Inject, Injectable, InjectionToken, signal } from '@angular/core';
import { Subscription, combineLatest, filter, firstValueFrom, take, timeout } from 'rxjs';
import Swal from 'sweetalert2';
import { nombreDeLaWeb } from 'src/app/config/webs-de-yosiftware';
import { Campana } from 'src/app/interfaces/campaña';
import { CampaignDetailViewModel } from 'src/app/interfaces/campaign-management';
import { environment } from 'src/environments/environment';
import { CampanaService } from '../campana.service';
import { NuevoPersonajeService } from '../nuevo-personaje.service';
import { EstadoPlataforma, PlatformSessionService } from '../platform-session.service';
import { PlatformSpacesService } from '../platform-spaces.service';
import { TemaWebService } from '../tema-web/tema-web.service';
import { UserService } from '../user.service';
import { normasDeCreacionAceptadas } from '../utils/normas-creacion';
import { MensajeAlMarco, MensajeroDelMarco } from './mensajes-del-marco';
import { PAGINA_INCRUSTADA, PaginaIncrustada, esModoEfectivo } from './pagina-incrustada';

/**
 * Por dónde va: hasta `reglas`, si puede crear en la campaña; en `creando` se ve el creador; lo demás, cómo ha acabado.
 */
export type FaseCreador =
    | 'cargando' | 'sin_sesion' | 'otra_cuenta' | 'invitacion' | 'no_esta' | 'archivada' | 'sin_permiso' | 'no_abre'
    | 'reglas' | 'creando' | 'no_guardado' | 'archivada_al_guardar' | 'creado';

/** El personaje, para nombrarlo al acabar («Kael», «Elfo · Mago 3»). */
export interface PersonajeCreado {
    id: number;
    nombre: string;
    linea: string;
    /** `false`: la campaña se archivó mientras lo creaba y lo ha guardado sin ella. */
    enLaCampana: boolean;
}

/** La API no ha guardado el personaje. Lo elegido sigue en el creador, que da cómo seguir. */
export interface FalloAlGuardar {
    code: string;
    nombre: string;
    /** El creador ya ha enseñado qué hay que corregir. */
    corregible: boolean;
    reintentar: () => void;
    guardarSinCampana: () => void;
}

/** Quien manda los mensajes a la web que enmarca, con los orígenes que pueden (`environment.creadorIncrustado`). */
export const MENSAJERO_DEL_MARCO = new InjectionToken<() => MensajeroDelMarco>('MENSAJERO_DEL_MARCO', {
    providedIn: 'root',
    factory: () => () => new MensajeroDelMarco(window, environment.creadorIncrustado.origenes),
});

const FASES_DE_ENTRADA: readonly FaseCreador[] = ['cargando', 'sin_sesion', 'otra_cuenta', 'invitacion', 'no_esta', 'archivada', 'sin_permiso', 'no_abre'];
const ESPERA_DE_LA_SESION_MS = 20_000;
/** La copia de la pertenencia puede ir por detrás de la plataforma: su error es el de quien no está. */
const SIN_ACCESO: readonly number[] = [403, 404];

/**
 * Crear un personaje en una campaña que ya viene elegida (docs/publica/CREADOR_INCRUSTADO.md): la página incrustada en
 * Crónica y su enlace normal. Comprueba quién es y si puede crear ahí, guarda el permiso de la aventura y cuenta lo que
 * pasa a la web que la enmarca. El creador es el de siempre, con la campaña fija.
 */
@Injectable({ providedIn: 'root' })
export class CreadorEnCampanaService {
    /** Hay una creación con la campaña puesta (si no, «Nuevo personaje» es el de siempre). */
    readonly activo = signal(false);
    readonly fase = signal<FaseCreador>('cargando');
    readonly detalle = signal<CampaignDetailViewModel | null>(null);
    /** El nombre de la campaña cuando no se está en ella, si se llega a saber (la invitación o la entrada). */
    readonly nombreAjeno = signal('');
    readonly alias = signal('');
    readonly ocupado = signal(false);
    readonly personaje = signal<PersonajeCreado | null>(null);
    readonly fallo = signal<FalloAlGuardar | null>(null);
    /** La campaña fija del creador; `null` hasta empezar. */
    readonly campana = signal<Campana | null>(null);
    readonly aceptaAventura = signal(false);

    readonly incrustado: boolean;
    private idCampana: number | null = null;
    private idInvitacion: number | null = null;
    private sinGuardar = false;
    /** Lo que llega de una comprobación anterior (otra sesión, un reintento) no cuenta. */
    private vuelta = 0;
    /** La vuelta que se está comprobando: el SDK avisa varias veces de la misma sesión. */
    private comprobando = -1;
    private ultimoAviso = '';
    private mensajero: MensajeroDelMarco | null = null;
    private sesionSub: Subscription | null = null;

    constructor(
        private sesion: PlatformSessionService,
        private usuario: UserService,
        private campanas: CampanaService,
        private espacios: PlatformSpacesService,
        private tema: TemaWebService,
        private creacion: NuevoPersonajeService,
        @Inject(PAGINA_INCRUSTADA) private pagina: PaginaIncrustada | null,
        @Inject(MENSAJERO_DEL_MARCO) private crearMensajero: () => MensajeroDelMarco,
    ) {
        this.incrustado = pagina !== null;
    }

    get nombreCampana(): string {
        return this.detalle()?.campaign.nombre ?? this.nombreAjeno();
    }

    /** El nombre de la web que dirige la campaña, si la dirige otra; si no, `null` y no hay permiso que dar. */
    get webQueDirige(): string | null {
        const detalle = this.detalle();
        return detalle?.tipo === 'aventura' ? nombreDeLaWeb(detalle.enlace?.servicio) ?? 'La aventura' : null;
    }

    /** La página incrustada, al cargar. */
    abrirIncrustado(): void {
        if (!this.pagina || this.activo())
            return;
        this.tema.pintarEnUnMarco(this.pagina.modo);
        this.mensajero = this.crearMensajero();
        this.mensajero.escuchar((mensaje) => {
            if (mensaje.tipo === 'tema' && esModoEfectivo(mensaje['tema']))
                this.tema.pintarEnUnMarco(mensaje['tema']);
        });
        this.abrir(this.pagina.idCampana, true);
    }

    abrir(idCampana: number | null, avisarDeLaCarga: boolean = false): void {
        this.cerrar();
        this.idCampana = idCampana;
        this.activo.set(true);
        if (avisarDeLaCarga)
            this.avisar({ tipo: 'cargado' });
        if (idCampana === null) {
            this.noSeAbre('no_esta', 'campana_no_valida');
            return;
        }
        this.sesionSub = combineLatest([this.sesion.estado$, this.usuario.isLoggedIn$])
            .subscribe(([estado, dentro]) => this.alCambiarSesion(estado, dentro));
    }

    /** Se cierra la pestaña o se vuelve a empezar: no queda nada. */
    cerrar(): void {
        this.vuelta++;
        this.sesionSub?.unsubscribe();
        this.sesionSub = null;
        this.activo.set(false);
        this.fase.set('cargando');
        this.detalle.set(null);
        this.nombreAjeno.set('');
        this.idInvitacion = null;
        this.volverAEmpezar();
    }

    /**
     * Quitar la sesión o cambiar de cuenta recarga la página (`PlatformSessionService`); aquí solo llega la primera
     * sesión, o que vuelva la plataforma. Con las reglas a la vista ya no cambia nada.
     */
    private alCambiarSesion(estado: EstadoPlataforma, dentro: boolean): void {
        if (!FASES_DE_ENTRADA.includes(this.fase()))
            return;
        if (estado.tipo === 'comprobando') {
            this.fase.set('cargando');
            return;
        }
        if (estado.tipo === 'no_disponible') {
            this.noSeAbre('no_abre', 'sin_conexion');
            return;
        }
        if (estado.tipo === 'sin_sesion') {
            this.vuelta++;
            this.fase.set('sin_sesion');
            this.avisar({ tipo: 'sin_sesion' });
            return;
        }
        this.alias.set(estado.cuenta.alias);
        const esperada = this.pagina?.cuentaEsperada ?? null;
        if (esperada !== null && esperada !== estado.cuenta.id) {
            this.vuelta++;
            this.fase.set('otra_cuenta');
            this.avisar({ tipo: 'otra_cuenta', cuenta: estado.cuenta.id, esperada });
            return;
        }
        if (!dentro)
            void this.esperarALosDatos();
        else if (this.comprobando !== this.vuelta && (this.fase() === 'cargando' || this.fase() === 'sin_sesion' || this.fase() === 'no_abre'))
            void this.comprobar();
    }

    /** Con sesión en la plataforma, la de los datos de Rol llega después; si no llega, no se ha podido abrir. */
    private async esperarALosDatos(): Promise<void> {
        const vuelta = ++this.vuelta;
        this.fase.set('cargando');
        await new Promise((resolver) => setTimeout(resolver, ESPERA_DE_LA_SESION_MS));
        if (vuelta === this.vuelta)
            this.noSeAbre('no_abre', 'sin_conexion');
    }

    /** Si puede crear en la campaña. Lo decide la API: la dirección no vale de nada. */
    private async comprobar(): Promise<void> {
        const id = this.idCampana;
        if (id === null)
            return;
        const vuelta = ++this.vuelta;
        this.comprobando = vuelta;
        this.fase.set('cargando');
        try {
            const detalle = await this.leerCampana(id);
            if (vuelta !== this.vuelta)
                return;
            if (!detalle) {
                await this.ofrecerInvitacion(id, vuelta);
                return;
            }
            this.detalle.set(detalle);
            if (detalle.archivada) {
                this.noSeAbre('archivada', 'campana_archivada');
                return;
            }
            const puede = await this.puedeCrear();
            if (vuelta !== this.vuelta)
                return;
            if (!puede) {
                this.noSeAbre('sin_permiso', 'sin_permiso');
                return;
            }
            this.fase.set('reglas');
            this.avisar({ tipo: 'listo', cuenta: this.sesion.cuenta?.id ?? '' });
        } catch {
            if (vuelta === this.vuelta)
                this.noSeAbre('no_abre', 'sin_conexion');
        }
    }

    /** El detalle, o `null` si no está en ella. Recién aceptada una invitación, Rol se pone al día y se vuelve a mirar. */
    private async leerCampana(id: number): Promise<CampaignDetailViewModel | null> {
        try {
            return await this.campanas.getCampaignDetail(id);
        } catch (error) {
            if (!esSinAcceso(error))
                throw error;
        }
        await this.campanas.syncMembership(id);
        try {
            return await this.campanas.getCampaignDetail(id);
        } catch (error) {
            if (!esSinAcceso(error))
                throw error;
            return null;
        }
    }

    private async ofrecerInvitacion(id: number, vuelta: number): Promise<void> {
        const invitacion = (await this.espacios.misInvitaciones()).find((una) => una.espacio.idExterno === `campana-${id}`);
        if (vuelta !== this.vuelta)
            return;
        if (invitacion) {
            this.idInvitacion = invitacion.id;
            this.nombreAjeno.set(invitacion.espacio.nombre);
            this.fase.set('invitacion');
            return;
        }
        const entrada = await this.campanas.getCampaignEntry(id).catch(() => null);
        if (vuelta !== this.vuelta)
            return;
        this.nombreAjeno.set(entrada?.nombre ?? '');
        this.noSeAbre('no_esta', 'fuera_de_la_campana');
    }

    /** El permiso llega con su perfil de Rol, después de entrar. */
    private async puedeCrear(): Promise<boolean> {
        await firstValueFrom(this.usuario.currentPrivateProfile$.pipe(
            filter((perfil) => perfil !== null), take(1), timeout({ first: ESPERA_DE_LA_SESION_MS }),
        ));
        return this.usuario.can('personajes', 'create');
    }

    entrar(): Promise<void> {
        return this.mientras(async () => void await this.sesion.entrar());
    }

    cambiarDeCuenta(): Promise<void> {
        return this.mientras(async () => void await this.sesion.cambiarCuenta());
    }

    reintentar(): void {
        const fallo = this.fallo();
        if (!fallo) {
            // No respondía la plataforma o no llegó la sesión de los datos de Rol, que solo se pide al entrar: se carga entera.
            if (this.sesion.estado.tipo === 'no_disponible' || !this.usuario.IsLoggedIn)
                this.recargar();
            else
                void this.comprobar();
            return;
        }
        this.fallo.set(null);
        this.fase.set('creando');
        fallo.reintentar();
    }

    aceptarInvitacion(): Promise<void> {
        return this.mientras(async () => {
            if (this.idInvitacion === null)
                return;
            await this.espacios.aceptarInvitacion(this.idInvitacion);
            await this.comprobar();
        });
    }

    rechazarInvitacion(): Promise<void> {
        return this.mientras(async () => {
            if (this.idInvitacion === null)
                return;
            await this.espacios.rechazarInvitacion(this.idInvitacion);
            this.idInvitacion = null;
            this.noSeAbre('no_esta', 'fuera_de_la_campana');
        });
    }

    /** «Empezar», con las normas de Rol por delante si le faltan. */
    async empezar(aceptaAventura: boolean): Promise<void> {
        const detalle = this.detalle();
        if (!detalle || this.ocupado() || (this.webQueDirige !== null && !aceptaAventura))
            return;
        await this.mientras(async () => {
            if (!await normasDeCreacionAceptadas(this.usuario))
                return;
            this.aceptaAventura.set(this.webQueDirige !== null && aceptaAventura);
            this.campana.set(campanaDelCreador(detalle));
            this.fase.set('creando');
        });
    }

    /** Si hay algo elegido que se perdería al cerrar. */
    alCambiarLoElegido(sinGuardar: boolean): void {
        if (this.sinGuardar === sinGuardar)
            return;
        this.sinGuardar = sinGuardar;
        this.avisar({ tipo: 'cambios', sinGuardar });
    }

    /** La ×: con algo elegido, se confirma. Devuelve `true` si lo deja. */
    async cancelar(nombre: string = ''): Promise<boolean> {
        if (this.personaje()) {
            this.terminar();
            return false;
        }
        if (this.sinGuardar) {
            const respuesta = await Swal.fire({
                title: `¿Dejar ${nombre ? `a ${nombre}` : 'el personaje'} a medias?`,
                text: 'Se pierde todo lo que has elegido.',
                showCancelButton: true,
                confirmButtonText: 'Dejarlo',
                cancelButtonText: 'Seguir con él',
                focusCancel: true,
            });
            if (!respuesta.isConfirmed)
                return false;
        }
        this.creacion.resetearCreacionNuevoPersonaje();
        this.volverAEmpezar();
        this.fase.set('reglas');
        this.avisar({ tipo: 'cancelado' });
        return true;
    }

    /** El personaje ya existe; puede quedarle la compra del equipo. */
    alGuardar(personaje: PersonajeCreado): void {
        this.personaje.set(personaje);
        this.fallo.set(null);
        this.sinGuardar = false;
        if (personaje.enLaCampana)
            this.avisar({ tipo: 'creado', idPersonaje: personaje.id });
    }

    alFallar(fallo: FalloAlGuardar): void {
        if (fallo.code || !fallo.corregible)
            this.avisar({ tipo: 'error', code: fallo.code || 'sin_conexion', momento: 'guardar' });
        if (fallo.corregible)
            return;
        this.fallo.set(fallo);
        this.fase.set(fallo.code === 'campana_archivada' ? 'archivada_al_guardar' : 'no_guardado');
    }

    crearSinCampana(): void {
        const fallo = this.fallo();
        if (!fallo)
            return;
        this.fallo.set(null);
        this.fase.set('creando');
        fallo.guardarSinCampana();
    }

    terminar(): void {
        this.fase.set('creado');
    }

    /** «Volver a la aventura»: lo cierra la otra web. Sin entrar en la campaña, para ella es como dejarlo. */
    volver(): void {
        const personaje = this.personaje();
        this.avisar(personaje?.enLaCampana ? { tipo: 'terminado', idPersonaje: personaje.id } : { tipo: 'cancelado' });
    }

    protected recargar(): void {
        window.location.reload();
    }

    private volverAEmpezar(): void {
        this.campana.set(null);
        this.aceptaAventura.set(false);
        this.personaje.set(null);
        this.fallo.set(null);
        this.ocupado.set(false);
        this.sinGuardar = false;
        this.ultimoAviso = '';
    }

    private noSeAbre(fase: FaseCreador, code: string): void {
        this.vuelta++;
        this.fase.set(fase);
        this.avisar({ tipo: 'error', code, momento: 'abrir' });
    }

    private async mientras(accion: () => Promise<void>): Promise<void> {
        if (this.ocupado())
            return;
        this.ocupado.set(true);
        try {
            await accion();
        } catch {
            this.noSeAbre('no_abre', 'sin_conexion');
        } finally {
            this.ocupado.set(false);
        }
    }

    /** Lo mismo dos veces seguidas (la sesión avisa más de una vez al cargar), una sola. */
    private avisar(mensaje: MensajeAlMarco): void {
        if (!this.mensajero)
            return;
        const firma = JSON.stringify(mensaje);
        if (firma === this.ultimoAviso && mensaje.tipo !== 'error')
            return;
        this.ultimoAviso = firma;
        this.mensajero.enviar(this.idCampana, mensaje);
    }
}

function esSinAcceso(error: unknown): boolean {
    return SIN_ACCESO.includes(Number((error as { status?: unknown } | null)?.status));
}

function campanaDelCreador(detalle: CampaignDetailViewModel): Campana {
    return {
        Id: detalle.campaign.id,
        Nombre: detalle.campaign.nombre,
        CampaignRole: detalle.campaign.campaignRole,
        Tramas: detalle.tramas.map((trama) => ({
            Id: trama.id,
            Nombre: trama.nombre,
            VisibleParaJugadores: trama.visibleParaJugadores,
            Subtramas: trama.subtramas.map((subtrama) => ({ Id: subtrama.id, Nombre: subtrama.nombre, VisibleParaJugadores: subtrama.visibleParaJugadores })),
        })),
    };
}
