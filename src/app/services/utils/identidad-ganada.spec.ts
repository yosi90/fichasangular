import { conLosRasgosDeSusAptitudes, identidadGanada, textosDeLoQueEs } from './identidad-ganada';

// Los mismos casos que `utils/identidad_ganada.py` de la API (`tests/test_identidad_ganada_rol_dev.py`).
describe('identidad-ganada', () => {
    const da = (Id: number, Nivel?: number) => ({ Racial: { Id, Nombre: `Rasgo ${Id}` }, Id_extra: null, Extra: null, Sustituye: null, Nivel });
    const AJENO = { Tipo: { Id: 2, Nombre: 'Ajeno' }, Subtipo: { Id: 5, Nombre: 'bueno' }, Nivel: 20 };
    // La senda del convocador divino: se elige a nivel 1 y da alas y tipo a 20.
    const clase = (nivel: number, nombre = 'Convocador') => ({
        nombre, nivel, clase: { Desglose_niveles: [{ Nivel: 1, Especiales: [
            { Especial: { Id: 9, Nombre: 'Senda' }, Raciales: [da(50, 20), da(51)], Tipo_criatura: AJENO },
        ] }] } as any,
    });
    const APTITUDES = [{ Id: 9 }];
    const rasgos = (...clases: ReturnType<typeof clase>[]) => conLosRasgosDeSusAptitudes([], clases, APTITUDES)
        .map((r) => [r.Id, r.Origen, r.Nivel_de_su_clase]);
    const tipo = (nivel: number) => identidadGanada({ clases: [clase(nivel)], aptitudes: APTITUDES, aptitudesConSubtipo: new Map(), dotes: [] });

    it('lo que da una aptitud a un nivel mayor que el de su fila llega a ese nivel', () => {
        expect(rasgos(clase(19))).toEqual([[51, 'Convocador 1: Senda', 19]]);
        expect(rasgos(clase(20))).toEqual([[51, 'Convocador 1: Senda', 20], [50, 'Convocador 20: Senda', 20]]);
        expect(tipo(19).tipo).toBeNull();
        expect(tipo(20).tipo?.Nombre).toBe('Ajeno');
        expect(tipo(20).subtipos.map((s) => s.Nombre)).toEqual(['bueno']);
    });

    it('la tabla de la clase no repite lo que solo distingue al rasgo en el catálogo, y dice el nivel si llega después', () => {
        const fila = (Nombre: string, Nivel = 1) => ({ Raciales: [{ ...da(1, Nivel), Racial: { Id: 1, Nombre } }] }) as any;
        expect(textosDeLoQueEs(fila('Alas (Discípulo del dragón)'), 'Alas', 'Discípulo del dragón', 1)).toEqual([]);
        expect(textosDeLoQueEs(fila('Quitar enfermedad 2/semana (aptitud de clase)'), 'Quitar enfermedad', 'Paladín', 1)).toEqual(['Quitar enfermedad 2/semana']);
        expect(textosDeLoQueEs(fila('Reducción (hierro)', 20), 'Senda', 'Convocador', 1)).toEqual(['Reducción (hierro) (a 20.º)']);
        const penumbra = { ...fila('Visión en la penumbra').Raciales![0], Si_lo_tiene: { Id: 9, Nombre: 'Visión en la penumbra triple' } as any };
        expect(textosDeLoQueEs({ Raciales: [penumbra] }, 'Visión en la penumbra', 'Señor de las bestias', 1))
            .toEqual(['Visión en la penumbra (si ya la tenía, Visión en la penumbra triple)']);
        expect(textosDeLoQueEs({ Tipo_criatura: AJENO }, 'Senda', 'Convocador', 1)).toEqual(['tipo Ajeno (bueno) (a 20.º)']);
    });

    it('el mismo rasgo de dos clases cuenta una vez, al nivel de la más alta', () => {
        expect(rasgos(clase(3), clase(7, 'Otra'))).toEqual([[51, 'Convocador 1: Senda', 7]]);
    });
});
