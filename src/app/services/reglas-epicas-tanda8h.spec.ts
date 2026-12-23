import { Dote } from 'src/app/interfaces/dote';
import { normalizeEspecial } from './especial.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { extrasElegiblesEspecial } from './utils/aptitudes-clase';
import { cumpleElConjuroElegido, CriaturaParaExtras, datosDeLosConjuros, extrasDeCriaturaDeLaDote, familiaDeExtraDeCriatura, motivoSinExtrasDeCriatura, nivelesDeLosConjuros } from './utils/dote-extras-de-criatura';
import { opcionesDeExtraDeDote } from './utils/dote-extras-soportados';
import { energiasDeLosTiposDeDano, normalizeEquipoCatalogos } from './utils/equipo-mapper';
import { normalizeConjuroElegido, normalizeDoteApi } from './utils/dote-mapper';
import { banderasDeExtra, etiquetaDelExtra } from './utils/familias-de-extra';
import { esDelTipo } from './utils/reciclaje-rasgos';
import {
    normalizarResistenciasEnergia,
    normalizarResistenciasEnergiaTotales,
    origenesDeResistenciaTotal,
    resistenciasDeLaPlantillaASusDgs,
    tieneResistenciasComoDato,
    totalesDeResistencias,
    valorDeResistenciaTotal,
} from './utils/resistencias-energia';

// Tanda 8h de las reglas épicas: lo que quedaba de la revisión del máster de la 8g (E2, E3, E5, E9 y E10) y la tabla de las
// familias de extra de la web.

function dote(parcial: Partial<Dote> & { Id: number; Nombre: string; }): Dote {
    return {
        Descripcion: '', Beneficio: '', Normal: '', Especial: '',
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
        Tipos: [], Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0, Oficial: true,
        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
        Modificadores: {},
        Prerrequisitos: {},
        ...parcial,
    } as Dote;
}

const LUZ = 401;
const DESEO = 402;
const CURAR = 403;
const RAYO = 404;
const IDENTIFICAR = 405;
const CON_PX = 406;

