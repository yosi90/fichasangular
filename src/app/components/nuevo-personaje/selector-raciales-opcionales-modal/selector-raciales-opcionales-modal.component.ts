import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { RacialDetalle, RacialReferencia } from 'src/app/interfaces/racial';
import {
    ajusteDelRacial, clavesDeLaSeleccion, eleccionesDelGrupo, SeleccionRacialesOpcionales, seleccionDelGrupoEvaluadoValida,
} from 'src/app/services/utils/racial-opcionales';
import { RacialEvaluacionResultado } from 'src/app/services/utils/racial-prerrequisitos';
import { esElementoInteractivoParaEnter } from 'src/app/services/utils/teclado';
import type { FaltaPaso } from '../marco/creacion-falta.component';

export interface GrupoRacialOpcionalModal {
    grupo: number;
    /** Su título («Línea de sangre de titán (mayor), a nivel 13»); sin él, «Grupo de opciones N». */
    titulo?: string;
    /** Cuántos se eligen (las cuatro aptitudes del fey'ri, tanda 8y); uno si no lo dice. */
    elecciones?: number;
    /** Cuántos de los que suben el ajuste de nivel se pueden elegir como mucho; `null`, sin tope. */
    maximoConAjuste?: number | null;
    opciones: {
        clave: string;
        racial: RacialDetalle;
        estado: RacialEvaluacionResultado['estado'];
        razones: string[];
        advertencias: string[];
        /** Cuándo toca esta opción («si adora a un dios bueno»). */
        nota?: string;
    }[];
}

