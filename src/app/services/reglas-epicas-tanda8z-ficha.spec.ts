import { RacialDetalle } from '../interfaces/racial';
import { baseApi } from 'src/testing/clases-de-monstruo-api';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { aptitudConDescripcion, aptitudesSinDescripcion } from './utils/aptitudes-clase';
import { nivelDeLaEleccionDeLaAptitud } from './utils/niveles-creacion';
import { ajusteDeLosRaciales, resolverRacialesFinales } from './utils/racial-opcionales';
import { normalizeRazaApi } from './utils/raza-mapper';

// Tanda 8z de las reglas épicas (la ficha): el nivel de la elección en los niveles de orden desconocido, el ajuste de nivel
// de los rasgos elegidos de una raza mutada y las aptitudes sin descripción, que no se pueden pulsar.

function racial(id: number, nombre: string, extra: Partial<RacialDetalle> = {}): RacialDetalle {
    return { Id: id, Nombre: nombre, Descripcion: 'd', Oficial: true, ...extra } as RacialDetalle;
}

describe('Reglas épicas, tanda 8z: el nivel de la elección en un nivel de orden desconocido', () => {
    const fuego = { tipo: 'especial' as const, idElemento: 80, idExtra: 502 };

    it('cuenta el nivel de la clase aunque no se sepa su sitio entre los de las otras clases', () => {
        const niveles = [
            { idClase: 7, nivelClase: 1, ordenConocido: false, elecciones: [] },
            { idClase: 232, nivelClase: 1, ordenConocido: false, elecciones: [] },
            { idClase: 232, nivelClase: 5, ordenConocido: false, elecciones: [fuego] },
            { idClase: 232, nivelClase: 10, ordenConocido: true, elecciones: [fuego] },
        ];
        expect(nivelDeLaEleccionDeLaAptitud(niveles, 80, 502, 232)).toBe(5);
        expect(nivelDeLaEleccionDeLaAptitud(niveles, 80, 502)).toBe(5);
        // Sin la elección en el de orden desconocido, el primero que la apunta.
        expect(nivelDeLaEleccionDeLaAptitud(niveles.filter((n) => n.nivelClase !== 5), 80, 502, 232)).toBe(10);
    });
});

describe('Reglas épicas, tanda 8z: los rasgos elegidos de una raza mutada', () => {
    /** La combinada como la da `GET /razas/{id}/sobre/{idBase}` con la regla `unir`: los rasgos de la base y los suyos. */
    function combinada(): any {
        return {
            ...baseApi('humano'), i: 900, n: 'Mutada de prueba', Mutada: true, aju: 1,
            Grupos_raciales: [{ Grupo: 1, Elecciones: 2, Maximo_con_ajuste: 1 }],
            rac: [
                racial(1, 'Rasgo fijo de la base'),
                racial(100, 'Aptitud de la base con asterisco', { Opcional: 1, Ajuste_nivel: 1 }),
                racial(101, 'Aptitud de la base', { Opcional: 1 }),
                racial(102, 'Aptitud de la base', { Opcional: 1 }),
                racial(200, 'Rasgo de la mutada'),
            ],
        };
    }

    it('los de la base que conserva cuentan su ajuste de nivel y su grupo', () => {
        const raza = normalizeRazaApi(combinada());
        const finales = resolverRacialesFinales(raza.Raciales as RacialDetalle[], { 1: ['id:100', 'id:101'] }, raza.Grupos_raciales);
        expect(finales?.map((r) => r.Id)).toEqual([1, 200, 100, 101]);
        expect(ajusteDeLosRaciales(finales)).toBe(1);
        expect(resolverRacialesFinales(raza.Raciales as RacialDetalle[], { 1: ['id:100'] }, raza.Grupos_raciales)).toBeNull();
    });

    it('al adquirirla, el ajuste de nivel de la raza suma el de los rasgos que eligió', () => {
        const svc = new NuevoPersonajeService();
        expect(svc.seleccionarRaza(normalizeRazaApi(baseApi('humano')))).toBeTrue();
        expect(svc.adquirirRazaMutada(normalizeRazaApi(combinada()), { 1: ['id:100', 'id:102'] })).toBeTrue();
        expect(svc.PersonajeCreacion.Raza.Ajuste_nivel).toBe(2);

        const otro = new NuevoPersonajeService();
        expect(otro.seleccionarRaza(normalizeRazaApi(baseApi('humano')))).toBeTrue();
        expect(otro.adquirirRazaMutada(normalizeRazaApi(combinada()), { 1: ['id:101', 'id:102'] })).toBeTrue();
        expect(otro.PersonajeCreacion.Raza.Ajuste_nivel).toBe(1);
    });
});

describe('Reglas épicas, tanda 8z: las aptitudes sin descripción', () => {
    it('sin descripción no se pueden abrir; sin el dato, sí', () => {
        expect(aptitudConDescripcion({ Id: 1, Descripcion: 'Texto' })).toBeTrue();
        expect(aptitudConDescripcion({ Id: 1, Descripcion: '  ' })).toBeFalse();
        expect(aptitudConDescripcion({ Id: 1, Descripcion: null })).toBeFalse();
        expect(aptitudConDescripcion({ Id: 1, Nombre: 'Solo id y nombre' })).toBeTrue();
        expect(aptitudConDescripcion(null)).toBeTrue();
    });

    it('las de las tablas de las clases y de sus niveles de sustitución', () => {
        const clase: any = {
            Desglose_niveles: [
                { Especiales: [{ Especial: { Id: 10, Nombre: 'Con texto', Descripcion: 'x' } }, { Especial: { Id: 11, Nombre: 'Sin texto', Descripcion: '' } }] },
            ],
            Sustituciones: [{ Niveles: [{ Especiales: [{ Especial: { Id: 12, Nombre: 'Sustituta sin texto', Descripcion: '' } }] }] }],
        };
        expect([...aptitudesSinDescripcion([clase, null])].sort()).toEqual([11, 12]);
        expect(aptitudesSinDescripcion(null).size).toBe(0);
    });
});
