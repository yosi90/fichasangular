import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { AppToastService } from 'src/app/services/app-toast.service';
import { ComercioService } from 'src/app/services/comercio.service';
import { ManualService } from 'src/app/services/manual.service';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { UserService } from 'src/app/services/user.service';
import { crearPoblacion, crearPoblaciones } from 'src/testing/comercio';
import { PoblacionesCampanaComponent } from './poblaciones-campana.component';

describe('PoblacionesCampanaComponent', () => {
    let comercio: jasmine.SpyObj<ComercioService>;
    let navegacion: jasmine.SpyObj<NavegacionRolService>;
    let avisos: jasmine.SpyObj<AppToastService>;
    let cambios: Subject<string | null>;
    let fixture: ComponentFixture<PoblacionesCampanaComponent>;
    const raiz = () => fixture.nativeElement as HTMLElement;

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function crear(): Promise<void> {
        fixture = TestBed.createComponent(PoblacionesCampanaComponent);
        fixture.componentRef.setInput('idCampana', 7);
        fixture.componentRef.setInput('campana', 'La mina inundada');
        await estable();
    }

    beforeEach(async () => {
        cambios = new Subject();
        comercio = jasmine.createSpyObj<ComercioService>('ComercioService', ['poblaciones', 'crear', 'cambiar', 'borrar', 'cambios$']);
        comercio.poblaciones.and.callFake(async () => crearPoblaciones());
        comercio.cambios$.and.returnValue(cambios);
        navegacion = jasmine.createSpyObj<NavegacionRolService>('NavegacionRolService', ['abrir']);
        avisos = jasmine.createSpyObj<AppToastService>('AppToastService', ['showError']);
        await TestBed.configureTestingModule({
            imports: [PoblacionesCampanaComponent],
            providers: [
                { provide: ComercioService, useValue: comercio }, { provide: NavegacionRolService, useValue: navegacion }, { provide: AppToastService, useValue: avisos },
                { provide: UserService, useValue: { normasDeCreacionPendientes: false } }, { provide: ManualService, useValue: {} },
            ],
        }).compileComponents();
    });

    it('enseña las de la campaña y abre cada una en su pestaña', async () => {
        await crear();
        expect(raiz().textContent).toContain('Puerto Alto');
        expect(raiz().textContent).toContain('Ciudad grande · Puerto · 13.795 habitantes');
        Array.from(raiz().querySelectorAll('button')).find((b) => b.textContent!.trim() === 'Puerto Alto')!.click();
        expect(navegacion.abrir).toHaveBeenCalledOnceWith({ clase: 'poblacion', idCampana: 7, idPoblacion: 3, nombre: 'Puerto Alto', campana: 'La mina inundada' });
    });

    it('una al azar, de un clic: la crea y la abre', async () => {
        comercio.crear.and.resolveTo(crearPoblacion({ id: 5, nombre: null }));
        await crear();
        await fixture.componentInstance.crearAlAzar();
        expect(comercio.crear).toHaveBeenCalledOnceWith(7, {});
        expect(navegacion.abrir.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ idPoblacion: 5, nombre: 'Población sin nombre' }));
    });

    it('la borra tras confirmarlo; si no se puede, lo dice', async () => {
        await crear();
        const [poblacion] = fixture.componentInstance.datos!.poblaciones;
        const pregunta = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);
        await fixture.componentInstance.borrar(poblacion);
        expect(comercio.borrar).not.toHaveBeenCalled();
        pregunta.and.resolveTo({ isConfirmed: true } as any);
        comercio.borrar.and.rejectWith(new Error('No se puede.'));
        await fixture.componentInstance.borrar(poblacion);
        expect(comercio.borrar).toHaveBeenCalledOnceWith(7, 3);
        expect(avisos.showError).toHaveBeenCalledOnceWith('No se puede.');
    });

    it('vacía, con error y en vivo', async () => {
        comercio.poblaciones.and.resolveTo(crearPoblaciones({ poblaciones: [] }));
        await crear();
        expect(raiz().querySelector('.comercio-vacio')).not.toBeNull();

        comercio.poblaciones.and.rejectWith(new Error('Sin conexión.'));
        cambios.next('b');
        await estable();
        expect(raiz().querySelector('[role=alert]')?.textContent).toContain('Sin conexión.');
    });
});
