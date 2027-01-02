import { Directive, EventEmitter, Input, Output } from '@angular/core';
import { ComoEsta, ComoEstaDto } from 'src/app/interfaces/como-esta';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';

/** Lo común de un formulario que apunta algo de cómo está: se cierra al apuntarlo, también al reintentarlo, o al cancelar. */
@Directive()
export abstract class FormularioDeApunte {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Output() readonly cerrado = new EventEmitter<void>();

    async reintentar(): Promise<void> {
        if (await this.cuaderno.reintentar() === 'hecho')
            this.cerrado.emit();
    }

    cancelar(): void {
        this.cuaderno.limpiar();
        this.cerrado.emit();
    }

    protected async mandar(comoEsta: (como: ComoEsta) => ComoEstaDto | null, concepto = ''): Promise<void> {
        if (await this.cuaderno.apuntar(comoEsta, concepto) === 'hecho')
            this.cerrado.emit();
    }
}
