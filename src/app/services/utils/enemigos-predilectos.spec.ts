import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { ENTRADA_ENANO_CLERIGO_1 } from 'src/testing/subida-nivel-api';
import {
    cambioDeIncrementos, conLosPasos, conMasDos, enemigosConLoDelMotor, enemigosDeLaFicha, enemigosQuePuedeElegir, idEnemigoFijo,
    incrementosDeEnemigos, motivoDeLosEnemigosDelNivel, pasoDe, pasosDeEnemigos,
} from './enemigos-predilectos';
import { fichaDeLaSubida } from './subida-nivel';

describe('enemigos-predilectos (Manual del jugador, pág. 39)', () => {
    it('N aptitudes que dejan elegir dan 2N − 1 +2; ganar o perder una cambia dos (una, si es la única)', () => {
        expect([0, 1, 2, 3, 5].map(incrementosDeEnemigos)).toEqual([0, 1, 3, 5, 9]);
        expect(cambioDeIncrementos(0, 1)).toBe(1);
        expect(cambioDeIncrementos(2, 1)).toBe(2);
        expect(cambioDeIncrementos(3, -1)).toBe(-2);
        expect(cambioDeIncrementos(1, -1)).toBe(-1);
        expect(cambioDeIncrementos(2, 0)).toBe(0);
    });

    it('el enemigo fijo de la aptitud sale del dato (0 si deja elegir)', () => {
        expect(idEnemigoFijo({ Id_enemigo_predilecto_fijo: 18 } as any)).toBe(18);
        expect(idEnemigoFijo({} as any)).toBe(0);
        expect(idEnemigoFijo(null)).toBe(0);
    });

    it('conMasDos sube +2 al que tiene o añade el nuevo a +2, por nombre y sin tocar la lista de entrada', () => {
        const actuales = [{ id: 1, nombre: 'Orcos', bono: 2, veces: 1 }];
        expect(conMasDos(actuales, { id: 1, nombre: 'Orcos' })).toEqual([{ id: 1, nombre: 'Orcos', bono: 4, veces: 2 }]);
        expect(conMasDos(actuales, { id: 2, nombre: 'Dragones' })).toEqual([
            { id: 2, nombre: 'Dragones', bono: 2, veces: 1 },
            { id: 1, nombre: 'Orcos', bono: 2, veces: 1 },
        ]);
        expect(actuales[0].veces).toBe(1);
    });

    it('el paso de cada enemigo sale de las aptitudes que lo listan (el mayor; sin ninguna, +2)', () => {
        const delElfo = {
            Id: 907, Otorga_enemigo_predilecto: true,
            Enemigos_predilectos: [{ Id: 26, Nombre: 'Humanoides (orcos)', Paso: 3 }, { Id: 34, Nombre: 'Siervos de Lolth', Paso: 3 }],
        };
        // Sin la marca, su lista no cuenta; en la caché de Firebase, la lista puede llegar como objeto.
        const sinMarca = { Id: 1, Enemigos_predilectos: [{ Id: 18, Paso: 5 }] };
        const otra = { Id: 2, Otorga_enemigo_predilecto: true, Enemigos_predilectos: { 0: { Id: 26, Paso: 4 } } };
        const pasos = pasosDeEnemigos([delElfo, sinMarca, otra, null]);
        expect([...pasos.entries()].sort()).toEqual([[26, 4], [34, 3]]);
        expect(pasoDe(pasos, 34)).toBe(3);
        expect(pasoDe(pasos, 18)).toBe(2);
        expect(pasoDe({ 34: 3 }, 34)).toBe(3);
    });

    it('los de Solo_con_aptitud, solo si una de sus aptitudes los lista', () => {
        const catalogo = [{ Id: 26, Nombre: 'Humanoides (orcos)' }, { Id: 34, Nombre: 'Siervos de Lolth', Solo_con_aptitud: true }];
        expect(enemigosQuePuedeElegir(catalogo, new Map()).map((e) => e.Id)).toEqual([26]);
        expect(enemigosQuePuedeElegir(catalogo, new Map([[34, 3]])).map((e) => e.Id)).toEqual([26, 34]);
    });

    it('cada incremento sube el paso del enemigo: +3 y de 3 en 3 contra los de su aptitud', () => {
        expect(conMasDos([], { id: 26, nombre: 'Orcos' }, 3)).toEqual([{ id: 26, nombre: 'Orcos', bono: 3, veces: 1 }]);
        expect(conMasDos([{ id: 26, nombre: 'Orcos', bono: 3, veces: 1 }], { id: 26, nombre: 'Orcos' }, 3))
            .toEqual([{ id: 26, nombre: 'Orcos', bono: 6, veces: 2 }]);
        expect(conLosPasos([{ id: 26, nombre: 'Orcos', bono: 4, veces: 2 }, { id: 1, nombre: 'Elfos', bono: 2, veces: 1 }], new Map([[26, 3]])))
            .toEqual([{ id: 26, nombre: 'Orcos', bono: 6, veces: 2 }, { id: 1, nombre: 'Elfos', bono: 2, veces: 1 }]);
    });

    it('enemigosDeLaFicha lee los de la API (cantidad y bonificador), sin los vacíos', () => {
        expect(enemigosDeLaFicha([
            { id: 3, nombre: 'Orcos', cantidad: 2, bonificador: 4 },
            { id: 4, nombre: 'Elfos', cantidad: 1 },
            { id: 5, nombre: 'Nada', cantidad: 0, bonificador: 0 },
        ])).toEqual([
            { id: 4, nombre: 'Elfos', veces: 1, bono: 2 },
            { id: 3, nombre: 'Orcos', veces: 2, bono: 4 },
        ]);
        expect(enemigosDeLaFicha(undefined)).toEqual([]);
    });

    it('enemigosConLoDelMotor suma a la entrada lo que gana o pierde el motor, una fila por enemigo', () => {
        const entrada = [{ idEnemigo: 1, cantidad: 2 }, { idEnemigo: 2, cantidad: 1 }];
        // El motor tenía una fila por +2 y sube el de Orcos y añade Gigantes.
        const antes = [{ idEnemigo: 1, cantidad: 1 }, { idEnemigo: 1, cantidad: 1 }, { idEnemigo: 2, cantidad: 1 }];
        const despues = [{ idEnemigo: 1, cantidad: 3 }, { idEnemigo: 2, cantidad: 1 }, { idEnemigo: 18, cantidad: 1 }];
        expect(enemigosConLoDelMotor(entrada, antes, despues)).toEqual([
            { idEnemigo: 1, cantidad: 3 }, { idEnemigo: 2, cantidad: 1 }, { idEnemigo: 18, cantidad: 1 },
        ]);
        // El que se queda sin ninguno, fuera.
        expect(enemigosConLoDelMotor(entrada, entrada, [{ idEnemigo: 1, cantidad: 2 }])).toEqual([{ idEnemigo: 1, cantidad: 2 }]);
    });

    it('la ficha de la subida lleva los enemigos guardados con el +2 nuevo, sin filas repetidas', () => {
        const base = JSON.parse(JSON.stringify(ENTRADA_ENANO_CLERIGO_1)) as PersonajeCreateRequestDto;
        const conEnemigos = (filas: Array<{ idEnemigo: number; cantidad: number; }>) =>
            ({ ...base, colecciones: { ...base.colecciones, enemigosPredilectos: filas } }) as PersonajeCreateRequestDto;
        const ficha = fichaDeLaSubida({
            entrada: conEnemigos([{ idEnemigo: 1, cantidad: 1 }]), idClase: 4, nivel: { idClase: 4, nivelClase: 2, elecciones: [] }, puntosGolpe: 20,
            antes: conEnemigos([{ idEnemigo: 1, cantidad: 1 }]),
            despues: conEnemigos([{ idEnemigo: 1, cantidad: 2 }, { idEnemigo: 2, cantidad: 1 }]),
        });
        expect(ficha.colecciones?.enemigosPredilectos).toEqual([{ idEnemigo: 1, cantidad: 2 }, { idEnemigo: 2, cantidad: 1 }]);
    });

    describe('motivoDeLosEnemigosDelNivel (el reciclaje de un nivel)', () => {
        const tiene = [{ id: 1, veces: 3 }, { id: 2, veces: 1 }, { id: 3, veces: 1 }];

        it('pierde una aptitud de tres: dos +2, y uno de sus enemigos deja de serlo', () => {
            const motivo = 'El nivel nuevo da un enemigo predilecto menos: quita 2 de sus +2, y que uno de sus enemigos deje de serlo.';
            expect(motivoDeLosEnemigosDelNivel(3, -1, tiene, [], [])).toBe(motivo);
            expect(motivoDeLosEnemigosDelNivel(3, -1, tiene, [{ id: 1 }, { id: 1 }], [])).toBe(motivo);
            expect(motivoDeLosEnemigosDelNivel(3, -1, tiene, [{ id: 3 }, { id: 1 }], [])).toBeNull();
        });

        it('pierde la única: un +2, el de su enemigo', () => {
            expect(motivoDeLosEnemigosDelNivel(1, -1, [{ id: 1, veces: 1 }], [{ id: 1 }], [])).toBeNull();
        });

        it('gana una teniendo dos: dos +2, uno de ellos a un enemigo nuevo', () => {
            const dos = [{ id: 1, veces: 2 }, { id: 2, veces: 1 }];
            expect(motivoDeLosEnemigosDelNivel(2, 1, dos, [], [{ id: 1 }, { id: 2 }]))
                .toBe('El nivel nuevo da un enemigo predilecto más: elige 2 +2, con un enemigo nuevo.');
            expect(motivoDeLosEnemigosDelNivel(2, 1, dos, [], [{ id: 3 }, { id: 3 }])).toBeNull();
            expect(motivoDeLosEnemigosDelNivel(2, 1, dos, [], [{ id: 3 }, { id: 1 }])).toBeNull();
        });

        it('sin cambio, nada que pedir', () => {
            expect(motivoDeLosEnemigosDelNivel(3, 0, tiene, [], [])).toBeNull();
        });
    });
});
