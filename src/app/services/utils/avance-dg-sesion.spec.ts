import { OpcionAvanceDgDisponible, Personaje } from 'src/app/interfaces/personaje';
import { razaAvanzadaApi, razaConAvanceApi } from 'src/testing/raza-con-avance';
import { caracteristicasDelAvanceDg } from './avance-dg-comparacion';
import { cambiosDelAvanceDg, filasDelAvanceEnLaSesion, loQueEligeDespues, pasosDeLaOpcion } from './avance-dg-sesion';
import { normalizeRazaApi } from './raza-mapper';

describe('Añadir DG raciales en una sesión (fase 5, tanda 5c)', () => {
    const opcion = (extra: Partial<OpcionAvanceDgDisponible> = {}): OpcionAvanceDgDisponible => ({
        dgs: 8, tamano: { id: 6, nombre: 'Grande' }, vd: 6, dgsAnadidos: 4, dotes: 1, mejoras: [8], puntosHabilidad: 4, admitida: true,
        motivo: null, ...extra,
    });
    const actual = () => normalizeRazaApi(razaConAvanceApi());
    const nueva = (dgs = 8) => normalizeRazaApi(razaAvanzadaApi(dgs));

    it('lo que cambia al elegir: frente a su raza de ahora, con el VD del PNJ y sin las dotes', () => {
        const filas = filasDelAvanceEnLaSesion(actual(), nueva(), 4, 6);
        expect(filas.map((f) => f.etiqueta)).toEqual(['Dados de golpe', 'Tamaño', 'Valor de desafío', 'Ataque base']);
        expect(filas.find((f) => f.etiqueta === 'Valor de desafío')).toEqual(jasmine.objectContaining({ manual: '4', avanzado: '6' }));
        // Con el mismo VD del PNJ, sin esa fila aunque cambie el de la raza.
        expect(filasDelAvanceEnLaSesion(actual(), nueva(), 6, 6).some((f) => f.etiqueta === 'Valor de desafío')).toBeFalse();
    });

    it('las características por el tamaño: solo lo que suma de más sobre su avance de ahora', () => {
        expect(caracteristicasDelAvanceDg(nueva(12).Avance, nueva(8).Avance)).toEqual([]);
        expect(caracteristicasDelAvanceDg(nueva(8).Avance, nueva(6).Avance).map((c) => `${c.nombre} ${c.valor}`))
            .toEqual(['Fuerza +8', 'Destreza −2', 'Constitución +4']);
    });

    it('lo que elige después: los PG con su dado, los +1, las dotes y los puntos de habilidad', () => {
        expect(loQueEligeDespues(opcion(), 8)).toEqual([
            { nombre: 'Puntos de golpe', valor: '4d8' },
            { nombre: '+1 a una característica', valor: 'a nivel 8' },
            { nombre: 'Dote', valor: '1' },
            { nombre: 'Puntos de habilidad', valor: '4' },
        ]);
        expect(loQueEligeDespues(opcion({ dgs: 12, dgsAnadidos: 8, dotes: 2, mejoras: [8, 12] }), 8).slice(1, 3)).toEqual([
            { nombre: '+1 a una característica', valor: 'a los niveles 8 y 12' },
            { nombre: 'Dotes', valor: '2' },
        ]);
        expect(loQueEligeDespues(opcion({ dgs: 5, dgsAnadidos: 1, dotes: 0, mejoras: [], puntosHabilidad: 1 }), 8).map((p) => p.nombre))
            .toEqual(['Puntos de golpe', 'Puntos de habilidad']);
    });

    it('los pasos que tocan con una opción', () => {
        expect(pasosDeLaOpcion(null)).toEqual(['dgs', 'pg', 'habilidades', 'resumen']);
        expect(pasosDeLaOpcion(opcion())).toEqual(['dgs', 'incremento', 'pg', 'habilidades', 'dotes', 'resumen']);
        expect(pasosDeLaOpcion(opcion({ dotes: 0, mejoras: [], puntosHabilidad: 0 }))).toEqual(['dgs', 'pg', 'resumen']);
    });

    it('el resumen: sus DG, el tamaño con su rango, el VD, las características con su porqué, los PG y lo nuevo', () => {
        const antes = { Fuerza: 15, Destreza: 14, Constitucion: 18, Vida: 37, Ataque_base: '+4', Armadura_natural: 4,
            DotesContextuales: [], Habilidades: [{ Id: 1, Nombre: 'Avistar', Rangos: 4 }], Raciales: [] } as unknown as Personaje;
        const despues = { ...antes, Fuerza: 24, Destreza: 12, Constitucion: 22, Ataque_base: '+8', Armadura_natural: 6,
            DotesContextuales: [{ Contexto: { Extra: '' }, Dote: { Nombre: 'Ataque poderoso' } }],
            Habilidades: [{ Id: 1, Nombre: 'Avistar', Rangos: 6 }] } as unknown as Personaje;
        const cambios = cambiosDelAvanceDg({
            antes, despues, actual: actual(), nueva: nueva(), opcion: opcion(), vdAntes: 4,
            pg: { total: 90, nuevos: 45, cambio: 8, exacto: true }, tiradas: [5, 7, 3, 6], pgPorTamano: 0,
        });
        const fila = (que: string) => cambios.find((c) => c.que === que);
        expect(cambios[0]).toEqual({ que: 'DG raciales', antes: '4d8', ahora: '8d8', porque: '4 DG añadidos' });
        expect(fila('Tamaño')).toEqual({ que: 'Tamaño', antes: 'Mediano', ahora: 'Grande', porque: 'De 7 a 12 DG es grande' });
        expect(fila('Valor de desafío')).toEqual(jasmine.objectContaining({ antes: '4', ahora: '6' }));
        expect(fila('Fuerza')?.porque).toBe('+8 por el tamaño y +1 por el incremento');
        expect(fila('Destreza')?.porque).toBe('−2 por el tamaño');
        expect(fila('Constitución')?.porque).toBe('+4 por el tamaño');
        expect(fila('Puntos de golpe')).toEqual(jasmine.objectContaining({ antes: '37', ahora: '90' }));
        expect(fila('Habilidades')).toEqual(jasmine.objectContaining({ ahora: 'Avistar +2', porque: 'Los puntos de sus DG nuevos' }));
        expect(fila('Dotes')?.porque).toBe('Sus DG nuevos');

        // Los PG adicionales de su tipo que cambian con el tamaño, en el porqué de los PG.
        const constructo = cambiosDelAvanceDg({
            antes, despues, actual: actual(), nueva: nueva(), opcion: opcion(), vdAntes: 4,
            pg: { total: 100, nuevos: 45, cambio: 8, exacto: true }, tiradas: [5, 7, 3, 6], pgPorTamano: 10,
        });
        expect(constructo.find((c) => c.que === 'Puntos de golpe')?.porque).toContain('+10 de su tipo por el tamaño');
    });
});
