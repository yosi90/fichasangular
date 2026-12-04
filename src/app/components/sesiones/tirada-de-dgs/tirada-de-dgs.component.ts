import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { otraTiradaDeDgs } from 'src/app/services/utils/dados';

/** Las tiradas de los DG nuevos (cada una, todos a la vez) y cuál se queda, o `null` sin tirar aún. */
export interface TiradasDeDgs {
    tiradas: number[][];
    elegida: number | null;
}

export const SIN_TIRADAS: TiradasDeDgs = { tiradas: [], elegida: null };

/** Los dados de la tirada que se queda (vacío sin elegir). */
export function tiradaElegidaDe(estado: TiradasDeDgs): number[] {
    return estado.elegida !== null ? estado.tiradas[estado.elegida] ?? [] : [];
}

/**
 * La tirada de los DG nuevos del paso «Puntos de golpe» de la plantilla adquirida y del nivel de dragón: el botón que tira
 * todos a la vez con el dado sin sesgo de la web (`otraTiradaDeDgs`), hasta las tiradas permitidas, y cada tirada para
 * elegir la que se queda (de entrada, la mayor). El estado lo guarda quien la usa (`estado` y `estadoChange`). Su host no
 * ocupa sitio (`display: contents`).
 */
@Component({
    selector: 'app-tirada-de-dgs',
    standalone: true,
    imports: [CommonModule, MatButtonModule, MatIconModule],
    templateUrl: './tirada-de-dgs.component.html',
    styleUrls: ['../subir-nivel/subir-nivel.component.sass'],
    host: { style: 'display: contents' },
})
export class TiradaDeDgsComponent {
    @Input() dgs = 0;
    @Input() caras = 0;
    @Input() permitidas = 1;
    @Input() estado: TiradasDeDgs = SIN_TIRADAS;
    @Output() estadoChange = new EventEmitter<TiradasDeDgs>();

    get agotadas(): boolean {
        return this.estado.tiradas.length >= this.permitidas;
    }

    tirar(): void {
        if (this.agotadas || this.dgs < 1 || this.caras < 1)
            return;
        this.cambiar(otraTiradaDeDgs(this.estado.tiradas, this.dgs, this.caras));
    }

    elegir(indice: number): void {
        this.cambiar({ tiradas: this.estado.tiradas, elegida: indice });
    }

    suma(tirada: number[]): number {
        return tirada.reduce((a, b) => a + b, 0);
    }

    private cambiar(estado: TiradasDeDgs): void {
        this.estado = estado;
        this.estadoChange.emit(estado);
    }
}
