import { Clase } from 'src/app/interfaces/clase';
import { Dote } from 'src/app/interfaces/dote';
import { FormacionIncarnumDto } from 'src/app/interfaces/incarnum';
import { textoAmbitoCapacidad } from 'src/app/components/detalles/ficha/incarnum';
import { fusionApi, moldeadoEncarnadoApi } from 'src/testing/incarnum';
import {
    EntradaIncarnumBorrador,
    calcularIncarnumBorrador,
    capacidadDeClasesPara,
    capacidadExtraDeSusClases,
    capacidadesDeFormacion,
    validarFormacionIncarnum,
} from './incarnum';
import {
    normalizarCapacidadEsencia, normalizarCapacidadExtra, normalizarClaseMoldeado, normalizarDoteIncarnum, normalizarFusion,
    normalizarPersonajeIncarnum,
} from './incarnum-mapper';

/*
 * La capacidad de esencia de más que da una clase desde un nivel a los crisoles de todas las clases por chakra o
 * descriptor, o a una dote (subtanda D de las clases de prestigio de incarnum: el furioso totémico y el necrocarnado),
 * con el mismo cálculo que `api/controllers/personaje_incarnum.py`.
 */

const TABLA = [{ Capacidad: 1, Incremento_cada: null, Nivel_maximo: 5, Nivel_minimo: 1 }].map(normalizarCapacidadEsencia);
const CORONA = { Id: 34, Nombre: 'Corona', Nombre_original: 'Crown', Traducido: true };
const NECROCARNUM = { Id: 40, Nombre: 'Necrocarnum' };
const FURIA = { Id: 1099, Nombre: 'Furia de cobalto' };

function encarnado(): Clase {
    return { Id: 405, Nombre: 'Encarnado', Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi()) } as Clase;
}

/** Una clase de prestigio de prueba con su `Capacidad_extra` (por la forma de la API, con el mapper). */
function prestigio(capacidad: unknown[]): Clase {
    return { Id: 900, Nombre: 'Prestigio de prueba', Desglose_niveles: [], Capacidad_extra: normalizarCapacidadExtra(capacidad) } as unknown as Clase;
}

const FURIOSO = prestigio([
    { Nivel: 1, Bono: 1, Chakra: null, Descriptor: null, Dote: FURIA },
    { Nivel: 10, Bono: 1, Chakra: CORONA, Descriptor: null, Dote: null },
]);
const NECROCARNADO = prestigio([{ Nivel: 9, Bono: 1, Chakra: null, Descriptor: NECROCARNUM, Dote: null }]);

function dote(id: number, nombre: string, incarnum: Record<string, unknown>): Dote {
    return { Id: id, Nombre: nombre, Incarnum: normalizarDoteIncarnum(incarnum), Cuenta_como: [] } as unknown as Dote;
}

function entrada(cambios: Partial<EntradaIncarnumBorrador> = {}): EntradaIncarnumBorrador {
    return {
        clases: [{ clase: encarnado(), nombre: 'Encarnado', nivel: 5 }],
        dotes: [],
        raciales: [],
        especiales: [],
        puntuaciones: { constitucion: 14, sabiduria: 15 },
        nivelPersonaje: 5,
        capacidad: TABLA,
        ...cambios,
    };
}

