import { NuevoPersonajeService } from '../nuevo-personaje.service';
import { PersonajeService } from '../personaje.service';
import { normalizeClase } from '../clase.service';
import { normalizeDoteApi } from './dote-mapper';
import { normalizeRacial } from './racial-mapper';
import { getClaveSeleccionRacial } from './racial-opcionales';
import { normalizeRazaApi } from './raza-mapper';
import { calcularReservaPsionica, frasesPuntosPoderDeDote, frasesPuntosPoderDeRasgo, origenesDeLaReservaPsionica } from './reserva-psionica';
import { baseApi, guerreroApi } from 'src/testing/clases-de-monstruo-api';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';

// Los mismos casos que `tests/test_reserva_psionica.py` de la API (MPE, págs. 12-16; Señores de la locura, pág. 182).
const ELAN = normalizeRacial({ Id: 1, Nombre: 'Naturalmente psiónico (elan)', Puntos_poder: 2 });
const KALASHTAR = normalizeRacial({ Id: 3909, Nombre: 'Psiónica natural (kalashtar)', Puntos_poder_por_nivel: 1 });

function dote(id: number, nombre: string, modificadores: Record<string, number>, extra: Record<string, any> = {}) {
    return normalizeDoteApi({ Id: id, Nombre: nombre, Tipos: [{ Id: 1, Nombre: 'General' }], Modificadores: modificadores, ...extra });
}

const INNATO = dote(38, 'Talento innato', { Puntos_poder: 2 });
const PSIONICO = dote(945, 'Talento psiónico', { Puntos_poder: 2, Puntos_poder_crece: 1 }, {
    Repetible: 1, Prerrequisitos: { reserva_psionica: [{ Cantidad: 1, Opcional: 0, Frase: 'Reserva de 1 punto de poder' }] },
});
const DEFORMADA = dote(700, 'Mente deformada', { Puntos_poder_por_dote: 1, Puntos_poder_id_tipo_dote: 22 }, { Tipos: [{ Id: 22, Nombre: 'Aberrante' }] });
const ABERRANTE = dote(701, 'Sangre aberrante', {}, { Tipos: [{ Id: 22, Nombre: 'Aberrante' }] });

