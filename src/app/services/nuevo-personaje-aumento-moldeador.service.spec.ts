import { NuevoPersonajeService } from './nuevo-personaje.service';
import { PersonajeService } from './personaje.service';
import { normalizeClase } from './clase.service';
import { Clase } from '../interfaces/clase';
import { Personaje } from '../interfaces/personaje';
import { PersonajeCreateRequestDto } from '../interfaces/personajes-api';
import { Raza } from '../interfaces/raza';
import { TipoCriatura } from '../interfaces/tipo_criatura';
import { DestinoConjuroAdicional } from './utils/conjuros-adicionales';
import { claveHabilidad } from './utils/habilidad-clave';
import { fichaSinElNivel, indiceDelNivelQueSePierde } from './utils/perder-nivel';
import { moldeadoEncarnadoApi } from 'src/testing/incarnum';

// El aumento de clase moldeadora en el motor (tanda 4 de la fase 3 de personajes, subtanda C; estudio del máster de las
// clases de prestigio de incarnum, D1-D5): se elige al tomar el nivel (sola si solo hay una clase que moldea), sube la
// tabla y el nivel de moldeador de la elegida, va en el alta y en la subida, y la pérdida del nivel la quita.

const TIPO = {
    Id: 1, Nombre: 'Humanoide', Descripcion: '', Manual: 'Manual', Id_tipo_dado: 1, Tipo_dado: 8, Id_ataque: 1,
    Id_fortaleza: 1, Id_reflejos: 1, Id_voluntad: 1, Id_puntos_habilidad: 1, Come: true, Respira: true, Duerme: true,
    Recibe_criticos: true, Puede_ser_flanqueado: true, Pierde_constitucion: false, Limite_inteligencia: 0,
    Tesoro: 'Normal', Id_alineamiento: 0, Rasgos: [], Oficial: true,
} as unknown as TipoCriatura;

const HUMANO = {
    Id: 1, Nombre: 'Humano', Ajuste_nivel: 0, Manual: 'Manual', Clase_predilecta: 'Cualquiera',
    Modificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
    Alineamiento: {
        Id: 0, Basico: { Id_basico: 0, Nombre: 'No aplica' }, Ley: { Id_ley: 0, Nombre: 'No aplica' },
        Moral: { Id_moral: 0, Nombre: 'No aplica' }, Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' }, Descripcion: '',
    },
    Oficial: true, Ataques_naturales: '', Tamano: { Id: 1, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
    Dgs_adicionales: {
        Cantidad: 0, Dado: 'd8', Tipo_criatura: 'Humanoide', Ataque_base: 0, Dotes_extra: 0, Puntos_habilidad: 0,
        Multiplicador_puntos_habilidad: 1, Fortaleza: 0, Reflejos: 0, Voluntad: 0,
    },
    Reduccion_dano: '', Resistencia_magica: '', Resistencia_energia: '', Heredada: false, Mutada: false,
    Tamano_mutacion_dependiente: false,
    Prerrequisitos: { actitud_prohibido: [], actitud_requerido: [], alineamiento_prohibido: [], alineamiento_requerido: [], tipo_criatura: [] },
    Armadura_natural: 0, Varios_armadura: 0, Correr: 30, Nadar: 0, Volar: 0, Maniobrabilidad: { Id: 0, Nombre: '-' },
    Trepar: 0, Excavar: 0, Altura_rango_inf: 1.5, Altura_rango_sup: 1.9, Peso_rango_inf: 50, Peso_rango_sup: 90,
    Edad_adulto: 15, Edad_mediana: 35, Edad_viejo: 53, Edad_venerable: 70, Espacio: 5, Alcance: 5, Tipo_criatura: TIPO,
    Subtipos: [], Sortilegas: [], Raciales: [], Habilidades: { Base: [], Custom: [] }, DotesContextuales: [],
} as unknown as Raza;

const AUMENTA_TABLA = { Id: 1, Nombre: 'Aumenta clase moldeadora', Sube_tabla: true, Fusiones_extra: 0, Vinculos_extra: 0 };
const AUMENTA_NIVEL = { Id: 2, Nombre: 'Aumenta el nivel de moldeador', Sube_tabla: false, Fusiones_extra: 0, Vinculos_extra: 1 };

function clase(id: number, nombre: string, niveles: number, extra: Record<string, any> = {}, porNivel: (n: number) => Record<string, any> = () => ({})): Clase {
    return normalizeClase({
        Id: id, Nombre: nombre, Nivel_max_claseo: niveles, Tipo_dado: { Id: 1, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Habilidades: { Base: [], Custom: [] },
        Desglose_niveles: Array.from({ length: niveles }, (_, i) => ({
            Nivel: i + 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' }, Especiales: [], Dotes: [],
            ...porNivel(i + 1),
        })),
        ...extra,
    });
}

const ENCARNADO = clase(405, 'Encarnado', 5, { Moldeado: moldeadoEncarnadoApi() });
const TOTEMISTA = clase(407, 'Totemista', 5, { Moldeado: moldeadoEncarnadoApi() });
// Una clase de prestigio de prueba con los dos tipos de aumento y un chakra que abre para todas (como el jerarca de
// zafiro y el maestro forjador del alma de hierro, pero con sus datos: el motor no mira nombres ni ids).
const PRESTIGIO = clase(900, 'Prestigio de prueba', 2, {
    Chakras_abiertos: [{ Id: 37, Nombre: 'Brazos', Nombre_original: 'Arms', Traducido: true, Nivel: 2 }],
}, (n) => ({ Aumentos_clase_moldeadora: [n === 1 ? AUMENTA_TABLA : AUMENTA_NIVEL] }));
const CLASES = [ENCARNADO, TOTEMISTA, PRESTIGIO];

function crear(clases = CLASES): NuevoPersonajeService {
    const svc = new NuevoPersonajeService();
    svc.setCatalogoTiposCriatura([TIPO]);
    svc.setCatalogoHabilidades([]);
    svc.setCatalogoClases(clases);
    svc.setCatalogoDotes([]);
    svc.setCatalogoConjuros([]);
    svc.seleccionarRaza(HUMANO);
    svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 16, Inteligencia: 10, Sabiduria: 14, Carisma: 10 });
    return svc;
}

