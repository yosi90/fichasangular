import { normalizeEspecial } from './especial.service';
import { normalizeRasgoTipo } from './rasgo.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { normalizeRacial } from './utils/racial-mapper';
import { normalizeRazaApi } from './utils/raza-mapper';
import { normalizeSubtipoDetalle, normalizeSubtipoResumen } from './utils/subtipo-mapper';
import {
    fuentesDeEfectosEnergia,
    inmunidadesDeResistencias,
    normalizarEfectosEnergia,
    normalizarVulnerabilidadesEnergiaTotales,
    origenDeSubtipo,
    origenesDeVulnerabilidad,
    textoDeVulnerabilidad,
    textosDeEfectosEnergia,
    totalesDeVulnerabilidades,
} from './utils/vulnerabilidades-energia';

// Tanda 8z de las reglas épicas, E10: las vulnerabilidades a la energía como dato (`utils/vulnerabilidades_energia.py` de la
// API). Vulnerable: la mitad más (+50 %) del daño (MM pág. 317); del subtipo (el fuego, vulnerable al frío; pág. 312) o del
// rasgo que la dé; la inmunidad a esa energía la anula; dos fuentes no se apilan.

const ACIDO = { Id_tipo: 8, Tipo: 'Ácido' };
const ELECTRICIDAD = { Id_tipo: 9, Tipo: 'Electricidad' };
const FRIO = { Id_tipo: 10, Tipo: 'Frío' };
const FUEGO = { Id_tipo: 11, Tipo: 'Fuego' };
const SONICO = { Id_tipo: 12, Tipo: 'Sónico' };

const SUBTIPO_FRIO = { Id: 51, Nombre: 'Frío', Vulnerabilidades_energia: [FUEGO], Inmunidades_energia: [FRIO] };
const SUBTIPO_FUEGO = { Id: 52, Nombre: 'Fuego', Vulnerabilidades_energia: [FRIO], Inmunidades_energia: [FUEGO] };
const SUBTIPO_AGUA = { Id: 42, Nombre: 'Agua', Vulnerabilidades_energia: [], Inmunidades_energia: [] };
const CATALOGO_SUBTIPOS = [SUBTIPO_FRIO, SUBTIPO_FUEGO, SUBTIPO_AGUA].map((s) => normalizeSubtipoResumen(s));

const UNO_CON_EL_FRIO = normalizeEspecial({ Id: 15156, Nombre: 'Uno con el frío', Subtipo: { Id: 51, Nombre: 'Frío' }, Extras: [] });
const ESPECIALIDAD = normalizeEspecial({
    Id: 1568, Nombre: 'Especialidad elemental', Subtipo: { Id: 0, Nombre: 'Ninguno' },
    Extras: [
        { Id_extra: 137, Extra: 'Fuego', Energia: { Id: 11, Nombre: 'Fuego' }, Subtipo: { Id: 52, Nombre: 'Fuego' } },
        { Id_extra: 139, Extra: 'Agua', Energia: { Id: 10, Nombre: 'Frío' }, Subtipo: { Id: 42, Nombre: 'Agua' } },
    ],
});
const PERFECCION = normalizeEspecial({
    Id: 1575, Nombre: 'Perfección elemental', Subtipo: { Id: 0, Nombre: 'Ninguno' },
    Subtipo_del_extra_de: { Id: 1568, Nombre: 'Especialidad elemental' }, Extras: [],
});
const APTITUDES = new Map([UNO_CON_EL_FRIO, ESPECIALIDAD, PERFECCION].map((a) => [a.Id, a]));

