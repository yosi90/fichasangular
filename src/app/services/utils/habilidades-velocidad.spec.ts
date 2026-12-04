import { normalizeHabilidadBasica } from '../habilidad.service';
import { habilidadesPorVelocidad, velocidadDeHabilidad } from './habilidades-velocidad';

// Las velocidades nadadora y trepadora (MM pág. 308): los mismos casos que la API (`tests/test_sinergias.py` y
// `tests/test_velocidad_habilidades_rol_dev.py`).
const CATALOGO = [
    { Id_habilidad: 27, Nombre: 'Nadar', Velocidad: 'nadar', Bonificador_velocidad: 8 },
    { Id_habilidad: 42, Nombre: 'Trepar', Velocidad: 'trepar', Bonificador_velocidad: 8 },
    { Id_habilidad: 37, Nombre: 'Saltar', Velocidad: null, Bonificador_velocidad: 0 },
].map(normalizeHabilidadBasica);

describe('habilidadesPorVelocidad', () => {
    it('lee el dato del catálogo', () => {
        expect(CATALOGO.map((h) => [h.Velocidad, h.Bonificador_velocidad])).toEqual([['nadar', 8], ['trepar', 8], [null, 0]]);
        expect(velocidadDeHabilidad('volar')).toBeNull();
        expect(velocidadDeHabilidad(' Nadar ')).toBe('nadar');
    });

    it('con la velocidad del personaje, su habilidad y su +8', () => {
        expect(habilidadesPorVelocidad(CATALOGO, { Nadar: 40, Trepar: 0 }))
            .toEqual([{ idHabilidad: 27, bonificador: 8, origen: 'Velocidad nadadora' }]);
        expect(habilidadesPorVelocidad(CATALOGO, { Nadar: 30, Trepar: 20 }).map((h) => h.origen))
            .toEqual(['Velocidad nadadora', 'Velocidad trepadora']);
    });

    it('sin velocidad o sin catálogo, ninguna', () => {
        expect(habilidadesPorVelocidad(CATALOGO, { Nadar: 0, Trepar: 0 })).toEqual([]);
        expect(habilidadesPorVelocidad(null, { Nadar: 40 })).toEqual([]);
        expect(habilidadesPorVelocidad(CATALOGO, null)).toEqual([]);
    });
});
