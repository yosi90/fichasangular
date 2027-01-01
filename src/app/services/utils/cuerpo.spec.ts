import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { PersonajeService } from '../personaje.service';
import { leerCuerpoDeListado, modificadoresRaciales, razaBaseDelCuerpo, razaConCuerpo, razaDelCuerpo } from './cuerpo';
import { tamanoQueCuenta } from './tamano-efectivo';

const ORCO = {
    Id: 77, Nombre: 'Orco', Ajuste_nivel: 1, Ajuste_de: 'cuerpo', Via: { Clave: 'reencarnar', Nombre: 'Reencarnar' },
    Tamano: { Id: 4, Nombre: 'Mediano', Modificador: 0 }, Dgs_adicionales: { Cantidad: 1 },
};
const ficha = (cambios: Record<string, any> = {}) =>
    new PersonajeService({ currentUser: null } as any, {} as any).fichaDeApi(crearDetalleApi(cambios));

describe('El cuerpo de un personaje (`utils/cuerpo.ts`)', () => {
    it('sin `cuerpo`, la ficha no lleva ninguno y su cuerpo es el de su raza', () => {
        const pj = ficha();
        expect('Cuerpo' in pj).toBeFalse();
        expect(razaDelCuerpo(pj)).toBe(pj.Raza);
        expect(razaBaseDelCuerpo({ RazaBase: { Id: 3, Nombre: 'Elfo' } })).toEqual({ Id: 3, Nombre: 'Elfo' });
        expect(razaConCuerpo('Elfo', null)).toBe('Elfo');
    });

    it('con `cuerpo`, su raza sigue siendo la de origen y lo físico es del cuerpo', () => {
        const pj = ficha({ cuerpo: ORCO, tamano: null });
        expect(pj.Raza.Nombre).toBe('Centauro');
        expect(razaDelCuerpo(pj)?.Nombre).toBe('Orco');
        expect(pj.Cuerpo?.Via?.Nombre).toBe('Reencarnar');
        expect((pj as any).Tamano).toBe('Mediano');
        expect(tamanoQueCuenta(pj)?.modificador).toBe(0);
        expect(razaBaseDelCuerpo({ RazaBase: { Id: 3, Nombre: 'Elfo' }, Cuerpo: ORCO as any })).toBeNull();
        expect(razaConCuerpo('Elfo', pj.Cuerpo)).toBe('Elfo (cuerpo de orco)');
    });

    it('los modificadores físicos son del cuerpo y los mentales, de su raza', () => {
        const mods = (Fuerza: number, Destreza: number, Constitucion: number, Inteligencia: number, Sabiduria: number, Carisma: number) =>
            ({ Modificadores: { Fuerza, Destreza, Constitucion, Inteligencia, Sabiduria, Carisma } });
        const elfo = mods(0, 2, -2, 0, 0, 1);
        expect(modificadoresRaciales(elfo, mods(4, 0, 0, -2, -2, -2))).toEqual(mods(4, 0, 0, 0, 0, 1).Modificadores);
        expect(modificadoresRaciales(elfo, null)).toBe(elfo.Modificadores);
    });

    it('en los listados, solo cuál es', () => {
        expect(leerCuerpoDeListado({ Id: 77, Nombre: 'Orco' })).toEqual({ Id: 77, Nombre: 'Orco' });
        expect(leerCuerpoDeListado(undefined)).toBeNull();
    });
});
