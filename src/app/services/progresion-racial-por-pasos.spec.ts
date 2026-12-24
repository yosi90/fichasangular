import { Clase } from '../interfaces/clase';
import { normalizeClase } from './clase.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import {
    dgsDeClase, esClasePorPasos, esNivelSinAvance, esPorPasosSinDg, hitosDotesProgresion, nivelesSinAvance, pasosDeClase, pasosQueTocan,
} from './utils/clase-niveles';
import {
    avisoRazaConClase, claseDeLaRaza, claseDeMonstruoDeLaRaza, ClaseDeMonstruo, claseObligada, ContextoClasesDeMonstruo, cuadranLosPasos, motivoClaseDeMonstruo,
} from './utils/clases-de-monstruo';
import {
    aumentosCaracteristicaPorProgresion, dgsTotales, nivelDeProgresion, nivelDeProgresionDeLaFicha, nivelEfectivoPersonaje, PartesNivelPersonaje,
} from './utils/nivel-personaje';
import { caracteristicasQueBajan, clasesQuePuedenPerder, fichaSinElNivel, loQueDabaElNivelSinRegistro } from './utils/perder-nivel';
import { esClaseCompatibleConRestringida } from './utils/clase-elegibilidad';
import { normalizeDoteApi } from './utils/dote-mapper';
import { normalizeRazaApi } from './utils/raza-mapper';
import { claveDelNivel, nivelesDePersonaje, recuentoPorNivelDePersonaje } from './utils/vuelta-a-la-vida';
import { claseDeMonstruoApi, ENGENDRO_VAMPIRICO, guerreroApi, razaDeMonstruoSobreApi } from 'src/testing/clases-de-monstruo-api';
import { CLASE_DROW_API, CLASE_DUERGAR_API, clasePorPasosApi, RAZA_DROW, RAZA_DUERGAR, razaPorPasosApi } from 'src/testing/progresion-por-pasos-api';

/*
 * La progresión racial por pasos (Complete Psionic, págs. 144 y 146; Underdark, págs. 220-221; contrato, RAZAS_MUTADAS.md):
 * la clase de la raza se toma justo en sus niveles de personaje y sus niveles sin DG no cuentan para las dotes por nivel,
 * los aumentos de característica ni los rangos máximos, pero sí para el NEP y los PX.
 */
const drow = normalizeClase(CLASE_DROW_API);
const duergar = normalizeClase(CLASE_DUERGAR_API);
const guerrero = normalizeClase(guerreroApi());
const engendro = normalizeClase(claseDeMonstruoApi(ENGENDRO_VAMPIRICO));
const catalogo = [drow, duergar, guerrero, engendro];

