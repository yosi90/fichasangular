import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { FilaArmaComoTipo, cuerpoDeArmasComoTipo, filasDeArmasComoTipo } from 'src/app/services/utils/armas-como-tipo-formulario';
import { ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';
import { ArmasComoTipoEditorComponent } from './armas-como-tipo-editor.component';

const TIPOS_ARMA = [{ Id: 1, Nombre: 'Sencilla' }, { Id: 2, Nombre: 'Marcial' }, { Id: 3, Nombre: 'Exótica' }];
const ARMAS = [
    { Id: 64, Nombre: 'Urgrosh enano', Tipo_arma: { Id: 3 } },
    { Id: 65, Nombre: 'Hacha de guerra enana', Tipo_arma: { Id: 3 } },
    { Id: 9, Nombre: 'Espada larga', Tipo_arma: { Id: 2 } },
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

    it('lee lo que trae la API y manda el cuerpo en su orden', () => {
        const filas = filasDeArmasComoTipo([
            { Arma: { Id: 65, Nombre: 'Hacha de guerra enana' }, Tipo: { Id: 2, Nombre: 'Marcial' } },
            { Arma: { Id: 64, Nombre: 'Urgrosh enano' }, Tipo: { Id: 2, Nombre: 'Marcial' } },
        ]);
        expect(cuerpoDeArmasComoTipo(filas)).toEqual([{ id_arma: 65, id_tipo_arma: 2 }, { id_arma: 64, id_tipo_arma: 2 }]);
        expect(cuerpoDeArmasComoTipo([{ ...filas[0], idTipo: null }])).toEqual([]);
    });
});
