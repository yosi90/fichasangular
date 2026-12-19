import { normalizeEspecial } from '../especial.service';
import { normalizeDeidad } from '../deidad.service';
import { extrasDeLaAptitudConSusReglas, extrasDeUnaEleccion, listadoConjurosClase, ordenarPorSusOrigenes } from './aptitudes-clase';
import { evaluarRequisitosDeSustitucion } from './niveles-sustitucion';
import { reglasSinLaAptitud } from './reciclaje-rasgos';
import { conLasQueCumplenComo } from './prerrequisitos-evaluacion';
import { conocidosDeMasPorNivel, conocidosQueFaltanEntre } from './reglas-magia';
import {
    ContextoDeRequisitosDeExtra,
    extraFijadoPorLaDeidad,
    frasesDeRequisitos,
    textoDeRequisitos,
    leerCumpleComo,
    leerEspontaneoCon,
    leerRequisitosDeExtra,
    motivosDelExtra,
    requisitosDelExtraDeDote,
} from './requisitos-de-extras';

/** Tanda 11 de las reglas épicas: la energía del clérigo y lo que pide cada extra (`requisitos-de-extras.ts`). */
describe('requisitos de los extras (tanda 11)', () => {
    const MALIGNO = 5;
    const BUENO = 4;
    const sinMaligno = {
        nivel_de_clase: [], clase_especial: [],
        actitud_prohibido: [{ Id_actitud: MALIGNO, Actitud: 'Maligno', Tambien_la_deidad: true, Opcional: 0, Frase: 'No maligno, ni de una deidad maligna' }],
    };
    const sinBueno = {
        nivel_de_clase: [], clase_especial: [],
        actitud_prohibido: [{ Id_actitud: BUENO, Actitud: 'Bueno', Tambien_la_deidad: true, Opcional: 0, Frase: 'No bueno, ni de una deidad buena' }],
    };
    const expulsar = normalizeEspecial({
        Id: 28, Nombre: 'Expulsar o reprender muertos vivientes',
        Extras: [
            { Id_extra: 501, Extra: 'Energía positiva', Orden: 1, Prerrequisitos: sinMaligno },
            { Id_extra: 502, Extra: 'Energía negativa', Orden: 2, Prerrequisitos: sinBueno },
        ],
    });
    const weeJas = normalizeDeidad({
        Id: 22, Nombre: 'Wee Jas', Alineamiento: { Id: 5, Id_basico: 2, Nombre: 'Legal neutral' },
        Extras_devotos: [{
            Especial: { Id: 28, Nombre: 'Expulsar o reprender muertos vivientes' }, Extra: { Id: 502, Nombre: 'Energía negativa' },
            Alineamiento: { Id: 2, Nombre: 'Legal neutral' }, Frase: 'Legal neutral: Expulsar o reprender muertos vivientes (Energía negativa)',
        }],
    });
    const contexto = (cambios: Partial<ContextoDeRequisitosDeExtra> = {}): ContextoDeRequisitosDeExtra => ({
        nivelesDeClase: [], aptitudes: [], idBasico: 0, idBasicoDeLaDeidad: 0, deidad: null, ...cambios,
    });
    const extrasPara = (ctx: ContextoDeRequisitosDeExtra) => extrasDeLaAptitudConSusReglas(expulsar,
        { idsYaTomados: () => [], requisitosDeLosExtras: () => ctx }, []).map((x) => x.nombre);

    it('lee los requisitos de cada extra, el cumple como con su extra, lo que fija la deidad y con qué es espontáneo', () => {
        expect(expulsar.Extras[0].Prerrequisitos?.actitud_prohibido[0].Tambien_la_deidad).toBeTrue();
        expect(frasesDeRequisitos(expulsar.Extras[1].Prerrequisitos)).toEqual(['No bueno, ni de una deidad buena']);
        expect(normalizeEspecial({ Id: 1, Extras: [{ Id_extra: 3, Extra: 'Otro' }] }).Extras[0].Prerrequisitos).toBeUndefined();
        expect(leerRequisitosDeExtra({ nivel_de_clase: [], clase_especial: [], actitud_prohibido: [] })).toBeNull();
        expect(leerCumpleComo({ Id: 28, Nombre: 'Expulsar', Extra: { Id: 502, Nombre: 'Energía negativa' } }))
            .toEqual({ Id: 28, Nombre: 'Expulsar', Extra: { Id: 502, Nombre: 'Energía negativa' } });
        expect(leerCumpleComo({ Id: 71, Nombre: 'Imposición de manos', Extra: null })).toEqual({ Id: 71, Nombre: 'Imposición de manos' });
        expect(weeJas.Extras_devotos?.[0].Alineamiento?.Nombre).toBe('Legal neutral');
        expect(leerEspontaneoCon([{ Especial: { Id: 28, Nombre: 'Expulsar' }, Extra: { Id: 501, Nombre: 'Energía positiva' }, Frase: 'Expulsar (Energía positiva)' }])
            .map((x) => x.Frase)).toEqual(['Expulsar (Energía positiva)']);
    });

    it('el clérigo canaliza la energía que le deja su alineamiento y el de su deidad (MJ, págs. 32-33)', () => {
        // Bueno: solo la positiva; maligno: solo la negativa; neutral de una deidad neutral (o sin ella): las dos.
        expect(extrasPara(contexto({ idBasico: 4 }))).toEqual(['Energía positiva']);
        expect(extrasPara(contexto({ idBasico: 6 }))).toEqual(['Energía negativa']);
        expect(extrasPara(contexto({ idBasico: 5 }))).toEqual(['Energía positiva', 'Energía negativa']);
        // El neutral de una deidad maligna, la negativa.
        expect(extrasPara(contexto({ idBasico: 5, idBasicoDeLaDeidad: 6 }))).toEqual(['Energía negativa']);
        expect(motivosDelExtra(28, 501, expulsar.Extras[0].Prerrequisitos, contexto({ idBasico: 6 })))
            .toEqual(['No cumple: No maligno, ni de una deidad maligna']);
        // Sin el contexto, no se mira (la API lo comprueba igual).
        expect(extrasDeLaAptitudConSusReglas(expulsar, { idsYaTomados: () => [] }, []).length).toBe(2);
    });

    it('la excepción de su deidad manda sobre la actitud: los legales neutrales de Wee Jas, la negativa', () => {
        const suyo = contexto({ idBasico: 2, idBasicoDeLaDeidad: 2, deidad: weeJas });
        expect(extraFijadoPorLaDeidad(suyo, 28)?.Extra.Nombre).toBe('Energía negativa');
        expect(extrasPara(suyo)).toEqual(['Energía negativa']);
        expect(motivosDelExtra(28, 501, expulsar.Extras[0].Prerrequisitos, suyo))
            .toEqual(['Los devotos de Wee Jas con su alineamiento eligen Energía negativa']);
        // Otro alineamiento de sus devotos, sin excepción.
        expect(extraFijadoPorLaDeidad({ ...suyo, idBasico: 1 }, 28)).toBeNull();
    });

    it('lo que pide un extra: niveles de clase y otra aptitud con su extra, con sus alternativas', () => {
        const donDivino = { nivel_de_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel: 1, Opcional: 0, Frase: 'Clérigo de nivel 1' }], clase_especial: [], actitud_prohibido: [] };
        expect(motivosDelExtra(0, 585, donDivino, contexto({ nivelesDeClase: [{ id: 4, nombre: 'Clérigo', nivel: 7 }] }))).toEqual([]);
        expect(motivosDelExtra(0, 585, donDivino, contexto({ nivelesDeClase: [{ id: 5, nombre: 'Druida', nivel: 7 }] }))).toEqual(['No cumple: Clérigo de nivel 1']);
        const conEnergia = {
            nivel_de_clase: [], actitud_prohibido: [],
            clase_especial: [
                { Id_especial: 28, Especial: 'Expulsar', Id_extra: 502, Extra: 'Energía negativa', Opcional: 1, Frase: 'Expulsar (energía negativa)' },
                { Id_especial: 30, Especial: 'Otra', Id_extra: 0, Extra: null, Opcional: 1, Frase: 'Otra' },
            ],
        };
        expect(motivosDelExtra(0, 9, conEnergia, contexto({ aptitudes: [{ id: 28, idExtra: 502 }] }))).toEqual([]);
        expect(motivosDelExtra(0, 9, conEnergia, contexto({ aptitudes: [{ id: 30, idExtra: null }] }))).toEqual([]);
        expect(motivosDelExtra(0, 9, conEnergia, contexto({ aptitudes: [{ id: 28, idExtra: 501 }] })))
            .toEqual(['No cumple: Expulsar (energía negativa) u Otra']);
        // En una línea, como Companion: las obligatorias con «y» y las alternativas de cada grupo con «o».
        const conTodo = { ...conEnergia, nivel_de_clase: donDivino.nivel_de_clase };
        expect(textoDeRequisitos(conTodo)).toBe('Clérigo de nivel 1 y Expulsar (energía negativa) u Otra');
        // «u» ante el sonido o y «e» ante el sonido i (el `unirLista` común, como `enumerar` de la API y Companion).
        const conI = { nivel_de_clase: [], actitud_prohibido: [], clase_especial: [
            { Id_especial: 28, Especial: 'A', Id_extra: 0, Extra: null, Opcional: 0, Frase: 'Expulsar' },
            { Id_especial: 30, Especial: 'B', Id_extra: 0, Extra: null, Opcional: 0, Frase: 'Imposición de manos' },
        ] };
        expect(textoDeRequisitos(conI)).toBe('Expulsar e Imposición de manos');
        expect(textoDeRequisitos(donDivino)).toBe('Clérigo de nivel 1');
        expect(textoDeRequisitos(null)).toBe('');
        // Un grupo de una sola cuenta como obligatoria, delante de las alternativas (como `Familias.prerrequisitos`).
        const sola = { ...conTodo, nivel_de_clase: [{ ...donDivino.nivel_de_clase[0], Opcional: 2 }] };
        expect(textoDeRequisitos(sola)).toBe('Clérigo de nivel 1 y Expulsar (energía negativa) u Otra');
        const dote = { Prerrequisitos_por_extra: [{ Id_extra: 9, Prerrequisitos: donDivino }] };
        expect(requisitosDelExtraDeDote(dote, 9)).toBe(donDivino);
        expect(requisitosDelExtraDeDote(dote, 8)).toBeNull();
    });

    it('reprender cumple como la aptitud del clérigo con la energía negativa (Cumple_como.Extra)', () => {
        const protosacerdote = {
            Id: 256, Nombre: 'Protosacerdote',
            Desglose_niveles: [{ Especiales: [{ Especial: { Id: 1725, Nombre: 'Reprender muertos vivientes', Cumple_como: { Id: 28, Nombre: 'Expulsar o reprender muertos vivientes', Extra: { Id: 502, Nombre: 'Energía negativa' } } } }] }],
        } as any;
        const suyas = [{ id: 1725, nombre: 'Reprender muertos vivientes', idExtra: null, extra: '' }];
        expect(conLasQueCumplenComo(suyas, [protosacerdote]).map((a) => [a.id, a.idExtra, a.extra]))
            .toEqual([[1725, null, ''], [28, 502, 'Energía negativa']]);
    });

    it('un conjuro es espontáneo si lo es la fila de una aptitud que tiene, con su extra', () => {
        const clerigo = {
            Id: 4, Nombre: 'Clérigo',
            Conjuros: {
                Listado: [{ Id: 1, Nombre: 'Curar heridas leves', Nivel: 1, Espontaneo: false }, { Id: 2, Nombre: 'Infligir heridas leves', Nivel: 1, Espontaneo: false }],
                Listado_por_especial: [
                    { Id: 1, Nombre: 'Curar heridas leves', Nivel: 1, Espontaneo: true, Especial: { Id: 28, Nombre: 'Expulsar' }, Extra: { Id: 501, Nombre: 'Energía positiva' } },
                    { Id: 2, Nombre: 'Infligir heridas leves', Nivel: 1, Espontaneo: true, Especial: { Id: 28, Nombre: 'Expulsar' }, Extra: { Id: 502, Nombre: 'Energía negativa' } },
                ],
            },
        } as any;
        const espontaneos = (idExtra: number) => listadoConjurosClase(clerigo, [{ id: 28, idExtra }])
            .filter((ref) => ref.Espontaneo).map((ref) => ref.Nombre);
        expect(espontaneos(501)).toEqual(['Curar heridas leves']);
        expect(espontaneos(502)).toEqual(['Infligir heridas leves']);
        expect(listadoConjurosClase(clerigo, []).map((ref) => [ref.Id, ref.Espontaneo])).toEqual([[1, false], [2, false]]);
    });

    describe('una sola elección por personaje (C1 y C2 de la revisión del máster)', () => {
        const CONVERSION = 16281;
        const extras = [
            { Id_extra: 501, Extra: 'Energía positiva', Orden: 1 },
            { Id_extra: 502, Extra: 'Energía negativa', Orden: 2 },
        ];
        const conversion = normalizeEspecial({ Id: CONVERSION, Nombre: 'Conversión espontánea', Una_eleccion: true, Aviso_al_reciclar: ' Solo si su dios lo permite. ', Extras: extras });
        const expulsion = normalizeEspecial({
            Id: 28, Nombre: 'Expulsar o reprender muertos vivientes', Una_eleccion: true, Extras: extras,
            Extras_de: [{ Id: CONVERSION, Nombre: 'Conversión espontánea' }],
        });
        const tomados = (por: Record<number, number[]>) => (id: number) => por[id] ?? [];
        const nombres = (especial: any, ya: Record<number, number[]>, aptitudes: Array<{ id: number; idExtra?: number | null; }> = []) =>
            extrasDeLaAptitudConSusReglas(especial, { idsYaTomados: tomados(ya), requisitosDeLosExtras: () => contexto({ idBasico: 5, aptitudes }) }, ya[especial.Id] ?? [])
                .map((x) => x.nombre);

        it('lee la marca y el aviso al reciclar', () => {
            expect(conversion.Una_eleccion).toBeTrue();
            expect(conversion.Aviso_al_reciclar).toBe('Solo si su dios lo permite.');
            expect(normalizeEspecial({ Id: 1 }).Una_eleccion).toBeFalse();
            expect(normalizeEspecial({ Id: 1 }).Aviso_al_reciclar).toBeNull();
        });

        it('la expulsión toma la energía de su conversión espontánea; sin ella, cualquiera', () => {
            expect(nombres(expulsion, { [CONVERSION]: [501] })).toEqual(['Energía positiva']);
            expect(nombres(expulsion, { [CONVERSION]: [502] })).toEqual(['Energía negativa']);
            expect(nombres(expulsion, {})).toEqual(['Energía positiva', 'Energía negativa']);
            // Un comodín en la conversión (la ficha que aún no la eligió) no fija nada.
            expect(nombres(expulsion, { [CONVERSION]: [110] })).toEqual(['Energía positiva', 'Energía negativa']);
        });

        it('lo que ya tiene con ella, de cualquier clase o por un cumple como, la fija', () => {
            expect(nombres(conversion, { [CONVERSION]: [502] })).toEqual(['Energía negativa']);
            expect(nombres(expulsion, { 28: [501], [CONVERSION]: [502] })).toEqual(['Energía positiva']);
            // La reprensión del protosacerdote cumple como la expulsión con energía negativa.
            expect(nombres(expulsion, {}, [{ id: 28, idExtra: 502 }])).toEqual(['Energía negativa']);
            // Expulsar energía cumple como ella con su elemento (Fuego), que no es una energía suya: no fija nada (C3 de
            // la verificación de la 11b); con la conversión, la de esta.
            expect(nombres(expulsion, {}, [{ id: 28, idExtra: 777 }])).toEqual(['Energía positiva', 'Energía negativa']);
            expect(nombres(expulsion, { [CONVERSION]: [501] }, [{ id: 28, idExtra: 777 }])).toEqual(['Energía positiva']);
            expect(Array.from(extrasDeUnaEleccion(expulsion, { idsYaTomados: tomados({ 28: [110] }) }, null))).toEqual([]);
        });

        it('al reciclarla se juzga sin lo que tiene con ella', () => {
            const reglas = { idsYaTomados: tomados({ [CONVERSION]: [501] }), requisitosDeLosExtras: () => contexto({ idBasico: 5, aptitudes: [{ id: CONVERSION, idExtra: 501 }] }) };
            expect(extrasDeLaAptitudConSusReglas(conversion, reglas, [501]).map((x) => x.nombre)).toEqual(['Energía positiva']);
            expect(extrasDeLaAptitudConSusReglas(conversion, reglasSinLaAptitud(reglas, CONVERSION), []).map((x) => x.nombre))
                .toEqual(['Energía positiva', 'Energía negativa']);
            expect(reglasSinLaAptitud(reglas, CONVERSION).idsYaTomados(28, 0)).toEqual([]);
        });

        it('en el mismo nivel, la expulsión se elige detrás de su conversión', () => {
            const pendientes = [{ clave: 'a', idEspecial: 28 }, { clave: 'b', idEspecial: CONVERSION }, { clave: 'c', idEspecial: 7 }];
            const detalles = new Map<string, any>([['a', expulsion], ['b', conversion], ['c', null]]);
            expect(ordenarPorSusOrigenes(pendientes, detalles).map((p) => p.clave)).toEqual(['b', 'a', 'c']);
        });

        it('el 9.º nivel del Bastón Púrpura pide la expulsión con energía positiva (E6)', () => {
            const juego = {
                Prerrequisitos: [{
                    Tipo: 'clase_especial', Nivel: 9, Opcional: 0, Elemento: { Id: 28, Nombre: 'Expulsar o reprender muertos vivientes' },
                    Extra: { Id: 501, Nombre: 'Energía positiva' }, Cantidad: null, Texto: null,
                    Frase: 'Expulsar o reprender muertos vivientes (energía positiva)', Comprueba_la_api: true,
                }],
            } as any;
            const ctx = (aptitudes?: any[]) => ({ identidad: {}, alineamientoBasicoId: 5, genero: '', deidad: null, habilidades: [], tiposDeDote: [], escuelaEspecialista: null, aptitudes }) as any;
            const expulsa = (idExtra: number) => [{ id: 28, nombre: 'Expulsar o reprender muertos vivientes', idExtra, extra: '' }];
            expect(evaluarRequisitosDeSustitucion(juego, 9, ctx(expulsa(501))).cumple).toBeTrue();
            expect(evaluarRequisitosDeSustitucion(juego, 9, ctx(expulsa(502))).faltan).toEqual(['Expulsar o reprender muertos vivientes (energía positiva)']);
            expect(evaluarRequisitosDeSustitucion(juego, 8, ctx([])).cumple).toBeTrue();
            expect(evaluarRequisitosDeSustitucion(juego, 9, ctx()).cumple).toBeFalse();
        });
    });
});

describe('conocidos de más por nivel (revisor de duplicados, tanda 10b)', () => {
    it('el -1 (sin acceso) cuenta como 0 antes de restar: de -1 a 2 son 2, no 3', () => {
        const antes = { Conjuros_conocidos_nivel_a_nivel: { Nivel_1: 3, Nivel_2: -1 } };
        const despues = { Conjuros_conocidos_nivel_a_nivel: { Nivel_1: 4, Nivel_2: 2, Nivel_3: -1 } };
        expect(conocidosDeMasPorNivel(antes, despues)).toEqual({ 1: 1, 2: 2 });
        expect(conocidosQueFaltanEntre(antes, despues)).toEqual([
            { nivelConjuro: 1, cantidad: 1, niveles: [1] },
            { nivelConjuro: 2, cantidad: 2, niveles: [2] },
        ]);
        expect(conocidosDeMasPorNivel(null, { Conjuros_conocidos_nivel_a_nivel: { Nivel_0: 4 } })).toEqual({ 0: 4 });
    });
});
