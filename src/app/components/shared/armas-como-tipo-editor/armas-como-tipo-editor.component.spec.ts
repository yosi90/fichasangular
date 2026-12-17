import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { FilaArmaComoTipo, cuerpoDeArmasComoTipo, filasDeArmasComoTipo } from 'src/app/services/utils/armas-como-tipo-formulario';
import { ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';
import { ArmasComoTipoEditorComponent } from './armas-como-tipo-editor.component';

const TIPOS_ARMA = [{ Id: 1, Nombre: 'Sencilla' }, { Id: 2, Nombre: 'Marcial' }, { Id: 3, Nombre: 'Exótica' }, { Id: 4, Nombre: 'Especial' }];
const ARMAS = [
    { Id: 64, Nombre: 'Urgrosh enano', Tipo_arma: { Id: 3 } },
    { Id: 65, Nombre: 'Hacha de guerra enana', Tipo_arma: { Id: 3 } },
    { Id: 9, Nombre: 'Espada larga', Tipo_arma: { Id: 2 } },
    { Id: 3, Nombre: 'Rayo', Tipo_arma: { Id: 4 } },
];
const GRUPOS = [
    { Id: 1, Nombre: 'Todas las armas sencillas', Tipo_arma: { Id: 1, Nombre: 'Sencilla' } },
    { Id: 2, Nombre: 'Todas las armas marciales', Tipo_arma: { Id: 2, Nombre: 'Marcial' } },
    { Id: 3, Nombre: 'Todas las armas exóticas', Tipo_arma: { Id: 3, Nombre: 'Exótica' } },
    { Id: 4, Nombre: 'Armas naturales propias', Tipo_arma: null },
];

describe('ArmasComoTipoEditorComponent', () => {
    let fixture: ComponentFixture<ArmasComoTipoEditorComponent>;
    let editor: ArmasComoTipoEditorComponent;
    let emitidas: FilaArmaComoTipo[][];

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ArmasComoTipoEditorComponent, ListaDeCatalogoComponent],
            providers: [{ provide: EquipoService, useValue: { getCatalogos: () => of({ Tipos_arma: TIPOS_ARMA }) } }],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(ArmasComoTipoEditorComponent);
        editor = fixture.componentInstance;
        editor.armas = ARMAS;
        editor.grupos = GRUPOS;
        emitidas = [];
        editor.filasChange.subscribe((filas) => emitidas.push(filas));
        fixture.detectChanges();
    });

    it('añade un arma sin tipo y ofrece los tipos menos el suyo', () => {
        expect(editor.opciones.map((opcion) => opcion.nombre)).toEqual(['Espada larga', 'Hacha de guerra enana', 'Urgrosh enano']);
        editor.anadir(999);
        expect(emitidas.length).toBe(0);
        editor.anadir(64);
        expect(emitidas[0].map((fila) => [fila.id, fila.nombre, fila.idTipo])).toEqual([[64, 'Urgrosh enano', null]]);
        editor.filas = emitidas[0];
        expect(editor.problemaDe(editor.filas[0])).toBe('Elige el tipo con el que cuenta.');
        expect(editor.tiposDe(editor.filas[0]).map((tipo) => tipo.Nombre)).toEqual(['Sencilla', 'Marcial']);
    });

    it('cambia el tipo y quita la fila', () => {
        editor.anadir(64);
        editor.filas = emitidas[0];
        editor.cambiarTipo(editor.filas[0], 2);
        expect(emitidas[1][0].idTipo).toBe(2);
        editor.filas = emitidas[1];
        expect(editor.problemaDe(editor.filas[0])).toBeNull();
        editor.cambiarTipo(editor.filas[0], 3);
        editor.filas = emitidas[2];
        expect(editor.problemaDe(editor.filas[0])).toBe('El arma ya es de ese tipo.');
        editor.quitar(editor.filas[0]);
        expect(emitidas[3]).toEqual([]);
    });

    it('solo los tipos con grupo y las armas de esos tipos, sin el rayo (E4 de la revisión del máster de la 8v)', () => {
        expect(editor.tipos.map((tipo) => tipo.Nombre)).toEqual(['Sencilla', 'Marcial', 'Exótica']);
        expect(editor.opciones.map((opcion) => opcion.nombre)).not.toContain('Rayo');
        const rayo: FilaArmaComoTipo = { id: 3, nombre: 'Rayo', uid: 'r', idTipo: 2 };
        const especial: FilaArmaComoTipo = { id: 9, nombre: 'Espada larga', uid: 'e', idTipo: 4 };
        editor.filas = [rayo, especial];
        expect(editor.problemaDe(rayo)).toBe('Esa arma no se puede tratar como de otro tipo.');
        expect(editor.problemaDe(especial)).toBe('Un arma solo se trata como sencilla, marcial o exótica.');
        // Sin los grupos todavía, ofrece todo y la API lo comprueba.
        editor.grupos = [];
        expect(editor.opciones.map((opcion) => opcion.nombre)).toContain('Rayo');
    });

    it('lee lo que trae la API y manda el cuerpo en su orden', () => {
        const filas = filasDeArmasComoTipo([
            { Arma: { Id: 65, Nombre: 'Hacha de guerra enana' }, Tipo: { Id: 2, Nombre: 'Marcial' } },
            { Arma: { Id: 64, Nombre: 'Urgrosh enano' }, Tipo: { Id: 2, Nombre: 'Marcial' } },
        ]);
        expect(cuerpoDeArmasComoTipo(filas)).toEqual([{ id_arma: 65, id_tipo_arma: 2 }, { id_arma: 64, id_tipo_arma: 2 }]);
        expect(cuerpoDeArmasComoTipo([{ ...filas[0], idTipo: null }])).toEqual([]);
    });
});
