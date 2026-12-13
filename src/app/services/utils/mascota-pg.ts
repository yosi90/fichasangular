import { Dote } from 'src/app/interfaces/dote';
import { DoteContextual } from 'src/app/interfaces/dote-contextual';
import { dgDeLaDoteDelCompanero } from './companero-dotes';
import { marcaDeArmaNatural } from './dote-extras-de-criatura';
import { claveDeDote, primerEntero, toInt } from './normalizacion';
import { carasDado, pgDeLasDotes } from './puntos-golpe';

/*
 * Los PG de una mascota: una sola regla para el compañero animal, la montura (también el siervo infernal) y la criatura
 * del familiar, la de la API (`utils/mascotas.py`: `pg_medios`, `pg_de_las_dotes` y `dotes_para_los_pg`; reglas épicas,
 * tanda 8n, E1-E3 de la revisión del máster de la 8m; contrato: `docs/publica/EPICOS_FRONT.md`, «Tanda 8n»):
 * - Los DG de su monstruo, con su dado y con su fracción (el sapo, ¼ DG: 1 PG; el gato, ½ DG: 2). Los DG adicionales,
 *   enteros y con el dado de su tipo de mascota (`Dado_dg_adicionales` de su progresión: d8; sin el dato, el de su
 *   monstruo).
 * - Los medios: ⌊Σ DG × (caras + 1) / 2 + DG × mod. de Con⌋, al menos 1 por DG (una fracción cuenta como uno).
 * - Más lo que dan sus dotes (*Dureza*, *Dureza mejorada*, *Dureza épica*: sus `Modificadores`, como las del personaje,
 *   `pgDeLasDotes`): las de su monstruo, las de su tabla y cada una de las que eligió con sus DG. El glotón del MM: 28.
 */

/**
 * Los DG de un monstruo (`Dados_golpe.Cantidad`: «4», «1/2», «1/4») como fracción `[numerador, denominador]`; sin
 * número, 0.
 */
export function dadosComoFraccion(cantidad: unknown): [number, number] {
    const texto = `${cantidad ?? ''}`;
    const fraccion = /(\d+)\s*\/\s*(\d+)/.exec(texto);
    if (fraccion)
        return [toInt(fraccion[1]), Math.max(1, toInt(fraccion[2]))];
    return [Math.max(0, primerEntero(texto) ?? 0), 1];
}

export interface EntradaPgDeLaMascota {
    /** Los DG de su monstruo: un número o su `Dados_golpe.Cantidad` («1/4»). */
    dados: unknown;
    /** Las caras del dado de su monstruo. */
    caras: number;
    modConstitucion: number;
    /** Sus DG adicionales (los de su tabla). */
    adicionales?: number;
    /** Las caras del dado de sus DG adicionales (`Dado_dg_adicionales`); 0, las de su monstruo. */
    carasAdicionales?: number;
    /** Lo que suman sus dotes (`pgDeLasDotesDeLaMascota`). */
    pgDotes?: number;
}

/** Los PG medios de una mascota (la regla de arriba), como la API (`mascotas.pg_medios`). */
export function pgMediosDeLaMascota(entrada: EntradaPgDeLaMascota): number {
    const [n, d] = typeof entrada.dados === 'number'
        ? [Math.max(0, Math.trunc(entrada.dados)), 1]
        : dadosComoFraccion(entrada.dados);
    const adicionales = Math.max(0, toInt(entrada.adicionales));
    const caras = Math.max(1, toInt(entrada.caras));
    const carasAdicionales = toInt(entrada.carasAdicionales) > 0 ? toInt(entrada.carasAdicionales) : caras;
    const mod = toInt(entrada.modConstitucion);
    const pgDotes = Math.max(0, toInt(entrada.pgDotes));
    if (n <= 0 && adicionales <= 0)
        return 1 + pgDotes;
    // Con la fracción exacta, por 2 × denominador: n × (c + 1) + d × adi × (c' + 1) + 2 × mod × (n + d × adi).
    const doble = n * (caras + 1) + d * adicionales * (carasAdicionales + 1) + 2 * mod * (n + d * adicionales);
    const minimo = Math.ceil(n / d) + adicionales;
    return Math.max(minimo, Math.floor(doble / (2 * d))) + pgDotes;
}

/** Los DG de una mascota contados enteros (una fracción, como uno): los de su monstruo y los adicionales. */
export function dgEnterosDeLaMascota(dados: unknown, adicionales = 0): number {
    const [n, d] = dadosComoFraccion(dados);
    return Math.ceil(n / d) + Math.max(0, toInt(adicionales));
}

/**
 * Las dotes de una mascota que suman a sus PG, una vez por cada vez que la tiene (como `mascotas.dotes_para_los_pg`): las
 * de su monstruo (`Dotes_monstruo`) y las de su tabla (`Dotes`), sin repetir la misma con el mismo extra, y cada una de las
 * que eligió con sus DG (las que llevan `Dg`: *Dureza* elegida en dos DG, dos veces).
 */
export function dotesParaLosPg(mascota: { Dotes?: DoteContextual[] | null; Dotes_monstruo?: DoteContextual[] | null; } | null | undefined): DoteContextual[] {
    const vistas = new Set<string>();
    return [...(mascota?.Dotes_monstruo ?? []), ...(mascota?.Dotes ?? [])].filter((item) => {
        if (toInt(item?.Dote?.Id) <= 0)
            return false;
        if (dgDeLaDoteDelCompanero(item) > 0)
            return true;
        const clave = `${claveDeDote(item.Dote.Id, item?.Contexto?.Id_extra)}${marcaDeArmaNatural(item).extraArmaNatural ? '|n' : ''}`;
        if (vistas.has(clave))
            return false;
        vistas.add(clave);
        return true;
    });
}

/**
 * Lo que suman a los PG de una mascota de `dgs` DG enteros sus dotes (`dotesParaLosPg`), con sus `Modificadores` del
 * catálogo (`doteDelCatalogo`; sin ella, los que trae la dote).
 */
export function pgDeLasDotesDeLaMascota(mascota: Parameters<typeof dotesParaLosPg>[0], dgs: number,
    doteDelCatalogo: (id: number) => Dote | null | undefined = () => null): number {
    return pgDeLasDotes(dotesParaLosPg(mascota).map((item) =>
        (doteDelCatalogo(toInt(item.Dote.Id)) ?? item.Dote)?.Modificadores as Record<string, unknown> | undefined), dgs);
}

/** Las caras del dado de los DG adicionales de una mascota (su `Dado_dg_adicionales`); 0 sin él (las de su monstruo). */
export function carasDeLosDgAdicionales(mascota: { Dado_dg_adicionales?: { Nombre: string; } | null; } | null | undefined): number {
    return carasDado(mascota?.Dado_dg_adicionales?.Nombre);
}
