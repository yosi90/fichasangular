import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { normalizeClase } from 'src/app/services/clase.service';
import { aumentoSubeTabla, calcularNivelesLanzadorPersonaje } from './nivel-lanzador-personaje';
import { ClaseConProgresionEpica, motivoNivelDeClase, nivelMaximoDeClase } from './progresion-epica';

/*
 * Las clases de prestigio de la Guía del DM pasado el nivel 10 (reglas épicas, tanda 5a; la API,
 * tests/test_progresion_epica_prestigio.py): pasan del 10 con NEP 20 o más antes de subir (R7), y el aumento de lanzador
 * del maestro del saber épico solo sube el nivel de lanzador, no la fila de la tabla (`Sube_tabla` false).
 */

describe('Las clases de prestigio pasado el 10 (reglas épicas, tanda 5a)', () => {
    function diarios(...valores: number[]): Record<string, number> {
        const salida: Record<string, number> = {};
        for (let nivel = 0; nivel <= 9; nivel++)
            salida[`Nivel_${nivel}`] = valores[nivel] ?? -1;
        return salida;
    }
    const COMPLETO = { Id: 1, Nombre: 'Aumenta una clase lanzadora', Arcanos: true, Divinos: true };
    const SOLO_NIVEL = { Id: 5, Nombre: 'Aumenta solo el nivel de lanzador de una clase', Arcanos: true, Divinos: true, Sube_tabla: false };
    const clase = (raw: Record<string, any>): Clase => normalizeClase({ Nivel_max_claseo: 20, ...raw });
    const mago = clase({
        Id: 9, Nombre: 'Mago', Conjuros: { Arcanos: true },
        Desglose_niveles: Array.from({ length: 20 }, (_v, i) => ({ Nivel: i + 1, Conjuros_diarios: diarios(3, 1) })),
    });
    const maestro = clase({
        Id: 392, Nombre: 'Maestro del saber', Nivel_max_claseo: 10, Dote_epica_cada: 3, Nivel_max_epico: 40,
        Desglose_niveles: Array.from({ length: 13 }, (_v, i) => ({
            Nivel: i + 1, Conjuros_diarios: diarios(),
            Aumentos_clase_lanzadora: [i < 10 ? COMPLETO : SOLO_NIVEL],
        })),
    });
    const catalogo = [mago, maestro];

    it('el mapper lee Sube_tabla; sin él (la caché de antes de la 44), sube la tabla', () => {
        expect(maestro.Desglose_niveles[0].Aumentos_clase_lanzadora[0].Sube_tabla).toBeTrue();
        expect(maestro.Desglose_niveles[10].Aumentos_clase_lanzadora[0].Sube_tabla).toBeFalse();
        expect(aumentoSubeTabla(catalogo, { idClaseAplicada: 392, nivelClaseAplicado: 11, indiceAumento: 1 })).toBeFalse();
        expect(aumentoSubeTabla(catalogo, { idClaseAplicada: 392, nivelClaseAplicado: 10, indiceAumento: 1 })).toBeTrue();
        // Lo que no está en el catálogo sube la tabla, como todos los de antes.
        expect(aumentoSubeTabla(catalogo, { idClaseAplicada: 777, nivelClaseAplicado: 1, indiceAumento: 1 })).toBeTrue();
    });

    it('mago 5 / maestro del saber 13: fila 15 de su tabla y nivel de lanzador 18', () => {
        const personaje = {
            desgloseClases: [{ Nombre: 'Mago', Nivel: 5 }, { Nombre: 'Guerrero', Nivel: 5 }, { Nombre: 'Maestro del saber', Nivel: 13 }],
            Raciales: [],
            ProgresionLanzador: {
                selecciones: Array.from({ length: 13 }, (_v, i) => ({
                    idClaseAplicada: 392, nivelClaseAplicado: i + 1, indiceAumento: 1, idClaseObjetivo: 9,
                })),
            },
        } as unknown as Personaje;
        const [resumen] = calcularNivelesLanzadorPersonaje(personaje, catalogo);
        expect([resumen.nombreClase, resumen.nivelLanzador, resumen.nivelDesgloseLanzador, resumen.bonusNivelLanzador])
            .toEqual(['Mago', 18, 15, 13]);
    });

    it('la clase de prestigio de 10 niveles pasa del 10 con NEP 20 o más antes de subir (R7)', () => {
        const duelista: ClaseConProgresionEpica = { Nombre: 'Duelista', Nivel_max_claseo: 10, Dote_epica_cada: 3, Nivel_max_epico: 40 };
        expect(nivelMaximoDeClase(duelista)).toBe(40);
        expect(motivoNivelDeClase(duelista, 11, 20)).toContain('NEP 20 o más antes de subir');
        expect(motivoNivelDeClase(duelista, 11, 21)).toBeNull();
        // Sin progresión (el archimago, de 5 niveles; el mago rojo, sin progresión publicada), no pasa nunca (P5).
        const archimago: ClaseConProgresionEpica = { Nombre: 'Archimago', Nivel_max_claseo: 5, Dote_epica_cada: null };
        expect(nivelMaximoDeClase(archimago)).toBe(5);
        expect(motivoNivelDeClase(archimago, 6, 30)).not.toBeNull();
    });
});
