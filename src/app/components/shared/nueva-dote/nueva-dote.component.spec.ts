import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Subject, of } from 'rxjs';
import Swal from 'sweetalert2';
import { ProfileApiError } from 'src/app/interfaces/user-account';
import { DoteService } from 'src/app/services/dote.service';
import { ExtraService } from 'src/app/services/extra.service';
import { HabilidadService } from 'src/app/services/habilidad.service';
import { ManualService } from 'src/app/services/manual.service';
import { UserService } from 'src/app/services/user.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { EscuelaConjurosService } from 'src/app/services/escuela-conjuros.service';
import { DeidadService } from 'src/app/services/deidad.service';
import { RacialService } from 'src/app/services/racial.service';
import { IdiomaService } from 'src/app/services/idioma.service';
import { SubtipoService } from 'src/app/services/subtipo.service';
import { ClaseService } from 'src/app/services/clase.service';
import { RazaService } from 'src/app/services/raza.service';
import { DominioService } from 'src/app/services/dominio.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { RegionService } from 'src/app/services/region.service';
import { TipoCriaturaService } from 'src/app/services/tipo-criatura.service';
import { GrupoArmaService } from 'src/app/services/grupo-arma.service';
import { GrupoArmaduraService } from 'src/app/services/grupo-armadura.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { EspecialService } from 'src/app/services/especial.service';
import { AlineamientoService } from 'src/app/services/alineamiento.service';
import { TamanoService } from 'src/app/services/tamano.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { PrerrequisitosTiposService } from 'src/app/services/prerrequisitos-tipos.service';
import { AptitudEspecialService } from 'src/app/services/aptitud-especial.service';
import { RazaCatalogosService } from 'src/app/services/raza-catalogos.service';
import { NuevaDoteComponent } from './nueva-dote.component';
import { normalizeDoteApi } from 'src/app/services/utils/dote-mapper';
import { IDA_Y_VUELTA } from 'src/testing/ida-y-vuelta-dotes-conjuros';
import { cuerpoComparable } from 'src/testing/cuerpo-de-catalogo';

