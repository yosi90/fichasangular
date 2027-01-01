import { plantillaApiDeEjemplo } from 'src/testing/plantilla-api';
import { getPrerequisiteDefinition } from 'src/app/components/shared/prerrequisito-editor/prerrequisito-editor.registry';
import { normalizePlantillaApi } from './plantilla-mapper';
import { campoDeErrorApi } from 'src/app/components/shared/insercion-marco/errores-de-formulario';
import {
    CAMPOS_PLANTILLA,
    CARACTERISTICAS_PLANTILLA,
    PASOS_PLANTILLA,
    TEXTO_SIN_CAMBIO,
    TIPOS_PRERREQUISITO_PLANTILLA,
    camposCambiados,
    construirPlantillaRequest,
    filasDesdePrerrequisitosPlantilla,
    firmaFilaPrerrequisito,
    listasDesdePlantilla,
    listasPlantillaVacias,
    prerrequisitosPlantillaDesdeFilas,
    valorDesdePlantilla,
    valorPlantillaNueva,
} from './plantilla-formulario';

describe('plantilla-formulario', () => {
    let contador = 0;
    const uid = () => `fila_${++contador}`;

    it('construye el cuerpo de POST /plantillas/add según el contrato', () => {
        const valor = {
            ...valorPlantillaNueva(),
            nombre: '  Criatura celestial ',
            descripcion: 'Texto propio.',
            id_manual: 4,
            pagina: 31,
            id_tamano: 0,
            fuerza: 2,
            ca: '',
            reduccion_dano: '5/mágico',
            entorno: '  ',
            vd: 'Igual que la criatura base +1',
            nombre_original: 'Celestial creature',
            traducido: true,
            oficial: true,
            mult_dg_lic: 4,
            iniciativa: null as unknown as number,
        };
        const listas = {
            ...listasPlantillaVacias(),
            raciales: [{ uid: 'a', id: 70, nombre: 'Olfato', dg: 0 }],
            dotes: [{ uid: 'b', id: 30, nombre: 'Soltura', dg: 3, id_extra: -1, solo_si_cumple: true, adicional: false },
                { uid: 'c', id: 31, nombre: 'Otra', dg: 1, id_extra: 5, solo_si_cumple: false, adicional: true }],
            habilidades: [{ uid: 'd', id: 12, nombre: 'Avistar', rangos: 4, id_extra: -1, varios: '' }],
            sortilegas: [{ uid: 'e', id: 40, nombre: 'Luz', dg: 1, nivel_lanzador: 5, usos_diarios: ' 3/día ' }],
            subtipos: [{ uid: 'f', id: 9, nombre: 'B' }, { uid: 'g', id: 3, nombre: 'A' }, { uid: 'h', id: 9, nombre: 'B' }],
        };

        const cuerpo = construirPlantillaRequest(valor, listas);

        expect(cuerpo.plantilla.nombre).toBe('Criatura celestial');
        expect(cuerpo.plantilla.id_tamano).toBe(0);
        expect(cuerpo.plantilla.iniciativa).toBe(0);
        expect(cuerpo.plantilla.fuerza).toBe(2);
        // Los textos que el alta exige van con el relleno de «no cambia»; los opcionales vacíos, a null.
        expect(cuerpo.plantilla.ca).toBe(TEXTO_SIN_CAMBIO);
        expect(cuerpo.plantilla.velocidades).toBe(TEXTO_SIN_CAMBIO);
        expect(cuerpo.plantilla.reduccion_dano).toBe('5/mágico');
        expect(cuerpo.plantilla.entorno).toBeNull();
        expect(cuerpo.plantilla.organizacion).toBeNull();
        expect(cuerpo.plantilla.vd).toBe('Igual que la criatura base +1');
        expect(cuerpo.plantilla.nombre_original).toBe('Celestial creature');
        expect(cuerpo.plantilla.traducido).toBeTrue();
        expect(cuerpo.plantilla.oficial).toBeTrue();
        expect(cuerpo.plantilla.nacimiento).toBeFalse();
        expect(cuerpo.plantilla.act_dg).toBeFalse();
        // Sin «Añade DG de otra criatura», los DG de licantropía van a 0 aunque el campo tenga algo.
        expect(cuerpo.plantilla.mult_dg_lic).toBe(0);
        expect(cuerpo.plantilla.id_tipo_criatura_dg_lic).toBe(0);
        expect('con_dg_lic' in cuerpo.plantilla).toBeFalse();

        expect(cuerpo.raciales).toEqual([{ id_racial: 70, dg: 1, opcional: 0 }]);
        expect(cuerpo.ataquesEspeciales).toEqual([]);
        // Con sus dos marcas: la condicional (MM1, pág. 258) y la adicional (MM1, pág. 178).
        expect(cuerpo.dotes).toEqual([{ id_dote: 30, dg: 3, solo_si_cumple: true, adicional: false },
            { id_dote: 31, id_extra: 5, dg: 1, solo_si_cumple: false, adicional: true }]);
        expect(cuerpo.habilidades).toEqual([{ id_habilidad: 12, rangos: 4 }]);
        expect(cuerpo.sortilegas).toEqual([{ id_conjuro: 40, nivel_lanzador: 5, usos_diarios: '3/día', dg: 1 }]);
        expect(cuerpo.subtipos).toEqual([3, 9]);
        expect(Object.keys(cuerpo.prerrequisitos).sort()).toEqual([...TIPOS_PRERREQUISITO_PLANTILLA].sort());
    });

    it('manda los DG de licantropía cuando está marcado «Añade DG de otra criatura»', () => {
        const cuerpo = construirPlantillaRequest(
            { ...valorPlantillaNueva(), con_dg_lic: true, id_tipo_dado_lic: 3, mult_dg_lic: 2, suma_dg_lic: 1, id_tipo_criatura_dg_lic: 2 },
            listasPlantillaVacias(),
        );
        expect(cuerpo.plantilla).toEqual(jasmine.objectContaining({ id_tipo_dado_lic: 3, mult_dg_lic: 2, suma_dg_lic: 1, id_tipo_criatura_dg_lic: 2 }));
    });

    it('manda la forma animal con los DG del animal, y a 0 sin ellos (el lobo: +2, +4, +4; MM 1, «Licántropo»)', () => {
        const forma = { fue_forma_animal: 2, des_forma_animal: 4, con_forma_animal: 4 };
        const con = construirPlantillaRequest({ ...valorPlantillaNueva(), con_dg_lic: true, mult_dg_lic: 2, ...forma }, listasPlantillaVacias());
        const sin = construirPlantillaRequest({ ...valorPlantillaNueva(), con_dg_lic: false, ...forma }, listasPlantillaVacias());

        expect(con.plantilla).toEqual(jasmine.objectContaining(forma));
        expect(sin.plantilla).toEqual(jasmine.objectContaining({ fue_forma_animal: 0, des_forma_animal: 0, con_forma_animal: 0 }));
    });

    it('manda lo que cuesta adquirirla (el necropolita: 1 nivel, 1.000 PX y 3.000 po) y lo lee de la plantilla', () => {
        const cuerpo = construirPlantillaRequest({ ...valorPlantillaNueva(), coste_px: 1000, coste_po: 3000, coste_niveles: 1 }, listasPlantillaVacias());
        expect(cuerpo.plantilla.coste_al_adquirir).toEqual({ px: 1000, po: 3000, niveles_perdidos: 1 });
        expect((cuerpo.plantilla as any).coste_px).toBeUndefined();
        const plantilla = normalizePlantillaApi({ ...plantillaApiDeEjemplo(), Coste_al_adquirir: { Px: 4800, Po: 120000, Niveles_perdidos: 0 } });
        expect(plantilla.Coste_al_adquirir).toEqual({ Px: 4800, Po: 120000, Niveles_perdidos: 0 });
        expect(valorDesdePlantilla(plantilla)).toEqual(jasmine.objectContaining({ coste_px: 4800, coste_po: 120000, coste_niveles: 0 }));
        // Una caché de antes, sin coste: nada.
        expect(normalizePlantillaApi(plantillaApiDeEjemplo()).Coste_al_adquirir).toEqual({ Px: 0, Po: 0, Niveles_perdidos: 0 });
    });

    it('las po que cuesta adquirirla van con dos decimales, como en la raza mutada (la API las guarda en numeric(12, 2))', () => {
        const cuerpo = construirPlantillaRequest({ ...valorPlantillaNueva(), coste_px: 10.7, coste_po: 12.345, coste_niveles: 30 }, listasPlantillaVacias());
        expect(cuerpo.plantilla.coste_al_adquirir).toEqual({ px: 10, po: 12.35, niveles_perdidos: 20 });
        const plantilla = normalizePlantillaApi({ ...plantillaApiDeEjemplo(), Coste_al_adquirir: { Px: 0, Po: 2.5, Niveles_perdidos: 0 } });
        expect(valorDesdePlantilla(plantilla)).toEqual(jasmine.objectContaining({ coste_po: 2.5 }));
    });

    it('una plantilla sin ajuste de nivel (solo PNJ) lo deja vacío y lo manda a null; la de catálogo y su VD, del mapeo', () => {
        const plantilla = normalizePlantillaApi({
            ...plantillaApiDeEjemplo(), Ajuste_nivel: null, Solo_catalogo: true, Vd_ajuste: 2, Bonificador_correr: 10,
        });
        expect([plantilla.Ajuste_nivel, plantilla.Solo_catalogo, plantilla.Vd_ajuste, plantilla.Bonificador_correr]).toEqual([null, true, 2, 10]);
        const valor = valorDesdePlantilla(plantilla);
        expect(valor.ajuste_nivel).toBeNull();
        expect(construirPlantillaRequest(valor, listasPlantillaVacias()).plantilla.ajuste_nivel).toBeNull();
        expect(construirPlantillaRequest({ ...valor, ajuste_nivel: 3 }, listasPlantillaVacias()).plantilla.ajuste_nivel).toBe(3);
        // La caché no guarda el ajuste nulo: sin el campo, también `null`; una de antes, sin los campos nuevos.
        const { Ajuste_nivel, ...sinAjuste } = plantillaApiDeEjemplo() as any;
        expect(normalizePlantillaApi(sinAjuste).Ajuste_nivel).toBeNull();
        expect(normalizePlantillaApi(plantillaApiDeEjemplo()).Solo_catalogo).toBeFalse();
    });

    it('cambiar la forma animal marca su campo, en el paso de los DG', () => {
        const plantilla = normalizePlantillaApi(plantillaApiDeEjemplo());
        const antes = construirPlantillaRequest(valorDesdePlantilla(plantilla), listasPlantillaVacias());
        const ahora = construirPlantillaRequest({ ...valorDesdePlantilla(plantilla), con_forma_animal: 6 }, listasPlantillaVacias());

        expect(camposCambiados(antes, ahora, true, true)).toEqual(['con_forma_animal']);
        expect(CAMPOS_PLANTILLA['con_forma_animal'].paso).toBe(0);
    });

    it('escribe los requisitos en minúscula, con su opcional, y deja fuera los incompletos', () => {
        const fila = (tipo: any, cambios: any) => ({ ...getPrerequisiteDefinition(tipo).createDefaultRow(), ...cambios });
        const prerrequisitos = prerrequisitosPlantillaDesdeFilas([
            fila('criaturas_compatibles', { id: 5, id_destino: 0, opcional: 1 }),
            fila('tamano_minimo', { id: 6 }),
            fila('dg', { valor: 10 }),
            fila('subtipo', { id: 4 }),
            fila('subtipo_prohibido', { id: 14 }),
            fila('nivel_lanzador', { valor: 11 }),
            fila('dote', { id: 99 }),
            fila('nivel_de_clase', { id: 22, valor: 1, opcional: 1 }),
            fila('lanzar_poder_psionico_nivel', { valor: 6 }),
            fila('plantilla', { id: 4, opcional: 1 }),
            fila('caracteristica', { id: 4, valor: 3 }),
            fila('alineamiento_requerido', { id: 2 }),
            fila('actitud_prohibido', { id: 6 }),
            fila('tamano_maximo', { id: 0 }),
        ]);

        expect(prerrequisitos.criaturas_compatibles).toEqual([{ id_tipo_comp: 5, id_tipo_nuevo: 0, opcional: 1 }]);
        expect(prerrequisitos.tamano_minimo).toEqual([{ id_tamano: 6, opcional: 0 }]);
        expect(prerrequisitos.tamano_maximo).toEqual([]);
        expect(prerrequisitos.dg).toEqual([{ cantidad: 10, opcional: 0 }]);
        expect(prerrequisitos.subtipo).toEqual([{ id_subtipo: 4, opcional: 0 }]);
        expect(prerrequisitos.subtipo_prohibido).toEqual([{ id_subtipo: 14, opcional: 0 }]);
        expect(prerrequisitos.nivel_lanzador).toEqual([{ nivel: 11, opcional: 0 }]);
        expect(prerrequisitos.dote).toEqual([{ id_dote: 99, opcional: 0 }]);
        // El erudito espectral: un psiónico que manifieste poderes de 6.º nivel (El psiónico completo, pág. 138).
        expect(prerrequisitos.nivel_de_clase).toEqual([{ id_clase: 22, nivel: 1, opcional: 1 }]);
        expect(prerrequisitos.lanzar_poder_psionico_nivel).toEqual([{ nivel: 6, opcional: 0 }]);
        expect(prerrequisitos.plantilla).toEqual([{ id_plantilla_requerida: 4, opcional: 1 }]);
        expect(prerrequisitos.caracteristica).toEqual([{ id_caracteristica: 4, cantidad: 3, opcional: 0 }]);
        expect(prerrequisitos.alineamiento_requerido).toEqual([{ id_alineamiento: 2, opcional: 0 }]);
        expect(prerrequisitos.actitud_prohibido).toEqual([{ id_actitud: 6, opcional: 0 }]);
        expect(prerrequisitos.actitud_requerido).toEqual([]);
    });

    it('rellena el formulario desde GET /plantillas/<id> y vuelve a dar el mismo cuerpo, sin cambios', () => {
        const plantilla = normalizePlantillaApi(plantillaApiDeEjemplo());
        const valor = valorDesdePlantilla(plantilla);
        const listas = listasDesdePlantilla(plantilla, uid);

        expect(valor).toEqual(jasmine.objectContaining({
            nombre: 'Licántropo de prueba', id_manual: 4, pagina: 175, id_tamano: 0, id_mod_tam: 1, id_mod_dg: 0, id_tipo_dado: 3,
            nacimiento: true, oficial: true, traducido: true, nombre_original: 'Test lycanthrope', con_dg_lic: true, mult_dg_lic: 2,
            id_tipo_criatura_dg_lic: 2, constitucion: 4, min_inteligencia: 3, fue_forma_animal: 2, des_forma_animal: 4, con_forma_animal: 4, ca: '+2 armadura natural', ataques: '', id_alineamiento: 7,
            entorno: 'Igual que la criatura base', organizacion: '', vd: 'Igual que la criatura base +2', puntos_hab_suma: 2,
        }));
        expect(listas.raciales.map((f) => [f.id, f.dg])).toEqual([[70, 1]]);
        expect(listas.ataquesEspeciales.map((f) => [f.id, f.dg])).toEqual([[71, 2]]);
        expect(listas.dotes.map((f) => [f.id, f.dg, f.id_extra, f.solo_si_cumple, f.adicional])).toEqual([[30, 3, 5, false, false]]);
        expect(listas.habilidades.map((f) => [f.id, f.rangos, f.id_extra, f.varios])).toEqual([[12, 4, -1, 'Con el olfato']]);
        expect(listas.sortilegas.map((f) => [f.id, f.nivel_lanzador, f.usos_diarios])).toEqual([[40, 5, '1/día']]);
        expect(listas.subtipos.map((f) => f.id)).toEqual([9]);
        expect(listas.prerrequisitos.map((f) => f.tipo)).toEqual(['criaturas_compatibles', 'criaturas_compatibles', 'tamano_minimo', 'subtipo_prohibido', 'caracteristica']);

        const cuerpo = construirPlantillaRequest(valor, listas);
        expect(cuerpo.plantilla.ataques).toBe(TEXTO_SIN_CAMBIO);
        expect(cuerpo.prerrequisitos.criaturas_compatibles).toEqual([
            { id_tipo_comp: 5, id_tipo_nuevo: 0, opcional: 1 },
            { id_tipo_comp: 6, id_tipo_nuevo: 0, opcional: 1 },
        ]);
        const otra = construirPlantillaRequest(valorDesdePlantilla(plantilla), listasDesdePlantilla(plantilla, uid));
        expect(camposCambiados(cuerpo, otra, true, true)).toEqual([]);
    });

    it('las armas naturales van y vuelven con su modo y su forma, y cambiarlas marca su campo (el licántropo lobo)', () => {
        const plantilla = normalizePlantillaApi({
            ...plantillaApiDeEjemplo(),
            Armas_naturales: [
                { Id_arma_natural: 1, Arma_natural: 'Mordisco', Cantidad: 1, Dano: '1d6', Primaria: true, Texto: 'Mordisco 1d6 (en forma animal…)', Modo: 'sustituye', Forma: 'animal' },
                { Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: null, Primaria: true, Texto: '2 garras (en forma híbrida…)', Modo: 'sustituye', Forma: 'hibrida' },
            ],
        });
        const listas = listasDesdePlantilla(plantilla, uid);
        const cuerpo = construirPlantillaRequest(valorDesdePlantilla(plantilla), listas);
        expect(cuerpo.armas_naturales).toEqual([
            { id_arma_natural: 1, cantidad: 1, dano: '1d6', primaria: true, modo: 'sustituye', forma: 'animal' },
            { id_arma_natural: 2, cantidad: 2, dano: null, primaria: true, modo: 'sustituye', forma: 'hibrida' },
        ]);
        const sinGarras = construirPlantillaRequest(valorDesdePlantilla(plantilla), { ...listas, armasNaturales: listas.armasNaturales.slice(0, 1) });
        expect(camposCambiados(cuerpo, sinGarras, false, false)).toEqual(['armas_naturales']);
        expect(CAMPOS_PLANTILLA['armas_naturales'].paso).toBe(CAMPOS_PLANTILLA['ataques'].paso);
    });

    it('las resistencias a la energía van y vuelven con sus DG, y cambiarlas marca su campo (tanda 8m)', () => {
        const plantilla = normalizePlantillaApi({
            ...plantillaApiDeEjemplo(),
            Resistencias_energia: [
                { Id_tipo: 6, Tipo: 'Fuego', Valor: 5, Dgs_minimos: 1 },
                { Id_tipo: 6, Tipo: 'Fuego', Valor: 10, Dgs_minimos: 8 },
            ],
        });
        const listas = listasDesdePlantilla(plantilla, uid);
        const cuerpo = construirPlantillaRequest(valorDesdePlantilla(plantilla), listas);
        expect(cuerpo.resistencias_energia).toEqual([
            { id_tipo: 6, valor: 5, dgs_minimos: 1 },
            { id_tipo: 6, valor: 10, dgs_minimos: 8 },
        ]);
        const otra = construirPlantillaRequest(valorDesdePlantilla(plantilla), listasDesdePlantilla(plantilla, uid));
        expect(camposCambiados(cuerpo, otra, false, false)).toEqual([]);
        const sinLaSegunda = construirPlantillaRequest(valorDesdePlantilla(plantilla), { ...listas, resistenciasEnergia: listas.resistenciasEnergia.slice(0, 1) });
        expect(camposCambiados(cuerpo, sinLaSegunda, false, false)).toEqual(['resistencias_energia']);
        // Sin ninguna, la lista vacía (la edición las borra).
        const vacia = construirPlantillaRequest(valorDesdePlantilla(plantilla), { ...listas, resistenciasEnergia: [] });
        expect(vacia.resistencias_energia).toEqual([]);
    });

    it('lo que cambia en la CA va y vuelve como dato, y cambiarlo marca su campo (API 1.80.0)', () => {
        const plantilla = normalizePlantillaApi({
            ...plantillaApiDeEjemplo(),
            Ca_modificadores: [
                { Objetivo: 'natural', Modo: 'minimo', Valor: 5, Caracteristica: null, Minimo: null, Tamano: null },
                { Objetivo: 'desvio', Modo: 'suma', Valor: 0, Caracteristica: { Id: 6, Nombre: 'Carisma' }, Minimo: 1, Tamano: { Id: 4, Nombre: 'Grande' } },
            ],
        });
        const listas = listasDesdePlantilla(plantilla, uid);
        const cuerpo = construirPlantillaRequest(valorDesdePlantilla(plantilla), listas);
        expect(cuerpo.ca_modificadores).toEqual([
            { objetivo: 'natural', modo: 'minimo', valor: 5, id_caracteristica: null, minimo: null, id_tamano: null },
            { objetivo: 'desvio', modo: 'suma', valor: 0, id_caracteristica: 6, minimo: 1, id_tamano: 4 },
        ]);
        const sinDesvio = construirPlantillaRequest(valorDesdePlantilla(plantilla), { ...listas, caModificadores: listas.caModificadores.slice(0, 1) });
        expect(camposCambiados(cuerpo, sinDesvio, false, false)).toEqual(['ca_modificadores']);
    });

    it('la resistencia a conjuros va y vuelve como dato, y cambiarla marca su campo (API 1.81.0)', () => {
        const plantilla = normalizePlantillaApi({ ...plantillaApiDeEjemplo(), Rc_formulas: [{ Tipo: 'conjuros', Base: 10, Por: 'dg', Veces: 1, Cada: 1, Por_encima_de: 0, Maximo: 25 }] });
        const listas = listasDesdePlantilla(plantilla, uid);
        const cuerpo = construirPlantillaRequest(valorDesdePlantilla(plantilla), listas);
        expect(cuerpo.rc_formulas).toEqual([jasmine.objectContaining({ tipo: 'conjuros', base: 10, por: 'dg', maximo: 25, suma: false })] as any);
        expect(camposCambiados(cuerpo, construirPlantillaRequest(valorDesdePlantilla(plantilla), { ...listas, rcFormulas: [] }), false, false)).toEqual(['rc_formulas']);
    });

    it('dice qué campos cambian, en el orden de los campos, sin depender del orden de las filas', () => {
        const plantilla = normalizePlantillaApi(plantillaApiDeEjemplo());
        const antes = construirPlantillaRequest(valorDesdePlantilla(plantilla), listasDesdePlantilla(plantilla, uid));
        const listas = listasDesdePlantilla(plantilla, uid);
        listas.prerrequisitos = [...listas.prerrequisitos].reverse();
        listas.raciales = [...listas.raciales, { uid: 'n', id: 80, nombre: 'Nuevo', dg: 1 }];
        const ahora = construirPlantillaRequest({ ...valorDesdePlantilla(plantilla), nombre: 'Otro', fortaleza: 4, tesoro: 'Doble' }, listas);

        expect(camposCambiados(antes, ahora, true, true)).toEqual(['nombre', 'fortaleza', 'raciales', 'tesoro']);
        expect(camposCambiados(antes, ahora, true, true).map((campo) => CAMPOS_PLANTILLA[campo].paso)).toEqual([0, 1, 2, 4]);
    });

    it('apagar «Añade DG de otra criatura» cuenta como un cambio, no como cuatro', () => {
        const plantilla = normalizePlantillaApi(plantillaApiDeEjemplo());
        const antes = construirPlantillaRequest(valorDesdePlantilla(plantilla), listasPlantillaVacias());
        const ahora = construirPlantillaRequest({ ...valorDesdePlantilla(plantilla), con_dg_lic: false }, listasPlantillaVacias());
        expect(camposCambiados(antes, ahora, true, false)).toEqual(['con_dg_lic']);
    });

    it('conserva la frase de la API de cada requisito mientras la fila no cambie', () => {
        const plantilla = normalizePlantillaApi(plantillaApiDeEjemplo());
        const { filas, frases } = filasDesdePrerrequisitosPlantilla(plantilla.Prerrequisitos, uid);
        const tamano = filas.find((f) => f.tipo === 'tamano_minimo')!;
        expect(frases.get(tamano.uid)).toBe(`${firmaFilaPrerrequisito(tamano)}|Tamaño menudo o mayor`);
        expect(firmaFilaPrerrequisito({ ...tamano, id: 4 })).not.toBe(firmaFilaPrerrequisito(tamano));
    });

    it('lleva el field de un error de la API a su campo y su paso', () => {
        expect(campoDeErrorApi('plantilla.nombre', CAMPOS_PLANTILLA, 'plantilla')).toBe('nombre');
        expect(campoDeErrorApi('plantilla.descripcion', CAMPOS_PLANTILLA, 'plantilla')).toBe('descripcion');
        expect(campoDeErrorApi('dotes[0].dg', CAMPOS_PLANTILLA, 'plantilla')).toBe('dotes');
        expect(campoDeErrorApi('ataquesEspeciales[1].id_racial', CAMPOS_PLANTILLA, 'plantilla')).toBe('ataquesEspeciales');
        expect(campoDeErrorApi('subtipos[1]', CAMPOS_PLANTILLA, 'plantilla')).toBe('subtipos');
        expect(campoDeErrorApi('prerrequisitos.dg[0].cantidad', CAMPOS_PLANTILLA, 'plantilla')).toBe('prerrequisitos');
        expect(campoDeErrorApi('uid', CAMPOS_PLANTILLA, 'plantilla')).toBeNull();
        expect(campoDeErrorApi(null, CAMPOS_PLANTILLA, 'plantilla')).toBeNull();
        expect(CAMPOS_PLANTILLA[campoDeErrorApi('dotes[0].dg', CAMPOS_PLANTILLA, 'plantilla')!].paso).toBe(2);
        expect(PASOS_PLANTILLA.length).toBe(5);
    });
});

describe('CARACTERISTICAS_PLANTILLA', () => {
    it('sale de las características comunes: campos del alta, nombre con tildes y abreviatura', () => {
        expect(CARACTERISTICAS_PLANTILLA[2]).toEqual({ caracteristica: 'Constitucion', modificador: 'constitucion', minimo: 'min_constitucion', nombre: 'Constitución', corto: 'Con' });
        expect(CARACTERISTICAS_PLANTILLA.map((c) => c.corto)).toEqual(['Fue', 'Des', 'Con', 'Int', 'Sab', 'Car']);
        expect(CARACTERISTICAS_PLANTILLA.map((c) => c.minimo)).toEqual(['min_fuerza', 'min_destreza', 'min_constitucion', 'min_inteligencia', 'min_sabiduria', 'min_carisma']);
    });
});
