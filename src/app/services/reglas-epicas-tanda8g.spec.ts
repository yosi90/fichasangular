import { Dote } from 'src/app/interfaces/dote';
import { CACHE_CONTRACT_MANIFEST } from '../config/cache-contract-manifest';
import { normalizeArma } from './arma.service';
import { aptitudPerdidaPorExClase, NuevoPersonajeService } from './nuevo-personaje.service';
import { extrasElegiblesEspecial, habilidadesPorExtraDeLaAptitud, listaDeDotesDeLaAptitud, motivoFueraDeLaListaDeLaAptitud } from './utils/aptitudes-clase';
import { conArmasEquivalentes, conLasDeSuGrupo, idsDeSuGrupo, idsEquivalentes } from './utils/competencias-armas';
import { dotesConArmasEquivalentes } from './utils/dote-elegibilidad';
import { extrasDeCriaturaDeLaDote, familiaDeExtraDeCriatura, motivoSinExtrasDeCriatura } from './utils/dote-extras-de-criatura';
import { doteAdmiteExtra, opcionesDeExtraDeDote } from './utils/dote-extras-soportados';
import { normalizeDoteApi } from './utils/dote-mapper';
import { extraConTipoArma } from './utils/extras-dotes';
import { vecesQueTieneLaDote } from './utils/prerrequisitos-evaluacion';
import { totalesDeResistencias } from './utils/resistencias-energia';

// Tanda 8g de las reglas épicas: la aptitud perdida (dictamen A), la lista cerrada de dotes (dictamen B), las armas
// equivalentes y los bonos por categoría de Entrenamiento de especialista.

const KATANA = 83;
const ESPADA_BASTARDA = 12;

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

const LISTA_RONIN = [
    { Id_dote: 10, Dote: 'Ataque poderoso', Id_extra: 0, Extra: null },
    { Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: KATANA, Extra: 'Katana' },
];

describe('Reglas épicas, tanda 8g: la lista cerrada de dotes de una aptitud (dictamen B)', () => {
    it('lee la lista del especial; sin ella o vacía, null', () => {
        expect(listaDeDotesDeLaAptitud({ Dotes_lista: LISTA_RONIN })?.map((d) => d.Id_dote)).toEqual([10, 11]);
        expect(listaDeDotesDeLaAptitud({ Dotes_lista: [] })).toBeNull();
        expect(listaDeDotesDeLaAptitud({})).toBeNull();
        expect(listaDeDotesDeLaAptitud(null)).toBeNull();
    });

    it('fuera de la lista no va; con el extra de su fila, solo ese', () => {
        expect(motivoFueraDeLaListaDeLaAptitud(null, 99, 'Otra')).toBeNull();
        expect(motivoFueraDeLaListaDeLaAptitud(LISTA_RONIN, 99, 'Otra')).toContain('solo va una de su lista');
        expect(motivoFueraDeLaListaDeLaAptitud(LISTA_RONIN, 10, 'Ataque poderoso')).toBeNull();
        expect(motivoFueraDeLaListaDeLaAptitud(LISTA_RONIN, 11, 'Soltura con un arma', KATANA)).toBeNull();
        expect(motivoFueraDeLaListaDeLaAptitud(LISTA_RONIN, 11, 'Soltura con un arma', 5)).toContain('solo va con Katana');
    });

    it('la dote pendiente de la aptitud lleva la lista en vez del tipo, y sus candidatas son solo las de la lista', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([
            dote({ Id: 10, Nombre: 'Ataque poderoso' }),
            dote({ Id: 20, Nombre: 'Esquiva' }),
        ]);
        const [pendiente] = service.registrarDotesPendientesPorEspeciales([{
            Especial: { Id: 500, Nombre: 'Dote adicional (ronin)', Otorga_dote: true, Dotes_lista: LISTA_RONIN },
            Extra: 'Guerrero', Nivel: 5,
        } as any], 'Ronin nivel 5');
        expect(pendiente.tipoPermitido).toBeNull();
        expect(pendiente.listaDotes?.length).toBe(2);
        const candidatos = service.obtenerCandidatosDotePendiente(pendiente.id);
        const esquiva = candidatos.find((c) => c.dote.Id === 20)!;
        expect(esquiva.evaluacion.estado).toBe('blocked_failed');
        expect(esquiva.evaluacion.razones[0]).toContain('solo va una de su lista');
        expect(candidatos.find((c) => c.dote.Id === 10)!.evaluacion.razones.join(' ')).not.toContain('su lista');
    });

    it('el extra repetible se puede elegir otra vez aunque ya lo tenga (Entrenamiento de especialista; E10 de la 8h)', () => {
        const extras = [{ Id_extra: 1, Extra: 'Ocultación', Orden: 1 }, { Id_extra: 2, Extra: 'Espionaje', Orden: 2 }] as any;
        expect(extrasElegiblesEspecial({ Extras: extras }, [1]).map((e) => e.id)).toEqual([2]);
        const repetibles = extras.map((e: any) => ({ ...e, Repetible: true }));
        expect(extrasElegiblesEspecial({ Extras: repetibles }, [1]).map((e) => e.id)).toEqual([1, 2]);
        // La aptitud que repite el mismo extra no basta (Gran arcano): lo dice cada extra.
        expect(extrasElegiblesEspecial({ Extras: extras, Repite_mismo_extra: true } as any, [1]).map((e) => e.id)).toEqual([2]);
    });

    it('los bonos de la categoría elegida, por cada vez que la eligió', () => {
        const especial = {
            Habilidades_por_extra: [
                { Id_extra: 1, Extra: 'Ocultación', Id_habilidad: 7, Habilidad: 'Esconderse', Bonificador: 3 },
                { Id_extra: 2, Extra: 'Espionaje', Id_habilidad: 8, Habilidad: 'Escuchar', Bonificador: 3 },
            ],
        };
        expect(habilidadesPorExtraDeLaAptitud(especial, 1, 1)).toEqual([{ Id_habilidad: 7, Habilidad: 'Esconderse', Id_extra: null, Extra: '', Rangos: 3 }]);
        expect(habilidadesPorExtraDeLaAptitud(especial, 1, 2)[0].Rangos).toBe(6);
        expect(habilidadesPorExtraDeLaAptitud(especial, 3, 1)).toEqual([]);
        expect(habilidadesPorExtraDeLaAptitud(especial, 1, 0)).toEqual([]);
    });
});

