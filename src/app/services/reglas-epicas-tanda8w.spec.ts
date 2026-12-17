import { Clase } from '../interfaces/clase';
import { Raza } from '../interfaces/raza';
import { normalizeClase } from './clase.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { normalizePlantilla } from './utils/plantilla-mapper';
import { normalizeRacial } from './utils/racial-mapper';
import { getClaveSeleccionRacial } from './utils/racial-opcionales';
import { normalizeRazaApi } from './utils/raza-mapper';
import {
    energiasElegidasDeLasAptitudes,
    normalizarResistenciasEnergia,
    normalizarResistenciasEnergiaDeAptitud,
    origenesDeResistenciaTotal,
    resistenciasDeLasAptitudesDeClase,
    resistenciasDeLosRaciales,
    textoDeResistenciaDato,
    totalesDeResistencias,
    valorDeResistenciaTotal,
} from './utils/resistencias-energia';
import { baseApi, guerreroApi } from 'src/testing/clases-de-monstruo-api';
import { normalizeArma } from './arma.service';
import { atacaADistancia } from './utils/competencias-armas';
import { extraConTipoArma } from './utils/extras-dotes';

// Tanda 8w de las reglas épicas: las resistencias a la energía de las aptitudes de clase (caché `clases` 59) y de los rasgos
// raciales (cachés `razas` 52, `monstruos` 38 y `plantillas` 33), con `Se_suma`, en el total de la creación como en la
// ficha de la API (`utils/resistencias_energia.py`, `totales`).

const ELECTRICIDAD = { Id_tipo: 2, Tipo: 'Electricidad' };
const FUEGO = { Id_tipo: 6, Tipo: 'Fuego' };
const FRIO = { Id_tipo: 7, Tipo: 'Frío' };
const ENERGIAS = [{ Id: 2, Nombre: 'Electricidad' }, { Id: 6, Nombre: 'Fuego' }, { Id: 7, Nombre: 'Frío' }];
const CARACTERISTICAS = { Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 };

/** Una aptitud de la tabla de una clase, como la da la API, con sus resistencias en ese nivel. */
function aptitud(id: number, nombre: string, resistencias: object[] | undefined, extra: Record<string, any> = {}): Record<string, any> {
    return {
        Especial: { Id: id, Nombre: nombre }, Id_extra: 0, Extra: '', Id_interno: 9000 + id, Nivel: 1,
        ...(resistencias ? { Resistencias_energia: resistencias } : {}), ...extra,
    };
}

/** El cantor de tormentas (Escarcha ardiente): resistencia a la electricidad 5 a nivel 4, 10 a 6 y 15 a 8. */
function cantorDeTormentas(): Clase {
    const electricidad = (valor: number) => [aptitud(80, 'Resistencia a la electricidad', [{ ...ELECTRICIDAD, Valor: valor, Se_suma: false }])];
    return normalizeClase(guerreroApi(70, 'Cantor de tormentas', { 4: electricidad(5), 6: electricidad(10), 8: electricidad(15) }));
}

