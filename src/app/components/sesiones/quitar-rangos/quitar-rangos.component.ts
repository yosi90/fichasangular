import { Component, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { pagaLosPuntos, puntosDevueltos } from 'src/app/services/utils/adquirir-raza-mutada';

/** Una habilidad con rangos, de la que se pueden quitar para pagar los puntos que pierde. */
export interface FilaRangos {
    id: number;
    custom: boolean;
    nombre: string;
    rangos: number;
    /** Lo que costó cada rango: 1 de clase, 2 transclásea. */
    coste: number;
    quitados: number;
    /** Su especialidad, si se sabe. */
    idExtra?: number;
}

/** Los rangos que quita de cada una y lo que costó cada uno. */
const quitados = (filas: readonly FilaRangos[]) => filas.map((r) => ({ rangos: r.quitados, coste: r.coste }));

/** Los puntos que aún le quedan por pagar con los rangos que quita. */
export function puntosPorPagar(filas: readonly FilaRangos[], puntos: number): number {
    return Math.max(0, puntos - puntosDevueltos(quitados(filas)));
}

/** Si con los rangos que quita paga los puntos, sin quitar de más (`pagaLosPuntos`). */
export function rangosQuePagan(filas: readonly FilaRangos[], puntos: number): boolean {
    return pagaLosPuntos(quitados(filas), puntos);
}

/** La tabla en la que se eligen los rangos que pierde, cada uno por lo que costó: con una raza mutada o con un cuerpo nuevo. */
@Component({
    selector: 'app-quitar-rangos',
    imports: [MatButtonModule, MatIconModule],
    templateUrl: './quitar-rangos.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass', './quitar-rangos.component.sass'],
})
export class QuitarRangosComponent {
    @Input({ required: true }) filas: FilaRangos[] = [];
    @Input() puntos = 0;
    @Input() bloqueado = false;

    get porPagar(): number {
        return puntosPorPagar(this.filas, this.puntos);
    }

    quitar(fila: FilaRangos, delta: number): void {
        const nuevo = fila.quitados + delta;
        if (!this.bloqueado && nuevo >= 0 && nuevo <= fila.rangos && (delta < 0 || this.porPagar > 0))
            fila.quitados = nuevo;
    }
}