describe('Reglas épicas, tanda 8g: la aptitud perdida no cuenta (dictamen A)', () => {
    const PODER_DIVINO = 60;
    const doteQuePide = () => dote({ Id: 30, Nombre: 'Dote divina', Prerrequisitos: { clase_especial: [{ Id_especial: PODER_DIVINO, Id_extra: 0, Opcional: 0 }] } as any });

    function conLaDote(perdidaPor: string[] | null): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([doteQuePide()]);
        const pj = service.PersonajeCreacion;
        pj.Claseas = [{ Id: PODER_DIVINO, Nombre: 'Poder divino', Extra: '', ...(perdidaPor ? { Perdida_por: perdidaPor } : {}) }] as any;
        pj.DotesContextuales = [{ Dote: { Id: 30, Nombre: 'Dote divina' }, Contexto: { Entidad: 'personaje', Id_extra: 0, Extra: '', Origen: 'Nivel 3' } }] as any;
        return service;
    }

    it('solo cuenta como perdida con `Perdida_por`', () => {
        expect(aptitudPerdidaPorExClase({ Perdida_por: ['Paladín'] })).toBeTrue();
        expect(aptitudPerdidaPorExClase({ Perdida_por: [] })).toBeFalse();
        expect(aptitudPerdidaPorExClase({})).toBeFalse();
    });

    it('con la aptitud, la dote cumple; perdida, deja de cumplir y solo falla por ella', () => {
        const conElla = conLaDote(null);
        expect(conElla.dotesSinSusPrerrequisitos()).toEqual([]);
        expect(conElla.dotesSinPrerrequisitosPorAptitudesPerdidas()).toEqual([]);
        const perdida = conLaDote(['Paladín']);
        expect(perdida.dotesSinSusPrerrequisitos().map((d) => d.idDote)).toEqual([30]);
        expect(perdida.dotesSinPrerrequisitosPorAptitudesPerdidas()).toEqual([{ idDote: 30, idExtra: 0, origen: 'Nivel 3', nombre: 'Dote divina' }]);
        // Y deja el motor como estaba: sigue sin contarla.
        expect(perdida.dotesSinSusPrerrequisitos().map((d) => d.idDote)).toEqual([30]);
    });
});

