import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { Personaje } from '../interfaces/personaje';
import { ProfileApiError } from '../interfaces/user-account';
import { PersonajeService } from './personaje.service';
import { AppToastService } from './app-toast.service';
import { AVISO_REGLAS_IGNORADAS } from './utils/reglas-ignoradas';
import { simularTokenApi } from 'src/testing/simular-token-api';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { textoBonosHabilidad, totalHabilidad } from './utils/personaje-totales';
import { toDoteContextualArray } from './utils/dote-mapper';

function crearServicio(httpMock: any, toasts?: AppToastService): PersonajeService {
    return new PersonajeService(
        { currentUser: { getIdToken: async () => 'token' } } as any,
        httpMock,
        toasts,
    );
}

function crearServicioInvitado(httpMock: any): PersonajeService {
    return new PersonajeService(
        { currentUser: null } as any,
        httpMock,
    );
}

function crearPersonajeMock(): Personaje {
    return {
        Id: 0,
        Nombre: 'Aldric',
        ownerUid: 'uid-1',
        visible_otros_usuarios: false,
        Id_region: 0,
        Region: {
            Id: 0,
            Nombre: 'Sin región',
        },
        Raza: {
            Id: 1,
            Nombre: 'Humano',
            Ajuste_nivel: 0,
            Manual: '',
            Clase_predilecta: '',
            Modificadores: {
                Fuerza: 0,
                Destreza: 0,
                Constitucion: 0,
                Inteligencia: 0,
                Sabiduria: 0,
                Carisma: 0,
            },
            Oficial: true,
            Mutada: false,
            Tamano_mutacion_dependiente: false,
            Prerrequisitos: false,
            Mutacion: {
                Es_mutada: false,
                Tamano_dependiente: false,
                Tiene_prerrequisitos: false,
                Heredada: false,
            },
            Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
            Dgs_adicionales: { Cantidad: 0, Dado: 'd8', Tipo_criatura: 'Humanoide' },
            Tipo_criatura: {
                Id: 1,
                Nombre: 'Humanoide',
                Descripcion: '',
                Manual: '',
                Id_tipo_dado: 2,
                Tipo_dado: 6,
                Id_ataque: 1,
                Id_fortaleza: 1,
                Id_reflejos: 1,
                Id_voluntad: 1,
                Id_puntos_habilidad: 1,
                Come: true,
                Respira: true,
                Duerme: true,
                Recibe_criticos: true,
                Puede_ser_flanqueado: true,
                Pierde_constitucion: false,
                Limite_inteligencia: 0,
                Tesoro: '',
                Id_alineamiento: 0,
                Rasgos: [],
                Oficial: true,
            },
            Subtipos: [],
        } as any,
        RazaBase: null,
        desgloseClases: [{ Nombre: 'Guerrero', Nivel: 1 }],
        Clases: 'Guerrero (1)',
        Personalidad: 'Mock personalidad',
        Contexto: 'Mock contexto',
        Campana: 'Sin campaña',
        Trama: 'Trama base',
        Subtrama: 'Subtrama base',
        Ataque_base: '1',
        Ca: 10,
        Armadura_natural: 0,
        Ca_desvio: 0,
        Ca_varios: 0,
        Presa: 1,
        Presa_varios: [],
        Iniciativa_varios: [],
        Tipo_criatura: {
            Id: 1,
            Nombre: 'Humanoide',
            Descripcion: '',
            Manual: '',
            Id_tipo_dado: 2,
            Tipo_dado: 6,
            Id_ataque: 1,
            Id_fortaleza: 1,
            Id_reflejos: 1,
            Id_voluntad: 1,
            Id_puntos_habilidad: 1,
            Come: true,
            Respira: true,
            Duerme: true,
            Recibe_criticos: true,
            Puede_ser_flanqueado: true,
            Pierde_constitucion: false,
            Limite_inteligencia: 0,
            Tesoro: '',
            Id_alineamiento: 0,
            Rasgos: [],
            Oficial: true,
        },
        Subtipos: [],
        Fuerza: 10,
        ModFuerza: 0,
        Destreza: 10,
        ModDestreza: 0,
        Constitucion: 10,
        ModConstitucion: 0,
        Caracteristicas_perdidas: {},
        Constitucion_perdida: false,
        Inteligencia: 10,
        ModInteligencia: 0,
        Sabiduria: 10,
        ModSabiduria: 0,
        Carisma: 10,
        ModCarisma: 0,
        CaracteristicasVarios: {
            Fuerza: [],
            Destreza: [],
            Constitucion: [],
            Inteligencia: [],
            Sabiduria: [],
            Carisma: [],
        },
        NEP: 1,
        Experiencia: 0,
        Deidad: 'No tener deidad',
        Alineamiento: 'Neutral autentico',
        Genero: 'Macho',
        Vida: 10,
        Correr: 30,
        Nadar: 0,
        Volar: 0,
        Trepar: 0,
        Excavar: 0,
        Oficial: true,
        Dados_golpe: 8,
        Pgs_lic: 0,
        Jugador: 'Jugador',
        Edad: 20,
        Altura: 1.8,
        Peso: 80,
        Rds: [],
        Rcs: [],
        Res: [],
        Escuela_especialista: { Nombre: '', Calificativo: '' },
        Disciplina_especialista: { Nombre: '', Calificativo: '' },
        Disciplina_prohibida: '',
        Capacidad_carga: { Ligera: 0, Media: 0, Pesada: 0 },
        Salvaciones: {
            fortaleza: { modsClaseos: [], modsVarios: [] },
            reflejos: { modsClaseos: [], modsVarios: [] },
            voluntad: { modsClaseos: [], modsVarios: [] },
        },
        Dominios: [],
        competencia_arma: [],
        competencia_armadura: [],
        competencia_grupo_arma: [],
        competencia_grupo_armadura: [],
        Plantillas: [],
        Familiares: [],
        Companeros: [],
        Conjuros: [],
        Claseas: [],
        Raciales: [],
        Habilidades: [],
        Dotes: [],
        DotesContextuales: [{
            Dote: {
                Id: 1,
                Nombre: 'Dureza',
                Descripcion: '',
                Beneficio: '',
                Normal: '',
                Especial: '',
                Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 },
                Tipos: [],
                Repetible: 0,
                Repetible_distinto_extra: 0,
                Repetible_comb: 0,
                Comp_arma: 0,
                Oficial: true,
                Extras_soportados: {
                    Extra_arma: 0,
                    Extra_armadura: 0,
                    Extra_escuela: 0,
                    Extra_habilidad: 0,
                },
                Extras_disponibles: {
                    Armas: [],
                    Armaduras: [],
                    Escuelas: [],
                    Habilidades: [],
                },
                Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
                Modificadores: {},
                Prerrequisitos: {},
            },
            Contexto: {
                Entidad: 'personaje',
                Id_personaje: 0,
                Id_extra: -1,
                Extra: 'No aplica',
            },
        }],
        Ventajas: [],
        Idiomas: [],
        Sortilegas: [],
        Escuelas_prohibidas: [],
        Archivado: false,
    };
}