describe('reserva-psionica: la reserva de puntos de poder', () => {
    const reserva = (d: Partial<Parameters<typeof calcularReservaPsionica>[0]>) => calcularReservaPsionica({ clases: [], raciales: [], dotes: [], nivel: 1, ...d });

    it('sin nada que dé puntos, ninguna; con una clase psiónica que no da, 0', () => {
        expect(reserva({ raciales: [normalizeRacial({ Id: 3, Nombre: 'Visión' })], dotes: [ABERRANTE] })).toBeNull();
        expect(reserva({ clases: [{ nombre: 'Psiónico', puntos: { total: 0 } }] })).toEqual({ total: 0, partes: [] });
    });

    it('suma la clase, los rasgos (una vez cada uno, y por nivel) y las dotes', () => {
        const r = reserva({ clases: [{ nombre: 'Psiónico', puntos: { total: 14 } }], raciales: [ELAN, ELAN, KALASHTAR], dotes: [INNATO], nivel: 5 })!;
        expect(r.partes).toEqual([
            { tipo: 'clase', origen: 'Psiónico', valor: 14 },
            { tipo: 'rasgo', origen: 'Naturalmente psiónico (elan)', valor: 2 },
            { tipo: 'rasgo', origen: 'Psiónica natural (kalashtar)', valor: 5 },
            { tipo: 'dote', origen: 'Talento innato', valor: 2 },
        ]);
        expect(r.total).toBe(23);
    });

    it('la que crece al repetirla (2, 3, 4) y la que cuenta las de su tipo, ella incluida', () => {
        const repetida = reserva({ dotes: [PSIONICO, PSIONICO, PSIONICO] })!;
        expect(repetida.partes.map((parte) => parte.valor)).toEqual([2, 3, 4]);
        expect(origenesDeLaReservaPsionica(repetida)).toBe('Talento psiónico 9');
        expect(reserva({ dotes: [DEFORMADA, ABERRANTE, INNATO] })!.total).toBe(4);
    });

    it('la de una sola clase no se dice aparte: ya se ve en ella', () => {
        expect(origenesDeLaReservaPsionica({ total: 14, partes: [{ tipo: 'clase', origen: 'Psiónico', valor: 14 }] })).toBeNull();
        expect(origenesDeLaReservaPsionica({ total: 0, partes: [] })).toBeNull();
        expect(origenesDeLaReservaPsionica(null)).toBeNull();
        expect(origenesDeLaReservaPsionica({ total: 2, partes: [{ tipo: 'dote', origen: 'Talento innato', valor: 2 }] })).toBe('Talento innato 2');
    });

    it('las frases del detalle del rasgo y de la dote', () => {
        expect(frasesPuntosPoderDeRasgo(ELAN)).toEqual(['+2 puntos de poder']);
        expect(frasesPuntosPoderDeRasgo(KALASHTAR)).toEqual(['+1 punto de poder por nivel de personaje']);
        expect(frasesPuntosPoderDeDote(PSIONICO.Modificadores, null)).toEqual(['+2 puntos de poder; cada vez más que se tome, 1 más que la anterior']);
        expect(frasesPuntosPoderDeDote(DEFORMADA.Modificadores, 'Aberrante')).toEqual(['+1 punto de poder por cada dote de tipo Aberrante que tenga, esta incluida']);
    });

    it('lee la de la ficha de la API; sin ella, null', () => {
        const svc = new PersonajeService({ currentUser: null } as any, {} as any);
        const partes = [{ tipo: 'rasgo', origen: 'Psiónica natural (kalashtar)', valor: 3 }];
        expect(svc.fichaDeApi(crearDetalleApi({ reservaPsionica: { total: 3, partes } })).Reserva_psionica).toEqual({ total: 3, partes } as any);
        expect(svc.fichaDeApi(crearDetalleApi({ reservaPsionica: null })).Reserva_psionica).toBeNull();
    });
});

