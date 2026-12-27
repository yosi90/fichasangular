import { Clase, ClaseDoteNivel } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { normalizeClase } from './clase.service';
import { NuevoPersonajeService, doteQueDaLaAptitud } from './nuevo-personaje.service';
import { PersonajeService } from './personaje.service';
import { esListaDeExcluidas, listaDeDotesDeLaAptitud, motivoFueraDeLaListaDeLaAptitud } from './utils/aptitudes-clase';
import { cuerpoDeEfectosEnergia, efectosEnergiaDe, efectosEnergiaVacios, problemaDeEfectosEnergia } from './utils/efectos-energia-formulario';
import { claveDeDoteDeLaTabla } from './utils/niveles-creacion';
import { doteQueSeUsa, esDoteSinUso, normalizeContexto, toDoteLegacyArray } from './utils/dote-mapper';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { CACHE_CONTRACT_MANIFEST } from 'src/app/config/cache-contract-manifest';

// Tanda 9 de las reglas épicas (`docs/publica/EPICOS_FRONT.md`, «Tanda 9»): las vulnerabilidades e inmunidades de los
// rasgos en sus formularios, el bonificador de la familiaridad con el terreno en la ficha y el dictamen de las aptitudes
// que dan una dote (regla 6.1: otra si ya la tiene, su extra de los de otra dote, solo a distancia, la lista de las
// excluidas y C3: las dotes de la tabla no se vuelven a juzgar).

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

function contextual(id: number, nombre: string, idExtra: number, extra: string, origen: string) {
    return { Dote: { Id: id, Nombre: nombre }, Contexto: { Entidad: 'personaje', Id_extra: idExtra, Extra: extra, Origen: origen } };
}

describe('Reglas épicas, tanda 9: las vulnerabilidades e inmunidades en los formularios', () => {
    it('se cargan, una energía no va en las dos y el cuerpo las manda si hay o había alguna', () => {
        const cargados = efectosEnergiaDe({ Vulnerabilidades_energia: [{ Id_tipo: 7, Tipo: 'Frío' }], Inmunidades_energia: [] });
        expect(cargados.vulnerabilidades).toEqual([{ id: 7, nombre: 'Frío' }]);
        expect(cuerpoDeEfectosEnergia(cargados)).toEqual({ vulnerabilidades_energia: [7], inmunidades_energia: [] });
        expect(cuerpoDeEfectosEnergia({ ...cargados, vulnerabilidades: [] })).withContext('quitadas').toEqual({ vulnerabilidades_energia: [], inmunidades_energia: [] });
        expect(cuerpoDeEfectosEnergia(efectosEnergiaVacios())).withContext('ni antes ni ahora').toEqual({});
        expect(problemaDeEfectosEnergia({ ...cargados, inmunidades: [{ id: 7, nombre: 'Frío' }] })).toBe('No puede ser vulnerable e inmune a la vez: frío.');
        expect(problemaDeEfectosEnergia(cargados)).toBeNull();
    });
});

describe('Reglas épicas, tanda 9: el bonificador de la aptitud en la ficha', () => {
    it('lee `bonificador` de cada aptitud (la familiaridad con el terreno, +1 más cada mejora); sin cifra, no lo pone', () => {
        const personajes = new PersonajeService({ currentUser: null } as any, {} as any);
        const ficha = personajes.fichaDeApi(crearDetalleApi({
            especiales: [
                { id: 900, nombre: 'Familiaridad con el terreno', idExtra: 3, extra: 'Desierto', extraComodin: null, mejoras: 1, bonificador: 2 },
                { id: 901, nombre: 'Familiaridad con el terreno mejorada', idExtra: 3, extra: 'Desierto', extraComodin: null, mejoras: 0, bonificador: null },
            ],
        }));
        const aptitud = (id: number) => ficha.Claseas.find((c) => c.Id === id);
        expect(aptitud(900)?.Bonificador).toBe(2);
        expect(aptitud(901)?.Bonificador).toBeUndefined();
    });
});

