import { ChangeDetectorRef, Component, EventEmitter, Input, Output, SimpleChanges, ViewChild, ViewContainerRef, forwardRef } from '@angular/core';
import { ListadoRazasComponent } from '../listado-razas/listado-razas.component';
import { Raza } from 'src/app/interfaces/raza';
import { ListadoConjurosComponent } from '../listado-conjuros/listado-conjuros.component';
import { Conjuro } from 'src/app/interfaces/conjuro';
import { ListadoTiposCriaturaComponent } from '../listado-tipos-criatura/listado-tipos-criatura.component';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import { ListadoRasgoRacialComponent } from '../listado-rasgo/listado-rasgo.component';
import { ListadoDotesComponent } from '../listado-dotes/listado-dotes.component';
import { Dote } from 'src/app/interfaces/dote';
import { ListadoClasesComponent } from '../listado-clases/listado-clases.component';
import { Clase } from 'src/app/interfaces/clase';
import { ListadoEspecialesComponent } from '../listado-especiales/listado-especiales.component';
import { EspecialClaseDetalle } from 'src/app/interfaces/especial';
import { ListadoRacialesComponent } from '../listado-raciales/listado-raciales.component';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { Rasgo } from 'src/app/interfaces/rasgo';
import { ListadoPlantillasComponent } from '../listado-plantillas/listado-plantillas.component';
import { Plantilla } from 'src/app/interfaces/plantilla';
import { ListadoSubtiposComponent } from '../listado-subtipos/listado-subtipos.component';
import { SubtipoResumen } from 'src/app/interfaces/subtipo';
import { ListadoVentajasComponent } from '../listado-ventajas/listado-ventajas.component';
import { VentajaDetalle } from 'src/app/interfaces/ventaja';
import { ListadoMonstruosComponent } from '../listado-monstruos/listado-monstruos.component';
import { MonstruoIndice } from 'src/app/interfaces/monstruo';
import { ListadoArmasComponent } from '../listado-armas/listado-armas.component';
import { ArmaDetalle } from 'src/app/interfaces/arma';
import { ListadoArmadurasComponent } from '../listado-armaduras/listado-armaduras.component';
import { ArmaduraDetalle } from 'src/app/interfaces/armadura';
import { ListadoDeidadesComponent } from '../listado-deidades/listado-deidades.component';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { ListadoIdiomasComponent } from '../listado-idiomas/listado-idiomas.component';
import { IdiomaDetalle } from 'src/app/interfaces/idioma';
import { EntradaEquipo } from 'src/app/interfaces/equipo';
import { ListadoEquipoComponent, TipoListadoEquipo } from '../listado-equipo/listado-equipo.component';
import { ListadoObjetosComponent } from '../listado-objetos/listado-objetos.component';
import { tipoDeListaEquipo } from '../listado-equipo/listas-equipo';
import { ListadoFusionesComponent } from '../listado-fusiones/listado-fusiones.component';
import { ListadoChakrasComponent } from '../listado-chakras/listado-chakras.component';
import { ListadoLineasDeSangreComponent } from '../listado-lineas-de-sangre/listado-lineas-de-sangre.component';
import { LineaDeSangreCatalogo } from 'src/app/interfaces/linea-de-sangre';
import { Chakra, Fusion } from 'src/app/interfaces/incarnum';
import { CONTEXTO_DE_LISTADO, esListadoBuscable } from '../listado-cabecera/listado-cabecera.component';
import { ListadoManualesComponent } from '../listado-manuales/listado-manuales.component';
import { ManualAsociadoDetalle } from 'src/app/interfaces/manual-asociado';

@Component({
    selector: 'app-listado',
    templateUrl: './listado.component.html',
    styleUrls: ['./listado.component.sass'],
    // Su lista, para la cabecera del listado que carga dentro («Nueva …» en B).
    providers: [{ provide: CONTEXTO_DE_LISTADO, useExisting: forwardRef(() => ListadoComponent) }],
    standalone: false
})
export class ListadoComponent {
    @ViewChild('contenedor', { read: ViewContainerRef }) viewContainerRef!: ViewContainerRef;

    @Input() tipoLista!: string;
    @Input() tipoOperacion!: string;
    /** Lo que se pone en el buscador del listado («Ver los N en el listado» de la búsqueda global). */
    @Input() texto = '';
    private instancia: unknown = null;

    componentes: any = {
        'razas': ListadoRazasComponent,
        'conjuros': ListadoConjurosComponent,
        'tipos de criatura': ListadoTiposCriaturaComponent,
        'rasgos': ListadoRasgoRacialComponent,
        'dotes': ListadoDotesComponent,
        'clases': ListadoClasesComponent,
        'especiales': ListadoEspecialesComponent,
        'raciales': ListadoRacialesComponent,
        'plantillas': ListadoPlantillasComponent,
        'subtipos': ListadoSubtiposComponent,
        'ventajas': ListadoVentajasComponent,
        'monstruos': ListadoMonstruosComponent,
        'armas': ListadoArmasComponent,
        'armaduras': ListadoArmadurasComponent,
        'deidades': ListadoDeidadesComponent,
        'idiomas': ListadoIdiomasComponent,
        'objetos': ListadoObjetosComponent,
        'materiales especiales': ListadoEquipoComponent,
        'munición': ListadoEquipoComponent,
        'aptitudes de armas y armaduras': ListadoEquipoComponent,
        'conjuntos de objetos': ListadoEquipoComponent,
        'crisoles de almas': ListadoFusionesComponent,
        'chakras': ListadoChakrasComponent,
        'líneas de sangre': ListadoLineasDeSangreComponent,
        'manuales': ListadoManualesComponent,
    };

