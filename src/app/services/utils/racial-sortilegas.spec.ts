import { AptitudSortilega } from 'src/app/interfaces/aptitud-sortilega';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { normalizeDoteApi } from './dote-mapper';
import { sortilegasConLasDeRasgos, sortilegasDeLasDotes, sortilegasPropias, sortilegasSinLasDeLasDotes } from './racial-sortilegas';

// Los mismos casos que `tests/test_raciales_gith_y_genasies.py` (`SortilegasDeLosRasgosTests`) de la API.

const sortilega = (Id: number, Nombre: string, Usos_diarios = '3/día', Nivel_lanzador = 'igual a sus niveles de clase') =>
    ({ Conjuro: { Id, Nombre }, Nivel_lanzador, Usos_diarios });
const racial = (Id: number, Nombre: string, Sortilegas: any[] = [], Progresion: any[] = []) =>
    ({ Id, Nombre, Sortilegas, Progresion } as unknown as RacialDetalle);
const guardada = (Id: number, Nombre: string, Origen: string): AptitudSortilega =>
    ({ Conjuro: { Id, Nombre } as any, Nivel_lanzador: 1, Usos_diarios: '1/día', Descripcion: '', Dgs_necesarios: 0, Origen });

describe('sortilegasConLasDeRasgos', () => {
    const HABLAR = racial(25, '1/día hablar con los animales', [sortilega(1, 'Hablar con los animales', '1/día', '1')]);
    const CONTORNO = racial(4973, 'Poderes psiónicos de githyanki: contorno borroso', [sortilega(503, 'Contorno borroso')]);
    const TELECINESIA = racial(4975, 'Poderes psiónicos de githyanki: telecinesia y desplazamiento de plano',
        [sortilega(863, 'Telecinesia'), sortilega(549, 'Desplazamiento de plano', '1/día')]);

    it('suma las de sus rasgos tras las que tiene, sin repetir un conjuro y con el rasgo como origen', () => {
        const actuales = [guardada(1, 'Hablar con los animales', 'Gnomo')];
        const raciales = [HABLAR, CONTORNO, TELECINESIA, racial(4976, 'Otro', [sortilega(549, 'Desplazamiento de plano', '1/día')]), racial(8, 'Visión')];
        const antes = JSON.stringify([actuales, raciales]);
        const sor = sortilegasConLasDeRasgos(actuales, raciales);
        expect(JSON.stringify([actuales, raciales])).toBe(antes);
        expect(sor.map((s) => [s.Conjuro.Nombre, s.Origen])).toEqual([
            ['Hablar con los animales', 'Gnomo'],
            ['Contorno borroso', CONTORNO.Nombre],
            ['Telecinesia', TELECINESIA.Nombre],
            ['Desplazamiento de plano', TELECINESIA.Nombre],
        ]);
        expect(sor[1]).toEqual({
            Conjuro: { Id: 503, Nombre: 'Contorno borroso' } as any, Nivel_lanzador: 'igual a sus niveles de clase',
            Usos_diarios: '3/día', Descripcion: '', Dgs_necesarios: 0, Origen: CONTORNO.Nombre,
        });
    });

    it('las de una aptitud de clase se suman siempre, al nivel de su clase, se renuevan y no se guardan', () => {
        const quitar = (usos: string, nivel: number) => ({ ...racial(20, 'Quitar enfermedad', [sortilega(9, 'Quitar enfermedad', usos)]),
            De_aptitud: true, Nivel_de_su_clase: nivel }) as RacialDetalle;
        const suya = [guardada(9, 'Quitar enfermedad', 'Raza')];
        const antes = sortilegasConLasDeRasgos(suya, [quitar('1/semana', 6)]);
        expect(antes.map((s) => [s.Origen, s.Usos_diarios, s.Nivel_lanzador_total])).toEqual([
            ['Raza', '1/día', undefined], ['Quitar enfermedad', '1/semana', 6]]);
        const ahora = sortilegasConLasDeRasgos(antes, [quitar('2/semana', 9)]);
        expect(ahora.map((s) => [s.Usos_diarios, s.Nivel_lanzador_total])).toEqual([['1/día', undefined], ['2/semana', 9]]);
        expect(sortilegasPropias(ahora)).toEqual(suya);
        expect(sortilegasConLasDeRasgos(ahora, [])).toEqual(suya);
    });

    it('vuelve a dar lo mismo con lo que ya dio', () => {
        const una = sortilegasConLasDeRasgos([], [CONTORNO, TELECINESIA]);
        expect(sortilegasConLasDeRasgos(una, [CONTORNO, TELECINESIA])).toEqual(una);
    });

    it('quita las de un rasgo que ya no tiene (lo sustituyó la progresión), y solo esas', () => {
        const VIEJO = racial(10, 'Rasgo viejo', [sortilega(503, 'Contorno borroso')]);
        const NUEVO = racial(11, 'Rasgo nuevo', [sortilega(783, 'Puerta dimensional')]);
        const DUENO = racial(9, 'Dueño', [], [
            { Medida: 'nivel', Desde: 1, Gana: VIEJO, Sustituye: null },
            { Medida: 'nivel', Desde: 6, Gana: NUEVO, Sustituye: { Id: 10, Nombre: 'Rasgo viejo' } },
        ]);
        const actuales = [guardada(503, 'Contorno borroso', 'Rasgo viejo'), guardada(1, 'Hablar con los animales', 'Gnomo'),
            guardada(503, 'Contorno borroso', 'Otro origen')];
        const sor = sortilegasConLasDeRasgos(actuales, [DUENO, NUEVO], [DUENO, VIEJO]);
        expect(sor.map((s) => [s.Conjuro.Nombre, s.Origen])).toEqual([
            ['Hablar con los animales', 'Gnomo'], ['Contorno borroso', 'Otro origen'], ['Puerta dimensional', 'Rasgo nuevo'],
        ]);
    });

    it('sin nada, vacía', () => {
        expect(sortilegasConLasDeRasgos(null, null)).toEqual([]);
        expect(sortilegasConLasDeRasgos([], [racial(1, 'Sin sortílegas')])).toEqual([]);
    });
});

