import { FichaArmasNaturalesComponent } from './ficha-armas-naturales.component';
import { FichaBloqueComponent } from './ficha-bloque.component';
import { FichaCabeceraComponent } from './ficha-cabecera.component';
import { FichaCasillasComponent } from './ficha-casillas.component';
import { FichaCaracteristicasComponent } from './ficha-caracteristicas.component';
import { FichaCompetenciasComponent } from './ficha-competencias.component';
import { FichaCuerpoComponent } from './ficha-cuerpo.component';
import { FichaDatosComponent } from './ficha-datos.component';
import { FichaDetalleComponent } from './ficha-detalle.component';
import { FichaFranjaComponent } from './ficha-franja.component';
import { FichaHabilidadesComponent } from './ficha-habilidades.component';
import { FichaLanzamientoComponent } from './ficha-lanzamiento.component';
import { FichaLateralComponent } from './ficha-lateral.component';
import { FichaPrerrequisitosComponent } from './ficha-prerrequisitos.component';
import { FichaRasgosDeLineaComponent } from './ficha-rasgos-de-linea.component';
import { FichaSeccionComponent } from './ficha-seccion.component';

export * from './ficha';
export * from './criatura';
export * from './personaje';
export * from './incarnum';

/**
 * Los componentes de la ficha común de los detalles. Se declaran juntos en `AppModule` y en las pruebas de cada
 * pantalla (que declaran además `TextoManualComponent`, que usan la cabecera y las secciones).
 */
export const FICHA_DETALLE_COMPONENTES = [
    FichaDetalleComponent,
    FichaCabeceraComponent,
    FichaDatosComponent,
    FichaCuerpoComponent,
    FichaSeccionComponent,
    FichaLanzamientoComponent,
    FichaLateralComponent,
    FichaBloqueComponent,
    FichaPrerrequisitosComponent,
    FichaHabilidadesComponent,
    FichaCaracteristicasComponent,
    FichaFranjaComponent,
    FichaCasillasComponent,
    FichaArmasNaturalesComponent,
    FichaCompetenciasComponent,
    FichaRasgosDeLineaComponent,
];
