import { Clase } from 'src/app/interfaces/clase';
import { DeidadDetalle } from 'src/app/interfaces/deidad';
import { DominioDetalle } from 'src/app/interfaces/dominio';
import { LanzamientoRaza, Raza } from 'src/app/interfaces/raza';
import { TipoCriatura } from 'src/app/interfaces/tipo_criatura';
import {
    dominiosRacialesConPoderes, dominiosRacialesPendientes, lanzamientoRacialPersonaje, tieneDominiosRaciales,
} from 'src/app/components/detalles/ficha/personaje-edad';
import { normalizeClase } from '../clase.service';
import { NuevoPersonajeService } from '../nuevo-personaje.service';
import { leerExperiencia } from '../sesiones.service';
import {
    dominiosAElegirDeLaRaza, dominiosDeLaRazaParaSuClase, dominiosRacialesElegidos, dominiosRacialesQueFaltan, textoDominiosAElegir,
} from './dominios-raciales';
import { vecesMaximasDeLaDote } from './monstruo-formulario';
import { normalizeRazaApi } from './raza-mapper';

// Tanda 8p de las reglas épicas (revisión del máster de la 8o, E1, E2, E3, E7 y E8; contrato: `EPICOS_FRONT.md`, «Tanda 8p»).

const DOMINIOS = { Bien: 1, Curacion: 2, Ley: 3, Saber: 4, Sol: 5, Guerra: 6 };
const LEGAL_BUENO = 1;
const NEUTRAL_BUENO = 4;

function lanzamientoApi(clase: { Id: number; Nombre: string; Con_dominios?: boolean; }, extra: Record<string, unknown> = {}): Record<string, unknown> {
    return { Clase: clase, Nivel: 7, Listas: [], ...extra };
}

const CLERIGO_REF = { Id: 4, Nombre: 'Clérigo', Con_dominios: true };
const candidatas = (Cantidad: number, ids: number[], De_la_deidad = false) => ({
    Cantidad, De_la_deidad,
    Listas: ids.map((Id) => ({ Tipo: 'dominio', Id, Nombre: Object.keys(DOMINIOS).find((k) => (DOMINIOS as any)[k] === Id) })),
});

/** El lamasu (MM, pág. 169): clérigo de 7.º, dos de Bien, Curación, Ley y Saber. */
const lamasu = (): LanzamientoRaza => normalizeRazaApi({
    Id: 50, Nombre: 'Lamasu',
    Lanzamiento: lanzamientoApi(CLERIGO_REF, { Listas_a_elegir: candidatas(2, [1, 2, 3, 4]) }),
}).Lanzamiento!;

/** El planotáreo (MM, pág. 13): dos de Bien, Guerra y Ley o de los de su deidad. */
const planotareo = (): LanzamientoRaza => normalizeRazaApi({
    Id: 51, Nombre: 'Ángel, planotáreo',
    Lanzamiento: lanzamientoApi(CLERIGO_REF, { Listas_a_elegir: candidatas(2, [1, 6, 3], true) }),
}).Lanzamiento!;

describe('Tanda 8p: los dominios que elige la raza, con su deidad y su alineamiento (E1 y E3)', () => {
    it('lee De_la_deidad del catálogo', () => {
        expect(planotareo().Listas_a_elegir?.De_la_deidad).toBeTrue();
        expect(lamasu().Listas_a_elegir?.De_la_deidad).toBeFalse();
    });

    it('las candidatas: las de su raza, las de su deidad si las toma de ella, y solo las de su alineamiento', () => {
        const pelor = [{ Id: DOMINIOS.Bien, Nombre: 'Bien' }, { Id: DOMINIOS.Sol, Nombre: 'Sol' }];
        expect(dominiosAElegirDeLaRaza(planotareo(), pelor)?.candidatas.map((c) => [c.id, c.deLaDeidad]))
            .toEqual([[1, false], [6, false], [3, false], [5, true]]);
        // El lamasu no las toma de su deidad (decisión del propietario: solo los ángeles, el clangarconte y el ghaele).
        expect(dominiosAElegirDeLaRaza(lamasu(), pelor)?.candidatas.map((c) => c.id)).toEqual([1, 2, 3, 4]);
        // Neutral bueno: Ley fuera (MJ, pág. 32).
        const sinLey = dominiosAElegirDeLaRaza(planotareo(), pelor, (id) => id !== DOMINIOS.Ley);
        expect(sinLey?.candidatas.map((c) => c.id)).toEqual([1, 6, 5]);
        expect(dominiosRacialesElegidos(sinLey, [3, 5])).toEqual([{ id: 5, nombre: 'Sol' }]);
        expect(dominiosRacialesQueFaltan(sinLey, [3, 5])).toBe(1);
        expect(dominiosAElegirDeLaRaza(normalizeRazaApi({ Id: 1, Nombre: 'Humano' }).Lanzamiento)).toBeNull();
    });

    it('la ficha y el catálogo, con la misma forma (propuesta 2 de la revisión de duplicados de la 8o)', () => {
        const deLaFicha = { cantidad: 2, candidatas: [{ id: 1, nombre: 'Bien', deLaDeidad: false }, { id: 5, nombre: 'Sol', deLaDeidad: true }] };
        expect(dominiosRacialesElegidos(deLaFicha, [5, 5, 9, 1, 3])).toEqual([{ id: 5, nombre: 'Sol' }, { id: 1, nombre: 'Bien' }]);
        expect(dominiosRacialesQueFaltan(deLaFicha, [1])).toBe(1);
    });

    it('el texto del detalle de la raza', () => {
        expect(textoDominiosAElegir(planotareo())).toBe('Elige 2 dominios entre Bien, Guerra y Ley o los de su deidad.');
    });
});