describe('Las sortílegas de las dotes', () => {
    const fila = (Conjuro: object | null, Usos_diarios: string, Mejora: object | null = null) => ({ Conjuro, Nivel_lanzador: '1', Usos_diarios, Mejora });
    const dote = (Id: number, Nombre: string, Sortilegas: object[], contexto: object = {}) =>
        ({ Dote: normalizeDoteApi({ Id, Nombre, Sortilegas }), Contexto: { Id_extra: 0, Extra: '', ...contexto } as any });
    const RAYO = { Id: 796, Nombre: 'Rayo de escarcha' };
    const MAGO_INNATO = dote(1, 'Magia innata', [fila(RAYO, '1/día', { Dote: { Id: 2, Nombre: 'Magia mayor' }, Usos_diarios: '3/día' })]);
    const cifras = (...dotes: any[]) => sortilegasDeLasDotes(dotes).map((s) => [s.Conjuro.Id, s.Usos_diarios, s.Origen]);

    it('las suyas, con los usos de la dote que las mejora y el conjuro elegido', () => {
        expect(cifras(MAGO_INNATO)).toEqual([[796, '1/día', 'Magia innata']]);
        expect(cifras(MAGO_INNATO, dote(2, 'Magia mayor', []))).toEqual([[796, '3/día', 'Magia innata']]);
        expect(cifras(dote(3, 'La que elija', [fila(null, '1/día')], { Id_extra: 30, Extra: 'Resistencia' }))).toEqual([[30, '1/día', 'La que elija']]);
        expect(cifras(dote(3, 'La que elija', [fila(null, '1/día')]))).toEqual([]);
    });

    it('la que no puede usar no da ninguna', () => {
        expect(cifras({ ...MAGO_INNATO, Contexto: { Sin_prerrequisitos: true } })).toEqual([]);
        expect(cifras({ ...MAGO_INNATO, Contexto: { Suspendida: true } })).toEqual([]);
        expect(cifras({ ...MAGO_INNATO, Contexto: { Perdida_por: ['Ex mago'] } })).toEqual([]);
    });

    it('se quitan de las de la ficha sin tocar la misma de otro origen', () => {
        const suyas = [guardada(796, 'Rayo de escarcha', 'Magia innata'), guardada(796, 'Rayo de escarcha', 'Gnomo')];
        expect(sortilegasSinLasDeLasDotes(suyas, [MAGO_INNATO]).map((s) => s.Origen)).toEqual(['Gnomo']);
    });
});
