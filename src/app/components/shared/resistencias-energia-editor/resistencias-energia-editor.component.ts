import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { Subscription } from 'rxjs';
import { EquipoService } from 'src/app/services/equipo.service';
import { energiasDeLosTiposDeDano } from 'src/app/services/utils/equipo-mapper';
import {
    FilaResistenciaEnergia,
    VALOR_MAXIMO_RESISTENCIA_ENERGIA,
    filaResistenciaEnergia,
    problemaDeResistenciaEnergia,
} from 'src/app/services/utils/resistencias-energia-formulario';
import { OpcionCatalogo, opcionesDeCatalogo } from '../catalogo-buscador/catalogo-buscador.component';
import { FilaDeLista, ListaDeCatalogoComponent } from '../lista-de-catalogo/lista-de-catalogo.component';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/**
 * Las resistencias a la energía como dato de una raza o de una plantilla en su alta y su edición (`resistencias_energia`
 * del cuerpo; tanda 8m): la lista de catálogo común (`<app-lista-de-catalogo>`) con las energías de los tipos de daño
 * (`Energia` de `GET /equipo/catalogos`) y, en cada fila, su cifra; en una plantilla, además los DG desde los que vale, y la
 * misma energía puede ir en varias filas (la criatura celestial: frío 5 desde 1 DG y 10 desde 8). No guarda nada: avisa con
 * `filasChange` y la pantalla cambia sus filas.
 */
@Component({
    selector: 'app-resistencias-energia-editor',
    templateUrl: './resistencias-energia-editor.component.html',
    styleUrls: ['./resistencias-energia-editor.component.sass'],
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatInputModule, ListaDeCatalogoComponent],
})
export class ResistenciasEnergiaEditorComponent implements OnInit, OnDestroy {
    @Input() filas: readonly FilaResistenciaEnergia[] = [];
    /** Las de una plantilla llevan los DG desde los que valen. */
    @Input() plantilla = false;
    @Input() deshabilitado = false;
    /** El error de la API sobre la lista (`resistencias_energia…`). */
    @Input() error: string | null = null;
    @Output() filasChange = new EventEmitter<FilaResistenciaEnergia[]>();

    readonly maximo = VALOR_MAXIMO_RESISTENCIA_ENERGIA;
    opciones: OpcionCatalogo[] = [];
    private suscripcion: Subscription | null = null;

    constructor(private equipoSvc: EquipoService) { }

    ngOnInit(): void {
        this.suscripcion = this.equipoSvc.getCatalogos().subscribe({
            next: (catalogos) => this.opciones = opcionesDeCatalogo(energiasDeLosTiposDeDano(catalogos?.Tipos_dano)),
            error: () => this.opciones = [],
        });
    }

    ngOnDestroy(): void {
        this.suscripcion?.unsubscribe();
    }

    get filasDeLista(): readonly FilaDeLista[] {
        return this.filas;
    }

    comoFila(fila: FilaDeLista): FilaResistenciaEnergia {
        return fila as FilaResistenciaEnergia;
    }

    problemaDe(fila: FilaDeLista): string | null {
        return problemaDeResistenciaEnergia(fila as FilaResistenciaEnergia, this.filas, this.plantilla);
    }

    anadir(id: number): void {
        const opcion = this.opciones.find((item) => item.id === id);
        if (opcion)
            this.filasChange.emit([...this.filas, filaResistenciaEnergia(opcion)]);
    }

    quitar(fila: FilaDeLista): void {
        this.filasChange.emit(this.filas.filter((otra) => otra.uid !== fila.uid));
    }

    cambiarNumero(fila: FilaDeLista, campo: 'valor' | 'dgsMinimos', texto: string): void {
        const numero = Number(texto);
        const valor = `${texto ?? ''}`.trim().length > 0 && Number.isFinite(numero) ? Math.trunc(numero) : null;
        this.filasChange.emit(this.filas.map((otra) => otra.uid === fila.uid ? { ...otra, [campo]: valor } : otra));
    }
}
