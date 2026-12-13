import { LanzamientoRaza } from 'src/app/interfaces/raza';
import { inteligenciasDeLaMascota, inteligenciasDeSusDg, puntosDeSusDgAdicionales, puntosPendientesDelCompanero } from './companero-reglas';
import { fichaDeLaCorreccion } from './correccion-ficha';
import { dominiosRacialesElegidos, dominiosRacialesQueFaltan, listasDelLanzamientoRacial, textoDominiosAElegir } from './dominios-raciales';
import { aumentosDeInteligenciaDeLaTabla } from './montura-reglas';
import { normalizeRazaApi } from './raza-mapper';
import { dotesVisibles } from 'src/app/components/detalles/ficha/criatura';
import { Dote } from 'src/app/interfaces/dote';
import { CompaneroMonstruoDetalle, MonstruoDetalle } from 'src/app/interfaces/monstruo';
import { dgDelMonstruoDelCompanero, huecosDeDotesDelCompanero, huecosQueLlenanLasDelMonstruo } from './companero-dotes';
import { dadosGolpeCompanero } from './companero-reglas';
import { extrasDeCriaturaDeLaDote } from './dote-extras-de-criatura';
import { normalizeConjuroElegido, normalizeContexto, vecesDeLaDote } from './dote-mapper';
import { vidaMediaDelMonstruo } from './mascota-payload';
import * as mascotaPg from './mascota-pg';
import { dotesParaLosPg, pgDeLasDotesDeLaMascota, pgMediosDeLaMascota } from './mascota-pg';
import { construirMonstruoRequest, listasDesdeMonstruo, valorDesdeMonstruo } from './monstruo-formulario';
import { dadosDelMonstruo } from './montura-reglas';
import * as puntosGolpe from './puntos-golpe';
import { dgEnterosDeLaMascota } from './puntos-golpe';

// Tanda 8o de las reglas épicas (contrato: `docs/publica/EPICOS_FRONT.md`, «Tanda 8o»): la dote que su monstruo tiene más
// de una vez («Dureza (2)» del elasmosaurio, `Contexto.Veces`; E1 de la revisión del máster de la 8n), los DG de la
// mascota con una sola cuenta (propuesta 1 de la revisión de duplicados de la 8n) y la dote que pide un conjuro que conoce
// con los que puede lanzar (el clérigo-hechicero; decisión del propietario).

const DUREZA = { Id: 43, Nombre: 'Dureza', Modificadores: { Pg_a: 3 } } as unknown as Dote;
const ALERTA = { Id: 17, Nombre: 'Alerta' } as unknown as Dote;
const CATALOGO: Record<number, Dote> = { 43: DUREZA, 17: ALERTA };
const doteDelCatalogo = (id: number) => CATALOGO[id];

/** Una dote de su monstruo (la forma de `GET /monstruos`), con sus veces si son más de una. */
function deSuMonstruo(dote: Dote, contexto: Record<string, unknown> = {}) {
    return { Dote: dote, Contexto: normalizeContexto({ Entidad: 'Monstruo', Id_monstruo: 9, Id_extra: -1, Adicional: false, ...contexto }) };
}

