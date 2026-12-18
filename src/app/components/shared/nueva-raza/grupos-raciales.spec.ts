import {
    crearGrupoRacialesRow, filasDeGruposRaciales, gruposRacialesDelCuerpo, problemaDeGruposRaciales, rasgosPorGrupo,
} from './grupos-raciales';

/** Los grupos de rasgos opcionales de una raza (tanda 8z): la fila, su cuerpo y la comprobación que repite la de la API. */
describe('grupos de rasgos de una raza', () => {
    // El fey'ri: cuatro aptitudes del grupo 1 (dos con asterisco, +1 de ajuste) y una sola del 2.
    const RASGOS = [
        { id_racial: 10, opcional: 1, ajuste_nivel: 1 },
        { id_racial: 11, opcional: 1, ajuste_nivel: 1 },
        { id_racial: 12, opcional: 1 },
        { id_racial: 13, opcional: 1 },
        { id_racial: 13, opcional: 1 },
        { id_racial: 20, opcional: 2 },
        { id_racial: 30, opcional: 0 },
        { id_racial: 0, opcional: 3 },
    ];
    const fila = (grupo: number, elecciones: number, maximo: number | null = null) =>
        ({ ...crearGrupoRacialesRow(`g${grupo}`), grupo, elecciones, maximo_con_ajuste: maximo });

    it('cuenta los rasgos distintos de cada grupo opcional, sin los fijos ni las filas vacías', () => {
        expect([...rasgosPorGrupo(RASGOS).entries()]).toEqual([[1, 4], [2, 1]]);
    });

    it('el cuerpo lleva solo las filas con grupo; el tope vacío es sin tope', () => {
        expect(gruposRacialesDelCuerpo([fila(1, 2, 1), fila(0, 1), { ...fila(2, 1), maximo_con_ajuste: '' as any }]))
            .toEqual([{ grupo: 1, elecciones: 2, maximo_con_ajuste: 1 }, { grupo: 2, elecciones: 1, maximo_con_ajuste: null }]);
    });

    it('las filas salen de los Grupos_raciales de la API', () => {
        let n = 0;
        expect(filasDeGruposRaciales([{ Grupo: 1, Elecciones: 4, Maximo_con_ajuste: 1 }, { Grupo: 2, Elecciones: 1, Maximo_con_ajuste: null }], () => `u${n++}`))
            .toEqual([
                { uid: 'u0', grupo: 1, elecciones: 4, maximo_con_ajuste: 1 },
                { uid: 'u1', grupo: 2, elecciones: 1, maximo_con_ajuste: null },
            ]);
        expect(filasDeGruposRaciales(undefined, () => 'x')).toEqual([]);
    });

    it('acepta los grupos que cuadran con los rasgos', () => {
        expect(problemaDeGruposRaciales([fila(1, 4, 1), fila(2, 1)], RASGOS)).toBeNull();
        expect(problemaDeGruposRaciales([], RASGOS)).toBeNull();
    });

    it('rechaza lo que la API rechazaría', () => {
        expect(problemaDeGruposRaciales([fila(1, 2), fila(1, 3)], RASGOS)).toBe('El grupo 1 está repetido.');
        expect(problemaDeGruposRaciales([fila(3, 1)], RASGOS)).toBe('El grupo 3 no tiene rasgos opcionales en esta raza.');
        expect(problemaDeGruposRaciales([fila(1, 0)], RASGOS)).toBe('Los rasgos que se eligen del grupo 1 van de 1 a 20.');
        expect(problemaDeGruposRaciales([fila(1, 5)], RASGOS)).toBe('El grupo 1 tiene 4 rasgos: no se pueden elegir 5.');
        expect(problemaDeGruposRaciales([fila(2, 2)], RASGOS)).toBe('El grupo 2 tiene 1 rasgo: no se pueden elegir 2.');
        expect(problemaDeGruposRaciales([fila(1, 2, 3)], RASGOS)).toBe('En el grupo 1, los rasgos con ajuste van de 0 a los que se eligen (2).');
        expect(problemaDeGruposRaciales([fila(1, 2, -1)], RASGOS)).toContain('los rasgos con ajuste');
    });

    it('el ajuste de nivel de un rasgo opcional va de 0 a 10; el de uno fijo no cuenta', () => {
        expect(problemaDeGruposRaciales([], [{ id_racial: 10, opcional: 1, ajuste_nivel: 11 }])).toBe('El ajuste de nivel de un rasgo va de 0 a 10.');
        expect(problemaDeGruposRaciales([], [{ id_racial: 10, opcional: 0, ajuste_nivel: 11 }])).toBeNull();
    });
});
