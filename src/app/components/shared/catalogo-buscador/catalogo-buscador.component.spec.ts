import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { CatalogoBuscadorComponent } from './catalogo-buscador.component';

describe('CatalogoBuscadorComponent', () => {
    let fixture: ComponentFixture<CatalogoBuscadorComponent>;
    let campo: HTMLInputElement;
    let elegidas: number[];
    const opciones = () => Array.from(document.querySelectorAll<HTMLElement>('mat-option'));

    async function estable(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    async function escribir(texto: string): Promise<void> {
        campo.focus();
        campo.dispatchEvent(new Event('focusin', { bubbles: true }));
        campo.value = texto;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        await estable();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [CatalogoBuscadorComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(CatalogoBuscadorComponent);
        fixture.componentRef.setInput('opciones', [{ id: 1, nombre: 'Aard' }, { id: 2, nombre: 'Curar heridas graves' }, { id: 3, nombre: 'Curar heridas leves' }]);
        elegidas = [];
        fixture.componentInstance.elegir.subscribe((id) => elegidas.push(id));
        await estable();
        campo = fixture.nativeElement.querySelector('input');
    });

    it('al pulsar una opción, la lista sigue igual aunque el campo pierda el foco, y se elige la pulsada', async () => {
        await escribir('leves');
        expect(opciones().map((o) => o.textContent!.trim())).toEqual(['Curar heridas leves']);
        campo.dispatchEvent(new Event('blur'));
        await estable();
        expect(opciones().map((o) => o.textContent!.trim())).toEqual(['Curar heridas leves']);
        opciones()[0].click();
        await estable();
        expect(elegidas).toEqual([3]);
        expect(campo.value).toBe('Curar heridas leves');
    });

    it('si las opciones llegan mientras se escribe, no borran lo escrito', async () => {
        const opcionesDespues = fixture.componentInstance.opciones;
        fixture.componentRef.setInput('opciones', []);
        await escribir('leves');
        fixture.componentRef.setInput('opciones', opcionesDespues);
        await estable();
        expect(campo.value).toBe('leves');
    });

    it('al irse sin elegir, vuelve a lo que había; si solo no coincide nada, no borra lo escrito', async () => {
        fixture.componentRef.setInput('valor', 1);
        await escribir('leves');
        document.body.click();
        campo.blur();
        await estable();
        expect(campo.value).toBe('Aard');

        await escribir('xyz');
        expect(campo.value).toBe('xyz');
        expect(fixture.nativeElement.textContent).toContain('Nada coincide con «xyz».');
    });
});
