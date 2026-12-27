import { NgModule, CUSTOM_ELEMENTS_SCHEMA, inject, provideAppInitializer } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { environment } from '../environments/environment';


import { AppComponent } from './app.component';
import { NavbarComponent } from './components/base/navbar/navbar.component';
import { ContPrincipalComponent } from './components/base/cont-principal/cont-principal.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatSidenavModule } from '@angular/material/sidenav';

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
import { ListadoComponent } from './components/shared/listado/listado.component';
import { ListadoConjurosComponent } from './components/shared/listado-conjuros/listado-conjuros.component';
import { DetallesConjuroComponent } from './components/detalles/detalles-conjuro/detalles-conjuro.component';
import { ListadoTiposCriaturaComponent } from './components/shared/listado-tipos-criatura/listado-tipos-criatura.component';
import { DetallesTipoCriaturaComponent } from './components/detalles/detalles-tipo-criatura/detalles-tipo-criatura.component';
import { DetallesRasgoRacialComponent } from './components/detalles/detalles-rasgo/detalles-rasgo.component';
import { ListadoRasgoRacialComponent } from './components/shared/listado-rasgo/listado-rasgo.component';
import { ListadoDotesComponent } from './components/shared/listado-dotes/listado-dotes.component';
import { DetallesDoteComponent } from './components/detalles/detalles-dote/detalles-dote.component';
import { MODULOS_DE_INTERFAZ } from './components/modulos-de-interfaz';
import { PiezasComunesModule } from './components/piezas-comunes.module';
import { PiezasDeCatalogoModule } from './components/piezas-de-catalogo.module';
import { CreadorDiferidoComponent } from './components/nuevo-personaje/creador-diferido/creador-diferido.component';
import { DescripcionEquipoComponent } from './components/shared/descripcion-equipo/descripcion-equipo.component';
import { ListadoClasesComponent } from './components/shared/listado-clases/listado-clases.component';
import { ListadoEspecialesComponent } from './components/shared/listado-especiales/listado-especiales.component';
import { DetallesEspecialComponent } from './components/detalles/detalles-especial/detalles-especial.component';
import { ListadoRacialesComponent } from './components/shared/listado-raciales/listado-raciales.component';
import { DetallesRacialComponent } from './components/detalles/detalles-racial/detalles-racial.component';
import { DetallesManualComponent } from './components/detalles/detalles-manual/detalles-manual.component';
import { ListadoPlantillasComponent } from './components/shared/listado-plantillas/listado-plantillas.component';
import { ListadoSubtiposComponent } from './components/shared/listado-subtipos/listado-subtipos.component';
import { DetallesSubtipoComponent } from './components/detalles/detalles-subtipo/detalles-subtipo.component';
import { DetallesVentajaComponent } from './components/detalles/detalles-ventaja/detalles-ventaja.component';
import { ListadoVentajasComponent } from './components/shared/listado-ventajas/listado-ventajas.component';
import { ListadoMonstruosComponent } from './components/shared/listado-monstruos/listado-monstruos.component';
import { DetallesMonstruoComponent } from './components/detalles/detalles-monstruo/detalles-monstruo.component';
import { FichasDescargaToastHostComponent } from './components/shared/fichas-descarga-toast-host/fichas-descarga-toast-host.component';
import { FormularioDeCatalogoComponent } from './components/shared/formulario-de-catalogo/formulario-de-catalogo.component';
import { ListadoManualesComponent } from './components/shared/listado-manuales/listado-manuales.component';
import { DetallesArmaComponent } from './components/detalles/detalles-arma/detalles-arma.component';
import { DetallesArmaduraComponent } from './components/detalles/detalles-armadura/detalles-armadura.component';
import { ListadoArmasComponent } from './components/shared/listado-armas/listado-armas.component';
import { ListadoArmadurasComponent } from './components/shared/listado-armaduras/listado-armaduras.component';
import { ListadoEquipoComponent } from './components/shared/listado-equipo/listado-equipo.component';
import { ListadoObjetosComponent } from './components/shared/listado-objetos/listado-objetos.component';
import { HabilidadesElegidasComponent } from './components/detalles/habilidades-elegidas/habilidades-elegidas.component';
import { DetallesEquipoComponent } from './components/detalles/detalles-equipo/detalles-equipo.component';
import { DetallesDeidadComponent } from './components/detalles/detalles-deidad/detalles-deidad.component';
import { ListadoDeidadesComponent } from './components/shared/listado-deidades/listado-deidades.component';
import { DetallesFusionComponent } from './components/detalles/detalles-fusion/detalles-fusion.component';
import { DetallesChakraComponent } from './components/detalles/detalles-chakra/detalles-chakra.component';
import { ListadoFusionesComponent } from './components/shared/listado-fusiones/listado-fusiones.component';
import { ListadoLineasDeSangreComponent } from './components/shared/listado-lineas-de-sangre/listado-lineas-de-sangre.component';
import { ListadoChakrasComponent } from './components/shared/listado-chakras/listado-chakras.component';
import { ListadoIdiomasComponent } from './components/shared/listado-idiomas/listado-idiomas.component';
import { DetallesIdiomaComponent } from './components/detalles/detalles-idioma/detalles-idioma.component';
import { UserProfileComponent } from './components/base/user-profile/user-profile.component';
import { CampanasGestionComponent } from './components/base/campanas-gestion/campanas-gestion.component';
import { ManualesAdmitidosComponent } from './components/base/campanas-gestion/manuales-admitidos.component';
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
import { BuscadorGlobalComponent } from './components/shared/buscador-global/buscador-global.component';
import { MarcaManualPipe } from './components/shared/listado-nombre/marca-manual.pipe';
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
        ManualesAdmitidosComponent,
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
        BuscadorGlobalComponent,
        ListadoComponent,
        ListadoConjurosComponent,
        DetallesConjuroComponent,
        ListadoTiposCriaturaComponent,
        DetallesTipoCriaturaComponent,
        DetallesRasgoRacialComponent,
        ListadoRasgoRacialComponent,
        ListadoDotesComponent,
        DetallesDoteComponent,
        DescripcionEquipoComponent,
        ListadoClasesComponent,
        ListadoEspecialesComponent,
        DetallesEspecialComponent,
        ListadoRacialesComponent,
        DetallesRacialComponent,
        DetallesManualComponent,
        ListadoPlantillasComponent,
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
        DetallesDeidadComponent,
        ListadoDeidadesComponent,
        DetallesFusionComponent,
        DetallesChakraComponent,
        ListadoFusionesComponent,
        ListadoChakrasComponent,
        ListadoLineasDeSangreComponent,
        ListadoIdiomasComponent,
        DetallesIdiomaComponent,
        FichasDescargaToastHostComponent,
        ListadoManualesComponent,
    ],
    imports: [
        BrowserModule,
        HabilidadesElegidasComponent,
        MarcaManualPipe,
        BrowserAnimationsModule,
        MatSidenavModule,
        ...MODULOS_DE_INTERFAZ,
        PiezasComunesModule,
        PiezasDeCatalogoModule,
        // Los formularios de catálogo, cada uno en su trozo: se cargan la primera vez que se abre su pestaña.
        FormularioDeCatalogoComponent,
        // El creador de personajes, aparte también.
        CreadorDiferidoComponent,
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
