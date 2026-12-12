import { Clase } from 'src/app/interfaces/clase';
import {
    bonificadoresDeDotes,
    calcularGradosSumados,
    correrDeDotes,
    combinarReduccionesDano,
    conGradosDeMas,
    conTotal,
    cumpleGradoPedido,
    gradoDeLasFilas,
    idTotalDelEspecial,
    origenSegunExClase,
    otorgadasSegunExClaseEnNivel,
    resistenciaConjurosConDotes,
} from './totales-ficha';
import { normalizeClase } from '../clase.service';
import { ID_SENTIDO_TRAMPAS, barbaroConSustitucionApi } from 'src/testing/sustituciones-api';

/** Una clase con sus filas de especiales: `[nivel, idEspecial, nombre, extra, grado]`. */
function clase(nombre: string, filas: Array<[number, number, string, string, { Sumable?: boolean; Id_especial?: number | null; Otorga?: boolean; }]>): Clase {
    const niveles = new Map<number, any[]>();
    filas.forEach(([nivel, id, especial, extra, grado]) => niveles.set(nivel, [...(niveles.get(nivel) ?? []), {
        Nivel: nivel,
        Extra: extra,
        Especial: {
            Id: id, Nombre: especial, Grado: { Sumable: grado.Sumable === true, Id_especial: grado.Id_especial ?? null },
            Otorga_enemigo_predilecto: grado.Otorga === true,
        },
    }]));
    return {
        Nombre: nombre,
        Desglose_niveles: [...niveles.entries()].map(([Nivel, Especiales]) => ({ Nivel, Especiales })),
    } as unknown as Clase;
}

const SUMABLE = { Sumable: true };

