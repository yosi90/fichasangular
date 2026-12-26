import { HttpHeaders } from '@angular/common/http';
import { Inject, Injectable, NgZone, Optional } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { NormasDeRol } from 'src/app/interfaces/normas-rol';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { environment } from 'src/environments/environment';
import { PAGINA_INCRUSTADA, PaginaIncrustada } from './creador-en-campana/pagina-incrustada';
import { TurnoDeVentanasService } from './turno-de-ventanas.service';

// La cuenta de Yosiftware en el navegador, por el SDK de la plataforma (ecosistema-kit/ACCESO.md). Rol no tiene
// formularios ni sesión propios: el SDK abre el acceso de Yosiftware sobre la web y da tokens de corta duración,
// que guarda él en memoria (nunca aquí).

export interface CuentaPlataforma {
    id: string;
    alias: string;
    correo: string | null;
    correoVerificado?: boolean;
    estado?: string;
    propietario?: boolean;
}

export interface RestriccionesPlataforma {
    alcances: string[];
    hasta?: string | number | null;
}

/**
 * La versión de las normas propias de Rol que la persona aún no ha aceptado, como la da el estado del SDK: la de
 * `GET /v1/webs/rol/normas` sin el texto. Con `data-normas="al-crear"` el SDK no las enseña al entrar; la web las pide
 * al crear (`PlatformSessionService.normasDeLaWeb`).
 */
export type NormasPendientesPlataforma = Omit<NormasDeRol, 'texto'>;

export type EstadoPlataforma =
    | { tipo: 'comprobando' }
    | { tipo: 'sin_sesion'; motivo?: string }
    | { tipo: 'no_disponible' }
    | { tipo: 'con_sesion'; cuenta: CuentaPlataforma; restricciones?: RestriccionesPlataforma; normasPendientes?: NormasPendientesPlataforma };

export interface DenunciaPlataforma {
    tipo: string;
    referencia: string | number;
    nombre?: string;
    extracto?: string;
    persona?: string;
}

/** Una conversación de la bandeja del chat de la plataforma: lo que Rol usa para titular su ventana. */
export interface ConversacionChatPlataforma {
    id: number;
    tipo: 'directa' | 'grupo' | 'web';
    titulo: string | null;
    /** En las directas, la otra persona. */
    persona: { id: string; alias: string; nombre: string | null; avatar: { miniatura: string } | null; borrada?: boolean } | null;
    web: { clave: string; nombre: string } | null;
}

/** Lo que avisa la ventana de invitaciones del SDK al aceptar una (evento `yosiftware:espacio`). */
export interface EspacioAceptado {
    id: number;
    idExterno: string;
}

/**
 * Un encargo entre webs que ha pedido Rol (ecosistema-kit/ENCARGOS.md, SDK 1.23): lo que usa la web de lo que da el SDK
 * en los eventos de `<yosi-encargos>` (`EncargoDeYosiftware` en sus tipos).
 */
export interface EncargoPlataforma {
    id: string;
    estado: 'pendiente' | 'entregado' | 'recogido' | 'cancelado' | 'caducado';
    titulo: string;
    /** La web que lo hace («p.i.c.»). */
    nombreDestino: string;
    idExterno: string | null;
}

/** Un aviso propio de Rol para la cola de la plataforma (`yosiftware.avisos.mostrar`, SDK 1.34; ecosistema-kit/AVISOS.md). */
export interface AvisoPlataforma {
    texto: string;
    /** Su icono, su color y, sin `duracion`, lo que dura. */
    tipo: 'info' | 'exito' | 'aviso' | 'error';
    /** Otro con la misma etiqueta lo sustituye en su sitio y suma «×2». */
    etiqueta?: string;
    /** En ms, desde que se ve; sin ella, la del SDK según el tipo. */
    duracion?: number;
    /** Líneas debajo del texto. */
    lista?: string[];
}

/** Bloque de ajustes de Rol en la plataforma (`yosiftware.ajustes`): solo lo lee y lo escribe esta web. */
export interface BloqueAjustes {
    version: number;
    documento: Record<string, unknown>;
}

