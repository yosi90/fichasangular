import { of } from 'rxjs';
import { HistorialSesiones } from 'src/app/interfaces/sesiones';
import { MotorDesdeFichaService } from './motor-desde-ficha.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { PersonajeService } from './personaje.service';
import { SesionesService } from './sesiones.service';

// El tramo común de la carga de las pantallas que apuntan en una sesión (la subida, la adquisición de una plantilla, la
// pérdida de un nivel y la corrección): `cargarSesionDeJuego`.
describe('MotorDesdeFichaService.cargarSesionDeJuego', () => {
    const FRASES = { sinPermiso: 'Sin permiso.', sinSesion: 'Sin sesión.' };
    let sesiones: jasmine.SpyObj<SesionesService>;
    let servicio: MotorDesdeFichaService;
    const motor = jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService', ['ponerManualesDeLaCampana']);
    let politica: Record<string, unknown> | null;

    const historial = (cambios: Partial<HistorialSesiones> = {}): HistorialSesiones => ({
        idPersonaje: 5, puedeApuntar: true, veNotas: true, rolActor: 'jugador',
        experiencia: { px: 1000, nivel: 1, pxNivelActual: 0, pxSiguienteNivel: 1000, puedeSubir: true, nivelesPorSubir: 1, sesionAbierta: { numero: 3, titulo: '' } },
        sesiones: [{ numero: 3, estado: 'abierta' } as any],
        ...cambios,
    });

    beforeEach(() => {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['historial', 'sesion']);
        sesiones.sesion.and.callFake(async (_id, numero) => ({
            sesion: { numero, estado: 'abierta' } as any, ficha: {}, entrada: { personaje: {} } as any, nivelesPerdidos: [],
        }));
        politica = null;
        const personajes = {
            fichaDeApi: () => ({ Nombre: 'Brunilda' }),
            getDetallesPersonaje: async () => of({ Nombre: 'Brunilda', IdCampana: 7, PoliticaCompra: politica }),
        } as unknown as PersonajeService;
        const manuales = { manualesDeAhora: async () => [{ Id: 39, Nombre: 'Libris Mortis' }] };
        const nulos = Array.from({ length: 13 }, () => null as any) as any[];
        servicio = new (MotorDesdeFichaService as any)(...nulos, sesiones, personajes, ...nulos.slice(0, 9), manuales);
        spyOn(servicio, 'cargarCatalogos').and.resolveTo();
    });

    it('con permiso y la sesión de juego abierta, da el historial y la sesión cargada', async () => {
        const leido = historial();
        sesiones.historial.and.resolveTo(leido);
        const resultado = await servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES);
        expect(resultado?.historial).toBe(leido);
        expect(resultado?.cargada.sesion.numero).toBe(3);
        expect(resultado?.cargada.pj.Nombre).toBe('Brunilda');
        expect(sesiones.sesion).toHaveBeenCalledWith(5, 3);
        expect(servicio.cargarCatalogos).toHaveBeenCalledWith(motor);
    });

    it('lo que deja su campaña es de la ficha de ahora: la de la sesión no lo trae; el motor ofrece solo sus manuales', async () => {
        politica = { permitirNivelesEpicos: false, manualesAdmitidos: [54], manualesQueUsa: [9] };
        for (const rolActor of ['jugador', 'master'] as const) {
            sesiones.historial.and.resolveTo(historial({ rolActor }));
            const pj = (await servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES))!.cargada.pj;
            expect([pj.IdCampana, pj.PoliticaCompra as any]).toEqual([7, politica]);
            const manuales = motor.ponerManualesDeLaCampana.calls.mostRecent().args[0]!;
            expect([{ Id: 54 }, { Id: 9 }, { Id: 39 }].map((Manual) => manuales.ofrece({ Manual }))).toEqual([true, true, rolActor === 'master']);
            expect(manuales.admite({ Manual: 'Libris Mortis, Página: 35' })).toBeFalse();
        }
    });

    it('sin poder apuntar, la frase de cada pantalla, sin cargar la sesión; `alLeer` recibe el historial antes', async () => {
        sesiones.historial.and.resolveTo(historial({ puedeApuntar: false }));
        const alLeer = jasmine.createSpy('alLeer');
        await expectAsync(servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES, { alLeer })).toBeRejectedWithError('Sin permiso.');
        expect(alLeer).toHaveBeenCalled();
        expect(sesiones.sesion).not.toHaveBeenCalled();
    });

    it('sin una sesión de juego abierta, la suya; la de creación (0) no cuenta si no es de cualquier tipo', async () => {
        const experiencia = { ...historial().experiencia!, sesionAbierta: null };
        sesiones.historial.and.resolveTo(historial({ experiencia, sesiones: [{ numero: 0, estado: 'abierta' } as any] }));
        await expectAsync(servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES)).toBeRejectedWithError('Sin sesión.');
        expect(sesiones.sesion).not.toHaveBeenCalled();
        const corregida = await servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES, { deCualquierTipo: true });
        expect(corregida?.cargada.sesion.numero).toBe(0);
    });

    it('de cualquier tipo, sin ninguna abierta en el historial, la frase de la sesión', async () => {
        sesiones.historial.and.resolveTo(historial({ sesiones: [{ numero: 0, estado: 'cerrada' } as any] }));
        await expectAsync(servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES, { deCualquierTipo: true }))
            .toBeRejectedWithError('Sin sesión.');
    });

    it('`exigir` va después del permiso y la sesión, y su frase corta la carga', async () => {
        sesiones.historial.and.resolveTo(historial({ puedeApuntar: false }));
        const exigir = jasmine.createSpy('exigir').and.returnValue('Faltan PX.');
        await expectAsync(servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES, { exigir })).toBeRejectedWithError('Sin permiso.');
        expect(exigir).not.toHaveBeenCalled();
        sesiones.historial.and.resolveTo(historial());
        await expectAsync(servicio.cargarSesionDeJuego(motor, 5, () => true, FRASES, { exigir })).toBeRejectedWithError('Faltan PX.');
        expect(sesiones.sesion).not.toHaveBeenCalled();
    });

    it('si al responder ya no es la misma cuenta, `null` sin cargar los catálogos', async () => {
        sesiones.historial.and.resolveTo(historial());
        expect(await servicio.cargarSesionDeJuego(motor, 5, () => false, FRASES)).toBeNull();
        expect(servicio.cargarCatalogos).not.toHaveBeenCalled();
    });
});