describe('Reglas épicas, tanda 8h: el conjuro elegido (E3)', () => {
    const CONJURO_DE_FAMILIAR = dote({
        Id: 3439, Nombre: 'Conjuro de familiar', Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 },
        Conjuro_elegido: { Tipo: 'arcano', Nivel_maximo: 8, Coste_material_maximo: 1, Sin_coste_px: true, Conocido: true, Conjuros: [] },
    });
    const EMANACION = dote({
        Id: 3455, Nombre: 'Emanación permanente', Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 },
        Conjuro_elegido: { Tipo: null, Nivel_maximo: null, Coste_material_maximo: null, Sin_coste_px: false, Conocido: false, Conjuros: [{ Id: LUZ, Nombre: 'Luz' }] },
    });
    const CLANDESTINO = dote({
        Id: 3438, Nombre: 'Conjuro clandestino',
        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1, Extra_sortilega: 1 },
    });

    // Un mago 17 (arcano) y clérigo 1 con el dominio del Sol: Deseo es de mago 9; Curar heridas leves, de clérigo 1.
    const clases = [{ Id: 10, arcana: true, divina: false }, { Id: 20, arcana: false, divina: true }];
    const conjuros = [
        { Id: LUZ, Nivel_clase: [{ Id_clase: 10, Nivel: 0 }, { Id_clase: 20, Nivel: 0 }], Nivel_dominio: [] },
        { Id: DESEO, Nivel_clase: [{ Id_clase: 10, Nivel: 9 }], Nivel_dominio: [] },
        { Id: CURAR, Nivel_clase: [{ Id_clase: 20, Nivel: 1 }, { Id_clase: 99, Nivel: 1 }], Nivel_dominio: [] },
        { Id: RAYO, Nivel_clase: [], Nivel_dominio: [{ Id_dominio: 7, Nivel: 3 }, { Id_dominio: 8, Nivel: 2 }] },
    ];
    const niveles = nivelesDeLosConjuros(conjuros, clases, [{ Id: 7, Nombre: 'Sol' }]);

    function criatura(): CriaturaParaExtras {
        return {
            armasNaturales: [], ataquesEspeciales: [],
            sortilegas: [{ Conjuro: { Id: 500, Nombre: 'Oscuridad' }, Nivel_lanzador: 5 }],
            conjuros: [{ Id: LUZ, Nombre: 'Luz' }, { Id: DESEO, Nombre: 'Deseo' }, { Id: CURAR, Nombre: 'Curar heridas leves' }, { Id: RAYO, Nombre: 'Rayo abrasador' }],
            nivelesDeConjuros: niveles,
        };
    }

    it('los niveles de cada conjuro, en las listas de sus clases y de sus dominios (una lista ajena no cuenta)', () => {
        expect(niveles.get(DESEO)).toEqual([{ tipo: 'arcano', nivel: 9 }]);
        expect(niveles.get(CURAR)).toEqual([{ tipo: 'divino', nivel: 1 }]);
        expect(niveles.get(RAYO)).toEqual([{ tipo: 'divino', nivel: 3 }]);
    });

    it('Conjuro de familiar: arcano, de nivel 8 o menos', () => {
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, DESEO, niveles.get(DESEO)!)).toBeFalse();
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, LUZ, niveles.get(LUZ)!)).toBeTrue();
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, CURAR, niveles.get(CURAR)!)).toBeFalse();
        // Sin saber sus niveles, no cumple un tipo ni un nivel.
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, LUZ, null)).toBeFalse();
        expect(extrasDeCriaturaDeLaDote(CONJURO_DE_FAMILIAR, criatura()).map((c) => c.Id)).toEqual([LUZ]);
        expect(motivoSinExtrasDeCriatura(CONJURO_DE_FAMILIAR)).toBe('No conoce ningún conjuro arcano de nivel 8 o menos.');
    });

    it('Emanación permanente: solo los de su lista', () => {
        expect(extrasDeCriaturaDeLaDote(EMANACION, criatura()).map((c) => c.Id)).toEqual([LUZ]);
        expect(motivoSinExtrasDeCriatura(EMANACION)).toBe('No conoce ninguno de los conjuros de su lista.');
    });

    it('Marca del dragón aberrante (Sin_lanzarlo): cualquiera de su lista, aunque no lance conjuros', () => {
        const marca = dote({
            Id: 4166, Nombre: 'Marca del dragón aberrante', Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 },
            Conjuro_elegido: normalizeConjuroElegido({ Sin_lanzarlo: true, Conjuros: [{ Id: LUZ, Nombre: 'Luz' }, { Id: CURAR, Nombre: 'Curar heridas leves' }] }),
        });
        const guerrero: CriaturaParaExtras = { armasNaturales: [], ataquesEspeciales: [], sortilegas: [], conjuros: [] };
        expect(extrasDeCriaturaDeLaDote(marca, guerrero).map((c) => c.Id)).toEqual([CURAR, LUZ]);
        expect(extrasDeCriaturaDeLaDote(EMANACION, guerrero)).toEqual([]);
    });

    it('Conjuro clandestino: un conjuro o una de sus aptitudes sortílegas', () => {
        expect(familiaDeExtraDeCriatura(CLANDESTINO)).toBe('conjuro');
        expect(extrasDeCriaturaDeLaDote(CLANDESTINO, criatura()).map((c) => c.Nombre))
            .toEqual(['Curar heridas leves', 'Deseo', 'Luz', 'Oscuridad', 'Rayo abrasador']);
        // Una sortílega no cumple un tipo ni un nivel: con restricciones, solo los conjuros.
        const conTipo = { ...CLANDESTINO, Conjuro_elegido: { Tipo: 'arcano' as const, Nivel_maximo: null, Coste_material_maximo: null, Sin_coste_px: false, Conocido: false, Conjuros: [] } };
        expect(extrasDeCriaturaDeLaDote(conTipo, criatura()).map((c) => c.Id)).toEqual([DESEO, LUZ]);
    });

    it('el mapper lee las restricciones; sin ellas, ninguna', () => {
        expect(normalizeConjuroElegido({ Tipo: 'Arcano', Nivel_maximo: 8, Coste_material_maximo: 1, Sin_coste_px: true, Conocido: true, Conjuros: [{ Id: LUZ, Nombre: 'Luz' }] }))
            .toEqual({ Tipo: 'arcano', Nivel_maximo: 8, Coste_material_maximo: 1, Sin_coste_px: true, Conocido: true, Conjuros: [{ Id: LUZ, Nombre: 'Luz' }] });
        expect(normalizeDoteApi({ Id: 1, Nombre: 'Sin', Extras_soportados: {}, Extras_disponibles: {} }).Conjuro_elegido)
            .toEqual({ Tipo: null, Nivel_maximo: null, Coste_material_maximo: null, Sin_coste_px: false, Conocido: false, Conjuros: [] });
    });

    it('Conjuro de familiar, sin un componente de más de 1 po ni coste de PX (E3 de las correcciones)', () => {
        const datos = datosDeLosConjuros([
            { Id: LUZ, Psionico: false, Coste_material: null, Coste_px: null },
            { Id: IDENTIFICAR, Psionico: false, Coste_material: 100, Coste_px: null },
            { Id: CON_PX, Psionico: false, Coste_material: null, Coste_px: 300 },
        ]);
        const arcano = [{ tipo: 'arcano' as const, nivel: 1 }];
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, LUZ, arcano, datos.get(LUZ)!)).toBeTrue();
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, IDENTIFICAR, arcano, datos.get(IDENTIFICAR)!)).toBeFalse();
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, CON_PX, arcano, datos.get(CON_PX)!)).toBeFalse();
        // Sin saber su coste, lo deja pasar: lo comprueba la API.
        expect(cumpleElConjuroElegido(CONJURO_DE_FAMILIAR, IDENTIFICAR, arcano)).toBeTrue();
    });

    it('una dote de conjuro no vale para un poder psiónico (C2 de las correcciones)', () => {
        const poder = datosDeLosConjuros([{ Id: 900, Psionico: true }]).get(900)!;
        expect(cumpleElConjuroElegido(CLANDESTINO, 900, null, poder)).toBeFalse();
        const conPoder: CriaturaParaExtras = { ...criatura(), conjuros: [...criatura().conjuros!, { Id: 900, Nombre: 'Leer pensamientos' }],
            datosDeConjuros: datosDeLosConjuros([{ Id: 900, Psionico: true }]) };
        expect(extrasDeCriaturaDeLaDote(CLANDESTINO, conPoder).map((c) => c.Id)).not.toContain(900);
    });
});