describe('Reglas épicas, tanda 8g: las armas equivalentes', () => {
    it('la caché de armas, en la 4 o después (la 5 de la tanda 8s)', () => {
        expect(CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'armas')?.schemaVersion).toBeGreaterThanOrEqual(4);
    });

    const catalogo = [
        { Id: ESPADA_BASTARDA, Nombre: 'Espada bastarda', Equivalentes: [KATANA] },
        { Id: KATANA, Nombre: 'Katana', Equivalentes: [ESPADA_BASTARDA] },
        { Id: 5, Nombre: 'Espada larga' },
    ];

    it('el mapper y el catálogo de extras traen sus equivalentes', () => {
        const arma = normalizeArma({ Id: KATANA, Nombre: 'Katana', Equivalentes: [{ Id: ESPADA_BASTARDA, Nombre: 'Espada bastarda' }, { Id: 0, Nombre: '' }] });
        expect(arma.Equivalentes).toEqual([{ Id: ESPADA_BASTARDA, Nombre: 'Espada bastarda' }]);
        expect(extraConTipoArma(arma).Equivalentes).toEqual([ESPADA_BASTARDA]);
        expect(extraConTipoArma({ Id: 5, Nombre: 'Espada larga' }).Equivalentes).toBeUndefined();
    });

    it('en los dos sentidos, y la competencia con una lo es con la otra', () => {
        expect(idsEquivalentes(KATANA, [{ Id: ESPADA_BASTARDA, Nombre: 'Espada bastarda', Equivalentes: [KATANA] }])).toEqual([ESPADA_BASTARDA]);
        expect(idsEquivalentes(5, catalogo)).toEqual([]);
        expect(conArmasEquivalentes([{ id: KATANA, nombre: 'Katana' }], catalogo))
            .toEqual([{ id: KATANA, nombre: 'Katana' }, { id: ESPADA_BASTARDA, nombre: 'Espada bastarda' }]);
        expect(conArmasEquivalentes([{ id: KATANA, nombre: 'Katana' }, { id: ESPADA_BASTARDA, nombre: 'Espada bastarda' }], catalogo).length).toBe(2);
    });

    it('la dote con un arma cuenta también con su equivalente, sin ser otra vez la dote', () => {
        const soltura = dote({ Id: 11, Nombre: 'Soltura con un arma', Extras_soportados: { Extra_arma: 1, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 } });
        const dotes = dotesConArmasEquivalentes([{ id: 11, nombre: 'Soltura con un arma', idExtra: KATANA, extra: 'Katana' }],
            (id) => id === 11 ? soltura : null, (id) => conArmasEquivalentes([{ id, nombre: '' }], catalogo).slice(1));
        expect(dotes.map((d) => [d.idExtra, d.porEquivalencia === true])).toEqual([[KATANA, false], [ESPADA_BASTARDA, true]]);
        expect(vecesQueTieneLaDote(dotes)).toBe(1);
        expect(vecesQueTieneLaDote([dotes[1]])).toBe(1);
        expect(vecesQueTieneLaDote([])).toBe(0);
        // Con un arma natural, o una dote que no se elige con un arma, no.
        expect(dotesConArmasEquivalentes([{ id: 11, nombre: 'Soltura con un arma', idExtra: KATANA, extra: 'Katana', armaNatural: true }],
            () => soltura, () => [{ id: ESPADA_BASTARDA, nombre: 'Espada bastarda' }]).length).toBe(1);
        expect(dotesConArmasEquivalentes([{ id: 12, nombre: 'Otra', idExtra: KATANA, extra: 'Katana' }],
            () => dote({ Id: 12, Nombre: 'Otra' }), () => [{ id: ESPADA_BASTARDA, nombre: 'Espada bastarda' }]).length).toBe(1);
    });

    it('con la espada bastarda, la misma dote no se repite con la katana (C3 de la revisión)', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoArmasDotes(catalogo as any);
        const competencia = dote({ Id: 20, Nombre: 'Competencia con arma exótica', Repetible_distinto_extra: 1,
            Extras_soportados: { Extra_arma: 1, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 } });
        const sujeto = {
            contextuales: [{ Dote: { Id: 20, Nombre: 'Competencia con arma exótica' }, Contexto: { Entidad: 'personaje', Id_extra: ESPADA_BASTARDA, Extra: 'Espada bastarda', Origen: 'Samurái' } }],
            legacy: [], companero: null,
        };
        const extras = [{ Id: KATANA, Nombre: 'Katana' }, { Id: 5, Nombre: 'Espada larga' }];
        expect((service as any).filtrarExtrasPorRepeticionDote(competencia, extras, sujeto).map((e: any) => e.Nombre)).toEqual(['Espada larga']);
        expect((service as any).validarRepeticionDote(competencia, KATANA, 'Katana', sujeto)).toBeFalse();
        expect((service as any).validarRepeticionDote(competencia, 5, 'Espada larga', sujeto)).toBeTrue();
        // Con un arma natural, no cuenta.
        expect((service as any).validarRepeticionDote(competencia, KATANA, 'Katana', sujeto, true)).toBeTrue();
    });
});

