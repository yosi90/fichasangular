import { METODOS_CARACTERISTICAS, esMetodoFijo, leerMetodoCaracteristicas, puntuacionesDelMetodo } from './metodos-caracteristicas';

describe('metodos-caracteristicas', () => {
    it('las puntuaciones estándar son las de los bloques del libro (Manual de monstruos, pág. 290)', () => {
        expect(puntuacionesDelMetodo('estandar')).toEqual([11, 11, 11, 10, 10, 10]);
        expect(esMetodoFijo('estandar')).toBeTrue();
        expect(leerMetodoCaracteristicas('estandar')).toBe('estandar');
        expect(METODOS_CARACTERISTICAS.map((m) => m.clave)).toEqual(['tiradas', 'elite', 'corrientes', 'estandar']);
    });

    it('sin dato o desconocido, las tiradas', () => {
        expect(leerMetodoCaracteristicas(undefined)).toBe('tiradas');
        expect(leerMetodoCaracteristicas('otro')).toBe('tiradas');
        expect(esMetodoFijo('tiradas')).toBeFalse();
    });
});
