import { FormBuilder } from '@angular/forms';
import { Subject, of } from 'rxjs';
import Swal from 'sweetalert2';
import { normalizeEspecial } from 'src/app/services/especial.service';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { NuevaEspecialComponent } from './nueva-especial.component';

describe('NuevaEspecialComponent', () => {
    let component: NuevaEspecialComponent;
    let especialSvc: jasmine.SpyObj<any>;
    let habilidadSvc: jasmine.SpyObj<any>;
    let canCreate: boolean;
    let canUpdate: boolean;
    let crearComponente: () => NuevaEspecialComponent;
    const acl$ = new Subject<void>();
    const isLoggedIn$ = new Subject<boolean>();

    const buildEspecial = (overrides: Partial<any> = {}) => ({
        Id: 77,
        Nombre: 'Aura de mando',
        Descripcion: 'Otorga bonificadores.',
        Oficial: true,
        Extra: false,
        Repetible: false,
        Repite_mismo_extra: false,
        Repite_combinacion: false,
        Activa_extra: false,
        Caracteristica: { Id: 0, Nombre: '' },
        Bonificadores: { Fuerza: 0, Destreza: 0, Constitucion: 0, Inteligencia: 0, Sabiduria: 0, Carisma: 2, CA: 0, Armadura_natural: 0 },
        Flags_extra: { No_aplica: true, Da_CA: false, Da_armadura_natural: false, Da_RD: false, Da_velocidad: false },
        Subtipo: { Id: 0, Nombre: '' },
        Extras: [],
        Habilidades: [],
        ...overrides,
    });

    beforeEach(() => {
        canCreate = true;
        canUpdate = true;
        especialSvc = jasmine.createSpyObj('EspecialService', ['crearEspecial', 'actualizarEspecial', 'getEspecialFresco', 'getEspeciales']);
        habilidadSvc = jasmine.createSpyObj('HabilidadService', ['getHabilidades', 'getHabilidadesCustom'], {
            habilidadesCustomMutadas$: new Subject().asObservable(),
        });
        especialSvc.crearEspecial.and.resolveTo({ message: 'Creado', idEspecial: 77, especial: buildEspecial() });
        especialSvc.actualizarEspecial.and.resolveTo({ message: 'Actualizado', idEspecial: 77, especial: buildEspecial({ Nombre: 'Aura superior' }) });
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial()));
        especialSvc.getEspeciales.and.returnValue(of([
            { Id: 13, Nombre: 'Furia', Grado: { Sumable: true, Id_especial: null } },
            { Id: 12, Nombre: 'Ataque furtivo', Grado: { Sumable: true, Id_especial: null } },
            { Id: 77, Nombre: 'Aura', Grado: { Sumable: true, Id_especial: null } },
            { Id: 20, Nombre: 'Evasión', Grado: { Sumable: false, Id_especial: null } },
        ]));
        habilidadSvc.getHabilidades.and.returnValue(of([{ Id_habilidad: 8, Nombre: 'Avistar', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Extras: [], Soporta_extra: false }]));
        habilidadSvc.getHabilidadesCustom.and.returnValue(of([{ Id_habilidad: 12, Nombre: 'Pilotar aeronave', Id_caracteristica: 3, Caracteristica: 'Inteligencia', Extras: [], Soporta_extra: false }]));

        crearComponente = () => new NuevaEspecialComponent(
            new FormBuilder(),
            {
                acl$: acl$.asObservable(),
                isLoggedIn$: isLoggedIn$.asObservable(),
                can: jasmine.createSpy('can').and.callFake((resource: string, action: string) => {
                    if (resource === 'clases' && action === 'create')
                        return canCreate;
                    if ((resource === 'especiales' || resource === 'clases') && action === 'update')
                        return canUpdate;
                    return false;
                }),
                getPermissionDeniedMessage: jasmine.createSpy('getPermissionDeniedMessage').and.returnValue('Sin permisos suficientes.'),
            } as any,
            especialSvc as any,
            habilidadSvc as any,
            { getExtras: () => of([{ Id: 4, Nombre: 'Fuego' }]) } as any,
            { getSubtipos: () => of([{ Id: 9, Nombre: 'Fuego' }]) } as any,
            { getActitudes: () => of([{ Id: 4, Nombre: 'Bueno' }, { Id: 5, Nombre: 'Maligno' }]) } as any,
            {
                getCatalogos: () => of({
                    Pesos_armadura: [{ Id: 3, Nombre: 'Pesada' }, { Id: 0, Nombre: 'No aplica' }, { Id: 1, Nombre: 'Ligera' }, { Id: 2, Nombre: 'Intermedia' }],
                    Objetivos_modificador: [{ Id: 3, Nombre: 'CA', Cifra_ficha: 'ca', Tipos_no_validos: [{ Id: 10, Nombre: 'Mejora' }] }],
                    Tipos_bonificador: [{ Id: 10, Nombre: 'Mejora', Apila: false }, { Id: 8, Nombre: 'Esquiva', Apila: true }],
                }),
            } as any,
            {
                getDotes: () => of([
                    { Id: 10, Nombre: 'Disparo preciso', Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] } },
                    { Id: 11, Nombre: 'Soltura con un arma', Extras_disponibles: { Armas: [{ Id: 5, Nombre: 'Arco largo' }], Armaduras: [], Escuelas: [], Habilidades: [] } },
                ]),
            } as any,
            { getManuales: () => of([{ Id: 2, Nombre: 'Manual del jugador' }, { Id: 1, Nombre: 'Guía del Dungeon Master' }]) } as any,
            { getArmas: () => of([{ Id: 30, Nombre: 'Espada larga' }, { Id: 0, Nombre: 'Elegir' }]) } as any,
            { getArmaduras: () => of([{ Id: 4, Nombre: 'Cota de mallas' }]) } as any,
            { getGruposArmas: () => of([{ Id: 2, Nombre: 'Todas las armas marciales' }]) } as any,
            { getGruposArmaduras: () => of([{ Id: 1, Nombre: 'Armaduras ligeras' }]) } as any,
            {
                getClases: () => of([
                    { Id: 10, Nombre: 'Monje', Desglose_niveles: [{ Nivel: 3, Especiales: [{ Especial: { Id: 20 } }, { Especial: { Id: 12 } }] }] },
                    { Id: 4, Nombre: 'Asesino', Desglose_niveles: [{ Nivel: 1, Especiales: [{ Especial: { Id: 12 } }] }] },
                ]),
            } as any,
        );
        component = crearComponente();
        spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
        component.ngOnInit();
    });

    afterEach(() => {
        component.ngOnDestroy();
    });

    it('construye payload completo y omite filas vacías', () => {
        component.form.patchValue({
            nombre: 'Aura de mando',
            descripcion: 'Otorga bonificadores.',
            oficial: false,
            extra: true,
            repetible: true,
            carisma: 2,
            da_ca: true,
            id_subtipo: 9,
        });
        component.extraRows = [
            { uid: 'e1', id_extra: 4, orden: 2, busqueda: 'Fuego', repetible: true, veces_maximas: 2 },
            { uid: 'e2', id_extra: 0, orden: 1, busqueda: '', repetible: false, veces_maximas: null },
            { uid: 'e3', id_extra: 5, orden: 3, busqueda: 'Frío', repetible: false, veces_maximas: 3 },
        ];
        component.habilidadRows = [
            { uid: 'h1', id_habilidad: 8, id_extra: -1, rangos: 2, busqueda: 'Avistar', extraBusqueda: '' },
            { uid: 'h2', id_habilidad: 0, id_extra: -1, rangos: 0, busqueda: '', extraBusqueda: '' },
        ];

        const payload = (component as any).construirPayload();

        expect(payload.especial).toEqual(jasmine.objectContaining({
            nombre: 'Aura de mando',
            descripcion: 'Otorga bonificadores.',
            oficial: false,
            extra: true,
            repetible: true,
            id_subtipo: 9,
        }));
        expect(payload.especial.bonificadores.carisma).toBe(2);
        expect(payload.especial.flags_extra.da_ca).toBeTrue();
        // El extra que se repite (tanda 8h, E10) va con su marca y sus veces como mucho (Q1); el que no se repite, sin tope.
        expect(payload.extras).toEqual([{ id_extra: 4, orden: 2, repetible: true, veces_maximas: 2 },
            { id_extra: 5, orden: 3, repetible: false, veces_maximas: null }]);
        expect(payload.habilidades).toEqual([{ id_habilidad: 8, id_extra: -1, rangos: 2 }]);
    });

    it('el manual que la describe (tanda 8m): con su página o sin ella, se quita con ✕ y la página sola no vale', async () => {
        expect(component.manuales.map((item) => item.nombre)).toEqual(['Guía del Dungeon Master', 'Manual del jugador']);
        expect((component as any).construirPayload().especial.manual).toBeNull();

        component.elegirManual(2);
        expect((component as any).construirPayload().especial.manual).toEqual({ id_manual: 2 });
        component.form.controls.pagina_manual.setValue(55);
        expect((component as any).construirPayload().especial.manual).toEqual({ id_manual: 2, pagina: 55 });
        component.form.controls.pagina_manual.setValue(0);
        expect(component.form.controls.pagina_manual.invalid).toBeTrue();

        component.quitarManual();
        expect([component.form.controls.id_manual.value, component.form.controls.pagina_manual.value]).toEqual([null, null]);
        component.form.patchValue({ nombre: 'Montura especial', descripcion: 'Una montura.', pagina_manual: 55 });
        component.pasoActual = 2;
        await component.guardarEspecial();
        expect(component.errores.mensajeDe('manual')).toBe('La página va con su manual.');
        expect(component.pasoActual).toBe(0);
        expect(especialSvc.crearEspecial).not.toHaveBeenCalled();
        // Se va en cuanto se corrige: con su manual.
        component.elegirManual(2);
        expect(component.errores.mensajeDe('manual')).toBeNull();
    });

    it('el manual que la API no encuentra se señala en su campo, no en un aviso (tanda 8o; con ErroresDeFormulario desde la 8q)', async () => {
        especialSvc.crearEspecial.and.rejectWith(new ProfileApiError('No se ha encontrado el manual.', '', 404, 'manual'));
        component.form.patchValue({ nombre: 'Montura especial', descripcion: 'Una montura.' });
        component.elegirManual(999);
        component.pasoActual = 2;
        (Swal.fire as jasmine.Spy).calls.reset();
        await component.guardarEspecial();
        expect(component.errores.mensajeDe('manual')).toBe('No se ha encontrado el manual.');
        expect(component.errores.global).toBe('No se ha encontrado el manual.');
        expect(component.pasoActual).toBe(0);
        expect(Swal.fire).not.toHaveBeenCalled();

        // Un error de un campo que el formulario no señala, solo en el marco, sin cambiar de paso ni abrir un aviso.
        especialSvc.crearEspecial.and.rejectWith(new ProfileApiError('Otro fallo.', '', 400, 'grado'));
        component.pasoActual = 2;
        await component.guardarEspecial();
        expect(component.errores.mensajeDe('manual')).toBeNull();
        expect(component.errores.global).toBe('Otro fallo.');
        expect(component.pasoActual).toBe(2);
        expect(Swal.fire).not.toHaveBeenCalled();
    });

    it('al modificar, rellena el manual y lo manda igual que llegó (tanda 8m)', () => {
        (component as any).hidratarDesdeEspecial(normalizeEspecial(buildEspecial({ Manual: { Id: 2, Nombre: 'Manual del jugador', Pagina: 55 } })));
        expect([component.form.controls.id_manual.value, component.form.controls.pagina_manual.value]).toEqual([2, 55]);
        expect((component as any).construirPayload().especial.manual).toEqual({ id_manual: 2, pagina: 55 });
        (component as any).hidratarDesdeEspecial(normalizeEspecial(buildEspecial({ Manual: { Id: 1, Nombre: 'Guía del Dungeon Master', Pagina: null } })));
        expect((component as any).construirPayload().especial.manual).toEqual({ id_manual: 1 });
        (component as any).hidratarDesdeEspecial(normalizeEspecial(buildEspecial({ Manual: null })));
        expect((component as any).construirPayload().especial.manual).toBeNull();
    });

    it('el extra da una sola cosa o nada: elegir una apaga las demás', () => {
        expect(component.loQueDaElExtra).toBeNull();
        expect(component.form.value.no_aplica).toBeTrue();
        component.elegirLoQueDaElExtra('da_ca');
        component.elegirLoQueDaElExtra('da_velocidad');
        let flags = (component as any).construirPayload().especial.flags_extra;
        expect(flags).toEqual({ no_aplica: false, da_ca: false, da_armadura_natural: false, da_rd: false, da_velocidad: true, da_pg: false });
        expect(component.loQueDaElExtra).toBe('da_velocidad');
        component.elegirLoQueDaElExtra(null);
        flags = (component as any).construirPayload().especial.flags_extra;
        expect(flags).toEqual({ no_aplica: true, da_ca: false, da_armadura_natural: false, da_rd: false, da_velocidad: false, da_pg: false });
    });

    it('tanda 8a: los PG del extra, el grado que se suma y la RD que se apila, con la ida y vuelta al editar', () => {
        component.elegirLoQueDaElExtra('da_pg');
        let especial = (component as any).construirPayload().especial;
        expect(especial.flags_extra.da_pg).toBeTrue();
        expect(especial.grado).toEqual({ sumable: false, id_especial: null, adicional: 0 });
        expect(especial.rd_se_apila).toBeFalse();

        // Piel gruesa: su RD se apila; «Furia +1/día» cuenta en la furia (el destino se conserva).
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Flags_extra: { No_aplica: false, Da_CA: false, Da_armadura_natural: false, Da_RD: true, Da_velocidad: false, Da_PG: false },
            Grado: { Sumable: false, Id_especial: 12 },
            Rd_se_apila: true,
        })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        especial = (component as any).construirPayload().especial;
        expect(especial.grado).toEqual({ sumable: false, id_especial: 12, adicional: 0 });
        expect(especial.rd_se_apila).toBeTrue();
        expect(component.isDirty).toBeFalse();

        component.toggleBoolean('grado_sumable');
        component.elegirLoQueDaElExtra('da_ca');
        especial = (component as any).construirPayload().especial;
        expect(especial.grado).toEqual({ sumable: true, id_especial: null, adicional: 0 });
        expect(especial.rd_se_apila).toBeFalse();
    });

    it('tanda 8b: el especial en cuyo total cuenta, de los que se suman entre clases y sin el propio', () => {
        expect(component.especialesParaGrado.map((item) => item.Nombre)).toEqual(['Ataque furtivo', 'Aura', 'Furia']);
        component.form.controls.grado_id_especial.setValue(13);
        expect((component as any).construirPayload().especial.grado).toEqual({ sumable: false, id_especial: 13, adicional: 0 });

        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({ Grado: { Sumable: false, Id_especial: 13 } })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        expect(component.especialesParaGrado.map((item) => item.Id)).toEqual([12, 13]);
        expect(component.form.controls.grado_id_especial.value).toBe(13);
        component.form.controls.grado_id_especial.setValue(0);
        expect((component as any).construirPayload().especial.grado).toEqual({ sumable: false, id_especial: null, adicional: 0 });
    });

    it('tanda 8d: los grados de más sobre la aptitud que sustituye, solo si se suma o cuenta en otro', () => {
        expect(component.admiteGradosDeMas).toBeFalse();
        component.form.controls.grado_adicional.setValue(1);
        expect((component as any).construirPayload().especial.grado).toEqual({ sumable: false, id_especial: null, adicional: 0 });
        component.form.controls.grado_id_especial.setValue(13);
        expect(component.admiteGradosDeMas).toBeTrue();
        expect((component as any).construirPayload().especial.grado).toEqual({ sumable: false, id_especial: 13, adicional: 1 });

        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({ Grado: { Sumable: false, Id_especial: 13, Adicional: 1 } })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        expect(component.form.controls.grado_adicional.value).toBe(1);
        expect(component.isDirty).toBeFalse();
    });

    it('tanda 8f: la aptitud cuyos prerrequisitos cumple, de todo el catálogo y sin la propia, con la ida y vuelta al editar', () => {
        expect(component.opcionesCumpleComo.map((item) => item.id)).toContain(20);
        expect((component as any).construirPayload().especial.cumple_como).toBeNull();
        component.elegirCumpleComo(20);
        expect((component as any).construirPayload().especial.cumple_como).toBe(20);

        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({ Cumple_como: { Id: 20, Nombre: 'Evasión' } })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        expect(component.opcionesCumpleComo.map((item) => item.id)).not.toContain(77);
        expect(component.form.controls.cumple_como.value).toBe(20);
        expect(component.isDirty).toBeFalse();
        component.elegirCumpleComo(0);
        expect(component.isDirty).toBeTrue();
        expect((component as any).construirPayload().especial.cumple_como).toBeNull();
    });

    it('con qué se pierde: las categorías de los datos, sin la ligera en la carga, y la ida y vuelta al editar', () => {
        expect(component.pesosArmadura.map((p) => p.Id)).toEqual([1, 2, 3]);
        expect(component.pesosCarga.map((p) => p.Id)).toEqual([2, 3]);
        expect((component as any).construirPayload().especial.se_pierde).toEqual({ id_armadura: 0, escudo: false, id_carga: 0 });

        // El bonificador a la CA del monje: la Sabiduría (`Caracteristica`, la de la CA), con cualquier armadura, escudo y
        // carga intermedia.
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Caracteristica: { Id: 5, Nombre: 'Sabiduría' },
            Flags_extra: { No_aplica: false, Da_CA: true, Da_armadura_natural: false, Da_RD: false, Da_velocidad: false },
            Se_pierde: { Armadura: { Id: 1, Nombre: 'Ligera' }, Escudo: true, Carga: { Id: 2, Nombre: 'Intermedia' } },
        })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        const especial = (component as any).construirPayload().especial;
        expect(especial.se_pierde).toEqual({ id_armadura: 1, escudo: true, id_carga: 2 });
        expect(especial.id_caracteristica_ca).toBe(5);
        expect(especial.caracteristica).toBe(0);
        expect(component.loQueDaElExtra).toBe('da_ca');
        expect(component.isDirty).toBeFalse();
    });

    it('el tipo de bonificador y lo que suma a una característica a elegir: la ida y vuelta al editar (API 1.32.0)', () => {
        expect(component.tiposBonificador.map((t) => t.Nombre)).toEqual(['Esquiva', 'Mejora']);
        expect((component as any).construirPayload().especial.id_tipo_bonificador).toBeNull();

        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Bonificadores: { ...buildEspecial().Bonificadores, Caracteristica: 2 },
            Tipo_bonificador: { Id: 10, Nombre: 'Mejora' },
        })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
        });
        let especial = (component as any).construirPayload().especial;
        expect([especial.caracteristica, especial.id_tipo_bonificador]).toEqual([2, 10]);
        expect(component.isDirty).toBeFalse();

        component.form.patchValue({ id_tipo_bonificador: 0 });
        especial = (component as any).construirPayload().especial;
        expect(especial.id_tipo_bonificador).toBeNull();
    });

    it('si suma a la CA, no ofrece los tipos que no valen con ella, salvo el que ya tiene', () => {
        const nombres = () => component.tiposOfrecidos.map((t) => t.Nombre);
        expect(nombres()).toEqual(['Esquiva', 'Mejora']);
        for (const suma of [{ da_ca: true }, { ca: 1 }, { id_caracteristica_ca: 5 }]) {
            component.form.patchValue({ da_ca: false, ca: 0, id_caracteristica_ca: 0, ...suma });
            expect(nombres()).toEqual(['Esquiva']);
        }
        component.form.patchValue({ id_tipo_bonificador: 10 });
        expect(nombres()).toEqual(['Esquiva', 'Mejora']);
    });

    it('hidrata modo edición desde GET fresco y detecta cambios', () => {
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Extras: [{ Id_extra: 4, Extra: 'Fuego', Orden: 1 }],
            Habilidades: [{ Id_habilidad: 8, Habilidad: 'Avistar', Id_extra: -1, Extra: '', Rangos: 3 }],
        })));
        component.modo = 'editar';
        component.idEspecial = 77;

        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
            idEspecial: { currentValue: 77, previousValue: null, firstChange: false, isFirstChange: () => false },
        });

        expect(especialSvc.getEspecialFresco).toHaveBeenCalledWith(77);
        expect(component.form.value.nombre).toBe('Aura de mando');
        expect(component.extraRows[0].id_extra).toBe(4);
        expect(component.habilidadRows[0]).toEqual(jasmine.objectContaining({ id_habilidad: 8, busqueda: 'Avistar', rangos: 3 }));
        expect(component.isDirty).toBeFalse();

        component.form.patchValue({ nombre: 'Aura superior' });
        expect(component.isDirty).toBeTrue();
    });

    it('manda el cambio de tamaño y los prerrequisitos de actitud, y los recupera al editar', () => {
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Bonificadores: { ...buildEspecial().Bonificadores, Tamano_pasos: 1 },
            Prerrequisitos: {
                actitud_requerido: [{ Id_actitud: 4, Actitud: 'Bueno', Opcional: 0, Frase: 'Cualquier alineamiento bueno' }],
                actitud_prohibido: [],
            },
        })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
            idEspecial: { currentValue: 77, previousValue: null, firstChange: false, isFirstChange: () => false },
        });

        expect(component.form.value.tamano_pasos).toBe(1);
        expect(component.prerrequisitosTipos).toEqual(['actitud_requerido']);
        expect(component.isDirty).toBeFalse();
        let payload = (component as any).construirPayload();
        expect(payload.especial.bonificadores.tamano_pasos).toBe(1);
        expect(payload.prerrequisitos).toEqual({ actitud_requerido: [{ id_actitud: 4, opcional: 0 }], actitud_prohibido: [] });

        component.anadirPrerrequisito('actitud_prohibido');
        component.alCambiarPrerrequisitos(component.prerrequisitosFilas.map((fila) => fila.tipo === 'actitud_prohibido' ? { ...fila, id: 5 } : fila));
        expect(component.isDirty).toBeTrue();
        payload = (component as any).construirPayload();
        expect(payload.prerrequisitos.actitud_prohibido).toEqual([{ id_actitud: 5, opcional: 0 }]);
    });

    it('un especial nuevo no cambia el tamaño ni pide actitud', () => {
        const payload = (component as any).construirPayload();
        expect(payload.especial.bonificadores.tamano_pasos).toBe(0);
        expect(payload.prerrequisitos).toEqual({ actitud_requerido: [], actitud_prohibido: [] });
        expect(component.catalogContext.getCatalog('actitud_requerido')).toEqual([{ id: 4, nombre: 'Bueno' }, { id: 5, nombre: 'Maligno' }]);
    });

    it('un especial nuevo no otorga nada; los chips de la creación mandan la dote, el familiar, el compañero, la montura y el enemigo predilecto', () => {
        expect(component.marcasOtorga.map((marca) => marca.clave)).toEqual(['otorga_dote', 'otorga_familiar', 'otorga_companero', 'otorga_montura', 'otorga_enemigo_predilecto']);
        component.marcasOtorga.forEach((marca) => expect(marca.ayuda.length).toBeGreaterThan(0));
        let payload = (component as any).construirPayload();
        expect(payload.especial).toEqual(jasmine.objectContaining({ otorga_dote: false, otorga_familiar: false, otorga_companero: false, otorga_montura: false, otorga_enemigo_predilecto: false }));

        component.toggleBoolean('otorga_dote');
        component.toggleBoolean('otorga_companero');
        component.toggleBoolean('otorga_montura');
        component.toggleBoolean('otorga_enemigo_predilecto');
        payload = (component as any).construirPayload();
        expect(payload.especial).toEqual(jasmine.objectContaining({ otorga_dote: true, otorga_familiar: false, otorga_companero: true, otorga_montura: true, otorga_enemigo_predilecto: true }));
    });

    it('al editar, carga lo que otorga, guardar sin tocar lo manda igual y cambiarlo cuenta como cambio', async () => {
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({ Otorga_dote: false, Otorga_familiar: true, Otorga_companero: true, Otorga_enemigo_predilecto: true })));
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnChanges({
            modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
            idEspecial: { currentValue: 77, previousValue: null, firstChange: false, isFirstChange: () => false },
        });

        expect(component.form.value).toEqual(jasmine.objectContaining({ otorga_dote: false, otorga_familiar: true, otorga_companero: true, otorga_enemigo_predilecto: true }));
        expect(component.isDirty).toBeFalse();

        component.toggleBoolean('otorga_familiar');
        expect(component.isDirty).toBeTrue();
        component.toggleBoolean('otorga_familiar');
        expect(component.isDirty).toBeFalse();

        await component.guardarEspecial();
        const [id, payload] = especialSvc.actualizarEspecial.calls.mostRecent().args;
        expect(id).toBe(77);
        expect(payload.especial).toEqual(jasmine.objectContaining({ otorga_dote: false, otorga_familiar: true, otorga_companero: true, otorga_enemigo_predilecto: true }));
    });

    it('tras crear un especial que otorga un familiar, el formulario vuelve a no otorgar nada', async () => {
        component.form.patchValue({ nombre: 'Convocar familiar arcano', descripcion: 'Obtiene un familiar.' });
        component.toggleBoolean('otorga_familiar');

        await component.guardarEspecial();

        expect(especialSvc.crearEspecial.calls.mostRecent().args[0].especial.otorga_familiar).toBeTrue();
        expect(component.form.value).toEqual(jasmine.objectContaining({ otorga_dote: false, otorga_familiar: false, otorga_companero: false }));
    });

    it('las competencias que da (tanda 8s, E5): se cargan, se editan y van siempre en el cuerpo', () => {
        component.ngOnDestroy();
        especialSvc.getEspecialFresco.and.returnValue(of(normalizeEspecial(buildEspecial({
            Competencias: { Grupos_arma: [{ Id: 2, Nombre: 'Todas las armas marciales' }] },
        }))));
        component = crearComponente();
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnInit();

        expect(component.competencias.gruposArma).toEqual([2]);
        expect(component.opcionesCompetencia.armas.map((opcion) => opcion.id)).toEqual([30]);
        expect((component as any).construirPayload().competencias).toEqual({ armas: [], armaduras: [], gruposArma: [2], gruposArmadura: [] });
        expect(component.isDirty).toBeFalse();

        // Lo que avisa el editor común de las competencias (`<app-competencias-editor>`, A1 del lienzo de 2026-12).
        component.cambiarCompetencias({ ...component.competencias, armas: [30] });
        expect(component.isDirty).toBeTrue();
        component.cambiarCompetencias({ ...component.competencias, gruposArma: [] });
        expect((component as any).construirPayload().competencias).toEqual({ armas: [30], armaduras: [], gruposArma: [], gruposArmadura: [] });
    });

    it('la lista cerrada de la dote y las habilidades según el extra (tanda 8h): se cargan, se editan y van en el cuerpo', () => {
        component.ngOnDestroy();
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Otorga_dote: true,
            Extras: [{ Id_extra: 4, Extra: 'Fuego', Orden: 1 }],
            Dotes_lista: [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 5, Extra: 'Arco largo' }],
            Habilidades_por_extra: [{ Id_extra: 4, Extra: 'Fuego', Id_habilidad: 8, Habilidad: 'Avistar', Bonificador: 3 }],
        })));
        component = crearComponente();
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnInit();

        expect(component.dotesLista.map((fila) => [fila.id, fila.id_extra])).toEqual([[11, 5]]);
        expect(component.extrasDeLaDoteDeLista(component.dotesLista[0])).toEqual([{ Id: 5, Nombre: 'Arco largo' }]);
        let payload = (component as any).construirPayload();
        expect(payload.dotes_lista).toEqual([{ id_dote: 11, id_extra: 5 }]);
        expect(payload.habilidades_por_extra).toEqual([{ id_extra: 4, id_habilidad: 8, bonificador: 3 }]);
        expect(component.isDirty).toBeFalse();

        component.anadirDoteALista(10);
        expect(component.isDirty).toBeTrue();
        component.agregarHabilidadPorExtra();
        expect(component.extrasDeLaAptitud).toEqual([{ Id: 4, Nombre: 'Fuego' }]);
        payload = (component as any).construirPayload();
        expect(payload.dotes_lista).toEqual([{ id_dote: 11, id_extra: 5 }, { id_dote: 10, id_extra: 0 }]);
        // La fila nueva sin habilidad no va.
        expect(payload.habilidades_por_extra.length).toBe(1);

        // Sin «Da una dote adicional», la lista va vacía.
        component.form.controls.otorga_dote.setValue(false);
        expect((component as any).construirPayload().dotes_lista).toEqual([]);
    });

    it('los niveles que cuentan para la aptitud de otra clase: se cargan, se mandan igual, se editan y no se guardan a medias', async () => {
        component.ngOnDestroy();
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Niveles_como_clase: [{ Especial: { Id: 20, Nombre: 'Evasión' }, Clase: { Id: 10, Nombre: 'Monje' }, Aun_sin_niveles: true }],
        })));
        component = crearComponente();
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnInit();
        const payload = () => (component as any).construirPayload().niveles_como_clase;
        expect(payload()).toEqual([{ id_especial: 20, id_clase: 10, aun_sin_niveles: true }]);
        expect(component.isDirty).toBeFalse();

        component.agregarNivelesComoClase();
        const fila = component.nivelesComoClase[1];
        // Solo se ofrecen las clases que dan la aptitud; si la da una sola, es esa.
        component.elegirAptitudDeOtraClase(fila, 12);
        expect(component.clasesDeLaAptitud(fila).map((clase) => clase.nombre)).toEqual(['Asesino', 'Monje']);
        expect(fila.id_clase).toBe(0);
        await component.guardarEspecial();
        expect(especialSvc.actualizarEspecial).not.toHaveBeenCalled();
        expect(component.errores.mensajeDe('niveles_como_clase')).toBe('Elige la aptitud y la clase.');

        component.elegirClaseDeLaAptitud(fila, 4);
        expect(component.errores.mensajeDe('niveles_como_clase')).toBeFalsy();
        expect(payload()[1]).toEqual({ id_especial: 12, id_clase: 4, aun_sin_niveles: false });
        component.elegirAptitudDeOtraClase(fila, 20);
        expect(fila.id_clase).toBe(10);

        component.quitarNivelesComoClase(1);
        component.quitarNivelesComoClase(0);
        expect(payload()).toEqual([]);
        expect(component.isDirty).toBeTrue();
    });

    it('tanda 9: el subtipo de cada extra, de qué aptitud lo da, entre qué extras elige, cada cuántos niveles, el bonificador y la lista de las excluidas', () => {
        component.ngOnDestroy();
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Extra: true, Repite_mismo_extra: true, Repite_mismo_extra_cada_niveles: 4, Bonificador_por_extra: 2,
            Otorga_dote: true,
            Extras: [{ Id_extra: 4, Extra: 'Fuego', Orden: 1, Subtipo: { Id: 9, Nombre: 'Fuego' } }],
            Subtipo_del_extra_de: { Id: 13, Nombre: 'Furia' },
            Extras_de: [{ Id: 12, Nombre: 'Ataque furtivo' }],
            Dotes_lista: [{ Id_dote: 11, Dote: 'Soltura con un arma', Id_extra: 0, Extra: null, Excluida: true }],
        })));
        component = crearComponente();
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnInit();

        let payload = (component as any).construirPayload();
        expect(payload.especial).toEqual(jasmine.objectContaining({
            subtipo_del_extra_de: 13, extras_de: [12], repite_mismo_extra_cada_niveles: 4, bonificador_por_extra: 2,
        }));
        expect(payload.extras).toEqual([jasmine.objectContaining({ id_extra: 4, id_subtipo: 9 })]);
        expect(payload.dotes_lista).toEqual([{ id_dote: 11, id_extra: 0, excluida: true }]);
        expect(component.dotesListaExcluidas).toBeTrue();
        expect(component.isDirty).toBeFalse();

        // Quitarlo todo manda los vacíos (sin las claves, la API conservaría lo que había).
        component.elegirReglaDeExtras('id_especial_subtipo', 0);
        component.quitarExtrasDe(component.extrasDe[0]);
        component.alternarDotesListaExcluidas();
        component.form.patchValue({ rep_mismo_extra: false, bonificador_extra: null });
        payload = (component as any).construirPayload();
        expect(payload.especial).toEqual(jasmine.objectContaining({
            subtipo_del_extra_de: null, extras_de: [], repite_mismo_extra_cada_niveles: null, bonificador_por_extra: null,
        }));
        expect(payload.dotes_lista).toEqual([{ id_dote: 11, id_extra: 0 }]);
        expect(component.isDirty).toBeTrue();

        component.anadirExtrasDe(13);
        expect((component as any).construirPayload().especial.extras_de).toEqual([13]);
    });

    it('solo da habilidades del catálogo: Artesanía 1 no pasa a la personalizada de su mismo id', () => {
        // En `rol_dev`, la habilidad 2 es Artesanía 1 y la personalizada 2, Autohipnosis; `especiales_habilidades` solo
        // apunta a `habilidades` (el contrato no tiene habilidades personalizadas en los especiales).
        component.ngOnDestroy();
        habilidadSvc.getHabilidades.and.returnValue(of([
            { Id_habilidad: 2, Nombre: 'Artesanía 1', Id_caracteristica: 4, Caracteristica: 'Inteligencia', Soporta_extra: true, Extras: [{ Id_extra: 1, Extra: 'Alfarería' }] },
        ]));
        habilidadSvc.getHabilidadesCustom.and.returnValue(of([
            { Id_habilidad: 2, Nombre: 'Autohipnosis', Id_caracteristica: 5, Caracteristica: 'Sabiduría', Soporta_extra: false, Extras: [] },
        ]));
        especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial({
            Habilidades: [{ Id_habilidad: 2, Habilidad: 'Artesanía 1', Id_extra: 1, Extra: 'Alfarería', Rangos: 2 }],
        })));
        component = crearComponente();
        component.modo = 'editar';
        component.idEspecial = 77;
        component.ngOnInit();

        const fila = component.habilidadRows[0];
        expect(fila.busqueda).toBe('Artesanía 1');
        expect(component.getHabilidadesFiltradas({ ...fila, busqueda: '' }).map((habilidad) => habilidad.Nombre)).toEqual(['Artesanía 1']);
        expect(component.getExtrasHabilidad(fila)).toEqual([{ Id_extra: 1, Extra: 'Alfarería' }]);
        expect((component as any).construirPayload().habilidades).toEqual([{ id_habilidad: 2, id_extra: 1, rangos: 2 }]);
        expect(component.isDirty).toBeFalse();
    });

    describe('las armas naturales de la aptitud (las garras del necrófago: GET /clases/habilidades/3103 de rol_dev)', () => {
        const GARRAS = normalizeEspecial({
            Id: 3103, Nombre: 'Garras (Necrófago)', Descripcion: 'Dos garras.', Oficial: true, Extra: true, Activa_extra: true,
            Bonificadores: { Armadura_natural: 0, CA: 0, Carisma: 0, Constitucion: 0, Destreza: 0, Fuerza: 0, Inteligencia: 0, Sabiduria: 0, Tamano_pasos: 0 },
            Flags_extra: { Da_CA: false, Da_RD: false, Da_armadura_natural: false, Da_velocidad: false, No_aplica: true },
            Extras: [{ Extra: '1d3', Id_extra: 154, Orden: 1 }, { Extra: '1d4', Id_extra: 155, Orden: 2 }],
            Habilidades: [],
            Armas_naturales: [{ Arma_natural: 'Garra', Cantidad: 2, Dano: null, Id_arma_natural: 2, Primaria: false, Texto: '2 garras (ataques secundarios)' }],
            Prerrequisitos: { actitud_prohibido: [], actitud_requerido: [] },
        });

        function editar(): void {
            especialSvc.getEspecialFresco.and.returnValue(of(GARRAS));
            component.modo = 'editar';
            component.idEspecial = 3103;
            component.ngOnChanges({
                modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
                idEspecial: { currentValue: 3103, previousValue: null, firstChange: false, isFirstChange: () => false },
            });
        }

        it('las carga al editar y, sin tocarlas, las manda igual (ida y vuelta)', () => {
            editar();
            expect(component.armasNaturales.map((fila) => [fila.id, fila.nombre, fila.cantidad, fila.dano, fila.primaria]))
                .toEqual([[2, 'Garra', 2, '', false]]);
            expect(component.isDirty).toBeFalse();
            expect((component as any).construirPayload().armas_naturales)
                .toEqual([{ id_arma_natural: 2, cantidad: 2, dano: null, primaria: false }]);
        });

        it('cambiarlas cuenta como cambio y va al cuerpo; quitarlas manda la lista vacía', () => {
            editar();
            component.cambiarArmasNaturales([{ ...component.armasNaturales[0], dano: '1d4' }]);
            expect(component.isDirty).toBeTrue();
            expect((component as any).construirPayload().armas_naturales)
                .toEqual([{ id_arma_natural: 2, cantidad: 2, dano: '1d4', primaria: false }]);
            component.cambiarArmasNaturales([]);
            expect((component as any).construirPayload().armas_naturales).toEqual([]);
        });

        it('un especial nuevo no da ninguna', () => {
            expect(component.armasNaturales).toEqual([]);
            expect((component as any).construirPayload().armas_naturales).toEqual([]);
        });

        it('no guarda una fila que no vale: lo dice y lleva al paso «Bonos»', async () => {
            editar();
            component.pasoActual = 2;
            component.cambiarArmasNaturales([{ ...component.armasNaturales[0], cantidad: 0 }]);
            await component.guardarEspecial();
            expect(especialSvc.actualizarEspecial).not.toHaveBeenCalled();
            expect(component.errores.mensajeDe('armas_naturales')).toBe('Garra: la cantidad va de 1 a 99.');
            expect(component.pasoActual).toBe(1);
        });
    });

    describe('la energía de cada extra, la dote que los ata y los extras compartidos (tanda 8z)', () => {
        const editar = (detalle: any) => {
            especialSvc.getEspecialFresco.and.returnValue(of(buildEspecial(detalle)));
            component.modo = 'editar';
            component.idEspecial = 77;
            component.ngOnChanges({
                modo: { currentValue: 'editar', previousValue: 'crear', firstChange: false, isFirstChange: () => false },
            });
        };
        const ELEMENTAL = {
            Nombre: 'Especialidad elemental',
            Extra: true,
            Extras: [
                { Id_extra: 4, Extra: 'Aire', Orden: 1, Energia: { Id: 6, Nombre: 'Electricidad' } },
                { Id_extra: 5, Extra: 'Tierra', Orden: 2, Energia: { Id: 7, Nombre: 'Ácido' } },
                { Id_extra: 8, Extra: 'Agua', Orden: 3 },
            ],
            Energia_de_la_dote: { Id: 40, Nombre: 'Alma de energía' },
            Extras_compartidos_con: { Id: 13, Nombre: 'Furia' },
        };

        it('en el alta, sin energías los extras no llevan la clave; con una, la llevan todos', () => {
            component.form.patchValue({ nombre: 'Aliento', extra: true });
            component.extraRows = [
                { uid: 'e1', id_extra: 4, orden: 1, busqueda: 'Aire', repetible: false, veces_maximas: null, id_energia: 0 },
                { uid: 'e2', id_extra: 5, orden: 2, busqueda: 'Tierra', repetible: false, veces_maximas: null, id_energia: 0 },
            ];
            let payload = (component as any).construirPayload();
            expect(payload.extras.every((extra: any) => !('id_energia' in extra))).toBeTrue();
            expect(payload.especial).toEqual(jasmine.objectContaining({ energia_de_la_dote: null, extras_compartidos_con: null }));

            component.extraRows[0].id_energia = 6;
            component.elegirReglaDeExtras('id_dote_energia', 40);
            component.elegirReglaDeExtras('id_especial_compartidos', 13);
            payload = (component as any).construirPayload();
            expect(payload.extras.map((extra: any) => [extra.id_extra, extra.id_energia])).toEqual([[4, 6], [5, null]]);
            expect(payload.especial).toEqual(jasmine.objectContaining({ energia_de_la_dote: 40, extras_compartidos_con: 13 }));
        });

        it('al modificar se cargan, se mandan sin tocar nada y se pueden quitar', () => {
            editar(ELEMENTAL);
            expect(component.extraRows.map((row) => [row.id_extra, row.id_energia])).toEqual([[4, 6], [5, 7], [8, 0]]);
            expect(component.form.controls.id_dote_energia.value).toBe(40);
            expect(component.form.controls.id_especial_compartidos.value).toBe(13);
            let payload = (component as any).construirPayload();
            expect(payload.extras.map((extra: any) => [extra.id_extra, extra.id_energia])).toEqual([[4, 6], [5, 7], [8, null]]);
            expect(payload.especial).toEqual(jasmine.objectContaining({ energia_de_la_dote: 40, extras_compartidos_con: 13 }));
            expect(component.isDirty).toBeFalse();

            component.extraRows = component.extraRows.map((row) => ({ ...row, id_energia: 0 }));
            component.elegirReglaDeExtras('id_dote_energia', 0);
            component.elegirReglaDeExtras('id_especial_compartidos', 0);
            payload = (component as any).construirPayload();
            // Las tenía: van a `null` para quitarlas (sin la clave, la API las conservaría).
            expect(payload.extras.map((extra: any) => extra.id_energia)).toEqual([null, null, null]);
            expect(payload.especial).toEqual(jasmine.objectContaining({ energia_de_la_dote: null, extras_compartidos_con: null }));
            expect(component.isDirty).toBeTrue();
        });

        it('el error de la API en la energía de un extra se señala en la lista de extras', async () => {
            especialSvc.crearEspecial.and.rejectWith(new ProfileApiError('Electricidad no es una energía.', '', 400, 'extras[0].id_energia'));
            component.form.patchValue({ nombre: 'Aliento', descripcion: 'Un aliento.', extra: true });
            component.extraRows = [{ uid: 'e1', id_extra: 4, orden: 1, busqueda: 'Aire', repetible: false, veces_maximas: null, id_energia: 3 }];
            (Swal.fire as jasmine.Spy).calls.reset();
            await component.guardarEspecial();
            expect(component.errores.mensajeDe('extras')).toBe('Electricidad no es una energía.');
            expect(component.pasoActual).toBe(2);
        });
    });
});
