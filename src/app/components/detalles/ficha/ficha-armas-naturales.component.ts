import { Component, Input } from '@angular/core';
import { ArmaNatural, ArmaNaturalPlantilla } from 'src/app/interfaces/arma-natural';

/**
 * Las armas naturales de una raza, una plantilla o un monstruo como dato, una por línea con la frase de la API («2 garras
 * 1d4», «Mordisco 1d6 (ataque secundario)», «Golpetazo (si no tiene ya)»). Va dentro de una `<app-ficha-seccion>` (la
 * que proyecta `<app-ficha-cuerpo>`); sin datos, la pantalla pinta en su lugar la sección con el texto de siempre. El
 * arma de una plantilla que trae su daño en cada tamaño (`Danos_por_tamano`, API 1.29.0: el golpetazo del perdido) lo
 * lleva detrás, en pequeño («Menudo 1d2, Pequeño 1d3, Mediano 1d4…»).
 */
@Component({
    selector: 'app-ficha-armas-naturales',
    template: `
        <ul class="ficha-lista">
            <li class="ficha-lista__item" *ngFor="let arma of armas; trackBy: trackByArma">
                <span>{{arma.Texto}}<span class="ficha-dato__detalle" *ngIf="danosPorTamano(arma) as danos">: {{danos}}</span></span>
            </li>
        </ul>`,
    standalone: false
})
export class FichaArmasNaturalesComponent {
    @Input() armas: readonly ArmaNatural[] = [];

    /** Su daño en cada tamaño, en una línea («Menudo 1d2, Pequeño 1d3»); vacío si va por la tabla estándar. */
    danosPorTamano(arma: ArmaNatural): string {
        return ((arma as ArmaNaturalPlantilla).Danos_por_tamano ?? [])
            .map((d) => `${d.Tamano} ${d.Dano}`.trim())
            .join(', ');
    }

    trackByArma(indice: number, arma: ArmaNatural): string {
        return `${arma.Id_arma_natural}-${indice}`;
    }
}
