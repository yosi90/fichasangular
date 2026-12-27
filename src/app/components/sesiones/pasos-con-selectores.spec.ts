import Swal from 'sweetalert2';
import { elegirConjurosAdicionales } from 'src/app/components/nuevo-personaje/aumentos-de-clase';
import { SelectorAumentosCaracteristicaModalComponent } from 'src/app/components/nuevo-personaje/selector-aumentos-caracteristica-modal/selector-aumentos-caracteristica-modal.component';
import { SelectorDotesModalComponent } from 'src/app/components/nuevo-personaje/selector-dotes-modal/selector-dotes-modal.component';
import { CampanaService } from 'src/app/services/campana.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { MAX_TIRADAS_PUNTOS_GOLPE } from 'src/app/services/utils/puntos-golpe';
import { HuecoDeSelectores } from './hueco-selectores';
import { SelectorClaseOpcionalModalComponent } from 'src/app/components/nuevo-personaje/selector-clase-opcional-modal/selector-clase-opcional-modal.component';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { CatalogosDelNivel, clasesParaElNivel, resolverDotesPendientes, resolverIncrementoPendiente, tiradasPermitidasDe, tomarNivelDeClase } from './pasos-con-selectores';

describe('pasos-con-selectores (la subida y la adquisición de una plantilla)', () => {
    const entrada = (personaje: Record<string, unknown>) => ({ personaje } as any);

    describe('tiradasPermitidasDe', () => {
        it('un PNJ tira como al crearlo, sin el límite de la campaña', async () => {
            const campanas = jasmine.createSpyObj<CampanaService>('CampanaService', ['getCampaignDetail']);
            expect(await tiradasPermitidasDe(entrada({ tipo: 'pnj', campana: { id: 4 } }), campanas)).toBe(MAX_TIRADAS_PUNTOS_GOLPE);
            expect(campanas.getCampaignDetail).not.toHaveBeenCalled();
        });

        it('sin campaña, una; en una campaña, las de su política, y una si no se puede leer', async () => {
            const campanas = jasmine.createSpyObj<CampanaService>('CampanaService', ['getCampaignDetail']);
            expect(await tiradasPermitidasDe(entrada({ tipo: 'pj', campana: null }), campanas)).toBe(1);
            campanas.getCampaignDetail.and.resolveTo({ politicaCreacion: { maxTiradasPuntosGolpe: 2 } } as any);
            expect(await tiradasPermitidasDe(entrada({ tipo: 'pj', campana: { id: 4 } }), campanas)).toBe(2);
            expect(campanas.getCampaignDetail).toHaveBeenCalledWith(4);
            campanas.getCampaignDetail.and.rejectWith(new Error('sin red'));
            expect(await tiradasPermitidasDe(entrada({ tipo: 'pj', campana: { id: 4 } }), campanas)).toBe(1);
        });
    });

    describe('elegirConjurosAdicionales', () => {
        const opciones = [[8, 'Hechicero', 0], [8, 'Hechicero', 1], [3, 'Clérigo', 1]].map(([idClase, nombreClase, nivelConjuro]) => ({ idClase, nombreClase, nivelConjuro }) as any);

        it('una ventana por conjuro, con los niveles de cada clase', async () => {
            const ventana = spyOn(Swal, 'fire').and.returnValues(...['2', '1'].map((value) => Promise.resolve({ isConfirmed: true, value } as any)));
            expect(await elegirConjurosAdicionales('Discípulo del dragón', { cantidad: 2, opciones })).toEqual([opciones[2], opciones[1]]);
            const primera = ventana.calls.argsFor(0)[0] as any;
            expect(primera.title).toBe('Discípulo del dragón: conjuro diario adicional (1 de 2)');
            expect(primera.inputOptions).toEqual({ Hechicero: { 0: 'Nivel 0', 1: 'Nivel 1' }, 'Clérigo': { 2: 'Nivel 1' } });
        });

        it('con una sola clase, solo el nivel; al cancelar, nada', async () => {
            const ventana = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
            expect(await elegirConjurosAdicionales('Discípulo del dragón', { cantidad: 1, opciones: opciones.slice(0, 2) })).toBeNull();
            const primera = ventana.calls.argsFor(0)[0] as any;
            expect(primera.title).toBe('Discípulo del dragón: conjuro diario adicional');
            expect(primera.text).toBe('De hechicero.');
            expect(primera.inputOptions).toEqual({ 0: 'Nivel 0', 1: 'Nivel 1' });
        });
    });

    describe('resolverIncrementoPendiente', () => {
        it('no se cierra hasta que el +1 se aplica, y avisa si falta', async () => {
            const svc = jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService',
                ['getAumentosCaracteristicaPendientes', 'getTopesCaracteristicas', 'aplicarAumentosCaracteristica'],
                { PersonajeCreacion: { Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 } as any });
            svc.getAumentosCaracteristicaPendientes.and.returnValue([]);
            svc.aplicarAumentosCaracteristica.and.returnValues(false, true);
            const hueco = { abrir: jasmine.createSpy('abrir').and.resolveTo([{ caracteristica: 'Fuerza' }]) } as unknown as HuecoDeSelectores;
            const aviso = spyOn(Swal, 'fire').and.resolveTo({} as any);
            await resolverIncrementoPendiente(svc, hueco, 'Incremento');
            expect((hueco.abrir as jasmine.Spy).calls.count()).toBe(2);
            expect((hueco.abrir as jasmine.Spy).calls.argsFor(0)[0]).toBe(SelectorAumentosCaracteristicaModalComponent);
            expect((hueco.abrir as jasmine.Spy).calls.argsFor(0)[1]).toEqual(jasmine.objectContaining({ titulo: 'Incremento' }));
            expect(aviso).toHaveBeenCalledTimes(1);
        });
    });

    describe('clasesParaElNivel', () => {
        it('las de un manual que su campaña no admite, solo si ya las tiene o a su máster, marcadas', () => {
            const clase = (Nombre: string, Id: number) => ({ Nombre, Oficial: true, Manual: { Id } });
            const ofrecidas = (master: boolean) => clasesParaElNivel({
                PersonajeCreacion: { desgloseClases: [{ Nombre: 'Caminante', Nivel: 2 }] },
                catalogoClases: [clase('Guerrero', 54), clase('Caminante', 39), clase('Totemista', 31)],
                ManualesDeLaCampana: new ManualesDeLaCampana([54, 39], [], master),
                enUnaPasada: (accion: () => unknown) => accion(),
                evaluarClaseParaSeleccion: () => ({ estado: 'eligible', razones: [] }),
            } as any, true).map((una) => [una.clase.Nombre, una.siguienteNivel, una.marca]);
            expect(ofrecidas(false)).toEqual([['Caminante', 3, ''], ['Guerrero', 1, '']]);
            expect(ofrecidas(true)).toEqual([['Caminante', 3, ''], ['Guerrero', 1, ''], ['Totemista', 1, 'Manual no admitido']]);
        });
    });

    describe('resolverDotesPendientes', () => {
        function motor(pendientes: Array<{ id: number; }>, candidatos: Record<number, any[]>) {
            const cola = [...pendientes];
            const svc = jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService',
                ['getSiguienteDotePendiente', 'manualesDeLaDotePendiente', 'obtenerCandidatosDotePendiente', 'omitirDotePendiente', 'getDotesPendientes', 'aplicarDotePendiente']);
            svc.getSiguienteDotePendiente.and.callFake(() => cola[0] as any ?? null);
            svc.obtenerCandidatosDotePendiente.and.callFake((id: number) => candidatos[id] ?? []);
            svc.omitirDotePendiente.and.callFake(() => { cola.shift(); return true as any; });
            svc.aplicarDotePendiente.and.callFake(() => { cola.shift(); return true; });
            svc.getDotesPendientes.and.callFake(() => cola.map((p) => ({ ...p, estado: 'pendiente' })) as any);
            return svc;
        }
        const elegible = { evaluacion: { estado: 'eligible' }, repeticionValida: true, restringidaPorTipo: false };

        it('omite sola la que no tiene candidata elegible (y lo dice) y aplica la elegida', async () => {
            const svc = motor([{ id: 1, fuente: 'epica', origen: 'Guerrero nivel 22' } as any, { id: 2 }], { 1: [{ ...elegible, repeticionValida: false }], 2: [elegible] });
            const hueco = { abrir: jasmine.createSpy('abrir').and.resolveTo({ idDote: 7, idExtra: 0 }) } as unknown as HuecoDeSelectores;
            const aviso = spyOn(Swal, 'fire').and.resolveTo({} as any);
            expect(await resolverDotesPendientes(svc, hueco)).toBeTrue();
            expect(aviso).toHaveBeenCalledOnceWith(jasmine.objectContaining({
                text: 'No cumple ninguna dote de la lista épica para Guerrero nivel 22: el hueco queda libre y se elige en «Corregir la ficha» cuando cumpla alguna.',
            }));
            expect(svc.omitirDotePendiente).toHaveBeenCalledOnceWith(1);
            expect(svc.aplicarDotePendiente).toHaveBeenCalledOnceWith(2, { idDote: 7, idExtra: 0 } as any);
            expect((hueco.abrir as jasmine.Spy).calls.argsFor(0)[0]).toBe(SelectorDotesModalComponent);
        });

        it('si se cierra el selector sin elegir, el paso sigue abierto', async () => {
            const svc = motor([{ id: 1 }], { 1: [elegible] });
            const hueco = { abrir: jasmine.createSpy('abrir').and.resolveTo(null) } as unknown as HuecoDeSelectores;
            expect(await resolverDotesPendientes(svc, hueco)).toBeFalse();
            expect(svc.aplicarDotePendiente).not.toHaveBeenCalled();
        });
    });
    describe('tomarNivelDeClase, con una aptitud con «Elegir» (el Gran arcano del archimago)', () => {
        const clase: any = { Id: 70, Nombre: 'Archimago' };
        function motor() {
            const svc = jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService', [
                'obtenerOpcionalesSiguienteNivelClase', 'obtenerEspecialesExtraPendientesSiguienteNivelClase', 'reglasDeLosExtrasDeAptitud',
                'obtenerDominiosPendientesSiguienteNivelClase', 'aplicarSiguienteNivelClase', 'elegirSustitucionSiguienteNivel',
                'opcionesDeSustitucionSiguienteNivel',
            ], { PersonajeCreacion: { desgloseClases: [{ Nombre: 'Archimago', Nivel: 1 }] } as any });
            svc.elegirSustitucionSiguienteNivel.and.returnValue(true);
            svc.opcionesDeSustitucionSiguienteNivel.and.returnValue([]);
            svc.obtenerOpcionalesSiguienteNivelClase.and.returnValue([]);
            svc.obtenerEspecialesExtraPendientesSiguienteNivelClase.and.returnValue([{ clave: 'especial:0', idEspecial: 5, nombre: 'Gran arcano' }]);
            svc.reglasDeLosExtrasDeAptitud.and.returnValue({
                idsYaTomados: () => [11], energiasDeLaDote: () => [],
                requisitosDeLosExtras: () => ({ nivelesDeClase: [], aptitudes: [], idBasico: 0, idBasicoDeLaDeidad: 0, deidad: null }),
            });
            svc.obtenerDominiosPendientesSiguienteNivelClase.and.returnValue(null as any);
            svc.aplicarSiguienteNivelClase.and.returnValue({ aplicado: false, razon: 'parada de la prueba' } as any);
            return svc;
        }
        const catalogos = (especial?: any): CatalogosDelNivel => ({
            escuelas: async () => [], disciplinas: async () => [], enemigos: async () => [],
            ...(especial ? { especial: async () => especial } : {}),
        });

        it('ofrece sus extras sin los que ya tiene y manda el elegido al motor, como al crear', async () => {
            const svc = motor();
            const hueco = { abrir: jasmine.createSpy('abrir').and.resolveTo('12') } as unknown as HuecoDeSelectores;
            spyOn(Swal, 'fire').and.resolveTo({} as any);
            const especial = { Extras: [{ Id_extra: 11, Extra: 'Alta arcana', Orden: 1 }, { Id_extra: 12, Extra: 'Dominio de los elementos', Orden: 2 }] };
            await tomarNivelDeClase(svc, hueco, clase, catalogos(especial));
            const [componente, datos] = (hueco.abrir as jasmine.Spy).calls.argsFor(0);
            expect(componente).toBe(SelectorClaseOpcionalModalComponent);
            expect(datos.opciones.map((o: any) => o.nombre)).toEqual(['Dominio de los elementos']);
            expect(svc.aplicarSiguienteNivelClase.calls.mostRecent().args[5]).toEqual({ 'especial:0': { idExtra: 12, extra: 'Dominio de los elementos' } });
        });

        it('sin el catálogo de aptitudes (las pantallas que no lo piden) avisa y no toma el nivel', async () => {
            const svc = motor();
            const hueco = { abrir: jasmine.createSpy('abrir') } as unknown as HuecoDeSelectores;
            const aviso = spyOn(Swal, 'fire').and.resolveTo({} as any);
            expect(await tomarNivelDeClase(svc, hueco, clase, catalogos())).toEqual({ estado: 'cancelado' });
            expect(aviso).toHaveBeenCalledTimes(1);
            expect(svc.aplicarSiguienteNivelClase).not.toHaveBeenCalled();
        });
    });
});