describe('Reglas épicas, tanda 8h: la resistencia a la energía como dato (E2)', () => {
    const FRIO = { Id_tipo: 7, Tipo: 'Frío' };
    const celestial = normalizarResistenciasEnergia([
        { ...FRIO, Valor: 5, Dgs_minimos: 1 }, { ...FRIO, Valor: 10, Dgs_minimos: 8 },
    ]);

    it('normaliza los datos y sabe si una raza o una plantilla los tiene', () => {
        expect(celestial).toEqual([{ ...FRIO, Valor: 5, Dgs_minimos: 1 }, { ...FRIO, Valor: 10, Dgs_minimos: 8 }]);
        expect(tieneResistenciasComoDato({ Resistencias_energia: celestial })).toBeTrue();
        expect(tieneResistenciasComoDato({ Resistencias_energia: [] })).toBeFalse();
    });

    it('la plantilla da la fila de sus DG', () => {
        expect(resistenciasDeLaPlantillaASusDgs(celestial, 3).map((f) => f.Valor)).toEqual([5]);
        expect(resistenciasDeLaPlantillaASusDgs(celestial, 9).map((f) => f.Valor)).toEqual([10]);
    });

    it('de la raza y las plantillas, la más alta; las dotes se suman', () => {
        const totales = totalesDeResistencias({ nombre: 'Aasimar', filas: [{ ...FRIO, Valor: 5 }] }, [{ nombre: 'Celestial', filas: celestial }], 9,
            [{ nombre: 'Resistencia a la energía', idExtra: 7, extra: 'Frío', valor: 10 }]);
        expect(totales.map(valorDeResistenciaTotal)).toEqual(['Frío 20']);
        expect(origenesDeResistenciaTotal(totales[0])).toBe('Aasimar 5 (no se suma) · Celestial 10 · Resistencia a la energía 10');
    });

    it('la ficha trae los totales de la API', () => {
        expect(normalizarResistenciasEnergiaTotales([{ idTipo: 7, energia: 'Frío', total: 20, origenes: [{ origen: 'Celestial', valor: 10, cuenta: true }] }]))
            .toEqual([{ idTipo: 7, energia: 'Frío', total: 20, origenes: [{ origen: 'Celestial', valor: 10, cuenta: true }] }]);
    });
});

describe('Reglas épicas, tanda 8h: el reciclaje reconoce por su extra la dote de una lista cerrada (E5)', () => {
    it('la Soltura con el arco largo del mago elfo, no la de otra arma', () => {
        const lista = [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 5, Extra: 'Arco largo' }];
        const motor = new NuevoPersonajeService();
        expect(esDelTipo(motor, 11, null, lista, 5)).toBeTrue();
        expect(esDelTipo(motor, 11, null, lista, 6)).toBeFalse();
    });
});