// Lo que usa Rol del SDK (los tipos completos están en <SDK>/sdk/v1/yosiftware.d.ts).
interface YosiftwareSdk {
    readonly estado: EstadoPlataforma;
    listo(): Promise<EstadoPlataforma>;
    alCambiar(oyente: (estado: EstadoPlataforma) => void): () => void;
    entrar(opciones?: { vista?: 'entrar' | 'registro' }): Promise<boolean>;
    salir(): Promise<void>;
    cambiarCuenta(): Promise<boolean>;
    token(): Promise<string | null>;
    tokenPlataforma(): Promise<string | null>;
    editarPerfil(): Promise<boolean>;
    privacidad(opciones?: { recorrido?: boolean }): Promise<void>;
    reportar(opciones?: { tipo?: 'error' | 'propuesta' }): Promise<boolean>;
    denunciar(datos: DenunciaPlataforma): Promise<boolean>;
    normasDeLaWeb(opciones?: { motivo?: string }): Promise<boolean>;
    /** SDK 1.32 (kit 1.80): pide el código del correo sin confirmar; `true` si se confirma, con la sesión renovada. */
    confirmarCorreo(): Promise<boolean>;
    chat: {
        abrir(idConversacion?: number): boolean;
        directa(idCuenta: string): Promise<number | null>;
        alCambiarNoLeidos(oyente: (noLeidos: number) => void): () => void;
        conversaciones(): Promise<ConversacionChatPlataforma[] | null>;
    };
    ajustes: {
        leer(): Promise<BloqueAjustes | null>;
        guardar(cambios: Record<string, unknown>): Promise<BloqueAjustes>;
    };
    espacios: {
        verInvitaciones(opciones?: { codigo?: string }): Promise<void>;
    };
    /** Los encargos que pide Rol (`<yosi-encargos>`); sin sesión resuelven `null` y los errores llevan `code`. */
    encargos: {
        imagenes(id: string): Promise<Blob[] | null>;
        recoger(id: string): Promise<EncargoPlataforma | null>;
    };
    /** La cola de los avisos emergentes de la página, la de la campana y la de Rol (SDK 1.34). */
    avisos: {
        mostrar(opciones: AvisoPlataforma): unknown;
    };
}

const REINTENTO_SDK_MS = 60_000;

let instancia: PlatformSessionService | null = null;

/**
 * La página se está recargando porque ha cambiado la cuenta: quien avise al salir de la página («¿Seguro que quieres
 * salir?») no debe frenarlo, o se quedaría a la vista lo de la cuenta anterior.
 */
export function recargandoPorCambioDeIdentidad(): boolean {
    return instancia?.recargando ?? false;
}

/** Token de la API de Rol (audiencia `fichas-api`) para la petición que se va a hacer. No se guarda. */
export function obtenerTokenApi(): Promise<string> {
    if (!instancia)
        return Promise.reject(ProfileApiError.sinSesion('sin_sesion'));
    return instancia.tokenApi();
}

/** Por qué no se ha podido montar la cabecera de la API: sin sesión de Firebase o sin token. */
export type MotivoSinCabeceraApi = 'sin_sesion' | 'sin_token';

/**
 * Cabecera `Authorization` con el token de la API de Rol, para los servicios que además exigen la sesión de Firebase ya
 * abierta (`auth.currentUser`, la del token que da `POST /usuarios/me/firebase-token`). Quien enseñe otro error a la
 * persona lo construye con `crearError`.
 */
export async function cabeceraApiConFirebase(
    auth: { currentUser: unknown } | null | undefined,
    crearError: (motivo: MotivoSinCabeceraApi) => Error = ProfileApiError.sinSesion,
): Promise<{ Authorization: string }> {
    if (!auth?.currentUser)
        throw crearError('sin_sesion');

    const idToken = await obtenerTokenApi();
    if (`${idToken ?? ''}`.trim().length < 1)
        throw crearError('sin_token');

    return { Authorization: `Bearer ${idToken}` };
}

/**
 * Cabeceras para la API de la plataforma (`/v1/...`) con el token de la persona (audiencia `cuentas`); con cuerpo, también
 * el tipo JSON. Si no hay sesión, falla como `tokenPlataforma()`.
 */
export async function cabecerasPlataforma(sesion: Pick<PlatformSessionService, 'tokenPlataforma'>, conCuerpo: boolean = false): Promise<HttpHeaders> {
    const token = await sesion.tokenPlataforma();
    const headers = new HttpHeaders({ Authorization: `Bearer ${token}`, Accept: 'application/json' });
    return conCuerpo ? headers.set('Content-Type', 'application/json') : headers;
}