describe('progresión racial por pasos: la clase', () => {
    it('lee en qué nivel de personaje se toma cada nivel; en la caché, sin la clave, null', () => {
        expect(drow.Desglose_niveles.map((n) => n.Nivel_personaje)).toEqual([2, 4]);
        expect(guerrero.Desglose_niveles[0].Nivel_personaje).toBeNull();
        expect(pasosDeClase(drow)).toEqual([2, 4]);
        expect([drow, duergar, guerrero, engendro].map((c) => esClasePorPasos(c))).toEqual([true, true, false, false]);
        expect([1, 2, 3, 4, 5].map((nivel) => pasosQueTocan(drow, nivel))).toEqual([0, 1, 1, 2, 2]);
    });

    it('sus niveles sin DG no cuentan; uno con DG sí, y los de una clase de monstruo sin DG también', () => {
        expect(dgsDeClase(drow, 2)).toBe(0);
        expect(nivelesSinAvance([{ clase: guerrero, nivel: 3 }, { clase: drow, nivel: 1 }])).toBe(1);
        expect(nivelesSinAvance([{ clase: guerrero, nivel: 3 }, { clase: drow, nivel: 2 }])).toBe(2);
        expect(nivelesSinAvance([{ clase: engendro, nivel: 8 }])).toBe(0);
        const conDg = normalizeClase(clasePorPasosApi(913, RAZA_DROW, [2, 4], [2]));
        expect([1, 2].map((nivel) => esNivelSinAvance(conDg, nivel))).toEqual([true, false]);
        expect([drow, conDg, guerrero, engendro].map((c) => esPorPasosSinDg(c))).toEqual([true, false, false, false]);
    });

    it('las dotes por nivel, sin los pasos sin DG: el 5.º nivel de personaje del drow es su 3.º', () => {
        const hitos = (nivelGuerrero: number, pasos: number) =>
            hitosDotesProgresion({ dgsRaza: 0, dgsPlantillas: 0, clases: [{ clase: guerrero, nivel: nivelGuerrero }, { clase: drow, nivel: pasos }] });
        expect(hitos(2, 1)).toEqual([1]);
        expect(hitos(2, 2)).toEqual([1]);
        expect(hitos(3, 2)).toEqual([1, 3]);
        expect(hitos(6, 2)).toEqual([1, 3, 6]);
    });

    it('un paso con DG ocupa su nivel de personaje, no el último: guerrero 2 con un paso con DG en el 2.º tiene la dote del 3.º', () => {
        const conDg = normalizeClase(clasePorPasosApi(913, RAZA_DUERGAR, [2], [1]));
        expect(hitosDotesProgresion({ dgsRaza: 0, dgsPlantillas: 0, clases: [{ clase: guerrero, nivel: 2 }, { clase: conDg, nivel: 1 }] })).toEqual([1, 3]);
    });

    it('los aumentos y los rangos, sin los pasos sin DG; el NEP y el nivel de personaje, con ellos', () => {
        const partes = (nivelesClase: number, sinAvance: number): PartesNivelPersonaje =>
            ({ nivelesClase, dgsRaza: 0, dgsPlantillas: 0, ajusteRaza: 0, ajustePlantillas: 0, ajusteSubtipos: 0, nivelesSinAvance: sinAvance });
        expect(aumentosCaracteristicaPorProgresion(partes(5, 2))).toBe(0);
        expect(aumentosCaracteristicaPorProgresion(partes(6, 2))).toBe(1);
        expect(nivelDeProgresion(partes(6, 2))).toBe(4);
        expect(dgsTotales(partes(6, 2))).toBe(6);
        expect(nivelEfectivoPersonaje(partes(6, 2))).toBe(6);
        expect(nivelDeProgresionDeLaFicha({ Nivel_personaje: 6, desgloseClases: [{ Nombre: 'Guerrero', Nivel: 4 }, { Nombre: 'Drow', Nivel: 2 }] } as any,
            (e) => e.Nombre === 'Drow' ? drow : guerrero)).toBe(4);
    });
});

