import { normalizeMaterial, normalizeObjeto, normalizeTextoEquipo } from './equipo-mapper';
import { idNombre } from './normalizacion';
import { crearArmaEspecificaApi, crearBarajaApi, crearMaterialApi, crearObjetoApi, crearObjetoGenericoApi } from 'src/testing/equipo-api';

describe('equipo-mapper', () => {
    it('lee las tablas de tirada de un objeto, con lo que hace cada resultado al salir y sus equivalencias', () => {
        const [tabla] = normalizeObjeto(crearBarajaApi()).Tablas_tirada;
        expect([tabla.Tipo, tabla.Dados, tabla.Caras, tabla.Pagina, tabla.Resultados.length]).toEqual(['mazo', null, null, 278, 4]);
        const bufon = tabla.Resultados[1];
        expect([bufon.Valoracion, bufon.Se_retira, bufon.Tiradas_extra, bufon.Tiradas_extra_obligatorias, bufon.Termina])
            .toEqual(['buena', true, 2, false, false]);
        expect(bufon.Equivalencias[0]).toEqual({ Sistema: 'Carta de juego', Valor: 'Comodín (sin extra)', Abreviatura: null, Grupo: 'Comodines', Simbolo: '🃏' });
        // Una valoración que no se conoce es null; sin tablas, la lista vacía.
        const rara = normalizeObjeto(crearObjetoApi({ Tablas_tirada: [{ Tipo: 'dado', Dados: 2, Caras: 6, Resultados: [{ Valoracion: 'regular' }] }] }));
        expect([rara.Tablas_tirada[0].Tipo, rara.Tablas_tirada[0].Dados, rara.Tablas_tirada[0].Resultados[0].Valoracion]).toEqual(['dado', 2, null]);
        expect(normalizeObjeto(crearObjetoApi({ Tablas_tirada: undefined })).Tablas_tirada).toEqual([]);
    });

    it('lee la descripción con su origen; lo que no es «srd» cuenta como propia', () => {
        expect(normalizeTextoEquipo({ Descripcion: 'x', Origen_descripcion: 'SRD' }).Origen_descripcion).toBe('srd');
        expect(normalizeTextoEquipo({ Descripcion: 'x' }).Origen_descripcion).toBe('propia');
        expect(normalizeTextoEquipo({ Manual: null }).Manual).toBeNull();
        expect(normalizeTextoEquipo({ Nombre_original: '  ' }).Nombre_original).toBeNull();
    });

    it('una referencia que no viene es null', () => {
        expect(idNombre(null, { filtro: 'conIdONombre' })).toBeNull();
        expect(idNombre({ Id: '3', Nombre: 'Hombros' }, { filtro: 'conIdONombre' })).toEqual({ Id: 3, Nombre: 'Hombros' });
    });

    it('lee los efectos y costes de un material', () => {
        const mithril = normalizeMaterial(crearMaterialApi());
        expect(mithril.Efectos.Peso_multiplicador).toBe(0.5);
        expect(mithril.Efectos.Categoria_mas_ligera).toBeTrue();
        expect(mithril.Efectos.Dano_mod).toBeNull();
        expect(mithril.Costes[0]).toEqual({ Aplicacion: { Id: 6, Nombre: 'Armadura ligera' }, Coste: 1000, Coste_por_libra: null, Multiplicador_precio: null, Coste_encantar: null });
    });

    it('lee un objeto con sus modificadores y un genérico con su fórmula', () => {
        const capa = normalizeObjeto(crearObjetoApi());
        expect(capa.Ranura?.Nombre).toBe('Hombros');
        expect(capa.Modificadores[0]).toEqual({
            Objetivo: { Id: 3, Nombre: 'Salvaciones' },
            // El tipo, en la forma de todos (sin las marcas en la respuesta, cuenta de toque y desprevenido).
            Tipo_bonificador: { Id: 15, Nombre: 'Resistencia', Apila: false, Cuenta_toque: true, Cuenta_desprevenido: true, Campo_ficha: null },
            Valor: 1,
            Caracteristica: null,
            Habilidad: null,
            Extra: null,
            Habilidad_custom: null,
            Tipo_dano: null,
            Supera: null,
            Condicion: null,
        });
        expect(capa.Generico_conjuro).toBeNull();
        const pocion = normalizeObjeto(crearObjetoGenericoApi());
        expect(pocion.Precio).toBeNull();
        expect(pocion.Generico_conjuro).toEqual({ Precio_por_nivel: 50, Nivel_maximo: 3, Usos_componente_caro: 1, Exige: null });
        expect(pocion.Tipo?.Categoria).toBe('magico');
    });

    it('un arma mágica específica trae su arma base, su mejora y sus aptitudes con la cabeza', () => {
        const espada = normalizeObjeto(crearArmaEspecificaApi({ Bonificador_mejora_2: null }));
        expect(espada.Arma_base).toEqual({ Id: 33, Nombre: 'Espada bastarda' });
        expect(espada.Armadura_base).toBeNull();
        expect(espada.Bonificador_mejora).toBe(2);
        expect(espada.Bonificador_mejora_2).toBeNull();
        expect(espada.Encantamientos).toEqual([{ Id: 1, Nombre: 'Afilada', Descripcion: 'Dobla el rango de amenaza.', Modificador: 1, Coste: 0, Cabeza: 1, Oficial: true }]);
        const capa = normalizeObjeto(crearObjetoApi());
        expect(capa.Arma_base).toBeNull();
        expect(capa.Encantamientos).toEqual([]);
    });
});
