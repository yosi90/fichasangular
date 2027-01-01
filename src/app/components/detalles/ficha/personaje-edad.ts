import { razaConCuerpo } from 'src/app/services/utils/cuerpo';
import { Personaje } from 'src/app/interfaces/personaje';
import { RacialDetalle } from 'src/app/interfaces/racial';
import { ListaLanzamientoRaza } from 'src/app/interfaces/raza';
import { nombreEdadEnFrase, razaConEdad } from 'src/app/services/utils/razas-por-edades';
import { textoConSigno } from 'src/app/services/utils/equipo-texto';
import { textoCdDeConjuros } from 'src/app/services/utils/reglas-magia';
import { esPnj, textoNivelPersonaje } from 'src/app/services/utils/tipo-personaje';
import { EtiquetaFicha, unirLista } from './ficha';

/*
 * Lo que enseña la ficha de un personaje de una raza que crece por edades y de una raza que lanza conjuros (lienzo de los
 * dragones jugables, tablero 3; `docs/publica/DRAGONES_FRONT.md`): la raza con su edad, las aptitudes con su cifra y su
 * CD, y el lanzamiento racial. Todo lo calcula la API (`categoriaEdad`, `rac[].Valor` y `.Cd`, `lanzamientoRacial`); la
 * ficha solo lo pinta.
 */

/** «Dragón rojo (adulto maduro)»; sin edad, la raza. Con otro cuerpo, «Elfo (cuerpo de orco)». */
export function razaConEdadPersonaje(pj: Personaje | null | undefined): string {
    return razaConCuerpo(razaConEdad(pj?.Raza?.Nombre, pj?.CategoriaEdad?.categoria?.Nombre), pj?.Cuerpo);
}

/** Las etiquetas del tipo de la cabecera: «PNJ» y su nivel («VD 18»); un PJ no lleva ninguna. */
export function etiquetasTipoPersonaje(pj: Personaje | null | undefined): EtiquetaFicha[] {
    if (!pj || !esPnj(pj.tipo))
        return [];
    const nivel = textoNivelPersonaje({ tipo: pj.tipo, vd: pj.vd });
    return [
        { texto: 'PNJ', ayuda: 'Personaje no jugador: no sigue la política de creación de la campaña' },
        ...(nivel ? [{ texto: nivel, ayuda: 'Valor de desafío orientativo (Manual de monstruos, pág. 294)' }] : []),
    ];
}

export interface AptitudesDeEdadFicha {
    titulo: string;
    filas: { nombre: string; valor: string; }[];
}

/** «CD 17», o «CD 17 (con Soltura con una aptitud +2)» si sus dotes la suben. */
function textoCd(cd: number, dotes: RacialDetalle['Cd_dotes']): string {
    const suman = (dotes ?? []).map((d) => `${d.Dote} ${textoConSigno(d.Bonificador)}`);
    return suman.length > 0 ? `CD ${cd} (con ${unirLista(suman, 'y')})` : `CD ${cd}`;
}

/**
 * «Aptitudes de dragón · adulto maduro»: los raciales que traen una cifra a su edad (`Valor`) o una CD (`Cd`), con ellas
 * («14d10 · CD 28»). El título sale del tipo de criatura y de la edad; sin edad, «Aptitudes con CD». `null` si ningún
 * racial trae nada de eso.
 */
export function aptitudesDeEdadPersonaje(pj: Personaje | null | undefined): AptitudesDeEdadFicha | null {
    const filas = (pj?.Raciales ?? [])
        .filter((racial) => `${racial?.Nombre ?? ''}`.trim().length > 0 && (!!`${racial?.Valor ?? ''}`.trim() || typeof racial?.Cd === 'number'))
        .map((racial) => ({
            nombre: `${racial.Nombre}`.trim(),
            valor: [`${racial.Valor ?? ''}`.trim(), typeof racial.Cd === 'number' ? textoCd(racial.Cd, racial.Cd_dotes) : '']
                .filter((parte) => parte.length > 0).join(' · '),
        }));
    if (filas.length < 1)
        return null;
    const tipo = nombreEdadEnFrase(pj?.Tipo_criatura?.Nombre);
    const categoria = nombreEdadEnFrase(pj?.CategoriaEdad?.categoria?.Nombre);
    const titulo = categoria
        ? [tipo ? `Aptitudes de ${tipo}` : 'Aptitudes de su edad', categoria].join(' · ')
        : 'Aptitudes con CD';
    return { titulo, filas };
}

export interface LanzamientoRacialFicha {
    texto: string;
    detalle: string;
    caracteristica: string | null;
    /** La CD de sus conjuros («14 + nivel»), con su característica si no es la de lanzarlos; `null`, sin el dato. */
    cd: string | null;
    conjuros: { nivel: string; total: number; }[];
    listas: string | null;
    /**
     * Los dominios que elige su raza y aún no ha elegido (tanda 8p): «Dominios: 0 de 2 elegidos.» y, si aún no tiene
     * ninguno (C1 de la revisión del máster de la 8p: basta uno para el espacio de dominio, MJ, pág. 32), «La tabla no
     * cuenta aún el espacio de dominio.»; `null` si no le falta ninguno.
     */
    dominiosQueFaltan: string | null;
}

/**
 * El lanzamiento racial (*Draconomicón*, pág. 24): «Lanza conjuros como un hechicero de nivel 9», de dónde sale el nivel
 * («9 por su edad + 0 niveles de hechicero»), su característica y sus conjuros al día. `null` si su raza no lanza.
 */
