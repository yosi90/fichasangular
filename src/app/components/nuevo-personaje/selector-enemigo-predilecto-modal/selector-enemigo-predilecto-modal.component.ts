import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { EnemigoPredilectoDetalle } from 'src/app/interfaces/enemigo-predilecto-detalle';
import { EnemigoPredilectoSeleccion } from 'src/app/interfaces/enemigo-predilecto-seleccion';
import { PASO_DE_ENEMIGO, pasoDe } from 'src/app/services/utils/enemigos-predilectos';
import { normalizarTexto } from 'src/app/services/utils/normalizacion';
import { compararTexto, porNombre } from 'src/app/services/utils/orden-texto';

@Component({
    selector: 'app-selector-enemigo-predilecto-modal',
    templateUrl: './selector-enemigo-predilecto-modal.component.html',
    styleUrls: ['./selector-enemigo-predilecto-modal.component.sass'],
    standalone: false
})
export class SelectorEnemigoPredilectoModalComponent {
    @Input() titulo = 'Seleccionar enemigo predilecto';
    /** `enemigos`: el catálogo, en `nuevo` (los que ya tiene, bloqueados), o los que tiene, en `mas2`. */
    @Input() enemigos: EnemigoPredilectoDetalle[] = [];
    @Input() enemigosYaElegidos: EnemigoPredilectoSeleccion[] = [];
    /** Un enemigo nuevo, a su paso, o un incremento a uno de los que tiene (*Manual del jugador*, pág. 39). */
    @Input() modo: 'nuevo' | 'mas2' = 'nuevo';
    /** El paso de cada enemigo con sus aptitudes (`pasosDeEnemigos`): +3 los de los exploradores elfo, gnomo y kóbold; sin él, +2. */
    @Input() pasos: Record<number, number> = {};

    @Output() confirmar = new EventEmitter<number>();

    idSeleccionado = 0;
    filtroTexto = '';

    get enemigosDisponibles(): EnemigoPredilectoDetalle[] {
        return [...(this.enemigos ?? [])]
            .map((item) => ({
                Id: Number(item?.Id ?? 0),
                Nombre: `${item?.Nombre ?? ''}`.trim(),
            }))
            .filter((item) => Number.isFinite(item.Id) && item.Id > 0 && item.Nombre.length > 0)
            .sort(porNombre);
    }

    get enemigosFiltrados(): EnemigoPredilectoDetalle[] {
        const filtro = normalizarTexto(this.filtroTexto);
        if (filtro.length < 1)
            return this.enemigosDisponibles;

        return this.enemigosDisponibles.filter((enemigo) =>
            normalizarTexto(enemigo?.Nombre ?? '').includes(filtro)
        );
    }

    get enemigosColumnaA(): EnemigoPredilectoDetalle[] {
        return this.enemigosFiltrados.filter((_item, index) => index % 3 === 0);
    }

    get enemigosColumnaB(): EnemigoPredilectoDetalle[] {
        return this.enemigosFiltrados.filter((_item, index) => index % 3 === 1);
    }

    get enemigosColumnaC(): EnemigoPredilectoDetalle[] {
        return this.enemigosFiltrados.filter((_item, index) => index % 3 === 2);
    }

    get previewEnemigos(): EnemigoPredilectoSeleccion[] {
        const base = this.normalizarEnemigosYaElegidos(this.enemigosYaElegidos);
        const seleccionadoId = Number(this.idSeleccionado);
        if (!Number.isFinite(seleccionadoId) || seleccionadoId <= 0)
            return base;

        const enemigoSeleccionado = this.enemigosDisponibles.find((enemigo) => enemigo.Id === seleccionadoId);
        const nombreSeleccionado = `${enemigoSeleccionado?.Nombre ?? ''}`.trim();
        if (nombreSeleccionado.length < 1)
            return base;

        const existente = base.find((item) => Number(item?.id) === seleccionadoId);
        if (!existente) {
            return [
                ...base,
                {
                    id: seleccionadoId,
                    nombre: nombreSeleccionado,
                    bono: this.pasoDe(seleccionadoId),
                    veces: 1,
                }
            ].sort((a, b) => compararTexto(a.nombre, b.nombre));
        }

        return base
            .map((item) => {
                if (Number(item?.id) !== seleccionadoId)
                    return item;
                return {
                    ...item,
                    nombre: nombreSeleccionado,
                    bono: this.pasoDe(seleccionadoId) * (Math.max(0, Number(item?.veces ?? 0)) + 1),
                    veces: Math.max(0, Number(item?.veces ?? 0)) + 1,
                };
            })
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }

