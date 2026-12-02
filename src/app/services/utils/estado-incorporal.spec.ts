import { caDelTextoDePlantilla, desvioPorSubtipos, pierdeArmaduraNaturalPorSubtipos, pierdeFuerzaPorSubtipos } from './estado-incorporal';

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

    it('el desvío: el Carisma, como mínimo el del subtipo, con lo que le suma la plantilla', () => {
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, -1)).toBe(1);
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, 3)).toBe(3);
        // El erudito espectral: 5 + Carisma (con Carisma +0, 5; no el mínimo +1 más 5).
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, 0, 5)).toBe(5);
        expect(desvioPorSubtipos(CATALOGO, INCORPORAL, 2, 5)).toBe(7);
        // Sin un subtipo que lo dé: solo lo de sus plantillas.
        expect(desvioPorSubtipos(CATALOGO, FUEGO, 4)).toBe(0);
        expect(desvioPorSubtipos(CATALOGO, FUEGO, 4, 2)).toBe(2);
    });

    it('el número del texto de la CA de una plantilla y a qué cuenta', () => {
        expect(caDelTextoDePlantilla('Deja de contar con cualquier bonificador por armadura natural; a cambio, obtiene un bonificador de desvío que equivale al mayor entre su modificador de Carisma y +1.'))
            .toEqual({ tipo: 'armadura_natural', valor: 1 });
        expect(caDelTextoDePlantilla('Gana un bonificador de desvío a la CA igual a 5 + su modificador de Carisma.')).toEqual({ tipo: 'desvio', valor: 5 });
        expect(caDelTextoDePlantilla('+2 a la CA')).toEqual({ tipo: 'varios', valor: 2 });
        expect(caDelTextoDePlantilla('Cuando se manifiesta, su bonificador de armadura natural es +0, pero gana un desvío.')).toBeNull();
        expect(caDelTextoDePlantilla(null)).toBeNull();
    });
});