describe('progresión racial por pasos: qué clase se toma', () => {
    const contexto = (raza: { Id: number; Nombre: string; }, tomadas: Array<[ClaseDeMonstruo, number]>): ContextoClasesDeMonstruo =>
        ({ idRaza: raza.Id, nombreRaza: raza.Nombre, catalogo, tomadas: tomadas.map(([clase, nivel]) => ({ clase, nombre: clase.Nombre, nivel })) });

    it('es la única justo en sus pasos y no se puede en los demás', () => {
        expect(claseObligada(contexto(RAZA_DROW, []))).toBeNull();
        expect(motivoClaseDeMonstruo(guerrero, contexto(RAZA_DROW, []))).toBeNull();
        expect(motivoClaseDeMonstruo(drow, contexto(RAZA_DROW, []))).toBe('«Drow por pasos» se toma justo en los niveles de personaje 2.º y 4.º.');

        const enSuPaso = contexto(RAZA_DROW, [[guerrero, 1]]);
        expect(claseObligada(enSuPaso)?.clase.Id).toBe(911);
        expect(motivoClaseDeMonstruo(drow, enSuPaso)).toBeNull();
        expect(motivoClaseDeMonstruo(guerrero, enSuPaso))
            .toBe('El 2.º nivel de un personaje de la raza «Drow por pasos» es de su progresión racial, «Drow por pasos».');

        expect(claseObligada(contexto(RAZA_DROW, [[guerrero, 1], [drow, 1]]))).toBeNull();
        expect(motivoClaseDeMonstruo(drow, contexto(RAZA_DROW, [[guerrero, 1], [drow, 1]]))).not.toBeNull();
        expect(claseObligada(contexto(RAZA_DROW, [[guerrero, 2], [drow, 1]]))?.clase.Id).toBe(911);
        expect(claseObligada(contexto(RAZA_DROW, [[guerrero, 2], [drow, 2]]))).toBeNull();
        expect(motivoClaseDeMonstruo(duergar, contexto(RAZA_DUERGAR, []))).toBe('«Duérgar por pasos» se toma justo en el 2.º nivel de personaje.');
        expect(motivoClaseDeMonstruo(drow, contexto({ Id: 1, Nombre: 'Humano' }, []))).toContain('solo la puede tomar');
    });

    it('no es una clase de monstruo, y el aviso de la raza dice sus niveles', () => {
        expect(claseDeLaRaza(catalogo, RAZA_DROW.Id)?.Id).toBe(911);
        expect(claseDeMonstruoDeLaRaza(catalogo, RAZA_DROW.Id)).toBeNull();
        expect(claseDeMonstruoDeLaRaza(catalogo, 801)?.Id).toBe(901);
        expect(avisoRazaConClase(drow)).toBe('Su progresión racial, «Drow por pasos», se toma justo en los niveles de personaje 2.º y 4.º.');
    });

    it('cuadran sus pasos: ni uno de más ni uno saltado', () => {
        const cuadra = (nivelGuerrero: number, pasos: number) => cuadranLosPasos(contexto(RAZA_DROW, [[guerrero, nivelGuerrero], [drow, pasos]]));
        expect([cuadra(1, 0), cuadra(1, 1), cuadra(2, 1), cuadra(2, 2), cuadra(5, 2)]).toEqual([true, true, true, true, true]);
        expect([cuadra(2, 0), cuadra(1, 2), cuadra(3, 1)]).toEqual([false, false, false]);
    });

    describe('con una raza mutada sobre una base por pasos', () => {
        const mutada = (idRaza: number, tomadas: Array<[ClaseDeMonstruo, number]>): ContextoClasesDeMonstruo =>
            ({ ...contexto({ Id: idRaza, Nombre: 'Mutada' }, tomadas), idRazaBase: RAZA_DROW.Id });

        it('sin clase de monstruo, la progresión de su base sigue obligando en sus pasos', () => {
            const enSuPaso = mutada(700, [[guerrero, 1]]);
            expect(claseObligada(enSuPaso)?.clase.Id).toBe(911);
            expect(claseObligada(enSuPaso)?.motivo)
                .toBe('El 2.º nivel de un personaje de la raza «Drow por pasos» es de su progresión racial, «Drow por pasos».');
            expect(motivoClaseDeMonstruo(drow, enSuPaso)).toBeNull();
            expect(motivoClaseDeMonstruo(duergar, enSuPaso)).toContain('solo la puede tomar');
            expect(cuadranLosPasos(mutada(700, [[guerrero, 1], [drow, 1]]))).toBeTrue();
            expect(cuadranLosPasos(mutada(700, [[guerrero, 2]]))).toBeFalse();
        });

        it('con clase de monstruo, el paso puede ir atrasado pero no adelantado', () => {
            const cuadra = (nivelEngendro: number, pasos: number) => cuadranLosPasos(mutada(801, [[engendro, nivelEngendro], [drow, pasos]]));
            expect([cuadra(8, 0), cuadra(8, 1), cuadra(8, 2)]).toEqual([true, true, true]);
            expect(cuadra(1, 2)).toBeFalse();
            // Primero la clase de monstruo, que se termina antes que ninguna; después el paso se puede tomar, sin obligar.
            expect(claseObligada(mutada(801, []))?.clase.Id).toBe(901);
            expect(motivoClaseDeMonstruo(drow, mutada(801, [[engendro, 3]]))).toContain('Hay que terminar');
            const terminada = mutada(801, [[engendro, 8]]);
            expect(claseObligada(terminada)).toBeNull();
            expect([drow, guerrero].map((clase) => motivoClaseDeMonstruo(clase, terminada))).toEqual([null, null]);
            expect(motivoClaseDeMonstruo(drow, mutada(801, [[engendro, 8], [drow, 2]]))).toContain('se toma justo en');
        });
    });
});

