import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
    DatoFicha,
    DoteFicha,
    HabilidadFicha,
    SortilegaFicha,
    datoAlineamiento,
    datosMinimosCaracteristicas,
    datosModificadoresCaracteristicas,
    datosMovimiento,
    datosVisibles,
    dotesVisibles,
    habilidadesVisibles,
    sortilegasVisibles,
} from 'src/app/components/detalles/ficha';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { SubtipoDetalle } from 'src/app/interfaces/subtipo';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { puedeModificarDesdeDetalle } from 'src/app/services/utils/permisos-catalogo';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { toNumber } from 'src/app/services/utils/normalizacion';
import { textosDeEfectosEnergia } from 'src/app/services/utils/vulnerabilidades-energia';
import { idiomasVisibles, textoVisible, tieneTextoVisible } from 'src/app/services/utils/texto-visible';

@Component({
    selector: 'app-detalles-subtipo',
    templateUrl: './detalles-subtipo.component.html',
    standalone: false
})
export class DetallesSubtipoComponent {
    constructor(private manualDetalleNavSvc: ManualDetalleNavigationService, private userSvc: UserService) { }

    /** El lápiz «Modificar»: abre la pestaña de modificar el subtipo. Sin quien lo escuche, no sale. */
    @Output() modificar = new EventEmitter<SubtipoDetalle>();

    get puedeModificar(): boolean {
        return puedeModificarDesdeDetalle(this.modificar, this.userSvc, 'subtipos');
    }

    private subtipoData!: SubtipoDetalle;

    // Lo que pinta la ficha, calculado una vez al recibir el subtipo.
    etiquetas: string[] = [];
    datos: DatoFicha[] = [];
    modificadoresCaracteristicas: DatoFicha[] = [];
    minimosCaracteristicas: DatoFicha[] = [];
    combate: DatoFicha[] = [];
    movimiento: DatoFicha[] = [];
    habilidadesBase: HabilidadFicha[] = [];
    habilidadesCustom: HabilidadFicha[] = [];
    dotes: DoteFicha[] = [];
    sortilegas: SortilegaFicha[] = [];
    rasgos: Rasgo[] = [];
    /** Los rasgos de su tipo que no tiene la criatura con el subtipo (el constructo viviente). */
    rasgosTipoQuitados: string[] = [];
    /** Sus vulnerabilidades e inmunidades a la energía como dato («Vulnerable al fuego (+50 % del daño)»; tanda 8z). */
    efectosEnergia: string[] = [];
    idiomas: { Nombre: string; Descripcion: string; }[] = [];
    plantillas: { Id: number; Nombre: string; Descripcion: string; }[] = [];

