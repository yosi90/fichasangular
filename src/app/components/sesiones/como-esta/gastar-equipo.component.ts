import { Component, Input } from '@angular/core';
import { NoGastado } from 'src/app/interfaces/como-esta';
import { PersonajeEquipoPiezaDto } from 'src/app/interfaces/personajes-api';
import { CuadernoComoEsta } from 'src/app/services/cuaderno-como-esta';
import { formatoNumero, textoCargas } from 'src/app/services/utils/equipo-texto';
import { AvisoDeApunteComponent } from './aviso-de-apunte.component';

const POR_QUE_NO: Record<string, string> = {
    ya_no_esta: 'Ya no le queda ninguna', no_quedan_tantas: 'Ya no le quedan tantas', no_se_gasta: 'No se gasta al usarla',
};

/** Una pieza que se consume: lo que le queda y el botón que la gasta. */
interface FilaDePieza {
    id: number;
    nombre: string;
    queda: string;
    boton: string;
    /** Por qué no se ha podido gastar. */
    motivo: string;
    sePuede: boolean;
}

/** Lo que se consume de su equipo: las cargas de una varita, una poción, la munición. Se deshace, no se recupera. */
@Component({
    selector: 'app-gastar-equipo',
    template: `
        @if (filas.length > 0) {
            <section class="comercio-tarjeta equipo" aria-label="Equipo que se gasta">
                <h2 class="comercio-titulo">Equipo que se gasta</h2>
                <ul>
                    @for (f of filas; track f.id) {
                        <li>
                            <span class="equipo__nombre">{{f.nombre}} @if (f.motivo) { <small role="status">{{f.motivo}}</small> }</span>
                            <span class="equipo__queda">{{f.queda}}</span>
                            @if (gasta) {
                                <button type="button" class="como-boton" [attr.aria-label]="f.boton + ': ' + f.nombre" [disabled]="!f.sePuede || cuaderno.guardando" (click)="gastar(f)">{{f.boton}}</button>
                            }
                        </li>
                    }
                </ul>
                @if (gasta) {
                    <app-aviso-de-apunte [cuaderno]="cuaderno" [suyo]="tocado" (repetir)="cuaderno.reintentar()"></app-aviso-de-apunte>
                }
            </section>
        }`,
    styleUrls: ['./gastar-equipo.component.sass'],
    imports: [AvisoDeApunteComponent],
})
export class GastarEquipoComponent {
    @Input({ required: true }) cuaderno!: CuadernoComoEsta;
    @Input() puede = false;
    @Input() equipo: PersonajeEquipoPiezaDto[] = [];
    tocado = false;

    get gasta(): boolean {
        return this.puede && this.cuaderno.puedeGastar;
    }

    get filas(): FilaDePieza[] {
        const noGastados = this.cuaderno.noGastados;
        // Un tomo da algo para siempre y a veces pide una condición: se usa desde la sesión.
        const suyas = this.equipo.filter((p) => p.consumo && p.consumo.como !== 'efecto' && !p.encargo).map((p): FilaDePieza => {
            const cargas = p.consumo!.como === 'cargas' ? p.consumo!.cargas ?? 0 : null;
            return {
                id: p.id, nombre: p.nombre, queda: cargas === null ? formatoNumero(p.cantidad) : textoCargas(cargas),
                boton: cargas !== null || p.tipo === 'municion' ? 'Gastar' : 'Usar', motivo: this.motivo(noGastados.find((n) => n.idPersonajeEquipo === p.id)),
                sePuede: (cargas ?? p.cantidad) > 0,
            };
        });
        const yaNoEstan = noGastados.filter((n) => !suyas.some((f) => f.id === n.idPersonajeEquipo))
            .map((n): FilaDePieza => ({ id: n.idPersonajeEquipo, nombre: n.nombre, queda: '0', boton: 'Usar', motivo: this.motivo(n), sePuede: false }));
        return [...suyas, ...yaNoEstan];
    }

    private motivo(no: NoGastado | undefined): string {
        return no ? POR_QUE_NO[no.motivo] ?? 'No se ha podido gastar' : '';
    }

    async gastar(pieza: FilaDePieza): Promise<void> {
        this.tocado = true;
        await this.cuaderno.apuntar(() => ({ objetos: [{ idPersonajeEquipo: pieza.id, nombre: pieza.nombre, cantidad: 1 }] }));
    }
}
