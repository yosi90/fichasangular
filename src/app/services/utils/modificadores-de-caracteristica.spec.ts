import { Personaje } from 'src/app/interfaces/personaje';
import { ModificadorDeCaracteristica } from 'src/app/interfaces/modificador-de-caracteristica';
import { condicionalesDeCaracteristica, deCaracteristicaACifras, deCaracteristicaAHabilidad, deCaracteristicaALaCa, deCaracteristicaASalvacion, modificadoresDeCaracteristicaDe } from './modificadores-de-caracteristica';
import { totalesPersonaje } from './personaje-totales';

const PROFANO = { Id: 13, Nombre: 'Profano', Apila: false };

function modificador(cifra: string | null, caracteristica: string, mas: Partial<ModificadorDeCaracteristica> = {}): ModificadorDeCaracteristica {
    return {
        Objetivo: { Id: 4, Nombre: `${cifra}`, Cifra_ficha: cifra as any }, Habilidad: null, Caracteristica: { Id: 1, Nombre: caracteristica },
        Tipo_bonificador: null, Solo_positivo: false, Minimo: null, En_lugar: false, En_lugar_de: null, Si_mejora: false, Tope_nivel_de_clase: false,
        Condicion: null, Frase: '', ...mas,
    };
}

function personaje(...elementos: [string, ModificadorDeCaracteristica][]): Personaje {
    return {
        ModFuerza: 1, ModDestreza: 2, ModConstitucion: 4, ModInteligencia: 3, ModSabiduria: -1, ModCarisma: 3,
        Modificadores_de_caracteristica: elementos.map(([nombre, m]) => ({ nombre, modificador: m })),
    } as unknown as Personaje;
}

