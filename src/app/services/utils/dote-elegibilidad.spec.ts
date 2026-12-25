import { Dote } from 'src/app/interfaces/dote';
import { buildIdentidadPrerrequisitos } from './identidad-prerrequisitos';
import {
    conjurosDeSortilegas,
    cumpleArmasNaturalesDeLaDote,
    DoteEvaluacionContexto,
    dotesConCuentaComo,
    dotesPedidasEnCadena,
    esDoteSoloEpica,
    evaluarElegibilidadDote,
    MOTIVO_DOTE_EPICA,
    motivoDoteEpicaFueraDeHueco,
    raicesDelGrupo,
    razaTomaDotesEpicasSinNivelEpico,
} from './dote-elegibilidad';
import { DOTE_ATAQUE_MULTIPLE } from 'src/testing/companero-animal-api';
import { normalizeDoteApi } from './dote-mapper';
import { normalizarCamposCreacionRaza } from './raza-mapper';
import { conLasQueCumplenComo } from './prerrequisitos-evaluacion';

function crearDoteBase(partial?: Partial<Dote>): Dote {
    return {
        Id: 1,
        Nombre: 'Dote de prueba',
        Descripcion: '',
        Beneficio: '',
        Normal: '',
        Especial: '',
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
        Tipos: [],
        Repetible: 0,
        Repetible_distinto_extra: 0,
        Repetible_comb: 0,
        Comp_arma: 0,
        Oficial: true,
        Extras_soportados: {
            Extra_arma: 0,
            Extra_armadura: 0,
            Extra_escuela: 0,
            Extra_habilidad: 0,
        },
        Extras_disponibles: {
            Armas: [],
            Armaduras: [],
            Escuelas: [],
            Habilidades: [],
        },
        Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
        Modificadores: {},
        Prerrequisitos: {},
        ...partial,
    };
}