@Component({
    selector: 'app-selector-raciales-opcionales-modal',
    templateUrl: './selector-raciales-opcionales-modal.component.html',
    styleUrls: ['./selector-raciales-opcionales-modal.component.sass'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SelectorRacialesOpcionalesModalComponent implements OnChanges {
    @Input() grupos: GrupoRacialOpcionalModal[] = [];
    @Input() titulo = 'Seleccionar raciales opcionales';
    @Input() razaContextoNombre = '';

    @Output() cerrar = new EventEmitter<void>();
    @Output() confirmar = new EventEmitter<SeleccionRacialesOpcionales>();
    @Output() info = new EventEmitter<void>();
    @Output() verDetalleRacial = new EventEmitter<RacialReferencia>();

    seleccion: SeleccionRacialesOpcionales = {};

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['grupos'])
            this.sanitizarSeleccion();
    }

    get requiereSeleccion(): boolean {
        return this.grupos.length > 0;
    }

    get seleccionCompleta(): boolean {
        return this.grupos.every((grupo) => seleccionDelGrupoEvaluadoValida(grupo, this.seleccion[grupo.grupo]));
    }

    nombreDelGrupo(grupo: GrupoRacialOpcionalModal): string {
        return grupo.titulo || `Grupo de opciones ${grupo.grupo}`;
    }

    /** El primer grupo sin elegir, al que lleva. */
    get falta(): FaltaPaso | null {
        const grupo = this.grupos.find((g) => !seleccionDelGrupoEvaluadoValida(g, this.seleccion[g.grupo]));
        return grupo ? { texto: `Falta elegir: ${this.nombreDelGrupo(grupo)}.`, destino: `raciales-grupo-${grupo.grupo}` } : null;
    }

    get puedeConfirmar(): boolean {
        return !this.requiereSeleccion || this.seleccionCompleta;
    }

    onSeleccionar(grupo: number, clave: string, habilitada: boolean): void {
        if (!habilitada)
            return;
        const datos = this.grupos.find((g) => g.grupo === grupo);
        if (!datos || this.eleccionesDe(datos) <= 1) {
            this.seleccion = { ...this.seleccion, [grupo]: clave };
            return;
        }
        // Un grupo de varias elecciones: marca o desmarca, sin pasar de su número ni de su tope con ajuste.
        const claves = clavesDeLaSeleccion(this.seleccion[grupo]);
        const siguiente = claves.includes(clave)
            ? claves.filter((c) => c !== clave)
            : [...claves, clave];
        if (siguiente.length > claves.length && !this.cabeOtra(datos, clave))
            return;
        this.seleccion = { ...this.seleccion, [grupo]: siguiente };
    }

    esSeleccionada(grupo: number, clave: string): boolean {
        return clavesDeLaSeleccion(this.seleccion[grupo]).includes(`${clave ?? ''}`);
    }

    readonly eleccionesDe = eleccionesDelGrupo;

    /** Lo que se elige en el grupo: «Elige 4; como mucho 1 que sube el ajuste de nivel». Vacío si se elige uno. */
    textoDeLasElecciones(grupo: GrupoRacialOpcionalModal): string {
        const elecciones = this.eleccionesDe(grupo);
        if (elecciones <= 1)
            return '';
        const tope = grupo.maximoConAjuste;
        const conAjuste = tope === null || tope === undefined
            ? ''
            : `; como mucho ${tope} que ${tope === 1 ? 'sube' : 'suben'} el ajuste de nivel`;
        const elegidas = clavesDeLaSeleccion(this.seleccion[grupo.grupo]).length;
        return `Elige ${elecciones}${conAjuste} (${elegidas} de ${elecciones}).`;
    }

    readonly ajusteDeLaOpcion = ajusteDelRacial;

    /** Si aún cabe otra opción en un grupo de varias elecciones (ni su número ni su tope de las que suben el ajuste). */
    private cabeOtra(grupo: GrupoRacialOpcionalModal, clave: string): boolean {
        const claves = clavesDeLaSeleccion(this.seleccion[grupo.grupo]);
        if (claves.length >= this.eleccionesDe(grupo))
            return false;
        const tope = grupo.maximoConAjuste;
        const opcion = grupo.opciones.find((o) => o.clave === clave);
        if (tope === null || tope === undefined || !opcion || this.ajusteDeLaOpcion(opcion.racial) <= 0)
            return true;
        const conAjuste = grupo.opciones
            .filter((o) => claves.includes(o.clave) && this.ajusteDeLaOpcion(o.racial) > 0).length;
        return conAjuste < tope;
    }

    onCerrar(): void {
        this.cerrar.emit();
    }

    onInfo(): void {
        this.info.emit();
    }

    onConfirmar(): void {
        if (!this.puedeConfirmar)
            return;

        const seleccion: SeleccionRacialesOpcionales = {};
        Object.entries(this.seleccion).forEach(([grupo, valor]) => {
            seleccion[Number(grupo)] = Array.isArray(valor) ? [...valor] : valor;
        });
        this.confirmar.emit(seleccion);
    }

    @HostListener('document:keydown.enter', ['$event'])
    onEnterPresionado(event: KeyboardEvent): void {
        if (event.repeat || esElementoInteractivoParaEnter(event.target as HTMLElement | null))
            return;
        if (!this.puedeConfirmar)
            return;

        event.preventDefault();
        this.onConfirmar();
    }

    trackByGrupo(_index: number, item: GrupoRacialOpcionalModal): number {
        return Number(item.grupo);
    }

    trackByOpcion(
        _index: number,
        item: {
            clave: string;
            racial: RacialDetalle;
            estado: RacialEvaluacionResultado['estado'];
            razones: string[];
            advertencias: string[];
        }
    ): string {
        return item.clave;
    }

    esOpcionHabilitada(opcion: {
        estado: RacialEvaluacionResultado['estado'];
    }): boolean {
        return opcion.estado !== 'blocked';
    }

    grupoSinOpcionesHabilitadas(grupo: GrupoRacialOpcionalModal): boolean {
        return grupo.opciones.every((opcion) => !this.esOpcionHabilitada(opcion));
    }

    getTextoBloqueo(opcion: {
        razones: string[];
    }): string {
        return `${opcion?.razones?.[0] ?? ''}`.trim() || 'No cumple los prerrequisitos para esta elección.';
    }

    getTextoAdvertencia(opcion: {
        advertencias: string[];
    }): string {
        return `${opcion?.advertencias?.[0] ?? ''}`.trim();
    }

    tieneDetalleRacial(racial: RacialDetalle): boolean {
        const nombre = `${racial?.Nombre ?? ''}`.trim();
        return nombre.length > 0;
    }

    onVerDetalleRacial(racial: RacialDetalle, event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        if (!this.tieneDetalleRacial(racial))
            return;

        const id = Number(racial?.Id);
        this.verDetalleRacial.emit({
            id: Number.isFinite(id) && id > 0 ? id : null,
            nombre: `${racial?.Nombre ?? ''}`.trim(),
        });
    }

    private sanitizarSeleccion(): void {
        const siguiente: SeleccionRacialesOpcionales = {};

        this.grupos.forEach((grupo) => {
            const validas = clavesDeLaSeleccion(this.seleccion[grupo.grupo])
                .filter((clave) => grupo.opciones.some((opcion) => `${opcion.clave}` === clave && this.esOpcionHabilitada(opcion)));
            if (validas.length < 1)
                return;
            siguiente[grupo.grupo] = this.eleccionesDe(grupo) > 1 ? validas : validas[0];
        });

        this.seleccion = siguiente;
    }
}
