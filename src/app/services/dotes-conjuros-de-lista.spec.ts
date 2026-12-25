import { HABILIDADES_API, HUMANO_API } from 'src/testing/razas-condicionales-api';
import { normalizeClase } from './clase.service';
import { normalizeConjuroApi } from './utils/conjuro-mapper';
import { normalizeHabilidadBasica } from './habilidad.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { claseValeParaLaLista, conjurosDeListaPorNivel } from './utils/conjuros-de-lista-de-dotes';
import { extrasDeClaseLanzadora } from './utils/dote-extras-de-criatura';
import { normalizeDoteApi } from './utils/dote-mapper';
import { normalizeRazaApi } from './utils/raza-mapper';

/** Los conjuros que una dote añade a la lista de una clase (`Conjuros_de_lista` de `GET /dotes`: los iniciados). */
const DIARIOS = { Nivel_0: 3, Nivel_1: 2, Nivel_2: 1, Nivel_3: -1, Nivel_4: -1, Nivel_5: -1, Nivel_6: -1, Nivel_7: -1, Nivel_8: -1, Nivel_9: -1 };
const lanzadora = (Id: number, Nombre: string, Conjuros: Record<string, unknown>) => normalizeClase({
    Id, Nombre, Nivel_max_claseo: 20, Mod_salv_conjuros: 'Sabiduría', Conjuros, Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Desglose_niveles: [1, 2, 3].map((Nivel) => ({
        Nivel, Ataque_base: '+0', Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' }, Conjuros_diarios: DIARIOS,
    })),
});
const CLERIGO = lanzadora(4, 'Clérigo', { Divinos: true });
const DRUIDA = lanzadora(5, 'Druida', { Divinos: true });
const conjuro = (Id: number, Nombre: string, datos: Record<string, unknown> = {}) => normalizeConjuroApi({ Id, Nombre, Divino: true, Oficial: true, ...datos } as any);
const deClerigo = (Nivel: number) => ({ Niveles_clase: [{ Id_clase: 4, Clase: 'Clérigo', Nivel }] });
// 1: solo arcano, de ninguna lista suya. 2: de clérigo 2, que la dote baja a 1. 3: solo con el druida elegido. 4: aún no lo lanza.
const CONJUROS = [conjuro(1, 'Retirada expeditiva', { Divino: false, Arcano: true }), conjuro(2, 'Alma de anarquía', deClerigo(2)), conjuro(3, 'Arma espiritual'),
    conjuro(4, 'Caminar por la sombra'), conjuro(9, 'Bendición', deClerigo(1))];
const de = (Id: number, Nivel: number, datos: Record<string, unknown> = {}) => ({ Id, Nombre: CONJUROS.find((c) => c.Id === Id)!.Nombre, Nivel, Nota: null, Clases: [], ...datos });
const INICIADO = normalizeDoteApi({
    Id: 900, Nombre: 'Iniciado de prueba', Extras_soportados: { Extra_clase_lanzadora: 1 },
    Conjuros_de_lista: {
        Tipo: null, Nivel_minimo: null, Clases: [{ Id: 4, Nombre: 'Clérigo' }, { Id: 5, Nombre: 'Druida' }],
        Conjuros: [de(1, 1), de(2, 1), de(3, 2, { Clases: [{ Id: 5, Nombre: 'Druida' }] }), de(4, 6, { Nota: 'Solo de noche' })],
    },
} as any);

function con(idClaseElegida: number | null): NuevoPersonajeService {
    const svc = new NuevoPersonajeService();
    const humano = normalizeRazaApi(HUMANO_API);
    svc.setCatalogoTiposCriatura([humano.Tipo_criatura]);
    svc.setCatalogoHabilidades(HABILIDADES_API.map(normalizeHabilidadBasica));
    svc.setCatalogoClases([CLERIGO, DRUIDA]);
    svc.setCatalogoDotes([INICIADO]);
    svc.setCatalogoConjuros(CONJUROS);
    expect(svc.seleccionarRaza(humano)).toBeTrue();
    svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 16, Carisma: 10 });
    expect(svc.aplicarSiguienteNivelClase(CLERIGO).aplicado).toBeTrue();
    if (idClaseElegida !== null)
        svc.PersonajeCreacion.DotesContextuales!.push({ Dote: INICIADO, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: idClaseElegida, Extra: 'Clérigo', Origen: 'Nivel 1' } } as any);
    return svc;
}

