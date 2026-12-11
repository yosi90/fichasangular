import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
    PrerequisiteCatalogItem,
    PrerequisiteEditorDefinition,
    PrerequisiteRowModel,
} from './prerrequisito-editor.models';
import { CommonModule } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
    selector: 'app-prerrequisito-special-editor',
    templateUrl: './prerrequisito-special-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatChipsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTooltipModule],
})
export class PrerrequisitoSpecialEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    @Input() definition!: PrerequisiteEditorDefinition;
    @Input() catalog: PrerequisiteCatalogItem[] = [];
    @Input() doteExtraOptions: PrerequisiteCatalogItem[] = [];
    @Input() globalExtraOptions: PrerequisiteCatalogItem[] = [];
    @Input() allowExtraSelector: boolean = false;
    /** Ofrece «Con el arma predilecta de su deidad» (las dotes que pide una clase). */
    @Input() admiteArmaDeidad: boolean = false;
    @Input() extraDisabledMessage: string = 'Esta habilidad no puede tener extras.';
    @Input() disabled: boolean = false;

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();

    get extraOptions(): PrerequisiteCatalogItem[] {
        return this.definition.supportsCatalogExtraOptions ? this.doteExtraOptions : this.globalExtraOptions;
    }

    get showExtraSelector(): boolean {
        if (!this.definition.supportsExtraSelector)
            return false;
        return this.allowExtraSelector;
    }

    get showExtraDisabledMessage(): boolean {
        return !!this.definition.supportsExtraSelector
            && !this.definition.supportsCatalogExtraOptions
            && this.row.id > 0
            && !this.allowExtraSelector;
    }
}