/** Aplica el nivel (con la clase moldeadora que recibe el aumento, si se da) y cierra lo pendiente. */
function aplicarNivel(svc: NuevoPersonajeService, c: Clase, aumentoMoldeador: number | null = null,
    adicionales: DestinoConjuroAdicional[] | null = null): void {
    const r = svc.aplicarSiguienteNivelClase(c, null, null, false, null, null, aumentoMoldeador, adicionales);
    expect(r.aplicado).withContext(`${c.Nombre}: ${r.razon}`).toBeTrue();
    svc.registrarDotesPendientesPorProgresion(`${c.Nombre} nivel ${r.nivelAplicado}`);
    svc.iniciarDistribucionHabilidadesPorClase(c);
    for (const habilidad of svc.getHabilidadesSesion())
        for (let i = 0; i < 20 && svc.puedeSubirRangoHabilidad(claveHabilidad(habilidad)); i++)
            svc.ajustarRangoHabilidad(claveHabilidad(habilidad), 1);
    svc.cerrarDistribucionHabilidades();
    for (let p = svc.getSiguienteDotePendiente(), i = 0; p && i < 10; p = svc.getSiguienteDotePendiente(), i++)
        svc.omitirDotePendiente(p.id);
}

function guardar(svc: NuevoPersonajeService, clases = CLASES): { entrada: PersonajeCreateRequestDto; personaje: Personaje; } {
    const pj = svc.PersonajeCreacion;
    pj.Nombre = 'Moldeador';
    pj.Campana = 'Sin campaña';
    const vida = svc.calcularVidaFinalAleatoria();
    pj.Vida = vida.total;
    const entrada = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(pj,
        { idAlineamiento: 1, idGenero: 1, idDeidad: 0, catalogos: { clases: clases.map((c) => ({ id: c.Id, nombre: c.Nombre })) } } as any,
        null, svc.getProgresionLanzadorPersistible());
    entrada.niveles = (svc.getNivelesParaGuardar(entrada.progresionLanzador, vida.detalle?.dados) ?? [])
        .map((n) => ({ ...n, ordenConocido: true } as any));
    return { entrada, personaje: JSON.parse(JSON.stringify(pj)) };
}

