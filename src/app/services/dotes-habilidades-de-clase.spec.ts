import { Clase } from '../interfaces/clase';
import { HABILIDADES_API, HUMANO_API } from 'src/testing/razas-condicionales-api';
import { normalizeClase } from './clase.service';
import { normalizeHabilidadBasica } from './habilidad.service';
import { NuevoPersonajeService } from './nuevo-personaje.service';
import { normalizeDoteApi } from './utils/dote-mapper';
import { claveHabilidad } from './utils/habilidad-clave';
import { textosDeHabilidadesDeClase } from './utils/habilidades-de-clase-de-dotes';
import { normalizeRazaApi } from './utils/raza-mapper';

/** Las habilidades de clase que dan las dotes (`Habilidades_de_clase` de `GET /dotes`), en el reparto de un nivel. */
const clase = (Id: number, Nombre: string) => normalizeClase({
    Id, Nombre, Nivel_max_claseo: 20, Conjuros: {}, Tipo_dado: { Id: 4, Nombre: 'd10' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Habilidades: { Base: [{ Id_habilidad: 6, Habilidad: 'Avistar', Id_extra: -1 }], Custom: [] },
    Desglose_niveles: [1, 2, 3].map((Nivel) => ({ Nivel, Ataque_base: `+${Nivel}`, Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+0' } })),
});
const GUERRERO = clase(7, 'Guerrero');
const CLERIGO = clase(4, 'Clérigo');

const fila = (datos: Record<string, unknown>) => ({ Id_extra_de_la_dote: null, Id_habilidad: null, Habilidad: null, Id_extra: -1, Extra: null, Solo_coste: false, ...datos });
const dote = (Id: number, Nombre: string, Habilidades: unknown[], Clases: unknown[] = []) =>
    normalizeDoteApi({ Id, Nombre, Habilidades_de_clase: { Clases, Habilidades } } as any);
const ESCUCHAR = HABILIDADES_API.find((h: any) => h.Nombre === 'Escuchar') as any;
const SALTAR = HABILIDADES_API.find((h: any) => h.Nombre === 'Saltar') as any;
const DOTES = {
    fija: dote(901, 'Fija', [fila({ Id_habilidad: ESCUCHAR.Id_habilidad, Habilidad: 'Escuchar' })]),
    deClerigo: dote(902, 'De clérigo', [fila({ Id_habilidad: ESCUCHAR.Id_habilidad, Habilidad: 'Escuchar' })], [{ Id: 4, Nombre: 'Clérigo' }]),
    elegida: dote(903, 'Elegida', [fila({})]),
    segunExtra: dote(904, 'Según el extra', [fila({ Id_extra_de_la_dote: 1, Id_habilidad: ESCUCHAR.Id_habilidad }), fila({ Id_extra_de_la_dote: 2, Id_habilidad: SALTAR.Id_habilidad })]),
    personalizada: dote(906, 'Psiladrón', [fila({ Id_habilidad_custom: 8, Habilidad: 'Conocimiento de psiónica' })]),
    soloCoste: dote(905, 'Solo el coste', [fila({ Solo_coste: true })]),
};

/** Un humano con un nivel de guerrero y esa dote, en el reparto de su segundo nivel (de `segunda`). */
function enElReparto(tomada: ReturnType<typeof dote> | null, idExtra = 0, segunda: Clase = GUERRERO): NuevoPersonajeService {
    const svc = new NuevoPersonajeService();
    const humano = normalizeRazaApi(HUMANO_API);
    svc.setCatalogoTiposCriatura([humano.Tipo_criatura]);
    svc.setCatalogoHabilidades(HABILIDADES_API.map(normalizeHabilidadBasica));
    svc.setCatalogoHabilidadesCustom([normalizeHabilidadBasica({ Id_habilidad: 8, Nombre: 'Conocimiento de psiónica', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Entrenada: true })]);
    svc.setCatalogoClases([GUERRERO, CLERIGO]);
    svc.setCatalogoDotes(Object.values(DOTES));
    svc.setCatalogoConjuros([]);
    expect(svc.seleccionarRaza(humano)).toBeTrue();
    svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 12, Constitucion: 12, Inteligencia: 10, Sabiduria: 10, Carisma: 10 });
    expect(svc.aplicarSiguienteNivelClase(GUERRERO).aplicado).toBeTrue();
    if (tomada)
        svc.PersonajeCreacion.DotesContextuales!.push({ Dote: tomada, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: idExtra, Extra: 'No aplica', Origen: 'Nivel 1' } } as any);
    const r = svc.aplicarSiguienteNivelClase(segunda);
    expect(r.aplicado).withContext(`${r.razon}`).toBeTrue();
    svc.iniciarDistribucionHabilidadesPorClase(segunda);
    return svc;
}

function coste(svc: NuevoPersonajeService, nombre: string): { cuesta: number; tope: number; } {
    const clave = claveHabilidad(svc.PersonajeCreacion.Habilidades.find((h) => h.Nombre === nombre)!);
    return { cuesta: svc.obtenerCosteRangoHabilidad(clave), tope: svc.obtenerLimiteRangoHabilidad(clave) };
}

describe('Las habilidades de clase que dan las dotes', () => {
    const deClase = { cuesta: 1, tope: 5 };
    const transclasea = { cuesta: 2, tope: 2 };

    it('sin la dote, transclásea; con ella, de clase en cualquier clase', () => {
        expect(coste(enElReparto(null), 'Escuchar')).toEqual(transclasea);
        expect(coste(enElReparto(DOTES.fija), 'Escuchar')).toEqual(deClase);
        expect(coste(enElReparto(DOTES.fija), 'Saltar')).toEqual(transclasea);
    });

    it('la de una clase cuesta 1 solo en sus niveles, con el máximo de una de clase para el personaje', () => {
        expect(coste(enElReparto(DOTES.deClerigo), 'Escuchar')).toEqual(transclasea);
        expect(coste(enElReparto(DOTES.deClerigo, 0, CLERIGO), 'Escuchar')).toEqual(deClase);
    });

    it('la que se elige y la que depende de lo que se eligió', () => {
        expect(coste(enElReparto(DOTES.elegida, SALTAR.Id_habilidad), 'Saltar')).toEqual(deClase);
        expect(coste(enElReparto(DOTES.elegida, SALTAR.Id_habilidad), 'Escuchar')).toEqual(transclasea);
        expect(coste(enElReparto(DOTES.segunExtra, 2), 'Saltar')).toEqual(deClase);
        expect(coste(enElReparto(DOTES.segunExtra, 2), 'Escuchar')).toEqual(transclasea);
    });

    it('la personalizada entra en el reparto y es de clase (Conocimiento de psiónica con Psiladrón)', () => {
        const svc = enElReparto(DOTES.personalizada);
        const suya = svc.PersonajeCreacion.Habilidades.find((h) => h.Nombre === 'Conocimiento de psiónica')!;
        expect([suya.Id, suya.Custom]).toEqual([8, true]);
        expect(coste(svc, 'Conocimiento de psiónica')).toEqual(deClase);
        expect(textosDeHabilidadesDeClase(DOTES.personalizada.Habilidades_de_clase).deClase).toEqual(['Conocimiento de psiónica']);
    });

    it('la que solo abarata no sube el máximo', () => {
        expect(coste(enElReparto(DOTES.soloCoste), 'Escuchar')).toEqual({ cuesta: 1, tope: 2 });
    });

    it('de la caché, sin los nulos, se lee igual; y el detalle las nombra', () => {
        const deLaCache = normalizeDoteApi({ Id: 1, Nombre: 'X', Habilidades_de_clase: { Habilidades: [{ Id_habilidad: 32, Habilidad: 'Saber', Id_extra: 56, Extra: 'Local' }] } } as any);
        expect(deLaCache.Habilidades_de_clase?.Habilidades[0].Id_extra_de_la_dote).toBeNull();
        expect(textosDeHabilidadesDeClase(deLaCache.Habilidades_de_clase)).toEqual({ deClase: ['Saber (local)'], aUnPunto: [], clases: [] });
        expect(textosDeHabilidadesDeClase(DOTES.soloCoste.Habilidades_de_clase).aUnPunto).toEqual(['Cualquier habilidad']);
        expect(normalizeDoteApi({ Id: 1, Nombre: 'X' } as any).Habilidades_de_clase).toBeNull();
    });
});
