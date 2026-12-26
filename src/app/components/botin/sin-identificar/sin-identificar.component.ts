import { AfterViewInit, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ConjuroQueIdentifica, ObjetoSinIdentificar } from 'src/app/interfaces/botin';
import { NavegacionRolService, abrirReferencia } from 'src/app/services/navegacion-rol.service';
import { nombreDelBotin, textoComoSeIdentifica } from 'src/app/services/utils/botin-texto';
import { abrirDialogo, cerrarDialogo } from 'src/app/services/utils/dialogo';

/**
 * Algo que un personaje lleva sin saber qué es, abierto desde su equipo (lienzo «Rol: tesoros del grupo»): dónde salió y cómo se
 * identifica. Se carga con `ngComponentOutlet`: lo que hace se le da con funciones.
 */
@Component({
    selector: 'app-sin-identificar',
    templateUrl: './sin-identificar.component.html',
    styleUrls: ['../../comercio/poblacion-formulario/poblacion-formulario.component.sass', './sin-identificar.component.sass'],
    imports: [MatButtonModule, MatIconModule],
})
export class SinIdentificarComponent implements AfterViewInit {
    @Input({ required: true }) objeto!: ObjetoSinIdentificar;
    @Input() conjuros: ConjuroQueIdentifica[] = [];
    /** Lo deja otra vez en el botín del grupo; sin ella, solo se mira. */
    @Input() alDevolver: ((objeto: ObjetoSinIdentificar) => void) | null = null;
    @Input({ required: true }) alCerrar!: () => void;
    @ViewChild('dialogo', { static: true }) dialogo!: ElementRef<HTMLDialogElement>;

    readonly nombreDelBotin = nombreDelBotin;
    readonly textoComoSeIdentifica = textoComoSeIdentifica;

    constructor(private navegacion: NavegacionRolService) { }

    ngAfterViewInit(): void {
        abrirDialogo(this.dialogo.nativeElement);
    }

    verConjuro({ idConjuro, nombre }: ConjuroQueIdentifica): void {
        this.cerrar();
        abrirReferencia(this.navegacion, 'conjuro', { Id: idConjuro, Nombre: nombre });
    }

    devolver(): void {
        this.cerrar();
        this.alDevolver?.(this.objeto);
    }

    cerrar(): void {
        cerrarDialogo(this.dialogo.nativeElement, this.alCerrar);
    }
}
