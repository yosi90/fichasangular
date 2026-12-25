import { CACHE_CONTRACT_MANIFEST } from './cache-contract-manifest';

describe('CACHE_CONTRACT_MANIFEST', () => {
    it('incluye la entrada de extras para el admin cache sync', () => {
        const extraEntry = CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'extras');
        expect(extraEntry).toBeTruthy();
        expect(extraEntry?.label).toBe('Extras');
    });

    it('incluye la entrada de tamaños para el admin cache sync', () => {
        const tamanoEntry = CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'tamanos');
        expect(tamanoEntry).toBeTruthy();
        expect(tamanoEntry?.label).toBe('Tamaños');
    });

    it('incluye entradas de catalogos auxiliares cacheables', () => {
        expect(CACHE_CONTRACT_MANIFEST).toEqual(jasmine.arrayContaining([
            jasmine.objectContaining({ key: 'maniobrabilidades' }),
            jasmine.objectContaining({ key: 'tipos_dado' }),
            jasmine.objectContaining({ key: 'componentes_conjuros' }),
            jasmine.objectContaining({ key: 'tiempos_lanzamiento' }),
            jasmine.objectContaining({ key: 'alcances_conjuros' }),
            jasmine.objectContaining({ key: 'descriptores_conjuros' }),
        ]));
    });

    it('incluye el índice ligero de los monstruos y la versión de la caché de su detalle (la del backend)', () => {
        expect(CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'monstruos_indice')).toEqual({ key: 'monstruos_indice', label: 'Índice de los monstruos', schemaVersion: 2 });
        expect(CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'monstruos')?.schemaVersion).toBe(48);
    });

    it('lleva las versiones de las mascotas de los niveles de sustitución (las del backend, tanda 1b)', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('familiares'), version('companeros'), version('familiares_progresion')]).toEqual([40, 41, 4]);
    });

    it('lleva las versiones de clases y dotes (lo que devuelve de lo que perdió otra clase ex, tanda 8f, la alternativa de clase, tanda 8e, y el tipo de arma del extra, tanda 8s de las reglas épicas, y las elecciones de una fila «Elegir», tanda 8x), las del backend', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('clases'), version('dotes')]).toEqual([74, 48]);
    });

    it('lleva las versiones de especiales (el tipo, los niveles como de otra clase, la característica y sus competencias, tanda 8s) y enemigos predilectos, las del backend', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('especiales'), version('enemigos_predilectos')]).toEqual([28, 2]);
    });

    it('lleva la versión de plantillas (las de PNJ y de catálogo, y su VD), la del backend', () => {
        expect(CACHE_CONTRACT_MANIFEST.find((item) => item.key === 'plantillas')?.schemaVersion).toBe(43);
    });

    it('lleva las versiones de razas (el bonificador de la CD de sus raciales) y monstruos, subtipos y chakras, las del backend', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('razas'), version('monstruos'), version('subtipos'), version('chakras')]).toEqual([61, 48, 10, 3]);
    });

    it('lleva las versiones de conjuros (`Vale_para`) y encantamientos (`Mejora_de_objeto`), las del backend', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('conjuros'), version('encantamientos')]).toEqual([11, 6]);
    });

    it('lleva todas las cachés de la API, con sus versiones (CACHES de utils/catalog_cache/servicio.py, API 1.70.0)', () => {
        const version = (key: string) => CACHE_CONTRACT_MANIFEST.find((item) => item.key === key)?.schemaVersion;
        expect([version('armas'), version('raciales'), version('trucos'), version('companeros_progresion'), version('capacidades_carga')]).toEqual([10, 7, 1, 4, 1]);
        expect(version('tipos_criatura')).withContext('7 con los efectos de energía de sus rasgos (E8 de la revisión del máster de la 8z)').toBe(7);
    });
});