describe('Reglas épicas, tanda 8h: la cadena de las dotes sin sus prerrequisitos (E9)', () => {
    const PODER_DIVINO = 60;
    const pide = (id: number, nombre: string) => ({ dote: [{ Id_dote_prerrequisito: id, Dote_prerrequisito: nombre, Opcional: 0, Frase: nombre }] });
    const A = dote({ Id: 30, Nombre: 'Dote divina', Prerrequisitos: { clase_especial: [{ Id_especial: PODER_DIVINO, Id_extra: 0, Opcional: 0 }] } as any });
    const B = dote({ Id: 31, Nombre: 'Dote divina mejorada', Prerrequisitos: pide(30, 'Dote divina') as any });
    const C = dote({ Id: 32, Nombre: 'Dote divina superior', Prerrequisitos: pide(31, 'Dote divina mejorada') as any });

    function conLasDotes(perdidaPor: string[] | null): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([A, B, C]);
        const pj = service.PersonajeCreacion;
        pj.Claseas = [{ Id: PODER_DIVINO, Nombre: 'Poder divino', Extra: '', ...(perdidaPor ? { Perdida_por: perdidaPor } : {}) }] as any;
        pj.DotesContextuales = [A, B, C].map((d, i) => ({
            Dote: { Id: d.Id, Nombre: d.Nombre }, Contexto: { Entidad: 'personaje', Id_extra: 0, Extra: '', Origen: `Nivel ${3 + i * 3}` },
        })) as any;
        return service;
    }

    it('con la aptitud, todas cumplen', () => {
        expect(conLasDotes(null).dotesSinSusPrerrequisitos()).toEqual([]);
    });

    it('sin ella, la que la pide no cumple y las que piden esa caen con ella, hasta el final', () => {
        const service = conLasDotes(['Paladín']);
        const sin = service.dotesSinSusPrerrequisitos();
        expect(sin.map((d) => [d.idDote, d.encadenada === true])).toEqual([[30, false], [31, true], [32, true]]);
        // Las tres quedan marcadas por la aptitud perdida (la API las marca igual).
        expect(service.dotesSinPrerrequisitosPorAptitudesPerdidas().map((d) => d.idDote)).toEqual([30, 31, 32]);
        // Y deja el motor como estaba.
        expect(service.dotesSinSusPrerrequisitos().length).toBe(3);
    });

    it('las que caen con unas raíces dadas (la que conservaba sin sus prerrequisitos en «Corregir la ficha»)', () => {
        const service = conLasDotes(null);
        expect(service.dotesQueCaenConEllas([{ idDote: 31, idExtra: 0, origen: 'Nivel 6' }]).map((d) => d.idDote)).toEqual([32]);
        expect(service.dotesQueCaenConEllas([])).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8h: la dote marcada no cuenta para una dote nueva (C1 de la revisión)', () => {
    const FORMA_SALVAJE = 70;
    const DIMINUTA = dote({ Id: 40, Nombre: 'Forma salvaje Diminuta',
        Prerrequisitos: { clase_especial: [{ Id_especial: FORMA_SALVAJE, Id_extra: 0, Opcional: 0 }] } as any });
    const MINUSCULA = dote({ Id: 41, Nombre: 'Forma salvaje Minúscula',
        Prerrequisitos: { dote: [{ Id_dote_prerrequisito: 40, Dote_prerrequisito: 'Forma salvaje Diminuta', Opcional: 0, Frase: 'Forma salvaje Diminuta' }] } as any });

    // El ex druida con la Diminuta marcada sin sus prerrequisitos (`Sin_prerrequisitos`).
    function exDruida(perdida: boolean): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([DIMINUTA, MINUSCULA]);
        const pj = service.PersonajeCreacion;
        pj.Claseas = [{ Id: FORMA_SALVAJE, Nombre: 'Forma salvaje', Extra: '', ...(perdida ? { Perdida_por: ['Druida'] } : {}) }] as any;
        pj.DotesContextuales = [{ Dote: { Id: 40, Nombre: 'Forma salvaje Diminuta' },
            Contexto: { Entidad: 'personaje', Id_extra: 0, Extra: '', Origen: 'Nivel 6', Sin_prerrequisitos: true } }] as any;
        return service;
    }
    const evaluar = (service: NuevoPersonajeService) => (service as any).evaluarPrerrequisitosDote(MINUSCULA, 0, '');

    it('si la marcada sigue sin cumplir, la que la pide no se puede tomar', () => {
        expect(evaluar(exDruida(true)).estado).toBe('blocked_failed');
    });

    it('si la marcada vuelve a cumplir en este nivel, sí', () => {
        expect(evaluar(exDruida(false)).estado).not.toBe('blocked_failed');
    });
});

