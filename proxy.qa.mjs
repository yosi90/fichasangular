// El servidor de desarrollo de QA (`ng serve --configuration qa`): la API, y la página y la cabecera del creador incrustado,
// que en producción ponen `npm run build` y firebase.json.
import { readFileSync } from 'node:fs';
import { get } from 'node:https';
import { RUTA_INCRUSTADA, cspIncrustada, htmlIncrustado, origenesDelMarco } from './scripts/incrustado.mjs';

const CSP = 'Content-Security-Policy';
const angular = JSON.parse(readFileSync(new URL('./angular.json', import.meta.url), 'utf8'));
const { headers: general, allowedHosts: [servidor] } = angular.projects['fichas3.5'].architect.serve.configurations.qa;
const incrustada = cspIncrustada(general[CSP], origenesDelMarco('environment.qa.ts'));

/** El `index.html` de este mismo servidor, que solo está en memoria. */
function pedirIndice({ localAddress, localPort }) {
    return new Promise((resolver, fallar) => {
        get({ host: localAddress, port: localPort, path: '/', rejectUnauthorized: false, headers: { host: servidor } }, async (respuesta) => {
            const partes = [];
            for await (const parte of respuesta)
                partes.push(parte);
            resolver(Buffer.concat(partes).toString('utf8'));
        }).on('error', fallar);
    });
}

export default {
    '/api': {
        target: 'http://127.0.0.1:5010',
        secure: false,
        changeOrigin: true,
        pathRewrite: { '^/api': '' },
        logLevel: 'warn',
    },
    [RUTA_INCRUSTADA]: {
        target: 'http://127.0.0.1:5010',
        bypass: async (peticion, respuesta) => {
            // `bypass` se llama con todas las direcciones, no solo con la de esta entrada.
            if (new URL(peticion.url, 'https://rol').pathname !== RUTA_INCRUSTADA)
                return undefined;
            const html = htmlIncrustado(await pedirIndice(peticion.socket));
            respuesta.setHeader(CSP, incrustada);
            respuesta.setHeader('Content-Type', 'text/html; charset=utf-8');
            respuesta.end(html);
            // Ya está contestada: sin resolver, el servidor no sigue con ella.
            return new Promise(() => undefined);
        },
    },
};
