import { PenalizacionPorMascota } from 'src/app/interfaces/personaje';
import { PersonajeCreateMonturaDto } from 'src/app/interfaces/personajes-api';
import { textoConSigno } from './equipo-texto';
import { NOTA_MASCOTA_INACTIVA } from './mascota-cupos';
import { toArray, toInt, toText } from './normalizacion';

/*
 * La montura y las penalizaciones por mascota en la ficha (`GET /personajes/{id}`, desde la API 1.55.0; contrato:
 * personajes.md, `montura` y `penalizacionesPorMascota`): la montura llega con la forma del alta (ids y valores) y las
 * penalizaciones se enseñan aparte, sin sumarlas a los totales.
 */

/** Lo que dice cada mascota en la frase de su penalización. */
const DE_LA_MASCOTA: Record<PenalizacionPorMascota['mascota'], string> = {
    companero: 'su compañero animal',
    familiar: 'su familiar',
    montura: 'su montura',
};

/** La montura de la ficha (`montura`), o `null` sin ella. */
export function leerMonturaDeLaFicha(raw: any): PersonajeCreateMonturaDto | null {
    if (!raw || typeof raw !== 'object' || toInt(raw?.idMonstruo) < 1)
        return null;
    const rc = raw?.rc === null || raw?.rc === undefined ? null : (/^\s*-?\d+\s*$/.test(`${raw.rc}`) ? toInt(raw.rc) : toText(raw.rc));
    return {
        nombre: toText(raw?.nombre).trim() || 'Montura',
        idMonstruo: toInt(raw?.idMonstruo),
        idPlantilla: Math.max(0, toInt(raw?.idPlantilla)),
        vida: toInt(raw?.vida),
        dgAdi: toInt(raw?.dgAdi),
        armaduraNatural: toInt(raw?.armaduraNatural),
        fuerza: toInt(raw?.fuerza),
        destreza: toInt(raw?.destreza),
        inteligencia: toInt(raw?.inteligencia),
        rc,
        habilidades: toArray<any>(raw?.habilidades).map((h) => ({ idHabilidad: toInt(h?.idHabilidad), idExtra: toInt(h?.idExtra), rangos: toInt(h?.rangos) })),
        especiales: toArray<any>(raw?.especiales).map((e) => ({ idEspecial: toInt(e?.idEspecial), idExtra: toInt(e?.idExtra) })),
        dotes: toArray<any>(raw?.dotes).map((d) => ({
            idDote: toInt(d?.idDote), idExtra: toInt(d?.idExtra),
            ...(toInt(d?.dg) > 0 ? { dg: toInt(d.dg) } : {}),
            ...(d?.extraArmaNatural !== undefined && d?.extraArmaNatural !== null ? { extraArmaNatural: toInt(d.extraArmaNatural) } : {}),
        })),
        mejoras: toArray<any>(raw?.mejoras).map((m) => ({ dg: toInt(m?.dg), idCaracteristica: toInt(m?.idCaracteristica) })),
        ...(raw?.inactiva === true ? { inactiva: true } : {}),
    };
}

/** Las penalizaciones por mascota de la ficha (`penalizacionesPorMascota`), sin las que no son de una mascota del contrato. */
export function leerPenalizacionesPorMascota(raw: any): PenalizacionPorMascota[] {
    return toArray<any>(raw)
        .map((p): PenalizacionPorMascota => ({ mascota: p?.mascota, nombre: toText(p?.nombre).trim(), valor: toInt(p?.valor), espera: toText(p?.espera).trim() || null }))
        .filter((p) => p.mascota in DE_LA_MASCOTA && p.valor !== 0);
}

/** « (30 días)», el plazo que da la API (`espera`, desde la API 1.56.0), o nada sin él. */
function plazoDe(p: PenalizacionPorMascota): string {
    return p.espera ? ` (${p.espera})` : '';
}

/** La nota de la ficha: «mientras dure la espera por la muerte de Trueno (30 días)» (MJ, pág. 55: el −1 dura el plazo). */
export function mientrasDureLaEspera(p: PenalizacionPorMascota): string {
    return `mientras dure la espera por la muerte de ${p.nombre || DE_LA_MASCOTA[p.mascota]}${plazoDe(p)}`;
}

/** «−1 a las tiradas de ataque y de daño con armas mientras dure la espera por la muerte de su montura Trueno (30 días)». */
export function textoDePenalizacion(p: PenalizacionPorMascota): string {
    const de = p.nombre ? `${DE_LA_MASCOTA[p.mascota]} ${p.nombre}` : DE_LA_MASCOTA[p.mascota];
    return `${textoConSigno(p.valor, '−')} a las tiradas de ataque y de daño con armas mientras dure la espera por la muerte de ${de}${plazoDe(p)}`;
}

/**
 * Sus valores, para la ficha y el PDF: «PG 30 · DG adicionales +4 · Armadura natural 9 · Fue 22 · Des 13 · Int 7 · RC 15» y,
 * inactiva, «…; inactivo hasta que vuelva a cumplir lo que pide su fila» (`NOTA_MASCOTA_INACTIVA`).
 */
export function textoDeLosValoresDeLaMontura(m: PersonajeCreateMonturaDto): string {
    const rc = typeof m.rc === 'number' ? ` · RC ${m.rc}` : '';
    const inactiva = m.inactiva ? `; ${NOTA_MASCOTA_INACTIVA}` : '';
    return `PG ${m.vida} · DG adicionales ${textoConSigno(m.dgAdi, '−')} · Armadura natural ${m.armaduraNatural} · Fue ${m.fuerza} · Des ${m.destreza} · Int ${m.inteligencia}${rc}${inactiva}`;
}
