import { Conjuro } from 'src/app/interfaces/conjuro';
import { normalizeConjuroApi, normalizeConjuroLegacy } from 'src/app/services/utils/conjuro-mapper';
import { conjuroVetado, LanzadorDeConjuros, motivoConjuroVetado } from 'src/app/services/utils/conjuros-vetados';
import { IdentidadPrerrequisitos } from 'src/app/services/utils/identidad-prerrequisitos';

// C14 y C17 de la revisión del máster del lote 1 de los manuales: los conjuros que un personaje no puede elegir por quién
// es, desde los datos (como la API, `utils/conjuros_vetados.py`).
describe('conjuros-vetados', () => {
    const MALIGNO = 5, BUENO = 4, NEUTRAL = 2;
    const identidad = (razas: number[] = [], tipos: number[] = [], subtipos: number[] = []): IdentidadPrerrequisitos => ({
        razas: razas.map((id) => ({ id, nombre: '' })),
        tiposCriatura: [],
        tiposEfectivos: tipos.map((id) => ({ id, nombre: '' })),
        subtipos: subtipos.map((id) => ({ id, nombre: '' })),
    });
    const lanzador = (actitudes: number[], id: IdentidadPrerrequisitos = identidad()): LanzadorDeConjuros => ({ actitudes: new Set(actitudes), identidad: id });

    const santificado = normalizeConjuroApi({
        i: 100, n: 'Aura sagrada',
        lc: [{ Id: 1, Nombre: 'Santificado', Actitudes_prohibidas: [{ Id: MALIGNO, Nombre: 'Maligno' }], Frase: 'Santificado (no para un personaje maligno)' }],
        coms: [{ Id_componente: '1', Componente: 'Verbal', Requisitos_lanzador: [] }],
    });
    const drow = normalizeConjuroApi({
        i: 101, n: 'Cola del escorpión',
        coms: [{ Id_componente: '40', Componente: 'Drow', Frase_lanzador: 'un lanzador de raza Drow, de raza Drow menor o de raza Drow profundo', Requisitos_lanzador: [11, 12, 13].map((id, i) => ({
            Id_raza: id, Raza: ['Drow', 'Drow menor', 'Drow profundo'][i], Id_tipo: null, Tipo: null, Id_subtipo: null, Subtipo: null,
        })) }],
    });
    // De la caché: lo no pedido no se escribe.
    const celestial = normalizeConjuroLegacy({
        Id: 102, Nombre: 'Juicio final',
        Componentes: [{ Id_componente: 41, Componente: 'Celestial', Frase_lanzador: 'un lanzador de tipo Ajeno y subtipo Bueno',
            Requisitos_lanzador: [{ Id_tipo: 20, Tipo: 'Ajeno', Id_subtipo: 30, Subtipo: 'Bueno' }] }],
    });

    it('lee las listas comunes y los requisitos de la API y de la caché', () => {
        expect(santificado.Listas_comunes).toEqual([{ Id: 1, Nombre: 'Santificado', Actitudes_prohibidas: [{ Id: MALIGNO, Nombre: 'Maligno' }],
            Frase: 'Santificado (no para un personaje maligno)' }]);
        expect(santificado.Componentes[0].Requisitos_lanzador).toEqual([]);
        expect(celestial.Componentes[0].Requisitos_lanzador).toEqual([{ Id_raza: null, Raza: null, Id_tipo: 20, Tipo: 'Ajeno', Id_subtipo: 30, Subtipo: 'Bueno' }]);
        expect(normalizeConjuroLegacy({ Id: 1, Componentes: [{ Id_componente: 1, Componente: 'Verbal' }] }).Listas_comunes).toEqual([]);
    });

    it('los santificados no son para personajes malignos', () => {
        expect(motivoConjuroVetado(santificado, lanzador([NEUTRAL, MALIGNO])))
            .toBe('El conjuro «Aura sagrada» es de la lista común Santificado: no lo puede elegir un personaje maligno.');
        expect(conjuroVetado(santificado, lanzador([NEUTRAL, BUENO]))).toBeFalse();
        expect(conjuroVetado(santificado, lanzador([]))).toBeFalse();
    });

    it('el componente drow pide una de sus razas', () => {
        [11, 12, 13].forEach((raza) => expect(conjuroVetado(drow, lanzador([], identidad([raza])))).toBeFalse());
        expect(motivoConjuroVetado(drow, lanzador([], identidad([14]))))
            .toBe('El conjuro «Cola del escorpión» tiene el componente Drow: solo lo puede elegir un lanzador de raza Drow, de raza Drow menor o de raza Drow profundo.');
    });

    it('el celestial pide las dos cosas a la vez: ajeno y subtipo bueno', () => {
        expect(conjuroVetado(celestial, lanzador([], identidad([], [20], [30])))).toBeFalse();
        expect(conjuroVetado(celestial, lanzador([], identidad([], [20], [])))).toBeTrue();
        expect(conjuroVetado(celestial, lanzador([], identidad([], [21], [30])))).toBeTrue();
        // La frase, la de la API, tal cual (tanda 10).
        expect(celestial.Componentes[0].Frase_lanzador).toBe('un lanzador de tipo Ajeno y subtipo Bueno');
    });

    it('sin listas ni requisitos, nada', () => {
        expect(conjuroVetado({ Nombre: 'Luz', Componentes: [] } as unknown as Conjuro, lanzador([MALIGNO]))).toBeFalse();
        expect(conjuroVetado(null, lanzador([MALIGNO]))).toBeFalse();
    });
});
