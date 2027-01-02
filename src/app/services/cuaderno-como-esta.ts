import { ComoEsta, ComoEstaDto, ConsultaDeDescanso, DescansoDto, NoGastado } from 'src/app/interfaces/como-esta';
import { EventoSesionDto, RespuestaSesion, SesionPersonaje } from 'src/app/interfaces/sesiones';
import { esSesionDesactualizada, SesionesService } from './sesiones.service';
import { admiteCambios, estaMuerto } from './utils/como-esta';
import { textoTotal } from './utils/dados';
import { mensajeDeError } from './utils/error-api';
import { ultimaSesion } from './utils/sesiones-texto';

/** Lo que hace falta de las sesiones para apuntar cómo está. */
export type SesionesDelCuaderno = Pick<SesionesService, 'historial' | 'abrir' | 'apuntar' | 'deshacer' | 'comoEsta' | 'consultarDescanso'>;

/** Lo que se quiere apuntar, hecho con lo último que se sabe: las listas se mandan enteras. `null`, si ya no hay nada que apuntar. */
export type Apunte = (como: ComoEsta) => EventoSesionDto | null;

/** Lo que ya ha pasado al apuntar: `hecho`; `ha_cambiado` (o falta avisar de que se abre una sesión), y hay que volver a confirmarlo; `error`. */
export type ResultadoDeApunte = 'hecho' | 'ha_cambiado' | 'error';

/** Un envío: si se repite porque no llegó la respuesta, la API ya sabe que es el mismo. */
export interface EnvioDeApunte {
    apunte: Apunte;
    escena: string;
}

const SIN_SESION: ReadonlySet<string> = new Set(['sesion_cerrada', 'sin_sesion_abierta', 'sesion_no_encontrada', 'sesion_de_creacion']);

/** Lo que mira cada campo de lo que se manda, para saber si ha cambiado mientras tanto. */
const LO_QUE_MIRA: Partial<Record<keyof ComoEstaDto, readonly (keyof ComoEsta)[]>> = {
    cambio: ['situacion', 'pg', 'pgMaximos', 'noLetal', 'temporales'],
    estable: ['situacion', 'pg'],
    muerto: ['situacion', 'pg'],
    objetos: [],
};

/** La sesión 0 es la de la creación: en ella no se apunta cómo está. */
const esDeJuego = (numero: number | null): numero is number => numero !== null && numero > 0;

