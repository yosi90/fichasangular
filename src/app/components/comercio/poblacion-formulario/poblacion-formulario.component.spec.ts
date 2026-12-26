import { of } from 'rxjs';
import { crearDatosDelMaster, crearPoblacion } from 'src/testing/comercio';
import { PoblacionFormularioComponent } from './poblacion-formulario.component';

describe('PoblacionFormularioComponent', () => {
    const opciones = {
        mezclas: ['integrada'], razas: ['humana'], mercancias: [{ clave: 'armas', nombre: 'Armas', magica: false }, { clave: 'pociones', nombre: 'Pociones', magica: true }],
        tamanos: [{ id: 6, nombre: 'Ciudad grande', habitantesMinimo: 12001, habitantesMaximo: 25000, limitePo: 40000 },
            { id: 7, nombre: 'Metrópolis', habitantesMinimo: 25001, habitantesMaximo: null, limitePo: 100000 }],
    };
    let comercio: any;

    async function crear(poblacion = null as ReturnType<typeof crearPoblacion> | null): Promise<PoblacionFormularioComponent> {
        const component = new PoblacionFormularioComponent(comercio, { getManuales: () => of([{ Id: 2, Nombre: 'Rol salvaje' }]) } as any);
        component.idCampana = 7;
        component.poblacion = poblacion;
        component.dialogo = { nativeElement: { open: false } } as any;
        component.ngOnInit();
        await new Promise((seguir) => setTimeout(seguir));
        return component;
    }

    beforeEach(() => comercio = {
        opciones: async () => opciones, crear: jasmine.createSpy('crear').and.resolveTo(crearPoblacion()), cambiar: jasmine.createSpy('cambiar').and.resolveTo(crearPoblacion()),
    });

    it('al crearla manda solo lo que se ha elegido', async () => {
        const component = await crear();
        expect(component.pistaHabitantes).toBe('Al azar');
        component.elegirTamano('Ciudad grande');
        expect(component.pistaHabitantes).toBe('Al azar, de 12.001 a 25.000');
        component.puerto = false;
        component.anadir(component.falta, { value: 'pociones' } as any);
        expect(component.mercanciasLibres.map((m) => m.clave)).toEqual(['armas']);
        await component.guardar();
        expect(comercio.crear).toHaveBeenCalledOnceWith(7, { tamano: 'Ciudad grande', puerto: false, falta: ['pociones'] });
    });

    it('al cambiar cómo es, parte de lo que hay y la rehace con su revisión', async () => {
        const component = await crear(crearPoblacion({ master: crearDatosDelMaster() }));
        expect([component.titulo, component.tamano, component.raza, component.malditos]).toEqual(['Cambiar cómo es', 'Ciudad grande', 'humana', 5]);
        component.elegirTamano('Metrópolis');
        expect(component.habitantes).toBeNull();
        await component.guardar();
        expect(comercio.cambiar).toHaveBeenCalledOnceWith(7, 3, {
            revision: 5, rehacer: { tamano: 'Metrópolis', habitantes: null, puerto: true, raza: 'humana', mezcla: 'integrada', sobra: ['armas'], falta: null, malditos: 5, manuales: [1], semilla: 'abc' },
        });
    });

    it('si no se guarda, sigue abierta con el error', async () => {
        const component = await crear();
        const cerrada = jasmine.createSpy('cerrada');
        component.cerrada.subscribe(cerrada);
        comercio.crear.and.rejectWith(new Error('Hay 50 poblaciones, que son las que caben.'));
        await component.guardar();
        expect(component.error).toBe('Hay 50 poblaciones, que son las que caben.');
        expect(cerrada).not.toHaveBeenCalled();
    });
});
