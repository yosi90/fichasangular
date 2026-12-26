import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { PreguntaBotin, PreguntaBotinComponent } from './pregunta-botin.component';

describe('PreguntaBotinComponent', () => {
    let fixture: ComponentFixture<PreguntaBotinComponent>;
    let navegacion: jasmine.SpyObj<NavegacionRolService>;
    let hacer: jasmine.Spy;
    let cerrada: jasmine.Spy;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const boton = () => raiz().querySelector<HTMLButtonElement>('.comercio-accion')!;
    const pie = () => raiz().querySelector('.formulario__nota')!.textContent;

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        // El `close` de un `<dialog>` llega después.
        await new Promise((seguir) => setTimeout(seguir));
        fixture.detectChanges();
    }

    async function preguntar(pregunta: Partial<PreguntaBotin>): Promise<void> {
        fixture = TestBed.createComponent(PreguntaBotinComponent);
        fixture.componentRef.setInput('pregunta', { titulo: 'Coger dinero', boton: 'Coger', hacer, ...pregunta });
        fixture.componentInstance.cerrada.subscribe(cerrada);
        await estable();
    }

    async function escribir(indice: number, valor: string): Promise<void> {
        const campo = raiz().querySelectorAll('input')[indice];
        campo.value = valor;
        campo.dispatchEvent(new Event('input'));
        await estable();
    }

    beforeEach(async () => {
        hacer = jasmine.createSpy('hacer').and.resolveTo();
        cerrada = jasmine.createSpy('cerrada');
        navegacion = jasmine.createSpyObj<NavegacionRolService>('NavegacionRolService', ['abrir']);
        await TestBed.configureTestingModule({ imports: [PreguntaBotinComponent], providers: [{ provide: NavegacionRolService, useValue: navegacion }] }).compileComponents();
    });

    it('un dinero: hasta lo que hay, con céntimos y nunca cero', async () => {
        await preguntar({ campos: [{ clave: 'po', etiqueta: 'Cuánto (po)', tipo: 'po', valor: null, maximo: 200, deCuantas: true }] });
        expect(raiz().textContent).toContain('de 200');
        expect(boton().disabled).toBeTrue();
        expect(pie()).toBe('Pon una cantidad.');

        await escribir(0, '200.5');
        expect(pie()).toBe('Como mucho, 200.');
        await escribir(0, '1.005');
        expect(pie()).toContain('dos decimales');
        await escribir(0, '12.5');
        boton().click();
        await estable();
        expect(hacer).toHaveBeenCalledOnceWith({ opcion: null, textos: {}, numeros: { po: 12.5 } });
        expect(cerrada).toHaveBeenCalled();
    });

    it('un texto obligatorio, y las opciones', async () => {
        await preguntar({
            opciones: { leyenda: 'A quién', lista: [{ valor: 31, nombre: 'Sira' }, { valor: 32, nombre: 'Brann', nota: 'Se le abre la sesión 5' }], elegida: 31 },
            campos: [{ clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', valor: ' ' }],
        });
        expect(pie()).toBe('Rellena «Nombre».');
        raiz().querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
        await escribir(2, ' Un aro ');
        boton().click();
        await estable();
        expect(hacer).toHaveBeenCalledOnceWith({ opcion: 32, textos: { nombre: 'Un aro' }, numeros: {} });
    });

    it('si falla, lo dice y sigue abierta', async () => {
        hacer.and.rejectWith(new Error('Nerian no tiene sesión abierta.'));
        await preguntar({});
        boton().click();
        await estable();
        expect(pie()).toBe('Nerian no tiene sesión abierta.');
        expect(cerrada).not.toHaveBeenCalled();
        expect(boton().disabled).toBeFalse();
    });

    it('un conjuro que descubre la maldición se abre en su ficha', async () => {
        await preguntar({ conjuros: [{ idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: { porcentaje: 1, porNivelDeLanzador: true } }] });
        raiz().querySelector<HTMLButtonElement>('.comercio-enlace')!.click();
        expect(navegacion.abrir).toHaveBeenCalledOnceWith({ clase: 'referencia-manual', referencia: { tipo: 'conjuro', id: 71, nombre: 'Identificar', manualId: 0 } });
    });
});
