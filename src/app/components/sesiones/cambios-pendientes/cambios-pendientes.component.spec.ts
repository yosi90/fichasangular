import { ComponentFixture, TestBed } from '@angular/core/testing';
import { leerCambiosPendientes, SesionesService } from 'src/app/services/sesiones.service';
import { SolicitudDeSesion, SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import Swal from 'sweetalert2';
import { CambiosPendientesComponent } from './cambios-pendientes.component';

const LOBO = { id: 9, nombre: 'Licántropo (lobo) [Infectado]' };
const deLaApi = (mas: Record<string, unknown> = {}) => ({
    idCambio: 1, id: 'e1:ana:licantropia', que: 'adquiere_plantilla', plantilla: LOBO, estado: 'listo', texto: 'Ana ya es licántropo.', causa: 'Hombre-lobo',
    seEvita: [{ con: ['belladona'], texto: 'Belladona fresca.', quedanSegundos: 10 }], ...mas,
});

describe('CambiosPendientesComponent', () => {
    let fixture: ComponentFixture<CambiosPendientesComponent>;
    let sesiones: jasmine.SpyObj<SesionesService>;
    let puerta: SubidaNivelPuertaService;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const boton = (texto: string): HTMLButtonElement | undefined =>
        Array.from(elemento().querySelectorAll('button')).find((b) => `${b.textContent}`.includes(texto));
    const pintar = async (): Promise<void> => {
        await fixture.whenStable();
        fixture.detectChanges();
    };

    async function crear(cambios: unknown[], entradas: Record<string, unknown> = { version: 'aa' }): Promise<void> {
        sesiones = jasmine.createSpyObj<SesionesService>('SesionesService', ['cambiosPendientes', 'descartarCambioPendiente', 'perderPlantilla']);
        sesiones.cambiosPendientes.and.resolveTo(leerCambiosPendientes({ cambios }));
        sesiones.descartarCambioPendiente.and.resolveTo([]);
        sesiones.perderPlantilla.and.resolveTo([]);
        puerta = new SubidaNivelPuertaService();
        await TestBed.configureTestingModule({
            imports: [CambiosPendientesComponent],
            providers: [{ provide: SesionesService, useValue: sesiones }, { provide: SubidaNivelPuertaService, useValue: puerta }],
        }).compileComponents();
        fixture = TestBed.createComponent(CambiosPendientesComponent);
        for (const [clave, valor] of Object.entries({ idPersonaje: 5, ...entradas }))
            fixture.componentRef.setInput(clave, valor);
        fixture.detectChanges();
        await pintar();
    }

    it('lo que incuba dice cómo se evita y no se acepta todavía', async () => {
        await crear([deLaApi({ estado: 'incuba' })]);
        expect(elemento().textContent).toContain('Aún no lo sabe');
        expect(elemento().textContent).toContain('Belladona fresca.');
        expect(boton('Poner la plantilla')).toBeUndefined();
        expect(boton('Descartar')).toBeTruthy();
    });

    it('«Poner la plantilla» abre «Adquirir una plantilla» con ella; sin sesión abierta, no se puede', async () => {
        await crear([deLaApi()]);
        const pedidas: SolicitudDeSesion[] = [];
        puerta.solicitudes$.subscribe((s) => pedidas.push(s));
        boton('Poner la plantilla')!.click();
        expect(pedidas).toEqual([{ idPersonaje: 5, modo: 'plantilla', destino: { plantilla: 9 } }]);
        fixture.componentRef.setInput('version', null);
        fixture.detectChanges();
        expect(boton('Poner la plantilla')!.getAttribute('aria-disabled')).toBe('true');
        boton('Poner la plantilla')!.click();
        expect(pedidas.length).toBe(1);
    });

    it('«Quitar la plantilla» la quita con su causa y avisa a la ficha; descartar lo quita de la lista', async () => {
        await crear([deLaApi({ idCambio: 2, que: 'pierde_plantilla', causa: 'Quitar maldición', seEvita: [] })]);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: 'Quitar maldición' } as any);
        const hechas: number[] = [];
        puerta.subidasHechas$.subscribe((id) => hechas.push(id));
        boton('Quitar la plantilla')!.click();
        await pintar();
        expect((fuego.calls.mostRecent().args[0] as any).inputValue).toBe('Quitar maldición');
        expect(sesiones.perderPlantilla).toHaveBeenCalledOnceWith(5, { idPlantilla: 9, version: 'aa', concepto: 'Quitar maldición' });
        expect(hechas).toEqual([5]);
        await pintar();
        boton('Descartar')!.click();
        await pintar();
        expect(sesiones.descartarCambioPendiente).toHaveBeenCalledOnceWith(5, 2);
        expect(elemento().querySelector('.cambios')).toBeNull();
    });

    it('si subió de nivel con ella puesta, dice lo que no cuadra', async () => {
        await crear([deLaApi({ que: 'pierde_plantilla', seEvita: [] })]);
        sesiones.perderPlantilla.and.resolveTo(['Le falta 1 dote.']);
        const fuego = spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '' } as any);
        boton('Quitar la plantilla')!.click();
        await pintar();
        await pintar();
        expect((fuego.calls.mostRecent().args[0] as any).text).toContain('Le falta 1 dote.');
    });

    it('«Curar la licantropía», sin cambio que lo pida: solo con una adquirida jugando; un fallo lo dice', async () => {
        await crear([]);
        expect(boton('Curar la licantropía')).toBeUndefined();
        fixture.componentRef.setInput('plantillas', [LOBO]);
        fixture.detectChanges();
        spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true, value: '' } as any);
        sesiones.perderPlantilla.and.rejectWith(new Error('La ficha ha cambiado.'));
        boton('Curar la licantropía')!.click();
        await pintar();
        await pintar();
        expect(sesiones.perderPlantilla).toHaveBeenCalledOnceWith(5, { idPlantilla: 9, version: 'aa' });
        expect(elemento().querySelector('[role=alert]')?.textContent).toContain('La ficha ha cambiado.');
    });

    it('un cambio que esta web no conoce no se pinta', async () => {
        await crear([deLaApi({ que: 'sube_una_caracteristica' })]);
        expect(elemento().querySelector('.cambios')).toBeNull();
    });
});
