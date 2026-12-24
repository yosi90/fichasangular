import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { FilaRcFormulario } from 'src/app/services/utils/resistencia-conjuros-formulario';
import { RcFormulasEditorComponent } from './rc-formulas-editor.component';

describe('RcFormulasEditorComponent', () => {
    let fixture: ComponentFixture<RcFormulasEditorComponent>;
    let editor: RcFormulasEditorComponent;
    let ultimas: FilaRcFormulario[];

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [RcFormulasEditorComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(RcFormulasEditorComponent);
        editor = fixture.componentInstance;
        editor.filasChange.subscribe((filas) => { ultimas = filas; fixture.componentRef.setInput('filas', filas); });
        fixture.detectChanges();
    });

    it('una fila nueva pide su cifra; lo que la hace crecer enseña cuánto, por cada cuántos y desde dónde', () => {
        const texto = () => fixture.nativeElement.textContent as string;
        editor.anadir(2);
        fixture.detectChanges();
        expect(texto()).toContain('Resistencia a poderes');
        expect(texto()).toContain('Escribe la cifra.');
        expect(texto()).not.toContain('Por cada');
        const cifra = fixture.nativeElement.querySelector('input[type="number"]') as HTMLInputElement;
        cifra.value = '11';
        cifra.dispatchEvent(new Event('input'));
        editor.cambiar(ultimas[0], { por: 'nivel_de_clase' });
        editor.cambiarNumero(ultimas[0], 'dgHasta', '6');
        fixture.detectChanges();
        expect(['Por cada', 'Por encima de', 'Hasta (DG)'].every((campo) => texto().includes(campo))).toBeTrue();
        expect(texto()).not.toContain('Escribe la cifra.');
        expect([ultimas[0].tipo, ultimas[0].base, ultimas[0].por, ultimas[0].dgHasta]).toEqual(['poderes', 11, 'nivel_de_clase', 6]);
        editor.quitar(ultimas[0]);
        expect(ultimas).toEqual([]);
    });
});
