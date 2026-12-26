import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { BotinService } from 'src/app/services/botin.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { MonstruoService } from 'src/app/services/monstruo.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { SIRA, crearObjetoTirado, crearTesoro } from 'src/testing/botin';
import { NuevoTesoroComponent } from './nuevo-tesoro.component';

describe('NuevoTesoroComponent', () => {
    const anillo = crearObjetoTirado({
        nombre: 'Anillo de caída de pluma', pieza: { tipo: 'objeto', id: 3 }, valor: 2200, parece: 'anillo', maldita: { id: 88, nombre: 'Anillo de torpeza' },
    });
    let botinSvc: jasmine.SpyObj<BotinService>;
    let dejado: jasmine.Spy;
    let cerrada: jasmine.Spy;
    let fixture: ComponentFixture<NuevoTesoroComponent>;
    let component: NuevoTesoroComponent;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const texto = () => raiz().textContent!.replace(/\s+/g, ' ');
    const enLaPagina = () => [...Array.from(raiz().querySelectorAll('button')), ...Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-panel button'))];
    const boton = (nombre: string) => enLaPagina().find((b) => (b.getAttribute('aria-label') ?? b.textContent!.trim()) === nombre);
    const pulsar = async (nombre: string) => { boton(nombre)!.click(); await estable(); };

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        // El `close` de un `<dialog>` llega después.
        await new Promise((seguir) => setTimeout(seguir));
        fixture.detectChanges();
    }

    async function escribir(selector: string, valor: string): Promise<void> {
        const campo = raiz().querySelector<HTMLInputElement>(selector)!;
        campo.value = valor;
        campo.dispatchEvent(new Event('input'));
        await estable();
    }

    async function tirarUnNivel(): Promise<void> {
        await pulsar('De un nivel');
        await pulsar('Tirar');
    }

    beforeEach(async () => {
        dejado = jasmine.createSpy('dejado');
        cerrada = jasmine.createSpy('cerrada');
        botinSvc = jasmine.createSpyObj<BotinService>('BotinService', ['tirar', 'tirarOtra', 'repartir']);
        botinSvc.tirar.and.callFake(async () => crearTesoro({ objetos: [{ ...anillo }, crearObjetoTirado({ magica: false, nombre: 'Escudo pesado', valor: 170 })], avisos: ['Osgo: más su equipo'] }));
        botinSvc.repartir.and.resolveTo(41);
        await TestBed.configureTestingModule({
            imports: [NuevoTesoroComponent],
            providers: [
                { provide: BotinService, useValue: botinSvc }, { provide: CatalogoTiendaService, useValue: {} }, { provide: NavegacionRolService, useValue: {} },
                { provide: TamanoService, useValue: { getTamanos: () => of([]) } },
                { provide: MonstruoService, useValue: {
                    getMonstruosIndice: () => of([{ Id: 5, Nombre: 'Ogro', Valor_desafio: '3' }]), getMonstruo: () => of({ Id: 5, Tesoro: 'Estándar' }),
                } },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(NuevoTesoroComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('idCampana', 7);
        fixture.componentRef.setInput('lugar', 'La mina inundada');
        component.dejado.subscribe(dejado);
        component.cerrada.subscribe(cerrada);
        await estable();
    });

    it('de unas criaturas: la misma otra vez, una más; la del catálogo, por su id, y la que no está, con lo que se escribe', async () => {
        expect(boton('Tirar')!.disabled).toBeTrue();
        await component.anadirCriatura(5);
        await component.anadirCriatura(5);
        component.anadirOtraCriatura();
        await component.pregunta!.hacer({ opcion: null, textos: { nombre: 'Capataz', vd: '1/2', tesoro: 'Doble' }, numeros: {} });
        component.pregunta = null;
        await estable();
        expect(Array.from(raiz().querySelectorAll('tbody tr')).map((fila) => Array.from((fila as HTMLTableRowElement).cells).slice(0, 3).map((celda) => celda.textContent!.trim()).join(' ')))
            .toEqual(['Ogro 3 Estándar', 'Capataz 1/2 Doble']);

        component.malditos = false;
        await pulsar('Tirar');
        expect(botinSvc.tirar).toHaveBeenCalledOnceWith(7, { criaturas: [{ idMonstruo: 5, cuantas: 2 }, { nombre: 'Capataz', vd: '1/2', tesoro: 'Doble', cuantas: 1 }], malditos: false });
        expect(texto()).toContain('La mina inundada · Ogro ×2 y capataz');
    });

    it('lo revisa y lo deja al grupo: lo mágico, sin identificar, con lo que ven', async () => {
        await tirarUnNivel();
        expect(botinSvc.tirar).toHaveBeenCalledOnceWith(7, { nivel: 1 });
        expect(texto()).toContain('Osgo: «más su equipo». Añádelo tú.');
        expect(texto()).toContain('En realidad, anillo de torpeza. Solo lo ves tú.');
        expect(texto()).toContain('300 pp');

        await escribir('.tesoro__ven input', 'Un aro de plata');
        await pulsar('Cambiar el nombre');
        await escribir('dialog input', 'La cueva del ogro');
        await pulsar('Guardar');
        expect(raiz().querySelector('h2')!.textContent).toContain('La cueva del ogro');
        await pulsar('Dejar al grupo');
        expect(botinSvc.repartir).toHaveBeenCalledOnceWith(7, {
            concepto: 'La cueva del ogro', fondo: {
                monedas: { pp: 300, po: 500 }, bienes: [{ nombre: 'Amatista', valor: 100 }], objetos: [
                    { pieza: { tipo: 'objeto', id: 3 }, maldita: 88, sinIdentificar: true, parece: 'Un aro de plata' },
                    { pieza: { tipo: 'arma', id: 26, bonificadorMejora: 1 } },
                ],
            },
        } as any);
        expect(dejado).toHaveBeenCalledOnceWith({ idReparto: 41, nombre: 'La cueva del ogro' });
    });

    it('lo de un solo personaje va a él', async () => {
        fixture.componentRef.setInput('personaje', SIRA);
        await tirarUnNivel();
        expect(texto()).toContain('El jugador ve');
        await pulsar('Dárselo a Sira');
        expect(botinSvc.repartir.calls.mostRecent().args[1]).toEqual({ reparto: [jasmine.objectContaining({ idPersonaje: 31, monedas: { pp: 300, po: 500 } })] } as any);
    });

    it('tira otra cosa en su lugar, en su sitio, y quita lo que sobra', async () => {
        await tirarUnNivel();
        botinSvc.tirarOtra.and.resolveTo({ bienes: [], objetos: [crearObjetoTirado({ nombre: 'Varita' }), crearObjetoTirado({ nombre: 'Capa' })] });
        await component.tirarOtra(component.tesoro!.objetos[0]);
        expect(botinSvc.tirarOtra).toHaveBeenCalledOnceWith(7, 'menor', true);
        expect(component.tesoro!.objetos.map(({ nombre }) => nombre)).toEqual(['Varita', 'Capa', 'Escudo pesado']);

        [...component.tesoro!.objetos, ...component.tesoro!.bienes].forEach((cosa) => component.quitar(cosa));
        component.quitarMonedas();
        await estable();
        expect(texto()).toContain('No llevaban nada');
        expect(boton('Dejar al grupo')!.disabled).toBeTrue();
    });

    it('a mano: el nombre, el dinero y algo sin ficha', async () => {
        await pulsar('A mano');
        await escribir('input[type=number]', '120.5');
        await pulsar('Seguir');
        component.anadirSinFicha();
        await component.pregunta!.hacer({ opcion: null, textos: { nombre: 'Tapiz' }, numeros: { cantidad: 1, valor: 50 } });
        component.pregunta = null;
        await estable();
        expect(boton('Tirar otra vez')).toBeUndefined();
        expect(component.valor.total).toBe(170.5);
        await pulsar('Dejar al grupo');
        expect(botinSvc.repartir).toHaveBeenCalledOnceWith(7, { fondo: { monedas: { po: 120.5 }, objetos: [{ nombre: 'Tapiz', cantidad: 1, valor: 50 }] } });
    });

    it('antes de perder un tesoro ya tirado, pregunta; sin nada, se cierra', async () => {
        component.cerrar();
        expect(cerrada).toHaveBeenCalledTimes(1);
        await tirarUnNivel();
        await pulsar('Cancelar');
        expect(cerrada).toHaveBeenCalledTimes(1);
        expect(raiz().querySelector('dialog')!.textContent).toContain('¿Salir sin dejarlo?');
        await pulsar('Salir');
        expect(cerrada).toHaveBeenCalledTimes(2);
    });

    it('si la tirada falla, lo dice y se puede reintentar', async () => {
        botinSvc.tirar.and.rejectWith(new Error('Sin conexión.'));
        await tirarUnNivel();
        expect(raiz().querySelector('[role=alert]')!.textContent).toContain('Sin conexión.');
        botinSvc.tirar.and.resolveTo(crearTesoro());
        await pulsar('Reintentar');
        expect(component.tesoro).not.toBeNull();
    });
});