export function lanzamientoRacialPersonaje(pj: Personaje | null | undefined): LanzamientoRacialFicha | null {
    const lanzamiento = pj?.LanzamientoRacial;
    if (!lanzamiento)
        return null;
    const clase = nombreEdadEnFrase(lanzamiento.clase.nombre);
    const origen = pj?.CategoriaEdad ? 'por su edad' : 'por su raza';
    const niveles = lanzamiento.nivelesClase === 1 ? 'nivel' : 'niveles';
    const caracteristica = lanzamiento.caracteristicaLanzamiento
        ? `${lanzamiento.caracteristicaLanzamiento}${typeof lanzamiento.modificadorLanzamiento === 'number' ? ` (${textoConSigno(lanzamiento.modificadorLanzamiento)})` : ''}`
        : null;
    return {
        texto: `Lanza conjuros como un ${clase} de nivel ${lanzamiento.nivel}`,
        detalle: `${lanzamiento.nivelRacial} ${origen} + ${lanzamiento.nivelesClase} ${niveles} de ${clase}. Si sube niveles de ${clase}, se suman.`,
        caracteristica,
        cd: lanzamiento.caracteristicaCd && typeof lanzamiento.modificadorCd === 'number'
            ? textoCdDeConjuros(lanzamiento.caracteristicaCd, lanzamiento.modificadorCd, lanzamiento.caracteristicaCd === lanzamiento.caracteristicaLanzamiento)
            : null,
        conjuros: (lanzamiento.conjurosDiarios ?? [])
            .filter((fila) => fila?.puedeLanzar !== false)
            .map((fila) => ({ nivel: Number(fila.nivel) === 0 ? '0' : `${fila.nivel}.º`, total: Number(fila.total) || 0 })),
        listas: textoListasRaciales(lanzamiento.listas ?? [], clase, lanzamiento.clase.conDominios),
        dominiosQueFaltan: textoDominiosRacialesQueFaltan(lanzamiento.listasAElegir, tieneDominiosRaciales(pj)),
    };
}

/** Cuántos dominios de su raza le faltan por elegir (`listasAElegir.faltan`; 0 si ninguno). */
export function dominiosRacialesPendientes(pj: Personaje | null | undefined): number {
    return Math.max(0, Number(pj?.LanzamientoRacial?.listasAElegir?.faltan) || 0);
}

/**
 * Si ya tiene algún dominio de su lanzamiento racial, fijo o elegido (C1 de la revisión del máster de la 8p): con uno ya
 * tiene su espacio de dominio (MJ, pág. 32: «debe pertenecer a uno de sus dominios»), y la tabla lo cuenta.
 */
export function tieneDominiosRaciales(pj: Personaje | null | undefined): boolean {
    const lanzamiento = pj?.LanzamientoRacial;
    return (lanzamiento?.listasAElegir?.elegidas?.length ?? 0) > 0
        || (lanzamiento?.listas ?? []).some((lista) => lista?.Tipo === 'dominio');
}

/**
 * Si los dominios de su raza le dan sus poderes concedidos: tiene niveles de la clase de su lanzamiento racial y es una
 * clase con dominios (tanda 8p, E2; *Manual de monstruos*, pág. 307).
 */
export function dominiosRacialesConPoderes(pj: Personaje | null | undefined): boolean {
    const lanzamiento = pj?.LanzamientoRacial;
    return !!lanzamiento?.clase?.conDominios && Number(lanzamiento.nivelesClase) > 0;
}

function textoDominiosRacialesQueFaltan(elegir: { cantidad: number; elegidas: number[]; faltan: number; } | null | undefined,
    conAlguno: boolean): string | null {
    if (!elegir || !(elegir.faltan > 0))
        return null;
    const recuento = `Dominios: ${elegir.elegidas.length} de ${elegir.cantidad} elegidos.`;
    return conAlguno ? recuento : `${recuento} La tabla no cuenta aún el espacio de dominio.`;
}

/**
 * «También lanza como hechicero los conjuros de clérigo y de los dominios de Aire, Bien y Ley.»: las listas que la raza lanza
 * además con la clase de su lanzamiento racial (`clase`, en minúscula), con el tipo de esa clase (arcanos en el dragón y el
 * couatl, hechiceros; divinos en la androesfinge, que lanza como clérigo; tanda 8l); sin listas, `null`. Si la clase tiene
 * dominios (`conDominios`: la androesfinge), sus listas de dominio son las de sus conjuros de dominio: «Sus conjuros de
 * dominio salen de los dominios de Bien, Curación y Protección.» (MM, pág. 113; tanda 8m). Lo usan la ficha y el detalle de
 * la raza.
 */
export function textoListasRaciales(listas: Pick<ListaLanzamientoRaza, 'Tipo' | 'Nombre'>[], clase: string, conDominios = false): string | null {
    const conNombre = listas.filter((lista) => lista.Nombre.length > 0);
    const clases = conNombre.filter((lista) => lista.Tipo === 'clase').map((lista) => lista.Nombre.toLocaleLowerCase('es'));
    const dominios = conNombre.filter((lista) => lista.Tipo === 'dominio').map((lista) => lista.Nombre);
    const deLosDominios = dominios.length === 1 ? `del dominio de ${dominios[0]}`
        : dominios.length > 1 ? `de los dominios de ${unirLista(dominios, 'y')}` : '';
    const partes = [
        clases.length > 0 ? `de ${unirLista(clases, 'y')}` : '',
        conDominios ? '' : deLosDominios,
    ].filter((parte) => parte.length > 0);
    const frases = [
        partes.length > 0 ? `También lanza como ${clase} los conjuros ${partes.join(' y ')}.` : '',
        conDominios && deLosDominios.length > 0 ? `Sus conjuros de dominio salen ${deLosDominios}.` : '',
    ].filter((frase) => frase.length > 0);
    return frases.length > 0 ? frases.join(' ') : null;
}
