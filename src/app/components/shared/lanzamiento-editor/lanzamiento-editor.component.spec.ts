import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { filaLanzamientoNueva } from 'src/app/services/utils/lanzamiento-formulario';
import { LanzamientoEditorComponent } from './lanzamiento-editor.component';

describe('LanzamientoEditorComponent', () => {
    let fixture: ComponentFixture<LanzamientoEditorComponent>;
    let editor: LanzamientoEditorComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [LanzamientoEditorComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(LanzamientoEditorComponent);
        editor = fixture.componentInstance;
        editor.catalogos = {
            clases: [
                { Id: 4, Nombre: 'Clérigo', Conjuros: { Dominio: true, Conocidos_nivel_a_nivel: false } },
                { Id: 8, Nombre: 'Hechicero', Conjuros: { Dominio: false, Conocidos_nivel_a_nivel: true } },
            ] as any,
            opcionesClases: [{ id: 4, nombre: 'Clérigo' }, { id: 8, nombre: 'Hechicero' }],
            dominios: [{ id: 2, nombre: 'Aire' }, { id: 3, nombre: 'Bien' }],
            componentes: [{ id: 2, nombre: 'Somático' }], descriptores: [{ id: 16, nombre: 'Fuego' }],
            conjuros: [{ Id: 74, Nivel_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 1, Espontaneo: false }], Nivel_dominio: [] }] as any,
            opcionesConjuros: [{ id: 74, nombre: 'Bendecir' }],
        };
    });

    const etiquetas = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('mat-label, mat-chip-option')).map((e) => e.textContent?.trim());

    it('los dominios a elegir: elige al menos uno y nunca más que los que hay', () => {
        editor.fila = filaLanzamientoNueva('f', 4);
        const cambios = jasmine.createSpy();
        editor.cambio.subscribe(cambios);
        editor.anadirDominio(2);
        editor.anadirDominio(3);
        editor.anadirDominio(3);
        editor.fila.dominios.forEach((dominio) => editor.alternarAElegir(dominio));
        expect([editor.elegibles, editor.fila.cuantosElige]).toEqual([2, 1]);
        editor.fila.cuantosElige = 2;
        editor.quitar('dominios', editor.fila.dominios[0]);
        expect(editor.fila.cuantosElige).toBe(1);
        editor.alternarAElegir(editor.fila.dominios[0]);
        expect(editor.fila.cuantosElige).toBe(0);
        expect(cambios).toHaveBeenCalledTimes(7);
    });

    it('un preparado lleva sus veces y si es de dominio; un conocido, solo su nivel', () => {
        editor.fila = filaLanzamientoNueva('f', 4);
        editor.anadirConjuro(74);
        expect(editor.fila.conjuros[0]).toEqual(jasmine.objectContaining({ id: 74, nivel: 1, veces: 1, deDominio: false }));
        fixture.detectChanges();
        expect(etiquetas()).toContain('Veces');
        expect(etiquetas()).toContain('De dominio');

        fixture = TestBed.createComponent(LanzamientoEditorComponent);
        fixture.componentInstance.catalogos = editor.catalogos;
        editor = fixture.componentInstance;
        editor.fila = filaLanzamientoNueva('f', 8);
        editor.anadirConjuro(74);
        fixture.detectChanges();
        expect(etiquetas()).not.toContain('Veces');
        expect(etiquetas()).not.toContain('De dominio');
    });
});
