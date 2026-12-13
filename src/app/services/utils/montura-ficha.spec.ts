import {
    leerMonturaDeLaFicha, leerPenalizacionesPorMascota, textoDeLosValoresDeLaMontura, textoDePenalizacion,
} from './montura-ficha';

describe('montura-ficha', () => {
    it('lee la montura de la ficha con la forma del alta, y nada sin ella', () => {
        expect(leerMonturaDeLaFicha(null)).toBeNull();
        expect(leerMonturaDeLaFicha({ idMonstruo: 0 })).toBeNull();
        const m = leerMonturaDeLaFicha({
            nombre: 'Trueno', idMonstruo: '40', idPlantilla: 0, vida: 30, dgAdi: 2, armaduraNatural: 8, fuerza: 19, destreza: 13,
            inteligencia: 6, rc: '15', dotes: [{ idDote: 5, idExtra: 0, dg: 4 }], inactiva: true,
        })!;
        expect(m.idMonstruo).toBe(40);
        expect(m.rc).toBe(15);
        expect(m.dotes).toEqual([{ idDote: 5, idExtra: 0, dg: 4 }]);
        expect(m.inactiva).toBeTrue();
        expect(leerMonturaDeLaFicha({ idMonstruo: 40, rc: 'No' })!.rc).toBe('No');
    });

    it('lee las penalizaciones por mascota y las dice con su mascota', () => {
        const ps = leerPenalizacionesPorMascota([
            { mascota: 'montura', nombre: 'Trueno', valor: -1 }, { mascota: 'otra', nombre: 'X', valor: -1 }, { mascota: 'familiar', valor: 0 },
        ]);
        expect(ps.length).toBe(1);
        expect(textoDePenalizacion(ps[0])).toBe('−1 a las tiradas de ataque y de daño con armas, hasta que reemplace a su montura Trueno');
    });

    it('resume sus valores, con la RC solo si la tiene', () => {
        const base = {
            nombre: 'Trueno', idMonstruo: 40, idPlantilla: 0, vida: 30, dgAdi: 4, armaduraNatural: 9, fuerza: 22, destreza: 13, inteligencia: 7,
            habilidades: [], especiales: [], dotes: [], mejoras: [],
        };
        expect(textoDeLosValoresDeLaMontura({ ...base, rc: 15 })).toBe('PG 30 · DG adicionales +4 · Armadura natural 9 · Fue 22 · Des 13 · Int 7 · RC 15');
        expect(textoDeLosValoresDeLaMontura({ ...base, rc: 'No' })).not.toContain('RC');
    });
});