function crearContextoBase(parcial?: Partial<DoteEvaluacionContexto>): DoteEvaluacionContexto {
    return {
        identidad: buildIdentidadPrerrequisitos(
            { Id: 10, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' } as any } as any,
            null,
            []
        ),
        caracteristicas: {
            Fuerza: 10,
            Destreza: 10,
            Constitucion: 10,
            Inteligencia: 10,
            Sabiduria: 10,
            Carisma: 10,
        },
        ataqueBase: 0,
        nivelesClase: [],
        dotes: [],
        idiomas: [],
        habilidades: [],
        conjuros: [],
        competenciasArmas: [],
        lanzador: {
            arcano: 0,
            divino: 0,
            psionico: 0,
        },
        salvacionesBase: {
            fortaleza: 0,
            reflejos: 0,
            voluntad: 0,
        },
        alineamiento: 'Neutral autentico',
        puedeSeleccionarCompanero: false,
        puedeSeleccionarFamiliar: false,
        ...parcial,
    };
}

describe('dote-elegibilidad', () => {
    it('permite una dote cuando cumple ataque base', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                ataque_base: [{ Ataque_base: 1, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ ataqueBase: 2 }),
        });

        expect(resultado.estado).toBe('eligible');
    });

    it('nivel_de_clase: la clase por su id o su nombre, a ese nivel o más (`compararNivelDeClase`, común con las plantillas)', () => {
        const evaluar = (pedido: Record<string, any>, nivelesClase: DoteEvaluacionContexto['nivelesClase']) =>
            evaluarElegibilidadDote({
                dote: crearDoteBase({ Prerrequisitos: { nivel_de_clase: [{ ...pedido, Opcional: 0 }] } }),
                contexto: crearContextoBase({ nivelesClase }),
            }).estado;

        expect(evaluar({ Id_clase: 7, Clase: 'Guerrero', Nivel: 4 }, [{ id: 7, nombre: 'Guerrero', nivel: 4 }])).toBe('eligible');
        expect(evaluar({ Id_clase: 0, Clase: 'Guerrero', Nivel: 4 }, [{ id: null, nombre: 'guerrero', nivel: 5 }])).toBe('eligible');
        expect(evaluar({ Id_clase: 7, Clase: 'Guerrero', Nivel: 4 }, [{ id: 7, nombre: 'Guerrero', nivel: 3 }])).toBe('blocked_failed');
        expect(evaluar({ Id_clase: 7, Clase: 'Guerrero', Nivel: 0 }, [{ id: 7, nombre: 'Guerrero', nivel: 3 }])).toBe('blocked_unknown');
    });

    it('habilidad con especialidad: cuenta la especialidad en cualquier hueco de su familia, no el hueco', () => {
        const saber = [51, 59, 60];
        const dote = crearDoteBase({
            Prerrequisitos: {
                habilidad: [{
                    Id_habilidad: 32, Habilidad: 'Saber 1', Cantidad: 4, Requiere_extra: 1,
                    Extras: [{ Id_extra: 59, Extra: 'Los planos', Extra_comodin: null }], Opcional: 0, Frase: 'Saber (los planos) 4 rangos',
                }],
            },
        });
        const evaluar = (habilidades: DoteEvaluacionContexto['habilidades']) =>
            evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ habilidades }) }).estado;

        expect(evaluar([
            { id: 32, nombre: 'Saber 1', rangos: 6, idExtra: 60, extra: 'Religión', idsExtras: saber },
            { id: 34, nombre: 'Saber 3', rangos: 4, idExtra: 59, extra: 'Los planos', idsExtras: saber },
        ])).toBe('eligible');
        expect(evaluar([
            { id: 32, nombre: 'Saber 1', rangos: 6, idExtra: 60, extra: 'Religión', idsExtras: saber },
        ])).toBe('blocked_failed');
    });

    it('habilidad con «requiere extra» y sin especialidad concreta: cualquier Saber con la suya elegida', () => {
        const saber = [51, 59, 60];
        const dote = crearDoteBase({
            Prerrequisitos: {
                habilidad: [{ Id_habilidad: 32, Habilidad: 'Saber 1', Cantidad: 4, Requiere_extra: 1, Extras: [], Opcional: 0 }],
            },
        });
        const evaluar = (habilidades: DoteEvaluacionContexto['habilidades']) =>
            evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ habilidades }) }).estado;

        expect(evaluar([
            { id: 32, nombre: 'Saber 1', rangos: 0, idExtra: null, extra: '', idsExtras: saber },
            { id: 33, nombre: 'Saber 2', rangos: 4, idExtra: 51, extra: 'Arcano', idsExtras: saber },
        ])).toBe('eligible');
        expect(evaluar([
            { id: 32, nombre: 'Saber 1', rangos: 4, idExtra: null, extra: 'Elegir', idsExtras: saber },
        ])).toBe('blocked_failed');
    });

    it('evalua poder seleccionar compañero con el cupo calculado por el contexto', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                poder_seleccionar_companero: [{ Activo: true }],
            },
        });

        const bloqueado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ puedeSeleccionarCompanero: false }),
        });
        const permitido = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ puedeSeleccionarCompanero: true }),
        });

        expect(bloqueado.estado).toBe('blocked_failed');
        expect(permitido.estado).toBe('eligible');
    });

    it('evalua poder seleccionar familiar con el cupo calculado por el contexto', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                poder_seleccionar_familiar: [{ Activo: true }],
            },
        });

        const bloqueado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ puedeSeleccionarFamiliar: false }),
        });
        const permitido = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ puedeSeleccionarFamiliar: true }),
        });

        expect(bloqueado.estado).toBe('blocked_failed');
        expect(permitido.estado).toBe('eligible');
    });

    it('bloquea por fallo si no cumple ataque base', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                ataque_base: [{ Ataque_base: 3, Opcional: 0, Frase: 'Ataque base +3' }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ ataqueBase: 2 }),
        });

        expect(resultado.estado).toBe('blocked_failed');
        expect(resultado.razones).toEqual(['No cumple: Ataque base +3']);
    });

    it('un grupo de alternativas sin ninguna cumplida da sus frases unidas con «o»', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                caracteristica: [
                    { Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 13, Opcional: 1, Frase: 'Fuerza 13' },
                    { Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 13, Opcional: 1, Frase: 'Destreza 13' },
                ],
            },
        });
        const resultado = evaluarElegibilidadDote({ dote, contexto: crearContextoBase() });

        expect(resultado.estado).toBe('blocked_failed');
        expect(resultado.razones).toEqual(['No cumple: Fuerza 13 o Destreza 13']);
    });

    it('sin frase (una caché anterior) el motivo nombra el tipo', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dg: [{ Cantidad: 4, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ dgTotal: 1 }) });

        expect(resultado.razones).toEqual(['No cumple: Dg']);
    });

    it('salvacion_minimo se compara con la salvación base de clase, no con el total', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                salvacion_minimo: [{ Fortaleza: 2, Reflejos: 0, Voluntad: 0, Opcional: 0, Frase: 'Salvación base de Fortaleza +2' }],
            },
        });

        const sinBase = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ salvacionesBase: { fortaleza: 1, reflejos: 0, voluntad: 0 } }),
        });
        expect(sinBase.estado).toBe('blocked_failed');
        expect(sinBase.razones).toEqual(['No cumple: Salvación base de Fortaleza +2']);

        const conBase = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ salvacionesBase: { fortaleza: 2, reflejos: 0, voluntad: 0 } }),
        });
        expect(conBase.estado).toBe('eligible');
    });

    it('resuelve grupo opcional global entre familias distintas', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                lanzador_arcano: [{ Nivel: 5, Opcional: 1 }],
                lanzador_divino: [{ Nivel: 5, Opcional: 1 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                lanzador: { arcano: 0, divino: 5, psionico: 0 },
            }),
        });

        expect(resultado.estado).toBe('eligible');
    });

    it('Extra_comodin «elegir» exige la dote pedida con el mismo extra que se elige', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Dote_prerrequisito: 'Soltura con un arma',
                    Id_dote_prerrequisito: 4,
                    Id_extra: 0,
                    Extra: null,
                    Extra_comodin: 'elegir',
                    Opcional: 0,
                    Repetido: 0,
                    Frase: 'Soltura con un arma (el arma elegida)',
                }],
            },
        });
        const contexto = crearContextoBase({
            dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 33, extra: 'Lanza' }],
        });

        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 33, extraSeleccionado: 'Lanza' }).estado).toBe('eligible');
        const otraArma = evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 7, extraSeleccionado: 'Daga' });
        expect(otraArma.estado).toBe('blocked_failed');
        expect(otraArma.razones).toEqual(['No cumple: Soltura con un arma (el arma elegida)']);
    });

    it('Extra_comodin «cualquiera» vale con la dote pedida y cualquier extra', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Dote_prerrequisito: 'Soltura con un arma',
                    Id_dote_prerrequisito: 4,
                    Id_extra: 0,
                    Extra: null,
                    Extra_comodin: 'cualquiera',
                    Opcional: 0,
                    Repetido: 0,
                    Frase: 'Soltura con un arma (cualquier arma)',
                }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 12, extra: 'Alabarda' }] }),
            idExtraSeleccionado: 3,
            extraSeleccionado: 'Otra',
        });

        expect(resultado.estado).toBe('eligible');
    });

    it('el 0 sin marca de comodín (la dote pedida no admite extras) no exige el extra elegido', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Dote_prerrequisito: 'Ataque poderoso',
                    Id_dote_prerrequisito: 2,
                    Id_extra: 0,
                    Extra: null,
                    Extra_comodin: null,
                    Opcional: 0,
                    Repetido: 0,
                    Frase: 'Ataque poderoso',
                }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ dotes: [{ id: 2, nombre: 'Ataque poderoso', idExtra: 0, extra: '' }] }),
            idExtraSeleccionado: 33,
            extraSeleccionado: 'Lanza',
        });

        expect(resultado.estado).toBe('eligible');
    });

    it('un extra concreto exige ese extra', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Dote_prerrequisito: 'Soltura con un arma',
                    Id_dote_prerrequisito: 4,
                    Id_extra: 5,
                    Extra: 'Daga',
                    Extra_comodin: null,
                    Opcional: 0,
                    Repetido: 0,
                    Frase: 'Soltura con un arma (daga)',
                }],
            },
        });
        const conDaga = crearContextoBase({ dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 5, extra: 'Daga' }] });
        const conLanza = crearContextoBase({ dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 33, extra: 'Lanza' }] });

        expect(evaluarElegibilidadDote({ dote, contexto: conDaga }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto: conLanza }).estado).toBe('blocked_failed');
    });

    it('evalúa repetido para prerrequisito de dote', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Id_dote_prerrequisito: 4,
                    Id_extra: -1,
                    Repetido: 2,
                    Opcional: 0,
                }],
            },
        });

        const fallo = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dotes: [{
                    id: 4,
                    nombre: 'Soltura con un arma',
                    idExtra: -1,
                    extra: '',
                }],
            }),
        });
        expect(fallo.estado).toBe('blocked_failed');

        const ok = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dotes: [
                    { id: 4, nombre: 'Soltura con un arma', idExtra: -1, extra: '' },
                    { id: 4, nombre: 'Soltura con un arma', idExtra: -1, extra: '' },
                ],
            }),
        });
        expect(ok.estado).toBe('eligible');
    });

    it('conjuros_escuela cuenta conjuros accesibles efectivos y no solo conjuros seleccionados', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                conjuros_escuela: [{ Escuela: 'Nigromancia', Cantidad: 3 }],
            },
        });

        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                conjuros: [
                    { id: 1, nombre: 'Toque macabro', idEscuela: null, escuela: 'Nigromancia' },
                    { id: 2, nombre: 'Rayo debilitador', idEscuela: null, escuela: 'Nigromancia' },
                    { id: 3, nombre: 'Causar miedo', idEscuela: null, escuela: 'Nigromancia' },
                ],
                conjurosAccesibles: [],
            }),
        });

        expect(resultado.estado).toBe('blocked_failed');
    });

    it('conjuros_escuela exige la cantidad minima en la lista accesible efectiva', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                conjuros_escuela: [{ Escuela: 'Nigromancia', Cantidad: 3 }],
            },
        });

        const insuficiente = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                conjurosAccesibles: [
                    { id: 1, nombre: 'Toque macabro', idEscuela: null, escuela: 'Nigromancia' },
                    { id: 2, nombre: 'Rayo debilitador', idEscuela: null, escuela: 'Nigromancia' },
                ],
            }),
        });
        const suficiente = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                conjurosAccesibles: [
                    { id: 1, nombre: 'Toque macabro', idEscuela: null, escuela: 'Nigromancia' },
                    { id: 2, nombre: 'Rayo debilitador', idEscuela: null, escuela: 'Nigromancia' },
                    { id: 3, nombre: 'Causar miedo', idEscuela: null, escuela: 'Nigromancia' },
                ],
            }),
        });

        expect(insuficiente.estado).toBe('blocked_failed');
        expect(suficiente.estado).toBe('eligible');
    });

    it('poder_lanzar_conjuro vale con uno que puede lanzar o que ya conoce', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { poder_lanzar_conjuro: [{ Id_conjuro: 50, Conjuro: 'Detectar animales o plantas', Opcional: 0 }] },
        });
        const conjuro = { id: 50, nombre: 'Detectar animales o plantas', idEscuela: null, escuela: 'Adivinación' };
        const estado = (contexto: Partial<DoteEvaluacionContexto>) =>
            evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ conjuros: [], conjurosAccesibles: [], ...contexto }) }).estado;

        expect(estado({})).toBe('blocked_failed');
        expect(estado({ conjurosAccesibles: [conjuro] })).toBe('eligible');
        expect(estado({ conjuros: [conjuro] })).toBe('eligible');
    });

    it('subtipo, solo o como alternativa del tipo de criatura', () => {
        const pide = (Opcional: number) => ({ subtipo: [{ Id_subtipo: 4, Subtipo: 'Sangre dracónica', Opcional }] });
        const conSubtipos = (subtipos: Array<{ id: number; nombre: string; }>) => crearContextoBase({
            identidad: { razas: [], tiposCriatura: [{ id: 6, nombre: 'Humanoide' }], subtipos },
            tipoCriaturaId: 6,
            tipoCriaturaNombre: 'Humanoide',
        });
        const estado = (Prerrequisitos: Record<string, any>, contexto: DoteEvaluacionContexto) =>
            evaluarElegibilidadDote({ dote: crearDoteBase({ Prerrequisitos }), contexto }).estado;

        expect(estado(pide(0), conSubtipos([]))).toBe('blocked_failed');
        expect(estado(pide(0), conSubtipos([{ id: 4, nombre: 'Sangre dracónica' }]))).toBe('eligible');
        const oDragon = { ...pide(1), tipo_criatura: [{ Id_tipo_criatura: 8, Tipo_criatura: 'Dragón', Opcional: 1 }] };
        expect(estado(oDragon, conSubtipos([{ id: 4, nombre: 'Sangre dracónica' }]))).toBe('eligible');
        expect(estado(oDragon, conSubtipos([]))).toBe('blocked_failed');
    });

    it('id_extra negativo exige dote sin extra', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dote: [{
                    Id_dote_prerrequisito: 4,
                    Id_extra: -1,
                    Opcional: 0,
                }],
            },
        });

        const ok = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dotes: [{
                    id: 4,
                    nombre: 'Soltura con un arma',
                    idExtra: 0,
                    extra: '',
                }],
            }),
        });
        expect(ok.estado).toBe('eligible');

        const fallo = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dotes: [{
                    id: 4,
                    nombre: 'Soltura con un arma',
                    idExtra: 9,
                    extra: 'Lanza',
                }],
            }),
        });
        expect(fallo.estado).toBe('blocked_failed');
    });

    it('soporta alineamiento_requerido y alineamiento_prohibido, con el básico y no la combinación', () => {
        // Como los da la API: `Id_alineamiento` es la combinación de `alineamientos` (el LB «siempre», la 3).
        const dote = crearDoteBase({
            Prerrequisitos: {
                alineamiento_requerido: [{ Id_alineamiento: 3, Id_alineamiento_basico: 1, Alineamiento_basico: 'Legal bueno', Opcional: 0 }],
                alineamiento_prohibido: [{ Id_alineamiento: 25, Id_alineamiento_basico: 9, Alineamiento_basico: 'Caótico maligno', Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({ alineamiento: 'Legal bueno' }),
        });
        expect(resultado.estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ alineamiento: 'Legal maligno' }) }).estado).toBe('blocked_failed');
    });

    it('soporta competencia_armadura y competencia_grupo_arma', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                competencia_armadura: [{ Id_armadura: 2, Opcional: 0 }],
                competencia_grupo_arma: [{ Id_grupo: 7, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                competenciasArmaduras: [{ id: 2, nombre: 'Escudos' }],
                competenciasGrupoArmas: [{ id: 7, nombre: 'Armas exóticas' }],
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('soporta dg, nivel y nivel_max', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dg: [{ Cantidad: 4, Opcional: 0 }],
                nivel: [{ Nivel: 3, Opcional: 0 }],
                nivel_max: [{ Nivel: 5, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dgTotal: 4,
                nivelTotal: 5,
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('soporta dominio y tipo_criatura', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                dominio: [{ Id_dominio: 3, Opcional: 0 }],
                tipo_criatura: [{ Id_tipo: 1, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                dominios: [{ id: 3, nombre: 'Ley' }],
                tipoCriaturaId: 1,
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('soporta escuela_nivel y lanzar_conjuros_arcanos_nivel', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                escuela_nivel: [{ Id_escuela: 4, Nivel: 5, Opcional: 0 }],
                lanzar_conjuros_arcanos_nivel: [{ Nivel: 3, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                lanzador: { arcano: 6, divino: 0, psionico: 0 },
                escuelaEspecialista: { id: 4, nombre: 'Evocación', nivelArcano: 6 },
                nivelesConjuroMaximos: { arcano: 3, divino: 0 },
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('soporta tamano_maximo/tamano_minimo y tipo_dote', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                tamano_maximo: [{ Id_tamano: 5, Opcional: 0 }],
                tamano_minimo: [{ Id_tamano: 3, Opcional: 0 }],
                tipo_dote: [{ Id_tipo: 8, Opcional: 0 }],
                limite_tipo_dote: [{ Id_tipo: 9, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                tamanoId: 4,
                tiposDote: [{ id: 8, nombre: 'Metamágica' }],
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('limite_tipo_dote: ninguna otra dote de ese tipo; la que se mira no cuenta', () => {
        const dote = crearDoteBase({ Prerrequisitos: { limite_tipo_dote: [{ Id_tipo: 6, Tipo: 'Regional', Opcional: 0 }] } });
        const con = (tiposDote: Array<{ id: number; nombre: string; idDote?: number; }>) => evaluarElegibilidadDote({
            dote, contexto: crearContextoBase({ tiposDote }),
        }).estado;
        expect(con([])).toBe('eligible');
        expect(con([{ id: 6, nombre: 'Regional', idDote: dote.Id }])).toBe('eligible');
        expect(con([{ id: 6, nombre: 'Regional', idDote: 90001 }])).toBe('blocked_failed');
    });

    it('region con raza: hacen falta las dos en la misma pareja', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                region: [
                    { Id_region: 7, Region: 'Aglarond', Id_raza: 3, Raza: 'Elfo', Opcional: 1 },
                    { Id_region: 8, Region: 'Luiren', Id_raza: 6, Raza: 'Mediano', Opcional: 1 },
                    { Id_region: 9, Region: 'Cormyr', Id_raza: null, Raza: null, Opcional: 1 },
                ],
            },
        });
        const base = crearContextoBase();
        const con = (id: number, nombre: string) => evaluarElegibilidadDote({
            dote,
            contexto: { ...base, region: { id, nombre }, identidad: { ...base.identidad, razas: [{ id: 3, nombre: 'Elfo' }] } },
        }).estado;
        expect(con(7, 'Aglarond')).toBe('eligible');
        expect(con(8, 'Luiren')).toBe('blocked_failed');
        expect(con(9, 'Cormyr')).toBe('eligible');
    });

    it('soporta clase_especial con Id_extra 0 como comodin', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                clase_especial: [{ Id_especial: 99, Id_extra: 0, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                claseas: [{ id: 99, nombre: 'Forma salvaje', idExtra: 3, extra: 'Lobo' }],
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('clase_especial sin Id_extra (null, antes el extra 0 «Nada») vale con cualquier extra', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                clase_especial: [{ Id_especial: 99, Id_extra: null, Extra: null, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                claseas: [{ id: 99, nombre: 'Forma salvaje', idExtra: 3, extra: 'Lobo' }],
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('competencia_arma con Arma_comodin «elegir» pide la competencia con el arma elegida como extra', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                competencia_arma: [{ Id_arma: 0, Arma: 'Elegir', Arma_comodin: 'elegir', Opcional: 0 }],
            },
        });
        const contexto = crearContextoBase({ competenciasArmas: [{ id: 17, nombre: 'Espada larga' }] });
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 17, extraSeleccionado: 'Espada larga' }).estado)
            .toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 18, extraSeleccionado: 'Hacha' }).estado)
            .toBe('blocked_failed');
    });

    it('F24: con un arma natural, competencia_arma «elegir» se cumple (toda criatura es competente con las suyas)', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                competencia_arma: [{ Id_arma: 0, Arma: 'Elegir', Arma_comodin: 'elegir', Opcional: 0 }],
            },
        });
        const contexto = crearContextoBase({ competenciasArmas: [] });
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 1, extraSeleccionado: 'Mordisco', extraArmaNatural: true }).estado)
            .toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 1, extraSeleccionado: 'Mordisco' }).estado)
            .toBe('blocked_failed');
    });

    it('F24: la dote pedida con el extra elegido casa solo con la de la misma familia (arma natural o arma)', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { dote: [{ Id_dote: 5, Dote: 'Soltura con un arma', Extra_comodin: 'elegir', Opcional: 0 }] },
        });
        const contexto = crearContextoBase({
            dotes: [{ id: 5, nombre: 'Soltura con un arma', idExtra: 1, extra: 'Mordisco', armaNatural: true }],
        });
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 1, extraSeleccionado: 'Mordisco', extraArmaNatural: true }).estado)
            .toBe('eligible');
        // El arma 1 del catálogo no es su mordisco.
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 1, extraSeleccionado: 'Daga' }).estado)
            .toBe('blocked_failed');
    });

    it('N3: manos_minimas con las manos de la raza (sin el dato, 2)', () => {
        const dote = crearDoteBase({ Prerrequisitos: { manos_minimas: [{ Cantidad: 3, Opcional: 0 }] } });
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ manos: 4 }) }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ manos: 2 }) }).estado).toBe('blocked_failed');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({}) }).estado).toBe('blocked_failed');
    });

    it('competencia_arma sin la marca de comodín no compara el nombre «Elegir»', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                competencia_arma: [{ Id_arma: 0, Arma: 'Elegir', Arma_comodin: null, Opcional: 0 }],
            },
        });
        const contexto = crearContextoBase({ competenciasArmas: [{ id: 17, nombre: 'Espada larga' }] });
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 17, extraSeleccionado: 'Espada larga' }).estado)
            .not.toBe('eligible');
    });

    it('region queda en unknown cuando no hay contexto suficiente', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                region: [{ Id_region: 2, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase(),
        });
        expect(resultado.estado).toBe('blocked_unknown');
    });

    it('region se valida por catalogo cuando solo hay nombre actual e id requerido', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                region: [{ Id_region: 2, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                region: { id: null, nombre: 'Costa de la espada' },
                catalogoRegiones: [{ id: 2, nombre: 'Costa de la espada' }],
            }),
        });
        expect(resultado.estado).toBe('eligible');
    });

    it('region con id actual 0 falla cuando la dote requiere una region concreta', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                region: [{ Id_region: 2, Opcional: 0 }],
            },
        });
        const resultado = evaluarElegibilidadDote({
            dote,
            contexto: crearContextoBase({
                region: { id: 0, nombre: 'Sin región' },
            }),
        });
        expect(resultado.estado).toBe('blocked_failed');
    });

    describe('aptitud_especial', () => {
        const alas = {
            Id_aptitud_especial: 10,
            Aptitud_especial: 'Alas',
            Raciales: [{ Id: 41, Nombre: 'Aspecto de dragón (Alas)' }],
            Especiales: [{ Id: 1631, Nombre: 'Alas' }, { Id: 1752, Nombre: 'Desarrollar alas' }],
            Plantillas: [], Dotes: [],
            Opcional: 0,
            Frase: 'Alas',
        };
        const armaDeAliento = {
            Id_aptitud_especial: 13,
            Aptitud_especial: 'Arma de aliento',
            Raciales: [{ Id: 74, Nombre: 'Arma de aliento (dragón azul)' }],
            Especiales: [{ Id: 2388, Nombre: 'Arma de aliento' }],
            Plantillas: [{ Id: 6, Nombre: 'Semidragón' }], Dotes: [],
            Opcional: 0,
            Frase: 'Arma de aliento',
        };
        const evaluar = (aptitud: Record<string, any>, contexto: Partial<DoteEvaluacionContexto>) => evaluarElegibilidadDote({
            dote: crearDoteBase({ Prerrequisitos: { aptitud_especial: [aptitud] } }),
            contexto: crearContextoBase(contexto),
        });

        it('se cumple con uno de los raciales que la otorgan', () => {
            expect(evaluar(alas, { raciales: [{ id: 41, nombre: 'Aspecto de dragón (Alas)' }] }).estado).toBe('eligible');
        });

        it('se cumple con uno de los especiales de clase que la otorgan', () => {
            const resultado = evaluar(alas, { claseas: [{ id: 1752, nombre: 'Desarrollar alas', idExtra: null, extra: '' }] });
            expect(resultado.estado).toBe('eligible');
        });

        it('se cumple con una de las plantillas que la otorgan', () => {
            expect(evaluar(armaDeAliento, { plantillas: [{ id: 6, nombre: 'Semidragón' }] }).estado).toBe('eligible');
        });

        it('se cumple con una de las dotes que la otorgan', () => {
            const conDote = { ...armaDeAliento, Dotes: [{ Id: 296, Nombre: 'Aliento dragonil' }] };
            const resultado = evaluar(conDote, { dotes: [{ id: 296, nombre: 'Aliento dragonil', idExtra: 0, extra: '' }] });
            expect(resultado.estado).toBe('eligible');
        });

        it('sin el id, se reconoce el racial por su nombre', () => {
            expect(evaluar(armaDeAliento, { raciales: [{ id: null, nombre: 'Arma de aliento (dragón azul)' }] }).estado).toBe('eligible');
        });

        it('no se cumple sin ninguno de los que la otorgan: «No cumple: {Frase}»', () => {
            const resultado = evaluar(alas, {
                raciales: [{ id: 74, nombre: 'Arma de aliento (dragón azul)' }],
                plantillas: [{ id: 6, nombre: 'Semidragón' }],
            });
            expect(resultado.estado).toBe('blocked_failed');
            expect(resultado.razones).toEqual(['No cumple: Alas']);
        });

        const ampliasZancadas = {
            Id_aptitud_especial: 14, Aptitud_especial: 'Amplias zancadas', Raciales: [], Especiales: [], Plantillas: [], Dotes: [],
            Opcional: 0, Frase: 'Amplias zancadas',
        };

        it('sin equivalencias la web no puede comprobarla: se deja elegir con un aviso', () => {
            const resultado = evaluar(ampliasZancadas, { raciales: [{ id: 41, nombre: 'Aspecto de dragón (Alas)' }] });
            expect(resultado.estado).toBe('eligible');
            expect(resultado.razones).toEqual([]);
            expect(resultado.advertencias).toEqual(['La web no puede comprobar este requisito: Amplias zancadas']);
        });

        it('el aviso acompaña a la dote aunque otro prerrequisito la bloquee', () => {
            const resultado = evaluarElegibilidadDote({
                dote: crearDoteBase({
                    Prerrequisitos: { aptitud_especial: [ampliasZancadas], ataque_base: [{ Ataque_base: 4, Opcional: 0, Frase: 'Ataque base +4' }] },
                }),
                contexto: crearContextoBase({ ataqueBase: 1 }),
            });
            expect(resultado.estado).toBe('blocked_failed');
            expect(resultado.razones).toEqual(['No cumple: Ataque base +4']);
            expect(resultado.advertencias).toEqual(['La web no puede comprobar este requisito: Amplias zancadas']);
        });

        it('en un grupo de alternativas, sin otra que se cumpla, avisa y deja elegir', () => {
            const resultado = evaluarElegibilidadDote({
                dote: crearDoteBase({
                    Prerrequisitos: { aptitud_especial: [{ ...alas, Opcional: 1 }, { ...ampliasZancadas, Opcional: 1 }] },
                }),
                contexto: crearContextoBase(),
            });
            expect(resultado.estado).toBe('eligible');
            expect(resultado.advertencias).toEqual(['La web no puede comprobar este requisito: Amplias zancadas']);
        });

        it('en un grupo de alternativas, si otra se cumple de verdad, no avisa', () => {
            const resultado = evaluarElegibilidadDote({
                dote: crearDoteBase({
                    Prerrequisitos: { aptitud_especial: [{ ...alas, Opcional: 1 }, { ...ampliasZancadas, Opcional: 1 }] },
                }),
                contexto: crearContextoBase({ raciales: [{ id: 41, nombre: 'Aspecto de dragón (Alas)' }] }),
            });
            expect(resultado.estado).toBe('eligible');
            expect(resultado.advertencias).toEqual([]);
        });

        it('como alternativa, basta con que se cumpla otra del grupo', () => {
            const resultado = evaluarElegibilidadDote({
                dote: crearDoteBase({
                    Prerrequisitos: {
                        aptitud_especial: [{ ...alas, Opcional: 1 }, { ...armaDeAliento, Opcional: 1 }],
                    },
                }),
                contexto: crearContextoBase({ plantillas: [{ id: 6, nombre: 'Semidragón' }] }),
            });
            expect(resultado.estado).toBe('eligible');
        });
    });

    describe('Magic of Incarnum', () => {
        const incarnum = { reserva: 2, nivelMoldeador: 4, fusiones: 3, vinculos: 1, chakrasVinculables: [34] };

        it('evalúa los prerrequisitos nuevos con la frase de la API', () => {
            const dote = crearDoteBase({
                Prerrequisitos: {
                    esencia_minima: [{ Cantidad: 1, Opcional: 0, Frase: 'Tener reserva de esencia' }],
                    vinculo_chakra: [{ Id_chakra: 42, Chakra: 'Corazón', Opcional: 0, Frase: 'Poder vincular fusiones al chakra Corazón' }],
                },
            });
            const resultado = evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ incarnum }) });
            expect(resultado.estado).toBe('blocked_failed');
            expect(resultado.razones).toEqual(['No cumple: Poder vincular fusiones al chakra Corazón']);
            expect(evaluarElegibilidadDote({
                dote,
                contexto: crearContextoBase({ incarnum: { ...incarnum, chakrasVinculables: [34, 42] } }),
            }).estado).toBe('eligible');
        });

        it('sin incarnum no se cumplen los que piden moldear, y sí `sin_esencia`', () => {
            const pide = crearDoteBase({ Prerrequisitos: { fusiones_minimas: [{ Cantidad: 1, Opcional: 0, Frase: 'Poder moldear fusiones' }] } });
            const prohibe = crearDoteBase({ Prerrequisitos: { sin_esencia: [{ Opcional: 0, Frase: 'No tener reserva de esencia' }] } });
            expect(evaluarElegibilidadDote({ dote: pide, contexto: crearContextoBase() }).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadDote({ dote: prohibe, contexto: crearContextoBase() }).estado).toBe('eligible');
        });

        it('la reserva psiónica y el nivel de poder psiónico también en las dotes', () => {
            const dote = crearDoteBase({ Prerrequisitos: {
                reserva_psionica: [{ Cantidad: 3, Opcional: 0, Frase: 'Reserva psiónica de 3 o más' }],
                lanzar_poder_psionico_nivel: [{ Nivel: 1, Opcional: 0, Frase: 'Manifestar poderes de nivel 1' }],
            } });
            expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ reservaPsionica: 3, nivelPoderPsionicoMaximo: 1 }) }).estado).toBe('eligible');
            expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ reservaPsionica: 2, nivelPoderPsionicoMaximo: 1 }) }).estado).toBe('blocked_failed');
        });

        it('Ataque múltiple pide tres armas naturales o más (Manual de monstruos, pág. 303)', () => {
            const ataqueMultiple = crearDoteBase({ Nombre: 'Ataque múltiple', Prerrequisitos: {
                armas_naturales: [{ Cantidad: 3, Opcional: 0, Frase: 'Tres armas naturales o más' }],
            } });
            expect(evaluarElegibilidadDote({ dote: ataqueMultiple, contexto: crearContextoBase({ armasNaturales: 3 }) }).estado).toBe('eligible');
            const elfo = evaluarElegibilidadDote({ dote: ataqueMultiple, contexto: crearContextoBase({ armasNaturales: 0 }) });
            expect(elfo.estado).toBe('blocked_failed');
            expect(elfo.razones.join(' ')).toContain('Tres armas naturales o más');
            expect(evaluarElegibilidadDote({ dote: ataqueMultiple, contexto: crearContextoBase() }).estado).toBe('blocked_failed');
        });

        it('las dotes de monstruo: vuelo, armadura natural, sortílega, ataque especial y trucos, con su mínimo y su frase', () => {
            const flotar = crearDoteBase({ Nombre: 'Flotar', Prerrequisitos: { volar: [{ Cantidad: 1, Opcional: 0, Frase: 'Velocidad de vuelo' }] } as any });
            expect(evaluarElegibilidadDote({ dote: flotar, contexto: crearContextoBase({ velocidadVuelo: 60 }) }).estado).toBe('eligible');
            const sinAlas = evaluarElegibilidadDote({ dote: flotar, contexto: crearContextoBase() });
            expect(sinAlas.estado).toBe('blocked_failed');
            expect(sinAlas.razones.join(' ')).toContain('Velocidad de vuelo');
            const armadura = crearDoteBase({ Prerrequisitos: { armadura_natural: [{ Cantidad: 1, Opcional: 0, Frase: 'Armadura natural +1' }] } as any });
            expect(evaluarElegibilidadDote({ dote: armadura, contexto: crearContextoBase({ armaduraNatural: 2 }) }).estado).toBe('eligible');
            expect(evaluarElegibilidadDote({ dote: armadura, contexto: crearContextoBase({ armaduraNatural: 0 }) }).estado).toBe('blocked_failed');
            const apresurar = crearDoteBase({ Prerrequisitos: { sortilega: [{ Nivel_lanzador: 10, Opcional: 0, Frase: 'Una aptitud sortílega a nivel de lanzador 10 o más' }] } as any });
            expect(evaluarElegibilidadDote({ dote: apresurar, contexto: crearContextoBase({ nivelLanzadorSortilegas: 12 }) }).estado).toBe('eligible');
            expect(evaluarElegibilidadDote({ dote: apresurar, contexto: crearContextoBase({ nivelLanzadorSortilegas: 6 }) }).estado).toBe('blocked_failed');
            const soltura = crearDoteBase({ Prerrequisitos: { ataque_especial: [{ Cantidad: 1, Opcional: 0, Frase: 'Un ataque especial' }] } as any });
            expect(evaluarElegibilidadDote({ dote: soltura, contexto: crearContextoBase({ ataquesEspeciales: 1 }) }).estado).toBe('eligible');
            expect(evaluarElegibilidadDote({ dote: soltura, contexto: crearContextoBase() }).estado).toBe('blocked_failed');
            // Un personaje no sabe trucos.
            const truco = crearDoteBase({ Prerrequisitos: { trucos: [{ Cantidad: 1, Opcional: 0, Frase: 'Conocer al menos 1 truco' }] } as any });
            expect(evaluarElegibilidadDote({ dote: truco, contexto: crearContextoBase({ trucosConocidos: 0 }) }).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadDote({ dote: truco, contexto: crearContextoBase({ trucosConocidos: 1 }) }).estado).toBe('eligible');
        });

        it('las claves que el contrato no recoge (`Minimo`, `nivel_lanzador`) no valen: el prerrequisito no se puede evaluar', () => {
            const flotar = crearDoteBase({ Prerrequisitos: { volar: [{ Minimo: 1, Opcional: 0, Frase: 'Velocidad de vuelo' }] } as any });
            expect(evaluarElegibilidadDote({ dote: flotar, contexto: crearContextoBase({ velocidadVuelo: 60 }) }).estado).toBe('blocked_unknown');
            const apresurar = crearDoteBase({ Prerrequisitos: { sortilega: [{ nivel_lanzador: 10, Opcional: 0, Frase: 'Una aptitud sortílega' }] } as any });
            expect(evaluarElegibilidadDote({ dote: apresurar, contexto: crearContextoBase({ nivelLanzadorSortilegas: 12 }) }).estado).toBe('blocked_unknown');
        });

        it('la característica con un máximo: entre `Cantidad` y `Maximo` (Truco adicional, Int 1 a 2)', () => {
            const dote = crearDoteBase({ Prerrequisitos: { caracteristica: [{ Id_caracteristica: 4, Caracteristica: 'Inteligencia', Cantidad: 1, Maximo: 2, Opcional: 0 }] } as any });
            const conInt = (Inteligencia: number) => crearContextoBase({ caracteristicas: { ...crearContextoBase().caracteristicas, Inteligencia } });
            expect(evaluarElegibilidadDote({ dote, contexto: conInt(2) }).estado).toBe('eligible');
            expect(evaluarElegibilidadDote({ dote, contexto: conInt(3) }).estado).toBe('blocked_failed');
            const sinTope = crearDoteBase({ Prerrequisitos: { caracteristica: [{ Id_caracteristica: 4, Cantidad: 1, Maximo: null, Opcional: 0 }] } as any });
            expect(evaluarElegibilidadDote({ dote: sinTope, contexto: conInt(18) }).estado).toBe('eligible');
        });

        it('una dote que «cuenta como» otra la sustituye en los prerrequisitos', () => {
            const catalogo: Record<number, Dote> = { 1087: crearDoteBase({ Id: 1087, Nombre: 'Dureza azur', Cuenta_como: [{ Id: 43, Nombre: 'Dureza' }] }) };
            const dotes = dotesConCuentaComo([{ id: 1087, nombre: 'Dureza azur', idExtra: 0, extra: '' }], (id) => catalogo[id]);
            expect(dotes.map((d) => d.nombre)).toEqual(['Dureza azur', 'Dureza']);
            const pideDureza = crearDoteBase({ Prerrequisitos: { dote: [{ Id_dote_prerrequisito: 43, Dote_prerrequisito: 'Dureza', Opcional: 0, Frase: 'Dureza' }] } });
            expect(evaluarElegibilidadDote({ dote: pideDureza, contexto: crearContextoBase({ dotes }) }).estado).toBe('eligible');
        });
    });

    it('la deidad tutelar (Bendecido por Tem-Et-Nu, Tormenta de arena, pág. 49): solo con esa deidad', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { deidad: [{ Id_deidad: 221, Deidad: 'Tem-Et-Nu', Opcional: 0, Frase: 'Deidad tutelar: Tem-Et-Nu' }] } as any,
        });
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ deidad: { id: 221, nombre: 'Tem-Et-Nu' } }) }).estado).toBe('eligible');
        const otra = evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ deidad: { id: 18, nombre: 'Pelor' } }) });
        expect(otra.estado).toBe('blocked_failed');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase() }).estado).toBe('blocked_failed');
    });
});

