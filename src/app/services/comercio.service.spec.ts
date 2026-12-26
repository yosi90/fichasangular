import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { environment } from 'src/environments/environment';
import { simularTokenApi } from 'src/testing/simular-token-api';
import { ComercioService } from './comercio.service';

describe('ComercioService', () => {
    let http: { request: jasmine.Spy; };
    let avisar: (campanas: any[]) => void;
    let soltar: jasmine.Spy;
    let servicio: ComercioService;

    beforeEach(() => {
        simularTokenApi('token');
        http = { request: jasmine.createSpy('request').and.returnValue(of({})) };
        soltar = jasmine.createSpy('soltar');
        const campanas = { watchCampaignSummaries: (siguiente: (c: any[]) => void) => { avisar = siguiente; return soltar; } };
        servicio = new ComercioService({ currentUser: { uid: 'u' } } as any, http as any, campanas as any);
    });

    const ultima = () => http.request.calls.mostRecent().args as [string, string, any];

    it('la mercancía manda solo los filtros puestos', async () => {
        await servicio.mercancia(7, 3, { limit: 25, offset: 0, buscar: '', tienda: 'herreria', magica: false, nuevas: false, vista: 'master' });

        const [metodo, ruta, opciones] = ultima();
        expect([metodo, ruta]).toEqual(['GET', `${environment.apiUrl}campanas/7/poblaciones/3/mercancia`]);
        expect(opciones.params.toString()).toBe('limit=25&offset=0&tienda=herreria&magica=false');
        expect(opciones.body).toBeUndefined();
    });

    it('la vista del jugador, y los días de toda la campaña', async () => {
        await servicio.poblacion(7, 3, 'jugador');
        expect(ultima()[2].params.toString()).toBe('vista=jugador');

        await servicio.pasarDias(7, 5);
        expect(ultima()[1]).toBe(`${environment.apiUrl}campanas/7/tiempo`);
        expect(ultima()[2].body).toEqual({ dias: 5 });
    });

    it('las ventas: sin población ni piezas, el cuerpo vacío; con ellas, en su orden', async () => {
        await servicio.consultarVentas(1, null);
        expect(ultima()[2].body).toEqual({});

        await servicio.consultarVentas(1, 3, [{ idPersonajeEquipo: 8, cantidad: 2 }, { idPersonajeEquipo: 4, cantidad: 1 }]);
        expect(ultima()[2].body).toEqual({ idPoblacion: 3, piezas: [{ idPersonajeEquipo: 8, cantidad: 2 }, { idPersonajeEquipo: 4, cantidad: 1 }] });
    });

    it('un error de la API llega con su código y su campo', async () => {
        http.request.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'Ya no está.', code: 'ya_no_esta', field: 'mercancia[0]' } })));

        const error = await servicio.poblaciones(7).catch((e) => e);
        expect(error).toBeInstanceOf(ProfileApiError);
        expect([error.status, error.code, error.field]).toEqual([409, 'ya_no_esta', 'mercancia[0]']);
    });

    it('avisa cuando cambia el comercio de esa campaña, no con la primera lectura ni con el de otra', () => {
        const avisos: (string | null)[] = [];
        const suscripcion = servicio.cambios$(7).subscribe((revision) => avisos.push(revision));

        avisar([{ id: 7, comercioRevision: 'a' }]);
        avisar([{ id: 7, comercioRevision: 'a' }, { id: 8, comercioRevision: 'z' }]);
        expect(avisos).toEqual([]);
        avisar([{ id: 7, comercioRevision: 'b' }]);
        expect(avisos).toEqual(['b']);
        suscripcion.unsubscribe();
        expect(soltar).toHaveBeenCalled();
    });
});
