import { Clase } from 'src/app/interfaces/clase';
import { Personaje } from 'src/app/interfaces/personaje';
import { normalizeClase } from 'src/app/services/clase.service';
import { CLASES_SUSTITUCION_MASCOTAS, personajeConSustituciones } from 'src/testing/niveles-sustitucion-mascotas-api';
import { resolverEstadoCuposCompanero } from './companero-reglas';
import { normalizeDoteApi } from './dote-mapper';
import { resolverEstadoCuposFamiliar } from './familiar-reglas';
import { DotesDelAmo, nivelConLasDotes } from './mascota-cupos';
import { calcularNivelesLanzadorPersonaje, nivelesDeOtrasClasesAlNivelDeLanzador } from './nivel-lanzador-personaje';
import { rasgosTipoSinQuitados } from './plantilla-elegibilidad';
import { normalizeSubtipoDetalle, normalizeSubtipoResumen } from './subtipo-mapper';

/*
 * La tanda 2B de la fase 1 de personajes (contrato: catalogos.md y personajes.md; la API, tests/test_fase1_tanda2b.py):
 * Vínculo natural en el nivel efectivo del compañero (F26), los rasgos de su tipo que quita el constructo viviente
 * (B18 (5)) y el nivel de lanzador del hierofante (N2), todo de los datos y no por su nombre.
 */

const VINCULO_NATURAL = { Nombre: 'Vínculo natural', Mascota_nivel_efectivo: [{ Mascota: 'companero' as const, Suma: 3, Hasta_nivel_personaje: true }] };

describe('Vínculo natural en el nivel efectivo del compañero (F26)', () => {
    const delAmo = (nivelPersonaje: number | null, dotes = [VINCULO_NATURAL]): DotesDelAmo => ({ dotes, nivelPersonaje });

    it('suma 3, sin pasar del nivel de personaje (El aventurero completo, pág. 112)', () => {
        expect(nivelConLasDotes(4, 'companero', delAmo(8))).toEqual({ nivel: 7, sumas: [{ dote: 'Vínculo natural', valor: 3 }] });
        expect(nivelConLasDotes(4, 'companero', delAmo(5))).toEqual({ nivel: 5, sumas: [{ dote: 'Vínculo natural', valor: 1 }] });
        expect(nivelConLasDotes(6, 'companero', delAmo(6))).toEqual({ nivel: 6, sumas: [] });
        expect(nivelConLasDotes(4, 'companero', delAmo(null))).toEqual({ nivel: 7, sumas: [{ dote: 'Vínculo natural', valor: 3 }] });
    });

    it('sin la mascota, sin dotes que le sumen o de la otra mascota, no suma', () => {
        expect(nivelConLasDotes(0, 'companero', delAmo(8)).nivel).toBe(0);
        expect(nivelConLasDotes(4, 'companero', delAmo(8, [])).nivel).toBe(4);
        expect(nivelConLasDotes(4, 'familiar', delAmo(8)).nivel).toBe(4);
        expect(nivelConLasDotes(4, 'companero', null).nivel).toBe(4);
    });

    it('el explorador 8 (druida efectivo 4) cuenta como druida 7; el druida 6, como druida 6', () => {
        const explorador = personajeConSustituciones([['Explorador', 8]]);
        const estado = resolverEstadoCuposCompanero(explorador, CLASES_SUSTITUCION_MASCOTAS, delAmo(8));
        expect(estado.nivelEfectivo).toBe(7);
        expect(estado.sumasDeDotes).toEqual([{ dote: 'Vínculo natural', valor: 3 }]);
        expect(resolverEstadoCuposCompanero(explorador, CLASES_SUSTITUCION_MASCOTAS).nivelEfectivo).toBe(4);
        const druida = personajeConSustituciones([['Druida', 6]]);
        expect(resolverEstadoCuposCompanero(druida, CLASES_SUSTITUCION_MASCOTAS, delAmo(6)).nivelEfectivo).toBe(6);
    });

    it('al familiar no le suma una dote del compañero', () => {
        const hechicero = personajeConSustituciones([['Hechicero', 3]]);
        expect(resolverEstadoCuposFamiliar(hechicero, CLASES_SUSTITUCION_MASCOTAS, delAmo(3)).nivelEfectivo)
            .toBe(resolverEstadoCuposFamiliar(hechicero, CLASES_SUSTITUCION_MASCOTAS).nivelEfectivo);
    });

    it('el mapper de la dote lee Mascota_nivel_efectivo y descarta las filas sin mascota o sin suma', () => {
        const dote = normalizeDoteApi({
            Id: 569, Nombre: 'Vínculo natural',
            Mascota_nivel_efectivo: [
                { Mascota: 'companero', Suma: 3, Hasta_nivel_personaje: true },
                { Mascota: 'otra', Suma: 2, Hasta_nivel_personaje: false },
                { Mascota: 'familiar', Suma: 0, Hasta_nivel_personaje: false },
            ],
        });
        expect(dote.Mascota_nivel_efectivo).toEqual([{ Mascota: 'companero', Suma: 3, Hasta_nivel_personaje: true }]);
        expect(normalizeDoteApi({ Id: 1, Nombre: 'Alerta' }).Mascota_nivel_efectivo).toEqual([]);
    });
});

