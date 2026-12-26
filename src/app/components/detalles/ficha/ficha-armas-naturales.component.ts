import { Component, Input } from '@angular/core';
import { ArmaNatural, ArmaNaturalPersonaje, ArmaNaturalPlantilla } from 'src/app/interfaces/arma-natural';
import { casosDeLosAtaques, desgloseDelArma, textoAtaqueNatural } from 'src/app/services/utils/equipo-texto';

/**
 * Las armas naturales de una raza, una plantilla o un monstruo como dato, una por línea con la frase de la API («2 garras
 * 1d4», «Mordisco 1d6 (ataque secundario)», «Golpetazo (si no tiene ya)»). Va dentro de una `<app-ficha-seccion>` (la
 * que proyecta `<app-ficha-cuerpo>`); sin datos, la pantalla pinta en su lugar la sección con el texto de siempre. El
 * arma de una plantilla que trae su daño en cada tamaño (`Danos_por_tamano`, API 1.29.0: el golpetazo del perdido) lo
 * lleva detrás, en pequeño («Menudo 1d2, Pequeño 1d3, Mediano 1d4…»). En la ficha de un personaje, cada una con su ataque y su
 * daño (`Ataques`), y de dónde salen al pasar por encima.
 */
@Component({
    selector: 'app-ficha-armas-naturales',
    template: `
        <ul class="ficha-lista">
            <li class="ficha-lista__item" *ngFor="let arma of armas; trackBy: trackByArma">
                <span [matTooltip]="desglose(arma)" [matTooltipDisabled]="!desglose(arma)" matTooltipClass="tt-accent tt-multiline">{{arma.Texto}}<span
                    class="ficha-dato__detalle" *ngIf="danosPorTamano(arma) as danos">: {{danos}}</span><span
                    class="ficha-dato__detalle" *ngIf="ataque(arma) as ataque"> · {{ataque}}</span></span>
                <div class="ficha-dato__detalle" *ngFor="let caso of casos(arma)">{{caso}}</div>
            </li>
        </ul>
        <p class="ficha-dato__detalle" *ngIf="conSusAtaques">Con un arma en la mano, todas son secundarias.</p>`,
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

    /** En la ficha de un personaje, su ataque y su daño con todo sumado («Ataque +9, daño 1d4+3, crítico 20/x2»); en la de su compañero, su crítico. */
    ataque(arma: ArmaNatural): string {
        return arma.Critico ? `Crítico ${arma.Critico}` : textoAtaqueNatural({ Ataques: [], De_toque: false, ...arma });
    }

    /** Lo que solo hacen en un caso, una línea cada cosa. */
    casos(arma: ArmaNatural): string[] {
        return casosDeLosAtaques((arma as ArmaNaturalPersonaje).Ataques ?? []);
    }

    /** De dónde salen, una línea cada uno. */
    desglose(arma: ArmaNatural): string {
        return (arma.Origenes ?? []).join(', ') || desgloseDelArma((arma as ArmaNaturalPersonaje).Ataques);
    }

    get conSusAtaques(): boolean {
        return this.armas.some((arma) => (arma as ArmaNaturalPersonaje).Ataques?.length > 0);
    }

    trackByArma(indice: number, arma: ArmaNatural): string {
        return `${arma.Id_arma_natural}-${indice}`;
    }
}
