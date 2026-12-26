import { DetalleMercancia } from 'src/app/interfaces/comercio';
import { DETALLE_VACIO } from 'src/testing/comercio';
import { crearEquipoFichaApi } from 'src/testing/equipo-api';
import {
    casosDelDetalle, lineaParaElJugador, lineaPoblacion, loPermiteTodo, nombreDePieza, nombrePoblacion, textoCuandoSeRecoge, textoDetalle, textoEntrega, textoMotivos,
    textoQuienLoHace,
} from './comercio-texto';
import { normalizarPiezasEquipo } from './personaje-equipo-mapper';

describe('comercio-texto', () => {
    it('la línea de una población: el límite solo si llega (al jugador no se le dice)', () => {
        const poblacion = { id: 1, nombre: null, tamano: 'Ciudad grande', habitantes: 13795, puerto: true, limitePo: 40000, visible: true, grupo: false, revision: 1 };
        expect(nombrePoblacion(poblacion)).toBe('Población sin nombre');
        expect(lineaPoblacion(poblacion)).toBe('Ciudad grande · Puerto · 13.795 habitantes · Hasta 40.000 po');
        expect(lineaPoblacion({ ...poblacion, puerto: false, habitantes: 10000, limitePo: null })).toBe('Ciudad grande · 10.000 habitantes');
    });

    it('lo que sabe el jugador, a ojo', () => {
        const datos = { tamano: 'Aldea', habitantes: 400, puerto: false, conjurosSeguros: null, razas: [], dineroAOjo: 'va quedando poco' };
        expect(lineaParaElJugador({ datos })).toBe('Aldea · Unos 400 habitantes · Dinero: va quedando poco');
        expect(lineaParaElJugador({ datos: { ...datos, dineroAOjo: 'de sobra' } })).toBe('Aldea · Unos 400 habitantes · Dinero de sobra');
    });

    it('cuándo se recoge un encargo y quién lo hace', () => {
        const encargo = { quien: 'poblacion', lugar: 'Vado Hondo', listo: false, faltan: 1, diaEntrega: 9 } as any;
        expect(textoCuandoSeRecoge(encargo)).toBe('El día 9 (falta 1 día)');
        expect(textoCuandoSeRecoge({ ...encargo, listo: true, faltan: 0 })).toBe('Listo para recoger');
        expect(textoQuienLoHace(encargo)).toBe('Vado Hondo');
        expect(textoQuienLoHace({ ...encargo, quien: 'personaje' }, 'Nerian')).toBe('Lo hace Nerian');
        expect([textoEntrega(0, 7), textoEntrega(6, 13)]).toEqual(['Al momento', 'El día 13']);
    });

    it('los motivos, sin repetir; el máster los permite solo si puede con todos', () => {
        const caro = { codigo: 'por_encima_del_limite', mensaje: 'Es demasiado cara.', loPermiteElMaster: true };
        const sinDinero = { codigo: 'dinero_insuficiente', mensaje: 'No le llega.', loPermiteElMaster: false };
        expect(textoMotivos([caro, caro, sinDinero])).toBe('Es demasiado cara. No le llega.');
        expect([loPermiteTodo([]), loPermiteTodo([caro]), loPermiteTodo([caro, sinDinero])]).toEqual([false, true, false]);
    });

    it('el nombre de una pieza suya dice lo que la distingue', () => {
        const base = normalizarPiezasEquipo([crearEquipoFichaApi()['equipo'][0]])[0];
        const pieza = { ...base, nombre: 'Espada larga', conjuro: null, material: null, encantamientos: [], bonificadorMejora: 0, bonificadorMejora2: null, granCalidad: true };
        expect(nombreDePieza(pieza)).toBe('Espada larga (gran calidad)');
        expect(nombreDePieza({ ...pieza, bonificadorMejora: 1, encantamientos: [{ id: 1, nombre: 'Flamígera', cabeza: 1 }] })).toBe('Espada larga +1 (flamígera)');
        expect(nombreDePieza({ ...pieza, tamano: { id: 4, nombre: 'Pequeño' } })).toBe('Espada larga (gran calidad, tamaño pequeño)');
        expect(nombreDePieza({ ...pieza, tamano: { id: 5, nombre: 'Mediano' } })).toBe('Espada larga (gran calidad)');
        expect(nombreDePieza(null, 'Daga')).toBe('Daga');
    });

    it('lo que hace una pieza a la venta, con lo que manda la API', () => {
        const texto = (cambios: Partial<DetalleMercancia>, peso: number | null = null) => textoDetalle({ detalle: { ...DETALLE_VACIO, ...cambios }, peso });
        const arma = { dano: '1d8+1', critico: '19-20/x2', ataque: 1, ataque2: null, danosExtra: [], incrementoDistancia: null, mejoraPorPoder: null };
        expect(textoDetalle({ detalle: null, peso: null })).toBe('');
        expect(texto({ arma: { ...arma, danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }, { dados: '2d6', tipoDano: null, condicion: 'contra malignos' }] } }))
            .toBe('Daño 1d8+1 más 1d6 de fuego · 19-20/x2 · +1 al ataque');
        expect(texto({ arma: { ...arma, dano: null, critico: null, ataque: 0 } })).toBe('');
        expect(texto({ arma: { ...arma, dano: null, critico: null, danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }] } })).toBe('Daño 1d6 de fuego · +1 al ataque');
        expect(texto({ tamano: { id: 4, nombre: 'Pequeño' }, arma: { ...arma, dano: '1d6+1' } }, 2)).toBe('Tamaño pequeño · Daño 1d6+1 · 19-20/x2 · +1 al ataque · 2 lb');
        expect(texto({ tamano: { id: 5, nombre: 'Mediano' } }, 4)).toBe('4 lb');
        expect(texto({ encantamientos: [{ id: 1, nombre: 'Fortificación leve', cabeza: 1 }], material: { id: 2, nombre: 'Mithral' },
            armadura: { esEscudo: false, ca: 9, bonDes: 1, penalizador: -6, falloArcano: 35 }, fortificacion: { criticos: 25, furtivos: 25, origenes: [], condicionales: [] } }, 50))
            .toBe('CA +9 · Destreza máxima +1 · Penalizador -6 · Anula el 25% de críticos y furtivos · 50 lb');
        expect(texto({ arma: { ...arma, incrementoDistancia: { pies: 200, maximo: 2000, origenes: ['Distante'], condicionales: [] },
            mejoraPorPoder: { origen: 'Psíquica', puntos: 0, mejora: 1, tramos: [{ desde: 0, mejora: 1 }, { desde: 130, mejora: 5 }] } } }))
            .toBe('Daño 1d8+1 · 19-20/x2 · +1 al ataque · Incremento de distancia 200 pies (hasta 2000) · Psíquica: de +1 a +5 según los puntos de poder');
        expect(texto({ municion: { danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }] } }, 0.15)).toBe('Añade 1d6 de fuego · 0,15 lb');
        expect(casosDelDetalle({ ...DETALLE_VACIO, arma: { ...arma, danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }, { dados: '2d6', tipoDano: null, condicion: 'contra malignos' }] } }))
            .toEqual(['Contra malignos, más 2d6']);
        expect(casosDelDetalle(null)).toEqual([]);
    });

    it('un arma doble a la venta: lo que está en las dos cabezas, una vez; lo de una, con cuál es', () => {
        const extra = (dados: string, tipoDano: string | null, cabeza: number, condicion: string | null = null) => ({ dados, tipoDano, condicion, cabeza });
        const de = (...danosExtra: object[]) => ({
            ...DETALLE_VACIO, arma: { dano: '1d6+1/1d6', critico: 'x2', ataque: 1, ataque2: null, danosExtra, incrementoDistancia: null, mejoraPorPoder: null },
        }) as any;
        const dano = (detalle: any) => textoDetalle({ detalle, peso: null }).split(' · ')[0];

        expect(dano(de(extra('1d6', 'Fuego', 1)))).toBe('Daño 1d6+1/1d6 más 1d6 de fuego (cabeza 1)');
        expect(dano(de(extra('1d6', 'Fuego', 1), extra('1d6', 'Fuego', 2)))).toBe('Daño 1d6+1/1d6 más 1d6 de fuego');
        expect(dano(de(extra('1d6', 'Fuego', 1), extra('1d6', 'Fuego', 2), extra('1d6', 'Frío', 2)))).toBe('Daño 1d6+1/1d6 más 1d6 de fuego y 1d6 de frío (cabeza 2)');
        expect(casosDelDetalle(de(extra('1d10', 'Fuego', 1, 'en un crítico'), extra('2d6', null, 1, 'contra malignos'), extra('2d6', null, 2, 'contra malignos'))))
            .toEqual(['En un crítico, más 1d10 de fuego (cabeza 1)', 'Contra malignos, más 2d6']);
    });
});
