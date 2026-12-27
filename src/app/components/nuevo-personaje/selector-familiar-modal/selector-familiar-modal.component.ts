import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { FamiliarMonstruoDetalle } from 'src/app/interfaces/monstruo';
import { claveFamiliar, FamiliarPlantillaId, FamiliarPlantillaOpcion } from 'src/app/services/utils/familiar-reglas';
import { subtituloDelSelectorDeMascota } from 'src/app/services/utils/mascota-cupos';
import { normalizarTexto, toPositiveInt } from 'src/app/services/utils/normalizacion';
import { porNombre } from 'src/app/services/utils/orden-texto';

export interface SelectorFamiliarConfirmacion {
    familiar: FamiliarMonstruoDetalle;
    plantilla: FamiliarPlantillaId;
    nombre: string;
}

export interface SelectorFamiliarBloqueadoItem {
    familiar: FamiliarMonstruoDetalle;
    razones: string[];
    nivelMinimoRequerido: number | null;
}

@Component({
    selector: 'app-selector-familiar-modal',
    templateUrl: './selector-familiar-modal.component.html',
    styleUrls: ['./selector-familiar-modal.component.sass'],
    standalone: false
})
export class SelectorFamiliarModalComponent {
    @Input() titulo = 'Seleccionar familiar';
    @Input() familiaresElegibles: FamiliarMonstruoDetalle[] = [];
    @Input() familiaresBloqueados: SelectorFamiliarBloqueadoItem[] = [];
    @Input() nivelesRequeridos: Record<string, number> = {};
    @Input() familiaresSeleccionados: FamiliarMonstruoDetalle[] = [];
    @Input() plantillaSeleccionada: FamiliarPlantillaId | null = null;
    /** Las pseudoplantillas del filtro, de los datos (`plantillasFamiliarDisponibles`). */
    @Input() plantillasDisponibles: FamiliarPlantillaOpcion[] = [];
    @Input() incluirHomebrew = false;
    /** La marca de lo que su campaña no admite y se puede elegir igualmente; `null`, ninguna. */
    @Input() marcaDe: ((familiar: FamiliarMonstruoDetalle) => string) | null = null;
    @Input() cuposDisponibles = 0;
    /** La cita de la aptitud que da la mascota («(Manual del jugador, pág. 35)»; tanda 8l); vacía sin dato. */
    @Input() cita = '';

    /** Sus cupos y la cita de su aptitud (`subtituloDelSelectorDeMascota`). */
    get subtitulo(): string {
        return subtituloDelSelectorDeMascota(this.cuposDisponibles, this.cita);
    }
    @Input() nombreFamiliar = '';
    /** Por qué la API no ha aceptado el familiar que se mandó (`familiar_no_disponible`, `familiar_no_cuadra`). */
    @Input() errorApi = '';

    @Output() confirmar = new EventEmitter<SelectorFamiliarConfirmacion>();
    @Output() omitir = new EventEmitter<void>();
    @Output() detalle = new EventEmitter<FamiliarMonstruoDetalle>();
    @Output() plantillaChange = new EventEmitter<FamiliarPlantillaId | null>();
    @Output() incluirHomebrewChange = new EventEmitter<boolean>();
    @Output() nombreFamiliarChange = new EventEmitter<string>();

    filtroTexto = '';
    mostrarSoloElegibles = true;
    idFamiliarSeleccionado = 0;
    idPlantillaSeleccionada = 0;

    get familiaresFiltrados(): FamiliarMonstruoDetalle[] {
        const filtro = normalizarTexto(this.filtroTexto);
        const listado = this.familiaresListado;
        if (filtro.length < 1)
            return listado;
        return listado.filter((familiar) =>
            normalizarTexto(familiar?.Nombre ?? '').includes(filtro)
        );
    }

    get cantidadFamiliaresListado(): number {
        return this.familiaresListado.length;
    }

    get familiaresColumnaA(): FamiliarMonstruoDetalle[] {
        return this.familiaresFiltrados.filter((_item, index) => index % 3 === 0);
    }

    get familiaresColumnaB(): FamiliarMonstruoDetalle[] {
        return this.familiaresFiltrados.filter((_item, index) => index % 3 === 1);
    }

    get familiaresColumnaC(): FamiliarMonstruoDetalle[] {
        return this.familiaresFiltrados.filter((_item, index) => index % 3 === 2);
    }

    get puedeConfirmar(): boolean {
        return this.familiaresFiltrados.some((familiar) =>
            this.esSeleccionado(familiar) && this.esFamiliarElegible(familiar)
        );
    }

    get previewFamiliares(): FamiliarMonstruoDetalle[] {
        const base = [...(this.familiaresSeleccionados ?? [])];
        const seleccionado = this.familiaresFiltrados.find((familiar) => this.esSeleccionado(familiar));
        if (!seleccionado)
            return base;
        const existe = base.some((item) =>
            Number(item?.Id_familiar) === Number(seleccionado?.Id_familiar)
            && Number(item?.Plantilla?.Id) === Number(seleccionado?.Plantilla?.Id)
        );
        if (!existe)
            base.push(seleccionado);
        return base.sort(porNombre);
    }

    onSeleccionarFamiliar(familiar: FamiliarMonstruoDetalle): void {
        this.idFamiliarSeleccionado = Number(familiar?.Id_familiar ?? 0);
        this.idPlantillaSeleccionada = Number(familiar?.Plantilla?.Id ?? 0);
    }