describe('Reglas épicas, tanda 8w: los datos de las cachés', () => {
    it('la aptitud de un nivel de la clase trae sus resistencias, con la energía elegida sin `Id_tipo`; sin ninguna, no', () => {
        const clase = normalizeClase(guerreroApi(70, 'Alma predilecta', {
            1: [aptitud(81, 'Resistencia a la energía', [{ Tipo: '', Valor: 10, Se_suma: false }]), aptitud(82, 'Furia', undefined)],
            2: [aptitud(83, 'Resistencia al fuego', [{ ...FUEGO, Valor: 5, Se_suma: true }, { Id_tipo: null, Tipo: '', Valor: 0 }])],
            3: [aptitud(84, 'Sin filas', [])],
        }));
        const [n1, n2, n3] = clase.Desglose_niveles;
        expect(n1.Especiales[0].Resistencias_energia).toEqual([{ Id_tipo: null, Tipo: '', Valor: 10, Se_suma: false, Solo_a_la_natural: false }]);
        expect('Resistencias_energia' in n1.Especiales[1]).toBeFalse();
        expect(n2.Especiales[0].Resistencias_energia).toEqual([{ ...FUEGO, Valor: 5, Se_suma: true, Solo_a_la_natural: false }]);
        expect('Resistencias_energia' in n3.Especiales[0]).toBeFalse();
        // Las dotes de la tabla no las llevan.
        expect(n1.Dotes.every((d) => !('Resistencias_energia' in d))).toBeTrue();
    });

    it('`normalizarResistenciasEnergiaDeAptitud` y `normalizarResistenciasEnergia` con `Se_suma`', () => {
        expect(normalizarResistenciasEnergiaDeAptitud([{ Id_tipo: 0, Tipo: '', Valor: 10 }, { ...FRIO, Valor: 5, Se_suma: 1 }]))
            .toEqual([{ Id_tipo: null, Tipo: '', Valor: 10, Se_suma: false, Solo_a_la_natural: false }, { ...FRIO, Valor: 5, Se_suma: true, Solo_a_la_natural: false }]);
        expect(normalizarResistenciasEnergiaDeAptitud([{ ...FRIO, Valor: 5, Se_suma: true, Solo_a_la_natural: true }, { ...FRIO, Valor: 5, Solo_a_la_natural: true }]))
            .toEqual([{ ...FRIO, Valor: 5, Se_suma: true, Solo_a_la_natural: true }, { ...FRIO, Valor: 5, Se_suma: false, Solo_a_la_natural: false }]);
        expect(normalizarResistenciasEnergia([{ ...FUEGO, Valor: 5, Se_suma: true }, { ...FRIO, Valor: 10 }]))
            .toEqual([{ ...FUEGO, Valor: 5, Se_suma: true }, { ...FRIO, Valor: 10 }]);
    });

    it('el racial trae sus resistencias en la raza (API y caché), la plantilla y el monstruo', () => {
        const quitina = { Id: 900, Nombre: 'Quitina: resistencia al fuego 5 (dromita)', Resistencias_energia: [{ ...FUEGO, Valor: 5, Se_suma: true }] };
        expect(normalizeRacial(quitina).Resistencias_energia).toEqual([{ ...FUEGO, Valor: 5, Se_suma: true }]);
        expect(normalizeRacial({ Id: 1, Nombre: 'Sin' }).Resistencias_energia).toEqual([]);
        const razaApi = normalizeRazaApi({ ...baseApi('humano'), rac: [{ ...quitina, Dotes: [], Habilidades: { Base: [], Custom: [] } }] });
        expect(razaApi.Raciales[0].Resistencias_energia).toEqual([{ ...FUEGO, Valor: 5, Se_suma: true }]);
        const plantilla = normalizePlantilla({ Id: 3, Nombre: 'Erudito espectral', Raciales: [{ Racial: quitina, Dg: 1 }] });
        expect(plantilla.Raciales[0].Racial.Resistencias_energia).toEqual([{ ...FUEGO, Valor: 5, Se_suma: true }]);
    });

    it('el texto de una resistencia para los detalles', () => {
        expect(textoDeResistenciaDato({ ...FUEGO, Valor: 5, Se_suma: true })).toBe('Fuego 5, se suma');
        expect(textoDeResistenciaDato({ ...ELECTRICIDAD, Valor: 10 })).toBe('Electricidad 10');
        expect(textoDeResistenciaDato({ ...FRIO, Valor: 5, Se_suma: true, Solo_a_la_natural: true })).toBe('Frío 5, se suma a la natural');
        expect(textoDeResistenciaDato({ Id_tipo: null, Tipo: '', Valor: 10, Se_suma: false })).toBe('la energía elegida 10');
    });
});

