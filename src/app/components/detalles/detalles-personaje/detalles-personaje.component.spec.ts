import { MatMenuModule } from '@angular/material/menu';
import Swal from 'sweetalert2';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { FICHA_DETALLE_COMPONENTES } from 'src/app/components/detalles/ficha';
import { TextoManualComponent } from 'src/app/components/shared/texto-manual/texto-manual.component';
import { Personaje } from 'src/app/interfaces/personaje';
import { BotinService } from 'src/app/services/botin.service';
import { ClaseService } from 'src/app/services/clase.service';
import { FichasDescargaBackgroundService } from 'src/app/services/fichas-descarga-background.service';
import { ListaPersonajesService } from 'src/app/services/listas/lista-personajes.service';
import { NuevoPersonajeService } from 'src/app/services/nuevo-personaje.service';
import { PersonajeService } from 'src/app/services/personaje.service';
import { PlantillaService } from 'src/app/services/plantilla.service';
import { PlatformSessionService } from 'src/app/services/platform-session.service';
import { RegionService } from 'src/app/services/region.service';
import { UserService } from 'src/app/services/user.service';
import { SesionesService, leerSesion } from 'src/app/services/sesiones.service';
import { SubidaNivelPuertaService } from 'src/app/services/subida-nivel-puerta.service';
import { ArmaService } from 'src/app/services/arma.service';
import { ArmaduraService } from 'src/app/services/armadura.service';
import { ConjuroService } from 'src/app/services/conjuro.service';
import { EquipoService } from 'src/app/services/equipo.service';
import { respuestaSesiones } from 'src/testing/sesiones-api';
import { PALADIN_API } from 'src/testing/como-esta';
import { crearEquipoFichaApi } from 'src/testing/equipo-api';
import { lectorFicha, limpio } from 'src/testing/ficha-detalle';
import { crearDetalleApi } from 'src/testing/personaje-detalle-api';
import { personajeIncarnumApi } from 'src/testing/incarnum';
import { HabilidadesElegidasComponent } from 'src/app/components/detalles/habilidades-elegidas/habilidades-elegidas.component';
import { DetallesPersonajeComponent } from './detalles-personaje.component';

/** La ficha de la API tal como la deja `PersonajeService` (el mapper real, sin HTTP). */
function fichaDeLaApi(cambios: Record<string, any> = {}): Personaje {
    const servicio = new PersonajeService({ currentUser: null } as any, {} as any);
    return (servicio as any).mapApiDetalleToPersonaje(crearDetalleApi(cambios));
}

/** Una clase lanzadora del catálogo, con su progresión por nivel. */
function claseLanzadora(id: number, nombre: string, niveles: number, cambios: Record<string, any> = {}): any {
    return {
        Id: id,
        Nombre: nombre,
        Conjuros: {
            Arcanos: true, Divinos: false, Psionicos: false, Dependientes_alineamiento: false,
            Lanzamiento_espontaneo: false, Conocidos_total: false, Conocidos_nivel_a_nivel: false, Dominio: false,
            puede_elegir_especialidad: true, Clase_origen: { Id: 0, Nombre: '' }, Listado: [],
            ...(cambios['Conjuros'] ?? {}),
        },
        Mod_salv_conjuros: 'Inteligencia',
        Desglose_niveles: Array.from({ length: niveles }, (_item, index) => ({
            Nivel: index + 1,
            Nivel_max_poder_accesible_nivel_lanzadorPsionico: -1,
            Reserva_psionica: 0,
            Reserva_esencia: 0,
            Conjuros_diarios: { Nivel_0: 0, Nivel_1: 1, Nivel_2: -1 },
            Conjuros_conocidos_nivel_a_nivel: {},
            Conjuros_conocidos_total: 3,
            Ataque_base: '+0',
            Salvaciones: { Fortaleza: '+0', Reflejos: '+0', Voluntad: '+2' },
            Aumentos_clase_lanzadora: [],
            Dotes: [],
            Especiales: [],
        })),
    };
}

const CLAVE_VISTA_A = 'rol.ficha.vista.cuenta-a';
const CLAVE_VISTA_SIN_CUENTA = 'rol.ficha.vista.sin-cuenta';

