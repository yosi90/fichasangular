import { Component, Input } from '@angular/core';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { AVarios, Envio } from './a-varios';

/** Lo apuntado a varios que se ha quedado a medias: quién falta y cómo ha quedado cada uno. */
@Component({
    selector: 'app-como-ha-quedado',
    template: `
        <div class="bloque-error comercio-error" role="alert"><span>{{aviso}}</span></div>
        <div>
            @for (e of varios.envios; track e.quien.id) {
                <div class="quedado__linea"><span>{{e.quien.nombre}}
                    @if (e.estado === 'sin_guardar' && porQue(e)) { <small>{{porQue(e)}}</small> }</span>
                    <b>{{e.estado === 'hecho' ? 'Hecho' : 'Sin guardar'}}</b></div>
            }
        </div>`,
    styleUrls: ['./como-ha-quedado.component.sass'],
})
export class ComoHaQuedadoComponent {
    @Input({ required: true }) varios!: AVarios;

    get aviso(): string {
        const quienes = this.varios.faltan.map((e) => e.quien.nombre);
        return `${quienes.length === 1 ? 'Falta' : 'Faltan'} ${unirLista(quienes, 'y')}: no se ha podido guardar.`;
    }

    /** Lo que ha dicho la API o lo que ha cambiado; la falta de conexión ya la dice el aviso. */
    porQue(envio: Envio): string {
        const { cuaderno } = envio.quien;
        return cuaderno.reintentable ? '' : cuaderno.error || cuaderno.aviso;
    }
}
