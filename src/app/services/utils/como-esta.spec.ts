import { crearComoEsta, MAGA_API } from 'src/testing/como-esta';
import {
    admiteCambios, chipsDeEstado, conConjuroGastado, conjurosDelNivel, conLosPreparados, conUsoGastado, enCuantosQueda, enSuUnidad, leerComoEsta, leerComoEstan, leerConsultaDeDescanso,
    partesDeLaBarra, resumenDeGastado, resumenDelDescanso, textoDeTiempo,
} from './como-esta';

describe('cómo está el personaje', () => {
    const maga = leerComoEsta(MAGA_API)!;
    const mago = maga.conjurosAlDia![0];

    it('sin `comoEsta` no hay nada; con una API anterior no se sabe qué gasta ni se apunta lo que le pasa', () => {
        expect(leerComoEsta(undefined)).toBeNull();
        const antes = crearComoEsta({ usos: undefined, conjurosAlDia: undefined });
        expect(antes.usos).toBeNull();
        expect(admiteCambios(antes)).toBeFalse();
        expect(admiteCambios(crearComoEsta())).toBeTrue();
    });

    it('el tiempo, con dos unidades como mucho', () => {
        expect([6, 30, 4800, 32400, 86400 * 3 + 3600 * 4 + 60].map(textoDeTiempo)).toEqual(['1 asalto', '5 asaltos', '1 h 20 min', '9 h', '3 días 4 h']);
        expect(enSuUnidad(7200)).toEqual({ unidad: 'horas', cuantas: 2 });
        expect(enSuUnidad(4800)).toEqual({ unidad: 'minutos', cuantas: 80 });
    });

    it('sus chips: estados, lo que le dura, lo que le toca y lo que ha perdido', () => {
        const como = crearComoEsta({
            estados: [{ estado: 'fatigado', nombre: 'Fatigado', quedanSegundos: null, de: 'la furia' }], pendiente: [{ id: 'p1', nombre: 'Veneno de araña', quedanSegundos: 0 }],
            caracteristicasConsumidas: { fuerza: 1 }, nivelesNegativos: 2, otros: [{ nombre: 'Le debe un favor', quedanSegundos: null }],
        });
        expect(chipsDeEstado(como).map((c) => [c.texto, c.nota])).toEqual([
            ['Fatigado', ''], ['Veneno de araña', 'Le toca salvación'], ['Fuerza −1', 'consumida'], ['2 niveles negativos', ''], ['Le debe un favor', ''],
        ]);
        expect(chipsDeEstado(maga)[0]).toEqual(jasmine.objectContaining({ texto: 'Piel pétrea', nota: '1 h 20 min', ayuda: 'Nivel de lanzador 13' }));
    });

    it('lo gastado, por dónde se ve; sin nada, vacío', () => {
        expect(resumenDeGastado(maga)).toEqual([{ texto: '4 conjuros', donde: 'magia' }]);
        expect(resumenDeGastado(crearComoEsta())).toEqual([]);
        expect(resumenDeGastado(crearComoEsta({ usosGastados: [{ nombre: 'Puntos de poder', de: null, gastados: 7 }, { nombre: 'Furia', de: { tipo: 'aptitud', id: 1 }, gastados: 2 }] }))
            .map((g) => g.texto)).toEqual(['7 puntos de poder', '1 aptitud']);
    });

    it('en cuántos se queda, solo si es una resta o una suma', () => {
        const como = crearComoEsta({ pg: 12 });
        expect(enCuantosQueda(como, { dano: 8 })).toBe(4);
        expect(enCuantosQueda(como, { cura: 100 })).toBe(61);
        expect(enCuantosQueda(como, { noLetal: 3 })).toBeNull();
        expect(enCuantosQueda(crearComoEsta({ pg: 12, temporales: 5 }), { dano: 8 })).toBeNull();
        expect(enCuantosQueda(crearComoEsta({ pg: -4 }), { cura: 8 })).toBeNull();
    });

    it('la barra: el no letal es parte de la vida que queda', () => {
        expect(partesDeLaBarra(crearComoEsta({ pg: 30, pgMaximos: 60, noLetal: 6 }))).toEqual({ vida: 40, noLetal: 10 });
        expect(partesDeLaBarra(crearComoEsta({ pg: -4 }))).toEqual({ vida: 0, noLetal: 0 });
    });

    it('los preparados iguales se gastan de uno en uno', () => {
        expect(conjurosDelNivel(maga, 'Mago', 1).map((c) => c.gastado)).toEqual([true, true, false, false]);
        const otro = conConjuroGastado(maga, mago, 1, true, { nombre: 'Escudo', dominio: false });
        expect(otro[0].niveles).toEqual({ 1: ['Proyectil mágico', 'Proyectil mágico', 'Escudo'], 3: ['Bola de fuego', 'Volar'] });
        const menos = conConjuroGastado(maga, mago, 1, false, { nombre: 'Proyectil mágico', dominio: false });
        expect(menos[0].niveles['1']).toEqual(['Proyectil mágico']);
    });

    it('los espacios, por cuántos; al recuperar el último, su clase sale', () => {
        const hechicero = { clase: 'Hechicero', prepara: false, arcanos: true, niveles: [] };
        const con = conConjuroGastado(crearComoEsta(), hechicero, 2, true, null);
        expect(con).toEqual([{ clase: 'Hechicero', prepara: false, niveles: { 2: 1 } }]);
        expect(conConjuroGastado(crearComoEsta({ conjurosGastados: con }), hechicero, 2, false, null)).toEqual([]);
    });

    it('el de dominio va aparte', () => {
        const clerigo = { clase: 'Clérigo', prepara: true, arcanos: false, niveles: [] };
        const como = crearComoEsta({ conjuros: { 1: ['Bendecir'], dominio: { 1: 'Santuario' } }, conjurosAlDia: [clerigo] });
        expect(conjurosDelNivel(como, 'Clérigo', 1).map((c) => [c.nombre, c.dominio])).toEqual([['Bendecir', false], ['Santuario', true]]);
        expect(conConjuroGastado(como, clerigo, 1, true, { nombre: 'Santuario', dominio: true })).toEqual([{ clase: 'Clérigo', prepara: true, niveles: {}, dominio: { 1: 'Santuario' } }]);
    });

    it('lo que prepara, por nivel; con más de una clase, por clase y sin perder lo de la otra', () => {
        expect(conLosPreparados(maga, 'Mago', { niveles: { 1: ['Escudo'], 2: [] }, dominio: {} })).toEqual({ 1: ['Escudo'] });
        const dos = crearComoEsta({ conjuros: { Druida: { 1: ['Enmarañar'] } }, conjurosAlDia: [{ ...mago }, { clase: 'Druida', prepara: true, niveles: [] }] });
        expect(conLosPreparados(dos, 'Mago', { niveles: { 1: ['Escudo'] }, dominio: {} })).toEqual({ Mago: { 1: ['Escudo'] }, Druida: { 1: ['Enmarañar'] } });
    });

    it('un uso se manda como lo da la API, y a 0 sale de lo gastado', () => {
        const uso = { nombre: 'Quitar enfermedad', de: { tipo: 'aptitud', id: 4 }, alDia: 3, porSemana: true, gastados: 0, quedan: 3 };
        const con = conUsoGastado(crearComoEsta(), uso, 1);
        expect(con).toEqual([{ nombre: 'Quitar enfermedad', de: { tipo: 'aptitud', id: 4 }, gastados: 1, alDia: 3, porSemana: true }]);
        expect(conUsoGastado(crearComoEsta({ usosGastados: con }), uso, -1)).toEqual([]);
        const pieza = { ...uso, nombre: 'Bastón: Volar', de: { tipo: 'objeto', id: 9 } };
        expect(conUsoGastado(crearComoEsta({ usosGastados: [{ nombre: 'Bastón: Luz', de: { tipo: 'objeto', id: 9 }, gastados: 1 }] }), pieza, 1).length).toBe(2);
    });

    it('lo que trae un descanso, en una línea', () => {
        const consulta = (recupera: object, luego: Record<string, unknown> = {}) => leerConsultaDeDescanso({ comoEsta: crearComoEsta(luego), recupera })!;
        const sira = crearComoEsta({ pg: 12, noLetal: 3 });
        expect(resumenDelDescanso(sira, consulta({ estados: [{ nombre: 'Fatigado', queda: null }] }))).toBe('Se le pasa el daño no letal · Deja de estar fatigado');
        expect(resumenDelDescanso(maga, consulta({ conjuros: MAGA_API['conjurosGastados'], usos: [{ nombre: 'Castigar al mal', de: { tipo: 'aptitud', id: 1 }, gastados: 1 }] })))
            .toBe('Recupera 4 conjuros y 1 aptitud');
        expect(resumenDelDescanso(crearComoEsta(), consulta({}))).toBe('Ya está entero');
    });

    it('el grupo: sin nivel ni clases, una API anterior', () => {
        const de = (con: object) => leerComoEstan({ personajes: [{ idPersonaje: 1, nombre: 'Brann', pnj: false, sesion: null, comoEsta: { pg: 3, pgMaximos: 9 }, ...con }] })[0];
        expect(de({}).admiteCambios).toBeFalse();
        expect(de({ nivel: 13, clases: [{ nombre: 'Guerrero', nivel: 13 }] })).toEqual(jasmine.objectContaining({ admiteCambios: true, clases: [{ nombre: 'Guerrero', nivel: 13 }] }));
    });
});
