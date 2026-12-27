import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { PrerequisiteCatalogContext, PrerequisiteRowModel, PrerequisiteType } from './prerrequisito-editor.models';
import { PrerrequisitoEditorHostComponent } from './prerrequisito-editor-host.component';
import { getPrerequisiteDefinition } from './prerrequisito-editor.registry';

describe('PrerrequisitoFieldsEditorComponent (en el editor común)', () => {
    let fixture: ComponentFixture<PrerrequisitoEditorHostComponent>;
    let filas: PrerequisiteRowModel[];

    async function abrir(tipo: PrerequisiteType, contexto: Partial<PrerequisiteCatalogContext> = {}): Promise<HTMLElement> {
        await TestBed.configureTestingModule({ imports: [PrerrequisitoEditorHostComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(PrerrequisitoEditorHostComponent);
        filas = [getPrerequisiteDefinition(tipo).createDefaultRow()];
        fixture.componentRef.setInput('catalogContext', {
            getCatalog: () => [], getCatalogName: () => '', getDoteExtraOptions: () => [], dotePermiteExtra: () => false,
            getGlobalExtraOptions: () => [], habilidadPermiteExtra: () => false, especialPermiteExtra: () => false, ...contexto,
        });
        fixture.componentRef.setInput('selectedTypes', [tipo]);
        fixture.componentRef.setInput('rows', filas);
        fixture.componentInstance.rowsChange.subscribe((nuevas) => filas = nuevas);
        fixture.detectChanges();
        return fixture.nativeElement;
    }

    const etiquetas = (el: HTMLElement) => Array.from(el.querySelectorAll('mat-label')).map((label) => label.textContent?.trim());

    it('un tipo solo con campos los pinta todos, con la combinación, y cada cambio queda en la fila', async () => {
        const el = await abrir('conjuros');
        expect(etiquetas(el)).toEqual(['Cuántos conjuros', 'Arcanos o divinos', 'De nivel, como mínimo', 'De ellos, cuántos',
            'De nivel, como mínimo', 'Escuelas', 'Descriptores', 'Dominios', 'Combinación (opcional)']);
        const [cuantos] = Array.from(el.querySelectorAll<HTMLInputElement>('input[type=number]'));
        cuantos.value = '5';
        cuantos.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        el.querySelector<HTMLElement>('mat-chip-option button')!.click();
        expect(filas[0].campos).toEqual(jasmine.objectContaining({ Cantidad: 5, Escuelas_distintas: true, Mismo_descriptor: false }));
    });

    it('la condición del compañero animal sustituye a «no necesita valores»', async () => {
        const el = await abrir('poder_seleccionar_companero');
        expect(etiquetas(el)).toEqual(['Combinación (opcional)', 'Cómo ha de ser']);
        expect(el.querySelector('.prereq-hint')).toBeNull();
    });

    it('la variante sale en una clase que las tiene; en las demás y en las dotes, no', async () => {
        const variantes = () => [{ id: 15366, nombre: 'Vínculo animal (señor de los primates)' }];
        expect(etiquetas(await abrir('habilidad', { admiteCamposDeClase: () => true, getCatalogByKey: variantes }))).toContain('Solo con la variante');
        TestBed.resetTestingModule();
        expect(etiquetas(await abrir('habilidad', { admiteCamposDeClase: () => true, getCatalogByKey: () => [] }))).not.toContain('Solo con la variante');
        TestBed.resetTestingModule();
        expect(etiquetas(await abrir('habilidad', { getCatalogByKey: variantes }))).not.toContain('Solo con la variante');
    });
});
