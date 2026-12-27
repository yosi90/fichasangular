import { FormBuilder } from '@angular/forms';
import { EMPTY, Subject, of } from 'rxjs';
import { Clase } from 'src/app/interfaces/clase';
import { normalizeClase } from 'src/app/services/clase.service';
import { NuevaClaseComponent } from './nueva-clase.component';
import { IDA_Y_VUELTA_CLASES } from 'src/testing/ida-y-vuelta-clases';
import { soloLoDeLaReferencia } from 'src/testing/cuerpo-de-catalogo';
import { getPrerequisiteDefinition } from '../prerrequisito-editor/prerrequisito-editor.registry';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { CAMPOS_CLASE, falloDeTablaDeNiveles } from 'src/app/services/utils/clase-formulario';
import { CLASE_DROW_API } from 'src/testing/progresion-por-pasos-api';
import { CLASE_ENGENDRO_VAMPIRICO_API } from 'src/testing/clase-engendro-vampirico-api';

// El `PUT /clases` deja vacío lo que no viene (guía `docs/publica/CLASES_PROPIAS_FRONT.md`): el editor reenvía lo que no
// edita (la lista de conjuros, el libro y el divisor) y manda los campos de las clases propias.

function crearEditor(razaCatalogosSvc: any = {}, deidadSvc: any = {}): NuevaClaseComponent {
    // Sin `ngOnInit`: no se cargan catálogos; los servicios no se usan (los dos últimos, `RazaCatalogosService`, el de las
    // actitudes, y `DeidadService`, el de los géneros).
    const servicios = Array.from({ length: 23 }, () => ({}) as any);
    const editor: NuevaClaseComponent = new (NuevaClaseComponent as any)(new FormBuilder(), ...servicios, razaCatalogosSvc, deidadSvc);
    editor.modo = 'editar';
    return editor;
}

function claseCargada(): Clase {
    return normalizeClase({
        Id: 40, Nombre: 'Lanzador de prueba', Nivel_max_claseo: 1,
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 3 },
        Ataque_base: { Id: 2 }, Salvaciones: { Fortaleza: { Id: 1 }, Reflejos: { Id: 1 }, Voluntad: { Id: 2 } },
        Conjuros: {
            Arcanos: true,
            Libro: { Nivel_cero_completo: true, Iniciales: 3, Iniciales_suman_caracteristica: true, Por_nivel: 2 },
            Nivel_lanzador_divisor: 2,
            Listado: [{ Id: 1, Nombre: 'Luz', Nivel: 0, Espontaneo: false }],
            Escuela_especialista: { Id: 9, Nombre: 'Escuela propia', Nombre_esp: 'Especialista propio' },
            Listado_por_especial: [
                { Id: 2, Nombre: 'Conjuro del fuego', Nivel: 2, Espontaneo: true, Especial: { Id: 50, Nombre: 'Senda' }, Extra: { Id: 7, Nombre: 'Fuego' } },
            ],
            Niveles_con_requisito: [
                { Nivel: 7, Especial: { Id: 60, Nombre: 'Implante' }, Dote: null },
                { Nivel: 7, Especial: null, Dote: { Id: 70, Nombre: 'Dote del implante' } },
            ],
        },
        Desglose_niveles: [{ Nivel: 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' } }],
    });
}

describe('NuevaClaseComponent (lo que manda al guardar)', () => {
    it('las competencias van con el editor común (A1 del lienzo de 2026-12) y se mandan con sus nombres', () => {
        const editor = crearEditor();
        editor.armas = [{ Id: 4, Nombre: 'Daga' }, { Id: 9, Nombre: 'Honda' }];
        editor.gruposArmadura = [{ Id: 1, Nombre: 'Todas las armaduras ligeras' }];
        (editor as any).rehacerOpcionesCompetencias();
        (editor as any).hidratarDesdeClase(normalizeClase({
            ...JSON.parse(JSON.stringify(claseCargada())),
            Competencias: { Armas: [{ Id: 9, Nombre: 'Honda' }], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] },
        }));
        const antes = editor.competenciasElegidas;
        expect(antes).toEqual({ armas: [9], armaduras: [], gruposArma: [], gruposArmadura: [] });
        expect(editor.competenciasElegidas).toBe(antes);
        expect(editor.opcionesCompetencias.armas.map((o) => o.nombre)).toEqual(['Daga', 'Honda']);

        editor.cambiarCompetencias({ armas: [9, 4], armaduras: [], gruposArma: [], gruposArmadura: [1] });
        expect((editor as any).construirPayload().Competencias).toEqual({
            Armas: [{ Id: 4, Nombre: 'Daga' }, { Id: 9, Nombre: 'Honda' }],
            Armaduras: [],
            Grupos_arma: [],
            Grupos_armadura: [{ Id: 1, Nombre: 'Todas las armaduras ligeras' }],
        });
        expect(editor.isDirty).toBeTrue();
    });

    it('las resistencias a la energía de cada aptitud y cuántas elige una fila «Elegir» van y vuelven (tanda 8x)', () => {
        const editor = crearEditor();
        const clase = normalizeClase({
            ...JSON.parse(JSON.stringify(claseCargada())),
            Desglose_niveles: [{
                Nivel: 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Especiales: [
                    { Especial: { Id: 81, Nombre: 'Resistencia a la energía' }, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', Nivel: 1,
                        Elecciones: 2, Resistencias_energia: [{ Id_tipo: null, Tipo: '', Valor: 5, Se_suma: false }] },
                    { Especial: { Id: 82, Nombre: 'Acechador invernal' }, Id_extra: 0, Extra: 'Nada', Nivel: 1,
                        Resistencias_energia: [{ Id_tipo: 7, Tipo: 'Frío', Valor: 5, Se_suma: true, Solo_a_la_natural: true }] },
                    { Especial: { Id: 83, Nombre: 'Furia' }, Id_extra: 0, Extra: 'Nada', Nivel: 1 },
                ],
            }],
        });
        (editor as any).hidratarDesdeClase(clase);
        const filas = (editor as any).construirPayload().Desglose_niveles[0].Especiales
            .map((e: any) => [e.Especial.Id, e.Elecciones ?? 1, e.Resistencias_energia]);
        expect(filas).toEqual([
            [81, 2, [{ Id_tipo: null, Valor: 5, Se_suma: false, Solo_a_la_natural: false }]],
            [82, 1, [{ Id_tipo: 7, Valor: 5, Se_suma: true, Solo_a_la_natural: true }]],
            // Sin ninguna, vacías: la API reescribe las de la clase con lo que llega.
            [83, 1, []],
        ]);
        expect(editor.isDirty).toBeFalse();
    });

    it('tanda 9: las dotes de la tabla con otra si ya la tiene, su extra de los de otra dote y solo a distancia van y vuelven', () => {
        const editor = crearEditor();
        const soltura = { Id: 11, Nombre: 'Soltura con un arma', Extras_soportados: { Extra_arma: 1 },
            Extras_disponibles: { Armas: [{ Id: 5, Nombre: 'Arco largo' }], Armaduras: [], Escuelas: [], Habilidades: [] } };
        const especializacion = { Id: 12, Nombre: 'Especialización con un arma', Extras_soportados: { Extra_arma: 1 },
            Extras_disponibles: { Armas: [{ Id: 5, Nombre: 'Arco largo' }], Armaduras: [], Escuelas: [], Habilidades: [] } };
        editor.dotes = [soltura, especializacion];
        const clase = normalizeClase({
            ...JSON.parse(JSON.stringify(claseCargada())),
            Desglose_niveles: [{
                Nivel: 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Dotes: [
                    { Dote: { Id: 30, Nombre: 'Lanzar conjuros en combate' }, Nivel: 1, Id_extra: null, Extra: 'No aplica', Otra_si_la_tiene: true },
                    { Dote: { Id: 12, Nombre: 'Especialización con un arma' }, Nivel: 1, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir',
                        Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' }, Extra_a_distancia: true },
                ],
            }],
        });
        expect(clase.Desglose_niveles[0].Dotes[0].Otra_si_la_tiene).toBeTrue();
        expect(clase.Desglose_niveles[0].Dotes[1].Dote_extra_de).toEqual({ Id: 11, Nombre: 'Soltura con un arma' });
        (editor as any).hidratarDesdeClase(clase);
        const dotes = () => (editor as any).construirPayload().Desglose_niveles[0].Dotes;
        expect(dotes().map((d: any) => [d.Dote.Id, d.Otra_si_la_tiene ?? false, d.Dote_extra_de?.Id ?? 0, d.Extra_a_distancia ?? false]))
            .toEqual([[30, true, 0, false], [12, false, 11, true]]);
        expect(editor.isDirty).toBeFalse();

        const [lanzar, espe] = editor.getRelacionesNivel(1, 'dote');
        editor.alternarMarcaDeDote(lanzar, 'Otra_si_la_tiene');
        // Sin la dote de la que sale su extra, deja de ser solo a distancia.
        editor.doteExtraDeDeRelacion(espe, 0);
        editor.alternarMarcaDeDote(espe, 'Extra_a_distancia');
        expect(dotes().map((d: any) => [d.Otra_si_la_tiene ?? false, d.Dote_extra_de ?? null, d.Extra_a_distancia ?? false]))
            .toEqual([[false, null, false], [false, null, false]]);
        expect(editor.isDirty).toBeTrue();

        // Con ella, su extra pasa a «Elegir» (el 0): lo elige el personaje entre los suyos.
        espe.id_extra = 5;
        espe.extraBusqueda = 'Arco largo';
        editor.doteExtraDeDeRelacion(espe, 11);
        editor.alternarMarcaDeDote(espe, 'Extra_a_distancia');
        expect(dotes()[1]).toEqual(jasmine.objectContaining({ Id_extra: 0, Dote_extra_de: { Id: 11, Nombre: 'Soltura con un arma' }, Extra_a_distancia: true }));
    });

    it('C1 de la revisión de la tanda 9: «La pierde al ser ex» va y vuelve', () => {
        const editor = crearEditor();
        const clase = normalizeClase({
            ...JSON.parse(JSON.stringify(claseCargada())),
            Desglose_niveles: [{
                Nivel: 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
                Dotes: [{ Dote: { Id: 20, Nombre: 'Duro de pelar' }, Nivel: 1, Id_extra: null, Extra: 'No aplica', Se_pierde_ex: true }],
            }],
        });
        (editor as any).hidratarDesdeClase(clase);
        const dotes = () => (editor as any).construirPayload().Desglose_niveles[0].Dotes;
        expect(dotes()[0].Se_pierde_ex).toBeTrue();
        expect(editor.isDirty).toBeFalse();
        const [duro] = editor.getRelacionesNivel(1, 'dote');
        editor.alternarMarcaDeDote(duro, 'Se_pierde_ex');
        expect(dotes()[0].Se_pierde_ex).toBeUndefined();
        expect(editor.isDirty).toBeTrue();
        editor.alternarMarcaDeDote(duro, 'Se_pierde_ex');
        expect(dotes()[0].Se_pierde_ex).toBeTrue();
    });

    it('la reserva de esencia propia de cada nivel: se edita con su columna y, sin ella, se manda 0', () => {
        const editor = crearEditor();
        const clase = claseCargada();
        clase.Nivel_max_claseo = 2;
        clase.Desglose_niveles = [1, 2].map((nivel) => ({ ...clase.Desglose_niveles[0], Nivel: nivel, Reserva_esencia: nivel }));
        (editor as any).hidratarDesdeClase(clase);
        expect(editor.esenciaPropia).toBeTrue();
        expect((editor as any).construirPayload().Desglose_niveles.map((n: any) => n.Reserva_esencia)).toEqual([1, 2]);

        editor.toggleBoolean('esencia_propia');
        expect(editor.esenciaPropia).toBeFalse();
        expect((editor as any).construirPayload().Desglose_niveles.map((n: any) => n.Reserva_esencia)).toEqual([0, 0]);

        const sinEsencia = crearEditor();
        (sinEsencia as any).hidratarDesdeClase(claseCargada());
        expect(sinEsencia.esenciaPropia).toBeFalse();
    });

    it('al editar reenvía la lista, el libro y el divisor, y los campos de las clases propias tal como llegaron', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(claseCargada());

        const conjuros = (editor as any).construirPayload().Conjuros;
        expect(conjuros.Listado).toEqual([{ Id: 1, Nombre: 'Luz', Nivel: 0, Espontaneo: false }]);
        expect(conjuros.Libro).toEqual({ Nivel_cero_completo: true, Iniciales: 3, Iniciales_suman_caracteristica: true, Por_nivel: 2 });
        expect(conjuros.Nivel_lanzador_divisor).toBe(2);
        expect(conjuros.Escuela_especialista).toEqual(jasmine.objectContaining({ Id: 9 }));
        expect(conjuros.Listado_por_especial).toEqual([
            { Id: 2, Nombre: 'Conjuro del fuego', Nivel: 2, Espontaneo: true, Especial: { Id: 50, Nombre: 'Senda' }, Extra: { Id: 7, Nombre: 'Fuego' } },
        ]);
        expect(conjuros.Niveles_con_requisito).toEqual([
            { Nivel: 7, Especial: { Id: 60, Nombre: 'Implante' }, Dote: null },
            { Nivel: 7, Especial: null, Dote: { Id: 70, Nombre: 'Dote del implante' } },
        ]);
        expect(editor.isDirty).toBeFalse();
    });

    it('las filas nuevas se mandan sin las incompletas; sin escuela fija, null', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(claseCargada());
        editor.form.patchValue({ escuela_especialista_id: 0 });
        editor.agregarNivelRequisito();
        editor.agregarConjuroPorEspecial();
        editor.cambiarTipoNivelRequisito(editor.nivelesRequisitoRows[2], 'dote');

        const conjuros = (editor as any).construirPayload().Conjuros;
        expect(conjuros.Escuela_especialista).toBeNull();
        expect(conjuros.Listado_por_especial.length).toBe(1);
        expect(conjuros.Niveles_con_requisito.length).toBe(2);
        expect(editor.isDirty).toBeTrue();
    });

    it('al crear no hay nada que conservar', () => {
        const editor = crearEditor();
        const conjuros = (editor as any).construirPayload().Conjuros;
        expect(conjuros.Listado).toEqual([]);
        expect(conjuros.Libro).toBeNull();
        expect(conjuros.Nivel_lanzador_divisor).toBe(1);
        expect(conjuros.Listado_por_especial).toEqual([]);
        expect(conjuros.Niveles_con_requisito).toEqual([]);
    });
});

