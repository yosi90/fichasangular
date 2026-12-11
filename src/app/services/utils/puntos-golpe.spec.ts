import { calcularPuntosGolpe, EntradaPuntosGolpe, pgPorDivisoresDeDg, sumarAlTotalDePg } from './puntos-golpe';
import { dgRacialSustituible, dgsRacialesQueCuentan } from './nivel-personaje';

describe('puntos-golpe', () => {
    function entrada(parcial: Partial<EntradaPuntosGolpe>): EntradaPuntosGolpe {
        return {
            dgsRaciales: { cantidad: 0, caras: 8 },
            nivelesClase: [],
            dgsPlantillas: [],
            modConstitucion: 0,
            bonoPorDg: 0,
            bonoPlano: 0,
            tirar: () => 1,
            ...parcial,
        };
    }

    it('ogro con 4 DG d8 y Con +2: 8 + 3d8 + Con × 4, el primer DG racial al máximo (GDM, pág. 172)', () => {
        const tiradas: number[] = [];
        const resultado = calcularPuntosGolpe(entrada({
            dgsRaciales: { cantidad: 4, caras: 8 },
            modConstitucion: 2,
            tirar: (caras) => { tiradas.push(caras); return 3; },
        }));

        expect(tiradas).toEqual([8, 8, 8]);
        expect(resultado.total).toBe(8 + 3 * 3 + 2 * 4);
        expect(resultado.maximo).toBe(8 * 4 + 2 * 4);
        expect(resultado.tiradas).toBe(3);
        expect(resultado.dgsRaciales).toBe(4);
    });

    it('con DG raciales ningún nivel de clase va al máximo: centauro (4 DG d8) guerrero 2', () => {
        const resultado = calcularPuntosGolpe(entrada({
            dgsRaciales: { cantidad: 4, caras: 8 },
            nivelesClase: [{ cantidad: 2, caras: 10 }],
            tirar: () => 2,
        }));

        expect(resultado.total).toBe(8 + 3 * 2 + 2 * 2);
        expect(resultado.tiradas).toBe(5);
    });

    it('sin DG raciales, el primer nivel de clase va al máximo y los demás se tiran', () => {
        const resultado = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 1, caras: 10 }, { cantidad: 1, caras: 4 }],
            tirar: () => 3,
        }));

        expect(resultado.total).toBe(10 + 3);
        expect(resultado.tiradas).toBe(1);
    });

    it('1 DG racial o menos: con un nivel de clase, el DG racial no suma y el primer nivel de clase va al máximo', () => {
        const resultado = calcularPuntosGolpe(entrada({
            dgsRaciales: { cantidad: 1, caras: 8 },
            nivelesClase: [{ cantidad: 2, caras: 6 }],
            tirar: () => 4,
        }));

        expect(resultado.total).toBe(6 + 4);
        expect(resultado.maximo).toBe(12);
        expect(resultado.tiradas).toBe(1);
        expect(resultado.dgsRaciales).toBe(0);
    });

    it('los DG de plantilla nunca son el primero: se tiran todos', () => {
        const resultado = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 1, caras: 10 }],
            dgsPlantillas: [{ cantidad: 2, caras: 8 }],
            tirar: () => 5,
        }));

        expect(resultado.total).toBe(10 + 5 + 5);
        expect(resultado.tiradas).toBe(2);
    });

    it('los DG de una plantilla con su propia Constitución (la forma animal del licántropo) la usan; los demás, la del personaje', () => {
        // MM 1, «Licántropo»: humano de Con 11 (+0) y lobo de Con 15 (+2): «1d4 más 2d8+4».
        const resultado = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 1, caras: 4 }],
            dgsPlantillas: [{ cantidad: 2, caras: 8, modConstitucion: 2 }],
            modConstitucion: 0,
            tirar: () => 5,
        }));

        expect(resultado.total).toBe(4 + 7 + 7);
        expect(resultado.maximo).toBe(4 + 10 + 10);
    });

    it('sin ningún DG (un humano PNJ sin clases), 0 PG: sin el mínimo de 1 por DG', () => {
        const resultado = calcularPuntosGolpe(entrada({ modConstitucion: -3 }));

        expect(resultado.total).toBe(0);
        expect(resultado.maximo).toBe(0);
        expect(resultado.tiradas).toBe(0);
    });

    it('sin clases, los PG salen solo de los DG raciales: el primero al máximo', () => {
        const resultado = calcularPuntosGolpe(entrada({
            dgsRaciales: { cantidad: 3, caras: 12 },
            modConstitucion: 1,
            tirar: () => 5,
        }));

        expect(resultado.total).toBe(13 + 6 + 6);
        expect(resultado.dgsRaciales).toBe(3);
    });

    it('apunta cada DG con su clase, lo que salió y si fue el máximo (la tirada de cada nivel del alta)', () => {
        const tiradas = [3, 5, 2];
        const resultado = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 2, caras: 4, idClase: 9 }, { cantidad: 1, caras: 6, idClase: 8 }],
            dgsPlantillas: [{ cantidad: 1, caras: 8 }],
            tirar: () => tiradas.shift() ?? 1,
        }));

        expect(resultado.dados).toEqual([
            { origen: 'clase', idClase: 9, caras: 4, resultado: 4, maximizado: true },
            { origen: 'clase', idClase: 9, caras: 4, resultado: 3, maximizado: false },
            { origen: 'clase', idClase: 8, caras: 6, resultado: 5, maximizado: false },
            { origen: 'plantilla', caras: 8, resultado: 2, maximizado: false },
        ]);
    });

    it('Chakra del corazón abierto: ⌊DG ÷ 2⌋ PG una vez, con todos los DG que cuentan (Magic of Incarnum, pág. 213)', () => {
        const resultado = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 5, caras: 10 }],
            dgsPlantillas: [{ cantidad: 2, caras: 8 }],
            divisoresPorDg: [2],
            tirar: () => 1,
        }));
        const sin = calcularPuntosGolpe(entrada({
            nivelesClase: [{ cantidad: 5, caras: 10 }],
            dgsPlantillas: [{ cantidad: 2, caras: 8 }],
            tirar: () => 1,
        }));

        expect(resultado.total - sin.total).toBe(3);
        expect(resultado.maximo - sin.maximo).toBe(3);
    });

    it('pgPorDivisoresDeDg: redondea hacia abajo, suma cada dote y no cuenta los divisores de menos de 1', () => {
        expect(pgPorDivisoresDeDg([2], 21)).toBe(10);
        expect(pgPorDivisoresDeDg([2, 3], 12)).toBe(6 + 4);
        expect(pgPorDivisoresDeDg([0, -1], 10)).toBe(0);
        expect(pgPorDivisoresDeDg(undefined, 10)).toBe(0);
        expect(pgPorDivisoresDeDg([2], -4)).toBe(0);
    });

    it('sumarAlTotalDePg: suma al total con un mínimo de 1 y, sin nada que sumar, deja los PG tal cual', () => {
        const pg = { total: 5, exacto: true };
        expect(sumarAlTotalDePg(pg, 3)).toEqual({ total: 8, exacto: true });
        expect(sumarAlTotalDePg(pg, -10)).toEqual({ total: 1, exacto: true });
        expect(sumarAlTotalDePg(pg, 0)).toBe(pg);
    });

    it('dgsRacialesQueCuentan: 1 o menos con nivel de clase, ninguno; sin clase o con 2 o más, los de la raza', () => {
        expect(dgsRacialesQueCuentan(1, 1)).toBe(0);
        expect(dgsRacialesQueCuentan(0, 3)).toBe(0);
        expect(dgsRacialesQueCuentan(1, 0)).toBe(1);
        expect(dgsRacialesQueCuentan(2, 1)).toBe(2);
        expect(dgsRacialesQueCuentan(-3, 0)).toBe(0);
        // La raza de 1 DG lo cambia por su primer nivel de clase; la de 0 o 2 o más, no.
        expect(dgRacialSustituible(1)).toBeTrue();
        expect(dgRacialSustituible(0)).toBeFalse();
        expect(dgRacialSustituible(2)).toBeFalse();
    });
});
