import { Component, EventEmitter, Input, Output, forwardRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { By } from '@angular/platform-browser';
import { EDITOR_DE_CATALOGO, EditorDeCatalogo } from '../insercion-marco/editor-de-catalogo';
import { FormularioDeCatalogoComponent } from './formulario-de-catalogo.component';

// Los formularios de verdad tienen sus pruebas: aquí, dobles con su selector, sus entradas y sus salidas.
@Component({
    selector: 'app-nueva-raza',
    standalone: true,
    template: '',
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => RazaDobleComponent) }],
})
class RazaDobleComponent implements EditorDeCatalogo {
    @Input() modo = 'crear';
    @Input() idRaza: number | null = null;
    @Input() editorTabKey = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() razaActualizada = new EventEmitter<{ Id: number; Nombre: string; }>();
    hayCambios = false;
    readonly edicion = { empezar: jasmine.createSpy('empezar') };
    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return Promise.resolve(!this.hayCambios);
    }
}

@Component({
    selector: 'app-nuevo-equipo',
    standalone: true,
    template: '',
    providers: [{ provide: EDITOR_DE_CATALOGO, useExisting: forwardRef(() => EquipoDobleComponent) }],
})
class EquipoDobleComponent implements EditorDeCatalogo {
    @Input() tipo = 'arma';
    @Input() modo = 'crear';
    @Input() idEntrada: number | null = null;
    @Input() editorTabKey = '';
    @Output() cerrar = new EventEmitter<void>();
    @Output() equipoActualizado = new EventEmitter<{ Id: number; Nombre: string; }>();
    confirmarSalidaSiHayCambios(): Promise<boolean> {
        return Promise.resolve(true);
    }
}

describe('FormularioDeCatalogoComponent', () => {
    async function montar(entradas: Partial<FormularioDeCatalogoComponent>, comportamiento = DeferBlockBehavior.Playthrough) {
        TestBed.configureTestingModule({ imports: [FormularioDeCatalogoComponent], deferBlockBehavior: comportamiento });
        TestBed.overrideComponent(FormularioDeCatalogoComponent, {
            set: { imports: [NgTemplateOutlet, MatIconModule, RazaDobleComponent, EquipoDobleComponent] },
        });
        const fixture = TestBed.createComponent(FormularioDeCatalogoComponent);
        Object.assign(fixture.componentInstance, entradas);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture;
    }

    it('pinta el formulario de su catálogo con lo que recibe y devuelve lo que guarda y el cierre', async () => {
        const fixture = await montar({ tipo: 'raza', modo: 'editar', idEntrada: 7, editorTabKey: 'edicion:raza:7' });
        const raza = fixture.debugElement.query(By.directive(RazaDobleComponent)).componentInstance as RazaDobleComponent;
        const guardados: unknown[] = [];
        let cerrado = 0;
        fixture.componentInstance.guardado.subscribe((entrada) => guardados.push(entrada));
        fixture.componentInstance.cerrar.subscribe(() => cerrado++);

        expect(raza.modo).toBe('editar');
        expect(raza.idRaza).toBe(7);
        expect(raza.editorTabKey).toBe('edicion:raza:7');
        raza.razaActualizada.emit({ Id: 7, Nombre: 'Elfo' });
        raza.cerrar.emit();
        expect(guardados).toEqual([{ Id: 7, Nombre: 'Elfo' }]);
        expect(cerrado).toBe(1);
    });

    it('el equipo y los objetos reciben su tipo (la armadura, en el formulario del equipo)', async () => {
        const fixture = await montar({ tipo: 'armadura', modo: 'editar', idEntrada: 4 });
        const equipo = fixture.debugElement.query(By.directive(EquipoDobleComponent)).componentInstance as EquipoDobleComponent;

        expect(equipo.tipo).toBe('armadura');
        expect(equipo.idEntrada).toBe(4);
        expect(fixture.debugElement.query(By.directive(RazaDobleComponent))).toBeNull();
    });

    it('al cerrar la pestaña pregunta al formulario de dentro', async () => {
        const fixture = await montar({ tipo: 'raza' });
        const raza = fixture.debugElement.query(By.directive(RazaDobleComponent)).componentInstance as RazaDobleComponent;

        raza.hayCambios = true;
        expect(await fixture.componentInstance.confirmarSalidaSiHayCambios()).toBeFalse();
        raza.hayCambios = false;
        expect(await fixture.componentInstance.confirmarSalidaSiHayCambios()).toBeTrue();
    });

    it('al tocar algo, el formulario de dentro toma nota de cómo estaba', async () => {
        const fixture = await montar({ tipo: 'raza' });
        const raza = fixture.debugElement.query(By.directive(RazaDobleComponent));
        const { empezar } = (raza.componentInstance as RazaDobleComponent).edicion;

        expect(empezar).not.toHaveBeenCalled();
        for (const evento of ['pointerdown', 'focusin', 'keydown'])
            raza.nativeElement.dispatchEvent(new Event(evento, { bubbles: true }));
        expect(empezar).toHaveBeenCalledTimes(3);
    });

    it('mientras llega su código, «Cargando el formulario…» y nada que perder al cerrar', async () => {
        const fixture = await montar({ tipo: 'raza' }, DeferBlockBehavior.Manual);
        const [bloque] = await fixture.getDeferBlocks();

        await bloque.render(DeferBlockState.Loading);
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cargando el formulario…');
        expect(await fixture.componentInstance.confirmarSalidaSiHayCambios()).toBeTrue();

        await bloque.render(DeferBlockState.Complete);
        expect(fixture.debugElement.query(By.directive(RazaDobleComponent))).not.toBeNull();
    });

    it('la pestaña los encuentra por EDITOR_DE_CATALOGO, con su clave', async () => {
        const fixture = await montar({ tipo: 'arma', modo: 'editar', idEntrada: 3, editorTabKey: 'edicion:arma:3' });
        const editor = fixture.debugElement.injector.get(EDITOR_DE_CATALOGO);

        expect(editor).toBe(fixture.componentInstance);
        expect(editor.editorTabKey).toBe('edicion:arma:3');
    });
});
