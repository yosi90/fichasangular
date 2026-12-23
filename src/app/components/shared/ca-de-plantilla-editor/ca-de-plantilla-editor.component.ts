import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
    FilaCaPlantilla,
    MODOS_CA,
    OBJETIVOS_CA,
    VALOR_MAXIMO_CA,
    filaCaPlantilla,
    problemaDeFilaCa,
} from 'src/app/services/utils/ca-de-plantillas';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { toIntOrNull } from 'src/app/services/utils/normalizacion';
import { OpcionCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { FilaDeLista, ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';

/**
 * Lo que una plantilla cambia en la CA, como dato (`ca_modificadores` del cuerpo; API 1.80.0), en su alta y su edición: la
 * lista de catálogo común con a qué cuenta (armadura natural, desvío u otro) y, en cada fila, cómo, cuánto, con qué
 * característica y para qué tamaño. No guarda nada: avisa con `filasChange` y la pantalla cambia sus filas.
 */
@Component({
    selector: 'app-ca-de-plantilla-editor',
    templateUrl: './ca-de-plantilla-editor.component.html',
    styleUrls: ['./ca-de-plantilla-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ListaDeCatalogoComponent],
})
export class CaDePlantillaEditorComponent {
    @Input() filas: readonly FilaCaPlantilla[] = [];
    @Input() tamanos: readonly OpcionCatalogo[] = [];
    @Input() deshabilitado = false;
    /** El error de la API sobre la lista (`ca_modificadores…`). */
    @Input() error: string | null = null;
    @Output() filasChange = new EventEmitter<FilaCaPlantilla[]>();

    readonly opciones: OpcionCatalogo[] = OBJETIVOS_CA.map(({ id, nombre }) => ({ id, nombre } as OpcionCatalogo));
    readonly modos = MODOS_CA;
    readonly caracteristicas = CATALOGO_CARACTERISTICAS;
    readonly maximo = VALOR_MAXIMO_CA;

    get filasDeLista(): readonly FilaDeLista[] {
        return this.filas;
    }

    comoFila(fila: FilaDeLista): FilaCaPlantilla {
        return fila as FilaCaPlantilla;
    }

    problemaDe(fila: FilaDeLista): string | null {
        return problemaDeFilaCa(fila as FilaCaPlantilla, this.filas);
    }

    anadir(id: number): void {
        if (this.opciones.some((opcion) => opcion.id === id))
            this.filasChange.emit([...this.filas, filaCaPlantilla(id)]);
    }

    quitar(fila: FilaDeLista): void {
        this.filasChange.emit(this.filas.filter((otra) => otra.uid !== fila.uid));
    }

    cambiar(fila: FilaDeLista, cambio: Partial<FilaCaPlantilla>): void {
        this.filasChange.emit(this.filas.map((otra) => otra.uid === fila.uid ? { ...otra, ...cambio } : otra));
    }

    cambiarNumero(fila: FilaDeLista, campo: 'valor' | 'minimo', texto: string): void {
        this.cambiar(fila, { [campo]: toIntOrNull(texto) });
    }
}
