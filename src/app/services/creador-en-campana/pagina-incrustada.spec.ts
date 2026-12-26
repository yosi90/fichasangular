import { direccionSinMarco, leerPaginaIncrustada } from './pagina-incrustada';

describe('la dirección de la página incrustada', () => {
    it('lee la campaña, la cuenta esperada y el modo', () => {
        expect(leerPaginaIncrustada('https://rol.yosiftware.es/incrustado/nuevo-personaje?campana=7&cuenta=u-1&tema=claro'))
            .toEqual({ idCampana: 7, cuentaEsperada: 'u-1', modo: 'claro' });
        expect(leerPaginaIncrustada('https://rol.yosiftware.es/incrustado/nuevo-personaje/?campana=7')).toEqual({ idCampana: 7, cuentaEsperada: null, modo: null });
    });

    it('lo que no vale se queda sin valor', () => {
        expect(leerPaginaIncrustada('https://rol.yosiftware.es/incrustado/nuevo-personaje?campana=abc&cuenta=%20&tema=azul'))
            .toEqual({ idCampana: null, cuentaEsperada: null, modo: null });
    });

    it('cualquier otra dirección es la web de Rol', () => {
        expect(leerPaginaIncrustada('https://rol.yosiftware.es/?vista=nuevo-personaje&campana=7')).toBeNull();
        expect(leerPaginaIncrustada('https://rol.yosiftware.es/incrustado/otra')).toBeNull();
    });

    it('fuera de un marco lleva al enlace normal', () => {
        expect(direccionSinMarco({ idCampana: 7, cuentaEsperada: 'u-1', modo: 'claro' })).toBe('/?vista=nuevo-personaje&campana=7');
        expect(direccionSinMarco({ idCampana: null, cuentaEsperada: null, modo: null })).toBe('/?vista=nuevo-personaje');
    });
});
