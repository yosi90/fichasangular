import { Clase } from 'src/app/interfaces/clase';
import { ClaseEvaluacionContexto, esClaseCompatibleConRestringida, evaluarElegibilidadClase, incumpleArmaDeSuDeidad, incumpleDeidadTutelar, incumpleLaVariante, motivoClaseSoloPnj, tiposDeLanzamientoDeClase } from './clase-elegibilidad';

function crearClaseBase(partial?: Partial<Clase>): Clase {
    return {
        Id: 1,
        Nombre: 'Clase test',
        Descripcion: '',
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
        Tipo_dado: { Id: 1, Nombre: 'd8' },
        Puntos_habilidad: { Id: 1, Valor: 2 },
        Nivel_max_claseo: 20,
        Mod_salv_conjuros: '',
        Conjuros: {
            Dependientes_alineamiento: false,
            Divinos: false,
            Arcanos: false,
            Psionicos: false,
            Conocidos_total: false,
            Conocidos_nivel_a_nivel: false,
            Dominio: false,
            puede_elegir_especialidad: false,
            Lanzamiento_espontaneo: false,
            Clase_origen: { Id: 0, Nombre: '' },
            Listado: [],
        },
        Roles: { Dps: false, Tanque: false, Support: false, Utilidad: false },
        Aumenta_clase_lanzadora: false,
        Es_predilecta: false,
        Prestigio: false,
        Tiene_prerrequisitos: true,
        Alineamiento: {
            Id: 0,
            Basico: { Id_basico: 0, Nombre: 'No aplica' },
            Ley: { Id_ley: 0, Nombre: 'No aplica' },
            Moral: { Id_moral: 0, Nombre: 'No aplica' },
            Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
            Descripcion: '',
        },
        Oficial: true,
        Competencias: { Armas: [], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] },
        Habilidades: { Base: [], Custom: [] },
        Idiomas: [],
        Desglose_niveles: [],
        Prerrequisitos_flags: {},
        Prerrequisitos: {
            subtipo: [],
            caracteristica: [],
            dg: [],
            dominio: [],
            nivel_escuela: [],
            ataque_base: [],
            reserva_psionica: [],
            lanzar_poder_psionico_nivel: [],
            conocer_poder_psionico: [],
            genero: [],
            competencia_arma: [],
            competencia_armadura: [],
            competencia_grupo_arma: [],
            competencia_grupo_armadura: [],
            dote_elegida: [],
            rangos_habilidad: [],
            idioma: [],
            alineamiento_requerido: [],
            alineamiento_prohibido: [],
            actitud_requerido: [],
            actitud_prohibido: [],
            lanzador_arcano: [],
            lanzador_divino: [],
            lanzar_conjuros_arcanos_nivel: [],
            lanzar_conjuros_divinos_nivel: [],
            conjuro_conocido: [],
            aptitud_especial: [],
            clase_especial: [],
            tamano_maximo: [],
            tamano_minimo: [],
            raza: [],
            no_raza: [],
        },
        ...partial,
    };
}

function crearContextoBase(): ClaseEvaluacionContexto {
    return {
        identidad: {
            razas: [{ id: 10, nombre: 'Humano' }],
            tiposCriatura: [{ id: 1, nombre: 'Humanoide' }],
            subtipos: [{ id: 20, nombre: 'Fuego' }],
        },
        caracteristicas: {
            Fuerza: 16,
            Destreza: 14,
            Constitucion: 12,
            Inteligencia: 13,
            Sabiduria: 10,
            Carisma: 8,
        },
        ataqueBase: 6,
        alineamiento: 'Legal bueno',
        genero: 'Macho',
        claseas: [{ id: 700, nombre: 'Furia', idExtra: 5, extra: 'Basica' }],
        habilidades: [{ id: 600, nombre: 'Acrobacias', rangos: 8, idExtra: 9, extra: 'Saltos' }],
        conjuros: [{ id: 500, nombre: 'Misil magico', idEscuela: 11, escuela: 'Evocacion' }],
        dotes: [{ id: 100, nombre: 'Ataque poderoso', idExtra: 0, extra: '' }],
        idiomas: [{ id: 200, nombre: 'Dracónico' }],
        dominios: [{ id: 300, nombre: 'Guerra' }],
        competenciasArmas: [{ id: 1, nombre: 'Espada larga' }],
        competenciasArmaduras: [{ id: 2, nombre: 'Armadura ligera' }],
        competenciasGrupoArmas: [{ id: 3, nombre: 'Armas marciales' }],
        competenciasGrupoArmaduras: [{ id: 4, nombre: 'Escudos' }],
        lanzador: { arcano: 6, divino: 4, psionico: 3 },
        nivelesConjuroMaximos: { arcano: 3, divino: 2, psionico: 2 },
        dgTotal: 7,
        reservaPsionica: 12,
        escuelaEspecialista: { id: 11, nombre: 'Evocacion', nivelArcano: 6 },
        tamanoId: 5,
    };
}

