import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CambioDePuntos, ComoEsta } from 'src/app/interfaces/como-esta';
import { Personaje } from 'src/app/interfaces/personaje';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { ChipDeEstado, chipsDeEstado, estaMuerto, ResumenDeGastado, resumenDeGastado, seDesangra } from 'src/app/services/utils/como-esta';
import { recordarFoco } from 'src/app/services/utils/dialogo';
import { VolverALaVidaComponent } from '../volver-a-la-vida/volver-a-la-vida.component';
import { ApuntarEstadosComponent } from './apuntar-estados.component';
import { ApuntarPuntosComponent } from './apuntar-puntos.component';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';
import { CambiarEstadoComponent } from './cambiar-estado.component';
import { DescansarComponent } from './descansar.component';
import { PuntosDeGolpeComponent } from './puntos-de-golpe.component';
import { VentanaApuntarComponent } from './ventana-apuntar.component';

/** El ancho de la franja por debajo del cual lo que se apunta va en una ventana, y no debajo. */
const ESTRECHA = 700;

/** Lo que hay abierto para apuntar. */
type Abierto = { que: 'puntos'; empiezaEn: keyof CambioDePuntos; } | { que: 'estados'; } | { que: 'estado'; chip: ChipDeEstado; };
/** Lo que va siempre en una ventana. */
type Ventana = 'descansar' | 'volver';

/**
 * La franja de cómo está el personaje (diseño «Cómo está el personaje», propuesta A), bajo la cabecera de su ficha: los
 * puntos de golpe, sus estados y lo gastado, y apuntar lo que le pasa sin salir de la pestaña. Solo a quien le llega
 * `comoEsta`; quien no puede apuntar (la campaña archivada) la ve sin botones.
 */
@Component({
    selector: 'app-franja-como-esta',
    templateUrl: './franja-como-esta.component.html',
    styleUrls: ['./franja-como-esta.component.sass'],
    imports: [NgTemplateOutlet, MatIconModule, ApuntarEstadosComponent, ApuntarPuntosComponent, AvisoDeApunteComponent, CambiarEstadoComponent, DescansarComponent,
        PuntosDeGolpeComponent, VentanaApuntarComponent, VolverALaVidaComponent],
})
export class FranjaComoEstaComponent {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() puede = false;
    /** De dónde salen sus puntos de golpe, para quien lo pregunta. */
    @Input() desglose = '';
    /** «7 conjuros»: dónde se ve lo gastado. */
    @Input() alIr: (donde: ResumenDeGastado['donde']) => void = () => undefined;

    /** De quién es: de su ficha salen los conjuros que prepara y el cuerpo en el que vuelve. */
    @Input() pj: Personaje | null = null;

    abierto: Abierto | null = null;
    ventana: Ventana | null = null;
    enVentana = false;
    private devolverFoco: () => void = () => undefined;

    constructor(private host: ElementRef<HTMLElement>) { }

    get como(): ComoEsta {
        return this.cuaderno.como;
    }

    get muerto(): boolean {
        return estaMuerto(this.como);
    }

    get desangrandose(): boolean {
        return seDesangra(this.como);
    }

    get chips(): ChipDeEstado[] {
        return chipsDeEstado(this.como);
    }

    get gastado(): ResumenDeGastado[] {
        return resumenDeGastado(this.como);
    }

    get tituloDeLaVentana(): string {
        return this.abierto?.que === 'puntos' ? 'Apuntar' : this.abierto?.que === 'estado' ? 'Cambiar' : 'Añadir un estado';
    }

    puntos(empiezaEn: keyof CambioDePuntos): void {
        // El mismo botón lo cierra; el otro lo cambia.
        const yaEsta = this.abierto?.que === 'puntos' && this.abierto.empiezaEn === empiezaEn;
        this.abrir(yaEsta ? null : { que: 'puntos', empiezaEn });
    }

    estados(): void {
        this.abrir(this.abierto?.que === 'estados' ? null : { que: 'estados' });
    }

    estado(chip: ChipDeEstado): void {
        this.abrir(this.abierto?.que === 'estado' && this.abierto.chip.id === chip.id ? null : { que: 'estado', chip });
    }

    cerrar(): void {
        if (!this.abierto)
            return;
        this.abierto = null;
        setTimeout(this.devolverFoco);
    }

    descansar(): void {
        this.abierto = null;
        this.ventana = 'descansar';
    }

    async volver(): Promise<void> {
        this.cuaderno.limpiar();
        await this.cuaderno.leerQuienDecide();
        this.ventana = 'volver';
    }

    readonly cerrarVentana = (): void => {
        this.ventana = null;
    };

    async estabilizar(): Promise<void> {
        this.abierto = null;
        await this.cuaderno.apuntar(() => ({ estable: true }));
    }

    private abrir(que: Abierto | null): void {
        if (!que) {
            this.cuaderno.limpiar();
            this.cerrar();
            return;
        }
        this.enVentana = this.host.nativeElement.clientWidth < ESTRECHA;
        this.devolverFoco = recordarFoco();
        // Otro formulario empieza de cero, aunque sea del mismo tipo.
        this.abierto = null;
        setTimeout(() => this.abierto = que);
    }
}
