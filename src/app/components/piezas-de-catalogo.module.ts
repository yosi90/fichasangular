import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HabilidadesElegidasComponent } from './detalles/habilidades-elegidas/habilidades-elegidas.component';
import { DetallesPersonajeComponent } from './detalles/detalles-personaje/detalles-personaje.component';
import { DetallesRazaComponent } from './detalles/detalles-raza/detalles-raza.component';
import { DetallesClaseComponent } from './detalles/detalles-clase/detalles-clase.component';
import { DetallesPlantillaComponent } from './detalles/detalles-plantilla/detalles-plantilla.component';
import { VentanaDetalleFlotanteComponent } from './nuevo-personaje/ventana-detalle-flotante/ventana-detalle-flotante.component';
import { ListadoRazasComponent } from './shared/listado-razas/listado-razas.component';
import { ListadoCabeceraComponent } from './shared/listado-cabecera/listado-cabecera.component';
import { ListadoEstadoComponent } from './shared/listado-estado/listado-estado.component';
import { ListadoNombreComponent } from './shared/listado-nombre/listado-nombre.component';
import { ManualListadoPipe } from './shared/listado-nombre/manual-listado.pipe';
import { ListadoManualComponent } from './shared/listado-manual/listado-manual.component';
import { ManualAutocompleteComponent } from './shared/manual-autocomplete/manual-autocomplete.component';
import { MENU_FILTROS_COMPONENTES } from './shared/menu-filtros/menu-filtros.component';
import { MarcaManualPipe } from './shared/listado-nombre/marca-manual.pipe';
import { MultimediaPersonajeComponent } from './shared/ideas-ia/multimedia-personaje.component';
import { MODULOS_DE_INTERFAZ } from './modulos-de-interfaz';
import { PiezasComunesModule } from './piezas-comunes.module';

const PIEZAS_DE_CATALOGO = [
    DetallesPersonajeComponent,
    DetallesRazaComponent,
    DetallesClaseComponent,
    DetallesPlantillaComponent,
    VentanaDetalleFlotanteComponent,
    ListadoRazasComponent,
    ListadoCabeceraComponent,
    ListadoEstadoComponent,
    ListadoNombreComponent,
    ManualListadoPipe,
    ListadoManualComponent,
    ManualAutocompleteComponent,
    ...MENU_FILTROS_COMPONENTES,
];

/**
 * Lo que enseñan a la vez la web y el creador de personajes: los detalles que el creador abre en su ventana flotante (y la
 * ventana, que también lleva el chat) y el listado de razas con sus piezas. El creador se carga aparte
 * (`CreacionModule`) y no puede usar lo que declara `AppModule`, así que se declara aquí y lo importan los dos.
 */
@NgModule({
    declarations: PIEZAS_DE_CATALOGO,
    imports: [CommonModule, ...MODULOS_DE_INTERFAZ, PiezasComunesModule, HabilidadesElegidasComponent, MarcaManualPipe, MultimediaPersonajeComponent],
    exports: PIEZAS_DE_CATALOGO,
})
export class PiezasDeCatalogoModule { }
