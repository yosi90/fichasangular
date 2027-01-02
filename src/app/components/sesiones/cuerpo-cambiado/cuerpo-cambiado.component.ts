import { Component, EventEmitter, Input, Output } from '@angular/core';
import { unirLista } from 'src/app/components/detalles/ficha/ficha';
import { LoQueHaCambiadoComponent } from 'src/app/components/sesiones/lo-que-ha-cambiado/lo-que-ha-cambiado.component';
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
    imports: [LoQueHaCambiadoComponent],
    template: `<app-lo-que-ha-cambiado [titulo]="cambio.era.nombre + ' → ' + cambio.raza.nombre" [lineas]="lineas" (entendido)="entendido.emit()"></app-lo-que-ha-cambiado>`,
    styles: ':host\n    width: 100%',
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