@Injectable({
    providedIn: 'root'
})
export class PlatformSessionService {
    private readonly estadoSubject = new BehaviorSubject<EstadoPlataforma>({ tipo: 'comprobando' });
    private cargaSdk: Promise<YosiftwareSdk> | null = null;
    /** El SDK, en cuanto carga la primera vez (lo resuelve `cargarSdk`, también en un reintento). */
    private resolverSdkCargado!: (sdk: YosiftwareSdk) => void;
    private readonly sdkCargado = new Promise<YosiftwareSdk>((resolve) => this.resolverSdkCargado = resolve);
    private iniciado = false;
    /** La ventana del código del correo, abierta (`ofrecerConfirmarCorreo`), y si ya la cerraron con «Ahora no». */
    private confirmacionCorreo: Promise<boolean> | null = null;
    private correoAplazado = false;
    /** La última cuenta que ha visto la web en esta carga de la página. */
    private cuentaConfirmada: string | null = null;
    recargando = false;

    private readonly espacioAceptadoSubject = new Subject<EspacioAceptado>();

    readonly estado$ = this.estadoSubject.asObservable();
    /** Se ha aceptado una invitación a una campaña en la ventana del SDK (ecosistema-kit/ESPACIOS.md). */
    readonly espacioAceptado$ = this.espacioAceptadoSubject.asObservable();

    constructor(
        private zone: NgZone,
        @Optional() private turnoVentanas?: TurnoDeVentanasService,
        @Optional() @Inject(PAGINA_INCRUSTADA) private pagina: PaginaIncrustada | null = null,
    ) {
        instancia = this;
    }

    get estado(): EstadoPlataforma {
        return this.estadoSubject.value;
    }

    get cuenta(): CuentaPlataforma | null {
        const estado = this.estadoSubject.value;
        return estado.tipo === 'con_sesion' ? estado.cuenta : null;
    }

    /** La APK de 3.5 Companion, que sirve la plataforma desde «Apps» de la web social (`GET /v1/webs/rol/apk`). */
    readonly urlCompanion = `${environment.plataforma.apiUrl}/v1/webs/rol/apk`;

    /** URL de la web social, con una vista si se pide (`cuenta`, `privacidad`, `moderacion`…). */
    urlSocial(vista?: string): string {
        const base = environment.plataforma.socialUrl;
        return vista ? `${base}/?vista=${encodeURIComponent(vista)}` : base;
    }

    iniciar(): void {
        if (this.iniciado)
            return;
        this.iniciado = true;
        void this.conectar();
    }

    async tokenApi(): Promise<string> {
        return this.tokenDeLaCuentaVigente((sdk) => sdk.token());
    }

    /** Token de la API de la plataforma (audiencia `cuentas`), para lo social de las páginas de comunidad. */
    async tokenPlataforma(): Promise<string> {
        return this.tokenDeLaCuentaVigente((sdk) => sdk.tokenPlataforma());
    }

    /**
     * Un token del SDK solo si sigue siendo de la cuenta que ve esta página (ecosistema-kit/CAMBIO_DE_CUENTA.md). Las
     * llamadas de Rol van con `HttpClient`, no con `yosiftware.fetch`, así que se protegen aquí: si la cuenta ha cambiado
     * o la página ya se está recargando por eso, falla con `CAMBIO_DE_IDENTIDAD`, antes de pedirlo y después (el SDK pudo
     * confirmar la cuenta nueva mientras se esperaba). `window.location.reload()` no para el JavaScript al momento: así
     * una acción que empezó con A no sale con el token de B en lo que tarda en irse la página.
     */
    private async tokenDeLaCuentaVigente(pedir: (sdk: YosiftwareSdk) => Promise<string | null>): Promise<string> {
        const token = await this.conLaCuentaVigente(pedir);
        if (!token)
            throw ProfileApiError.sinSesion('sin_sesion');
        return token;
    }

