import { Plantilla } from 'src/app/interfaces/plantilla';
import { gruposDeLaPlantilla, plantillaConLoQueTiene, plantillaConSusElecciones } from './plantilla-elecciones';

const rasgo = (Id: number, Opcional?: number) => ({ Racial: { Id, Nombre: `Rasgo ${Id}` }, Dg: 0, ...(Opcional ? { Opcional } : {}) });
const SEMIDRAGON = { Id: 7, Nombre: 'Semidragón', Raciales: [rasgo(1), rasgo(2, 1), rasgo(3, 1), rasgo(4, 1)], Grupos_raciales: [] } as unknown as Plantilla;
const ids = (plantilla: Plantilla | null) => plantilla?.Raciales.map((item) => item.Racial.Id);

describe('plantilla-elecciones (API 1.80.0)', () => {
    it('uno de cada grupo, con lo que da siempre; sin elegir, no se toma', () => {
        expect(gruposDeLaPlantilla(SEMIDRAGON).map((grupo) => [grupo.grupo, grupo.elecciones, grupo.opciones.length])).toEqual([[1, 1, 3]]);
        expect(ids(plantillaConSusElecciones(SEMIDRAGON, { 1: 'id:3' }))).toEqual([1, 3]);
        expect(plantillaConSusElecciones(SEMIDRAGON, null)).toBeNull();
        expect(plantillaConSusElecciones(SEMIDRAGON, { 1: ['id:2', 'id:3'] })).toBeNull();
        expect(SEMIDRAGON.Raciales.length).toBe(4);
    });

    it('los que diga su grupo', () => {
        const dos = { ...SEMIDRAGON, Grupos_raciales: [{ Grupo: 1, Elecciones: 2 }] };
        expect(plantillaConSusElecciones(dos, { 1: 'id:3' })).toBeNull();
        expect(ids(plantillaConSusElecciones(dos, { 1: ['id:4', 'id:2'] }))).toEqual([1, 2, 4]);
    });

    it('sin rasgos a elegir, la misma plantilla', () => {
        const liche = { ...SEMIDRAGON, Raciales: [rasgo(1)] } as unknown as Plantilla;
        expect(gruposDeLaPlantilla(liche)).toEqual([]);
        expect(plantillaConSusElecciones(liche, null)).toBe(liche);
    });

    it('la de una ficha guardada da lo que el personaje tiene', () => {
        expect(ids(plantillaConLoQueTiene(SEMIDRAGON, [{ Id: 1 }, { Id: 4 }]))).toEqual([1, 4]);
        expect(ids(plantillaConLoQueTiene(SEMIDRAGON, null))).toEqual([1]);
    });
});
