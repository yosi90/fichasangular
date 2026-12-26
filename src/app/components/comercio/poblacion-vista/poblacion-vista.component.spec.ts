import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import Swal from 'sweetalert2';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { AppToastService } from 'src/app/services/app-toast.service';
import { CatalogoTiendaService } from 'src/app/services/catalogo-tienda.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { ManualService } from 'src/app/services/manual.service';
import { UserService } from 'src/app/services/user.service';
import { crearDatosDelMaster, crearEncargo, crearFila, crearPagina, crearPoblacion } from 'src/testing/comercio';
import { PoblacionVistaComponent } from './poblacion-vista.component';

describe('PoblacionVistaComponent', () => {
    let comercio: jasmine.SpyObj<ComercioService>;
    let avisos: jasmine.SpyObj<AppToastService>;
    let cambios: Subject<string | null>;
    let fixture: ComponentFixture<PoblacionVistaComponent>;
    let component: PoblacionVistaComponent;
    const raiz = () => fixture.nativeElement as HTMLElement;
    const delMaster = () => crearPoblacion({ master: crearDatosDelMaster(), datos: { ...crearPoblacion().datos, habitantes: 13795, dineroAOjo: '' } });

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        cambios = new Subject();
        comercio = jasmine.createSpyObj<ComercioService>('ComercioService',
            ['poblacion', 'mercancia', 'cambiar', 'pasarDias', 'encargosDeCampana', 'malditos', 'descubrirMaldita', 'opciones', 'cambios$']);
        comercio.cambios$.and.returnValue(cambios);
        comercio.poblacion.and.callFake(async (_c, _p, vista) => vista === 'jugador' ? crearPoblacion() : delMaster());
        comercio.mercancia.and.callFake(async () => crearPagina([crearFila()]));
        comercio.cambiar.and.callFake(async () => delMaster());
        comercio.encargosDeCampana.and.resolveTo({ dia: 7, encargos: [crearEncargo({ personaje: { id: 129, nombre: 'Nerian' } })] });
        comercio.malditos.and.resolveTo([{ idPersonajeEquipo: 5, personaje: { id: 129, nombre: 'Nerian' }, parece: 'Anillo de caída de pluma', es: { id: 9, nombre: 'Anillo de torpeza' } }]);
        comercio.opciones.and.resolveTo({ mezclas: [], razas: [], tamanos: [], mercancias: [] });
        avisos = jasmine.createSpyObj<AppToastService>('AppToastService', ['showError']);
        await TestBed.configureTestingModule({
            imports: [PoblacionVistaComponent],
            providers: [
                { provide: ComercioService, useValue: comercio }, { provide: AppToastService, useValue: avisos },
                { provide: CatalogoTiendaService, useValue: { articulos: async () => [], conjuros: async () => [] } }, { provide: EquipoService, useValue: {} },
                { provide: ManualService, useValue: { getManuales: () => of([]) } }, { provide: UserService, useValue: { normasDeCreacionPendientes: false } },
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(PoblacionVistaComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('idCampana', 7);
        fixture.componentRef.setInput('idPoblacion', 3);
        await estable();
    });

    it('el máster: sus pestañas, con los encargos en marcha y lo maldito que llevan', async () => {
        expect(component.pestanas.map((p) => p.nombre)).toEqual(['Tiendas', 'La población', 'Encargos (1)']);
        expect(raiz().textContent).toContain('Puerto Alto');
        component.elegirPestana('encargos');
        await estable();
        expect(raiz().textContent).toContain('Espada larga +1');
        expect(raiz().textContent).toContain('Anillo de torpeza');
    });

    it('«Verla como un jugador» pide la suya y quita lo del máster', async () => {
        await component.alternarVista();
        await estable();
        expect(comercio.poblacion.calls.mostRecent().args).toEqual([7, 3, 'jugador']);
        expect(component.pestanas.map((p) => p.id)).toEqual(['tiendas']);
        expect(component.esMaster).toBeFalse();
    });

    it('cada cambio va con su revisión; si otro la cambió antes, lo dice y vuelve a leerla', async () => {
        await component.cambiarPrecio({ fila: crearFila({ ids: ['a', 'b'] }), precio: 90 });
        expect(comercio.cambiar).toHaveBeenCalledOnceWith(7, 3, { revision: 5, precios: [{ id: 'a', precio: 90 }, { id: 'b', precio: 90 }] });

        const lecturas = comercio.poblacion.calls.count();
        comercio.cambiar.and.rejectWith(new ProfileApiError('La ha cambiado otra persona.', 'poblacion_desactualizada', 409));
        await component.quitar(crearFila({ ids: ['a', 'b'] }));
        expect(comercio.cambiar.calls.mostRecent().args[2]).toEqual({ revision: 5, quitar: ['a'] });
        expect(avisos.showError).toHaveBeenCalledOnceWith('La ha cambiado otra persona.');
        expect(comercio.poblacion.calls.count()).toBe(lecturas + 1);
    });

    it('al pasar días dice lo que ha cambiado', async () => {
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '7' } as any);
        comercio.pasarDias.and.resolveTo({ dia: 14, poblaciones: [] });
        comercio.poblacion.and.callFake(async () => crearPoblacion({ master: crearDatosDelMaster({ ultimoPaso: { dias: 7, nuevas: 23, retiradas: 24 } }) }));
        await component.pasarDias();
        expect(comercio.pasarDias).toHaveBeenCalledOnceWith(7, 7);
        expect(component.aviso).toEqual({ texto: 'Han pasado 7 días: se han ido 24 piezas y han llegado 23.', hayNuevas: true });
        await estable();
        const boton = Array.from(raiz().querySelectorAll<HTMLButtonElement>('.vista__aviso button'));
        expect(boton.map((b) => b.getAttribute('aria-label') ?? b.textContent!.trim())).toEqual(['Ver lo nuevo', 'Quitar el aviso']);
        boton[1].click();
        await estable();
        expect(raiz().querySelector('.vista__aviso')).toBeNull();
    });

    it('el lápiz cambia el dinero; vacío, todo el que mueve', async () => {
        const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '500' } as any);
        raiz().querySelector<HTMLButtonElement>('[aria-label="Cambiar el dinero"]')!.click();
        await estable();
        expect(comercio.cambiar.calls.mostRecent().args[2]).toEqual({ revision: 5, dinero: 500 });
        pregunta.and.resolveTo({ isConfirmed: true, value: '' } as any);
        await component.cambiarDinero();
        expect(comercio.cambiar.calls.mostRecent().args[2]).toEqual({ revision: 5, dinero: null });
    });

    it('descubre una maldita solo tras confirmarlo', async () => {
        const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        await component.descubrir(component.malditos[0]);
        expect(comercio.descubrirMaldita).not.toHaveBeenCalled();
        pregunta.and.resolveTo({ isConfirmed: true } as any);
        await component.descubrir(component.malditos[0]);
        expect(comercio.descubrirMaldita).toHaveBeenCalledOnceWith(7, 5);
    });

    it('en vivo la vuelve a leer; si no puede, lo dice', async () => {
        comercio.poblacion.and.rejectWith(new Error('Sin conexión.'));
        cambios.next('b');
        await estable();
        expect(raiz().querySelector('[role=alert]')?.textContent).toContain('Sin conexión.');
    });
});
