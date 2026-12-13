import {
    criaturaDeLaMontura, leerMonturaDeLaFicha, leerPenalizacionesPorMascota, mientrasDureLaEspera, nombreConLaCriaturaDeLaMontura,
    notaDeLaMonturaDeLaFicha, textoDeLasAptitudesDeLaMontura, textoDeLosValoresDeLaMontura, textoDePenalizacion,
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
            { mascota: 'montura', nombre: 'Trueno', valor: -1, espera: '30 días' }, { mascota: 'otra', nombre: 'X', valor: -1 },
            { mascota: 'familiar', valor: 0 }, { mascota: 'montura', valor: -1 },
        ]);
        expect(ps.length).toBe(2);
        // MJ, pág. 55: el −1 dura el plazo; la frase del plazo sale de `espera`, no fija.
        expect(textoDePenalizacion(ps[0])).toBe('−1 a las tiradas de ataque y de daño con armas mientras dure la espera por la muerte de su montura Trueno (30 días)');
        expect(mientrasDureLaEspera(ps[0])).toBe('mientras dure la espera por la muerte de Trueno (30 días)');
        expect(ps[1].espera).toBeNull();
        expect(textoDePenalizacion(ps[1])).toBe('−1 a las tiradas de ataque y de daño con armas mientras dure la espera por la muerte de su montura');
    });

    it('resume sus valores, con la RC solo si la tiene', () => {
        const base = {
            nombre: 'Trueno', idMonstruo: 40, idPlantilla: 0, vida: 30, dgAdi: 4, armaduraNatural: 9, fuerza: 22, destreza: 13, inteligencia: 7,
            habilidades: [], especiales: [], dotes: [], mejoras: [],
        };
        expect(textoDeLosValoresDeLaMontura({ ...base, rc: 15 })).toBe('PG 30 · DG adicionales +4 · Armadura natural 9 · Fue 22 · Des 13 · Int 7 · RC 15');
        expect(textoDeLosValoresDeLaMontura({ ...base, rc: 'No' })).not.toContain('RC');
        // Inactiva, con su nota (la ficha y el PDF la dicen igual).
        expect(textoDeLosValoresDeLaMontura({ ...base, rc: 15, inactiva: true }))
            .toBe('PG 30 · DG adicionales +4 · Armadura natural 9 · Fue 22 · Des 13 · Int 7 · RC 15; inactivo hasta que vuelva a cumplir lo que pide su fila');
    });

    it('lee su criatura, su plantilla y sus aptitudes (API 1.57.0), y sin ellas como antes', () => {
        const m = leerMonturaDeLaFicha({
            nombre: 'Trueno', idMonstruo: 40, criatura: 'Caballo de guerra pesado', plantilla: 'Celestial',
            aptitudes: [{ tipo: 'especial', id: 7, nombre: 'Evasión mejorada' }, { tipo: 'dote', id: 9, nombre: 'Esquiva' }, { tipo: 'especial', id: 3, nombre: '' }],
        })!;
        expect(m.criatura).toBe('Caballo de guerra pesado');
        expect(m.plantilla).toBe('Celestial');
        expect(m.aptitudes).toEqual([{ tipo: 'especial', id: 7, nombre: 'Evasión mejorada' }, { tipo: 'dote', id: 9, nombre: 'Esquiva' }]);
        const antes = leerMonturaDeLaFicha({ nombre: 'Trueno', idMonstruo: 40 })!;
        expect(antes.criatura).toBeNull();
        expect(antes.plantilla).toBeNull();
        expect(antes.aptitudes).toEqual([]);
    });

    it('dice la criatura con su plantilla en minúscula detrás, y el nombre delante', () => {
        expect(criaturaDeLaMontura({ criatura: 'Caballo de guerra pesado', plantilla: 'Celestial' })).toBe('Caballo de guerra pesado celestial');
        expect(criaturaDeLaMontura({ criatura: 'Poni de guerra', plantilla: null })).toBe('Poni de guerra');
        expect(criaturaDeLaMontura({ criatura: null, plantilla: null })).toBe('');
        expect(nombreConLaCriaturaDeLaMontura({ nombre: 'Trueno', criatura: 'Caballo de guerra pesado', plantilla: 'Celestial' }))
            .toBe('Trueno, caballo de guerra pesado celestial');
        // Con el nombre de su criatura, no se repite; sin criatura (fichas de antes), su nombre.
        expect(nombreConLaCriaturaDeLaMontura({ nombre: 'Caballo de guerra pesado', criatura: 'Caballo de guerra pesado', plantilla: null }))
            .toBe('Caballo de guerra pesado');
        expect(nombreConLaCriaturaDeLaMontura({ nombre: 'Trueno', criatura: null, plantilla: null })).toBe('Trueno');
    });

    it('enseña las aptitudes de su tabla detrás de sus valores, y nada sin ellas', () => {
        const base = {
            nombre: 'Trueno', idMonstruo: 40, idPlantilla: 0, vida: 30, dgAdi: 2, armaduraNatural: 8, fuerza: 19, destreza: 13, inteligencia: 6,
            rc: 'No', habilidades: [], especiales: [], dotes: [], mejoras: [], criatura: 'Caballo de guerra pesado', plantilla: null,
        };
        const aptitudes = [{ tipo: 'especial' as const, id: 1, nombre: 'Evasión mejorada' }, { tipo: 'especial' as const, id: 2, nombre: 'Vínculo de empatía' }];
        expect(textoDeLasAptitudesDeLaMontura({ aptitudes })).toBe('Aptitudes: Evasión mejorada, Vínculo de empatía');
        expect(textoDeLasAptitudesDeLaMontura({ aptitudes: [] })).toBe('');
        expect(notaDeLaMonturaDeLaFicha({ ...base, aptitudes }))
            .toBe('(PG 30 · DG adicionales +2 · Armadura natural 8 · Fue 19 · Des 13 · Int 6) · Aptitudes: Evasión mejorada, Vínculo de empatía');
        expect(notaDeLaMonturaDeLaFicha({ ...base, aptitudes: [] })).toBe('(PG 30 · DG adicionales +2 · Armadura natural 8 · Fue 19 · Des 13 · Int 6)');
    });
});