    get subtitulo(): string {
        const otros = [...new Set(this.enemigosDisponibles.map((e) => this.pasoDe(e.Id)).filter((p) => p !== PASO_DE_ENEMIGO))]
            .sort((a, b) => a - b);
        const deSuAptitud = otros.length > 0 ? ` (+${otros.join(' o +')} los de su aptitud)` : '';
        return this.modo === 'mas2' ? `Sube +2 a uno de los que tiene${deSuAptitud}` : `Uno nuevo, a +2${deSuAptitud}`;
    }

    /** Lo que sube cada incremento contra ese enemigo: +2, o el paso de su aptitud. */
    pasoDe(id: number): number {
        return pasoDe(this.pasos, Number(id));
    }

    /** La nota de la opción de un enemigo con otro paso (su aptitud racial). */
    notaDePaso(id: number): string | null {
        const paso = this.pasoDe(id);
        return paso !== PASO_DE_ENEMIGO ? `+${paso} por su aptitud` : null;
    }

    get textoConfirmar(): string {
        return this.modo === 'mas2' ? `Confirmar +${this.pasoDe(this.idSeleccionado)}` : 'Confirmar enemigo';
    }

    get puedeConfirmar(): boolean {
        const id = Number(this.idSeleccionado);
        return this.enemigosDisponibles.some((enemigo) => enemigo.Id === id) && !this.yaLoTiene(id);
    }

    /** En `nuevo`, si ya es uno de sus enemigos (no se puede elegir otra vez como nuevo). */
    yaLoTiene(id: number): boolean {
        return this.modo === 'nuevo' && this.normalizarEnemigosYaElegidos(this.enemigosYaElegidos).some((e) => e.id === Number(id));
    }

    onSeleccionar(id: number): void {
        const parsed = Number(id);
        if (!Number.isFinite(parsed) || parsed <= 0 || this.yaLoTiene(parsed))
            return;
        this.idSeleccionado = parsed;
    }

    onConfirmar(): void {
        if (!this.puedeConfirmar)
            return;
        this.confirmar.emit(Number(this.idSeleccionado));
    }

    onSeleccionarFilaTeclado(id: number, event: Event): void {
        event.preventDefault();
        this.onSeleccionar(id);
    }

    esSeleccionado(id: number): boolean {
        return Number(this.idSeleccionado) === Number(id);
    }

    trackByEnemigoId(_index: number, item: EnemigoPredilectoDetalle): number {
        return Number(item?.Id ?? 0);
    }

    trackByPreviewEnemigoId(_index: number, item: EnemigoPredilectoSeleccion): number {
        return Number(item?.id ?? 0);
    }

    @HostListener('document:keydown.enter', ['$event'])
    onEnter(event: KeyboardEvent): void {
        if (event.repeat || this.esElementoInteractivo(event.target as HTMLElement | null))
            return;
        if (!this.puedeConfirmar)
            return;

        event.preventDefault();
        this.onConfirmar();
    }

    private esElementoInteractivo(target: HTMLElement | null): boolean {
        if (!target)
            return false;
        if (target.isContentEditable)
            return true;
        const selector = 'input, textarea, select, button, a, [role="button"], [role="checkbox"], [role="option"], [role="listbox"], [role="menuitem"], .cdk-overlay-pane';
        return !!target.closest(selector);
    }

    private normalizarEnemigosYaElegidos(value: EnemigoPredilectoSeleccion[] | null | undefined): EnemigoPredilectoSeleccion[] {
        const lista = Array.isArray(value) ? value : [];
        return lista
            .map((item) => ({
                id: Number(item?.id ?? 0),
                nombre: `${item?.nombre ?? ''}`.trim(),
                bono: Math.max(0, Number(item?.bono ?? 0)),
                veces: Math.max(0, Number(item?.veces ?? 0)),
            }))
            .filter((item) => Number.isFinite(item.id) && item.id > 0 && item.nombre.length > 0 && item.bono > 0)
            .sort((a, b) => compararTexto(a.nombre, b.nombre));
    }
}
