import { AlineamientoBasicoCatalogItem } from 'src/app/interfaces/alineamiento';

/*
 * Los alineamientos básicos como los da `GET /alineamientos/basicos` (caché `alineamientos_basicos` 4), con las
 * actitudes de `rol_dev`: 1 Legal, 2 Neutral, 3 Caótico, 4 Bueno y 5 Maligno. Las pruebas los registran al arrancar
 * (`src/test.ts`), como hace la web con los de la caché (`AlineamientoService.registrarAlArrancar`).
 */
const ACTITUDES = {
    legal: { Id: 1, Nombre: 'Legal', Eje: 'ley', Valor: 1 },
    neutralLey: { Id: 2, Nombre: 'Neutral', Eje: 'ley', Valor: 0 },
    caotico: { Id: 3, Nombre: 'Caótico', Eje: 'ley', Valor: -1 },
    bueno: { Id: 4, Nombre: 'Bueno', Eje: 'moral', Valor: 1 },
    neutralMoral: { Id: 2, Nombre: 'Neutral', Eje: 'moral', Valor: 0 },
    maligno: { Id: 5, Nombre: 'Maligno', Eje: 'moral', Valor: -1 },
} as const;

export const ALINEAMIENTOS_BASICOS_DE_PRUEBA: AlineamientoBasicoCatalogItem[] = [
    { Id: 0, Nombre: 'No aplica', Actitudes: [] },
    { Id: 1, Nombre: 'Legal bueno', Actitudes: [ACTITUDES.legal, ACTITUDES.bueno] },
    { Id: 2, Nombre: 'Legal neutral', Actitudes: [ACTITUDES.legal, ACTITUDES.neutralMoral] },
    { Id: 3, Nombre: 'Legal maligno', Actitudes: [ACTITUDES.legal, ACTITUDES.maligno] },
    { Id: 4, Nombre: 'Neutral bueno', Actitudes: [ACTITUDES.neutralLey, ACTITUDES.bueno] },
    { Id: 5, Nombre: 'Neutral auténtico', Actitudes: [ACTITUDES.neutralLey, ACTITUDES.neutralMoral] },
    { Id: 6, Nombre: 'Neutral maligno', Actitudes: [ACTITUDES.neutralLey, ACTITUDES.maligno] },
    { Id: 7, Nombre: 'Caótico bueno', Actitudes: [ACTITUDES.caotico, ACTITUDES.bueno] },
    { Id: 8, Nombre: 'Caótico neutral', Actitudes: [ACTITUDES.caotico, ACTITUDES.neutralMoral] },
    { Id: 9, Nombre: 'Caótico maligno', Actitudes: [ACTITUDES.caotico, ACTITUDES.maligno] },
];
