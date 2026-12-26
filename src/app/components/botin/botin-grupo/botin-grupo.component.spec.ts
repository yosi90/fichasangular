import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { BotinDelGrupo } from 'src/app/interfaces/botin';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { BotinService } from 'src/app/services/botin.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { SesionesService } from 'src/app/services/sesiones.service';
import { UserService } from 'src/app/services/user.service';
import { BRANN, SIRA, crearBotin, crearObjetoCogido, crearObjetoDelBotin, crearPersonajeDelBotin } from 'src/testing/botin';
import { BotinGrupoComponent } from './botin-grupo.component';

describe('BotinGrupoComponent', () => {
    const pociones = crearObjetoDelBotin({ id: 13, sinIdentificar: false, parece: null, nombre: 'Poción (curar heridas leves)', cantidad: 2, tesoro: 'El puente de piedra' });
    let botinSvc: jasmine.SpyObj<BotinService>;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let cambios: Subject<string | null>;
    let alCambiar: jasmine.Spy;
    let fixture: ComponentFixture<BotinGrupoComponent>;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const texto = () => raiz().textContent!.replace(/\s+/g, ' ');
    const botones = () => Array.from(raiz().querySelectorAll('button'));
    const boton = (nombre: string) => botones().find((b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === nombre);
    const pulsar = async (nombre: string) => { boton(nombre)!.click(); await estable(); };

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        // El `close` de un `<dialog>` llega después.
        await new Promise((seguir) => setTimeout(seguir));
        fixture.detectChanges();
    }

    async function abrir(botin: Partial<BotinDelGrupo> = {}, entradas: object = {}): Promise<void> {
        botinSvc.botin.and.callFake(async () => crearBotin(botin));
        fixture = TestBed.createComponent(BotinGrupoComponent);
        Object.entries({ idCampana: 7, alCambiar, ...entradas }).forEach(([clave, valor]) => fixture.componentRef.setInput(clave, valor));
        await estable();
    }

    beforeEach(async () => {
        cambios = new Subject();
        alCambiar = jasmine.createSpy('alCambiar');
        botinSvc = jasmine.createSpyObj<BotinService>('BotinService', ['botin', 'coger', 'devolver', 'partesIguales', 'repartirAPartesIguales']);
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['abrir', 'historial']);
        sesiones.historial.and.resolveTo({ sesiones: [{ numero: 0 }, { numero: 4 }] } as any);
        await TestBed.configureTestingModule({
            imports: [BotinGrupoComponent],
            providers: [
                { provide: BotinService, useValue: botinSvc }, { provide: SesionesService, useValue: sesiones },
                { provide: ComercioService, useValue: { cambios$: () => cambios } }, { provide: UserService, useValue: { normasDeCreacionPendientes: false } },
            ],
        }).compileComponents();
    });

    it('coge de un clic lo que es uno solo, y vuelve a leer el botín', async () => {
        await abrir();
        expect(texto()).toContain('Varita Sin identificar');
        expect(texto()).toContain('La cueva del ogro');
        await pulsar('Coger: Varita');
        expect(botinSvc.coger).toHaveBeenCalledOnceWith(7, 31, { objetos: [{ id: 12 }] });
        expect(botinSvc.botin).toHaveBeenCalledTimes(2);
        expect(alCambiar).toHaveBeenCalledTimes(1);
    });

    it('de varias pregunta cuántas, y propone una; el dinero, cuánto', async () => {
        await abrir({ objetos: [pociones] });
        await pulsar('Coger: Poción (curar heridas leves) ×2');
        expect(raiz().querySelector('dialog')!.textContent).toContain('de 2');
        await pulsar('Coger');
        expect(botinSvc.coger).toHaveBeenCalledOnceWith(7, 31, { objetos: [{ id: 13, cantidad: 1 }] });

        await pulsar('Coger dinero');
        const campo = raiz().querySelector<HTMLInputElement>('dialog input')!;
        campo.value = '200';
        campo.dispatchEvent(new Event('input'));
        await estable();
        await pulsar('Coger');
        expect(botinSvc.coger).toHaveBeenCalledWith(7, 31, { po: 200 });
        expect(raiz().querySelector('dialog')).toBeNull();
    });

    it('si otro lo cogió antes, lo dice y enseña lo que queda', async () => {
        await abrir();
        botinSvc.coger.and.rejectWith(new ProfileApiError('Brann ha cogido antes la varita.', 'ya_cogido', 409));
        botinSvc.botin.and.resolveTo(crearBotin({ objetos: [], po: 0 }));
        await pulsar('Coger: Varita');
        expect(raiz().querySelector('[role=status]')!.textContent).toContain('Brann ha cogido antes la varita.');
        expect(texto()).toContain('No queda nada.');
        expect(alCambiar).not.toHaveBeenCalled();
    });

    it('sin una sesión abierta no se coge nada, y se le abre desde aquí', async () => {
        await abrir({ personajes: [crearPersonajeDelBotin({ sesionAbierta: null })] });
        expect(texto()).toContain('Sira no tiene una sesión abierta.');
        expect(boton('Coger: Varita')!.disabled).toBeTrue();
        await pulsar('Abrir la sesión 5');
        expect(sesiones.abrir).toHaveBeenCalledOnceWith(31);
        expect(alCambiar).toHaveBeenCalled();
    });

    it('con dos personajes elige quién lo coge; en la ficha, lo coge el suyo', async () => {
        const personajes = [crearPersonajeDelBotin(), crearPersonajeDelBotin({ id: 33, nombre: 'Tamsin' })];
        await abrir({ personajes });
        expect(raiz().querySelectorAll('option').length).toBe(2);
        fixture.componentInstance.elegir(33);
        await estable();
        await pulsar('Coger: Varita');
        expect(botinSvc.coger).toHaveBeenCalledOnceWith(7, 33, { objetos: [{ id: 12 }] });

        await abrir({ personajes }, { idPersonaje: 31 });
        expect(raiz().querySelector('select')).toBeNull();
        await pulsar('Coger: Varita');
        expect(botinSvc.coger).toHaveBeenCalledWith(7, 31, { objetos: [{ id: 12 }] });
    });

    it('sin ningún personaje suyo solo mira', async () => {
        await abrir({ personajes: [crearPersonajeDelBotin({ mio: false })] });
        expect(texto()).toContain('1200 po');
        expect(botones().length).toBe(0);
    });

    it('las partes iguales: enseña lo de cada uno y reparte lo que ha enseñado', async () => {
        await abrir();
        botinSvc.partesIguales.and.resolveTo({ po: 1200, partes: [{ personaje: SIRA, po: 600, seLoLleva: true }, { personaje: BRANN, po: 600, seLoLleva: false }] });
        await pulsar('Partes iguales');
        expect(raiz().querySelector('dialog')!.textContent).toContain('Sin sesión abierta: su parte se queda en el botín');
        await pulsar('Repartir');
        expect(botinSvc.repartirAPartesIguales).toHaveBeenCalledOnceWith(7, 1200);
    });

    it('lo ya cogido: devuelve lo suyo, lo de otro no, y lo que ya no se puede dice por qué', async () => {
        const cogido = {
            dinero: [{ personaje: SIRA, mio: true, po: 50, devolvible: 50, motivo: null }],
            objetos: [
                crearObjetoCogido({ sinIdentificar: true, parece: 'poción', nombre: null }), crearObjetoCogido({ id: 6, nombre: 'Espada larga', personaje: BRANN, mio: false }),
                crearObjetoCogido({ id: 7, nombre: 'Virote', devolvibles: 0, motivo: { codigo: 'usado', mensaje: 'Ya lo ha gastado.' } }),
            ],
        };
        await abrir({ cogido });
        expect(texto()).not.toContain('Ya cogido');
        await abrir({ cogido }, { conCogido: true });
        expect(texto()).toContain('Sira · Ya lo ha gastado.');
        expect(botones().map((b) => b.getAttribute('aria-label')).filter((nombre) => nombre?.startsWith('Devolver'))).toEqual(['Devolver: Poción', 'Devolver dinero de Sira']);
        await pulsar('Devolver: Poción');
        expect(botinSvc.devolver).toHaveBeenCalledOnceWith(7, 31, { objetos: [{ idCogido: 5 }] });
        await pulsar('Devolver dinero de Sira');
        await pulsar('Devolver');
        expect(botinSvc.devolver).toHaveBeenCalledWith(7, 31, { po: 50 });
    });

    it('se vuelve a leer cuando cambia en la campaña; si no se puede leer, lo dice', async () => {
        await abrir();
        botinSvc.botin.and.rejectWith(new Error('No hay red.'));
        cambios.next('b');
        await estable();
        expect(raiz().querySelector('[role=alert]')!.textContent).toContain('No hay red.');
        expect(boton('Reintentar')).toBeDefined();
    });
});
