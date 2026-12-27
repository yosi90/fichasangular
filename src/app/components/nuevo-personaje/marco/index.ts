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

/** El marco de la creación de personaje: lo declara `CreacionModule`, que se carga aparte. */
export const CREACION_PANTALLA_COMPONENTES = [
    CreacionMarcoComponent,
    CreacionCabeceraComponent,
    CreacionCuerpoComponent,
    CreacionPieComponent,
    CreacionPersonajeComponent,
    CreacionVistaPreviaComponent,
    CreacionTipoComponent,
    CreacionEdadComponent,
];

/**
 * El marco con su ventana y lo que falta (los dos, en `PiezasComunesModule`, que también los usan los detalles y las
 * sesiones), para las pruebas que pintan un paso o una ventana de la creación (con `FICHA_DETALLE_COMPONENTES`, que usan
 * la franja y las casillas). El selector de los DG (`CreacionAvanceDgComponent`) es independiente: se importa.
 */
export const CREACION_MARCO_COMPONENTES = [...CREACION_PANTALLA_COMPONENTES, CreacionVentanaComponent, CreacionFaltaComponent];