describe('dote-elegibilidad: la tanda 8a de las reglas épicas', () => {
    const metamagica = { id: 3, nombre: 'Metamágica' };

    it('«Cuatro dotes de tipo metamágica»: cuenta una por dote (Metamagia mejorada)', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { tipo_dote: [{ Id_tipo_dote: 3, Tipo_dote: 'Metamágica', Cantidad: 4, Opcional: 0, Frase: 'Cuatro dotes de tipo metamágica' }] } as any,
        });
        const con = (n: number) => crearContextoBase({ tiposDote: Array.from({ length: n }, () => metamagica) });
        expect(evaluarElegibilidadDote({ dote, contexto: con(4) }).estado).toBe('eligible');
        const tres = evaluarElegibilidadDote({ dote, contexto: con(3) });
        expect(tres.estado).toBe('blocked_failed');
        expect(tres.razones).toEqual(['No cumple: Cuatro dotes de tipo metamágica']);
        // Sin `Cantidad`, una.
        const una = crearDoteBase({ Prerrequisitos: { tipo_dote: [{ Id_tipo_dote: 3, Tipo_dote: 'Metamágica', Opcional: 0 }] } as any });
        expect(evaluarElegibilidadDote({ dote: una, contexto: con(1) }).estado).toBe('eligible');
    });

    it('«20 rangos en la habilidad elegida»: la elegida como extra o, sin elegir, cualquiera que llegue', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { habilidad: [{ Id_habilidad: 0, Habilidad: 'Elegir', Rangos: 20, Opcional: 0, Frase: '20 rangos en la habilidad elegida' }] } as any,
        });
        const habilidades = [
            { id: 5, nombre: 'Avistar', rangos: 20, idExtra: null, extra: '', idsExtras: [] },
            { id: 9, nombre: 'Escuchar', rangos: 8, idExtra: null, extra: '', idsExtras: [] },
        ];
        const contexto = crearContextoBase({ habilidades });
        expect(evaluarElegibilidadDote({ dote, contexto }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 5, extraSeleccionado: 'Avistar' }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto, idExtraSeleccionado: 9, extraSeleccionado: 'Escuchar' }).estado).toBe('blocked_failed');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ habilidades: [habilidades[1]] }) }).estado).toBe('blocked_failed');
    });

    it('un grado de un especial que se suma entre clases se cumple con el total', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { clase_especial: [{ Id_especial: 7, Clase_especial: 'Ataque furtivo', Id_extra: 60, Extra: '8d6', Opcional: 0, Frase: 'Ataque furtivo +8d6' }] } as any,
        });
        const claseas = [{ id: 7, nombre: 'Ataque furtivo', idExtra: 55, extra: '5d6' }];
        const grados = (total: number) => [{ idEspecial: 7, especial: 'Ataque furtivo', total, extra: `${total}d6`, origenes: [] }];
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ claseas, gradosSumados: grados(8) }) }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ claseas, gradosSumados: grados(7) }) }).estado).toBe('blocked_failed');
    });
});

