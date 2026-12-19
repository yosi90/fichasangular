import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { getPrerequisiteDefinition } from './prerrequisito-editor.registry';
import { PrerrequisitoTextEditorComponent } from './prerrequisito-text-editor.component';

describe('PrerrequisitoTextEditorComponent (el texto de una fila, con sugerencias)', () => {
    function crear(tipo: 'exclusiva' | 'narrativo', texto: string, suggestions: string[] = []) {
        TestBed.configureTestingModule({ imports: [PrerrequisitoTextEditorComponent, NoopAnimationsModule] });
        const fixture = TestBed.createComponent(PrerrequisitoTextEditorComponent);
        const definicion = getPrerequisiteDefinition(tipo);
        fixture.componentInstance.definition = definicion;
        fixture.componentInstance.row = { ...definicion.createDefaultRow(), texto };
        fixture.componentInstance.suggestions = suggestions;
        fixture.detectChanges();
        return fixture;
    }

    it('el grupo de dotes excluyentes: sugiere los que contienen lo escrito, dice si es nuevo y no lleva combinación', () => {
        const fixture = crear('exclusiva', 'herencia', ['Herencia planaria', 'Linaje dracónico']);
        const editor = fixture.componentInstance;
        expect(editor.sugerenciasFiltradas).toEqual(['Herencia planaria']);
        expect(editor.esNuevo).toBeTrue();
        expect(editor.maxLength).toBe(100);
        expect(fixture.nativeElement.textContent).not.toContain('Combinación');
        expect(fixture.nativeElement.textContent).toContain('Nuevo: se crea al guardar.');

        editor.row = { ...editor.row, texto: ' herencia  PLANARIA ' };
        expect(editor.esNuevo).toBeFalse();
        expect(editor.sugerenciasFiltradas).toEqual([]);
    });

    it('el requisito narrativo, como siempre: sin sugerencias, con combinación y 300 caracteres', () => {
        const fixture = crear('narrativo', 'Residir en Unión');
        expect(fixture.componentInstance.maxLength).toBe(300);
        expect(fixture.nativeElement.textContent).toContain('Combinación');
        expect(fixture.nativeElement.textContent).not.toContain('Nuevo');
    });
});
