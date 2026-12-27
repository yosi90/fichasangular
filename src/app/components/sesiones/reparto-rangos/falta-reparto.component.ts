import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { PiezasComunesModule } from 'src/app/components/piezas-comunes.module';
import type { FaltaPaso } from 'src/app/components/nuevo-personaje/marco/creacion-falta.component';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { faltaDelReparto } from 'src/app/services/utils/falta-habilidades';

/** Por qué no se puede cerrar todavía el reparto de `app-reparto-rangos`, junto al botón que lo cierra en cada pantalla. */
@Component({
    selector: 'app-falta-reparto',
    standalone: true,
    imports: [CommonModule, PiezasComunesModule],
    template: `<app-creacion-falta *ngIf="falta as f" [falta]="f"></app-creacion-falta>`,
})
export class FaltaRepartoComponent {
    @Input({ required: true }) motor!: NuevoPersonajeService;

    private ultima: FaltaPaso | null = null;

    /** La misma mientras no cambie: el botón que lleva a la fila no se rehace en cada detección. */
    get falta(): FaltaPaso | null {
        const nueva = faltaDelReparto(this.motor.faltaParaCerrarHabilidades(), 'especialidad');
        if (nueva?.texto !== this.ultima?.texto || nueva?.destino !== this.ultima?.destino)
            this.ultima = nueva;
        return this.ultima;
    }
}
