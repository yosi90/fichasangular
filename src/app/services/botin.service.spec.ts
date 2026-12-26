import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { simularTokenApi } from 'src/testing/simular-token-api';
import { BotinService } from './botin.service';

describe('BotinService', () => {
    let http: { request: jasmine.Spy; };
    let servicio: BotinService;
    const ultima = () => http.request.calls.mostRecent().args as [string, string, any];
    const claveDe = (llamada: number) => http.request.calls.argsFor(llamada)[2].headers.get('Idempotency-Key');
    const falla = (status: number) => http.request.and.returnValue(throwError(() => new HttpErrorResponse({ status, error: { error: 'No.', code: 'x' } })));

    beforeEach(() => {
        simularTokenApi('token');
        http = { request: jasmine.createSpy('request').and.returnValue(of({})) };
        servicio = new BotinService({ currentUser: { uid: 'u' } } as any, http as any);
    });

    it('coger, devolver y corregir: a su ruta, con el personaje y una clave propia', async () => {
        await servicio.coger(7, 31, { objetos: [{ id: 12, cantidad: 2 }] });
        expect(ultima().slice(0, 2)).toEqual(['POST', `${environment.apiUrl}campanas/7/fondo/coger`]);
        expect(ultima()[2].body).toEqual({ idPersonaje: 31, objetos: [{ id: 12, cantidad: 2 }] });
        expect(ultima()[2].headers.get('Authorization')).toContain('token');

        await servicio.devolver(7, 31, { objetos: [{ idSinIdentificar: 9 }] });
        expect(ultima()[1]).toBe(`${environment.apiUrl}campanas/7/fondo/devolver`);
        await servicio.corregir(7, 31, null, { po: 50 });
        expect(ultima()[2].body).toEqual({ idPersonaje: 31, a: null, po: 50 });
        expect(new Set([claveDe(0), claveDe(1), claveDe(2)]).size).toBe(3);
    });

    it('si no se sabe si llegó, el mismo envío se repite con su clave; con una respuesta, el siguiente es otro', async () => {
        const reparto = { concepto: 'La cueva', fondo: { monedas: { po: 10 } } };
        falla(0);
        await servicio.repartir(7, reparto).catch(() => undefined);
        falla(503);
        await servicio.repartir(7, reparto).catch(() => undefined);
        http.request.and.returnValue(of({ idReparto: 41 }));
        expect(await servicio.repartir(7, reparto)).toBe(41);
        await servicio.repartir(7, reparto);
        expect([claveDe(1), claveDe(2)]).toEqual([claveDe(0), claveDe(0)]);
        expect(claveDe(3)).not.toBe(claveDe(0));

        falla(409);
        await servicio.coger(7, 31, { po: 5 }).catch(() => undefined);
        await servicio.coger(7, 31, { po: 5 }).catch(() => undefined);
        expect(claveDe(4)).not.toBe(claveDe(5));
    });

    it('las partes iguales se miran y se reparten con lo que se ha visto', async () => {
        http.request.and.returnValue(of({ po: 1200, partes: [{ personaje: { id: 31, nombre: 'Sira' }, po: 300, seLoLleva: true }] }));
        expect(await servicio.partesIguales(7)).toEqual({ po: 1200, partes: [{ personaje: { id: 31, nombre: 'Sira' }, po: 300, seLoLleva: true }] });
        expect(ultima()[0]).toBe('GET');
        await servicio.repartirAPartesIguales(7, 1200);
        expect([ultima()[0], ultima()[2].body]).toEqual(['POST', { po: 1200 }]);
    });

    it('un reparto se puede deshacer solo mientras la API lo diga', async () => {
        http.request.and.returnValue(of({ repartos: [{ id: 41, deshacible: true }, { id: 40, deshacible: false }] }));
        expect(await servicio.sePuedeDeshacer(7, 41)).toBeTrue();
        expect(await servicio.sePuedeDeshacer(7, 40)).toBeFalse();
        expect(await servicio.sePuedeDeshacer(7, 39)).toBeFalse();
    });

    it('identificar: solo dice que se descubre si se descubre', async () => {
        await servicio.identificar(7, 12, false);
        expect(ultima()[1]).toBe(`${environment.apiUrl}campanas/7/sin-identificar/12/identificar`);
        expect(ultima()[2].body).toEqual({});
        await servicio.identificar(7, 12, true);
        expect(ultima()[2].body).toEqual({ descubrir: true });
    });
});
