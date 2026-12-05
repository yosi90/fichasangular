import { Clase } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { FormacionIncarnumDto, PersonajeIncarnum } from 'src/app/interfaces/incarnum';
import { fusionApi, moldeadoEncarnadoApi } from 'src/testing/incarnum';
import {
    aumentosMoldeadorPorClase,
    calcularIncarnumBorrador,
    capacidadBasica,
    chakrasAbiertos,
    chakrasDeSusClases,
    clasesObjetivoAumentoMoldeador,
    capacidadConTope,
    capacidadesDeFormacion,
    cumplePrerrequisitoIncarnum,
    vinculosALaVez,
    EntradaIncarnumBorrador,
    fusionesMoldeables,
    incarnumParaPrerrequisitos,
    validarFormacionIncarnum,
} from './incarnum';
import {
    normalizarCapacidadEsencia, normalizarClaseMoldeado, normalizarDoteIncarnum, normalizarEsenciaRasgo, normalizarFusion, normalizarSustitucionMoldeado,
} from './incarnum-mapper';

const TABLA = [
    { Capacidad: 1, Incremento_cada: null, Nivel_maximo: 5, Nivel_minimo: 1 },
    { Capacidad: 2, Incremento_cada: null, Nivel_maximo: 11, Nivel_minimo: 6 },
    { Capacidad: 3, Incremento_cada: null, Nivel_maximo: 17, Nivel_minimo: 12 },
    { Capacidad: 4, Incremento_cada: null, Nivel_maximo: 20, Nivel_minimo: 18 },
    { Capacidad: 7, Incremento_cada: 10, Nivel_maximo: null, Nivel_minimo: 51 },
].map(normalizarCapacidadEsencia);

function encarnado(): Clase {
    return { Id: 405, Nombre: 'Encarnado', Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi()) } as Clase;
}

function dote(id: number, nombre: string, incarnum: Record<string, unknown> | null, extras: Partial<Dote> = {}): Dote {
    return { Id: id, Nombre: nombre, Incarnum: normalizarDoteIncarnum(incarnum), Cuenta_como: [], ...extras } as Dote;
}

const DUREZA_AZUR = dote(1087, 'Dureza azur', { Esencia_reserva: 1, Receptaculo: true });
const ESENCIA_ADICIONAL = dote(1090, 'Esencia adicional', { Esencia_reserva: 1, Esencia_reserva_moldeador: 2 });
const CAPACIDAD_FUSION = dote(1102, 'Capacidad de fusión ampliada', { Capacidad: { Bono: 1, Ambito: 'fusiones', Tope_constitucion: true } });
const ABRIR_CHAKRA = dote(1116, 'Chakra menor abierto', { Abre_chakra: true }, {
    Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_chakra: 1 },
    Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Chakras: [{ Id: 37, Nombre: 'Brazos' }] },
} as Partial<Dote>);
const MOLDEAR_FUSION = dote(1123, 'Moldear fusión', { Divisor_nivel_moldeador: 2 }, {
    Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_fusion: 1 },
    Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Fusiones: [{ Id: 284, Nombre: 'Yelmo de cristal' }] },
} as Partial<Dote>);

function entrada(cambios: Partial<EntradaIncarnumBorrador> = {}): EntradaIncarnumBorrador {
    return {
        clases: [{ clase: encarnado(), nombre: 'Encarnado', nivel: 5 }],
        dotes: [{ dote: DUREZA_AZUR, idExtra: 0 }],
        raciales: [{ id: 224, nombre: 'Esencia (azurín)', esencia: { Reserva: 1, Receptaculo: false, Habilidades_por_fusiones: [] } }],
        especiales: [],
        puntuaciones: { fuerza: 10, destreza: 12, constitucion: 14, inteligencia: 10, sabiduria: 15, carisma: 13 },
        nivelPersonaje: 5,
        capacidad: TABLA,
        ...cambios,
    };
}

