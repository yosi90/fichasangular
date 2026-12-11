import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PrerequisiteEditorDefinition, PrerequisiteRowModel } from './prerrequisito-editor.models';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/** Una fila de un tipo que pide un texto (la condición que confirma el máster de una raza mutada). */
@Component({
    selector: 'app-prerrequisito-text-editor',
    templateUrl: './prerrequisito-text-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule],
})
export class PrerrequisitoTextEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    @Input() definition!: PrerequisiteEditorDefinition;
    @Input() disabled: boolean = false;

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();
}