    /**
     * Lo que pide [accion] al SDK, solo si la cuenta sigue siendo la que ve esta página antes y después de pedirlo; si
     * no, falla con `CAMBIO_DE_IDENTIDAD` y la página se recarga (ver `tokenDeLaCuentaVigente`).
     */
    private async conLaCuentaVigente<T>(accion: (sdk: YosiftwareSdk) => Promise<T>): Promise<T> {
        this.comprobarCuentaVigente();
        const sdk = await this.cargarSdk();
        this.comprobarCuentaVigente(sdk);
        const resultado = await accion(sdk);
        this.comprobarCuentaVigente(sdk);
        return resultado;
    }

    private comprobarCuentaVigente(sdk?: YosiftwareSdk): void {
        if (!this.recargando && sdk && this.esOtraIdentidad(sdk.estado))
            this.recargarPorCambioDeIdentidad();
        if (this.recargando)
            throw ProfileApiError.cambioDeIdentidad();
    }

    /** Si [estado] ya no es la cuenta que ha visto esta página: otra cuenta o sin sesión (sin red, no). */
    private esOtraIdentidad(estado: EstadoPlataforma): boolean {
        return this.cuentaConfirmada !== null
            && (estado.tipo === 'sin_sesion' || (estado.tipo === 'con_sesion' && estado.cuenta.id !== this.cuentaConfirmada));
    }

    async entrar(vista: 'entrar' | 'registro' = 'entrar'): Promise<boolean> {
        return (await this.cargarSdk()).entrar({ vista });
    }

    /** Las cuentas guardadas del navegador, para elegir otra: vale para todas las webs, y la página se recarga con ella. */
    async cambiarCuenta(): Promise<boolean> {
        return (await this.cargarSdk()).cambiarCuenta();
    }

    async salir(): Promise<void> {
        await (await this.cargarSdk()).salir();
    }

    async editarPerfil(): Promise<boolean> {
        return (await this.cargarSdk()).editarPerfil();
    }

    async privacidad(): Promise<void> {
        await (await this.cargarSdk()).privacidad();
    }

    async reportar(tipo?: 'error' | 'propuesta'): Promise<boolean> {
        return (await this.cargarSdk()).reportar(tipo ? { tipo } : undefined);
    }

    async denunciar(datos: DenunciaPlataforma): Promise<boolean> {
        return (await this.cargarSdk()).denunciar(datos);
    }

    /**
     * Abre el chat flotante de la plataforma (`<yosi-chat>`, solo en el móvil), en una conversación si se indica
     * (ecosistema-kit/CHAT.md). En escritorio, el chat es el de Rol: `ChatFloatingService.abrir`.
     */
    async abrirChat(idConversacion?: number): Promise<boolean> {
        return (await this.cargarSdk()).chat.abrir(idConversacion);
    }

    /**
     * La conversación directa con una amistad (la crea si no existía) y su id; `null` sin sesión. Si no sois amistades,
     * el SDK falla con `code: "solo_entre_amistades"` (ecosistema-kit/CHAT.md).
     */
    conversacionDirecta(idCuenta: string): Promise<number | null> {
        return this.conLaCuentaVigente((sdk) => sdk.chat.directa(idCuenta));
    }

    /**
     * Las normas propias de Rol, a demanda (SDK 1.31, ecosistema-kit/MODERACION.md): si faltan, el SDK abre su ventana,
     * que empieza por `motivo`. Resuelve `true` si ya estaban aceptadas o se aceptan ahora (con los tokens ya renovados,
     * sin `normasPendientes`) y `false` sin sesión o con «Ahora no».
     */
    normasDeLaWeb(motivo: string): Promise<boolean> {
        return this.conLaCuentaVigente((sdk) => sdk.normasDeLaWeb({ motivo }));
    }