describe('El aumento de clase moldeadora en el motor', () => {
    it('con una sola clase que moldea se elige sola, sube su tabla y va en las elecciones del nivel', () => {
        const svc = crear();
        aplicarNivel(svc, ENCARNADO);
        aplicarNivel(svc, PRESTIGIO);
        expect(svc.PersonajeCreacion.ProgresionMoldeador?.selecciones)
            .toEqual([{ idClaseAplicada: 900, nivelClaseAplicado: 1, idClaseObjetivo: 405 }]);
        expect(svc.getOrdenNiveles()[1].elecciones).toContain(jasmine.objectContaining({ tipo: 'aumento_moldeador', idElemento: 405 }));
        const encarnado = svc.getIncarnumBorrador()!.clases.find((c) => c.id === 405)!;
        // La fila 2 de la tabla (3 a la vez, 1 vínculo) con los chakras de su nivel real: aún ninguno.
        expect(encarnado).toEqual(jasmine.objectContaining({ nivel: 1, nivelTabla: 2, nivelMoldeador: 2, fusionesTabla: 3, vinculos: 1 }));
        expect(encarnado.chakrasAbiertos).toEqual([]);
        expect(encarnado.aumentos.map((a) => a.tipo.nombre)).toEqual(['Aumenta clase moldeadora']);
    });

    it('con varias, pide la clase; el otro tipo solo sube el nivel de moldeador, y el chakra que abre la clase vale para todas', () => {
        const svc = crear();
        aplicarNivel(svc, ENCARNADO);
        aplicarNivel(svc, PRESTIGIO);
        aplicarNivel(svc, TOTEMISTA);
        const pendiente = svc.aplicarSiguienteNivelClase(PRESTIGIO, null, null, false, null, null);
        expect(pendiente.aplicado).toBeFalse();
        expect(pendiente.aumentoClaseMoldeadoraPendiente).toEqual({
            descripcion: 'Aumenta el nivel de moldeador',
            opciones: [{ idClase: 405, nombreClase: 'Encarnado' }, { idClase: 407, nombreClase: 'Totemista' }],
        });
        // Sin elegir no se toca nada.
        expect(svc.getOrdenNiveles().length).toBe(3);
        aplicarNivel(svc, PRESTIGIO, 407);

        const bloque = svc.getIncarnumBorrador()!;
        const totemista = bloque.clases.find((c) => c.id === 407)!;
        expect(totemista).toEqual(jasmine.objectContaining({ nivel: 1, nivelTabla: 1, nivelMoldeador: 2, vinculos: 1 }));
        expect(bloque.chakrasDeClases.map((d) => [d.chakra.nombre, d.clase.nombre])).toEqual([['Brazos', 'Prestigio de prueba']]);

        const { entrada, personaje } = guardar(svc);
        expect(entrada.progresionMoldeador).toEqual({
            selecciones: [
                { idClaseAplicada: 900, nivelClaseAplicado: 1, idClaseObjetivo: 405 },
                { idClaseAplicada: 900, nivelClaseAplicado: 2, idClaseObjetivo: 407 },
            ],
        });
        expect(entrada.niveles?.[3].elecciones).toContain(jasmine.objectContaining({ tipo: 'aumento_moldeador', idElemento: 407 }));

        // Al subir, el motor los lee de la entrada.
        const subida = new NuevoPersonajeService();
        subida.setCatalogoTiposCriatura([TIPO]);
        subida.setCatalogoClases(CLASES);
        subida.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(personaje)), entrada, raza: HUMANO });
        expect(subida.getIncarnumBorrador()!.clases.find((c) => c.id === 407)!.nivelMoldeador).toBe(2);

        // La pérdida del 2.º nivel de la clase de prestigio quita su aumento (la API rechaza el de un nivel que ya no tiene).
        const indice = indiceDelNivelQueSePierde(entrada.niveles, 900)!;
        expect(entrada.niveles?.[indice]).toEqual(jasmine.objectContaining({ idClase: 900, nivelClase: 2 }));
        const perdida = fichaSinElNivel({ entrada, indice, clase: PRESTIGIO, caras: 8, dgsAntes: 4 });
        expect(perdida.ficha.progresionMoldeador?.selecciones).toEqual([{ idClaseAplicada: 900, nivelClaseAplicado: 1, idClaseObjetivo: 405 }]);
    });
});

