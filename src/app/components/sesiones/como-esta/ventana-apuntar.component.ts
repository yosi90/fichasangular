import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { abrirDialogo, cerrarDialogo, recordarFoco } from 'src/app/services/utils/dialogo';

let siguienteId = 0;

/**
 * La ventana de lo que se apunta de un personaje (descansar, los conjuros que prepara, apuntar a varios): un `<dialog>` con su
 * título, lo de dentro y, en `[pie]`, sus botones. En el móvil sale de abajo.
 */
@Component({
    selector: 'app-ventana-apuntar',
    template: `
        <dialog #dialogo class="formulario" [style.width]="'min(' + ancho + 'px, calc(100vw - 24px))'" [attr.aria-labelledby]="idTitulo"
            (close)="alCerrarse()" (keydown.escape)="$event.stopPropagation()" (cancel)="ocupada && $event.preventDefault()">
            <div class="formulario__marco">
                <header class="formulario__cabecera">
                    <h2 class="formulario__titulo" [id]="idTitulo">{{titulo}}</h2>
                    <button type="button" class="formulario__cerrar" aria-label="Cerrar" [disabled]="ocupada" (click)="cerrar()"><mat-icon data-icono="accion">close</mat-icon></button>
                </header>
                <div class="formulario__cuerpo"><ng-content></ng-content></div>
                <footer class="formulario__pie"><ng-content select="[pie]"></ng-content></footer>
            </div>
        </dialog>`,
    styleUrls: ['../../comercio/poblacion-formulario/poblacion-formulario.component.sass', './ventana-apuntar.component.sass'],
    imports: [MatIconModule],
})
export class VentanaApuntarComponent implements AfterViewInit {
    @Input({ required: true }) titulo = '';
    @Input() ancho = 480;
    /** Mientras se guarda, no se cierra. */
    @Input() ocupada = false;
    @Output() readonly cerrada = new EventEmitter<void>();
    @ViewChild('dialogo', { static: true }) private dialogo!: ElementRef<HTMLDialogElement>;

    readonly idTitulo = `ventana-apuntar-${++siguienteId}`;
    private readonly devolverFoco = recordarFoco();

    ngAfterViewInit(): void {
        abrirDialogo(this.dialogo.nativeElement);
    }

    cerrar(): void {
        cerrarDialogo(this.dialogo.nativeElement, () => this.alCerrarse());
    }

    alCerrarse(): void {
        this.devolverFoco();
        this.cerrada.emit();
    }
}