describe('Reglas épicas, tanda 9: la lista de las dotes excluidas (el caballero zhayino)', () => {
    const lista = listaDeDotesDeLaAptitud({
        Dotes_lista: [{ Id_dote: 12, Dote: 'Especialización con un arma', Id_extra: 0, Extra: null, Excluida: true }],
    })!;

    it('conserva el tipo del hueco y no deja la que está en ella', () => {
        expect(esListaDeExcluidas(lista)).toBeTrue();
        expect(doteQueDaLaAptitud({ Extra: 'Guerrero', Especial: { Dotes_lista: lista } })).toEqual({ tipo: 'Guerrero', listaDotes: lista });
        expect(motivoFueraDeLaListaDeLaAptitud(lista, 12, 'Especialización con un arma')).toBe('En este hueco no va Especialización con un arma.');
        expect(motivoFueraDeLaListaDeLaAptitud(lista, 12, '', 5)).toBe('En este hueco no va Especialización con un arma.');
        expect(motivoFueraDeLaListaDeLaAptitud(lista, 11, 'Soltura con un arma')).toBeNull();
    });

    it('con un extra en la fila, solo con ese extra', () => {
        const conExtra = listaDeDotesDeLaAptitud({ Dotes_lista: [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 5, Extra: 'Arco largo', Excluida: true }] });
        expect(motivoFueraDeLaListaDeLaAptitud(conExtra, 11, 'Soltura con un arma')).withContext('sin extra aún').toBeNull();
        expect(motivoFueraDeLaListaDeLaAptitud(conExtra, 11, 'Soltura con un arma', 5)).toBe('En este hueco no va Soltura con un arma con Arco largo.');
        expect(motivoFueraDeLaListaDeLaAptitud(conExtra, 11, 'Soltura con un arma', 6)).toBeNull();
    });

    it('la lista cerrada de siempre sigue cerrando el hueco', () => {
        const cerrada = listaDeDotesDeLaAptitud({ Dotes_lista: [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 0, Extra: null }] });
        expect(esListaDeExcluidas(cerrada)).toBeFalse();
        expect(doteQueDaLaAptitud({ Extra: 'Guerrero', Especial: { Dotes_lista: cerrada } }).tipo).toBeNull();
        expect(motivoFueraDeLaListaDeLaAptitud(cerrada, 12, 'Especialización con un arma')).toBe('En este hueco solo va una de su lista: Soltura con un arma.');
    });
});