describe('dote-elegibilidad: la tanda 8d de las reglas épicas', () => {
    it('un requisito que confirma el jugador o el máster cuenta como cumplido, con su aviso (Liderazgo épico)', () => {
        const dote = crearDoteBase({
            Prerrequisitos: { narrativo: [{ Texto: 'Puntuación de Liderazgo de 25 o más', Opcional: 0, Frase: 'Puntuación de Liderazgo de 25 o más' }] } as any,
        });
        const resultado = evaluarElegibilidadDote({ dote, contexto: crearContextoBase() });
        expect(resultado.estado).toBe('eligible');
        expect(resultado.advertencias).toContain('Requisito que confirma el jugador o el máster: Puntuación de Liderazgo de 25 o más');
    });
});

describe('dote-elegibilidad: la tanda 8e de las reglas épicas', () => {
    it('con los niveles de la clase alternativa se toma sin los demás prerrequisitos (Precisión asombrosa, explorador 11)', () => {
        const dote = crearDoteBase({
            Prerrequisitos: {
                caracteristica: [{ Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 99, Opcional: 0, Frase: 'Destreza 99' }],
                alternativa_clase: [{ Id_clase: 6, Clase: 'Explorador', Nivel: 11, Frase: 'O ser explorador de 11.º nivel, sin los demás prerrequisitos' }],
            } as any,
        });
        const base = crearContextoBase();
        const conOnce = evaluarElegibilidadDote({ dote, contexto: { ...base, nivelesClase: [{ id: 6, nombre: 'Explorador', nivel: 11 }] } });
        expect(conOnce.estado).toBe('eligible');
        const conDiez = evaluarElegibilidadDote({ dote, contexto: { ...base, nivelesClase: [{ id: 6, nombre: 'Explorador', nivel: 10 }] } });
        expect(conDiez.estado).toBe('blocked_failed');
        expect(conDiez.razones.join(' ')).not.toContain('explorador de 11');
    });

    it('la imposición de manos del paladín caído cumple la que pide Toque azur, sin sumarse (Cumple_como, H3 de la revisión)', () => {
        const toqueAzur = crearDoteBase({
            Prerrequisitos: { clase_especial: [{ Id_especial: 71, Clase_especial: 'Imposición de manos', Id_extra: 0, Opcional: 0 }] } as any,
        });
        const guardiaNegro = {
            Id: 34, Nombre: 'Guardia negro', Desglose_niveles: [],
            Segun_ex_clase: [{
                Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 3, Nivel: 1, Extra: { Id: 0, Nombre: '' },
                Especial: { Id: 900, Nombre: 'Imposición de manos (paladín caído)', Cumple_como: { Id: 71, Nombre: 'Imposición de manos' } },
            }],
        } as any;
        const suyas = [{ id: 900, nombre: 'Imposición de manos (paladín caído)', idExtra: null, extra: '' }];
        const claseas = conLasQueCumplenComo(suyas, [guardiaNegro]);
        expect(claseas.map((a) => a.id)).toEqual([900, 71]);
        expect(evaluarElegibilidadDote({ dote: toqueAzur, contexto: crearContextoBase({ claseas }) }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote: toqueAzur, contexto: crearContextoBase({ claseas: suyas }) }).estado).toBe('blocked_failed');
        // Por el nombre, si la ficha no guarda el id; y sin `Cumple_como` en el catálogo, nada más.
        expect(conLasQueCumplenComo([{ ...suyas[0], id: null }], [guardiaNegro]).map((a) => a.nombre))
            .toEqual(['Imposición de manos (paladín caído)', 'Imposición de manos']);
        expect(conLasQueCumplenComo(suyas, [{ ...guardiaNegro, Segun_ex_clase: [] }])).toEqual(suyas);
    });
});

