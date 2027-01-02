import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComoEsta, ComoEstaDto } from 'src/app/interfaces/como-esta';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { ChipDeEstado, chipsDeEstado, nombreDeCaracteristica } from 'src/app/services/utils/como-esta';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { ContadorComponent } from './contador.component';
import { CuantoDuraComponent } from './cuanto-dura.component';

/** Quitar algo de lo que lleva o cambiar cuánto le queda; de una característica o de los niveles negativos, cuántos. */
@Component({
    selector: 'app-cambiar-estado',
    template: `
        <form class="cambiar" [attr.aria-label]="'Quitar o cambiar: ' + chip.texto" (ngSubmit)="guardar()">
            <b class="cambiar__nombre">{{nombre}}</b>
            @if (esDePuntos) {
                <app-contador [de]="nombre" [minimo]="1" [(valor)]="cuantos"></app-contador>
            } @else {
                <app-cuanto-dura etiqueta="Le queda" [(segundos)]="segundos"></app-cuanto-dura>
            }
            <div class="cambiar__botones">
                <button type="button" class="como-boton" [disabled]="cuaderno.guardando" (click)="cancelar()">Cancelar</button>
                <button type="button" class="como-boton" [disabled]="cuaderno.guardando" (click)="quitar()">Quitar</button>
                <button type="submit" class="como-boton como-boton--principal" [disabled]="!puede">Cambiar</button>
            </div>
        </form>
        <app-aviso-de-apunte [cuaderno]="cuaderno" (repetir)="reintentar()"></app-aviso-de-apunte>`,
    styleUrls: ['./cambiar-estado.component.sass'],
    imports: [FormsModule, AvisoDeApunteComponent, ContadorComponent, CuantoDuraComponent],
})
export class CambiarEstadoComponent implements OnInit {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input({ required: true }) chip!: ChipDeEstado;
    @Output() readonly cerrado = new EventEmitter<void>();

    segundos: number | null | undefined = null;
    cuantos = 0;

    ngOnInit(): void {
        this.cuaderno.limpiar();
        this.segundos = this.chip.quedanSegundos;
        this.cuantos = this.chip.cuantos;
    }

    get esDePuntos(): boolean {
        return this.chip.cuantos > 0;
    }

    get nombre(): string {
        const { tipo, cual, texto } = this.chip;
        if (tipo === 'nivelesNegativos')
            return 'Niveles negativos';
        if (tipo === 'caracteristicasDanadas' || tipo === 'caracteristicasConsumidas')
            return `${nombreDeCaracteristica(`${cual}`)} ${tipo === 'caracteristicasDanadas' ? 'dañada' : 'consumida'}`;
        return texto;
    }

    get puede(): boolean {
        return !this.cuaderno.guardando && (this.esDePuntos ? this.cuantos !== this.chip.cuantos : this.segundos !== undefined && this.segundos !== this.chip.quedanSegundos);
    }

    guardar(): Promise<void> {
        return this.puede ? this.mandar((como) => this.cambiado(como, false)) : Promise.resolve();
    }

    quitar(): Promise<void> {
        return this.mandar((como) => this.cambiado(como, true));
    }

    async reintentar(): Promise<void> {
        if (await this.cuaderno.reintentar() === 'hecho')
            this.cerrado.emit();
    }

    cancelar(): void {
        this.cuaderno.limpiar();
        this.cerrado.emit();
    }

    private async mandar(comoEsta: (como: ComoEsta) => ComoEstaDto | null): Promise<void> {
        if (await this.cuaderno.apuntar(comoEsta) === 'hecho')
            this.cerrado.emit();
    }

    /** La lista entera con esto cambiado o sin esto; `null`, si ya no lo lleva. */
    private cambiado(como: ComoEsta, fuera: boolean): ComoEstaDto | null {
        const { tipo, cual, texto } = this.chip;
        if (tipo === 'nivelesNegativos')
            return { nivelesNegativos: fuera ? 0 : this.cuantos };
        if (tipo === 'caracteristicasDanadas' || tipo === 'caracteristicasConsumidas') {
            const { [cual]: _eran, ...resto } = como[tipo];
            return { [tipo]: fuera ? resto : { ...resto, [cual]: this.cuantos } };
        }
        // Por su nombre, por si la lista ha cambiado de orden mientras tanto.
        const suyos = chipsDeEstado(como).filter((c) => c.tipo === tipo && c.texto === texto);
        const sitio = suyos.find((c) => c.cual === cual) ?? suyos[0];
        if (!sitio)
            return null;
        const con = <T extends { quedanSegundos: number | null; }>(lista: readonly T[]): T[] =>
            lista.flatMap((x, i) => i !== sitio.cual ? [x] : fuera ? [] : [{ ...x, quedanSegundos: this.segundos ?? null }]);
        switch (tipo) {
            case 'estados': return { estados: con(como.estados).map(({ estado, quedanSegundos, de }) => ({ estado, quedanSegundos, de })) };
            case 'encima': return { encima: con(como.encima).map(({ id, quedanSegundos }) => ({ id, quedanSegundos })) };
            case 'pendiente': return { pendiente: con(como.pendiente).map(({ id, quedanSegundos }) => ({ id, quedanSegundos })) };
            case 'otros': return { otros: con(como.otros) };
        }
    }
}
