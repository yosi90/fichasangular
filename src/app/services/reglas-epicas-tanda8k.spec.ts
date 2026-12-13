import { Dote } from 'src/app/interfaces/dote';
import { NuevoPersonajeService, origenDeDoteDelFamiliar } from './nuevo-personaje.service';
import { normalizeConjuroElegido } from './utils/dote-mapper';
import { vecesDeLaAptitud } from './utils/mascota-cupos';
import { leerCostesDeLasMascotas, leerMascotasPerdidas } from './sesiones.service';

// Tanda 8k de las reglas épicas: el conjuro de cada copia del *Conjuro de familiar* (al 21 y cada 10 niveles), con su
// origen como el de la API, y las esperas de la mascota perdida en la sesión.

const CONJURO_DE_FAMILIAR = {
    Id: 3439, Nombre: 'Conjuro de familiar', Descripcion: '', Beneficio: '', Normal: '', Especial: '',
    Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Tipos: [], Repetible: 1, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0,
    Oficial: true,
    Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 },
    Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
    Conjuro_elegido: normalizeConjuroElegido({ Tipo: 'arcano', Nivel_maximo: 8, Conocido: true }),
    Modificadores: {}, Prerrequisitos: {},
} as unknown as Dote;

const FILA = { Id: 7, Nivel: 21, Dote: { Id: 3439, Nombre: 'Conjuro de familiar' }, Destinatario: 'amo', Nota: null, Repite_cada: 10 } as any;

describe('Reglas épicas, tanda 8k', () => {
    describe('las copias del Conjuro de familiar', () => {
        it('una al 21 y otra cada 10 niveles (`Repite_cada`); sin él, una', () => {
            expect([20, 21, 30, 31, 41].map((n) => vecesDeLaAptitud(FILA, n))).toEqual([0, 1, 1, 2, 3]);
            expect(vecesDeLaAptitud({ Nivel: 3, Repite_cada: null } as any, 40)).toBe(1);
        });

        it('el origen de cada copia lleva el nivel en que la gana, como la API', () => {
            expect(origenDeDoteDelFamiliar(null, 31)).toBe('Familiar (nivel 31)');
            expect(origenDeDoteDelFamiliar('Por el familiar épico.', 21)).toBe('Familiar (nivel 21: por el familiar épico)');
            expect(origenDeDoteDelFamiliar('Solo mientras el familiar esté al alcance de la mano del amo'))
                .toBe('Familiar (solo mientras el familiar esté al alcance de la mano del amo)');
            expect(origenDeDoteDelFamiliar('x'.repeat(200), 21)).toBe('Familiar (nivel 21)');
        });

        function motor(contextuales: Array<{ origen: string; }> = []): any {
            return {
                personajeCreacion: { DotesContextuales: contextuales.map((c) => ({ Dote: { Id: 3439 }, Contexto: { Origen: c.origen } })) },
                dotesPendientes: [] as any[],
                crearDotePendiente: (fuente: string, origen: string, nivel: unknown) => ({ id: `p${origen}`, fuente, origen, nivel, estado: 'pendiente' }),
                agregarDoteAlPersonaje: jasmine.createSpy('agregar').and.returnValue(true),
                aplicarModificadoresDote: () => undefined,
            };
        }
        const asegurar = (NuevoPersonajeService.prototype as any).asegurarCopiasDelFamiliar;

        it('cada copia que falta es un hueco de esa dote para elegir su conjuro, con su origen fijo', () => {
            const m = motor();
            asegurar.call(m, FILA, CONJURO_DE_FAMILIAR, 31);
            expect(m.dotesPendientes.map((p: any) => [p.fuente, p.origenFijo, p.soloDote.Id, p.soloDotePor]))
                .toEqual([['familiar', 'Familiar (nivel 21)', 3439, 'la que le da su familiar'], ['familiar', 'Familiar (nivel 31)', 3439, 'la que le da su familiar']]);
            expect(m.agregarDoteAlPersonaje).not.toHaveBeenCalled();
            // Otra vez, con los huecos ya abiertos: no se duplican.
            asegurar.call(m, FILA, CONJURO_DE_FAMILIAR, 31);
            expect(m.dotesPendientes.length).toBe(2);
        });

        it('las copias que ya tiene cuentan', () => {
            const m = motor([{ origen: 'Familiar (nivel 21)' }]);
            asegurar.call(m, FILA, CONJURO_DE_FAMILIAR, 31);
            expect(m.dotesPendientes.map((p: any) => p.origenFijo)).toEqual(['Familiar (nivel 31)']);
        });

        it('una dote sin extra que se repite se añade directamente', () => {
            const m = motor();
            const sinExtra = { ...CONJURO_DE_FAMILIAR, Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
                Conjuro_elegido: undefined } as unknown as Dote;
            expect(asegurar.call(m, FILA, sinExtra, 21)).toBeTrue();
            expect(m.agregarDoteAlPersonaje).toHaveBeenCalledWith(sinExtra, 'Familiar (nivel 21)', 0, 'No aplica');
            expect(m.dotesPendientes).toEqual([]);
        });
    });

    describe('las esperas de la mascota perdida (API 1.55.0)', () => {
        it('la sesión lee esperaHastaNivel y la penalización de las perdidas y de los costes', () => {
            const perdidas = leerMascotasPerdidas([{ idEvento: 3, mascota: 'montura', nombre: 'Trueno', idMonstruo: 4, idPlantilla: 0, causa: 'muerte',
                revivible: true, esperaReemplazo: '30 días', esperaHastaNivel: ['paladín', ''], penalizacion: -1 }]);
            const costes = leerCostesDeLasMascotas([{ mascota: 'montura', tiene: false, esperaReemplazo: '30 días', esperaHastaNivel: ['paladín'],
                penalizacionPerdida: -1 }]);
            expect(perdidas[0]).toEqual(jasmine.objectContaining({ esperaHastaNivel: ['paladín'], penalizacion: -1 }));
            expect(costes[0]).toEqual(jasmine.objectContaining({ esperaHastaNivel: ['paladín'], penalizacionPerdida: -1 }));
        });
    });
});
