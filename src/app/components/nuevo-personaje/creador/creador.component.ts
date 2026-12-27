import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import type { TabControlComponent } from 'src/app/components/base/tab-control/tab-control.component';
import { CreacionAbiertaService } from 'src/app/services/creacion-abierta.service';
import { CreadorEnCampanaService } from 'src/app/services/creador-en-campana/creador-en-campana.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { CreacionModule } from '../creacion.module';

/** Lo que hay en la pestaña «Nuevo personaje», con el motor de la creación. Solo lo usa `CreadorDiferidoComponent`, que lo carga aparte. */
@Component({
    selector: 'app-creador',
    standalone: true,
    imports: [CommonModule, CreacionModule],
    templateUrl: './creador.component.html',
    styles: ':host\n    display: contents',
})
export class CreadorComponent {
    /** Las pestañas donde está: abren los detalles que pide el creador y lo cierran. */
    @Input({ required: true }) pestanas!: TabControlComponent;

    constructor(readonly enCampana: CreadorEnCampanaService, abierta: CreacionAbiertaService, motor: NuevoPersonajeService) {
        // Antes de que se cree lo de dentro, que al empezar toma el inicio pedido.
        abierta.conectar(motor);
    }
}
