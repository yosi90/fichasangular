import { ComoEsta, ComoEstaDelGrupo, ConjurosQuePrepara, ConsultaDeDescanso, DescansoDto, EstadoDelCatalogo } from 'src/app/interfaces/como-esta';
import { ConjuroVueltaALaVida, EventoSesionDto, HistorialSesiones, RespuestaSesion, VolverALaVidaDto } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { leerComoEsta, leerComoEstan, leerConsultaDeDescanso, leerEstados } from 'src/app/services/utils/como-esta';
import { leerConjurosQuePrepara } from 'src/app/services/utils/conjuros-que-prepara';
import { leerConjurosVueltaALaVida, leerHistorial, leerRespuestaSesion } from 'src/app/services/sesiones.service';

/** `comoEsta` de la API 1.134.0, de quien está entero y no gasta nada. */
export function crearComoEstaApi(con: Record<string, unknown> = {}): Record<string, any> {
    return {
        apuntado: true, situacion: 'activo', pg: 61, pgMaximos: 61, noLetal: 0, temporales: 0, nivelesNegativos: 0, estable: false, muerto: false,
        estados: [], encima: [], pendiente: [], caracteristicasDanadas: {}, caracteristicasConsumidas: {}, conjuros: null, conjurosGastados: [], usosGastados: [], otros: [],
        usos: [], conjurosAlDia: [], ...con,
    };
}

export const crearComoEsta = (con: Record<string, unknown> = {}): ComoEsta => leerComoEsta(crearComoEstaApi(con))!;

/** Una maga con sus conjuros preparados, algunos gastados. */
export const MAGA_API = crearComoEstaApi({
    pg: 33, pgMaximos: 47, nivelesNegativos: 1, caracteristicasDanadas: { constitucion: 2 },
    encima: [{ id: 'e1', conjuro: 'Piel pétrea', nivelLanzador: 13, quedanSegundos: 4800 }, { id: 'e2', conjuro: 'Armadura de mago', nivelLanzador: 13, quedanSegundos: 32400 }],
    conjuros: {
        0: ['Detectar magia', 'Detectar magia', 'Luz', 'Prestidigitación'], 1: ['Proyectil mágico', 'Proyectil mágico', 'Proyectil mágico', 'Escudo'],
        3: ['Bola de fuego', 'Bola de fuego', 'Volar', 'Acelerar'],
    },
    conjurosGastados: [{ clase: 'Mago', prepara: true, niveles: { 1: ['Proyectil mágico', 'Proyectil mágico'], 3: ['Bola de fuego', 'Volar'] } }],
    conjurosAlDia: [{
        clase: 'Mago', prepara: true, arcanos: true,
        niveles: [{ nivel: 0, alDia: 4, gastados: 0 }, { nivel: 1, alDia: 4, gastados: 2 }, { nivel: 3, alDia: 5, gastados: 2 }],
    }],
});

/** Un paladín con sus usos del día y de la semana. */
export const PALADIN_API = crearComoEstaApi({
    pg: 86, pgMaximos: 101, temporales: 8,
    usosGastados: [{ nombre: 'Castigar al mal', de: { tipo: 'aptitud', id: 1 }, gastados: 1, alDia: 3 }, { nombre: 'Imponer las manos', de: { tipo: 'aptitud', id: 3 }, gastados: 12, alDia: 39 }],
    usos: [
        { nombre: 'Castigar al mal', de: { tipo: 'aptitud', id: 1 }, alDia: 3, porSemana: false, gastados: 1, quedan: 2 },
        { nombre: 'Imponer las manos', de: { tipo: 'aptitud', id: 3 }, alDia: 39, porSemana: false, gastados: 12, quedan: 27 },
        { nombre: 'Quitar enfermedad', de: { tipo: 'aptitud', id: 4 }, alDia: 3, porSemana: true, gastados: 0, quedan: 3 },
    ],
});

export const ESTADOS_API = [
    'Apresado', 'Asustado', 'Aterrado', 'Aturdido', 'Cegado', 'Confuso', 'Deslumbrado', 'Dormido', 'Enmarañado', 'Ensordecido', 'Estremecido', 'Exhausto', 'Fascinado', 'Fatigado', 'Grogui', 'Paralizado',
].map((nombre) => ({ clave: nombre.toLowerCase(), nombre, descripcion: `Está ${nombre.toLowerCase()}.`, manual: 'Guía del Dungeon Master', pagina: 300, seApunta: nombre !== 'Grogui' }));

