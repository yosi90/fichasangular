import { Subject } from 'rxjs';
import { ComprarComponent } from './comprar/comprar.component';
import { DatosTiendaDeSesion, TiendaDeSesion } from './tienda-de-sesion';
import { VenderComponent } from './vender/vender.component';
import { crearEncargo, crearPoblacion, crearPoblaciones } from 'src/testing/comercio';

describe('TiendaDeSesion', () => {
    let entradas: Record<string, any>;
    let salidas: Record<string, Subject<any>>;
    let datos: DatosTiendaDeSesion;
    let comercio: any;
    let cambios: Subject<string | null>;
    let destruida: boolean;

    beforeEach(() => {
        entradas = {};
        salidas = { cancelar: new Subject(), elegirPestana: new Subject(), elegirLugar: new Subject(), confirmar: new Subject() };
        destruida = false;
        cambios = new Subject();
        comercio = {
            poblaciones: jasmine.createSpy('poblaciones').and.callFake(async () => crearPoblaciones()),
            poblacion: jasmine.createSpy('poblacion').and.callFake(async (_c: number, id: number) => crearPoblacion({ id, nombre: id === 3 ? 'Puerto Alto' : 'Cruce Viejo' })),
            encargosDe: jasmine.createSpy('encargosDe').and.resolveTo([crearEncargo({ listo: true }), crearEncargo({ id: 10, enCurso: false })]),
            cambios$: () => cambios,
        };
        const instance = Object.assign({ regla: null as any }, salidas);
        datos = {
            capa: { createComponent: () => ({ instance, destroy: () => destruida = true, setInput: (clave: string, valor: unknown) => {
                entradas[clave] = valor;
                if (clave === 'regla') instance.regla = valor;
            } }) } as any,
            numero: 4, idCampana: 7, esMaster: false, politica: {} as any, soloOficial: false, pj: () => ({ Id: 129, Nombre: 'Nerian' }) as any, saldo: () => 9200,
            regla: () => ({ sugerido: 9200 }) as any,
            comprar: jasmine.createSpy('comprar').and.resolveTo({ hecho: true, error: '', campo: null }),
            apuntar: jasmine.createSpy('apuntar').and.resolveTo({ hecho: true, error: '', campo: null }),
            alCerrar: jasmine.createSpy('alCerrar'),
        };
    });

    async function abrir(cambiosDatos: Partial<DatosTiendaDeSesion> = {}): Promise<TiendaDeSesion> {
        const tienda = new TiendaDeSesion({ ...datos, ...cambiosDatos }, comercio, { articulos: async () => [], conjuros: async () => [] } as any);
        await tienda.abrir();
        await new Promise((seguir) => setTimeout(seguir));
        return tienda;
    }

    it('abre las tiendas de la población del grupo; el jugador no elige otra', async () => {
        await abrir();
        expect(entradas['titulo']).toBe('Puerto Alto');
        expect(entradas['subtitulo']).toBe('Ciudad grande · Puerto · Unos 10.000 habitantes · Dinero de sobra');
        expect(entradas['lugares']).toEqual([]);
        expect(entradas['contenido']).toBe(ComprarComponent);
        expect(entradas['pestanas'].map((p: any) => p.nombre)).toEqual(['Comprar', 'Vender', 'Encargar (1 por recoger)']);

        salidas['elegirPestana'].next('vender');
        expect(entradas['contenido']).toBe(VenderComponent);
    });

    it('sin población, el catálogo entero; si la campaña no lo deja, lo dice al jugador y al máster no', async () => {
        const sinGrupo = crearPoblaciones({ poblaciones: [] });
        comercio.poblaciones.and.resolveTo(sinGrupo);
        await abrir();
        expect(entradas['contenido']).toBeNull();
        expect(entradas['titulo']).toBe('Sesión 4: comprar, vender o encargar');

        comercio.poblaciones.and.resolveTo({ ...sinGrupo, permitirTiendaGeneral: false });
        const tienda = await abrir();
        expect(entradas['contenido']).toBe(ComprarComponent);
        expect(tienda.motivoSinTienda).toContain('Lo pone el máster.');
        expect((await abrir({ esMaster: true })).motivoSinTienda).toBeNull();
    });

    it('si no se pueden leer las poblaciones (o sin campaña), el catálogo como siempre', async () => {
        comercio.poblaciones.and.rejectWith(new Error('403'));
        await abrir();
        expect(entradas['contenido']).toBeNull();
        comercio.poblaciones.calls.reset();
        await abrir({ idCampana: null });
        expect(comercio.poblaciones).not.toHaveBeenCalled();
    });

    it('el máster elige dónde compra, también el catálogo entero', async () => {
        await abrir({ esMaster: true });
        expect(entradas['lugares']).toEqual([{ id: 3, nombre: 'Puerto Alto' }, { id: 4, nombre: 'Cruce Viejo' }, { id: null, nombre: 'Todo el catálogo' }]);
        salidas['elegirLugar'].next(4);
        await new Promise((seguir) => setTimeout(seguir));
        expect(entradas['titulo']).toBe('Cruce Viejo');
        salidas['elegirLugar'].next(null);
        await new Promise((seguir) => setTimeout(seguir));
        expect(entradas['contenido']).toBeNull();
    });

    it('lo que cambia en la campaña se vuelve a leer; mientras guarda, no', async () => {
        const tienda = await abrir();
        const antes = tienda.revision;
        cambios.next('b');
        await new Promise((seguir) => setTimeout(seguir));
        expect(tienda.revision).toBe(antes + 1);
        tienda.guardando = true;
        cambios.next('c');
        await new Promise((seguir) => setTimeout(seguir));
        expect(tienda.revision).toBe(antes + 1);
    });

    it('tras guardar, dice lo que ha pasado y el saldo; si falla, sigue abierta', async () => {
        const tienda = await abrir();
        await tienda.apuntar({ tipo: 'venta', idPersonajeEquipo: 1, cantidad: 1 }, 'Vendido por 5 po.');
        expect(entradas['aviso']).toMatch(/^Vendido por 5 po\. Le quedan 9\.?200 po\.$/);
        expect(entradas['guardando']).toBeFalse();

        (datos.apuntar as jasmine.Spy).and.resolveTo({ hecho: false, error: 'No.', campo: null });
        expect((await tienda.apuntar({ tipo: 'nota', texto: 'x' }, 'Hecho.')).error).toBe('No.');
        expect(entradas['aviso']).toBe('');
        expect(destruida).toBeFalse();
    });

    it('la compra del catálogo cierra al guardarse; con un error, señala la pieza', async () => {
        await abrir({ idCampana: null, comprar: async () => ({ hecho: false, error: 'No la deja.', campo: 'piezas[1]' }) });
        salidas['confirmar'].next({ piezas: [{ tipo: 'arma', id: 5 }] });
        await new Promise((seguir) => setTimeout(seguir));
        expect([entradas['error'], entradas['piezaConError'], entradas['guardando']]).toEqual(['No la deja.', 1, false]);

        await abrir({ idCampana: null });
        salidas['confirmar'].next({ piezas: [{ tipo: 'arma', id: 5 }], conjurosLibro: [] });
        await new Promise((seguir) => setTimeout(seguir));
        expect(datos.comprar).toHaveBeenCalledOnceWith({ piezas: [{ tipo: 'arma', id: 5 }] });
        expect(destruida).toBeTrue();
        expect(datos.alCerrar).toHaveBeenCalled();
    });
});
