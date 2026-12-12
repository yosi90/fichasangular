import { PersonajeCreateRequestDto } from 'src/app/interfaces/personajes-api';
import { cambioParaLasDotes, eleccionesDelPersonaje, fichaConElCambio, intercambiosPosibles, maximoDelIntercambio, nivelesTrasElCambio } from './intercambio-ex-clase';

/*
 * Intercambiar niveles de una ex clase por niveles de otra (reglas épicas, tanda 8f): el paladín caído de 12.º nivel que pasa a
 * guardia negro 10 y paladín 2 (Guía del DM, pág. 190), con tablas de prueba y la progresión épica del paladín y del
 * guardia negro de rol_dev (`Nivel_max_claseo` 20 y 10, `Nivel_max_epico` 40, `Dote_epica_cada` 3).
 */

const PALADIN = 11;
const GUARDIA = 34;
const IMPOSICION = 50;
const CASTIGAR_BIEN = 60;
const FURTIVO = 78;
const COMPANERO = 90;

function tabla(nombre: string, niveles: number, especiales: Record<number, number[]> = {}, dotes: Record<number, number[]> = {}): any[] {
    return Array.from({ length: niveles }, (_, i) => ({
        Nivel: i + 1, Ataque_base: `+${i + 1}`,
        Salvaciones: { Fortaleza: `+${2 + Math.floor((i + 1) / 2)}`, Reflejos: `+${Math.floor((i + 1) / 3)}`, Voluntad: `+${Math.floor((i + 1) / 3)}` },
        Especiales: (especiales[i + 1] ?? []).map((id) => ({ Especial: { Id: id, Nombre: `${nombre} ${id}` }, Id_extra: null, Opcional: 0 })),
        Dotes: (dotes[i + 1] ?? []).map((id) => ({ Dote: { Id: id, Nombre: `Dote ${id}` }, Id_extra: null, Opcional: 0 })),
    }));
}

const paladin: any = {
    Id: PALADIN, Nombre: 'Paladín', Nivel_max_claseo: 20, Nivel_max_epico: 40, Dote_epica_cada: 3, Solo_epica: false, Conjuros: {},
    Desglose_niveles: tabla('Paladín', 20, { 2: [IMPOSICION] }),
};
const guardia: any = {
    Id: GUARDIA, Nombre: 'Guardia negro', Nivel_max_claseo: 10, Nivel_max_epico: 40, Dote_epica_cada: 3, Solo_epica: false, Conjuros: {},
    Desglose_niveles: tabla('Guardia', 10, { 2: [CASTIGAR_BIEN] }, { 3: [500] }),
    Intercambio_ex_clase: [{ Clase_ex: { Id: PALADIN, Nombre: 'Paladín' }, Nivel_ex: 11 }],
    Segun_ex_clase: [
        { Clase_ex: { Id: PALADIN, Nombre: 'Paladín' }, Nivel_ex: 1, Nivel: 5, Especial: { Id: FURTIVO, Nombre: 'Ataque furtivo' }, Extra: { Id: 1, Nombre: '1d6' } },
        { Clase_ex: { Id: PALADIN, Nombre: 'Paladín' }, Nivel_ex: 9, Nivel: 5, Especial: { Id: COMPANERO, Nombre: 'Compañero' }, Extra: { Id: 0, Nombre: '' } },
    ],
};

function claseos(clase: string, n: number): any[] {
    const fort = (k: number) => k > 0 ? 2 + Math.floor(k / 2) : 0;
    return Array.from({ length: n }, (_, i) => ({ valor: fort(i + 1) - fort(i), origen: `${clase} nivel ${i + 1}` })).filter((m) => m.valor !== 0);
}