describe('dote-elegibilidad: las dotes excluyentes (exclusiva; contenido de los manuales, lote 1)', () => {
    const FRASE = 'Solo una dote de Herencia planaria que no pida otra del grupo (las otras: Herencia de agua y Herencia de fuego)';
    const grupo = (dotes: Array<[number, string]>) => ({
        Id_grupo: 1, Grupo: 'Herencia planaria', Dotes: dotes.map(([Id_dote, Nombre]) => ({ Id_dote, Nombre })), Frase: FRASE,
    });
    const pide = (id: number, nombre: string) => ({ Id_dote_prerrequisito: id, Dote_prerrequisito: nombre, Id_extra: -1, Opcional: 0, Repetido: 1 });
    // Herencia de aire (1), de agua (2) y de fuego (3), en el mismo grupo; Aliento del aire (10) pide Herencia de aire.
    const herenciaDeAgua = crearDoteBase({ Id: 2, Nombre: 'Herencia de agua', Prerrequisitos: { exclusiva: [grupo([[1, 'Herencia de aire'], [3, 'Herencia de fuego']])] } as any });
    const tiene = (...dotes: Array<[number, string]>) => dotes.map(([id, nombre]) => ({ id, nombre, idExtra: 0, extra: '' }));

    it('con otra dote del grupo no se ofrece, con la frase de la API; sin ninguna, sí', () => {
        const conFuego = evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto: crearContextoBase({ dotes: tiene([3, 'Herencia de fuego']) }) });
        expect(conFuego.estado).toBe('blocked_failed');
        expect(conFuego.razones.join(' ')).toContain(FRASE);
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto: crearContextoBase({ dotes: tiene([7, 'Alerta']) }) }).estado).toBe('eligible');
    });

    it('sí, si la pide como prerrequisito: directa o encadenada (con el catálogo)', () => {
        const herenciaDeAire = crearDoteBase({ Id: 1, Nombre: 'Herencia de aire', Prerrequisitos: {} as any });
        const alientoDelAire = crearDoteBase({ Id: 10, Nombre: 'Aliento del aire', Prerrequisitos: { dote: [pide(1, 'Herencia de aire')] } as any });
        // Herencia mayor de agua (4) está en el grupo y pide Aliento del aire, que pide Herencia de aire.
        const herenciaMayor = crearDoteBase({
            Id: 4, Nombre: 'Herencia mayor de agua',
            Prerrequisitos: { dote: [pide(10, 'Aliento del aire')], exclusiva: [grupo([[1, 'Herencia de aire'], [3, 'Herencia de fuego']])] } as any,
        });
        const catalogo = new Map([[1, herenciaDeAire], [10, alientoDelAire], [4, herenciaMayor]]);
        const contexto = crearContextoBase({ dotes: tiene([1, 'Herencia de aire'], [10, 'Aliento del aire']) });
        expect(evaluarElegibilidadDote({ dote: herenciaMayor, contexto: { ...contexto, doteDelCatalogo: (id) => catalogo.get(id) } }).estado).toBe('eligible');
        // Sin el catálogo, la cadena no se puede seguir: solo cuentan las que pide directamente.
        expect(evaluarElegibilidadDote({ dote: herenciaMayor, contexto }).estado).toBe('blocked_failed');
        expect([...dotesPedidasEnCadena(herenciaMayor, (id) => catalogo.get(id))].sort()).toEqual([1, 10]);
        // Directa: la que pide Herencia de aire se ofrece con ella.
        const directa = crearDoteBase({ Id: 5, Nombre: 'Herencia de aire mejorada', Prerrequisitos: { dote: [pide(1, 'Herencia de aire')], exclusiva: [grupo([[1, 'Herencia de aire']])] } as any });
        expect(evaluarElegibilidadDote({ dote: directa, contexto: crearContextoBase({ dotes: tiene([1, 'Herencia de aire']) }) }).estado).toBe('eligible');
    });

    it('sí, si la que tiene pide esta (como la API, en los dos sentidos)', () => {
        const fuegoQuePideAgua = crearDoteBase({ Id: 3, Nombre: 'Herencia de fuego', Prerrequisitos: { dote: [pide(2, 'Herencia de agua')] } as any });
        const contexto = { ...crearContextoBase({ dotes: tiene([3, 'Herencia de fuego']) }), doteDelCatalogo: (id: number) => (id === 3 ? fuegoQuePideAgua : null) };
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto }).estado).toBe('eligible');
    });

    it('dos que piden la misma raíz van juntas: Herencia infernal, Poder infernal y Presencia infernal (C2)', () => {
        const grupoHerencia = (dotes: Array<[number, string]>) => ({ ...grupo(dotes), Grupo: 'Dotes de herencia' });
        const herenciaInfernal = crearDoteBase({ Id: 20, Nombre: 'Herencia infernal', Prerrequisitos: {} as any });
        const poder = crearDoteBase({ Id: 21, Nombre: 'Poder infernal', Prerrequisitos: { dote: [pide(20, 'Herencia infernal')] } as any });
        const presencia = crearDoteBase({
            Id: 22, Nombre: 'Presencia infernal',
            Prerrequisitos: { dote: [pide(20, 'Herencia infernal')], exclusiva: [grupoHerencia([[20, 'Herencia infernal'], [21, 'Poder infernal'], [23, 'Herencia feérica']])] } as any,
        });
        const catalogo = new Map([[20, herenciaInfernal], [21, poder], [22, presencia]]);
        const contexto = { ...crearContextoBase({ dotes: tiene([20, 'Herencia infernal'], [21, 'Poder infernal']) }), doteDelCatalogo: (id: number) => catalogo.get(id) };
        expect(evaluarElegibilidadDote({ dote: presencia, contexto }).estado).toBe('eligible');
        // Herencia feérica con Herencia de fuego: dos raíces, no.
        const feerica = crearDoteBase({ Id: 23, Nombre: 'Herencia feérica', Prerrequisitos: { exclusiva: [grupoHerencia([[3, 'Herencia de fuego']])] } as any });
        expect(evaluarElegibilidadDote({ dote: feerica, contexto: crearContextoBase({ dotes: tiene([3, 'Herencia de fuego']) }) }).estado).toBe('blocked_failed');
        expect([...raicesDelGrupo(new Set([20, 21, 22]), (id) => dotesPedidasEnCadena(catalogo.get(id)))]).toEqual([20]);
    });

    it('si ya tenía dos raíces (una ficha de antes), se ofrece la que no añade otra, como la API', () => {
        const fuego = crearDoteBase({ Id: 3, Nombre: 'Herencia de fuego', Prerrequisitos: {} as any });
        const aire = crearDoteBase({ Id: 1, Nombre: 'Herencia de aire', Prerrequisitos: {} as any });
        const fuegoMayor = crearDoteBase({
            Id: 6, Nombre: 'Herencia de fuego mayor',
            Prerrequisitos: { dote: [pide(3, 'Herencia de fuego')], exclusiva: [grupo([[1, 'Herencia de aire'], [3, 'Herencia de fuego']])] } as any,
        });
        const catalogo = new Map([[1, aire], [3, fuego]]);
        const contexto = { ...crearContextoBase({ dotes: tiene([1, 'Herencia de aire'], [3, 'Herencia de fuego']) }), doteDelCatalogo: (id: number) => catalogo.get(id) };
        expect(evaluarElegibilidadDote({ dote: fuegoMayor, contexto }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto }).estado).toBe('blocked_failed');
    });

    it('solo cuentan las de dotesParaExclusiva: vacía, no excluye (al volver a juzgar una que ya tiene)', () => {
        const contexto = crearContextoBase({ dotes: tiene([3, 'Herencia de fuego']) });
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto: { ...contexto, dotesParaExclusiva: [] } }).estado).toBe('eligible');
        // La que conserva sin sus prerrequisitos o mantiene como homebrew no va en la lista: no cuenta.
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto: { ...contexto, dotesParaExclusiva: [7] } }).estado).toBe('eligible');
        expect(evaluarElegibilidadDote({ dote: herenciaDeAgua, contexto: { ...contexto, dotes: [], dotesParaExclusiva: [3] } }).estado).toBe('blocked_failed');
    });

    it('la alternativa de clase salta los demás prerrequisitos, pero no las dotes excluyentes', () => {
        const dote = crearDoteBase({
            Id: 2, Nombre: 'Herencia de agua',
            Prerrequisitos: {
                caracteristica: [{ Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 99, Opcional: 0, Frase: 'Destreza 99' }],
                alternativa_clase: [{ Id_clase: 6, Clase: 'Explorador', Nivel: 11, Frase: 'O ser explorador de 11.º nivel, sin los demás prerrequisitos' }],
                exclusiva: [grupo([[3, 'Herencia de fuego']])],
            } as any,
        });
        const nivelesClase = [{ id: 6, nombre: 'Explorador', nivel: 11 }];
        expect(evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ nivelesClase }) }).estado).toBe('eligible');
        const conFuego = evaluarElegibilidadDote({ dote, contexto: crearContextoBase({ nivelesClase, dotes: tiene([3, 'Herencia de fuego']) }) });
        expect(conFuego.estado).toBe('blocked_failed');
        expect(conFuego.razones.join(' ')).toContain(FRASE);
        expect(conFuego.razones.join(' ')).not.toContain('Destreza 99');
    });
});