// La raza con la que se hidrata el motor: la de su edad en una raza por edades (dragones, tanda 6), no la del catálogo
// (que es la de su primer paso: sus DG, su lanzamiento racial…).
describe('MotorDesdeFichaService.hidratar: la raza de la ficha', () => {
    const pj = { Nombre: 'Kano' } as any;
    let razas: jasmine.SpyObj<any>;
    let motor: jasmine.SpyObj<NuevoPersonajeService>;
    let servicio: MotorDesdeFichaService;

    beforeEach(() => {
        razas = jasmine.createSpyObj('RazaService', ['getRaza', 'getRazaEnPasoEdad', 'getRazaAvanzada']);
        razas.getRazaAvanzada.and.callFake(async (id: number, dgs: number) => ({ Id: id, Nombre: `Con ${dgs} DG` }));
        razas.getRaza.and.callFake(async (id: number) => of({ Id: id, Nombre: 'Del catálogo' }));
        razas.getRazaEnPasoEdad.and.callFake(async (id: number, paso: number) => ({ Id: id, Nombre: `A su edad (${paso})` }));
        motor = jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService', ['iniciarSubidaDesdeFicha'], { CatalogoTrucos: [] });
        const argumentos = Array.from({ length: 21 }, () => null as any) as any[];
        argumentos[6] = razas;
        servicio = new (MotorDesdeFichaService as any)(...argumentos);
    });

    it('un dragón, a su edad (`GET /razas/{id}/pasos-edad/{idPaso}`)', async () => {
        await servicio.hidratar(motor, pj, { personaje: { idRaza: 873, idPasoEdad: 3240 } } as any);
        expect(razas.getRazaEnPasoEdad).toHaveBeenCalledWith(873, 3240);
        expect(motor.iniciarSubidaDesdeFicha.calls.mostRecent().args[0].raza?.Nombre).toBe('A su edad (3240)');
    });

    it('un PNJ avanzado por DG, a sus DG (`GET /razas/{id}/avance-dg/{dgs}`)', async () => {
        await servicio.hidratar(motor, pj, { personaje: { idRaza: 417, dgsRacialesAvance: 12 } } as any);
        expect(razas.getRazaAvanzada).toHaveBeenCalledWith(417, 12);
        expect(motor.iniciarSubidaDesdeFicha.calls.mostRecent().args[0].raza?.Nombre).toBe('Con 12 DG');
    });

    it('una raza sin edades, la del catálogo', async () => {
        await servicio.hidratar(motor, pj, { personaje: { idRaza: 5 } } as any);
        expect(razas.getRazaEnPasoEdad).not.toHaveBeenCalled();
        expect(motor.iniciarSubidaDesdeFicha.calls.mostRecent().args[0].raza?.Nombre).toBe('Del catálogo');
    });
});

