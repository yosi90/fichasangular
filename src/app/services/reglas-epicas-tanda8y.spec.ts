import { SelectorRacialesOpcionalesModalComponent } from '../components/nuevo-personaje/selector-raciales-opcionales-modal/selector-raciales-opcionales-modal.component';
import { RacialDetalle } from '../interfaces/racial';
import { extrasDeLaAptitudConSusReglas } from './utils/aptitudes-clase';
import { normalizarFusion } from './utils/incarnum-mapper';
import { nivelDeLaEleccionDeLaAptitud } from './utils/niveles-creacion';
import {
    agruparRacialesPorOpcional,
    ajusteDeLosRaciales,
    clavesDeLaSeleccion,
    energiaDelRacial,
    energiaElegidaDeLosRaciales,
    resolverRacialesFinales,
    seleccionOpcionalesCompleta,
} from './utils/racial-opcionales';
import { normalizarCamposCreacionRaza, normalizeRazaApi } from './utils/raza-mapper';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { baseApi } from 'src/testing/clases-de-monstruo-api';
import {
    ClaseConResistencias,
    claveDeEnergiaElegida,
    EnergiaElegida,
    energiasElegidasDeLasAptitudes,
    normalizarResistenciasEnergiaDeAptitud,
    normalizarResistenciasEnergiaTotales,
    resistenciasDeLasAptitudesDeClase,
    resistenciasDeLaEsenciaInvertida,
    totalesDeResistencias,
    valorDeResistenciaTotal,
} from './utils/resistencias-energia';

// Tanda 8y de las reglas épicas: el erudito elemental (inmunidad y especialidad elemental), el modelo «extra → energía»,
// la cifra de la energía elegida por el nivel de la elección (E6), los rasgos a elegir del fey'ri con su ajuste de nivel,
// la energía del rayo de la dromita, las resistencias de los moldeados y los niveles de sustitución.

const FUEGO = { Id: 11, Nombre: 'Fuego' };
const ELECTRICIDAD = { Id: 9, Nombre: 'Electricidad' };

function racial(id: number, nombre: string, extra: Partial<RacialDetalle> = {}): RacialDetalle {
    return { Id: id, Nombre: nombre, Descripcion: '', Oficial: true, ...extra } as RacialDetalle;
}

/** Los rasgos del fey'ri: dos fijos y diez a elegir (grupo 1), tres con asterisco. */
function racialesFeyri(): RacialDetalle[] {
    const fijos = [racial(1, 'Visión en la oscuridad'), racial(2, 'Sangre de demonio')];
    const aptitudes = Array.from({ length: 10 }, (_, i) =>
        racial(100 + i, `Aptitud ${i + 1}`, { Opcional: 1, ...(i < 3 ? { Ajuste_nivel: 1 } : {}) }));
    return [...fijos, ...aptitudes];
}
const GRUPOS_FEYRI = [{ Grupo: 1, Elecciones: 4, Maximo_con_ajuste: 1 }];

