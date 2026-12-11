import { NgModule, CUSTOM_ELEMENTS_SCHEMA, inject, provideAppInitializer } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { environment } from '../environments/environment';
import { ReactiveFormsModule } from '@angular/forms';


import { AppComponent } from './app.component';
import { NavbarComponent } from './components/base/navbar/navbar.component';
import { ContPrincipalComponent } from './components/base/cont-principal/cont-principal.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CdkMenuModule } from '@angular/cdk/menu';
import { MatSidenavModule } from '@angular/material/sidenav';

import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatStepperModule } from '@angular/material/stepper';
import { FormsModule } from '@angular/forms';
import { ListaPersonajesComponent } from './components/base/lista-personajes/lista-personajes.component';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { NormasCreacionInterceptor } from './services/normas-creacion.interceptor';
import { DataServices } from './data.services';
import { AlineamientoService } from './services/alineamiento.service';
import { provideAuth, initializeAuth, inMemoryPersistence } from '@angular/fire/auth';
import { provideDatabase, getDatabase } from '@angular/fire/database';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';
import { forceWebSockets } from 'firebase/database';
import { getApp } from 'firebase/app';
import { TabControlComponent } from './components/base/tab-control/tab-control.component';
import { BaseMenuComponent } from './components/base/base-menu/base-menu.component';
import { DetallesPersonajeComponent } from './components/detalles/detalles-personaje/detalles-personaje.component';
import { NuevoPersonajeComponent } from './components/nuevo-personaje/nuevo-personaje.component';
import { ChipHomebrewComponent } from './components/nuevo-personaje/chip-homebrew/chip-homebrew.component';
import { DetallesRazaComponent } from './components/detalles/detalles-raza/detalles-raza.component';
import { ListadoComponent } from './components/shared/listado/listado.component';
import { ListadoRazasComponent } from './components/shared/listado-razas/listado-razas.component';
import { ListadoConjurosComponent } from './components/shared/listado-conjuros/listado-conjuros.component';
import { DetallesConjuroComponent } from './components/detalles/detalles-conjuro/detalles-conjuro.component';
import { ListadoTiposCriaturaComponent } from './components/shared/listado-tipos-criatura/listado-tipos-criatura.component';
import { DetallesTipoCriaturaComponent } from './components/detalles/detalles-tipo-criatura/detalles-tipo-criatura.component';
import { DetallesRasgoRacialComponent } from './components/detalles/detalles-rasgo/detalles-rasgo.component';
import { ListadoRasgoRacialComponent } from './components/shared/listado-rasgo/listado-rasgo.component';
import { ListadoDotesComponent } from './components/shared/listado-dotes/listado-dotes.component';
import { DetallesDoteComponent } from './components/detalles/detalles-dote/detalles-dote.component';
import { TextoManualComponent } from './components/shared/texto-manual/texto-manual.component';
import { FICHA_DETALLE_COMPONENTES } from './components/detalles/ficha';
import { CREACION_MARCO_COMPONENTES, CreacionAvanceDgComponent } from './components/nuevo-personaje/marco';
import { DescripcionEquipoComponent } from './components/shared/descripcion-equipo/descripcion-equipo.component';
import { IdeasIaComponent } from './components/shared/ideas-ia/ideas-ia.component';
import { ModeloIaMenuComponent } from './components/shared/ideas-ia/modelo-ia-menu.component';
import { ImagenesPersonajeComponent } from './components/shared/ideas-ia/imagenes-personaje.component';
import { VozPersonajeComponent } from './components/shared/ideas-ia/voz-personaje.component';
import { ListadoClasesComponent } from './components/shared/listado-clases/listado-clases.component';
import { DetallesClaseComponent } from './components/detalles/detalles-clase/detalles-clase.component';
import { ListadoEspecialesComponent } from './components/shared/listado-especiales/listado-especiales.component';
import { DetallesEspecialComponent } from './components/detalles/detalles-especial/detalles-especial.component';
import { ListadoRacialesComponent } from './components/shared/listado-raciales/listado-raciales.component';
import { DetallesRacialComponent } from './components/detalles/detalles-racial/detalles-racial.component';
import { GeneradorCaracteristicasModalComponent } from './components/nuevo-personaje/generador-caracteristicas-modal/generador-caracteristicas-modal.component';
import { DetallesManualComponent } from './components/detalles/detalles-manual/detalles-manual.component';
import { ListadoPlantillasComponent } from './components/shared/listado-plantillas/listado-plantillas.component';
import { DetallesPlantillaComponent } from './components/detalles/detalles-plantilla/detalles-plantilla.component';
import { SelectorIdiomaModalComponent } from './components/nuevo-personaje/selector-idioma-modal/selector-idioma-modal.component';
import { SelectorTrucosModalComponent } from './components/nuevo-personaje/selector-trucos-modal/selector-trucos-modal.component';
import { SelectorDominiosModalComponent } from './components/nuevo-personaje/selector-dominios-modal/selector-dominios-modal.component';
import { SelectorRazaBaseModalComponent } from './components/nuevo-personaje/selector-raza-base-modal/selector-raza-base-modal.component';
import { SelectorRacialesOpcionalesModalComponent } from './components/nuevo-personaje/selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { SelectorAumentosCaracteristicaModalComponent } from './components/nuevo-personaje/selector-aumentos-caracteristica-modal/selector-aumentos-caracteristica-modal.component';
import { SelectorEspecialidadMagicaModalComponent } from './components/nuevo-personaje/selector-especialidad-magica-modal/selector-especialidad-magica-modal.component';
import { SelectorDotesModalComponent } from './components/nuevo-personaje/selector-dotes-modal/selector-dotes-modal.component';
import { SelectorEnemigoPredilectoModalComponent } from './components/nuevo-personaje/selector-enemigo-predilecto-modal/selector-enemigo-predilecto-modal.component';
import { SelectorExtraHabilidadModalComponent } from './components/nuevo-personaje/selector-extra-habilidad-modal/selector-extra-habilidad-modal.component';
import { SelectorFamiliarModalComponent } from './components/nuevo-personaje/selector-familiar-modal/selector-familiar-modal.component';
import { SelectorCompaneroModalComponent } from './components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';
import { SelectorPuntosGolpeModalComponent } from './components/nuevo-personaje/selector-puntos-golpe-modal/selector-puntos-golpe-modal.component';
import { SelectorVisibilidadPersonajeModalComponent } from './components/nuevo-personaje/selector-visibilidad-personaje-modal/selector-visibilidad-personaje-modal.component';
import { VentanaDetalleFlotanteComponent } from './components/nuevo-personaje/ventana-detalle-flotante/ventana-detalle-flotante.component';
import { InformacionBasicosModalComponent } from './components/nuevo-personaje/informacion-basicos-modal/informacion-basicos-modal.component';
import { SelectorClaseOpcionalModalComponent } from './components/nuevo-personaje/selector-clase-opcional-modal/selector-clase-opcional-modal.component';
import { ListadoSubtiposComponent } from './components/shared/listado-subtipos/listado-subtipos.component';
import { DetallesSubtipoComponent } from './components/detalles/detalles-subtipo/detalles-subtipo.component';
import { DetallesVentajaComponent } from './components/detalles/detalles-ventaja/detalles-ventaja.component';
import { ListadoVentajasComponent } from './components/shared/listado-ventajas/listado-ventajas.component';
import { ListadoMonstruosComponent } from './components/shared/listado-monstruos/listado-monstruos.component';
import { DetallesMonstruoComponent } from './components/detalles/detalles-monstruo/detalles-monstruo.component';
import { FichasDescargaToastHostComponent } from './components/shared/fichas-descarga-toast-host/fichas-descarga-toast-host.component';
import { ManualAutocompleteComponent } from './components/shared/manual-autocomplete/manual-autocomplete.component';
import { NuevaDoteComponent } from './components/shared/nueva-dote/nueva-dote.component';
import { NuevaConjuroComponent } from './components/shared/nueva-conjuro/nueva-conjuro.component';
import { NuevaRazaComponent } from './components/shared/nueva-raza/nueva-raza.component';
import { RazaEdadesComponent } from './components/shared/nueva-raza/raza-edades/raza-edades.component';
import { NuevaRacialComponent } from './components/shared/nueva-racial/nueva-racial.component';
import { NuevaPlantillaComponent } from './components/shared/nueva-plantilla/nueva-plantilla.component';
import { NuevaMonstruoComponent } from './components/shared/nueva-monstruo/nueva-monstruo.component';
import { CatalogoBuscadorComponent } from './components/shared/catalogo-buscador/catalogo-buscador.component';
import { PrerrequisitoCatalogPairEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-catalog-pair-editor.component';
import { NuevaIdiomaComponent } from './components/shared/nueva-idioma/nueva-idioma.component';
import { NuevoEquipoComponent } from './components/shared/nuevo-equipo/nuevo-equipo.component';
import { NuevoRasgoComponent } from './components/shared/nuevo-rasgo/nuevo-rasgo.component';
import { NuevaVentajaComponent } from './components/shared/nueva-ventaja/nueva-ventaja.component';
import { NuevaFusionComponent } from './components/shared/nueva-fusion/nueva-fusion.component';
import { NuevoChakraComponent } from './components/shared/nuevo-chakra/nuevo-chakra.component';
import { ListaDeCatalogoComponent } from './components/shared/lista-de-catalogo/lista-de-catalogo.component';
import { NuevoTipoCriaturaComponent } from './components/shared/nuevo-tipo-criatura/nuevo-tipo-criatura.component';
import { NuevoSubtipoComponent } from './components/shared/nuevo-subtipo/nuevo-subtipo.component';
import { NuevaDeidadComponent } from './components/shared/nueva-deidad/nueva-deidad.component';
import { NuevoManualComponent } from './components/shared/nuevo-manual/nuevo-manual.component';
import { ListadoManualesComponent } from './components/shared/listado-manuales/listado-manuales.component';
import { NuevoObjetoComponent } from './components/shared/nuevo-objeto/nuevo-objeto.component';
import { EquipoMagiaComponent } from './components/shared/equipo-magia/equipo-magia.component';
import { ArmasNaturalesEditorComponent } from './components/shared/armas-naturales-editor/armas-naturales-editor.component';
import { InsercionMarcoComponent } from './components/shared/insercion-marco/insercion-marco.component';
import { NuevaEspecialComponent } from './components/shared/nueva-especial/nueva-especial.component';
import { NuevaClaseComponent } from './components/shared/nueva-clase/nueva-clase.component';
import { HabilidadCustomModalComponent } from './components/shared/habilidad-custom-modal/habilidad-custom-modal.component';
import { PrerrequisitoCatalogEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-catalog-editor.component';
import { PrerrequisitoCatalogValueEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-catalog-value-editor.component';
import { PrerrequisitoEditorHostComponent } from './components/shared/prerrequisito-editor/prerrequisito-editor-host.component';
import { PrerrequisitosConservadosComponent } from './components/shared/prerrequisito-editor/prerrequisitos-conservados.component';
import { PrerrequisitoFlagEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-flag-editor.component';
import { PrerrequisitoSpecialEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-special-editor.component';
import { PrerrequisitoValueEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-value-editor.component';
import { PrerrequisitoTextEditorComponent } from './components/shared/prerrequisito-editor/prerrequisito-text-editor.component';
import { DetallesArmaComponent } from './components/detalles/detalles-arma/detalles-arma.component';
import { DetallesArmaduraComponent } from './components/detalles/detalles-armadura/detalles-armadura.component';
import { ListadoArmasComponent } from './components/shared/listado-armas/listado-armas.component';
import { ListadoArmadurasComponent } from './components/shared/listado-armaduras/listado-armaduras.component';
import { ListadoEquipoComponent } from './components/shared/listado-equipo/listado-equipo.component';
import { ListadoObjetosComponent } from './components/shared/listado-objetos/listado-objetos.component';
import { DetallesEquipoComponent } from './components/detalles/detalles-equipo/detalles-equipo.component';
import { TiendaEquipoComponent } from './components/nuevo-personaje/tienda-equipo/tienda-equipo.component';
import { ConfigurarPiezaComponent } from './components/nuevo-personaje/configurar-pieza/configurar-pieza.component';
import { TiendaSesionComponent } from './components/sesiones/tienda-sesion/tienda-sesion.component';
import { DetallesDeidadComponent } from './components/detalles/detalles-deidad/detalles-deidad.component';
import { ListadoDeidadesComponent } from './components/shared/listado-deidades/listado-deidades.component';
import { DetallesFusionComponent } from './components/detalles/detalles-fusion/detalles-fusion.component';
import { DetallesChakraComponent } from './components/detalles/detalles-chakra/detalles-chakra.component';
import { ListadoFusionesComponent } from './components/shared/listado-fusiones/listado-fusiones.component';
import { ListadoChakrasComponent } from './components/shared/listado-chakras/listado-chakras.component';
import { FormacionIncarnumComponent } from './components/nuevo-personaje/formacion-incarnum/formacion-incarnum.component';
import { ListadoIdiomasComponent } from './components/shared/listado-idiomas/listado-idiomas.component';
import { DetallesIdiomaComponent } from './components/detalles/detalles-idioma/detalles-idioma.component';
import { UserProfileComponent } from './components/base/user-profile/user-profile.component';
import { CampanasGestionComponent } from './components/base/campanas-gestion/campanas-gestion.component';
import { PublicUserProfileComponent } from './components/base/public-user-profile/public-user-profile.component';
import { ChatFloatingConversationWindowComponent } from './components/chat-floating/chat-floating-conversation-window.component';
import { ChatFloatingHostComponent } from './components/chat-floating/chat-floating-host.component';
import { ChatFloatingListWindowComponent } from './components/chat-floating/chat-floating-list-window.component';
import { SocialHubComponent } from './components/base/social-hub/social-hub.component';
import { SocialCommunitySectionComponent } from './components/base/social-hub/social-community-section.component';
import { SocialLfgSectionComponent } from './components/base/social-hub/social-lfg-section.component';
import { NovedadesComponent } from './components/base/novedades/novedades.component';
import { HelpLegalComponent } from './components/base/help-legal/help-legal.component';
import { HelpUsageAboutComponent } from './components/base/help-usage-about/help-usage-about.component';
import { AyudaComponent } from './components/base/ayuda/ayuda.component';
import { DadosComponent } from './components/base/dados/dados.component';
import { MENU_FILTROS_COMPONENTES } from './components/shared/menu-filtros/menu-filtros.component';
import { IconoRolComponent } from './components/shared/icono-rol/icono-rol.component';
import { BuscadorGlobalComponent } from './components/shared/buscador-global/buscador-global.component';
import { ListadoCabeceraComponent } from './components/shared/listado-cabecera/listado-cabecera.component';
import { ListadoEstadoComponent } from './components/shared/listado-estado/listado-estado.component';
import { ListadoNombreComponent } from './components/shared/listado-nombre/listado-nombre.component';
import { ManualListadoPipe } from './components/shared/listado-nombre/manual-listado.pipe';
import { ListadoManualComponent } from './components/shared/listado-manual/listado-manual.component';
import { PROVEEDORES_PAGINADOR } from './services/utils/paginador-es';

@NgModule({
    declarations: [
        AppComponent,
        NavbarComponent,
        ContPrincipalComponent,
        ListaPersonajesComponent,
        TabControlComponent,
        BaseMenuComponent,
        UserProfileComponent,
        CampanasGestionComponent,
        PublicUserProfileComponent,
        ChatFloatingHostComponent,
        ChatFloatingListWindowComponent,
        ChatFloatingConversationWindowComponent,
        SocialHubComponent,
        SocialCommunitySectionComponent,
        SocialLfgSectionComponent,
        NovedadesComponent,
        HelpLegalComponent,
        HelpUsageAboutComponent,
        AyudaComponent,
        DadosComponent,
        ...MENU_FILTROS_COMPONENTES,
        IconoRolComponent,
        BuscadorGlobalComponent,
        ListadoCabeceraComponent,
        ListadoEstadoComponent,
        ListadoNombreComponent,
        ManualListadoPipe,
        ListadoManualComponent,
        DetallesPersonajeComponent,
        NuevoPersonajeComponent,
        ChipHomebrewComponent,
        DetallesRazaComponent,
        ListadoComponent,
        ListadoRazasComponent,
        ListadoConjurosComponent,
        DetallesConjuroComponent,
        ListadoTiposCriaturaComponent,
        DetallesTipoCriaturaComponent,
        DetallesRasgoRacialComponent,
        ListadoRasgoRacialComponent,
        ListadoDotesComponent,
        DetallesDoteComponent,
        TextoManualComponent,
        ...FICHA_DETALLE_COMPONENTES,
        ...CREACION_MARCO_COMPONENTES,
        DescripcionEquipoComponent,
        IdeasIaComponent,
        ModeloIaMenuComponent,
        VozPersonajeComponent,
        ImagenesPersonajeComponent,
        ListadoClasesComponent,
        DetallesClaseComponent,
        ListadoEspecialesComponent,
        DetallesEspecialComponent,
        ListadoRacialesComponent,
        DetallesRacialComponent,
        GeneradorCaracteristicasModalComponent,
        SelectorIdiomaModalComponent,
        SelectorTrucosModalComponent,
        SelectorDominiosModalComponent,
        SelectorAumentosCaracteristicaModalComponent,
        SelectorEspecialidadMagicaModalComponent,
        SelectorDotesModalComponent,
        SelectorEnemigoPredilectoModalComponent,
        SelectorExtraHabilidadModalComponent,
        SelectorFamiliarModalComponent,
        SelectorCompaneroModalComponent,
        SelectorPuntosGolpeModalComponent,
        SelectorVisibilidadPersonajeModalComponent,
        InformacionBasicosModalComponent,
        SelectorClaseOpcionalModalComponent,
        SelectorRazaBaseModalComponent,
        SelectorRacialesOpcionalesModalComponent,
        VentanaDetalleFlotanteComponent,
        DetallesManualComponent,
        ListadoPlantillasComponent,
        DetallesPlantillaComponent,
        ListadoSubtiposComponent,
        DetallesSubtipoComponent,
        DetallesVentajaComponent,
        ListadoVentajasComponent,
        ListadoMonstruosComponent,
        DetallesMonstruoComponent,
        DetallesArmaComponent,
        DetallesArmaduraComponent,
        ListadoArmasComponent,
        ListadoArmadurasComponent,
        ListadoEquipoComponent,
        ListadoObjetosComponent,
        DetallesEquipoComponent,
        TiendaEquipoComponent,
        ConfigurarPiezaComponent,
        TiendaSesionComponent,
        DetallesDeidadComponent,
        ListadoDeidadesComponent,
        DetallesFusionComponent,
        DetallesChakraComponent,
        ListadoFusionesComponent,
        ListadoChakrasComponent,
        FormacionIncarnumComponent,
        ListadoIdiomasComponent,
        DetallesIdiomaComponent,
        FichasDescargaToastHostComponent,
        ManualAutocompleteComponent,
        NuevaDoteComponent,
        NuevaConjuroComponent,
        NuevaRazaComponent,
        RazaEdadesComponent,
        NuevaRacialComponent,
        NuevaPlantillaComponent,
        NuevaMonstruoComponent,
        CatalogoBuscadorComponent,
        NuevaIdiomaComponent,
        NuevoEquipoComponent,
        NuevoRasgoComponent,
        NuevaVentajaComponent,
        NuevaFusionComponent,
        NuevoChakraComponent,
        ListaDeCatalogoComponent,
        NuevoTipoCriaturaComponent,
        NuevoSubtipoComponent,
        NuevaDeidadComponent,
        NuevoManualComponent,
        ListadoManualesComponent,
        NuevoObjetoComponent,
        EquipoMagiaComponent,
        ArmasNaturalesEditorComponent,
        InsercionMarcoComponent,
        NuevaEspecialComponent,
        NuevaClaseComponent,
        HabilidadCustomModalComponent,
        PrerrequisitoEditorHostComponent,
        PrerrequisitosConservadosComponent,
        PrerrequisitoFlagEditorComponent,
        PrerrequisitoValueEditorComponent,
        PrerrequisitoTextEditorComponent,
        PrerrequisitoCatalogEditorComponent,
        PrerrequisitoCatalogValueEditorComponent,
        PrerrequisitoSpecialEditorComponent,
        PrerrequisitoCatalogPairEditorComponent,
    ],
    imports: [
        BrowserModule,
        FormsModule,
        BrowserAnimationsModule,
        CdkMenuModule,
        MatSidenavModule,
        MatIconModule,
        MatInputModule,
        MatFormFieldModule,
        MatButtonModule,
        MatSelectModule,
        MatAutocompleteModule,
        MatCheckboxModule,
        MatRadioModule,
        MatSlideToggleModule,
        MatExpansionModule,
        MatCardModule,
        MatTabsModule,
        MatTableModule,
        MatMenuModule,
        MatChipsModule,
        MatDialogModule,
        MatSortModule,
        MatPaginatorModule,
        MatTooltipModule,
        MatStepperModule,
        ReactiveFormsModule,
        // Independiente: lo usan la creación y el bloque «Avance» del detalle del monstruo, que se carga aparte.
        CreacionAvanceDgComponent,
    ],
    providers: [
        DataServices,
        ...PROVEEDORES_PAGINADOR,
        provideHttpClient(withInterceptorsFromDi()),
        // Las normas de Rol que pide la API al crear: se ofrecen y, si se aceptan, se repite la petición.
        { provide: HTTP_INTERCEPTORS, useClass: NormasCreacionInterceptor, multi: true },
        provideFirebaseApp(() => initializeApp(environment.firebase)),
        // La sesión de Firebase sale del token propio que da la API con la sesión de la plataforma: solo en
        // memoria, sin tokens en el almacenamiento del navegador (ecosistema-kit/ACCESO.md).
        provideAuth(() => initializeAuth(getApp(), { persistence: inMemoryPersistence })),
        provideDatabase(() => {
            forceWebSockets();
            return getDatabase();
        }),
        provideFirestore(() => getFirestore(getApp(), environment.firestoreDatabaseId)),
        // Los alineamientos básicos y sus actitudes, de los datos, para las reglas de toda la web (sin esperar a leerlos).
        provideAppInitializer(() => inject(AlineamientoService).registrarAlArrancar()),
    ],
    // Elementos de la plataforma (<yosi-chat>, <yosi-notificaciones>…), registrados por su SDK.
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    bootstrap: [AppComponent]
})
export class AppModule { }