function paladinCaido(nivelesPaladin: number, epicosDesde = 99): PersonajeCreateRequestDto {
    const niveles = Array.from({ length: nivelesPaladin }, (_, i) => ({
        idClase: PALADIN, nivelClase: i + 1, pg: { tirada: 6, maximo: i === 0 }, ordenConocido: true, epico: i + 1 >= epicosDesde,
        elecciones: [
            ...(i + 1 === 2 ? [{ tipo: 'especial', idElemento: IMPOSICION, idExtra: 0 }] : []),
            ...(i + 1 === 12 ? [{ tipo: 'dote', idElemento: 7, idExtra: 0, origen: 'Nivel 12', hueco: 'nivel' }, { tipo: 'incremento', idElemento: 1, valor: 1 }] : []),
        ],
    }));
    return {
        personaje: { nombre: 'Caído', ataqueBase: `+${Math.min(20, nivelesPaladin)}`, puntosGolpe: 90 } as any,
        caracteristicas: {} as any,
        modificadores: { salvaciones: { fortaleza: { claseos: claseos('Paladín', Math.min(20, nivelesPaladin)), varios: [] }, reflejos: { claseos: [], varios: [] }, voluntad: { claseos: [], varios: [] } } } as any,
        colecciones: {
            clases: [{ idClase: PALADIN, nivel: nivelesPaladin }],
            dotes: [{ idDote: 7, idExtra: 0, origen: 'Nivel 12' }],
            especiales: [{ idEspecial: IMPOSICION, idExtra: 0 }], idiomas: [], dominios: [], conjurosConocidos: [],
        } as any,
        niveles: niveles as any,
    } as PersonajeCreateRequestDto;
}