describe('NuevaClaseComponent (el error de la API, en el marco y en su campo)', () => {
    it('con field va al bloque-error del marco, al control de su ruta y a su paso; sin control, a su paso', () => {
        const editor = crearEditor();
        editor.pasoActual = 0;

        editor.errores.mostrar(new ProfileApiError("'Conjuros.Libro.Iniciales' no puede ser negativo.", 'peticion_no_valida', 400,
            'Conjuros.Libro.Iniciales'), 'No se ha podido actualizar la clase.');

        expect(editor.errores.global).toBe("'Conjuros.Libro.Iniciales' no puede ser negativo.");
        expect(editor.pasoActual).toBe(4);
        expect(editor.form.controls.libro_iniciales.getError('api')).toBe("'Conjuros.Libro.Iniciales' no puede ser negativo.");
        expect(editor.errores.textoDe('Conjuros.Libro.Iniciales', 'No puede ser negativo.')).toBe("'Conjuros.Libro.Iniciales' no puede ser negativo.");
        expect(editor.errores.textoDe('Conjuros.Libro.Por_nivel', 'No puede ser negativo.')).toBe('No puede ser negativo.');

        editor.errores.limpiar();
        editor.errores.mostrar(new ProfileApiError('No se ha encontrado el género de prerrequisito.', 'no_encontrado', 404,
            'Prerrequisitos.genero'), 'No se ha podido actualizar la clase.');
        expect(editor.pasoActual).toBe(6);
        expect(editor.errores.mensajeDe('Prerrequisitos')).toBe('No se ha encontrado el género de prerrequisito.');

        editor.errores.mostrar(new ProfileApiError('Ya existe una clase con ese nombre.', 'nombre_duplicado', 409, 'Nombre'), 'x');
        expect(editor.pasoActual).toBe(0);
        expect(editor.form.controls.nombre.hasError('api')).toBeTrue();
        editor.form.controls.nombre.setValue('Otra clase');
        expect(editor.form.controls.nombre.hasError('api')).toBeFalse();
    });

    it('cada control con validadores está en CAMPOS_CLASE (para saltar a su paso al guardar)', () => {
        const editor = crearEditor();
        const conControl = new Set(Object.values(CAMPOS_CLASE).map((campo) => campo.control).filter(Boolean));
        const conValidador = Object.entries(editor.form.controls).filter(([, control]) => control.validator).map(([nombre]) => nombre);
        expect(conValidador.filter((nombre) => !conControl.has(nombre))).toEqual([]);
        Object.values(CAMPOS_CLASE).forEach((campo) => {
            if (campo.control)
                expect(editor.form.get(campo.control)).withContext(campo.control).not.toBeNull();
        });
    });
});

describe('NuevaClaseComponent (catálogos de los prerrequisitos)', () => {
    it('las actitudes salen del catálogo (`GET /actitudes`), no de una lista escrita en el código', () => {
        const editor = crearEditor({ getActitudes: () => of([
            { Id: 1, Nombre: 'Legal' }, { Id: 2, Nombre: 'Neutral' }, { Id: 3, Nombre: 'Caótico' },
            { Id: 4, Nombre: 'Bueno' }, { Id: 5, Nombre: 'Maligno' },
        ]) });
        expect((editor as any).getCatalogoPrerrequisito('actitud_requerido')).toEqual([]);

        (editor as any).cargarActitudes();

        expect((editor as any).getCatalogoPrerrequisito('actitud_requerido')).toEqual([
            { id: 4, nombre: 'Bueno' }, { id: 3, nombre: 'Caótico' }, { id: 1, nombre: 'Legal' },
            { id: 5, nombre: 'Maligno' }, { id: 2, nombre: 'Neutral' },
        ]);
        expect((editor as any).getCatalogoPrerrequisito('actitud_prohibido')).toBe(editor.actitudesCatalogo);
    });

    it('el género sale del catálogo (`GET /generos`), no de una lista escrita en el código, y se manda por su id', async () => {
        const editor = crearEditor({}, { getGeneros: () => of([
            { Id: 1, Nombre: 'Macho' }, { Id: 2, Nombre: 'Hembra' }, { Id: 3, Nombre: 'Hermafrodita' }, { Id: 4, Nombre: 'Sin genero' },
        ]) });
        expect((editor as any).getCatalogoPrerrequisito('genero')).toEqual([]);
        expect(getPrerequisiteDefinition('genero').requiredCatalogs).toEqual(['generos']);

        await (editor as any).asegurarCatalogosPrerrequisitos(['genero']);

        expect((editor as any).getCatalogoPrerrequisito('genero')).toEqual([
            { id: 2, nombre: 'Hembra' }, { id: 3, nombre: 'Hermafrodita' }, { id: 1, nombre: 'Macho' }, { id: 4, nombre: 'Sin genero' },
        ]);
        const fila = { ...getPrerequisiteDefinition('genero').createDefaultRow(), id: 4 };
        expect(getPrerequisiteDefinition('genero').toPayload(fila, (editor as any).prerrequisitosCatalogContext)).toEqual({ Id_genero: 4 });
    });
});

