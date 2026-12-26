import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { BotinDelGrupo, ObjetoDelBotin } from 'src/app/interfaces/botin';
import { BotinService } from 'src/app/services/botin.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { UserService } from 'src/app/services/user.service';
import { BRANN, SIRA, crearBotin, crearObjetoCogido, crearObjetoDelBotin, crearPersonajeDelBotin, crearSecreto } from 'src/testing/botin';
import { TesorosCampanaComponent } from './tesoros-campana.component';

describe('TesorosCampanaComponent', () => {
    const varita = crearObjetoDelBotin({ nombre: 'Varita (agrandar persona)', master: crearSecreto({ cargas: 11 }) });
    const anillo = crearObjetoDelBotin({
        id: 20, parece: 'anillo', nombre: 'Anillo de caída de pluma', personaje: SIRA, master: crearSecreto({ valor: 2200, maldita: { id: 88, nombre: 'Anillo de torpeza' } }),
    });
    const comoSeIdentifica = [
        { idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: { porcentaje: 1, porNivelDeLanzador: true } },
    ];
    let botinSvc: jasmine.SpyObj<BotinService>;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let fixture: ComponentFixture<TesorosCampanaComponent>;
    let component: TesorosCampanaComponent;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const texto = () => raiz().textContent!.replace(/\s+/g, ' ');
    const dialogo = () => raiz().querySelector('dialog');
    const boton = (nombre: string) => [...Array.from(raiz().querySelectorAll('button')), ...Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-panel button'))]
        .find((b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === nombre);
    const pulsar = async (nombre: string) => { boton(nombre)!.click(); await estable(); };

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        // El `close` de un `<dialog>` llega después.
        await new Promise((seguir) => setTimeout(seguir));
        fixture.detectChanges();
    }

    async function abrir(botin: Partial<BotinDelGrupo> = {}, llevan: ObjetoDelBotin[] = [anillo]): Promise<void> {
        botinSvc.botin.and.callFake(async () => crearBotin({
            puedeCambiarlo: true, objetos: [varita], comoSeIdentifica, personajes: [crearPersonajeDelBotin(), crearPersonajeDelBotin({ ...BRANN, sesionAbierta: null })], ...botin,
        }));
        botinSvc.sinIdentificar.and.callFake(async () => ({ objetos: llevan, comoSeIdentifica }));
        fixture = TestBed.createComponent(TesorosCampanaComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('idCampana', 7);
        fixture.componentRef.setInput('campana', 'La mina inundada');
        await estable();
    }

    beforeEach(async () => {
        botinSvc = jasmine.createSpyObj<BotinService>('BotinService', ['botin', 'sinIdentificar', 'sePuedeDeshacer', 'deshacer', 'coger', 'devolver', 'corregir', 'cambiarDinero',
            'quitarDelBotin', 'cambiarLoQueParece', 'identificar']);
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['abrir', 'historial']);
        sesiones.historial.and.resolveTo({ sesiones: [{ numero: 4 }] } as any);
        sesiones.abrir.and.resolveTo({ sesion: { numero: 5 } } as any);
        await TestBed.configureTestingModule({
            imports: [TesorosCampanaComponent],
            providers: [
                { provide: BotinService, useValue: botinSvc }, { provide: SesionesService, useValue: sesiones }, { provide: NavegacionRolService, useValue: {} },
                { provide: ComercioService, useValue: { cambios$: () => new Subject() } }, { provide: UserService, useValue: { normasDeCreacionPendientes: false } },
            ],
        }).compileComponents();
    });

    it('ve lo que es de verdad cada cosa, en el botín y lo que han cogido', async () => {
        await abrir({ cogido: {
            dinero: [{ personaje: BRANN, mio: false, po: 170, devolvible: 170, motivo: null }],
            objetos: [crearObjetoCogido({ id: 9, sinIdentificar: true, nombre: null, parece: 'anillo' }), crearObjetoCogido({ devolvibles: 0, motivo: { codigo: 'usado', mensaje: 'Ya la ha usado.' } })],
        } });
        expect(texto()).toContain('11 cargas · 165 po · Ven «Varita» · La cueva del ogro');
        expect(texto()).toContain('En realidad, anillo de torpeza. Solo lo ves tú.');
        // Lo sin identificar llega de su ruta, con lo que es: no se repite.
        expect(component.cogido.map(({ nombre }) => nombre)).toEqual(['Anillo de caída de pluma', 'Poción (curar heridas leves)', '170 po']);
        expect(texto()).toContain('Ya la ha usado.');
        expect(boton('Más acciones: Poción (curar heridas leves), de Sira')).toBeUndefined();

        await pulsar('Sin identificar');
        expect(raiz().querySelectorAll('.tesoros__cogido tbody tr').length).toBe(1);
    });

    it('un tesoro que se acaba de dejar se puede deshacer mientras nadie coja nada', async () => {
        await abrir();
        botinSvc.sePuedeDeshacer.and.resolveTo(true);
        component.alDejar({ idReparto: 41, nombre: 'La cueva del ogro' });
        await estable();
        expect(texto()).toContain('La cueva del ogro ya está en el botín.');
        await pulsar('Deshacer');
        expect(botinSvc.deshacer).toHaveBeenCalledOnceWith(7, 41);
        expect(boton('Deshacer')).toBeUndefined();

        component.alDejar({ idReparto: 42, nombre: '' });
        botinSvc.sePuedeDeshacer.and.resolveTo(false);
        await component.cargar();
        await estable();
        expect(boton('Deshacer')).toBeUndefined();
    });

    it('le da algo a un personaje; al que no tiene sesión, se le abre al dárselo', async () => {
        await abrir();
        await component.darA(varita);
        await estable();
        expect(dialogo()!.textContent).toContain('Se le abre la sesión 5');
        raiz().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
        await estable();
        expect(sesiones.abrir).not.toHaveBeenCalled();
        await pulsar('Dar');
        expect(sesiones.abrir).toHaveBeenCalledOnceWith(32);
        expect(botinSvc.coger).toHaveBeenCalledOnceWith(7, 32, { objetos: [{ id: 12 }] });
    });

    it('devuelve, pasa y quita lo que alguien ha cogido', async () => {
        await abrir();
        const [fila] = component.cogido;
        await component.devolver(fila);
        expect(botinSvc.devolver).toHaveBeenCalledOnceWith(7, 31, { objetos: [{ idSinIdentificar: 20 }] });

        await component.pasar(fila);
        await estable();
        // A quien ya lo tiene no se le ofrece.
        expect(raiz().querySelectorAll('input[type=radio]').length).toBe(1);
        await pulsar('Pasar');
        expect(botinSvc.corregir).toHaveBeenCalledOnceWith(7, 31, 32, { objetos: [{ idSinIdentificar: 20 }] });

        component.quitar(fila);
        await estable();
        await pulsar('Quitar');
        expect(botinSvc.corregir).toHaveBeenCalledWith(7, 31, null, { objetos: [{ idSinIdentificar: 20 }] });
    });

    it('identificar: de un clic; lo maldito, eligiendo si descubre lo que es', async () => {
        await abrir();
        await component.identificar(varita);
        expect(botinSvc.identificar).toHaveBeenCalledOnceWith(7, 12, false);

        await component.identificar(anillo);
        await estable();
        expect(dialogo()!.textContent).toContain('Sira descubre');
        expect(dialogo()!.textContent!.replace(/\s+/g, ' ')).toContain('Con identificar, un 1 % por nivel de lanzador de ver la maldición.');
        raiz().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
        await estable();
        await pulsar('Identificar');
        expect(botinSvc.identificar).toHaveBeenCalledWith(7, 20, true);
    });

    it('cambia el dinero y lo que ven, y quita algo del botín preguntando', async () => {
        await abrir();
        await pulsar('Cambiar el dinero del botín');
        const campo = () => raiz().querySelector<HTMLInputElement>('dialog input')!;
        campo().value = '0';
        campo().dispatchEvent(new Event('input'));
        await estable();
        await pulsar('Guardar');
        expect(botinSvc.cambiarDinero).toHaveBeenCalledOnceWith(7, 0);

        component.cambiarLoQueVe(varita);
        await estable();
        expect(campo().value).toBe('Varita');
        await pulsar('Guardar');
        expect(botinSvc.cambiarLoQueParece).toHaveBeenCalledOnceWith(7, 12, 'Varita');

        component.quitarDelBotin(varita);
        await estable();
        await pulsar('Quitar');
        expect(botinSvc.quitarDelBotin).toHaveBeenCalledOnceWith(7, 12);
    });

    it('sin nada, solo el botín vacío', async () => {
        await abrir({ objetos: [], po: 0 }, []);
        expect(texto()).toContain('No queda nada.');
        expect(raiz().querySelector('.tesoros__cogido')).toBeNull();
    });
});