describe('Reglas épicas, tanda 8h: la tabla de las familias de extra de la web', () => {
    it('lee las banderas como números y da la etiqueta del campo del extra', () => {
        const banderas = banderasDeExtra({ Extra_conjuro: 1, Extra_sortilega: '1' });
        expect([banderas.Extra_conjuro, banderas.Extra_sortilega, banderas.Extra_arma, banderas.Extra_energia]).toEqual([1, 1, 0, 0]);
        expect(etiquetaDelExtra({ Extra_conjuro: 1, Extra_sortilega: 1 })).toBe('Conjuro');
        expect(etiquetaDelExtra({ Extra_energia: 1 })).toBe('Energía');
        expect(etiquetaDelExtra({ Extra_arma: 1 })).toBe('Extra');
    });
});

describe('el extra repetible de una aptitud (E10, especiales 18)', () => {
    it('sale de cada extra: Entrenamiento de especialista se repite y Gran arcano no', () => {
        const especialista = normalizeEspecial({ Id: 1, Nombre: 'Entrenamiento de especialista', Repite_mismo_extra: true, Extras: [
            { Id_extra: 3, Extra: 'Ocultación', Orden: 1, Repetible: true }, { Id_extra: 4, Extra: 'Espionaje', Orden: 2, Repetible: true }] });
        const granArcano = normalizeEspecial({ Id: 2, Nombre: 'Gran arcano', Repite_mismo_extra: true, Extras: [
            { Id_extra: 5, Extra: 'Fuego arcano', Orden: 1 }, { Id_extra: 6, Extra: 'Poder de conjuro', Orden: 2 }] });
        expect(especialista.Extras.map((e) => e.Repetible)).toEqual([true, true]);
        expect(extrasElegiblesEspecial(especialista, [3]).map((e) => e.id)).toEqual([3, 4]);
        expect(extrasElegiblesEspecial(granArcano, [5]).map((e) => e.id)).toEqual([6]);
    });

    it('hasta sus veces como mucho: Gran arcano, Aptitud sortílega sin límite y Alcance arcano dos veces (Q1 de las correcciones)', () => {
        const granArcano = normalizeEspecial({ Id: 2, Nombre: 'Gran arcano', Repite_mismo_extra: true, Extras: [
            { Id_extra: 5, Extra: 'Alcance arcano', Orden: 1, Repetible: true, Veces_maximas: 2 },
            { Id_extra: 6, Extra: 'Aptitud sortílega', Orden: 2, Repetible: true, Veces_maximas: null },
            { Id_extra: 7, Extra: 'Poder de conjuro', Orden: 3 }] });
        expect(granArcano.Extras.map((e) => e.Veces_maximas)).toEqual([2, null, null]);
        expect(extrasElegiblesEspecial(granArcano, [5, 6, 7]).map((e) => e.id)).toEqual([5, 6]);
        expect(extrasElegiblesEspecial(granArcano, [5, 5, 6, 6, 6]).map((e) => e.id)).toEqual([6, 7]);
    });
});

describe('las energías, desde los datos (Q5 de las correcciones)', () => {
    const catalogos = normalizeEquipoCatalogos({ Tipos_dano: [
        { Id: 1, Nombre: 'Contundente', Energia: false }, { Id: 8, Nombre: 'Ácido', Energia: true }, { Id: 11, Nombre: 'Fuego', Energia: true }] });

    it('el catálogo del equipo dice cuáles son energías', () => {
        expect(catalogos.Tipos_dano.map((t) => t.Energia)).toEqual([false, true, true]);
        expect(energiasDeLosTiposDeDano(catalogos.Tipos_dano)).toEqual([{ Id: 8, Nombre: 'Ácido' }, { Id: 11, Nombre: 'Fuego' }]);
    });

    it('una dote de energía sin lista ofrece las energías', () => {
        const resistencia = dote({
            Id: 3092, Nombre: 'Resistencia a la energía',
            Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_energia: 1 },
        });
        const vacios = { armas: [], armaduras: [], escuelas: [], habilidades: [] };
        expect(opcionesDeExtraDeDote(resistencia, { ...vacios, energias: energiasDeLosTiposDeDano(catalogos.Tipos_dano) }).map((o) => o.Id))
            .toEqual([8, 11]);
    });
});
