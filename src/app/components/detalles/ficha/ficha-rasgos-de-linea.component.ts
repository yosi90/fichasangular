import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { LineaDeSangreCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { FilaDeRasgosDeLinea, filasDeRasgosDeLinea, nombreEnSuLinea } from 'src/app/services/utils/lineas-de-sangre';

/** Lo que da una línea de sangre en cada nivel: su detalle y la creación. Cada rasgo abre el suyo. */
@Component({
    selector: 'app-ficha-rasgos-de-linea',
    templateUrl: './ficha-rasgos-de-linea.component.html',
    standalone: false
})
export class FichaRasgosDeLineaComponent implements OnChanges {
    @Input() niveles: LineaDeSangreCatalogo['Rasgos'] = [];
    @Output() abrir = new EventEmitter<number>();
    filas: FilaDeRasgosDeLinea[] = [];
    readonly nombre = nombreEnSuLinea;

    ngOnChanges(): void {
        this.filas = filasDeRasgosDeLinea(this.niveles);
    }
}
