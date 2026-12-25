import { normalizeDoteApi } from './utils/dote-mapper';
import { opcionesDeExtraDeDote } from './utils/dote-extras-soportados';
import { etiquetaDelExtra } from './utils/familias-de-extra';
import { idsDeExtrasDisponiblesPorClave } from './utils/dote-formulario';

/** El tipo de dragón de Herencia dracónica (Razas del dragón, pág. 103). */
describe('El tipo de dragón de una dote', () => {
    const herencia = normalizeDoteApi({
        Id: 2503, Nombre: 'Herencia dracónica',
        Extras_soportados: { Extra_dragon: 1 },
        Extras_disponibles: { Dragones: [
            { Id: 4, Nombre: 'Azul', Detalle: 'Afinidad: electricidad; habilidad: Escuchar' }, { Id: 23, Nombre: 'Oro' },
        ] },
    } as any);
    const vacios = { armas: [], armaduras: [], escuelas: [], habilidades: [] };

    it('se elige de los que lista, con lo que da cada uno', () => {
        expect(etiquetaDelExtra(herencia.Extras_soportados)).toBe('Tipo de dragón');
        expect(opcionesDeExtraDeDote(herencia, vacios)).toEqual([
            { Id: 4, Nombre: 'Azul', Detalle: 'Afinidad: electricidad; habilidad: Escuchar' }, { Id: 23, Nombre: 'Oro' },
        ]);
    });

    it('el formulario conserva sus dragones', () => {
        expect(idsDeExtrasDisponiblesPorClave(herencia).dragones).toEqual([4, 23]);
    });
});