describe('Reglas épicas, tanda 8z (E10): los datos de las cachés', () => {
    it('el rasgo racial trae sus vulnerabilidades e inmunidades, una por energía; sin ellas (cachés de antes), []', () => {
        const momificada = normalizeRacial({ Id: 766, Nombre: 'Vulnerabilidad al fuego (criatura momificada)', Vulnerabilidades_energia: [FUEGO, FUEGO] });
        expect(momificada.Vulnerabilidades_energia).toEqual([FUEGO]);
        expect(momificada.Inmunidades_energia).toEqual([]);
        // La raza de la ficha (`rac`), también.
        expect(normalizeRazaApi({ i: 1, n: 'Réprobo', rac: [{ Id: 2, Nombre: 'Réprobo', Inmunidades_energia: [FRIO, FUEGO] }] }).Raciales[0].Inmunidades_energia).toEqual([FRIO, FUEGO]);
        expect(normalizarEfectosEnergia([{ Id_tipo: 0, Tipo: '' }, null])).toEqual([]);
    });

    it('el subtipo, en la lista y en el detalle, y cada rasgo del detalle', () => {
        expect(CATALOGO_SUBTIPOS[0].Vulnerabilidades_energia).toEqual([FUEGO]);
        expect(CATALOGO_SUBTIPOS[0].Inmunidades_energia).toEqual([FRIO]);
        const detalle = normalizeSubtipoDetalle({
            ...SUBTIPO_FUEGO, Rasgos: [{ Id: 76, Nombre: 'Vulnerabilidad al frío', Vulnerabilidades_energia: [FRIO] }, { Id: 75, Nombre: 'Inmunidad al fuego' }],
        });
        expect(detalle.Vulnerabilidades_energia).toEqual([FRIO]);
        expect(detalle.Rasgos[0].Vulnerabilidades_energia).toEqual([FRIO]);
        expect(detalle.Rasgos[1].Vulnerabilidades_energia).toEqual([]);
    });

    it('la aptitud trae el subtipo de cada extra y la aptitud de la que lo toma', () => {
        expect(ESPECIALIDAD.Extras[0].Subtipo).toEqual({ Id: 52, Nombre: 'Fuego' });
        expect(PERFECCION.Subtipo_del_extra_de).toEqual({ Id: 1568, Nombre: 'Especialidad elemental' });
        expect(normalizeEspecial({ Id: 1, Nombre: 'Furia', Extras: [{ Id_extra: 1, Extra: 'x' }] }).Extras[0].Subtipo).toBeNull();
    });

    it('la ficha de la API trae `vulnerabilidadesEnergia`; sin el campo, []', () => {
        expect(normalizarVulnerabilidadesEnergiaTotales([{ idTipo: 10, energia: 'Frío', origenes: [{ origen: 'Subtipo fuego' }] }, { idTipo: 0 }]))
            .toEqual([{ idTipo: 10, energia: 'Frío', origenes: [{ origen: 'Subtipo fuego' }] }]);
        expect(normalizarVulnerabilidadesEnergiaTotales(undefined)).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8z (E10): el total, como la API', () => {
    it('dos fuentes de la misma energía no se apilan: una fila con sus orígenes, sin repetir', () => {
        expect(totalesDeVulnerabilidades([
            { origen: 'Subtipo frío', Vulnerabilidades_energia: [FUEGO], Inmunidades_energia: [FRIO] },
            { origen: 'Vulnerabilidad al fuego', Vulnerabilidades_energia: [FUEGO] },
            { origen: 'Subtipo frío', Vulnerabilidades_energia: [FUEGO] },
            { origen: 'Níctero', Vulnerabilidades_energia: [SONICO] },
        ])).toEqual([
            { idTipo: 11, energia: 'Fuego', origenes: [{ origen: 'Subtipo frío' }, { origen: 'Vulnerabilidad al fuego' }] },
            { idTipo: 12, energia: 'Sónico', origenes: [{ origen: 'Níctero' }] },
        ]);
    });

    it('la inmunidad a esa energía la anula: la de otra fuente o la de una aptitud de clase (sus resistencias)', () => {
        expect(totalesDeVulnerabilidades([
            { origen: 'Vulnerabilidad al fuego', Vulnerabilidades_energia: [FUEGO] },
            { origen: 'Réprobo', Inmunidades_energia: [FRIO, FUEGO] },
        ])).toEqual([]);
        const resistencias = [
            { idTipo: 10, energia: 'Frío', total: 0, inmune: true, origenes: [] },
            { idTipo: 11, energia: 'Fuego', total: 10, origenes: [] },
        ];
        expect(inmunidadesDeResistencias(resistencias)).toEqual([10]);
        expect(totalesDeVulnerabilidades([{ origen: 'Subtipo fuego', Vulnerabilidades_energia: [FRIO] }], inmunidadesDeResistencias(resistencias))).toEqual([]);
        // Una inmunidad no da vulnerabilidad a la contraria (el erudito elemental de agua no es vulnerable al fuego).
        expect(totalesDeVulnerabilidades([{ origen: 'Inmunidad al ácido', Inmunidades_energia: [ACIDO] }])).toEqual([]);
    });

    it('los textos: «Vulnerable al frío», «a la electricidad», con sus orígenes y el dato del detalle', () => {
        const v = { idTipo: 11, energia: 'Fuego', origenes: [{ origen: 'Subtipo frío' }, { origen: 'Uno con el frío' }] };
        expect(textoDeVulnerabilidad({ energia: 'Frío' })).toBe('Vulnerable al frío');
        expect(textoDeVulnerabilidad({ energia: 'Electricidad' })).toBe('Vulnerable a la electricidad');
        expect(origenesDeVulnerabilidad(v)).toBe('Subtipo frío · Uno con el frío');
        expect(origenDeSubtipo('Frío')).toBe('Subtipo frío');
        expect(textosDeEfectosEnergia({ Vulnerabilidades_energia: [FUEGO], Inmunidades_energia: [FRIO, ELECTRICIDAD] }))
            .toEqual(['Vulnerable al fuego (+50 % del daño)', 'Inmune al frío', 'Inmune a la electricidad']);
        expect(textosDeEfectosEnergia(undefined)).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8z (E10): las fuentes del personaje que se crea', () => {
    it('el subtipo, los rasgos raciales y el subtipo de una aptitud (Uno con el frío)', () => {
        const fuentes = fuentesDeEfectosEnergia(
            [{ Id: 51, Nombre: 'Frío' }],
            [{ Nombre: 'Vulnerabilidad al fuego', Vulnerabilidades_energia: [FUEGO] }],
            [{ Id: 15156, Id_extra: 0 }],
            CATALOGO_SUBTIPOS, APTITUDES);
        expect(totalesDeVulnerabilidades(fuentes)).toEqual([
            { idTipo: 11, energia: 'Fuego', origenes: [{ origen: 'Subtipo frío' }, { origen: 'Vulnerabilidad al fuego' }, { origen: 'Uno con el frío' }] },
        ]);
    });

    it('los rasgos de su tipo, como la API (E8 de la revisión del máster de la 8z)', () => {
        const rasgo = normalizeRasgoTipo({ Id: 70, Nombre: 'Rasgo helado', Descripcion: '', Oficial: true,
            Vulnerabilidades_energia: [FUEGO], Inmunidades_energia: [FRIO] });
        expect([rasgo.Vulnerabilidades_energia, rasgo.Inmunidades_energia]).toEqual([[FUEGO], [FRIO]]);
        expect(normalizeRasgoTipo({ Id: 71, Nombre: 'Visión en la oscuridad' }).Vulnerabilidades_energia).toBeUndefined();
        expect(totalesDeVulnerabilidades(fuentesDeEfectosEnergia([], [], [], CATALOGO_SUBTIPOS, APTITUDES, [rasgo]))).toEqual([
            { idTipo: 11, energia: 'Fuego', origenes: [{ origen: 'Rasgo helado' }] },
        ]);
        // La inmunidad de un rasgo del tipo anula la vulnerabilidad de otra fuente.
        expect(totalesDeVulnerabilidades(fuentesDeEfectosEnergia([{ Id: 52, Nombre: 'Fuego' }], [], [], CATALOGO_SUBTIPOS, APTITUDES, [rasgo])))
            .toEqual([]);
    });

    it('el motor de la creación cuenta los rasgos de su tipo al recalcularlo', () => {
        const motor = new NuevoPersonajeService();
        const pj = motor.PersonajeCreacion;
        pj.Subtipos = [] as any;
        pj.Raciales = [] as any;
        pj.Claseas = [] as any;
        const tipo = { Id: 9, Nombre: 'Elemental', Rasgos: [{ Id: 70, Nombre: 'Rasgo ígneo', Descripcion: '', Oficial: true, Vulnerabilidades_energia: [FRIO] }] };
        motor.setCatalogoSubtipos(CATALOGO_SUBTIPOS);
        pj.Tipo_criatura = tipo as any;
        (motor as any).recalcularTipoYSubtiposDerivados();
        expect((pj.VulnerabilidadesEnergia ?? []).map((v) => [v.energia, v.origenes.map((o) => o.origen)])).toEqual([['Frío', ['Rasgo ígneo']]]);
    });

    it('la perfección elemental toma el subtipo del elemento elegido en la especialidad elemental', () => {
        const conElemento = (idExtra: number) => totalesDeVulnerabilidades(fuentesDeEfectosEnergia(
            [], [], [{ Id: 1568, Id_extra: idExtra }, { Id: 1575, Id_extra: 0 }], CATALOGO_SUBTIPOS, APTITUDES));
        expect(conElemento(137)).toEqual([{ idTipo: 10, energia: 'Frío', origenes: [{ origen: 'Perfección elemental' }] }]);
        expect(conElemento(139)).toEqual([]);
        // Sin la perfección, la especialidad sola no da el subtipo.
        expect(totalesDeVulnerabilidades(fuentesDeEfectosEnergia([], [], [{ Id: 1568, Id_extra: 137 }], CATALOGO_SUBTIPOS, APTITUDES))).toEqual([]);
    });

    it('el motor de la creación las calcula con los catálogos, sin las que anula su inmunidad', () => {
        const motor = new NuevoPersonajeService();
        const pj = motor.PersonajeCreacion;
        pj.Subtipos = [{ Id: 52, Nombre: 'Fuego' }] as any;
        pj.Raciales = [normalizeRacial({ Id: 9, Nombre: 'Níctero', Vulnerabilidades_energia: [SONICO] })] as any;
        pj.Claseas = [] as any;
        motor.setCatalogoSubtipos(CATALOGO_SUBTIPOS);
        motor.setCatalogoEspeciales([UNO_CON_EL_FRIO, ESPECIALIDAD, PERFECCION]);
        expect(pj.VulnerabilidadesEnergia).toEqual([
            { idTipo: 10, energia: 'Frío', origenes: [{ origen: 'Subtipo fuego' }] },
            { idTipo: 12, energia: 'Sónico', origenes: [{ origen: 'Níctero' }] },
        ]);
        pj.Raciales = [normalizeRacial({ Id: 10, Nombre: 'Inmunidad al frío', Inmunidades_energia: [FRIO] })] as any;
        motor.setCatalogoSubtipos(CATALOGO_SUBTIPOS);
        expect(pj.VulnerabilidadesEnergia).toEqual([]);
    });
});