/** Un compañero de prueba: su monstruo (DG, Constitución), sus DG adicionales y las dotes de su monstruo. */
function companero(cantidad: string, mod: number, dgAdi: number, dotes: any[]): CompaneroMonstruoDetalle {
    return {
        Id: 1, Id_companero: 1, Nombre: 'Prueba', Plantilla: { Id: 0, Nombre: '' }, Dg_adi: dgAdi, Trucos_adi: 0,
        Dados_golpe: { Cantidad: cantidad, Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
        Caracteristicas: { Fuerza: 10, Destreza: 10, Constitucion_modificador: mod, Inteligencia: 2 },
        Defensa: { Armadura_natural: 0 }, Habilidades: [], Especiales: [], Dotes: [...dotes], Dotes_monstruo: [...dotes], Mejoras: [],
    } as unknown as CompaneroMonstruoDetalle;
}

describe('Reglas épicas, tanda 8o', () => {
    describe('E1: la dote que su monstruo tiene más de una vez', () => {
        it('el mapper lee `Contexto.Veces` solo si son más de una', () => {
            expect(normalizeContexto({ Entidad: 'Monstruo', Id_extra: -1, Veces: 2 }).Veces).toBe(2);
            expect(normalizeContexto({ Entidad: 'Monstruo', Id_extra: -1, Veces: 1 }).Veces).toBeUndefined();
            expect(normalizeContexto({ Entidad: 'Monstruo', Id_extra: -1 }).Veces).toBeUndefined();
            expect([vecesDeLaDote(deSuMonstruo(DUREZA, { Veces: 6 })), vecesDeLaDote(deSuMonstruo(DUREZA)), vecesDeLaDote(null)]).toEqual([6, 1, 1]);
        });

        it('el elasmosaurio, 10d8+66 con Dureza (2) y Con 22: 111 PG (MM, pág. 70)', () => {
            const elasmosaurio = companero('10', 6, 0, [deSuMonstruo(DUREZA, { Veces: 2 })]);
            expect(dotesParaLosPg(elasmosaurio).length).toBe(2);
            const pgDotes = pgDeLasDotesDeLaMascota(elasmosaurio, 10, doteDelCatalogo);
            expect(pgDotes).toBe(6);
            expect(pgMediosDeLaMascota({ dados: '10', caras: 8, modConstitucion: 6, pgDotes })).toBe(111);
            // La criatura del familiar, con las dotes de su monstruo en `Dotes` ya normalizadas (por su `Id_monstruo`), igual;
            // una suya (la de `familiares_dotes`) no es de su monstruo.
            const suya = { Dote: DUREZA, Contexto: normalizeContexto({ Entidad: 'Familiar', Id_familiar: 3, Id_extra: -1 }) };
            expect(deSuMonstruo(DUREZA).Contexto.Id_monstruo).toBe(9);
            expect(vidaMediaDelMonstruo({
                Dados_golpe: { Cantidad: '10', Tipo_dado: { Id: 3, Nombre: 'd8' }, Suma: 0 },
                Caracteristicas: { Constitucion_modificador: 6 },
                Dotes: [deSuMonstruo(DUREZA, { Veces: 2 }), suya],
            } as any)).toBe(111);
        });

        it('la de su tabla que repite una de su monstruo no se cuenta otra vez; las elegidas con sus DG, sí', () => {
            const deSuTabla = { Dote: DUREZA, Contexto: { Entidad: 'personaje', Id_extra: 0 } };
            const elegida = { Dote: DUREZA, Contexto: { Entidad: 'personaje', Id_extra: 0, Dg: 6 } };
            const mascota = { Dotes_monstruo: [deSuMonstruo(DUREZA, { Veces: 3 })], Dotes: [deSuTabla, elegida] } as any;
            expect(dotesParaLosPg(mascota).length).toBe(4);
        });

        it('los huecos de dote de sus DG cuentan cada vez de las que no son adicionales', () => {
            // 6 DG: le tocan 3; Dureza (2) y Alerta llenan las tres; sin las veces, faltaría la del 6.º DG.
            const conVeces = companero('6', 0, 0, [deSuMonstruo(DUREZA, { Veces: 2 }), deSuMonstruo(ALERTA)]);
            expect(huecosQueLlenanLasDelMonstruo(conVeces)).toBe(3);
            expect(huecosDeDotesDelCompanero(conVeces)).toEqual([]);
            const sinVeces = companero('6', 0, 0, [deSuMonstruo(DUREZA), deSuMonstruo(ALERTA)]);
            expect(huecosDeDotesDelCompanero(sinVeces)).toEqual([6]);
            // La adicional no llena ninguno, con o sin veces.
            const adicional = companero('6', 0, 0, [deSuMonstruo(DUREZA, { Veces: 2, Adicional: true }), deSuMonstruo(ALERTA)]);
            expect(huecosQueLlenanLasDelMonstruo(adicional)).toBe(1);
        });

        it('el detalle del monstruo enseña sus veces, como su bloque', () => {
            expect(dotesVisibles([deSuMonstruo(DUREZA, { Veces: 2 }), deSuMonstruo(ALERTA)] as any).map((d) => d.nombre))
                .toEqual(['Dureza (2)', 'Alerta']);
        });

        it('el formulario de monstruos conserva y manda sus veces', () => {
            const monstruo = {
                Id: 9, Nombre: 'Elasmosaurio', Dotes: [deSuMonstruo(DUREZA, { Veces: 2 }), deSuMonstruo(ALERTA)],
            } as unknown as MonstruoDetalle;
            let n = 0;
            const listas = listasDesdeMonstruo(monstruo, () => `u${n++}`);
            expect(listas.dotes.map((f) => f.veces)).toEqual([2, 1]);
            const cuerpo = construirMonstruoRequest(valorDesdeMonstruo(monstruo), listas);
            // Solo las que no son una (sin ellas, la API pone 1).
            expect(cuerpo.dotes.map((d) => [d.id_dote, d.veces])).toEqual([[43, 2], [17, undefined]]);
            expect('veces' in cuerpo.dotes[1]).toBeFalse();
            listas.dotes[0].veces = undefined;
            expect(construirMonstruoRequest(valorDesdeMonstruo(monstruo), listas).dotes[0].veces).toBeUndefined();
            listas.dotes[0].veces = 25;
            expect(construirMonstruoRequest(valorDesdeMonstruo(monstruo), listas).dotes[0].veces).toBe(25);
        });
    });

    describe('los DG de la mascota, con una sola cuenta', () => {
        it('una fracción cuenta como uno, también para el compañero y la montura', () => {
            expect([dgEnterosDeLaMascota('1/4'), dgEnterosDeLaMascota('3/4', 2), dgEnterosDeLaMascota('5', 2), dgEnterosDeLaMascota('')])
                .toEqual([1, 3, 7, 0]);
            const tresCuartos = companero('3/4', 0, 2, []);
            expect([dgDelMonstruoDelCompanero(tresCuartos), dadosGolpeCompanero(tresCuartos)]).toEqual([1, 3]);
            expect(dadosDelMonstruo({ Dados_golpe: { Cantidad: '1/2' } } as any)).toBe(1);
            expect(dadosDelMonstruo({ Dados_golpe: { Cantidad: '7' } } as any)).toBe(7);
        });

        it('`mascota-pg` sigue dando las mismas funciones, las de `puntos-golpe`', () => {
            expect(mascotaPg.dgEnterosDeLaMascota).toBe(puntosGolpe.dgEnterosDeLaMascota);
            expect(mascotaPg.dadosComoFraccion).toBe(puntosGolpe.dadosComoFraccion);
            expect(puntosGolpe.dadosComoFraccion('1/4')).toEqual([1, 4]);
        });
    });

    describe('la dote que pide un conjuro que conoce, con los que puede lanzar', () => {
        const conjuroDeFamiliar = {
            Id: 3439, Nombre: 'Conjuro de familiar', Descripcion: '', Beneficio: '', Normal: '', Especial: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Tipos: [], Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0,
            Comp_arma: 0, Oficial: true,
            Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0, Extra_conjuro: 1 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Conjuro_elegido: normalizeConjuroElegido({ Tipo: 'arcano', Conocido: true }),
        } as unknown as Dote;
        const clase = (Id: number, Nombre: string, arcana: boolean) =>
            ({ Id, Nombre, arcana, divina: !arcana, nivelMaximo: 9, nivelMinimo: 0, lanzaSuNivelMaximo: true,
                preparaDeTodaSuLista: !arcana }) as any;
        // Un clérigo 15 / hechicero 1: lanza *Disipar magia* (Clr 3, Hec/Mag 3) como clérigo, no como hechicero.
        const criatura = (conocidos: { Id: number; Nombre: string; }[] = []) => ({
            armasNaturales: [], ataquesEspeciales: [], sortilegas: [], conjuros: conocidos,
            clasesLanzadoras: [clase(4, 'Clérigo', false), clase(7, 'Hechicero', true)],
            nivelesDeConjuros: new Map(conocidos.map((c) => [c.Id, [{ tipo: 'arcano' as const, nivel: 3 }]])),
            conjurosLanzables: () => [
                { Id: 30, Nombre: 'Disipar magia', Nivel_clase: [{ Id_clase: 4, Nivel: 3 }, { Id_clase: 7, Nivel: 3 }] },
                { Id: 31, Nombre: 'Curar heridas leves', Nivel_clase: [{ Id_clase: 4, Nivel: 1 }] },
            ],
        });

        it('C1 de la revisión del máster: lo que lanza como clérigo es divino, aunque esté en la lista del hechicero', () => {
            expect(extrasDeCriaturaDeLaDote(conjuroDeFamiliar, criatura())).toEqual([]);
            // Si es uno de los conocidos de su hechicero, sí.
            expect(extrasDeCriaturaDeLaDote(conjuroDeFamiliar, criatura([{ Id: 30, Nombre: 'Disipar magia' }])).map((c) => c.Nombre))
                .toEqual(['Disipar magia']);
        });

        it('una dote que pide un conjuro divino que conoce los ofrece todos (el principio del propietario)', () => {
            const divino = { ...conjuroDeFamiliar, Conjuro_elegido: normalizeConjuroElegido({ Tipo: 'divino', Conocido: true }) } as Dote;
            expect(extrasDeCriaturaDeLaDote(divino, criatura()).map((c) => c.Nombre)).toEqual(['Curar heridas leves', 'Disipar magia']);
        });
    });
});

describe('Tanda 8o: los dominios que elige la raza (E2)', () => {
    // El lamasu lanza como clérigo de 7.º y elige dos dominios de cuatro (MM, pág. 169).
    const lanzamiento = (): LanzamientoRaza => normalizeRazaApi({
        Id: 5, Nombre: 'Lamasu',
        Lanzamiento: {
            Clase: { Id: 4, Nombre: 'Clérigo', Con_dominios: true }, Nivel: 7, Listas: [],
            Listas_a_elegir: { Cantidad: 2, Listas: [1, 2, 3, 4].map((Id) => ({ Tipo: 'dominio', Id, Nombre: ['Bien', 'Curación', 'Ley', 'Saber'][Id - 1] })) },
        },
    }).Lanzamiento!;

    it('lee las candidatas del catálogo y sin ellas, null', () => {
        expect(lanzamiento().Listas_a_elegir?.Cantidad).toBe(2);
        expect(lanzamiento().Listas_a_elegir?.Listas.map((l) => l.Nombre)).toEqual(['Bien', 'Curación', 'Ley', 'Saber']);
        expect(normalizeRazaApi({ Id: 6, Nombre: 'Rakshasa', Lanzamiento: { Clase: { Id: 8, Nombre: 'Hechicero' }, Nivel: 7, Listas: [] } })
            .Lanzamiento?.Listas_a_elegir).toBeNull();
    });

    it('solo las candidatas, sin repetir y hasta su cantidad; son listas de su lanzamiento racial', () => {
        expect(dominiosRacialesElegidos(lanzamiento(), [3, 9, 3, 1, 2])).toEqual([{ Id: 3, Nombre: 'Ley' }, { Id: 1, Nombre: 'Bien' }]);
        expect(listasDelLanzamientoRacial(lanzamiento(), [{ Id: 2 }]).map((l) => `${l.Tipo} ${l.Nombre}`)).toEqual(['dominio Curación']);
        expect(dominiosRacialesQueFaltan(lanzamiento(), [{ Id: 2 }])).toBe(1);
        expect(dominiosRacialesElegidos(null, [1])).toEqual([]);
        expect(textoDominiosAElegir(lanzamiento())).toBe('Elige 2 dominios entre Bien, Curación, Ley y Saber.');
    });

    it('la corrección manda los que elige; sin elegir, la entrada como estaba', () => {
        const entrada: any = { personaje: { idRaza: 5 }, caracteristicas: {}, tamano: {}, colecciones: { dominiosRaciales: [{ idDominio: 1 }] }, niveles: [] };
        const cambios: any = { caracteristicas: {}, puntosGolpe: null, dotesQuitadas: [], dotesMantenidas: [], idiomasQuitados: [], conjurosQuitados: [] };
        expect(fichaDeLaCorreccion(entrada, { ...cambios, dominiosRaciales: [2, 4] }).colecciones?.dominiosRaciales).toEqual([{ idDominio: 2 }, { idDominio: 4 }]);
        expect(fichaDeLaCorreccion(entrada, cambios).colecciones?.dominiosRaciales).toEqual([{ idDominio: 1 }]);
    });
});

describe('Tanda 8o: los puntos de cada DG adicional con su Inteligencia (E3)', () => {
    it('la Inteligencia de cada DG: subirla no da puntos por los que ya tenía', () => {
        // 2 DG de su monstruo y 6 adicionales, con mejoras de Inteligencia en su 4.º y su 8.º DG: Int 14 ahora.
        expect(inteligenciasDeSusDg(14, 2, 6, [{ Dg: 4, Cantidad: 1 }, { Dg: 8, Cantidad: 1 }])).toEqual([12, 13, 13, 13, 13, 14]);
        expect(inteligenciasDeSusDg(null, 2, 2)).toEqual([null, null]);
        // Int 11 (+0) en el primero y 12 (+1) desde su 4.º DG, con 2 por DG: 2 + 3.
        expect(puntosDeSusDgAdicionales(2, [11, 12], 2)).toBe(5);
        expect(puntosDeSusDgAdicionales(2, 12, 2)).toBe(6);
        expect(puntosPendientesDelCompanero([], [], 2, 2, [11, 12])).toBe(5);
    });

    it('las de la mascota, con sus mejoras y lo que le sube su tabla', () => {
        const mascota = {
            Dados_golpe: '2', Dg_adi: 4, Caracteristicas: { Inteligencia: 8 },
            Mejoras: [{ Dg: 4, Id_caracteristica: 4, Caracteristica: 'Inteligencia' }, { Dg: 4, Id_caracteristica: 1, Caracteristica: 'Fuerza' }],
            Aumentos_inteligencia: [{ Dg: 5, Cantidad: 1 }],
        } as unknown as CompaneroMonstruoDetalle;
        expect(inteligenciasDeLaMascota(mascota)).toEqual([6, 7, 8, 8]);
    });

    it('la tabla de la montura: los DG que gana en el nivel en que le sube la Inteligencia van con la nueva', () => {
        // El caballo de guerra del paladín: +2 DG e Int 6 a nivel 5; +4 e Int 7 a nivel 8; +6 e Int 8 a nivel 11.
        const fila = (Nivel: number, Dg_adicionales: number, Inteligencia: number) =>
            ({ Nivel, Dg_adicionales, Armadura_natural: 0, Fuerza: 0, Inteligencia, Rc_sobre_nivel: null });
        const tabla: any = { Id: 1, Nombre: 'Paladín', Por_defecto: true, Incremento: { Dg_adicionales: 2, Armadura_natural: 2, Fuerza: 1, Inteligencia: 1 },
            Bonos: [fila(5, 2, 6), fila(8, 4, 7), fila(11, 6, 8)] };
        const niveles: any = { nivel: 11, incrementos: 0, incrementosBonos: 0, nivelRc: 11, idTabla: 1, ajusteBonos: 0 };
        const aumentos = aumentosDeInteligenciaDeLaTabla(tabla, niveles, 11, { inteligencia: 2, dados: 3 });
        expect(aumentos).toEqual([{ Dg: 6, Cantidad: 1 }, { Dg: 8, Cantidad: 1 }]);
        expect(inteligenciasDeSusDg(8, 3, 6, aumentos)).toEqual([6, 6, 7, 7, 8, 8]);
        // Con la de su monstruo más alta que la de la tabla (el unicornio, 10), no le sube.
        expect(aumentosDeInteligenciaDeLaTabla(tabla, niveles, 11, { inteligencia: 10, dados: 4 })).toEqual([]);
    });
});
