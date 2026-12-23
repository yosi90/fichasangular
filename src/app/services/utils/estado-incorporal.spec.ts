import { desvioPorSubtipos, pierdeArmaduraNaturalPorSubtipos, pierdeFuerzaPorSubtipos } from './estado-incorporal';

describe('estado-incorporal (C23, MM, págs. 306 y 312)', () => {
    const CATALOGO = [
        { Id: 1, Nombre: 'Incorporal', Pierde_fuerza: true, Pierde_armadura_natural: true, Desvio_carisma_minimo: 1 },
        { Id: 2, Nombre: 'Fuego', Pierde_fuerza: false, Pierde_armadura_natural: false, Desvio_carisma_minimo: null },
    ] as any;
    const INCORPORAL = [{ Id: 1, Nombre: 'Incorporal' }];
    const FUEGO = [{ Id: 2, Nombre: 'Fuego' }];

    it('sin Fuerza y sin armadura natural, por el dato de sus subtipos', () => {
        expect(pierdeFuerzaPorSubtipos(CATALOGO, INCORPORAL)).toBeTrue();
        expect(pierdeArmaduraNaturalPorSubtipos(CATALOGO, INCORPORAL)).toBeTrue();
        expect(pierdeFuerzaPorSubtipos(CATALOGO, FUEGO)).toBeFalse();
        expect(pierdeArmaduraNaturalPorSubtipos(null, INCORPORAL)).toBeFalse();
    });

    it('el desvío: el Carisma, como mínimo el del subtipo', () => {
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, -1)).toBe(1);
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, 3)).toBe(3);
        expect(desvioPorSubtipos(CATALOGO, FUEGO, 4)).toBe(0);
    });
});
