import { getPrerequisiteDefinition } from './prerrequisito-editor.registry';
import { filaDeLectura, partesDeLectura } from './prerrequisito-lectura';

describe('filaDeLectura (los prerrequisitos de la API como filas del editor)', () => {
    it('lee el id, el valor y el opcional de su tipo', () => {
        const fila = filaDeLectura('caracteristica', { Id_caracteristica: 2, Cantidad: 13, Opcional: 1 }, 'u1');
        expect(fila).toEqual(jasmine.objectContaining({ uid: 'u1', tipo: 'caracteristica', id: 2, valor: 13, opcional: 1 }));
        expect(filaDeLectura('nivel_lanzador', { Nivel: 5 }, 'u2').valor).toBe(5);
        expect(filaDeLectura('subtipo_prohibido', { Id_subtipo: 9 }, 'u3').id).toBe(9);
        expect(filaDeLectura('tipo_criatura_prohibido', { Id_tipo_criatura: 13 }, 'u4').id).toBe(13);
    });

    it('lee el destino de criaturas_compatibles (0: conserva su tipo)', () => {
        const fila = filaDeLectura('criaturas_compatibles', { Id_tipo_compatible: 5, Id_tipo_nuevo: 0 }, 'u');
        expect(fila.id).toBe(5);
        expect(fila.id_destino).toBe(0);
    });

    it('la dote pedida conserva su extra y su Repetido tal cual', () => {
        expect(filaDeLectura('dote', { Id_dote_prerrequisito: 4, Id_extra: -1, Repetido: 0 }, 'u'))
            .toEqual(jasmine.objectContaining({ id: 4, id_extra: -1, repetido: 0 }));
        expect(filaDeLectura('dote', { Id_dote_prerrequisito: 4 }, 'u').id_extra).toBeNull();
        // La de una clase con el arma predilecta de su deidad (el cruzado divino) conserva la marca.
        expect(filaDeLectura('dote', { Id_dote_prerrequisito: 4, Id_extra: -1, Extra_arma_deidad: true }, 'u').arma_deidad).toBeTrue();
        expect(filaDeLectura('dote', { Id_dote_prerrequisito: 4, Id_extra: -1 }, 'u').arma_deidad).toBeUndefined();
    });

    it('el conjuro que puede lanzar lee su tipo de lanzamiento (tanda 8b) y lo devuelve al guardar', () => {
        const fila = filaDeLectura('conjuro_conocido', { Id_conjuro: 40, Tipo_lanzamiento: 'arcano' }, 'u');
        expect([fila.id, fila.tipo_lanzamiento]).toEqual([40, 'arcano']);
        expect(filaDeLectura('conjuro_conocido', { Id_conjuro: 40 }, 'u').tipo_lanzamiento).toBeNull();
        const contexto = { getCatalogName: () => 'Controlar las aguas' } as any;
        expect(getPrerequisiteDefinition('conjuro_conocido').toPayload(fila, contexto))
            .toEqual({ Id_conjuro: 40, Conjuro: 'Controlar las aguas', Tipo_lanzamiento: 'arcano' });
        expect(getPrerequisiteDefinition('conjuro_conocido').supportsCastingType).toBeTrue();
    });

    it('ser ex de otra clase lee su nivel de conjuro (null, no lo pide) y lo devuelve al guardar (tanda 8d)', () => {
        const fila = filaDeLectura('ex_clase', { Id_clase: 5, Clase: 'Druida', Nivel_conjuro: 3, Nivel_minimo: 5 }, 'u');
        expect([fila.id, fila.nivel_conjuro]).toEqual([5, 3]);
        const definicion = getPrerequisiteDefinition('ex_clase');
        expect(definicion.supportsSpellLevel).toBeTrue();
        expect(definicion.isComplete(fila)).toBeTrue();
        const contexto = { getCatalogName: () => 'Druida' } as any;
        expect(definicion.toPayload(fila, contexto)).toEqual({ Id_clase: 5, Clase: 'Druida', Nivel_conjuro: 3 });
        const sinNivel = filaDeLectura('ex_clase', { Id_clase: 5, Nivel_conjuro: null, Opcional: 1 }, 'u');
        expect(sinNivel.nivel_conjuro).toBeNull();
        expect(definicion.toPayload(sinNivel, contexto)).toEqual({ Opcional: 1, Id_clase: 5, Clase: 'Druida', Nivel_conjuro: null });
        // El nivel 0 vale.
        expect(definicion.toPayload({ ...fila, nivel_conjuro: 0 }, contexto)).toEqual({ Id_clase: 5, Clase: 'Druida', Nivel_conjuro: 0 });
    });

    it('la alternativa de clase lee la clase y su nivel y los devuelve sin grupo (Precisión asombrosa; tanda 8e)', () => {
        const fila = filaDeLectura('alternativa_clase', { Id_clase: 6, Clase: 'Explorador', Nivel: 11 }, 'u');
        expect([fila.id, fila.valor]).toEqual([6, 11]);
        const definicion = getPrerequisiteDefinition('alternativa_clase');
        expect(definicion.isComplete(fila)).toBeTrue();
        const contexto = { getCatalogName: () => 'Explorador' } as any;
        expect(definicion.toPayload({ ...fila, opcional: 2 }, contexto)).toEqual({ Id_clase: 6, Clase: 'Explorador', Nivel: 11 });
    });

    it('el grupo de dotes excluyentes lee su nombre y lo escribe como Grupo, sin combinación (exclusiva; lote 1 de los manuales)', () => {
        const fila = filaDeLectura('exclusiva', { Id_grupo: 3, Grupo: 'Herencia planaria', Dotes: [{ Id_dote: 2, Nombre: 'Herencia de agua' }], Frase: 'No tener otra…' }, 'u');
        expect(fila.texto).toBe('Herencia planaria');
        const definicion = getPrerequisiteDefinition('exclusiva');
        expect(definicion.editorKind).toBe('text-only');
        expect(definicion.withoutOptionalGroup).toBeTrue();
        expect(definicion.textMaxLength).toBe(100);
        expect(definicion.isComplete(fila)).toBeTrue();
        expect(definicion.isComplete({ ...fila, texto: '   ' })).toBeFalse();
        expect(definicion.toPayload({ ...fila, texto: '  Herencia   planaria ', opcional: 2 }, {} as any)).toEqual({ Grupo: 'Herencia planaria' });
    });

    it('la salvación mínima lee la que tiene valor', () => {
        const fila = filaDeLectura('salvacion_minimo', { Fortaleza: 0, Reflejos: 4, Voluntad: 0 }, 'u');
        expect(fila.salvacion_tipo).toBe('reflejos');
        expect(fila.valor).toBe(4);
    });

    it('dos salvaciones a la vez son una fila por salvación; como alternativa de un grupo, ninguna', () => {
        const pide = { Fortaleza: 3, Reflejos: 0, Voluntad: 3 };
        expect(partesDeLectura('salvacion_minimo', pide).map((parte) => filaDeLectura('salvacion_minimo', parte, 'u')).map((fila) => [fila.salvacion_tipo, fila.valor]))
            .toEqual([['fortaleza', 3], ['voluntad', 3]]);
        expect(partesDeLectura('salvacion_minimo', { ...pide, Opcional: 1 })).toEqual([]);
        expect(partesDeLectura('salvacion_minimo', { ...pide, Fortaleza: 0, Opcional: 1 }).length).toBe(1);
        expect(partesDeLectura('dg', { Cantidad: 3 })).toEqual([{ Cantidad: 3 }]);
    });

    it('la habilidad lee «requiere extra» y sus extras pedidos', () => {
        const fila = filaDeLectura('habilidad', {
            Id_habilidad: 30, Cantidad: 8, Requiere_extra: 1, Extras: [{ Id_extra: 12, Extra: 'Arcano' }, { Id_extra: 3, Extra: 'Planos' }],
        }, 'u');
        expect(fila).toEqual(jasmine.objectContaining({ id: 30, valor: 8, requiere_extra: true, extras: [3, 12] }));
    });

    it('el arma 0 de una competencia es el arma elegida (comodín), no una fila sin elegir', () => {
        expect(filaDeLectura('competencia_arma', { Id_arma: 0 }, 'u').comodin).toBeTrue();
        expect(filaDeLectura('competencia_arma', { Id_arma: 7 }, 'u').comodin).toBeUndefined();
        expect(filaDeLectura('competencia_armadura', { Id_armadura: 0 }, 'u').comodin).toBeUndefined();
    });

    it('lee los tipos psiónicos, el género y no_raza (los de la clase)', () => {
        expect(filaDeLectura('genero', { Id_genero: 2 }, 'u').id).toBe(2);
        expect(filaDeLectura('genero', { Genero: 2 }, 'u', { id: { genero: 'Genero' } }).id).toBe(2);
        expect(filaDeLectura('no_raza', { Id_raza: 5 }, 'u').id).toBe(5);
        expect(filaDeLectura('conocer_poder_psionico', { Id_conjuro: 77 }, 'u').id).toBe(77);
        expect(filaDeLectura('reserva_psionica', { Cantidad: 3 }, 'u').valor).toBe(3);
        expect(filaDeLectura('lanzar_poder_psionico_nivel', { Nivel: 2 }, 'u').valor).toBe(2);
    });

    it('lee las dotes de monstruo y el tope de una característica', () => {
        expect(filaDeLectura('volar', { Cantidad: 1, Frase: 'Velocidad de vuelo' }, 'u').valor).toBe(1);
        expect(filaDeLectura('armadura_natural', { Cantidad: 2 }, 'u').valor).toBe(2);
        expect(filaDeLectura('sortilega', { Nivel_lanzador: 10 }, 'u').valor).toBe(10);
        expect(filaDeLectura('ataque_especial', { Cantidad: 1 }, 'u').valor).toBe(1);
        expect(filaDeLectura('trucos', { Cantidad: 1 }, 'u').valor).toBe(1);
        expect(filaDeLectura('caracteristica', { Id_caracteristica: 4, Cantidad: 1, Maximo: 2 }, 'u').maximo).toBe(2);
        expect(filaDeLectura('caracteristica', { Id_caracteristica: 4, Cantidad: 13, Maximo: null }, 'u').maximo).toBeUndefined();
    });

    it('un catálogo puede leer un tipo con otra clave (la clase: Rangos, Cantidad)', () => {
        const claves = { valor: { habilidad: 'Rangos', ataque_base: 'Cantidad', escuela_nivel: 'Cantidad' } };
        expect(filaDeLectura('habilidad', { Id_habilidad: 9, Rangos: 15, Cantidad: 1 }, 'u', claves).valor).toBe(15);
        expect(filaDeLectura('ataque_base', { Cantidad: 6 }, 'u', claves).valor).toBe(6);
        expect(filaDeLectura('escuela_nivel', { Id_escuela: 4, Cantidad: 3 }, 'u', claves))
            .toEqual(jasmine.objectContaining({ id: 4, valor: 3 }));
        // Sin claves propias, la común.
        expect(filaDeLectura('ataque_base', { Ataque_base: 4 }, 'u').valor).toBe(4);
    });
});
