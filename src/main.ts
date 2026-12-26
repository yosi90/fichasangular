/// <reference types="@angular/localize" />

import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { direccionSinMarco, leerPaginaIncrustada } from './app/services/creador-en-campana/pagina-incrustada';

// La página incrustada, abierta fuera de un marco, es el enlace normal a lo mismo.
const incrustada = leerPaginaIncrustada(window.location.href);
if (incrustada && window.parent === window)
  window.location.replace(direccionSinMarco(incrustada));
else
  platformBrowserDynamic().bootstrapModule(AppModule)
    .catch(err => console.error(err));