describe('Los conjuros diarios adicionales de una clase (el discípulo del dragón; Guía del DM, pág. 185)', () => {
    const lanzadora = (id: number, nombre: string) => clase(id, nombre, 5, { Mod_salv_conjuros: 'Sabiduria', Conjuros: { Divinos: true, Dependientes_alineamiento: false } },
        (n) => ({ Conjuros_diarios: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`Nivel_${i}`, i === 0 ? 3 : i <= n && i < 3 ? 1 : -1])) }));
    const CLERIGO = lanzadora(3, 'Clérigo');
    const DRUIDA = lanzadora(4, 'Druida');
    // Uno en el 1.º y dos en el 2.º: cuántos da cada nivel lo dice la tabla.
    const DISCIPULO = clase(901, 'Discípulo de prueba', 2, {}, (n) => ({ Conjuros_diarios_adicionales: n }));
    const SUYAS = [CLERIGO, DRUIDA, DISCIPULO];
    const destino = (c: Clase, nivelConjuro: number): DestinoConjuroAdicional => ({ idClase: c.Id, nombreClase: c.Nombre, nivelConjuro });

    it('pide la clase y el nivel de cada uno entre los que ya lanza; van en el alta, la subida los lee y la pérdida del nivel los quita', () => {
        const svc = crear(SUYAS);
        aplicarNivel(svc, CLERIGO);
        aplicarNivel(svc, DRUIDA);
        const pendiente = svc.aplicarSiguienteNivelClase(DISCIPULO, null, null, false, null, null);
        expect(pendiente.aplicado).toBeFalse();
        expect(pendiente.conjurosAdicionalesPendientes).toEqual({
            // El 0, que también lanzan, no: la API no lo admite.
            cantidad: 1, opciones: [destino(CLERIGO, 1), destino(DRUIDA, 1)],
        });
        aplicarNivel(svc, DISCIPULO, null, [destino(DRUIDA, 1)]);
        // Un nivel que no lanza no vale, y faltando uno de los dos se vuelve a pedir.
        expect(svc.aplicarSiguienteNivelClase(DISCIPULO, null, null, false, null, null, null, [destino(DRUIDA, 1), destino(DRUIDA, 2)])
            .conjurosAdicionalesPendientes?.cantidad).toBe(2);
        aplicarNivel(svc, DISCIPULO, null, [destino(CLERIGO, 1), destino(CLERIGO, 1)]);

        const fila = (nivelClaseAplicado: number, c: Clase, nivelConjuro: number) => ({ idClaseAplicada: 901, nivelClaseAplicado, idClaseObjetivo: c.Id, nivelConjuro });
        const todas = [fila(1, DRUIDA, 1), fila(2, CLERIGO, 1), fila(2, CLERIGO, 1)];
        const { entrada, personaje } = guardar(svc, SUYAS);
        expect(entrada.conjurosAdicionales).toEqual({ selecciones: todas });

        const subida = new NuevoPersonajeService();
        subida.setCatalogoTiposCriatura([TIPO]);
        subida.setCatalogoClases(SUYAS);
        subida.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(personaje)), entrada, raza: HUMANO });
        expect(subida.huecosDeConjurosAdicionales().map((h) => [h.nombreClase, h.nivelClaseAplicado, h.destino])).toEqual([
            ['Discípulo de prueba', 1, { idClase: 4, nivelConjuro: 1 }],
            ['Discípulo de prueba', 2, { idClase: 3, nivelConjuro: 1 }],
            ['Discípulo de prueba', 2, { idClase: 3, nivelConjuro: 1 }],
        ]);

        const indice = indiceDelNivelQueSePierde(entrada.niveles, 901)!;
        const perdida = fichaSinElNivel({ entrada, indice, clase: DISCIPULO, caras: 8, dgsAntes: 4 });
        expect(perdida.ficha.conjurosAdicionales?.selecciones).toEqual([todas[0]]);
    });

    it('sin ninguna clase que lance no hay nada que elegir: toma el nivel y el hueco queda sin elegir', () => {
        const svc = crear(SUYAS);
        aplicarNivel(svc, DISCIPULO);
        expect(guardar(svc, SUYAS).entrada.conjurosAdicionales).toBeUndefined();
        expect(svc.huecosDeConjurosAdicionales().map((h) => h.destino)).toEqual([null]);
    });
});
