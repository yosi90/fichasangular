import { CompaneroMonstruoDetalle, FamiliarMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { EntradasSelectorCompanero } from 'src/app/services/utils/companero-reglas';
import { EntradasSelectorFamiliar } from 'src/app/services/utils/familiar-reglas';
import { HuecoDeSelectores } from './hueco-selectores';
import {
    elegirCompaneroEnElSelector, elegirFamiliarEnElSelector, elegirLaMascotaEnElSelector, obtenerLaMascotaEnElSelector, registrarLaMascota, sinOmitir,
} from './selector-de-mascota';
import { SelectorCompaneroModalComponent } from 'src/app/components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';
import type { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';

// El selector de la mascota de la creación desde la sesión: el reciclaje de la subida y obtener otra (tanda (i)).
describe('selector-de-mascota', () => {
    /** Un hueco que responde con `seleccion` y guarda las entradas y los cambios con que se abrió. */
    const hueco = (seleccion: unknown) => {
        const abierto: {
            tipo?: unknown; entradas?: Record<string, unknown>; rechazar?: string[]; fijos?: unknown;
            cambios?: Record<string, (valor: any) => Record<string, unknown>>; antes?: (valor: any) => Promise<boolean>;
        } = {};
        const selectores = {
            abrir: (tipo: unknown, entradas: Record<string, unknown>, _a: string[], rechazar: string[], fijos: unknown,
                cambios: Record<string, (valor: any) => Record<string, unknown>>, antes?: (valor: any) => Promise<boolean>) => {
                Object.assign(abierto, { tipo, entradas, rechazar, fijos, cambios, antes });
                return Promise.resolve(seleccion);
            },
        } as unknown as HuecoDeSelectores;
        return { selectores, abierto };
    };

    it('el compañero: abre con sus entradas, vuelve a juzgar con los filtros y da la criatura del catálogo con su nombre', async () => {
        const catalogo = [{ Id_companero: 1, Nombre: 'Lobo' }, { Id_companero: 2, Nombre: 'Tejón' }] as unknown as CompaneroMonstruoDetalle[];
        const filtros: Array<{ incluirHomebrew: boolean; nivelSeleccionado: number | null; }> = [];
        const entradas = (f: { incluirHomebrew: boolean; nivelSeleccionado: number | null; }): EntradasSelectorCompanero => {
            filtros.push(f);
            return { nivelesDisponibles: [1, 4], nivelSeleccionado: f.nivelSeleccionado, elegibles: catalogo, bloqueados: [], nivelesRequeridos: {}, ajustes: {}, soloAcuaticos: {} };
        };
        const { selectores, abierto } = hueco({ companero: { Id_companero: 2 }, nombre: 'Risco' });
        const elegido = sinOmitir(await elegirCompaneroEnElSelector(selectores, { titulo: 'Llamar', cuposDisponibles: 1, homebrew: false, catalogo, entradas }));
        expect(elegido?.criatura).toBe(catalogo[1]);
        expect(elegido?.nombre).toBe('Risco');
        expect(abierto.entradas?.['titulo']).toBe('Llamar');
        expect(abierto.entradas?.['companerosElegibles']).toBe(catalogo);
        expect(abierto.cambios?.['incluirHomebrewChange'](true)['incluirHomebrew']).toBeTrue();
        expect(abierto.cambios?.['nivelChange'](4)['nivelSeleccionado']).toBe(4);
        expect(filtros[filtros.length - 1]).toEqual({ incluirHomebrew: true, nivelSeleccionado: 4 });
    });

    it('el familiar: la plantilla del filtro y, si se cancela, nada', async () => {
        const catalogo = [{ Id_familiar: 7, Nombre: 'Búho', Plantilla: { Id: 3 } }] as unknown as FamiliarMonstruoDetalle[];
        const entradas = (): EntradasSelectorFamiliar => ({ plantillas: [], elegibles: catalogo, bloqueados: [], nivelesRequeridos: {} });
        const elegido = hueco({ familiar: { Id_familiar: 7, Plantilla: { Id: 3 } }, nombre: 'Ceniza' });
        const r = await elegirFamiliarEnElSelector(elegido.selectores, { titulo: 'Obtener', cuposDisponibles: 1, homebrew: true, catalogo, entradas });
        expect(r).toEqual({ criatura: catalogo[0], nombre: 'Ceniza' });
        expect(elegido.abierto.cambios?.['plantillaChange']('3')['plantillaSeleccionada']).toBe(3);
        const cancelado = hueco(null);
        expect(await elegirFamiliarEnElSelector(cancelado.selectores, { titulo: 'Obtener', cuposDisponibles: 1, homebrew: true, catalogo, entradas })).toBeNull();
    });

    // Tanda 8t: lo que usa la creación (el error de la API, «Omitir» frente a cerrar, el nombre, el detalle y la confirmación).
    it('«Omitir» se distingue de cerrar: «omitir» con su salida fija, `null` al cerrar; `sinOmitir` los junta', async () => {
        const catalogo = [{ Id_companero: 1, Nombre: 'Lobo' }] as unknown as CompaneroMonstruoDetalle[];
        const entradas = (): EntradasSelectorCompanero => ({ nivelesDisponibles: [], nivelSeleccionado: null, elegibles: catalogo, bloqueados: [], nivelesRequeridos: {}, ajustes: {}, soloAcuaticos: {} });
        const omitido = hueco('omitir');
        expect(await elegirCompaneroEnElSelector(omitido.selectores, { titulo: 'Llamar', cuposDisponibles: 1, homebrew: false, catalogo, entradas })).toBe('omitir');
        expect(omitido.abierto.rechazar).toEqual([]);
        expect(omitido.abierto.fijos).toEqual({ omitir: 'omitir' });
        expect(sinOmitir('omitir')).toBeNull();
        expect(await elegirCompaneroEnElSelector(hueco(null).selectores, { titulo: 'Llamar', cuposDisponibles: 1, homebrew: false, catalogo, entradas })).toBeNull();
    });

    it('el error de la API, el nombre con el que se abre, «Ver su ficha completa» y la confirmación antes de cerrarlo', async () => {
        const catalogo = [{ Id_companero: 1, Nombre: 'Lobo' }, { Id_companero: 2, Nombre: 'Tejón' }] as unknown as CompaneroMonstruoDetalle[];
        const entradas = (): EntradasSelectorCompanero => ({ nivelesDisponibles: [], nivelSeleccionado: null, elegibles: catalogo, bloqueados: [], nivelesRequeridos: {}, ajustes: {}, soloAcuaticos: {} });
        const detalle = jasmine.createSpy('detalle');
        const confirmar = jasmine.createSpy('confirmar').and.callFake((c: CompaneroMonstruoDetalle) => c.Nombre === 'Tejón');
        const { selectores, abierto } = hueco({ companero: { Id_companero: 2 }, nombre: 'Risco' });
        await elegirCompaneroEnElSelector(selectores, {
            titulo: 'Llamar', cuposDisponibles: 1, homebrew: false, catalogo, entradas, errorApi: 'No cuadra.', nombre: 'Compañero de Aldric', detalle, confirmar,
        });
        expect(abierto.entradas?.['errorApi']).toBe('No cuadra.');
        expect(abierto.entradas?.['nombreCompanero']).toBe('Compañero de Aldric');
        expect(abierto.cambios?.['detalle'](catalogo[0])).toEqual({});
        expect(detalle).toHaveBeenCalledWith(catalogo[0]);
        // La confirmación recibe la criatura del catálogo; con `false` (o sin criatura), el selector sigue abierto.
        expect(await abierto.antes!({ companero: { Id_companero: 2 }, nombre: '' })).toBeTrue();
        expect(await abierto.antes!({ companero: { Id_companero: 1 }, nombre: '' })).toBeFalse();
        expect(await abierto.antes!({ companero: { Id_companero: 9 }, nombre: '' })).toBeFalse();
        expect(confirmar.calls.allArgs()).toEqual([[catalogo[1]], [catalogo[0]]]);
    });

    // Tanda 8u: en las sesiones, «Ver su ficha completa» abre el monstruo en su pestaña (la creación da el suyo).
    it('sin `detalle`, «Ver su ficha completa» abre el monstruo con el hueco', async () => {
        const catalogo = [{ Id: 12, Id_familiar: 7, Nombre: 'Búho', Plantilla: { Id: 0 } }] as unknown as FamiliarMonstruoDetalle[];
        const entradas = (): EntradasSelectorFamiliar => ({ plantillas: [], elegibles: catalogo, bloqueados: [], nivelesRequeridos: {} });
        const { selectores, abierto } = hueco(null);
        const verMonstruo = jasmine.createSpy('verMonstruo');
        (selectores as any).verMonstruo = verMonstruo;
        await elegirFamiliarEnElSelector(selectores, { titulo: 'Obtener', cuposDisponibles: 1, homebrew: false, catalogo, entradas });
        expect(abierto.cambios?.['detalle'](catalogo[0])).toEqual({});
        expect(verMonstruo).toHaveBeenCalledWith(catalogo[0]);
    });

    it('sin confirmación no hay paso previo, y sin error de la API va vacío', async () => {
        const catalogo = [{ Id_familiar: 7, Nombre: 'Búho', Plantilla: { Id: 0 } }] as unknown as FamiliarMonstruoDetalle[];
        const entradas = (): EntradasSelectorFamiliar => ({ plantillas: [], elegibles: catalogo, bloqueados: [], nivelesRequeridos: {} });
        const { selectores, abierto } = hueco(null);
        await elegirFamiliarEnElSelector(selectores, { titulo: 'Obtener', cuposDisponibles: 1, homebrew: false, catalogo, entradas });
        expect(abierto.antes).toBeUndefined();
        expect(abierto.entradas?.['errorApi']).toBe('');
        expect(abierto.entradas?.['nombreFamiliar']).toBe('');
    });

    describe('una mascota con las reglas del motor', () => {
        const estado = { cuposDisponibles: 1, fuentesMascota: [], nivelEfectivo: 5, listasIds: [], aptitudesQueAbren: [], sinAptitudes: [] };
        const motor = () => jasmine.createSpyObj<NuevoPersonajeService>('NuevoPersonajeService', {
            idsDotesDelPersonaje: new Set<number>(), getEstadoCuposMontura: estado as any, getEstadoCuposCompanero: estado as any, getEstadoCuposFamiliar: estado as any,
            setCatalogoMonturas: undefined, entradasDelSelectorDeMontura: { elegibles: [], bloqueados: [], nivelesRequeridos: {}, ajustes: {}, soloAcuaticos: {}, nivelesDisponibles: [], nivelSeleccionado: null } as any,
            registrarCompaneroSeleccionado: { registrado: true } as any, registrarFamiliarSeleccionado: { registrado: true } as any,
            registrarMonturaSeleccionada: { registrado: false, razon: 'No puede tener esa montura.' },
        });

        it('la montura: el selector del compañero con sus textos, el título de llamarla y su catálogo en el motor', async () => {
            const svc = motor();
            const caballo = { Id_companero: 4, Nombre: 'Caballo de guerra' } as any;
            const { selectores, abierto } = hueco({ companero: { Id_companero: 4 }, nombre: '' });
            const r = await elegirLaMascotaEnElSelector(svc, selectores, 'montura', { catalogo: [caballo], homebrew: true, alineamiento: 'Legal bueno', errorApi: 'x' });
            expect(r).toEqual({ criatura: caballo, nombre: '' });
            expect(abierto.tipo).toBe(SelectorCompaneroModalComponent);
            expect(abierto.entradas?.['titulo']).toBe('Llamar a una montura');
            expect((abierto.entradas?.['textos'] as any).nombre).toBe('montura');
            expect(abierto.entradas?.['errorApi']).toBe('x');
            expect(svc.setCatalogoMonturas).toHaveBeenCalledWith([caballo]);
            expect(svc.entradasDelSelectorDeMontura).toHaveBeenCalledWith([caballo], true);
        });

        it('registrarLaMascota pone cada una con el registro de su tipo', () => {
            const svc = motor();
            const criatura = { Nombre: 'X' } as any;
            expect(registrarLaMascota(svc, 'companero', criatura, 'a').registrado).toBeTrue();
            expect(registrarLaMascota(svc, 'familiar', criatura, 'b').registrado).toBeTrue();
            expect(registrarLaMascota(svc, 'montura', criatura, 'c').razon).toBe('No puede tener esa montura.');
            expect(svc.registrarCompaneroSeleccionado).toHaveBeenCalledWith(criatura, 'a');
            expect(svc.registrarFamiliarSeleccionado).toHaveBeenCalledWith(criatura, 'b');
            expect(svc.registrarMonturaSeleccionada).toHaveBeenCalledWith(criatura, 'c');
        });

        it('obtenerla en la sesión: omitirla es no obtenerla, y si el motor no la acepta lanza su razón', async () => {
            const svc = motor();
            expect(await obtenerLaMascotaEnElSelector(svc, hueco('omitir').selectores, 'familiar', { monstruos: [], homebrew: false, alineamiento: '' })).toBeNull();
            const lobo = { Id: 3, Nombre: 'Lobo', Companero: true, Niveles_clase: [{ Clase: { Id: 1, Nombre: 'Druida' }, Nivel: 1, Ajuste: 0, Plantilla: { Id: 0, Nombre: '' }, Mascota: 'montura' }] } as any;
            const elegida = hueco({ companero: { Id_companero: 3, Plantilla: { Id: 0 } }, nombre: '' });
            await expectAsync(obtenerLaMascotaEnElSelector(svc, elegida.selectores, 'montura', { monstruos: [lobo], homebrew: false, alineamiento: '' }))
                .toBeRejectedWithError('No puede tener esa montura.');
        });
    });
});