describe('Tanda 8p: los dominios del clérigo son los de su raza (E2)', () => {
    it('con una clase con dominios y alguno de su raza, fijo o elegido', () => {
        expect(dominiosDeLaRazaParaSuClase(lamasu(), [{ Id: 1, Nombre: 'Bien' }, { Id: 4, Nombre: 'Saber' }]))
            .toEqual([{ Id: 1, Nombre: 'Bien' }, { Id: 4, Nombre: 'Saber' }]);
        // Aún sin elegir: los suyos, ninguno, pero esa clase tampoco elige otros.
        expect(dominiosDeLaRazaParaSuClase(lamasu(), [])).toEqual([]);
        const androesfinge = normalizeRazaApi({
            Id: 52, Nombre: 'Androesfinge',
            Lanzamiento: lanzamientoApi(CLERIGO_REF, { Listas: [{ Tipo: 'dominio', Id: 1, Nombre: 'Bien' }, { Tipo: 'dominio', Id: 2, Nombre: 'Curación' }] }),
        }).Lanzamiento;
        expect(dominiosDeLaRazaParaSuClase(androesfinge, null)?.map((d) => d.Nombre)).toEqual(['Bien', 'Curación']);
    });

    it('sin dominios de su raza o con una clase sin dominios, la clase elige los suyos', () => {
        const dragon = normalizeRazaApi({
            Id: 53, Nombre: 'Dragón azul',
            Lanzamiento: lanzamientoApi({ Id: 8, Nombre: 'Hechicero' }, { Listas: [{ Tipo: 'dominio', Id: 3, Nombre: 'Ley' }] }),
        }).Lanzamiento;
        expect(dominiosDeLaRazaParaSuClase(dragon, null)).toBeNull();
        const sinDominios = normalizeRazaApi({ Id: 54, Nombre: 'Raza clériga', Lanzamiento: lanzamientoApi(CLERIGO_REF) }).Lanzamiento;
        expect(dominiosDeLaRazaParaSuClase(sinDominios, null)).toBeNull();
    });
});