describe('incarnum (reglas de la creación)', () => {
    it('la capacidad básica sale de la tabla, también en el tramo épico sin tope', () => {
        expect(capacidadBasica(1, TABLA)).toBe(1);
        expect(capacidadBasica(6, TABLA)).toBe(2);
        expect(capacidadBasica(20, TABLA)).toBe(4);
        expect(capacidadBasica(51, TABLA)).toBe(7);
        expect(capacidadBasica(72, TABLA)).toBe(9);
        expect(capacidadBasica(5, [])).toBe(0);
    });

    it('el bloque del borrador: reserva con su desglose, fusiones a la vez, vínculos, chakras abiertos, capacidad y CD', () => {
        const bloque = calcularIncarnumBorrador(entrada())!;
        expect(bloque.reserva.total).toBe(7);
        expect(bloque.reserva.desglose).toEqual([
            { tipo: 'clase', origen: 'Encarnado', valor: 5 },
            { tipo: 'dote', origen: 'Dureza azur', valor: 1 },
            { tipo: 'racial', origen: 'Esencia (azurín)', valor: 1 },
        ]);
        const clase = bloque.clases[0];
        expect(clase.fusionesMaximas).toBe(4);
        expect(clase.vinculos).toBe(1);
        expect(clase.chakrasAbiertos.map((c) => c.nombre)).toEqual(['Corona', 'Pies', 'Manos']);
        expect(clase.capacidadFusiones).toBe(2);
        expect(clase.cd).toEqual({ base: 12, caracteristica: 'Sabiduría', modificador: 2 });
        expect(bloque.receptaculos).toEqual([{ tipo: 'dote', id: 1087, nombre: 'Dureza azur', capacidad: 1, esencia: 0 }]);
        expect(bloque.puedeMoldear).toBeTrue();
    });

    it('las fusiones a la vez no pasan de la Constitución − 10; sin clase moldeadora ni nada de incarnum, `null`', () => {
        expect(calcularIncarnumBorrador(entrada({ puntuaciones: { constitucion: 12, sabiduria: 10 } }))!.clases[0].fusionesMaximas).toBe(2);
        expect(calcularIncarnumBorrador(entrada({ clases: [], dotes: [], raciales: [] }))).toBeNull();
    });

    it('la esencia propia de una clase a su nivel suma a la reserva aunque no moldee (el campeón incandescente)', () => {
        const campeon = {
            Id: 793, Nombre: 'Campeón incandescente', Moldeado: null,
            Desglose_niveles: [1, 2, 3, 3, 4].map((esencia, i) => ({ Nivel: i + 1, Reserva_esencia: esencia })),
        } as unknown as Clase;
        const bloque = calcularIncarnumBorrador(entrada({ clases: [{ clase: campeon, nombre: 'Campeón incandescente', nivel: 4 }], dotes: [], raciales: [] }))!;
        expect(bloque.reserva).toEqual({ total: 3, desglose: [{ tipo: 'clase', origen: 'Campeón incandescente', valor: 3 }] });
        expect(bloque.clases).toEqual([]);
        expect(bloque.puedeMoldear).toBeFalse();
        // Con un nivel sin esencia propia (o sin tabla), nada.
        const sinEsencia = { ...campeon, Desglose_niveles: [{ Nivel: 1, Reserva_esencia: 0 }] } as unknown as Clase;
        expect(calcularIncarnumBorrador(entrada({ clases: [{ clase: sinEsencia, nombre: 'Campeón incandescente', nivel: 1 }], dotes: [], raciales: [] })))
            .toBeNull();
    });

    it('Esencia adicional suma más si ya moldea; las dotes de capacidad llevan el tope de la Constitución', () => {
        const bloque = calcularIncarnumBorrador(entrada({ dotes: [{ dote: ESENCIA_ADICIONAL, idExtra: 0 }, { dote: CAPACIDAD_FUSION, idExtra: 0 }] }))!;
        expect(bloque.reserva.desglose.find((p) => p.origen === 'Esencia adicional')?.valor).toBe(2);
        expect(bloque.capacidad.modificadores).toEqual([{ origen: 'Capacidad de fusión ampliada', ambito: 'fusiones', bono: 1, tope: 2 }]);
        const sinMoldear = calcularIncarnumBorrador(entrada({ clases: [], dotes: [{ dote: ESENCIA_ADICIONAL, idExtra: 0 }] }))!;
        expect(sinMoldear.reserva.desglose.find((p) => p.origen === 'Esencia adicional')?.valor).toBe(1);
    });

    it('las dotes de capacidad suben 1 sin pasar del modificador de Constitución (Magic of Incarnum, p. 38)', () => {
        expect([capacidadConTope(1, 1, 2), capacidadConTope(2, 1, 2), capacidadConTope(3, 1, null), capacidadConTope(4, 1, 2)]).toEqual([2, 2, 4, 4]);
        const mejorada = dote(1103, 'Capacidad de esencia mejorada', { Capacidad: { Bono: 1, Ambito: 'dotes', Tope_constitucion: true } });
        const conDotes = (constitucion: number) => calcularIncarnumBorrador(entrada({
            nivelPersonaje: 6, puntuaciones: { constitucion, sabiduria: 15 }, dotes: [{ dote: DUREZA_AZUR, idExtra: 0 }, { dote: mejorada, idExtra: 0 }],
        }))!.receptaculos[0].capacidad;
        expect(conDotes(16)).toBe(3);
        expect(conDotes(14)).toBe(2);
    });

    it('las reglas del máster (2026-10-29): CD de Moldear fusión, Moldeador muerto viviente, PG de las dotes, tótem y rilkan', () => {
        const moldear = dote(1123, 'Moldear fusión', { Divisor_nivel_moldeador: 2, Caracteristica_cd_fusion: { Id: 3, Nombre: 'Constitución' } }, {
            Extras_soportados: MOLDEAR_FUSION.Extras_soportados, Extras_disponibles: MOLDEAR_FUSION.Extras_disponibles,
        } as Partial<Dote>);
        const conMoldear = calcularIncarnumBorrador(entrada({ clases: [], nivelPersonaje: 6, dotes: [{ dote: moldear, idExtra: 284 }] }))!;
        expect(conMoldear.fusionesDeDotes[0].cd).toEqual({ base: 12, caracteristica: 'Constitución', modificador: 2 });
        // Moldeador muerto viviente: la Sabiduría (15) en lugar de la Constitución para las fusiones a la vez.
        const muerto = dote(1130, 'Moldeador muerto viviente', {
            Sustituye_caracteristica: { De: { Id: 3, Nombre: 'Constitución' }, Por: { Id: 5, Nombre: 'Sabiduría' } },
        });
        const sinCon = calcularIncarnumBorrador(entrada({ puntuaciones: { constitucion: 0, sabiduria: 15 }, dotes: [{ dote: muerto, idExtra: 0 }] }))!;
        expect([sinCon.clases[0].fusionesMaximas, sinCon.clases[0].caracteristicaFusiones]).toEqual([4, 'Sabiduría']);
        // Corazón de incarnum (PG = reserva, 7) y Cuerpo fortalecido por el incarnum (2 por cada dote de incarnum: 2).
        const tipoIncarnum = [{ Id: 37, Nombre: 'Incarnum', Usado: 1 }];
        const corazon = dote(1104, 'Corazón de incarnum', { Pg_por_esencia: 1 });
        const cuerpo = dote(1106, 'Cuerpo fortalecido por el incarnum', { Pg_por_dote: { Valor: 2, Tipo: { Id: 37, Nombre: 'Incarnum' } } });
        const dureza = { ...DUREZA_AZUR, Tipos: tipoIncarnum } as Dote;
        const pg = calcularIncarnumBorrador(entrada({ dotes: [{ dote: dureza, idExtra: 0 }, { dote: corazon, idExtra: 0 }, { dote: cuerpo, idExtra: 0 }] }))!;
        expect(pg.puntosGolpe).toEqual([
            { tipo: 'dote', origen: 'Corazón de incarnum', valor: 7 },
            { tipo: 'dote', origen: 'Cuerpo fortalecido por el incarnum', valor: 2 },
        ]);
        // El totemista de nivel 6: +1 al nivel de moldeador de la fusión vinculada al tótem.
        const totemista = { Id: 407, Nombre: 'Totemista', Moldeado: normalizarClaseMoldeado({
            ...moldeadoEncarnadoApi(), Nivel_moldeador_chakras: [{ Nivel: 6, Bonificador: 1, Chakra: { Id: 44, Nombre: 'Tótem' } }],
        }) } as Clase;
        const conTotem = calcularIncarnumBorrador(entrada({ clases: [{ clase: totemista, nombre: 'Totemista', nivel: 6 }], nivelPersonaje: 6 }))!;
        expect(conTotem.clases[0].nivelMoldeadorChakras).toEqual([jasmine.objectContaining({ nivelMoldeador: 7 })]);
        // El Saber racial del rilkan: +1 y +1 por cada 2 fusiones de la formación.
        const rilkan = { id: 228, nombre: 'Saber racial (rilkan)', esencia: normalizarEsenciaRasgo({
            Reserva: 0, Receptaculo: false, Habilidades_por_fusiones: [{ Habilidad: 'Saber', Ids_habilidad: [32, 33], Bono: 1, Fusiones_por_punto: 2 }],
        }) };
        const sinFormacion = calcularIncarnumBorrador(entrada({ clases: [], dotes: [], raciales: [rilkan] }))!;
        expect(sinFormacion.bonosHabilidad).toEqual([{ origen: 'Saber racial (rilkan)', habilidad: 'Saber', idsHabilidad: [32, 33], bono: 1, fusiones: 0 }]);
    });

    it('Chakra … abierto y Moldear fusión: el chakra y la fusión elegidos, con el nivel de moldeador de la dote', () => {
        const bloque = calcularIncarnumBorrador(entrada({
            clases: [],
            nivelPersonaje: 7,
            dotes: [{ dote: ABRIR_CHAKRA, idExtra: 37 }, { dote: MOLDEAR_FUSION, idExtra: 284 }],
        }))!;
        expect(bloque.chakrasDeDotes).toEqual([jasmine.objectContaining({ chakra: jasmine.objectContaining({ id: 37, nombre: 'Brazos' }) })]);
        expect(bloque.fusionesDeDotes[0]).toEqual(jasmine.objectContaining({ nivelMoldeador: 3 }));
        expect(bloque.puedeMoldear).toBeTrue();
    });

    it('los prerrequisitos de incarnum se miran con el bloque', () => {
        const numeros = incarnumParaPrerrequisitos(calcularIncarnumBorrador(entrada()));
        expect(numeros).toEqual({ reserva: 7, nivelMoldeador: 5, fusiones: 4, vinculos: 1, chakrasVinculables: [34, 35, 36] });
        expect(cumplePrerrequisitoIncarnum('esencia_minima', { Cantidad: 1 }, numeros, 0)).toBeTrue();
        expect(cumplePrerrequisitoIncarnum('esencia_minima', { Cantidad: 8 }, numeros, 0)).toBeFalse();
        expect(cumplePrerrequisitoIncarnum('sin_esencia', {}, numeros, 0)).toBeFalse();
        expect(cumplePrerrequisitoIncarnum('nivel_moldeador', { Nivel: 5 }, numeros, 0)).toBeTrue();
        expect(cumplePrerrequisitoIncarnum('fusiones_minimas', { Cantidad: 5 }, numeros, 0)).toBeFalse();
        expect(cumplePrerrequisitoIncarnum('vinculos_minimos', { Cantidad: 1 }, numeros, 0)).toBeTrue();
        expect(cumplePrerrequisitoIncarnum('vinculo_chakra', { Id_chakra: 42 }, numeros, 0)).toBeFalse();
        expect(cumplePrerrequisitoIncarnum('vinculo_chakra', { Id_chakra: 34 }, numeros, 0)).toBeTrue();
        expect(cumplePrerrequisitoIncarnum('sin_lanzador_arcano', {}, numeros, 3)).toBeFalse();
        expect(cumplePrerrequisitoIncarnum('caracteristica', {}, numeros, 0)).toBeNull();
        expect(cumplePrerrequisitoIncarnum('sin_esencia', {}, incarnumParaPrerrequisitos(null), 0)).toBeTrue();
    });

    describe('las fusiones que puede moldear y la formación de partida', () => {
        const yelmo = normalizarFusion(fusionApi());
        const maligna = normalizarFusion(fusionApi({
            Id: 290, Nombre: 'Guanteletes de la Guerra de la Sangre',
            Descriptores: [{ Id: 9, Nombre: 'Maligno', Actitud: { Id: 5, Nombre: 'Maligno' } }],
            Chakras: [{ Id: 36, Nombre: 'Manos', Ocupa: true, Vinculo: true }],
        }));
        const sandalias = normalizarFusion(fusionApi({ Id: 283, Nombre: 'Sandalias cerúleas', Descriptores: [], Chakras: [
            { Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true },
        ] }));
        const brazales = normalizarFusion(fusionApi({ Id: 270, Nombre: 'Brazales', Descriptores: [], Chakras: [
            { Id: 37, Nombre: 'Brazos', Ocupa: true, Vinculo: true },
        ] }));
        const fusiones = [yelmo, maligna, sandalias, brazales];
        const neutralBueno = { actitudes: [2, 4], descriptoresSinAlineamiento: [] };
        let bloque: PersonajeIncarnum;

        beforeEach(() => bloque = calcularIncarnumBorrador(entrada({ fusiones }))!);

        const formacion = (fusionesFormacion: FormacionIncarnumDto['fusiones'], receptaculos: FormacionIncarnumDto['receptaculos'] = []): FormacionIncarnumDto =>
            ({ fusiones: fusionesFormacion, receptaculos });

        it('el límite de alineamiento de la lista: fuera las de un descriptor que no comparte, salvo con una dote que lo permite', () => {
            expect(fusionesMoldeables(405, true, fusiones, neutralBueno).map((f) => f.Id)).toEqual([284, 283, 270]);
            expect(fusionesMoldeables(405, false, fusiones, neutralBueno).length).toBe(4);
            expect(fusionesMoldeables(405, true, fusiones, { actitudes: [2, 4], descriptoresSinAlineamiento: [9] }).length).toBe(4);
        });

        it('una formación válida no da fallo', () => {
            const valida = formacion([
                { idFusion: 284, idClase: 405, idChakra: 34, idChakraVinculo: 34, esencia: 2 },
                { idFusion: 283, idClase: 405, idChakra: 35, esencia: 1 },
            ], [{ tipo: 'dote', id: 1087, esencia: 1 }]);
            expect(validarFormacionIncarnum(valida, bloque, fusiones, neutralBueno)).toBeNull();
        });

        it('da los mismos códigos y campos que la API', () => {
            const codigo = (f: FormacionIncarnumDto) => validarFormacionIncarnum(f, bloque, fusiones, neutralBueno)?.code ?? null;
            const campo = (f: FormacionIncarnumDto) => validarFormacionIncarnum(f, bloque, fusiones, neutralBueno)?.field ?? null;
            expect(codigo(formacion([{ idFusion: 999, idClase: 405, idChakra: 34, esencia: 0 }]))).toBe('fusion_no_encontrada');
            expect(codigo(formacion([{ idFusion: 284, idClase: 405, idChakra: 34, esencia: 0 }, { idFusion: 284, idClase: 405, idChakra: 35, esencia: 0 }]))).toBe('fusion_repetida');
            expect(codigo(formacion([{ idFusion: 284, idClase: 406, idChakra: 34, esencia: 0 }]))).toBe('clase_sin_moldeado');
            expect(codigo(formacion([{ idFusion: 284, idChakra: 34, esencia: 0 }]))).toBe('fusion_fuera_de_lista');
            expect(codigo(formacion([{ idFusion: 290, idClase: 405, idChakra: 36, esencia: 0 }]))).toBe('fusion_no_alineada');
            expect(codigo(formacion([{ idFusion: 284, idClase: 405, idChakra: 35, esencia: 0 }]))).toBe('chakra_no_valido');
            expect(campo(formacion([{ idFusion: 284, idClase: 405, idChakra: 35, esencia: 0 }]))).toBe('incarnum.fusiones[0].idChakra');
            expect(codigo(formacion([{ idFusion: 270, idClase: 405, idChakra: 37, idChakraVinculo: 37, esencia: 0 }]))).toBe('chakra_cerrado');
            expect(codigo(formacion([
                { idFusion: 284, idClase: 405, idChakra: 34, idChakraVinculo: 34, esencia: 0 },
                { idFusion: 283, idClase: 405, idChakra: 35, idChakraVinculo: 35, esencia: 0 },
            ]))).toBe('demasiados_vinculos');
            expect(codigo(formacion([{ idFusion: 284, idClase: 405, idChakra: 34, esencia: 3 }]))).toBe('capacidad_superada');
            expect(codigo(formacion([], [{ tipo: 'dote', id: 1, esencia: 1 }]))).toBe('receptaculo_no_valido');
            expect(codigo(formacion([], [{ tipo: 'dote', id: 1087, esencia: 1 }, { tipo: 'dote', id: 1087, esencia: 0 }]))).toBe('receptaculo_repetido');
            expect(codigo(formacion([], [{ tipo: 'dote', id: 1087, esencia: 2 }]))).toBe('capacidad_superada');
        });

        it('más fusiones que las que deja la clase, y más esencia que la reserva', () => {
            const pocas = calcularIncarnumBorrador(entrada({ fusiones, puntuaciones: { constitucion: 11, sabiduria: 15 } }))!;
            expect(validarFormacionIncarnum(formacion([
                { idFusion: 284, idClase: 405, idChakra: 34, esencia: 0 },
                { idFusion: 283, idClase: 405, idChakra: 35, esencia: 0 },
            ]), pocas, fusiones, neutralBueno)?.code).toBe('demasiadas_fusiones');
            const sinReserva = { ...bloque, reserva: { total: 1, desglose: [] } };
            expect(validarFormacionIncarnum(formacion([
                { idFusion: 284, idClase: 405, idChakra: 34, esencia: 1 },
                { idFusion: 283, idClase: 405, idChakra: 35, esencia: 1 },
            ]), sinReserva, fusiones, neutralBueno)?.code).toBe('esencia_insuficiente');
        });

        it('la dote de capacidad de una sola fusión sube la de una fusión, no la de todas', () => {
            const conDote = calcularIncarnumBorrador(entrada({ fusiones, puntuaciones: { constitucion: 16, sabiduria: 15 }, dotes: [{ dote: CAPACIDAD_FUSION, idExtra: 0 }] }))!;
            const dos = [{ idClase: 405, esencia: 3 }, { idClase: 405, esencia: 3 }];
            expect(capacidadesDeFormacion(conDote, [{ idClase: 405, esencia: 3 }]).extra).toEqual([1]);
            expect(capacidadesDeFormacion(conDote, dos).extra).toBeNull();
            // Con Constitución 14 (+2), la dote no sube de 2 la capacidad del encarnado 5, que ya es 2.
            const con14 = calcularIncarnumBorrador(entrada({ fusiones, dotes: [{ dote: CAPACIDAD_FUSION, idExtra: 0 }] }))!;
            expect(capacidadesDeFormacion(con14, [{ idClase: 405, esencia: 3 }]).extra).toBeNull();
        });

        it('Chakra … abierto abre el chakra para los vínculos de la clase, y la fusión de Moldear fusión usa los de la clase', () => {
            // Decisión del 2026-10-29: la dote no da un vínculo más. Encarnado 5 (un vínculo) con Chakra menor abierto en los
            // brazos: vincula los brazos con el de la clase, pero entonces ya no la corona.
            const brazosAbiertos = calcularIncarnumBorrador(entrada({ fusiones, dotes: [{ dote: ABRIR_CHAKRA, idExtra: 37 }] }))!;
            expect(vinculosALaVez(brazosAbiertos)).toBe(1);
            expect(validarFormacionIncarnum(formacion([{ idFusion: 270, idClase: 405, idChakra: 37, idChakraVinculo: 37, esencia: 0 }]),
                brazosAbiertos, fusiones, neutralBueno)).toBeNull();
            expect(validarFormacionIncarnum(formacion([
                { idFusion: 270, idClase: 405, idChakra: 37, idChakraVinculo: 37, esencia: 0 },
                { idFusion: 284, idClase: 405, idChakra: 34, idChakraVinculo: 34, esencia: 0 },
            ]), brazosAbiertos, fusiones, neutralBueno)?.code).toBe('demasiados_vinculos');
            // Sin vínculos de clase, la dote deja vincular una fusión en su chakra.
            const guerrero = calcularIncarnumBorrador(entrada({ clases: [], fusiones, dotes: [{ dote: ABRIR_CHAKRA, idExtra: 37 }, { dote: MOLDEAR_FUSION, idExtra: 284 }] }))!;
            expect(vinculosALaVez(guerrero)).toBe(1);
            // Moldear fusión (Yelmo de cristal): se vincula a la corona con el vínculo del encarnado, si lo tiene libre.
            const conMoldear = calcularIncarnumBorrador(entrada({ fusiones, dotes: [{ dote: MOLDEAR_FUSION, idExtra: 284 }] }))!;
            expect(validarFormacionIncarnum(formacion([{ idFusion: 284, idChakra: 34, idChakraVinculo: 34, esencia: 0 }]), conMoldear, fusiones, neutralBueno)).toBeNull();
            expect(validarFormacionIncarnum(formacion([
                { idFusion: 283, idClase: 405, idChakra: 35, idChakraVinculo: 35, esencia: 0 },
                { idFusion: 284, idChakra: 34, idChakraVinculo: 34, esencia: 0 },
            ]), conMoldear, fusiones, neutralBueno)?.code).toBe('demasiados_vinculos');
        });

        it('Chakra doble (MoI pág. 38): dos fusiones moldeadas y vinculadas en el chakra, cada una con su vínculo', () => {
            const otrasSandalias = normalizarFusion(fusionApi({ Id: 285, Nombre: 'Sandalias de las nubes', Descriptores: [], Chakras: [
                { Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true },
            ] }));
            const todas = [...fusiones, otrasSandalias];
            const doble = dote(1110, 'Chakra doble', { Fusiones_en_chakra: 2 }, {
                Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_chakra: 1 },
                Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Chakras: [{ Id: 35, Nombre: 'Pies' }] },
            } as Partial<Dote>);
            const dos = formacion([
                { idFusion: 283, idClase: 405, idChakra: 35, esencia: 0 },
                { idFusion: 285, idClase: 405, idChakra: 35, esencia: 0 },
            ]);
            const sinDote = calcularIncarnumBorrador(entrada({ fusiones: todas }))!;
            expect(validarFormacionIncarnum(dos, sinDote, todas, neutralBueno)?.code).toBe('chakra_ocupado');
            const conDote = calcularIncarnumBorrador(entrada({ fusiones: todas, dotes: [{ dote: doble, idExtra: 35 }] }))!;
            expect(conDote.chakrasDobles).toEqual([{ chakra: jasmine.objectContaining({ id: 35 }), dote: { id: 1110, nombre: 'Chakra doble' }, fusiones: 2 }]);
            expect(validarFormacionIncarnum(dos, conDote, todas, neutralBueno)).toBeNull();
            // Cada vínculo gasta uno: el encarnado 5 tiene uno.
            const vinculadas = formacion(dos.fusiones.map((f) => ({ ...f, idChakraVinculo: 35 })));
            expect(validarFormacionIncarnum(vinculadas, conDote, todas, neutralBueno)?.code).toBe('demasiados_vinculos');
        });

        it('el doble vínculo del totemista 11 (MoI pág. 30): el tótem y su chakra a la vez, gastando dos vínculos', () => {
            const sandaliasTotem = normalizarFusion(fusionApi({ Id: 283, Nombre: 'Sandalias cerúleas', Descriptores: [], Clases: [{ Id: 407, Nombre: 'Totemista' }], Chakras: [
                { Id: 35, Nombre: 'Pies', Ocupa: true, Vinculo: true }, { Id: 44, Nombre: 'Tótem', Ocupa: false, Vinculo: true },
            ] }));
            const totemista = (nivelDoble: number) => ({ Id: 407, Nombre: 'Totemista', Moldeado: normalizarClaseMoldeado({
                ...moldeadoEncarnadoApi(),
                Niveles: [{ Nivel: 1, Fusiones: 4, Esencia: 5, Vinculos: 2 }],
                Chakras: [{ Id: 35, Nombre: 'Pies', Nivel: 1 }, { Id: 44, Nombre: 'Tótem', Nivel: 1 }],
                Capacidad: [{ Nivel: 1, Bonificador: 2, Chakra: { Id: 44, Nombre: 'Tótem' } }],
                Nivel_moldeador_chakras: [{ Nivel: 6, Bonificador: 1, Chakra: { Id: 44, Nombre: 'Tótem' } }],
                Doble_vinculo: [{ Nivel: nivelDoble, Chakra: { Id: 44, Nombre: 'Tótem' } }],
            }) } as Clase);
            const bloqueDe = (nivelDoble: number) => calcularIncarnumBorrador(entrada({
                clases: [{ clase: totemista(nivelDoble), nombre: 'Totemista', nivel: 11 }], nivelPersonaje: 11, fusiones: [sandaliasTotem],
            }))!;
            const doble = formacion([{ idFusion: 283, idClase: 407, idChakra: 35, idChakraVinculo: 44, idChakraSegundoVinculo: 35, esencia: 0 }]);
            const once = bloqueDe(11);
            expect(once.clases[0].chakrasDobleVinculo.map((c) => c.id)).toEqual([44]);
            expect(validarFormacionIncarnum(doble, once, [sandaliasTotem], neutralBueno)).toBeNull();
            // La capacidad y el nivel de moldeador, los mejores de los dos (los del tótem).
            const formada = calcularIncarnumBorrador(entrada({
                clases: [{ clase: totemista(11), nombre: 'Totemista', nivel: 11 }], nivelPersonaje: 11, fusiones: [sandaliasTotem], formacion: doble,
            }))!.formacion!.fusiones[0];
            expect([formada.vinculo?.id, formada.segundoVinculo?.id, formada.capacidad, formada.nivelMoldeador]).toEqual([44, 35, once.capacidad.basica + 2, 12]);
            // Sin el doble vínculo a su nivel, o con otro par, no.
            const fallo = (f: FormacionIncarnumDto, b: PersonajeIncarnum) => validarFormacionIncarnum(f, b, [sandaliasTotem], neutralBueno);
            expect([fallo(doble, bloqueDe(12))?.code, fallo(doble, bloqueDe(12))?.field]).toEqual(['vinculo_no_valido', 'incarnum.fusiones[0].idChakraSegundoVinculo']);
            expect(fallo(formacion([{ ...doble.fusiones[0], idChakraSegundoVinculo: 44 }]), once)?.code).toBe('vinculo_no_valido');
            // Gasta dos vínculos.
            const unVinculo = { ...once, clases: [{ ...once.clases[0], vinculos: 1 }] };
            expect(fallo(doble, unVinculo)?.code).toBe('demasiados_vinculos');
        });

        it('el moldeado de un nivel de sustitución (el monje skarn 10): la lista del nacido del alma y sus chakras', () => {
            const brazalesDelAlma = normalizarFusion(fusionApi({ Id: 291, Nombre: 'Brazales del alma', Descriptores: [], Clases: [{ Id: 406, Nombre: 'Nacido del alma' }],
                Chakras: [{ Id: 37, Nombre: 'Brazos', Ocupa: true, Vinculo: true }] }));
            const moldeado = normalizarSustitucionMoldeado({
                Lista: { Id: 406, Nombre: 'Nacido del alma' }, Divisor_nivel_moldeador: 2, Caracteristica_cd: { Id: 5, Nombre: 'Sabiduría' },
                Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' }, Limitado_por_alineamiento: false, Fusiones: 1, Esencia: 0, Vinculos: 1,
                Chakras: [{ Id: 37, Nombre: 'Brazos' }],
            })!;
            const brazalesEncarnado = { ...brazales, Clases: [{ Id: 405, Nombre: 'Encarnado' }] };
            const monje = { Id: 10, Nombre: 'Monje', Moldeado: null } as unknown as Clase;
            const bloque = calcularIncarnumBorrador(entrada({
                clases: [{ clase: monje, nombre: 'Monje', nivel: 10, moldeadoSustitucion: { moldeado, nivel: 10 } }],
                dotes: [], raciales: [], nivelPersonaje: 10, fusiones: [brazalesDelAlma, brazalesEncarnado],
            }))!;
            const clase = bloque.clases[0];
            expect([clase.lista, clase.nivelMoldeador, clase.fusionesMaximas, clase.vinculos, clase.chakrasAbiertos.map((c) => c.id), clase.cd?.caracteristica])
                .toEqual([{ id: 406, nombre: 'Nacido del alma' }, 5, 1, 1, [37], 'Sabiduría']);
            expect(fusionesMoldeables(clase.lista.id, clase.limitadoPorAlineamiento, [brazalesDelAlma, brazalesEncarnado], neutralBueno).map((f) => f.Id)).toEqual([291]);
            expect(validarFormacionIncarnum(formacion([{ idFusion: 291, idClase: 10, idChakra: 37, idChakraVinculo: 37, esencia: 0 }]),
                bloque, [brazalesDelAlma, brazalesEncarnado], neutralBueno)).toBeNull();
            expect(validarFormacionIncarnum(formacion([{ idFusion: 270, idClase: 10, idChakra: 37, esencia: 0 }]), bloque, [brazalesDelAlma, brazalesEncarnado], neutralBueno)?.mensaje)
                .toBe('Brazales no está en la lista de crisoles de almas de Nacido del alma.');
            // Sin el nivel de sustitución, el monje no moldea.
            expect(calcularIncarnumBorrador(entrada({ clases: [{ clase: monje, nombre: 'Monje', nivel: 10 }], dotes: [], raciales: [] }))).toBeNull();
        });
    });

    describe('los aumentos de clase moldeadora y los chakras que abren las clases (subtanda C)', () => {
        const AUMENTA_TABLA = { Id: 1, Nombre: 'Aumenta clase moldeadora', Sube_tabla: true, Fusiones_extra: 1, Vinculos_extra: 0 };
        const AUMENTA_NIVEL = { Id: 2, Nombre: 'Aumenta el nivel de moldeador', Sube_tabla: false, Fusiones_extra: 0, Vinculos_extra: 1 };
        const prestigio = { Id: 900, Nombre: 'Prestigio de prueba', Desglose_niveles: [
            { Nivel: 1, Aumentos_clase_moldeadora: [AUMENTA_TABLA] },
            { Nivel: 2, Aumentos_clase_moldeadora: [AUMENTA_NIVEL] },
        ], Chakras_abiertos: [{ Id: 37, Nombre: 'Brazos', Nombre_original: 'Arms', Traducido: true, Nivel: 2 }] } as unknown as Clase;
        const selecciones = [
            { idClaseAplicada: 900, nivelClaseAplicado: 1, idClaseObjetivo: 405 },
            { idClaseAplicada: 900, nivelClaseAplicado: 2, idClaseObjetivo: 405 },
        ];
        const conNivel = (nivelPrestigio: number) => [{ clase: encarnado(), nivel: 3 }, { clase: prestigio, nivel: nivelPrestigio }];
        const bloqueCon = (nivelPrestigio: number, sinMagia: Set<number> = new Set()) => {
            const clases = conNivel(nivelPrestigio);
            const aumentos = aumentosMoldeadorPorClase(selecciones, clases, sinMagia);
            return calcularIncarnumBorrador(entrada({
                clases: [
                    { clase: encarnado(), nombre: 'Encarnado', nivel: 3, aumentos: aumentos.get(405) },
                    { clase: prestigio, nombre: 'Prestigio de prueba', nivel: nivelPrestigio },
                ],
                chakrasDeClases: chakrasDeSusClases(clases, sinMagia),
                nivelPersonaje: 3 + nivelPrestigio,
            }))!;
        };

        it('suben la fila de la tabla y el nivel de moldeador; los chakras y la capacidad siguen con su nivel (D1, D4)', () => {
            const bloque = bloqueCon(2);
            const clase = bloque.clases[0];
            expect(clase).toEqual(jasmine.objectContaining({ nivel: 3, nivelTabla: 4, nivelMoldeador: 5, esencia: 4, vinculos: 2 }));
            // La fila 4 da 4 y el aumento 1 más; con Constitución 14, como mucho 4.
            expect(clase.fusionesTabla).toBe(5);
            expect(clase.fusionesMaximas).toBe(4);
            expect(clase.chakrasAbiertos.map((ch) => ch.nombre)).toEqual(['Corona']);
            expect(clase.capacidadFusiones).toBe(bloque.capacidad.basica + 1);
            expect(clase.aumentos.map((a) => [a.clase.nombre, a.nivel, a.subeTabla])).toEqual([['Prestigio de prueba', 1, true], ['Prestigio de prueba', 2, false]]);
            expect(incarnumParaPrerrequisitos(bloque).nivelMoldeador).toBe(5);
        });

        it('el chakra que abre una clase vale para los crisoles de todas, con sus vínculos (D5)', () => {
            const brazales = normalizarFusion(fusionApi({ Id: 270, Nombre: 'Brazales', Descriptores: [], Chakras: [
                { Id: 37, Nombre: 'Brazos', Ocupa: true, Vinculo: true },
            ] }));
            const neutralBueno = { actitudes: [2, 4], descriptoresSinAlineamiento: [] };
            const formacion: FormacionIncarnumDto = { fusiones: [{ idFusion: 270, idClase: 405, idChakra: 37, idChakraVinculo: 37, esencia: 0 }], receptaculos: [] };
            expect(validarFormacionIncarnum(formacion, bloqueCon(1), [brazales], neutralBueno)?.code).toBe('chakra_cerrado');
            const bloque = bloqueCon(2);
            expect(bloque.chakrasDeClases.map((d) => d.chakra.id)).toEqual([37]);
            expect(chakrasAbiertos(bloque).map((ch) => ch.id)).toEqual([34, 37]);
            expect(incarnumParaPrerrequisitos(bloque).chakrasVinculables).toContain(37);
            expect(validarFormacionIncarnum(formacion, bloque, [brazales], neutralBueno)).toBeNull();
        });

        it('no cuentan los de un nivel que aún no tiene ni los de una ex clase que pierde su magia', () => {
            expect(aumentosMoldeadorPorClase(selecciones, conNivel(1)).get(405)!.length).toBe(1);
            expect(chakrasDeSusClases(conNivel(1))).toEqual([]);
            expect(aumentosMoldeadorPorClase(selecciones, conNivel(2), new Set([900])).size).toBe(0);
            expect(bloqueCon(2, new Set([900])).clases[0]).toEqual(jasmine.objectContaining({ nivelTabla: 3, nivelMoldeador: 3, vinculos: 1 }));
            expect(bloqueCon(2, new Set([900])).chakrasDeClases).toEqual([]);
        });

        it('las clases que pueden recibirlo: las que moldean, nunca la propia (D2)', () => {
            const bloque = calcularIncarnumBorrador(entrada())!;
            expect(clasesObjetivoAumentoMoldeador(bloque, 900)).toEqual([{ id: 405, nombre: 'Encarnado' }]);
            expect(clasesObjetivoAumentoMoldeador(bloque, 405)).toEqual([]);
            expect(clasesObjetivoAumentoMoldeador(null, 900)).toEqual([]);
        });
    });

    describe('la lista de otra clase y la capacidad por nivel de clase (subtanda E)', () => {
        // El guerrero de las púas: moldea de la lista del nacido del alma, con su tabla (nivel 5: 1 crisol, 3 de esencia).
        const guerrero = {
            Id: 815, Nombre: 'Guerrero de las púas',
            Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi({
                Lista: { Id: 406, Nombre: 'Nacido del alma' }, Limitado_por_alineamiento: false,
                Caracteristica_cd: { Id: 3, Nombre: 'Constitución' }, Caracteristica_fusiones: { Id: 3, Nombre: 'Constitución' },
                Niveles: [1, 2, 3, 4, 5].map((n) => ({ Nivel: n, Fusiones: n >= 3 ? 1 : 0, Esencia: [0, 1, 2, 3, 3][n - 1], Vinculos: 0 })),
                Chakras: [{ Id: 37, Nombre: 'Brazos', Nivel: 7 }], Capacidad: [],
            })),
        } as unknown as Clase;
        const mejora = (nivelClase: number) => ({
            id: 15761, nombre: 'Mejora de las púas', nivelClase,
            esencia: normalizarEsenciaRasgo({ Reserva: 0, Receptaculo: true, Capacidad_divisor_nivel_clase: 2 }),
        });

        it('la lista es la de su `Moldeado.Lista`, con su propia tabla', () => {
            const bloque = calcularIncarnumBorrador(entrada({
                clases: [{ clase: guerrero, nombre: 'Guerrero de las púas', nivel: 5 }], dotes: [], raciales: [],
            }))!;
            const clase = bloque.clases[0];
            expect([clase.lista, clase.nivelMoldeador, clase.fusionesTabla, clase.esencia]).toEqual([{ id: 406, nombre: 'Nacido del alma' }, 5, 1, 3]);
            // De nivel 1 ya es clase moldeadora, con 0 crisoles (D21).
            const uno = calcularIncarnumBorrador(entrada({ clases: [{ clase: guerrero, nombre: 'Guerrero de las púas', nivel: 1 }], dotes: [], raciales: [] }))!;
            expect(clasesObjetivoAumentoMoldeador(uno, 900)).toEqual([{ id: 815, nombre: 'Guerrero de las púas' }]);
        });

        it('la Mejora de las púas admite la mitad de su nivel de clase, no la básica (D22)', () => {
            const capacidad = (nivelClase: number) => calcularIncarnumBorrador(entrada({
                clases: [{ clase: guerrero, nombre: 'Guerrero de las púas', nivel: 5 }], dotes: [], raciales: [], especiales: [mejora(nivelClase)],
                nivelPersonaje: 12,
            }))!.receptaculos.find((r) => r.id === 15761)!.capacidad;
            expect([capacidad(1), capacidad(2), capacidad(5), capacidad(10)]).toEqual([0, 1, 2, 5]);
            // Sin divisor, la básica (nivel de personaje 12: 3).
            const sinDivisor = { ...mejora(5), esencia: normalizarEsenciaRasgo({ Reserva: 0, Receptaculo: true }) };
            expect(calcularIncarnumBorrador(entrada({ clases: [], dotes: [], raciales: [], especiales: [sinDivisor], nivelPersonaje: 12 }))!
                .receptaculos[0].capacidad).toBe(3);
        });
    });
});
