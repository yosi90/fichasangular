import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { normalizarTexto, toInt, toText } from 'src/app/services/utils/normalizacion';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { CommonModule } from '@angular/common';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

/** Una opción de un catálogo: su id y su nombre. */
export interface OpcionCatalogo {
    id: number;
    nombre: string;
}

type ConIdYNombre = { Id?: unknown; Nombre?: unknown; };

function leerIdYNombre(item: ConIdYNombre): OpcionCatalogo {
    return { id: toInt(item?.Id), nombre: toText(item?.Nombre) };
}

/**
 * Las opciones de un catálogo de la API para el buscador: sin las que no tienen nombre y por orden alfabético en español.
 * Cada elemento se lee como `{ Id, Nombre }` o, si el catálogo los llama de otra forma (`Id_habilidad`, el nombre de una
 * combinación de alineamiento…), con `leer`.
 */
export function opcionesDeCatalogo(items: readonly ConIdYNombre[] | null | undefined): OpcionCatalogo[];
export function opcionesDeCatalogo<T>(items: readonly T[] | null | undefined, leer: (item: T) => OpcionCatalogo): OpcionCatalogo[];
export function opcionesDeCatalogo(items: readonly any[] | null | undefined, leer: (item: any) => OpcionCatalogo = leerIdYNombre): OpcionCatalogo[] {
    return (items ?? []).map((item) => {
        const opcion = leer(item);
        return { id: opcion.id, nombre: opcion.nombre.trim() };
    })
        .filter((item) => item.nombre.length > 0)
        .sort((a, b) => compararTexto(a.nombre, b.nombre));
}

/** Las opciones por su id, de menor a mayor (el orden del catálogo: alineamientos, géneros, maniobrabilidades…). */
export function opcionesPorId(opciones: readonly OpcionCatalogo[]): OpcionCatalogo[] {
    return [...opciones].sort((a, b) => a.id - b.id);
}

/** El nombre de la opción `id` para enseñar lo ya elegido en una lista, o `#id` si no está entre las opciones. */
export function nombreDeOpcion(opciones: readonly OpcionCatalogo[], id: number): string {
    return opciones.find((opcion) => opcion.id === id)?.nombre ?? `#${id}`;
}

/** Cuántas opciones enseña a la vez (se afina escribiendo). */
const MAXIMO_OPCIONES = 50;

/**
 * Un campo que busca en un catálogo amplio (manuales, raciales, conjuros, dotes…) con autocompletado, como pide la guía
 * de inserciones: filtra por texto normalizado y deja visible el nombre de lo elegido. Con `anadir`, es el «Añadir…» de
 * una lista: tras elegir se vacía y no ofrece lo que ya está (`excluir`). Es el selector de manual (con la página al
 * lado, un campo numérico) y de cualquier catálogo de las inserciones nuevas.
 */
@Component({
    selector: 'app-catalogo-buscador',
    templateUrl: './catalogo-buscador.component.html',
    styleUrls: ['./catalogo-buscador.component.sass'],
    standalone: true,
    imports: [CommonModule, MatAutocompleteModule, MatFormFieldModule, MatIconModule, MatInputModule],
})
export class CatalogoBuscadorComponent implements OnChanges {
    @Input() etiqueta = '';
    @Input() opciones: readonly OpcionCatalogo[] = [];
    /** El id elegido (sin `anadir`); `null` o un id que no está, nada. */
    @Input() valor: number | null = null;
    @Input() anadir = false;
    @Input() excluir: readonly number[] = [];
    @Input() deshabilitado = false;
    @Input() placeholder = '';
    /** El error que enseña bajo el campo (el de la API o el de la validación). */
    @Input() error: string | null = null;
    @Output() elegir = new EventEmitter<number>();

    texto = '';

    ngOnChanges(cambios: SimpleChanges): void {
        // Si las opciones llegan mientras se escribe, lo escrito sigue.
        if (!this.anadir && (cambios['valor'] || (cambios['opciones'] && this.valor !== null)))
            this.texto = this.nombreDe(this.valor);
    }

    get filtradas(): OpcionCatalogo[] {
        const consulta = normalizarTexto(this.texto, true);
        const fuera = new Set(this.excluir);
        const coincide = (opcion: OpcionCatalogo) => consulta.length < 1
            || (!this.anadir && this.texto === this.nombreDe(this.valor))
            || normalizarTexto(opcion.nombre, true).includes(consulta);
        return this.opciones.filter((opcion) => !fuera.has(opcion.id) && coincide(opcion)).slice(0, MAXIMO_OPCIONES);
    }

    seleccionar(id: number): void {
        this.elegir.emit(id);
        this.texto = this.anadir ? '' : this.nombreDe(id);
    }

    /** Al pulsar una opción el campo pierde el foco antes del clic: con la lista abierta, cambiarla se lo llevaría. */
    alSalir(abierta: boolean): void {
        if (!abierta)
            this.restaurar();
    }

    /** Se cierra al pulsar fuera, pero también al escribir algo que no coincide con nada. */
    alCerrarse(campo: HTMLInputElement): void {
        if (campo.ownerDocument.activeElement !== campo)
            this.restaurar();
    }

    readonly mostrar = (): string => this.texto;

    private restaurar(): void {
        if (!this.anadir)
            this.texto = this.nombreDe(this.valor);
    }

    private nombreDe(id: number | null): string {
        return this.opciones.find((opcion) => opcion.id === id)?.nombre ?? '';
    }
}
