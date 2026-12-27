import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { of, throwError } from 'rxjs';
import { ManualService } from 'src/app/services/manual.service';
import { ManualesAdmitidosComponent } from './manuales-admitidos.component';

describe('ManualesAdmitidosComponent', () => {
    let fixture: ComponentFixture<ManualesAdmitidosComponent>;
    let manualSvc: jasmine.SpyObj<ManualService>;
    let emitidos: (number[] | null)[];
    const raiz = (): HTMLElement => fixture.nativeElement;
    const opciones = () => Array.from(raiz().querySelectorAll('option')).map((una) => una.textContent?.trim());

    async function abrir(elegidos: number[]): Promise<void> {
        fixture = TestBed.createComponent(ManualesAdmitidosComponent);
        emitidos = [];
        fixture.componentInstance.elegidos = elegidos;
        fixture.componentInstance.elegidosChange.subscribe((ids) => emitidos.push(ids));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        manualSvc = jasmine.createSpyObj<ManualService>('ManualService', ['getManuales']);
        manualSvc.getManuales.and.returnValue(of([{ Id: 54, Nombre: 'Manual del jugador' }, { Id: 39, Nombre: 'Libris Mortis' }] as any));
        await TestBed.configureTestingModule({
            declarations: [ManualesAdmitidosComponent],
            imports: [MatIconModule],
            providers: [{ provide: ManualService, useValue: manualSvc }],
        }).compileComponents();
    });

    it('sin ninguno vale cualquiera; se añaden de la lista', async () => {
        await abrir([]);
        expect(opciones()).toEqual(['Cualquiera', 'Libris Mortis', 'Manual del jugador']);
        const lista = raiz().querySelector('select')!;
        lista.value = '54';
        lista.dispatchEvent(new Event('change'));
        expect(emitidos).toEqual([[54]]);
    });

    it('los elegidos salen con su nombre y al quitar el último vuelve a valer cualquiera', async () => {
        await abrir([54]);
        expect(opciones()).toEqual(['Añadir…', 'Libris Mortis']);
        raiz().querySelector<HTMLButtonElement>('[aria-label="Quitar Manual del jugador"]')!.click();
        expect(emitidos).toEqual([null]);
    });

    it('si no se pueden leer, lo dice y deja reintentar', async () => {
        manualSvc.getManuales.and.returnValue(throwError(() => new Error('sin red')));
        await abrir([54]);
        expect(raiz().querySelector('[role=alert]')).not.toBeNull();
    });
});
