import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PrerequisiteRowModel } from './prerrequisito-editor.models';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
    selector: 'app-prerrequisito-flag-editor',
    templateUrl: './prerrequisito-flag-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule],
})
export class PrerrequisitoFlagEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    /** Con campos propios detrás: sobra decir que no necesita valores. */
    @Input() conCampos = false;
    @Input() disabled: boolean = false;

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();
}
