import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FICHA_DETALLE_COMPONENTES } from './detalles/ficha';
import { CreacionFaltaComponent } from './nuevo-personaje/marco/creacion-falta.component';
import { CreacionVentanaComponent } from './nuevo-personaje/marco/creacion-ventana.component';
import { InformacionBasicosModalComponent } from './nuevo-personaje/informacion-basicos-modal/informacion-basicos-modal.component';
import { IconoRolComponent } from './shared/icono-rol/icono-rol.component';
import { TextoManualComponent } from './shared/texto-manual/texto-manual.component';

const PIEZAS_COMUNES = [
    ...FICHA_DETALLE_COMPONENTES,
    CreacionFaltaComponent,
    CreacionVentanaComponent,
    InformacionBasicosModalComponent,
    IconoRolComponent,
    TextoManualComponent,
];

/**
 * Las piezas que usan a la vez las pantallas de `AppModule` y los formularios de alta y modificación de los catálogos:
 * la ficha común, la ventana de la creación (la de información la usa), el icono de rol y el texto de manual. Los
 * formularios son independientes (`standalone`) y se cargan aparte, la primera vez que se abre su pestaña
 * (`FormularioDeCatalogoComponent`); no pueden importar lo que declara `AppModule`, así que estas piezas se declaran
 * aquí y las importan los dos.
 */
@NgModule({
    declarations: PIEZAS_COMUNES,
    imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
    exports: PIEZAS_COMUNES,
})
export class PiezasComunesModule { }
