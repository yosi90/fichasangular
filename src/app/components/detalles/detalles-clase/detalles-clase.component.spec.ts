import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { Clase, ClaseNivelDetalle } from 'src/app/interfaces/clase';
import { ManualDetalleNavigationService } from 'src/app/services/manual-detalle-navigation.service';
import { UserService } from 'src/app/services/user.service';
import { DetallesClaseComponent } from './detalles-clase.component';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';
import { normalizarClaseMoldeado } from 'src/app/services/utils/incarnum-mapper';
import { moldeadoEncarnadoApi } from 'src/testing/incarnum';
import { NavegacionRolService } from 'src/app/services/navegacion-rol.service';
import { normalizeClase } from 'src/app/services/clase.service';
import { claseDeLineaApi } from 'src/testing/linea-de-sangre-api';
import { CLASE_DROW_API, clasePorPasosApi, RAZA_DROW } from 'src/testing/progresion-por-pasos-api';
import { CLASE_ENGENDRO_VAMPIRICO_API } from 'src/testing/clase-engendro-vampirico-api';

function crearClaseMock(partial?: Partial<Clase>): Clase {
    return {
        Id: 1,
        Nombre: 'Clase test',
        Descripcion: 'Descripcion',
        Manual: { Id: 1, Nombre: 'Manual', Pagina: 10 },
        Tipo_dado: { Id: 1, Nombre: 'd8' },
        Puntos_habilidad: { Id: 1, Valor: 2 },
        Nivel_max_claseo: 20,
        Mod_salv_conjuros: '',
        Conjuros: {
            Dependientes_alineamiento: false,
            Divinos: false,
            Arcanos: false,
            Psionicos: false,
            Conocidos_total: false,
            Conocidos_nivel_a_nivel: false,
            Dominio: false,
            puede_elegir_especialidad: false,
            Lanzamiento_espontaneo: false,
            Clase_origen: { Id: 0, Nombre: '' },
            Listado: [],
        },
        Roles: { Dps: false, Tanque: false, Support: false, Utilidad: false },
        Aumenta_clase_lanzadora: false,
        Es_predilecta: false,
        Prestigio: false,
        Tiene_prerrequisitos: false,
        Alineamiento: {
            Id: 0,
            Basico: { Id_basico: 0, Nombre: 'No aplica' },
            Ley: { Id_ley: 0, Nombre: 'No aplica' },
            Moral: { Id_moral: 0, Nombre: 'No aplica' },
            Prioridad: { Id_prioridad: 0, Nombre: 'No aplica' },
            Descripcion: '',
        },
        Oficial: true,
        Competencias: { Armas: [], Armaduras: [], Grupos_arma: [], Grupos_armadura: [] },
        Habilidades: { Base: [], Custom: [] },
        Idiomas: [],
        Desglose_niveles: [{
            Nivel: 1,
            Ataque_base: '+0',
            Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
            Reserva_psionica: 0,
            Reserva_esencia: 0,
            Aumentos_clase_lanzadora: [],
            Conjuros_diarios: {},
            Conjuros_conocidos_nivel_a_nivel: {},
            Conjuros_conocidos_total: 0,
            Dotes: [],
            Especiales: [],
        }],
        Prerrequisitos_flags: {},
        Prerrequisitos: {
            subtipo: [],
            caracteristica: [],
            dg: [],
            dominio: [],
            nivel_escuela: [],
            ataque_base: [],
            reserva_psionica: [],
            lanzar_poder_psionico_nivel: [],
            conocer_poder_psionico: [],
            genero: [],
            competencia_arma: [],
            competencia_armadura: [],
            competencia_grupo_arma: [],
            competencia_grupo_armadura: [],
            dote_elegida: [],
            rangos_habilidad: [],
            idioma: [],
            alineamiento_requerido: [],
            alineamiento_prohibido: [],
            actitud_requerido: [],
            actitud_prohibido: [],
            lanzador_arcano: [],
            lanzador_divino: [],
            lanzar_conjuros_arcanos_nivel: [],
            lanzar_conjuros_divinos_nivel: [],
            conjuro_conocido: [],
            aptitud_especial: [],
            clase_especial: [],
            tamano_maximo: [],
            tamano_minimo: [],
            raza: [],
            no_raza: [],
        },
        ...partial,
    };
}

