import { Component, Input } from '@angular/core';
import { ComoEsta } from 'src/app/interfaces/como-esta';
import { partesDeLaBarra, textoDeSituacion } from 'src/app/services/utils/como-esta';
import { textoTotal } from 'src/app/services/utils/dados';

/** Los puntos de golpe de ahora: la cifra, su situación y la barra, con el daño no letal rayado. */
@Component({
    selector: 'app-puntos-de-golpe',
    template: `
        <div class="como-puntos" [class.como-puntos--pequenos]="pequenos">
            <ng-content></ng-content>
            <div class="como-puntos__cifra">
                <b>{{textoTotal(como.pg)}}</b><span>/ {{como.pgMaximos}}</span>
                @if (situacion) { <span class="comercio-etiqueta comercio-etiqueta--aviso">{{situacion}}</span> }
            </div>
            <div class="como-barra" role="progressbar" aria-label="Puntos de golpe" aria-valuemin="0" [attr.aria-valuemax]="como.pgMaximos"
                [attr.aria-valuenow]="enLaBarra" [attr.aria-valuetext]="textoTotal(como.pg) + ' de ' + como.pgMaximos">
                <i [style.width.%]="partes.vida"></i><i class="como-barra__no-letal" [style.width.%]="partes.noLetal"></i>
            </div>
            @if (como.noLetal > 0 || como.temporales > 0) {
                <small class="comercio-nota">{{resto}}</small>
            }
        </div>`,
    styleUrls: ['./puntos-de-golpe.component.sass'],
})
export class PuntosDeGolpeComponent {
    @Input({ required: true }) como!: ComoEsta;
    @Input() pequenos = false;
    readonly textoTotal = textoTotal;

    get situacion(): string {
        return textoDeSituacion(this.como.situacion);
    }

    get partes(): { vida: number; noLetal: number; } {
        return partesDeLaBarra(this.como);
    }

    get enLaBarra(): number {
        return Math.min(this.como.pgMaximos, Math.max(0, this.como.pg));
    }

    get resto(): string {
        return [this.como.noLetal > 0 ? `No letal ${this.como.noLetal}` : '', this.como.temporales > 0 ? `+${this.como.temporales} temporales` : ''].filter(Boolean).join(' · ');
    }
}
