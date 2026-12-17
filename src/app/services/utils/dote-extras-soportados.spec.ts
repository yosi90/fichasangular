import { CatalogosDeExtrasDeDote, opcionesDeExtraDeDote } from './dote-extras-soportados';

describe('opcionesDeExtraDeDote (el «Extra» de una dote que da una clase)', () => {
    const catalogos: CatalogosDeExtrasDeDote = {
        armas: [{ Id: 22, Nombre: 'Daga' }, { Id: 9, Nombre: 'Espada larga' }],
        armaduras: [{ Id: 3, Nombre: 'Cota de mallas', Es_escudo: false }, { Id: 12, Nombre: 'Escudo pesado de acero', Es_escudo: true }],
        escuelas: [{ Id: 3, Nombre: 'Evocación' }, { Id: 5, Nombre: 'Ilusión' }],
        habilidades: [{ Id: 20, Nombre: 'Avistar' }, { Id: 30, Nombre: 'Esconderse' }],
    };
    const vacias = { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] };
    const ninguna = { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false };
    const nombres = (dote: any) => opcionesDeExtraDeDote(dote, catalogos).map((opcion) => opcion.Nombre);

    it('de todo su catálogo: Soltura con un arma, todas las armas (sin el «Elegir»)', () => {
        expect(nombres({
            Extras_soportados: { Extra_arma: 1 }, Extras_disponibles: { ...vacias, Armas: [{ Id: 0, Nombre: 'Elegir' }] },
            Extras_de_todo_el_catalogo: { ...ninguna, Armas: true },
        })).toEqual(['Daga', 'Espada larga']);
    });

    it('con una lista propia, solo los suyos', () => {
        expect(nombres({
            Extras_soportados: { Extra_escuela: 1 }, Extras_disponibles: { ...vacias, Escuelas: [{ Id: 5, Nombre: 'Ilusión' }] },
            Extras_de_todo_el_catalogo: ninguna,
        })).toEqual(['Ilusión']);
    });

    it('las armaduras o los escudos, según su bandera', () => {
        expect(nombres({
            Extras_soportados: { Extra_armadura: 1, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 1 },
            Extras_disponibles: vacias, Extras_de_todo_el_catalogo: { ...ninguna, Armaduras: true },
        })).toEqual(['Escudo pesado de acero']);
    });

    it('sin extra, los de criatura o sin dote: ninguno', () => {
        expect(nombres({ Extras_soportados: {}, Extras_disponibles: vacias, Extras_de_todo_el_catalogo: ninguna })).toEqual([]);
        expect(nombres({ Extras_soportados: { Extra_ataque_especial: 1 }, Extras_disponibles: vacias, Extras_de_todo_el_catalogo: ninguna })).toEqual([]);
        expect(opcionesDeExtraDeDote(undefined, catalogos)).toEqual([]);
    });

    it('los chakras y las fusiones, solo los que lista', () => {
        expect(nombres({
            Extras_soportados: { Extra_chakra: 1 }, Extras_disponibles: { ...vacias, Chakras: [{ Id: 4, Nombre: 'Corazón' }] },
            Extras_de_todo_el_catalogo: { ...ninguna, Chakras: false },
        })).toEqual(['Corazón']);
    });

    it('con su catálogo (la creación del personaje), los chakras de todo el catálogo', () => {
        const dote: any = {
            Extras_soportados: { Extra_chakra: 1 }, Extras_disponibles: { ...vacias, Chakras: [{ Id: 0, Nombre: 'Elegir' }] },
            Extras_de_todo_el_catalogo: { ...ninguna, Chakras: true },
        };
        const conChakras = { ...catalogos, chakras: [{ Id: 4, Nombre: 'Corazón' }, { Id: 6, Nombre: 'Manos' }] };
        expect(opcionesDeExtraDeDote(dote, conChakras).map((opcion) => opcion.Nombre)).toEqual(['Corazón', 'Manos']);
        expect(nombres(dote)).toEqual([]);
    });

    it('Desarmar a distancia: las armas a distancia y las arrojadizas (tanda 8v)', () => {
        const conDistancia = {
            ...catalogos,
            armas: [{ Id: 22, Nombre: 'Daga', Arrojadiza: true }, { Id: 9, Nombre: 'Espada larga' },
                { Id: 40, Nombre: 'Arco largo', A_distancia: true }],
        };
        const dote: any = {
            Extras_soportados: { Extra_arma: 1 }, Extras_disponibles: { ...vacias, Armas: [{ Id: 0, Nombre: 'Elegir' }] },
            Extras_de_todo_el_catalogo: { ...ninguna, Armas: true }, Extra_arma_a_distancia: true,
        };
        expect(opcionesDeExtraDeDote(dote, conDistancia).map((opcion) => opcion.Nombre)).toEqual(['Daga', 'Arco largo']);
        expect(opcionesDeExtraDeDote({ ...dote, Extra_arma_a_distancia: false }, conDistancia).length).toBe(3);
    });

    it('Desarmar a distancia: sencilla, marcial o exótica, sin el rayo (E2 de la revisión del máster de la 8v)', () => {
        const conRayo = {
            ...catalogos,
            armas: [{ Id: 22, Nombre: 'Daga', Arrojadiza: true, Id_tipo_arma: 1 }, { Id: 3, Nombre: 'Rayo', A_distancia: true, Id_tipo_arma: 4 },
                { Id: 69, Nombre: 'Red', A_distancia: true, Arrojadiza: true, Id_tipo_arma: 3 }],
        };
        const dote: any = {
            Extras_soportados: { Extra_arma: 1 }, Extras_disponibles: { ...vacias, Armas: [{ Id: 0, Nombre: 'Elegir' }] },
            Extras_de_todo_el_catalogo: { ...ninguna, Armas: true }, Extra_arma_a_distancia: true,
            Tipos_arma_del_extra: [{ Id: 1, Nombre: 'Sencilla' }, { Id: 2, Nombre: 'Marcial' }, { Id: 3, Nombre: 'Exótica' }],
        };
        expect(opcionesDeExtraDeDote(dote, conRayo).map((opcion) => opcion.Nombre)).toEqual(['Daga', 'Red']);
    });
});
