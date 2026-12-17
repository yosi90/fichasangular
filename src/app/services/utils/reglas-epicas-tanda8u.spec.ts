import { normalizeArma } from 'src/app/services/arma.service';
import { normalizeRazaApi } from 'src/app/services/utils/raza-mapper';
import { ClaseDoteNivel } from 'src/app/interfaces/clase';
import { armaDeLosTipos, armasDeGrupos, conLasDeSuRaza, leerArmasComoTipo } from './competencias-armas';
import { opcionesDeExtraDeDote } from './dote-extras-soportados';
import { cuerpoDeArma, problemaDeArma, valoresDeArma, valoresVacios } from './equipo-formulario';
import { extraConTipoArma } from './extras-dotes';
import { doteDeLaQueTomaElExtra } from './niveles-sustitucion';

// Reglas épicas, tanda 8u (E3 y E7 de la revisión del máster de la 8s, y los formularios de dotes y armas;
// `docs/publica/EPICOS_FRONT.md`, «Tanda 8u»).
describe('Reglas épicas, tanda 8u', () => {
    const SENCILLA = 1, MARCIAL = 2, EXOTICA = 3;
    const armas = [
        extraConTipoArma({ Id: 1, Nombre: 'Daga', Tipo_arma: { Id: SENCILLA } }),
        extraConTipoArma({ Id: 30, Nombre: 'Espada larga', Tipo_arma: { Id: MARCIAL } }),
        extraConTipoArma({ Id: 40, Nombre: 'Arco largo', Tipo_arma: { Id: MARCIAL }, A_distancia: true }),
        extraConTipoArma({ Id: 57, Nombre: 'Hacha de guerra enana', Tipo_arma: { Id: EXOTICA } }),
        extraConTipoArma({ Id: 64, Nombre: 'Urgrosh enano', Tipo_arma: { Id: EXOTICA } }),
        extraConTipoArma({ Id: 80, Nombre: 'Látigo', Tipo_arma: { Id: EXOTICA } }),
    ];
    const DEL_ENANO = leerArmasComoTipo([
        { Arma: { Id: 57, Nombre: 'Hacha de guerra enana' }, Tipo: { Id: MARCIAL, Nombre: 'Marcial' } },
        { Arma: { Id: 64, Nombre: 'Urgrosh enano' }, Tipo: { Id: MARCIAL, Nombre: 'Marcial' } },
    ]);
    const marcial = {
        Extras_soportados: { Extra_arma: 1 },
        Extras_disponibles: { Armas: [{ Id: 0, Nombre: 'Elegir' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
        Tipos_arma_del_extra: [{ Id: MARCIAL, Nombre: 'Marcial' }],
    } as any;
    const nombres = (catalogo: any[]) => opcionesDeExtraDeDote(marcial, { armas: catalogo, armaduras: [], escuelas: [], habilidades: [] })
        .map((opcion) => opcion.Nombre);

    it('E3: lee las armas que la raza trata como de otro tipo, sin las filas sin arma o sin tipo', () => {
        expect(DEL_ENANO.map((item) => [item.Arma.Id, item.Tipo.Id])).toEqual([[57, MARCIAL], [64, MARCIAL]]);
        expect(leerArmasComoTipo([{ Arma: { Id: 0 }, Tipo: { Id: MARCIAL } }, { Arma: { Id: 5 } }])).toEqual([]);
        expect(leerArmasComoTipo(null)).toEqual([]);
        const raza = normalizeRazaApi({ Id: 3, Nombre: 'Enano', Armas_como_tipo: DEL_ENANO });
        expect(raza.Armas_como_tipo?.length).toBe(2);
        expect(normalizeRazaApi({ Id: 1, Nombre: 'Humano' }).Armas_como_tipo).toEqual([]);
    });

    it('E3 y E4: el enano cuenta el urgrosh y el hacha de guerra enanos como marciales en lugar de exóticos; el humano, no', () => {
        const delEnano = conLasDeSuRaza(armas, DEL_ENANO);
        expect(armaDeLosTipos(64, [MARCIAL], delEnano)).toBeTrue();
        expect(armaDeLosTipos(64, [EXOTICA], delEnano)).toBeFalse();
        expect(armaDeLosTipos(64, [EXOTICA], armas)).toBeTrue();
        expect(armaDeLosTipos(80, [MARCIAL], delEnano)).toBeFalse();
        expect(armaDeLosTipos(64, [MARCIAL], armas)).toBeFalse();
        expect(conLasDeSuRaza(armas, [])).toEqual(armas);
    });

    it('E3: Competencia con arma marcial y «Todas las armas marciales» dan también las de su raza', () => {
        expect(nombres(conLasDeSuRaza(armas, DEL_ENANO))).toEqual(['Espada larga', 'Arco largo', 'Hacha de guerra enana', 'Urgrosh enano']);
        expect(nombres(armas)).toEqual(['Espada larga', 'Arco largo']);
        const grupos = [{ Id: 2, Nombre: 'Todas las armas marciales', Id_tipo_arma: MARCIAL }];
        const deTodas = (catalogo: any[]) => armasDeGrupos([{ id: 2, nombre: '' }], grupos, catalogo).map((arma) => arma.nombre);
        expect(deTodas(conLasDeSuRaza(armas, DEL_ENANO))).toContain('Urgrosh enano');
        expect(deTodas(armas)).not.toContain('Urgrosh enano');
    });

    it('E7: el arma a distancia queda marcada y la dote que toma el extra de otra la encuentra', () => {
        expect(armas[2].A_distancia).toBeTrue();
        expect(armas[1].A_distancia).toBeUndefined();
        const competencia = { Dote: { Id: 7, Nombre: 'Competencia con arma marcial' }, Extra_comodin: 'elegir', Extra_cuerpo_a_cuerpo: true } as unknown as ClaseDoteNivel;
        const soltura = { Dote: { Id: 9, Nombre: 'Soltura con un arma' }, Extra_comodin: 'elegir', Mismo_extra_que: { Id: 7, Nombre: 'Competencia con arma marcial' } } as unknown as ClaseDoteNivel;
        expect(doteDeLaQueTomaElExtra(soltura, [competencia, soltura])).toBe(competencia);
        expect(doteDeLaQueTomaElExtra(competencia, [competencia, soltura])).toBeNull();
        expect(doteDeLaQueTomaElExtra(soltura, [soltura])).toBeNull();
    });

    it('el formulario de armas lee, manda y comprueba el tipo alternativo', () => {
        const arma = normalizeArma({
            Id: 56, Nombre: 'Espada bastarda', Manual: { Id: 54, Nombre: 'MJ', Pagina: 0 }, Tipo_dano: { Id: 1, Nombre: 'Cortante' },
            Tipo_arma: { Id: EXOTICA, Nombre: 'Exótica' }, Tipo_arma_alternativo: { Id: MARCIAL, Nombre: 'Marcial' },
            Tamano: { Id: 5, Nombre: 'Mediano' }, Oficial: true,
        });
        expect(cuerpoDeArma(valoresDeArma(arma), []).arma.id_tipo_arma_alternativo).toBe(MARCIAL);
        expect(cuerpoDeArma(valoresVacios(), []).arma.id_tipo_arma_alternativo).toBeNull();
        const conTipos = { ...valoresVacios(), id_tipo_arma: EXOTICA, id_tipo_dano: 1 };
        expect(problemaDeArma({ ...conTipos, id_tipo_arma_alternativo: EXOTICA }, [])?.campo).toBe('id_tipo_arma_alternativo');
        expect(problemaDeArma({ ...conTipos, id_tipo_arma_alternativo: MARCIAL }, [])).toBeNull();
    });
});
