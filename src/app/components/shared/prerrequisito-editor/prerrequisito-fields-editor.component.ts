import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { toIntOrNull } from 'src/app/services/utils/normalizacion';
import { PrerequisiteCatalogItem, PrerequisiteCatalogKey, PrerequisiteField, PrerequisiteFieldValue, PrerequisiteRowModel } from './prerrequisito-editor.models';

/**
 * Los campos propios de un tipo de prerrequisito (`fields` de su definición): detrás del editor común de su tipo o, en los
 * `fields-only`, solos y con la combinación.
 */
@Component({
    selector: 'app-prerrequisito-fields-editor',
    templateUrl: './prerrequisito-fields-editor.component.html',
    styleUrls: ['./prerrequisito-row-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatChipsModule, MatFormFieldModule, MatInputModule, MatSelectModule],
})
export class PrerrequisitoFieldsEditorComponent {
    @Input() row!: PrerequisiteRowModel;
    @Input() fields: readonly PrerequisiteField[] = [];
    @Input() catalogo: (key: PrerequisiteCatalogKey) => PrerequisiteCatalogItem[] = () => [];
    /** Con el grupo de alternativas: si no lo pinta el editor de su tipo. */
    @Input() conCombinacion = false;
    @Input() disabled = false;

    @Output() patchChange = new EventEmitter<Partial<PrerequisiteRowModel>>();

    /** Los que se escriben o se eligen, sin las marcas; un catálogo sin nada que elegir ni elegido no sale. */
    get campos(): PrerequisiteField[] {
        return this.fields.filter((campo) => campo.tipo !== 'marca'
            && (campo.tipo !== 'catalogo' || campo.vacio === undefined || this.opcionesDe(campo).length > 0 || this.valor(campo) !== null));
    }

    get marcas(): PrerequisiteField[] {
        return this.fields.filter((campo) => campo.tipo === 'marca');
    }

    valor(campo: PrerequisiteField): PrerequisiteFieldValue {
        return this.row.campos?.[campo.clave] ?? null;
    }

    opcionesDe(campo: PrerequisiteField): PrerequisiteCatalogItem[] {
        return campo.catalogo ? this.catalogo(campo.catalogo) : [];
    }

    cambiar(campo: PrerequisiteField, valor: PrerequisiteFieldValue): void {
        this.patchChange.emit({ campos: { ...this.row.campos, [campo.clave]: valor } });
    }

    escribirNumero(campo: PrerequisiteField, texto: string): void {
        this.cambiar(campo, texto.trim() === '' ? null : toIntOrNull(texto));
    }

    trackByClave(_: number, campo: PrerequisiteField): string {
        return campo.clave;
    }
}