describe('NuevaClaseComponent (una habilidad del catálogo y una personalizada con el mismo id)', () => {
    // De `GET /clases/19` (cuchillo del alma) y del catálogo de `rol_dev`: la habilidad 2 es Artesanía 1 y la
    // personalizada 2, Autohipnosis. Las dos son de la clase; cada una va en su lista (`Base` y `Custom`).
    const artesania = { Id_habilidad: 2, Habilidad: 'Artesanía 1', Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', Varios: null };
    const autohipnosis = { Id_habilidad: 2, Habilidad: 'Autohipnosis', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Varios: null };
    const catalogo = [{ Id_habilidad: 2, Nombre: 'Artesanía 1', Soporta_extra: true, Extras: [{ Id_extra: 1, Extra: 'Alfarería' }] }];
    const personalizadas = [{ Id_habilidad: 2, Nombre: 'Autohipnosis', Soporta_extra: false, Extras: [] }];

    /** El editor con sus catálogos cargándose: los de las habilidades, de verdad; los demás no llegan nunca. */
    function editorConCatalogos(personalizadas$: Subject<any[]>): NuevaClaseComponent {
        const sinDatos = () => new Proxy({}, { get: (_objeto, clave) => `${String(clave)}`.endsWith('$') ? EMPTY : () => EMPTY });
        const servicios: any[] = Array.from({ length: 25 }, sinDatos);
        servicios[8] = {
            getHabilidades: () => of(catalogo),
            getHabilidadesCustom: () => personalizadas$.asObservable(),
            habilidadesCustomMutadas$: EMPTY,
        };
        const editor: NuevaClaseComponent = new (NuevaClaseComponent as any)(new FormBuilder(), ...servicios);
        editor.modo = 'editar';
        (editor as any).cargarCatalogosBase();
        return editor;
    }

    function cuchilloDelAlma(): Clase {
        return normalizeClase({ Id: 19, Nombre: 'Cuchillo del alma', Nivel_max_claseo: 1, Habilidades: { Base: [artesania], Custom: [autohipnosis] } });
    }

    function habilidadesDelCuerpo(editor: NuevaClaseComponent): { base: string[]; custom: string[]; } {
        const habilidades = (editor as any).construirPayload().Habilidades;
        return {
            base: habilidades.Base.map((item: any) => `${item.Id_habilidad} ${item.Habilidad}`),
            custom: habilidades.Custom.map((item: any) => `${item.Id_habilidad} ${item.Habilidad}`),
        };
    }

    it('si las personalizadas llegan después de la clase, Artesanía 1 sigue siendo del catálogo', () => {
        const personalizadas$ = new Subject<any[]>();
        const editor = editorConCatalogos(personalizadas$);
        (editor as any).hidratarDesdeClase(cuchilloDelAlma());

        personalizadas$.next(personalizadas);

        expect(editor.habilidadesRows.map((fila) => `${fila.tipo} ${fila.id_habilidad} ${fila.busqueda}`))
            .toEqual(['base 2 Artesanía 1', 'custom 2 Autohipnosis']);
        expect(habilidadesDelCuerpo(editor)).toEqual({ base: ['2 Artesanía 1'], custom: ['2 Autohipnosis'] });
        expect(editor.isDirty).toBeFalse();
        editor.ngOnDestroy();
    });

    it('si las personalizadas llegan antes, igual', () => {
        const personalizadas$ = new Subject<any[]>();
        const editor = editorConCatalogos(personalizadas$);
        personalizadas$.next(personalizadas);

        (editor as any).hidratarDesdeClase(cuchilloDelAlma());

        expect(habilidadesDelCuerpo(editor)).toEqual({ base: ['2 Artesanía 1'], custom: ['2 Autohipnosis'] });
        expect(editor.getExtrasHabilidad(editor.habilidadesRows[0]).map((extra) => extra.Extra)).toEqual(['Alfarería']);
        expect(editor.getExtrasHabilidad(editor.habilidadesRows[1])).toEqual([]);
        editor.ngOnDestroy();
    });

    it('cambiar el tipo de una fila la vacía: el mismo id es otra habilidad en el otro catálogo', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(cuchilloDelAlma());

        editor.cambiarTipoHabilidad(editor.habilidadesRows[1], 'custom');
        editor.cambiarTipoHabilidad(editor.habilidadesRows[0], 'custom');

        expect(editor.habilidadesRows.map((fila) => `${fila.tipo} ${fila.id_habilidad} ${fila.busqueda}`))
            .toEqual(['custom 0 ', 'custom 2 Autohipnosis']);
        expect(habilidadesDelCuerpo(editor)).toEqual({ base: [], custom: ['2 Autohipnosis'] });
    });

    it('cambiar una dote de nivel a especial (o al revés) vacía lo elegido', () => {
        const editor = crearEditor();
        editor.agregarRelacion('dote');
        const fila = editor.relacionesRows[editor.relacionesRows.length - 1];
        fila.id = 5;
        fila.busqueda = 'Ataque poderoso';

        editor.cambiarTipoRelacion(fila, 'especial');

        expect(editor.relacionesRows[editor.relacionesRows.length - 1]).toEqual(jasmine.objectContaining({
            uid: fila.uid, tipo: 'especial', id: 0, busqueda: '', id_extra: -1,
        }));
    });
});

describe('NuevaClaseComponent (fallos G y H de la checklist de especiales)', () => {
    const saber1 = { Id_habilidad: 32, Nombre: 'Saber 1', Soporta_extra: true, Extras: [{ Id_extra: 51, Extra: 'Arcano' }] };
    const saber2 = { Id_habilidad: 33, Nombre: 'Saber 2', Soporta_extra: true, Extras: [{ Id_extra: 52, Extra: 'Arquitectura e ingeniería' }] };
    const trepar = { Id_habilidad: 40, Nombre: 'Trepar', Soporta_extra: false, Extras: [] };
    const soltura = {
        Id: 4, Nombre: 'Soltura con un arma',
        Extras_soportados: { Extra_arma: 1 }, Extras_disponibles: { Armas: [{ Id: 0, Nombre: 'Elegir' }], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: true, Armaduras: false, Escuelas: false, Habilidades: false },
    };
    const alerta = {
        Id: 1, Nombre: 'Alerta', Extras_soportados: {}, Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
        Extras_de_todo_el_catalogo: { Armas: false, Armaduras: false, Escuelas: false, Habilidades: false },
    };

    it('G: una habilidad ya elegida en otra fila no se ofrece otra vez (cada especialidad, en su propia habilidad)', () => {
        const editor = crearEditor();
        editor.habilidadesBase = [saber1, saber2, trepar] as any;
        editor.habilidadesRows = [];
        editor.agregarHabilidad('base');
        editor.seleccionarHabilidad(0, 32);
        editor.agregarHabilidad('base');
        editor.agregarHabilidad('custom');

        expect(editor.getHabilidadesFiltradas(editor.habilidadesRows[1]).map((h) => h.Nombre)).toEqual(['Saber 2', 'Trepar']);
        // La propia fila sigue viendo la suya (filtrada por lo escrito, «Saber 1»), y las personalizadas son otro catálogo.
        expect(editor.getHabilidadesFiltradas(editor.habilidadesRows[0]).map((h) => h.Nombre)).toEqual(['Saber 1']);
        expect(editor.getHabilidadesFiltradas(editor.habilidadesRows[2])).toEqual([]);
    });

    it('H: el «Extra» de una dote ofrece los suyos (las armas de Soltura con un arma), no la tabla genérica de extras', () => {
        const editor = crearEditor();
        editor.extras = [{ Id: 1, Nombre: '-1' }, { Id: 2, Nombre: '+10\'' }] as any;
        editor.dotes = [alerta, soltura];
        (editor as any).catalogosExtrasDeDote = {
            armas: [{ Id: 22, Nombre: 'Daga' }, { Id: 9, Nombre: 'Espada larga' }], armaduras: [], escuelas: [], habilidades: [],
        };
        editor.agregarRelacion('dote');
        const fila = editor.relacionesRows[editor.relacionesRows.length - 1];

        editor.seleccionarRelacion(fila, 4);
        const conSoltura = editor.relacionesRows[editor.relacionesRows.length - 1];
        // Primero «Elegir» (el 0: el personaje lo elige al ganarla), que no es lo mismo que sin extra (-1).
        expect(editor.getExtrasRelacion(conSoltura)).toEqual([{ Id_extra: 0, Extra: 'Elegir' }, { Id_extra: 22, Extra: 'Daga' }, { Id_extra: 9, Extra: 'Espada larga' }]);
        editor.seleccionarExtraRelacion(conSoltura, 0);
        expect(editor.relacionesRows[editor.relacionesRows.length - 1]).toEqual(jasmine.objectContaining({ id_extra: 0, extraBusqueda: 'Elegir' }));

        editor.seleccionarExtraRelacion(conSoltura, 9);
        expect(editor.relacionesRows[editor.relacionesRows.length - 1]).toEqual(jasmine.objectContaining({ id_extra: 9, extraBusqueda: 'Espada larga' }));

        // Otra dote vacía el extra; Alerta no admite ninguno.
        editor.seleccionarRelacion(editor.relacionesRows[editor.relacionesRows.length - 1], 1);
        const conAlerta = editor.relacionesRows[editor.relacionesRows.length - 1];
        expect(conAlerta).toEqual(jasmine.objectContaining({ id: 1, id_extra: -1, extraBusqueda: '' }));
        expect(editor.getExtrasRelacion(conAlerta)).toEqual([]);
    });
});