const lanza = (svc: NuevoPersonajeService): number[] => (svc as any).conjurosQuePuedeLanzar().map((c: any) => c.Id).sort();

describe('Los conjuros que las dotes añaden a la lista de una clase', () => {
    it('entran en la lista de la clase elegida, también los que solo son arcanos', () => {
        expect(lanza(con(null))).toEqual([2, 9]);
        expect(lanza(con(4))).toEqual([1, 2, 9]);
        expect(lanza(con(5))).toEqual([2, 9]);
    });

    it('a su nivel, que manda sobre el de la lista de la clase', () => {
        const nivel = (svc: NuevoPersonajeService, id: number) => svc.nivelDelConjuroEnSuLista(CONJUROS.find((c) => c.Id === id), { id: 4, nombre: 'Clérigo' });
        expect([1, 2, 3, 4, 9].map((id) => nivel(con(null), id))).toEqual([-1, 2, -1, -1, 1]);
        expect([1, 2, 3, 4, 9].map((id) => nivel(con(4), id))).toEqual([1, 1, -1, 6, 1]);
    });

    it('la clase que se elige: una de las suyas, de su tipo, con el nivel que pide', () => {
        const clase = (Id: number, nivel: number, datos = {}) => ({ Id, Nombre: `${Id}`, arcana: false, divina: true, nivelMaximo: 9, nivelMinimo: 0, lanzaSuNivelMaximo: false, nivelQueLanza: 2, nivel, ...datos });
        const pide = { ...INICIADO, Prerrequisitos: { nivel_de_clase: [{ Id_clase: 4, Nivel: 7, Opcional: 1 }, { Id_clase: 5, Nivel: 7, Opcional: 1 }] } } as any;
        expect(extrasDeClaseLanzadora(INICIADO, [clase(4, 1), clase(5, 1), clase(6, 9)]).map((e) => e.Id)).toEqual([4, 5]);
        expect(extrasDeClaseLanzadora(pide, [clase(4, 1), clase(5, 7)]).map((e) => e.Id)).toEqual([5]);
        const arcana = { Tipo: 'arcano' as const, Nivel_minimo: 6, Clases: [], Conjuros: [] };
        expect(claseValeParaLaLista(arcana, { Id: 9, arcana: true, divina: false, nivelQueLanza: 6 })).toBeTrue();
        expect(claseValeParaLaLista(arcana, { Id: 9, arcana: true, divina: false, nivelQueLanza: 5 })).toBeFalse();
        expect(claseValeParaLaLista(arcana, { Id: 4, arcana: false, divina: true, nivelQueLanza: 9 })).toBeFalse();
    });

    it('el detalle, por nivel; y de la caché, sin nulos ni listas vacías, se lee igual', () => {
        expect(conjurosDeListaPorNivel(INICIADO.Conjuros_de_lista).map((g) => [g.nivel, g.conjuros.map((c) => c.apunte)])).toEqual([[1, ['', '']], [2, ['Druida']], [6, ['Solo de noche']]]);
        const cache = normalizeDoteApi({ Id: 1, Nombre: 'X', Conjuros_de_lista: { Conjuros: [{ Id: 1, Nombre: 'A', Nivel: 0 }] } } as any);
        expect(cache.Conjuros_de_lista).toEqual({ Tipo: null, Nivel_minimo: null, Clases: [], Conjuros: [{ Id: 1, Nombre: 'A', Nivel: 0, Nota: null, Clases: [] }] });
        expect(normalizeDoteApi({ Id: 1, Nombre: 'X' } as any).Conjuros_de_lista).toBeNull();
    });
});