describe('cumpleArmasNaturalesDeLaDote (el compañero animal y Ataque múltiple)', () => {
    it('tres armas naturales o más; sin el prerrequisito, sí', () => {
        expect(cumpleArmasNaturalesDeLaDote(DOTE_ATAQUE_MULTIPLE, 3)).toBeTrue();
        expect(cumpleArmasNaturalesDeLaDote(DOTE_ATAQUE_MULTIPLE, 1)).toBeFalse();
        expect(cumpleArmasNaturalesDeLaDote({ ...DOTE_ATAQUE_MULTIPLE, Prerrequisitos: {} } as any, 0)).toBeTrue();
        expect(cumpleArmasNaturalesDeLaDote(null, 0)).toBeTrue();
    });

    it('un grupo «uno de estos»: basta con uno', () => {
        const dote = { ...DOTE_ATAQUE_MULTIPLE, Prerrequisitos: { armas_naturales: [{ Cantidad: 3, Opcional: 1 }, { Cantidad: 2, Opcional: 1 }] } } as any;
        expect(cumpleArmasNaturalesDeLaDote(dote, 2)).toBeTrue();
        expect(cumpleArmasNaturalesDeLaDote(dote, 1)).toBeFalse();
    });
});

describe('dote-elegibilidad: la dote épica como regla (reglas épicas, tanda 2)', () => {
    const epica = { Tipos: [{ Id: 5, Nombre: 'Épica', Usado: 1, Solo_epica: true }] } as any;
    const general = { Tipos: [{ Id: 1, Nombre: 'General', Usado: 1, Solo_epica: false }] } as any;
    const categorias = [
        { Categoria: { Id: 4, Nombre: 'Adulto' }, Orden: 7 },
        { Categoria: { Id: 6, Nombre: 'Viejo' }, Orden: 9 },
        { Categoria: { Id: 7, Nombre: 'Muy viejo' }, Orden: 10 },
    ];
    const dragon = (paso: number) => ({
        Dotes_epicas_sin_nivel_epico: false,
        Dotes_epicas_desde_categoria: { Id: 6, Nombre: 'Viejo' },
        Categorias_edad: categorias,
        Pasos_edad: [
            { Id: 40, Categoria: { Id: 4, Nombre: 'Adulto' }, Orden: 7 },
            { Id: 60, Categoria: { Id: 6, Nombre: 'Viejo' }, Orden: 9 },
            { Id: 70, Categoria: { Id: 7, Nombre: 'Muy viejo' }, Orden: 10 },
        ],
        Paso_edad: null,
        Categoria_edad: null,
        paso,
    } as any);

    it('una dote de un tipo Solo_epica es épica; las demás, no', () => {
        expect(esDoteSoloEpica(epica)).toBeTrue();
        expect(esDoteSoloEpica(general)).toBeFalse();
        expect(esDoteSoloEpica({ Tipos: [{ Id: 5, Nombre: 'Épica', Usado: 1 }] } as any)).toBeFalse();
        expect(esDoteSoloEpica(null)).toBeFalse();
    });

    it('fuera de un hueco de nivel épico, la dote épica se bloquea con su motivo; en él o con la raza exenta, no', () => {
        expect(motivoDoteEpicaFueraDeHueco(epica, false, false)).toBe(MOTIVO_DOTE_EPICA);
        expect(motivoDoteEpicaFueraDeHueco(epica, true, false)).toBeNull();
        expect(motivoDoteEpicaFueraDeHueco(epica, false, true)).toBeNull();
        expect(motivoDoteEpicaFueraDeHueco(general, false, false)).toBeNull();
    });

    it('los dragones, desde «Viejo» (Draconomicón, pág. 66); los dragones épicos, siempre (MNE, pág. 184)', () => {
        expect(razaTomaDotesEpicasSinNivelEpico(40, dragon(40))).toBeFalse();
        expect(razaTomaDotesEpicasSinNivelEpico(60, dragon(60))).toBeTrue();
        expect(razaTomaDotesEpicasSinNivelEpico(70, dragon(70))).toBeTrue();
        expect(razaTomaDotesEpicasSinNivelEpico(null, dragon(0))).toBeFalse();
        expect(razaTomaDotesEpicasSinNivelEpico(null, { Dotes_epicas_sin_nivel_epico: true } as any)).toBeTrue();
        // Cuenta también su raza base (la de una raza mutada).
        expect(razaTomaDotesEpicasSinNivelEpico(null, { Dotes_epicas_sin_nivel_epico: false } as any,
            { Dotes_epicas_sin_nivel_epico: true } as any)).toBeTrue();
        expect(razaTomaDotesEpicasSinNivelEpico(null, null, undefined)).toBeFalse();
    });

    it('los mapeadores leen Solo_epica de cada tipo y las dos columnas de la raza (sin ellas, falso y null)', () => {
        expect(normalizeDoteApi({ Id: 9, Nombre: 'Fortaleza épica', Tipos: [{ Id: 5, Nombre: 'Épica', Usado: 1, Solo_epica: true }] })
            .Tipos.map((t) => t.Solo_epica)).toEqual([true]);
        expect(normalizeDoteApi({ Id: 9, Nombre: 'Dureza', Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }] })
            .Tipos.map((t) => t.Solo_epica)).toEqual([false]);
        const raza = normalizarCamposCreacionRaza({ Dotes_epicas_desde_categoria: { Id: 6, Nombre: 'Viejo' }, Dotes_epicas_sin_nivel_epico: 1 });
        expect(raza.Dotes_epicas_desde_categoria).toEqual({ Id: 6, Nombre: 'Viejo' });
        expect(raza.Dotes_epicas_sin_nivel_epico).toBeTrue();
        const sin = normalizarCamposCreacionRaza({});
        expect(sin.Dotes_epicas_desde_categoria).toBeNull();
        expect(sin.Dotes_epicas_sin_nivel_epico).toBeFalse();
    });

    it('con la raza resuelta a su edad (Categoria_edad), vale su categoría', () => {
        const resuelta = { ...dragon(0), Categoria_edad: { Categoria: { Id: 7, Nombre: 'Muy viejo' }, Orden: 10 } } as any;
        expect(razaTomaDotesEpicasSinNivelEpico(null, resuelta)).toBeTrue();
    });
});