describe('Las armas con una sola competencia para su grupo (Guía del Dungeon Master, págs. 145-146)', () => {
    const FUEGO = { Id: 1, Nombre: 'Armas de fuego' };
    const armas = [
        { Id: 201, Nombre: 'Pistola', Grupo_competencia: FUEGO }, { Id: 202, Nombre: 'Mosquete', Grupo_competencia: FUEGO },
        { Id: 203, Nombre: 'Pistola láser', Grupo_competencia: { Id: 2, Nombre: 'Armas futuristas' } }, { Id: 5, Nombre: 'Espada larga', Grupo_competencia: null },
    ].map((arma) => extraConTipoArma(normalizeArma(arma)));

    it('la competencia con una lo es con todas las de su grupo, y solo con ellas', () => {
        expect(idsDeSuGrupo(201, armas)).toEqual([202]);
        expect(idsDeSuGrupo(5, armas)).toEqual([]);
        expect(conLasDeSuGrupo([{ id: 201, nombre: 'Pistola' }, { id: 5, nombre: 'Espada larga' }], armas).map((arma) => arma.nombre))
            .toEqual(['Pistola', 'Espada larga', 'Mosquete']);
        expect(conArmasEquivalentes([{ id: 201, nombre: 'Pistola' }], armas).length).toBe(1);
    });

    it('la dote que da la competencia no se repite con otra del grupo; Soltura con un arma, sí', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoArmasDotes(armas as any);
        const conArma = (Id: number, Nombre: string, extra: Record<string, unknown> = {}) => dote({ Id, Nombre, Repetible_distinto_extra: 1,
            Extras_soportados: { Extra_arma: 1, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 }, ...extra });
        const con = (Id: number, Nombre: string) => ({
            contextuales: [{ Dote: { Id, Nombre }, Contexto: { Entidad: 'personaje', Id_extra: 201, Extra: 'Pistola', Origen: 'Nivel 1' } }],
            legacy: [], companero: null,
        });
        const competencia = conArma(20, 'Competencia con arma exótica',
            { Competencias_otorgadas: { Armas: [{ Id: 9, Nombre: 'Elegir', Arma_comodin: 'elegir' }], Grupos_arma: [] } });
        const soltura = conArma(11, 'Soltura con un arma');
        expect((service as any).validarRepeticionDote(competencia, 202, 'Mosquete', con(20, 'Competencia con arma exótica'))).toBeFalse();
        expect((service as any).validarRepeticionDote(competencia, 203, 'Pistola láser', con(20, 'Competencia con arma exótica'))).toBeTrue();
        expect((service as any).validarRepeticionDote(soltura, 202, 'Mosquete', con(11, 'Soltura con un arma'))).toBeTrue();
    });
});