describe('NuevaDoteComponent', () => {
    let component: NuevaDoteComponent;
    let fixture: ComponentFixture<NuevaDoteComponent>;

    const doteSvcMock = {
        getDotes: () => of([
            {
                Id: 1,
                Nombre: 'Ataque poderoso',
                Tipos: [{ Id: 1, Nombre: 'Combate', Usado: 1 }],
                Extras_soportados: {
                    Extra_arma: 1,
                    Extra_armadura_armaduras: 0,
                    Extra_armadura_escudos: 0,
                    Extra_armadura: 0,
                    Extra_escuela: 0,
                    Extra_habilidad: 0,
                },
                Extras_disponibles: {
                    Armas: [{ Id: 101, Nombre: 'Espada larga' }],
                    Armaduras: [],
                    Escuelas: [],
                    Habilidades: [],
                },
            },
            {
                Id: 2,
                Nombre: 'Especialización con escudo',
                Tipos: [{ Id: 1, Nombre: 'Combate', Usado: 1 }],
                Extras_soportados: {
                    Extra_arma: 0,
                    Extra_armadura_armaduras: 0,
                    Extra_armadura_escudos: 1,
                    Extra_armadura: 0,
                    Extra_escuela: 0,
                    Extra_habilidad: 0,
                },
                Extras_disponibles: {
                    Armas: [],
                    Armaduras: [
                        { Id: 301, Nombre: 'Cota de mallas', Es_escudo: false },
                        { Id: 302, Nombre: 'Escudo pesado', Es_escudo: true },
                    ],
                    Escuelas: [],
                    Habilidades: [],
                },
            },
        ]),
        crearDote: jasmine.createSpy('crearDote').and.resolveTo({ message: 'ok', idDote: 22, uid: 'uid-1' }),
    };

    const habilidadSvcMock = {
        getHabilidades: () => of([
            {
                Id_habilidad: 7,
                Nombre: 'Acrobacias',
                Soporta_extra: true,
                Extras: [{ Id_extra: 3, Extra: 'Cuerda floja' }],
            },
        ]),
        getHabilidadesCustom: () => of([]),
        habilidadesCustomMutadas$: new Subject<any>(),
    };

    const manualSvcMock = {
        getManuales: () => of([{ Id: 1, Nombre: 'Manual basico' }]),
    };

    const userSvcMock = {
        acl$: of({}),
        isLoggedIn$: of(true),
        CurrentUserUid: 'uid-1',
        can: () => true,
        getPermissionDeniedMessage: () => 'No dispones de los permisos necesarios para realizar esta acción. Puedes solicitar convertirte en master desde tu perfil.',
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NuevaDoteComponent,
                ReactiveFormsModule,
                NoopAnimationsModule,
                MatAutocompleteModule,
                MatButtonModule,
                MatCheckboxModule,
                MatChipsModule,
                MatFormFieldModule,
                MatIconModule,
                MatInputModule,
                MatRadioModule,
                MatSelectModule,
                MatTooltipModule,
            ],
            providers: [
                { provide: DoteService, useValue: doteSvcMock },
                { provide: PrerrequisitosTiposService, useValue: { cargar: () => Promise.resolve() } },
                { provide: ExtraService, useValue: { getExtras: () => of([{ Id: 55, Nombre: 'Planos' }]) } },
                { provide: HabilidadService, useValue: habilidadSvcMock },
                { provide: ManualService, useValue: manualSvcMock },
                { provide: UserService, useValue: userSvcMock },
                { provide: ArmaService, useValue: { getArmas: () => of([{ Id: 201, Nombre: 'Arco corto' }]) } },
                { provide: ArmaduraService, useValue: { getArmaduras: () => of([
                    { Id: 301, Nombre: 'Cota de mallas', Es_escudo: false },
                    { Id: 302, Nombre: 'Escudo pesado', Es_escudo: true },
                ]) } },
                { provide: EscuelaConjurosService, useValue: { getEscuelas: () => of([]) } },
                { provide: IdiomaService, useValue: { getIdiomas: () => of([]) } },
                { provide: DeidadService, useValue: { getDeidades: () => of([{ Id: 9, Nombre: 'Pelor' }]) } },
                { provide: RacialService, useValue: { getRaciales: () => of([{ Id: 4873, Nombre: 'Sigilo de poder: krau (magia)' }]) } },
                { provide: SubtipoService, useValue: { getSubtipos: () => of([{ Id: 4, Nombre: 'Sangre dracónica' }]) } },
                { provide: ClaseService, useValue: { getClases: () => of([]) } },
                { provide: RazaService, useValue: { getRazas: () => of([]) } },
                { provide: DominioService, useValue: { getDominios: () => of([]) } },
                { provide: RegionService, useValue: { getRegiones: () => of([]) } },
                { provide: PlantillaService, useValue: { getPlantillas: () => of([]) } },
                { provide: TipoCriaturaService, useValue: { getTiposCriatura: () => of([]) } },
                { provide: GrupoArmaService, useValue: { getGruposArmas: () => of([]) } },
                { provide: GrupoArmaduraService, useValue: { getGruposArmaduras: () => of([]) } },
                { provide: ConjuroService, useValue: { getConjuros: () => of([{ Id: 401, Nombre: 'Luz' }, { Id: 402, Nombre: 'Deseo' }]) } },
                { provide: EquipoService, useValue: {
                    getMateriales: () => of([{ Id: 3, Nombre: 'Adamantina' }, { Id: 4, Nombre: 'Plata alquímica' }]),
                    getCatalogos: () => of({ Tipos_dano: [{ Id: 1, Nombre: 'Contundente', Energia: false }, { Id: 6, Nombre: 'Fuego', Energia: true }, { Id: 7, Nombre: 'Frío', Energia: true }] }),
                } },
                { provide: EspecialService, useValue: { getEspeciales: () => of([
                    { Id: 8, Nombre: 'Musica de bardo', Extra: true, Activa_extra: false, Extras: [] },
                    { Id: 9, Nombre: 'Esquiva asombrosa', Extra: false, Activa_extra: false, Extras: [] },
                ]) } },
                { provide: AptitudEspecialService, useValue: { getAptitudesEspeciales: () => of([
                    { Id: 13, Nombre: 'Arma de aliento', Raciales: [], Especiales: [], Plantillas: [{ Id: 6, Nombre: 'Semidragón' }], Comodin: null },
                    { Id: 9, Nombre: 'Agarrón mejorado', Raciales: [{ Id: 47, Nombre: 'Agarrón mejorado (azotamentes)' }], Especiales: [], Plantillas: [], Comodin: null },
                ]) } },
                { provide: AlineamientoService, useValue: { getAlineamientosBasicosCatalogo: () => of([]) } },
                { provide: TamanoService, useValue: { getTamanos: () => of([
                    { Id: 1, Nombre: 'Pequeno', Modificador: 1, Modificador_presa: -4 },
                    { Id: 2, Nombre: 'Mediano', Modificador: 0, Modificador_presa: 0 },
                    { Id: 3, Nombre: 'Grande', Modificador: -1, Modificador_presa: 4 },
                ]) } },
                // `GET /actitudes`, tal como lo da la API de desarrollo.
                { provide: RazaCatalogosService, useValue: { getActitudes: () => of([
                    { Id: 1, Nombre: 'Legal' }, { Id: 2, Nombre: 'Neutral' }, { Id: 3, Nombre: 'Caótico' },
                    { Id: 4, Nombre: 'Bueno' }, { Id: 5, Nombre: 'Maligno' },
                ]) } },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(NuevaDoteComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('marca error si id_tipo e id_tipo2 son iguales', () => {
        component.form.controls.id_tipo.setValue(5);
        component.form.controls.id_tipo2.setValue(5);
        component.form.updateValueAndValidity();

        expect(component.form.hasError('tipos_iguales')).toBeTrue();
    });

    it('ofrece «Sin tipo secundario» con el id 0: el tipo 0 «Cualquiera» ya no sale en los tipos de las dotes', () => {
        expect(component.tiposDote[0]).toEqual({ Id: 0, Nombre: 'Sin tipo secundario' });
        expect(component.tiposPrimarios.some((tipo) => tipo.Id === 0)).toBeFalse();
        expect(component.form.controls.id_tipo2.value).toBe(0);
    });

    it('las actitudes de los prerrequisitos salen del catálogo, no de una lista escrita en el código', () => {
        expect(component.getCatalogoPrerrequisito('actitud_requerido')).toEqual([
            { id: 4, nombre: 'Bueno' }, { id: 3, nombre: 'Caótico' }, { id: 1, nombre: 'Legal' },
            { id: 5, nombre: 'Maligno' }, { id: 2, nombre: 'Neutral' },
        ]);
        expect(component.getCatalogoPrerrequisito('actitud_prohibido')).toBe(component.actitudesCatalogo);
    });

    it('detecta nombre duplicado normalizado', () => {
        component.form.controls.nombre.setValue('ataque PODEROSO');

        const error = (component as any).validarReglasDominio();
        expect(error).toContain('Ya existe una dote');
    });

    it('carga los catalogos de prerrequisitos en paralelo', async () => {
        const resolvers: Array<() => void> = [];
        const spy = spyOn<any>(component, 'asegurarCatalogo').and.callFake(() => new Promise<void>((resolve) => {
            resolvers.push(resolve);
        }));

        const pending = (component as any).asegurarCatalogosPrerrequisitos(['competencia_arma', 'dominio']);

        expect(spy.calls.count()).toBe(2);
        resolvers.forEach((resolve) => resolve());
        await pending;
    });

    it('sincroniza la seleccion confirmada sin colgar el flujo', async () => {
        component.selectorPrerrequisitosVisible = true;
        component.selectorPrerrequisitosTempKeys = ['ataque_base', 'dote'];
        component.prerrequisitoEditorHost = {
            prepareTypes: jasmine.createSpy('prepareTypes').and.callFake(async (types: string[]) => {
                component.onPrerrequisitosSeleccionadosChange(types as any);
                component.onPrerrequisitosRowsChange([
                    {
                        uid: 'pre-1',
                        tipo: 'ataque_base',
                        id: 0,
                        valor: 1,
                        opcional: 0,
                        id_extra: null,
                        repetido: 1,
                        requiere_extra: false,
                        salvacion_tipo: 'fortaleza',
                    },
                    {
                        uid: 'pre-2',
                        tipo: 'dote',
                        id: 1,
                        valor: 1,
                        opcional: 0,
                        id_extra: 0,
                        repetido: 2,
                        requiere_extra: false,
                        salvacion_tipo: 'fortaleza',
                    },
                ]);
            }),
        } as any;

        await component.confirmarSelectorPrerrequisitos();

        expect(component.prerrequisitoEditorHost?.prepareTypes).toHaveBeenCalledWith(['ataque_base', 'dote']);
        expect(component.prerrequisitosSeleccionados).toEqual(['ataque_base', 'dote']);
        expect(component.prerrequisitosEditor.length).toBe(2);
        expect(component.selectorPrerrequisitosVisible).toBeFalse();
        expect(component.confirmandoSelectorPrerrequisitos).toBeFalse();
    });

    it('considera pendientes los prerrequisitos incompletos', () => {
        component.prerrequisitosSeleccionados = ['habilidad'];
        component.prerrequisitosEditor = [{
            uid: 'pre-1',
            tipo: 'habilidad',
            id: 0,
            valor: 2,
            opcional: 0,
            id_extra: null,
            repetido: 1,
            requiere_extra: false,
            salvacion_tipo: 'fortaleza',
        }];

        expect(component.prerrequisitosPendientes).toBeTrue();
    });

    it('la deidad, el subtipo y el conjuro que hay que poder lanzar se eligen de su catálogo (API 1.79.0)', async () => {
        ['deidad', 'subtipo', 'poder_lanzar_conjuro'].forEach((tipo) =>
            expect(component.prerrequisitoOpciones.some((item) => item.key === tipo)).withContext(tipo).toBeTrue());
        await (component as any).asegurarCatalogosPrerrequisitos(['deidad', 'subtipo', 'poder_lanzar_conjuro']);

        expect(component.getCatalogoPrerrequisito('deidad').map((item) => item.nombre)).toEqual(['Pelor']);
        expect(component.getCatalogoPrerrequisito('subtipo').map((item) => item.nombre)).toEqual(['Sangre dracónica']);
        expect(component.getCatalogoPrerrequisito('poder_lanzar_conjuro')).toBe(component.conjurosCatalogo);
    });

    it('ofrece la aptitud especial con las aptitudes de su catálogo, no con los especiales de clase', async () => {
        expect(component.prerrequisitoOpciones.some((item) => item.key === 'aptitud_especial')).toBeTrue();
        // La deidad tutelar (Bendecido por Tem-Et-Nu, Tormenta de arena, pág. 49), como en las clases.
        expect(component.prerrequisitoOpciones.some((item) => item.key === 'deidad')).toBeTrue();
        // Lo que confirma el jugador o el máster, también en las dotes; ser ex de otra clase, solo en las clases (tanda 8d).
        expect(component.prerrequisitoOpciones.some((item) => item.key === 'narrativo')).toBeTrue();
        expect(component.prerrequisitoOpciones.some((item) => item.key === 'ex_clase')).toBeFalse();

        await (component as any).asegurarCatalogo('aptitudes_especiales');

        expect(component.getCatalogoPrerrequisito('aptitud_especial')).toEqual([
            { id: 9, nombre: 'Agarrón mejorado' },
            { id: 13, nombre: 'Arma de aliento' },
        ]);
    });

    it('guarda la aptitud especial con su Id_aptitud_especial', async () => {
        await (component as any).asegurarCatalogo('aptitudes_especiales');
        component.prerrequisitosEditor = [{
            uid: 'apt',
            tipo: 'aptitud_especial',
            id: 13,
            valor: 1,
            opcional: 0,
            id_extra: null,
            repetido: 1,
            requiere_extra: false,
            salvacion_tipo: 'fortaleza',
        }];

        expect((component as any).construirPrerrequisitosPayload()).toEqual({
            aptitud_especial: [{ Id_aptitud_especial: 13, Aptitud_especial: 'Arma de aliento' }],
        });
    });

    it('detecta si un especial permite extra', async () => {
        await (component as any).asegurarCatalogo('especiales');

        expect(component.especialCatalogoPermiteExtra(8)).toBeTrue();
        expect(component.especialCatalogoPermiteExtra(9)).toBeFalse();
    });

    it('usa el catalogo del tipo de extra de la dote requerida', async () => {
        await (component as any).asegurarCatalogo('armas');

        expect(component.doteCatalogoPermiteExtra(1)).toBeTrue();
        expect(component.getOpcionesExtraDote(1)).toEqual([{ id: 101, nombre: 'Espada larga' }]);
    });

    it('los extras de las dotes de monstruo: una familia más, exclusiva, sin lista que elegir, y van en el cuerpo', () => {
        component.onExtraTipoSeleccionado('extra_arma');
        component.onExtraTipoSeleccionado('extra_sortilega');
        expect(component.extraTipoSeleccionado).toBe('extra_sortilega');
        expect(component.form.controls.extra_arma.value).toBeFalse();
        expect(component.requiereSelectorExtras).toBeFalse();
        component.form.controls.extra_arma.setValue(true);
        component.form.updateValueAndValidity();
        expect(component.form.hasError('extra_tipo_exclusivo')).toBeTrue();
        component.form.controls.extra_arma.setValue(false);
        const dote = (component as any).buildPayload().dote;
        expect([dote.extra_arma_natural, dote.extra_ataque_especial, dote.extra_sortilega]).toEqual([undefined, undefined, true]);
        component.limpiarTipoExtra();
        expect(component.extraTipoSeleccionado).toBe('');
    });

    it('una de sus clases lanzadoras (tanda 8m): sin lista, con el espacio y los conocidos de más, y siempre en el cuerpo', () => {
        let dote = (component as any).buildPayload().dote;
        expect([dote.extra_clase_lanzadora, dote.espacio_conjuro_adicional, dote.conjuros_conocidos_adicionales]).toEqual([false, false, 0]);

        component.onExtraTipoSeleccionado('extra_clase_lanzadora');
        expect(component.extraTipoSeleccionado).toBe('extra_clase_lanzadora');
        expect(component.requiereSelectorExtras).toBeFalse();
        expect(component.extraSinLista).toBeTrue();
        component.form.controls.espacio_conjuro_adicional.setValue(true);
        component.form.controls.conjuros_conocidos_adicionales.setValue(2);
        dote = (component as any).buildPayload().dote;
        expect([dote.extra_clase_lanzadora, dote.espacio_conjuro_adicional, dote.conjuros_conocidos_adicionales]).toEqual([true, true, 2]);
        expect((component as any).buildPayload().extras_disponibles).toEqual(jasmine.objectContaining({ armas: [], conjuros: [] }));

        component.form.controls.extra_arma.setValue(true);
        component.form.updateValueAndValidity();
        expect(component.form.hasError('extra_tipo_exclusivo')).toBeTrue();
        component.form.controls.extra_arma.setValue(false);
        component.form.controls.conjuros_conocidos_adicionales.setValue(-1);
        expect(component.form.controls.conjuros_conocidos_adicionales.invalid).toBeTrue();

        // Otra familia la apaga y vacía lo que da en la clase (la API rechaza el espacio y los conocidos sin ella).
        component.onExtraTipoSeleccionado('extra_dominio');
        dote = (component as any).buildPayload().dote;
        expect([dote.extra_clase_lanzadora, dote.espacio_conjuro_adicional, dote.conjuros_conocidos_adicionales]).toEqual([false, false, 0]);
        expect(component.form.controls.espacio_conjuro_adicional.value).toBeFalse();
    });

    it('al modificar, rellena la clase lanzadora con la dote de la API (tanda 8m)', () => {
        (component as any).hidratarDesdeDote({
            Id: 3500, Nombre: 'Conocimiento de conjuros', Tipos: [], Manual: { Id: 1, Pagina: 1 },
            Extras_soportados: { Extra_clase_lanzadora: 1 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Espacio_conjuro_adicional: false, Conjuros_conocidos_adicionales: 2, Prerrequisitos: {},
        });
        expect(component.extraTipoSeleccionado).toBe('extra_clase_lanzadora');
        expect([component.form.controls.espacio_conjuro_adicional.value, component.form.controls.conjuros_conocidos_adicionales.value])
            .toEqual([false, 2]);
        const dote = (component as any).buildPayload().dote;
        expect([dote.extra_clase_lanzadora, dote.espacio_conjuro_adicional, dote.conjuros_conocidos_adicionales]).toEqual([true, false, 2]);
    });

    it('cada familia de extra, de su fila de la tabla: lista, nombre y elementos (revisión de duplicados de la 8h)', async () => {
        const familias = (component as any).familiasDelFormulario;
        expect((component as any).getExtrasPayloadKeyFromExtraTipo('extra_energia')).toBe('energias');
        expect((component as any).getExtrasPayloadKeyFromExtraTipo('extra_clase_lanzadora')).toBe('');
        expect((component as any).getExtrasPayloadKeyFromExtraTipo('')).toBe('');
        expect((component as any).getEtiquetaTipoExtra('extra_energia')).toBe('energías');
        expect((component as any).getItemsSelectorExtrasPorTipo('')).toEqual([]);
        expect((component as any).getItemsSelectorExtrasPorTipo('extra_sortilega')).toEqual([]);
        await (component as any).asegurarCatalogoExtraTipo('extra_arma');
        expect((component as any).getItemsSelectorExtrasPorTipo('extra_arma').map((item: any) => item.id)).toEqual([201]);
        // Las de la criatura (sin lista) y las elecciones sin lista obligada no llevan lista.
        expect(Object.keys(familias).filter((clave) => familias[clave].lista === null))
            .toEqual(['extra_arma_natural', 'extra_ataque_especial', 'extra_sortilega', 'extra_clase_lanzadora', 'extra_dominio']);
        expect((component as any).esExtraFamilyKey('toString')).toBeFalse();
        expect((component as any).esExtraFamilyKey('extra_clase_lanzadora')).toBeTrue();
    });

    it('lo que se elige al tomarla (tanda 8h): conjuro con sus restricciones y su pareja sortílega, dominio, material y energía', async () => {
        component.onExtraTipoSeleccionado('extra_conjuro');
        component.form.controls.extra_conjuro_tipo.setValue('arcano');
        component.form.controls.extra_conjuro_nivel_maximo.setValue(8);
        component.form.controls.extra_conjuro_coste_material_maximo.setValue(1);
        component.form.controls.extra_conjuro_sin_coste_px.setValue(true);
        let payload = (component as any).buildPayload();
        expect([payload.dote.extra_conjuro_tipo, payload.dote.extra_conjuro_nivel_maximo, payload.dote.extra_conjuro_coste_material_maximo,
            payload.dote.extra_conjuro_sin_coste_px]).toEqual(['arcano', 8, 1, true]);
        // Con la sortílega, ni tipo ni nivel (Q3 de las correcciones): una aptitud sortílega no es arcana ni divina.
        component.onConjuroAdmiteSortilega(true);
        expect(component.extraTipoSeleccionado).toBe('extra_conjuro');
        expect(component.conjuroAdmiteSortilega).toBeTrue();
        expect(component.requiereSelectorExtras).toBeFalse();
        component.form.updateValueAndValidity();
        expect(component.form.hasError('extra_tipo_exclusivo')).toBeFalse();
        component.form.controls.extra_conjuro_tipo.setValue('arcano');
        payload = (component as any).buildPayload();
        expect([payload.dote.extra_conjuro, payload.dote.extra_sortilega, payload.dote.extra_conjuro_tipo, payload.dote.extra_conjuro_nivel_maximo,
            payload.dote.extra_conjuro_sin_coste_px]).toEqual([true, true, null, null, true]);
        expect([payload.dote.extra_dominio, payload.dote.extra_material, payload.dote.extra_energia, payload.dote.resistencia_energia])
            .toEqual([false, false, false, 0]);

        // Su lista es opcional: se puede confirmar vacía.
        await component.abrirSelectorExtras();
        expect(component.itemsSelectorExtrasActual.map((item) => item.id)).toEqual([402, 401]);
        expect(component.puedeConfirmarSelectorExtras).toBeTrue();
        component.toggleExtraTemporal(401, true);
        component.confirmarSelectorExtras();
        expect((component as any).buildPayload().extras_disponibles.conjuros).toEqual([401]);

        // Otra familia apaga la anterior y vacía sus restricciones; la energía lleva su resistencia y su lista.
        component.onExtraTipoSeleccionado('extra_energia');
        expect(component.form.controls.extra_conjuro_tipo.value).toBe('');
        expect([component.form.controls.extra_conjuro_coste_material_maximo.value, component.form.controls.extra_conjuro_sin_coste_px.value])
            .toEqual([null, false]);
        expect(component.requiereSelectorExtras).toBeTrue();
        component.form.controls.resistencia_energia.setValue(10);
        await component.abrirSelectorExtras();
        expect(component.itemsSelectorExtrasActual.map((item) => item.nombre)).toEqual(['Frío', 'Fuego']);
        component.toggleExtraTemporal(6, true);
        component.confirmarSelectorExtras();
        payload = (component as any).buildPayload();
        expect([payload.dote.extra_conjuro, payload.dote.extra_energia, payload.dote.resistencia_energia, 'extra_conjuro_tipo' in payload.dote])
            .toEqual([false, true, 10, false]);
        expect(payload.extras_disponibles.energias).toEqual([6]);
        expect(payload.extras_disponibles.conjuros).toEqual([]);

        component.onExtraTipoSeleccionado('extra_material');
        expect(component.form.controls.resistencia_energia.value).toBeNull();
        await component.abrirSelectorExtras();
        expect(component.itemsSelectorExtrasActual.map((item) => item.id)).toEqual([3, 4]);
        component.cerrarSelectorExtras();
        component.onExtraTipoSeleccionado('extra_dominio');
        expect(component.extraSinLista).toBeTrue();
        expect((component as any).buildPayload().dote.extra_dominio).toBeTrue();
    });

    it('al modificar, rellena lo que se elige al tomarla con la dote de la API (tanda 8h)', () => {
        (component as any).hidratarDesdeDote({
            Id: 3439, Nombre: 'Conjuro de familiar', Tipos: [], Manual: { Id: 1, Pagina: 1 },
            Extras_soportados: { Extra_conjuro: 1, Extra_sortilega: 0 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Conjuro_elegido: { Tipo: 'arcano', Nivel_maximo: 8, Coste_material_maximo: 1, Sin_coste_px: true, Conjuros: [] },
            Resistencia_energia: 0, Prerrequisitos: {},
        });
        expect(component.extraTipoSeleccionado).toBe('extra_conjuro');
        expect([component.form.controls.extra_conjuro_tipo.value, component.form.controls.extra_conjuro_nivel_maximo.value,
            component.form.controls.extra_conjuro_coste_material_maximo.value, component.form.controls.extra_conjuro_sin_coste_px.value])
            .toEqual(['arcano', 8, 1, true]);
        (component as any).hidratarDesdeDote({
            Id: 3092, Nombre: 'Resistencia a la energía', Tipos: [], Manual: { Id: 1, Pagina: 1 },
            Extras_soportados: { Extra_energia: 1 },
            Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [], Energias: [{ Id: 6, Nombre: 'Fuego' }] },
            Resistencia_energia: 10, Prerrequisitos: {},
        });
        expect(component.extraTipoSeleccionado).toBe('extra_energia');
        expect(component.form.controls.resistencia_energia.value).toBe(10);
        expect(component.extrasSeleccionados.energias).toEqual([6]);
    });

    it('edita los grupos de dotes excluyentes: los carga al modificar, los manda por su nombre y sugiere los que ya existen (exclusiva)', () => {
        expect(component.prerrequisitoOpciones.some((item) => item.key === 'exclusiva')).toBeTrue();
        (component as any).actualizarCatalogoDotesPrerrequisito([
            { Id: 20, Nombre: 'Herencia de fuego', Prerrequisitos: { exclusiva: [{ Id_grupo: 1, Grupo: 'Herencia planaria', Dotes: [] }] } },
            { Id: 21, Nombre: 'Linaje rojo', Prerrequisitos: { exclusiva: [{ Id_grupo: 2, Grupo: 'Linaje dracónico', Dotes: [] }] } },
            { Id: 22, Nombre: 'Herencia de agua', Prerrequisitos: { exclusiva: [{ Id_grupo: 1, Grupo: 'Herencia planaria', Dotes: [] }] } },
        ] as any);
        expect(component.prerrequisitosCatalogContext.getTextSuggestions?.('exclusiva')).toEqual(['Herencia planaria', 'Linaje dracónico']);
        expect(component.prerrequisitosCatalogContext.getTextSuggestions?.('narrativo')).toEqual([]);

        (component as any).hidratarDesdeDote({
            Id: 22, Nombre: 'Herencia de agua', Tipos: [], Manual: { Id: 1, Pagina: 39 },
            Extras_soportados: {}, Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Prerrequisitos: { exclusiva: [{ Id_grupo: 1, Grupo: 'Herencia planaria', Dotes: [{ Id_dote: 20, Nombre: 'Herencia de fuego' }], Frase: 'No tener otra…' }] },
        });
        expect(component.prerrequisitosSeleccionados).toEqual(['exclusiva']);
        expect(component.prerrequisitosEditor.map((fila) => fila.texto)).toEqual(['Herencia planaria']);
        expect(component.prerrequisitosConservados).toEqual([]);
        expect((component as any).construirPrerrequisitosPayload()).toEqual({ exclusiva: [{ Grupo: 'Herencia planaria' }] });
    });

    it('al modificar, manda también los requisitos que el formulario no ofrece (la API borra los que no recibe)', () => {
        const ficha = { Clave: 'idiomas_minimos', Valor: 3, Cantidad: 1, Opcional: 0, Frase: 'Hablar tres idiomas o más' };
        (component as any).hidratarDesdeDote({
            Id: 22, Nombre: 'Amazona', Tipos: [], Manual: { Id: 1, Pagina: 39 },
            Extras_soportados: {}, Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
            Prerrequisitos: {
                ficha: [ficha], dg: [{ Cantidad: 4, Opcional: 0, Frase: '4 DG' }],
                genero: [{ Id_genero: 2, Genero_nombre: 'Hembra', Opcional: 0, Frase: 'Hembra' }],
                esencia_minima: [{ Cantidad: 1, Frase: 'Reserva de esencia 1' }],
            },
        });
        expect(component.prerrequisitosSeleccionados).toEqual(['dg']);
        expect(component.prerrequisitosConservados.map((c) => c.frase)).toEqual(['Hablar tres idiomas o más', 'Hembra']);
        // Los de Magic of Incarnum no: los conserva la API.
        expect((component as any).construirPrerrequisitosPayload()).toEqual({
            dg: [{ Cantidad: 4 }], ficha: [ficha], genero: [{ Id_genero: 2 }],
        });
        component.quitarPrerrequisitoConservado(0);
        expect((component as any).construirPrerrequisitosPayload().ficha).toBeUndefined();
    });

    it('filtra escudos y armaduras segun los subtipos activos', async () => {
        component.form.controls.extra_armadura_armaduras.setValue(true);
        component.form.controls.extra_armadura_escudos.setValue(false);
        await (component as any).asegurarCatalogo('armaduras');

        expect(component.itemsSelectorExtrasActual.map((item) => item.nombre)).toEqual(['Cota de mallas']);

        component.onSubtipoArmaduraChange('escudos', true);

        expect(component.itemsSelectorExtrasActual.map((item) => item.nombre)).toEqual(['Cota de mallas', 'Escudo pesado']);
    });

    it('limita a escudos los extras de una dote prerrequisito con soporte solo de escudos', async () => {
        await (component as any).asegurarCatalogo('armaduras');

        expect(component.getOpcionesExtraDote(2)).toEqual([{ id: 302, nombre: 'Escudo pesado' }]);
    });

    it('los extras de una dote prerrequisito salen de opcionesDeExtraDeDote: los que lista o, de todo el catálogo, los del catálogo', async () => {
        await (component as any).asegurarCatalogo('armas');
        (component as any).opcionesExtraDotePorId = new Map();
        component.dotesExistentes = [
            ...component.dotesExistentes,
            { Id: 3, Nombre: 'Soltura con un arma', Extras_soportados: { Extra_arma: 1 },
              Extras_disponibles: { Armas: [{ Id: 101, Nombre: 'Espada larga' }] }, Extras_de_todo_el_catalogo: { Armas: true } } as any,
            { Id: 4, Nombre: 'Abrir chakra', Extras_soportados: { Extra_chakra: 1 },
              Extras_disponibles: { Chakras: [{ Id: 7, Nombre: 'Corona' }] } } as any,
        ];

        expect(component.getOpcionesExtraDote(1)).toEqual([{ id: 101, nombre: 'Espada larga' }]);
        expect(component.getOpcionesExtraDote(3)).toEqual([{ id: 201, nombre: 'Arco corto' }]);
        // El chakra y la fusión no se ofrecen en este formulario.
        expect(component.getOpcionesExtraDote(4)).toEqual([]);
    });

    it('carga tamanos desde el catalogo dedicado y no desde razas', async () => {
        await (component as any).asegurarCatalogo('tamanos');

        expect(component.tamanosCatalogo).toEqual([
            { id: 3, nombre: 'Grande' },
            { id: 2, nombre: 'Mediano' },
            { id: 1, nombre: 'Pequeno' },
        ]);
    });

    it('prioriza Compendio de dotes como manual por defecto cuando existe', () => {
        component.manuales = [
            { Id: 1, Nombre: 'Manual basico' } as any,
            { Id: 7, Nombre: 'Compendio de dotes' } as any,
        ];
        component.form.controls.id_manual.setValue(0);

        (component as any).sincronizarManualSeleccionado();

        expect(component.form.controls.id_manual.value).toBe(7);
    });

    it('el manual sale del buscador común de catálogos, con sus opciones', () => {
        expect(component.manualesOpciones).toEqual([{ id: 1, nombre: 'Manual basico' }]);
        component.seleccionarManual(1);
        expect(component.form.controls.id_manual.value).toBe(1);
    });

    describe('habilidades del catálogo y personalizadas con el mismo id', () => {
        // En `rol_dev`, la habilidad 2 es Artesanía 1 (con extras) y la personalizada 2, Autohipnosis (sin extras).
        const artesania = {
            Id_habilidad: 2, Nombre: 'Artesanía 1', Soporta_extra: true,
            Extras: [{ Id_extra: 1, Extra: 'Alfarería' }, { Id_extra: 2, Extra: 'Alquimia' }],
        };
        const autohipnosis = { Id_habilidad: 2, Nombre: 'Autohipnosis', Soporta_extra: false, Extras: [] };

        beforeEach(() => {
            // TestBed inyecta una copia del doble (`useValue`): se cambia la copia y se crea el formulario otra vez.
            const habilidades = TestBed.inject(HabilidadService) as any;
            habilidades.getHabilidades = () => of([artesania]);
            habilidades.getHabilidadesCustom = () => of([autohipnosis]);
            fixture.destroy();
            fixture = TestBed.createComponent(NuevaDoteComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        const selectorDeLaFila = () => TestbedHarnessEnvironment.loader(fixture)
            .getHarness(MatSelectHarness.with({ ancestor: '.skill-grid.row', selector: '.skill-habilidad mat-select' }));
        const otorgadas = () => (component as any).buildPayload().habilidades_otorgadas
            .map((item: any) => ({ id_habilidad: item.id_habilidad, custom: item.custom }));

        it('elegir Artesanía 1 la otorga del catálogo, no la personalizada de su id', async () => {
            const selector = await selectorDeLaFila();
            await selector.open();
            await selector.clickOptions({ text: 'Artesanía 1' });

            expect(otorgadas()).toEqual([{ id_habilidad: 2, custom: false }]);
            expect(component.getExtrasDeHabilidad(component.habilidadesOtorgadasEditor[0] as any).map((extra) => extra.Extra))
                .toEqual(['Alfarería', 'Alquimia']);
        });

        it('elegir Autohipnosis la otorga personalizada, sin los extras de Artesanía 1', async () => {
            const selector = await selectorDeLaFila();
            await selector.open();
            await selector.clickOptions({ text: 'Autohipnosis (custom)' });

            expect(otorgadas()).toEqual([{ id_habilidad: 2, custom: true }]);
            expect(component.habilidadPermiteExtra(component.habilidadesOtorgadasEditor[0] as any)).toBeFalse();
            // La fila se pinta de nuevo (otra fila, sin `trackBy`): se vuelve a buscar su selector.
            expect(await (await selectorDeLaFila()).getValueText()).toBe('Autohipnosis (custom)');
        });

        it('una dote cargada con Autohipnosis la enseña y la guarda personalizada', async () => {
            const servicio = TestBed.inject(DoteService) as any;
            servicio.getDoteFresco = jasmine.createSpy('getDoteFresco').and.returnValue(of(normalizeDoteApi({
                ...IDA_Y_VUELTA.dotes[0].get,
                Habilidades_otorgadas: [{ Id_habilidad: 2, Habilidad: 'Autohipnosis', Id_extra: -1, Extra: '', Rangos: 2, Custom: true }],
            })));
            component.modo = 'editar';
            component.idDote = IDA_Y_VUELTA.dotes[0].get.Id;
            component.ngOnChanges({ idDote: {} as any });
            for (let intento = 0; intento < 50 && component.edicion.cargando; intento++)
                await new Promise((resolver) => setTimeout(resolver, 10));
            fixture.detectChanges();

            expect(await (await selectorDeLaFila()).getValueText()).toBe('Autohipnosis (custom)');
            expect(otorgadas()).toEqual([{ id_habilidad: 2, custom: true }]);
            expect(component.edicion.hayCambios).toBeFalse();
        });

        it('los prerrequisitos y los extras de habilidad solo ofrecen las del catálogo (sus tablas apuntan a `habilidades`)', () => {
            expect(component.habilidadesCatalogoPrerrequisito.map((item) => item.nombre)).toEqual(['Artesanía 1']);
            expect(component.extrasDeHabilidad(2).map((item) => item.nombre)).toEqual(['Alfarería', 'Alquimia']);
            expect(component.habilidadCatalogoPermiteExtra(2)).toBeTrue();
            expect((component as any).getItemsSelectorExtrasPorTipo('extra_habilidad').map((item: any) => item.nombre)).toEqual(['Artesanía 1']);
        });
    });

    describe('«Modificar dote»', () => {
        // TestBed inyecta una copia del doble (`useValue`): los espías van en la instancia inyectada.
        const servicio = () => TestBed.inject(DoteService) as any;

        async function abrir(get: any): Promise<void> {
            servicio().getDoteFresco = jasmine.createSpy('getDoteFresco').and.returnValue(of(normalizeDoteApi(get)));
            component.modo = 'editar';
            component.idDote = get.Id;
            component.ngOnChanges({ idDote: {} as any });
            // La dote llega después de cargar los catálogos que necesita (promesas encadenadas): se espera a que acabe.
            for (let intento = 0; intento < 50 && component.edicion.cargando; intento++)
                await new Promise((resolver) => setTimeout(resolver, 10));
        }

        IDA_Y_VUELTA.dotes.forEach(({ id, nombre, get, cuerpo }) => {
            it(`guardar sin cambios «${nombre}» (${id}) manda el cuerpo que devuelve el mismo GET`, async () => {
                await abrir(get);

                expect(component.edicion.cargando).toBeFalse();
                expect(component.edicion.hayCambios).toBeFalse();
                expect(cuerpoComparable((component as any).buildPayload(), cuerpo)).toEqual(cuerpoComparable(cuerpo, cuerpo));
            });
        });

        it('guarda con PUT, avisa con el aviso común y devuelve la dote de la API', async () => {
            const { get } = IDA_Y_VUELTA.dotes[0];
            servicio().actualizarDote = jasmine.createSpy('actualizarDote')
                .and.resolveTo({ message: 'Dote actualizada exitosamente', idDote: get.Id, dote: normalizeDoteApi(get) });
            await abrir(get);
            const actualizada = jasmine.createSpy('doteActualizada');
            const cerrar = jasmine.createSpy('cerrar');
            component.doteActualizada.subscribe(actualizada);
            component.cerrar.subscribe(cerrar);
            spyOn(Swal, 'fire').and.resolveTo({} as any);

            await component.guardarDote();

            expect(servicio().actualizarDote).toHaveBeenCalledWith(get.Id, jasmine.any(Object));
            expect((Swal.fire as jasmine.Spy).calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({
                icon: 'success', title: 'Dote actualizada', text: 'Dote actualizada exitosamente',
            }));
            expect(actualizada).toHaveBeenCalledWith(jasmine.objectContaining({ Id: get.Id }));
            expect(cerrar).toHaveBeenCalled();
        });

        it('el error de la API va al marco y, con su campo, al campo', async () => {
            const { get } = IDA_Y_VUELTA.dotes[0];
            servicio().actualizarDote = jasmine.createSpy('actualizarDote').and.rejectWith(
                new ProfileApiError('Ya existe una dote con ese nombre.', 'nombre_duplicado', 409, 'dote.nombre'));
            await abrir(get);

            await component.guardarDote();

            expect(component.errorDelMarco).toBe('Ya existe una dote con ese nombre.');
            expect(component.errores.textoDe('nombre', 'por defecto')).toBe('Ya existe una dote con ese nombre.');
        });

        it('su propio nombre no cuenta como repetido', async () => {
            await abrir({ ...IDA_Y_VUELTA.dotes[0].get, Id: 1, Nombre: 'Ataque poderoso' });
            expect((component as any).validarReglasDominio()).not.toContain('Ya existe una dote');
        });

        it('tanda 8b: con qué armadura se pierde la velocidad y los grados de un especial, sin filas de modificador', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({
                ...get,
                Modificadores: { ...(get.Modificadores ?? {}), Correr: 20, Pierde_armadura: 3 },
                Grados_especial: [{ Id_especial: 12, Especial: 'Ataque furtivo', Cantidad: 1 }],
            });

            expect(component.modificadoresEditor.some((mod) => mod.key === 'pierde_armadura')).toBeFalse();
            expect(component.muestraPierdeArmadura).toBeTrue();
            expect(component.form.controls.pierde_armadura.value).toBe(3);
            expect(component.gradosEspecialEditor).toEqual([{ id_especial: 12, cantidad: 1 }]);
            expect(component.edicion.hayCambios).toBeFalse();
            let payload = (component as any).buildPayload();
            expect(payload.modificadores).toEqual(jasmine.objectContaining({ correr: 20, Pierde_armadura: 3 }));
            expect(payload.grados_especial).toEqual([{ id_especial: 12, cantidad: 1 }]);

            // Quitarlos manda el 0 y la lista vacía, para borrarlos.
            component.form.controls.pierde_armadura.setValue(0);
            component.eliminarGradoEspecial(0);
            payload = (component as any).buildPayload();
            expect(payload.modificadores.Pierde_armadura).toBe(0);
            expect(payload.grados_especial).toEqual([]);
        });

        it('un punto de golpe por cada tantos DG es una fila, y quitarla manda el 0 (la API lo conservaría)', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({ ...get, Modificadores: { Pg_por_dg_divisor: 2 } });
            expect(component.modificadoresEditor).toEqual([{ key: 'pg_por_dg_divisor', value: 2 }]);
            expect(component.edicion.hayCambios).toBeFalse();
            const divisor = () => (component as any).buildPayload().modificadores.pg_por_dg_divisor;
            expect(divisor()).toBe(2);
            component.onModificadorChange(0, { key: 'pg_a', value: 3 });
            expect(divisor()).toBe(0);
        });

        it('sin un punto de golpe por cada tantos DG ni antes ni ahora, no se manda', async () => {
            await abrir(IDA_Y_VUELTA.dotes[0].get);
            expect('pg_por_dg_divisor' in (component as any).buildPayload().modificadores).toBeFalse();
        });

        it('«Lanzar conjuros del nivel máximo de una clase» es una fila que se cambia, no un requisito que se conserva', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({ ...get, Prerrequisitos: { lanzar_nivel_maximo: [{ Tipo: 'arcano', Opcional: 0, Frase: 'x' }] } });
            expect(component.prerrequisitosConservados).toEqual([]);
            expect(component.edicion.hayCambios).toBeFalse();
            expect((component as any).buildPayload().prerrequisitos.lanzar_nivel_maximo).toEqual([{ Tipo: 'arcano' }]);
        });

        it('los puntos de poder van en sus campos, sin filas de modificador, y se quitan con un 0', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({ ...get, Modificadores: { ...(get.Modificadores ?? {}), Puntos_poder: 2, Puntos_poder_crece: 1, Puntos_poder_por_dote: 0, Puntos_poder_id_tipo_dote: 0 } });
            expect(component.modificadoresEditor.some((mod) => mod.key.startsWith('puntos_poder'))).toBeFalse();
            expect(component.edicion.hayCambios).toBeFalse();
            const puntos = () => {
                const { Puntos_poder, Puntos_poder_crece, Puntos_poder_por_dote, Puntos_poder_id_tipo_dote } = (component as any).buildPayload().modificadores;
                return [Puntos_poder, Puntos_poder_crece, Puntos_poder_por_dote, Puntos_poder_id_tipo_dote];
            };
            expect(puntos()).toEqual([2, 1, 0, 0]);
            // Sin puntos propios no crecen; los de cada dote de un tipo van con su tipo (la API pide los dos).
            component.form.patchValue({ puntos_poder: 0, puntos_poder_id_tipo_dote: 1 });
            expect(puntos()).toEqual([0, 0, 0, 0]);
            expect((component as any).validarReglasDominio()).toContain('Faltan los puntos de poder');
            component.form.patchValue({ puntos_poder_por_dote: 1 });
            expect(puntos()).toEqual([0, 0, 1, 1]);
            expect((component as any).validarReglasDominio()).not.toContain('Faltan los puntos de poder');
        });

        it('tanda 8d: las veces que se puede tomar como mucho, solo en una repetible', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({ ...get, Repetible: 1, Repetible_distinto_extra: 0, Repetible_comb: 0, Repetible_maximo: 5 });
            expect(component.form.controls.repetible_maximo.value).toBe(5);
            expect(component.edicion.hayCambios).toBeFalse();
            expect((component as any).buildPayload().dote.repetible_maximo).toBe(5);
            // Sin repetición, sin tope (se manda `null` para quitarlo).
            component.limpiarRepeticion();
            expect((component as any).buildPayload().dote.repetible_maximo).toBeNull();
        });

        it('tanda 8d: una repetible sin tope no manda la clave (la API no la toca)', async () => {
            const get = IDA_Y_VUELTA.dotes[0].get;
            await abrir({ ...get, Repetible: 1, Repetible_distinto_extra: 0, Repetible_comb: 0, Repetible_maximo: null });
            expect('repetible_maximo' in (component as any).buildPayload().dote).toBeFalse();
            component.form.controls.repetible_maximo.setValue(3);
            expect((component as any).buildPayload().dote.repetible_maximo).toBe(3);
        });
    });

    it('tanda 8b: el alta sin marca de armadura ni grados no manda esas claves; los grados, solo de especiales que se suman', () => {
        const payload = () => (component as any).buildPayload();
        expect('Pierde_armadura' in payload().modificadores).toBeFalse();
        expect('Puntos_poder' in payload().modificadores).toBeFalse();
        expect('grados_especial' in payload()).toBeFalse();
        expect(component.muestraPierdeArmadura).toBeFalse();

        component.especialesCatalogo = [{ id: 12, nombre: 'Ataque furtivo' }, { id: 9, nombre: 'Esquiva asombrosa' }];
        component.especialesDetalleCatalogo = [
            { Id: 12, Nombre: 'Ataque furtivo', Grado: { Sumable: true, Id_especial: null } } as any,
            { Id: 9, Nombre: 'Esquiva asombrosa', Grado: { Sumable: false, Id_especial: null } } as any,
        ];
        expect(component.especialesSumables).toEqual([{ id: 12, nombre: 'Ataque furtivo' }]);

        component.agregarGradoEspecial();
        expect('grados_especial' in payload()).toBeFalse();
        component.cambiarGradoEspecial(0, { id_especial: 12, cantidad: 2 });
        expect(payload().grados_especial).toEqual([{ id_especial: 12, cantidad: 2 }]);

        component.onModificadorChange(0, { key: 'correr', value: 30 });
        expect(component.muestraPierdeArmadura).toBeTrue();
        component.form.controls.pierde_armadura.setValue(3);
        expect(payload().modificadores).toEqual(jasmine.objectContaining({ correr: 30, Pierde_armadura: 3 }));
    });

    it('los modificadores usan las claves del alta de la API (`modificadores` de POST /dotes/add)', () => {
        expect(component.modificadoresCatalogo.map((item) => item.key)).toEqual([
            'pg_a_n', 'pg_a', 'pg_por_dg_divisor', 'caracteristica', 'habilidad', 'fuerza', 'destreza', 'constitucion', 'inteligencia', 'sabiduria',
            'carisma', 'ca', 'toque', 'desprevenido', 'arm_nat', 'ata_base', 'ataque', 'ataque_arma', 'dano_arma',
            'resistencia_conjuros', 'presa', 'iniciativa', 'fortaleza', 'reflejos',
            'voluntad', 'espacio', 'alcance', 'correr', 'nadar', 'volar', 'trepar', 'excavar',
        ]);
    });

    it('manda la RD de la dote y si se suma a la de las clases solo cuando hay RD', () => {
        const payload = () => (component as any).buildPayload().modificadores;
        expect(payload()).not.toEqual(jasmine.objectContaining({ reduccion_dano: jasmine.anything() }));

        component.form.patchValue({ reduccion_dano: ' 3/- ', rd_se_apila: true });
        expect(payload()).toEqual(jasmine.objectContaining({ reduccion_dano: '3/-', rd_se_apila: true }));

        component.form.patchValue({ reduccion_dano: '', rd_se_apila: true });
        expect('reduccion_dano' in payload()).toBeFalse();
    });
});