function porId(lista: any[] | undefined): any[] {
    return [...(lista ?? [])].sort((a, b) => a.Id - b.Id);
}

/**
 * Un cuerpo de la clase comparable con el de la comprobación del backend (luego, con `soloLoDeLaReferencia`): las listas
 * de ids en orden (la web ordena las selecciones) y los prerrequisitos sin las claves vacías.
 */
function ordenado(cuerpo: any): any {
    const copia = JSON.parse(JSON.stringify(cuerpo));
    ['Armas', 'Armaduras', 'Grupos_arma', 'Grupos_armadura'].forEach((k) => copia.Competencias[k] = porId(copia.Competencias[k]));
    copia.Idiomas = porId(copia.Idiomas);
    copia.Idiomas_adicionales = porId(copia.Idiomas_adicionales);
    copia.Desglose_niveles.forEach((nivel: any) => nivel.Aumentos_clase_lanzadora = porId(nivel.Aumentos_clase_lanzadora));
    copia.Prerrequisitos = Object.fromEntries(Object.entries(copia.Prerrequisitos ?? {}).filter(([, items]) => (items as any[]).length > 0));
    return copia;
}

describe('NuevaClaseComponent (Modificar clase: guardar sin cambios)', () => {
    IDA_Y_VUELTA_CLASES.forEach(({ id, nombre, get, cuerpo }) => {
        it(`«${nombre}» (${id}) manda el cuerpo con el que la API devuelve el mismo GET`, () => {
            const editor = crearEditor();
            (editor as any).hidratarDesdeClase(normalizeClase(get));

            const web = ordenado((editor as any).construirPayload());
            const esperado = ordenado(cuerpo);
            expect(Object.keys(web.Prerrequisitos).sort()).toEqual(Object.keys(esperado.Prerrequisitos).sort());
            expect(soloLoDeLaReferencia(web, esperado)).toEqual(esperado);
            expect(editor.isDirty).toBeFalse();
        });
    });

    function cargada(id: number): NuevaClaseComponent {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase(IDA_Y_VUELTA_CLASES.find((item) => item.id === id)!.get));
        return editor;
    }

    it('los prerrequisitos llegan como filas del editor, también la habilidad con extras pedidos', () => {
        const archimago = cargada(15);
        expect(archimago.prerrequisitosSeleccionados).toContain('dote');
        expect(archimago.prerrequisitosConservados).toEqual([]);
        const saber = archimago.prerrequisitosEditor.find((fila) => fila.tipo === 'habilidad' && fila.requiere_extra)!;
        expect(saber.valor).toBe(15);
        expect(saber.extras).toEqual([51]);

        // «Extras pedidos» ofrece los de esa habilidad del catálogo, por nombre.
        archimago.habilidadesBase = [{
            Id_habilidad: saber.id, Nombre: 'Saber', Soporta_extra: true,
            Extras: [{ Id_extra: 51, Extra: 'Arcano' }, { Id_extra: 3, Extra: 'Planos' }],
        } as any];
        expect(archimago.prerrequisitosCatalogContext.getHabilidadExtraOptions!(saber.id))
            .toEqual([{ id: 51, nombre: 'Arcano' }, { id: 3, nombre: 'Planos' }]);

        archimago.prerrequisitosEditor = archimago.prerrequisitosEditor.filter((fila) => fila !== saber);
        expect(archimago.isDirty).toBeTrue();
    });

    it('lo que el editor no puede enseñar se guarda tal cual: una fila incompleta o extras sin «requiere extra»', () => {
        const editor = crearEditor();
        const clase = claseCargada();
        clase.Prerrequisitos = {
            ...clase.Prerrequisitos,
            raza: [{ Id_raza: 0, Frase: 'Raza sin elegir' }],
            rangos_habilidad: [{ Id_habilidad: 32, Rangos: 8, Requiere_extra: 0, Extras: [{ Id_extra: 60, Extra: 'Religión' }], Frase: 'Saber (religión) 8 rangos' }],
        } as any;
        (editor as any).hidratarDesdeClase(clase);

        expect(editor.prerrequisitosConservados.map((c) => [c.clave, c.frase])).toEqual(jasmine.arrayWithExactContents([
            ['raza', 'Raza sin elegir'],
            ['rangos_habilidad', 'Saber (religión) 8 rangos'],
        ]));
        const cuerpo = (editor as any).construirPayload().Prerrequisitos;
        expect(cuerpo.rangos_habilidad).toEqual([clase.Prerrequisitos.rangos_habilidad[0]]);
        expect(cuerpo.raza).toEqual([clase.Prerrequisitos.raza[0]]);

        editor.quitarPrerrequisitoConservado(0);
        expect(editor.isDirty).toBeTrue();
    });

    it('los requisitos que comparte con las dotes y los suyos se cargan sin fallar y vuelven como llegaron', () => {
        const editor = crearEditor();
        const clase = claseCargada();
        const ficha = { Clave: 'rangos_en_otra_habilidad', Valor: 25, Nombre: 'Piruetas', Cantidad: 13, Opcional: 0, Frase: '13 rangos en otra habilidad' };
        clase.Prerrequisitos = {
            ...clase.Prerrequisitos,
            conjuros: [{ Cantidad: 5, Tipo_lanzamiento: null, Nivel_minimo: 5, Cantidad_superior: null, Nivel_superior: null, Escuelas_distintas: true,
                Mismo_descriptor: false, Escuelas: [], Descriptores: [], Dominios: [], Opcional: 0, Frase: 'Lanzar cinco conjuros…' }],
            forma_de_lanzar: [{ Forma: 'espontanea', Tipo: 'arcano', Opcional: 0 }],
            competencia_armas: [{ Id_grupo_arma: 2, Grupo_arma: 'Marciales', Id_grupo_arma2: 3, Grupo_arma2: 'Exóticas', Cantidad: 4, Opcional: 0 }],
            enemigo_predilecto: [{ Id_enemigo: 6, Enemigo: 'Dragones', Opcional: 0 }],
            region: [{ Id_region: 96, Region: 'Zhay', Id_raza: null, Raza: null, Opcional: 0 }],
            conjuro_conocido: [{ Id_conjuro: 9, Conjuro: 'Simulacro', Tipo_lanzamiento: null, En_su_lista: true, Opcional: 0 }],
            rangos_habilidad: [{ Id_habilidad: 45, Habilidad: 'Trepar', Rangos: 4, Requiere_extra: 0, Extras: [], Variante: { Id: 15366, Nombre: 'Primates' }, Opcional: 0 }],
            ficha: [ficha],
        } as any;
        (editor as any).hidratarDesdeClase(clase);
        const cuerpo = (editor as any).construirPayload().Prerrequisitos;
        expect(cuerpo.conjuros).toEqual([jasmine.objectContaining({ Cantidad: 5, Nivel_minimo: 5, Escuelas_distintas: true, Cantidad_superior: null })]);
        expect(cuerpo.forma_de_lanzar).toEqual([{ Forma: 'espontanea', Tipo: 'arcano' }]);
        expect(cuerpo.competencia_armas).toEqual([{ Id_grupo_arma: 2, Id_grupo_arma2: 3, Cantidad: 4 }]);
        expect(cuerpo.enemigo_predilecto[0].Id_enemigo).toBe(6);
        expect(cuerpo.region[0].Id_region).toBe(96);
        expect(cuerpo.conjuro_conocido[0].En_su_lista).toBeTrue();
        expect(cuerpo.rangos_habilidad[0].Variante).toEqual({ Id: 15366 });
        // La cifra de la ficha no tiene editor: su frase, y vuelve tal cual.
        expect(editor.prerrequisitosConservados.map((c) => c.frase)).toEqual(['13 rangos en otra habilidad']);
        expect(cuerpo.ficha).toEqual([ficha]);
        expect(editor.isDirty).toBeFalse();
    });

    it('la variante se elige entre las aptitudes opcionales de la tabla y las que ya nombra un requisito', () => {
        const editor = crearEditor();
        editor.relacionesRows = [
            { tipo: 'especial', id: 1, opcional: 1, busqueda: 'Señor de los osos' }, { tipo: 'especial', id: 2, opcional: 0, busqueda: 'Forma salvaje' },
            { tipo: 'especial', id: 3, opcional: 0, busqueda: 'Senda' }, { tipo: 'dote', id: 4, opcional: 1, busqueda: 'Esquiva' },
        ] as any;
        editor.prerrequisitosEditor = [{ ...getPrerequisiteDefinition('dote').createDefaultRow(), campos: { Variante: 3 } }];
        const variantes = () => editor.prerrequisitosCatalogContext.getCatalogByKey!('variantes');
        expect(variantes()).toEqual([{ id: 3, nombre: 'Senda' }, { id: 1, nombre: 'Señor de los osos' }]);
        expect(variantes()).toBe(variantes());
    });

    it('la CD, el arma de su deidad, los conjuros adicionales y la otra dote que la pida se editan', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase({
            ...JSON.parse(JSON.stringify(claseCargada())), Mod_cd_conjuros: 'Carisma', Competencia_arma_deidad: true,
            Desglose_niveles: [{ Nivel: 1, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' }, Conjuros_diarios_adicionales: 1,
                Dotes: [{ Dote: { Id: 11, Nombre: 'Combate con dos armas' }, Nivel: 1, Otra_si_la_tiene: true, Otra_que_la_pida: true }] }],
        }));
        const cuerpo = () => (editor as any).construirPayload();
        const lee = () => [cuerpo().Mod_cd_conjuros, cuerpo().Competencia_arma_deidad, cuerpo().Desglose_niveles[0].Conjuros_diarios_adicionales,
            cuerpo().Desglose_niveles[0].Dotes[0].Otra_que_la_pida];
        expect(lee()).toEqual(['Carisma', true, 1, true]);
        expect(editor.isDirty).toBeFalse();

        editor.form.patchValue({ mod_cd_conjuros: '' });
        editor.toggleBoolean('competencia_arma_deidad');
        editor.toggleBoolean('conjuros_adicionales');
        // Sin «Si ya la tiene, otra», tampoco la otra que la pida; se manda `false` para que la API la quite.
        const [dote] = editor.getRelacionesNivel(1, 'dote');
        editor.alternarMarcaDeDote(dote, 'Otra_si_la_tiene');
        expect(lee()).toEqual([null, false, 0, false]);
        editor.alternarMarcaDeDote(dote, 'Otra_que_la_pida');
        expect(lee()[3]).toBeFalse();
        editor.alternarMarcaDeDote(dote, 'Otra_si_la_tiene');
        editor.alternarMarcaDeDote(dote, 'Otra_que_la_pida');
        expect(lee()[3]).toBeTrue();
    });

    it('unas salvaciones que piden dos a la vez se guardan las dos (el protosacerdote: Fortaleza +3 y Voluntad +3)', () => {
        const editor = crearEditor();
        const clase = claseCargada();
        clase.Prerrequisitos = { ...clase.Prerrequisitos, salvacion_minimo: [{ Fortaleza: 3, Reflejos: 0, Voluntad: 3, Opcional: 0 }] } as any;
        (editor as any).hidratarDesdeClase(clase);
        expect((editor as any).construirPayload().Prerrequisitos.salvacion_minimo)
            .toEqual([{ Fortaleza: 3, Reflejos: 0, Voluntad: 0 }, { Fortaleza: 0, Reflejos: 0, Voluntad: 3 }]);
        expect(editor.isDirty).toBeFalse();
    });

    it('lo de Magic of Incarnum se enseña sin editar y no va en el cuerpo', () => {
        const encarnado = cargada(405);
        expect(encarnado.moldeadoConservado).not.toBeNull();
        const cuerpo = (encarnado as any).construirPayload();
        expect(cuerpo.Moldeado).toBeUndefined();
        expect(Object.keys(cuerpo.Prerrequisitos)).not.toContain('esencia_minima');
        expect(cargada(7).moldeadoConservado).toBeNull();
    });

    it('las habilidades por alineamiento y los idiomas adicionales se editan', () => {
        const nacido = cargada(406);
        expect(nacido.habilidadesAlineamientoRows.length).toBe(4);
        nacido.quitarHabilidadAlineamiento(0);
        expect((nacido as any).construirPayload().Habilidades.Por_alineamiento.length).toBe(3);
        // Las de cada disciplina no se editan aquí: se conservan.
        const porDisciplina = [{ Id_habilidad: 22, Id_habilidad_custom: null, Habilidad: 'Intimidar', Id_extra: -1, Extra: null, Disciplina: { Id: 3, Nombre: 'Psicocinesis' } }];
        (nacido as any).habilidadesPorDisciplina = porDisciplina;
        expect((nacido as any).construirPayload().Habilidades.Por_disciplina).toEqual(porDisciplina);

        const clerigo = cargada(4);
        expect(clerigo.seleccionados.idiomasAdicionales.size).toBe(3);
        clerigo.toggleSeleccion('idiomasAdicionales', 99, true);
        expect((clerigo as any).construirPayload().Idiomas_adicionales.map((i: any) => i.Id)).toContain(99);
    });

    it('la lista de conjuros, el libro, el divisor y los aumentos de lanzador se editan', () => {
        const psionico = cargada(22);
        const total = psionico.listadoRows.length;
        expect(total).toBeGreaterThan(0);
        psionico.quitarConjuroListado(psionico.listadoRows[0]);
        expect((psionico as any).construirPayload().Conjuros.Listado.length).toBe(total - 1);

        const mago = cargada(418);
        mago.form.patchValue({ libro_por_nivel: 4, nivel_lanzador_divisor: 2 });
        mago.niveles[0].aumentos = [1];
        const conjuros = (mago as any).construirPayload();
        expect(conjuros.Conjuros.Libro.Por_nivel).toBe(4);
        expect(conjuros.Conjuros.Nivel_lanzador_divisor).toBe(2);
        expect(conjuros.Desglose_niveles[0].Aumentos_clase_lanzadora.map((a: any) => a.Id)).toEqual([1]);
        mago.form.patchValue({ libro_conjuros: false });
        expect((mago as any).construirPayload().Conjuros.Libro).toBeNull();
    });

    it('sin clase de origen manda null y el especial nuevo sin extra, el 0', () => {
        const guerrero = cargada(7);
        expect((guerrero as any).construirPayload().Conjuros.Clase_origen).toBeNull();
        guerrero.agregarRelacion('especial');
        const fila = guerrero.relacionesRows[guerrero.relacionesRows.length - 1];
        fila.id = 1;
        fila.busqueda = 'Especial nuevo';
        const especiales = (guerrero as any).construirPayload().Desglose_niveles[0].Especiales;
        const nuevo = especiales[especiales.length - 1];
        expect(nuevo.Id_extra).toBe(0);
        expect(nuevo.Id_especial_requerido).toBe(-1);
        expect(nuevo.Id_dote_requerida).toBe(-1);
    });

    it('el selector de tipos solo ofrece los que escribe la clase', () => {
        const claves = crearEditor().prerrequisitoOpciones.map((opcion) => opcion.key);
        expect(claves).toContain('dote');
        expect(claves).toContain('habilidad');
        expect(claves).toContain('region');
        expect(claves).toContain('conjuros');
        expect(claves).not.toContain('nivel_de_clase');
        expect(claves).not.toContain('criaturas_compatibles');
    });
});

