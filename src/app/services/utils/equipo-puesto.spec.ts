import { Personaje } from 'src/app/interfaces/personaje';
import { modificadorConEquipo, puntuacionConEquipo } from './caracteristicas-con-equipo';
import {
    correrConEquipo, desgloseConEquipo, desgloseDeLaVida, filasDeAtaqueDelEquipo, normalizarEquipoPuesto, normalizarInherentes, reduccionesConEquipo, vidaConEquipo,
} from './equipo-puesto';
import { totalesConElBorrador, totalesPersonaje } from './personaje-totales';

const GUANTELETES = { tipo: 'equipo', origen: 'Guanteletes de fuerza de ogro', valor: 2, bonificador: 'Mejora' };

function pj(cambios: Partial<Personaje> = {}): Personaje {
    return {
        Fuerza: 17, ModFuerza: 3, Constitucion: 14, ModConstitucion: 2, Destreza: 10, ModDestreza: 0, Sabiduria: 10, ModSabiduria: 0,
        Vida: 40, Correr: 30, Ataque_base: '+5', Rds: [{ Modificador: '1/-', Origen: 'Bárbaro' }],
        EquipoPuesto: normalizarEquipoPuesto({
            caracteristicas: {
                Fuerza: { propia: 17, total: 19, modificador: 4, desglose: [GUANTELETES] },
                Constitucion: { propia: 14, total: 16, modificador: 3, desglose: [{ ...GUANTELETES, origen: 'Amuleto de salud' }] },
            },
            puntosGolpe: { total: 5, desglose: [{ tipo: 'caracteristica', origen: 'Constitución (5 DG)', valor: 5 }] },
            velocidad: 10,
            ataque: [{ tipo: 'equipo', origen: 'Piedra Ioun', valor: 1 }],
            dano: [],
            reduccionesDano: [{ valor: '3/-', origen: 'Armadura completa enana' }],
        }),
        ...cambios,
    } as unknown as Personaje;
}

describe('Lo que da el equipo puesto', () => {
    it('sin equipo puesto, todo es lo suyo', () => {
        const sin = pj({ EquipoPuesto: normalizarEquipoPuesto(undefined) });
        expect(puntuacionConEquipo(sin, 'Fuerza')).toBe(17);
        expect(modificadorConEquipo(sin, 'Fuerza')).toBe(3);
        expect(vidaConEquipo(sin)).toBe(40);
        expect(desgloseDeLaVida(sin)).toBe('');
        expect(correrConEquipo(sin)).toBe(30);
        expect(filasDeAtaqueDelEquipo(sin)).toEqual([]);
        expect(reduccionesConEquipo(sin).length).toBe(1);
    });

    it('suma a las características, los PG, la velocidad, el ataque y la reducción del daño', () => {
        const con = pj();
        expect(puntuacionConEquipo(con, 'Fuerza')).toBe(19);
        expect(modificadorConEquipo(con, 'Fuerza')).toBe(4);
        expect(desgloseConEquipo(con, 'Fuerza')).toBe('Propia 17 · Guanteletes de fuerza de ogro +2 (mejora)');
        expect(desgloseConEquipo(con, 'Destreza')).toBe('');
        const Inherentes = normalizarInherentes([{ id: 1, nombre: 'Fuerza', valor: 2, origen: 'Manual de ejercicio beneficioso +2' }]);
        expect(desgloseConEquipo({ ...con, Inherentes }, 'Fuerza'))
            .toBe('Propia 17, con +2 inherente (Manual de ejercicio beneficioso +2) · Guanteletes de fuerza de ogro +2 (mejora)');
        expect(desgloseConEquipo({ ...con, Inherentes, EquipoPuesto: null }, 'Fuerza')).toBe('Propia 17, con +2 inherente (Manual de ejercicio beneficioso +2)');
        expect(vidaConEquipo(con)).toBe(45);
        expect(desgloseDeLaVida(con)).toBe('Propios 40 · Constitución (5 DG) +5');
        expect(correrConEquipo(con)).toBe(40);
        expect(filasDeAtaqueDelEquipo(con)).toEqual([{ nombre: 'Ataque', valor: '+1', nota: 'Piedra Ioun' }]);
        expect(reduccionesConEquipo(con).map((r) => r.Modificador)).toEqual(['1/-', '3/-']);
    });

    it('al subir la suya, el equipo suma a la nueva; a la que ha perdido, nada', () => {
        expect(modificadorConEquipo(pj({ Fuerza: 18, ModFuerza: 4 }), 'Fuerza')).toBe(5);
        expect(puntuacionConEquipo(pj({ Constitucion: 0 }), 'Constitucion')).toBe(0);
    });

    it('los totales de la subida cuentan la Fuerza y la Constitución con el equipo', () => {
        const con = pj();
        const totales = totalesConElBorrador(con, totalesPersonaje(con));
        expect(totales.presa?.desglose.find((p) => p.origen === 'Fuerza')?.valor).toBe(4);
        expect(totales.salvaciones.fortaleza.total).toBe(3);
    });
});