    /**
     * Lo social de la plataforma ha respondido `403 correo_sin_confirmar` (kit 1.80, ACCESO.md «El correo sin
     * confirmar»): se ofrece confirmarlo con `yosiftware.confirmarCorreo()`, que abre la página del código. Varias
     * peticiones que fallan a la vez comparten la misma ventana. Si la persona la cierra («Ahora no»), las cargas no la
     * vuelven a abrir solas (ya se lo recuerda el SDK al entrar y cada día); una acción que pulse, sí (`porAccion`). La
     * que abre una carga espera su turno (`TurnoDeVentanasService`: la bienvenida de los temas va antes).
     * Resuelve `true` si se confirma, con los tokens ya renovados. Al cambiar de cuenta la página se recarga, y con ella
     * este estado.
     */
    ofrecerConfirmarCorreo(porAccion: boolean): Promise<boolean> {
        if (this.confirmacionCorreo)
            return this.confirmacionCorreo;
        if (!porAccion && this.correoAplazado)
            return Promise.resolve(false);
        const turno = porAccion || !this.turnoVentanas ? Promise.resolve() : this.turnoVentanas.esperarTurno();
        this.confirmacionCorreo = turno.then(() => this.confirmarCorreo())
            .then((confirmado) => {
                this.correoAplazado = !confirmado;
                return confirmado;
            })
            .catch(() => false)
            .finally(() => this.confirmacionCorreo = null);
        return this.confirmacionCorreo;
    }

    private confirmarCorreo(): Promise<boolean> {
        return this.conLaCuentaVigente(async (sdk) => typeof sdk.confirmarCorreo === 'function' && (await sdk.confirmarCorreo()) === true);
    }

    /**
     * Las imágenes que ha entregado la web de destino de un encargo de Rol, en orden (WebP; ecosistema-kit/ENCARGOS.md).
     * Sin sesión, ninguna. Solo de la cuenta que ve la página.
     */
    async imagenesDelEncargo(id: string): Promise<Blob[]> {
        return (await this.conLaCuentaVigente((sdk) => sdk.encargos.imagenes(id))) ?? [];
    }

    /** Rol ya ha guardado (o descartado) lo entregado: la plataforma lo borra y el botón del encargo vuelve. */
    async recogerEncargo(id: string): Promise<void> {
        await this.conLaCuentaVigente((sdk) => sdk.encargos.recoger(id));
    }

    /** Conversaciones con mensajes sin leer, más invitaciones a grupos: avisa ahora y en cada cambio. */
    async alCambiarNoLeidosChat(oyente: (noLeidos: number) => void): Promise<() => void> {
        const sdk = await this.cargarSdk();
        return sdk.chat.alCambiarNoLeidos((noLeidos) => this.zone.run(() => oyente(noLeidos)));
    }

    /** La bandeja del chat, la de actividad más reciente primero; `null` sin sesión. */
    async conversacionesChat(): Promise<ConversacionChatPlataforma[] | null> {
        return (await this.cargarSdk()).chat.conversaciones();
    }

    /**
     * La ventana de la plataforma con las invitaciones pendientes a campañas, para aceptarlas o rechazarlas. El SDK
     * la abre solo con los enlaces `#yosi-invitacion=<código>` (correo) y `#yosi-invitaciones` (campana).
     */
    async verInvitacionesEspacios(): Promise<void> {
        await (await this.cargarSdk()).espacios.verInvitaciones();
    }

    /**
     * Un aviso propio de Rol en la cola de la plataforma (ecosistema-kit/AVISOS.md): espera su turno con los de la
     * campana, con un tope según el ancho, y el SDK lo anuncia al lector de pantalla. Fuera de la zona de Angular, para
     * que sus temporizadores no despierten la detección de cambios.
     */
    mostrarAviso(aviso: AvisoPlataforma): void {
        // Sin el SDK aún cargado, el aviso espera a que lo cargue `iniciar` (o su reintento) y sale entonces, en su orden.
        void this.sdkCargado.then((sdk) => this.zone.runOutsideAngular(() => sdk.avisos.mostrar(aviso)));
    }

    /** Los ajustes de Rol de la cuenta; `null` sin sesión. */
    async leerAjustes(): Promise<BloqueAjustes | null> {
        return (await this.cargarSdk()).ajustes.leer();
    }

    /** Guarda claves de primer nivel (`null` quita la clave) y devuelve el bloque resultante. */
    async guardarAjustes(cambios: Record<string, unknown>): Promise<BloqueAjustes> {
        return (await this.cargarSdk()).ajustes.guardar(cambios);
    }

    private async conectar(): Promise<void> {
        try {
            const sdk = await this.cargarSdk();
            sdk.alCambiar((estado) => this.zone.run(() => this.aplicarEstado(estado)));
            window.addEventListener('yosiftware:identidad', () => this.zone.run(() => {
                if (this.cuentaConfirmada)
                    this.recargarPorCambioDeIdentidad();
            }));
            window.addEventListener('yosiftware:espacio', (evento) => this.zone.run(() => this.alResolverInvitacion(evento)));
            this.abrirReporteDesdeUrl(sdk);
        } catch {
            this.estadoSubject.next({ tipo: 'no_disponible' });
            setTimeout(() => void this.conectar(), REINTENTO_SDK_MS);
        }
    }

