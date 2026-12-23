import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
    PrerequisiteCatalogItem,
    PrerequisiteEditorDefinition,
    PrerequisiteRowModel,
} from './prerrequisito-editor.models';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

/**
 * Una fila con dos elementos de catálogo: el que se pide (`id`) y el que lo acompaña (`id_destino`; el 0, ninguno:
 * `pairEmptyLabel`). La de `criaturas_compatibles` de las plantillas (el tipo al que se aplica y el que tiene después, del
 * mismo catálogo; con el 0 conserva su tipo) y la de `region` de las dotes (con la raza que pide; con el 0, cualquiera).
 */
@Component({
    selector: 'app-prerrequisito-catalog-pair-editor',
    templateUrl: './prerrequisito-catalog-pair-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
})
export class PrerrequisitoCatalogPairEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    @Input() definition!: PrerequisiteEditorDefinition;
    @Input() catalog: PrerequisiteCatalogItem[] = [];
    @Input() disabled: boolean = false;

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();

    /** El catálogo del segundo (`pairCatalog` de la definición); sin él, el mismo. */
    @Input() pairCatalog: PrerequisiteCatalogItem[] | null = null;

    get destinos(): PrerequisiteCatalogItem[] {
        return (this.pairCatalog ?? this.catalog).filter((item) => item.id > 0);
    }

    /** Lo que se pide: sin el 0, que no es un tipo. */
    get origenes(): PrerequisiteCatalogItem[] {
        return this.catalog.filter((item) => item.id > 0);
    }
}
