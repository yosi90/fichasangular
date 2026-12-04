import { NivelDeDragonPersonaje, Personaje } from 'src/app/interfaces/personaje';
import { cambiosDelNivelDeDragon, nepTrasElNivelDeDragon } from './nivel-de-dragon';

describe('nivel-de-dragon (dragones, tanda 6; Draconomicón, págs. 142-144)', () => {
    // El dragón de oro de la tabla 3-21: a los 5 años, la fila del asterisco (sin DG, ajuste +5); a los 6, muy joven (11 DG).
    const siguiente = (cambios: Partial<NivelDeDragonPersonaje> = {}): NivelDeDragonPersonaje => ({
        pendiente: true, idPasoEdad: 3241, edad: 6, categoria: { Id: 2, Nombre: 'Muy joven' }, orden: 2, dgs: 11, dgsNuevos: 1, dado: 12,
        ajusteNivel: 5, jugable: true, vd: 5, cambiaDeCategoria: true, ...cambios,
    });

    it('el NEP de después: sus DG nuevos y lo que sube su ajuste', () => {
        expect(nepTrasElNivelDeDragon(15, { ajusteNivel: 5 }, siguiente())).toBe(16);
        expect(nepTrasElNivelDeDragon(14, { ajusteNivel: 4 }, siguiente({ dgsNuevos: 0, dgs: 10 }))).toBe(15);
        // Un PNJ que pasa a una edad sin ajuste: solo sus DG.
        expect(nepTrasElNivelDeDragon(16, { ajusteNivel: 5 }, siguiente({ ajusteNivel: null, dgsNuevos: 3 }))).toBe(19);
    });

    it('lo que cambia: el NEP, la edad, el tamaño, las características, los PG y la armadura natural, con su porqué', () => {
        const antes = {
            Fuerza: 17, Inteligencia: 14, Vida: 90, Ataque_base: '+10', Armadura_natural: 6, Correr: 60, Volar: 150, Raciales: [],
            DotesContextuales: [], Raza: { Tamano: { Nombre: 'Mediano' } },
            CategoriaEdad: { categoria: { Id: 1, Nombre: 'Cría' }, dgs: 10, ajusteNivel: 5 },
        } as unknown as Personaje;
        const despues = {
            ...antes, Fuerza: 19, Inteligencia: 16, Ataque_base: '+11', Armadura_natural: 7, Raza: { Tamano: { Nombre: 'Grande' } },
            CategoriaEdad: { categoria: { Id: 2, Nombre: 'Muy joven' }, dgs: 11, ajusteNivel: 5 },
        } as unknown as Personaje;
        const filas = cambiosDelNivelDeDragon({
            antes, despues, nivel: siguiente(), pg: { total: 101, nuevos: 11, cambio: 0, exacto: true }, tiradas: [9],
            experiencia: { nivel: 15 } as any, nepDespues: 16,
        });
        const fila = (que: string) => filas.find((f) => f.que === que);
        expect(fila('NEP')).toEqual({ que: 'NEP', antes: '15', ahora: '16', porque: '1 DG nuevo' });
        expect([fila('Edad')?.antes, fila('Edad')?.ahora]).toEqual(['Cría (10 DG)', 'Muy joven (11 DG)']);
        expect([fila('Tamaño')?.antes, fila('Tamaño')?.ahora]).toEqual(['Mediano', 'Grande']);
        expect(fila('Fuerza')?.porque).toBe('Nivel de dragón: muy joven, 11 DG, ajuste +5');
        expect(fila('Puntos de golpe')).toEqual(jasmine.objectContaining({ antes: '90', ahora: '101', porque: 'DG nuevo (tirada 9): +11' }));
        expect([fila('Armadura natural')?.antes, fila('Armadura natural')?.ahora]).toEqual(['6', '7']);
        expect(fila('Velocidades')).toBeUndefined();
    });

    it('la fila del asterisco: sin DG, su ajuste', () => {
        const pj = { CategoriaEdad: { categoria: { Id: 1, Nombre: 'Cría' }, dgs: 10, ajusteNivel: 4 }, Raciales: [], DotesContextuales: [] } as unknown as Personaje;
        const filas = cambiosDelNivelDeDragon({
            antes: pj, despues: pj, nivel: siguiente({ dgsNuevos: 0, dgs: 10, categoria: { Id: 1, Nombre: 'Cría' }, ajusteNivel: 5, cambiaDeCategoria: false }),
            pg: null, tiradas: [], experiencia: { nivel: 14 } as any, nepDespues: 15,
        });
        expect(filas[0]).toEqual({ que: 'NEP', antes: '14', ahora: '15', porque: 'ajuste +5' });
    });
});
