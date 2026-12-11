import { createRacialPlaceholder, normalizeRacial, normalizeRaciales } from './racial-mapper';
import { normalizarCamposCreacionRaza } from './raza-mapper';

describe('racial-mapper', () => {
    it('las habilidades que deja usar sin entrenar (caché `razas` 39); sin el dato, ninguna', () => {
        expect(normalizeRacial({ Id: 9, Nombre: 'Saber racial (rilkan)', Habilidades_sin_entrenar: [{ Id: 31, Nombre: 'Saber 1' }, { Nombre: 'Sin id' }] })
            .Habilidades_sin_entrenar).toEqual([{ Id: 31, Nombre: 'Saber 1' }]);
        expect(normalizeRacial({ Id: 2, Nombre: 'Visión en la oscuridad' }).Habilidades_sin_entrenar).toEqual([]);
    });

    it('el bonificador de la CD (caché `razas` 42, API 1.34.0); sin el dato, 0', () => {
        expect(normalizeRacial({ Id: 1, Nombre: 'Veneno (diablillo)', Caracteristica_cd: { Id: 3, Nombre: 'Constitución' }, Cd_bonificador: 2 })
            .Cd_bonificador).toBe(2);
        expect(normalizeRacial({ Id: 2, Nombre: 'Visión en la oscuridad' }).Cd_bonificador).toBe(0);
    });

    it('B8 (5): el ataque especial de la raza, solo si es verdad', () => {
        expect(normalizeRacial({ Id: 1, Nombre: 'Aliento', Ataque_especial: true }).Ataque_especial).toBeTrue();
        expect(normalizeRacial({ Id: 2, Nombre: 'Visión en la oscuridad' }).Ataque_especial).toBeUndefined();
    });

    it('N3: las manos de la raza; sin el dato, 2', () => {
        expect(normalizarCamposCreacionRaza({ Manos: 4 }).Manos).toBe(4);
        expect(normalizarCamposCreacionRaza({}).Manos).toBe(2);
    });

    it('normaliza un racial completo', () => {
        const racial = normalizeRacial({
            Id: 10,
            Nombre: 'Vision en la oscuridad',
            Descripcion: 'Descripcion de prueba',
            Opcional: 2,
            Dotes: [{ Id_dote: 5, Dote: 'Alerta', Id_extra: -1, Extra: 'No aplica' }],
            Habilidades: {
                Base: [{ Id_habilidad: 1, Habilidad: 'Avistar' }],
                Custom: [{ Id_habilidad: 2, Habilidad: 'Homebrew' }],
            },
            Caracteristicas: [{ Caracteristica: 'Destreza', Valor: 2 }],
            Salvaciones: [{ Salvacion: 'Reflejos', Valor: 1 }],
            Sortilegas: [{
                Conjuro: { Id: 99, Nombre: 'Luz' },
                Nivel_lanzador: '1',
                Usos_diarios: '3/dia',
            }],
            Ataques: [{ Descripcion: 'Mordisco 1d6' }],
            Prerrequisitos_flags: { raza: true, caracteristica_minima: false },
            Prerrequisitos: {
                raza: [{ id_raza: 2, raza: 'Elfo' }],
                caracteristica: [{ id_caracteristica: 2, cantidad: 13 }],
            },
        });

        expect(racial.Id).toBe(10);
        expect(racial.Nombre).toBe('Vision en la oscuridad');
        expect(racial.Opcional).toBe(2);
        expect(racial.Dotes.length).toBe(1);
        expect(racial.Habilidades.Base.length).toBe(1);
        expect(racial.Habilidades.Custom.length).toBe(1);
        expect(racial.Sortilegas[0].Conjuro.Id).toBe(99);
        expect(racial.Prerrequisitos_flags.raza).toBeTrue();
        expect(racial.Prerrequisitos_flags.caracteristica_minima).toBeFalse();
    });

    it('completa defaults seguros cuando faltan subcampos', () => {
        const racial = normalizeRacial({
            Nombre: 'Sin detalles',
        });

        expect(racial.Id).toBe(0);
        expect(racial.Nombre).toBe('Sin detalles');
        expect(racial.Descripcion).toBe('');
        expect(racial.Opcional).toBe(0);
        expect(racial.Dotes).toEqual([]);
        expect(racial.Habilidades.Base).toEqual([]);
        expect(racial.Habilidades.Custom).toEqual([]);
        expect(racial.Caracteristicas).toEqual([]);
        expect(racial.Salvaciones).toEqual([]);
        expect(racial.Sortilegas).toEqual([]);
        expect(racial.Ataques).toEqual([]);
        expect(racial.Prerrequisitos_flags.raza).toBeFalse();
        expect(racial.Prerrequisitos_flags.caracteristica_minima).toBeFalse();
        expect(racial.Prerrequisitos.raza).toEqual([]);
        expect(racial.Prerrequisitos.caracteristica).toEqual([]);
    });

    it('normaliza colecciones desde arrays y objetos indexados', () => {
        const desdeObjeto = normalizeRaciales({
            a: { Id: 1, Nombre: 'A' },
            b: { Id: 2, Nombre: 'B' },
        });
        const desdeArray = normalizeRaciales([
            { Id: 3, Nombre: 'C' },
            { Id: 4, Nombre: 'D' },
        ]);

        expect(desdeObjeto.map(r => r.Id)).toEqual([1, 2]);
        expect(desdeArray.map(r => r.Id)).toEqual([3, 4]);
    });

    it('normaliza claves legacy/minificadas en raciales', () => {
        const racial = normalizeRacial({
            i: 7,
            n: 'Sangre ancestral',
            d: 'Descripcion corta',
            o: 3,
            dot: [{ id_d: 3, n: 'Alerta', ie: -1, x: 'No aplica' }],
            hab: {
                b: [{ Id_habilidad: 1, Habilidad: 'Avistar' }],
                c: [{ Id_habilidad: 2, Habilidad: 'Saber local' }],
            },
            sor: [{ c: { Id: 5, Nombre: 'Luz' }, nl: '1', ud: '1/dia' }],
            ata: [{ d: 'Mordisco 1d4' }],
            prf: { r: 1, c: 0 },
            pre: { r: [{ id_raza: 2 }], c: [{ id_caracteristica: 4, cantidad: 13 }] },
        });

        expect(racial.Id).toBe(7);
        expect(racial.Nombre).toBe('Sangre ancestral');
        expect(racial.Descripcion).toBe('Descripcion corta');
        expect(racial.Opcional).toBe(3);
        expect(racial.Dotes[0].Id_dote).toBe(3);
        expect(racial.Habilidades.Base.length).toBe(1);
        expect(racial.Habilidades.Custom.length).toBe(1);
        expect(racial.Sortilegas[0].Conjuro.Id).toBe(5);
        expect(racial.Ataques[0].Descripcion).toBe('Mordisco 1d4');
        expect(racial.Prerrequisitos_flags.raza).toBeTrue();
        expect(racial.Prerrequisitos_flags.caracteristica_minima).toBeFalse();
        expect(racial.Prerrequisitos.raza.length).toBe(1);
        expect(racial.Prerrequisitos.caracteristica.length).toBe(1);
    });

    it('genera placeholder valido para raciales parciales', () => {
        const racial = createRacialPlaceholder('Sangre antigua');
        expect(racial.Id).toBe(0);
        expect(racial.Nombre).toBe('Sangre antigua');
        expect(racial.Dotes.length).toBe(0);
        expect(racial.Habilidades.Base.length).toBe(0);
    });

    it('fallback opcional desde alias legado o cuando no es numerico', () => {
        expect(normalizeRacial({ Nombre: 'A', opcional: '2' }).Opcional).toBe(2);
        expect(normalizeRacial({ Nombre: 'B', o: 4 }).Opcional).toBe(4);
        expect(normalizeRacial({ Nombre: 'C', o: 'x' }).Opcional).toBe(0);
    });

    it('el conjuro de las sortílegas usa el mapper común de conjuros (forma del contrato o de la caché)', () => {
        const racial = normalizeRacial({
            Nombre: 'Luz innata',
            Sortilegas: [{
                Conjuro: {
                    Id: 7,
                    Nombre: 'Luz',
                    Escuela: { Id: 2, Nombre: 'Evocación', Nombre_esp: 'Evocador', Prohibible: 1 },
                    Niveles_clase: [{ Id_clase: 3, Clase: 'Mago', Nivel: 0, Espontaneo: 0 }],
                },
                Nivel_lanzador: 1,
                Usos_diarios: '1/día',
            }],
        });

        const conjuro = racial.Sortilegas[0].Conjuro;
        expect(conjuro.Escuela).toEqual({ Id: 2, Nombre: 'Evocación', Nombre_especial: 'Evocador', Prohibible: true, Oficial: true });
        expect(conjuro.Nivel_clase).toEqual([{ Id_clase: 3, Clase: 'Mago', Nivel: 0, Espontaneo: false }]);
    });
});
