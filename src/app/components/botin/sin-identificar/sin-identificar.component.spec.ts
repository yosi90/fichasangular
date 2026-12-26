import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { SinIdentificarComponent } from './sin-identificar.component';

describe('SinIdentificarComponent', () => {
    const pocion = { id: 9, parece: 'poción', cantidad: 2, tesoro: 'El puente de piedra', conSorbo: true };
    const conjuros = [{ idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0, descubreLaMaldicion: null }];
    let fixture: ComponentFixture<SinIdentificarComponent>;
    let navegacion: jasmine.SpyObj<NavegacionRolService>;
    let alCerrar: jasmine.Spy;
    const texto = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    const boton = (nombre: string) => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) => b.textContent!.trim() === nombre);

    function abrir(entradas: object = {}): void {
        fixture = TestBed.createComponent(SinIdentificarComponent);
        Object.entries({ objeto: pocion, conjuros, alCerrar, ...entradas }).forEach(([clave, valor]) => fixture.componentRef.setInput(clave, valor));
        fixture.detectChanges();
    }

    beforeEach(async () => {
        alCerrar = jasmine.createSpy('alCerrar');
        navegacion = jasmine.createSpyObj<NavegacionRolService>('NavegacionRolService', ['abrir']);
        await TestBed.configureTestingModule({ imports: [SinIdentificarComponent], providers: [{ provide: NavegacionRolService, useValue: navegacion }] }).compileComponents();
    });

    it('dice dónde salió y cómo se identifica, con cada conjuro en su ficha', () => {
        abrir();
        expect(texto()).toContain('Poción ×2');
        expect(texto()).toMatch(/Salió en ?El puente de piedra/);
        expect(texto()).toContain('Probando un sorbo');
        expect(texto()).toContain('1 hora y 100 po en materiales');
        boton('Identificar')!.click();
        expect(navegacion.abrir).toHaveBeenCalledOnceWith({ clase: 'referencia-manual', referencia: { tipo: 'conjuro', id: 71, nombre: 'Identificar', manualId: 0 } });
    });

    it('lo devuelve quien puede; los demás solo lo miran', () => {
        const alDevolver = jasmine.createSpy('alDevolver');
        abrir({ alDevolver });
        boton('Devolver al botín')!.click();
        expect(alDevolver).toHaveBeenCalledOnceWith(pocion);

        abrir({ objeto: { ...pocion, tesoro: null, conSorbo: false }, conjuros: [] });
        expect(boton('Devolver al botín')).toBeUndefined();
        expect(texto()).not.toContain('Salió en');
        expect(texto()).not.toContain('Cómo se identifica');
    });
});
