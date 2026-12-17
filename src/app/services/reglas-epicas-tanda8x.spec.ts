import { Clase } from '../interfaces/clase';
import { normalizeClase } from './clase.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { normalizeRazaApi } from './utils/raza-mapper';
import { claveDeEnergiaElegida, energiasElegidasDeLasAptitudes, valorDeResistenciaTotal } from './utils/resistencias-energia';
import {
    ID_ENERGIA_ELEGIDA,
    cuerpoDeResistenciasDeAptitud,
    cuerpoDeResistenciasEnergia,
    filasDeResistenciasDeAptitud,
    filasDeResistenciasEnergia,
} from './utils/resistencias-energia-formulario';
import { baseApi, guerreroApi } from 'src/testing/clases-de-monstruo-api';

// Tanda 8x de las reglas épicas: la energía elegida, con la clase de la elección (E1 de la revisión del máster de la 8w),
// las filas «Elegir» con varias elecciones (`Elecciones`, caché `clases` 60) y las resistencias en los formularios.

const ACIDO = { Id_tipo: 1, Tipo: 'Ácido' };
const FUEGO = { Id_tipo: 6, Tipo: 'Fuego' };
const ENERGIAS = [{ Id: 1, Nombre: 'Ácido' }, { Id: 6, Nombre: 'Fuego' }, { Id: 7, Nombre: 'Frío' }];
const CARACTERISTICAS = { Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 };

/** «Resistencia a la energía» con «Elegir»: la energía elegida, con su cifra en esa clase. */
function resistenciaElegida(valor: number, elecciones = 1): Record<string, any> {
    return {
        Especial: { Id: 81, Nombre: 'Resistencia a la energía' }, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir',
        Id_interno: 9081, Nivel: 1, Resistencias_energia: [{ Tipo: '', Valor: valor, Se_suma: false }],
        ...(elecciones > 1 ? { Elecciones: elecciones } : {}),
    };
}

describe('Reglas épicas, tanda 8x: la energía elegida con su clase', () => {
    it('la clave lleva la clase de la elección; sin ella, la de antes', () => {
        expect(claveDeEnergiaElegida(81, 70)).toBe('81|70');
        expect(claveDeEnergiaElegida(81)).toBe('81|');
        const elegidas = energiasElegidasDeLasAptitudes([
            { Id: 81, Extra: 'Fuego', Id_clase: 70 }, { Id: 81, Extra: 'Frío', Id_clase: 72 }, { Id: 81, Extra: 'Ácido' },
        ], ENERGIAS);
        expect([...elegidas.keys()].sort()).toEqual(['81|', '81|70', '81|72']);
    });

    it('`Elecciones` llega en la aptitud de la clase solo si pasa de 1', () => {
        const clase = normalizeClase(guerreroApi(72, 'Brujo arcano', { 1: [resistenciaElegida(5, 2)], 2: [resistenciaElegida(10)] }));
        expect(clase.Desglose_niveles[0].Especiales[0].Elecciones).toBe(2);
        expect('Elecciones' in clase.Desglose_niveles[1].Especiales[0]).toBeFalse();
    });

    describe('en la creación', () => {
        let alma: Clase;
        let brujo: Clase;
        let svc: NuevoPersonajeService;

        beforeEach(() => {
            alma = normalizeClase(guerreroApi(70, 'Alma predilecta', { 1: [resistenciaElegida(10)] }));
            brujo = normalizeClase(guerreroApi(72, 'Brujo arcano', { 1: [resistenciaElegida(5, 2)] }));
            svc = new NuevoPersonajeService();
            svc.setCatalogoClases([alma, brujo]);
            svc.setCatalogoEnergias(ENERGIAS);
            expect(svc.seleccionarRaza(normalizeRazaApi(baseApi('humano')), null, null)).toBeTrue();
            svc.aplicarCaracteristicasGeneradas(CARACTERISTICAS);
        });

        function subir(clase: Clase, extras: Record<string, { idExtra: number; extra: string; }>): void {
            const r = svc.aplicarSiguienteNivelClase(clase, null, null, false, null, extras as any);
            expect(r.aplicado).withContext(r.razon ?? '').toBeTrue();
            svc.registrarDotesPendientesPorProgresion(`${clase.Nombre} nivel ${r.nivelAplicado}`);
            svc.getDotesPendientes().forEach((d) => svc.omitirDotePendiente(d.id));
        }

        it('la fila «Elegir» con dos elecciones pide dos extras', () => {
            expect(svc.obtenerEspecialesExtraPendientesSiguienteNivelClase(brujo).map((p) => p.clave)).toEqual(['especial:0', 'especial:0#2']);
            expect(svc.obtenerEspecialesExtraPendientesSiguienteNivelClase(alma).map((p) => p.clave)).toEqual(['especial:0']);
        });

        it('cada energía cuenta con la cifra de la clase con la que se eligió (alma predilecta y brujo arcano)', () => {
            subir(alma, { 'especial:0': { idExtra: 6, extra: 'Fuego' } });
            subir(brujo, { 'especial:0': { idExtra: 7, extra: 'Frío' }, 'especial:0#2': { idExtra: 1, extra: 'Ácido' } });
            const elegidas = svc.PersonajeCreacion.Claseas.filter((c) => c.Id === 81).map((c) => [c.Extra, c.Id_clase]);
            expect(elegidas).toEqual([['Fuego', 70], ['Frío', 72], ['Ácido', 72]]);
            expect((svc.PersonajeCreacion.ResistenciasEnergia ?? []).map(valorDeResistenciaTotal).sort())
                .toEqual(['Frío 5', 'Fuego 10', 'Ácido 5']);
        });
    });
});

describe('Reglas épicas, tanda 8x: las resistencias en los formularios', () => {
    it('las de una aptitud de clase: la energía elegida sin `Id_tipo` y «Solo a la natural» solo con «Se suma»', () => {
        const filas = filasDeResistenciasDeAptitud([
            { Id_tipo: null, Tipo: '', Valor: 10, Se_suma: false, Solo_a_la_natural: false },
            { ...FUEGO, Valor: 5, Se_suma: true, Solo_a_la_natural: true },
        ]);
        expect(filas.map((f) => [f.id, f.nombre, f.valor, f.seSuma, f.soloALaNatural]))
            .toEqual([[ID_ENERGIA_ELEGIDA, 'La energía elegida', 10, false, false], [6, 'Fuego', 5, true, true]]);
        filas[1].seSuma = false;
        expect(cuerpoDeResistenciasDeAptitud(filas)).toEqual([
            { Id_tipo: null, Valor: 10, Se_suma: false, Solo_a_la_natural: false },
            { Id_tipo: 6, Valor: 5, Se_suma: false, Solo_a_la_natural: false },
        ]);
    });

    it('las de un rasgo racial llevan `se_suma`; las de una raza, no', () => {
        const filas = filasDeResistenciasEnergia([{ ...FUEGO, Valor: 5, Se_suma: true }, { ...ACIDO, Valor: 10 }]);
        expect(cuerpoDeResistenciasEnergia(filas, false, true)).toEqual([
            { id_tipo: 6, valor: 5, se_suma: true }, { id_tipo: 1, valor: 10, se_suma: false },
        ]);
        expect(cuerpoDeResistenciasEnergia(filas, false)).toEqual([{ id_tipo: 6, valor: 5 }, { id_tipo: 1, valor: 10 }]);
    });
});