    onCambiarPlantilla(value: FamiliarPlantillaId | null): void {
        if (value === null || value === undefined) {
            this.plantillaChange.emit(null);
            this.idFamiliarSeleccionado = 0;
            this.idPlantillaSeleccionada = 0;
            return;
        }
        const plantilla = toPositiveInt(value);
        if (plantilla === null)
            return;
        this.plantillaChange.emit(plantilla);
        this.idFamiliarSeleccionado = 0;
        this.idPlantillaSeleccionada = 0;
    }

    onCambiarHomebrew(value: boolean): void {
        this.incluirHomebrewChange.emit(!!value);
        this.idFamiliarSeleccionado = 0;
        this.idPlantillaSeleccionada = 0;
    }

    onCambiarNombreFamiliar(value: string): void {
        this.nombreFamiliarChange.emit(`${value ?? ''}`);
    }

    onAbrirDetalle(familiar: FamiliarMonstruoDetalle, event?: Event): void {
        event?.stopPropagation();
        this.detalle.emit(familiar);
    }

    onAlternarSoloElegibles(): void {
        this.mostrarSoloElegibles = !this.mostrarSoloElegibles;
        this.idFamiliarSeleccionado = 0;
        this.idPlantillaSeleccionada = 0;
    }

    onConfirmar(): void {
        const familiar = this.familiaresFiltrados.find((item) => this.esSeleccionado(item));
        if (!familiar || !this.esFamiliarElegible(familiar))
            return;
        this.confirmar.emit({
            familiar,
            plantilla: Number(familiar?.Plantilla?.Id ?? 0),
            nombre: `${this.nombreFamiliar ?? ''}`.trim(),
        });
    }

    onOmitir(): void {
        this.omitir.emit();
    }

    esSeleccionado(familiar: FamiliarMonstruoDetalle): boolean {
        return Number(this.idFamiliarSeleccionado) === Number(familiar?.Id_familiar)
            && Number(this.idPlantillaSeleccionada) === Number(familiar?.Plantilla?.Id);
    }

    /** El nombre de la pseudoplantilla del familiar, tal como lo da el contrato. */
    getEtiquetaPlantilla(familiar: FamiliarMonstruoDetalle | null | undefined): string {
        return `${familiar?.Plantilla?.Nombre ?? ''}`.trim();
    }

    esFamiliarElegible(familiar: FamiliarMonstruoDetalle): boolean {
        return (this.familiaresElegibles ?? []).some((item) => this.sonMismoFamiliar(item, familiar));
    }

    getEtiquetaEstado(familiar: FamiliarMonstruoDetalle): string {
        return this.esFamiliarElegible(familiar) ? 'Elegible' : 'Bloqueada';
    }

    getMotivosBloqueo(familiar: FamiliarMonstruoDetalle): string[] {
        const bloqueado = (this.familiaresBloqueados ?? []).find((item) => this.sonMismoFamiliar(item?.familiar, familiar));
        if (!bloqueado)
            return [];
        return Array.from(new Set((bloqueado.razones ?? []).filter((motivo) => `${motivo ?? ''}`.trim().length > 0)));
    }

    getNivelRequerido(familiar: FamiliarMonstruoDetalle): number | null {
        const nivel = Number(this.nivelesRequeridos?.[this.getClaveFamiliar(familiar)] ?? 0);
        if (!Number.isFinite(nivel) || nivel <= 0)
            return null;
        return Math.trunc(nivel);
    }

    /** Qué es el nivel que pide: el del amo, con los niveles de sus clases que dan familiar (el filo aojador, tres menos). */
    getExplicacionNivel(familiar: FamiliarMonstruoDetalle): string {
        const nivel = this.getNivelRequerido(familiar);
        return nivel === null ? '' : `Pide un amo de nivel ${nivel}: se suman los niveles de tus clases que dan familiar, cada una como dice su tabla.`;
    }

    trackByFamiliar(index: number, familiar: FamiliarMonstruoDetalle): string {
        return `${index}:${Number(familiar?.Id_familiar ?? 0)}:${Number(familiar?.Plantilla?.Id ?? 0)}`;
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

    private get familiaresListado(): FamiliarMonstruoDetalle[] {
        const elegibles = [...(this.familiaresElegibles ?? [])];
        if (this.mostrarSoloElegibles)
            return elegibles;
        const dedupe = new Map<string, FamiliarMonstruoDetalle>();
        elegibles.forEach((familiar) => {
            dedupe.set(this.getClaveFamiliar(familiar), familiar);
        });
        (this.familiaresBloqueados ?? []).forEach((item) => {
            const familiar = item?.familiar;
            if (!familiar)
                return;
            const clave = this.getClaveFamiliar(familiar);
            if (!dedupe.has(clave))
                dedupe.set(clave, familiar);
        });
        return Array.from(dedupe.values());
    }

    private getClaveFamiliar(familiar: FamiliarMonstruoDetalle | null | undefined): string {
        return claveFamiliar(familiar);
    }

    private sonMismoFamiliar(a: FamiliarMonstruoDetalle | null | undefined, b: FamiliarMonstruoDetalle | null | undefined): boolean {
        return this.getClaveFamiliar(a) === this.getClaveFamiliar(b);
    }

}