describe('MotorDesdeFichaService.conjurosDeSuLista', () => {
    const conjuro = (Id: number, Nombre: string, con: object = {}) => ({
        Id, Nombre, Divino: true, Oficial: true, Descriptores: [], Nivel_dominio: [], Nivel_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 1 }], ...con,
    });
    const clase = (Id: number, Nombre: string, conjuros: object = {}) => ({
        Id, Nombre, Mod_salv_conjuros: 'Sabiduría', Desglose_niveles: [], Alineamiento_deidad: true,
        Conjuros: { Divinos: true, Dependientes_alineamiento: true, Dominio: true, Conocidos_total: false, Conocidos_nivel_a_nivel: false, Libro: null, Listado: [], ...conjuros },
    });
    const CONJUROS = [
        conjuro(1, 'Bendecir', { Manual: 'Manual del jugador' }), conjuro(2, 'Ayuda', { Nivel_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 2 }] }), conjuro(3, 'De nivel 5', { Nivel_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 5 }] }),
        conjuro(4, 'Protección contra el bien', { Descriptores: [{ Id: 9, Nombre: 'Maligno' }] }), conjuro(5, 'Casero', { Oficial: false }),
        conjuro(6, 'De su dominio', { Nivel_clase: [], Nivel_dominio: [{ Id_dominio: 1, Dominio: 'Magia', Nivel: 1 }] }),
        conjuro(7, 'De otro manual', { Manual: 'Libris Mortis' }), conjuro(8, 'Corrupto', { Listas_comunes: [{ Id: 1, Nombre: 'Corrupto', Actitudes_prohibidas: [{ Id: 4, Nombre: 'Bueno' }] }] }),
    ];
    const de = async (pj: object, clases = [clase(4, 'Clérigo')]) => {
        const lista = (valor: unknown) => of(valor);
        const svc: any[] = Array.from({ length: 25 }, () => null);
        svc[0] = { getClases: () => lista(clases) };
        svc[1] = { getDotes: () => lista([]) };
        svc[2] = { getConjuros: () => lista(CONJUROS) };
        svc[5] = { getDominios: () => lista([]) };
        svc[16] = { getDeidades: () => lista([]) };
        svc[20] = { getDescriptores: () => lista([{ Id: 9, Nombre: 'Maligno', Actitud: { Id: 5, Nombre: 'Maligno' } }]) };
        svc[24] = { manualesDeAhora: async () => [{ Id: 1, Nombre: 'Manual del jugador' }, { Id: 39, Nombre: 'Libris Mortis' }] };
        const base = { ...new NuevoPersonajeService().PersonajeCreacion, Id: 5, Alineamiento: 'Legal bueno', Sabiduria: 16, Oficial: true, Dominios: [{ Nombre: 'Magia' }], ...pj };
        const salida = await new (MotorDesdeFichaService as any)(...svc).conjurosDeSuLista(base, [{ clase: clases[0].Nombre, niveles: [0, 1, 2] }]);
        return salida.get(clases[0].Nombre)?.map((c: any) => `${c.Nombre} ${c.Nivel}`);
    };

    it('la lista entera del clérigo, a los niveles que lanza y con los filtros de la creación', async () => {
        expect(await de({})).toEqual(['Bendecir 1', 'Ayuda 2', 'De otro manual 1']);
        expect(await de({ Oficial: false })).toContain('Casero 1');
        expect(await de({ PoliticaCompra: { manualesAdmitidos: [1], manualesQueUsa: [] } })).not.toContain('De otro manual 1');
        expect(await de({ Alineamiento: 'Neutral auténtico' })).toContain('Corrupto 1');
    });

    it('quien usa libro no sale: los suyos son los de su ficha', async () => {
        expect(await de({}, [clase(8, 'Mago', { Libro: { Iniciales: 3 } })])).toBeUndefined();
    });
});