describe('incarnum: la capacidad de más de las clases (subtanda D)', () => {
    it('el mapper del catálogo quita las filas sin objetivo o con más de uno', () => {
        expect(normalizarCapacidadExtra(undefined)).toEqual([]);
        expect(normalizarCapacidadExtra([
            { Nivel: 9, Bono: 1, Descriptor: NECROCARNUM },
            { Nivel: 9, Bono: 1 },
            { Nivel: 9, Bono: 1, Descriptor: NECROCARNUM, Dote: FURIA },
            { Nivel: 0, Bono: 1, Dote: FURIA },
        ])).toEqual([{ Nivel: 9, Bono: 1, Chakra: null, Descriptor: NECROCARNUM, Dote: null }]);
    });

    it('de cada clase y objetivo, la fila de nivel más alto que alcanza; nada si pierde su magia', () => {
        const clase = prestigio([
            { Nivel: 2, Bono: 1, Chakra: CORONA }, { Nivel: 5, Bono: 2, Chakra: CORONA }, { Nivel: 8, Bono: 3, Chakra: CORONA },
        ]);
        expect(capacidadExtraDeSusClases([{ clase, nivel: 6 }]).map((m) => [m.ambito, m.bono, m.chakra?.id])).toEqual([['chakra', 2, 34]]);
        expect(capacidadExtraDeSusClases([{ clase: FURIOSO, nivel: 1 }]).map((m) => [m.ambito, m.dote, m.clase]))
            .toEqual([['dote', { id: 1099, nombre: 'Furia de cobalto' }, { id: 900, nombre: 'Prestigio de prueba' }]]);
        expect(capacidadExtraDeSusClases([{ clase: NECROCARNADO, nivel: 8 }])).toEqual([]);
        expect(capacidadExtraDeSusClases([{ clase: FURIOSO, nivel: 10 }], new Set([900]))).toEqual([]);
    });

    it('va a los modificadores y sube el receptáculo de su dote antes de las dotes con tope', () => {
        const furia = dote(1099, 'Furia de cobalto', { Receptaculo: true });
        const otra = dote(1087, 'Dureza azur', { Receptaculo: true });
        const mejorada = dote(1105, 'Capacidad de esencia mejorada', { Capacidad: { Bono: 1, Ambito: 'dotes', Tope_constitucion: true } });
        const capacidadDeClases = capacidadExtraDeSusClases([{ clase: FURIOSO, nivel: 1 }]);
        const capacidades = (constitucion: number) => Object.fromEntries(calcularIncarnumBorrador(entrada({
            dotes: [furia, otra, mejorada].map((d) => ({ dote: d, idExtra: 0 })), capacidadDeClases, puntuaciones: { constitucion },
        }))!.receptaculos.map((r) => [r.nombre, r.capacidad]));
        // Con Constitución 12 (+1), la mejorada no pasa de 1: Furia de cobalto se queda en 2 (1 + 1 de la clase).
        expect(capacidades(12)).toEqual({ 'Furia de cobalto': 2, 'Dureza azur': 1 });
        expect(capacidades(16)).toEqual({ 'Furia de cobalto': 3, 'Dureza azur': 2 });
        const bloque = calcularIncarnumBorrador(entrada({ capacidadDeClases }))!;
        expect(bloque.capacidad.modificadores.map((m) => [m.ambito, m.origen, m.tope])).toEqual([['dote', 'Prestigio de prueba', null]]);
    });

    it('sube los crisoles vinculados al chakra o con el descriptor, de cualquier clase o de una dote', () => {
        const necrofago = normalizarFusion(fusionApi({ Descriptores: [{ Id: 40, Nombre: 'Necrocarnum', Actitud: null }] }));
        const capacidadDeClases = [
            ...capacidadExtraDeSusClases([{ clase: FURIOSO, nivel: 10 }]),
            ...capacidadExtraDeSusClases([{ clase: NECROCARNADO, nivel: 9 }]),
        ];
        const bloque = calcularIncarnumBorrador(entrada({ capacidadDeClases }))!;
        expect(capacidadDeClasesPara(bloque.capacidad.modificadores, 'chakra', [34])).toBe(1);
        // El encarnado de nivel 5: 2 (básica 1 + 1 de su tabla). +1 por el vínculo a la Corona, +1 por el necrocarnum.
        const { bases } = capacidadesDeFormacion(bloque, [
            { idFusion: 284, idClase: 405, idChakraVinculo: 34, esencia: 0 },
            { idFusion: 284, idClase: 405, esencia: 0 },
            { idFusion: 284, esencia: 0 },
        ], [necrofago]);
        expect(bases).toEqual([4, 3, 2]);
        // Sin el catálogo no sabe sus descriptores.
        expect(capacidadesDeFormacion(bloque, [{ idFusion: 284, idClase: 405, esencia: 0 }]).bases).toEqual([2]);
    });

    it('la formación admite la esencia de más, con el mismo código que la API', () => {
        const necrofago = normalizarFusion(fusionApi({ Descriptores: [{ Id: 40, Nombre: 'Necrocarnum', Actitud: null }], Alineado_portador: true }));
        const formacion: FormacionIncarnumDto = { fusiones: [{ idFusion: 284, idClase: 405, idChakra: 34, esencia: 3 }], receptaculos: [] };
        const alineamiento = { actitudes: [2, 4], descriptoresSinAlineamiento: [] };
        const sin = calcularIncarnumBorrador(entrada())!;
        expect(validarFormacionIncarnum(formacion, sin, [necrofago], alineamiento)?.code).toBe('capacidad_superada');
        const con = calcularIncarnumBorrador(entrada({ capacidadDeClases: capacidadExtraDeSusClases([{ clase: NECROCARNADO, nivel: 9 }]) }))!;
        expect(validarFormacionIncarnum(formacion, con, [necrofago], alineamiento)).toBeNull();
        expect(con.formacion).toBeNull();
        const conFormacion = calcularIncarnumBorrador(entrada({
            capacidadDeClases: capacidadExtraDeSusClases([{ clase: NECROCARNADO, nivel: 9 }]), formacion, fusiones: [necrofago],
        }))!;
        expect(conFormacion.formacion?.fusiones[0].capacidad).toBe(3);
    });

    it('la ficha de la API: los ámbitos nuevos con su clase y su objetivo, y su texto', () => {
        const bloque = normalizarPersonajeIncarnum({
            nivelPersonaje: 10, reserva: { total: 0, desglose: [] }, puedeMoldear: false, clases: [],
            capacidad: { basica: 2, modificadores: [
                { origen: 'Furioso totémico', ambito: 'chakra', bono: 1, tope: null, clase: { id: 813, nombre: 'Furioso totémico' },
                  chakra: { id: 44, nombre: 'Tótem', nombreOriginal: 'Totem', traducido: true } },
                { origen: 'Necrocarnado', ambito: 'descriptor', bono: 1, tope: null, clase: { id: 814, nombre: 'Necrocarnado' },
                  descriptor: { id: 40, nombre: 'Necrocarnum' } },
                { origen: 'Furioso totémico', ambito: 'dote', bono: 1, tope: null, clase: { id: 813, nombre: 'Furioso totémico' },
                  dote: { id: 1099, nombre: 'Furia de cobalto' } },
                { origen: 'Capacidad de fusión ampliada', ambito: 'fusiones', bono: 1, tope: 2 },
                { origen: 'Otra', ambito: 'que-no-existe', bono: 1, tope: null },
            ] },
        })!;
        const modificadores = bloque.capacidad.modificadores;
        expect(modificadores.map((m) => m.ambito)).toEqual(['chakra', 'descriptor', 'dote', 'fusiones', 'fusiones']);
        expect(modificadores[0].chakra?.nombre).toBe('Tótem');
        expect(modificadores[1].descriptor).toEqual({ id: 40, nombre: 'Necrocarnum' });
        expect(modificadores[2].clase).toEqual({ id: 813, nombre: 'Furioso totémico' });
        expect(modificadores[3].clase).toBeUndefined();
        expect(modificadores.map(textoAmbitoCapacidad)).toEqual([
            'en el crisol vinculado a Tótem', 'en los crisoles con el descriptor Necrocarnum', 'en Furia de cobalto', 'en un crisol', 'en un crisol',
        ]);
    });
});
