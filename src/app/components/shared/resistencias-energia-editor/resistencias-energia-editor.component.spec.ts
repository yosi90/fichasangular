import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { FilaResistenciaEnergia } from 'src/app/services/utils/resistencias-energia-formulario';
import { ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';
import { ResistenciasEnergiaEditorComponent } from './resistencias-energia-editor.component';

const TIPOS_DANO = [
    { Id: 1, Nombre: 'Contundente', Energia: false },
    { Id: 5, Nombre: 'Frío', Energia: true },
    { Id: 6, Nombre: 'Fuego', Energia: true },
];

describe('ResistenciasEnergiaEditorComponent', () => {
    let fixture: ComponentFixture<ResistenciasEnergiaEditorComponent>;
    let editor: ResistenciasEnergiaEditorComponent;
    let emitidas: FilaResistenciaEnergia[][];

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ResistenciasEnergiaEditorComponent, ListaDeCatalogoComponent],
            providers: [{ provide: EquipoService, useValue: { getCatalogos: () => of({ Tipos_dano: TIPOS_DANO }) } }],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        fixture = TestBed.createComponent(ResistenciasEnergiaEditorComponent);
        editor = fixture.componentInstance;
        emitidas = [];
        editor.filasChange.subscribe((filas) => emitidas.push(filas));
        fixture.detectChanges();
    });

    it('ofrece solo las energías de los tipos de daño y añade una sin cifra', () => {
        expect(editor.opciones.map((opcion) => opcion.nombre)).toEqual(['Frío', 'Fuego']);
        editor.anadir(1);
        expect(emitidas.length).toBe(0);
        editor.anadir(6);
        expect(emitidas[0].map((fila) => [fila.id, fila.nombre, fila.valor, fila.dgsMinimos])).toEqual([[6, 'Fuego', null, 1]]);
        editor.filas = emitidas[0];
        expect(editor.problemaDe(editor.filas[0])).toBe('La cifra va de 1 a 100.');
    });

    it('cambia la cifra y los DG, y quita la fila', () => {
        editor.plantilla = true;
        editor.anadir(5);
        editor.filas = emitidas[0];
        const [frio] = editor.filas;
        editor.cambiarNumero(frio, 'valor', '10');
        expect(emitidas[1][0].valor).toBe(10);
        editor.cambiarNumero(frio, 'dgsMinimos', '8');
        expect(emitidas[2][0].dgsMinimos).toBe(8);
        editor.cambiarNumero(frio, 'valor', '');
        expect(emitidas[3][0].valor).toBeNull();
        editor.quitar(frio);
        expect(emitidas[4]).toEqual([]);
    });

    it('en una plantilla, la misma energía vale desde otros DG pero no desde los mismos', () => {
        editor.plantilla = true;
        const cinco: FilaResistenciaEnergia = { id: 5, nombre: 'Frío', uid: 'a', valor: 5, dgsMinimos: 1 };
        const diez: FilaResistenciaEnergia = { id: 5, nombre: 'Frío', uid: 'b', valor: 10, dgsMinimos: 8 };
        editor.filas = [cinco, diez];
        expect(editor.problemaDe(cinco)).toBeNull();
        editor.filas = [cinco, { ...diez, dgsMinimos: 1 }];
        expect(editor.problemaDe(cinco)).toBe('Esa energía ya está desde los mismos DG.');
    });
});
