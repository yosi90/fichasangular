import { Id_nombre } from 'src/app/interfaces/genericas';
import { ConjuroHabitual, ConjurosHabituales, LanzamientoCriatura, LanzamientoRaza } from 'src/app/interfaces/raza';
import { textoDominiosAElegir } from 'src/app/services/utils/dominios-raciales';
import { compararTexto } from 'src/app/services/utils/orden-texto';
import { tieneTextoVisible } from 'src/app/services/utils/texto-visible';
import { unirLista } from './ficha';
import { textoListasRaciales } from './personaje-edad';

/** Con qué clase lanza una criatura, listo para `<app-ficha-lanzamiento>`. */
export interface LanzamientoPintado {
    /** En las demás clases, si es en vez de la principal o además de ella. */
    titulo: string | null;
    clase: Id_nombre;
    pares: { nombre: string; valor: string; }[];
    /** Las listas, los dominios y lo que no necesita o no lanza, en frases. */
    nota: string | null;
    habituales: { titulo: string; niveles: { nivel: number; conjuros: ConjuroPintado[]; }[]; } | null;
}

export interface ConjuroPintado extends Id_nombre {
    detalle: string;
}

const enFrase = (nombres: readonly Id_nombre[]) => unirLista(nombres.map((item) => item.Nombre.toLocaleLowerCase('es')), 'y');

/** « (×2, de dominio)», « (en su libro, sin preparar)» o nada. */
function detalleDeConjuro(conjuro: ConjuroHabitual, tipo: ConjurosHabituales['Tipo']): string {
    const partes = [
        tipo === 'preparados' && conjuro.Veces > 1 ? `×${conjuro.Veces}` : '',
        tipo === 'preparados' && conjuro.Veces === 0 ? 'en su libro, sin preparar' : '',
        conjuro.De_dominio ? 'de dominio' : '',
    ].filter((parte) => parte.length > 0);
    return partes.length > 0 ? ` (${partes.join(', ')})` : '';
}

function pintarHabituales(habituales: ConjurosHabituales | null | undefined): LanzamientoPintado['habituales'] {
    if (!habituales || habituales.Conjuros.length < 1)
        return null;
    const niveles = Array.from(new Set(habituales.Conjuros.map((conjuro) => conjuro.Nivel))).sort((a, b) => a - b);
    return {
        titulo: habituales.Tipo === 'conocidos' ? 'Conjuros conocidos habituales' : 'Conjuros preparados habituales',
        niveles: niveles.map((nivel) => ({
            nivel,
            conjuros: habituales.Conjuros.filter((conjuro) => conjuro.Nivel === nivel)
                .sort((a, b) => Number(a.De_dominio) - Number(b.De_dominio) || compararTexto(a.Nombre, b.Nombre))
                .map((conjuro) => ({ Id: conjuro.Id, Nombre: conjuro.Nombre, detalle: detalleDeConjuro(conjuro, habituales.Tipo) })),
        })),
    };
}

/** «Los habituales son Bien y Guerra.»: de los dominios que elige, los del ejemplar del manual. */
function textoDominiosHabituales(lanzamiento: LanzamientoCriatura): string | null {
    const habituales = (lanzamiento.Listas_a_elegir?.Listas ?? []).filter((lista) => lista.Habitual === true).map((lista) => lista.Nombre);
    if (habituales.length < 1)
        return null;
    return habituales.length === 1 ? `El habitual es ${habituales[0]}.` : `Los habituales son ${unirLista(habituales, 'y')}.`;
}

function pintarUno(lanzamiento: LanzamientoCriatura, titulo: string | null, nivel: string | null): LanzamientoPintado {
    const clase = lanzamiento.Clase.Nombre.trim().toLocaleLowerCase('es');
    const componentes = lanzamiento.Componentes_innecesarios ?? [];
    const vetados = lanzamiento.Descriptores_vetados ?? [];
    const frases = [
        textoListasRaciales(lanzamiento.Listas ?? [], clase, lanzamiento.Clase.Con_dominios === true),
        textoDominiosAElegir(lanzamiento),
        textoDominiosHabituales(lanzamiento),
        lanzamiento.Poderes_de_dominio ? 'Recibe también los poderes concedidos de sus dominios.' : null,
        componentes.length > 0 ? `No necesita ${componentes.length === 1 ? 'el componente' : 'los componentes'} ${enFrase(componentes)}.` : null,
        vetados.length > 0 ? `Nunca lanza conjuros con ${vetados.length === 1 ? 'el descriptor' : 'los descriptores'} ${enFrase(vetados)}.` : null,
    ].filter((frase): frase is string => !!frase);
    return {
        titulo,
        clase: lanzamiento.Clase,
        pares: [
            ...(nivel ? [{ nombre: 'Nivel', valor: nivel }] : []),
            ...(lanzamiento.Caracteristica_cd ? [{ nombre: 'CD con', valor: lanzamiento.Caracteristica_cd.Nombre }] : []),
        ],
        nota: frases.join(' ') || null,
        habituales: pintarHabituales(lanzamiento.Conjuros_habituales),
    };
}

/**
 * Con qué clases lanza una raza o un monstruo: la principal y las demás. `nivel` es el que se lee en la principal si no es
 * el suyo (el de una raza por edades).
 */
export function pintarLanzamiento(lanzamiento: LanzamientoRaza | null | undefined, nivel?: string | null): LanzamientoPintado[] {
    if (!lanzamiento || !tieneTextoVisible(lanzamiento.Clase?.Nombre))
        return [];
    const suNivel = (uno: LanzamientoCriatura) => uno.Nivel > 0 ? `${uno.Nivel}` : null;
    return [
        pintarUno(lanzamiento, null, nivel === undefined ? suNivel(lanzamiento) : nivel),
        ...(lanzamiento.Otras_clases ?? []).map((otra) => pintarUno(otra, otra.Alternativa ? 'En su lugar' : 'Además', suNivel(otra))),
    ];
}
