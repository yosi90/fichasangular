import { Component, Input, OnChanges, Optional } from '@angular/core';
import { Id_nombre } from 'src/app/interfaces/genericas';
import { LanzamientoRaza } from 'src/app/interfaces/raza';
import { abrirReferencia, NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { LanzamientoPintado, pintarLanzamiento } from './lanzamiento';

/**
 * Con qué clase lanza conjuros una raza o un monstruo sin tener niveles de ella: la clase, su nivel, sus listas y dominios y
 * sus conjuros habituales, cada uno con su ficha. Va dentro de una `<app-ficha-lateral>`.
 */
@Component({
    selector: 'app-ficha-lanzamiento',
    templateUrl: './ficha-lanzamiento.component.html',
    styles: [':host\n    display: contents'],
    standalone: false
})
export class FichaLanzamientoComponent implements OnChanges {
    @Input() lanzamiento: LanzamientoRaza | null | undefined = null;
    /** El nivel que se lee en la clase principal, si no es el suyo (una raza por edades). */
    @Input() nivel?: string | null;
    partes: LanzamientoPintado[] = [];

    constructor(@Optional() private navegacion?: NavegacionRolService) { }

    get puedeAbrir(): boolean {
        return !!this.navegacion;
    }

    ngOnChanges(): void {
        this.partes = pintarLanzamiento(this.lanzamiento, this.nivel);
    }

    abrir(tipo: 'clase' | 'conjuro', ref: Id_nombre): void {
        abrirReferencia(this.navegacion, tipo, ref);
    }
}
