import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { CambioDeCuerpo, CambioDeEspecie, CosteCobrado } from 'src/app/interfaces/sesiones';
import { textoPrecio } from 'src/app/services/utils/equipo-texto';
import { formatoPx } from 'src/app/services/utils/sesiones-texto';

/** Lo que dice la API que ha cambiado con el cuerpo: al volver a la vida en otro, al cambiar de especie o al adquirir sobre él una raza mutada. */
export type CuerpoCambiado = Pick<CambioDeCuerpo, 'raza' | 'era' | 'nepAntes' | 'nepDespues' | 'dotesSinPrerrequisitos'>
    & Partial<Pick<CambioDeCuerpo, 'plantillasPerdidas' | 'avisos'>> & Partial<Pick<CambioDeEspecie, 'porElegir' | 'pxAntes' | 'pxDespues'>>
    & { coste?: CosteCobrado & { niveles?: number; } | null; };

/** Lo que ha cambiado, una línea por cosa. */
export function loQueHaCambiado(c: CuerpoCambiado): string[] {
    const coste = c.coste;
    const porElegir = [
        ...(c.porElegir?.dotes ? [`${c.porElegir.dotes} ${c.porElegir.dotes === 1 ? 'dote' : 'dotes'}`] : []),
        ...(c.porElegir?.puntosDeHabilidad ? [`${c.porElegir.puntosDeHabilidad} ${c.porElegir.puntosDeHabilidad === 1 ? 'punto' : 'puntos'} de habilidad`] : []),
    ];
    return [
        ...(c.nepAntes !== c.nepDespues ? [`NEP ${c.nepAntes} → ${c.nepDespues}`] : []),
        ...((c.pxAntes ?? 0) !== (c.pxDespues ?? 0) ? [`PX ${formatoPx(c.pxAntes!)} → ${formatoPx(c.pxDespues!)}`] : coste && coste.px > 0 ? [`Paga ${formatoPx(coste.px)} PX`] : []),
        ...(coste?.niveles ? [`Ha perdido ${coste.niveles} ${coste.niveles === 1 ? 'nivel' : 'niveles'}`] : []),
        ...(coste && coste.poCoste > 0 && coste.poPagadasPorOtro ? [`Otro paga ${textoPrecio(coste.poCoste)}`] : coste && coste.po > 0 ? [`Paga ${textoPrecio(coste.po)}`] : []),
        ...(c.plantillasPerdidas?.length ? [`Pierde ${c.plantillasPerdidas.join(', ')}`] : []),
        ...(porElegir.length > 0 ? [`Le queda por elegir en su ficha: ${unirLista(porElegir, 'y')}`] : []),
        ...(c.dotesSinPrerrequisitos.length > 0 ? [`Ya no cumple los prerrequisitos de ${c.dotesSinPrerrequisitos.join(', ')}`] : []),
        ...(c.avisos ?? []),
    ];
}

@Component({
    selector: 'app-cuerpo-cambiado',
    imports: [MatButtonModule],
    template: `
        <section class="historial__formulario" aria-label="Lo que ha cambiado">
            <div role="status" class="hecho">
                <span class="historial__titulo">{{cambio.era.nombre}} → {{cambio.raza.nombre}}</span>
                <ul class="historial__eventos">
                    @for (linea of lineas; track $index) {
                        <li>{{linea}}</li>
                    }
                </ul>
            </div>
            <div class="historial__acciones">
                <button type="button" mat-raised-button color="primary" (click)="entendido.emit()">Entendido</button>
            </div>
        </section>`,
    styleUrls: ['../historial-sesiones/historial-sesiones.component.sass', './cuerpo-cambiado.component.sass'],
})
export class CuerpoCambiadoComponent {
    cambio!: CuerpoCambiado;
    lineas: string[] = [];

    @Input({ required: true, alias: 'cambio' }) set elCambio(cambio: CuerpoCambiado) {
        this.cambio = cambio;
        this.lineas = loQueHaCambiado(cambio);
    }

    @Output() readonly entendido = new EventEmitter<void>();
}
