import { ComponentFixture, TestBed } from '@angular/core/testing';
import { crearPoblacion } from 'src/testing/comercio';
import { VenderComponent } from './vender.component';

describe('VenderComponent', () => {
    const base = { encantamientos: [], conjuro: null, material: null, granCalidad: false, bonificadorMejora: 0 };
    let tienda: any;
    let fixture: ComponentFixture<VenderComponent>;
    const raiz = () => fixture.nativeElement as HTMLElement;

    /** Le compran como mucho tres espadas (7,5 po cada una) y no la capa. */
    const consulta = async (_id: number, _lugar: number | null, elegidas: { idPersonajeEquipo: number; cantidad: number; }[]) => {
        const espadas = elegidas.find((e) => e.idPersonajeEquipo === 1);
        const cantidad = espadas?.cantidad ?? 20;
        const compran = Math.min(3, cantidad);
        return {
            total: espadas ? compran * 7.5 : 0,
            piezas: [
                { idPersonajeEquipo: 1, nombre: 'espada larga', cantidad, elegida: !!espadas, daPorUnidad: 7.5, compran, po: compran * 7.5,
                    mensaje: cantidad > 3 ? 'Ahora mismo no tienen dinero para más de 3.' : null },
                { idPersonajeEquipo: 2, nombre: 'capa', cantidad: 1, elegida: false, daPorUnidad: 30000, compran: 0, po: 0, mensaje: 'Vale demasiado para esta población.' },
            ],
        };
    };

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        tienda = {
            poblacion: crearPoblacion(), idPersonaje: 129, nombre: 'Nerian', guardando: false, motivoSinTienda: null, cerrar: () => undefined,
            datos: { pj: () => ({ Equipo: [{ ...base, id: 1, nombre: 'Espada larga', cantidad: 20 }, { ...base, id: 2, nombre: 'Capa', cantidad: 1 }] }) },
            comercio: { consultarVentas: jasmine.createSpy('consultarVentas').and.callFake(consulta) },
            apuntar: jasmine.createSpy('apuntar').and.resolveTo({ hecho: true, error: '', campo: null }),
        };
        await TestBed.configureTestingModule({ imports: [VenderComponent] }).compileComponents();
        fixture = TestBed.createComponent(VenderComponent);
        fixture.componentRef.setInput('tienda', tienda);
        await estable();
    });

    it('dice por qué no compran una, y no deja venderla', () => {
        const [, capa] = Array.from(raiz().querySelectorAll('tbody tr'));
        expect(capa.textContent).toContain('Vale demasiado para esta población.');
        expect(capa.querySelector('button')!.disabled).toBeTrue();
    });

    it('de un montón vende lo que le compran y dice antes con cuántas se queda', async () => {
        fixture.componentInstance.elegir(fixture.componentInstance.piezas[0]);
        await estable();
        expect(tienda.comercio.consultarVentas).toHaveBeenCalledWith(129, 3, [{ idPersonajeEquipo: 1, cantidad: 20 }]);
        const texto = raiz().querySelector('section')!.textContent!;
        expect(texto).toContain('× 3');
        expect(texto).toContain('Se queda con 17');
        expect(texto).toContain('22,5 po');

        await fixture.componentInstance.vender();
        expect(tienda.apuntar).toHaveBeenCalledOnceWith({ tipo: 'venta', idPersonajeEquipo: 1, cantidad: 3, idPoblacion: 3 }, 'Vendido por 22,5 po.');
        expect(fixture.componentInstance.elegidas).toEqual([]);
    });

    it('si una venta falla, lo dice y no sigue', async () => {
        fixture.componentInstance.elegir(fixture.componentInstance.piezas[0]);
        await estable();
        tienda.apuntar.and.resolveTo({ hecho: false, error: 'Se han quedado sin dinero.', campo: null });
        await fixture.componentInstance.vender();
        await estable();
        expect(raiz().querySelector('section [role=alert]')?.textContent).toBe('Se han quedado sin dinero.');
        expect(fixture.componentInstance.elegidas.length).toBe(1);
    });

    it('con un error al preguntar, «Reintentar»; sin tienda, el motivo', async () => {
        tienda.comercio.consultarVentas.and.rejectWith(new Error('Sin conexión.'));
        await fixture.componentInstance.preguntar();
        await estable();
        expect(raiz().querySelector('[role=alert]')?.textContent).toContain('Sin conexión.');

        tienda.motivoSinTienda = 'El grupo no está en ninguna.';
        fixture.componentRef.setInput('revision', 2);
        await estable();
        expect(raiz().textContent!.trim()).toBe('El grupo no está en ninguna.');
    });
});
