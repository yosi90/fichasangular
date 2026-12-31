import { environment as qa } from './environment.qa';

// La web de QA publicada (https://qa-rol.yosiftware.es): la de desarrollo, con la API de QA por su dirección pública.
export const environment = {
    ...qa,
    apiUrl: 'https://qa-fichas-api.yosiftware.es/',
};