describe('Reglas épicas, tanda 8y: los rasgos a elegir del fey\'ri', () => {
    it('elige cuatro de sus diez aptitudes, como mucho una con asterisco, que sube el ajuste de nivel', () => {
        const raciales = racialesFeyri();
        const conUna = { 1: ['id:100', 'id:105', 'id:106', 'id:107'] };
        const finales = resolverRacialesFinales(raciales, conUna, GRUPOS_FEYRI);
        expect(finales?.map((r) => r.Id)).toEqual([1, 2, 100, 105, 106, 107]);
        expect(ajusteDeLosRaciales(finales)).toBe(1);
        expect(ajusteDeLosRaciales(resolverRacialesFinales(raciales, { 1: ['id:103', 'id:104', 'id:105', 'id:106'] }, GRUPOS_FEYRI))).toBe(0);
        // Dos con asterisco, tres aptitudes o cinco: no vale.
        expect(resolverRacialesFinales(raciales, { 1: ['id:100', 'id:101', 'id:106', 'id:107'] }, GRUPOS_FEYRI)).toBeNull();
        expect(seleccionOpcionalesCompleta(raciales, { 1: ['id:105', 'id:106', 'id:107'] }, GRUPOS_FEYRI)).toBeFalse();
        expect(seleccionOpcionalesCompleta(raciales, { 1: ['id:103', 'id:104', 'id:105', 'id:106', 'id:107'] }, GRUPOS_FEYRI)).toBeFalse();
    });

    it('sin grupos de la raza, uno por grupo, como siempre (una clave o una lista de una)', () => {
        const raciales = [racial(1, 'Fijo'), racial(10, 'Quitina de fuego', { Opcional: 1 }), racial(11, 'Quitina de frío', { Opcional: 1 })];
        expect(agruparRacialesPorOpcional(raciales).grupos.map((g) => [g.grupo, g.elecciones, g.maximoConAjuste])).toEqual([[1, 1, null]]);
        expect(resolverRacialesFinales(raciales, { 1: 'id:10' })?.map((r) => r.Id)).toEqual([1, 10]);
        expect(resolverRacialesFinales(raciales, { 1: ['id:11'] })?.map((r) => r.Id)).toEqual([1, 11]);
        expect(resolverRacialesFinales(raciales, { 1: ['id:10', 'id:11'] })).toBeNull();
        expect(clavesDeLaSeleccion([' id:1 ', 'id:1', ''])).toEqual(['id:1']);
    });

    it('el selector marca y desmarca hasta cuatro, sin una segunda con asterisco', () => {
        const modal = new SelectorRacialesOpcionalesModalComponent();
        modal.grupos = [{
            grupo: 1, elecciones: 4, maximoConAjuste: 1,
            opciones: racialesFeyri().filter((r) => r.Opcional === 1)
                .map((r) => ({ clave: `id:${r.Id}`, racial: r, estado: 'eligible' as any, razones: [], advertencias: [] })),
        }];
        modal.onSeleccionar(1, 'id:100', true);
        modal.onSeleccionar(1, 'id:101', true);
        expect(modal.esSeleccionada(1, 'id:101')).withContext('una segunda con asterisco').toBeFalse();
        ['id:105', 'id:106', 'id:107', 'id:108'].forEach((clave) => modal.onSeleccionar(1, clave, true));
        expect(clavesDeLaSeleccion(modal.seleccion[1])).toEqual(['id:100', 'id:105', 'id:106', 'id:107']);
        expect(modal.seleccionCompleta).toBeTrue();
        expect(modal.textoDeLasElecciones(modal.grupos[0])).toBe('Elige 4; como mucho 1 que sube el ajuste de nivel (4 de 4).');
        modal.onSeleccionar(1, 'id:100', true);
        expect(modal.seleccionCompleta).toBeFalse();
    });

    it('en la creación, la aptitud con asterisco sube su ajuste de nivel de +2 a +3', () => {
        const feyri = normalizeRazaApi({
            ...baseApi('humano'), i: 648, n: 'Fey\'ri', aju: 2, Grupos_raciales: GRUPOS_FEYRI,
            rac: racialesFeyri().map((r) => ({ ...r, Descripcion: 'd' })),
        });
        const svc = new NuevoPersonajeService();
        expect(svc.seleccionarRaza(feyri, null, { 1: ['id:101', 'id:103', 'id:104', 'id:105'] })).toBeTrue();
        expect(svc.PersonajeCreacion.Raza.Ajuste_nivel).toBe(3);
        expect(((svc.PersonajeCreacion.Raza as any).Raciales as RacialDetalle[]).map((r) => r.Id)).toEqual([1, 2, 101, 103, 104, 105]);
        expect(svc.seleccionarRaza(feyri, null, { 1: ['id:103', 'id:104', 'id:105', 'id:106'] })).toBeTrue();
        expect(svc.PersonajeCreacion.Raza.Ajuste_nivel).toBe(2);
        expect(svc.seleccionarRaza(feyri, null, { 1: ['id:100', 'id:101', 'id:105', 'id:106'] })).toBeFalse();
    });

    it('los grupos de la raza llegan del catálogo; sin dato, ninguno', () => {
        expect(normalizarCamposCreacionRaza({ Grupos_raciales: [{ Grupo: 1, Elecciones: 4, Maximo_con_ajuste: 1 }, { Grupo: 0 }] }).Grupos_raciales)
            .toEqual(GRUPOS_FEYRI);
        expect(normalizarCamposCreacionRaza({}).Grupos_raciales).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8y: la energía del rayo de la dromita', () => {
    const rayo = racial(20, 'Rayo psiónico', { Energia_elegida: true });

    it('es la única de las resistencias de sus rasgos a elegir (su quitina); con ninguna o varias, ninguna', () => {
        const quitina = racial(21, 'Quitina de fuego', { Opcional: 1, Resistencias_energia: [{ Id_tipo: 11, Tipo: 'Fuego', Valor: 5, Se_suma: true }] } as any);
        expect(energiaElegidaDeLosRaciales([rayo, quitina])).toEqual(FUEGO);
        expect(energiaDelRacial(rayo, [rayo, quitina])).toBe('Fuego');
        const otra = racial(22, 'Otra', { Opcional: 1, Resistencias_energia: [{ Id_tipo: 9, Tipo: 'Electricidad', Valor: 5 }] } as any);
        expect(energiaElegidaDeLosRaciales([rayo, quitina, otra])).toBeNull();
        expect(energiaElegidaDeLosRaciales([rayo])).toBeNull();
    });

    it('otro rasgo con resistencia que no es de los suyos a elegir (el de una plantilla) no le quita la energía (E5 de la revisión del máster de la 8y)', () => {
        const quitina = racial(21, 'Quitina de fuego', { Opcional: 1, Resistencias_energia: [{ Id_tipo: 11, Tipo: 'Fuego', Valor: 5, Se_suma: true }] } as any);
        const dePlantilla = racial(23, 'Resistencia de la plantilla', { Resistencias_energia: [{ Id_tipo: 9, Tipo: 'Electricidad', Valor: 5 }] } as any);
        expect(energiaElegidaDeLosRaciales([rayo, quitina, dePlantilla])).toEqual(FUEGO);
        expect(energiaElegidaDeLosRaciales([rayo, dePlantilla])).toBeNull();
    });

    it('la de la ficha (`Energia`) manda', () => {
        expect(energiaDelRacial({ ...rayo, Energia: ELECTRICIDAD }, [])).toBe('Electricidad');
        expect(energiaDelRacial(racial(1, 'Sin energía'), [])).toBe('');
    });
});

describe('Reglas épicas, tanda 8y: las resistencias de las aptitudes de clase', () => {
    /** La aptitud 81 con «Elegir» a 1.º y a 5.º: 5 a 1.º y 10 a 5.º (la de 5.º, solo a la elegida a 5.º); inmunidad a 10.º. */
    function erudito(): ClaseConResistencias {
        const especialidad = (_nivel: number) => ({ Especial: { Id: 80, Nombre: 'Especialidad elemental' }, Extra_comodin: 'elegir' });
        const resistencia = (valor: number, inmune = false) => ({
            Especial: inmune ? { Id: 82, Nombre: 'Inmunidad a la energía' } : { Id: 81, Nombre: 'Resistencia a la energía' },
            Resistencias_energia: normalizarResistenciasEnergiaDeAptitud([{ Id_tipo: null, Valor: valor, Id_especial_energia: 80, Inmune: inmune }]),
        });
        return {
            Id: 232,
            Desglose_niveles: [
                { Nivel: 1, Especiales: [especialidad(1), resistencia(5)] },
                { Nivel: 5, Especiales: [especialidad(5), resistencia(10)] },
                { Nivel: 10, Especiales: [resistencia(0, true)] },
            ],
        };
    }

    function elegidas(...energias: EnergiaElegida[]): Map<string, EnergiaElegida[]> {
        return new Map([[claveDeEnergiaElegida(80, 232), energias]]);
    }

    it('la inmunidad llega sin cifra y con la aptitud que da la energía', () => {
        expect(normalizarResistenciasEnergiaDeAptitud([{ Id_tipo: null, Valor: 0, Inmune: true, Id_especial_energia: 80 }]))
            .toEqual([{ Id_tipo: null, Tipo: '', Valor: 0, Se_suma: false, Solo_a_la_natural: false, Inmune: true, Id_especial_energia: 80 }]);
    });

    it('E6: cada energía elegida, con la cifra del nivel en que se eligió', () => {
        const res = resistenciasDeLasAptitudesDeClase([{ nombre: 'Erudito elemental', nivel: 6, clase: erudito() }],
            elegidas({ idTipo: 11, energia: 'Fuego', nivel: 1 }, { idTipo: 9, energia: 'Electricidad', nivel: 5 }));
        expect(res.map((r) => [r.energia, r.valor, r.como])).toEqual([['Fuego', 5, 'aptitud'], ['Electricidad', 10, 'aptitud']]);
        // Sin el nivel de la elección (las fichas de antes), la más alta.
        const sinNivel = resistenciasDeLasAptitudesDeClase([{ nombre: 'Erudito elemental', nivel: 6, clase: erudito() }],
            elegidas({ idTipo: 11, energia: 'Fuego' }));
        expect(sinNivel.map((r) => r.valor)).toEqual([10]);
    });

    it('a 10.º, inmune a las energías elegidas: la ficha dice «inmune»', () => {
        const res = resistenciasDeLasAptitudesDeClase([{ nombre: 'Erudito elemental', nivel: 10, clase: erudito() }],
            elegidas({ idTipo: 11, energia: 'Fuego', nivel: 1 }));
        expect(res.map((r) => [r.origen, r.como])).toEqual([
            ['Resistencia a la energía (Erudito elemental)', 'aptitud'], ['Inmunidad a la energía (Erudito elemental)', 'inmune'],
        ]);
        const [total] = totalesDeResistencias(null, [], 0, [], res);
        expect(valorDeResistenciaTotal(total)).toBe('Fuego inmune');
        expect(total.total).toBe(5);
        expect(total.origenes[1]).toEqual({ origen: 'Inmunidad a la energía (Erudito elemental)', valor: 0, cuenta: true, inmune: true });
    });

    it('un nivel de sustitución que tomó cuenta como una fila de su tabla (el discípulo del Fénix, fuego 5)', () => {
        const fenix = [{
            Nivel: 3, Especiales: [{
                Especial: { Id: 90, Nombre: 'Resistencia al fuego' },
                Resistencias_energia: normalizarResistenciasEnergiaDeAptitud([{ Id_tipo: 11, Tipo: 'Fuego', Valor: 5 }]),
            }],
        }];
        const res = resistenciasDeLasAptitudesDeClase([{ nombre: 'Paladín', nivel: 3, clase: { Id: 5, Desglose_niveles: [] }, sustituciones: fenix }], new Map());
        expect(res.map((r) => [r.origen, r.valor])).toEqual([['Resistencia al fuego (Paladín)', 5]]);
        expect(resistenciasDeLasAptitudesDeClase([{ nombre: 'Paladín', nivel: 2, clase: { Id: 5 }, sustituciones: fenix }], new Map())).toEqual([]);
    });

    it('la energía de un extra es la suya (`Energia`), aunque no se llame como ella', () => {
        const mapa = energiasElegidasDeLasAptitudes([
            { Id: 80, Id_extra: 501, Extra: 'Aire', Id_clase: 232, Energia: ELECTRICIDAD },
            { Id: 82, Id_extra: 502, Extra: 'Cavernoso', Id_clase: 386, Energia: null },
            { Id: 83, Extra: 'Fuego' },
        ], [FUEGO, ELECTRICIDAD], (idEspecial) => idEspecial === 80 ? 4 : null);
        expect(mapa.get(claveDeEnergiaElegida(80, 232))).toEqual([{ idTipo: 9, energia: 'Electricidad', nivel: 4 }]);
        expect(mapa.has(claveDeEnergiaElegida(82, 386))).toBeFalse();
        expect(mapa.get(claveDeEnergiaElegida(83))).toEqual([{ idTipo: 11, energia: 'Fuego' }]);
    });

    it('el nivel de la elección es el primero de esa clase que la apunta', () => {
        const niveles = [
            { idClase: 7, nivelClase: 1, elecciones: [{ tipo: 'especial' as const, idElemento: 80, idExtra: 501 }] },
            { idClase: 232, nivelClase: 4, elecciones: [{ tipo: 'especial' as const, idElemento: 80, idExtra: 501 }] },
            { idClase: 232, nivelClase: 2, elecciones: [{ tipo: 'dote' as const, idElemento: 80, idExtra: 501 }] },
        ];
        expect(nivelDeLaEleccionDeLaAptitud(niveles, 80, 501, 232)).toBe(4);
        expect(nivelDeLaEleccionDeLaAptitud(niveles, 80, 501)).toBe(1);
        expect(nivelDeLaEleccionDeLaAptitud(niveles, 80, 999, 232)).toBeNull();
    });

    it('la ficha trae la inmunidad en el total', () => {
        const [total] = normalizarResistenciasEnergiaTotales([{ idTipo: 10, energia: 'Frío', total: 10, inmune: true, origenes: [
            { origen: 'Inmunidad a la energía (Erudito elemental)', valor: 0, cuenta: true, inmune: true },
        ] }]);
        expect(valorDeResistenciaTotal(total)).toBe('Frío inmune');
        expect(total.origenes[0].inmune).toBeTrue();
    });
});

describe('Reglas épicas, tanda 8y: los extras de una aptitud con sus reglas', () => {
    const especialidad = {
        Extras: [
            { Id_extra: 501, Extra: 'Aire', Orden: 1, Energia: ELECTRICIDAD },
            { Id_extra: 502, Extra: 'Fuego', Orden: 2, Energia: FUEGO },
            { Id_extra: 110, Extra: 'Elegir', Orden: 0, Extra_comodin: 'elegir' as any },
        ],
        Energia_de_la_dote: { Id: 468, Nombre: 'Sustitución de energía' },
        Extras_compartidos_con: null,
    };

    it('la especialidad elemental, solo las energías elegidas con Sustitución de energía', () => {
        const extras = extrasDeLaAptitudConSusReglas(especialidad, { idsYaTomados: () => [], energiasDeLaDote: () => [11] }, []);
        expect(extras).toEqual([{ id: 502, nombre: 'Fuego', energia: FUEGO }]);
    });

    it('la familiaridad con el terreno planario no repite un terreno de la otra', () => {
        const planario = {
            Extras: [{ Id_extra: 601, Extra: 'Llameante', Orden: 1, Energia: FUEGO }, { Id_extra: 602, Extra: 'Gélido', Orden: 2, Energia: { Id: 10, Nombre: 'Frío' } }],
            Energia_de_la_dote: null,
            Extras_compartidos_con: { Id: 2380, Nombre: 'Familiaridad con el terreno' },
        };
        const extras = extrasDeLaAptitudConSusReglas(planario, { idsYaTomados: (id) => id === 2380 ? [601] : [] }, []);
        expect(extras.map((e) => e.nombre)).toEqual(['Gélido']);
    });
});

describe('Reglas épicas, tanda 8y: las resistencias de los moldeados', () => {
    it('la base más la esencia invertida; las de una actitud, solo con ese alineamiento', () => {
        const fusion = normalizarFusion({
            Id: 293, Nombre: 'Casulla planar', Resistencias_energia: [
                { Id_tipo: 10, Tipo: 'Frío', Valor_base: 5, Por_esencia: 5 },
                { Id_tipo: 11, Tipo: 'Fuego', Valor_base: 5, Por_esencia: 5, Id_actitud: 2, Actitud: 'Maligno' },
                { Id_tipo: 0, Tipo: '', Valor_base: 5, Por_esencia: 0 },
            ],
        });
        expect(fusion.Resistencias_energia?.length).toBe(2);
        const res = resistenciasDeLaEsenciaInvertida(fusion.Nombre, fusion.Resistencias_energia, 2, [1]);
        expect(res.map((r) => [r.origen, r.energia, r.valor, r.como])).toEqual([['Casulla planar (esencia 2)', 'Frío', 15, 'aptitud']]);
        expect(resistenciasDeLaEsenciaInvertida(fusion.Nombre, fusion.Resistencias_energia, 0, [2]).map((r) => r.valor)).toEqual([5, 5]);
    });

    it('las garras de kruthik, solo vinculadas a los hombros (E2 de la revisión del máster de la 8y)', () => {
        const garras = normalizarFusion({
            Id: 308, Nombre: 'Garras de kruthik', Resistencias_energia: [
                { Id_tipo: 8, Tipo: 'Ácido', Valor_base: 10, Por_esencia: 5, Id_chakra: 39, Chakra: 'Hombros' }],
        });
        expect(garras.Resistencias_energia?.[0].Id_chakra).toBe(39);
        expect(resistenciasDeLaEsenciaInvertida(garras.Nombre, garras.Resistencias_energia, 1)).toEqual([]);
        expect(resistenciasDeLaEsenciaInvertida(garras.Nombre, garras.Resistencias_energia, 1, [], [35, null])).toEqual([]);
        expect(resistenciasDeLaEsenciaInvertida(garras.Nombre, garras.Resistencias_energia, 1, [], [null, 39]).map((r) => [r.origen, r.valor]))
            .toEqual([['Garras de kruthik (esencia 1)', 15]]);
    });

    it('la esencia invertida en la defensa de incarnum del duskling, 1 por punto (E3 de la revisión del máster de la 8y)', () => {
        const filas = [{ Id_tipo: 8, Tipo: 'Ácido', Por_esencia: 1 }, { Id_tipo: 12, Tipo: 'Sónico', Por_esencia: 1 }];
        expect(resistenciasDeLaEsenciaInvertida('Defensa de incarnum (duskling)', filas, 0)).toEqual([]);
        expect(resistenciasDeLaEsenciaInvertida('Defensa de incarnum (duskling)', filas, 3).map((r) => [r.origen, r.energia, r.valor, r.como]))
            .toEqual([['Defensa de incarnum (duskling) (esencia 3)', 'Ácido', 3, 'aptitud'], ['Defensa de incarnum (duskling) (esencia 3)', 'Sónico', 3, 'aptitud']]);
    });
});

describe('Reglas épicas, tanda 8y: la reducción del daño 10/mágica del fey\'ri (E4 de la revisión del máster)', () => {
    it('la de su aptitud demoníaca va a sus reducciones del daño, con el rasgo como origen', () => {
        const raciales = racialesFeyri().map((r) => r.Id === 100
            ? { ...r, Nombre: 'Reducción del daño 10/mágica (fey\'ri)', Reduccion_dano: '10/mágica', Resistencia_conjuros: '11 + nivel' } : r);
        const feyri = normalizeRazaApi({
            ...baseApi('humano'), i: 648, n: 'Fey\'ri', aju: 2, Grupos_raciales: GRUPOS_FEYRI,
            rac: raciales.map((r) => ({ ...r, Descripcion: 'd' })),
        });
        const svc = new NuevoPersonajeService();
        expect(svc.seleccionarRaza(feyri, null, { 1: ['id:100', 'id:105', 'id:106', 'id:107'] })).toBeTrue();
        svc.recalcularEfectosVentajas();
        expect(svc.PersonajeCreacion.Rds).toContain({ Modificador: '10/mágica', Origen: 'Reducción del daño 10/mágica (fey\'ri)' });
        // La resistencia a conjuros de un rasgo va igual (la pixi de su clase de monstruo).
        expect(svc.PersonajeCreacion.Rcs).toContain({ Modificador: '11 + nivel', Origen: 'Reducción del daño 10/mágica (fey\'ri)' });
        expect(svc.seleccionarRaza(feyri, null, { 1: ['id:103', 'id:104', 'id:105', 'id:106'] })).toBeTrue();
        svc.recalcularEfectosVentajas();
        expect(svc.PersonajeCreacion.Rds.some((r) => r.Modificador === '10/mágica')).toBeFalse();
    });
});