describe('NuevaClaseComponent (las clases de monstruo de Libris Mortis)', () => {
    /** Lo que el cuerpo lleva de una clase de monstruo, tal como lo da el `GET` (el contrato: se puede mandar tal cual). */
    function loDeMonstruo(get: any): any {
        return {
            Progresion_obligatoria: get.Progresion_obligatoria === true,
            Sin_penalizacion_multiclase: get.Sin_penalizacion_multiclase === true,
            Mutacion: get.Mutacion ? { Id: get.Mutacion.Id } : null,
            Desglose_niveles: get.Desglose_niveles.map((nivel: any) => ({
                Nivel: nivel.Nivel,
                Dg: nivel.Dg ?? true,
                Dote: nivel.Dote ?? null,
                Armadura_natural: nivel.Armadura_natural ?? 0,
            })),
        };
    }

    it('«Engendro vampírico» (482, rol_dev): guardar sin tocar nada manda su raza, sus reglas y su tabla como llegaron', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase(CLASE_ENGENDRO_VAMPIRICO_API));

        expect(editor.form.controls.mutacion_id.value).toBe(1009);
        expect(editor.tablaPropia).toBeTrue();
        const web = (editor as any).construirPayload();
        const esperado = loDeMonstruo(CLASE_ENGENDRO_VAMPIRICO_API);
        expect(soloLoDeLaReferencia(web, esperado)).toEqual(esperado);
        // DG 1/3/5/7, dotes a 1.º y 6.º, armadura natural 0 1 1 2 2 2 3 3 (Libris Mortis, tabla 2-3).
        expect(web.Desglose_niveles.filter((n: any) => n.Dg).map((n: any) => n.Nivel)).toEqual([1, 3, 5, 7]);
        expect(web.Desglose_niveles.filter((n: any) => n.Dote).map((n: any) => n.Nivel)).toEqual([1, 6]);
        expect(web.Desglose_niveles.map((n: any) => n.Armadura_natural)).toEqual([0, 1, 1, 2, 2, 2, 3, 3]);
        expect(editor.isDirty).toBeFalse();
    });

    it('las clases de siempre mandan lo que da su lectura: sin raza, sin las reglas y sin tabla', () => {
        IDA_Y_VUELTA_CLASES.forEach(({ nombre, get }) => {
            const editor = crearEditor();
            const clase = normalizeClase(get);
            (editor as any).hidratarDesdeClase(clase);
            const web = (editor as any).construirPayload();
            expect(editor.tablaPropia).withContext(nombre).toBeFalse();
            expect(soloLoDeLaReferencia(web, loDeMonstruo(clase))).withContext(nombre).toEqual(loDeMonstruo(clase));
            expect(web.Mutacion).withContext(nombre).toBeNull();
            expect(web.Desglose_niveles.every((n: any) => n.Dg === true && n.Dote === null && n.Armadura_natural === 0))
                .withContext(nombre).toBeTrue();
        });
    });

    it('el alta sin tocar nada: ninguna raza, ninguna regla y sin tabla', () => {
        const editor = crearEditor();
        editor.modo = 'crear';
        const web = (editor as any).construirPayload();
        expect(web.Mutacion).toBeNull();
        expect(web.Progresion_obligatoria).toBeFalse();
        expect(web.Sin_penalizacion_multiclase).toBeFalse();
        expect(web.Desglose_niveles.length).toBe(20);
        expect(web.Desglose_niveles.every((n: any) => n.Dg === true && n.Dote === null && n.Armadura_natural === 0)).toBeTrue();
    });

    it('con «Tabla propia» manda la del formulario; los niveles nuevos siguen con la armadura natural del anterior', () => {
        const editor = crearEditor();
        editor.modo = 'crear';
        editor.form.patchValue({ nivel_max_claseo: 3, progresion_obligatoria: true, sin_penalizacion_multiclase: true });
        (editor as any).sincronizarNiveles();
        editor.toggleBoolean('tabla_propia');
        editor.niveles[0].dote = true;
        editor.niveles[1].dg = false;
        editor.niveles[1].armadura_natural = 2;
        editor.niveles[2].armadura_natural = 2;
        editor.form.patchValue({ nivel_max_claseo: 4 });
        editor.tiposDadoCatalogo = [{ Id: 5, Nombre: 'D12' } as any];
        editor.form.patchValue({ tipo_dado: 5 });

        const web = (editor as any).construirPayload();
        expect(web.Progresion_obligatoria).toBeTrue();
        expect(web.Sin_penalizacion_multiclase).toBeTrue();
        expect(web.Desglose_niveles.map((n: any) => [n.Nivel, n.Dg, n.Dote, n.Armadura_natural])).toEqual([
            [1, true, true, 0], [2, false, false, 2], [3, true, false, 2], [4, true, false, 2],
        ]);
        expect([1, 2, 3, 4].map((nivel) => editor.dgsAcumulados(nivel))).toEqual(['1d12', '1d12', '2d12', '3d12']);

        // Sin «Tabla propia», lo de siempre: la clase queda sin tabla.
        editor.toggleBoolean('tabla_propia');
        expect((editor as any).construirPayload().Desglose_niveles
            .every((n: any) => n.Dg === true && n.Dote === null && n.Armadura_natural === 0)).toBeTrue();
    });

    it('la raza sale de las de la caché que no lleva otra clase; al modificar, la suya sigue', () => {
        const editor = crearEditor();
        editor.idClase = 482;
        editor.razasConClase = [
            { Id: 1009, Nombre: 'Engendro vampírico', Mutada: true },
            { Id: 1005, Nombre: 'Mohrg', Mutada: true },
            { Id: 900, Nombre: 'Prole de Bahamut', Mutada: true },
        ] as any;
        editor.clasesCatalogo = [
            { Id: 482, Nombre: 'Engendro vampírico', Mutacion: { Id: 1009, Nombre: 'Engendro vampírico' } },
            { Id: 483, Nombre: 'Mohrg', Mutacion: { Id: 1005, Nombre: 'Mohrg' } },
            { Id: 1, Nombre: 'Guerrero', Mutacion: null },
        ] as any;
        (editor as any).actualizarOpcionesMutacion();
        expect(editor.opcionesMutacion).toEqual([{ id: 1009, nombre: 'Engendro vampírico' }, { id: 900, nombre: 'Prole de Bahamut' }]);

        editor.seleccionarMutacion(900);
        expect(editor.form.controls.mutacion_id.value).toBe(900);
        expect((editor as any).construirPayload().Mutacion).toEqual({ Id: 900, Nombre: 'Prole de Bahamut' });
        editor.quitarMutacion();
        expect((editor as any).construirPayload().Mutacion).toBeNull();

        // Una nueva no puede llevar la de ninguna otra clase.
        editor.modo = 'crear';
        (editor as any).actualizarOpcionesMutacion();
        expect(editor.opcionesMutacion.map((opcion) => opcion.id)).toEqual([900]);
    });

    it('los cuatro errores de la API van a su campo y a su paso', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase(CLASE_ENGENDRO_VAMPIRICO_API));

        [
            new ProfileApiError('La raza que lleva la clase no puede tener DG raciales ni ajuste de nivel: los da la clase.', 'raza_con_dg_o_ajuste', 400, 'Mutacion.Id'),
            new ProfileApiError('Esa raza ya es la de otra clase («Mohrg»).', 'mutacion_de_otra_clase', 409, 'Mutacion.Id'),
        ].forEach((error) => {
            editor.errores.limpiar();
            editor.pasoActual = 3;
            editor.errores.mostrar(error, 'No se ha podido actualizar la clase.');
            expect(editor.pasoActual).toBe(0);
            expect(editor.errores.global).toBe(error.message);
            expect(editor.errores.mensajeDe('Mutacion.Id')).toBe(error.message);
            expect(editor.form.controls.mutacion_id.getError('api')).toBe(error.message);
        });
        // Al elegir otra raza, el error se va.
        editor.opcionesMutacion = [{ id: 1005, nombre: 'Mohrg' }];
        editor.seleccionarMutacion(1005);
        editor.errores.seguirCambios();
        expect(editor.errores.mensajeDe('Mutacion.Id')).toBeNull();
        expect(editor.form.controls.mutacion_id.hasError('api')).toBeFalse();

        [
            new ProfileApiError('La tabla de DG, dotes y armadura natural de la clase lleva todos sus niveles, del 1 al 8.',
                'tabla_de_niveles_incompleta', 400, 'Desglose_niveles'),
            new ProfileApiError('El 1.er nivel de la clase da un DG.', 'tabla_de_niveles_no_valida', 400, 'Desglose_niveles'),
        ].forEach((error) => {
            editor.errores.limpiar();
            editor.pasoActual = 0;
            editor.errores.mostrar(error, 'No se ha podido actualizar la clase.');
            expect(editor.pasoActual).toBe(1);
            expect(editor.errorTablaDeNiveles).toBe(error.message);
        });
    });

    it('una clase por pasos: guardar sin tocar nada manda sus niveles de personaje; sin tabla propia, ninguno', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase(CLASE_DROW_API));
        const manda = () => (editor as any).construirPayload().Desglose_niveles.map((n: any) => [n.Dg, n.Dote, n.Nivel_personaje]);
        expect(manda()).toEqual([[false, false, 2], [false, false, 4]]);
        expect(editor.isDirty).toBeFalse();
        editor.niveles[1].nivel_personaje = 5;
        expect(editor.isDirty).toBeTrue();
        editor.toggleBoolean('tabla_propia');
        expect(manda()).toEqual([[true, null, null], [true, null, null]]);
    });

    it('la tabla de una clase por pasos: todos sus niveles, desde el 2.º y subiendo, con raza; el 1.º puede no dar DG', () => {
        const fallo = (pasos: Array<number | null>, conRaza = true) => falloDeTablaDeNiveles(
            pasos.map((nivel_personaje, i) => ({ nivel: i + 1, dg: false, dote: false, armadura_natural: 0, nivel_personaje })), pasos.length, conRaza);
        expect(fallo([2, 21])).toContain('del 2.º al 20.º');
        const frase = 'En una clase por pasos, cada nivel dice en qué nivel de personaje se toma: del 2.º al 20.º y siempre subiendo.';
        expect(fallo([2, 4])).toBeNull();
        expect([[1, 2], [2, null], [4, 4], [4, 2], [0, 2]].map((pasos) => fallo(pasos))).toEqual([frase, frase, frase, frase, frase]);
        expect(fallo([2, 4], false)).toBe('Una clase por pasos lleva la raza cuya progresión da.');
        expect(fallo([null, null])).toBe('El 1.er nivel de la clase da un DG.');
    });

    it('antes de mandar dice lo mismo que la API de una tabla que no vale, y no guarda', async () => {
        expect(falloDeTablaDeNiveles([{ nivel: 1, dg: true, dote: true, armadura_natural: 0 }], 2, true))
            .toBe('La tabla de DG, dotes y armadura natural de la clase lleva todos sus niveles, del 1 al 2.');
        expect(falloDeTablaDeNiveles([{ nivel: 1, dg: false, dote: true, armadura_natural: 0 }], 1, true)).toBe('El 1.er nivel de la clase da un DG.');
        expect(falloDeTablaDeNiveles([
            { nivel: 1, dg: true, dote: true, armadura_natural: 2 }, { nivel: 2, dg: false, dote: false, armadura_natural: 1 },
        ], 2, true)).toBe('La armadura natural de la tabla es el total a cada nivel: no puede bajar (nivel 2).');
        expect(falloDeTablaDeNiveles([
            { nivel: 1, dg: true, dote: true, armadura_natural: 0 }, { nivel: 2, dg: false, dote: false, armadura_natural: 1 },
        ], 2, true)).toBeNull();

        const editor = crearEditor();
        const claseSvc = { actualizarClase: jasmine.createSpy('actualizarClase') };
        (editor as any).claseSvc = claseSvc;
        editor.idClase = 482;
        (editor as any).hidratarDesdeClase(normalizeClase(CLASE_ENGENDRO_VAMPIRICO_API));
        editor.puedeActualizar = true;
        editor.niveles[0].dg = false;
        editor.pasoActual = 0;

        await editor.guardarClase();

        expect(claseSvc.actualizarClase).not.toHaveBeenCalled();
        expect(editor.pasoActual).toBe(1);
        expect(editor.errorTablaDeNiveles).toBe('El 1.er nivel de la clase da un DG.');
    });
});

