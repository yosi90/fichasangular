import {
    armaduraNaturalConPlantilla,
    desvioConPlantillas,
    desvioDeLaArmaduraNatural,
    filaCaPlantilla,
    normalizarCaModificadores,
    problemaDeCaDePlantilla,
    variosCaDePlantillas,
} from './ca-de-plantillas';

const con = (...filas: any[]) => ({ Ca_modificadores: normalizarCaModificadores(filas) });
const CARISMA = { Id: 6, Nombre: 'Carisma' };
const PEQUENO = { Id: 3, Nombre: 'Pequeño' };

describe('ca-de-plantillas (Ca_modificadores, API 1.80.0)', () => {
    it('la armadura natural se suma, se queda con la mejor, tiene un tope o se sustituye', () => {
        const fila = (Modo: string, Valor: number) => con({ Objetivo: 'natural', Modo, Valor });
        expect(armaduraNaturalConPlantilla(2, fila('suma', 5), 4)).toBe(7);
        // El liche: +5 o la de la criatura, la mejor.
        expect(armaduraNaturalConPlantilla(2, fila('minimo', 5), 4)).toBe(5);
        expect(armaduraNaturalConPlantilla(8, fila('minimo', 5), 4)).toBe(8);
        expect(armaduraNaturalConPlantilla(12, fila('maximo', 9), 4)).toBe(9);
        expect(armaduraNaturalConPlantilla(12, fila('fija', 0), 4)).toBe(0);
        expect(armaduraNaturalConPlantilla(3, { }, 4)).toBe(3);
    });

    it('la fila del tamaño de la criatura manda sobre la que vale a cualquiera', () => {
        const zombi = con({ Objetivo: 'natural', Modo: 'suma', Valor: 2 }, { Objetivo: 'natural', Modo: 'suma', Valor: 1, Tamano: PEQUENO });
        expect(armaduraNaturalConPlantilla(0, zombi, 3)).toBe(1);
        expect(armaduraNaturalConPlantilla(0, zombi, 4)).toBe(2);
        expect(armaduraNaturalConPlantilla(0, con({ Objetivo: 'natural', Modo: 'suma', Valor: 1, Tamano: PEQUENO }), 4)).toBe(0);
    });

    it('los desvíos no se apilan y lo que no tiene tipo se suma, con su característica y su mínimo', () => {
        const erudito = con({ Objetivo: 'desvio', Valor: 5, Caracteristica: CARISMA });
        const vastago = con({ Objetivo: 'desvio', Valor: 0, Caracteristica: CARISMA, Minimo: 1 });
        expect(desvioConPlantillas(0, [erudito, vastago], 4, () => 2)).toBe(7);
        expect(desvioConPlantillas(0, [vastago], 4, () => -2)).toBe(1);
        expect(desvioConPlantillas(0, [{ }, null], 4, () => 9)).toBe(0);
        const santo = con({ Objetivo: 'varios', Valor: 0, Caracteristica: CARISMA });
        expect(variosCaDePlantillas([santo, con({ Objetivo: 'varios', Valor: 2 })], 4, () => 3)).toBe(5);
    });

    it('la armadura natural que pasa a desvío y el desvío que solo mejora', () => {
        const telzhor = con({ Objetivo: 'natural', Modo: 'desvio', Valor: 0 });
        expect(armaduraNaturalConPlantilla(6, telzhor, 4)).toBe(0);
        expect(desvioDeLaArmaduraNatural(6, telzhor, 4)).toBe(6);
        expect(desvioDeLaArmaduraNatural(6, con({ Objetivo: 'natural', Modo: 'fija', Valor: 0 }), 4)).toBe(0);
        const evolucionado = con({ Objetivo: 'desvio', Modo: 'mejora', Valor: 1 });
        expect(desvioConPlantillas(3, [evolucionado], 4, () => 0)).toBe(4);
        expect(desvioConPlantillas(0, [evolucionado], 4, () => 0)).toBe(0);
    });

    it('ignora lo que no conoce y avisa de lo que la API rechazaría', () => {
        expect(normalizarCaModificadores([{ Objetivo: 'otra', Valor: 3 }, null])).toEqual([]);
        const natural = filaCaPlantilla(1);
        expect(problemaDeCaDePlantilla([natural])).toBe('Escribe la cifra.');
        expect(problemaDeCaDePlantilla([{ ...natural, valor: 41 }])).toBe('De -40 a 40.');
        expect(problemaDeCaDePlantilla([{ ...natural, valor: 1 }, { ...filaCaPlantilla(1), valor: 2 }])).toBe('Ya hay otra igual para ese tamaño.');
        expect(problemaDeCaDePlantilla([{ ...natural, valor: 1 }, { ...filaCaPlantilla(1), valor: 2, idTamano: 3 }])).toBeNull();
        expect(problemaDeCaDePlantilla([{ ...filaCaPlantilla(2), idCaracteristica: 6 }])).toBeNull();
    });
});
