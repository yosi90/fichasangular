import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import {
    CompetenciasEditorComponent,
    CompetenciasElegidas,
    MAXIMO_GRUPOS_A_LA_VISTA,
    OpcionesDeCompetencias,
    competenciasElegidasDe,
    competenciasVacias,
} from './competencias-editor.component';

const OPCIONES: OpcionesDeCompetencias = {
    armas: [{ id: 1, nombre: 'Daga' }, { id: 2, nombre: 'Honda' }, { id: 3, nombre: 'Estoque' }],
    armaduras: [{ id: 10, nombre: 'Escudo ligero de madera' }],
    gruposArma: [{ id: 1, nombre: 'Todas las armas sencillas' }, { id: 2, nombre: 'Todas las armas marciales' }],
    gruposArmadura: [{ id: 1, nombre: 'Todas las armaduras ligeras' }],
};

@Component({
    standalone: true,
    imports: [CompetenciasEditorComponent],
    template: `
        <app-competencias-editor [elegidas]="elegidas" [opciones]="opciones" [deshabilitado]="deshabilitado"
            (elegidasChange)="elegidas = $event">
            <p competenciasFamiliaridad class="familiaridad-de-prueba">Familiaridad con armas</p>
        </app-competencias-editor>`,
})
class AnfitrionComponent {
    elegidas: CompetenciasElegidas = { ...competenciasVacias(), armas: [2, 1], gruposArma: [2] };
    opciones: OpcionesDeCompetencias = OPCIONES;
    deshabilitado = false;
}

describe('CompetenciasEditorComponent (A1 del lienzo «Rol: competencias comunes»)', () => {
    let fixture: ComponentFixture<AnfitrionComponent>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const grupos = () => Array.from(elemento().querySelectorAll<HTMLButtonElement>('.competencias__grupo'));
    const piezas = () => Array.from(elemento().querySelectorAll('.competencias__pieza')).map((li) => li.textContent?.replace(/close/g, '').trim());

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [AnfitrionComponent, NoopAnimationsModule] }).compileComponents();
        fixture = TestBed.createComponent(AnfitrionComponent);
        fixture.detectChanges();
    });

    it('una tarjeta con «Armas» y «Armaduras y escudos»; la familiaridad, bajo «Armas»', () => {
        expect(Array.from(elemento().querySelectorAll('.competencias__titulo')).map((h) => h.textContent?.trim()))
            .toEqual(['Armas', 'Armaduras y escudos']);
        const primera = elemento().querySelectorAll('.competencias__mitad')[0];
        expect(primera.querySelector('.familiaridad-de-prueba')).not.toBeNull();
    });

    it('los grupos son botones con `aria-pressed` y se pulsan; las piezas, por nombre, con su ✕', () => {
        expect(grupos().map((b) => [b.textContent?.replace('check', '').trim(), b.getAttribute('aria-pressed')])).toEqual([
            ['Todas las armas sencillas', 'false'], ['Todas las armas marciales', 'true'], ['Todas las armaduras ligeras', 'false'],
        ]);
        expect(piezas()).toEqual(['Daga', 'Honda']);

        grupos()[0].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.elegidas.gruposArma).toEqual([2, 1]);
        grupos()[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.elegidas.gruposArma).toEqual([1]);

        elemento().querySelector<HTMLButtonElement>('button[aria-label="Quitar Daga"]')!.click();
        fixture.detectChanges();
        expect(fixture.componentInstance.elegidas.armas).toEqual([2]);
    });

    it('añadir con el buscador no repite; deshabilitado, no cambia nada', () => {
        const editor = fixture.debugElement.children[0].componentInstance as CompetenciasEditorComponent;
        editor.anadir('armas', 3);
        editor.anadir('armas', 3);
        fixture.detectChanges();
        expect(fixture.componentInstance.elegidas.armas).toEqual([2, 1, 3]);

        fixture.componentInstance.deshabilitado = true;
        fixture.detectChanges();
        expect(grupos().every((b) => b.disabled)).toBeTrue();
        editor.quitar('armas', 3);
        expect(fixture.componentInstance.elegidas.armas).toEqual([2, 1, 3]);
    });

    it(`con más de ${MAXIMO_GRUPOS_A_LA_VISTA} grupos, los elegidos y su buscador`, () => {
        fixture.componentInstance.opciones = {
            ...OPCIONES,
            gruposArma: Array.from({ length: MAXIMO_GRUPOS_A_LA_VISTA + 1 }, (_, i) => ({ id: i + 1, nombre: `Grupo ${i + 1}` })),
        };
        fixture.detectChanges();
        expect(grupos().length).toBe(1);
        expect(piezas()).toEqual(['Grupo 2', 'Daga', 'Honda']);
    });

    it('`competenciasElegidasDe` lee la `Competencias` de la API por id, sin repetir', () => {
        expect(competenciasElegidasDe({ Armas: [{ Id: 3 }, { Id: 3 }, { Id: 0 }], Grupos_armadura: [{ Id: 1, Nombre: 'X' }] }))
            .toEqual({ armas: [3], armaduras: [], gruposArma: [], gruposArmadura: [1] });
        expect(competenciasElegidasDe(null)).toEqual(competenciasVacias());
    });
});
