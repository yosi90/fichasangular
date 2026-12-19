import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PrerequisiteEditorDefinition, PrerequisiteRowModel } from './prerrequisito-editor.models';
import { CommonModule } from '@angular/common';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';

/**
 * Una fila de un tipo que pide un texto (la condición que confirma el máster de una raza mutada, el requisito `narrativo`,
 * el grupo de dotes excluyentes). Con `suggestions`, las que contienen lo escrito como autocompletado (los grupos que ya
 * existen); el texto sigue siendo libre.
 */
@Component({
    selector: 'app-prerrequisito-text-editor',
    templateUrl: './prerrequisito-text-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatAutocompleteModule, MatFormFieldModule, MatInputModule],
})
export class PrerrequisitoTextEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    @Input() definition!: PrerequisiteEditorDefinition;
    @Input() disabled: boolean = false;
    /** Lo que se sugiere al escribir (ya ordenado); sin nada, el campo es un texto sin más. */
    @Input() suggestions: string[] = [];

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();

    get maxLength(): number {
        return this.definition?.textMaxLength ?? 300;
    }

    /** Las sugerencias que contienen lo escrito (sin tildes ni mayúsculas), sin la que ya está escrita tal cual. */
    get sugerenciasFiltradas(): string[] {
        const texto = normalizarTexto(this.row?.texto ?? '', true);
        return (this.suggestions ?? []).filter((sugerencia) => {
            const normalizada = normalizarTexto(sugerencia, true);
            return normalizada.includes(texto) && normalizada !== texto;
        });
    }

    /** Si lo escrito no es ninguna de las sugerencias (un grupo que no existe: lo crea la API al guardar). */
    get esNuevo(): boolean {
        const texto = normalizarTexto(this.row?.texto ?? '', true);
        return texto.length > 0 && !(this.suggestions ?? []).some((sugerencia) => normalizarTexto(sugerencia, true) === texto);
    }
}