describe('NuevaClaseComponent (la ex clase: lo que pierde al dejar de cumplir su alineamiento)', () => {
    function paladinCargado(): NuevaClaseComponent {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase({
            Id: 6, Nombre: 'Paladín de prueba', Nivel_max_claseo: 2,
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 42 },
            Ataque_base: { Id: 1 }, Salvaciones: { Fortaleza: { Id: 1 }, Reflejos: { Id: 2 }, Voluntad: { Id: 2 } },
            Desglose_niveles: [
                { Nivel: 1, Especiales: [{ Especial: { Id: 30, Nombre: 'Castigar al mal' } }, { Especial: { Id: 31, Nombre: 'Aura de bien' } }] },
                { Nivel: 2, Especiales: [{ Especial: { Id: 30, Nombre: 'Castigar al mal' } }, { Especial: { Id: 32, Nombre: 'Gracia divina' } }] },
            ],
            Ex: { Pierde_magia: true, Requiere_expiacion: true, Especiales: [{ Id: 30, Nombre: 'Castigar al mal' }] },
        }));
        return editor;
    }

    it('al editar, guardar sin tocar nada manda su Ex como llegó, y ofrece las aptitudes de la clase sin repetir', () => {
        const editor = paladinCargado();
        expect(editor.aptitudesDeLaClase.map((item) => item.Nombre)).toEqual(['Aura de bien', 'Castigar al mal', 'Gracia divina']);
        expect((editor as any).construirPayload().Ex).toEqual({
            Pierde_magia: true, Requiere_expiacion: true, Especiales: [{ Id: 30, Nombre: 'Castigar al mal' }],
            Caida_sin_vuelta: false, Especiales_caida: [],
        });
        expect(editor.isDirty).toBeFalse();
    });

    it('da la misma lista de aptitudes mientras no cambian sus filas (una nueva en cada pasada congelaba el editor)', () => {
        const editor = paladinCargado();
        const primera = editor.aptitudesDeLaClase;
        expect(editor.aptitudesDeLaClase).toBe(primera);
        const fila = editor.relacionesRows.find((row) => row.tipo === 'especial' && Number(row.id) === 32)!;
        fila.nivel = 3;
        expect(editor.aptitudesDeLaClase).not.toBe(primera);
        expect(editor.aptitudesDeLaClase.map((item) => item.Nombre)).toEqual(['Aura de bien', 'Castigar al mal']);
    });

    it('se editan las dos marcas y las aptitudes que pierde; una aptitud que la clase ya no da no se manda', () => {
        const editor = paladinCargado();
        editor.toggleBoolean('ex_pierde_magia');
        editor.toggleExEspecial(32);
        editor.toggleExEspecial(30);
        expect(editor.isDirty).toBeTrue();
        expect((editor as any).construirPayload().Ex).toEqual({
            Pierde_magia: false, Requiere_expiacion: true, Especiales: [{ Id: 32, Nombre: 'Gracia divina' }],
            Caida_sin_vuelta: false, Especiales_caida: [],
        });
        editor.quitarRelacion(editor.relacionesRows.findIndex((row) => row.id === 32));
        expect((editor as any).construirPayload().Ex.Especiales).toEqual([]);
    });

    it('la caída por su conducta: sin vuelta y lo que pierde al caer, cargados y editados (B18 (8))', () => {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase({
            Id: 7, Nombre: 'Caballero de prueba', Nivel_max_claseo: 1,
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 26 },
            Ataque_base: { Id: 1 }, Salvaciones: { Fortaleza: { Id: 1 }, Reflejos: { Id: 2 }, Voluntad: { Id: 2 } },
            Desglose_niveles: [{ Nivel: 1, Especiales: [{ Especial: { Id: 40, Nombre: 'Luz radiante' } }, { Especial: { Id: 41, Nombre: 'Desafío' } }] }],
            Ex: { Pierde_magia: false, Requiere_expiacion: false, Especiales: [], Caida_sin_vuelta: true, Especiales_caida: [{ Id: 40, Nombre: 'Luz radiante' }] },
        }));
        expect(editor.form.controls.ex_caida_sin_vuelta.value).toBeTrue();
        expect((editor as any).construirPayload().Ex).toEqual({
            Pierde_magia: false, Requiere_expiacion: false, Especiales: [],
            Caida_sin_vuelta: true, Especiales_caida: [{ Id: 40, Nombre: 'Luz radiante' }],
        });
        editor.toggleBoolean('ex_caida_sin_vuelta');
        editor.toggleExEspecial(41, true);
        editor.toggleExEspecial(40, true);
        const ex = (editor as any).construirPayload().Ex;
        expect([ex.Caida_sin_vuelta, ex.Especiales_caida, ex.Especiales]).toEqual([false, [{ Id: 41, Nombre: 'Desafío' }], []]);
        expect(CAMPOS_CLASE['Ex.Caida_sin_vuelta'].control).toBe('ex_caida_sin_vuelta');
    });

    it('al crear no pierde nada; el error de la API va a su paso', () => {
        const editor = crearEditor();
        editor.modo = 'crear';
        expect((editor as any).construirPayload().Ex).toEqual({
            Pierde_magia: false, Requiere_expiacion: false, Especiales: [], Caida_sin_vuelta: false, Especiales_caida: [],
        });
        expect(CAMPOS_CLASE['Ex'].paso).toBe(CAMPOS_CLASE['Desglose_niveles.Especiales'].paso);
    });
});

