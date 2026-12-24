import { conLosRasgosDeSusAptitudes, identidadGanada } from './identidad-ganada';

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

    it('el mismo rasgo de dos clases cuenta una vez, al nivel de la más alta', () => {
        expect(rasgos(clase(3), clase(7, 'Otra'))).toEqual([[51, 'Convocador 1: Senda', 7]]);
    });
});
