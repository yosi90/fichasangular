import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QuitarRangosComponent, puntosPorPagar } from 'src/app/components/sesiones/quitar-rangos/quitar-rangos.component';
import { TiradaDeDgsComponent } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { FaltaDelCuerpo, PreguntasDelCuerpo } from './preguntas-del-cuerpo';

/** Lo que la API pide para calcular la ficha con otro cuerpo, cada cosa con su control (`PreguntasDelCuerpo`, que es de quien la usa). */
@Component({
    selector: 'app-preguntas-del-cuerpo',
    imports: [FormsModule, MatButtonModule, MatIconModule, QuitarRangosComponent, TiradaDeDgsComponent],
    templateUrl: './preguntas-del-cuerpo.component.html',
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './preguntas-del-cuerpo.component.sass'],
})
export class PreguntasDelCuerpoComponent {
    @Input({ required: true }) preguntas!: PreguntasDelCuerpo;
    @Input({ required: true }) idPersonaje = 0;
    /** Cuántas veces puede tirar los dados que gana. */
    @Input() tiradasPermitidas = 1;
    @Input() bloqueado = false;

    constructor(private puerta: SubidaNivelPuertaService) { }

    perderNivel(): void {
        this.puerta.solicitar(this.idPersonaje, 'perdida', { causa: 'especie' });
    }

    titulo(falta: FaltaDelCuerpo): string {
        return falta.que === 'niveles' ? `Antes tiene que perder ${falta.niveles} ${falta.niveles === 1 ? 'nivel' : 'niveles'}` : falta.texto;
    }

    puntosQueQuedan(falta: FaltaDelCuerpo): number {
        return puntosPorPagar(this.preguntas.rangos, falta.puntos);
    }
}
