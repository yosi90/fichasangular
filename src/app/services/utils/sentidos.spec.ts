import { RacialDetalle } from 'src/app/interfaces/racial';
import { sentidosMejorados } from './sentidos';

function sentido(Id: number, pies: number, idSentido = 1, marcas: Partial<RacialDetalle> = {}): RacialDetalle {
    return { Id, Nombre: `Visión en la oscuridad ${pies}'`, Sentido: { Id: idSentido, Nombre: 'Visión' }, Alcance_pies: pies, ...marcas } as RacialDetalle;
}

// Los mismos casos que `tests/test_modificadores_de_caracteristica.py` de la API.
describe('sentidos', () => {
    const nombres = (...raciales: RacialDetalle[]) => sentidosMejorados(raciales).map((r) => r.Nombre);

    it('a quien ya lo tenía le llega más lejos', () => {
        expect(nombres(sentido(1, 60), sentido(2, 60, 1, { Pies_si_lo_tiene: 30 }))).toEqual(["Visión en la oscuridad 90'"]);
    });

    it('quien no lo tenía gana el suyo, sin marcas', () => {
        expect(sentidosMejorados([sentido(3, 20, 2), sentido(2, 60, 1, { Pies_si_lo_tiene: 30 })])).toEqual([sentido(3, 20, 2), sentido(2, 60)]);
    });

    it('dos aptitudes que lo mejoran, y el mismo rasgo otra vez', () => {
        expect(nombres(sentido(2, 60, 1, { Pies_si_lo_tiene: 30 }), sentido(4, 30, 1, { Pies_si_lo_tiene: 30 }))).toEqual(["Visión en la oscuridad 90'"]);
        expect(nombres(sentido(1, 60, 1, { Pies_de_mas: 30 }))).toEqual(["Visión en la oscuridad 90'"]);
    });

    it('el rasgo que da a quien ya lo tenía', () => {
        const otro = { Si_lo_tiene: sentido(5, 120) };
        expect(nombres(sentido(2, 60, 1, otro))).toEqual(["Visión en la oscuridad 60'"]);
        expect(nombres(sentido(2, 60), sentido(2, 60, 1, otro))).toEqual(["Visión en la oscuridad 60'", "Visión en la oscuridad 120'"]);
        expect(nombres(sentido(1, 120), sentido(2, 60, 1, otro))).toEqual(["Visión en la oscuridad 120'"]);
    });

    it('uno ya mejorado no crece otra vez, y vuelve a su alcance sin la aptitud', () => {
        const mejora = sentido(2, 60, 1, { Pies_si_lo_tiene: 30 });
        const [mejorado] = sentidosMejorados([sentido(1, 60), mejora]);
        expect(mejorado.Alcance_sin_mejorar).toBe(60);
        expect(nombres(mejorado, mejora)).toEqual(["Visión en la oscuridad 90'"]);
        expect(sentidosMejorados([mejorado])).toEqual([sentido(1, 60)]);
    });
});