describe('DetallesPersonajeComponent', () => {
    let component: DetallesPersonajeComponent;
    let fixture: ComponentFixture<DetallesPersonajeComponent>;
    let fichasDescargaBgSvcMock: any;
    let regionSvcMock: any;
    let listaPersonajesSvcMock: any;
    let userSvcMock: any;
    let sesion: { cuenta: { id: string; } | null; estado$: BehaviorSubject<unknown>; };
    let sesionesSvcMock: jasmine.SpyObj<SesionesService>;
    let personajeSvcMock: any;
    let botinSvcMock: jasmine.SpyObj<BotinService>;
    const elemento = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const { texto, textos, titulos, valor, enlace, lateral, filasPares, franja, casillas, etiquetasCabecera, tipoCabecera } = lectorFicha(elemento);

    const crear = (): void => {
        fixture = TestBed.createComponent(DetallesPersonajeComponent);
        component = fixture.componentInstance;
        component.pj = new NuevoPersonajeService().PersonajeCreacion;
        component.pj.Id = 1;
        component.pj.ownerUid = 'test-uid';
    };
    const verPagina = (): void => {
        fixture.detectChanges();
        component.cambiarVista('pagina');
        fixture.detectChanges();
    };
    const pestanas = (): string[] => textos('[role="tab"]');
    const abrirPestana = (nombre: string): void => {
        (Array.from(elemento().querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((p) => limpio(p) === nombre)!).click();
        fixture.detectChanges();
    };
    const botonVista = (nombre: string): HTMLButtonElement =>
        Array.from(elemento().querySelectorAll<HTMLButtonElement>('.personaje-vista__boton')).find((b) => limpio(b.querySelector('span')) === nombre)!;

    beforeEach(async () => {
        localStorage.removeItem(CLAVE_VISTA_A);
        localStorage.removeItem(CLAVE_VISTA_SIN_CUENTA);
        fichasDescargaBgSvcMock = { descargarFichas: jasmine.createSpy('descargarFichas') };
        listaPersonajesSvcMock = {
            actualizarVisibilidadEnCache: jasmine.createSpy('actualizarVisibilidadEnCache'),
            actualizarArchivadoEnCache: jasmine.createSpy('actualizarArchivadoEnCache'),
        };
        regionSvcMock = { getRegiones: () => of([]) };
        userSvcMock = { CurrentUserUid: 'test-uid', IsLoggedIn: true };
        sesion = { cuenta: { id: 'cuenta-a' }, estado$: new BehaviorSubject<unknown>({ tipo: 'con_sesion' }) };
        sesionesSvcMock = jasmine.createSpyObj<SesionesService>('SesionesService', ['historial', 'sesion', 'abrir', 'apuntar', 'comoEsta']);
        botinSvcMock = jasmine.createSpyObj<BotinService>('BotinService', ['botin', 'devolver']);
        personajeSvcMock = {
            actualizarVisibilidadPersonaje: async () => ({ idPersonaje: 1, visible_otros_usuarios: false }),
            actualizarArchivadoPersonaje: async () => ({ idPersonaje: 1, archivado: true }),
            fichaDeApi: (ficha: unknown) => (new PersonajeService({ currentUser: null } as any, {} as any)).fichaDeApi(ficha),
            getDetallesPersonaje: jasmine.createSpy('getDetallesPersonaje'),
        };
        await TestBed.configureTestingModule({
            imports: [MatMenuModule, HabilidadesElegidasComponent],
            declarations: [DetallesPersonajeComponent, TextoManualComponent, ...FICHA_DETALLE_COMPONENTES],
            providers: [
                { provide: FichasDescargaBackgroundService, useValue: fichasDescargaBgSvcMock },
                { provide: ClaseService, useValue: { getClases: () => of([]) } },
                { provide: BotinService, useValue: botinSvcMock },
                { provide: PersonajeService, useValue: personajeSvcMock },
                { provide: PlantillaService, useValue: {} },
                { provide: SesionesService, useValue: sesionesSvcMock },
                { provide: ArmaService, useValue: { getArmas: () => of([]) } },
                { provide: ArmaduraService, useValue: { getArmaduras: () => of([]) } },
                { provide: EquipoService, useValue: { getMuniciones: () => of([]) } },
                { provide: ConjuroService, useValue: { getConjuros: () => of([]) } },
                { provide: ListaPersonajesService, useValue: listaPersonajesSvcMock },
                { provide: UserService, useValue: userSvcMock },
                { provide: RegionService, useValue: regionSvcMock },
                { provide: PlatformSessionService, useValue: sesion },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        }).compileComponents();
        crear();
    });

    afterEach(() => {
        localStorage.removeItem(CLAVE_VISTA_A);
        localStorage.removeItem(CLAVE_VISTA_SIN_CUENTA);
    });

    describe('interruptor de vista', () => {
        it('por defecto enseña la vista por pestañas, con la cabecera compacta', () => {
            fixture.detectChanges();

            expect(component.vista).toBe('pestanas');
            expect(elemento().querySelector('[role="tablist"]')).not.toBeNull();
            expect(elemento().querySelector('.ficha-cabecera--compacta')).not.toBeNull();
            expect(botonVista('Pestañas').getAttribute('aria-pressed')).toBe('true');
            expect(botonVista('Página').getAttribute('aria-pressed')).toBe('false');
            expect(elemento().querySelector('.personaje-vista')?.getAttribute('aria-label')).toBe('Cómo se ve la ficha');
        });

        it('cambia a la página continua y lo recuerda por cuenta en este navegador', () => {
            fixture.detectChanges();
            botonVista('Página').click();
            fixture.detectChanges();

            expect(component.vista).toBe('pagina');
            expect(elemento().querySelector('[role="tablist"]')).toBeNull();
            expect(elemento().querySelector('.ficha-cabecera--compacta')).toBeNull();
            expect(botonVista('Página').getAttribute('aria-pressed')).toBe('true');
            expect(localStorage.getItem(CLAVE_VISTA_A)).toBe('pagina');

            // Otra ficha que se abre después sale ya con la página continua.
            fixture.destroy();
            crear();
            fixture.detectChanges();
            expect(component.vista).toBe('pagina');

            botonVista('Pestañas').click();
            expect(localStorage.getItem(CLAVE_VISTA_A)).toBe('pestanas');
        });

        it('cada cuenta tiene su preferencia; sin cuenta, la de este navegador sin sesión', () => {
            localStorage.setItem(CLAVE_VISTA_A, 'pagina');
            sesion.cuenta = null;
            fixture.detectChanges();
            expect(component.vista).toBe('pestanas');

            component.cambiarVista('pagina');
            expect(localStorage.getItem(CLAVE_VISTA_SIN_CUENTA)).toBe('pagina');
            localStorage.setItem(CLAVE_VISTA_A, 'pestanas');

            // La cuenta se confirma con la ficha ya abierta: entonces manda su preferencia.
            sesion.cuenta = { id: 'cuenta-a' };
            sesion.estado$.next({ tipo: 'con_sesion' });
            expect(component.vista).toBe('pestanas');
        });

        it('una preferencia que no se entiende vuelve a la vista por defecto', () => {
            localStorage.setItem(CLAVE_VISTA_A, 'tabla');
            fixture.detectChanges();
            expect(component.vista).toBe('pestanas');
        });
    });

    describe('vista por pestañas', () => {
        beforeEach(() => {
            component.pj = fichaDeLaApi({ dotes: [{ Dote: { Id: 7, Nombre: 'Rastrear' }, Contexto: { Entidad: 'personaje', Extra: '', Id_extra: -1, Origen: 'Explorador' } }] });
            fixture.detectChanges();
        });

        it('enseña arriba la franja y las características, y las pestañas que tienen algo', () => {
            const resumen = elemento().querySelector('.personaje-resumen') as HTMLElement;
            // En la franja compacta, «PG» y «CA», con el nombre entero como nombre accesible.
            expect(franja(resumen).map(([etiqueta]) => etiqueta)).toEqual(['PG', 'CA', 'Iniciativa', 'Ataque base', 'Presa', 'Velocidad']);
            expect(resumen.querySelector('.ficha-franja__etiqueta')?.getAttribute('aria-label')).toBe('Puntos de golpe');
            expect(casillas(resumen).map(([abreviatura]) => abreviatura)).toEqual(['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR']);
            expect(pestanas()).toEqual(['Combate', 'Habilidades', 'Capacidades', 'Equipo', 'Historia']);
            expect(tipoCabecera()).toBe('Centauro · Explorador 8 · NEP 14');
        });

        it('empieza en Combate, con el desglose de las salvaciones, la CA, la presa y la iniciativa', () => {
            const panel = elemento().querySelector('[role="tabpanel"]') as HTMLElement;
            expect(panel.getAttribute('aria-labelledby')).toBe(component.idPestana('combate'));
            expect(titulos('[role="tabpanel"]')).toEqual(['Salvaciones', 'Clase de armadura', 'Presa e iniciativa']);
            expect(filasPares(lateral('Salvaciones'))[0]).toEqual(['Fortaleza Constitución +4 · Explorador +6 · Centauro +1', '+11']);
            expect(filasPares(lateral('Presa e iniciativa'))).toEqual([
                ['Iniciativa Destreza +4 · Iniciativa mejorada +4', '+8'],
                ['Presa Ataque base +8 · Fuerza +8 · Tamaño (Grande) +4', '+20'],
            ]);
        });

        it('cada pestaña enseña su parte, y las flechas cambian de pestaña', () => {
            abrirPestana('Capacidades');
            expect(titulos('[role="tabpanel"]')).toEqual(['Dotes', 'Aptitudes de clase']);
            expect(enlace('Rastrear')).toBeTruthy();

            abrirPestana('Historia');
            expect(valor('Raza')).toBe('Centauro · Grande');

            const tablist = elemento().querySelector('[role="tablist"]') as HTMLElement;
            tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
            fixture.detectChanges();
            expect(component.pestanaActiva).toBe('combate');
            tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
            fixture.detectChanges();
            expect(component.pestanaActiva).toBe('historia');
            expect(elemento().querySelector(`#${component.idPestana('historia')}`)?.getAttribute('aria-selected')).toBe('true');
            expect(elemento().querySelector(`#${component.idPestana('historia')}`)?.getAttribute('tabindex')).toBe('0');
        });
    });

    describe('la pestaña Incarnum (Magic of Incarnum, opción B)', () => {
        it('sale con lo que calcula la API y la formación de partida, en las dos vistas', () => {
            component.pj = fichaDeLaApi({ incarnum: personajeIncarnumApi() });
            fixture.detectChanges();

            expect(pestanas()).toContain('Incarnum');
            abrirPestana('Incarnum');
            expect(titulos('[role="tabpanel"]')).toEqual(['Incarnum', 'Chakras y formación de partida', 'Receptáculos de esencia']);
            expect(valor('Reserva de esencia')).toBe('7 Encarnado 5, Esencia del azurín 1, Dureza azur 1');
            expect(valor('Crisoles a la vez · vínculos')).toBe('4 · 1');
            expect(texto()).toContain('Vinculada · 2 de esencia');
            const fusion = spyOn(component.fusionDetallesId, 'emit');
            enlace('Yelmo de cristal').click();
            expect(fusion).toHaveBeenCalledWith(284);

            component.cambiarVista('pagina');
            fixture.detectChanges();
            expect(titulos()).toContain('Chakras y formación de partida');
        });

        it('sin nada de incarnum no sale la pestaña', () => {
            component.pj = fichaDeLaApi({ incarnum: null });
            fixture.detectChanges();
            expect(pestanas()).not.toContain('Incarnum');
        });
    });

    it('las dos vistas enseñan lo mismo; solo cambia la colocación', () => {
        component.pj = fichaDeLaApi({
            ...crearEquipoFichaApi(),
            dotes: [{ Dote: { Id: 7, Nombre: 'Rastrear' }, Contexto: { Entidad: 'personaje', Extra: '', Id_extra: -1, Origen: 'Explorador' } }],
            idi: [{ Nombre: 'Silvano', Descripcion: '', Secreto: false, Oficial: true }],
            con: [{ Id: 4, Nombre: 'Luz' }],
            ventajas: [{ id: 3, nombre: 'Voluntad de hierro' }],
            familiares: [{ Id: 101, Id_familiar: 5, Nombre: 'Cuervo sabio' }],
            reduccionesDano: [{ valor: '5/plata', origen: 'Licántropo' }],
        });
        component.pj.Personalidad = 'Curiosa y aventurera.';
        component.pj.Contexto = 'Nació en un bosque templado.';
        fixture.detectChanges();

        const enPestanas = new Set<string>();
        const textosPestanas: string[] = [];
        for (const pestana of pestanas()) {
            abrirPestana(pestana);
            titulos('[role="tabpanel"]').forEach((titulo) => enPestanas.add(titulo));
            textosPestanas.push(limpio(elemento().querySelector('[role="tabpanel"]')));
        }

        component.cambiarVista('pagina');
        fixture.detectChanges();
        // En la página, las salvaciones van en sus casillas, junto a las características.
        const enPagina = new Set([...titulos(), 'Salvaciones']);
        expect([...enPagina].sort()).toEqual([...enPestanas].sort());
        expect(casillas().map(([abreviatura]) => abreviatura)).toContain('FORTALEZA');
        for (const fragmento of ['Luz', 'Silvano', 'Cuervo sabio', '5/plata', 'Voluntad de hierro', 'Flechas ×20', 'Curiosa y aventurera.'])
            expect(textosPestanas.join(' ')).withContext(fragmento).toContain(fragmento);
        for (const fragmento of ['Luz', 'Silvano', 'Cuervo sabio', '5/plata', 'Voluntad de hierro', 'Flechas ×20', 'Curiosa y aventurera.'])
            expect(texto()).withContext(fragmento).toContain(fragmento);
    });

    describe('página continua', () => {
        it('el desglose del NEP no cuenta 1 DG racial con niveles de clase (GDM, pág. 172), como la API', () => {
            const pj = fichaDeLaApi();
            pj.Raza = { ...pj.Raza, Dgs_adicionales: { ...pj.Raza.Dgs_adicionales, Cantidad: 1 } } as any;
            pj.NEP = 10;  // el de la API para esta ficha: 8 de clase + 2 de ajuste
            component.pj = pj;
            verPagina();
            expect(valor('Nivel efectivo (NEP)')).toContain('8 de clase + 2 de ajuste');
            expect(valor('Nivel efectivo (NEP)')).not.toContain('DG raciales');
        });

        it('la ficha guardada enseña la penalización de PX por multiclase en la experiencia, como la creación (MJ cap. 3)', () => {
            component.pj = fichaDeLaApi({
                ra: { Id: 24, Nombre: 'Elfo', Ajuste_nivel: 0, Tamano: { Id: 5, Nombre: 'Mediano' }, Dgs_adicionales: { Cantidad: 0 }, Id_clase_predilecta: 9 },
                clases: [
                    { id: 3, nombre: 'Guerrero', nivel: 4, prestigio: false, lanzaConjuros: false },
                    { id: 12, nombre: 'Pícaro', nivel: 1, prestigio: false, lanzaConjuros: false },
                ],
            });
            verPagina();
            expect(valor('Experiencia')).toContain('−20 % de PX');
            component.pj = fichaDeLaApi();
            verPagina();
            expect(valor('Experiencia')).not.toContain('% de PX');
        });

        it('una ficha homebrew dice por qué bajo el nombre: sus componentes y las reglas que se saltó (2026-11-06)', () => {
            component.pj = fichaDeLaApi({
                o: false,
                homebrew: {
                    componentes: [{ tabla: 'idiomas', id: 21, nombre: 'Kajhita' }],
                    decisiones: [{ tipo: 'alineamiento_clase', tabla: 'clases', id: 5, nombre: 'Druida' }],
                },
            });
            verPagina();
            expect(etiquetasCabecera()).toContain('Homebrew');
            expect(textos('.personaje-homebrew')).toEqual(['Homebrew por: Idioma: Kajhita · Alineamiento que no admite su clase: Druida']);
            component.pj = fichaDeLaApi();
            verPagina();
            expect(elemento().querySelector('.personaje-homebrew')).toBeNull();
        });

        it('muerto, lo dice la primera etiqueta; por la situación, aunque no lo lleve apuntado', () => {
            component.pj = fichaDeLaApi({ comoEsta: { situacion: 'muerto', muerto: false, pg: -10 } });
            verPagina();
            expect(etiquetasCabecera()).toEqual(['Muerto', 'Público', 'Oficial']);
            component.pj = fichaDeLaApi({ comoEsta: { situacion: 'moribundo', muerto: false, pg: -3 } });
            verPagina();
            expect(etiquetasCabecera()).toEqual(['Público', 'Oficial']);
        });

        it('el desglose del NEP cuenta el ajuste de los subtipos, que la API suma al NEP', () => {
            component.pj = { ...fichaDeLaApi(), NEP: 15 } as any;  // un subtipo con ajuste +1 (la ficha no trae el de cada uno)
            verPagina();
            expect(valor('Nivel efectivo (NEP)')).toBe('15 · 4 DG raciales + 8 de clase + 3 de ajuste');
        });

        it('enseña la cabecera, los datos, la franja grande y las casillas con las salvaciones', () => {
            component.pj = fichaDeLaApi();
            verPagina();

            expect(tipoCabecera()).toBe('Personaje · Centauro · Explorador 8');
            expect(etiquetasCabecera()).toEqual(['Público', 'Oficial']);
            expect(valor('Raza')).toBe('Centauro · Grande');
            expect(valor('Clase')).toBe('Explorador 8');
            expect(valor('Nivel efectivo (NEP)')).toBe('14 · 4 DG raciales + 8 de clase + 2 de ajuste');
            expect(valor('Tipo de criatura')).toBe('Humanoide monstruoso');
            expect(franja()).toEqual([
                ['Puntos de golpe', '80'],
                ['Clase de armadura', '17'],
                ['Iniciativa', '+8'],
                ['Ataque base', '+8/+3'],
                ['Presa', '+20'],
                ['Velocidad', "50'"],
            ]);
            expect(casillas()[0]).toEqual(['FUE', '26', '+8']);
            expect(casillas()[6]).toEqual(['FORTALEZA', '+11', 'clase +6 · varios +1']);
            expect(casillas()[8]).toEqual(['VOLUNTAD', '+6', 'clase +2']);
        });

        it('la casilla de la salvación enseña la parte épica, que cuenta en su total (reglas épicas, tanda 1)', () => {
            component.pj = fichaDeLaApi({
                salvaciones: {
                    fortaleza: {
                        total: 13,
                        desglose: [
                            { tipo: 'caracteristica', origen: 'Constitución', valor: 4 },
                            { tipo: 'clase', origen: 'Explorador', valor: 6 },
                            { tipo: 'varios', origen: 'Centauro', valor: 1 },
                            { tipo: 'epico', origen: 'Épico', valor: 2 },
                        ],
                    },
                    reflejos: { total: 0, desglose: [] },
                    voluntad: { total: 0, desglose: [] },
                },
            });
            verPagina();
            expect(casillas()[6]).toEqual(['FORTALEZA', '+13', 'clase +6 · varios +1 · épico +2']);
        });

        it('enseña el tamaño que cuenta con su espacio y su alcance, y por qué no es el de la raza', () => {
            component.pj = fichaDeLaApi({
                tamano: {
                    id: 6, nombre: 'Grande', modificador: -1, modificadorPresa: 4, modificadorEsconderse: -4, espacio: 10, alcance: 10,
                    base: { Id: 5, Nombre: 'Mediano' }, pasos: 1, origenes: [{ origen: 'Aptitud grande', pasos: 1 }],
                },
            });
            verPagina();

            expect(valor('Tamaño')).toBe("Grande · espacio 10' · alcance 10'");
            const dato = (component as any).m.datos.find((d: any) => d.etiqueta === 'Tamaño');
            expect(dato.ayuda).toBe('Mediano por su raza; Aptitud grande +1');

            component.pj = fichaDeLaApi({
                tamano: {
                    id: 5, nombre: 'Mediano', modificador: 0, modificadorPresa: 0, modificadorEsconderse: 0, espacio: 5, alcance: 5,
                    base: { Id: 5, Nombre: 'Mediano' }, pasos: 0, origenes: [],
                },
            });
            fixture.detectChanges();
            expect(valor('Tamaño')).toBe("Mediano · espacio 5' · alcance 5'");
            expect((component as any).m.datos.find((d: any) => d.etiqueta === 'Tamaño').ayuda).toBeNull();
        });

        it('no enseña lo que la API da null ni lo que es de relleno', () => {
            component.pj = fichaDeLaApi();
            verPagina();

            for (const etiqueta of ['Deidad', 'Alineamiento', 'Campaña', 'Trama', 'Subtrama', 'Región', 'Raza base', 'Subtipos'])
                expect(valor(etiqueta)).withContext(etiqueta).toBeNull();
            expect(texto()).not.toContain('null');
            expect(texto()).not.toContain('undefined');
            expect(titulos()).not.toContain('Magia');
            expect(titulos()).not.toContain('Defensas especiales');

            component.pj = fichaDeLaApi({ g: 'Sin genero', de: 'No tener deidad' });
            fixture.detectChanges();
            expect(valor('Género')).toBeNull();
            expect(valor('Deidad')).toBeNull();
        });

        it('las clases, la raza, el tipo y la deidad son enlaces a su detalle', () => {
            component.pj = fichaDeLaApi({ de: 'Ehlonna' });
            const clase = spyOn(component.claseDetalles, 'emit');
            const raza = spyOn(component.razaDetalles, 'emit');
            const tipo = spyOn(component.tipoDetalles, 'emit');
            const deidad = spyOn(component.deidadDetallesPorNombre, 'emit');
            verPagina();

            enlace('Explorador 8').click();
            enlace('Centauro').click();
            enlace('Humanoide monstruoso').click();
            enlace('Ehlonna').click();
            expect(clase).toHaveBeenCalledWith('Explorador');
            expect(raza).toHaveBeenCalledWith(30);
            expect(tipo).toHaveBeenCalledWith(jasmine.objectContaining({ Nombre: 'Humanoide monstruoso' }));
            expect(deidad).toHaveBeenCalledWith('Ehlonna');
        });

        it('enseña la campaña, la trama y la subtrama que da la API y nada cuando son null', () => {
            component.pj = fichaDeLaApi({ ncam: 'Costa de la Espada', ntr: 'Torre eclipsada', nst: null });
            verPagina();

            expect(valor('Campaña')).toBe('Costa de la Espada');
            expect(valor('Trama')).toBe('Torre eclipsada');
            expect(valor('Subtrama')).toBeNull();
        });
    });

    describe('cabecera', () => {
        it('enseña «Creado por ti» bajo el nombre cuando el personaje es de la sesión', () => {
            fixture.detectChanges();

            const pie = elemento().querySelector('.ficha-cabecera__identidad .ficha-cabecera__pie');
            expect(limpio(pie)).toBe('Creado por ti');
            expect(pie?.querySelector('button')).toBeNull();
        });

        it('el creador de otro personaje es un enlace a su perfil público', () => {
            component.pj.ownerUid = 'otro-uid';
            component.pj.ownerDisplayName = 'Aramil';
            const perfil = spyOn(component.perfilPublicoDetalles, 'emit');
            fixture.detectChanges();

            expect(limpio(elemento().querySelector('.ficha-cabecera__pie'))).toBe('Creado por Aramil');
            enlace('Aramil').click();
            expect(perfil).toHaveBeenCalledWith({ uid: 'otro-uid', initialDisplayName: 'Aramil' });
        });

        it('el PDF sale por defecto, se oculta con la entrada y delega en la descarga en segundo plano', () => {
            fixture.detectChanges();
            expect(texto()).toContain('Generar PDF');

            component.pj.Nombre = 'Druida de prueba';
            component.generarFicha();
            expect(fichasDescargaBgSvcMock.descargarFichas).toHaveBeenCalledOnceWith(
                jasmine.objectContaining({ Nombre: 'Druida de prueba' }),
                { incluirConjuros: true, incluirFamiliares: false, incluirCompaneros: false });

            fixture.destroy();
            crear();
            component.mostrarBotonGenerarPdf = false;
            fixture.detectChanges();
            expect(texto()).not.toContain('Generar PDF');
        });

        it('los interruptores de visibilidad y archivado solo los ve el dueño con sesión', () => {
            fixture.detectChanges();
            expect(elemento().querySelectorAll('mat-slide-toggle').length).toBe(2);

            fixture.destroy();
            crear();
            component.pj.ownerUid = 'otro-uid';
            fixture.detectChanges();
            expect(elemento().querySelectorAll('mat-slide-toggle').length).toBe(0);

            fixture.destroy();
            crear();
            userSvcMock.CurrentUserUid = '';
            fixture.detectChanges();
            expect(component.mostrarControlVisibilidad).toBeFalse();
            expect(elemento().querySelectorAll('mat-slide-toggle').length).toBe(0);
        });

        it('cambiar la visibilidad o el archivado actualiza la caché del listado y las etiquetas', async () => {
            component.pj.visible_otros_usuarios = false;
            fixture.detectChanges();
            expect(etiquetasCabecera()).toContain('Privado');

            await component.actualizarVisibilidad(true);
            await component.actualizarArchivado(true);
            fixture.detectChanges();

            expect(component.pj.visible_otros_usuarios).toBeTrue();
            expect(component.pj.Archivado).toBeTrue();
            expect(listaPersonajesSvcMock.actualizarVisibilidadEnCache).toHaveBeenCalledOnceWith(1, true);
            expect(listaPersonajesSvcMock.actualizarArchivadoEnCache).toHaveBeenCalledOnceWith(1, true);
            expect(etiquetasCabecera()).toEqual(jasmine.arrayContaining(['Público', 'Archivado']));
        });
    });

    describe('las clases asociadas de un PNJ (Manual de monstruos, pág. 294; fase 5, tanda 4)', () => {
        const clasesApi = [
            { idClase: 1, nombre: 'Guerrero', asociada: false, deLosDatos: true, clasePnj: false },
            { idClase: 9, nombre: 'Mago', asociada: true, deLosDatos: false, clasePnj: false },
            { idClase: 40, nombre: 'Combatiente', asociada: false, deLosDatos: false, clasePnj: true },
        ];
        const pnj = (puede: boolean): Personaje => ({
            ...fichaDeLaApi({ tipo: 'pnj', vd: 7, clasesAsociadas: clasesApi, puedeCambiarClasesAsociadas: puede }),
            Id: 1,
        });

        it('la ficha enseña cómo se generaron sus características; sin el dato, sin la fila (API 1.35.0)', () => {
            component.pj = { ...fichaDeLaApi({ tipo: 'pnj', vd: 5, metodoCaracteristicas: 'elite' }), Id: 1 };
            verPagina();
            expect(valor('Características')).toBe('Puntuaciones de élite');

            component.pj = { ...fichaDeLaApi({ tipo: 'pnj', vd: 5 }), Id: 1 };
            verPagina();
            expect(valor('Características')).toBeNull();
        });

        it('el mapper lee las clases y quién las decide', () => {
            const ficha = pnj(true);
            expect(ficha.ClasesAsociadas?.map((c) => [c.idClase, c.asociada, c.deLosDatos, c.clasePnj])).toEqual([
                [1, false, true, false], [9, true, false, false], [40, false, false, true],
            ]);
            expect(ficha.PuedeCambiarClasesAsociadas).toBeTrue();
            expect(fichaDeLaApi().ClasesAsociadas).toBeNull();
            expect(fichaDeLaApi().PuedeCambiarClasesAsociadas).toBeFalse();
        });

        it('la ficha las enseña con lo que dice su raza; la de PNJ, fija', () => {
            component.pj = pnj(false);
            verPagina();

            const tarjeta = limpio(lateral('Clases asociadas (VD)'));
            expect(tarjeta).toContain('Guerrero Su raza la tiene asociada');
            expect(tarjeta).toContain('Mago Su raza no la tiene asociada');
            expect(tarjeta).toContain('Combatiente Clase de PNJ: nunca es asociada');
            expect(component.puedeCambiarClasesAsociadas).toBeFalse();
            expect(tarjeta).not.toContain('Como en la raza');
        });

        it('el máster las cambia y la ficha enseña el VD que devuelve la API', async () => {
            personajeSvcMock.cambiarClasesAsociadas = jasmine.createSpy('cambiarClasesAsociadas').and.resolveTo({
                idPersonaje: 1, vd: 8, clasesAsociadas: clasesApi.map((c) => ({ ...c, asociada: c.idClase !== 40 })),
            });
            component.pj = pnj(true);
            verPagina();
            expect(limpio(lateral('Clases asociadas (VD)'))).toContain('Como en la raza');

            await component.cambiarClaseAsociada(1, true);
            fixture.detectChanges();

            expect(personajeSvcMock.cambiarClasesAsociadas).toHaveBeenCalledOnceWith(1, [1, 9]);
            expect(component.pj.vd).toBe(8);
            expect(valor('Valor de desafío (VD)')).toBe('8');

            await component.volverClasesAsociadasDeLaRaza();
            expect(personajeSvcMock.cambiarClasesAsociadas).toHaveBeenCalledWith(1, null);
        });

        it('un PJ o un PNJ sin DG raciales que cuenten no tiene la tarjeta', () => {
            component.pj = { ...fichaDeLaApi({ tipo: 'pnj', vd: 2 }), Id: 1 };
            verPagina();
            expect(lateral('Clases asociadas (VD)')).toBeNull();
        });
    });

    describe('datos del personaje', () => {
        it('enseña la región del catálogo cuando tiene una, y nada con 0', () => {
            regionSvcMock.getRegiones = () => of([{ Id: 2, Nombre: 'Costa de la espada', Oficial: true }]);
            component.pj.Id_region = 2;
            component.pj.Region = { Id: 2, Nombre: '' };
            verPagina();
            expect(valor('Región')).toBe('Costa de la espada');

            component.pj = { ...component.pj, Id_region: 0, Region: { Id: 0, Nombre: 'Sin región' } };
            fixture.detectChanges();
            expect(valor('Región')).toBeNull();
        });

        it('enseña la edad, la altura, el peso y la madurez', () => {
            component.pj.Raza.Nombre = 'Elfo';
            component.pj.Raza.Edad_adulto = 110;
            component.pj.Raza.Edad_mediana = 175;
            component.pj.Raza.Edad_viejo = 263;
            component.pj.Raza.Edad_venerable = 350;
            component.pj.Edad = 180;
            component.pj.Altura = 1.84;
            component.pj.Peso = 73;
            verPagina();

            expect(valor('Edad')).toBe('180 años');
            expect(valor('Altura')).toBe('1,84 m');
            expect(valor('Peso')).toBe('73 kg');
            expect(valor('Madurez')).toBe('Mediana edad · −1 a Fue, Des y Con; +1 a Int, Sab y Car');
            expect((component as any).m.datos.find((d: any) => d.etiqueta === 'Madurez').ayuda)
                .toBe('Adulto: 110 | Mediana: 175 | Viejo: 263 | Venerable: 350\n−1 a Fue, Des y Con; +1 a Int, Sab y Car');
        });

        it('pasa a metros la altura que llega en centímetros', () => {
            component.pj.Altura = 170;
            verPagina();
            expect(valor('Altura')).toBe('1,70 m');
        });

        it('calcula la madurez venerable y sus modificadores como en C#', () => {
            component.pj.Edad = 95;
            component.pj.Raza.Edad_adulto = 20;
            component.pj.Raza.Edad_mediana = 40;
            component.pj.Raza.Edad_viejo = 60;
            component.pj.Raza.Edad_venerable = 80;

            expect(component.madurezEdad).toEqual(jasmine.objectContaining({ pasos: 3, nombre: 'Venerable', fisico: -6, mental: 3 }));
        });

        it('sin las edades de la raza no enseña la madurez (MJ, tabla 6-5: sin edades no hay etapas)', () => {
            component.pj.Edad = 95;
            component.pj.Raza.Edad_adulto = 0;
            component.pj.Raza.Edad_mediana = 0;
            component.pj.Raza.Edad_viejo = 0;
            component.pj.Raza.Edad_venerable = 0;
            verPagina();

            expect(valor('Edad')).toBe('95 años');
            expect(valor('Madurez')).toBeNull();
        });

        it('los subtipos son enlaces, sin los textos que no se enseñan; la raza base sale si la hay', () => {
            component.pj.Raza.Nombre = 'Aasimar';
            component.pj.Subtipos = [{ Id: 1, Nombre: 'Angelical' }, { Id: 2, Nombre: 'No aplica' }];
            component.pj.RazaBase = { Id: 10, Nombre: 'Humano' };
            const subtipo = spyOn(component.subtipoDetalles, 'emit');
            const raza = spyOn(component.razaDetalles, 'emit');
            verPagina();

            expect(valor('Subtipos')).toBe('Angelical');
            expect(valor('Raza base')).toBe('Humano');
            enlace('Angelical').click();
            expect(subtipo).toHaveBeenCalledWith({ Id: 1, Nombre: 'Angelical' });
            enlace('Humano').click();
            expect(raza).toHaveBeenCalledWith(10);
        });

        it('con el cuerpo de su raza, no hay dato de cuerpo', () => {
            verPagina();
            expect(valor('Cuerpo')).toBeNull();
        });

        it('con un cuerpo que no es el de su raza, salen los dos, y el ajuste de nivel es el del cuerpo', () => {
            component.pj.Raza.Nombre = 'Elfo';
            component.pj.Raza.Ajuste_nivel = 0;
            component.pj.Cuerpo = { ...component.pj.Raza, Id: 77, Nombre: 'Orco', Ajuste_nivel: 2, Ajuste_de: 'cuerpo', Via: { Clave: 'reencarnar', Nombre: 'Reencarnar' } };
            const raza = spyOn(component.razaDetalles, 'emit');
            verPagina();
            expect(valor('Raza')).toBe('Elfo');
            expect(valor('Cuerpo')).toContain('Orco');
            expect(valor('Ajuste de nivel')).toBe('+2');
            enlace('Orco').click();
            expect(raza).toHaveBeenCalledWith(77);
        });

        it('oculta la personalidad y el contexto de relleno', () => {
            component.pj.Contexto = 'Eres totalmente antirol hijo mio.';
            component.pj.Personalidad = 'Rellena un fisco puto vago.';
            verPagina();

            expect(lateral('Personalidad')).toBeNull();
            expect(lateral('Contexto')).toBeNull();
        });
    });

    describe('habilidades', () => {
        it('enseña las que tienen rangos o varios y, con «Ver las N», todas', () => {
            component.pj = fichaDeLaApi();
            verPagina();

            const filas = () => Array.from(lateral('Habilidades')!.querySelectorAll('tbody tr')).map((fila) => textos('td', fila));
            expect(filas()).toEqual([['Avistar de clase', 'Sab', '14', '+18']]);

            enlace('Ver las 2').click();
            fixture.detectChanges();
            expect(filas()).toEqual([['Avistar de clase', 'Sab', '14', '+18'], ['Artesanía (Elegir)', 'Int', '0', '+4']]);
            expect(enlace('Ver solo las que tienen rangos')).toBeTruthy();
        });

        it('marca discretamente las que la ficha no guarda y la API completa al leer (`guardada: false`)', () => {
            component.pj.Habilidades = [
                { Nombre: 'Avistar', Car: 'Sabiduría', Rangos: 4, Rangos_varios: 0, Mod_car: 1, Extra: '', Varios: '', Total: 5, Guardada: true } as any,
                { Nombre: 'Diplomacia', Car: 'Carisma', Rangos: 0, Rangos_varios: 4, Mod_car: 3, Extra: '', Varios: '', Total: 7, Guardada: false } as any,
                { Nombre: 'Sanar', Car: 'Sabiduría', Rangos: 0, Rangos_varios: 0, Mod_car: 1, Extra: '', Varios: '', Total: 1, Guardada: false } as any,
            ];
            verPagina();
            enlace('Ver las 3').click();
            fixture.detectChanges();

            const filas = Array.from(lateral('Habilidades')!.querySelectorAll('tbody tr')) as HTMLElement[];
            expect(filas.map((fila) => textos('td', fila)[0])).toEqual(['Avistar', 'Diplomacia sin guardar', 'Sanar sin guardar']);
            expect(filas.map((fila) => fila.getAttribute('title'))).toEqual([
                null,
                'La ficha no la guarda: la API la completa al leer, con 0 rangos.',
                'La ficha no la guarda: la API la completa al leer, con 0 rangos.',
            ]);
            expect(textos('td', filas[1]).slice(2)).toEqual(['4', '+7']);
        });

        it('el total negativo sale sin el más', () => {
            component.pj.Habilidades = [{ Nombre: 'Trepar', Car: 'Fuerza', Rangos: 1, Rangos_varios: 0, Mod_car: -5, Extra: '', Varios: '' } as any];
            verPagina();

            const fila = textos('tbody td', lateral('Habilidades'));
            expect(fila).toEqual(['Trepar', 'Fue', '1', '-4']);
        });
    });

    describe('capacidades', () => {
        it('enseña el origen de rasgos, raciales, dotes, idiomas y ventajas, y los abre', () => {
            component.pj.Tipo_criatura.Nombre = 'Muerto viviente';
            component.pj.Tipo_criatura.Rasgos = [{ Id: 1, Nombre: 'Inmunidad al veneno', Descripcion: '', Oficial: true } as any];
            component.pj.Raciales = [{ Id: 10, Nombre: 'Sangre antigua', Origen: 'Elfo' } as any];
            component.pj.Dotes = [{ Nombre: 'Alerta', Descripcion: '', Beneficio: '', Pagina: 1, Extra: '', Origen: 'Nivel' }];
            component.pj.Idiomas = [{ Nombre: 'Abisal', Descripcion: 'De los demonios', Secreto: false, Oficial: true, Origen: 'Ventaja' }];
            component.pj.Ventajas = [{ Nombre: 'Voluntad de hierro', Origen: 'Ventaja' }, 'Desventaja: Miopia'];
            const racial = spyOn(component.racialDetallesPorNombre, 'emit');
            const ventaja = spyOn(component.ventajaDetallesPorNombre, 'emit');
            const rasgo = spyOn(component.rasgoDetalles, 'emit');
            const dote = spyOn(component.doteDetalles, 'emit');
            verPagina();

            expect(limpio(lateral('Rasgos del tipo de criatura'))).toContain('Inmunidad al veneno Muerto viviente');
            expect(limpio(lateral('Rasgos raciales'))).toContain('Sangre antigua Elfo');
            expect(limpio(lateral('Dotes'))).toContain('Alerta Nivel');
            expect(limpio(lateral('Idiomas'))).toContain('Abisal Ventaja');
            expect(limpio(lateral('Ventajas y desventajas'))).toContain('Voluntad de hierro Ventaja');
            expect(limpio(lateral('Ventajas y desventajas'))).toContain('Miopia Desventaja');

            enlace('Sangre antigua').click();
            enlace('Voluntad de hierro').click();
            enlace('Miopia').click();
            enlace('Inmunidad al veneno').click();
            enlace('Alerta').click();
            expect(racial).toHaveBeenCalledWith({ id: 10, nombre: 'Sangre antigua' });
            expect(ventaja).toHaveBeenCalledWith({ nombre: 'Voluntad de hierro', origen: 'Ventaja' });
            expect(ventaja).toHaveBeenCalledWith({ nombre: 'Miopia', origen: 'Desventaja' });
            expect(rasgo).toHaveBeenCalledWith(jasmine.objectContaining({ Nombre: 'Inmunidad al veneno' }));
            expect(dote).toHaveBeenCalledWith(jasmine.objectContaining({ Dote: jasmine.objectContaining({ Nombre: 'Alerta' }) }));
        });

        it('sin origen no enseña nota, salvo el tipo de criatura en sus rasgos', () => {
            component.pj.Tipo_criatura.Nombre = 'Humanoide';
            component.pj.Tipo_criatura.Rasgos = [{ Id: 1, Nombre: 'Rasgo base', Descripcion: '', Oficial: true } as any];
            component.pj.Dotes = [{ Nombre: 'Alerta', Descripcion: '', Beneficio: '', Pagina: 1, Extra: '', Origen: '' }];
            verPagina();

            const notas = textos('.personaje-nota');
            expect(notas).toEqual(['Humanoide']);
        });

        it('lee las raciales con claves antiguas y, si no tiene, las de la raza', () => {
            (component.pj as any).Raciales = [];
            (component.pj as any).Raza = { ...component.pj.Raza, Raciales: [{ i: 31, n: 'Olfato', o: 'Licantropo' }] };
            verPagina();

            expect(limpio(lateral('Rasgos raciales'))).toContain('Olfato Licantropo');
        });

        it('enseña las plantillas con lo que dan y las abre', () => {
            component.pj.Plantillas = [{ Id: 1, Nombre: 'Liche', Multiplicador_dgs_lic: 0, Tipo_dgs_lic: 'd12', Suma_dgs_lic: 0, Ajuste_nivel: 4, Heredada: false } as any];
            const plantilla = spyOn(component.plantillaDetalles, 'emit');
            verPagina();

            expect(textos('li', lateral('Plantillas'))).toEqual(['Liche ajuste de nivel +4 · adquirida']);
            enlace('Liche').click();
            expect(plantilla).toHaveBeenCalledWith({ id: 1, nombre: 'Liche' });
        });

        it('enseña los familiares y compañeros en «Mascotas», como Companion, y abre su detalle', () => {
            component.pj.Familiares = [{ Id: 101, Nombre: 'Cuervo sabio' } as any];
            component.pj.Companeros = [{ Id: 202, Nombre: 'Lobo fiel' } as any];
            const monstruo = spyOn(component.monstruoDetalles, 'emit');
            verPagina();

            expect(textos('.ficha-subtitulo, li', lateral('Mascotas')))
                .toEqual(['Familiares', 'Cuervo sabio', 'Compañeros animales', 'Lobo fiel']);
            enlace('Lobo fiel').click();
            expect(monstruo).toHaveBeenCalledWith(jasmine.objectContaining({ Id: 202 }));
        });

        it('enseña la mascota inactiva hasta que vuelva a cumplir (`Inactiva` de la ficha), con el porqué en su ayuda', () => {
            component.pj.Companeros = [{ Id: 202, Nombre: 'Lomo', Inactiva: true } as any, { Id: 203, Nombre: 'Lobo fiel' } as any];
            verPagina();

            expect(textos('li', lateral('Mascotas')))
                .toEqual(['Lobo fiel', 'Lomo (inactivo hasta que vuelva a cumplir lo que pide su fila)']);
        });

        it('usa el comodín de la API para los extras de los especiales', () => {
            component.pj = fichaDeLaApi({
                especiales: [
                    { id: 38, nombre: 'Enemigo predilecto', idExtra: 40, extra: 'Primero', extraComodin: null },
                    { id: 50, nombre: 'Saber bárdico', idExtra: 13, extra: 'Cualquiera', extraComodin: 'cualquiera' },
                    { id: 51, nombre: 'Esquiva asombrosa', idExtra: 110, extra: 'Elegir', extraComodin: 'elegir' },
                    { id: 30, nombre: 'Empatía salvaje', idExtra: null, extra: null, extraComodin: null },
                ],
            });
            const especial = spyOn(component.especialDetallesPorNombre, 'emit');
            verPagina();

            expect(textos('li', lateral('Aptitudes de clase'))).toEqual(['Enemigo predilecto (Primero)', 'Saber bárdico', 'Esquiva asombrosa (Elegir)', 'Empatía salvaje']);
            enlace('Saber bárdico').click();
            expect(especial).toHaveBeenCalledWith('Saber bárdico');
        });
    });

    // Un enano (`GET /personajes/{id}` de la rama `mutadas/condicionales` en `rol_dev`, en una transacción deshecha,
    // 2026-11-12): lo que sus rasgos suman solo en un caso, aparte de la CA y del ataque.
    describe('los bonificadores condicionales de sus rasgos', () => {
        const ENANO = {
            bonificadoresCondicionales: [
                { objetivo: { Id: 2, Nombre: 'Ataque' }, tipoBonificador: { Id: 14, Nombre: 'Racial' }, valor: 1,
                    condicion: 'Contra orcos y trasgoides', contra: [{ Catalogo: 'subtipo', Id: 68, Nombre: 'Orco' }],
                    origen: '+1 de ataque contra orcos y trasgoides', frase: 'Ataque +1 (racial) contra orcos y trasgoides' },
                { objetivo: { Id: 1, Nombre: 'CA' }, tipoBonificador: { Id: 8, Nombre: 'Esquiva' }, valor: 4,
                    condicion: 'Contra gigantes', contra: [{ Catalogo: 'tipo_criatura', Id: 10, Nombre: 'Gigante' }],
                    origen: '+4 de esquiva a la ca contra gigantes', frase: 'CA +4 (esquiva) contra gigantes' },
            ],
        };

        it('en su lateral, con la cifra, el tipo, la condición y el rasgo; sin ninguno no sale', () => {
            component.pj = fichaDeLaApi(ENANO);
            verPagina();
            const bloque = limpio(lateral('Bonificadores condicionales'));
            expect(bloque).toContain('Ataque (racial)');
            expect(bloque).toContain('+1');
            expect(bloque).toContain('Contra orcos y trasgoides · +1 de ataque contra orcos y trasgoides');
            expect(bloque).toContain('CA (esquiva)');
            expect(bloque).toContain('+4');
            component.pj = fichaDeLaApi({ bonificadoresCondicionales: [] });
            fixture.detectChanges();
            expect(lateral('Bonificadores condicionales')).toBeNull();
        });
    });

    // El humano necrófago 7.º de `rol_dev` (`GET /personajes/{id}` de un ensayo en una transacción deshecha, 2026-11-07):
    // las armas naturales ya resueltas por la API y los DG de su clase (la tabla de la clase 486 da 3 DG a 7.º).
    describe('las armas naturales y los DG de una clase de monstruo (Libris Mortis)', () => {
        const NECROFAGO_7 = {
            clases: [{ id: 486, nombre: 'Necrófago', nivel: 7, dgs: 3, prestigio: false, sinPenalizacionMulticlase: true,
                lanzaConjuros: false, caracteristicaLanzamiento: null, modificadorLanzamiento: null }],
            armasNaturales: [
                { Id_arma_natural: 1, Arma_natural: 'Mordisco', Cantidad: 1, Dano: '1d8', Primaria: true, Forma: 'normal', Texto: 'Mordisco 1d8' },
                { Id_arma_natural: 2, Arma_natural: 'Garra', Cantidad: 2, Dano: '1d4', Primaria: false, Forma: 'normal', Texto: '2 garras 1d4 (ataques secundarios)' },
            ],
        };

        it('en «Página», las armas naturales junto a las aptitudes, y la clase con sus DG', () => {
            component.pj = fichaDeLaApi(NECROFAGO_7);
            verPagina();
            expect(textos('li', lateral('Armas naturales'))).toEqual(['Mordisco 1d8', '2 garras 1d4 (ataques secundarios)']);
            expect(valor('Clase')).toBe('Necrófago 7 (3 DG)');
        });

        it('cada una con su ataque y su daño, y de dónde salen (API 1.103.0)', () => {
            const parte = (origen: string, valor: number) => ({ tipo: 'caracteristica', origen, valor });
            const ataque = (total: number, dano: string, minimo: number | null, ...partes: any[]) => [{
                uso: 'natural', cabeza: null, bonificadores: [total], texto: `+${total}`, ataque: { total, desglose: partes },
                dano: { texto: dano, total: -1, minimo, desglose: partes }, critico: { texto: 'x2', origenes: [] },
            }];
            component.pj = fichaDeLaApi({ armasNaturales: [
                { ...NECROFAGO_7.armasNaturales[0], Ataques: ataque(9, '1d8+3', null, parte('Fuerza', 3)) },
                { Id_arma_natural: 7, Arma_natural: 'Toque', Cantidad: 1, Dano: '1d4', Primaria: true, De_toque: true, Forma: 'normal', Texto: 'Toque 1d4',
                    Ataques: ataque(8, '1d4-1', 1, parte('Fuerza', -1)) },
            ] });
            verPagina();
            expect(textos('li', lateral('Armas naturales'))).toEqual(['Mordisco 1d8 · Ataque +9, daño 1d8+3, crítico x2', 'Toque 1d4 · Ataque de toque +8, daño 1d4-1 (mínimo 1), crítico x2']);
            expect(lateral('Armas naturales')?.textContent).toContain('Con un arma en la mano, todas son secundarias.');
        });

        it('en «Pestañas», en Capacidades', () => {
            component.pj = fichaDeLaApi(NECROFAGO_7);
            fixture.detectChanges();
            abrirPestana('Capacidades');
            expect(titulos('[role="tabpanel"]')).toContain('Armas naturales');
        });

        it('cada forma de un licántropo con su frase; sin armas no sale la lateral; una clase normal, sin DG', () => {
            component.pj = fichaDeLaApi({
                armasNaturales: [{ Id_arma_natural: 1, Arma_natural: 'Mordisco', Cantidad: 1, Dano: '1d6', Primaria: true, Forma: 'animal', Texto: 'Mordisco 1d6 (en forma animal)' }],
            });
            verPagina();
            expect(textos('li', lateral('Armas naturales'))).toEqual(['Mordisco 1d6 (en forma animal)']);
            expect(component.pj.Armas_naturales?.[0].Forma).toBe('animal');

            component.pj = fichaDeLaApi({ armasNaturales: [] });
            fixture.detectChanges();
            expect(lateral('Armas naturales')).toBeNull();
            expect(texto()).not.toContain(' DG)');
        });
    });

    describe('magia', () => {
        it('enseña la progresión de cada clase lanzadora con el catálogo', () => {
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 1, Caracteristica_lanzamiento: 'Inteligencia' }];
            component.clasesCatalogo = [claseLanzadora(1, 'Mago', 1, { Conjuros: { Dependientes_alineamiento: true, Conocidos_total: true } })];
            const clase = spyOn(component.claseDetalles, 'emit');
            verPagina();

            const magia = limpio(lateral('Magia'));
            expect(magia).toContain('Mago 1');
            expect(magia).toContain('Lanzador arcano · Nivel de lanzador 1 · Dependiente de alineamiento · Salvación (Inteligencia)');
            expect(magia).toContain('Niveles diarios 0, 1');
            expect(magia).toContain('Conocidos 3');
            lateral('Magia')!.querySelector<HTMLButtonElement>('button.ficha-enlace')!.click();
            expect(clase).toHaveBeenCalledWith('Mago');
        });

        it('enseña el nivel de lanzador, los conjuros al día y los puntos de poder que da la API (MJ tabla 1-1, MPE tabla 2-1)', () => {
            component.pj.desgloseClases = [
                {
                    Nombre: 'Clérigo', Nivel: 1, Caracteristica_lanzamiento: 'Sabiduría', Caracteristica_cd: 'Carisma', Modificador_cd: 2, Nivel_lanzador: 1,
                    Conjuros_diarios: [
                        { nivel: 0, base: 3, adicionales: 0, especialista: 0, dominio: 0, total: 3, puedeLanzar: true },
                        { nivel: 1, base: 1, adicionales: 1, especialista: 0, dominio: 1, total: 3, puedeLanzar: true },
                    ],
                    Puntos_poder: null,
                },
                { Nombre: 'Paladín', Nivel: 4, Caracteristica_lanzamiento: 'Sabiduría', Nivel_lanzador: 2, Conjuros_diarios: [], Puntos_poder: null },
            ];
            component.clasesCatalogo = [
                claseLanzadora(1, 'Clérigo', 1, { Conjuros: { Arcanos: false, Divinos: true } }),
                claseLanzadora(2, 'Paladín', 4, { Conjuros: { Arcanos: false, Divinos: true } }),
            ];
            verPagina();

            const magia = limpio(lateral('Magia'));
            expect(magia).toContain('Conjuros al día 0: 3 · 1: 1+2');
            expect(magia).toContain('CD 12 + nivel (Carisma)');
            expect(magia).toContain('Nivel de lanzador 2');
        });

        it('enseña el nivel de lanzador efectivo por clase con los aumentos guardados', () => {
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 10 }, { Nombre: 'Archimago', Nivel: 2 }];
            component.pj.ProgresionLanzador = {
                selecciones: [
                    { idClaseAplicada: 187, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 186 },
                    { idClaseAplicada: 187, nivelClaseAplicado: 2, indiceAumento: 1, idClaseObjetivo: 186 },
                ],
            };
            component.clasesCatalogo = [
                claseLanzadora(186, 'Mago', 20),
                { Id: 187, Nombre: 'Archimago', Conjuros: { Arcanos: false, Divinos: false, Psionicos: false }, Aumenta_clase_lanzadora: true, Desglose_niveles: [] } as any,
            ];
            verPagina();

            expect(limpio(lateral('Magia'))).toContain('Nivel de lanzador 12');
            expect(component.getSubchipsLanzadorClase({ Nombre: 'Archimago', Nivel: 2 })).toEqual([]);
            expect(component.pj.Niveles_lanzador?.[0]?.nivelLanzador).toBe(12);
        });

        // Krau (Races of Destiny, pág. 54): +2 desde el 2.º nivel al nivel de lanzador, sin pasar de sus DG, como la ficha
        // de la API (`nivelLanzadorConRasgos`), también sin ella (la vista previa de la creación).
        it('sin el nivel de lanzador de la API, cuenta lo que le suma krau sin pasar de sus DG', () => {
            const krau = {
                Id: 4873, Nombre: 'Sigilo de poder: krau (magia)',
                Bonificadores_condicionales: [{ Id: 69, Objetivo: { Id: 15, Nombre: 'Nivel de lanzador', Cifra_ficha: 'nivel_lanzador' },
                    Tipo_bonificador: { Id: 19, Nombre: 'Sin tipo', Apila: true }, Cantidad: 2, Condicion: null, Contra: [], Tope_dg: true }],
            } as any;
            // La vista previa de la creación: se recalcula en cada revisión.
            component.esPreviewNuevoPersonaje = true;
            component.pj.Raza = { ...component.pj.Raza, Dgs_adicionales: { Cantidad: 0, Dado: '', Tipo_criatura: '' } } as any;
            component.pj.Raciales = [krau];
            component.pj.Plantillas = [];
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 5 }, { Nombre: 'Guerrero', Nivel: 2 }];
            component.clasesCatalogo = [
                claseLanzadora(1, 'Mago', 20),
                { Id: 2, Nombre: 'Guerrero', Conjuros: { Arcanos: false, Divinos: false, Psionicos: false }, Desglose_niveles: [] } as any,
            ];
            verPagina();

            // Mago 5 / guerrero 2 (7 DG): 5 + 2.
            expect(component.getSubchipsLanzadorClase({ Nombre: 'Mago', Nivel: 5 })).toContain('Nivel de lanzador 7');
            expect(component.pj.Niveles_lanzador?.[0]?.nivelLanzador).toBe(7);

            // Mago 6 (6 DG): sin pasar de sus DG, 6; sin krau, lo de la clase.
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 6 }];
            verPagina();
            expect(component.getSubchipsLanzadorClase({ Nombre: 'Mago', Nivel: 6 })).toContain('Nivel de lanzador 6');
            component.pj.Raciales = [];
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 5 }, { Nombre: 'Guerrero', Nivel: 2 }];
            verPagina();
            expect(component.getSubchipsLanzadorClase({ Nombre: 'Mago', Nivel: 5 })).toContain('Nivel de lanzador 5');
        });

        it('con el nivel de lanzador de la API no añade el calculado; el de su raza va aparte (lanzamiento racial)', () => {
            component.pj.desgloseClases = [{ Nombre: 'Mago', Nivel: 10 }, { Nombre: 'Archimago', Nivel: 2 }];
            component.pj.ProgresionLanzador = {
                selecciones: [
                    { idClaseAplicada: 187, nivelClaseAplicado: 1, indiceAumento: 1, idClaseObjetivo: 186 },
                    { idClaseAplicada: 187, nivelClaseAplicado: 2, indiceAumento: 1, idClaseObjetivo: 186 },
                ],
            };
            component.clasesCatalogo = [
                claseLanzadora(186, 'Mago', 20),
                { Id: 187, Nombre: 'Archimago', Conjuros: { Arcanos: false, Divinos: false, Psionicos: false }, Aumenta_clase_lanzadora: true, Desglose_niveles: [] } as any,
            ];
            verPagina();

            const chips = component.getSubchipsLanzadorClase({ Nombre: 'Mago', Nivel: 10, Nivel_lanzador: 11, Nivel_lanzamiento_racial: 4 } as any);
            expect(chips).toContain('Nivel de lanzador 11');
            expect(chips).not.toContain('Nivel de lanzador 12');
            expect(chips).toContain('4 de su raza');
        });

        it('enseña escuelas prohibidas y dominios aunque lleguen como texto u objeto', () => {
            component.pj.Escuelas_prohibidas = ['Evocación', { Nombre: 'Ilusión' }, { Nombre: '  ' } as any];
            (component.pj as any).Dominios = [{ Nombre: 'Guerra' }, { nombre: 'Bien' }, 'Magia'];
            verPagina();

            expect(component.getEscuelasProhibidasVisibles()).toEqual(['Evocación', 'Ilusión']);
            expect(component.getDominiosVisibles()).toEqual(['Guerra', 'Bien', 'Magia']);
            expect(valor('Escuelas prohibidas')).toBe('Evocación, Ilusión');
            expect(valor('Dominios')).toBe('Guerra, Bien, Magia');
            expect(texto()).not.toContain('[object Object]');
        });

        it('enseña los conjuros conocidos y las sortílegas con sus datos, y los abre', () => {
            const luz = { Id: 1, Nombre: 'Luz' } as any;
            component.pj.Conjuros = [luz];
            component.pj.Sortilegas = [{
                Conjuro: { Id: 2, Nombre: 'Levitar' }, Nivel_lanzador: 9, Usos_diarios: 'A voluntad', Dgs_necesarios: 4,
                Descripcion: 'Innato', Origen: 'Azotamentes',
            } as any];
            const conjuro = spyOn(component.conjuroDetalles, 'emit');
            const sortilega = spyOn(component.sortilegaDetalles, 'emit');
            verPagina();

            expect(textos('li', lateral('Aptitudes sortílegas'))).toEqual(['Levitar NL 9 · A voluntad · desde 4 DG · Innato']);
            enlace('Luz').click();
            enlace('Levitar').click();
            expect(conjuro).toHaveBeenCalledWith(luz);
            expect(sortilega).toHaveBeenCalledWith(jasmine.objectContaining({ Nivel_lanzador: 9 }));
        });
    });

    describe('combate y equipo', () => {
        it('enseña las salvaciones de la API con su total, que incluye la característica', () => {
            component.pj = fichaDeLaApi();
            fixture.detectChanges();

            expect(component.salvacionesVisibles.map((salvacion) => salvacion.total)).toEqual([11, 14, 6]);
            expect(component.salvacionesVisibles[0]).toEqual(jasmine.objectContaining({
                clase: 6, claseOrigenes: 'Explorador', varios: 1, variosOrigenes: 'Centauro',
                desglose: 'Constitución +4\nExplorador +6\nCentauro +1',
            }));
            // La parte de clase sin origen (el «Placeholder» de las fichas antiguas) cuenta y se nombra por su tipo.
            expect(component.salvacionesVisibles[1].claseOrigenes).toBe('');
            expect(filasPares(lateral('Salvaciones'))[1]).toEqual(['Reflejos Destreza +4 · Clase +6 · Centauro +4', '+14']);
        });

        it('enseña la defensa, lo que suma el equipo a las salvaciones, el equipo y el dinero', () => {
            component.pj = fichaDeLaApi(crearEquipoFichaApi());
            verPagina();

            expect(component.caDisclaimer).toContain('Cota de mallas +5 (armadura)');
            expect(franja()[1][1]).toBe('18 toque 11 · desprev. 16');
            expect(filasPares(lateral('Clase de armadura')).map(([nombre, numero]) => [nombre.split(' ')[0], numero])).toEqual([
                ['Clase', '18'], ['Toque', '11'], ['Desprevenido', '16'], ['Destreza', '+2'], ['Penalizador', '-5'], ['Fallo', '35%'],
            ]);
            expect(casillas()[6][2]).toContain('equipo +1');
            const equipo = limpio(lateral('Equipo y carga'));
            expect(valor('Dinero')).toBe('12,5 po');
            expect(valor('Peso total')).toBe('96 lb · carga media');
            expect(equipo).toContain('Flechas ×20');
            expect(equipo).toContain('Equipado (hombros)');
            expect(equipo).toContain('Salvaciones +2 (competencia) contra encantamientos');
            expect(equipo).not.toContain('Todavía no tiene equipo comprado.');
        });

        it('la velocidad es la que le queda con la armadura y la carga, y la ayuda dice la suya', () => {
            component.pj = fichaDeLaApi({ ...crearEquipoFichaApi(), cor: 30 });
            verPagina();
            const velocidad = () => component.m.franja.find((dato) => dato.etiqueta === 'Velocidad')!;
            expect(franja().find(([etiqueta]) => etiqueta === 'Velocidad')?.[1]).toBe("20'");
            expect(velocidad().ayuda).toContain("Sin la armadura y la carga, 30'.\nAl correr, ×4.");
            expect(limpio(lateral('Equipo y carga'))).toContain('carga media');

            component.pj = fichaDeLaApi({
                ...crearEquipoFichaApi(), cor: 30,
                movimiento: { ...crearEquipoFichaApi()['movimiento'], reducidaPor: ['carga'], multiplicadorCorrer: 0 },
            });
            verPagina();
            expect(velocidad().ayuda).toContain("Sin la carga, 30'.\nNo puede correr.");
        });

        it('lo que anula de los críticos y los furtivos va con su clase de armadura', () => {
            const defensa = { ...crearEquipoFichaApi()['defensa'], fortificacion: { criticos: 100, furtivos: 100, condicionales: [],
                origenes: [{ origen: 'Muerto viviente', porcentaje: 100, solo: null, aparte: false, cuenta: true }] } };
            component.pj = fichaDeLaApi(crearEquipoFichaApi({ defensa }));
            verPagina();
            expect(filasPares(lateral('Clase de armadura')).pop()?.slice(0, 2)).toEqual(['Críticos y furtivos Muerto viviente 100%', 'Inmune']);
        });

        it('sin armadura puesta no enseña la Destreza máxima ni el penalizador', () => {
            component.pj = fichaDeLaApi(crearEquipoFichaApi({
                equipo: [],
                defensa: { ...crearEquipoFichaApi()['defensa'], destrezaMaxima: null, penalizadorArmadura: 0, falloConjuroArcano: 0 },
            }));
            verPagina();

            const defensa = limpio(lateral('Clase de armadura'));
            expect(defensa).toContain('Toque');
            expect(defensa).not.toContain('Destreza máxima');
            expect(defensa).not.toContain('Penalizador de armadura');
            expect(limpio(lateral('Equipo y carga'))).toContain('Todavía no tiene equipo comprado.');
        });

        it('no enseña la presa cuando la API no la da, ni el ataque base de relleno', () => {
            component.pj = fichaDeLaApi({ a: '-', presa: null });
            verPagina();

            expect(component.tienePresaVisible()).toBeFalse();
            expect(franja().map(([etiqueta]) => etiqueta)).not.toContain('Presa');
            expect(franja().map(([etiqueta]) => etiqueta)).not.toContain('Ataque base');
            expect(texto()).not.toContain('Presa');
        });

        it('enseña la reducción del daño, las resistencias y los enemigos predilectos con su origen', () => {
            component.pj.Rds = [{ Modificador: '5/plata', Origen: 'Licántropo' }];
            component.pj.Rcs = [{ Modificador: '12', Origen: 'Drow' }];
            component.pj.Res = [{ Modificador: 'Fuego 10', Origen: 'Tiflin' }];
            component.pj.enemigosPredilectos = [{ id: 3, nombre: 'Orcos', bono: 4, veces: 2 }];
            verPagina();

            expect(filasPares(lateral('Defensas especiales'))).toEqual([
                ['Reducción del daño Licántropo', '5/plata'],
                ['Resistencia a conjuros Drow', '12'],
                ['Resistencia a la energía Tiflin', 'Fuego 10'],
            ]);
            expect(filasPares(lateral('Enemigos predilectos'))).toEqual([['Orcos', '+4']]);
        });

        it('enseña la resistencia a conjuros que tiene, con su condición y de dónde sale, en lugar del texto guardado', () => {
            component.pj.Rcs = [{ Modificador: '11 + nivel de clase', Origen: 'Drow' }];
            component.pj.ResistenciaConjurosTotal = [
                { tipo: 'conjuros', total: 17, condicion: null, partes: [{ origen: 'Drow', valor: 17 }] },
                { tipo: 'conjuros', total: 27, condicion: 'contra energía positiva', partes: [{ origen: 'Liche', valor: 27 }] },
                { tipo: 'poderes', total: 13, condicion: null, partes: [{ origen: 'Liche', valor: 13 }] },
            ];
            verPagina();
            expect(filasPares(lateral('Defensas especiales'))).toEqual([
                ['Resistencia a conjuros Drow', '17'],
                ['Resistencia a conjuros contra energía positiva · Liche', '27'],
                ['Resistencia a poderes Liche', '13'],
            ]);
        });

        it('enseña los puntos de poder con de dónde salen, salvo si son solo los de una clase', () => {
            component.pj.Reserva_psionica = { total: 7, partes: [
                { tipo: 'rasgo', origen: 'Psiónica natural (kalashtar)', valor: 5 }, { tipo: 'dote', origen: 'Talento innato', valor: 2 }] };
            verPagina();
            expect(filasPares(lateral('Puntos de poder'))).toEqual([['Total Psiónica natural (kalashtar) 5, Talento innato 2', '7']]);

        });

        it('los puntos de poder de una sola clase no se repiten: ya se ven en ella', () => {
            component.pj.Reserva_psionica = { total: 14, partes: [{ tipo: 'clase', origen: 'Psiónico', valor: 14 }] };
            verPagina();
            expect(lateral('Puntos de poder')).toBeNull();
        });

        it('enseña los grados sumados entre clases y lo que suman las dotes (tanda 8a)', () => {
            component.pj.GradosSumados = [{
                idEspecial: 7, especial: 'Ataque furtivo', total: 5, extra: '5d6',
                origenes: [{ origen: 'Pícaro', grado: 3 }, { origen: 'Asesino', grado: 2 }],
            }];
            component.pj.BonificadoresDotes = {
                ataque: [{ origen: 'Competencia épica', extra: null, valor: 1 }],
                ataqueArma: [{ origen: 'Soltura con un arma', extra: 'Espada larga', valor: 1 }, { origen: 'Soltura épica con un arma', extra: 'Espada larga', valor: 2 }],
                danoArma: [{ origen: 'Especialización en arma', extra: 'Espada larga', valor: 2 }],
                resistenciaConjuros: [],
                correr: [{ origen: 'Velocidad épica', extra: null, valor: 30 }],
                armaduraNatural: [{ origen: 'Piel blindada', extra: null, valor: 1 }, { origen: 'Piel dracónica', extra: null, valor: 1 }],
                ca: [{ origen: 'Suerte de los héroes', extra: null, valor: 1 }],
            };
            verPagina();

            expect(filasPares(lateral('Aptitudes de clase'))).toEqual([['Ataque furtivo Pícaro 3, Asesino 2', '5d6']]);
            expect(filasPares(lateral('Bonificadores de dotes'))).toEqual([
                ['Ataque Competencia épica', '+1'],
                ['Ataque (Espada larga) Soltura con un arma, Soltura épica con un arma', '+3'],
                ['Daño (Espada larga) Especialización en arma', '+2'],
                ["Velocidad Velocidad épica", "+30'"],
                ['Armadura natural Piel blindada, Piel dracónica', '+2'],
                ['CA Suerte de los héroes', '+1'],
            ]);
        });

        it('una característica perdida sale con «—» y «Perdida»', () => {
            component.pj.Fuerza = 0;
            component.pj.ModFuerza = 0;
            component.pj.Constitucion = 13;
            component.pj.ModConstitucion = 1;
            component.pj.Caracteristicas_perdidas = { Fuerza: true };
            verPagina();

            expect(casillas()[0]).toEqual(['FUE', '—', 'Perdida']);
            expect(elemento().querySelector('.ficha-casilla')?.getAttribute('aria-label')).toBe('Fuerza perdida');
            expect(casillas()[2]).toEqual(['CON', '13', '+1']);
        });

        it('cuando vuela, la velocidad lleva sus otros movimientos y la ayuda de maniobrabilidad', () => {
            component.pj.Correr = 30;
            component.pj.Volar = 40;
            (component.pj as any).Raza = {
                ...(component.pj as any).Raza,
                Maniobrabilidad: {
                    Nombre: 'Perfecta', Velocidad_avance: 'Normal', Flotar: 1, Volar_atras: 1, Contramarcha: 1, Giro: 'Cualquiera',
                    Rotacion: 'Cualquiera', Giro_max: 'Cualquiera', Angulo_ascenso: 'Cualquiera', Velocidad_ascenso: 'Normal',
                    Angulo_descenso: 'Cualquiera', Descenso_ascenso: 1,
                },
            };
            verPagina();

            expect(franja().find(([etiqueta]) => etiqueta === 'Velocidad')?.[1]).toContain("30' volar 40' (perfecta)");
            elemento().querySelector<HTMLButtonElement>('.ficha-ayuda')!.click();
            expect(component.mostrarInfoManiobrabilidad).toBeTrue();
            const secciones = JSON.stringify(component.getManiobrabilidadInfoSecciones());
            expect(secciones).toContain('Perfecta');
            expect(secciones).toContain('Flotar: Sí.');
        });
    });

    describe('vista previa de la creación', () => {
        beforeEach(() => {
            component.esPreviewNuevoPersonaje = true;
        });

        it('se recalcula cuando el borrador cambia por dentro, y no repinta si no cambia nada', () => {
            component.pj.ModConstitucion = 1;
            verPagina();
            expect(component.salvacionesVisibles[0]).toEqual(jasmine.objectContaining({ total: 1, clase: 0, varios: 0 }));
            const antes = component.m;
            fixture.detectChanges();
            expect(component.m).toBe(antes);

            component.pj.Salvaciones.fortaleza.modsClaseos = [{ valor: 2, origen: 'Clase test' }];
            component.pj.Salvaciones.fortaleza.modsVarios = [{ valor: -1, origen: 'Plantilla test' }];
            component.pj.Raciales = [{ Id: 20, Nombre: 'Telepatia', Origen: 'Azotamentes' } as any];
            fixture.detectChanges();

            // En el borrador se suma como en la API: característica + clase + varios.
            expect(component.salvacionesVisibles[0]).toEqual(jasmine.objectContaining({
                nombre: 'Fortaleza', total: 2, clase: 2, claseOrigenes: 'Clase test', varios: -1, variosOrigenes: 'Plantilla test',
            }));
            expect(limpio(lateral('Rasgos raciales'))).toContain('Telepatia Azotamentes');
        });

        it('enseña la iniciativa y la carga aunque valgan 0 al confirmar las características', () => {
            component.caracteristicasConfirmadas = true;
            component.pj.ModDestreza = 0;
            component.pj.Iniciativa_varios = [];
            component.pj.Capacidad_carga = { Ligera: 0, Media: 0, Pesada: 0 };
            verPagina();

            expect(franja().find(([etiqueta]) => etiqueta === 'Iniciativa')?.[1]).toBe('+0');
            expect(valor('Carga ligera')).toBe('0 lb');
            expect(valor('Carga pesada')).toBe('0 lb');
        });

        it('enseña la experiencia a 0 cuando ya aplica el NEP, y nada de dinero, creador, campaña ni etiquetas', () => {
            component.pj.Raza.Ajuste_nivel = 1;
            component.pj.Experiencia = 0;
            component.pj.Campana = 'Costa de la Espada';
            verPagina();

            expect(valor('Experiencia')).toBe('0 PX');
            expect(valor('Dinero')).toBeNull();
            expect(valor('Campaña')).toBeNull();
            expect(elemento().querySelector('.ficha-cabecera__pie')).toBeNull();
            expect(etiquetasCabecera()).not.toContain('Público');
            expect(texto()).not.toContain('Todavía no tiene equipo comprado.');
        });

        it('calcula la iniciativa como el modificador de Destreza más los bonos varios', () => {
            component.pj.ModDestreza = 2;
            component.pj.Iniciativa_varios = [{ Valor: 3, Origen: 'Ventaja' }];
            component.pj.Destreza = 14;
            verPagina();

            expect(franja().find(([etiqueta]) => etiqueta === 'Iniciativa')?.[1]).toBe('+5');
        });
    });

    describe('sesiones (lienzo de sesiones, pantallas 1 y 3)', () => {
        const experienciaParaSubir = () => respuestaSesiones<any>('venta').experiencia;

        it('la barra de PX bajo la cabecera y, si le llegan, «Subir a nivel N» por la puerta de la subida', () => {
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'solicitar');
            component.pj = fichaDeLaApi({ experiencia: experienciaParaSubir() });
            fixture.detectChanges();

            const barra = elemento().querySelector('.personaje-experiencia')!;
            expect(limpio(barra.querySelector('.personaje-experiencia__px'))).toBe('1.000 / 1.000 PX');
            expect(limpio(barra.querySelector('.personaje-experiencia__niveles'))).toBe('nivel 1 → 2');
            expect(barra.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('100');
            expect(limpio(barra.querySelector('.personaje-experiencia__aviso'))).toBe('Puede subir de nivel');
            (barra.querySelector('.personaje-experiencia__boton') as HTMLButtonElement).click();
            expect(puerta.solicitar).toHaveBeenCalledWith(10, 'subida');
            expect(pestanas()).toContain('Historial');
        });

        it('con un nivel de dragón pendiente, el botón es «Nivel de dragón» y abre su pestaña (contrato: «El avance de edad»)', () => {
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'solicitar');
            component.pj = fichaDeLaApi({
                experiencia: experienciaParaSubir(),
                categoriaEdad: {
                    idPasoEdad: 3240, edad: 5, categoria: { Id: 1, Nombre: 'Cría' }, orden: 1, dgs: 10, ajusteNivel: 5, jugable: true, vd: 4,
                    nivelDeDragon: { pendiente: true, idPasoEdad: 3241, edad: 6, categoria: { Id: 2, Nombre: 'Muy joven' }, orden: 2, dgs: 11,
                        dgsNuevos: 1, dado: 12, ajusteNivel: 5, jugable: true, vd: 5, cambiaDeCategoria: true },
                },
            });
            fixture.detectChanges();
            const boton = elemento().querySelector('.personaje-experiencia__boton') as HTMLButtonElement;
            expect(limpio(boton)).toBe('Nivel de dragón');
            boton.click();
            expect(puerta.solicitar).toHaveBeenCalledWith(10, 'dragon');
        });

        it('sin `experiencia` en la ficha (o sin sesión), ni barra ni historial', () => {
            component.pj = fichaDeLaApi();
            fixture.detectChanges();
            expect(elemento().querySelector('.personaje-experiencia')).toBeNull();
            expect(pestanas()).not.toContain('Historial');

            userSvcMock.IsLoggedIn = false;
            component.pj = fichaDeLaApi({ experiencia: experienciaParaSubir() });
            fixture.detectChanges();
            expect(elemento().querySelector('.personaje-experiencia')).toBeNull();
        });

        describe('el menú de cada pieza de su equipo', () => {
            const botones = () => Array.from(elemento().querySelectorAll<HTMLButtonElement>('.personaje-pieza button'));
            const opciones = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-panel button'));
            const conEquipo = (puedeApuntar: boolean) => {
                component.pj = fichaDeLaApi({ ...crearEquipoFichaApi(), experiencia: { ...experienciaParaSubir(), puedeApuntar } });
                verPagina();
            };
            const abrir = (nombre: string) => {
                botones().find((boton) => boton.getAttribute('aria-label') === `Cambiar ${nombre}`)!.click();
                fixture.detectChanges();
            };

            it('se quita la armadura y vuelve a leer la ficha', async () => {
                conEquipo(true);
                personajeSvcMock.cambiarPiezaDeEquipo = jasmine.createSpy('cambiarPiezaDeEquipo').and.resolveTo();
                personajeSvcMock.getDetallesPersonaje.and.resolveTo(of(fichaDeLaApi({ ...crearEquipoFichaApi({ equipo: [] }), experiencia: experienciaParaSubir() })));
                expect(botones().length).toBe(6);
                abrir('Cota de mallas');
                expect(opciones().map(limpio)).toEqual(['Desequipar', 'No llevar encima']);

                opciones()[0].click();
                await fixture.whenStable();
                expect(personajeSvcMock.cambiarPiezaDeEquipo).toHaveBeenCalledOnceWith(10, 1, { equipado: false });
                expect(personajeSvcMock.getDetallesPersonaje).toHaveBeenCalledWith(10);
                expect(component.cambiandoPieza).toBeFalse();
            });

            it('una pieza que se está mejorando lo dice y no se puede cambiar', () => {
                const equipo = crearEquipoFichaApi();
                equipo['equipo'][0].encargo = { id: 9, nombre: 'Cota de mallas +1', quien: 'poblacion', lugar: 'Vado Hondo', diaEntrega: 8 };
                component.pj = fichaDeLaApi({ ...equipo, experiencia: { ...experienciaParaSubir(), puedeApuntar: true } });
                verPagina();

                expect(botones().length).toBe(5);
                expect(limpio(elemento().querySelector('.personaje-aviso')!)).toBe('La mejoran en Vado Hondo: se recoge desde el día 8');
            });

            it('lo que no lleva puesto se equipa o se deja; si falla, lo dice', async () => {
                conEquipo(true);
                personajeSvcMock.cambiarPiezaDeEquipo = jasmine.createSpy('cambiarPiezaDeEquipo').and.rejectWith(new Error('Esa pieza ya no está en su equipo.'));
                const aviso = spyOn(Swal, 'fire').and.resolveTo({} as any);
                abrir('Flechas ×20');
                expect(opciones().map(limpio)).toEqual(['Equipar', 'No llevar encima']);

                opciones()[1].click();
                await fixture.whenStable();
                expect(personajeSvcMock.cambiarPiezaDeEquipo).toHaveBeenCalledOnceWith(10, 4, { llevado: false });
                expect(aviso).toHaveBeenCalledWith(jasmine.objectContaining({ text: 'Esa pieza ya no está en su equipo.' }));
            });

            it('quien solo mira la ficha no lo tiene', () => {
                conEquipo(false);
                expect(botones()).toEqual([]);
                expect(limpio(elemento())).toContain('Cota de mallas');
            });

            describe('lo que lleva sin identificar y el botín de su campaña', () => {
                const sinIdentificar = {
                    objetos: [{ id: 9, parece: 'anillo', cantidad: 1, tesoro: 'La cueva del ogro', conSorbo: false }],
                    comoSeIdentifica: [{ idConjuro: 71, nombre: 'Identificar', tiempo: '1 hora', costePo: 100, focoPo: 0 }],
                };
                const con = (api: object = {}, puedeApuntar = true) => {
                    component.pj = fichaDeLaApi({ ...crearEquipoFichaApi(), idCampana: 7, sinIdentificar, experiencia: { ...experienciaParaSubir(), puedeApuntar }, ...api });
                    verPagina();
                };
                const anillo = () => Array.from(elemento().querySelectorAll('.personaje-pieza')).find((pieza) => limpio(pieza).includes('Sin identificar'))!;

                it('va entre lo que no se ha puesto, con su etiqueta, y solo se puede devolver', async () => {
                    con();
                    expect(limpio(anillo())).toMatch(/Anillo ?Sin identificar La cueva del ogro/);
                    const piezas = Array.from(elemento().querySelectorAll('.personaje-pieza'));
                    expect(component.m.piezas.slice(0, piezas.indexOf(anillo())).every(({ ref, texto: nombre }) => ref?.equipado || nombre.localeCompare('Anillo', 'es') < 0)).toBeTrue();

                    personajeSvcMock.getDetallesPersonaje.and.resolveTo(of(fichaDeLaApi({ ...crearEquipoFichaApi(), experiencia: experienciaParaSubir() })));
                    abrir('Anillo');
                    expect(opciones().map(limpio)).toEqual(['Devolver al botín']);
                    opciones()[0].click();
                    await fixture.whenStable();
                    fixture.detectChanges();
                    expect(botinSvcMock.devolver).toHaveBeenCalledOnceWith(7, 10, { objetos: [{ idSinIdentificar: 9 }] });
                    expect(anillo()).toBeUndefined();
                });

                it('al pulsarlo dice cómo se identifica; quien solo mira no lo devuelve ni ve el botín', async () => {
                    con({}, false);
                    expect(anillo().querySelector('[mat-icon-button]')).toBeNull();
                    expect(component.botinEntradas).toBeNull();
                    await component.verSinIdentificar(sinIdentificar.objetos[0]);
                    fixture.detectChanges();
                    expect(limpio(document.querySelector('app-sin-identificar'))).toContain('Cómo se identifica');
                    expect(limpio(document.querySelector('app-sin-identificar'))).not.toContain('Devolver al botín');
                    (component.sinIdentificarEntradas!['alCerrar'] as () => void)();
                    fixture.detectChanges();
                    expect(document.querySelector('app-sin-identificar')).toBeNull();
                });

                it('sin equipo, pero con algo sin identificar, el apartado sale igual', () => {
                    con(crearEquipoFichaApi({ equipo: [] }));
                    expect(anillo()).toBeDefined();
                    expect(limpio(elemento())).not.toContain('Todavía no tiene equipo comprado.');
                });

                it('la tarjeta del botín, solo en su campaña y sin archivar', () => {
                    con();
                    expect(component.botinEntradas).toEqual(jasmine.objectContaining({ idCampana: 7, idPersonaje: 10 }));
                    expect(component.botinEntradas).toBe(component.botinEntradas);
                    con({ idCampana: null });
                    expect(component.botinEntradas).toBeNull();
                    con({ archivado: true });
                    expect(component.botinEntradas).toBeNull();
                });
            });
        });

        it('la pestaña «Historial» carga el historial al abrirla', async () => {
            sesionesSvcMock.historial.and.resolveTo({ idPersonaje: 10, puedeApuntar: true, veNotas: true, rolActor: 'jugador', experiencia: experienciaParaSubir(), sesiones: [] });
            component.pj = fichaDeLaApi({ experiencia: experienciaParaSubir() });
            fixture.detectChanges();

            abrirPestana('Historial');
            await component.cargarHistorial();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(elemento().querySelector('app-historial-sesiones')).not.toBeNull();
            expect(sesionesSvcMock.historial).toHaveBeenCalledWith(10);
        });

        it('«Ver la ficha en esta sesión»: la de esa versión con su franja, sin editar, y la vuelta a la de ahora', async () => {
            const cerrada = { ...respuestaSesiones<any>('detalle_abierta'), estado: 'cerrada' };
            sesionesSvcMock.sesion.and.resolveTo({ sesion: leerSesion(cerrada), ficha: crearDetalleApi({ n: 'Myra de antes' }) });
            component.pj = fichaDeLaApi({ experiencia: experienciaParaSubir() });
            fixture.detectChanges();

            await component.verVersion(1, 2);
            fixture.detectChanges();

            expect(sesionesSvcMock.sesion).toHaveBeenCalledWith(10, 1);
            expect(limpio(elemento().querySelector('.personaje-version__titulo'))).toBe('Así era tras la sesión 1 · El camino de Zorvintal · 12 nov 2026');
            expect(textos('.personaje-version__flechas button')).toEqual(['‹ Sesión 0', 'Sesión 2 ›']);
            expect(elemento().querySelector('h1')?.textContent).toContain('Myra de antes');
            expect(elemento().querySelector('.personaje-experiencia')).toBeNull();
            expect(elemento().querySelector('mat-slide-toggle')).toBeNull();
            expect(pestanas()).not.toContain('Historial');

            (Array.from(elemento().querySelectorAll<HTMLButtonElement>('.personaje-version button')).find((b) => limpio(b) === 'Volver a la ficha actual'))!.click();
            fixture.detectChanges();
            expect(elemento().querySelector('.personaje-version')).toBeNull();
            expect(elemento().querySelector('h1')?.textContent).toContain('Myra');
            expect(elemento().querySelector('h1')?.textContent).not.toContain('de antes');
            expect(component.pestanaActiva).toBe('historial');
        });

        it('lo que se apunta en una sesión pone los PX al momento y vuelve a leer la ficha', async () => {
            const nueva = fichaDeLaApi({ experiencia: { ...experienciaParaSubir(), px: 1500 } });
            personajeSvcMock.getDetallesPersonaje.and.resolveTo(of(nueva));
            component.pj = fichaDeLaApi({ experiencia: { ...experienciaParaSubir(), puedeSubir: false, px: 500 } });
            fixture.detectChanges();
            await component.cargarHistorial();

            component.historialEntradas!.alCambiar({ ...experienciaParaSubir(), px: 1500 });
            await fixture.whenStable();
            fixture.detectChanges();

            expect(limpio(elemento().querySelector('.personaje-experiencia__px'))).toBe('1.500 / 1.000 PX');
            expect(personajeSvcMock.getDetallesPersonaje).toHaveBeenCalledWith(10);
        });
    });

    it('«Conjuros épicos», en «Magia»: de qué Saber salen sus espacios y los desarrollados, que abren su detalle por su id', () => {
        component.pj = fichaDeLaApi({ conjurosEpicos: {
            espacios: { arcano: 3, divino: 0 },
            porSaber: [
                { saber: { id: 41, nombre: 'Arcano' }, tipo: 'arcano', rangos: 30, espacios: 3, falta: null },
                { saber: { id: 47, nombre: 'Religión' }, tipo: 'divino', rangos: 0, espacios: 0, falta: 'rangos' },
            ],
            conjuros: [{ id: 9001, nombre: 'Ruina', divino: false, cd: 27, costePx: 2000, retrocesoD6: 10, ritual: { lanzadores: 1, nivel: 9 } }],
        } });
        fixture.detectChanges();
        abrirPestana('Magia');
        const seccion = Array.from(elemento().querySelectorAll('app-ficha-lateral')).find((s) => limpio(s).startsWith('Conjuros épicos'))!;
        expect(limpio(seccion)).toContain('Saber (arcano)');
        expect(limpio(seccion)).toContain('3 al día');
        expect(limpio(seccion)).not.toContain('religión');
        expect(limpio(seccion)).toContain('Ruina (CD 27, arcano');
        const abiertos: number[] = [];
        component.conjuroDetallesId.subscribe((id) => abiertos.push(id));
        seccion.querySelector<HTMLButtonElement>('.ficha-lista .ficha-enlace')!.click();
        expect(abiertos).toEqual([9001]);
    });

    describe('la franja de cómo está', () => {
        const api = (con: Record<string, unknown> = {}) => fichaDeLaApi({ ...crearEquipoFichaApi(), experiencia: { px: 78000, nivel: 13, pxNivelActual: 78000, pxSiguienteNivel: 91000, sesionAbierta: null, puedeApuntar: true }, comoEsta: PALADIN_API, ...con });
        const conFicha = async (pj: Personaje): Promise<void> => {
            sesionesSvcMock.historial.and.resolveTo({ sesiones: [] } as never);
            crear();
            component.pj = pj;
            fixture.detectChanges();
            // Las piezas llegan con carga diferida.
            await import('src/app/components/sesiones/como-esta/piezas');
            await fixture.whenStable();
            fixture.detectChanges();
        };

        it('con ella, los puntos de golpe no se repiten; lo que gasta está en Capacidades', async () => {
            await conFicha(api());
            expect(elemento().querySelector('app-franja-como-esta')!.textContent).toContain('86');
            expect(component.m.franja.map((d) => d.etiqueta)).not.toContain('Puntos de golpe');
            abrirPestana('Capacidades');
            expect(elemento().querySelector('app-gastar-usos')!.textContent).toContain('Castigar al mal');
        });

        it('recién creado, con la sesión de la creación abierta, dice de entrada cuál se abre', async () => {
            await conFicha(api({ experiencia: { ...respuestaSesiones<any>('venta').experiencia, sesionAbierta: { numero: 0 }, puedeApuntar: true } }));
            expect(component.cuaderno!.haySesion).toBeFalse();
            abrirPestana('Capacidades');
            expect(elemento().querySelector('app-gastar-usos')!.textContent).toContain('No tiene ninguna sesión abierta: se abre la 1.');
        });

        it('sin sitio para ningún conjuro, no hay nada que gastar en Magia', async () => {
            const clase = (alDia: number) => ({ ...PALADIN_API, conjurosAlDia: [{ clase: 'Paladín', prepara: true, arcanos: false, niveles: [{ nivel: 1, alDia, gastados: 0 }] }] });
            await conFicha(api({ comoEsta: clase(0) }));
            expect(component.gastaMagia).toBeFalse();
            await conFicha(api({ comoEsta: clase(1) }));
            expect(component.gastaMagia).toBeTrue();
        });

        it('a quien no le llega, y en la vista previa, sigue como siempre', async () => {
            await conFicha(api({ comoEsta: undefined }));
            expect(elemento().querySelector('app-franja-como-esta')).toBeNull();
            expect(component.m.franja.map((d) => d.etiqueta)).toContain('Puntos de golpe');
        });

        it('lo que se apunta pasa a la ficha, también si muere', async () => {
            const pj = api();
            await conFicha(pj);
            sesionesSvcMock.historial.and.resolveTo({ sesiones: [{ numero: 3, estado: 'abierta', version: 'v1' }] } as never);
            sesionesSvcMock.apuntar.and.resolveTo({
                sesion: { numero: 3, version: 'v2', eventos: [] }, experiencia: null, comoEsta: { ...pj.ComoEsta!, pg: -10, situacion: 'muerto' },
            } as never);
            sesionesSvcMock.abrir.and.resolveTo({ sesion: { numero: 3, version: 'v1', eventos: [] }, experiencia: null } as never);
            await component.cuaderno!.apuntar(() => ({ cambio: { dano: 96 } }));
            expect(component.pj.Muerto).toBeTrue();
            expect(component.pj.ComoEsta!.pg).toBe(-10);
        });
    });

    describe('los dominios de su raza que faltan (tanda 8p, A1 del lienzo «dominios raciales y coste en po»)', () => {
        const lanzamientoRacial = (elegidas: number[]) => ({
            clase: { id: 3, nombre: 'Clérigo', conDominios: true },
            nivelRacial: 7, nivelesClase: 0, nivel: 7, nivelLanzador: 7,
            caracteristicaLanzamiento: 'Sabiduría', modificadorLanzamiento: 3,
            conjurosDiarios: [{ nivel: 1, total: 3, puedeLanzar: true }],
            listas: [],
            listasAElegir: {
                cantidad: 2, deLaDeidad: false, elegidas, faltan: 2 - elegidas.length,
                candidatas: [{ id: 1, nombre: 'Bien' }, { id: 2, nombre: 'Ley' }, { id: 3, nombre: 'Saber' }],
            },
        });
        const experiencia = (cambios: Record<string, any> = {}) => ({ ...respuestaSesiones<any>('venta').experiencia, puedeApuntar: true, ...cambios });
        const franja = () => elemento().querySelector('.personaje-pendiente');
        const ficha = (elegidas: number[], cambios: Record<string, any> = {}) =>
            fichaDeLaApi({ experiencia: experiencia(cambios), lanzamientoRacial: lanzamientoRacial(elegidas) });

        it('con una sesión abierta: «Faltan 2 dominios de su raza», qué dan y «Elegir dominios» abre «Corregir la ficha» en ellos', () => {
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'solicitar');
            component.pj = ficha([]);
            fixture.detectChanges();

            expect(limpio(franja()!.querySelector('.personaje-pendiente__titulo'))).toBe('Faltan 2 dominios de su raza');
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Dan sus conjuros de dominio y su espacio de dominio.');
            const boton = franja()!.querySelector('button') as HTMLButtonElement;
            expect(limpio(boton)).toBe('Elegir dominios');
            boton.click();
            expect(puerta.solicitar).toHaveBeenCalledWith(10, 'correccion', 'dominiosRaciales');
        });

        it('sale desde cualquier pestaña y en la página continua; «Lanzamiento racial» dice en ámbar cuántos lleva', () => {
            component.pj = ficha([]);
            fixture.detectChanges();
            abrirPestana('Habilidades');
            expect(franja()).not.toBeNull();

            verPagina();
            expect(franja()).not.toBeNull();
            expect(limpio(elemento().querySelector('.personaje-aviso'))).toBe('Dominios: 0 de 2 elegidos. La tabla no cuenta aún el espacio de dominio.');
        });

        it('con uno solo, en singular: «Falta 1 dominio de su raza» y «Elegir dominio»; con uno ya elegido, sin el espacio de dominio (C1 de la revisión de la 8p)', () => {
            component.pj = ficha([3]);
            fixture.detectChanges();

            expect(limpio(franja()!.querySelector('.personaje-pendiente__titulo'))).toBe('Falta 1 dominio de su raza');
            // Basta uno para tener el espacio de dominio (MJ, pág. 32): la tabla ya lo cuenta.
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Da sus conjuros de dominio.');
            expect(limpio(franja()!.querySelector('button'))).toBe('Elegir dominio');
            verPagina();
            expect(limpio(elemento().querySelector('.personaje-aviso'))).toBe('Dominios: 1 de 2 elegidos.');
        });

        it('una raza que elige uno sin ninguno aún, en singular y con el espacio de dominio; un dominio fijo ya lo da', () => {
            const unoAElegir = { ...lanzamientoRacial([]), listasAElegir: { ...lanzamientoRacial([]).listasAElegir, cantidad: 1, faltan: 1 } };
            component.pj = fichaDeLaApi({ experiencia: experiencia(), lanzamientoRacial: unoAElegir });
            fixture.detectChanges();
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Da sus conjuros de dominio y su espacio de dominio.');

            component.pj = fichaDeLaApi({ experiencia: experiencia(), lanzamientoRacial: {
                ...lanzamientoRacial([]), listas: [{ Tipo: 'dominio', Id: 9, Nombre: 'Sol' }] } });
            fixture.detectChanges();
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Dan sus conjuros de dominio.');
            verPagina();
            expect(limpio(elemento().querySelector('.personaje-aviso'))).toBe('Dominios: 0 de 2 elegidos.');
        });

        it('con niveles de la clase de su lanzamiento, también sus poderes concedidos (E2)', () => {
            component.pj = fichaDeLaApi({ experiencia: experiencia(), lanzamientoRacial: { ...lanzamientoRacial([]), nivelesClase: 1, nivel: 8 } });
            fixture.detectChanges();
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle')))
                .toBe('Dan sus conjuros de dominio, su espacio de dominio y sus poderes concedidos.');

            component.pj = fichaDeLaApi({ experiencia: experiencia(), lanzamientoRacial: { ...lanzamientoRacial([3]), nivelesClase: 1, nivel: 8 } });
            fixture.detectChanges();
            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Da sus conjuros de dominio y su poder concedido.');
        });

        it('sin una sesión abierta, dónde se eligen y «Ir al historial»', () => {
            const puerta = TestBed.inject(SubidaNivelPuertaService);
            spyOn(puerta, 'solicitar');
            component.pj = ficha([], { sesionAbierta: null });
            fixture.detectChanges();

            expect(limpio(franja()!.querySelector('.personaje-pendiente__detalle'))).toBe('Se eligen en «Corregir la ficha», con una sesión abierta.');
            const boton = franja()!.querySelector('button') as HTMLButtonElement;
            expect(limpio(boton)).toBe('Ir al historial');
            boton.click();
            expect(puerta.solicitar).not.toHaveBeenCalled();
            expect(component.pestanaActiva).toBe('historial');
        });

        it('no sale si ya los eligió, si quien la ve no corrige la ficha o en la ficha de una versión pasada', async () => {
            component.pj = ficha([1, 3]);
            fixture.detectChanges();
            expect(franja()).toBeNull();
            expect(elemento().querySelector('.personaje-aviso')).toBeNull();

            component.pj = ficha([], { puedeApuntar: false });
            fixture.detectChanges();
            expect(franja()).toBeNull();

            const cerrada = { ...respuestaSesiones<any>('detalle_abierta'), estado: 'cerrada' };
            sesionesSvcMock.sesion.and.resolveTo({
                sesion: leerSesion(cerrada),
                ficha: crearDetalleApi({ experiencia: experiencia(), lanzamientoRacial: lanzamientoRacial([]) }),
            });
            component.pj = ficha([]);
            fixture.detectChanges();
            expect(franja()).not.toBeNull();
            await component.verVersion(1, 2);
            fixture.detectChanges();
            expect(franja()).toBeNull();
        });

        it('lo que se apunta en una sesión no le quita saber si corrige la ficha', async () => {
            component.pj = ficha([]);
            fixture.detectChanges();
            await component.cargarHistorial();

            component.historialEntradas!.alCambiar(respuestaSesiones<any>('venta').experiencia);
            fixture.detectChanges();
            expect(franja()).not.toBeNull();
        });
    });
});
