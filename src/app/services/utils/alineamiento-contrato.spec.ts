import { ALINEAMIENTOS_BASICOS_DE_PRUEBA } from 'src/testing/alineamientos-basicos';
import {
    actitudesDeAlineamientoBasico,
    actitudesDeDescriptores,
    actitudesOpuestas,
    alineamientosBasicosRegistrados,
    basicosInterpretables,
    nombreCombinacionAlineamiento,
    cumpleActitud,
    datoDePreferencia,
    extraerEjesAlineamientoDesdeContrato,
    getAlineamientoBasicoIdPorNombre,
    getVectorDesdeIdBasico,
    getVectorDesdeNombreBasico,
    idBasicoDePrerrequisitoAlineamiento,
    nombreBasicoDesdeVector,
    nombreDeAlineamientoBasico,
    reglaDePreferenciaAlineamiento,
    registrarAlineamientosBasicos,
    textoEjeAlineamientoPorValor,
} from './alineamiento-contrato';

describe('alineamiento-contrato', () => {
    describe('los básicos y sus actitudes, de los datos (tanda 6 de la fase 1, B21)', () => {
        afterEach(() => registrarAlineamientosBasicos(ALINEAMIENTOS_BASICOS_DE_PRUEBA));

        it('el vector, el nombre y el id de cada básico salen del catálogo, sin mirar tildes', () => {
            expect(getVectorDesdeIdBasico(7)).toEqual({ ley: -1, moral: 1 });
            expect(getVectorDesdeNombreBasico('Caotico bueno')).toEqual({ ley: -1, moral: 1 });
            expect(getAlineamientoBasicoIdPorNombre('neutral autentico')).toBe(5);
            expect(nombreDeAlineamientoBasico(5)).toBe('Neutral auténtico');
            expect(nombreBasicoDesdeVector(0, 0)).toBe('Neutral auténtico');
            expect(textoEjeAlineamientoPorValor('ley', -1)).toBe('caótico');
            expect(textoEjeAlineamientoPorValor('moral', 0)).toBe('neutral');
            // «No aplica» no tiene actitudes: no es un alineamiento interpretable.
            expect(getVectorDesdeIdBasico(0)).toBeNull();
            expect(alineamientosBasicosRegistrados().map((b) => b.Id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
            // Sus actitudes, por su nombre (las fusiones de Magic of Incarnum que puede moldear).
            expect(actitudesDeAlineamientoBasico('Neutral bueno')).toEqual([2, 4]);
            expect(actitudesDeAlineamientoBasico('neutral autentico')).toEqual([2]);
            expect(actitudesDeAlineamientoBasico('No aplica')).toEqual([]);
        });

        it('otros datos dan otras reglas: nada está fijado por id', () => {
            // Un catálogo con otros ids y otro nombre: manda lo que dicen sus actitudes.
            registrarAlineamientosBasicos([
                { Id: 20, Nombre: 'Ordenado y justo', Actitudes: [
                    { Id: 31, Nombre: 'Ordenado', Eje: 'ley', Valor: 1 }, { Id: 34, Nombre: 'Justo', Eje: 'moral', Valor: 1 }] },
                { Id: 21, Nombre: 'Libre y cruel', Actitudes: [
                    { Id: 33, Nombre: 'Libre', Eje: 'ley', Valor: -1 }, { Id: 35, Nombre: 'Cruel', Eje: 'moral', Valor: -1 }] },
            ]);
            expect(getVectorDesdeIdBasico(20)).toEqual({ ley: 1, moral: 1 });
            expect(getVectorDesdeIdBasico(1)).toBeNull();
            expect(cumpleActitud(31, 20)).toBeTrue();
            expect(cumpleActitud(1, 20)).toBeFalse();
            expect(textoEjeAlineamientoPorValor('moral', -1)).toBe('cruel');
            expect(actitudesOpuestas({ ley: 1, moral: 1 })).toEqual([33, 35]);
        });

        it('un catálogo sin el eje ni el valor de las actitudes (una caché de antes) no borra lo registrado', () => {
            const antigua = [{ Id: 1, Nombre: 'Legal bueno', Actitudes: [{ Id: 1, Nombre: 'Legal' }, { Id: 4, Nombre: 'Bueno' }] }];
            expect(basicosInterpretables(antigua)).toBe(0);
            expect(basicosInterpretables(ALINEAMIENTOS_BASICOS_DE_PRUEBA)).toBe(9);
            registrarAlineamientosBasicos(antigua);
            expect(getVectorDesdeIdBasico(9)).toEqual({ ley: -1, moral: -1 });
        });

        it('las actitudes opuestas, en los ejes que no son neutrales; y la actitud de cada descriptor', () => {
            expect(actitudesOpuestas({ ley: 1, moral: 1 })).toEqual([3, 5]);
            expect(actitudesOpuestas({ ley: 0, moral: -1 })).toEqual([4]);
            expect(actitudesOpuestas({ ley: 0, moral: 0 })).toEqual([]);
            expect(actitudesOpuestas(null)).toEqual([]);
            const mapa = actitudesDeDescriptores([
                { Id: 12, Actitud: { Id: 5 } }, { Id: 2, Actitud: null }, { Id: 21, Actitud: { Id: 3 } },
            ]);
            expect([...mapa.entries()]).toEqual([[12, 5], [21, 3]]);
        });
    });

    it('lo que pide una preferencia sale de su dato, no de su nombre (bugs.md de sesiones, 2026-11-13)', () => {
        // Un nombre que diría otra cosa no cuenta: manda el dato.
        expect(reglaDePreferenciaAlineamiento({ Nombre: 'Siempre Legal', Valor: -1, Prohibe: false, Id_prioridad: 3 } as any))
            .toEqual({ valor: -1, prohibe: false, prioridad: 3, estricta: true });
        expect(reglaDePreferenciaAlineamiento({ Valor: 1, Prohibe: true, Id_prioridad: 2 }))
            .toEqual({ valor: 1, prohibe: true, prioridad: 2, estricta: false });
        // Sin `Valor` («No aplica», «Ninguna preferencia», o una caché de antes), no pide nada.
        expect(reglaDePreferenciaAlineamiento({ Nombre: 'Nunca Legal' } as any)).toBeNull();
        expect(reglaDePreferenciaAlineamiento({ Valor: null, Prohibe: false, Id_prioridad: 0 })).toBeNull();
        expect(reglaDePreferenciaAlineamiento(null)).toBeNull();
        expect(datoDePreferencia({ Valor: '1', Prohibe: 1, Id_prioridad: '3' })).toEqual({ Valor: 1, Prohibe: true, Id_prioridad: 3 });
    });

    it('lo que exige un alineamiento en cada eje: una preferencia que prohíbe no exige ningún valor', () => {
        expect(extraerEjesAlineamientoDesdeContrato({
            Basico: { Id_basico: 0, Nombre: 'No aplica' },
            Ley: { Valor: 1, Prohibe: true, Id_prioridad: 3 }, Moral: { Valor: -1, Prohibe: false, Id_prioridad: 3 },
        })).toEqual({ ley: null, moral: -1 });
        expect(extraerEjesAlineamientoDesdeContrato({ Basico: { Id_basico: 7, Nombre: 'Caótico bueno' }, Ley: {}, Moral: {} }))
            .toEqual({ ley: -1, moral: 1 });
    });

    it('las actitudes sobre el alineamiento básico: neutral es serlo en algún eje', () => {
        expect(cumpleActitud(1, 2)).toBeTrue(); // legal: legal neutral
        expect(cumpleActitud(1, 4)).toBeFalse(); // legal: neutral bueno
        expect(cumpleActitud(2, 4)).toBeTrue(); // neutral: neutral bueno
        expect(cumpleActitud(2, 1)).toBeFalse(); // neutral: legal bueno
        expect(cumpleActitud(5, 9)).toBeTrue(); // maligno: caótico maligno
        expect(cumpleActitud(4, 9)).toBeFalse(); // bueno: caótico maligno
    });

    it('el alineamiento que pide un prerrequisito es el básico, no la combinación de `alineamientos`', () => {
        // El legal bueno «siempre» es la combinación 3, que como básico sería el legal maligno.
        expect(idBasicoDePrerrequisitoAlineamiento({ Id_alineamiento: 3, Id_alineamiento_basico: 1, Alineamiento_basico: 'Legal bueno' })).toBe(1);
        expect(idBasicoDePrerrequisitoAlineamiento({ Id_alineamiento: 73, Alineamiento_basico: 'Legal neutral' })).toBe(2);
        expect(idBasicoDePrerrequisitoAlineamiento({ Id_alineamiento: 3 })).toBe(0);
    });

    it('nombra una combinación del catálogo (que no trae Nombre) con su texto y su prioridad', () => {
        expect(nombreCombinacionAlineamiento({ Basico: { Nombre: 'Legal maligno' }, Ley: {}, Moral: {}, Prioridad: { Nombre: 'Siempre' } })).toBe('Legal maligno · Siempre');
        expect(nombreCombinacionAlineamiento({ Basico: { Nombre: 'Neutral bueno' }, Prioridad: null })).toBe('Neutral bueno');
        expect(nombreCombinacionAlineamiento(null)).toBe('');
    });
});
