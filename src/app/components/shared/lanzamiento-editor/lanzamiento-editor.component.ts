import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Clase } from 'src/app/interfaces/clase';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { CATALOGO_CARACTERISTICAS } from 'src/app/services/utils/caracteristicas';
import {
    FilaConjuroHabitual, FilaDominioLanzamiento, FilaLanzamiento, dominiosQueElige, nivelPropuestoDelConjuro,
} from 'src/app/services/utils/lanzamiento-formulario';
import { OpcionCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { uidDeFila } from '../insercion-marco/filas-repetibles';
import { FilaDeLista, ListaDeCatalogoComponent, anadirALista } from '../lista-de-catalogo/lista-de-catalogo.component';

/** Los catálogos de `<app-lanzamiento-editor>`, que carga la pantalla que lo usa. */
export interface CatalogosLanzamiento {
    clases: readonly Clase[];
    opcionesClases: readonly OpcionCatalogo[];
    dominios: readonly OpcionCatalogo[];
    componentes: readonly OpcionCatalogo[];
    descriptores: readonly OpcionCatalogo[];
    conjuros: readonly Conjuro[];
    opcionesConjuros: readonly OpcionCatalogo[];
}

/**
 * Cómo lanza un monstruo con una clase, en su alta y su edición (`lanzamiento` del cuerpo): el nivel, la CD, sus listas y
 * dominios, lo que no necesita o no lanza y sus conjuros habituales. Cambia la fila y avisa con `cambio`.
 */
@Component({
    selector: 'app-lanzamiento-editor',
    templateUrl: './lanzamiento-editor.component.html',
    styleUrls: ['./lanzamiento-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, FormsModule, MatChipsModule, MatFormFieldModule, MatInputModule, MatSelectModule, ListaDeCatalogoComponent],
})
export class LanzamientoEditorComponent {
    @Input({ required: true }) fila!: FilaLanzamiento;
    @Input({ required: true }) catalogos!: CatalogosLanzamiento;
    /** La principal no dice si es en vez de otra o además de ella. */
    @Input() principal = true;
    @Output() cambio = new EventEmitter<void>();

    readonly caracteristicas = CATALOGO_CARACTERISTICAS;
    readonly sinModelo = { standalone: true };

    private get clase(): Clase | undefined {
        return this.catalogos.clases.find((clase) => clase.Id === this.fila.idClase);
    }

    get conDominios(): boolean {
        return this.clase?.Conjuros?.Dominio === true;
    }

    /** Si los conoce (hechicero, bardo), no los prepara: las veces no cuentan. */
    get losConoce(): boolean {
        return this.clase?.Conjuros?.Conocidos_nivel_a_nivel === true;
    }

    get elegibles(): number {
        return dominiosQueElige(this.fila).length;
    }

    comoDominio(fila: FilaDeLista): FilaDominioLanzamiento {
        return fila as FilaDominioLanzamiento;
    }

    comoConjuro(fila: FilaDeLista): FilaConjuroHabitual {
        return fila as FilaConjuroHabitual;
    }

    anadirClase(id: number): void {
        this.fila.listasDeClase = anadirALista(this.fila.listasDeClase, this.catalogos.opcionesClases, id,
            (opcion) => ({ uid: uidDeFila('lista'), ...opcion }));
        this.cambio.emit();
    }

    anadirDominio(id: number): void {
        this.fila.dominios = anadirALista(this.fila.dominios, this.catalogos.dominios, id,
            (opcion) => ({ uid: uidDeFila('dominio'), ...opcion, aElegir: false, habitual: false }));
        this.cambio.emit();
    }

    anadirConjuro(id: number): void {
        const nivel = nivelPropuestoDelConjuro(this.catalogos.conjuros.find((conjuro) => conjuro.Id === id), this.fila);
        this.fila.conjuros = anadirALista(this.fila.conjuros, this.catalogos.opcionesConjuros, id,
            (opcion) => ({ uid: uidDeFila('conjuro'), ...opcion, nivel, veces: 1, deDominio: false }), true);
        this.cambio.emit();
    }

    quitar(lista: 'listasDeClase' | 'dominios' | 'conjuros', quitada: FilaDeLista): void {
        const sinElla = <T extends FilaDeLista>(filas: T[]) => filas.filter((otra) => otra.uid !== quitada.uid);
        if (lista === 'listasDeClase')
            this.fila.listasDeClase = sinElla(this.fila.listasDeClase);
        else if (lista === 'dominios')
            this.fila.dominios = sinElla(this.fila.dominios);
        else
            this.fila.conjuros = sinElla(this.fila.conjuros);
        this.ajustarElegidos();
        this.cambio.emit();
    }

    alternarAElegir(dominio: FilaDominioLanzamiento): void {
        dominio.aElegir = !dominio.aElegir;
        if (!dominio.aElegir)
            dominio.habitual = false;
        this.ajustarElegidos();
        this.cambio.emit();
    }

    alternarHabitual(dominio: FilaDominioLanzamiento): void {
        dominio.habitual = !dominio.habitual;
        this.cambio.emit();
    }

    alternar(campo: 'alternativa' | 'deLaDeidad' | 'poderesDeDominio'): void {
        this.fila[campo] = !this.fila[campo];
        this.cambio.emit();
    }

    /** Con candidatas elige al menos uno, y nunca más que las que hay. */
    private ajustarElegidos(): void {
        this.fila.cuantosElige = this.elegibles < 1 ? 0 : Math.min(this.elegibles, Math.max(1, this.fila.cuantosElige));
    }
}
