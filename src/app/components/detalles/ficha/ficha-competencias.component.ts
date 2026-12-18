import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CompetenciaDeFicha, CompetenciasDeFicha, FragmentoDeTexto } from 'src/app/services/utils/competencias';

/**
 * Lo de dentro del lateral «Competencias» de una clase, una raza o una aptitud (lienzo «Rol: competencias comunes», D1,
 * aprobado el 2026-12-17), el mismo en los tres: «Armas» y «Armaduras y escudos», con los grupos primero, como texto, y
 * después las piezas, cada una con su enlace a su detalle; en la clase, los extras de cada una entre paréntesis y su
 * detalle en una nota debajo; la familiaridad de la raza, una frase por tipo, con enlaces. Solo sale lo que hay; la
 * pantalla pinta el lateral solo si hay algo (`hayCompetenciasDeFicha`).
 */
@Component({
    selector: 'app-ficha-competencias',
    template: `
        <div class="ficha-grupo" *ngIf="competencias.armas.length > 0">
            <h3 class="ficha-subtitulo">Armas</h3>
            <ng-container *ngTemplateOutlet="lista; context: { $implicit: competencias.armas, tipo: 'arma' }"></ng-container>
        </div>
        <div class="ficha-grupo" *ngIf="competencias.armaduras.length > 0">
            <h3 class="ficha-subtitulo">Armaduras y escudos</h3>
            <ng-container *ngTemplateOutlet="lista; context: { $implicit: competencias.armaduras, tipo: 'armadura' }"></ng-container>
        </div>
        <div class="ficha-grupo" *ngIf="familiaridad.length > 0">
            <h3 class="ficha-subtitulo">Familiaridad con armas</h3>
            <p class="ficha-competencias__frase" *ngFor="let frase of familiaridad"><ng-container *ngFor="let trozo of frase"><button
                type="button" class="ficha-enlace" *ngIf="trozo.idArma; else soloTexto" (click)="arma.emit(trozo.idArma)">{{trozo.texto}}</button><ng-template
                #soloTexto>{{trozo.texto}}</ng-template></ng-container></p>
        </div>

        <ng-template #lista let-items let-tipo="tipo">
            <ul class="ficha-competencias__lista">
                <li *ngFor="let item of items">
                    <button type="button" class="ficha-enlace" *ngIf="item.id; else nombre" (click)="abrir(tipo, item)">{{item.nombre}}</button>
                    <ng-template #nombre>{{item.nombre}}</ng-template>
                    <span class="ficha-nota" *ngIf="item.extras.length > 0"> ({{item.extras.join(', ')}})</span>
                    <span class="ficha-nota ficha-competencias__detalle" *ngIf="item.detalle">{{item.detalle}}</span>
                </li>
            </ul>
        </ng-template>`,
    standalone: false
})
export class FichaCompetenciasComponent {
    @Input() competencias: CompetenciasDeFicha = { armas: [], armaduras: [] };
    /** La familiaridad con armas de la raza (`textoDeArmasComoTipo`). */
    @Input() familiaridad: FragmentoDeTexto[][] = [];
    @Output() arma = new EventEmitter<number>();
    @Output() armadura = new EventEmitter<number>();

    abrir(tipo: 'arma' | 'armadura', item: CompetenciaDeFicha): void {
        if (!item.id)
            return;
        (tipo === 'arma' ? this.arma : this.armadura).emit(item.id);
    }
}