describe('clase-elegibilidad', () => {
    it('una clase solo de PNJ no la toma un PJ (Guía del DM, pág. 107)', () => {
        const combatiente = crearClaseBase({ Nombre: 'Combatiente', Clase_pnj: true, Solo_pnj: true });
        expect(motivoClaseSoloPnj(combatiente, 'pj')).toBe('Es una clase de PNJ: un personaje jugador no la puede tomar');
        // Sin tipo, es un PJ.
        expect(motivoClaseSoloPnj(combatiente, null)).not.toBeNull();
        expect(motivoClaseSoloPnj(combatiente, 'pnj')).toBeNull();
        // El aristócrata es de PNJ, pero un PJ también lo puede tomar.
        expect(motivoClaseSoloPnj(crearClaseBase({ Nombre: 'Aristócrata', Clase_pnj: true, Solo_pnj: false }), 'pj')).toBeNull();
    });

    it('retorna eligible cuando cumple prerrequisitos soportados', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                raza: true,
                caracteristica: true,
                ataque_base: true,
                alineamiento_requerido: true,
                genero: true,
                dote_elegida: true,
                idioma: true,
                subtipo: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                raza: [{ Id_raza: 10, opcional: 0 }],
                caracteristica: [{ Id_caracteristica: 1, Cantidad: 13, opcional: 0 }],
                ataque_base: [{ Cantidad: 5, opcional: 0 }],
                // Como los da la API: `Id_alineamiento` es la combinación (el LB «siempre», la 3) y el básico va aparte.
                alineamiento_requerido: [{ Id_alineamiento: 3, Id_alineamiento_basico: 1, Alineamiento_basico: 'Legal bueno', opcional: 0 }],
                genero: [{ Genero: 1, Genero_nombre: 'Macho', opcional: 0 }],
                dote_elegida: [{ Id_dote_prerrequisito: 100, Id_extra: -1, Extra_comodin: null, Opcional: 0 }],
                idioma: [{ Id_idioma: 200, opcional: 0 }],
                subtipo: [{ Id_subtipo: 20, opcional: 0 }],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('eligible');
    });

    it('el alineamiento de una clase de prestigio se compara con el básico, no con la combinación (Caballero protector: LB o LN)', () => {
        const caballeroProtector = crearClaseBase({
            Prerrequisitos_flags: { alineamiento_requerido: true },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                alineamiento_requerido: [
                    { Id_alineamiento: 3, Id_alineamiento_basico: 1, Alineamiento_basico: 'Legal bueno', Opcional: 1, Frase: 'Legal bueno' },
                    { Id_alineamiento: 73, Id_alineamiento_basico: 2, Alineamiento_basico: 'Legal neutral', Opcional: 1, Frase: 'Legal neutral' },
                ],
            },
        });

        expect(evaluarElegibilidadClase(caballeroProtector, { ...crearContextoBase(), alineamiento: 'Legal bueno' }).estado).toBe('eligible');
        expect(evaluarElegibilidadClase(caballeroProtector, { ...crearContextoBase(), alineamiento: 'Legal neutral' }).estado).toBe('eligible');
        // Antes, el 3 de la combinación se leía como el básico 3 y la clase se abría al legal maligno.
        expect(evaluarElegibilidadClase(caballeroProtector, { ...crearContextoBase(), alineamiento: 'Legal maligno' }).estado).toBe('blocked_failed');
    });

    it('el género que pide una clase se compara por el nombre que da la API (`Genero_nombre`)', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: { genero: true },
            Prerrequisitos: { ...crearClaseBase().Prerrequisitos, genero: [{ Genero: 2, Genero_nombre: 'Hembra', Opcional: 0, Frase: 'Género hembra' }] },
        });

        expect(evaluarElegibilidadClase(clase, { ...crearContextoBase(), genero: 'Hembra' }).estado).toBe('eligible');
        expect(evaluarElegibilidadClase(clase, { ...crearContextoBase(), genero: 'Macho' }).estado).toBe('blocked_failed');
    });

    it('retorna blocked_failed cuando falla un prerrequisito soportado', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                caracteristica: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                caracteristica: [{ Id_caracteristica: 1, Cantidad: 18, opcional: 0, Frase: 'Fuerza 18' }],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('blocked_failed');
        expect(res.razones).toEqual(['No cumple: Fuerza 18']);
    });

    it('retorna blocked_unknown cuando hay una flag desconocida activa', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: { foo_no_soportado: true } as any,
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('blocked_unknown');
    });

    it('soporta no_raza, alineamiento prohibido y actitud requerida/prohibida', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                no_raza: true,
                alineamiento_prohibido: true,
                actitud_requerido: true,
                actitud_prohibido: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                no_raza: [{ Id_raza: 99, opcional: 0 }],
                alineamiento_prohibido: [{ Id_alineamiento: 25, Id_alineamiento_basico: 9, Alineamiento_basico: 'Caótico maligno', opcional: 0 }],
                actitud_requerido: [{ Id_actitud: 1, opcional: 0 }],
                actitud_prohibido: [{ Id_actitud: 3, opcional: 0 }],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('eligible');
    });

    it('bloquea grupos opcionales cuando ninguno cumple', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                idioma: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                idioma: [
                    { Id_idioma: 999, opcional: 1, Frase: 'Hablar dracónico' },
                    { Id_idioma: 998, opcional: 1, Frase: 'Hablar infernal' },
                ],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('blocked_failed');
        expect(res.razones).toEqual(['No cumple: Hablar dracónico o Hablar infernal']);
    });

    it('resuelve grupo opcional global entre familias distintas', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                idioma: true,
                dote_elegida: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                idioma: [{ Id_idioma: 999, opcional: 1 }],
                dote_elegida: [{ Id_dote_prerrequisito: 100, Id_extra: -1, Extra_comodin: null, Opcional: 1 }],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('eligible');
    });

    it('evalúa prerrequisito de dominio cuando está soportado', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                dominio: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                dominio: [{ Id_dominio: 300, opcional: 0 }],
            },
        });

        const ok = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(ok.estado).toBe('eligible');

        const fallo = evaluarElegibilidadClase(clase, {
            ...crearContextoBase(),
            dominios: [{ id: 301, nombre: 'Ley' }],
        });
        expect(fallo.estado).toBe('blocked_failed');
    });

    it('evalúa repetido en dote_elegida', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                dote_elegida: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                dote_elegida: [{ Id_dote_prerrequisito: 100, Id_extra: -1, Extra_comodin: null, Repetido: 2, Opcional: 0 }],
            },
        });

        const fallo = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(fallo.estado).toBe('blocked_failed');

        const ok = evaluarElegibilidadClase(clase, {
            ...crearContextoBase(),
            dotes: [
                { id: 100, nombre: 'Ataque poderoso', idExtra: 0, extra: '' },
                { id: 100, nombre: 'Ataque poderoso', idExtra: 0, extra: '' },
            ],
        });
        expect(ok.estado).toBe('eligible');
    });

    it('dote_elegida con Extra_comodin «cualquiera» vale con la dote y cualquier extra', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                dote_elegida: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                dote_elegida: [{
                    Id_dote_prerrequisito: 100, Dote_prerrequisito: 'Soltura con una escuela de magia', Id_extra: 0, Extra: null,
                    Extra_comodin: 'cualquiera', Repetido: 0, Opcional: 0, Frase: 'Soltura con una escuela de magia (cualquier escuela)',
                }],
            },
        });

        const ok = evaluarElegibilidadClase(clase, {
            ...crearContextoBase(),
            dotes: [{ id: 100, nombre: 'Soltura con una escuela de magia', idExtra: 7, extra: 'Conjuración' }],
        });
        expect(ok.estado).toBe('eligible');

        const sinDote = evaluarElegibilidadClase(clase, { ...crearContextoBase(), dotes: [] });
        expect(sinDote.estado).toBe('blocked_failed');
        expect(sinDote.razones).toEqual(['No cumple: Soltura con una escuela de magia (cualquier escuela)']);
    });

    it('dote_elegida con un extra concreto exige ese extra', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                dote_elegida: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                dote_elegida: [{
                    Id_dote_prerrequisito: 4, Dote_prerrequisito: 'Soltura con un arma', Id_extra: 48, Extra: 'Arco corto',
                    Extra_comodin: null, Repetido: 0, Opcional: 0, Frase: 'Soltura con un arma (arco corto)',
                }],
            },
        });

        const ok = evaluarElegibilidadClase(clase, {
            ...crearContextoBase(),
            dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 48, extra: 'Arco corto' }],
        });
        expect(ok.estado).toBe('eligible');

        const otraArma = evaluarElegibilidadClase(clase, {
            ...crearContextoBase(),
            dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra: 50, extra: 'Arco largo' }],
        });
        expect(otraArma.estado).toBe('blocked_failed');
    });

    it('evalua familias extendidas de prerrequisitos de clase', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                habilidad_clase: true,
                clase_especial: true as any,
                competencia_arma: true,
                competencia_armadura: true,
                competencia_grupo_arma: true,
                competencia_grupo_armadura: true,
                conjuro_conocido: true,
                conocer_poder_psionico: true,
                dg: true,
                nivel_escuela: true,
                rangos_habilidad: true,
                lanzador_arcano: true,
                lanzador_divino: true,
                lanzar_conjuros_arcanos_nivel: true,
                lanzar_conjuros_divinos_nivel: true,
                lanzar_poder_psionico_nivel: true,
                reserva_psionica: true,
                tamano_maximo: true,
                tamano_minimo: true,
                aptitud_especial: true,
            } as any,
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                clase_especial: [{ Id_especial: 700, Id_extra: 5, opcional: 0 }],
                competencia_arma: [{ Id_arma: 1, opcional: 0 }],
                competencia_armadura: [{ Id_armadura: 2, opcional: 0 }],
                competencia_grupo_arma: [{ Id_grupo: 3, opcional: 0 }],
                competencia_grupo_armadura: [{ Id_grupo: 4, opcional: 0 }],
                conjuro_conocido: [{ Id_conjuro: 500, opcional: 0 }],
                conocer_poder_psionico: [{ Id_conjuro: 500, opcional: 0 }],
                dg: [{ Cantidad: 7, opcional: 0 }],
                nivel_escuela: [{ Id_escuela: 11, Cantidad: 6, opcional: 0 }],
                rangos_habilidad: [{ Id_habilidad: 600, Rangos: 8, Requiere_extra: 1, Extras: [{ Id_extra: 9, Extra: 'Saltos', Extra_comodin: null }], Opcional: 0 }],
                lanzador_arcano: [{ Nivel: 6, opcional: 0 }],
                lanzador_divino: [{ Nivel: 4, opcional: 0 }],
                lanzar_conjuros_arcanos_nivel: [{ Nivel: 3, opcional: 0 }],
                lanzar_conjuros_divinos_nivel: [{ Nivel: 2, opcional: 0 }],
                lanzar_poder_psionico_nivel: [{ Nivel: 2, opcional: 0 }],
                reserva_psionica: [{ Cantidad: 12, opcional: 0 }],
                tamano_maximo: [{ Id_tamano: 5, opcional: 0 }],
                tamano_minimo: [{ Id_tamano: 4, opcional: 0 }],
                aptitud_especial: [{
                    Id_aptitud_especial: 10, Aptitud_especial: 'Alas', Raciales: [{ Id: 41, Nombre: 'Aspecto de dragón (Alas)' }],
                    Especiales: [], Plantillas: [], Dotes: [], Opcional: 0, Frase: 'Alas',
                }],
            },
        });

        const res = evaluarElegibilidadClase(clase, { ...crearContextoBase(), raciales: [{ id: 41, nombre: 'Aspecto de dragón (Alas)' }] });
        expect(res.estado).toBe('eligible');
    });

    it('bloquea por tamano_maximo cuando no cumple el limite', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: {
                tamano_maximo: true,
            },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                tamano_maximo: [{ Id_tamano: 4, opcional: 0 }],
            },
        });

        const res = evaluarElegibilidadClase(clase, crearContextoBase());
        expect(res.estado).toBe('blocked_failed');
    });

    describe('rangos_habilidad con especialidad (Saber, Artesanía…)', () => {
        // Los cinco huecos de Saber de `GET /habilidades` admiten las mismas especialidades: son una familia.
        const ESPECIALIDADES_SABER = [51, 55, 59, 60];
        const saber = (id: number, rangos: number, idExtra: number | null, extra: string) => ({
            id, nombre: `Saber ${id - 31}`, rangos, idExtra, extra, idsExtras: ESPECIALIDADES_SABER,
        });
        const pedido = (idHabilidad: number, rangos: number, extras: Array<[number, string]>, requiereExtra = extras.length > 0, opcional = 0) => ({
            Id_habilidad: idHabilidad,
            Habilidad: `Saber ${idHabilidad - 31}`,
            Rangos: rangos,
            Requiere_extra: requiereExtra ? 1 : 0,
            Extras: extras.map(([Id_extra, Extra]) => ({ Id_extra, Extra, Extra_comodin: null })),
            Opcional: opcional,
            Frase: `Saber${extras.length > 0 ? ` (${extras.map(([, extra]) => extra.toLowerCase()).join(' o ')})` : ''} ${rangos} rangos`,
        });
        const claseConRangos = (rangos: Record<string, any>[]) => crearClaseBase({
            Prerrequisitos_flags: { rangos_habilidad: true },
            Prerrequisitos: { ...crearClaseBase().Prerrequisitos, rangos_habilidad: rangos as any },
        });
        // Como en la creación, el personaje tiene todos los huecos del catálogo, aunque sea sin rangos.
        const conTodosLosHuecos = (habilidades: NonNullable<ClaseEvaluacionContexto['habilidades']>) => [
            ...habilidades,
            ...[32, 33, 34, 35, 36].filter((id) => !habilidades.some((h) => h.id === id)).map((id) => saber(id, 0, null, '')),
        ];
        const evaluar = (rangos: Record<string, any>[], habilidades: NonNullable<ClaseEvaluacionContexto['habilidades']>) =>
            evaluarElegibilidadClase(claseConRangos(rangos), { ...crearContextoBase(), habilidades: conTodosLosHuecos(habilidades) });

        // Demonologista (Libro de oscuridad vil, pág. 57): Saber (arcano) 4 en el hueco Saber 1 y Saber (los planos) 8 en Saber 2.
        const demonologista = [pedido(32, 4, [[51, 'Arcano']]), pedido(33, 8, [[59, 'Los planos']])];

        it('demonologista: cumple con Saber (los planos) en otro hueco', () => {
            const res = evaluar(demonologista, [saber(32, 8, 59, 'Los planos'), saber(33, 2, 60, 'Religión'), saber(35, 4, 51, 'Arcano')]);
            expect(res.estado).toBe('eligible');
        });

        it('demonologista: Saber (religión) en el hueco pedido no cumple Saber (los planos)', () => {
            const res = evaluar(demonologista, [saber(32, 4, 51, 'Arcano'), saber(33, 8, 60, 'Religión')]);
            expect(res.estado).toBe('blocked_failed');
            expect(res.razones).toEqual(['No cumple: Saber (los planos) 8 rangos']);
        });

        it('demonologista: la especialidad sin los rangos no cumple', () => {
            const res = evaluar(demonologista, [saber(32, 4, 51, 'Arcano'), saber(34, 7, 59, 'Los planos')]);
            expect(res.estado).toBe('blocked_failed');
        });

        it('Saber (cualquiera): vale cualquier hueco con su especialidad', () => {
            const cualquiera = [pedido(32, 4, [], true)];
            expect(evaluar(cualquiera, [saber(32, 0, null, ''), saber(36, 4, 55, 'Historia')]).estado).toBe('eligible');
            expect(evaluar(cualquiera, [saber(32, 3, 51, 'Arcano'), saber(36, 2, 55, 'Historia')]).estado).toBe('blocked_failed');
        });

        it('Saber (arcano o religión): vale cualquiera de las dos', () => {
            const unaDeDos = [pedido(32, 5, [[51, 'Arcano'], [60, 'Religión']])];
            expect(evaluar(unaDeDos, [saber(34, 5, 60, 'Religión')]).estado).toBe('eligible');
            expect(evaluar(unaDeDos, [saber(34, 5, 59, 'Los planos')]).estado).toBe('blocked_failed');
        });

        it('siervo de Demogorgon: el Saber sin especialidad es otro distinto de los que ya pide', () => {
            const siervo = [pedido(32, 2, [[51, 'Arcano']]), pedido(33, 2, [[60, 'Religión']]), pedido(34, 2, [], false)];
            const arcanoYReligion = [saber(32, 2, 51, 'Arcano'), saber(33, 2, 60, 'Religión'), saber(34, 0, null, '')];
            expect(evaluar(siervo, arcanoYReligion).estado).toBe('blocked_failed');
            expect(evaluar(siervo, [...arcanoYReligion, saber(36, 2, 59, 'Los planos')]).estado).toBe('eligible');
        });

        it('dos Saber (cualquiera) necesitan dos especialidades', () => {
            const dos = [pedido(32, 10, [], true), pedido(33, 4, [], true)];
            expect(evaluar(dos, [saber(32, 10, 51, 'Arcano')]).estado).toBe('blocked_failed');
            expect(evaluar(dos, [saber(32, 10, 51, 'Arcano'), saber(34, 4, 55, 'Historia')]).estado).toBe('eligible');
        });

        it('una habilidad sin familia se busca por su hueco', () => {
            const piruetas = [{ Id_habilidad: 30, Habilidad: 'Piruetas', Rangos: 4, Requiere_extra: 0, Extras: [], Opcional: 0 }];
            expect(evaluar(piruetas, [{ id: 30, nombre: 'Piruetas', rangos: 4, idExtra: null, extra: '' }]).estado).toBe('eligible');
            expect(evaluar(piruetas, [{ id: 31, nombre: 'Saltar', rangos: 9, idExtra: null, extra: '' }]).estado).toBe('blocked_failed');
        });
    });

    describe('aptitud_especial', () => {
        const claseConAptitud = (aptitud: Record<string, any>) => crearClaseBase({
            Prerrequisitos_flags: { aptitud_especial: true },
            Prerrequisitos: { ...crearClaseBase().Prerrequisitos, aptitud_especial: [aptitud as any] },
        });
        const armaDeAliento = {
            Id_aptitud_especial: 13, Aptitud_especial: 'Arma de aliento',
            Raciales: [{ Id: 74, Nombre: 'Arma de aliento (dragón azul)' }],
            Especiales: [{ Id: 2388, Nombre: 'Arma de aliento' }],
            Plantillas: [{ Id: 6, Nombre: 'Semidragón' }], Dotes: [],
            Opcional: 0, Frase: 'Arma de aliento',
        };

        it('se cumple con un especial de clase que la otorga', () => {
            const ctx = { ...crearContextoBase(), claseas: [{ id: 2388, nombre: 'Arma de aliento', idExtra: null, extra: '' }] };
            expect(evaluarElegibilidadClase(claseConAptitud(armaDeAliento), ctx).estado).toBe('eligible');
        });

        it('se cumple con una plantilla que la otorga', () => {
            const ctx = { ...crearContextoBase(), plantillas: [{ id: 6, nombre: 'Semidragón' }] };
            expect(evaluarElegibilidadClase(claseConAptitud(armaDeAliento), ctx).estado).toBe('eligible');
        });

        it('no se cumple sin ninguno de los que la otorgan', () => {
            const res = evaluarElegibilidadClase(claseConAptitud(armaDeAliento), crearContextoBase());
            expect(res.estado).toBe('blocked_failed');
            expect(res.razones).toEqual(['No cumple: Arma de aliento']);
        });

        it('sin equivalencias se deja elegir con un aviso', () => {
            const res = evaluarElegibilidadClase(claseConAptitud({
                Id_aptitud_especial: 11, Aptitud_especial: 'Cuerpo o ataque flexible', Raciales: [], Especiales: [], Plantillas: [], Dotes: [],
                Opcional: 0, Frase: 'Cuerpo o ataque flexible',
            }), crearContextoBase());
            expect(res.estado).toBe('eligible');
            expect(res.razones).toEqual([]);
            expect(res.advertencias).toEqual(['La web no puede comprobar este requisito: Cuerpo o ataque flexible']);
        });
    });

    describe('solo por alineamiento (por el tipo, no por el texto de la frase)', () => {
        const clase = (flags: Record<string, boolean>, prerrequisitos: Record<string, any[]>) => crearClaseBase({
            Prerrequisitos_flags: flags as any,
            Prerrequisitos: { ...crearClaseBase().Prerrequisitos, ...prerrequisitos } as any,
        });

        it('un alineamiento requerido con la frase corta («No cumple: Neutral bueno») cuenta como solo por alineamiento', () => {
            const res = evaluarElegibilidadClase(clase(
                { alineamiento_requerido: true },
                { alineamiento_requerido: [{ Id_alineamiento: 23, Id_alineamiento_basico: 4, Alineamiento_basico: 'Neutral bueno', Opcional: 0, Frase: 'Neutral bueno' }] },
            ), crearContextoBase());
            expect(res.estado).toBe('blocked_failed');
            expect(res.razones).toEqual(['No cumple: Neutral bueno']);
            expect(res.soloPorAlineamiento).toBeTrue();
        });

        it('una actitud («No cumple: Cualquier alineamiento caótico») también', () => {
            const res = evaluarElegibilidadClase(clase(
                { actitud_requerido: true },
                { actitud_requerido: [{ Id_actitud: 3, Opcional: 0, Frase: 'Cualquier alineamiento caótico' }] },
            ), crearContextoBase());
            expect(res.razones).toEqual(['No cumple: Cualquier alineamiento caótico']);
            expect(res.soloPorAlineamiento).toBeTrue();
        });

        it('un grupo de alineamientos alternativos que no se cumple también', () => {
            const res = evaluarElegibilidadClase(clase(
                { alineamiento_requerido: true },
                {
                    alineamiento_requerido: [
                        { Id_alineamiento: 23, Id_alineamiento_basico: 4, Alineamiento_basico: 'Neutral bueno', Opcional: 1, Frase: 'Neutral bueno' },
                        { Id_alineamiento: 22, Id_alineamiento_basico: 7, Alineamiento_basico: 'Caótico bueno', Opcional: 1, Frase: 'Caótico bueno' },
                    ],
                },
            ), crearContextoBase());
            expect(res.razones).toEqual(['No cumple: Neutral bueno o Caótico bueno']);
            expect(res.soloPorAlineamiento).toBeTrue();
        });

        it('si además falla otro prerrequisito, no es solo por alineamiento', () => {
            const res = evaluarElegibilidadClase(clase(
                { alineamiento_prohibido: true, ataque_base: true },
                {
                    alineamiento_prohibido: [{ Id_alineamiento: 3, Id_alineamiento_basico: 1, Alineamiento_basico: 'Legal bueno', Opcional: 0, Frase: 'No legal bueno' }],
                    ataque_base: [{ Cantidad: 10, Opcional: 0, Frase: 'Ataque base +10' }],
                },
            ), crearContextoBase());
            expect(res.estado).toBe('blocked_failed');
            expect(res.soloPorAlineamiento).toBeFalse();
        });
    });

    it('evalúa los prerrequisitos de Magic of Incarnum con su bandera (nivel de moldeador, sin lanzador arcano)', () => {
        const clase = crearClaseBase({
            Prerrequisitos_flags: { nivel_moldeador: true, sin_lanzador_arcano: true },
            Prerrequisitos: {
                ...crearClaseBase().Prerrequisitos,
                nivel_moldeador: [{ Nivel: 5, Opcional: 0, Frase: 'Moldeador de nivel 5' }],
                sin_lanzador_arcano: [{ Opcional: 0, Frase: 'No tener niveles de lanzador arcano' }],
            },
        });
        const contexto = crearContextoBase();
        const sinIncarnum = evaluarElegibilidadClase(clase, { ...contexto, lanzador: { arcano: 0, divino: 0, psionico: 0 } });
        expect(sinIncarnum.estado).toBe('blocked_failed');
        expect(sinIncarnum.razones).toEqual(['No cumple: Moldeador de nivel 5']);
        const moldeador = { reserva: 5, nivelMoldeador: 5, fusiones: 4, vinculos: 1, chakrasVinculables: [34] };
        expect(evaluarElegibilidadClase(clase, { ...contexto, incarnum: moldeador, lanzador: { arcano: 0, divino: 0, psionico: 0 } }).estado)
            .toBe('eligible');
        expect(evaluarElegibilidadClase(clase, { ...contexto, incarnum: moldeador, lanzador: { arcano: 1, divino: 0, psionico: 0 } }).razones)
            .toEqual(['No cumple: No tener niveles de lanzador arcano']);
    });

    describe('los requisitos de criatura (fase 5 del roadmap de personajes)', () => {
        const clase = (flags: Record<string, boolean>, prer: Record<string, any[]>) =>
            crearClaseBase({ Prerrequisitos_flags: flags as any, Prerrequisitos: prer as any });
        const noMuerto = { Id_tipo_criatura: 13, Tipo_criatura: 'Muerto viviente', Opcional: 0, Frase: 'Criatura que no es de tipo muerto viviente' };

        it('el tipo de criatura pedido y el prohibido, con el tipo de ahora (con sus plantillas)', () => {
            const soloNoMuertos = clase({ tipo_criatura: true }, { tipo_criatura: [{ ...noMuerto, Frase: 'Criatura de tipo muerto viviente' }] });
            const sinNoMuertos = clase({ tipo_criatura_prohibido: true }, { tipo_criatura_prohibido: [noMuerto] });
            const humano = crearContextoBase();
            expect(evaluarElegibilidadClase(soloNoMuertos, humano).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadClase(sinNoMuertos, humano).estado).toBe('eligible');
            // El vampiro humano: muerto viviente ahora; su raza sigue siendo de humanoide, pero no cuenta para la clase.
            const vampiro = {
                ...humano,
                identidad: {
                    ...humano.identidad,
                    tiposCriatura: [{ id: 13, nombre: 'Muerto viviente' }, { id: 1, nombre: 'Humanoide' }],
                    tiposEfectivos: [{ id: 13, nombre: 'Muerto viviente' }],
                },
            };
            expect(evaluarElegibilidadClase(soloNoMuertos, vampiro).estado).toBe('eligible');
            const fallo = evaluarElegibilidadClase(sinNoMuertos, vampiro);
            expect(fallo.estado).toBe('blocked_failed');
            expect(fallo.razones).toEqual(['No cumple: Criatura que no es de tipo muerto viviente']);
            const soloHumanoides = clase({ tipo_criatura: true }, { tipo_criatura: [{ Id_tipo_criatura: 1, Tipo_criatura: 'Humanoide', Opcional: 0 }] });
            expect(evaluarElegibilidadClase(soloHumanoides, vampiro).estado).toBe('blocked_failed');
        });

        it('el tipo «Cualquiera» lo cumple cualquiera', () => {
            const cualquiera = { Id_tipo_criatura: 0, Tipo_criatura: 'Cualquiera', Tipo_criatura_comodin: 'cualquiera', Opcional: 0 };
            expect(evaluarElegibilidadClase(clase({ tipo_criatura: true }, { tipo_criatura: [cualquiera] }), crearContextoBase()).estado).toBe('eligible');
        });

        it('el subtipo prohibido', () => {
            const sinFuego = clase({ subtipo_prohibido: true }, { subtipo_prohibido: [{ Id_subtipo: 20, Subtipo: 'Fuego', Opcional: 0 }] });
            expect(evaluarElegibilidadClase(sinFuego, crearContextoBase()).estado).toBe('blocked_failed');
            const sinFrio = clase({ subtipo_prohibido: true }, { subtipo_prohibido: [{ Id_subtipo: 21, Subtipo: 'Frío', Opcional: 0 }] });
            expect(evaluarElegibilidadClase(sinFrio, crearContextoBase()).estado).toBe('eligible');
        });

        it('la característica con un máximo', () => {
            // Inteligencia 13.
            const torpe = (maximo: number | null) => clase({ caracteristica: true },
                { caracteristica: [{ Id_caracteristica: 4, Caracteristica: 'Inteligencia', Cantidad: 3, Maximo: maximo, Opcional: 0 }] });
            expect(evaluarElegibilidadClase(torpe(10), crearContextoBase()).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadClase(torpe(13), crearContextoBase()).estado).toBe('eligible');
            expect(evaluarElegibilidadClase(torpe(null), crearContextoBase()).estado).toBe('eligible');
        });

        it('un grupo «uno de estos» con el tipo y el subtipo', () => {
            const grupo = clase({ tipo_criatura: true, subtipo: true }, {
                tipo_criatura: [{ ...noMuerto, Opcional: 1 }],
                subtipo: [{ Id_subtipo: 20, Subtipo: 'Fuego', Opcional: 1 }],
            });
            expect(evaluarElegibilidadClase(grupo, crearContextoBase()).estado).toBe('eligible');
        });
    });

    describe('la deidad tutelar (la Hoja brillante de Heironeous, El divino completo, pág. 46)', () => {
        const hoja = crearClaseBase({
            Prerrequisitos_flags: { deidad: true } as any,
            Prerrequisitos: { deidad: [{ Id_deidad: 9, Deidad: 'Heironeous', Opcional: 0, Frase: 'Deidad tutelar: Heironeous' }] } as any,
        });

        it('solo con esa deidad, por su id o por su nombre', () => {
            expect(evaluarElegibilidadClase(hoja, { ...crearContextoBase(), deidad: { id: 9, nombre: 'Heironeous' } }).estado).toBe('eligible');
            expect(evaluarElegibilidadClase(hoja, { ...crearContextoBase(), deidad: { id: null, nombre: 'heironeous' } }).estado).toBe('eligible');
            const otra = evaluarElegibilidadClase(hoja, { ...crearContextoBase(), deidad: { id: 18, nombre: 'Pelor' } });
            expect(otra.estado).toBe('blocked_failed');
            expect(otra.razones).toEqual(['No cumple: Deidad tutelar: Heironeous']);
            expect(evaluarElegibilidadClase(hoja, crearContextoBase()).estado).toBe('blocked_failed');
        });

        it('lo que la corrección no deja quitar', () => {
            expect(incumpleDeidadTutelar(hoja, { id: 9, nombre: 'Heironeous' })).toEqual([]);
            expect(incumpleDeidadTutelar(hoja, null)).toEqual(['No cumple: Deidad tutelar: Heironeous']);
            expect(incumpleDeidadTutelar(crearClaseBase(), null)).toEqual([]);
        });
    });

    describe('la Soltura con un arma con el arma predilecta de su deidad (el cruzado divino, El divino completo, pág. 30)', () => {
        const soltura = {
            Id_dote_prerrequisito: 4, Dote_prerrequisito: 'Soltura con un arma', Id_extra: -1, Extra: 'El arma predilecta de su deidad',
            Extra_arma_deidad: true, Repetido: 0, Opcional: 0, Frase: 'Soltura con un arma (el arma predilecta de su deidad)',
        };
        const cruzado = crearClaseBase({
            Prerrequisitos_flags: { dote_elegida: true } as any,
            Prerrequisitos: { dote_elegida: [soltura] } as any,
        });
        const conSoltura = (idExtra: number) => ({
            ...crearContextoBase(),
            dotes: [{ id: 4, nombre: 'Soltura con un arma', idExtra, extra: '' }],
        });

        it('solo con el arma de su deidad', () => {
            const heironeous = { id: 9, nombre: 'Heironeous', idArma: 30 };
            expect(evaluarElegibilidadClase(cruzado, { ...conSoltura(30), deidad: heironeous }).estado).toBe('eligible');
            const otraArma = evaluarElegibilidadClase(cruzado, { ...conSoltura(8), deidad: heironeous });
            expect(otraArma.estado).toBe('blocked_failed');
            expect(otraArma.razones).toEqual(['No cumple: Soltura con un arma (el arma predilecta de su deidad)']);
            // Con una deidad sin arma predilecta, no la cumple.
            expect(evaluarElegibilidadClase(cruzado, { ...conSoltura(30), deidad: { id: 5, nombre: 'Sin arma', idArma: null } }).estado).toBe('blocked_failed');
        });

        it('sin deidad no se sabe el arma: con la dote, un aviso de que no se puede comprobar; sin ella, no la cumple (H4)', () => {
            const sinDeidad = evaluarElegibilidadClase(cruzado, conSoltura(30));
            expect(sinDeidad.estado).toBe('eligible');
            expect(sinDeidad.advertencias).toEqual(['La web no puede comprobar este requisito: Soltura con un arma (el arma predilecta de su deidad)']);
            expect(evaluarElegibilidadClase(cruzado, crearContextoBase()).estado).toBe('blocked_failed');
        });

        it('lo que la corrección no deja romper al cambiar de deidad', () => {
            const dotes = [{ idDote: 4, idExtra: 30 }];
            expect(incumpleArmaDeSuDeidad(cruzado, { id: 9, nombre: 'Heironeous', idArma: 30 }, dotes)).toEqual([]);
            expect(incumpleArmaDeSuDeidad(cruzado, { id: 18, nombre: 'Pelor', idArma: 8 }, dotes))
                .toEqual(['Soltura con un arma (el arma predilecta de su deidad)']);
            expect(incumpleArmaDeSuDeidad(crearClaseBase(), null, dotes)).toEqual([]);
        });
    });

    describe('una dote con su extra (API 1.95.0)', () => {
        const pide = (mas: Record<string, unknown>) => crearClaseBase({
            Prerrequisitos_flags: { dote_elegida: true } as any,
            Prerrequisitos: { dote_elegida: [{
                Id_dote_prerrequisito: 4, Dote_prerrequisito: 'Soltura con un arma', Id_extra: 0, Extra: null, Extra_comodin: 'cualquiera',
                Repetido: 0, Opcional: 0, Frase: 'Soltura con un arma', ...mas,
            }] } as any,
        });
        const estado = (clase: Clase, dote: Record<string, unknown>) => evaluarElegibilidadClase(clase, {
            ...crearContextoBase(), dotes: [{ id: 4, nombre: 'Soltura con un arma', extra: '', ...dote } as any],
        }).estado;

        it('cualquiera, también con el -1 de los datos (el kensai)', () => {
            expect(estado(pide({ Id_extra: -1 }), { idExtra: 30 })).toBe('eligible');
        });

        it('solo las de su filtro (el derviche: cortante de cuerpo a cuerpo)', () => {
            const derviche = pide({ Filtro_extra: { Id: 1, Nombre: 'cualquier arma cortante de cuerpo a cuerpo', Arma_natural: false }, Extras_validos: [30, 42] });
            expect(estado(derviche, { idExtra: 30 })).toBe('eligible');
            expect(estado(derviche, { idExtra: 21 })).toBe('blocked_failed');
            expect(estado(derviche, { idExtra: 30, armaNatural: true })).toBe('blocked_failed');
            expect(estado(pide({ Extras_validos: [] }), { idExtra: 30 })).toBe('blocked_failed');
        });

        it('un arma natural, por el filtro de las naturales (el devorador de almas)', () => {
            const devorador = pide({ Filtro_extra: { Id: 2, Nombre: 'cualquier arma natural', Arma_natural: true }, Extras_validos: [73] });
            expect(estado(devorador, { idExtra: 3, armaNatural: true })).toBe('eligible');
            expect(estado(devorador, { idExtra: 73 })).toBe('eligible');
            expect(estado(devorador, { idExtra: 30 })).toBe('blocked_failed');
        });
    });

    describe('la tanda 8d de las reglas épicas', () => {
        const asolador = () => crearClaseBase({
            Prerrequisitos_flags: { ex_clase: true } as any,
            Prerrequisitos: { ex_clase: [{ Id_clase: 5, Clase: 'Druida', Nivel_conjuro: 3, Nivel_minimo: 5, Opcional: 0, Frase: 'Ser un ex druida que podía lanzar conjuros de druida de 3.er nivel' }] } as any,
        });

        it('ser ex de otra clase: en el alta no hay ninguna', () => {
            const resultado = evaluarElegibilidadClase(asolador(), crearContextoBase());
            expect(resultado.estado).toBe('blocked_failed');
            expect(resultado.razones).toEqual(['No cumple: Ser un ex druida que podía lanzar conjuros de druida de 3.er nivel']);
        });

        it('ser ex de otra clase con el nivel en ella que le daba esos conjuros', () => {
            expect(evaluarElegibilidadClase(asolador(), { ...crearContextoBase(), exClases: [{ id: 5, nivel: 5 }] }).estado).toBe('eligible');
            expect(evaluarElegibilidadClase(asolador(), { ...crearContextoBase(), exClases: [{ id: 5, nivel: 4 }] }).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadClase(asolador(), { ...crearContextoBase(), exClases: [{ id: 7, nivel: 20 }] }).estado).toBe('blocked_failed');
            const sinConjuros = crearClaseBase({
                Prerrequisitos_flags: { ex_clase: true } as any,
                Prerrequisitos: { ex_clase: [{ Id_clase: 5, Clase: 'Druida', Nivel_conjuro: null, Nivel_minimo: null, Opcional: 0, Frase: 'Ser un ex druida' }] } as any,
            });
            expect(evaluarElegibilidadClase(sinConjuros, { ...crearContextoBase(), exClases: [{ id: 5, nivel: 1 }] }).estado).toBe('eligible');
            // Pide conjuros que su tabla nunca daba: no se cumple.
            const nunca = crearClaseBase({
                Prerrequisitos_flags: { ex_clase: true } as any,
                Prerrequisitos: { ex_clase: [{ Id_clase: 5, Clase: 'Druida', Nivel_conjuro: 9, Nivel_minimo: null, Opcional: 0, Frase: 'x' }] } as any,
            });
            expect(evaluarElegibilidadClase(nunca, { ...crearContextoBase(), exClases: [{ id: 5, nivel: 20 }] }).estado).toBe('blocked_failed');
        });
    });

    describe('la tanda 8c de las reglas épicas', () => {
        it('un requisito que confirma el jugador o el máster cuenta como cumplido, con su aviso', () => {
            const centinela = crearClaseBase({
                Prerrequisitos_flags: { narrativo: true } as any,
                Prerrequisitos: { narrativo: [{ Texto: 'Residir en una ciudad semiplano, como Unión', Opcional: 0, Frase: 'Residir en una ciudad semiplano, como Unión' }] } as any,
            });
            const resultado = evaluarElegibilidadClase(centinela, crearContextoBase());
            expect(resultado.estado).toBe('eligible');
            expect(resultado.advertencias).toContain('Requisito que confirma el jugador o el máster: Residir en una ciudad semiplano, como Unión');
        });
    });

    describe('la tanda 8a de las reglas épicas', () => {
        it('la deidad tutelar: cualquier deidad, también con la bandera y sin filas', () => {
            const emisario = crearClaseBase({
                Prerrequisitos_flags: { deidad_patrona: true } as any,
                Prerrequisitos: { deidad_patrona: [{ Opcional: 0, Frase: 'Tener una deidad tutelar' }] } as any,
            });
            expect(evaluarElegibilidadClase(emisario, { ...crearContextoBase(), deidad: { id: 18, nombre: 'Pelor' } }).estado).toBe('eligible');
            const sinDeidad = evaluarElegibilidadClase(emisario, crearContextoBase());
            expect(sinDeidad.estado).toBe('blocked_failed');
            expect(sinDeidad.razones).toEqual(['No cumple: Tener una deidad tutelar']);
            const sinFilas = crearClaseBase({ Prerrequisitos_flags: { deidad_patrona: true } as any });
            expect(evaluarElegibilidadClase(sinFilas, crearContextoBase()).estado).toBe('blocked_failed');
        });

        it('un grado de un especial que se suma entre clases se cumple con el total («Ataque furtivo +3d6»)', () => {
            const pide = crearClaseBase({
                Prerrequisitos_flags: { aptitud_especial: false, clase_especial: true } as any,
                Prerrequisitos: { clase_especial: [{ Id_especial: 7, Clase_especial: 'Ataque furtivo', Id_extra: 55, Extra: '3d6', Opcional: 0, Frase: 'Ataque furtivo +3d6' }] } as any,
            });
            const grados = (total: number) => [{ idEspecial: 7, especial: 'Ataque furtivo', total, extra: `${total}d6`, origenes: [] }];
            const claseas = [{ id: 7, nombre: 'Ataque furtivo', idExtra: 54, extra: '2d6' }];
            expect(evaluarElegibilidadClase(pide, { ...crearContextoBase(), claseas, gradosSumados: grados(4) }).estado).toBe('eligible');
            expect(evaluarElegibilidadClase(pide, { ...crearContextoBase(), claseas, gradosSumados: grados(2) }).estado).toBe('blocked_failed');
            // Sin los totales, la comparación de siempre (el extra exacto).
            expect(evaluarElegibilidadClase(pide, { ...crearContextoBase(), claseas }).estado).toBe('blocked_failed');
        });
    });

    describe('la tanda 8b de las reglas épicas', () => {
        it('la salvación base mínima (el diabolista, Voluntad +5), con lo que diga el contexto', () => {
            const diabolista = crearClaseBase({
                Prerrequisitos_flags: { salvacion_minimo: true } as any,
                Prerrequisitos: { salvacion_minimo: [{ Fortaleza: 0, Reflejos: 0, Voluntad: 5, Opcional: 0, Frase: 'Salvación base de Voluntad +5' }] } as any,
            });
            const con = (Voluntad: number) => ({ ...crearContextoBase(), salvacionesBase: { fortaleza: 6, reflejos: 0, voluntad: Voluntad } });
            expect(evaluarElegibilidadClase(diabolista, con(5)).estado).toBe('eligible');
            const corta = evaluarElegibilidadClase(diabolista, con(4));
            expect(corta.estado).toBe('blocked_failed');
            expect(corta.razones).toEqual(['No cumple: Salvación base de Voluntad +5']);
            expect(evaluarElegibilidadClase(diabolista, crearContextoBase()).estado).toBe('blocked_unknown');
        });

        it('«poder lanzar» como conjuro arcano solo vale desde una clase arcana (la bruja del mar)', () => {
            const bruja = crearClaseBase({
                Prerrequisitos_flags: { conjuro_conocido: true } as any,
                Prerrequisitos: { conjuro_conocido: [{ Id_conjuro: 40, Conjuro: 'Controlar las aguas', Opcional: 0, Tipo_lanzamiento: 'arcano', Frase: 'Poder lanzar el conjuro Controlar las aguas como conjuro arcano' }] } as any,
            });
            const conjuro = (tipos: string[]) => [{ id: 40, nombre: 'Controlar las aguas', idEscuela: null, escuela: '', tipos }];
            expect(evaluarElegibilidadClase(bruja, { ...crearContextoBase(), conjuros: conjuro(['arcano']) }).estado).toBe('eligible');
            expect(evaluarElegibilidadClase(bruja, { ...crearContextoBase(), conjuros: conjuro(['divino']) }).estado).toBe('blocked_failed');
            expect(evaluarElegibilidadClase(bruja, { ...crearContextoBase(), conjuros: conjuro(['divino', 'arcano']) }).estado).toBe('eligible');
            expect(tiposDeLanzamientoDeClase({ Conjuros: { Arcanos: true, Divinos: false } } as any)).toEqual(['arcano']);
            expect(tiposDeLanzamientoDeClase(null)).toEqual([]);
        });
    });

    it('las clases compatibles con una restringida, por su id (el paladín y el hospitalario)', () => {
        const paladin = crearClaseBase({ Multiclase_restringida: true, Clases_multiclase_compatibles: [{ Id: 189, Nombre: 'Hospitalario' }] });
        expect(esClaseCompatibleConRestringida(paladin, 189)).toBeTrue();
        expect(esClaseCompatibleConRestringida(paladin, 7)).toBeFalse();
        expect(esClaseCompatibleConRestringida(crearClaseBase(), 189)).toBeFalse();
    });

    it('las compatibles con condición: el pícaro del paladín inquisidor y las arcanas del monje puño iluminado', () => {
        const paladin = crearClaseBase({
            Multiclase_restringida: true,
            Clases_multiclase_compatibles: [{ Id: 12, Nombre: 'Pícaro', Condicion: { Id: 364, Nombre: 'Inquisidor azote de sombras' } }],
        });
        expect(esClaseCompatibleConRestringida(paladin, 12, { tiene: [11, 364] })).toBeTrue();
        expect(esClaseCompatibleConRestringida(paladin, 12, { tiene: [11] })).toBeFalse();
        expect(esClaseCompatibleConRestringida(paladin, 12)).toBeFalse();

        const monje = crearClaseBase({
            Multiclase_restringida: true,
            Clases_multiclase_lanzadoras: [{ Arcanos: true, Divinos: false, Condicion: { Id: 239, Nombre: 'Puño iluminado' } }],
        });
        // Lanza quien tiene conjuros diarios en su tabla (-1 es «sin acceso»).
        const conDiarios = [{ Nivel: 1, Conjuros_diarios: { Nivel_0: 3, Nivel_1: 1 } }] as any;
        const sinDiarios = [{ Nivel: 1, Conjuros_diarios: { Nivel_0: -1, Nivel_1: -1 } }] as any;
        const mago = crearClaseBase({ Id: 9, Desglose_niveles: conDiarios, Conjuros: { ...crearClaseBase().Conjuros, Arcanos: true } });
        const archimago = crearClaseBase({ Id: 500, Aumenta_clase_lanzadora: true, Desglose_niveles: conDiarios, Conjuros: { ...crearClaseBase().Conjuros, Arcanos: true } });
        const clerigo = crearClaseBase({ Id: 4, Desglose_niveles: conDiarios, Conjuros: { ...crearClaseBase().Conjuros, Divinos: true } });
        // El brujo arcano tiene la marca arcana por sus invocaciones, sin conjuros diarios (AC pág. 18): cierra al monje.
        const brujo = crearClaseBase({ Id: 306, Desglose_niveles: sinDiarios, Conjuros: { ...crearClaseBase().Conjuros, Arcanos: true } });
        const catalogo = (id: number) => [mago, archimago, clerigo, brujo].find((c) => c.Id === id);
        expect(esClaseCompatibleConRestringida(monje, 306, { tiene: [10, 239], clase: catalogo })).toBeFalse();
        expect(esClaseCompatibleConRestringida(monje, 9, { tiene: [10, 239, 9], clase: catalogo })).toBeTrue();
        expect(esClaseCompatibleConRestringida(monje, 9, { tiene: [10, 9], clase: catalogo })).toBeFalse();
        expect(esClaseCompatibleConRestringida(monje, 500, { tiene: [10, 239], clase: catalogo })).toBeFalse();
        expect(esClaseCompatibleConRestringida(monje, 4, { tiene: [10, 239], clase: catalogo })).toBeFalse();
    });
});

