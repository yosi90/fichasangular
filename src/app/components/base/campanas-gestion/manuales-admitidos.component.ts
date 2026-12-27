import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { firstValueFrom, take } from 'rxjs';
import { Manual } from 'src/app/interfaces/manual';
import { ManualService } from 'src/app/services/manual.service';
import { normalizarManualesAdmitidos } from 'src/app/services/utils/manuales-campana';
import { toInt } from 'src/app/services/utils/normalizacion';
import { porNombre } from 'src/app/services/utils/orden-texto';

/** Los manuales de los que puede salir lo de los personajes de una campaña: sin ninguno elegido (`null`), cualquiera. */
@Component({
    selector: 'app-manuales-admitidos',
    template: `
        <div class="manuales" role="group" aria-labelledby="manuales-admitidos">
            <span class="manuales__etiqueta" id="manuales-admitidos">Manuales</span>
            <div class="manuales__elegidos">
                @for (manual of suyos; track manual.Id) {
                    <span class="manuales__chip">
                        {{manual.Nombre}}
                        @if (!desactivado) {
                            <button type="button" [attr.aria-label]="'Quitar ' + manual.Nombre" (click)="quitar(manual.Id)">
                                <mat-icon aria-hidden="true">close</mat-icon>
                            </button>
                        }
                    </span>
                }
                @if (error) {
                    <span class="manuales__error" role="alert">No se han podido cargar los manuales.</span>
                    <button type="button" class="manuales__anadir" (click)="cargar()">Reintentar</button>
                } @else {
                    <select #nuevo class="manuales__anadir" aria-label="Añadir un manual" [disabled]="desactivado || manuales.length < 1" (change)="anadir(nuevo)">
                        <option value="">{{elegidos.length > 0 ? 'Añadir…' : 'Cualquiera'}}</option>
                        @for (manual of libres; track manual.Id) { <option [value]="manual.Id">{{manual.Nombre}}</option> }
                    </select>
                }
            </div>
        </div>`,
    styleUrls: ['./manuales-admitidos.component.sass'],
    standalone: false
})
export class ManualesAdmitidosComponent implements OnInit {
    @Input() elegidos: readonly number[] = [];
    @Input() desactivado = false;
    @Output() readonly elegidosChange = new EventEmitter<number[] | null>();

    manuales: Manual[] = [];
    error = false;

    constructor(private manualSvc: ManualService) { }

    ngOnInit(): void {
        void this.cargar();
    }

    async cargar(): Promise<void> {
        this.error = false;
        try {
            this.manuales = (await firstValueFrom(this.manualSvc.getManuales().pipe(take(1)))).filter((manual) => manual.Id > 0).sort(porNombre);
        } catch {
            this.error = true;
        }
    }

    get suyos(): Manual[] {
        return this.manuales.filter((manual) => this.elegidos.includes(manual.Id));
    }

    get libres(): Manual[] {
        return this.manuales.filter((manual) => !this.elegidos.includes(manual.Id));
    }

    anadir(lista: HTMLSelectElement): void {
        const id = toInt(lista.value);
        lista.value = '';
        if (id > 0)
            this.elegidosChange.emit(normalizarManualesAdmitidos([...this.elegidos, id]));
    }

    quitar(id: number): void {
        this.elegidosChange.emit(normalizarManualesAdmitidos(this.elegidos.filter((suyo) => suyo !== id)));
    }
}
