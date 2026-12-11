import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { FilaAvanceDg } from 'src/app/services/utils/avance-dg-comparacion';

/** Un dato de la columna derecha: «Fuerza» y «+8», «Dotes» y «1». */
export interface ParAvanceDg {
    nombre: string;
    valor: string;
}

/**
 * Lo que cambia al avanzar una raza por DG (*Manual de monstruos*, págs. 290-294): la tabla con la raza de antes y la
 * avanzada a la izquierda y, a la derecha, las características por el tamaño, los datos que quien lo usa añada (en la
 * sesión, lo que se elige después), una nota y los avisos de lo que no se calcula. Mientras llega, el hueco de la tabla;
 * si falla, el error con «Reintentar» en su sitio. Lo usan el bloque «Avance» del detalle del monstruo (lienzo «Rol: elegir
 * los DG de un monstruo», A1) y el paso «DG» de los DG raciales de una sesión (lienzo «Rol: añadir DG raciales en una
 * sesión», A1). Las filas salen de `filasDelAvanceDg`. En estrecho (por debajo de 560 px de su propio ancho), la tabla
 * pasa a filas «antes → después», y por debajo de 760 px la columna derecha se apila debajo.
 */
@Component({
    selector: 'app-comparacion-avance-dg',
    templateUrl: './comparacion-avance-dg.component.html',
    styleUrls: ['./comparacion-avance-dg.component.sass'],
    imports: [MatButtonModule],
})
export class ComparacionAvanceDgComponent {
    @Input() filas: FilaAvanceDg[] = [];
    /** El título de la columna de antes («Manual», «Ahora · 4 DG») y el de la avanzada («12 DG», «Con 8 DG»). */
    @Input() columnaAntes = '';
    @Input() columnaDespues = '';
    /** «Fuerza +8», «Destreza −2»… (`caracteristicasDelAvanceDg`). */
    @Input() caracteristicas: ParAvanceDg[] = [];
    /** Otro grupo de datos con su título («Lo que elige después»); sin título, no sale. */
    @Input() tituloPares: string | null = null;
    @Input() pares: ParAvanceDg[] = [];
    @Input() nota: string | null = null;
    @Input() avisos: string[] = [];
    @Input() cargando = false;
    @Input() error: string | null = null;
    /** Lo que dice el estado mientras se calcula («Calculando el avance a 8 DG»). */
    @Input() estado = '';
    @Output() reintentar = new EventEmitter<void>();

    get hayAlgo(): boolean {
        return this.filas.length > 0 || this.caracteristicas.length > 0 || (!!this.tituloPares && this.pares.length > 0)
            || !!this.nota || this.avisos.length > 0;
    }
}
