import { Dote } from 'src/app/interfaces/dote';
import { normalizeClase } from '../clase.service';
import { buildIdentidadPrerrequisitos } from './identidad-prerrequisitos';
import { DoteEvaluacionContexto, evaluarElegibilidadDote } from './dote-elegibilidad';
import {
    ClaseLanzadoraParaExtras,
    claveDeExtra,
    extrasDeClaseLanzadora,
    extrasDeCriaturaDeLaDote,
    familiaDeExtraDeCriatura,
    marcaDeEspacioDeConjuro,
    motivoSinExtrasDeCriatura,
    nivelMasAltoQueLanza,
    tipoDeLanzadorQuePide,
} from './dote-extras-de-criatura';
import { normalizeContexto, normalizeDoteApi } from './dote-mapper';
import { normalizarCamposCreacionRaza } from './raza-mapper';
import { nivelConjuroMaximoDeLaTabla, nivelConjuroMinimoDeLaTabla, nivelPoderMaximoDeLaTabla } from './reglas-magia';

// Las dotes de una clase lanzadora (reglas épicas, tanda 4; Guía del DM, págs. 209-210): Capacidad de conjuros mejorada
// y Conocimiento de conjuros, su extra, su prerrequisito `lanzar_nivel_maximo` y lo que lee la web del contrato.
describe('Las dotes de una clase lanzadora (reglas épicas, tanda 4)', () => {
    const dote = (extra: Record<string, unknown>): Dote => normalizeDoteApi({
        Id: 95, Nombre: 'Capacidad de conjuros mejorada', Extras_soportados: { Extra_clase_lanzadora: 1 },
        ...extra,
    });
    const ISC = dote({ Espacio_conjuro_adicional: true, Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'cualquiera', Opcional: 0, Frase: 'Lanzar conjuros del nivel máximo de una clase' }] } });
    const CC = dote({ Id: 96, Nombre: 'Conocimiento de conjuros', Conjuros_conocidos_adicionales: 2,
        Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'arcano', Opcional: 0, Frase: 'Lanzar conjuros del nivel máximo de una clase de conjuros arcanos' }] } });
    const MAGO: ClaseLanzadoraParaExtras = { Id: 9, Nombre: 'Mago', arcana: true, divina: false, nivelMaximo: 9, nivelMinimo: 0, lanzaSuNivelMaximo: true };
    const CLERIGO: ClaseLanzadoraParaExtras = { Id: 2, Nombre: 'Clérigo', arcana: false, divina: true, nivelMaximo: 9, nivelMinimo: 0, lanzaSuNivelMaximo: true };
    const EXPLORADOR: ClaseLanzadoraParaExtras = { Id: 6, Nombre: 'Explorador', arcana: false, divina: true, nivelMaximo: 4, nivelMinimo: 1, lanzaSuNivelMaximo: false };

    it('lee del contrato las banderas, los campos de la dote, el nivel del espacio y la dote de la raza por nivel de lanzador', () => {
        expect([ISC.Extras_soportados.Extra_clase_lanzadora, ISC.Espacio_conjuro_adicional, ISC.Conjuros_conocidos_adicionales])
            .toEqual([1, true, 0]);
        expect([CC.Espacio_conjuro_adicional, CC.Conjuros_conocidos_adicionales]).toEqual([false, 2]);
        expect((normalizeContexto({ Entidad: 'personaje', Id_extra: 8, Extra: 'Hechicero', Nivel_espacio_conjuro: 10 }) as any).Nivel_espacio_conjuro).toBe(10);
        expect('Nivel_espacio_conjuro' in normalizeContexto({ Entidad: 'personaje', Id_extra: 8, Nivel_espacio_conjuro: null })).toBeFalse();
        const raza = normalizarCamposCreacionRaza({ Dotes_por_nivel_lanzador: [
            { Dote: { Id: 95, Nombre: 'Capacidad de conjuros mejorada' }, Desde: 20, Cada: 3 }, { Dote: null, Desde: 1, Cada: 1 }] });
        expect(raza.Dotes_por_nivel_lanzador).toEqual([{ Dote: { Id: 95, Nombre: 'Capacidad de conjuros mejorada' }, Desde: 20, Cada: 3 }]);
        expect(normalizarCamposCreacionRaza({}).Dotes_por_nivel_lanzador).toEqual([]);
    });

    it('el extra: las clases que ya lanzan su nivel más alto (arcanas si la dote lo pide) y, con espacio, cada nivel hasta uno más', () => {
        expect(familiaDeExtraDeCriatura(ISC)).toBe('clase_lanzadora');
        expect([tipoDeLanzadorQuePide(ISC), tipoDeLanzadorQuePide(CC)]).toEqual([null, 'arcano']);
        const isc = extrasDeClaseLanzadora(ISC, [MAGO, CLERIGO, EXPLORADOR]);
        expect(isc.length).toBe(22);
        expect(isc[0]).toEqual({ Id: 2, Nombre: 'Clérigo', Nivel_espacio_conjuro: 0 });
        expect(isc[21]).toEqual({ Id: 9, Nombre: 'Mago', Nivel_espacio_conjuro: 10 });
        expect(extrasDeCriaturaDeLaDote(CC, { armasNaturales: [], ataquesEspeciales: [], sortilegas: [], clasesLanzadoras: [MAGO, CLERIGO] }))
            .toEqual([{ Id: 9, Nombre: 'Mago' }]);
        expect(extrasDeClaseLanzadora(CC, [CLERIGO, EXPLORADOR])).toEqual([]);
        expect(motivoSinExtrasDeCriatura(CC)).toBe('No lanza conjuros del nivel más alto de ninguna clase de conjuros arcanos.');
        expect(motivoSinExtrasDeCriatura(ISC)).toBe('No lanza conjuros del nivel más alto de ninguna clase.');
    });

    it('el espacio sube de escalón con los de sus otras Capacidad de conjuros mejorada, si la característica llega (C1)', () => {
        const niveles = (clase: ClaseLanzadoraParaExtras) => extrasDeClaseLanzadora(ISC, [clase]).map((e) => e.Nivel_espacio_conjuro);
        const mago = (puntuacion: number | null, espaciosElegidos: number[]) => ({ ...MAGO, puntuacion, espaciosElegidos });
        // Un mago con Int 40: la primera, hasta el 10.º; con ella, hasta el 11.º; con esa, hasta el 12.º.
        expect(nivelMasAltoQueLanza(mago(40, []))).toBe(9);
        expect(niveles(mago(40, [10])).slice(-1)[0]).toBe(11);
        expect(niveles(mago(40, [11, 10])).slice(-1)[0]).toBe(12);
        expect(niveles(mago(40, [10, 11, 12]))).toEqual(Array.from({ length: 14 }, (_v, n) => n));
        // Sin el 11.º, el 12.º no sube nada; y un espacio de nivel 3 no cuenta.
        expect(nivelMasAltoQueLanza(mago(40, [10, 12, 3]))).toBe(10);
        // Con Int 20 lanza el 10.º pero no el 11.º: no pasa del 11.º; con Int 19, del 10.º.
        expect(nivelMasAltoQueLanza(mago(20, [10, 11]))).toBe(10);
        expect(nivelMasAltoQueLanza(mago(19, [10]))).toBe(9);
        // Sin característica de lanzamiento en el catálogo, no se comprueba.
        expect(nivelMasAltoQueLanza(mago(null, [10]))).toBe(10);
    });

    it('el espacio empieza en el nivel más bajo de la clase: sin nivel 0 en el paladín (C2)', () => {
        const paladin: ClaseLanzadoraParaExtras = { Id: 7, Nombre: 'Paladín', arcana: false, divina: true, nivelMaximo: 4, nivelMinimo: 1, lanzaSuNivelMaximo: true };
        expect(extrasDeClaseLanzadora(ISC, [paladin]).map((e) => e.Nivel_espacio_conjuro)).toEqual([1, 2, 3, 4, 5]);
    });

    it('la clave del extra lleva el nivel del espacio, y el cuerpo de la dote guardada, su nivelEspacioConjuro', () => {
        expect([claveDeExtra(8, false), claveDeExtra(8, false, 10), claveDeExtra(8, false, 0)]).toEqual(['a:8', 'a:8:10', 'a:8:0']);
        expect(marcaDeEspacioDeConjuro({ Contexto: { Nivel_espacio_conjuro: 0 } })).toEqual({ nivelEspacioConjuro: 0 });
        expect(marcaDeEspacioDeConjuro({ Contexto: {} })).toEqual({});
    });

    it('lanzar_nivel_maximo: alguna clase que ya lanza su nivel más alto, del tipo que pida', () => {
        const contexto = (clasesLanzadoras: ClaseLanzadoraParaExtras[]): DoteEvaluacionContexto => ({
            identidad: buildIdentidadPrerrequisitos({ Id: 10, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' } } as any, null, []),
            caracteristicas: { Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 },
            ataqueBase: 0, nivelesClase: [], dotes: [], idiomas: [], habilidades: [], conjuros: [], competenciasArmas: [],
            lanzador: { arcano: 0, divino: 0, psionico: 0 }, salvacionesBase: { fortaleza: 0, reflejos: 0, voluntad: 0 },
            alineamiento: 'Neutral autentico', puedeSeleccionarCompanero: false, puedeSeleccionarFamiliar: false, clasesLanzadoras,
        });
        const evaluar = (d: Dote, clases: ClaseLanzadoraParaExtras[]) => evaluarElegibilidadDote({ dote: d, contexto: contexto(clases) });
        expect(evaluar(ISC, [CLERIGO]).estado).toBe('eligible');
        expect(evaluar(ISC, [EXPLORADOR])).toEqual({ estado: 'blocked_failed', razones: ['No cumple: Lanzar conjuros del nivel máximo de una clase'], advertencias: [] });
        expect(evaluar(CC, [CLERIGO]).estado).toBe('blocked_failed');
        expect(evaluar(CC, [MAGO]).estado).toBe('eligible');
        expect(evaluar(dote({ Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'de otra forma', Opcional: 0 }] } }), [MAGO]).estado).toBe('blocked_unknown');
    });

    it('el nivel más alto y el más bajo de la tabla de la clase', () => {
        const clase = (filas: Array<Record<string, number>>) => normalizeClase({ Id: 1, Nombre: 'Clase', Conjuros: {},
            Desglose_niveles: filas.map((Conjuros_diarios, i) => ({ Nivel: i + 1, Conjuros_diarios })) });
        const mago = clase([{ Nivel_0: 3, Nivel_1: 1, Nivel_2: -1 }, { Nivel_0: 4, Nivel_1: 2, Nivel_2: 0 }]);
        expect([nivelConjuroMaximoDeLaTabla(mago), nivelConjuroMinimoDeLaTabla(mago)]).toEqual([2, 0]);
        // El paladín: sin conjuros de nivel 0.
        const paladin = clase([{ Nivel_0: -1, Nivel_1: -1 }, { Nivel_0: -1, Nivel_1: 0, Nivel_2: -1 }, { Nivel_0: -1, Nivel_1: 1, Nivel_2: 0 }]);
        expect([nivelConjuroMaximoDeLaTabla(paladin), nivelConjuroMinimoDeLaTabla(paladin)]).toEqual([2, 1]);
        expect(nivelConjuroMaximoDeLaTabla(clase([{ Nivel_0: -1 }]))).toBe(-1);
        expect([nivelConjuroMaximoDeLaTabla(null), nivelConjuroMinimoDeLaTabla(null)]).toEqual([-1, -1]);
    });

    it('el nivel de poder más alto de la tabla de una clase psiónica', () => {
        const filas = [1, 3, 2].map((maximo, i) => ({ Nivel: i + 1, nivel_max_poder_accesible_nivel_lanzadorPsionico: maximo }));
        expect(nivelPoderMaximoDeLaTabla(normalizeClase({ Id: 1, Nombre: 'Clase', Conjuros: {}, Desglose_niveles: filas }))).toBe(3);
        expect(nivelPoderMaximoDeLaTabla(null)).toBe(-1);
    });
});
