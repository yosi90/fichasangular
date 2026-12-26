import Swal from 'sweetalert2';
import { AppComponent } from './app.component';

describe('AppComponent Swal wrapper', () => {
    let originalFire: typeof Swal.fire;
    let baseFireSpy: jasmine.Spy;
    let component: AppComponent;
    let buscador: { alternar: jasmine.Spy };

    beforeEach(() => {
        localStorage.clear();
        originalFire = Swal.fire;
        baseFireSpy = jasmine.createSpy('baseFire').and.resolveTo({ isConfirmed: false });
        (Swal as any).fire = baseFireSpy;
        (AppComponent as any).swalConfigurado = false;

        const initSpy = jasmine.createSpy('init');
        buscador = { alternar: jasmine.createSpy('alternar') };
        component = new AppComponent(
            { init: initSpy } as any,
            { iniciar: initSpy } as any,
            { iniciar: initSpy } as any,
            { init: initSpy } as any,
            { init: initSpy } as any,
            buscador as any,
            { iniciar: initSpy } as any,
        );
    });

    afterEach(() => {
        localStorage.clear();
        (Swal as any).fire = originalFire;
        (AppComponent as any).swalConfigurado = false;
    });

    it('sanea textos tecnicos en swals globales', async () => {
        await component.ngOnInit();

        await Swal.fire({
            icon: 'warning',
            title: 'Error al obtener la dote',
            text: 'Violation of UNIQUE KEY constraint UQ_Dotes_Nombre.',
        });

        expect(baseFireSpy.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({
            text: 'Error al obtener la dote.',
        }));
    });

    it('todas las ventanas llevan la clase del tema y «Cancelar» a la izquierda, sin perder lo que pide la llamada', async () => {
        await component.ngOnInit();

        await Swal.fire({ icon: 'warning', title: 'Salir', showCancelButton: true, focusCancel: true });
        expect(baseFireSpy.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({
            customClass: { popup: 'profile-swal' },
            reverseButtons: true,
            focusCancel: true,
            heightAuto: false,
        }));

        await Swal.fire('Hecho', 'Se guardó', 'success');
        expect(baseFireSpy.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({
            title: 'Hecho',
            customClass: { popup: 'profile-swal' },
            reverseButtons: true,
        }));
    });

    it('Ctrl+K y ⌘K abren y cierran la búsqueda global; la K sola, no', () => {
        const tecla = (init: KeyboardEventInit) => {
            const evento = new KeyboardEvent('keydown', init);
            component.alPulsarTecla(evento);
            return evento;
        };
        expect(tecla({ key: 'k', ctrlKey: true, cancelable: true }).defaultPrevented).toBeTrue();
        tecla({ key: 'K', metaKey: true, cancelable: true });
        tecla({ key: 'k' });
        tecla({ key: 'k', ctrlKey: true, shiftKey: true });
        expect(buscador.alternar).toHaveBeenCalledTimes(2);
    });

    it('dentro de otra web solo arranca lo que necesita el creador: sin bienvenida, chat, invitaciones ni búsqueda', () => {
        const arranques: string[] = [];
        const doble = (nombre: string) => ({ init: () => arranques.push(nombre), iniciar: () => arranques.push(nombre) }) as any;
        const crear = (pagina: any) => {
            arranques.length = 0;
            const nuevo = new AppComponent(doble('1'), doble('2'), doble('3'), doble('4'), doble('5'), buscador as any, doble('6'), pagina);
            nuevo.ngOnInit();
            return nuevo;
        };
        expect(crear(null).incrustada).toBeFalse();
        expect(arranques.length).toBe(6);
        const incrustada = crear({ idCampana: 7, cuentaEsperada: null, modo: null });
        expect(incrustada.incrustada).toBeTrue();
        expect(arranques.length).toBe(3);
        incrustada.alPulsarTecla(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
        expect(buscador.alternar).not.toHaveBeenCalled();
    });
});