describe('progresión racial por pasos: la creación', () => {
    function crear(raza: { Id: number; Nombre: string; }): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases(catalogo);
        expect(svc.seleccionarRaza(normalizeRazaApi(razaPorPasosApi(raza)))).toBeTrue();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        return svc;
    }

    /** Sube con la clase que toque (la obligada o el guerrero) hasta ese nivel; los puntos de habilidad y el tope de cada uno. */
    function subirHasta(svc: NuevoPersonajeService, nivel: number): Array<{ puntos: number; referencia: number; }> {
        return Array.from({ length: nivel }, () => {
            const clase: Clase = svc.claseObligadaActual()?.clase ?? guerrero;
            const resultado = svc.aplicarSiguienteNivelClase(clase);
            expect(resultado.aplicado).withContext(resultado.razon ?? '').toBeTrue();
            svc.registrarDotesPendientesPorProgresion(clase.Nombre);
            svc.registrarAumentosPendientesPorProgresion(clase.Nombre);
            const abierta = svc.iniciarDistribucionHabilidadesPorClase(clase);
            const { puntosTotales, nivelPersonajeReferencia } = svc.EstadoFlujo.habilidades;
            return abierta ? { puntos: puntosTotales, referencia: nivelPersonajeReferencia } : { puntos: 0, referencia: 0 };
        });
    }

    it('el drow de 6.º nivel: guerrero, paso, guerrero, paso, guerrero, guerrero; NEP 6 y lo demás como uno de 4.º', () => {
        const svc = crear(RAZA_DROW);
        const niveles = subirHasta(svc, 6);

        expect(svc.getOrdenNiveles().map((n) => n.idClase)).toEqual([9, 911, 9, 911, 9, 9]);
        expect(svc.PersonajeCreacion.NEP).toBe(6);
        expect(svc.PersonajeCreacion.Experiencia).toBe(15000);
        expect(svc.getDotesPendientes().filter((d) => d.fuente === 'nivel').map((d) => d.nivelProgresion)).toEqual([1, 3]);
        expect(svc.getAumentosCaracteristicaPendientes().length).toBe(1);
        // En los pasos, ni puntos de habilidad; en los demás, el tope de su nivel sin ellos.
        expect(niveles.map((n) => n.puntos > 0)).toEqual([true, false, true, false, true, true]);
        expect(niveles.filter((n) => n.puntos > 0).map((n) => n.referencia)).toEqual([1, 2, 3, 4]);
        expect(svc.pasosDelRepartoDeRangos().map((p) => p.nivelPersonaje)).toEqual([1, 1, 2, 2, 3, 4]);

        // 4 DG: el primero al máximo y tres tiradas.
        const tiradas = spyOn<any>(svc, 'randomInt').and.returnValue(5);
        expect(svc.calcularVidaFinalAleatoria().detalle.nivelesClase).toBe(4);
        expect(tiradas).toHaveBeenCalledTimes(3);
    });

    it('en el 1.er nivel elige cualquiera menos la suya; con 1 nivel no obliga', () => {
        const svc = crear(RAZA_DUERGAR);
        expect(svc.claseObligadaActual()).toBeNull();
        expect(svc.evaluarClaseParaSeleccion(duergar).estado).toBe('blocked_failed');
        subirHasta(svc, 1);
        expect(svc.claseObligadaActual()?.clase.Id).toBe(912);
        expect(svc.aplicarSiguienteNivelClase(guerrero).aplicado).toBeFalse();
        subirHasta(svc, 1);
        expect(svc.claseObligadaActual()).toBeNull();
        expect(svc.evaluarClaseParaSeleccion(guerrero).estado).toBe('eligible');
        expect(svc.claseDeRaza(RAZA_DUERGAR.Id)?.Id).toBe(912);
        expect(svc.claseDeMonstruoDeRaza(RAZA_DUERGAR.Id)).toBeNull();
    });

    it('sus niveles no cierran una clase de multiclase restringida; los de otra, sí', () => {
        const paladin = normalizeClase({ ...guerreroApi(20, 'Paladín'), Multiclase_restringida: true });
        const svc = crear(RAZA_DUERGAR);
        svc.setCatalogoClases([...catalogo, paladin]);
        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();
        expect(svc.aplicarSiguienteNivelClase(duergar).aplicado).toBeTrue();
        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        expect(svc.aplicarSiguienteNivelClase(paladin).aplicado).toBeTrue();
        expect(svc.aplicarSiguienteNivelClase(guerrero).aplicado).toBeTrue();
        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('blocked_failed');
        // La misma regla al leer una ficha y al volver a la vida.
        const contexto = { tiene: [20], clase: (id: number) => [...catalogo, paladin].find((c) => c.Id === id) };
        expect([912, 9].map((id) => esClaseCompatibleConRestringida(paladin, id, contexto))).toEqual([true, false]);
    });

    it('una raza mutada sobre su base: la creación ofrece la clase de la base en su paso', () => {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases(catalogo);
        const base = razaPorPasosApi(RAZA_DROW);
        const mutada = normalizeRazaApi(razaDeMonstruoSobreApi({ ...ENGENDRO_VAMPIRICO, mutacion: { Id: 700, Nombre: 'Mutada' } }, base, {}));
        expect(svc.seleccionarRaza(mutada, normalizeRazaApi(base))).toBeTrue();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 13, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        subirHasta(svc, 4);
        expect(svc.getOrdenNiveles().map((n) => n.idClase)).toEqual([9, 911, 9, 911]);
        expect(svc.cuadranLosPasosCon([{ idClase: 9, nivel: 2 }, { idClase: 911, nivel: 1 }])).toBeTrue();
        expect(svc.cuadranLosPasosCon([{ idClase: 9, nivel: 2 }])).toBeFalse();
    });

    it('perder un nivel sin saber el orden: solo la clase que deja cuadrados los pasos', () => {
        const svc = crear(RAZA_DROW);
        const pierde = (nivelGuerrero: number, pasos: number) => clasesQuePuedenPerder(svc,
            { colecciones: { clases: [{ idClase: 9, nivel: nivelGuerrero }, { idClase: 911, nivel: pasos }] } } as any).map((c) => c.id);
        expect(pierde(1, 1)).toEqual([911]);
        expect(pierde(2, 1)).toEqual([9]);
        expect(pierde(2, 2)).toEqual([911]);
        expect(pierde(3, 2)).toEqual([9]);
    });

    it('y el paso sin DG no se lleva incremento, dote, rangos ni PG', () => {
        const svc = crear(RAZA_DROW);
        const caracteristica = (valor: number) => ({ valor, minimo: 0, perdido: false });
        const nivel = (idClase: number, nivelClase: number) => ({ idClase, nivelClase, pg: null, elecciones: [], ordenConocido: false });
        const entrada: any = {
            personaje: { ataqueBase: '+4', puntosGolpe: 34 },
            caracteristicas: {
                fuerza: caracteristica(17), destreza: caracteristica(12), constitucion: caracteristica(13), inteligencia: caracteristica(10),
                sabiduria: caracteristica(11), carisma: caracteristica(9),
            },
            colecciones: { clases: [{ idClase: 9, nivel: 4 }, { idClase: 911, nivel: 1 }], habilidades: { base: [{ idHabilidad: 40, idExtra: 0, rangos: 7 }], custom: [] } },
            niveles: [nivel(9, 1), nivel(911, 1), nivel(9, 2), nivel(9, 3), nivel(9, 4)],
        };
        const pj: any = { Nivel_personaje: 5, desgloseClases: [{ Id: 9, Nombre: 'Guerrero', Nivel: 4 }, { Id: 911, Nombre: 'Drow por pasos', Nivel: 1 }] };
        expect(loQueDabaElNivelSinRegistro(svc, pj, entrada, 911)).toEqual({ incremento: false, dote: false });
        expect(loQueDabaElNivelSinRegistro(svc, pj, entrada, 9)).toEqual({ incremento: true, dote: false });

        const sinPaso = fichaSinElNivel({ entrada, indice: 1, clase: drow, caras: 8, dgsAntes: 4 });
        expect(sinPaso.quitado.incremento).toBeNull();
        expect(sinPaso.quitado.rangos).toEqual([]);
        expect(sinPaso.pg.despues).toBe(34);
        const sinGuerrero = fichaSinElNivel({ entrada, indice: 4, clase: guerrero, caras: 10, dgsAntes: 4 });
        expect(sinGuerrero.quitado.incremento).toBe(1);
        expect(sinGuerrero.quitado.rangos.length).toBe(1);
    });

    it('al perder un paso baja lo que su aptitud sumaba a la Constitución, con los PG de todos sus DG', () => {
        const api = clasePorPasosApi(914, RAZA_DROW, [2]);
        api['Desglose_niveles'][0].Especiales = [{ Especial: { Id: 70, Nombre: 'Aumento de Constitución', Modificadores: { Constitucion: 2 } }, Id_extra: 5, Extra: '+2' }];
        const caracteristica = (valor: number) => ({ valor, minimo: 0, perdido: false });
        const entrada: any = {
            personaje: { ataqueBase: '+1', puntosGolpe: 12 },
            caracteristicas: {
                fuerza: caracteristica(10), destreza: caracteristica(10), constitucion: caracteristica(14), inteligencia: caracteristica(10),
                sabiduria: caracteristica(10), carisma: caracteristica(10),
            },
            colecciones: { clases: [{ idClase: 9, nivel: 1 }, { idClase: 914, nivel: 1 }], especiales: [{ idEspecial: 70, idExtra: 5, idClase: 914 }] },
            niveles: [{ idClase: 9, nivelClase: 1, pg: { tirada: 10, maximo: true }, elecciones: [] },
                { idClase: 914, nivelClase: 1, pg: null, elecciones: [{ tipo: 'especial', idElemento: 70, idExtra: 5 }] }],
        };
        const { ficha, quitado, pg } = fichaSinElNivel({ entrada, indice: 1, clase: normalizeClase(api), caras: 4, dgsAntes: 1 });
        expect(ficha.caracteristicas.constitucion.valor).toBe(12);
        expect(quitado.deAptitudes).toEqual([{ idCaracteristica: 3, valor: 2 }]);
        expect(pg.despues).toBe(11);
    });

    it('una dote que pide la característica que daba el paso perdido se queda sin poder usar', () => {
        const api = clasePorPasosApi(914, RAZA_DROW, [2]);
        api['Desglose_niveles'][0].Especiales = [{ Especial: { Id: 70, Nombre: 'Aumento de Constitución', Modificadores: { Constitucion: 2 } }, Id_extra: 5, Extra: '+2' }];
        const conAumento = normalizeClase(api);
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases([conAumento, guerrero]);
        svc.seleccionarRaza(normalizeRazaApi(razaPorPasosApi(RAZA_DROW)));
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 10, Inteligencia: 10, Sabiduria: 11, Carisma: 9 });
        svc.aplicarSiguienteNivelClase(guerrero);
        const antes = svc.PersonajeCreacion.Constitucion;
        svc.aplicarSiguienteNivelClase(conAumento);
        const con = svc.PersonajeCreacion.Constitucion;
        expect(con).toBe(antes + 2);
        const pide = (id: number, cantidad: number) => normalizeDoteApi({
            Id: id, Nombre: `Dote ${id}`, Tipos: [{ Id: 1, Nombre: 'General' }], Modificadores: {},
            Prerrequisitos: { caracteristica: [{ Id_caracteristica: 3, Caracteristica: 'Constitucion', Cantidad: cantidad, Opcional: 0, Frase: `Constitución ${cantidad}` }] },
        });
        const dotes = [pide(61, con), pide(62, antes)];
        svc.setCatalogoDotes(dotes);
        dotes.forEach((Dote) => svc.PersonajeCreacion.DotesContextuales.push({ Dote, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote' } } as any));

        const caracteristicas = caracteristicasQueBajan({ incremento: null, deAptitudes: [{ idCaracteristica: 3, valor: 2 }] });
        expect(svc.dotesSinPrerrequisitosTrasPerder({ idClase: 914, caracteristicas }).map((d) => d.idDote)).toEqual([61]);
        expect(svc.PersonajeCreacion.Constitucion).toBe(con);
        // La del incremento y la de la aptitud, sumadas si son la misma.
        expect(caracteristicasQueBajan({ incremento: 3, deAptitudes: [{ idCaracteristica: 3, valor: 2 }, { idCaracteristica: 1, valor: 2 }] }))
            .toEqual([{ clave: 'Constitucion', menos: 3 }, { clave: 'Fuerza', menos: 2 }]);
    });

    it('al volver a contar sus niveles, el paso sin DG ni sube el nivel ni repite el incremento del anterior', () => {
        const niveles: any[] = [[9, 1], [911, 1], [9, 2], [911, 2], [9, 3], [9, 4]].map(([idClase, nivelClase]) => ({ idClase, nivelClase, elecciones: [] }));
        const porPaso = nivelesDePersonaje(niveles, (id) => catalogo.find((c) => c.Id === id), 0);
        expect(porPaso.map((n) => n.nivelPersonaje)).toEqual([1, 1, 2, 2, 3, 4]);
        const conUnPasoTras4 = nivelesDePersonaje([...niveles, { idClase: 911, nivelClase: 1, elecciones: [] }] as any, (id) => catalogo.find((c) => c.Id === id), 0);
        niveles[5].elecciones = [{ tipo: 'incremento', idElemento: 1, idExtra: 0, valor: 1 }];
        const recuento = recuentoPorNivelDePersonaje([...niveles, { idClase: 911, nivelClase: 1, elecciones: [] }] as any, conUnPasoTras4,
            new Map(conUnPasoTras4.map((n) => [claveDelNivel(n), n])));
        expect(recuento.incrementos).toEqual({ sobra: null, falta: null });
    });
});
