import { Component, Input, OnChanges } from '@angular/core';
import { CampaignCreationPolicy } from 'src/app/interfaces/campaign-management';
import { ReglasDeLaCampana, reglasDeLaCampana } from 'src/app/services/utils/reglas-de-la-campana';

/**
 * Las reglas con las que se crea en una campaña: antes de empezar (con [tarjetas], cada parte en la suya) y en «Reglas»
 * de los pasos. Lo que se proyecta va tras lo que no se puede usar.
 */
@Component({
    selector: 'app-reglas-campana',
    template: `
        <section [class.ficha-tarjeta]="tarjetas" class="reglas-campana__parte" aria-labelledby="reglas-campana-titulo" *ngIf="tarjetas || reglas.limites.length > 0">
            <h2 class="reglas-campana__titulo" id="reglas-campana-titulo" *ngIf="tarjetas">Las reglas de la campaña</h2>
            <dl class="reglas-campana__limites" *ngIf="reglas.limites.length > 0; else sinLimites">
                <div class="reglas-campana__limite" *ngFor="let regla of reglas.limites">
                    <dt>{{regla.nombre}}</dt>
                    <dd>{{regla.valor}}</dd>
                </div>
            </dl>
            <ng-template #sinLimites><p class="reglas-campana__nada">Sin límites</p></ng-template>
        </section>
        <div class="reglas-campana__lado">
            <section [class.ficha-tarjeta]="tarjetas" class="reglas-campana__parte" aria-labelledby="reglas-campana-prohibido" *ngIf="reglas.prohibido.length > 0">
                <h2 class="reglas-campana__titulo" id="reglas-campana-prohibido">No se puede usar</h2>
                <ul class="reglas-campana__prohibido">
                    <li *ngFor="let nombre of reglas.prohibido">{{nombre}}</li>
                </ul>
            </section>
            <p class="reglas-campana__nada" *ngIf="!tarjetas && reglas.limites.length < 1 && reglas.prohibido.length < 1">Sin límites</p>
            <ng-content></ng-content>
        </div>`,
    styleUrls: ['./reglas-campana.component.sass'],
    host: { '[class.reglas-campana--tarjetas]': 'tarjetas' },
    standalone: false
})
export class ReglasCampanaComponent implements OnChanges {
    @Input() politica: Partial<CampaignCreationPolicy> | null | undefined = null;
    @Input() tarjetas = false;

    reglas: ReglasDeLaCampana = { limites: [], prohibido: [] };

    ngOnChanges(): void {
        this.reglas = reglasDeLaCampana(this.politica);
    }
}
