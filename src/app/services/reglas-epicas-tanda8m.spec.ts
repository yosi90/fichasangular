import { Personaje } from 'src/app/interfaces/personaje';
import { lanzamientoRacialPersonaje, textoListasRaciales } from '../components/detalles/ficha/personaje-edad';
import { normalizarCamposEdadRaza } from './utils/raza-mapper';
import { leerCostesDeLasMascotas } from './sesiones.service';

// Tanda 8m de las reglas épicas: la frase de las listas del lanzamiento racial cuando la clase tiene dominios (E4 de la
// revisión del máster de la 8l: los de la androesfinge son sus conjuros de dominio; MM, pág. 113).

const DOMINIOS = ['Bien', 'Curación', 'Protección'].map((Nombre, i) => ({ Tipo: 'dominio' as const, Nombre, Id: i + 1 }));

describe('Reglas épicas, tanda 8m', () => {
    it('con una clase con dominios, sus listas de dominio son sus conjuros de dominio', () => {
        expect(textoListasRaciales(DOMINIOS, 'clérigo', true))
            .toBe('Sus conjuros de dominio salen de los dominios de Bien, Curación y Protección.');
        expect(textoListasRaciales([DOMINIOS[0]], 'clérigo', true)).toBe('Sus conjuros de dominio salen del dominio de Bien.');
        // Una lista de clase va aparte, con la frase de siempre.
        expect(textoListasRaciales([{ Tipo: 'clase' as const, Nombre: 'Druida' }, DOMINIOS[0]], 'clérigo', true))
            .toBe('También lanza como clérigo los conjuros de druida. Sus conjuros de dominio salen del dominio de Bien.');
    });

    it('sin dominios en la clase (el couatl y la naga, hechiceros), la frase de siempre', () => {
        const listas = [{ Tipo: 'clase' as const, Nombre: 'Clérigo', Id: 3 }, ...DOMINIOS.slice(0, 2)];
        const esperado = 'También lanza como hechicero los conjuros de clérigo y de los dominios de Bien y Curación.';
        expect(textoListasRaciales(listas, 'hechicero')).toBe(esperado);
        expect(textoListasRaciales(listas, 'hechicero', false)).toBe(esperado);
        expect(textoListasRaciales([], 'clérigo', true)).toBeNull();
    });

    it('la raza (`Lanzamiento.Clase.Con_dominios`) y la ficha (`lanzamientoRacial.clase.conDominios`) lo traen de la API', () => {
        const raza = normalizarCamposEdadRaza({ Lanzamiento: { Clase: { Id: 3, Nombre: 'Clérigo', Con_dominios: true }, Nivel: 6, Listas: DOMINIOS } });
        expect(raza.Lanzamiento?.Clase).toEqual({ Id: 3, Nombre: 'Clérigo', Con_dominios: true });
        const sinCampo = normalizarCamposEdadRaza({ Lanzamiento: { Clase: { Id: 9, Nombre: 'Hechicero' }, Nivel: 7, Listas: [] } });
        expect(sinCampo.Lanzamiento?.Clase.Con_dominios).toBeFalse();

        const pj = {
            CategoriaEdad: null,
            LanzamientoRacial: {
                clase: { id: 3, nombre: 'Clérigo', conDominios: true }, nivelRacial: 6, nivelesClase: 0, nivel: 6, nivelLanzador: 6,
                caracteristicaLanzamiento: 'Sabiduría', modificadorLanzamiento: 3, conjurosDiarios: [], listas: DOMINIOS,
            },
        } as unknown as Personaje;
        expect(lanzamientoRacialPersonaje(pj)?.listas).toBe('Sus conjuros de dominio salen de los dominios de Bien, Curación y Protección.');
    });

    it('lo que cuesta añadir la mascota al corregir la ficha (`poAlCorregir`, E4 de la revisión de la 8m); sin el campo, 0', () => {
        const [familiar, companero] = leerCostesDeLasMascotas([{ mascota: 'familiar', poObtener: 100, poAlCorregir: 100 }, { mascota: 'companero' }]);
        expect(familiar.poAlCorregir).toBe(100);
        expect(companero.poAlCorregir).toBe(0);
    });
});
