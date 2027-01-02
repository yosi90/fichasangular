import {
    PrerequisiteCatalogContext,
    PrerequisiteCatalogItem,
    PrerequisiteRowModel,
} from './prerrequisito-editor.models';
import { registrarTiposPrerrequisito } from 'src/app/services/utils/prerrequisito-frase';
import { filaDeLectura } from './prerrequisito-lectura';
import {
    TIPOS_PRERREQUISITO_SOLO_PLANTILLA, buildPrerequisitePayload, camposDelEditor, claveDeMutacion, esTipoDeMutacion, getPrerequisiteDefinition,
    getPrerequisiteTypeOptions, registrarTiposDeMutacion, tipoDeMutacion, updatePrerequisiteRow,
} from './prerrequisito-editor.registry';

describe('prerrequisito-editor.registry', () => {
    const catalogosPorTipo = new Map<string, PrerequisiteCatalogItem[]>([
        ['dote', [{ id: 1, nombre: 'Ataque poderoso' }]],
        ['clase_especial', [{ id: 8, nombre: 'Musica de bardo' }]],
        ['habilidad', [{ id: 7, nombre: 'Acrobacias' }]],
    ]);

    const context: PrerequisiteCatalogContext = {
        getCatalog: (type) => catalogosPorTipo.get(type) ?? [],
        getCatalogName: (type, id) => (catalogosPorTipo.get(type) ?? []).find((item) => item.id === id)?.nombre ?? '',
        getDoteExtraOptions: () => [{ id: 101, nombre: 'Espada larga' }],
        dotePermiteExtra: (idDote) => idDote === 1,
        getGlobalExtraOptions: () => [{ id: 55, nombre: 'Planos' }],
        habilidadPermiteExtra: (idHabilidad) => idHabilidad === 7,
        especialPermiteExtra: (idEspecial) => idEspecial === 8,
    };

    function row(partial: Partial<PrerequisiteRowModel>): PrerequisiteRowModel {
        return {
            uid: 'pre',
            tipo: 'dote',
            id: 0,
            valor: 1,
            opcional: 0,
            id_extra: null,
            repetido: 1,
            requiere_extra: false,
            salvacion_tipo: 'fortaleza',
            ...partial,
        };
    }

    describe('los campos propios de un tipo (`fields`)', () => {
        const deClase: PrerequisiteCatalogContext = { ...context, admiteCamposDeClase: () => true };
        const vuelta = (tipo: PrerequisiteRowModel['tipo'], item: Record<string, any>, en = deClase) =>
            getPrerequisiteDefinition(tipo).toPayload(filaDeLectura(tipo, item as any, 'u'), en);

        it('se leen y se mandan con la misma clave: lo que da la API vuelve igual', () => {
            const conjuros = {
                Cantidad: 5, Tipo_lanzamiento: null, Nivel_minimo: 5, Cantidad_superior: 1, Nivel_superior: 7, Escuelas_distintas: true,
                Mismo_descriptor: false, Escuelas: [{ Id: 2, Nombre: 'Adivinación' }], Descriptores: [], Dominios: [],
            };
            expect(vuelta('conjuros', { ...conjuros, Opcional: 3, Frase: 'x' })).toEqual({ ...conjuros, Escuelas: [{ Id: 2 }], Opcional: 3 });
            expect(vuelta('competencia_armas', { Id_grupo_arma: 2, Id_grupo_arma2: 3, Cantidad: 4 })).toEqual({ Id_grupo_arma: 2, Id_grupo_arma2: 3, Cantidad: 4 });
            expect(vuelta('forma_de_lanzar', { Forma: 'espontanea', Tipo: 'arcano' })).toEqual({ Forma: 'espontanea', Tipo: 'arcano' });
            expect(vuelta('lanzar_nivel_maximo', { Tipo: 'psionico', Opcional: 0, Frase: 'x' })).toEqual({ Tipo: 'psionico' });
            expect(vuelta('enemigo_predilecto', { Id_enemigo: 6 })).toEqual(jasmine.objectContaining({ Id_enemigo: 6 }));
            expect(vuelta('tipo_dote', { Id_tipo_dote: 3, Id_tipo_dote2: 5, Cantidad: 3 })).toEqual(jasmine.objectContaining({ Id_tipo: 3, Id_tipo_dote2: 5, Cantidad: 3 }));
            expect(vuelta('poder_seleccionar_companero', { Condicion: 'montable' })).toEqual(jasmine.objectContaining({ Condicion: 'montable' }));
            expect(vuelta('poder_seleccionar_companero', { Condicion: null })).toEqual(jasmine.objectContaining({ Condicion: null }));
        });

        it('la variante y «en su lista», solo en las clases', () => {
            const habilidad = { Id_habilidad: 7, Cantidad: 4, Variante: { Id: 15366, Nombre: 'Señor de los primates' } };
            expect(vuelta('habilidad', habilidad)!['Variante']).toEqual({ Id: 15366 });
            expect(vuelta('dote', { Id_dote_prerrequisito: 1, Variante: null })!['Variante']).toBeNull();
            expect(vuelta('conjuro_conocido', { Id_conjuro: 9, En_su_lista: true })!['En_su_lista']).toBeTrue();
            expect(Object.keys(vuelta('habilidad', habilidad, context)!)).not.toContain('Variante');
            expect(camposDelEditor(getPrerequisiteDefinition('dote').fields, context)).toEqual([]);
        });

        it('una fila nueva no está completa hasta elegir lo que pide, y «de ellos» lleva las dos cifras', () => {
            const completa = (tipo: PrerequisiteRowModel['tipo'], campos: Record<string, any>) => {
                const definicion = getPrerequisiteDefinition(tipo);
                const fila = definicion.createDefaultRow();
                return definicion.isComplete({ ...fila, campos: { ...fila.campos, ...campos } });
            };
            expect(completa('forma_de_lanzar', {})).toBeFalse();
            expect(completa('forma_de_lanzar', { Forma: 'preparada' })).toBeTrue();
            expect(completa('lanzar_nivel_maximo', {})).toBeTrue();
            expect(completa('lanzar_nivel_maximo', { Tipo: null })).toBeFalse();
            expect(completa('competencia_armas', {})).toBeFalse();
            expect(completa('competencia_armas', { Id_grupo_arma: 2 })).toBeTrue();
            expect(completa('conjuros', {})).toBeTrue();
            expect(completa('conjuros', { Cantidad: 0 })).toBeFalse();
            expect(completa('conjuros', { Nivel_minimo: 10 })).toBeFalse();
            expect(completa('conjuros', { Cantidad: 5, Cantidad_superior: 1 })).toBeFalse();
            expect(completa('conjuros', { Cantidad: 5, Cantidad_superior: 6, Nivel_superior: 7 })).toBeFalse();
            expect(completa('conjuros', { Cantidad: 5, Cantidad_superior: 1, Nivel_superior: 7 })).toBeTrue();
            expect(completa('conjuros', { Mismo_descriptor: true })).toBeFalse();
            expect(completa('conjuros', { Mismo_descriptor: true, Descriptores: [16] })).toBeTrue();
        });
    });

    it('serializa dote con repetido e id_extra', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'dote', id: 1, repetido: 3, id_extra: 101 }),
        ], context);

        expect(payload['dote'][0]).toEqual({
            Id_dote_prerrequisito: 1,
            Dote_prerrequisito: 'Ataque poderoso',
            Repetido: 3,
            Id_extra: 101,
        });
    });

    it('serializa la dote con el arma predilecta de su deidad (la de una clase: el cruzado divino)', () => {
        const payload = buildPrerequisitePayload([row({ tipo: 'dote', id: 1, repetido: 0, id_extra: -1, arma_deidad: true })], context);
        expect(payload['dote'][0]).toEqual(jasmine.objectContaining({ Id_extra: -1, Extra_arma_deidad: true }));
    });

    it('serializa las dotes de monstruo (su mínimo, o el nivel de lanzador de la sortílega) y el tope de una característica', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'volar', valor: 1 }),
            row({ tipo: 'armadura_natural', valor: 1, opcional: 2 }),
            row({ tipo: 'sortilega', valor: 10 }),
            row({ tipo: 'ataque_especial', valor: 1 }),
            row({ tipo: 'trucos', valor: 1 }),
            row({ tipo: 'caracteristica', id: 4, valor: 1, maximo: 2 }),
            row({ uid: 'otra', tipo: 'caracteristica', id: 1, valor: 13 }),
        ], context);
        expect(payload['volar']).toEqual([{ Cantidad: 1 }]);
        expect(payload['armadura_natural']).toEqual([{ Opcional: 2, Cantidad: 1 }]);
        expect(payload['sortilega']).toEqual([{ Nivel_lanzador: 10 }]);
        expect(payload['ataque_especial']).toEqual([{ Cantidad: 1 }]);
        expect(payload['trucos']).toEqual([{ Cantidad: 1 }]);
        expect(payload['caracteristica'][0]).toEqual(jasmine.objectContaining({ Id_caracteristica: 4, Cantidad: 1, Maximo: 2 }));
        expect(Object.keys(payload['caracteristica'][1])).not.toContain('Maximo');
    });

    it('serializa la velocidad de nado, los dominios mínimos, el conjuro como aptitud sortílega y cualquier escuela de especialista', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'nadar', valor: 1 }),
            row({ tipo: 'dominios_minimos', valor: 2 }),
            row({ tipo: 'sortilega_conjuro', id: 85 }),
            row({ tipo: 'escuela_nivel', id: 0, valor: 1, comodin: true }),
        ], context);
        expect(payload['nadar']).toEqual([{ Cantidad: 1 }]);
        expect(payload['dominios_minimos']).toEqual([{ Cantidad: 2 }]);
        expect(payload['sortilega_conjuro'][0]).toEqual(jasmine.objectContaining({ Id_conjuro: 85 }));
        expect(payload['escuela_nivel'][0]).toEqual(jasmine.objectContaining({ Id_escuela: 0, Nivel: 1 }));
    });

    it('serializa el rasgo racial concreto y ser licántropo', () => {
        const payload = buildPrerequisitePayload([row({ tipo: 'racial', id: 4873 }), row({ tipo: 'licantropo' })], context);
        expect(payload['racial'][0]).toEqual(jasmine.objectContaining({ Id_racial: 4873 }));
        expect(payload['licantropo'].length).toBe(1);
    });

    it('serializa clase_especial con id_extra', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'clase_especial', id: 8, id_extra: 0 }),
        ], context);

        expect(payload['clase_especial'][0]).toEqual({
            Id_especial: 8,
            Clase_especial: 'Musica de bardo',
            Id_extra: 0,
        });
    });

    it('serializa habilidad con requiere_extra', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'habilidad', id: 7, valor: 5, requiere_extra: true }),
        ], context);

        expect(payload['habilidad'][0]).toEqual({
            Id_habilidad: 7,
            Habilidad: 'Acrobacias',
            Cantidad: 5,
            Requiere_extra: true,
        });
    });

    it('serializa los extras pedidos de una habilidad solo con requiere_extra', () => {
        const conExtras = buildPrerequisitePayload([row({ tipo: 'habilidad', id: 7, valor: 5, requiere_extra: true, extras: [12, 3, 12] })], context);
        expect(conExtras['habilidad'][0]).toEqual({ Id_habilidad: 7, Habilidad: 'Acrobacias', Cantidad: 5, Requiere_extra: true, Extras: [3, 12] });
        const sinRequerir = buildPrerequisitePayload([row({ tipo: 'habilidad', id: 7, valor: 5, requiere_extra: false, extras: [3] })], context);
        expect(sinRequerir['habilidad'][0]['Extras']).toBeUndefined();
    });

    it('quitar «requiere extra» o cambiar de habilidad vacía los extras pedidos', () => {
        const filas = [row({ uid: 'h', tipo: 'habilidad', id: 7, valor: 5, requiere_extra: true, extras: [3] })];
        expect(updatePrerequisiteRow(filas, 'h', { requiere_extra: false }, context)[0].extras).toEqual([]);
        expect(updatePrerequisiteRow(filas, 'h', { id: 9 }, context)[0].extras).toEqual([]);
        expect(updatePrerequisiteRow(filas, 'h', { valor: 6 }, context)[0].extras).toEqual([3]);
    });

    it('la competencia con un arma admite su comodín: el arma elegida (id 0)', () => {
        const definicion = getPrerequisiteDefinition('competencia_arma');
        expect(definicion.comodinLabel).toBe('El arma elegida');
        expect(definicion.isComplete(row({ tipo: 'competencia_arma', id: 0 }))).toBeFalse();
        expect(definicion.isComplete(row({ tipo: 'competencia_arma', id: 0, comodin: true }))).toBeTrue();
        expect(buildPrerequisitePayload([row({ tipo: 'competencia_arma', id: 0, comodin: true })], context)['competencia_arma'][0])
            .toEqual(jasmine.objectContaining({ Id_arma: 0 }));
        const filas = [row({ uid: 'a', tipo: 'competencia_arma', id: 0, comodin: true })];
        expect(updatePrerequisiteRow(filas, 'a', { id: 4 }, context)[0].comodin).toBeFalse();
        expect(getPrerequisiteDefinition('competencia_armadura').comodinLabel).toBeUndefined();
    });

    it('serializa salvacion_minimo segun la salvacion elegida', () => {
        const payload = buildPrerequisitePayload([
            row({ tipo: 'salvacion_minimo', valor: 6, salvacion_tipo: 'reflejos' }),
        ], context);

        expect(payload['salvacion_minimo'][0]).toEqual({
            Fortaleza: 0,
            Reflejos: 6,
            Voluntad: 0,
        });
    });

    it('nombra cada tipo con el nombre de GET /prerrequisitos/tipos, también en las opciones ya construidas', () => {
        const opciones = getPrerequisiteTypeOptions((type) => type === 'caracteristica' || type === 'raza');
        expect(opciones.map((opcion) => opcion.key)).toEqual(['caracteristica', 'raza']);

        registrarTiposPrerrequisito([
            { Clave: 'caracteristica', Nombre: 'Característica mínima', Ejemplo: 'Fuerza 13', Entidades: ['dote'] },
            { Clave: 'raza', Nombre: 'Raza', Ejemplo: 'Kobold', Entidades: ['dote'] },
        ]);

        expect(getPrerequisiteDefinition('caracteristica').label).toBe('Característica mínima');
        expect(opciones.map((opcion) => opcion.label)).toEqual(['Característica mínima', 'Raza']);
    });
});

