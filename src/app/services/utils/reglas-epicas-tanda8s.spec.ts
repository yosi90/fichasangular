import { normalizeEspecial } from 'src/app/services/especial.service';
import { competenciasDeAptitudes } from './competencias-de-aptitudes';
import { armaDeLosTipos, armasDeGrupos } from './competencias-armas';
import { opcionesDeExtraDeDote } from './dote-extras-soportados';
import { extraConTipoArma } from './extras-dotes';
import { normalizeDoteApi } from './dote-mapper';

// Reglas épicas, tanda 8s (E1 a E5 de la revisión del máster de la 8r; `docs/publica/EPICOS_FRONT.md`, «Tanda 8s»).
describe('Reglas épicas, tanda 8s', () => {
    const SENCILLA = 1, MARCIAL = 2, EXOTICA = 3;
    // La espada bastarda, exótica que también se usa como marcial (su tipo alternativo); la katana, equivalente de la espada
    // bastarda.
    const armas = [
        extraConTipoArma({ Id: 1, Nombre: 'Daga', Tipo_arma: { Id: SENCILLA } }),
        extraConTipoArma({ Id: 30, Nombre: 'Espada larga', Tipo_arma: { Id: MARCIAL } }),
        extraConTipoArma({ Id: 56, Nombre: 'Espada bastarda', Tipo_arma: { Id: EXOTICA }, Tipo_arma_alternativo: { Id: MARCIAL } }),
        extraConTipoArma({ Id: 70, Nombre: 'Katana', Tipo_arma: { Id: EXOTICA }, Equivalentes: [{ Id: 56 }] }),
        extraConTipoArma({ Id: 80, Nombre: 'Látigo', Tipo_arma: { Id: EXOTICA } }),
    ];
    const catalogos = { armas, armaduras: [], escuelas: [], habilidades: [] };
    const conTipos = (...tipos: number[]) => ({
        Extras_soportados: { Extra_arma: 1 },
        Extras_disponibles: { Armas: [{ Id: 0, Nombre: 'Elegir' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
        Tipos_arma_del_extra: tipos.map((Id) => ({ Id, Nombre: '' })),
    }) as any;
    const nombres = (dote: any) => opcionesDeExtraDeDote(dote, catalogos).map((opcion) => opcion.Nombre);

    it('E1: un arma cuenta como su tipo, su tipo alternativo y los de sus equivalentes', () => {
        expect(armaDeLosTipos(56, [MARCIAL], armas)).toBeTrue();
        expect(armaDeLosTipos(70, [MARCIAL], armas)).toBeTrue();
        expect(armaDeLosTipos(80, [MARCIAL], armas)).toBeFalse();
        expect(armaDeLosTipos(80, [], armas)).toBeTrue();
        expect(armaDeLosTipos(999, [MARCIAL], armas)).toBeFalse();
    });

    it('E1: Competencia con arma marcial ofrece las marciales y las que cuentan como marciales; la exótica, las exóticas; Soltura, todas', () => {
        expect(nombres(conTipos(MARCIAL))).toEqual(['Espada larga', 'Espada bastarda', 'Katana']);
        expect(nombres(conTipos(EXOTICA))).toEqual(['Espada bastarda', 'Katana', 'Látigo']);
        expect(nombres(conTipos())).toEqual(['Daga', 'Espada larga', 'Espada bastarda', 'Katana', 'Látigo']);
    });

    it('E1 de la revisión del máster de la 8s: «Todas las armas marciales» da también las que cuentan como marciales', () => {
        const grupos = [{ Id: 2, Nombre: 'Todas las armas marciales', Id_tipo_arma: MARCIAL }, { Id: 9, Nombre: 'Armas naturales' }];
        const nombresDe = (id: number) => armasDeGrupos([{ id, nombre: '' }], grupos, armas).map((arma) => arma.nombre);
        expect(nombresDe(2)).toEqual(['Espada larga', 'Espada bastarda', 'Katana']);
        expect(nombresDe(9)).toEqual([]);
    });

    it('lee los tipos del extra de la dote y el tipo alternativo del arma', () => {
        const dote = normalizeDoteApi({ Id: 7, Nombre: 'Competencia con arma marcial', Tipos_arma_del_extra: [{ Id: MARCIAL, Nombre: 'Marcial' }] });
        expect(dote.Tipos_arma_del_extra).toEqual([{ Id: MARCIAL, Nombre: 'Marcial' }]);
        expect(normalizeDoteApi({ Id: 8, Nombre: 'Soltura con un arma' }).Tipos_arma_del_extra).toEqual([]);
        expect(armas[2].Id_tipo_arma_alternativo).toBe(MARCIAL);
        expect(armas[1].Id_tipo_arma_alternativo).toBeUndefined();
    });

    it('E5: las competencias de las aptitudes que tiene, una vez cada una, sin las listas que la RTDB no guarda', () => {
        const senda = { Id: 5, Nombre: 'Senda de la hoja', Competencias: { Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }] } };
        const otra = { Id: 6, Nombre: 'Otra', Competencias: { Armas: [{ Id: 30, Nombre: 'Espada larga' }] } };
        const competencias = competenciasDeAptitudes([senda, senda, otra, null], new Set([5]));
        expect(competencias.Grupos_arma).toEqual([{ id: 2, nombre: 'Todas las armas marciales' }]);
        expect(competencias.Armas).toEqual([]);
        expect(competenciasDeAptitudes([senda], new Set()).Grupos_arma).toEqual([]);
    });

    it('E5: el especial lee sus competencias, su lista cerrada de dotes y lo que suma cada extra', () => {
        const especial = normalizeEspecial({
            Id: 5, Nombre: 'Senda de la hoja',
            Competencias: { Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }] },
            Dotes_lista: [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 5, Extra: 'Arco largo' }],
            Habilidades_por_extra: [{ Id_extra: 1, Extra: 'Ocultación', Id_habilidad: 13, Habilidad: 'Engañar', Bonificador: 3 }],
        });
        expect(especial.Competencias).toEqual({ Armas: [], Armaduras: [], Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }], Grupos_armadura: [] });
        expect(especial.Dotes_lista).toEqual([{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 5, Extra: 'Arco largo' }]);
        expect(especial.Habilidades_por_extra?.[0].Bonificador).toBe(3);
    });
});