describe('Reglas épicas, tanda 8w: el total con los rasgos y las aptitudes', () => {
    it('las que no se suman cuentan con la raza (la más alta); las de `se_suma`, como las dotes', () => {
        const totales = totalesDeResistencias({ nombre: 'Dromita', filas: [{ ...FUEGO, Valor: 10 }] }, [], 1,
            [{ nombre: 'Resistencia a la energía', idExtra: 6, extra: 'Fuego', valor: 10 }],
            [
                { origen: 'Quitina: resistencia al fuego 5 (dromita)', idTipo: 6, energia: 'Fuego', valor: 5, como: 'se_suma' },
                { origen: 'Resistencia al fuego (Discípulo de Mefistófeles)', idTipo: 6, energia: 'Fuego', valor: 20, como: 'aptitud' },
                { origen: 'Resistencia al frío (Acechador)', idTipo: 7, energia: 'Frío', valor: 5, como: 'aptitud' },
                { origen: 'Sin energía', idTipo: 0, energia: '', valor: 5, como: 'aptitud' },
            ]);
        expect(totales.map(valorDeResistenciaTotal)).toEqual(['Fuego 35', 'Frío 5']);
        expect(origenesDeResistenciaTotal(totales[0])).toBe(
            'Dromita 10 (no se suma) · Resistencia al fuego (Discípulo de Mefistófeles) 20 · Resistencia a la energía 10 · Quitina: resistencia al fuego 5 (dromita) 5');
    });

    it('el acechador invernal de Iborighu se suma solo a la natural (E2 de la revisión del máster de la 8w)', () => {
        // Escarcha ardiente, pág. 73; las demás no se apilan (GDM, pág. 298). Mago de la escarcha 2 y acechador 5: frío 10.
        const mago = { origen: 'Resistencia al frío (Mago de la escarcha)', idTipo: 7, energia: 'Frío', valor: 10, como: 'aptitud' as const };
        const acechador = { origen: 'Resistencia al frío (Acechador invernal de Iborighu)', idTipo: 7, energia: 'Frío', valor: 5, como: 'se_suma_a_la_natural' as const };
        expect(totalesDeResistencias(null, [], 7, [], [mago, acechador]).map(valorDeResistenciaTotal)).toEqual(['Frío 10']);
        expect(origenesDeResistenciaTotal(totalesDeResistencias(null, [], 7, [], [mago, acechador])[0])).toBe(
            'Resistencia al frío (Acechador invernal de Iborighu) 5 (no se suma) · Resistencia al frío (Mago de la escarcha) 10');
        const raza = (valor: number) => ({ nombre: 'Gigante de escarcha', filas: [{ ...FRIO, Valor: valor }] });
        expect(totalesDeResistencias(raza(5), [], 7, [], [acechador]).map(valorDeResistenciaTotal)).toEqual(['Frío 10']);
        expect(totalesDeResistencias(raza(10), [], 7, [], [mago, acechador]).map(valorDeResistenciaTotal)).toEqual(['Frío 15']);
        // La de la clase sale de la tabla, con `Solo_a_la_natural`.
        const clase = normalizeClase(guerreroApi(72, 'Acechador invernal de Iborighu', {
            5: [aptitud(85, 'Resistencia al frío', [{ ...FRIO, Valor: 10, Se_suma: true, Solo_a_la_natural: true }])],
        }));
        expect(resistenciasDeLasAptitudesDeClase([{ nombre: 'Acechador invernal de Iborighu', nivel: 5, clase }], new Map()).map((r) => r.como))
            .toEqual(['se_suma_a_la_natural']);
    });

    it('sin `otras`, como antes', () => {
        expect(totalesDeResistencias({ nombre: 'Aasimar', filas: [{ ...FRIO, Valor: 5 }] }, [], 1, []).map(valorDeResistenciaTotal)).toEqual(['Frío 5']);
    });

    it('cada rasgo racial una vez, con su nombre', () => {
        const quitina = normalizeRacial({ Id: 900, Nombre: 'Quitina: resistencia al fuego 5 (dromita)', Resistencias_energia: [{ ...FUEGO, Valor: 5, Se_suma: true }] });
        expect(resistenciasDeLosRaciales([quitina, quitina, normalizeRacial({ Id: 1, Nombre: 'Visión en la oscuridad' })]))
            .toEqual([{ origen: 'Quitina: resistencia al fuego 5 (dromita)', idTipo: 6, energia: 'Fuego', valor: 5, como: 'se_suma' }]);
    });

    it('de las aptitudes, por clase, aptitud y energía, la fila del nivel más alto que tiene (el cantor de tormentas)', () => {
        const clase = cantorDeTormentas();
        const valores = (nivel: number) => resistenciasDeLasAptitudesDeClase([{ nombre: 'Cantor de tormentas', nivel, clase }], new Map())
            .map((r) => [r.origen, r.energia, r.valor]);
        expect(valores(3)).toEqual([]);
        expect(valores(4)).toEqual([['Resistencia a la electricidad (Cantor de tormentas)', 'Electricidad', 5]]);
        expect(valores(7)).toEqual([['Resistencia a la electricidad (Cantor de tormentas)', 'Electricidad', 10]]);
        expect(valores(10)).toEqual([['Resistencia a la electricidad (Cantor de tormentas)', 'Electricidad', 15]]);
    });

    it('la de la energía elegida vale a cada energía que eligió como extra de esa aptitud', () => {
        const clase = normalizeClase(guerreroApi(71, 'Erudito elemental', {
            1: [aptitud(81, 'Resistencia a la energía', [{ Tipo: '', Valor: 10, Se_suma: false }])],
        }));
        const elegidas = energiasElegidasDeLasAptitudes([
            { Id: 81, Extra: 'fuego' }, { Id: 81, Extra: 'Fuego' }, { Id: 81, Extra: 'Frío' }, { Id: 82, Extra: 'Ácido' }, { Id: 83, Extra: 'Espada larga' },
        ], ENERGIAS);
        // Sin la clase de la elección (tanda 8x): la clave de la aptitud sin clase.
        expect([...elegidas.entries()]).toEqual([['81|', [{ idTipo: 6, energia: 'Fuego' }, { idTipo: 7, energia: 'Frío' }]]]);
        expect(resistenciasDeLasAptitudesDeClase([{ nombre: 'Erudito elemental', nivel: 1, clase }], elegidas)).toEqual([
            { origen: 'Resistencia a la energía (Erudito elemental)', idTipo: 6, energia: 'Fuego', valor: 10, como: 'aptitud' },
            { origen: 'Resistencia a la energía (Erudito elemental)', idTipo: 7, energia: 'Frío', valor: 10, como: 'aptitud' },
        ]);
        // Sin elegir ninguna (o sin el catálogo de energías), nada.
        expect(resistenciasDeLasAptitudesDeClase([{ nombre: 'Erudito elemental', nivel: 1, clase }], new Map())).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8w: la creación', () => {
    function dromita(): Raza {
        const quitina = (id: number, energia: { Id_tipo: number; Tipo: string; }) => ({
            Id: id, Nombre: `Quitina: resistencia al ${energia.Tipo.toLowerCase()} 5 (dromita)`, Opcional: 1, Dotes: [],
            Habilidades: { Base: [], Custom: [] }, Resistencias_energia: [{ ...energia, Valor: 5, Se_suma: true }],
        });
        return normalizeRazaApi({
            ...baseApi('humano'), i: 77, n: 'Dromita',
            Resistencias_energia: [{ ...FRIO, Valor: 10 }],
            rac: [quitina(901, FUEGO), quitina(902, FRIO), quitina(903, ELECTRICIDAD)],
        });
    }

    function crear(raza: Raza, clases: Clase[], seleccion: Record<number, string> | null = null): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases(clases);
        svc.setCatalogoEnergias(ENERGIAS);
        expect(svc.seleccionarRaza(raza, null, seleccion)).toBeTrue();
        svc.aplicarCaracteristicasGeneradas(CARACTERISTICAS);
        return svc;
    }

    function subir(svc: NuevoPersonajeService, clase: Clase): void {
        const r = svc.aplicarSiguienteNivelClase(clase);
        expect(r.aplicado).withContext(r.razon ?? '').toBeTrue();
        svc.registrarDotesPendientesPorProgresion(`${clase.Nombre} nivel ${r.nivelAplicado}`);
        svc.getDotesPendientes().forEach((d) => svc.omitirDotePendiente(d.id));
    }

    const totales = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.ResistenciasEnergia ?? []).map(valorDeResistenciaTotal);

    it('la quitina elegida de la dromita se suma a la resistencia de la raza; las que no eligió, no', () => {
        const raza = dromita();
        const svc = crear(raza, [], { 1: getClaveSeleccionRacial(raza.Raciales.find((r) => r.Id === 902)!) });
        expect(totales(svc)).toEqual(['Frío 15']);
        expect(origenesDeResistenciaTotal(svc.PersonajeCreacion.ResistenciasEnergia![0]))
            .toBe('Dromita 10 · Quitina: resistencia al frío 5 (dromita) 5');
    });

    it('al subir de nivel, la resistencia de la aptitud de la clase entra y crece con su tabla', () => {
        const cantor = cantorDeTormentas();
        const svc = crear(normalizeRazaApi(baseApi('humano')), [cantor]);
        const porNivel: string[][] = [];
        for (let i = 0; i < 8; i++) {
            subir(svc, cantor);
            porNivel.push(totales(svc));
        }
        expect(porNivel).toEqual([[], [], [], ['Electricidad 5'], ['Electricidad 5'], ['Electricidad 10'], ['Electricidad 10'], ['Electricidad 15']]);
        expect(svc.PersonajeCreacion.ResistenciasEnergia![0].origenes)
            .toEqual([{ origen: 'Resistencia a la electricidad (Cantor de tormentas)', valor: 15, cuenta: true }]);
    });

    it('la de la energía elegida cuenta con la energía que eligió como extra de la aptitud, también si llega el catálogo después', () => {
        const erudito = normalizeClase(guerreroApi(71, 'Erudito elemental', {
            1: [aptitud(81, 'Resistencia a la energía', [{ Tipo: '', Valor: 10, Se_suma: false }])],
        }));
        const svc = crear(normalizeRazaApi(baseApi('humano')), [erudito]);
        subir(svc, erudito);
        svc.setCatalogoEnergias([]);
        // Lo que dejó elegir la aptitud (el extra con el nombre de la energía), en sus aptitudes.
        svc.PersonajeCreacion.Claseas = [...svc.PersonajeCreacion.Claseas, { Id: 81, Nombre: 'Resistencia a la energía', Extra: 'Fuego' } as any];
        svc.recalcularEfectosVentajas();
        expect(totales(svc)).toEqual([]);
        svc.setCatalogoEnergias(ENERGIAS);
        expect(totales(svc)).toEqual(['Fuego 10']);
        expect(svc.PersonajeCreacion.ResistenciasEnergia![0].origenes)
            .toEqual([{ origen: 'Resistencia a la energía (Erudito elemental)', valor: 10, cuenta: true }]);
    });
});

describe('Reglas épicas, tanda 8w: el explosionador de arena (revisión del máster, C1 y E3)', () => {
    it('sin crítico y sin tirada de ataque: fuera de Desarmar a distancia', () => {
        const explosionador = normalizeArma({
            Id: 900, Nombre: 'Explosionador de arena', A_distancia: true, Arrojadiza: false, Sin_tirada_de_ataque: true,
            Critico: null, Critico_rango: null, Critico_multiplicador: null,
        });
        expect(explosionador.Sin_tirada_de_ataque).toBeTrue();
        expect(explosionador.Critico_rango ?? null).toBeNull();
        expect(atacaADistancia(extraConTipoArma(explosionador))).toBeFalse();
        expect(atacaADistancia(extraConTipoArma(normalizeArma({ Id: 901, Nombre: 'Annulat', A_distancia: true, Arrojadiza: true })))).toBeTrue();
        expect(normalizeArma({ Id: 902, Nombre: 'Daga' }).Sin_tirada_de_ataque).toBeFalse();
    });
});
