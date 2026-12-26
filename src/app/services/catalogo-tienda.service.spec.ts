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

        await servicio.conjuros();
        await servicio.conjuros();
        expect(conjuros.getConjuros).toHaveBeenCalledTimes(1);
    });
});