const VUELTAS_API = [
    { id: 1, nombre: 'Revivir a los muertos', pierdeNivel: true, vuelveCon: { pg: null, porDadoDeGolpe: true, entero: false, estable: false } },
    { id: 2, nombre: 'Resurrección verdadera', pierdeNivel: false, vuelveCon: { pg: null, porDadoDeGolpe: false, entero: true, estable: false } },
];

/** Las sesiones de varios personajes: cada uno con las suyas. */
export class GrupoDeMentira {
    readonly de = new Map<number, SesionesDeMentira>();

    constructor(readonly personajes: readonly { id: number; nombre: string; pnj?: boolean; clases?: object[]; como: Record<string, any>; abierta?: number | null; }[]) {
        personajes.forEach((p) => {
            const suyas = new SesionesDeMentira(p.como);
            if (p.abierta === null)
                suyas.abierta = null;
            this.de.set(p.id, suyas);
        });
    }

    async comoEstan(): Promise<ComoEstaDelGrupo[]> {
        return leerComoEstan({
            personajes: this.personajes.map(({ id, nombre, pnj, clases, abierta }) => {
                // En la lectura del grupo no van los usos ni lo que lanza.
                const { usos: _u, conjurosAlDia: _c, ...comoEsta } = this.de.get(id)!.como;
                return { idPersonaje: id, nombre, pnj: pnj === true, clases, comoEsta, sesion: abierta === null ? null : { numero: 3, version: 'v1' } };
            }),
        });
    }

    private suyas = (id: number): SesionesDeMentira => this.de.get(id)!;
    historial = (id: number) => this.suyas(id).historial();
    abrir = (id: number) => this.suyas(id).abrir();
    apuntar = (id: number, sesion: any, evento: EventoSesionDto) => this.suyas(id).apuntar(id, sesion, evento);
    deshacer = (id: number, sesion: any) => this.suyas(id).deshacer(id, sesion);
    comoEsta = (id: number) => this.suyas(id).comoEsta();
    consultarDescanso = (id: number, descanso: DescansoDto) => this.suyas(id).consultarDescanso(id, descanso);
    estados = async () => leerEstados(ESTADOS_API);
}

/** Un grupo con de todo: entero, malherida, desangrándose, sin sesión abierta y un PNJ. */
export const crearGrupo = (): GrupoDeMentira => new GrupoDeMentira([
    { id: 1, nombre: 'Brann', clases: [{ nombre: 'Guerrero', nivel: 13 }], como: crearComoEstaApi({ pg: 115, pgMaximos: 115 }) },
    { id: 2, nombre: 'Sira', clases: [{ nombre: 'Pícara', nivel: 13 }], como: crearComoEstaApi({ pg: 12, noLetal: 3, estados: [{ estado: 'fatigado', nombre: 'Fatigado', quedanSegundos: null }] }) },
    { id: 3, nombre: 'Teo', clases: [{ nombre: 'Explorador', nivel: 13 }], como: crearComoEstaApi({ pg: -4, pgMaximos: 75, situacion: 'moribundo', conjurosGastados: [{ clase: 'Explorador', prepara: true, niveles: { 1: ['a', 'b', 'c'] } }] }) },
    { id: 4, nombre: 'Aldric', clases: [{ nombre: 'Paladín', nivel: 13 }], abierta: null, como: { ...PALADIN_API, pg: 54, pgMaximos: 89, temporales: 0 } },
    { id: 5, nombre: 'Korvek', pnj: true, clases: [{ nombre: 'Bárbaro', nivel: 7 }], como: crearComoEstaApi({ pg: 0, pgMaximos: 71, situacion: 'incapacitado' }) },
]);

const desactualizada = () => new ProfileApiError('Otra persona ha apuntado algo.', 'sesion_desactualizada', 409);

/**
 * Las sesiones de un personaje, en la memoria: una versión por escritura, `409` si no es la de ahora, y de lo que se apunta
 * lo justo para verlo (lo que va sustituye, y `cambio` suma y resta).
 */
export class SesionesDeMentira {
    version = 1;
    abierta: number | null = 3;
    ultima = 3;
    apuntados: EventoSesionDto[] = [];
    fallos: unknown[] = [];
    respuesta: Record<string, unknown> = {};
    consultas: DescansoDto[] = [];
    /** Lo que falla al preguntar por un descanso. */
    noDescansa: unknown = null;
    vueltas: VolverALaVidaDto[] = [];
    /** Lo que da `conjuros-que-prepara`; un error, si falla. */
    quePrepara: object[] | Error = [];
    recupera: Record<string, unknown> = { pg: 13, noLetal: 0, caracteristicas: {}, conjuros: [], usos: [], estados: [], seAcaba: [], leToca: [] };
    /** Cómo queda tras el descanso, además de los puntos de golpe. */
    luego: Record<string, unknown> = {};
    private antes: Record<string, any> | null = null;