describe('Reglas épicas, tanda 9: las dotes de la tabla de la clase (regla 6.1 y C3 del dictamen)', () => {
    const SOLTURA = dote({
        Id: 11, Nombre: 'Soltura con un arma', Extras_soportados: { Extra_arma: 1, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
    });
    const ESPECIALIZACION = dote({
        Id: 12, Nombre: 'Especialización con un arma', Extras_soportados: { Extra_arma: 1, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
        Extras_disponibles: { Armas: [{ Id: 1, Nombre: 'Daga' }, { Id: 30, Nombre: 'Espada larga' }, { Id: 40, Nombre: 'Arco largo' }], Armaduras: [], Escuelas: [], Habilidades: [] },
    });
    const LANZAR = dote({ Id: 30, Nombre: 'Lanzar conjuros en combate' });
    const SOLTURA_MAYOR = dote({
        Id: 40, Nombre: 'Soltura mayor con un arma',
        Prerrequisitos: { dote: [{ Id_dote_prerrequisito: 11, Dote_prerrequisito: 'Soltura con un arma', Opcional: 0, Frase: 'Soltura con un arma' }] } as any,
    });

    function motor(): NuevoPersonajeService {
        const service = new NuevoPersonajeService();
        service.setCatalogoDotes([SOLTURA, ESPECIALIZACION, LANZAR, SOLTURA_MAYOR]);
        service.setCatalogoArmasDotes([
            { Id: 1, Nombre: 'Daga', Arrojadiza: true } as any,
            { Id: 30, Nombre: 'Espada larga' },
            { Id: 40, Nombre: 'Arco largo', A_distancia: true } as any,
        ]);
        return service;
    }

    it('lee los tres campos de la caché `clases` 63', () => {
        const clase = normalizeClase({
            Id: 50, Nombre: 'Iniciado', Desglose_niveles: [{
                Nivel: 1, Dotes: [
                    { Dote: { Id: 30, Nombre: 'Lanzar conjuros en combate' }, Nivel: 1, Otra_si_la_tiene: true },
                    { Dote: { Id: 12, Nombre: 'Especialización con un arma' }, Nivel: 1, Id_extra: 0, Extra: 'Elegir',
                        Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' }, Extra_a_distancia: true },
                ],
            }],
        });
        const [lanzar, especializacion] = clase.Desglose_niveles[0].Dotes;
        expect(lanzar.Otra_si_la_tiene).toBeTrue();
        expect(lanzar.Dote_extra_de).toBeUndefined();
        expect(especializacion.Dote_extra_de).toEqual({ Id: 11, Nombre: 'Soltura con un arma' });
        expect(especializacion.Extra_a_distancia).toBeTrue();
        expect(especializacion.Otra_si_la_tiene).toBeUndefined();
    });

    it('otra si ya la tiene: sin ella, la gana; con ella, una dote a elegir de cualquier tipo en su lugar', () => {
        const fila = { Dote: { Id: 30, Nombre: 'Lanzar conjuros en combate' }, Nivel: 1, Id_extra: null, Extra: 'No aplica', Otra_si_la_tiene: true } as unknown as ClaseDoteNivel;
        const clase = { Id: 50, Nombre: 'Mágico de guerra' } as Clase;

        const sinElla = motor();
        (sinElla as any).aplicarDotesNivelClase(clase, 1, [fila]);
        expect(sinElla.PersonajeCreacion.DotesContextuales.map((d) => d.Dote.Id)).toEqual([30]);
        expect(sinElla.getDotesPendientes()).toEqual([]);

        const conElla = motor();
        conElla.PersonajeCreacion.DotesContextuales = [contextual(30, 'Lanzar conjuros en combate', 0, '', 'Dote adicional por nivel 1')] as any;
        (conElla as any).aplicarDotesNivelClase(clase, 1, [fila]);
        expect(conElla.PersonajeCreacion.DotesContextuales.length).toBe(1);
        expect(conElla.getDotesPendientes().map((p) => [p.fuente, p.origen, p.tipoPermitido])).toEqual([['adicional', 'Mágico de guerra nivel 1', null]]);
    });

    it('con `Otra_que_la_pida`, solo una que tenga la de la tabla entre sus prerrequisitos (el guerrero de las púas); también al corregirla', () => {
        const service = motor();
        const fila = { Dote: { Id: 30, Nombre: 'Combate con dos armas' }, Nivel: 1, Otra_si_la_tiene: true, Otra_que_la_pida: true };
        const clase = normalizeClase({ Id: 50, Nombre: 'Guerrero de las púas', Desglose_niveles: [{ Nivel: 1, Dotes: [{ ...fila, Id_extra: null, Extra: 'No aplica' }] }] });
        service.setCatalogoClases([clase]);
        const pj = service.PersonajeCreacion;
        pj.DotesContextuales = [contextual(30, 'Combate con dos armas', 0, '', 'Dote adicional por nivel 1')] as any;
        (service as any).aplicarDotesNivelClase(clase, 1, clase.Desglose_niveles[0].Dotes);
        const [pendiente] = service.getDotesPendientes();
        const motivo = (d: Dote, hueco: unknown) => (service as any).crearCandidatoDote(d, hueco)?.evaluacion.razones[0] ?? null;
        const defensa = dote({ Id: 60, Nombre: 'Defensa con dos armas', Prerrequisitos: { dote: [{ Id_dote_prerrequisito: 30, Opcional: 0 }] } as any });
        const alerta = dote({ Id: 61, Nombre: 'Alerta' });
        const fuera = 'En este hueco solo va una dote que tenga Combate con dos armas entre sus prerrequisitos.';
        expect([motivo(defensa, pendiente), motivo(alerta, pendiente)]).toEqual([null, fuera]);

        pj.desgloseClases = [{ Id: 50, Nombre: 'Guerrero de las púas', Nivel: 1 }] as any;
        const origen = (service as any).construirOrigenDoteDesdePendiente(pendiente);
        expect(motivo(alerta, service.registrarDoteEnLugarDe({ idDote: 60, idExtra: 0, origen }, null))).toBe(fuera);
    });

    it('su extra, de los que tiene con otra dote y, con «solo a distancia», de un arma con la que ataca a distancia', () => {
        const service = motor();
        service.PersonajeCreacion.DotesContextuales = [
            contextual(11, 'Soltura con un arma', 30, 'Espada larga', 'Dote adicional por nivel 1'),
            contextual(11, 'Soltura con un arma', 40, 'Arco largo', 'Dote adicional por nivel 3'),
        ] as any;
        const fila = (extra: Partial<ClaseDoteNivel>) => ({
            Dote: { Id: 12, Nombre: 'Especialización con un arma' }, Nivel: 1, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', ...extra,
        }) as unknown as ClaseDoteNivel;
        const extras = (f: ClaseDoteNivel) => (service as any).extrasElegiblesDoteDeClase(f).map((e: { id: number; }) => e.id);
        // Por su nombre: Arco largo, Daga, Espada larga.
        expect(extras(fila({}))).toEqual([40, 1, 30]);
        expect(extras(fila({ Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' } }))).toEqual([40, 30]);
        expect(extras(fila({ Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' }, Extra_a_distancia: true }))).toEqual([40]);

        // Sin ninguno que elegir, no la gana con el comodín.
        const sinSoltura = motor();
        (sinSoltura as any).aplicarDotesNivelClase({ Id: 51, Nombre: 'Iniciado' } as Clase, 1, [fila({ Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' } })]);
        expect(sinSoltura.PersonajeCreacion.DotesContextuales).toEqual([]);
    });

    it('C3: la de la tabla no se vuelve a juzgar; la misma elegida en un nivel, sí (Lázaro, cuchillo del alma 10)', () => {
        const service = motor();
        service.setCatalogoClases([normalizeClase({
            Id: 70, Nombre: 'Cuchillo del alma',
            Desglose_niveles: Array.from({ length: 10 }, (_v, i) => ({
                Nivel: i + 1,
                Dotes: i + 1 === 9
                    ? [{ Dote: { Id: 40, Nombre: 'Soltura mayor con un arma' }, Nivel: 9, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir' }]
                    : [],
            })),
        })]);
        const pj = service.PersonajeCreacion;
        pj.desgloseClases = [{ Id: 70, Nombre: 'Cuchillo del alma', Nivel: 10 }] as any;
        pj.DotesContextuales = [
            contextual(40, 'Soltura mayor con un arma', 71, 'Cuchillo mental', 'Cuchillo del alma nivel 9'),
            contextual(40, 'Soltura mayor con un arma', 72, 'Espada larga', 'Dote adicional por nivel 9'),
        ] as any;
        expect(service.dotesSinSusPrerrequisitos().map((d) => [d.idDote, d.idExtra])).toEqual([[40, 72]]);

        // La misma dote con el mismo extra, una de la tabla y otra elegida: por la dote y su extra, como la API, ninguna.
        pj.DotesContextuales = [...pj.DotesContextuales, contextual(40, 'Soltura mayor con un arma', 71, 'Cuchillo mental', 'Dote adicional por nivel 12')] as any;
        expect(service.dotesSinSusPrerrequisitos().map((d) => d.idExtra)).toEqual([72]);
        pj.DotesContextuales = pj.DotesContextuales.slice(0, 2);

        // Sin el nivel 9 de la clase, la de la tabla también se juzga.
        pj.desgloseClases = [{ Id: 70, Nombre: 'Cuchillo del alma', Nivel: 8 }] as any;
        expect(service.dotesSinSusPrerrequisitos().map((d) => d.idExtra)).toEqual([71, 72]);
    });

    it('C1 de la revisión: lee `Se_pierde_ex` de las dotes de los niveles y de las sustituciones', () => {
        const clase = normalizeClase({
            Id: 80, Nombre: 'Bersérker frenético', Desglose_niveles: [{
                Nivel: 1, Dotes: [{ Dote: { Id: 20, Nombre: 'Duro de pelar' }, Nivel: 1, Se_pierde_ex: true },
                    { Dote: { Id: 21, Nombre: 'Aguante' }, Nivel: 1 }],
            }],
            Sustituciones: [{ Id: 3, Nombre: 'Druida cambiante', Niveles: [{ Nivel: 1, Dotes: [
                { Dote: { Id: 22, Nombre: 'Alerta' }, Nivel: 1, Se_pierde_ex: true }] }] }],
        });
        const [duro, aguante] = clase.Desglose_niveles[0].Dotes;
        expect(duro.Se_pierde_ex).toBeTrue();
        expect(aguante.Se_pierde_ex).toBeUndefined();
        expect((clase as any).Sustituciones[0].Niveles[0].Dotes[0].Se_pierde_ex).toBeTrue();
    });

    it('C1 de la revisión: la dote que pierde la ex clase no se usa, se ve en la ficha y hace caer a la que la pide', () => {
        const perdida = { Dote: { Id: 11, Nombre: 'Soltura con un arma' },
            Contexto: normalizeContexto({ Id_personaje: 5, Id_extra: 30, Extra: 'Espada larga', Origen: 'Cuchillo del alma nivel 1',
                Perdida_por: ['Ex cuchillo del alma', ' '] }) } as any;
        expect(perdida.Contexto.Perdida_por).toEqual(['Ex cuchillo del alma']);
        expect([esDoteSinUso(perdida), doteQueSeUsa(perdida)]).toEqual([true, false]);
        expect(toDoteLegacyArray([perdida])[0].Perdida_por).toEqual(['Ex cuchillo del alma']);
        const sigue = { ...perdida, Contexto: normalizeContexto({ Id_personaje: 5, Id_extra: 30, Origen: 'Nivel 1' }) };
        expect([esDoteSinUso(sigue), doteQueSeUsa(sigue), 'Perdida_por' in sigue.Contexto]).toEqual([false, true, false]);

        const service = motor();
        service.setCatalogoClases([normalizeClase({
            Id: 70, Nombre: 'Cuchillo del alma',
            Desglose_niveles: [{ Nivel: 1, Dotes: [{ Dote: { Id: 11, Nombre: 'Soltura con un arma' }, Nivel: 1, Id_extra: 0,
                Extra: 'Elegir', Extra_comodin: 'elegir', Se_pierde_ex: true }] }],
        })]);
        const pj = service.PersonajeCreacion;
        pj.desgloseClases = [{ Id: 70, Nombre: 'Cuchillo del alma', Nivel: 1 }] as any;
        const mayor = contextual(40, 'Soltura mayor con un arma', 30, 'Espada larga', 'Dote adicional por nivel 3');
        pj.DotesContextuales = [{ ...perdida }, mayor] as any;
        // La perdida no se juzga (es de la tabla), pero no cuenta: la que la pide queda sin sus prerrequisitos.
        expect(service.dotesSinSusPrerrequisitos().map((d) => [d.idDote, d.idExtra])).toEqual([[40, 30]]);
        pj.DotesContextuales = [contextual(11, 'Soltura con un arma', 30, 'Espada larga', 'Cuchillo del alma nivel 1'), mayor] as any;
        expect(service.dotesSinSusPrerrequisitos()).toEqual([]);
    });

    it('la clave de la dote de la tabla, sin mayúsculas ni el número de repetición', () => {
        expect(claveDeDoteDeLaTabla(40, 'Cuchillo del alma nivel 9 (2)')).toBe(claveDeDoteDeLaTabla('40', 'cuchillo del alma nivel 9'));
        expect(claveDeDoteDeLaTabla(40, 'Nivel 9')).not.toBe(claveDeDoteDeLaTabla(40, 'Cuchillo del alma nivel 9'));
    });
});

describe('Reglas épicas, tanda 9: las versiones de las cachés', () => {
    it('rasgos 3, especiales 25 y clases 63, las del backend (o más: especiales 26 y clases 64 con la tanda 10)', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion ?? 0;
        expect(version('rasgos')).toBe(3);
        expect(version('especiales')).toBeGreaterThanOrEqual(25);
        expect(version('clases')).toBeGreaterThanOrEqual(63);
    });
});
