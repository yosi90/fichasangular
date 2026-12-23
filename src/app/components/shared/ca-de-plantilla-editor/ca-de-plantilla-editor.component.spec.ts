import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { FilaCaPlantilla } from 'src/app/services/utils/ca-de-plantillas';
import { CaDePlantillaEditorComponent } from './ca-de-plantilla-editor.component';

describe('CaDePlantillaEditorComponent', () => {
    let fixture: ComponentFixture<CaDePlantillaEditorComponent>;
    let editor: CaDePlantillaEditorComponent;
    let ultimas: FilaCaPlantilla[];

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [CaDePlantillaEditorComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(CaDePlantillaEditorComponent);
        editor = fixture.componentInstance;
        editor.filasChange.subscribe((filas) => { ultimas = filas; fixture.componentRef.setInput('filas', filas); });
        fixture.detectChanges();
    });

    it('la armadura natural dice cómo se aplica; el desvío, con qué característica y su mínimo', () => {
        editor.anadir(1);
        fixture.detectChanges();
        const texto = () => fixture.nativeElement.textContent as string;
        expect(texto()).toContain('Cómo');
        expect(editor.modos.varios.length).toBe(1);
        expect(texto()).not.toContain('Más el modificador de');
        editor.quitar(ultimas[0]);
        expect(ultimas).toEqual([]);
        editor.anadir(2);
        fixture.detectChanges();
        expect(texto()).toContain('Más el modificador de');
        expect(texto()).toContain('Escribe la cifra.');
        editor.cambiar(ultimas[0], { idCaracteristica: 6 });
        editor.cambiarNumero(ultimas[0], 'minimo', '1');
        expect([ultimas[0].objetivo, ultimas[0].valor, ultimas[0].idCaracteristica, ultimas[0].minimo]).toEqual(['desvio', null, 6, 1]);
        expect(editor.problemaDe(ultimas[0])).toBeNull();
    });
});
