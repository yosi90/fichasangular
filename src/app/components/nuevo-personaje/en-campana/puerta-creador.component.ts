import { Component } from '@angular/core';
import { PERMISO_DE_LA_AVENTURA } from 'src/app/config/webs-de-yosiftware';
import { CreadorEnCampanaService } from 'src/app/services/creador-en-campana/creador-en-campana.service';

/**
 * Lo que rodea al creador cuando la campaña ya viene elegida (página incrustada en Crónica y enlace normal; lienzo
 * `campanas-cronica-2026-12`): entrar, sus reglas y el permiso antes de la raza, y cómo ha acabado. Mientras se crea no
 * pinta nada.
 */
@Component({
    selector: 'app-puerta-creador',
    templateUrl: './puerta-creador.component.html',
    styleUrls: ['./puerta-creador.component.sass'],
    standalone: false
})
export class PuertaCreadorComponent {
    readonly loQueApunta = PERMISO_DE_LA_AVENTURA;
    acepta = false;
    /** Ha pulsado «Empezar» sin marcar el permiso. */
    faltaElPermiso = false;

    constructor(readonly creador: CreadorEnCampanaService) { }

    get entreComillas(): string {
        return this.creador.nombreCampana ? `«${this.creador.nombreCampana}»` : 'la campaña';
    }

    empezar(): void {
        this.faltaElPermiso = this.creador.webQueDirige !== null && !this.acepta;
        if (!this.faltaElPermiso)
            void this.creador.empezar(this.acepta);
    }
}