describe('Reglas épicas, tanda 8g: las elecciones de las dotes', () => {
    const conBanderas = (banderas: Record<string, number>, disponibles: Record<string, unknown> = {}) => normalizeDoteApi({
        Id: 40, Nombre: 'Dote con elección',
        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, ...banderas },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], ...disponibles },
        Resistencia_energia: banderas['Extra_energia'] ? 10 : null,
    });

    it('el mapper lee las banderas, las listas y la resistencia', () => {
        const energia = conBanderas({ Extra_energia: 1 }, { Energias: [{ Id: 3, Nombre: 'Fuego' }] });
        expect(energia.Extras_soportados.Extra_energia).toBe(1);
        expect((energia.Extras_disponibles.Energias ?? []).map((e) => [e.Id, e.Nombre])).toEqual([[3, 'Fuego']]);
        expect(energia.Resistencia_energia).toBe(10);
        expect(doteAdmiteExtra(energia)).toBeTrue();
        expect(opcionesDeExtraDeDote(energia, {} as any).map((o) => o.Nombre)).toEqual(['Fuego']);
        const material = conBanderas({ Extra_material: 1 }, { Materiales: [{ Id: 97, Nombre: 'Byeshk' }] });
        expect(opcionesDeExtraDeDote(material, {} as any).map((o) => o.Nombre)).toEqual(['Byeshk']);
    });

    it('el conjuro y el dominio se eligen de lo que tiene quien la toma', () => {
        const conjuro = conBanderas({ Extra_conjuro: 1 });
        const dominio = conBanderas({ Extra_dominio: 1 });
        expect(familiaDeExtraDeCriatura(conjuro)).toBe('conjuro');
        expect(familiaDeExtraDeCriatura(dominio)).toBe('dominio');
        const criatura = { conjuros: [{ Id: 2, Nombre: 'Proyectil mágico' }, { Id: 1, Nombre: 'Bola de fuego' }], dominios: [{ Id: 5, Nombre: 'Guerra' }] } as any;
        expect(extrasDeCriaturaDeLaDote(conjuro, criatura).map((e) => e.Nombre)).toEqual(['Bola de fuego', 'Proyectil mágico']);
        expect(extrasDeCriaturaDeLaDote(dominio, criatura).map((e) => e.Nombre)).toEqual(['Guerra']);
        expect(motivoSinExtrasDeCriatura(dominio)).toContain('dominio');
    });

    it('la resistencia de la dote, con la energía elegida, en la ficha', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([conBanderas({ Extra_energia: 1 }, { Energias: [{ Id: 3, Nombre: 'Fuego' }] })]);
        service.PersonajeCreacion.DotesContextuales = [{ Dote: { Id: 40, Nombre: 'Dote con elección' }, Contexto: { Entidad: 'personaje', Id_extra: 3, Extra: 'Fuego', Origen: 'Nivel 1' } }] as any;
        // Desde la tanda 8h, lo que suma cada vez (la ficha da el total en `ResistenciasEnergia`).
        expect((service as any).resistenciasEnergiaDeDotes()).toEqual([{ nombre: 'Dote con elección', idExtra: 3, extra: 'Fuego', valor: 10 }]);
    });

    it('la misma energía elegida otra vez se apila en una sola entrada (C1 de la revisión)', () => {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([conBanderas({ Extra_energia: 1 }, { Energias: [{ Id: 3, Nombre: 'Fuego' }, { Id: 4, Nombre: 'Frío' }] })]);
        const con = (idExtra: number, extra: string, origen: string) => ({ Dote: { Id: 40, Nombre: 'Dote con elección' }, Contexto: { Entidad: 'personaje', Id_extra: idExtra, Extra: extra, Origen: origen } });
        service.PersonajeCreacion.DotesContextuales = [con(3, 'Fuego', 'Nivel 21'), con(4, 'Frío', 'Nivel 24'), con(3, 'Fuego', 'Nivel 27')] as any;
        expect(totalesDeResistencias(null, [], 1, (service as any).resistenciasEnergiaDeDotes()).map((r) => [r.energia, r.total]))
            .toEqual([['Fuego', 20], ['Frío', 10]]);
    });

    it('el dominio, de los que pide la dote (C4 de la revisión): Guerra y Bien, solo Bien', () => {
        const alineamiento = conBanderas({ Extra_dominio: 1 });
        alineamiento.Prerrequisitos = { dominio: [1, 2, 3, 4].map((id) => ({ Id_dominio: id, Dominio: `D${id}`, Opcional: 1 })) } as any;
        const clerigo = { conjuros: [], dominios: [{ Id: 5, Nombre: 'Guerra' }, { Id: 1, Nombre: 'Bien' }] } as any;
        expect(extrasDeCriaturaDeLaDote(alineamiento, clerigo).map((e) => e.Nombre)).toEqual(['Bien']);
        expect(extrasDeCriaturaDeLaDote(alineamiento, { conjuros: [], dominios: [{ Id: 5, Nombre: 'Guerra' }] } as any)).toEqual([]);
        expect(motivoSinExtrasDeCriatura(alineamiento)).toContain('dominios que pide');
        // Sin dominios en sus prerrequisitos, cualquiera de los suyos.
        expect(extrasDeCriaturaDeLaDote(conBanderas({ Extra_dominio: 1 }), clerigo).map((e) => e.Nombre)).toEqual(['Bien', 'Guerra']);
    });
});
