import { DETALLE_VACIO, crearFila, crearPoblacion } from 'src/testing/comercio';
import { ComprarComponent, cuerpoDeLaCompra } from './comprar.component';

describe('ComprarComponent', () => {
    const anillo = crearFila({ ids: ['1-0-1', '1-0-2'], pieza: { tipo: 'objeto', id: 8 }, nombre: 'Anillo', precio: 100.1, tiendas: ['mago'], magica: true, unidades: 2, seCompraCon: 'mercancia' });
    const flechas = crearFila({ ids: ['municion:1'], pieza: { tipo: 'municion', id: 1, cantidad: 20 }, nombre: 'Flechas', precio: 1 });
    const posada = crearFila({ ids: ['servicio:posada'], pieza: null, nombre: 'Noche de posada', precio: 0.2, unidades: null, seCompraCon: 'sinFicha' });
    /** Corriente, pero la ha puesto el máster: se compra por sus piezas. */
    const antorchas = crearFila({ ids: ['m-1', 'm-2', 'm-3'], nombre: 'Antorcha azul', pieza: null, precio: 2, unidades: 3, seCompraCon: 'mercancia' });
    let tienda: any;
    let component: ComprarComponent;

    beforeEach(() => {
        tienda = {
            poblacion: crearPoblacion(), saldo: 300, guardando: false, nombre: 'Nerian', datos: {},
            comprar: jasmine.createSpy('comprar').and.resolveTo({ hecho: true, error: '', campo: null }),
        };
        component = new ComprarComponent();
        component.tienda = tienda;
        component.ngOnChanges({});
    });

    it('cada línea va en el campo que dice `seCompraCon`: por sus piezas, los lotes por unidades y lo que no tiene ficha, por su nombre', () => {
        const { compra, campos } = cuerpoDeLaCompra([
            { fila: anillo, cantidad: 2 }, { fila: flechas, cantidad: 2 }, { fila: posada, cantidad: 3 }, { fila: antorchas, cantidad: 2 },
        ]);
        expect(compra).toEqual({
            mercancia: ['1-0-1', '1-0-2', 'm-1', 'm-2'], piezas: [{ tipo: 'municion', id: 1, cantidad: 40 }], sinFicha: [{ nombre: 'Noche de posada', cantidad: 3 }],
        });
        expect([...campos]).toEqual([['mercancia[0]', 0], ['mercancia[1]', 0], ['piezas[0]', 1], ['sinFicha[0]', 2], ['mercancia[2]', 3], ['mercancia[3]', 3]]);
    });

    it('de dos piezas que se llaman igual, dice el tamaño de la que no es Mediana', () => {
        const linea = (nombre: string) => ({ fila: crearFila({ detalle: { ...DETALLE_VACIO, tamano: { id: 1, nombre } } }), cantidad: 1 });
        expect(component.lugares(linea('Pequeño'))).toContain('Tamaño pequeño · ');
        expect(component.lugares(linea('Mediano'))).not.toContain('Tamaño');
    });

    it('junta las iguales, cuenta y suma; con más de lo que tiene no deja comprar', () => {
        component.anadir(anillo);
        component.anadir(anillo);
        component.anadir(anillo);
        component.anadir(flechas);
        expect(component.lineas.map((linea) => [linea.fila.nombre, component.unidades(linea)])).toEqual([['Anillo', 2], ['Flechas', 1]]);
        expect([component.cuantas, component.total, component.queda, component.motivo]).toEqual([3, 201.2, 98.8, '']);

        component.lineas[1].cantidad = 100;
        expect(component.motivo).toBe('No le llega el saldo para todo.');
        component.lineas[1].cantidad = 0;
        expect(component.motivo).toBe('Pon cuántas quiere de cada cosa.');
    });

    it('de lo corriente que ha puesto el máster no se lleva más de lo que hay', () => {
        component.anadir(antorchas);
        component.lineas[0].cantidad = 3;
        component.cambiarCantidad();
        expect([...component.enLaCompra]).toEqual(['m-1', 'm-2', 'm-3']);
        expect(component.motivo).toBe('');
        component.lineas[0].cantidad = 4;
        expect(component.motivo).toBe('De Antorcha azul solo quedan 3.');
    });

    it('al comprar manda la población y se vacía', async () => {
        component.anadir(flechas);
        await component.comprar();
        expect(tienda.comprar).toHaveBeenCalledOnceWith({ idPoblacion: 3, piezas: [{ tipo: 'municion', id: 1, cantidad: 20 }] }, 'Comprado por 1 po.');
        expect(component.lineas).toEqual([]);
    });

    it('una pieza que se llevó otro se quita de la compra y se dice; otro error señala su línea', async () => {
        component.anadir(flechas);
        component.anadir(anillo);
        tienda.comprar.and.resolveTo({ hecho: false, error: 'Ya no está.', campo: 'mercancia[0]' });
        await component.comprar();
        expect(component.lineas.map((linea) => linea.fila.nombre)).toEqual(['Flechas']);
        expect(component.error).toBe('Anillo ya no está a la venta. No se ha cobrado nada: revisa lo demás.');

        tienda.comprar.and.resolveTo({ hecho: false, error: 'No la deja la campaña.', campo: 'piezas[0].cantidad' });
        await component.comprar();
        expect(component.lineaConError).toBe(0);
        expect(component.error).toBe('No la deja la campaña.');
    });

    it('en otra población, lo que llevaba no vale', () => {
        component.anadir(flechas);
        component.ngOnChanges({});
        expect(component.lineas.length).toBe(1);
        tienda.poblacion = crearPoblacion({ id: 4 });
        component.ngOnChanges({});
        expect(component.lineas).toEqual([]);
    });
});