describe('clase-elegibilidad: los requisitos que comparten las clases y las dotes (API 1.107.0)', () => {
    const conPrerrequisitos = (familias: Record<string, Record<string, any>[]>): Clase => {
        const base = crearClaseBase();
        return crearClaseBase({
            Prerrequisitos_flags: Object.fromEntries(Object.keys(familias).map((clave) => [clave, true])),
            Prerrequisitos: { ...base.Prerrequisitos, ...Object.fromEntries(Object.entries(familias)
                .map(([clave, filas]) => [clave, filas.map((fila) => ({ Opcional: 0, Frase: clave, ...fila }))])) },
        });
    };
    const evaluar = (familias: Record<string, Record<string, any>[]>, ctx: Partial<ClaseEvaluacionContexto> = {}) =>
        evaluarElegibilidadClase(conPrerrequisitos(familias), { ...crearContextoBase(), ...ctx });
    const puede = (familias: Record<string, Record<string, any>[]>, ctx: Partial<ClaseEvaluacionContexto> = {}) => evaluar(familias, ctx).estado === 'eligible';
    const conjuro = (id: number, nivel: number, idEscuela = 1, mas: Record<string, any> = {}) =>
        ({ id, nombre: `Conjuro ${id}`, idEscuela, escuela: `Escuela ${idEscuela}`, tipos: ['arcano'], nivel, descriptores: [], dominios: [], ...mas });

    it('conjuros: cinco de nivel 5 o más, cada uno de una escuela (el archimago)', () => {
        const pide = { conjuros: [{ Cantidad: 5, Tipo_lanzamiento: 'arcano', Nivel_minimo: 5, Escuelas_distintas: true, Mismo_descriptor: false,
            Cantidad_superior: null, Nivel_superior: null, Escuelas: [], Descriptores: [], Dominios: [], Frase: 'Lanzar cinco conjuros de nivel 5 o más' }] };
        const cinco = [1, 2, 3, 4, 5].map((escuela) => conjuro(escuela, 5, escuela));
        expect(puede(pide, { conjuros: cinco })).toBeTrue();
        expect(puede(pide, { conjuros: [...cinco.slice(0, 4), conjuro(9, 5, 4)] })).toBeFalse();
        expect(puede(pide, { conjuros: [...cinco.slice(0, 4), conjuro(5, 4, 5)] })).toBeFalse();
        expect(puede(pide, { conjuros: cinco.map((c) => ({ ...c, tipos: ['divino'] })) })).toBeFalse();
        expect(evaluar(pide, { conjuros: [] }).razones).toEqual(['No cumple: Lanzar cinco conjuros de nivel 5 o más']);
    });

    it('conjuros: de ellos, uno de un nivel más alto; de una escuela, de un dominio o con el mismo descriptor', () => {
        const adivinacion = { conjuros: [{ Cantidad: 2, Nivel_minimo: 0, Cantidad_superior: 1, Nivel_superior: 3, Escuelas: [{ Id: 2, Nombre: 'Adivinación' }] }] };
        expect(puede(adivinacion, { conjuros: [conjuro(1, 3, 2), conjuro(2, 0, 2)] })).toBeTrue();
        expect(puede(adivinacion, { conjuros: [conjuro(1, 2, 2), conjuro(2, 1, 2)] })).toBeFalse();
        expect(puede(adivinacion, { conjuros: [conjuro(1, 3, 2), conjuro(2, 1, 5)] })).toBeFalse();
        const mismo = { conjuros: [{ Cantidad: 2, Mismo_descriptor: true, Descriptores: [{ Id: 1 }, { Id: 2 }] }] };
        expect(puede(mismo, { conjuros: [conjuro(1, 1, 1, { descriptores: [1] }), conjuro(2, 1, 1, { descriptores: [2] })] })).toBeFalse();
        expect(puede(mismo, { conjuros: [conjuro(1, 1, 1, { descriptores: [2, 7] }), conjuro(2, 1, 1, { descriptores: [2] })] })).toBeTrue();
        // Con dos listas, uno de cada una.
        const dosListas = { conjuros: [{ Cantidad: 1, Escuelas: [{ Id: 2 }], Dominios: [{ Id: 4 }] }] };
        expect(puede(dosListas, { conjuros: [conjuro(1, 1, 2, { dominios: [4] })] })).toBeTrue();
        expect(puede(dosListas, { conjuros: [conjuro(1, 1, 2), conjuro(2, 1, 1, { dominios: [4] })] })).toBeFalse();
    });

    it('tipo_dote: tres metamágicas o de creación de objetos, sumadas; la que es de los dos cuenta una vez (el maestro del saber)', () => {
        const pide = { tipo_dote: [{ Id_tipo_dote: 3, Tipo_dote: 'Metamágica', Id_tipo_dote2: 5, Tipo_dote2: 'Creación de objetos', Cantidad: 3 }] };
        const tipo = (id: number, vez: number) => ({ id, nombre: '', vez });
        expect(puede(pide, { tiposDote: [tipo(3, 0), tipo(5, 1), tipo(5, 2)] })).toBeTrue();
        expect(puede(pide, { tiposDote: [tipo(3, 0), tipo(5, 0), tipo(5, 1)] })).toBeFalse();
    });

    it('la región, la forma de lanzar, la plantilla, el nivel de manifestador y el enemigo predilecto', () => {
        const zhay = { region: [{ Id_region: 7, Region: 'Zhay', Id_raza: null }] };
        expect(puede(zhay, { region: { id: 7, nombre: 'Zhay' } })).toBeTrue();
        expect(puede(zhay, { region: { id: 8, nombre: 'Rashemen' } })).toBeFalse();
        const hechicero = { arcana: true, divina: false, espontanea: true, lanzaConjuros: true, lanzaSuNivelMaximo: false };
        const forma = { forma_de_lanzar: [{ Forma: 'espontanea', Tipo: 'arcano' }] };
        expect(puede(forma, { clasesLanzadoras: [hechicero] })).toBeTrue();
        expect(puede(forma, { clasesLanzadoras: [{ ...hechicero, espontanea: false }] })).toBeFalse();
        expect(puede({ plantilla: [{ Id_plantilla: 3, Plantilla: 'Vampiro', Id_subtipo: null }] }, { plantillas: [{ id: 3, nombre: 'Vampiro' }] })).toBeTrue();
        expect(puede({ lanzador_psionico: [{ Nivel: 3 }] })).toBeTrue();
        expect(puede({ lanzador_psionico: [{ Nivel: 4 }] })).toBeFalse();
        expect(puede({ enemigo_predilecto: [{ Id_enemigo: 12, Enemigo: 'Dragones' }] }, { enemigosPredilectos: new Set([12]) })).toBeTrue();
        expect(puede({ enemigo_predilecto: [{ Id_enemigo: 12, Enemigo: 'Dragones' }] })).toBeFalse();
    });

    it('un grupo «uno de estos» entre familias: el conjuro o la aptitud sortílega (el doblegamentes)', () => {
        const pide = { sortilega_conjuro: [{ Id_conjuro: 44, Opcional: 1 }], conjuro_conocido: [{ Id_conjuro: 44, Conjuro: 'Hechizar persona', Opcional: 1 }] };
        expect(puede(pide, { conjuros: [], conjurosSortilegos: new Set([44]) })).toBeTrue();
        expect(puede(pide, { conjuros: [conjuro(44, 1)] })).toBeTrue();
        expect(puede(pide, { conjuros: [] })).toBeFalse();
    });

    it('rangos_en_otra_habilidad: trece en una que no sea Diplomacia (el ejemplar)', () => {
        const pide = { ficha: [{ Clave: 'rangos_en_otra_habilidad', Valor: 11, Nombre: 'Diplomacia', Cantidad: 13 }] };
        const con = (...rangos: [number, number][]) => ({ habilidades: rangos.map(([id, n]) => ({ id, nombre: `h${id}`, rangos: n, idExtra: 0, extra: '' })) });
        expect(puede(pide, con([11, 13], [12, 12]))).toBeFalse();
        expect(puede(pide, con([11, 0], [12, 13]))).toBeTrue();
    });

    it('el compañero animal: poder adquirirlo o, con condición, uno más grande o que nade (el jinete escolta, el guardián de las olas)', () => {
        const pide = (Condicion: string | null) => ({ poder_seleccionar_companero: [{ Condicion }] });
        expect(puede(pide(null), { puedeSeleccionarCompanero: true })).toBeTrue();
        expect(puede(pide('montable'), { companeros: [{ idTamano: 6, nada: false }] })).toBeTrue();
        expect(puede(pide('montable'), { companeros: [{ idTamano: 5, nada: true }] })).toBeFalse();
        expect(puede(pide('acuatico'), { companeros: [{ idTamano: 5, nada: true }] })).toBeTrue();
        expect(puede(pide('acuatico'))).toBeFalse();
        // Sin elegirlo todavía, se avisa.
        const sinElegir = evaluar(pide('acuatico'), { puedeSeleccionarCompanero: true });
        expect([sinElegir.estado, sinElegir.advertencias.length]).toEqual(['eligible', 1]);
    });

    it('competencia_armas: con cuatro de las marciales o las exóticas (el arcanamach suelio)', () => {
        const pide = { competencia_armas: [{ Id_grupo_arma: 2, Id_grupo_arma2: 3, Cantidad: 4 }] };
        const armasDeLosGrupos = (ids: number[]) => ids.flatMap((id) => [1, 2, 3].map((n) => ({ id: id * 10 + n, nombre: '' })));
        const con = (...ids: number[]) => ({ armasDeLosGrupos, competenciasArmas: ids.map((id) => ({ id, nombre: '' })) });
        expect(puede(pide, con(21, 22, 23, 31))).toBeTrue();
        expect(puede(pide, con(21, 22, 23, 11, 12))).toBeFalse();
        expect(evaluar(pide).estado).toBe('blocked_unknown');
    });

    it('conjuro_conocido con En_su_lista: basta con que esté en la lista de una clase suya (el maestro de las efigies)', () => {
        const pide = (mas: Record<string, any>) => ({ conjuro_conocido: [{ Id_conjuro: 80, Conjuro: 'Simulacro', ...mas }] });
        const ctx = { conjuros: [], tiposDeSuLista: (id: number) => id === 80 ? ['arcano'] : null };
        expect(puede(pide({ En_su_lista: true }), ctx)).toBeTrue();
        expect(puede(pide({ En_su_lista: true, Tipo_lanzamiento: 'divino' }), ctx)).toBeFalse();
        expect(puede(pide({ En_su_lista: false }), ctx)).toBeFalse();
        expect(puede(pide({ En_su_lista: true }), { ...ctx, tiposDeSuLista: () => null })).toBeFalse();
    });

    it('la familiaridad racial cuenta como la dote de competencia (el urgrosh del enano)', () => {
        const dote = { Id_dote_prerrequisito: 301, Dote_prerrequisito: 'Competencia con arma exótica', Id_extra: 64, Extra: 'Urgrosh enano' };
        const competenciaDeSuRaza = (idDote: number, idArma: number) => idDote === 301 && idArma === 64;
        expect(puede({ dote_elegida: [dote] }, { competenciaDeSuRaza })).toBeTrue();
        expect(puede({ dote_elegida: [{ ...dote, Id_extra: 65, Extra: 'Otra' }] }, { competenciaDeSuRaza })).toBeFalse();
        expect(puede({ dote_elegida: [dote] })).toBeFalse();
    });

    describe('las variantes de una clase (el señor de los animales)', () => {
        const OSOS = { Id: 101, Nombre: 'Señor de los osos' };
        const PRIMATES = { Id: 102, Nombre: 'Señor de los primates' };
        const rangos = (Id_habilidad: number, Habilidad: string, Rangos: number, Variante: unknown) => ({ Id_habilidad, Habilidad, Rangos, Variante, Frase: `${Habilidad} ${Rangos} rangos` });
        const dote = (id: number, nombre: string, Variante: unknown) => ({ Id_dote_prerrequisito: id, Dote_prerrequisito: nombre, Variante, Frase: nombre });
        const pide = {
            rangos_habilidad: [rangos(1, 'Trato con animales', 8, null), rangos(2, 'Intimidar', 4, OSOS), rangos(3, 'Trepar', 4, PRIMATES)],
            dote_elegida: [dote(50, 'Aguante', OSOS), dote(51, 'Dureza', PRIMATES)],
        };
        const con = (rangosDe: Record<number, number>, dotes: number[], elegida?: number): Partial<ClaseEvaluacionContexto> => ({
            habilidades: Object.entries({ 1: 8, ...rangosDe }).map(([id, n]) => ({ id: Number(id), nombre: '', rangos: n, idExtra: 0, extra: '' })),
            dotes: dotes.map((id) => ({ id, nombre: '', idExtra: 0, extra: '' })),
            claseas: elegida ? [{ id: elegida, nombre: '', idExtra: 0, extra: '' }] : [],
        });

        it('sin elegir, hay que cumplir entera una cualquiera, y lo que piden todas', () => {
            expect(puede(pide, con({ 3: 4 }, [51]))).toBeTrue();
            expect(evaluar(pide, con({ 2: 4, 3: 4 }, [])).razones).toEqual(['No cumple: Aguante o Dureza']);
            expect(evaluar(pide, con({ 2: 4 }, [])).razones).toEqual(['No cumple: Aguante o Trepar 4 rangos y Dureza']);
            expect(puede(pide, con({ 1: 7, 3: 4 }, [51]))).toBeFalse();
        });

        it('la que ha elegido', () => {
            expect(evaluar(pide, con({ 3: 4 }, [51], OSOS.Id)).razones).toEqual(['No cumple: Intimidar 4 rangos y Aguante']);
            expect(puede(pide, con({ 3: 4 }, [51], PRIMATES.Id))).toBeTrue();
        });

        it('al elegirla en el nivel, dice lo que falta de esa', () => {
            const clase = conPrerrequisitos(pide);
            const ctx = () => ({ ...crearContextoBase(), ...con({ 3: 4 }, [51]) });
            expect(incumpleLaVariante(clase, OSOS.Id, ctx)).toEqual(['No cumple: Intimidar 4 rangos y Aguante']);
            expect(incumpleLaVariante(clase, PRIMATES.Id, ctx)).toEqual([]);
            expect(incumpleLaVariante(clase, 999, () => { throw new Error('no hace falta'); })).toEqual([]);
        });
    });
});