    /**
     * Cambio de cuenta (ecosistema-kit/CAMBIO_DE_CUENTA.md): de A a B, de A a sin sesión, o el aviso
     * `yosiftware:identidad` del SDK (que llega antes de confirmar y cubre A → B → A). Rol guarda datos de la cuenta en
     * muchos servicios, pestañas, ventanas del chat, temporizadores y suscripciones; en vez de limpiarlos uno a uno, la
     * página se recarga antes de que nadie vea la cuenta nueva. Así nada de A queda en memoria ni llega tarde. Los
     * borradores de A se guardan con su `beforeunload`, en las claves de A (cada entorno tiene su origen y sus cuentas).
     */
    private aplicarEstado(estado: EstadoPlataforma): void {
        if (this.esOtraIdentidad(estado)) {
            this.recargarPorCambioDeIdentidad();
            return;
        }
        if (estado.tipo === 'con_sesion')
            this.cuentaConfirmada = estado.cuenta.id;
        this.estadoSubject.next(estado);
    }

    private recargarPorCambioDeIdentidad(): void {
        if (this.recargando)
            return;
        this.recargando = true;
        this.recargarPagina();
    }

    protected recargarPagina(): void {
        window.location.reload();
    }

    // El SDK se carga siempre de la plataforma, nunca se empaqueta. Si falla (sin red), se reintenta después.
    private cargarSdk(): Promise<YosiftwareSdk> {
        this.cargaSdk ??= new Promise<YosiftwareSdk>((resolve, reject) => {
            const existente = (window as any).yosiftware as YosiftwareSdk | undefined;
            if (existente) {
                resolve(existente);
                return;
            }
            const script = document.createElement('script');
            script.type = 'module';
            script.src = environment.plataforma.sdkUrl;
            // El aspecto de Rol para lo que pinta el SDK, también en sus ventanas (ecosistema-kit/ESTILOS.md).
            // Se sirve con `no-cache` (firebase.json); la versión fuerza a pedirla de nuevo a quien la guardó antes.
            script.dataset['estilos'] = '/assets/yosiftware.css?v=3';
            // Las normas de Rol solo cuentan para crear: el SDK no las enseña al entrar y la web las pide al pulsar crear
            // (`normasDeLaWeb`, SDK 1.31). El estado y el token siguen diciendo si faltan.
            script.dataset['normas'] = 'al-crear';
            // En la página incrustada, la invitación a la campaña la enseña Rol: el SDK no abre su ventana.
            if (this.pagina)
                script.dataset['invitaciones'] = 'propias';
            script.onload = () => {
                const sdk = (window as any).yosiftware as YosiftwareSdk | undefined;
                if (sdk)
                    resolve(sdk);
                else
                    reject(new Error('El SDK de la plataforma no se ha cargado.'));
            };
            script.onerror = () => {
                script.remove();
                reject(new Error('El SDK de la plataforma no responde.'));
            };
            document.head.appendChild(script);
        }).then((sdk) => {
            this.resolverSdkCargado(sdk);
            return sdk;
        }, (error: unknown) => {
            this.cargaSdk = null;
            throw error;
        });
        return this.cargaSdk;
    }

    private alResolverInvitacion(evento: Event): void {
        const detalle = (evento as CustomEvent).detail;
        const id = Number(detalle?.espacio?.id);
        if (detalle?.tipo !== 'aceptada' || !Number.isFinite(id))
            return;
        this.espacioAceptadoSubject.next({ id, idExterno: `${detalle.espacio.idExterno ?? ''}` });
    }

    // ?reportar: la APK 3.5 Companion abre aquí los errores y propuestas (ecosistema-kit/APK.md).
    private abrirReporteDesdeUrl(sdk: YosiftwareSdk): void {
        const url = new URL(window.location.href);
        if (!url.searchParams.has('reportar'))
            return;
        url.searchParams.delete('reportar');
        window.history.replaceState(window.history.state, '', url);
        void sdk.reportar();
    }
}
