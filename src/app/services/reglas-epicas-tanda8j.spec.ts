import { NuevoPersonajeService } from './nuevo-personaje.service';

// Tanda 8j de las reglas épicas: «lo que puede lanzar» se calcula una sola vez en el motor (el conjuro elegible de una
// dote es lo mismo que «poder lanzar» de los prerrequisitos, con sus filtros y la clase del lanzamiento racial).

describe('Reglas épicas, tanda 8j', () => {
    describe('lo que puede lanzar, una sola vez', () => {
        it('los conjuros lanzables son los del catálogo que da «poder lanzar», de las clases que preparan de toda su lista', () => {
            const svc = new NuevoPersonajeService() as any;
            svc.catalogoConjuros = [
                { Id: 1, Nombre: 'Curar heridas leves' },
                { Id: 2, Nombre: 'Infligir heridas leves' },
                { Id: 3, Nombre: 'Bola de fuego' },
            ];
            const resolver = spyOn(svc, 'resolverConjurosAccesiblesParaPrerrequisitosDote').and.returnValue([
                { id: 1, nombre: 'Curar heridas leves', idEscuela: 1, escuela: 'Conjuración', tipos: ['divino'] },
                { id: 3, nombre: 'Bola de fuego', idEscuela: 2, escuela: 'Evocación', tipos: ['arcano'] },
            ]);

            const lanzables = svc.conjurosQuePuedeLanzar();

            expect(lanzables.map((conjuro: any) => conjuro.Id)).toEqual([1, 3]);
            expect(resolver).toHaveBeenCalledTimes(1);
            const deLaClase = resolver.calls.mostRecent().args[0] as (clase: any) => boolean;
            expect(typeof deLaClase).toBe('function');
        });

        it('sin clases lanzadoras no hay nada que lanzar', () => {
            const svc = new NuevoPersonajeService() as any;
            svc.catalogoConjuros = [{ Id: 1, Nombre: 'Curar heridas leves' }];
            spyOn(svc, 'resolverConjurosAccesiblesParaPrerrequisitosDote').and.returnValue([]);

            expect(svc.conjurosQuePuedeLanzar()).toEqual([]);
        });
    });
});
