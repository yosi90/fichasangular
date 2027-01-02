import { huecoDeLaFuente, mensajeConjurosDeDote, NuevoPersonajeService } from './nuevo-personaje.service';
import { conElPasoDeConjurosDeDotes } from '../components/sesiones/pasos-con-selectores';
import { MOTIVO_DOTE_EPICA } from './utils/dote-elegibilidad';
import { MOTIVO_SOLO_EPICA } from './utils/progresion-epica';
import { MOTIVO_SUSTITUCION_SIN_DOMINIOS } from './utils/niveles-sustitucion';
import { PersonajeService } from './personaje.service';
import { normalizeClase, normalizeSustitucion } from './clase.service';
import { Clase } from '../interfaces/clase';
import { Conjuro } from '../interfaces/conjuro';
import { Personaje } from '../interfaces/personaje';
import { Plantilla } from '../interfaces/plantilla';
import { PersonajeCreateRequestDto } from '../interfaces/personajes-api';
import { Raza } from '../interfaces/raza';
import { TipoCriatura } from '../interfaces/tipo_criatura';
import { claveDeHabilidad, claveHabilidad } from './utils/habilidad-clave';
import { mismoExtra, toInt, toNumber } from './utils/normalizacion';
import { plantillaApiDeEjemplo } from 'src/testing/plantilla-api';
import { caToqueYDesprevenidaSinDefensa } from './utils/ficha-pdf-totales';
import { totalesPersonaje } from './utils/personaje-totales';
import { fichaConLoDelMotor, fichaDeLaSubida, modConstitucionDeEntrada, puntosGolpeTrasSubida } from './utils/subida-nivel';
import { campoDelErrorASubida } from './utils/subida-nivel-vista';
import { fichaDeLaPlantilla, puntosGolpeTrasPlantilla } from './utils/adquirir-plantilla';
import { calcularSinLaPlantilla, loQueLeSobra, puntosGolpeSinPlantilla } from './utils/perder-plantilla';
import { fichaDeLaMutacion, loQuePierdeEnSuHueco } from './utils/adquirir-raza-mutada';
import { fichaDeLaCorreccion, sinLosConjurosDeDotesQueSeVan } from './utils/correccion-ficha';
import { fichaDeLaConversion } from './utils/conversion-muerto-viviente';
import { idExtraHabilidadParaGuardar } from './utils/habilidad-extra-visible';
import { fichaSinElNivel, perdidaDelNivel, quitarElNivelDelMotor, sinLoQueDabanLasDotes } from './utils/perder-nivel';
import { filasDeLasMascotas, perdidaConSusMascotas, sinLoQueYaNoDaLaMascota } from './utils/mascota-al-dia';
import { MotorDesdeFichaService } from './motor-desde-ficha.service';
import { construirCatalogoCompanerosDesdeMonstruos, claveCompanero } from './utils/companero-reglas';
import { leerCompaneroProgresion, leerFamiliarProgresion } from './utils/monstruo-mapper';
import { normalizeRacial } from './utils/racial-mapper';
import { claseDeLineaApi, lineaDeSangreApi } from 'src/testing/linea-de-sangre-api';
import { claveFamiliar, construirCatalogoFamiliaresDesdeMonstruos } from './utils/familiar-reglas';
import {
    ALERTA as ALERTA_FAMILIAR, BASICA as FAMILIAR_BASICO, CLASES_CON_FAMILIAR, COMPARTIR as COMPARTIR_FAMILIAR,
    EVASION_MEJORADA as EVASION_MEJORADA_FAMILIAR, FILO_AOJADOR, GATO, MONSTRUOS_FAMILIAR, PROGRESION_FAMILIAR_API, TRANSMITIR,
    VINCULO as VINCULO_FAMILIAR,
} from 'src/testing/familiar-api';
import {
    BISONTE, CELESTIAL as CELESTIAL_COMPANERO, CLASES_CON_COMPANERO, COMPANERO_ELEVADO, COMPARTIR_CONJUROS, DEVOCION, DRUIDA as DRUIDA_API, EVASION, EXPLORADOR, LOBO,
    MONSTRUOS_COMPANERO, PROGRESION_API, SENOR_DE_LAS_BESTIAS, TEJON, VINCULO,
} from 'src/testing/companero-animal-api';
import {
    aplicarReciclajeAlMotor, aptitudesDelReciclaje, conjurosParaAprender, conocidosParaReciclar, destinosDeRangos, dominiosParaReciclar, dotesParaReciclar,
    fichaConElReciclaje, filaDelReciclaje, filasDelReciclaje, habilidadesConRangos, huecoDeLaDoteReciclada, idiomasParaReciclar, loQueDejariaDeCumplir,
    motivoDeLaEscuela, motivoDeLaMascota, PlanReciclaje, rasgosParaReciclar, reciclajeDelPlan,
} from './utils/reciclaje';
import { aportaAlDarla, fuentesMascota } from './utils/mascota-cupos';
import {
    catalogoDelReciclaje, conLosRangosDelCompaneroNuevo, entradasDelCompaneroReciclado, entradasDelFamiliarReciclado, huecosDeMascota, nombreDeLaCriatura,
    planDeLaMascota,
} from './utils/reciclaje-mascota';
import { huecoDeEscuela, nombreDeLaEspecializacion, planDelDominio, planDeLaEscuela } from './utils/reciclaje-dominio-escuela';
import {
    aptitudesConElegir, cambiosDelRasgo, HuecoDeRasgo, huecoDeLaDoteDelRasgo, nombreDeLoQueTiene, nombreDeOpcion, PlanRasgo,
} from './utils/reciclaje-rasgos';
import { extrasElegiblesEspecial, tituloDeLaEleccion } from './utils/aptitudes-clase';

// La subida de nivel con el motor de la creación (roadmap de sesiones, fase 4; estudio de reglas, apartado 1): personajes
// de referencia de los manuales creados nivel a nivel, guardados como el cuerpo del alta (con sus `niveles` y las
// elecciones de cada uno) y subidos un nivel en otra instancia del motor hidratada desde ellos (`iniciarSubidaDesdeFicha`).

type Car = 'Fuerza' | 'Destreza' | 'Constitucion' | 'Inteligencia' | 'Sabiduria' | 'Carisma';

const TIPO: TipoCriatura = {
    Id: 1, Nombre: 'Humanoide', Descripcion: '', Manual: 'Manual', Id_tipo_dado: 1, Tipo_dado: 8, Id_ataque: 1,
    Id_fortaleza: 1, Id_reflejos: 1, Id_voluntad: 1, Id_puntos_habilidad: 1, Come: true, Respira: true, Duerme: true,
    Recibe_criticos: true, Puede_ser_flanqueado: true, Pierde_constitucion: false, Limite_inteligencia: 0,
    Tesoro: 'Normal', Id_alineamiento: 0, Rasgos: [], Oficial: true,
} as TipoCriatura;

function crearRaza(nombre: string, modificadores: Partial<Record<Car, number>> = {}): Raza {
    return {
        Id: 10, Nombre: nombre, Ajuste_nivel: 0, Manual: 'Manual', Clase_predilecta: 'Cualquiera',
        Modificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0, ...modificadores },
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
        Armadura_natural: 0, Varios_armadura: 0, Correr: 20, Nadar: 0, Volar: 0, Maniobrabilidad: { Id: 0, Nombre: '-' },
        Trepar: 0, Excavar: 0, Altura_rango_inf: 1.2, Altura_rango_sup: 1.4, Peso_rango_inf: 50, Peso_rango_sup: 80,
        Edad_adulto: 40, Edad_mediana: 125, Edad_viejo: 188, Edad_venerable: 250, Espacio: 5, Alcance: 5, Tipo_criatura: TIPO,
        Subtipos: [], Sortilegas: [], Raciales: [], Habilidades: { Base: [], Custom: [] }, DotesContextuales: [],
    } as unknown as Raza;
}

function diarios(...valores: number[]): Record<string, number> {
    const salida: Record<string, number> = {};
    for (let n = 0; n <= 9; n++)
        salida[`Nivel_${n}`] = valores[n] ?? -1;
    return salida;
}

function clase(raw: Record<string, any>): Clase {
    return normalizeClase({ Nivel_max_claseo: 20, Conjuros: {}, ...raw });
}

function nivel(n: number, extra: Record<string, any> = {}): Record<string, any> {
    return { Nivel: n, Ataque_base: `+${n}`, Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+0' }, ...extra };
}

/** Un juego de niveles de sustitución de la clase, como lo da la API, con esos niveles (`Quita`, `Dominios`…). */
function conSustituciones(c: Clase, niveles: Record<string, any>[]): Clase {
    return {
        ...c,
        Sustituciones: [normalizeSustitucion({
            Id: 900 + toInt(c.Id), Nombre: `Juego de ${c.Nombre}`, Nombre_original: null, Traducido: true, Familia: 'racial', Titulo: '',
            Clase: { Id: c.Id, Nombre: c.Nombre }, Tipo_dado: null, Puntos_habilidad: null, Retroactivo: false, Descripcion: '',
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 1 }, Oficial: true, Prerrequisitos: [], Habilidades: [],
            Niveles: niveles.map((n) => ({
                Ajustes: { Ataque_base: 0, Fortaleza: 0, Reflejos: 0, Voluntad: 0 }, Descripcion: '', Especiales: [], Dotes: [], Quita: [],
                Conjuros: [], Dominios: [], ...n,
            })),
        })],
    };
}

/** Una quita de un nivel de sustitución sin elemento (`libro_por_nivel`, `escuela`, `dominios`). */
function quitaDeSustitucion(tipo: string, alcance = 'nivel', cantidad: number | null = null): Record<string, any> {
    return { Tipo: tipo, Elemento: null, Id_extra: null, Extra: null, Nivel_conjuro: null, Cantidad: cantidad, Alcance: alcance, Aplaza_a_nivel: null, Sustituto: null };
}

function conjuro(id: number, nombre: string, idClase: number, nombreClase: string, nivelConjuro: number): Conjuro {
    return {
        Id: id, Nombre: nombre, Arcano: true, Divino: false, Psionico: false, Escuela: { Id: 0, Nombre: 'Universal' },
        Disciplina: { Id: 0, Nombre: '' }, Descriptores: [], Nivel_dominio: [], Nivel_disciplinas: [], Oficial: true,
        Nivel_clase: [{ Id_clase: idClase, Clase: nombreClase, Nivel: nivelConjuro, Espontaneo: false }],
    } as unknown as Conjuro;
}

function dote(id: number, nombre: string): any {
    return {
        Id: id, Nombre: nombre, Descripcion: '', Beneficio: '', Normal: '', Especial: '', Manual: { Id: 1, Nombre: 'MJ', Pagina: 1 },
        Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }], Repetible: 0, Repetible_distinto_extra: 0, Repetible_comb: 0, Comp_arma: 0,
        Oficial: true, Extras_soportados: { Extra_arma: 0, Extra_armadura_armaduras: 0, Extra_armadura_escudos: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] }, Modificadores: {}, Prerrequisitos: {},
    };
}

const HABILIDADES = [
    { Id_habilidad: 2, Nombre: 'Trepar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
    { Id_habilidad: 3, Nombre: 'Concentración', Id_caracteristica: 3, Caracteristica: 'Constitucion', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] },
];
const DOTES = [50, 51, 52, 53, 54, 55, 56].map((id) => dote(id, `Dote ${id}`));
const ref = (id: number, nombre: string) => ({ Id_habilidad: id, Nombre: nombre });

const GUERRERO = clase({
    Id: 7, Nombre: 'Guerrero', Tipo_dado: { Id: 4, Nombre: 'd10' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] }, Desglose_niveles: [1, 2, 3, 4, 5].map((n) => nivel(n)),
});
const PALADIN = clase({
    Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 4, Nombre: 'd10' }, Puntos_habilidad: { Id: 1, Valor: 2 }, Multiclase_restringida: true,
    Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] }, Desglose_niveles: [1, 2, 3, 4].map((n) => nivel(n)),
});
const LIBRO = { Nivel_cero_completo: true, Iniciales: 3, Iniciales_suman_caracteristica: true, Por_nivel: 2 };
const MAGO = clase({
    Id: 9, Nombre: 'Mago', Mod_salv_conjuros: 'Inteligencia', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Conjuros: { Arcanos: true, puede_elegir_especialidad: true, Libro: LIBRO },
    Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
    Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) }),
        nivel(3, { Conjuros_diarios: diarios(4, 2, 1) }), nivel(4, { Conjuros_diarios: diarios(4, 3, 2) })],
});
const HECHICERO = clase({
    Id: 8, Nombre: 'Hechicero', Mod_salv_conjuros: 'Carisma', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Conjuros: { Arcanos: true, Lanzamiento_espontaneo: true, Intercambio: { Desde: 4, Cada: 2, Margen: 2 } },
    Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
    Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(5, 3) }), nivel(2, { Conjuros_diarios: diarios(6, 4) }),
        nivel(3, { Conjuros_diarios: diarios(6, 5) }), nivel(4, { Conjuros_diarios: diarios(6, 6, 3) }), nivel(5, { Conjuros_diarios: diarios(6, 6, 4) })],
});
const CONJUROS = [
    conjuro(101, 'Detectar magia', 9, 'Mago', 0), conjuro(102, 'Luz', 9, 'Mago', 0), conjuro(103, 'Mano de mago', 9, 'Mago', 0),
    ...[111, 112, 113, 114, 115, 116, 117, 118].map((id) => conjuro(id, `Primero ${id}`, 9, 'Mago', 1)),
    conjuro(121, 'Invisibilidad', 9, 'Mago', 2),
    conjuro(201, 'Luz', 8, 'Hechicero', 0), conjuro(202, 'Mano de mago', 8, 'Hechicero', 0), conjuro(203, 'Detectar magia', 8, 'Hechicero', 0),
    conjuro(211, 'Proyectil mágico', 8, 'Hechicero', 1), conjuro(221, 'Invisibilidad', 8, 'Hechicero', 2),
];
const CLASES = [GUERRERO, PALADIN, MAGO, HECHICERO];

function catalogos(svc: NuevoPersonajeService): NuevoPersonajeService {
    svc.setCatalogoTiposCriatura([TIPO]);
    svc.setCatalogoHabilidades(HABILIDADES as any);
    svc.setCatalogoClases(CLASES);
    svc.setCatalogoDotes(DOTES);
    svc.setCatalogoConjuros(CONJUROS);
    return svc;
}

function crear(raza: Raza, caracteristicas: Partial<Record<Car, number>>): NuevoPersonajeService {
    const svc = catalogos(new NuevoPersonajeService());
    svc.seleccionarRaza(raza);
    svc.aplicarCaracteristicasGeneradas({ Fuerza: 10, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10, ...caracteristicas });
    return svc;
}

/**
 * Un nivel como lo hace la creación (y la subida): la clase, el incremento, los rangos, las dotes y los conjuros. Con
 * `opciones`: lo elegido en los grupos opcionales de la tabla y en sus aptitudes con «Elegir», sus dominios y las dotes entre las que
 * elegir las pendientes (la primera que se pueda; sin ellas, la primera de `DOTES` que no tenga, o ninguna).
 */
function aplicarNivel(svc: NuevoPersonajeService, c: Clase, incremento: Car = 'Fuerza', antesDeLosRangos?: () => void,
    opciones: { grupos?: Record<number, string>; extras?: Record<string, { idExtra: number; extra: string; }>; dotes?: any[]; dominios?: number[]; } = {}): void {
    const r = svc.aplicarSiguienteNivelClase(c, opciones.grupos ?? null, opciones.dominios ?? null, false, null, opciones.extras ?? null);
    expect(r.aplicado).withContext(`${c.Nombre}: ${r.razon}`).toBeTrue();
    const contexto = `${c.Nombre} nivel ${r.nivelAplicado}`;
    svc.registrarDotesPendientesPorEspeciales(r.especialesAplicados ?? [], contexto);
    svc.registrarAumentosPendientesPorProgresion(contexto);
    const aumentos = svc.getAumentosCaracteristicaPendientes();
    if (aumentos.length)
        expect(svc.aplicarAumentosCaracteristica(aumentos.map((a) => ({ idPendiente: a.id, caracteristica: incremento })))).toBeTrue();
    // Con el nombre de su raza, como la creación y la subida (el origen de su hueco).
    svc.registrarDotesPendientesPorRazaExtras(`${svc.RazaSeleccionada?.Nombre ?? 'Raza'}`);
    svc.registrarDotesPendientesPorProgresion(contexto);
    antesDeLosRangos?.();
    svc.iniciarDistribucionHabilidadesPorClase(c);
    // Primero las de clase y, con lo que sobre, las demás (el reparto no se cierra con puntos que se pueden gastar).
    const enOrden = [...svc.getHabilidadesSesion()].sort((a, b) =>
        Number(svc.esHabilidadClaseaEfectiva(claveHabilidad(b))) - Number(svc.esHabilidadClaseaEfectiva(claveHabilidad(a))));
    // Sin poner rangos en un hueco de clase solo por su familia (la segunda Artesanía): pediría su especialidad.
    for (const habilidad of enOrden.filter((h) => h.Clasea || !h.Soporta_extra || h.Extra))
        for (let i = 0; i < 20 && svc.puedeSubirRangoHabilidad(claveHabilidad(habilidad)); i++)
            svc.ajustarRangoHabilidad(claveHabilidad(habilidad), 1);
    expect(svc.cerrarDistribucionHabilidades()).not.toBeNull();
    for (let p = svc.getSiguienteDotePendiente(), i = 0; p && i < 10; p = svc.getSiguienteDotePendiente(), i++) {
        const tiene = (d: any) => (svc.PersonajeCreacion.DotesContextuales ?? []).some((x) => x?.Dote?.Id === d.Id);
        const pendiente = p;
        const aplicada = opciones.dotes
            ? opciones.dotes.some((d) => !tiene(d) && svc.aplicarDotePendiente(pendiente.id, { idDote: d.Id, idExtra: 0, extra: '' }))
            : (() => {
                const libre = DOTES.find((d) => !tiene(d));
                return !!libre && svc.aplicarDotePendiente(pendiente.id, { idDote: libre.Id, idExtra: 0, extra: '' });
            })();
        if (!aplicada)
            svc.omitirDotePendiente(p.id);
    }
    if (svc.getConjurosSesionActual().activa) {
        for (let i = 0; i < 20 && !svc.puedeCerrarSesionConjuros(); i++) {
            const libre = svc.filtrarConjurosDisponibles('', null, false)[0];
            if (!libre || !svc.seleccionarConjuroSesion(libre.Id))
                break;
        }
        svc.cerrarSesionConjuros();
    }
}

/**
 * Lo que guardaría el alta: el cuerpo del motor con sus niveles (en el orden y con lo elegido en cada uno). `catalogos`: los
 * de más con los que la creación da los ids (los dominios, las escuelas).
 */
function guardar(svc: NuevoPersonajeService, catalogos: Record<string, Array<{ id: number; nombre: string; }>> = {}, idDeidad = 0)
    : { entrada: PersonajeCreateRequestDto; personaje: Personaje; } {
    const pj = svc.PersonajeCreacion;
    pj.Nombre = 'Tordek';
    pj.Campana = 'Sin campaña';
    const vida = svc.calcularVidaFinalAleatoria();
    pj.Vida = vida.total;
    const entrada = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(pj,
        { idAlineamiento: 1, idGenero: 1, idDeidad, catalogos: { clases: CLASES.map((c) => ({ id: c.Id, nombre: c.Nombre })), ...catalogos } } as any,
        null, svc.getProgresionLanzadorPersistible());
    entrada.niveles = (svc.getNivelesParaGuardar(entrada.progresionLanzador, vida.detalle?.dados) ?? [])
        .map((n) => ({ ...n, ordenConocido: true } as any));
    return { entrada, personaje: JSON.parse(JSON.stringify(pj)) };
}

function subir(guardado: { entrada: PersonajeCreateRequestDto; personaje: Personaje; }, raza: Raza, clases: Clase[] = CLASES,
    dotes: any[] = DOTES): NuevoPersonajeService {
    const svc = catalogos(new NuevoPersonajeService());
    svc.setCatalogoClases(clases);
    svc.setCatalogoDotes(dotes);
    svc.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza });
    return svc;
}

describe('Subida de nivel con el motor de la creación (personajes de referencia)', () => {
    const ENANO = crearRaza('Enano', { Constitucion: 2, Carisma: -2 });
    const HUMANO = crearRaza('Humano');

    it('con otro cuerpo, lo físico sale de él y lo demás, de su raza', () => {
        const OGRO: Raza = {
            ...crearRaza('Ogro', { Fuerza: 10, Destreza: -2, Constitucion: 4, Inteligencia: -4, Carisma: -4 }), Id: 77, Ajuste_nivel: 2, Correr: 40, Armadura_natural: 5,
            Tamano: { Id: 5, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 } as any, Espacio: 10, Alcance: 10,
            Dgs_adicionales: { ...HUMANO.Dgs_adicionales, Cantidad: 4, Ataque_base: 3, Fortaleza: 4 },
        };
        const svc = crear(ENANO, { Inteligencia: 14 });
        aplicarNivel(svc, GUERRERO);
        const { entrada, personaje } = guardar(svc);
        const montar = (pj: Personaje, cuerpo: Raza | null) => {
            const motor = catalogos(new NuevoPersonajeService());
            motor.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(pj)), entrada, raza: ENANO, cuerpo });
            return motor;
        };
        const suyo = montar(personaje, null);
        // La ficha de la API: con las puntuaciones físicas de su cuerpo y el ajuste que cuenta (aquí, ninguno).
        const otro = montar({ ...personaje, Fuerza: personaje.Fuerza + 10, Cuerpo: { Id: 77, Nombre: 'Ogro', Ajuste_nivel: 0, Ajuste_de: 'ninguno', Via: null } } as any, OGRO);

        expect(suyo.razaDelCuerpo).toBe(suyo.RazaSeleccionada);
        expect([otro.RazaSeleccionada?.Nombre, otro.razaDelCuerpo?.Nombre]).toEqual(['Enano', 'Ogro']);
        expect([otro.PersonajeCreacion.Fuerza, otro.PersonajeCreacion.Carisma]).toEqual([personaje.Fuerza + 10, personaje.Carisma]);
        const [a, b] = [guardar(suyo).entrada, guardar(otro).entrada];
        // El tamaño, la velocidad y la armadura natural, del cuerpo; los DG, el ataque base y las salvaciones, los de siempre; el ajuste, el de la ficha.
        expect([b.personaje.idRaza, b.tamano?.idTamano, b.personaje.correr, b.personaje.armaduraNatural, b.personaje.ajuste]).toEqual([10, 5, 40, 5, 0]);
        expect([b.personaje.ataqueBase, b.colecciones?.dgsExtra, b.modificadores?.salvaciones])
            .toEqual([a.personaje.ataqueBase, a.colecciones?.dgsExtra, a.modificadores?.salvaciones]);
        // Sube de nivel como los demás y el cuerpo sigue; una raza mutada, no.
        aplicarNivel(otro, GUERRERO);
        expect(otro.PersonajeCreacion.Cuerpo?.Nombre).toBe('Ogro');
        expect(otro.adquirirRazaMutada({ ...HUMANO, Mutada: true } as Raza)).toBeFalse();
    });

    it('la creación apunta en cada nivel lo que se elige en él: dotes, rangos e incrementos (sin leer frases)', () => {
        const svc = crear(ENANO, { Fuerza: 15, Constitucion: 13 });
        [1, 2, 3, 4].forEach(() => aplicarNivel(svc, GUERRERO, 'Fuerza'));
        const niveles = guardar(svc).entrada.niveles!;
        const tipos = (i: number) => (niveles[i].elecciones ?? []).map((e) => e.tipo);
        expect(niveles.map((n) => [n.idClase, n.nivelClase])).toEqual([[7, 1], [7, 2], [7, 3], [7, 4]]);
        expect(tipos(0)).toContain('dote');
        expect(tipos(0)).toContain('rangos');
        expect(tipos(1)).not.toContain('dote');
        expect(tipos(2)).toContain('dote');
        expect(niveles[3].elecciones).toContain(jasmine.objectContaining({ tipo: 'incremento', idElemento: 1, valor: 1 }));
        expect(niveles[0].pg?.maximo).toBeTrue();
    });

    describe('lo que el personaje es por sus aptitudes de clase y sus dotes, sin guardarlo (API 1.83.0)', () => {
        const DRAGON = { ...TIPO, Id: 7, Nombre: 'Dragón', Pierde_constitucion: false } as TipoCriatura;
        const rasgo = (id: number, nombre: string, extra: Record<string, any> = {}) => normalizeRacial({ Id: id, Nombre: nombre, ...extra });
        const aptitud = (id: number, nombre: string, extra: Record<string, any>) => ({
            Especial: { Id: id, Nombre: nombre }, Id_extra: null, Extra: null, Opcional: 0, Id_interno: id, ...extra });
        const da = (racial: any, sustituye: any = null) => ({ Racial: racial, Id_extra: null, Extra: null, Sustituye: sustituye });
        const ALAS = rasgo(50, 'Alas', { Progresion: [{ Medida: 'dg', Desde: 1, Velocidad: { Tipo: 'Volar', Pies: 0, Como_terrestre: true, Maniobrabilidad: { Id: 3, Nombre: 'Regular' } } }] });
        const DISCIPULO = clase({
            Id: 40, Nombre: 'Discípulo', Tipo_dado: { Id: 4, Nombre: 'd10' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] }, Desglose_niveles: [
                nivel(1, { Especiales: [aptitud(61, 'Sentido ciego', { Raciales: [da(rasgo(51, "Sentido ciego 30'"))] })] }),
                nivel(2, { Especiales: [aptitud(61, 'Sentido ciego', { Id_interno: 62, Raciales: [da(rasgo(52, "Sentido ciego 60'"), { Id: 51, Nombre: "Sentido ciego 30'" })] }),
                    aptitud(63, 'Alas', { Raciales: [da(ALAS)] })] }),
                nivel(3, { Especiales: [aptitud(64, 'Apoteosis', { Tipo_criatura: { Tipo: { Id: 7, Nombre: 'Dragón' }, Subtipo: null } })] }),
            ],
        });
        const SUBTIPOS = [{ Id: 3, Nombre: 'Sangre dracónica', Incluido_en_tipo: { Id: 7, Nombre: 'Dragón' } },
            { Id: 69, Nombre: 'Psiónico', Por_ser_psionico: true }] as any;
        const HERENCIA = { ...dote(80, 'Herencia'), Subtipos: [{ Id: 3, Nombre: 'Sangre dracónica', Quita: false, Condicion: null }] };
        const BERSERKER = { ...dote(81, 'Berserker'), Subtipos: [{ Id: 9, Nombre: 'Fuego', Quita: false, Condicion: 'Durante la furia' }] };
        const PSIONICA = { ...dote(82, 'Cuerpo psiónico'), Tipos: [{ Id: 29, Nombre: 'Psiónica', Usado: 1, Requiere_psionico: true }] };
        const conCatalogos = (svc: NuevoPersonajeService) => {
            svc.setCatalogoTiposCriatura([TIPO, DRAGON]);
            svc.setCatalogoSubtipos(SUBTIPOS);
            svc.setCatalogoClases([GUERRERO, DISCIPULO]);
            svc.setCatalogoDotes([...DOTES, HERENCIA, BERSERKER, PSIONICA]);
            return svc;
        };
        const nombres = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.Raciales ?? []).map((r) => r.Nombre);

        it('los rasgos llegan a su nivel, sustituyen al anterior y el vuelo es su velocidad terrestre; nada se guarda', () => {
            const svc = conCatalogos(crear(HUMANO, { Fuerza: 13 }));
            aplicarNivel(svc, DISCIPULO);
            expect(nombres(svc)).toEqual(["Sentido ciego 30'"]);
            expect(svc.PersonajeCreacion.Raciales[0]).toEqual(jasmine.objectContaining({ Origen: 'Discípulo 1: Sentido ciego', De_aptitud: true }));
            aplicarNivel(svc, DISCIPULO);
            expect(nombres(svc)).toEqual(["Sentido ciego 60'", 'Alas']);
            expect(svc.PersonajeCreacion.Volar).toBe(svc.PersonajeCreacion.Correr);
            expect(svc.PersonajeCreacion.Maniobrabilidad?.Nombre).toBe('Regular');
            const guardado = guardar(svc, { clases: [{ id: 40, nombre: 'Discípulo' }] });
            expect(guardado.entrada.colecciones?.raciales ?? []).toEqual([]);
            expect(JSON.stringify(guardado.entrada)).toContain('"volar":0');

            // Hidratado desde la ficha, igual, y al subir gana el tipo; se guarda el suyo.
            const sube = conCatalogos(subir(guardado, HUMANO, [GUERRERO, DISCIPULO]));
            expect(nombres(sube)).toEqual(["Sentido ciego 60'", 'Alas']);
            aplicarNivel(sube, DISCIPULO);
            expect(sube.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Dragón');
            expect(sube.identidadPrerrequisitosActual().subtipos.map((s) => s.id)).toContain(3);
            expect(guardar(sube, { clases: [{ id: 40, nombre: 'Discípulo' }] }).entrada.personaje.idTipoCriatura).toBe(1);
            expect(sube.PersonajeCreacion.Identidad_propia?.Tipo_criatura.Nombre).toBe('Humanoide');
        });

        it('el subtipo de una dote cuenta y no se guarda; el que solo tiene en un caso, no cuenta', () => {
            const svc = conCatalogos(crear(HUMANO, { Fuerza: 13 }));
            aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: [HERENCIA] });
            expect(svc.PersonajeCreacion.Subtipos.map((s) => s.Nombre)).toEqual(['Sangre dracónica']);
            aplicarNivel(svc, GUERRERO);
            aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: [BERSERKER] });
            expect(svc.PersonajeCreacion.Subtipos.map((s) => s.Nombre)).toEqual(['Sangre dracónica']);
            const guardado = guardar(svc);
            expect(guardado.entrada.colecciones?.subtipos ?? []).toEqual([]);
            // De la ficha de la API, que ya lo trae, tampoco.
            expect(guardar(conCatalogos(subir(guardado, HUMANO))).entrada.colecciones?.subtipos ?? []).toEqual([]);
        });

        it('una dote de un tipo psiónico pide ser psiónico: un nivel de una clase psiónica basta, aunque no tenga reserva', () => {
            const PSI = clase({ Id: 41, Nombre: 'Guerrero psíquico', Tipo_dado: { Id: 4, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
                Conjuros: { Psionicos: true }, Desglose_niveles: [nivel(1)] });
            const svc = conCatalogos(crear(HUMANO, { Fuerza: 13 }));
            svc.setCatalogoClases([GUERRERO, PSI]);
            const evaluar = () => (svc as any).evaluarPrerrequisitosDote(PSIONICA, 0, '');
            svc.PersonajeCreacion.desgloseClases = [{ Id: 7, Nombre: 'Guerrero', Nivel: 1 }];
            expect(evaluar().estado).toBe('blocked_failed');
            expect(evaluar().razones.join()).toContain('Ser psiónico');
            svc.PersonajeCreacion.desgloseClases = [{ Id: 41, Nombre: 'Guerrero psíquico', Nivel: 1 }];
            expect(evaluar().estado).toBe('eligible');
        });
    });

    it('un guerrero enano que sube de 1 a 4: los niveles 2 y 3 no piden incremento; el 4, sí, y sin dote (MJ p. 22)', () => {
        const svc = crear(ENANO, { Fuerza: 15, Constitucion: 13 });
        aplicarNivel(svc, GUERRERO);
        let guardado = guardar(svc);
        const fuerzaInicial = guardado.personaje.Fuerza;
        for (const nivelPersonaje of [2, 3, 4]) {
            const subida = subir(guardado, ENANO);
            // Lo ya concedido no se vuelve a pedir; la base sale con la puntuación de antes.
            expect(subida.getDotesPendientes()).toEqual([]);
            expect(subida.PersonajeCreacion.Fuerza).toBe(guardado.personaje.Fuerza);
            expect(subida.PersonajeCreacion.Constitucion).toBe(guardado.personaje.Constitucion);
            const antes = subida.PersonajeCreacion.Fuerza;
            const r = subida.aplicarSiguienteNivelClase(GUERRERO);
            expect(r.aplicado).toBeTrue();
            subida.registrarAumentosPendientesPorProgresion(`Guerrero nivel ${nivelPersonaje}`);
            subida.registrarDotesPendientesPorProgresion(`Guerrero nivel ${nivelPersonaje}`);
            expect(subida.getAumentosCaracteristicaPendientes().length).toBe(nivelPersonaje === 4 ? 1 : 0);
            expect(subida.getDotesPendientes().length).toBe(nivelPersonaje === 3 ? 1 : 0);
            if (nivelPersonaje === 4) {
                const [pendiente] = subida.getAumentosCaracteristicaPendientes();
                expect(subida.aplicarAumentosCaracteristica([{ idPendiente: pendiente.id, caracteristica: 'Fuerza' }])).toBeTrue();
                expect(subida.PersonajeCreacion.Fuerza).toBe(antes + 1);
                expect(subida.getEleccionesDelNivelEnCurso()).toContain(jasmine.objectContaining({ tipo: 'incremento', idElemento: 1, valor: 1 }));
            }
            // La siguiente vuelta sube desde lo que guardaría esta subida.
            subida.getDotesPendientes().filter((d) => d.estado === 'pendiente').forEach((d) => subida.aplicarDotePendiente(d.id, { idDote: 55, idExtra: 0, extra: '' }));
            guardado = guardar(subida);
        }
        expect(guardado.personaje.Fuerza).toBe(fuerzaInicial + 1);
        expect((guardado.personaje.desgloseClases ?? []).map((c) => [c.Nombre, c.Nivel])).toEqual([['Guerrero', 4]]);
    });

    it('la ficha que se manda: la entrada con el nivel nuevo, el incremento y los rangos, y los niveles de antes tal cual', () => {
        const svc = crear(ENANO, { Fuerza: 15, Constitucion: 13 });
        [1, 2, 3].forEach(() => aplicarNivel(svc, GUERRERO));
        const guardado = guardar(svc);
        const subida = subir(guardado, ENANO);
        const cuerpoAntes = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            { ...subida.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
        aplicarNivel(subida, GUERRERO, 'Constitucion');
        const cuerpoDespues = new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            { ...subida.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
        const tiradas = (guardado.entrada.niveles ?? []).map((n) => n.pg?.tirada).filter((t): t is number => !!t);
        expect(tiradas.length).toBe(3);
        // Con 13 + 2 (enano) = 15 (+2) → 16 (+3): +1 retroactivo en cada uno de los 3 DG de antes.
        const pg = puntosGolpeTrasSubida({
            pgAntes: guardado.entrada.personaje.puntosGolpe ?? 0, modConAntes: modConstitucionDeEntrada(guardado.entrada),
            modConDespues: subida.PersonajeCreacion.ModConstitucion, tiradasAnteriores: tiradas, dgsSinTirada: 0, tirada: 6,
        });
        expect(modConstitucionDeEntrada(guardado.entrada)).toBe(2);
        expect(subida.PersonajeCreacion.ModConstitucion).toBe(3);
        expect(pg).toEqual(jasmine.objectContaining({ retroactivo: 3, delNivel: 9, exacto: true }));
        const ficha = fichaDeLaSubida({
            entrada: guardado.entrada, antes: cuerpoAntes, despues: cuerpoDespues, idClase: 7,
            nivel: { idClase: 7, nivelClase: 4, elecciones: subida.getEleccionesDelNivelEnCurso() }, puntosGolpe: pg.total,
        });
        expect(ficha.colecciones?.clases).toEqual([{ idClase: 7, nivel: 4 }]);
        expect(ficha.caracteristicas.constitucion.valor).toBe(guardado.entrada.caracteristicas.constitucion.valor + 1);
        expect(ficha.caracteristicas.fuerza.valor).toBe(guardado.entrada.caracteristicas.fuerza.valor);
        expect(ficha.personaje.puntosGolpe).toBe((guardado.entrada.personaje.puntosGolpe ?? 0) + 12);
        expect(ficha.niveles?.slice(0, 3)).toEqual(guardado.entrada.niveles!);
        expect(ficha.niveles?.[3].elecciones).toContain(jasmine.objectContaining({ tipo: 'incremento', idElemento: 3 }));
        expect(ficha.niveles?.[3].elecciones).toContain(jasmine.objectContaining({ tipo: 'rangos', idElemento: 2 }));
    });

    describe('las habilidades con especialidad (Artesanía, Saber)', () => {
        const EXTRAS = [{ Id_extra: 4, Extra: 'Caligrafía', Descripcion: '' }, { Id_extra: 5, Extra: 'Herrería', Descripcion: '' }];
        const artesania = (n: number) => ({ Id_habilidad: 20 + n, Nombre: `Artesanía ${n}`, Id_caracteristica: 4, Caracteristica: 'Inteligencia', Descripcion: '', Soporta_extra: true, Entrenada: false, Extras: EXTRAS });
        const conArtesania = (c: Clase) => clase({ ...c, Habilidades: { Base: [...(c.Habilidades?.Base ?? []), { Id_habilidad: 21, Nombre: 'Artesanía 1', Soporta_extra: true, Extras: EXTRAS }], Custom: [] } });
        const ARTESANO = conArtesania(GUERRERO);
        const OTRO = conArtesania(PALADIN);
        const conCatalogo = (svc: NuevoPersonajeService) => {
            svc.setCatalogoHabilidades([...HABILIDADES, artesania(1), artesania(2), artesania(3)] as any);
            svc.setCatalogoClases([ARTESANO, OTRO]);
            return svc;
        };
        const elegir = (svc: NuevoPersonajeService, id: number, extra: string) => () =>
            expect(svc.setExtraHabilidad(claveDeHabilidad(id, false), extra)).toBeTrue();
        const deClase = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.Habilidades.filter((h) => h.Id > 20 && h.Clasea).map((h) => h.Id).sort();
        const guardado = (): { entrada: PersonajeCreateRequestDto; personaje: Personaje; } => {
            const svc = conCatalogo(catalogos(new NuevoPersonajeService()));
            svc.seleccionarRaza(HUMANO);
            svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 10 });
            svc.setCatalogoHabilidades([...HABILIDADES, artesania(1), artesania(2), artesania(3)] as any);
            aplicarNivel(svc, ARTESANO, 'Fuerza', elegir(svc, 21, 'Caligrafía'));
            expect(deClase(svc)).toEqual([21]);
            return guardar(svc);
        };
        const subirla = (g: ReturnType<typeof guardado>) => {
            const svc = conCatalogo(catalogos(new NuevoPersonajeService()));
            // Como la ficha de la API: sin las especialidades que admite cada una.
            const personaje = { ...g.personaje, Habilidades: g.personaje.Habilidades.map(({ Soporta_extra, Extras, ...h }) => h) };
            svc.iniciarSubidaDesdeFicha({ personaje, entrada: g.entrada, raza: HUMANO } as any);
            return svc;
        };

        it('más rangos en la segunda Artesanía de la ficha: se apuntan con su especialidad y en su misma fila', () => {
            const g = guardado();
            const suya = g.personaje.Habilidades.find((h) => h.Id === 22)!;
            Object.assign(suya, { Extra: 'Herrería', Rangos: 1, Clasea: true });
            const fila = g.entrada.colecciones!.habilidades!.base!.find((h) => h.idHabilidad === 22)!;
            Object.assign(fila, { idExtra: 5, rangos: 1, clasea: true });
            const subida = subirla(g);
            const cuerpo = () => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
                { ...subida.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
            const antes = cuerpo();
            expect(subida.aplicarSiguienteNivelClase(ARTESANO).aplicado).toBeTrue();
            subida.iniciarDistribucionHabilidadesPorClase(ARTESANO);
            const segunda = subida.getHabilidadesSesion().find((h) => h.Id === 22)!;
            while (subida.puedeSubirRangoHabilidad(claveHabilidad(segunda)))
                subida.ajustarRangoHabilidad(claveHabilidad(segunda), 1);
            expect(subida.cerrarDistribucionHabilidades()).not.toBeNull();
            expect(subida.getEleccionesDelNivelEnCurso()).toContain({ tipo: 'rangos', idElemento: 22, idExtra: 5, valor: 2 });
            const ficha = fichaDeLaSubida({ entrada: g.entrada, antes, despues: cuerpo(), idClase: 10, nivel: { idClase: 10, nivelClase: 2 } as any, puntosGolpe: 10 });
            expect((ficha.colecciones?.habilidades?.base ?? []).filter((h) => h.idHabilidad === 22).map((h) => [h.idExtra, h.rangos])).toEqual([[5, 3]]);
        });

        it('al leer la ficha, la clase se queda con la Artesanía que ya tenía: no abre otra por elegir', () => {
            const subida = subirla(guardado());
            expect(deClase(subida)).toEqual([21]);
            aplicarNivel(subida, ARTESANO);
            expect(deClase(subida)).toEqual([21]);
        });

        it('la clase nueva comparte la que ya tiene (Artesanía es de clase para las dos, MJ cap. 4): no abre otra', () => {
            const subida = subirla(guardado());
            expect(subida.aplicarSiguienteNivelClase(OTRO).aplicado).toBeTrue();
            subida.iniciarDistribucionHabilidadesPorClase(OTRO);
            expect(deClase(subida)).toEqual([21]);
            const [suya, segunda] = [21, 22].map((id) => subida.getHabilidadesSesion().find((h) => h.Id === id)!);
            expect(subida.obtenerCosteRangoHabilidad(claveHabilidad(suya))).toBe(1);
            expect(subida.obtenerCosteRangoHabilidad(claveHabilidad(segunda))).toBe(1);
            // La segunda no pide especialidad hasta que se usa.
            expect(subida.esExtraHabilidadPendienteParaSesion(segunda)).toBeFalse();
            expect(subida.esExtraHabilidadPendienteParaSesion(suya)).toBeFalse();
        });

        it('la segunda Artesanía, de clase con sus rangos: sin elegirla no se cierra el reparto, y se guarda en su misma fila', () => {
            const g = guardado();
            const subida = subirla(g);
            const cuerpo = () => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
                { ...subida.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
            const antes = cuerpo();
            expect(subida.aplicarSiguienteNivelClase(OTRO).aplicado).toBeTrue();
            subida.iniciarDistribucionHabilidadesPorClase(OTRO);
            const segunda = subida.getHabilidadesSesion().find((h) => h.Id === 22)!;
            subida.ajustarRangoHabilidad(claveHabilidad(segunda), 1);
            expect(subida.esExtraHabilidadPendienteParaSesion(segunda)).toBeTrue();
            expect(subida.puedeCerrarDistribucionHabilidades()).toBeFalse();
            // La que ya tiene la otra no se ofrece.
            expect(subida.getOpcionesExtraHabilidad(segunda).map((o) => o.Extra)).toEqual(['Herrería']);
            elegir(subida, 22, 'Herrería')();
            expect(subida.esExtraHabilidadPendienteParaSesion(segunda)).toBeFalse();
            // Los rangos del nivel, con su especialidad: así se pierden con él.
            while (subida.puedeSubirRangoHabilidad(claveHabilidad(segunda)))
                subida.ajustarRangoHabilidad(claveHabilidad(segunda), 1);
            const otra = subida.getHabilidadesSesion().find((h) => h.Id === 3)!;
            while (subida.puedeSubirRangoHabilidad(claveHabilidad(otra)))
                subida.ajustarRangoHabilidad(claveHabilidad(otra), 1);
            expect(subida.cerrarDistribucionHabilidades()).not.toBeNull();
            expect(subida.getEleccionesDelNivelEnCurso()).toContain(jasmine.objectContaining({ tipo: 'rangos', idElemento: 22, idExtra: 5 }));
            const ficha = fichaDeLaSubida({ entrada: g.entrada, antes, despues: cuerpo(), idClase: 11, nivel: { idClase: 11, nivelClase: 1 } as any, puntosGolpe: 10 });
            const filas = (ficha.colecciones?.habilidades?.base ?? []).filter((h) => h.idHabilidad === 22);
            expect(filas.map((h) => [h.idExtra, h.clasea, h.rangos])).toEqual([[5, true, segunda.Rangos]]);
        });
    });

    it('un mago 3 con Int 11 que sube a 4 con Int 12: el nivel 2 de conjuros se abre y los puntos de este nivel suben (MJ p. 10)', () => {
        const svc = crear(HUMANO, { Inteligencia: 11 });
        [1, 2, 3].forEach(() => aplicarNivel(svc, MAGO, 'Inteligencia'));
        const subida = subir(guardar(svc), HUMANO);
        expect(subida.PersonajeCreacion.Inteligencia).toBe(11);
        expect(subida.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue();
        subida.registrarAumentosPendientesPorProgresion('Mago nivel 4');
        const segundo = () => subida.getConjurosSesionActual().entradas
            .some((e) => Object.values(e.nivelesPorConjuro ?? {}).some((n) => Number(n) === 2));
        expect(segundo()).toBeFalse();
        const [pendiente] = subida.getAumentosCaracteristicaPendientes();
        expect(subida.aplicarAumentosCaracteristica([{ idPendiente: pendiente.id, caracteristica: 'Inteligencia' }])).toBeTrue();
        expect(subida.PersonajeCreacion.Inteligencia).toBe(12);
        expect(segundo()).toBeTrue();
        subida.iniciarDistribucionHabilidadesPorClase(MAGO);
        expect(subida.EstadoFlujo.habilidades.puntosTotales).toBe(3);
    });

    it('un hechicero que cambia un conjuro en su nivel 4: uno solo, del mismo nivel y dos por debajo del más alto (MJ p. 43-44)', () => {
        const svc = crear(HUMANO, { Carisma: 16 });
        [1, 2, 3].forEach(() => aplicarNivel(svc, HECHICERO, 'Carisma'));
        const conocidos = CONJUROS.filter((c) => [201, 202, 211].includes(c.Id))
            .map((c) => ({ ...c, Clase_origen: 'Hechicero', Origen_clase: 'Hechicero' } as Conjuro));
        svc.PersonajeCreacion.Conjuros = conocidos;
        const guardado = guardar(svc);
        expect(guardado.entrada.colecciones?.conjurosConocidos?.map((c) => [c.idConjuro, c.idClase])).toEqual([[201, 8], [202, 8], [211, 8]]);
        const subida = subir(guardado, HUMANO);
        expect(subida.getIntercambioConjurosDelNivel()).toBeNull();
        expect(subida.aplicarSiguienteNivelClase(HECHICERO).aplicado).toBeTrue();
        const intercambio = subida.getIntercambioConjurosDelNivel()!;
        expect(intercambio.nivelMaximo).toBe(2);
        // Solo los de nivel 0 (2 − 2): no proyectil mágico.
        expect(intercambio.olvidables.map((o) => o.conjuro.Id).sort()).toEqual([201, 202]);
        expect(intercambio.candidatos(0).map((c) => c.Id)).toEqual([203]);
        expect(subida.aplicarIntercambioConjuro(201, 221)).toBeFalse();
        expect(subida.aplicarIntercambioConjuro(201, 203)).toBeTrue();
        expect(subida.aplicarIntercambioConjuro(202, 203)).toBeFalse();
        expect(subida.getEleccionesDelNivelEnCurso()).toEqual(jasmine.arrayContaining([
            jasmine.objectContaining({ tipo: 'conjuro_olvidado', idElemento: 201, idExtra: 8, valor: 203 }),
            jasmine.objectContaining({ tipo: 'conjuro', idElemento: 203, idExtra: 8 }),
        ]));
        expect(subida.PersonajeCreacion.Conjuros.map((c) => c.Id).sort()).toEqual([202, 203, 211]);
    });

    it('un paladín 3 / guerrero 1 no vuelve a paladín; con el orden por conocer (una ficha de antes), sí', () => {
        const svc = crear(HUMANO, { Fuerza: 14, Carisma: 14 });
        [PALADIN, PALADIN, PALADIN, GUERRERO].forEach((c) => aplicarNivel(svc, c));
        const guardado = guardar(svc);
        expect(subir(guardado, HUMANO).evaluarClaseParaSeleccion(PALADIN).estado).not.toBe('eligible');
        expect(subir(guardado, HUMANO).evaluarClaseParaSeleccion(GUERRERO).estado).toBe('eligible');
        const deAntes = { ...guardado, entrada: { ...guardado.entrada, niveles: guardado.entrada.niveles!.map((n) => ({ ...n, ordenConocido: false } as any)) } };
        expect(subir(deAntes, HUMANO).evaluarClaseParaSeleccion(PALADIN).estado).toBe('eligible');
    });

    it('el paladín que se hace hospitalario sigue pudiendo subir de paladín (Clases_multiclase_compatibles); tras otra clase, no', () => {
        const hospitalario = clase({ ...GUERRERO, Id: 189, Nombre: 'Hospitalario' });
        const paladin = clase({ ...PALADIN, Clases_multiclase_compatibles: [{ Id: 189, Nombre: 'Hospitalario' }] });
        const conCompatibles = (svc: NuevoPersonajeService) => {
            catalogos(svc).setCatalogoClases([...CLASES.filter((c) => toInt(c.Id) !== toInt(PALADIN.Id)), paladin, hospitalario]);
            return svc;
        };
        const svc = conCompatibles(new NuevoPersonajeService());
        svc.seleccionarRaza(HUMANO);
        svc.aplicarCaracteristicasGeneradas({ Fuerza: 14, Destreza: 10, Constitucion: 10, Inteligencia: 10, Sabiduria: 10, Carisma: 14 });
        [paladin, paladin, hospitalario].forEach((c) => aplicarNivel(svc, c));
        expect(svc.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        // La subida, con el orden real de la ficha guardada, igual.
        const guardado = guardar(svc);
        const motor = conCompatibles(new NuevoPersonajeService());
        motor.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO });
        expect(motor.evaluarClaseParaSeleccion(paladin).estado).toBe('eligible');
        aplicarNivel(svc, GUERRERO);
        expect(svc.evaluarClaseParaSeleccion(paladin).estado).not.toBe('eligible');
    });

    it('el paladín 3 que perdió su nivel de guerrero tampoco vuelve a paladín (fase 7: MJ pág. 55)', () => {
        const svc = crear(HUMANO, { Fuerza: 14, Carisma: 14 });
        [PALADIN, PALADIN, PALADIN].forEach((c) => aplicarNivel(svc, c));
        const guardado = guardar(svc);
        expect(subir(guardado, HUMANO).evaluarClaseParaSeleccion(PALADIN).estado).toBe('eligible');
        const perdio = (idClase: number, ordenConocido = true) => {
            const motor = catalogos(new NuevoPersonajeService());
            motor.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO,
                nivelesPerdidos: [{ idClase, ordenConocido, clasesAnteriores: [toInt(PALADIN.Id)] }] });
            return motor.evaluarClaseParaSeleccion(PALADIN).estado;
        };
        expect(perdio(toInt(GUERRERO.Id))).not.toBe('eligible');
        // Un nivel de paladín perdido, o uno de otra clase con el orden por conocer, no lo cierra.
        expect(perdio(toInt(PALADIN.Id))).toBe('eligible');
        expect(perdio(toInt(GUERRERO.Id), false)).toBe('eligible');
    });

    it('la corrección (fase 6): la base corregida recalcula la puntuación, y la dote que deja de cumplirse se ve y se quita', () => {
        const svc = crear(ENANO, { Fuerza: 15, Constitucion: 13 });
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        const corregir = subir(guardado, ENANO);
        const poderoso = { ...dote(60, 'Ataque poderoso'), Prerrequisitos: { caracteristica: [
            { Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 13, Opcional: 0, Frase: 'Fuerza 13' }] } };
        corregir.setCatalogoDotes([...DOTES, poderoso]);
        corregir.PersonajeCreacion.DotesContextuales.push({
            Dote: poderoso, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
        } as any);
        expect(corregir.getBaseCaracteristicas().Fuerza).toBe(15);
        expect(corregir.dotesSinSusPrerrequisitos()).toEqual([]);
        corregir.corregirBaseCaracteristica('Fuerza', 11);
        expect(corregir.PersonajeCreacion.Fuerza).toBe(11);
        expect(corregir.dotesSinSusPrerrequisitos().map((d) => [d.idDote, d.origen])).toEqual([[60, 'Dote de nivel 1']]);
        expect(corregir.quitarDoteDeLaFicha(60, 0, 'Dote de nivel 1')).toBeTrue();
        expect(corregir.dotesSinSusPrerrequisitos()).toEqual([]);
        // La base es la tirada, sin el +2 racial a la Constitución del enano (que el motor no vuelve a calcular).
        expect(corregir.getBaseCaracteristicas().Constitucion).toBe(13);
        expect(corregir.PersonajeCreacion.Constitucion).toBe(15);
        corregir.corregirBaseCaracteristica('Constitucion', 14);
        expect(corregir.PersonajeCreacion.Constitucion).toBe(16);
        expect(corregir.getBaseCaracteristicas().Carisma).toBe(10);
        expect(corregir.PersonajeCreacion.Carisma).toBe(8);
    });

    it('la corrección evalúa cada dote con lo que tenía en el nivel en que la eligió (su registro), no con lo de ahora', () => {
        const svc = crear(HUMANO, { Fuerza: 12 });
        [1, 2, 3, 4].forEach(() => aplicarNivel(svc, GUERRERO, 'Fuerza'));
        const guardado = guardar(svc);
        expect(guardado.personaje.Fuerza).toBe(13);
        const poderoso = { ...dote(60, 'Ataque poderoso'), Prerrequisitos: { caracteristica: [
            { Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 13, Opcional: 0, Frase: 'Fuerza 13' }] } };
        const conLaDoteEn = (indice: number) => {
            const entrada = JSON.parse(JSON.stringify(guardado.entrada)) as PersonajeCreateRequestDto;
            entrada.niveles![indice].elecciones = [...(entrada.niveles![indice].elecciones ?? []), { tipo: 'dote', idElemento: 60, idExtra: 0 }];
            const corregir = subir({ entrada, personaje: guardado.personaje }, HUMANO);
            corregir.setCatalogoDotes([...DOTES, poderoso]);
            corregir.PersonajeCreacion.DotesContextuales.push({
                Dote: poderoso, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel' },
            } as any);
            return corregir;
        };
        // Elegida en el nivel 1, con Fuerza 12 (el +1 llegó en el 4): no la cumplía.
        expect(conLaDoteEn(0).dotesSinSusPrerrequisitos().map((d) => [d.idDote, d.nivel])).toEqual([[60, 1]]);
        // Elegida en el nivel 4, ya con Fuerza 13: sí.
        expect(conLaDoteEn(3).dotesSinSusPrerrequisitos()).toEqual([]);
        // Sin el orden conocido (una ficha de antes), con lo de ahora.
        const deAntes = conLaDoteEn(0);
        (deAntes as any).ordenConocidoNiveles = [false, false, false, false];
        expect(deAntes.dotesSinSusPrerrequisitos()).toEqual([]);
    });

    it('la corrección elige otra dote en el hueco de la quitada: el tipo que admite su hueco y su mismo origen y nivel', () => {
        const svc = crear(HUMANO, {});
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        const corregir = subir(guardado, HUMANO);
        const deGuerrero = { ...dote(70, 'Esquiva'), Tipos: [{ Id: 2, Nombre: 'Guerrero', Usado: 1 }] };
        corregir.setCatalogoDotes([...DOTES, deGuerrero]);
        corregir.setCatalogoClases([clase({ ...GUERRERO, Desglose_niveles: [nivel(1, { Especiales: [
            { Especial: { Id: 900, Nombre: 'Dote adicional', Otorga_dote: true }, Extra: 'Guerrero', Id_extra: 0, Opcional: 0, Id_interno: 1 }] })] }),
            ...CLASES.filter((c) => c.Id !== GUERRERO.Id)]);
        const hueco = corregir.registrarDoteEnLugarDe({ idDote: 50, idExtra: 0, origen: 'Dote adicional: Guerrero nivel 1' }, 0);
        expect(hueco.tipoPermitido).toBe('Guerrero');
        const candidatos = corregir.obtenerCandidatosDotePendiente(hueco.id);
        expect(candidatos.find((c) => c.dote.Id === 70)?.restringidaPorTipo).toBeFalse();
        expect(candidatos.find((c) => c.dote.Id === 51)?.restringidaPorTipo).toBeTrue();
        expect(corregir.aplicarDotePendiente(hueco.id, { idDote: 70, idExtra: 0, extra: '' })).toBeTrue();
        expect(corregir.PersonajeCreacion.DotesContextuales.some((d) => d?.Dote?.Id === 70 && (d.Contexto as any).Origen === 'Dote adicional: Guerrero nivel 1')).toBeTrue();
        expect(corregir.getOrdenNiveles()[0].elecciones).toContain(jasmine.objectContaining({ tipo: 'dote', idElemento: 70, origen: 'Dote adicional: Guerrero nivel 1' }));
        // Un origen que ningún hueco da (una ficha de antes): cualquier dote.
        expect(corregir.registrarDoteEnLugarDe({ idDote: 51, idExtra: 0, origen: 'API' }, null).tipoPermitido).toBeNull();
    });

    it('una aptitud que el ronin recupera de su ex clase cuenta para los prerrequisitos de lo que elige al subir (H2 de la 8f)', () => {
        // La ficha de la API ya la da sin `Perdida_por` (`Recupera_ex_clase`, El combatiente completo, págs. 86-87).
        const CASTIGO_KIAI = 1954;
        const pideElKiai = { ...dote(80, 'Dote del kiai'), Prerrequisitos: { clase_especial: [{ Id_especial: CASTIGO_KIAI, Opcional: 0 }] } };
        const svc = crear(HUMANO, {});
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        const candidatoConLaAptitud = (tiene: boolean) => {
            const personaje = JSON.parse(JSON.stringify(guardado.personaje));
            if (tiene)
                personaje.Claseas.push({ Id: CASTIGO_KIAI, Id_extra: 0, Nombre: 'Castigo kiai', Extra: '' });
            const motor = subir({ ...guardado, personaje }, HUMANO, CLASES, [...DOTES, pideElKiai]);
            const hueco = motor.registrarDoteEnLugarDe({ idDote: 50, idExtra: 0, origen: 'API' }, null);
            return motor.obtenerCandidatosDotePendiente(hueco.id).find((c) => c.dote.Id === 80)?.evaluacion.estado;
        };
        expect(candidatoConLaAptitud(true)).toBe('eligible');
        expect(candidatoConLaAptitud(false)).not.toBe('eligible');
    });

    it('la corrección reparte otra vez los rangos de todos los niveles con la Inteligencia corregida (x4 en el primero)', () => {
        const svc = crear(HUMANO, { Inteligencia: 10 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const corregir = subir(guardar(svc), HUMANO);
        corregir.corregirBaseCaracteristica('Inteligencia', 12);
        const pasos = corregir.pasosDelRepartoDeRangos();
        expect(pasos.map((p) => [p.tipo, p.indice, p.nivelPersonaje])).toEqual([['clase', 0, 1], ['clase', 1, 2]]);
        corregir.empezarRepartoDeRangos();
        expect(corregir.PersonajeCreacion.Habilidades.every((h) => toNumber(h.Rangos) === 0)).toBeTrue();
        expect(corregir.abrirPasoDelRepartoDeRangos(pasos[0])).toBeTrue();
        expect(corregir.EstadoFlujo.habilidades.puntosTotales).toBe(12);
        const clave = (id: number) => claveHabilidad(corregir.getHabilidadesSesion().find((h) => h.Id === id)!);
        expect(corregir.obtenerLimiteRangoHabilidad(clave(2))).toBe(4);
        expect(corregir.ajustarRangoHabilidad(clave(2), 4)).toBeTrue();
        for (let i = 0; i < 20 && corregir.puedeSubirRangoHabilidad(clave(3)); i++)
            corregir.ajustarRangoHabilidad(clave(3), 1);
        expect(corregir.cerrarDistribucionHabilidades()).not.toBeNull();
        expect(corregir.abrirPasoDelRepartoDeRangos(pasos[1])).toBeTrue();
        expect(corregir.EstadoFlujo.habilidades.puntosTotales).toBe(3);
        expect(corregir.ajustarRangoHabilidad(clave(2), 1)).toBeTrue();
        expect(corregir.getOrdenNiveles()[0].elecciones).toContain(jasmine.objectContaining({ tipo: 'rangos', idElemento: 2, valor: 4 }));
    });

    it('la corrección de la edad aplica el envejecimiento de la tabla 6-5 a las características', () => {
        const svc = crear(ENANO, { Fuerza: 14, Sabiduria: 12 });
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        guardado.personaje.Edad = 50;
        const corregir = subir(guardado, ENANO);
        const [fuerza, sabiduria] = [corregir.PersonajeCreacion.Fuerza, corregir.PersonajeCreacion.Sabiduria];
        corregir.corregirEdad(130);
        expect(corregir.PersonajeCreacion.Fuerza).toBe(fuerza - 1);
        expect(corregir.PersonajeCreacion.Sabiduria).toBe(sabiduria + 1);
        corregir.corregirEdad(50);
        expect(corregir.PersonajeCreacion.Fuerza).toBe(fuerza);
    });

    it('desde que aplica el nivel nuevo, los totales de la subida son los del motor (con el nivel), con el equipo de la ficha', () => {
        const creacion = crear(HUMANO, { Fuerza: 14 });
        aplicarNivel(creacion, GUERRERO);
        const guardado = guardar(creacion);
        // Los de la API al leer la ficha: los del 1.er nivel, con una capa de resistencia +1 en la Fortaleza.
        const deLaApi = JSON.parse(JSON.stringify(totalesPersonaje(guardado.personaje)));
        const capa = { tipo: 'equipo', origen: 'Capa de resistencia +1', valor: 1, bonificador: 'Resistencia' };
        deLaApi.salvaciones.fortaleza = { total: deLaApi.salvaciones.fortaleza.total + 1, desglose: [...deLaApi.salvaciones.fortaleza.desglose, capa] };
        guardado.personaje.Totales = deLaApi;
        const motor = subir(guardado, HUMANO);
        // Antes del nivel nuevo, los de la API.
        expect(motor.PersonajeCreacion.Totales).toEqual(deLaApi);
        aplicarNivel(motor, GUERRERO);
        const totales = motor.PersonajeCreacion.Totales!;
        // El 2.º de guerrero sube el ataque base: la presa, uno más.
        expect(totales.presa!.total).toBe(deLaApi.presa.total + 1);
        expect(motor.PersonajeCreacion.Presa).toBe(totales.presa!.total);
        expect(totales.salvaciones.fortaleza.total).toBe(deLaApi.salvaciones.fortaleza.total);
        expect(totales.salvaciones.fortaleza.desglose).toContain(jasmine.objectContaining(capa));
        expect(totales.iniciativa).toEqual(deLaApi.iniciativa);
    });
});

describe('Adquirir una plantilla con el motor de la creación (sesiones, fase 7)', () => {
    const HUMANO = crearRaza('Humano');
    // Un licántropo infectado (adquirida): 2 DG de animal (d8), +2 a la Sabiduría, sin dotes propias ni prerrequisitos.
    const LOBO_INFECTADO = plantillaApiDeEjemplo({
        Id: 9, Nombre: 'Licántropo (lobo) [Infectado]', Nacimiento: false, Ajuste_nivel: 2, Dotes: [], Habilidades: [], Sortilegas: [],
        Raciales: [], Ataques_especiales: [], Subtipos: [], Modificacion_tamano: null,
        Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 2, Carisma: 0 },
        Prerrequisitos: { ...plantillaApiDeEjemplo().Prerrequisitos, caracteristica: [], criaturas_compatibles: [], tamano_minimo: [], subtipo_prohibido: [] },
    }) as Plantilla;
    // Un vampiro: actualiza los DG a d12 (Manual de monstruos, pág. 257).
    const VAMPIRO = { ...LOBO_INFECTADO, Id: 8, Nombre: 'Vampiro', Ajuste_nivel: 8, Actualiza_dg: true, Tipo_dado: { Id_tipo_dado: 5, Nombre: 'd12' },
        Licantronia_dg: null, Modificadores_caracteristicas: { Fuerza: 6, Destreza: 4, Constitucion: 0, Inteligencia: 2, Sabiduria: 2, Carisma: 4 } } as Plantilla;

    it('el guerrero 2 que se vuelve licántropo: +2 a la Sabiduría y sus DG nuevos dan el incremento y la dote de 4 DG y 3 DG', () => {
        const svc = crear(HUMANO, { Fuerza: 15, Sabiduria: 12 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO, 'Fuerza'));
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const sabiduria = motor.PersonajeCreacion.Sabiduria;
        expect(motor.getContextoEvaluacionPlantillas(HUMANO, true).seleccionadas).toEqual([]);
        expect(motor.agregarPlantillaSeleccion(LOBO_INFECTADO)).toBeTrue();
        expect(motor.PersonajeCreacion.Sabiduria).toBe(sabiduria + 2);
        expect(motor.registrarAumentosPendientesPorProgresion('Plantilla').length).toBe(1);
        motor.confirmarSeleccionActualPlantillas();
        expect(motor.iniciarDistribucionHabilidadesPorPlantillasDG([LOBO_INFECTADO])).toBeTrue();
        expect(motor.registrarDotesPendientesPorProgresion('Plantilla').length).toBe(1);
        expect(motor.carasDadoGolpeDeClase(GUERRERO)).toBe(10);
    });

    it('el vampiro pasa a d12 los DG de clase de antes y de después', () => {
        const svc = crear(HUMANO, { Fuerza: 15 });
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        const motor = subir(guardar(svc), HUMANO);
        expect(motor.carasDadoGolpeDeClase(GUERRERO)).toBe(10);
        const fuerza = motor.PersonajeCreacion.Fuerza;
        expect(motor.agregarPlantillaSeleccion(VAMPIRO)).toBeTrue();
        expect(motor.carasDadoGolpeDeClase(GUERRERO)).toBe(12);
        expect(motor.PersonajeCreacion.Fuerza).toBe(fuerza + 6);
        // Sin DG nuevos: ni incremento ni dote.
        expect(motor.registrarAumentosPendientesPorProgresion('Plantilla').length).toBe(0);
        expect(motor.registrarDotesPendientesPorProgresion('Plantilla').length).toBe(0);
    });
});

describe('Las dotes, los subtipos y los requisitos de las plantillas (2026-11-13, dictamen del máster de Rol)', () => {
    const HUMANO = crearRaza('Humano');
    const doteDePlantilla = (id: number, nombre: string, contexto: Record<string, unknown> = {}) =>
        ({ Dote: { ...dote(id, nombre) }, Contexto: { Entidad: 'plantilla', Id_plantilla: 0, Id_extra: 0, Extra: '', Dg: 0, ...contexto } });
    // Esquiva pide Des 13 (MJ, pág. 93); las demás del vampiro, nada.
    const ESQUIVA = { ...dote(60, 'Esquiva'), Prerrequisitos: { caracteristica: [{ Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 13, Opcional: 0 }] } };
    const ALERTA = dote(61, 'Alerta');
    const RASTREAR = dote(62, 'Rastrear');
    const SOLTURA = dote(63, 'Soltura con un arma');
    const VOLUNTAD = dote(64, 'Voluntad de hierro');
    const CON_DOTES = [...DOTES, ESQUIVA, ALERTA, RASTREAR, SOLTURA, VOLUNTAD];
    const conDotes = (svc: NuevoPersonajeService) => { svc.setCatalogoDotes(CON_DOTES); return svc; };

    const BASE = plantillaApiDeEjemplo({
        Dotes: [], Habilidades: [], Sortilegas: [], Raciales: [], Ataques_especiales: [], Subtipos: [], Modificacion_tamano: null,
        Licantronia_dg: null, Nacimiento: false, Ajuste_nivel: 0,
        Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Prerrequisitos: { ...plantillaApiDeEjemplo().Prerrequisitos, caracteristica: [], criaturas_compatibles: [], tamano_minimo: [], subtipo_prohibido: [] },
    }) as Plantilla;
    // El vampiro: Des +4 y sus dotes, «siempre y cuando cumpla los prerrequisitos y no las posea de antemano» (MM1, pág. 258).
    const VAMPIRO = { ...BASE, Id: 8, Nombre: 'Vampiro',
        Modificadores_caracteristicas: { ...BASE.Modificadores_caracteristicas, Destreza: 4 },
        Dotes: [doteDePlantilla(60, 'Esquiva', { Solo_si_cumple: true, Adicional: true }), doteDePlantilla(61, 'Alerta', { Solo_si_cumple: true, Adicional: true }),
            doteDePlantilla(50, 'Dote 50', { Solo_si_cumple: true, Adicional: true })] } as unknown as Plantilla;
    // El licántropo lobo infectado: 2 DG de animal; Soltura con un arma (mordisco) llena su hueco; Rastrear (B) y la
    // Voluntad de hierro, adicionales (MM1, págs. 178 y 275).
    const LOBO = { ...BASE, Id: 9, Nombre: 'Licántropo (lobo) [Infectado]', Ajuste_nivel: 2,
        Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 0, Tipo_criatura: { Id: 2, Nombre: 'Animal', Puntos_habilidad: 2 } },
        Dotes: [doteDePlantilla(63, 'Soltura con un arma', { Adicional: false }), doteDePlantilla(62, 'Rastrear', { Adicional: true }),
            doteDePlantilla(64, 'Voluntad de hierro', { Adicional: true })] } as unknown as Plantilla;
    const dotes = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.DotesContextuales ?? []).map((d) => d.Dote.Nombre);

    it('el vampiro da Esquiva solo si con su +4 llega a Des 13, y no repite una dote que ya tiene', () => {
        const torpe = conDotes(crear(HUMANO, { Fuerza: 15, Destreza: 8 }));
        aplicarNivel(torpe, GUERRERO, 'Fuerza');
        expect(dotes(torpe)).toContain('Dote 50');
        expect(torpe.agregarPlantillaSeleccion(VAMPIRO)).toBeTrue();
        expect(torpe.PersonajeCreacion.Destreza).toBe(12);
        expect(dotes(torpe)).not.toContain('Esquiva');
        expect(dotes(torpe)).toContain('Alerta');
        expect(dotes(torpe).filter((n) => n === 'Dote 50').length).toBe(1);

        const agil = conDotes(crear(HUMANO, { Fuerza: 15, Destreza: 9 }));
        aplicarNivel(agil, GUERRERO, 'Fuerza');
        expect(agil.agregarPlantillaSeleccion(VAMPIRO)).toBeTrue();
        expect(agil.PersonajeCreacion.Destreza).toBe(13);
        expect(dotes(agil)).toContain('Esquiva');
    });

    it('al adquirir el vampiro se evalúan con el personaje de ahora; las de un vampiro ya guardado no se vuelven a evaluar', () => {
        const svc = conDotes(crear(HUMANO, { Fuerza: 15, Destreza: 9 }));
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        const motor = conDotes(subir(guardar(svc), HUMANO));
        expect(motor.agregarPlantillaSeleccion(VAMPIRO)).toBeTrue();
        expect(dotes(motor)).toContain('Esquiva');

        // Un vampiro guardado con Des 12 (sin Esquiva) que llega después a 13: la subida no se la da (decisión del máster).
        const torpe = conDotes(crear(HUMANO, { Fuerza: 15, Destreza: 8 }));
        expect(torpe.agregarPlantillaSeleccion(VAMPIRO)).toBeTrue();
        aplicarNivel(torpe, GUERRERO, 'Fuerza');
        const guardado = guardar(torpe);
        expect(guardado.personaje.DotesContextuales.map((d) => d.Dote.Nombre)).not.toContain('Esquiva');
        guardado.personaje.Destreza = 13;
        const subida = conDotes(new NuevoPersonajeService());
        catalogos(subida).setCatalogoDotes(CON_DOTES);
        subida.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO, plantillas: [VAMPIRO] });
        expect(dotes(subida)).not.toContain('Esquiva');
    });

    it('el humano guerrero 4 que se vuelve licántropo lobo no elige dote: Soltura con un arma llena el hueco del 6.º DG (MM1, pág. 178)', () => {
        const svc = conDotes(crear(HUMANO, { Fuerza: 15 }));
        [1, 2, 3, 4].forEach(() => aplicarNivel(svc, GUERRERO, 'Fuerza'));
        const motor = conDotes(subir(guardar(svc), HUMANO));
        expect(motor.agregarPlantillaSeleccion(LOBO)).toBeTrue();
        expect(motor.registrarDotesPendientesPorProgresion('Plantilla').length).toBe(0);
        expect(dotes(motor)).toEqual(jasmine.arrayContaining(['Soltura con un arma', 'Rastrear', 'Voluntad de hierro']));

        // Si todas las del animal fueran adicionales, el hueco del 6.º DG se elige.
        const todasAdicionales = { ...LOBO, Id: 10, Dotes: LOBO.Dotes.map((d) => ({ ...d, Contexto: { ...d.Contexto, Adicional: true } })) } as Plantilla;
        const otro = conDotes(subir(guardar(svc), HUMANO));
        expect(otro.agregarPlantillaSeleccion(todasAdicionales)).toBeTrue();
        expect(otro.registrarDotesPendientesPorProgresion('Plantilla').length).toBe(1);
    });

    it('en la creación, el licántropo lobo guerrero 1 (3 DG) elige una dote y la del animal llena la otra', () => {
        const svc = conDotes(crear(HUMANO, { Fuerza: 15 }));
        expect(svc.agregarPlantillaSeleccion(LOBO)).toBeTrue();
        const r = svc.aplicarSiguienteNivelClase(GUERRERO);
        expect(r.aplicado).toBeTrue();
        expect(svc.registrarDotesPendientesPorProgresion('Guerrero nivel 1').length).toBe(1);
    });

    it('el agrandado: lo gana la criatura a la que la plantilla cambia de verdad el tipo, por el dato del subtipo (MM1, pág. 291)', () => {
        const ANIMAL: TipoCriatura = { ...TIPO, Id: 3, Nombre: 'Animal' } as TipoCriatura;
        const BESTIA: TipoCriatura = { ...TIPO, Id: 4, Nombre: 'Bestia mágica' } as TipoCriatura;
        const pareja = (comp: number, nuevo: number, comodin: string | null = null) =>
            ({ Id_tipo_compatible: comp, Tipo_compatible: '', Id_tipo_nuevo: nuevo, Tipo_nuevo: '', Tipo_nuevo_comodin: comodin, Opcional: 1, Frase: '' });
        // Como la criatura de las sombras: el animal pasa a bestia mágica; el humanoide conserva su tipo.
        const SOMBRAS = { ...BASE, Id: 148, Nombre: 'Criatura de las sombras',
            Prerrequisitos: { ...BASE.Prerrequisitos, criaturas_compatibles: [pareja(3, 4), pareja(1, 0, 'cualquiera')] },
            Compatibilidad_tipos: [
                { Id_tipo_comp: 3, Id_tipo_nuevo: 4, Tipo_comp: 'Animal', Tipo_nuevo: 'Bestia mágica', Tipo_nuevo_comodin: null, Opcional: 1 },
                { Id_tipo_comp: 1, Id_tipo_nuevo: 0, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Cualquiera', Tipo_nuevo_comodin: 'cualquiera', Opcional: 1 },
            ] } as unknown as Plantilla;
        const SUBTIPOS = [{ Id: 41, Nombre: 'Agrandado', Al_cambiar_tipo: true }, { Id: 50, Nombre: 'Extraplanario', Al_cambiar_tipo: false }] as any;
        const subtipos = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.Subtipos ?? []).map((s) => s.Nombre);

        const humano = crear(HUMANO, {});
        humano.setCatalogoSubtipos(SUBTIPOS);
        expect(humano.agregarPlantillaSeleccion(SOMBRAS)).toBeTrue();
        expect(subtipos(humano)).not.toContain('Agrandado');

        const lobo = { ...crearRaza('Lobo'), Tipo_criatura: ANIMAL } as Raza;
        const animal = catalogos(new NuevoPersonajeService());
        animal.setCatalogoTiposCriatura([TIPO, ANIMAL, BESTIA]);
        animal.setCatalogoSubtipos(SUBTIPOS);
        animal.seleccionarRaza(lobo);
        expect(animal.agregarPlantillaSeleccion(SOMBRAS)).toBeTrue();
        expect(animal.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Bestia mágica');
        expect(subtipos(animal)).toEqual(['Agrandado']);
    });

    it('C24: quien gana el tipo dragón pierde la sangre dracónica y cuenta como si la tuviera (Races of the Dragon, pág. 4)', () => {
        const DRAGON: TipoCriatura = { ...TIPO, Id: 7, Nombre: 'Dragón' } as TipoCriatura;
        const pareja = (comp: number, nuevo: number) =>
            ({ Id_tipo_compatible: comp, Tipo_compatible: '', Id_tipo_nuevo: nuevo, Tipo_nuevo: '', Tipo_nuevo_comodin: null, Opcional: 1, Frase: '' });
        // Como el semidragón: el humanoide pasa a dragón.
        const SEMIDRAGON = { ...BASE, Id: 150, Nombre: 'Semidragón',
            Prerrequisitos: { ...BASE.Prerrequisitos, criaturas_compatibles: [pareja(1, 7)] },
            Compatibilidad_tipos: [
                { Id_tipo_comp: 1, Id_tipo_nuevo: 7, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Dragón', Tipo_nuevo_comodin: null, Opcional: 1 },
            ] } as unknown as Plantilla;
        const SUBTIPOS = [
            { Id: 3, Nombre: 'Sangre dracónica', Incluido_en_tipo: { Id: 7, Nombre: 'Dragón' } },
            { Id: 16, Nombre: 'Reptiliano', Incluido_en_tipo: null },
        ] as any;
        const nombres = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.Subtipos ?? []).map((s) => s.Nombre);
        const cuentaConSangre = (svc: NuevoPersonajeService) => svc.identidadPrerrequisitosActual().subtipos.some((s) => s.id === 3);

        // El kóbold (humanoide, reptiliano y sangre dracónica) semidragón: dragón, sin el subtipo, y la sigue cumpliendo.
        const KOBOLD = { ...crearRaza('Kóbold'), Subtipos: [{ Id: 16, Nombre: 'Reptiliano' }, { Id: 3, Nombre: 'Sangre dracónica' }] } as Raza;
        const kobold = catalogos(new NuevoPersonajeService());
        kobold.setCatalogoTiposCriatura([TIPO, DRAGON]);
        kobold.setCatalogoSubtipos(SUBTIPOS);
        kobold.seleccionarRaza(KOBOLD);
        expect(nombres(kobold)).toEqual(['Reptiliano', 'Sangre dracónica']);
        expect(kobold.agregarPlantillaSeleccion(SEMIDRAGON)).toBeTrue();
        expect(kobold.PersonajeCreacion.Tipo_criatura.Nombre).toBe('Dragón');
        expect(nombres(kobold)).toEqual(['Reptiliano']);
        expect(cuentaConSangre(kobold)).toBeTrue();

        // El humano semidragón no la tenía: con el tipo dragón, la cumple (Hechicero sangre de dragón, el discípulo del ojo).
        const humano = catalogos(new NuevoPersonajeService());
        humano.setCatalogoTiposCriatura([TIPO, DRAGON]);
        humano.setCatalogoSubtipos(SUBTIPOS);
        humano.seleccionarRaza(HUMANO);
        expect(cuentaConSangre(humano)).toBeFalse();
        expect(humano.agregarPlantillaSeleccion(SEMIDRAGON)).toBeTrue();
        expect(nombres(humano)).toEqual([]);
        expect(cuentaConSangre(humano)).toBeTrue();
    });

    describe('C23: el estado incorporal, del dato del subtipo (MM, págs. 306 y 312)', () => {
        const SUBTIPOS = [{ Id: 1, Nombre: 'Incorporal', Pierde_fuerza: true, Pierde_armadura_natural: true, Desvio_carisma_minimo: 1 }] as any;
        const pareja = (comp: number, nuevo: number, comodin: string | null = null) =>
            ({ Id_tipo_compatible: comp, Tipo_compatible: '', Id_tipo_nuevo: nuevo, Tipo_nuevo: '', Tipo_nuevo_comodin: comodin, Opcional: 1, Frase: '' });
        const incorporal = (id: number, nombre: string, ca: string, ...caModificadores: unknown[]) => ({ ...BASE, Id: id, Nombre: nombre, Ca: ca,
            Ca_modificadores: caModificadores,
            Subtipos: [{ Id: 1, Nombre: 'Incorporal' }],
            Prerrequisitos: { ...BASE.Prerrequisitos, criaturas_compatibles: [pareja(1, 0, 'cualquiera')] },
            Compatibilidad_tipos: [
                { Id_tipo_comp: 1, Id_tipo_nuevo: 0, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Cualquiera', Tipo_nuevo_comodin: 'cualquiera', Opcional: 1 },
            ] }) as unknown as Plantilla;
        // Los textos de `rol_dev`.
        const FANTASMA = incorporal(207, 'Fantasma (La senda de los fantasmas)', 'Incorporal, gana un bonificador de desvío igual a su '
            + 'modificador de Carisma (como mínimo +1); manifestado por completo, ese bonificador pasa a ser de armadura natural.');
        const ERUDITO = incorporal(156, 'Erudito espectral', 'Gana un bonificador de desvío a la CA igual a 5 + su modificador de Carisma.',
            { Objetivo: 'desvio', Modo: 'suma', Valor: 5, Caracteristica: { Id: 6, Nombre: 'Carisma' } });
        // Convierte su armadura natural en desvío y suma a la CA su Carisma, sin tipo.
        const TELZHOR = incorporal(158, 'Telzhor', '', { Objetivo: 'natural', Modo: 'desvio', Valor: 0 },
            { Objetivo: 'varios', Modo: 'suma', Valor: 0, Caracteristica: { Id: 6, Nombre: 'Carisma' }, Minimo: 0 });
        const ENANO = { ...crearRaza('Enano'), Armadura_natural: 2 } as Raza;
        const crearCon = (caracteristicas: Partial<Record<Car, number>>) => {
            const svc = crear(ENANO, caracteristicas);
            svc.setCatalogoSubtipos(SUBTIPOS);
            return svc;
        };

        it('el fantasma enano del libro (La senda de los fantasmas, págs. 166-167): «Fue 11 (−)», CA 11 y de toque 11', () => {
            const svc = crearCon({ Fuerza: 11, Destreza: 10, Carisma: 8 });
            const pj = svc.PersonajeCreacion;
            expect(pj.Armadura_natural).toBe(2);
            const caSinPlantilla = toNumber(pj.Ca);
            expect(svc.agregarPlantillaSeleccion(FANTASMA)).toBeTrue();

            expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Fuerza).toBeTrue();
            expect(svc.PersonajeCreacion.Sin_armadura_natural).toBeTrue();
            // Sin armadura natural (ni la de su raza, ni lo que diga el texto de la plantilla) y con desvío +1 (Car 8, mínimo +1).
            expect(svc.PersonajeCreacion.Armadura_natural).toBe(0);
            expect(svc.PersonajeCreacion.Ca_desvio).toBe(1);
            expect(toNumber(svc.PersonajeCreacion.Ca)).toBe(caSinPlantilla - 2 + 1);
            // De toque cuenta el desvío: la misma CA, sin armadura natural que quitar.
            expect(caToqueYDesprevenidaSinDefensa(svc.PersonajeCreacion).toque).toBe(toNumber(svc.PersonajeCreacion.Ca));
            // Sin Fuerza, la presa con la Destreza.
            const presa = svc.PersonajeCreacion.Totales ? null : totalesPersonaje(svc.PersonajeCreacion).presa;
            expect(presa?.desglose.map((parte) => parte.origen)).toContain('Destreza');
            expect(presa?.desglose.map((parte) => parte.origen)).not.toContain('Fuerza');

            // Sin la plantilla, recupera la Fuerza y la armadura natural.
            svc.quitarPlantillaSeleccion(FANTASMA.Id);
            expect(svc.PersonajeCreacion.Caracteristicas_perdidas?.Fuerza).toBeFalse();
            expect(svc.PersonajeCreacion.Armadura_natural).toBe(2);
            expect(svc.PersonajeCreacion.Ca_desvio).toBe(0);
        });

        it('el erudito espectral: 5 + su modificador de Carisma, de desvío (El psiónico completo, pág. 136)', () => {
            const svc = crearCon({ Carisma: 14 });
            expect(svc.agregarPlantillaSeleccion(ERUDITO)).toBeTrue();
            expect(svc.PersonajeCreacion.Ca_desvio).toBe(7);
            expect(svc.PersonajeCreacion.Ca_varios).toBe(0);
        });

        it('la armadura natural que pasa a desvío, y lo que suma sin tipo no se acumula al recalcular', () => {
            const svc = crearCon({ Carisma: 12 });
            expect(svc.agregarPlantillaSeleccion(TELZHOR)).toBeTrue();
            const ca = toNumber(svc.PersonajeCreacion.Ca);
            expect(svc.PersonajeCreacion.Armadura_natural).toBe(0);
            expect(svc.PersonajeCreacion.Ca_desvio).toBe(2);
            expect(svc.PersonajeCreacion.Ca_varios).toBe(1);
            (svc as any).recalcularDefensasYPresa();
            expect(svc.PersonajeCreacion.Ca_varios).toBe(1);
            expect(toNumber(svc.PersonajeCreacion.Ca)).toBe(ca);
            svc.quitarPlantillaSeleccion(TELZHOR.Id);
            expect(svc.PersonajeCreacion.Armadura_natural).toBe(2);
            expect(svc.PersonajeCreacion.Ca_desvio).toBe(0);
            expect(svc.PersonajeCreacion.Ca_varios).toBe(0);
        });
    });

    it('una plantilla con rasgos a elegir pide lo elegido y solo da eso (API 1.80.0)', () => {
        const rasgo = (Id: number, Nombre: string, Opcional?: number) => ({ Racial: { Id, Nombre }, Dg: 0, ...(Opcional ? { Opcional } : {}) });
        const variedad = { ...BASE, Id: 160, Nombre: 'Semidragón de prueba',
            Raciales: [rasgo(901, 'Siempre'), rasgo(902, 'Rojo', 1), rasgo(903, 'Azul', 1)], Grupos_raciales: [] } as unknown as Plantilla;
        const svc = crear(HUMANO, { Fuerza: 15 });
        expect(svc.gruposAElegirDeLaPlantilla(variedad)[0].opciones.map((opcion) => opcion.clave)).toEqual(['id:902', 'id:903']);
        expect(svc.agregarPlantillaSeleccion(variedad)).toBeFalse();
        expect(svc.agregarPlantillaSeleccion(variedad, { 1: 'id:903' })).toBeTrue();
        const ids = svc.PersonajeCreacion.Raciales.map((racial) => racial.Id);
        expect(ids).toContain(901);
        expect(ids).toContain(903);
        expect(ids).not.toContain(902);
    });

    it('los requisitos nuevos: un psiónico que manifieste poderes de 6.º nivel (el erudito espectral, El psiónico completo, pág. 138)', () => {
        const svc = crear(HUMANO, { Fuerza: 15 });
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        const ctx = svc.getContextoEvaluacionPlantillas(HUMANO, true);
        expect(ctx.clasesConNivel).toEqual([{ id: 7, nombre: 'Guerrero', nivel: 1 }]);
        expect(ctx.nivelPoderPsionicoMaximo).toBe(0);
    });

    it('Control de forma, de clase para el licántropo infectado en su nivel de clase y en los DG del animal, sin bonificador (MM1, pág. 303)', () => {
        const CONTROL = { Id_habilidad: 90, Nombre: 'Control de forma', Id_caracteristica: 5, Caracteristica: 'Sabiduria', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] };
        const contraida = {
            Id: 900, Nombre: 'Licantropía contraída', Descripcion: '', Oficial: true, Opcional: 0, Dotes: [], Caracteristicas: [], Salvaciones: [],
            Sortilegas: [], Ataques: [], Prerrequisitos_flags: {}, Prerrequisitos: {},
            Habilidades: { Base: [], Custom: [{ Id_habilidad: 90, Habilidad: 'Control de forma', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Id_extra: -1, Extra: '', Rangos: 0, Se_considera_clasea: true }] },
        };
        const infectado = { ...LOBO, Raciales: [{ Racial: contraida, Dg: 0 }] } as unknown as Plantilla;
        const nacido = { ...LOBO, Id: 11, Nombre: 'Licántropo (lobo) [Nacido]', Nacimiento: true } as unknown as Plantilla;
        const clave = claveDeHabilidad(90, true);

        const svc = conDotes(crear(HUMANO, { Fuerza: 15, Sabiduria: 12 }));
        svc.setCatalogoHabilidadesCustom([CONTROL] as any);
        expect(svc.agregarPlantillaSeleccion(infectado)).toBeTrue();
        const control = svc.PersonajeCreacion.Habilidades.find((h) => h.Custom && h.Id === 90);
        expect(control?.Clasea).toBeTrue();
        expect(toInt(control?.Rangos_varios)).toBe(0);
        expect(svc.iniciarDistribucionHabilidadesPorPlantillasDG([infectado])).toBeTrue();
        expect(svc.esHabilidadClaseaEfectiva(clave)).toBeTrue();
        expect(svc.obtenerCosteRangoHabilidad(clave)).toBe(1);
        svc.cerrarDistribucionHabilidades();
        svc.iniciarDistribucionHabilidadesPorClase(GUERRERO);
        expect(svc.esHabilidadClaseaEfectiva(clave)).toBeTrue();

        // El nacido no la tiene de clase («no necesita esta habilidad»).
        const otro = conDotes(crear(HUMANO, { Fuerza: 15 }));
        otro.setCatalogoHabilidadesCustom([CONTROL] as any);
        expect(otro.agregarPlantillaSeleccion(nacido)).toBeTrue();
        expect(otro.PersonajeCreacion.Habilidades.find((h) => h.Custom && h.Id === 90)?.Clasea ?? false).toBeFalse();
    });
});

describe('Los rasgos y los ataques especiales de las plantillas, en la ficha (2026-11-13)', () => {
    const HUMANO = crearRaza('Humano');
    const racial = (id: number, nombre: string) => ({
        Id: id, Nombre: nombre, Descripcion: '', Oficial: true, Opcional: 0, Dotes: [], Caracteristicas: [], Salvaciones: [],
        Sortilegas: [], Ataques: [], Prerrequisitos_flags: {}, Prerrequisitos: {}, Habilidades: { Base: [], Custom: [] },
    });
    const OSCURIDAD = racial(8, 'Visión en la oscuridad 60\'');
    // El celestial (MM1, pág. 30): visión en la oscuridad y castigar al mal desde el principio; uno de ejemplo, a 8 DG.
    const CELESTIAL = plantillaApiDeEjemplo({
        Id: 1, Nombre: 'Celestial', Dotes: [], Habilidades: [], Sortilegas: [], Subtipos: [], Modificacion_tamano: null,
        Licantronia_dg: null, Nacimiento: false, Ajuste_nivel: 2,
        Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Prerrequisitos: { ...plantillaApiDeEjemplo().Prerrequisitos, caracteristica: [], criaturas_compatibles: [], tamano_minimo: [], subtipo_prohibido: [] },
        Raciales: [{ Racial: OSCURIDAD, Dg: 0 }, { Racial: racial(130, 'De 8 DG'), Dg: 8 }],
        Ataques_especiales: [{ Racial: racial(128, 'Castigar al mal (celestial)'), Dg: 0 }],
    }) as unknown as Plantilla;
    const raciales = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.Raciales ?? []).map((r) => [toInt(r.Id), r.Origen]);

    it('la creación los añade con la plantilla como origen, por sus DG, y los quita con ella', () => {
        const svc = crear(HUMANO, { Fuerza: 15 });
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        expect(svc.agregarPlantillaSeleccion(CELESTIAL)).toBeTrue();
        expect(raciales(svc)).toEqual(jasmine.arrayContaining([[8, 'Celestial'], [128, 'Celestial']]));
        expect(raciales(svc).some(([id]) => id === 130)).toBeFalse();
        // El cuerpo del alta los lleva (`personaje_raciales`, que la ficha enseña).
        expect(guardar(svc).entrada.colecciones?.raciales).toEqual(jasmine.arrayContaining([
            jasmine.objectContaining({ idRacial: 8, origen: 'Celestial' }), jasmine.objectContaining({ idRacial: 128, origen: 'Celestial' })]));
        svc.quitarPlantillaSeleccion(1);
        expect(raciales(svc)).toEqual([]);
    });

    it('no repite el que ya tiene por su raza', () => {
        const svc = crear({ ...HUMANO, Nombre: 'Enano', Raciales: [OSCURIDAD] } as unknown as Raza, { Fuerza: 15 });
        expect(svc.agregarPlantillaSeleccion(CELESTIAL)).toBeTrue();
        expect(raciales(svc).filter(([id]) => id === 8)).toEqual([[8, 'Enano']]);
    });

    it('al adquirirla con el personaje creado, y la ficha guardada sin ellos los recibe al cargarla, sin repetirlos', () => {
        const svc = crear(HUMANO, { Fuerza: 15 });
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const cuerpo = () => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
        const antes = cuerpo();
        expect(motor.agregarPlantillaSeleccion(CELESTIAL)).toBeTrue();
        expect(raciales(motor)).toEqual(jasmine.arrayContaining([[8, 'Celestial'], [128, 'Celestial']]));
        // La ficha que manda la adquisición los lleva (`POST /personajes/{id}/plantillas`).
        const ficha = fichaDeLaPlantilla({ entrada: guardado.entrada, antes, despues: cuerpo(), idPlantilla: 1, puntosGolpe: 10, idAlineamiento: null });
        expect(ficha.colecciones?.raciales).toEqual([{ idRacial: 8, origen: 'Celestial' }, { idRacial: 128, origen: 'Celestial' }]);

        // Una ficha con la plantilla guardada antes, sin sus rasgos: el motor (la subida, la corrección) se los da.
        const sinEllos = catalogos(new NuevoPersonajeService());
        sinEllos.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO, plantillas: [CELESTIAL] });
        expect(raciales(sinEllos)).toEqual([[8, 'Celestial'], [128, 'Celestial']]);

        // Y la que ya los tiene no los repite.
        const conEllos = catalogos(new NuevoPersonajeService());
        conEllos.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(motor.PersonajeCreacion)), entrada: guardado.entrada, raza: HUMANO, plantillas: [CELESTIAL] });
        expect(raciales(conEllos)).toEqual([[8, 'Celestial'], [128, 'Celestial']]);
    });

    it('las dotes de sus rasgos (`racial_dotes`), por sus DG, con el rasgo como origen, y se van con la plantilla', () => {
        const conDote = { ...racial(140, 'Rasgo con dote'), Dotes: [{ Id_dote: 21, Dote: 'Alerta', Id_extra: 0, Extra: '' }] };
        const deMasDg = { ...racial(141, 'Rasgo de 8 DG con dote'), Dotes: [{ Id_dote: 22, Dote: 'Aguante', Id_extra: 0, Extra: '' }] };
        const plantilla = { ...CELESTIAL, Id: 2, Nombre: 'Con dotes', Raciales: [{ Racial: conDote, Dg: 0 }, { Racial: deMasDg, Dg: 8 }], Ataques_especiales: [] } as unknown as Plantilla;
        const svc = crear(HUMANO, { Fuerza: 15 });
        aplicarNivel(svc, GUERRERO, 'Fuerza');
        const dotes = () => (svc.PersonajeCreacion.DotesContextuales ?? []).map((d) => [toInt(d.Dote?.Id), (d.Contexto as any)?.Origen]);
        expect(svc.agregarPlantillaSeleccion(plantilla)).toBeTrue();
        expect(dotes()).toEqual(jasmine.arrayContaining([[21, 'Rasgo con dote']]));
        expect(dotes().some(([id]) => id === 22)).toBeFalse();
        svc.quitarPlantillaSeleccion(2);
        expect(dotes().some(([id]) => id === 21)).toBeFalse();
    });
});

describe('Las dotes que se quedan sin un prerrequisito al perder un nivel (MJ pág. 87)', () => {
    const HUMANO = crearRaza('Humano');

    it('la Constitución perdida a 1.er nivel o el nivel que se pierde: solo las que antes cumplían, y el motor queda como estaba', () => {
        const svc = crear(HUMANO, { Fuerza: 13, Constitucion: 13 });
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const conCon = { ...dote(61, 'Dureza mejorada'), Prerrequisitos: { caracteristica: [
            { Id_caracteristica: 3, Caracteristica: 'Constitucion', Cantidad: 13, Opcional: 0, Frase: 'Constitución 13' }] } };
        const conFue = { ...dote(62, 'Ataque poderoso'), Prerrequisitos: { caracteristica: [
            { Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 13, Opcional: 0, Frase: 'Fuerza 13' }] } };
        motor.setCatalogoDotes([...DOTES, conCon, conFue]);
        [conCon, conFue].forEach((d) => motor.PersonajeCreacion.DotesContextuales.push({
            Dote: d, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
        } as any));
        const con = motor.PersonajeCreacion.Constitucion;
        expect(motor.dotesSinPrerrequisitosTrasPerder({ caracteristicas: [{ clave: 'Constitucion', menos: 2 }] }).map((d) => d.idDote)).toEqual([61]);
        expect(motor.PersonajeCreacion.Constitucion).toBe(con);
        expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
        // El incremento que se pierde baja la Fuerza: Ataque poderoso.
        expect(motor.dotesSinPrerrequisitosTrasPerder({ caracteristicas: [{ clave: 'Fuerza', menos: 1 }] }).map((d) => d.idDote)).toEqual([62]);
        // Una que se va con el nivel no cuenta.
        expect(motor.dotesSinPrerrequisitosTrasPerder({ caracteristicas: [{ clave: 'Fuerza', menos: 1 }], dotesQuitadas: [{ idDote: 62, idExtra: 0 }] })).toEqual([]);
        expect((motor.PersonajeCreacion.DotesContextuales ?? []).some((d) => toInt(d.Dote?.Id) === 62)).toBeTrue();
    });
});

describe('Los rangos del nivel que se pierde, también los de una habilidad sin extra (-1 en el motor, 0 en la elección)', () => {
    const HUMANO = crearRaza('Humano');

    it('el motor los quita al perder el nivel (y los cuenta al ver qué dotes se quedan sin sus prerrequisitos)', () => {
        const svc = crear(HUMANO, { Fuerza: 13, Constitucion: 13 });
        aplicarNivel(svc, GUERRERO);
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const trepar = () => motor.PersonajeCreacion.Habilidades.find((h) => toInt(h.Id) === 2)!;
        const antes = toInt(trepar().Rangos);
        expect(antes).toBeGreaterThan(0);
        expect(idExtraHabilidadParaGuardar(trepar())).toBe(-1);
        // La ficha sin el nivel quita sus rangos con el extra de la elección (sin él, 0).
        const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice: 0, clase: GUERRERO, caras: 10, dgsAntes: 1 });
        const deTrepar = sinElNivel.quitado.rangos.find((r) => r.idHabilidad === 2)!;
        expect(deTrepar).toEqual({ idHabilidad: 2, idExtra: 0, rangos: antes });
        motor.perderNivelEnElMotor({ idClase: GUERRERO.Id, rangos: sinElNivel.quitado.rangos, indiceNivel: 0 });
        expect(toInt(trepar().Rangos)).toBe(0);
    });

    it('al dejar la clase, lo que solo era de clase por ella deja de serlo en la ficha; con otro nivel suyo, no', () => {
        const svc = crear(HUMANO, {});
        [GUERRERO, PALADIN, PALADIN].forEach((c) => aplicarNivel(svc, c));
        const g = guardar(svc);
        const nada = { loQueDabanLasDotes: () => null, loQueDabanLosRasgos: () => null } as any;
        const deClase = (e: PersonajeCreateRequestDto) => (e.colecciones?.habilidades?.base ?? []).filter((h) => h.clasea).map((h) => h.idHabilidad).sort();
        const sin = (entrada: PersonajeCreateRequestDto, indice: number) =>
            perdidaDelNivel(subir({ ...g, entrada }, HUMANO), nada, { entrada, indice, dgs: indice + 1, incremento: null, dote: null }).resultado.ficha;
        expect(deClase(g.entrada)).toEqual([2, 3]);
        const conUno = sin(g.entrada, 2);
        expect(deClase(conUno)).toEqual([2, 3]);
        expect(deClase(sin(conUno, 1))).toEqual([2]);
    });

    it('mismoExtra: -1 (sin extra), 0 («Elegir») y sin él son el mismo; un extra elegido, solo el suyo', () => {
        expect([mismoExtra(-1, 0), mismoExtra(-1, undefined), mismoExtra(0, null)]).toEqual([true, true, true]);
        expect([mismoExtra(4, 4), mismoExtra(4, 0), mismoExtra(-1, 4)]).toEqual([true, false, false]);
    });
});

describe('El reciclaje del Manual del jugador II con el motor de la creación (págs. 194-196)', () => {
    const HUMANO = crearRaza('Humano');
    const GUERRERO_6 = clase({ ...GUERRERO, Id: 17, Nombre: 'Guerrero veterano', Desglose_niveles: [1, 2, 3, 4, 5, 6].map((n) => nivel(n)) });
    const ESQUIVA = dote(50, 'Esquiva');
    const MOVILIDAD = { ...dote(51, 'Movilidad'), Prerrequisitos: { dote: [
        { Id_dote_prerrequisito: 50, Dote_prerrequisito: 'Esquiva', Opcional: 0, Frase: 'Esquiva' }] } };
    const DE_ATAQUE_6 = { ...dote(60, 'Golpe de veterano'), Prerrequisitos: { ataque_base: [{ Ataque_base: 6, Opcional: 0, Frase: 'Ataque base +6' }] } };

    /** Un humano creado nivel a nivel (sus dotes, 50, 51… por orden) y su subida, con el catálogo de dotes dado. */
    function subidaDe(niveles: number, catalogo: any[], deClase: Clase = GUERRERO): NuevoPersonajeService {
        const svc = crear(HUMANO, { Fuerza: 13, Destreza: 13 });
        if (deClase !== GUERRERO)
            svc.setCatalogoClases([...CLASES, deClase]);
        Array.from({ length: niveles }).forEach(() => aplicarNivel(svc, deClase));
        const motor = subir(guardar(svc), HUMANO, deClase !== GUERRERO ? [...CLASES, deClase] : CLASES);
        motor.setCatalogoDotes(catalogo);
        return motor;
    }

    it('con un cambio de la ficha fuera del motor (el intercambio de niveles), las dotes se juzgan con la de después; el motor no cambia', () => {
        const motor = subidaDe(3, [ESQUIVA, MOVILIDAD, DE_ATAQUE_6, ...DOTES.slice(2)]);
        const antes = JSON.stringify(motor.PersonajeCreacion);
        const niveles = motor.getOrdenNiveles().map((n) => ({ ...n })) as any[];
        // Sin Esquiva (se va con los niveles que cambian) y con el ataque base de después.
        const contexto = motor.contextoDeDotesConElCambio({
            ataqueBase: '+6', clases: [], niveles, quitaDotes: [50], poneDotes: [], quitaEspeciales: [], poneEspeciales: [],
        }, null);
        expect(JSON.stringify(motor.PersonajeCreacion)).toBe(antes);
        const datos = { origen: 'Guerrero nivel 3', tipoPermitido: null, nivel: null, alNivel: null };
        const conElCambio = motor.registrarDotePendienteDeAptitud({ ...datos, contexto });
        const sinElCambio = motor.registrarDotePendienteDeAptitud(datos);
        const razones = (p: any, d: any) => (motor as any).crearCandidatoDote(d, p).evaluacion.razones as string[];
        expect(razones(sinElCambio, DE_ATAQUE_6).length).toBeGreaterThan(0);
        expect(razones(conElCambio, DE_ATAQUE_6)).toEqual([]);
        expect(razones(sinElCambio, MOVILIDAD)).toEqual([]);
        expect(razones(conElCambio, MOVILIDAD).length).toBeGreaterThan(0);
    });

    it('Esquiva no se recicla si tiene Movilidad (la pide), y Movilidad sí; el motor se queda como estaba', () => {
        const motor = subidaDe(3, [ESQUIVA, MOVILIDAD, ...DOTES.slice(2)]);
        const dotes = dotesParaReciclar(motor);
        expect(dotes.map((d) => [d.idDote, d.indiceNivel])).toEqual([[50, 0], [51, 2]]);
        expect(dotes[0].motivo).toBe('La necesita lo que tiene: Movilidad (No cumple: Esquiva).');
        expect(dotes[1].motivo).toBeNull();
        expect(motor.PersonajeCreacion.DotesContextuales.map((d) => toInt(d.Dote?.Id))).toEqual([50, 51]);
        expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
    });

    it('Esquiva no se cambia por Movilidad: sin la que se va, Movilidad no cumple sus prerrequisitos', () => {
        const motor = subidaDe(1, [ESQUIVA, MOVILIDAD, ...DOTES.slice(2)]);
        const [esquiva] = dotesParaReciclar(motor);
        expect(esquiva.motivo).toBeNull();
        const hueco = huecoDeLaDoteReciclada(motor, esquiva, false)!;
        expect(hueco.candidatos.some((c) => c.dote.Id === 50)).toBeFalse();
        expect(hueco.candidatos.find((c) => c.dote.Id === 51)?.evaluacion.estado).not.toBe('eligible');
        expect(hueco.candidatos.find((c) => c.dote.Id === 52)?.evaluacion.estado).toBe('eligible');
        expect(motor.aplicarDotePendiente(hueco.pendiente.id, { idDote: 51, idExtra: 0, extra: '' })).toBeFalse();
    });

    it('una dote de nivel 3 no se cambia por una que pide ataque base +6, aunque ahora lo tenga; la de nivel 6, sí', () => {
        const motor = subidaDe(6, [...DOTES, DE_ATAQUE_6], GUERRERO_6);
        expect(motor.PersonajeCreacion.Ataque_base).toContain('6');
        const dotes = dotesParaReciclar(motor);
        expect(dotes.map((d) => d.indiceNivel)).toEqual([0, 2, 5]);
        const estado = motor.exportarEstadoSubida();
        const deNivel3 = huecoDeLaDoteReciclada(motor, dotes[1], false)!;
        expect(deNivel3.candidatos.find((c) => c.dote.Id === 60)?.evaluacion.estado).not.toBe('eligible');
        expect(motor.restaurarEstadoSubida(estado)).toBeTrue();
        const deNivel6 = huecoDeLaDoteReciclada(motor, dotes[2], false)!;
        expect(deNivel6.candidatos.find((c) => c.dote.Id === 60)?.evaluacion.estado).toBe('eligible');
    });

    it('la dote en el motor: la nueva en el hueco de la antigua; y la ficha que se manda, con el cambio y el nivel nuevo', () => {
        const svc = crear(HUMANO, {});
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const [quita] = dotesParaReciclar(motor);
        expect(quita.motivo).toBeNull();
        const plan: PlanReciclaje = { tipo: 'dote', quita, seleccion: { idDote: 53, idExtra: 0, extra: '' }, pone: { idDote: 53, idExtra: 0, nombre: 'Dote 53', extra: '' } };
        expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
        const contextuales = motor.PersonajeCreacion.DotesContextuales;
        expect(contextuales.some((d) => toInt(d.Dote?.Id) === quita.idDote)).toBeFalse();
        expect((contextuales.find((d) => toInt(d.Dote?.Id) === 53)?.Contexto as any)?.Origen).toBe(quita.origen);
        expect(reciclajeDelPlan(plan)).toEqual({ tipo: 'dote', quita: { idDote: quita.idDote, idExtra: 0, orden: 1 }, pone: { idDote: 53, idExtra: 0 } });

        const entrada = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { origenDote: quita.origen });
        const conNivel = JSON.parse(JSON.stringify(entrada)) as PersonajeCreateRequestDto;
        conNivel.colecciones!.dotes = [...(conNivel.colecciones!.dotes ?? []), { idDote: 54, idExtra: 0, origen: 'Dote por nivel 3' }];
        const ficha = fichaDeLaSubida({
            entrada, antes: entrada, despues: conNivel, idClase: 7, puntosGolpe: 20,
            nivel: { idClase: 7, nivelClase: 3, elecciones: [{ tipo: 'dote', idElemento: 54, idExtra: 0 }] },
        });
        expect((ficha.colecciones?.dotes ?? []).map((d) => toInt(d.idDote)).sort()).toEqual([53, 54]);
        expect((ficha.colecciones?.dotes ?? []).find((d) => d.idDote === 53)?.origen).toBe(quita.origen);
        expect(ficha.niveles?.slice(0, 2)).toEqual(guardado.entrada.niveles as any);
        expect(ficha.niveles?.length).toBe(3);
    });

    it('los rangos, también a una de clase por su raza o un dominio, como en la ficha (Esconderse, con el dominio de la Superchería)', () => {
        const svc = crear(HUMANO, { Inteligencia: 10 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const destinoEsconderse = (deClase: boolean) => {
            const guardado = guardar(svc);
            // La ficha de la API la da de clase (`deClase`) por su dominio (`dominio_habilidades`) o un racial «siempre de
            // clase» (`se_considera_clasea`), aunque no sea de guerrero.
            const fila = guardado.personaje.Habilidades.find((h) => toInt(h.Id) === 2)!;
            guardado.personaje.Habilidades.push({ ...fila, Id: 4, Nombre: 'Esconderse', Clasea: deClase, Rangos: 0, Rangos_varios: 0 });
            const motor = subir(guardado, HUMANO);
            const trepar = habilidadesConRangos(motor, guardado.entrada).find((h) => h.idHabilidad === 2)!;
            return destinosDeRangos(motor, guardado.entrada, trepar, 1, 2, [GUERRERO]).find((d) => d.idHabilidad === 4)!;
        };
        const deClase = destinoEsconderse(true);
        expect(deClase.motivo).toBeNull();
        // Es de las suyas: la subida no tiene que ser de otra clase.
        expect(deClase.clases).toBeNull();
        expect(destinoEsconderse(false).motivo).toContain('No es de clase');
    });

    it('los rangos, a una de clase para alguna de sus clases o la que sube, sin pasar del nivel + 3; y no los que pide algo que tiene', () => {
        const svc = crear(HUMANO, { Inteligencia: 10 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        const trepar = habilidadesConRangos(motor, guardado.entrada).find((h) => h.idHabilidad === 2)!;
        expect(trepar.rangos).toBeGreaterThan(0);
        const concentracion = (destinos: ReturnType<typeof destinosDeRangos>) => destinos.find((d) => d.idHabilidad === 3)!;
        // Concentración no es de guerrero: vale si puede subir de paladín, y entonces la subida tiene que ser de paladín.
        expect(concentracion(destinosDeRangos(motor, guardado.entrada, trepar, 1, 2, [GUERRERO])).motivo).toContain('No es de clase');
        const conPaladin = concentracion(destinosDeRangos(motor, guardado.entrada, trepar, 1, 2, [GUERRERO, PALADIN]));
        expect(conPaladin.motivo).toBeNull();
        expect(conPaladin.clases).toEqual([{ id: 11, nombre: 'Paladín' }]);
        expect(concentracion(destinosDeRangos(motor, guardado.entrada, trepar, 4, 0, [PALADIN])).motivo).toContain('pasaría de 3 rangos');

        const trepador = { ...dote(63, 'Trepador'), Prerrequisitos: { habilidad: [
            { Id_habilidad: 2, Habilidad: 'Trepar', Cantidad: trepar.rangos, Requiere_extra: 0, Extras: [], Opcional: 0, Frase: `Trepar ${trepar.rangos} rangos` }] } };
        motor.setCatalogoDotes([...DOTES, trepador]);
        motor.PersonajeCreacion.DotesContextuales.push({
            Dote: trepador, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
        } as any);
        expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
        expect(loQueDejariaDeCumplir(motor, { rangos: { idHabilidad: 2, idExtra: 0, rangos: 1 } })).toEqual([`Trepador (No cumple: Trepar ${trepar.rangos} rangos)`]);
        expect(motor.PersonajeCreacion.Habilidades.find((h) => h.Id === 2)?.Rangos).toBe(trepar.rangos);
    });

    it('una clase en su nivel máximo: con soloPrerrequisitos se miran sus prerrequisitos, no que ya no pueda subirla', () => {
        const svc = crear(HUMANO, { Inteligencia: 10 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const terminada = { ...GUERRERO, Nivel_max_claseo: 2 };
        expect(svc.evaluarClaseParaSeleccion(terminada).razones).toContain('Nivel máximo alcanzado para esta clase');
        // Así el reciclaje ve qué deja de cumplir una de prestigio terminada (y la vuelta a la vida y la raza mutada lo avisan).
        const prerrequisitos = svc.evaluarClaseParaSeleccion(terminada, { soloPrerrequisitos: true });
        expect(prerrequisitos.razones ?? []).not.toContain('Nivel máximo alcanzado para esta clase');
        expect(prerrequisitos.estado).toBe('eligible');
    });

    it('los conjuros: solo las clases con tabla de conocidos, y otro del mismo nivel que no conozca', () => {
        const svc = crear(HUMANO, { Carisma: 16 });
        aplicarNivel(svc, HECHICERO);
        svc.PersonajeCreacion.Conjuros = CONJUROS.filter((c) => [201, 202, 211].includes(c.Id))
            .map((c) => ({ ...c, Clase_origen: 'Hechicero', Origen_clase: 'Hechicero' } as Conjuro));
        const guardado = guardar(svc);
        const motor = subir(guardado, HUMANO);
        // El hechicero de estas pruebas no trae su tabla de conocidos: sin ella, no recicla (el mago, por su libro, tampoco).
        expect(conocidosParaReciclar(motor, guardado.entrada)).toEqual([]);
        const conTabla = clase({ ...HECHICERO, Conjuros: { ...HECHICERO.Conjuros, Conocidos_nivel_a_nivel: true } });
        motor.setCatalogoClases([GUERRERO, PALADIN, MAGO, conTabla]);
        const [hechicero] = conocidosParaReciclar(motor, guardado.entrada);
        expect(hechicero.id).toBe(8);
        expect(hechicero.conocidos.map((c) => [c.idConjuro, c.nivel, c.motivo])).toEqual([[201, 0, null], [202, 0, null], [211, 1, null]]);
        expect(conjurosParaAprender(motor, guardado.entrada, hechicero, 0, false).map((c) => c.Id)).toEqual([203]);
        expect(conjurosParaAprender(motor, guardado.entrada, hechicero, 0, false, [203])).toEqual([]);
        expect(conjurosParaAprender(motor, guardado.entrada, hechicero, 2, false).map((c) => c.Id)).toEqual([221]);
    });

    it('el idioma y los conjuros, en el motor: el que entra en lugar del que sale', () => {
        const svc = crear(HUMANO, { Carisma: 16 });
        aplicarNivel(svc, HECHICERO);
        svc.PersonajeCreacion.Conjuros = CONJUROS.filter((c) => [201, 202].includes(c.Id))
            .map((c) => ({ ...c, Clase_origen: 'Hechicero', Origen_clase: 'Hechicero' } as Conjuro));
        const motor = subir(guardar(svc), HUMANO);
        expect(aplicarReciclajeAlMotor(motor, { tipo: 'conjuros', cambios: [
            { idClase: 8, clase: 'Hechicero', olvida: { id: 201, nombre: 'Luz' }, aprende: { id: 203, nombre: 'Detectar magia' } }] })).toBeTrue();
        expect(motor.PersonajeCreacion.Conjuros.map((c) => c.Id).sort()).toEqual([202, 203]);
        motor.setCatalogoIdiomas([
            { Id: 1, Nombre: 'Común', Descripcion: '', Secreto: false, Oficial: true },
            { Id: 2, Nombre: 'Élfico', Descripcion: '', Secreto: false, Oficial: true },
            { Id: 3, Nombre: 'Druídico', Descripcion: '', Secreto: true, Oficial: true },
        ]);
        motor.PersonajeCreacion.Idiomas = [
            { Nombre: 'Común', Descripcion: '', Secreto: false, Oficial: true, Origen: 'Humano' },
            { Nombre: 'Druídico', Descripcion: '', Secreto: true, Oficial: true, Origen: 'Druida nivel 1' },
        ];
        const entrada = { colecciones: { idiomas: [{ idIdioma: 1, origen: 'Humano' }, { idIdioma: 3, origen: 'Druida nivel 1' }] } } as PersonajeCreateRequestDto;
        const { quitables, aprendibles } = idiomasParaReciclar(motor, entrada, false);
        expect(quitables.map((i) => [i.nombre, i.motivo])).toEqual([['Común', null], ['Druídico', 'Es un idioma secreto: no se recicla.']]);
        expect(aprendibles.map((i) => i.nombre)).toEqual(['Élfico']);
        expect(aplicarReciclajeAlMotor(motor, { tipo: 'idioma', quita: { idIdioma: 1, nombre: 'Común' }, pone: { idIdioma: 2, nombre: 'Élfico' } })).toBeTrue();
        expect(motor.PersonajeCreacion.Idiomas.map((i) => [i.Nombre, i.Origen])).toEqual([['Druídico', 'Druida nivel 1'], ['Élfico', 'Humano']]);
    });
});

describe('Lo que da una dote, al quitarla y al poner otra en su hueco (el reciclaje y la corrección; la API no lo recalcula)', () => {
    const HUMANO = crearRaza('Humano');
    // Esquiva no tiene modificadores en los datos (su +1 de esquiva es contra un oponente: no va a la CA), así que la de
    // estas pruebas es una con un modificador que la creación aplica: la iniciativa.
    const INICIATIVA_MEJORADA = { ...dote(50, 'Iniciativa mejorada'), Modificadores: { Iniciativa: 4 } };
    const REFLEJOS_RAPIDOS = { ...dote(52, 'Reflejos rápidos'), Modificadores: { Reflejos: 2 } };
    const CATALOGO = [INICIATIVA_MEJORADA, DOTES[1], REFLEJOS_RAPIDOS, ...DOTES.slice(3)];
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
    const deLaDote = (lista: any[] | undefined, nombre: string) => (lista ?? []).filter((m) => `${m?.origen ?? m?.Origen ?? ''}` === `Dote: ${nombre}`);

    function guardado() {
        const svc = crear(HUMANO, {});
        svc.setCatalogoDotes(CATALOGO);
        aplicarNivel(svc, GUERRERO);
        const g = guardar(svc);
        expect(deLaDote(g.entrada.modificadores?.iniciativa, 'Iniciativa mejorada').map((m) => m.valor)).toEqual([4]);
        return g;
    }

    it('al reciclarla: el motor quita la iniciativa de la que se va y pone los Reflejos de la nueva, y la ficha que se manda también', () => {
        const g = guardado();
        const motor = subir(g, HUMANO, CLASES, CATALOGO);
        expect(deLaDote(motor.PersonajeCreacion.Iniciativa_varios, 'Iniciativa mejorada').length).toBe(1);
        const antes = cuerpo(motor);
        const [quita] = dotesParaReciclar(motor);
        expect(quita.idDote).toBe(50);
        const plan: PlanReciclaje = { tipo: 'dote', quita, seleccion: { idDote: 52, idExtra: 0, extra: '' }, pone: { idDote: 52, idExtra: 0, nombre: 'Reflejos rápidos', extra: '' } };
        expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
        expect(deLaDote(motor.PersonajeCreacion.Iniciativa_varios, 'Iniciativa mejorada')).toEqual([]);
        expect(deLaDote(motor.PersonajeCreacion.Salvaciones.reflejos.modsVarios, 'Reflejos rápidos').map((m) => m.valor)).toEqual([2]);

        const ficha = fichaConElReciclaje(g.entrada, reciclajeDelPlan(plan), { origenDote: quita.origen, motor: { antes, despues: cuerpo(motor) } });
        expect(deLaDote(ficha.modificadores?.iniciativa, 'Iniciativa mejorada')).toEqual([]);
        expect(deLaDote(ficha.modificadores?.salvaciones?.reflejos?.varios, 'Reflejos rápidos').map((m) => m.valor)).toEqual([2]);
        expect(ficha.colecciones?.dotes?.map((d) => [d.idDote, d.origen])).toEqual([[52, quita.origen]]);
        // Sin el cuerpo del motor, solo cambia la dote (como antes del arreglo): lo que daba se quedaba.
        expect(deLaDote(fichaConElReciclaje(g.entrada, reciclajeDelPlan(plan)).modificadores?.iniciativa, 'Iniciativa mejorada').length).toBe(1);
    });

    it('en la corrección: quitar la dote quita su iniciativa, y la que entra en su hueco pone lo suyo', () => {
        const g = guardado();
        const motor = subir(g, HUMANO, CLASES, CATALOGO);
        const antes = cuerpo(motor);
        const [d] = motor.dotesDelPersonaje();
        const origen = `${(d.Contexto as any).Origen}`;
        expect(motor.quitarDoteDeLaFicha(50, 0, origen)).toBeTrue();
        expect(deLaDote(motor.PersonajeCreacion.Iniciativa_varios, 'Iniciativa mejorada')).toEqual([]);
        const hueco = motor.registrarDoteEnLugarDe({ idDote: 50, idExtra: 0, origen }, 0);
        expect(motor.aplicarDotePendiente(hueco.id, { idDote: 52, idExtra: 0, extra: '' })).toBeTrue();

        const ficha = fichaDeLaCorreccion(g.entrada, {
            caracteristicas: {}, puntosGolpe: null, dotesQuitadas: [{ idDote: 50, idExtra: 0, origen }], dotesMantenidas: [],
            dotesNuevas: [{ idDote: 52, idExtra: 0, origen, indiceNivel: 0 }], idiomasQuitados: [], conjurosQuitados: [],
            motor: { antes, despues: cuerpo(motor) },
        });
        expect(deLaDote(ficha.modificadores?.iniciativa, 'Iniciativa mejorada')).toEqual([]);
        expect(deLaDote(ficha.modificadores?.salvaciones?.reflejos?.varios, 'Reflejos rápidos').map((m) => m.valor)).toEqual([2]);
        expect(ficha.colecciones?.dotes?.map((x) => x.idDote)).toEqual([52]);
    });
});

describe('Lo que da una dote que se va con el nivel perdido (perder un nivel y convertirse en muerto viviente)', () => {
    const HUMANO = crearRaza('Humano');
    const INICIATIVA_MEJORADA = { ...dote(50, 'Iniciativa mejorada'), Modificadores: { Iniciativa: 4 } };
    const CATALOGO = [INICIATIVA_MEJORADA, ...DOTES.slice(1)];
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
    const deLaDote = (lista: any[] | undefined) => (lista ?? []).filter((m) => `${m?.origen ?? m?.Origen ?? ''}` === 'Dote: Iniciativa mejorada');
    /** `MotorDesdeFichaService.loQueDabanLasDotes` con el cuerpo del motor de estas pruebas. */
    const loQueDaban = (motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, dotes: Array<{ idDote: number; idExtra: number; }>, dgs: number) =>
        MotorDesdeFichaService.prototype.loQueDabanLasDotes.call({ cuerpoDelMotor: (m: NuevoPersonajeService) => cuerpo(m) } as any, motor, entrada, dotes, dgs);

    function perdida() {
        const svc = crear(HUMANO, {});
        svc.setCatalogoDotes(CATALOGO);
        aplicarNivel(svc, GUERRERO);
        const g = guardar(svc);
        const motor = subir(g, HUMANO, CLASES, CATALOGO);
        const sinElNivel = fichaSinElNivel({ entrada: g.entrada, indice: 0, clase: GUERRERO, caras: 10, dgsAntes: 1 });
        return { g, motor, sinElNivel };
    }

    it('al perder el nivel, la ficha que se manda se queda sin la iniciativa de Iniciativa mejorada; el motor, como estaba', () => {
        const { g, motor, sinElNivel } = perdida();
        expect(sinElNivel.quitado.dotes.map((d) => d.idDote)).toContain(50);
        // Sin el arreglo, la dote se iba y su iniciativa se quedaba.
        expect(deLaDote(sinElNivel.ficha.modificadores?.iniciativa).map((m) => m.valor)).toEqual([4]);

        const resultado = sinLoQueDabanLasDotes(sinElNivel, loQueDaban(motor, g.entrada, sinElNivel.quitado.dotes, 0));

        expect(deLaDote(resultado.ficha.modificadores?.iniciativa)).toEqual([]);
        expect(resultado.ficha.colecciones?.dotes?.map((d) => d.idDote)).not.toContain(50);
        expect(deLaDote(motor.PersonajeCreacion.Iniciativa_varios).length).toBe(1);
        expect(motor.PersonajeCreacion.DotesContextuales.some((d) => d.Dote.Id === 50)).toBeTrue();
    });

    it('en la conversión, tampoco: ni en la ficha sin el nivel ni en lo que compara el motor', () => {
        const { g, motor, sinElNivel } = perdida();
        const resultado = sinLoQueDabanLasDotes(sinElNivel, loQueDaban(motor, g.entrada, sinElNivel.quitado.dotes, 0));
        motor.perderNivelEnElMotor({ idClase: GUERRERO.Id, dotesQuitadas: resultado.quitado.dotes, indiceNivel: 0 });
        const antes = cuerpo(motor);
        expect(deLaDote(antes.modificadores?.iniciativa)).toEqual([]);

        const ficha = fichaDeLaConversion({
            entrada: resultado.ficha, antes, despues: antes, idRaza: 1009, idRazaBase: HUMANO.Id, puntosGolpe: 12,
            idClaseDeMonstruo: 482, nivel: { idClase: 482, nivelClase: 1, elecciones: [] }, sustituidos: [], sinPrerrequisitos: [],
        });
        expect(deLaDote(ficha.modificadores?.iniciativa)).toEqual([]);
        expect(ficha.colecciones?.dotes?.map((d) => d.idDote)).not.toContain(50);
    });
});

describe('Adquirir una raza mutada con el motor de la creación (sesiones, fase 7; Races of the Dragon, pág. 10)', () => {
    // Un humano con su dote adicional y sus puntos de habilidad extra (Manual del jugador, pág. 13) y su idioma.
    const HUMANO = {
        ...crearRaza('Humano'), Id: 25, Dotes_adicionales: 1, Puntos_habilidad_extra_primer_nivel: 4, Puntos_habilidad_extra_por_nivel: 1,
        Idiomas: [{ Nombre: 'Común' }],
    } as unknown as Raza;
    // La prole de Bahamut sobre el humano, como la combina la API: los ajustes de la base más +2 Con y −2 Des, sin la dote ni
    // los puntos del humano, y el Dracónico.
    const PROLE = {
        ...HUMANO, Id: 21, Nombre: 'Prole de Bahamut', Mutada: true, Dotes_adicionales: 0, Puntos_habilidad_extra_primer_nivel: 0,
        Puntos_habilidad_extra_por_nivel: 0, Modificadores: { ...HUMANO.Modificadores, Constitucion: 2, Destreza: -2 },
        Idiomas: [{ Nombre: 'Común' }, { Nombre: 'Dracónico' }],
    } as unknown as Raza;
    const IDIOMAS = [{ id: 1, nombre: 'Común' }, { id: 7, nombre: 'Dracónico' }];
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje,
        { idAlineamiento: 1, idGenero: 1, idDeidad: 0, catalogos: { clases: CLASES.map((c) => ({ id: c.Id, nombre: c.Nombre })), idiomas: IDIOMAS } } as any);

    it('la prole sobre un humano guerrero 2: Con +2 y Des −2, pierde la dote del humano que elige y sus puntos, y aprende el Dracónico', () => {
        const svc = crear(HUMANO, { Fuerza: 15, Constitucion: 14, Destreza: 12 });
        [1, 2].forEach(() => aplicarNivel(svc, GUERRERO));
        const g = guardar(svc);
        const motor = subir(g, HUMANO);
        const antes = cuerpo(motor);
        const { Constitucion: con, Destreza: des } = motor.PersonajeCreacion;
        expect(loQuePierdeEnSuHueco(HUMANO, PROLE, 2)).toEqual({ dotes: 1, puntos: 5 });
        // La dote que pierde se elige con su raza de ahora: con la prole, el hueco del humano ya no está.
        const perderibles = dotesParaReciclar(motor).filter((d) => !d.motivo);
        expect(perderibles.length).toBe(2);

        expect(motor.adquirirRazaMutada(PROLE)).toBeTrue();
        expect(motor.PersonajeCreacion.Constitucion).toBe(con + 2);
        expect(motor.PersonajeCreacion.Destreza).toBe(des - 2);
        expect(motor.PersonajeCreacion.RazaBase?.Nombre).toBe('Humano');
        expect(motor.RazaSeleccionada?.Nombre).toBe('Prole de Bahamut');
        expect((motor.PersonajeCreacion.Idiomas ?? []).map((i) => i.Nombre)).toContain('Dracónico');
        // No se pone una mutación sobre otra.
        expect(motor.adquirirRazaMutada(PROLE)).toBeFalse();
        const [laDelHumano] = perderibles;
        expect(motor.quitarDoteDeLaFicha(laDelHumano.idDote, laDelHumano.idExtra, laDelHumano.origen)).toBeTrue();

        const ficha = fichaDeLaMutacion({ entrada: g.entrada, antes, despues: cuerpo(motor), idRaza: 21, idRazaBase: 25, puntosGolpe: 20 });
        expect([ficha.personaje.idRaza, ficha.personaje.idRazaBase]).toEqual([21, 25]);
        expect(ficha.caracteristicas.constitucion.valor).toBe(g.entrada.caracteristicas.constitucion.valor + 2);
        expect(ficha.caracteristicas.destreza.valor).toBe(g.entrada.caracteristicas.destreza.valor - 2);
        expect(ficha.caracteristicas.fuerza.valor).toBe(g.entrada.caracteristicas.fuerza.valor);
        expect((ficha.colecciones?.dotes ?? []).length).toBe((g.entrada.colecciones?.dotes ?? []).length - 1);
        expect((ficha.colecciones?.dotes ?? []).some((d) => d.idDote === laDelHumano.idDote)).toBeFalse();
        expect(ficha.colecciones?.idiomas).toContain(jasmine.objectContaining({ idIdioma: 7 }));
        expect(ficha.personaje.puntosGolpe).toBe(20);
        expect(ficha.niveles).toEqual(g.entrada.niveles!);
    });

    it('una dote que deja de cumplirse (Des 13, con la Des −2 de la prole) se cambia por otra en su mismo hueco', () => {
        const svc = crear(HUMANO, { Fuerza: 15, Destreza: 13 });
        aplicarNivel(svc, GUERRERO);
        const g = guardar(svc);
        const conDes = [{ ...DOTES[0], Prerrequisitos: { caracteristica: [{ Id_caracteristica: 2, Caracteristica: 'Destreza', Cantidad: 13, Opcional: 0 }] } },
            ...DOTES.slice(1)];
        const motor = subir(g, HUMANO, CLASES, conDes);
        expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
        const antes = cuerpo(motor);
        expect(motor.adquirirRazaMutada(PROLE)).toBeTrue();
        const [rota, ...otras] = motor.dotesSinSusPrerrequisitos();
        expect([rota?.idDote, otras.length]).toEqual([50, 0]);
        expect(motor.quitarDoteDeLaFicha(rota.idDote, rota.idExtra, rota.origen)).toBeTrue();
        const hueco = motor.registrarDoteEnLugarDe(rota, rota.nivel === null ? null : rota.nivel - 1);
        expect(motor.aplicarDotePendiente(hueco.id, { idDote: 53, idExtra: 0, extra: '' })).toBeTrue();
        expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);

        const ficha = fichaDeLaMutacion({ entrada: g.entrada, antes, despues: cuerpo(motor), idRaza: 21, idRazaBase: 25, puntosGolpe: 12 });
        const dotes = (ficha.colecciones?.dotes ?? []).map((d) => [d.idDote, d.origen]);
        expect(dotes).toContain([53, rota.origen]);
        expect(dotes.some(([id]) => id === 50)).toBeFalse();
        expect(dotes.length).toBe((g.entrada.colecciones?.dotes ?? []).length);
    });
});

describe('El reciclaje de un rasgo de clase (R3; Manual del jugador II, págs. 194-195: los grupos de su tabla y «Elegir»)', () => {
    const HUMANO = crearRaza('Humano');
    const requisitos = { Id_especial_requerido: -1, Id_dote_requerida: -1 };
    const filaDote = (d: any, opcional: number, idInterno: number, extra: Record<string, any> = {}) => ({
        Dote: d, Nivel: 0, Id_extra: null, Extra: '', Opcional: opcional, Id_interno: idInterno, ...requisitos, ...extra });
    const filaEspecial = (especial: Record<string, any>, opcional: number, idInterno: number, extra: Record<string, any> = {}) => ({
        Especial: especial, Nivel: 0, Id_extra: null, Extra: '', Opcional: opcional, Id_interno: idInterno, ...requisitos, ...extra });
    const deTipo = (d: any, tipo: string) => ({ ...d, Tipos: [{ Id: 9, Nombre: tipo, Usado: 1 }] });
    const pide = (id: number, nombre: string) => ({ dote: [{ Id_dote_prerrequisito: id, Dote_prerrequisito: nombre, Opcional: 0, Frase: nombre }] });
    const ataque = (n: number) => ({ ataque_base: [{ Ataque_base: n, Opcional: 0, Frase: `Ataque base +${n}` }] });
    const DOTE_ADICIONAL = { Id: 5, Nombre: 'Dote adicional', Otorga_dote: true };
    const dotesDe = (motor: NuevoPersonajeService) => motor.PersonajeCreacion.DotesContextuales.map((d) => [toInt(d.Dote?.Id), `${(d.Contexto as any)?.Origen ?? ''}`]);
    const aptitudesDe = (motor: NuevoPersonajeService) => motor.PersonajeCreacion.Claseas.map((e) => [toInt(e.Id), Math.max(0, toInt(e.Id_extra))]);
    type OpcionesDeNivel = Parameters<typeof aplicarNivel>[4];

    /** Crea el personaje nivel a nivel (con lo que elige en cada nivel de su clase) y lo prepara para subir. */
    function crearYSubir(c: Clase, niveles: number, catalogo: any[], porNivel: Record<number, OpcionesDeNivel> = {}) {
        const svc = crear(HUMANO, { Destreza: 15 });
        svc.setCatalogoClases([...CLASES, c]);
        svc.setCatalogoDotes(catalogo);
        for (let n = 1; n <= niveles; n++)
            aplicarNivel(svc, c, 'Destreza', undefined, porNivel[n] ?? {});
        const guardado = guardar(svc);
        return { guardado, motor: subir(guardado, HUMANO, [...CLASES, c], catalogo) };
    }

    describe('el estilo de combate del explorador (MJ pág. 40)', () => {
        const CDA = dote(11, 'Combate con dos armas');
        const DR = dote(52, 'Disparo rápido');
        const CDAM = dote(12, 'Combate con dos armas mejorado');
        const DM = dote(323, 'Disparos múltiples');
        const DEFENSA = { ...dote(70, 'Defensa con dos armas'), Prerrequisitos: pide(11, 'Combate con dos armas') };
        const CATALOGO = [...DOTES, CDA, DR, CDAM, DM, DEFENSA];
        // Los datos de rol_dev: el estilo es el grupo 1 de su nivel 2 y sus dotes, de los grupos que piden su `id_interno`.
        const EXPLORADOR = clase({
            Id: 6, Nombre: 'Explorador', Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 6 },
            Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] },
            Desglose_niveles: [1, 2, 3, 4, 5, 6].map((n) => nivel(n, n === 2 ? {
                Dotes: [filaDote(CDA, 2, 3, { Id_especial_requerido: 2 }), filaDote(DR, 2, 2, { Id_especial_requerido: 3 })],
                Especiales: [filaEspecial({ Id: 39, Nombre: 'Estilo de combate (Combate con dos armas)' }, 1, 2),
                    filaEspecial({ Id: 156, Nombre: 'Estilo de combate (Tiro con arco)' }, 1, 3)],
            } : n === 6 ? {
                Dotes: [filaDote(CDAM, 1, 5, { Id_especial_requerido: 2 }), filaDote(DM, 1, 4, { Id_especial_requerido: 3 })],
            } : {})),
        });
        // En su nivel 2: dote:0 y dote:1 (sus dotes), especial:2 (dos armas) y especial:3 (tiro con arco).
        const conDosArmas = (niveles: number) => crearYSubir(EXPLORADOR, niveles, CATALOGO, { 2: { grupos: { 1: 'especial:2' } } });

        it('el explorador 6 pasa del combate con dos armas al tiro con arco: Combate con dos armas pasa a Disparo rápido y la mejorada a Disparos múltiples', () => {
            const { guardado, motor } = conDosArmas(6);
            expect(dotesDe(motor)).toContain([11, 'Explorador nivel 2']);
            expect(dotesDe(motor)).toContain([12, 'Explorador nivel 6']);
            // Las dotes del estilo no son huecos: con un estilo solo hay una posible (la da la tabla).
            const huecos = rasgosParaReciclar(motor);
            expect(huecos.length).toBe(1);
            const [hueco] = huecos;
            expect(hueco).toEqual(jasmine.objectContaining({ idClase: 6, nivelClase: 2, grupo: 1, motivo: null, indiceNivel: 1 }));
            expect(nombreDeLoQueTiene(hueco)).toBe('Estilo de combate (Combate con dos armas)');
            expect(hueco.opciones.map((o) => [nombreDeOpcion(o), o.motivo])).toEqual([['Estilo de combate (Tiro con arco)', null]]);

            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(plan.cambios.filter((c) => c.derivado).map((c) => [c.nivelClase, c.nombreQuita, c.nombrePone, c.pone?.origen]))
                .toEqual([[2, 'Combate con dos armas', 'Disparo rápido', 'Explorador nivel 2'], [6, 'Combate con dos armas mejorado', 'Disparos múltiples', 'Explorador nivel 6']]);
            expect(reciclajeDelPlan(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 6, nivelClase: 2, grupo: 1 },
                quita: { especial: { id: 39, idExtra: 0 }, dote: null }, pone: { especial: { id: 156, idExtra: 0 }, dote: null },
            });
            expect(filasDelReciclaje(plan)).toEqual([
                jasmine.objectContaining({ que: 'Reciclaje: rasgo de clase', antes: 'Estilo de combate (Combate con dos armas)', ahora: 'Estilo de combate (Tiro con arco)' }),
                jasmine.objectContaining({ que: 'Reciclaje: lo que cambia solo', antes: 'Combate con dos armas, Combate con dos armas mejorado', ahora: 'Disparo rápido, Disparos múltiples' }),
            ]);

            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toContain([156, 0]);
            expect(aptitudesDe(motor)).not.toContain([39, 0]);
            expect(dotesDe(motor)).toContain([52, 'Explorador nivel 2']);
            expect(dotesDe(motor)).toContain([323, 'Explorador nivel 6']);
            expect(dotesDe(motor).some(([id]) => id === 11 || id === 12)).toBeFalse();
            const elecciones = (i: number) => motor.getOrdenNiveles()[i].elecciones.map((e) => [e.tipo, toInt(e.idElemento)]);
            expect(elecciones(1)).toContain(['especial', 156]);
            expect(elecciones(1)).toContain(['dote', 52]);
            expect(elecciones(1)).not.toContain(['especial', 39]);
            expect(elecciones(1)).not.toContain(['dote', 11]);
            expect(elecciones(5)).toContain(['dote', 323]);

            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            const especiales = (ficha.colecciones?.especiales ?? []).map((e) => e.idEspecial);
            expect(especiales).toContain(156);
            expect(especiales).not.toContain(39);
            const dotes = (ficha.colecciones?.dotes ?? []).map((d) => [d.idDote, d.origen]);
            expect(dotes).toContain([52, 'Explorador nivel 2']);
            expect(dotes).toContain([323, 'Explorador nivel 6']);
            expect(dotes.some(([id]) => id === 11 || id === 12)).toBeFalse();
            expect(ficha.niveles?.[1].elecciones?.map((e) => [e.tipo, e.idElemento])).toContain(['dote', 52]);
            expect(ficha.niveles?.[5].elecciones?.map((e) => [e.tipo, e.idElemento])).toContain(['dote', 323]);
            expect(ficha.niveles?.length).toBe(guardado.entrada.niveles?.length);
        });

        it('con Defensa con dos armas, elegida después, no cambia de estilo (MJ II, pág. 195); el motor se queda como estaba', () => {
            const { motor } = conDosArmas(3);
            motor.PersonajeCreacion.DotesContextuales.push({
                Dote: DEFENSA, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 3' },
            } as any);
            expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
            const [hueco] = rasgosParaReciclar(motor);
            expect(hueco.motivo).toBe('Lo necesita lo que tiene: Defensa con dos armas (No cumple: Combate con dos armas).');
            expect(aptitudesDe(motor)).toContain([39, 0]);
            expect(dotesDe(motor)).toContain([11, 'Explorador nivel 2']);
            // Las dotes del estilo no se reciclan como dote: las da la tabla.
            expect(dotesParaReciclar(motor, [hueco]).find((d) => d.idDote === 11)?.motivo).toBe('No se eligió: la da Explorador nivel 2.');
        });
    });

    describe('las dotes adicionales del monje (MJ pág. 51)', () => {
        const ISAM = dote(19, 'Impacto sin arma mejorado');
        const PRESA = dote(32, 'Presa mejorada');
        const PUNETAZO = { ...dote(33, 'Puñetazo aturdidor'), Prerrequisitos: ataque(8) };
        const LLAVE = { ...dote(71, 'Llave de presa'), Prerrequisitos: pide(32, 'Presa mejorada') };
        const CATALOGO = [...DOTES, ISAM, PRESA, PUNETAZO, LLAVE];
        const MONJE = clase({
            Id: 10, Nombre: 'Monje', Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 4 },
            Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] },
            Desglose_niveles: [nivel(1, { Dotes: [filaDote(ISAM, 0, 2), filaDote(PRESA, 1, 0), filaDote(PUNETAZO, 1, 1)] }), nivel(2)],
        });
        const conPresa = () => crearYSubir(MONJE, 1, CATALOGO, { 1: { grupos: { 1: 'dote:1' } } });

        it('cambia la de su grupo por la otra, sin sus prerrequisitos; no se recicla como dote', () => {
            const { guardado, motor } = conPresa();
            const [hueco] = rasgosParaReciclar(motor);
            expect(hueco).toEqual(jasmine.objectContaining({ idClase: 10, nivelClase: 1, grupo: 1, motivo: null }));
            expect(hueco.doteQueTiene).toEqual(jasmine.objectContaining({ id: 32, origen: 'Monje nivel 1' }));
            // Puñetazo aturdidor pide ataque base +8, pero el monje no necesita sus prerrequisitos.
            expect(hueco.opciones.map((o) => [o.dote?.id, o.motivo])).toEqual([[33, null]]);
            expect(dotesParaReciclar(motor, [hueco]).find((d) => d.idDote === 32)?.motivo)
                .toBe('Es de un rasgo de clase (monje, nivel 1): se recicla con «Reciclar un rasgo de clase».');

            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(reciclajeDelPlan(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 10, nivelClase: 1, grupo: 1 },
                quita: { especial: null, dote: { id: 32, idExtra: 0 } }, pone: { especial: null, dote: { id: 33, idExtra: 0 } },
            });
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(dotesDe(motor)).toContain([33, 'Monje nivel 1']);
            expect(dotesDe(motor)).toContain([19, 'Monje nivel 1']);
            expect(dotesDe(motor).some(([id]) => id === 32)).toBeFalse();
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            const dotes = (ficha.colecciones?.dotes ?? []).map((d) => [d.idDote, d.origen]);
            expect(dotes).toContain([33, 'Monje nivel 1']);
            expect(dotes.some(([id]) => id === 32)).toBeFalse();
            expect(ficha.niveles?.[0].elecciones?.map((e) => [e.tipo, e.idElemento])).toContain(['dote', 33]);
        });

        it('si una dote que eligió después pide la de su grupo, no la cambia', () => {
            const { motor } = conPresa();
            motor.PersonajeCreacion.DotesContextuales.push({
                Dote: LLAVE, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
            } as any);
            expect(rasgosParaReciclar(motor)[0].motivo).toBe('Lo necesita lo que tiene: Llave de presa (No cumple: Presa mejorada).');
        });
    });

    describe('la dote adicional del mago (MJ pág. 48): cualquiera de sus opciones', () => {
        const POTENCIAR = deTipo(dote(80, 'Potenciar conjuro'), 'Metamágica');
        const MAXIMIZAR = deTipo(dote(81, 'Maximizar conjuro'), 'Metamágica');
        const VARITA = deTipo(dote(90, 'Crear varita'), 'Creación de objetos');
        const ANILLO = { ...deTipo(dote(91, 'Forjar anillo'), 'Creación de objetos'), Prerrequisitos: ataque(6) };
        const MAESTRIA = dote(31, 'Maestría en conjuros');
        const CATALOGO = [...DOTES, POTENCIAR, MAXIMIZAR, VARITA, ANILLO, MAESTRIA];
        // Como en rol_dev: el grupo de su nivel 5 junta Maestría en conjuros y la «Dote adicional» metamágica o de creación.
        const MAGO_5 = clase({
            Id: 9, Nombre: 'Mago', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
            Desglose_niveles: [1, 2, 3, 4, 5, 6].map((n) => nivel(n, n === 5 ? {
                Dotes: [filaDote(MAESTRIA, 1, 1)],
                Especiales: [filaEspecial(DOTE_ADICIONAL, 1, 1, { Id_extra: 12, Extra: 'Metamágica' }),
                    filaEspecial(DOTE_ADICIONAL, 1, 2, { Id_extra: 111, Extra: 'Creación de objetos' })],
            } : {})),
        });
        /** Un mago 6 que eligió a 5 la dote adicional metamágica, con Potenciar conjuro (sin el mago de verdad del catálogo). */
        function mago() {
            const svc = crear(HUMANO, {});
            svc.setCatalogoClases([GUERRERO, MAGO_5]);
            svc.setCatalogoDotes(CATALOGO);
            for (let n = 1; n <= 6; n++)
                aplicarNivel(svc, MAGO_5, 'Inteligencia', undefined, n === 5 ? { grupos: { 1: 'especial:1' }, dotes: [POTENCIAR] } : {});
            const guardado = guardar(svc);
            return { guardado, motor: subir(guardado, HUMANO, [GUERRERO, MAGO_5], CATALOGO) };
        }

        it('lo que tiene: la aptitud y la dote que eligió con ella, y sus opciones (Maestría, otra metamágica o una de creación)', () => {
            const { motor } = mago();
            const [hueco] = rasgosParaReciclar(motor);
            expect(hueco).toEqual(jasmine.objectContaining({ idClase: 9, nivelClase: 5, grupo: 1, motivo: null, indiceNivel: 4 }));
            expect(nombreDeLoQueTiene(hueco)).toBe('Dote adicional (Potenciar conjuro)');
            expect(hueco.doteQueTiene?.origen).toBe('Dote adicional: Mago nivel 5');
            expect(hueco.opciones.map((o) => [nombreDeOpcion(o), o.daDote?.tipo ?? null, o.motivo]))
                .toEqual([['Maestría en conjuros', null, null], ['Dote adicional (Metamágica)', 'Metamágica', null], ['Dote adicional (Creación de objetos)', 'Creación de objetos', null]]);
            // La de la dote adicional también se recicla como dote (otra de su lista).
            expect(dotesParaReciclar(motor, [hueco]).find((d) => d.idDote === 80)?.motivo).toBeNull();
        });

        it('pasa a una de creación: las de su tipo, con el personaje del nivel 5 (Forjar anillo pide ataque base +6, que no tenía)', () => {
            const { guardado, motor } = mago();
            const [hueco] = rasgosParaReciclar(motor);
            const creacion = hueco.opciones.find((o) => o.especial?.idExtra === 111)!;
            const estado = motor.exportarEstadoSubida();
            const delHueco = huecoDeLaDoteDelRasgo(motor, hueco, creacion)!;
            expect(delHueco.pendiente.tipoPermitido).toBe('Creación de objetos');
            const candidata = (id: number) => delHueco.candidatos.find((c) => toInt(c.dote?.Id) === id);
            expect(candidata(90)?.evaluacion.estado).toBe('eligible');
            expect(candidata(90)?.restringidaPorTipo).toBeFalse();
            expect(candidata(91)?.evaluacion.estado).not.toBe('eligible');
            expect(candidata(81)?.restringidaPorTipo).toBeTrue();
            expect(motor.restaurarEstadoSubida(estado)).toBeTrue();
            expect(motor.PersonajeCreacion.Ataque_base).toContain('6');

            const plan: PlanRasgo = {
                tipo: 'rasgo', hueco, pone: creacion, cambios: cambiosDelRasgo(motor, hueco, creacion),
                doteElegida: { seleccion: { idDote: 90, idExtra: 0, extra: '' }, dote: { id: 90, idExtra: 0, nombre: 'Crear varita', extra: '', origen: 'Dote adicional: Mago nivel 5' } },
            };
            expect(reciclajeDelPlan(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 9, nivelClase: 5, grupo: 1 },
                quita: { especial: { id: 5, idExtra: 12 }, dote: { id: 80, idExtra: 0 } }, pone: { especial: { id: 5, idExtra: 111 }, dote: { id: 90, idExtra: 0 } },
            });
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toContain([5, 111]);
            expect(aptitudesDe(motor)).not.toContain([5, 12]);
            expect(dotesDe(motor)).toContain([90, 'Dote adicional: Mago nivel 5']);
            expect(dotesDe(motor).some(([id]) => id === 80)).toBeFalse();
            const quinto = motor.getOrdenNiveles()[4].elecciones.map((e) => [e.tipo, toInt(e.idElemento), Math.max(0, toInt(e.idExtra))]);
            expect(quinto).toContain(['especial', 5, 111]);
            expect(quinto).toContain(['dote', 90, 0]);
            expect(quinto).not.toContain(['dote', 80, 0]);

            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect(ficha.colecciones?.especiales).toContain({ idEspecial: 5, idExtra: 111 });
            expect(ficha.colecciones?.especiales).not.toContain({ idEspecial: 5, idExtra: 12 });
            expect((ficha.colecciones?.dotes ?? []).map((d) => [d.idDote, d.origen])).toContain([90, 'Dote adicional: Mago nivel 5']);
            expect((ficha.colecciones?.dotes ?? []).some((d) => d.idDote === 80)).toBeFalse();
        });

        it('pasa a Maestría en conjuros (la dote de su tabla) o a otra metamágica (en el selector, sin la que tenía)', () => {
            const { motor } = mago();
            const [hueco] = rasgosParaReciclar(motor);
            const maestria = hueco.opciones.find((o) => o.dote?.id === 31)!;
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone: maestria, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, maestria) };
            expect(reciclajeDelPlan(plan)).toEqual(jasmine.objectContaining({
                quita: { especial: { id: 5, idExtra: 12 }, dote: { id: 80, idExtra: 0 } }, pone: { especial: null, dote: { id: 31, idExtra: 0 } },
            }));
            const estado = motor.exportarEstadoSubida();
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(dotesDe(motor)).toContain([31, 'Mago nivel 5']);
            expect(dotesDe(motor).some(([id]) => id === 80)).toBeFalse();
            expect(aptitudesDe(motor)).not.toContain([5, 12]);
            expect(motor.restaurarEstadoSubida(estado)).toBeTrue();

            const metamagica = hueco.opciones.find((o) => o.especial?.idExtra === 12)!;
            const delHueco = huecoDeLaDoteDelRasgo(motor, hueco, metamagica)!;
            expect(delHueco.candidatos.some((c) => toInt(c.dote?.Id) === 80)).toBeFalse();
            expect(delHueco.candidatos.find((c) => toInt(c.dote?.Id) === 81)?.evaluacion.estado).toBe('eligible');
            expect(motor.restaurarEstadoSubida(estado)).toBeTrue();
            const otra: PlanRasgo = {
                tipo: 'rasgo', hueco, pone: metamagica, cambios: cambiosDelRasgo(motor, hueco, metamagica),
                doteElegida: { seleccion: { idDote: 81, idExtra: 0, extra: '' }, dote: { id: 81, idExtra: 0, nombre: 'Maximizar conjuro', extra: '', origen: 'Dote adicional: Mago nivel 5' } },
            };
            expect(reciclajeDelPlan(otra)).toEqual(jasmine.objectContaining({
                quita: { especial: { id: 5, idExtra: 12 }, dote: { id: 80, idExtra: 0 } }, pone: { especial: { id: 5, idExtra: 12 }, dote: { id: 81, idExtra: 0 } },
            }));
            expect(aplicarReciclajeAlMotor(motor, otra)).toBeTrue();
            expect(aptitudesDe(motor)).toContain([5, 12]);
            expect(dotesDe(motor)).toContain([81, 'Dote adicional: Mago nivel 5']);
        });
        it('con la misma dote adicional a 5 y a 10, la aptitud se queda al cambiar la de 5 (la ficha la tiene una vez)', () => {
            const delGrupo = (n: number, grupo: number) => ({
                Dotes: [filaDote(MAESTRIA, grupo, grupo)],
                Especiales: [filaEspecial(DOTE_ADICIONAL, grupo, 2 * grupo - 1, { Id_extra: 12, Extra: 'Metamágica' }),
                    filaEspecial(DOTE_ADICIONAL, grupo, 2 * grupo, { Id_extra: 111, Extra: 'Creación de objetos' })],
                Nivel: n,
            });
            const MAGO_10 = clase({
                ...MAGO_5, Desglose_niveles: Array.from({ length: 10 }, (_, i) => nivel(i + 1, i + 1 === 5 ? delGrupo(5, 1) : i + 1 === 10 ? delGrupo(10, 2) : {})),
            });
            const svc = crear(HUMANO, {});
            svc.setCatalogoClases([GUERRERO, MAGO_10]);
            svc.setCatalogoDotes(CATALOGO);
            for (let n = 1; n <= 10; n++)
                aplicarNivel(svc, MAGO_10, 'Inteligencia', undefined, n === 5 ? { grupos: { 1: 'especial:1' }, dotes: [POTENCIAR] }
                    : n === 10 ? { grupos: { 2: 'especial:1' }, dotes: [MAXIMIZAR] } : {});
            const guardado = guardar(svc);
            const motor = subir(guardado, HUMANO, [GUERRERO, MAGO_10], CATALOGO);
            const huecos = rasgosParaReciclar(motor);
            expect(huecos.map((h) => [h.nivelClase, nombreDeLoQueTiene(h), h.aptitudCompartida]))
                .toEqual([[5, 'Dote adicional (Potenciar conjuro)', true], [10, 'Dote adicional (Maximizar conjuro)', true]]);
            const [quinto] = huecos;
            const maestria = quinto.opciones.find((o) => o.dote?.id === 31)!;
            const plan: PlanRasgo = { tipo: 'rasgo', hueco: quinto, pone: maestria, doteElegida: null, cambios: cambiosDelRasgo(motor, quinto, maestria) };
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toContain([5, 12]);
            expect(dotesDe(motor)).toContain([81, 'Dote adicional: Mago nivel 10']);
            expect(dotesDe(motor)).toContain([31, 'Mago nivel 5']);
            expect(dotesDe(motor).some(([id]) => id === 80)).toBeFalse();
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect(ficha.colecciones?.especiales).toContain({ idEspecial: 5, idExtra: 12 });
            // En el registro, la del nivel 5 sale de su nivel y la del 10 se queda en el suyo.
            expect(ficha.niveles?.[4].elecciones).not.toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: 5 }));
            expect(ficha.niveles?.[9].elecciones).toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: 5, idExtra: 12 }));
        });
    });

    describe('la aptitud especial del pícaro, como grupo opcional de su tabla (MJ págs. 57-58; datos simulados)', () => {
        const PICARO = clase({
            Id: 12, Nombre: 'Pícaro', Tipo_dado: { Id: 2, Nombre: 'd6' }, Puntos_habilidad: { Id: 1, Valor: 8 },
            Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] },
            Desglose_niveles: Array.from({ length: 10 }, (_, i) => nivel(i + 1, i + 1 === 10 ? {
                Especiales: [filaEspecial({ Id: 57, Nombre: 'Evasión mejorada' }, 1, 12), filaEspecial({ Id: 2247, Nombre: 'Oportunismo' }, 1, 13),
                    filaEspecial({ Id: 2265, Nombre: 'Rodar a la defensiva' }, 1, 14),
                    filaEspecial(DOTE_ADICIONAL, 1, 15, { Id_extra: 300, Extra: 'Cualquiera', Extra_comodin: 'cualquiera' })],
            } : {})),
        });

        it('el pícaro 10 cambia evasión mejorada por oportunismo; con la dote adicional, una de cualquier tipo', () => {
            const { guardado, motor } = crearYSubir(PICARO, 10, DOTES, { 10: { grupos: { 1: 'especial:0' } } });
            const [hueco] = rasgosParaReciclar(motor);
            expect(hueco).toEqual(jasmine.objectContaining({ idClase: 12, nivelClase: 10, grupo: 1, motivo: null }));
            expect(nombreDeLoQueTiene(hueco)).toBe('Evasión mejorada');
            expect(hueco.opciones.map((o) => [nombreDeOpcion(o), o.daDote, o.motivo]))
                .toEqual([['Oportunismo', null, null], ['Rodar a la defensiva', null, null], ['Dote adicional (Cualquiera)', { tipo: null }, null]]);
            const estado = motor.exportarEstadoSubida();
            expect(huecoDeLaDoteDelRasgo(motor, hueco, hueco.opciones[2])?.pendiente.tipoPermitido).toBeNull();
            expect(motor.restaurarEstadoSubida(estado)).toBeTrue();

            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(reciclajeDelPlan(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 12, nivelClase: 10, grupo: 1 },
                quita: { especial: { id: 57, idExtra: 0 }, dote: null }, pone: { especial: { id: 2247, idExtra: 0 }, dote: null },
            });
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toContain([2247, 0]);
            expect(aptitudesDe(motor)).not.toContain([57, 0]);
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect(ficha.colecciones?.especiales).toContain({ idEspecial: 2247, idExtra: 0 });
            expect(ficha.niveles?.[9].elecciones?.map((e) => [e.tipo, e.idElemento])).toContain(['especial', 2247]);
            expect(ficha.niveles?.[9].elecciones?.map((e) => [e.tipo, e.idElemento])).not.toContain(['especial', 57]);
        });

        it('al crearlo, la dote adicional con el comodín «Cualquiera» deja elegir cualquier dote, también una de dos tipos', () => {
            const ESQUIVA = { ...dote(60, 'Esquiva'), Tipos: [{ Id: 1, Nombre: 'General', Usado: 1 }, { Id: 4, Nombre: 'Guerrero', Usado: 1 }] };
            const svc = crear(HUMANO, { Destreza: 13 });
            svc.setCatalogoDotes([...DOTES, ESQUIVA]);
            const [pendiente] = svc.registrarDotesPendientesPorEspeciales(PICARO.Desglose_niveles[9].Especiales.slice(3), 'Pícaro nivel 10');
            expect(pendiente.tipoPermitido).toBeNull();
            expect(svc.obtenerCandidatosDotePendiente(pendiente.id).find((c) => toInt(c.dote?.Id) === 60)?.restringidaPorTipo).toBeFalse();
            expect(svc.aplicarDotePendiente(pendiente.id, { idDote: 60, idExtra: 0, extra: '' })).toBeTrue();
            // Con el mismo texto sin la marca del comodín, sí es un tipo (el dato manda, no el texto).
            const [conTipo] = svc.registrarDotesPendientesPorEspeciales([{ ...PICARO.Desglose_niveles[9].Especiales[3], Extra_comodin: null }], 'Pícaro nivel 10');
            expect(conTipo.tipoPermitido).toBe('Cualquiera');
        });
    });

    describe('lo que su tabla da por la opción, también aptitudes y en cadena (el convocador divino; datos simulados)', () => {
        const SENDA_A = { Id: 2593, Nombre: 'Senda del esandy' };
        const SENDA_B = { Id: 2594, Nombre: 'Senda del uzurna' };
        const CONVOCADOR = clase({
            Id: 419, Nombre: 'Convocador divino', Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
            Desglose_niveles: [
                nivel(1, { Especiales: [filaEspecial(SENDA_A, 1, 18), filaEspecial(SENDA_B, 1, 1)] }),
                nivel(2, { Especiales: [filaEspecial({ Id: 2598, Nombre: 'Plegaria del deva astral' }, 2, 5, { Id_especial_requerido: 18 }),
                    filaEspecial({ Id: 2599, Nombre: 'Contrato del babau' }, 2, 6, { Id_especial_requerido: 1 })] }),
                nivel(3, { Especiales: [filaEspecial({ Id: 2700, Nombre: 'Plegaria mayor' }, 0, 7, { Id_especial_requerido: 5 }),
                    filaEspecial({ Id: 2701, Nombre: 'Contrato mayor' }, 0, 8, { Id_especial_requerido: 6 })] }),
            ],
        });

        it('al cambiar de senda, sus plegarias pasan a contratos en su nivel, también la que pide la plegaria', () => {
            const { guardado, motor } = crearYSubir(CONVOCADOR, 3, DOTES, { 1: { grupos: { 1: 'especial:0' } } });
            expect(aptitudesDe(motor)).toEqual(jasmine.arrayWithExactContents([[2593, 0], [2598, 0], [2700, 0]]));
            const huecos = rasgosParaReciclar(motor);
            expect(huecos.map((h) => [h.nivelClase, h.grupo, nombreDeLoQueTiene(h)])).toEqual([[1, 1, 'Senda del esandy']]);
            const [hueco] = huecos;
            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(plan.cambios.filter((c) => c.derivado).map((c) => [c.nivelClase, c.tipo, c.nombreQuita, c.nombrePone]))
                .toEqual([[2, 'especial', 'Plegaria del deva astral', 'Contrato del babau'], [3, 'especial', 'Plegaria mayor', 'Contrato mayor']]);
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toEqual(jasmine.arrayWithExactContents([[2594, 0], [2599, 0], [2701, 0]]));
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect((ficha.colecciones?.especiales ?? []).map((e) => e.idEspecial)).toEqual(jasmine.arrayWithExactContents([2594, 2599, 2701]));
            expect(ficha.niveles?.[2].elecciones).toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: 2701 }));
        });
    });

    describe('una aptitud con «Elegir» (el gran arcano del archimago)', () => {
        const GRAN_ARCANO = { Id: 107, Nombre: 'Gran arcano' };
        const ARCHIMAGO = clase({
            Id: 15, Nombre: 'Archimago', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
            Desglose_niveles: [1, 2].map((n) => nivel(n, {
                Especiales: [filaEspecial(GRAN_ARCANO, 0, n - 1, { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir' })],
            })),
        });
        const DETALLE = {
            Id: 107, Nombre: 'Gran arcano', Extras: [
                { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Orden: 0 }, { Id_extra: 201, Extra: 'Dominio de los elementos', Orden: 1 },
                { Id_extra: 202, Extra: 'Conjuro poderoso', Orden: 2 }, { Id_extra: 203, Extra: 'Maestría arcana', Orden: 3 },
            ],
        } as any;
        const elegido = (idExtra: number, extra: string): OpcionesDeNivel => ({ extras: { 'especial:0': { idExtra, extra } } });

        it('cambia el extra elegido por otro que no tenga, en el nivel de su hueco', () => {
            const { guardado, motor } = crearYSubir(ARCHIMAGO, 2, DOTES, { 1: elegido(201, 'Dominio de los elementos'), 2: elegido(202, 'Conjuro poderoso') });
            expect(aptitudesConElegir(motor)).toEqual([107]);
            expect(rasgosParaReciclar(motor)[0].motivo).toBe('No se han podido leer las opciones de Gran arcano.');
            const huecos = rasgosParaReciclar(motor, new Map([[107, DETALLE]]));
            expect(huecos.map((h) => [h.nivelClase, h.idEspecial, nombreDeLoQueTiene(h)]))
                .toEqual([[1, 107, 'Gran arcano (Dominio de los elementos)'], [2, 107, 'Gran arcano (Conjuro poderoso)']]);
            const [hueco] = huecos;
            expect(hueco.opciones.map((o) => nombreDeOpcion(o))).toEqual(['Gran arcano (Maestría arcana)']);

            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(reciclajeDelPlan(plan)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 15, nivelClase: 1, idEspecial: 107 },
                quita: { especial: { id: 107, idExtra: 201 }, dote: null }, pone: { especial: { id: 107, idExtra: 203 }, dote: null },
            });
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(aptitudesDe(motor)).toEqual(jasmine.arrayWithExactContents([[107, 202], [107, 203]]));
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect(ficha.colecciones?.especiales).toEqual(jasmine.arrayWithExactContents([{ idEspecial: 107, idExtra: 202, idClase: 15 }, { idEspecial: 107, idExtra: 203, idClase: 15 }]));
            expect(ficha.niveles?.[0].elecciones).toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: 107, idExtra: 203 }));
            expect(ficha.niveles?.[0].elecciones).not.toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: 107, idExtra: 201 }));
        });

        it('el Alcance arcano elegido dos veces no se ofrece una tercera (E2 de la revisión del máster de la 8x; Guía del DM, pág. 177)', () => {
            const ALCANCE = { Id_extra: 204, Extra: 'Alcance arcano', Orden: 4, Repetible: true, Veces_maximas: 2 };
            const conAlcance = { ...DETALLE, Extras: [...DETALLE.Extras, ALCANCE] };
            const alcance = (): OpcionesDeNivel => ({ extras: { 'especial:0': { idExtra: 204, extra: 'Alcance arcano' } } });
            const { motor } = crearYSubir(ARCHIMAGO, 2, DOTES, { 1: alcance(), 2: alcance() });
            // Está una vez en sus aptitudes, pero lo eligió en sus dos niveles.
            expect(aptitudesDe(motor).filter(([, x]) => x === 204).length).toBe(1);
            expect(motor.idsExtraDeAptitud(107, 15)).toEqual([204, 204]);
            expect(extrasElegiblesEspecial(conAlcance, motor.idsExtraDeAptitud(107, 15)).map((e) => e.nombre))
                .toEqual(['Dominio de los elementos', 'Conjuro poderoso', 'Maestría arcana']);
        });
    });

    describe('las reglas que atan el extra a otra aptitud, también al reciclar (C2 de la revisión del máster de la 8y)', () => {
        const SUSTITUCION = { Id: 500, Nombre: 'Sustitución de energía' };
        const ESPECIALIDAD = { Id: 310, Nombre: 'Especialidad elemental' };
        const TERRENO = { Id: 320, Nombre: 'Familiaridad con el terreno' };
        const PLANARIO = { Id: 321, Nombre: 'Familiaridad con el terreno planario' };
        const ACIDO = { Id: 401, Nombre: 'Ácido' };
        const FRIO = { Id: 402, Nombre: 'Frío' };
        const ELECTRICIDAD = { Id: 403, Nombre: 'Electricidad' };
        const FUEGO = { Id: 404, Nombre: 'Fuego' };
        const ELEGIR = { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Orden: 0 };
        const DETALLE_ESPECIALIDAD = {
            Id: 310, Nombre: 'Especialidad elemental', Energia_de_la_dote: SUSTITUCION, Extras: [ELEGIR,
                { Id_extra: 501, Extra: 'Aire', Orden: 1, Energia: ELECTRICIDAD }, { Id_extra: 502, Extra: 'Agua', Orden: 2, Energia: FRIO },
                { Id_extra: 503, Extra: 'Fuego', Orden: 3, Energia: FUEGO }, { Id_extra: 504, Extra: 'Tierra', Orden: 4, Energia: ACIDO }],
        } as any;
        const TERRENOS = [{ Id_extra: 601, Extra: 'Bosque', Orden: 1 }, { Id_extra: 602, Extra: 'Colinas', Orden: 2 }];
        const DETALLE_TERRENO = { Id: 320, Nombre: 'Familiaridad con el terreno', Extras: [ELEGIR, ...TERRENOS] } as any;
        const DETALLE_PLANARIO = {
            Id: 321, Nombre: 'Familiaridad con el terreno planario', Extras_compartidos_con: TERRENO, Extras: [ELEGIR, ...TERRENOS,
                { Id_extra: 611, Extra: 'Llameante (planario)', Orden: 9, Energia: FUEGO },
                { Id_extra: 612, Extra: 'Gélido (planario)', Orden: 11, Energia: FRIO }],
        } as any;
        const APTITUDES = new Map([[310, DETALLE_ESPECIALIDAD], [320, DETALLE_TERRENO], [321, DETALLE_PLANARIO]]);
        const elegir = (especial: Record<string, any>) => ({ Especiales: [filaEspecial(especial, 0, 1, { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir' })] });
        const conTabla = (raw: Record<string, any>, tabla: Array<Record<string, any>>) => clase({
            ...raw, Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
            Desglose_niveles: tabla.map((fila, i) => nivel(i + 1, fila)),
        });
        const ERUDITO = conTabla({ Id: 90, Nombre: 'Erudito elemental' }, [elegir(ESPECIALIDAD)]);
        const CAMINANTE = conTabla({ Id: 91, Nombre: 'Caminante del horizonte' }, [elegir(TERRENO), elegir(PLANARIO)]);
        const extra = (idExtra: number, nombre: string, energia?: { Id: number; Nombre: string; }): OpcionesDeNivel =>
            ({ extras: { 'especial:0': { idExtra, extra: nombre, ...(energia ? { energia } : {}) } } });

        function crearYGuardar(c: Clase, porNivel: OpcionesDeNivel[]) {
            const clases = [...CLASES, c];
            const svc = crear(HUMANO, { Carisma: 15 });
            svc.setCatalogoClases(clases);
            svc.setCatalogoDotes(DOTES);
            porNivel.forEach((opciones) => aplicarNivel(svc, c, 'Carisma', undefined, opciones));
            return subir(guardar(svc), HUMANO, clases, DOTES);
        }
        /** Su *Sustitución de energía*, con esas energías (la dote se elige en otro hueco: aquí basta con que la tenga). */
        function conSustitucion(motor: NuevoPersonajeService, ...energias: Array<{ Id: number; Nombre: string; }>) {
            energias.forEach((e) => motor.PersonajeCreacion.DotesContextuales.push({
                Dote: { Id: 500, Nombre: 'Sustitución de energía' }, Contexto: { Entidad: 'personaje', Id_extra: e.Id, Extra: e.Nombre, Origen: 'Nivel 1' },
            } as any));
        }

        it('un erudito elemental de fuego no recicla su especialidad a «Tierra» sin Sustitución de energía (ácido)', () => {
            const motor = crearYGuardar(ERUDITO, [extra(503, 'Fuego', FUEGO)]);
            conSustitucion(motor, FUEGO);
            const [hueco] = rasgosParaReciclar(motor, APTITUDES);
            expect(nombreDeLoQueTiene(hueco)).toBe('Especialidad elemental (Fuego)');
            expect(hueco.opciones).toEqual([]);
            expect(hueco.motivo).toBe('No hay otro extra que elegir en Especialidad elemental.');
        });

        it('con Sustitución de energía (ácido), sí, y la especialidad nueva trae su energía', () => {
            const motor = crearYGuardar(ERUDITO, [extra(503, 'Fuego', FUEGO)]);
            conSustitucion(motor, FUEGO, ACIDO);
            const [hueco] = rasgosParaReciclar(motor, APTITUDES);
            expect(hueco.opciones.map((o) => [o.especial?.extra, o.especial?.energia])).toEqual([['Tierra', ACIDO]]);
            const pone = hueco.opciones[0];
            const plan: PlanRasgo = { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            const especialidad = motor.PersonajeCreacion.Claseas.find((e) => toInt(e.Id) === 310);
            expect([toInt(especialidad?.Id_extra), especialidad?.Energia]).toEqual([504, ACIDO]);
        });

        it('la Sustitución de energía que ata su especialidad no se recicla; con otra igual, sí', () => {
            const motor = crearYGuardar(ERUDITO, [extra(503, 'Fuego', FUEGO)]);
            conSustitucion(motor, FUEGO, ACIDO);
            const rasgos = rasgosParaReciclar(motor, APTITUDES);
            expect(rasgos[0].energiaDeLaDote).toBe(500);
            const motivos = (idExtra: number) => dotesParaReciclar(motor, rasgos).find((d) => d.idDote === 500 && d.idExtra === idExtra)?.motivo ?? null;
            expect(motivos(404)).toBe('La necesita Especialidad elemental (Fuego; erudito elemental, nivel 1): su energía tiene que ser una de las de Sustitución de energía.');
            expect(motivos(401)).not.toContain('La necesita Especialidad elemental');
        });

        it('un caminante del horizonte no recicla su terreno planario a uno que ya tiene («Bosque»)', () => {
            const motor = crearYGuardar(CAMINANTE, [extra(601, 'Bosque'), extra(611, 'Llameante (planario)', FUEGO)]);
            const huecos = rasgosParaReciclar(motor, APTITUDES);
            expect(huecos.map((h) => nombreDeLoQueTiene(h))).toEqual(['Familiaridad con el terreno (Bosque)', 'Familiaridad con el terreno planario (Llameante (planario))']);
            expect(huecos[1].opciones.map((o) => [o.especial?.extra, o.especial?.energia ?? null]))
                .toEqual([['Colinas', null], ['Gélido (planario)', FRIO]]);
        });

        describe('el terreno que mejoró la familiaridad mejorada (C1 de la revisión del máster de la 8z)', () => {
            const MEJORADA = { Id: 322, Nombre: 'Familiaridad con el terreno mejorada' };
            const DETALLE_MEJORADA = { ...MEJORADA, Extras_de: [TERRENO, PLANARIO], Extras: [ELEGIR, ...TERRENOS] } as any;
            // Con un tercer terreno, para que la familiaridad tenga a qué cambiar.
            const CON_DESIERTO = { ...DETALLE_TERRENO, Extras: [...DETALLE_TERRENO.Extras, { Id_extra: 603, Extra: 'Desierto', Orden: 3 }] };
            const CON_MEJORADA = new Map([...APTITUDES, [320, CON_DESIERTO], [322, DETALLE_MEJORADA]]);
            const EPICO = conTabla({ Id: 92, Nombre: 'Caminante del horizonte épico' }, [elegir(TERRENO), elegir(TERRENO), elegir(MEJORADA)]);

            it('no se recicla mientras la mejorada lo use, con su motivo; otro terreno de la familiaridad, sí', () => {
                const motor = crearYGuardar(EPICO, [extra(601, 'Bosque'), extra(602, 'Colinas'), extra(601, 'Bosque')]);
                const huecos = rasgosParaReciclar(motor, CON_MEJORADA);
                expect(huecos.map((h) => nombreDeLoQueTiene(h))).toEqual([
                    'Familiaridad con el terreno (Bosque)', 'Familiaridad con el terreno (Colinas)', 'Familiaridad con el terreno mejorada (Bosque)']);
                expect(huecos[0].motivo).toBe('Lo necesita Familiaridad con el terreno mejorada (Bosque; caminante del horizonte épico, nivel 3): '
                    + 'su extra tiene que ser uno de los ya elegidos con Familiaridad con el terreno.');
                expect(huecos[1].motivo ?? '').not.toContain('Lo necesita');
            });
        });

        it('la sesión cuenta los moldeados de su formación guardada en sus resistencias, como la creación (E6)', () => {
            const svc = crear(HUMANO, { Carisma: 15 });
            svc.setCatalogoClases(CLASES);
            svc.setCatalogoDotes(DOTES);
            aplicarNivel(svc, GUERRERO, 'Carisma');
            const guardado = guardar(svc);
            const yelmo = { Id: 293, Nombre: 'Yelmo de escarcha', Resistencias_energia: [
                { Id_tipo: 402, Tipo: 'Frío', Valor_base: 0, Por_esencia: 5, Id_actitud: null, Actitud: null }] } as any;
            const motorCon = (entrada: PersonajeCreateRequestDto) => {
                const motor = catalogos(new NuevoPersonajeService());
                motor.setCatalogoClases(CLASES);
                motor.setCatalogoDotes(DOTES);
                motor.setCatalogoFusiones([yelmo]);
                motor.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada, raza: HUMANO });
                return motor;
            };
            const frio = (motor: NuevoPersonajeService) => (motor.PersonajeCreacion.ResistenciasEnergia ?? []).find((r) => r.idTipo === 402);
            expect(frio(motorCon(guardado.entrada))).toBeUndefined();
            const conFormacion: PersonajeCreateRequestDto = {
                ...guardado.entrada, incarnum: { fusiones: [{ idFusion: 293, idClase: 7, idChakra: 35, esencia: 2 }], receptaculos: [] },
            };
            const motor = motorCon(conFormacion);
            expect([frio(motor)?.total, frio(motor)?.origenes.map((o) => o.origen)]).toEqual([10, ['Yelmo de escarcha (esencia 2)']]);
        });
    });

    describe('las energías elegidas con su clase (C1, E1 y E7 de la revisión del máster de la 8x; El arcano completo, pág. 8; El divino completo, pág. 8)', () => {
        const RESISTENCIA = { Id: 300, Nombre: 'Resistencia a la energía' };
        const ENERGIAS = [[401, 'Ácido'], [402, 'Frío'], [403, 'Electricidad'], [404, 'Fuego'], [405, 'Sónico']] as const;
        const DETALLE = {
            Id: 300, Nombre: 'Resistencia a la energía', Extras: [
                { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Orden: 0 },
                ...ENERGIAS.map(([id, nombre], i) => ({ Id_extra: id, Extra: nombre, Orden: i + 1 })),
            ],
        } as any;
        const APTITUDES = new Map([[300, DETALLE]]);
        const elegirEn = (n: number, elecciones = 1) => (m: number) => m === n
            ? { Especiales: [filaEspecial(RESISTENCIA, 0, 1, { Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Elecciones: elecciones })] } : {};
        const conTabla = (raw: Record<string, any>, niveles: number, tabla: (n: number) => Record<string, any>) => clase({
            ...raw, Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
            Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
            Desglose_niveles: Array.from({ length: niveles }, (_, i) => nivel(i + 1, tabla(i + 1))),
        });
        // Datos simulados con sus niveles: la energía del brujo arcano, dos a 10; la del alma predilecta, una a 5.
        const BRUJO = conTabla({ Id: 81, Nombre: 'Brujo arcano' }, 10, elegirEn(10, 2));
        const ALMA = conTabla({ Id: 82, Nombre: 'Alma predilecta' }, 5, elegirEn(5));
        const energia = (id: number) => ({ idExtra: id, extra: ENERGIAS.find(([x]) => x === id)![1] });
        const conLasDos = (a: number, b: number): OpcionesDeNivel => ({ extras: { 'especial:0': energia(a), 'especial:0#2': energia(b) } });
        const conUna = (a: number): OpcionesDeNivel => ({ extras: { 'especial:0': energia(a) } });
        const energiasDe = (motor: NuevoPersonajeService) => motor.PersonajeCreacion.Claseas
            .filter((e) => toInt(e.Id) === 300).map((e) => [toInt(e.Id_extra), toInt(e.Id_clase)]);

        /** Las clases en orden (`[clase, niveles, lo que elige en cada nivel]`), guardado y listo para subir. */
        function crearConClases(...tramos: Array<[Clase, number, Record<number, OpcionesDeNivel>]>) {
            const clases = [...CLASES, BRUJO, ALMA];
            const svc = crear(HUMANO, { Carisma: 15 });
            svc.setCatalogoClases(clases);
            svc.setCatalogoDotes(DOTES);
            tramos.forEach(([c, niveles, porNivel]) => {
                for (let n = 1; n <= niveles; n++)
                    aplicarNivel(svc, c, 'Carisma', undefined, porNivel[n] ?? {});
            });
            const guardado = guardar(svc);
            return { guardado, motor: subir(guardado, HUMANO, clases, DOTES) };
        }
        const planDe = (motor: NuevoPersonajeService, hueco: HuecoDeRasgo, extra: string): PlanRasgo => {
            const pone = hueco.opciones.find((o) => o.especial?.extra === extra)!;
            return { tipo: 'rasgo', hueco, pone, doteElegida: null, cambios: cambiosDelRasgo(motor, hueco, pone) };
        };

        it('el brujo arcano 10 y alma predilecta 5 recicla la energía del alma y conserva las dos del brujo (C1)', () => {
            const { guardado, motor } = crearConClases([BRUJO, 10, { 10: conLasDos(402, 401) }], [ALMA, 5, { 5: conUna(404) }]);
            expect(energiasDe(motor)).toEqual([[402, 81], [401, 81], [404, 82]]);
            const huecos = rasgosParaReciclar(motor, APTITUDES);
            expect(huecos.map((h) => [h.clase, h.nivelClase, nombreDeLoQueTiene(h), h.claseDeLaEleccion])).toEqual([
                ['Brujo arcano', 10, 'Resistencia a la energía (Frío)', 81],
                ['Brujo arcano', 10, 'Resistencia a la energía (Ácido)', 81],
                ['Alma predilecta', 5, 'Resistencia a la energía (Fuego)', 82],
            ]);
            // El alma no ofrece su fuego, pero sí el frío y el ácido, que son del brujo (E1).
            const hueco = huecos[2];
            expect(hueco.opciones.map((o) => o.especial?.extra)).toEqual(['Ácido', 'Frío', 'Electricidad', 'Sónico']);

            const plan = planDe(motor, hueco, 'Sónico');
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(energiasDe(motor)).toEqual(jasmine.arrayWithExactContents([[402, 81], [401, 81], [405, 82]]));
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect((ficha.colecciones?.especiales ?? []).filter((e) => e.idEspecial === 300)).toEqual(jasmine.arrayWithExactContents([
                { idEspecial: 300, idExtra: 402, idClase: 81 }, { idEspecial: 300, idExtra: 401, idClase: 81 }, { idEspecial: 300, idExtra: 405, idClase: 82 },
            ]));
        });

        it('un brujo arcano solo recicla su segunda energía, sin la primera entre las opciones (C1)', () => {
            const { guardado, motor } = crearConClases([BRUJO, 10, { 10: conLasDos(402, 401) }]);
            const huecos = rasgosParaReciclar(motor, APTITUDES);
            expect(huecos.map((h) => nombreDeLoQueTiene(h))).toEqual(['Resistencia a la energía (Frío)', 'Resistencia a la energía (Ácido)']);
            const segunda = huecos[1];
            expect(segunda.opciones.map((o) => o.especial?.extra)).toEqual(['Electricidad', 'Fuego', 'Sónico']);

            const plan = planDe(motor, segunda, 'Fuego');
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(energiasDe(motor)).toEqual(jasmine.arrayWithExactContents([[402, 81], [404, 81]]));
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan });
            expect((ficha.colecciones?.especiales ?? []).filter((e) => e.idEspecial === 300)).toEqual(jasmine.arrayWithExactContents([
                { idEspecial: 300, idExtra: 402, idClase: 81 }, { idEspecial: 300, idExtra: 404, idClase: 81 },
            ]));
        });

        it('el alma predilecta 5 puede elegir la energía que ya eligió el brujo arcano, y el brujo la que ya tiene el alma (E1)', () => {
            const { motor } = crearConClases([ALMA, 5, { 5: conUna(404) }]);
            // El brujo no cuenta la del alma: elige dos de las cinco, fuego también.
            expect(motor.idsExtraDeAptitud(300, 81)).toEqual([]);
            expect(motor.idsExtraDeAptitud(300, 82)).toEqual([404]);
            expect(extrasElegiblesEspecial(DETALLE, motor.idsExtraDeAptitud(300, 81)).length).toBe(5);
            const { motor: conLasDosClases } = crearConClases([ALMA, 5, { 5: conUna(404) }], [BRUJO, 10, { 10: conLasDos(404, 402) }]);
            expect(energiasDe(conLasDosClases)).toEqual([[404, 82], [404, 81], [402, 81]]);
        });

        it('el personaje épico de la revisión (alma predilecta 15 y erudito elemental 1) puede tomar el nivel 10 del brujo arcano (E1)', () => {
            const svc = crear(HUMANO, { Carisma: 15 });
            // Sus aptitudes, como las guarda: las tres del alma (5, 10 y 15) y la del erudito, cada una con su clase.
            svc.PersonajeCreacion.Claseas = [[401, 82], [402, 82], [403, 82], [404, 83]].map(([idExtra, idClase]) => ({
                Id: 300, Id_extra: idExtra, Nombre: 'Resistencia a la energía', Extra: energia(idExtra).extra, Id_clase: idClase,
            })) as any;
            expect(extrasElegiblesEspecial(DETALLE, svc.idsExtraDeAptitud(300, 81)).map((e) => e.nombre))
                .toEqual(['Ácido', 'Frío', 'Electricidad', 'Fuego', 'Sónico']);
            expect(extrasElegiblesEspecial(DETALLE, svc.idsExtraDeAptitud(300, 82)).map((e) => e.nombre)).toEqual(['Fuego', 'Sónico']);
            // Sin clase (la llamada de antes), las cuatro cuentan y solo quedaba una: «No se puede aplicar la clase».
            expect(extrasElegiblesEspecial(DETALLE, svc.idsExtraDeAptitud(300)).map((e) => e.nombre)).toEqual(['Sónico']);
        });

        it('el selector dice cuál de las dos elige el brujo arcano (E3)', () => {
            const { motor } = crearConClases([BRUJO, 9, {}]);
            const pendientes = motor.obtenerEspecialesExtraPendientesSiguienteNivelClase(BRUJO);
            expect(pendientes.map((p) => [p.clave, p.idClase, tituloDeLaEleccion(p)])).toEqual([
                ['especial:0', 81, 'Resistencia a la energía (1 de 2)'], ['especial:0#2', 81, 'Resistencia a la energía (2 de 2)'],
            ]);
        });

        it('al perder el único nivel del erudito elemental se va su energía, aunque el alma predilecta eligiera la misma (E7)', () => {
            const ERUDITO = conTabla({ Id: 83, Nombre: 'Erudito elemental' }, 1, elegirEn(1));
            const clases = [...CLASES, ALMA, ERUDITO];
            const svc = crear(HUMANO, { Carisma: 15 });
            svc.setCatalogoClases(clases);
            svc.setCatalogoDotes(DOTES);
            for (let n = 1; n <= 5; n++)
                aplicarNivel(svc, ALMA, 'Carisma', undefined, n === 5 ? conUna(404) : {});
            aplicarNivel(svc, ERUDITO, 'Carisma', undefined, conUna(404));
            const guardado = guardar(svc);
            expect((guardado.entrada.colecciones?.especiales ?? []).filter((e) => e.idEspecial === 300))
                .toEqual([{ idEspecial: 300, idExtra: 404, idClase: 82 }, { idEspecial: 300, idExtra: 404, idClase: 83 }]);

            const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice: 5, clase: ERUDITO, caras: 8, dgsAntes: 6 });
            expect(sinElNivel.ficha.colecciones?.clases?.map((c) => c.idClase)).not.toContain(83);
            // Ninguna aptitud se queda con la clase que ya no tiene (la API la rechazaría con `400 dato_no_valido`).
            expect((sinElNivel.ficha.colecciones?.especiales ?? []).filter((e) => e.idEspecial === 300))
                .toEqual([{ idEspecial: 300, idExtra: 404, idClase: 82 }]);
        });
    });
});

describe('El reciclaje de un dominio y de la escuela del mago (R3, segunda tanda; Manual del jugador II, pág. 195)', () => {
    const HUMANO = crearRaza('Humano');
    const pide = (id: number, nombre: string) => ({ dote: [{ Id_dote_prerrequisito: id, Dote_prerrequisito: nombre, Opcional: 0, Frase: nombre }] });
    const cuerpo = (motor: NuevoPersonajeService, catalogos: Record<string, Array<{ id: number; nombre: string; }>> = {}) =>
        new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
            { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje,
            { idAlineamiento: 1, idGenero: 1, idDeidad: KORD.Id, catalogos: { clases: [...CLASES, CLERIGO].map((c) => ({ id: c.Id, nombre: c.Nombre })), ...catalogos } } as any);

    // Los dominios, como los da `GET /dominios`: su poder, sus dotes, sus habilidades de clase, sus aptitudes y los
    // alineamientos que los pueden elegir (los de alineamiento; MJ, págs. 32-33).
    const NADAR = { Id_habilidad: 4, Nombre: 'Nadar', Id_caracteristica: 1, Caracteristica: 'Fuerza', Descripcion: '', Soporta_extra: false, Entrenada: false, Extras: [] };
    const COMPETENCIA = dote(60, 'Competencia con arma marcial');
    const SOLDADO = { ...dote(61, 'Dote de soldado'), Prerrequisitos: pide(60, 'Competencia con arma marcial') };
    const dominio = (id: number, nombre: string, datos: Record<string, any> = {}) => ({
        Id: id, Nombre: nombre, Oficial: true, Poder: `El poder de ${nombre.toLowerCase()}`, Alineamientos: [], Dotes: [], Habilidades_claseas: [],
        Especiales: [], ...datos,
    });
    const AGUA = dominio(1, 'Agua', { Habilidades_claseas: [{ Id_habilidad: 4, Habilidad: 'Nadar', Id_extra: -1, Extra: null }] });
    const FUEGO = dominio(2, 'Fuego', { Especiales: [{ Id: 300, Nombre: 'Expulsar criaturas de agua' }] });
    const GUERRA = dominio(3, 'Guerra', {
        Dotes: [{ Id: 60, Nombre: 'Competencia con arma marcial', Id_extra: null, Extra: null, Extra_arma_deidad: false, Solo_sin_competencia: false }],
    });
    const BIEN = dominio(4, 'Bien', { Alineamientos: [{ Id: 1, Nombre: 'Legal bueno' }, { Id: 2, Nombre: 'Neutral bueno' }] });
    const MAL = dominio(5, 'Mal', { Alineamientos: [{ Id: 7, Nombre: 'Legal maligno' }] });
    const SOL = dominio(6, 'Sol');
    const DOMINIOS = [AGUA, FUEGO, GUERRA, BIEN, MAL, SOL];
    // Los de su deidad (`deidades_dominios`): Sol no es de los suyos.
    const KORD = { Id: 20, Nombre: 'Kord', Oficial: true, Arma: { Id: 0, Nombre: '' }, Dominios: [AGUA, FUEGO, GUERRA, BIEN, MAL].map((d) => ({ Id: d.Id, Nombre: d.Nombre, Oficial: true })) };
    const deDominio = (id: number, nombre: string, d: { Id: number; Nombre: string; }, nivelConjuro: number) => ({
        ...conjuro(id, nombre, 99, 'Ninguna', nivelConjuro), Arcano: false, Divino: true, Nivel_clase: [],
        Nivel_dominio: [{ Id_dominio: d.Id, Dominio: d.Nombre, Nivel: nivelConjuro, Espontaneo: false }],
    } as unknown as Conjuro);
    const CONJUROS_DE_DOMINIO = [deDominio(401, 'Nube brumosa', AGUA, 1), deDominio(402, 'Manos ardientes', FUEGO, 1), deDominio(403, 'Arma mágica', GUERRA, 1)];
    const CLERIGO = clase({
        Id: 2, Nombre: 'Clérigo', Tipo_dado: { Id: 3, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Conjuros: { Divinos: true, Dominio: true, Dominio_cantidad: 2 },
        Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] }, Desglose_niveles: [1, 2, 3].map((n) => nivel(n)),
    });
    const CATALOGOS = { dominios: DOMINIOS.map((d) => ({ id: d.Id, nombre: d.Nombre })) };

    function preparar(svc: NuevoPersonajeService): NuevoPersonajeService {
        svc.setCatalogoHabilidades([...HABILIDADES, NADAR] as any);
        svc.setCatalogoClases([...CLASES, CLERIGO]);
        svc.setCatalogoDotes([...DOTES, COMPETENCIA, SOLDADO]);
        svc.setCatalogoConjuros([...CONJUROS, ...CONJUROS_DE_DOMINIO]);
        svc.setCatalogoDominios(DOMINIOS as any);
        svc.setCatalogoDeidades([KORD] as any);
        return svc;
    }

    /** Un clérigo humano legal bueno con esos dominios a 1.er nivel, creado nivel a nivel y preparado para subir. */
    function clerigo(niveles: number, dominios: number[], deidad = 'Kord') {
        const svc = preparar(crear(HUMANO, { Sabiduria: 15 }));
        svc.PersonajeCreacion.Deidad = deidad;
        svc.PersonajeCreacion.Alineamiento = 'Legal bueno';
        for (let n = 1; n <= niveles; n++)
            aplicarNivel(svc, CLERIGO, 'Sabiduria', undefined, n === 1 ? { dominios } : {});
        const guardado = guardar(svc, CATALOGOS, deidad ? KORD.Id : 0);
        const motor = preparar(catalogos(new NuevoPersonajeService()));
        motor.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO });
        return { guardado, motor };
    }

    describe('un dominio del clérigo (MJ, págs. 32-33)', () => {
        it('el clérigo de Kord cambia Guerra por Fuego: sus opciones son las de su deidad que no tiene, y lo que da cada uno cambia solo', () => {
            const { guardado, motor } = clerigo(2, [1, 3]);
            expect(guardado.entrada.colecciones?.dominios?.map((d) => d.idDominio)).toEqual([1, 3]);
            const huecos = dominiosParaReciclar(motor, guardado.entrada, 2, true);
            expect(huecos.map((h) => [h.idClase, h.tiene.nombre, h.deidad])).toEqual([[2, 'Agua', 'Kord'], [2, 'Guerra', 'Kord']]);
            const guerra = huecos[1];
            // Ni Sol (no es de Kord) ni Mal (de alineamiento, y no es el suyo); Agua ya la tiene.
            expect(guerra.opciones.map((o) => [o.nombre, o.motivo])).toEqual([['Bien', null], ['Fuego', null]]);
            expect(guerra.motivo).toBeNull();

            const plan = planDelDominio(motor, guerra, guerra.opciones[1])!;
            expect(plan.derivados).toEqual([
                { que: 'Poder concedido', antes: 'El poder de guerra', ahora: 'El poder de fuego' },
                { que: 'Dotes del dominio', antes: 'Competencia con arma marcial', ahora: '—' },
                { que: 'Aptitudes del dominio', antes: '—', ahora: 'Expulsar criaturas de agua' },
                { que: 'Conjuros de dominio', antes: 'Arma mágica (1)', ahora: 'Manos ardientes (1)' },
            ]);
            // El plan se hace en el motor y lo deja como estaba.
            expect(motor.PersonajeCreacion.Dominios.map((d) => d.Nombre)).toEqual(['Agua', 'Guerra']);
            expect(reciclajeDelPlan(plan)).toEqual({ tipo: 'rasgo', hueco: { idClase: 2, dominio: true }, quita: { dominio: 3 }, pone: { dominio: 2 } });
            expect(filasDelReciclaje(plan)[0]).toEqual(jasmine.objectContaining({ que: 'Reciclaje: dominio', antes: 'Guerra', ahora: 'Fuego' }));
            expect(filasDelReciclaje(plan).map((f) => f.que)).toContain('Reciclaje: conjuros de dominio');
            expect(aptitudesDelReciclaje(plan)).toEqual([{ nombre: 'Expulsar criaturas de agua', extra: '' }]);

            const antes = cuerpo(motor, CATALOGOS);
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            const pj = motor.PersonajeCreacion;
            expect(pj.Dominios.map((d) => d.Nombre)).toEqual(['Agua', 'Fuego']);
            expect(pj.DotesContextuales.some((d) => toInt(d.Dote?.Id) === 60)).toBeFalse();
            expect(pj.Claseas.map((e) => toInt(e.Id))).toContain(300);
            expect(motor.getOrdenNiveles()[0].elecciones.filter((e) => e.tipo === 'dominio').map((e) => toInt(e.idElemento))).toEqual([1, 2]);

            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan, motor: { antes, despues: cuerpo(motor, CATALOGOS) } });
            expect(ficha.colecciones?.dominios?.map((d) => d.idDominio)).toEqual([1, 2]);
            expect(ficha.colecciones?.dotes?.some((d) => d.idDote === 60)).toBeFalse();
            expect(ficha.colecciones?.especiales?.map((e) => e.idEspecial)).toContain(300);
            expect(ficha.niveles?.[0].elecciones?.filter((e) => e.tipo === 'dominio').map((e) => e.idElemento)).toEqual([1, 2]);
            expect(ficha.niveles?.length).toBe(guardado.entrada.niveles?.length);
        });

        it('sin deidad, cualquier dominio que no tenga (también Sol), y uno de alineamiento solo si es el suyo', () => {
            const { guardado, motor } = clerigo(1, [1, 3], '');
            const [agua] = dominiosParaReciclar(motor, guardado.entrada, 1, true);
            expect(agua.deidad).toBeNull();
            expect(agua.opciones.map((o) => o.nombre)).toEqual(['Bien', 'Fuego', 'Sol']);
        });

        it('los rangos comprados como de clase por Agua: si pasan del tope de una transclásea, no cambia de dominio', () => {
            const { guardado, motor } = clerigo(2, [1, 3]);
            const nadar = motor.PersonajeCreacion.Habilidades.find((h) => toInt(h.Id) === 4)!;
            expect(nadar.Clasea).toBeTrue();
            expect(toNumber(nadar.Rangos)).toBe(5);
            const [agua] = dominiosParaReciclar(motor, guardado.entrada, 2, true);
            expect(agua.opciones.map((o) => o.motivo)).toEqual([
                'Con Bien, Nadar dejaría de ser de clase y tiene más de 2 rangos, el tope de una transclásea a su nivel (2).',
                'Con Fuego, Nadar dejaría de ser de clase y tiene más de 2 rangos, el tope de una transclásea a su nivel (2).',
            ]);
            expect(agua.motivo).toBe(agua.opciones[0].motivo);
            // Con 2 rangos, sí: se quedan, ya como transcláseos.
            motor.PersonajeCreacion.Habilidades.find((h) => toInt(h.Id) === 4)!.Rangos = 2;
            const [otra] = dominiosParaReciclar(motor, guardado.entrada, 2, true);
            expect(otra.motivo).toBeNull();
            const plan = planDelDominio(motor, otra, otra.opciones[1])!;
            const antes = cuerpo(motor, CATALOGOS);
            expect(aplicarReciclajeAlMotor(motor, plan)).toBeTrue();
            expect(motor.PersonajeCreacion.Habilidades.find((h) => toInt(h.Id) === 4)?.Clasea).toBeFalse();
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan), { rasgo: plan, motor: { antes, despues: cuerpo(motor, CATALOGOS) } });
            const enLaFicha = ficha.colecciones?.habilidades?.base?.find((h) => h.idHabilidad === 4);
            expect(enLaFicha?.clasea).toBeFalse();
            expect(enLaFicha?.rangos).toBe(guardado.entrada.colecciones?.habilidades?.base?.find((h) => h.idHabilidad === 4)?.rangos);
        });

        it('si lo que eligió después pide una dote de su poder, no lo cambia; el motor se queda como estaba', () => {
            const { guardado, motor } = clerigo(2, [1, 3]);
            motor.PersonajeCreacion.DotesContextuales.push({
                Dote: SOLDADO, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
            } as any);
            const guerra = dominiosParaReciclar(motor, guardado.entrada, 2, true)[1];
            expect(guerra.motivo).toBe('Lo necesita lo que tiene: Dote de soldado (No cumple: Competencia con arma marcial).');
            expect(motor.PersonajeCreacion.Dominios.map((d) => d.Nombre)).toEqual(['Agua', 'Guerra']);
            expect(motor.PersonajeCreacion.DotesContextuales.some((d) => toInt(d.Dote?.Id) === 60)).toBeTrue();
        });

        it('el clérigo planario (un nivel de sustitución que quita los dominios): deja Agua y Guerra con su poder y gana el planario de su alineamiento', () => {
            const CELESTIA = dominio(7, 'Celestia', { Alineamientos: [{ Id: 1, Nombre: 'Legal bueno' }] });
            const BAATOR = dominio(8, 'Baator', { Alineamientos: [{ Id: 3, Nombre: 'Legal maligno' }] });
            const PLANARIO = conSustituciones(CLERIGO, [{
                Id: 902, Nivel: 2, Quita: [quitaDeSustitucion('dominios')], Dominios: [{ Id: 7, Nombre: 'Celestia' }, { Id: 8, Nombre: 'Baator' }],
            }]);
            const { motor } = clerigo(1, [1, 3]);
            motor.setCatalogoClases([...CLASES, PLANARIO]);
            motor.setCatalogoDominios([...DOMINIOS, CELESTIA, BAATOR] as any);
            expect(motor.elegirSustitucionSiguienteNivel(PLANARIO, 902)).toBeTrue();
            // Solo el de su alineamiento (legal bueno), sin mirar su deidad: se pone solo.
            expect(motor.obtenerDominiosPendientesSiguienteNivelClase(PLANARIO)).toEqual({ cantidad: 1, opciones: [{ id: 7, nombre: 'Celestia', oficial: true }] });
            aplicarNivel(motor, PLANARIO);
            const pj = motor.PersonajeCreacion;
            expect(pj.Dominios.map((d) => d.Nombre)).toEqual(['Celestia']);
            expect(pj.DotesContextuales.some((d) => toInt(d.Dote?.Id) === 60)).withContext('la dote de Guerra').toBeFalse();
            expect(!!pj.Habilidades.find((h) => toInt(h.Id) === 4)?.Clasea).withContext('Nadar, de Agua').toBeFalse();
            // Los de 1.er nivel se quedan en su registro (los eligió entonces); el nuevo, en el 2.º.
            const dominiosDelNivel = (i: number) => motor.getOrdenNiveles()[i].elecciones.filter((e) => e.tipo === 'dominio').map((e) => toInt(e.idElemento));
            expect([dominiosDelNivel(0), dominiosDelNivel(1)]).toEqual([[1, 3], [7]]);
            // El nivel ya no avisa de nada sin aplicar.
            expect(motor.opcionesDeSustitucionSiguienteNivel(PLANARIO)).toEqual([]);
        });

        it('el planario sin dominios entre los que elegir (sin ninguno, o ninguno de su alineamiento): no se puede tomar y conserva los suyos', () => {
            const BAATOR = dominio(8, 'Baator', { Alineamientos: [{ Id: 3, Nombre: 'Legal maligno' }] });
            const conDominios = (dominios: { Id: number; Nombre: string; }[]) => conSustituciones(CLERIGO, [{
                Id: 902, Nivel: 2, Quita: [quitaDeSustitucion('dominios')], Dominios: dominios,
            }]);
            [conDominios([]), conDominios([{ Id: 8, Nombre: 'Baator' }])].forEach((planario, i) => {
                const { motor } = clerigo(1, [1, 3]);
                motor.setCatalogoClases([...CLASES, planario]);
                motor.setCatalogoDominios([...DOMINIOS, BAATOR] as any);
                const [opcion] = motor.opcionesDeSustitucionSiguienteNivel(planario);
                expect(opcion.cumple).withContext(`caso ${i}`).toBeFalse();
                expect(opcion.motivos).toContain(`No cumple: ${MOTIVO_SUSTITUCION_SIN_DOMINIOS}`);
                expect(motor.elegirSustitucionSiguienteNivel(planario, 902)).toBeFalse();
                aplicarNivel(motor, planario);
                expect(motor.PersonajeCreacion.Dominios.map((d) => d.Nombre)).withContext(`caso ${i}`).toEqual(['Agua', 'Guerra']);
                expect(motor.PersonajeCreacion.DotesContextuales.some((d) => toInt(d.Dote?.Id) === 60)).withContext('la dote de Guerra').toBeTrue();
            });
        });

        it('el planario en una ficha sin registro de sus dominios: deja los dos del clérigo y conserva el de otra clase', () => {
            const CELESTIA = dominio(7, 'Celestia', { Alineamientos: [{ Id: 1, Nombre: 'Legal bueno' }] });
            const PLANARIO = conSustituciones(CLERIGO, [{
                Id: 902, Nivel: 2, Quita: [quitaDeSustitucion('dominios')], Dominios: [{ Id: 7, Nombre: 'Celestia' }],
            }]);
            const { motor } = clerigo(1, [1, 3]);
            motor.setCatalogoClases([...CLASES, PLANARIO]);
            motor.setCatalogoDominios([...DOMINIOS, CELESTIA] as any);
            // Sin las elecciones de sus dominios, y con Sol de otra clase (un dominio adicional que no es del clérigo).
            motor.PersonajeCreacion.Orden_niveles!.forEach((n) => n.elecciones = (n.elecciones ?? []).filter((e) => e.tipo !== 'dominio'));
            motor.PersonajeCreacion.Dominios.push({ Id: 6, Nombre: 'Sol' });
            expect(motor.elegirSustitucionSiguienteNivel(PLANARIO, 902)).toBeTrue();
            aplicarNivel(motor, PLANARIO);
            expect(motor.PersonajeCreacion.Dominios.map((d) => d.Nombre)).toEqual(['Sol', 'Celestia']);
        });
    });

    describe('la escuela del mago: la especialización y las prohibidas, como un solo rasgo (MJ, pág. 48)', () => {
        const escuela = (id: number, nombre: string, datos: Record<string, any> = {}) => ({
            Id: id, Nombre: nombre, Nombre_especial: `${nombre} (especialista)`, Prohibible: true, Especializable: true, Prohibidas_al_especializarse: 2,
            Oficial: true, ...datos,
        });
        // Como `escuelas_conjuros`: la adivinación prohíbe una y no se puede prohibir; la universal no se elige.
        const ESCUELAS = [
            escuela(1, 'Abjuración'), escuela(2, 'Adivinación', { Prohibible: false, Prohibidas_al_especializarse: 1 }), escuela(3, 'Conjuración'),
            escuela(4, 'Encantamiento'), escuela(5, 'Evocación'), escuela(6, 'Ilusión'), escuela(7, 'Nigromancia'), escuela(8, 'Transmutación'),
            escuela(9, 'Universal', { Prohibible: false, Especializable: false, Prohibidas_al_especializarse: 0 }),
            escuela(10, 'Cualquiera', { Prohibible: false, Especializable: false, Prohibidas_al_especializarse: 0 }),
        ] as any[];
        const TOQUE = { ...conjuro(131, 'Toque helado', 9, 'Mago', 1), Escuela: { Id: 7, Nombre: 'Nigromancia' } } as unknown as Conjuro;
        const NIGROMANTE = { ...dote(95, 'Dote nigromante'), Prerrequisitos: { conjuros_escuela: [{ Id_escuela: 7, Escuela: 'Nigromancia', Cantidad: 1, Opcional: 0 }] } };
        const especialista = (id: number, prohibidas: number[]) => ({ especializar: true, escuelaEspecialistaId: id, escuelasProhibidasIds: prohibidas });
        const generalista = { especializar: false, escuelaEspecialistaId: null, escuelasProhibidasIds: [] };

        /** Un mago humano 2 con esa especialización a 1.er nivel, preparado para subir, con Toque helado en su libro. */
        function mago(seleccion: { especializar: boolean; escuelaEspecialistaId: number | null; escuelasProhibidasIds: number[]; }) {
            const svc = crear(HUMANO, { Inteligencia: 15 });
            svc.setCatalogoDotes([...DOTES, NIGROMANTE]);
            aplicarNivel(svc, MAGO, 'Inteligencia');
            expect(svc.aplicarEspecialidadMagicaClase(MAGO, 1, { arcana: seleccion }, ESCUELAS, []).aplicado).toBeTrue();
            aplicarNivel(svc, MAGO, 'Inteligencia');
            const guardado = guardar(svc, { escuelas: ESCUELAS.map((e) => ({ id: e.Id, nombre: e.Nombre })) });
            const motor = subir(guardado, HUMANO, CLASES, [...DOTES, NIGROMANTE]);
            motor.setCatalogoConjuros([...CONJUROS, TOQUE]);
            motor.PersonajeCreacion.Conjuros.push({ ...JSON.parse(JSON.stringify(TOQUE)), Clase_origen: 'Mago', Origen_clase: 'Mago' });
            return { guardado, motor };
        }

        it('el nigromante pasa a evocador: cambian las prohibidas y los bonos; Toque helado se queda en el libro sin poder prepararse', () => {
            const { guardado, motor } = mago(especialista(7, [5, 6]));
            expect(guardado.entrada.personaje.idEspArcana).toBe(7);
            const hueco = huecoDeEscuela(motor, ESCUELAS)!;
            expect(hueco).toEqual(jasmine.objectContaining({ idClase: 9, clase: 'Mago', escuelaFija: null, motivo: null }));
            expect(nombreDeLaEspecializacion(hueco.tiene)).toBe('Nigromancia (prohibidas: evocación e ilusión)');

            const { plan } = planDeLaEscuela(motor, hueco, especialista(5, [4, 7]), ESCUELAS);
            expect(plan).not.toBeNull();
            expect(motivoDeLaEscuela(motor, plan!)).toBeNull();
            expect(plan!.libroSinPreparar).toEqual(['Toque helado']);
            expect(plan!.derivados).toEqual([{ que: 'Bonos del especialista', antes: 'Los de especialista en nigromancia', ahora: 'Los de especialista en evocación' }]);
            expect(reciclajeDelPlan(plan!)).toEqual({
                tipo: 'rasgo', hueco: { idClase: 9, escuela: true },
                quita: { escuela: { especialista: 7, prohibidas: [5, 6] } }, pone: { escuela: { especialista: 5, prohibidas: [4, 7] } },
            });
            expect(filasDelReciclaje(plan!).map((f) => [f.que, f.antes, f.ahora])).toEqual([
                ['Reciclaje: especialización', 'Nigromancia (prohibidas: evocación e ilusión)', 'Evocación (prohibidas: encantamiento y nigromancia)'],
                ['Reciclaje: bonos del especialista', 'Los de especialista en nigromancia', 'Los de especialista en evocación'],
                ['Reciclaje: el libro', 'Toque helado', 'Se quedan en el libro: no se pueden preparar'],
            ]);
            expect(motor.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Nigromancia');

            expect(aplicarReciclajeAlMotor(motor, plan!)).toBeTrue();
            expect(motor.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Evocación');
            expect(motor.PersonajeCreacion.Conjuros.some((c) => toInt(c.Id) === 131)).toBeTrue();
            const ficha = fichaConElReciclaje(guardado.entrada, reciclajeDelPlan(plan!), { rasgo: plan! });
            expect(ficha.personaje.idEspArcana).toBe(5);
            expect(ficha.colecciones?.escuelasProhibidas).toEqual([{ idEscuela: 4 }, { idEscuela: 7 }]);
            expect(ficha.colecciones?.conjurosConocidos).toEqual(guardado.entrada.colecciones?.conjurosConocidos);
            expect(ficha.niveles).toEqual(guardado.entrada.niveles);
        });

        it('con una dote que pide lanzar conjuros de nigromancia, no la prohíbe; el motor se queda como estaba', () => {
            const { motor } = mago(especialista(7, [5, 6]));
            motor.PersonajeCreacion.DotesContextuales.push({
                Dote: NIGROMANTE, Contexto: { Entidad: 'personaje', Id_personaje: 0, Id_extra: 0, Extra: '', Origen: 'Dote de nivel 1' },
            } as any);
            expect(motor.dotesSinSusPrerrequisitos()).toEqual([]);
            const hueco = huecoDeEscuela(motor, ESCUELAS)!;
            const { plan } = planDeLaEscuela(motor, hueco, especialista(5, [4, 7]), ESCUELAS);
            expect(motivoDeLaEscuela(motor, plan!)).toMatch(/^Lo necesita lo que tiene: Dote nigromante/);
            // Si la nigromancia sigue permitida (otra especialista que no la prohíbe), sí.
            const { plan: otro } = planDeLaEscuela(motor, hueco, especialista(5, [4, 6]), ESCUELAS);
            expect(motivoDeLaEscuela(motor, otro!)).toBeNull();
            expect(motor.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Nigromancia');
            expect((motor.PersonajeCreacion.Escuelas_prohibidas as any[]).map((e) => e.Nombre ?? e)).toEqual(['Evocación', 'Ilusión']);
        });

        it('el especialista pasa a generalista, y el generalista a especialista; la misma no vale', () => {
            const nigromante = mago(especialista(7, [5, 6]));
            const hueco = huecoDeEscuela(nigromante.motor, ESCUELAS)!;
            const { plan } = planDeLaEscuela(nigromante.motor, hueco, generalista, ESCUELAS);
            expect(nombreDeLaEspecializacion(plan!.pone)).toBe('Generalista');
            // La ficha guarda la escuela de «no especializado» de la creación.
            expect(plan!.idEspArcana).toBe(10);
            expect(plan!.libroSinPreparar).toEqual([]);
            expect(reciclajeDelPlan(plan!)).toEqual(jasmine.objectContaining({ pone: { escuela: { especialista: null, prohibidas: [] } } }));
            expect(fichaConElReciclaje(nigromante.guardado.entrada, reciclajeDelPlan(plan!), { rasgo: plan! }).colecciones?.escuelasProhibidas).toEqual([]);
            expect(planDeLaEscuela(nigromante.motor, hueco, especialista(7, [6, 5]), ESCUELAS).motivo).toBe('Es la que ya tiene: elige otra especialización o generalista.');

            const sinEscuela = mago(generalista);
            const deGeneralista = huecoDeEscuela(sinEscuela.motor, ESCUELAS)!;
            expect(deGeneralista.tiene).toEqual({ especialista: null, prohibidas: [] });
            expect(planDeLaEscuela(sinEscuela.motor, deGeneralista, generalista, ESCUELAS).motivo).toBe('Es la que ya tiene: elige otra especialización o generalista.');
            const { plan: encantador } = planDeLaEscuela(sinEscuela.motor, deGeneralista, especialista(4, [5, 6]), ESCUELAS);
            expect(filasDelReciclaje(encantador!)[0]).toEqual(jasmine.objectContaining({ antes: 'Generalista', ahora: 'Encantamiento (prohibidas: evocación e ilusión)' }));
            expect(aplicarReciclajeAlMotor(sinEscuela.motor, encantador!)).toBeTrue();
            expect(sinEscuela.motor.PersonajeCreacion.Escuela_especialista.Nombre).toBe('Encantamiento');
        });

        it('un nivel de sustitución de 1.º que quita la escuela (el mago elfo): no se especializa, ni al crear ni en el reciclaje', () => {
            const ELFO = conSustituciones(MAGO, [{ Id: 991, Nivel: 1, Quita: [quitaDeSustitucion('escuela', 'desde')] }]);
            const svc = crear(HUMANO, { Inteligencia: 15 });
            svc.setCatalogoClases([GUERRERO, PALADIN, ELFO, HECHICERO]);
            svc.PersonajeCreacion.Escuela_especialista = { Nombre: 'Ilusión', Calificativo: 'Ilusionista' } as any;
            expect(svc.elegirSustitucionSiguienteNivel(ELFO, 991)).toBeTrue();
            aplicarNivel(svc, ELFO, 'Inteligencia');
            expect(svc.getEspecialidadMagicaPendiente(ELFO, 1)).toBeNull();
            expect(svc.PersonajeCreacion.Escuela_especialista?.Nombre).toBe('Cualquiera');
            expect(svc.PersonajeCreacion.Escuelas_prohibidas).toEqual([]);
            expect(huecoDeEscuela(svc, ESCUELAS)).toBeNull();
            // Sin el nivel de sustitución, sí.
            expect(crear(HUMANO, { Inteligencia: 15 }).getEspecialidadMagicaPendiente(MAGO, 1)).not.toBeNull();
        });

        it('el nivel de sustitución que quita los conjuros gratis del libro (el ilusionista gnomo): ese nivel añade dos menos', () => {
            const GNOMO = conSustituciones(MAGO, [{ Id: 992, Nivel: 2, Quita: [quitaDeSustitucion('libro_por_nivel', 'nivel', 2)] }]);
            const cupo = (idNivelSustitucion: number | null) => {
                const svc = crear(HUMANO, { Inteligencia: 15 });
                svc.setCatalogoClases([GUERRERO, PALADIN, GNOMO, HECHICERO]);
                aplicarNivel(svc, GNOMO, 'Inteligencia');
                expect(svc.elegirSustitucionSiguienteNivel(GNOMO, idNivelSustitucion)).toBeTrue();
                expect(svc.aplicarSiguienteNivelClase(GNOMO).aplicado).toBeTrue();
                const sesion = svc.getConjurosSesionActual();
                return sesion.activa ? toInt(sesion.entradas[0]?.cupoPendiente.total) : 0;
            };
            expect(cupo(null)).toBe(LIBRO.Por_nivel);
            expect(cupo(992)).toBe(0);
        });

        it('el adivinador prohíbe una sola escuela, y la adivinación no se puede prohibir', () => {
            const { motor } = mago(generalista);
            const hueco = huecoDeEscuela(motor, ESCUELAS)!;
            expect(planDeLaEscuela(motor, hueco, especialista(2, [5]), ESCUELAS).plan?.pone).toEqual({
                especialista: { id: 2, nombre: 'Adivinación' }, prohibidas: [{ id: 5, nombre: 'Evocación' }],
            });
            // En singular, como la frase de la API (`_nombre_de_escuela`).
            expect(nombreDeLaEspecializacion(planDeLaEscuela(motor, hueco, especialista(2, [5]), ESCUELAS).plan!.pone)).toBe('Adivinación (prohibida: evocación)');
            expect(planDeLaEscuela(motor, hueco, especialista(2, [5, 6]), ESCUELAS).motivo).toBe('Tiene que prohibir 1 escuela que se pueda prohibir.');
            expect(planDeLaEscuela(motor, hueco, especialista(5, [2, 6]), ESCUELAS).motivo).toBe('Tiene que prohibir 2 escuelas que se puedan prohibir.');
            expect(planDeLaEscuela(motor, hueco, especialista(9, []), ESCUELAS).motivo).toBe('No se puede especializar en Universal.');
        });
    });
});

/** El druida (su compañero animal, de 1.er nivel) y el mago (su familiar), con su `Mascota` en la tabla de su clase. */
const DRUIDA = clase({
    Id: 5, Nombre: 'Druida', Tipo_dado: { Id: 2, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 4 },
    Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] },
    Desglose_niveles: [
        nivel(1, { Especiales: [{
            Especial: { Id: 29, Nombre: 'Compañero animal', Otorga_companero: true }, Nivel: 1, Opcional: 0, Id_interno: 291,
            Mascota: { Divisor: 1, Ajuste: 0, Lista: { Id: 5, Nombre: 'Druida' } },
        }] }),
        nivel(2), nivel(3), nivel(4), nivel(5), nivel(6), nivel(7),
    ],
});
const CLASES_DRUIDA = [...CLASES, DRUIDA];
const MAGO_CON_FAMILIAR = clase({
    Id: 9, Nombre: 'Mago', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
    Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
    Desglose_niveles: [
        nivel(1, { Especiales: [{
            Especial: { Id: 47, Nombre: 'Convocar a un familiar', Otorga_familiar: true }, Nivel: 1, Opcional: 0, Id_interno: 471, Mascota: null,
        }] }),
        nivel(2), nivel(3), nivel(4),
    ],
});
const CLASES_MAGO = [GUERRERO, PALADIN, MAGO_CON_FAMILIAR, HECHICERO];
/** `MotorDesdeFichaService.cuerpoDelMotor` (con las mascotas del motor), con el servicio de personajes de estas pruebas. */
const cuerpoDelMotor = (motor: NuevoPersonajeService, entrada: PersonajeCreateRequestDto) => MotorDesdeFichaService.prototype.cuerpoDelMotor
    .call({ personajeSvc: new PersonajeService({ currentUser: null } as any, {} as any) } as any, motor, entrada);

describe('Subida de nivel: el druida pone al día su compañero animal (el compañero, de los datos)', () => {
    const HUMANO = crearRaza('Humano');
    const PROGRESION = leerCompaneroProgresion(PROGRESION_API);
    const catalogoDeClases = { clases: CLASES_DRUIDA.map((c) => ({ id: c.Id, nombre: c.Nombre })) };

    it('la subida a druida 3 manda el compañero con la fila de druida 3 y Evasión; lo demás, como estaba', () => {
        const svc = crear(HUMANO, { Sabiduria: 15 });
        svc.setCatalogoClases(CLASES_DRUIDA);
        svc.setProgresionCompanero(PROGRESION);
        aplicarNivel(svc, DRUIDA);
        aplicarNivel(svc, DRUIDA);
        const lobo = construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_COMPANERO).find((c) => claveCompanero(c) === `${LOBO}:0`)!;
        expect(svc.registrarCompaneroSeleccionado(JSON.parse(JSON.stringify(lobo)), 'Colmillo').registrado).toBeTrue();
        const guardado = guardar(svc, catalogoDeClases);
        guardado.entrada.companero = svc.companeroParaGuardar();
        expect([guardado.entrada.companero!.dgAdi, guardado.entrada.companero!.fuerza]).toEqual([0, 13]);

        const subida = subir(guardado, HUMANO, CLASES_DRUIDA);
        subida.setProgresionCompanero(PROGRESION);
        const antes = cuerpoDelMotor(subida, guardado.entrada);
        aplicarNivel(subida, DRUIDA);
        const ficha = fichaDeLaSubida({
            entrada: guardado.entrada, antes, despues: cuerpoDelMotor(subida, guardado.entrada), idClase: 5,
            nivel: { idClase: 5, nivelClase: 3, elecciones: subida.getEleccionesDelNivelEnCurso() }, puntosGolpe: 20,
        });
        const companero = ficha.companero!;
        expect([companero.dgAdi, companero.trucosAdi, companero.fuerza, companero.destreza, companero.armaduraNatural]).toEqual([2, 2, 14, 16, 4]);
        expect(companero.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayWithExactContents([COMPARTIR_CONJUROS, VINCULO, EVASION]));
        expect(companero.especiales.map((e) => e.idEspecial)).not.toContain(DEVOCION);
        expect([companero.nombre, companero.idMonstruo, companero.idPlantilla]).toEqual(['Colmillo', LOBO, 0]);
        // Sin el nivel, nada cambia: la ficha lleva el compañero tal cual.
        const sinSubir = subir(guardado, HUMANO, CLASES_DRUIDA);
        sinSubir.setProgresionCompanero(PROGRESION);
        const igual = cuerpoDelMotor(sinSubir, guardado.entrada);
        expect(fichaDeLaSubida({
            entrada: guardado.entrada, antes: igual, despues: igual, idClase: 5, nivel: { idClase: 5, nivelClase: 3, elecciones: [] }, puntosGolpe: 20,
        }).companero).toEqual(guardado.entrada.companero);
    });
});

describe('Subida de nivel: el mago pone al día su familiar (el familiar, de los datos)', () => {
    const HUMANO = crearRaza('Humano');
    const PROGRESION = leerFamiliarProgresion(PROGRESION_FAMILIAR_API);
    const catalogoDeClases = { clases: CLASES_MAGO.map((c) => ({ id: c.Id, nombre: c.Nombre })) };

    it('la subida a mago 3 manda el familiar con la tabla de 3, transmitir conjuros de toque y la mitad de los PG nuevos', () => {
        const svc = crear(HUMANO, { Inteligencia: 15 });
        svc.setCatalogoClases(CLASES_MAGO);
        svc.setProgresionFamiliar(PROGRESION);
        aplicarNivel(svc, MAGO_CON_FAMILIAR);
        aplicarNivel(svc, MAGO_CON_FAMILIAR);
        const gato = construirCatalogoFamiliaresDesdeMonstruos(MONSTRUOS_FAMILIAR)
            .find((f) => claveFamiliar(f) === `${GATO}:${FAMILIAR_BASICO}`)!;
        expect(svc.registrarFamiliarSeleccionado(JSON.parse(JSON.stringify(gato)), 'Bigotes').registrado).toBeTrue();
        const guardado = guardar(svc, catalogoDeClases);
        guardado.entrada.familiar = svc.familiarParaGuardar();
        const antesDeSubir = guardado.entrada.familiar!;
        expect([antesDeSubir.armaduraNatural, antesDeSubir.inteligencia, antesDeSubir.vida]).toEqual([1, 6, Math.max(1, Math.floor(toInt(guardado.entrada.personaje.puntosGolpe) / 2))]);
        expect(antesDeSubir.especiales.map((e) => e.idEspecial)).not.toContain(TRANSMITIR);

        const subida = subir(guardado, HUMANO, CLASES_MAGO);
        subida.setProgresionFamiliar(PROGRESION);
        const antes = cuerpoDelMotor(subida, guardado.entrada);
        aplicarNivel(subida, MAGO_CON_FAMILIAR);
        const ficha = fichaDeLaSubida({
            entrada: guardado.entrada, antes, despues: cuerpoDelMotor(subida, guardado.entrada), idClase: 9,
            nivel: { idClase: 9, nivelClase: 3, elecciones: subida.getEleccionesDelNivelEnCurso() }, puntosGolpe: 13,
        });
        const familiar = ficha.familiar!;
        expect([familiar.armaduraNatural, familiar.inteligencia, familiar.vida, familiar.rc]).toEqual([2, 7, 6, undefined]);
        expect(familiar.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([COMPARTIR_FAMILIAR, EVASION_MEJORADA_FAMILIAR, TRANSMITIR]));
        expect([familiar.nombre, familiar.idMonstruo, familiar.idPlantilla]).toEqual(['Bigotes', GATO, FAMILIAR_BASICO]);
        expect(familiar.ataqueBase).toBe(3);

        // Sin el nivel y con los mismos PG, el familiar va tal cual.
        const sinSubir = subir(guardado, HUMANO, CLASES_MAGO);
        sinSubir.setProgresionFamiliar(PROGRESION);
        const igual = cuerpoDelMotor(sinSubir, guardado.entrada);
        expect(fichaDeLaSubida({
            entrada: guardado.entrada, antes: igual, despues: igual, idClase: 9, nivel: { idClase: 9, nivelClase: 3, elecciones: [] },
            puntosGolpe: toInt(guardado.entrada.personaje.puntosGolpe),
        }).familiar).toEqual(guardado.entrada.familiar);
    });
});

describe('El reciclaje de la mascota (R3, tercera tanda; Manual del jugador II, tabla 8-2; dictamen D4 y D5)', () => {
    const HUMANO = crearRaza('Humano');

    it('el nivel de la elección no baja de lo que aporta la clase al dar la mascota: druida 1, explorador 2 (a 4, la mitad), filo aojador 1', () => {
        // La fuente de la mascota de un personaje con 10 niveles de esa clase: lo que aporta en el nivel en que se la da.
        const alDarla = (clases: Clase[], id: number, otorga: 'Otorga_companero' | 'Otorga_familiar') => {
            const clase = clases.find((c) => toInt(c.Id) === id)!;
            const pj = { desgloseClases: [{ Nombre: clase.Nombre, Nivel: 10 }], Claseas: [] } as unknown as Personaje;
            return aportaAlDarla(fuentesMascota(pj, clases, otorga)[0]);
        };
        expect(alDarla(CLASES_CON_COMPANERO, DRUIDA_API, 'Otorga_companero')).toBe(1);
        expect(alDarla(CLASES_CON_COMPANERO, EXPLORADOR, 'Otorga_companero')).toBe(2);
        expect(alDarla(CLASES_CON_COMPANERO, SENOR_DE_LAS_BESTIAS, 'Otorga_companero')).toBe(4);
        expect(alDarla(CLASES_CON_FAMILIAR, FILO_AOJADOR, 'Otorga_familiar')).toBe(1);
    });

    describe('el compañero animal del druida (MJ págs. 35-36)', () => {
        const PROGRESION = leerCompaneroProgresion(PROGRESION_API);
        const catalogoDeClases = { clases: CLASES_DRUIDA.map((c) => ({ id: c.Id, nombre: c.Nombre })) };
        const CATALOGO = construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_COMPANERO);
        const delCatalogo = (id: number, plantilla = 0) => CATALOGO.find((c) => claveCompanero(c) === `${id}:${plantilla}`)!;

        const DOTE_ELEVADO = dote(COMPANERO_ELEVADO, 'Compañero elevado');

        /**
         * El druida 6, neutral auténtico, que eligió su lobo a nivel 1 (Colmillo), guardado con él, y la subida hidratada desde
         * la ficha; con `elevado`, tomó Compañero elevado como dote de su 3.er nivel (nivel efectivo 3).
         */
        function druidaConLobo(elevado = false): { guardado: ReturnType<typeof guardar>; subida: NuevoPersonajeService; } {
            const dotes = [...DOTES, DOTE_ELEVADO];
            const svc = crear(HUMANO, { Sabiduria: 15 });
            svc.PersonajeCreacion.Alineamiento = 'Neutral autentico';
            svc.setCatalogoClases(CLASES_DRUIDA);
            svc.setCatalogoDotes(dotes);
            svc.setProgresionCompanero(PROGRESION);
            aplicarNivel(svc, DRUIDA);
            expect(svc.registrarCompaneroSeleccionado(JSON.parse(JSON.stringify(delCatalogo(LOBO))), 'Colmillo').registrado).toBeTrue();
            for (let n = 2; n <= 6; n++)
                aplicarNivel(svc, DRUIDA, 'Fuerza', undefined, n === 3 && elevado ? { dotes: [DOTE_ELEVADO] } : {});
            if (elevado)
                expect(svc.idsDotesDelPersonaje().has(COMPANERO_ELEVADO)).withContext('Compañero elevado, a nivel 3').toBeTrue();
            const guardado = guardar(svc, catalogoDeClases);
            guardado.entrada.companero = svc.companeroParaGuardar();
            const subida = subir(guardado, HUMANO, CLASES_DRUIDA, dotes);
            subida.setProgresionCompanero(PROGRESION);
            return { guardado, subida };
        }

        it('el druida 6 con un lobo de nivel 1 ve los de la lista básica, no el bisonte ni el lobo celestial', () => {
            const { guardado, subida } = druidaConLobo();
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: CATALOGO, familiares: null, monturas: null });
            expect(hueco).withContext('el hueco del compañero').toBeDefined();
            expect([hueco.mascota, hueco.idClase, hueco.clase, hueco.nombrePropio, hueco.nivelEleccion, hueco.motivo])
                .toEqual(['companero', 5, 'Druida', 'Colmillo', 1, null]);
            expect(nombreDeLaCriatura(hueco.tiene)).toBe('Lobo');
            const entradas = entradasDelCompaneroReciclado(subida, hueco, CATALOGO, { incluirHomebrew: false });
            expect(entradas.elegibles.map((c) => c.Nombre)).withContext(JSON.stringify(entradas.bloqueados.map((b) => [b.companero.Nombre, b.razones]))).toEqual(['Tejón']);
            const listados = [...entradas.elegibles, ...entradas.bloqueados.map((b) => b.companero)].map((c) => claveCompanero(c));
            expect(listados).not.toContain(`${BISONTE}:0`);
            expect(listados).not.toContain(`${LOBO}:${CELESTIAL_COMPANERO}`);
            expect(listados).not.toContain(`${LOBO}:0`);
        });

        it('el nivel de la elección es el de la fila más baja con la que lo tiene, como la API, aunque otra de más nivel le valga igual', () => {
            const { guardado, subida } = druidaConLobo();
            const lobo = delCatalogo(LOBO);
            const deNivel4 = { ...lobo.Niveles_clase[0], Nivel: 4 };
            const conDosFilas = CATALOGO.map((c) => c === lobo ? { ...c, Niveles_clase: [deNivel4, ...c.Niveles_clase] } : c);
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: conDosFilas, familiares: null, monturas: null });
            expect(hueco.nivelEleccion).toBe(1);
        });

        it('lo que miraban sus dotes al elegir la del compañero: las apuntadas hasta ese nivel y su nivel de personaje de entonces (Vínculo natural)', () => {
            const { subida } = druidaConLobo(true);
            const enSuTercero = subida.dotesDelAmoAlNivel(2);
            expect((enSuTercero.dotes ?? []).map((d) => toInt((d as any).Id))).toContain(COMPANERO_ELEVADO);
            expect(enSuTercero.nivelPersonaje).toBe(3);
            const enSuSegundo = subida.dotesDelAmoAlNivel(1);
            expect((enSuSegundo.dotes ?? []).map((d) => toInt((d as any).Id))).not.toContain(COMPANERO_ELEVADO);
            expect(enSuSegundo.nivelPersonaje).toBe(2);
        });

        it('con Compañero elevado (tomado con nivel efectivo 3) ve también el lobo celestial, que es de nivel 2 con esa dote', () => {
            const { guardado, subida } = druidaConLobo(true);
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: CATALOGO, familiares: null, monturas: null });
            expect([hueco.nivelEleccion, hueco.nivelPorDote[COMPANERO_ELEVADO]]).toEqual([1, 3]);
            const entradas = entradasDelCompaneroReciclado(subida, hueco, CATALOGO, { incluirHomebrew: false });
            expect(entradas.elegibles.map((c) => claveCompanero(c))).toEqual(jasmine.arrayWithExactContents([`${LOBO}:${CELESTIAL_COMPANERO}`, `${TEJON}:0`]));
            const { plan } = planDeLaMascota(subida, hueco, delCatalogo(LOBO, CELESTIAL_COMPANERO), 'Colmillo');
            // La API nombra la plantilla solo si no la comparten: «Lobo por Lobo (Celestial)».
            expect([filaDelReciclaje(plan!).antes, filaDelReciclaje(plan!).ahora]).toEqual(['Lobo', 'Lobo (Celestial)']);
            expect(reciclajeDelPlan(plan!)).toEqual(jasmine.objectContaining({ pone: { mascota: { idMonstruo: LOBO, idPlantilla: CELESTIAL_COMPANERO } } }));
            // Sus errores (`reciclaje_no_valido`, `field` en `reciclaje…`) se enseñan en «Reciclar».
            expect(campoDelErrorASubida('reciclaje_no_valido', 'reciclaje.pone.mascota.idMonstruo', ['reciclar', 'clase', 'resumen'])).toBe('reciclar');
            expect(campoDelErrorASubida('reciclaje_no_valido', 'reciclaje', ['reciclar', 'clase', 'resumen'])).toBe('reciclar');
        });

        it('cambia el lobo por el tejón: el motor lo da con los valores de su nivel de ahora y sus rangos se reparten de nuevo', () => {
            const { guardado, subida } = druidaConLobo();
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: CATALOGO, familiares: null, monturas: null });
            const { plan, motivo } = planDeLaMascota(subida, hueco, delCatalogo(TEJON), 'Garra');
            expect(motivo).toBeNull();
            expect(motivoDeLaMascota(subida, plan!)).toBeNull();
            // El plan deja el motor como estaba.
            expect(subida.companeroParaGuardar()!.idMonstruo).toBe(LOBO);

            const antes = cuerpoDelMotor(subida, guardado.entrada);
            expect(aplicarReciclajeAlMotor(subida, plan!)).toBeTrue();
            const despues = cuerpoDelMotor(subida, guardado.entrada);
            const reciclaje = reciclajeDelPlan(plan!);
            expect(reciclaje).toEqual({
                tipo: 'rasgo', hueco: { idClase: 5, mascota: 'companero' },
                quita: { mascota: { idMonstruo: LOBO, idPlantilla: 0 } }, pone: { mascota: { idMonstruo: TEJON, idPlantilla: 0 } },
            } as any);
            const ficha = fichaConElReciclaje(guardado.entrada, reciclaje, { rasgo: plan!, motor: { antes, despues } });
            const companero = ficha.companero!;
            // Druida 6, lista básica: la fila 6 de la tabla (+4 DG, +4 armadura natural, +2 Fue y Des, 3 trucos) sobre el tejón.
            expect([companero.nombre, companero.idMonstruo, companero.idPlantilla]).toEqual(['Garra', TEJON, 0]);
            expect([companero.dgAdi, companero.trucosAdi, companero.fuerza, companero.destreza, companero.armaduraNatural]).toEqual([4, 3, 10, 19, 5]);
            expect(companero.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([COMPARTIR_CONJUROS, VINCULO, EVASION, DEVOCION]));
            // Lo que el druida lleva por su compañero (el vínculo) no cambia: es la misma tabla.
            expect(ficha.colecciones?.especiales).toEqual(guardado.entrada.colecciones?.especiales);

            const filas = filasDelReciclaje(plan!);
            expect(filas[0]).toEqual(jasmine.objectContaining({ que: 'Reciclaje: compañero animal', antes: 'Lobo', ahora: 'Tejón' }));
            expect(filas[0].porque).toContain('nivel 1 o menos');
            expect(filas[1].que).toBe('Reciclaje: lo que cambia solo');

            // El nivel 7 sigue con el tejón y, después, sus rangos se reparten otra vez con los puntos de sus DG adicionales.
            aplicarNivel(subida, DRUIDA);
            expect(subida.iniciarDistribucionHabilidadesCompanero('clases')).toBeTrue();
            expect(toInt(subida.EstadoFlujo.habilidades.puntosRestantes)).toBeGreaterThan(0);
            for (const h of subida.getHabilidadesSesion())
                for (let i = 0; i < 20 && subida.puedeSubirRangoHabilidad(claveHabilidad(h)); i++)
                    subida.ajustarRangoHabilidad(claveHabilidad(h), 1);
            expect(subida.cerrarDistribucionHabilidades()).not.toBeNull();
            const alFinal = cuerpoDelMotor(subida, guardado.entrada);
            const subidaFicha = conLosRangosDelCompaneroNuevo(fichaDeLaSubida({
                entrada: ficha, antes: despues, despues: alFinal, idClase: 5,
                nivel: { idClase: 5, nivelClase: 7, elecciones: subida.getEleccionesDelNivelEnCurso() }, puntosGolpe: 40,
            }), plan, alFinal);
            expect([subidaFicha.companero!.idMonstruo, subidaFicha.companero!.nombre]).toEqual([TEJON, 'Garra']);
            expect(subidaFicha.companero!.habilidades.some((h) => h.rangos > 0)).withContext('los rangos repartidos').toBeTrue();
        });
    });

    describe('el familiar del mago (MJ págs. 44-45)', () => {
        const LECHUZA = 901;
        const RATA = 902;
        /** Una pseudoplantilla simulada sin el vínculo de empatía (`Sin_aptitudes`): para ver lo que depende del que se va. */
        const SIN_VINCULO = 9;
        const PROGRESION = leerFamiliarProgresion({
            ...PROGRESION_FAMILIAR_API,
            Plantillas: [...PROGRESION_FAMILIAR_API.Plantillas,
                { Id: SIN_VINCULO, Nombre: 'Sin vínculo', Tabla: { Id: 1, Nombre: 'Manual del jugador' }, Pg_ataque_mayores: false, Sin_aptitudes: [4] }],
        });
        const gato = MONSTRUOS_FAMILIAR.find((m) => toInt(m.Id) === GATO)!;
        const filaDelMago = gato.Niveles_clase.find((f) => toInt(f.Clase.Id) === 9)!;
        const otro = (id: number, nombre: string, plantilla: { Id: number; Nombre: string; }) =>
            ({ ...JSON.parse(JSON.stringify(gato)), Id: id, Nombre: nombre, Niveles_clase: [{ ...filaDelMago, Plantilla: plantilla }] });
        const CATALOGO = construirCatalogoFamiliaresDesdeMonstruos([...MONSTRUOS_FAMILIAR, otro(LECHUZA, 'Lechuza', { Id: FAMILIAR_BASICO, Nombre: 'Básica' }),
            otro(RATA, 'Rata', { Id: SIN_VINCULO, Nombre: 'Sin vínculo' })]);
        const delCatalogo = (id: number, plantilla: number) => CATALOGO.find((c) => claveFamiliar(c) === `${id}:${plantilla}`)!;
        const DOTE_DEL_VINCULO = { ...dote(60, 'Dote del vínculo'), Prerrequisitos: { clase_especial: [{ Id_especial: VINCULO_FAMILIAR, Opcional: 0 }] } };
        const catalogoDeClases = { clases: CLASES_MAGO.map((c) => ({ id: c.Id, nombre: c.Nombre })) };

        /** El mago 3 con su gato (Bigotes); con `doteDelVinculo`, la dote de su 3.er nivel pide el vínculo con su familiar. */
        function magoConGato(doteDelVinculo = false): { guardado: ReturnType<typeof guardar>; subida: NuevoPersonajeService; } {
            const dotes = [...DOTES, DOTE_DEL_VINCULO];
            const svc = crear(HUMANO, { Inteligencia: 15 });
            svc.PersonajeCreacion.Alineamiento = 'Neutral autentico';
            svc.setCatalogoClases(CLASES_MAGO);
            svc.setCatalogoDotes(dotes);
            svc.setProgresionFamiliar(PROGRESION);
            aplicarNivel(svc, MAGO_CON_FAMILIAR);
            expect(svc.registrarFamiliarSeleccionado(JSON.parse(JSON.stringify(delCatalogo(GATO, FAMILIAR_BASICO))), 'Bigotes').registrado).toBeTrue();
            aplicarNivel(svc, MAGO_CON_FAMILIAR);
            aplicarNivel(svc, MAGO_CON_FAMILIAR, 'Fuerza', undefined, doteDelVinculo ? { dotes: [DOTE_DEL_VINCULO] } : {});
            if (doteDelVinculo)
                expect(svc.dotesDelPersonaje().map((d) => d.Dote?.Nombre)).withContext('la dote de 3.er nivel').toContain('Dote del vínculo');
            const guardado = guardar(svc, catalogoDeClases);
            guardado.entrada.familiar = svc.familiarParaGuardar();
            const subida = subir(guardado, HUMANO, CLASES_MAGO, dotes);
            subida.setProgresionFamiliar(PROGRESION);
            return { guardado, subida };
        }

        it('el mago cambia su gato por una lechuza: de su lista de nivel 1 o menos, con los valores del nivel de su amo', () => {
            const { guardado, subida } = magoConGato();
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: null, familiares: CATALOGO, monturas: null });
            // El gato es de la fila 0; el mago da el familiar a nivel 1.
            expect([hueco.mascota, hueco.idClase, hueco.nivelEleccion, hueco.motivo]).toEqual(['familiar', 9, 1, null]);
            expect(nombreDeLaCriatura(hueco.tiene)).toBe('Gato (Básica)');
            const entradas = entradasDelFamiliarReciclado(subida, hueco, CATALOGO, { incluirHomebrew: false });
            expect(entradas.elegibles.map((f) => f.Nombre)).withContext(JSON.stringify(entradas.bloqueados.map((b) => [b.familiar.Nombre, b.razones]))).toEqual(['Lechuza', 'Rata']);
            expect([...entradas.elegibles, ...entradas.bloqueados.map((b) => b.familiar)].map((f) => f.Nombre))
                .not.toContain('Perro intermitente');
            expect(entradas.plantillas.map((p) => p.Nombre)).toEqual(['Básica', 'Sin vínculo']);

            const { plan } = planDeLaMascota(subida, hueco, delCatalogo(LECHUZA, FAMILIAR_BASICO), 'Ulula');
            expect(motivoDeLaMascota(subida, plan!)).toBeNull();
            const antes = cuerpoDelMotor(subida, guardado.entrada);
            expect(aplicarReciclajeAlMotor(subida, plan!)).toBeTrue();
            const reciclaje = reciclajeDelPlan(plan!);
            expect(reciclaje).toEqual({
                tipo: 'rasgo', hueco: { idClase: 9, mascota: 'familiar' },
                quita: { mascota: { idMonstruo: GATO, idPlantilla: FAMILIAR_BASICO } }, pone: { mascota: { idMonstruo: LECHUZA, idPlantilla: FAMILIAR_BASICO } },
            } as any);
            const ficha = fichaConElReciclaje(guardado.entrada, reciclaje, { rasgo: plan!, motor: { antes, despues: cuerpoDelMotor(subida, guardado.entrada) } });
            const familiar = ficha.familiar!;
            expect([familiar.nombre, familiar.idMonstruo, familiar.idPlantilla]).toEqual(['Ulula', LECHUZA, FAMILIAR_BASICO]);
            // Amo de nivel 3: armadura natural +2, Inteligencia 7, la mitad de sus PG, su ataque base y transmitir conjuros de toque.
            expect([familiar.armaduraNatural, familiar.inteligencia, familiar.vida, familiar.ataqueBase])
                .toEqual([2, 7, Math.max(1, Math.floor(toInt(guardado.entrada.personaje.puntosGolpe) / 2)), guardado.entrada.familiar!.ataqueBase]);
            expect(familiar.especiales.map((e) => e.idEspecial)).toEqual(jasmine.arrayContaining([COMPARTIR_FAMILIAR, EVASION_MEJORADA_FAMILIAR, TRANSMITIR]));
            // Alerta, lo que gana el amo con su familiar, sigue una vez.
            const alertas = (f: PersonajeCreateRequestDto) => (f.colecciones?.dotes ?? []).filter((d: any) => toInt(d?.idDote ?? d) === ALERTA_FAMILIAR).length;
            expect(alertas(ficha)).toBe(alertas(guardado.entrada));
            // Las dos son básicas: la frase no nombra la plantilla («Gato por Lechuza»).
            expect(filaDelReciclaje(plan!)).toEqual(jasmine.objectContaining({ que: 'Reciclaje: familiar', antes: 'Gato', ahora: 'Lechuza' }));
            expect(aptitudesDelReciclaje(plan!)).toEqual([]);
        });

        it('no cambia de familiar si una dote que eligió después pide lo que le da el que se va; el motor se queda como estaba', () => {
            const { guardado, subida } = magoConGato(true);
            const [hueco] = huecosDeMascota(subida, guardado.entrada, { companeros: null, familiares: CATALOGO, monturas: null });
            const sinVinculo = planDeLaMascota(subida, hueco, delCatalogo(RATA, SIN_VINCULO), 'Roedor').plan!;
            expect(motivoDeLaMascota(subida, sinVinculo)).toContain('Dote del vínculo');
            expect(subida.familiarParaGuardar()!.idMonstruo).toBe(GATO);
            // Con otro que también le da el vínculo, sí.
            expect(motivoDeLaMascota(subida, planDeLaMascota(subida, hueco, delCatalogo(LECHUZA, FAMILIAR_BASICO), '').plan!)).toBeNull();
        });
    });
});

describe('La mascota en los cambios de la ficha: con los valores de su nivel o inactiva hasta que vuelva a cumplir (contrato, «La mascota inactiva…»)', () => {
    const HUMANO = crearRaza('Humano');
    const PROGRESION = leerCompaneroProgresion(PROGRESION_API);
    const PROGRESION_FAMILIAR = leerFamiliarProgresion(PROGRESION_FAMILIAR_API);
    /** Una clase de muerto viviente simulada, sin `Mascota` (*Libris Mortis*): la conversión gana su 1.er nivel. */
    const ENGENDRO = clase({
        Id: 482, Nombre: 'Engendro', Tipo_dado: { Id: 5, Nombre: 'd12' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Habilidades: { Base: [], Custom: [] }, Desglose_niveles: [nivel(1)],
    });
    const CLASES_DRUIDA_Y_ENGENDRO = [...CLASES_DRUIDA, ENGENDRO];
    const catalogoDeClases = { clases: CLASES_DRUIDA_Y_ENGENDRO.map((c) => ({ id: c.Id, nombre: c.Nombre })) };
    /** `MotorDesdeFichaService`, con el cuerpo del motor de estas pruebas. */
    const motorDesdeFicha = { cuerpoDelMotor } as unknown as MotorDesdeFichaService;
    const bisonte = () => JSON.parse(JSON.stringify(construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_COMPANERO)
        .find((c) => claveCompanero(c) === `${BISONTE}:0`)!));

    function hidratado(guardado: ReturnType<typeof guardar>): NuevoPersonajeService {
        const motor = subir(guardado, HUMANO, CLASES_DRUIDA_Y_ENGENDRO);
        motor.setProgresionCompanero(PROGRESION);
        motor.setProgresionFamiliar(PROGRESION_FAMILIAR);
        return motor;
    }

    /** El druida `niveles` con su bisonte (Lomo), guardado, y el motor hidratado desde su ficha (la sesión). */
    function druidaConBisonte(niveles: number) {
        const svc = crear(HUMANO, { Sabiduria: 15 });
        svc.setCatalogoClases(CLASES_DRUIDA_Y_ENGENDRO);
        svc.setProgresionCompanero(PROGRESION);
        for (let i = 0; i < niveles; i++)
            aplicarNivel(svc, DRUIDA);
        expect(svc.registrarCompaneroSeleccionado(bisonte(), 'Lomo').registrado).toBeTrue();
        const guardado = guardar(svc, catalogoDeClases);
        guardado.entrada.companero = svc.companeroParaGuardar();
        return { guardado, motor: hidratado(guardado) };
    }

    /** Perder el último nivel de druida, como `PerderNivelComponent` (sin lo que daban sus dotes: aquí, nada). */
    function perderElUltimo(guardado: ReturnType<typeof guardar>, motor: NuevoPersonajeService) {
        const indice = guardado.entrada.niveles!.length - 1;
        const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice, clase: DRUIDA, caras: 8, dgsAntes: indice + 1 });
        return perdidaConSusMascotas(motor, motorDesdeFicha, guardado.entrada, sinElNivel, { idClase: DRUIDA.Id, indice });
    }

    const ids = (lista: Array<{ idEspecial: number; }> | undefined) => (lista ?? []).map((e) => toInt(e.idEspecial));

    it('el druida 5 con un bisonte (−3) pierde un nivel: a druida 4 sigue activo, con los valores de druida 1', () => {
        const { guardado, motor } = druidaConBisonte(5);
        const { resultado, estado } = perderElUltimo(guardado, motor);
        const companero = resultado.ficha.companero!;
        expect(companero.inactiva).toBeUndefined();
        expect([companero.dgAdi, companero.trucosAdi, companero.fuerza, companero.destreza, companero.armaduraNatural]).toEqual([0, 1, 22, 10, 4]);
        expect(ids(resultado.ficha.colecciones?.especiales)).toEqual(jasmine.arrayContaining([VINCULO, COMPARTIR_CONJUROS]));
        expect(estado.companero).toEqual({ nombre: 'Lomo', inactiva: false, motivo: '' });
        expect(filasDeLasMascotas(guardado.entrada, resultado.ficha, estado)).toEqual([]);
    });

    it('el druida 4 con un bisonte pierde un nivel: queda inactivo, con los valores de su monstruo, y el druida pierde el vínculo', () => {
        const { guardado, motor } = druidaConBisonte(4);
        expect(guardado.entrada.companero!.trucosAdi).toBe(1);
        const { resultado, estado } = perderElUltimo(guardado, motor);
        const companero = resultado.ficha.companero!;
        expect(companero.inactiva).toBeTrue();
        expect([companero.dgAdi, companero.trucosAdi, companero.fuerza, companero.destreza, companero.armaduraNatural]).toEqual([0, 0, 22, 10, 4]);
        expect(ids(companero.especiales)).not.toContain(VINCULO);
        expect(ids(resultado.ficha.colecciones?.especiales)).not.toContain(VINCULO);
        expect(ids(resultado.ficha.colecciones?.especiales)).not.toContain(COMPARTIR_CONJUROS);
        expect(resultado.ficha.colecciones?.clases).toEqual([{ idClase: DRUIDA.Id, nivel: 3 }]);
        // El motivo, con la frase de la API (contrato, «Las frases de "queda inactivo"»).
        expect(estado.companero).toEqual({ nombre: 'Lomo', inactiva: true, motivo: 'El compañero animal «Bisonte» pide un nivel efectivo de druida 4, y el personaje tiene 3' });
        const [fila] = filasDeLasMascotas(guardado.entrada, resultado.ficha, estado);
        expect(fila.que).toBe('Compañero animal (Lomo)');
        expect(fila.antes).toBe('+0 DG, 1 truco, Fue 22, Des 10, armadura natural 4, 13 PG');
        expect(fila.ahora).toBe('El compañero animal «Bisonte» pide un nivel efectivo de druida 4, y el personaje tiene 3: queda inactivo hasta que '
            + 'vuelva a cumplir. Vale su criatura tal cual y el amo pierde lo que le daba');
        // El motor de la sesión, como estaba.
        expect(motor.PersonajeCreacion.Companeros[0].Inactiva).toBeUndefined();
        expect(motor.PersonajeCreacion.Claseas.some((e) => toInt(e.Id) === VINCULO)).toBeTrue();
    });

    it('el inactivo vuelve a cumplir al subir a druida 4: activo otra vez, con su vínculo (como al restablecer el nivel, que hace la API)', () => {
        const { guardado, motor } = druidaConBisonte(4);
        const indice = guardado.entrada.niveles!.length - 1;
        const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice, clase: DRUIDA, caras: 8, dgsAntes: 4 });
        quitarElNivelDelMotor(motor, sinElNivel, DRUIDA.Id, indice);
        expect(motor.ponerMascotasAlDia().companero?.inactiva).toBeTrue();
        const druida3 = guardar(motor, catalogoDeClases);
        druida3.entrada.companero = motor.companeroParaGuardar();
        expect(druida3.entrada.companero!.inactiva).toBeTrue();

        const subida = hidratado(druida3);
        expect(subida.PersonajeCreacion.Companeros[0].Inactiva).toBeTrue();
        const antes = cuerpoDelMotor(subida, druida3.entrada);
        aplicarNivel(subida, DRUIDA);
        const ficha = fichaDeLaSubida({
            entrada: druida3.entrada, antes, despues: cuerpoDelMotor(subida, druida3.entrada), idClase: DRUIDA.Id,
            nivel: { idClase: DRUIDA.Id, nivelClase: 4, elecciones: subida.getEleccionesDelNivelEnCurso() }, puntosGolpe: 30,
        });
        expect(ficha.companero!.inactiva).toBeUndefined();
        expect([ficha.companero!.dgAdi, ficha.companero!.trucosAdi]).toEqual([0, 1]);
        expect(ids(ficha.companero!.especiales)).toContain(VINCULO);
        expect(ids(ficha.colecciones?.especiales)).toContain(VINCULO);
        expect(filasDeLasMascotas(druida3.entrada, ficha, {})[0].ahora).toMatch(/^Vuelve a cumplir lo que pide su fila: ya no está inactivo \(/);
    });

    it('el mago 3 pierde un nivel: su familiar, con la tabla de 2, sin transmitir conjuros de toque y la mitad de los PG nuevos', () => {
        const svc = crear(HUMANO, { Inteligencia: 15 });
        svc.setCatalogoClases(CLASES_MAGO);
        svc.setProgresionFamiliar(PROGRESION_FAMILIAR);
        aplicarNivel(svc, MAGO_CON_FAMILIAR);
        const gato = construirCatalogoFamiliaresDesdeMonstruos(MONSTRUOS_FAMILIAR).find((f) => claveFamiliar(f) === `${GATO}:${FAMILIAR_BASICO}`)!;
        expect(svc.registrarFamiliarSeleccionado(JSON.parse(JSON.stringify(gato)), 'Bigotes').registrado).toBeTrue();
        aplicarNivel(svc, MAGO_CON_FAMILIAR);
        aplicarNivel(svc, MAGO_CON_FAMILIAR);
        const guardado = guardar(svc, { clases: CLASES_MAGO.map((c) => ({ id: c.Id, nombre: c.Nombre })) });
        guardado.entrada.familiar = svc.familiarParaGuardar();
        expect(ids(guardado.entrada.familiar!.especiales)).toContain(TRANSMITIR);
        const motor = subir(guardado, HUMANO, CLASES_MAGO);
        motor.setProgresionFamiliar(PROGRESION_FAMILIAR);

        const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice: 2, clase: MAGO_CON_FAMILIAR, caras: 4, dgsAntes: 3 });
        const { resultado, estado } = perdidaConSusMascotas(motor, motorDesdeFicha, guardado.entrada, sinElNivel, { idClase: 9, indice: 2 });
        const familiar = resultado.ficha.familiar!;
        expect(familiar.inactiva).toBeUndefined();
        expect(ids(familiar.especiales)).not.toContain(TRANSMITIR);
        expect([familiar.armaduraNatural, familiar.inteligencia, familiar.ataqueBase]).toEqual([1, 6, 2]);
        expect(familiar.vida).toBe(Math.max(1, Math.floor(toInt(resultado.ficha.personaje.puntosGolpe) / 2)));
        expect(estado.familiar?.inactiva).toBeFalse();
        expect(filasDeLasMascotas(guardado.entrada, resultado.ficha, estado).map((f) => f.que)).toEqual(['Familiar (Bigotes)']);
    });

    it('el druida que se convierte en muerto viviente conserva su compañero: a druida 4, activo; a druida 3, inactivo', () => {
        const convertir = (niveles: number) => {
            const { guardado, motor } = druidaConBisonte(niveles);
            const indice = niveles - 1;
            const sinElNivel = fichaSinElNivel({ entrada: guardado.entrada, indice, clase: DRUIDA, caras: 8, dgsAntes: niveles });
            quitarElNivelDelMotor(motor, sinElNivel, DRUIDA.Id, indice);
            const antes = cuerpoDelMotor(motor, guardado.entrada);
            aplicarNivel(motor, ENGENDRO);
            motor.ponerMascotasAlDia();
            const despues = cuerpoDelMotor(motor, guardado.entrada);
            return sinLoQueYaNoDaLaMascota(fichaDeLaConversion({
                entrada: sinElNivel.ficha, antes, despues, idRaza: 1009, idRazaBase: HUMANO.Id, puntosGolpe: 30,
                idClaseDeMonstruo: ENGENDRO.Id, nivel: { idClase: ENGENDRO.Id, nivelClase: 1, elecciones: [] }, sustituidos: [], sinPrerrequisitos: [],
            }), antes, despues, motor.loQueDanLasMascotasAlAmo());
        };
        const deCinco = convertir(5);
        expect(deCinco.companero!.inactiva).toBeUndefined();
        expect(deCinco.companero!.trucosAdi).toBe(1);
        expect(ids(deCinco.colecciones?.especiales)).toContain(VINCULO);
        expect(deCinco.colecciones?.clases).toEqual([{ idClase: DRUIDA.Id, nivel: 4 }, { idClase: ENGENDRO.Id, nivel: 1 }]);

        const deCuatro = convertir(4);
        expect(deCuatro.companero!.inactiva).toBeTrue();
        expect([deCuatro.companero!.dgAdi, deCuatro.companero!.trucosAdi]).toEqual([0, 0]);
        expect(ids(deCuatro.colecciones?.especiales)).not.toContain(VINCULO);
    });

    describe('«poder adquirir un compañero nuevo» solo vale al elegir la dote (Libro de obras elevadas, pág. 41)', () => {
        const ELEVADO = { ...dote(COMPANERO_ELEVADO, 'Compañero elevado'), Prerrequisitos: { poder_seleccionar_companero: [{ Activo: true }] } };
        const DOTES_ELEVADO = [ELEVADO, ...DOTES.filter((d) => d.Id !== COMPANERO_ELEVADO)];
        const loboCelestial = () => JSON.parse(JSON.stringify(construirCatalogoCompanerosDesdeMonstruos(MONSTRUOS_COMPANERO)
            .find((c) => claveCompanero(c) === `${LOBO}:${CELESTIAL_COMPANERO}`)!));

        function druidaConLoboCelestial(): NuevoPersonajeService {
            const svc = crear(HUMANO, { Sabiduria: 15 });
            svc.setCatalogoClases(CLASES_DRUIDA);
            svc.setCatalogoDotes(DOTES_ELEVADO);
            svc.setProgresionCompanero(PROGRESION);
            aplicarNivel(svc, DRUIDA, 'Fuerza', undefined, { dotes: [ELEVADO] });
            aplicarNivel(svc, DRUIDA);
            expect(svc.dotesDelPersonaje().map((d) => toInt(d.Dote?.Id))).toContain(COMPANERO_ELEVADO);
            expect(svc.registrarCompaneroSeleccionado(loboCelestial(), 'Aurora').registrado).toBeTrue();
            return svc;
        }

        it('con su lobo celestial ya elegido, Compañero elevado no sale «sin prerrequisitos» al volver a juzgar sus dotes', () => {
            const svc = druidaConLoboCelestial();
            expect(svc.getEstadoCuposCompanero().cuposDisponibles).toBe(0);
            expect(svc.dotesSinSusPrerrequisitos()).toEqual([]);
            // Y la mascota sigue activa al volver a juzgarla: la dote que abre su fila vale.
            expect(svc.ponerMascotasAlDia().companero).toEqual({ nombre: 'Aurora', inactiva: false, motivo: '' });
        });

        it('si la dote que abre su fila se conserva sin sus prerrequisitos, el lobo celestial queda inactivo', () => {
            const svc = druidaConLoboCelestial();
            const elevado = svc.PersonajeCreacion.DotesContextuales.find((d) => toInt(d.Dote?.Id) === COMPANERO_ELEVADO)!;
            (elevado.Contexto as any).Sin_prerrequisitos = true;
            const estado = svc.ponerMascotasAlDia();
            expect(estado.companero?.inactiva).toBeTrue();
            expect(estado.companero?.motivo).toBe('El compañero animal «Lobo» pide la dote «Compañero elevado», y el personaje la tiene sin sus prerrequisitos');
        });
    });
});

describe('El nivel de dragón con el motor de la creación (dragones, tanda 6; Draconomicón, págs. 142-144)', () => {
    // Un dragón de prueba con dos pasos, como los da la API a cada edad: cría (2 DG, lanza como hechicero de nivel 1) y muy
    // joven (3 DG, Fue +2 e Int +2 más que la cría, +1 a la armadura natural y hechicero de nivel 2).
    const paso = (id: number, edad: number, categoria: number, dgs: number) => ({
        Id: id, Edad: edad, Categoria: { Id: categoria, Nombre: ['Cría', 'Muy joven'][categoria - 1] }, Orden: categoria, Dgs: dgs,
        Ajuste_nivel: 2, Armadura_natural: dgs - 1, Nep_base: dgs + 2, Jugable: true, Vd: 2,
    });
    const aSuEdad = (p: ReturnType<typeof paso>, modificadores: Partial<Record<Car, number>>, nivelLanzador: number): Raza => ({
        ...crearRaza('Dragón de prueba', modificadores), Id: 873, Armadura_natural: p.Armadura_natural, Paso_edad: p,
        Dgs_adicionales: {
            Cantidad: p.Dgs, Dado: 'd12', Tipo_criatura: 'Humanoide', Ataque_base: p.Dgs, Dotes_extra: 0, Puntos_habilidad: p.Dgs + 3,
            Multiplicador_puntos_habilidad: 6, Fortaleza: 3, Reflejos: 3, Voluntad: 3,
        },
        Lanzamiento: { Clase: { Id: 8, Nombre: 'Hechicero' }, Nivel: nivelLanzador, Listas: [] },
    } as unknown as Raza);
    const CRIA = aSuEdad(paso(1, 0, 1, 2), {}, 1);
    const MUY_JOVEN = aSuEdad(paso(2, 6, 2, 3), { Fuerza: 2, Inteligencia: 2 }, 2);
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        { ...motor.PersonajeCreacion, Nombre: 'Kano', Campana: 'Sin campaña' } as Personaje,
        { idAlineamiento: 1, idGenero: 1, idDeidad: 0, catalogos: { clases: CLASES.map((c) => ({ id: c.Id, nombre: c.Nombre })) } } as any);

    it('pasa al paso siguiente: la categoría nueva, sus DG y su armadura natural; la edad no cambia', () => {
        const g = guardar(crear(CRIA, { Fuerza: 15, Inteligencia: 10 }));
        const motor = subir(g, CRIA);
        // Su lanzamiento racial ya lo tiene: el siguiente nivel no lo vuelve a pedir (antes de la tanda 6, sí).
        expect(motor.hayLanzamientoRacialPendiente()).toBeFalse();
        const antes = cuerpo(motor);
        const pj = motor.PersonajeCreacion;
        const [fue, int, an, edad] = [pj.Fuerza, pj.Inteligencia, pj.Armadura_natural, pj.Edad];

        const tomado = motor.tomarNivelDeDragon(CRIA, MUY_JOVEN)!;
        expect(tomado).toEqual({ dgsAntes: 2, modInteligenciaAntes: 0, modInteligenciaTrasLaCategoria: 1 });
        expect([pj.Fuerza, pj.Inteligencia, pj.Armadura_natural - an, pj.Edad]).toEqual([fue + 2, int + 2, 1, edad]);
        expect([pj.IdPasoEdad, pj.CategoriaEdad?.categoria.Nombre, pj.CategoriaEdad?.dgs]).toEqual([2, 'Muy joven', 3]);
        expect(motor.RazaSeleccionada?.Dgs_adicionales?.Cantidad).toBe(3);
        // Su lanzamiento racial sube un nivel: se eligen solo sus conjuros nuevos.
        expect(motor.hayLanzamientoRacialPendiente()).toBeTrue();

        // Sus puntos: los del DG nuevo con su Inteligencia de ahora (6 + 1) y 1 por cada DG de antes por el +1 de su
        // modificador (Draconomicón, pág. 143).
        expect(motor.iniciarDistribucionHabilidadesDelNivelDeDragon(tomado)).toBeTrue();
        expect(motor.EstadoFlujo.habilidades.puntosTotales).toBe(7 + 2);

        const ficha = fichaConLoDelMotor({ entrada: g.entrada, antes, despues: cuerpo(motor), puntosGolpe: 30 });
        expect(ficha.caracteristicas.fuerza.valor).toBe(g.entrada.caracteristicas.fuerza.valor + 2);
        expect(ficha.caracteristicas.inteligencia.valor).toBe(g.entrada.caracteristicas.inteligencia.valor + 2);
        expect(ficha.personaje.edad).toBe(g.entrada.personaje.edad);
        expect(ficha.niveles).toEqual(g.entrada.niveles!);
    });

    // El desvío del dragón radiante (Draconomicón, pág. 172; dictamen de las dudas del 2026-12-04, punto 5): su rasgo da
    // «CA +1 (desvío)» con `Cantidad_del_valor`, y la raza a su edad le pone la cifra de su categoría (`Valor`: «+3» de
    // joven). La creación suma esa cifra, como la defensa de la API.
    it('el desvío de un rasgo cuenta con la cifra de su categoría, no con la de la base', () => {
        const DESVIO = { Id: 6, Nombre: 'Desvío', Apila: false, Cuenta_toque: true, Cuenta_desprevenido: true, Campo_ficha: 'desvio' };
        const rasgo = normalizeRacial({
            Id: 4702, Nombre: 'Bonificador de desvío (dragón de prueba)', Valor: '+3', Descripcion: 'Desvío por edad.',
            Bonificadores_condicionales: [{
                Id: 1, Objetivo: { Id: 1, Nombre: 'CA', Cifra_ficha: 'ca' }, Tipo_bonificador: DESVIO, Cantidad: 1, Condicion: null,
                Contra: [], Caracteristica: null, Cantidad_del_valor: true, Frase: 'CA +1 (desvío)',
            }],
        });
        const sinRasgo = crear(CRIA, {}).PersonajeCreacion;
        const conRasgo = crear({ ...CRIA, Raciales: [rasgo] } as Raza, {}).PersonajeCreacion;
        expect(conRasgo.Ca - sinRasgo.Ca).toBe(3);
        expect(caToqueYDesprevenidaSinDefensa(conRasgo).toque - caToqueYDesprevenidaSinDefensa(sinRasgo).toque).toBe(3);
    });

    it('sin la raza a su edad nueva (sin `Paso_edad`), no hace nada', () => {
        const motor = subir(guardar(crear(CRIA, { Fuerza: 15 })), CRIA);
        expect(motor.tomarNivelDeDragon(CRIA, { ...MUY_JOVEN, Paso_edad: null } as Raza)).toBeNull();
        expect(motor.RazaSeleccionada?.Dgs_adicionales?.Cantidad).toBe(2);
    });
});

describe('El personaje épico en el motor (reglas épicas, tanda 1: Guía del DM, págs. 206-207)', () => {
    // Una raza de 19 de ajuste: su primer nivel de clase la deja en NEP 20 y el segundo, en 21 (el primero épico).
    const SEMIDIOS = { ...crearRaza('Semidiós'), Ajuste_nivel: 19 } as Raza;
    // El mago de prueba: +1 de Voluntad por nivel en su tabla, para ver lo que no suma un nivel épico.
    const SABIO = clase({
        Id: 30, Nombre: 'Sabio', Tipo_dado: { Id: 1, Nombre: 'd4' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
        Desglose_niveles: [1, 2, 3, 4].map((n) => nivel(n, { Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: `+${n + 1}` } })),
    });
    const voluntadDeClase = (svc: NuevoPersonajeService) =>
        (svc.PersonajeCreacion.Salvaciones.voluntad.modsClaseos ?? []).reduce((acc, m: any) => acc + toNumber(m?.valor), 0);
    const partesEpicas = (svc: NuevoPersonajeService) =>
        totalesPersonaje(svc.PersonajeCreacion).salvaciones.voluntad.desglose.filter((p) => p.tipo === 'epico');

    function conSabio(): NuevoPersonajeService {
        const svc = crear(SEMIDIOS, { Inteligencia: 14 });
        svc.setCatalogoClases([...CLASES, SABIO]);
        return svc;
    }

    it('los niveles épicos no dan ataque base ni salvaciones base: dan los bonificadores épicos', () => {
        const svc = conSabio();
        expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect([svc.PersonajeCreacion.NEP, svc.PersonajeCreacion.Ataque_base, voluntadDeClase(svc)]).toEqual([20, '+1', 2]);
        expect(svc.PersonajeCreacion.Epico).toBeNull();

        expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect([svc.PersonajeCreacion.NEP, svc.PersonajeCreacion.Ataque_base, voluntadDeClase(svc)]).toEqual([21, '+1', 2]);
        expect(svc.PersonajeCreacion.Epico).toEqual({ nivelesEpicos: 1, bonificadorAtaque: 1, bonificadorSalvacion: 0 });
        expect(partesEpicas(svc)).toEqual([]);

        expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect([svc.PersonajeCreacion.Ataque_base, voluntadDeClase(svc)]).toEqual(['+1', 2]);
        expect(svc.PersonajeCreacion.Epico).toEqual({ nivelesEpicos: 2, bonificadorAtaque: 1, bonificadorSalvacion: 1 });
        expect(partesEpicas(svc)).toEqual([{ tipo: 'epico', origen: 'Épico', valor: 1 }]);
        // Para una salvación base mínima cuenta la épica (R8); el familiar, solo la base.
        expect((svc as any).salvacionesBaseConEpicas().voluntad).toBe(3);
        expect((svc as any).resolverSalvacionesBaseClase().voluntad).toBe(2);
    });

    it('la clase de prestigio épica pide NEP 21 antes de subir, y el ataque base de un prerrequisito suma el épico (tanda 5b)', () => {
        const svc = conSabio();
        // Sin progresiones que valgan: todos sus niveles son épicos (la tabla es la mala y no se usa).
        const GUARDIAN = clase({
            Id: 31, Nombre: 'Guardián supremo', Prestigio: true, Solo_epica: true, Nivel_max_claseo: 3, Nivel_max_epico: 3,
            Dote_epica_cada: 3, Dote_epica_primera: 1, Tipo_dado: { Id: 3, Nombre: 'd10' }, Puntos_habilidad: { Id: 2, Valor: 4 },
            Habilidades: { Base: [], Custom: [] },
            Desglose_niveles: [1, 2, 3].map((n) => nivel(n, { Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' } })),
        });
        svc.setCatalogoClases([...CLASES, SABIO, GUARDIAN]);
        expect(GUARDIAN.Solo_epica).toBeTrue();
        // NEP 19: su primer nivel lo dejaría en 20; con NEP 20, en 21 (sin ser épico antes): no.
        expect(svc.evaluarClaseParaSeleccion(GUARDIAN).razones).toEqual([MOTIVO_SOLO_EPICA]);
        expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect(svc.evaluarClaseParaSeleccion(GUARDIAN).razones).toEqual([MOTIVO_SOLO_EPICA]);
        // NEP 21 (ya épico): sí, y su nivel es épico (no suma ataque base de su tabla).
        expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect(svc.evaluarClaseParaSeleccion(GUARDIAN).razones ?? []).not.toContain(MOTIVO_SOLO_EPICA);
        // El ataque base de un prerrequisito: +1 del sabio y +1 del bonificador épico de ataque (SRD, «Epic Attack Bonus»).
        expect(svc.PersonajeCreacion.Ataque_base).toBe('+1');
        expect((svc as any).ataqueBaseParaPrerrequisitos()).toBe(2);
        expect(svc.aplicarSiguienteNivelClase(GUARDIAN).aplicado).toBeTrue();
        expect(svc.PersonajeCreacion.Ataque_base).toBe('+1');
        expect(svc.PersonajeCreacion.Epico).toEqual({ nivelesEpicos: 2, bonificadorAtaque: 1, bonificadorSalvacion: 1 });
    });

    it('la subida conserva las marcas guardadas y marca el nivel nuevo con el NEP de después', () => {
        const svc = conSabio();
        svc.aplicarSiguienteNivelClase(SABIO);
        const guardado = guardar(svc);
        // Lo que guarda la API: su único nivel, no épico.
        guardado.entrada.niveles = (guardado.entrada.niveles ?? []).map((n) => ({ ...n, epico: false }));
        const subida = subir(guardado, SEMIDIOS, [...CLASES, SABIO]);
        expect(subida.PersonajeCreacion.Orden_niveles?.map((n) => n.epico)).toEqual([false]);
        expect(subida.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue();
        expect(subida.PersonajeCreacion.Ataque_base).toBe('+1');
        expect(subida.PersonajeCreacion.Epico).toEqual({ nivelesEpicos: 1, bonificadorAtaque: 1, bonificadorSalvacion: 0 });
        // El alta y la subida no mandan la marca: la pone la API.
        expect(Object.keys((subida.getNivelesParaGuardar(null, null) ?? [])[0] ?? {})).not.toContain('epico');
    });

    it('la dote épica solo va en el hueco de un nivel épico, o en cualquiera si la raza se lo salta (tanda 2; GDM, pág. 209)', () => {
        const svc = conSabio();
        [1, 2, 3].forEach(() => expect(svc.aplicarSiguienteNivelClase(SABIO).aplicado).toBeTrue());
        const epica = { ...dote(90, 'Fortaleza épica'), Tipos: [{ Id: 5, Nombre: 'Épica', Usado: 1, Solo_epica: true }] };
        const hueco = (nivelClase: number, fuente = 'nivel'): any => ({
            id: 1, fuente, origen: 'Nivel', tipoPermitido: null, estado: 'pendiente', nivel: { idClase: 30, nivelClase },
        });
        const candidato = (pendiente: any) => (svc as any).crearCandidatoDote(epica, pendiente);

        // El primer nivel de Sabio (NEP 20) no es épico; el tercero (NEP 22), sí.
        expect(candidato(hueco(1)).evaluacion).toEqual({ estado: 'blocked_failed', razones: [MOTIVO_DOTE_EPICA], advertencias: [] });
        expect(candidato(hueco(3)).evaluacion.razones).not.toContain(MOTIVO_DOTE_EPICA);
        // Una dote adicional de una aptitud de clase, tampoco; la dote adicional épica de su clase, sí (tanda 3).
        expect(candidato(hueco(3, 'adicional')).evaluacion.razones).toContain(MOTIVO_DOTE_EPICA);
        expect(candidato(hueco(3, 'epica')).evaluacion.razones).not.toContain(MOTIVO_DOTE_EPICA);
        // Una dote que no es épica no lo mira.
        expect((svc as any).crearCandidatoDote(dote(91, 'Dureza'), hueco(1)).evaluacion.razones).not.toContain(MOTIVO_DOTE_EPICA);

        // Un dragón épico (MNE, pág. 184) la toma en cualquier hueco suyo, no en el de su compañero.
        (svc as any).razaSeleccionada = { ...(svc as any).razaSeleccionada, Dotes_epicas_sin_nivel_epico: true };
        expect(candidato(hueco(1)).evaluacion.razones).not.toContain(MOTIVO_DOTE_EPICA);
        expect(candidato(hueco(1, 'companero')).evaluacion.razones).toContain(MOTIVO_DOTE_EPICA);
    });
});

describe('La progresión épica de las clases en el motor (reglas épicas, tanda 3: Guía del DM, págs. 206-209)', () => {
    const SEMIDIOS = { ...crearRaza('Semidiós'), Ajuste_nivel: 19 } as Raza;
    const HUMANO = crearRaza('Humano');
    const sinBases = { Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' } };
    // Una clase de 2 niveles con progresión épica hasta el 6: su dote adicional épica en el 4 y en el 6, de su lista.
    const CAMPEON = clase({
        Id: 31, Nombre: 'Campeón', Tipo_dado: { Id: 4, Nombre: 'd10' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Nivel_max_claseo: 2, Dote_epica_cada: 2, Nivel_max_epico: 6,
        Dotes_adicionales_epicas: { Dotes: [{ Id: 90, Nombre: 'Fortaleza épica' }], Tipos: [{ Id: 6, Nombre: 'Guerrero' }] },
        Habilidades: { Base: [ref(2, 'Trepar')], Custom: [] },
        Desglose_niveles: [1, 2, 3, 4, 5, 6].map((n) => n <= 2 ? nivel(n) : nivel(n, sinBases)),
    });
    const CORTA = clase({ ...CAMPEON, Id: 32, Nombre: 'Corta', Dote_epica_cada: null, Nivel_max_epico: null, Dotes_adicionales_epicas: null });
    const EPICA = { ...dote(90, 'Fortaleza épica'), Tipos: [{ Id: 5, Nombre: 'Épica', Usado: 1, Solo_epica: true }] };
    const DE_GUERRERO = { ...dote(92, 'Ataque poderoso'), Tipos: [{ Id: 6, Nombre: 'Guerrero', Usado: 1 }] };
    const GENERAL = dote(93, 'Dureza');

    function motor(raza: Raza): NuevoPersonajeService {
        const svc = crear(raza, { Fuerza: 14 });
        svc.setCatalogoClases([...CLASES, CAMPEON, CORTA]);
        svc.setCatalogoDotes([...DOTES, EPICA, DE_GUERRERO, GENERAL]);
        return svc;
    }

    it('pasa de su tabla solo con la progresión épica, con niveles épicos y hasta su máximo; sin ataque base ni salvaciones', () => {
        const humano = motor(HUMANO);
        [1, 2].forEach(() => expect(humano.aplicarSiguienteNivelClase(CAMPEON).aplicado).toBeTrue());
        // NEP 3: su tercer nivel no sería épico.
        expect(humano.evaluarClaseParaSeleccion(CAMPEON).razones[0]).toContain('Solo pasa de su nivel 2 con niveles épicos');

        const svc = motor(SEMIDIOS);
        // Con 19 de ajuste, su 2.º nivel ya es épico (NEP 21): solo el 1.º da ataque base.
        [1, 2].forEach(() => expect(svc.aplicarSiguienteNivelClase(CAMPEON).aplicado).toBeTrue());
        expect(svc.PersonajeCreacion.Ataque_base).toBe('+1');
        [3, 4, 5, 6].forEach(() => expect(svc.aplicarSiguienteNivelClase(CAMPEON).aplicado).toBeTrue());
        expect([svc.PersonajeCreacion.NEP, svc.PersonajeCreacion.Ataque_base]).toEqual([25, '+1']);
        expect(svc.evaluarClaseParaSeleccion(CAMPEON).razones).toEqual(['Nivel máximo alcanzado para esta clase']);

        const corta = motor(SEMIDIOS);
        [1, 2].forEach(() => expect(corta.aplicarSiguienteNivelClase(CORTA).aplicado).toBeTrue());
        expect(corta.evaluarClaseParaSeleccion(CORTA).razones).toEqual(['Nivel máximo alcanzado para esta clase']);
    });

    it('la dote adicional épica, en su hueco y de su lista; se apunta con su hueco', () => {
        const svc = motor(SEMIDIOS);
        const pendientes: Record<number, any[]> = {};
        for (let n = 1; n <= 4; n++) {
            const r = svc.aplicarSiguienteNivelClase(CAMPEON);
            expect(r.aplicado).toBeTrue();
            pendientes[n] = svc.registrarDoteAdicionalEpica(`Campeón nivel ${n}`);
        }
        expect([1, 2, 3].map((n) => pendientes[n].length)).toEqual([0, 0, 0]);
        expect(pendientes[4].length).toBe(1);
        const pendiente = pendientes[4][0];
        expect([pendiente.fuente, pendiente.nivel]).toEqual(['epica', { idClase: 31, nivelClase: 4 }]);
        // No la repite si se vuelve a pedir en el mismo nivel.
        expect(svc.registrarDoteAdicionalEpica('Campeón nivel 4')).toEqual([]);

        const motivo = (d: any) => (svc as any).crearCandidatoDote(d, pendiente).evaluacion.razones as string[];
        expect(motivo(EPICA)).toEqual([]);
        expect(motivo(DE_GUERRERO)).toEqual([]);
        expect(motivo(GENERAL)).toEqual(['No está en la lista de dotes adicionales épicas de Campeón']);

        expect(svc.aplicarDotePendiente(pendiente.id, { idDote: 90, idExtra: 0, extra: '' })).toBeTrue();
        const nivel4 = (svc.PersonajeCreacion.Orden_niveles ?? []).find((n) => n.idClase === 31 && n.nivelClase === 4);
        expect(nivel4?.elecciones?.find((e) => e.tipo === 'dote' && e.idElemento === 90))
            .toEqual(jasmine.objectContaining({ hueco: 'epica', origen: 'Dote adicional épica: Campeón nivel 4' }));
    });

    it('sin ninguna dote de su lista en Rol, el hueco no se ofrece; con el tipo «Épica», cualquier dote épica; y el hueco de cada fuente', () => {
        const svc = motor(SEMIDIOS);
        const subir = (lista: any) => {
            svc.setCatalogoClases([...CLASES, { ...CAMPEON, Dotes_adicionales_epicas: lista }]);
            const campeon = (svc as any).catalogoClases.find((c: Clase) => c.Id === 31);
            while ((svc.PersonajeCreacion.Orden_niveles ?? []).filter((n) => n.idClase === 31).length < 4)
                svc.aplicarSiguienteNivelClase(campeon);
            return svc.registrarDoteAdicionalEpica('Campeón nivel 4');
        };
        // Revisión del máster de la tanda 5a, C1: una lista vacía ya no es «cualquier dote épica».
        expect(subir({ Dotes: [], Tipos: [] })).toEqual([]);
        const hueco = () => (svc as any).huecoDeDote('Dote adicional épica: Campeón nivel 4');
        expect(hueco()).toBeNull();
        const [pendiente] = subir({ Dotes: [], Tipos: [{ Id: 5, Nombre: 'Épica' }] });
        expect(hueco()?.fuente).toBe('epica');
        expect((svc as any).crearCandidatoDote(EPICA, pendiente).evaluacion.razones).toEqual([]);
        expect((svc as any).crearCandidatoDote(GENERAL, pendiente).evaluacion.razones).toEqual(['No está en la lista de dotes adicionales épicas de Campeón']);
        expect((['nivel', 'adicional', 'epica', 'raza', 'raza_dg', 'companero'] as const).map(huecoDeLaFuente))
            .toEqual(['nivel', 'adicional', 'epica', 'raza', 'raza', undefined]);
    });

    it('el hueco épico que se quedó sin elegir sale libre en su nivel y se rellena después, con su lista y su hueco', () => {
        const svc = motor(SEMIDIOS);
        for (let n = 1; n <= 4; n++) {
            expect(svc.aplicarSiguienteNivelClase(CAMPEON).aplicado).toBeTrue();
            const [pendiente] = svc.registrarDoteAdicionalEpica(`Campeón nivel ${n}`);
            if (pendiente)
                svc.omitirDotePendiente(pendiente.id);
        }
        // Un nivel sin nada apuntado no se sabe: con algo en su registro, el 4.º está libre.
        expect(svc.huecosEpicosLibres()).toEqual([]);
        const orden = svc.PersonajeCreacion.Orden_niveles!;
        orden[3].elecciones = [{ tipo: 'rangos', idElemento: 2, valor: 1 } as any];
        expect(svc.huecosEpicosLibres()).toEqual([{ indiceNivel: 3, idClase: 31, nivelClase: 4, origen: 'Campeón nivel 4' }]);
        const pendiente = svc.registrarDoteEpicaEnHuecoLibre(3)!;
        expect([pendiente.fuente, pendiente.nivel, pendiente.alNivel]).toEqual(['epica', { idClase: 31, nivelClase: 4 }, null]);
        expect((svc as any).crearCandidatoDote(GENERAL, pendiente).evaluacion.razones).toEqual(['No está en la lista de dotes adicionales épicas de Campeón']);
        expect(svc.aplicarDotePendiente(pendiente.id, { idDote: 90, idExtra: 0, extra: '' })).toBeTrue();
        expect(orden[3].elecciones?.find((e) => e.tipo === 'dote')).toEqual(jasmine.objectContaining({ idElemento: 90, hueco: 'epica', origen: pendiente.origenFijo }));
        expect(svc.huecosEpicosLibres()).toEqual([]);
        expect(svc.registrarDoteEpicaEnHuecoLibre(3)).toBeNull();
    });

    it('el hueco épico libre se juzga con el personaje de ahora (lo que cumple después), y se apunta en su nivel', () => {
        const HENDEDURA = { ...dote(94, 'Hendedura'), Tipos: [{ Id: 6, Nombre: 'Guerrero', Usado: 1 }],
            Prerrequisitos: { caracteristica: [{ Id_caracteristica: 1, Caracteristica: 'Fuerza', Cantidad: 14, Opcional: 0 }] } };
        const svc = motor(SEMIDIOS);
        svc.setCatalogoDotes([...DOTES, EPICA, DE_GUERRERO, GENERAL, HENDEDURA]);
        for (let n = 1; n <= 6; n++) {
            expect(svc.aplicarSiguienteNivelClase(CAMPEON).aplicado).toBeTrue();
            const [pendiente] = svc.registrarDoteAdicionalEpica(`Campeón nivel ${n}`);
            if (pendiente)
                svc.omitirDotePendiente(pendiente.id);
        }
        // El 4.º, libre; la Fuerza 14 llegó en el 5.º (sin ese incremento, 13).
        const orden = svc.PersonajeCreacion.Orden_niveles!;
        orden[3].elecciones = [{ tipo: 'rangos', idElemento: 2, valor: 1 } as any];
        orden[4].elecciones = [{ tipo: 'incremento', idElemento: 1, valor: 1 } as any];
        orden[5].elecciones = [];
        const pendiente = svc.registrarDoteEpicaEnHuecoLibre(3)!;
        const razones = (p: any) => (svc as any).crearCandidatoDote(HENDEDURA, p).evaluacion.razones as string[];
        expect(razones({ ...pendiente, alNivel: 3 }).length).withContext('con el personaje del 4.º no cumple').toBeGreaterThan(0);
        expect(razones(pendiente)).toEqual([]);
        expect(svc.aplicarDotePendiente(pendiente.id, { idDote: 94, idExtra: 0, extra: '' })).toBeTrue();
        expect(orden[3].elecciones?.find((e) => e.tipo === 'dote')).toEqual(jasmine.objectContaining({ idElemento: 94, hueco: 'epica' }));
    });
});

describe('Los PG que dan las dotes en los cambios de la ficha (reglas épicas, tanda 2): como en la creación, sin contarlos dos veces', () => {
    const HUMANO = crearRaza('Humano');
    const DUREZA = { ...dote(80, 'Dureza'), Modificadores: { Pg_a: 3 } };
    const MEJORADA = { ...dote(81, 'Dureza mejorada'), Modificadores: { Pg_a_n: 1 } };
    const CHAKRA = { ...dote(82, 'Chakra del corazón abierto'), Modificadores: { Pg_por_dg_divisor: 2 } };
    const CATALOGO = [...DOTES, DUREZA, MEJORADA, CHAKRA];
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        { ...motor.PersonajeCreacion, Nombre: 'Tordek', Campana: 'Sin campaña' } as Personaje, { idAlineamiento: 1, idGenero: 1, idDeidad: 0 } as any);
    const conDotes = (...ids: number[]) => ({ colecciones: { dotes: ids.map((idDote) => ({ idDote })) } }) as any;

    it('la diferencia: las dotes nuevas con todos sus DG, las de antes por los DG que gana o pierde y las que se van', () => {
        const svc = catalogos(new NuevoPersonajeService());
        svc.setCatalogoDotes(CATALOGO);
        // Chakra del corazón abierto al llegar al DG 21: ⌊21 ÷ 2⌋, retroactivo.
        expect(svc.cambioDePgPorLasDotes(conDotes(), 20, conDotes(82), 21)).toBe(10);
        // Con un DG más: +1 de Dureza mejorada y el divisor, que solo sube en los DG pares.
        expect(svc.cambioDePgPorLasDotes(conDotes(81, 82), 21, conDotes(81, 82), 22)).toBe(2);
        expect(svc.cambioDePgPorLasDotes(conDotes(81, 82), 22, conDotes(81, 82), 23)).toBe(1);
        // Dureza nueva con el DG nuevo: +3 y +1 de la mejorada.
        expect(svc.cambioDePgPorLasDotes(conDotes(81), 3, conDotes(80, 81), 4)).toBe(4);
        // Perder un DG y la Dureza que vino con él.
        expect(svc.cambioDePgPorLasDotes(conDotes(80, 81), 4, conDotes(81), 3)).toBe(-4);
        // Sin ningún DG antes (la vuelta a la vida con un 1.er nivel nuevo): todo lo que dan con uno.
        expect(svc.cambioDePgPorLasDotes(null, 0, conDotes(80, 81), 1)).toBe(4);
        // Sin dotes de PG, nada.
        expect(svc.cambioDePgPorLasDotes(conDotes(50), 3, conDotes(50, 51), 4)).toBe(0);
    });

    it('la subida: la dote del nivel 3 con todos sus DG y la que ya tenía por el DG nuevo, del cuerpo del motor', () => {
        const svc = crear(HUMANO, {});
        svc.setCatalogoDotes(CATALOGO);
        aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: [MEJORADA, ...DOTES] });
        aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: DOTES });
        const motor = subir(guardar(svc), HUMANO, CLASES, CATALOGO);
        const antes = cuerpo(motor);
        aplicarNivel(motor, GUERRERO, 'Fuerza', undefined, { dotes: [DUREZA] });
        expect(cuerpo(motor).colecciones?.dotes?.map((d) => d.idDote)).toContain(80);
        expect(motor.cambioDePgPorLasDotes(antes, 2, cuerpo(motor), 3)).toBe(3 + 1);
    });

    it('perder un nivel: las dotes que quedan pierden lo que daban por ese DG (Dureza mejorada, -1)', () => {
        const svc = crear(HUMANO, {});
        svc.setCatalogoDotes(CATALOGO);
        aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: [MEJORADA, ...DOTES] });
        aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: DOTES });
        const g = guardar(svc);
        const motor = subir(g, HUMANO, CLASES, CATALOGO);
        const loQueDaban = (m: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, dotes: Array<{ idDote: number; idExtra: number; }>, dgs: number) =>
            MotorDesdeFichaService.prototype.loQueDabanLasDotes.call({ cuerpoDelMotor: (x: NuevoPersonajeService) => cuerpo(x) } as any, m, entrada, dotes, dgs);
        const conDadoGuardado = fichaSinElNivel({ entrada: g.entrada, indice: 1, clase: GUERRERO, caras: motor.carasDadoGolpeDeClase(GUERRERO, 2), dgsAntes: 2 });
        const sinLasDotes = sinLoQueDabanLasDotes(conDadoGuardado, loQueDaban(motor, g.entrada, conDadoGuardado.quitado.dotes, 1));

        const { resultado } = perdidaDelNivel(motor, { loQueDabanLasDotes: loQueDaban, loQueDabanLosRasgos: () => null } as any,
            { entrada: g.entrada, indice: 1, dgs: 2, incremento: null, dote: null });

        expect(resultado.pg.despues).toBe(sinLasDotes.pg.despues - 1);
        expect(resultado.ficha.personaje.puntosGolpe).toBe(toInt(sinLasDotes.ficha.personaje.puntosGolpe) - 1);
    });
});

describe('Las dotes de una clase lanzadora (reglas épicas, tanda 4: Guía del DM, págs. 209-210; MNE, pág. 184)', () => {
    const HUMANO = crearRaza('Humano');
    const conClaseLanzadora = (base: any, extra: Record<string, any>) => ({
        ...base, Repetible: 1, ...extra, Extras_soportados: { ...base.Extras_soportados, Extra_clase_lanzadora: 1 },
    });
    const ISC = conClaseLanzadora(dote(95, 'Capacidad de conjuros mejorada'), {
        Espacio_conjuro_adicional: true, Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'cualquiera', Opcional: 0 }] },
    });
    const CC = conClaseLanzadora(dote(96, 'Conocimiento de conjuros'), {
        Conjuros_conocidos_adicionales: 2, Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'arcano', Opcional: 0 }] },
    });
    // Una clase divina corta: su tabla llega al 1.er nivel de conjuro en su 1.er nivel.
    const SACERDOTE = clase({
        Id: 33, Nombre: 'Sacerdote', Mod_salv_conjuros: 'Sabiduria', Tipo_dado: { Id: 2, Nombre: 'd8' }, Puntos_habilidad: { Id: 1, Valor: 2 },
        Nivel_max_claseo: 2, Conjuros: { Divinos: true }, Habilidades: { Base: [ref(3, 'Concentración')], Custom: [] },
        Desglose_niveles: [nivel(1, { Conjuros_diarios: diarios(3, 1) }), nivel(2, { Conjuros_diarios: diarios(4, 2) })],
    });
    const hueco = (): any => ({ id: 1, fuente: 'nivel', origen: 'Nivel', tipoPermitido: null, estado: 'pendiente', nivel: null });

    function motor(caracteristicas: Partial<Record<Car, number>>, raza: Raza = HUMANO): NuevoPersonajeService {
        const svc = crear(raza, caracteristicas);
        svc.setCatalogoClases([...CLASES, SACERDOTE]);
        svc.setCatalogoDotes([...DOTES, ISC, CC]);
        return svc;
    }

    it('Capacidad de conjuros mejorada: solo con una clase que ya lanza su nivel más alto, con un espacio de 0 a uno más', () => {
        const svc = motor({ Inteligencia: 14 });
        [1, 2].forEach(() => expect(svc.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        // El mago 2 aún no lanza el 2.º nivel, el más alto de su tabla.
        expect((svc as any).crearCandidatoDote(ISC, hueco()).evaluacion)
            .toEqual({ estado: 'blocked_failed', razones: ['No lanza conjuros del nivel más alto de ninguna clase.'], advertencias: [] });

        expect(svc.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue();
        const candidato = (svc as any).crearCandidatoDote(ISC, hueco());
        expect(candidato.evaluacion.estado).toBe('eligible');
        expect(candidato.extrasDisponibles).toEqual([0, 1, 2, 3].map((n) => ({ Id: 9, Nombre: 'Mago', Nivel_espacio_conjuro: n })));

        (svc as any).dotesPendientes = [hueco()];
        const sinNivel = { idDote: 95, idExtra: 9, extra: 'Mago' };
        expect(svc.aplicarDotePendiente(1, sinNivel)).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { ...sinNivel, nivelEspacioConjuro: 4 })).toBeFalse();
        expect(svc.aplicarDotePendiente(1, { ...sinNivel, nivelEspacioConjuro: 3 })).toBeTrue();
        const tomada = (svc.PersonajeCreacion.DotesContextuales ?? []).find((d) => d.Dote.Id === 95);
        expect([tomada?.Contexto.Id_extra, (tomada?.Contexto as any)?.Nivel_espacio_conjuro]).toEqual([9, 3]);

        // El alta la manda con su nivel.
        const { entrada } = guardar(svc);
        expect((entrada.colecciones?.dotes ?? []).find((d) => d.idDote === 95)).toEqual(jasmine.objectContaining({ idExtra: 9, nivelEspacioConjuro: 3 }));
    });

    it('con un espacio de uno más que el más alto, la siguiente llega a uno más todavía si la característica lo lanza (C1)', () => {
        const tomarEspacio = (svc: NuevoPersonajeService, nivel: number, origen: string) => {
            (svc as any).dotesPendientes = [{ ...hueco(), origen }];
            return svc.aplicarDotePendiente(1, { idDote: 95, idExtra: 9, extra: 'Mago', nivelEspacioConjuro: nivel });
        };
        const niveles = (svc: NuevoPersonajeService) => (svc as any).crearCandidatoDote(ISC, hueco()).extrasDisponibles
            .map((e: any) => e.Nivel_espacio_conjuro);
        // Int 14 lanza el 3.º (10 + 3): con ese espacio, la siguiente llega al 4.º, y con este (Int 14 = 10 + 4), al 5.º.
        const svc = motor({ Inteligencia: 14 });
        [1, 2, 3].forEach(() => expect(svc.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        expect(tomarEspacio(svc, 3, 'Nivel 3')).toBeTrue();
        expect(niveles(svc)).toEqual([0, 1, 2, 3, 4]);
        expect(tomarEspacio(svc, 5, 'Nivel 6')).toBeFalse();
        expect(tomarEspacio(svc, 4, 'Nivel 6')).toBeTrue();
        expect(niveles(svc)).toEqual([0, 1, 2, 3, 4, 5]);
        // Int 12 lanza el 2.º pero no el 3.º: el espacio de nivel 3 no sube el escalón.
        const justo = motor({ Inteligencia: 12 });
        [1, 2, 3].forEach(() => expect(justo.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        expect(tomarEspacio(justo, 3, 'Nivel 3')).toBeTrue();
        expect(niveles(justo)).toEqual([0, 1, 2, 3]);
    });

    it('sin la característica para lanzar su nivel más alto, no cumple', () => {
        const svc = motor({ Inteligencia: 11 });
        [1, 2, 3].forEach(() => expect(svc.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        expect((svc as any).crearCandidatoDote(ISC, hueco()).evaluacion.estado).toBe('blocked_failed');
    });

    it('Conocimiento de conjuros: solo con una clase arcana', () => {
        const sacerdote = motor({ Sabiduria: 12 });
        expect(sacerdote.aplicarSiguienteNivelClase(SACERDOTE).aplicado).toBeTrue();
        expect((sacerdote as any).crearCandidatoDote(CC, hueco()).evaluacion.razones)
            .toEqual(['No lanza conjuros del nivel más alto de ninguna clase de conjuros arcanos.']);
        // Capacidad de conjuros mejorada sí, con su clase divina.
        expect((sacerdote as any).crearCandidatoDote(ISC, hueco()).extrasDisponibles.map((e: any) => e.Nivel_espacio_conjuro)).toEqual([0, 1, 2]);

        const mago = motor({ Inteligencia: 14 });
        [1, 2, 3].forEach(() => expect(mago.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        const candidato = (mago as any).crearCandidatoDote(CC, hueco());
        expect([candidato.evaluacion.estado, candidato.extrasDisponibles]).toEqual(['eligible', [{ Id: 9, Nombre: 'Mago' }]]);
    });

    it('el dragón épico gana Capacidad de conjuros mejorada cada 3 niveles de lanzador por encima del 20, solo esa dote', () => {
        const dragon = {
            ...crearRaza('Dragón de fuerza'), Dotes_epicas_sin_nivel_epico: true,
            Lanzamiento: { Clase: { Id: 8, Nombre: 'Hechicero' }, Nivel: 26, Listas: [] },
            Dotes_por_nivel_lanzador: [{ Dote: { Id: 95, Nombre: 'Capacidad de conjuros mejorada' }, Desde: 20, Cada: 3 }],
        } as unknown as Raza;
        const svc = motor({ Carisma: 14 }, dragon);
        expect((svc as any).dotesPorNivelLanzadorDeRaza().map((d: any) => d.nivelLanzador)).toEqual([23, 26]);
        // Con 3 aumentos de prestigio de su hechicero (un archimago, C7), lanza al 29: una más.
        (svc as any).bonusNivelLanzadorPorClase = { hechicero: 3 };
        expect((svc as any).dotesPorNivelLanzadorDeRaza().map((d: any) => d.nivelLanzador)).toEqual([23, 26, 29]);
        (svc as any).bonusNivelLanzadorPorClase = {};

        const creadas = svc.registrarDotesPendientesPorRazaExtras('Dragón de fuerza').filter((p) => p.soloDote);
        expect(creadas.map((p) => (svc as any).construirOrigenDoteDesdePendiente(p))).toEqual([
            'Dote adicional de raza: Dragón de fuerza (nivel de lanzador 23)', 'Dote adicional de raza: Dragón de fuerza (nivel de lanzador 26)']);
        // No las repite.
        expect(svc.registrarDotesPendientesPorRazaExtras('Dragón de fuerza').filter((p) => p.soloDote)).toEqual([]);

        // Solo esa dote, con su hechicero racial (el más alto de su tabla, aunque aún no haya elegido sus conjuros).
        expect((svc as any).crearCandidatoDote(dote(50, 'Dote 50'), creadas[0]).evaluacion.razones)
            .toEqual(['En este hueco solo va Capacidad de conjuros mejorada (la que da su raza por su nivel de lanzador).']);
        const candidato = (svc as any).crearCandidatoDote(ISC, creadas[0]);
        expect(candidato.evaluacion.estado).toBe('eligible');
        expect(candidato.extrasDisponibles.map((e: any) => `${e.Nombre} ${e.Nivel_espacio_conjuro}`)).toEqual(['Hechicero 0', 'Hechicero 1', 'Hechicero 2', 'Hechicero 3']);
    });
});

describe('Los conjuros conocidos de más de Conocimiento de conjuros (reglas épicas, tanda 4b: Guía del DM, pág. 210)', () => {
    const HUMANO = crearRaza('Humano');
    const CC = {
        ...dote(96, 'Conocimiento de conjuros'), Repetible: 1, Conjuros_conocidos_adicionales: 2,
        Extras_soportados: { ...dote(96, '').Extras_soportados, Extra_clase_lanzadora: 1 },
    };
    const hueco = (origen = 'Nivel'): any => ({ id: 1, fuente: 'nivel', origen, tipoPermitido: null, estado: 'pendiente', nivel: null });
    const tomarConocimiento = (svc: NuevoPersonajeService, origen = 'Nivel') => {
        // En el nivel en curso, como el hueco de una dote del nivel.
        (svc as any).dotesPendientes = [{ ...hueco(origen), nivel: (svc as any).nivelEnCurso }];
        return svc.aplicarDotePendiente(1, { idDote: 96, idExtra: 9, extra: 'Mago' });
    };

    /** Un mago 3 (Int 14) con la sesión de su 3.er nivel abierta y Conocimiento de conjuros con su clase. */
    function magoConConocimiento(): NuevoPersonajeService {
        const svc = crear(HUMANO, { Inteligencia: 14 });
        svc.setCatalogoDotes([...DOTES, CC]);
        [1, 2, 3].forEach(() => expect(svc.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue());
        expect(tomarConocimiento(svc)).toBeTrue();
        return svc;
    }

    it('2 por cada vez que la tiene con la clase, de cualquier nivel que lance en ella, tras los del nivel y sin hacer falta elegirlos', () => {
        const svc = magoConConocimiento();
        expect(svc.conjurosDeDotesPendientes().map((p) => [p.dote.nombre, p.clase.Nombre, p.pendientes])).toEqual([['Conocimiento de conjuros', 'Mago', 2]]);
        expect(svc.abrirConjurosDeDotesEnLaSesion('dotes')).toBeTrue();
        const sesion = svc.getConjurosSesionActual();
        const deLaDote = sesion.entradas[sesion.entradas.length - 1];
        expect([sesion.entradas.length, deLaDote.idDote, deLaDote.origen, deLaDote.cupoPendiente.total]).toEqual([2, 96, 'Conocimiento de conjuros', 2]);
        // Del 0 al 2.º (el más alto que lanza el mago 3), de su lista.
        expect([deLaDote.nivelesPorConjuro[101], deLaDote.nivelesPorConjuro[111], deLaDote.nivelesPorConjuro[121]]).toEqual([0, 1, 2]);
        expect(deLaDote.elegiblesIds).not.toContain(211);

        // Los del nivel, primero (y hay que elegirlos); los de la dote, después, y se puede seguir sin ellos.
        expect(svc.puedeCerrarSesionConjuros()).toBeFalse();
        for (let i = 0; i < 5 && svc.getConjurosSesionActual().entradas[0].cupoPendiente.total > 0; i++)
            expect(svc.seleccionarConjuroSesion(svc.filtrarConjurosDisponibles()[0].Id)).toBeTrue();
        expect(svc.puedeCerrarSesionConjuros()).toBeTrue();
        // Lo elegido para el nivel no se ofrece en la dote.
        const delNivel = svc.getConjurosSesionActual().entradas[0].seleccionadosIds;
        expect(svc.filtrarConjurosDisponibles().map((c) => c.Id)).not.toContain(delNivel[0]);
        expect(svc.seleccionarConjuroSesion(delNivel[0])).toBeFalse();
        expect(svc.seleccionarConjuroSesion(121)).toBeTrue();
        svc.cerrarSesionConjuros();

        const invisibilidad = svc.PersonajeCreacion.Conjuros.find((c) => c.Id === 121) as any;
        expect([invisibilidad?.Id_dote, invisibilidad?.Clase_origen, invisibilidad?.Origen]).toEqual([96, 'Mago', 'Conocimiento de conjuros']);
        expect(svc.conjurosDeDotesPendientes().map((p) => p.pendientes)).toEqual([1]);

        // Otra vez con la clase: 2 más.
        expect(tomarConocimiento(svc, 'Otro nivel')).toBeTrue();
        expect(svc.conjurosDeDotesPendientes().map((p) => p.pendientes)).toEqual([3]);
    });

    it('el alta lo manda con su dote, y la subida lo lee y ofrece el que falta en la sesión del nivel', () => {
        const svc = magoConConocimiento();
        svc.abrirConjurosDeDotesEnLaSesion('dotes');
        while (svc.getConjurosSesionActual().entradas[0].cupoPendiente.total > 0)
            svc.seleccionarConjuroSesion(svc.filtrarConjurosDisponibles()[0].Id);
        expect(svc.seleccionarConjuroSesion(121)).toBeTrue();
        svc.cerrarSesionConjuros();
        const guardado = guardar(svc);
        const conocidos = guardado.entrada.colecciones?.conjurosConocidos ?? [];
        expect(conocidos.find((c) => c.idConjuro === 121)).toEqual({ idConjuro: 121, idClase: 9, origen: 'Conocimiento de conjuros', copiado: false, idDote: 96 });
        expect(conocidos.filter((c) => c.idConjuro !== 121).every((c) => c.idDote === undefined)).toBeTrue();

        const subida = subir(guardado, HUMANO, CLASES, [...DOTES, CC]);
        expect((subida.PersonajeCreacion.Conjuros.find((c) => c.Id === 121) as any)?.Id_dote).toBe(96);
        expect(subida.conjurosDeDotesPendientes().map((p) => p.pendientes)).toEqual([1]);
        expect(subida.aplicarSiguienteNivelClase(MAGO).aplicado).toBeTrue();
        const sesion = subida.getConjurosSesionActual();
        expect(sesion.entradas.map((e) => e.idDote ?? 0)).toEqual([0, 96]);
        expect(sesion.entradas[1].cupoPendiente.total).toBe(1);
        expect(sesion.entradas[1].elegiblesIds).not.toContain(121);
    });

    it('el hechicero épico sin conocidos nuevos en el nivel abre la sesión solo con los de la dote', () => {
        const svc = magoConConocimiento();
        // Sin sesión del nivel (ya cerrada) y con los de la dote pendientes.
        (svc as any).estadoFlujo.conjuros = { ...(svc as any).estadoFlujo.conjuros, activa: false, entradas: [] };
        expect(svc.abrirConjurosDeDotesEnLaSesion('clases')).toBeTrue();
        const sesion = svc.getConjurosSesionActual();
        expect([sesion.activa, sesion.returnStep, sesion.entradas.length]).toEqual([true, 'clases', 1]);
        expect(svc.puedeCerrarSesionConjuros()).toBeTrue();
        expect(conElPasoDeConjurosDeDotes<string>(svc, ['clase', 'dotes', 'resumen'])).toEqual(['clase', 'dotes', 'conjuros', 'resumen']);
        expect(conElPasoDeConjurosDeDotes<string>(svc, ['clase', 'dotes', 'conjuros', 'resumen'])).toEqual(['clase', 'dotes', 'conjuros', 'resumen']);
        expect(mensajeConjurosDeDote(sesion.entradas[0])).toBe('Conocimiento de conjuros (Mago): te quedan 2 por elegir; puedes dejarlos para más adelante.');
    });

    it('los que pasan de su cupo o se quedan sin su dote se van con ella; el que entra por uno de ellos ocupa su sitio', () => {
        const svc = magoConConocimiento();
        const deLaDote = (id: number) => ({ ...CONJUROS.find((c) => c.Id === id)!, Clase_origen: 'Mago', Origen_clase: 'Mago', Id_dote: 96 } as Conjuro);
        svc.PersonajeCreacion.Conjuros = [deLaDote(111), deLaDote(112), deLaDote(113)];
        expect(svc.conjurosSinLosDeDotesDeMas().map((c) => c.Id)).toEqual([111, 112]);
        svc.PersonajeCreacion.DotesContextuales = (svc.PersonajeCreacion.DotesContextuales ?? []).filter((d) => d.Dote.Id !== 96);
        expect(svc.conjurosSinLosDeDotesDeMas()).toEqual([]);

        // El reciclaje de la dote: fuera sus conocidos (con el motor, también los que sobran de la que queda).
        const entrada = {
            personaje: {}, colecciones: {
                dotes: [{ idDote: 96, idExtra: 9, origen: 'A' }, { idDote: 96, idExtra: 9, origen: 'B' }],
                conjurosConocidos: [{ idConjuro: 101, idClase: 9 }, ...[111, 112, 113, 114].map((id) => ({ idConjuro: id, idClase: 9, idDote: 96 }))],
            },
        } as unknown as PersonajeCreateRequestDto;
        const reciclaje = { tipo: 'dote', quita: { idDote: 96, idExtra: 9, orden: null }, pone: { idDote: 50, idExtra: 0 } } as const;
        const sinMotor = fichaConElReciclaje(entrada, reciclaje, { origenDote: 'B' });
        expect(sinMotor.colecciones?.conjurosConocidos?.map((c) => c.idConjuro)).toEqual([101, 111, 112, 113, 114]);
        const motor = {
            antes: { colecciones: { conjurosConocidos: entrada.colecciones!.conjurosConocidos } },
            despues: { colecciones: { conjurosConocidos: entrada.colecciones!.conjurosConocidos!.slice(0, 3) } },
        } as unknown as { antes: PersonajeCreateRequestDto; despues: PersonajeCreateRequestDto; };
        const conMotor = fichaConElReciclaje(entrada, reciclaje, { origenDote: 'B', motor });
        expect(conMotor.colecciones?.conjurosConocidos?.map((c) => c.idConjuro)).toEqual([101, 111, 112]);
        expect(sinLosConjurosDeDotesQueSeVan(entrada.colecciones!.conjurosConocidos, [])).toEqual([{ idConjuro: 101, idClase: 9 }]);

        // El reciclaje de conocidos: el que entra por uno de la dote, con ella.
        const conocidos = fichaConElReciclaje(entrada, { tipo: 'conjuros', cambios: [{ idClase: 9, olvida: 111, aprende: 121 }] })
            .colecciones?.conjurosConocidos ?? [];
        expect(conocidos.find((c) => c.idConjuro === 121)).toEqual({ idConjuro: 121, idClase: 9, idDote: 96 });
    });

    it('al perder el nivel de la dote, el mago conserva en su libro sus conocidos, ya sin ella', () => {
        const svc = magoConConocimiento();
        svc.abrirConjurosDeDotesEnLaSesion('dotes');
        while (svc.getConjurosSesionActual().entradas[0].cupoPendiente.total > 0)
            svc.seleccionarConjuroSesion(svc.filtrarConjurosDisponibles()[0].Id);
        expect(svc.seleccionarConjuroSesion(121)).toBeTrue();
        svc.cerrarSesionConjuros();
        const { entrada } = guardar(svc);
        const ultimo = (entrada.niveles ?? []).length - 1;
        expect((entrada.niveles ?? [])[ultimo].elecciones).toEqual(jasmine.arrayContaining([
            jasmine.objectContaining({ tipo: 'dote', idElemento: 96, idExtra: 9 }),
            jasmine.objectContaining({ tipo: 'conjuro', idElemento: 121, idExtra: 9, origen: 'Conocimiento de conjuros' }),
        ]));
        const { ficha } = fichaSinElNivel({ entrada, indice: ultimo, clase: MAGO, caras: 4, dgsAntes: 3 });
        expect((ficha.colecciones?.dotes ?? []).some((d) => d.idDote === 96)).toBeFalse();
        expect(ficha.colecciones?.conjurosConocidos?.find((c) => c.idConjuro === 121)).toEqual({ idConjuro: 121, idClase: 9, origen: 'Conocimiento de conjuros', copiado: false });
    });
});

describe('Las líneas de sangre en la creación, la subida y la pérdida de un nivel', () => {
    const HUMANO = crearRaza('Humano');
    const LINEA = normalizeRacial(lineaDeSangreApi());
    const DE_LINEA = normalizeClase(claseDeLineaApi());
    const DE_OTRA = normalizeClase(claseDeLineaApi(954, [12]));
    const TODAS = [...CLASES, DE_LINEA, DE_OTRA];
    const cuerpo = (motor: NuevoPersonajeService) => new PersonajeService({ currentUser: null } as any, {} as any).construirPayloadCreacionDesdePersonaje(
        motor.PersonajeCreacion, { idAlineamiento: 1, idGenero: 1, idDeidad: 0, catalogos: { clases: TODAS.map((c) => ({ id: c.Id, nombre: c.Nombre })) } } as any,
        null, motor.getProgresionLanzadorPersistible());
    /** Un humano con la línea y esos niveles, en orden. */
    const conNiveles = (...clases: Clase[]) => {
        const svc = crear(HUMANO, {});
        svc.setCatalogoClases(TODAS);
        expect(svc.elegirLineaDeSangre(LINEA)).toBeTrue();
        clases.forEach((c) => aplicarNivel(svc, c, 'Destreza'));
        return svc;
    };
    const ids = (svc: NuevoPersonajeService) => (svc.PersonajeCreacion.Raciales ?? []).map((r) => toInt(r.Id));
    const estado = (svc: NuevoPersonajeService) => svc.PersonajeCreacion.Linea_de_sangre!;

    it('sin línea no se ofrece su clase; con ella, solo la de su fuerza y nunca de primer nivel', () => {
        const sin = crear(HUMANO, {});
        sin.setCatalogoClases(TODAS);
        aplicarNivel(sin, GUERRERO);
        expect(sin.evaluarClaseParaSeleccion(DE_LINEA).estado).not.toBe('eligible');
        const svc = conNiveles();
        expect(svc.evaluarClaseParaSeleccion(DE_LINEA).estado).not.toBe('eligible');
        expect(svc.aplicarSiguienteNivelClase(DE_LINEA).aplicado).toBeFalse();
        aplicarNivel(svc, GUERRERO);
        expect(svc.evaluarClaseParaSeleccion(DE_LINEA).estado).toBe('eligible');
        expect(svc.evaluarClaseParaSeleccion(DE_OTRA).estado).not.toBe('eligible');
        expect(svc.elegirLineaDeSangre(null)).toBeFalse();
    });

    it('sus rasgos llegan con el nivel, y se paran y le cuestan un 20 % de PX fuera de plazo', () => {
        const svc = conNiveles(GUERRERO);
        expect(svc.PersonajeCreacion.Fuerza).toBe(11);
        expect(ids(svc)).toContain(901);
        aplicarNivel(svc, GUERRERO, 'Destreza');
        expect(ids(svc)).toContain(902);
        expect(estado(svc).fueraDePlazo).toBeFalse();
        aplicarNivel(svc, GUERRERO, 'Destreza');
        expect([estado(svc).nivel, estado(svc).alcance, estado(svc).fueraDePlazo]).toEqual([3, 2, true]);
        expect(ids(svc)).not.toContain(903);
        expect(svc.penalizacionExperiencia().porcentaje).toBe(20);
        // Se pone al día con el nivel de su clase.
        aplicarNivel(svc, DE_LINEA, 'Destreza');
        expect([estado(svc).nivel, estado(svc).alcance, estado(svc).fueraDePlazo]).toEqual([3, 3, false]);
        expect(ids(svc)).toContain(903);
        expect(svc.penalizacionExperiencia().porcentaje).toBe(0);
    });

    it('el nivel de línea cuenta para el NEP y no da DG, ataque, dote ni incremento', () => {
        const svc = conNiveles(GUERRERO, GUERRERO);
        const { Ataque_base: ataque, NEP: nep } = svc.PersonajeCreacion;
        const dgs = svc.nivelDeProgresionDe(svc.PersonajeCreacion);
        const vida = svc.calcularVidaFinalAleatoria().detalle?.dados?.length;
        expect(svc.aplicarSiguienteNivelClase(DE_LINEA).aplicado).toBeTrue();
        expect(toInt(svc.PersonajeCreacion.NEP)).toBe(toInt(nep) + 1);
        expect(svc.PersonajeCreacion.Ataque_base).toBe(ataque);
        expect(svc.calcularVidaFinalAleatoria().detalle?.dados?.length).toBe(vida);
        expect(svc.nivelDeProgresionDe(svc.PersonajeCreacion)).toBe(dgs);
        expect(svc.registrarDotesPendientesPorProgresion('Línea')).toEqual([]);
        svc.registrarAumentosPendientesPorProgresion('Línea');
        expect(svc.getAumentosCaracteristicaPendientes()).toEqual([]);
    });

    it('la dote que ya tiene la cambia por otra', () => {
        // La 50 es la primera que elige el humano en su primer nivel.
        const svc = conNiveles(GUERRERO, GUERRERO);
        const suyas = (svc.PersonajeCreacion.DotesContextuales ?? []).map((d) => toInt(d.Dote.Id));
        expect(suyas.filter((id) => id === 50).length).toBe(1);
        const deLaLinea = (svc.PersonajeCreacion.DotesContextuales ?? []).filter((d) => `${(d.Contexto as any).Origen}`.startsWith('Dote adicional: Dote de la línea'));
        expect(deLaLinea.length).toBe(1);
        // Con un nivel menos, se va con su rasgo.
        expect(svc.rasgosAlPerderUnNivel(GUERRERO.Id).dotes.map((d) => d.idDote)).toEqual([toInt(deLaLinea[0].Dote.Id)]);
    });

    it('la subida: el rasgo que sustituye al anterior, sin sumar los dos, y la elección que se guarda con su línea', () => {
        const svc = conNiveles(GUERRERO, GUERRERO, DE_LINEA, GUERRERO);
        const motor = subir(guardar(svc), HUMANO, TODAS);
        expect(estado(motor).niveles).toBe(1);
        const fuerza = motor.PersonajeCreacion.Fuerza;
        expect(fuerza).toBe(svc.PersonajeCreacion.Fuerza);
        aplicarNivel(motor, GUERRERO, 'Destreza');
        expect(motor.PersonajeCreacion.Fuerza).toBe(fuerza + 1);
        expect(ids(motor)).toContain(904);
        expect(ids(motor)).not.toContain(901);

        const otra = subir(guardar(motor), HUMANO, TODAS);
        aplicarNivel(otra, GUERRERO, 'Destreza');
        const [pendiente, ...mas] = otra.getEleccionesRacialesPendientes();
        expect(mas).toEqual([]);
        expect(pendiente.opciones.map((r) => toInt(r.Id))).toEqual([905, 906]);
        expect(otra.aplicarEleccionRacialPendiente(pendiente.clave, 906)).toBeTrue();
        expect(otra.getEleccionesRacialesPendientes()).toEqual([]);
        expect(cuerpo(otra).colecciones?.raciales).toContain(jasmine.objectContaining({ idRacial: 906, origen: LINEA.Nombre }));
    });

    it('perder un nivel deshace lo que daba el rasgo que se va', () => {
        const svc = conNiveles(GUERRERO, GUERRERO, DE_LINEA, GUERRERO, GUERRERO);
        const g = guardar(svc);
        const motor = subir(g, HUMANO, TODAS);
        const fuerza = motor.PersonajeCreacion.Fuerza;
        const servicio = {
            loQueDabanLasDotes: () => null,
            loQueDabanLosRasgos: (m: NuevoPersonajeService, entrada: PersonajeCreateRequestDto, idClase: number) =>
                MotorDesdeFichaService.prototype.loQueDabanLosRasgos.call({ cuerpoDelMotor: (x: NuevoPersonajeService) => cuerpo(x) } as any, m, entrada, idClase),
        } as any;
        const { resultado } = perdidaDelNivel(motor, servicio, { entrada: g.entrada, indice: 4, dgs: 4, incremento: null, dote: null });
        expect(resultado.ficha.caracteristicas.fuerza.valor).toBe(g.entrada.caracteristicas.fuerza.valor - 1);
        // El motor se queda como estaba.
        expect(motor.PersonajeCreacion.Fuerza).toBe(fuerza);
        expect(ids(motor)).toContain(904);
    });
});

describe('Quitar una plantilla con el motor de la creación (API 1.128.0)', () => {
    const HUMANO = crearRaza('Humano');
    const MUERTO: TipoCriatura = { ...TIPO, Id: 6, Nombre: 'Muerto viviente', Pierde_constitucion: true } as TipoCriatura;
    const ALERTA = { ...dote(61, 'Alerta') };
    const CON_DOTES = [...DOTES, ALERTA];
    const racial = (id: number, nombre: string) => ({
        Id: id, Nombre: nombre, Descripcion: '', Oficial: true, Opcional: 0, Dotes: [], Caracteristicas: [], Salvaciones: [],
        Sortilegas: [], Ataques: [], Prerrequisitos_flags: {}, Prerrequisitos: {}, Habilidades: { Base: [], Custom: [] },
    });
    const BASE = plantillaApiDeEjemplo({
        Dotes: [], Habilidades: [], Sortilegas: [], Raciales: [], Ataques_especiales: [], Subtipos: [], Modificacion_tamano: null,
        Licantronia_dg: null, Nacimiento: false, Ajuste_nivel: 0, Reduccion_dano: '',
        Modificadores_caracteristicas: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 0 },
        Prerrequisitos: { ...plantillaApiDeEjemplo().Prerrequisitos, caracteristica: [], criaturas_compatibles: [], tamano_minimo: [], subtipo_prohibido: [] },
    }) as Plantilla;
    // Muerto viviente, d12, +6 a la Fuerza, una dote condicional y dos rasgos, uno de los cuales se queda para siempre.
    const TUMBA = {
        ...BASE, Id: 8, Nombre: 'De la tumba', Ajuste_nivel: 4, Actualiza_dg: true, Tipo_dado: { Id_tipo_dado: 5, Nombre: 'd12' },
        Modificadores_caracteristicas: { ...BASE.Modificadores_caracteristicas, Fuerza: 6 },
        Dotes: [{ Dote: ALERTA, Contexto: { Entidad: 'plantilla', Id_plantilla: 8, Id_extra: 0, Extra: '', Dg: 0, Solo_si_cumple: true, Adicional: true } }],
        Raciales: [{ Racial: racial(70, 'Frío de la tumba'), Dg: 0 }, { Racial: racial(71, 'Ojo perdido'), Dg: 0 }],
        Compatibilidad_tipos: [{ Id_tipo_comp: 1, Id_tipo_nuevo: 6, Tipo_comp: 'Humanoide', Tipo_nuevo: 'Muerto viviente', Tipo_nuevo_comodin: null, Opcional: 0 }],
        Se_pierde: { Causas: [], Conserva: [{ Id: 71, Nombre: 'Ojo perdido' }] },
    } as unknown as Plantilla;
    // Un licántropo: 2 DG de animal (d8), con +4 a la Constitución en su forma.
    const LOBO = { ...BASE, Id: 9, Nombre: 'Lobuno', Ajuste_nivel: 2, Modificadores_forma_animal: { Fuerza: 0, Destreza: 0, Constitucion: 4 },
        Licantronia_dg: { Id_dado: 3, Dado: 'd8', Multiplicador: 2, Suma: 0, Tipo_criatura: { Id: 2, Nombre: 'Animal', Puntos_habilidad: 2 } } } as unknown as Plantilla;

    const conTodo = (svc: NuevoPersonajeService) => {
        svc.setCatalogoTiposCriatura([TIPO, MUERTO]);
        svc.setCatalogoDotes(CON_DOTES);
        return svc;
    };
    const personajes = new PersonajeService({ currentUser: null } as any, {} as any);
    const motorSvc = { cuerpoDelMotor: (svc: NuevoPersonajeService, entrada: PersonajeCreateRequestDto) =>
        MotorDesdeFichaService.prototype.cuerpoDelMotor.call({ personajeSvc: personajes } as any, svc, entrada) } as unknown as MotorDesdeFichaService;
    const hidratado = (guardado: { entrada: PersonajeCreateRequestDto; personaje: Personaje; }, plantillas: Plantilla[]) => {
        const svc = conTodo(catalogos(new NuevoPersonajeService()));
        svc.iniciarSubidaDesdeFicha({ personaje: JSON.parse(JSON.stringify(guardado.personaje)), entrada: guardado.entrada, raza: HUMANO, plantillas });
        return svc;
    };
    const guerrero = (plantilla: Plantilla | null, niveles = 2) => {
        const svc = conTodo(crear(HUMANO, { Fuerza: 15, Constitucion: 14 }));
        if (plantilla) {
            expect(svc.agregarPlantillaSeleccion(plantilla)).toBeTrue();
            svc.confirmarSeleccionActualPlantillas();
        }
        for (let i = 0; i < niveles; i++)
            aplicarNivel(svc, GUERRERO, 'Fuerza', undefined, { dotes: DOTES });
        return guardar(svc);
    };
    const calcular = (guardado: { entrada: PersonajeCreateRequestDto; personaje: Personaje; }, plantilla: Plantilla, puntuaciones = {}) => calcularSinLaPlantilla(
        hidratado(guardado, [plantilla]), motorSvc, { pj: guardado.personaje, entrada: guardado.entrada, experiencia: { nivel: 6, px: 15000 } as any }, plantilla, puntuaciones)!;

    it('la que tiene desde la creación: todo lo que le daba se va, menos el rasgo que se queda, y recupera la Constitución', () => {
        const con = guerrero(TUMBA);
        const sin = guerrero(null).entrada;
        con.entrada.decisionesHomebrew = [{ tipo: 'requisitos_plantilla', idElemento: 8 } as any, { tipo: 'requisitos_plantilla', idElemento: 99 } as any];
        con.entrada.caracteristicas.constitucion = { ...con.entrada.caracteristicas.constitucion, valor: 0, perdido: true } as any;
        expect(con.entrada.personaje.idTipoCriatura).toBe(6);
        expect(con.entrada.colecciones?.dotes?.map((d) => d.idDote)).toContain(61);

        const { ficha, cambios, sinPuntuacion } = calcular(con, TUMBA, { Constitucion: 14 });
        expect(sinPuntuacion).toEqual(['Constitucion']);
        expect(ficha.caracteristicas.constitucion).toEqual(jasmine.objectContaining({ valor: 14, perdido: false }));
        expect(ficha.caracteristicas.fuerza.valor).toBe(sin.caracteristicas.fuerza.valor);
        expect(ficha.personaje.idTipoCriatura).toBe(1);
        expect(ficha.colecciones?.plantillas).toEqual([]);
        expect(ficha.colecciones?.dotes).toEqual(sin.colecciones?.dotes);
        expect(ficha.colecciones?.raciales).toEqual([{ idRacial: 71, origen: 'De la tumba' }]);
        expect(ficha.modificadores?.salvaciones).toEqual(sin.modificadores?.salvaciones);
        expect(ficha.decisionesHomebrew?.map((d) => d.idElemento)).toEqual([99]);
        expect([ficha.niveles, ficha.colecciones?.clases, ficha.personaje.idAlineamiento]).toEqual([con.entrada.niveles, con.entrada.colecciones?.clases, 1]);
        const linea = (que: string) => cambios.filter((x) => x.que === que).map((x) => [x.antes, x.ahora])[0];
        expect(linea('NEP')).toEqual(['6', '2']);
        expect(linea('Constitución')).toEqual(['Sin ella', '14']);
        expect(linea('Tipo')).toEqual(['Muerto viviente', 'Humanoide']);
        expect(linea('Pierde las dotes')).toEqual(['Alerta', '']);
        expect(linea('Pierde los rasgos')).toEqual(['Frío de la tumba', '']);

        // Con su puntuación guardada, vuelve esa sin preguntar.
        con.entrada.caracteristicas.constitucion = { ...con.entrada.caracteristicas.constitucion, valor: 12, perdido: true } as any;
        const guardada = calcular(con, TUMBA);
        expect([guardada.sinPuntuacion, guardada.ficha.caracteristicas.constitucion.valor]).toEqual([[], 12]);
    });

    it('corregir después la ficha conserva el rasgo que se quedó, aunque su origen sea la plantilla que ya no tiene', () => {
        const con = guerrero(TUMBA);
        const svc = hidratado(con, [TUMBA]);
        expect(svc.quitarPlantillaDeLaFicha(99)).toBeNull();
        expect(svc.quitarPlantillaDeLaFicha(8, { Constitucion: 14 })).toEqual(['Constitucion']);
        const sinElla = guardar(svc);
        const correccion = hidratado(sinElla, []);
        correccion.quitarDotePorId(50, 0);
        expect(motorSvc.cuerpoDelMotor(correccion, sinElla.entrada).colecciones?.raciales).toEqual([{ idRacial: 71, origen: 'De la tumba' }]);
    });

    it('la que da DG: se van con lo que salió en ellos y dice lo que le sobra', () => {
        const con = guerrero(LOBO, 2);
        con.entrada.colecciones!.plantillas = [{ idPlantilla: 9, tiradas: [5, 1] }];
        con.entrada.personaje.puntosGolpe = 50;
        con.personaje.Nivel_personaje = 4;
        const { ficha, sobra } = calcular(con, LOBO);
        // Con 14, +4 en su forma: +4 por DG.
        expect(ficha.personaje.puntosGolpe).toBe(50 - 9 - 5);
        expect(sobra).toEqual(['1 dote', '1 aumento de característica']);
        expect(loQueLeSobra(6, 2)).toEqual(['1 aumento de característica']);
        expect(loQueLeSobra(5, 0)).toEqual([]);
    });

    it('los PG: deshace la adquisición en los DG de antes y pasa al suyo los tirados ya con el dado de la plantilla', () => {
        const nivelDe = (tirada: number | null, idSesion: number, maximo = false) => ({ idClase: 7, nivelClase: 1, idSesion, pg: { tirada, maximo } });
        const comunes = { dgsAntes: 3, modConAntes: 2, modConDespues: 0, carasClaseAntes: () => 8, carasClaseDespues: () => 12, carasRacialAntes: 8, carasRacialDespues: 8 };
        const entrada = (pg: number, plantillas: any[], ...niveles: any[]) => ({ personaje: { puntosGolpe: pg }, niveles, colecciones: { plantillas } }) as unknown as PersonajeCreateRequestDto;
        const deAntes = [nivelDe(null, 1, true), nivelDe(3, 1), nivelDe(8, 1)];
        const pg = puntosGolpeTrasPlantilla({ ...comunes, entrada: entrada(25, [], ...deAntes), tiradasNuevas: [], modConNuevos: 0 });
        const quitar = (total: number, plantillas: any[], ...niveles: any[]) => puntosGolpeSinPlantilla({
            entrada: entrada(total, plantillas, ...niveles), idPlantilla: 8, dgsAntes: niveles.length, dgsPlantilla: 0, carasPlantilla: 0, modConPlantilla: 0,
            modConAntes: 0, modConDespues: 2, carasClaseAntes: () => 12, carasClaseDespues: () => 8, carasRacialAntes: 8, carasRacialDespues: 8,
        });
        expect(quitar(pg.total, [{ idPlantilla: 8, idSesion: 2 }], ...deAntes)).toEqual({ total: 25, exacto: true });
        // Un 10 sacado con el d12 pasa a 8; un 12, a 8, que no hay más.
        expect(quitar(22, [{ idPlantilla: 8 }], nivelDe(10, 1), nivelDe(12, 1))).toEqual({ total: 20, exacto: true });
        expect(quitar(22, [{ idPlantilla: 8, idSesion: 2 }], nivelDe(6, 3), nivelDe(10, 2))).toEqual({ total: 22 - 6 + 6 - 10 + 10, exacto: true });
        // Sin su tirada, la media.
        expect(quitar(22, [{ idPlantilla: 8 }], nivelDe(null, 1)).exacto).toBe(true);
    });
});
