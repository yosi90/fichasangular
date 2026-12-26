import { MensajeDelMarco, MensajeroDelMarco, VentanaConMarco } from './mensajes-del-marco';

const CRONICA = 'https://cronica.yosiftware.es';
const OTRA = 'https://cronica.dev.yosiftware.es';

function ventanaFalsa(ancestro: string | null, referrer: string = '') {
    const marco = { postMessage: jasmine.createSpy('postMessage') };
    let oyente: ((evento: unknown) => void) | null = null;
    const ventana = {
        parent: marco,
        location: { ancestorOrigins: ancestro ? [ancestro] : undefined },
        document: { referrer },
        addEventListener: (_: string, nuevo: (evento: unknown) => void) => { oyente = nuevo; },
        removeEventListener: () => { oyente = null; },
    } as unknown as VentanaConMarco;
    return { ventana, marco, llega: (evento: unknown) => oyente?.(evento) };
}

describe('MensajeroDelMarco', () => {
    it('manda con nombre, versión y campaña, al origen exacto de quien enmarca', () => {
        const { ventana, marco } = ventanaFalsa(OTRA);
        new MensajeroDelMarco(ventana, [CRONICA, OTRA]).enviar(7, { tipo: 'creado', idPersonaje: 12 });
        expect(marco.postMessage.calls.allArgs()).toEqual([
            [{ nombre: 'rol.nuevo-personaje', version: 1, idCampana: 7, tipo: 'creado', idPersonaje: 12 }, OTRA],
        ]);
    });

    it('sin `ancestorOrigins` (Firefox), por la página que la ha cargado', () => {
        const { ventana, marco } = ventanaFalsa(null, `${CRONICA}/partida/3`);
        new MensajeroDelMarco(ventana, [CRONICA, OTRA]).enviar(7, { tipo: 'cargado' });
        expect(marco.postMessage.calls.allArgs().map(([, destino]) => destino)).toEqual([CRONICA]);
    });

    it('si no se sabe quién enmarca, a los de la lista: nunca a cualquiera', () => {
        for (const [ancestro, referrer] of [[null, ''], ['https://otra.example', 'https://otra.example/']] as const) {
            const { ventana, marco } = ventanaFalsa(ancestro, referrer);
            new MensajeroDelMarco(ventana, [CRONICA, OTRA]).enviar(7, { tipo: 'cargado' });
            expect(marco.postMessage.calls.allArgs().map(([, destino]) => destino)).toEqual([CRONICA, OTRA]);
        }
    });

    it('solo atiende a la ventana que la enmarca, de un origen de la lista, con el nombre y la versión', () => {
        const { ventana, marco, llega } = ventanaFalsa(null);
        const recibidos: MensajeDelMarco[] = [];
        const mensajero = new MensajeroDelMarco(ventana, [CRONICA, OTRA]);
        const dejar = mensajero.escuchar((mensaje) => recibidos.push(mensaje));
        const data = { nombre: 'rol.nuevo-personaje', version: 1, tipo: 'tema', tema: 'claro' };
        llega({ source: marco, origin: 'https://otra.example', data });
        llega({ source: {}, origin: CRONICA, data });
        llega({ source: marco, origin: CRONICA, data: { ...data, nombre: 'otro' } });
        llega({ source: marco, origin: CRONICA, data: { ...data, version: 2 } });
        llega({ source: marco, origin: CRONICA, data: null });
        llega({ source: marco, origin: CRONICA, data: { ...data, tipo: undefined } });
        expect(recibidos).toEqual([]);

        llega({ source: marco, origin: CRONICA, data });
        expect(recibidos.map((mensaje) => mensaje['tema'])).toEqual(['claro']);
        // Ya se sabe quién es: solo a él.
        mensajero.enviar(7, { tipo: 'cancelado' });
        expect(marco.postMessage.calls.allArgs().map(([, destino]) => destino)).toEqual([CRONICA]);

        dejar();
        llega({ source: marco, origin: CRONICA, data });
        expect(recibidos.length).toBe(1);
    });
});