describe('NuevaClaseComponent (según sus niveles en una ex clase; tanda 8f)', () => {
    function guardiaCargado(): NuevaClaseComponent {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase({
            Id: 34, Nombre: 'Guardia negro de prueba', Nivel_max_claseo: 10,
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 188 },
            Ataque_base: { Id: 1 }, Salvaciones: { Fortaleza: { Id: 1 }, Reflejos: { Id: 2 }, Voluntad: { Id: 2 } },
            Segun_ex_clase: [{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 1, Nivel: 5, Especial: { Id: 78, Nombre: 'Ataque furtivo' }, Extra: { Id: 1, Nombre: '1d6' } }],
            Recupera_ex_clase: [{ Clase_ex: { Id: 299, Nombre: 'Samurái' }, Nivel_ex: 6, Nivel: 1, Especial: { Id: 90, Nombre: 'Mirada insostenible' } }],
            Intercambio_ex_clase: [{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 11 }],
        }));
        return editor;
    }

    it('al editar, guardar sin tocar nada manda las tres listas como llegaron, aunque no hayan llegado los catálogos', () => {
        const editor = guardiaCargado();
        expect(editor.filasExClase.map((fila) => fila.tipo)).toEqual(['da', 'recupera', 'cambia']);
        const cuerpo = (editor as any).construirPayload();
        expect(cuerpo.Segun_ex_clase).toEqual([{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 1, Nivel: 5, Especial: { Id: 78, Nombre: 'Ataque furtivo' }, Extra: { Id: 1, Nombre: '1d6' } }]);
        expect(cuerpo.Recupera_ex_clase).toEqual([{ Clase_ex: { Id: 299, Nombre: 'Samurái' }, Nivel_ex: 6, Nivel: 1, Especial: { Id: 90, Nombre: 'Mirada insostenible' } }]);
        expect(cuerpo.Intercambio_ex_clase).toEqual([{ Clase_ex: { Id: 11, Nombre: 'Paladín' }, Nivel_ex: 11 }]);
    });

    it('se añaden, se cambian (los niveles de 1 a 40) y se quitan; una fila sin clase o sin aptitud no se manda', () => {
        const editor = guardiaCargado();
        editor.anadirFilaExClase('recupera');
        expect((editor as any).construirPayload().Recupera_ex_clase.length).toBe(1);
        const nueva = editor.filasExClase[editor.filasExClase.length - 1];
        editor.cambiarFilaExClase(nueva, 'idClaseEx', 299);
        editor.cambiarFilaExClase(editor.filasExClase[editor.filasExClase.length - 1], 'idEspecial', 91);
        editor.cambiarFilaExClase(editor.filasExClase[editor.filasExClase.length - 1], 'nivelEx', 99);
        const recupera = (editor as any).construirPayload().Recupera_ex_clase;
        expect(recupera.length).toBe(2);
        expect(recupera[1]).toEqual(jasmine.objectContaining({ Nivel_ex: 40, Especial: jasmine.objectContaining({ Id: 91 }) }));
        editor.anadirFilaExClase('cambia');
        expect(editor.filasExClase[editor.filasExClase.length - 1].nivelEx).toBe(11);
        editor.quitarFilaExClase(editor.filasExClase[0].uid);
        expect((editor as any).construirPayload().Segun_ex_clase).toEqual([]);
        expect((editor as any).construirPayload().Intercambio_ex_clase.length).toBe(1);
    });

    it('la aptitud que recupera solo se elige entre las que pierde su ex clase (C6 de la revisión de la 8f)', () => {
        const editor = guardiaCargado();
        editor.opcionesEspeciales = [{ id: 89, nombre: 'Castigo kiai' }, { id: 90, nombre: 'Mirada insostenible' }, { id: 95, nombre: 'Furia' }];
        editor.clasesCatalogo = [{ Id: 299, Nombre: 'Samurái', Ex: { Especiales: [{ Id: 89, Nombre: 'Castigo kiai' }, { Id: 90, Nombre: 'Mirada insostenible' }] } } as any];
        const fila = editor.filasExClase.find((f) => f.tipo === 'recupera')!;
        expect(editor.opcionesQueRecupera(fila).map((o) => o.id)).toEqual([89, 90]);
        // La misma lista mientras no cambie nada (el buscador no reinicia lo que se escribe).
        expect(editor.opcionesQueRecupera(fila)).toBe(editor.opcionesQueRecupera(fila));
        editor.anadirFilaExClase('recupera');
        expect(editor.opcionesQueRecupera(editor.filasExClase[editor.filasExClase.length - 1])).toEqual([]);
    });

    it('un intercambio de niveles con una ex clase de otro dado de golpe u otros puntos de habilidad no vale (C5)', async () => {
        const editor = guardiaCargado();
        editor.form.patchValue({ tipo_dado: 4, puntos_habilidad_id: 1 });
        editor.clasesCatalogo = [{ Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 4 }, Puntos_habilidad: { Id: 1, Valor: 2 } } as any];
        expect(editor.falloParejasDeIntercambio).toBeNull();
        editor.clasesCatalogo = [{ Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 2 }, Puntos_habilidad: { Id: 1, Valor: 2 } } as any];
        expect(editor.falloParejasDeIntercambio).toContain('«Paladín» tiene otro dado de golpe');
        editor.clasesCatalogo = [{ Id: 11, Nombre: 'Paladín', Tipo_dado: { Id: 4 }, Puntos_habilidad: { Id: 3, Valor: 6 } } as any];
        expect(editor.falloParejasDeIntercambio).toContain('puntos de habilidad');
        // Las filas que no son de intercambio no se miran.
        editor.quitarFilaExClase(editor.filasExClase[2].uid);
        expect(editor.falloParejasDeIntercambio).toBeNull();
    });
});

