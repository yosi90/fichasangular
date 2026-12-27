import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { Dote } from 'src/app/interfaces/dote';
import { DoteSeleccionConfirmada, DoteSelectorCandidato, DotePendienteState } from 'src/app/services/nuevo-personaje.service';
import { claveDeExtra } from 'src/app/services/utils/dote-extras-de-criatura';
import { etiquetaDelExtra } from 'src/app/services/utils/familias-de-extra';
import { normalizarTexto, toNumber } from 'src/app/services/utils/normalizacion';
import { ManualesDeLaCampana } from 'src/app/services/utils/manuales-campana';
import { compararTexto, textosDistintos } from 'src/app/services/utils/orden-texto';
import type { FaltaPaso } from '../marco/creacion-falta.component';

@Component({
    selector: 'app-selector-dotes-modal',
    templateUrl: './selector-dotes-modal.component.html',
    styleUrls: ['./selector-dotes-modal.component.sass'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class SelectorDotesModalComponent implements OnChanges {
    @Input() titulo: string = 'Seleccionar dote';
    @Input() pendiente: DotePendienteState | null = null;
    @Input() pendientesRestantes: number = 0;
    @Input() candidatos: DoteSelectorCandidato[] = [];
    /** Con los que se marca lo que no admite la campaña, para su máster. */
    @Input() manuales: ManualesDeLaCampana | null = null;

    @Output() confirmar = new EventEmitter<DoteSeleccionConfirmada>();
    @Output() omitir = new EventEmitter<void>();
    @Output() detalle = new EventEmitter<Dote>();

    filtroTexto = '';
    filtroManual = 'Cualquiera';
    filtroTipo = 'Cualquiera';
    mostrarSoloElegibles = false;
    idDoteSeleccionada = 0;
    /** La clave del extra elegido (`claveDeExtra`; '' sin elegir): un arma natural y un arma con el mismo id son dos (F24). */
    claveExtraSeleccionada = '';

    candidatosFiltrados: DoteSelectorCandidato[] = [];
    candidatosColumnaA: DoteSelectorCandidato[] = [];
    candidatosColumnaB: DoteSelectorCandidato[] = [];
    manualesDisponibles: string[] = ['Cualquiera'];
    tiposDisponibles: string[] = ['Cualquiera'];
    cantidadElegibles = 0;
    candidatoSeleccionado: DoteSelectorCandidato | null = null;
    extrasCandidatoSeleccionado: Array<{ Id: number; Nombre: string; Arma_natural: boolean; Nivel_espacio_conjuro: number | null; Clave: string; Etiqueta: string; Detalle?: string; }> = [];
    requiereExtraSeleccionado = false;
    /** «Chakra» o «Fusión» si la dote pide uno (Magic of Incarnum); si no, «Extra». */
    etiquetaExtra = 'Extra';
    puedeConfirmar = false;

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['candidatos']) {
            this.idDoteSeleccionada = toNumber(this.idDoteSeleccionada);
        }
        this.refreshViewModel();
    }

    get textoPendientes(): string {
        if (this.pendientesRestantes <= 1)
            return '1 dote pendiente en cola';
        return `${this.pendientesRestantes} dotes pendientes en cola`;
    }

    getFuenteTexto(pendiente: DotePendienteState): string {
        if (!pendiente)
            return 'Fuente: dote adicional';
        if (pendiente.fuente === 'nivel')
            return 'Fuente: dote por nivel';
        if (pendiente.fuente === 'epica')
            return `Fuente: dote adicional épica: ${pendiente.origen || 'Clase'}`;
        if (pendiente.fuente === 'raza_dg')
            return `Fuente: DGs de raza: ${pendiente.origen || 'Raza'}`;
        if (pendiente.fuente === 'raza')
            return `Fuente: dote adicional de raza: ${pendiente.origen || 'Raza'}`;
        if (pendiente.fuente === 'familiar')
            return `Fuente: ${pendiente.origen || 'Familiar'}`;
        return 'Fuente: dote adicional';
    }

    trackByDoteId = (_index: number, candidato: DoteSelectorCandidato): number => {
        const parsed = Number(candidato?.dote?.Id);
        return Number.isFinite(parsed) ? parsed : 0;
    };

    esSeleccionada(candidato: DoteSelectorCandidato): boolean {
        return toNumber(candidato?.dote?.Id) === toNumber(this.idDoteSeleccionada);
    }

    esCandidatoElegible(candidato: DoteSelectorCandidato): boolean {
        if (!candidato || candidato.restringidaPorTipo || !candidato.repeticionValida)
            return false;
        return candidato.evaluacion?.estado === 'eligible';
    }

    /** Lo que da el extra elegido (un tipo de dragón: su afinidad, su habilidad y sus conjuros); vacío si no trae nada. */
    get detalleDelExtra(): string {
        return this.extrasCandidatoSeleccionado.find((extra) => extra.Clave === this.claveExtraSeleccionada)?.Detalle ?? '';
    }

    getEtiquetaEstado(candidato: DoteSelectorCandidato): string {
        if (this.esCandidatoElegible(candidato))
            return 'Elegible';
        if (candidato?.evaluacion?.estado === 'blocked_unknown')
            return 'Formato no soportado';
        return 'Bloqueada';
    }

    /** Lo que no deja elegir la dote, si está bloqueada. */
    getMotivosBloqueo(candidato: DoteSelectorCandidato): string[] {
        if (this.esCandidatoElegible(candidato))
            return [];
        const motivos: string[] = [];
        if (candidato?.restringidaPorTipo)
            motivos.push('No cumple la restricción de tipo para esta dote pendiente.');
        if (!candidato?.repeticionValida)
            motivos.push('Regla de repetición no cumplida.');
        motivos.push(...(candidato?.evaluacion?.razones ?? []));
        return Array.from(new Set(motivos.filter((motivo) => `${motivo ?? ''}`.trim().length > 0)));
    }

    /** Los avisos de la dote (lo que la web no puede comprobar y deja elegir), se pueda elegir o no. */
    getAvisos(candidato: DoteSelectorCandidato): string[] {
        return candidato?.evaluacion?.advertencias ?? [];
    }

    getTiposTexto(candidato: DoteSelectorCandidato): string {
        const tipos = (candidato?.dote?.Tipos ?? [])
            .map((tipo) => `${tipo?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);
        return tipos.length > 0 ? tipos.join(', ') : 'Sin tipo';
    }

    seleccionarCandidato(candidato: DoteSelectorCandidato): void {
        if (!candidato)
            return;
        this.idDoteSeleccionada = toNumber(candidato?.dote?.Id);
        this.claveExtraSeleccionada = '';
        this.syncSelectedCandidateState();
    }

    onAlternarSoloElegibles(): void {
        this.mostrarSoloElegibles = !this.mostrarSoloElegibles;
        this.refreshFilteredCandidates();
    }

    onFiltrosChange(): void {
        this.refreshFilteredCandidates();
    }

    onExtraSeleccionChange(): void {
        this.syncSelectedCandidateState();
    }

    onOmitir(): void {
        this.omitir.emit();
    }

    onVerDetalle(candidato: DoteSelectorCandidato): void {
        const dote = candidato?.dote;
        if (!dote)
            return;
        this.detalle.emit(dote);
    }

    onConfirmar(): void {
        if (!this.puedeConfirmar)
            return;

        const candidato = this.candidatoSeleccionado;
        if (!candidato)
            return;

        const idDote = toNumber(candidato?.dote?.Id);
        const elegido = candidato.requiereExtra ? this.extraElegido() : null;
        const extraNombre = candidato.requiereExtra ? (elegido?.Nombre ?? '') : 'No aplica';

        this.confirmar.emit({
            idDote,
            idExtra: elegido?.Id ?? 0,
            extra: `${extraNombre ?? ''}`.trim(),
            ...(elegido?.Arma_natural ? { extraArmaNatural: true } : {}),
            ...(elegido && elegido.Nivel_espacio_conjuro !== null ? { nivelEspacioConjuro: elegido.Nivel_espacio_conjuro } : {}),
        });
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

    private refreshViewModel(): void {
        this.manualesDisponibles = ['Cualquiera', ...textosDistintos(this.candidatos, (candidato) => candidato?.dote?.Manual?.Nombre)];
        this.tiposDisponibles = this.buildTiposDisponibles();
        if (!this.manualesDisponibles.includes(this.filtroManual))
            this.filtroManual = 'Cualquiera';
        if (!this.tiposDisponibles.includes(this.filtroTipo))
            this.filtroTipo = 'Cualquiera';
        this.cantidadElegibles = (this.candidatos ?? []).filter((candidato) => this.esCandidatoElegible(candidato)).length;
        this.refreshFilteredCandidates();
    }

    private refreshFilteredCandidates(): void {
        const textoNorm = normalizarTexto(this.filtroTexto);
        const manualNorm = normalizarTexto(this.filtroManual);
        const tipoNorm = normalizarTexto(this.filtroTipo);

        this.candidatosFiltrados = (this.candidatos ?? [])
            .filter((candidato) => {
                if (!this.mostrarSoloElegibles)
                    return true;
                return this.esCandidatoElegible(candidato);
            })
            .filter((candidato) => {
                if (textoNorm.length < 1)
                    return true;
                const nombre = normalizarTexto(candidato?.dote?.Nombre ?? '');
                const descripcion = normalizarTexto(candidato?.dote?.Descripcion ?? '');
                const beneficio = normalizarTexto(candidato?.dote?.Beneficio ?? '');
                return nombre.includes(textoNorm) || descripcion.includes(textoNorm) || beneficio.includes(textoNorm);
            })
            .filter((candidato) => {
                if (manualNorm.length < 1 || manualNorm === normalizarTexto('Cualquiera'))
                    return true;
                return normalizarTexto(candidato?.dote?.Manual?.Nombre ?? '') === manualNorm;
            })
            .filter((candidato) => {
                if (tipoNorm.length < 1 || tipoNorm === normalizarTexto('Cualquiera'))
                    return true;
                return (candidato?.dote?.Tipos ?? [])
                    .some((tipo) => normalizarTexto(tipo?.Nombre ?? '') === tipoNorm);
            })
            .sort((a, b) => compararTexto(a?.dote?.Nombre, b?.dote?.Nombre));
        this.candidatosColumnaA = this.candidatosFiltrados.filter((_candidato, index) => index % 2 === 0);
        this.candidatosColumnaB = this.candidatosFiltrados.filter((_candidato, index) => index % 2 === 1);
        this.syncSelectedCandidateState();
    }

    private syncSelectedCandidateState(): void {
        const id = toNumber(this.idDoteSeleccionada);
        this.candidatoSeleccionado = id > 0
            ? (this.candidatos ?? []).find((candidato) => toNumber(candidato?.dote?.Id) === id) ?? null
            : null;
        this.requiereExtraSeleccionado = !!this.candidatoSeleccionado?.requiereExtra;
        const soportados = this.candidatoSeleccionado?.dote?.Extras_soportados;
        this.etiquetaExtra = etiquetaDelExtra(soportados);
        this.extrasCandidatoSeleccionado = (this.candidatoSeleccionado?.extrasDisponibles ?? [])
            .map((extra) => {
                const id = toNumber(extra?.Id);
                const natural = extra?.Arma_natural === true;
                const nombre = `${extra?.Nombre ?? ''}`.trim();
                // Capacidad de conjuros mejorada: una opción por clase y nivel del espacio (reglas épicas, tanda 4).
                const nivel = Number.isInteger(extra?.Nivel_espacio_conjuro) ? toNumber(extra?.Nivel_espacio_conjuro) : null;
                const etiqueta = `${nombre}${natural ? ' (arma natural)' : ''}${nivel !== null ? `, espacio de nivel ${nivel}` : ''}`;
                return { Id: id, Nombre: nombre, Arma_natural: natural, Nivel_espacio_conjuro: nivel, Clave: claveDeExtra(id, natural, nivel), Etiqueta: etiqueta,
                    ...(extra?.Detalle ? { Detalle: extra.Detalle } : {}) };
            })
            .filter((extra) => extra.Id > 0 && extra.Nombre.length > 0);

        if (this.requiereExtraSeleccionado && !this.extraElegido())
            this.claveExtraSeleccionada = '';

        this.puedeConfirmar = this.computePuedeConfirmar();
    }

    /** La dote elegible elegida a falta de su extra (el arma, la escuela…). */
    get falta(): FaltaPaso | null {
        return this.candidatoSeleccionado && this.requiereExtraSeleccionado && this.esCandidatoElegible(this.candidatoSeleccionado) && !this.extraElegido()
            ? { texto: `${this.etiquetaExtra}: sin elegir.`, destino: 'dote-extra' }
            : null;
    }

    private computePuedeConfirmar(): boolean {
        const candidato = this.candidatoSeleccionado;
        if (!candidato || !this.esCandidatoElegible(candidato))
            return false;

        if (!candidato.requiereExtra)
            return true;

        return !!this.extraElegido();
    }

    private extraElegido(): SelectorDotesModalComponent['extrasCandidatoSeleccionado'][number] | null {
        return this.extrasCandidatoSeleccionado.find((extra) => extra.Clave === this.claveExtraSeleccionada) ?? null;
    }

    private buildTiposDisponibles(): string[] {
        const tipos = (this.candidatos ?? [])
            .flatMap((candidato) => candidato?.dote?.Tipos ?? [])
            .map((tipo) => `${tipo?.Nombre ?? ''}`.trim())
            .filter((nombre) => nombre.length > 0);
        return ['Cualquiera', ...Array.from(new Set(tipos)).sort(compararTexto)];
    }

    private esElementoInteractivo(target: HTMLElement | null): boolean {
        if (!target)
            return false;
        if (target.isContentEditable)
            return true;
        const selector = 'input, textarea, select, button, a, [role="button"], [role="checkbox"], [role="option"], [role="listbox"], [role="menuitem"], .cdk-overlay-pane';
        return !!target.closest(selector);
    }

}