    constructor(private cdr: ChangeDetectorRef) { }

    ngAfterViewInit(): void {
        this.cargarComponente();
        this.cdr.detectChanges();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if(!this.viewContainerRef)
            return;
        if (changes['tipoLista']) {
            this.cargarComponente();
        } else if (changes['texto'] && esListadoBuscable(this.instancia)) {
            this.instancia.buscar(this.texto ?? '');
        }
    }

    cargarComponente() {
        this.viewContainerRef.clear();
        const componentRef = this.viewContainerRef.createComponent(this.componentes[this.tipoLista]);
        this.instancia = componentRef.instance;
        // Antes de que lleguen los datos: el listado filtra con este texto en cuanto los tiene.
        if (this.texto && esListadoBuscable(componentRef.instance))
            componentRef.instance.textoBusqueda = this.texto;

        if (componentRef.instance instanceof ListadoRazasComponent) {
            componentRef.instance.razaDetalles.subscribe((item: Raza) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.razaSeleccionada.subscribe((item: Raza) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoConjurosComponent) {
            componentRef.instance.conjuroDetalles.subscribe((item: Conjuro) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.conjuroSeleccionado.subscribe((item: Conjuro) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoTiposCriaturaComponent) {
            componentRef.instance.tipoCriaturaDetalles.subscribe((item: TipoCriatura) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.tipoCriaturaSeleccionado.subscribe((item: TipoCriatura) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoRasgoRacialComponent) {
            componentRef.instance.rasgoDetalles.subscribe((item: Rasgo) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.rasgoSeleccionado.subscribe((item: Rasgo) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoDotesComponent) {
            componentRef.instance.doteDetalles.subscribe((item: Dote) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.doteSeleccionada.subscribe((item: Dote) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoClasesComponent) {
            componentRef.instance.claseDetalles.subscribe((item: Clase) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.claseSeleccionada.subscribe((item: Clase) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoEspecialesComponent) {
            componentRef.instance.especialDetalles.subscribe((item: EspecialClaseDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.especialSeleccionado.subscribe((item: EspecialClaseDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoRacialesComponent) {
            componentRef.instance.racialDetalles.subscribe((item: RacialDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.racialSeleccionada.subscribe((item: RacialDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoPlantillasComponent) {
            componentRef.instance.plantillaDetalles.subscribe((item: Plantilla) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.plantillaSeleccionada.subscribe((item: Plantilla) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoSubtiposComponent) {
            componentRef.instance.subtipoDetalles.subscribe((item: SubtipoResumen) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.subtipoSeleccionado.subscribe((item: SubtipoResumen) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoVentajasComponent) {
            componentRef.instance.ventajaDetalles.subscribe((item: VentajaDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.ventajaSeleccionada.subscribe((item: VentajaDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoMonstruosComponent) {
            componentRef.instance.monstruoDetalles.subscribe((item: MonstruoIndice) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.monstruoSeleccionado.subscribe((item: MonstruoIndice) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoArmasComponent) {
            componentRef.instance.armaDetalles.subscribe((item: ArmaDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.armaSeleccionada.subscribe((item: ArmaDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoArmadurasComponent) {
            componentRef.instance.armaduraDetalles.subscribe((item: ArmaduraDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.armaduraSeleccionada.subscribe((item: ArmaduraDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoDeidadesComponent) {
            componentRef.instance.deidadDetalles.subscribe((item: DeidadDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.deidadSeleccionada.subscribe((item: DeidadDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoEquipoComponent || componentRef.instance instanceof ListadoObjetosComponent) {
            if (componentRef.instance instanceof ListadoEquipoComponent)
                componentRef.setInput('tipo', tipoDeListaEquipo(this.tipoLista) as TipoListadoEquipo);
            componentRef.instance.entradaDetalles.subscribe((item: EntradaEquipo) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.entradaSeleccionada.subscribe((item: EntradaEquipo) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoFusionesComponent) {
            componentRef.instance.fusionDetalles.subscribe((item: Fusion) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.fusionSeleccionada.subscribe((item: Fusion) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoChakrasComponent) {
            componentRef.instance.chakraDetalles.subscribe((item: Chakra) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.chakraSeleccionado.subscribe((item: Chakra) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoLineasDeSangreComponent) {
            componentRef.instance.lineaDetalles.subscribe((item: LineaDeSangreCatalogo) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.lineaSeleccionada.subscribe((item: LineaDeSangreCatalogo) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoManualesComponent) {
            componentRef.instance.manualDetalles.subscribe((item: ManualAsociadoDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.manualSeleccionado.subscribe((item: ManualAsociadoDetalle) => {
                this.handleItemSeleccionado(item);
            });
        } else if (componentRef.instance instanceof ListadoIdiomasComponent) {
            componentRef.instance.idiomaDetalles.subscribe((item: IdiomaDetalle) => {
                this.handleItemDetalles(item);
            });
            componentRef.instance.idiomaSeleccionado.subscribe((item: IdiomaDetalle) => {
                this.handleItemSeleccionado(item);
            });
        }
    }

    @Output() abrirDetalles: EventEmitter<{ item: any, tipo: string }> = new EventEmitter();
    handleItemDetalles(item: any) {
        this.abrirDetalles.emit({ item, tipo: this.tipoLista });
    }

    @Output() itemSeleccionado: EventEmitter<{ item: any, tipo: string }> = new EventEmitter();
    handleItemSeleccionado(item: any) {
        this.itemSeleccionado.emit({ item, tipo: this.tipoLista });
    }
}
