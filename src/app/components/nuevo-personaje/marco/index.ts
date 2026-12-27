import { CreacionCabeceraComponent, CreacionCuerpoComponent, CreacionMarcoComponent, CreacionPieComponent, CreacionVistaPreviaComponent } from './creacion-marco.component';
import { CreacionEdadComponent } from './creacion-edad.component';
import { CreacionFaltaComponent } from './creacion-falta.component';
import { CreacionPersonajeComponent } from './creacion-personaje.component';
import { CreacionTipoComponent } from './creacion-tipo.component';
import { CreacionVentanaComponent } from './creacion-ventana.component';

export { hayVentanaDeCreacionAbierta } from './creacion-ventana.component';
export { CreacionAvanceDgComponent } from './creacion-avance-dg.component';

export * from './creacion';
export type { FaltaPaso } from './creacion-falta.component';
export { modeloTuPersonaje } from './creacion-personaje.component';

/**
 * Los componentes del marco de la creación de personaje. Se declaran juntos en `AppModule` y en las pruebas que pintan un
 * paso o una ventana de la creación (con `FICHA_DETALLE_COMPONENTES`, que usan la franja y las casillas). El selector de los
 * DG (`CreacionAvanceDgComponent`) es independiente: se importa.
 */
export const CREACION_MARCO_COMPONENTES = [
    CreacionMarcoComponent,
    CreacionCabeceraComponent,
    CreacionCuerpoComponent,
    CreacionPieComponent,
    CreacionPersonajeComponent,
    CreacionVentanaComponent,
    CreacionVistaPreviaComponent,
    CreacionTipoComponent,
    CreacionEdadComponent,
    CreacionFaltaComponent,
];
