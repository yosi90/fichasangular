import { normalizarCuentaComo } from './racial-mapper';
import {
    buildIdentidadPrerrequisitos,
    coincideClaveEntidad,
    existeCoincidenciaClaveEntidad,
    extraerIdsPositivos,
} from './identidad-prerrequisitos';

describe('identidad-prerrequisitos', () => {
    it('construye identidad basica para raza no mutada', () => {
        const identidad = buildIdentidadPrerrequisitos({
            Id: 10,
            Nombre: 'Humano',
            Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
            Subtipos: [{ Id: 11, Nombre: 'Humano' }],
        } as any, null);

        expect(identidad.razas.length).toBe(1);
        expect(identidad.razas[0].id).toBe(10);
        expect(identidad.tiposCriatura.length).toBe(1);
        expect(identidad.tiposCriatura[0].id).toBe(1);
        expect(identidad.subtipos.map((s) => s.nombre)).toEqual(['Humano']);
    });

    it('construye identidad dual con mutada + base y une subtipos', () => {
        const identidad = buildIdentidadPrerrequisitos(
            {
                Id: 20,
                Nombre: 'Prole de Bahamut',
                Tipo_criatura: { Id: 9, Nombre: 'Dragon' },
                Subtipos: [{ Id: 50, Nombre: 'Sangre de dragon' }],
            } as any,
            {
                Id: 10,
                Nombre: 'Humano',
                Tipo_criatura: { Id: 1, Nombre: 'Humanoide' },
                Subtipos: [{ Id: 11, Nombre: 'Humano' }],
            } as any,
            [{ Id: 11, Nombre: 'Humano' }, { Id: 51, Nombre: 'Planar' }],
        );

        expect(extraerIdsPositivos(identidad.razas)).toEqual([20, 10]);
        expect(extraerIdsPositivos(identidad.tiposCriatura)).toEqual([9, 1]);
        expect(extraerIdsPositivos(identidad.subtipos)).toEqual([50, 11, 51]);
    });

    it('cuenta como las razas y los tipos de sus rasgos (la sangre élfica del semielfo, la de gigante del semiogro)', () => {
        const semielfo = {
            Id: 6, Nombre: 'Semielfo', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' }, Subtipos: [],
            Raciales: [{ Id: 37, Nombre: 'Sangre élfica', Cuenta_como: [{ Catalogo: 'raza', Id: 24, Nombre: 'Elfo' }] }],
        } as any;
        const identidad = buildIdentidadPrerrequisitos(semielfo, null);
        expect(extraerIdsPositivos(identidad.razas)).toEqual([6, 24]);
        expect(existeCoincidenciaClaveEntidad(identidad.razas, 24, 'Elfo')).toBeTrue();
        // Con los rasgos que tiene ya (los que se le pasan), los de esos.
        const conRasgos = buildIdentidadPrerrequisitos(semielfo, null, [], [
            { Id: 1702, Nombre: 'Sangre de gigante (semiogro)', Cuenta_como: [{ Catalogo: 'tipo_criatura', Id: 10, Nombre: 'Gigante' }] },
        ]);
        expect(extraerIdsPositivos(conRasgos.razas)).toEqual([6]);
        expect(extraerIdsPositivos(conRasgos.tiposCriatura)).toEqual([1, 10]);
    });

    it('cuenta también los subtipos de la raza como la que cuenta (el enano de Midgard, el de los enanos), como la API', () => {
        const midgard = {
            Id: 480, Nombre: 'Enano de Midgard', Tipo_criatura: { Id: 2, Nombre: 'Ajeno' }, Subtipos: [{ Id: 8, Nombre: 'Nativo' }],
            Raciales: [{ Id: 35406, Nombre: 'Sangre enana', Cuenta_como: normalizarCuentaComo([
                { Catalogo: 'raza', Id: 10, Nombre: 'Enano', Subtipos: [{ Id: 3, Nombre: 'Enano' }] },
            ]) }],
        } as any;
        expect(extraerIdsPositivos(buildIdentidadPrerrequisitos(midgard, null).subtipos)).toEqual([8, 3]);
    });

    it('hace matching por id y por nombre normalizado', () => {
        const claves = [
            { id: 10, nombre: 'Humano' },
            { id: null, nombre: 'Sangre de dragón' },
        ];

        expect(coincideClaveEntidad(claves[0], 10, null)).toBeTrue();
        expect(coincideClaveEntidad(claves[1], null, 'sangre de dragon')).toBeTrue();
        expect(existeCoincidenciaClaveEntidad(claves, null, 'SANGRE DE DRAGON')).toBeTrue();
        expect(existeCoincidenciaClaveEntidad(claves, 77, 'elfo')).toBeFalse();
    });

    describe('los subtipos que incluye un tipo (C24, Races of the Dragon, pág. 4)', () => {
        const CATALOGO = [
            { Id: 3, Nombre: 'Sangre dracónica', Incluido_en_tipo: { Id: 7, Nombre: 'Dragón' } },
            { Id: 16, Nombre: 'Reptiliano', Incluido_en_tipo: null },
        ] as any;

        it('una raza de tipo dragón cuenta como si tuviera la sangre dracónica', () => {
            const dragonAzul = { Id: 30, Nombre: 'Dragón azul', Tipo_criatura: { Id: 7, Nombre: 'Dragón' }, Subtipos: [] } as any;
            const identidad = buildIdentidadPrerrequisitos(dragonAzul, null, [], null, { catalogoSubtipos: CATALOGO });
            expect(identidad.subtipos).toEqual([{ id: 3, nombre: 'Sangre dracónica' }]);
        });

        it('el tipo de ahora (el de sus plantillas) también cuenta; sin catálogo, no', () => {
            const humano = { Id: 1, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' }, Subtipos: [] } as any;
            expect(buildIdentidadPrerrequisitos(humano, null, [], null, { catalogoSubtipos: CATALOGO }).subtipos).toEqual([]);
            expect(buildIdentidadPrerrequisitos(humano, null, [], null,
                { catalogoSubtipos: CATALOGO, tipoActual: { Id: 7, Nombre: 'Dragón' } }).subtipos).toEqual([{ id: 3, nombre: 'Sangre dracónica' }]);
            expect(buildIdentidadPrerrequisitos(humano, null, [], null, { tipoActual: { Id: 7 } }).subtipos).toEqual([]);
        });

        it('cuenta el tipo que le dan sus plantillas para un prerrequisito de tipo (el semidragón: dragón)', () => {
            const humano = { Id: 1, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' }, Subtipos: [] } as any;
            const conPlantilla = buildIdentidadPrerrequisitos(humano, null, [], null, { tipoActual: { Id: 7, Nombre: 'Dragón' } });
            expect(extraerIdsPositivos(conPlantilla.tiposCriatura)).toEqual([7, 1]);
            expect(existeCoincidenciaClaveEntidad(conPlantilla.tiposCriatura, 7, 'Dragón')).toBeTrue();
            expect(extraerIdsPositivos(buildIdentidadPrerrequisitos(humano, null).tiposCriatura)).toEqual([1]);
        });

        it('el tipo efectivo (los requisitos de criatura de las clases): el de ahora y los que cuenta como, sin el de su raza', () => {
            const humano = {
                Id: 1, Nombre: 'Humano', Tipo_criatura: { Id: 1, Nombre: 'Humanoide' }, Subtipos: [],
                Raciales: [{ Id: 9, Nombre: 'Sangre de gigante', Cuenta_como: [{ Catalogo: 'tipo_criatura', Id: 10, Nombre: 'Gigante' }] }],
            } as any;
            const vampiro = buildIdentidadPrerrequisitos(humano, null, [], null, { tipoActual: { Id: 13, Nombre: 'Muerto viviente' } });
            expect(extraerIdsPositivos(vampiro.tiposEfectivos ?? [])).toEqual([13, 10]);
            // Sin plantillas, el de su raza.
            expect(extraerIdsPositivos(buildIdentidadPrerrequisitos(humano, null).tiposEfectivos ?? [])).toEqual([1, 10]);
        });
    });
});