    @Input()
    set subtipo(value: SubtipoDetalle) {
        this.subtipoData = value;
        this.etiquetas = [
            ...(value?.Heredada ? ['Heredado'] : []),
            ...(value?.Al_cambiar_tipo ? ['Al cambiar de tipo'] : []),
            ...(value?.Conserva_constitucion ? ['Conserva la Constitución'] : []),
            ...(value?.Pierde_fuerza ? ['Sin Fuerza'] : []),
            ...(value?.Pierde_armadura_natural ? ['Sin armadura natural'] : []),
            // Lo tiene toda criatura con reserva de esencia (el incarnum).
            ...(value?.Por_reserva_esencia ? ['Con reserva de esencia'] : []),
            ...(value?.Por_ser_psionico ? ['Con ser psiónico'] : []),
        ];
        const cambio = (valor: unknown) => toNumber(valor) !== 0 ? textoConSigno(toNumber(valor)) : null;
        this.datos = datosVisibles([
            { etiqueta: 'Ajuste de nivel', valor: cambio(value?.Ajuste_nivel) },
            // Una criatura de ese tipo no lo tiene y cumple lo que lo pide (la sangre dracónica y el dragón).
            { etiqueta: 'Lo incluye el tipo', valor: value?.Incluido_en_tipo?.Nombre || null },
            // El desvío del incorporal: su modificador de Carisma, como mínimo este (MM, pág. 312).
            {
                etiqueta: 'Desvío',
                valor: value?.Desvio_carisma_minimo === null || value?.Desvio_carisma_minimo === undefined
                    ? null : `Carisma (mínimo ${textoConSigno(toNumber(value.Desvio_carisma_minimo))})`,
            },
            datoAlineamiento(value?.Alineamiento),
            { etiqueta: 'Tesoro', valor: value?.Tesoro },
        ]);
        this.modificadoresCaracteristicas = datosModificadoresCaracteristicas(value?.Modificadores_caracteristicas);
        this.minimosCaracteristicas = datosMinimosCaracteristicas(value?.Minimos_caracteristicas);
        this.combate = datosVisibles([
            { etiqueta: 'Ataque base', valor: cambio(value?.Ataque_base) },
            { etiqueta: 'Presa', valor: cambio(value?.Presa) },
            { etiqueta: 'Iniciativa', valor: cambio(value?.Iniciativa) },
            { etiqueta: 'Fortaleza', valor: cambio(value?.Fortaleza) },
            { etiqueta: 'Reflejos', valor: cambio(value?.Reflejos) },
            { etiqueta: 'Voluntad', valor: cambio(value?.Voluntad) },
            { etiqueta: 'CA', valor: value?.Ca },
            { etiqueta: 'Reducción del daño', valor: value?.Rd },
            { etiqueta: 'Resistencia a conjuros', valor: value?.Rc },
            { etiqueta: 'Resistencia elemental', valor: value?.Re },
            { etiqueta: 'CD', valor: value?.Cd },
        ]);
        this.movimiento = datosMovimiento(value?.Movimientos, `${value?.Maniobrabilidad?.['Nombre'] ?? ''}`);
        this.dotes = dotesVisibles(value?.Dotes);
        this.sortilegas = sortilegasVisibles(value?.Sortilegas);
        this.habilidadesBase = habilidadesVisibles(value?.Habilidades?.Base, (habilidad) => habilidad.Cantidad);
        this.habilidadesCustom = habilidadesVisibles(value?.Habilidades?.Custom, (habilidad) => habilidad.Cantidad);
        // Lo que da el subtipo (inmunidades, vulnerabilidades, resistencias…), con su descripción en el tooltip.
        this.rasgos = (value?.Rasgos ?? []).filter((rasgo) => tieneTextoVisible(rasgo?.Nombre));
        this.rasgosTipoQuitados = (value?.Rasgos_tipo_quitados ?? [])
            .map((rasgo) => `${rasgo?.Nombre ?? ''}`.trim())
            .filter((nombre) => tieneTextoVisible(nombre));
        this.efectosEnergia = textosDeEfectosEnergia(value);
        this.idiomas = idiomasVisibles(value?.Idiomas);
        this.plantillas = (value?.Plantillas ?? []).filter((plantilla) => tieneTextoVisible(plantilla?.Nombre))
            .map((plantilla) => ({ ...plantilla, Descripcion: textoVisible(plantilla.Descripcion) }));
    }

    readonly tieneTextoVisible = tieneTextoVisible;

    get hayCaracteristicas(): boolean {
        return this.modificadoresCaracteristicas.length > 0 || this.minimosCaracteristicas.length > 0;
    }

    get subtipo(): SubtipoDetalle {
        return this.subtipoData;
    }

    @Output() doteDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() conjuroDetalles: EventEmitter<number> = new EventEmitter<number>();
    @Output() rasgoDetalles: EventEmitter<Rasgo> = new EventEmitter<Rasgo>();
    @Output() plantillaDetalles: EventEmitter<number> = new EventEmitter<number>();

    abrirDetalleManual() {
        this.manualDetalleNavSvc.abrirDetalleManual({
            id: this.subtipo?.Manual?.Id,
            nombre: this.subtipo?.Manual?.Nombre,
        });
    }

    abrirDetallesDote(doteCtx: DoteContextual) {
        const id = Number(doteCtx?.Dote?.Id);
        if (Number.isFinite(id) && id > 0)
            this.doteDetalles.emit(id);
    }

    abrirDetallesConjuro(idConjuro: number) {
        const id = Number(idConjuro);
        if (Number.isFinite(id) && id > 0)
            this.conjuroDetalles.emit(id);
    }

    abrirDetallesRasgo(rasgo: Rasgo) {
        if (rasgo && tieneTextoVisible(rasgo?.Nombre))
            this.rasgoDetalles.emit(rasgo);
    }

    abrirDetallesPlantilla(idPlantilla: number) {
        const id = Number(idPlantilla);
        if (Number.isFinite(id) && id > 0)
            this.plantillaDetalles.emit(id);
    }
}
