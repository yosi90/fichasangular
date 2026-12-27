import { reglasDeLaCampana } from './reglas-de-la-campana';

describe('las reglas de una campaña, antes de crear en ella', () => {
    it('sin política no hay nada que enseñar', () => {
        expect(reglasDeLaCampana(null)).toEqual({ limites: [], prohibido: [] });
        expect(reglasDeLaCampana({ nepMaximoPersonajeNuevo: null, permitirObjetosMagicos: true })).toEqual({ limites: [], prohibido: [] });
    });

    it('solo salen las que limitan y lo que no deja usar', () => {
        const reglas = reglasDeLaCampana({
            nepMaximoPersonajeNuevo: 5,
            tiradaMinimaCaracteristica: 8,
            maxTablasDadosCaracteristicas: 2,
            permitirHomebrewGeneral: false,
            permitirPuntuacionesFijas: false,
            permitirVentajasDesventajas: true,
            permitirLineasDeSangre: false,
        });
        expect(reglas.limites).toEqual([
            { nombre: 'Nivel efectivo (NEP)', valor: '5, como mucho' },
            { nombre: 'Tirada mínima de característica', valor: '8' },
            { nombre: 'Tablas de dados', valor: '2, como mucho' },
        ]);
        expect(reglas.prohibido).toEqual(['Homebrew', 'Puntuaciones fijas', 'Líneas de sangre']);
    });

    it('el NEP y el dinero con los que se empieza, en lugar del máximo', () => {
        expect(reglasDeLaCampana({ nepMaximoPersonajeNuevo: 5, nepInicialPersonajeNuevo: 3, dineroInicialPersonajeNuevo: 0 }).limites).toEqual([
            { nombre: 'Nivel efectivo (NEP)', valor: '3' },
            { nombre: 'Dinero al empezar', valor: '0 po' },
        ]);
    });

    it('el homebrew limitado es un límite, no una prohibición', () => {
        expect(reglasDeLaCampana({ permitirHomebrewGeneral: true, maxFuentesHomebrewGeneralesPorPersonaje: 1 }))
            .toEqual({ limites: [{ nombre: 'Homebrew', valor: '1 fuente, como mucho' }], prohibido: [] });
    });

    it('el precio por objeto no sale si no se pueden llevar objetos mágicos', () => {
        expect(reglasDeLaCampana({ permitirObjetosMagicos: true, precioMaximoPorObjeto: 2000 }).limites.map((una) => una.nombre)).toEqual(['Objetos mágicos al empezar']);
        expect(reglasDeLaCampana({ permitirObjetosMagicos: false, precioMaximoPorObjeto: 2000 })).toEqual({ limites: [], prohibido: ['Objetos mágicos'] });
    });
});