// Los mismos casos que `tests/test_modificadores_de_caracteristica.py` de la API.
describe('modificadores-de-caracteristica', () => {
    it('Gracia divina suma el Carisma a las tres salvaciones, también en los totales del borrador', () => {
        const pj = personaje(['Gracia divina', modificador('salvaciones', 'Carisma')]);
        const parte = { tipo: 'bonificador', origen: 'Gracia divina (Carisma)', valor: 3, bonificador: 'Sin tipo' } as const;
        (['fortaleza', 'reflejos', 'voluntad'] as const).forEach((cual) => expect(deCaracteristicaASalvacion(pj, cual).partes).toEqual([parte]));
        const { salvaciones } = totalesPersonaje(pj);
        expect([salvaciones.fortaleza.total, salvaciones.reflejos.total, salvaciones.voluntad.total]).toEqual([7, 5, 2]);
    });

    it('solo si es positivo, y con mínimo', () => {
        const valores = (mas: Partial<ModificadorDeCaracteristica>) =>
            deCaracteristicaASalvacion(personaje(['X', modificador('fortaleza', 'Sabiduría', mas)]), 'fortaleza').partes.map((p) => p.valor);
        expect([valores({}), valores({ Solo_positivo: true }), valores({ Minimo: 1 })]).toEqual([[-1], [], [1]]);
    });

    it('en lugar de la normal suma la diferencia, y de varios cuenta el mejor', () => {
        const pj = personaje(['Determinación firme', modificador('voluntad', 'Constitución', { En_lugar: true })],
            ['Locura', modificador('voluntad', 'Carisma', { En_lugar: true })]);
        expect(deCaracteristicaASalvacion(pj, 'voluntad').partes.map((p) => [p.origen, p.valor]))
            .toEqual([['Determinación firme (Constitución en lugar de Sabiduría)', 5]]);
    });

    it('una dote «en lugar de» no cuenta si sale peor', () => {
        const peor = modificador('fortaleza', 'Fuerza', { En_lugar: true });
        expect(deCaracteristicaASalvacion(personaje(['Rasgo', peor]), 'fortaleza').partes.map((p) => p.valor)).toEqual([-3]);
        expect(deCaracteristicaASalvacion(personaje(['Dote', { ...peor, Si_mejora: true }]), 'fortaleza').partes).toEqual([]);
    });

    it('en lugar de la que dice', () => {
        const zen = modificador('ataque', 'Constitución', { En_lugar: true, En_lugar_de: { Id: 2, Nombre: 'Destreza' }, Condicion: 'a distancia' });
        expect(condicionalesDeCaracteristica(personaje(['Zen', zen])).map((c) => [c.origen, c.valor])).toEqual([['Zen (Constitución en lugar de Destreza)', 2]]);
    });

    it('sin pasar del nivel de su clase', () => {
        const total = (nivel: number) => {
            const pj = personaje(['Defensa astuta', modificador('ca', 'Inteligencia', { Tope_nivel_de_clase: true })]);
            pj.Modificadores_de_caracteristica![0].nivel = nivel;
            return deCaracteristicaALaCa(pj).total;
        };
        expect([total(2), total(9)]).toEqual([2, 3]);
    });

    it('la que hace de Destreza en la CA no cuenta desprevenido', () => {
        const { total, sinToque, sinDesprevenido } = deCaracteristicaALaCa(personaje(['Estático', modificador('ca', 'Constitución', { En_lugar: true })]));
        expect([total, sinToque, sinDesprevenido]).toEqual([2, 0, 2]);
    });

    it('con condición no se suma: va aparte', () => {
        const pj = personaje(['Voluntad antinatural', modificador('voluntad', 'Carisma', { Condicion: 'contra el miedo' })],
            ['Vigilante', modificador('iniciativa', 'Inteligencia', { Condicion: 'de noche' })]);
        const voluntad = deCaracteristicaASalvacion(pj, 'voluntad');
        expect(voluntad.partes).toEqual([]);
        expect(voluntad.condicionales.map((p) => [p.origen, p.valor, p.condicion])).toEqual([['Voluntad antinatural (Carisma)', 3, 'contra el miedo']]);
        expect(deCaracteristicaACifras(pj, 'iniciativa')).toEqual([]);
        expect(condicionalesDeCaracteristica(pj).map((c) => [c.origen, c.valor, c.condicion])).toEqual([['Vigilante (Inteligencia)', 3, 'de noche']]);
    });

    it('los de un mismo tipo no se apilan', () => {
        const pj = personaje(['A', modificador('salvaciones', 'Carisma', { Tipo_bonificador: PROFANO })],
            ['B', modificador('voluntad', 'Constitución', { Tipo_bonificador: PROFANO })]);
        expect(deCaracteristicaASalvacion(pj, 'voluntad').partes.map((p) => p.origen)).toEqual(['B (Constitución)']);
    });

    it('a una habilidad, solo a la suya', () => {
        const pj = personaje(['Presencia preservadora', modificador(null, 'Carisma', { Habilidad: { Id: 7, Nombre: 'Concentración' } })]);
        expect(deCaracteristicaAHabilidad(pj, 7, 'Constitución').partes.map((p) => p.valor)).toEqual([3]);
        expect(deCaracteristicaAHabilidad(pj, 8, 'Constitución').partes).toEqual([]);
        expect(condicionalesDeCaracteristica(pj)).toEqual([]);
    });

    it('a la CA, con lo que su tipo no cuenta de toque o desprevenido', () => {
        const esquiva = { Id: 5, Nombre: 'Esquiva', Apila: true, Cuenta_toque: true, Cuenta_desprevenido: false };
        const ca = deCaracteristicaALaCa(personaje(['Defensa astuta', modificador('ca', 'Inteligencia', { Tipo_bonificador: esquiva })]));
        expect([ca.total, ca.sinToque, ca.sinDesprevenido]).toEqual([3, 0, 3]);
    });

    it('sin la característica (la ha perdido), 0', () => {
        const pj = { ...personaje(['X', modificador('fortaleza', 'Carisma')]), Caracteristicas_perdidas: { Carisma: true } } as Personaje;
        expect(deCaracteristicaASalvacion(pj, 'fortaleza').partes).toEqual([]);
    });

    it('lee los de la API y no pone el campo si no hay ninguno', () => {
        expect(modificadoresDeCaracteristicaDe({ Modificadores_de_caracteristica: [] })).toEqual({});
        const uno = modificador('salvaciones', 'Carisma', { Tipo_bonificador: PROFANO, Minimo: 1, Frase: 'Suma' });
        expect(modificadoresDeCaracteristicaDe({ Modificadores_de_caracteristica: [uno] })).toEqual({ Modificadores_de_caracteristica: [uno] });
    });
});