describe('intercambio-ex-clase (reglas épicas, tanda 8f)', () => {
    it('ofrece el intercambio al ex paladín con 11 niveles o más, sin pasar del máximo del guardia negro', () => {
        const ex = { Nombre: 'Ex paladín', Motivos: [], Pierde_magia: false, Requiere_expiacion: true };
        const desglose = (nivel: number, guardiaNivel = 0): any[] => [
            { Id: PALADIN, Nombre: 'Paladín', Nivel: nivel, Ex: ex },
            ...(guardiaNivel ? [{ Id: GUARDIA, Nombre: 'Guardia negro', Nivel: guardiaNivel }] : []),
        ];
        expect(intercambiosPosibles([paladin, guardia], desglose(12))).toEqual([jasmine.objectContaining({
            idClase: GUARDIA, idClaseEx: PALADIN, nivelExMinimo: 11, nivelEx: 12, nivelClase: 0, maximo: 10,
        })]);
        expect(intercambiosPosibles([paladin, guardia], desglose(13, 4))[0].maximo).toBe(6);
        expect(intercambiosPosibles([paladin, guardia], desglose(10))).toEqual([]);
        expect(intercambiosPosibles([paladin, guardia], [{ Id: PALADIN, Nombre: 'Paladín', Nivel: 12 } as any])).toEqual([]);
        expect(intercambiosPosibles([paladin, guardia], desglose(13, 10))).toEqual([]);
    });

    it('el máximo y el que propone, con los niveles épicos (C1 de la revisión del máster)', () => {
        const ex = { Nombre: 'Ex paladín', Motivos: [], Pierde_magia: false, Requiere_expiacion: true };
        const desglose = (nivel: number, guardiaNivel = 0): any[] => [
            { Id: PALADIN, Nombre: 'Paladín', Nivel: nivel, Ex: ex },
            ...(guardiaNivel ? [{ Id: GUARDIA, Nombre: 'Guardia negro', Nivel: guardiaNivel }] : []),
        ];
        // Paladín 12, sin niveles épicos: 10 (el guardia negro no pasa de su tabla).
        expect(intercambiosPosibles([paladin, guardia], desglose(12), { niveles: paladinCaido(12).niveles })[0].maximo).toBe(10);
        // Paladín 22 con el 21.º y el 22.º épicos: 12 (el 11.º y el 12.º de guardia negro caen en ellos).
        expect(intercambiosPosibles([paladin, guardia], desglose(22), { niveles: paladinCaido(22, 21).niveles })[0].maximo).toBe(12);
        // Paladín 22 sin niveles épicos marcados (una campaña antigua): 10.
        expect(maximoDelIntercambio(guardia, PALADIN, 0, 22, { niveles: paladinCaido(22).niveles })).toBe(10);
        // Paladín 12 y guardia negro 10, sin niveles épicos: ninguno, ni el cambio.
        const conGuardia = [
            ...(paladinCaido(12).niveles ?? []),
            ...Array.from({ length: 10 }, (_, i) => ({ idClase: GUARDIA, nivelClase: i + 1, ordenConocido: true, epico: false, elecciones: [] })),
        ] as any[];
        expect(maximoDelIntercambio(guardia, PALADIN, 10, 12, { niveles: conGuardia })).toBe(0);
        expect(intercambiosPosibles([paladin, guardia], desglose(12, 10), { niveles: conGuardia })).toEqual([]);
        // Sin los niveles (el historial), la cota con cuántos niveles épicos tiene.
        expect(intercambiosPosibles([paladin, guardia], desglose(22), { nivelesEpicos: 2 })[0].maximo).toBe(12);
        expect(intercambiosPosibles([paladin, guardia], desglose(12, 10), { nivelesEpicos: 0 })).toEqual([]);
        expect(intercambiosPosibles([paladin, guardia], desglose(12, 10), { nivelesEpicos: 2 })[0].maximo).toBe(2);
    });

    it('los niveles más altos de la ex clase pasan a la otra en su sitio y los de la otra se numeran de nuevo, como la API', () => {
        const niveles: any[] = [
            { idClase: PALADIN, nivelClase: 1 }, { idClase: PALADIN, nivelClase: 2 }, { idClase: PALADIN, nivelClase: 3 },
            { idClase: GUARDIA, nivelClase: 1 }, { idClase: GUARDIA, nivelClase: 2 },
        ];
        const r = nivelesTrasElCambio(niveles, GUARDIA, PALADIN, 2);
        expect(r.niveles.map((n) => [n.idClase, n.nivelClase])).toEqual([[PALADIN, 1], [GUARDIA, 1], [GUARDIA, 2], [GUARDIA, 3], [GUARDIA, 4]]);
        expect([...r.convertidos].sort()).toEqual([1, 2]);
        expect([...r.cambiados].sort()).toEqual([1, 2, 3, 4]);
        expect(niveles[1].idClase).toBe(PALADIN);
        niveles[3].idNivelSustitucion = 5;
        expect(() => nivelesTrasElCambio(niveles, GUARDIA, PALADIN, 2)).toThrowError(/sustitución/);
    });

    it('se quedan las elecciones del personaje y se van las de la clase', () => {
        const elecciones: any[] = [
            { tipo: 'dote', idElemento: 1, hueco: 'nivel' }, { tipo: 'dote', idElemento: 2, hueco: 'adicional' },
            { tipo: 'dote', idElemento: 3, origen: 'Paladín nivel 3' }, { tipo: 'especial', idElemento: 4 }, { tipo: 'rangos', idElemento: 5, valor: 2 },
            { tipo: 'conjuro', idElemento: 6 }, { tipo: 'incremento', idElemento: 1, valor: 1 },
        ];
        expect(eleccionesDelPersonaje(elecciones, 'Paladín nivel 3').map((e) => e.idElemento)).toEqual([1, 5, 1]);
    });

    it('paladín caído 12 → guardia negro 10 y paladín 2: clases, aptitudes, ataque base, salvaciones y niveles', () => {
        const entrada = paladinCaido(12);
        const r = fichaConElCambio({ entrada, clase: guardia, claseEx: paladin, cuantos: 10, exClases: [{ id: PALADIN, nivel: 12 }] });
        expect(r.nivelExDespues).toBe(2);
        expect(r.nivelDespues).toBe(10);
        expect(r.ficha.colecciones!.clases).toEqual([{ idClase: PALADIN, nivel: 2 }, { idClase: GUARDIA, nivel: 10 }]);
        expect(r.ficha.niveles!.map((n) => [n.idClase, n.nivelClase])).toEqual([
            [PALADIN, 1], [PALADIN, 2], ...Array.from({ length: 10 }, (_, i) => [GUARDIA, i + 1]),
        ]);
        // El nivel 12 conserva su dote de nivel y su incremento.
        expect(r.ficha.niveles![11].elecciones!.filter((e) => e.tipo !== 'especial').map((e) => e.tipo)).toEqual(['dote', 'incremento']);
        // Gana lo de su tabla (castigar al bien en el 2, la dote del 3) y el ataque furtivo del 5 con paladín 2; no el compañero,
        // que pide 9 de paladín.
        const especiales = (r.ficha.colecciones as any).especiales.map((e: any) => e.idEspecial);
        expect(especiales).toEqual(jasmine.arrayWithExactContents([IMPOSICION, CASTIGAR_BIEN, FURTIVO]));
        expect(r.ficha.niveles![6].elecciones).toContain(jasmine.objectContaining({ tipo: 'especial', idElemento: FURTIVO, idExtra: 1 }));
        expect((r.ficha.colecciones as any).dotes).toContain(jasmine.objectContaining({ idDote: 500, origen: 'Guardia negro nivel 3' }));
        expect(r.anadido.especiales).not.toContain(COMPANERO);
        // Ataque base: paladín 2 (+2) y guardia negro 10 (+10), lo mismo que paladín 12.
        expect(r.ataqueBase).toEqual({ antes: '+12', despues: '+12/+7/+2' });
        // Fortaleza: paladín 2 (+3) y guardia negro 10 (+7) frente a paladín 12 (+8).
        expect(r.salvaciones.fortaleza).toEqual({ antes: 8, despues: 10 });
        const fort = (r.ficha.modificadores as any).salvaciones.fortaleza.claseos;
        expect(fort.filter((m: any) => m.origen.startsWith('Paladín')).map((m: any) => m.origen)).toEqual(['Paladín nivel 1', 'Paladín nivel 2']);
        expect(fort.reduce((t: number, m: any) => t + m.valor, 0)).toBe(10);
        // No cambian sus PG ni el dado de golpe de los niveles.
        expect(r.ficha.personaje.puntosGolpe).toBe(90);
        expect(r.ficha.niveles![11].pg).toEqual({ tirada: 6, maximo: false });
        expect(entrada.colecciones!.clases).toEqual([{ idClase: PALADIN, nivel: 12 }]);
    });

    it('intercambiar todos los niveles se lleva lo que daba la ex clase en ellos', () => {
        const r = fichaConElCambio({ entrada: paladinCaido(12), clase: guardia, claseEx: paladin, cuantos: 10, exClases: [{ id: PALADIN, nivel: 12 }] });
        expect(r.quitado.especiales).toEqual([]);
        const solo2 = fichaConElCambio({ entrada: paladinCaido(11), clase: guardia, claseEx: paladin, cuantos: 10, exClases: [{ id: PALADIN, nivel: 11 }] });
        // Paladín 1 y guardia negro 10: la imposición de manos del 2.º de paladín se va.
        expect(solo2.quitado.especiales).toEqual([IMPOSICION]);
        expect(solo2.ficha.niveles![1].elecciones!.some((e) => e.idElemento === IMPOSICION)).toBeFalse();
    });

    it('los niveles épicos conservan su marca y no suben el ataque base ni las salvaciones por la tabla', () => {
        // Paladín 22 con los niveles 21 y 22 épicos: cambia 10; el guardia negro 9 y 10 son épicos.
        const entrada = paladinCaido(22, 21);
        const r = fichaConElCambio({ entrada, clase: guardia, claseEx: paladin, cuantos: 10, exClases: [{ id: PALADIN, nivel: 22 }] });
        expect(r.ficha.niveles!.slice(20).map((n) => [n.idClase, n.nivelClase, n.epico])).toEqual([[GUARDIA, 9, true], [GUARDIA, 10, true]]);
        // Paladín 12 (+12) y guardia negro 8 (+8) frente a paladín 20 (+20).
        expect(r.ataqueBase.despues.startsWith('+20')).toBeTrue();
    });

    it('la dote adicional de una aptitud que da una dote (el ronin a 5.º y 9.º): se elige y entra con su hueco', () => {
        const DOTE_ADICIONAL = 5;
        const ronin: any = {
            ...guardia, Segun_ex_clase: [],
            Desglose_niveles: tabla('Ronin', 10).map((fila: any) => fila.Nivel === 5
                ? { ...fila, Especiales: [{ Especial: { Id: DOTE_ADICIONAL, Nombre: 'Dote adicional', Otorga_dote: true }, Id_extra: 0, Extra: '', Opcional: 0 }] }
                : fila),
        };
        const datos = { entrada: paladinCaido(12), clase: ronin, claseEx: paladin, cuantos: 10, exClases: [{ id: PALADIN, nivel: 12 }] };
        const sin = fichaConElCambio(datos);
        expect(sin.dotesPorElegir).toEqual([{
            clave: `6:adicional:${DOTE_ADICIONAL}:0`, indiceNivel: 6, nivel: { idClase: GUARDIA, nivelClase: 5 }, fuente: 'adicional',
            origen: 'Guardia negro nivel 5', tipoPermitido: null,
        }]);
        expect(sin.avisos).toContain('Falta elegir la dote adicional de guardia negro nivel 5.');
        expect((sin.ficha.colecciones as any).especiales.map((e: any) => e.idEspecial)).toContain(DOTE_ADICIONAL);

        const con = fichaConElCambio({ ...datos, dotesElegidas: { [sin.dotesPorElegir[0].clave]: { idDote: 321, idExtra: 0, origen: 'Dote adicional: Guardia negro nivel 5' } } });
        expect(con.avisos.some((a) => a.startsWith('Falta elegir'))).toBeFalse();
        expect((con.ficha.colecciones as any).dotes).toContain({ idDote: 321, idExtra: 0, origen: 'Dote adicional: Guardia negro nivel 5' });
        expect(con.ficha.niveles![6].elecciones).toContain(
            { tipo: 'dote', idElemento: 321, idExtra: 0, origen: 'Dote adicional: Guardia negro nivel 5', hueco: 'adicional' });
        expect(con.anadido.dotes).toContain(321);

        // Las dotes de después se juzgan con la ficha del cambio, sin la elegida (ya está en el motor): su tabla no da otras.
        const elegidas = { [sin.dotesPorElegir[0].clave]: { idDote: 321, idExtra: 0, origen: 'Dote adicional: Guardia negro nivel 5' } };
        const cambio = cambioParaLasDotes(con, ronin, paladin, elegidas);
        expect(cambio.ataqueBase).toBe(con.ficha.personaje.ataqueBase);
        expect(cambio.clases).toEqual([{ id: PALADIN, nombre: 'Paladín', nivel: 2 }, { id: GUARDIA, nombre: 'Guardia negro', nivel: 10 }]);
        expect(cambio.niveles).toBe(con.ficha.niveles!);
        expect(cambio.poneDotes).toEqual([]);
        expect(cambioParaLasDotes(con, ronin, paladin, {}).poneDotes).toEqual([{ id: 321, nombre: '', idExtra: 0, origen: 'Dote adicional: Guardia negro nivel 5' }]);
        expect(cambio.poneEspeciales).toContain({ id: DOTE_ADICIONAL, nombre: 'Dote adicional', idExtra: 0 });
        expect(cambio.quitaDotes).toEqual(con.quitado.dotes);
    });

    it('la dote adicional épica de los niveles épicos que entran: se ofrece en su nivel; sin elegir, queda libre', () => {
        const epico: any = { ...guardia, Dotes_adicionales_epicas: { Dotes: [{ Id: 90, Nombre: 'Fortaleza épica' }], Tipos: [] } };
        // Paladín 24 con los niveles 21 a 24 épicos: cambia 14, y el guardia negro 13 (el 23.º nivel) da la dote épica.
        const datos = { entrada: paladinCaido(24, 21), clase: epico, claseEx: paladin, cuantos: 14, exClases: [{ id: PALADIN, nivel: 24 }] };
        const sin = fichaConElCambio(datos);
        expect(sin.dotesPorElegir.map((p) => [p.clave, p.nivel.nivelClase, p.fuente])).toEqual([['22:epica', 13, 'epica']]);
        expect(sin.avisos).toContain('Una dote adicional épica sin elegir queda libre: se puede elegir después en «Corregir la ficha».');
        const con = fichaConElCambio({ ...datos, dotesElegidas: { '22:epica': { idDote: 90, idExtra: 0, origen: 'Dote adicional épica: Guardia negro nivel 13' } } });
        expect(con.ficha.niveles![22].elecciones).toContain(jasmine.objectContaining({ tipo: 'dote', idElemento: 90, hueco: 'epica' }));
        expect(con.avisos.some((a) => a.includes('épica'))).toBeFalse();
    });

    it('sin el orden de sus niveles no se puede', () => {
        const entrada = paladinCaido(12);
        (entrada.niveles![0] as any).ordenConocido = false;
        expect(() => fichaConElCambio({ entrada, clase: guardia, claseEx: paladin, cuantos: 10, exClases: [] })).toThrowError(/orden/);
    });
});