describe('Los rasgos de su tipo que quita un subtipo: el constructo viviente (B18 (5))', () => {
    const vision = { Id: 7, Nombre: "Visión en la oscuridad hasta 60' y visión en la penumbra" };
    const inmune = { Id: 24, Nombre: 'Inmunidad a todos los efectos enajenadores' };
    const veneno = { Id: 18, Nombre: 'Inmunidad al veneno' };

    it('el mapper del subtipo lee Rasgos_tipo_quitados en el resumen y en el detalle', () => {
        const raw = { Id: 70, Nombre: 'Constructo viviente', Rasgos_tipo_quitados: [vision, inmune] };
        expect(normalizeSubtipoResumen(raw).Rasgos_tipo_quitados).toEqual([vision, inmune]);
        expect(normalizeSubtipoDetalle(raw).Rasgos_tipo_quitados).toEqual([vision, inmune]);
        expect(normalizeSubtipoResumen({ Id: 1, Nombre: 'Fuego' }).Rasgos_tipo_quitados).toEqual([]);
    });

    it('quita del tipo los rasgos del subtipo, junto con los de las plantillas, y conserva los demás', () => {
        const constructoViviente = { Rasgos_tipo_quitados: [vision, inmune] };
        expect(rasgosTipoSinQuitados([vision, inmune, veneno], [constructoViviente])).toEqual([veneno]);
        expect(rasgosTipoSinQuitados([vision, inmune, veneno], [null, { Rasgos_tipo_quitados: [veneno] }, constructoViviente])).toEqual([]);
    });
});

describe('El nivel de lanzador del hierofante (N2): una clase que suma al de las de su tipo', () => {
    function diarios(...valores: number[]): Record<string, number> {
        const salida: Record<string, number> = {};
        for (let nivel = 0; nivel <= 9; nivel++)
            salida[`Nivel_${nivel}`] = valores[nivel] ?? -1;
        return salida;
    }
    const tabla = (niveles: number, conDiarios: boolean) => Array.from({ length: niveles }, (_v, i) => ({
        Nivel: i + 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
        Conjuros_diarios: conDiarios ? diarios(3, 1) : diarios(),
    }));
    const clase = (raw: Record<string, any>): Clase => normalizeClase({ Nivel_max_claseo: 20, ...raw });

    const clerigo = clase({ Id: 3, Nombre: 'Clérigo', Conjuros: { Divinos: true }, Desglose_niveles: tabla(20, true) });
    const mago = clase({ Id: 9, Nombre: 'Mago', Conjuros: { Arcanos: true }, Desglose_niveles: tabla(20, true) });
    const hierofante = clase({ Id: 391, Nombre: 'Hierofante', Conjuros: { Divinos: true, Suma_nivel_lanzador: true }, Desglose_niveles: tabla(5, false) });
    const catalogo = [clerigo, mago, hierofante];
    const personaje = (clases: Array<[string, number]>) =>
        ({ desgloseClases: clases.map(([Nombre, Nivel]) => ({ Nombre, Nivel })), Raciales: [] } as unknown as Personaje);

    it('el mapper de la clase lee Suma_nivel_lanzador', () => {
        expect(hierofante.Conjuros.Suma_nivel_lanzador).toBeTrue();
        expect(clerigo.Conjuros.Suma_nivel_lanzador).toBeFalse();
    });

    it('suma sus niveles a una clase divina que ya lanza, no a una arcana ni a sí misma', () => {
        const clases = [{ clase: clerigo, nivel: 12 }, { clase: mago, nivel: 3 }, { clase: hierofante, nivel: 2 }];
        expect(nivelesDeOtrasClasesAlNivelDeLanzador(clerigo, clases)).toBe(2);
        expect(nivelesDeOtrasClasesAlNivelDeLanzador(mago, clases)).toBe(0);
        expect(nivelesDeOtrasClasesAlNivelDeLanzador(hierofante, clases)).toBe(0);
    });

    it('clérigo 12/hierofante 2 lanza a 14; el mago, a su nivel; el hierofante solo no lanza', () => {
        const resumen = calcularNivelesLanzadorPersonaje(personaje([['Clérigo', 12], ['Mago', 3], ['Hierofante', 2]]), catalogo, 17);
        expect(resumen.map((r) => [r.nombreClase, r.nivelLanzador])).toEqual([['Clérigo', 14], ['Mago', 3]]);
        expect(calcularNivelesLanzadorPersonaje(personaje([['Hierofante', 2]]), catalogo, 2)).toEqual([]);
    });
});
