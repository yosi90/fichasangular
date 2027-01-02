import { filasDeEspaciosEpicos, leerConjurosEpicosDeLaFicha, leerEpico, lineasDeLaCd, notaDelConjuroEpico, textoDelDesarrollo, textoRitual, tiposParaDesarrollar } from './conjuro-epico';

describe('conjuro-epico', () => {
    const parte = (extra: object) => ({ Tipo: 'factor', Simiente: null, Factor: null, Texto: null, Veces: 1, Cambio: null, Multiplica: null, ...extra });
    const bolaInfernal = {
        Cd: 90, Desarrollo: { Po: 810000, Dias: 17, Px: 32400 }, Retroceso_d6: 10, Ritual: null, Solo_divino: false,
        Partes: [
            parte({ Tipo: 'simiente', Simiente: { Id: 10, Nombre: 'Energía' }, Cambio: 19 }),
            parte({ Factor: { Id: 73, Nombre: 'Otro tipo de energía a la vez' }, Veces: 3, Multiplica: 2 }),
            parte({ Tipo: 'a ojo', Texto: 'El doble de radio', Cambio: 6 }),
            parte({ Factor: { Id: 32, Nombre: 'Te hace 1d6 de daño' }, Veces: 10, Cambio: -1 }),
        ],
    };

    it('los de la ficha: de qué Saber salen sus espacios, con qué magia puede desarrollar y lo que cuesta lanzar cada uno', () => {
        const ficha = (falta: 'rangos' | 'conjuros', espacios = 3) => leerConjurosEpicosDeLaFicha({
            espacios: { arcano: espacios, divino: 0 },
            porSaber: [
                { saber: { id: 41, nombre: 'Arcano' }, tipo: 'arcano', rangos: 30, espacios, falta: espacios > 0 ? null : 'rangos' },
                { saber: { id: 47, nombre: 'Religión' }, tipo: 'divino', rangos: 24, espacios: 0, falta },
            ],
            conjuros: [{ id: 9001, nombre: 'Ruina', divino: false, cd: 27, costePx: 2000, retrocesoD6: 10, ritual: { lanzadores: 1, nivel: 9 } }],
        })!;
        expect(leerConjurosEpicosDeLaFicha(null)).toBeNull();
        expect(tiposParaDesarrollar(null)).toEqual([]);
        expect(tiposParaDesarrollar(ficha('rangos'))).toEqual(['arcano']);
        // Con los rangos basta para desarrollarlos, aunque aún no tenga espacios.
        expect(tiposParaDesarrollar(ficha('conjuros'))).toEqual(['arcano', 'divino']);
        expect(filasDeEspaciosEpicos(ficha('rangos'))).toEqual([{ nombre: 'Saber (arcano)', valor: '3 al día', nota: 'Conjuros arcanos' }]);
        expect(filasDeEspaciosEpicos(ficha('conjuros', 0)).map((fila) => fila.nota)).toEqual(['Le faltan rangos', 'No lanza conjuros divinos del nivel que hace falta']);
        expect(notaDelConjuroEpico(ficha('rangos').conjuros[0])).toBe('CD 27, arcano, 2.000 PX y 10d6 de daño al lanzarlo, 1 lanzador más con un espacio de nivel 9');
        expect(textoDelDesarrollo({ Po: 243000, Px: 9720, Dias: 1 })).toBe('243.000 po, 9.720 PX y 1 día');
    });

    it('las partes de la CD, en su orden, con sus veces ya contadas (dos ×2 son un ×3)', () => {
        expect(lineasDeLaCd(leerEpico(bolaInfernal)!.Partes)).toEqual([
            { texto: 'Simiente: Energía', veces: 1, valor: '+19' },
            { texto: 'Otro tipo de energía a la vez', veces: 3, valor: '×4' },
            { texto: 'El doble de radio', veces: 1, valor: '+6' },
            { texto: 'Te hace 1d6 de daño', veces: 10, valor: '−10' },
        ]);
    });

    it('los multiplicadores que bajan la CD, con sus decimales, y la simiente con su texto', () => {
        const partes = leerEpico({ Partes: [
            parte({ Factor: { Id: 159, Nombre: 'Una cúpula en vez de una esfera' }, Multiplica: 0.5 }),
            parte({ Factor: { Id: 160, Nombre: 'Anclado' }, Multiplica: 0.75 }),
            parte({ Simiente: { Id: 17, Nombre: 'Prever' }, Texto: 'adónde va', Cambio: 17 }),
        ] })!.Partes;
        expect(lineasDeLaCd(partes).map((linea) => [linea.texto, linea.valor])).toEqual([
            ['Una cúpula en vez de una esfera', '×0,5'], ['Anclado', '×0,75'], ['Simiente: Prever (adónde va)', '+17'],
        ]);
    });

    it('el ritual, con su reparto si no todos ponen el mismo espacio', () => {
        const ritual = (Lanzadores: number, Nivel: number | null, Espacios?: object[]) => textoRitual(leerEpico({ Ritual: { Lanzadores, Nivel, Espacios } })!.Ritual);
        expect(ritual(12, 9, [{ Lanzadores: 6, Nivel: null }, { Lanzadores: 6, Nivel: 9 }])).toBe('6 lanzadores más con un espacio épico y 6 con uno de nivel 9');
        expect(ritual(1, 9, [{ Lanzadores: 1, Nivel: 9 }])).toBe('1 lanzador más con un espacio de nivel 9');
        expect(ritual(2, null)).withContext('sin Espacios').toBe('2 lanzadores más con un espacio épico');
        expect(textoRitual(leerEpico(bolaInfernal)!.Ritual)).toBeNull();
    });

    it('de la caché, sin lo que sería null', () => {
        const epico = leerEpico({ Cd: 29, Ritual: { Lanzadores: 2, Espacios: { 0: { Lanzadores: 2 } } }, Partes: { 0: { Tipo: 'a ojo', Texto: 'Solo sobre un líquido', Veces: 1, Cambio: -20 } } })!;
        expect(textoRitual(epico.Ritual)).toBe('2 lanzadores más con un espacio épico');
        expect(lineasDeLaCd(epico.Partes)).toEqual([{ texto: 'Solo sobre un líquido', veces: 1, valor: '−20' }]);
        expect(leerEpico(undefined)).toBeNull();
    });
});
