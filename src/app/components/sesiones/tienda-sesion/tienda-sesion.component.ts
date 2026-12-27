import { Component, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, Type, ViewChild } from '@angular/core';
import { Personaje } from 'src/app/interfaces/personaje';
import { PersonajeCompraRequestDto } from 'src/app/interfaces/personajes-api';
import { ModoTienda, TiendaEquipoComponent } from 'src/app/components/nuevo-personaje/tienda-equipo/tienda-equipo.component';
import { destinoEnTablist } from 'src/app/services/utils/teclado';
import { ConjuroDeObjeto } from 'src/app/services/utils/conjuro-de-objeto';
import { ArticuloTienda, POLITICA_TIENDA_LIBRE, PiezaTienda, PoliticaTienda, ReglaDineroInicial } from 'src/app/services/utils/tienda-equipo';

/**
 * La tienda de la creación (`<app-tienda-equipo>`, con su configuración de piezas) abierta desde una sesión, a pantalla
 * completa (lienzo de sesiones, pantallas 2 y 5): para comprar con el saldo (`compra`) o para apuntar el botín o un
 * regalo (`botin`). Solo es la ventana: los datos los pone el panel de la sesión, que la crea al pulsar «Comprar» u
 * «Objeto obtenido» (la tienda está declarada en `AppModule`, así que esta envoltura también; el panel, con carga
 * diferida, la crea con `ViewContainerRef.createComponent`).
 *
 * También es el armazón de «Comprar, vender o encargar» (`TiendaDeSesion`): con `pestanas`, las enseña bajo la cabecera, y
 * con `contenido`, ese componente en lugar de la tienda (llega de fuera para no cargarlo con la web).
 */
@Component({
    selector: 'app-tienda-sesion',
    templateUrl: './tienda-sesion.component.html',
    styleUrls: ['./tienda-sesion.component.sass'],
    standalone: false
})
export class TiendaSesionComponent implements OnChanges, OnDestroy {
    @Input() titulo = '';
    /** Lo que se sabe de la población donde compra. */
    @Input() subtitulo = '';
    @Input() pestanas: readonly { id: string; nombre: string; }[] = [];
    @Input() pestana = '';
    /** Dónde compra, si se puede elegir (el máster); `null`, el catálogo entero. */
    @Input() lugares: readonly { id: number | null; nombre: string; }[] = [];
    @Input() lugar: number | null = null;
    /** Lo que acaba de hacer («Comprado por 138 po.»). */
    @Input() aviso = '';
    @Input() contenido: Type<unknown> | null = null;
    @Input() entradas: Record<string, unknown> = {};
    @Input() modo: Exclude<ModoTienda, 'creacion'> = 'compra';
    /** El saldo como regla «libre» (`sugerido` = el saldo); en el botín, sin dinero. */
    @Input() regla!: ReglaDineroInicial;
    @Input() articulos: ArticuloTienda[] = [];
    @Input() conjuros: ConjuroDeObjeto[] = [];
    /** Lo que deja comprar su campaña (en el botín, todo: no se compra). */
    @Input() politica: PoliticaTienda = POLITICA_TIENDA_LIBRE;
    /** En una campaña que no admite homebrew, solo lo oficial (también en el botín). */
    @Input() soloOficial = false;
    @Input() capacidadCarga: Personaje['Capacidad_carga'] | null = null;
    @Input() guardando = false;
    @Input() error = '';
    @Input() piezaConError: number | null = null;
    @Output() confirmar = new EventEmitter<PersonajeCompraRequestDto>();
    @Output() cancelar = new EventEmitter<void>();
    /** Con `modo` `elegir`, la pieza del catálogo que se ha elegido. */
    @Output() readonly elegida = new EventEmitter<PiezaTienda>();

    @Output() readonly elegirPestana = new EventEmitter<string>();
    @Output() readonly elegirLugar = new EventEmitter<number | null>();

    /** Las que hay abiertas, de abajo arriba: para elegir una pieza se abre otra encima. */
    private static readonly abiertas: TiendaSesionComponent[] = [];

    /** Lo que se ha visto desde que se abrió, cada cosa con lo último que se le dio; solo se ve la de `contenido`. */
    vistas: { contenido: Type<unknown> | null; entradas: Record<string, unknown>; }[] = [];

    @ViewChild(TiendaEquipoComponent) tiendaEquipo?: TiendaEquipoComponent;

    constructor() {
        TiendaSesionComponent.abiertas.push(this);
    }

    ngOnChanges(): void {
        const vista = this.vistas.find((suya) => suya.contenido === this.contenido);
        if (vista)
            vista.entradas = this.entradas;
        else
            this.vistas = [...this.vistas, { contenido: this.contenido, entradas: this.entradas }];
    }

    ngOnDestroy(): void {
        TiendaSesionComponent.abiertas.splice(TiendaSesionComponent.abiertas.indexOf(this), 1);
    }

    /** Esc cierra solo lo de encima: la pieza que se configura o, si no, la última tienda abierta. */
    @HostListener('document:keydown.escape')
    alPulsarEscape(): void {
        if (this.guardando || TiendaSesionComponent.abiertas.at(-1) !== this)
            return;
        if (!this.contenido && this.tiendaEquipo?.configurando)
            this.tiendaEquipo.cancelarConfiguracion();
        else
            this.cancelar.emit();
    }

    moverPestana(evento: KeyboardEvent): void {
        const destino = destinoEnTablist(evento.key, this.pestanas.findIndex((p) => p.id === this.pestana), this.pestanas.length);
        if (destino === null || this.guardando)
            return;
        evento.preventDefault();
        this.elegirPestana.emit(this.pestanas[destino].id);
        (evento.currentTarget as HTMLElement | null)?.querySelectorAll<HTMLElement>('[role="tab"]')[destino]?.focus();
    }
}
