import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DescansoDto } from 'src/app/interfaces/como-esta';
import { ContadorComponent } from './contador.component';

const MAXIMO = { noches: 365, horas: 23 } as const;
/** Una noche, sin nada más: por donde empieza. */
export const UNA_NOCHE: Readonly<DescansoDto> = { noches: 1, diaEntero: false, cuidados: false };

/** Cuánto descansa, uno o el grupo: noches u horas, y cómo. */
@Component({
    selector: 'app-cuanto-descansa',
    template: `
        <div class="cuanto">
            <div class="comercio-conmutador" role="group" aria-label="Cuánto">
                <button type="button" [attr.aria-pressed]="en === 'noches'" (click)="elegir('noches')">Noches</button>
                <button type="button" [attr.aria-pressed]="en === 'horas'" (click)="elegir('horas')">Horas</button>
            </div>
            <app-contador [de]="en" [minimo]="1" [maximo]="maximo[en]" [(valor)]="cuantas" (valorChange)="avisar()"></app-contador>
        </div>
        @if (en === 'noches' || lanza) {
            <div class="cuanto__casillas">
                @if (en === 'noches') {
                    <label class="comercio-interruptor"><input type="checkbox" role="switch" [checked]="diaEntero" (change)="diaEntero = $any($event.target).checked; avisar()">{{varios ? 'Guardan' : 'Guarda'}} cama también de día</label>
                    <label class="comercio-interruptor"><input type="checkbox" role="switch" [checked]="cuidados" (change)="cuidados = $any($event.target).checked; avisar()">{{varios ? 'Los' : 'Lo'}} cuidan con Sanar</label>
                } @else {
                    <label class="comercio-interruptor"><input type="checkbox" role="switch" [checked]="recuperaConjuros" (change)="recuperaConjuros = $any($event.target).checked; avisar()">{{varios ? 'Recuperan' : 'Recupera'}} sus conjuros</label>
                }
            </div>
        }`,
    styleUrls: ['./cuanto-descansa.component.sass'],
    imports: [ContadorComponent],
})
export class CuantoDescansaComponent {
    /** Si lanza conjuros: con unas horas, puede recuperarlos o no. */
    @Input() lanza = false;
    /** Descansa el grupo. */
    @Input() varios = false;
    @Output() readonly cambia = new EventEmitter<DescansoDto>();

    readonly maximo = MAXIMO;
    en: 'noches' | 'horas' = 'noches';
    cuantas = 1;
    diaEntero = false;
    cuidados = false;
    recuperaConjuros = false;

    elegir(en: 'noches' | 'horas'): void {
        if (this.en === en)
            return;
        this.en = en;
        this.cuantas = en === 'noches' ? 1 : 8;
        this.avisar();
    }

    avisar(): void {
        this.cambia.emit(this.en === 'noches' ? { noches: this.cuantas, diaEntero: this.diaEntero, cuidados: this.cuidados }
            : { horas: this.cuantas, ...(this.recuperaConjuros ? { recuperaConjuros: true } : {}) });
    }
}