let siguienteEscena = 0;
const nuevaEscena = (): string => `web ${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${++siguienteEscena}`}`;

/**
 * Lo que se apunta de un personaje entre escenas: su estado de ahora, la sesión en la que queda y lo último, que se puede
 * deshacer. Lo comparten la franja de la ficha, su magia, sus usos y su equipo, y la tabla del grupo. Los envíos van de uno
 * en uno. Sin sesión abierta, el primero abre la siguiente, que antes se ha dicho (`avisoDeSesion`).
 */
export class CuadernoComoEsta {
    /** La sesión de juego abierta; sin `version`, aún no se ha leído. */
    private sesion: { numero: number; version: string; } | null = null;
    private sesionesLeidas = false;
    /** La lectura en marcha de la sesión que se abriría. */
    private preparacion: Promise<void> | null = null;
    /** Ha abierto una sesión que la ficha aún no conoce. */
    private haAbierto = false;
    private cola: Promise<unknown> = Promise.resolve();
    private pendientes = 0;

    /** Si decide los cambios de su ficha; `null`, sin haberlo leído. */
    decideLaFicha: boolean | null = null;
    /** El número de la sesión que se abriría; `null`, sin saberlo. */
    siguiente: number | null = null;
    ultimo: { texto: string; deshacible: boolean; } | null = null;
    /** Lo que no se ha podido gastar: una pieza que ya no tiene. */
    noGastados: NoGastado[] = [];
    error = '';
    /** Lo que ha cambiado mientras se escribía. */
    aviso = '';
    /** Lo que se puede repetir tal cual: falló la conexión o la API. */
    reintentable: EnvioDeApunte | null = null;

    /** @param alCambiar lo que hay que volver a pintar; `ficha`, si además hay que volver a leer la ficha. */
    constructor(private sesiones: SesionesDelCuaderno, readonly idPersonaje: number, public como: ComoEsta, sesionAbierta: { numero: number; version?: string; } | null,
        private alCambiar: (respuesta: RespuestaSesion | null, ficha: boolean) => void = () => undefined, private loAdmite = false) {
        this.sesion = sesionAbierta && esDeJuego(sesionAbierta.numero) ? { numero: sesionAbierta.numero, version: sesionAbierta.version ?? '' } : null;
    }

    get guardando(): boolean {
        return this.pendientes > 0;
    }

    /** Si se puede apuntar lo que le pasa (`cambio`, API 1.134.0). */
    get admiteCambios(): boolean {
        return this.loAdmite || admiteCambios(this.como);
    }

    /** Si puede gastar algo suyo: muerto, no. */
    get puedeGastar(): boolean {
        return !estaMuerto(this.como);
    }

    get haySesion(): boolean {
        return this.sesion !== null;
    }

    get numeroDeSesion(): number | null {
        return this.sesion?.numero ?? null;
    }

    /** «No tiene ninguna sesión abierta: se abre la 4.»; vacío, si tiene una. */
    get avisoDeSesion(): string {
        return this.sesion ? '' : `No tiene ninguna sesión abierta: se abre ${this.siguiente ? `la ${this.siguiente}` : 'una'}.`;
    }

    /** La ficha se ha vuelto a leer: lo que trae es lo de ahora, salvo que haya un envío en marcha. */
    poner(como: ComoEsta, sesionAbierta: number | null): void {
        if (this.guardando)
            return;
        this.como = como;
        const deJuego = esDeJuego(sesionAbierta) ? sesionAbierta : null;
        if (deJuego !== (this.sesion?.numero ?? null)) {
            this.sesion = deJuego === null ? null : { numero: deJuego, version: '' };
            this.sesionesLeidas = false;
            this.ultimo = null;
            if (!this.sesion)
                void this.prepararSesion();
        }
    }

    /** Qué número le tocaría a la sesión que se abre, para poder avisarlo. */
    async prepararSesion(): Promise<void> {
        if (this.sesion || this.sesionesLeidas)
            return;
        this.preparacion ??= this.leerSesion().catch(() => undefined).finally(() => this.preparacion = null);
        await this.preparacion;
    }

    apuntar(comoEsta: (como: ComoEsta) => ComoEstaDto | null, concepto = ''): Promise<ResultadoDeApunte> {
        return this.enviar((como) => {
            const suyo = comoEsta(como);
            return suyo ? { tipo: 'estado', comoEsta: suyo, ...(concepto.trim() ? { concepto: concepto.trim() } : {}) } : null;
        });
    }

    descansar(descanso: DescansoDto): Promise<ResultadoDeApunte> {
        return this.enviar(() => ({ tipo: 'descanso', ...descanso }));
    }

    /** Qué le devolvería, sin apuntarlo. */
    consultarDescanso(descanso: DescansoDto): Promise<ConsultaDeDescanso> {
        return this.sesiones.consultarDescanso(this.idPersonaje, descanso);
    }

    /** Si decide los cambios de su ficha: hay que saberlo antes de devolverle la vida. */
    async leerQuienDecide(): Promise<void> {
        if (this.decideLaFicha === null)
            await this.enCola(() => this.leerSesion()).catch(() => undefined);
    }

    /** Algo que apunta otra ruta en su sesión abierta (volver a la vida), en su turno; falla con el aviso, si hay que abrir una sin haberlo dicho. */
    enSuSesion = <T>(hacer: (version: string) => Promise<T>): Promise<T> => {
        const avisada = !this.sesion;
        return this.enCola(async () => {
            this.limpiar();
            if (!await this.conSesion(avisada))
                throw new Error(this.avisoDeSesion);
            try {
                return await hacer(this.sesion!.version);
            } finally {
                // La versión y cómo está son otras: la ficha se vuelve a leer.
                this.sesion = { numero: this.sesion!.numero, version: '' };
                this.ultimo = null;
            }
        });
    };

    reintentar(): Promise<ResultadoDeApunte> {
        const envio = this.reintentable;
        return envio ? this.encolar(envio) : Promise.resolve('hecho');
    }

    async deshacer(): Promise<void> {
        await this.enCola(async () => {
            if (!this.sesion || !this.ultimo?.deshacible)
                return;
            this.limpiar();
            try {
                if (!this.sesion.version)
                    await this.leerSesion();
                if (!this.sesion?.version)
                    return;
                const respuesta = await this.sesiones.deshacer(this.idPersonaje, this.sesion);
                this.ultimo = null;
                this.sesion = { numero: respuesta.sesion.numero, version: respuesta.sesion.version };
                this.como = respuesta.comoEsta ?? await this.sesiones.comoEsta(this.idPersonaje) ?? this.como;
                this.alCambiar(respuesta, true);
            } catch (error) {
                if (esSesionDesactualizada(error)) {
                    await this.releer().catch(() => undefined);
                    this.ultimo = null;
                    this.aviso = 'Alguien ha apuntado algo mientras tanto: ya no es lo último.';
                } else {
                    this.error = mensajeDeError(error, 'No se ha podido deshacer.');
                }
            }
        });
    }

    /** Olvida lo que se dijo del último envío: se empieza otro o se cierra el formulario. */
    limpiar(): void {
        this.error = '';
        this.aviso = '';
        this.reintentable = null;
        this.noGastados = [];
    }

    private enviar(apunte: Apunte): Promise<ResultadoDeApunte> {
        return this.encolar({ apunte, escena: nuevaEscena() });
    }

    private encolar(envio: EnvioDeApunte): Promise<ResultadoDeApunte> {
        // La sesión que se abre ya se ha dicho, si cuando se pulsó no había.
        const avisada = !this.sesion;
        return this.enCola(() => this.mandar(envio, avisada));
    }

    /** De uno en uno: dos toques seguidos no van con la misma versión. */
    private enCola<T>(hacer: () => Promise<T>): Promise<T> {
        this.pendientes++;
        const turno = this.cola.then(hacer);
        this.cola = turno.catch(() => undefined).then(() => { this.pendientes--; });
        return turno;
    }

    private async mandar(envio: EnvioDeApunte, avisada: boolean): Promise<ResultadoDeApunte> {
        this.limpiar();
        try {
            if (!await this.conSesion(avisada))
                return 'ha_cambiado';
            const enviado = await this.mandarlo(envio);
            if (!enviado)
                return this.aviso ? 'ha_cambiado' : 'hecho';
            this.leer(enviado.respuesta);
            // Las piezas gastadas y la sesión abierta están en la ficha, y no en la respuesta.
            const releer = this.haAbierto || enviado.evento.tipo === 'estado' && !!enviado.evento.comoEsta.objetos;
            this.haAbierto = false;
            this.alCambiar(enviado.respuesta, releer);
            return 'hecho';
        } catch (error) {
            return this.falla(envio, error);
        }
    }

    /** El envío y, si alguien apuntó a la vez, otra vez con lo de ahora; solo si no ha cambiado lo que se miraba. */
    private async mandarlo(envio: EnvioDeApunte): Promise<{ evento: EventoSesionDto; respuesta: RespuestaSesion; } | null> {
        for (let intento = 0; ; intento++) {
            const evento = envio.apunte(this.como);
            if (!evento)
                return null;
            try {
                const respuesta = await this.sesiones.apuntar(this.idPersonaje, this.sesion!, { ...evento, escena: envio.escena } as EventoSesionDto);
                return { evento, respuesta };
            } catch (error) {
                if (!esSesionDesactualizada(error) || intento > 1)
                    throw error;
                const antes = this.como;
                await this.releer();
                this.alCambiar(null, false);
                if (!this.sesion) {
                    this.aviso = this.avisoDeSesion;
                    return null;
                }
                if (haCambiado(evento, antes, this.como)) {
                    this.aviso = `Ha cambiado mientras tanto: ahora tiene ${textoTotal(this.como.pg)}.`;
                    return null;
                }
            }
        }
    }

    private leer(respuesta: RespuestaSesion): void {
        this.sesion = { numero: respuesta.sesion.numero, version: respuesta.sesion.version };
        this.como = respuesta.comoEsta ?? this.como;
        this.noGastados = respuesta.noGastados ?? [];
        const evento = respuesta.sesion.eventos.find((e) => e.id === respuesta.idEvento);
        this.ultimo = evento ? { texto: evento.texto, deshacible: evento.deshacible } : null;
    }

    private falla(envio: EnvioDeApunte, error: any): ResultadoDeApunte {
        if (SIN_SESION.has(`${error?.code ?? ''}`)) {
            this.sesion = null;
            this.sesionesLeidas = false;
            void this.prepararSesion().then(() => { this.aviso = this.avisoDeSesion; });
            return 'ha_cambiado';
        }
        // Lo que la API no deja, con su frase; lo que no ha llegado, para repetirlo.
        const estado = Number(error?.status ?? 0);
        if (estado >= 400 && estado < 500) {
            this.error = mensajeDeError(error, 'No se ha podido apuntar.');
        } else {
            this.error = `No se ha podido apuntar. Sigue en ${textoTotal(this.como.pg)}.`;
            this.reintentable = envio;
        }
        return 'error';
    }

    /** La sesión con su versión: la abierta o, si ya se ha dicho, una nueva. */
    private async conSesion(avisada: boolean): Promise<boolean> {
        await this.preparacion;
        if (!this.sesion?.version)
            await this.leerSesion();
        if (this.sesion)
            return true;
        if (!avisada) {
            this.aviso = this.avisoDeSesion;
            return false;
        }
        const { sesion } = await this.sesiones.abrir(this.idPersonaje);
        this.sesion = { numero: sesion.numero, version: sesion.version };
        this.haAbierto = true;
        return true;
    }

    private async leerSesion(): Promise<void> {
        const { sesiones, decideLaFicha } = await this.sesiones.historial(this.idPersonaje);
        this.decideLaFicha = decideLaFicha === true;
        const abierta = sesiones.find((s: SesionPersonaje) => s.estado === 'abierta' && esDeJuego(s.numero));
        this.sesion = abierta ? { numero: abierta.numero, version: abierta.version } : null;
        this.siguiente = abierta ? null : ultimaSesion(sesiones) + 1;
        this.sesionesLeidas = true;
    }

    private async releer(): Promise<void> {
        const [como] = await Promise.all([this.sesiones.comoEsta(this.idPersonaje), this.leerSesion()]);
        this.como = como ?? this.como;
    }
}

/** Si lo que se iba a cambiar ya no es lo que había. */
function haCambiado(evento: EventoSesionDto, antes: ComoEsta, ahora: ComoEsta): boolean {
    if (evento.tipo !== 'estado')
        return JSON.stringify(antes) !== JSON.stringify(ahora);
    const mira = Object.keys(evento.comoEsta).flatMap((clave) => LO_QUE_MIRA[clave as keyof ComoEstaDto] ?? [clave as keyof ComoEsta]);
    return mira.some((clave) => JSON.stringify(antes[clave]) !== JSON.stringify(ahora[clave]));
}
