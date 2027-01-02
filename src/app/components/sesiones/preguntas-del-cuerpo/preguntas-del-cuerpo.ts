import { Personaje } from 'src/app/interfaces/personaje';
import { GrupoRacialesRaza } from 'src/app/interfaces/raza';
import { RespuestasDelCuerpo } from 'src/app/interfaces/sesiones';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { FilaRangos } from 'src/app/components/sesiones/quitar-rangos/quitar-rangos.component';
import { SIN_TIRADAS, tiradaElegidaDe, TiradasDeDgs } from 'src/app/components/sesiones/tirada-de-dgs/tirada-de-dgs.component';
import { pagaLosPuntos } from 'src/app/services/utils/adquirir-raza-mutada';
import { nombreDeHabilidadConExtra } from 'src/app/services/utils/habilidad-extra-visible';
import { toArray, toInt, toText } from 'src/app/services/utils/normalizacion';
import { doteDeLaClave, dotesQuePuedePerder } from 'src/app/services/utils/perder-nivel';
import { costeRangoHabilidad } from 'src/app/services/utils/puntos-habilidad';

/** Una cosa que la API pide para calcular la ficha con otro cuerpo (`faltan` de `409 cuerpo_sin_calcular`); los números que no trae, a 0. */
export interface FaltaDelCuerpo {
    que: string;
    texto: string;
    /** `niveles`: los que aún ha de perder y los que lleva. */
    niveles: number;
    lleva: number;
    /** `tiradas` y `pg`. */
    dados: number;
    caras: number;
    /** `dotes`. */
    cuantas: number;
    /** `rangos`. */
    puntos: number;
    /** `rasgos`. */
    rasgos: { id: number; nombre: string; grupo: string; }[];
}

export interface DoteQueDeja {
    clave: string;
    nombre: string;
    deja: boolean;
}

/** Los rasgos entre los que elige: de cada grupo, los que diga su raza; si no lo dice, uno. */
export interface GrupoDeRasgos {
    grupo: string;
    elecciones: number;
    opciones: { id: number; nombre: string; }[];
}

/** Lo que pide el error, o nada si es otro. */
export function faltasDelCuerpo(error: unknown): FaltaDelCuerpo[] {
    if (!(error instanceof ProfileApiError) || error.code !== 'cuerpo_sin_calcular')
        return [];
    return error.faltanConDatos.map((f) => ({
        que: toText(f['que']), texto: toText(f['texto']).trim(),
        niveles: toInt(f['niveles']), lleva: toInt(f['lleva']), dados: toInt(f['dados']), caras: toInt(f['caras']), cuantas: toInt(f['cuantas']), puntos: toInt(f['puntos']),
        rasgos: toArray<any>(f['rasgos']).map((r) => ({ id: toInt(r?.id), nombre: toText(r?.nombre), grupo: toText(r?.grupo) })).filter((r) => r.id > 0),
    }));
}

/**
 * Lo que la API pregunta para calcular la ficha de un personaje con un cuerpo que no es el de su raza, y lo que se le contesta:
 * al cambiar de especie y al adquirir una raza mutada sobre ese cuerpo. Lo pinta `PreguntasDelCuerpoComponent`.
 */
export class PreguntasDelCuerpo {
    faltan: FaltaDelCuerpo[] = [];

    dados: TiradasDeDgs = SIN_TIRADAS;
    /** Lo que salió en cada dado que pierde. */
    deSusDados: (number | null)[] = [];
    dotes: DoteQueDeja[] = [];
    rangos: FilaRangos[] = [];
    grupos: GrupoDeRasgos[] = [];
    readonly rasgos = new Set<number>();

    private nivel = 0;

    /**
     * Lo que pide la API. Lo que ya se contestó y no vuelve a pedir se conserva: hay que mandarlo otra vez. Con niveles por
     * perder, solo eso: al perderlos cambia lo demás.
     */
    preguntar(nuevas: FaltaDelCuerpo[], pj: Personaje, gruposDeLaRaza: readonly GrupoRacialesRaza[] = []): void {
        const niveles = nuevas.find((f) => f.que === 'niveles');
        this.nivel = toInt(pj?.Nivel_personaje);
        this.faltan = niveles ? [{ ...niveles }] : [...this.faltan.filter((f) => f.que !== 'niveles' && !nuevas.some((n) => n.que === f.que)), ...nuevas];
        nuevas.forEach((falta) => this.preparar(falta, pj, gruposDeLaRaza));
    }

    olvidar(): void {
        this.faltan = [];
    }