describe('reserva-psionica: la creación', () => {
    const guerrero = normalizeClase(guerreroApi());
    const psionico = normalizeClase({
        Id: 22, Nombre: 'Psiónico', Nivel_max_claseo: 20, Mod_salv_conjuros: 'Inteligencia', Conjuros: { Psionicos: true },
        Desglose_niveles: [2, 6].map((Reserva_psionica, i) => ({
            Nivel: i + 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
            nivel_max_poder_accesible_nivel_lanzadorPsionico: 1, Reserva_psionica,
        })),
    });

    function crear(raciales: Record<string, any>[] = []): NuevoPersonajeService {
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases([guerrero, psionico]);
        svc.setCatalogoDotes([INNATO, PSIONICO, DEFORMADA, ABERRANTE]);
        expect(svc.seleccionarRaza(normalizeRazaApi({ ...baseApi('enano'), rac: raciales }))).toBeTrue();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 16, Sabiduria: 10, Carisma: 10 });
        return svc;
    }

    const conDote = (svc: NuevoPersonajeService, ...dotes: any[]) => {
        svc.PersonajeCreacion.DotesContextuales = dotes.map((Dote, i) =>
            ({ Dote, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: `Dote ${i}` } } as any));
        (svc as any).recalcularDerivadasPorCombate();
    };

    it('sin clase psiónica: los rasgos suben con el nivel de personaje y la vista previa la lleva', () => {
        const svc = crear([{ ...KALASHTAR }]);
        [1, 2, 3].forEach(() => expect(svc.aplicarSiguienteNivelClase(guerrero).aplicado).toBeTrue());
        expect(svc.PersonajeCreacion.Reserva_psionica).toEqual({ total: 3, partes: [{ tipo: 'rasgo', origen: 'Psiónica natural (kalashtar)', valor: 3 }] });
        conDote(svc, INNATO, PSIONICO, PSIONICO);
        expect(svc.PersonajeCreacion.Reserva_psionica?.total).toBe(3 + 2 + 2 + 3);
    });

    it('con una clase psiónica, los puntos de la clase (con los adicionales) van también en ella', () => {
        const svc = crear();
        expect(svc.aplicarSiguienteNivelClase(psionico).aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.desgloseClases[0].Puntos_poder).toEqual({ base: 2, adicionales: 1, total: 3, puedeManifestar: true });
        expect(svc.PersonajeCreacion.Reserva_psionica).toEqual({ total: 3, partes: [{ tipo: 'clase', origen: 'Psiónico', valor: 3 }] });
    });

    it('el prerrequisito de reserva se cumple con una dote que la da, y una dote no se lo da a sí misma', () => {
        const svc = crear();
        svc.aplicarSiguienteNivelClase(guerrero);
        const evalua = (yaLaTiene: boolean) => (svc as any).evaluarPrerrequisitosDote(PSIONICO, 0, '', null, yaLaTiene).estado;
        expect(evalua(false)).toBe('blocked_failed');
        conDote(svc, INNATO);
        expect(evalua(false)).not.toBe('blocked_failed');
        conDote(svc, INNATO, PSIONICO);
        expect(svc.dotesSinSusPrerrequisitos()).toEqual([]);
        conDote(svc, PSIONICO);
        expect(svc.dotesSinSusPrerrequisitos().map((d) => d.idDote)).toEqual([945]);
    });

    it('el talaire: el rasgo opcional de su casa le concede su dote al elegirlo', () => {
        // Como `GET /razas/2199` de `rol_dev`: las casas, un grupo opcional, cada una con su dote.
        const adon = dote(4757, 'Talento innato (Adon)', { Puntos_poder: 1 });
        const celare = dote(4758, 'Talento innato (Celare)', { Puntos_poder: 1 });
        const casa = (id: number, nombre: string, d: typeof adon) => ({
            Id: id, Nombre: nombre, Opcional: 1, Dotes: [{ Id_dote: d.Id, Dote: d.Nombre, Id_extra: null, Extra: null }],
        });
        const svc = new NuevoPersonajeService();
        svc.setCatalogoClases([guerrero]);
        svc.setCatalogoDotes([adon, celare]);
        const talaire = normalizeRazaApi({
            ...baseApi('humano'), i: 2199, n: 'Talaire', Grupos_raciales: [{ Grupo: 1, Elecciones: 1, Maximo_con_ajuste: null }],
            rac: [casa(48764, 'Casa Adon (talaire)', adon), casa(48765, 'Casa Celare (talaire)', celare), { Id: 48770, Nombre: 'Sangre humana (talaire)', Opcional: 0 }],
        });
        expect(svc.seleccionarRaza(talaire)).withContext('sin elegir casa').toBeFalse();
        expect(svc.seleccionarRaza(talaire, null, { 1: getClaveSeleccionRacial(talaire.Raciales[1]) })).toBeTrue();
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 });
        svc.aplicarSiguienteNivelClase(guerrero);
        expect(svc.PersonajeCreacion.Raciales.map((r) => r.Nombre).sort()).toEqual(['Casa Celare (talaire)', 'Sangre humana (talaire)']);
        expect(svc.PersonajeCreacion.DotesContextuales.map((d) => [d.Dote.Nombre, (d.Contexto as any).Origen]))
            .toEqual([['Talento innato (Celare)', 'Casa Celare (talaire)']]);
        expect(svc.PersonajeCreacion.Reserva_psionica).toEqual({ total: 1, partes: [{ tipo: 'dote', origen: 'Talento innato (Celare)', valor: 1 }] });
    });
});
