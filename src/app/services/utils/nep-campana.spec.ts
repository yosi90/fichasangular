import { Plantilla } from 'src/app/interfaces/plantilla';
import { Raza } from 'src/app/interfaces/raza';
import { marcaFueraDelTope, motivoNepDeLaCampana, nepMaximoDelTope, nepMinimoDeRaza, nepMinimoSobreBase } from './nep-campana';

describe('El tope de NEP de la campaña', () => {
    const SIN_PLANTILLAS: ReadonlyMap<number, Plantilla> = new Map();
    const raza = (ajuste: number, dgs = 0, mas: object = {}): Raza =>
        ({ Ajuste_nivel: ajuste, Dgs_adicionales: { Cantidad: dgs }, Pasos_edad: [], Plantillas_por_subtipo: [], Cambios_mutacion: [], ...mas }) as unknown as Raza;

    it('manda el más bajo entre el NEP máximo y el 20 sin niveles épicos', () => {
        expect(nepMaximoDelTope(null)).toBeNull();
        expect(nepMaximoDelTope({ maximo: null, sinEpicos: false, saltable: false })).toBeNull();
        expect(nepMaximoDelTope({ maximo: 3, sinEpicos: true, saltable: false })).toBe(3);
        expect(nepMaximoDelTope({ maximo: null, sinEpicos: true, saltable: false })).toBe(20);
    });

    it('marca solo lo que pasa del tope', () => {
        const tope = { maximo: 3, sinEpicos: false, saltable: true };
        expect(marcaFueraDelTope(tope, 3)).toBe('');
        expect(marcaFueraDelTope(tope, 8)).toBe('NEP 8 (máximo 3)');
        expect(marcaFueraDelTope(tope, null)).toBe('');
        expect(marcaFueraDelTope(null, 8)).toBe('');
        expect(marcaFueraDelTope({ ...tope, inicial: true }, 8)).toBe('NEP 8 (se empieza con 3)');
    });

    it('sin niveles épicos, dice que no los permite antes que su límite', () => {
        expect(motivoNepDeLaCampana(true, null, 21)).toContain('no permite los niveles épicos');
        expect(motivoNepDeLaCampana(true, null, 20)).toBeNull();
    });

    it('una raza cuenta su ajuste y su primer nivel de clase: +2 cabe en NEP 3 y +3 no', () => {
        expect(nepMinimoDeRaza(raza(0), SIN_PLANTILLAS)).toBe(1);
        expect(nepMinimoDeRaza(raza(2), SIN_PLANTILLAS)).toBe(3);
        expect(nepMinimoDeRaza(raza(3), SIN_PLANTILLAS)).toBe(4);
    });

    it('los DG raciales: uno solo lo sustituye la clase; con 2, la clase se suma; con 4 puede no tener ninguna', () => {
        expect(nepMinimoDeRaza(raza(1, 1), SIN_PLANTILLAS)).toBe(2);
        expect(nepMinimoDeRaza(raza(1, 2), SIN_PLANTILLAS)).toBe(4);
        expect(nepMinimoDeRaza(raza(2, 4), SIN_PLANTILLAS)).toBe(6);
    });

    it('cuenta las plantillas que da la raza', () => {
        const plantillas = new Map([[7, { Id: 7, Ajuste_nivel: 2, Actualiza_dg: false, Licantronia_dg: { Multiplicador: 0 } } as unknown as Plantilla]]);
        const conPlantilla = raza(1, 0, { Plantillas_por_subtipo: [{ Plantillas: [{ Id: 7 }] }] });
        expect(nepMinimoDeRaza(conPlantilla, plantillas)).toBe(4);
    });

    it('en una raza por edades vale la edad jugable de menos NEP', () => {
        const paso = (Dgs: number, Ajuste_nivel: number | null, Jugable: boolean) => ({ Dgs, Ajuste_nivel, Jugable });
        const dragon = raza(0, 0, { Pasos_edad: [paso(1, null, false), paso(3, 2, true), paso(6, 3, true)] });
        expect(nepMinimoDeRaza(dragon, SIN_PLANTILLAS)).toBe(5);
        expect(nepMinimoDeRaza(raza(0, 0, { Pasos_edad: [paso(1, null, false)] }), SIN_PLANTILLAS)).toBeNull();
    });

    it('una mutada suma los DG de su base y toma su ajuste o, sin él, el de la base, salvo que diga otra cosa', () => {
        const base = raza(3, 2);
        expect(nepMinimoSobreBase(raza(0), base, SIN_PLANTILLAS)).toBe(6);
        expect(nepMinimoSobreBase(raza(1), base, SIN_PLANTILLAS)).toBe(4);
        expect(nepMinimoSobreBase(raza(1, 0, { Cambios_mutacion: [{ Campo: 'Ajuste_nivel', Operacion: 'heredar' }] }), base, SIN_PLANTILLAS)).toBe(6);
        expect(nepMinimoSobreBase(raza(0, 0, { Cambios_mutacion: [{ Campo: 'Dgs_adicionales', Operacion: 'sustituir' }] }), base, SIN_PLANTILLAS)).toBe(4);
        expect(nepMinimoSobreBase(raza(0, 0, { Cambios_mutacion: [{ Campo: 'Dgs_adicionales', Operacion: 'otra' }] }), base, SIN_PLANTILLAS)).toBeNull();
    });
});