describe('prerrequisito-editor.registry, los tipos de las plantillas', () => {
    const nombres = new Map<number, string>([[5, 'Humanoide'], [7, 'Bestia mágica'], [14, 'Incorporal']]);
    const context = {
        getCatalog: () => [],
        getCatalogName: (_: any, id: number) => nombres.get(id) ?? '',
        getDoteExtraOptions: () => [],
        dotePermiteExtra: () => false,
        getGlobalExtraOptions: () => [],
        habilidadPermiteExtra: () => false,
        especialPermiteExtra: () => false,
    };
    const fila = (tipo: any, cambios: any) => ({ ...getPrerequisiteDefinition(tipo).createDefaultRow(), ...cambios });

    it('nivel_lanzador es un valor (el nivel mínimo) y está completo con un nivel mayor que 0', () => {
        const definicion = getPrerequisiteDefinition('nivel_lanzador');
        expect(definicion.editorKind).toBe('value-only');
        expect(definicion.isComplete(fila('nivel_lanzador', { valor: 0 }))).toBeFalse();
        expect(buildPrerequisitePayload([fila('nivel_lanzador', { valor: 11 })], context)['nivel_lanzador']).toEqual([{ Nivel: 11 }]);
    });

    it('subtipo_prohibido elige un subtipo del catálogo de subtipos', () => {
        const definicion = getPrerequisiteDefinition('subtipo_prohibido');
        expect(definicion.editorKind).toBe('catalog-only');
        expect(definicion.requiredCatalogs).toEqual(['subtipos']);
        expect(buildPrerequisitePayload([fila('subtipo_prohibido', { id: 14, opcional: 2 })], context)['subtipo_prohibido'])
            .toEqual([{ Opcional: 2, Id_subtipo: 14, Subtipo: 'Incorporal' }]);
    });

    it('criaturas_compatibles es un par de tipos de criatura: el que se pide y en qué se convierte', () => {
        const definicion = getPrerequisiteDefinition('criaturas_compatibles');
        expect(definicion.editorKind).toBe('catalog-pair');
        expect(definicion.createDefaultRow().id_destino).toBe(0);
        expect(definicion.isComplete(fila('criaturas_compatibles', { id: 5, id_destino: 0 }))).toBeTrue();
        expect(buildPrerequisitePayload([fila('criaturas_compatibles', { id: 5, id_destino: 7 })], context)['criaturas_compatibles'])
            .toEqual([{ Id_tipo_compatible: 5, Tipo_compatible: 'Humanoide', Id_tipo_nuevo: 7, Tipo_nuevo: 'Bestia mágica' }]);
    });

    it('los dos solo los ofrecen las plantillas (el subtipo prohibido, también las clases)', () => {
        expect(Array.from(TIPOS_PRERREQUISITO_SOLO_PLANTILLA).sort()).toEqual(['criaturas_compatibles', 'nivel_lanzador']);
    });

    it('tipo_criatura_prohibido elige un tipo del catálogo de tipos de criatura, como tipo_criatura', () => {
        const definicion = getPrerequisiteDefinition('tipo_criatura_prohibido');
        expect(definicion.editorKind).toBe('catalog-only');
        expect(definicion.requiredCatalogs).toEqual(['tipos_criatura']);
        expect(buildPrerequisitePayload([fila('tipo_criatura_prohibido', { id: 5, opcional: 1 })], context)['tipo_criatura_prohibido'])
            .toEqual([{ Opcional: 1, Id_tipo: 5, Tipo: 'Humanoide' }]);
    });
    describe('los tipos de las razas mutadas (datos de la API, fase 3)', () => {
        const tipo = (Clave: string, pide: { referencia?: boolean; cantidad?: boolean; texto?: boolean; }) => ({
            Clave, Nombre: `Nombre de ${Clave}`, Ejemplo: '', Sujeto: 'raza_base' as const, Dato: Clave, Comparador: 'es',
            Catalogo: pide.referencia ? 'tipos_criatura' : null, Pide_referencia: pide.referencia === true,
            Pide_cantidad: pide.cantidad === true, Pide_texto: pide.texto === true,
        });

        it('genera su editor según lo que pide, con un prefijo que no choca con los de dotes y clases', () => {
            const claves = registrarTiposDeMutacion([
                tipo('tipo_criatura', { referencia: true }),
                tipo('caracteristica', { referencia: true, cantidad: true }),
                tipo('dgs_raciales_maximos', { cantidad: true }),
                tipo('condicion_master', { texto: true }),
            ]);

            expect(claves).toEqual(['mutacion.tipo_criatura', 'mutacion.caracteristica', 'mutacion.dgs_raciales_maximos',
                'mutacion.condicion_master']);
            expect(claves.map((clave) => getPrerequisiteDefinition(clave).editorKind))
                .toEqual(['catalog-only', 'catalog-plus-value', 'value-only', 'text-only']);
            expect(getPrerequisiteDefinition('mutacion.tipo_criatura').label).toBe('Nombre de tipo_criatura');
            // El de las dotes sigue siendo el suyo.
            expect(getPrerequisiteDefinition('tipo_criatura').editorKind).toBe('catalog-only');
            expect(esTipoDeMutacion('mutacion.x')).toBeTrue();
            expect(esTipoDeMutacion('tipo_criatura')).toBeFalse();
            expect(claveDeMutacion('mutacion.caracteristica')).toBe('caracteristica');
            expect(tipoDeMutacion('mutacion.dgs_raciales_maximos')?.Pide_cantidad).toBeTrue();
            expect(tipoDeMutacion('tipo_criatura')).toBeNull();
        });

        it('completa y manda cada fila con lo que pide su tipo', () => {
            registrarTiposDeMutacion([tipo('caracteristica', { referencia: true, cantidad: true }), tipo('condicion_master', { texto: true }),
                tipo('dgs_raciales_maximos', { cantidad: true })]);
            const fila = (clave: string, cambios: Partial<PrerequisiteRowModel>): PrerequisiteRowModel =>
                ({ ...getPrerequisiteDefinition(`mutacion.${clave}`).createDefaultRow(), ...cambios });
            const caracteristica = getPrerequisiteDefinition('mutacion.caracteristica');
            const condicion = getPrerequisiteDefinition('mutacion.condicion_master');
            const dgs = getPrerequisiteDefinition('mutacion.dgs_raciales_maximos');

            expect(caracteristica.isComplete(fila('caracteristica', { id: 0, valor: 3 }))).toBeFalse();
            expect(caracteristica.toPayload(fila('caracteristica', { id: 4, valor: 3, opcional: 2 }), context))
                .toEqual({ tipo: 'caracteristica', id_referencia: 4, cantidad: 3, opcional: 2 });
            expect(condicion.isComplete(fila('condicion_master', { texto: '  ' }))).toBeFalse();
            expect(condicion.toPayload(fila('condicion_master', { texto: ' El rito ' }), context))
                .toEqual({ tipo: 'condicion_master', texto: 'El rito' });
            // Una cantidad de 0 vale (sin DG raciales).
            expect(dgs.isComplete(fila('dgs_raciales_maximos', { valor: 0 }))).toBeTrue();
            expect(dgs.toPayload(fila('dgs_raciales_maximos', { valor: 0 }), context)).toEqual({ tipo: 'dgs_raciales_maximos', cantidad: 0 });
        });
    });
});
