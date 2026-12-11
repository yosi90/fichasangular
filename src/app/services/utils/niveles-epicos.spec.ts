import {
    bonificadorAtaqueEpico,
    bonificadorSalvacionEpico,
    epicoDeLaFicha,
    esEpico,
    leerEpico,
    marcarNivelesEpicos,
    mensajeNivelesEpicosNoPermitidos,
    NivelParaMarcar,
    nivelesEpicosPorClase,
    permiteNivelesEpicos,
    superaNivelesEpicos,
} from './niveles-epicos';

const GUERRERO = 7;
const MAGO = 9;

function niveles(...claves: Array<[number, number]>): NivelParaMarcar[] {
    return claves.map(([idClase, nivelClase]) => ({ idClase, nivelClase }));
}

function guerrero(hasta: number): Array<[number, number]> {
    return Array.from({ length: hasta }, (_, i) => [GUERRERO, i + 1] as [number, number]);
}

describe('niveles-epicos (la misma regla que utils/niveles_epicos.py)', () => {
    it('es épico desde el NEP 21', () => {
        expect([null, 20, 21, 40].map((n) => esEpico(n))).toEqual([false, false, true, true]);
    });

    it('da los bonificadores de la tabla 6-18', () => {
        expect([0, 1, 2, 3, 4, 20].map(bonificadorAtaqueEpico)).toEqual([0, 1, 1, 2, 2, 10]);
        expect([0, 1, 2, 3, 4, 20].map(bonificadorSalvacionEpico)).toEqual([0, 0, 1, 1, 2, 10]);
        expect(epicoDeLaFicha(20, 0)).toBeNull();
        expect(epicoDeLaFicha(23, 3)).toEqual({ nivelesEpicos: 3, bonificadorAtaque: 2, bonificadorSalvacion: 1 });
    });

    it('marca los niveles nuevos con el NEP de ahora', () => {
        const lista = niveles(...guerrero(20), [MAGO, 1], [MAGO, 2]);
        expect(marcarNivelesEpicos(lista, 22)).toEqual([...Array(20).fill(false), true, true]);
        // Con 4 de ajuste: desde el 17.º de clase.
        const marcas = marcarNivelesEpicos(lista, 26);
        expect(marcas).toEqual([...Array(16).fill(false), ...Array(6).fill(true)]);
        expect([...nivelesEpicosPorClase(lista, marcas)]).toEqual([[GUERRERO, 4], [MAGO, 2]]);
    });

    it('conserva las marcas guardadas', () => {
        // El guerrero 20 que se hizo vampiro: sus niveles siguen sin ser épicos; el que gana después, sí.
        const guardados = niveles(...guerrero(20)).map((n) => ({ ...n, epico: false }));
        expect(marcarNivelesEpicos(guardados, 28)).toEqual(Array(20).fill(false));
        expect(marcarNivelesEpicos([...guardados, { idClase: MAGO, nivelClase: 1 }], 29)).toEqual([...Array(20).fill(false), true]);
    });

    it('pone los de orden desconocido los últimos', () => {
        const lista: NivelParaMarcar[] = [
            { idClase: MAGO, nivelClase: 1, ordenConocido: false },
            { idClase: GUERRERO, nivelClase: 1 },
        ];
        expect(marcarNivelesEpicos(lista, 21)).toEqual([true, false]);
        expect(marcarNivelesEpicos(lista, null)).toEqual([false, false]);
    });

    it('mira la opción de la campaña como la API', () => {
        const sin = { permitirNivelesEpicos: false };
        expect(permiteNivelesEpicos(null)).toBeTrue();
        expect(permiteNivelesEpicos({})).toBeTrue();
        expect(permiteNivelesEpicos(sin)).toBeFalse();
        expect(superaNivelesEpicos(sin, 20, 21)).toBeTrue();
        expect(superaNivelesEpicos(sin, null, 21)).toBeTrue();
        expect(superaNivelesEpicos(sin, 19, 20)).toBeFalse();
        expect(superaNivelesEpicos(sin, 22, 22)).toBeFalse();
        expect(superaNivelesEpicos({ permitirNivelesEpicos: true }, 20, 21)).toBeFalse();
        expect(mensajeNivelesEpicosNoPermitidos(21))
            .toBe('La campaña no permite los niveles épicos: el personaje no puede pasar de NEP 20 (llegaría a 21).');
    });

    it('lee el bloque de la ficha de la API', () => {
        expect(leerEpico(null)).toBeNull();
        expect(leerEpico({ nivelesEpicos: 2, bonificadorAtaque: 1, bonificadorSalvacion: 1 }))
            .toEqual({ nivelesEpicos: 2, bonificadorAtaque: 1, bonificadorSalvacion: 1 });
    });
});
