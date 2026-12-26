import { BotinDelGrupo, PersonajeBreve } from 'src/app/interfaces/botin';
import { SesionesService } from 'src/app/services/sesiones.service';
import { mensajeDeError } from 'src/app/services/utils/error-api';
import { ConsultaNormasCreacion, normasDeCreacionAceptadas } from 'src/app/services/utils/normas-creacion';
import { ultimaSesion } from 'src/app/services/utils/sesiones-texto';
import { CampoDePregunta } from './pregunta-botin/pregunta-botin.component';

/** Lo que ha cambiado mientras se miraba: se dice y se vuelve a pedir el botín. */
const HA_CAMBIADO: ReadonlySet<string> = new Set([
    'ya_cogido', 'no_queda_bastante', 'fondo_insuficiente', 'no_esta_en_el_fondo', 'fondo_ha_cambiado', 'nada_que_repartir', 'sin_sesion_abierta',
    'cogido_no_encontrado', 'sin_identificar_no_encontrado', 'ya_no_lo_tiene', 'estado_alterado', 'reparto_no_deshacible', 'reparto_no_encontrado',
]);

/** Una pantalla del botín, mientras se guarda algo. */
interface PantallaDelBotin {
    ocupado: boolean;
    cargar(): Promise<void>;
    /** Lo dice arriba; vacío, quita lo que hubiera. */
    avisar(texto: string): void;
}

/** Hace algo con el botín. Lo que ha cambiado entre medias se dice en la pantalla; desde una pregunta (`preguntando`), lo demás lo enseña ella. */
export async function cambiarElBotin(pantalla: PantallaDelBotin, usuario: ConsultaNormasCreacion, accion: () => Promise<void>, preguntando: boolean): Promise<void> {
    if (pantalla.ocupado || !await normasDeCreacionAceptadas(usuario))
        return;
    pantalla.ocupado = true;
    pantalla.avisar('');
    try {
        await accion();
    } catch (error: any) {
        const entreMedias = HA_CAMBIADO.has(`${error?.code ?? ''}`);
        if (preguntando && !entreMedias)
            throw error;
        pantalla.avisar(mensajeDeError(error, 'No se ha podido guardar.'));
        if (entreMedias)
            await pantalla.cargar();
    } finally {
        pantalla.ocupado = false;
    }
}

export function noQuedaNada(botin: BotinDelGrupo | null): boolean {
    return !!botin && botin.po <= 0 && botin.objetos.length < 1;
}

/** Cuántas de un objeto o, en dinero, cuánto, de las que hay. */
export function cuantoDeLoQueHay(tipo: 'entero' | 'po', valor: number | null, maximo: number): CampoDePregunta {
    return { clave: 'cantidad', etiqueta: tipo === 'po' ? 'Cuánto (po)' : 'Cuántas', tipo, valor, maximo, deCuantas: true };
}

/** El número de la sesión que se le abriría a cada personaje; sin poder leer las suyas, no sale. */
export async function sesionesQueSeAbririan(sesiones: SesionesService, personajes: readonly PersonajeBreve[]): Promise<Map<number, number>> {
    const numeros = await Promise.all(personajes.map(async ({ id }) => {
        const historial = await sesiones.historial(id).catch(() => null);
        return historial ? [id, ultimaSesion(historial.sesiones) + 1] as const : null;
    }));
    return new Map(numeros.filter((numero) => numero !== null));
}
