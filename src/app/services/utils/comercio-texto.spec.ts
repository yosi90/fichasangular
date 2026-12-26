import { crearEquipoFichaApi } from 'src/testing/equipo-api';
import {
    lineaParaElJugador, lineaPoblacion, loPermiteTodo, nombreDePieza, nombrePoblacion, textoCuandoSeRecoge, textoDetalle, textoEntrega, textoMotivos,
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
        expect(nombreDePieza(null, 'Daga')).toBe('Daga');
    });

    it('lo que hace una pieza a la venta, con lo que manda la API', () => {
        const detalle = { encantamientos: [], material: null, conjuro: null, arma: null, armadura: null };
        expect(textoDetalle(null)).toBe('');
        expect(textoDetalle({ ...detalle, arma: { dano: '1d8+1', critico: '19-20/x2', ataque: 1, ataque2: null, danosExtra: [{ dados: '1d6', tipoDano: 'Fuego', condicion: null }, { dados: '2d6', tipoDano: null, condicion: 'contra malignos' }] } }))
            .toBe('Daño 1d8+1 · +1d6 de fuego · +2d6 (contra malignos) · 19-20/x2 · +1 al ataque');
        expect(textoDetalle({ ...detalle, arma: { dano: null, critico: null, ataque: 0, ataque2: null, danosExtra: [] } })).toBe('');
        expect(textoDetalle({ ...detalle, encantamientos: [{ id: 1, nombre: 'Fortificación leve', cabeza: 1 }], material: { id: 2, nombre: 'Mithral' },
            armadura: { esEscudo: false, ca: 9, bonDes: 1, penalizador: -6, falloArcano: 35 } }))
            .toBe('CA +9 · Destreza máxima +1 · Penalizador -6');
    });
});
