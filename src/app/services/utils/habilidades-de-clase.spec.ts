import { clavesDeClase, esDeLaLista, laNombraLaClase, sinLaHabilidad } from './habilidades-de-clase';

describe('habilidades de clase con especialidad', () => {
    const SABER = [51, 54, 59];
    const EXTRAS = [{ Id_extra: 51, Extra: 'Arcano' }, { Id_extra: 54, Extra: 'Naturaleza' }, { Id_extra: 59, Extra: 'Religión' }];
    const saber = (id: number, extra = '') => ({ Id: id, Nombre: `Saber ${id}`, Extra: extra, Soporta_extra: true, Extras: EXTRAS });

    it('sin especialidad fija, cualquiera de su familia; sin familia, solo ella', () => {
        const claves = clavesDeClase(saber(32), SABER, 0);
        expect(esDeLaLista(claves, saber(32), SABER)).toBeTrue();
        expect(esDeLaLista(claves, saber(33, 'Religión'), SABER)).toBeTrue();
        expect(esDeLaLista(claves, { Id: 2, Extra: '' }, [1, 2])).toBeFalse();
        expect(esDeLaLista(clavesDeClase({ Id: 7 }, [], -1), { Id: 7 }, [])).toBeTrue();
    });

    it('con ella, solo esa, en cualquier hueco y aunque no quedara ninguno libre', () => {
        const claves = clavesDeClase(null, SABER, 59);
        expect(esDeLaLista(claves, saber(34, 'Religión'), SABER)).toBeTrue();
        expect(esDeLaLista(claves, saber(34, 'Arcano'), SABER)).toBeFalse();
        expect(esDeLaLista(claves, saber(34), SABER)).toBeFalse();
    });

    it('lo que quita un juego de sustitución: la familia entera o una sola', () => {
        const claves = clavesDeClase(saber(32), SABER, 0);
        expect(esDeLaLista(sinLaHabilidad(claves, 'habilidad:32', SABER, -1), saber(32, 'Arcano'), SABER)).toBeFalse();
        const sinArcano = sinLaHabilidad(claves, 'habilidad:32', SABER, 51);
        expect(esDeLaLista(sinArcano, saber(32, 'Arcano'), SABER)).toBeFalse();
        expect(esDeLaLista(sinArcano, saber(32, 'Religión'), SABER)).toBeTrue();
    });

    it('laNombraLaClase, con las referencias del catálogo', () => {
        const familia = (id: number) => id >= 32 && id <= 36 ? SABER : [];
        expect(laNombraLaClase({ idHabilidad: 32, idExtra: 0 }, 35, 54, familia)).toBeTrue();
        expect(laNombraLaClase({ idHabilidad: 32, idExtra: 59 }, 35, 59, familia)).toBeTrue();
        expect(laNombraLaClase({ idHabilidad: 32, idExtra: 59 }, 32, 54, familia)).toBeFalse();
        expect(laNombraLaClase({ idHabilidad: 7, idExtra: -1 }, 7, 0, familia)).toBeTrue();
    });
});