describe('totales-ficha', () => {
    it('lee el grado de las filas y escribe el extra con el total', () => {
        // La cifra de cada extra, con `primerEntero`: «6d6» es 6 y «+12 PG», 12.
        expect(gradoDeLasFilas([{ nivel: 11, extra: '6d6' }])).toBe(6);
        expect(gradoDeLasFilas([{ nivel: 1, extra: '+12 PG' }])).toBe(12);
        expect(gradoDeLasFilas([{ nivel: 1, extra: '1d6' }, { nivel: 3, extra: '2d6' }])).toBe(2);
        // Sin cifra, cuántos niveles distintos tienen fila (el asesino 1-9).
        expect(gradoDeLasFilas([{ nivel: 1, extra: 'Nada' }, { nivel: 3, extra: 'Nada' }, { nivel: 5, extra: '' }])).toBe(3);
        expect(gradoDeLasFilas([])).toBe(0);
        expect(conTotal('1d6', 5)).toBe('5d6');
        expect(conTotal('1/día', 3)).toBe('3/día');
        expect(conTotal(null, 4)).toBe('4');
    });

    it('sabe a qué especial suman los grados de uno', () => {
        expect(idTotalDelEspecial({ Id: 7, Grado: { Sumable: true, Id_especial: null } })).toBe(7);
        expect(idTotalDelEspecial({ Id: 9, Grado: { Sumable: false, Id_especial: 7 } })).toBe(7);
        expect(idTotalDelEspecial({ Id: 9, Grado: { Sumable: false, Id_especial: null } })).toBeNull();
        expect(idTotalDelEspecial({ Id: 9 })).toBeNull();
    });

    it('suma los grados de cada clase y de las dotes, con el extra escrito con el total', () => {
        const picaro = clase('Pícaro', [[1, 7, 'Ataque furtivo', '1d6', SUMABLE], [3, 7, 'Ataque furtivo', '2d6', SUMABLE], [5, 7, 'Ataque furtivo', '3d6', SUMABLE]]);
        const asesino = clase('Asesino', [[1, 7, 'Ataque furtivo', '1d6', SUMABLE], [3, 7, 'Ataque furtivo', '2d6', SUMABLE]]);
        const grados = calcularGradosSumados(
            [{ clase: picaro, nivel: 5 }, { clase: asesino, nivel: 3 }],
            () => true,
            [
                { nombre: 'Ataque furtivo mejorado', gradosEspecial: [{ Id_especial: 7, Cantidad: 1 }] },
                { nombre: 'Ataque furtivo mejorado', gradosEspecial: [{ Id_especial: 7, Cantidad: 1 }] },
                // Sin sus prerrequisitos no suma.
                { nombre: 'Otra', gradosEspecial: [{ Id_especial: 7, Cantidad: 4 }], cuenta: false },
            ],
        );
        expect(grados).toEqual([{
            idEspecial: 7,
            especial: 'Ataque furtivo',
            total: 7,
            extra: '7d6',
            origenes: [{ origen: 'Asesino', grado: 2 }, { origen: 'Pícaro', grado: 3 }, { origen: 'Ataque furtivo mejorado', grado: 2 }],
        }]);
    });

    it('solo cuenta las filas hasta su nivel y los especiales que tiene', () => {
        const picaro = clase('Pícaro', [[1, 7, 'Ataque furtivo', '1d6', SUMABLE], [3, 7, 'Ataque furtivo', '2d6', SUMABLE]]);
        expect(calcularGradosSumados([{ clase: picaro, nivel: 2 }], () => true, [])[0].total).toBe(1);
        expect(calcularGradosSumados([{ clase: picaro, nivel: 3 }], () => false, [])).toEqual([]);
    });

    it('una dote sola no da el especial', () => {
        const guerrero = clase('Guerrero', []);
        expect(calcularGradosSumados([{ clase: guerrero, nivel: 5 }], () => true,
            [{ nombre: 'Ataque furtivo mejorado', gradosEspecial: [{ Id_especial: 7, Cantidad: 1 }] }])).toEqual([]);
    });

    it('cuenta los grados de un especial en el total de otro, con el nombre y la plantilla de ese otro', () => {
        const barbaro = clase('Bárbaro', [[1, 3, 'Furia', '1/día', SUMABLE], [4, 3, 'Furia', '2/día', SUMABLE]]);
        const totemico = clase('Furioso totémico', [[2, 11, 'Furia adicional', '+1/día', { Id_especial: 3 }]]);
        const [furia] = calcularGradosSumados([{ clase: barbaro, nivel: 4 }, { clase: totemico, nivel: 2 }], () => true, []);
        expect(furia.idEspecial).toBe(3);
        expect(furia.especial).toBe('Furia');
        expect(furia.total).toBe(3);
        expect(furia.extra).toBe('3/día');
    });

    it('un prerrequisito de grado se cumple con el total', () => {
        const grados = [{ idEspecial: 7, especial: 'Ataque furtivo', total: 5, extra: '5d6', origenes: [] }];
        expect(cumpleGradoPedido({ Id_especial: 7, Extra: '5d6' }, grados)).toBeTrue();
        expect(cumpleGradoPedido({ Id_especial: 7, Extra: '6d6' }, grados)).toBeFalse();
        expect(cumpleGradoPedido({ Id_especial: 0, Clase_especial: 'Ataque furtivo', Extra: '3d6' }, grados)).toBeTrue();
        // Sin número en el extra o sin ese total, la comparación de siempre.
        expect(cumpleGradoPedido({ Id_especial: 7, Extra: 'Elegir' }, grados)).toBeNull();
        expect(cumpleGradoPedido({ Id_especial: 8, Extra: '1d6' }, grados)).toBeNull();
        expect(cumpleGradoPedido({ Id_especial: 7, Extra: '1d6' }, [])).toBeNull();
        // Sin extra, lo cumple quien tiene grados de él, también de una aptitud que cuenta en él (tanda 8c, H7).
        expect(cumpleGradoPedido({ Id_especial: 7 }, grados)).toBeTrue();
        expect(cumpleGradoPedido({ Id_especial: 7, Extra: 'Nada' }, grados)).toBeTrue();
        expect(cumpleGradoPedido({ Id_especial: 8 }, grados)).toBeNull();
    });

    it('apila la RD que se apila sobre la mejor «/-» que no se apila, en una sola entrada', () => {
        expect(combinarReduccionesDano([
            { Modificador: '5/-', Origen: 'Reducción del daño' },
            { Modificador: '2/-', Origen: 'Otra aptitud' },
            { Modificador: '3/-', Origen: 'Piel gruesa', seApila: true },
            { Modificador: '5/plata', Origen: 'Licántropo' },
        ])).toEqual([
            { Modificador: '5/plata', Origen: 'Licántropo' },
            { Modificador: '8/-', Origen: 'Reducción del daño, Piel gruesa' },
        ]);
        // Sin ninguna que se apile, como estaban.
        expect(combinarReduccionesDano([{ Modificador: '5/-', Origen: 'A' }, { Modificador: '2/-', Origen: 'B' }]))
            .toEqual([{ Modificador: '5/-', Origen: 'A' }, { Modificador: '2/-', Origen: 'B' }]);
        // Solo las que se apilan: su suma.
        expect(combinarReduccionesDano([
            { Modificador: '3/-', Origen: 'Piel gruesa', seApila: true },
            { Modificador: '3/-', Origen: 'Piel gruesa', seApila: true },
        ])).toEqual([{ Modificador: '6/-', Origen: 'Piel gruesa' }]);
    });

    it('suma la RC de las dotes sobre la más alta que ya tiene', () => {
        const dotes = [{ origen: 'Resistencia a conjuros mejorada', valor: 2 }, { origen: 'Resistencia a conjuros mejorada', valor: 2 }];
        expect(resistenciaConjurosConDotes([{ Modificador: '18', Origen: 'Drow' }, { Modificador: '25', Origen: 'Monje' }], dotes))
            .toEqual([{ Modificador: '18', Origen: 'Drow' }, { Modificador: '29', Origen: 'Monje, Resistencia a conjuros mejorada' }]);
        // Escrita como texto, la suma detrás.
        expect(resistenciaConjurosConDotes([{ Modificador: '11 + nivel de clase', Origen: 'Drow' }], dotes))
            .toEqual([{ Modificador: '11 + nivel de clase + 4', Origen: 'Drow, Resistencia a conjuros mejorada' }]);
        // Sin RC, las dotes no dan ninguna.
        expect(resistenciaConjurosConDotes([], dotes)).toEqual([]);
        expect(resistenciaConjurosConDotes([{ Modificador: '18', Origen: 'Drow' }], [])).toEqual([{ Modificador: '18', Origen: 'Drow' }]);
    });

    it('las filas del mismo enemigo predilecto fijo son un grado (el matagigantes gnomo; tanda 8b)', () => {
        const explorador = clase('Explorador', [[1, 5, 'Enemigo predilecto', 'Primero', SUMABLE], [5, 5, 'Enemigo predilecto', 'Segundo', SUMABLE]]);
        const matagigantes = clase('Matagigantes gnomo', [1, 4, 7, 10].map((nivel) => [nivel, 5, 'Enemigo predilecto', 'Nada', SUMABLE] as [number, number, string, string, { Sumable: boolean; }]));
        matagigantes.Desglose_niveles.forEach((detalle) => detalle.Especiales.forEach((fila) => (fila as any).Id_enemigo_predilecto_fijo = 18));
        const grados = calcularGradosSumados([{ clase: explorador, nivel: 5 }, { clase: matagigantes, nivel: 10 }], () => true, []);
        expect(grados[0].total).toBe(3);
        expect(grados[0].origenes).toEqual([{ origen: 'Explorador', grado: 2 }, { origen: 'Matagigantes gnomo', grado: 1 }]);
    });

    describe('el total de los enemigos predilectos, de los elegidos (C4 de la revisión de la tanda 8b)', () => {
        const ENEMIGO = { Sumable: true, Otorga: true };
        const explorador = clase('Explorador', [1, 5, 10, 15, 20].map((nivel, i) =>
            [nivel, 38, 'Enemigo predilecto', ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto'][i], ENEMIGO] as [number, number, string, string, typeof ENEMIGO]));
        const matagigantes = clase('Matagigantes gnomo', [1, 4, 7, 10].map((nivel) => [nivel, 38, 'Enemigo predilecto', 'Nada', ENEMIGO] as [number, number, string, string, typeof ENEMIGO]));
        matagigantes.Desglose_niveles.forEach((detalle) => detalle.Especiales.forEach((fila) => (fila as any).Id_enemigo_predilecto_fijo = 18));
        const elfo = clase('Explorador elfo', [[1, 15341, 'Enemigo predilecto (explorador elfo)', 'Nada', { Otorga: true }]]);

        it('explorador 15 que ya tenía a los gigantes, con matagigantes 1: cuatro, no cinco', () => {
            const [enemigo] = calcularGradosSumados([{ clase: explorador, nivel: 15 }, { clase: matagigantes, nivel: 1 }], () => true, [], undefined, 4);
            expect([enemigo.especial, enemigo.total, enemigo.extra]).toEqual(['Enemigo predilecto', 4, '4']);
            // Los orígenes, de las filas, son informativos.
            expect(enemigo.origenes).toEqual([{ origen: 'Explorador', grado: 4 }, { origen: 'Matagigantes gnomo', grado: 1 }]);
        });

        it('el explorador de los Escudos de Colmillo 5 (sin el enemigo del 5.º): uno', () => {
            expect(calcularGradosSumados([{ clase: explorador, nivel: 5 }], () => true, [], undefined, 1)[0].total).toBe(1);
        });

        it('el explorador elfo 10 con Corazón firme, sin el especial del explorador: dos; y el gnomo o el kóbold, los suyos', () => {
            const tieneElSuyo = (id: number) => id === 15341;
            const grados = calcularGradosSumados([{ clase: explorador, nivel: 10 }], tieneElSuyo, [], [explorador, elfo], 2);
            expect(grados).toEqual([{ idEspecial: 38, especial: 'Enemigo predilecto', total: 2, extra: '2', origenes: [] }]);
            expect(calcularGradosSumados([{ clase: explorador, nivel: 20 }], tieneElSuyo, [], [explorador], 5)[0].total).toBe(5);
        });

        it('sin enemigos elegidos no sale, aunque sus clases tengan la fila', () => {
            expect(calcularGradosSumados([{ clase: explorador, nivel: 5 }], () => true, [])).toEqual([]);
        });

        it('pide «Enemigo predilecto (5)» con el total (C5)', () => {
            const grados = calcularGradosSumados([{ clase: explorador, nivel: 15 }, { clase: matagigantes, nivel: 1 }], () => true, [], undefined, 5);
            expect(cumpleGradoPedido({ Id_especial: 38, Extra: '5' }, grados)).toBeTrue();
            expect(cumpleGradoPedido({ Id_especial: 38, Extra: '5' },
                calcularGradosSumados([{ clase: explorador, nivel: 15 }, { clase: matagigantes, nivel: 1 }], () => true, [], undefined, 4))).toBeFalse();
        });
    });

    it('los niveles que cuentan como de otra clase leen su tabla (la furia del ojo de Gruumsh, como bárbaro; tanda 8b)', () => {
        const barbaro = { ...clase('Bárbaro', [[1, 3, 'Furia', '1/día', SUMABLE], [4, 3, 'Furia', '2/día', SUMABLE], [8, 3, 'Furia', '3/día', SUMABLE]]), Id: 2 } as Clase;
        const ojo = { ...clase('Ojo de Gruumsh', [[1, 3, 'Furia', 'Nada', SUMABLE]]), Id: 40 } as Clase;
        (ojo.Desglose_niveles[0].Especiales[0] as any).Cuenta_como_clase = { Id: 2, Nombre: 'Bárbaro' };
        const catalogo = [barbaro, ojo];
        // Solo el ojo 1: la fila del 1 del bárbaro, 1/día, aunque no tenga niveles de bárbaro.
        const solo = calcularGradosSumados([{ clase: ojo, nivel: 1 }], () => true, [], catalogo);
        expect([solo[0].total, solo[0].extra]).toEqual([1, '1/día']);
        // Bárbaro 7 y ojo 1: como un bárbaro 8, 3/día.
        const con = calcularGradosSumados([{ clase: barbaro, nivel: 7 }, { clase: ojo, nivel: 1 }], () => true, [], catalogo);
        expect([con[0].total, con[0].extra]).toEqual([3, '3/día']);
        expect(con[0].origenes).toEqual([{ origen: 'Bárbaro', grado: 2 }, { origen: 'Ojo de Gruumsh', grado: 1 }]);
        // Bárbaro 4 y ojo 1: como un bárbaro 5, sigue en 2/día.
        expect(calcularGradosSumados([{ clase: barbaro, nivel: 4 }, { clase: ojo, nivel: 1 }], () => true, [], catalogo)[0].total).toBe(2);
    });

    it('Velocidad épica no suma con armadura pesada (tanda 8b)', () => {
        const suman = bonificadoresDeDotes([{ nombre: 'Velocidad épica', modificadores: { Correr: 30, Pierde_armadura: 3 } }]);
        expect(suman.correr).toEqual([{ origen: 'Velocidad épica', extra: null, valor: 30, pierdeArmadura: 3 }]);
        expect([0, 1, 2, 3].map((armadura) => correrDeDotes(suman, armadura))).toEqual([30, 30, 30, 0]);
        const sin = bonificadoresDeDotes([{ nombre: 'Otra', modificadores: { Correr: 10 } }]);
        expect(sin.correr[0].pierdeArmadura).toBeUndefined();
        expect(correrDeDotes(sin, 3)).toBe(10);
    });

    describe('lo que da una clase según los niveles de otra clase ex (el paladín caído del guardia negro; tanda 8e)', () => {
        const PALADIN = 11;
        const ref = (Id: number, Nombre: string) => ({ Id, Nombre });
        const fila = (nivelEx: number, id: number, nombre: string, extra: string, nivel = 1) => ({
            Clase_ex: ref(PALADIN, 'Paladín'), Nivel_ex: nivelEx, Nivel: nivel, Especial: ref(id, nombre), Extra: ref(0, extra),
        });
        // El guardia negro: castigar al bien sin cifra a 2.º, 5.º y 10.º y ataque furtivo 1d6 a 4.º, 2d6 a 7.º.
        const guardia = {
            ...clase('Guardia negro', [[2, 20, 'Castigar al bien', 'Nada', SUMABLE], [4, 7, 'Ataque furtivo', '1d6', SUMABLE],
                [5, 20, 'Castigar al bien', 'Nada', SUMABLE], [7, 7, 'Ataque furtivo', '2d6', SUMABLE]]),
            Id: 34,
            Segun_ex_clase: [fila(1, 20, 'Castigar al bien', '1/día'), fila(5, 7, 'Ataque furtivo', '1d6'),
                fila(5, 20, 'Castigar al bien', '2/día'), fila(9, 20, 'Castigar al bien', '3/día'),
                fila(9, 30, 'Compañero muerto viviente', 'Nada', 5)],
        } as unknown as Clase;
        const grados = (nivel: number, exClases: Array<{ id: number; nivel: number; }>) => calcularGradosSumados(
            [{ clase: guardia, nivel }], () => true, [], [guardia], 0, exClases);

        it('suma como un origen más, con sus filas a los niveles de la ex clase', () => {
            const resultado = grados(4, [{ id: PALADIN, nivel: 5 }]);
            const castigar = resultado.find((g) => g.idEspecial === 20);
            expect(castigar?.total).toBe(3);
            expect(castigar?.origenes).toEqual([{ origen: 'Guardia negro', grado: 1 }, { origen: 'Guardia negro (ex paladín)', grado: 2 }]);
            expect(resultado.find((g) => g.idEspecial === 7)?.extra).toBe('2d6');
        });

        it('sin ser ex, nada', () => {
            expect(grados(4, []).find((g) => g.idEspecial === 20)?.total).toBe(1);
            expect(grados(1, []).find((g) => g.idEspecial === 20)).toBeUndefined();
        });

        it('al subir de nivel, por aptitud la fila de más niveles de la ex clase que empieza en ese nivel', () => {
            expect(origenSegunExClase('Guardia negro', 'Paladín')).toBe('Guardia negro (ex paladín)');
            const ex = [{ id: PALADIN, nivel: 9 }];
            expect(otorgadasSegunExClaseEnNivel(guardia, 1, ex).map((f) => `${f.Especial.Nombre} ${f.Extra.Nombre}`))
                .toEqual(['Castigar al bien 3/día', 'Ataque furtivo 1d6']);
            expect(otorgadasSegunExClaseEnNivel(guardia, 5, ex).map((f) => f.Especial.Nombre)).toEqual(['Compañero muerto viviente']);
            expect(otorgadasSegunExClaseEnNivel(guardia, 2, ex)).toEqual([]);
            expect(otorgadasSegunExClaseEnNivel(guardia, 1, [])).toEqual([]);
        });
    });

    it('suma los grados de más de una sustituta a las filas que sustituye (la Forma salvaje menguada; tanda 8d)', () => {
        expect(conGradosDeMas('2/día', 1)).toBe('3/día');
        expect(conGradosDeMas('Nada', 1)).toBe('Nada');
        expect(conGradosDeMas('2/día', 0)).toBe('2/día');
        // El druida mediano 7: 2/día a 5.º (la fila de su nivel de sustitución), y las del druida a 6.º y 7.º (2 y 3/día),
        // como menguada con un uso más: 4/día.
        const menguada = { Id: 30, Nombre: 'Forma salvaje menguada', Grado: { Sumable: false, Id_especial: 10, Adicional: 1 } };
        const druida = {
            Nombre: 'Druida',
            Desglose_niveles: [
                { Nivel: 5, Especiales: [{ Nivel: 5, Extra: '2/día', Especial: menguada }] },
                { Nivel: 6, Especiales: [{ Nivel: 6, Extra: '2/día', Especial: menguada, Sustituida: true }] },
                { Nivel: 7, Especiales: [{ Nivel: 7, Extra: '3/día', Especial: menguada, Sustituida: true }] },
            ],
        } as unknown as Clase;
        const forma = clase('Druida', [[1, 10, 'Forma salvaje', '1/día', SUMABLE]]);
        const total = (nivel: number) => calcularGradosSumados([{ clase: druida, nivel }], () => true, [], [druida, forma])
            .find((grado) => grado.idEspecial === 10)?.total;
        expect(total(5)).toBe(2);
        expect(total(6)).toBe(3);
        expect(total(7)).toBe(4);
    });

    it('lee la tabla con los niveles de sustitución: una quita «retrasa» baja el grado (tanda 8c, H1)', () => {
        // El sentido de las trampas del bárbaro, sumable para la prueba: +1 a 3.º, +2 a 6.º y +3 a 9.º. Su nivel de
        // sustitución de 3.º lo retrasa: pierde el de 3.º y cada uno da el extra del anterior.
        const barbaro = normalizeClase(barbaroConSustitucionApi());
        barbaro.Desglose_niveles.forEach((detalle) => (detalle.Especiales ?? []).forEach((fila) => {
            const especial = fila.Especial as Record<string, any>;
            if (especial['Id'] === ID_SENTIDO_TRAMPAS)
                especial['Grado'] = { Sumable: true, Id_especial: null };
        }));
        const total = (tomados?: Array<{ nivelClase: number; idNivelSustitucion: number; }>) =>
            calcularGradosSumados([{ clase: barbaro, nivel: 9, tomados }], () => true, [])
                .find((grado) => grado.idEspecial === ID_SENTIDO_TRAMPAS)?.total;
        expect(total()).toBe(3);
        expect(total([])).toBe(3);
        expect(total([{ nivelClase: 3, idNivelSustitucion: 23 }])).toBe(2);
    });
});
