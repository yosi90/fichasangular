import {
    ClaseConProgresionEpica, doteEnListaEpica, esClaseSoloEpica, esNivelDeDoteEpica, MOTIVO_NIVEL_MAXIMO, MOTIVO_SOLO_EPICA,
    motivoNivelDeClase, nivelMaximoDeClase, ofreceDoteEpica, primeraDoteEpica, primerNivelEpicoDeClase, textoCadenciaDoteEpica,
    tieneListaDeDoteEpica, tieneProgresionEpica,
} from './progresion-epica';

describe('La progresión épica de las clases (reglas épicas, tanda 3; la API, utils/progresion_epica.py)', () => {
    const GUERRERO: ClaseConProgresionEpica = {
        Nombre: 'Guerrero', Nivel_max_claseo: 20, Dote_epica_cada: 2, Nivel_max_epico: 40,
        Dotes_adicionales_epicas: { Dotes: [{ Id: 90 }], Tipos: [{ Id: 6 }] },
    };
    const GUERRERO_PSIQUICO: ClaseConProgresionEpica = { Nivel_max_claseo: 20, Dote_epica_cada: 3, Dote_epica_primera: 21, Nivel_max_epico: 40 };
    const INDOMITO: ClaseConProgresionEpica = { Nivel_max_claseo: 20, Dote_epica_cada: 0, Nivel_max_epico: 40 };
    const ARISTOCRATA: ClaseConProgresionEpica = { Nivel_max_claseo: 20, Dote_epica_cada: null, Nivel_max_epico: null };

    it('el nivel máximo: el épico con progresión; sin ella, el de su tabla', () => {
        expect([GUERRERO, INDOMITO, ARISTOCRATA].map(tieneProgresionEpica)).toEqual([true, true, false]);
        expect([GUERRERO, INDOMITO, ARISTOCRATA].map(nivelMaximoDeClase)).toEqual([40, 40, 20]);
    });

    it('la dote adicional épica: la primera (la de los datos o el máximo más la cadencia) y cada tantos niveles, hasta el máximo', () => {
        expect([GUERRERO, GUERRERO_PSIQUICO, INDOMITO, ARISTOCRATA].map(primeraDoteEpica)).toEqual([22, 21, null, null]);
        const niveles = (clase: ClaseConProgresionEpica) => Array.from({ length: 45 }, (_, i) => i + 1).filter((n) => esNivelDeDoteEpica(clase, n));
        expect(niveles(GUERRERO)).toEqual([22, 24, 26, 28, 30, 32, 34, 36, 38, 40]);
        expect(niveles(GUERRERO_PSIQUICO)).toEqual([21, 24, 27, 30, 33, 36, 39]);
        expect(niveles(INDOMITO)).toEqual([]);
        expect(textoCadenciaDoteEpica(GUERRERO_PSIQUICO)).toBe('Cada 3 niveles de clase (21, 24, 27…)');
        expect(textoCadenciaDoteEpica(INDOMITO)).toBeNull();
    });

    it('su lista: por dote o por uno de sus tipos; sin ninguna dote en Rol, el hueco no se ofrece (C1 de la revisión de la 5a)', () => {
        expect(tieneListaDeDoteEpica(GUERRERO)).toBeTrue();
        expect(tieneListaDeDoteEpica(GUERRERO_PSIQUICO)).toBeFalse();
        expect([ofreceDoteEpica(GUERRERO, 22), ofreceDoteEpica(GUERRERO, 23), ofreceDoteEpica(GUERRERO_PSIQUICO, 21)])
            .toEqual([true, false, false]);
        expect(doteEnListaEpica(GUERRERO, { Id: 90, Tipos: [] })).toBeTrue();
        expect(doteEnListaEpica(GUERRERO, { Id: 91, Tipos: [{ Id: 1 }, { Id: 6 }] })).toBeTrue();
        expect(doteEnListaEpica(GUERRERO, { Id: 91, Tipos: [{ Id: 1 }] })).toBeFalse();
    });

    it('el siguiente nivel de clase: por encima de su tabla, solo con progresión, hasta su máximo y con un nivel épico', () => {
        expect(motivoNivelDeClase(GUERRERO, 20, 20)).toBeNull();
        expect(motivoNivelDeClase(GUERRERO, 21, 21)).toBeNull();
        expect(motivoNivelDeClase(GUERRERO, 40, 45)).toBeNull();
        expect(motivoNivelDeClase(GUERRERO, 41, 46)).toBe(MOTIVO_NIVEL_MAXIMO);
        expect(motivoNivelDeClase(ARISTOCRATA, 21, 21)).toBe(MOTIVO_NIVEL_MAXIMO);
        // Una clase de 10 niveles con progresión: su 11.º solo si el personaje llega con él a NEP 21.
        const corta = { ...GUERRERO, Nivel_max_claseo: 10 };
        expect(motivoNivelDeClase(corta, 11, 15)).toContain('Solo pasa de su nivel 10 con niveles épicos (NEP 20 o más antes de subir');
        expect(motivoNivelDeClase(corta, 11, 21)).toBeNull();
    });

    describe('las clases de prestigio épicas (tanda 5b; Manual de niveles épicos, págs. 24-36)', () => {
        const GUARDIAN: ClaseConProgresionEpica = {
            Nombre: 'Guardián supremo', Nivel_max_claseo: 19, Solo_epica: true, Dote_epica_cada: 3, Dote_epica_primera: 1,
            Nivel_max_epico: 19, Dotes_adicionales_epicas: { Dotes: [{ Id: 420 }], Tipos: [] },
        };
        const INFILTRADO: ClaseConProgresionEpica = {
            Nombre: 'Infiltrado épico', Nivel_max_claseo: 19, Solo_epica: true, Dote_epica_cada: 0, Dote_epica_primera: null, Nivel_max_epico: 19,
        };

        it('tienen la progresión épica en toda su tabla: del 1 al 19, con su dote adicional épica dentro', () => {
            expect([GUARDIAN, INFILTRADO, GUERRERO].map(esClaseSoloEpica)).toEqual([true, true, false]);
            expect([GUARDIAN, INFILTRADO].map(tieneProgresionEpica)).toEqual([true, true]);
            expect([GUARDIAN, INFILTRADO].map(nivelMaximoDeClase)).toEqual([19, 19]);
            expect([GUARDIAN, GUERRERO].map(primerNivelEpicoDeClase)).toEqual([1, 21]);
            expect(Array.from({ length: 20 }, (_, i) => i + 1).filter((n) => esNivelDeDoteEpica(GUARDIAN, n))).toEqual([1, 4, 7, 10, 13, 16, 19]);
            expect(ofreceDoteEpica(GUARDIAN, 1)).toBeTrue();
            expect(primeraDoteEpica(INFILTRADO)).toBeNull();
        });

        it('solo las toma un personaje que ya es épico: NEP 21 o más antes de subir', () => {
            expect(motivoNivelDeClase(GUARDIAN, 1, 21)).toBe(MOTIVO_SOLO_EPICA);
            expect(MOTIVO_SOLO_EPICA).toContain('NEP 21 o más antes de subir');
            expect(motivoNivelDeClase(GUARDIAN, 1, 22)).toBeNull();
            expect(motivoNivelDeClase(GUARDIAN, 19, 40)).toBeNull();
            expect(motivoNivelDeClase(GUARDIAN, 20, 41)).toBe(MOTIVO_NIVEL_MAXIMO);
        });
    });
});