describe('PersonajeService', () => {
    beforeEach(() => simularTokenApi('token'));

    it('getDetallesPersonaje usa API actor-scoped con Bearer y shape canónico', async () => {
        const httpMock = {
            get: jasmine.createSpy('get').and.returnValue(of(crearDetalleApi({
                i: 77,
                n: 'Aldric',
                ownerUid: 'uid-77',
                ownerDisplayName: 'Aldric Owner',
                archivado: true,
                clases: [{ id: 9, nombre: 'Guerrero', nivel: 2, lanzaConjuros: false, caracteristicaLanzamiento: null, modificadorLanzamiento: null }],
            }))),
        } as any;
        const service = crearServicio(httpMock);

        const observable = await service.getDetallesPersonaje(77);
        const personaje = await new Promise<any>((resolve) => observable.subscribe(resolve));

        expect(httpMock.get).toHaveBeenCalledWith(
            jasmine.stringMatching(/personajes\/77$/),
            jasmine.objectContaining({
                headers: jasmine.anything(),
            })
        );
        const options = httpMock.get.calls.mostRecent().args[1];
        expect(options.headers.get('Authorization')).toBe('Bearer token');
        expect(personaje.Id).toBe(77);
        expect(personaje.ownerUid).toBe('uid-77');
        expect(personaje.ownerDisplayName).toBe('Aldric Owner');
        expect(personaje.Clases).toBe('Guerrero (2)');
        expect(personaje.Archivado).toBeTrue();
    });

    it('getDetallesPersonaje usa GET /personajes/publicos/:id para invitados', async () => {
        const httpMock = {
            get: jasmine.createSpy('get').and.returnValue(of(crearDetalleApi({ i: 78, n: 'Sir Test' }))),
        } as any;
        const service = crearServicioInvitado(httpMock);

        const observable = await service.getDetallesPersonaje(78);
        const personaje = await new Promise<any>((resolve) => observable.subscribe(resolve));

        expect(httpMock.get).toHaveBeenCalledWith(
            jasmine.stringMatching(/personajes\/publicos\/78$/)
        );
        expect(personaje.Id).toBe(78);
        expect(personaje.Nombre).toBe('Sir Test');
        expect(personaje.Contexto).toBe('Exploradora del bosque');
        expect(personaje.Personalidad).toBe('Seria');
        expect(personaje.Campana).toBe('');
        expect(personaje.Clases).toBe('Explorador (8)');
    });

    it('mapApiDetalleToPersonaje guarda el nivel de lanzador, los conjuros al día y los puntos de poder de la API', () => {
        const service = crearServicio({} as any);
        const diarios = [{ nivel: 0, base: 3, adicionales: 0, especialista: 0, dominio: 0, total: 3, puedeLanzar: true }];
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            clases: [
                { id: 4, nombre: 'Clérigo', nivel: 1, lanzaConjuros: true, caracteristicaLanzamiento: 'Sabiduría', modificadorLanzamiento: 3,
                    caracteristicaCd: 'Carisma', modificadorCd: -1, nivelLanzador: 1, conjurosDiarios: diarios, puntosPoder: null },
                { id: 22, nombre: 'Psiónico', nivel: 1, lanzaConjuros: true, caracteristicaLanzamiento: 'Inteligencia', modificadorLanzamiento: 3,
                    nivelLanzador: 1, conjurosDiarios: null, puntosPoder: { base: 2, adicionales: 1, total: 3, puedeManifestar: true } },
            ],
        })) as Personaje;

        expect(personaje.desgloseClases.map((c) => [c.Nivel_lanzador, c.Conjuros_diarios, c.Puntos_poder?.total ?? null]))
            .toEqual([[1, diarios, null], [1, null, 3]]);
        expect(personaje.desgloseClases.map((c) => [c.Caracteristica_cd, c.Modificador_cd])).toEqual([['Carisma', -1], [undefined, undefined]]);
    });

    it('mapApiDetalleToPersonaje lee los enemigos predilectos de la ficha con sus +2', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            enemigosPredilectos: [{ id: 3, nombre: 'Orcos', cantidad: 2, bonificador: 4 }, { id: 9, nombre: 'Dragones', cantidad: 1, bonificador: 2 }],
        })) as Personaje;

        expect(personaje.enemigosPredilectos).toEqual([
            { id: 9, nombre: 'Dragones', veces: 1, bono: 2 },
            { id: 3, nombre: 'Orcos', veces: 2, bono: 4 },
        ]);
        expect(((service as any).mapApiDetalleToPersonaje(crearDetalleApi({})) as Personaje).enemigosPredilectos).toEqual([]);
    });

    it('mapApiDetalleToPersonaje lee las listas de objetos de la ficha nueva', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            dominios: [{ id: 31, nombre: 'Sol' }],
            escuelasProhibidas: [{ id: 5, nombre: 'Evocación' }, { id: 6, nombre: 'Ilusión' }],
            ventajas: [{ id: 3, nombre: 'Afortunado' }],
            reduccionesDano: [{ valor: '15/contundente y mágica', origen: 'Liche' }],
            resistenciasConjuros: [{ valor: '25 + niveles de clase', origen: 'Azotamentes' }],
            resistenciasElementales: [{ valor: 'Fuego 10', origen: null }],
        })) as Personaje;

        expect(personaje.desgloseClases).toEqual([
            { Id: 6, Nombre: 'Explorador', Nivel: 8, Dgs: 8, Caracteristica_lanzamiento: 'Sabiduría', Nivel_lanzador: null, Conjuros_diarios: null, Puntos_poder: null },
        ]);
        expect(personaje.NEP).toBe(14);
        expect(personaje.Dominios).toEqual([{ Id: 31, Nombre: 'Sol' }]);
        expect(personaje.Escuelas_prohibidas).toEqual([{ Id: 5, Nombre: 'Evocación' }, { Id: 6, Nombre: 'Ilusión' }]);
        expect(personaje.Ventajas).toEqual([{ Id: 3, Nombre: 'Afortunado' }]);
        expect(personaje.Rds).toEqual([{ Modificador: '15/contundente y mágica', Origen: 'Liche' }]);
        expect(personaje.Rcs).toEqual([{ Modificador: '25 + niveles de clase', Origen: 'Azotamentes' }]);
        expect(personaje.Res).toEqual([{ Modificador: 'Fuego 10', Origen: '' }]);
        expect(personaje.Claseas).toEqual([
            { Id: 30, Id_extra: 0, Nombre: 'Empatía salvaje', Extra: '', Extra_comodin: null },
            { Id: 38, Id_extra: 40, Nombre: 'Enemigo predilecto', Extra: 'Primero', Extra_comodin: null },
        ]);
        expect(personaje.Habilidades).toEqual([
            jasmine.objectContaining({
                Id: 6, Nombre: 'Avistar', Clasea: true, Car: 'Sabiduría', Mod_car: 4, Rangos: 14, Rangos_varios: 0,
                Extra: '', Varios: '', Custom: false, Total: 18, Extra_comodin: null,
            }),
            jasmine.objectContaining({ Id: 3, Nombre: 'Artesanía', Extra: 'Elegir', Extra_comodin: 'elegir', Total: 4 }),
        ]);
    });

    it('mapApiDetalleToPersonaje lleva la parte del tamaño de Esconderse a los Bonos de la habilidad, sin volver a sumarla', () => {
        const service = crearServicio({} as any);
        const esconderse = {
            id: 16, nombre: 'Esconderse', custom: false, deClase: false, idExtra: null, extra: null, extraComodin: null,
            caracteristica: 'Destreza', modificadorCaracteristica: 3, rangos: 0, rangosVarios: 0, varios: null, total: 7,
            desglose: [
                { tipo: 'caracteristica', origen: 'Destreza', valor: 3 },
                { tipo: 'tamano', origen: 'Tamaño (Pequeño)', valor: 4 },
            ],
        };
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({ habilidades: [esconderse] })) as Personaje;

        const habilidad = personaje.Habilidades[0];
        expect(habilidad.Bonos).toEqual([{ tipo: 'tamano', origen: 'Tamaño (Pequeño)', valor: 4 }]);
        expect(totalHabilidad(habilidad)).toBe(7);
        expect(textoBonosHabilidad(habilidad)).toBe('Tamaño (Pequeño) +4');
    });

    it('mapApiDetalleToPersonaje lleva lo condicional de la habilidad (sinergias y bonificadores raciales con condición) aparte, sin sumarlo', () => {
        const service = crearServicio({} as any);
        const esconderse = {
            id: 16, nombre: 'Esconderse', custom: false, deClase: false, idExtra: null, extra: null, extraComodin: null,
            caracteristica: 'Destreza', modificadorCaracteristica: 3, rangos: 0, rangosVarios: 2, varios: null, total: 5,
            desglose: [{ tipo: 'rangosVarios', origen: 'Rangos varios', valor: 2 }, { tipo: 'caracteristica', origen: 'Destreza', valor: 3 }],
            condicionales: [{ tipo: 'varios', origen: 'Svirfneblin', valor: 2, condicion: 'bajo tierra' }],
        };
        const habilidad = ((service as any).mapApiDetalleToPersonaje(crearDetalleApi({ habilidades: [esconderse] })) as Personaje).Habilidades[0];

        expect(habilidad.Bonos_condicionales).toEqual([{ tipo: 'varios', origen: 'Svirfneblin', valor: 2, condicion: 'bajo tierra' }]);
        expect(totalHabilidad(habilidad)).toBe(5);
        expect(textoBonosHabilidad(habilidad)).toBe('Svirfneblin +2 (solo bajo tierra)');
    });

    it('mapApiDetalleToPersonaje lee los rangos gratuitos de sus rasgos aparte de los comprados, ya en el total', () => {
        const service = crearServicio({} as any);
        const trepar = {
            id: 42, nombre: 'Trepar', custom: false, deClase: true, idExtra: null, extra: null, extraComodin: null,
            caracteristica: 'Fuerza', modificadorCaracteristica: 2, rangos: 3, rangosGratuitos: 14, rangosVarios: 0, varios: null, total: 19,
            desglose: [
                { tipo: 'rangos', origen: 'Rangos', valor: 3 },
                { tipo: 'rangosGratuitos', origen: 'Rangos gratuitos de Trepar (dragón zafiro)', valor: 14 },
                { tipo: 'caracteristica', origen: 'Fuerza', valor: 2 },
            ],
        };
        const habilidad = ((service as any).mapApiDetalleToPersonaje(crearDetalleApi({ habilidades: [trepar] })) as Personaje).Habilidades[0];

        expect([habilidad.Rangos, habilidad.Rangos_gratuitos]).toEqual([3, 14]);
        expect(habilidad.Bonos).toEqual([]);
        expect(totalHabilidad(habilidad)).toBe(19);
        // Sin el total de la API (el borrador), la misma cifra.
        expect(totalHabilidad({ ...habilidad, Total: undefined })).toBe(19);
    });

    it('mapApiDetalleToPersonaje lee las habilidades que la API completa al leer (`guardada: false`) tal cual, con su total', () => {
        const service = crearServicio({} as any);
        const habilidad = (guardada: boolean | undefined) => ({
            id: 22, nombre: 'Intimidar', custom: false, deClase: false, idExtra: null, extra: null, extraComodin: null,
            caracteristica: 'Carisma', modificadorCaracteristica: 5, rangos: 0, rangosVarios: 0, varios: null, total: 7,
            desglose: [{ tipo: 'caracteristica', origen: 'Carisma', valor: 5 }, { tipo: 'sinergia', origen: 'Sinergia (Engañar)', valor: 2 }],
            ...(guardada === undefined ? {} : { guardada, soloEntrenada: false }),
        });
        const [completada, guardada, sinCampo] = ((service as any).mapApiDetalleToPersonaje(
            crearDetalleApi({ habilidades: [habilidad(false), habilidad(true), habilidad(undefined)] })) as Personaje).Habilidades;

        expect(completada.Guardada).toBeFalse();
        expect(totalHabilidad(completada)).toBe(7);
        expect(textoBonosHabilidad(completada)).toBe('Sinergia (Engañar) +2');
        expect(guardada.Guardada).toBeTrue();
        expect(sinCampo.Guardada).toBeTrue();
    });

    it('mapApiDetalleToPersonaje calcula la penalización de PX por multiclase con la predilecta de la raza y sin las de prestigio (MJ cap. 3)', () => {
        const service = crearServicio({} as any);
        const clase = (id: number, nombre: string, nivel: number, prestigio = false) => ({
            id, nombre, nivel, prestigio, lanzaConjuros: false, caracteristicaLanzamiento: null, modificadorLanzamiento: null,
        });
        const ficha = (raza: Record<string, any>, clases: any[]) => (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            ra: { ...crearDetalleApi()['ra'], ...raza }, clases,
        })) as Personaje;

        // Un elfo (predilecta: mago) guerrero 4 / pícaro 1 / mago 1: el pícaro está a más de un nivel; el mago no cuenta.
        const elfo = ficha({ Id_clase_predilecta: 9 }, [clase(3, 'Guerrero', 4), clase(12, 'Pícaro', 1), clase(9, 'Mago', 1)]);
        expect(elfo.Penalizacion_experiencia?.porcentaje).toBe(20);
        expect(elfo.Penalizacion_experiencia?.penalizadas).toEqual(['Pícaro 1']);
        // Un humano («Cualquiera») guerrero 4 / pícaro 1: no cuenta su clase de más nivel.
        const humano = ficha({ Id_clase_predilecta: 0, Clase_predilecta_comodin: 'cualquiera' }, [clase(3, 'Guerrero', 4), clase(12, 'Pícaro', 1)]);
        expect(humano.Penalizacion_experiencia?.porcentaje).toBe(0);
        // Las de prestigio no cuentan (Guía del DM, cap. 6).
        const prestigio = ficha({ Id_clase_predilecta: 9 }, [clase(3, 'Guerrero', 4), clase(60, 'Maestro del saber', 1, true)]);
        expect(prestigio.Penalizacion_experiencia?.porcentaje).toBe(0);
        // Un elfo prole de Bahamut (`ra.Clases_predilectas_extra`, 2026-11-07: mago y guerrero) guerrero 4 / pícaro 1 / mago 1:
        // no cuenta ninguna de sus dos predilectas y el pícaro queda solo.
        const prole = ficha({ Id_clase_predilecta: 9, Clases_predilectas_extra: [{ Id: 3, Nombre: 'Guerrero' }] },
            [clase(3, 'Guerrero', 4), clase(12, 'Pícaro', 1), clase(9, 'Mago', 1)]);
        expect(prole.Penalizacion_experiencia?.porcentaje).toBe(0);
        expect(prole.Penalizacion_experiencia?.predilectas).toEqual(['Guerrero 4', 'Mago 1']);
    });

    it('mapApiDetalleToPersonaje no cuenta para los PX una clase sin penalización por multiclase (Libris Mortis, pág. 35)', () => {
        const service = crearServicio({} as any);
        const clase = (id: number, nombre: string, nivel: number, sinPenalizacionMulticlase?: boolean) => ({
            id, nombre, nivel, prestigio: false, sinPenalizacionMulticlase, lanzaConjuros: false, caracteristicaLanzamiento: null,
            modificadorLanzamiento: null,
        });
        const ficha = (clases: any[]) => (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            ra: { ...crearDetalleApi()['ra'], Id_clase_predilecta: 9 }, clases,
        })) as Personaje;

        // Con otra clase predilecta (la de su base, mago), el engendro vampírico 8 / guerrero 1 no tiene −20 %: la
        // clase de monstruo no cuenta, como en la creación (`noPenalizaMulticlase`).
        const engendro = ficha([clase(482, 'Engendro vampírico', 8, true), clase(3, 'Guerrero', 1)]);
        expect(engendro.Penalizacion_experiencia?.porcentaje).toBe(0);
        // Sin la marca (una ficha de antes, o una clase normal) contaría.
        const sinMarca = ficha([clase(482, 'Engendro vampírico', 8), clase(3, 'Guerrero', 1)]);
        expect(sinMarca.Penalizacion_experiencia?.porcentaje).toBe(20);
        expect(sinMarca.Penalizacion_experiencia?.penalizadas).toEqual(['Guerrero 1']);
    });

    it('mapApiDetalleToPersonaje toma los totales de la API sin volver a sumarlos', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi()) as Personaje;

        expect(personaje.Totales?.iniciativa.total).toBe(8);
        expect(personaje.Totales?.presa?.total).toBe(20);
        expect(personaje.Totales?.salvaciones.fortaleza.total).toBe(11);
        expect(personaje.Totales?.salvaciones.reflejos.desglose[1]).toEqual({ tipo: 'clase', origen: null, valor: 6 });
        expect(personaje.Presa).toBe(20);
        expect(personaje.Iniciativa_varios).toEqual([{ Valor: 4, Origen: 'Iniciativa mejorada' }]);
        expect(personaje.Presa_varios).toEqual([]);
        expect(personaje.Salvaciones.reflejos).toEqual({
            modsClaseos: [{ valor: 6, origen: '' }],
            modsVarios: [{ valor: 4, origen: 'Centauro' }],
        });
    });

    it('mapApiDetalleToPersonaje deja la presa sin total cuando el ataque base no tiene número', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({ a: '-', presa: null })) as Personaje;

        expect(personaje.Totales?.presa).toBeNull();
        expect(personaje.Presa).toBe(0);
        expect(personaje.Ataque_base).toBe('-');
    });

    it('mapApiDetalleToPersonaje trata los rellenos a null como vacíos', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({ g: null })) as Personaje;

        expect(personaje.Deidad).toBe('');
        expect(personaje.Alineamiento).toBe('');
        expect(personaje.Genero).toBe('');
        expect(personaje.Campana).toBe('');
        expect(personaje.Trama).toBe('');
        expect(personaje.Subtrama).toBe('');
        expect(personaje.Id_region).toBe(0);
        expect(personaje.Region).toBeNull();
        // «Cualquiera» se conserva (no es relleno) y la ficha lo marca en `espaComodin`.
        expect(personaje.Escuela_especialista).toEqual({ Nombre: 'Cualquiera', Calificativo: '', Comodin: 'cualquiera' });
        expect(personaje.Disciplina_especialista).toEqual({ Nombre: '', Calificativo: '' });
        expect(personaje.Disciplina_prohibida).toBe('');
    });

    it('mapApiDetalleToPersonaje conserva la campaña, la trama y la región cuando las hay', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            ncam: 'Costa de la Espada',
            ntr: 'Torre eclipsada',
            nst: null,
            id_region: 3,
            de: 'Ehlonna',
        })) as Personaje;

        expect(personaje.Campana).toBe('Costa de la Espada');
        expect(personaje.Trama).toBe('Torre eclipsada');
        expect(personaje.Subtrama).toBe('');
        expect(personaje.Region).toEqual({ Id: 3, Nombre: '' });
        expect(personaje.Deidad).toBe('Ehlonna');
    });

    it('mapApiDetalleToPersonaje lee la raza base de una raza mutada de `rb`, sin alias', () => {
        const service = crearServicio({} as any);
        const conBase = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({ rb: { Id: 5, Nombre: 'Mediano' } })) as Personaje;
        expect(conBase.RazaBase).toEqual({ Id: 5, Nombre: 'Mediano' });

        const sinBase = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            rb: null, RazaBase: { Id: 5, Nombre: 'Mediano' }, raza_base: { Id: 5, Nombre: 'Mediano' },
        })) as Personaje;
        expect(sinBase.RazaBase).toBeNull();
    });

    it('getDetallesPersonaje para invitados propaga el error del endpoint público y no cae a RTDB legacy', async () => {
        const httpMock = {
            get: jasmine.createSpy('get').and.returnValue(throwError(() => new HttpErrorResponse({
                status: 404,
                error: { error: 'No encontrado', code: 'no_encontrado', message: 'otro' },
            }))),
        } as any;
        const service = crearServicioInvitado(httpMock);

        await expectAsync(service.getDetallesPersonaje(89))
            .toBeRejectedWithError('No encontrado');
        expect(httpMock.get).toHaveBeenCalledWith(
            jasmine.stringMatching(/personajes\/publicos\/89$/)
        );
    });

    it('actualizarArchivadoPersonaje usa PATCH con Bearer y normaliza respuesta', async () => {
        const httpMock = {
            patch: jasmine.createSpy('patch').and.returnValue(of({
                message: 'ok',
                idPersonaje: '15',
                archivado: true,
            })),
        } as any;
        const service = crearServicio(httpMock);

        const response = await service.actualizarArchivadoPersonaje(15, true);

        expect(httpMock.patch).toHaveBeenCalledWith(
            jasmine.stringMatching(/personajes\/15\/archivado$/),
            { archivado: true },
            jasmine.objectContaining({
                headers: jasmine.anything(),
            })
        );
        const options = httpMock.patch.calls.mostRecent().args[2];
        expect(options.headers.get('Authorization')).toBe('Bearer token');
        expect(response.idPersonaje).toBe(15);
        expect(response.archivado).toBeTrue();
    });

    it('actualizarVisibilidadPersonaje y actualizarArchivadoPersonaje dan el error de la API, no el texto de Angular', async () => {
        const httpMock = {
            patch: jasmine.createSpy('patch').and.returnValue(throwError(() => new HttpErrorResponse({
                status: 403,
                url: 'http://api/personajes/15/visible',
                error: { error: 'Solo el dueño puede cambiar el personaje.', code: 'sin_permiso' },
            }))),
        } as any;
        const service = crearServicio(httpMock);

        const visibilidad = await service.actualizarVisibilidadPersonaje(15, true).catch((e) => e);
        expect(visibilidad instanceof ProfileApiError).toBeTrue();
        expect(visibilidad.message).toBe('Solo el dueño puede cambiar el personaje.');
        expect(visibilidad.code).toBe('sin_permiso');

        httpMock.patch.and.returnValue(throwError(() => new HttpErrorResponse({ status: 502, error: '<html>Bad gateway</html>' })));
        const archivado = await service.actualizarArchivadoPersonaje(15, true).catch((e) => e);
        expect(archivado.message).toBe('No se ha podido cambiar el archivado del personaje.');
    });

    it('los conjuros de la ficha llevan los niveles de sus clases, que la API da en Niveles_clase', async () => {
        const con = [{ Id: 37, Nombre: 'Dormir', Niveles_clase: [{ Clase: 'mago', Id_clase: '9', Nivel: '1', Espontaneo: '0' }], Niveles_dominio: [] }];
        const service = crearServicio({ get: () => of(crearDetalleApi({ i: 77, n: 'Aldric', con })) } as any);
        const personaje = await firstValueFrom(await service.getDetallesPersonaje(77));
        expect(personaje.Conjuros.map((c) => [c.Id, c.Nivel_clase])).toEqual([[37, [{ Id_clase: 9, Clase: 'mago', Nivel: 1, Espontaneo: false }]]]);
    });

    it('comprarEquipoPersonaje manda la compra con PUT /personajes/{id}/equipo y lee lo que queda', async () => {
        const httpMock = {
            put: jasmine.createSpy('put').and.returnValue(of({ idPersonaje: 15, coste: 17, dineroInicial: 60, dinero: 43, costes: [15, 2], oficial: true })),
        } as any;
        const service = crearServicio(httpMock);
        const compra = { dineroInicial: 60, piezas: [{ tipo: 'arma' as const, id: 30, cantidad: 1, equipado: true }, { tipo: 'arma' as const, id: 5 }] };

        const respuesta = await service.comprarEquipoPersonaje(15, compra);

        const [url, cuerpo, opciones] = httpMock.put.calls.mostRecent().args;
        expect(url).toMatch(/personajes\/15\/equipo$/);
        expect(cuerpo).toEqual(compra);
        expect(opciones.headers.get('Authorization')).toBe('Bearer token');
        expect(respuesta).toEqual({ idPersonaje: 15, coste: 17, dineroInicial: 60, dinero: 43, costes: [15, 2], costesConjuros: [], oficial: true, reglasIgnoradas: [] });
    });

    it('comprarEquipoPersonaje de un PNJ avisa de las reglas de su campaña que se ha saltado (propietario, 2026-11-12)', async () => {
        const regla = { code: 'precio_maximo_por_objeto', mensaje: 'La campaña de este personaje no deja comprar piezas de más de 10 po.', field: 'piezas[0]' };
        const httpMock = {
            put: jasmine.createSpy('put').and.returnValue(of({
                idPersonaje: 15, coste: 15, dineroInicial: 100, dinero: 85, costes: [15], oficial: true, reglasIgnoradas: [regla],
            })),
        } as any;
        const toasts = jasmine.createSpyObj<AppToastService>('AppToastService', ['showInfo']);

        const respuesta = await crearServicio(httpMock, toasts).comprarEquipoPersonaje(15, { dineroInicial: 100, piezas: [{ tipo: 'arma', id: 30 }] });

        expect(respuesta.reglasIgnoradas).toEqual([regla]);
        expect(toasts.showInfo).toHaveBeenCalledOnceWith(AVISO_REGLAS_IGNORADAS, jasmine.objectContaining({ lista: [regla.mensaje] }));
    });

    it('cambiarPiezaDeEquipo manda solo lo que cambia con PATCH /personajes/{id}/equipo/{idPieza} y da el error de la API', async () => {
        const httpMock = { patch: jasmine.createSpy('patch').and.returnValue(of({ idPersonaje: 15, piezas: [] })) } as any;
        const service = crearServicio(httpMock);
        await service.cambiarPiezaDeEquipo(15, 7, { llevado: false });

        const [url, cuerpo, opciones] = httpMock.patch.calls.mostRecent().args;
        expect(url).toMatch(/personajes\/15\/equipo\/7$/);
        expect(cuerpo).toEqual({ llevado: false });
        expect(opciones.headers.get('Authorization')).toBe('Bearer token');

        httpMock.patch.and.returnValue(throwError(() => new HttpErrorResponse({
            status: 404, error: { error: 'Esa pieza ya no está en su equipo.', code: 'pieza_no_encontrada' },
        })));
        const error = await service.cambiarPiezaDeEquipo(15, 7, { equipado: true }).catch((e) => e);
        expect(error.message).toBe('Esa pieza ya no está en su equipo.');
    });

    it('comprarEquipoPersonaje da el error de la API (qué pieza no cuadra)', async () => {
        const httpMock = {
            put: jasmine.createSpy('put').and.returnValue(throwError(() => new HttpErrorResponse({
                status: 400,
                error: { error: 'El equipo cuesta 315 po y solo hay 60 po.', code: 'dinero_insuficiente', field: 'piezas' },
            }))),
        } as any;
        const service = crearServicio(httpMock);
        const error = await service.comprarEquipoPersonaje(15, { dineroInicial: 60, piezas: [] }).catch((e) => e);
        expect(error.message).toBe('El equipo cuesta 315 po y solo hay 60 po.');
        expect(error.code).toBe('dinero_insuficiente');
    });

    it('el archivado sale solo del detalle de la API: no guarda nada en el navegador que vea otra cuenta', async () => {
        localStorage.setItem('fichas.personajes.archivado.override.v1', JSON.stringify({ 77: true }));
        const detalle = (archivado?: boolean) => {
            const api = crearDetalleApi({ i: 77, archivado });
            if (archivado === undefined)
                delete api['archivado'];
            return api;
        };
        const httpMock = {
            patch: jasmine.createSpy('patch').and.returnValue(of({ message: 'ok', idPersonaje: 77, archivado: true })),
            get: jasmine.createSpy('get').and.returnValue(of(detalle(true))),
        } as any;
        const service = crearServicio(httpMock);
        const leer = async () => {
            const observable = await service.getDetallesPersonaje(77);
            return new Promise<any>((resolve) => observable.subscribe(resolve));
        };

        // La marca antigua, sin la cuenta, se borra al empezar.
        expect(localStorage.getItem('fichas.personajes.archivado.override.v1')).toBeNull();
        await service.actualizarArchivadoPersonaje(77, true);
        expect(localStorage.getItem('fichas.personajes.archivado.override.v1')).toBeNull();
        expect((await leer()).Archivado).toBeTrue();
        // Lo que diga la API manda; sin el campo, no archivado.
        httpMock.get.and.returnValue(of(detalle(false)));
        expect((await leer()).Archivado).toBeFalse();
        httpMock.get.and.returnValue(of(detalle()));
        expect((await leer()).Archivado).toBeFalse();
    });

    it('no interpreta el campo a del detalle como archivado porque ahora es ataque base', async () => {
        const httpMock = {
            get: jasmine.createSpy('get').and.returnValue(of({
                i: 88,
                n: 'Ataque no archivo',
                ownerUid: 'uid-88',
                visible_otros_usuarios: true,
                a: '2',
                archivado: false,
                ra: {
                    Id: 1,
                    Nombre: 'Humano',
                    Ajuste_nivel: 0,
                    Tamano: { Nombre: 'Mediano', Modificador_presa: 0 },
                    Dgs_adicionales: { Cantidad: 0 },
                },
                tc: { Id: 1, Nombre: 'Humanoide' },
                clases: [{ id: 9, nombre: 'Guerrero', nivel: 2, lanzaConjuros: false, caracteristicaLanzamiento: null, modificadorLanzamiento: null }],
            })),
        } as any;
        const service = crearServicio(httpMock);

        const observable = await service.getDetallesPersonaje(88);
        const personaje = await new Promise<any>((resolve) => observable.subscribe(resolve));

        expect(personaje.Ataque_base).toBe('2');
        expect(personaje.Archivado).toBeFalse();
    });

    it('manda el espacio con sus medios pies (criaturas Menudas)', () => {
        const service = crearServicio({ post: jasmine.createSpy('post') } as any);
        const pj = crearPersonajeMock();
        (pj as any).Espacio = 2.5;

        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 }).personaje.espacio).toBe(2.5);
    });

    it('manda el tipo (PJ por defecto) y la edad elegida en la creación', () => {
        const service = crearServicio({ post: jasmine.createSpy('post') } as any);
        const pj = crearPersonajeMock();

        const sinElegir = service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 });
        expect(sinElegir.personaje.tipo).toBe('pj');
        expect(sinElegir.personaje.idPasoEdad).toBeUndefined();
        // Desde el 2026-11-06 la oficialidad la calcula la API: no se manda.
        expect('oficial' in sinElegir.personaje).toBeFalse();
        expect(sinElegir.decisionesHomebrew).toBeUndefined();

        pj.tipo = 'pnj';
        pj.IdPasoEdad = 15;
        const pnj = service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 });
        expect(pnj.personaje.tipo).toBe('pnj');
        expect(pnj.personaje.idPasoEdad).toBe(15);
        expect(pnj.personaje.dgsRacialesAvance).toBeUndefined();

        // Un PNJ avanzado por DG (fase 5, tanda 5b; API 1.33.0).
        pj.IdPasoEdad = null;
        pj.DgsRacialesAvance = 12;
        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 }).personaje.dgsRacialesAvance).toBe(12);
    });

    it('la campaña del alta es su id, diga lo que diga el nombre; con un nombre y sin id, no se crea', () => {
        const service = crearServicio({} as any);
        const pj = crearPersonajeMock();
        pj.Campana = 'Sin campaña';
        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 7, idTrama: 0, idSubtrama: 0 }).personaje.campana).toEqual({ id: 7 });
        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 0, idTrama: 0, idSubtrama: 0 }).personaje.campana).toBeUndefined();
        pj.Campana = 'El faro';
        expect(() => service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 0, idTrama: 0, idSubtrama: 0 })).toThrowError('No se pudo resolver la campaña del personaje.');
    });

    it('el método de las características va en el alta, también sin campaña (API 1.35.0)', () => {
        const service = crearServicio({} as any);
        const pj = crearPersonajeMock();
        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 0, idTrama: 0, idSubtrama: 0 }).personaje.metodoCaracteristicas).toBeUndefined();
        pj.MetodoCaracteristicas = 'estandar';
        expect(service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 0, idTrama: 0, idSubtrama: 0 }).personaje.metodoCaracteristicas).toBe('estandar');
    });

    it('mapApiDetalleToPersonaje lee el método de las características (API 1.35.0)', () => {
        const service = crearServicio({} as any);
        expect(((service as any).mapApiDetalleToPersonaje(crearDetalleApi({ metodoCaracteristicas: 'elite' })) as Personaje).MetodoCaracteristicas).toBe('elite');
        expect(((service as any).mapApiDetalleToPersonaje(crearDetalleApi({ metodoCaracteristicas: null })) as Personaje).MetodoCaracteristicas).toBeNull();
    });

    it('mapApiDetalleToPersonaje lee el avance por DG y los PG adicionales de la ficha (API 1.33.0)', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            tipo: 'pnj',
            avanceDg: { dgsBase: 4, dgs: 12, tamanoBase: { id: 5, nombre: 'Mediano' }, vdBase: 4 },
            pgAdicionales: { pg: 30, tamano: { id: 6, nombre: 'Grande' } },
        })) as Personaje;
        expect(personaje.AvanceDg).toEqual({ dgsBase: 4, dgs: 12, tamanoBase: { id: 5, nombre: 'Mediano' }, vdBase: 4 });
        expect(personaje.DgsRacialesAvance).toBe(12);
        expect(personaje.PgAdicionales).toEqual({ pg: 30, tamano: { id: 6, nombre: 'Grande' } });

        const sinAvance = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({})) as Personaje;
        expect(sinAvance.AvanceDg).toBeNull();
        expect(sinAvance.DgsRacialesAvance).toBeNull();
        expect(sinAvance.PgAdicionales).toBeNull();
    });

    it('mapApiDetalleToPersonaje lee los grados sumados y lo que suman las dotes (tanda 8a)', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            gradosSumados: [
                { idEspecial: 7, especial: 'Ataque furtivo', total: 5, extra: '5d6', origenes: [{ origen: 'Pícaro', grado: 3 }, { origen: 'Asesino', grado: 2 }] },
                { idEspecial: 0, especial: '', total: 1, extra: '1', origenes: [] },
            ],
            bonificadoresDotes: {
                ataque: [{ origen: 'Competencia épica', extra: null, valor: 1 }],
                ataqueArma: [{ origen: 'Soltura con un arma', extra: 'Espada larga', valor: 1 }],
                danoArma: [], resistenciaConjuros: [], correr: [{ origen: 'Velocidad épica', extra: '', valor: 30 }],
                armaduraNatural: [{ origen: 'Piel blindada', extra: '', valor: 1 }],
            },
        })) as Personaje;
        expect(personaje.GradosSumados).toEqual([
            { idEspecial: 7, especial: 'Ataque furtivo', total: 5, extra: '5d6', origenes: [{ origen: 'Pícaro', grado: 3 }, { origen: 'Asesino', grado: 2 }] },
        ]);
        expect(personaje.BonificadoresDotes).toEqual({
            ataque: [{ origen: 'Competencia épica', extra: null, valor: 1 }],
            ataqueArma: [{ origen: 'Soltura con un arma', extra: 'Espada larga', valor: 1 }],
            danoArma: [], resistenciaConjuros: [], correr: [{ origen: 'Velocidad épica', extra: null, valor: 30 }],
            armaduraNatural: [{ origen: 'Piel blindada', extra: null, valor: 1 }], ca: [],
        });
        const sin = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({})) as Personaje;
        expect(sin.GradosSumados).toEqual([]);
        expect(sin.BonificadoresDotes).toBeNull();
    });

    it('la consulta de lo que pide la raza mutada lleva lo mismo que el alta', () => {
        const service = crearServicio({ post: jasmine.createSpy('post') } as any);
        const pj = crearPersonajeMock();
        pj.Fuerza = 16;
        pj.Inteligencia = 2;
        pj.desgloseClases = [
            { Id: 482, Nombre: 'Engendro vampírico', Nivel: 8 },
            { Id: 9, Nombre: 'Guerrero', Nivel: 1 },
            { Id: 3, Nombre: 'Sin niveles', Nivel: 0 },
        ];
        // Dos veces la misma dote (con otro extra): la API la pide una vez.
        const dotes = toDoteContextualArray((pj as any).DotesContextuales);
        (pj as any).DotesContextuales = [...dotes, { ...dotes[0], Contexto: { ...dotes[0].Contexto, Id_extra: 7 } }];
        (pj as any).Plantillas = [{ Id: 70, Nombre: 'Licántropo' }];
        (pj as any).Subtipos = [{ Id: 4, Nombre: 'Fuego' }];
        // Sus rasgos (los de `colecciones.raciales`): krau suma al nivel de lanzador. Uno ganado dos veces va una vez.
        (pj as any).Raciales = [
            { Id: 4877, Nombre: 'Sigilos de poder (iluminiano)' },
            { Id: 4873, Nombre: 'Sigilo de poder: krau (magia)' },
            { Id: 4873, Nombre: 'Sigilo de poder: krau (magia)', Origen: 'Sigilos de poder (iluminiano), a nivel 2' },
        ];
        const progresion = { selecciones: [{ idClaseAplicada: 30, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 9 }] };
        const payload = service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 }, null, progresion);

        const consulta = service.consultaRequisitosMutacion(pj, 25, 3, progresion);

        expect(consulta).toEqual({
            idRazaBase: 25,
            idAlineamiento: 3,
            caracteristicas: Object.fromEntries(Object.entries(payload.caracteristicas).map(([nombre, bloque]) => [nombre, bloque.valor])),
            clases: payload.colecciones?.clases ?? [],
            plantillas: (payload.colecciones?.plantillas ?? []).map((p) => p.idPlantilla),
            subtipos: (payload.colecciones?.subtipos ?? []).map((s) => s.idSubtipo),
            dotes: [...new Set((payload.colecciones?.dotes ?? []).map((d) => d.idDote))],
            progresionLanzador: { selecciones: [{ idClaseObjetivo: 9 }] },
            idsRaciales: [...new Set((payload.colecciones?.raciales ?? []).map((r) => r.idRacial))],
            idPasoEdad: null,
            dgsRacialesAvance: null,
        });
        expect(consulta.plantillas).toEqual([70]);
        expect(consulta.idsRaciales).toEqual([4877, 4873]);
        // Con una base por edades, su paso (el del alta).
        expect(service.consultaRequisitosMutacion({ ...pj, IdPasoEdad: 3053 } as any, 864, 3).idPasoEdad).toBe(3053);
        // Un PNJ avanzado por DG: con una base, sus DG (API 1.36.0); sin base, nada.
        expect(service.consultaRequisitosMutacion({ ...pj, DgsRacialesAvance: 8 } as any, 417, 3).dgsRacialesAvance).toBe(8);
        expect(service.consultaRequisitosMutacion({ ...pj, DgsRacialesAvance: 8 } as any, 0, 3).dgsRacialesAvance).toBeNull();
        expect(consulta.subtipos).toEqual([4]);
        expect(consulta.dotes.length).toBe(new Set(dotes.map((d) => d.Dote.Id)).size);
        expect(service.consultaRequisitosMutacion(pj, 25, 3).progresionLanzador).toBeNull();
        expect(consulta.caracteristicas['fuerza']).toBe(16);
        expect(consulta.caracteristicas['inteligencia']).toBe(2);
        expect(consulta.clases).toEqual([{ idClase: 482, nivel: 8 }, { idClase: 9, nivel: 1 }]);
        expect(service.consultaRequisitosMutacion(pj, 0, null)).toEqual(jasmine.objectContaining({ idRazaBase: null, idAlineamiento: null }));
    });

    it('sin clases también se manda (la API decide con `pj_sin_clase`), y sin ningún DG los PG van a 0', () => {
        const service = crearServicio({ post: jasmine.createSpy('post') } as any);
        const pj = crearPersonajeMock();
        pj.tipo = 'pnj';
        pj.desgloseClases = [];
        pj.Vida = 0;

        const payload = service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 });
        expect(payload.personaje.puntosGolpe).toBe(0);
        expect(payload.personaje.tipo).toBe('pnj');
    });

    it('mapApiDetalleToPersonaje lee el tipo, el VD, la edad y el lanzamiento racial de la ficha', () => {
        const service = crearServicio({} as any);
        const diarios = [{ nivel: 0, base: 6, adicionales: 0, especialista: 0, dominio: 0, total: 6, puedeLanzar: true }];
        const personaje = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({
            tipo: 'pnj',
            vd: 18,
            nivelEfectivo: null,
            categoriaEdad: { idPasoEdad: 21, edad: 201, categoria: { Id: 7, Nombre: 'Adulto maduro' }, orden: 7, dgs: 25, ajusteNivel: null, jugable: false, vd: 18 },
            rac: [{ Id: 1, Nombre: 'Arma de aliento', Valor: '14d10', Cd: 28, Caracteristica_cd: { Id: 3, Nombre: 'Constitución' } }],
            lanzamientoRacial: {
                clase: { id: 9, nombre: 'Hechicero' }, nivelRacial: 9, nivelesClase: 2, nivel: 11, nivelLanzador: 11,
                caracteristicaLanzamiento: 'Carisma', modificadorLanzamiento: 4, conjurosDiarios: diarios, listas: [{ Tipo: 'dominio', Id: 1, Nombre: 'Aire' }],
            },
            clases: [{ id: 9, nombre: 'Hechicero', nivel: 2, lanzaConjuros: true, caracteristicaLanzamiento: 'Carisma', modificadorLanzamiento: 4,
                nivelLanzador: 11, conjurosDiarios: diarios, puntosPoder: null, nivelLanzamientoRacial: 9 }],
        })) as Personaje;

        expect(personaje.tipo).toBe('pnj');
        expect(personaje.vd).toBe(18);
        expect(personaje.nep).toBeNull();
        expect(personaje.CategoriaEdad?.categoria.Nombre).toBe('Adulto maduro');
        expect(personaje.IdPasoEdad).toBe(21);
        expect(personaje.Raciales[0].Cd).toBe(28);
        expect(personaje.Raciales[0].Valor).toBe('14d10');
        expect(personaje.LanzamientoRacial?.nivel).toBe(11);
        expect(personaje.LanzamientoRacial?.listas).toEqual([{ Tipo: 'dominio', Id: 1, Nombre: 'Aire' }]);
        expect(personaje.LanzamientoRacial?.clase).toEqual({ id: 9, nombre: 'Hechicero', conDominios: false });
        expect(personaje.desgloseClases[0].Nivel_lanzamiento_racial).toBe(9);

        const pj = (service as any).mapApiDetalleToPersonaje(crearDetalleApi({})) as Personaje;
        expect(pj.tipo).toBe('pj');
        expect(pj.CategoriaEdad).toBeNull();
        expect(pj.LanzamientoRacial).toBeNull();
    });

    it('construye payload minimo valido para /personajes/add', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: 1, idSubtrama: 1 }
        );

        expect(payload.personaje.nombre).toBe('Aldric');
        expect(payload.personaje.idRaza).toBe(1);
        expect(payload.personaje.idTipoCriatura).toBe(1);
        expect(payload.personaje.idRegion).toBe(0);
        expect(payload.caracteristicas.fuerza.valor).toBe(10);
        expect(payload.tamano.idTamano).toBe(1);
    });

    it('incluye contextoCreacionCampana cuando el personaje pertenece a campaña', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Campana = 'Campaña A';

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: 1, idSubtrama: 1 },
            {
                tiradaMinimaDeclarada: 10,
                tablasDadosUsadas: 4,
                overrideReglasCampana: true,
            }
        );

        expect(payload.contextoCreacionCampana).toEqual({
            tiradaMinimaDeclarada: 10,
            tablasDadosUsadas: 4,
            overrideReglasCampana: true,
        });
    });

    it('permite crear personaje de campaña sin trama ni subtrama', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Campana = 'Campaña A';
        pj.Trama = 'Trama base';
        pj.Subtrama = 'Subtrama base';

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: null, idSubtrama: null },
            {
                tiradaMinimaDeclarada: 10,
                tablasDadosUsadas: 2,
                overrideReglasCampana: false,
            }
        );

        expect(payload.personaje.campana).toEqual({ id: 1 });
        expect(payload.personaje.trama).toBeUndefined();
        expect(payload.personaje.subtrama).toBeUndefined();
        expect(payload.contextoCreacionCampana).toEqual({
            tiradaMinimaDeclarada: 10,
            tablasDadosUsadas: 2,
            overrideReglasCampana: false,
        });
    });

    it('omite campaña, trama y subtrama al crear un personaje sin campaña', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Campana = 'Sin campaña';
        pj.Trama = 'Trama base';
        pj.Subtrama = 'Subtrama base';

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: null, idTrama: null, idSubtrama: null }
        );

        expect(payload.personaje.campana).toBeUndefined();
        expect(payload.personaje.trama).toBeUndefined();
        expect(payload.personaje.subtrama).toBeUndefined();
        expect(payload.contextoCreacionCampana).toBeUndefined();
    });

    it('incluye progresionLanzador normalizada cuando hay aumentos persistibles', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: null, idTrama: null, idSubtrama: null },
            null,
            {
                selecciones: [
                    {
                        idClaseAplicada: 187,
                        nivelClaseAplicado: 2,
                        indiceAumento: 1,
                        idClaseObjetivo: 186,
                    },
                    {
                        idClaseAplicada: 0,
                        nivelClaseAplicado: 2,
                        indiceAumento: 1,
                        idClaseObjetivo: 186,
                    },
                ],
            }
        );

        expect(payload.progresionLanzador).toEqual({
            selecciones: [
                {
                    idClaseAplicada: 187,
                    nivelClaseAplicado: 2,
                    indiceAumento: 1,
                    idClaseObjetivo: 186,
                },
            ],
        });
    });

    it('rechaza historia de campaña incompleta cuando solo llega la trama', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Campana = 'Campaña A';
        pj.Trama = 'Trama visible';
        pj.Subtrama = 'Subtrama base';

        expect(() => service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: 7, idSubtrama: null }
        )).toThrowError('No se pudo resolver una historia de campaña completa: trama y subtrama deben viajar juntas.');
    });

    it('prioriza idRegion de contexto cuando está presente', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Id_region = 3;

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: 1, idSubtrama: 1, idRegion: 7 }
        );

        expect(payload.personaje.idRegion).toBe(7);
    });

    it('construye payload con competencias directas usando ids válidos', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.competencia_arma = [
            { Id: 3, Nombre: 'Espada larga' },
            { Id: 0, Nombre: 'Sin id no viaja' },
        ];
        pj.competencia_armadura = [{ Id: 5, Nombre: 'Escudo pesado', Es_escudo: true }];
        pj.competencia_grupo_arma = [{ Id: 7, Nombre: 'Armas marciales' }];
        pj.competencia_grupo_armadura = [{ Id: 9, Nombre: 'Escudos' }];

        const payload = service.construirPayloadCreacionDesdePersonaje(
            pj,
            { idCampana: 1, idTrama: 1, idSubtrama: 1 }
        );

        expect(payload.colecciones?.competencia_arma).toEqual([{ idArma: 3 }]);
        expect(payload.colecciones?.competencia_armadura).toEqual([{ idArmadura: 5 }]);
        expect(payload.colecciones?.competencia_grupo_arma).toEqual([{ idGrupoArma: 7 }]);
        expect(payload.colecciones?.competencia_grupo_armadura).toEqual([{ idGrupoArmadura: 9 }]);
    });

    it('guarda las habilidades sin opción con el extra -1 y el 0 («Elegir») solo en las que admiten extra', () => {
        const service = crearServicio({ post: jasmine.createSpy('post') } as any);
        const pj = crearPersonajeMock();
        const habilidad = (Id: number, Nombre: string, extra: Partial<Personaje['Habilidades'][number]>) => ({
            Id, Nombre, Clasea: true, Car: 'Sabiduria', Mod_car: 0, Rangos: 1, Rangos_varios: 0, Extra: '', Varios: '', Custom: false,
            ...extra,
        });
        pj.Habilidades = [
            habilidad(6, 'Avistar', { Soporta_extra: false }),
            habilidad(32, 'Saber', { Soporta_extra: true, Extra: 'Elegir', Extras: [{ Id_extra: 12, Extra: 'Religión', Descripcion: '' }] }),
            habilidad(33, 'Saber', { Soporta_extra: true, Extra: 'Religión', Extras: [{ Id_extra: 12, Extra: 'Religión', Descripcion: '' }] }),
            habilidad(40, 'Escuchar', {}),
        ];

        const payload = service.construirPayloadCreacionDesdePersonaje(pj, { idCampana: 1, idTrama: 1, idSubtrama: 1 });
        const extras = (payload.colecciones?.habilidades?.base ?? []).map((h) => [h.idHabilidad, h.idExtra]);

        expect(extras).toEqual([[6, -1], [32, 0], [33, 12], [40, -1]]);
    });

    it('crearPersonajeApiDesdeCreacion usa POST y normaliza respuesta', async () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({
                message: 'ok',
                idPersonaje: '22',
                ownerUserId: '00000000-0000-0000-0000-000000000009',
                idSesion: 41,
            })),
        } as any;
        const service = crearServicio(httpMock);

        const response = await service.crearPersonajeApiDesdeCreacion({
            personaje: {
                nombre: 'Aldric',
                ataqueBase: '1',
                idRaza: 1,
                idTipoCriatura: 1,
                idRegion: 0,
                campana: { id: 1 },
                trama: { id: 1 },
                subtrama: { id: 1 },
                visible_otros_usuarios: false,
            },
            caracteristicas: {
                fuerza: { valor: 10, minimo: 0, perdido: false },
                destreza: { valor: 10, minimo: 0, perdido: false },
                constitucion: { valor: 10, minimo: 0, perdido: false },
                inteligencia: { valor: 10, minimo: 0, perdido: false },
                sabiduria: { valor: 10, minimo: 0, perdido: false },
                carisma: { valor: 10, minimo: 0, perdido: false },
            },
            tamano: { idTamano: 1, origen: 'Web' },
        });

        expect(httpMock.post).toHaveBeenCalled();
        expect(response.idPersonaje).toBe(22);
        expect(response.ownerUserId).toBe('00000000-0000-0000-0000-000000000009');
        // Su sesión 0 (sesiones, fase 1).
        expect(response.idSesion).toBe(41);
        expect(response.reglasIgnoradas).toEqual([]);
    });

    it('crearPersonajeApiDesdeCreacion avisa de lo que el máster se ha saltado de su campaña (overrideReglasCampana)', async () => {
        const reglas = [
            { code: null, mensaje: 'La tirada mínima declarada no cumple la política de campaña.', field: null },
            { code: 'clase_de_monstruo_no_permitida', mensaje: 'La campaña no permite personajes de una clase de monstruo («Esqueleto»).', field: 'personaje.idRaza' },
        ];
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({
                message: 'ok', idPersonaje: 23, ownerUserId: '00000000-0000-0000-0000-000000000009', idSesion: 42, reglasIgnoradas: reglas,
            })),
        } as any;
        const toasts = jasmine.createSpyObj<AppToastService>('AppToastService', ['showInfo']);

        const response = await crearServicio(httpMock, toasts).crearPersonajeApiDesdeCreacion({} as any);

        expect(response.reglasIgnoradas).toEqual(reglas);
        expect(toasts.showInfo).toHaveBeenCalledOnceWith(AVISO_REGLAS_IGNORADAS, jasmine.objectContaining({
            lista: reglas.map((regla) => regla.mensaje),
        }));
    });

    it('crearPersonajeApiDesdeCreacion preserva status y code en 403 funcionales', async () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(throwError(() => new HttpErrorResponse({
                status: 403,
                error: {
                    error: 'Debes aceptar las normas de creación vigentes antes de continuar.',
                    code: 'CREATION_POLICY_ACCEPTANCE_REQUIRED',
                    policyKind: 'creation',
                },
            }))),
        } as any;
        const service = crearServicio(httpMock);
        let captured: any = null;

        try {
            await service.crearPersonajeApiDesdeCreacion({
                personaje: {
                    nombre: 'Aldric',
                    ataqueBase: '1',
                    idRaza: 1,
                    idTipoCriatura: 1,
                    idRegion: 0,
                    visible_otros_usuarios: false,
                },
                caracteristicas: {
                    fuerza: { valor: 10, minimo: 0, perdido: false },
                    destreza: { valor: 10, minimo: 0, perdido: false },
                    constitucion: { valor: 10, minimo: 0, perdido: false },
                    inteligencia: { valor: 10, minimo: 0, perdido: false },
                    sabiduria: { valor: 10, minimo: 0, perdido: false },
                    carisma: { valor: 10, minimo: 0, perdido: false },
                },
                tamano: { idTamano: 1, origen: 'Web' },
            });
            fail('Se esperaba un error funcional 403.');
        } catch (error: any) {
            captured = error;
        }

        expect(captured instanceof ProfileApiError).toBeTrue();
        expect(captured?.code).toBe('CREATION_POLICY_ACCEPTANCE_REQUIRED');
        expect(captured?.status).toBe(403);
        expect(captured?.message).toBe('Debes aceptar las normas de creación vigentes antes de continuar.');
    });

    it('normalizarPersonajeParaPersistenciaFinal deja competencias vacías y preserva Es_escudo', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        (pj as any).competencia_arma = null;
        (pj as any).competencia_armadura = [{ Id: 4, Nombre: 'Broquel', Es_escudo: 1 }];
        (pj as any).competencia_grupo_arma = undefined;
        (pj as any).competencia_grupo_armadura = {};

        const normalizado = service.normalizarPersonajeParaPersistenciaFinal(pj, 77);

        expect(normalizado.competencia_arma).toEqual([]);
        expect(normalizado.competencia_armadura).toEqual([{ Id: 4, Nombre: 'Broquel', Es_escudo: true }]);
        expect(normalizado.competencia_grupo_arma).toEqual([]);
        expect(normalizado.competencia_grupo_armadura).toEqual([]);
    });

    it('normalizarPersonajeParaPersistenciaFinal preserva Archivado', () => {
        const httpMock = {
            post: jasmine.createSpy('post').and.returnValue(of({})),
        } as any;
        const service = crearServicio(httpMock);
        const pj = crearPersonajeMock();
        pj.Archivado = true;

        const normalizado = service.normalizarPersonajeParaPersistenciaFinal(pj, 77);

        expect(normalizado.Archivado).toBeTrue();
    });

    it('mapApiDetalleToPersonaje normaliza progresionLanzador actor-scoped', () => {
        const service = crearServicio({} as any);
        const personaje = (service as any).mapApiDetalleToPersonaje({
            i: 9,
            n: 'Aldric',
            clases: [
                { id: 186, nombre: 'Mago', nivel: 10, lanzaConjuros: true, caracteristicaLanzamiento: 'Inteligencia', modificadorLanzamiento: 3 },
                { id: 187, nombre: 'Archimago', nivel: 2, lanzaConjuros: false, caracteristicaLanzamiento: null, modificadorLanzamiento: null },
            ],
            ra: {
                Nombre: 'Humano',
                Ajuste_nivel: 0,
                Tamano: { Nombre: 'Mediano', Modificador_presa: 0 },
                Dgs_adicionales: { Cantidad: 0 },
            },
            progresionLanzador: {
                selecciones: [
                    { idClaseAplicada: '187', nivelClaseAplicado: '1', indiceAumento: '1', idClaseObjetivo: '186' },
                    { idClaseAplicada: 0, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 186 },
                ],
            },
        } as any) as Personaje;

        expect(personaje.desgloseClases).toEqual([
            { Id: 186, Nombre: 'Mago', Nivel: 10, Dgs: 10, Caracteristica_lanzamiento: 'Inteligencia', Nivel_lanzador: null, Conjuros_diarios: null, Puntos_poder: null },
            { Id: 187, Nombre: 'Archimago', Nivel: 2, Dgs: 2, Caracteristica_lanzamiento: null, Nivel_lanzador: null, Conjuros_diarios: null, Puntos_poder: null },
        ]);
        expect(personaje.ProgresionLanzador).toEqual({
            selecciones: [
                { idClaseAplicada: 187, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 186 },
            ],
        });
        expect(personaje.Niveles_lanzador).toEqual([]);
    });

});
