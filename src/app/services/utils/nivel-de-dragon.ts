import { razaDelCuerpo } from './cuerpo';
import { CategoriaEdadPersonaje, NivelDeDragonPersonaje, Personaje } from 'src/app/interfaces/personaje';
import { ExperienciaPersonaje } from 'src/app/interfaces/sesiones';
import {
    CambioPlantilla, filasDeCaracteristicas, filasDePgYCombate, filasDeRasgosRaciales, nombresDeDotes, nombresNuevos, PgPlantilla,
} from './adquirir-plantilla';
import { textoConSigno } from './equipo-texto';
import { normalizarTexto, toInt } from './normalizacion';
import { textoDelNivelDeDragon } from './razas-por-edades';

/*
 * El nivel de dragón (dragones, tanda 6; *Draconomicón*, págs. 142-144; contrato: `personajes.md`, «El avance de edad», y
 * `SESIONES_FRONT.md`, «El avance de edad de los dragones»): como la adquisición de una plantilla, la web parte de la
 * `entrada` de la sesión abierta, hidrata el motor de la creación, lo pasa al paso siguiente de su edad
 * (`NuevoPersonajeService.tomarNivelDeDragon`) y manda a `POST /personajes/{id}/niveles/dragon` la `entrada` con lo que
 * cambia el motor y el paso nuevo. Aquí, lo que se calcula sin el motor: el NEP de después y las filas del resumen.
 */

/**
 * Su NEP (o su nivel) después del nivel de dragón: el de ahora más sus DG nuevos y lo que sube su ajuste (la fila del
 * asterisco: sin DG, +1 al ajuste). Si el paso nuevo no tiene ajuste (un PNJ), solo sus DG.
 */
export function nepTrasElNivelDeDragon(nivel: number, antes: Pick<CategoriaEdadPersonaje, 'ajusteNivel'> | null | undefined,
    siguiente: Pick<NivelDeDragonPersonaje, 'dgsNuevos' | 'ajusteNivel'>): number {
    const ajuste = siguiente.ajusteNivel !== null && antes?.ajusteNivel !== null && antes?.ajusteNivel !== undefined
        ? toInt(siguiente.ajusteNivel) - toInt(antes.ajusteNivel) : 0;
    return toInt(nivel) + Math.max(0, toInt(siguiente.dgsNuevos)) + ajuste;
}

export interface EntradaCambiosNivelDeDragon {
    antes: Personaje;
    despues: Personaje;
    nivel: NivelDeDragonPersonaje;
    pg: PgPlantilla | null;
    /** Lo que salió en cada DG nuevo. */
    tiradas: number[];
    experiencia: ExperienciaPersonaje | null;
    nepDespues: number;
}

/**
 * Lo que cambia con el nivel de dragón, para el resumen antes de guardar: el NEP, la edad (su categoría y sus DG), el
 * tamaño, las características de la categoría nueva, los PG (sus DG nuevos y, si cambia su Constitución, los de antes), el
 * ataque base, la armadura natural, las velocidades, sus rasgos raciales y las dotes nuevas.
 */
export function cambiosDelNivelDeDragon(e: EntradaCambiosNivelDeDragon): CambioPlantilla[] {
    const porque = `Nivel de dragón: ${textoDelNivelDeDragon(e.nivel)}`;
    const filas: CambioPlantilla[] = [];
    const dgs = e.tiradas.length;
    const ajusteAntes = e.antes?.CategoriaEdad?.ajusteNivel ?? null;
    const subeAjuste = e.nivel.ajusteNivel !== null && ajusteAntes !== null && toInt(e.nivel.ajusteNivel) !== toInt(ajusteAntes);
    filas.push({
        que: 'NEP', antes: `${toInt(e.experiencia?.nivel)}`, ahora: `${e.nepDespues}`,
        porque: [dgs ? `${dgs} DG ${dgs === 1 ? 'nuevo' : 'nuevos'}` : '', subeAjuste ? `ajuste ${textoConSigno(toInt(e.nivel.ajusteNivel))}` : '']
            .filter(Boolean).join(' y ') || porque,
    });
    const texto = (a: string, d: string, que: string) => {
        if (normalizarTexto(a) !== normalizarTexto(d))
            filas.push({ que, antes: a || '—', ahora: d || '—', porque });
    };
    const categoria = (pj: Personaje) => {
        const c = pj?.CategoriaEdad;
        return c ? `${c.categoria?.Nombre ?? ''} (${toInt(c.dgs)} DG)` : '';
    };
    texto(categoria(e.antes), categoria(e.despues), 'Edad');
    texto(`${razaDelCuerpo(e.antes)?.Tamano?.Nombre ?? ''}`, `${razaDelCuerpo(e.despues)?.Tamano?.Nombre ?? ''}`, 'Tamaño');
    filas.push(...filasDeCaracteristicas(e.antes, e.despues, porque));
    filas.push(...filasDePgYCombate(e.antes, e.despues, e.pg, e.tiradas, porque));
    filas.push(...filasDeRasgosRaciales(e.antes, e.despues, porque));
    const nuevas = nombresNuevos(nombresDeDotes(e.antes), nombresDeDotes(e.despues));
    if (nuevas.length)
        filas.push({ que: 'Dotes', antes: '—', ahora: nuevas.join(', '), porque });
    return filas;
}
