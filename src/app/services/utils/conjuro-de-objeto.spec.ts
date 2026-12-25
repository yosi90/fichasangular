import { normalizeObjeto } from 'src/app/services/utils/equipo-mapper';
import { normalizeConjuroApi } from 'src/app/services/utils/conjuro-mapper';
import { ConjuroDeObjeto, lanzadorMinimoDelObjeto, nivelMasBajoDelConjuro, vaEnElObjeto } from 'src/app/services/utils/conjuro-de-objeto';
import { articuloDeObjeto, desglosePrecio, faltaEnPieza, nuevaPieza, precioEstimado } from 'src/app/services/utils/tienda-equipo';
import { crearObjetoGenericoApi } from 'src/testing/equipo-api';

describe('El conjuro de un objeto genérico (API 1.99.0)', () => {
    const conjuro = (extra: Record<string, unknown> = {}): ConjuroDeObjeto => normalizeConjuroApi({ i: 1, n: 'Piel pétrea', o: true, ...extra });
    const piel = conjuro({ nlm: [{ Nivel: 4, Nivel_lanzador: 7 }], cmat: 250 });
    const curar = conjuro({ i: 2, n: 'Curar', nlm: [{ Nivel: 2, Nivel_lanzador: 4 }, { Nivel: 3, Nivel_lanzador: 5 }] });
    const varita = articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi({ Id: 3, Nombre: 'Varita', Cargas: 50,
        Generico_conjuro: { Precio_por_nivel: 750, Nivel_maximo: 4, Usos_componente_caro: 50 } })));
    const pieza = (c: ConjuroDeObjeto, nivelConjuro: number, nivelLanzador: number) =>
        ({ ...nuevaPieza(varita), idConjuro: c.Id, nombreConjuro: c.Nombre, conjuro: c, nivelConjuro, nivelLanzador });

    it('su nivel más bajo y el nivel de lanzador mínimo de cada nivel; más alto, con metamagia, 2n − 1', () => {
        expect([nivelMasBajoDelConjuro(curar), nivelMasBajoDelConjuro(conjuro())]).toEqual([2, 0]);
        expect([2, 3, 4].map((nivel) => lanzadorMinimoDelObjeto(curar, nivel))).toEqual([4, 5, 7]);
        expect(lanzadorMinimoDelObjeto(conjuro(), 0)).toBe(1);
        expect([nivelMasBajoDelConjuro(null), lanzadorMinimoDelObjeto(null, 4)]).toEqual([0, 1]);
    });

    it('los poderes van en lo psiónico, y nada que pase del nivel máximo', () => {
        const poder = conjuro({ psi: true, nlm: [{ Nivel: 1, Nivel_lanzador: 1 }] });
        const hasta = (nivel: number) => ({ Nivel_maximo: nivel, Exige: null });
        expect([vaEnElObjeto(poder, true, hasta(4)), vaEnElObjeto(poder, false, hasta(4)), vaEnElObjeto(piel, false, hasta(4)), vaEnElObjeto(piel, false, hasta(3)), vaEnElObjeto(piel, false, null)])
            .toEqual([true, false, true, false, true]);
    });

    it('una poción y un tatuaje piden un conjuro que valga', () => {
        const escudo = conjuro({ i: 3, n: 'Escudo', vp: ['tatuaje'], nlm: [{ Nivel: 1, Nivel_lanzador: 1 }] });
        const pocion = { Nivel_maximo: 3, Exige: 'pocion' };
        expect([vaEnElObjeto(escudo, false, pocion), vaEnElObjeto(conjuro({ vp: ['pocion', 'tatuaje'] }), false, pocion),
            vaEnElObjeto(escudo, false, { ...pocion, Exige: 'tatuaje' })]).toEqual([false, true, true]);
        const articulo = articuloDeObjeto(normalizeObjeto(crearObjetoGenericoApi({ Id: 1, Nombre: 'Poción',
            Generico_conjuro: { Precio_por_nivel: 50, Nivel_maximo: 3, Usos_componente_caro: 1, Exige: 'pocion' } })));
        expect(faltaEnPieza({ ...pieza(escudo, 1, 1), articulo }))
            .toBe('«Escudo» no vale. Solo conjuros: con un objetivo, de menos de 1 minuto y no personales');
    });

    it('la varita de piel pétrea suma sus 50 componentes, en proporción si está gastada', () => {
        expect(desglosePrecio(pieza(piel, 4, 7)).map((linea) => [linea.etiqueta, linea.po]))
            .toEqual([['Varita (conjuro de nivel 4, NL 7)', 21000], ['Lo que cuesta lanzarlo (×50)', 12500]]);
        expect(precioEstimado({ ...pieza(piel, 4, 7), cargasRestantes: 25 })).toBe(16750);
    });

    it('dice lo que no vale del nivel y del nivel de lanzador', () => {
        expect(faltaEnPieza(pieza(curar, 1, 9))).toBe('«Curar» es, como poco, de nivel 2');
        expect(faltaEnPieza(pieza(curar, 2, 3))).toBe('A nivel 2 pide, como poco, nivel de lanzador 4');
        expect(faltaEnPieza(pieza(curar, 2, 4))).toBeNull();
    });
});