    constructor(public como: Record<string, any>) { }

    /** Otra persona apunta algo a la vez. */
    otro(cambios: Record<string, unknown>): void {
        this.como = { ...this.como, ...cambios };
        this.version++;
    }

    async historial(): Promise<HistorialSesiones> {
        return leerHistorial({
            puedeApuntar: true,
            sesiones: Array.from({ length: this.ultima + 1 }, (_, numero) => ({ numero, estado: numero === this.abierta ? 'abierta' : 'cerrada', version: `v${this.version}` })),
        });
    }

    async abrir(): Promise<RespuestaSesion> {
        this.abierta = ++this.ultima;
        return this.contestar({});
    }

    async comoEsta(): Promise<ComoEsta | null> {
        return leerComoEsta(this.como);
    }

    async estados(): Promise<EstadoDelCatalogo[]> {
        return leerEstados(ESTADOS_API);
    }

    async apuntar(_id: number, sesion: { numero: number; version: string; }, evento: EventoSesionDto): Promise<RespuestaSesion> {
        if (this.fallos.length > 0)
            throw this.fallos.shift();
        if (sesion.version !== `v${this.version}`)
            throw desactualizada();
        this.apuntados.push(evento);
        this.antes = this.como;
        this.version++;
        if (evento.tipo === 'estado') {
            const { cambio, objetos: _piezas, ...sustituye } = evento.comoEsta;
            const nombres = (estados: any[]) => estados.map((e) => ({ nombre: ESTADOS_API.find((x) => x.clave === e.estado)?.nombre, ...e }));
            this.como = { ...this.como, ...sustituye, ...(sustituye.estados ? { estados: nombres(sustituye.estados) } : {}) };
            if (cambio)
                this.como = { ...this.como, pg: this.como['pg'] - (cambio.dano ?? 0) + (cambio.cura ?? 0), noLetal: this.como['noLetal'] + (cambio.noLetal ?? 0) };
        }
        return this.contestar({ idEvento: this.version, ...this.respuesta });
    }

    async deshacer(_id: number, sesion: { numero: number; version: string; }): Promise<RespuestaSesion> {
        if (sesion.version !== `v${this.version}`)
            throw desactualizada();
        this.version++;
        this.como = this.antes ?? this.como;
        return this.contestar({});
    }

    async conjurosQueDevuelvenLaVida(): Promise<ConjuroVueltaALaVida[]> {
        return leerConjurosVueltaALaVida({ conjuros: VUELTAS_API });
    }

    async conjurosQuePrepara(): Promise<ConjurosQuePrepara[]> {
        if (this.quePrepara instanceof Error)
            throw this.quePrepara;
        return leerConjurosQuePrepara({ clases: this.quePrepara });
    }

    async volverALaVida(_id: number, cuerpo: VolverALaVidaDto): Promise<{ cuerpo: null; texto: string; }> {
        if (cuerpo.version !== `v${this.version}`)
            throw desactualizada();
        this.vueltas.push(cuerpo);
        this.version++;
        this.como = { ...this.como, situacion: 'activo', pg: cuerpo.comoEsta?.pg ?? 1 };
        return { cuerpo: null, texto: 'Ha vuelto a la vida.' };
    }

    async consultarDescanso(_id: number, descanso: DescansoDto): Promise<ConsultaDeDescanso> {
        this.consultas.push(descanso);
        if (this.noDescansa)
            throw this.noDescansa;
        return leerConsultaDeDescanso({ comoEsta: { ...this.como, pg: this.como['pg'] + Number(this.recupera['pg']), ...this.luego }, recupera: this.recupera })!;
    }

    private contestar(con: Record<string, unknown>): RespuestaSesion {
        const evento = con['idEvento'] ? [{ id: con['idEvento'], tipo: 'estado', texto: `PG → ${this.como['pg']}`, deshacible: true }] : [];
        return leerRespuestaSesion({ sesion: { numero: this.abierta, estado: 'abierta', version: `v${this.version}`, eventos: evento }, comoEsta: this.como, ...con });
    }
}
