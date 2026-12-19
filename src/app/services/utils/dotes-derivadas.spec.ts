import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { dotesDerivadas, esDoteDerivada } from './dotes-derivadas';
import { lanzadorDeConjuros } from './conjuros-vetados';

// Tanda 10 de las reglas épicas: *Lanzamiento crítico* (El combatiente completo, pág. 66). Datos inventados.
const dote = (id: number, nombre: string, idExtra: number, extra: string, contexto: Record<string, any> = {}): DoteContextual => ({
    Dote: { Id: id, Nombre: nombre } as any,
    Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: idExtra, Extra: extra, Origen: 'Nivel', ...contexto } as any,
});

describe('dotes-derivadas', () => {
    const lanzamiento = {
        id: 1900, nombre: 'Lanzamiento crítico',
        derivadas: [{ Dote: { Id: 6, Nombre: 'Crítico mejorado' }, Dote_origen: { Id: 4, Nombre: 'Soltura con un arma' }, Solo_arrojadizas: true, Frase: '' }],
    };
    const arrojadizas = new Set([5]);
    const esArrojadiza = (id: number) => arrojadizas.has(id);

    it('da Crítico mejorado con cada arrojadiza de su Soltura, no con las demás', () => {
        const propias = [dote(4, 'Soltura con un arma', 5, 'Daga'), dote(4, 'Soltura con un arma', 20, 'Espada larga')];
        expect(dotesDerivadas([lanzamiento], propias, esArrojadiza)).toEqual([{
            idDote: 6, idExtra: 5, extra: 'Daga',
            aptitud: { Id: 1900, Nombre: 'Lanzamiento crítico' }, origen: { Id: 4, Nombre: 'Soltura con un arma' },
        }]);
    });

    it('no la repite si ya la tiene con ese arma, ni sale de una con arma natural', () => {
        const propias = [dote(4, 'Soltura con un arma', 5, 'Daga'), dote(6, 'Crítico mejorado', 5, 'Daga'),
            dote(4, 'Soltura con un arma', 5, 'Mordisco', { Extra_arma_natural: true })];
        expect(dotesDerivadas([lanzamiento], propias, esArrojadiza)).toEqual([]);
    });

    it('no sale de una Soltura perdida por una ex clase, salvo que tenga otra con ese arma (E6)', () => {
        const perdida = dote(4, 'Soltura con un arma', 5, 'Daga', { Origen: 'Caballero nivel 1', Perdida_por: ['Ex caballero'] });
        expect(dotesDerivadas([lanzamiento], [perdida], esArrojadiza)).toEqual([]);
        expect(dotesDerivadas([lanzamiento], [perdida, dote(4, 'Soltura con un arma', 5, 'Daga')], esArrojadiza).map((d) => d.idExtra))
            .toEqual([5]);
    });

    it('sin la aptitud, ninguna; la de la ficha se reconoce por Derivada_de', () => {
        expect(dotesDerivadas([], [dote(4, 'Soltura con un arma', 5, 'Daga')], esArrojadiza)).toEqual([]);
        expect(esDoteDerivada(dote(6, 'Crítico mejorado', 5, 'Daga', { Derivada_de: { Aptitud: { Id: 1900 }, Dote: { Id: 4 } } }))).toBeTrue();
        expect(esDoteDerivada(dote(6, 'Crítico mejorado', 5, 'Daga'))).toBeFalse();
    });
});

describe('conjuros-vetados: lanzadorDeConjuros', () => {
    it('las actitudes de su alineamiento, por su nombre, y su identidad', () => {
        const identidad = { razas: [], tipos: [], subtipos: [] } as any;
        const lanzador = lanzadorDeConjuros('Neutral maligno', identidad);
        expect(lanzador.actitudes.has(5)).toBeTrue();
        expect(lanzador.identidad).toBe(identidad);
        expect(lanzadorDeConjuros(null, identidad).actitudes.size).toBe(0);
    });
});
