import { of, throwError } from 'rxjs';
import { crearArmaApi, crearArmaduraApi } from 'src/testing/equipo-api';
import { normalizeArma } from './arma.service';
import { normalizeArmadura } from './armadura.service';
import { CatalogoTiendaService } from './catalogo-tienda.service';

describe('CatalogoTiendaService', () => {
    it('lee el catálogo una vez; si algo falla, la próxima vez lo vuelve a pedir', async () => {
        const armas = { getArmas: jasmine.createSpy().and.returnValue(throwError(() => new Error('sin red'))) };
        const armaduras = { getArmaduras: jasmine.createSpy().and.returnValue(of([normalizeArmadura(crearArmaduraApi())])) };
        const conjuros = { getConjuros: jasmine.createSpy().and.returnValue(of([{ Id: 1, Nombre: 'Luz' }])) };
        const servicio = new CatalogoTiendaService(armas as any, armaduras as any, { getMuniciones: () => of([]) } as any, conjuros as any);

        expect((await servicio.articulos()).length).toBe(1);
        armas.getArmas.and.returnValue(of([normalizeArma(crearArmaApi())]));
        expect((await servicio.articulos()).length).toBe(2);
        await servicio.articulos();
        expect(armas.getArmas).toHaveBeenCalledTimes(2);

        // Vacío, se vuelve a pedir; quien los pide a la vez comparte la lectura.
        conjuros.getConjuros.and.returnValue(of([]));
        expect(await servicio.conjuros()).toEqual([]);
        conjuros.getConjuros.and.returnValue(of([{ Id: 1, Nombre: 'Luz' }]));
        const [unos, otros] = await Promise.all([servicio.conjuros(), servicio.conjuros()]);
        expect([unos.length, otros.length, (await servicio.conjuros()).length]).toEqual([1, 1, 1]);
        expect(conjuros.getConjuros).toHaveBeenCalledTimes(2);
    });
});
