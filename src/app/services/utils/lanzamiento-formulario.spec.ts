import { pintarLanzamiento } from 'src/app/components/detalles/ficha/lanzamiento';
import { filaLanzamientoNueva, filasDeLanzamiento, lanzamientoParaGuardar, nivelPropuestoDelConjuro } from './lanzamiento-formulario';
import { normalizarLanzamiento } from './lanzamiento-mapper';

const CLERIGO = { Id: 4, Nombre: 'Clérigo', Con_dominios: true };
const MAGO = { Id: 9, Nombre: 'Mago', Con_dominios: false };
const dominio = (Id: number, Nombre: string, mas = {}) => ({ Tipo: 'dominio', Id, Nombre, ...mas });

/** Clérigo con dominios a elegir y conjuros preparados y, además o en su lugar, mago (la forma de la API 1.107.0). */
const DE_LA_API = {
    Clase: CLERIGO, Nivel: 6,
    Listas: [dominio(23, 'Mal')],
    Listas_a_elegir: { Cantidad: 2, De_la_deidad: true, Listas: [dominio(3, 'Bien', { Habitual: true }), dominio(15, 'Guerra', { Habitual: true }), dominio(20, 'Ley')] },
    Caracteristica_cd: { Id: 6, Nombre: 'Carisma' },
    Componentes_innecesarios: [{ Id: 2, Nombre: 'Somático' }, { Id: 5, Nombre: 'Foco divino' }],
    Descriptores_vetados: [{ Id: 16, Nombre: 'Fuego' }],
    Poderes_de_dominio: true,
    Conjuros_habituales: { Tipo: 'preparados', Conjuros: [
        { Id: 21, Nombre: 'Detectar magia', Nivel: 0, Veces: 2, De_dominio: false },
        { Id: 74, Nombre: 'Bendecir', Nivel: 1, Veces: 1, De_dominio: true },
        { Id: 34, Nombre: 'Curar heridas leves', Nivel: 1, Veces: 0, De_dominio: false },
    ] },
    Otras_clases: [{
        Alternativa: true, Clase: MAGO, Nivel: 7, Listas: [], Listas_a_elegir: null, Caracteristica_cd: null, Componentes_innecesarios: [],
        Descriptores_vetados: [], Poderes_de_dominio: false, Conjuros_habituales: null,
    }],
};

describe('el lanzamiento de una raza o de un monstruo', () => {
    it('sin clase, ninguno; de la caché, que no escribe lo vacío, con sus listas vacías', () => {
        expect(normalizarLanzamiento(null)).toBeNull();
        expect(normalizarLanzamiento({ Clase: MAGO, Nivel: 7 })).toEqual({
            Clase: MAGO, Nivel: 7, Listas: [], Listas_a_elegir: null, Caracteristica_cd: null, Componentes_innecesarios: [], Descriptores_vetados: [],
            Poderes_de_dominio: false, Conjuros_habituales: null, Otras_clases: [],
        });
        expect(normalizarLanzamiento(DE_LA_API) as unknown).toEqual(DE_LA_API);
    });

    it('el detalle: la clase, las listas y dominios, lo que no necesita o no lanza y los conjuros por su nivel', () => {
        const [principal, otra] = pintarLanzamiento(normalizarLanzamiento(DE_LA_API));
        expect(principal.pares).toEqual([{ nombre: 'Nivel', valor: '6' }, { nombre: 'CD con', valor: 'Carisma' }]);
        expect(principal.nota).toBe('Sus conjuros de dominio salen del dominio de Mal. Elige 2 dominios entre Bien, Guerra y Ley o los de su deidad. '
            + 'Los habituales son Bien y Guerra. Recibe también los poderes concedidos de sus dominios. No necesita los componentes somático y foco divino. '
            + 'Nunca lanza conjuros con el descriptor fuego.');
        expect(principal.habituales?.titulo).toBe('Conjuros preparados habituales');
        expect(principal.habituales?.niveles.map((n) => [n.nivel, n.conjuros.map((c) => c.Nombre + c.detalle)])).toEqual([
            [0, ['Detectar magia (×2)']], [1, ['Curar heridas leves (en su libro, sin preparar)', 'Bendecir (de dominio)']],
        ]);
        expect([otra.titulo, otra.clase.Nombre, otra.nota, otra.habituales]).toEqual(['En su lugar', 'Mago', null, null]);
        expect(pintarLanzamiento(null)).toEqual([]);
    });

    it('el formulario devuelve lo que ha leído, con la forma del alta', () => {
        let n = 0;
        const filas = filasDeLanzamiento(normalizarLanzamiento(DE_LA_API), () => `f${++n}`);
        expect(filas.map((fila) => [fila.idClase, fila.alternativa])).toEqual([[4, false], [9, true]]);
        expect(lanzamientoParaGuardar(filas)).toEqual({
            id_clase: 4, nivel: 6,
            listas: [{ id_dominio: 23 }, { id_dominio: 3, a_elegir: true, habitual: true }, { id_dominio: 15, a_elegir: true, habitual: true }, { id_dominio: 20, a_elegir: true }],
            listas_a_elegir: 2, a_elegir_de_la_deidad: true, poderes_de_dominio: true, id_caracteristica_cd: 6,
            componentes_innecesarios: [2, 5], descriptores_vetados: [16],
            conjuros_habituales: [
                { id_conjuro: 21, nivel: 0, veces: 2, de_dominio: false }, { id_conjuro: 74, nivel: 1, veces: 1, de_dominio: true },
                { id_conjuro: 34, nivel: 1, veces: 0, de_dominio: false },
            ],
            otras_clases: [{
                id_clase: 9, nivel: 7, listas: [], listas_a_elegir: 0, a_elegir_de_la_deidad: false, poderes_de_dominio: false, id_caracteristica_cd: null,
                componentes_innecesarios: [], descriptores_vetados: [], conjuros_habituales: [], alternativa: true,
            }],
        });
        expect(lanzamientoParaGuardar([])).toBeNull();
    });

    it('un conjuro nuevo entra con su nivel en la lista de la clase o, si no, en la de un dominio', () => {
        const fila = { ...filaLanzamientoNueva('f', 4), dominios: [{ uid: 'd', id: 2, nombre: 'Aire', aElegir: false, habitual: false }] };
        const conjuro = (enClase: number | null, enDominio: number | null) => ({
            Nivel_clase: enClase === null ? [] : [{ Id_clase: 4, Clase: 'Clérigo', Nivel: enClase, Espontaneo: false }],
            Nivel_dominio: enDominio === null ? [] : [{ Id_dominio: 2, Dominio: 'Aire', Nivel: enDominio, Espontaneo: false }],
        });
        expect([conjuro(3, 5), conjuro(null, 5), conjuro(null, null)].map((c) => nivelPropuestoDelConjuro(c, fila))).toEqual([3, 5, 0]);
    });
});
