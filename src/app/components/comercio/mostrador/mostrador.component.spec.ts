import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComercioService } from 'src/app/services/comercio.service';
import { formatoNumero } from 'src/app/services/utils/equipo-texto';
import { DETALLE_VACIO, crearFila, crearPagina, crearPoblacion } from 'src/testing/comercio';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { MostradorComponent } from './mostrador.component';

describe('MostradorComponent', () => {
    const anillo = crearFila({
        ids: ['1-0-1', '1-0-2'], pieza: { tipo: 'objeto', id: 8 }, nombre: 'Anillo de caída de pluma', precio: 2200, tiendas: ['mago'], magica: true, unidades: 2, seCompraCon: 'mercancia',
        maldita: { nombre: 'Anillo de torpeza' },
    });
    const espada = crearFila({
        peso: 4, detalle: { ...DETALLE_VACIO, arma: { dano: '1d8', critico: '19-20/x2', ataque: 0, ataque2: null, danosExtra: [{ dados: '1d10', tipoDano: 'Fuego', condicion: 'en un crítico' }], incrementoDistancia: null, mejoraPorPoder: null } },
    });
    let comercio: jasmine.SpyObj<ComercioService>;
    let fixture: ComponentFixture<MostradorComponent>;
    const raiz = () => fixture.nativeElement as HTMLElement;

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function crear(entradas: Record<string, unknown>): Promise<void> {
        fixture = TestBed.createComponent(MostradorComponent);
        for (const [clave, valor] of Object.entries({ poblacion: crearPoblacion(), ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        await estable();
    }

    beforeEach(async () => {
        comercio = jasmine.createSpyObj<ComercioService>('ComercioService', ['mercancia']);
        comercio.mercancia.and.callFake(async (_campana, _id, filtros) => filtros?.magica ? crearPagina([anillo], 40) : crearPagina([espada]));
        await TestBed.configureTestingModule({ imports: [MostradorComponent], providers: [{ provide: ComercioService, useValue: comercio }] }).compileComponents();
    });

    it('para comprar: lo mágico de muestra y debajo lo corriente, con sus cifras y sabiendo solo hasta diez', async () => {
        await crear({ compra: true });

        expect(comercio.mercancia.calls.allArgs().map(([, , f]) => [f!.magica, f!.limit, f!.vista])).toEqual([[true, 4, 'jugador'], [false, 25, 'jugador']]);
        expect(raiz().querySelectorAll('table').length).toBe(2);
        expect(raiz().textContent).toContain('Daño 1d8 · 19-20/x2 · 4 lb');
        expect(raiz().textContent).toContain('En un crítico, más 1d10 de fuego');
        expect(raiz().textContent).toContain('10 o más');
        expect(raiz().textContent).toContain('Ver las 40');
    });

    it('lo de un manual que su campaña no admite se ve marcado: el jugador no lo añade; su máster, sí', async () => {
        const raro = { ...anillo, manuales: [24, 31] };
        comercio.mercancia.and.callFake(async (_campana, _id, filtros) => crearPagina(filtros?.magica ? [raro] : [espada]));
        for (const master of [false, true]) {
            await crear({ compra: true, manuales: new ManualesDeLaCampana([24], [], master) });
            const [suya, otra] = Array.from(raiz().querySelectorAll('tbody tr'));
            expect(suya.textContent).toContain('Manual no admitido');
            expect(suya.querySelector<HTMLButtonElement>('.comercio-tabla__acciones button')!.disabled).toBe(!master);
            expect(otra.textContent).not.toContain('Manual no admitido');
            expect(otra.querySelector<HTMLButtonElement>('.comercio-tabla__acciones button')!.disabled).toBeFalse();
        }
    });

    it('«Añadir» deja de poderse cuando ya lleva todas las iguales, y con la tienda apagada', async () => {
        await crear({ compra: true });
        const anadidas: string[] = [];
        fixture.componentInstance.anadir.subscribe((fila) => anadidas.push(fila.nombre));
        const boton = () => raiz().querySelector<HTMLButtonElement>('tbody .comercio-tabla__acciones button')!;
        boton().click();
        expect(anadidas).toEqual(['Anillo de caída de pluma']);

        fixture.componentRef.setInput('enLaCompra', new Set(['1-0-1', '1-0-2']));
        await estable();
        expect(boton().disabled).toBeTrue();
        fixture.componentRef.setInput('enLaCompra', new Set());
        fixture.componentRef.setInput('deshabilitado', true);
        await estable();
        expect(boton().disabled).toBeTrue();
    });

    it('al máster, la cuenta exacta hasta mil; de ahí en adelante, «Más de 1000»', async () => {
        await crear({ vista: 'master', gestiona: true });
        const unidades = (cuantas: number) => fixture.componentInstance.textoUnidades({ ...espada, unidades: cuantas });
        expect(unidades(12)).toBe('12');
        expect(unidades(1000)).toBe(formatoNumero(1000));
        expect(unidades(8692500)).toBe(`Más de ${formatoNumero(1000)}`);
    });

    it('el máster ve una tabla, sabe lo que es la maldita y cambia el precio en la fila', async () => {
        await crear({ vista: 'master', gestiona: true });
        expect(raiz().querySelectorAll('table').length).toBe(1);
        expect(raiz().textContent).toContain('En realidad, anillo de torpeza. Solo lo ves tú.');

        const cambios: unknown[] = [];
        const mostrador = fixture.componentInstance;
        mostrador.cambiarPrecio.subscribe((c) => cambios.push([c.fila.ids, c.precio]));
        mostrador.editarPrecio(anillo);
        mostrador.precioNuevo = 1999.999;
        mostrador.guardarPrecio(anillo);
        mostrador.precioNuevo = null;
        mostrador.guardarPrecio(anillo);
        expect(cambios).toEqual([[['1-0-1', '1-0-2'], 2000], [['1-0-1', '1-0-2'], null]]);
    });

    it('«Nueva» se dice en la lista completa, no con «Solo lo que acaba de llegar»', async () => {
        comercio.mercancia.and.callFake(async () => crearPagina([{ ...anillo, nueva: true }]));
        await crear({ vista: 'master', gestiona: true });
        const etiquetas = () => Array.from(raiz().querySelectorAll('.comercio-etiqueta')).map((e) => e.textContent!.trim());
        expect(etiquetas()).toEqual(['Maldita', 'Nueva']);
        fixture.componentRef.setInput('verNuevas', 1);
        await estable();
        expect(etiquetas()).toEqual(['Maldita']);
    });

    it('una tienda sin nada mágico enseña lo corriente', async () => {
        await crear({ vista: 'master', gestiona: true });
        fixture.componentInstance.elegirTienda('herreria');
        await estable();
        const filtros = comercio.mercancia.calls.mostRecent().args[2]!;
        expect([filtros.tienda, filtros.magica]).toEqual(['herreria', false]);
    });

    it('si falla, lo dice y se puede reintentar', async () => {
        comercio.mercancia.and.rejectWith(new Error('Sin conexión.'));
        await crear({ vista: 'master' });
        expect(raiz().querySelector('[role=alert]')?.textContent).toContain('Sin conexión.');

        comercio.mercancia.and.resolveTo(crearPagina([anillo]));
        raiz().querySelector<HTMLButtonElement>('[role=alert] button')!.click();
        await estable();
        expect(raiz().querySelector('[role=alert]')).toBeNull();
        expect(raiz().querySelectorAll('tbody tr').length).toBe(1);
    });
});
