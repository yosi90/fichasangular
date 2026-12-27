import { CampaignCreationPolicy } from 'src/app/interfaces/campaign-management';
import { textoPrecio } from './equipo-texto';
import { maximoFuentesHomebrew, modoHomebrewDeCampana } from './politica-campana';

export interface ReglaDeLaCampana {
    nombre: string;
    valor: string;
}

/** Lo que enseñan las reglas de una campaña antes de crear en ella: lo que limita y lo que no deja usar. */
export interface ReglasDeLaCampana {
    limites: ReglaDeLaCampana[];
    prohibido: string[];
}

type LectorDeRegla = (politica: Partial<CampaignCreationPolicy>) => string | null;

const comoMucho = (valor: number | null | undefined): string | null => valor === null || valor === undefined ? null : `${valor}, como mucho`;

// Cada regla, su nombre y cómo se lee; `null`, la campaña no la limita y no sale. Una regla nueva es una línea más.
const LIMITES: readonly (readonly [string, LectorDeRegla])[] = [
    // Con el que se empieza, el máximo de un personaje nuevo sobra.
    ['Nivel efectivo (NEP)', (p) => p.nepInicialPersonajeNuevo ? `${p.nepInicialPersonajeNuevo}` : comoMucho(p.nepMaximoPersonajeNuevo)],
    ['Tirada mínima de característica', (p) => p.tiradaMinimaCaracteristica ? `${p.tiradaMinimaCaracteristica}` : null],
    ['Tablas de dados', (p) => comoMucho(p.maxTablasDadosCaracteristicas)],
    ['Tiradas de puntos de golpe', (p) => p.maxTiradasPuntosGolpe ? `${p.maxTiradasPuntosGolpe}` : null],
    ['Homebrew', textoHomebrew],
    ['Dinero al empezar', (p) => (p.dineroInicialPersonajeNuevo ?? null) !== null ? textoPrecio(p.dineroInicialPersonajeNuevo) : null],
    ['Objetos mágicos al empezar', (p) => p.permitirObjetosMagicos !== false && (p.precioMaximoPorObjeto ?? null) !== null
        ? `Hasta ${textoPrecio(p.precioMaximoPorObjeto)} cada uno`
        : null],
];

type PermisoDeLaPolitica = { [K in keyof CampaignCreationPolicy]-?: Exclude<CampaignCreationPolicy[K], undefined> extends boolean ? K : never }[keyof CampaignCreationPolicy];

// Lo que se crea con ello: lo que solo cuenta después (reciclar, comprar en las poblaciones) no sale aquí.
const PROHIBIBLE: readonly (readonly [PermisoDeLaPolitica, string])[] = [
    ['permitirHomebrewGeneral', 'Homebrew'],
    ['permitirPuntuacionesFijas', 'Puntuaciones fijas'],
    ['permitirVentajasDesventajas', 'Ventajas y desventajas'],
    ['permitirIgnorarRestriccionesAlineamiento', 'Saltarse el alineamiento'],
    ['permitirClasesDeMonstruo', 'Clases de monstruo'],
    ['permitirNivelesSustitucion', 'Niveles de sustitución'],
    ['permitirNivelesEpicos', 'Niveles épicos'],
    ['permitirLineasDeSangre', 'Líneas de sangre'],
    ['permitirObjetosMagicos', 'Objetos mágicos'],
    ['permitirObjetosAMedida', 'Objetos a medida'],
    ['permitirCopiarConjuros', 'Copiar conjuros al libro'],
];

export function reglasDeLaCampana(politica: Partial<CampaignCreationPolicy> | null | undefined): ReglasDeLaCampana {
    if (!politica)
        return { limites: [], prohibido: [] };
    const sinHomebrew = modoHomebrewDeCampana(politica) === 'forbidden';
    return {
        limites: LIMITES.flatMap(([nombre, leer]) => {
            const valor = leer(politica);
            return valor === null ? [] : [{ nombre, valor }];
        }),
        prohibido: PROHIBIBLE
            .filter(([permiso]) => permiso === 'permitirHomebrewGeneral' ? sinHomebrew : politica[permiso] === false)
            .map(([, nombre]) => nombre),
    };
}

function textoHomebrew(politica: Partial<CampaignCreationPolicy>): string | null {
    if (modoHomebrewDeCampana(politica) !== 'limited')
        return null;
    const maximo = maximoFuentesHomebrew(politica.maxFuentesHomebrewGeneralesPorPersonaje);
    return `${maximo} ${maximo === 1 ? 'fuente' : 'fuentes'}, como mucho`;
}
