import { BehaviorSubject } from 'rxjs';
import Swal from 'sweetalert2';
import { EstadoPlataforma } from '../platform-session.service';
import { CreadorEnCampanaService, PersonajeCreado } from './creador-en-campana.service';
import { MensajeDelMarco } from './mensajes-del-marco';

const KAEL: PersonajeCreado = { id: 50, nombre: 'Kael', linea: 'Elfo · Mago 3', enLaCampana: true };
const esperar = () => new Promise<void>((resolver) => setTimeout(resolver));
const conSesion = (id: string): EstadoPlataforma => ({ tipo: 'con_sesion', cuenta: { id, alias: `alias-${id}`, correo: null } });

function detalleDe(cambios: Record<string, unknown> = {}): any {
    return {
        campaign: { id: 7, nombre: 'El faro', campaignRole: 'jugador' }, members: [{ uid: 'ana', isActive: true }, { uid: 'luis', isActive: true }], tipo: 'aventura', enlace: { servicio: 'cronica', id: 'x' }, archivada: false,
        politicaCreacion: {}, tramas: [{ id: 3, nombre: 'La costa', visibleParaJugadores: true, subtramas: [{ id: 4, nombre: 'El puerto', visibleParaJugadores: true }] }],
        ...cambios,
    };
}

describe('CreadorEnCampanaService', () => {
    let estado$: BehaviorSubject<EstadoPlataforma>;
    let dentro$: BehaviorSubject<boolean>;
    let sesion: any;
    let usuario: any;
    let campanas: any;
    let espacios: any;
    let tema: any;
    let creacion: any;
    let mensajes: any[];
    let llega: (mensaje: MensajeDelMarco) => void;
    let servicio: CreadorEnCampanaService;

    beforeEach(() => {
        estado$ = new BehaviorSubject<EstadoPlataforma>({ tipo: 'comprobando' });
        dentro$ = new BehaviorSubject(false);
        sesion = {
            estado$, get estado() { return estado$.value; },
            get cuenta() { return estado$.value.tipo === 'con_sesion' ? estado$.value.cuenta : null; },
            entrar: jasmine.createSpy('entrar').and.resolveTo(true), cambiarCuenta: jasmine.createSpy('cambiarCuenta').and.resolveTo(true),
        };
        usuario = {
            isLoggedIn$: dentro$, get IsLoggedIn() { return dentro$.value; }, currentPrivateProfile$: new BehaviorSubject({}), can: jasmine.createSpy('can').and.returnValue(true),
            getAccessRestrictionMessage: () => '', CurrentPrivateProfile: {},
        };
        campanas = {
            getCampaignDetail: jasmine.createSpy('getCampaignDetail').and.resolveTo(detalleDe()),
            syncMembership: jasmine.createSpy('syncMembership').and.resolveTo(undefined),
            getCampaignEntry: jasmine.createSpy('getCampaignEntry').and.resolveTo({ nombre: 'El faro' }),
        };
        espacios = {
            misInvitaciones: jasmine.createSpy('misInvitaciones').and.resolveTo([]),
            aceptarInvitacion: jasmine.createSpy('aceptarInvitacion').and.resolveTo(undefined),
            rechazarInvitacion: jasmine.createSpy('rechazarInvitacion').and.resolveTo(undefined),
        };
        tema = { pintarEnUnMarco: jasmine.createSpy('pintarEnUnMarco') };
        creacion = { resetearCreacionNuevoPersonaje: jasmine.createSpy('resetear') };
        mensajes = [];
        crear({ idCampana: 7, cuentaEsperada: null, modo: 'oscuro' });
    });

    afterEach(() => servicio.cerrar());

    function crear(pagina: any): void {
        const mensajero = {
            enviar: (idCampana: number | null, mensaje: object) => mensajes.push({ idCampana, ...mensaje }),
            escuchar: (oyente: (mensaje: MensajeDelMarco) => void) => { llega = oyente; return () => undefined; },
        };
        servicio = new CreadorEnCampanaService(sesion, usuario, campanas, espacios, tema, creacion, pagina, () => mensajero as any);
    }

    const tipos = (): string[] => mensajes.map((mensaje) => mensaje.code ? `${mensaje.tipo}:${mensaje.code}` : mensaje.tipo);

    async function entrarCon(id: string = 'ana'): Promise<void> {
        estado$.next(conSesion(id));
        dentro$.next(true);
        await esperar();
    }

    async function hastaElCreador(): Promise<void> {
        servicio.abrirIncrustado();
        await entrarCon();
        await servicio.empezar(true);
    }

    it('cargada, comprueba la campaña y avisa de que está lista con la cuenta', async () => {
        servicio.abrirIncrustado();
        await entrarCon();
        expect(tema.pintarEnUnMarco).toHaveBeenCalledOnceWith('oscuro');
        expect(servicio.fase()).toBe('reglas');
        expect(servicio.nombreCampana).toBe('El faro');
        expect(servicio.webQueDirige).toBe('Crónica');
        expect(mensajes).toEqual([{ idCampana: 7, tipo: 'cargado' }, { idCampana: 7, tipo: 'listo', cuenta: 'ana' }]);
        expect(campanas.getCampaignDetail).toHaveBeenCalledOnceWith(7);
    });

    it('sin sesión lo dice y se puede entrar aquí; al entrar sigue', async () => {
        servicio.abrirIncrustado();
        estado$.next({ tipo: 'sin_sesion' });
        expect(servicio.fase()).toBe('sin_sesion');
        await servicio.entrar();
        expect(sesion.entrar).toHaveBeenCalledTimes(1);
        await entrarCon();
        expect(tipos()).toEqual(['cargado', 'sin_sesion', 'listo']);
    });

    it('con otra cuenta de la que espera Crónica, ni lee la campaña', async () => {
        crear({ idCampana: 7, cuentaEsperada: 'ana', modo: null });
        servicio.abrirIncrustado();
        await entrarCon('berto');
        expect(servicio.fase()).toBe('otra_cuenta');
        expect(servicio.alias()).toBe('alias-berto');
        expect(mensajes.at(-1)).toEqual({ idCampana: 7, tipo: 'otra_cuenta', cuenta: 'berto', esperada: 'ana' });
        expect(campanas.getCampaignDetail).not.toHaveBeenCalled();
    });

    it('sin un id de campaña que valga no hay nada que abrir', () => {
        crear({ idCampana: null, cuentaEsperada: null, modo: null });
        servicio.abrirIncrustado();
        expect(servicio.fase()).toBe('no_esta');
        expect(tipos()).toEqual(['cargado', 'error:campana_no_valida']);
    });

    it('recién aceptada la invitación, se pone al día y entra', async () => {
        campanas.getCampaignDetail.and.returnValues(Promise.reject({ status: 403 }), Promise.resolve(detalleDe()));
        servicio.abrirIncrustado();
        await entrarCon();
        expect(campanas.syncMembership).toHaveBeenCalledOnceWith(7);
        expect(servicio.fase()).toBe('reglas');
        expect(espacios.misInvitaciones).not.toHaveBeenCalled();
    });

    it('la administración lee cualquier campaña, pero solo crea donde está', async () => {
        const sinPapel = { id: 7, nombre: 'El faro', campaignRole: null, membershipStatus: null };
        campanas.getCampaignDetail.and.resolveTo(detalleDe({ campaign: sinPapel, members: [{ uid: 'luis', isActive: true }] }));
        servicio.abrirIncrustado();
        await entrarCon();
        expect(campanas.syncMembership).toHaveBeenCalledOnceWith(7);
        expect(servicio.fase() as string).toBe('no_esta');
        expect(tipos().at(-1)).toBe('error:fuera_de_la_campana');

        campanas.getCampaignDetail.and.resolveTo(detalleDe({ campaign: sinPapel }));
        servicio.abrir(7, true);
        await esperar();
        expect(servicio.fase()).toBe('reglas');
    });

    it('invitado: la acepta y sigue; si la rechaza, no está en ella', async () => {
        campanas.getCampaignDetail.and.rejectWith({ status: 404 });
        espacios.misInvitaciones.and.resolveTo([
            { id: 1, espacio: { idExterno: 'campana-8', nombre: 'Otra' } }, { id: 2, espacio: { idExterno: 'campana-7', nombre: 'El faro' } },
        ]);
        servicio.abrirIncrustado();
        await entrarCon();
        expect(servicio.fase()).toBe('invitacion');
        expect(servicio.nombreCampana).toBe('El faro');
        await servicio.rechazarInvitacion();
        expect(espacios.rechazarInvitacion).toHaveBeenCalledOnceWith(2);
        expect(tipos().at(-1)).toBe('error:fuera_de_la_campana');

        servicio.abrir(7, true);
        await esperar();
        campanas.getCampaignDetail.and.resolveTo(detalleDe());
        await servicio.aceptarInvitacion();
        expect(espacios.aceptarInvitacion).toHaveBeenCalledOnceWith(2);
        expect(servicio.fase()).toBe('reglas');
    });

    it('sin invitación no está; archivada, sin permiso o sin conexión, su código', async () => {
        const casos: Array<[() => void, string, string]> = [
            [() => campanas.getCampaignDetail.and.rejectWith({ status: 403 }), 'no_esta', 'error:fuera_de_la_campana'],
            [() => campanas.getCampaignDetail.and.resolveTo(detalleDe({ archivada: true })), 'archivada', 'error:campana_archivada'],
            [() => { campanas.getCampaignDetail.and.resolveTo(detalleDe()); usuario.can.and.returnValue(false); }, 'sin_permiso', 'error:sin_permiso'],
            [() => campanas.getCampaignDetail.and.rejectWith({ status: 500 }), 'no_abre', 'error:sin_conexion'],
        ];
        for (const [preparar, fase, aviso] of casos) {
            preparar();
            servicio.cerrar();
            servicio.abrirIncrustado();
            await entrarCon();
            expect(servicio.fase() as string).toBe(fase);
            expect(tipos().at(-1)).toBe(aviso);
        }
    });

    it('reintentar vuelve a mirar la campaña o, si no llegó la sesión de los datos, carga la página otra vez', async () => {
        const recargar = spyOn<any>(servicio, 'recargar');
        campanas.getCampaignDetail.and.rejectWith({ status: 500 });
        servicio.abrirIncrustado();
        await entrarCon();
        campanas.getCampaignDetail.and.resolveTo(detalleDe());
        servicio.reintentar();
        await esperar();
        expect(recargar).not.toHaveBeenCalled();
        expect(servicio.fase()).toBe('reglas');

        servicio.fase.set('no_abre');
        dentro$.next(false);
        servicio.fase.set('no_abre');
        servicio.reintentar();
        expect(recargar).toHaveBeenCalledTimes(1);
    });

    it('el tema se cambia en vivo; uno que no existe, no', () => {
        servicio.abrirIncrustado();
        llega({ tipo: 'tema', tema: 'claro' });
        llega({ tipo: 'tema', tema: 'azul' });
        llega({ tipo: 'otro', tema: 'oscuro' });
        expect(tema.pintarEnUnMarco.calls.allArgs()).toEqual([['oscuro'], ['claro']]);
    });

    it('sin el permiso de la aventura no se empieza; con él, el creador recibe la campaña por su id', async () => {
        await hastaElCreador();
        servicio.cerrar();
        servicio.abrir(7);
        await esperar();
        await servicio.empezar(false);
        expect(servicio.fase()).toBe('reglas');
        await servicio.empezar(true);
        expect(servicio.fase()).toBe('creando');
        expect(servicio.aceptaAventura()).toBeTrue();
        expect(servicio.campana()?.Id).toBe(7);
        expect(servicio.campana()?.Tramas[0].Subtramas[0].Id).toBe(4);
    });

    it('en una campaña de máster no hay permiso que dar', async () => {
        campanas.getCampaignDetail.and.resolveTo(detalleDe({ tipo: 'master', enlace: null }));
        servicio.abrirIncrustado();
        await entrarCon();
        expect(servicio.webQueDirige).toBeNull();
        await servicio.empezar(true);
        expect(servicio.fase()).toBe('creando');
        expect(servicio.aceptaAventura()).toBeFalse();
    });

    it('avisa de lo que se perdería, y al dejarlo pregunta, lo tira y vuelve al principio', async () => {
        await hastaElCreador();
        servicio.alCambiarLoElegido(true);
        servicio.alCambiarLoElegido(true);
        expect(mensajes.at(-1)).toEqual({ idCampana: 7, tipo: 'cambios', sinGuardar: true });
        const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        expect(await servicio.cancelar('Kael')).toBeFalse();
        expect(servicio.fase()).toBe('creando');
        pregunta.and.resolveTo({ isConfirmed: true } as any);
        expect(await servicio.cancelar('Kael')).toBeTrue();
        expect(creacion.resetearCreacionNuevoPersonaje).toHaveBeenCalledTimes(1);
        expect(servicio.campana()).toBeNull();
        expect(servicio.fase()).toBe('reglas');
        expect(tipos()).toEqual(['cargado', 'listo', 'cambios', 'cancelado']);
    });

    it('creado y terminado llevan su id; la × con el personaje ya guardado termina, no lo cancela', async () => {
        await hastaElCreador();
        servicio.alGuardar(KAEL);
        expect(mensajes.at(-1)).toEqual({ idCampana: 7, tipo: 'creado', idPersonaje: 50 });
        expect(await servicio.cancelar()).toBeFalse();
        expect(servicio.fase()).toBe('creado');
        servicio.volver();
        expect(mensajes.at(-1)).toEqual({ idCampana: 7, tipo: 'terminado', idPersonaje: 50 });
        expect(tipos()).not.toContain('cancelado');
    });

    it('si no se guarda, lo elegido sigue y se puede reintentar; lo que se corrige en el creador no cambia de pantalla', async () => {
        await hastaElCreador();
        const reintentar = jasmine.createSpy('reintentar');
        const fallo = { nombre: 'Kael', reintentar, guardarSinCampana: jasmine.createSpy('sin campaña') };
        servicio.alFallar({ ...fallo, code: 'nivel_no_permitido', corregible: true });
        expect(servicio.fase()).toBe('creando');
        expect(mensajes.at(-1)).toEqual({ idCampana: 7, tipo: 'error', code: 'nivel_no_permitido', momento: 'guardar' });

        servicio.alFallar({ ...fallo, code: '', corregible: false });
        expect(servicio.fase()).toBe('no_guardado');
        expect(tipos().at(-1)).toBe('error:sin_conexion');
        servicio.reintentar();
        expect(reintentar).toHaveBeenCalledTimes(1);
        expect(servicio.fase()).toBe('creando');
    });

    it('archivada mientras tanto: se crea sin campaña, y para Crónica es como dejarlo', async () => {
        await hastaElCreador();
        const guardarSinCampana = jasmine.createSpy('guardarSinCampana');
        servicio.alFallar({ code: 'campana_archivada', nombre: 'Kael', corregible: false, reintentar: () => undefined, guardarSinCampana });
        expect(servicio.fase()).toBe('archivada_al_guardar');
        servicio.crearSinCampana();
        expect(guardarSinCampana).toHaveBeenCalledTimes(1);
        servicio.alGuardar({ ...KAEL, enLaCampana: false });
        servicio.terminar();
        servicio.volver();
        expect(tipos().slice(2)).toEqual(['error:campana_archivada', 'cancelado']);
    });

    it('por el enlace normal es lo mismo, sin mensajes para nadie', async () => {
        crear(null);
        servicio.abrirIncrustado();
        expect(servicio.activo()).toBeFalse();
        servicio.abrir(7);
        await entrarCon();
        expect(servicio.fase()).toBe('reglas');
        expect(servicio.incrustado).toBeFalse();
        expect(tema.pintarEnUnMarco).not.toHaveBeenCalled();
        expect(mensajes).toEqual([]);
    });
});
