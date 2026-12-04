// El arranque de las pruebas (`angular.json`, `test.options.main`): el entorno de Angular, como el que pone el builder
// por defecto, y los alineamientos básicos registrados como los registra la web al arrancar (de los datos, no del código).
import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { registrarAlineamientosBasicos } from 'src/app/services/utils/alineamiento-contrato';
import { ALINEAMIENTOS_BASICOS_DE_PRUEBA } from 'src/testing/alineamientos-basicos';

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting(), {
    errorOnUnknownElements: true,
    errorOnUnknownProperties: true,
});

registrarAlineamientosBasicos(ALINEAMIENTOS_BASICOS_DE_PRUEBA);
