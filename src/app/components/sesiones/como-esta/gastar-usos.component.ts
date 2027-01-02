import { Component, Input } from '@angular/core';
import { UsoDelDia } from 'src/app/interfaces/como-esta';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { conUsoGastado } from 'src/app/services/utils/como-esta';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { FilaDeUsoComponent } from './fila-de-uso.component';

/** Lo que gasta cada día o cada semana: sus aptitudes, rasgos, dotes y los objetos que se recargan. */
@Component({
    selector: 'app-gastar-usos',
    template: `
        @if (usos.length > 0) {
            <section class="comercio-tarjeta usos" aria-label="Lo que gasta cada día">
                <h2 class="comercio-titulo">Lo que gasta cada día</h2>
                <div>
                    @for (u of usos; track (u.de?.tipo ?? '') + (u.de?.id ?? '') + u.nombre) {
                        <app-fila-de-uso [uso]="u" [puede]="puede" (gastar)="gastar(u, $event)"></app-fila-de-uso>
                    }
                </div>
                @if (puede && (tocado && (cuaderno.error || cuaderno.aviso) || !cuaderno.haySesion)) {
                    <app-aviso-de-apunte [cuaderno]="cuaderno" (repetir)="cuaderno.reintentar()"></app-aviso-de-apunte>
                }
            </section>
        }`,
    styleUrls: ['./gastar-usos.component.sass'],
    imports: [AvisoDeApunteComponent, FilaDeUsoComponent],
})
export class GastarUsosComponent {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() puede = false;
    tocado = false;

    get usos(): UsoDelDia[] {
        return (this.cuaderno.como.usos ?? []).filter((u) => u.de);
    }

    async gastar(uso: UsoDelDia, cuantos: number): Promise<void> {
        this.tocado = true;
        await this.cuaderno.apuntar((como) => ({ usosGastados: conUsoGastado(como, uso, cuantos) }));
    }
}
