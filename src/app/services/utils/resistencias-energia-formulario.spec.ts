import {
    FilaResistenciaEnergia,
    cuerpoDeResistenciasEnergia,
    filasDeResistenciasEnergia,
    problemaDeResistenciaEnergia,
    problemaDeResistenciasEnergia,
} from './resistencias-energia-formulario';

describe('resistencias-energia-formulario', () => {
    const fila = (id: number, valor: number | null, dgsMinimos: number | null = 1, uid = `${id}-${dgsMinimos}`): FilaResistenciaEnergia =>
        ({ id, nombre: id === 5 ? 'Frío' : 'Fuego', uid, valor, dgsMinimos });

    it('lee lo que trae la API y lo devuelve igual en el cuerpo (modificar sin tocar manda lo que llegó)', () => {
        const datos = [{ Id_tipo: 5, Tipo: 'Frío', Valor: 5, Dgs_minimos: 1 }, { Id_tipo: 5, Tipo: 'Frío', Valor: 10, Dgs_minimos: 8 }];
        const filas = filasDeResistenciasEnergia(datos);
        expect(filas.map((f) => [f.id, f.nombre, f.valor, f.dgsMinimos])).toEqual([[5, 'Frío', 5, 1], [5, 'Frío', 10, 8]]);
        expect(cuerpoDeResistenciasEnergia(filas, true)).toEqual([
            { id_tipo: 5, valor: 5, dgs_minimos: 1 }, { id_tipo: 5, valor: 10, dgs_minimos: 8 },
        ]);
    });

    it('en una raza, sin DG', () => {
        expect(cuerpoDeResistenciasEnergia(filasDeResistenciasEnergia([{ Id_tipo: 6, Tipo: 'Fuego', Valor: 10 }]), false))
            .toEqual([{ id_tipo: 6, valor: 10 }]);
    });

    it('comprueba lo mismo que la API: la cifra de 1 a 100, los DG desde 1 y una fila por energía (y DG)', () => {
        expect(problemaDeResistenciaEnergia(fila(5, 0), [], false)).toBe('La cifra va de 1 a 100.');
        expect(problemaDeResistenciaEnergia(fila(5, 101), [], false)).toBe('La cifra va de 1 a 100.');
        expect(problemaDeResistenciaEnergia(fila(5, null), [], false)).toBe('La cifra va de 1 a 100.');
        expect(problemaDeResistenciaEnergia(fila(5, 10, 0), [], true)).toBe('Los DG empiezan en 1.');
        const a = fila(5, 5, 1, 'a');
        expect(problemaDeResistenciaEnergia(a, [a, fila(5, 10, 8, 'b')], false)).toBe('Esa energía ya está.');
        expect(problemaDeResistenciaEnergia(a, [a, fila(5, 10, 8, 'b')], true)).toBeNull();
        expect(problemaDeResistenciasEnergia([fila(6, 200)], false)).toBe('Fuego: la cifra va de 1 a 100.');
        expect(problemaDeResistenciasEnergia([fila(6, 20)], false)).toBeNull();
    });
});