describe('NuevaClaseComponent (las clases que no cierran una restringida y el mismo alineamiento que su deidad)', () => {
    function cargada(extra: Record<string, any>): NuevaClaseComponent {
        const editor = crearEditor();
        (editor as any).hidratarDesdeClase(normalizeClase({
            Id: 11, Nombre: 'Paladín de prueba', Nivel_max_claseo: 1,
            Manual: { Id: 1, Nombre: 'Manual', Pagina: 52 },
            Ataque_base: { Id: 1 }, Salvaciones: { Fortaleza: { Id: 1 }, Reflejos: { Id: 2 }, Voluntad: { Id: 2 } },
            Desglose_niveles: [{ Nivel: 1 }],
            ...extra,
        }));
        return editor;
    }

    it('guardar conserva el enemigo predilecto fijo y el arma de la deidad de cada fila, y otra aptitud los pierde', () => {
        const editor = cargada({
            Desglose_niveles: [{
                Nivel: 1,
                Especiales: [{ Especial: { Id: 38, Nombre: 'Enemigo predilecto' }, Nivel: 1, Id_extra: 0, Extra: 'Nada', Id_enemigo_predilecto_fijo: 18 }],
                Dotes: [{ Dote: { Id: 5, Nombre: 'Soltura con un arma' }, Nivel: 1, Id_extra: -1, Extra: 'No aplica', Extra_arma_deidad: true }],
            }],
        });
        const nivel = (editor as any).construirPayload().Desglose_niveles[0];
        expect(nivel.Especiales[0].Id_enemigo_predilecto_fijo).toBe(18);
        expect(nivel.Dotes[0].Extra_arma_deidad).toBeTrue();
        const fila = editor.relacionesRows.find((row) => row.tipo === 'especial')!;
        (editor as any).especiales = [{ Id: 38, Nombre: 'Enemigo predilecto' }, { Id: 39, Nombre: 'Otro' }];
        editor.seleccionarRelacion(fila, 39);
        expect((editor as any).construirPayload().Desglose_niveles[0].Especiales[0].Id_enemigo_predilecto_fijo).toBeUndefined();
    });

    it('guardar conserva la clase como la que cuentan los niveles de la fila (el ojo de Gruumsh; tanda 8b)', () => {
        const editor = cargada({
            Desglose_niveles: [{
                Nivel: 1,
                Especiales: [{ Especial: { Id: 3, Nombre: 'Furia' }, Nivel: 1, Id_extra: 0, Extra: 'Nada', Cuenta_como_clase: { Id: 2, Nombre: 'Bárbaro' } }],
            }],
        });
        expect((editor as any).construirPayload().Desglose_niveles[0].Especiales[0].Cuenta_como_clase).toEqual({ Id: 2, Nombre: 'Bárbaro' });
    });

    it('guardar conserva el «Elegir» (0) de una dote, el 0 de la del arma de la deidad y el sin extra (-1)', () => {
        const editor = cargada({
            Desglose_niveles: [{
                Nivel: 1,
                Dotes: [
                    { Dote: { Id: 6, Nombre: 'Soltura con una habilidad' }, Nivel: 1, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir' },
                    { Dote: { Id: 5, Nombre: 'Soltura con un arma' }, Nivel: 1, Id_extra: null, Extra: null, Extra_arma_deidad: true },
                    { Dote: { Id: 7, Nombre: 'Alerta' }, Nivel: 1, Id_extra: null, Extra: null },
                ],
            }],
        });
        const dotes = (editor as any).construirPayload().Desglose_niveles[0].Dotes;
        expect(dotes.map((d: any) => d.Id_extra)).toEqual([0, 0, -1]);
    });

    it('guardar sin tocar nada manda sus compatibles y su marca como llegaron', () => {
        const editor = cargada({
            Multiclase_restringida: true, Alineamiento_deidad: true, Alineamiento_deidad_igual: true,
            Clases_multiclase_compatibles: [{ Id: 189, Nombre: 'Hospitalario' }, { Id: 226, Nombre: 'Kensai' }],
        });
        const cuerpo = (editor as any).construirPayload();
        // La condición, tal como llegó (sin ella, `null`).
        expect(cuerpo.Clases_multiclase_compatibles).toEqual([{ Id: 189, Nombre: 'Hospitalario', Condicion: null }, { Id: 226, Nombre: 'Kensai', Condicion: null }]);
        expect(cuerpo.Alineamiento_deidad_igual).toBeTrue();
        expect(editor.isDirty).toBeFalse();
    });

    it('se añaden y se quitan; sin la restricción no se manda ninguna, y sin la regla de la deidad tampoco la marca', () => {
        const editor = cargada({ Multiclase_restringida: true, Alineamiento_deidad: true });
        editor.idClase = 11;
        (editor as any).clasesCatalogo = [{ Id: 11, Nombre: 'Paladín de prueba' }, { Id: 189, Nombre: 'Hospitalario' }, { Id: 226, Nombre: 'Kensai' }];
        expect(editor.opcionesCompatibles.map((o) => o.id)).toEqual([189, 226]);
        editor.anadirCompatible(226);
        editor.anadirCompatible(189);
        expect(editor.opcionesCompatibles).toEqual([]);
        expect((editor as any).construirPayload().Clases_multiclase_compatibles.map((c: any) => c.Id)).toEqual([189, 226]);
        editor.quitarCompatible(189);
        expect((editor as any).construirPayload().Clases_multiclase_compatibles.map((c: any) => c.Id)).toEqual([226]);
        editor.toggleBoolean('alineamiento_deidad_igual');
        expect((editor as any).construirPayload().Alineamiento_deidad_igual).toBeTrue();
        editor.toggleBoolean('alineamiento_deidad');
        expect((editor as any).construirPayload().Alineamiento_deidad_igual).toBeFalse();
        editor.toggleBoolean('alineamiento_deidad_igual');
        expect(editor.form.controls.alineamiento_deidad_igual.value).toBeFalse();
        editor.toggleBoolean('multiclase_restringida');
        expect((editor as any).construirPayload().Clases_multiclase_compatibles).toEqual([]);
    });

    it('edita la condición de una compatible y las familias de lanzadores (el pícaro del paladín inquisidor, el monje puño iluminado)', () => {
        const editor = cargada({
            Multiclase_restringida: true,
            Clases_multiclase_compatibles: [{ Id: 12, Nombre: 'Pícaro' }],
        });
        editor.idClase = 11;
        (editor as any).clasesCatalogo = [{ Id: 11, Nombre: 'Paladín de prueba' }, { Id: 12, Nombre: 'Pícaro' },
            { Id: 239, Nombre: 'Puño iluminado' }, { Id: 364, Nombre: 'Inquisidor azote de sombras' }];
        expect(editor.opcionesCondicion.map((o) => o.id)).not.toContain(11);
        editor.condicionDeCompatible({ Id: 12 }, 364);
        expect((editor as any).construirPayload().Clases_multiclase_compatibles)
            .toEqual([{ Id: 12, Nombre: 'Pícaro', Condicion: { Id: 364, Nombre: 'Inquisidor azote de sombras' } }]);
        expect(editor.isDirty).toBeTrue();
        editor.condicionDeCompatible({ Id: 12 }, 0);
        expect((editor as any).construirPayload().Clases_multiclase_compatibles[0].Condicion).toBeNull();

        editor.anadirFamilia();
        editor.condicionDeFamilia(0, 239);
        expect((editor as any).construirPayload().Clases_multiclase_lanzadoras)
            .toEqual([{ Arcanos: true, Divinos: false, Condicion: { Id: 239, Nombre: 'Puño iluminado' } }]);
        // Una familia no se queda sin arcanos ni divinos.
        editor.alternarFamilia(0, 'Arcanos');
        expect((editor as any).construirPayload().Clases_multiclase_lanzadoras[0]).toEqual(jasmine.objectContaining({ Arcanos: false, Divinos: true }));
        editor.quitarFamilia(0);
        expect((editor as any).construirPayload().Clases_multiclase_lanzadoras).toEqual([]);
    });

    it('los errores de la API van a su paso', () => {
        expect(CAMPOS_CLASE['Clases_multiclase_compatibles'].paso).toBe(0);
        expect(CAMPOS_CLASE['Clases_multiclase_lanzadoras'].paso).toBe(0);
        expect(CAMPOS_CLASE['Alineamiento_deidad_igual'].control).toBe('alineamiento_deidad_igual');
    });
});
