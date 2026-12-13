import { Dote } from 'src/app/interfaces/dote';
import { NuevoPersonajeService, origenDeDoteDelFamiliar } from './nuevo-personaje.service';
import { normalizeConjuroElegido } from './utils/dote-mapper';
import { vecesDeLaAptitud } from './utils/mascota-cupos';
import { leerCostesDeLasMascotas, leerMascotasPerdidas } from './sesiones.service';
import { causasDePerder, claseDeLaMontura, TEXTOS_MASCOTA, textosDeLaMascota } from './utils/mascota-sesion';
import { TEXTOS_SELECTOR_MONTURA, textosDelSelectorDeMontura } from 'src/app/components/nuevo-personaje/selector-companero-modal/selector-companero-modal.component';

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

    describe('las copias, tras la revisión del máster (C1 y C3)', () => {
        it('la copia no pide los prerrequisitos de la dote al amo: solo se juzga su conjuro (C1; MNE, pág. 17)', () => {
            const evaluar = jasmine.createSpy('evaluarPrerrequisitosDote')
                .and.returnValue({ estado: 'blocked_failed', razones: ['Inteligencia 25'], advertencias: [] });
            const m: any = {
                cumpleRestriccionTipoDote: () => true,
                motivoDoteEpicaEnElHueco: () => null,
                motivoFueraDeLaListaEpica: () => null,
                dotesDelSujetoDeLaPendiente: () => ({}),
                soloConElArmaDeSuDeidad: (_d: unknown, _p: unknown, extras: unknown) => extras,
                resolverExtrasDisponiblesDote: () => [{ Id: 50, Nombre: 'Bola de fuego' }],
                filtrarExtrasPorRepeticionDote: (_d: unknown, extras: unknown) => extras,
                validarRepeticionDote: () => true,
                evaluarPrerrequisitosDote: evaluar,
            };
            const crear = (NuevoPersonajeService.prototype as any).crearCandidatoDote;
            const delFamiliar = { fuente: 'familiar', soloDote: { Id: 3439, Nombre: 'Conjuro de familiar' }, tipoPermitido: null };
            expect(crear.call(m, CONJURO_DE_FAMILIAR, delFamiliar, 50, 'Bola de fuego').evaluacion.estado).toBe('eligible');
            expect(crear.call(m, CONJURO_DE_FAMILIAR, delFamiliar).evaluacion.estado).toBe('eligible');
            expect(evaluar).not.toHaveBeenCalled();
            // En un hueco normal (quien toma la dote), sí los pide.
            expect(crear.call(m, CONJURO_DE_FAMILIAR, { fuente: 'nivel', tipoPermitido: null }, 50, 'Bola de fuego').evaluacion.estado)
                .toBe('blocked_failed');
        });

        function conCopias(elegidas: string[], pendientes: string[] = []): any {
            const m: any = {
                personajeCreacion: {
                    DotesContextuales: elegidas.map((origen, i) => ({ Dote: { Id: 3439 }, Contexto: { Origen: origen, Id_extra: 50 + i } })),
                },
                dotesPendientes: pendientes.map((origen) => ({ fuente: 'familiar', estado: 'pendiente', origenFijo: origen, soloDote: { Id: 3439 } })),
                tablaDelFamiliar: () => ({ tabla: { Aptitudes: [FILA] } }),
            };
            m.quitarDoteDeLaFicha = jasmine.createSpy('quitar').and.callFake((id: number, idExtra: number, origen: string) => {
                m.personajeCreacion.DotesContextuales = m.personajeCreacion.DotesContextuales
                    .filter((d: any) => !(d.Contexto.Origen === origen && d.Contexto.Id_extra === idExtra));
                return true;
            });
            return m;
        }
        const quitarDeMas = (NuevoPersonajeService.prototype as any).quitarLasCopiasDeMasDelFamiliar;
        const origenes = (m: any) => m.personajeCreacion.DotesContextuales.map((d: any) => d.Contexto.Origen);

        it('perder un nivel del 31 al 30 quita la copia del 31, con su conjuro (C3; MNE, pág. 17, tabla 1-15)', () => {
            const m = conCopias(['Familiar (nivel 31)', 'Familiar (nivel 21: por el familiar épico)']);
            quitarDeMas.call(m, {}, 30);
            expect(origenes(m)).toEqual(['Familiar (nivel 21: por el familiar épico)']);
            expect(m.quitarDoteDeLaFicha).toHaveBeenCalledOnceWith(3439, 50, 'Familiar (nivel 31)');
        });

        it('del 21 al 20 quita la única; la pendiente de más también se va; si caben, nada', () => {
            const m = conCopias(['Familiar (nivel 21)']);
            quitarDeMas.call(m, {}, 20);
            expect(origenes(m)).toEqual([]);
            const conPendiente = conCopias(['Familiar (nivel 21)'], ['Familiar (nivel 31)']);
            quitarDeMas.call(conPendiente, {}, 30);
            expect(conPendiente.dotesPendientes).toEqual([]);
            expect(origenes(conPendiente)).toEqual(['Familiar (nivel 21)']);
            const caben = conCopias(['Familiar (nivel 21)', 'Familiar (nivel 31)']);
            quitarDeMas.call(caben, {}, 31);
            expect(caben.quitarDoteDeLaFicha).not.toHaveBeenCalled();
        });
    });

    describe('el nombre de la montura, el de su aptitud (E3 de la revisión del máster)', () => {
        const fuente = (nombreClase: string, nombreEspecial: string, datos: any = {}) => ({ nombreClase, nombreEspecial, datos }) as any;

        it('el siervo infernal del guardia negro no es una montura; la del paladín, su montura especial', () => {
            const siervo = textosDeLaMascota('montura', [fuente('Guardia negro', 'Siervo infernal')]);
            expect([siervo.que, siervo.obtener, siervo.etiqueta, !!siervo.femenino]).toEqual(['siervo infernal', 'Llamar a un siervo infernal', 'Siervo infernal', false]);
            expect(causasDePerder('montura', siervo)[0].nombre).toBe('Liberarlo');
            const especial = textosDeLaMascota('montura', [fuente('Emisario divino', 'Montura especial (emisario divino)', { Solo_mejora: true }),
                fuente('Paladín', 'Montura especial')]);
            expect([especial.que, especial.obtener, !!especial.femenino]).toEqual(['montura especial', 'Llamar a una montura especial', true]);
            expect(claseDeLaMontura([fuente('Guardia negro', 'Siervo infernal')])).toBe('guardia negro');
            // Sin fuente, los de siempre; el compañero y el familiar no cambian.
            expect(textosDeLaMascota('montura', [])).toBe(TEXTOS_MASCOTA.montura);
            expect(textosDeLaMascota('familiar', [fuente('Mago', 'Familiar')])).toBe(TEXTOS_MASCOTA.familiar);
        });

        it('el selector, con su nombre y la clase de su nivel', () => {
            const t = textosDelSelectorDeMontura([fuente('Guardia negro', 'Siervo infernal')]);
            expect([t.el, t.del, t.tipo, t.nivelDe, t.otro, t.nombrePorDefecto]).toEqual(['el siervo infernal', 'del siervo infernal', 'Siervo infernal', 'guardia negro', 'otro', 'Siervo infernal de ...']);
            // Sin fuentes, los de la montura del paladín.
            expect(textosDelSelectorDeMontura([])).toEqual(TEXTOS_SELECTOR_MONTURA);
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