describe('Tanda 8p: el motor de la creación con un lamasu y un ángel', () => {
    const TIPO = {
        Id: 1, Nombre: 'Bestia mágica', Id_tipo_dado: 1, Tipo_dado: 10, Rasgos: [], Oficial: true, Limite_inteligencia: 0,
        Come: true, Respira: true, Duerme: true,
    } as unknown as TipoCriatura;
    const raza = (id: number, nombre: string, lanzamiento: Record<string, unknown>): Raza => ({
        ...normalizeRazaApi({ Id: id, Nombre: nombre, Lanzamiento: lanzamiento }),
        Tipo_criatura: TIPO, Raciales: [], Subtipos: [], Sortilegas: [], DotesContextuales: [], Habilidades: { Base: [], Custom: [] },
        Modificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Tamano: { Id: 1, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 },
    } as unknown as Raza);
    const LAMASU = raza(50, 'Lamasu', lanzamientoApi(CLERIGO_REF, { Listas_a_elegir: candidatas(2, [1, 2, 3, 4]) }));
    const PLANOTAREO = raza(51, 'Ángel, planotáreo', lanzamientoApi(CLERIGO_REF, { Listas_a_elegir: candidatas(2, [1, 6, 3], true) }));
    const dominio = (Id: number, Nombre: string, extra: Partial<DominioDetalle> = {}): DominioDetalle =>
        ({ Id, Nombre, Oficial: true, Alineamientos: [], Dotes: [], Habilidades_claseas: [], Especiales: [], ...extra });
    const CATALOGO_DOMINIOS = [
        dominio(1, 'Bien', { Alineamientos: [{ Id: LEGAL_BUENO, Nombre: 'Legal bueno' }, { Id: NEUTRAL_BUENO, Nombre: 'Neutral bueno' }] }),
        dominio(2, 'Curación'),
        dominio(3, 'Ley', { Alineamientos: [{ Id: LEGAL_BUENO, Nombre: 'Legal bueno' }] }),
        dominio(4, 'Saber', { Especiales: [{ Id: 70, Nombre: 'Conocimiento del dominio' }] }),
        dominio(5, 'Sol'),
        dominio(6, 'Guerra'),
    ];
    const PELOR = {
        Id: 18, Nombre: 'Pelor', Dominios: [dominio(1, 'Bien'), dominio(5, 'Sol')],
    } as unknown as DeidadDetalle;
    const CLERIGO: Clase = normalizeClase({
        Id: 4, Nombre: 'Clérigo', Nivel_max_claseo: 2, Tipo_dado: { Id: 1, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Habilidades: { Base: [], Custom: [] }, Conjuros: { Dominio: true, Dominio_cantidad: 2 },
        Desglose_niveles: [1, 2].map((Nivel) => ({
            Nivel, Ataque_base: '+0', Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+2' }, Especiales: [], Dotes: [],
        })),
    });

    function crear(conRaza: Raza, dominiosRaciales: number[]): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoTiposCriatura([TIPO]);
        svc.setCatalogoHabilidades([]);
        svc.setCatalogoClases([CLERIGO]);
        svc.setCatalogoDotes([]);
        svc.setCatalogoConjuros([]);
        svc.setCatalogoDominios(CATALOGO_DOMINIOS);
        svc.setCatalogoDeidades([PELOR]);
        svc.PersonajeCreacion.Alineamiento = 'Legal bueno';
        svc.seleccionarRaza(conRaza, null, null, dominiosRaciales);
        return svc;
    }

    it('E2: el clérigo no elige dominios y los de su raza dan su poder concedido desde su primer nivel', () => {
        const svc = crear(LAMASU, [DOMINIOS.Bien, DOMINIOS.Saber]);
        expect(svc.PersonajeCreacion.Dominios_raciales).toEqual([{ Id: 1, Nombre: 'Bien' }, { Id: 4, Nombre: 'Saber' }]);
        expect(svc.dominiosDeLaRazaParaLaClase(CLERIGO)?.map((d) => d.Nombre)).toEqual(['Bien', 'Saber']);
        expect(svc.obtenerDominiosPendientesSiguienteNivelClase(CLERIGO)).toBeNull();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 12, Inteligencia: 10, Sabiduria: 16, Carisma: 10 });
        const r = svc.aplicarSiguienteNivelClase(CLERIGO, null, null, false, null, null);
        expect(r.aplicado).withContext(`${r.razon}`).toBeTrue();
        // Sin apuntarlos como dominios de clérigo (la API los da en la ficha desde los de su raza), con su poder.
        expect(svc.PersonajeCreacion.Dominios ?? []).toEqual([]);
        expect(svc.PersonajeCreacion.Claseas.map((c) => c.Nombre)).toContain('Conocimiento del dominio');
    });

    it('E1: tras los básicos, si su alineamiento deja fuera uno de los elegidos, hay que volver a elegirlos', () => {
        const svc = crear(LAMASU, [DOMINIOS.Bien, DOMINIOS.Ley]);
        expect(svc.dominiosRacialesPorRevisar()).toBeFalse();
        svc.PersonajeCreacion.Alineamiento = 'Neutral bueno';
        expect(svc.dominiosRacialesAElegir()?.candidatas.map((c) => c.id)).toEqual([1, 2, 4]);
        expect(svc.dominiosRacialesPorRevisar()).toBeTrue();
        svc.elegirDominiosRaciales([DOMINIOS.Bien, DOMINIOS.Curacion], { conSuAlineamiento: true });
        expect(svc.dominiosRacialesPorRevisar()).toBeFalse();
    });

    it('«No aplica» no elige dominios de alineamiento; sin alineamiento aún, no se mira (E3 de la revisión de la 8p)', () => {
        const svc = crear(LAMASU, [DOMINIOS.Curacion, DOMINIOS.Saber]);
        svc.PersonajeCreacion.Alineamiento = 'No aplica';
        expect(svc.dominiosRacialesAElegir()?.candidatas.map((c) => c.id)).toEqual([2, 4]);
        expect(svc.dominiosRacialesPorRevisar()).toBeFalse();
        svc.PersonajeCreacion.Alineamiento = '';
        expect(svc.dominiosRacialesAElegir()?.candidatas.map((c) => c.id)).toEqual([1, 2, 3, 4]);
        // Al elegir la raza, antes de los básicos, se ofrecen todas (se vuelven a pedir después).
        svc.PersonajeCreacion.Alineamiento = 'No aplica';
        expect(svc.dominiosRacialesAElegir(LAMASU, { conSuAlineamiento: false })?.candidatas.map((c) => c.id)).toEqual([1, 2, 3, 4]);
    });

    it('E3: con su deidad, el ángel tiene candidatas nuevas y se le vuelven a ofrecer', () => {
        const svc = crear(PLANOTAREO, [DOMINIOS.Bien, DOMINIOS.Guerra]);
        expect(svc.dominiosRacialesPorRevisar()).toBeFalse();
        svc.PersonajeCreacion.Deidad = 'Pelor';
        expect(svc.dominiosRacialesAElegir()?.candidatas.map((c) => c.id)).toEqual([1, 6, 3, 5]);
        expect(svc.dominiosRacialesPorRevisar()).toBeTrue();
        svc.elegirDominiosRaciales([DOMINIOS.Sol, DOMINIOS.Ley], { conSuAlineamiento: true });
        expect(svc.PersonajeCreacion.Dominios_raciales).toEqual([{ Id: 5, Nombre: 'Sol' }, { Id: 3, Nombre: 'Ley' }]);
        expect(svc.dominiosRacialesPorRevisar()).toBeFalse();
    });
});