    /** Con la ficha vuelta a leer: los niveles que ha perdido ya no le faltan. */
    alCambiarLaFicha(pj: Personaje): void {
        const falta = this.faltan.find((f) => f.que === 'niveles');
        const perdidos = this.nivel - toInt(pj?.Nivel_personaje);
        if (!falta || perdidos < 1)
            return;
        this.nivel -= perdidos;
        falta.niveles -= perdidos;
        falta.lleva += perdidos;
        if (falta.niveles < 1)
            this.olvidar();
    }

    get contestadas(): boolean {
        return this.faltan.every((falta) => this.contestada(falta));
    }

    get dejadas(): number {
        return this.dotes.filter((d) => d.deja).length;
    }

    elegidosDe(grupo: GrupoDeRasgos): number {
        return grupo.opciones.filter((o) => this.rasgos.has(o.id)).length;
    }

    elegirRasgo(grupo: GrupoDeRasgos, id: number, si: boolean): void {
        if (grupo.elecciones === 1)
            grupo.opciones.forEach((o) => this.rasgos.delete(o.id));
        if (si)
            this.rasgos.add(id);
        else
            this.rasgos.delete(id);
    }

    /** Lo que se manda con la petición: solo lo que ha preguntado. */
    get respuestas(): RespuestasDelCuerpo {
        const pide = (que: string): boolean => this.faltan.some((f) => f.que === que);
        const pg = { ...(pide('tiradas') ? { tiradas: tiradaElegidaDe(this.dados) } : {}), ...(pide('pg') ? { deSusDados: this.deSusDados.map((t) => toInt(t)) } : {}) };
        const conExtra = (idExtra: number | undefined): { idExtra?: number; } => toInt(idExtra) > 0 ? { idExtra: toInt(idExtra) } : {};
        const deja = {
            ...(pide('dotes') ? {
                dotes: this.dotes.filter((d) => d.deja).map((d) => doteDeLaClave(d.clave)!).map((d) => ({ idDote: d.idDote, ...conExtra(d.idExtra) })),
            } : {}),
            ...(pide('rangos') ? {
                rangos: this.rangos.filter((r) => r.quitados > 0).map((r) => ({ idHabilidad: r.id, ...conExtra(r.idExtra), rangos: r.quitados })),
            } : {}),
        };
        return {
            ...(pide('rasgos') ? { rasgos: [...this.rasgos] } : {}),
            ...(Object.keys(pg).length > 0 ? { pg } : {}),
            ...(Object.keys(deja).length > 0 ? { deja } : {}),
        };
    }

    private contestada(falta: FaltaDelCuerpo): boolean {
        switch (falta.que) {
            case 'tiradas': return tiradaElegidaDe(this.dados).length === falta.dados;
            case 'pg': return this.deSusDados.every((t) => Number.isInteger(t) && t! >= 1 && t! <= falta.caras);
            case 'dotes': return this.dejadas === falta.cuantas;
            case 'rangos': return pagaLosPuntos(this.rangos.map((r) => ({ rangos: r.quitados, coste: r.coste })), falta.puntos);
            case 'rasgos': return this.grupos.length > 0 && this.grupos.every((g) => this.elegidosDe(g) === g.elecciones);
            // Los niveles se pierden antes, y lo demás no se arregla aquí.
            default: return false;
        }
    }

    private preparar(falta: FaltaDelCuerpo, pj: Personaje, gruposDeLaRaza: readonly GrupoRacialesRaza[]): void {
        switch (falta.que) {
            case 'tiradas':
                this.dados = SIN_TIRADAS;
                break;
            case 'pg':
                this.deSusDados = Array.from({ length: falta.dados }, () => null);
                break;
            case 'dotes':
                this.dotes = dotesQuePuedePerder(pj).map((d) => ({ ...d, deja: false }));
                break;
            case 'rangos':
                // Las personalizadas no: la API no las pide por su id.
                this.rangos = (pj?.Habilidades ?? []).filter((h) => !h.Custom && toInt(h.Rangos) > 0).map((h) => ({
                    id: toInt(h.Id), custom: false, nombre: nombreDeHabilidadConExtra(h), rangos: toInt(h.Rangos),
                    coste: costeRangoHabilidad(h.Clasea), quitados: 0, idExtra: toInt(h.Id_extra_guardado),
                })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
                break;
            case 'rasgos':
                this.rasgos.clear();
                this.grupos = [...new Set(falta.rasgos.map((r) => r.grupo))].map((grupo) => ({
                    grupo, opciones: falta.rasgos.filter((r) => r.grupo === grupo),
                    elecciones: gruposDeLaRaza.find((g) => toInt(g.Grupo) === toInt(grupo))?.Elecciones ?? 1,
                }));
                break;
        }
    }
}