describe('dote-elegibilidad: la plantilla con su subtipo (Herencia humana)', () => {
    const cumple = (subtipo: string, plantillas: string[]) => evaluarElegibilidadDote({ dote: crearDoteBase({
        Prerrequisitos: { ...crearDoteBase().Prerrequisitos, plantilla: [{ Id_plantilla: 5, Plantilla: 'Semidragón', Id_subtipo: 3, Subtipo: 'Humano', Opcional: 0 }] } as any,
    }), contexto: crearContextoBase({
        identidad: { razas: [], tiposCriatura: [], subtipos: [{ id: subtipo === 'Humano' ? 3 : 4, nombre: subtipo }] },
        plantillas: plantillas.map((nombre) => ({ id: 5, nombre })),
    }) }).estado;

    it('pide las dos cosas', () => {
        expect(cumple('Humano', ['Semidragón'])).toBe('eligible');
        expect(cumple('Humano', [])).toBe('blocked_failed');
        expect(cumple('Elfo', ['Semidragón'])).toBe('blocked_failed');
    });

    describe('lo que pedían las dotes sin prerrequisitos guardados (API 1.85.0)', () => {
        const evaluar = (Prerrequisitos: Record<string, any[]>, parcial: Partial<DoteEvaluacionContexto> = {}) =>
            evaluarElegibilidadDote({ dote: crearDoteBase({ Prerrequisitos } as any), contexto: crearContextoBase(parcial) }).estado;
        const clase = (arcana: boolean, espontanea: boolean, lanzaConjuros = true) =>
            ({ arcana, divina: !arcana, lanzaSuNivelMaximo: false, espontanea, lanzaConjuros });

        it('la velocidad de nado y los dominios, sean cuales sean', () => {
            const nadar = { nadar: [{ Cantidad: 1, Opcional: 0, Frase: 'Velocidad de nado' }] };
            expect([evaluar(nadar), evaluar(nadar, { velocidadNado: 30 })]).toEqual(['blocked_failed', 'eligible']);
            const dos = { dominios_minimos: [{ Cantidad: 2, Opcional: 0, Frase: 'Acceso a 2 dominios' }] };
            const uno = [{ id: 3, nombre: 'Ley' }];
            expect([evaluar(dos), evaluar(dos, { dominios: uno }), evaluar(dos, { dominios: [...uno, { id: 15, nombre: 'Fuego' }] })])
                .toEqual(['blocked_failed', 'blocked_failed', 'eligible']);
        });

        it('un conjuro concreto como aptitud sortílega', () => {
            const oscuridad = { sortilega_conjuro: [{ Id_conjuro: 85, Conjuro: 'Oscuridad', Opcional: 0, Frase: 'Oscuridad como aptitud sortílega' }] };
            const con = (id: number) => ({ conjurosSortilegos: conjurosDeSortilegas([{ Conjuro: { Id: id } }, { Conjuro: null }]) });
            expect([evaluar(oscuridad), evaluar(oscuridad, con(24)), evaluar(oscuridad, con(85))]).toEqual(['blocked_failed', 'blocked_failed', 'eligible']);
        });

        it('preparar los conjuros o lanzarlos espontáneamente, con una clase que ya los lance', () => {
            const forma = (Forma: string, Tipo: string) => ({ forma_de_lanzar: [{ Forma, Tipo, Opcional: 0, Frase: 'La forma de lanzar' }] });
            const mago = { clasesLanzadoras: [clase(true, false)] };
            const hechicero = { clasesLanzadoras: [clase(true, true)] };
            const clerigo = { clasesLanzadoras: [clase(false, false)] };
            expect([mago, hechicero, clerigo, {}].map((c) => evaluar(forma('preparada', 'arcano'), c)))
                .toEqual(['eligible', 'blocked_failed', 'blocked_failed', 'blocked_failed']);
            expect([mago, hechicero, clerigo].map((c) => evaluar(forma('espontanea', 'cualquiera'), c)))
                .toEqual(['blocked_failed', 'eligible', 'blocked_failed']);
            expect(evaluar(forma('preparada', 'cualquiera'), { clasesLanzadoras: [clase(false, false, false)] }))
                .withContext('el paladín de 1.er nivel aún no lanza').toBe('blocked_failed');
            expect(evaluar(forma('a gritos', 'arcano'), mago)).toBe('blocked_unknown');
        });

        it('un rasgo racial concreto', () => {
            const krau = { racial: [{ Id_racial: 4873, Racial: 'Sigilo de poder: krau (magia)', Opcional: 0, Frase: 'Sigilo de poder: krau (magia)' }] };
            const con = (id: number) => ({ raciales: [{ id, nombre: 'Sigilo de poder' }] });
            expect([evaluar(krau), evaluar(krau, con(4871)), evaluar(krau, con(4873))]).toEqual(['blocked_failed', 'blocked_failed', 'eligible']);
        });

        it('manifestar poderes del nivel máximo de una clase', () => {
            const maximo = { lanzar_nivel_maximo: [{ Tipo: 'psionico', Opcional: 0, Frase: 'Manifestar poderes del nivel máximo de una clase' }] };
            expect([evaluar(maximo), evaluar(maximo, { manifiestaSuNivelMaximo: true })]).toEqual(['blocked_failed', 'eligible']);
            expect(evaluar(maximo, { clasesLanzadoras: [{ ...clase(true, false), lanzaSuNivelMaximo: true }] })).withContext('un mago no').toBe('blocked_failed');
        });

        it('ser licántropo', () => {
            const licantropo = { licantropo: [{ Opcional: 0, Frase: 'Ser licántropo' }] };
            expect([evaluar(licantropo), evaluar(licantropo, { esLicantropo: true })]).toEqual(['blocked_failed', 'eligible']);
        });

        it('una deidad tutelar, cualquiera', () => {
            const deidad = { deidad_patrona: [{ Opcional: 0, Frase: 'Tener una deidad tutelar' }] };
            expect([evaluar(deidad), evaluar(deidad, { deidad: { id: 18, nombre: 'Pelor' } })]).toEqual(['blocked_failed', 'eligible']);
        });

        it('ser mago especialista, de la escuela que pide o de cualquiera; quien no lo es no lo cumple', () => {
            const escuela = (Id_escuela: number, Escuela: string) => ({ escuela_nivel: [{ Id_escuela, Escuela, Nivel: 1, Opcional: 0, Frase: 'Mago especialista' }] });
            const ilusionista = { escuelaEspecialista: { id: 6, nombre: 'Ilusión', nivelArcano: 1 } };
            const generalista = { escuelaEspecialista: { id: null, nombre: '', nivelArcano: 1 } };
            expect([evaluar(escuela(0, 'Cualquiera'), ilusionista), evaluar(escuela(0, 'Cualquiera'), generalista)]).toEqual(['eligible', 'blocked_failed']);
            expect([evaluar(escuela(6, 'Ilusión'), ilusionista), evaluar(escuela(7, 'Nigromancia'), ilusionista), evaluar(escuela(6, 'Ilusión'), generalista)])
                .toEqual(['eligible', 'blocked_failed', 'blocked_failed']);
        });

        it('ser mago especialista en la escuela que se elige para la dote; sin elegirla aún, en cualquiera', () => {
            const dote = crearDoteBase({ Prerrequisitos: { escuela_nivel: [
                { Id_escuela: 0, Escuela: 'Elegir', Escuela_comodin: 'elegir', Nivel: 1, Opcional: 0, Frase: 'Mago especialista en la escuela elegida' },
            ] } as any });
            const con = (idExtraSeleccionado: number, id: number | null) => evaluarElegibilidadDote({
                dote, contexto: crearContextoBase({ escuelaEspecialista: { id, nombre: '', nivelArcano: 1 } }), idExtraSeleccionado,
            }).estado;
            expect([con(6, 6), con(7, 6), con(0, 6), con(0, null), con(6, null)])
                .toEqual(['eligible', 'blocked_failed', 'eligible', 'blocked_failed', 'blocked_failed']);
        });

        it('la misma raza en varios grupos: el gnomo, o las tres cosas', () => {
            const tuneles = {
                raza: [1, 2].map((Opcional) => ({ Id_raza: 4, Raza: 'Gnomo', Opcional, Frase: 'Gnomo' })),
                ataque_base: [{ Ataque_base: 4, Opcional: 1, Frase: 'Ataque base +4' }],
                caracteristica: [{ Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 13, Opcional: 2, Frase: 'Destreza 13' }],
            };
            const gnomo = buildIdentidadPrerrequisitos({ Id: 4, Nombre: 'Gnomo', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' } } as any, null, []);
            expect(evaluar(tuneles, { identidad: gnomo })).toBe('eligible');
            expect(evaluar(tuneles, { ataqueBase: 4 })).withContext('sin la destreza').toBe('blocked_failed');
            const agil = { Fuerza: 10, Destreza: 13, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 };
            expect(evaluar(tuneles, { ataqueBase: 4, caracteristicas: agil })).toBe('eligible');
        });
    });
});