describe('Tanda 8p: las veces de una dote de un monstruo (E7)', () => {
    it('una si no se repite; su tope o 20 si se repite', () => {
        expect(vecesMaximasDeLaDote({ Repetible: 0, Repetible_maximo: null })).toBe(1);
        expect(vecesMaximasDeLaDote({ Repetible: 1, Repetible_maximo: null })).toBe(20);
        expect(vecesMaximasDeLaDote({ Repetible: 1, Repetible_maximo: 5 })).toBe(5);
        expect(vecesMaximasDeLaDote(null)).toBe(1);
    });
});

describe('Tanda 8p: lo que lleva la ficha para el aviso de los dominios de su raza (A1)', () => {
    const conElegir = (elegidas: number[], cantidad = 2) => ({
        LanzamientoRacial: {
            clase: { id: 4, nombre: 'Clérigo', conDominios: true }, nivelRacial: 7, nivelesClase: 0, nivel: 7,
            nivelLanzador: 7, caracteristicaLanzamiento: null, modificadorLanzamiento: null, conjurosDiarios: [], listas: [],
            listasAElegir: { cantidad, candidatas: [], deLaDeidad: false, elegidas, faltan: cantidad - elegidas.length },
        },
    }) as any;

    it('cuántos faltan y la línea en ámbar de «Lanzamiento racial»; con todos elegidos, nada', () => {
        expect(dominiosRacialesPendientes(conElegir([]))).toBe(2);
        expect(lanzamientoRacialPersonaje(conElegir([]))!.dominiosQueFaltan)
            .toBe('Dominios: 0 de 2 elegidos. La tabla no cuenta aún el espacio de dominio.');
        expect(dominiosRacialesPendientes(conElegir([1]))).toBe(1);
        // C1 de la revisión de la 8p: con uno elegido ya tiene su espacio de dominio y la tabla lo cuenta (MJ, pág. 32).
        expect(lanzamientoRacialPersonaje(conElegir([1]))!.dominiosQueFaltan).toBe('Dominios: 1 de 2 elegidos.');
        expect(tieneDominiosRaciales(conElegir([1]))).toBeTrue();
        expect(tieneDominiosRaciales(conElegir([]))).toBeFalse();
        const conFijo = conElegir([]);
        conFijo.LanzamientoRacial.listas = [{ Tipo: 'dominio', Id: 9, Nombre: 'Sol' }];
        expect(tieneDominiosRaciales(conFijo)).toBeTrue();
        expect(dominiosRacialesConPoderes(conFijo)).toBeFalse();
        conFijo.LanzamientoRacial.nivelesClase = 1;
        expect(dominiosRacialesConPoderes(conFijo)).toBeTrue();
        expect(dominiosRacialesPendientes(conElegir([1, 4]))).toBe(0);
        expect(lanzamientoRacialPersonaje(conElegir([1, 4]))!.dominiosQueFaltan).toBeNull();
        expect(dominiosRacialesPendientes(null)).toBe(0);
    });

    it('`experiencia.puedeApuntar` de la ficha: se lee si es un booleano', () => {
        const base = { nivel: 1, px: 0, pxNivelActual: 0, pxSiguienteNivel: 1000, puedeSubir: false, nivelesPorSubir: 0, sesionAbierta: null };
        expect(leerExperiencia({ ...base, puedeApuntar: true })!.puedeApuntar).toBeTrue();
        expect(leerExperiencia({ ...base, puedeApuntar: false })!.puedeApuntar).toBeFalse();
        expect(leerExperiencia(base)!.puedeApuntar).toBeUndefined();
    });
});
