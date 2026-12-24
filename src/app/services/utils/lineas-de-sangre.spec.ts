import { claseDeLineaApi, lineaDeSangreApi } from 'src/testing/linea-de-sangre-api';
import { normalizeClase } from '../clase.service';
import { normalizarCatalogoDeLineas } from './linea-de-sangre-mapper';
import {
    alcanceDeLaLinea, estadoDeLaLinea, filasDeRasgosDeLinea, fueraDePlazo, motivoClaseDeLinea, nombreEnSuLinea, permiteLineasDeSangre, rasgosPorNivelDeLinea,
    textoPlazos, textoProximoPlazo,
} from './lineas-de-sangre';
import { normalizeRacial } from './racial-mapper';

// Los mismos casos que `tests/test_lineas_de_sangre.py` de la API.

describe('Las líneas de sangre', () => {
    const MAYOR = [3, 6, 12];
    const linea = normalizeRacial(lineaDeSangreApi());

    it('la mayor: hasta qué nivel tiene los rasgos y si va fuera de plazo, por su NEP y sus niveles de línea', () => {
        const casos: [number, number, number, boolean][] = [
            [1, 0, 1, false], [2, 0, 2, false], [3, 0, 2, true], [3, 1, 2, false], [4, 1, 3, false], [7, 1, 5, true],
            [7, 2, 5, false], [8, 2, 6, false], [23, 3, 20, false], [20, 0, 2, true],
        ];
        casos.forEach(([nep, niveles, alcance, fuera]) => {
            expect(alcanceDeLaLinea(MAYOR, nep, niveles)).withContext(`NEP ${nep}, ${niveles} de línea`).toBe(alcance);
            expect(fueraDePlazo(MAYOR, nep, niveles)).withContext(`NEP ${nep}, ${niveles} de línea`).toBe(fuera);
        });
    });

    it('la menor y la intermedia, con sus plazos', () => {
        expect([alcanceDeLaLinea([12], 11, 0), fueraDePlazo([12], 11, 0)]).toEqual([11, false]);
        expect([alcanceDeLaLinea([12], 12, 0), fueraDePlazo([12], 12, 0)]).toEqual([11, true]);
        expect([alcanceDeLaLinea([6, 12], 7, 1), fueraDePlazo([6, 12], 7, 1)]).toEqual([6, false]);
        expect(alcanceDeLaLinea([12], 21, 1)).toBe(20);
    });

    it('ponerse al día: al tomar el nivel que faltaba recupera los rasgos y deja de perder PX', () => {
        const tarde = estadoDeLaLinea([linea], 5, {})!;
        expect([tarde.nivel, tarde.alcance, tarde.proximoPlazo, tarde.fueraDePlazo, tarde.penalizacionPx]).toEqual([5, 2, 3, true, 20]);
        const alDia = estadoDeLaLinea([linea], 6, { 956: 1 })!;
        expect([alDia.nivel, alDia.alcance, alDia.proximoPlazo, alDia.fueraDePlazo, alDia.penalizacionPx]).toEqual([5, 5, 6, false, 0]);
        expect(estadoDeLaLinea([], 5, {})).toBeNull();
    });

    it('la clase: solo con su línea, la de su fuerza y nunca el primer nivel', () => {
        const suya = normalizeClase(claseDeLineaApi());
        const otra = normalizeClase(claseDeLineaApi(954, [12]));
        expect(motivoClaseDeLinea(suya, null, 3)).not.toBeNull();
        expect(motivoClaseDeLinea(otra, linea, 3)).not.toBeNull();
        expect(motivoClaseDeLinea(suya, linea, 0)).not.toBeNull();
        expect(motivoClaseDeLinea(suya, linea, 1)).toBeNull();
    });

    it('los textos de sus plazos', () => {
        expect(textoPlazos([12])).toBe('1 nivel de su clase, antes del nivel 12');
        expect(textoPlazos(MAYOR)).toBe('3 niveles de su clase, antes de los niveles 3, 6 y 12');
        expect(textoProximoPlazo(estadoDeLaLinea([linea], 2, {}))).toContain('antes del nivel 3');
        expect(textoProximoPlazo(estadoDeLaLinea([linea], 3, {}))).toContain('20 %');
        expect(textoProximoPlazo(estadoDeLaLinea([linea], 20, { 956: 3 }))).toBe('');
    });

    it('lo que da en cada nivel, con la elección junta y su condición', () => {
        const filas = filasDeRasgosDeLinea(rasgosPorNivelDeLinea(linea));
        expect(filas.map((f) => f.nivel)).toEqual([1, 2, 3, 4, 5]);
        expect(filas[3].grupos[0].rasgos[0].Sustituye?.Id).toBe(901);
        expect(filas[4].grupos.length).toBe(1);
        expect(filas[4].grupos[0].eleccion).toBeTrue();
        expect(filas[4].grupos[0].rasgos.map((r) => [r.Id, r.Condicion])).toEqual([[905, 'Si es un dragón'], [906, null]]);
    });

    it('la campaña las admite salvo que diga que no', () => {
        expect(permiteLineasDeSangre(null)).toBeTrue();
        expect(permiteLineasDeSangre({})).toBeTrue();
        expect(permiteLineasDeSangre({ permitirLineasDeSangre: false })).toBeFalse();
    });

    it('el catálogo: se descarta lo que no es una línea', () => {
        const { Linea_de_sangre: datos, Id, Nombre } = lineaDeSangreApi();
        const [una, ...mas] = normalizarCatalogoDeLineas([{ ...datos, Id, Nombre, Oficial: true, Rasgos: [] }, { Id: 1, Nombre: 'Otra cosa' }]);
        expect(mas).toEqual([]);
        expect([una.Id, una.Fuerza, una.Plazos]).toEqual([49563, 'mayor', MAYOR]);
    });

    it('dentro de su línea, un rasgo no repite que es de ella', () => {
        expect(nombreEnSuLinea('Sabiduría +1 (línea de sangre)')).toBe('Sabiduría +1');
        expect(nombreEnSuLinea('Castigar el mal (1/día)')).toBe('Castigar el mal (1/día)');
    });
});
