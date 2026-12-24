import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import { toIntOrNull } from 'src/app/services/utils/normalizacion';
import { MEDIDAS_RC, TIPOS_RC } from 'src/app/services/utils/resistencia-conjuros';
import {
    CampoNumericoRc,
    CIFRA_MAXIMA_RC,
    CONDICION_MAXIMA_RC,
    filaRcNueva,
    FilaRcFormulario,
    problemaDeFilaRc,
} from 'src/app/services/utils/resistencia-conjuros-formulario';
import { OpcionCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { FilaDeLista, ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';

/**
 * La resistencia a conjuros (y a poderes) como dato de una raza, una plantilla o un rasgo racial en su alta y su edición
 * (`rc_formulas` del cuerpo; API 1.81.0): la lista de catálogo común con a qué resiste y, en cada fila, la cifra, lo que la
 * hace crecer, sus límites y cuándo vale. No guarda nada: avisa con `filasChange` y la pantalla cambia sus filas.
 */
@Component({
    selector: 'app-rc-formulas-editor',
    templateUrl: './rc-formulas-editor.component.html',
    styleUrls: ['./rc-formulas-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule, MatSelectModule, ListaDeCatalogoComponent],
})
export class RcFormulasEditorComponent {
    @Input() filas: readonly FilaRcFormulario[] = [];
    @Input() deshabilitado = false;
    /** El error de la API sobre la lista (`rc_formulas…`). */
    @Input() error: string | null = null;
    @Output() filasChange = new EventEmitter<FilaRcFormulario[]>();

    readonly opciones: OpcionCatalogo[] = TIPOS_RC.map(({ id, nombre }) => ({ id, nombre } as OpcionCatalogo));
    readonly medidas = MEDIDAS_RC;
    readonly caracteristicas = CATALOGO_CARACTERISTICAS;
    readonly maximo = CIFRA_MAXIMA_RC;
    readonly maximoCondicion = CONDICION_MAXIMA_RC;
    readonly problemaDe = (fila: FilaDeLista): string | null => problemaDeFilaRc(this.comoFila(fila));

    comoFila(fila: FilaDeLista): FilaRcFormulario {
        return fila as FilaRcFormulario;
    }

    anadir(id: number): void {
        if (this.opciones.some((opcion) => opcion.id === id))
            this.filasChange.emit([...this.filas, filaRcNueva(id)]);
    }

    quitar(fila: FilaDeLista): void {
        this.filasChange.emit(this.filas.filter((otra) => otra.uid !== fila.uid));
    }

    cambiar(fila: FilaDeLista, cambio: Partial<FilaRcFormulario>): void {
        this.filasChange.emit(this.filas.map((otra) => otra.uid === fila.uid ? { ...otra, ...cambio } : otra));
    }

    cambiarNumero(fila: FilaDeLista, campo: CampoNumericoRc, texto: string): void {
        this.cambiar(fila, { [campo]: toIntOrNull(texto) });
    }
}