describe('DetallesClaseComponent', () => {
    let component: DetallesClaseComponent;
    let fixture: ComponentFixture<DetallesClaseComponent>;
    let manualNav: { abrirDetalleManual: jasmine.Spy };
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, titulos, valor, enlace, lateral, etiquetasDatos } = lectorFicha(elemento);
    /** Las celdas de la tabla de progresión (`tabla` 0) o del listado de conjuros (1). */
    const celdas = (tabla: number, selector: string): string[][] =>
        Array.from(elemento().querySelectorAll('table.ficha-tabla')[tabla]?.querySelectorAll(`${selector} tr`) ?? [])
            .map((fila) => Array.from(fila.querySelectorAll('th, td')).map((c) => limpio(c)));

    function nivel(nivelClase: number, extra: Partial<ClaseNivelDetalle> = {}): ClaseNivelDetalle {
        return {
            Nivel: nivelClase,
            Ataque_base: `+${nivelClase}`,
            Salvaciones: { Fortaleza: '+2', Reflejos: '+0', Voluntad: '+0' },
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
            Reserva_psionica: 0,
            Reserva_esencia: 0,
            Aumentos_clase_lanzadora: [],
            Conjuros_diarios: {},
            Conjuros_conocidos_nivel_a_nivel: {},
            Conjuros_conocidos_total: 0,
            Dotes: [],
            Especiales: [],
            ...extra,
        };
    }

    let usuario: { can: jasmine.Spy };
    let navegacion: { abrir: jasmine.Spy };

    beforeEach(async () => {
        manualNav = { abrirDetalleManual: jasmine.createSpy('abrirDetalleManual') };
        usuario = { can: jasmine.createSpy('can').and.returnValue(false) };
        navegacion = { abrir: jasmine.createSpy('abrir') };
        await TestBed.configureTestingModule({
            declarations: [DetallesClaseComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [
                { provide: ManualDetalleNavigationService, useValue: manualNav },
                { provide: UserService, useValue: usuario },
                { provide: NavegacionRolService, useValue: navegacion },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();

        fixture = TestBed.createComponent(DetallesClaseComponent);
        component = fixture.componentInstance;
    });

    it('muestra la columna de nivel max poder accesible cuando hay datos psionicos', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: 7,
                Reserva_psionica: 3,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        fixture.detectChanges();

        const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
        expect(component.mostrarNivelMaxPoderAccesible).toBeTrue();
        expect(texto).toContain('Nivel máx. de poder accesible');
        expect(texto).toContain('7');
    });

    it('tanda 8f: lo que recupera de una ex clase va con lo que da según ella, y el cambio de niveles se hace en una sesión', () => {
        component.clase = crearClaseMock({
            Recupera_ex_clase: [
                { Clase_ex: { Id: 299, Nombre: 'Samurái' }, Nivel_ex: 6, Nivel: 1, Especial: { Id: 91, Nombre: 'Mirada insostenible' } },
                { Clase_ex: { Id: 299, Nombre: 'Samurái' }, Nivel_ex: 1, Nivel: 1, Especial: { Id: 90, Nombre: 'Castigo kiai' } },
            ],
            Intercambio_ex_clase: [{ Clase_ex: { Id: 299, Nombre: 'Samurái' }, Nivel_ex: 11 }],
        } as any);
        fixture.detectChanges();
        expect(component.gruposSegunExClase).toEqual([{
            titulo: 'Según sus niveles de ex samurái',
            filas: [
                { texto: 'Con 1 nivel, recupera:', idEspecial: 90, nombre: 'Castigo kiai' },
                { texto: 'Con 6 niveles, recupera:', idEspecial: 91, nombre: 'Mirada insostenible' },
            ],
            intercambio: 'Con 11 niveles o más, intercambia niveles de samurái por niveles de esta clase, uno por uno, en una sesión.',
        }]);
    });

    it('muestra la reserva de esencia propia de cada nivel solo si la clase la da', () => {
        const nivel = (n: number, esencia: number) => ({
            Nivel: n, Ataque_base: '+0', Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1, Reserva_psionica: 0, Reserva_esencia: esencia,
            Aumentos_clase_lanzadora: [], Conjuros_diarios: {}, Conjuros_conocidos_nivel_a_nivel: {}, Conjuros_conocidos_total: 0,
            Dotes: [], Especiales: [],
        });
        component.clase = crearClaseMock({ Desglose_niveles: [nivel(1, 1), nivel(2, 2)] });
        fixture.detectChanges();
        expect(component.mostrarReservaEsencia).toBeTrue();
        expect(component.filasTabla.slice(0, 2).map((f) => f.reservaEsencia)).toEqual(['1', '2']);
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Reserva de esencia');

        component.clase = crearClaseMock({ Desglose_niveles: [nivel(1, 0)] });
        fixture.detectChanges();
        expect(component.mostrarReservaEsencia).toBeFalse();
        expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Reserva de esencia');
    });

    it('oculta la columna de nivel max poder accesible cuando no hay datos psionicos', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [],
            }],
        });
        fixture.detectChanges();

        const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
        expect(component.mostrarNivelMaxPoderAccesible).toBeFalse();
        expect(texto).not.toContain('Nivel máx. de poder accesible');
    });

    it('enseña la aptitud especial con su frase, como los demás prerrequisitos', () => {
        component.clase = crearClaseMock({
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                aptitud_especial: [{ Id_aptitud_especial: 13, Aptitud_especial: 'Arma de aliento', Raciales: [], Especiales: [], Plantillas: [{ Id: 6, Nombre: 'Semidragón' }], Dotes: [], Opcional: 0, Frase: 'Arma de aliento' }],
                competencia_arma: [{ Id_arma: 8, Arma: 'Alabarda', Opcional: 0, Frase: 'Competencia con alabarda' }],
            },
        });

        const frases = component.prerrequisitosAgrupados.flatMap((grupo) => grupo.condiciones.map((c) => c.frase));
        expect(frases).toContain('Arma de aliento');
        expect(frases).toContain('Competencia con alabarda');
    });

    it('enseña la frase de cada prerrequisito y agrupa los alineamientos alternativos', () => {
        component.clase = crearClaseMock({
            Prerrequisitos_flags: { dote_elegida: true, alineamiento_requerido: true },
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                dote_elegida: [{
                    Id_dote_prerrequisito: 27, Dote_prerrequisito: 'Soltura con una escuela de magia', Id_extra: 0, Extra: null,
                    Extra_comodin: 'cualquiera', Repetido: 1, Opcional: 0, Frase: 'Soltura con una escuela de magia (cualquier escuela)',
                }],
                alineamiento_requerido: [
                    { Id_alineamiento: 4, Alineamiento_basico: 'Neutral bueno', Opcional: 1, Frase: 'Neutral bueno' },
                    { Id_alineamiento: 1, Alineamiento_basico: 'Legal bueno', Opcional: 1, Frase: 'Legal bueno' },
                ],
            },
        });
        fixture.detectChanges();

        const grupos = component.prerrequisitosAgrupados;
        expect(grupos.map((grupo) => grupo.titulo)).toEqual(['Obligatorios', 'Elección A']);
        expect(grupos[0].condiciones.map((c) => c.frase)).toEqual(['Soltura con una escuela de magia (cualquier escuela)']);
        expect(grupos[1].condiciones.map((c) => c.frase)).toEqual(['Neutral bueno', 'Legal bueno']);
    });

    it('separa el extra de especial en subchip y navega por nombre cuando falta id', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [{
                    Especial: { Nombre: 'Dote adicional' },
                    Nivel: 1,
                    Id_extra: -1,
                    Extra: 'Guerrero',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
            }],
        });

        const resumen = component.getResumenEspeciales(component.filasNivel[0]);
        const especial = resumen.find(item => item.tipo === 'especial');
        expect(especial).toBeTruthy();
        expect(especial?.texto).toBe('Dote adicional');
        expect(especial?.extras).toEqual(['Guerrero']);
        expect(especial?.clicable).toBeTrue();

        const especialNombreSpy = spyOn(component.especialDetallesPorNombre, 'emit');
        component.abrirDetalleEspecialFila(especial!);
        expect(especialNombreSpy).toHaveBeenCalledWith('Dote adicional');
    });

    it('navega por nombre de dote cuando no hay id', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [{
                    Dote: {
                        Id: 0,
                        Nombre: 'Ataque poderoso',
                        Extras_disponibles: { Armas: [], Armaduras: [], Escuelas: [], Habilidades: [] },
                        Extras_soportados: { Extra_arma: 0, Extra_armadura: 0, Extra_escuela: 0, Extra_habilidad: 0 },
                    } as any,
                    Nivel: 1,
                    Id_extra: -1,
                    Extra: 'No aplica',
                    Opcional: 0,
                    Id_interno: 0,
                    Id_especial_requerido: 0,
                    Id_dote_requerida: 0,
                }],
                Especiales: [],
            }],
        });

        const resumen = component.getResumenEspeciales(component.filasNivel[0]);
        const dote = resumen.find(item => item.tipo === 'dote');
        expect(dote).toBeTruthy();
        expect(dote?.texto).toBe('Ataque poderoso');
        expect(dote?.clicable).toBeTrue();

        const doteNombreSpy = spyOn(component.doteDetallesPorNombre, 'emit');
        component.abrirDetalleEspecialFila(dote!);
        expect(doteNombreSpy).toHaveBeenCalledWith('Ataque poderoso');
    });

    it('agrupa opciones opcionales en chip de grupo con subchips clicables', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [{
                Nivel: 1,
                Ataque_base: '+0',
                Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+0' },
                Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
                Reserva_psionica: 0,
                Reserva_esencia: 0,
                Aumentos_clase_lanzadora: [],
                Conjuros_diarios: {},
                Conjuros_conocidos_nivel_a_nivel: {},
                Conjuros_conocidos_total: 0,
                Dotes: [],
                Especiales: [
                    {
                        Especial: { Id: 1, Nombre: 'Talento latente' },
                        Nivel: 1,
                        Id_extra: -1,
                        Extra: 'No aplica',
                        Opcional: 1,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                    {
                        Especial: { Id: 2, Nombre: 'Dominio mental' },
                        Nivel: 1,
                        Id_extra: -1,
                        Extra: 'No aplica',
                        Opcional: 1,
                        Id_interno: 0,
                        Id_especial_requerido: 0,
                        Id_dote_requerida: 0,
                    },
                ],
            }],
        });

        const render = component.getRenderEspeciales(component.filasNivel[0]) as any[];
        expect(render.length).toBe(1);
        expect(render[0].tipoRender).toBe('grupo_opcional');
        expect(render[0].opciones.length).toBe(2);
    });

    it('emite detalle de arma desde competencia navegable', () => {
        component.clase = crearClaseMock({
            Competencias: {
                Armas: [{ Id_arma: 8, Nombre: 'Espada larga' }],
                Armaduras: [],
                Grupos_arma: [],
                Grupos_armadura: [],
            },
        });

        const spy = spyOn(component.armaDetallesId, 'emit');
        fixture.detectChanges();
        const enlace = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('app-ficha-competencias .ficha-enlace'))
            .find((boton) => boton.textContent?.trim() === 'Espada larga');
        enlace?.click();

        expect(spy).toHaveBeenCalledWith(8);
    });

    it('emite detalle de armadura desde prerrequisito navegable', () => {
        component.clase = crearClaseMock({
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                competencia_armadura: [{ Id_armadura: 5, Armadura: 'Escudo pesado', Opcional: 0, Frase: 'Competencia con escudo pesado' }],
            },
        });

        const spy = spyOn(component.armaduraDetallesId, 'emit');
        const condicion = component.prerrequisitosAgrupados[0].condiciones[0];
        expect(component.esPrerrequisitoNavegable(condicion)).toBeTrue();
        component.abrirDetallePrerrequisito(condicion);

        expect(spy).toHaveBeenCalledWith(5);
    });

    it('enseña la cabecera, los datos clave y la descripción, sin pastillas ni acordeones', () => {
        component.clase = crearClaseMock({
            Nombre: 'explorador',
            Manual: { Id: 1, Nombre: 'Manual del jugador', Pagina: 47 },
            Tipo_dado: { Id: 3, Nombre: 'd8' },
            Puntos_habilidad: { Id: 6, Valor: 6 },
            Roles: { Dps: true, Tanque: false, Support: false, Utilidad: true },
            Aumenta_clase_lanzadora: true,
        });
        fixture.detectChanges();

        expect(elemento().querySelector('.ficha-cabecera__tipo')?.textContent?.trim()).toBe('Clase básica');
        expect(elemento().querySelector('.ficha-cabecera__nombre')?.textContent?.trim()).toBe('Explorador');
        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => e.textContent?.trim()))
            .toEqual(['Aumenta clase lanzadora', 'Oficial']);
        expect(valor('Dado de golpe')).toBe('d8');
        expect(valor('Puntos de habilidad por nivel')).toBe('6 + mod. de Int');
        expect(valor('Niveles')).toBe('1 a 20');
        expect(valor('Roles')).toBe('DPS, Utilidad');
        // El alineamiento «No aplica» de la base es relleno y no sale.
        expect(valor('Alineamiento')).toBeNull();
        expect(titulos()).toContain('Descripción');
        expect(elemento().querySelector('mat-chip')).toBeNull();
        expect(elemento().querySelector('mat-expansion-panel')).toBeNull();

        (elemento().querySelector('.ficha-cabecera__manual') as HTMLButtonElement).click();
        expect(manualNav.abrirDetalleManual).toHaveBeenCalledWith({ id: 1, nombre: 'Manual del jugador' });
    });

    it('enseña el alineamiento, las progresiones de ataque base y salvaciones y si puede ser predilecta', () => {
        component.clase = crearClaseMock({
            Es_predilecta: true,
            Alineamiento: {
                Id: 9,
                Basico: null as any,
                Ley: { Id_ley: 3, Nombre: 'Nunca Legal', Valor: 1, Prohibe: true, Id_prioridad: 3 },
                Moral: { Id_moral: 10, Nombre: 'Ninguna preferencia' },
                Prioridad: { Id_prioridad: 3, Nombre: 'Siempre' },
                Descripcion: 'Se debe respetar a raja tabla.',
            },
            Ataque_base: { Id: 1, Nombre: 'Bueno', Valores: ['+1'] },
            Salvaciones: {
                Fortaleza: { Id: 1, Nombre: 'Buena', Valores: ['+2'] },
                Reflejos: { Id: 2, Nombre: 'Mala', Valores: ['+0'] },
                Voluntad: { Id: 2, Nombre: 'Mala', Valores: ['+0'] },
            },
        });
        fixture.detectChanges();

        expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => e.textContent?.trim()))
            .toEqual(['Puede ser predilecta', 'Oficial']);
        expect(etiquetasDatos('.ficha-datos-contenedor--tarjeta')).toEqual([
            'Dado de golpe', 'Puntos de habilidad por nivel', 'Alineamiento', 'Niveles', 'Ataque base', 'Fortaleza', 'Reflejos', 'Voluntad',
        ]);
        expect(valor('Alineamiento')).toBe('Nunca legal');
        expect(valor('Ataque base')).toBe('Bueno');
        expect(valor('Fortaleza')).toBe('Buena');
        expect(valor('Reflejos')).toBe('Mala');
    });

    it('la clase de prestigio lo dice en la cabecera y no enseña los datos ni las listas vacías', () => {
        component.clase = crearClaseMock({ Prestigio: true, Descripcion: null as any, Tipo_dado: null as any, Nivel_max_claseo: 10 });
        fixture.detectChanges();

        expect(elemento().querySelector('.ficha-cabecera__tipo')?.textContent?.trim()).toBe('Clase de prestigio');
        expect(valor('Dado de golpe')).toBeNull();
        expect(valor('Roles')).toBeNull();
        expect(titulos()).toEqual(['Progresión por nivel']);
    });

    it('enseña las competencias en el cuerpo y las habilidades de clase a la vista', () => {
        component.clase = crearClaseMock({
            Competencias: {
                Armas: [{ Id: 8, Nombre: 'Espada larga' }],
                Armaduras: [{ Id: 2, Nombre: 'Cuero' }],
                Grupos_arma: [{ Id: 1, Nombre: 'Armas sencillas' }],
                Grupos_armadura: [],
            },
            Habilidades: {
                Base: [
                    { Id_habilidad: 5, Habilidad: 'Artesanía', Id_extra: 0, Extra: null, Varios: null },
                    { Id_habilidad: 28, Habilidad: 'Oficio 1', Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', Varios: null },
                    { Id_habilidad: 9, Habilidad: 'Escuchar', Id_extra: -1, Extra: null, Varios: null },
                ],
                Custom: [],
            },
        });
        fixture.detectChanges();

        expect(titulos()).toEqual(['Descripción', 'Competencias', 'Habilidades de clase', 'Progresión por nivel']);
        expect(texto()).toContain('Armas sencillas');
        expect(texto()).toContain('Artesanía (a elegir)');
        expect(texto()).toContain('Oficio (a elegir)');
        expect(texto()).not.toContain('Oficio 1');
        expect(texto()).not.toContain('Elegir, elegir');
        expect(texto()).toContain('Escuchar');
        expect(texto()).not.toContain('Custom');

        const armaSpy = spyOn(component.armaDetallesId, 'emit');
        const armaduraSpy = spyOn(component.armaduraDetallesId, 'emit');
        enlace('Espada larga').click();
        enlace('Cuero').click();
        expect(armaSpy).toHaveBeenCalledWith(8);
        expect(armaduraSpy).toHaveBeenCalledWith(2);
    });

    it('enseña la progresión a lo ancho, con las salvaciones en columnas y los especiales como texto', () => {
        component.clase = crearClaseMock({
            Nivel_max_claseo: 2,
            Desglose_niveles: [
                nivel(1, {
                    Especiales: [{ Especial: { Id: 4, Nombre: 'Furia' }, Nivel: 1, Id_extra: null, Extra: '', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }],
                    Dotes: [{ Dote: { Id: 7, Nombre: 'Soltura con un arma' } as any, Nivel: 1, Id_extra: 3, Extra: 'Hacha', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }],
                }),
                nivel(2),
            ],
        });
        fixture.detectChanges();

        expect(celdas(0, 'thead')).toEqual([['Nivel', 'Ataque base', 'Fort', 'Ref', 'Vol', 'Especiales']]);
        expect(celdas(0, 'tbody')).toEqual([
            ['1.º', '+1', '+2', '+0', '+0', 'Furia, Soltura con un arma (Hacha)'],
            ['2.º', '+2', '+2', '+0', '+0', ''],
        ]);

        const especialSpy = spyOn(component.especialDetalles, 'emit');
        const doteSpy = spyOn(component.doteDetalles, 'emit');
        enlace('Furia').click();
        enlace('Soltura con un arma (Hacha)').click();
        expect(especialSpy).toHaveBeenCalledWith(4);
        expect(doteSpy).toHaveBeenCalledWith(7);
    });

    it('la progresión épica: la tabla de sus niveles por encima del máximo, sin ataque base ni salvaciones, y la lista de su dote adicional épica (tanda 3)', () => {
        const epico = (n: number, extra: Partial<ClaseNivelDetalle> = {}) =>
            nivel(n, { Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' }, ...extra });
        component.clase = crearClaseMock({
            Nivel_max_claseo: 2,
            Dote_epica_cada: 2,
            Dote_epica_primera: 4,
            Nivel_max_epico: 5,
            Dotes_adicionales_epicas: { Dotes: [{ Id: 90, Nombre: 'Fortaleza épica' }], Tipos: [{ Id: 6, Nombre: 'Guerrero' }] },
            Desglose_niveles: [
                nivel(1), nivel(2), epico(3, {
                    Especiales: [{ Especial: { Id: 4, Nombre: 'Furia' }, Nivel: 3, Id_extra: null, Extra: '7/día', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 } as any],
                }), epico(4), epico(5),
            ],
        });
        fixture.detectChanges();

        // La tabla de siempre llega a su máximo; la épica, aparte.
        expect(celdas(0, 'tbody').map((fila) => fila[0])).toEqual(['1.º', '2.º']);
        expect(titulos()).toContain('Niveles épicos');
        expect(celdas(1, 'thead')).toEqual([['Nivel', 'Dote adicional épica', 'Especiales']]);
        expect(celdas(1, 'tbody').map((fila) => [fila[0], fila[2]])).toEqual([['3.º', 'Furia (7/día)'], ['4.º', ''], ['5.º', '']]);
        expect(elemento().querySelectorAll('table.ficha-tabla')[1].querySelectorAll('tbody tr')[1].querySelector('mat-icon')).not.toBeNull();
        expect(elemento().querySelectorAll('table.ficha-tabla')[1].querySelectorAll('tbody tr')[2].querySelector('mat-icon')).toBeNull();

        expect(valor('Niveles')).toBe('1 a 2 épicos hasta el 5');
        expect(valor('Niveles épicos')).toBe('3 a 5');
        expect(valor('Dote adicional épica')).toBe('Cada 2 niveles de clase (4…)');
        expect(limpio(lateral('Progresión épica'))).toContain('Cualquier dote de tipo Guerrero');
        const doteSpy = spyOn(component.doteDetalles, 'emit');
        enlace('Fortaleza épica').click();
        expect(doteSpy).toHaveBeenCalledWith(90);
    });

    it('la clase de prestigio pasado el 10: sus aumentos de clase lanzadora épicos y el NEP 20 para pasar del 10 (tanda 5a)', () => {
        const epico = (n: number, aumento: any) => nivel(n, {
            Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' },
            Aumentos_clase_lanzadora: [aumento],
        });
        component.clase = crearClaseMock({
            Nivel_max_claseo: 2, Dote_epica_cada: 3, Nivel_max_epico: 4,
            Dotes_adicionales_epicas: { Dotes: [], Tipos: [] },
            Desglose_niveles: [nivel(1), nivel(2),
                epico(3, { Id: 5, Nombre: 'aumenta solo el nivel de lanzador de una clase', Sube_tabla: false }),
                epico(4, { Id: 2, Nombre: 'aumenta clase lanzadora de conjuros arcanos', Arcanos: true, Sube_tabla: true })],
        });
        fixture.detectChanges();

        expect(celdas(1, 'thead')).toEqual([['Nivel', 'Aumentos de clase lanzadora']]);
        expect(celdas(1, 'tbody')).toEqual([
            ['3.º', 'Aumenta solo el nivel de lanzador de una clase'],
            ['4.º', 'Aumenta clase lanzadora de conjuros arcanos'],
        ]);
        expect(valor('Para pasar de su nivel 2')).toBe('NEP 20 o más antes de subir');
    });

    it('la clase de prestigio épica: todos sus niveles en la tabla épica, sin las progresiones de su tabla y con el NEP para tomarla (tanda 5b)', () => {
        const epico = (n: number, extra: Partial<ClaseNivelDetalle> = {}) =>
            nivel(n, { Ataque_base: '', Salvaciones: { Fortaleza: '', Reflejos: '', Voluntad: '' }, ...extra });
        component.clase = crearClaseMock({
            Nivel_max_claseo: 3, Solo_epica: true, Dote_epica_cada: 3, Dote_epica_primera: 1, Nivel_max_epico: 3,
            Dotes_adicionales_epicas: { Dotes: [{ Id: 90, Nombre: 'Fortaleza épica' }], Tipos: [] },
            Desglose_niveles: [epico(1, {
                Especiales: [{ Especial: { Id: 4, Nombre: 'Permitir esquiva asombrosa' }, Nivel: 1, Id_extra: null, Extra: '3/día', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 } as any],
            }), epico(2), epico(3)],
        });
        fixture.detectChanges();

        expect(titulos()).not.toContain('Progresión por nivel');
        expect(titulos()).toContain('Niveles épicos');
        expect(celdas(0, 'thead')).toEqual([['Nivel', 'Dote adicional épica', 'Especiales']]);
        expect(celdas(0, 'tbody').map((fila) => [fila[0], fila[2]])).toEqual([['1.º', 'Permitir esquiva asombrosa (3/día)'], ['2.º', ''], ['3.º', '']]);
        expect(elemento().querySelectorAll('table.ficha-tabla')[0].querySelectorAll('tbody tr')[0].querySelector('mat-icon')).not.toBeNull();
        expect(valor('Niveles')).toBe('1 a 3 todos épicos');
        expect(valor('Niveles épicos')).toBe('Todos (1 a 3)');
        expect(valor('Para tomarla')).toBe('NEP 21 o más antes de subir');
        expect(valor('Ataque base')).toBeNull();
        expect(valor('Fortaleza')).toBeNull();
    });

    it('sin progresión épica no hay tabla épica; sin lista, ninguna dote en Rol todavía', () => {
        component.clase = crearClaseMock({ Nivel_max_claseo: 2, Desglose_niveles: [nivel(1), nivel(2)] });
        fixture.detectChanges();
        expect(titulos()).not.toContain('Niveles épicos');
        expect(titulos()).not.toContain('Progresión épica');
        expect(valor('Niveles')).toBe('1 a 2');

        component.clase = crearClaseMock({
            Nivel_max_claseo: 2, Dote_epica_cada: 1, Nivel_max_epico: 3,
            Dotes_adicionales_epicas: { Dotes: [], Tipos: [] },
            Desglose_niveles: [nivel(1), nivel(2), nivel(3, { Ataque_base: '' })],
        });
        fixture.detectChanges();
        expect(limpio(lateral('Progresión épica'))).toContain('Ninguna en Rol todavía');
    });

    it('el extra de una dote del nivel: «a elegir» solo con la marca de la API, el arma de la deidad y nada sin extra', () => {
        const soltura = { Id: 8, Nombre: 'Soltura con una habilidad', Extras_soportados: { Extra_habilidad: 1 } } as any;
        const especializacion = { Id: 9, Nombre: 'Especialización con un arma', Extras_soportados: { Extra_arma: 1 } } as any;
        component.clase = crearClaseMock({
            Nivel_max_claseo: 3,
            Desglose_niveles: [
                nivel(1, { Dotes: [{ Dote: soltura, Nivel: 1, Id_extra: 0, Extra: 'Elegir', Extra_comodin: 'elegir', Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }] }),
                nivel(2, { Dotes: [{ Dote: soltura, Nivel: 2, Id_extra: null as any, Extra: null as any, Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }] }),
                nivel(3, { Dotes: [{ Dote: especializacion, Nivel: 3, Id_extra: null as any, Extra: null as any, Extra_arma_deidad: true, Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 }] }),
            ],
        });
        fixture.detectChanges();

        expect(celdas(0, 'tbody').map((fila) => fila[5])).toEqual([
            'Soltura con una habilidad (extra a elegir)',
            'Soltura con una habilidad',
            'Especialización con un arma (el arma predilecta de su deidad)',
        ]);
    });

    it('enseña las opciones de un nivel como «Elige entre … o …»', () => {
        component.clase = crearClaseMock({
            Nivel_max_claseo: 1,
            Desglose_niveles: [nivel(1, {
                Especiales: [
                    { Especial: { Id: 1, Nombre: 'Talento latente' }, Nivel: 1, Id_extra: null, Extra: '', Opcional: 1, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                    { Especial: { Id: 2, Nombre: 'Dominio mental' }, Nivel: 1, Id_extra: null, Extra: '', Opcional: 1, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0 },
                ],
            })],
        });
        fixture.detectChanges();

        expect(celdas(0, 'tbody')[0][5]).toBe('Elige entre Talento latente o Dominio mental');
    });

    it('enseña los conjuros diarios bajo una cabecera común y el listado de conjuros por nivel', () => {
        component.clase = crearClaseMock({
            Nivel_max_claseo: 1,
            Mod_salv_conjuros: 'Inteligencia',
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Listado: [
                    { Id: 11, Nombre: 'Luz', Nivel: 0, Espontaneo: false },
                    { Id: 12, Nombre: 'Proyectil mágico', Nivel: 1, Espontaneo: true },
                    { Id: 13, Nombre: 'Escudo', Nivel: 1, Espontaneo: false },
                ],
            },
            Desglose_niveles: [nivel(1, { Conjuros_diarios: { Nivel_0: 3, Nivel_1: 1, Nivel_2: -1 } })],
        });
        fixture.detectChanges();

        expect(celdas(0, 'thead')).toEqual([
            ['Nivel', 'Ataque base', 'Fort', 'Ref', 'Vol', 'Conjuros diarios'],
            ['Truco', '1'],
        ]);
        expect(celdas(0, 'tbody')).toEqual([['1.º', '+1', '+2', '+0', '+0', '3', '1']]);
        expect(titulos()).toContain('Lanzamiento de conjuros');
        expect(texto()).toContain('Arcanos');
        expect(valor('Salvación de conjuros')).toBe('Inteligencia');
        expect(valor('Lista de conjuros de')).toBeNull();
        expect(celdas(1, 'tbody')).toEqual([
            ['Truco', 'Luz'],
            ['1', 'Proyectil mágico (espontáneo), Escudo'],
        ]);

        const spy = spyOn(component.conjuroDetalles, 'emit');
        enlace('Proyectil mágico').click();
        expect(spy).toHaveBeenCalledWith(12);
    });

    it('enseña todas las marcas de lanzamiento de conjuros y la clase de la que toma la lista', () => {
        component.clase = crearClaseMock({
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Divinos: true,
                Psionicos: true,
                Conocidos_total: true,
                Dependientes_alineamiento: true,
                Dominio: true,
                puede_elegir_especialidad: true,
                Clase_origen: { Id: 4, Nombre: 'Clérigo' },
            },
        });
        fixture.detectChanges();

        expect(Array.from(lateral('Lanzamiento de conjuros')!.querySelectorAll('.ficha-lista__item span')).map((i) => limpio(i))).toEqual([
            'Divinos', 'Poderes psiónicos', 'Conocidos en total',
            'Dependen del alineamiento', 'Dominios', 'Puede elegir especialidad',
        ]);
        expect(valor('Lista de conjuros de')).toBe('Clérigo');
    });

    it('enseña la escuela fija, los niveles con requisito y los conjuros que da cada aptitud (clases propias)', () => {
        component.clase = crearClaseMock({
            Conjuros: {
                ...crearClaseMock().Conjuros,
                Arcanos: true,
                Escuela_especialista: { Id: 9, Nombre: 'Escuela propia', Nombre_esp: 'Especialista propio' },
                Listado_por_especial: [
                    { Id: 21, Nombre: 'Conjuro de la senda', Nivel: 1, Espontaneo: false, Especial: { Id: 50, Nombre: 'Senda' }, Extra: null },
                    { Id: 22, Nombre: 'Conjuro del fuego', Nivel: 2, Espontaneo: true, Especial: { Id: 51, Nombre: 'Otra senda' }, Extra: { Id: 7, Nombre: 'Fuego' } },
                ],
                Niveles_con_requisito: [
                    { Nivel: 7, Especial: { Id: 60, Nombre: 'Implante' }, Dote: null },
                    { Nivel: 7, Especial: null, Dote: { Id: 70, Nombre: 'Dote del implante' } },
                ],
            },
        });
        fixture.detectChanges();

        expect(valor('Siempre especialista en')).toBe('Escuela propia · Especialista propio');
        expect(valor('Conjuros de nivel 7')).toBe('Con Implante o Dote del implante');
        expect(texto()).toContain('Conjuros que da una aptitud');
        expect(texto()).toContain('Otra senda (Fuego)');
        expect(texto()).toContain('Conjuro del fuego (espontáneo)');

        const spy = spyOn(component.especialDetalles, 'emit');
        enlace('Senda').click();
        expect(spy).toHaveBeenCalledWith(50);
    });

    it('sin escuela fija, requisitos ni listas por aptitud no enseña nada de eso', () => {
        component.clase = crearClaseMock({ Conjuros: { ...crearClaseMock().Conjuros, Arcanos: true } });
        fixture.detectChanges();

        expect(valor('Siempre especialista en')).toBeNull();
        expect(texto()).not.toContain('Conjuros que da una aptitud');
    });

    it('enseña las competencias pedidas como enlaces', () => {
        component.clase = crearClaseMock({
            Prerrequisitos: {
                ...crearClaseMock().Prerrequisitos,
                competencia_armadura: [{ Id_armadura: 5, Armadura: 'Escudo pesado', Opcional: 0, Frase: 'Competencia con escudo pesado' }],
            },
        });
        fixture.detectChanges();

        expect(titulos()).toContain('Prerrequisitos');
        const spy = spyOn(component.armaduraDetallesId, 'emit');
        enlace('Competencia con escudo pesado').click();
        expect(spy).toHaveBeenCalledWith(5);
    });

    it('enseña la característica de la CD si no es la de lanzarlos, el arma de su deidad y los conjuros adicionales de cada nivel', () => {
        const base = crearClaseMock();
        component.clase = crearClaseMock({
            Mod_salv_conjuros: 'Sabiduría', Mod_cd_conjuros: 'Carisma', Competencia_arma_deidad: true,
            Conjuros: { ...base.Conjuros, Divinos: true },
            Desglose_niveles: base.Desglose_niveles.map((n, i) => ({ ...n, Conjuros_diarios_adicionales: i === 0 ? 1 : 0 })),
        });
        fixture.detectChanges();
        expect(valor('Característica para lanzarlos')).toBe('Sabiduría');
        expect(valor('Salvación de conjuros')).toBe('Carisma');
        expect(texto()).toContain('El arma predilecta de su deidad');
        expect(texto()).toContain('Conjuros diarios adicionales');
        expect(component.filasTabla[0].conjurosAdicionales).toBe('+1');
    });

    it('una clase de moldeador enseña su moldeado, su tabla por nivel, los chakras y su lista de fusiones (Magic of Incarnum)', () => {
        component.clase = crearClaseMock({ Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi()) });
        fixture.detectChanges();

        expect(titulos()).toEqual(jasmine.arrayContaining(['Moldeado de crisoles de almas', 'Moldeado por nivel', 'Lista de crisoles de almas (2)']));
        expect(valor('Nivel de moldeador')).toBe('Su nivel de clase');
        expect(valor('CD de sus crisoles')).toBe('10 + mod. de Sabiduría + esencia invertida');
        expect(texto()).toContain('Corona, desde el nivel 2');
        expect(texto()).toContain('+1 desde el nivel 3');
        const fusion = spyOn(component.fusionDetalles, 'emit');
        const chakra = spyOn(component.chakraDetalles, 'emit');
        enlace('Yelmo de cristal').click();
        enlace('Pies, desde el nivel 4').click();
        expect(fusion).toHaveBeenCalledWith(284);
        expect(chakra).toHaveBeenCalledWith(35);
    });

    it('una clase que moldea de la lista de otra la enseña con su enlace y en el título de la lista (subtanda E)', () => {
        component.clase = crearClaseMock({
            Moldeado: normalizarClaseMoldeado(moldeadoEncarnadoApi({ Lista: { Id: 406, Nombre: 'Nacido del alma' } })),
        });
        fixture.detectChanges();

        expect(titulos()).toContain('Lista de crisoles de almas de Nacido del alma (2)');
        enlace('Nacido del alma').click();
        expect(navegacion.abrir).toHaveBeenCalledWith({
            clase: 'referencia-manual',
            referencia: { tipo: 'clase', id: 406, nombre: 'Nacido del alma', manualId: 0 },
        });
    });

    it('enseña la capacidad de esencia de más para todas sus clases, con enlace al chakra y a la dote (subtanda D)', () => {
        component.clase = crearClaseMock({
            Capacidad_extra: [
                { Nivel: 1, Bono: 1, Chakra: null, Descriptor: null, Dote: { Id: 1099, Nombre: 'Furia de cobalto' } },
                { Nivel: 10, Bono: 1, Chakra: { Id: 44, Nombre: 'Tótem', Nombre_original: 'Totem', Traducido: true }, Descriptor: null, Dote: null },
                { Nivel: 9, Bono: 1, Chakra: null, Descriptor: { Id: 40, Nombre: 'Necrocarnum' }, Dote: null },
            ],
        });
        fixture.detectChanges();

        const lista = lateral('Capacidad de esencia de más para todas sus clases')?.textContent ?? '';
        expect(lista).toContain('Furia de cobalto: +1, desde el nivel 1');
        expect(lista).toContain('Crisol vinculado a Tótem: +1, desde el nivel 10');
        expect(lista).toContain('Crisoles con el descriptor Necrocarnum: +1, desde el nivel 9');
        const dote = spyOn(component.doteDetalles, 'emit');
        const chakra = spyOn(component.chakraDetalles, 'emit');
        enlace('Furia de cobalto').click();
        enlace('Tótem').click();
        expect(dote).toHaveBeenCalledWith(1099);
        expect(chakra).toHaveBeenCalledWith(44);
        expect(enlace('Necrocarnum')).toBeFalsy();
    });

    it('sin moldeado no hay nada de incarnum; las habilidades por alineamiento salen con su alineamiento', () => {
        component.clase = crearClaseMock({
            Moldeado: null,
            Habilidades: {
                Base: [],
                Custom: [],
                Por_alineamiento: [{ Id_habilidad: 11, Habilidad: 'Diplomacia', Id_extra: null, Extra: null, Alineamiento: { Id: 1, Nombre: 'Legal bueno' } }],
                Por_disciplina: [
                    { Id_habilidad: null, Id_habilidad_custom: 2, Habilidad: 'Autohipnosis', Id_extra: -1, Extra: null, Disciplina: { Id: 3, Nombre: 'Psicocinesis' } },
                    { Id_habilidad: 22, Id_habilidad_custom: null, Habilidad: 'Intimidar', Id_extra: -1, Extra: null, Disciplina: { Id: 3, Nombre: 'Psicocinesis' } },
                ],
            },
        });
        fixture.detectChanges();

        expect(component.habilidadesPorDisciplina).toEqual([{ disciplina: 'Psicocinesis', habilidades: 'Autohipnosis, Intimidar' }]);
        expect(titulos()).not.toContain('Moldeado de crisoles de almas');
        expect(titulos()).not.toContain('Moldeado por nivel');
        expect(lateral('Habilidades de clase')?.textContent).toContain('Según el alineamiento');
        expect(lateral('Habilidades de clase')?.textContent).toContain('Diplomacia');
        expect(lateral('Habilidades de clase')?.textContent).toContain('Legal bueno');
    });

    it('enseña el lápiz «Modificar» solo con permiso de clases y si alguien lo escucha (hito 5 de inserciones)', () => {
        component.clase = crearClaseMock();
        fixture.detectChanges();
        const lapiz = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
            .find((boton) => boton.textContent?.includes('Modificar'));
        expect(lapiz()).toBeUndefined();

        const abiertas: Clase[] = [];
        component.modificar.subscribe((clase) => abiertas.push(clase));
        fixture.detectChanges();
        expect(lapiz()).toBeUndefined();
        expect(usuario.can).toHaveBeenCalledWith('clases', 'create');

        usuario.can.and.returnValue(true);
        fixture.detectChanges();
        lapiz()!.click();
        expect(abiertas.length).toBe(1);
    });

    it('enseña junto a la aptitud la resistencia a la energía que da en ese nivel (tanda 8w)', () => {
        const aptitud = (nombre: string, resistencias: object[]) => ({
            Especial: { Id: 70, Nombre: nombre }, Nivel: 1, Id_extra: null, Extra: '', Opcional: 0, Id_interno: 0,
            Id_especial_requerido: 0, Id_dote_requerida: 0, Resistencias_energia: resistencias,
        });
        component.clase = crearClaseMock({
            Desglose_niveles: [
                nivel(1, { Especiales: [aptitud('Resistencia a la electricidad', [{ Id_tipo: 2, Tipo: 'Electricidad', Valor: 10, Se_suma: false }])] as any }),
                nivel(2, { Especiales: [aptitud('Resistencia a la energía', [{ Id_tipo: null, Tipo: '', Valor: 10, Se_suma: false }])] as any }),
                nivel(3, { Especiales: [aptitud('Furia', [])] as any }),
            ],
        });
        fixture.detectChanges();

        expect(component.getResumenEspeciales(component.filasNivel[0])[0].resistencias).toEqual(['Electricidad 10']);
        expect(component.getResumenEspeciales(component.filasNivel[1])[0].resistencias).toEqual(['la energía elegida 10']);
        expect(component.getResumenEspeciales(component.filasNivel[2])[0].resistencias).toEqual([]);
        expect(texto()).toContain('Resistencia a la electricidad · Electricidad 10');
        expect(texto()).toContain('Resistencia a la energía · la energía elegida 10');
    });

    it('la fila «Elegir» de varias elecciones dice cuántas: el brujo arcano «elige dos» (E3 de la revisión del máster de la 8x)', () => {
        component.clase = crearClaseMock({
            Desglose_niveles: [nivel(1, { Especiales: [{
                Especial: { Id: 70, Nombre: 'Resistencia a la energía' }, Nivel: 1, Id_extra: 110, Extra: 'Elegir', Extra_comodin: 'elegir', Elecciones: 2,
                Opcional: 0, Id_interno: 0, Id_especial_requerido: 0, Id_dote_requerida: 0,
                Resistencias_energia: [{ Id_tipo: null, Tipo: '', Valor: 5, Se_suma: false }],
            }] as any })],
        });
        fixture.detectChanges();

        expect(component.getResumenEspeciales(component.filasNivel[0])[0].extras).toEqual(['elige dos']);
        expect(texto()).toContain('Resistencia a la energía (elige dos) · la energía elegida 5');
    });

    describe('una clase de monstruo (Libris Mortis)', () => {
        /** La columna `titulo` de la tabla de progresión, nivel a nivel. */
        function columna(titulo: string): string[] {
            const cabecera = celdas(0, 'thead')[0];
            const indice = cabecera.indexOf(titulo);
            expect(indice).withContext(titulo).toBeGreaterThan(-1);
            return celdas(0, 'tbody').map((fila) => fila[indice]);
        }

        it('«Engendro vampírico» (482, rol_dev): su raza con enlace, sus reglas y, por nivel, los DG, la dote y la armadura natural', () => {
            component.clase = normalizeClase(CLASE_ENGENDRO_VAMPIRICO_API);
            fixture.detectChanges();

            expect(Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => e.textContent?.trim())).toContain('Clase de monstruo');
            expect(valor('Raza')).toBe('Engendro vampírico');
            expect(valor('Progresión obligatoria')).toBe('Sí');
            expect(valor('Penalización por multiclase')).toBe('No');
            expect(etiquetasDatos()).toContain('Puntos de habilidad por DG');
            expect(etiquetasDatos()).not.toContain('Puntos de habilidad por nivel');

            // Libris Mortis, tabla 2-3: DG en 1.º, 3.º, 5.º y 7.º (d12); dotes a 1.º y 6.º; armadura natural +1 a +3.
            expect(columna('DG')).toEqual(['1d12', '1d12', '2d12', '2d12', '3d12', '3d12', '4d12', '4d12']);
            expect(Array.from(elemento().querySelectorAll('table.ficha-tabla')[0].querySelectorAll('tbody tr'))
                .map((fila) => !!fila.querySelector('[aria-label="Da una dote"]'))).toEqual([true, false, false, false, false, true, false, false]);
            expect(columna('Armadura natural')).toEqual(['', '+1', '+1', '+2', '+2', '+2', '+3', '+3']);
            expect(elemento().querySelector('table.ficha-tabla')?.textContent).not.toContain('Nivel de personaje');

            enlace('Engendro vampírico').click();
            expect(navegacion.abrir).toHaveBeenCalledWith({
                clase: 'referencia-manual', referencia: { tipo: 'raza', id: 1009, nombre: 'Engendro vampírico', manualId: 0 },
            });
        });

        it('una progresión racial por pasos dice en qué nivel de personaje se toma cada nivel', () => {
            component.clase = normalizeClase(CLASE_DROW_API);
            fixture.detectChanges();

            const etiquetas = Array.from(elemento().querySelectorAll('.ficha-etiqueta')).map((e) => e.textContent?.trim());
            expect(etiquetas).toContain('Progresión racial');
            expect(etiquetas).not.toContain('Clase de monstruo');
            expect(columna('Nivel de personaje')).toEqual(['2.º', '4.º']);
            // Sin ningún DG, ni su dado ni sus puntos de habilidad, ni las columnas de DG, dote y armadura natural.
            const cabecera = Array.from(elemento().querySelectorAll('table.ficha-tabla thead th')).map((e) => e.textContent?.trim());
            ['DG', 'Dote', 'Armadura natural'].forEach((titulo) => expect(cabecera).not.toContain(titulo));
            expect(etiquetasDatos()).not.toContain('Dado de golpe');
            expect(etiquetasDatos()).not.toContain('Puntos de habilidad por DG');

            component.clase = normalizeClase(clasePorPasosApi(913, RAZA_DROW, [2, 4], [2]));
            fixture.detectChanges();
            expect(columna('DG')).toEqual(['0d12', '1d12']);
            expect(etiquetasDatos()).toContain('Dado de golpe');
        });

        it('la clase de una línea de sangre: el plazo de cada nivel, sin decir «por pasos»', () => {
            component.clase = normalizeClase(claseDeLineaApi());
            fixture.detectChanges();
            expect(columna('Plazo')).toEqual(['antes del nivel 3', 'antes del nivel 6', 'antes del nivel 12']);
            expect(elemento().textContent).toContain('Línea de sangre');
            expect(elemento().textContent).not.toContain('Progresión racial');
        });

        it('una clase de siempre no lleva nada de eso', () => {
            component.clase = crearClaseMock({ Nivel_max_claseo: 2, Desglose_niveles: [nivel(1), nivel(2)] });
            fixture.detectChanges();

            expect(valor('Raza')).toBeNull();
            expect(valor('Progresión obligatoria')).toBeNull();
            expect(valor('Penalización por multiclase')).toBeNull();
            expect(etiquetasDatos()).toContain('Puntos de habilidad por nivel');
            const cabecera = celdas(0, 'thead')[0];
            expect(cabecera).not.toContain('DG');
            expect(cabecera).not.toContain('Dote');
            expect(cabecera).not.toContain('Armadura natural');
        });
    });
});
