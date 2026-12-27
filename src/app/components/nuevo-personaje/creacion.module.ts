import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatStepperModule } from '@angular/material/stepper';
import { NuevoPersonajeComponent } from './nuevo-personaje.component';
import { PuertaCreadorComponent } from './en-campana/puerta-creador.component';
import { ReglasCampanaComponent } from './en-campana/reglas-campana.component';
import { ChipHomebrewComponent } from './chip-homebrew/chip-homebrew.component';
import { GeneradorCaracteristicasModalComponent } from './generador-caracteristicas-modal/generador-caracteristicas-modal.component';
import { SelectorIdiomaModalComponent } from './selector-idioma-modal/selector-idioma-modal.component';
import { SelectorTrucosModalComponent } from './selector-trucos-modal/selector-trucos-modal.component';
import { SelectorDominiosModalComponent } from './selector-dominios-modal/selector-dominios-modal.component';
import { SelectorAumentosCaracteristicaModalComponent } from './selector-aumentos-caracteristica-modal/selector-aumentos-caracteristica-modal.component';
import { SelectorEspecialidadMagicaModalComponent } from './selector-especialidad-magica-modal/selector-especialidad-magica-modal.component';
import { SelectorDotesModalComponent } from './selector-dotes-modal/selector-dotes-modal.component';
import { SelectorEnemigoPredilectoModalComponent } from './selector-enemigo-predilecto-modal/selector-enemigo-predilecto-modal.component';
import { SelectorExtraHabilidadModalComponent } from './selector-extra-habilidad-modal/selector-extra-habilidad-modal.component';
import { SelectorFamiliarModalComponent } from './selector-familiar-modal/selector-familiar-modal.component';
import { SelectorCompaneroModalComponent } from './selector-companero-modal/selector-companero-modal.component';
import { SelectorPuntosGolpeModalComponent } from './selector-puntos-golpe-modal/selector-puntos-golpe-modal.component';
import { SelectorVisibilidadPersonajeModalComponent } from './selector-visibilidad-personaje-modal/selector-visibilidad-personaje-modal.component';
import { SelectorClaseOpcionalModalComponent } from './selector-clase-opcional-modal/selector-clase-opcional-modal.component';
import { SelectorRazaBaseModalComponent } from './selector-raza-base-modal/selector-raza-base-modal.component';
import { SelectorRacialesOpcionalesModalComponent } from './selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { SelectorLineaDeSangreComponent } from './selector-linea-de-sangre/selector-linea-de-sangre.component';
import { FormacionIncarnumComponent } from './formacion-incarnum/formacion-incarnum.component';
import { TiendaEquipoComponent } from './tienda-equipo/tienda-equipo.component';
import { ConfigurarPiezaComponent } from './configurar-pieza/configurar-pieza.component';
import { TiendaSesionComponent } from '../sesiones/tienda-sesion/tienda-sesion.component';
import { CREACION_PANTALLA_COMPONENTES, CreacionAvanceDgComponent } from './marco';
import { MODULOS_DE_INTERFAZ } from '../modulos-de-interfaz';
import { PiezasComunesModule } from '../piezas-comunes.module';
import { PiezasDeCatalogoModule } from '../piezas-de-catalogo.module';
import { IdeasIaDiferidaComponent } from '../shared/ideas-ia/ideas-ia-diferida.component';
import { MarcaManualPipe } from '../shared/listado-nombre/marca-manual.pipe';

/**
 * El creador de personajes, con sus ventanas, la tienda y la formación de Incarnum. Va fuera del bundle inicial: lo carga
 * `CreadorDiferidoComponent` al abrir «Nuevo personaje», y las sesiones cargan aparte las ventanas suyas que usan.
 * `AppModule` no lo importa ni usa nada de lo que declara.
 */
@NgModule({
    declarations: [
        ...CREACION_PANTALLA_COMPONENTES,
        NuevoPersonajeComponent,
        PuertaCreadorComponent,
        ReglasCampanaComponent,
        ChipHomebrewComponent,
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
        SelectorClaseOpcionalModalComponent,
        SelectorRazaBaseModalComponent,
        SelectorRacialesOpcionalesModalComponent,
        SelectorLineaDeSangreComponent,
        FormacionIncarnumComponent,
        TiendaEquipoComponent,
        ConfigurarPiezaComponent,
        TiendaSesionComponent,
    ],
    imports: [
        CommonModule, ...MODULOS_DE_INTERFAZ, MatStepperModule, PiezasComunesModule, PiezasDeCatalogoModule,
        CreacionAvanceDgComponent, IdeasIaDiferidaComponent, MarcaManualPipe,
    ],
    exports: [NuevoPersonajeComponent, PuertaCreadorComponent],
})
export class CreacionModule { }
