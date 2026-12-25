import { apilarPorTipo } from './bonificadores-apilados';

describe('apilarPorTipo', () => {
    const cuentan = (apila: boolean, ...valores: number[]) =>
        apilarPorTipo(valores.map((valor) => ({ idTipo: 1, apila, valor }))).map((f) => f.valor).sort((a, b) => a - b);

    it('de un tipo que no se apila, el mejor bonificador y el peor penalizador', () => {
        expect(cuentan(false, 1, -1, 2, -3)).toEqual([-3, 2]);
        expect(cuentan(false, -1, -2)).toEqual([-2]);
    });

    it('de un tipo que se apila, todos', () => {
        expect(cuentan(true, 1, -1, 2, -3)).toEqual([-3, -1, 1, 2]);
    });
});
